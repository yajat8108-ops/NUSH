import type { Pickup } from './types';

/**
 * Renders floating pickups (Winged Apple, 2 AM Cheese Maggi, Bomb) with bobbing wings & aura glow.
 */
export function drawPickups(ctx: CanvasRenderingContext2D, pickups: Pickup[], time: number): void {
      pickups.forEach((pk) => {
        ctx.save();
        ctx.translate(pk.x, pk.y);
        const wing = Math.sin(time * 12 + pk.phase) * 7;

        // Soft glowing aura halo behind every pickup so it pops clearly!
        const pkCol = pk.kind === 'apple' ? 'rgba(239,68,68,0.34)' : pk.kind === 'maggi' ? 'rgba(250,204,21,0.36)' : 'rgba(244,63,94,0.38)';
        const pkHalo = ctx.createRadialGradient(0, 0, 4, 0, 0, 38);
        pkHalo.addColorStop(0, pkCol);
        pkHalo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = pkHalo;
        ctx.beginPath();
        ctx.arc(0, 0, 38, 0, Math.PI * 2);
        ctx.fill();

        if (pk.kind === 'apple' || pk.kind === 'maggi') {
          // Cute white wings
          ctx.fillStyle = '#F8FAFC';
          ctx.beginPath();
          ctx.ellipse(-22, -4 + wing * 0.4, 12, 6, -0.35, 0, Math.PI * 2);
          ctx.ellipse(22, -4 + wing * 0.4, 12, 6, 0.35, 0, Math.PI * 2);
          ctx.fill();
          // Halo
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(0, -24, 11, 3.5, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        if (pk.kind === 'apple') {
          ctx.fillStyle = '#EF4444';
          ctx.beginPath();
          ctx.arc(0, 0, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#22C55E';
          ctx.beginPath();
          ctx.ellipse(4, -14, 6, 3, -0.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (pk.kind === 'maggi') {
          // Animated curling steam wisps rising from bowl
          ctx.strokeStyle = 'rgba(255,255,255,0.55)';
          ctx.lineWidth = 1.6;
          for (let s = -1; s <= 1; s++) {
            const sx = s * 7;
            const sw = Math.sin(time * 7 + s * 2) * 3;
            ctx.beginPath();
            ctx.moveTo(sx, -4);
            ctx.quadraticCurveTo(sx + sw, -12, sx - sw * 0.6, -20);
            ctx.stroke();
          }
          // Steaming golden bowl
          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.arc(0, 2, 15, 0, Math.PI);
          ctx.fill();
          ctx.fillStyle = '#EA580C';
          ctx.fillRect(-15, -2, 30, 5);
          ctx.font = 'bold 12px monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#FFF';
          ctx.fillText('2AM', 0, -9);
        } else if (pk.kind === 'shield') {
          ctx.fillStyle = 'rgba(56,189,248,0.22)';
          ctx.beginPath();
          ctx.arc(0, 0, 22, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.font = '18px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('ðŸ›¡ï¸', 0, 1);
        } else if (pk.kind === 'berserk') {
          ctx.fillStyle = 'rgba(250,204,21,0.22)';
          ctx.beginPath();
          ctx.arc(0, 0, 22, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.font = '18px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('âš¡', 0, 1);
        } else if (pk.kind === 'triple') {
          ctx.fillStyle = 'rgba(52,211,153,0.22)';
          ctx.beginPath();
          ctx.arc(0, 0, 22, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#34D399';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.font = '18px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('ðŸ¹', 0, 1);
        } else {
          // Pulsing warning ring around floating Bomb
          const pulseR = 20 + Math.sin(time * 10) * 4;
          ctx.strokeStyle = 'rgba(244,63,94,0.45)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(0, 2, pulseR, 0, Math.PI * 2);
          ctx.stroke();
          // Floating dark bomb with sparking fuse!
          ctx.fillStyle = '#18181B';
          ctx.beginPath();
          ctx.arc(0, 2, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#F43F5E';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          // Sparking fuse
          ctx.strokeStyle = '#D6B98C';
          ctx.beginPath();
          ctx.moveTo(0, -14);
          ctx.lineTo(8, -22);
          ctx.stroke();
          ctx.fillStyle = Math.sin(time * 24) > 0 ? '#FACC15' : '#F97316';
          ctx.beginPath();
          ctx.arc(9, -23, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });
}

/**
 * Renders the electric blue chained tether line (slack in flight, taut while reeling).
 */
export function drawHookChain(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  taut: boolean,
  alpha = 1
): void {
        const dist = Math.hypot(x2 - x1, y2 - y1);
        const links = Math.max(4, Math.min(24, Math.floor(dist / 22)));
        const ang = Math.atan2(y2 - y1, x2 - x1);
        ctx.save();
        ctx.globalAlpha = alpha;
        // Soft outer electric blue glow
        ctx.strokeStyle = 'rgba(56,189,248,0.32)';
        ctx.lineWidth = taut ? 8 : 6;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        if (taut) {
          ctx.lineTo(x2, y2);
        } else {
          ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + 22, x2, y2);
        }
        ctx.stroke();
        // Crisp inner cyan cable
        ctx.strokeStyle = taut ? '#7DD3FC' : 'rgba(125,211,252,0.85)';
        ctx.lineWidth = taut ? 2.8 : 2;
        ctx.stroke();
        // Metallic chain ring links along the tether
        ctx.strokeStyle = '#E0F2FE';
        ctx.lineWidth = 1.6;
        for (let l = 1; l < links; l++) {
          const t = l / links;
          const sag = taut ? 0 : Math.sin(t * Math.PI) * 12;
          const lx = x1 + (x2 - x1) * t;
          const ly = y1 + (y2 - y1) * t + sag;
          ctx.beginPath();
          ctx.ellipse(lx, ly, 4.4, 2.5, ang, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
}