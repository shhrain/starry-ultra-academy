'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Volume2, Sparkles, BookOpenCheck } from 'lucide-react';
import type { ReadingChapter, StoryPage } from '@/types/curriculum';
import type { EngineFinishPayload } from '@/components/engines/MathEngine';
import type { HeroPose } from '@/components/characters/LightHeroSvg';
import { UltraCharacterImage } from '@/components/characters/UltraCharacterImage';
import { StarCompanionSvg } from '@/components/characters/StarCompanionSvg';
import { ttsClient } from '@/lib/audio/ttsClient';
import { sfx } from '@/lib/audio/sfx';
import { recordQuestionOutcome } from '@/lib/db/dexie';
import { useAppStore } from '@/store/useAppStore';

interface ReadingEngineProps {
  chapter: ReadingChapter;
  onFinish: (result: EngineFinishPayload) => void;
}

const SCENE_BG: Record<StoryPage['sceneTheme'], string> = {
  space: 'from-slate-900 via-indigo-950 to-sky-900',
  planet: 'from-violet-950 via-purple-900 to-indigo-900',
  rainbow: 'from-sky-600 via-indigo-600 to-pink-500',
  sunset: 'from-amber-500 via-orange-500 to-rose-600',
  moon: 'from-indigo-950 via-blue-900 to-slate-900',
  hero: 'from-blue-800 via-sky-700 to-cyan-600',
};

export function ReadingEngine({ chapter, onFinish }: ReadingEngineProps) {
  const { activeProfileId, profile } = useAppStore();
  const [pageIdx, setPageIdx] = useState(0);
  const [inQuiz, setInQuiz] = useState(false);
  const [quizIdx, setQuizIdx] = useState(0);
  const [eggTriggered, setEggTriggered] = useState<string | null>(null);
  const [quizAttempts, setQuizAttempts] = useState(0);
  const [heroPose, setHeroPose] = useState<HeroPose>('idle');
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);

  const statsRef = useRef({
    correct: 0,
    independent: 0,
    startedAt: Date.now(),
  });

  const page = chapter.pages[pageIdx];
  const quiz = chapter.quiz[quizIdx];

  useEffect(() => {
    if (!inQuiz && page) {
      setEggTriggered(null);
      void ttsClient.speakGuide(page.narration);
      const nextP = chapter.pages[pageIdx + 1];
      if (nextP) {
        ttsClient.preload([{ text: nextP.narration, voiceRole: 'guide' }]);
      }
    }
  }, [inQuiz, page, pageIdx, chapter.pages]);

  useEffect(() => {
    if (inQuiz && quiz) {
      setQuizAttempts(0);
      setHeroPose('idle');
      setQuizFeedback(null);
      void ttsClient.speakHero(quiz.prompt);
    }
  }, [inQuiz, quiz]);

  const handleEasterEgg = () => {
    if (!page) return;
    sfx.playStarCollect();
    setEggTriggered(page.easterEgg.reactionText);
    void ttsClient.speakHero(page.easterEgg.reactionText);
  };

  const handleQuizAnswer = async (optId: string) => {
    if (!quiz) return;
    if (optId === quiz.answerId) {
      const isIndependent = quizAttempts === 0;
      statsRef.current.correct += 1;
      if (isIndependent) statsRef.current.independent += 1;

      setHeroPose('beam');
      setQuizFeedback('答对啦！你听故事真认真，是个超级绘本小船长！');
      sfx.playBeamShot();
      void ttsClient.speakHero('答对啦！你听得真认真！');

      await recordQuestionOutcome({
        profileId: activeProfileId,
        subject: 'reading',
        stageId: chapter.stageId,
        chapterId: chapter.id,
        knowledgePointId: quiz.knowledgePointId,
        questionKey: `${chapter.id}:${quiz.id}`,
        monsterType: 'scribble',
        promptSnapshot: quiz.prompt,
        studentAnswer: optId,
        correctAnswer: quiz.answerId,
        errorType: 'concept_gap',
        isCorrect: true,
        isIndependent,
        payload: { quiz },
      });

      window.setTimeout(() => {
        if (quizIdx + 1 >= chapter.quiz.length) {
          onFinish({
            totalQuestions: chapter.quiz.length,
            correctQuestions: statsRef.current.correct,
            independentQuestions: statsRef.current.independent,
            durationSeconds: Math.max(10, Math.round((Date.now() - statsRef.current.startedAt) / 1000)),
          });
        } else {
          setQuizIdx((q) => q + 1);
        }
      }, 1300);
      return;
    }

    const nextAttempts = quizAttempts + 1;
    setQuizAttempts(nextAttempts);
    sfx.playMonsterEscape();

    if (nextAttempts === 1) {
      setQuizFeedback(quiz.hint);
      void ttsClient.speakGuide(quiz.hint);
    } else {
      const rightOpt = quiz.options.find((o) => o.id === quiz.answerId);
      setQuizFeedback(`正确答案是「${rightOpt?.label ?? ''}」哦！下次再听一遍故事就会记得超牢！`);
      void ttsClient.speakGuide(`正确答案是${rightOpt?.label ?? ''}！我们把它放进怪兽捕捉录里。`);

      await recordQuestionOutcome({
        profileId: activeProfileId,
        subject: 'reading',
        stageId: chapter.stageId,
        chapterId: chapter.id,
        knowledgePointId: quiz.knowledgePointId,
        questionKey: `${chapter.id}:${quiz.id}`,
        monsterType: 'scribble',
        promptSnapshot: quiz.prompt,
        studentAnswer: optId,
        correctAnswer: rightOpt?.label ?? quiz.answerId,
        errorType: 'concept_gap',
        isCorrect: false,
        isIndependent: false,
        payload: { quiz },
      });

      window.setTimeout(() => {
        if (quizIdx + 1 >= chapter.quiz.length) {
          onFinish({
            totalQuestions: chapter.quiz.length,
            correctQuestions: statsRef.current.correct,
            independentQuestions: statsRef.current.independent,
            durationSeconds: Math.max(10, Math.round((Date.now() - statsRef.current.startedAt) / 1000)),
          });
        } else {
          setQuizIdx((q) => q + 1);
        }
      }, 1800);
    }
  };

  if (inQuiz && quiz) {
    return (
      <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="cosmic-card flex flex-col items-center justify-center rounded-3xl p-6 text-center lg:col-span-4">
          <UltraCharacterImage
            characterId="taro"
            pose={heroPose}
            customAvatar={profile.customHeroAvatar}
            size={150}
            showNameTag
          />
          <div className="mt-2 rounded-full bg-emerald-500/20 px-4 py-1 text-sm font-bold text-emerald-200">
            故事小问答 {quizIdx + 1} / {chapter.quiz.length}
          </div>
          {quizFeedback && (
            <div className="mt-3 rounded-2xl bg-amber-400/15 p-3 text-sm font-bold text-amber-100">
              {quizFeedback}
            </div>
          )}
        </div>

        <div className="eye-care-paper flex flex-col items-center justify-between rounded-3xl p-6 text-center lg:col-span-8">
          <h3 className="text-2xl font-black text-slate-900">{quiz.prompt}</h3>
          <button
            type="button"
            onClick={() => void ttsClient.speakHero(quiz.prompt)}
            className="kid-btn my-3 inline-flex items-center gap-2 rounded-full bg-emerald-100 px-5 py-2 text-base font-bold text-emerald-800"
          >
            <Volume2 className="h-5 w-5" />
            再听一遍问题
          </button>

          <div className="mt-4 grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
            {quiz.options.map((opt) => (
              <motion.button
                key={opt.id}
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => void handleQuizAnswer(opt.id)}
                data-testid={`reading-quiz-${opt.id}`}
                className="kid-btn flex items-center justify-center gap-3 rounded-3xl border-3 border-emerald-200 bg-white px-6 py-6 text-xl font-black text-slate-900 shadow-md hover:border-amber-400 hover:bg-amber-50"
              >
                <span className="text-4xl">{opt.emoji}</span>
                <span>{opt.label}</span>
              </motion.button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!page) return null;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      {/* Storybook Open Spread */}
      <div className="grid grid-cols-1 overflow-hidden rounded-[2rem] border-4 border-amber-200/50 shadow-2xl lg:grid-cols-12">
        {/* Left: Illustrated Interactive Scene with REAL Ultraman/Kaiju Art! */}
        <div
          className={`relative flex min-h-[230px] flex-col items-center justify-center overflow-hidden bg-gradient-to-br p-5 sm:min-h-[320px] sm:p-8 lg:col-span-6 ${
            SCENE_BG[page.sceneTheme]
          }`}
        >
          {/* Decorative Cosmic Rings & Stars */}
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-10 -left-10 h-36 w-36 rounded-full bg-amber-300/15 blur-2xl" />

          <div className="absolute left-3 top-3 rounded-full bg-black/40 px-3 py-1 text-xs font-bold text-white sm:left-4 sm:top-4">
            第 {page.pageNumber} / {chapter.pages.length} 页
          </div>

          <motion.div
            key={page.pageNumber}
            initial={{ scale: 0.84, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative z-10 flex items-center justify-center gap-3"
          >
            {chapter.id === 'read-s1-c1' && (
              <UltraCharacterImage characterId="tiga" pose={eggTriggered ? 'beam' : 'idle'} size={132} />
            )}
            {chapter.id === 'read-s1-c2' && (
              <UltraCharacterImage
                characterId="gomora"
                monsterMood={page.pageNumber >= 3 ? 'captured' : 'playful'}
                size={132}
              />
            )}
            {chapter.id === 'read-s1-c4' && (
              <UltraCharacterImage characterId="z" pose={eggTriggered ? 'cheer' : 'idle'} size={132} />
            )}
            <span className="animate-float-slow text-6xl leading-none drop-shadow-[0_12px_24px_rgba(0,0,0,0.45)] sm:text-[92px]">
              {page.illustrationEmoji}
            </span>
          </motion.div>

          <div className="mt-3 flex gap-3 text-3xl sm:mt-4 sm:gap-4 sm:text-4xl">
            {page.secondaryEmojis.map((em, i) => (
              <span key={i} className="animate-pulse">
                {em}
              </span>
            ))}
          </div>

          {/* Clickable Interactive Easter Egg (clamped safely on mobile!) */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.07 }}
            whileTap={{ scale: 0.88 }}
            onClick={handleEasterEgg}
            data-testid="reading-easter-egg"
            style={{
              left: `${Math.min(72, Math.max(28, page.easterEgg.xPercent))}%`,
              top: `${Math.min(76, Math.max(22, page.easterEgg.yPercent))}%`,
            }}
            className="absolute z-20 -translate-x-1/2 -translate-y-1/2 inline-flex max-w-[80%] items-center gap-1 rounded-full border-2 border-amber-300 bg-slate-950/85 px-3 py-1.5 text-xs font-black text-amber-200 shadow-[0_0_24px_rgba(250,204,21,0.75)] sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-sm"
          >
            <span className="text-base sm:text-xl">{page.easterEgg.emoji}</span>
            <span className="truncate">{page.easterEgg.label}</span>
          </motion.button>

          <AnimatePresence>
            {eggTriggered && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="absolute bottom-4 left-4 right-4 rounded-2xl bg-amber-300/95 px-4 py-2.5 text-center text-sm font-black text-slate-950 shadow-lg"
              >
                ✨ {eggTriggered}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right: Eye-care Storybook Text Page */}
        <div className="eye-care-paper flex flex-col justify-between p-4 sm:p-7 lg:col-span-6">
          <div>
            <div className="mb-2 flex items-center justify-between gap-2 sm:mb-3">
              <div className="flex min-w-0 items-center gap-2">
                <StarCompanionSvg size={36} mood="happy" />
                <span className="truncate text-xs font-black text-emerald-700 sm:text-sm">
                  {chapter.title}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void ttsClient.speakGuide(page.narration)}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-black text-emerald-800 sm:px-4 sm:py-2 sm:text-sm"
              >
                <Volume2 className="h-4 w-4 sm:h-5 sm:w-5" />
                朗读
              </button>
            </div>

            <button
              type="button"
              onClick={() => void ttsClient.speakGuide(page.narration)}
              className="mt-2 w-full rounded-2xl bg-amber-50/80 p-4 text-left text-lg font-bold leading-relaxed text-slate-800 transition-colors hover:bg-amber-100/70 sm:mt-4 sm:p-5 sm:text-2xl"
            >
              {page.narration}
            </button>

            <div className="mt-4 flex flex-wrap gap-2">
              {page.highlightWords.map((word) => (
                <button
                  key={word}
                  type="button"
                  onClick={() => {
                    sfx.playTap();
                    void ttsClient.speakGuide(word);
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-3.5 py-1.5 text-sm font-black text-sky-800"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                  {word}
                </button>
              ))}
            </div>
          </div>

          {/* Page Navigation Controls */}
          <div className="mt-6 flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={pageIdx === 0}
              onClick={() => {
                sfx.playTap();
                setPageIdx((p) => Math.max(0, p - 1));
              }}
              className="kid-btn inline-flex items-center gap-1 rounded-2xl bg-slate-200 px-5 py-3 text-base font-black text-slate-800 disabled:opacity-40"
            >
              <ChevronLeft className="h-5 w-5" />
              上一页
            </button>

            {pageIdx + 1 < chapter.pages.length ? (
              <button
                type="button"
                onClick={() => {
                  sfx.playTap();
                  setPageIdx((p) => p + 1);
                }}
                data-testid="reading-next-page"
                className="kid-btn inline-flex items-center gap-1 rounded-2xl bg-gradient-to-r from-emerald-500 to-sky-500 px-6 py-3 text-lg font-black text-white shadow-md"
              >
                下一页
                <ChevronRight className="h-5 w-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  sfx.playStarCollect();
                  setInQuiz(true);
                }}
                data-testid="reading-start-quiz"
                className="kid-btn inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-emerald-500 px-6 py-3 text-lg font-black text-slate-950 shadow-lg"
              >
                <BookOpenCheck className="h-5 w-5" />
                故事小问答！
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
