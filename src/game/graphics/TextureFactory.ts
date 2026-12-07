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

function drawChamferedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  c: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + c, y);
  ctx.lineTo(x + w - c, y);
  ctx.lineTo(x + w, y + c);
  ctx.lineTo(x + w, y + h - c);
  ctx.lineTo(x + w - c, y + h);
  ctx.lineTo(x + c, y + h);
  ctx.lineTo(x, y + h - c);
  ctx.lineTo(x, y + c);
  ctx.closePath();
}

function drawRivet(ctx: CanvasRenderingContext2D, x: number, y: number, r = 1.2): void {
  ctx.fillStyle = '#0A0C0F';
  ctx.beginPath();
  ctx.arc(x + 0.4, y + 0.5, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(237, 232, 220, 0.25)';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.75, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Generates original Industrial Reactor Noir procedural artwork via Phaser's
 * CanvasTexture manager so zero external image assets are required.
 */
export function generateGameTextures(scene: Phaser.Scene): void {
  // 1. Layered industrial steel floor deck tile (256x256)
  const tileSize = ARENA.gridSize * 4;
  createCanvasTexture(scene, 'arena-grid-tile', tileSize, tileSize, (ctx, w, h) => {
    // Matte graphite-steel base
    ctx.fillStyle = '#0F1217';
    ctx.fillRect(0, 0, w, h);

    // Subtle steel plate panels (2x2 plates per tile)
    const half = w / 2;
    for (let px = 0; px < 2; px += 1) {
      for (let py = 0; py < 2; py += 1) {
        const ox = px * half;
        const oy = py * half;
        const shade = (px + py) % 2 === 0 ? '#12161C' : '#101419';
        ctx.fillStyle = shade;
        ctx.fillRect(ox + 2, oy + 2, half - 4, half - 4);

        // Recessed channel seam shadow & highlight
        ctx.strokeStyle = '#08090C';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(ox + 1.5, oy + 1.5, half - 3, half - 3);

        ctx.strokeStyle = 'rgba(237, 232, 220, 0.024)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ox + 3, oy + 3);
        ctx.lineTo(ox + half - 4, oy + 3);
        ctx.stroke();

        // Corner rivets on each steel deck plate
        drawRivet(ctx, ox + 9, oy + 9, 1.1);
        drawRivet(ctx, ox + half - 9, oy + 9, 1.1);
        drawRivet(ctx, ox + 9, oy + half - 9, 1.1);
        drawRivet(ctx, ox + half - 9, oy + half - 9, 1.1);
      }
    }

    // Subtle recessed expansion sub-grid lines
    ctx.strokeStyle = 'rgba(237, 232, 220, 0.018)';
    ctx.lineWidth = 1;
    for (let x = ARENA.gridSize; x < w; x += ARENA.gridSize * 2) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 4);
      ctx.lineTo(x + 0.5, h - 4);
      ctx.stroke();
    }
    for (let y = ARENA.gridSize; y < h; y += ARENA.gridSize * 2) {
      ctx.beginPath();
      ctx.moveTo(4, y + 0.5);
      ctx.lineTo(w - 4, y + 0.5);
      ctx.stroke();
    }

    // Restrained amber-ivory survey crossmark at major tile origin
    ctx.strokeStyle = 'rgba(217, 138, 43, 0.14)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0.5, 0);
    ctx.lineTo(0.5, 9);
    ctx.moveTo(0, 0.5);
    ctx.lineTo(9, 0.5);
    ctx.stroke();
  });

  // 2. Central Reactor Mechanical Ring Structure (640x640, non-distracting floor structure)
  createCanvasTexture(scene, 'arena-reactor-ring', 640, 640, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    // Outer recessed pit shadow
    const pitGrad = ctx.createRadialGradient(cx, cy, 70, cx, cy, 305);
    pitGrad.addColorStop(0, 'rgba(6, 7, 10, 0.72)');
    pitGrad.addColorStop(0.55, 'rgba(13, 15, 20, 0.42)');
    pitGrad.addColorStop(1, 'rgba(13, 15, 20, 0)');
    ctx.fillStyle = pitGrad;
    ctx.fillRect(0, 0, w, h);

    // Outer structural collar ring
    ctx.strokeStyle = '#202630';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(cx, cy, 260, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(237, 232, 220, 0.06)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 267, 0, Math.PI * 2);
    ctx.stroke();

    // 8 radial structural crossbeams
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.fillStyle = '#181C24';
      ctx.fillRect(108, -7, 152, 14);
      ctx.strokeStyle = '#0A0C10';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(108, -7, 152, 14);
      drawRivet(ctx, 122, 0, 1.3);
      drawRivet(ctx, 246, 0, 1.3);
      ctx.restore();
    }

    // Mid containment ring with subtle muted-amber sector ticks
    ctx.strokeStyle = '#272F3C';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, cy, 178, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(217, 138, 43, 0.16)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 16; i += 1) {
      const start = (i * Math.PI * 2) / 16 + 0.06;
      const end = start + 0.12;
      ctx.beginPath();
      ctx.arc(cx, cy, 178, start, end);
      ctx.stroke();
    }

    // Inner reactor well rim
    ctx.fillStyle = '#090B0E';
    ctx.beginPath();
    ctx.arc(cx, cy, 112, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#2D3644';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, 112, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle desaturated teal reactor pool light
    const coreGlow = ctx.createRadialGradient(cx, cy, 6, cx, cy, 108);
    coreGlow.addColorStop(0, 'rgba(77, 154, 155, 0.18)');
    coreGlow.addColorStop(0.55, 'rgba(217, 138, 43, 0.06)');
    coreGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = coreGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, 108, 0, Math.PI * 2);
    ctx.fill();
  });

  // 3. Central Reactor Rotating Turbine Rotor (220x220)
  createCanvasTexture(scene, 'arena-reactor-turbine', 220, 220, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    // 6 heavy turbine vanes
    for (let i = 0; i < 6; i += 1) {
      const a = (i * Math.PI * 2) / 6;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.fillStyle = '#181D26';
      ctx.strokeStyle = 'rgba(237, 232, 220, 0.07)';
      ctx.lineWidth = 1;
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

    // Center hub cap
    ctx.fillStyle = '#1F2631';
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(77, 154, 155, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });

  // 4A. PLAYER (VANGUARD): Armoured Mechanical Defence Unit (104x104)
  createCanvasTexture(scene, 'player-core-vanguard', 104, 104, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    // Grounded ambient shadow
    const shadow = ctx.createRadialGradient(cx, cy + 3, 8, cx, cy + 3, 38);
    shadow.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
    shadow.addColorStop(0.7, 'rgba(0, 0, 0, 0.28)');
    shadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadow;
    ctx.fillRect(0, 0, w, h);

    // 4 articulated mechanical stabilizer treads / outriggers at diagonals
    for (let i = 0; i < 4; i += 1) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.fillStyle = '#171B22';
      ctx.strokeStyle = '#384150';
      ctx.lineWidth = 1.4;
      drawChamferedRect(ctx, 13, -7.5, 13, 15, 3);
      ctx.fill();
      ctx.stroke();

      // Tread grip ribs
      ctx.strokeStyle = 'rgba(237, 232, 220, 0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(17, -5);
      ctx.lineTo(17, 5);
      ctx.moveTo(21, -5);
      ctx.lineTo(21, 5);
      ctx.stroke();
      ctx.restore();
    }

    // Layered dark industrial steel chassis octagon
    const hullGrad = ctx.createLinearGradient(cx - 20, cy - 20, cx + 20, cy + 20);
    hullGrad.addColorStop(0, '#2C3442');
    hullGrad.addColorStop(0.5, '#1D222C');
    hullGrad.addColorStop(1, '#12151B');
    ctx.fillStyle = hullGrad;
    drawPolygon(ctx, cx, cy, 20.5, 8, Math.PI / 8);
    ctx.fill();

    // Crisp warm-ivory / steel rim highlight
    ctx.strokeStyle = '#6B7687';
    ctx.lineWidth = 1.6;
    drawPolygon(ctx, cx, cy, 20.5, 8, Math.PI / 8);
    ctx.stroke();

    // Upper armor shoulder cowls (desaturated teal tactical markings)
    ctx.strokeStyle = '#4D9A9B';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 4; i += 1) {
      const start = (i * Math.PI) / 2 - 0.34;
      const end = (i * Math.PI) / 2 + 0.34;
      ctx.beginPath();
      ctx.arc(cx, cy, 17, start, end);
      ctx.stroke();
    }

    // Top bevel armor deck
    ctx.fillStyle = '#232A35';
    drawPolygon(ctx, cx, cy, 13.5, 8, Math.PI / 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(237, 232, 220, 0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // 4 chassis rivets
    drawRivet(ctx, cx - 10, cy - 10, 1);
    drawRivet(ctx, cx + 10, cy - 10, 1);
    drawRivet(ctx, cx - 10, cy + 10, 1);
    drawRivet(ctx, cx + 10, cy + 10, 1);

    // Central recessed reactor aperture
    ctx.fillStyle = '#0A0C10';
    ctx.beginPath();
    ctx.arc(cx, cy, 8.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4D9A9B';
    ctx.lineWidth = 1.3;
    ctx.stroke();
  });

  // 4B. PLAYER (STRIKER): Lightweight Swept-Wing Assault Interceptor (104x104, oriented right)
  createCanvasTexture(scene, 'player-core-striker', 104, 104, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    const shadow = ctx.createRadialGradient(cx, cy + 3, 6, cx, cy + 3, 35);
    shadow.addColorStop(0, 'rgba(0, 0, 0, 0.6)');
    shadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadow;
    ctx.fillRect(0, 0, w, h);

    // Swept rear vector thruster nacelles
    ctx.fillStyle = '#181C24';
    ctx.strokeStyle = '#D98A2B';
    ctx.lineWidth = 1.5;
    drawChamferedRect(ctx, cx - 24, cy - 17, 16, 8, 2);
    ctx.fill();
    ctx.stroke();
    drawChamferedRect(ctx, cx - 24, cy + 9, 16, 8, 2);
    ctx.fill();
    ctx.stroke();

    // Main swept-wing delta interceptor frame
    const frameGrad = ctx.createLinearGradient(cx - 20, cy - 18, cx + 22, cy + 18);
    frameGrad.addColorStop(0, '#323A47');
    frameGrad.addColorStop(1, '#14181F');
    ctx.fillStyle = frameGrad;
    ctx.beginPath();
    ctx.moveTo(cx + 23, cy);
    ctx.lineTo(cx + 2, cy - 19);
    ctx.lineTo(cx - 17, cy - 13);
    ctx.lineTo(cx - 12, cy);
    ctx.lineTo(cx - 17, cy + 13);
    ctx.lineTo(cx + 2, cy + 19);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8C96A6';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Amber leading-edge stripes
    ctx.strokeStyle = '#D98A2B';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(cx + 18, cy - 4);
    ctx.lineTo(cx + 3, cy - 15);
    ctx.moveTo(cx + 18, cy + 4);
    ctx.lineTo(cx + 3, cy + 15);
    ctx.stroke();

    // Recessed reactor aperture
    ctx.fillStyle = '#0A0C10';
    ctx.beginPath();
    ctx.arc(cx - 1, cy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#D98A2B';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  });

  // 4C. PLAYER (ENGINEER): Heavy Industrial Support Rig (104x104)
  createCanvasTexture(scene, 'player-core-engineer', 104, 104, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    const shadow = ctx.createRadialGradient(cx, cy + 3, 10, cx, cy + 3, 40);
    shadow.addColorStop(0, 'rgba(0, 0, 0, 0.7)');
    shadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadow;
    ctx.fillRect(0, 0, w, h);

    // Side utility pylons / drone docking bays
    ctx.fillStyle = '#191D25';
    ctx.strokeStyle = '#8B64C7';
    ctx.lineWidth = 1.5;
    drawChamferedRect(ctx, cx - 14, cy - 25, 28, 8, 2);
    ctx.fill();
    ctx.stroke();
    drawChamferedRect(ctx, cx - 14, cy + 17, 28, 8, 2);
    ctx.fill();
    ctx.stroke();

    // Heavy wide armored chassis
    const rigGrad = ctx.createLinearGradient(cx - 22, cy - 20, cx + 22, cy + 20);
    rigGrad.addColorStop(0, '#2F3746');
    rigGrad.addColorStop(1, '#14171E');
    ctx.fillStyle = rigGrad;
    drawChamferedRect(ctx, cx - 21, cy - 19, 42, 38, 7);
    ctx.fill();
    ctx.strokeStyle = '#7B8698';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Controlled violet conduit trim
    ctx.strokeStyle = '#8B64C7';
    ctx.lineWidth = 2;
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

    // Central reactor ring
    ctx.fillStyle = '#0A0C10';
    ctx.beginPath();
    ctx.arc(cx, cy, 9.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#AD8AE4';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });

  // 5. PLAYER: Animated Reactor Core Rotor (36x36)
  createCanvasTexture(scene, 'player-reactor-core', 36, 36, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    // Restrained teal-amber core glow
    const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, 14);
    glow.addColorStop(0, 'rgba(237, 232, 220, 0.9)');
    glow.addColorStop(0.45, 'rgba(77, 154, 155, 0.65)');
    glow.addColorStop(1, 'rgba(77, 154, 155, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // 3 spinning turbine fins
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

    // Warm ivory core pin
    ctx.fillStyle = '#F4EFE4';
    ctx.beginPath();
    ctx.arc(cx, cy, 2.8, 0, Math.PI * 2);
    ctx.fill();
  });

  // 6A. PLAYER (VANGUARD): Twin-Barrel Rail Autocannon Assembly (88x44)
  createCanvasTexture(scene, 'player-turret-vanguard', 88, 44, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    // Turret breech housing
    ctx.fillStyle = '#1B2029';
    ctx.strokeStyle = '#6B7687';
    ctx.lineWidth = 1.4;
    drawChamferedRect(ctx, cx - 8, cy - 9, 20, 18, 3);
    ctx.fill();
    ctx.stroke();

    // Twin industrial barrels
    ctx.fillStyle = '#2B3340';
    ctx.strokeStyle = '#8C96A6';
    ctx.lineWidth = 1.1;
    ctx.fillRect(cx + 9, cy - 6.5, 22, 4.5);
    ctx.strokeRect(cx + 9, cy - 6.5, 22, 4.5);
    ctx.fillRect(cx + 9, cy + 2, 22, 4.5);
    ctx.strokeRect(cx + 9, cy + 2, 22, 4.5);

    // Muzzle brake collar
    ctx.fillStyle = '#14181F';
    ctx.fillRect(cx + 26, cy - 8, 5, 16);
    ctx.strokeStyle = '#EDE8DC';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx + 26, cy - 8, 5, 16);

    // Desaturated teal capacitor charge slit between barrels
    ctx.fillStyle = '#72B9B8';
    ctx.fillRect(cx + 6, cy - 1.2, 21, 2.4);

    // Warm ivory aiming index mark
    ctx.fillStyle = '#EDE8DC';
    ctx.fillRect(cx - 3, cy - 1.2, 6, 2.4);
  });

  // 6B. PLAYER (STRIKER): Rapid Rotary-Breech Barrel Assembly (88x44)
  createCanvasTexture(scene, 'player-turret-striker', 88, 44, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    ctx.fillStyle = '#1B2029';
    ctx.strokeStyle = '#D98A2B';
    ctx.lineWidth = 1.4;
    drawChamferedRect(ctx, cx - 6, cy - 7, 16, 14, 3);
    ctx.fill();
    ctx.stroke();

    // Long slender high-velocity lance barrel
    ctx.fillStyle = '#2B3340';
    ctx.strokeStyle = '#EDE8DC';
    ctx.lineWidth = 1;
    ctx.fillRect(cx + 8, cy - 2.6, 26, 5.2);
    ctx.strokeRect(cx + 8, cy - 2.6, 26, 5.2);

    // Side heat-shroud rails
    ctx.fillStyle = '#D98A2B';
    ctx.fillRect(cx + 10, cy - 5.5, 13, 1.8);
    ctx.fillRect(cx + 10, cy + 3.7, 13, 1.8);
  });

  // 6C. PLAYER (ENGINEER): Heavy Siege Bore & Stabilizer Turret (88x44)
  createCanvasTexture(scene, 'player-turret-engineer', 88, 44, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    ctx.fillStyle = '#1A1E28';
    ctx.strokeStyle = '#8B64C7';
    ctx.lineWidth = 1.6;
    drawChamferedRect(ctx, cx - 10, cy - 10, 22, 20, 4);
    ctx.fill();
    ctx.stroke();

    // Heavy wide main cannon bore
    ctx.fillStyle = '#2D3544';
    ctx.strokeStyle = '#8C96A6';
    ctx.lineWidth = 1.3;
    ctx.fillRect(cx + 10, cy - 4.5, 19, 9);
    ctx.strokeRect(cx + 10, cy - 4.5, 19, 9);

    // Violet capacitor coil core
    ctx.fillStyle = '#AD8AE4';
    ctx.fillRect(cx + 12, cy - 1.5, 15, 3);
    ctx.fillStyle = '#EDE8DC';
    ctx.fillRect(cx - 4, cy - 1.5, 7, 3);
  });

  // 6D. ENGINEER ORBITAL ATTACK DRONE (44x44, oriented right)
  createCanvasTexture(scene, 'engineer-drone', 44, 44, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 18);
    glow.addColorStop(0, 'rgba(139, 100, 199, 0.45)');
    glow.addColorStop(1, 'rgba(77, 154, 155, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#1E242E';
    ctx.strokeStyle = '#AD8AE4';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + 12, cy);
    ctx.lineTo(cx - 5, cy - 9);
    ctx.lineTo(cx - 10, cy);
    ctx.lineTo(cx - 5, cy + 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Mini front gun emitter
    ctx.fillStyle = '#72B9B8';
    ctx.fillRect(cx + 5, cy - 1.5, 9, 3);

    ctx.fillStyle = '#EDE8DC';
    ctx.beginPath();
    ctx.arc(cx - 1, cy, 2.8, 0, Math.PI * 2);
    ctx.fill();
  });

  // 7. Projectile: Tungsten-Teal Kinetic Lance (56x20, points right)
  createCanvasTexture(scene, 'projectile-bolt', 56, 20, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    // Restrained kinetic wake
    const wake = ctx.createLinearGradient(6, cy, w - 6, cy);
    wake.addColorStop(0, 'rgba(77, 154, 155, 0)');
    wake.addColorStop(0.45, 'rgba(77, 154, 155, 0.45)');
    wake.addColorStop(0.85, 'rgba(237, 232, 220, 0.9)');
    wake.addColorStop(1, 'rgba(244, 239, 228, 1)');
    ctx.fillStyle = wake;
    drawRoundedRect(ctx, 6, cy - 3.5, w - 12, 7, 3.5);
    ctx.fill();

    // Sharp metallic slug core
    ctx.fillStyle = '#F4EFE4';
    ctx.beginPath();
    ctx.moveTo(w - 5, cy);
    ctx.lineTo(cx + 1, cy - 2.3);
    ctx.lineTo(cx - 10, cy);
    ctx.lineTo(cx + 1, cy + 2.3);
    ctx.closePath();
    ctx.fill();
  });

  // 8. ENEMY — STALKER: Compact Mechanical Pursuit Unit (76x76, oriented right at angle 0)
  createCanvasTexture(scene, 'enemy-stalker', 76, 76, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    // Ground shadow
    const shadow = ctx.createRadialGradient(cx, cy + 2, 4, cx, cy + 2, 28);
    shadow.addColorStop(0, 'rgba(0, 0, 0, 0.6)');
    shadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadow;
    ctx.fillRect(0, 0, w, h);

    // Subtle crimson-amber mechanical glow
    const aura = ctx.createRadialGradient(cx + 4, cy, 2, cx, cy, 26);
    aura.addColorStop(0, 'rgba(194, 75, 69, 0.35)');
    aura.addColorStop(1, 'rgba(194, 75, 69, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, w, h);

    // Forward articulated pincer / pursuit mandibles
    ctx.fillStyle = '#252B36';
    ctx.strokeStyle = '#C24B45';
    ctx.lineWidth = 1.6;
    // Upper mandible
    ctx.beginPath();
    ctx.moveTo(cx + 2, cy - 11);
    ctx.lineTo(cx + 19, cy - 6);
    ctx.lineTo(cx + 13, cy - 2);
    ctx.lineTo(cx + 2, cy - 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Lower mandible
    ctx.beginPath();
    ctx.moveTo(cx + 2, cy + 11);
    ctx.lineTo(cx + 19, cy + 6);
    ctx.lineTo(cx + 13, cy + 2);
    ctx.lineTo(cx + 2, cy + 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Compact armored hexagonal-wedged carapace
    const hullGrad = ctx.createLinearGradient(cx - 16, cy - 14, cx + 14, cy + 14);
    hullGrad.addColorStop(0, '#323946');
    hullGrad.addColorStop(1, '#161A22');
    ctx.fillStyle = hullGrad;
    ctx.beginPath();
    ctx.moveTo(cx + 13, cy);
    ctx.lineTo(cx + 3, cy - 14);
    ctx.lineTo(cx - 14, cy - 10);
    ctx.lineTo(cx - 17, cy);
    ctx.lineTo(cx - 14, cy + 10);
    ctx.lineTo(cx + 3, cy + 14);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#737D8F';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Glowing amber-crimson optical visor slit
    ctx.fillStyle = '#D98A2B';
    ctx.fillRect(cx + 2, cy - 4.5, 4.5, 9);
    ctx.fillStyle = '#F3D4CC';
    ctx.fillRect(cx + 3.2, cy - 2.5, 2.2, 5);

    // Dorsal engine vent & rivets
    ctx.fillStyle = '#C24B45';
    ctx.fillRect(cx - 12, cy - 3.5, 5, 7);
    drawRivet(ctx, cx - 5, cy - 8, 1);
    drawRivet(ctx, cx - 5, cy + 8, 1);
  });

  // 9. ENEMY — RUSHER: Lightweight Fast Attack Drone (72x72, oriented right at angle 0)
  createCanvasTexture(scene, 'enemy-rusher', 72, 72, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    // Ground shadow
    const shadow = ctx.createRadialGradient(cx - 2, cy + 2, 3, cx, cy + 2, 24);
    shadow.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
    shadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadow;
    ctx.fillRect(0, 0, w, h);

    // Rear amber thruster plume
    const thrust = ctx.createRadialGradient(cx - 13, cy, 1, cx - 13, cy, 12);
    thrust.addColorStop(0, 'rgba(229, 170, 86, 0.9)');
    thrust.addColorStop(0.5, 'rgba(194, 75, 69, 0.35)');
    thrust.addColorStop(1, 'rgba(194, 75, 69, 0)');
    ctx.fillStyle = thrust;
    ctx.fillRect(cx - 26, cy - 12, 24, 24);

    // Swept-forward lightweight carbon-steel attack blades
    ctx.beginPath();
    ctx.moveTo(cx + 18, cy);
    ctx.lineTo(cx + 4, cy - 14);
    ctx.lineTo(cx - 13, cy - 10);
    ctx.lineTo(cx - 7, cy - 3);
    ctx.lineTo(cx - 15, cy);
    ctx.lineTo(cx - 7, cy + 3);
    ctx.lineTo(cx - 13, cy + 10);
    ctx.lineTo(cx + 4, cy + 14);
    ctx.closePath();

    const droneGrad = ctx.createLinearGradient(cx - 14, cy - 12, cx + 16, cy + 12);
    droneGrad.addColorStop(0, '#2C333F');
    droneGrad.addColorStop(1, '#151820');
    ctx.fillStyle = droneGrad;
    ctx.fill();

    ctx.strokeStyle = '#D96B52';
    ctx.lineWidth = 1.7;
    ctx.stroke();

    // Forward amber-ivory trim stripes on wings
    ctx.strokeStyle = '#E5AA56';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + 13, cy - 3);
    ctx.lineTo(cx + 4, cy - 10);
    ctx.moveTo(cx + 13, cy + 3);
    ctx.lineTo(cx + 4, cy + 10);
    ctx.stroke();

    // Exposed central turbine intake eye
    ctx.fillStyle = '#0B0D11';
    ctx.beginPath();
    ctx.arc(cx + 2, cy, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F0BE74';
    ctx.beginPath();
    ctx.arc(cx + 3, cy, 2.4, 0, Math.PI * 2);
    ctx.fill();
  });

  // 10. ENEMY — BRUTE: Heavily Armoured Mechanical Assault Unit (112x112, oriented right at angle 0)
  createCanvasTexture(scene, 'enemy-brute', 112, 112, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    // Heavy ground shadow
    const shadow = ctx.createRadialGradient(cx, cy + 3, 12, cx, cy + 3, 46);
    shadow.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
    shadow.addColorStop(0.7, 'rgba(0, 0, 0, 0.3)');
    shadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadow;
    ctx.fillRect(0, 0, w, h);

    // Shoulder exhaust stacks (top and bottom flanks)
    ctx.fillStyle = '#181C23';
    ctx.strokeStyle = '#525C6E';
    ctx.lineWidth = 1.5;
    drawChamferedRect(ctx, cx - 18, cy - 27, 16, 10, 2);
    ctx.fill();
    ctx.stroke();
    drawChamferedRect(ctx, cx - 18, cy + 17, 16, 10, 2);
    ctx.fill();
    ctx.stroke();

    // Main heavy siege chassis
    const siegeGrad = ctx.createLinearGradient(cx - 24, cy - 24, cx + 24, cy + 24);
    siegeGrad.addColorStop(0, '#363E4D');
    siegeGrad.addColorStop(0.5, '#202631');
    siegeGrad.addColorStop(1, '#13171E');
    ctx.fillStyle = siegeGrad;
    drawChamferedRect(ctx, cx - 23, cy - 22, 43, 44, 8);
    ctx.fill();

    ctx.strokeStyle = '#7B8698';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Heavy sloped front ram shield plate (right side)
    ctx.fillStyle = '#2B323E';
    ctx.strokeStyle = '#C24B45';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx + 15, cy - 21);
    ctx.lineTo(cx + 26, cy - 13);
    ctx.lineTo(cx + 26, cy + 13);
    ctx.lineTo(cx + 15, cy + 21);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Amber hazard markings on frontal ram shield
    ctx.fillStyle = '#D98A2B';
    ctx.fillRect(cx + 18, cy - 13, 3.5, 7);
    ctx.fillRect(cx + 18, cy + 6, 3.5, 7);

    // Exposed central pressurized furnace core grate
    ctx.fillStyle = '#0B0D11';
    drawPolygon(ctx, cx - 1, cy, 11.5, 6, Math.PI / 6);
    ctx.fill();
    ctx.strokeStyle = '#C24B45';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    const furnace = ctx.createRadialGradient(cx - 1, cy, 1, cx - 1, cy, 10);
    furnace.addColorStop(0, '#F3D4CC');
    furnace.addColorStop(0.55, '#D98A2B');
    furnace.addColorStop(1, 'rgba(194, 75, 69, 0.2)');
    ctx.fillStyle = furnace;
    drawPolygon(ctx, cx - 1, cy, 8.5, 6, Math.PI / 6);
    ctx.fill();

    // Heavy chassis rivets
    drawRivet(ctx, cx - 17, cy - 16, 1.3);
    drawRivet(ctx, cx - 17, cy + 16, 1.3);
    drawRivet(ctx, cx + 10, cy - 16, 1.3);
    drawRivet(ctx, cx + 10, cy + 16, 1.3);
  });

  // 11. XP FRAGMENT (Small): Splintered Violet Reactor Shard with steel clip (40x40)
  createCanvasTexture(scene, 'xp-orb-small', 40, 40, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    // Controlled violet aura
    const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 16);
    glow.addColorStop(0, 'rgba(139, 100, 199, 0.55)');
    glow.addColorStop(0.6, 'rgba(139, 100, 199, 0.14)');
    glow.addColorStop(1, 'rgba(139, 100, 199, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Asymmetric jagged shard silhouette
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

    // Steel containment clip on lower corner
    ctx.fillStyle = '#2B323E';
    ctx.fillRect(cx - 5, cy + 2, 7, 4);

    // Inner bright violet crystal spine
    ctx.fillStyle = '#E9DDF8';
    ctx.beginPath();
    ctx.moveTo(cx + 1, cy - 5);
    ctx.lineTo(cx + 3.5, cy);
    ctx.lineTo(cx + 0.5, cy + 3.5);
    ctx.lineTo(cx - 2.5, cy - 1);
    ctx.closePath();
    ctx.fill();
  });

  // 12. XP FRAGMENT (Large): Encased Multi-Pronged Reactor Containment Shard (56x56)
  createCanvasTexture(scene, 'xp-orb-large', 56, 56, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    const glow = ctx.createRadialGradient(cx, cy, 3, cx, cy, 24);
    glow.addColorStop(0, 'rgba(173, 138, 228, 0.68)');
    glow.addColorStop(0.55, 'rgba(139, 100, 199, 0.2)');
    glow.addColorStop(1, 'rgba(139, 100, 199, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Multi-pronged crystalline core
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

    // Industrial steel collar bands
    ctx.fillStyle = '#252C37';
    ctx.strokeStyle = '#8B95A6';
    ctx.lineWidth = 1;
    ctx.fillRect(cx - 10, cy - 2, 5, 6);
    ctx.strokeRect(cx - 10, cy - 2, 5, 6);
    ctx.fillRect(cx + 5, cy - 2, 5, 6);
    ctx.strokeRect(cx + 5, cy - 2, 5, 6);

    // Faceted inner bright core
    ctx.fillStyle = '#F5EEFD';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 7);
    ctx.lineTo(cx + 4.5, cy);
    ctx.lineTo(cx, cy + 6.5);
    ctx.lineTo(cx - 4.5, cy);
    ctx.closePath();
    ctx.fill();
  });

  // 13. Tactical Fire-Control Lock Reticle (72x72)
  createCanvasTexture(scene, 'target-reticle', 72, 72, (ctx, w, h) => {
    const pad = 10;
    const len = 11;
    ctx.strokeStyle = 'rgba(217, 138, 43, 0.88)';
    ctx.lineWidth = 1.8;

    // Corner brackets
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

    // Warm ivory rangefinder ticks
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

  // 14. Jagged metallic spark shard (tintable)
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

  // 15. Soft controlled atmospheric glow particle (tintable)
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

  // 16. Matte industrial smoke / scorch puff (tintable)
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

  // 17. Manual Aim Crosshair Reticle (56x56, warm ivory + desaturated teal)
  createCanvasTexture(scene, 'manual-aim-reticle', 56, 56, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    ctx.strokeStyle = 'rgba(237, 232, 220, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.stroke();

    // 4 directional sight ticks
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

    // Crisp center pip
    ctx.fillStyle = '#D98A2B';
    ctx.beginPath();
    ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  });

  // 18. BOSS: Reactor Warden — Autonomous Containment Siege Construct (120x120, facing right)
  createCanvasTexture(scene, 'boss-warden', 120, 120, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    // Ground aura shadow
    const shadow = ctx.createRadialGradient(cx, cy, 18, cx, cy, 56);
    shadow.addColorStop(0, 'rgba(194, 75, 69, 0.25)');
    shadow.addColorStop(0.65, 'rgba(0, 0, 0, 0.35)');
    shadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadow;
    ctx.fillRect(0, 0, w, h);

    // Dual heavy track / stabilizer pods
    ctx.fillStyle = '#11151B';
    ctx.strokeStyle = '#4A5260';
    ctx.lineWidth = 1.6;
    drawChamferedRect(ctx, cx - 34, cy - 46, 56, 16, 4);
    ctx.fill();
    ctx.stroke();
    drawChamferedRect(ctx, cx - 34, cy + 30, 56, 16, 4);
    ctx.fill();
    ctx.stroke();

    // Articulated shoulder emitter pylons (top & bottom)
    ctx.fillStyle = '#202631';
    ctx.strokeStyle = '#C24B45';
    ctx.lineWidth = 1.5;
    drawChamferedRect(ctx, cx - 6, cy - 42, 34, 11, 3);
    ctx.fill();
    ctx.stroke();
    drawChamferedRect(ctx, cx - 6, cy + 31, 34, 11, 3);
    ctx.fill();
    ctx.stroke();

    // Emitter coils
    ctx.fillStyle = '#D98A2B';
    ctx.fillRect(cx + 12, cy - 38.5, 13, 4);
    ctx.fillRect(cx + 12, cy + 34.5, 13, 4);

    // Main octagonal siege chassis
    const bodyGrad = ctx.createLinearGradient(cx - 38, cy - 38, cx + 38, cy + 38);
    bodyGrad.addColorStop(0, '#313948');
    bodyGrad.addColorStop(0.55, '#1D222C');
    bodyGrad.addColorStop(1, '#12161D');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#C24B45';
    ctx.lineWidth = 2.2;
    drawPolygon(ctx, cx - 2, cy, 38, 8, Math.PI / 8);
    ctx.fill();
    ctx.stroke();

    // Inner bolted armor shield ring
    ctx.fillStyle = '#161A22';
    ctx.strokeStyle = '#6B7687';
    ctx.lineWidth = 1.4;
    drawPolygon(ctx, cx - 2, cy, 24, 8, 0);
    ctx.fill();
    ctx.stroke();

    // Heavy forward mandible rams
    ctx.fillStyle = '#252C38';
    ctx.strokeStyle = '#EDE8DC';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx + 22, cy - 22);
    ctx.lineTo(cx + 46, cy - 11);
    ctx.lineTo(cx + 42, cy - 4);
    ctx.lineTo(cx + 22, cy - 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx + 22, cy + 22);
    ctx.lineTo(cx + 46, cy + 11);
    ctx.lineTo(cx + 42, cy + 4);
    ctx.lineTo(cx + 22, cy + 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Exposed Reactor Core furnace
    const coreGlow = ctx.createRadialGradient(cx - 2, cy, 2, cx - 2, cy, 16);
    coreGlow.addColorStop(0, '#F4EFE4');
    coreGlow.addColorStop(0.4, '#D98A2B');
    coreGlow.addColorStop(0.85, '#C24B45');
    coreGlow.addColorStop(1, 'rgba(194, 75, 69, 0)');
    ctx.fillStyle = coreGlow;
    ctx.beginPath();
    ctx.arc(cx - 2, cy, 16, 0, Math.PI * 2);
    ctx.fill();

    // Central containment lattice
    ctx.strokeStyle = '#14171D';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy);
    ctx.lineTo(cx + 10, cy);
    ctx.moveTo(cx - 2, cy - 12);
    ctx.lineTo(cx - 2, cy + 12);
    ctx.stroke();

    // Rivets
    drawRivet(ctx, cx - 20, cy - 20, 1.8);
    drawRivet(ctx, cx + 14, cy - 20, 1.8);
    drawRivet(ctx, cx - 20, cy + 20, 1.8);
    drawRivet(ctx, cx + 14, cy + 20, 1.8);
  });

  // 19. BOSS PROJECTILE: Warden Plasma Bolt (26x26)
  createCanvasTexture(scene, 'boss-bolt', 26, 26, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, 12);
    glow.addColorStop(0, '#F4EFE4');
    glow.addColorStop(0.38, '#E5AA56');
    glow.addColorStop(0.72, 'rgba(194, 75, 69, 0.85)');
    glow.addColorStop(1, 'rgba(194, 75, 69, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#F4EFE4';
    ctx.beginPath();
    ctx.arc(cx, cy, 3.6, 0, Math.PI * 2);
    ctx.fill();
  });

  // 20. HAZARD PLATE: Electrical Floor Pylon (72x72)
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
}
