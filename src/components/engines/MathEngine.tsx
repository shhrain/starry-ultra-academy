'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { motion, AnimatePresence } from 'framer-motion';
import { Volume2, Lightbulb, Sparkles } from 'lucide-react';
import type { MathChapter } from '@/types/curriculum';
import type { ErrorType } from '@/types/learning';
import type { HeroPose } from '@/components/characters/LightHeroSvg';
import { StarCompanionSvg } from '@/components/characters/StarCompanionSvg';
import { UltraCharacterImage } from '@/components/characters/UltraCharacterImage';
import { ttsClient } from '@/lib/audio/ttsClient';
import { sfx } from '@/lib/audio/sfx';
import { recordQuestionOutcome } from '@/lib/db/dexie';
import { useAppStore } from '@/store/useAppStore';

export interface EngineFinishPayload {
  totalQuestions: number;
  correctQuestions: number;
  independentQuestions: number;
  durationSeconds: number;
}

interface MathEngineProps {
  chapter: MathChapter;
  onFinish: (result: EngineFinishPayload) => void;
}

const XYLOPHONE_FREQS = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25];

export function MathEngine({ chapter, onFinish }: MathEngineProps) {
  const { activeProfileId, profile } = useAppStore();
  const [index, setIndex] = useState(0);
  const [countedIndices, setCountedIndices] = useState<number[]>([]);
  const [movedToLumi, setMovedToLumi] = useState(0);
  const [wrongShakeOpt, setWrongShakeOpt] = useState<number | null>(null);
  const [idleNudge, setIdleNudge] = useState(false);
  const [comboStreak, setComboStreak] = useState(0);
  const [replaySeed] = useState(() => Math.floor(Math.random() * 10000));
  const [attemptsOnCurrent, setAttemptsOnCurrent] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [heroPose, setHeroPose] = useState<HeroPose>('idle');
  const [monsterMood, setMonsterMood] = useState<'playful' | 'dizzy' | 'captured'>('playful');
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);

  const statsRef = useRef({
    correct: 0,
    independent: 0,
    startedAt: Date.now(),
  });

  const question = chapter.questions[index];

  // Freshly shuffle answer button order per session so replaying chapters never relies on slot memory
  const displayOptions = useMemo(() => {
    if (!question) return [];
    const arr = [...question.options];
    // Deterministic Fisher-Yates shuffle seeded by replaySeed + index (keeps SSR/hydration clean)
    let seed = replaySeed + index * 31;
    for (let i = arr.length - 1; i > 0; i -= 1) {
      seed = (seed * 9301 + 49297) % 233280;
      const j = seed % (i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }, [question, index, replaySeed]);

  useEffect(() => {
    if (!question) return;
    setCountedIndices([]);
    setMovedToLumi(0);
    setWrongShakeOpt(null);
    setIdleNudge(false);
    setAttemptsOnCurrent(0);
    setShowHint(false);
    setHeroPose('idle');
    setMonsterMood('playful');
    setFeedbackBanner(null);
    setLocked(false);

    void ttsClient.speakHero(question.prompt);
    const nextQ = chapter.questions[index + 1];
    if (nextQ) {
      ttsClient.preload([
        { text: question.hint, voiceRole: 'guide' },
        { text: nextQ.prompt, voiceRole: 'hero' },
      ]);
    }

    // Khan Academy Kids style gentle 12-second idle nudge
    const idleTimer = window.setTimeout(() => {
      setIdleNudge(true);
    }, 12000);
    return () => window.clearTimeout(idleTimer);
  }, [index, question, chapter.questions]);

  if (!question) return null;

  const inferErrorType = (): ErrorType => {
    if (question.kind === 'count') return 'counting_miss';
    if (question.kind === 'compare') return 'concept_gap';
    return 'calculation_slip';
  };

  const handleCountTap = (itemIdx: number) => {
    setIdleNudge(false);
    if (countedIndices.includes(itemIdx)) return;
    const next = [...countedIndices, itemIdx];
    setCountedIndices(next);
    const freq = XYLOPHONE_FREQS[(next.length - 1) % XYLOPHONE_FREQS.length];
    sfx.playPianoNote(freq);
    void ttsClient.speakGuide(`${next.length}`);
  };

  const handleTapDecomposeGem = () => {
    setIdleNudge(false);
    const maxMissing = Math.max(0, (question.total ?? 5) - (question.knownPart ?? 1));
    const nextVal = movedToLumi >= maxMissing ? 0 : movedToLumi + 1;
    setMovedToLumi(nextVal);
    if (nextVal > 0) {
      sfx.playPianoNote(XYLOPHONE_FREQS[(nextVal - 1) % XYLOPHONE_FREQS.length]);
      void ttsClient.speakGuide(`${nextVal}`);
    } else {
      sfx.playTap();
    }
  };

  const advance = () => {
    if (index + 1 >= chapter.questions.length) {
      const durationSeconds = Math.max(5, Math.round((Date.now() - statsRef.current.startedAt) / 1000));
      onFinish({
        totalQuestions: chapter.questions.length,
        correctQuestions: statsRef.current.correct,
        independentQuestions: statsRef.current.independent,
        durationSeconds,
      });
    } else {
      setIndex((i) => i + 1);
    }
  };

  const handleSelectOption = async (chosen: number) => {
    if (locked) return;
    const isCorrect = chosen === question.answer;

    if (isCorrect) {
      setLocked(true);
      const isIndependent = attemptsOnCurrent === 0;
      statsRef.current.correct += 1;
      if (isIndependent) statsRef.current.independent += 1;

      const nextCombo = isIndependent ? comboStreak + 1 : 0;
      setComboStreak(nextCombo);
      if (nextCombo >= 3) {
        try {
          void confetti({ particleCount: 55, spread: 68, origin: { y: 0.65 } });
        } catch {
          // Ignore headless canvas
        }
      }

      setHeroPose('beam');
      setMonsterMood('dizzy');
      setFeedbackBanner(
        nextCombo >= 3
          ? `🔥 太燃啦！连续 ${nextCombo} 题一击必中！赛罗能量爆表！`
          : isIndependent
            ? '太厉害啦！赛罗集束射线一击命中巴尔坦星人！'
            : '动脑筋想通啦！赛罗为你点赞！',
      );
      sfx.playBeamShot();
      void ttsClient.speakHero(
        nextCombo >= 3
          ? `太燃啦！你已经连续答对 ${nextCombo} 题，光之能量满格！`
          : isIndependent
            ? '太棒啦！赛罗集束射线发射，巴尔坦星人被打跑咯！'
            : '想通啦！你还真有光之力量！',
      );

      await recordQuestionOutcome({
        profileId: activeProfileId,
        subject: 'math',
        stageId: chapter.stageId,
        chapterId: chapter.id,
        knowledgePointId: question.knowledgePointId,
        questionKey: `${chapter.id}:${question.id}`,
        monsterType: 'chomp',
        promptSnapshot: question.prompt,
        studentAnswer: String(chosen),
        correctAnswer: String(question.answer),
        errorType: inferErrorType(),
        isCorrect: true,
        isIndependent,
        payload: { question },
      });

      window.setTimeout(() => {
        advance();
      }, 1500);
      return;
    }

    // Wrong answer — gentle shake + scaffolding first!
    setComboStreak(0);
    setIdleNudge(false);
    setWrongShakeOpt(chosen);
    window.setTimeout(() => setWrongShakeOpt(null), 480);
    const nextAttempts = attemptsOnCurrent + 1;
    setAttemptsOnCurrent(nextAttempts);
    sfx.playMonsterEscape();

    if (nextAttempts === 1) {
      setShowHint(true);
      setHeroPose('encourage');
      setFeedbackBanner(question.hint);
      void ttsClient.speakGuide(question.hint);
      return;
    }

    // 2nd wrong attempt — show answer kindly & log escaped wrong monster
    setLocked(true);
    setShowHint(true);
    setFeedbackBanner(`正确答案是 ${question.answer} 哦！淘气小怪兽溜进捕捉录啦，下次我们一定收服它！`);
    void ttsClient.speakGuide(
      `没关系，正确答案是 ${question.answer}。这只淘气怪兽溜走啦，我们把它记到捕捉录里下次再打败它！`,
    );

    await recordQuestionOutcome({
      profileId: activeProfileId,
      subject: 'math',
      stageId: chapter.stageId,
      chapterId: chapter.id,
      knowledgePointId: question.knowledgePointId,
      questionKey: `${chapter.id}:${question.id}`,
      monsterType: 'chomp',
      promptSnapshot: question.prompt,
      studentAnswer: String(chosen),
      correctAnswer: String(question.answer),
      errorType: inferErrorType(),
      isCorrect: false,
      isIndependent: false,
      payload: { question },
    });

    window.setTimeout(() => {
      advance();
    }, 2200);
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      {/* Progress Dots */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {chapter.questions.map((q, idx) => (
            <div
              key={q.id}
              className={`h-3.5 rounded-full transition-all ${
                idx < index
                  ? 'w-10 bg-amber-300 shadow-[0_0_12px_#facc15]'
                  : idx === index
                    ? 'w-14 bg-sky-400 shadow-[0_0_14px_#38bdf8]'
                    : 'w-6 bg-slate-700'
              }`}
            />
          ))}
        </div>
        <div className="flex items-center gap-2">
          {comboStreak >= 2 && (
            <span className="animate-bounce rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-3 py-1 text-xs font-black text-slate-950 shadow-md sm:text-sm">
              🔥 {comboStreak} 连击
            </span>
          )}
          <span className="rounded-full bg-slate-900/80 px-4 py-1 text-sm font-bold text-sky-200">
            第 {index + 1} / {chapter.questions.length} 关
          </span>
        </div>
      </div>

      {/* Main Split Stage: Compact Battle Strip on Mobile, 12-Col Landscape on Tablet/Desktop */}
      <div className="grid grid-cols-1 gap-3.5 sm:gap-5 lg:grid-cols-12">
        {/* Left: Light Hero & Voice Prompt */}
        <div className="cosmic-card flex flex-col items-center justify-between rounded-3xl p-3.5 sm:p-5 lg:col-span-4">
          <div className="flex w-full items-center justify-between gap-2 lg:flex-col lg:justify-center">
            <div className="flex shrink-0 items-center justify-center gap-1 sm:gap-2">
              <div className="scale-75 sm:scale-90 lg:scale-100">
                <UltraCharacterImage
                  characterId="zero"
                  pose={heroPose}
                  customAvatar={profile.customHeroAvatar}
                  size={108}
                  showNameTag
                />
              </div>
              <div className="hidden sm:block lg:block">
                <UltraCharacterImage
                  characterId="baltan"
                  monsterMood={monsterMood}
                  fallbackMonsterType="chomp"
                  size={96}
                  showNameTag
                />
              </div>
            </div>

            <div className="flex-1 rounded-2xl bg-slate-900/80 p-3 text-left lg:mt-3 lg:w-full lg:p-4 lg:text-center">
              <p className="text-sm font-bold leading-snug text-white sm:text-base lg:text-lg">
                {question.prompt}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5 lg:mt-3 lg:justify-center lg:gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIdleNudge(false);
                    sfx.playTap();
                    void ttsClient.speakHero(question.prompt);
                  }}
                  className={`inline-flex items-center gap-1 rounded-full bg-sky-500/25 px-3 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-500/40 sm:px-4 sm:py-2 sm:text-sm ${
                    idleNudge ? 'animate-pulse ring-2 ring-amber-300' : ''
                  }`}
                >
                  <Volume2 className="h-4 w-4" />
                  再听一遍
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowHint(true);
                    void ttsClient.speakGuide(question.hint);
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-400/35 sm:px-4 sm:py-2 sm:text-sm"
                >
                  <Lightbulb className="h-4 w-4" />
                  提示
                </button>
              </div>
            </div>
          </div>

          <AnimatePresence>
            {(showHint || feedbackBanner) && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-3 flex w-full items-center gap-2.5 rounded-2xl border border-amber-300/40 bg-amber-400/15 p-3 text-left text-sm font-bold text-amber-100"
              >
                <StarCompanionSvg size={44} mood={heroPose === 'beam' ? 'celebrate' : 'happy'} />
                <span>{feedbackBanner ?? question.hint}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right: Interactive Visual Workspace + Chunky Options */}
        <div className="eye-care-paper flex flex-col justify-between rounded-3xl p-4 sm:p-6 lg:col-span-8">
          {/* Interactive Visual Representation */}
          <div className="flex min-h-[165px] flex-col items-center justify-center sm:min-h-[220px]">
            {question.kind === 'count' && (
              <div className="w-full text-center">
                <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-4 py-1 text-sm font-extrabold text-sky-700">
                  <Sparkles className="h-4 w-4" />
                  小手指点一点它们一起数（已数 {countedIndices.length} 个）
                </div>
                <div className="flex flex-wrap items-center justify-center gap-4 py-3">
                  {Array.from({ length: question.targetCount ?? 3 }).map((_, idx) => {
                    const countedOrder = countedIndices.indexOf(idx);
                    const isCounted = countedOrder !== -1;
                    return (
                      <motion.button
                        key={idx}
                        type="button"
                        whileTap={{ scale: 0.9 }}
                        onClick={() => handleCountTap(idx)}
                        className={`relative flex h-20 w-20 items-center justify-center rounded-2xl border-3 text-4xl transition-all ${
                          isCounted
                            ? 'border-amber-400 bg-amber-100 shadow-[0_0_20px_rgba(250,204,21,0.6)]'
                            : 'border-slate-200 bg-white hover:border-sky-300'
                        }`}
                      >
                        <span>{question.itemEmoji}</span>
                        {isCounted && (
                          <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-amber-500 text-sm font-black text-white">
                            {countedOrder + 1}
                          </span>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            )}

            {question.kind === 'compare' && (
              <div className="grid w-full grid-cols-2 gap-4">
                {[
                  { label: '左边战队', count: question.leftCount ?? 5, color: 'bg-sky-50 border-sky-300' },
                  { label: '右边战队', count: question.rightCount ?? 7, color: 'bg-rose-50 border-rose-300' },
                ].map((side) => (
                  <div
                    key={side.label}
                    className={`rounded-2xl border-2 p-4 text-center ${side.color}`}
                  >
                    <div className="mb-2 text-base font-black text-slate-700">
                      {side.label} ({side.count})
                    </div>
                    <div className="flex flex-wrap justify-center gap-2">
                      {Array.from({ length: side.count }).map((_, i) => (
                        <span key={i} className="text-3xl">
                          {question.itemEmoji}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {question.kind === 'decompose' && (
              <div className="flex w-full flex-col items-center">
                <div className="rounded-2xl border-3 border-amber-400 bg-amber-50 px-6 py-3 text-center">
                  <div className="text-xs font-bold text-amber-700">能量总数</div>
                  <div className="text-4xl font-black text-slate-900">{question.total}</div>
                  <div className="mt-1 flex flex-wrap justify-center gap-1">
                    {Array.from({ length: question.total ?? 5 }).map((_, i) => (
                      <span
                        key={i}
                        className={`text-xl ${
                          i < (question.knownPart ?? 1) ? 'opacity-100' : 'opacity-40'
                        }`}
                      >
                        {question.itemEmoji}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="my-2 flex w-48 justify-between text-2xl font-black text-slate-400">
                  <span>↙</span>
                  <span>↘</span>
                </div>
                <div className="grid w-full max-w-md grid-cols-2 gap-4">
                  <div className="rounded-2xl border-2 border-sky-300 bg-sky-50 p-4 text-center">
                    <div className="text-xs font-bold text-sky-700">光之队长拿了</div>
                    <div className="text-3xl font-black text-sky-900">{question.knownPart}</div>
                    <div className="mt-1 flex flex-wrap justify-center gap-1">
                      {Array.from({ length: question.knownPart ?? 1 }).map((_, i) => (
                        <span key={i} className="text-xl">
                          {question.itemEmoji}
                        </span>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleTapDecomposeGem}
                    className="rounded-2xl border-3 border-dashed border-amber-500 bg-amber-50/85 p-3.5 text-center transition-transform active:scale-95 sm:p-4"
                  >
                    <div className="text-xs font-bold text-amber-700">
                      点这里分给星宝！({movedToLumi > 0 ? `已放 ${movedToLumi} 颗` : '点一点试试'})
                    </div>
                    <div className="text-3xl font-black text-amber-600 sm:text-4xl">
                      {movedToLumi > 0 ? movedToLumi : '?'}
                    </div>
                    {movedToLumi > 0 && (
                      <div className="mt-1 flex flex-wrap justify-center gap-1">
                        {Array.from({ length: movedToLumi }).map((_, i) => (
                          <span key={i} className="text-xl">
                            {question.itemEmoji}
                          </span>
                        ))}
                      </div>
                    )}
                  </button>
                </div>
              </div>
            )}

            {(question.kind === 'add_sub' || question.kind === 'make_ten') && (
              <div className="flex w-full flex-col items-center gap-4">
                <div className="flex items-center gap-3 text-4xl font-black text-slate-900">
                  <span className="rounded-2xl bg-sky-100 px-5 py-2 text-sky-800">
                    {question.operandA}
                  </span>
                  <span className="text-rose-500">{question.operator}</span>
                  <span className="rounded-2xl bg-amber-100 px-5 py-2 text-amber-800">
                    {question.operandB}
                  </span>
                  <span>=</span>
                  <span className="rounded-2xl border-2 border-dashed border-sky-400 bg-white px-5 py-2 text-sky-600">
                    ?
                  </span>
                </div>

                {question.operator === '+' ? (
                  <div className="flex flex-wrap items-center justify-center gap-4">
                    <div className="flex flex-wrap gap-1.5 rounded-2xl bg-sky-50 p-3">
                      {Array.from({ length: question.operandA ?? 2 }).map((_, i) => (
                        <span key={i} className="text-3xl">
                          {question.itemEmoji}
                        </span>
                      ))}
                    </div>
                    <span className="text-2xl font-black text-rose-500">+</span>
                    <div className="flex flex-wrap gap-1.5 rounded-2xl bg-amber-50 p-3">
                      {Array.from({ length: question.operandB ?? 1 }).map((_, i) => (
                        <span key={i} className="text-3xl">
                          {question.itemEmoji}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap justify-center gap-2.5 rounded-2xl bg-rose-50 p-4">
                    {Array.from({ length: question.operandA ?? 4 }).map((_, i) => {
                      const removed = i >= (question.operandA ?? 4) - (question.operandB ?? 1);
                      return (
                        <span
                          key={i}
                          className={`relative text-3xl transition-opacity ${
                            removed ? 'opacity-30' : 'opacity-100'
                          }`}
                        >
                          {question.itemEmoji}
                          {removed && (
                            <span className="absolute inset-0 flex items-center justify-center text-2xl font-black text-red-600">
                              ✕
                            </span>
                          )}
                        </span>
                      );
                    })}
                  </div>
                )}

                {question.kind === 'make_ten' && (
                  <div className="rounded-xl bg-indigo-50 px-4 py-2 text-sm font-bold text-indigo-700">
                    凑十法小秘诀：{question.operandA} 需要借 {10 - (question.operandA ?? 9)} 凑满 10，再加剩下的{' '}
                    {(question.operandB ?? 3) - (10 - (question.operandA ?? 9))}！
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Chunky Answer Buttons */}
          <div className="mt-4 grid grid-cols-3 gap-2.5 sm:mt-6 sm:gap-4">
            {displayOptions.map((opt) => (
              <motion.button
                key={opt}
                type="button"
                disabled={locked}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => void handleSelectOption(opt)}
                data-testid={`math-option-${opt}`}
                className={`kid-btn rounded-2xl border-3 border-sky-300 bg-gradient-to-b from-white to-sky-50 py-3.5 text-3xl font-black text-slate-900 shadow-md hover:border-amber-400 hover:bg-amber-50 disabled:opacity-60 sm:py-5 sm:text-4xl ${
                  wrongShakeOpt === opt ? 'animate-shake border-rose-400 bg-rose-50' : ''
                }`}
              >
                {opt}
              </motion.button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
