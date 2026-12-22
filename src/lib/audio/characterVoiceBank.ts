import { db } from '@/lib/db/dexie';
import { sfx } from '@/lib/audio/sfx';
import { ttsClient } from '@/lib/audio/ttsClient';

export interface CharacterAudioSpec {
  id: string;
  /** Built-in static voice shout file in public/audio/ultimates/<id>.wav (0ms, zero AI call!) */
  voiceUrl: string;
  /** Exact measured duration of the built-in voice clip in ms */
  voiceDurationMs: number;
  /** Authentic original tokusatsu show sound clip in public/audio/tokusatsu/*.mp3 */
  tokusatsuSfxUrl?: string;
  /** Delay before starting the voice shout so authentic cry/roar hits cleanly first */
  voiceDelayMs: number;
  /** Volume of tokusatsu show SFX layer (0..1) */
  sfxVolume: number;
  /** Iconic battle line matching the built-in clip */
  battleLine: string;
  /** Short badge describing the built-in voice style */
  voiceTag: string;
}

export const CHARACTER_AUDIO_SPECS: Record<string, CharacterAudioSpec> = {
  tiga: {
    id: 'tiga',
    voiceUrl: '/audio/ultimates/tiga.mp3',
    voiceDurationMs: 4800,
    tokusatsuSfxUrl: '/audio/tokusatsu/tiga_cry.mp3',
    voiceDelayMs: 380,
    sfxVolume: 0.72,
    battleLine: '把光汇聚起来吧！迪迦！哉佩利敖光线，发射！',
    voiceTag: '迪迦原版战吼 + 激昂热血原声',
  },
  zero: {
    id: 'zero',
    voiceUrl: '/audio/ultimates/zero.mp3',
    voiceDurationMs: 5400,
    tokusatsuSfxUrl: '/audio/tokusatsu/ultraman_clash.mp3',
    voiceDelayMs: 160,
    sfxVolume: 0.62,
    battleLine: '想赢我？你还早两万年呢！看招！赛罗双头镖！',
    voiceTag: '赛罗热血激昂怒吼 + 头镖破空音效',
  },
  z: {
    id: 'z',
    voiceUrl: '/audio/ultimates/z.mp3',
    voiceDurationMs: 4248,
    tokusatsuSfxUrl: '/audio/tokusatsu/ultraman_clash.mp3',
    voiceDelayMs: 150,
    sfxVolume: 0.6,
    battleLine: '请念出我的名字吧！泽塔奥特曼！泽斯蒂姆光线！',
    voiceTag: '泽塔震撼激燃原声 + 雷光爆发音效',
  },
  taro: {
    id: 'taro',
    voiceUrl: '/audio/ultimates/taro.mp3',
    voiceDurationMs: 4320,
    tokusatsuSfxUrl: '/audio/tokusatsu/taro_grunt.mp3',
    voiceDelayMs: 340,
    sfxVolume: 0.72,
    battleLine: '奥特六兄弟的力量，燃烧吧！斯特利姆光线！',
    voiceTag: '泰罗原版战吼 + 炽热燃烧必杀原声',
  },
  blazar: {
    id: 'blazar',
    voiceUrl: '/audio/ultimates/blazar.mp3',
    voiceDurationMs: 4296,
    tokusatsuSfxUrl: '/audio/tokusatsu/ultraman_clash.mp3',
    voiceDelayMs: 140,
    sfxVolume: 0.64,
    battleLine: '哇哦哦哦！冲锋！螺旋光矛，给我穿破星空！',
    voiceTag: '布莱泽狂野冲锋怒吼 + 光矛破空音效',
  },
  ultraman: {
    id: 'ultraman',
    voiceUrl: '/audio/ultimates/ultraman.mp3',
    voiceDurationMs: 5040,
    tokusatsuSfxUrl: '/audio/tokusatsu/ultraman_shuwat.mp3',
    voiceDelayMs: 480,
    sfxVolume: 0.74,
    battleLine: '为了守护地球！看招！斯派修姆光线，八分光轮！',
    voiceTag: '初代原版“SHUWATCH!” + 铿锵激昂原声',
  },
  seven: {
    id: 'seven',
    voiceUrl: '/audio/ultimates/seven.mp3',
    voiceDurationMs: 4464,
    tokusatsuSfxUrl: '/audio/tokusatsu/seven_rise.mp3',
    voiceDelayMs: 420,
    sfxVolume: 0.56,
    battleLine: '冰斧出击！艾梅利姆光线，全功率锁定发射！',
    voiceTag: '赛文原版变身音 + 低沉霸气必杀原声',
  },
  geed: {
    id: 'geed',
    voiceUrl: '/audio/ultimates/geed.mp3',
    voiceDurationMs: 4896,
    tokusatsuSfxUrl: '/audio/tokusatsu/ultraman_clash.mp3',
    voiceDelayMs: 160,
    sfxVolume: 0.6,
    battleLine: '遇到困难绝不放弃！捷德！毁灭爆裂，冲呀！',
    voiceTag: '捷德少年爆发激燃原声',
  },
  leo: {
    id: 'leo',
    voiceUrl: '/audio/ultimates/leo.mp3',
    voiceDurationMs: 4536,
    tokusatsuSfxUrl: '/audio/tokusatsu/taro_grunt.mp3',
    voiceDelayMs: 320,
    sfxVolume: 0.68,
    battleLine: '哈呀！刻苦训练绝不认输！接招吧，雷欧飞踢！',
    voiceTag: '雷欧格斗战吼 + 热血飞踢激燃原声',
  },
  belial: {
    id: 'belial',
    voiceUrl: '/audio/ultimates/belial.mp3',
    voiceDurationMs: 4944,
    tokusatsuSfxUrl: '/audio/tokusatsu/vakishim_roar.mp3',
    voiceDelayMs: 380,
    sfxVolume: 0.58,
    battleLine: '哼哈哈哈！谁敢阻挡我贝利亚！帝斯修姆光线！',
    voiceTag: '暗黑怒吼 + 低沉霸道贝利亚原声',
  },
  gomora: {
    id: 'gomora',
    voiceUrl: '/audio/ultimates/gomora.mp3',
    voiceDurationMs: 5064,
    tokusatsuSfxUrl: '/audio/tokusatsu/gomora_roar.mp3',
    voiceDelayMs: 560,
    sfxVolume: 0.68,
    battleLine: '吼！古代怪兽哥莫拉来了！尝尝我的超振动波！',
    voiceTag: '哥莫拉原版咆哮 + 霸气低沉怪兽原声',
  },
  baltan: {
    id: 'baltan',
    voiceUrl: '/audio/ultimates/baltan.mp3',
    voiceDurationMs: 4560,
    tokusatsuSfxUrl: '/audio/tokusatsu/baltan_laugh.mp3',
    voiceDelayMs: 560,
    sfxVolume: 0.66,
    battleLine: '嘿嘿嘿！猜猜哪一个才是真的我？忍者分身术！',
    voiceTag: '巴尔坦原版“フォッフォッ”笑声 + 鬼魅俏皮原声',
  },
  zetton: {
    id: 'zetton',
    voiceUrl: '/audio/ultimates/zetton.mp3',
    voiceDurationMs: 4656,
    tokusatsuSfxUrl: '/audio/tokusatsu/jirass_roar.mp3',
    voiceDelayMs: 480,
    sfxVolume: 0.58,
    battleLine: '哔波波波！杰顿屏障展开！一兆度火球，发射！',
    voiceTag: '特摄怪兽咆哮 + 低沉压迫杰顿原声',
  },
  eleking: {
    id: 'eleking',
    voiceUrl: '/audio/ultimates/eleking.mp3',
    voiceDurationMs: 4128,
    tokusatsuSfxUrl: '/audio/tokusatsu/ultraman_clash.mp3',
    voiceDelayMs: 200,
    sfxVolume: 0.58,
    battleLine: '滋滋滋！艾雷王满电啦！五十万伏特大放电！',
    voiceTag: '高压电弧雷鸣 + 搞怪活力艾雷王原声',
  },
  pigmon: {
    id: 'pigmon',
    voiceUrl: '/audio/ultimates/pigmon.mp3',
    voiceDurationMs: 6144,
    voiceDelayMs: 100,
    sfxVolume: 0.55,
    battleLine: '叽叽！小朋友你好呀，皮古蒙最喜欢和你做好朋友啦！',
    voiceTag: '皮古蒙超萌童声原声',
  },
  kanegon: {
    id: 'kanegon',
    voiceUrl: '/audio/ultimates/kanegon.mp3',
    voiceDurationMs: 5856,
    voiceDelayMs: 100,
    sfxVolume: 0.55,
    battleLine: '叮当叮当！闪亮亮的大金币来咯，咔嚓咔嚓真好吃！',
    voiceTag: '卡内贡活泼小顽童原声',
  },
};

export const COLOR_TIMER_SFX_URL = '/audio/tokusatsu/color_timer.mp3';

const CUSTOM_KEY_PREFIX = 'custom-ultimate:';

type UltimateEndedListener = (characterId: string) => void;

class CharacterVoiceBank {
  private sfxAudio: HTMLAudioElement | null = null;
  private voiceAudio: HTMLAudioElement | null = null;
  private timerAudio: HTMLAudioElement | null = null;
  private voiceDelayTimer: number | null = null;
  private finishSafetyTimer: number | null = null;
  private postSpeechHoldTimer: number | null = null;
  private activeObjectUrl: string | null = null;
  private playToken = 0;
  private muted = false;
  private endedListeners = new Set<UltimateEndedListener>();

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) this.stopAll();
  }

  isMuted(): boolean {
    return this.muted;
  }

  /** Subscribe to be notified the exact moment a character's built-in battle shout finishes playing */
  onUltimateEnded(listener: UltimateEndedListener): () => void {
    this.endedListeners.add(listener);
    return () => {
      this.endedListeners.delete(listener);
    };
  }

  private notifyEnded(characterId: string, token: number) {
    if (token !== this.playToken) return;
    if (this.finishSafetyTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.finishSafetyTimer);
      this.finishSafetyTimer = null;
    }
    if (this.postSpeechHoldTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.postSpeechHoldTimer);
      this.postSpeechHoldTimer = null;
    }
    for (const listener of this.endedListeners) {
      listener(characterId);
    }
  }

  private ensureAudio(slot: 'sfx' | 'voice' | 'timer'): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    const existing =
      slot === 'sfx' ? this.sfxAudio : slot === 'voice' ? this.voiceAudio : this.timerAudio;
    if (existing) return existing;

    const el = new Audio();
    el.preload = 'auto';
    el.setAttribute('playsinline', 'true');
    el.setAttribute('webkit-playsinline', 'true');

    if (slot === 'sfx') this.sfxAudio = el;
    else if (slot === 'voice') this.voiceAudio = el;
    else this.timerAudio = el;
    return el;
  }

  stopAll() {
    this.playToken += 1;
    if (typeof window !== 'undefined') {
      if (this.voiceDelayTimer !== null) {
        window.clearTimeout(this.voiceDelayTimer);
        this.voiceDelayTimer = null;
      }
      if (this.finishSafetyTimer !== null) {
        window.clearTimeout(this.finishSafetyTimer);
        this.finishSafetyTimer = null;
      }
      if (this.postSpeechHoldTimer !== null) {
        window.clearTimeout(this.postSpeechHoldTimer);
        this.postSpeechHoldTimer = null;
      }
    }
    for (const el of [this.sfxAudio, this.voiceAudio]) {
      if (!el) continue;
      try {
        el.onended = null;
        el.onerror = null;
        el.pause();
        el.currentTime = 0;
      } catch {
        // Ignore
      }
    }
    if (this.activeObjectUrl) {
      URL.revokeObjectURL(this.activeObjectUrl);
      this.activeObjectUrl = null;
    }
  }

  /** Play the real original Ultraman TV Color Timer "di-dong! di-dong!" chime */
  playRealColorTimer() {
    if (this.muted || typeof window === 'undefined') return;
    const el = this.ensureAudio('timer');
    if (!el) {
      sfx.playTimerBlink();
      return;
    }
    try {
      el.pause();
      el.currentTime = 0;
      el.volume = 0.72;
      el.src = COLOR_TIMER_SFX_URL;
      const p = el.play();
      if (p) {
        p.catch(() => sfx.playTimerBlink());
      }
    } catch {
      sfx.playTimerBlink();
    }
  }

  /**
   * Play a character's built-in ultimate audio bundle (ZERO runtime AI TTS calls!)
   * and notify SignatureMoveOverlay the exact moment the battle shout completes so
   * visuals NEVER cut off mid-sentence!
   */
  async playUltimate(
    characterId: string,
    sfxStyle: 'beam' | 'electric' | 'flame' | 'sonic' | 'cheer' = 'beam',
  ): Promise<void> {
    if (typeof window === 'undefined') return;

    ttsClient.stop();
    this.stopAll();
    const token = ++this.playToken;
    const spec = CHARACTER_AUDIO_SPECS[characterId] ?? CHARACTER_AUDIO_SPECS.tiga;

    // If muted, still let the animation play cleanly for a comfortable 3.6s then fade out
    if (this.muted) {
      this.finishSafetyTimer = window.setTimeout(() => {
        this.notifyEnded(characterId, token);
      }, 3600);
      return;
    }

    // 1. Trigger synchronized Web Audio beam/lightning/flame/coin synth layer
    sfx.playSignatureMoveFx(sfxStyle);

    // 2. Trigger authentic original tokusatsu show sound clip immediately (0ms!)
    if (spec.tokusatsuSfxUrl) {
      const sfxEl = this.ensureAudio('sfx');
      if (sfxEl) {
        try {
          sfxEl.src = spec.tokusatsuSfxUrl;
          sfxEl.volume = spec.sfxVolume;
          sfxEl.playbackRate = 1.0;
          void sfxEl.play().catch(() => {});
        } catch {
          // Ignore
        }
      }
    }

    // 3. Check if parent uploaded/recorded a custom audio clip for this character in IndexedDB
    let voiceSrc = spec.voiceUrl;
    let isCustom = false;
    try {
      const custom = await db.ttsCache.get(`${CUSTOM_KEY_PREFIX}${characterId}`);
      if (token !== this.playToken) return;
      if (custom?.blob && custom.blob.size > 128) {
        if (this.activeObjectUrl) URL.revokeObjectURL(this.activeObjectUrl);
        this.activeObjectUrl = URL.createObjectURL(custom.blob);
        voiceSrc = this.activeObjectUrl;
        isCustom = true;
      }
    } catch {
      // Fall back to built-in static clip
    }

    const delay = isCustom ? 120 : spec.voiceDelayMs;
    const expectedTotalMs = delay + spec.voiceDurationMs;

    // Safety fallback timer in case audio fails or autoplay is restricted (never cuts early!)
    this.finishSafetyTimer = window.setTimeout(() => {
      this.notifyEnded(characterId, token);
    }, Math.max(4200, expectedTotalMs + 1400));

    const startVoice = () => {
      if (this.muted || token !== this.playToken) return;
      const vEl = this.ensureAudio('voice');
      if (!vEl) return;

      const handleFinish = () => {
        if (token !== this.playToken) return;
        vEl.onended = null;
        vEl.onerror = null;
        // Brief 260ms heroic breath after the last syllable before starting smooth fade-out
        this.postSpeechHoldTimer = window.setTimeout(() => {
          this.notifyEnded(characterId, token);
        }, 260);
      };

      try {
        vEl.onended = handleFinish;
        vEl.onerror = () => {
          if (token !== this.playToken) return;
          // If voice file somehow failed to load, let the visual stay at least 3.2s
          this.postSpeechHoldTimer = window.setTimeout(() => {
            this.notifyEnded(characterId, token);
          }, 2600);
        };
        vEl.src = voiceSrc;
        vEl.volume = 1.0;
        vEl.playbackRate = 1.0;
        const p = vEl.play();
        if (p) {
          p.catch(() => {
            // Autoplay blocked fallback: let visual complete gracefully at expected duration
            if (token !== this.playToken) return;
            this.postSpeechHoldTimer = window.setTimeout(() => {
              this.notifyEnded(characterId, token);
            }, spec.voiceDurationMs);
          });
        }
      } catch {
        // Safety timer handles completion
      }
    };

    if (delay <= 0) {
      startVoice();
    } else {
      this.voiceDelayTimer = window.setTimeout(() => {
        this.voiceDelayTimer = null;
        startVoice();
      }, delay);
    }
  }

  async saveCustomAudio(characterId: string, blob: Blob): Promise<void> {
    await db.ttsCache.put({
      key: `${CUSTOM_KEY_PREFIX}${characterId}`,
      mimeType: blob.type || 'audio/mpeg',
      blob,
      createdAt: new Date().toISOString(),
    });
  }

  async clearCustomAudio(characterId: string): Promise<void> {
    await db.ttsCache.delete(`${CUSTOM_KEY_PREFIX}${characterId}`);
  }

  async listCustomAudioIds(): Promise<string[]> {
    try {
      const all = await db.ttsCache.toArray();
      return all
        .filter((r) => r.key.startsWith(CUSTOM_KEY_PREFIX))
        .map((r) => r.key.slice(CUSTOM_KEY_PREFIX.length));
    } catch {
      return [];
    }
  }
}

export const characterVoiceBank = new CharacterVoiceBank();
