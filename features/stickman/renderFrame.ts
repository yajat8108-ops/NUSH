import { CONFIG, getCosmetic, type SaveData } from '@/lib/archerConfig';
import { drawBackdrop, type BackdropStar } from './renderBackdrop';
import { drawPlatforms } from './renderPlatforms';
import { drawPickups, drawHookChain } from './renderWorld';
import { drawMageFigure } from './renderFigure';
import { drawBullseyeTarget, drawPlayerBuffAuras, drawEmoteBubbles } from './render';
import { drawProjectilesAndVfx } from './renderProjectiles';
import type { SimState } from './simState';

export interface RenderFrameParams {
  ctx: CanvasRenderingContext2D;
  bgCanvas: HTMLCanvasElement;
  vigCanvas: HTMLCanvasElement;
  stars: BackdropStar[];
  sim: SimState;
  save: SaveData;
  getStats: (save: SaveData) => any;
}

/**
 * Renders one full Stickman Archer frame: backdrop, towers, pickups, figures, aim preview, tethers, projectiles & VFX.
 */
export function renderGameFrame({ ctx, bgCanvas, vigCanvas, stars, sim, save, getStats }: RenderFrameParams): void {
  const saveRef = { current: save };
      drawBackdrop({ ctx, bgCanvas, stars, save: saveRef.current, time: sim.time, camX: sim.camX, wind: sim.wind });
      drawPlatforms({ ctx, save: saveRef.current, state: sim });

      drawPickups(ctx, sim.pickups, sim.time);

      // drawMageFigure extracted to features/stickman/renderFigure.ts

      // Player (uses equipped decorative helmet & cape colors)
      const pHelmCos = getCosmetic('helmet', saveRef.current.equipped?.helmet);
      const pCapeCos = getCosmetic('cape', saveRef.current.equipped?.cape);
      drawMageFigure({
        ctx,
        time: sim.time,
        walkPhase: sim.walkPhase,
        save: saveRef.current,
        x: sim.playerX,
        y: sim.playerY,
        angle: sim.playerAngle,
        hatColor: pHelmCos.color,
        capeColor: pCapeCos.color,
        hp: sim.playerHp,
        maxHp: sim.playerMaxHp,
        scale: 1,
        flash: sim.playerHitFlash > 0,
        isShield: false,
        isBat: false,
        burning: sim.playerBurnTicks > 0,
        slowed: sim.playerSlowTimer > 0,
        fallRot: sim.playerFallRot,
        stuck: sim.playerStuck,
        isPlayer: true,
        vxTilt: sim.playerVx,
        armorHp: 0,
        maxArmorHp: 0,
        shieldHp: 0,
        maxShieldHp: 0,
        rig: sim.playerRig,
        isDrawing: sim.dragging,
        drawPullRatio: sim.dragging ? Math.min(1, Math.hypot(sim.dragVec.dx, sim.dragVec.dy) / CONFIG.maxPullPx) : 0,
        nockedSpell: sim.activeSpell,
      });

      // Draw remote online opponent in 2P Online PvP mode!
      if (sim.isPvp) {
        const rp = sim.remotePlayer;
        const rpHelmCos = getCosmetic('helmet', rp.helmetId || 'plume');
        const rpCapeCos = getCosmetic('cape', rp.capeId || 'slate');
        drawMageFigure({
          ctx,
          time: sim.time,
          walkPhase: rp.walkPhase,
          save: saveRef.current,
          x: rp.x,
          y: rp.y,
          angle: rp.angle,
          hatColor: rpHelmCos.color,
          capeColor: rpCapeCos.color,
          hp: rp.hp,
          maxHp: rp.maxHp,
          scale: 1,
          flash: rp.hitFlash > 0,
          isShield: false,
          isBat: false,
          burning: rp.burning,
          slowed: rp.slowed,
          fallRot: 0,
          stuck: rp.stuckArrows,
          isPlayer: true,
          vxTilt: rp.vx,
          armorHp: rp.armorLv,
          maxArmorHp: -1,
          shieldHp: 0,
          maxShieldHp: 0,
          rig: rp.rig,
          isDrawing: rp.dragging,
          drawPullRatio: rp.pullRatio,
          nockedSpell: rp.activeSpell,
          helmetId: rp.helmetId,
          outfitId: rp.outfitId,
        });
        // Clear floating partner label above teammate in Co-op Center Defense
        if (sim.isCoop && rp.hasState) {
          ctx.save();
          const partnerDown = rp.hp <= 0;
          const baseName = sim.netRole === 'host' ? 'NUSH' : 'YAJAT';
          const partnerLabel = partnerDown ? `${baseName} · DOWNED` : baseName;
          ctx.font = 'bold 10px ui-sans-serif, system-ui, sans-serif';
          ctx.textAlign = 'center';
          const tw = ctx.measureText(partnerLabel).width + 12;
          const bx = rp.x - tw / 2;
          const by = rp.y - 102;
          ctx.fillStyle = partnerDown ? 'rgba(190, 18, 60, 0.92)' : 'rgba(136, 19, 55, 0.85)';
          ctx.beginPath();
          ctx.roundRect(bx, by, tw, 15, 7.5);
          ctx.fill();
          ctx.strokeStyle = partnerDown ? 'rgba(253, 224, 71, 0.85)' : 'rgba(251, 113, 133, 0.7)';
          ctx.lineWidth = partnerDown ? 1.5 : 1;
          ctx.stroke();
          ctx.fillStyle = partnerDown ? '#FEF08A' : '#FFE4E6';
          ctx.fillText(partnerLabel, rp.x, by + 11);
          ctx.restore();
        }
      }

      // Player buff auras & floating PvP emotes (from features/stickman/render.ts)
      drawPlayerBuffAuras(ctx, sim.playerX, sim.playerY, sim.time, sim.playerShield, sim.berserkTimer > 0);
      drawEmoteBubbles(ctx, sim.emotes, sim.playerX, sim.playerY, sim.remotePlayer.x, sim.remotePlayer.y);

      // Enemies
      sim.enemies.forEach((e) => {
        if (e.kind === 'target') {
          drawBullseyeTarget(ctx, e.x, e.y);
          return;
        }
        // Sniper red laser sight telegraph
        if (e.kind === 'sniper' && (e.laserTimer ?? 0) > 0 && !e.falling) {
          ctx.save();
          ctx.strokeStyle = 'rgba(244,63,94,0.65)';
          ctx.lineWidth = 1.8;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(e.x, e.y - 46);
          ctx.lineTo(sim.playerX, sim.playerY - 46);
          ctx.stroke();
          ctx.restore();
        }
        drawMageFigure({
          ctx,
          time: sim.time,
          walkPhase: sim.walkPhase,
          save: saveRef.current,
          x: e.x,
          y: e.y,
          angle: e.drawAngle,
          hatColor: e.hatColor,
          capeColor: e.capeColor,
          hp: e.hp,
          maxHp: e.maxHp,
          scale: e.kind === 'boss' ? 1.45 : 1,
          flash: e.hitFlash > 0,
          isShield: e.kind === 'shield',
          isBat: e.kind === 'bat',
          burning: e.burnTicks > 0,
          slowed: e.slowTimer > 0,
          fallRot: e.fallRot,
          stuck: e.stuckArrows,
          isPlayer: false,
          vxTilt: e.vx,
          armorHp: e.armorHp ?? 0,
          maxArmorHp: e.maxArmorHp ?? 0,
          shieldHp: e.shieldHp ?? 0,
          maxShieldHp: e.maxShieldHp ?? 0,
          rig: e.rig,
        });
      });

      // Dotted slingshot preview
      if (sim.screen === 'playing' && sim.dragging) {
        const st = getStats(saveRef.current);
        const len = Math.min(Math.hypot(sim.dragVec.dx, sim.dragVec.dy), CONFIG.maxPullPx);
        const power = Math.max(0.22, len / CONFIG.maxPullPx);
        const ang = Math.atan2(-sim.dragVec.dy, -sim.dragVec.dx);
        const stamRatio = sim.playerStamina / Math.max(1, sim.playerMaxStamina);
        const fatigueT = Math.max(0, Math.min(1, stamRatio / 0.4));
        const speedFatigue = 0.48 + 0.52 * fatigueT;
        const railPreviewMult = sim.activeSpell === 'rail' ? 1.55 : 1;
        const speed = (CONFIG.minSpeed + power * (CONFIG.maxSpeed - CONFIG.minSpeed)) * st.speedMult * speedFatigue * railPreviewMult;
        const pvx = Math.cos(ang) * speed;
        const pvy = Math.sin(ang) * speed;
        // Electric BLUE pull glow (replaces golden glow when drawing/pulling!)
        const col = sim.activeSpell === 'none' ? '#38BDF8' : CONFIG.spells[sim.activeSpell].color;

        // Glowing pull energy aura & charge ring around hero's bow hand
        ctx.save();
        const pullGlowR = 16 + power * 24;
        const pGlow = ctx.createRadialGradient(sim.playerX, sim.playerY - 46, 2, sim.playerX, sim.playerY - 46, pullGlowR);
        pGlow.addColorStop(0, col === '#38BDF8' ? 'rgba(125,211,252,0.52)' : 'rgba(255,255,255,0.28)');
        pGlow.addColorStop(0.55, col === '#38BDF8' ? 'rgba(56,189,248,0.22)' : 'rgba(56,189,248,0.12)');
        pGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = pGlow;
        ctx.beginPath();
        ctx.arc(sim.playerX, sim.playerY - 46, pullGlowR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.globalAlpha = 0.35 + power * 0.45;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sim.playerX, sim.playerY - 46, 12 + power * 12, ang - 0.7, ang + 0.7);
        ctx.stroke();
        ctx.restore();

        const spPreviewWeight = sim.activeSpell === 'none' ? 1.0 : CONFIG.spells[sim.activeSpell].weight;
        const previewGravScale = sim.waveModifier === 'lowgrav' ? 0.58 : 1.0;
        const previewWind = sim.activeSpell === 'rail' ? 0 : sim.wind;
        for (let i = 1; i <= CONFIG.previewDots; i++) {
          const t = i * CONFIG.previewStepSec;
          const px = sim.playerX + pvx * t + 0.5 * previewWind * t * t;
          const py = sim.playerY - 46 + pvy * t + 0.5 * CONFIG.gravity * previewGravScale * spPreviewWeight * t * t;
          const dotR = Math.max(2, 4.8 - i * 0.26);
          const alpha = Math.max(0.18, 0.94 - i * 0.08);
          // Zero-cost layered halo instead of expensive shadowBlur!
          ctx.fillStyle = col;
          ctx.globalAlpha = alpha * 0.28;
          ctx.beginPath();
          ctx.arc(px, py, dotR * 2.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = i % 2 === 0 ? '#E0F2FE' : col;
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.arc(px, py, dotR, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // drawHookChain extracted to features/stickman/renderWorld.ts

      // Active latched hook tethers reeling targets in!
      sim.tethers.forEach((th) => {
        const x1 = th.from === 'player' ? sim.playerX : sim.remotePlayer.x;
        const y1 = (th.from === 'player' ? sim.playerY : sim.remotePlayer.y) - 46;
        let x2 = x1;
        let y2 = y1;
        if (th.targetKind === 'enemy' && th.targetId !== undefined) {
          const e = sim.enemies.find((en) => en.id === th.targetId);
          if (!e) return;
          x2 = e.x;
          y2 = e.y - 40;
        } else if (th.targetKind === 'remote') {
          x2 = sim.remotePlayer.x;
          y2 = sim.remotePlayer.y - 40;
        } else {
          x2 = sim.playerX;
          y2 = sim.playerY - 40;
        }
        drawHookChain(ctx, x1, y1, x2, y2, true, Math.min(1, (th.life / th.maxLife) * 2.2));
      });

      drawProjectilesAndVfx({ ctx, vigCanvas, state: sim, save: saveRef.current });

      ctx.restore();
}