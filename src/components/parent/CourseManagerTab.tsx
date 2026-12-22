'use client';

import React, { useState } from 'react';
import { Lock, Unlock, PauseCircle, PlayCircle, Layers } from 'lucide-react';
import type { StageId, SubjectId } from '@/types/curriculum';
import type { ChildProfile } from '@/types/learning';
import { SUBJECTS } from '@/data/subjects';
import { LEARNING_STAGES } from '@/data/stages';
import { getModuleGroupsForSubject, hasStructuredLessons } from '@/lib/engine/curriculumEngine';

interface CourseManagerTabProps {
  profile: ChildProfile;
  onUpdateProfile: (patch: Partial<ChildProfile>) => Promise<void>;
}

export function CourseManagerTab({ profile, onUpdateProfile }: CourseManagerTabProps) {
  const [selectedSubject, setSelectedSubject] = useState<SubjectId>('math');
  const [selectedStage, setSelectedStage] = useState<StageId>('stage-1-middle');

  const pausedChapters = new Set(profile.pausedChapterIds ?? []);
  const pausedSubjects = new Set(profile.pausedSubjectIds ?? []);

  const toggleChapterPause = async (chapterId: string) => {
    const next = new Set(pausedChapters);
    if (next.has(chapterId)) next.delete(chapterId);
    else next.add(chapterId);
    await onUpdateProfile({ pausedChapterIds: Array.from(next) });
  };

  const toggleSubjectPause = async (subjId: SubjectId) => {
    const next = new Set(pausedSubjects);
    if (next.has(subjId)) next.delete(subjId);
    else next.add(subjId);
    await onUpdateProfile({ pausedSubjectIds: Array.from(next) });
  };

  const moduleGroups = getModuleGroupsForSubject(selectedSubject, selectedStage, profile, true);

  return (
    <div className="flex flex-col gap-5" data-testid="parent-courses-tab">
      {/* Stage Master Switches */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="cosmic-card flex items-center justify-between gap-4 rounded-3xl p-5">
          <div>
            <h3 className="text-base font-black text-white">🚀 阶段二：大班进阶（5.5~6.5岁）</h3>
            <p className="mt-1 text-xs text-slate-300">
              包含 20 以内凑十/破十法、高频识字、CVC 自然拼读与故事排序。
            </p>
          </div>
          <button
            type="button"
            data-testid="toggle-stage2-btn"
            onClick={() => void onUpdateProfile({ stage2Unlocked: !profile.stage2Unlocked })}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-black ${
              profile.stage2Unlocked
                ? 'bg-emerald-400 text-slate-950'
                : 'bg-slate-700 text-slate-200'
            }`}
          >
            {profile.stage2Unlocked ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
            {profile.stage2Unlocked ? '已开启' : '点击开启'}
          </button>
        </div>

        <div className="cosmic-card flex items-center justify-between gap-4 rounded-3xl p-5">
          <div>
            <h3 className="text-base font-black text-white">🎓 阶段三：入学适应（6~7岁预留）</h3>
            <p className="mt-1 text-xs text-slate-300">
              面向小学适应阶段，当前已预留六层架构接口，中班阶段建议保持关闭。
            </p>
          </div>
          <button
            type="button"
            onClick={() => void onUpdateProfile({ stage3Unlocked: !profile.stage3Unlocked })}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-black ${
              profile.stage3Unlocked
                ? 'bg-emerald-400 text-slate-950'
                : 'bg-slate-700 text-slate-200'
            }`}
          >
            {profile.stage3Unlocked ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
            {profile.stage3Unlocked ? '已开启' : '暂未开启'}
          </button>
        </div>
      </div>

      {/* Subject & Chapter Pause/Resume Control */}
      <div className="cosmic-card rounded-3xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-black text-white">📚 按学科与模块精细控制章节（开启 / 暂停）</h3>
            <p className="mt-0.5 text-xs text-slate-300">
              暂停的学科或章节会从儿童首页与今日任务中温柔隐藏，绝不影响历史学习记录。
            </p>
          </div>

          <button
            type="button"
            onClick={() => void toggleSubjectPause(selectedSubject)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black ${
              pausedSubjects.has(selectedSubject)
                ? 'bg-amber-400 text-slate-950'
                : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
            }`}
          >
            {pausedSubjects.has(selectedSubject) ? (
              <>
                <PlayCircle className="h-4 w-4" />
                恢复显示该学科星球
              </>
            ) : (
              <>
                <PauseCircle className="h-4 w-4" />
                暂时隐藏该学科星球
              </>
            )}
          </button>
        </div>

        {/* Filters */}
        <div className="mt-4 flex flex-wrap gap-2">
          {SUBJECTS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSelectedSubject(s.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-black ${
                selectedSubject === s.id
                  ? 'bg-sky-400 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {s.emoji} {s.name}
              {pausedSubjects.has(s.id) ? ' (已暂停)' : ''}
            </button>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {LEARNING_STAGES.slice(0, 2).map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setSelectedStage(st.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                selectedStage === st.id
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-900 text-slate-300'
              }`}
            >
              {st.shortTitle}
            </button>
          ))}
        </div>

        {/* Module -> Chapter List */}
        <div className="mt-4 flex flex-col gap-4">
          {moduleGroups.map((group) => (
            <div key={group.module.id} className="rounded-2xl border border-slate-700/80 bg-slate-900/65 p-4">
              <div className="mb-3 flex items-center gap-2 text-sm font-black text-amber-200">
                <Layers className="h-4 w-4 text-sky-400" />
                <span>{group.module.emoji} {group.module.title}</span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {group.chapters.map((ch) => {
                  const paused = pausedChapters.has(ch.id);
                  return (
                    <div
                      key={ch.id}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${
                        paused
                          ? 'border-slate-800 bg-slate-950/60 opacity-65'
                          : 'border-slate-700 bg-slate-900'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-sm font-black text-white">
                          <span>{ch.emoji}</span>
                          <span className="truncate">{ch.title}</span>
                          {hasStructuredLessons(ch) && (
                            <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-300">
                              6步标准课
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 truncate text-xs text-slate-400">{ch.subtitle}</div>
                      </div>
                      <button
                        type="button"
                        data-testid={`toggle-pause-${ch.id}`}
                        onClick={() => void toggleChapterPause(ch.id)}
                        className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-black ${
                          paused
                            ? 'bg-emerald-500/25 text-emerald-200 hover:bg-emerald-500/40'
                            : 'bg-slate-800 text-slate-300 hover:bg-rose-500/25 hover:text-rose-200'
                        }`}
                      >
                        {paused ? '恢复开启' : '暂停'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
