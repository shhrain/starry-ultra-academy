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

      {/* Multi-layered Specium / Zeperion Inline Battle Beam Overlay */}
      {!isKaiju && pose === 'beam' && (
        <div className="pointer-events-none absolute left-[52%] top-[46%] z-20 -translate-y-1/2">
          {/* Glowing charge ring at hands */}
          <span
            className="absolute -left-4 top-1/2 h-12 w-12 -translate-y-1/2 animate-ping rounded-full opacity-75"
            style={{
              background: `radial-gradient(circle, #ffffff 0%, ${entry?.accentHex ?? '#38BDF8'} 55%, transparent 100%)`,
            }}
          />
          {/* Volumetric outer plasma + bright white core + animated wave */}
          <svg
            width="230"
            height="64"
            viewBox="0 0 230 64"
            className="animate-beam origin-left overflow-visible"
          >
            <defs>
              <linearGradient id={`beam-outer-${characterId}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="35%" stopColor={entry?.accentHex ?? '#38BDF8'} />
                <stop offset="100%" stopColor="#FDE047" />
              </linearGradient>
              <filter id={`beam-glow-${characterId}`} x="-20%" y="-60%" width="140%" height="220%">
                <feGaussianBlur stdDeviation="5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <polygon
              points="0,24 224,8 224,56 0,40"
              fill={`url(#beam-outer-${characterId})`}
              opacity="0.82"
              filter={`url(#beam-glow-${characterId})`}
            />
            <polygon points="0,29 228,22 228,42 0,35" fill="#FFFFFF" />
            <ellipse cx="64" cy="32" rx="6" ry="20" fill="none" stroke="#FEF08A" strokeWidth="3" opacity="0.9" />
            <ellipse cx="136" cy="32" rx="8" ry="26" fill="none" stroke="#FFFFFF" strokeWidth="2.5" opacity="0.85" />
            <path
              d="M 8 32 Q 40 8 76 32 T 148 32 T 216 32"
              fill="none"
              stroke="#FEF08A"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
        </div>
      )}

      {showNameTag && entry && (
        <span className="relative z-10 mt-1 rounded-full bg-slate-950/80 px-3 py-0.5 text-xs font-black text-amber-200">
          {entry.name}
        </span>
      )}
    </div>
  );
}
