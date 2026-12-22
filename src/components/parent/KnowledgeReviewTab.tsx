'use client';

import React, { useState } from 'react';
import { Download, Hand } from 'lucide-react';
import type { SubjectId } from '@/types/curriculum';
import type { KnowledgeMastery, MasteryStatus, WrongMonsterRecord } from '@/types/learning';
import { KNOWLEDGE_MAP, KNOWLEDGE_POINTS } from '@/data/knowledgeGraph';
import { SUBJECT_MAP, SUBJECTS } from '@/data/subjects';
import { deriveMasteryStatus, MASTERY_STATUS_META } from '@/lib/engine/masteryEngine';
import { ERROR_TYPE_LABELS } from '@/lib/learning/mastery';

interface KnowledgeReviewTabProps {
  masteries: KnowledgeMastery[];
  monsters: WrongMonsterRecord[];
  onAddOfflineMonster: (params: {
    subject: SubjectId;
    knowledgePointId: string;
    promptSnapshot: string;
    studentAnswer: string;
    correctAnswer: string;
  }) => Promise<void>;
  onMarkMisTap: (monsterId: string) => Promise<void>;
  onExportMistakes: () => void;
}

const STATUS_FILTERS: Array<{ id: MasteryStatus | 'all'; label: string }> = [
  { id: 'all', label: '全部状态' },
  { id: 'mastered', label: '已经掌握' },
  { id: 'developing', label: '初步掌握' },
  { id: 'learning', label: '学习中' },
  { id: 'review', label: '需要复习' },
  { id: 'not_started', label: '未学习' },
];

export function KnowledgeReviewTab({
  masteries,
  monsters,
  onAddOfflineMonster,
  onMarkMisTap,
  onExportMistakes,
}: KnowledgeReviewTabProps) {
  const [subjectFilter, setSubjectFilter] = useState<SubjectId | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<MasteryStatus | 'all'>('all');

  const [offlineSubject, setOfflineSubject] = useState<SubjectId>('math');
  const [offlineKpId, setOfflineKpId] = useState('math.add_sub_5');
  const [offlinePrompt, setOfflinePrompt] = useState('');
  const [offlineStudentAns, setOfflineStudentAns] = useState('');
  const [offlineCorrectAns, setOfflineCorrectAns] = useState('');

  const kpOptionsForOffline = KNOWLEDGE_POINTS.filter((kp) => kp.subject === offlineSubject);

  const enrichedKps = KNOWLEDGE_POINTS.map((kp) => {
    const m = masteries.find((x) => x.knowledgePointId === kp.id);
    const status = deriveMasteryStatus(m);
    return { kp, mastery: m, status };
  });

  const filteredKps = enrichedKps.filter(
    (item) =>
      (subjectFilter === 'all' || item.kp.subject === subjectFilter) &&
      (statusFilter === 'all' || item.status === statusFilter),
  );

  const handleSubmitOffline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offlinePrompt.trim() || !offlineCorrectAns.trim()) return;
    await onAddOfflineMonster({
      subject: offlineSubject,
      knowledgePointId: offlineKpId,
      promptSnapshot: offlinePrompt.trim(),
      studentAnswer: offlineStudentAns.trim() || '纸质练习错题',
      correctAnswer: offlineCorrectAns.trim(),
    });
    setOfflinePrompt('');
    setOfflineStudentAns('');
    setOfflineCorrectAns('');
  };

  return (
    <div className="flex flex-col gap-5" data-testid="parent-knowledge-tab">
      {/* 5-State Knowledge Mastery Board */}
      <section className="cosmic-card rounded-3xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-black text-white">🎯 五态知识点掌握地图</h3>
            <p className="mt-0.5 text-xs text-slate-300">
              综合独立答对次数、题型广度、提示次数与时间间隔动态评估，避免单次手滑误判。
            </p>
          </div>
        </div>

        {/* Status Filter Pills */}
        <div className="mt-3 flex flex-wrap gap-2">
          {STATUS_FILTERS.map((sf) => {
            const count =
              sf.id === 'all'
                ? enrichedKps.length
                : enrichedKps.filter((x) => x.status === sf.id).length;
            return (
              <button
                key={sf.id}
                type="button"
                onClick={() => setStatusFilter(sf.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-black ${
                  statusFilter === sf.id
                    ? 'bg-sky-400 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {sf.label} ({count})
              </button>
            );
          })}
        </div>

        {/* Subject Filter Pills */}
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSubjectFilter('all')}
            className={`rounded-lg px-3 py-1 text-xs font-bold ${
              subjectFilter === 'all' ? 'bg-amber-400 text-slate-950' : 'bg-slate-900 text-slate-300'
            }`}
          >
            全部学科
          </button>
          {SUBJECTS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSubjectFilter(s.id)}
              className={`rounded-lg px-3 py-1 text-xs font-bold ${
                subjectFilter === s.id ? 'bg-amber-400 text-slate-950' : 'bg-slate-900 text-slate-300'
              }`}
            >
              {s.emoji} {s.name}
            </button>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {filteredKps.map(({ kp, mastery, status }) => {
            const meta = MASTERY_STATUS_META[status];
            const score = mastery?.masteryScore ?? 0;
            return (
              <div key={kp.id} className="rounded-2xl border border-slate-700/80 bg-slate-900/75 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-sky-300">
                    {SUBJECT_MAP[kp.subject].emoji} {kp.category} ·{' '}
                    {kp.stageId === 'stage-1-middle' ? '阶段一' : '阶段二'}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-black ${meta.badgeClass}`}
                  >
                    {meta.label}
                  </span>
                </div>
                <div className="mt-1 text-base font-black text-white">{kp.title}</div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${meta.barClass}`}
                    style={{ width: `${Math.max(status === 'not_started' ? 0 : 12, score)}%` }}
                  />
                </div>
                <div className="mt-2 flex flex-wrap justify-between gap-2 text-[11px] text-slate-400">
                  <span>
                    {mastery
                      ? `练习 ${mastery.attempts} 次 · 独立答对 ${mastery.independentCount} 次`
                      : meta.description}
                  </span>
                  {mastery?.nextReviewAt && (
                    <span>建议复习：{new Date(mastery.nextReviewAt).toLocaleDateString('zh-CN')}</span>
                  )}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  💡 亲子建议：{kp.parentTip}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Weak Points / Mistakes + Mis-Tap Override + Offline Entry */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <form
          onSubmit={(e) => void handleSubmitOffline(e)}
          className="cosmic-card flex flex-col gap-3 rounded-3xl p-5 lg:col-span-5"
        >
          <h3 className="text-lg font-black text-amber-300">📝 添加线下纸质错题小怪兽</h3>
          <p className="text-xs text-slate-300">
            把线下练习册或绘本中容易卡壳的题目录进来，立刻变成可复习的淘气小怪兽！
          </p>

          <label className="text-xs font-bold text-sky-200">
            学科
            <select
              value={offlineSubject}
              onChange={(e) => {
                const s = e.target.value as SubjectId;
                setOfflineSubject(s);
                const firstKp = KNOWLEDGE_POINTS.find((k) => k.subject === s);
                if (firstKp) setOfflineKpId(firstKp.id);
              }}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
            >
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-bold text-sky-200">
            关联知识点
            <select
              value={offlineKpId}
              onChange={(e) => setOfflineKpId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
            >
              {kpOptionsForOffline.map((kp) => (
                <option key={kp.id} value={kp.id}>
                  {kp.title}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-bold text-sky-200">
            题目描述
            <input
              type="text"
              required
              value={offlinePrompt}
              onChange={(e) => setOfflinePrompt(e.target.value)}
              data-testid="offline-mistake-prompt"
              placeholder="例如：5 可以分成 2 和几？"
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs font-bold text-sky-200">
              孩子当时答成
              <input
                type="text"
                value={offlineStudentAns}
                onChange={(e) => setOfflineStudentAns(e.target.value)}
                placeholder="例如：4"
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
              />
            </label>
            <label className="text-xs font-bold text-sky-200">
              正确答案
              <input
                type="text"
                required
                value={offlineCorrectAns}
                onChange={(e) => setOfflineCorrectAns(e.target.value)}
                data-testid="offline-mistake-answer"
                placeholder="例如：3"
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
              />
            </label>
          </div>

          <button
            type="submit"
            data-testid="offline-mistake-submit"
            className="kid-btn mt-1 rounded-2xl bg-gradient-to-r from-amber-300 to-sky-400 py-3 text-base font-black text-slate-950"
          >
            👾 生成错题小怪兽
          </button>
        </form>

        <div className="cosmic-card flex flex-col gap-3 rounded-3xl p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-black text-white">错题与薄弱点归集 ({monsters.length})</h3>
            <button
              type="button"
              onClick={onExportMistakes}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500/20 px-3.5 py-2 text-xs font-bold text-sky-200"
            >
              <Download className="h-4 w-4" />
              导出 CSV
            </button>
          </div>

          {monsters.length === 0 ? (
            <div className="rounded-2xl bg-slate-900/70 p-8 text-center text-sm text-slate-400">
              目前没有待复习错题，孩子探索状态很棒！
            </div>
          ) : (
            <div className="flex max-h-[420px] flex-col gap-2.5 overflow-y-auto pr-1">
              {monsters.map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl border border-slate-700/70 bg-slate-900/80 p-3.5 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-black text-white">
                      {SUBJECT_MAP[m.subject].emoji} {m.monsterName} ·{' '}
                      {KNOWLEDGE_MAP[m.knowledgePointId]?.title ?? m.knowledgePointId}
                    </span>
                    <div className="flex items-center gap-2">
                      {m.status === 'escaped' && m.errorType !== 'mis_tap' && (
                        <button
                          type="button"
                          onClick={() => void onMarkMisTap(m.id)}
                          className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] font-bold text-sky-200 hover:bg-sky-500/25"
                        >
                          <Hand className="h-3 w-3" />
                          标为误触
                        </button>
                      )}
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          m.errorType === 'mis_tap'
                            ? 'bg-slate-700 text-slate-300'
                            : m.status === 'captured'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {m.errorType === 'mis_tap'
                          ? '已标误触'
                          : m.status === 'captured'
                            ? '已掌握'
                            : `待复习 (${m.consecutiveCorrect}/2)`}
                      </span>
                    </div>
                  </div>
                  <p className="mt-1 text-slate-200">{m.promptSnapshot}</p>
                  <div className="mt-1.5 flex flex-wrap gap-3 text-xs text-slate-400">
                    <span>孩子作答：{m.studentAnswer}</span>
                    <span className="text-emerald-300">正确答案：{m.correctAnswer}</span>
                    <span>错因：{ERROR_TYPE_LABELS[m.errorType] ?? m.errorType}</span>
                    <span>复习次数：{m.reviewCount ?? 0}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
