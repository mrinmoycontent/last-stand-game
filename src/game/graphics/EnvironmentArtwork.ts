import Phaser from 'phaser';
import { ARENA } from '../config/constants';

export function createCanvasTexture(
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

export function drawRivet(ctx: CanvasRenderingContext2D, x: number, y: number, r = 1.2): void {
  ctx.fillStyle = '#090B0E';
  ctx.beginPath();
  ctx.arc(x + 0.4, y + 0.5, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(237, 232, 220, 0.25)';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.75, 0, Math.PI * 2);
  ctx.fill();
}

export function drawPolygon(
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

export function drawChamferedRect(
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

/**
 * Generates bespoke floor decks, centerpiece architecture, and stage-specific machinery props
 * for all four distinct Industrial Reactor Noir campaign environments.
 */
export function generateEnvironmentTextures(scene: Phaser.Scene): void {
  const tileSize = ARENA.gridSize * 4;

  // =========================================================================
  // STAGE 01: PERIMETER FOUNDRY (Steel platforms, slag channels, conveyor, smelters)
  // =========================================================================
  createCanvasTexture(scene, 'arena-floor-foundry', tileSize, tileSize, (ctx, w, h) => {
    ctx.fillStyle = '#0F1217';
    ctx.fillRect(0, 0, w, h);

    const half = w / 2;
    for (let px = 0; px < 2; px += 1) {
      for (let py = 0; py < 2; py += 1) {
        const ox = px * half;
        const oy = py * half;
        ctx.fillStyle = (px + py) % 2 === 0 ? '#141820' : '#10141A';
        ctx.fillRect(ox + 2, oy + 2, half - 4, half - 4);
        ctx.strokeStyle = '#07080B';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(ox + 1.5, oy + 1.5, half - 3, half - 3);

        // Diamond-plate industrial grip ticks
        ctx.strokeStyle = 'rgba(217, 138, 43, 0.05)';
        ctx.lineWidth = 1;
        for (let gx = ox + 18; gx < ox + half - 14; gx += 18) {
          for (let gy = oy + 18; gy < oy + half - 14; gy += 18) {
            ctx.beginPath();
            ctx.moveTo(gx - 3, gy - 3);
            ctx.lineTo(gx + 3, gy + 3);
            ctx.stroke();
          }
        }

        drawRivet(ctx, ox + 9, oy + 9, 1.2);
        drawRivet(ctx, ox + half - 9, oy + 9, 1.2);
        drawRivet(ctx, ox + 9, oy + half - 9, 1.2);
        drawRivet(ctx, ox + half - 9, oy + half - 9, 1.2);
      }
    }

    // Recessed slag runoff seam down center
    ctx.fillStyle = '#0A0B0E';
    ctx.fillRect(half - 4, 0, 8, h);
    ctx.fillStyle = 'rgba(217, 138, 43, 0.14)';
    ctx.fillRect(half - 1, 0, 2, h);
  });

  createCanvasTexture(scene, 'arena-center-foundry', 640, 640, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    const heat = ctx.createRadialGradient(cx, cy, 40, cx, cy, 300);
    heat.addColorStop(0, 'rgba(217, 138, 43, 0.22)');
    heat.addColorStop(0.55, 'rgba(13, 15, 20, 0.45)');
    heat.addColorStop(1, 'rgba(13, 15, 20, 0)');
    ctx.fillStyle = heat;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#232A35';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(cx, cy, 258, 0, Math.PI * 2);
    ctx.stroke();

    // Caution amber stripes along outer forging rim
    ctx.strokeStyle = 'rgba(217, 138, 43, 0.25)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 12; i += 1) {
      const a = (i * Math.PI * 2) / 12;
      ctx.beginPath();
      ctx.arc(cx, cy, 258, a, a + 0.16);
      ctx.stroke();
    }

    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.fillStyle = '#1B2029';
      ctx.fillRect(108, -8, 150, 16);
      ctx.strokeStyle = '#090B0E';
      ctx.strokeRect(108, -8, 150, 16);
      drawRivet(ctx, 122, 0, 1.4);
      drawRivet(ctx, 242, 0, 1.4);
      ctx.restore();
    }

    ctx.fillStyle = '#0A0B0E';
    ctx.beginPath();
    ctx.arc(cx, cy, 112, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#D98A2B';
    ctx.lineWidth = 3;
    ctx.stroke();
  });

  createCanvasTexture(scene, 'prop-foundry-conveyor', 280, 68, (ctx, w, h) => {
    ctx.fillStyle = '#13171F';
    ctx.strokeStyle = '#363F4E';
    ctx.lineWidth = 2;
    drawChamferedRect(ctx, 2, 4, w - 4, h - 8, 6);
    ctx.fill();
    ctx.stroke();

    // Belt slats
    ctx.fillStyle = '#0C0F14';
    ctx.fillRect(12, 13, w - 24, h - 26);
    ctx.fillStyle = '#202632';
    for (let x = 18; x < w - 22; x += 18) {
      ctx.fillRect(x, 15, 8, h - 30);
    }

    // Amber safety guide rails
    ctx.fillStyle = 'rgba(217, 138, 43, 0.55)';
    ctx.fillRect(10, 7, w - 20, 3);
    ctx.fillRect(10, h - 10, w - 20, 3);
  });

  createCanvasTexture(scene, 'prop-foundry-smelter', 136, 136, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, 62);
    glow.addColorStop(0, 'rgba(240, 190, 116, 0.35)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#1B2029';
    ctx.strokeStyle = '#4B5566';
    ctx.lineWidth = 2;
    drawPolygon(ctx, cx, cy, 48, 8, Math.PI / 8);
    ctx.fill();
    ctx.stroke();

    // Molten crucible core
    const molten = ctx.createRadialGradient(cx, cy, 2, cx, cy, 24);
    molten.addColorStop(0, '#F4EFE4');
    molten.addColorStop(0.45, '#E5AA56');
    molten.addColorStop(0.85, '#C24B45');
    molten.addColorStop(1, '#1A110E');
    ctx.fillStyle = molten;
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.fill();

    // Crossbar grate
    ctx.strokeStyle = '#14171D';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy);
    ctx.lineTo(cx + 24, cy);
    ctx.moveTo(cx, cy - 24);
    ctx.lineTo(cx, cy + 24);
    ctx.stroke();
  });

  // =========================================================================
  // STAGE 02: CRYO COOLING TUNNELS (Teal coolant conduits, frosted steel, fans)
  // =========================================================================
  createCanvasTexture(scene, 'arena-floor-cooling', tileSize, tileSize, (ctx, w, h) => {
    ctx.fillStyle = '#0B1216';
    ctx.fillRect(0, 0, w, h);

    const half = w / 2;
    for (let px = 0; px < 2; px += 1) {
      for (let py = 0; py < 2; py += 1) {
        const ox = px * half;
        const oy = py * half;
        ctx.fillStyle = (px + py) % 2 === 0 ? '#101B21' : '#0E171D';
        ctx.fillRect(ox + 2, oy + 2, half - 4, half - 4);
        ctx.strokeStyle = '#060A0D';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(ox + 1.5, oy + 1.5, half - 3, half - 3);

        // Frosted ventilation louver slots
        ctx.fillStyle = 'rgba(114, 185, 184, 0.08)';
        for (let s = 0; s < 4; s += 1) {
          ctx.fillRect(ox + 18, oy + 26 + s * 20, half - 36, 4);
        }
      }
    }

    // Parallel frozen teal coolant sub-floor channels
    ctx.fillStyle = 'rgba(77, 154, 155, 0.14)';
    ctx.fillRect(0, half - 2, w, 4);
    ctx.strokeStyle = 'rgba(237, 232, 220, 0.06)';
    ctx.strokeRect(2, 2, w - 4, h - 4);
  });

  createCanvasTexture(scene, 'arena-center-cooling', 640, 640, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    const cryoGlow = ctx.createRadialGradient(cx, cy, 24, cx, cy, 300);
    cryoGlow.addColorStop(0, 'rgba(77, 154, 155, 0.24)');
    cryoGlow.addColorStop(0.6, 'rgba(44, 94, 96, 0.12)');
    cryoGlow.addColorStop(1, 'rgba(11, 18, 22, 0)');
    ctx.fillStyle = cryoGlow;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#1E3439';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(cx, cy, 250, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(114, 185, 184, 0.35)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 185, 0, Math.PI * 2);
    ctx.stroke();

    // 6 coolant intake spokes
    for (let i = 0; i < 6; i += 1) {
      const a = (i * Math.PI * 2) / 6;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.fillStyle = '#142429';
      ctx.fillRect(110, -7, 140, 14);
      ctx.fillStyle = 'rgba(114, 185, 184, 0.55)';
      ctx.fillRect(118, -2, 124, 4);
      ctx.restore();
    }

    ctx.fillStyle = '#070E11';
    ctx.beginPath();
    ctx.arc(cx, cy, 110, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4D9A9B';
    ctx.lineWidth = 3.5;
    ctx.stroke();
  });

  createCanvasTexture(scene, 'prop-cooling-pipe', 300, 56, (ctx, w, h) => {
    // Structural insulated bracket
    ctx.fillStyle = '#101A20';
    ctx.strokeStyle = '#33535B';
    ctx.lineWidth = 1.6;
    drawChamferedRect(ctx, 4, 8, w - 8, h - 16, 6);
    ctx.fill();
    ctx.stroke();

    // Dual pressurized teal coolant tubes
    const pipeGrad = ctx.createLinearGradient(0, 14, 0, h - 14);
    pipeGrad.addColorStop(0, '#72B9B8');
    pipeGrad.addColorStop(0.5, '#2C5E60');
    pipeGrad.addColorStop(1, '#12262A');
    ctx.fillStyle = pipeGrad;
    ctx.fillRect(14, 15, w - 28, 10);
    ctx.fillRect(14, h - 25, w - 28, 10);

    // Flange collars
    ctx.fillStyle = '#1D2C34';
    for (let x = 28; x < w - 28; x += 56) {
      ctx.fillRect(x, 10, 10, h - 20);
      ctx.strokeStyle = '#72B9B8';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, 10, 10, h - 20);
    }
  });

  createCanvasTexture(scene, 'prop-cooling-fan', 112, 112, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = '#0E171D';
    ctx.strokeStyle = '#4D9A9B';
    ctx.lineWidth = 2;
    drawPolygon(ctx, cx, cy, 44, 8, Math.PI / 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1C343A';
    for (let i = 0; i < 6; i += 1) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(6, -3);
      ctx.lineTo(36, -9);
      ctx.lineTo(36, 4);
      ctx.lineTo(6, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = '#72B9B8';
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
  });

  // =========================================================================
  // STAGE 03: CONTAINMENT CORE (Violet hex tiles, conduits, barriers)
  // =========================================================================
  createCanvasTexture(scene, 'arena-floor-containment', tileSize, tileSize, (ctx, w, h) => {
    ctx.fillStyle = '#0D0C14';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(139, 100, 199, 0.16)';
    ctx.lineWidth = 1.2;
    const step = 64;
    for (let x = step / 2; x < w; x += step) {
      for (let y = step / 2; y < h; y += step) {
        ctx.fillStyle = '#13111E';
        drawPolygon(ctx, x, y, 26, 6, Math.PI / 6);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Power circuit trace grooves
    ctx.strokeStyle = 'rgba(173, 138, 228, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, w / 2);
    ctx.lineTo(w, w / 2);
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.stroke();
  });

  createCanvasTexture(scene, 'arena-center-containment', 640, 640, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    const vGlow = ctx.createRadialGradient(cx, cy, 24, cx, cy, 305);
    vGlow.addColorStop(0, 'rgba(139, 100, 199, 0.28)');
    vGlow.addColorStop(0.55, 'rgba(88, 61, 130, 0.14)');
    vGlow.addColorStop(1, 'rgba(13, 12, 20, 0)');
    ctx.fillStyle = vGlow;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#33254A';
    ctx.lineWidth = 14;
    drawPolygon(ctx, cx, cy, 260, 8, Math.PI / 8);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(173, 138, 228, 0.42)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 195, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#090810';
    ctx.beginPath();
    ctx.arc(cx, cy, 114, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8B64C7';
    ctx.lineWidth = 4;
    ctx.stroke();
  });

  createCanvasTexture(scene, 'prop-containment-conduit', 260, 48, (ctx, w, h) => {
    ctx.fillStyle = '#151222';
    ctx.strokeStyle = '#583D82';
    ctx.lineWidth = 1.6;
    drawChamferedRect(ctx, 2, 6, w - 4, h - 12, 6);
    ctx.fill();
    ctx.stroke();

    // Violet energy plasma rail
    ctx.fillStyle = '#8B64C7';
    ctx.fillRect(18, h / 2 - 4, w - 36, 8);
    ctx.fillStyle = '#E9DDF8';
    ctx.fillRect(18, h / 2 - 1.5, w - 36, 3);

    // End insulator caps
    ctx.fillStyle = '#252038';
    ctx.fillRect(8, 8, 16, h - 16);
    ctx.fillRect(w - 24, 8, 16, h - 16);
  });

  createCanvasTexture(scene, 'prop-containment-barrier', 136, 54, (ctx, w, h) => {
    ctx.fillStyle = '#1B1D29';
    ctx.strokeStyle = '#AD8AE4';
    ctx.lineWidth = 1.8;
    drawChamferedRect(ctx, 6, 8, w - 12, h - 16, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#8B64C7';
    ctx.fillRect(22, h / 2 - 2.5, w - 44, 5);
  });

  // =========================================================================
  // STAGE 04: WARDEN VAULT (Monumental citadel floor, boss dais, blast doors)
  // =========================================================================
  createCanvasTexture(scene, 'arena-floor-vault', tileSize, tileSize, (ctx, w, h) => {
    ctx.fillStyle = '#0D0B10';
    ctx.fillRect(0, 0, w, h);

    const half = w / 2;
    for (let px = 0; px < 2; px += 1) {
      for (let py = 0; py < 2; py += 1) {
        const ox = px * half;
        const oy = py * half;
        ctx.fillStyle = '#141219';
        drawChamferedRect(ctx, ox + 4, oy + 4, half - 8, half - 8, 10);
        ctx.fill();
        ctx.strokeStyle = '#2B2332';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Inner amber/violet dual power vein trim
        ctx.strokeStyle = (px + py) % 2 === 0 ? 'rgba(217, 138, 43, 0.16)' : 'rgba(139, 100, 199, 0.18)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(ox + 16, oy + 16, half - 32, half - 32);
      }
    }
  });

  createCanvasTexture(scene, 'arena-center-vault', 720, 720, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    const bossAura = ctx.createRadialGradient(cx, cy, 40, cx, cy, 350);
    bossAura.addColorStop(0, 'rgba(194, 75, 69, 0.25)');
    bossAura.addColorStop(0.5, 'rgba(217, 138, 43, 0.12)');
    bossAura.addColorStop(0.8, 'rgba(139, 100, 199, 0.08)');
    bossAura.addColorStop(1, 'rgba(13, 11, 16, 0)');
    ctx.fillStyle = bossAura;
    ctx.fillRect(0, 0, w, h);

    // Monumental octagonal vault containment dais
    ctx.fillStyle = 'rgba(18, 15, 24, 0.65)';
    ctx.strokeStyle = '#C24B45';
    ctx.lineWidth = 5;
    drawPolygon(ctx, cx, cy, 315, 8, Math.PI / 8);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#D98A2B';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 240, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#8B64C7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 175, 0, Math.PI * 2);
    ctx.stroke();

    // 8 ceremonial power arteries
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(217, 138, 43, 0.45)' : 'rgba(139, 100, 199, 0.45)';
      ctx.fillRect(114, -3, 196, 6);
      ctx.restore();
    }

    ctx.fillStyle = '#09070C';
    ctx.beginPath();
    ctx.arc(cx, cy, 112, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#E5AA56';
    ctx.lineWidth = 3.5;
    ctx.stroke();
  });

  createCanvasTexture(scene, 'prop-vault-door', 280, 76, (ctx, w, h) => {
    ctx.fillStyle = '#15131B';
    ctx.strokeStyle = '#6B7687';
    ctx.lineWidth = 2.2;
    drawChamferedRect(ctx, 2, 4, w - 4, h - 8, 8);
    ctx.fill();
    ctx.stroke();

    // Interlocking armored bulkhead leaves
    ctx.fillStyle = '#211F2B';
    ctx.fillRect(14, 14, w / 2 - 18, h - 28);
    ctx.fillRect(w / 2 + 4, 14, w / 2 - 18, h - 28);
    ctx.strokeStyle = '#D98A2B';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(14, 14, w / 2 - 18, h - 28);
    ctx.strokeRect(w / 2 + 4, 14, w / 2 - 18, h - 28);

    // Central locking seal & violet power core
    ctx.fillStyle = '#0B090E';
    drawPolygon(ctx, w / 2, h / 2, 16, 6, 0);
    ctx.fill();
    ctx.fillStyle = '#8B64C7';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 7, 0, Math.PI * 2);
    ctx.fill();
  });
}
