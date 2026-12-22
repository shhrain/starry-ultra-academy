'use client';

import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, RotateCcw } from 'lucide-react';
import { sfx } from '@/lib/audio/sfx';
import { ttsClient } from '@/lib/audio/ttsClient';

const XYLOPHONE = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25];

interface ConcreteTrayProps {
  total: number;
  knownPart: number;
  placedRight: number;
  itemEmoji: string;
  leftBoxLabel?: string;
  rightBoxLabel?: string;
  onChangePlaced: (next: number) => void;
  disabled?: boolean;
}

/**
 * Interactive Part-Whole Crystal Tray (Rechentablett / Montessori inspired).
 * Supports BOTH pointer drag into the right box AND 1-tap friendly move for 5-year-olds on iPad.
 */
export function ConcreteTray({
  total,
  knownPart,
  placedRight,
  itemEmoji,
  leftBoxLabel = '赛罗的左能量箱',
  rightBoxLabel = '星宝的右能量箱',
  onChangePlaced,
  disabled = false,
}: ConcreteTrayProps) {
  const dropZoneRef = useRef<HTMLDivElement | null>(null);
  const maxPool = Math.max(0, total - knownPart);
  const remainingInPool = Math.max(0, maxPool - placedRight);

  const addOne = () => {
    if (disabled || placedRight >= maxPool) return;
    const next = placedRight + 1;
    onChangePlaced(next);
    sfx.playPianoNote(XYLOPHONE[(next - 1) % XYLOPHONE.length]);
    void ttsClient.speakGuide(`${next}`);
  };

  const removeOne = () => {
    if (disabled || placedRight <= 0) return;
    const next = placedRight - 1;
    onChangePlaced(next);
    sfx.playTap();
  };

  const resetPool = () => {
    if (disabled) return;
    onChangePlaced(0);
    sfx.playTap();
  };

  return (
    <div className="flex w-full flex-col items-center gap-3">
      {/* Total Energy Header + Remaining Draggable Pool */}
      <div className="w-full rounded-2xl border-2 border-amber-300 bg-amber-50/90 px-4 py-3 text-center">
        <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-amber-800">
          <span className="inline-flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            能量总池（一共 {total} 颗，待分 {remainingInPool} 颗）
          </span>
          {placedRight > 0 && (
            <button
              type="button"
              onClick={resetPool}
              className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-slate-600 shadow-sm hover:bg-amber-100"
            >
              <RotateCcw className="h-3 w-3" />
              重放
            </button>
          )}
        </div>

        <div className="mt-2 flex min-h-[52px] flex-wrap items-center justify-center gap-2">
          {remainingInPool > 0 ? (
            Array.from({ length: remainingInPool }).map((_, idx) => (
              <motion.button
                key={`pool-${placedRight}-${idx}`}
                type="button"
                drag={!disabled}
                dragSnapToOrigin
                whileHover={{ scale: 1.12 }}
                whileTap={{ scale: 0.92 }}
                onClick={addOne}
                onDragEnd={(_, info) => {
                  const rect = dropZoneRef.current?.getBoundingClientRect();
                  if (!rect) return;
                  const { x, y } = info.point;
                  if (
                    x >= rect.left - 36 &&
                    x <= rect.right + 36 &&
                    y >= rect.top - 36 &&
                    y <= rect.bottom + 36
                  ) {
                    addOne();
                  }
                }}
                data-testid={`tray-crystal-${idx}`}
                aria-label="拖入或点选能量晶石"
                className="flex h-12 w-12 cursor-grab items-center justify-center rounded-2xl border-2 border-amber-400 bg-white text-2xl shadow-md active:cursor-grabbing sm:h-14 sm:w-14 sm:text-3xl"
              >
                {itemEmoji}
              </motion.button>
            ))
          ) : (
            <div className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-700">
              ✨ 全部 {total} 颗能量晶石都已经分进箱子啦！数一数右边有几颗？
            </div>
          )}
        </div>
        {remainingInPool > 0 && (
          <div className="mt-1 text-[11px] font-bold text-amber-700/85">
            👆 拖动或点一下晶石，放进右边的能量箱！
          </div>
        )}
      </div>

      {/* Part-Whole Split Arrows */}
      <div className="flex w-44 justify-between text-xl font-black text-slate-400">
        <span>↙</span>
        <span className="rounded-full bg-slate-100 px-3 py-0.5 text-sm text-slate-700">
          {total} = {knownPart} + {placedRight > 0 ? placedRight : '?'}
        </span>
        <span>↘</span>
      </div>

      {/* Left (Known) + Right (Interactive Dropzone) Boxes */}
      <div className="grid w-full grid-cols-2 gap-3 sm:gap-4">
        <div className="rounded-2xl border-2 border-sky-300 bg-sky-50 p-3.5 text-center">
          <div className="text-xs font-extrabold text-sky-700">{leftBoxLabel}</div>
          <div className="mt-0.5 text-3xl font-black text-sky-900">{knownPart}</div>
          <div className="mt-2 flex flex-wrap justify-center gap-1.5">
            {Array.from({ length: knownPart }).map((_, i) => (
              <span
                key={`left-${i}`}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-2xl shadow-sm"
              >
                {itemEmoji}
              </span>
            ))}
          </div>
        </div>

        <div
          ref={dropZoneRef}
          onClick={() => {
            if (remainingInPool > 0) addOne();
          }}
          data-testid="tray-right-box"
          className={`rounded-2xl border-3 border-dashed p-3.5 text-center transition-all ${
            placedRight === maxPool
              ? 'border-emerald-400 bg-emerald-50 shadow-[0_0_20px_rgba(52,211,153,0.3)]'
              : 'cursor-pointer border-amber-400 bg-amber-50/75 hover:bg-amber-100/70'
          }`}
        >
          <div className="text-xs font-extrabold text-amber-800">{rightBoxLabel}</div>
          <div className="mt-0.5 text-3xl font-black text-amber-600">
            {placedRight > 0 ? placedRight : '?'}
          </div>
          <div className="mt-2 flex min-h-[44px] flex-wrap justify-center gap-1.5">
            {placedRight > 0 ? (
              Array.from({ length: placedRight }).map((_, i) => (
                <motion.button
                  key={`right-${i}`}
                  type="button"
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    removeOne();
                  }}
                  title="点一下可以拿回总池"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-300 bg-white text-2xl shadow-sm"
                >
                  {itemEmoji}
                </motion.button>
              ))
            ) : (
              <span className="self-center text-xs font-bold text-amber-700/80">
                点这里或把晶石拖进来
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
