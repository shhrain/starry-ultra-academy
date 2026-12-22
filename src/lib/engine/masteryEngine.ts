import type { StageId, SubjectId } from '@/types/curriculum';
import type { KnowledgeMastery, MasteryStatus } from '@/types/learning';

export interface MasteryStatusMeta {
  status: MasteryStatus;
  label: string;
  enLabel: string;
  description: string;
  badgeClass: string;
  barClass: string;
}

export const MASTERY_STATUS_META: Record<MasteryStatus, MasteryStatusMeta> = {
  not_started: {
    status: 'not_started',
    label: '未学习',
    enLabel: 'Not Started',
    description: '还没有接触过这个知识点',
    badgeClass: 'bg-slate-800 text-slate-300 border-slate-600',
    barClass: 'bg-slate-600',
  },
  learning: {
    status: 'learning',
    label: '学习中',
    enLabel: 'Learning',
    description: '正在初步认识与尝试中',
    badgeClass: 'bg-sky-500/20 text-sky-200 border-sky-400/40',
    barClass: 'from-sky-400 to-blue-400',
  },
  developing: {
    status: 'developing',
    label: '初步掌握',
    enLabel: 'Developing',
    description: '在提示或实物引导下能够顺利完成',
    badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
    barClass: 'from-amber-400 to-yellow-300',
  },
  mastered: {
    status: 'mastered',
    label: '已经掌握',
    enLabel: 'Mastered',
    description: '能够在不同练习中稳定独立完成',
    badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
    barClass: 'from-emerald-400 to-teal-300',
  },
  review: {
    status: 'review',
    label: '需要复习',
    enLabel: 'Review',
    description: '过了一段时间，适合轻松玩一次巩固记忆',
    badgeClass: 'bg-purple-500/20 text-purple-200 border-purple-400/40',
    barClass: 'from-purple-400 to-fuchsia-400',
  },
};

/**
 * Detect likely accidental tablet/finger mis-tap:
 * Very fast (< 1200ms) first wrong tap before child had time to process the question.
 */
export function detectSuspectedMisTap(params: {
  isCorrect: boolean;
  durationMs: number;
  attemptIndex: number;
}): boolean {
  return !params.isCorrect && params.attemptIndex === 1 && params.durationMs > 0 && params.durationMs < 1200;
}

/**
 * PRD Section 5.3 spaced review intervals:
 * - First exposure: same day (+4h gentle consolidation)
 * - Needed hints or missed: +1 day
 * - Independent completion: +3 days (2~3 days)
 * - Consecutive stable: +7 days
 * - Long-term stable mastery: +21 days (14~30 days spot check)
 */
export function computeV2NextReviewAt(params: {
  attempts: number;
  isCorrect: boolean;
  usedHints: boolean;
  consecutiveIndependent: number;
  masteryScore: number;
  now?: Date;
}): string {
  const now = params.now ?? new Date();
  const HOUR_MS = 60 * 60 * 1000;
  const DAY_MS = 24 * HOUR_MS;

  if (!params.isCorrect || params.usedHints) {
    return new Date(now.getTime() + 1 * DAY_MS).toISOString();
  }
  if (params.attempts <= 1) {
    return new Date(now.getTime() + 4 * HOUR_MS).toISOString();
  }
  if (params.masteryScore >= 90 && params.consecutiveIndependent >= 5) {
    return new Date(now.getTime() + 21 * DAY_MS).toISOString();
  }
  if (params.consecutiveIndependent >= 3) {
    return new Date(now.getTime() + 7 * DAY_MS).toISOString();
  }
  return new Date(now.getTime() + 3 * DAY_MS).toISOString();
}

/**
 * Derive one of the 5 V2.0 mastery states from a KnowledgeMastery record.
 */
export function deriveMasteryStatus(
  record: KnowledgeMastery | undefined,
  now: Date = new Date(),
): MasteryStatus {
  if (!record || record.attempts === 0) return 'not_started';

  const dueForReview =
    Boolean(record.nextReviewAt) &&
    new Date(record.nextReviewAt).getTime() <= now.getTime() &&
    now.getTime() - new Date(record.lastPracticedAt).getTime() >= 20 * 60 * 60 * 1000;

  if (
    record.masteryScore >= 80 &&
    record.independentCount >= 2 &&
    (record.consecutiveIndependent ?? record.independentCount) >= 2
  ) {
    return dueForReview ? 'review' : 'mastered';
  }

  if (record.masteryScore >= 52 && record.correctCount >= 1) {
    return dueForReview ? 'review' : 'developing';
  }

  return dueForReview && record.attempts >= 2 ? 'review' : 'learning';
}

export function updateKnowledgeMasteryV2(
  existing: KnowledgeMastery | undefined,
  params: {
    profileId: string;
    subject: SubjectId;
    stageId: StageId;
    knowledgePointId: string;
    isCorrect: boolean;
    isIndependent: boolean;
    hintCount?: number;
    suspectedMisTap?: boolean;
    activityType?: string;
    isReview?: boolean;
    now?: Date;
  },
): KnowledgeMastery {
  const now = params.now ?? new Date();
  const nowIso = now.toISOString();
  const prevScore = existing?.masteryScore ?? 20;
  const attempts = (existing?.attempts ?? 0) + (params.suspectedMisTap ? 0 : 1);
  const correctCount = (existing?.correctCount ?? 0) + (params.isCorrect ? 1 : 0);
  const independentCount =
    (existing?.independentCount ?? 0) + (params.isCorrect && params.isIndependent ? 1 : 0);
  const hintUsageTotal = (existing?.hintUsageTotal ?? 0) + (params.hintCount ?? 0);
  const reviewCount = (existing?.reviewCount ?? 0) + (params.isReview ? 1 : 0);

  const prevConsecutive = existing?.consecutiveIndependent ?? 0;
  const consecutiveIndependent = params.suspectedMisTap
    ? prevConsecutive
    : params.isCorrect && params.isIndependent
      ? prevConsecutive + 1
      : 0;

  const activityTypes = Array.from(
    new Set([...(existing?.activityTypes ?? []), ...(params.activityType ? [params.activityType] : [])]),
  );

  // Multi-format bonus when child proves mastery across >1 activity types
  const varietyBonus =
    params.isCorrect &&
    params.isIndependent &&
    params.activityType &&
    !(existing?.activityTypes ?? []).includes(params.activityType) &&
    activityTypes.length >= 2
      ? 6
      : 0;

  let delta = 0;
  if (params.suspectedMisTap) {
    // Never punish accidental finger mis-taps!
    delta = 0;
  } else if (params.isCorrect && params.isIndependent && (params.hintCount ?? 0) === 0) {
    delta = 20 + varietyBonus;
  } else if (params.isCorrect) {
    delta = 10;
  } else {
    delta = -10;
  }

  const masteryScore = Math.max(10, Math.min(100, prevScore + delta));
  const nextReviewAt = computeV2NextReviewAt({
    attempts: Math.max(1, attempts),
    isCorrect: params.suspectedMisTap ? true : params.isCorrect,
    usedHints: (params.hintCount ?? 0) > 0 || !params.isIndependent,
    consecutiveIndependent,
    masteryScore,
    now,
  });

  const draft: KnowledgeMastery = {
    id: `${params.profileId}:${params.knowledgePointId}`,
    profileId: params.profileId,
    subject: params.subject,
    stageId: params.stageId,
    knowledgePointId: params.knowledgePointId,
    masteryScore,
    attempts: Math.max(1, attempts),
    correctCount,
    independentCount,
    consecutiveIndependent,
    hintUsageTotal,
    reviewCount,
    activityTypes,
    lastPracticedAt: nowIso,
    nextReviewAt,
    updatedAt: nowIso,
  };

  draft.status = deriveMasteryStatus(draft, now);
  return draft;
}
