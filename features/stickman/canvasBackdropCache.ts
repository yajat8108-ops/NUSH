import { CONFIG } from '@/lib/archerConfig';
import type { BackdropStar } from './renderBackdrop';

/**
 * Pre-renders the static sky/moon/mountain backdrop, vignette overlay, and twinkling starfield once.
 */
export function createCanvasBackdropCache(): {
  bgCanvas: HTMLCanvasElement;
  vigCanvas: HTMLCanvasElement;
  stars: BackdropStar[];
} {
    const bgCanvas = document.createElement('canvas');
    bgCanvas.width = CONFIG.worldW;
    bgCanvas.height = CONFIG.worldH;
    const bctx = bgCanvas.getContext('2d');
    if (bctx) {
      const sky = bctx.createLinearGradient(0, 0, 0, CONFIG.worldH);
      sky.addColorStop(0, '#0B0816');
      sky.addColorStop(0.32, '#1D142C');
      sky.addColorStop(0.62, '#4A253B');
      sky.addColorStop(0.86, '#8E4952');
      sky.addColorStop(1, '#C47B63');
      bctx.fillStyle = sky;
      bctx.fillRect(0, 0, CONFIG.worldW, CONFIG.worldH);

      bctx.save();
      bctx.globalCompositeOperation = 'screen';
      const aur1 = bctx.createRadialGradient(340, 145, 20, 340, 155, 290);
      aur1.addColorStop(0, 'rgba(199,125,145,0.22)');
      aur1.addColorStop(0.55, 'rgba(124,58,237,0.10)');
      aur1.addColorStop(1, 'rgba(0,0,0,0)');
      bctx.fillStyle = aur1;
      bctx.fillRect(0, 0, CONFIG.worldW, 390);
      const aur2 = bctx.createRadialGradient(780, 175, 20, 780, 175, 270);
      aur2.addColorStop(0, 'rgba(214,185,140,0.18)');
      aur2.addColorStop(0.6, 'rgba(56,189,248,0.08)');
      aur2.addColorStop(1, 'rgba(0,0,0,0)');
      bctx.fillStyle = aur2;
      bctx.fillRect(0, 0, CONFIG.worldW, 390);
      bctx.restore();

      const moonHalo = bctx.createRadialGradient(845, 118, 20, 845, 118, 170);
      moonHalo.addColorStop(0, 'rgba(255,244,218,0.44)');
      moonHalo.addColorStop(0.35, 'rgba(214,185,140,0.18)');
      moonHalo.addColorStop(1, 'rgba(214,185,140,0)');
      bctx.fillStyle = moonHalo;
      bctx.beginPath();
      bctx.arc(845, 118, 170, 0, Math.PI * 2);
      bctx.fill();
      bctx.fillStyle = '#FFF3D6';
      bctx.beginPath();
      bctx.arc(845, 118, 34, 0, Math.PI * 2);
      bctx.fill();

      // Far parallax mountain ridge + warm moonlit rim
      bctx.fillStyle = '#25172B';
      bctx.beginPath();
      bctx.moveTo(0, CONFIG.worldH);
      for (let x = 0; x <= CONFIG.worldW + 140; x += 120) {
        bctx.lineTo(x, 285 + Math.sin(x * 0.0075) * 58);
      }
      bctx.lineTo(CONFIG.worldW + 140, CONFIG.worldH);
      bctx.closePath();
      bctx.fill();
      bctx.strokeStyle = 'rgba(255,243,214,0.14)';
      bctx.lineWidth = 2;
      bctx.beginPath();
      for (let x = 0; x <= CONFIG.worldW + 140; x += 120) {
        const my = 285 + Math.sin(x * 0.0075) * 58;
        if (x === 0) bctx.moveTo(x, my);
        else bctx.lineTo(x, my);
      }
      bctx.stroke();

      const valleyMist = bctx.createLinearGradient(0, 290, 0, 440);
      valleyMist.addColorStop(0, 'rgba(56,189,248,0)');
      valleyMist.addColorStop(0.5, 'rgba(214,185,140,0.09)');
      valleyMist.addColorStop(1, 'rgba(56,189,248,0)');
      bctx.fillStyle = valleyMist;
      bctx.fillRect(0, 290, CONFIG.worldW, 150);

      // Mid mountain ridge + cyan moonlit rim
      bctx.fillStyle = '#19101E';
      bctx.beginPath();
      bctx.moveTo(0, CONFIG.worldH);
      for (let x = 0; x <= CONFIG.worldW + 140; x += 95) {
        bctx.lineTo(x, 392 + Math.cos(x * 0.011) * 48);
      }
      bctx.lineTo(CONFIG.worldW + 140, CONFIG.worldH);
      bctx.closePath();
      bctx.fill();
      bctx.strokeStyle = 'rgba(125,211,252,0.14)';
      bctx.lineWidth = 1.6;
      bctx.beginPath();
      for (let x = 0; x <= CONFIG.worldW + 140; x += 95) {
        const my = 392 + Math.cos(x * 0.011) * 48;
        if (x === 0) bctx.moveTo(x, my);
        else bctx.lineTo(x, my);
      }
      bctx.stroke();
    }

    const vigCanvas = document.createElement('canvas');
    vigCanvas.width = CONFIG.worldW;
    vigCanvas.height = CONFIG.worldH;
    const vctx = vigCanvas.getContext('2d');
    if (vctx) {
      const vig = vctx.createRadialGradient(
        CONFIG.worldW / 2,
        CONFIG.worldH / 2,
        CONFIG.worldW * 0.34,
        CONFIG.worldW / 2,
        CONFIG.worldH / 2,
        CONFIG.worldW * 0.68
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(8,5,14,0.44)');
      vctx.fillStyle = vig;
      vctx.fillRect(0, 0, CONFIG.worldW, CONFIG.worldH);
    }

    // Precomputed static star coordinates (zero Math.sin hashing per frame!)
    const stars = Array.from({ length: 68 }, (_, i) => {
      const hx = Math.sin(i * 127.1 + 311.7) * 43758.5453;
      const hy = Math.sin(i * 269.5 + 183.3) * 43758.5453;
      return {
        x: (hx - Math.floor(hx)) * CONFIG.worldW,
        y: (hy - Math.floor(hy)) * 270,
        r: i % 7 === 0 ? 2.1 : i % 3 === 0 ? 1.4 : 1.0,
        speed: 0.9 + (i % 5) * 0.25,
        phase: i * 1.9,
      };
    });

  return { bgCanvas, vigCanvas, stars };
}