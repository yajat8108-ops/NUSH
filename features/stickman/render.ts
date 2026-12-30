import type { EmoteBubble } from './types';

export function drawBullseyeTarget(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number
): void {
  ctx.save();
  ctx.translate(x, y);
  [26, 18, 10].forEach((r, idx) => {
    ctx.fillStyle = idx % 2 === 0 ? '#EF4444' : '#FFF1F2';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawPlayerBuffAuras(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  hasShield: boolean,
  hasBerserk: boolean
): void {
  if (hasShield) {
    ctx.save();
    ctx.strokeStyle = 'rgba(56,189,248,0.85)';
    ctx.fillStyle = 'rgba(56,189,248,0.12)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y - 38, 42 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  if (hasBerserk) {
    ctx.save();
    ctx.strokeStyle = 'rgba(250,204,21,0.75)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y - 38, 36 + Math.sin(time * 10) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawEmoteBubbles(
  ctx: CanvasRenderingContext2D,
  emotes: EmoteBubble[],
  playerX: number,
  playerY: number,
  remoteX: number,
  remoteY: number
): void {
  emotes.forEach((em) => {
    const px = em.who === 'player' ? playerX : remoteX;
    const py = (em.who === 'player' ? playerY : remoteY) - 108 - (em.maxLife - em.life) * 26;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, em.life / 0.5));
    ctx.fillStyle = 'rgba(15,23,42,0.88)';
    ctx.beginPath();
    ctx.roundRect(px - 34, py - 18, 68, 30, 12);
    ctx.fill();
    ctx.strokeStyle = '#FB7185';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(em.text, px, py - 3);
    ctx.restore();
  });
}
