'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Volume2, Lightbulb, Sparkles, Play, RotateCcw, ArrowRight } from 'lucide-react';
import type { LessonActivity, SubjectId } from '@/types/curriculum';
import type { ErrorType } from '@/types/learning';
import { ConcreteTray } from './ConcreteTray';
import { detectSuspectedMisTap } from '@/lib/engine/masteryEngine';
import { sfx } from '@/lib/audio/sfx';
import { ttsClient } from '@/lib/audio/ttsClient';

const XYLOPHONE = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25];

export interface ActivityCompletionEvent {
  activity: LessonActivity;
  studentAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  isIndependent: boolean;
  attemptIndex: number;
  durationMs: number;
  hintCount: number;
  replayAudioCount: number;
  suspectedMisTap: boolean;
  errorType: ErrorType;
}

interface ActivityRendererProps {
  subject: SubjectId;
  activity: LessonActivity;
  mentorMisTapComfort: string;
  onAttemptFeedback: (feedback: {
    mood: 'praise' | 'retry' | 'mis_tap' | 'reveal';
    message: string;
    isIndependent?: boolean;
  }) => void;
  onLogMisTap: (ev: ActivityCompletionEvent) => Promise<void>;
  onComplete: (ev: ActivityCompletionEvent) => Promise<void>;
}

export function ActivityRenderer({
  subject,
  activity,
  mentorMisTapComfort,
  onAttemptFeedback,
  onLogMisTap,
  onComplete,
}: ActivityRendererProps) {
  const startedAtRef = useRef(Date.now());
  const [attempts, setAttempts] = useState(0);
  const [hintCount, setHintCount] = useState(0);
  const [replayCount, setReplayCount] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [locked, setLocked] = useState(false);
  const [wrongShake, setWrongShake] = useState<string | null>(null);

  // Per-activity interactive state
  const [countedIndices, setCountedIndices] = useState<number[]>([]);
  const [placedRight, setPlacedRight] = useState(0);
  const [showPictograph, setShowPictograph] = useState(true);
  const [traceDone, setTraceDone] = useState(false);
  const [traceTip, setTraceTip] = useState('用小手指顺着金色提示描一描吧！');

  const writerRef = useRef<HTMLDivElement | null>(null);
  const writerInstanceRef = useRef<{
    animateCharacter: () => void;
    quiz: (opts?: Record<string, unknown>) => void;
  } | null>(null);

  const [shuffleSeed] = useState(() => Math.floor(Math.random() * 9999));

  // Reset state whenever activity changes
  useEffect(() => {
    startedAtRef.current = Date.now();
    setAttempts(0);
    setHintCount(0);
    setReplayCount(0);
    setShowHint(false);
    setLocked(false);
    setWrongShake(null);
    setCountedIndices([]);
    setPlacedRight(0);
    setShowPictograph(true);
    setTraceDone(false);
    setTraceTip('用小手指顺着金色提示描一描吧！');

    if (activity.kind === 'pictograph_discover') {
      void ttsClient.speakGuide(`${activity.char}，${activity.meaning}。${activity.mnemonic}`);
    } else if (activity.kind === 'hanzi_trace') {
      void ttsClient.speakGuide(`我们来用小手指描一描“${activity.char}”字吧！`);
    } else {
      void ttsClient.speakHero(activity.prompt);
    }
  }, [activity]);

  // Mount HanziWriter for trace activity
  useEffect(() => {
    if (activity.kind !== 'hanzi_trace' || !writerRef.current) return;
    let cancelled = false;
    const container = writerRef.current;
    container.innerHTML = '';

    void (async () => {
      try {
        const mod = await import('hanzi-writer');
        const HanziWriter = mod.default;
        if (cancelled || !container) return;

        const writer = HanziWriter.create(container, activity.char, {
          width: 240,
          height: 240,
          padding: 14,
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
          onCorrectStroke: () => sfx.playStarCollect(),
          onMistake: () => setTraceTip('跟着闪烁的金色笔画轻轻滑过去，你可以的！'),
          onComplete: () => {
            if (cancelled) return;
            setTraceDone(true);
            setTraceTip(`太棒啦！你亲手写出了“${activity.char}”字！`);
            sfx.playBeamShot();
            void ttsClient.speakHero(`太帅啦！你亲手点亮了汉字“${activity.char}”！`);
          },
        });
      } catch {
        setTraceTip('点“我描好啦”即可继续下一步哦！');
      }
    })();

    return () => {
      cancelled = true;
      container.innerHTML = '';
    };
  }, [activity]);

  const shuffledNumericOptions = useMemo(() => {
    if (activity.kind !== 'guided_counting' && activity.kind !== 'drag_decompose') return [];
    const arr = [...activity.options];
    let s = shuffleSeed + activity.id.length * 17;
    for (let i = arr.length - 1; i > 0; i -= 1) {
      s = (s * 9301 + 49297) % 233280;
      const j = s % (i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }, [activity, shuffleSeed]);

  const inferErrorType = (): ErrorType => {
    if (activity.kind === 'guided_counting') return 'counting_miss';
    if (activity.kind === 'drag_decompose') return 'calculation_slip';
    if (activity.kind === 'hanzi_recognize') return 'visual_confusion';
    return 'concept_gap';
  };

  const handleSelectChoice = async (studentVal: string, correctVal: string) => {
    if (locked) return;
    const durationMs = Date.now() - startedAtRef.current;
    const nextAttempt = attempts + 1;
    const isCorrect = studentVal === correctVal;

    if (isCorrect) {
      setLocked(true);
      const isIndependent = attempts === 0 && hintCount === 0;
      sfx.playBeamShot();
      onAttemptFeedback({
        mood: 'praise',
        message: isIndependent ? '独立思考一击命中！' : '动动小脑筋想通啦！',
        isIndependent,
      });
      await onComplete({
        activity,
        studentAnswer: studentVal,
        correctAnswer: correctVal,
        isCorrect: true,
        isIndependent,
        attemptIndex: nextAttempt,
        durationMs,
        hintCount,
        replayAudioCount: replayCount,
        suspectedMisTap: false,
        errorType: inferErrorType(),
      });
      return;
    }

    // Wrong tap: check suspected accidental tablet mis-tap first!
    setWrongShake(studentVal);
    window.setTimeout(() => setWrongShake(null), 460);

    const isMisTap = detectSuspectedMisTap({
      isCorrect: false,
      durationMs,
      attemptIndex: nextAttempt,
    });

    if (isMisTap) {
      sfx.playTap();
      onAttemptFeedback({
        mood: 'mis_tap',
        message: mentorMisTapComfort,
      });
      void ttsClient.speakGuide(mentorMisTapComfort);
      // Record mis-tap event without punishing mastery or advancing attempt counter!
      await onLogMisTap({
        activity,
        studentAnswer: studentVal,
        correctAnswer: correctVal,
        isCorrect: false,
        isIndependent: false,
        attemptIndex: nextAttempt,
        durationMs,
        hintCount,
        replayAudioCount: replayCount,
        suspectedMisTap: true,
        errorType: 'mis_tap',
      });
      return;
    }

    setAttempts(nextAttempt);
    sfx.playMonsterEscape();

    if (nextAttempt === 1) {
      setShowHint(true);
      onAttemptFeedback({
        mood: 'retry',
        message: activity.hint,
      });
      void ttsClient.speakGuide(activity.hint);
      return;
    }

    // 2nd real miss -> gentle reveal + log for dynamic concrete remediation
    setLocked(true);
    setShowHint(true);
    const revealMsg = `正确答案是 ${correctVal} 哦！没关系，我们等会儿换个好玩的方式再试一次！`;
    onAttemptFeedback({
      mood: 'reveal',
      message: revealMsg,
    });
    void ttsClient.speakGuide(revealMsg);

    await onComplete({
      activity,
      studentAnswer: studentVal,
      correctAnswer: correctVal,
      isCorrect: false,
      isIndependent: false,
      attemptIndex: nextAttempt,
      durationMs,
      hintCount,
      replayAudioCount: replayCount,
      suspectedMisTap: false,
      errorType: inferErrorType(),
    });
  };

  const handleManualHint = () => {
    setHintCount((c) => c + 1);
    setShowHint(true);
    sfx.playTap();
    void ttsClient.speakGuide(activity.hint);
  };

  const handleReplayPrompt = () => {
    setReplayCount((c) => c + 1);
    sfx.playTap();
    void ttsClient.speakHero(activity.prompt);
  };

  const showHintButton = activity.phase === 'practice' || attempts >= 1;

  return (
    <div className="eye-care-paper flex flex-col justify-between gap-4 rounded-3xl p-4 sm:p-6">
      {/* Top Prompt + Audio/Hint Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-sky-50/90 px-4 py-3">
        <div className="flex-1 text-base font-black leading-snug text-slate-800 sm:text-lg">
          {activity.phase === 'challenge' && (
            <span className="mr-2 inline-flex items-center rounded-full bg-amber-400 px-2.5 py-0.5 text-xs font-black text-slate-950">
              ⚡ 独立挑战
            </span>
          )}
          {activity.prompt}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleReplayPrompt}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-black text-white shadow hover:bg-sky-600 sm:text-sm"
          >
            <Volume2 className="h-4 w-4" />
            再听一遍
          </button>
          {showHintButton && (
            <button
              type="button"
              onClick={handleManualHint}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-black text-slate-950 shadow hover:bg-amber-300 sm:text-sm"
            >
              <Lightbulb className="h-4 w-4" />
              提示
            </button>
          )}
        </div>
      </div>

      {showHint && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-bold text-amber-900">
          💡 小提示：{activity.hint}
        </div>
      )}

      {/* ================= 1. GUIDED COUNTING ================= */}
      {activity.kind === 'guided_counting' && (
        <div className="flex flex-col items-center gap-5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-4 py-1 text-sm font-extrabold text-sky-700">
            <Sparkles className="h-4 w-4" />
            点一点能量晶石一起数（已数 {countedIndices.length} 颗）
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3.5 py-2">
            {Array.from({ length: activity.targetCount }).map((_, idx) => {
              const order = countedIndices.indexOf(idx);
              const counted = order !== -1;
              return (
                <motion.button
                  key={idx}
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  onClick={() => {
                    if (counted) return;
                    const next = [...countedIndices, idx];
                    setCountedIndices(next);
                    sfx.playPianoNote(XYLOPHONE[(next.length - 1) % XYLOPHONE.length]);
                    void ttsClient.speakGuide(`${next.length}`);
                  }}
                  className={`relative flex h-20 w-20 items-center justify-center rounded-2xl border-3 text-4xl transition-all ${
                    counted
                      ? 'border-amber-400 bg-amber-100 shadow-[0_0_20px_rgba(250,204,21,0.55)]'
                      : 'border-slate-200 bg-white hover:border-sky-300'
                  }`}
                >
                  <span>{activity.itemEmoji}</span>
                  {counted && (
                    <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-amber-500 text-sm font-black text-white">
                      {order + 1}
                    </span>
                  )}
                </motion.button>
              );
            })}
          </div>

          <div className="grid w-full grid-cols-3 gap-3">
            {shuffledNumericOptions.map((opt) => (
              <motion.button
                key={opt}
                type="button"
                disabled={locked}
                whileTap={{ scale: 0.94 }}
                onClick={() => void handleSelectChoice(String(opt), String(activity.answer))}
                data-testid={`activity-opt-${opt}`}
                className={`kid-btn rounded-2xl border-3 border-sky-300 bg-white py-4 text-3xl font-black text-slate-900 shadow-md hover:border-amber-400 hover:bg-amber-50 disabled:opacity-60 sm:py-5 sm:text-4xl ${
                  wrongShake === String(opt) ? 'animate-shake border-rose-400 bg-rose-50' : ''
                }`}
              >
                {opt}
              </motion.button>
            ))}
          </div>
        </div>
      )}

      {/* ================= 2. DRAG / TAP DECOMPOSE TRAY ================= */}
      {activity.kind === 'drag_decompose' && (
        <div className="flex flex-col items-center gap-4">
          <ConcreteTray
            total={activity.total}
            knownPart={activity.knownPart}
            placedRight={placedRight}
            itemEmoji={activity.itemEmoji}
            leftBoxLabel={activity.leftBoxLabel}
            rightBoxLabel={activity.rightBoxLabel}
            onChangePlaced={setPlacedRight}
            disabled={locked}
          />
          <div className="grid w-full grid-cols-3 gap-3">
            {shuffledNumericOptions.map((opt) => (
              <motion.button
                key={opt}
                type="button"
                disabled={locked}
                whileTap={{ scale: 0.94 }}
                onClick={() => void handleSelectChoice(String(opt), String(activity.answer))}
                data-testid={`activity-opt-${opt}`}
                className={`kid-btn rounded-2xl border-3 border-sky-300 bg-white py-4 text-3xl font-black text-slate-900 shadow-md hover:border-amber-400 hover:bg-amber-50 disabled:opacity-60 sm:py-5 sm:text-4xl ${
                  wrongShake === String(opt) ? 'animate-shake border-rose-400 bg-rose-50' : ''
                }`}
              >
                {opt}
              </motion.button>
            ))}
          </div>
        </div>
      )}

      {/* ================= 3. SINGLE / IMAGE CHOICE ================= */}
      {activity.kind === 'single_choice' && (
        <div className="flex flex-col items-center gap-5">
          {activity.equationText && (
            <div className="rounded-2xl bg-indigo-50 px-6 py-3 text-3xl font-black text-indigo-900 sm:text-4xl">
              {activity.equationText}
            </div>
          )}
          {activity.visualItems && activity.visualItems.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-4">
              {activity.visualItems.map((group, gIdx) => (
                <div
                  key={gIdx}
                  className="rounded-2xl border-2 border-sky-200 bg-sky-50/70 px-4 py-3 text-center"
                >
                  {group.label && (
                    <div className="mb-1 text-xs font-extrabold text-sky-700">{group.label}</div>
                  )}
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {Array.from({ length: group.count }).map((_, i) => (
                      <span key={i} className="text-3xl">
                        {group.emoji}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
          {activity.visualCaption && (
            <p className="text-sm font-bold text-slate-600">{activity.visualCaption}</p>
          )}
          <div className="grid w-full grid-cols-3 gap-3">
            {activity.options.map((opt) => (
              <motion.button
                key={opt.value}
                type="button"
                disabled={locked}
                whileTap={{ scale: 0.94 }}
                onClick={() => void handleSelectChoice(opt.value, activity.answer)}
                data-testid={`activity-opt-${opt.value}`}
                className={`kid-btn flex flex-col items-center justify-center gap-1 rounded-2xl border-3 border-sky-300 bg-white px-3 py-4 text-2xl font-black text-slate-900 shadow-md hover:border-amber-400 hover:bg-amber-50 disabled:opacity-60 sm:text-3xl ${
                  wrongShake === opt.value ? 'animate-shake border-rose-400 bg-rose-50' : ''
                }`}
              >
                {opt.emoji && <span className="text-3xl">{opt.emoji}</span>}
                <span>{opt.label}</span>
              </motion.button>
            ))}
          </div>
        </div>
      )}

      {/* ================= 4. PICTOGRAPH DISCOVER ================= */}
      {activity.kind === 'pictograph_discover' && (
        <div className="flex flex-col items-center gap-4 text-center">
          <button
            type="button"
            onClick={() => {
              setShowPictograph((v) => !v);
              sfx.playStarCollect();
              void ttsClient.speakGuide(`${activity.char}，${activity.words.join('、')}`);
            }}
            className="flex h-44 w-44 flex-col items-center justify-center rounded-3xl border-4 border-amber-300 bg-white shadow-xl transition-transform active:scale-95"
          >
            {showPictograph ? (
              <>
                <span className="text-7xl">{activity.emoji}</span>
                <span className="mt-1 text-xs font-extrabold text-amber-600">点我变身汉字！</span>
              </>
            ) : (
              <>
                <span className="text-sm font-bold text-sky-600">{activity.pinyin}</span>
                <span className="text-7xl font-black text-slate-900">{activity.char}</span>
              </>
            )}
          </button>

          <div className="max-w-md rounded-2xl bg-amber-50 px-4 py-3 text-sm font-bold text-slate-700">
            <div>{activity.mnemonic}</div>
            <div className="mt-1.5 flex flex-wrap justify-center gap-2">
              {activity.words.map((w) => (
                <span
                  key={w}
                  className="rounded-full bg-white px-3 py-1 text-xs font-black text-sky-700 shadow-sm"
                >
                  {w}
                </span>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={locked}
            data-testid="activity-discover-next"
            onClick={() => {
              setLocked(true);
              sfx.playStarCollect();
              void onComplete({
                activity,
                studentAnswer: activity.char,
                correctAnswer: activity.char,
                isCorrect: true,
                isIndependent: true,
                attemptIndex: 1,
                durationMs: Date.now() - startedAtRef.current,
                hintCount,
                replayAudioCount: replayCount,
                suspectedMisTap: false,
                errorType: 'visual_confusion',
              });
            }}
            className="kid-btn inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-300 to-sky-400 px-8 py-3.5 text-lg font-black text-slate-950 shadow-lg"
          >
            我记住「{activity.char}」啦！
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* ================= 5. HANZI RECOGNIZE ================= */}
      {activity.kind === 'hanzi_recognize' && (
        <div className="flex flex-col items-center gap-5">
          <div className="flex items-center gap-3 rounded-2xl bg-rose-50 px-5 py-3">
            <span className="text-5xl">{activity.emoji}</span>
            <div className="text-left">
              <div className="text-xs font-bold text-rose-500">
                {activity.phase === 'challenge' ? '独立听音找字' : '词语小线索'}
              </div>
              <div className="text-xl font-black text-slate-800">{activity.wordHint}</div>
            </div>
          </div>

          <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
            {activity.choices.map((ch) => (
              <motion.button
                key={ch}
                type="button"
                disabled={locked}
                whileTap={{ scale: 0.92 }}
                onClick={() => void handleSelectChoice(ch, activity.answer)}
                data-testid={`activity-opt-${ch}`}
                className={`kid-btn flex h-24 items-center justify-center rounded-2xl border-3 border-rose-200 bg-white text-5xl font-black text-slate-900 shadow-md hover:border-amber-400 hover:bg-amber-50 disabled:opacity-60 sm:h-28 ${
                  wrongShake === ch ? 'animate-shake border-rose-500 bg-rose-50' : ''
                }`}
              >
                {ch}
              </motion.button>
            ))}
          </div>
        </div>
      )}

      {/* ================= 6. HANZI TRACE ================= */}
      {activity.kind === 'hanzi_trace' && (
        <div className="flex flex-col items-center gap-3">
          <div className="text-sm font-bold text-slate-700">
            {activity.char}（{activity.pinyin}）— {traceTip}
          </div>
          <div className="relative flex items-center justify-center rounded-3xl border-4 border-amber-300 bg-white p-3 shadow-inner">
            <div ref={writerRef} className="touch-canvas h-[240px] w-[240px]" />
          </div>
          <div className="flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => writerInstanceRef.current?.animateCharacter()}
              className="kid-btn inline-flex items-center gap-1.5 rounded-xl bg-sky-100 px-4 py-2 text-sm font-black text-sky-800"
            >
              <Play className="h-4 w-4" />
              看笔顺动画
            </button>
            <button
              type="button"
              onClick={() => {
                setTraceDone(false);
                writerInstanceRef.current?.quiz();
              }}
              className="kid-btn inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-4 py-2 text-sm font-black text-slate-700"
            >
              <RotateCcw className="h-4 w-4" />
              重新描红
            </button>
            <button
              type="button"
              disabled={locked}
              data-testid="activity-trace-next"
              onClick={() => {
                setLocked(true);
                sfx.playStarCollect();
                void onComplete({
                  activity,
                  studentAnswer: activity.char,
                  correctAnswer: activity.char,
                  isCorrect: true,
                  isIndependent: traceDone,
                  attemptIndex: 1,
                  durationMs: Date.now() - startedAtRef.current,
                  hintCount,
                  replayAudioCount: replayCount,
                  suspectedMisTap: false,
                  errorType: 'operation_slip',
                });
              }}
              className="kid-btn inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-300 to-sky-400 px-6 py-2 text-base font-black text-slate-950"
            >
              {traceDone ? '描红完美完成！继续 →' : '我描好啦，继续 →'}
            </button>
          </div>
        </div>
      )}

      {/* Subtle footer badge so subject prop is used for clarity */}
      <div className="text-right text-[11px] font-bold text-slate-400">
        {subject === 'math' ? '光能算力星 · 互动课堂' : '汉字古卷星 · 互动课堂'}
      </div>
    </div>
  );
}
