import Dexie, { type Table } from 'dexie';
import type {
  AnswerRecord,
  ArtworkRecord,
  BackupBundle,
  ChapterProgress,
  ChildProfile,
  CustomChapterRecord,
  DailyPlanRecord,
  DailyPlanTask,
  ErrorType,
  KnowledgeMastery,
  LessonDraftRecord,
  StudySessionLog,
  SyncOutboxItem,
  SyncTableName,
  TtsCacheEntry,
  WrongMonsterRecord,
} from '@/types/learning';
import type { MonsterType, StageId, SubjectId } from '@/types/curriculum';
import { applyMonsterAttempt, summarizeLearningProfile } from '@/lib/learning/mastery';
import { updateKnowledgeMasteryV2 } from '@/lib/engine/masteryEngine';
import {
  buildParentCustomPlan,
  generateAutoDailyPlan,
  getLocalDateKey,
  refreshPlanTaskStatuses,
} from '@/lib/engine/planEngine';
import { ALL_CHAPTERS } from '@/data/curriculum';
import { KNOWLEDGE_MAP } from '@/data/knowledgeGraph';

export const DEFAULT_PROFILE_ID = 'student-001';

export class StarrySkyAcademyDB extends Dexie {
  profiles!: Table<ChildProfile, string>;
  chapterProgress!: Table<ChapterProgress, string>;
  wrongMonsters!: Table<WrongMonsterRecord, string>;
  knowledgeMastery!: Table<KnowledgeMastery, string>;
  studySessions!: Table<StudySessionLog, string>;
  artworks!: Table<ArtworkRecord, string>;
  customChapters!: Table<CustomChapterRecord, string>;
  ttsCache!: Table<TtsCacheEntry, string>;
  syncOutbox!: Table<SyncOutboxItem, number>;
  answerRecords!: Table<AnswerRecord, string>;
  dailyPlans!: Table<DailyPlanRecord, string>;
  lessonDrafts!: Table<LessonDraftRecord, string>;

  constructor() {
    super('StarrySkyAcademyDB');
    this.version(1).stores({
      profiles: 'id, updatedAt',
      chapterProgress: 'id, profileId, subject, stageId, chapterId, updatedAt',
      wrongMonsters: 'id, profileId, subject, status, nextReviewAt, updatedAt',
      knowledgeMastery: 'id, profileId, subject, stageId, knowledgePointId, updatedAt',
      studySessions: 'id, profileId, subject, chapterId, createdAt',
      artworks: 'id, profileId, createdAt',
      customChapters: 'id, profileId, subject, stageId, updatedAt',
      ttsCache: 'key, createdAt',
      syncOutbox: '++id, tableName, recordId, createdAt',
    });

    this.version(2).stores({
      profiles: 'id, updatedAt',
      chapterProgress: 'id, profileId, subject, stageId, chapterId, updatedAt',
      wrongMonsters: 'id, profileId, subject, status, nextReviewAt, updatedAt',
      knowledgeMastery: 'id, profileId, subject, stageId, knowledgePointId, updatedAt',
      studySessions: 'id, profileId, subject, chapterId, createdAt',
      artworks: 'id, profileId, createdAt',
      customChapters: 'id, profileId, subject, stageId, updatedAt',
      ttsCache: 'key, createdAt',
      syncOutbox: '++id, tableName, recordId, createdAt',
      answerRecords: 'id, profileId, sessionId, subject, knowledgePointId, chapterId, createdAt',
      dailyPlans: 'id, profileId, planDate, updatedAt',
      lessonDrafts: 'id, profileId, chapterId, updatedAt',
    });
  }
}

export const db = new StarrySkyAcademyDB();

export function createDefaultProfile(
  id: string = DEFAULT_PROFILE_ID,
  nickname: string = '小小光之战士',
): ChildProfile {
  return {
    id,
    nickname,
    ageMonths: 60,
    energyCrystals: 0,
    unlockedBadges: ['badge-welcome-hero'],
    dailyLimitMinutes: 15,
    stage2Unlocked: false,
    stage3Unlocked: false,
    pausedChapterIds: [],
    pausedSubjectIds: [],
    audioPrefs: {
      voiceEnabled: true,
      sfxEnabled: true,
    },
    learningProfile: {
      strengths: [],
      weakPoints: [],
      errorPatterns: [],
    },
    updatedAt: new Date().toISOString(),
  };
}

export async function enqueueSync(
  tableName: SyncTableName,
  recordId: string,
  payload: Record<string, unknown>,
  operation: 'upsert' | 'delete' = 'upsert',
): Promise<void> {
  await db.syncOutbox.add({
    tableName,
    recordId,
    operation,
    payload,
    createdAt: new Date().toISOString(),
  });
}

export async function ensureDefaultProfile(): Promise<ChildProfile> {
  const existing = await db.profiles.get(DEFAULT_PROFILE_ID);
  if (existing) return existing;
  const fresh = createDefaultProfile(DEFAULT_PROFILE_ID, '小小光之战士');
  await db.profiles.put(fresh);
  return fresh;
}

export async function refreshLearningProfileSummary(
  profileId: string,
): Promise<ChildProfile | undefined> {
  const [profile, masteries, monsters] = await Promise.all([
    db.profiles.get(profileId),
    db.knowledgeMastery.where('profileId').equals(profileId).toArray(),
    db.wrongMonsters.where('profileId').equals(profileId).toArray(),
  ]);
  if (!profile) return undefined;
  const summary = summarizeLearningProfile(masteries, monsters, KNOWLEDGE_MAP);
  const updated: ChildProfile = {
    ...profile,
    learningProfile: summary,
    updatedAt: new Date().toISOString(),
  };
  await db.profiles.put(updated);
  await enqueueSync('child_profiles', updated.id, updated as unknown as Record<string, unknown>);
  return updated;
}

export async function recordQuestionOutcome(params: {
  profileId: string;
  sessionId?: string;
  subject: SubjectId;
  stageId: StageId;
  chapterId: string;
  lessonId?: string;
  activityId?: string;
  activityType?: string;
  phase?: 'practice' | 'challenge';
  knowledgePointId: string;
  questionKey: string;
  monsterType: MonsterType;
  promptSnapshot: string;
  studentAnswer: string;
  correctAnswer: string;
  errorType: ErrorType;
  isCorrect: boolean;
  isIndependent: boolean;
  attemptIndex?: number;
  durationMs?: number;
  hintCount?: number;
  replayAudioCount?: number;
  suspectedMisTap?: boolean;
  payload?: Record<string, unknown>;
}): Promise<{
  mastery: KnowledgeMastery;
  monster?: WrongMonsterRecord;
  answerRecord: AnswerRecord;
}> {
  const nowIso = new Date().toISOString();

  // 1. Append-only fine-grained answer telemetry record
  const answerRecord: AnswerRecord = {
    id: `ans-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    profileId: params.profileId,
    sessionId: params.sessionId,
    subject: params.subject,
    stageId: params.stageId,
    chapterId: params.chapterId,
    lessonId: params.lessonId,
    activityId: params.activityId ?? params.questionKey,
    activityType: params.activityType ?? 'standard',
    knowledgePointId: params.knowledgePointId,
    phase: params.phase ?? 'practice',
    promptSnapshot: params.promptSnapshot,
    studentAnswer: params.studentAnswer,
    correctAnswer: params.correctAnswer,
    isCorrect: params.isCorrect,
    isIndependent: params.isIndependent,
    attemptIndex: params.attemptIndex ?? 1,
    durationMs: Math.max(0, Math.round(params.durationMs ?? 2000)),
    hintCount: params.hintCount ?? 0,
    replayAudioCount: params.replayAudioCount ?? 0,
    suspectedMisTap: Boolean(params.suspectedMisTap),
    errorType: params.isCorrect
      ? undefined
      : params.suspectedMisTap
        ? 'mis_tap'
        : params.errorType,
    createdAt: nowIso,
  };
  await db.answerRecords.put(answerRecord);
  await enqueueSync(
    'answer_records',
    answerRecord.id,
    answerRecord as unknown as Record<string, unknown>,
  );

  // 2. Update 5-state knowledge mastery (mis-tap safe!)
  const masteryId = `${params.profileId}:${params.knowledgePointId}`;
  const existingMastery = await db.knowledgeMastery.get(masteryId);
  const mastery = updateKnowledgeMasteryV2(existingMastery, {
    profileId: params.profileId,
    subject: params.subject,
    stageId: params.stageId,
    knowledgePointId: params.knowledgePointId,
    isCorrect: params.isCorrect,
    isIndependent: params.isIndependent,
    hintCount: params.hintCount ?? 0,
    suspectedMisTap: Boolean(params.suspectedMisTap),
    activityType: params.activityType,
  });
  await db.knowledgeMastery.put(mastery);
  await enqueueSync('knowledge_mastery', mastery.id, mastery as unknown as Record<string, unknown>);

  // 3. Update wrong monster review bank (skip pure accidental mis-taps)
  let monster: WrongMonsterRecord | undefined;
  const monsterId = `${params.profileId}:${params.questionKey}`;
  const existingMonster = await db.wrongMonsters.get(monsterId);

  if (!params.isCorrect && !params.suspectedMisTap) {
    monster = applyMonsterAttempt(existingMonster, {
      profileId: params.profileId,
      subject: params.subject,
      chapterId: params.chapterId,
      knowledgePointId: params.knowledgePointId,
      questionKey: params.questionKey,
      monsterType: params.monsterType,
      promptSnapshot: params.promptSnapshot,
      studentAnswer: params.studentAnswer,
      correctAnswer: params.correctAnswer,
      errorType: params.errorType,
      payload: params.payload,
      isCorrectReview: false,
    });
    monster.hintCount = (existingMonster?.hintCount ?? 0) + (params.hintCount ?? 0);
    await db.wrongMonsters.put(monster);
    await enqueueSync('wrong_monsters', monster.id, monster as unknown as Record<string, unknown>);
  } else if (params.isCorrect && existingMonster && existingMonster.status === 'escaped') {
    monster = applyMonsterAttempt(existingMonster, {
      profileId: params.profileId,
      subject: params.subject,
      chapterId: params.chapterId,
      knowledgePointId: params.knowledgePointId,
      questionKey: params.questionKey,
      monsterType: params.monsterType,
      promptSnapshot: params.promptSnapshot,
      studentAnswer: params.studentAnswer,
      correctAnswer: params.correctAnswer,
      errorType: params.errorType,
      payload: params.payload,
      isCorrectReview: true,
    });
    monster.reviewCount = (existingMonster.reviewCount ?? 0) + 1;
    await db.wrongMonsters.put(monster);
    await enqueueSync('wrong_monsters', monster.id, monster as unknown as Record<string, unknown>);
  }

  return { mastery, monster, answerRecord };
}

export async function markMonsterAsMisTap(monsterId: string): Promise<void> {
  const existing = await db.wrongMonsters.get(monsterId);
  if (!existing) return;
  const updated: WrongMonsterRecord = {
    ...existing,
    errorType: 'mis_tap',
    suspectedMisTap: true,
    status: 'captured',
    updatedAt: new Date().toISOString(),
  };
  await db.wrongMonsters.put(updated);
  await enqueueSync('wrong_monsters', updated.id, updated as unknown as Record<string, unknown>);
  await refreshLearningProfileSummary(existing.profileId);
}

// ---------- Lesson Drafts (Local Auto-Resume & Canvas Auto-Save) ----------

export async function saveLessonDraft(draft: LessonDraftRecord): Promise<void> {
  await db.lessonDrafts.put({
    ...draft,
    id: `${draft.profileId}:${draft.chapterId}`,
    updatedAt: new Date().toISOString(),
  });
}

export async function getLessonDraft(
  profileId: string,
  chapterId: string,
): Promise<LessonDraftRecord | undefined> {
  return db.lessonDrafts.get(`${profileId}:${chapterId}`);
}

export async function clearLessonDraft(profileId: string, chapterId: string): Promise<void> {
  await db.lessonDrafts.delete(`${profileId}:${chapterId}`);
}

// ---------- Daily Plans (Auto-Generated + Parent Customizable) ----------

export async function getOrBuildTodayPlan(
  profileId: string,
  now: Date = new Date(),
): Promise<DailyPlanRecord> {
  const planDate = getLocalDateKey(now);
  const planId = `${profileId}:${planDate}`;
  const [profile, existing, progresses, masteries, monsters, drafts, sessions] = await Promise.all([
    db.profiles.get(profileId).then((p) => p ?? ensureDefaultProfile()),
    db.dailyPlans.get(planId),
    db.chapterProgress.where('profileId').equals(profileId).toArray(),
    db.knowledgeMastery.where('profileId').equals(profileId).toArray(),
    db.wrongMonsters.where('profileId').equals(profileId).toArray(),
    db.lessonDrafts.where('profileId').equals(profileId).toArray(),
    db.studySessions.where('profileId').equals(profileId).toArray(),
  ]);

  const completedTodayChapterIds = sessions
    .filter((s) => getLocalDateKey(new Date(s.createdAt)) === planDate)
    .map((s) => s.chapterId);
  const draftChapterIds = drafts.map((d) => d.chapterId);

  if (existing && existing.tasks.length > 0) {
    const refreshed = refreshPlanTaskStatuses(existing, completedTodayChapterIds, draftChapterIds);
    return refreshed;
  }

  const autoPlan = generateAutoDailyPlan({
    profile,
    progresses,
    masteries,
    monsters,
    drafts,
    completedTodayChapterIds,
    now,
  });
  await db.dailyPlans.put(autoPlan);
  return autoPlan;
}

export async function saveCustomDailyPlan(
  profileId: string,
  chapterIds: string[],
): Promise<DailyPlanRecord> {
  const now = new Date();
  const planDate = getLocalDateKey(now);
  const sessions = await db.studySessions.where('profileId').equals(profileId).toArray();
  const completedTodayChapterIds = sessions
    .filter((s) => getLocalDateKey(new Date(s.createdAt)) === planDate)
    .map((s) => s.chapterId);

  const customPlan = buildParentCustomPlan({
    profileId,
    chapterIds,
    allChapters: ALL_CHAPTERS,
    completedTodayChapterIds,
    now,
  });
  await db.dailyPlans.put(customPlan);
  await enqueueSync('daily_plans', customPlan.id, customPlan as unknown as Record<string, unknown>);
  return customPlan;
}

export async function resetDailyPlanToAuto(profileId: string): Promise<DailyPlanRecord> {
  const planDate = getLocalDateKey(new Date());
  await db.dailyPlans.delete(`${profileId}:${planDate}`);
  const fresh = await getOrBuildTodayPlan(profileId);
  await enqueueSync('daily_plans', fresh.id, fresh as unknown as Record<string, unknown>);
  return fresh;
}

export async function markDailyPlanTaskStatus(
  profileId: string,
  chapterId: string,
  status: DailyPlanTask['status'],
): Promise<void> {
  const planDate = getLocalDateKey(new Date());
  const planId = `${profileId}:${planDate}`;
  const existing = await db.dailyPlans.get(planId);
  if (!existing) return;
  const hit = existing.tasks.some((t) => t.chapterId === chapterId);
  if (!hit) return;
  const updated: DailyPlanRecord = {
    ...existing,
    tasks: existing.tasks.map((t) => (t.chapterId === chapterId ? { ...t, status } : t)),
    updatedAt: new Date().toISOString(),
  };
  await db.dailyPlans.put(updated);
  await enqueueSync('daily_plans', updated.id, updated as unknown as Record<string, unknown>);
}

export async function recordChapterCompletion(params: {
  profileId: string;
  subject: SubjectId;
  stageId: StageId;
  chapterId: string;
  totalQuestions: number;
  correctQuestions: number;
  independentQuestions: number;
  durationSeconds: number;
}): Promise<{
  progress: ChapterProgress;
  starsEarned: 1 | 2 | 3;
  crystalsEarned: number;
  newlyUnlockedBadges: string[];
}> {
  const nowIso = new Date().toISOString();
  const safeTotal = Math.max(1, params.totalQuestions);
  const accuracy = params.correctQuestions / safeTotal;
  const independentRate = Math.min(1, params.independentQuestions / safeTotal);

  const starsEarned: 1 | 2 | 3 = accuracy >= 0.9 ? 3 : accuracy >= 0.6 ? 2 : 1;
  const crystalsEarned = starsEarned * 10 + (independentRate >= 0.8 ? 5 : 0);

  const progressId = `${params.profileId}:${params.chapterId}`;
  const existing = await db.chapterProgress.get(progressId);
  const progress: ChapterProgress = {
    id: progressId,
    profileId: params.profileId,
    subject: params.subject,
    stageId: params.stageId,
    chapterId: params.chapterId,
    bestStars: Math.max(existing?.bestStars ?? 0, starsEarned) as 0 | 1 | 2 | 3,
    completedCount: (existing?.completedCount ?? 0) + 1,
    lastScore: Math.round(accuracy * 100),
    lastIndependentRate: Number(independentRate.toFixed(2)),
    lastPlayedAt: nowIso,
    updatedAt: nowIso,
  };
  await db.chapterProgress.put(progress);
  await enqueueSync('chapter_progress', progress.id, progress as unknown as Record<string, unknown>);

  const session: StudySessionLog = {
    id: `sess-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    profileId: params.profileId,
    subject: params.subject,
    chapterId: params.chapterId,
    durationSeconds: Math.max(1, Math.round(params.durationSeconds)),
    totalQuestions: params.totalQuestions,
    correctQuestions: params.correctQuestions,
    independentQuestions: params.independentQuestions,
    starsEarned,
    crystalsEarned,
    createdAt: nowIso,
  };
  await db.studySessions.put(session);
  await enqueueSync('study_sessions', session.id, session as unknown as Record<string, unknown>);

  // Clear local resume draft & mark today's plan task completed
  await clearLessonDraft(params.profileId, params.chapterId);
  await markDailyPlanTaskStatus(params.profileId, params.chapterId, 'completed');

  const profile = (await db.profiles.get(params.profileId)) ?? (await ensureDefaultProfile());
  const allProgress = await db.chapterProgress.where('profileId').equals(params.profileId).toArray();
  const allMonsters = await db.wrongMonsters.where('profileId').equals(params.profileId).toArray();
  const allArtworks = await db.artworks.where('profileId').equals(params.profileId).toArray();

  const badges = new Set(profile.unlockedBadges);
  const newlyUnlockedBadges: string[] = [];
  const grantBadge = (badgeId: string) => {
    if (!badges.has(badgeId)) {
      badges.add(badgeId);
      newlyUnlockedBadges.push(badgeId);
    }
  };

  if (allProgress.length >= 1) grantBadge('badge-first-star');
  if (starsEarned === 3) grantBadge('badge-perfect-beam');
  if (params.subject === 'math') grantBadge('badge-math-guardian');
  if (params.subject === 'chinese') grantBadge('badge-hanzi-scribe');
  if (params.subject === 'english') grantBadge('badge-english-explorer');
  if (params.subject === 'art' || allArtworks.length >= 1) grantBadge('badge-star-artist');
  if (params.subject === 'reading') grantBadge('badge-story-captain');
  if (allMonsters.some((m) => m.status === 'captured')) grantBadge('badge-monster-tamer');
  if (allProgress.length >= 5) grantBadge('badge-galaxy-defender');

  const updatedProfile: ChildProfile = {
    ...profile,
    energyCrystals: profile.energyCrystals + crystalsEarned,
    unlockedBadges: Array.from(badges),
    updatedAt: nowIso,
  };
  await db.profiles.put(updatedProfile);
  await enqueueSync(
    'child_profiles',
    updatedProfile.id,
    updatedProfile as unknown as Record<string, unknown>,
  );
  await refreshLearningProfileSummary(params.profileId);

  return { progress, starsEarned, crystalsEarned, newlyUnlockedBadges };
}

export async function addOfflineParentMonster(params: {
  profileId: string;
  subject: SubjectId;
  knowledgePointId: string;
  promptSnapshot: string;
  studentAnswer: string;
  correctAnswer: string;
  monsterType: MonsterType;
}): Promise<WrongMonsterRecord> {
  const questionKey = `offline-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const monster = applyMonsterAttempt(undefined, {
    profileId: params.profileId,
    subject: params.subject,
    chapterId: `${params.subject}-offline`,
    knowledgePointId: params.knowledgePointId,
    questionKey,
    monsterType: params.monsterType,
    promptSnapshot: params.promptSnapshot,
    studentAnswer: params.studentAnswer || '未作答',
    correctAnswer: params.correctAnswer,
    errorType: 'offline_paper',
    source: 'parent_offline',
    payload: {
      offlinePrompt: params.promptSnapshot,
      correctAnswer: params.correctAnswer,
    },
    isCorrectReview: false,
  });
  await db.wrongMonsters.put(monster);
  await enqueueSync('wrong_monsters', monster.id, monster as unknown as Record<string, unknown>);
  await refreshLearningProfileSummary(params.profileId);
  return monster;
}

export async function saveArtwork(params: {
  profileId: string;
  title: string;
  mode: 'free' | 'guided' | 'color-mix';
  dataUrl: string;
}): Promise<ArtworkRecord> {
  const artwork: ArtworkRecord = {
    id: `art-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    profileId: params.profileId,
    title: params.title,
    mode: params.mode,
    dataUrl: params.dataUrl,
    createdAt: new Date().toISOString(),
  };
  await db.artworks.put(artwork);
  await enqueueSync('artworks', artwork.id, artwork as unknown as Record<string, unknown>);

  const profile = await db.profiles.get(params.profileId);
  if (profile && !profile.unlockedBadges.includes('badge-star-artist')) {
    const updated: ChildProfile = {
      ...profile,
      energyCrystals: profile.energyCrystals + 10,
      unlockedBadges: [...profile.unlockedBadges, 'badge-star-artist'],
      updatedAt: new Date().toISOString(),
    };
    await db.profiles.put(updated);
    await enqueueSync('child_profiles', updated.id, updated as unknown as Record<string, unknown>);
  }
  return artwork;
}

export async function getAllBackupData(): Promise<
  Omit<BackupBundle, 'schemaVersion' | 'app' | 'exportedAt'>
> {
  const [
    profiles,
    chapterProgress,
    wrongMonsters,
    knowledgeMastery,
    studySessions,
    artworks,
    customChapters,
    answerRecords,
    dailyPlans,
  ] = await Promise.all([
    db.profiles.toArray(),
    db.chapterProgress.toArray(),
    db.wrongMonsters.toArray(),
    db.knowledgeMastery.toArray(),
    db.studySessions.toArray(),
    db.artworks.toArray(),
    db.customChapters.toArray(),
    db.answerRecords.toArray(),
    db.dailyPlans.toArray(),
  ]);
  return {
    profiles,
    chapterProgress,
    wrongMonsters,
    knowledgeMastery,
    studySessions,
    artworks,
    customChapters,
    answerRecords,
    dailyPlans,
  };
}

export async function restoreFromBackupBundle(bundle: BackupBundle): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.profiles,
      db.chapterProgress,
      db.wrongMonsters,
      db.knowledgeMastery,
      db.studySessions,
      db.artworks,
      db.customChapters,
      db.answerRecords,
      db.dailyPlans,
    ],
    async () => {
      await Promise.all([
        db.profiles.clear(),
        db.chapterProgress.clear(),
        db.wrongMonsters.clear(),
        db.knowledgeMastery.clear(),
        db.studySessions.clear(),
        db.artworks.clear(),
        db.customChapters.clear(),
        db.answerRecords.clear(),
        db.dailyPlans.clear(),
      ]);
      if (bundle.profiles.length) await db.profiles.bulkPut(bundle.profiles);
      if (bundle.chapterProgress.length) await db.chapterProgress.bulkPut(bundle.chapterProgress);
      if (bundle.wrongMonsters.length) await db.wrongMonsters.bulkPut(bundle.wrongMonsters);
      if (bundle.knowledgeMastery.length) await db.knowledgeMastery.bulkPut(bundle.knowledgeMastery);
      if (bundle.studySessions.length) await db.studySessions.bulkPut(bundle.studySessions);
      if (bundle.artworks.length) await db.artworks.bulkPut(bundle.artworks);
      if (bundle.customChapters.length) await db.customChapters.bulkPut(bundle.customChapters);
      if (bundle.answerRecords?.length) await db.answerRecords.bulkPut(bundle.answerRecords);
      if (bundle.dailyPlans?.length) await db.dailyPlans.bulkPut(bundle.dailyPlans);
    },
  );
}

export async function resetProfileProgressData(profileId: string): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.profiles,
      db.chapterProgress,
      db.wrongMonsters,
      db.knowledgeMastery,
      db.studySessions,
      db.artworks,
      db.answerRecords,
      db.dailyPlans,
      db.lessonDrafts,
      db.syncOutbox,
    ],
    async () => {
      await db.chapterProgress.where('profileId').equals(profileId).delete();
      await db.wrongMonsters.where('profileId').equals(profileId).delete();
      await db.knowledgeMastery.where('profileId').equals(profileId).delete();
      await db.studySessions.where('profileId').equals(profileId).delete();
      await db.artworks.where('profileId').equals(profileId).delete();
      await db.answerRecords.where('profileId').equals(profileId).delete();
      await db.dailyPlans.where('profileId').equals(profileId).delete();
      await db.lessonDrafts.where('profileId').equals(profileId).delete();
      await db.syncOutbox.clear();

      const current = await db.profiles.get(profileId);
      const resetProfile = createDefaultProfile(profileId, current?.nickname ?? '小小光之战士');
      resetProfile.dailyLimitMinutes = current?.dailyLimitMinutes ?? 15;
      resetProfile.parentPin = current?.parentPin;
      await db.profiles.put(resetProfile);
    },
  );
}
