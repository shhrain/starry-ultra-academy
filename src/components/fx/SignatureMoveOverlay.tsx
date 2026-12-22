'use client';

import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { UltraEncyclopediaEntry } from '@/data/ultramanEncyclopedia';

export type MoveVisualStyle =
  | 'beam'
  | 'rainbow_beam'
  | 'spiral_spear'
  | 'flame_kick'
  | 'dark_beam'
  | 'sonic_wave'
  | 'electric'
  | 'fireball'
  | 'hearts'
  | 'coins';

export interface MoveThemeConfig {
  style: MoveVisualStyle;
  sfxStyle: 'beam' | 'electric' | 'flame' | 'sonic' | 'cheer';
  coreColor: string;
  primaryColor: string;
  secondaryColor: string;
  sparkColor: string;
  badgeGradient: string;
  subtitleTag: string;
}

export function getMoveTheme(entry: UltraEncyclopediaEntry): MoveThemeConfig {
  switch (entry.id) {
    case 'tiga':
      return {
        style: 'beam',
        sfxStyle: 'beam',
        coreColor: '#FFFFFF',
        primaryColor: '#A855F7',
        secondaryColor: '#38BDF8',
        sparkColor: '#FDE047',
        badgeGradient: 'from-violet-500 via-sky-400 to-amber-300',
        subtitleTag: '超古代光之必杀',
      };
    case 'zero':
      return {
        style: 'beam',
        sfxStyle: 'beam',
        coreColor: '#FFFFFF',
        primaryColor: '#38BDF8',
        secondaryColor: '#34D399',
        sparkColor: '#FDE047',
        badgeGradient: 'from-sky-400 via-emerald-400 to-amber-300',
        subtitleTag: '光之国最强集束',
      };
    case 'z':
      return {
        style: 'electric',
        sfxStyle: 'beam',
        coreColor: '#FFFFFF',
        primaryColor: '#0EA5E9',
        secondaryColor: '#38BDF8',
        sparkColor: '#FACC15',
        badgeGradient: 'from-cyan-300 via-sky-500 to-indigo-400',
        subtitleTag: '泽塔超极限闪电光线',
      };
    case 'taro':
      return {
        style: 'rainbow_beam',
        sfxStyle: 'beam',
        coreColor: '#FFFFFF',
        primaryColor: '#EF4444',
        secondaryColor: '#FACC15',
        sparkColor: '#38BDF8',
        badgeGradient: 'from-rose-500 via-amber-400 to-cyan-300',
        subtitleTag: '奇迹彩虹斯特利姆',
      };
    case 'blazar':
      return {
        style: 'spiral_spear',
        sfxStyle: 'electric',
        coreColor: '#E0F2FE',
        primaryColor: '#3B82F6',
        secondaryColor: '#EF4444',
        sparkColor: '#67E8F9',
        badgeGradient: 'from-blue-500 via-cyan-300 to-rose-400',
        subtitleTag: '双螺旋雷光长矛',
      };
    case 'leo':
      return {
        style: 'flame_kick',
        sfxStyle: 'flame',
        coreColor: '#FEF9C3',
        primaryColor: '#EF4444',
        secondaryColor: '#F97316',
        sparkColor: '#FDE047',
        badgeGradient: 'from-red-500 via-orange-400 to-yellow-300',
        subtitleTag: '宇宙格斗王烈焰飞踢',
      };
    case 'seven':
      return {
        style: 'beam',
        sfxStyle: 'beam',
        coreColor: '#ECFDF5',
        primaryColor: '#10B981',
        secondaryColor: '#34D399',
        sparkColor: '#FDE047',
        badgeGradient: 'from-emerald-400 via-teal-400 to-amber-300',
        subtitleTag: '艾梅利姆翠绿光束',
      };
    case 'geed':
      return {
        style: 'dark_beam',
        sfxStyle: 'beam',
        coreColor: '#FFF1F2',
        primaryColor: '#E11D48',
        secondaryColor: '#6366F1',
        sparkColor: '#FBBF24',
        badgeGradient: 'from-rose-600 via-fuchsia-500 to-amber-300',
        subtitleTag: '命运逆转毁灭爆裂',
      };
    case 'belial':
      return {
        style: 'dark_beam',
        sfxStyle: 'flame',
        coreColor: '#FFE4E6',
        primaryColor: '#DC2626',
        secondaryColor: '#7E22CE',
        sparkColor: '#F43F5E',
        badgeGradient: 'from-red-700 via-rose-500 to-purple-500',
        subtitleTag: '暗黑银河终极光线',
      };
    case 'gomora':
      return {
        style: 'sonic_wave',
        sfxStyle: 'sonic',
        coreColor: '#FEF3C7',
        primaryColor: '#F59E0B',
        secondaryColor: '#EA580C',
        sparkColor: '#FDE047',
        badgeGradient: 'from-amber-400 via-orange-500 to-yellow-300',
        subtitleTag: '古代怪兽超振动波',
      };
    case 'zetton':
      return {
        style: 'fireball',
        sfxStyle: 'flame',
        coreColor: '#FFFBEB',
        primaryColor: '#F97316',
        secondaryColor: '#DC2626',
        sparkColor: '#FDE047',
        badgeGradient: 'from-amber-300 via-orange-500 to-red-600',
        subtitleTag: '宇宙恐龙一兆度火球',
      };
    case 'eleking':
      return {
        style: 'electric',
        sfxStyle: 'electric',
        coreColor: '#FEFCE8',
        primaryColor: '#EAB308',
        secondaryColor: '#38BDF8',
        sparkColor: '#FEF08A',
        badgeGradient: 'from-yellow-300 via-amber-400 to-sky-400',
        subtitleTag: '50万伏特高压雷击',
      };
    case 'baltan':
      return {
        style: 'sonic_wave',
        sfxStyle: 'sonic',
        coreColor: '#ECFEFF',
        primaryColor: '#06B6D4',
        secondaryColor: '#818CF8',
        sparkColor: '#BAE6FD',
        badgeGradient: 'from-cyan-300 via-sky-400 to-indigo-400',
        subtitleTag: '宇宙忍者冷冻幻影波',
      };
    case 'pigmon':
      return {
        style: 'hearts',
        sfxStyle: 'cheer',
        coreColor: '#FFF1F2',
        primaryColor: '#FB7185',
        secondaryColor: '#F472B6',
        sparkColor: '#FDE047',
        badgeGradient: 'from-pink-400 via-rose-400 to-amber-300',
        subtitleTag: '友好珍兽爱心呼唤',
      };
    case 'kanegon':
      return {
        style: 'coins',
        sfxStyle: 'cheer',
        coreColor: '#FEF9C3',
        primaryColor: '#FACC15',
        secondaryColor: '#10B981',
        sparkColor: '#FDE047',
        badgeGradient: 'from-amber-300 via-yellow-400 to-emerald-400',
        subtitleTag: '硬币怪兽叮当大爆发',
      };
    default:
      return {
        style: 'beam',
        sfxStyle: 'beam',
        coreColor: '#FFFFFF',
        primaryColor: entry.accentHex || '#38BDF8',
        secondaryColor: '#38BDF8',
        sparkColor: '#FDE047',
        badgeGradient: 'from-sky-400 via-rose-400 to-amber-300',
        subtitleTag: '经典斯派修姆光线',
      };
  }
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'spark' | 'star' | 'heart' | 'coin' | 'charge';
  angle: number;
  spin: number;
}

interface SignatureMoveOverlayProps {
  entry: UltraEncyclopediaEntry | null;
  customAvatar?: string;
  onComplete: () => void;
}

const TOTAL_DURATION_MS = 2350;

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

    const w = () => window.innerWidth;
    const h = () => window.innerHeight;
    const isPortrait = () => h() > w();

    // Origin sits right at the hero portrait's chest/hands on the left stage
    const originX = () => (isPortrait() ? Math.min(145, w() * 0.34) : Math.min(275, w() * 0.25));
    const originY = () => h() * 0.46;
    const targetX = () => w() * 0.96;
    const targetY = () => h() * 0.46;

    const particles: Particle[] = [];
    const rainbowPalette = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#38BDF8', '#A855F7'];

    // Seed Phase 1 inward charge particles
    for (let i = 0; i < 42; i += 1) {
      const ang = (Math.PI * 2 * i) / 42 + Math.random() * 0.3;
      const dist = 120 + Math.random() * 190;
      particles.push({
        x: originX() + Math.cos(ang) * dist,
        y: originY() + Math.sin(ang) * dist,
        vx: -Math.cos(ang) * (dist / 22),
        vy: -Math.sin(ang) * (dist / 22),
        size: 3 + Math.random() * 4.5,
        color: i % 3 === 0 ? theme.sparkColor : i % 2 === 0 ? theme.primaryColor : '#FFFFFF',
        alpha: 0.95,
        life: 0,
        maxLife: 24 + Math.random() * 10,
        kind: 'charge',
        angle: ang,
        spin: 0.1,
      });
    }

    const drawStar = (x: number, y: number, r: number, rot: number, color: string, alpha: number) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = color;
      ctx.shadowBlur = 14;
      ctx.shadowColor = color;
      ctx.beginPath();
      for (let i = 0; i < 4; i += 1) {
        const a = (i * Math.PI) / 2;
        ctx.lineTo(Math.cos(a) * r * 1.9, Math.sin(a) * r * 1.9);
        ctx.lineTo(Math.cos(a + Math.PI / 4) * r * 0.45, Math.sin(a + Math.PI / 4) * r * 0.45);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const drawHeart = (x: number, y: number, r: number, color: string, alpha: number) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(x, y);
      ctx.fillStyle = color;
      ctx.shadowBlur = 12;
      ctx.shadowColor = color;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.4);
      ctx.bezierCurveTo(-r, -r * 0.4, -r * 0.6, -r * 1.3, 0, -r * 0.55);
      ctx.bezierCurveTo(r * 0.6, -r * 1.3, r, -r * 0.4, 0, r * 0.4);
      ctx.fill();
      ctx.restore();
    };

    const drawCoin = (x: number, y: number, r: number, rot: number, alpha: number) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(x, y);
      const scaleX = Math.max(0.22, Math.abs(Math.cos(rot)));
      ctx.scale(scaleX, 1);
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.5;
      ctx.shadowBlur = 14;
      ctx.shadowColor = '#F59E0B';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#B45309';
      ctx.font = `900 ${Math.round(r * 1.05)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('¥', 0, 1);
      ctx.restore();
    };

    const drawLightningBolt = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      jitter: number,
      color: string,
      width: number,
    ) => {
      const steps = 11;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowBlur = 18;
      ctx.shadowColor = color;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      for (let i = 1; i < steps; i += 1) {
        const t = i / steps;
        const bx = x1 + (x2 - x1) * t + (Math.random() - 0.5) * jitter * 0.4;
        const by = y1 + (y2 - y1) * t + (Math.random() - 0.5) * jitter;
        ctx.lineTo(bx, by);
      }
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
    };

    const startTime = performance.now();
    let rafId = 0;
    let impactSpawned = false;

    const render = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / TOTAL_DURATION_MS);
      const cw = w();
      const ch = h();
      const ox = originX();
      const oy = originY();
      const tx = targetX();
      const ty = targetY();

      ctx.clearRect(0, 0, cw, ch);

      // Subtle animated anime speedlines radiating from origin
      const speedAlpha = elapsed < 1850 ? Math.min(0.28, (elapsed / 250) * 0.28) : (1 - progress) * 0.9;
      if (speedAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = speedAlpha;
        const rayCount = 26;
        for (let i = 0; i < rayCount; i += 1) {
          const ang = (i / rayCount) * Math.PI * 2 + elapsed * 0.0005;
          const r1 = 90 + ((elapsed * 0.45 + i * 37) % 140);
          const r2 = Math.max(cw, ch) * 1.15;
          ctx.strokeStyle = i % 2 === 0 ? theme.primaryColor : '#FFFFFF';
          ctx.lineWidth = i % 3 === 0 ? 3.2 : 1.4;
          ctx.beginPath();
          ctx.moveTo(ox + Math.cos(ang) * r1, oy + Math.sin(ang) * r1);
          ctx.lineTo(ox + Math.cos(ang) * r2, oy + Math.sin(ang) * r2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // ================= PHASE 1: ENERGY CHARGE CORE (0 -> 450ms) =================
      if (elapsed < 540) {
        const chargeT = Math.min(1, elapsed / 400);
        const radius = 14 + chargeT * 52 + Math.sin(elapsed * 0.04) * 5;
        const grad = ctx.createRadialGradient(ox, oy, 4, ox, oy, radius * 1.8);
        grad.addColorStop(0, '#FFFFFF');
        grad.addColorStop(0.4, theme.primaryColor);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(ox, oy, radius * 1.8, 0, Math.PI * 2);
        ctx.fill();

        // Rotating Color Timer diamond charge glyph
        ctx.translate(ox, oy);
        ctx.rotate(elapsed * 0.008);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3;
        ctx.shadowBlur = 20;
        ctx.shadowColor = theme.primaryColor;
        const d = 18 + chargeT * 36;
        ctx.beginPath();
        ctx.moveTo(0, -d);
        ctx.lineTo(d * 0.72, 0);
        ctx.lineTo(0, d);
        ctx.lineTo(-d * 0.72, 0);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }

      // ================= PHASE 2: SIGNATURE SKILL BLAST (360ms -> 2050ms) =================
      if (elapsed >= 360 && elapsed <= 2120) {
        const blastT = (elapsed - 360) / 1760;
        const extendT = Math.min(1, (elapsed - 360) / 260);
        const fadeOut = elapsed > 1650 ? Math.max(0, 1 - (elapsed - 1650) / 470) : 1;
        const endX = ox + (tx - ox) * extendT;
        const endY = oy + (ty - oy) * extendT;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = fadeOut;

        if (theme.style === 'hearts' || theme.style === 'coins') {
          // Friendly Kaiju burst stream (Pigmon hearts / Kanegon spinning coins)
          if (elapsed < 1550 && Math.random() < 0.85) {
            const count = 3;
            for (let k = 0; k < count; k += 1) {
              const spread = (Math.random() - 0.5) * 1.1;
              const speed = 7 + Math.random() * 11;
              particles.push({
                x: ox + 20,
                y: oy,
                vx: Math.cos(spread) * speed,
                vy: Math.sin(spread) * speed - 2.5,
                size: theme.style === 'coins' ? 14 + Math.random() * 10 : 12 + Math.random() * 12,
                color:
                  theme.style === 'hearts'
                    ? ['#FB7185', '#F472B6', '#FDE047', '#38BDF8'][Math.floor(Math.random() * 4)]
                    : '#FACC15',
                alpha: 1,
                life: 0,
                maxLife: 48 + Math.random() * 24,
                kind: theme.style === 'hearts' ? 'heart' : 'coin',
                angle: Math.random() * Math.PI * 2,
                spin: 0.16 + Math.random() * 0.14,
              });
            }
          }
          // Glowing rainbow shock rings expanding from character
          for (let r = 0; r < 3; r += 1) {
            const ringR = ((elapsed - 360 + r * 260) % 780) * 0.65;
            const ringAlpha = Math.max(0, 1 - ringR / 500) * 0.7;
            ctx.strokeStyle = r % 2 === 0 ? theme.primaryColor : theme.sparkColor;
            ctx.lineWidth = 5;
            ctx.globalAlpha = ringAlpha * fadeOut;
            ctx.beginPath();
            ctx.arc(ox, oy, ringR, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (theme.style === 'sonic_wave') {
          // Gomora / Baltan expanding concentric ultrasonic wave rings sweeping across screen
          const waveCount = 7;
          for (let i = 0; i < waveCount; i += 1) {
            const localT = ((elapsed - 360) * 0.0014 + i / waveCount) % 1;
            const wx = ox + (tx - ox) * localT;
            const wy = oy;
            const rx = 18 + localT * 36;
            const ry = 36 + localT * (isPortrait() ? 115 : 155);
            ctx.strokeStyle = i % 2 === 0 ? theme.primaryColor : theme.secondaryColor;
            ctx.lineWidth = 10 * (1 - localT * 0.55);
            ctx.shadowBlur = 24;
            ctx.shadowColor = theme.primaryColor;
            ctx.beginPath();
            ctx.ellipse(wx, wy, rx, ry, 0, 0, Math.PI * 2);
            ctx.stroke();

            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(wx, wy, rx * 0.86, ry * 0.86, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          // Central energy trail
          const coreGrad = ctx.createLinearGradient(ox, oy, endX, endY);
          coreGrad.addColorStop(0, '#FFFFFF');
          coreGrad.addColorStop(0.5, theme.primaryColor);
          coreGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.strokeStyle = coreGrad;
          ctx.lineWidth = 22;
          ctx.beginPath();
          ctx.moveTo(ox, oy);
          ctx.lineTo(endX, endY);
          ctx.stroke();
        } else if (theme.style === 'fireball' || theme.style === 'flame_kick') {
          // Zetton 1-Trillion-Degree Fireball / Leo Blazing Meteor Kick
          const travelT = Math.min(1, (elapsed - 360) / 880);
          const fx = ox + (tx - ox - 30) * travelT;
          const fy =
            theme.style === 'flame_kick'
              ? oy - 110 * (1 - travelT) + 40 * travelT
              : oy + Math.sin(elapsed * 0.02) * 10;

          // Blazing tail
          const tailGrad = ctx.createLinearGradient(ox, oy, fx, fy);
          tailGrad.addColorStop(0, 'rgba(239,68,68,0)');
          tailGrad.addColorStop(0.5, theme.secondaryColor);
          tailGrad.addColorStop(1, '#FEF08A');
          ctx.strokeStyle = tailGrad;
          ctx.lineWidth = 54 * fadeOut;
          ctx.lineCap = 'round';
          ctx.shadowBlur = 35;
          ctx.shadowColor = theme.primaryColor;
          ctx.beginPath();
          ctx.moveTo(ox, theme.style === 'flame_kick' ? oy - 110 : oy);
          ctx.lineTo(fx, fy);
          ctx.stroke();

          // Blazing sun orb core
          const orbR = (theme.style === 'fireball' ? 68 : 54) + Math.sin(elapsed * 0.05) * 6;
          const orbGrad = ctx.createRadialGradient(fx, fy, 8, fx, fy, orbR * 1.5);
          orbGrad.addColorStop(0, '#FFFFFF');
          orbGrad.addColorStop(0.35, '#FEF08A');
          orbGrad.addColorStop(0.68, theme.primaryColor);
          orbGrad.addColorStop(1, 'rgba(220,38,38,0)');
          ctx.fillStyle = orbGrad;
          ctx.beginPath();
          ctx.arc(fx, fy, orbR * 1.5, 0, Math.PI * 2);
          ctx.fill();

          // Flame sparks trailing off
          if (elapsed < 1600) {
            for (let k = 0; k < 4; k += 1) {
              particles.push({
                x: fx + (Math.random() - 0.5) * 40,
                y: fy + (Math.random() - 0.5) * 40,
                vx: -4 - Math.random() * 8,
                vy: (Math.random() - 0.5) * 7,
                size: 4 + Math.random() * 6,
                color: k % 2 === 0 ? '#FEF08A' : '#F97316',
                alpha: 1,
                life: 0,
                maxLife: 24 + Math.random() * 14,
                kind: 'star',
                angle: Math.random() * Math.PI,
                spin: 0.2,
              });
            }
          }
        } else {
          // VOLUMETRIC TOKUSATSU ENERGY BEAM (beam / rainbow_beam / spiral_spear / dark_beam / electric)
          const pulse = 1 + Math.sin(elapsed * 0.055) * 0.14;
          const baseThickness = (isPortrait() ? 44 : 62) * pulse;

          // 1) Wide Outer Plasma Glow Mantle
          const outerGrad = ctx.createLinearGradient(ox, oy - baseThickness, ox, oy + baseThickness);
          if (theme.style === 'rainbow_beam') {
            rainbowPalette.forEach((c, idx) =>
              outerGrad.addColorStop(idx / (rainbowPalette.length - 1), c),
            );
          } else {
            outerGrad.addColorStop(0, 'rgba(0,0,0,0)');
            outerGrad.addColorStop(0.2, theme.secondaryColor);
            outerGrad.addColorStop(0.5, theme.primaryColor);
            outerGrad.addColorStop(0.8, theme.secondaryColor);
            outerGrad.addColorStop(1, 'rgba(0,0,0,0)');
          }
          ctx.fillStyle = outerGrad;
          ctx.shadowBlur = 42;
          ctx.shadowColor = theme.primaryColor;
          ctx.beginPath();
          ctx.moveTo(ox, oy - baseThickness * 0.55);
          ctx.lineTo(endX, endY - baseThickness * 1.12);
          ctx.lineTo(endX, endY + baseThickness * 1.12);
          ctx.lineTo(ox, oy + baseThickness * 0.55);
          ctx.closePath();
          ctx.fill();

          // 2) Blazing White Inner Core with energetic turbulence
          ctx.fillStyle = theme.coreColor;
          ctx.shadowBlur = 26;
          ctx.shadowColor = '#FFFFFF';
          ctx.beginPath();
          ctx.moveTo(ox, oy - baseThickness * 0.22);
          ctx.lineTo(endX, endY - baseThickness * 0.38);
          ctx.lineTo(endX, endY + baseThickness * 0.38);
          ctx.lineTo(ox, oy + baseThickness * 0.22);
          ctx.closePath();
          ctx.fill();

          // 3) Double-Helix Spiral Energy Ribbons (Extra bold for Blazar Spiral Spear & Zeperion!)
          const helixCount = theme.style === 'spiral_spear' ? 2 : 1;
          for (let hIdx = 0; hIdx < helixCount; hIdx += 1) {
            ctx.strokeStyle = hIdx === 0 ? theme.sparkColor : theme.secondaryColor;
            ctx.lineWidth = theme.style === 'spiral_spear' ? 6.5 : 4;
            ctx.shadowBlur = 18;
            ctx.shadowColor = theme.sparkColor;
            ctx.beginPath();
            const segs = 38;
            for (let s = 0; s <= segs; s += 1) {
              const t = s / segs;
              const hx = ox + (endX - ox) * t;
              const amp = baseThickness * (0.45 + t * 0.45);
              const phase = t * 18 - elapsed * 0.025 + hIdx * Math.PI;
              const hy = oy + Math.sin(phase) * amp;
              if (s === 0) ctx.moveTo(hx, hy);
              else ctx.lineTo(hx, hy);
            }
            ctx.stroke();
          }

          // 4) 3D Perspective Energy Rings rocketing along the beam
          const ringCount = 5;
          for (let r = 0; r < ringCount; r += 1) {
            const rt = ((elapsed - 360) * 0.0022 + r / ringCount) % 1;
            const rxPos = ox + (endX - ox) * rt;
            const ryRadius = baseThickness * (0.65 + rt * 0.75);
            ctx.strokeStyle = r % 2 === 0 ? '#FFFFFF' : theme.sparkColor;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.ellipse(rxPos, oy, 11 + rt * 10, ryRadius, 0, 0, Math.PI * 2);
            ctx.stroke();
          }

          // 5) Crackling Electric Lightning Arcs along the beam
          const boltCount = theme.style === 'electric' || theme.style === 'dark_beam' ? 4 : 2;
          for (let b = 0; b < boltCount; b += 1) {
            drawLightningBolt(
              ox,
              oy + (Math.random() - 0.5) * 24,
              endX,
              endY + (Math.random() - 0.5) * baseThickness * 1.4,
              theme.style === 'electric' ? 76 : 42,
              b % 2 === 0 ? '#FFFFFF' : theme.sparkColor,
              b === 0 ? 3.2 : 2,
            );
          }

          // 6) Muzzle Nova Flare right at hero hands
          const flareR = baseThickness * 1.25;
          const muzzleGrad = ctx.createRadialGradient(ox, oy, 4, ox, oy, flareR);
          muzzleGrad.addColorStop(0, '#FFFFFF');
          muzzleGrad.addColorStop(0.35, theme.sparkColor);
          muzzleGrad.addColorStop(0.7, theme.primaryColor);
          muzzleGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = muzzleGrad;
          ctx.beginPath();
          ctx.arc(ox, oy, flareR, 0, Math.PI * 2);
          ctx.fill();

          // Stream sparkling particles along the beam
          if (elapsed < 1680) {
            for (let k = 0; k < 4; k += 1) {
              const along = Math.random();
              particles.push({
                x: ox + (endX - ox) * along,
                y: oy + (Math.random() - 0.5) * baseThickness * 1.5,
                vx: 9 + Math.random() * 14,
                vy: (Math.random() - 0.5) * 6,
                size: 3 + Math.random() * 5.5,
                color:
                  theme.style === 'rainbow_beam'
                    ? rainbowPalette[Math.floor(Math.random() * rainbowPalette.length)]
                    : k % 2 === 0
                      ? '#FFFFFF'
                      : theme.sparkColor,
                alpha: 1,
                life: 0,
                maxLife: 20 + Math.random() * 18,
                kind: k % 2 === 0 ? 'star' : 'spark',
                angle: Math.random() * Math.PI,
                spin: 0.18,
              });
            }
          }
        }

        // Right-edge Impact Shockwave Explosion Burst
        if (!impactSpawned && extendT >= 0.92) {
          impactSpawned = true;
          for (let i = 0; i < 34; i += 1) {
            const ang = Math.PI * 0.55 + Math.random() * Math.PI * 0.9;
            const spd = 6 + Math.random() * 15;
            particles.push({
              x: tx - 14,
              y: ty,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              size: 4 + Math.random() * 6,
              color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? theme.sparkColor : theme.primaryColor,
              alpha: 1,
              life: 0,
              maxLife: 32 + Math.random() * 20,
              kind: 'star',
              angle: Math.random() * Math.PI,
              spin: 0.22,
            });
          }
        }

        // Expanding Impact Starlight Ring on Right Side
        if (blastT > 0.15 && theme.style !== 'hearts' && theme.style !== 'coins') {
          const impR = (blastT - 0.15) * 320;
          const impAlpha = Math.max(0, 1 - (blastT - 0.15) * 1.45);
          ctx.strokeStyle = theme.sparkColor;
          ctx.lineWidth = 6 * impAlpha;
          ctx.globalAlpha = impAlpha * fadeOut;
          ctx.beginPath();
          ctx.arc(tx - 10, ty, impR, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.restore();
      }

      // ================= UPDATE & RENDER ALL PARTICLES =================
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.life += 1;
        p.x += p.vx;
        p.y += p.vy;
        if (p.kind === 'coin') {
          p.vy += 0.24; // slight coin gravity arc
        }
        p.angle += p.spin;
        p.alpha = Math.max(0, 1 - p.life / p.maxLife);

        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }

        if (p.kind === 'heart') {
          drawHeart(p.x, p.y, p.size, p.color, p.alpha);
        } else if (p.kind === 'coin') {
          drawCoin(p.x, p.y, p.size, p.angle, p.alpha);
        } else if (p.kind === 'star') {
          drawStar(p.x, p.y, p.size, p.angle, p.color, p.alpha);
        } else {
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.shadowBlur = 10;
          ctx.shadowColor = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      if (elapsed < TOTAL_DURATION_MS) {
        rafId = window.requestAnimationFrame(render);
      } else {
        onCompleteRef.current();
      }
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [entry]);

  const theme = entry ? getMoveTheme(entry) : null;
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
          className="fixed inset-0 z-50 cursor-pointer overflow-hidden bg-slate-950/80 backdrop-blur-[3px]"
        >
          {/* Dynamic Cosmic Spotlight Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.35, 0.85, 0.65, 0] }}
            transition={{ duration: 2.3, times: [0, 0.25, 0.78, 1] }}
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(circle at 26% 46%, ${theme.primaryColor}66 0%, #050816CC 52%, #020617F2 100%)`,
            }}
          />

          {/* Gentle Eye-Safe Energy Ignition Flash (at 360ms when beam fires) */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0, 0.34, 0] }}
            transition={{ duration: 0.75, times: [0, 0.45, 0.56, 1] }}
            className="pointer-events-none absolute inset-0 bg-white"
          />

          {/* Kinetic Camera Shake Container */}
          <motion.div
            animate={{
              x: [0, 0, -7, 8, -6, 5, -3, 2, 0],
              y: [0, 0, 4, -5, 4, -3, 2, 0, 0],
            }}
            transition={{ duration: 1.35, delay: 0.32, ease: 'easeOut' }}
            className="relative h-full w-full"
          >
            {/* Hero Tokusatsu Cut-In Portrait (Left Stage) */}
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
              {/* Spinning Energy Ring Behind Character */}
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

            {/* 60fps Volumetric Beam / Lightning / Wave / Coin Canvas */}
            <canvas
              ref={canvasRef}
              className="pointer-events-none absolute inset-0 z-20 h-full w-full"
            />

            {/* Tokusatsu Slanted Ultimate Skill Title Plate */}
            <motion.div
              initial={{ x: 140, opacity: 0, scale: 0.8 }}
              animate={{ x: 0, opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ delay: 0.26, type: 'spring', stiffness: 280, damping: 20 }}
              className="pointer-events-none absolute inset-x-4 bottom-8 z-30 mx-auto flex max-w-xl flex-col items-center sm:bottom-12"
            >
              <div
                className={`-skew-x-12 rounded-2xl bg-gradient-to-r ${theme.badgeGradient} p-[3px] shadow-[0_0_45px_rgba(56,189,248,0.65)]`}
              >
                <div className="rounded-[13px] bg-slate-950/92 px-6 py-3 text-center sm:px-10 sm:py-4">
                  <div className="skew-x-12">
                    <div className="mb-0.5 text-[11px] font-black tracking-[0.22em] text-amber-300 sm:text-xs">
                      ⚡ {entry.name} · {theme.subtitleTag} ⚡
                    </div>
                    <div
                      className={`bg-gradient-to-r ${theme.badgeGradient} bg-clip-text text-2xl font-black tracking-wide text-transparent sm:text-4xl`}
                    >
                      {entry.signatureMove}！
                    </div>
                    <div className="mt-1 text-xs font-bold text-sky-100/90 sm:text-sm">
                      “{entry.catchphrase}”
                    </div>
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
