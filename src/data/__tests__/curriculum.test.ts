import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { ALL_CHAPTERS } from '@/data/curriculum';
import { ART_CHAPTERS, GUIDED_DRAWING_TEMPLATES } from '@/data/curriculum/art';
import { CHINESE_CHAPTERS } from '@/data/curriculum/chinese';
import hanziStrokes from '@/data/hanziStrokes.json';
import { KNOWLEDGE_MAP } from '@/data/knowledgeGraph';
import { SUBJECTS } from '@/data/subjects';
import { ULTRAMAN_ENCYCLOPEDIA } from '@/data/ultramanEncyclopedia';

describe('curriculum data & local hanzi stroke integrity', () => {
  it('covers all 5 subjects with unique chapter IDs', () => {
    const ids = ALL_CHAPTERS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);

    for (const subj of SUBJECTS) {
      const subjectChapters = ALL_CHAPTERS.filter((c) => c.subject === subj.id);
      const playableStage1 = subjectChapters.filter(
        (c) => c.stageId === 'stage-1-middle' && !c.isPlaceholder,
      );
      expect(playableStage1.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('references valid knowledgePointIds across every chapter and question', () => {
    for (const chapter of ALL_CHAPTERS) {
      for (const kpId of chapter.knowledgePointIds) {
        expect(KNOWLEDGE_MAP[kpId], `Missing knowledgePointId: ${kpId}`).toBeDefined();
      }
      if (chapter.subject === 'math') {
        for (const q of chapter.questions) {
          expect(KNOWLEDGE_MAP[q.knowledgePointId]).toBeDefined();
          expect(q.options).toContain(q.answer);
        }
      }
      if (chapter.subject === 'chinese') {
        for (const item of chapter.items) {
          expect(KNOWLEDGE_MAP[item.knowledgePointId]).toBeDefined();
        }
      }
      if (chapter.subject === 'english') {
        for (const item of chapter.items) {
          expect(KNOWLEDGE_MAP[item.knowledgePointId]).toBeDefined();
        }
      }
      if (chapter.subject === 'reading') {
        for (const q of chapter.quiz) {
          expect(KNOWLEDGE_MAP[q.knowledgePointId]).toBeDefined();
        }
      }
    }
  });

  it('has local hanzi-writer-data JSON files and bundled strokes for every Chinese character in the curriculum', () => {
    const dataDir = path.join(process.cwd(), 'node_modules', 'hanzi-writer-data');
    const bundled = hanziStrokes as Record<string, unknown>;
    for (const chapter of CHINESE_CHAPTERS) {
      for (const item of chapter.items) {
        const filePath = path.join(dataDir, `${item.char}.json`);
        expect(fs.existsSync(filePath), `Missing local stroke data for ${item.char}`).toBe(true);
        expect(bundled[item.char], `Missing bundled hanziStrokes.json entry for ${item.char}`).toBeDefined();
      }
    }
  });

  it('has zero placeholder chapters and valid guided drawing template references', () => {
    const placeholders = ALL_CHAPTERS.filter((c) => c.isPlaceholder);
    expect(placeholders).toHaveLength(0);

    const templateIds = new Set(GUIDED_DRAWING_TEMPLATES.map((t) => t.id));
    for (const ch of ART_CHAPTERS) {
      if (ch.guidedTemplateIds) {
        for (const id of ch.guidedTemplateIds) {
          expect(templateIds.has(id), `Missing guided template ${id}`).toBe(true);
        }
      }
    }

    // V2.0 structured lessons integrity check
    const structuredChapters = ALL_CHAPTERS.filter((c) => c.lessons && c.lessons.length > 0);
    expect(structuredChapters.length).toBeGreaterThanOrEqual(3);
    for (const ch of structuredChapters) {
      for (const lesson of ch.lessons ?? []) {
        expect(lesson.teachCards.length).toBeGreaterThanOrEqual(1);
        expect(lesson.activities.length).toBeGreaterThanOrEqual(3);
        expect(lesson.activities.some((a) => a.phase === 'challenge')).toBe(true);
        for (const act of lesson.activities) {
          expect(KNOWLEDGE_MAP[act.knowledgePointId]).toBeDefined();
        }
      }
    }
  });

  it('has complete Ultraman & Kaiju encyclopedia entries with stories and quizzes', () => {
    const heroes = ULTRAMAN_ENCYCLOPEDIA.filter((e) => e.kind === 'ultraman');
    const kaiju = ULTRAMAN_ENCYCLOPEDIA.filter((e) => e.kind === 'kaiju');
    expect(heroes.length).toBeGreaterThanOrEqual(8);
    expect(kaiju.length).toBeGreaterThanOrEqual(6);

    for (const entry of ULTRAMAN_ENCYCLOPEDIA) {
      expect(entry.imageUrl.startsWith('https://')).toBe(true);
      expect(entry.funFacts.length).toBeGreaterThanOrEqual(3);
      expect(entry.storyParagraphs.length).toBeGreaterThanOrEqual(3);
      expect(entry.quiz.answerIndex).toBeGreaterThanOrEqual(0);
      expect(entry.quiz.answerIndex).toBeLessThan(entry.quiz.options.length);
    }
  });
});
