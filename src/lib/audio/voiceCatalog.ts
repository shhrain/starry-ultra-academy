import type { VoiceRole } from '@/types/curriculum';

export interface VoicePreset {
  id: string;
  name: string;
  tagline: string;
  sampleText: string;
}

export const DEFAULT_ROLE_VOICES: Record<VoiceRole, string> = {
  hero: 'Kai',
  guide: 'Mia',
  english: 'Jennifer',
};

export const ROLE_VOICE_PRESETS: Record<VoiceRole, VoicePreset[]> = {
  hero: [
    {
      id: 'Kai',
      name: '凯 · 温润自然男声（推荐）',
      tagline: '声音松弛真实、有磁性，像暖心大哥哥陪孩子探险',
      sampleText: '你好呀小小光之战士！我是迪迦奥特曼，今天我们一起去宇宙探险吧！',
    },
    {
      id: 'Moon',
      name: '月白 · 率性少年英雄',
      tagline: '清爽有朝气，很有赛罗、泽塔的年轻战士感',
      sampleText: '赛罗奥特曼报到！你还早两万年呢，快来和我一起发射光线吧！',
    },
    {
      id: 'Pip',
      name: '调皮小新 · 童真男童音',
      tagline: '活泼调皮的小男孩声音，像同龄小伙伴一起玩',
      sampleText: '哇塞，快看呀！前面有一只酷酷的哥莫拉，我们快去认识它吧！',
    },
    {
      id: 'Mochi',
      name: '沙小弥 · 机灵小大人',
      tagline: '聪明伶俐的小童声，趣味互动感超强',
      sampleText: '哈哈，这道数字小谜题难不倒我们，一起动动脑筋就能闯关！',
    },
    {
      id: 'Ethan',
      name: '晨煦 · 阳光标准男声',
      tagline: '阳光响亮的标准普通话大哥哥',
      sampleText: '光之力量已经充满，准备好开启今天的星际学习之旅了吗？',
    },
  ],
  guide: [
    {
      id: 'Mia',
      name: '乖小妹 · 亲切幼师女声（推荐）',
      tagline: '温顺自然不生硬，像幼儿园老师温柔引导',
      sampleText: '太棒啦，你观察得真仔细！我们翻到下一页，看看星宝发现了什么秘密吧。',
    },
    {
      id: 'Seren',
      name: '小婉 · 温柔绘本旁白',
      tagline: '轻柔细腻、故事感极强，最适合绘本与大百科朗读',
      sampleText: '很久很久以前，在遥远的星云里，有一颗闪闪发光的蓝色星球。',
    },
    {
      id: 'Nini',
      name: '邻家妹妹 · 软糯亲切姐姐',
      tagline: '像邻家姐姐在耳边讲故事，柔和自然',
      sampleText: '星宝来啦！今天你想先去哪一颗星球玩游戏呀？',
    },
    {
      id: 'Bella',
      name: '萌宝 · 可爱软萌童声',
      tagline: '软萌小萝莉音色，充满童趣',
      sampleText: '哇，星星一闪一闪亮晶晶，我们一起来数一数有几颗吧！',
    },
    {
      id: 'Momo',
      name: '茉兔 · 活泼元气女声',
      tagline: '俏皮生动，语气起伏丰富不呆板',
      sampleText: '叮咚！淘气小怪兽藏在这里啦，快用你的智慧光线收服它！',
    },
    {
      id: 'Cherry',
      name: '芊悦 · 阳光清晰女声',
      tagline: '清晰明亮、播报感标准',
      sampleText: '跟着我一起读一遍吧，你一定能读得又清楚又响亮！',
    },
  ],
  english: [
    {
      id: 'Jennifer',
      name: '詹妮弗 · 地道美式女声（推荐）',
      tagline: '母语级自然美式英语，吐字清晰圆润，零中式口音',
      sampleText: 'Hello little hero! A is for Apple! Great job!',
    },
    {
      id: 'Aiden',
      name: '艾登 · 阳光美式男声',
      tagline: '自然温和的标准美式英文男声',
      sampleText: 'Awesome! Star, sun, and spaceship! Let us read together!',
    },
    {
      id: 'Ryan',
      name: '甜茶 · 表现力英文男声',
      tagline: '富有戏剧张力和故事感的英语声线',
      sampleText: 'Wow! Look at that bright star in the sky! You did it!',
    },
  ],
};

export const ALLOWED_DASHSCOPE_VOICES = new Set<string>([
  ...ROLE_VOICE_PRESETS.hero.map((v) => v.id),
  ...ROLE_VOICE_PRESETS.guide.map((v) => v.id),
  ...ROLE_VOICE_PRESETS.english.map((v) => v.id),
  'Serena',
]);

export function getVoiceLabel(voiceId: string): string {
  for (const role of ['hero', 'guide', 'english'] as const) {
    const found = ROLE_VOICE_PRESETS[role].find((v) => v.id === voiceId);
    if (found) return found.name.split('·')[0].trim();
  }
  return voiceId;
}
