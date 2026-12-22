import { describe, it, expect } from 'vitest';
import {
  exportBackupJson,
  exportMistakesCsv,
  parseBackupJson,
  sanitizeCsvCell,
} from '@/lib/backup/exporter';
import { createDefaultProfile } from '@/lib/db/dexie';
import type { WrongMonsterRecord } from '@/types/learning';

describe('safe CSV export & JSON backup round-trip', () => {
  it('neutralizes spreadsheet formula injection prefixes in CSV cells', () => {
    expect(sanitizeCsvCell('=CMD("calc")')).toBe(`"'=CMD(""calc"")"`);
    expect(sanitizeCsvCell('+1+2')).toBe(`"'+1+2"`);
    expect(sanitizeCsvCell('-5')).toBe(`"'-5"`);
    expect(sanitizeCsvCell('@SUM(A1:A2)')).toBe(`"'@SUM(A1:A2)"`);
    expect(sanitizeCsvCell('正常中文题目')).toBe('正常中文题目');
  });

  it('exports mistakes CSV with UTF-8 BOM and sanitized fields', () => {
    const monster: WrongMonsterRecord = {
      id: 'student-001:q1',
      profileId: 'student-001',
      subject: 'math',
      chapterId: 'math-s1-c4',
      knowledgePointId: 'math.add_sub_5',
      questionKey: 'q1',
      monsterType: 'chomp',
      monsterName: '算术吞吞兽',
      promptSnapshot: '=2+1等于几？',
      studentAnswer: '+4',
      correctAnswer: '3',
      errorType: 'calculation_slip',
      source: 'in_app',
      payload: {},
      wrongCount: 1,
      consecutiveCorrect: 0,
      status: 'escaped',
      nextReviewAt: '2026-12-23T00:00:00.000Z',
      updatedAt: '2026-12-22T00:00:00.000Z',
    };

    const csv = exportMistakesCsv([monster]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain(`"'=2+1等于几？"`);
    expect(csv).toContain(`"'+4"`);
  });

  it('strips secret-like fields during JSON backup export and validates restore payload', () => {
    const profileWithAccidentalSecret = {
      ...createDefaultProfile('student-001', '小星辉'),
      apiKey: 'sk-should-never-be-exported',
    } as unknown as ReturnType<typeof createDefaultProfile>;

    const json = exportBackupJson({
      profiles: [profileWithAccidentalSecret],
      chapterProgress: [],
      wrongMonsters: [],
      knowledgeMastery: [],
      studySessions: [],
      artworks: [],
      customChapters: [],
    });

    expect(json).not.toContain('sk-should-never-be-exported');
    expect(json).not.toContain('apiKey');

    const restored = parseBackupJson(json);
    expect(restored.schemaVersion).toBe(1);
    expect(restored.profiles[0].nickname).toBe('小星辉');
  });

  it('rejects malformed backup JSON cleanly', () => {
    expect(() => parseBackupJson('{"app":"other","schemaVersion":99}')).toThrow();
  });
});
