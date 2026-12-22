import type { MonsterType, StageId, SubjectId } from './curriculum';

export type ErrorType =
  | 'counting_miss'
  | 'visual_confusion'
  | 'audio_confusion'
  | 'calculation_slip'
  | 'concept_gap'
  | 'offline_paper';

export interface LearningProfileSummary {
  strengths: string[];
  weakPoints: string[];
  errorPatterns: string[];
}

export interface ChildProfile {
  id: string; // e.g. 'student-001'
  nickname: string;
  ageMonths: number;
  energyCrystals: number;
  unlockedBadges: string[];
  dailyLimitMinutes: number;
  stage2Unlocked: boolean;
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
  attempts: number;
  correctCount: number;
  independentCount: number;
  lastPracticedAt: string;
  nextReviewAt: string;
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
  | 'custom_chapters';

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
}
