import type { SubjectId } from '@/types/curriculum';
import type {
  AnswerRecord,
  ArtworkRecord,
  ChapterProgress,
  KnowledgeMastery,
  StudySessionLog,
  WeeklyGrowthReport,
  WrongMonsterRecord,
} from '@/types/learning';
import { ALL_CHAPTERS } from '@/data/curriculum';
import { KNOWLEDGE_MAP } from '@/data/knowledgeGraph';
import { SUBJECT_MAP, SUBJECTS } from '@/data/subjects';
import { deriveMasteryStatus } from './masteryEngine';

function formatShortDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
}

/**
 * Generate an authentic, non-labeling Weekly Growth Report strictly from real persisted data.
 * Never fabricates claims when data is empty; uses warm growth language ("已经能够 / 正在尝试 / 还需要帮助").
 */
export function buildWeeklyGrowthReport(params: {
  sessions: StudySessionLog[];
  answerRecords: AnswerRecord[];
  masteries: KnowledgeMastery[];
  progresses: ChapterProgress[];
  artworks: ArtworkRecord[];
  monsters: WrongMonsterRecord[];
  now?: Date;
}): WeeklyGrowthReport {
  const now = params.now ?? new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const weekSessions = params.sessions.filter(
    (s) => new Date(s.createdAt).getTime() >= weekAgo.getTime(),
  );
  const weekAnswers = params.answerRecords.filter(
    (a) => new Date(a.createdAt).getTime() >= weekAgo.getTime(),
  );
  const weekArtworks = params.artworks.filter(
    (a) => new Date(a.createdAt).getTime() >= weekAgo.getTime(),
  );

  const totalSeconds = weekSessions.reduce((sum, s) => sum + s.durationSeconds, 0);
  const totalMinutes = Math.round(totalSeconds / 60);

  // Independent rate excludes suspected mis-taps for fairness
  const validAnswers = weekAnswers.filter((a) => !a.suspectedMisTap);
  const independentRate =
    validAnswers.length > 0
      ? Math.round(
          (validAnswers.filter((a) => a.isCorrect && a.isIndependent).length / validAnswers.length) *
            100,
        )
      : weekSessions.length > 0
        ? Math.round(
            (weekSessions.reduce((s, x) => s + x.independentQuestions, 0) /
              Math.max(1, weekSessions.reduce((s, x) => s + x.totalQuestions, 0))) *
              100,
          )
        : 0;

  const misTapIgnoredCount = weekAnswers.filter((a) => a.suspectedMisTap).length;

  const masteredList = params.masteries.filter((m) => deriveMasteryStatus(m, now) === 'mastered');
  const reviewDueList = params.masteries.filter(
    (m) => deriveMasteryStatus(m, now) === 'review' || m.masteryScore < 60,
  );

  // Per-subject completion percentage across Stage 1
  const subjectProgressPct = {} as Record<SubjectId, number>;
  const subjectSessionCounts = new Map<SubjectId, number>();
  for (const s of weekSessions) {
    subjectSessionCounts.set(s.subject, (subjectSessionCounts.get(s.subject) ?? 0) + 1);
  }

  for (const subj of SUBJECTS) {
    const stage1Chapters = ALL_CHAPTERS.filter(
      (c) => c.subject === subj.id && c.stageId === 'stage-1-middle' && !c.isPlaceholder,
    );
    const completed = params.progresses.filter(
      (p) => p.subject === subj.id && p.stageId === 'stage-1-middle' && p.completedCount > 0,
    ).length;
    subjectProgressPct[subj.id] =
      stage1Chapters.length > 0 ? Math.min(100, Math.round((completed / stage1Chapters.length) * 100)) : 0;
  }

  const favoriteEntry = Array.from(subjectSessionCounts.entries()).sort((a, b) => b[1] - a[1])[0];
  const favoriteSubjectName = favoriteEntry ? SUBJECT_MAP[favoriteEntry[0]].name : null;

  // Build factual, warm subject highlights
  const subjectHighlights: string[] = [];

  for (const subj of SUBJECTS) {
    const sSessions = weekSessions.filter((s) => s.subject === subj.id);
    const sMastered = masteredList.filter((m) => m.subject === subj.id);

    if (subj.id === 'art' && (weekArtworks.length > 0 || sSessions.length > 0)) {
      subjectHighlights.push(
        `艺术：本周创作了 ${weekArtworks.length} 幅星空画作，完成了 ${sSessions.length} 次创意探索。`,
      );
      continue;
    }

    if (subj.id === 'reading' && sSessions.length > 0) {
      subjectHighlights.push(`阅读：本周专注听完了 ${sSessions.length} 个互动故事。`);
      continue;
    }

    if (sMastered.length > 0) {
      const topKp = KNOWLEDGE_MAP[sMastered[0].knowledgePointId]?.title ?? sMastered[0].knowledgePointId;
      subjectHighlights.push(`${subj.name}：已经能够比较稳定地独立完成「${topKp}」。`);
    } else if (sSessions.length > 0) {
      subjectHighlights.push(
        `${subj.name}：本周完成了 ${sSessions.length} 次互动探索，正在逐步熟悉核心概念。`,
      );
    }
  }

  if (subjectHighlights.length === 0) {
    subjectHighlights.push('本周还没有新的学习记录，陪孩子点开首页「开始今日训练」玩 5 分钟就能点亮第一份成长记录！');
  }

  // Attention items (gentle, non-labeling)
  const attentionItems: string[] = [];
  for (const kp of reviewDueList.slice(0, 2)) {
    const info = KNOWLEDGE_MAP[kp.knowledgePointId];
    if (info) {
      attentionItems.push(`「${info.title}」还需要借助实物或提示多玩几次巩固。`);
    }
  }
  const escapedCount = params.monsters.filter(
    (m) => m.status === 'escaped' && m.errorType !== 'mis_tap',
  ).length;
  if (escapedCount > 0) {
    attentionItems.push(`怪兽捕捉录里有 ${escapedCount} 道小难题正在等待轻松复习。`);
  }
  if (favoriteSubjectName) {
    attentionItems.push(`本周对「${favoriteSubjectName}」格外有兴趣，可以顺着孩子的兴趣多延伸聊一聊。`);
  }
  if (misTapIgnoredCount > 0) {
    attentionItems.push(
      `系统识别并排除了 ${misTapIgnoredCount} 次平板快速手滑误触，不会误判为孩子不会。`,
    );
  }

  // Next week suggestions
  const nextWeekSuggestions: string[] = [];
  for (const kp of reviewDueList.slice(0, 2)) {
    const info = KNOWLEDGE_MAP[kp.knowledgePointId];
    if (info) {
      nextWeekSuggestions.push(`${SUBJECT_MAP[info.subject].name}：${info.parentTip}`);
    }
  }
  if (nextWeekSuggestions.length < 2) {
    const leastPracticed = [...SUBJECTS].sort(
      (a, b) => (subjectProgressPct[a.id] ?? 0) - (subjectProgressPct[b.id] ?? 0),
    )[0];
    if (leastPracticed) {
      nextWeekSuggestions.push(
        `${leastPracticed.name}：下周可以安排 1~2 次 5 分钟轻松体验（${leastPracticed.planetName}），保持多领域好奇心。`,
      );
    }
  }
  if (nextWeekSuggestions.length < 3) {
    nextWeekSuggestions.push('亲子陪伴：每周选 1 个傍晚，让孩子当小老师给你讲一讲今天奥特曼教他的新发现。');
  }

  return {
    weekStart: formatShortDate(weekAgo),
    weekEnd: formatShortDate(now),
    sessionCount: weekSessions.length,
    totalMinutes,
    independentRate,
    masteredCount: masteredList.length,
    reviewDueCount: reviewDueList.length,
    misTapIgnoredCount,
    subjectHighlights,
    attentionItems,
    nextWeekSuggestions,
    favoriteSubjectName,
    subjectProgressPct,
  };
}
