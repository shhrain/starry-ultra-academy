export interface UltraEncyclopediaEntry {
  id: string;
  kind: 'ultraman' | 'kaiju';
  name: string;
  englishName: string;
  alias: string;
  era: '昭和经典' | '平成传奇' | '新生代' | '令和新星' | '经典怪兽';
  imageUrl: string;
  accentHex: string;
  auraGradient: string;
  height: string;
  heightCompare: string; // Kid-friendly comparison for a 5-year-old
  weight: string;
  homeWorld: string;
  transformItem?: string;
  signatureMove: string;
  catchphrase: string;
  funFacts: string[];
  storyTitle: string;
  storyParagraphs: string[];
  quiz: {
    question: string;
    options: string[];
    answerIndex: number;
    explain: string;
  };
}

export const ULTRAMAN_ENCYCLOPEDIA: UltraEncyclopediaEntry[] = [
  // ======================= ULTRAMAN HEROES (8) =======================
  {
    id: 'tiga',
    kind: 'ultraman',
    name: '迪迦奥特曼',
    englishName: 'Ultraman Tiga',
    alias: '超古代光之巨人',
    era: '平成传奇',
    imageUrl:
      'https://static.wikia.nocookie.net/ultra/images/3/38/UltramanTiga.png/revision/latest/scale-to-width-down/220?cb=20220104172825',
    accentHex: '#A855F7',
    auraGradient: 'from-violet-600 via-blue-600 to-rose-500',
    height: '53 米',
    heightCompare: '大约有 18 层高楼那么高！',
    weight: '44,000 吨',
    homeWorld: '超古代地球（3000万年前）',
    transformItem: '神光棒（火花棱镜）',
    signatureMove: '哉佩利敖光线',
    catchphrase: '每个人心中都有光，你也可以变成光！',
    funFacts: [
      '迪迦是第一位可以切换三种颜色形态的奥特曼：红紫银的复合型、红银超大力气的强力型、紫银飞得超快的空中型！',
      '迪迦不是来自 M78 星云，而是沉睡在超古代金字塔里的光之巨人。',
      '当地球遇到最危险的时刻，全世界小朋友心中的光汇聚在一起，就能帮迪迦变成金光闪闪的“闪耀迪迦”！',
    ],
    storyTitle: '为什么每个小朋友心里都有光？',
    storyParagraphs: [
      '很久很久以前，黑暗怪兽笼罩了大地，迪迦奥特曼拼尽全力战斗，连胸口的彩色计时器都熄灭了，变成了灰色的石像。',
      '大人们都难过地低下了头，可是世界各地的小朋友们没有放弃！大家举起小手大喊：“迪迦加油！站起来呀！”神奇的事情发生了——每个人心中善良、勇敢、永不放弃的信念，化成亿万道金色星光飞向海面！',
      '金色的光芒瞬间包裹了迪迦，闪耀迪迦重新站了起来！从那以后大家都知道：奥特曼的力量不只是超能力，更是小朋友心里那颗勇敢又善良的小太阳。',
    ],
    quiz: {
      question: '迪迦奥特曼想变得力气特别大时，会变成什么形态？',
      options: ['强力型（红银色）', '睡觉型', '隐身型'],
      answerIndex: 0,
      explain: '答对啦！强力型力气超大，空中型飞得超快，复合型最全能！',
    },
  },
  {
    id: 'zero',
    kind: 'ultraman',
    name: '赛罗奥特曼',
    englishName: 'Ultraman Zero',
    alias: '光之国最强年轻战士',
    era: '新生代',
    imageUrl:
      'https://static.wikia.nocookie.net/ultra/images/3/33/Zero_profil_I.png/revision/latest/scale-to-width-down/239?cb=20200720071455',
    accentHex: '#38BDF8',
    auraGradient: 'from-sky-500 via-blue-600 to-red-500',
    height: '49 米',
    heightCompare: '大约有 16 层大楼那么高！',
    weight: '35,000 吨',
    homeWorld: 'M78星云 · 光之国',
    transformItem: '赛罗眼镜',
    signatureMove: '赛罗集束射线 / 赛罗双头镖',
    catchphrase: '你还早两万年呢！',
    funFacts: [
      '赛罗是赛文奥特曼的儿子，头顶有两把可以拆下来当飞镖的“赛罗头镖”，超级酷！',
      '他穿着重重的修行甲，跟着雷欧奥特曼在荒凉的星球上刻苦训练，才成为超级英雄的！',
      '赛罗虽然嘴上爱耍帅说“还早两万年呢”，但其实特别照顾后辈，还是泽塔奥特曼最崇拜的师父！',
    ],
    storyTitle: '犯错不可怕，认真修炼变强大',
    storyParagraphs: [
      '赛罗很小的时候非常调皮，觉得自己本领很大，差点闯了大祸！爸爸赛文奥特曼没有宠着他，而是把他送到雷欧师父那里去修炼。',
      '一开始赛罗很不服气，穿着沉重的修行甲连路都走不稳，摔了好多跤。可是有一天，他为了保护一只差点被滚石砸到的小怪兽，忘记了害怕，拼命冲上去挡住了大石头！',
      '那一刻，赛罗终于明白：强大的力量不是用来炫耀的，而是用来保护弱小的！通过每天坚持训练，调皮的小赛罗成长为守护全宇宙的超级英雄！',
    ],
    quiz: {
      question: '赛罗奥特曼的爸爸是谁？',
      options: ['赛文奥特曼', '巴尔坦星人', '哥莫拉'],
      answerIndex: 0,
      explain: '太棒啦！赛罗是赛文奥特曼的儿子，所以头顶也有超帅的头镖！',
    },
  },
  {
    id: 'z',
    kind: 'ultraman',
    name: '泽塔奥特曼',
    englishName: 'Ultraman Z',
    alias: '热血搞笑光之新星',
    era: '令和新星',
    imageUrl:
      'https://static.wikia.nocookie.net/ultra/images/6/6f/Zetto2render.png/revision/latest/scale-to-width-down/189?cb=20200424165828',
    accentHex: '#0EA5E9',
    auraGradient: 'from-cyan-400 via-blue-600 to-indigo-700',
    height: '52 米',
    heightCompare: '大约有 17 层大楼那么高！',
    weight: '33,000 吨',
    homeWorld: 'M78星云 · 光之国',
    transformItem: '泽塔升华器 + 奥特勋章',
    signatureMove: '泽斯蒂姆光线',
    catchphrase: '请念出我的名字吧！泽塔奥特曼！',
    funFacts: [
      '泽塔非常崇拜赛罗，总是追着赛罗喊“师父！”，即使被赛罗说“还早两万年”也依然乐呵呵地继续努力！',
      '泽塔刚来地球时不太懂地球的成语，经常把词说颠倒，特别搞笑，所以超级适合和小朋友一起学识字和英语！',
      '把三枚不同奥特曼的勋章放进泽塔升华器，泽塔就能变出阿尔法装甲、贝塔冲击、伽马未来和德尔塔天爪！',
    ],
    storyTitle: '“三分之一吊子”的逆袭大冒险',
    storyParagraphs: [
      '泽塔刚加入宇宙警备队的时候，连变身口号都会紧张到忘词，师父赛罗笑着叫他“只有三分之一合格的小徒弟”。',
      '可是来到地球后，泽塔遇到了同样热血、爱帮忙的地球好朋友遥辉！两个人每天一起练习功夫、互相打气，遇到再大的怪兽也不退缩。',
      '靠着一颗真诚、乐观又不怕出糗的心，泽塔一次次战胜了强敌！就算一开始不会，只要开开心心每天进步一点点，也能变成超级厉害的大英雄！',
    ],
    quiz: {
      question: '泽塔奥特曼变身时需要用到什么酷炫道具？',
      options: ['泽塔升华器和奥特勋章', '一根香蕉', '自行车铃铛'],
      answerIndex: 0,
      explain: '没错！放进三枚奥特勋章，喊出名字就能帅气变身！',
    },
  },
  {
    id: 'taro',
    kind: 'ultraman',
    name: '泰罗奥特曼',
    englishName: 'Ultraman Taro',
    alias: '宇宙警备队总教官',
    era: '昭和经典',
    imageUrl:
      'https://static.wikia.nocookie.net/ultra/images/3/39/Taro_Info.png/revision/latest/scale-to-width-down/190?cb=20200217011355',
    accentHex: '#EF4444',
    auraGradient: 'from-red-500 via-orange-500 to-amber-500',
    height: '53 米',
    heightCompare: '大约有 18 层高楼那么高！',
    weight: '55,000 吨',
    homeWorld: 'M78星云 · 光之国',
    transformItem: '奥特徽章',
    signatureMove: '斯特利姆光线 / 奥特炸弹',
    catchphrase: '泰罗——！光之国总教官来啦！',
    funFacts: [
      '泰罗是奥特之父和奥特之母的亲生儿子，头顶一对帅气的“奥特角”就像爸爸一样威风！',
      '泰罗不仅格斗和光线超强，还拥有超神奇的“奥特心脏”，所以能够使用威力巨大的奥特炸弹。',
      '现在泰罗是光之国的首席总教官，专门教小奥特曼们本领，他还有一个儿子叫泰迦奥特曼！',
    ],
    storyTitle: '像泰罗教官一样勇敢又温柔',
    storyParagraphs: [
      '泰罗是奥特六兄弟里年纪最小的一位，刚开始守护地球时，哥哥们总是担心他太年轻，常常飞来帮他。',
      '但泰罗不仅勇敢，而且特别有爱心！有一次一只小怪兽只是迷路找妈妈才闯进城市，泰罗没有伤害它，而是耐心地护送它回到宇宙里的家。',
      '正是这份既有力量又懂得温柔的品格，让泰罗后来成为了光之国最受大家尊敬的总教官！',
    ],
    quiz: {
      question: '泰罗奥特曼头顶最明显的特征是什么？',
      options: ['一对威风的奥特角', '两只兔子长耳朵', '一顶牛仔帽'],
      answerIndex: 0,
      explain: '太聪明了！泰罗继承了奥特之父的帅气奥特角！',
    },
  },
  {
    id: 'seven',
    kind: 'ultraman',
    name: '赛文奥特曼',
    englishName: 'Ultraseven',
    alias: '红衣头镖大师',
    era: '昭和经典',
    imageUrl:
      'https://static.wikia.nocookie.net/ultra/images/3/39/Ultraseven_awsome.png/revision/latest/scale-to-width-down/208?cb=20210919005819',
    accentHex: '#DC2626',
    auraGradient: 'from-red-600 via-rose-600 to-slate-700',
    height: '40 米',
    heightCompare: '大约有 13 层大楼高，还能自由变小！',
    weight: '35,000 吨',
    homeWorld: 'M78星云 · 光之国',
    transformItem: '奥特眼镜',
    signatureMove: '艾梅利姆光线 / 冰斧（头镖）',
    catchphrase: '戴上奥特眼镜，红光闪耀！',
    funFacts: [
      '赛文是第一位戴眼镜变身的奥特曼！而且他胸口没有圆形计时器，能量灯长在额头正中间哦！',
      '赛文原本是去宇宙画星图的“恒星观测员”，因为特别喜欢美丽的地球，才留下来保护大家。',
      '赛文还随身带着“胶囊怪兽”——米克拉斯、乌英达姆和阿基拉，关键时刻能召唤它们帮忙！',
    ],
    storyTitle: '喜欢看星空的观测员英雄',
    storyParagraphs: [
      '赛文原本的工作并不是打怪兽，而是带着望远镜在宇宙里给星星画地图的“星空科学家”。',
      '当他路过地球时，看到蔚蓝的大海、绿色的森林和善良的人们，忍不住赞叹：“这颗星球真是太美啦！”',
      '为了保护这份美丽，赛文决定留下来守护地球！仔细观察世界、爱护大自然的小朋友，心里都住着一位小小的赛文哦。',
    ],
    quiz: {
      question: '赛文奥特曼的能量指示灯长在哪里？',
      options: ['额头正中间', '膝盖上', '后背上'],
      answerIndex: 0,
      explain: '哇！你观察真仔细！赛文额头上的绿灯就是他的光束灯和能量指示器！',
    },
  },
  {
    id: 'ultraman',
    kind: 'ultraman',
    name: '初代奥特曼',
    englishName: 'Ultraman',
    alias: '传说的第一位光之巨人',
    era: '昭和经典',
    imageUrl:
      'https://static.wikia.nocookie.net/ultra/images/9/94/Ultraman_Info.png/revision/latest/scale-to-width-down/185?cb=20191228011444',
    accentHex: '#F43F5E',
    auraGradient: 'from-red-500 via-slate-400 to-sky-500',
    height: '40 米',
    heightCompare: '大约有 13 层大楼那么高！',
    weight: '35,000 吨',
    homeWorld: 'M78星云 · 光之国',
    transformItem: '贝塔魔棒',
    signatureMove: '斯派修姆光线 / 八分光轮',
    catchphrase: '恰！（经典起飞呐喊）',
    funFacts: [
      '初代奥特曼诞生于 1966 年，是全宇宙第一位来到地球的奥特曼，双臂摆成十字发射的“斯派修姆光线”成为了永恒经典！',
      '因为地球大气层挡住了一部分太阳能量，初代在地球上能量只能维持约 3 分钟，胸口计时器变红闪烁就是提醒大家该补充能量啦！',
      '我们的护眼计时器，就是向初代奥特曼最经典的胸口彩色计时器致敬的哦！',
    ],
    storyTitle: '十字光线与三分钟的约定',
    storyParagraphs: [
      '五十多年前的一个夜晚，一颗红色的能量球划破夜空，第一位光之巨人——初代奥特曼来到了地球！',
      '面对第一次见到的怪兽，初代奥特曼沉着冷静，双手稳稳摆出一个“十”字，发射出耀眼的银白色斯派修姆光线，守护了整座城市。',
      '每当胸口的蓝灯变成红灯“嘀咚、嘀咚”闪烁时，初代就知道必须飞回太阳光里休息充能。小朋友看平板累了，也要像初代一样按时休息眼睛哦！',
    ],
    quiz: {
      question: '初代奥特曼最经典的十字光线叫什么名字？',
      options: ['斯派修姆光线', '泡泡糖光线', '彩虹棉花糖'],
      answerIndex: 0,
      explain: '太厉害了！双手成十字发射的就是传说中的斯派修姆光线！',
    },
  },
  {
    id: 'geed',
    kind: 'ultraman',
    name: '捷德奥特曼',
    englishName: 'Ultraman Geed',
    alias: '改写命运的勇敢战士',
    era: '新生代',
    imageUrl:
      'https://static.wikia.nocookie.net/ultra/images/3/39/Img_top_chara_02.png/revision/latest/scale-to-width-down/197?cb=20191217013637',
    accentHex: '#E11D48',
    auraGradient: 'from-rose-600 via-slate-800 to-sky-600',
    height: '51 米',
    heightCompare: '大约有 17 层大楼那么高！',
    weight: '41,000 吨',
    homeWorld: '地球星云庄（贝利亚基因）',
    transformItem: '捷德升华器 + 奥特胶囊',
    signatureMove: '毁灭爆裂',
    catchphrase: '遇到事情不能坐以待毙！',
    funFacts: [
      '捷德的眼睛看起来酷酷的有点像怪兽，是因为他身上有坏人贝利亚的基因——但他选择站在正义这边保护大家！',
      '捷德人间体小陆最喜欢看特摄英雄动画，口头禅“遇到事情不能坐以待毙”超级激励人！',
      '捷德用初代和贝利亚两枚胶囊融合变成原始形态，用赛罗和奥特之父可以变成超帅的豪勇形态！',
    ],
    storyTitle: '遇到难题，不能坐以待毙！',
    storyParagraphs: [
      '捷德刚变身的时候，周围的人看到他酷似贝利亚的眼睛，都误会他是个坏战士，连他自己也有点伤心和害怕。',
      '可是当怪兽要破坏幼儿园和房子时，捷德脑海里响起最喜欢的那句话：“遇到事情不能坐以待毙！”他鼓起勇气冲在最前面，紧紧抱住险些倒塌的大楼！',
      '人们终于明白，决定你是谁的不是外表，而是你勇敢做出的善良选择！遇到不会做的题时，也别发呆，动动小脑筋试一试吧！',
    ],
    quiz: {
      question: '捷德奥特曼最著名的加油口头禅是什么？',
      options: ['遇到事情不能坐以待毙！', '我要去睡大觉啦！', '怪兽快来吃糖吧！'],
      answerIndex: 0,
      explain: '答对啦！遇到困难主动想办法，这就是捷德精神！',
    },
  },
  {
    id: 'blazar',
    kind: 'ultraman',
    name: '布莱泽奥特曼',
    englishName: 'Ultraman Blazar',
    alias: 'M421星云野性光之猎手',
    era: '令和新星',
    imageUrl:
      'https://static.wikia.nocookie.net/ultra/images/2/20/UltramanBlazar.png/revision/latest/scale-to-width-down/213?cb=20230421040757',
    accentHex: '#2563EB',
    auraGradient: 'from-blue-600 via-red-500 to-cyan-400',
    height: '47 米',
    heightCompare: '大约有 16 层大楼那么高！',
    weight: '42,000 吨',
    homeWorld: 'M421 星云',
    transformItem: '布莱泽手镯 + 布莱泽辉石',
    signatureMove: '螺旋光矛 / 彩虹光轮',
    catchphrase: '哇哦哦哦——！（野性战吼）',
    funFacts: [
      '布莱泽左半边脸上和身体上有着像闪电一样不对称的红蓝晶体纹路，超级独特，一眼就能认出来！',
      '布莱泽平时不太说长句子，但他的动作特别像威风的猎人，最爱把光搓成一根像钓鱼竿或长矛一样的“螺旋光矛”！',
      '他还能召唤像彩虹一样绚丽的“彩虹光轮”和酷炫的法德兰火焰铠甲！',
    ],
    storyTitle: '彩虹光轮与团结的伙伴',
    storyParagraphs: [
      '布莱泽来自遥远的 M421 星云，虽然他和人类语言不通，但他有一颗像星星一样清澈的心，每次危急时刻都会从光柱中跳出来帮忙！',
      '在一场大雨后的战斗中，布莱泽看到了天空绚丽的彩虹，灵机一动把光芒汇聚成旋转的“彩虹光轮”，像飞盘一样帅气地化解了危机。',
      '他和阿斯加隆机甲、地球防卫队的伙伴们心有灵犀，证明了只要互相尊重和信任，就算来自不同的星球也能成为最好的拍档！',
    ],
    quiz: {
      question: '布莱泽奥特曼最爱把光变成什么武器？',
      options: ['螺旋光矛', '平底锅', '大喇叭'],
      answerIndex: 0,
      explain: '超酷！螺旋光矛还可以像钓鱼一样拉住怪兽呢！',
    },
  },

  // ======================= CLASSIC KAIJU (6) =======================
  {
    id: 'gomora',
    kind: 'kaiju',
    name: '古代怪兽 · 哥莫拉',
    englishName: 'Gomora',
    alias: '大角超振动波明星怪兽',
    era: '经典怪兽',
    imageUrl:
      'https://static.wikia.nocookie.net/ultra/images/b/bd/Gomora.png/revision/latest/scale-to-width-down/375?cb=20201021042313',
    accentHex: '#D97706',
    auraGradient: 'from-amber-700 via-orange-600 to-yellow-600',
    height: '40 米',
    heightCompare: '和初代奥特曼一样高，约 13 层楼！',
    weight: '20,000 吨',
    homeWorld: '南太平洋乔森岛（恐龙时代幸存者）',
    signatureMove: '超振动波 / 强力甩尾',
    catchphrase: '嗷呜——！（霸气恐龙吼）',
    funFacts: [
      '哥莫拉是 1.5 亿年前恐龙时代活下来的古代怪兽，头顶有一对大大的月牙形犄角，鼻子尖上还有一只小尖角！',
      '它的尾巴特别有力气，就算不小心断掉也能很快恢复战斗力，是怪兽界的“人气大明星”！',
      '在《大怪兽格斗》等故事里，哥莫拉还变成了人类的忠实好伙伴，和奥特曼并肩作战呢！',
    ],
    storyTitle: '大块头哥莫拉其实很想家',
    storyParagraphs: [
      '哥莫拉原本一直在安静的小岛上晒太阳、啃大树叶，过着无忧无虑的生活。',
      '有一天它被运到了吵闹的大城市，周围全是亮闪闪的灯光和鸣笛声，哥莫拉吓坏了才忍不住到处乱跑！',
      '后来在宇宙冒险的故事里，温柔的训练师听懂了哥莫拉的心声，不再欺负它，而是和它交朋友。哥莫拉立刻变成了最忠诚、最勇敢的大伙伴！',
    ],
    quiz: {
      question: '哥莫拉的招牌必杀技从鼻尖的角发射出来，叫什么？',
      options: ['超振动波', '泡泡雨', '甜甜圈攻击'],
      answerIndex: 0,
      explain: '答对啦！哥莫拉蓄力发射的超振动波威力超级惊人！',
    },
  },
  {
    id: 'baltan',
    kind: 'kaiju',
    name: '宇宙忍者 · 巴尔坦星人',
    englishName: 'Alien Baltan',
    alias: '分身术大钳子外星人',
    era: '经典怪兽',
    imageUrl:
      'https://static.wikia.nocookie.net/ultra/images/b/be/OriginalBaltan.png/revision/latest/scale-to-width-down/232?cb=20190922074851',
    accentHex: '#06B6D4',
    auraGradient: 'from-cyan-700 via-slate-700 to-blue-800',
    height: '微型 ~ 50 米',
    heightCompare: '能变成蝉那么小，也能长到 17 层楼高！',
    weight: '0 ~ 15,000 吨',
    homeWorld: '巴尔坦星',
    signatureMove: '忍者分身术 / 白色冷冻光线 / 巨钳',
    catchphrase: '嚯嚯嚯嚯嚯——！（招牌神秘笑声）',
    funFacts: [
      '巴尔坦星人长着像大龙虾一样的两只超级大钳子，还有一对像知了（蝉）一样的金色复眼！',
      '它最拿手的是“宇宙忍者分身术”，一转眼能变出好多分身，所以爱在数学星球里考验小朋友数数呢！',
      '巴尔坦星人的经典“嚯嚯嚯”笑声，其实是录音师把别的声音放慢后录出来的奇妙音效！',
    ],
    storyTitle: '为什么巴尔坦星人要到处找新家？',
    storyParagraphs: [
      '巴尔坦星人以前也有一颗美丽的星球，可是因为没有好好保护环境、滥用危险的武器，他们把自己的家乡弄坏了，只能坐着宇宙飞船到处流浪。',
      '每当它们用分身术想抢别人的星球时，奥特曼总会提醒它们：想拥有新家园不能靠抢夺，要学会和平相处！',
      '听完巴尔坦星人的故事，小朋友一定要更加爱护我们的地球家园，不乱扔垃圾、节约用水哦！',
    ],
    quiz: {
      question: '巴尔坦星人两只手长得像什么动物的部位？',
      options: ['大龙虾/螃蟹的大钳子', '长颈鹿的脖子', '小猫的胡须'],
      answerIndex: 0,
      explain: '没错！一对大钳子配上“嚯嚯嚯”的笑声，全世界最好认的外星人！',
    },
  },
  {
    id: 'zetton',
    kind: 'kaiju',
    name: '宇宙恐龙 · 杰顿',
    englishName: 'Zetton',
    alias: '最强光线反射怪兽',
    era: '经典怪兽',
    imageUrl:
      'https://static.wikia.nocookie.net/ultra/images/2/25/Zetton.png/revision/latest/scale-to-width-down/292?cb=20181220224456',
    accentHex: '#F59E0B',
    auraGradient: 'from-slate-800 via-amber-700 to-yellow-600',
    height: '60 米',
    heightCompare: '比初代还高，大约 20 层大楼那么高！',
    weight: '30,000 吨',
    homeWorld: '杰顿星（神秘太空）',
    signatureMove: '一兆度火球 / 光线吸收反射盾 / 瞬间移动',
    catchphrase: '哔啵哔啵——杰——顿——！',
    funFacts: [
      '杰顿身上是帅气的黑白色甲壳，胸口有两块会发光的黄色能量板，叫声是超有辨识度的“哔啵哔啵—杰顿！”',
      '它是历史上第一只挡住初代奥特曼斯派修姆光线的超级强敌！',
      '杰顿还会像瞬移魔术一样“唰”地消失再出现，所以需要小朋友集中注意力才能打败它！',
    ],
    storyTitle: '连强敌也有破解的智慧办法',
    storyParagraphs: [
      '当宇宙恐龙杰顿出现时，它不仅能张开透明的光之屏障，还能把奥特曼的必杀光线吸收再反弹回来，大家一时束手无策。',
      '可是人类科学家没有被吓倒，大家一起开动脑筋仔细观察杰顿的弱点，终于发明了全新的“无重力弹”，在关键时刻成功击败了杰顿！',
      '这告诉我们：遇到再厉害的“大难题怪兽”，硬碰硬不行的时候，静下心来动脑筋、和爸爸妈妈一起想办法，一定能找到破解秘诀！',
    ],
    quiz: {
      question: '杰顿发出声音的时候，最经典的叫声是什么？',
      options: ['哔啵哔啵—杰顿！', '喵喵喵！', '嘎嘎嘎！'],
      answerIndex: 0,
      explain: '哈哈太对了！“哔啵哔啵—杰顿”是奥特曼迷都会模仿的经典声音！',
    },
  },
  {
    id: 'eleking',
    kind: 'kaiju',
    name: '宇宙怪兽 · 艾雷王',
    englishName: 'Eleking',
    alias: '奶牛花纹放电大尾巴怪',
    era: '经典怪兽',
    imageUrl:
      'https://static.wikia.nocookie.net/ultra/images/d/d0/Galaxy_Eleking.png/revision/latest/scale-to-width-down/304?cb=20190314210819',
    accentHex: '#EAB308',
    auraGradient: 'from-yellow-500 via-slate-600 to-amber-500',
    height: '53 米',
    heightCompare: '大约 18 层大楼高，尾巴超级长！',
    weight: '25,000 吨',
    homeWorld: '匹特星（喜欢躲在湖水里）',
    signatureMove: '50万伏特放电尾巴 / 月牙光刃',
    catchphrase: '滋滋滋——！（电流响声）',
    funFacts: [
      '艾雷王身上长着黑白相间的花纹，看起来有点像一只巨大的太空小奶牛！',
      '它头顶没有眼睛，而是长着一对会滴溜溜旋转的黄色月牙形天线，靠雷达感知周围！',
      '艾雷王小时候其实只有小鱼那么大，养在湖水里慢慢才会长成超级大怪兽。',
    ],
    storyTitle: '爱游泳的放电怪兽与用电安全',
    storyParagraphs: [
      '艾雷王最喜欢泡在清凉的湖水里，每当它开心或者紧张的时候，长长的尾巴就会发出“滋滋滋”的金色电火花！',
      '不过赛文奥特曼提醒地球小朋友：艾雷王自己不怕电，可是我们人类的身体会导电，千万不能用湿手去碰家里的插座和电线哦！',
      '记住艾雷王的科普小贴士，做一个懂科学、讲安全的星际小战士！',
    ],
    quiz: {
      question: '艾雷王的身上是什么颜色的花纹？',
      options: ['黑白相间像奶牛', '全都是粉红色', '透明看不见'],
      answerIndex: 0,
      explain: '答对啦！黑白花纹 + 会旋转的黄色大角就是大明星艾雷王！',
    },
  },
  {
    id: 'pigmon',
    kind: 'kaiju',
    name: '友好珍兽 · 皮古蒙',
    englishName: 'Pigmon',
    alias: '最善良的小个子怪兽朋友',
    era: '经典怪兽',
    imageUrl:
      'https://static.wikia.nocookie.net/ultra/images/7/74/Pigmon.png/revision/latest/scale-to-width-down/307?cb=20191006213336',
    accentHex: '#FB7185',
    auraGradient: 'from-rose-500 via-pink-500 to-orange-400',
    height: '1 米',
    heightCompare: '就跟 5 岁的小朋友差不多高！',
    weight: '10 千克',
    homeWorld: '多多良岛',
    signatureMove: '友善招手 / 提前报警救人',
    catchphrase: '咿咿呀呀！（友好开心叫声）',
    funFacts: [
      '皮古蒙身高只有 1 米，大概就和幼儿园中班的小朋友一样高，小小只超级可爱！',
      '它虽然长得像怪兽，但完全不会伤害任何人，智商和人类小孩子一样聪明，还最喜欢气球和音乐！',
      '它曾经好多次冒着危险跑来向人类发出警告，救了很多人，是宇宙公认的“最棒怪兽好朋友”！',
    ],
    storyTitle: '不要只看外表，皮古蒙有一颗金子般的心',
    storyParagraphs: [
      '科考队第一次在岛上遇见红彤彤、毛茸茸的皮古蒙时，还以为它是一只可怕的小怪物。',
      '没想到皮古蒙看到受伤的叔叔，连忙跑去摘来解渴的果子，还在大怪兽靠近时拼命挥舞小手提醒大家快躲起来！',
      '大家感动极了，给它颁发了“友好珍兽”的荣誉勋章！这告诉我们：交朋友不能只看外表，内心善良、乐于助人才最酷！',
    ],
    quiz: {
      question: '友好珍兽皮古蒙的身高大约有多高？',
      options: ['约 1 米（跟5岁小朋友差不多高！）', '100 层大楼那么高', '只有芝麻那么大'],
      answerIndex: 0,
      explain: '答对啦！皮古蒙就和咱们小朋友一样高，是超暖心的小伙伴！',
    },
  },
  {
    id: 'kanegon',
    kind: 'kaiju',
    name: '硬币怪兽 · 卡内贡',
    englishName: 'Kanegon',
    alias: '胸口带计数器的搞笑怪兽',
    era: '经典怪兽',
    imageUrl:
      'https://static.wikia.nocookie.net/ultra/images/0/01/Kanegon_Info.png/revision/latest/scale-to-width-down/227?cb=20190224170829',
    accentHex: '#10B981',
    auraGradient: 'from-emerald-600 via-teal-600 to-amber-500',
    height: '2 米',
    heightCompare: '大约比爸爸稍微高一点点！',
    weight: '200 千克',
    homeWorld: '地球（贪心小男孩变的奇妙怪兽）',
    signatureMove: '拉链大嘴巴吃硬币 / 胸口数字计数器',
    catchphrase: '叮当叮当！硬币真好吃！',
    funFacts: [
      '卡内贡的嘴巴长得像一个巨大的金属拉链，两只眼睛像蜗牛一样竖在头顶，超级滑稽可爱！',
      '它胸口有一个会跳动数字的计数器，吃下硬币数字就会增加，如果计数器归零就会饿晕哦！',
      '卡内贡原本是一个太爱钱、太贪心的小男孩变成的，后来学会不贪心、愿意分享，才变回人类！',
    ],
    storyTitle: '不贪心的小朋友最快乐',
    storyParagraphs: [
      '小男孩加根平时看到闪亮的硬币就走不动道，什么玩具都不愿意跟朋友分享。有一天，他捡到一个神秘的发声茧，结果“噗”地变成了长着拉链嘴的卡内贡！',
      '变成卡内贡之后，它必须不停找硬币吃才能让胸口的数字不掉到零，累得气喘吁吁，一点也不开心。',
      '最后卡内贡终于明白，真正珍贵的宝藏不是数不清的硬币，而是陪你一起玩耍、互相分享的好朋友和爸爸妈妈！',
    ],
    quiz: {
      question: '卡内贡的嘴巴长得像生活中的哪一样东西？',
      options: ['一个大拉链', '一把雨伞', '一只鞋子'],
      answerIndex: 0,
      explain: '哈哈没错！拉链大嘴巴 + 胸口数字计数器，卡内贡是不是超搞笑！',
    },
  },
];

export const ULTRA_BY_ID: Record<string, UltraEncyclopediaEntry> = ULTRAMAN_ENCYCLOPEDIA.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, UltraEncyclopediaEntry>,
);
