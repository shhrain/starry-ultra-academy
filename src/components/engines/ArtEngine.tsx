'use client';

import React, { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { motion } from 'framer-motion';
import {
  Sparkles,
  Trash2,
  Save,
  Undo2,
  Music,
  CheckCircle2,
  Volume2,
  Wand2,
} from 'lucide-react';
import type { ArtChapter } from '@/types/curriculum';
import type { EngineFinishPayload } from '@/components/engines/MathEngine';
import {
  GUIDED_DRAWING_TEMPLATES,
  PIANO_KEYS,
  PIANO_SONGS,
} from '@/data/curriculum/art';
import { sfx } from '@/lib/audio/sfx';
import { ttsClient } from '@/lib/audio/ttsClient';
import {
  clearLessonDraft,
  getLessonDraft,
  saveArtwork,
  saveLessonDraft,
} from '@/lib/db/dexie';
import { useAppStore } from '@/store/useAppStore';

interface ArtEngineProps {
  chapter: ArtChapter;
  onFinish: (result: EngineFinishPayload) => void;
}

const BRUSH_COLORS = [
  '#EF4444',
  '#F97316',
  '#FACC15',
  '#22C55E',
  '#38BDF8',
  '#8B5CF6',
  '#EC4899',
  '#FFFFFF',
];

const STICKERS = ['🦸', '⭐', '🚀', '🪐', '🌈', '👾'];

type PrimaryColor = 'red' | 'yellow' | 'blue';

const MIX_RECIPES: Record<string, { name: string; en: string; hex: string; tip: string }> = {
  'red+yellow': {
    name: '活力橙色',
    en: 'Orange',
    hex: '#F97316',
    tip: '红色加黄色，变出了像橘子和晚霞一样的橙色！',
  },
  'blue+yellow': {
    name: '森林绿色',
    en: 'Green',
    hex: '#22C55E',
    tip: '蓝色加黄色，变出了像大树和小草一样的绿色！',
  },
  'blue+red': {
    name: '神秘紫色',
    en: 'Purple',
    hex: '#A855F7',
    tip: '红色加蓝色，变出了像星空能量一样的紫色！',
  },
  'red+red': { name: '能量红色', en: 'Red', hex: '#EF4444', tip: '浓浓的英雄红！试着混入另一种颜色看看？' },
  'yellow+yellow': { name: '星光黄色', en: 'Yellow', hex: '#FACC15', tip: '亮晶晶的星星黄！加一点红或蓝会变魔术哦！' },
  'blue+blue': { name: '海洋蓝色', en: 'Blue', hex: '#38BDF8', tip: '深邃的光之蓝！试着加一点黄或红吧！' },
};

export function ArtEngine({ chapter, onFinish }: ArtEngineProps) {
  const { activeProfileId } = useAppStore();
  const startedAtRef = useRef(Date.now());

  // Canvas states (Free & Guided)
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);
  const hueRef = useRef(0);
  const historyRef = useRef<string[]>([]);

  const [brushMode, setBrushMode] = useState<'glow' | 'rainbow' | 'normal' | 'eraser'>('glow');
  const [brushColor, setBrushColor] = useState('#38BDF8');
  const [brushSize, setBrushSize] = useState(12);
  const [activeSticker, setActiveSticker] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Guided mode state
  const availableTemplates = React.useMemo(() => {
    if (chapter.guidedTemplateIds && chapter.guidedTemplateIds.length > 0) {
      const filtered = GUIDED_DRAWING_TEMPLATES.filter((t) =>
        chapter.guidedTemplateIds!.includes(t.id),
      );
      if (filtered.length > 0) return filtered;
    }
    return GUIDED_DRAWING_TEMPLATES;
  }, [chapter.guidedTemplateIds]);

  const defaultSongIdx = React.useMemo(() => {
    if (chapter.id === 'art-s2-c1') {
      const idx = PIANO_SONGS.findIndex((s) => s.id === 'ode-to-joy');
      return idx >= 0 ? idx : PIANO_SONGS.length - 1;
    }
    return 0;
  }, [chapter.id]);

  const [templateIdx, setTemplateIdx] = useState(0);
  const [guideStepIdx, setGuideStepIdx] = useState(0);

  // Color Mix state
  const [selectedColors, setSelectedColors] = useState<PrimaryColor[]>([]);
  const [discoveredMixes, setDiscoveredMixes] = useState<string[]>([]);

  // Piano state
  const [songIdx, setSongIdx] = useState(defaultSongIdx);
  const [noteStep, setNoteStep] = useState(0);
  const [freePiano, setFreePiano] = useState(false);

  const activeTemplate = availableTemplates[templateIdx] ?? availableTemplates[0];
  const activeSong = PIANO_SONGS[songIdx] ?? PIANO_SONGS[0];

  const initCanvasSurface = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (chapter.mode === 'free') {
      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      grad.addColorStop(0, '#0F172A');
      grad.addColorStop(1, '#1E1B4B');
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = '#FFFBF2';
    }
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    historyRef.current = [canvas.toDataURL('image/png')];
  };

  useEffect(() => {
    setTemplateIdx(0);
    setGuideStepIdx(0);
    setSongIdx(defaultSongIdx);
    setNoteStep(0);
    setFreePiano(false);

    if (chapter.mode === 'free') {
      initCanvasSurface();
      void getLessonDraft(activeProfileId, chapter.id).then((draft) => {
        if (draft?.canvasDraftDataUrl && canvasRef.current) {
          const img = new Image();
          img.onload = () => {
            const ctx = canvasRef.current?.getContext('2d');
            if (ctx && canvasRef.current) {
              ctx.drawImage(img, 0, 0, canvasRef.current.width, canvasRef.current.height);
              historyRef.current = [draft.canvasDraftDataUrl!];
              setSavedNotice('✨ 已自动恢复上次未画完的草稿！');
            }
          };
          img.src = draft.canvasDraftDataUrl;
        }
      });
      void ttsClient.speakGuide('拿起魔法彩虹笔或光之贴纸，画一幅属于你的星空故事画吧！');
    } else if (chapter.mode === 'guided') {
      initCanvasSurface();
      const firstTpl = availableTemplates[0];
      if (firstTpl) {
        void ttsClient.speakGuide(firstTpl.voiceIntro);
      }
    } else if (chapter.mode === 'color-mix') {
      void ttsClient.speakGuide('欢迎来到三原色魔法实验室！点两瓶不同颜色的魔法药水倒进瓶子里试试！');
    } else if (chapter.mode === 'piano') {
      const initSong = PIANO_SONGS[defaultSongIdx] ?? PIANO_SONGS[0];
      void ttsClient.speakGuide(`跟着发亮的彩虹琴键，一起弹奏《${initSong.title}》吧！`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapter.id, chapter.mode]);

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const pos = getPos(e);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (activeSticker) {
      ctx.save();
      ctx.font = '48px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(activeSticker, pos.x, pos.y);
      ctx.restore();
      sfx.playStarCollect();
      historyRef.current.push(canvas.toDataURL('image/png'));
      return;
    }

    drawingRef.current = true;
    lastPosRef.current = pos;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !canvasRef.current || !lastPosRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    const pos = getPos(e);

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = brushMode === 'eraser' ? brushSize * 2 : brushSize;

    if (brushMode === 'eraser') {
      ctx.strokeStyle = chapter.mode === 'free' ? '#131936' : '#FFFBF2';
      ctx.shadowBlur = 0;
    } else if (brushMode === 'rainbow') {
      hueRef.current = (hueRef.current + 6) % 360;
      const col = `hsl(${hueRef.current}, 95%, 62%)`;
      ctx.strokeStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 14;
    } else if (brushMode === 'glow') {
      ctx.strokeStyle = brushColor;
      ctx.shadowColor = brushColor;
      ctx.shadowBlur = 18;
    } else {
      ctx.strokeStyle = brushColor;
      ctx.shadowBlur = 0;
    }

    ctx.beginPath();
    ctx.moveTo(lastPosRef.current.x, lastPosRef.current.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    ctx.restore();

    lastPosRef.current = pos;
  };

  const handlePointerUp = () => {
    if (!drawingRef.current || !canvasRef.current) return;
    drawingRef.current = false;
    lastPosRef.current = null;
    const snap = canvasRef.current.toDataURL('image/png');
    historyRef.current.push(snap);
    if (historyRef.current.length > 20) historyRef.current.shift();
    if (chapter.mode === 'free' || chapter.mode === 'guided') {
      void saveLessonDraft({
        id: `${activeProfileId}:${chapter.id}`,
        profileId: activeProfileId,
        chapterId: chapter.id,
        subject: 'art',
        step: 'practice',
        lessonIndex: 0,
        teachIndex: 0,
        activityIndex: 0,
        correctCount: 0,
        independentCount: 0,
        totalCompleted: 0,
        elapsedSeconds: 0,
        canvasDraftDataUrl: snap,
        updatedAt: new Date().toISOString(),
      });
    }
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    if (!canvas || historyRef.current.length <= 1) return;
    historyRef.current.pop();
    const prev = historyRef.current[historyRef.current.length - 1];
    const img = new Image();
    img.onload = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
    };
    img.src = prev;
  };

  const handleSaveCanvas = async (finishAfter: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const title =
      chapter.mode === 'guided'
        ? `简笔画·${activeTemplate.title}`
        : `我的星空涂鸦 ${new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`;
    await saveArtwork({
      profileId: activeProfileId,
      title,
      mode: chapter.mode === 'guided' ? 'guided' : 'free',
      dataUrl,
    });
    await clearLessonDraft(activeProfileId, chapter.id);
    sfx.playVictoryFanfare();
    setSavedNotice('已收藏进「我的光之基地 · 星空画廊」！');
    void ttsClient.speakHero('太惊艳啦！你的大作已经收藏进星空画廊咯！');

    if (finishAfter) {
      const durationSeconds = Math.max(8, Math.round((Date.now() - startedAtRef.current) / 1000));
      onFinish({
        totalQuestions: 1,
        correctQuestions: 1,
        independentQuestions: 1,
        durationSeconds,
      });
    }
  };

  // ---------- COLOR MIX MODE ----------
  if (chapter.mode === 'color-mix') {
    const pairKey =
      selectedColors.length === 2 ? [...selectedColors].sort().join('+') : null;
    const mixResult = pairKey ? MIX_RECIPES[pairKey] : null;

    const addPrimary = (color: PrimaryColor) => {
      sfx.playTap();
      let next: PrimaryColor[];
      if (selectedColors.length >= 2) {
        next = [color];
      } else {
        next = [...selectedColors, color];
      }
      setSelectedColors(next);

      if (next.length === 2) {
        const key = [...next].sort().join('+');
        const recipe = MIX_RECIPES[key];
        if (recipe) {
          sfx.playStarCollect();
          void ttsClient.speakGuide(`${recipe.name}，${recipe.en}！${recipe.tip}`);
          if (next[0] !== next[1] && !discoveredMixes.includes(key)) {
            setDiscoveredMixes((prev) => [...prev, key]);
            try {
              void confetti({
                particleCount: 45,
                spread: 60,
                origin: { y: 0.6 },
                colors: [recipe.hex, '#FACC15', '#FFFFFF'],
              });
            } catch {
              // Ignore
            }
          }
        }
      }
    };

    return (
      <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="cosmic-card flex flex-col items-center justify-between rounded-3xl p-6 text-center lg:col-span-5">
          <h3 className="text-2xl font-black text-amber-300">🧪 三原色能量瓶</h3>
          <p className="mt-1 text-sm text-sky-100">
            点选 2 瓶不同颜色的魔法原液，发现橙、绿、紫三种新颜色！（已发现 {discoveredMixes.length} / 3）
          </p>

          <motion.div
            animate={mixResult ? { scale: [1, 1.08, 1] } : {}}
            className="my-6 flex h-44 w-44 flex-col items-center justify-center rounded-full border-4 border-white/60 shadow-2xl transition-colors duration-500"
            style={{
              backgroundColor: mixResult
                ? mixResult.hex
                : selectedColors[0] === 'red'
                  ? '#EF4444'
                  : selectedColors[0] === 'yellow'
                    ? '#FACC15'
                    : selectedColors[0] === 'blue'
                      ? '#38BDF8'
                      : '#1E293B',
            }}
          >
            <span className="text-2xl font-black text-white drop-shadow">
              {mixResult ? mixResult.name : selectedColors.length === 1 ? '再加一瓶颜色' : '点右侧倒颜料'}
            </span>
            {mixResult && (
              <span className="mt-1 text-base font-bold text-white/95">{mixResult.en}</span>
            )}
          </motion.div>

          {mixResult && (
            <p className="mb-4 rounded-2xl bg-slate-900/70 px-4 py-2 text-sm font-bold text-amber-100">
              {mixResult.tip}
            </p>
          )}

          <button
            type="button"
            onClick={() =>
              onFinish({
                totalQuestions: 3,
                correctQuestions: Math.max(1, discoveredMixes.length),
                independentQuestions: Math.max(1, discoveredMixes.length),
                durationSeconds: Math.max(8, Math.round((Date.now() - startedAtRef.current) / 1000)),
              })
            }
            data-testid="art-colormix-finish"
            className="kid-btn inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-sky-400 py-3.5 text-lg font-black text-slate-950"
          >
            <CheckCircle2 className="h-5 w-5" />
            完成混色实验！
          </button>
        </div>

        <div className="eye-care-paper flex flex-col justify-between rounded-3xl p-6 lg:col-span-7">
          <div className="grid grid-cols-3 gap-4">
            {(
              [
                { id: 'red', label: '红 Red', hex: '#EF4444', emoji: '🍎' },
                { id: 'yellow', label: '黄 Yellow', hex: '#FACC15', emoji: '⭐' },
                { id: 'blue', label: '蓝 Blue', hex: '#38BDF8', emoji: '💧' },
              ] as const
            ).map((btn) => (
              <motion.button
                key={btn.id}
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => addPrimary(btn.id)}
                data-testid={`mix-color-${btn.id}`}
                className="kid-btn flex flex-col items-center justify-center gap-2 rounded-3xl border-4 border-white py-8 text-white shadow-lg"
                style={{ backgroundColor: btn.hex }}
              >
                <span className="text-5xl">{btn.emoji}</span>
                <span className="text-xl font-black drop-shadow">{btn.label}</span>
              </motion.button>
            ))}
          </div>

          <div className="mt-6 rounded-2xl bg-amber-50 p-4">
            <div className="mb-2 text-sm font-black text-slate-700">已点亮的魔法色彩图鉴：</div>
            <div className="grid grid-cols-3 gap-3">
              {(['red+yellow', 'blue+yellow', 'blue+red'] as const).map((key) => {
                const discovered = discoveredMixes.includes(key);
                const info = MIX_RECIPES[key];
                return (
                  <div
                    key={key}
                    className={`flex items-center justify-center gap-2 rounded-xl border-2 py-3 text-sm font-black ${
                      discovered ? 'border-transparent text-white' : 'border-dashed border-slate-300 text-slate-400'
                    }`}
                    style={discovered ? { backgroundColor: info.hex } : undefined}
                  >
                    {discovered ? `✨ ${info.name}` : '❓ 待发现'}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---------- PIANO MODE ----------
  if (chapter.mode === 'piano') {
    const targetNote = !freePiano ? activeSong.notes[noteStep] : null;

    const pressKey = (idx: number) => {
      const key = PIANO_KEYS[idx];
      sfx.playPianoNote(key.freq);
      if (!freePiano && targetNote && targetNote.noteIndex === idx) {
        if (noteStep + 1 >= activeSong.notes.length) {
          sfx.playVictoryFanfare();
          try {
            void confetti({
              particleCount: 55,
              spread: 75,
              origin: { y: 0.6 },
              colors: ['#FACC15', '#38BDF8', '#34D399', '#F472B6'],
            });
          } catch {
            // Ignore
          }
          void ttsClient.speakHero(`太棒啦！你完整弹奏了《${activeSong.title}》！小小星光音乐家！`);
          setNoteStep(0);
          onFinish({
            totalQuestions: 1,
            correctQuestions: 1,
            independentQuestions: 1,
            durationSeconds: Math.max(8, Math.round((Date.now() - startedAtRef.current) / 1000)),
          });
        } else {
          setNoteStep((s) => s + 1);
        }
      }
    };

    return (
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
        <div className="cosmic-card flex flex-wrap items-center justify-between gap-3 rounded-3xl p-5">
          <div className="flex items-center gap-3">
            <Music className="h-7 w-7 text-amber-300" />
            <div>
              <div className="text-xl font-black text-white">发光星光小钢琴</div>
              <div className="text-sm text-sky-200">
                {freePiano
                  ? '自由弹奏模式：点一点彩虹琴键听听高低音变化！'
                  : `跟着发光圆点弹奏：${activeSong.title}（第 ${noteStep + 1} / ${activeSong.notes.length} 音）`}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {PIANO_SONGS.map((song, i) => (
              <button
                key={song.id}
                type="button"
                onClick={() => {
                  setFreePiano(false);
                  setSongIdx(i);
                  setNoteStep(0);
                }}
                className={`kid-btn rounded-2xl px-4 py-2 text-sm font-black ${
                  !freePiano && songIdx === i
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-800 text-sky-100'
                }`}
              >
                {song.emoji} {song.title}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setFreePiano((f) => !f)}
              className={`kid-btn rounded-2xl px-4 py-2 text-sm font-black ${
                freePiano ? 'bg-emerald-400 text-slate-950' : 'bg-slate-800 text-sky-100'
              }`}
            >
              🎹 自由演奏
            </button>
          </div>
        </div>

        {/* Lyric strip */}
        {!freePiano && (
          <div className="flex flex-wrap justify-center gap-2 rounded-2xl bg-slate-900/75 p-4">
            {activeSong.notes.map((n, i) => (
              <span
                key={i}
                className={`rounded-xl px-3 py-1.5 text-lg font-black transition-all ${
                  i < noteStep
                    ? 'bg-emerald-500/30 text-emerald-200'
                    : i === noteStep
                      ? 'scale-110 bg-amber-400 text-slate-950 shadow-[0_0_16px_#facc15]'
                      : 'bg-slate-800 text-slate-400'
                }`}
              >
                {n.lyric}
              </span>
            ))}
          </div>
        )}

        {/* 8 Rainbow Piano Keys */}
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8 sm:gap-3">
          {PIANO_KEYS.map((key, idx) => {
            const isTarget = !freePiano && targetNote?.noteIndex === idx;
            return (
              <motion.button
                key={key.note}
                type="button"
                whileTap={{ scale: 0.94, y: 6 }}
                onPointerDown={() => pressKey(idx)}
                data-testid={`piano-key-${idx}`}
                className={`relative flex h-28 flex-col items-center justify-end rounded-2xl border-3 pb-3 text-white shadow-xl transition-all sm:h-52 sm:rounded-3xl sm:border-4 sm:pb-5 ${
                  isTarget
                    ? 'scale-105 border-white shadow-[0_0_32px_rgba(250,204,21,0.95)]'
                    : 'border-white/35 opacity-90'
                }`}
                style={{ backgroundColor: key.color }}
              >
                {isTarget && (
                  <span className="absolute top-2 animate-bounce text-xl sm:top-4 sm:text-3xl">⭐</span>
                )}
                <span className="text-sm font-black drop-shadow sm:text-xl">{key.label}</span>
              </motion.button>
            );
          })}
        </div>
      </div>
    );
  }

  // ---------- FREE DRAWING & GUIDED DRAWING MODE ----------
  return (
    <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Tools Panel (Below canvas on mobile so child draws immediately; Left on tablet/desktop) */}
      <div className="cosmic-card order-2 flex flex-col justify-between gap-3.5 rounded-3xl p-4 lg:order-1 lg:col-span-4 lg:gap-4">
        {chapter.mode === 'guided' && (
          <div className="rounded-2xl bg-slate-900/80 p-3">
            <div className="mb-2 text-xs font-bold text-amber-300">选择简笔画主题</div>
            <div className="flex flex-wrap gap-2">
              {availableTemplates.map((tpl, idx) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    setTemplateIdx(idx);
                    setGuideStepIdx(0);
                    initCanvasSurface();
                    void ttsClient.speakGuide(tpl.voiceIntro);
                  }}
                  className={`rounded-xl px-3 py-1.5 text-sm font-bold ${
                    templateIdx === idx
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800 text-sky-100'
                  }`}
                >
                  {tpl.emoji} {tpl.title}
                </button>
              ))}
            </div>
            <div className="mt-3 rounded-xl bg-sky-950/80 p-3 text-sm font-bold text-sky-100">
              {activeTemplate.steps[guideStepIdx]?.instruction}
            </div>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() =>
                  void ttsClient.speakGuide(activeTemplate.steps[guideStepIdx]?.instruction ?? '')
                }
                className="flex-1 rounded-xl bg-sky-500/25 py-2 text-xs font-bold text-sky-200"
              >
                <Volume2 className="mr-1 inline h-4 w-4" />
                听步骤
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = Math.min(activeTemplate.steps.length - 1, guideStepIdx + 1);
                  setGuideStepIdx(next);
                  sfx.playStarCollect();
                  void ttsClient.speakGuide(activeTemplate.steps[next]?.instruction ?? '');
                }}
                className="flex-1 rounded-xl bg-amber-400 py-2 text-xs font-black text-slate-950"
              >
                下一步 ({guideStepIdx + 1}/{activeTemplate.steps.length})
              </button>
            </div>
          </div>
        )}

        {/* Brush Style */}
        <div>
          <div className="mb-2 text-xs font-bold text-sky-300">魔法画笔</div>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'glow', label: '✨ 荧光笔' },
                { id: 'rainbow', label: '🌈 彩虹笔' },
                { id: 'normal', label: '🖍️ 彩笔' },
                { id: 'eraser', label: '🧽 橡皮擦' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setActiveSticker(null);
                  setBrushMode(m.id);
                }}
                className={`rounded-xl py-2.5 text-sm font-black ${
                  !activeSticker && brushMode === m.id
                    ? 'bg-sky-400 text-slate-950'
                    : 'bg-slate-800/90 text-slate-200'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Colors */}
        <div>
          <div className="mb-2 text-xs font-bold text-sky-300">调色盘 & 笔触大小</div>
          <div className="grid grid-cols-8 gap-1.5 sm:flex sm:flex-wrap sm:gap-2">
            {BRUSH_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => {
                  setActiveSticker(null);
                  setBrushColor(hex);
                  if (brushMode === 'eraser') setBrushMode('glow');
                }}
                className={`aspect-square w-full rounded-full border-3 sm:h-9 sm:w-9 ${
                  brushColor === hex && !activeSticker ? 'scale-110 border-amber-300' : 'border-white/30'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
          <div className="mt-2.5 flex gap-2">
            {[
              { size: 6, label: '细' },
              { size: 12, label: '中' },
              { size: 22, label: '粗' },
            ].map((s) => (
              <button
                key={s.size}
                type="button"
                onClick={() => setBrushSize(s.size)}
                className={`flex-1 rounded-xl py-1.5 text-xs font-bold ${
                  brushSize === s.size ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Space Stickers */}
        <div>
          <div className="mb-2 text-xs font-bold text-sky-300">光之贴纸印章（点选后点画布）</div>
          <div className="grid grid-cols-6 gap-1.5">
            {STICKERS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setActiveSticker(activeSticker === st ? null : st)}
                className={`flex h-10 items-center justify-center rounded-xl text-2xl ${
                  activeSticker === st ? 'bg-amber-400 scale-105' : 'bg-slate-800'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleUndo}
              className="kid-btn inline-flex items-center justify-center gap-1 rounded-xl bg-slate-800 py-2.5 text-sm font-bold text-slate-100"
            >
              <Undo2 className="h-4 w-4" />
              撤销
            </button>
            <button
              type="button"
              onClick={initCanvasSurface}
              className="kid-btn inline-flex items-center justify-center gap-1 rounded-xl bg-slate-800 py-2.5 text-sm font-bold text-rose-300"
            >
              <Trash2 className="h-4 w-4" />
              清空画布
            </button>
          </div>
          <button
            type="button"
            onClick={() => void handleSaveCanvas(true)}
            data-testid="art-save-finish"
            className="kid-btn inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-300 to-sky-400 py-3.5 text-base font-black text-slate-950"
          >
            <Save className="h-5 w-5" />
            保存作品并完成任务！
          </button>
          {savedNotice && (
            <div className="text-center text-xs font-bold text-emerald-300">{savedNotice}</div>
          )}
        </div>
      </div>

      {/* Large Touch Canvas (First on mobile!) */}
      <div className="relative order-1 flex items-center justify-center overflow-hidden rounded-3xl border-4 border-sky-400/40 bg-slate-950 p-2 lg:order-2 lg:col-span-8">
        <div className="relative aspect-[4/3] w-full max-w-[700px]">
          <canvas
            ref={canvasRef}
            width={520}
            height={440}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="touch-canvas h-full w-full rounded-2xl shadow-2xl"
          />
          {chapter.mode === 'guided' && (
            <svg
              viewBox="0 0 520 440"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              {activeTemplate.steps.slice(0, guideStepIdx + 1).map((st, idx) => (
                <path
                  key={idx}
                  d={st.svgPath}
                  fill="none"
                  stroke={st.strokeColor}
                  strokeWidth={idx === guideStepIdx ? 6 : 3}
                  strokeDasharray={idx === guideStepIdx ? '12 10' : '6 8'}
                  opacity={idx === guideStepIdx ? 0.85 : 0.35}
                />
              ))}
            </svg>
          )}
          {activeSticker && (
            <div className="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-amber-400/90 px-3 py-1 text-xs font-black text-slate-950">
              <Wand2 className="h-3.5 w-3.5" />
              贴纸模式：{activeSticker}
            </div>
          )}
          {brushMode === 'rainbow' && !activeSticker && (
            <div className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-slate-900/75 px-3 py-1 text-xs font-bold text-amber-200">
              <Sparkles className="h-3.5 w-3.5" />
              彩虹星光笔
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
