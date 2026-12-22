'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Volume2, Play, RotateCcw, ArrowRight, Sparkles } from 'lucide-react';
import type { ChineseChapter } from '@/types/curriculum';
import type { EngineFinishPayload } from '@/components/engines/MathEngine';
import type { HeroPose } from '@/components/characters/LightHeroSvg';
import { UltraCharacterImage } from '@/components/characters/UltraCharacterImage';
import { ttsClient } from '@/lib/audio/ttsClient';
import { sfx } from '@/lib/audio/sfx';
import { recordQuestionOutcome } from '@/lib/db/dexie';
import { useAppStore } from '@/store/useAppStore';

type ChineseStep = 'discover' | 'recognize' | 'trace';

interface ChineseEngineProps {
  chapter: ChineseChapter;
  onFinish: (result: EngineFinishPayload) => void;
}

export function ChineseEngine({ chapter, onFinish }: ChineseEngineProps) {
  const { activeProfileId, profile } = useAppStore();
  const [itemIndex, setItemIndex] = useState(0);
  const [step, setStep] = useState<ChineseStep>('discover');
  const [heroPose, setHeroPose] = useState<HeroPose>('idle');
  const [showPictographMode, setShowPictographMode] = useState(true);
  const [wrongCharShake, setWrongCharShake] = useState<string | null>(null);
  const [attemptsOnRecog, setAttemptsOnRecog] = useState(0);
  const [traceDone, setTraceDone] = useState(false);
  const [traceMessage, setTraceMessage] = useState('用小手指顺着发光提示描一描吧！');

  const writerContainerRef = useRef<HTMLDivElement | null>(null);
  const writerInstanceRef = useRef<{
    animateCharacter: () => void;
    quiz: (opts?: Record<string, unknown>) => void;
  } | null>(null);

  const statsRef = useRef({
    correct: 0,
    independent: 0,
    startedAt: Date.now(),
  });

  const item = chapter.items[itemIndex];

  const recogChoices = useMemo(() => {
    if (!item) return [];
    const list = [item.char, ...item.distractors.slice(0, 3)];
    // Deterministic shuffle per character so React hydration & testing stay stable
    return list.sort((a, b) => a.charCodeAt(0) - b.charCodeAt(0));
  }, [item]);

  useEffect(() => {
    if (!item) return;
    setHeroPose('idle');
    if (step === 'discover') {
      void ttsClient.speakGuide(`${item.char}，${item.meaning}。${item.mnemonic}`);
    } else if (step === 'recognize') {
      setAttemptsOnRecog(0);
      void ttsClient.speakHero(`快帮我找一找，哪一颗星星上写着“${item.char}”？${item.words[0]}的${item.char}！`);
    } else if (step === 'trace') {
      setTraceDone(false);
      setTraceMessage(`小手指来描一描“${item.char}”字吧！可以先点“看笔顺”看动画哦。`);
      void ttsClient.speakGuide(`我们来用小手指描一描“${item.char}”字吧！`);
    }
  }, [item, step]);

  // Mount HanziWriter cleanly when in 'trace' step
  useEffect(() => {
    if (step !== 'trace' || !item || !writerContainerRef.current) return;
    let cancelled = false;
    const container = writerContainerRef.current;
    container.innerHTML = '';

    void (async () => {
      try {
        const HanziWriterMod = await import('hanzi-writer');
        const HanziWriter = HanziWriterMod.default;
        if (cancelled || !container) return;

        const writer = HanziWriter.create(container, item.char, {
          width: 260,
          height: 260,
          padding: 16,
          showOutline: true,
          showCharacter: false,
          strokeColor: '#0F172A',
          outlineColor: '#CBD5E1',
          drawingColor: '#0284C7',
          drawingWidth: 18,
          highlightColor: '#F59E0B',
          showHintAfterMisses: 1,
          leniency: 1.85,
          charDataLoader: async (char: string) => {
            const res = await fetch(`/api/hanzi/${encodeURIComponent(char)}`);
            if (!res.ok) throw new Error('Local hanzi data unavailable');
            return res.json();
          },
        });

        writerInstanceRef.current = writer as unknown as {
          animateCharacter: () => void;
          quiz: (opts?: Record<string, unknown>) => void;
        };

        writer.quiz({
          markStrokeCorrectAfterMisses: 3,
          onCorrectStroke: () => {
            sfx.playStarCollect();
          },
          onMistake: () => {
            setTraceMessage('轻轻跟着闪烁的金色笔画走哦，你可以的！');
          },
          onComplete: () => {
            if (cancelled) return;
            setTraceDone(true);
            setHeroPose('beam');
            setTraceMessage(`太帅啦！你亲手点亮了汉字“${item.char}”！`);
            sfx.playBeamShot();
            void ttsClient.speakHero(`太棒啦！你写出了闪闪发光的“${item.char}”字！`);
          },
        });
      } catch {
        setTraceMessage(`手指在心里比划一下“${item.char}”字，然后点击完成继续吧！`);
        setTraceDone(true);
      }
    })();

    return () => {
      cancelled = true;
      writerInstanceRef.current = null;
      container.innerHTML = '';
    };
  }, [step, item]);

  if (!item) return null;

  const handleRecogSelect = async (picked: string) => {
    if (picked === item.char) {
      const isIndependent = attemptsOnRecog === 0;
      statsRef.current.correct += 1;
      if (isIndependent) statsRef.current.independent += 1;

      setHeroPose('beam');
      sfx.playBeamShot();
      void ttsClient.speakHero(`答对啦！迪迦奥特曼发射哉佩利敖光线！这就是“${item.char}”！接下来一起描红吧！`);

      await recordQuestionOutcome({
        profileId: activeProfileId,
        subject: 'chinese',
        stageId: chapter.stageId,
        chapterId: chapter.id,
        knowledgePointId: item.knowledgePointId,
        questionKey: `${chapter.id}:${item.id}`,
        monsterType: 'foggy',
        promptSnapshot: `听音找汉字：${item.char} (${item.words[0]})`,
        studentAnswer: picked,
        correctAnswer: item.char,
        errorType: 'visual_confusion',
        isCorrect: true,
        isIndependent,
        payload: { charItem: item },
      });

      window.setTimeout(() => setStep('trace'), 1100);
      return;
    }

    const nextAttempts = attemptsOnRecog + 1;
    setAttemptsOnRecog(nextAttempts);
    setWrongCharShake(picked);
    window.setTimeout(() => setWrongCharShake(null), 460);
    sfx.playMonsterEscape();

    if (nextAttempts === 1) {
      void ttsClient.speakGuide(
        `你点的是“${picked}”哦！我们要找的是“${item.char}”，记住口诀：${item.mnemonic}`,
        { instant: true },
      );
    } else {
      void ttsClient.speakGuide(`这个是“${picked}”，我们要找的“${item.char}”先记到怪兽捕捉录里，我们先去描红记住它！`);
      await recordQuestionOutcome({
        profileId: activeProfileId,
        subject: 'chinese',
        stageId: chapter.stageId,
        chapterId: chapter.id,
        knowledgePointId: item.knowledgePointId,
        questionKey: `${chapter.id}:${item.id}`,
        monsterType: 'foggy',
        promptSnapshot: `听音找汉字：${item.char} (${item.words[0]})`,
        studentAnswer: picked,
        correctAnswer: item.char,
        errorType: 'visual_confusion',
        isCorrect: false,
        isIndependent: false,
        payload: { charItem: item },
      });
      window.setTimeout(() => setStep('trace'), 1500);
    }
  };

  const handleNextChar = () => {
    if (itemIndex + 1 >= chapter.items.length) {
      const durationSeconds = Math.max(5, Math.round((Date.now() - statsRef.current.startedAt) / 1000));
      onFinish({
        totalQuestions: chapter.items.length,
        correctQuestions: statsRef.current.correct,
        independentQuestions: statsRef.current.independent,
        durationSeconds,
      });
    } else {
      setItemIndex((i) => i + 1);
      setStep('discover');
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      {/* Character Progress Bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {chapter.items.map((c, idx) => (
            <span
              key={c.id}
              className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg font-black ${
                idx < itemIndex
                  ? 'bg-amber-400 text-slate-950'
                  : idx === itemIndex
                    ? 'bg-rose-500 text-white shadow-[0_0_16px_rgba(244,63,94,0.65)]'
                    : 'bg-slate-800 text-slate-400'
              }`}
            >
              {c.char}
            </span>
          ))}
        </div>
        <div className="rounded-full bg-slate-900/80 px-4 py-1 text-sm font-bold text-rose-200">
          {step === 'discover' ? '1. 看象形学汉字' : step === 'recognize' ? '2. 听音捉汉字' : '3. 手指趣味描红'}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:gap-5 lg:grid-cols-12">
        {/* Left Hero Companion */}
        <div className="cosmic-card flex flex-row items-center justify-between gap-3 rounded-3xl p-3.5 sm:p-5 lg:col-span-4 lg:flex-col">
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <div className="scale-75 sm:scale-90 lg:scale-100">
              <UltraCharacterImage
                characterId="tiga"
                pose={heroPose}
                customAvatar={profile.customHeroAvatar}
                size={108}
                showNameTag
              />
            </div>
            <div className="hidden sm:block lg:block">
              <UltraCharacterImage
                characterId="zetton"
                monsterMood={heroPose === 'beam' ? 'dizzy' : 'playful'}
                fallbackMonsterType="foggy"
                size={96}
                showNameTag
              />
            </div>
          </div>
          <div className="flex-1 rounded-2xl bg-slate-900/80 p-3 text-left lg:mt-3 lg:w-full lg:p-4 lg:text-center">
            <div className="text-xs font-bold text-amber-300 sm:text-sm">汉字口诀</div>
            <p className="mt-1 text-sm leading-snug text-white sm:text-base">{item.mnemonic}</p>
            <button
              type="button"
              onClick={() => void ttsClient.speakGuide(`${item.char}，${item.words.join('、')}。${item.sentence}`)}
              className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-rose-500/25 px-3 py-1.5 text-xs font-bold text-rose-100 sm:mt-3 sm:px-4 sm:py-2 sm:text-sm"
            >
              <Volume2 className="h-4 w-4" />
              听读与造句
            </button>
          </div>
        </div>

        {/* Right Warm Eye-care Paper Workspace */}
        <div className="eye-care-paper flex flex-col items-center justify-between rounded-3xl p-4 sm:p-6 lg:col-span-8">
          {step === 'discover' && (
            <div className="flex w-full flex-col items-center text-center">
              {/* Hongen-style Interactive Pictograph <-> Character Flip Card */}
              <button
                type="button"
                onClick={() => {
                  sfx.playStarCollect();
                  setShowPictographMode((v) => !v);
                  void ttsClient.speakGuide(`${item.char}，${item.meaning}！`, { instant: true });
                }}
                className="group flex items-center gap-5 rounded-3xl border-3 border-amber-300 bg-gradient-to-b from-amber-50 to-white px-6 py-4 shadow-md transition-transform active:scale-95 sm:gap-8 sm:px-8 sm:py-5"
              >
                <div className="flex h-24 w-24 flex-col items-center justify-center rounded-3xl bg-amber-100 text-5xl shadow-inner sm:h-32 sm:w-32 sm:text-7xl">
                  <span>{item.emoji}</span>
                  <span className="mt-0.5 text-[10px] font-black text-amber-700">
                    {showPictographMode ? '点我变身' : '象形画'}
                  </span>
                </div>
                <span className="text-2xl font-black text-amber-400">⇄</span>
                <div className="flex flex-col items-center">
                  <span className="text-lg font-bold text-rose-500 sm:text-xl">{item.pinyin}</span>
                  <span className="text-7xl font-black text-slate-900 sm:text-8xl">
                    {item.char}
                  </span>
                  <span className="mt-1 text-sm font-bold text-slate-600 sm:text-base">{item.meaning}</span>
                </div>
              </button>

              <div className="mt-4 flex flex-wrap justify-center gap-2 sm:mt-6 sm:gap-3">
                {item.words.map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => {
                      sfx.playTap();
                      void ttsClient.speakGuide(w, { instant: true });
                    }}
                    className="kid-btn rounded-2xl border-2 border-rose-200 bg-rose-50 px-3.5 py-2 text-base font-black text-rose-700 hover:bg-rose-100 sm:px-5 sm:py-2.5 sm:text-xl"
                  >
                    🔊 {w}
                  </button>
                ))}
              </div>

              <p className="mt-4 rounded-xl bg-amber-50 px-4 py-2 text-base font-bold text-slate-700">
                “{item.sentence}”
              </p>

              <button
                type="button"
                onClick={() => {
                  sfx.playTap();
                  setStep('recognize');
                }}
                data-testid="cn-next-recognize"
                className="kid-btn mt-6 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-rose-500 to-amber-500 px-8 py-4 text-xl font-black text-white shadow-lg"
              >
                去捉汉字小怪兽！
                <ArrowRight className="h-6 w-6" />
              </button>
            </div>
          )}

          {step === 'recognize' && (
            <div className="flex w-full flex-col items-center text-center">
              <div className="mb-2 text-lg font-extrabold text-slate-700">
                听声音，点出正确的汉字！
              </div>
              <button
                type="button"
                onClick={() => void ttsClient.speakHero(`请找出“${item.char}”，${item.words[0]}的${item.char}！`)}
                className="kid-btn mb-6 inline-flex items-center gap-2 rounded-full bg-sky-100 px-6 py-3 text-lg font-black text-sky-800"
              >
                <Volume2 className="h-6 w-6" />
                点击再听一次（{item.meaning} {item.emoji}）
              </button>

              <div className="grid w-full max-w-lg grid-cols-2 gap-4">
                {recogChoices.map((ch) => (
                  <motion.button
                    key={ch}
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => void handleRecogSelect(ch)}
                    data-testid={`cn-choice-${ch}`}
                    className={`kid-btn rounded-3xl border-3 border-amber-300 bg-white py-6 text-6xl font-black text-slate-900 shadow-md hover:border-rose-400 hover:bg-rose-50 ${
                      wrongCharShake === ch ? 'animate-shake border-rose-500 bg-rose-100' : ''
                    }`}
                  >
                    {ch}
                  </motion.button>
                ))}
              </div>
            </div>
          )}

          {step === 'trace' && (
            <div className="flex w-full flex-col items-center text-center">
              <div className="mb-2 flex items-center gap-2 text-lg font-extrabold text-slate-800">
                <Sparkles className="h-5 w-5 text-amber-500" />
                大画布手指描红：「{item.char}」({item.pinyin})
              </div>
              <p className="mb-3 text-sm font-bold text-sky-700">{traceMessage}</p>

              {/* Mi-Zi-Ge (Rice Grid) Tracing Canvas */}
              <div className="touch-canvas relative flex h-[272px] w-[272px] items-center justify-center rounded-3xl border-4 border-rose-300 bg-[#FFFDF7] shadow-inner">
                <svg
                  className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
                  viewBox="0 0 260 260"
                >
                  <line x1="130" y1="0" x2="130" y2="260" stroke="#F43F5E" strokeDasharray="6 6" />
                  <line x1="0" y1="130" x2="260" y2="130" stroke="#F43F5E" strokeDasharray="6 6" />
                  <line x1="0" y1="0" x2="260" y2="260" stroke="#FDA4AF" strokeDasharray="6 6" />
                  <line x1="260" y1="0" x2="0" y2="260" stroke="#FDA4AF" strokeDasharray="6 6" />
                </svg>
                <div ref={writerContainerRef} className="relative z-10 h-[260px] w-[260px]" />
              </div>

              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => writerInstanceRef.current?.animateCharacter()}
                  className="kid-btn inline-flex items-center gap-1.5 rounded-2xl bg-sky-100 px-5 py-3 text-base font-black text-sky-800"
                >
                  <Play className="h-5 w-5" />
                  看笔顺动画
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTraceDone(false);
                    writerInstanceRef.current?.quiz();
                  }}
                  className="kid-btn inline-flex items-center gap-1.5 rounded-2xl bg-slate-100 px-5 py-3 text-base font-black text-slate-700"
                >
                  <RotateCcw className="h-5 w-5" />
                  重新描一遍
                </button>
                <button
                  type="button"
                  onClick={handleNextChar}
                  data-testid="cn-trace-continue"
                  className={`kid-btn inline-flex items-center gap-2 rounded-2xl px-7 py-3 text-lg font-black text-white shadow-md ${
                    traceDone
                      ? 'bg-gradient-to-r from-emerald-500 to-sky-500'
                      : 'bg-gradient-to-r from-amber-500 to-rose-500'
                  }`}
                >
                  {itemIndex + 1 >= chapter.items.length ? '完成本章任务！' : '下一个汉字'}
                  <ArrowRight className="h-5 w-5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
