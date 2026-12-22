import type { DragDecomposeActivity, GuidedCountingActivity, LessonActivity } from '@/types/curriculum';

export type LessonPhaseStep = 'intro' | 'teach' | 'practice' | 'challenge' | 'summary';

export interface LessonStepMeta {
  id: LessonPhaseStep;
  label: string;
  emoji: string;
}

export const LESSON_FLOW_STEPS: LessonStepMeta[] = [
  { id: 'intro', label: '任务引入', emoji: '🚀' },
  { id: 'teach', label: '知识讲解', emoji: '💡' },
  { id: 'practice', label: '互动练习', emoji: '🎮' },
  { id: 'challenge', label: '独立挑战', emoji: '⚡' },
  { id: 'summary', label: '成长总结', emoji: '🌟' },
];

/**
 * Dynamic gentle remediation (PRD Section 5.2):
 * If a child struggles on a decompose / counting question, synthesize a concrete visual variant
 * (different numbers / interactive crystal tray) instead of mechanically repeating the exact same prompt.
 */
export function buildConcreteRemediationActivity(
  failedActivity: LessonActivity,
  suffix: string,
): LessonActivity | null {
  if (failedActivity.kind === 'drag_decompose') {
    const total = failedActivity.total;
    const altKnown = failedActivity.knownPart === 1 ? Math.min(2, total - 1) : Math.max(1, failedActivity.knownPart - 1);
    const altAnswer = total - altKnown;
    const opts = Array.from(
      new Set([altAnswer, Math.max(1, altAnswer - 1), Math.min(total, altAnswer + 1)]),
    ).sort((a, b) => a - b);
    const variant: DragDecomposeActivity = {
      ...failedActivity,
      id: `${failedActivity.id}-remedy-${suffix}`,
      phase: 'practice',
      difficulty: 1,
      knownPart: altKnown,
      answer: altAnswer,
      options: opts.length >= 3 ? opts : [1, 2, 3],
      prompt: `再换一组能量晶石试试！把 ${total} 颗晶石分给左边 ${altKnown} 颗，右边能量箱还要放几颗呢？`,
      hint: `先用小手指把晶石一颗颗放进右边能量箱，放满一共 ${total} 颗就找到答案啦！`,
    };
    return variant;
  }

  if (failedActivity.kind === 'guided_counting') {
    const altCount = Math.max(2, Math.min(5, failedActivity.targetCount === 5 ? 4 : failedActivity.targetCount + 1));
    const opts = Array.from(new Set([altCount, Math.max(1, altCount - 1), altCount + 1])).sort(
      (a, b) => a - b,
    );
    const variant: GuidedCountingActivity = {
      ...failedActivity,
      id: `${failedActivity.id}-remedy-${suffix}`,
      phase: 'practice',
      difficulty: 1,
      targetCount: altCount,
      answer: altCount,
      options: opts,
      prompt: `我们换一群亮晶晶的小宝石慢慢数！小手指点一颗数一声，一共有几颗？`,
      hint: `一颗一颗点亮它们，最后一个亮起来的数字就是答案哦！`,
    };
    return variant;
  }

  return null;
}

export function getPhaseIndex(step: LessonPhaseStep): number {
  const idx = LESSON_FLOW_STEPS.findIndex((s) => s.id === step);
  return idx >= 0 ? idx : 0;
}
