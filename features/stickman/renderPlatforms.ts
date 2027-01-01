import { CONFIG, computeStats, getCosmetic, type SaveData } from '@/lib/archerConfig';
import { drawHeart as drawHeartFn } from './renderBackdrop';
import type { Platform } from './types';

export interface DrawPlatformsParams {
  ctx: CanvasRenderingContext2D;
  save: SaveData;
  state: {
    platforms: Platform[];
    time: number;
    isPvp: boolean;
    isCoop: boolean;
    playerHp: number;
    playerMaxHp: number;
    playerStamina: number;
    playerMaxStamina: number;
    remotePlayer: { x: number; y: number; hp: number; maxHp: number; stamina: number; maxStamina: number; armorLv: number; hasState: boolean };
  };
}

export function drawPlatforms({ ctx, save, state }: DrawPlatformsParams): void {
  const eqTower = save.equipped?.tower || 'stone';
  const drawHeart = (hx: number, hy: number, sz: number, color: string, alpha = 1) =>
    drawHeartFn(ctx, hx, hy, sz, color, alpha);
  const getStats = (s: SaveData) => computeStats(s);
      // Platforms Ã¢â‚¬â€ Detailed stone castle towers (torches, banners, arched windows) + 3-block enemy ledges!
      state.platforms.forEach((p) => {
        if (p.isPlayerTower) {
          const isRemoteTower = state.isPvp && !state.isCoop && p.x > CONFIG.worldW / 2;
          const towerCos = isRemoteTower ? null : getCosmetic('tower', save.equipped?.tower);
          const bannerColor = isRemoteTower ? '#9F1239' : towerCos?.secondary || '#3730A3';
          const bannerTrim = isRemoteTower ? '#FDA4AF' : towerCos?.trim || '#D6B98C';
          const stoneBase = isRemoteTower ? '#52525B' : towerCos?.color || '#52525B';

          // Tower body with directional bevel gradient themed by equipped Tower cosmetic
          const towerGrad = ctx.createLinearGradient(p.x, p.y, p.x + p.w, p.y);
          towerGrad.addColorStop(0, '#27272A');
          towerGrad.addColorStop(0.22, stoneBase);
          towerGrad.addColorStop(0.84, stoneBase);
          towerGrad.addColorStop(1, '#18181B');
          ctx.fillStyle = towerGrad;
          ctx.fillRect(p.x, p.y, p.w, CONFIG.worldH - p.y + 40);

          // Top ledge slab + highlight edge
          ctx.fillStyle = '#71717A';
          ctx.fillRect(p.x - 4, p.y, p.w + 8, 9);
          ctx.fillStyle = '#A1A1AA';
          ctx.fillRect(p.x - 4, p.y, p.w + 8, 2.5);
          // Battlement crenellations
          ctx.fillStyle = '#52525B';
          ctx.fillRect(p.x - 2, p.y - 13, 24, 13);
          ctx.fillRect(p.x + p.w - 22, p.y - 13, 24, 13);
          ctx.fillStyle = '#A1A1AA';
          ctx.fillRect(p.x - 2, p.y - 13, 24, 2.5);
          ctx.fillRect(p.x + p.w - 22, p.y - 13, 24, 2.5);

          // Brick masonry seams
          ctx.strokeStyle = 'rgba(0,0,0,0.24)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          for (let row = 0; row < 4; row++) {
            const ry = p.y + 42 + row * 38;
            ctx.moveTo(p.x, ry);
            ctx.lineTo(p.x + p.w, ry);
            const offset = row % 2 === 0 ? 36 : 68;
            ctx.moveTo(p.x + offset, ry - 38);
            ctx.lineTo(p.x + offset, ry);
            ctx.moveTo(p.x + p.w - offset, ry - 38);
            ctx.lineTo(p.x + p.w - offset, ry);
          }
          ctx.stroke();

          // Draped team banner flowing subtly on outer side of tower
          const bX = isRemoteTower ? p.x + p.w - 20 : p.x + 8;
          const bWave = Math.sin(state.time * 3.4 + p.x) * 3;
          ctx.fillStyle = bannerColor;
          ctx.beginPath();
          ctx.moveTo(bX, p.y + 92);
          ctx.lineTo(bX + 14, p.y + 92);
          ctx.lineTo(bX + 14 + bWave, p.y + 150);
          ctx.lineTo(bX + 7 + bWave * 0.6, p.y + 140);
          ctx.lineTo(bX + bWave, p.y + 150);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = bannerTrim;
          ctx.lineWidth = 1.2;
          ctx.stroke();

          // Warm arched glowing tower window near bottom (Heart stained-glass window on romantic towers!)
          const wx = p.x + p.w / 2;
          const wy = p.y + 116;
          const isRomanticTower =
            !isRemoteTower &&
            (eqTower === 'rose_palace' || eqTower === 'candle_villa' || eqTower === 'moon_chapel' || eqTower === 'sakura');

          if (isRomanticTower) {
            // Heart emblem stamped on the flowing team banner
            drawHeart(bX + 7 + bWave * 0.45, p.y + 118, 4.8, bannerTrim, 0.95);

            // Twinkling fairy-light garland across the top ledge
            ctx.strokeStyle = 'rgba(255,255,255,0.45)';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(p.x + 6, p.y + 11);
            ctx.quadraticCurveTo(p.x + p.w / 2, p.y + 21, p.x + p.w - 6, p.y + 11);
            ctx.stroke();
            for (let fl = 0; fl < 7; fl++) {
              const t = fl / 6;
              const fx = p.x + 10 + t * (p.w - 20);
              const fy = p.y + 11 + Math.sin(t * Math.PI) * 5.5;
              const twinkle = 0.6 + 0.4 * Math.sin(state.time * 5 + fl * 1.3);
              ctx.fillStyle = fl % 2 === 0 ? `rgba(254,240,138,${twinkle})` : `rgba(251,113,133,${twinkle})`;
              ctx.beginPath(); ctx.arc(fx, fy, 2.7, 0, Math.PI * 2); ctx.fill();
            }

            // Climbing rose vine & rosebuds along the right edge
            ctx.strokeStyle = '#15803D';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(p.x + p.w - 10, p.y + 185);
            ctx.bezierCurveTo(p.x + p.w - 18, p.y + 150, p.x + p.w - 4, p.y + 110, p.x + p.w - 12, p.y + 72);
            ctx.stroke();
            [86, 118, 152].forEach((ry, ri) => {
              drawHeart(p.x + p.w - 10 + (ri % 2 === 0 ? -4 : 3), p.y + ry, 4.2, '#FB7185', 0.95);
            });

            // Glowing heart stained-glass window
            const winGlow = ctx.createRadialGradient(wx, wy + 8, 2, wx, wy + 8, 24);
            winGlow.addColorStop(0, 'rgba(251,113,133,0.75)');
            winGlow.addColorStop(1, 'rgba(244,63,94,0)');
            ctx.fillStyle = winGlow;
            ctx.beginPath(); ctx.arc(wx, wy + 8, 24, 0, Math.PI * 2); ctx.fill();
            drawHeart(wx, wy + 16, 13, '#FB7185', 0.95);
            drawHeart(wx, wy + 14.5, 8, '#FFF1F2', 0.85);
          } else {
            ctx.fillStyle = '#18181B';
            ctx.beginPath();
            ctx.arc(wx, wy, 10, Math.PI, 0);
            ctx.lineTo(wx + 10, wy + 22);
            ctx.lineTo(wx - 10, wy + 22);
            ctx.closePath();
            ctx.fill();
            const winGlow = ctx.createRadialGradient(wx, wy + 8, 2, wx, wy + 8, 18);
            winGlow.addColorStop(0, 'rgba(253,224,71,0.55)');
            winGlow.addColorStop(1, 'rgba(249,115,22,0)');
            ctx.fillStyle = winGlow;
            ctx.beginPath();
            ctx.arc(wx, wy + 8, 18, 0, Math.PI * 2);
            ctx.fill();
          }

          // Flickering battlement torch sconce
          const tx = isRemoteTower ? p.x + 12 : p.x + p.w - 12;
          const ty = p.y - 14;
          const tf = Math.sin(state.time * 22 + p.x) * 2;
          const tg = ctx.createRadialGradient(tx, ty - 6, 2, tx, ty - 6, 36);
          tg.addColorStop(0, 'rgba(254,240,138,0.65)');
          tg.addColorStop(0.4, 'rgba(249,115,22,0.28)');
          tg.addColorStop(1, 'rgba(249,115,22,0)');
          ctx.fillStyle = tg;
          ctx.beginPath();
          ctx.arc(tx, ty - 6, 36, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#27272A';
          ctx.fillRect(tx - 2, ty - 2, 4, 10);
          ctx.fillStyle = '#F97316';
          ctx.beginPath();
          ctx.ellipse(tx, ty - 7, 4.5, 7 + tf * 0.4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.ellipse(tx, ty - 6, 2.2, 4, 0, 0, Math.PI * 2);
          ctx.fill();

          // On-tower stacked glossy HP (red) & Stamina (blue) bars matching Ragdoll Archers!
          const towerHp = isRemoteTower ? state.remotePlayer.hp : state.playerHp;
          const towerMaxHp = isRemoteTower ? state.remotePlayer.maxHp : state.playerMaxHp;
          const towerStam = isRemoteTower ? state.remotePlayer.stamina : state.playerStamina;
          const towerMaxStam = isRemoteTower ? state.remotePlayer.maxStamina : state.playerMaxStamina;
          const towerArmor = isRemoteTower
            ? CONFIG.playerBaseArmor + state.remotePlayer.armorLv * 4
            : getStats(save).armor;

          const towerReady = !isRemoteTower || state.remotePlayer.hasState;
          const barW = p.w - 40;
          const barX = p.x + 20;
          const hpPct = towerReady ? Math.max(0, Math.min(1, towerHp / Math.max(1, towerMaxHp))) : 1;
          const stPct = towerReady ? Math.max(0, Math.min(1, towerStam / Math.max(1, towerMaxStam))) : 1;

          // HP pill bar with gloss
          ctx.fillStyle = 'rgba(20,10,14,0.82)';
          ctx.beginPath();
          ctx.roundRect(barX, p.y + 22, barW, 16, 6);
          ctx.fill();
          ctx.fillStyle = towerReady ? '#EF4444' : '#71717A';
          ctx.beginPath();
          ctx.roundRect(barX + 1.5, p.y + 23.5, Math.max(0, (barW - 3) * hpPct), 13, 5);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.fillRect(barX + 4, p.y + 24.5, Math.max(0, (barW - 8) * hpPct), 4);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 10px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(towerReady ? `${Math.round(towerHp)}` : '...', barX + barW / 2, p.y + 33.5);

          // Stamina pill bar with gloss
          ctx.fillStyle = 'rgba(10,18,32,0.82)';
          ctx.beginPath();
          ctx.roundRect(barX, p.y + 43, barW, 16, 6);
          ctx.fill();
          ctx.fillStyle = towerReady ? '#3B82F6' : '#52525B';
          ctx.beginPath();
          ctx.roundRect(barX + 1.5, p.y + 44.5, Math.max(0, (barW - 3) * stPct), 13, 5);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.fillRect(barX + 4, p.y + 45.5, Math.max(0, (barW - 8) * stPct), 4);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillText(towerReady ? `${Math.round(towerStam)}` : '...', barX + barW / 2, p.y + 54.5);

          // Small armor shield badge below bars
          ctx.fillStyle = '#F4ECE4';
          ctx.font = 'bold 11px monospace';
          ctx.fillText(towerReady ? `🛡 ${towerArmor}` : '🛡 ...', barX + barW / 2, p.y + 76);
        } else {
          // Segmented 3-block floating stone ledge (classic Ragdoll Archers style)
          const gap = 3;
          const blockW = (p.w - gap * 2) / 3;
          for (let b = 0; b < 3; b++) {
            const bx = p.x + b * (blockW + gap);
            ctx.fillStyle = '#52525B';
            ctx.beginPath();
            ctx.roundRect(bx, p.y, blockW, 24, 3);
            ctx.fill();
            ctx.fillStyle = '#71717A';
            ctx.fillRect(bx + 2, p.y + 1, blockW - 4, 5);
            ctx.strokeStyle = 'rgba(0,0,0,0.28)';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(bx, p.y, blockW, 24);
          }
        }
      });
}