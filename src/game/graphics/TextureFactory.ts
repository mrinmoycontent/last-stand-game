import Phaser from 'phaser';
import {
  createCanvasTexture,
  drawChamferedRect,
  drawPolygon,
  drawRivet,
  generateEnvironmentTextures,
} from './EnvironmentArtwork';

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

function createAnimatedSheet(
  scene: Phaser.Scene,
  key: string,
  frameW: number,
  frameH: number,
  frameCount: number,
  drawFrame: (
    ctx: CanvasRenderingContext2D,
    ox: number,
    oy: number,
    w: number,
    h: number,
    frame: number,
  ) => void,
): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, frameW * frameCount, frameH);
  if (!texture) return;
  const ctx = texture.getContext();
  ctx.clearRect(0, 0, frameW * frameCount, frameH);

  for (let i = 0; i < frameCount; i += 1) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(i * frameW, 0, frameW, frameH);
    ctx.clip();
    drawFrame(ctx, i * frameW, 0, frameW, frameH, i);
    ctx.restore();
    texture.add(i, 0, i * frameW, 0, frameW, frameH);
  }

  texture.refresh();
}

function registerSafeAnim(
  scene: Phaser.Scene,
  animKey: string,
  textureKey: string,
  frameCount: number,
  frameRate: number,
  repeat = -1,
): void {
  if (scene.anims.exists(animKey)) return;
  const frames: Phaser.Types.Animations.AnimationFrame[] = [];
  for (let i = 0; i < frameCount; i += 1) {
    frames.push({ key: textureKey, frame: i });
  }
  scene.anims.create({
    key: animKey,
    frames,
    frameRate,
    repeat,
  });
}

/**
 * Generates upgraded multi-frame procedural 2D spritesheets, VFX sequences, projectiles,
 * and 4 distinct environment asset kits for Last Stand v1.6.
 */
export function generateGameTextures(scene: Phaser.Scene): void {
  // Generate all 4 distinct campaign & endless environment textures
  generateEnvironmentTextures(scene);

  // Common Central Reactor Turbine Rotor (220x220)
  createCanvasTexture(scene, 'arena-reactor-turbine', 220, 220, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    for (let i = 0; i < 6; i += 1) {
      const a = (i * Math.PI * 2) / 6;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.fillStyle = '#1B212B';
      ctx.strokeStyle = 'rgba(237, 232, 220, 0.1)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(22, -6);
      ctx.lineTo(94, -15);
      ctx.lineTo(98, 4);
      ctx.lineTo(22, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = '#1F2631';
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(77, 154, 155, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  });

  // =========================================================================
  // ANIMATED PLAYABLE OPERATORS (4-frame spritesheets, 104x104 each)
  // =========================================================================

  // 1A. VANGUARD (4 frames: piston outriggers + shoulder capacitor pulse)
  createAnimatedSheet(scene, 'player-core-vanguard', 104, 104, 4, (ctx, ox, oy, w, h, f) => {
    const cx = ox + w / 2;
    const cy = oy + h / 2;
    const step = Math.sin((f / 4) * Math.PI * 2) * 1.8;

    const shadow = ctx.createRadialGradient(cx, cy + 3, 8, cx, cy + 3, 38);
    shadow.addColorStop(0, 'rgba(0, 0, 0, 0.68)');
    shadow.addColorStop(0.7, 'rgba(0, 0, 0, 0.28)');
    shadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadow;
    ctx.fillRect(ox, oy, w, h);

    // 4 articulated outrigger stabilizer treads with piston motion
    for (let i = 0; i < 4; i += 1) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const offset = i % 2 === 0 ? step : -step;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.fillStyle = '#171C24';
      ctx.strokeStyle = '#455063';
      ctx.lineWidth = 1.4;
      drawChamferedRect(ctx, 13 + offset, -7.5, 13.5, 15, 3);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(237, 232, 220, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(17 + offset, -5);
      ctx.lineTo(17 + offset, 5);
      ctx.moveTo(21.5 + offset, -5);
      ctx.lineTo(21.5 + offset, 5);
      ctx.stroke();
      ctx.restore();
    }

    const hullGrad = ctx.createLinearGradient(cx - 21, cy - 21, cx + 21, cy + 21);
    hullGrad.addColorStop(0, '#323B4B');
    hullGrad.addColorStop(0.5, '#1E242E');
    hullGrad.addColorStop(1, '#12161D');
    ctx.fillStyle = hullGrad;
    drawPolygon(ctx, cx, cy, 21, 8, Math.PI / 8);
    ctx.fill();

    ctx.strokeStyle = '#758296';
    ctx.lineWidth = 1.7;
    ctx.stroke();

    // Animated desaturated teal shoulder cowls
    ctx.strokeStyle = f % 2 === 0 ? '#4D9A9B' : '#72B9B8';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 4; i += 1) {
      const start = (i * Math.PI) / 2 - 0.34;
      const end = (i * Math.PI) / 2 + 0.34;
      ctx.beginPath();
      ctx.arc(cx, cy, 17, start, end);
      ctx.stroke();
    }

    ctx.fillStyle = '#242B37';
    drawPolygon(ctx, cx, cy, 13.5, 8, Math.PI / 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(237, 232, 220, 0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();

    drawRivet(ctx, cx - 10, cy - 10, 1);
    drawRivet(ctx, cx + 10, cy - 10, 1);
    drawRivet(ctx, cx - 10, cy + 10, 1);
    drawRivet(ctx, cx + 10, cy + 10, 1);

    ctx.fillStyle = '#0A0C10';
    ctx.beginPath();
    ctx.arc(cx, cy, 8.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4D9A9B';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  });

  // 1B. STRIKER (4 frames: pulsing amber vector thrusters + intake flare)
  createAnimatedSheet(scene, 'player-core-striker', 104, 104, 4, (ctx, ox, oy, w, h, f) => {
    const cx = ox + w / 2;
    const cy = oy + h / 2;
    const jetLen = [9, 13, 16, 12][f];

    const shadow = ctx.createRadialGradient(cx, cy + 3, 6, cx, cy + 3, 35);
    shadow.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
    shadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadow;
    ctx.fillRect(ox, oy, w, h);

    // Thruster flames
    ctx.fillStyle = 'rgba(240, 190, 116, 0.85)';
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy - 15);
    ctx.lineTo(cx - 24 - jetLen, cy - 13);
    ctx.lineTo(cx - 24, cy - 11);
    ctx.moveTo(cx - 24, cy + 11);
    ctx.lineTo(cx - 24 - jetLen, cy + 13);
    ctx.lineTo(cx - 24, cy + 15);
    ctx.fill();

    // Dual vector thruster nacelles
    ctx.fillStyle = '#181C24';
    ctx.strokeStyle = '#D98A2B';
    ctx.lineWidth = 1.5;
    drawChamferedRect(ctx, cx - 24, cy - 17, 16, 8, 2);
    ctx.fill();
    ctx.stroke();
    drawChamferedRect(ctx, cx - 24, cy + 9, 16, 8, 2);
    ctx.fill();
    ctx.stroke();

    const frameGrad = ctx.createLinearGradient(cx - 20, cy - 18, cx + 22, cy + 18);
    frameGrad.addColorStop(0, '#363F4D');
    frameGrad.addColorStop(1, '#14181F');
    ctx.fillStyle = frameGrad;
    ctx.beginPath();
    ctx.moveTo(cx + 24, cy);
    ctx.lineTo(cx + 2, cy - 19);
    ctx.lineTo(cx - 17, cy - 13);
    ctx.lineTo(cx - 12, cy);
    ctx.lineTo(cx - 17, cy + 13);
    ctx.lineTo(cx + 2, cy + 19);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9AA5B5';
    ctx.lineWidth = 1.7;
    ctx.stroke();

    ctx.strokeStyle = f % 2 === 0 ? '#D98A2B' : '#F0BE74';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx + 18, cy - 4);
    ctx.lineTo(cx + 3, cy - 15);
    ctx.moveTo(cx + 18, cy + 4);
    ctx.lineTo(cx + 3, cy + 15);
    ctx.stroke();

    ctx.fillStyle = '#0A0C10';
    ctx.beginPath();
    ctx.arc(cx - 1, cy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#D98A2B';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });

  // 1C. ENGINEER (4 frames: pulsing violet drone bay coils)
  createAnimatedSheet(scene, 'player-core-engineer', 104, 104, 4, (ctx, ox, oy, w, h, f) => {
    const cx = ox + w / 2;
    const cy = oy + h / 2;
    const bright = f === 1 || f === 2;

    const shadow = ctx.createRadialGradient(cx, cy + 3, 10, cx, cy + 3, 40);
    shadow.addColorStop(0, 'rgba(0, 0, 0, 0.7)');
    shadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadow;
    ctx.fillRect(ox, oy, w, h);

    ctx.fillStyle = '#191D25';
    ctx.strokeStyle = bright ? '#AD8AE4' : '#8B64C7';
    ctx.lineWidth = 1.6;
    drawChamferedRect(ctx, cx - 14, cy - 25, 28, 8, 2);
    ctx.fill();
    ctx.stroke();
    drawChamferedRect(ctx, cx - 14, cy + 17, 28, 8, 2);
    ctx.fill();
    ctx.stroke();

    const rigGrad = ctx.createLinearGradient(cx - 22, cy - 20, cx + 22, cy + 20);
    rigGrad.addColorStop(0, '#323A4A');
    rigGrad.addColorStop(1, '#14171E');
    ctx.fillStyle = rigGrad;
    drawChamferedRect(ctx, cx - 21, cy - 19, 42, 38, 7);
    ctx.fill();
    ctx.strokeStyle = '#848FA2';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.strokeStyle = bright ? '#E9DDF8' : '#8B64C7';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy - 12);
    ctx.lineTo(cx + 16, cy - 12);
    ctx.moveTo(cx - 16, cy + 12);
    ctx.lineTo(cx + 16, cy + 12);
    ctx.stroke();

    drawRivet(ctx, cx - 15, cy - 15, 1.1);
    drawRivet(ctx, cx + 15, cy - 15, 1.1);
    drawRivet(ctx, cx - 15, cy + 15, 1.1);
    drawRivet(ctx, cx + 15, cy + 15, 1.1);

    ctx.fillStyle = '#0A0C10';
    ctx.beginPath();
    ctx.arc(cx, cy, 9.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#AD8AE4';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  });

  // PLAYER REACTOR CORE (36x36)
  createCanvasTexture(scene, 'player-reactor-core', 36, 36, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, 14);
    glow.addColorStop(0, 'rgba(237, 232, 220, 0.92)');
    glow.addColorStop(0.45, 'rgba(77, 154, 155, 0.65)');
    glow.addColorStop(1, 'rgba(77, 154, 155, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#E5AA56';
    for (let i = 0; i < 3; i += 1) {
      const a = (i * Math.PI * 2) / 3;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(2, -1.6);
      ctx.lineTo(7.5, -2.8);
      ctx.lineTo(7.5, 1.2);
      ctx.lineTo(2, 1.6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = '#F4EFE4';
    ctx.beginPath();
    ctx.arc(cx, cy, 2.8, 0, Math.PI * 2);
    ctx.fill();
  });

  // TURRETS + DRONE
  createCanvasTexture(scene, 'player-turret-vanguard', 88, 44, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = '#1B2029';
    ctx.strokeStyle = '#6B7687';
    ctx.lineWidth = 1.4;
    drawChamferedRect(ctx, cx - 8, cy - 9, 20, 18, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2B3340';
    ctx.strokeStyle = '#8C96A6';
    ctx.lineWidth = 1.1;
    ctx.fillRect(cx + 9, cy - 6.5, 22, 4.5);
    ctx.strokeRect(cx + 9, cy - 6.5, 22, 4.5);
    ctx.fillRect(cx + 9, cy + 2, 22, 4.5);
    ctx.strokeRect(cx + 9, cy + 2, 22, 4.5);

    ctx.fillStyle = '#14181F';
    ctx.fillRect(cx + 26, cy - 8, 5, 16);
    ctx.strokeStyle = '#EDE8DC';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx + 26, cy - 8, 5, 16);

    ctx.fillStyle = '#72B9B8';
    ctx.fillRect(cx + 6, cy - 1.2, 21, 2.4);
    ctx.fillStyle = '#EDE8DC';
    ctx.fillRect(cx - 3, cy - 1.2, 6, 2.4);
  });

  createCanvasTexture(scene, 'player-turret-striker', 88, 44, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = '#1B2029';
    ctx.strokeStyle = '#D98A2B';
    ctx.lineWidth = 1.4;
    drawChamferedRect(ctx, cx - 6, cy - 7, 16, 14, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2B3340';
    ctx.strokeStyle = '#EDE8DC';
    ctx.lineWidth = 1;
    ctx.fillRect(cx + 8, cy - 2.6, 26, 5.2);
    ctx.strokeRect(cx + 8, cy - 2.6, 26, 5.2);

    ctx.fillStyle = '#D98A2B';
    ctx.fillRect(cx + 10, cy - 5.5, 13, 1.8);
    ctx.fillRect(cx + 10, cy + 3.7, 13, 1.8);
  });

  createCanvasTexture(scene, 'player-turret-engineer', 88, 44, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = '#1A1E28';
    ctx.strokeStyle = '#8B64C7';
    ctx.lineWidth = 1.6;
    drawChamferedRect(ctx, cx - 10, cy - 10, 22, 20, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2D3544';
    ctx.strokeStyle = '#8C96A6';
    ctx.lineWidth = 1.3;
    ctx.fillRect(cx + 10, cy - 4.5, 19, 9);
    ctx.strokeRect(cx + 10, cy - 4.5, 19, 9);

    ctx.fillStyle = '#AD8AE4';
    ctx.fillRect(cx + 12, cy - 1.5, 15, 3);
    ctx.fillStyle = '#EDE8DC';
    ctx.fillRect(cx - 4, cy - 1.5, 7, 3);
  });

  createCanvasTexture(scene, 'engineer-drone', 44, 44, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 18);
    glow.addColorStop(0, 'rgba(139, 100, 199, 0.5)');
    glow.addColorStop(1, 'rgba(77, 154, 155, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#1E242E';
    ctx.strokeStyle = '#AD8AE4';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + 12, cy);
    ctx.lineTo(cx - 5, cy - 9);
    ctx.lineTo(cx - 10, cy);
    ctx.lineTo(cx - 5, cy + 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#72B9B8';
    ctx.fillRect(cx + 5, cy - 1.5, 9, 3);
    ctx.fillStyle = '#EDE8DC';
    ctx.beginPath();
    ctx.arc(cx - 1, cy, 2.8, 0, Math.PI * 2);
    ctx.fill();
  });

  // =========================================================================
  // UPGRADED ANIMATED ENEMY & BOSS SPRITESHEETS (4 frames each)
  // =========================================================================

  // STALKER (4 frames, 84x84: mandible snap cycle + pulsing visor)
  createAnimatedSheet(scene, 'enemy-stalker', 84, 84, 4, (ctx, ox, oy, w, h, f) => {
    const cx = ox + w / 2;
    const cy = oy + h / 2;
    const clamp = [0, 2.8, 4.2, 1.5][f];

    const shadow = ctx.createRadialGradient(cx, cy + 2, 4, cx, cy + 2, 30);
    shadow.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
    shadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadow;
    ctx.fillRect(ox, oy, w, h);

    const aura = ctx.createRadialGradient(cx + 4, cy, 2, cx, cy, 28);
    aura.addColorStop(0, 'rgba(194, 75, 69, 0.36)');
    aura.addColorStop(1, 'rgba(194, 75, 69, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(ox, oy, w, h);

    // Articulated rear stabilizer claws
    ctx.strokeStyle = '#4B5566';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy - 10);
    ctx.lineTo(cx - 21, cy - 15 + clamp * 0.4);
    ctx.moveTo(cx - 10, cy + 10);
    ctx.lineTo(cx - 21, cy + 15 - clamp * 0.4);
    ctx.stroke();

    // Forward animated pincer mandibles
    ctx.fillStyle = '#252B36';
    ctx.strokeStyle = '#C24B45';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + 2, cy - 12 + clamp);
    ctx.lineTo(cx + 21, cy - 7 + clamp * 0.6);
    ctx.lineTo(cx + 14, cy - 2.5 + clamp * 0.4);
    ctx.lineTo(cx + 2, cy - 5 + clamp * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx + 2, cy + 12 - clamp);
    ctx.lineTo(cx + 21, cy + 7 - clamp * 0.6);
    ctx.lineTo(cx + 14, cy + 2.5 - clamp * 0.4);
    ctx.lineTo(cx + 2, cy + 5 - clamp * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const hullGrad = ctx.createLinearGradient(cx - 17, cy - 15, cx + 15, cy + 15);
    hullGrad.addColorStop(0, '#363E4D');
    hullGrad.addColorStop(1, '#161A22');
    ctx.fillStyle = hullGrad;
    ctx.beginPath();
    ctx.moveTo(cx + 14, cy);
    ctx.lineTo(cx + 4, cy - 14.5);
    ctx.lineTo(cx - 15, cy - 10.5);
    ctx.lineTo(cx - 18, cy);
    ctx.lineTo(cx - 15, cy + 10.5);
    ctx.lineTo(cx + 4, cy + 14.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#7E899B';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#D98A2B';
    ctx.fillRect(cx + 2, cy - 4.5, 4.8, 9);
    ctx.fillStyle = f % 2 === 0 ? '#F3D4CC' : '#E5AA56';
    ctx.fillRect(cx + 3.2, cy - 2.5, 2.4, 5);

    ctx.fillStyle = '#C24B45';
    ctx.fillRect(cx - 13, cy - 3.5, 5, 7);
    drawRivet(ctx, cx - 5, cy - 8, 1);
    drawRivet(ctx, cx - 5, cy + 8, 1);
  });

  // RUSHER (4 frames, 80x80: animated flame jet + bright wing stabilizer)
  createAnimatedSheet(scene, 'enemy-rusher', 80, 80, 4, (ctx, ox, oy, w, h, f) => {
    const cx = ox + w / 2;
    const cy = oy + h / 2;
    const flame = [11, 15, 19, 14][f];

    const shadow = ctx.createRadialGradient(cx - 2, cy + 2, 3, cx, cy + 2, 26);
    shadow.addColorStop(0, 'rgba(0, 0, 0, 0.56)');
    shadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadow;
    ctx.fillRect(ox, oy, w, h);

    // Exhaust plume
    ctx.fillStyle = 'rgba(229, 170, 86, 0.9)';
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy - 5);
    ctx.lineTo(cx - 12 - flame, cy);
    ctx.lineTo(cx - 12, cy + 5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#F4EFE4';
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy - 2);
    ctx.lineTo(cx - 12 - flame * 0.55, cy);
    ctx.lineTo(cx - 12, cy + 2);
    ctx.closePath();
    ctx.fill();

    // Swept attack frame
    ctx.beginPath();
    ctx.moveTo(cx + 20, cy);
    ctx.lineTo(cx + 4, cy - 15);
    ctx.lineTo(cx - 14, cy - 11);
    ctx.lineTo(cx - 7, cy - 3.5);
    ctx.lineTo(cx - 15, cy);
    ctx.lineTo(cx - 7, cy + 3.5);
    ctx.lineTo(cx - 14, cy + 11);
    ctx.lineTo(cx + 4, cy + 15);
    ctx.closePath();

    const droneGrad = ctx.createLinearGradient(cx - 15, cy - 13, cx + 18, cy + 13);
    droneGrad.addColorStop(0, '#313946');
    droneGrad.addColorStop(1, '#151820');
    ctx.fillStyle = droneGrad;
    ctx.fill();
    ctx.strokeStyle = '#D96B52';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.strokeStyle = f % 2 === 0 ? '#E5AA56' : '#F4EFE4';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + 14, cy - 3);
    ctx.lineTo(cx + 4, cy - 10.5);
    ctx.moveTo(cx + 14, cy + 3);
    ctx.lineTo(cx + 4, cy + 10.5);
    ctx.stroke();

    ctx.fillStyle = '#0B0D11';
    ctx.beginPath();
    ctx.arc(cx + 2, cy, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F0BE74';
    ctx.beginPath();
    ctx.arc(cx + 3, cy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // BRUTE (4 frames, 120x120: piston shoulder recoil + pulsing furnace core)
  createAnimatedSheet(scene, 'enemy-brute', 120, 120, 4, (ctx, ox, oy, w, h, f) => {
    const cx = ox + w / 2;
    const cy = oy + h / 2;
    const shift = Math.sin((f / 4) * Math.PI * 2) * 1.6;
    const furnaceR = [9.5, 11, 12, 10.5][f];

    const shadow = ctx.createRadialGradient(cx, cy + 3, 12, cx, cy + 3, 48);
    shadow.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
    shadow.addColorStop(0.7, 'rgba(0, 0, 0, 0.3)');
    shadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadow;
    ctx.fillRect(ox, oy, w, h);

    // Shoulder exhaust stacks with alternating piston slide
    ctx.fillStyle = '#181C23';
    ctx.strokeStyle = '#525C6E';
    ctx.lineWidth = 1.6;
    drawChamferedRect(ctx, cx - 19 + shift, cy - 29, 17, 10, 2);
    ctx.fill();
    ctx.stroke();
    drawChamferedRect(ctx, cx - 19 - shift, cy + 19, 17, 10, 2);
    ctx.fill();
    ctx.stroke();

    const siegeGrad = ctx.createLinearGradient(cx - 24, cy - 24, cx + 24, cy + 24);
    siegeGrad.addColorStop(0, '#384152');
    siegeGrad.addColorStop(0.5, '#202631');
    siegeGrad.addColorStop(1, '#13171E');
    ctx.fillStyle = siegeGrad;
    drawChamferedRect(ctx, cx - 24, cy - 23, 44, 46, 8);
    ctx.fill();
    ctx.strokeStyle = '#7E8A9E';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Heavy sloped front ram shield
    ctx.fillStyle = '#2B323E';
    ctx.strokeStyle = '#C24B45';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx + 15, cy - 22);
    ctx.lineTo(cx + 28, cy - 13);
    ctx.lineTo(cx + 28, cy + 13);
    ctx.lineTo(cx + 15, cy + 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#D98A2B';
    ctx.fillRect(cx + 19, cy - 14, 3.8, 7.5);
    ctx.fillRect(cx + 19, cy + 6.5, 3.8, 7.5);

    ctx.fillStyle = '#0B0D11';
    drawPolygon(ctx, cx - 1, cy, 12.5, 6, Math.PI / 6);
    ctx.fill();
    ctx.strokeStyle = '#C24B45';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    const furnace = ctx.createRadialGradient(cx - 1, cy, 1, cx - 1, cy, furnaceR);
    furnace.addColorStop(0, '#F3D4CC');
    furnace.addColorStop(0.55, '#D98A2B');
    furnace.addColorStop(1, 'rgba(194, 75, 69, 0.25)');
    ctx.fillStyle = furnace;
    drawPolygon(ctx, cx - 1, cy, furnaceR * 0.85, 6, Math.PI / 6);
    ctx.fill();

    drawRivet(ctx, cx - 17, cy - 16, 1.3);
    drawRivet(ctx, cx - 17, cy + 16, 1.3);
    drawRivet(ctx, cx + 10, cy - 16, 1.3);
    drawRivet(ctx, cx + 10, cy + 16, 1.3);
  });

  // REACTOR WARDEN BOSS (4 frames, 144x144: rotating inner core + pylon charge coils)
  createAnimatedSheet(scene, 'boss-warden', 144, 144, 4, (ctx, ox, oy, w, h, f) => {
    const cx = ox + w / 2;
    const cy = oy + h / 2;
    const latticeAngle = (f * Math.PI) / 4;
    const bright = f === 1 || f === 2;

    const shadow = ctx.createRadialGradient(cx, cy, 20, cx, cy, 66);
    shadow.addColorStop(0, 'rgba(194, 75, 69, 0.28)');
    shadow.addColorStop(0.65, 'rgba(0, 0, 0, 0.42)');
    shadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadow;
    ctx.fillRect(ox, oy, w, h);

    // Side track pods
    ctx.fillStyle = '#12161D';
    ctx.strokeStyle = '#525C6E';
    ctx.lineWidth = 1.8;
    drawChamferedRect(ctx, cx - 38, cy - 52, 64, 18, 4);
    ctx.fill();
    ctx.stroke();
    drawChamferedRect(ctx, cx - 38, cy + 34, 64, 18, 4);
    ctx.fill();
    ctx.stroke();

    // Emitter pylons
    ctx.fillStyle = '#202631';
    ctx.strokeStyle = bright ? '#E5AA56' : '#C24B45';
    ctx.lineWidth = 1.7;
    drawChamferedRect(ctx, cx - 8, cy - 48, 38, 13, 3);
    ctx.fill();
    ctx.stroke();
    drawChamferedRect(ctx, cx - 8, cy + 35, 38, 13, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = bright ? '#F4EFE4' : '#D98A2B';
    ctx.fillRect(cx + 12, cy - 43.5, 14, 4.5);
    ctx.fillRect(cx + 12, cy + 39, 14, 4.5);

    // Octagonal bastion body
    const bodyGrad = ctx.createLinearGradient(cx - 42, cy - 42, cx + 42, cy + 42);
    bodyGrad.addColorStop(0, '#363E4F');
    bodyGrad.addColorStop(0.55, '#1D222C');
    bodyGrad.addColorStop(1, '#12161D');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#C24B45';
    ctx.lineWidth = 2.4;
    drawPolygon(ctx, cx - 2, cy, 43, 8, Math.PI / 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#161A22';
    ctx.strokeStyle = '#748094';
    ctx.lineWidth = 1.6;
    drawPolygon(ctx, cx - 2, cy, 27, 8, 0);
    ctx.fill();
    ctx.stroke();

    // Forward armored mandible rams
    ctx.fillStyle = '#28303E';
    ctx.strokeStyle = '#EDE8DC';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + 25, cy - 24);
    ctx.lineTo(cx + 54, cy - 12);
    ctx.lineTo(cx + 48, cy - 4);
    ctx.lineTo(cx + 25, cy - 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx + 25, cy + 24);
    ctx.lineTo(cx + 54, cy + 12);
    ctx.lineTo(cx + 48, cy + 4);
    ctx.lineTo(cx + 25, cy + 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rotating core furnace
    const coreGlow = ctx.createRadialGradient(cx - 2, cy, 2, cx - 2, cy, bright ? 20 : 17);
    coreGlow.addColorStop(0, '#F4EFE4');
    coreGlow.addColorStop(0.4, '#E5AA56');
    coreGlow.addColorStop(0.85, '#C24B45');
    coreGlow.addColorStop(1, 'rgba(194, 75, 69, 0)');
    ctx.fillStyle = coreGlow;
    ctx.beginPath();
    ctx.arc(cx - 2, cy, 19, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(cx - 2, cy);
    ctx.rotate(latticeAngle);
    ctx.strokeStyle = '#14171D';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-15, 0);
    ctx.lineTo(15, 0);
    ctx.moveTo(0, -15);
    ctx.lineTo(0, 15);
    ctx.stroke();
    ctx.restore();

    drawRivet(ctx, cx - 22, cy - 22, 1.9);
    drawRivet(ctx, cx + 16, cy - 22, 1.9);
    drawRivet(ctx, cx - 22, cy + 22, 1.9);
    drawRivet(ctx, cx + 16, cy + 22, 1.9);
  });

  // =========================================================================
  // COMBAT FX: ANIMATED MUZZLE FLASH (3 frames) + EXPLOSION BURST (6 frames)
  // =========================================================================
  createAnimatedSheet(scene, 'muzzle-flash', 52, 52, 3, (ctx, ox, oy, w, h, f) => {
    const cx = ox + w / 2 - 4;
    const cy = oy + h / 2;
    const scale = [1, 0.85, 0.55][f];
    const alpha = [0.95, 0.72, 0.35][f];

    const grad = ctx.createRadialGradient(cx + 8, cy, 2, cx + 8, cy, 20 * scale);
    grad.addColorStop(0, `rgba(244, 239, 228, ${alpha})`);
    grad.addColorStop(0.45, `rgba(114, 185, 184, ${alpha * 0.7})`);
    grad.addColorStop(1, 'rgba(77, 154, 155, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(ox, oy, w, h);

    ctx.fillStyle = `rgba(244, 239, 228, ${alpha})`;
    ctx.beginPath();
    ctx.moveTo(cx + 22 * scale, cy);
    ctx.lineTo(cx + 4, cy - 8 * scale);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + 4, cy + 8 * scale);
    ctx.closePath();
    ctx.fill();
  });

  createAnimatedSheet(scene, 'explosion-burst', 96, 96, 6, (ctx, ox, oy, w, h, f) => {
    const cx = ox + w / 2;
    const cy = oy + h / 2;
    const progress = f / 5;
    const radius = 12 + progress * 34;
    const alpha = Math.max(0.05, 1 - progress * 0.88);

    const flash = ctx.createRadialGradient(cx, cy, 2, cx, cy, radius);
    flash.addColorStop(0, `rgba(244, 239, 228, ${alpha * 0.95})`);
    flash.addColorStop(0.35, `rgba(229, 170, 86, ${alpha * 0.75})`);
    flash.addColorStop(0.7, `rgba(194, 75, 69, ${alpha * 0.4})`);
    flash.addColorStop(1, 'rgba(40, 46, 56, 0)');
    ctx.fillStyle = flash;
    ctx.fillRect(ox, oy, w, h);

    // Expanding jagged shockwave ring
    ctx.strokeStyle = `rgba(240, 190, 116, ${alpha * 0.85})`;
    ctx.lineWidth = Math.max(1, 3.2 - progress * 2.2);
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.82, 0, Math.PI * 2);
    ctx.stroke();

    // Shrapnel flecks
    ctx.fillStyle = `rgba(237, 232, 220, ${alpha * 0.8})`;
    for (let s = 0; s < 6; s += 1) {
      const a = (s * Math.PI) / 3 + f * 0.15;
      const dist = radius * 0.75;
      ctx.fillRect(cx + Math.cos(a) * dist - 1.5, cy + Math.sin(a) * dist - 1.5, 3, 3);
    }
  });

  // =========================================================================
  // PROJECTILES, XP SHARDS, RETICLES & PARTICLES
  // =========================================================================
  createCanvasTexture(scene, 'projectile-bolt', 64, 22, (ctx, w, h) => {
    const cy = h / 2;
    const wake = ctx.createLinearGradient(4, cy, w - 4, cy);
    wake.addColorStop(0, 'rgba(77, 154, 155, 0)');
    wake.addColorStop(0.45, 'rgba(77, 154, 155, 0.55)');
    wake.addColorStop(0.85, 'rgba(237, 232, 220, 0.95)');
    wake.addColorStop(1, 'rgba(244, 239, 228, 1)');
    ctx.fillStyle = wake;
    drawRoundedRect(ctx, 4, cy - 3.5, w - 8, 7, 3.5);
    ctx.fill();

    ctx.fillStyle = '#F4EFE4';
    ctx.beginPath();
    ctx.moveTo(w - 4, cy);
    ctx.lineTo(w / 2 + 2, cy - 2.6);
    ctx.lineTo(w / 2 - 12, cy);
    ctx.lineTo(w / 2 + 2, cy + 2.6);
    ctx.closePath();
    ctx.fill();
  });

  createCanvasTexture(scene, 'boss-bolt', 30, 30, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, 14);
    glow.addColorStop(0, '#F4EFE4');
    glow.addColorStop(0.38, '#E5AA56');
    glow.addColorStop(0.75, 'rgba(194, 75, 69, 0.88)');
    glow.addColorStop(1, 'rgba(194, 75, 69, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#F4EFE4';
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();
  });

  createCanvasTexture(scene, 'xp-orb-small', 40, 40, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 16);
    glow.addColorStop(0, 'rgba(139, 100, 199, 0.58)');
    glow.addColorStop(0.6, 'rgba(139, 100, 199, 0.14)');
    glow.addColorStop(1, 'rgba(139, 100, 199, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    ctx.beginPath();
    ctx.moveTo(cx + 1, cy - 9);
    ctx.lineTo(cx + 7, cy - 2);
    ctx.lineTo(cx + 3, cy + 8);
    ctx.lineTo(cx - 5, cy + 6);
    ctx.lineTo(cx - 7, cy - 3);
    ctx.closePath();
    ctx.fillStyle = '#734FB0';
    ctx.fill();
    ctx.strokeStyle = '#CBB6EE';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#2B323E';
    ctx.fillRect(cx - 5, cy + 2, 7, 4);
    ctx.fillStyle = '#E9DDF8';
    ctx.beginPath();
    ctx.moveTo(cx + 1, cy - 5);
    ctx.lineTo(cx + 3.5, cy);
    ctx.lineTo(cx + 0.5, cy + 3.5);
    ctx.lineTo(cx - 2.5, cy - 1);
    ctx.closePath();
    ctx.fill();
  });

  createCanvasTexture(scene, 'xp-orb-large', 56, 56, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const glow = ctx.createRadialGradient(cx, cy, 3, cx, cy, 24);
    glow.addColorStop(0, 'rgba(173, 138, 228, 0.72)');
    glow.addColorStop(0.55, 'rgba(139, 100, 199, 0.2)');
    glow.addColorStop(1, 'rgba(139, 100, 199, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    ctx.beginPath();
    ctx.moveTo(cx, cy - 13);
    ctx.lineTo(cx + 9, cy - 5);
    ctx.lineTo(cx + 11, cy + 4);
    ctx.lineTo(cx + 3, cy + 12);
    ctx.lineTo(cx - 6, cy + 10);
    ctx.lineTo(cx - 11, cy + 1);
    ctx.lineTo(cx - 7, cy - 8);
    ctx.closePath();
    ctx.fillStyle = '#8B64C7';
    ctx.fill();
    ctx.strokeStyle = '#E9DDF8';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#252C37';
    ctx.strokeStyle = '#8B95A6';
    ctx.lineWidth = 1;
    ctx.fillRect(cx - 10, cy - 2, 5, 6);
    ctx.strokeRect(cx - 10, cy - 2, 5, 6);
    ctx.fillRect(cx + 5, cy - 2, 5, 6);
    ctx.strokeRect(cx + 5, cy - 2, 5, 6);

    ctx.fillStyle = '#F5EEFD';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 7);
    ctx.lineTo(cx + 4.5, cy);
    ctx.lineTo(cx, cy + 6.5);
    ctx.lineTo(cx - 4.5, cy);
    ctx.closePath();
    ctx.fill();
  });

  createCanvasTexture(scene, 'target-reticle', 72, 72, (ctx, w, h) => {
    const pad = 10;
    const len = 11;
    ctx.strokeStyle = 'rgba(217, 138, 43, 0.88)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(pad, pad + len);
    ctx.lineTo(pad, pad);
    ctx.lineTo(pad + len, pad);
    ctx.moveTo(w - pad - len, pad);
    ctx.lineTo(w - pad, pad);
    ctx.lineTo(w - pad, pad + len);
    ctx.moveTo(w - pad, h - pad - len);
    ctx.lineTo(w - pad, h - pad);
    ctx.lineTo(w - pad - len, h - pad);
    ctx.moveTo(pad + len, h - pad);
    ctx.lineTo(pad, h - pad);
    ctx.lineTo(pad, h - pad - len);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(237, 232, 220, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(w / 2, 3);
    ctx.lineTo(w / 2, 8);
    ctx.moveTo(w / 2, h - 8);
    ctx.lineTo(w / 2, h - 3);
    ctx.moveTo(3, h / 2);
    ctx.lineTo(8, h / 2);
    ctx.moveTo(w - 8, h / 2);
    ctx.lineTo(w - 3, h / 2);
    ctx.stroke();
  });

  createCanvasTexture(scene, 'manual-aim-reticle', 56, 56, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.strokeStyle = 'rgba(237, 232, 220, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#72B9B8';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx, 5);
    ctx.lineTo(cx, 12);
    ctx.moveTo(cx, h - 12);
    ctx.lineTo(cx, h - 5);
    ctx.moveTo(5, cy);
    ctx.lineTo(12, cy);
    ctx.moveTo(w - 12, cy);
    ctx.lineTo(w - 5, cy);
    ctx.stroke();

    ctx.fillStyle = '#D98A2B';
    ctx.beginPath();
    ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  });

  createCanvasTexture(scene, 'hazard-emitter', 72, 72, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = '#141820';
    ctx.strokeStyle = '#384152';
    ctx.lineWidth = 1.5;
    drawPolygon(ctx, cx, cy, 24, 6, Math.PI / 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1E2531';
    ctx.strokeStyle = '#D98A2B';
    ctx.lineWidth = 1.2;
    drawPolygon(ctx, cx, cy, 12, 6, 0);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#D98A2B';
    ctx.beginPath();
    ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
    ctx.fill();
  });

  createCanvasTexture(scene, 'particle-shard', 14, 14, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(cx + 5.5, cy);
    ctx.lineTo(cx - 1, cy - 3);
    ctx.lineTo(cx - 5, cy + 1);
    ctx.lineTo(cx, cy + 3.5);
    ctx.closePath();
    ctx.fill();
  });

  createCanvasTexture(scene, 'particle-glow', 24, 24, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, 11);
    glow.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    glow.addColorStop(0.42, 'rgba(255, 255, 255, 0.35)');
    glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  });

  createCanvasTexture(scene, 'particle-smoke', 28, 28, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const puff = ctx.createRadialGradient(cx, cy, 2, cx, cy, 13);
    puff.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
    puff.addColorStop(0.55, 'rgba(255, 255, 255, 0.25)');
    puff.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = puff;
    ctx.fillRect(0, 0, w, h);
  });

  // Register Phaser sprite animation sequences
  registerSafeAnim(scene, 'anim-player-vanguard', 'player-core-vanguard', 4, 8);
  registerSafeAnim(scene, 'anim-player-striker', 'player-core-striker', 4, 12);
  registerSafeAnim(scene, 'anim-player-engineer', 'player-core-engineer', 4, 8);
  registerSafeAnim(scene, 'anim-enemy-stalker', 'enemy-stalker', 4, 9);
  registerSafeAnim(scene, 'anim-enemy-rusher', 'enemy-rusher', 4, 14);
  registerSafeAnim(scene, 'anim-enemy-brute', 'enemy-brute', 4, 7);
  registerSafeAnim(scene, 'anim-boss-warden', 'boss-warden', 4, 8);
  registerSafeAnim(scene, 'anim-muzzle-flash', 'muzzle-flash', 3, 28, 0);
  registerSafeAnim(scene, 'anim-explosion-burst', 'explosion-burst', 6, 22, 0);
}
