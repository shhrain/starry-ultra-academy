'use client';

import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { motion } from 'framer-motion';
import { RotateCcw, ArrowLeft, Sparkles, Star } from 'lucide-react';
import { UltraCharacterImage } from '@/components/characters/UltraCharacterImage';
import { BADGE_MAP } from '@/data/badges';
import { useAppStore } from '@/store/useAppStore';

interface CelebrationModalProps {
  open: boolean;
  title: string;
  heroId?: string;
  summaryGoal?: string;
  starsEarned: 1 | 2 | 3;
  crystalsEarned: number;
  newlyUnlockedBadges: string[];
  onReplay: () => void;
  onBack: () => void;
}

export function CelebrationModal({
  open,
  title,
  heroId = 'tiga',
  summaryGoal,
  starsEarned,
  crystalsEarned,
  newlyUnlockedBadges,
  onReplay,
  onBack,
}: CelebrationModalProps) {
  const { profile } = useAppStore();

  useEffect(() => {
    if (!open) return;
    try {
      void confetti({
        particleCount: 85,
        spread: 75,
        origin: { y: 0.55 },
        colors: ['#38BDF8', '#FACC15', '#EF4444', '#A855F7', '#34D399'],
      });
    } catch {
      // Ignore in headless/non-canvas environments
    }
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.88 }}
        animate={{ opacity: 1, scale: 1 }}
        className="cosmic-card w-full max-w-lg rounded-[2rem] p-7 text-center"
      >
        <div className="mx-auto mb-2 flex justify-center">
          <UltraCharacterImage
            characterId={heroId}
            pose="beam"
            customAvatar={profile.customHeroAvatar}
            size={155}
          />
        </div>

        <h2 className="text-3xl font-black text-amber-300">光之成长达成！</h2>
        <p className="mt-1 text-base text-sky-100">{title}</p>
        {summaryGoal && (
          <div className="mt-2 rounded-2xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-100">
            🌟 今日收获：{summaryGoal}
          </div>
        )}

        {/* Stars Row */}
        <div className="my-5 flex items-center justify-center gap-3">
          {[1, 2, 3].map((idx) => {
            const lit = idx <= starsEarned;
            return (
              <motion.div
                key={idx}
                initial={{ scale: 0.7, opacity: 1 }}
                animate={{ scale: [0.7, 1.2, 1], opacity: 1 }}
                transition={{ delay: idx * 0.12, duration: 0.45 }}
              >
                <Star
                  className={`h-14 w-14 ${
                    lit
                      ? 'fill-amber-300 text-amber-400 drop-shadow-[0_0_16px_rgba(250,204,21,0.85)]'
                      : 'fill-slate-700/60 text-slate-600'
                  }`}
                />
              </motion.div>
            );
          })}
        </div>

        {/* Energy Crystals Earned */}
        <div className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full bg-sky-500/20 px-5 py-2 text-lg font-extrabold text-sky-200">
          <Sparkles className="h-5 w-5 text-amber-300" />
          获得 +{crystalsEarned} 颗光之晶石！
        </div>

        {newlyUnlockedBadges.length > 0 && (
          <div className="mb-5 rounded-2xl border border-amber-400/40 bg-amber-500/10 p-3">
            <div className="mb-1.5 text-xs font-bold text-amber-200">解锁全新英雄徽章！</div>
            <div className="flex flex-wrap justify-center gap-2">
              {newlyUnlockedBadges.map((badgeId) => {
                const badge = BADGE_MAP[badgeId];
                if (!badge) return null;
                return (
                  <span
                    key={badgeId}
                    className="inline-flex items-center gap-1.5 rounded-full bg-slate-900/90 px-3 py-1 text-sm font-bold text-amber-200"
                  >
                    <span>{badge.emoji}</span>
                    {badge.title}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onReplay}
            className="kid-btn inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-sky-400/50 bg-slate-800/90 px-5 py-3.5 text-lg font-extrabold text-sky-100 hover:bg-slate-700"
          >
            <RotateCcw className="h-5 w-5" />
            再玩一次
          </button>
          <button
            type="button"
            onClick={onBack}
            className="kid-btn inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-300 to-sky-400 px-5 py-3.5 text-lg font-black text-slate-950"
          >
            <ArrowLeft className="h-5 w-5" />
            返回星球
          </button>
        </div>
      </motion.div>
    </div>
  );
}
