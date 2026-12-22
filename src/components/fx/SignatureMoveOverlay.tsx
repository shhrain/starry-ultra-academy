'use client';

import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { UltraEncyclopediaEntry } from '@/data/ultramanEncyclopedia';
import { getMoveTheme, type MoveThemeConfig } from '@/components/fx/moveThemes';
import { renderArchetypeFrame, type FxParticle } from '@/components/fx/renderMoveCanvas';
import { CHARACTER_AUDIO_SPECS } from '@/lib/audio/characterVoiceBank';

export { getMoveTheme };

interface SignatureMoveOverlayProps {
  entry: UltraEncyclopediaEntry | null;
  customAvatar?: string;
  onComplete: () => void;
}

const TOTAL_DURATION_MS = 3500;

function HeroCutInStage({
  entry,
  theme,
  heroSrc,
}: {
  entry: UltraEncyclopediaEntry;
  theme: MoveThemeConfig;
  heroSrc?: string;
}) {
  if (theme.cutInMotion === 'clones') {
    // 5 translucent glowing Baltan Ninja Shadow Clones across the viewport!
    const clonePositions = [
      { left: '10%', top: '26%', delay: 0.04, opacity: 0.55 },
      { left: '28%', top: '58%', delay: 0.1, opacity: 0.7 },
      { left: '50%', top: '24%', delay: 0.0, opacity: 0.95 },
      { left: '72%', top: '58%', delay: 0.14, opacity: 0.7 },
      { left: '88%', top: '26%', delay: 0.18, opacity: 0.55 },
    ];
    return (
      <>
        {clonePositions.map((pos, idx) => (
          <motion.div
            key={idx}
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{
              scale: [0.6, 1.05, 0.96, 1.04],
              opacity: [0, pos.opacity, pos.opacity * 0.45, pos.opacity],
            }}
            transition={{ duration: 1.8, delay: pos.delay, ease: 'easeInOut' }}
            style={{ left: pos.left, top: pos.top }}
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={heroSrc}
              alt={entry.name}
              referrerPolicy="no-referrer"
              className="h-28 w-28 object-contain sm:h-40 sm:w-40"
              style={{
                filter: `drop-shadow(0 0 22px ${theme.primaryColor}) hue-rotate(${idx === 2 ? 0 : 12}deg)`,
              }}
            />
          </motion.div>
        ))}
      </>
    );
  }

  if (theme.cutInMotion === 'dive_kick') {
    // Leo rockets diagonally from top-left sky down toward bottom-right impact!
    return (
      <motion.div
        initial={{ left: '8%', top: '12%', scale: 0.75, rotate: -25, opacity: 0 }}
        animate={{
          left: ['8%', '46%', '72%'],
          top: ['12%', '42%', '60%'],
          scale: [0.8, 1.2, 1.05],
          rotate: [-22, -32, -10],
          opacity: [0, 1, 0.95],
        }}
        transition={{ duration: 0.85, ease: 'easeIn' }}
        className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={heroSrc}
          alt={entry.name}
          referrerPolicy="no-referrer"
          className="h-44 w-44 object-contain sm:h-60 sm:w-60"
          style={{
            filter: `drop-shadow(0 0 32px #EF4444) drop-shadow(0 0 14px #FEF08A)`,
          }}
        />
      </motion.div>
    );
  }

  if (theme.cutInMotion === 'center_nova' || theme.cutInMotion === 'cheer_bounce') {
    const isCheer = theme.cutInMotion === 'cheer_bounce';
    return (
      <motion.div
        initial={{ scale: 0.55, opacity: 0 }}
        animate={
          isCheer
            ? { scale: [0.7, 1.14, 0.96, 1.1, 1.0], y: [20, -18, 6, -12, 0], opacity: 1 }
            : { scale: [0.65, 1.24, 1.08], opacity: 1 }
        }
        transition={{ duration: 1.5, ease: 'easeOut' }}
        className="pointer-events-none absolute left-1/2 top-[44%] z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
      >
        <motion.div
          animate={{ rotate: 360, scale: [0.9, 1.15, 0.95] }}
          transition={{ duration: 2.2, ease: 'linear' }}
          className="absolute h-48 w-48 rounded-full border-4 border-dashed opacity-80 sm:h-68 sm:w-68"
          style={{
            borderColor: theme.sparkColor,
            boxShadow: `0 0 60px ${theme.primaryColor}, inset 0 0 36px ${theme.secondaryColor}`,
          }}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={heroSrc}
          alt={entry.name}
          referrerPolicy="no-referrer"
          className="relative z-10 h-44 w-44 object-contain sm:h-64 sm:w-64"
          style={{
            filter: `drop-shadow(0 0 28px ${theme.primaryColor}) drop-shadow(0 0 12px #ffffff)`,
          }}
        />
      </motion.div>
    );
  }

  // Default dramatic left-stage hero cut-in
  return (
    <motion.div
      initial={{ x: -160, scale: 0.72, opacity: 0 }}
      animate={{
        x: [null, 0, -6, 0],
        scale: [null, 1.06, 1.12, 1.04],
        opacity: [0, 1, 1, 0.92],
      }}
      transition={{ duration: 1.6, times: [0, 0.24, 0.42, 1], ease: 'easeOut' }}
      className="pointer-events-none absolute left-[3%] top-[46%] z-10 flex -translate-y-1/2 flex-col items-center sm:left-[7%]"
    >
      <motion.div
        animate={{ rotate: 360, scale: [0.85, 1.18, 1.02] }}
        transition={{ duration: 2.2, ease: 'linear' }}
        className="absolute h-44 w-44 rounded-full border-4 border-dashed opacity-75 sm:h-64 sm:w-64"
        style={{
          borderColor: theme.sparkColor,
          boxShadow: `0 0 50px ${theme.primaryColor}, inset 0 0 36px ${theme.secondaryColor}`,
        }}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={heroSrc}
        alt={entry.name}
        referrerPolicy="no-referrer"
        className="relative z-10 h-44 w-44 object-contain sm:h-64 sm:w-64"
        style={{
          filter: `drop-shadow(0 0 26px ${theme.primaryColor}) drop-shadow(0 0 12px #ffffff)`,
        }}
      />
    </motion.div>
  );
}

export function SignatureMoveOverlay({
  entry,
  customAvatar,
  onComplete,
}: SignatureMoveOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!entry) return;

    const theme = getMoveTheme(entry);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const particles: FxParticle[] = [];
    const flags = { impactTriggered: false, seeded: false };
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const isPortrait = h > w;
      const ox = isPortrait ? Math.min(145, w * 0.34) : Math.min(275, w * 0.25);
      const oy = h * 0.46;

      renderArchetypeFrame({
        ctx,
        w,
        h,
        ox,
        oy,
        elapsed,
        duration: TOTAL_DURATION_MS,
        theme,
        particles,
        flags,
      });

      if (elapsed < TOTAL_DURATION_MS) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        onCompleteRef.current();
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [entry]);

  const theme = entry ? getMoveTheme(entry) : null;
  const audioSpec = entry ? CHARACTER_AUDIO_SPECS[entry.id] : null;
  const heroSrc = customAvatar || entry?.imageUrl;

  return (
    <AnimatePresence>
      {entry && theme && (
        <motion.div
          key={entry.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onComplete}
          data-testid="signature-move-overlay"
          data-archetype={theme.archetype}
          className="fixed inset-0 z-50 cursor-pointer overflow-hidden bg-slate-950/82 backdrop-blur-[3px]"
        >
          {/* Dynamic Theme Spotlight Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.35, 0.85, 0.65, 0] }}
            transition={{ duration: 2.35, times: [0, 0.25, 0.78, 1] }}
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                theme.cutInMotion === 'center_nova' || theme.cutInMotion === 'cheer_bounce'
                  ? `radial-gradient(circle at 50% 45%, ${theme.primaryColor}66 0%, #050816CC 52%, #020617F2 100%)`
                  : `radial-gradient(circle at 26% 46%, ${theme.primaryColor}66 0%, #050816CC 52%, #020617F2 100%)`,
            }}
          />

          {/* Gentle Eye-Safe Energy Ignition Flash (only for high-energy moves) */}
          {theme.screenShake && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0, 0.3, 0] }}
              transition={{ duration: 0.75, times: [0, 0.44, 0.56, 1] }}
              className="pointer-events-none absolute inset-0 bg-white"
            />
          )}

          {/* Kinetic Camera Shake Container */}
          <motion.div
            animate={
              theme.screenShake
                ? {
                    x: [0, 0, -7, 8, -6, 5, -3, 2, 0],
                    y: [0, 0, 4, -5, 4, -3, 2, 0, 0],
                  }
                : { x: 0, y: 0 }
            }
            transition={{ duration: 1.35, delay: 0.3, ease: 'easeOut' }}
            className="relative h-full w-full"
          >
            {/* Archetype-specific Character Cut-In Stage */}
            <HeroCutInStage entry={entry} theme={theme} heroSrc={heroSrc} />

            {/* 60fps Bespoke Archetype Canvas Renderer */}
            <canvas
              ref={canvasRef}
              className="pointer-events-none absolute inset-0 z-20 h-full w-full"
            />

            {/* Tokusatsu Slanted Ultimate Skill Title Plate */}
            <motion.div
              initial={{ x: 140, opacity: 0, scale: 0.8 }}
              animate={{ x: 0, opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ delay: 0.24, type: 'spring', stiffness: 280, damping: 20 }}
              className="pointer-events-none absolute inset-x-4 bottom-8 z-30 mx-auto flex max-w-xl flex-col items-center sm:bottom-12"
            >
              <div
                className={`-skew-x-12 rounded-2xl bg-gradient-to-r ${theme.badgeGradient} p-[3px] shadow-[0_0_45px_rgba(56,189,248,0.65)]`}
              >
                <div className="rounded-[13px] bg-slate-950/92 px-6 py-3 text-center sm:px-10 sm:py-4">
                  <div className="skew-x-12">
                    <div className="mb-0.5 text-[11px] font-black tracking-[0.2em] text-amber-300 sm:text-xs">
                      ⚡ {entry.name} · {theme.subtitleTag} ⚡
                    </div>
                    <div
                      className={`bg-gradient-to-r ${theme.badgeGradient} bg-clip-text text-2xl font-black tracking-wide text-transparent sm:text-4xl`}
                    >
                      {entry.signatureMove}！
                    </div>
                    <div className="mt-1 text-xs font-bold text-sky-100/90 sm:text-sm">
                      “{audioSpec?.battleLine ?? entry.catchphrase}”
                    </div>
                    {audioSpec && (
                      <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
                        🔊 {audioSpec.voiceTag}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <span className="mt-2 rounded-full bg-slate-900/75 px-3 py-0.5 text-[11px] font-bold text-slate-300">
                点击屏幕任意处可提前关闭
              </span>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
