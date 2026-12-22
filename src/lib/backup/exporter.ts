import type { BackupBundle, StudySessionLog, WrongMonsterRecord } from '@/types/learning';
import { ERROR_TYPE_LABELS } from '@/lib/learning/mastery';

const FORMULA_PREFIX = /^[=+\-@\t\r]/;
const FORBIDDEN_SECRET_KEYS = [
  'apiKey',
  'api_key',
  'secret',
  'password',
  'token',
  'DASHSCOPE_API_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
];

/**
 * Escapes CSV fields per RFC-4180 and neutralizes spreadsheet formula injection.
 */
export function sanitizeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = FORMULA_PREFIX.test(raw) ? `'${raw}` : raw;
  const escaped = safe.replace(/"/g, '""');
  if (/[",\r\n]/.test(escaped) || safe !== raw) {
    return `"${escaped}"`;
  }
  return escaped;
}

export function buildCsv(headers: string[], rows: unknown[][]): string {
  const lines = [headers.map(sanitizeCsvCell).join(',')];
  for (const row of rows) {
    lines.push(row.map(sanitizeCsvCell).join(','));
  }
  // UTF-8 BOM ensures Microsoft Excel on Windows opens Chinese text without mojibake
  return `\uFEFF${lines.join('\r\n')}`;
}

export function exportMistakesCsv(monsters: WrongMonsterRecord[]): string {
  const headers = [
    'mistake_id',
    'student_id',
    'subject',
    'chapter_id',
    'knowledge_point_id',
    'monster_name',
    'prompt',
    'student_answer',
    'correct_answer',
    'error_type',
    'source',
    'wrong_count',
    'status',
    'next_review_date',
    'updated_at',
  ];

  const rows = monsters.map((m) => [
    m.id,
    m.profileId,
    m.subject,
    m.chapterId,
    m.knowledgePointId,
    m.monsterName,
    m.promptSnapshot,
    m.studentAnswer,
    m.correctAnswer,
    ERROR_TYPE_LABELS[m.errorType] ?? m.errorType,
    m.source,
    m.wrongCount,
    m.status,
    m.nextReviewAt,
    m.updatedAt,
  ]);

  return buildCsv(headers, rows);
}

export function exportSessionsCsv(sessions: StudySessionLog[]): string {
  const headers = [
    'session_id',
    'student_id',
    'date',
    'subject',
    'chapter_id',
    'duration_seconds',
    'total_questions',
    'correct_questions',
    'independent_questions',
    'stars_earned',
    'crystals_earned',
  ];

  const rows = sessions.map((s) => [
    s.id,
    s.profileId,
    s.createdAt,
    s.subject,
    s.chapterId,
    s.durationSeconds,
    s.totalQuestions,
    s.correctQuestions,
    s.independentQuestions,
    s.starsEarned,
    s.crystalsEarned,
  ]);

  return buildCsv(headers, rows);
}

function stripSecretsDeep<T>(input: T): T {
  if (Array.isArray(input)) {
    return input.map((item) => stripSecretsDeep(item)) as unknown as T;
  }
  if (input && typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      const lower = k.toLowerCase();
      if (FORBIDDEN_SECRET_KEYS.some((f) => lower.includes(f.toLowerCase()))) {
        continue;
      }
      out[k] = stripSecretsDeep(v);
    }
    return out as T;
  }
  return input;
}

export function exportBackupJson(bundle: Omit<BackupBundle, 'schemaVersion' | 'app' | 'exportedAt'>): string {
  const payload: BackupBundle = stripSecretsDeep({
    schemaVersion: 1,
    app: 'stories-of-the-starry-sky',
    exportedAt: new Date().toISOString(),
    profiles: bundle.profiles,
    chapterProgress: bundle.chapterProgress,
    wrongMonsters: bundle.wrongMonsters,
    knowledgeMastery: bundle.knowledgeMastery,
    studySessions: bundle.studySessions,
    artworks: bundle.artworks,
    customChapters: bundle.customChapters,
    answerRecords: bundle.answerRecords ?? [],
    dailyPlans: bundle.dailyPlans ?? [],
  });

  return JSON.stringify(payload, null, 2);
}

export function parseBackupJson(rawJson: string): BackupBundle {
  const parsed = JSON.parse(rawJson) as Partial<BackupBundle>;
  if (parsed.app !== 'stories-of-the-starry-sky' || parsed.schemaVersion !== 1) {
    throw new Error('备份文件格式不匹配，请选择星海光之学院导出的 JSON 备份文件。');
  }
  if (!Array.isArray(parsed.profiles) || parsed.profiles.length === 0) {
    throw new Error('备份文件缺少有效的学习档案数据。');
  }

  return stripSecretsDeep({
    schemaVersion: 1,
    app: 'stories-of-the-starry-sky',
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
    profiles: parsed.profiles,
    chapterProgress: Array.isArray(parsed.chapterProgress) ? parsed.chapterProgress : [],
    wrongMonsters: Array.isArray(parsed.wrongMonsters) ? parsed.wrongMonsters : [],
    knowledgeMastery: Array.isArray(parsed.knowledgeMastery) ? parsed.knowledgeMastery : [],
    studySessions: Array.isArray(parsed.studySessions) ? parsed.studySessions : [],
    artworks: Array.isArray(parsed.artworks) ? parsed.artworks : [],
    customChapters: Array.isArray(parsed.customChapters) ? parsed.customChapters : [],
    answerRecords: Array.isArray(parsed.answerRecords) ? parsed.answerRecords : [],
    dailyPlans: Array.isArray(parsed.dailyPlans) ? parsed.dailyPlans : [],
  });
}

export function triggerBrowserDownload(filename: string, content: string, mimeType: string): void {
  if (typeof window === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
