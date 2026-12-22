'use client';

import React from 'react';
import { motion } from 'framer-motion';
import type { MonsterType } from '@/types/curriculum';

interface MonsterSvgProps {
  type: MonsterType;
  mood?: 'playful' | 'dizzy' | 'captured';
  size?: number;
  className?: string;
}

const PALETTES: Record<
  MonsterType,
  { body: string; belly: string; horn: string; accent: string }
> = {
  chomp: { body: '#A855F7', belly: '#E9D5FF', horn: '#FACC15', accent: '#7E22CE' },
  foggy: { body: '#14B8A6', belly: '#CCFBF1', horn: '#FB923C', accent: '#0F766E' },
  bubble: { body: '#3B82F6', belly: '#DBEAFE', horn: '#F472B6', accent: '#1D4ED8' },
  scribble: { body: '#F97316', belly: '#FFEDD5', horn: '#38BDF8', accent: '#C2410C' },
};

export function MonsterSvg({
  type,
  mood = 'playful',
  size = 110,
  className = '',
}: MonsterSvgProps) {
  const c = PALETTES[type] ?? PALETTES.chomp;

  return (
    <motion.svg
      viewBox="0 0 140 140"
      width={size}
      height={size}
      className={className}
      animate={
        mood === 'dizzy'
          ? { rotate: [-10, 10, -10], scale: [1, 0.92, 1] }
          : mood === 'captured'
            ? { y: [0, -4, 0] }
            : { y: [0, -8, 0], rotate: [0, -3, 3, 0] }
      }
      transition={{
        duration: mood === 'dizzy' ? 0.45 : 2.2,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
    >
      {/* Cute Horns */}
      <path d="M40 38 L28 16 L54 28 Z" fill={c.horn} />
      <path d="M100 38 L112 16 L86 28 Z" fill={c.horn} />

      {/* Plump Body */}
      <ellipse cx="70" cy="78" rx="46" ry="44" fill={c.body} />
      <ellipse cx="70" cy="94" rx="28" ry="22" fill={c.belly} />

      {/* Stubby Arms */}
      <ellipse cx="22" cy="76" rx="11" ry="8" transform="rotate(-20 22 76)" fill={c.accent} />
      <ellipse cx="118" cy="76" rx="11" ry="8" transform="rotate(20 118 76)" fill={c.accent} />

      {/* Feet */}
      <ellipse cx="48" cy="120" rx="13" ry="8" fill={c.accent} />
      <ellipse cx="92" cy="120" rx="13" ry="8" fill={c.accent} />

      {/* Eyes */}
      {mood === 'dizzy' ? (
        <>
          <text x="45" y="69" fontSize="22" fill="#FEF08A" fontWeight="bold">
            @
          </text>
          <text x="77" y="69" fontSize="22" fill="#FEF08A" fontWeight="bold">
            @
          </text>
        </>
      ) : (
        <>
          <circle cx="52" cy="62" r="11" fill="#FFFFFF" />
          <circle cx="88" cy="62" r="11" fill="#FFFFFF" />
          <circle cx="54" cy="62" r="5.5" fill="#0F172A" />
          <circle cx="86" cy="62" r="5.5" fill="#0F172A" />
          <circle cx="56" cy="59" r="2" fill="#FFFFFF" />
          <circle cx="88" cy="59" r="2" fill="#FFFFFF" />
        </>
      )}

      {/* Mouth */}
      {mood === 'captured' ? (
        <path d="M56 84 Q70 96 84 84" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" fill="none" />
      ) : (
        <>
          <path d="M52 84 Q70 94 88 84" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" fill="none" />
          <polygon points="58,86 63,93 67,87" fill="#FFFFFF" />
          <polygon points="73,87 77,93 82,86" fill="#FFFFFF" />
        </>
      )}

      {/* Captured Star Halo */}
      {mood === 'captured' && (
        <text x="58" y="22" fontSize="20">
          ⭐
        </text>
      )}
    </motion.svg>
  );
}
