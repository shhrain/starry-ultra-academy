'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Star, Play, RotateCcw, Lock, Volume2, Sparkles, Layers } from 'lucide-react';
import type { StageId, SubjectId } from '@/types/curriculum';
import type { ChapterProgress } from '@/types/learning';
import { SUBJECT_MAP } from '@/data/subjects';
import { LEARNING_STAGES, STAGE_MAP } from '@/data/stages';
import { KNOWLEDGE_MAP } from '@/data/knowledgeGraph';
import {
  getModuleGroupsForSubject,
  hasStructuredLessons,
  isStageUnlockedForProfile,
} from '@/lib/engine/curriculumEngine';
import { db } from '@/lib/db/dexie';
import { TopBar } from '@/components/shell/TopBar';
import { UltraCharacterImage } from '@/components/characters/UltraCharacterImage';
import { useAppStore } from '@/store/useAppStore';
import { sfx } from '@/lib/audio/sfx';
import { ttsClient } from '@/lib/audio/ttsClient';

export default function SubjectRoadmapPage() {
  const params = useParams<{ subjectId: string }>();
  const subjectId = (params?.subjectId ?? 'math') as SubjectId;
  const subject = SUBJECT_MAP[subjectId] ?? SUBJECT_MAP.math;

  const { activeProfileId, profile, hydrated } = useAppStore();
  const [activeStage, setActiveStage] = useState<StageId>('stage-1-middle');
  const [progressMap, setProgressMap] = useState<Record<string, ChapterProgress>>({});

  useEffect(() => {
    if (!hydrated) return;
    void (async () => {
      const list = await db.chapterProgress
        .where('profileId')
        .equals(activeProfileId)
        .toArray();
      const map: Record<string, ChapterProgress> = {};
      for (const item of list) {
        if (item.subject === subject.id) {
          map[item.chapterId] = item;
        }
      }
      setProgressMap(map);
    })();
  }, [activeProfileId, hydrated, subject.id]);

  const stageInfo = STAGE_MAP[activeStage];
  const stageUnlocked = isStageUnlockedForProfile(activeStage, profile);
  const moduleGroups = getModuleGroupsForSubject(subject.id, activeStage, profile, false);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col pb-10">
      <TopBar backHref="/" backLabel="返回光之基地" title={`${subject.planetName} · ${subject.name}`} />

      {/* Subject Banner with Live Ultraman Mentor */}
      <section className="cosmic-card mb-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl p-4 sm:mb-5 sm:rounded-[2rem] sm:p-6">
        <div className="flex items-center gap-3 sm:gap-4">
          <UltraCharacterImage characterId={subject.heroId} size={86} />
          <div>
            <div className="text-xs font-black text-sky-300 sm:text-sm">
              {subject.planetName} · {subject.heroName}守护
            </div>
            <h1 className="text-2xl font-black text-white sm:text-3xl">{subject.name}</h1>
            <p className="mt-0.5 text-xs text-slate-300 sm:text-sm">{subject.subtitle}</p>
          </div>
        </div>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          <button
            type="button"
            onClick={() => void ttsClient.speakHero(subject.voiceIntro)}
            className="kid-btn inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-sky-500/20 px-4 py-2.5 text-sm font-bold text-sky-100 hover:bg-sky-500/35 sm:w-auto"
          >
            <Volume2 className="h-5 w-5" />
            听{subject.heroName}介绍
          </button>
        </div>
      </section>

      {/* 3-Stage Switcher */}
      <div className="mb-3 grid grid-cols-3 gap-2 sm:mb-4 sm:flex sm:flex-wrap sm:gap-3">
        {LEARNING_STAGES.map((st) => {
          const unlocked = isStageUnlockedForProfile(st.id, profile);
          const selected = activeStage === st.id;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => {
                sfx.playTap();
                setActiveStage(st.id);
              }}
              data-testid={st.id === 'stage-2-prep' ? 'stage-2-tab' : `stage-tab-${st.id}`}
              className={`kid-btn inline-flex items-center justify-center gap-1.5 rounded-2xl px-2.5 py-2.5 text-xs font-black transition-all sm:px-5 sm:py-3 sm:text-sm ${
                selected
                  ? st.id === 'stage-1-middle'
                    ? 'bg-gradient-to-r from-amber-300 to-sky-400 text-slate-950 shadow-lg'
                    : 'bg-gradient-to-r from-violet-400 to-fuchsia-400 text-slate-950 shadow-lg'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {!unlocked && <Lock className="h-3.5 w-3.5 shrink-0" />}
              <span className="truncate">{st.shortTitle}</span>
            </button>
          );
        })}
      </div>

      {/* Stage Goal Banner */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-400/25 bg-slate-900/75 px-4 py-3 text-xs text-sky-100 sm:text-sm">
        <div>
          <span className="font-black text-amber-300">
            {stageInfo.title}（{stageInfo.ageRange}）
          </span>
          <p className="mt-0.5 text-xs text-slate-300">{stageInfo.goalSummary}</p>
        </div>
        {!stageUnlocked && (
          <Link
            href="/parent"
            className="shrink-0 rounded-xl bg-violet-400 px-4 py-1.5 text-xs font-black text-slate-950"
          >
            去家长端开启解锁
          </Link>
        )}
      </div>

      {/* 6-Layer Module-Grouped Adventure Constellation Path */}
      {moduleGroups.length === 0 ? (
        <div className="cosmic-card rounded-3xl p-8 text-center">
          <div className="text-4xl">🎓</div>
          <h3 className="mt-2 text-lg font-black text-white">
            {activeStage === 'stage-3-school'
              ? '阶段三（6~7 岁入学适应）已预留架构'
              : '当前阶段章节暂已由家长暂停'}
          </h3>
          <p className="mt-1 text-sm text-slate-300">
            {activeStage === 'stage-3-school'
              ? '等孩子稳稳掌握中班和大班阶段后，系统会顺着同样的六层课程引擎逐步开放小学衔接任务，现在无需超前施压。'
              : '家长可随时前往「家长中心 → 课程管理」恢复显示对应章节。'}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {moduleGroups.map((group) => (
            <div key={group.module.id} className="flex flex-col gap-3">
              {/* Module Header */}
              <div className="flex items-center gap-2.5 px-1">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/20 text-xl">
                  {group.module.emoji}
                </span>
                <div>
                  <h2 className="flex items-center gap-1.5 text-base font-black text-amber-200 sm:text-lg">
                    <Layers className="h-4 w-4 text-sky-400" />
                    {group.module.title}
                  </h2>
                  <p className="text-xs text-slate-400">{group.module.description}</p>
                </div>
              </div>

              {/* Chapters inside Module */}
              <div className="relative flex flex-col gap-3.5">
                <div className="pointer-events-none absolute bottom-10 left-8 top-10 hidden w-1 rounded-full bg-gradient-to-b from-amber-300/60 via-sky-400/50 to-purple-500/40 sm:block" />
                {group.chapters.map((chapter, idx) => {
                  const prog = progressMap[chapter.id];
                  const bestStars = prog?.bestStars ?? 0;
                  const completedCount = prog?.completedCount ?? 0;
                  const disabled = Boolean(chapter.isPlaceholder) || !stageUnlocked;
                  const isV2Structured = hasStructuredLessons(chapter);

                  return (
                    <motion.div
                      key={chapter.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.04 }}
                      className={`cosmic-card relative flex flex-col justify-between rounded-3xl border-b-4 p-4 sm:ml-14 sm:p-5 ${
                        disabled ? 'opacity-70' : 'hover:border-amber-300/60'
                      }`}
                    >
                      <div
                        className={`absolute -left-14 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border-3 text-base font-black shadow-lg sm:flex ${
                          completedCount > 0
                            ? 'border-amber-300 bg-amber-400 text-slate-950'
                            : 'border-sky-400/60 bg-slate-900 text-sky-200'
                        }`}
                      >
                        {chapter.order}
                      </div>

                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900/90 text-3xl">
                              {chapter.emoji}
                            </span>
                            <div>
                              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-sky-300">
                                <span>
                                  第 {chapter.order} 章 · 约 {chapter.estimatedMinutes} 分钟
                                </span>
                                {isV2Structured && (
                                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-black text-emerald-200">
                                    ✨ V2.0 标准6步互动课
                                  </span>
                                )}
                              </div>
                              <h3 className="text-lg font-black text-white sm:text-xl">
                                {chapter.title}
                              </h3>
                            </div>
                          </div>

                          <div className="flex items-center gap-1">
                            {[1, 2, 3].map((s) => (
                              <Star
                                key={s}
                                className={`h-5 w-5 sm:h-6 sm:w-6 ${
                                  s <= bestStars
                                    ? 'fill-amber-300 text-amber-300'
                                    : 'fill-slate-800 text-slate-600'
                                }`}
                              />
                            ))}
                          </div>
                        </div>

                        <p className="mt-2.5 text-sm leading-relaxed text-slate-200">
                          {chapter.subtitle}
                        </p>

                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {chapter.knowledgePointIds.map((kpId) => (
                            <span
                              key={kpId}
                              className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-3 py-1 text-xs font-bold text-sky-200"
                            >
                              <Sparkles className="h-3 w-3 text-amber-300" />
                              {KNOWLEDGE_MAP[kpId]?.title ?? kpId}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-3">
                        <span className="text-xs font-bold text-slate-400">
                          {completedCount > 0
                            ? `已通关 ${completedCount} 次 · 可随时重新学`
                            : '尚未探索的新站点'}
                        </span>

                        {disabled ? (
                          <span className="inline-flex items-center gap-1.5 rounded-2xl bg-slate-800 px-5 py-2.5 text-sm font-bold text-slate-400">
                            <Lock className="h-4 w-4" />
                            待家长解锁
                          </span>
                        ) : (
                          <Link
                            href={`/learn/${subject.id}/${chapter.id}`}
                            data-testid={`start-chapter-${chapter.id}`}
                            onClick={() => sfx.playStarCollect()}
                            className={`kid-btn inline-flex items-center gap-2 rounded-2xl px-6 py-2.5 text-base font-black shadow-md ${
                              completedCount > 0
                                ? 'bg-sky-500/25 text-sky-100 hover:bg-sky-500/40'
                                : 'bg-gradient-to-r from-amber-300 to-sky-400 text-slate-950'
                            }`}
                          >
                            {completedCount > 0 ? (
                              <>
                                <RotateCcw className="h-4 w-4" />
                                再玩一次
                              </>
                            ) : (
                              <>
                                <Play className="h-4 w-4" />
                                开始闯关
                              </>
                            )}
                          </Link>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
