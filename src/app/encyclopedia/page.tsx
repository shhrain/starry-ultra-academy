'use client';

import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Volume2,
  BookOpen,
  Sparkles,
  Zap,
  Ruler,
  Scale,
  Globe,
  Wand2,
  HelpCircle,
  CheckCircle2,
} from 'lucide-react';
import { TopBar } from '@/components/shell/TopBar';
import { UltraCharacterImage } from '@/components/characters/UltraCharacterImage';
import { ULTRAMAN_ENCYCLOPEDIA, type UltraEncyclopediaEntry } from '@/data/ultramanEncyclopedia';
import { ttsClient } from '@/lib/audio/ttsClient';
import { sfx } from '@/lib/audio/sfx';
import { db, enqueueSync } from '@/lib/db/dexie';
import { useAppStore } from '@/store/useAppStore';

export default function UltramanEncyclopediaPage() {
  const { activeProfileId, refreshProfileData, triggerSync } = useAppStore();
  const [tab, setTab] = useState<'ultraman' | 'kaiju'>('ultraman');
  const [selectedId, setSelectedId] = useState<string>('tiga');
  const [heroPose, setHeroPose] = useState<'idle' | 'beam' | 'cheer'>('idle');
  const [beamBanner, setBeamBanner] = useState<string | null>(null);
  const [solvedQuizIds, setSolvedQuizIds] = useState<string[]>([]);
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);
  const [activeStoryPara, setActiveStoryPara] = useState<number | null>(null);

  const list = useMemo(
    () => ULTRAMAN_ENCYCLOPEDIA.filter((e) => e.kind === tab),
    [tab],
  );

  const entry: UltraEncyclopediaEntry =
    ULTRAMAN_ENCYCLOPEDIA.find((e) => e.id === selectedId) ?? list[0] ?? ULTRAMAN_ENCYCLOPEDIA[0];

  const handleSelectEntry = (item: UltraEncyclopediaEntry) => {
    setSelectedId(item.id);
    setHeroPose('cheer');
    setQuizFeedback(null);
    setActiveStoryPara(null);
    setBeamBanner(null);
    sfx.playTap();
    void ttsClient.speakHero(`${item.name}！${item.alias}！${item.catchphrase}`);
    window.setTimeout(() => setHeroPose('idle'), 700);
  };

  const handleSwitchTab = (nextTab: 'ultraman' | 'kaiju') => {
    setTab(nextTab);
    const first = ULTRAMAN_ENCYCLOPEDIA.find((e) => e.kind === nextTab);
    if (first) {
      setSelectedId(first.id);
      setQuizFeedback(null);
      setActiveStoryPara(null);
      setBeamBanner(null);
    }
    sfx.playTap();
  };

  const triggerSignatureMove = () => {
    setHeroPose('beam');
    setBeamBanner(`⚡ ${entry.name} · ${entry.signatureMove}！`);
    sfx.playBeamShot();
    void ttsClient.speakHero(`${entry.name}，发射${entry.signatureMove}！${entry.catchphrase}`, {
      instant: true,
    });
    window.setTimeout(() => {
      setHeroPose('idle');
      setBeamBanner(null);
    }, 1450);
  };

  const speakFullBio = () => {
    sfx.playStarCollect();
    const bioText = `${entry.name}，称号是${entry.alias}。身高${entry.height}，${entry.heightCompare}来自${entry.homeWorld}。招牌必杀技是${entry.signatureMove}！${entry.funFacts[0]}`;
    void ttsClient.speakHero(bioText);
  };

  const speakFullStory = () => {
    sfx.playTap();
    void ttsClient.speakParagraphs(
      [`光之成长小故事，${entry.storyTitle}。`, ...entry.storyParagraphs],
      {
        voiceRole: 'guide',
        onParagraphStart: (i) => {
          setActiveStoryPara(i === 0 ? 0 : i - 1);
        },
      },
    );
  };

  const handleAnswerQuiz = async (idx: number) => {
    const correct = idx === entry.quiz.answerIndex;
    if (correct) {
      setHeroPose('beam');
      sfx.playBeamShot();
      setQuizFeedback(`⚡ ${entry.quiz.explain}（获得 +5 颗光之晶石！）`);
      void ttsClient.speakHero(entry.quiz.explain);

      if (!solvedQuizIds.includes(entry.id)) {
        const nextSolved = [...solvedQuizIds, entry.id];
        setSolvedQuizIds(nextSolved);

        const current = await db.profiles.get(activeProfileId);
        if (current) {
          const badges = new Set(current.unlockedBadges);
          if (nextSolved.length >= 2) badges.add('badge-ultra-scholar');
          const updated = {
            ...current,
            energyCrystals: current.energyCrystals + 5,
            unlockedBadges: Array.from(badges),
            updatedAt: new Date().toISOString(),
          };
          await db.profiles.put(updated);
          await enqueueSync(
            'child_profiles',
            updated.id,
            updated as unknown as Record<string, unknown>,
          );
          await refreshProfileData();
          void triggerSync();
        }
      }
      window.setTimeout(() => setHeroPose('idle'), 1400);
    } else {
      sfx.playMonsterEscape();
      setQuizFeedback('差一点点哦！再听一遍上面的科普小秘密再选吧！');
      void ttsClient.speakGuide('差一点点哦，再仔细听一听上面的介绍再选吧！', { instant: true });
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 pb-16 sm:gap-5">
      <TopBar backHref="/" backLabel="返回星海大厅" title="📚 光之国 · 奥特曼与怪兽大百科" />

      {/* Fullscreen Signature Beam FX Banner */}
      <AnimatePresence>
        {beamBanner && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-sky-950/35 backdrop-blur-[2px]"
          >
            <div
              className="animate-full-beam h-14 w-full origin-left shadow-[0_0_60px_#38bdf8,0_0_100px_#facc15]"
              style={{
                background: `linear-gradient(90deg, #ffffff 0%, ${entry.accentHex} 45%, #fde047 100%)`,
              }}
            />
            <motion.div
              initial={{ scale: 0.7 }}
              animate={{ scale: 1.08 }}
              className="absolute rounded-full border-4 border-amber-300 bg-slate-950/90 px-6 py-3 text-xl font-black text-amber-200 shadow-2xl sm:text-3xl"
            >
              {beamBanner}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Category Tabs */}
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-3">
          <button
            type="button"
            onClick={() => handleSwitchTab('ultraman')}
            data-testid="encyclopedia-tab-ultraman"
            className={`kid-btn rounded-2xl px-3 py-2.5 text-sm font-black transition-all sm:px-6 sm:py-3 sm:text-base ${
              tab === 'ultraman'
                ? 'bg-gradient-to-r from-sky-400 via-blue-500 to-indigo-500 text-white shadow-lg'
                : 'bg-slate-800/90 text-slate-300'
            }`}
          >
            ⚡ 奥特曼 ({ULTRAMAN_ENCYCLOPEDIA.filter((e) => e.kind === 'ultraman').length})
          </button>
          <button
            type="button"
            onClick={() => handleSwitchTab('kaiju')}
            data-testid="encyclopedia-tab-kaiju"
            className={`kid-btn rounded-2xl px-3 py-2.5 text-sm font-black transition-all sm:px-6 sm:py-3 sm:text-base ${
              tab === 'kaiju'
                ? 'bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 text-slate-950 shadow-lg'
                : 'bg-slate-800/90 text-slate-300'
            }`}
          >
            🦖 经典怪兽 ({ULTRAMAN_ENCYCLOPEDIA.filter((e) => e.kind === 'kaiju').length})
          </button>
        </div>

        <span className="hidden rounded-full bg-amber-400/15 px-4 py-1.5 text-xs font-black text-amber-200 sm:inline">
          16 位光之档案 · 必杀技特效 + 完整有声故事 + 问答赢晶石！
        </span>
      </div>

      {/* Horizontal Swipeable Roster Strip on Mobile -> Wrap Grid on Desktop */}
      <div className="no-scrollbar flex snap-x gap-2.5 overflow-x-auto pb-1 lg:grid lg:grid-cols-9 lg:overflow-visible">
        {list.map((item) => {
          const isSelected = item.id === entry.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => handleSelectEntry(item)}
              data-testid={`ultra-card-${item.id}`}
              className={`flex min-w-[88px] shrink-0 snap-start flex-col items-center rounded-2xl border-2 p-2 text-center transition-all lg:min-w-0 ${
                isSelected
                  ? 'border-amber-300 bg-slate-800/95 shadow-[0_0_24px_rgba(250,204,21,0.45)]'
                  : 'border-slate-700/70 bg-slate-900/70 hover:border-sky-400/60'
              }`}
            >
              <UltraCharacterImage characterId={item.id} size={62} />
              <div className="mt-1 line-clamp-1 text-xs font-black text-white">
                {item.name.replace(/.*·\s*/, '')}
              </div>
              <div className="text-[10px] font-bold text-sky-300">{item.era}</div>
            </motion.button>
          );
        })}
      </div>

      {/* Main Encyclopedia Detail Stage */}
      <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
        {/* Left: Showcase + Signature Move Interactive Button + Core Stats */}
        <section className="cosmic-card flex flex-col items-center rounded-[2rem] p-5 sm:p-6 lg:col-span-5">
          <div className="flex w-full items-center justify-between">
            <span className="rounded-full bg-sky-500/20 px-3 py-1 text-xs font-black text-sky-200">
              {entry.era}
            </span>
            <span className="text-xs font-bold text-slate-400">{entry.englishName}</span>
          </div>

          <button
            type="button"
            onClick={triggerSignatureMove}
            aria-label="点我释放必杀技"
            className="my-2 flex justify-center transition-transform active:scale-95"
          >
            <UltraCharacterImage
              key={entry.id}
              characterId={entry.id}
              pose={heroPose}
              monsterMood={heroPose === 'beam' ? 'captured' : 'playful'}
              size={205}
            />
          </button>

          <h1 className="text-2xl font-black text-white sm:text-3xl">{entry.name}</h1>
          <div className="mt-1 text-sm font-bold text-amber-300">{entry.alias}</div>

          <blockquote className="mt-2.5 w-full rounded-2xl bg-slate-900/85 px-4 py-2 text-center text-sm font-black text-sky-100">
            “{entry.catchphrase}”
          </blockquote>

          {/* Two Juicy Action Buttons: Signature Beam + Voice Bio */}
          <div className="mt-3.5 grid w-full grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={triggerSignatureMove}
              data-testid="ultra-fire-beam"
              className="kid-btn inline-flex items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-rose-500 via-amber-400 to-yellow-300 px-3 py-3 text-sm font-black text-slate-950 shadow-lg sm:text-base"
            >
              <Zap className="h-5 w-5" />
              发射必杀技！
            </button>
            <button
              type="button"
              onClick={speakFullBio}
              data-testid="ultra-speak-bio"
              className="kid-btn inline-flex items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-sky-400 to-indigo-400 px-3 py-3 text-sm font-black text-slate-950 shadow-lg sm:text-base"
            >
              <Volume2 className="h-5 w-5" />
              听语音科普
            </button>
          </div>

          {/* 5yo Visual Stat Cards */}
          <div className="mt-4 grid w-full grid-cols-2 gap-2.5 text-left text-xs">
            <div className="rounded-2xl bg-slate-900/80 p-3">
              <div className="flex items-center gap-1 font-bold text-sky-300">
                <Ruler className="h-3.5 w-3.5" /> 身高
              </div>
              <div className="mt-1 text-base font-black text-white">{entry.height}</div>
              <div className="mt-0.5 text-[11px] text-amber-200">{entry.heightCompare}</div>
            </div>

            <div className="rounded-2xl bg-slate-900/80 p-3">
              <div className="flex items-center gap-1 font-bold text-sky-300">
                <Scale className="h-3.5 w-3.5" /> 体重
              </div>
              <div className="mt-1 text-base font-black text-white">{entry.weight}</div>
            </div>

            <div className="rounded-2xl bg-slate-900/80 p-3">
              <div className="flex items-center gap-1 font-bold text-sky-300">
                <Globe className="h-3.5 w-3.5" /> 出身地
              </div>
              <div className="mt-1 text-sm font-black text-white">{entry.homeWorld}</div>
            </div>

            <div className="rounded-2xl bg-slate-900/80 p-3">
              <div className="flex items-center gap-1 font-bold text-amber-300">
                <Zap className="h-3.5 w-3.5" /> 招牌必杀技
              </div>
              <div className="mt-1 text-sm font-black text-amber-200">{entry.signatureMove}</div>
            </div>

            {entry.transformItem && (
              <div className="col-span-2 rounded-2xl bg-slate-900/80 p-3">
                <div className="flex items-center gap-1 font-bold text-purple-300">
                  <Wand2 className="h-3.5 w-3.5" /> 变身器道具
                </div>
                <div className="mt-1 text-sm font-black text-white">{entry.transformItem}</div>
              </div>
            )}
          </div>
        </section>

        {/* Right: Fun Facts + Full Sequential Story + Mini Quiz */}
        <section className="flex flex-col gap-4 sm:gap-5 lg:col-span-7">
          {/* Fun Facts */}
          <div className="eye-care-paper rounded-[2rem] p-5 sm:p-6">
            <div className="mb-3 flex items-center gap-2 text-base font-black text-slate-900 sm:text-lg">
              <Sparkles className="h-5 w-5 text-amber-500" />
              趣味科普小秘密（点哪条读哪条！）
            </div>
            <div className="flex flex-col gap-2.5">
              {entry.funFacts.map((fact, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    sfx.playTap();
                    void ttsClient.speakGuide(fact);
                  }}
                  className="flex items-start gap-2.5 rounded-2xl border-2 border-amber-200 bg-white p-3.5 text-left text-sm font-bold leading-relaxed text-slate-800 transition-all hover:border-sky-400 hover:bg-sky-50 active:scale-[0.99] sm:text-base"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-400 text-sm font-black text-slate-950">
                    {idx + 1}
                  </span>
                  <span>{fact}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Dedicated Growth Story (Sequential Paragraph Reader!) */}
          <div className="eye-care-paper rounded-[2rem] p-5 sm:p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-base font-black text-slate-900 sm:text-lg">
                <BookOpen className="h-5 w-5 text-rose-500" />
                《{entry.storyTitle}》
              </div>
              <button
                type="button"
                onClick={speakFullStory}
                data-testid="ultra-speak-story"
                className="kid-btn inline-flex items-center gap-1.5 rounded-full bg-rose-500 px-4 py-2 text-xs font-black text-white shadow sm:text-sm"
              >
                <Volume2 className="h-4 w-4" />
                听完整故事
              </button>
            </div>

            <div className="space-y-2.5">
              {entry.storyParagraphs.map((para, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setActiveStoryPara(idx);
                    sfx.playTap();
                    void ttsClient.speakGuide(para);
                  }}
                  className={`w-full rounded-2xl p-3.5 text-left text-sm font-medium leading-relaxed transition-all sm:text-base ${
                    activeStoryPara === idx
                      ? 'border-2 border-rose-400 bg-rose-50 text-slate-900 shadow-sm'
                      : 'bg-amber-50/75 text-slate-800 hover:bg-amber-100/75'
                  }`}
                >
                  {para}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Trivia Quiz */}
          <div className="cosmic-card rounded-[2rem] p-5 sm:p-6">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2 text-base font-black text-amber-300 sm:text-lg">
                <HelpCircle className="h-5 w-5" />
                奥特百科考考你！
              </div>
              {solvedQuizIds.includes(entry.id) && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-black text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  已答对
                </span>
              )}
            </div>

            <p className="text-base font-bold text-white sm:text-lg">{entry.quiz.question}</p>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3">
              {entry.quiz.options.map((opt, idx) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => void handleAnswerQuiz(idx)}
                  data-testid={`ultra-quiz-opt-${idx}`}
                  className="kid-btn rounded-2xl border-2 border-sky-400/40 bg-slate-900/90 px-4 py-3 text-sm font-black text-white hover:border-amber-300 hover:bg-slate-800 sm:text-base"
                >
                  {opt}
                </button>
              ))}
            </div>

            {quizFeedback && (
              <div className="mt-4 rounded-2xl bg-amber-400/20 px-4 py-3 text-sm font-black text-amber-200">
                {quizFeedback}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
