'use client';

import React from 'react';
import { motion } from 'framer-motion';

export type HeroPose = 'idle' | 'cheer' | 'beam' | 'encourage';

interface LightHeroSvgProps {
  pose?: HeroPose;
  timerWarning?: boolean;
  customAvatar?: string;
  size?: number;
  className?: string;
}

export function LightHeroSvg({
  pose = 'idle',
  timerWarning = false,
  customAvatar,
  size = 180,
  className = '',
}: LightHeroSvgProps) {
  if (customAvatar) {
    return (
      <div
        className={`relative inline-flex items-center justify-center ${className}`}
        style={{ width: size, height: size }}
      >
        <motion.div
          animate={
            pose === 'cheer'
              ? { y: [0, -12, 0], scale: [1, 1.06, 1] }
              : pose === 'beam'
                ? { scale: [1, 1.08, 1] }
                : { y: [0, -5, 0] }
          }
          transition={{ duration: pose === 'idle' ? 3 : 0.7, repeat: pose === 'idle' ? Infinity : 0 }}
          className="relative h-full w-full overflow-hidden rounded-full border-4 border-sky-300 shadow-[0_0_32px_rgba(56,189,248,0.65)]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={customAvatar}
            alt="自定义光之战士头像"
            className="h-full w-full object-cover"
          />
        </motion.div>
        {pose === 'beam' && (
          <div className="animate-beam pointer-events-none absolute left-3/4 top-1/2 h-8 w-56 -translate-y-1/2 origin-left rounded-full bg-gradient-to-r from-white via-sky-300 to-amber-300 blur-[2px] shadow-[0_0_28px_#38bdf8]" />
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative inline-flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      <motion.svg
        viewBox="0 0 220 240"
        className="h-full w-full drop-shadow-[0_10px_22px_rgba(56,189,248,0.38)]"
        animate={
          pose === 'cheer'
            ? { y: [0, -14, 0], rotate: [0, -3, 3, 0] }
            : pose === 'beam'
              ? { x: [0, -4, 4, 0], scale: [1, 1.05, 1] }
              : pose === 'encourage'
                ? { rotate: [0, -4, 4, 0] }
                : { y: [0, -6, 0] }
        }
        transition={{
          duration: pose === 'idle' ? 3.2 : 0.75,
          repeat: pose === 'idle' ? Infinity : 0,
          ease: 'easeInOut',
        }}
      >
        <defs>
          <linearGradient id="heroSilver" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="60%" stopColor="#E2E8F0" />
            <stop offset="100%" stopColor="#94A3B8" />
          </linearGradient>
          <linearGradient id="heroCrimson" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F87171" />
            <stop offset="55%" stopColor="#EF4444" />
            <stop offset="100%" stopColor="#B91C1C" />
          </linearGradient>
          <radialGradient id="heroEyeGlow" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="65%" stopColor="#FDE047" />
            <stop offset="100%" stopColor="#F59E0B" />
          </radialGradient>
          <radialGradient id="timerBlue" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#E0F7FF" />
            <stop offset="55%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0284C7" />
          </radialGradient>
          <radialGradient id="timerRed" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#FEE2E2" />
            <stop offset="55%" stopColor="#EF4444" />
            <stop offset="100%" stopColor="#991B1B" />
          </radialGradient>
        </defs>

        {/* Cosmic Back Aura */}
        <circle cx="110" cy="115" r="92" fill="rgba(56,189,248,0.12)" />

        {/* Left & Right Arms */}
        {pose === 'cheer' ? (
          <>
            <path d="M58 145 Q28 112 38 72" stroke="url(#heroCrimson)" strokeWidth="20" strokeLinecap="round" fill="none" />
            <circle cx="38" cy="68" r="11" fill="url(#heroSilver)" />
            <path d="M162 145 Q192 112 182 72" stroke="url(#heroCrimson)" strokeWidth="20" strokeLinecap="round" fill="none" />
            <circle cx="182" cy="68" r="11" fill="url(#heroSilver)" />
          </>
        ) : pose === 'beam' ? (
          <>
            {/* Crossed Specium-homage Beam Stance */}
            <path d="M62 148 L128 158" stroke="url(#heroSilver)" strokeWidth="18" strokeLinecap="round" />
            <path d="M158 152 L116 116 L116 184" stroke="url(#heroCrimson)" strokeWidth="18" strokeLinecap="round" fill="none" />
            <circle cx="118" cy="154" r="16" fill="#E0F7FF" opacity="0.95" />
          </>
        ) : (
          <>
            <path d="M60 150 Q38 175 46 202" stroke="url(#heroCrimson)" strokeWidth="19" strokeLinecap="round" fill="none" />
            <circle cx="46" cy="204" r="10" fill="url(#heroSilver)" />
            <path d="M160 150 Q182 175 174 202" stroke="url(#heroCrimson)" strokeWidth="19" strokeLinecap="round" fill="none" />
            <circle cx="174" cy="204" r="10" fill="url(#heroSilver)" />
          </>
        )}

        {/* Torso / Armor */}
        <path d="M62 142 Q110 120 158 142 L148 218 Q110 230 72 218 Z" fill="url(#heroSilver)" />
        <path d="M62 142 Q110 124 158 142 L152 178 Q110 198 68 178 Z" fill="url(#heroCrimson)" />
        {/* Silver Shoulder Protectors */}
        <path d="M56 144 Q76 130 94 146" stroke="#F8FAFC" strokeWidth="8" strokeLinecap="round" fill="none" />
        <path d="M164 144 Q144 130 126 146" stroke="#F8FAFC" strokeWidth="8" strokeLinecap="round" fill="none" />

        {/* Iconic Chest Color Timer */}
        <circle cx="110" cy="164" r="17" fill="#0F172A" stroke="#F8FAFC" strokeWidth="3.5" />
        <circle
          cx="110"
          cy="164"
          r="11.5"
          fill={timerWarning ? 'url(#timerRed)' : 'url(#timerBlue)'}
        >
          <animate
            attributeName="opacity"
            values={timerWarning ? '1;0.3;1' : '0.88;1;0.88'}
            dur={timerWarning ? '0.6s' : '2.2s'}
            repeatCount="indefinite"
          />
        </circle>
        <circle cx="106" cy="160" r="3" fill="#FFFFFF" opacity="0.85" />

        {/* Helmet Dorsal Crest */}
        <path d="M110 14 L120 50 L100 50 Z" fill="url(#heroSilver)" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="110" cy="48" r="5" fill="#38BDF8" />

        {/* Head / Helmet */}
        <ellipse cx="110" cy="84" rx="50" ry="52" fill="url(#heroSilver)" />
        {/* Forehead Crimson Band */}
        <path d="M68 58 Q110 40 152 58 L146 74 Q110 58 74 74 Z" fill="url(#heroCrimson)" />
        {/* Ear Fins */}
        <rect x="53" y="74" width="10" height="22" rx="5" fill="#CBD5E1" />
        <rect x="157" y="74" width="10" height="22" rx="5" fill="#CBD5E1" />

        {/* Glowing Hero Eyes */}
        <ellipse
          cx="88"
          cy="86"
          rx="16"
          ry="10"
          transform="rotate(14 88 86)"
          fill="url(#heroEyeGlow)"
          stroke="#F59E0B"
          strokeWidth="2"
        />
        <ellipse
          cx="132"
          cy="86"
          rx="16"
          ry="10"
          transform="rotate(-14 132 86)"
          fill="url(#heroEyeGlow)"
          stroke="#F59E0B"
          strokeWidth="2"
        />
        {/* Friendly Eye Highlights */}
        <circle cx="83" cy="83" r="3" fill="#FFFFFF" opacity="0.9" />
        <circle cx="127" cy="83" r="3" fill="#FFFFFF" opacity="0.9" />

        {/* Chin Plate */}
        <path d="M98 112 Q110 120 122 112" stroke="#64748B" strokeWidth="3" strokeLinecap="round" fill="none" />
      </motion.svg>

      {/* Starlight Beam Flash Overlay */}
      {pose === 'beam' && (
        <div className="animate-beam pointer-events-none absolute left-[58%] top-[62%] z-20 h-9 w-56 -translate-y-1/2 origin-left rounded-full bg-gradient-to-r from-white via-cyan-300 to-amber-300 shadow-[0_0_32px_#38bdf8,0_0_52px_#facc15]" />
      )}
    </div>
  );
}
