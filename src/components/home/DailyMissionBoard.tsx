'use client';

import React from 'react';
import Link from 'next/link';
import { Rocket, CheckCircle2, Clock, Sparkles, PlayCircle } from 'lucide-react';
import type { DailyPlanRecord, DailyPlanTask } from '@/types/learning';
import { SUBJECT_MAP } from '@/data/subjects';
import { sfx } from '@/lib/audio/sfx';

const REASON_LABELS: Record<DailyPlanTask['reasonTag'], { text: string; cls: string }> = {
  review: { text: '巩固复习', cls: 'bg-purple-500/25 text-purple-200 border-purple-400/40' },
  continue: { text: '继续上次', cls: 'bg-sky-500/25 text-sky-200 border-sky-400/40' },
  new: { text: '今日新探索', cls: 'bg-amber-400/20 text-amber-200 border-amber-300/40' },
  fun: { text: '趣味拓展', cls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40' },
  parent_custom: { text: '家长定制', cls: 'bg-rose-500/20 text-rose-200 border-rose-400/40' },
};

const STATUS_LABELS: Record<DailyPlanTask['status'], { text: string; cls: string }> = {
  pending: { text: '未开始', cls: 'bg-slate-800 text-slate-300' },
  in_progress: { text: '进行中', cls: 'bg-sky-500/25 text-sky-200' },
  completed: { text: '已完成', cls: 'bg-emerald-500/25 text-emerald-200' },
};

interface DailyMissionBoardProps {
  plan: DailyPlanRecord | null;
  dueMonsterCount: number;
}

export function DailyMissionBoard({ plan, dueMonsterCount }: DailyMissionBoardProps) {
  const tasks = plan?.tasks ?? [];
  const completedCount = tasks.filter((t) => t.status === 'completed').length;
  const nextTask = tasks.find((t) => t.status !== 'completed') ?? tasks[0] ?? null;
  const allDone = tasks.length > 0 && completedCount === tasks.length;
  const totalMinutes = tasks.reduce((sum, t) => sum + t.estimatedMinutes, 0);

  return (
    <section
      aria-label="今日光之任务"
      data-testid="daily-mission-board"
      className="cosmic-card mb-5 rounded-3xl p-4 sm:mb-6 sm:rounded-[2rem] sm:p-6"
    >
      {/* Header + Single Prominent Primary CTA */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-black text-white sm:text-2xl">✨ 今日光之任务</h2>
            <span className="rounded-full bg-amber-400/20 px-3 py-0.5 text-xs font-black text-amber-200">
              {completedCount} / {tasks.length} 个任务 · 约 {totalMinutes || 15} 分钟
            </span>
            {plan?.isCustom && (
              <span className="rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-bold text-rose-200">
                爸爸妈妈专属安排
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-sky-200/90 sm:text-sm">
            {allDone
              ? '太厉害啦！今天的光之任务全部完成，可以自由选星球画画或听故事咯！'
              : dueMonsterCount > 0
                ? `今天轻松完成这几个小任务（另外有 ${dueMonsterCount} 只怪兽等你有空来收服）！`
                : '每天 10~15 分钟轻松探索，不赶进度，按自己的节奏快乐成长！'}
          </p>
        </div>

        {/* Single Clear Hero CTA */}
        {nextTask && (
          <Link
            href={`/learn/${nextTask.subject}/${nextTask.chapterId}`}
            data-testid="home-start-today-training"
            onClick={() => sfx.playStarCollect()}
            className="kid-btn inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-300 via-yellow-400 to-sky-400 px-6 py-3.5 text-base font-black text-slate-950 shadow-[0_0_28px_rgba(250,204,21,0.45)] sm:px-7 sm:text-lg"
          >
            {allDone ? (
              <>
                <Sparkles className="h-5 w-5" />
                再玩一次今日任务
              </>
            ) : nextTask.status === 'in_progress' ? (
              <>
                <PlayCircle className="h-5 w-5" />
                继续今日训练
              </>
            ) : (
              <>
                <Rocket className="h-5 w-5" />
                开始今日训练
              </>
            )}
          </Link>
        )}
      </div>

      {/* 2~3 Visual Mission Cards */}
      {tasks.length > 0 && (
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {tasks.map((task, idx) => {
            const subj = SUBJECT_MAP[task.subject];
            const reasonMeta = REASON_LABELS[task.reasonTag];
            const statusMeta = STATUS_LABELS[task.status];
            const isHighlighted = nextTask?.id === task.id && !allDone;

            return (
              <Link
                key={task.id}
                href={`/learn/${task.subject}/${task.chapterId}`}
                data-testid={`daily-task-card-${idx}`}
                onClick={() => sfx.playTap()}
                className={`group flex flex-col justify-between rounded-2xl border p-4 transition-all ${
                  task.status === 'completed'
                    ? 'border-emerald-400/35 bg-emerald-950/25'
                    : isHighlighted
                      ? 'border-amber-300/75 bg-slate-900/90 shadow-[0_0_22px_rgba(250,204,21,0.2)] hover:border-amber-200'
                      : 'border-slate-700/80 bg-slate-900/70 hover:border-sky-400/60'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-black text-sky-300">
                      <span>{subj?.emoji}</span>
                      <span>{subj?.planetName}</span>
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-black ${statusMeta.cls}`}
                    >
                      {task.status === 'completed' && <CheckCircle2 className="h-3 w-3" />}
                      {statusMeta.text}
                    </span>
                  </div>

                  <div className="mt-2.5 flex items-center gap-2.5">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-800/90 text-2xl">
                      {task.emoji}
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-black text-white group-hover:text-amber-200">
                        {task.title}
                      </h3>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] font-bold text-slate-400">
                        <span className="inline-flex items-center gap-0.5">
                          <Clock className="h-3 w-3" />
                          预计 {task.estimatedMinutes} 分钟
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${reasonMeta.cls}`}
                  >
                    {reasonMeta.text}
                  </span>
                  <span className="text-xs font-black text-amber-300">
                    {task.status === 'completed' ? '再玩一次 →' : '出发 →'}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
