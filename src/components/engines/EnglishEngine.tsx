'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Volume2, Mic, Square, Play, RotateCcw, ArrowRight, Sparkles } from 'lucide-react';
import type { EnglishChapter } from '@/types/curriculum';
import type { EngineFinishPayload } from '@/components/engines/MathEngine';
import type { HeroPose } from '@/components/characters/LightHeroSvg';
import { UltraCharacterImage } from '@/components/characters/UltraCharacterImage';
import { ttsClient } from '@/lib/audio/ttsClient';
import { sfx } from '@/lib/audio/sfx';
import { recordQuestionOutcome } from '@/lib/db/dexie';
import { useAppStore } from '@/store/useAppStore';

type EnglishStep = 'phonics' | 'trace' | 'match';

interface EnglishEngineProps {
  chapter: EnglishChapter;
  onFinish: (result: EngineFinishPayload) => void;
}

export function EnglishEngine({ chapter, onFinish }: EnglishEngineProps) {
  const { activeProfileId, profile } = useAppStore();
  const [itemIndex, setItemIndex] = useState(0);
  const [step, setStep] = useState<EnglishStep>('phonics');
  const [heroPose, setHeroPose] = useState<HeroPose>('idle');
  const [attemptsOnMatch, setAttemptsOnMatch] = useState(0);

  // Voice recording / LAN HTTP rhythm fallback
  const [micAvailable, setMicAvailable] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [rhythmActive, setRhythmActive] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // Letter tracing canvas
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [drawnPoints, setDrawnPoints] = useState(0);

  const statsRef = useRef({
    correct: 0,
    independent: 0,
    startedAt: Date.now(),
  });

  const item = chapter.items[itemIndex];

  useEffect(() => {
    const canMic =
      typeof window !== 'undefined' &&
      Boolean(window.isSecureContext) &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== 'undefined';
    setMicAvailable(canMic);
  }, []);

  const matchOptions = useMemo(() => {
    if (!item) return [];
    const list = [
      { word: item.word, emoji: item.emoji, zhMeaning: item.zhMeaning },
      ...item.distractorWords.slice(0, 2),
    ];
    return list.sort((a, b) => a.word.localeCompare(b.word));
  }, [item]);

  useEffect(() => {
    if (!item) return;
    setHeroPose('idle');
    setRecordedUrl(null);
    setRhythmActive(false);

    if (step === 'phonics') {
      void ttsClient.speakEnglish(`${item.letter}! ${item.word}! ${item.exampleSentence}`);
    } else if (step === 'trace') {
      setDrawnPoints(0);
      void ttsClient.speakGuide(`用小手指顺着虚线画出闪亮的大写字母 ${item.letter} 吧！`);
    } else if (step === 'match') {
      setAttemptsOnMatch(0);
      void ttsClient.speakEnglish(`Find the ${item.word}! ${item.word}!`);
    }
  }, [item, step]);

  // Draw guide lines on canvas when entering trace step
  const drawLetterGuide = () => {
    const canvas = canvasRef.current;
    if (!canvas || !item) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Subtle ruled lines
    ctx.save();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(20, canvas.height * 0.5);
    ctx.lineTo(canvas.width - 20, canvas.height * 0.5);
    ctx.stroke();
    ctx.restore();

    // Dotted letter strokes
    ctx.save();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 24;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash([12, 16]);
    for (const stroke of item.traceStrokes) {
      if (stroke.length < 2) continue;
      ctx.beginPath();
      ctx.moveTo(stroke[0][0] * canvas.width, stroke[0][1] * canvas.height);
      for (let i = 1; i < stroke.length; i += 1) {
        ctx.lineTo(stroke[i][0] * canvas.width, stroke[i][1] * canvas.height);
      }
      ctx.stroke();
    }
    ctx.restore();

    // Start dots for each stroke
    item.traceStrokes.forEach((stroke, idx) => {
      if (!stroke[0]) return;
      const sx = stroke[0][0] * canvas.width;
      const sy = stroke[0][1] * canvas.height;
      ctx.save();
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(sx, sy, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(idx + 1), sx, sy);
      ctx.restore();
    });
  };

  useEffect(() => {
    if (step === 'trace') {
      drawLetterGuide();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, itemIndex]);

  if (!item) return null;

  const startRecording = async () => {
    if (!micAvailable) {
      setRhythmActive(true);
      sfx.playStarCollect();
      void ttsClient.speakEnglish(`${item.word}!`);
      window.setTimeout(() => {
        setRhythmActive(false);
        setHeroPose('cheer');
        sfx.playVictoryFanfare();
      }, 2200);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setRecordedUrl(url);
        stream.getTracks().forEach((t) => t.stop());
        setHeroPose('cheer');
        sfx.playStarCollect();
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setMicAvailable(false);
      setRhythmActive(true);
      window.setTimeout(() => setRhythmActive(false), 1800);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const getPointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handleCanvasDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pos = getPointerPos(e);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.strokeStyle = item.colorHex;
    ctx.shadowColor = '#38BDF8';
    ctx.shadowBlur = 12;
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    ctx.lineTo(pos.x + 0.5, pos.y + 0.5);
    ctx.stroke();
    ctx.restore();
    setDrawnPoints((p) => p + 1);
  };

  const handleCanvasMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    const pos = getPointerPos(e);
    ctx.save();
    ctx.fillStyle = item.colorHex;
    ctx.shadowColor = '#FACC15';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    setDrawnPoints((p) => p + 1);
  };

  const handleCanvasUp = () => {
    if (drawingRef.current) {
      drawingRef.current = false;
      sfx.playStarCollect();
    }
  };

  const handleMatchSelect = async (pickedWord: string) => {
    if (pickedWord === item.word) {
      const isIndependent = attemptsOnMatch === 0;
      statsRef.current.correct += 1;
      if (isIndependent) statsRef.current.independent += 1;

      setHeroPose('beam');
      sfx.playBeamShot();
      void ttsClient.speakEnglish(`Awesome! Zestium Beam! ${item.word}!`);

      await recordQuestionOutcome({
        profileId: activeProfileId,
        subject: 'english',
        stageId: chapter.stageId,
        chapterId: chapter.id,
        knowledgePointId: item.knowledgePointId,
        questionKey: `${chapter.id}:${item.id}`,
        monsterType: 'bubble',
        promptSnapshot: `听英语选单词：${item.word} (${item.zhMeaning})`,
        studentAnswer: pickedWord,
        correctAnswer: item.word,
        errorType: 'audio_confusion',
        isCorrect: true,
        isIndependent,
        payload: { englishItem: item },
      });

      window.setTimeout(() => {
        if (itemIndex + 1 >= chapter.items.length) {
          const durationSeconds = Math.max(
            5,
            Math.round((Date.now() - statsRef.current.startedAt) / 1000),
          );
          onFinish({
            totalQuestions: chapter.items.length,
            correctQuestions: statsRef.current.correct,
            independentQuestions: statsRef.current.independent,
            durationSeconds,
          });
        } else {
          setItemIndex((i) => i + 1);
          setStep('phonics');
        }
      }, 1200);
      return;
    }

    const nextAttempts = attemptsOnMatch + 1;
    setAttemptsOnMatch(nextAttempts);
    sfx.playMonsterEscape();

    if (nextAttempts === 1) {
      void ttsClient.speakGuide(`再仔细听一次哦！我们要找的是 ${item.zhMeaning}，${item.word}！`);
    } else {
      void ttsClient.speakGuide(`正确答案是 ${item.word}（${item.zhMeaning}）！已放进怪兽捕捉录，下次一定打败它！`);
      await recordQuestionOutcome({
        profileId: activeProfileId,
        subject: 'english',
        stageId: chapter.stageId,
        chapterId: chapter.id,
        knowledgePointId: item.knowledgePointId,
        questionKey: `${chapter.id}:${item.id}`,
        monsterType: 'bubble',
        promptSnapshot: `听英语选单词：${item.word} (${item.zhMeaning})`,
        studentAnswer: pickedWord,
        correctAnswer: item.word,
        errorType: 'audio_confusion',
        isCorrect: false,
        isIndependent: false,
        payload: { englishItem: item },
      });

      window.setTimeout(() => {
        if (itemIndex + 1 >= chapter.items.length) {
          const durationSeconds = Math.max(
            5,
            Math.round((Date.now() - statsRef.current.startedAt) / 1000),
          );
          onFinish({
            totalQuestions: chapter.items.length,
            correctQuestions: statsRef.current.correct,
            independentQuestions: statsRef.current.independent,
            durationSeconds,
          });
        } else {
          setItemIndex((i) => i + 1);
          setStep('phonics');
        }
      }, 1800);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      {/* Progress Letters */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {chapter.items.map((w, idx) => (
            <span
              key={w.id}
              className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg font-black ${
                idx < itemIndex
                  ? 'bg-amber-400 text-slate-950'
                  : idx === itemIndex
                    ? 'bg-violet-500 text-white shadow-[0_0_16px_rgba(168,85,247,0.65)]'
                    : 'bg-slate-800 text-slate-400'
              }`}
            >
              {w.letter}
            </span>
          ))}
        </div>
        <span className="rounded-full bg-slate-900/80 px-4 py-1 text-sm font-bold text-violet-200">
          {step === 'phonics' ? '1. 自然拼读与跟读' : step === 'trace' ? '2. 星光字母描红' : '3. 听音打怪兽'}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:gap-5 lg:grid-cols-12">
        {/* Left Hero Companion */}
        <div className="cosmic-card flex flex-row items-center justify-between gap-3 rounded-3xl p-3.5 sm:p-5 lg:col-span-4 lg:flex-col">
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <div className="scale-75 sm:scale-90 lg:scale-100">
              <UltraCharacterImage
                characterId="z"
                pose={heroPose}
                customAvatar={profile.customHeroAvatar}
                size={108}
                showNameTag
              />
            </div>
            <div className="hidden sm:block lg:block">
              <UltraCharacterImage
                characterId="kanegon"
                monsterMood={heroPose === 'beam' ? 'dizzy' : 'playful'}
                fallbackMonsterType="bubble"
                size={96}
                showNameTag
              />
            </div>
          </div>
          <div className="flex-1 rounded-2xl bg-slate-900/80 p-3 text-left lg:mt-3 lg:w-full lg:p-4 lg:text-center">
            <div className="text-xs font-bold text-violet-300 sm:text-sm">{item.phonicsHint}</div>
            <p className="mt-1 text-sm font-bold text-white sm:text-base">{item.exampleSentence}</p>
            <button
              type="button"
              onClick={() => void ttsClient.speakEnglish(`${item.letter}! ${item.word}! ${item.exampleSentence}`)}
              className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-violet-500/30 px-3 py-1.5 text-xs font-bold text-violet-100 sm:mt-3 sm:px-4 sm:py-2 sm:text-sm"
            >
              <Volume2 className="h-4 w-4" />
              听外教示范
            </button>
          </div>
        </div>

        {/* Right Interactive Card */}
        <div className="eye-care-paper flex flex-col items-center justify-between rounded-3xl p-4 sm:p-6 lg:col-span-8">
          {step === 'phonics' && (
            <div className="flex w-full flex-col items-center text-center">
              <div className="flex items-center gap-4 sm:gap-8">
                <button
                  type="button"
                  onClick={() => void ttsClient.speakEnglish(`${item.letter}! ${item.word}`)}
                  className="text-6xl font-black transition-transform active:scale-95 sm:text-8xl"
                  style={{ color: item.colorHex }}
                >
                  {item.letter}
                  <span className="ml-1 text-4xl opacity-80 sm:ml-2 sm:text-6xl">{item.lowercase}</span>
                </button>
                <div className="flex flex-col items-center rounded-3xl bg-violet-50 px-4 py-3 sm:px-6 sm:py-4">
                  <span className="text-5xl sm:text-6xl">{item.emoji}</span>
                  <span className="mt-1 text-2xl font-black text-slate-900 sm:text-3xl">{item.word}</span>
                  <span className="text-xs font-bold text-slate-500 sm:text-sm">{item.zhMeaning}</span>
                </div>
              </div>

              {/* Voice Read-Aloud Widget with Secure Context Awareness */}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3 rounded-2xl bg-slate-100 px-5 py-3">
                {micAvailable ? (
                  <>
                    <button
                      type="button"
                      onClick={isRecording ? stopRecording : () => void startRecording()}
                      className={`kid-btn inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-base font-black text-white ${
                        isRecording ? 'animate-pulse bg-red-500' : 'bg-violet-600'
                      }`}
                    >
                      {isRecording ? <Square className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                      {isRecording ? '点我停止录音' : '录下我的英语配音'}
                    </button>
                    {recordedUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          const audio = new Audio(recordedUrl);
                          void audio.play();
                        }}
                        className="kid-btn inline-flex items-center gap-1.5 rounded-2xl bg-emerald-500 px-5 py-3 text-base font-black text-white"
                      >
                        <Play className="h-5 w-5" />
                        听听我的声音！
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => void startRecording()}
                    className={`kid-btn inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-base font-black text-white ${
                      rhythmActive
                        ? 'animate-bounce bg-amber-500'
                        : 'bg-gradient-to-r from-violet-600 to-sky-500'
                    }`}
                  >
                    <Sparkles className="h-5 w-5" />
                    {rhythmActive ? `大声跟着读：${item.word}！` : '星光节拍跟读挑战'}
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  sfx.playTap();
                  setStep('trace');
                }}
                data-testid="en-next-trace"
                className="kid-btn mt-6 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-8 py-4 text-xl font-black text-white shadow-lg"
              >
                去画发光字母 {item.letter}！
                <ArrowRight className="h-6 w-6" />
              </button>
            </div>
          )}

          {step === 'trace' && (
            <div className="flex w-full flex-col items-center text-center">
              <div className="mb-3 text-lg font-black text-slate-800">
                顺着编号圆点，用手指画出发光字母 <span style={{ color: item.colorHex }}>{item.letter}</span>！
              </div>
              <canvas
                ref={canvasRef}
                width={320}
                height={260}
                onPointerDown={handleCanvasDown}
                onPointerMove={handleCanvasMove}
                onPointerUp={handleCanvasUp}
                onPointerCancel={handleCanvasUp}
                className="touch-canvas aspect-[320/260] w-full max-w-[320px] rounded-3xl border-4 border-violet-300 bg-white shadow-inner"
              />
              <div className="mt-5 flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setDrawnPoints(0);
                    drawLetterGuide();
                  }}
                  className="kid-btn inline-flex items-center gap-1.5 rounded-2xl bg-slate-100 px-5 py-3 text-base font-black text-slate-700"
                >
                  <RotateCcw className="h-5 w-5" />
                  重新描
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sfx.playStarCollect();
                    setStep('match');
                  }}
                  data-testid="en-next-match"
                  className="kid-btn inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-sky-500 px-7 py-3 text-lg font-black text-white"
                >
                  {drawnPoints > 8 ? '画得超棒！去打怪兽' : '描好啦，去听音配对'}
                  <ArrowRight className="h-5 w-5" />
                </button>
              </div>
            </div>
          )}

          {step === 'match' && (
            <div className="flex w-full flex-col items-center text-center">
              <button
                type="button"
                onClick={() => void ttsClient.speakEnglish(`Find the ${item.word}! ${item.word}!`)}
                className="kid-btn mb-6 inline-flex items-center gap-2 rounded-full bg-violet-100 px-6 py-3 text-xl font-black text-violet-800"
              >
                <Volume2 className="h-6 w-6" />
                听发音选卡片：{item.word}
              </button>

              <div className="grid w-full grid-cols-3 gap-2 sm:gap-4">
                {matchOptions.map((opt) => (
                  <motion.button
                    key={opt.word}
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => void handleMatchSelect(opt.word)}
                    data-testid={`en-choice-${opt.word}`}
                    className="kid-btn flex flex-col items-center gap-1.5 rounded-2xl border-3 border-violet-200 bg-white p-3 shadow-md hover:border-amber-400 hover:bg-amber-50 sm:gap-2 sm:rounded-3xl sm:p-5"
                  >
                    <span className="text-4xl sm:text-6xl">{opt.emoji}</span>
                    <span className="text-base font-black text-slate-900 sm:text-xl">{opt.word}</span>
                    <span className="text-[11px] font-bold text-slate-500 sm:text-xs">{opt.zhMeaning}</span>
                  </motion.button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
