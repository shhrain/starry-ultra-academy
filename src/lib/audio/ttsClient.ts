import { db } from '@/lib/db/dexie';
import type { VoiceRole } from '@/types/curriculum';

export interface SpeakOptions {
  voiceRole?: VoiceRole;
  rate?: number;
  interrupt?: boolean;
}

// 44-byte valid silent WAV for synchronous iOS Safari / Mobile Chrome <audio> unlock
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

function splitIntoSpeechChunks(text: string, maxLen = 75): string[] {
  const clean = text.trim();
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];
  const parts = clean.split(/(?<=[。！？!?；;\n])/);
  const out: string[] = [];
  let acc = '';
  for (const part of parts) {
    if ((acc + part).length <= maxLen) {
      acc += part;
    } else {
      if (acc.trim()) out.push(acc.trim());
      acc = part;
    }
  }
  if (acc.trim()) out.push(acc.trim());
  return out;
}

class TtsAudioManager {
  // Single persistent <audio> element unlocked on first user gesture so iOS Safari allows async play()
  private sharedAudio: HTMLAudioElement | null = null;
  private currentObjectUrl: string | null = null;
  private activeAbortController: AbortController | null = null;
  // Hold strong ref to prevent Chrome/Safari GC from killing speech mid-sentence
  private activeUtterance: SpeechSynthesisUtterance | null = null;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private unlocked = false;
  private muted = false;
  private globalRate = 0.95;
  private onlineTtsHealthy = true;
  private onlineCooldownUntil = 0;
  private requestCounter = 0;
  private lastEngineUsed: 'none' | 'online-mp3' | 'browser-speech' = 'none';

  private ensureAudioElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.sharedAudio) {
      const audio = new Audio();
      audio.preload = 'auto';
      audio.setAttribute('playsinline', 'true');
      audio.setAttribute('webkit-playsinline', 'true');
      this.sharedAudio = audio;
    }
    return this.sharedAudio;
  }

  private refreshVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const list = window.speechSynthesis.getVoices();
      if (list.length > 0) this.cachedVoices = list;
    } catch {
      // Ignore restricted environments
    }
  }

  /**
   * MUST be called synchronously inside a real user pointer/click handler
   * to unlock both HTML5 <audio> and Web SpeechSynthesis on iOS Safari & mobile Chrome.
   */
  unlockFromUserGesture() {
    if (typeof window === 'undefined') return;
    this.refreshVoices();

    if ('speechSynthesis' in window && !this.unlocked) {
      try {
        window.speechSynthesis.onvoiceschanged = () => this.refreshVoices();
        // Synchronous silent warm-up utterance unlocks iOS Safari speechSynthesis
        const warmup = new SpeechSynthesisUtterance(' ');
        warmup.volume = 0;
        warmup.rate = 10;
        window.speechSynthesis.speak(warmup);
      } catch {
        // Ignore browser quirks
      }
    }

    const audio = this.ensureAudioElement();
    if (audio && !this.unlocked) {
      try {
        audio.src = SILENT_WAV_DATA_URI;
        audio.volume = 0.01;
        const p = audio.play();
        if (p) {
          p.then(() => {
            audio.pause();
            audio.volume = 1;
          }).catch(() => {
            audio.volume = 1;
          });
        }
      } catch {
        // Ignore
      }
    }

    this.unlocked = true;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) this.stop();
  }

  setGlobalRate(rate: number) {
    this.globalRate = Math.max(0.75, Math.min(1.25, rate));
  }

  isOnlineHealthy(): boolean {
    return this.onlineTtsHealthy && Date.now() >= this.onlineCooldownUntil;
  }

  getLastEngine(): 'none' | 'online-mp3' | 'browser-speech' {
    return this.lastEngineUsed;
  }

  stop() {
    this.requestCounter += 1;
    if (this.activeAbortController) {
      this.activeAbortController.abort();
      this.activeAbortController = null;
    }
    if (this.sharedAudio) {
      try {
        this.sharedAudio.pause();
        this.sharedAudio.currentTime = 0;
        this.sharedAudio.onended = null;
        this.sharedAudio.onerror = null;
      } catch {
        // Ignore
      }
    }
    if (this.currentObjectUrl) {
      URL.revokeObjectURL(this.currentObjectUrl);
      this.currentObjectUrl = null;
    }
    this.activeUtterance = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
          window.speechSynthesis.cancel();
        }
      } catch {
        // Ignore Safari quirks
      }
    }
  }

  private makeCacheKey(text: string, voiceRole: VoiceRole, rate: number): string {
    return `v2:${voiceRole}:${rate.toFixed(2)}:${text.trim()}`;
  }

  private async fetchOrCacheBlob(
    text: string,
    voiceRole: VoiceRole,
    rate: number,
    isPreload = false,
  ): Promise<Blob | null> {
    const key = this.makeCacheKey(text, voiceRole, rate);
    try {
      const cached = await db.ttsCache.get(key);
      if (cached?.blob && cached.blob.size > 128) return cached.blob;
    } catch {
      // IndexedDB unavailable
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return null;
    }

    if (Date.now() < this.onlineCooldownUntil) {
      return null;
    }

    const controller = new AbortController();
    if (!isPreload) {
      this.activeAbortController = controller;
    }
    const timeoutId = window.setTimeout(() => controller.abort(), 3800);

    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voiceRole, rate }),
        signal: controller.signal,
      });

      if (!res.ok) {
        this.onlineTtsHealthy = false;
        this.onlineCooldownUntil = Date.now() + 60_000;
        return null;
      }

      const blob = await res.blob();
      if (blob.size < 128) return null;

      this.onlineTtsHealthy = true;
      this.onlineCooldownUntil = 0;
      try {
        await db.ttsCache.put({
          key,
          mimeType: blob.type || 'audio/mpeg',
          blob,
          createdAt: new Date().toISOString(),
        });
      } catch {
        // Ignore quota errors
      }
      return blob;
    } catch {
      if (!controller.signal.aborted || !isPreload) {
        this.onlineTtsHealthy = false;
        this.onlineCooldownUntil = Date.now() + 60_000;
      }
      return null;
    } finally {
      window.clearTimeout(timeoutId);
      if (this.activeAbortController === controller) {
        this.activeAbortController = null;
      }
    }
  }

  private pickBestVoice(voiceRole: VoiceRole): SpeechSynthesisVoice | null {
    this.refreshVoices();
    const voices = this.cachedVoices;
    if (voices.length === 0) return null;

    if (voiceRole === 'english') {
      return (
        voices.find((v) => /en[-_]US/i.test(v.lang) && /natural|google|samantha|aria|ana/i.test(v.name)) ||
        voices.find((v) => /en[-_]US/i.test(v.lang)) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
        null
      );
    }

    return (
      voices.find((v) => /zh[-_]CN/i.test(v.lang) && /xiaoxiao|yunxi|xiaoyi|tingting|google|natural/i.test(v.name)) ||
      voices.find((v) => /zh[-_]CN/i.test(v.lang)) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('zh')) ||
      null
    );
  }

  private async speakViaBrowserFallback(
    text: string,
    voiceRole: VoiceRole,
    rate: number,
    token: number,
  ): Promise<void> {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;

    try {
      // Fix Chromium bug: only cancel if active, then wait 60ms before queuing new utterance
      if (synth.speaking || synth.pending) {
        synth.cancel();
        await new Promise((r) => window.setTimeout(r, 60));
      }
      if (token !== this.requestCounter) return;
      if (synth.paused) synth.resume();

      const chunks = splitIntoSpeechChunks(text, 75);
      const voice = this.pickBestVoice(voiceRole);

      for (const chunk of chunks) {
        if (token !== this.requestCounter) return;
        await new Promise<void>((resolve) => {
          const utter = new SpeechSynthesisUtterance(chunk);
          this.activeUtterance = utter;
          utter.lang = voiceRole === 'english' ? 'en-US' : 'zh-CN';
          utter.rate = Math.max(0.75, Math.min(1.25, rate));
          utter.pitch = voiceRole === 'guide' ? 1.12 : voiceRole === 'hero' ? 1.0 : 1.04;
          utter.volume = 1;
          if (voice) utter.voice = voice;

          let settled = false;
          const done = () => {
            if (settled) return;
            settled = true;
            if (this.activeUtterance === utter) this.activeUtterance = null;
            resolve();
          };

          utter.onstart = () => {
            this.lastEngineUsed = 'browser-speech';
          };
          utter.onend = done;
          utter.onerror = done;

          // Safety timeout so broken headless browsers never hang promise chain
          window.setTimeout(done, Math.max(5000, chunk.length * 360));
          synth.speak(utter);
          if (synth.paused) synth.resume();
        });
      }
    } catch {
      // Ignore restricted environments
    }
  }

  async speak(text: string, options: SpeakOptions = {}): Promise<void> {
    if (this.muted || !text.trim() || typeof window === 'undefined') return;

    const voiceRole = options.voiceRole ?? 'guide';
    const rate = options.rate ?? this.globalRate;
    const interrupt = options.interrupt ?? true;

    if (interrupt) {
      this.stop();
    }
    const token = ++this.requestCounter;

    const blob = await this.fetchOrCacheBlob(text, voiceRole, rate);
    if (token !== this.requestCounter) return;

    if (!blob) {
      await this.speakViaBrowserFallback(text, voiceRole, rate, token);
      return;
    }

    const audio = this.ensureAudioElement();
    if (!audio) {
      await this.speakViaBrowserFallback(text, voiceRole, rate, token);
      return;
    }

    await new Promise<void>((resolve) => {
      try {
        const url = URL.createObjectURL(blob);
        if (this.currentObjectUrl) URL.revokeObjectURL(this.currentObjectUrl);
        this.currentObjectUrl = url;

        audio.volume = 1;
        audio.playbackRate = Math.max(0.8, Math.min(1.25, rate));
        audio.src = url;

        const cleanup = () => {
          audio.onended = null;
          audio.onerror = null;
          if (this.currentObjectUrl === url) {
            URL.revokeObjectURL(url);
            this.currentObjectUrl = null;
          }
          resolve();
        };

        audio.onended = cleanup;
        audio.onerror = () => {
          cleanup();
          void this.speakViaBrowserFallback(text, voiceRole, rate, token);
        };

        const playPromise = audio.play();
        if (playPromise) {
          playPromise
            .then(() => {
              this.lastEngineUsed = 'online-mp3';
            })
            .catch(() => {
              cleanup();
              void this.speakViaBrowserFallback(text, voiceRole, rate, token);
            });
        } else {
          this.lastEngineUsed = 'online-mp3';
        }
      } catch {
        void this.speakViaBrowserFallback(text, voiceRole, rate, token).then(resolve);
      }
    });
  }

  async speakHero(text: string): Promise<void> {
    return this.speak(text, { voiceRole: 'hero' });
  }

  async speakGuide(text: string): Promise<void> {
    return this.speak(text, { voiceRole: 'guide' });
  }

  async speakEnglish(text: string): Promise<void> {
    return this.speak(text, { voiceRole: 'english', rate: Math.min(0.92, this.globalRate) });
  }

  preload(lines: Array<{ text: string; voiceRole?: VoiceRole }>): void {
    if (typeof window === 'undefined' || !this.isOnlineHealthy()) return;
    const first = lines.find((l) => l.text.trim().length > 0);
    if (!first) return;
    void this.fetchOrCacheBlob(first.text, first.voiceRole ?? 'guide', this.globalRate, true);
  }
}

export const ttsClient = new TtsAudioManager();
