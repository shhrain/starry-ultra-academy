'use client';

import React, { useEffect, useState } from 'react';
import { CalendarCheck, CheckCircle2, RotateCcw, Sparkles } from 'lucide-react';
import type { ChildProfile, DailyPlanRecord } from '@/types/learning';
import { SUBJECT_MAP } from '@/data/subjects';
import { getActivePlayableChapters } from '@/lib/engine/curriculumEngine';

interface StudyPlanTabProps {
  profile: ChildProfile;
  todayPlan: DailyPlanRecord | null;
  onSaveCustomPlan: (chapterIds: string[]) => Promise<void>;
  onResetAutoPlan: () => Promise<void>;
}

const WEEKDAY_RHYTHM = [
  { day: '周一', focus: '数学 + 趣味阅读', mins: '10~15 分钟' },
  { day: '周二', focus: '中文 + 艺术创作', mins: '10~15 分钟' },
  { day: '周三', focus: '数学 + 英语听说', mins: '10~15 分钟' },
  { day: '周四', focus: '中文 + 趣味阅读', mins: '10~15 分钟' },
  { day: '周五', focus: '英语 + 综合回顾', mins: '10~15 分钟' },
  { day: '周六', focus: '综合闯关 + 亲子活动', mins: '15~20 分钟' },
  { day: '周日', focus: '自由阅读 / 自由涂鸦', mins: '不强制' },
];

export function StudyPlanTab({
  profile,
  todayPlan,
  onSaveCustomPlan,
  onResetAutoPlan,
}: StudyPlanTabProps) {
  const playableChapters = getActivePlayableChapters(profile);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    if (todayPlan) {
      setSelectedIds(todayPlan.tasks.map((t) => t.chapterId));
    }
  }, [todayPlan]);

  const toggleSelect = (cid: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(cid)) return prev.filter((x) => x !== cid);
      if (prev.length >= 3) return [...prev.slice(1), cid];
      return [...prev, cid];
    });
  };

  return (
    <div className="flex flex-col gap-5" data-testid="parent-plan-tab">
      {/* Current Today's Plan + Customization */}
      <section className="cosmic-card rounded-3xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-black text-white">
              <CalendarCheck className="h-5 w-5 text-amber-300" />
              今日光之任务定制（最多选 3 项，约 15 分钟）
            </h3>
            <p className="mt-0.5 text-xs text-slate-300">
              系统默认按「薄弱复习 → 未完成新课 → 趣味拓展」自动排课；您也可以随时手动勾定今天给孩子展示的任务，保存后儿童首页立刻更新！
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void onResetAutoPlan()}
              className="inline-flex items-center gap-1 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-sky-200 hover:bg-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              恢复系统推荐
            </button>
            <button
              type="button"
              data-testid="save-custom-plan-btn"
              disabled={selectedIds.length === 0}
              onClick={() => void onSaveCustomPlan(selectedIds)}
              className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-amber-300 to-sky-400 px-4 py-2 text-xs font-black text-slate-950 disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              保存为今日任务 ({selectedIds.length}/3)
            </button>
          </div>
        </div>

        {/* Active Plan Preview */}
        {todayPlan && (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {todayPlan.tasks.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between rounded-2xl border border-sky-400/30 bg-slate-900/80 p-3.5"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-sky-300">
                    {SUBJECT_MAP[t.subject]?.emoji} {SUBJECT_MAP[t.subject]?.name} · 约 {t.estimatedMinutes} 分钟
                  </div>
                  <div className="mt-0.5 truncate text-sm font-black text-white">
                    {t.emoji} {t.title}
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-black ${
                    t.status === 'completed'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {t.status === 'completed' ? '已完成' : t.status === 'in_progress' ? '进行中' : '未开始'}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Chapter Picker Grid */}
        <div className="mt-5">
          <div className="mb-2 text-xs font-bold text-amber-300">
            点击勾选 1~3 个章节作为今日任务（当前已选 {selectedIds.length} 项）：
          </div>
          <div className="grid max-h-[340px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
            {playableChapters.map((ch) => {
              const checked = selectedIds.includes(ch.id);
              return (
                <button
                  key={ch.id}
                  type="button"
                  data-testid={`plan-pick-${ch.id}`}
                  onClick={() => toggleSelect(ch.id)}
                  className={`flex items-center justify-between gap-2 rounded-xl border p-3 text-left transition-all ${
                    checked
                      ? 'border-amber-300 bg-amber-400/15 text-white'
                      : 'border-slate-700/70 bg-slate-900/70 text-slate-300 hover:border-sky-400/50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-sky-300">
                      {SUBJECT_MAP[ch.subject].emoji} {SUBJECT_MAP[ch.subject].name}
                    </div>
                    <div className="truncate text-xs font-black">
                      {ch.emoji} {ch.title}
                    </div>
                  </div>
                  {checked && <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-300" />}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Recommended Weekly Rhythm Reference */}
      <section className="cosmic-card rounded-3xl p-5">
        <h3 className="text-base font-black text-white">🗓️ 5 岁家庭轻松学习周节奏参考</h3>
        <p className="mt-1 text-xs text-slate-300">
          每天仅安排 1~2 门核心 + 趣味内容，每次 10~15 分钟；如果孩子当天不想玩，切忌为了打卡强迫。
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
          {WEEKDAY_RHYTHM.map((r) => (
            <div key={r.day} className="rounded-2xl bg-slate-900/80 p-3 text-center">
              <div className="text-sm font-black text-amber-300">{r.day}</div>
              <div className="mt-1 text-xs font-bold text-white">{r.focus}</div>
              <div className="mt-1 text-[11px] text-slate-400">{r.mins}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
