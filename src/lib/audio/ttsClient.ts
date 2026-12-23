import { db } from '@/lib/db/dexie';
import type { VoiceRole } from '@/types/curriculum';
import {
  getDefaultRoleVoices,
  isVoiceAllowedForProvider,
  type CatalogProvider,
} from '@/lib/audio/voiceCatalog';

export type VoiceMode = 'auto' | 'native' | 'cloud';

export interface SpeakOptions {
  voiceRole?: VoiceRole;
  /** Optional explicit DashScope voice override (used for auditioning in Parent Portal) */
  voiceOverride?: string;
  rate?: number;
  interrupt?: boolean;
  /** Kept for API compatibility; in auto/cloud mode we still prefer studio DashScope audio */
  instant?: boolean;
}

export interface TtsSnapshot {
  isSpeaking: boolean;
  isLoading: boolean;
  currentText: string;
  voiceRole: VoiceRole;
  voiceMode: VoiceMode;
  lastEngine: 'none' | 'online-mp3' | 'browser-speech';
  lastProvider: string;
  lastVoice: string;
}

type TtsListener = (snapshot: TtsSnapshot) => void;

const CACHE_VERSION = 'v6';
const VOICE_MODE_STORAGE_KEY = 'starry-voice-mode';
const MIGRATION_V5_KEY = 'starry-tts-migrated-v5';
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

function getRoleVoicesStorageKey(provider: CatalogProvider): string {
  if (provider === 'azure') return 'starry-role-voices-azure-v1';
  if (provider === 'gemini') return 'starry-role-voices-gemini-v1';
  return 'starry-role-voices-v1';
}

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
  /** Pure 1.0x default avoids browser WSOLA time-stretching warble on neural WAV audio */
  private globalRate = 1.0;
  private voiceMode: VoiceMode = 'auto';
  private activeProvider: CatalogProvider = 'dashscope';
  private roleVoices: Record<VoiceRole, string> = { ...getDefaultRoleVoices('dashscope') };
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
    lastProvider: '',
    lastVoice: getDefaultRoleVoices('dashscope').hero,
  };

  constructor() {
    if (typeof window !== 'undefined') {
      this.migrateLegacyAudioState();
      this.loadSavedPreferences();
      this.syncActiveProviderFromServer();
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

  /**
   * One-time automatic cleanup when upgrading to v5 studio DashScope pipeline:
   * 1) Purge legacy v1..v4 IndexedDB blobs (which could contain old Google Translate MP3s)
   * 2) Migrate users who previously fell back to 'native' before DashScope was enabled
   */
  private migrateLegacyAudioState() {
    try {
      if (window.localStorage.getItem(MIGRATION_V5_KEY) === '1') return;

      const prevMode = window.localStorage.getItem(VOICE_MODE_STORAGE_KEY);
      if (prevMode === 'native') {
        window.localStorage.setItem(VOICE_MODE_STORAGE_KEY, 'auto');
      }
      window.localStorage.setItem(MIGRATION_V5_KEY, '1');

      void db.ttsCache
        .toArray()
        .then((rows) => {
          const legacyKeys = rows
            .filter((row) => !row.key.startsWith(`${CACHE_VERSION}:`))
            .map((row) => row.key);
          if (legacyKeys.length > 0) {
            return db.ttsCache.bulkDelete(legacyKeys);
          }
          return undefined;
        })
        .catch(() => {});
    } catch {
      // Ignore storage failures in private browsing
    }
  }

  private syncActiveProviderFromServer() {
    if (typeof fetch === 'undefined') return;
    void fetch('/api/capabilities')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { capabilities?: { tts?: { provider?: string } } } | null) => {
        const srv = data?.capabilities?.tts?.provider?.toLowerCase();
        const nextProvider: CatalogProvider =
          srv === 'gemini' ? 'gemini' : srv === 'azure' ? 'azure' : 'dashscope';
        this.setActiveProvider(nextProvider);
      })
      .catch(() => {});
  }

  getActiveProvider(): CatalogProvider {
    return this.activeProvider;
  }

  setActiveProvider(provider: CatalogProvider) {
    if (this.activeProvider === provider) return;
    this.activeProvider = provider;
    this.loadRoleVoicesForProvider(provider);
    this.emit({ lastVoice: this.roleVoices.hero });
  }

  private loadRoleVoicesForProvider(provider: CatalogProvider) {
    const defaults = getDefaultRoleVoices(provider);
    const next: Record<VoiceRole, string> = { ...defaults };
    try {
      const rawVoices = window.localStorage.getItem(getRoleVoicesStorageKey(provider));
      if (rawVoices) {
        const parsed = JSON.parse(rawVoices) as Partial<Record<VoiceRole, string>>;
        for (const role of ['hero', 'guide', 'english'] as const) {
          const candidate = parsed[role];
          if (candidate && isVoiceAllowedForProvider(provider, candidate)) {
            next[role] = candidate;
          }
        }
      }
    } catch {
      // Ignore malformed storage
    }
    this.roleVoices = next;
  }

  private loadSavedPreferences() {
    try {
      const savedMode = window.localStorage.getItem(VOICE_MODE_STORAGE_KEY) as VoiceMode | null;
      if (savedMode === 'auto' || savedMode === 'native' || savedMode === 'cloud') {
        this.voiceMode = savedMode;
        this.snapshot.voiceMode = savedMode;
      }
      this.loadRoleVoicesForProvider(this.activeProvider);
    } catch {
      // Ignore malformed storage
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
      window.localStorage.setItem(VOICE_MODE_STORAGE_KEY, mode);
    }
    this.emit({ voiceMode: mode });
  }

  getVoiceMode(): VoiceMode {
    return this.voiceMode;
  }

  getRoleVoices(): Record<VoiceRole, string> {
    return { ...this.roleVoices };
  }

  setRoleVoice(role: VoiceRole, voiceId: string) {
    if (!isVoiceAllowedForProvider(this.activeProvider, voiceId)) return;
    this.roleVoices = { ...this.roleVoices, [role]: voiceId };
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(
          getRoleVoicesStorageKey(this.activeProvider),
          JSON.stringify(this.roleVoices),
        );
      } catch {
        // Ignore
      }
    }
    this.emit({ lastVoice: voiceId });
  }

  resetRoleVoices() {
    const defaults = getDefaultRoleVoices(this.activeProvider);
    this.roleVoices = { ...defaults };
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(getRoleVoicesStorageKey(this.activeProvider));
      } catch {
        // Ignore
      }
    }
    this.emit({ lastVoice: defaults.hero });
  }

  async clearAudioCache(): Promise<number> {
    try {
      const count = await db.ttsCache.count();
      await db.ttsCache.clear();
      this.onlineTtsHealthy = true;
      this.onlineCooldownUntil = 0;
      return count;
    } catch {
      return 0;
    }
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
    this.globalRate = Math.max(0.8, Math.min(1.2, rate));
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

  private resolveVoiceForRole(voiceRole: VoiceRole, override?: string): string {
    if (override && isVoiceAllowedForProvider(this.activeProvider, override)) return override;
    return this.roleVoices[voiceRole] ?? getDefaultRoleVoices(this.activeProvider)[voiceRole];
  }

  private makeCacheKey(text: string, voiceRole: VoiceRole, voiceId: string): string {
    return `${CACHE_VERSION}:${this.activeProvider}:${voiceRole}:${voiceId}:${text.trim()}`;
  }

  private async getCachedBlobOnly(
    text: string,
    voiceRole: VoiceRole,
    voiceId: string,
  ): Promise<Blob | null> {
    try {
      const cached = await db.ttsCache.get(this.makeCacheKey(text, voiceRole, voiceId));
      if (cached?.blob && cached.blob.size > 128) return cached.blob;
    } catch {
      // Ignore
    }
    return null;
  }

  private async fetchOrCacheBlob(
    text: string,
    voiceRole: VoiceRole,
    voiceId: string,
    rate: number,
  ): Promise<{ blob: Blob; provider: string; voice: string } | null> {
    const cached = await this.getCachedBlobOnly(text, voiceRole, voiceId);
    if (cached) {
      return { blob: cached, provider: `${this.activeProvider}-cache`, voice: voiceId };
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) return null;
    if (Date.now() < this.onlineCooldownUntil) return null;

    const controller = new AbortController();
    this.activeAbortController = controller;
    // Allow generous 12s for first-time synthesis of long storybook paragraphs
    const timeoutId = window.setTimeout(() => controller.abort(), 12000);

    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voiceRole, voice: voiceId, rate }),
        signal: controller.signal,
      });

      if (!res.ok) {
        this.onlineTtsHealthy = false;
        this.onlineCooldownUntil = Date.now() + 15_000;
        return null;
      }

      const providerHeader = res.headers.get('X-TTS-Provider') || 'dashscope';
      const voiceHeader = res.headers.get('X-TTS-Voice') || voiceId;
      const blob = await res.blob();
      if (blob.size < 128) return null;

      this.onlineTtsHealthy = true;
      this.onlineCooldownUntil = 0;

      // Only permanently cache genuine primary AI TTS audio (never cache fallback MP3!)
      const isFallback = providerHeader.includes('fallback');
      if (!isFallback) {
        try {
          await db.ttsCache.put({
            key: this.makeCacheKey(text, voiceRole, voiceId),
            mimeType: blob.type || 'audio/wav',
            blob,
            createdAt: new Date().toISOString(),
          });
        } catch {
          // Ignore quota
        }
      }

      return { blob, provider: providerHeader, voice: voiceHeader };
    } catch {
      if (!controller.signal.aborted) {
        this.onlineTtsHealthy = false;
        this.onlineCooldownUntil = Date.now() + 15_000;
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
        voices.find(
          (v) => /en[-_]US/i.test(v.lang) && /natural|aria|ana|samantha|google/i.test(v.name),
        ) ||
        voices.find((v) => /en[-_]US/i.test(v.lang)) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
        null
      );
    }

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

      this.emit({
        isLoading: false,
        isSpeaking: true,
        currentText: text,
        voiceRole,
        lastProvider: 'browser-native',
        lastVoice: voice?.name || '系统语音',
      });

      for (const chunk of chunks) {
        if (token !== this.requestCounter) return startedAny;
        await new Promise<void>((resolve) => {
          const utter = new SpeechSynthesisUtterance(chunk);
          this.activeUtterance = utter;
          utter.lang = voiceRole === 'english' ? 'en-US' : 'zh-CN';
          utter.rate = Math.max(0.8, Math.min(1.2, rate));
          utter.pitch = 1.0;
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
            this.emit({
              lastEngine: 'browser-speech',
              lastProvider: 'browser-native',
              isSpeaking: true,
              isLoading: false,
            });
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
    provider: string,
    voiceName: string,
  ): Promise<boolean> {
    const audio = this.ensureAudioElement();
    if (!audio) return false;

    return new Promise<boolean>((resolve) => {
      try {
        const url = URL.createObjectURL(blob);
        if (this.currentObjectUrl) URL.revokeObjectURL(this.currentObjectUrl);
        this.currentObjectUrl = url;

        audio.volume = 1;
        // CRITICAL: Keep playbackRate strictly 1.0 near default so Chrome/Safari NEVER apply
        // WSOLA pitch-preserving time-stretch DSP (which makes human neural audio sound metallic!).
        audio.playbackRate =
          Math.abs(rate - 1.0) <= 0.04 ? 1.0 : Math.max(0.85, Math.min(1.2, rate));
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
                lastProvider: provider,
                lastVoice: voiceName,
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
            lastProvider: provider,
            lastVoice: voiceName,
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
    const voiceId = this.resolveVoiceForRole(voiceRole, options.voiceOverride);
    const rate = options.rate ?? this.globalRate;
    const interrupt = options.interrupt ?? true;

    if (interrupt) this.stop();
    const token = ++this.requestCounter;

    // 1. Explicit native-only mode (chosen by parent) -> instant device voice
    if (this.voiceMode === 'native') {
      const ok = await this.speakViaBrowserNative(clean, voiceRole, rate, token);
      if (ok || token !== this.requestCounter) return;
    }

    // 2. Local v5 IndexedDB studio cache hit -> 0ms instant natural voice!
    const cached = await this.getCachedBlobOnly(clean, voiceRole, voiceId);
    if (token !== this.requestCounter) return;
    if (cached) {
      const played = await this.playBlobAudio(
        cached,
        clean,
        voiceRole,
        rate,
        token,
        `${this.activeProvider}-cache`,
        voiceId,
      );
      if (played || token !== this.requestCounter) return;
    }

    // 3. Fetch studio-grade Alibaba DashScope qwen3-tts-flash & permanently cache in IndexedDB!
    this.emit({
      isLoading: true,
      isSpeaking: false,
      currentText: clean,
      voiceRole,
      lastVoice: voiceId,
    });

    const result = await this.fetchOrCacheBlob(clean, voiceRole, voiceId, rate);
    if (token !== this.requestCounter) return;

    if (result) {
      const played = await this.playBlobAudio(
        result.blob,
        clean,
        voiceRole,
        rate,
        token,
        result.provider,
        result.voice,
      );
      if (played || token !== this.requestCounter) return;
    }

    // 4. Seamless guaranteed fallback to browser native voice if offline/blocked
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
      rate: opts?.rate ?? this.globalRate,
    });
  }

  preload(_lines: Array<{ text: string; voiceRole?: VoiceRole }>): void {
    // Avoid speculative TTS calls so commercial free quota (e.g. DashScope 10K) is only spent on played lines.
    return;
  }
}

export const ttsClient = new TtsAudioManager();
