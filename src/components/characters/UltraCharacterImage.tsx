'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { LightHeroSvg, type HeroPose } from '@/components/characters/LightHeroSvg';
import { MonsterSvg } from '@/components/characters/MonsterSvg';
import { ULTRA_BY_ID } from '@/data/ultramanEncyclopedia';
import type { MonsterType } from '@/types/curriculum';

interface UltraCharacterImageProps {
  characterId: string; // e.g. 'tiga' | 'zero' | 'z' | 'taro' | 'blazar' | 'gomora' | 'baltan' | 'zetton' | 'kanegon' | 'pigmon'
  pose?: HeroPose;
  monsterMood?: 'playful' | 'dizzy' | 'captured';
  fallbackMonsterType?: MonsterType;
  customAvatar?: string;
  size?: number;
  showNameTag?: boolean;
  className?: string;
}

export function UltraCharacterImage({
  characterId,
  pose = 'idle',
  monsterMood = 'playful',
  fallbackMonsterType = 'chomp',
  customAvatar,
  size = 156,
  showNameTag = false,
  className = '',
}: UltraCharacterImageProps) {
  const entry = ULTRA_BY_ID[characterId];
  const [imgFailed, setImgFailed] = useState(false);

  const src = customAvatar || entry?.imageUrl;
  const isKaiju = entry?.kind === 'kaiju';

  useEffect(() => {
    setImgFailed(false);
  }, [characterId, src]);

  if (!src || imgFailed) {
    return isKaiju ? (
      <MonsterSvg type={fallbackMonsterType} mood={monsterMood} size={size} className={className} />
    ) : (
      <LightHeroSvg
        pose={pose}
        customAvatar={customAvatar}
        size={size}
        className={className}
      />
    );
  }

  return (
    <div
      className={`relative inline-flex flex-col items-center justify-center ${className}`}
      style={{ width: size, minHeight: size }}
    >
      {/* Glowing cosmic aura behind official cutout */}
      <div
        className={`pointer-events-none absolute inset-3 rounded-full bg-gradient-to-br opacity-35 blur-xl ${
          entry?.auraGradient ?? 'from-sky-400 to-indigo-600'
        }`}
      />

      <motion.div
        animate={
          isKaiju
            ? monsterMood === 'dizzy'
              ? { rotate: [-12, 12, -10, 0], scale: [1, 0.88, 1] }
              : { y: [0, -7, 0] }
            : pose === 'beam'
              ? { scale: [1, 1.09, 1.02], x: [0, -4, 4, 0] }
              : pose === 'cheer'
                ? { y: [0, -14, 0], rotate: [0, -4, 4, 0] }
                : { y: [0, -6, 0] }
        }
        transition={{
          duration: pose === 'beam' || monsterMood === 'dizzy' ? 0.65 : 2.8,
          repeat: pose === 'idle' && monsterMood !== 'dizzy' ? Infinity : 0,
          ease: 'easeInOut',
        }}
        className="relative z-10 flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={entry?.name ?? '奥特曼角色'}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`max-h-full max-w-full object-contain drop-shadow-[0_10px_22px_rgba(56,189,248,0.45)] ${
            customAvatar ? 'h-full w-full rounded-full border-4 border-sky-300 object-cover' : ''
          }`}
        />

        {/* Dizzy stars on Kaiju hit */}
        {isKaiju && monsterMood === 'dizzy' && (
          <span className="pointer-events-none absolute -top-2 text-3xl animate-spin">💫</span>
        )}
        {isKaiju && monsterMood === 'captured' && (
          <span className="pointer-events-none absolute -top-2 rounded-full bg-amber-400 px-2 py-0.5 text-xs font-black text-slate-950">
            ⭐ 已收服
          </span>
        )}
      </motion.div>

      {/* Authentic Specium / Zeperion Beam Flash Overlay */}
      {!isKaiju && pose === 'beam' && (
        <div className="animate-beam pointer-events-none absolute left-[55%] top-[48%] z-20 h-7 w-52 -translate-y-1/2 origin-left rounded-full bg-gradient-to-r from-white via-cyan-300 to-amber-300 shadow-[0_0_28px_#38bdf8,0_0_52px_#facc15]" />
      )}

      {showNameTag && entry && (
        <span className="relative z-10 mt-1 rounded-full bg-slate-950/80 px-3 py-0.5 text-xs font-black text-amber-200">
          {entry.name}
        </span>
      )}
    </div>
  );
}
