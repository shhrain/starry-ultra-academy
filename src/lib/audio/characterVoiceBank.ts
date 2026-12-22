import { db } from '@/lib/db/dexie';
import { sfx } from '@/lib/audio/sfx';
import { ttsClient } from '@/lib/audio/ttsClient';

export interface CharacterAudioSpec {
  id: string;
  /** Built-in static voice shout file in public/audio/ultimates/<id>.wav (0ms, zero AI call!) */
  voiceUrl: string;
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
    voiceUrl: '/audio/ultimates/tiga.wav',
    tokusatsuSfxUrl: '/audio/tokusatsu/tiga_cry.mp3',
    voiceDelayMs: 520,
    sfxVolume: 0.72,
    battleLine: '光，就在每个小朋友心中！迪迦，哉佩利敖光线！',
    voiceTag: '迪迦原版战吼 + 内置温润英雄原声',
  },
  zero: {
    id: 'zero',
    voiceUrl: '/audio/ultimates/zero.wav',
    tokusatsuSfxUrl: '/audio/tokusatsu/ultraman_clash.mp3',
    voiceDelayMs: 220,
    sfxVolume: 0.65,
    battleLine: '想赢我？你还早两万年呢！看招，赛罗双头镖！',
    voiceTag: '赛罗内置少年战音 + 头镖破空音效',
  },
  z: {
    id: 'z',
    voiceUrl: '/audio/ultimates/z.wav',
    tokusatsuSfxUrl: '/audio/tokusatsu/ultraman_clash.mp3',
    voiceDelayMs: 200,
    sfxVolume: 0.62,
    battleLine: '请念出我的名字吧！泽塔奥特曼！泽斯蒂姆光线！',
    voiceTag: '泽塔内置热血原声 + 雷光爆发音效',
  },
  taro: {
    id: 'taro',
    voiceUrl: '/audio/ultimates/taro.wav',
    tokusatsuSfxUrl: '/audio/tokusatsu/taro_grunt.mp3',
    voiceDelayMs: 460,
    sfxVolume: 0.72,
    battleLine: '奥特六兄弟的力量合体！泰罗，斯特利姆光线！',
    voiceTag: '泰罗原版战吼 + 内置洪亮英雄声线',
  },
  blazar: {
    id: 'blazar',
    voiceUrl: '/audio/ultimates/blazar.wav',
    tokusatsuSfxUrl: '/audio/tokusatsu/ultraman_clash.mp3',
    voiceDelayMs: 180,
    sfxVolume: 0.65,
    battleLine: '哇哦哦哦！冲锋吧！布莱泽，螺旋光矛出击！',
    voiceTag: '布莱泽内置野性战吼 + 光矛破空音效',
  },
  ultraman: {
    id: 'ultraman',
    voiceUrl: '/audio/ultimates/ultraman.wav',
    tokusatsuSfxUrl: '/audio/tokusatsu/ultraman_shuwat.mp3',
    voiceDelayMs: 650,
    sfxVolume: 0.75,
    battleLine: '为了守护美丽的地球！斯派修姆光线，八分光轮！',
    voiceTag: '初代原版“SHUWATCH!” + 经典沉稳原声',
  },
  seven: {
    id: 'seven',
    voiceUrl: '/audio/ultimates/seven.wav',
    tokusatsuSfxUrl: '/audio/tokusatsu/seven_rise.mp3',
    voiceDelayMs: 550,
    sfxVolume: 0.58,
    battleLine: '看好我的冰斧吧！艾梅利姆光线，锁定发射！',
    voiceTag: '赛文原版变身音 + 睿智师父原声',
  },
  geed: {
    id: 'geed',
    voiceUrl: '/audio/ultimates/geed.wav',
    tokusatsuSfxUrl: '/audio/tokusatsu/ultraman_clash.mp3',
    voiceDelayMs: 220,
    sfxVolume: 0.62,
    battleLine: '遇到困难绝不放弃！捷德，毁灭爆裂！',
    voiceTag: '捷德内置热血少年原声',
  },
  leo: {
    id: 'leo',
    voiceUrl: '/audio/ultimates/leo.wav',
    tokusatsuSfxUrl: '/audio/tokusatsu/taro_grunt.mp3',
    voiceDelayMs: 420,
    sfxVolume: 0.68,
    battleLine: '刻苦训练，永不言败！接招吧，雷欧飞踢！',
    voiceTag: '雷欧战吼 + 内置格斗王厚重男声',
  },
  belial: {
    id: 'belial',
    voiceUrl: '/audio/ultimates/belial.wav',
    tokusatsuSfxUrl: '/audio/tokusatsu/vakishim_roar.mp3',
    voiceDelayMs: 480,
    sfxVolume: 0.62,
    battleLine: '哈哈哈！谁敢阻挡我贝利亚大爷？帝斯修姆光线！',
    voiceTag: '暗黑怪兽怒吼 + 内置反派烟嗓原声',
  },
  gomora: {
    id: 'gomora',
    voiceUrl: '/audio/ultimates/gomora.wav',
    tokusatsuSfxUrl: '/audio/tokusatsu/gomora_roar.mp3',
    voiceDelayMs: 780,
    sfxVolume: 0.72,
    battleLine: '吼！我是古代怪兽哥莫拉，尝尝我的超振动波！',
    voiceTag: '哥莫拉原版咆哮 + 内置浑厚怪兽原声',
  },
  baltan: {
    id: 'baltan',
    voiceUrl: '/audio/ultimates/baltan.wav',
    tokusatsuSfxUrl: '/audio/tokusatsu/baltan_laugh.mp3',
    voiceDelayMs: 750,
    sfxVolume: 0.68,
    battleLine: '嘿嘿嘿！猜猜哪一个才是真的我？忍者分身术！',
    voiceTag: '巴尔坦原版“フォッフォッ”笑声 + 外星腔原声',
  },
  zetton: {
    id: 'zetton',
    voiceUrl: '/audio/ultimates/zetton.wav',
    tokusatsuSfxUrl: '/audio/tokusatsu/jirass_roar.mp3',
    voiceDelayMs: 650,
    sfxVolume: 0.62,
    battleLine: '哔波波波！杰顿屏障展开，一兆度火球发射！',
    voiceTag: '特摄怪兽咆哮 + 杰顿冰冷原声',
  },
  eleking: {
    id: 'eleking',
    voiceUrl: '/audio/ultimates/eleking.wav',
    tokusatsuSfxUrl: '/audio/tokusatsu/ultraman_clash.mp3',
    voiceDelayMs: 260,
    sfxVolume: 0.6,
    battleLine: '滋滋滋！艾雷王充电完毕，五十万伏特大放电！',
    voiceTag: '高压电弧雷鸣 + 艾雷王搞怪原声',
  },
  pigmon: {
    id: 'pigmon',
    voiceUrl: '/audio/ultimates/pigmon.wav',
    voiceDelayMs: 120,
    sfxVolume: 0.6,
    battleLine: '叽叽！小朋友你好呀，皮古蒙最喜欢和你做好朋友啦！',
    voiceTag: '皮古蒙软萌可爱童声原声',
  },
  kanegon: {
    id: 'kanegon',
    voiceUrl: '/audio/ultimates/kanegon.wav',
    voiceDelayMs: 120,
    sfxVolume: 0.6,
    battleLine: '叮当叮当！闪亮亮的大金币来咯，咔嚓咔嚓真好吃！',
    voiceTag: '卡内贡机灵小大人原声',
  },
};

export const COLOR_TIMER_SFX_URL = '/audio/tokusatsu/color_timer.mp3';

const CUSTOM_KEY_PREFIX = 'custom-ultimate:';

class CharacterVoiceBank {
  private sfxAudio: HTMLAudioElement | null = null;
  private voiceAudio: HTMLAudioElement | null = null;
  private timerAudio: HTMLAudioElement | null = null;
  private voiceDelayTimer: number | null = null;
  private activeObjectUrl: string | null = null;
  private muted = false;

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) this.stopAll();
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
    if (this.voiceDelayTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.voiceDelayTimer);
      this.voiceDelayTimer = null;
    }
    for (const el of [this.sfxAudio, this.voiceAudio]) {
      if (!el) continue;
      try {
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
   * Play a character's built-in ultimate audio bundle (ZERO runtime AI TTS calls!):
   * 1) Immediately stops any running AI narrator speech
   * 2) Plays bespoke Web Audio beam/thunder/flame synth + authentic original tokusatsu cry/roar MP3
   * 3) Plays either parent's custom uploaded/recorded audio (if set) OR built-in static /audio/ultimates/<id>.wav
   */
  async playUltimate(
    characterId: string,
    sfxStyle: 'beam' | 'electric' | 'flame' | 'sonic' | 'cheer' = 'beam',
  ): Promise<void> {
    if (this.muted || typeof window === 'undefined') return;

    // Stop any lingering AI narration so the built-in battle shout shines cleanly
    ttsClient.stop();
    this.stopAll();

    const spec = CHARACTER_AUDIO_SPECS[characterId] ?? CHARACTER_AUDIO_SPECS.tiga;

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
      if (custom?.blob && custom.blob.size > 128) {
        if (this.activeObjectUrl) URL.revokeObjectURL(this.activeObjectUrl);
        this.activeObjectUrl = URL.createObjectURL(custom.blob);
        voiceSrc = this.activeObjectUrl;
        isCustom = true;
      }
    } catch {
      // Fall back to built-in static clip
    }

    const startVoice = () => {
      if (this.muted) return;
      const vEl = this.ensureAudio('voice');
      if (!vEl) return;
      try {
        vEl.src = voiceSrc;
        vEl.volume = 1.0;
        vEl.playbackRate = 1.0;
        void vEl.play().catch(() => {});
      } catch {
        // Ignore
      }
    };

    const delay = isCustom ? 120 : spec.voiceDelayMs;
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
