import type { CourseModule, SubjectId } from '@/types/curriculum';

export const COURSE_MODULES: CourseModule[] = [
  // ================= MATH =================
  {
    id: 'mod-math-number',
    subject: 'math',
    stageId: 'stage-1-middle',
    order: 1,
    title: '模块一：数与数量对应',
    description: '1~10 手口一致点数、数字识别与数量比较',
    emoji: '🔢',
  },
  {
    id: 'mod-math-decompose',
    subject: 'math',
    stageId: 'stage-1-middle',
    order: 2,
    title: '模块二：数的分合与关系',
    description: '通过能量晶石拖拽分盒，直观理解 5~10 的分解与组合',
    emoji: '💎',
  },
  {
    id: 'mod-math-ops',
    subject: 'math',
    stageId: 'stage-1-middle',
    order: 3,
    title: '模块三：10 以内实物加减',
    description: '结合“合起来”和“飞走了”故事建立清晰算理',
    emoji: '⚡',
  },
  {
    id: 'mod-math-prep',
    subject: 'math',
    stageId: 'stage-2-prep',
    order: 4,
    title: '模块四：20 以内运算与生活数学',
    description: '凑十法、破十法及人民币/整点时间生活应用',
    emoji: '🚀',
  },

  // ================= CHINESE =================
  {
    id: 'mod-cn-pictograph',
    subject: 'chinese',
    stageId: 'stage-1-middle',
    order: 1,
    title: '模块一：自然与英雄象形识字',
    description: '图文联想认字、口头组词与手指笔顺描红',
    emoji: '⛰️',
  },
  {
    id: 'mod-cn-life',
    subject: 'chinese',
    stageId: 'stage-1-middle',
    order: 2,
    title: '模块二：生活动作与自然万物字',
    description: '方位动作、花鸟风雨等贴近 5 岁生活的高频字',
    emoji: '🌿',
  },
  {
    id: 'mod-cn-prep',
    subject: 'chinese',
    stageId: 'stage-2-prep',
    order: 3,
    title: '模块三：大班高频字与幼小衔接',
    description: '身体五官与校园交友核心汉字，为自主阅读铺路',
    emoji: '🏮',
  },

  // ================= ENGLISH =================
  {
    id: 'mod-en-letters',
    subject: 'english',
    stageId: 'stage-1-middle',
    order: 1,
    title: '模块一：26 字母与自然拼读',
    description: '大小写认读、字母基础音素与趣味跟读',
    emoji: '🔤',
  },
  {
    id: 'mod-en-themes',
    subject: 'english',
    stageId: 'stage-1-middle',
    order: 2,
    title: '模块二：动物与彩虹颜色主题词',
    description: '贴近日常生活的趣味英语词汇与简单指令',
    emoji: '🌈',
  },
  {
    id: 'mod-en-prep',
    subject: 'english',
    stageId: 'stage-2-prep',
    order: 3,
    title: '模块三：CVC 单词拼合启蒙',
    description: '把三个字母声音像小火车一样拼读成完整单词',
    emoji: '🚂',
  },

  // ================= ART =================
  {
    id: 'mod-art-draw',
    subject: 'art',
    stageId: 'stage-1-middle',
    order: 1,
    title: '模块一：光效涂鸦与分步简笔画',
    description: '自由表达想象力与基础几何图形组合绘画',
    emoji: '🖍️',
  },
  {
    id: 'mod-art-color-music',
    subject: 'art',
    stageId: 'stage-1-middle',
    order: 2,
    title: '模块二：三原色实验与星光钢琴',
    description: '探索红黄蓝混色魔术与儿歌高低音旋律',
    emoji: '🎹',
  },
  {
    id: 'mod-art-prep',
    subject: 'art',
    stageId: 'stage-2-prep',
    order: 3,
    title: '模块三：光之音乐家进阶演奏',
    description: '挑战完整乐曲节奏感与专注力协同',
    emoji: '🎼',
  },

  // ================= READING =================
  {
    id: 'mod-read-growth',
    subject: 'reading',
    stageId: 'stage-1-middle',
    order: 1,
    title: '模块一：勇气、情绪与星空故事',
    description: '有声互动绘本、惊喜彩蛋与理解问答',
    emoji: '📖',
  },
  {
    id: 'mod-read-prep',
    subject: 'reading',
    stageId: 'stage-2-prep',
    order: 2,
    title: '模块二：故事逻辑排序与复述',
    description: '用“先……然后……最后……”讲述完整故事',
    emoji: '🗣️',
  },
];

export const MODULE_MAP: Record<string, CourseModule> = COURSE_MODULES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, CourseModule>,
);

/** Map any chapter ID cleanly to its V2.0 module without breaking legacy chapter records */
export function resolveModuleIdForChapter(subject: SubjectId, chapterId: string, stageId: string): string {
  if (subject === 'math') {
    if (stageId !== 'stage-1-middle') return 'mod-math-prep';
    if (chapterId === 'math-s1-c1' || chapterId === 'math-s1-c2') return 'mod-math-number';
    if (chapterId === 'math-s1-c3' || chapterId === 'math-s1-c6') return 'mod-math-decompose';
    return 'mod-math-ops';
  }
  if (subject === 'chinese') {
    if (stageId !== 'stage-1-middle') return 'mod-cn-prep';
    if (chapterId === 'cn-s1-c1' || chapterId === 'cn-s1-c2') return 'mod-cn-pictograph';
    return 'mod-cn-life';
  }
  if (subject === 'english') {
    if (stageId !== 'stage-1-middle') return 'mod-en-prep';
    if (chapterId === 'en-s1-c5' || chapterId === 'en-s1-c6') return 'mod-en-themes';
    return 'mod-en-letters';
  }
  if (subject === 'art') {
    if (stageId !== 'stage-1-middle') return 'mod-art-prep';
    if (chapterId === 'art-s1-c3' || chapterId === 'art-s1-c4') return 'mod-art-color-music';
    return 'mod-art-draw';
  }
  return stageId === 'stage-1-middle' ? 'mod-read-growth' : 'mod-read-prep';
}
