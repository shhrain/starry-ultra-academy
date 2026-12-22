import type { VoiceRole } from '@/types/curriculum';

export interface VoicePreset {
  id: string;
  name: string;
  group: string;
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
    // 标准英雄与大哥哥
    {
      id: 'Kai',
      name: '凯 · 温润自然男声（推荐）',
      group: '英雄主力声线',
      tagline: '声音松弛真实、有磁性，像暖心大哥哥陪孩子探险',
      sampleText: '你好呀小小光之战士！我是迪迦奥特曼，今天我们一起去宇宙探险吧！',
    },
    {
      id: 'Moon',
      name: '月白 · 率性少年英雄',
      group: '英雄主力声线',
      tagline: '清爽有朝气，很有赛罗、泽塔的年轻战士感',
      sampleText: '赛罗奥特曼报到！你还早两万年呢，快来和我一起发射光线吧！',
    },
    {
      id: 'Ethan',
      name: '晨煦 · 阳光标准男声',
      group: '英雄主力声线',
      tagline: '阳光响亮的标准普通话大哥哥',
      sampleText: '光之力量已经充满，准备好开启今天的星际学习之旅了吗？',
    },
    {
      id: 'Neil',
      name: '阿闻 · 洪亮正气队长',
      group: '英雄主力声线',
      tagline: '字正腔圆、气场浑厚，像新闻播音员与奥特队长',
      sampleText: '全体光之战士集合！新的宇宙数学任务现在开始！',
    },
    {
      id: 'Arthur',
      name: '徐大爷 · 亲切厚重长辈',
      group: '英雄主力声线',
      tagline: '质朴温暖的爸爸/爷爷声线，听起来格外安心',
      sampleText: '好孩子，慢慢想不着急，动动小脑筋你一定能答对！',
    },
    {
      id: 'Eldric Sage',
      name: '沧明子 · 睿智光之师父',
      group: '英雄主力声线',
      tagline: '沉稳有智慧的师父声线，很像赛文与奥特之父',
      sampleText: '真正的光之力量，藏在每天坚持思考和学习里哦。',
    },
    // 童声小伙伴与个性反派
    {
      id: 'Pip',
      name: '调皮小新 · 童真男童音',
      group: '童声伙伴与趣味人设',
      tagline: '活泼调皮的小男孩声音，像同龄小伙伴一起玩',
      sampleText: '哇塞，快看呀！前面有一只酷酷的哥莫拉，我们快去认识它吧！',
    },
    {
      id: 'Mochi',
      name: '沙小弥 · 机灵小大人',
      group: '童声伙伴与趣味人设',
      tagline: '聪明伶俐的小童声，趣味互动感超强',
      sampleText: '哈哈，这道数字小谜题难不倒我们，一起动动脑筋就能闯关！',
    },
    {
      id: 'Vincent',
      name: '田叔 · 磁性烟嗓反派风',
      group: '童声伙伴与趣味人设',
      tagline: '沧桑厚重带点酷酷的霸气感，孩子觉得超像大怪兽',
      sampleText: '哈哈，小小光之战士，敢不敢来挑战这道星际难题？',
    },
    {
      id: 'Nofish',
      name: '不吃鱼 · 随性搞笑大哥哥',
      group: '童声伙伴与趣味人设',
      tagline: '幽默接地气、带点俏皮口音的轻松声线',
      sampleText: '嘿嘿，这只淘气怪兽藏得真好，不过肯定逃不过你的火眼金睛！',
    },
    // 趣味方言彩蛋
    {
      id: 'Dylan',
      name: 'Dylan · 京腔活力男声',
      group: '趣味方言彩蛋',
      tagline: '带地道北京儿化音的活泼青年声线，超逗趣',
      sampleText: '嘿，小战士今儿个状态真不错，咱们一块儿闯关去！',
    },
    {
      id: 'Eric',
      name: 'Eric · 四川话幽默男声',
      group: '趣味方言彩蛋',
      tagline: '巴适得板的可爱川味男声，逗娃开心神器',
      sampleText: '哇塞，你答得太安逸咯！奥特曼为你点个大大的赞！',
    },
    {
      id: 'Peter',
      name: 'Peter · 天津相声风男声',
      group: '趣味方言彩蛋',
      tagline: '自带相声幽默感的快乐天津腔',
      sampleText: '哎呀妈呀，小伙子真机灵，这道题一下就答对了！',
    },
    {
      id: 'Rocky',
      name: 'Rocky · 港风粤语男声',
      group: '趣味方言彩蛋',
      tagline: '帅气港风粤语腔，体验双语趣味',
      sampleText: '你好呀小小光之战士！今日同迪迦一齐去探险啦！',
    },
  ],
  guide: [
    // 幼师与绘本推荐
    {
      id: 'Mia',
      name: '乖小妹 · 亲切幼师女声（推荐）',
      group: '绘本与幼师推荐',
      tagline: '温顺自然不生硬，像幼儿园老师温柔引导',
      sampleText: '太棒啦，你观察得真仔细！我们翻到下一页，看看星宝发现了什么秘密吧。',
    },
    {
      id: 'Seren',
      name: '小婉 · 温柔睡前绘本旁白',
      group: '绘本与幼师推荐',
      tagline: '轻柔细腻、故事感极强，最适合绘本与大百科朗读',
      sampleText: '很久很久以前，在遥远的星云里，有一颗闪闪发光的蓝色星球。',
    },
    {
      id: 'Nini',
      name: '邻家妹妹 · 软糯亲切姐姐',
      group: '绘本与幼师推荐',
      tagline: '像邻家姐姐在耳边讲故事，柔和自然',
      sampleText: '星宝来啦！今天你想先去哪一颗星球玩游戏呀？',
    },
    {
      id: 'Maia',
      name: '四月 · 知性妈妈故事音',
      group: '绘本与幼师推荐',
      tagline: '温柔知性，像妈妈轻声给孩子读绘本',
      sampleText: '让我们一起深呼吸，像光之巨人一样勇敢又耐心地思考吧。',
    },
    {
      id: 'Cherry',
      name: '芊悦 · 阳光清晰标准女声',
      group: '绘本与幼师推荐',
      tagline: '清晰明亮、咬字标准，适合语文识字跟读',
      sampleText: '跟着我一起读一遍吧，你一定能读得又清楚又响亮！',
    },
    // 萌宝童声与动漫俏皮
    {
      id: 'Bella',
      name: '萌宝 · 可爱软萌童声',
      group: '童声与活泼动漫',
      tagline: '软萌小萝莉音色，充满童趣',
      sampleText: '哇，星星一闪一闪亮晶晶，我们一起来数一数有几颗吧！',
    },
    {
      id: 'Momo',
      name: '茉兔 · 活泼元气女声',
      group: '童声与活泼动漫',
      tagline: '俏皮生动，语气起伏丰富不呆板',
      sampleText: '叮咚！淘气小怪兽藏在这里啦，快用你的智慧光线收服它！',
    },
    {
      id: 'Bunny',
      name: '萌小姬 · 甜美童话精灵',
      group: '童声与活泼动漫',
      tagline: '萌属性满格的星光精灵专属感',
      sampleText: '星宝施展魔法啦，给你变出一颗闪亮亮的能量宝石！',
    },
    {
      id: 'Stella',
      name: '阿月 · 迷糊可爱少女音',
      group: '童声与活泼动漫',
      tagline: '可爱轻快、富有故事角色感',
      sampleText: '哎呀，小怪兽把数字藏到哪里去啦？快来帮我找一找！',
    },
    {
      id: 'Chelsie',
      name: '千雪 · 二次元动漫甜声',
      group: '童声与活泼动漫',
      tagline: '清甜动漫女主角声线',
      sampleText: '太厉害了，你简直是宇宙最聪明的星际小天才！',
    },
    {
      id: 'Vivian',
      name: '十三 · 个性俏皮姐姐',
      group: '童声与活泼动漫',
      tagline: '带点小傲娇又很宠孩子的灵动语气',
      sampleText: '哼哼，这点小题目肯定难不倒我的光之小搭档！',
    },
    // 趣味方言女声
    {
      id: 'Sunny',
      name: 'Sunny · 甜美四川话姐姐',
      group: '趣味方言彩蛋',
      tagline: '软甜可爱的川味女声，听故事笑哈哈',
      sampleText: '乖乖，这个字你认识不嘛？跟着姐姐念一遍嘛！',
    },
    {
      id: 'Kiki',
      name: 'Kiki · 港风甜妹粤语',
      group: '趣味方言彩蛋',
      tagline: '甜美港风粤语女声',
      sampleText: '好叻呀小朋友！我哋一齐去睇下下一个故事啦！',
    },
  ],
  english: [
    {
      id: 'Jennifer',
      name: '詹妮弗 · 地道美式女声（推荐）',
      group: '母语英语启蒙',
      tagline: '电影级自然美式英语，吐字清晰圆润，零中式口音',
      sampleText: 'Hello little hero! A is for Apple! Great job!',
    },
    {
      id: 'Aiden',
      name: '艾登 · 阳光美式男声',
      group: '母语英语启蒙',
      tagline: '自然温和的标准美式英文男声',
      sampleText: 'Awesome! Star, sun, and spaceship! Let us read together!',
    },
    {
      id: 'Ryan',
      name: '甜茶 · 故事感英文男声',
      group: '母语英语启蒙',
      tagline: '富有戏剧张力和故事感的英语声线',
      sampleText: 'Wow! Look at that bright star in the sky! You did it!',
    },
    {
      id: 'Katerina',
      name: '卡捷琳娜 · 清晰国际女声',
      group: '母语英语启蒙',
      tagline: '吐字饱满清晰、韵律优雅的国际英语声线',
      sampleText: 'Super hero! Can you find the red apple and the blue fish?',
    },
    {
      id: 'Serena',
      name: '苏瑶 · 温柔双语姐姐',
      group: '双语过渡声线',
      tagline: '语速平缓柔和，中英文过渡非常自然',
      sampleText: 'Good job! Apple, Banana, Cat! You are amazing!',
    },
    {
      id: 'Ono Anna',
      name: '小野杏 · 轻快多语少女',
      group: '双语过渡声线',
      tagline: '元气轻快的国际多语种声线',
      sampleText: 'Yay! Let us explore the starry galaxy together!',
    },
  ],
};

export const ALLOWED_DASHSCOPE_VOICES = new Set<string>([
  ...ROLE_VOICE_PRESETS.hero.map((v) => v.id),
  ...ROLE_VOICE_PRESETS.guide.map((v) => v.id),
  ...ROLE_VOICE_PRESETS.english.map((v) => v.id),
  'Bellona',
  'Elias',
  'Ebona',
  'Li',
  'Roy',
  'Marcus',
  'Sohee',
]);

export function getVoiceLabel(voiceId: string): string {
  for (const role of ['hero', 'guide', 'english'] as const) {
    const found = ROLE_VOICE_PRESETS[role].find((v) => v.id === voiceId);
    if (found) return found.name.split('·')[0].trim();
  }
  return voiceId;
}
