import type { MonsterType, StageId, SubjectId } from './curriculum';

export type ErrorType =
  | 'counting_miss'
  | 'visual_confusion'
  | 'audio_confusion'
  | 'calculation_slip'
  | 'concept_gap'
  | 'operation_slip'
  | 'mis_tap'
  | 'offline_paper';

export type MasteryStatus =
  | 'not_started'
  | 'learning'
  | 'developing'
  | 'mastered'
  | 'review';

export interface LearningProfileSummary {
  strengths: string[];
  weakPoints: string[];
  errorPatterns: string[];
}

export interface AudioPreferences {
  voiceEnabled: boolean;
  sfxEnabled: boolean;
}

export interface ChildProfile {
  id: string; // e.g. 'student-001'
  nickname: string;
  ageMonths: number;
  energyCrystals: number;
  unlockedBadges: string[];
  dailyLimitMinutes: number;
  stage2Unlocked: boolean;
  stage3Unlocked?: boolean;
  pausedChapterIds?: string[];
  pausedSubjectIds?: SubjectId[];
  audioPrefs?: AudioPreferences;
  parentPin?: string;
  customHeroAvatar?: string;
  learningProfile: LearningProfileSummary;
  updatedAt: string;
}

export interface ChapterProgress {
  id: string; // `${profileId}:${chapterId}`
  profileId: string;
  subject: SubjectId;
  stageId: StageId;
  chapterId: string;
  bestStars: 0 | 1 | 2 | 3;
  completedCount: number;
  lastScore: number;
  lastIndependentRate: number; // 0..1
  lastPlayedAt: string;
  updatedAt: string;
}

export interface WrongMonsterRecord {
  id: string; // `${profileId}:${questionKey}`
  profileId: string;
  subject: SubjectId;
  chapterId: string;
  knowledgePointId: string;
  questionKey: string;
  monsterType: MonsterType;
  monsterName: string;
  promptSnapshot: string;
  studentAnswer: string;
  correctAnswer: string;
  errorType: ErrorType;
  source: 'in_app' | 'parent_offline';
  payload: Record<string, unknown>;
  wrongCount: number;
  consecutiveCorrect: number;
  hintCount?: number;
  reviewCount?: number;
  suspectedMisTap?: boolean;
  status: 'escaped' | 'captured';
  nextReviewAt: string;
  updatedAt: string;
}

export interface KnowledgeMastery {
  id: string; // `${profileId}:${knowledgePointId}`
  profileId: string;
  subject: SubjectId;
  stageId: StageId;
  knowledgePointId: string;
  masteryScore: number; // 0..100
  status?: MasteryStatus;
  attempts: number;
  correctCount: number;
  independentCount: number;
  consecutiveIndependent?: number;
  hintUsageTotal?: number;
  reviewCount?: number;
  activityTypes?: string[];
  lastPracticedAt: string;
  nextReviewAt: string;
  updatedAt: string;
}

export interface AnswerRecord {
  id: string; // unique append-only event ID
  profileId: string;
  sessionId?: string;
  subject: SubjectId;
  stageId: StageId;
  chapterId: string;
  lessonId?: string;
  activityId: string;
  activityType: string;
  knowledgePointId: string;
  phase: 'practice' | 'challenge';
  promptSnapshot: string;
  studentAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  isIndependent: boolean;
  attemptIndex: number;
  durationMs: number;
  hintCount: number;
  replayAudioCount: number;
  suspectedMisTap: boolean;
  errorType?: ErrorType;
  createdAt: string;
}

export interface DailyPlanTask {
  id: string;
  subject: SubjectId;
  chapterId: string;
  title: string;
  subtitle: string;
  emoji: string;
  estimatedMinutes: number;
  reasonTag: 'review' | 'continue' | 'new' | 'fun' | 'parent_custom';
  status: 'pending' | 'in_progress' | 'completed';
  source: 'auto' | 'parent';
}

export interface DailyPlanRecord {
  id: string; // `${profileId}:${planDate}`
  profileId: string;
  planDate: string; // YYYY-MM-DD
  isCustom: boolean;
  tasks: DailyPlanTask[];
  updatedAt: string;
}

export interface LessonDraftRecord {
  id: string; // `${profileId}:${chapterId}`
  profileId: string;
  chapterId: string;
  subject: SubjectId;
  step: string;
  lessonIndex: number;
  teachIndex: number;
  activityIndex: number;
  correctCount: number;
  independentCount: number;
  totalCompleted: number;
  elapsedSeconds: number;
  canvasDraftDataUrl?: string;
  updatedAt: string;
}

export interface StudySessionLog {
  id: string;
  profileId: string;
  subject: SubjectId;
  chapterId: string;
  durationSeconds: number;
  totalQuestions: number;
  correctQuestions: number;
  independentQuestions: number;
  starsEarned: number;
  crystalsEarned: number;
  createdAt: string;
}

export interface ArtworkRecord {
  id: string;
  profileId: string;
  title: string;
  mode: 'free' | 'guided' | 'color-mix';
  dataUrl: string;
  storagePath?: string;
  cloudUrl?: string;
  createdAt: string;
}

export interface CustomChapterRecord {
  id: string;
  profileId: string;
  subject: SubjectId;
  stageId: StageId;
  title: string;
  payload: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface TtsCacheEntry {
  key: string;
  mimeType: string;
  blob: Blob;
  createdAt: string;
}

export type SyncTableName =
  | 'child_profiles'
  | 'chapter_progress'
  | 'wrong_monsters'
  | 'knowledge_mastery'
  | 'study_sessions'
  | 'artworks'
  | 'custom_chapters'
  | 'answer_records'
  | 'daily_plans';

export interface SyncOutboxItem {
  id?: number;
  tableName: SyncTableName;
  recordId: string;
  operation: 'upsert' | 'delete';
  payload: Record<string, unknown>;
  createdAt: string;
}

export type SyncConnectionState =
  | 'local_only'
  | 'idle'
  | 'syncing'
  | 'synced'
  | 'error'
  | 'offline';

export interface WeeklyGrowthReport {
  weekStart: string;
  weekEnd: string;
  sessionCount: number;
  totalMinutes: number;
  independentRate: number;
  masteredCount: number;
  reviewDueCount: number;
  misTapIgnoredCount: number;
  subjectHighlights: string[];
  attentionItems: string[];
  nextWeekSuggestions: string[];
  favoriteSubjectName: string | null;
  subjectProgressPct: Record<SubjectId, number>;
}

export interface BackupBundle {
  schemaVersion: 1;
  app: 'stories-of-the-starry-sky';
  exportedAt: string;
  profiles: ChildProfile[];
  chapterProgress: ChapterProgress[];
  wrongMonsters: WrongMonsterRecord[];
  knowledgeMastery: KnowledgeMastery[];
  studySessions: StudySessionLog[];
  artworks: ArtworkRecord[];
  customChapters: CustomChapterRecord[];
  answerRecords?: AnswerRecord[];
  dailyPlans?: DailyPlanRecord[];
}
