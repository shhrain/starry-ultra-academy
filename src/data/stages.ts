import type { LearningStageInfo, StageId } from '@/types/curriculum';

export const LEARNING_STAGES: LearningStageInfo[] = [
  {
    id: 'stage-1-middle',
    order: 1,
    title: '阶段一：中班启蒙 · 光之战士基础训练',
    shortTitle: '🌟 阶段一：中班启蒙',
    ageRange: '5 ~ 5.5 岁',
    tagline: '建立兴趣、好习惯与基础认知，不以刷课数量为目标',
    goalSummary:
      '通过游戏与互动探索，自然建立 10 以内数感分合、生活象形识字、26 字母听觉、色彩旋律审美与绘本共情能力。',
    defaultUnlocked: true,
  },
  {
    id: 'stage-2-prep',
    order: 2,
    title: '阶段二：大班进阶 · 幼小衔接能力拓展',
    shortTitle: '🚀 阶段二：大班进阶',
    ageRange: '5.5 ~ 6.5 岁',
    tagline: '加强理解力、逻辑推理与自主学习习惯',
    goalSummary:
      '平稳过渡到 20 以内凑十/破十法、高频识字与拼音兴趣、CVC 自然拼读、故事排序与生活数学。',
    defaultUnlocked: false,
  },
  {
    id: 'stage-3-school',
    order: 3,
    title: '阶段三：入学适应 · 星际小学预备营',
    shortTitle: '🎓 阶段三：入学适应',
    ageRange: '6 ~ 7 岁',
    tagline: '面向小学过渡的时间管理、专注力与综合表达（后续按掌握度逐步开放）',
    goalSummary:
      '综合巩固数学思维、自主阅读表达、任务专注力与时间规则意识，从容迎接小学生活。',
    defaultUnlocked: false,
  },
];

export const STAGE_MAP: Record<StageId, LearningStageInfo> = LEARNING_STAGES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<StageId, LearningStageInfo>,
);
