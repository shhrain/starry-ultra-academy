'use client';

import React from 'react';
import { motion } from 'framer-motion';

interface StarCompanionSvgProps {
  size?: number;
  mood?: 'happy' | 'thinking' | 'celebrate';
  className?: string;
}

export function StarCompanionSvg({
  size = 96,
  mood = 'happy',
  className = '',
}: StarCompanionSvgProps) {
  return (
    <motion.svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={`drop-shadow-[0_6px_16px_rgba(250,204,21,0.45)] ${className}`}
      animate={
        mood === 'celebrate'
          ? { y: [0, -10, 0], rotate: [0, -8, 8, 0] }
          : { y: [0, -5, 0] }
      }
      transition={{ duration: mood === 'celebrate' ? 0.8 : 2.6, repeat: Infinity, ease: 'easeInOut' }}
    >
      <defs>
        <radialGradient id="lumiGold" cx="45%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="55%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </radialGradient>
      </defs>
      <circle cx="60" cy="60" r="52" fill="rgba(253,224,71,0.16)" />
      <path
        d="M60 12 L73 42 L106 46 L81 68 L88 100 L60 84 L32 100 L39 68 L14 46 L47 42 Z"
        fill="url(#lumiGold)"
        stroke="#FFFBEB"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Cute Eyes */}
      <circle cx="48" cy="58" r="4.5" fill="#1E293B" />
      <circle cx="72" cy="58" r="4.5" fill="#1E293B" />
      <circle cx="46.5" cy="56.5" r="1.5" fill="#FFFFFF" />
      <circle cx="70.5" cy="56.5" r="1.5" fill="#FFFFFF" />
      {/* Rosy Cheeks */}
      <ellipse cx="40" cy="65" rx="5" ry="3" fill="#FB7185" opacity="0.55" />
      <ellipse cx="80" cy="65" rx="5" ry="3" fill="#FB7185" opacity="0.55" />
      {/* Smile */}
      {mood === 'thinking' ? (
        <circle cx="60" cy="70" r="3.5" fill="#92400E" />
      ) : (
        <path
          d="M52 68 Q60 76 68 68"
          stroke="#92400E"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
      )}
    </motion.svg>
  );
}
