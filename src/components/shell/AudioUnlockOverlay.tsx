'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Volume2 } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { UltraCharacterImage } from '@/components/characters/UltraCharacterImage';
import { StarCompanionSvg } from '@/components/characters/StarCompanionSvg';
import { sfx } from '@/lib/audio/sfx';
import { ttsClient } from '@/lib/audio/ttsClient';

export function AudioUnlockOverlay() {
  const { audioUnlocked, unlockAudio, profile, hydrated } = useAppStore();

  if (!hydrated || audioUnlocked) return null;

  const handleLaunch = () => {
    unlockAudio();
    sfx.playVictoryFanfare();
    void ttsClient.speakHero(
      `你好，${profile.nickname}！迪迦和赛罗奥特曼在星海光之学院等你啦！选一颗星球，或者去奥特曼大百科探险吧！`,
    );
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/88 p-6 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        className="cosmic-card relative flex max-w-2xl flex-col items-center rounded-[2rem] px-8 py-9 text-center"
      >
        <div className="mb-3 flex items-end justify-center gap-4">
          <UltraCharacterImage
            characterId="tiga"
            pose="cheer"
            customAvatar={profile.customHeroAvatar}
            size={155}
            showNameTag
          />
          <UltraCharacterImage characterId="zero" pose="idle" size={145} showNameTag />
          <StarCompanionSvg mood="celebrate" size={76} />
        </div>

        <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-sky-500/20 px-4 py-1 text-sm font-bold text-sky-200">
          <Sparkles className="h-4 w-4 text-amber-300" />
          星海光之学院 · Stories of the Starry Sky
        </span>

        <h1 className="mb-2 text-3xl font-black tracking-wide text-white sm:text-4xl">
          准备变身了吗，{profile.nickname}？
        </h1>
        <p className="mb-7 max-w-md text-base text-sky-100/85">
          点亮胸口的光之能量按钮，开启全程语音引导与星际魔法音效！
        </p>

        <button
          type="button"
          onClick={handleLaunch}
          data-testid="launch-academy-btn"
          className="kid-btn group inline-flex items-center gap-3 rounded-full bg-gradient-to-r from-amber-300 via-yellow-400 to-sky-400 px-10 py-5 text-2xl font-black text-slate-950 shadow-[0_0_40px_rgba(56,189,248,0.65)] hover:brightness-105"
        >
          <Volume2 className="h-7 w-7 transition-transform group-hover:scale-110" />
          点亮光之能量 · 出发！
        </button>
      </motion.div>
    </div>
  );
}
