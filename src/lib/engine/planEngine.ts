import type { AnyChapter, SubjectId } from '@/types/curriculum';
import type {
  ChapterProgress,
  ChildProfile,
  DailyPlanRecord,
  DailyPlanTask,
  KnowledgeMastery,
  LessonDraftRecord,
  WrongMonsterRecord,
} from '@/types/learning';
import { getActivePlayableChapters } from './curriculumEngine';
import { getWeakKnowledgeInsights } from './reviewEngine';

export function getLocalDateKey(now: Date = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate(),
  ).padStart(2, '0')}`;
}

/**
 * PRD Section 5.4 Daily Recommendation Engine (max 3 tasks, gentle 10~15 min total):
 * Priority:
 * 1. Review weak knowledge points / escaped monsters
 * 2. Continue an in-progress draft or next unfinished core chapter (Math / Chinese / English)
 * 3. Fun exploration (Reading / Art)
 */
export function generateAutoDailyPlan(params: {
  profile: ChildProfile;
  progresses: ChapterProgress[];
  masteries: KnowledgeMastery[];
  monsters: WrongMonsterRecord[];
  drafts?: LessonDraftRecord[];
  completedTodayChapterIds?: string[];
  now?: Date;
}): DailyPlanRecord {
  const now = params.now ?? new Date();
  const planDate = getLocalDateKey(now);
  const playable = getActivePlayableChapters(params.profile);
  const progressMap = new Map(params.progresses.map((p) => [p.chapterId, p]));
  const draftSet = new Set((params.drafts ?? []).map((d) => d.chapterId));
  const doneToday = new Set(params.completedTodayChapterIds ?? []);

  const tasks: DailyPlanTask[] = [];
  const usedChapterIds = new Set<string>();
  const usedSubjects = new Set<SubjectId>();

  const pushTask = (
    chapter: AnyChapter,
    reasonTag: DailyPlanTask['reasonTag'],
    subtitleOverride?: string,
  ) => {
    if (usedChapterIds.has(chapter.id) || tasks.length >= 3) return;
    usedChapterIds.add(chapter.id);
    usedSubjects.add(chapter.subject);
    const status: DailyPlanTask['status'] = doneToday.has(chapter.id)
      ? 'completed'
      : draftSet.has(chapter.id)
        ? 'in_progress'
        : 'pending';
    tasks.push({
      id: `task-${planDate}-${chapter.id}`,
      subject: chapter.subject,
      chapterId: chapter.id,
      title: chapter.title,
      subtitle: subtitleOverride ?? chapter.subtitle,
      emoji: chapter.emoji,
      estimatedMinutes: Math.min(8, Math.max(3, chapter.estimatedMinutes)),
      reasonTag,
      status,
      source: 'auto',
    });
  };

  // Priority 1: Weak knowledge point needing review
  const weakInsights = getWeakKnowledgeInsights(params.masteries, params.monsters, now);
  for (const weak of weakInsights) {
    const ch = playable.find((c) => c.knowledgePointIds.includes(weak.knowledgePointId));
    if (ch) {
      pushTask(ch, 'review', '轻松巩固之前遇到的小难点，再赢一次光之星！');
      break;
    }
  }

  // Priority 2: Resume an active draft if one exists
  for (const draft of params.drafts ?? []) {
    const ch = playable.find((c) => c.id === draft.chapterId);
    if (ch && !usedChapterIds.has(ch.id)) {
      pushTask(ch, 'continue', '继续上次没玩完的星际任务！');
      break;
    }
  }

  // Priority 3: Core subjects rotation (Math -> Chinese -> English, respecting weekday rhythm)
  const dayOfWeek = now.getDay(); // 0=Sun..6=Sat
  const coreOrderByDay: SubjectId[][] = [
    ['reading', 'art', 'math'],       // Sun: relaxed reading & art
    ['math', 'reading', 'chinese'],   // Mon: math + reading
    ['chinese', 'art', 'math'],       // Tue: chinese + art
    ['math', 'english', 'chinese'],   // Wed: math + english
    ['chinese', 'reading', 'english'],// Thu: chinese + reading
    ['english', 'math', 'art'],       // Fri: english + math
    ['math', 'chinese', 'reading'],   // Sat: holistic fun
  ];
  const preferredOrder = coreOrderByDay[dayOfWeek] ?? ['math', 'chinese', 'reading'];

  const pickBestForSubject = (subject: SubjectId): AnyChapter | undefined => {
    const list = playable.filter((c) => c.subject === subject && !usedChapterIds.has(c.id));
    if (list.length === 0) return undefined;
    return [...list].sort((a, b) => {
      const pa = progressMap.get(a.id);
      const pb = progressMap.get(b.id);
      const aDone = pa ? 1 : 0;
      const bDone = pb ? 1 : 0;
      if (aDone !== bDone) return aDone - bDone;
      const aStars = pa?.bestStars ?? 0;
      const bStars = pb?.bestStars ?? 0;
      if (aStars !== bStars) return aStars - bStars;
      return a.order - b.order;
    })[0];
  };

  for (const subj of preferredOrder) {
    if (tasks.length >= 3) break;
    if (usedSubjects.has(subj)) continue;
    const ch = pickBestForSubject(subj);
    if (ch) {
      const isFun = subj === 'reading' || subj === 'art';
      const hasProgress = Boolean(progressMap.get(ch.id));
      pushTask(ch, isFun ? 'fun' : hasProgress ? 'continue' : 'new');
    }
  }

  // Ensure at least 2~3 tasks if subjects had fewer items
  for (const ch of playable) {
    if (tasks.length >= 3) break;
    if (!usedChapterIds.has(ch.id)) {
      const isFun = ch.subject === 'reading' || ch.subject === 'art';
      pushTask(ch, isFun ? 'fun' : 'new');
    }
  }

  return {
    id: `${params.profile.id}:${planDate}`,
    profileId: params.profile.id,
    planDate,
    isCustom: false,
    tasks,
    updatedAt: now.toISOString(),
  };
}

/**
 * Sync today's plan task statuses against freshly completed sessions and drafts.
 */
export function refreshPlanTaskStatuses(
  plan: DailyPlanRecord,
  completedTodayChapterIds: string[],
  draftChapterIds: string[],
): DailyPlanRecord {
  const doneSet = new Set(completedTodayChapterIds);
  const draftSet = new Set(draftChapterIds);
  return {
    ...plan,
    tasks: plan.tasks.map((t) => ({
      ...t,
      status: doneSet.has(t.chapterId)
        ? 'completed'
        : draftSet.has(t.chapterId)
          ? 'in_progress'
          : t.status === 'completed'
            ? 'completed'
            : 'pending',
    })),
  };
}

export function buildParentCustomPlan(params: {
  profileId: string;
  chapterIds: string[];
  allChapters: AnyChapter[];
  completedTodayChapterIds?: string[];
  now?: Date;
}): DailyPlanRecord {
  const now = params.now ?? new Date();
  const planDate = getLocalDateKey(now);
  const doneSet = new Set(params.completedTodayChapterIds ?? []);
  const byId = new Map(params.allChapters.map((c) => [c.id, c]));

  const tasks: DailyPlanTask[] = [];
  for (const cid of params.chapterIds.slice(0, 4)) {
    const ch = byId.get(cid);
    if (!ch) continue;
    tasks.push({
      id: `task-custom-${planDate}-${ch.id}`,
      subject: ch.subject,
      chapterId: ch.id,
      title: ch.title,
      subtitle: ch.subtitle,
      emoji: ch.emoji,
      estimatedMinutes: Math.min(8, Math.max(3, ch.estimatedMinutes)),
      reasonTag: 'parent_custom',
      status: doneSet.has(ch.id) ? 'completed' : 'pending',
      source: 'parent',
    });
  }

  return {
    id: `${params.profileId}:${planDate}`,
    profileId: params.profileId,
    planDate,
    isCustom: true,
    tasks,
    updatedAt: now.toISOString(),
  };
}
