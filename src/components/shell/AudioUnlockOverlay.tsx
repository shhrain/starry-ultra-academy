'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Volume2 } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { UltraCharacterImage } from '@/components/characters/UltraCharacterImage';
import { StarCompanionSvg } from '@/components/characters/StarCompanionSvg';
import { sfx } from '@/lib/audio/sfx';
import { ttsClient } from '@/lib/audio/ttsClient';

export function AudioUnlockOverlay() {
  const { audioUnlocked, unlockAudio, profile, hydrated } = useAppStore();

  if (!hydrated || audioUnlocked) return null;

  const handleLaunch = () => {
    // Synchronously unlock WebAudio + persistent HTMLAudio + SpeechSynthesis inside click gesture!
    sfx.unlock();
    ttsClient.unlockFromUserGesture();
    unlockAudio();
    sfx.playVictoryFanfare();
    void ttsClient.speakHero(
      `你好，${profile.nickname}！迪迦和赛罗奥特曼在星海光之学院等你啦！选一颗星球，或者去奥特曼大百科探险吧！`,
    );
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/90 p-3 backdrop-blur-md sm:p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        className="cosmic-card relative flex w-full max-w-xl flex-col items-center rounded-[1.75rem] px-5 py-6 text-center sm:rounded-[2rem] sm:px-8 sm:py-9"
      >
        <div className="mb-3 flex items-end justify-center gap-2 sm:gap-4">
          <div className="scale-75 sm:scale-100">
            <UltraCharacterImage
              characterId="tiga"
              pose="cheer"
              customAvatar={profile.customHeroAvatar}
              size={130}
              showNameTag
            />
          </div>
          <div className="scale-75 sm:scale-100">
            <UltraCharacterImage characterId="zero" pose="idle" size={122} showNameTag />
          </div>
          <div className="hidden sm:block">
            <StarCompanionSvg mood="celebrate" size={70} />
          </div>
        </div>

        <span className="mb-2 inline-flex items-center gap-2 rounded-full border border-sky-400/35 bg-sky-500/20 py-1 pl-1.5 pr-3.5 text-xs font-bold text-sky-200 sm:text-sm">
          <img
            src="/logo.png"
            alt="星海光之学院"
            width={24}
            height={24}
            className="h-6 w-6 rounded-full ring-1 ring-amber-300/60"
          />
          星海光之学院 · Stories of the Starry Sky
        </span>

        <h1 className="mb-2 text-2xl font-black tracking-wide text-white sm:text-4xl">
          准备变身了吗，{profile.nickname}？
        </h1>
        <p className="mb-5 max-w-md text-sm text-sky-100/85 sm:mb-7 sm:text-base">
          点亮胸口的光之能量按钮，开启全程语音引导与奥特曼魔法音效！
        </p>

        <button
          type="button"
          onClick={handleLaunch}
          data-testid="launch-academy-btn"
          className="kid-btn group inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-amber-300 via-yellow-400 to-sky-400 px-6 py-4 text-lg font-black text-slate-950 shadow-[0_0_40px_rgba(56,189,248,0.65)] hover:brightness-105 sm:w-auto sm:px-10 sm:py-5 sm:text-2xl"
        >
          <Volume2 className="h-6 w-6 transition-transform group-hover:scale-110 sm:h-7 sm:w-7" />
          点亮光之能量 · 出发！
        </button>
      </motion.div>
    </div>
  );
}
