import type { MoveThemeConfig } from '@/components/fx/moveThemes';

export interface FxParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  kind: 'spark' | 'star' | 'heart' | 'bubble' | 'note' | 'coin' | 'score' | 'crystal' | 'rock' | 'snowflake';
  angle: number;
  spin: number;
  label?: string;
}

export interface CanvasRenderContext {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  ox: number;
  oy: number;
  elapsed: number;
  /** 0 while character is speaking & firing; ramps smoothly 0 -> 1 only AFTER speech ends */
  closingProgress: number;
  theme: MoveThemeConfig;
  particles: FxParticle[];
  flags: { impactTriggered: boolean; seeded: boolean };
}

const RAINBOW = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#38BDF8', '#6366F1', '#D946EF'];

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  color: string,
  alpha: number,
) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.shadowBlur = 16;
  ctx.shadowColor = color;
  ctx.beginPath();
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2;
    ctx.lineTo(Math.cos(a) * r * 2, Math.sin(a) * r * 2);
    ctx.lineTo(Math.cos(a + Math.PI / 4) * r * 0.42, Math.sin(a + Math.PI / 4) * r * 0.42);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawLightningSegment(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  jitter: number,
  color: string,
  width: number,
  steps = 10,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowBlur = 20;
  ctx.shadowColor = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i < steps; i += 1) {
    const t = i / steps;
    const bx = x1 + (x2 - x1) * t + (Math.random() - 0.5) * jitter * 0.45;
    const by = y1 + (y2 - y1) * t + (Math.random() - 0.5) * jitter;
    ctx.lineTo(bx, by);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function drawSnowflake(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  color: string,
  alpha: number,
) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.8, r * 0.14);
  ctx.lineCap = 'round';
  ctx.shadowBlur = 14;
  ctx.shadowColor = '#67E8F9';
  for (let i = 0; i < 6; i += 1) {
    const a = (i * Math.PI) / 3;
    const ex = Math.cos(a) * r;
    const ey = Math.sin(a) * r;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    // small side branches
    const mx = ex * 0.62;
    const my = ey * 0.62;
    ctx.beginPath();
    ctx.moveTo(mx, my);
    ctx.lineTo(mx + Math.cos(a + 0.7) * r * 0.32, my + Math.sin(a + 0.7) * r * 0.32);
    ctx.moveTo(mx, my);
    ctx.lineTo(mx + Math.cos(a - 0.7) * r * 0.32, my + Math.sin(a - 0.7) * r * 0.32);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSluggerBlade(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  rot: number,
  color: string,
  glow: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  ctx.shadowBlur = 24;
  ctx.shadowColor = glow;
  // Curved boomerang blade silhouette
  const grad = ctx.createLinearGradient(-46, -16, 48, 16);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.55, color);
  grad.addColorStop(1, '#FEF08A');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-48, 8);
  ctx.quadraticCurveTo(0, -34, 52, -4);
  ctx.quadraticCurveTo(8, -4, -34, 18);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

function drawSawDisc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rot: number,
  color: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.shadowBlur = 28;
  ctx.shadowColor = color;
  // Outer jagged energy saw teeth
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  const teeth = 14;
  for (let i = 0; i < teeth * 2; i += 1) {
    const a = (i * Math.PI) / teeth;
    const r = i % 2 === 0 ? radius * 1.18 : radius * 0.82;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  // Glowing blue inner ring
  const grad = ctx.createRadialGradient(0, 0, radius * 0.1, 0, 0, radius * 0.86);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.55, color);
  grad.addColorStop(1, 'rgba(56,189,248,0.15)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.86, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCrescentBlade(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rot: number,
  color: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.shadowBlur = 24;
  ctx.shadowColor = color;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, radius, -Math.PI * 0.45, Math.PI * 0.45, false);
  ctx.quadraticCurveTo(radius * 0.35, 0, Math.cos(-Math.PI * 0.45) * radius, Math.sin(-Math.PI * 0.45) * radius);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

function renderParticles(ctx: CanvasRenderingContext2D, particles: FxParticle[]) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.life += 1;
    p.x += p.vx;
    p.y += p.vy;
    if (p.kind === 'coin' || p.kind === 'rock') p.vy += 0.28;
    if (p.kind === 'bubble' || p.kind === 'heart' || p.kind === 'note') p.vy -= 0.03;
    p.angle += p.spin;
    const alpha = Math.max(0, 1 - p.life / p.maxLife);

    if (p.life >= p.maxLife) {
      particles.splice(i, 1);
      continue;
    }

    if (p.kind === 'star') {
      drawFourPointStar(ctx, p.x, p.y, p.size, p.angle, p.color, alpha);
    } else if (p.kind === 'snowflake') {
      drawSnowflake(ctx, p.x, p.y, p.size, p.angle, p.color, alpha);
    } else if (p.kind === 'heart') {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.sin(p.angle) * 0.2);
      ctx.fillStyle = p.color;
      ctx.shadowBlur = 14;
      ctx.shadowColor = p.color;
      const r = p.size;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.45);
      ctx.bezierCurveTo(-r, -r * 0.35, -r * 0.6, -r * 1.35, 0, -r * 0.55);
      ctx.bezierCurveTo(r * 0.6, -r * 1.35, r, -r * 0.35, 0, r * 0.45);
      ctx.fill();
      ctx.restore();
    } else if (p.kind === 'bubble') {
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      ctx.translate(p.x, p.y);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2.5;
      ctx.fillStyle = `${p.color}28`;
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-p.size * 0.32, -p.size * 0.32, p.size * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (p.kind === 'note' || p.kind === 'score') {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.shadowBlur = 12;
      ctx.shadowColor = p.color;
      ctx.font = `900 ${Math.round(p.size)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.label || '♪', p.x, p.y);
      ctx.restore();
    } else if (p.kind === 'coin') {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.scale(Math.max(0.2, Math.abs(Math.cos(p.angle))), 1);
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.5;
      ctx.shadowBlur = 16;
      ctx.shadowColor = '#F59E0B';
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#92400E';
      ctx.font = `900 ${Math.round(p.size * 1.1)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('¥', 0, 1);
      ctx.restore();
    } else if (p.kind === 'crystal') {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = p.color;
      ctx.shadowBlur = 14;
      ctx.shadowColor = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -p.size * 1.6);
      ctx.lineTo(p.size * 0.85, 0);
      ctx.lineTo(0, p.size * 1.6);
      ctx.lineTo(-p.size * 0.85, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (p.kind === 'rock') {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 1.5;
      ctx.fillRect(-p.size * 0.6, -p.size * 0.5, p.size * 1.2, p.size);
      ctx.strokeRect(-p.size * 0.6, -p.size * 0.5, p.size * 1.2, p.size);
      ctx.restore();
    } else {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.shadowBlur = 12;
      ctx.shadowColor = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

export function renderArchetypeFrame(rc: CanvasRenderContext) {
  const { ctx, w, h, ox, oy, elapsed, closingProgress, theme, particles, flags } = rc;
  const isClosing = closingProgress > 0;
  const fadeOut = Math.max(0, 1 - closingProgress);
  const tx = w * 0.96;

  ctx.clearRect(0, 0, w, h);

  switch (theme.archetype) {
    // =========================================================================
    // 1. 迪迦 · 哉佩利敖光线：闪耀黄金星尘汇聚 + 巨型菱形十字神光 + 紫金晶钻棱镜射线
    // =========================================================================
    case 'tiga_zeperion': {
      // Rising "children's golden light" sparkles across the whole screen
      if (!isClosing && Math.random() < 0.85) {
        particles.push({
          x: Math.random() * w,
          y: h - 10,
          vx: (ox - Math.random() * w) * 0.008,
          vy: -4 - Math.random() * 6,
          size: 4 + Math.random() * 5,
          color: Math.random() < 0.65 ? '#FDE047' : '#C084FC',
          life: 0,
          maxLife: 44 + Math.random() * 20,
          kind: Math.random() < 0.5 ? 'crystal' : 'star',
          angle: Math.random() * Math.PI,
          spin: 0.08,
        });
      }

      // Giant Sparklence Golden Cross Star expanding at Tiga's chest (0 -> 650ms)
      if (elapsed < 720) {
        const t = Math.min(1, elapsed / 420);
        const crossAlpha = elapsed < 420 ? t : Math.max(0, 1 - (elapsed - 420) / 300);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = crossAlpha;
        drawFourPointStar(ctx, ox, oy, 38 + t * 88, elapsed * 0.003, '#FDE047', crossAlpha);
        drawFourPointStar(ctx, ox, oy, 22 + t * 58, -elapsed * 0.005, '#FFFFFF', crossAlpha);
        ctx.restore();
      }

      // Tapered Violet-Gold Diamond Prism Beam + Orbiting Crystals (340ms -> end)
      if (elapsed >= 340) {
        const ext = Math.min(1, (elapsed - 340) / 280);
        const endX = ox + (tx - ox) * ext;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = fadeOut;

        // Wide radiant purple-gold prism ribbon
        const grad = ctx.createLinearGradient(ox, oy - 75, ox, oy + 75);
        grad.addColorStop(0, 'rgba(168,85,247,0)');
        grad.addColorStop(0.22, '#A855F7');
        grad.addColorStop(0.5, '#FFFFFF');
        grad.addColorStop(0.78, '#FACC15');
        grad.addColorStop(1, 'rgba(250,204,21,0)');
        ctx.fillStyle = grad;
        ctx.shadowBlur = 45;
        ctx.shadowColor = '#A855F7';
        ctx.beginPath();
        ctx.moveTo(ox, oy - 20);
        ctx.lineTo(endX, oy - 74);
        ctx.lineTo(endX, oy + 74);
        ctx.lineTo(ox, oy + 20);
        ctx.closePath();
        ctx.fill();

        // Flying Diamond Crystal Glyphs marching down the ray
        for (let i = 0; i < 6; i += 1) {
          const dt = ((elapsed - 340) * 0.0018 + i / 6) % 1;
          const dx = ox + (endX - ox) * dt;
          const dr = 16 + dt * 32;
          ctx.strokeStyle = i % 2 === 0 ? '#FEF08A' : '#E9D5FF';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(dx, oy - dr);
          ctx.lineTo(dx + dr * 0.62, oy);
          ctx.lineTo(dx, oy + dr);
          ctx.lineTo(dx - dr * 0.62, oy);
          ctx.closePath();
          ctx.stroke();
        }
        ctx.restore();
      }
      break;
    }

    // =========================================================================
    // 2. 赛罗 · 赛罗双头镖交叉连斩：两把发光回旋头镖划出8字弧线 + 巨型青翠X形斩击爆裂
    // =========================================================================
    case 'zero_sluggers': {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fadeOut;

      // Continuous figure-8 twin boomerang orbits for the full battle shout!
      const leadTheta = elapsed * 0.0042;
      const cx = w * 0.56;
      const cy = h * 0.46;
      const rx = w * 0.34;
      const ry = h * 0.27;

      const drawArcTrail = (sign: number, color: string) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 10;
        ctx.shadowBlur = 24;
        ctx.shadowColor = color;
        ctx.beginPath();
        const steps = 38;
        const trailArc = Math.min(leadTheta, Math.PI * 1.45);
        for (let i = 0; i <= steps; i += 1) {
          const a = leadTheta - trailArc + (i / steps) * trailArc;
          const px = cx + Math.cos(a) * rx;
          const py = cy + Math.sin(a * 2 * sign) * ry * 0.72;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        const bx = cx + Math.cos(leadTheta) * rx;
        const by = cy + Math.sin(leadTheta * 2 * sign) * ry * 0.72;
        drawSluggerBlade(ctx, bx, by, 1.35, elapsed * 0.025 * sign, color, '#FFFFFF');

        if (!isClosing) {
          particles.push({
            x: bx,
            y: by,
            vx: (Math.random() - 0.5) * 8,
            vy: (Math.random() - 0.5) * 8,
            size: 4 + Math.random() * 5,
            color: sign > 0 ? '#38BDF8' : '#34D399',
            life: 0,
            maxLife: 20,
            kind: 'star',
            angle: Math.random() * Math.PI,
            spin: 0.2,
          });
        }
      };

      drawArcTrail(1, '#38BDF8');
      drawArcTrail(-1, '#34D399');

      // Pulsing Glowing X-Cross Slash at center-right throughout the move!
      if (elapsed >= 580) {
        const slashT = Math.min(1, (elapsed - 580) / 240);
        const pulse = 0.85 + 0.22 * Math.sin(elapsed * 0.015);
        const sLen = Math.min(w, h) * 0.34 * slashT * pulse;
        const drawSlashLine = (dx: number, dy: number, col: string) => {
          ctx.strokeStyle = col;
          ctx.lineWidth = 20 * pulse;
          ctx.lineCap = 'round';
          ctx.shadowBlur = 34;
          ctx.shadowColor = col;
          ctx.beginPath();
          ctx.moveTo(cx - dx * sLen, cy - dy * sLen);
          ctx.lineTo(cx + dx * sLen, cy + dy * sLen);
          ctx.stroke();

          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.moveTo(cx - dx * sLen, cy - dy * sLen);
          ctx.lineTo(cx + dx * sLen, cy + dy * sLen);
          ctx.stroke();
        };
        drawSlashLine(1, 0.78, '#38BDF8');
        if (elapsed >= 720) drawSlashLine(1, -0.78, '#34D399');
        drawFourPointStar(ctx, cx, cy, 42 + Math.sin(elapsed * 0.03) * 10, elapsed * 0.01, '#FEF08A', fadeOut);
      }

      ctx.restore();
      break;
    }

    // =========================================================================
    // 3. 泽塔 · 泽斯蒂姆 Z 字斩爆：一笔一划全屏刻出巨型闪电 Z 圣纹，随后爆发 Z 冲击波
    // =========================================================================
    case 'z_slash_blast': {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fadeOut;

      const zx1 = w * 0.34;
      const zx2 = w * 0.84;
      const zy1 = h * 0.22;
      const zy2 = h * 0.68;

      const s1 = Math.min(1, Math.max(0, (elapsed - 140) / 260));
      const s2 = Math.min(1, Math.max(0, (elapsed - 400) / 300));
      const s3 = Math.min(1, Math.max(0, (elapsed - 700) / 260));

      const drawZStroke = (ax: number, ay: number, bx: number, by: number, frac: number) => {
        if (frac <= 0) return;
        const px = ax + (bx - ax) * frac;
        const py = ay + (by - ay) * frac;
        ctx.strokeStyle = '#0EA5E9';
        ctx.lineWidth = 34;
        ctx.lineCap = 'round';
        ctx.shadowBlur = 40;
        ctx.shadowColor = '#38BDF8';
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(px, py);
        ctx.stroke();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(px, py);
        ctx.stroke();

        drawLightningSegment(ctx, ax, ay, px, py, 28, '#FEF08A', 3, 8);
      };

      drawZStroke(zx1, zy1, zx2, zy1, s1);
      drawZStroke(zx2, zy1, zx1, zy2, s2);
      drawZStroke(zx1, zy2, zx2, zy2, s3);

      // Once the Z rune completes (960ms+), detonate giant Z shockwave & lightning bursts!
      if (elapsed >= 960) {
        const boomT = (elapsed - 960) / 1100;
        const cx = (zx1 + zx2) * 0.5;
        const cy = (zy1 + zy2) * 0.5;
        for (let r = 0; r < 3; r += 1) {
          const rad = (boomT * 520 + r * 95) % 620;
          ctx.strokeStyle = r % 2 === 0 ? '#38BDF8' : '#FACC15';
          ctx.lineWidth = 7 * Math.max(0.2, 1 - rad / 620);
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (!flags.impactTriggered) {
          flags.impactTriggered = true;
          for (let i = 0; i < 40; i += 1) {
            const ang = (Math.PI * 2 * i) / 40;
            const spd = 6 + Math.random() * 14;
            particles.push({
              x: cx,
              y: cy,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              size: 5 + Math.random() * 7,
              color: i % 2 === 0 ? '#67E8F9' : '#FDE047',
              life: 0,
              maxLife: 34,
              kind: 'star',
              angle: ang,
              spin: 0.2,
            });
          }
        }
      }
      ctx.restore();
      break;
    }

    // =========================================================================
    // 4. 泰罗 · 360° 彩虹斯特利姆超新星 / 奥特炸弹：烈焰龙卷 + 全屏放射七色彩虹太阳光柱
    // =========================================================================
    case 'taro_rainbow_nova': {
      const cx = w * 0.5;
      const cy = h * 0.45;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fadeOut;

      // Swirling 7-color Rainbow Sunburst Rays radiating 360° across the ENTIRE viewport!
      const rayCount = 21;
      const expand = Math.min(1, elapsed / 480);
      const maxLen = Math.hypot(w, h) * 0.85 * expand;
      for (let i = 0; i < rayCount; i += 1) {
        const baseA = (i / rayCount) * Math.PI * 2 + elapsed * 0.0018;
        const spread = 0.085;
        const col = RAINBOW[i % RAINBOW.length];
        const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, maxLen);
        grad.addColorStop(0, '#FFFFFF');
        grad.addColorStop(0.32, col);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(baseA - spread) * maxLen, cy + Math.sin(baseA - spread) * maxLen);
        ctx.lineTo(cx + Math.cos(baseA + spread) * maxLen, cy + Math.sin(baseA + spread) * maxLen);
        ctx.closePath();
        ctx.fill();
      }

      // Concentric Rainbow Ultra-Dynamite Flame Shockwave Rings
      for (let r = 0; r < 5; r += 1) {
        const ringR = ((elapsed * 0.55 + r * 140) % 720) + 40;
        const ringA = Math.max(0, 1 - ringR / 760);
        ctx.strokeStyle = RAINBOW[r % RAINBOW.length];
        ctx.lineWidth = 10 * ringA;
        ctx.shadowBlur = 24;
        ctx.shadowColor = RAINBOW[r % RAINBOW.length];
        ctx.globalAlpha = ringA * fadeOut;
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (!isClosing) {
        for (let k = 0; k < 3; k += 1) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 7 + Math.random() * 12;
          particles.push({
            x: cx,
            y: cy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            size: 5 + Math.random() * 6,
            color: RAINBOW[Math.floor(Math.random() * RAINBOW.length)],
            life: 0,
            maxLife: 30,
            kind: 'star',
            angle: ang,
            spin: 0.25,
          });
        }
      }
      ctx.restore();
      break;
    }

    // =========================================================================
    // 5. 布莱泽 · 螺旋光矛 × 彩虹光轮：实体双螺旋雷光长矛高空斜掷穿屏 + 旋转彩虹光轮爆裂
    // =========================================================================
    case 'blazar_spiral_spear': {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fadeOut;

      // Phase A (0 -> 480ms): Wind-up spear materializing above Blazar
      // Phase B (480ms -> 1350ms): Giant thrown double-helix spear rockets diagonally across screen!
      const throwT = Math.min(1, Math.max(0, (elapsed - 420) / 520));
      const startX = ox + 20;
      const startY = oy - 55;
      const destX = w * 0.84;
      const destY = oy + 35;
      const tipX = startX + (destX - startX) * throwT;
      const tipY = startY + (destY - startY) * throwT;
      const ang = Math.atan2(destY - startY, destX - startX);
      const spearLen = Math.min(w * 0.56, 480);

      ctx.save();
      ctx.translate(tipX, tipY);
      ctx.rotate(ang);

      // Sharp blazing diamond spearhead tip
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowBlur = 34;
      ctx.shadowColor = '#38BDF8';
      ctx.beginPath();
      ctx.moveTo(48, 0);
      ctx.lineTo(-18, -26);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-18, 26);
      ctx.closePath();
      ctx.fill();

      // Intertwined Blue & Red Double-Helix Energy Shaft (authentic Blazar red-blue motif!)
      for (const strand of [
        { color: '#38BDF8', phase: 0 },
        { color: '#EF4444', phase: Math.PI },
      ]) {
        ctx.strokeStyle = strand.color;
        ctx.lineWidth = 7;
        ctx.shadowBlur = 22;
        ctx.shadowColor = strand.color;
        ctx.beginPath();
        for (let s = 0; s <= 40; s += 1) {
          const sx = -10 - (s / 40) * spearLen;
          const sy = Math.sin(s * 0.55 - elapsed * 0.035 + strand.phase) * 18;
          if (s === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }
      // Solid bright white inner spear shaft
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(28, 0);
      ctx.lineTo(-spearLen, 0);
      ctx.stroke();
      ctx.restore();

      // Phase C (880ms+): Giant Spinning Rainbow Chakra Wheel ("彩虹光轮") blooms at impact!
      if (elapsed >= 860) {
        const wheelT = Math.min(1, (elapsed - 860) / 360);
        const wheelR = (65 + wheelT * 115) * (1 + Math.sin(elapsed * 0.03) * 0.06);
        ctx.save();
        ctx.translate(destX, destY);
        ctx.rotate(elapsed * 0.014);
        for (let i = 0; i < RAINBOW.length; i += 1) {
          const a1 = (i / RAINBOW.length) * Math.PI * 2;
          const a2 = ((i + 1) / RAINBOW.length) * Math.PI * 2;
          ctx.strokeStyle = RAINBOW[i];
          ctx.lineWidth = 18;
          ctx.shadowBlur = 24;
          ctx.shadowColor = RAINBOW[i];
          ctx.beginPath();
          ctx.arc(0, 0, wheelR, a1, a2);
          ctx.stroke();
        }
        drawFourPointStar(ctx, 0, 0, wheelR * 0.45, -elapsed * 0.02, '#FFFFFF', fadeOut);
        ctx.restore();
      }
      ctx.restore();
      break;
    }

    // =========================================================================
    // 6. 初代奥特曼 · 八分光轮三连飞盘斩 + 十字斯派修姆闪光
    // =========================================================================
    case 'ultraman_slash_discs': {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fadeOut;

      // Classic Plus-Sign (+) Specium Starlight Cross behind Ultraman
      if (elapsed < 900) {
        drawFourPointStar(ctx, ox + 15, oy, 54, 0, '#38BDF8', Math.max(0, 1 - elapsed / 900));
      }

      // 3 Spinning Jagged Ultra Slash Saw Discs flying across continuously in curved fan waves!
      const lanes = [-0.22, 0, 0.22];
      lanes.forEach((curve, idx) => {
        const localMs = elapsed - 180 - idx * 220;
        if (localMs < 0) return;
        const dt = (localMs % 1500) / 1150;
        if (dt > 1.12) return;
        const dx = ox + (w * 0.98 - ox) * dt;
        const dy = oy + Math.sin(dt * Math.PI) * h * curve;

        // Glowing curved motion trail behind each saw disc
        ctx.strokeStyle = idx === 1 ? '#38BDF8' : '#F43F5E';
        ctx.lineWidth = 10;
        ctx.shadowBlur = 20;
        ctx.shadowColor = '#38BDF8';
        ctx.beginPath();
        for (let s = 0; s <= 20; s += 1) {
          const f = Math.max(0, dt - 0.35 + (s / 20) * 0.35);
          const txp = ox + (w * 0.98 - ox) * f;
          const typ = oy + Math.sin(f * Math.PI) * h * curve;
          if (s === 0) ctx.moveTo(txp, typ);
          else ctx.lineTo(txp, typ);
        }
        ctx.stroke();

        drawSawDisc(ctx, dx, dy, idx === 1 ? 54 : 42, elapsed * 0.032, '#38BDF8');
      });

      ctx.restore();
      break;
    }

    // =========================================================================
    // 7. 赛文 · 艾梅利姆额头翠绿精密激光 + 冰斧头镖高空回旋斩
    // =========================================================================
    case 'seven_emerium_slugger': {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fadeOut;

      // Forehead origin is HIGHER than chest!
      const fx = ox - 12;
      const fy = oy - 68;
      const lockX = w * 0.78;
      const lockY = oy + 10;

      // Emerald targeting reticle locking onto right target
      const rot = elapsed * 0.008;
      ctx.save();
      ctx.translate(lockX, lockY);
      ctx.rotate(rot);
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 3.5;
      ctx.shadowBlur = 18;
      ctx.shadowColor = '#34D399';
      ctx.beginPath();
      ctx.arc(0, 0, 56, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 4; i += 1) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 38, Math.sin(a) * 38);
        ctx.lineTo(Math.cos(a) * 74, Math.sin(a) * 74);
        ctx.stroke();
      }
      ctx.restore();

      // Razor-sharp emerald laser beam straight from Seven's FOREHEAD
      if (elapsed >= 220) {
        const ext = Math.min(1, (elapsed - 220) / 220);
        const lx = fx + (lockX - fx) * ext;
        const ly = fy + (lockY - fy) * ext;
        ctx.strokeStyle = '#10B981';
        ctx.lineWidth = 18;
        ctx.shadowBlur = 32;
        ctx.shadowColor = '#34D399';
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(lx, ly);
        ctx.stroke();

        ctx.strokeStyle = '#ECFDF5';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(lx, ly);
        ctx.stroke();
      }

      // Gleaming Silver Eye Slugger (冰斧) boomeranging continuously overhead throughout the line!
      const angle = elapsed * 0.0036;
      const sx = w * 0.52 - Math.cos(angle) * (w * 0.32);
      const sy = h * 0.34 - Math.sin(angle) * (h * 0.22);
      drawSluggerBlade(ctx, sx, sy, 1.45, elapsed * 0.03, '#E2E8F0', '#10B981');

      ctx.restore();
      break;
    }

    // =========================================================================
    // 8. 捷德 · 毁灭爆裂超载漩涡：黑红紫能量漩涡 + 扇形爆裂冲击锥 + 几何能量碎片
    // =========================================================================
    case 'geed_wrecking_vortex': {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fadeOut;

      // Swirling dark-crimson & indigo spiral vortex at origin
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2 + elapsed * 0.012;
        ctx.strokeStyle = i % 2 === 0 ? '#E11D48' : '#6366F1';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(ox, oy, 30 + i * 16, a, a + Math.PI * 0.9);
        ctx.stroke();
      }

      // Massive Jagged Fan-Shaped Overload Burst Cone (wider & wilder than normal beams!)
      if (elapsed >= 340) {
        const ext = Math.min(1, (elapsed - 340) / 260);
        const endX = ox + (tx - ox) * ext;
        const coneH = h * 0.38;
        const grad = ctx.createLinearGradient(ox, oy, endX, oy);
        grad.addColorStop(0, '#FFFFFF');
        grad.addColorStop(0.25, '#E11D48');
        grad.addColorStop(0.7, '#6366F1');
        grad.addColorStop(1, 'rgba(225,29,72,0.1)');
        ctx.fillStyle = grad;
        ctx.shadowBlur = 45;
        ctx.shadowColor = '#E11D48';
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(endX, oy - coneH);
        ctx.lineTo(endX, oy + coneH);
        ctx.closePath();
        ctx.fill();

        for (let b = 0; b < 5; b += 1) {
          drawLightningSegment(
            ctx,
            ox,
            oy,
            endX,
            oy + ((b - 2) / 2) * coneH * 0.85,
            50,
            b % 2 === 0 ? '#FBBF24' : '#FB7185',
            3.5,
          );
        }
      }
      ctx.restore();
      break;
    }

    // =========================================================================
    // 9. 雷欧 · 高空烈焰流星飞踢：从左上高空以35°斜冲砸向右下，爆出炽热陨石坑冲击环
    // =========================================================================
    case 'leo_meteor_kick': {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fadeOut;

      const diveT = Math.min(1, elapsed / 760);
      const sx = w * 0.1;
      const sy = h * 0.14;
      const ex = w * 0.78;
      const ey = h * 0.66;
      const mx = sx + (ex - sx) * diveT;
      const my = sy + (ey - sy) * diveT;

      // Giant blazing diagonal comet flame trail
      const grad = ctx.createLinearGradient(sx, sy, mx, my);
      grad.addColorStop(0, 'rgba(239,68,68,0)');
      grad.addColorStop(0.5, '#F97316');
      grad.addColorStop(1, '#FEF08A');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 64;
      ctx.lineCap = 'round';
      ctx.shadowBlur = 42;
      ctx.shadowColor = '#EF4444';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(mx, my);
      ctx.stroke();

      // Blazing Flame Comet Head
      const orbG = ctx.createRadialGradient(mx, my, 8, mx, my, 88);
      orbG.addColorStop(0, '#FFFFFF');
      orbG.addColorStop(0.35, '#FEF08A');
      orbG.addColorStop(0.7, '#EF4444');
      orbG.addColorStop(1, 'rgba(239,68,68,0)');
      ctx.fillStyle = orbG;
      ctx.beginPath();
      ctx.arc(mx, my, 88, 0, Math.PI * 2);
      ctx.fill();

      // Ground Crater Elliptical Shockwaves + Rising Magma Pillars on Impact (740ms+)
      if (elapsed >= 720) {
        const impT = (elapsed - 720) / 1200;
        for (let r = 0; r < 4; r += 1) {
          const rad = (impT * 380 + r * 75) % 440;
          ctx.strokeStyle = r % 2 === 0 ? '#FEF08A' : '#EF4444';
          ctx.lineWidth = 9 * Math.max(0.15, 1 - rad / 440);
          ctx.beginPath();
          ctx.ellipse(ex, ey + 14, rad, rad * 0.34, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (!flags.impactTriggered) {
          flags.impactTriggered = true;
          for (let i = 0; i < 36; i += 1) {
            particles.push({
              x: ex + (Math.random() - 0.5) * 60,
              y: ey,
              vx: (Math.random() - 0.5) * 16,
              vy: -6 - Math.random() * 14,
              size: 6 + Math.random() * 8,
              color: i % 2 === 0 ? '#F97316' : '#FEF08A',
              life: 0,
              maxLife: 38,
              kind: i % 3 === 0 ? 'rock' : 'star',
              angle: Math.random() * Math.PI,
              spin: 0.2,
            });
          }
        }
      }
      ctx.restore();
      break;
    }

    // =========================================================================
    // 10. 贝利亚 · 终极战斗仪暗黑裂隙：暗红黑紫斜劈空间裂缝 + 狂暴黑红雷电触须
    // =========================================================================
    case 'belial_space_rift': {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fadeOut;

      const slashT = Math.min(1, elapsed / 380);
      const rx1 = w * 0.25;
      const ry1 = h * 0.16;
      const rx2 = w * 0.88;
      const ry2 = h * 0.72;
      const cx = rx1 + (rx2 - rx1) * slashT;
      const cy = ry1 + (ry2 - ry1) * slashT;

      // Dark crimson-purple space rift jagged tear
      ctx.strokeStyle = '#7E22CE';
      ctx.lineWidth = 42;
      ctx.lineCap = 'round';
      ctx.shadowBlur = 45;
      ctx.shadowColor = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(rx1, ry1);
      ctx.lineTo(cx, cy);
      ctx.stroke();

      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(rx1, ry1);
      ctx.lineTo(cx, cy);
      ctx.stroke();

      drawLightningSegment(ctx, rx1, ry1, cx, cy, 40, '#FFE4E6', 5, 14);

      // Writhing dark lightning tendrils branching out from the rift
      if (elapsed >= 340) {
        for (let i = 0; i < 6; i += 1) {
          const frac = (i + 1) / 7;
          const bx = rx1 + (rx2 - rx1) * frac;
          const by = ry1 + (ry2 - ry1) * frac;
          const ang = (i % 2 === 0 ? -1 : 1) * (1.1 + Math.random() * 0.5);
          drawLightningSegment(
            ctx,
            bx,
            by,
            bx + Math.cos(ang) * 190,
            by + Math.sin(ang) * 190,
            45,
            i % 2 === 0 ? '#EF4444' : '#A855F7',
            3.5,
            8,
          );
        }
      }
      ctx.restore();
      break;
    }

    // =========================================================================
    // 11. 哥莫拉 · 新月角超振动波：从巨角尖爆发层层黄金椭圆声波环 + 飞溅发光岩石
    // =========================================================================
    case 'gomora_sonic_waves': {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fadeOut;

      const hornX = ox + 10;
      const hornY = oy - 56;
      const waveCount = 8;
      for (let i = 0; i < waveCount; i += 1) {
        const lt = ((elapsed * 0.0014) + i / waveCount) % 1;
        const wx = hornX + (tx - hornX) * lt;
        const wy = hornY + lt * 70;
        const rx = 20 + lt * 48;
        const ry = 42 + lt * (h * 0.34);
        ctx.strokeStyle = i % 2 === 0 ? '#F59E0B' : '#FEF08A';
        ctx.lineWidth = 12 * (1 - lt * 0.55);
        ctx.shadowBlur = 26;
        ctx.shadowColor = '#EA580C';
        ctx.beginPath();
        ctx.ellipse(wx, wy, rx, ry, 0.14, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Flying seismic rocks shaken loose across the ground
      if (!isClosing && Math.random() < 0.7) {
        particles.push({
          x: ox + 80 + Math.random() * (w * 0.7),
          y: h * 0.74,
          vx: 3 + Math.random() * 7,
          vy: -6 - Math.random() * 9,
          size: 8 + Math.random() * 10,
          color: '#B45309',
          life: 0,
          maxLife: 34,
          kind: 'rock',
          angle: Math.random() * Math.PI,
          spin: 0.18,
        });
      }
      ctx.restore();
      break;
    }

    // =========================================================================
    // 12. 巴尔坦星人 · 忍者分身术 × 白色冰冻光线：全屏巨型六角雪花冰晶 + 汇聚寒冰棱镜网
    // =========================================================================
    case 'baltan_clones_freeze': {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fadeOut;

      // Converging icy freeze rays from all 5 ninja clone positions to center-right crystal
      const targetX = w * 0.52;
      const targetY = h * 0.45;
      const cloneXs = [0.16, 0.32, 0.5, 0.68, 0.84];
      cloneXs.forEach((frac, idx) => {
        const sx = w * frac;
        const sy = h * (idx % 2 === 0 ? 0.25 : 0.65);
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 0.02 + idx);
        ctx.strokeStyle = idx % 2 === 0 ? '#67E8F9' : '#E0F2FE';
        ctx.lineWidth = 5 + pulse * 5;
        ctx.shadowBlur = 20;
        ctx.shadowColor = '#06B6D4';
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(targetX, targetY);
        ctx.stroke();
      });

      // Giant spinning 6-pointed Ice Crystal Snowflake blooming at center!
      const snowR = Math.min(w, h) * 0.22 * Math.min(1, elapsed / 450);
      drawSnowflake(ctx, targetX, targetY, snowR, elapsed * 0.004, '#ECFEFF', fadeOut);
      drawSnowflake(ctx, targetX, targetY, snowR * 0.58, -elapsed * 0.008, '#67E8F9', fadeOut);

      if (!isClosing && Math.random() < 0.85) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h * 0.8,
          vx: (Math.random() - 0.5) * 4,
          vy: 1.5 + Math.random() * 3,
          size: 10 + Math.random() * 14,
          color: Math.random() < 0.5 ? '#ECFEFF' : '#67E8F9',
          life: 0,
          maxLife: 40,
          kind: 'snowflake',
          angle: Math.random() * Math.PI,
          spin: 0.07,
        });
      }
      ctx.restore();
      break;
    }

    // =========================================================================
    // 13. 杰顿 · 八角反射盾 × 一兆度三连火球：黄金八边形光盾先张开，再齐射3颗岩浆太阳火球
    // =========================================================================
    case 'zetton_fireball_barrier': {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fadeOut;

      // Golden Octagonal Energy Barrier Shield right in front of Zetton
      const shX = ox + 58;
      const shY = oy;
      const shR = 96 + Math.sin(elapsed * 0.025) * 6;
      ctx.strokeStyle = '#FDE047';
      ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
      ctx.lineWidth = 6;
      ctx.shadowBlur = 28;
      ctx.shadowColor = '#F59E0B';
      ctx.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const a = (i * Math.PI) / 4 + Math.PI / 8;
        const px = shX + Math.cos(a) * shR * 0.65;
        const py = shY + Math.sin(a) * shR;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Continuous volleys of Blazing 1-Trillion-Degree Fireballs launching from behind barrier!
      [-110, 0, 110].forEach((yOff, idx) => {
        const lm = elapsed - 220 - idx * 280;
        if (lm < 0) return;
        const ft = (lm % 1650) / 1050;
        if (ft > 1.1) return;
        const fx = shX + (w * 0.96 - shX) * ft;
        const fy = oy + yOff * ft;
        const orbR = idx === 1 ? 66 : 48;

        const g = ctx.createRadialGradient(fx, fy, 6, fx, fy, orbR * 1.45);
        g.addColorStop(0, '#FFFFFF');
        g.addColorStop(0.32, '#FEF08A');
        g.addColorStop(0.68, '#F97316');
        g.addColorStop(1, 'rgba(220,38,38,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(fx, fy, orbR * 1.45, 0, Math.PI * 2);
        ctx.fill();

        if (!isClosing) {
          particles.push({
            x: fx - 24,
            y: fy + (Math.random() - 0.5) * 32,
            vx: -5 - Math.random() * 6,
            vy: (Math.random() - 0.5) * 5,
            size: 5 + Math.random() * 6,
            color: idx % 2 === 0 ? '#FEF08A' : '#F97316',
            life: 0,
            maxLife: 20,
            kind: 'star',
            angle: Math.random() * Math.PI,
            spin: 0.2,
          });
        }
      });
      ctx.restore();
      break;
    }

    // =========================================================================
    // 14. 艾雷王 · 50万伏特全屏分支雷暴 × 飞舞月牙光刃（彻底告别横杠！）
    // =========================================================================
    case 'eleking_thunder_crescents': {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fadeOut;

      // Wild full-screen branching 500kV Tesla Thunderbolts zig-zagging in 5 directions!
      const targets = [
        [w * 0.92, h * 0.14],
        [w * 0.94, h * 0.34],
        [w * 0.95, h * 0.52],
        [w * 0.90, h * 0.72],
        [w * 0.64, h * 0.12],
      ];
      targets.forEach(([tx2, ty2], idx) => {
        drawLightningSegment(
          ctx,
          ox + 20,
          oy,
          tx2,
          ty2,
          75,
          idx % 2 === 0 ? '#FEF08A' : '#38BDF8',
          idx === 2 ? 5.5 : 3.2,
          12,
        );
        // Sub-fork branches
        const midX = ox + (tx2 - ox) * 0.55;
        const midY = oy + (ty2 - oy) * 0.55;
        drawLightningSegment(
          ctx,
          midX,
          midY,
          midX + 120,
          midY + (idx % 2 === 0 ? -95 : 95),
          45,
          '#FFFFFF',
          2,
          6,
        );
      });

      // Continuous Golden Crescent Moon Blades ("月牙光刃") slicing across!
      [-90, 0, 90].forEach((yOff, idx) => {
        const lm = elapsed - 180 - idx * 240;
        if (lm < 0) return;
        const ct = (lm % 1450) / 960;
        if (ct > 1.1) return;
        const cx = ox + (w * 0.96 - ox) * ct;
        const cy = oy + yOff * (0.4 + ct * 0.8);
        drawCrescentBlade(ctx, cx, cy, 46, Math.sin(ct * 3) * 0.3, '#FACC15');
      });

      ctx.restore();
      break;
    }

    // =========================================================================
    // 15. 皮古蒙 · 友善爱心彩虹泡泡音符雨（温馨可爱，零攻击光柱）
    // =========================================================================
    case 'pigmon_heart_bubbles': {
      if (!isClosing) {
        const pastel = ['#FB7185', '#F472B6', '#FDE047', '#38BDF8', '#A78BFA', '#34D399'];
        for (let k = 0; k < 2; k += 1) {
          const r = Math.random();
          const kind = r < 0.45 ? 'heart' : r < 0.78 ? 'bubble' : 'note';
          particles.push({
            x: w * 0.15 + Math.random() * w * 0.75,
            y: h * 0.78,
            vx: (Math.random() - 0.5) * 4.5,
            vy: -3.5 - Math.random() * 5.5,
            size: kind === 'note' ? 28 + Math.random() * 14 : 14 + Math.random() * 18,
            color: pastel[Math.floor(Math.random() * pastel.length)],
            life: 0,
            maxLife: 62 + Math.random() * 24,
            kind,
            angle: Math.random() * Math.PI * 2,
            spin: 0.08,
            label: Math.random() < 0.5 ? '♪' : '♫',
          });
        }
      }
      // Soft rainbow halo rings gently expanding around Pigmon
      ctx.save();
      ctx.globalAlpha = fadeOut * 0.65;
      for (let i = 0; i < 3; i += 1) {
        const rr = ((elapsed * 0.28 + i * 160) % 480) + 40;
        ctx.strokeStyle = ['#FB7185', '#FDE047', '#38BDF8'][i];
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.45, rr, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    // =========================================================================
    // 16. 卡内贡 · 叮当金币大喷泉 + 绿色胸口计数加分数字
    // =========================================================================
    case 'kanegon_coin_fountain': {
      const cx = w * 0.5;
      const cy = h * 0.48;
      if (!isClosing) {
        for (let k = 0; k < 3; k += 1) {
          particles.push({
            x: cx + (Math.random() - 0.5) * 40,
            y: cy,
            vx: (Math.random() - 0.5) * 16,
            vy: -8 - Math.random() * 11,
            size: 16 + Math.random() * 11,
            color: '#FACC15',
            life: 0,
            maxLife: 64 + Math.random() * 24,
            kind: 'coin',
            angle: Math.random() * Math.PI * 2,
            spin: 0.22 + Math.random() * 0.14,
          });
        }
        if (Math.random() < 0.28) {
          particles.push({
            x: cx + (Math.random() - 0.5) * w * 0.55,
            y: cy + (Math.random() - 0.5) * 120,
            vx: 0,
            vy: -2.4,
            size: 26,
            color: '#34D399',
            life: 0,
            maxLife: 45,
            kind: 'score',
            angle: 0,
            spin: 0,
            label: ['+100', '+500', '+999', '¥¥¥'][Math.floor(Math.random() * 4)],
          });
        }
      }
      // Glowing green digital chest counter ring
      ctx.save();
      ctx.globalAlpha = fadeOut * 0.75;
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 6;
      ctx.shadowBlur = 24;
      ctx.shadowColor = '#10B981';
      ctx.beginPath();
      ctx.arc(cx, cy, 85 + Math.sin(elapsed * 0.025) * 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      break;
    }
  }

  renderParticles(ctx, particles);
}
