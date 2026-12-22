'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Star, Play, RotateCcw, Lock, Volume2, Sparkles } from 'lucide-react';
import type { StageId, SubjectId } from '@/types/curriculum';
import type { ChapterProgress } from '@/types/learning';
import { SUBJECT_MAP } from '@/data/subjects';
import { getChaptersBySubject } from '@/data/curriculum';
import { KNOWLEDGE_MAP } from '@/data/knowledgeGraph';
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

  const chapters = getChaptersBySubject(subject.id).filter((c) => c.stageId === activeStage);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col pb-10">
      <TopBar backHref="/" backLabel="返回星海大厅" title={`${subject.planetName} · ${subject.name}`} />

      {/* Subject Banner with Live Ultraman Mentor */}
      <section className="cosmic-card mb-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl p-4 sm:mb-6 sm:rounded-[2rem] sm:p-6">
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

      {/* Stage Switcher */}
      <div className="mb-4 grid grid-cols-2 gap-2 sm:mb-6 sm:flex sm:flex-wrap sm:gap-3">
        <button
          type="button"
          onClick={() => {
            sfx.playTap();
            setActiveStage('stage-1-middle');
          }}
          className={`kid-btn rounded-2xl px-3 py-2.5 text-xs font-black transition-all sm:px-6 sm:py-3 sm:text-base ${
            activeStage === 'stage-1-middle'
              ? 'bg-gradient-to-r from-amber-300 to-sky-400 text-slate-950 shadow-lg'
              : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
          }`}
        >
          🌟 阶段一：中班启蒙
        </button>

        <button
          type="button"
          onClick={() => {
            sfx.playTap();
            setActiveStage('stage-2-prep');
          }}
          data-testid="stage-2-tab"
          className={`kid-btn inline-flex items-center justify-center gap-1.5 rounded-2xl px-3 py-2.5 text-xs font-black transition-all sm:px-6 sm:py-3 sm:text-base ${
            activeStage === 'stage-2-prep'
              ? 'bg-gradient-to-r from-violet-400 to-fuchsia-400 text-slate-950 shadow-lg'
              : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
          }`}
        >
          {!profile.stage2Unlocked && <Lock className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
          🚀 阶段二：幼小衔接
        </button>
      </div>

      {activeStage === 'stage-2-prep' && !profile.stage2Unlocked && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-400/40 bg-violet-950/50 px-5 py-3.5 text-sm text-violet-100">
          <span>
            💡 幼小衔接阶段默认处于「预览保护状态」，等孩子熟练掌握中班阶段后，家长可前往「家长端 → 知识点规划」一键开启解锁！
          </span>
          <Link
            href="/parent"
            className="rounded-xl bg-violet-400 px-4 py-1.5 font-black text-slate-950"
          >
            去家长端开启
          </Link>
        </div>
      )}

      {/* Duolingo/Hongen-inspired Adventure Constellation Path */}
      <div className="relative flex flex-col gap-4">
        <div className="pointer-events-none absolute bottom-10 left-8 top-10 hidden w-1 rounded-full bg-gradient-to-b from-amber-300/60 via-sky-400/50 to-purple-500/40 sm:block" />
        {chapters.map((chapter, idx) => {
          const prog = progressMap[chapter.id];
          const bestStars = prog?.bestStars ?? 0;
          const completedCount = prog?.completedCount ?? 0;
          const stageLocked = activeStage === 'stage-2-prep' && !profile.stage2Unlocked;
          const disabled = Boolean(chapter.isPlaceholder) || stageLocked;
          const isNextRecommended =
            !disabled &&
            completedCount === 0 &&
            chapters.slice(0, idx).every((prev) => (progressMap[prev.id]?.completedCount ?? 0) > 0);

          return (
            <motion.div
              key={chapter.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className={`cosmic-card relative flex flex-col justify-between rounded-3xl border-b-4 p-4 sm:ml-14 sm:p-5 ${
                disabled
                  ? 'opacity-70'
                  : isNextRecommended
                    ? 'border-amber-300 shadow-[0_0_28px_rgba(250,204,21,0.28)]'
                    : 'hover:border-amber-300/60'
              }`}
            >
              {/* Winding Path Level Node Orb */}
              <div
                className={`absolute -left-14 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border-3 text-base font-black shadow-lg sm:flex ${
                  completedCount > 0
                    ? 'border-amber-300 bg-amber-400 text-slate-950'
                    : isNextRecommended
                      ? 'animate-pulse border-white bg-sky-400 text-slate-950'
                      : 'border-slate-600 bg-slate-900 text-slate-400'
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
                      <div className="text-xs font-bold text-sky-300">
                        第 {chapter.order} 章 · 约 {chapter.estimatedMinutes} 分钟
                      </div>
                      <h2 className="text-xl font-black text-white">{chapter.title}</h2>
                    </div>
                  </div>

                  {/* 3-Star Rating */}
                  <div className="flex items-center gap-1">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`h-6 w-6 ${
                          s <= bestStars
                            ? 'fill-amber-300 text-amber-300'
                            : 'fill-slate-800 text-slate-600'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-200">{chapter.subtitle}</p>

                {/* Knowledge Point Tags */}
                <div className="mt-3 flex flex-wrap gap-1.5">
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

                {chapter.comingSoonNote && (
                  <p className="mt-3 rounded-xl bg-slate-900/80 p-2.5 text-xs text-slate-400">
                    📌 {chapter.comingSoonNote}
                  </p>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between gap-3">
                <span className="text-xs font-bold text-slate-400">
                  {completedCount > 0 ? `已通关 ${completedCount} 次 · 可随时重新学` : '尚未探索的新星球站点'}
                </span>

                {disabled ? (
                  <span className="inline-flex items-center gap-1.5 rounded-2xl bg-slate-800 px-5 py-2.5 text-sm font-bold text-slate-400">
                    <Lock className="h-4 w-4" />
                    {chapter.isPlaceholder ? '幼小衔接预留章' : '待家长解锁'}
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
    </main>
  );
}
