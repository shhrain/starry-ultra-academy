import type {
  ChapterMeta,
  KnowledgePoint,
  MonsterType,
  StageId,
  SubjectId,
} from '@/types/curriculum';
import type {
  ChapterProgress,
  ErrorType,
  KnowledgeMastery,
  LearningProfileSummary,
  WrongMonsterRecord,
} from '@/types/learning';

export const REVIEW_INTERVAL_DAYS = [1, 3, 7, 14] as const;

export const ERROR_TYPE_LABELS: Record<ErrorType, string> = {
  counting_miss: '点数遗漏或重复',
  visual_confusion: '字形/字母相似混淆',
  audio_confusion: '听音辨词偏差',
  calculation_slip: '分解或计算小粗心',
  concept_gap: '概念尚在启蒙中',
  operation_slip: '操作小偏差',
  mis_tap: '平板小手误触（不计入薄弱项）',
  offline_paper: '线下纸质练习错题',
};

export const MONSTER_NAMES: Record<MonsterType, string[]> = {
  chomp: ['巴尔坦星人', '古代怪兽哥莫拉', '放电怪兽艾雷王'],
  foggy: ['宇宙恐龙杰顿', '巴尔坦星人', '放电怪兽艾雷王'],
  bubble: ['硬币怪兽卡内贡', '友好珍兽皮古蒙', '放电怪兽艾雷王'],
  scribble: ['古代怪兽哥莫拉', '友好珍兽皮古蒙', '硬币怪兽卡内贡'],
};

export function pickMonsterName(monsterType: MonsterType, seed: string): string {
  const names = MONSTER_NAMES[monsterType] ?? MONSTER_NAMES.chomp;
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return names[hash % names.length];
}

export function computeNextReviewDate(streak: number, now: Date = new Date()): string {
  const safeStreak = Math.max(0, Math.floor(streak));
  const idx = Math.min(safeStreak, REVIEW_INTERVAL_DAYS.length - 1);
  const days = REVIEW_INTERVAL_DAYS[idx];
  const next = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
  return next.toISOString();
}

export function updateMasteryRecord(
  existing: KnowledgeMastery | undefined,
  params: {
    profileId: string;
    subject: SubjectId;
    stageId: StageId;
    knowledgePointId: string;
    isCorrect: boolean;
    isIndependent: boolean;
    now?: Date;
  },
): KnowledgeMastery {
  const now = params.now ?? new Date();
  const nowIso = now.toISOString();
  const prevScore = existing?.masteryScore ?? 20;
  const attempts = (existing?.attempts ?? 0) + 1;
  const correctCount = (existing?.correctCount ?? 0) + (params.isCorrect ? 1 : 0);
  const independentCount =
    (existing?.independentCount ?? 0) + (params.isCorrect && params.isIndependent ? 1 : 0);

  let delta = 0;
  if (params.isCorrect && params.isIndependent) {
    delta = 22;
  } else if (params.isCorrect) {
    delta = 10;
  } else {
    delta = -12;
  }

  const masteryScore = Math.max(5, Math.min(100, prevScore + delta));
  const streakEstimate = params.isCorrect ? Math.min(3, Math.floor(masteryScore / 30)) : 0;

  return {
    id: `${params.profileId}:${params.knowledgePointId}`,
    profileId: params.profileId,
    subject: params.subject,
    stageId: params.stageId,
    knowledgePointId: params.knowledgePointId,
    masteryScore,
    attempts,
    correctCount,
    independentCount,
    lastPracticedAt: nowIso,
    nextReviewAt: computeNextReviewDate(streakEstimate, now),
    updatedAt: nowIso,
  };
}

export function applyMonsterAttempt(
  existing: WrongMonsterRecord | undefined,
  params: {
    profileId: string;
    subject: SubjectId;
    chapterId: string;
    knowledgePointId: string;
    questionKey: string;
    monsterType: MonsterType;
    promptSnapshot: string;
    studentAnswer: string;
    correctAnswer: string;
    errorType: ErrorType;
    source?: 'in_app' | 'parent_offline';
    payload?: Record<string, unknown>;
    isCorrectReview: boolean;
    now?: Date;
  },
): WrongMonsterRecord {
  const now = params.now ?? new Date();
  const nowIso = now.toISOString();
  const id = `${params.profileId}:${params.questionKey}`;

  if (params.isCorrectReview && existing) {
    const nextConsecutive = existing.consecutiveCorrect + 1;
    const isCaptured = nextConsecutive >= 2;
    return {
      ...existing,
      consecutiveCorrect: nextConsecutive,
      status: isCaptured ? 'captured' : 'escaped',
      nextReviewAt: computeNextReviewDate(isCaptured ? 3 : nextConsecutive, now),
      updatedAt: nowIso,
    };
  }

  const wrongCount = (existing?.wrongCount ?? 0) + 1;
  return {
    id,
    profileId: params.profileId,
    subject: params.subject,
    chapterId: params.chapterId,
    knowledgePointId: params.knowledgePointId,
    questionKey: params.questionKey,
    monsterType: existing?.monsterType ?? params.monsterType,
    monsterName: existing?.monsterName ?? pickMonsterName(params.monsterType, params.questionKey),
    promptSnapshot: params.promptSnapshot,
    studentAnswer: params.studentAnswer,
    correctAnswer: params.correctAnswer,
    errorType: params.errorType,
    source: existing?.source ?? params.source ?? 'in_app',
    payload: params.payload ?? existing?.payload ?? {},
    wrongCount,
    consecutiveCorrect: 0,
    status: 'escaped',
    nextReviewAt: computeNextReviewDate(0, now),
    updatedAt: nowIso,
  };
}

export function summarizeLearningProfile(
  masteries: KnowledgeMastery[],
  monsters: WrongMonsterRecord[],
  knowledgeMap: Record<string, KnowledgePoint>,
): LearningProfileSummary {
  const strengths = masteries
    .filter((m) => m.masteryScore >= 75 && m.independentCount >= 1)
    .sort((a, b) => b.masteryScore - a.masteryScore)
    .slice(0, 5)
    .map((m) => knowledgeMap[m.knowledgePointId]?.title ?? m.knowledgePointId);

  const weakPoints = masteries
    .filter((m) => m.masteryScore < 60)
    .sort((a, b) => a.masteryScore - b.masteryScore)
    .slice(0, 5)
    .map((m) => knowledgeMap[m.knowledgePointId]?.title ?? m.knowledgePointId);

  const errorCounts = new Map<ErrorType, number>();
  for (const monster of monsters) {
    if (monster.status === 'escaped') {
      errorCounts.set(monster.errorType, (errorCounts.get(monster.errorType) ?? 0) + monster.wrongCount);
    }
  }

  const errorPatterns = Array.from(errorCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([errorType, count]) => `${ERROR_TYPE_LABELS[errorType]} (${count}次)`);

  return { strengths, weakPoints, errorPatterns };
}

export interface DailyRecommendation {
  coreChapter: ChapterMeta | null;
  funChapter: ChapterMeta | null;
  dueMonsterCount: number;
  reason: string;
}

export function buildDailyRecommendation(
  chapters: ChapterMeta[],
  progresses: ChapterProgress[],
  monsters: WrongMonsterRecord[],
  stage2Unlocked: boolean,
  now: Date = new Date(),
): DailyRecommendation {
  const available = chapters.filter(
    (c) => !c.isPlaceholder && (stage2Unlocked || c.stageId === 'stage-1-middle'),
  );
  const progressMap = new Map(progresses.map((p) => [p.chapterId, p]));

  const coreSubjects: SubjectId[] = ['math', 'chinese', 'english'];
  const funSubjects: SubjectId[] = ['reading', 'art'];

  const pickBest = (subjects: SubjectId[]): ChapterMeta | null => {
    const candidates = available.filter((c) => subjects.includes(c.subject));
    if (candidates.length === 0) return null;

    // Prefer uncompleted chapters first, then < 3 stars, then least recently played
    const sorted = [...candidates].sort((a, b) => {
      const pa = progressMap.get(a.id);
      const pb = progressMap.get(b.id);
      const aDone = pa ? 1 : 0;
      const bDone = pb ? 1 : 0;
      if (aDone !== bDone) return aDone - bDone;
      const aStars = pa?.bestStars ?? 0;
      const bStars = pb?.bestStars ?? 0;
      if (aStars !== bStars) return aStars - bStars;
      return a.order - b.order;
    });

    return sorted[0] ?? null;
  };

  const escapedMonsters = monsters.filter((m) => m.status === 'escaped');
  const dueMonsterCount = escapedMonsters.filter(
    (m) => new Date(m.nextReviewAt).getTime() <= now.getTime() || m.wrongCount > 0,
  ).length;

  const coreChapter = pickBest(coreSubjects);
  const funChapter = pickBest(funSubjects);

  let reason = '每天15分钟：先完成1个主线星球任务，再玩1个艺术或绘本拓展！';
  if (dueMonsterCount > 0) {
    reason = `今天有 ${dueMonsterCount} 只淘气小怪兽等待收服，打完怪兽再去新星球探险吧！`;
  } else if (coreChapter) {
    reason = `光之队长推荐今日主线：挑战「${coreChapter.title}」，点亮新的光之星！`;
  }

  return { coreChapter, funChapter, dueMonsterCount, reason };
}
