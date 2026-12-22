import type { SubjectId, SubjectInfo } from '@/types/curriculum';

export interface UltraSubjectInfo extends SubjectInfo {
  heroId: string;
  heroName: string;
  signatureBeam: string;
  kaijuId: string;
}

export const SUBJECTS: UltraSubjectInfo[] = [
  {
    id: 'math',
    name: '数字与运算',
    planetName: '光能算力星',
    subtitle: '赛罗导师 · 数感启蒙 · 分解组合 · 趣味加减',
    voiceIntro: '你还早两万年呢！欢迎来到光能算力星！和赛罗奥特曼一起用数字打败巴尔坦星人！',
    emoji: '🔢',
    gradient: 'from-sky-400 via-blue-500 to-indigo-600',
    glowColor: 'rgba(56, 189, 248, 0.5)',
    accentHex: '#38BDF8',
    monsterType: 'chomp',
    monsterTitle: '巴尔坦星人',
    heroId: 'zero',
    heroName: '赛罗奥特曼',
    signatureBeam: '赛罗集束射线',
    kaijuId: 'baltan',
  },
  {
    id: 'chinese',
    name: '中文读写',
    planetName: '汉字古卷星',
    subtitle: '迪迦导师 · 象形识字 · 听音捉字 · 手指描红',
    voiceIntro: '你也可以变成光！欢迎来到汉字古卷星，和迪迦奥特曼一起点亮汉字击退杰顿！',
    emoji: '🏮',
    gradient: 'from-rose-400 via-red-500 to-orange-500',
    glowColor: 'rgba(244, 63, 94, 0.5)',
    accentHex: '#FB7185',
    monsterType: 'foggy',
    monsterTitle: '宇宙恐龙杰顿',
    heroId: 'tiga',
    heroName: '迪迦奥特曼',
    signatureBeam: '哉佩利敖光线',
    kaijuId: 'zetton',
  },
  {
    id: 'english',
    name: '英文读写',
    planetName: '星际语音星',
    subtitle: '泽塔导师 · 自然拼读 · 字母描红 · 开口跟读',
    voiceIntro: '请念出我的名字吧，泽塔奥特曼！一起在星际语音星学英语，从卡内贡手里救回字母！',
    emoji: '🚀',
    gradient: 'from-violet-400 via-purple-500 to-fuchsia-600',
    glowColor: 'rgba(168, 85, 247, 0.5)',
    accentHex: '#C084FC',
    monsterType: 'bubble',
    monsterTitle: '硬币怪兽卡内贡',
    heroId: 'z',
    heroName: '泽塔奥特曼',
    signatureBeam: '泽斯蒂姆光线',
    kaijuId: 'kanegon',
  },
  {
    id: 'art',
    name: '艺术启蒙',
    planetName: '彩虹涂鸦星',
    subtitle: '布莱泽导师 · 光效画板 · 简笔画 · 混色 · 钢琴',
    voiceIntro: '欢迎来到彩虹涂鸦星！和布莱泽奥特曼一起挥动彩虹光轮，画奥特曼弹小钢琴吧！',
    emoji: '🎨',
    gradient: 'from-amber-400 via-orange-400 to-pink-500',
    glowColor: 'rgba(251, 146, 60, 0.5)',
    accentHex: '#FB923C',
    monsterType: 'scribble',
    monsterTitle: '友好珍兽皮古蒙',
    heroId: 'blazar',
    heroName: '布莱泽奥特曼',
    signatureBeam: '彩虹光轮',
    kaijuId: 'pigmon',
  },
  {
    id: 'reading',
    name: '趣味阅读',
    planetName: '星空绘本馆',
    subtitle: '泰罗教官 · 奥特曼互动绘本 · 彩蛋 · 问答',
    voiceIntro: '欢迎来到星空绘本馆！泰罗总教官给你讲迪迦、哥莫拉和宇宙星空的精彩故事！',
    emoji: '📖',
    gradient: 'from-emerald-400 via-teal-500 to-cyan-600',
    glowColor: 'rgba(52, 211, 153, 0.5)',
    accentHex: '#34D399',
    monsterType: 'scribble',
    monsterTitle: '古代怪兽哥莫拉',
    heroId: 'taro',
    heroName: '泰罗奥特曼',
    signatureBeam: '斯特利姆光线',
    kaijuId: 'gomora',
  },
];

export const SUBJECT_MAP: Record<SubjectId, UltraSubjectInfo> = SUBJECTS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<SubjectId, UltraSubjectInfo>,
);
