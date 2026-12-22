export interface HeroBadge {
  id: string;
  title: string;
  description: string;
  emoji: string;
  rarity: 'common' | 'rare' | 'legendary';
}

export const HERO_BADGES: HeroBadge[] = [
  {
    id: 'badge-welcome-hero',
    title: '星辉见习战士',
    description: '加入星海光之学院，点亮第一颗胸口能量灯',
    emoji: '⚡',
    rarity: 'common',
  },
  {
    id: 'badge-first-star',
    title: '首颗光之星',
    description: '完成人生第一个星际学习章节',
    emoji: '🌟',
    rarity: 'common',
  },
  {
    id: 'badge-perfect-beam',
    title: '满星光束王',
    description: '在任意章节获得 3 颗满星大胜利',
    emoji: '💥',
    rarity: 'rare',
  },
  {
    id: 'badge-math-guardian',
    title: '光能算力卫士',
    description: '守护光能算力星，完成数字启蒙任务',
    emoji: '🔢',
    rarity: 'common',
  },
  {
    id: 'badge-hanzi-scribe',
    title: '古卷汉字小侠',
    description: '在汉字古卷星完成识字与手指描红',
    emoji: '🏮',
    rarity: 'common',
  },
  {
    id: 'badge-english-explorer',
    title: '星际语音探险家',
    description: '勇敢在星际语音星认读字母和单词',
    emoji: '🚀',
    rarity: 'common',
  },
  {
    id: 'badge-star-artist',
    title: '彩虹星光小画家',
    description: '在彩虹涂鸦星完成一幅艺术创作或演奏',
    emoji: '🎨',
    rarity: 'rare',
  },
  {
    id: 'badge-story-captain',
    title: '星空绘本船长',
    description: '读完一本星空互动绘本并完成故事小问答',
    emoji: '📖',
    rarity: 'rare',
  },
  {
    id: 'badge-monster-tamer',
    title: '怪兽收服大师',
    description: '在淘气怪兽捕捉录中成功收服一只错题怪兽',
    emoji: '🛡️',
    rarity: 'legendary',
  },
  {
    id: 'badge-ultra-scholar',
    title: '奥特百科小博士',
    description: '在奥特曼大百科中答对 2 道以上趣味科普问答',
    emoji: '📚',
    rarity: 'rare',
  },
  {
    id: 'badge-galaxy-defender',
    title: 'M78 光之国传奇英雄',
    description: '累计完成 5 个不同章节的星际守护任务',
    emoji: '👑',
    rarity: 'legendary',
  },
];

export const BADGE_MAP: Record<string, HeroBadge> = HERO_BADGES.reduce(
  (acc, badge) => {
    acc[badge.id] = badge;
    return acc;
  },
  {} as Record<string, HeroBadge>,
);
