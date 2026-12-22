'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Star, Volume2, ShieldAlert, Trophy, Zap, Sparkles } from 'lucide-react';
import { TopBar } from '@/components/shell/TopBar';
import { UltraCharacterImage } from '@/components/characters/UltraCharacterImage';
import { StarCompanionSvg } from '@/components/characters/StarCompanionSvg';
import type { HeroPose } from '@/components/characters/LightHeroSvg';
import { DailyMissionBoard } from '@/components/home/DailyMissionBoard';
import { SUBJECTS } from '@/data/subjects';
import { ALL_CHAPTERS } from '@/data/curriculum';
import { ULTRA_BY_ID, type UltraEncyclopediaEntry } from '@/data/ultramanEncyclopedia';
import { getMoveTheme, SignatureMoveOverlay } from '@/components/fx/SignatureMoveOverlay';
import { db, getOrBuildTodayPlan } from '@/lib/db/dexie';
import { getDueReviewMonsters } from '@/lib/engine/reviewEngine';
import type { ChapterProgress, DailyPlanRecord, WrongMonsterRecord } from '@/types/learning';
import { useAppStore } from '@/store/useAppStore';
import { sfx } from '@/lib/audio/sfx';
import { ttsClient } from '@/lib/audio/ttsClient';
import { CHARACTER_AUDIO_SPECS, characterVoiceBank } from '@/lib/audio/characterVoiceBank';

const PARTNER_HERO_IDS = ['tiga', 'zero', 'z', 'taro', 'blazar'] as const;

function getHeroRankLabel(crystals: number): string {
  if (crystals >= 280) return '👑 银河光之总队长';
  if (crystals >= 150) return '🌟 宇宙精英奥特战士';
  if (crystals >= 60) return '⚡ 光之守护队员';
  return '✨ 星辉见习小战士';
}

export default function GalaxyHomePage() {
  const { activeProfileId, profile, hydrated, selectedHeroId, setSelectedHeroId } = useAppStore();
  const [progresses, setProgresses] = useState<ChapterProgress[]>([]);
  const [monsters, setMonsters] = useState<WrongMonsterRecord[]>([]);
  const [dailyPlan, setDailyPlan] = useState<DailyPlanRecord | null>(null);
  const [heroPose, setHeroPose] = useState<HeroPose>('idle');
  const [heroBubble, setHeroBubble] = useState<string | null>(null);
  const [activeUltimateEntry, setActiveUltimateEntry] = useState<UltraEncyclopediaEntry | null>(null);

  const activeHero = ULTRA_BY_ID[selectedHeroId] ?? ULTRA_BY_ID.tiga;

  useEffect(() => {
    if (!hydrated) return;
    let active = true;
    void (async () => {
      const [pList, mList, plan] = await Promise.all([
        db.chapterProgress.where('profileId').equals(activeProfileId).toArray(),
        db.wrongMonsters.where('profileId').equals(activeProfileId).toArray(),
        getOrBuildTodayPlan(activeProfileId),
      ]);
      if (!active) return;
      setProgresses(pList);
      setMonsters(mList);
      setDailyPlan(plan);
    })();
    return () => {
      active = false;
    };
  }, [activeProfileId, hydrated, profile.pausedChapterIds, profile.pausedSubjectIds, profile.stage2Unlocked]);

  const dueMonsterCount = useMemo(() => getDueReviewMonsters(monsters).length, [monsters]);

  const visibleSubjects = useMemo(
    () => SUBJECTS.filter((s) => !(profile.pausedSubjectIds ?? []).includes(s.id)),
    [profile.pausedSubjectIds],
  );

  const subjectStarStats = useMemo(() => {
    const map: Record<string, { earned: number; max: number; completed: number }> = {};
    for (const s of SUBJECTS) {
      const playable = ALL_CHAPTERS.filter(
        (c) =>
          c.subject === s.id &&
          !c.isPlaceholder &&
          c.stageId === 'stage-1-middle' &&
          !(profile.pausedChapterIds ?? []).includes(c.id),
      );
      const earned = progresses
        .filter((p) => p.subject === s.id)
        .reduce((sum, p) => sum + p.bestStars, 0);
      const completed = progresses.filter((p) => p.subject === s.id && p.bestStars > 0).length;
      map[s.id] = { earned, max: Math.max(3, playable.length * 3), completed };
    }
    return map;
  }, [progresses, profile.pausedChapterIds]);

  const totalStars = useMemo(
    () => progresses.reduce((sum, p) => sum + p.bestStars, 0),
    [progresses],
  );

  const handleTapHero = () => {
    setHeroPose('beam');
    setActiveUltimateEntry(activeHero);
    const spec = CHARACTER_AUDIO_SPECS[activeHero.id];
    setHeroBubble(`⚡ ${spec?.battleLine ?? activeHero.catchphrase}`);
    void characterVoiceBank.playUltimate(activeHero.id, getMoveTheme(activeHero).sfxStyle);
  };

  const handleSwitchPartner = (heroId: string) => {
    setSelectedHeroId(heroId);
    const chosen = ULTRA_BY_ID[heroId];
    if (!chosen) return;
    setHeroPose('cheer');
    setHeroBubble(`⚡ 今天由${chosen.name}陪你学习！`);
    sfx.playStarCollect();
    void ttsClient.speakHero(`${chosen.name}出击！${chosen.catchphrase}`);
    window.setTimeout(() => setHeroPose('idle'), 900);
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col pb-14">
      <TopBar />

      {/* Fullscreen Tokusatsu Signature Move Cinematic */}
      <SignatureMoveOverlay
        entry={activeUltimateEntry}
        customAvatar={profile.customHeroAvatar}
        onComplete={() => {
          setActiveUltimateEntry(null);
          setHeroPose('idle');
        }}
      />

      {/* Top Section: Light Base Hero Status & Partner Deck */}
      <section className="cosmic-card relative mb-4 overflow-hidden rounded-3xl p-4 sm:mb-5 sm:rounded-[2rem] sm:p-5">
        <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-12">
          {/* Interactive Clickable Ultraman Hero + Partner Switcher */}
          <div className="flex flex-col items-center md:col-span-5">
            <div className="flex items-end justify-center gap-2">
              <button
                type="button"
                onClick={handleTapHero}
                data-testid="home-tap-hero"
                aria-label="点一点奥特曼发射光线"
                className="group relative flex flex-col items-center focus:outline-none"
              >
                <UltraCharacterImage
                  characterId={activeHero.id}
                  pose={heroPose}
                  customAvatar={profile.customHeroAvatar}
                  size={128}
                  showNameTag
                />
                <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-black text-amber-200 transition-transform group-hover:scale-105">
                  <Zap className="h-3 w-3 text-amber-300" />
                  点我发必杀技！
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  sfx.playStarCollect();
                  setHeroBubble('✨ 星宝陪你完成今日光之任务！');
                  void ttsClient.speakGuide('星宝来啦！点一下“开始今日训练”，我们一起出发吧！');
                }}
                aria-label="点一点星宝"
                className="transition-transform active:scale-90"
              >
                <StarCompanionSvg mood={heroPose === 'beam' ? 'celebrate' : 'happy'} size={62} />
              </button>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5">
              {PARTNER_HERO_IDS.map((id) => {
                const h = ULTRA_BY_ID[id];
                if (!h) return null;
                const active = id === activeHero.id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSwitchPartner(id)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-black transition-all ${
                      active
                        ? 'border-amber-300 bg-amber-400 text-slate-950 shadow'
                        : 'border-slate-700 bg-slate-900/80 text-sky-200 hover:border-sky-400'
                    }`}
                  >
                    {h.name.replace('奥特曼', '')}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Kid Identity, Rank, Stars & Voice Briefing */}
          <div className="flex flex-col gap-2.5 text-center md:col-span-7 md:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-3 py-1 text-xs font-black text-amber-200">
                {getHeroRankLabel(profile.energyCrystals)}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/20 px-3 py-1 text-xs font-black text-sky-100">
                <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                已点亮 {totalStars} 颗星
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-black text-emerald-200">
                <Sparkles className="h-3.5 w-3.5" />
                {profile.energyCrystals} 晶石
              </span>
            </div>

            <h1 className="text-xl font-black text-white sm:text-3xl">
              欢迎回到光之基地，{profile.nickname}！
            </h1>

            {heroBubble ? (
              <div className="rounded-2xl border border-amber-300/40 bg-amber-400/15 px-3.5 py-2 text-sm font-black text-amber-200">
                {heroBubble}
              </div>
            ) : (
              <p className="text-sm leading-relaxed text-sky-100/90 sm:text-base">
                {activeHero.name}已就位！每天轻松完成 2~3 个光之小任务，在探索星球中快乐成长！
              </p>
            )}

            <div className="flex justify-center md:justify-start">
              <button
                type="button"
                onClick={() => {
                  sfx.playTap();
                  const firstTitle = dailyPlan?.tasks.find((t) => t.status !== 'completed')?.title;
                  const speech = firstTitle
                    ? `${profile.nickname}你好！今天的第一项光之任务是「${firstTitle}」，点一下“开始今日训练”出发吧！`
                    : `${profile.nickname}太棒啦！今天的任务都已经完成咯，去选一颗喜欢的星球自由探索吧！`;
                  void ttsClient.speakHero(speech);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/25 px-4 py-1.5 text-xs font-bold text-sky-100 hover:bg-sky-500/40"
              >
                <Volume2 className="h-4 w-4" />
                听{activeHero.name.replace('奥特曼', '')}播报今日任务
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Center Section: Daily Light Missions + Single Prominent "Start Today's Training" CTA */}
      <DailyMissionBoard plan={dailyPlan} dueMonsterCount={dueMonsterCount} />

      {/* Main Section: Five Subject Planets Galaxy Grid */}
      <section aria-label="五大学科星球" className="mb-5 sm:mb-6">
        <div className="mb-2.5 flex items-center justify-between px-1 sm:mb-3">
          <h2 className="text-lg font-black text-sky-100 sm:text-xl">🌌 五大学科星球</h2>
          <span className="text-[11px] font-bold text-sky-300/80 sm:text-xs">
            六层体系 · 自主探索 · 可随时重学
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
          {visibleSubjects.map((subj, idx) => {
            const stat = subjectStarStats[subj.id] ?? { earned: 0, max: 12, completed: 0 };
            const pct = stat.max > 0 ? Math.min(100, Math.round((stat.earned / stat.max) * 100)) : 0;
            return (
              <motion.div
                key={subj.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                whileHover={{ y: -5 }}
                whileTap={{ scale: 0.96 }}
              >
                <Link
                  href={`/subject/${subj.id}`}
                  data-testid={`planet-${subj.id}`}
                  onClick={() => {
                    sfx.playStarCollect();
                    void ttsClient.speakHero(subj.voiceIntro);
                  }}
                  className="cosmic-card group relative flex h-full flex-col items-center justify-between overflow-hidden rounded-3xl border-b-4 border-b-slate-950/60 p-3.5 text-center transition-all hover:border-amber-300/70 sm:rounded-[2rem] sm:p-5"
                >
                  <div className="relative mb-3 flex items-center justify-center">
                    <div
                      className="pointer-events-none absolute h-20 w-20 rounded-full border border-white/20 sm:h-28 sm:w-28"
                      style={{ transform: 'rotate(-18deg) scaleY(0.55)' }}
                    />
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

                  <div className="w-full">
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

                  <div className="mt-3 w-full">
                    <div className="mb-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-300 to-sky-400 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="inline-flex items-center gap-1 rounded-full bg-slate-900/90 px-3 py-1 text-[11px] font-black text-amber-300 sm:text-xs">
                      <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                      <span>
                        {stat.earned} / {stat.max} 星
                      </span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Bottom Section: Encyclopedia, Monster Review Arena & Growth Gallery */}
      <section className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-3">
        <Link
          href="/encyclopedia"
          data-testid="home-encyclopedia-card"
          onClick={() => {
            sfx.playStarCollect();
            void ttsClient.speakHero('欢迎进入光之国奥特曼大百科！快来看看迪迦、赛罗和哥莫拉的小秘密吧！');
          }}
          className="cosmic-card flex items-center justify-between rounded-3xl border-b-4 border-sky-400/50 bg-gradient-to-br from-sky-900/70 via-indigo-900/75 to-slate-950/90 p-4 transition-all hover:border-amber-300 sm:p-5"
        >
          <div className="flex items-center gap-3.5">
            <UltraCharacterImage characterId="zero" size={70} />
            <div>
              <h3 className="text-base font-black text-amber-300 sm:text-lg">📚 奥特曼大百科</h3>
              <p className="mt-0.5 text-xs leading-relaxed text-sky-100/90">
                16 位奥特曼与经典怪兽纯科普、必杀技体验 + 有声成长故事！
              </p>
            </div>
          </div>
        </Link>

        <Link
          href="/monsters"
          onClick={() => sfx.playTap()}
          className="cosmic-card flex items-center justify-between rounded-3xl border-b-4 border-purple-500/40 p-4 transition-colors hover:border-purple-400 sm:p-5"
        >
          <div className="flex items-center gap-3.5">
            <UltraCharacterImage characterId="baltan" size={68} />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-white sm:text-lg">淘气怪兽捕捉录</h3>
                {dueMonsterCount > 0 && (
                  <span className="rounded-full bg-red-500 px-2 py-0.5 text-xs font-black text-white">
                    {dueMonsterCount}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-purple-200/85">
                薄弱小难题变成怪兽啦，按间隔复习答对 2 次收服进图鉴！
              </p>
            </div>
          </div>
          <ShieldAlert className="hidden h-6 w-6 shrink-0 text-purple-300 xl:block" />
        </Link>

        <Link
          href="/base"
          onClick={() => sfx.playTap()}
          className="cosmic-card flex items-center justify-between rounded-3xl border-b-4 border-amber-500/40 p-4 transition-colors hover:border-amber-400 sm:p-5"
        >
          <div className="flex items-center gap-3.5">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-amber-400/20 text-3xl">
              🏆
            </span>
            <div>
              <h3 className="text-base font-black text-white sm:text-lg">成长空间 & 画廊</h3>
              <p className="mt-0.5 text-xs leading-relaxed text-amber-100/85">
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
