'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Rocket, Star, Sparkles, Volume2, ShieldAlert, Trophy } from 'lucide-react';
import { TopBar } from '@/components/shell/TopBar';
import { UltraCharacterImage } from '@/components/characters/UltraCharacterImage';
import { StarCompanionSvg } from '@/components/characters/StarCompanionSvg';
import { SUBJECTS } from '@/data/subjects';
import { ALL_CHAPTERS } from '@/data/curriculum';
import { db } from '@/lib/db/dexie';
import { buildDailyRecommendation } from '@/lib/learning/mastery';
import type { ChapterProgress, WrongMonsterRecord } from '@/types/learning';
import { useAppStore } from '@/store/useAppStore';
import { sfx } from '@/lib/audio/sfx';
import { ttsClient } from '@/lib/audio/ttsClient';

export default function GalaxyHomePage() {
  const { activeProfileId, profile, hydrated } = useAppStore();
  const [progresses, setProgresses] = useState<ChapterProgress[]>([]);
  const [monsters, setMonsters] = useState<WrongMonsterRecord[]>([]);

  useEffect(() => {
    if (!hydrated) return;
    let active = true;
    void (async () => {
      const [pList, mList] = await Promise.all([
        db.chapterProgress.where('profileId').equals(activeProfileId).toArray(),
        db.wrongMonsters.where('profileId').equals(activeProfileId).toArray(),
      ]);
      if (!active) return;
      setProgresses(pList);
      setMonsters(mList);
    })();
    return () => {
      active = false;
    };
  }, [activeProfileId, hydrated]);

  const daily = useMemo(
    () =>
      buildDailyRecommendation(
        ALL_CHAPTERS,
        progresses,
        monsters,
        profile.stage2Unlocked,
      ),
    [progresses, monsters, profile.stage2Unlocked],
  );

  const subjectStarStats = useMemo(() => {
    const map: Record<string, { earned: number; max: number; completed: number }> = {};
    for (const s of SUBJECTS) {
      const playable = ALL_CHAPTERS.filter(
        (c) => c.subject === s.id && !c.isPlaceholder && c.stageId === 'stage-1-middle',
      );
      const earned = progresses
        .filter((p) => p.subject === s.id)
        .reduce((sum, p) => sum + p.bestStars, 0);
      const completed = progresses.filter((p) => p.subject === s.id && p.bestStars > 0).length;
      map[s.id] = { earned, max: playable.length * 3, completed };
    }
    return map;
  }, [progresses]);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col pb-8">
      <TopBar />

      {/* Hero Command Deck & Today's Recommended Mission */}
      <section className="cosmic-card mb-4 grid grid-cols-1 items-center gap-3 rounded-3xl p-4 sm:mb-6 sm:gap-5 sm:rounded-[2rem] sm:p-5 md:grid-cols-12">
        <div className="flex items-center justify-center gap-2 md:col-span-4">
          <div className="scale-90 sm:scale-100">
            <UltraCharacterImage
              characterId="tiga"
              pose="idle"
              customAvatar={profile.customHeroAvatar}
              size={128}
              showNameTag
            />
          </div>
          <div className="scale-90 sm:scale-100">
            <StarCompanionSvg mood="happy" size={64} />
          </div>
        </div>

        <div className="flex flex-col gap-2.5 text-center md:col-span-8 md:text-left">
          <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-3 py-1 text-[11px] font-black text-amber-200 sm:text-xs">
              <Sparkles className="h-3.5 w-3.5" />
              每日 15 分钟微计划
            </span>
            <button
              type="button"
              onClick={() => void ttsClient.speakHero(daily.reason)}
              className="inline-flex items-center gap-1 rounded-full bg-sky-500/20 px-3 py-1 text-xs font-bold text-sky-200 hover:bg-sky-500/35"
            >
              <Volume2 className="h-3.5 w-3.5" />
              听迪迦说
            </button>
          </div>

          <h1 className="text-xl font-black text-white sm:text-3xl">
            出发吧，{profile.nickname}！守护五颗光之星球！
          </h1>
          <p className="text-sm text-sky-100/90 sm:text-base">{daily.reason}</p>

          <div className="mt-1 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-center md:justify-start">
            {daily.coreChapter && (
              <Link
                href={`/learn/${daily.coreChapter.subject}/${daily.coreChapter.id}`}
                onClick={() => sfx.playStarCollect()}
                className="kid-btn inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-300 via-yellow-400 to-sky-400 px-5 py-3 text-base font-black text-slate-950 shadow-[0_0_24px_rgba(56,189,248,0.45)] sm:w-auto sm:px-6 sm:text-lg"
              >
                <Rocket className="h-5 w-5 shrink-0" />
                <span className="truncate">
                  今日主线：{daily.coreChapter.emoji} {daily.coreChapter.title}
                </span>
              </Link>
            )}
            {daily.funChapter && (
              <Link
                href={`/learn/${daily.funChapter.subject}/${daily.funChapter.id}`}
                onClick={() => sfx.playTap()}
                className="kid-btn inline-flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-emerald-400/45 bg-emerald-500/20 px-4 py-2.5 text-sm font-black text-emerald-100 hover:bg-emerald-500/35 sm:w-auto sm:px-5 sm:py-3 sm:text-base"
              >
                <span className="truncate">
                  趣味拓展：{daily.funChapter.emoji} {daily.funChapter.title}
                </span>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Five Subject Planets Galaxy Grid */}
      <section aria-label="五大学科星球" className="mb-5 sm:mb-6">
        <div className="mb-2.5 flex items-center justify-between px-1 sm:mb-3">
          <h2 className="text-lg font-black text-sky-100 sm:text-xl">🌌 选择一颗光之星球</h2>
          <span className="text-[11px] font-bold text-sky-300/80 sm:text-xs">
            分阶段 · 可随时重学
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
          {SUBJECTS.map((subj, idx) => {
            const stat = subjectStarStats[subj.id] ?? { earned: 0, max: 12, completed: 0 };
            return (
              <motion.div
                key={subj.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                whileHover={{ y: -5 }}
                whileTap={{ scale: 0.97 }}
              >
                <Link
                  href={`/subject/${subj.id}`}
                  data-testid={`planet-${subj.id}`}
                  onClick={() => {
                    sfx.playStarCollect();
                    void ttsClient.speakHero(subj.voiceIntro);
                  }}
                  className="cosmic-card group flex h-full flex-col items-center justify-between rounded-3xl p-3.5 text-center transition-all hover:border-amber-300/60 sm:rounded-[2rem] sm:p-5"
                >
                  {/* Glowing Planet Orb + Mentor Badge */}
                  <div className="relative mb-3 flex items-center justify-center">
                    <div
                      className={`animate-float-slow flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br text-3xl shadow-2xl sm:h-24 sm:w-24 sm:text-5xl ${subj.gradient}`}
                      style={{
                        boxShadow: `0 0 28px ${subj.glowColor}`,
                        animationDelay: `${idx * 0.35}s`,
                      }}
                    >
                      {subj.emoji}
                    </div>
                    <span className="absolute -bottom-2 whitespace-nowrap rounded-full border border-sky-300/60 bg-slate-950/90 px-2 py-0.5 text-[10px] font-black text-amber-200 shadow sm:px-2.5 sm:text-[11px]">
                      ⚡ {subj.heroName}
                    </span>
                  </div>

                  <div>
                    <div className="text-[11px] font-extrabold tracking-wider text-sky-300 sm:text-xs">
                      {subj.planetName}
                    </div>
                    <h3 className="mt-0.5 text-base font-black text-white sm:text-xl">
                      {subj.name}
                    </h3>
                    <p className="mt-1 hidden text-xs leading-relaxed text-slate-300 sm:block">
                      {subj.subtitle}
                    </p>
                  </div>

                  {/* Star Progress Pill */}
                  <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-slate-900/90 px-3 py-1 text-[11px] font-black text-amber-300 sm:mt-4 sm:gap-1.5 sm:px-3.5 sm:py-1.5 sm:text-xs">
                    <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300 sm:h-4 sm:w-4" />
                    <span>
                      {stat.earned} / {stat.max} 星
                    </span>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Bottom Adventure Modules: Ultraman Encyclopedia, Monster Arena & Hero Base */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Link
          href="/encyclopedia"
          data-testid="home-encyclopedia-card"
          onClick={() => {
            sfx.playStarCollect();
            void ttsClient.speakHero('欢迎进入光之国奥特曼大百科！快来看看迪迦、赛罗和哥莫拉的小秘密吧！');
          }}
          className="cosmic-card flex items-center justify-between rounded-3xl border-sky-400/50 bg-gradient-to-br from-sky-900/70 via-indigo-900/75 to-slate-950/90 p-5 transition-all hover:border-amber-300"
        >
          <div className="flex items-center gap-3.5">
            <UltraCharacterImage characterId="zero" size={74} />
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-lg font-black text-amber-300">📚 奥特曼大百科</h3>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-sky-100/90">
                迪迦、赛罗、泽塔、哥莫拉、巴尔坦星人纯科普 + 有声成长小故事！
              </p>
            </div>
          </div>
        </Link>

        <Link
          href="/monsters"
          onClick={() => sfx.playTap()}
          className="cosmic-card flex items-center justify-between rounded-3xl p-5 transition-colors hover:border-purple-400/60"
        >
          <div className="flex items-center gap-3.5">
            <UltraCharacterImage characterId="baltan" size={72} />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-white">淘气怪兽捕捉录</h3>
                {daily.dueMonsterCount > 0 && (
                  <span className="rounded-full bg-red-500 px-2 py-0.5 text-xs font-black text-white">
                    {daily.dueMonsterCount}
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-purple-200/85">
                巴尔坦星人、杰顿和卡内贡逃到这里啦，答对 2 次收服进图鉴！
              </p>
            </div>
          </div>
          <ShieldAlert className="hidden h-6 w-6 shrink-0 text-purple-300 xl:block" />
        </Link>

        <Link
          href="/base"
          onClick={() => sfx.playTap()}
          className="cosmic-card flex items-center justify-between rounded-3xl p-5 transition-colors hover:border-amber-400/60"
        >
          <div className="flex items-center gap-3.5">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-amber-400/20 text-3xl">
              🏆
            </span>
            <div>
              <h3 className="text-lg font-black text-white">光之基地 & 画廊</h3>
              <p className="mt-1 text-xs leading-relaxed text-amber-100/85">
                已点亮 {profile.unlockedBadges.length} 枚奥特徽章 · 欣赏我的星空画作！
              </p>
            </div>
          </div>
          <Trophy className="hidden h-6 w-6 shrink-0 text-amber-300 xl:block" />
        </Link>
      </section>
    </main>
  );
}
