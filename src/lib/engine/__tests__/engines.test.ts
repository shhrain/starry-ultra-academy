import { describe, expect, it } from 'vitest';
import {
  computeV2NextReviewAt,
  deriveMasteryStatus,
  detectSuspectedMisTap,
  updateKnowledgeMasteryV2,
} from '../masteryEngine';
import { buildParentCustomPlan, generateAutoDailyPlan } from '../planEngine';
import { buildWeeklyGrowthReport } from '../reportEngine';
import { buildConcreteRemediationActivity } from '../learningEngine';
import { ALL_CHAPTERS } from '@/data/curriculum';
import { createDefaultProfile } from '@/lib/db/dexie';
import type { AnswerRecord, KnowledgeMastery, StudySessionLog } from '@/types/learning';

describe('V2.0 Unified Learning Engines', () => {
  it('transitions cleanly across all 5 mastery states and protects against mis-taps', () => {
    const t0 = new Date('2026-12-01T10:00:00Z');
    expect(deriveMasteryStatus(undefined, t0)).toBe('not_started');

    // Fast accidental mis-tap (<1200ms on first try) should be detected and NOT reduce mastery score
    expect(detectSuspectedMisTap({ isCorrect: false, durationMs: 650, attemptIndex: 1 })).toBe(true);
    expect(detectSuspectedMisTap({ isCorrect: false, durationMs: 3200, attemptIndex: 1 })).toBe(false);

    let m = updateKnowledgeMasteryV2(undefined, {
      profileId: 'student-001',
      subject: 'math',
      stageId: 'stage-1-middle',
      knowledgePointId: 'math.count_1_5',
      isCorrect: true,
      isIndependent: false,
      hintCount: 1,
      activityType: 'guided_counting',
      now: t0,
    });
    expect(m.status).toBe('learning');

    // Mis-tap leaves score intact
    const scoreBeforeMisTap = m.masteryScore;
    m = updateKnowledgeMasteryV2(m, {
      profileId: 'student-001',
      subject: 'math',
      stageId: 'stage-1-middle',
      knowledgePointId: 'math.count_1_5',
      isCorrect: false,
      isIndependent: false,
      suspectedMisTap: true,
      now: t0,
    });
    expect(m.masteryScore).toBe(scoreBeforeMisTap);

    // Independent correct across multiple activity types advances to developing -> mastered
    m = updateKnowledgeMasteryV2(m, {
      profileId: 'student-001',
      subject: 'math',
      stageId: 'stage-1-middle',
      knowledgePointId: 'math.count_1_5',
      isCorrect: true,
      isIndependent: true,
      hintCount: 0,
      activityType: 'single_choice',
      now: t0,
    });
    expect(m.status).toBe('developing');

    m = updateKnowledgeMasteryV2(m, {
      profileId: 'student-001',
      subject: 'math',
      stageId: 'stage-1-middle',
      knowledgePointId: 'math.count_1_5',
      isCorrect: true,
      isIndependent: true,
      hintCount: 0,
      activityType: 'drag_decompose',
      now: t0,
    });
    expect(m.status).toBe('mastered');
    expect(m.masteryScore).toBeGreaterThanOrEqual(80);

    // 8 days later, nextReviewAt is in the past -> transitions to 'review'
    const tLater = new Date(t0.getTime() + 8 * 24 * 60 * 60 * 1000);
    expect(deriveMasteryStatus(m, tLater)).toBe('review');
  });

  it('schedules spaced review intervals according to PRD rules (today / +1d / +3d / +7d / +21d)', () => {
    const base = new Date('2026-12-01T08:00:00Z');
    const diffHours = (iso: string) =>
      Math.round((new Date(iso).getTime() - base.getTime()) / (60 * 60 * 1000));

    expect(
      diffHours(
        computeV2NextReviewAt({
          attempts: 1,
          isCorrect: true,
          usedHints: false,
          consecutiveIndependent: 1,
          masteryScore: 40,
          now: base,
        }),
      ),
    ).toBe(4); // same-day consolidation

    expect(
      diffHours(
        computeV2NextReviewAt({
          attempts: 2,
          isCorrect: true,
          usedHints: true,
          consecutiveIndependent: 0,
          masteryScore: 50,
          now: base,
        }),
      ),
    ).toBe(24); // +1 day

    expect(
      diffHours(
        computeV2NextReviewAt({
          attempts: 3,
          isCorrect: true,
          usedHints: false,
          consecutiveIndependent: 2,
          masteryScore: 75,
          now: base,
        }),
      ),
    ).toBe(72); // +3 days

    expect(
      diffHours(
        computeV2NextReviewAt({
          attempts: 5,
          isCorrect: true,
          usedHints: false,
          consecutiveIndependent: 3,
          masteryScore: 85,
          now: base,
        }),
      ),
    ).toBe(168); // +7 days

    expect(
      diffHours(
        computeV2NextReviewAt({
          attempts: 8,
          isCorrect: true,
          usedHints: false,
          consecutiveIndependent: 5,
          masteryScore: 95,
          now: base,
        }),
      ),
    ).toBe(21 * 24); // +21 days
  });

  it('generates max-3 daily plan honoring paused chapters and parent customization', () => {
    const profile = createDefaultProfile('student-001', '小宇');
    profile.pausedChapterIds = ['math-s1-c1'];

    const weakMastery: KnowledgeMastery = {
      id: 'student-001:math.decompose_5',
      profileId: 'student-001',
      subject: 'math',
      stageId: 'stage-1-middle',
      knowledgePointId: 'math.decompose_5',
      masteryScore: 35,
      status: 'learning',
      attempts: 3,
      correctCount: 1,
      independentCount: 0,
      lastPracticedAt: '2026-12-20T10:00:00Z',
      nextReviewAt: '2026-12-21T10:00:00Z',
      updatedAt: '2026-12-20T10:00:00Z',
    };

    const plan = generateAutoDailyPlan({
      profile,
      progresses: [],
      masteries: [weakMastery],
      monsters: [],
      now: new Date('2026-12-22T10:00:00Z'),
    });

    expect(plan.tasks.length).toBe(3);
    expect(plan.tasks[0].chapterId).toBe('math-s1-c3'); // weak KP prioritized first
    expect(plan.tasks[0].reasonTag).toBe('review');
    expect(plan.tasks.some((t) => t.chapterId === 'math-s1-c1')).toBe(false); // paused chapter excluded

    const custom = buildParentCustomPlan({
      profileId: 'student-001',
      chapterIds: ['math-s1-c3', 'cn-s1-c1'],
      allChapters: ALL_CHAPTERS,
    });
    expect(custom.isCustom).toBe(true);
    expect(custom.tasks.map((t) => t.chapterId)).toEqual(['math-s1-c3', 'cn-s1-c1']);
  });

  it('generates factual weekly growth reports and excludes mis-taps from independent rate', () => {
    const now = new Date('2026-12-22T12:00:00Z');
    const sessions: StudySessionLog[] = [
      {
        id: 's1',
        profileId: 'student-001',
        subject: 'math',
        chapterId: 'math-s1-c1',
        durationSeconds: 300,
        totalQuestions: 4,
        correctQuestions: 4,
        independentQuestions: 4,
        starsEarned: 3,
        crystalsEarned: 35,
        createdAt: '2026-12-21T12:00:00Z',
      },
    ];
    const answers: AnswerRecord[] = [
      {
        id: 'a1',
        profileId: 'student-001',
        subject: 'math',
        stageId: 'stage-1-middle',
        chapterId: 'math-s1-c1',
        activityId: 'act1',
        activityType: 'guided_counting',
        knowledgePointId: 'math.count_1_5',
        phase: 'challenge',
        promptSnapshot: '数一数',
        studentAnswer: '3',
        correctAnswer: '3',
        isCorrect: true,
        isIndependent: true,
        attemptIndex: 1,
        durationMs: 2800,
        hintCount: 0,
        replayAudioCount: 0,
        suspectedMisTap: false,
        createdAt: '2026-12-21T12:00:00Z',
      },
      {
        id: 'a2',
        profileId: 'student-001',
        subject: 'math',
        stageId: 'stage-1-middle',
        chapterId: 'math-s1-c1',
        activityId: 'act2',
        activityType: 'guided_counting',
        knowledgePointId: 'math.count_1_5',
        phase: 'practice',
        promptSnapshot: '数一数',
        studentAnswer: '2',
        correctAnswer: '4',
        isCorrect: false,
        isIndependent: false,
        attemptIndex: 1,
        durationMs: 500,
        hintCount: 0,
        replayAudioCount: 0,
        suspectedMisTap: true,
        errorType: 'mis_tap',
        createdAt: '2026-12-21T12:01:00Z',
      },
    ];

    const report = buildWeeklyGrowthReport({
      sessions,
      answerRecords: answers,
      masteries: [],
      progresses: [],
      artworks: [],
      monsters: [],
      now,
    });

    expect(report.sessionCount).toBe(1);
    expect(report.totalMinutes).toBe(5);
    expect(report.misTapIgnoredCount).toBe(1);
    expect(report.independentRate).toBe(100);
    expect(report.favoriteSubjectName).toBe('数字与运算');
  });

  it('builds a fresh concrete remediation variant rather than repeating the exact same question', () => {
    const remedy = buildConcreteRemediationActivity(
      {
        id: 'act-dec-1',
        kind: 'drag_decompose',
        phase: 'practice',
        difficulty: 1,
        knowledgePointId: 'math.decompose_5',
        prompt: '5 分成 2 和几？',
        hint: '试试看',
        total: 5,
        knownPart: 2,
        itemEmoji: '💎',
        options: [2, 3, 4],
        answer: 3,
      },
      '1',
    );
    expect(remedy).not.toBeNull();
    expect(remedy?.kind).toBe('drag_decompose');
    if (remedy && remedy.kind === 'drag_decompose') {
      expect(remedy.knownPart).not.toBe(2);
      expect(remedy.knownPart + remedy.answer).toBe(5);
    }
  });
});
