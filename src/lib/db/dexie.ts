import Dexie, { type Table } from 'dexie';
import type {
  ArtworkRecord,
  BackupBundle,
  ChapterProgress,
  ChildProfile,
  CustomChapterRecord,
  ErrorType,
  KnowledgeMastery,
  StudySessionLog,
  SyncOutboxItem,
  SyncTableName,
  TtsCacheEntry,
  WrongMonsterRecord,
} from '@/types/learning';
import type { MonsterType, StageId, SubjectId } from '@/types/curriculum';
import {
  applyMonsterAttempt,
  summarizeLearningProfile,
  updateMasteryRecord,
} from '@/lib/learning/mastery';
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

export async function refreshLearningProfileSummary(profileId: string): Promise<ChildProfile | undefined> {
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
  subject: SubjectId;
  stageId: StageId;
  chapterId: string;
  knowledgePointId: string;
  questionKey: string;
  monsterType: MonsterType;
  promptSnapshot: string;
  studentAnswer: string;
  correctAnswer: string;
  errorType: ErrorType;
  isCorrect: boolean;
  isIndependent: boolean;
  payload?: Record<string, unknown>;
}): Promise<{ mastery: KnowledgeMastery; monster?: WrongMonsterRecord }> {
  const masteryId = `${params.profileId}:${params.knowledgePointId}`;
  const existingMastery = await db.knowledgeMastery.get(masteryId);
  const mastery = updateMasteryRecord(existingMastery, {
    profileId: params.profileId,
    subject: params.subject,
    stageId: params.stageId,
    knowledgePointId: params.knowledgePointId,
    isCorrect: params.isCorrect,
    isIndependent: params.isIndependent,
  });
  await db.knowledgeMastery.put(mastery);
  await enqueueSync('knowledge_mastery', mastery.id, mastery as unknown as Record<string, unknown>);

  let monster: WrongMonsterRecord | undefined;
  const monsterId = `${params.profileId}:${params.questionKey}`;
  const existingMonster = await db.wrongMonsters.get(monsterId);

  if (!params.isCorrect) {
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
    await db.wrongMonsters.put(monster);
    await enqueueSync('wrong_monsters', monster.id, monster as unknown as Record<string, unknown>);
  } else if (existingMonster && existingMonster.status === 'escaped') {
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
    await db.wrongMonsters.put(monster);
    await enqueueSync('wrong_monsters', monster.id, monster as unknown as Record<string, unknown>);
  }

  return { mastery, monster };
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
  await enqueueSync('child_profiles', updatedProfile.id, updatedProfile as unknown as Record<string, unknown>);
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
  ] = await Promise.all([
    db.profiles.toArray(),
    db.chapterProgress.toArray(),
    db.wrongMonsters.toArray(),
    db.knowledgeMastery.toArray(),
    db.studySessions.toArray(),
    db.artworks.toArray(),
    db.customChapters.toArray(),
  ]);
  return {
    profiles,
    chapterProgress,
    wrongMonsters,
    knowledgeMastery,
    studySessions,
    artworks,
    customChapters,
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
      ]);
      if (bundle.profiles.length) await db.profiles.bulkPut(bundle.profiles);
      if (bundle.chapterProgress.length) await db.chapterProgress.bulkPut(bundle.chapterProgress);
      if (bundle.wrongMonsters.length) await db.wrongMonsters.bulkPut(bundle.wrongMonsters);
      if (bundle.knowledgeMastery.length) await db.knowledgeMastery.bulkPut(bundle.knowledgeMastery);
      if (bundle.studySessions.length) await db.studySessions.bulkPut(bundle.studySessions);
      if (bundle.artworks.length) await db.artworks.bulkPut(bundle.artworks);
      if (bundle.customChapters.length) await db.customChapters.bulkPut(bundle.customChapters);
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
      db.syncOutbox,
    ],
    async () => {
      await db.chapterProgress.where('profileId').equals(profileId).delete();
      await db.wrongMonsters.where('profileId').equals(profileId).delete();
      await db.knowledgeMastery.where('profileId').equals(profileId).delete();
      await db.studySessions.where('profileId').equals(profileId).delete();
      await db.artworks.where('profileId').equals(profileId).delete();
      await db.syncOutbox.clear();

      const current = await db.profiles.get(profileId);
      const resetProfile = createDefaultProfile(profileId, current?.nickname ?? '小小光之战士');
      resetProfile.dailyLimitMinutes = current?.dailyLimitMinutes ?? 15;
      resetProfile.parentPin = current?.parentPin;
      await db.profiles.put(resetProfile);
    },
  );
}
