import { CONFIG, type SaveData } from '@/lib/archerConfig';

export interface BackdropStar {
  x: number;
  y: number;
  r: number;
  speed: number;
  phase: number;
}

export interface DrawBackdropParams {
  ctx: CanvasRenderingContext2D;
  bgCanvas: HTMLCanvasElement;
  stars: BackdropStar[];
  save: SaveData;
  time: number;
  camX: number;
  wind: number;
}

export function drawHeart(ctx: CanvasRenderingContext2D, hx: number, hy: number, sz: number, color: string, alpha = 1): void {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.scale(sz, sz);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0.35);
  ctx.bezierCurveTo(-0.55, -0.1, -1.0, -0.75, -0.48, -1.0);
  ctx.bezierCurveTo(-0.18, -1.14, 0, -0.82, 0, -0.62);
  ctx.bezierCurveTo(0, -0.82, 0.18, -1.14, 0.48, -1.0);
  ctx.bezierCurveTo(1.0, -0.75, 0.55, -0.1, 0, 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawBackdrop({ ctx, bgCanvas, stars, save, time, camX, wind }: DrawBackdropParams): void {
      // Blit pre-rendered static sky/aurora/moon/mountains backdrop in a single GPU call!
      ctx.drawImage(bgCanvas, 0, 0);

      // Active Background Theme driven by equipped Background cosmetic (works independently of tower!)
      const eqTower = save.equipped?.tower || 'stone';
      const eqBg = save.equipped?.background || 'twilight';
      const romanticTheme = eqBg;

      const drawHeartLocal = (hx: number, hy: number, sz: number, color: string, alpha = 1) => drawHeart(ctx, hx, hy, sz, color, alpha);

      if (romanticTheme === 'sakura_sunset') {
        // Warm Sakura Sunset gradient wash
        const sg = ctx.createLinearGradient(0, 0, 0, CONFIG.worldH);
        sg.addColorStop(0, 'rgba(76, 29, 77, 0.58)');
        sg.addColorStop(0.45, 'rgba(219, 39, 119, 0.32)');
        sg.addColorStop(0.78, 'rgba(251, 146, 60, 0.30)');
        sg.addColorStop(1, 'rgba(253, 186, 116, 0.38)');
        ctx.fillStyle = sg;
        ctx.fillRect(0, 0, CONFIG.worldW, CONFIG.worldH);

        // Glowing blush full moon
        const mg = ctx.createRadialGradient(845, 118, 12, 845, 118, 150);
        mg.addColorStop(0, 'rgba(255, 241, 242, 0.85)');
        mg.addColorStop(0.35, 'rgba(251, 113, 133, 0.35)');
        mg.addColorStop(1, 'rgba(251, 113, 133, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath(); ctx.arc(845, 118, 150, 0, Math.PI * 2); ctx.fill();

        // Falling cherry-blossom petals
        for (let p = 0; p < 24; p++) {
          const px = (((p * 83 + time * (22 + (p % 4) * 7 + wind * 0.45)) % CONFIG.worldW) + CONFIG.worldW) % CONFIG.worldW;
          const py = ((p * 49 + time * (28 + (p % 3) * 10)) % CONFIG.worldH);
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(time * 1.6 + p);
          ctx.fillStyle = p % 2 === 0 ? '#FBCFE8' : '#FDA4AF';
          ctx.globalAlpha = 0.72;
          ctx.beginPath();
          ctx.ellipse(0, 0, 5.5, 2.8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      } else if (romanticTheme === 'rose_candle') {
        // Deep velvet burgundy + golden candlelight horizon
        const rg = ctx.createLinearGradient(0, 0, 0, CONFIG.worldH);
        rg.addColorStop(0, 'rgba(42, 6, 19, 0.55)');
        rg.addColorStop(0.55, 'rgba(136, 19, 55, 0.35)');
        rg.addColorStop(0.85, 'rgba(225, 29, 72, 0.25)');
        rg.addColorStop(1, 'rgba(251, 191, 36, 0.28)');
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, CONFIG.worldW, CONFIG.worldH);

        // Warm bokeh fairy-light orbs
        for (let b = 0; b < 14; b++) {
          const bx = ((b * 97 + Math.sin(time * 0.4 + b) * 26) % CONFIG.worldW);
          const by = 320 + ((b * 43) % 230) + Math.cos(time * 0.7 + b) * 12;
          const br = 12 + (b % 3) * 9;
          const bg = ctx.createRadialGradient(bx, by, 1, bx, by, br);
          bg.addColorStop(0, 'rgba(254, 240, 138, 0.28)');
          bg.addColorStop(1, 'rgba(249, 115, 22, 0)');
          ctx.fillStyle = bg;
          ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
        }

        // Gently rising glowing hearts
        for (let h = 0; h < 12; h++) {
          const hx = ((h * 113 + Math.sin(time * 0.9 + h * 1.4) * 22) % CONFIG.worldW);
          const hy = CONFIG.worldH - ((time * (18 + (h % 4) * 5) + h * 65) % (CONFIG.worldH + 40));
          drawHeartLocal(hx, hy, 7 + (h % 3) * 3, h % 2 === 0 ? '#FB7185' : '#FDE047', 0.45 + 0.2 * Math.sin(time * 2 + h));
        }
      } else if (romanticTheme === 'starlight_love') {
        // Dreamy indigo-rose aurora wash
        const lg = ctx.createLinearGradient(0, 0, 0, CONFIG.worldH);
        lg.addColorStop(0, 'rgba(15, 23, 42, 0.45)');
        lg.addColorStop(0.5, 'rgba(88, 28, 135, 0.30)');
        lg.addColorStop(1, 'rgba(219, 39, 119, 0.24)');
        ctx.fillStyle = lg;
        ctx.fillRect(0, 0, CONFIG.worldW, CONFIG.worldH);

        // Giant glowing crescent moon
        ctx.save();
        const cmx = 845;
        const cmy = 118;
        ctx.fillStyle = '#FEF9C3';
        ctx.beginPath(); ctx.arc(cmx, cmy, 46, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1E1535';
        ctx.beginPath(); ctx.arc(cmx + 18, cmy - 10, 42, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // Floating golden sky lanterns rising gently
        for (let l = 0; l < 10; l++) {
          const lx = ((l * 124 + Math.sin(time * 0.6 + l) * 18) % CONFIG.worldW);
          const ly = CONFIG.worldH - ((time * (14 + (l % 3) * 4) + l * 78) % (CONFIG.worldH + 60));
          const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 22);
          glow.addColorStop(0, 'rgba(254, 240, 138, 0.75)');
          glow.addColorStop(0.45, 'rgba(249, 115, 22, 0.30)');
          glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath(); ctx.arc(lx, ly, 22, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#FDE68A';
          ctx.beginPath(); ctx.roundRect(lx - 5, ly - 7, 10, 13, 2); ctx.fill();
        }
        // Subtle floating pastel hearts
        for (let h = 0; h < 7; h++) {
          const hx = ((h * 168 + 60 + Math.sin(time * 0.8 + h) * 20) % CONFIG.worldW);
          const hy = CONFIG.worldH - ((time * 16 + h * 95) % (CONFIG.worldH + 40));
          drawHeartLocal(hx, hy, 7, '#F472B6', 0.42);
        }
      } else if (romanticTheme === 'paris_night') {
        // Luxury Parisian Night: deep indigo to warm champagne-gold horizon
        const pg = ctx.createLinearGradient(0, 0, 0, CONFIG.worldH);
        pg.addColorStop(0, 'rgba(15, 23, 42, 0.72)');
        pg.addColorStop(0.55, 'rgba(76, 29, 77, 0.45)');
        pg.addColorStop(0.86, 'rgba(217, 119, 6, 0.36)');
        pg.addColorStop(1, 'rgba(253, 224, 71, 0.42)');
        ctx.fillStyle = pg;
        ctx.fillRect(0, 0, CONFIG.worldW, CONFIG.worldH);

        // Soft glowing Eiffel Tower silhouette centered in the distance
        const ex = CONFIG.worldW * 0.5;
        const ey = CONFIG.worldH - 20;
        ctx.save();
        ctx.fillStyle = 'rgba(20, 12, 26, 0.78)';
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(ex - 72, ey);
        ctx.quadraticCurveTo(ex - 26, ey - 160, ex - 6, ey - 335);
        ctx.lineTo(ex + 6, ey - 335);
        ctx.quadraticCurveTo(ex + 26, ey - 160, ex + 72, ey);
        ctx.lineTo(ex + 32, ey);
        ctx.quadraticCurveTo(ex, ey - 72, ex - 32, ey);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Viewing deck beams
        ctx.fillStyle = 'rgba(254, 240, 138, 0.55)';
        ctx.fillRect(ex - 38, ey - 110, 76, 5);
        ctx.fillRect(ex - 22, ey - 205, 44, 4);
        // Shimmering spire beacon
        const beacon = ctx.createRadialGradient(ex, ey - 340, 2, ex, ey - 340, 56);
        beacon.addColorStop(0, 'rgba(254, 249, 195, 0.9)');
        beacon.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = beacon;
        ctx.beginPath(); ctx.arc(ex, ey - 340, 56, 0, Math.PI * 2); ctx.fill();
        // Twinkling Eiffel fairy sparkles
        for (let sp = 0; sp < 14; sp++) {
          const sx = ex + Math.sin(sp * 4.1) * (12 + (sp % 4) * 10);
          const sy = ey - 45 - sp * 19;
          const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 4.5 + sp * 1.9));
          ctx.fillStyle = `rgba(254, 240, 138, ${tw})`;
          ctx.beginPath(); ctx.arc(sx, sy, 2.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();

        // Warm drifting rose-gold hearts
        for (let h = 0; h < 10; h++) {
          const hx = ((h * 118 + Math.sin(time * 0.7 + h) * 18) % CONFIG.worldW);
          const hy = CONFIG.worldH - ((time * (14 + (h % 3) * 5) + h * 72) % (CONFIG.worldH + 40));
          drawHeartLocal(hx, hy, 6.5 + (h % 2) * 2.5, h % 2 === 0 ? '#FDA4AF' : '#FEF08A', 0.5);
        }
      } else if (romanticTheme === 'aurora_eternity') {
        // Luxury Aurora Eternity: deep emerald, rose-magenta & champagne sky
        const ag = ctx.createLinearGradient(0, 0, 0, CONFIG.worldH);
        ag.addColorStop(0, 'rgba(6, 78, 59, 0.55)');
        ag.addColorStop(0.45, 'rgba(131, 24, 67, 0.42)');
        ag.addColorStop(0.82, 'rgba(15, 23, 42, 0.55)');
        ag.addColorStop(1, 'rgba(236, 72, 153, 0.25)');
        ctx.fillStyle = ag;
        ctx.fillRect(0, 0, CONFIG.worldW, CONFIG.worldH);

        // Sweeping emerald + pink + gold aurora curtains
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let c = 0; c < 3; c++) {
          ctx.beginPath();
          const by = 88 + c * 52;
          ctx.moveTo(0, by);
          for (let x = 0; x <= CONFIG.worldW; x += 64) {
            ctx.lineTo(x, by + Math.sin(x * 0.0055 + time * (0.45 + c * 0.12) + c * 2) * 34);
          }
          ctx.strokeStyle =
            c === 0
              ? 'rgba(52, 211, 153, 0.22)'
              : c === 1
              ? 'rgba(244, 114, 182, 0.22)'
              : 'rgba(253, 224, 71, 0.16)';
          ctx.lineWidth = 42;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
        ctx.restore();

        // Twin glowing eternal stars
        [
          { x: 760, y: 112, c: '#FDE68A' },
          { x: 805, y: 142, c: '#FBCFE8' },
        ].forEach((st, idx) => {
          const r = 34 + Math.sin(time * 2.5 + idx) * 6;
          const sg = ctx.createRadialGradient(st.x, st.y, 2, st.x, st.y, r);
          sg.addColorStop(0, '#FFFFFF');
          sg.addColorStop(0.3, st.c);
          sg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = sg;
          ctx.beginPath(); ctx.arc(st.x, st.y, r, 0, Math.PI * 2); ctx.fill();
        });

        // Rising golden stardust & pink hearts
        for (let h = 0; h < 12; h++) {
          const hx = ((h * 96 + Math.sin(time * 0.9 + h) * 20) % CONFIG.worldW);
          const hy = CONFIG.worldH - ((time * (18 + (h % 4) * 5) + h * 60) % (CONFIG.worldH + 40));
          if (h % 2 === 0) drawHeartLocal(hx, hy, 7.5, '#F472B6', 0.55);
          else {
            ctx.fillStyle = '#6EE7B7';
            ctx.globalAlpha = 0.65;
            ctx.beginPath(); ctx.arc(hx, hy, 3, 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha = 1;
          }
        }
      }

      // Animated sweeping aurora ribbons across the upper sky
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const aurShift = time * 0.28;
      for (let r = 0; r < 2; r++) {
        ctx.beginPath();
        const baseY = r === 0 ? 118 : 162;
        ctx.moveTo(0, baseY);
        for (let x = 0; x <= CONFIG.worldW; x += 80) {
          const y = baseY + Math.sin(x * 0.0052 + aurShift + r * 2.1) * 26 + Math.cos(x * 0.009 - aurShift * 0.7) * 12;
          ctx.lineTo(x, y);
        }
        ctx.strokeStyle = r === 0 ? 'rgba(125,211,252,0.09)' : 'rgba(244,114,182,0.075)';
        ctx.lineWidth = r === 0 ? 44 : 36;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      ctx.restore();

      // Subtle drifting parallax cloud bands
      ctx.fillStyle = 'rgba(255,244,230,0.045)';
      for (let c = 0; c < 4; c++) {
        const cw = 210 + (c % 2) * 85;
        const speed = 6 + c * 2.5 + wind * 0.14;
        const cx = (((c * 310 + time * speed) % (CONFIG.worldW + cw * 2)) + (CONFIG.worldW + cw * 2)) % (CONFIG.worldW + cw * 2) - cw;
        const cy = 96 + (c % 3) * 58;
        ctx.beginPath();
        ctx.ellipse(cx, cy, cw * 0.5, 18 + (c % 2) * 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Occasional shooting star streaking smoothly across the night sky
      const shootCycle = time % 9.5;
      if (shootCycle < 0.75) {
        const p = shootCycle / 0.75;
        const sx = 240 + p * 680;
        const sy = 42 + p * 128;
        const grad = ctx.createLinearGradient(sx, sy, sx - 90, sy - 18);
        grad.addColorStop(0, `rgba(255,248,220,${(1 - p) * 0.85})`);
        grad.addColorStop(1, 'rgba(255,248,220,0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - 90, sy - 18);
        ctx.stroke();
      }

      // Twinkling stars (using precomputed coordinates, fillRect is faster than arc)
      ctx.fillStyle = '#FFF7E8';
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        ctx.globalAlpha = 0.22 + 0.62 * Math.abs(Math.sin(time * s.speed + s.phase));
        ctx.fillRect(s.x, s.y, s.r, s.r);
      }
      ctx.globalAlpha = 1;

      // Drifting cyan & warm gold atmospheric dust motes (lightweight rects)
      for (let d = 0; d < 24; d++) {
        const dx = (((d * 97 + time * (12 + (d % 4) * 4 + wind * 0.35)) % CONFIG.worldW) + CONFIG.worldW) % CONFIG.worldW;
        const dy = ((d * 61 - time * (8 + (d % 3) * 3)) % CONFIG.worldH + CONFIG.worldH) % CONFIG.worldH;
        ctx.fillStyle = d % 2 === 0 ? '#7DD3FC' : '#FDE68A';
        ctx.globalAlpha = 0.18 + 0.2 * Math.sin(time * 2 + d);
        const sz = d % 3 === 0 ? 3 : 2;
        ctx.fillRect(dx, dy, sz, sz);
      }
      ctx.globalAlpha = 1;

      // Subtle wind streaks reflecting live wind force!
      if (Math.abs(wind) > 8) {
        ctx.strokeStyle = 'rgba(224,242,254,0.16)';
        ctx.lineWidth = 1.4;
        const wDir = Math.sign(wind);
        const streakLen = 18 + Math.min(44, Math.abs(wind) * 0.4);
        ctx.beginPath();
        for (let ws = 0; ws < 8; ws++) {
          const wx = (((ws * 173 + time * wind * 2.4) % CONFIG.worldW) + CONFIG.worldW) % CONFIG.worldW;
          const wy = 90 + ws * 58;
          ctx.moveTo(wx, wy);
          ctx.lineTo(wx + wDir * streakLen, wy);
        }
        ctx.stroke();
      }

      // Soft warm/purple bottom abyss glow so towers pop with depth
      const abyssGlow = ctx.createLinearGradient(0, CONFIG.worldH - 110, 0, CONFIG.worldH);
      abyssGlow.addColorStop(0, 'rgba(139,92,246,0)');
      abyssGlow.addColorStop(1, 'rgba(15,10,28,0.52)');
      ctx.fillStyle = abyssGlow;
      ctx.fillRect(0, CONFIG.worldH - 110, CONFIG.worldW, 110);

      ctx.save();
      ctx.translate(-camX, 0);

}