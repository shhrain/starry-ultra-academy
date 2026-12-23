import type { VoiceRole } from '@/types/curriculum';

export type CatalogProvider = 'dashscope' | 'azure' | 'gemini';

export interface VoicePreset {
  id: string;
  name: string;
  group: string;
  tagline: string;
  sampleText: string;
  /** Optional Azure Neural SSML express-as style (e.g. cheerful, affectionate, chat, gentle) */
  azureStyle?: string;
  /** Optional explicit BCP-47 locale for Azure SSML xml:lang */
  azureLang?: string;
}

export const DEFAULT_ROLE_VOICES: Record<VoiceRole, string> = {
  hero: 'Kai',
  guide: 'Mia',
  english: 'Jennifer',
};

export const AZURE_DEFAULT_ROLE_VOICES: Record<VoiceRole, string> = {
  hero: 'zh-CN-YunxiNeural',
  guide: 'zh-CN-XiaoyiNeural',
  english: 'en-US-AnaNeural',
};

export const GEMINI_DEFAULT_ROLE_VOICES: Record<VoiceRole, string> = {
  hero: 'Puck',
  guide: 'Aoede',
  english: 'Kore',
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

export const AZURE_ROLE_VOICE_PRESETS: Record<VoiceRole, VoicePreset[]> = {
  hero: [
    {
      id: 'zh-CN-YunxiNeural',
      name: '云希 · 阳光少年奥特曼（推荐）',
      group: '微软英雄主力声线',
      tagline: '经典少年感 + 原生欢快情感风格，像迪迦/赛罗陪孩子探险',
      sampleText: '你好呀小小光之战士！我是赛罗奥特曼，今天一起收集能量晶石吧！',
      azureStyle: 'cheerful',
      azureLang: 'zh-CN',
    },
    {
      id: 'zh-CN-YunjianNeural',
      name: '云健 · 热血解说战士男声',
      group: '微软英雄主力声线',
      tagline: '铿锵有力、富有热血比赛张力，适合闯关加油打气',
      sampleText: '光之力量全开！准备好了吗？让我们一起打败淘气怪兽！',
      azureStyle: 'cheerful',
      azureLang: 'zh-CN',
    },
    {
      id: 'zh-CN-YunfengNeural',
      name: '云枫 · 爽朗温暖大哥哥',
      group: '微软英雄主力声线',
      tagline: '温和爽朗的大哥哥声线，讲题耐心有亲和力',
      sampleText: '太棒啦！你观察得真仔细，这一关一定难不倒你！',
      azureStyle: 'cheerful',
      azureLang: 'zh-CN',
    },
    {
      id: 'zh-CN-YunyangNeural',
      name: '云扬 · 洪亮正气光之队长',
      group: '微软英雄主力声线',
      tagline: '标准播音级清晰度，像泰罗总教官发布星际任务',
      sampleText: '全体光之小队员集合！今天的新星球探索任务正式开始！',
      azureStyle: 'narration-professional',
      azureLang: 'zh-CN',
    },
    {
      id: 'zh-CN-YunzeNeural',
      name: '云泽 · 沉稳睿智光之师父',
      group: '微软英雄主力声线',
      tagline: '厚重沉稳，像赛文与奥特之父般充满安全感',
      sampleText: '好孩子，慢慢想不着急，真正的光之力量藏在每天的思考里。',
      azureStyle: 'calm',
      azureLang: 'zh-CN',
    },
    {
      id: 'zh-CN-YunxiaNeural',
      name: '云夏 · 活泼可爱小男孩童声',
      group: '童声与趣味声线',
      tagline: '微软官方可爱男童声，像同龄小搭档一起闯关',
      sampleText: '哇塞！快看前面有好多亮晶晶的能量星，我们一起数一数吧！',
      azureStyle: 'cheerful',
      azureLang: 'zh-CN',
    },
    {
      id: 'zh-CN-YunhaoNeural',
      name: '云皓 · 活力青春青年音',
      group: '童声与趣味声线',
      tagline: '轻快热情的青春男声，很有泽塔的朝气感',
      sampleText: '泽塔报到！今天我们也要元气满满地守护五颗光之星球！',
      azureLang: 'zh-CN',
    },
    {
      id: 'zh-HK-WanLungNeural',
      name: '云龙 · 港风粤语男声',
      group: '趣味方言彩蛋',
      tagline: '地道港风粤语英雄声线，体验双语乐趣',
      sampleText: '你好呀小小光之战士！今日同迪迦一齐去探险啦！',
      azureLang: 'zh-HK',
    },
    {
      id: 'zh-TW-YunJheNeural',
      name: '云哲 · 温柔台腔大哥哥',
      group: '趣味方言彩蛋',
      tagline: '软糯温暖的台湾腔大哥哥，语气格外柔和',
      sampleText: '哇，你真的好厉害耶！我们再一起挑战下一关吧！',
      azureLang: 'zh-TW',
    },
  ],
  guide: [
    {
      id: 'zh-CN-XiaoyiNeural',
      name: '晓伊 · 灵动童趣女声（推荐）',
      group: '微软幼师与绘本推荐',
      tagline: '微软高人气灵动童趣声线，最适合 5 岁引导与星宝伴学',
      sampleText: '星宝来啦！小手指点一点能量晶石，我们一起慢慢数清一共有几颗吧！',
      azureStyle: 'cheerful',
      azureLang: 'zh-CN',
    },
    {
      id: 'zh-CN-XiaoshuangNeural',
      name: '晓双 · 软萌儿童绘本童声',
      group: '微软幼师与绘本推荐',
      tagline: '微软专门针对儿童有声绘本调校的软萌小童声',
      sampleText: '很久很久以前，在亮晶晶的星云里，住着一颗爱微笑的小星星。',
      azureStyle: 'chat',
      azureLang: 'zh-CN',
    },
    {
      id: 'zh-CN-XiaoxiaoNeural',
      name: '晓晓 · 温暖全能幼师女声',
      group: '微软幼师与绘本推荐',
      tagline: '情感极其丰富的旗舰女声，像幼儿园老师温柔陪伴',
      sampleText: '太棒啦！你已经学会这个汉字了，我们一起来用它组个词吧！',
      azureStyle: 'affectionate',
      azureLang: 'zh-CN',
    },
    {
      id: 'zh-CN-XiaomengNeural',
      name: '晓梦 · 甜美活泼动画少女',
      group: '微软幼师与绘本推荐',
      tagline: '甜美轻快，富有动画角色表现力',
      sampleText: '叮咚！淘气小怪兽藏在这里啦，快用智慧光线收服它吧！',
      azureStyle: 'chat',
      azureLang: 'zh-CN',
    },
    {
      id: 'zh-CN-XiaohanNeural',
      name: '晓涵 · 柔情睡前故事妈妈',
      group: '微软幼师与绘本推荐',
      tagline: '轻柔温暖，特别适合睡前绘本与情绪安抚故事',
      sampleText: '深吸一口气，慢慢吹灭星星蜡烛，心里的乌云就会散开哦。',
      azureStyle: 'gentle',
      azureLang: 'zh-CN',
    },
    {
      id: 'zh-CN-XiaomoNeural',
      name: '晓墨 · 知性清晰故事旁白',
      group: '微软幼师与绘本推荐',
      tagline: '咬字清晰、抑扬顿挫，适合百科科普与识字跟读',
      sampleText: '太阳公公变成汉字日，高山变成汉字山，汉字里藏着好多图画呢！',
      azureStyle: 'gentle',
      azureLang: 'zh-CN',
    },
    {
      id: 'zh-CN-XiaochenNeural',
      name: '晓辰 · 自然亲切邻家姐姐',
      group: '微软幼师与绘本推荐',
      tagline: '自然生活化的日常口语感，零播音腔',
      sampleText: '没关系哦，刚刚好像小手滑了一下，我们看清楚再点一次！',
      azureLang: 'zh-CN',
    },
    {
      id: 'zh-CN-liaoning-XiaobeiNeural',
      name: '晓北 · 东北幽默大姐彩蛋',
      group: '趣味方言彩蛋',
      tagline: '自带喜剧效果的爽朗东北腔，逗孩子哈哈笑',
      sampleText: '哎呀妈呀，咱家小战士也太机灵啦，这题一下就答对了！',
      azureLang: 'zh-CN',
    },
    {
      id: 'zh-CN-shaanxi-XiaoniNeural',
      name: '晓妮 · 陕味亲切姐姐彩蛋',
      group: '趣味方言彩蛋',
      tagline: '地道有趣的陕西腔女声，听故事超新鲜',
      sampleText: '美得很！小战士答得真棒，再来挑战下一关！',
      azureLang: 'zh-CN',
    },
    {
      id: 'zh-HK-HiuMaanNeural',
      name: '晓曼 · 港风甜美粤语女声',
      group: '趣味方言彩蛋',
      tagline: '温柔甜美的香港粤语女声',
      sampleText: '好叻呀小朋友！我哋一齐翻去下一页睇故事啦！',
      azureLang: 'zh-HK',
    },
  ],
  english: [
    {
      id: 'en-US-AnaNeural',
      name: 'Ana · 地道美式萌娃童声（推荐）',
      group: '微软母语英语启蒙',
      tagline: '微软旗舰儿童美语声线，活泼可爱、发音纯正清晰，孩子最爱跟读',
      sampleText: 'Hello little hero! A is for Apple! Great job!',
      azureLang: 'en-US',
    },
    {
      id: 'en-US-JennyNeural',
      name: 'Jenny · 亲切自然美式女师',
      group: '微软母语英语启蒙',
      tagline: '吐字饱满圆润、自带热情微笑感的美式外教声线',
      sampleText: 'Awesome! Star, sun, and spaceship! Let us read together!',
      azureStyle: 'cheerful',
      azureLang: 'en-US',
    },
    {
      id: 'en-US-AriaNeural',
      name: 'Aria · 表现力绘本女声',
      group: '微软母语英语启蒙',
      tagline: '韵律生动、故事感极强的美式英语女声',
      sampleText: 'Wow! Look at that bright star in the sky! You did it!',
      azureStyle: 'cheerful',
      azureLang: 'en-US',
    },
    {
      id: 'en-US-GuyNeural',
      name: 'Guy · 阳光清晰美式男师',
      group: '微软母语英语启蒙',
      tagline: '清晰阳光的美式外教男声，适合自然拼读跟读',
      sampleText: 'Super hero! Can you find the red apple and the blue fish?',
      azureStyle: 'cheerful',
      azureLang: 'en-US',
    },
    {
      id: 'en-US-DavisNeural',
      name: 'Davis · 温和绘本英文男声',
      group: '微软母语英语启蒙',
      tagline: '声音柔和温暖，适合英文小故事与词汇启蒙',
      sampleText: 'Good job! Cat, dog, and panda are your space friends!',
      azureStyle: 'cheerful',
      azureLang: 'en-US',
    },
    {
      id: 'en-US-JaneNeural',
      name: 'Jane · 清亮活力英文女声',
      group: '微软母语英语启蒙',
      tagline: '元气轻快的美式英语女声，互动感强',
      sampleText: 'Yay! Let us explore the starry galaxy together!',
      azureStyle: 'cheerful',
      azureLang: 'en-US',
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

export const ALLOWED_AZURE_VOICES = new Set<string>([
  ...AZURE_ROLE_VOICE_PRESETS.hero.map((v) => v.id),
  ...AZURE_ROLE_VOICE_PRESETS.guide.map((v) => v.id),
  ...AZURE_ROLE_VOICE_PRESETS.english.map((v) => v.id),
]);

export const GEMINI_ROLE_VOICE_PRESETS: Record<VoiceRole, VoicePreset[]> = {
  hero: [
    {
      id: 'Puck',
      name: 'Puck · 活力阳光少年英雄（推荐）',
      group: 'Gemini 英雄主力声线',
      tagline: '轻快热情有朝气，很有赛罗、泽塔的年轻战士感',
      sampleText: '你好呀小小光之战士！我是赛罗奥特曼，今天我们一起去宇宙收集能量晶石吧！',
    },
    {
      id: 'Fenrir',
      name: 'Fenrir · 热血激昂战士男声',
      group: 'Gemini 英雄主力声线',
      tagline: '充满张力与爆发力，闯关加油打气超燃',
      sampleText: '光之力量全开！准备好了吗？让我们一起发射必杀光线！',
    },
    {
      id: 'Orus',
      name: 'Orus · 浑厚正气光之队长',
      group: 'Gemini 英雄主力声线',
      tagline: '坚定稳重，像泰罗总教官发布星际任务',
      sampleText: '全体光之小队员集合！新的星球探索任务现在开始！',
    },
    {
      id: 'Charon',
      name: 'Charon · 沉稳睿智光之师父',
      group: 'Gemini 英雄主力声线',
      tagline: '低沉博学、富有安全感，像赛文与奥特之父',
      sampleText: '好孩子，慢慢想不着急，真正的光之力量藏在每天的思考里。',
    },
    {
      id: 'Alnilam',
      name: 'Alnilam · 爽朗温暖大哥哥',
      group: 'Gemini 英雄主力声线',
      tagline: '清爽自然的大哥哥声线，讲题耐心有亲和力',
      sampleText: '太棒啦！你观察得真仔细，这一关一定难不倒你！',
    },
    {
      id: 'Iapetus',
      name: 'Iapetus · 清晰明快探险男声',
      group: 'Gemini 英雄主力声线',
      tagline: '吐字干脆清晰，适合数学点数与逻辑引导',
      sampleText: '小手指点一颗数一声，一、二、三，一共有三颗能量晶石！',
    },
    {
      id: 'Sadachbia',
      name: 'Sadachbia · 活泼趣味小伙伴',
      group: 'Gemini 英雄主力声线',
      tagline: '生动有趣，像爱玩闹的星际小搭档',
      sampleText: '哇塞！前面藏着一只调皮的巴尔坦星人，快来收服它！',
    },
  ],
  guide: [
    {
      id: 'Aoede',
      name: 'Aoede · 温柔亲切绘本老师（推荐）',
      group: 'Gemini 幼师与绘本推荐',
      tagline: '柔和轻盈、故事感极强，非常适合 5 岁启蒙引导与有声绘本',
      sampleText: '星宝来啦！今天你想先去哪一颗光之星球玩游戏呀？',
    },
    {
      id: 'Leda',
      name: 'Leda · 清甜年轻邻家姐姐',
      group: 'Gemini 幼师与绘本推荐',
      tagline: '青春清甜、亲和力满格，孩子一听就喜欢',
      sampleText: '太厉害了，你一眼就找到了太阳的日字，迪迦为你鼓掌！',
    },
    {
      id: 'Zephyr',
      name: 'Zephyr · 明亮欢快星宝精灵',
      group: 'Gemini 幼师与绘本推荐',
      tagline: '明亮灵动、自带笑意，特别适合互动小提示',
      sampleText: '叮咚！星宝给你变出一颗亮晶晶的能量星星！',
    },
    {
      id: 'Vindemiatrix',
      name: 'Vindemiatrix · 柔情睡前妈妈音',
      group: 'Gemini 幼师与绘本推荐',
      tagline: '舒缓温柔，适合睡前绘本朗读与情绪安抚',
      sampleText: '很久很久以前，在安静的蓝星云里，住着一颗会微笑的小星星。',
    },
    {
      id: 'Laomedeia',
      name: 'Laomedeia · 元气活泼动画少女',
      group: 'Gemini 幼师与绘本推荐',
      tagline: '情绪起伏生动，念绘本对话超有画面感',
      sampleText: '哎呀，小怪兽把数字藏到哪里去啦？快来帮我找一找！',
    },
    {
      id: 'Callirrhoe',
      name: 'Callirrhoe · 松弛自然陪读姐姐',
      group: 'Gemini 幼师与绘本推荐',
      tagline: '自然生活化的松弛语调，零机械播音腔',
      sampleText: '没关系哦，刚刚好像小手滑了一下，看清楚再点一次就好啦。',
    },
  ],
  english: [
    {
      id: 'Kore',
      name: 'Kore · 清晰地道美语女声（推荐）',
      group: 'Gemini 母语英语启蒙',
      tagline: '美式发音标准清晰、温和亲切，非常适合自然拼读与词汇启蒙',
      sampleText: 'Hello little hero! A is for Apple! Great job!',
    },
    {
      id: 'Zephyr',
      name: 'Zephyr · 明亮轻快英文女声',
      group: 'Gemini 母语英语启蒙',
      tagline: '活泼欢快，带动孩子开口跟读',
      sampleText: 'Awesome! Star, sun, and spaceship! Let us read together!',
    },
    {
      id: 'Puck',
      name: 'Puck · 阳光互动英语男声',
      group: 'Gemini 母语英语启蒙',
      tagline: '充满童趣与活力的英文男声',
      sampleText: 'Wow! Look at that bright star in the sky! You did it!',
    },
    {
      id: 'Autonoe',
      name: 'Autonoe · 明朗热情外教女声',
      group: 'Gemini 母语英语启蒙',
      tagline: '吐字饱满圆润，鼓励感十足',
      sampleText: 'Super hero! Can you find the red apple and the blue fish?',
    },
    {
      id: 'Achird',
      name: 'Achird · 亲切温和英文男声',
      group: 'Gemini 母语英语启蒙',
      tagline: '温柔耐心的英语故事大哥哥',
      sampleText: 'Good job! Cat, dog, and panda are your space friends!',
    },
  ],
};

export const ALLOWED_GEMINI_VOICES = new Set<string>([
  'Zephyr',
  'Puck',
  'Charon',
  'Kore',
  'Fenrir',
  'Leda',
  'Orus',
  'Aoede',
  'Callirrhoe',
  'Autonoe',
  'Enceladus',
  'Iapetus',
  'Umbriel',
  'Algieba',
  'Despina',
  'Erinome',
  'Algenib',
  'Rasalgethi',
  'Laomedeia',
  'Achernar',
  'Alnilam',
  'Schedar',
  'Gacrux',
  'Pulcherrima',
  'Achird',
  'Zubenelgenubi',
  'Vindemiatrix',
  'Sadachbia',
  'Sadaltager',
  'Sulafat',
]);

const AZURE_PRESET_BY_ID: Record<string, VoicePreset> = [
  ...AZURE_ROLE_VOICE_PRESETS.hero,
  ...AZURE_ROLE_VOICE_PRESETS.guide,
  ...AZURE_ROLE_VOICE_PRESETS.english,
].reduce(
  (acc, preset) => {
    acc[preset.id] = preset;
    return acc;
  },
  {} as Record<string, VoicePreset>,
);

export function getAzureVoicePreset(voiceId: string): VoicePreset | undefined {
  return AZURE_PRESET_BY_ID[voiceId];
}

export function getRoleVoicePresets(provider: CatalogProvider): Record<VoiceRole, VoicePreset[]> {
  if (provider === 'azure') return AZURE_ROLE_VOICE_PRESETS;
  if (provider === 'gemini') return GEMINI_ROLE_VOICE_PRESETS;
  return ROLE_VOICE_PRESETS;
}

export function getDefaultRoleVoices(provider: CatalogProvider): Record<VoiceRole, string> {
  if (provider === 'azure') return AZURE_DEFAULT_ROLE_VOICES;
  if (provider === 'gemini') return GEMINI_DEFAULT_ROLE_VOICES;
  return DEFAULT_ROLE_VOICES;
}

export function isVoiceAllowedForProvider(provider: CatalogProvider, voiceId: string): boolean {
  if (provider === 'azure') return ALLOWED_AZURE_VOICES.has(voiceId);
  if (provider === 'gemini') return ALLOWED_GEMINI_VOICES.has(voiceId);
  return ALLOWED_DASHSCOPE_VOICES.has(voiceId);
}

export function getVoiceLabel(voiceId: string): string {
  for (const catalog of [GEMINI_ROLE_VOICE_PRESETS, AZURE_ROLE_VOICE_PRESETS, ROLE_VOICE_PRESETS]) {
    for (const role of ['hero', 'guide', 'english'] as const) {
      const found = catalog[role].find((v) => v.id === voiceId);
      if (found) return found.name.split('·')[0].trim();
    }
  }
  return voiceId;
}
