import Phaser from 'phaser';
import { ARENA } from '../config/constants';

function createCanvasTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) return;
  const ctx = texture.getContext();
  ctx.clearRect(0, 0, width, height);
  draw(ctx, width, height);
  texture.refresh();
}

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  sides: number,
  rotation = 0,
): void {
  ctx.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const angle = rotation + (i * Math.PI * 2) / sides;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

/**
 * Generates crisp, original high-DPI geometric textures procedurally via Phaser's
 * CanvasTexture manager so zero external image assets are required.
 */
export function generateGameTextures(scene: Phaser.Scene): void {
  // 1. Minimalist dark charcoal arena grid tile
  const tileSize = ARENA.gridSize * 4;
  createCanvasTexture(scene, 'arena-grid-tile', tileSize, tileSize, (ctx, w, h) => {
    ctx.fillStyle = '#111317';
    ctx.fillRect(0, 0, w, h);

    // Subtle minor grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += ARENA.gridSize) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += ARENA.gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
      ctx.stroke();
    }

    // Crisp corner crosshairs at major intersections
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0.5, 0);
    ctx.lineTo(0.5, 9);
    ctx.moveTo(0, 0.5);
    ctx.lineTo(9, 0.5);
    ctx.stroke();
  });

  // 2. Player core: glowing cyan geometric octagon with luminous center
  createCanvasTexture(scene, 'player-core', 80, 80, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    // Soft outer cyan radial aura
    const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 38);
    glow.addColorStop(0, 'rgba(34, 211, 238, 0.42)');
    glow.addColorStop(0.55, 'rgba(34, 211, 238, 0.14)');
    glow.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Outer geometric ring
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.72)';
    ctx.lineWidth = 2;
    drawPolygon(ctx, cx, cy, 20, 8, Math.PI / 8);
    ctx.stroke();

    // Inner filled core
    ctx.fillStyle = '#0B2B36';
    drawPolygon(ctx, cx, cy, 15, 8, Math.PI / 8);
    ctx.fill();

    // Glowing cyan rim
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 2.4;
    drawPolygon(ctx, cx, cy, 15, 8, Math.PI / 8);
    ctx.stroke();

    // Bright cyan-white inner diamond
    ctx.fillStyle = '#CFFAFE';
    drawPolygon(ctx, cx, cy, 7.5, 4, 0);
    ctx.fill();
  });

  // 3. Player directional turret indicator (points right at angle 0)
  createCanvasTexture(scene, 'player-turret', 64, 32, (ctx, w, h) => {
    const cy = h / 2;
    ctx.save();
    ctx.shadowColor = 'rgba(34, 211, 238, 0.8)';
    ctx.shadowBlur = 8;

    // Sleek minimalist chevron pointer
    ctx.fillStyle = '#67E8F9';
    ctx.beginPath();
    ctx.moveTo(w - 8, cy);
    ctx.lineTo(w - 22, cy - 5.5);
    ctx.lineTo(w - 18, cy);
    ctx.lineTo(w - 22, cy + 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });

  // 4. Cyan projectile bolt (oriented right at angle 0)
  createCanvasTexture(scene, 'projectile-bolt', 44, 22, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    // Soft trail glow
    const grad = ctx.createLinearGradient(4, cy, w - 4, cy);
    grad.addColorStop(0, 'rgba(34, 211, 238, 0)');
    grad.addColorStop(0.55, 'rgba(34, 211, 238, 0.55)');
    grad.addColorStop(1, 'rgba(207, 250, 254, 0.95)');

    ctx.fillStyle = grad;
    drawRoundedRect(ctx, 6, cy - 4.5, w - 12, 9, 4.5);
    ctx.fill();

    // Crisp bright inner core
    ctx.fillStyle = '#ECFEFF';
    drawRoundedRect(ctx, cx - 2, cy - 2.2, 16, 4.4, 2.2);
    ctx.fill();
  });

  // 5. Enemy: Stalker (Sharp glowing red diamond)
  createCanvasTexture(scene, 'enemy-stalker', 60, 60, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 27);
    glow.addColorStop(0, 'rgba(239, 68, 68, 0.36)');
    glow.addColorStop(0.6, 'rgba(239, 68, 68, 0.1)');
    glow.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#3B1115';
    drawPolygon(ctx, cx, cy, 15, 4, 0);
    ctx.fill();

    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 2.4;
    drawPolygon(ctx, cx, cy, 15, 4, 0);
    ctx.stroke();

    ctx.fillStyle = '#FCA5A5';
    drawPolygon(ctx, cx, cy, 5.5, 4, 0);
    ctx.fill();
  });

  // 6. Enemy: Rusher (Fast red dart/chevron pointing right at angle 0)
  createCanvasTexture(scene, 'enemy-rusher', 56, 56, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    const glow = ctx.createRadialGradient(cx, cy, 3, cx, cy, 24);
    glow.addColorStop(0, 'rgba(248, 113, 113, 0.38)');
    glow.addColorStop(1, 'rgba(248, 113, 113, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    ctx.beginPath();
    ctx.moveTo(cx + 15, cy);
    ctx.lineTo(cx - 12, cy - 11);
    ctx.lineTo(cx - 6, cy);
    ctx.lineTo(cx - 12, cy + 11);
    ctx.closePath();

    ctx.fillStyle = '#451218';
    ctx.fill();
    ctx.strokeStyle = '#F87171';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.fillStyle = '#FEE2E2';
    ctx.beginPath();
    ctx.arc(cx + 2, cy, 3, 0, Math.PI * 2);
    ctx.fill();
  });

  // 7. Enemy: Brute (Heavy armored crimson hexagon)
  createCanvasTexture(scene, 'enemy-brute', 84, 84, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 38);
    glow.addColorStop(0, 'rgba(220, 38, 38, 0.42)');
    glow.addColorStop(0.65, 'rgba(220, 38, 38, 0.12)');
    glow.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#330E12';
    drawPolygon(ctx, cx, cy, 23, 6, Math.PI / 6);
    ctx.fill();

    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 3;
    drawPolygon(ctx, cx, cy, 23, 6, Math.PI / 6);
    ctx.stroke();

    ctx.strokeStyle = '#F87171';
    ctx.lineWidth = 1.6;
    drawPolygon(ctx, cx, cy, 14, 6, Math.PI / 6);
    ctx.stroke();

    ctx.fillStyle = '#FECACA';
    drawPolygon(ctx, cx, cy, 6, 6, Math.PI / 6);
    ctx.fill();
  });

  // 8. Violet XP orb (small diamond crystal)
  createCanvasTexture(scene, 'xp-orb-small', 36, 36, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 16);
    glow.addColorStop(0, 'rgba(168, 85, 247, 0.55)');
    glow.addColorStop(0.6, 'rgba(168, 85, 247, 0.16)');
    glow.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#A855F7';
    drawPolygon(ctx, cx, cy, 6.5, 4, 0);
    ctx.fill();

    ctx.fillStyle = '#F3E8FF';
    drawPolygon(ctx, cx, cy, 3, 4, 0);
    ctx.fill();
  });

  // 9. Violet XP orb (large radiant crystal for Brutes)
  createCanvasTexture(scene, 'xp-orb-large', 48, 48, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    const glow = ctx.createRadialGradient(cx, cy, 3, cx, cy, 22);
    glow.addColorStop(0, 'rgba(192, 132, 252, 0.72)');
    glow.addColorStop(0.55, 'rgba(168, 85, 247, 0.24)');
    glow.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#D8B4FE';
    ctx.lineWidth = 1.6;
    drawPolygon(ctx, cx, cy, 11, 4, 0);
    ctx.stroke();

    ctx.fillStyle = '#A855F7';
    drawPolygon(ctx, cx, cy, 8.5, 4, 0);
    ctx.fill();

    ctx.fillStyle = '#FAF5FF';
    drawPolygon(ctx, cx, cy, 4, 4, 0);
    ctx.fill();
  });

  // 10. Targeting lock reticle (minimalist corner brackets around locked enemy)
  createCanvasTexture(scene, 'target-reticle', 56, 56, (ctx, w, h) => {
    const pad = 8;
    const len = 9;
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.82)';
    ctx.lineWidth = 1.75;

    // Top-left
    ctx.beginPath();
    ctx.moveTo(pad, pad + len);
    ctx.lineTo(pad, pad);
    ctx.lineTo(pad + len, pad);
    // Top-right
    ctx.moveTo(w - pad - len, pad);
    ctx.lineTo(w - pad, pad);
    ctx.lineTo(w - pad, pad + len);
    // Bottom-right
    ctx.moveTo(w - pad, h - pad - len);
    ctx.lineTo(w - pad, h - pad);
    ctx.lineTo(w - pad - len, h - pad);
    // Bottom-left
    ctx.moveTo(pad + len, h - pad);
    ctx.lineTo(pad, h - pad);
    ctx.lineTo(pad, h - pad - len);
    ctx.stroke();
  });

  // 11. Geometric particle shard (tintable white diamond)
  createCanvasTexture(scene, 'particle-shard', 14, 14, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = '#FFFFFF';
    drawPolygon(ctx, cx, cy, 5, 4, 0);
    ctx.fill();
  });

  // 12. Soft glow dot particle (tintable)
  createCanvasTexture(scene, 'particle-glow', 20, 20, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, 9);
    glow.addColorStop(0, 'rgba(255, 255, 255, 1)');
    glow.addColorStop(0.45, 'rgba(255, 255, 255, 0.45)');
    glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  });
}
