import type { AnyChapter, CourseModule, StageId, SubjectId } from '@/types/curriculum';
import type { ChildProfile } from '@/types/learning';
import { ALL_CHAPTERS, getChaptersBySubject } from '@/data/curriculum';
import { COURSE_MODULES, resolveModuleIdForChapter } from '@/data/modules';

export function isStageUnlockedForProfile(stageId: StageId, profile: ChildProfile): boolean {
  if (stageId === 'stage-1-middle') return true;
  if (stageId === 'stage-2-prep') return Boolean(profile.stage2Unlocked);
  if (stageId === 'stage-3-school') return Boolean(profile.stage3Unlocked);
  return false;
}

export function isChapterPaused(chapterId: string, subject: SubjectId, profile: ChildProfile): boolean {
  if (profile.pausedSubjectIds?.includes(subject)) return true;
  if (profile.pausedChapterIds?.includes(chapterId)) return true;
  return false;
}

export function getActivePlayableChapters(profile: ChildProfile): AnyChapter[] {
  return ALL_CHAPTERS.filter(
    (ch) =>
      !ch.isPlaceholder &&
      isStageUnlockedForProfile(ch.stageId, profile) &&
      !isChapterPaused(ch.id, ch.subject, profile),
  );
}

export interface ModuleChapterGroup {
  module: CourseModule;
  chapters: AnyChapter[];
}

/**
 * Group chapters under their V2.0 CourseModule for a subject & stage.
 */
export function getModuleGroupsForSubject(
  subject: SubjectId,
  stageId: StageId,
  profile?: ChildProfile,
  includePaused = false,
): ModuleChapterGroup[] {
  const stageChapters = getChaptersBySubject(subject).filter((c) => {
    if (c.stageId !== stageId) return false;
    if (!includePaused && profile && isChapterPaused(c.id, c.subject, profile)) return false;
    return true;
  });

  const stageModules = COURSE_MODULES.filter(
    (m) => m.subject === subject && m.stageId === stageId,
  ).sort((a, b) => a.order - b.order);

  const groups: ModuleChapterGroup[] = [];
  for (const mod of stageModules) {
    const matched = stageChapters.filter((ch) => {
      const modId = ch.moduleId ?? resolveModuleIdForChapter(ch.subject, ch.id, ch.stageId);
      return modId === mod.id;
    });
    if (matched.length > 0) {
      groups.push({ module: mod, chapters: matched });
    }
  }

  // Fallback for any unmapped chapters so nothing ever disappears
  const mappedIds = new Set(groups.flatMap((g) => g.chapters.map((c) => c.id)));
  const leftovers = stageChapters.filter((c) => !mappedIds.has(c.id));
  if (leftovers.length > 0) {
    groups.push({
      module: {
        id: `mod-${subject}-other`,
        subject,
        stageId,
        order: 99,
        title: '探索拓展模块',
        description: '更多趣味启蒙练习',
        emoji: '✨',
      },
      chapters: leftovers,
    });
  }

  return groups;
}

export function hasStructuredLessons(chapter: AnyChapter): boolean {
  return Boolean(chapter.lessons && chapter.lessons.length > 0);
}
