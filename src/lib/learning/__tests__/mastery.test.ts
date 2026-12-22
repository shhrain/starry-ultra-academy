import { describe, it, expect } from 'vitest';
import {
  applyMonsterAttempt,
  buildDailyRecommendation,
  computeNextReviewDate,
  summarizeLearningProfile,
  updateMasteryRecord,
} from '@/lib/learning/mastery';
import { KNOWLEDGE_MAP } from '@/data/knowledgeGraph';
import { ALL_CHAPTERS } from '@/data/curriculum';

describe('mastery and spaced repetition algorithms', () => {
  it('computes 1/3/7/14 day spaced repetition intervals accurately', () => {
    const base = new Date('2026-12-22T00:00:00.000Z');
    expect(computeNextReviewDate(0, base)).toBe('2026-12-23T00:00:00.000Z');
    expect(computeNextReviewDate(1, base)).toBe('2026-12-25T00:00:00.000Z');
    expect(computeNextReviewDate(2, base)).toBe('2026-12-29T00:00:00.000Z');
    expect(computeNextReviewDate(3, base)).toBe('2027-01-05T00:00:00.000Z');
    expect(computeNextReviewDate(99, base)).toBe('2027-01-05T00:00:00.000Z');
  });

  it('rewards independent correct answers more than hint-assisted answers', () => {
    const independent = updateMasteryRecord(undefined, {
      profileId: 'student-001',
      subject: 'math',
      stageId: 'stage-1-middle',
      knowledgePointId: 'math.count_1_5',
      isCorrect: true,
      isIndependent: true,
    });
    const assisted = updateMasteryRecord(undefined, {
      profileId: 'student-001',
      subject: 'math',
      stageId: 'stage-1-middle',
      knowledgePointId: 'math.count_1_5',
      isCorrect: true,
      isIndependent: false,
    });

    expect(independent.masteryScore).toBeGreaterThan(assisted.masteryScore);
    expect(independent.independentCount).toBe(1);
    expect(assisted.independentCount).toBe(0);
  });

  it('transitions a wrong monster from escaped to captured after 2 consecutive correct reviews', () => {
    const baseParams = {
      profileId: 'student-001',
      subject: 'math' as const,
      chapterId: 'math-s1-c3',
      knowledgePointId: 'math.decompose_5',
      questionKey: 'math-s1-c3:m3-q1',
      monsterType: 'chomp' as const,
      promptSnapshot: '4可以分成1和几？',
      studentAnswer: '2',
      correctAnswer: '3',
      errorType: 'calculation_slip' as const,
    };

    const escaped = applyMonsterAttempt(undefined, { ...baseParams, isCorrectReview: false });
    expect(escaped.status).toBe('escaped');
    expect(escaped.wrongCount).toBe(1);
    expect(escaped.consecutiveCorrect).toBe(0);

    const review1 = applyMonsterAttempt(escaped, { ...baseParams, isCorrectReview: true });
    expect(review1.status).toBe('escaped');
    expect(review1.consecutiveCorrect).toBe(1);

    const review2 = applyMonsterAttempt(review1, { ...baseParams, isCorrectReview: true });
    expect(review2.status).toBe('captured');
    expect(review2.consecutiveCorrect).toBe(2);
  });

  it('summarizes strengths, weakPoints, and errorPatterns for parent dashboard', () => {
    const masteries = [
      {
        id: 'student-001:math.count_1_5',
        profileId: 'student-001',
        subject: 'math' as const,
        stageId: 'stage-1-middle' as const,
        knowledgePointId: 'math.count_1_5',
        masteryScore: 90,
        attempts: 4,
        correctCount: 4,
        independentCount: 3,
        lastPracticedAt: '2026-12-22T00:00:00.000Z',
        nextReviewAt: '2026-12-29T00:00:00.000Z',
        updatedAt: '2026-12-22T00:00:00.000Z',
      },
      {
        id: 'student-001:math.decompose_5',
        profileId: 'student-001',
        subject: 'math' as const,
        stageId: 'stage-1-middle' as const,
        knowledgePointId: 'math.decompose_5',
        masteryScore: 35,
        attempts: 3,
        correctCount: 1,
        independentCount: 0,
        lastPracticedAt: '2026-12-22T00:00:00.000Z',
        nextReviewAt: '2026-12-23T00:00:00.000Z',
        updatedAt: '2026-12-22T00:00:00.000Z',
      },
    ];

    const monster = applyMonsterAttempt(undefined, {
      profileId: 'student-001',
      subject: 'math',
      chapterId: 'math-s1-c3',
      knowledgePointId: 'math.decompose_5',
      questionKey: 'm3-q2',
      monsterType: 'chomp',
      promptSnapshot: '5可以分成2和几？',
      studentAnswer: '4',
      correctAnswer: '3',
      errorType: 'calculation_slip',
      isCorrectReview: false,
    });

    const summary = summarizeLearningProfile(masteries, [monster], KNOWLEDGE_MAP);
    expect(summary.strengths).toContain('1–5 手口一致点数');
    expect(summary.weakPoints).toContain('5 以内数的分解与组合');
    expect(summary.errorPatterns[0]).toContain('分解或计算小粗心');
  });

  it('builds a daily recommendation respecting stage2 lock', () => {
    const rec = buildDailyRecommendation(ALL_CHAPTERS, [], [], false);
    expect(rec.coreChapter).not.toBeNull();
    expect(rec.coreChapter?.stageId).toBe('stage-1-middle');
    expect(rec.funChapter).not.toBeNull();
    expect(rec.funChapter?.stageId).toBe('stage-1-middle');
  });
});
