import type { AnyChapter, SubjectId } from '@/types/curriculum';
import { MATH_CHAPTERS } from './math';
import { CHINESE_CHAPTERS } from './chinese';
import { ENGLISH_CHAPTERS } from './english';
import { ART_CHAPTERS } from './art';
import { READING_CHAPTERS } from './reading';

export const ALL_CHAPTERS: AnyChapter[] = [
  ...MATH_CHAPTERS,
  ...CHINESE_CHAPTERS,
  ...ENGLISH_CHAPTERS,
  ...ART_CHAPTERS,
  ...READING_CHAPTERS,
];

export function getChaptersBySubject(subject: SubjectId): AnyChapter[] {
  return ALL_CHAPTERS.filter((c) => c.subject === subject).sort((a, b) => a.order - b.order);
}

export function getChapterById(chapterId: string): AnyChapter | undefined {
  return ALL_CHAPTERS.find((c) => c.id === chapterId);
}
