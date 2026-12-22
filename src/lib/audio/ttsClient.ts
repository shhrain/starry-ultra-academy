import { db } from '@/lib/db/dexie';
import type { VoiceRole } from '@/types/curriculum';

export type VoiceMode = 'auto' | 'native' | 'cloud';

export interface SpeakOptions {
  voiceRole?: VoiceRole;
  rate?: number;
  interrupt?: boolean;
  /** Force instant zero-latency native speech for rapid taps like counting 1-2-3 */
  instant?: boolean;
}

export interface TtsSnapshot {
  isSpeaking: boolean;
  isLoading: boolean;
  currentText: string;
  voiceRole: VoiceRole;
  voiceMode: VoiceMode;
  lastEngine: 'none' | 'online-mp3' | 'browser-speech';
}

type TtsListener = (snapshot: TtsSnapshot) => void;

const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

function splitIntoSpeechChunks(text: string, maxLen = 70): string[] {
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
  private sharedAudio: HTMLAudioElement | null = null;
  private currentObjectUrl: string | null = null;
  private activeAbortController: AbortController | null = null;
  private activeUtterance: SpeechSynthesisUtterance | null = null;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private audioElementUnlocked = false;
  private speechSynthUnlocked = false;
  private muted = false;
  private globalRate = 0.96;
  private voiceMode: VoiceMode = 'auto';
  private onlineTtsHealthy = true;
  private onlineCooldownUntil = 0;
  private requestCounter = 0;
  private listeners = new Set<TtsListener>();

  private snapshot: TtsSnapshot = {
    isSpeaking: false,
    isLoading: false,
    currentText: '',
    voiceRole: 'hero',
    voiceMode: 'auto',
    lastEngine: 'none',
  };

  constructor() {
    if (typeof window !== 'undefined') {
      const savedMode = window.localStorage.getItem('starry-voice-mode') as VoiceMode | null;
      if (savedMode === 'auto' || savedMode === 'native' || savedMode === 'cloud') {
        this.voiceMode = savedMode;
        this.snapshot.voiceMode = savedMode;
      }
      this.refreshVoices();
      if ('speechSynthesis' in window) {
        try {
          window.speechSynthesis.onvoiceschanged = () => this.refreshVoices();
        } catch {
          // Ignore
        }
      }
    }
  }

  subscribe(listener: TtsListener): () => void {
    this.listeners.add(listener);
    listener(this.snapshot);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getSnapshot(): TtsSnapshot {
    return this.snapshot;
  }

  private emit(patch: Partial<TtsSnapshot>) {
    this.snapshot = { ...this.snapshot, ...patch };
    for (const listener of this.listeners) {
      listener(this.snapshot);
    }
  }

  setVoiceMode(mode: VoiceMode) {
    this.voiceMode = mode;
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('starry-voice-mode', mode);
    }
    this.emit({ voiceMode: mode });
  }

  getVoiceMode(): VoiceMode {
    return this.voiceMode;
  }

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
      // Ignore
    }
  }

  /**
   * Call synchronously inside real click/tap handlers.
   * Only marks audioElementUnlocked=true once play() actually resolves (fixes iOS touchstart bug!).
   */
  unlockFromUserGesture() {
    if (typeof window === 'undefined') return;
    this.refreshVoices();

    if ('speechSynthesis' in window && !this.speechSynthUnlocked) {
      try {
        const warmup = new SpeechSynthesisUtterance('');
        warmup.volume = 0;
        window.speechSynthesis.speak(warmup);
        this.speechSynthUnlocked = true;
      } catch {
        // Retry on next click
      }
    }

    const audio = this.ensureAudioElement();
    if (audio && !this.audioElementUnlocked) {
      try {
        audio.src = SILENT_WAV_DATA_URI;
        audio.volume = 0.01;
        const p = audio.play();
        if (p) {
          p.then(() => {
            this.audioElementUnlocked = true;
            audio.pause();
            audio.volume = 1;
          }).catch(() => {
            audio.volume = 1;
          });
        } else {
          this.audioElementUnlocked = true;
        }
      } catch {
        // Retry on next click
      }
    }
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
    return this.snapshot.lastEngine;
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
        // Ignore
      }
    }
    this.emit({ isSpeaking: false, isLoading: false, currentText: '' });
  }

  private makeCacheKey(text: string, voiceRole: VoiceRole, rate: number): string {
    return `v3:${voiceRole}:${rate.toFixed(2)}:${text.trim()}`;
  }

  private async getCachedBlobOnly(
    text: string,
    voiceRole: VoiceRole,
    rate: number,
  ): Promise<Blob | null> {
    try {
      const cached = await db.ttsCache.get(this.makeCacheKey(text, voiceRole, rate));
      if (cached?.blob && cached.blob.size > 128) return cached.blob;
    } catch {
      // Ignore
    }
    return null;
  }

  private async fetchOrCacheBlob(
    text: string,
    voiceRole: VoiceRole,
    rate: number,
    isPreload = false,
  ): Promise<Blob | null> {
    const cached = await this.getCachedBlobOnly(text, voiceRole, rate);
    if (cached) return cached;

    if (typeof navigator !== 'undefined' && !navigator.onLine) return null;
    if (Date.now() < this.onlineCooldownUntil) return null;

    const controller = new AbortController();
    if (!isPreload) this.activeAbortController = controller;
    // Fast 2200ms cutoff so user NEVER waits forever
    const timeoutId = window.setTimeout(() => controller.abort(), 2200);

    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voiceRole, rate }),
        signal: controller.signal,
      });

      if (!res.ok) {
        this.onlineTtsHealthy = false;
        this.onlineCooldownUntil = Date.now() + 45_000;
        return null;
      }

      const blob = await res.blob();
      if (blob.size < 128) return null;

      this.onlineTtsHealthy = true;
      this.onlineCooldownUntil = 0;
      try {
        await db.ttsCache.put({
          key: this.makeCacheKey(text, voiceRole, rate),
          mimeType: blob.type || 'audio/mpeg',
          blob,
          createdAt: new Date().toISOString(),
        });
      } catch {
        // Ignore quota
      }
      return blob;
    } catch {
      if (!controller.signal.aborted || !isPreload) {
        this.onlineTtsHealthy = false;
        this.onlineCooldownUntil = Date.now() + 45_000;
      }
      return null;
    } finally {
      window.clearTimeout(timeoutId);
      if (this.activeAbortController === controller) {
        this.activeAbortController = null;
      }
    }
  }

  private hasGoodNativeVoice(voiceRole: VoiceRole): boolean {
    return this.pickBestVoice(voiceRole) !== null;
  }

  private pickBestVoice(voiceRole: VoiceRole): SpeechSynthesisVoice | null {
    this.refreshVoices();
    const voices = this.cachedVoices;
    if (voices.length === 0) return null;

    if (voiceRole === 'english') {
      return (
        voices.find(
          (v) => /en[-_]US/i.test(v.lang) && /natural|aria|ana|samantha|google/i.test(v.name),
        ) ||
        voices.find((v) => /en[-_]US/i.test(v.lang)) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
        null
      );
    }

    // Prefer expressive Chinese Neural / Apple Enhanced voices on Windows Edge, macOS, iOS, Android
    if (voiceRole === 'hero') {
      return (
        voices.find((v) => /zh[-_]CN/i.test(v.lang) && /yunxi|yunyang|kangkang/i.test(v.name)) ||
        voices.find((v) => /zh[-_]CN/i.test(v.lang) && /xiaoxiao|xiaoyi|tingting|google|natural/i.test(v.name)) ||
        voices.find((v) => /zh[-_]CN/i.test(v.lang)) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('zh')) ||
        null
      );
    }

    return (
      voices.find((v) => /zh[-_]CN/i.test(v.lang) && /xiaoxiao|xiaoyi|tingting|meijia|google|natural/i.test(v.name)) ||
      voices.find((v) => /zh[-_]CN/i.test(v.lang)) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('zh')) ||
      null
    );
  }

  private async speakViaBrowserNative(
    text: string,
    voiceRole: VoiceRole,
    rate: number,
    token: number,
  ): Promise<boolean> {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
    const synth = window.speechSynthesis;

    try {
      if (synth.speaking || synth.pending) {
        synth.cancel();
        await new Promise((r) => window.setTimeout(r, 50));
      }
      if (token !== this.requestCounter) return true;
      if (synth.paused) synth.resume();

      const chunks = splitIntoSpeechChunks(text, 70);
      const voice = this.pickBestVoice(voiceRole);
      let startedAny = false;

      this.emit({ isLoading: false, isSpeaking: true, currentText: text, voiceRole });

      for (const chunk of chunks) {
        if (token !== this.requestCounter) return startedAny;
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
            startedAny = true;
            this.emit({ lastEngine: 'browser-speech', isSpeaking: true, isLoading: false });
          };
          utter.onend = done;
          utter.onerror = done;

          window.setTimeout(done, Math.max(4500, chunk.length * 340));
          synth.speak(utter);
          if (synth.paused) synth.resume();
        });
      }

      if (token === this.requestCounter) {
        this.emit({ isSpeaking: false, isLoading: false, currentText: '' });
      }
      return startedAny;
    } catch {
      if (token === this.requestCounter) {
        this.emit({ isSpeaking: false, isLoading: false, currentText: '' });
      }
      return false;
    }
  }

  private async playBlobAudio(
    blob: Blob,
    text: string,
    voiceRole: VoiceRole,
    rate: number,
    token: number,
  ): Promise<boolean> {
    const audio = this.ensureAudioElement();
    if (!audio) return false;

    return new Promise<boolean>((resolve) => {
      try {
        const url = URL.createObjectURL(blob);
        if (this.currentObjectUrl) URL.revokeObjectURL(this.currentObjectUrl);
        this.currentObjectUrl = url;

        audio.volume = 1;
        audio.playbackRate = Math.max(0.82, Math.min(1.25, rate));
        audio.src = url;

        const cleanup = (ok: boolean) => {
          audio.onended = null;
          audio.onerror = null;
          if (this.currentObjectUrl === url) {
            URL.revokeObjectURL(url);
            this.currentObjectUrl = null;
          }
          if (token === this.requestCounter) {
            this.emit({ isSpeaking: false, isLoading: false, currentText: '' });
          }
          resolve(ok);
        };

        audio.onended = () => cleanup(true);
        audio.onerror = () => cleanup(false);

        const playPromise = audio.play();
        if (playPromise) {
          playPromise
            .then(() => {
              this.audioElementUnlocked = true;
              this.emit({
                isSpeaking: true,
                isLoading: false,
                currentText: text,
                voiceRole,
                lastEngine: 'online-mp3',
              });
            })
            .catch(() => cleanup(false));
        } else {
          this.emit({
            isSpeaking: true,
            isLoading: false,
            currentText: text,
            voiceRole,
            lastEngine: 'online-mp3',
          });
        }
      } catch {
        resolve(false);
      }
    });
  }

  async speak(text: string, options: SpeakOptions = {}): Promise<void> {
    const clean = text.trim();
    if (this.muted || !clean || typeof window === 'undefined') return;

    const voiceRole = options.voiceRole ?? 'guide';
    const rate = options.rate ?? this.globalRate;
    const interrupt = options.interrupt ?? true;

    if (interrupt) this.stop();
    const token = ++this.requestCounter;

    // 1. Instant mode OR explicit native mode -> 0ms zero-lag browser voice!
    if (this.voiceMode === 'native' || (options.instant && this.hasGoodNativeVoice(voiceRole))) {
      const ok = await this.speakViaBrowserNative(clean, voiceRole, rate, token);
      if (ok || this.voiceMode === 'native' || token !== this.requestCounter) return;
    }

    // 2. If locally cached MP3 exists -> 0ms instant cloud-quality playback!
    const cached = await this.getCachedBlobOnly(clean, voiceRole, rate);
    if (token !== this.requestCounter) return;
    if (cached) {
      const played = await this.playBlobAudio(cached, clean, voiceRole, rate, token);
      if (played || token !== this.requestCounter) return;
    }

    // 3. Auto mode smart pick:
    //    - If device already has a crisp native voice AND text is short/interactive, speak IMMEDIATELY (0ms lag!)
    //      while silently warming cloud cache for next time if desired.
    //    - Otherwise (or in 'cloud' mode), fetch fast parallel /api/tts MP3 with immediate loading feedback!
    if (this.voiceMode === 'auto' && clean.length <= 16 && this.hasGoodNativeVoice(voiceRole)) {
      const nativeOk = await this.speakViaBrowserNative(clean, voiceRole, rate, token);
      if (nativeOk || token !== this.requestCounter) return;
    }

    this.emit({ isLoading: true, isSpeaking: false, currentText: clean, voiceRole });

    const blob = await this.fetchOrCacheBlob(clean, voiceRole, rate);
    if (token !== this.requestCounter) return;

    if (blob) {
      const played = await this.playBlobAudio(blob, clean, voiceRole, rate, token);
      if (played || token !== this.requestCounter) return;
    }

    // 4. Seamless guaranteed fallback to browser native voice
    await this.speakViaBrowserNative(clean, voiceRole, rate, token);
  }

  /** Sequentially read multi-paragraph stories with active paragraph callback & zero truncation */
  async speakParagraphs(
    paragraphs: string[],
    options: SpeakOptions & { onParagraphStart?: (index: number) => void } = {},
  ): Promise<void> {
    if (this.muted || paragraphs.length === 0) return;
    this.stop();
    const batchToken = this.requestCounter;
    for (let i = 0; i < paragraphs.length; i += 1) {
      if (batchToken !== this.requestCounter) return;
      options.onParagraphStart?.(i);
      await this.speak(paragraphs[i], { ...options, interrupt: false });
      if (batchToken !== this.requestCounter) return;
    }
  }

  async speakHero(text: string, opts?: Omit<SpeakOptions, 'voiceRole'>): Promise<void> {
    return this.speak(text, { ...opts, voiceRole: 'hero' });
  }

  async speakGuide(text: string, opts?: Omit<SpeakOptions, 'voiceRole'>): Promise<void> {
    return this.speak(text, { ...opts, voiceRole: 'guide' });
  }

  async speakEnglish(text: string, opts?: Omit<SpeakOptions, 'voiceRole'>): Promise<void> {
    return this.speak(text, {
      ...opts,
      voiceRole: 'english',
      rate: Math.min(0.92, this.globalRate),
    });
  }

  preload(lines: Array<{ text: string; voiceRole?: VoiceRole }>): void {
    if (typeof window === 'undefined' || this.voiceMode === 'native' || !this.isOnlineHealthy()) {
      return;
    }
    const first = lines.find((l) => l.text.trim().length > 0);
    if (!first) return;
    void this.fetchOrCacheBlob(first.text, first.voiceRole ?? 'guide', this.globalRate, true);
  }
}

export const ttsClient = new TtsAudioManager();
