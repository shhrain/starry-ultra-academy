import { describe, it, expect, beforeEach } from 'vitest';
import {
  mergeByUpdatedAt,
  mergeChapterProgress,
  mergeChildProfile,
} from '@/lib/supabase/sync';
import {
  createDefaultProfile,
  db,
  recordChapterCompletion,
  recordQuestionOutcome,
} from '@/lib/db/dexie';
import type { ChapterProgress } from '@/types/learning';

describe('local-first sync merge & multi-child isolation', () => {
  beforeEach(async () => {
    await db.profiles.clear();
    await db.chapterProgress.clear();
    await db.wrongMonsters.clear();
    await db.knowledgeMastery.clear();
    await db.studySessions.clear();
    await db.syncOutbox.clear();
  });

  it('preserves max stars and max replay count when merging chapter progress', () => {
    const local: ChapterProgress = {
      id: 'student-001:math-s1-c1',
      profileId: 'student-001',
      subject: 'math',
      stageId: 'stage-1-middle',
      chapterId: 'math-s1-c1',
      bestStars: 3,
      completedCount: 2,
      lastScore: 100,
      lastIndependentRate: 1,
      lastPlayedAt: '2026-12-21T10:00:00.000Z',
      updatedAt: '2026-12-21T10:00:00.000Z',
    };
    const remote: ChapterProgress = {
      ...local,
      bestStars: 2,
      completedCount: 3,
      lastScore: 80,
      updatedAt: '2026-12-22T10:00:00.000Z',
    };

    const merged = mergeChapterProgress(local, remote);
    expect(merged.bestStars).toBe(3);
    expect(merged.completedCount).toBe(3);
    expect(merged.updatedAt).toBe('2026-12-22T10:00:00.000Z');
  });

  it('merges child profiles keeping union of unlocked badges and max crystals', () => {
    const local = {
      ...createDefaultProfile('student-001', '大宝'),
      energyCrystals: 80,
      unlockedBadges: ['badge-welcome-hero', 'badge-math-guardian'],
      updatedAt: '2026-12-22T09:00:00.000Z',
    };
    const remote = {
      ...createDefaultProfile('student-001', '大宝'),
      energyCrystals: 120,
      unlockedBadges: ['badge-welcome-hero', 'badge-star-artist'],
      updatedAt: '2026-12-22T08:00:00.000Z',
    };
    const merged = mergeChildProfile(local, remote);
    expect(merged.energyCrystals).toBe(120);
    expect(merged.unlockedBadges).toEqual(
      expect.arrayContaining(['badge-welcome-hero', 'badge-math-guardian', 'badge-star-artist']),
    );
  });

  it('picks latest updatedAt record in LWW merge', () => {
    const older = { id: '1', updatedAt: '2026-12-20T00:00:00.000Z', value: 'old' };
    const newer = { id: '1', updatedAt: '2026-12-22T00:00:00.000Z', value: 'new' };
    expect(mergeByUpdatedAt(older, newer).value).toBe('new');
    expect(mergeByUpdatedAt(newer, older).value).toBe('new');
  });

  it('isolates progress and wrong monsters across studentId profiles and queues sync outbox', async () => {
    await db.profiles.put(createDefaultProfile('student-001', '大宝'));
    await db.profiles.put(createDefaultProfile('student-002', '二宝'));

    await recordQuestionOutcome({
      profileId: 'student-001',
      subject: 'math',
      stageId: 'stage-1-middle',
      chapterId: 'math-s1-c1',
      knowledgePointId: 'math.count_1_5',
      questionKey: 'math-s1-c1:m1-q1',
      monsterType: 'chomp',
      promptSnapshot: '数一数有几颗晶石',
      studentAnswer: '2',
      correctAnswer: '3',
      errorType: 'counting_miss',
      isCorrect: false,
      isIndependent: false,
    });

    await recordChapterCompletion({
      profileId: 'student-001',
      subject: 'math',
      stageId: 'stage-1-middle',
      chapterId: 'math-s1-c1',
      totalQuestions: 4,
      correctQuestions: 3,
      independentQuestions: 3,
      durationSeconds: 120,
    });

    const p1Monsters = await db.wrongMonsters.where('profileId').equals('student-001').toArray();
    const p2Monsters = await db.wrongMonsters.where('profileId').equals('student-002').toArray();
    const outboxCount = await db.syncOutbox.count();

    expect(p1Monsters).toHaveLength(1);
    expect(p2Monsters).toHaveLength(0);
    expect(outboxCount).toBeGreaterThan(0);
  });
});
