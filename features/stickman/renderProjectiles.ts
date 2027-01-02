import { ARROW_TRAILS, CONFIG, type SaveData } from '@/lib/archerConfig';
import { drawHookChain } from './renderWorld';
import type { Arrow, ChainBolt, FloatingText, HomingOrb, Particle, RagdollPart, Shockwave } from './types';

export interface DrawProjectilesParams {
  ctx: CanvasRenderingContext2D;
  vigCanvas: HTMLCanvasElement;
  save?: SaveData;
  state: {
    arrows: Arrow[];
    orbs: HomingOrb[];
    waves: Shockwave[];
    bolts: ChainBolt[];
    ragdolls: RagdollPart[];
    particles: Particle[];
    texts: FloatingText[];
    time: number;
    isPvp: boolean;
    playerX: number;
    playerY: number;
    remotePlayer: { x: number; y: number };
  };
}

export function drawProjectilesAndVfx({ ctx, vigCanvas, save, state }: DrawProjectilesParams): void {
      const equippedTrail = save ? ARROW_TRAILS.find((t) => t.id === save.selectedTrail) : null;
      // Flying arrows & distinct per-arrow elemental/mechanical VFX
      state.arrows.forEach((a) => {
        const col = a.spell === 'none'
          ? (a.owner === 'player' && equippedTrail && equippedTrail.id !== 'classic' ? equippedTrail.color : '#D6B98C')
          : CONFIG.spells[a.spell].color;
        if (a.spell === 'hook') {
          // Live chained tether stretching from shooter's bow to the flying harpoon!
          const anchorX = a.owner === 'player' ? state.playerX : (state.isPvp ? state.remotePlayer.x : a.x + 120);
          const anchorY = a.owner === 'player' ? state.playerY - 46 : (state.isPvp ? state.remotePlayer.y - 46 : a.y - 30);
          drawHookChain(ctx, anchorX, anchorY, a.x, a.y, false, 1);
        }
        if (a.trail.length > 1) {
          ctx.save();
          ctx.lineCap = 'round';
          ctx.beginPath();
          a.trail.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
          // Zero-cost soft outer glow stroke instead of shadowBlur
          if (a.spell !== 'none') {
            ctx.strokeStyle = col;
            ctx.globalAlpha = 0.28;
            ctx.lineWidth = a.spell === 'ember' ? 14 : 11;
            ctx.stroke();
          }
          ctx.strokeStyle = col;
          ctx.globalAlpha = a.spell === 'none' ? 0.45 : 0.78;
          ctx.lineWidth = a.spell === 'none' ? 2.4 : a.spell === 'ember' ? 7 : a.spell === 'storm' ? 5 : 4.6;
          ctx.stroke();
          // Crisp bright inner core trail for spell arrows
          if (a.spell !== 'none') {
            ctx.strokeStyle = a.spell === 'ember' ? '#FEF08A' : a.spell === 'frost' ? '#F0F9FF' : a.spell === 'storm' ? '#FFFFFF' : a.spell === 'chainsaw' ? '#FECDD3' : '#EDE9FE';
            ctx.globalAlpha = 0.8;
            ctx.lineWidth = 2;
            ctx.stroke();
          }
          ctx.restore();
        }
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(Math.atan2(a.vy, a.vx));

        // Feathered fletching
        ctx.fillStyle = a.owner === 'player' ? col : '#F43F5E';
        ctx.beginPath();
        ctx.moveTo(-16, 0); ctx.lineTo(-22, -4.5); ctx.lineTo(-13, -1); ctx.closePath();
        ctx.moveTo(-16, 0); ctx.lineTo(-22, 4.5); ctx.lineTo(-13, 1); ctx.closePath();
        ctx.fill();

        // Crisp wooden/steel shaft
        ctx.strokeStyle = a.spell === 'ember' ? '#FED7AA' : '#F4ECE4';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-17, 0); ctx.lineTo(14, 0); ctx.stroke();

        // Specialty Arrow Tips & Cinema-Grade Live Flight Effects (zero shadowBlur overhead!)
        if (a.spell !== 'none') {
          ctx.fillStyle = col;
          ctx.globalAlpha = 0.24;
          ctx.beginPath();
          ctx.arc(15, 0, 17, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        if (a.spell === 'ember') {
          // Volumetric layered flame plume (crimson outer -> orange mid -> white-hot core)
          const fl = 7 + Math.sin(state.time * 52 + a.x) * 3.2;
          const fGrad = ctx.createRadialGradient(14, 0, 1, 8, 0, 22);
          fGrad.addColorStop(0, '#FFFFFF');
          fGrad.addColorStop(0.28, '#FEF08A');
          fGrad.addColorStop(0.62, '#F97316');
          fGrad.addColorStop(1, 'rgba(185,28,28,0)');
          ctx.fillStyle = fGrad;
          ctx.beginPath();
          ctx.moveTo(27, 0);
          ctx.quadraticCurveTo(10, -fl - 4, -14, 0);
          ctx.quadraticCurveTo(10, fl + 4, 27, 0);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#F97316';
          ctx.beginPath();
          ctx.moveTo(25, 0); ctx.lineTo(11, -fl * 0.7); ctx.lineTo(-2, 0); ctx.lineTo(11, fl * 0.7);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#FEF9C3';
          ctx.beginPath(); ctx.arc(15, 0, 4.2, 0, Math.PI * 2); ctx.fill();
        } else if (a.spell === 'frost') {
          // Multi-faceted translucent ice crystal spearhead + specular glint
          const cGrad = ctx.createLinearGradient(5, -8, 25, 8);
          cGrad.addColorStop(0, '#FFFFFF');
          cGrad.addColorStop(0.45, '#BAE6FD');
          cGrad.addColorStop(1, '#0284C7');
          ctx.fillStyle = cGrad;
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(27, 0); ctx.lineTo(14, -7.5); ctx.lineTo(4, -3); ctx.lineTo(7, 0); ctx.lineTo(4, 3); ctx.lineTo(14, 7.5);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          // Inner facet specular line
          ctx.strokeStyle = 'rgba(255,255,255,0.9)';
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(25, 0); ctx.lineTo(10, -3); ctx.stroke();
        } else if (a.spell === 'storm') {
          // Dual counter-phased high-voltage lightning arcs + plasma tip
          const j = Math.sin(state.time * 65 + a.x) * 3;
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(-14, -4 + j * 0.5); ctx.lineTo(-3, 6 - j); ctx.lineTo(8, -6 + j); ctx.lineTo(22, 2);
          ctx.stroke();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(-12, 4 - j * 0.5); ctx.lineTo(0, -5 + j); ctx.lineTo(11, 5 - j); ctx.lineTo(24, 0);
          ctx.stroke();
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(11, -5.5); ctx.lineTo(14, 0); ctx.lineTo(11, 5.5); ctx.closePath(); ctx.fill();
        } else if (a.spell === 'chainsaw') {
          // 12-tooth metallic circular sawblade with heated crimson rim & hub bolt!
          ctx.save();
          ctx.translate(16, 0);
          ctx.rotate(state.time * 38);
          const sGrad = ctx.createRadialGradient(-2, -2, 1, 0, 0, 12);
          sGrad.addColorStop(0, '#F8FAFC');
          sGrad.addColorStop(0.55, '#94A3B8');
          sGrad.addColorStop(1, '#475569');
          ctx.fillStyle = sGrad;
          ctx.strokeStyle = '#F43F5E';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          for (let t = 0; t < 12; t++) {
            const ang = (t * Math.PI) / 6;
            const rOuter = 12.5;
            const rInner = 7.8;
            if (t === 0) ctx.moveTo(Math.cos(ang) * rOuter, Math.sin(ang) * rOuter);
            else ctx.lineTo(Math.cos(ang) * rOuter, Math.sin(ang) * rOuter);
            ctx.lineTo(Math.cos(ang + 0.28) * rInner, Math.sin(ang + 0.28) * rInner);
          }
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          // Spinning center hub bolt
          ctx.fillStyle = '#F43F5E';
          ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath(); ctx.arc(0, 0, 1.3, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        } else if (a.spell === 'hook') {
          // Detailed barbed grappling harpoon head + rune-pulsing collar + glint steel flukes!
          const pulse = 0.75 + Math.sin(state.time * 14) * 0.25;
          ctx.strokeStyle = '#C4B5FD';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.ellipse(-18, 0, 4, 2.8, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = `rgba(124,58,237,${pulse})`;
          ctx.beginPath();
          ctx.roundRect(7, -4.8, 6.5, 9.6, 2);
          ctx.fill();
          const hGrad = ctx.createLinearGradient(8, -12, 27, 12);
          hGrad.addColorStop(0, '#FFFFFF');
          hGrad.addColorStop(0.5, '#EDE9FE');
          hGrad.addColorStop(1, '#7C3AED');
          ctx.fillStyle = hGrad;
          ctx.strokeStyle = '#A78BFA';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(27, 0);
          ctx.lineTo(13, -5);
          ctx.quadraticCurveTo(19, -13, 6, -12);
          ctx.lineTo(10, -8);
          ctx.lineTo(12, -2);
          ctx.lineTo(12, 2);
          ctx.lineTo(10, 8);
          ctx.lineTo(6, 12);
          ctx.quadraticCurveTo(19, 13, 13, 5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          // Sharp metallic steel broadhead
          ctx.fillStyle = '#F4ECE4';
          ctx.beginPath(); ctx.moveTo(23, 0); ctx.lineTo(10, -5.5); ctx.lineTo(13, 0); ctx.lineTo(10, 5.5); ctx.closePath(); ctx.fill();
        }
        ctx.shadowBlur = 0;

        // Skewered Apple or 2 AM Maggi riding right on the arrow shaft!
        if (a.carriedPickup === 'apple') {
          ctx.fillStyle = '#EF4444';
          ctx.beginPath(); ctx.arc(1, 0, 9.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#22C55E';
          ctx.beginPath(); ctx.ellipse(4, -9, 4.5, 2.2, -0.5, 0, Math.PI * 2); ctx.fill();
        } else if (a.carriedPickup === 'maggi') {
          ctx.fillStyle = '#FACC15';
          ctx.beginPath(); ctx.arc(0, 1, 10, 0, Math.PI); ctx.fill();
          ctx.fillStyle = '#EA580C';
          ctx.fillRect(-10, -2, 20, 4);
        }
        ctx.restore();
      });

      // Homing Orbs
      state.orbs.forEach((o) => {
        const og = ctx.createRadialGradient(o.x, o.y, 2, o.x, o.y, 20);
        og.addColorStop(0, '#FFFFFF');
        og.addColorStop(0.4, o.color);
        og.addColorStop(1, 'transparent');
        ctx.fillStyle = og;
        ctx.beginPath(); ctx.arc(o.x, o.y, 20, 0, Math.PI * 2); ctx.fill();
      });

      // Shockwaves
      state.waves.forEach((w) => {
        ctx.strokeStyle = w.color;
        ctx.globalAlpha = Math.max(0, w.life * 2.2);
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      });

      // Jagged glowing lightning bolts / electric blue Hook pull beams (zero shadowBlur!)
      state.bolts.forEach((b) => {
        const boltCol = b.color || '#FACC15';
        const isBlue = boltCol === '#38BDF8';
        ctx.save();
        ctx.lineCap = 'round';
        ctx.globalAlpha = Math.min(1, b.life * 4.2);
        const mx = (b.x1 + b.x2) / 2;
        const my = (b.y1 + b.y2) / 2;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(mx - (isBlue ? 6 : 14), my - (isBlue ? 10 : 20));
        ctx.lineTo(mx + (isBlue ? 6 : 12), my + (isBlue ? 4 : 8));
        ctx.lineTo(b.x2, b.y2);
        // Outer translucent bloom pass
        ctx.strokeStyle = isBlue ? 'rgba(56,189,248,0.34)' : 'rgba(250,204,21,0.34)';
        ctx.lineWidth = isBlue ? 12 : 10;
        ctx.stroke();
        // Mid beam
        ctx.strokeStyle = isBlue ? '#38BDF8' : '#FEF08A';
        ctx.lineWidth = isBlue ? 4.5 : 3.5;
        ctx.stroke();
        if (isBlue) {
          ctx.strokeStyle = '#E0F2FE';
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
        ctx.restore();
      });

      // Ragdolls
      state.ragdolls.forEach((r) => {
        ctx.save();
        ctx.translate(r.x, r.y);
        ctx.rotate(r.angle);
        if (r.isHead) {
          ctx.fillStyle = r.color;
          ctx.beginPath(); ctx.arc(0, 0, r.len, 0, Math.PI * 2); ctx.fill();
        } else if (r.isShield) {
          // Tumbling broken steel tower shield falling into the void!
          ctx.fillStyle = r.color;
          ctx.beginPath();
          ctx.roundRect(-6, -r.len / 2, 12, r.len, 3);
          ctx.fill();
          ctx.strokeStyle = '#94A3B8';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          ctx.strokeStyle = r.color;
          ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(-r.len / 2, 0); ctx.lineTo(r.len / 2, 0); ctx.stroke();
        }
        ctx.restore();
      });

      // Particles
      state.particles.forEach((pt) => {
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Crisp outlined floating damage & event text
      state.texts.forEach((tx) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - tx.life / tx.maxLife);
        ctx.font = tx.big ? '900 21px monospace' : 'bold 16px monospace';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(0,0,0,0.75)';
        ctx.strokeText(tx.text, tx.x, tx.y);
        ctx.fillStyle = tx.color;
        ctx.fillText(tx.text, tx.x, tx.y);
        ctx.restore();
      });

      ctx.restore();

      // Blit pre-rendered vignette in a single GPU call!
      ctx.drawImage(vigCanvas, 0, 0);
}