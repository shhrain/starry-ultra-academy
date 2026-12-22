import { db } from '@/lib/db/dexie';
import type { VoiceRole } from '@/types/curriculum';

export interface SpeakOptions {
  voiceRole?: VoiceRole;
  rate?: number;
  interrupt?: boolean;
}

class TtsAudioManager {
  private currentAudio: HTMLAudioElement | null = null;
  private currentObjectUrl: string | null = null;
  private activeAbortController: AbortController | null = null;
  private muted = false;
  private globalRate = 0.95;
  private onlineTtsHealthy = true;
  private onlineCooldownUntil = 0;
  private requestCounter = 0;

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

  stop() {
    this.requestCounter += 1;
    if (this.activeAbortController) {
      this.activeAbortController.abort();
      this.activeAbortController = null;
    }
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.currentAudio = null;
    }
    if (this.currentObjectUrl) {
      URL.revokeObjectURL(this.currentObjectUrl);
      this.currentObjectUrl = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore Safari synthesis cancel quirks
      }
    }
  }

  private makeCacheKey(text: string, voiceRole: VoiceRole, rate: number): string {
    const normalizedRate = rate.toFixed(2);
    return `v1:${voiceRole}:${normalizedRate}:${text.trim()}`;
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
      if (cached?.blob) return cached.blob;
    } catch {
      // IndexedDB unavailable in restricted environments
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
    const timeoutId = window.setTimeout(() => controller.abort(), 2600);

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
      if (blob.size < 64) return null;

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
        // Ignore storage quota errors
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

  private speakViaBrowserFallback(text: string, voiceRole: VoiceRole, rate: number): Promise<void> {
    return new Promise((resolve) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        resolve();
        return;
      }

      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = voiceRole === 'english' ? 'en-US' : 'zh-CN';
        utter.rate = rate;
        utter.pitch = voiceRole === 'guide' ? 1.12 : voiceRole === 'hero' ? 1.0 : 1.05;

        const voices = window.speechSynthesis.getVoices();
        const targetLang = voiceRole === 'english' ? 'en' : 'zh';
        const matched = voices.find((v) => v.lang.toLowerCase().startsWith(targetLang));
        if (matched) utter.voice = matched;

        utter.onend = () => resolve();
        utter.onerror = () => resolve();
        window.speechSynthesis.speak(utter);
      } catch {
        resolve();
      }
    });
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
      await this.speakViaBrowserFallback(text, voiceRole, rate);
      return;
    }

    await new Promise<void>((resolve) => {
      try {
        const url = URL.createObjectURL(blob);
        this.currentObjectUrl = url;
        const audio = new Audio(url);
        audio.preload = 'auto';
        this.currentAudio = audio;

        const cleanup = () => {
          if (this.currentObjectUrl === url) {
            URL.revokeObjectURL(url);
            this.currentObjectUrl = null;
          }
          if (this.currentAudio === audio) {
            this.currentAudio = null;
          }
          resolve();
        };

        audio.onended = cleanup;
        audio.onerror = () => {
          cleanup();
          void this.speakViaBrowserFallback(text, voiceRole, rate);
        };

        const playPromise = audio.play();
        if (playPromise) {
          playPromise.catch(() => {
            cleanup();
            void this.speakViaBrowserFallback(text, voiceRole, rate);
          });
        }
      } catch {
        void this.speakViaBrowserFallback(text, voiceRole, rate).then(resolve);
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
