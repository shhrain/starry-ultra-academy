'use client';

import React from 'react';
import { Plus, Sparkles, BookOpen, HeartHandshake, Lightbulb } from 'lucide-react';
import type { ChildProfile, WeeklyGrowthReport } from '@/types/learning';
import { SUBJECTS } from '@/data/subjects';

interface OverviewAndReportTabProps {
  profile: ChildProfile;
  profiles: ChildProfile[];
  activeProfileId: string;
  report: WeeklyGrowthReport;
  totalMinutesAllTime: number;
  totalSessionsAllTime: number;
  newChildName: string;
  onChangeNewChildName: (v: string) => void;
  onSwitchProfile: (id: string) => Promise<void>;
  onCreateProfile: (name: string) => Promise<void>;
}

export function OverviewAndReportTab({
  profile,
  profiles,
  activeProfileId,
  report,
  totalMinutesAllTime,
  totalSessionsAllTime,
  newChildName,
  onChangeNewChildName,
  onSwitchProfile,
  onCreateProfile,
}: OverviewAndReportTabProps) {
  return (
    <div className="flex flex-col gap-5" data-testid="parent-overview-tab">
      {/* KPI Row (PRD Section 6.1) */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="cosmic-card rounded-3xl p-4 sm:p-5">
          <div className="text-xs font-bold text-sky-300">本周学习次数</div>
          <div className="mt-1.5 text-3xl font-black text-white">{report.sessionCount}</div>
          <div className="mt-1 text-xs text-slate-400">
            本周 {report.totalMinutes} 分钟 · 累计 {totalSessionsAllTime} 次 / {totalMinutesAllTime} 分
          </div>
        </div>
        <div className="cosmic-card rounded-3xl p-4 sm:p-5">
          <div className="text-xs font-bold text-emerald-300">练习独立完成率</div>
          <div className="mt-1.5 text-3xl font-black text-emerald-300">
            {report.sessionCount > 0 ? `${report.independentRate}%` : '—'}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {report.misTapIgnoredCount > 0
              ? `已自动排除 ${report.misTapIgnoredCount} 次手滑误触`
              : '仅统计非误触有效作答'}
          </div>
        </div>
        <div className="cosmic-card rounded-3xl p-4 sm:p-5">
          <div className="text-xs font-bold text-amber-300">已掌握知识点</div>
          <div className="mt-1.5 text-3xl font-black text-amber-300">{report.masteredCount}</div>
          <div className="mt-1 text-xs text-slate-400">能稳定独立完成的能力项</div>
        </div>
        <div className="cosmic-card rounded-3xl p-4 sm:p-5">
          <div className="text-xs font-bold text-purple-300">待复习 / 巩固项</div>
          <div className="mt-1.5 text-3xl font-black text-purple-200">{report.reviewDueCount}</div>
          <div className="mt-1 text-xs text-slate-400">按间隔周期温柔安排复练</div>
        </div>
      </div>

      {/* Real-Data Weekly Growth Report (PRD Section 6.2) */}
      <section
        data-testid="weekly-growth-report"
        className="cosmic-card rounded-3xl border border-amber-300/35 bg-gradient-to-br from-slate-900/95 via-indigo-950/75 to-slate-950/95 p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-3 py-0.5 text-xs font-black text-amber-200">
              <Sparkles className="h-3.5 w-3.5" />
              真实记录自动生成 · 零标签成长观察
            </span>
            <h2 className="mt-1.5 text-xl font-black text-white sm:text-2xl">
              🌟 {profile.nickname}的本周光之成长报告
            </h2>
          </div>
          <span className="rounded-xl bg-slate-800/90 px-3 py-1.5 text-xs font-bold text-sky-200">
            周期：{report.weekStart} ~ {report.weekEnd}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Highlights */}
          <div className="rounded-2xl border border-emerald-400/25 bg-emerald-950/25 p-4">
            <h3 className="flex items-center gap-1.5 text-sm font-black text-emerald-300">
              <BookOpen className="h-4 w-4" />
              本周探索收获
            </h3>
            <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-200">
              {report.subjectHighlights.map((line, i) => (
                <li key={i} className="flex gap-1.5">
                  <span className="text-emerald-400">•</span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Worth noticing */}
          <div className="rounded-2xl border border-amber-400/25 bg-amber-950/20 p-4">
            <h3 className="flex items-center gap-1.5 text-sm font-black text-amber-300">
              <HeartHandshake className="h-4 w-4" />
              本周值得关注
            </h3>
            <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-200">
              {report.attentionItems.length > 0 ? (
                report.attentionItems.map((line, i) => (
                  <li key={i} className="flex gap-1.5">
                    <span className="text-amber-300">•</span>
                    <span>{line}</span>
                  </li>
                ))
              ) : (
                <li className="text-slate-400">目前各知识点节奏平稳，继续保持轻松愉快的探索就好！</li>
              )}
            </ul>
          </div>

          {/* Next week suggestions */}
          <div className="rounded-2xl border border-sky-400/25 bg-sky-950/25 p-4">
            <h3 className="flex items-center gap-1.5 text-sm font-black text-sky-300">
              <Lightbulb className="h-4 w-4" />
              下周亲子陪伴建议
            </h3>
            <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-200">
              {report.nextWeekSuggestions.map((line, i) => (
                <li key={i} className="flex gap-1.5">
                  <span className="text-sky-400">•</span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Five Subjects Stage 1 Progress Bars */}
      <div className="cosmic-card rounded-3xl p-5">
        <h3 className="mb-3.5 text-base font-black text-white">🌌 各学科中班启蒙探索进度</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {SUBJECTS.map((s) => {
            const pct = report.subjectProgressPct[s.id] ?? 0;
            return (
              <div key={s.id} className="rounded-2xl bg-slate-900/80 p-3.5">
                <div className="flex items-center justify-between text-xs font-black">
                  <span className="text-white">
                    {s.emoji} {s.name}
                  </span>
                  <span className="text-amber-300">{pct}%</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${s.gradient}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Multi-Child Profile Manager */}
      <div className="cosmic-card rounded-3xl p-5">
        <h3 className="mb-3 text-base font-black text-white">
          👨‍👦 家庭多孩子档案切换（仅用小名保护隐私）
        </h3>
        <div className="flex flex-wrap items-center gap-3">
          {profiles.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => void onSwitchProfile(p.id)}
              className={`rounded-2xl border px-4 py-2 text-sm font-bold ${
                p.id === activeProfileId
                  ? 'border-amber-300 bg-amber-400/20 text-amber-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300'
              }`}
            >
              {p.nickname} ({p.id})
            </button>
          ))}

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newChildName}
              onChange={(e) => onChangeNewChildName(e.target.value)}
              placeholder="新建学员小名..."
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
            />
            <button
              type="button"
              onClick={() => {
                if (!newChildName.trim()) return;
                void onCreateProfile(newChildName.trim());
              }}
              className="inline-flex items-center gap-1 rounded-xl bg-sky-500 px-4 py-2 text-sm font-black text-slate-950"
            >
              <Plus className="h-4 w-4" />
              新建档案
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
