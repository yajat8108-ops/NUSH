import type { RagdollRig, StuckArrow } from './types';
import { BOW_SKINS, CONFIG, getCosmetic, type SaveData, type SpellId } from '@/lib/archerConfig';

export interface MageFigureParams {
  ctx: CanvasRenderingContext2D;
  time: number;
  walkPhase: number;
  save: SaveData;
  x: number;
  y: number;
  angle: number;
  hatColor: string;
  capeColor: string;
  hp: number;
  maxHp: number;
  scale: number;
  flash: boolean;
  isShield: boolean;
  isBat: boolean;
  burning: boolean;
  slowed: boolean;
  fallRot: number;
  stuck: StuckArrow[];
  isPlayer?: boolean;
  vxTilt?: number;
  armorHp?: number;
  maxArmorHp?: number;
  shieldHp?: number;
  maxShieldHp?: number;
  rig?: RagdollRig;
  isDrawing?: boolean;
  drawPullRatio?: number;
  nockedSpell?: SpellId;
  helmetId?: string;
  outfitId?: string;
}

/**
 * Renders any stickman archer/mage/boss/bat with spring-ragdoll tilt, equipped cosmetics,
 * animated limbs, bow pull, elemental aura, and health/armor/shield bars.
 */
export function drawMageFigure(p: MageFigureParams): void {
  const {
    ctx,
    time,
    walkPhase,
    save,
    x,
    y,
    angle,
    hatColor,
    capeColor,
    hp,
    maxHp,
    scale,
    flash,
    isShield,
    isBat,
    burning,
    slowed,
    fallRot,
    stuck,
    isPlayer = false,
    vxTilt = 0,
    armorHp = 0,
    maxArmorHp = 0,
    shieldHp = 0,
    maxShieldHp = 0,
    rig,
    isDrawing = false,
    drawPullRatio = 0,
    nockedSpell = 'none',
    helmetId,
    outfitId,
  } = p;
          // Spring-based ragdoll body whip recoil on hit!
          const hitRecoil = flash ? Math.sin(time * 42) * 0.22 : 0;
          const torsoSpring = rig ? rig.torsoA : Math.max(-0.34, Math.min(0.34, vxTilt * 0.0012));
          const tiltAngle = fallRot !== 0 ? fallRot : torsoSpring + hitRecoil;

          ctx.save();
          ctx.translate(x, y);
          if (tiltAngle !== 0) ctx.rotate(tiltAngle);
          ctx.scale(scale, scale);

        if (isBat) {
          const wing = Math.sin(time * 16) * 14;
          // Soft shadow aura
          ctx.fillStyle = slowed ? 'rgba(56,189,248,0.22)' : 'rgba(15,10,24,0.3)';
          ctx.beginPath();
          ctx.ellipse(0, -28, 22, 12, 0, 0, Math.PI * 2);
          ctx.fill();
          // Articulated flapping wings
          ctx.fillStyle = slowed ? '#38BDF8' : '#181022';
          ctx.strokeStyle = slowed ? '#E0F2FE' : '#4C1D95';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(-6, -28);
          ctx.quadraticCurveTo(-26, -48 + wing, -38, -20 + wing);
          ctx.quadraticCurveTo(-22, -22 + wing * 0.5, -8, -18);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(6, -28);
          ctx.quadraticCurveTo(26, -48 + wing, 38, -20 + wing);
          ctx.quadraticCurveTo(22, -22 + wing * 0.5, 8, -18);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          // Bat body + ears
          ctx.fillStyle = slowed ? '#0284C7' : '#09070B';
          ctx.beginPath();
          ctx.ellipse(0, -28, 12, 9.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(-8, -35); ctx.lineTo(-4, -44); ctx.lineTo(-1, -35);
          ctx.moveTo(1, -35); ctx.lineTo(4, -44); ctx.lineTo(8, -35);
          ctx.fill();
          // Glowing eyes
          ctx.fillStyle = '#FB7185';
          ctx.beginPath();
          ctx.arc(-4.5, -30, 2, 0, Math.PI * 2);
          ctx.arc(4.5, -30, 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Ground contact shadow ellipse
          if (fallRot === 0) {
            ctx.fillStyle = 'rgba(0,0,0,0.34)';
            ctx.beginPath();
            ctx.ellipse(0, 1, 18, 4.5, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          // Flowing multi-point cape with wind wave
          const wave1 = Math.sin(time * 5.2 + x * 0.02) * 4;
          const wave2 = Math.cos(time * 4.4 + x * 0.03) * 5;
          const capeDir = isPlayer ? -1 : 1;
          ctx.fillStyle = capeColor;
          ctx.beginPath();
          ctx.moveTo(capeDir * 4, -50);
          ctx.quadraticCurveTo(capeDir * 24, -30 + wave1, capeDir * 28, -5 + wave2);
          ctx.lineTo(capeDir * 10, -10 + wave1 * 0.6);
          ctx.lineTo(capeDir * 3, -24);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.14)';
          ctx.lineWidth = 1;
          ctx.stroke();

          // Layered burning flame aura + dancing flame tongues
          if (burning) {
            const fg = ctx.createRadialGradient(0, -34, 4, 0, -34, 44);
            fg.addColorStop(0, 'rgba(254,240,138,0.68)');
            fg.addColorStop(0.45, 'rgba(249,115,22,0.42)');
            fg.addColorStop(1, 'transparent');
            ctx.fillStyle = fg;
            ctx.beginPath();
            ctx.arc(0, -34, 44, 0, Math.PI * 2);
            ctx.fill();
            // Animated flickering flame tongues around body
            for (let f = 0; f < 4; f++) {
              const fx = -14 + f * 9.5 + Math.sin(time * 18 + f * 2) * 3;
              const fh = 18 + Math.cos(time * 22 + f * 1.7) * 7;
              ctx.fillStyle = f % 2 === 0 ? 'rgba(249,115,22,0.65)' : 'rgba(250,204,21,0.55)';
              ctx.beginPath();
              ctx.moveTo(fx - 5, -16);
              ctx.quadraticCurveTo(fx, -16 - fh, fx + 5, -16);
              ctx.closePath();
              ctx.fill();
            }
          }

          // Orbiting frost crystalline shimmer aura when chilled
          if (slowed) {
            const cg = ctx.createRadialGradient(0, -34, 6, 0, -34, 38);
            cg.addColorStop(0, 'rgba(224,242,254,0.34)');
            cg.addColorStop(0.6, 'rgba(56,189,248,0.20)');
            cg.addColorStop(1, 'transparent');
            ctx.fillStyle = cg;
            ctx.beginPath();
            ctx.arc(0, -34, 38, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#E0F2FE';
            for (let ic = 0; ic < 3; ic++) {
              const ia = time * 2.4 + (ic * Math.PI * 2) / 3;
              const ix = Math.cos(ia) * 24;
              const iy = -34 + Math.sin(ia) * 14;
              ctx.save();
              ctx.translate(ix, iy);
              ctx.rotate(Math.PI / 4);
              ctx.fillRect(-3, -3, 6, 6);
              ctx.restore();
            }
          }

          // Articulated legs (thigh + knee + calf + boot stance with walk stride + ragdoll spring swing!)
          const stride = isPlayer ? Math.sin(walkPhase) * Math.min(1, Math.abs(vxTilt) / 140) * 7 : 0;
          const fSwing = rig ? rig.frontLegA * 18 : 0;
          const bSwing = rig ? rig.backLegA * 18 : 0;
          const limbColor = flash ? '#FFFFFF' : slowed ? '#38BDF8' : isPlayer ? '#E4E4E7' : '#F4F4F5';
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.strokeStyle = limbColor;
          ctx.lineWidth = 6.2;
          // Back leg
          ctx.beginPath();
          ctx.moveTo(-2, -25);
          ctx.lineTo(-10 - stride * 0.5 + bSwing * 0.5, -13);
          ctx.lineTo(-13 - stride + bSwing, -2);
          ctx.stroke();
          // Front leg
          ctx.beginPath();
          ctx.moveTo(2, -25);
          ctx.lineTo(10 + stride * 0.5 + fSwing * 0.5, -12);
          ctx.lineTo(13 + stride + fSwing, -2);
          ctx.stroke();
          // Boots
          ctx.fillStyle = '#18181B';
          ctx.beginPath();
          ctx.roundRect(-17 - stride + bSwing, -4, 9, 5, 2);
          ctx.roundRect(9 + stride + fSwing, -4, 9, 5, 2);
          ctx.fill();

          // Tapered shaded torso with subtle belt
          const torsoGrad = ctx.createLinearGradient(-9, -50, 9, -24);
          if (flash) {
            torsoGrad.addColorStop(0, '#FFFFFF');
            torsoGrad.addColorStop(1, '#FFFFFF');
          } else if (isPlayer) {
            torsoGrad.addColorStop(0, '#D4D4D8');
            torsoGrad.addColorStop(1, '#71717A');
          } else {
            torsoGrad.addColorStop(0, '#FAFAFA');
            torsoGrad.addColorStop(1, '#CBD5E1');
          }
          ctx.fillStyle = torsoGrad;
          ctx.beginPath();
          ctx.moveTo(-9, -50);
          ctx.lineTo(9, -50);
          ctx.lineTo(6.5, -24);
          ctx.lineTo(-6.5, -24);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(0,0,0,0.35)';
          ctx.lineWidth = 1.4;
          ctx.stroke();

          // Leather belt & gold buckle
          ctx.fillStyle = '#27272A';
          ctx.fillRect(-7, -28, 14, 4);
          ctx.fillStyle = '#D6B98C';
          ctx.fillRect(-2.5, -28, 5, 4);

          // Shaded Head / Armored Knight Helmet
          const headGrad = ctx.createRadialGradient(-3, -65, 2, 0, -61, 12);
          if (flash) {
            headGrad.addColorStop(0, '#FFFFFF');
            headGrad.addColorStop(1, '#FFFFFF');
          } else if (isPlayer) {
            headGrad.addColorStop(0, '#A1A1AA');
            headGrad.addColorStop(1, '#3F3F46');
          } else {
            headGrad.addColorStop(0, '#FFFFFF');
            headGrad.addColorStop(1, '#CBD5E1');
          }
          ctx.fillStyle = headGrad;
          ctx.beginPath();
          ctx.arc(0, -61, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(0,0,0,0.3)';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          if (isPlayer) {
            const isLocal = maxArmorHp !== -1 && !helmetId && !outfitId;
            const outfitCos = getCosmetic('outfit', outfitId || (isLocal ? save.equipped?.outfit : 'steel'));
            const helmCos = getCosmetic('helmet', helmetId || (isLocal ? save.equipped?.helmet : 'plume'));
            const outfitPrimary = outfitCos?.color || '#52525B';
            const outfitSecondary = outfitCos?.secondary || '#71717A';
            const outfitTrim = outfitCos?.trim || '#D6B98C';
            const armorLv = Math.min(5, isLocal ? save.levels.armor : armorHp);

            // Always show equipped decorative outfit/clothes tint on the torso!
            if (outfitCos && outfitCos.id !== 'steel') {
              ctx.fillStyle = outfitPrimary;
              ctx.beginPath();
              ctx.roundRect(-8.5, -50, 17, 23, 3.5);
              ctx.fill();
              ctx.strokeStyle = outfitTrim;
              ctx.lineWidth = 1.2;
              ctx.stroke();
            }

            // Always show equipped decorative helmet (Crown, Ronin Horns, Archmage Hat) or Classic Plume!
            if (helmCos?.id === 'crown') {
              ctx.fillStyle = helmCos.color;
              ctx.beginPath();
              ctx.moveTo(-9, -66);
              ctx.lineTo(-9, -76);
              ctx.lineTo(-4, -71);
              ctx.lineTo(0, -79);
              ctx.lineTo(4, -71);
              ctx.lineTo(9, -76);
              ctx.lineTo(9, -66);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = helmCos.secondary;
              ctx.beginPath();
              ctx.arc(0, -70, 2, 0, Math.PI * 2);
              ctx.fill();
            } else if (isLocal && helmCos?.id === 'samurai') {
              ctx.fillStyle = helmCos.color;
              ctx.beginPath();
              ctx.roundRect(-10, -71, 20, 9, 3);
              ctx.fill();
              ctx.strokeStyle = helmCos.secondary;
              ctx.lineWidth = 2.4;
              ctx.beginPath();
              ctx.moveTo(0, -71); ctx.lineTo(-10, -83);
              ctx.moveTo(0, -71); ctx.lineTo(10, -83);
              ctx.stroke();
            } else if (isLocal && helmCos?.id === 'wizard') {
              ctx.fillStyle = helmCos.color;
              ctx.beginPath();
              ctx.moveTo(-15, -66);
              ctx.lineTo(15, -66);
              ctx.lineTo(2, -91);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = helmCos.secondary;
              ctx.fillRect(-15, -68, 30, 3);
            } else if (isLocal && helmCos?.id === 'heart_crown') {
              ctx.fillStyle = helmCos.color;
              ctx.beginPath();
              ctx.moveTo(-10, -66);
              ctx.lineTo(-9, -76);
              ctx.lineTo(-4, -71);
              ctx.lineTo(0, -79);
              ctx.lineTo(4, -71);
              ctx.lineTo(9, -76);
              ctx.lineTo(10, -66);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = helmCos.secondary;
              ctx.beginPath();
              ctx.arc(-2.6, -71.5, 2.6, 0, Math.PI * 2);
              ctx.arc(2.6, -71.5, 2.6, 0, Math.PI * 2);
              ctx.moveTo(-5, -70.5);
              ctx.lineTo(0, -66);
              ctx.lineTo(5, -70.5);
              ctx.fill();
            } else if (isLocal && helmCos?.id === 'cupid_halo') {
              ctx.strokeStyle = helmCos.color;
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.ellipse(0, -82, 13, 4.2, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.fillStyle = helmCos.secondary;
              ctx.beginPath();
              ctx.arc(0, -82, 2.6, 0, Math.PI * 2);
              ctx.fill();
            } else if (isLocal && helmCos?.id === 'rose_beret') {
              ctx.fillStyle = helmCos.color;
              ctx.beginPath();
              ctx.ellipse(-1, -70, 12.5, 5.8, -0.15, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = helmCos.secondary;
              ctx.lineWidth = 1.6;
              ctx.stroke();
              ctx.fillStyle = helmCos.secondary;
              ctx.beginPath();
              ctx.arc(8, -73, 3.6, 0, Math.PI * 2);
              ctx.fill();
            }

            // Ragdoll Archers progressive piece-by-piece armor (exact wiki order!)
            // Lv 0: Bare | Lv 1: Helmet | Lv 2: +Right Shoulder | Lv 3: +Left Shoulder | Lv 4: +Leggings | Lv 5: +Chestplate
            if (armorLv >= 1) {
              ctx.fillStyle = '#18181B';
              ctx.beginPath();
              ctx.roundRect(1, -64.5, 10, 5.5, 2);
              ctx.fill();
              ctx.fillStyle = helmCos?.secondary || '#EF4444';
              ctx.fillRect(4.5, -62.8, 3.2, 2.2);
              if (!isLocal || !helmCos || helmCos.id === 'plume') {
                // Helmet plume crest
                ctx.fillStyle = hatColor;
                ctx.beginPath();
                ctx.moveTo(-2, -72);
                ctx.quadraticCurveTo(-8, -80, -14, -74);
                ctx.quadraticCurveTo(-6, -72, 2, -72);
                ctx.fill();
              }
            }
            if (armorLv >= 2) {
              ctx.fillStyle = outfitSecondary;
              ctx.beginPath(); ctx.arc(8.5, -47, 5.8, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = outfitTrim; ctx.lineWidth = 1; ctx.stroke();
            }
            if (armorLv >= 3) {
              ctx.fillStyle = outfitSecondary;
              ctx.beginPath(); ctx.arc(-8.5, -47, 5.8, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = outfitTrim; ctx.lineWidth = 1; ctx.stroke();
            }
            if (armorLv >= 4) {
              ctx.strokeStyle = outfitSecondary;
              ctx.lineWidth = 8.2;
              ctx.beginPath();
              ctx.moveTo(-4, -14); ctx.lineTo(-12, -2);
              ctx.moveTo(4, -14); ctx.lineTo(12, -2);
              ctx.stroke();
            }
            if (armorLv >= 5) {
              ctx.fillStyle = outfitPrimary;
              ctx.beginPath(); ctx.roundRect(-9.5, -51, 19, 25, 4); ctx.fill();
              ctx.strokeStyle = outfitTrim;
              ctx.lineWidth = 1.6;
              ctx.strokeRect(-7, -48, 14, 19);
            }
          } else {
            // Enemy pointed hat + brim + glowing fierce eyes
            ctx.fillStyle = hatColor;
            ctx.beginPath();
            ctx.moveTo(-16, -66);
            ctx.lineTo(16, -66);
            ctx.lineTo(0, -90);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = 'rgba(0,0,0,0.28)';
            ctx.fillRect(-16, -67, 32, 3);
            ctx.fillStyle = scale > 1.2 ? '#FACC15' : '#FB7185';
            ctx.beginPath();
            ctx.arc(-5, -61, 2, 0, Math.PI * 2);
            ctx.fill();
          }

          // Shield Bearer front tower shield (only visible while shieldHp > 0!)
          if (isShield && (maxShieldHp === 0 || shieldHp > 0)) {
            ctx.fillStyle = '#475569';
            ctx.beginPath();
            ctx.roundRect(-22, -54, 10, 34, 3);
            ctx.fill();
            ctx.strokeStyle = shieldHp < maxShieldHp * 0.45 ? '#F87171' : '#E2E8F0';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = '#94A3B8';
            ctx.fillRect(-18, -42, 3, 10);
          }

          // Articulated Bow + Draw Arms (live drawstring pullback!)
          ctx.save();
          ctx.translate(0, -46);
          ctx.rotate(angle);
          const pullBack = isDrawing ? Math.min(15, Math.max(0.15, drawPullRatio) * 15) : 2.5;

          // Front holding arm
          ctx.strokeStyle = limbColor;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(24, 0);
          ctx.stroke();

          // Drawstring pulling arm
          ctx.strokeStyle = limbColor;
          ctx.lineWidth = 4.6;
          ctx.beginPath();
          ctx.moveTo(-2, 0);
          ctx.lineTo(12 - pullBack, 2);
          ctx.stroke();

          // Ornate curved recurve bow (uses equipped Bow Skin ONLY for local player!)
          const isLocalBow = isPlayer && !helmetId && !outfitId && maxArmorHp !== -1;
          const bowSkin = isLocalBow ? BOW_SKINS.find((b) => b.id === save.selectedBow) : null;
          ctx.strokeStyle = bowSkin && bowSkin.id !== 'oak' ? bowSkin.color : '#D97706';
          ctx.lineWidth = 4.2;
          ctx.beginPath();
          ctx.arc(14, 0, 18, -1.28, 1.28);
          ctx.stroke();
          ctx.strokeStyle = bowSkin && bowSkin.id !== 'oak' ? bowSkin.accent : '#FDE68A';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(14, 0, 18, -1.15, 1.15);
          ctx.stroke();

          // Bowstring
          ctx.strokeStyle = bowSkin && bowSkin.id !== 'oak' ? bowSkin.accent : '#F4ECE4';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(19, -17);
          ctx.lineTo(14 - pullBack, 0);
          ctx.lineTo(19, 17);
          ctx.stroke();

          // Nocked arrow preview while dragging (works for BOTH local player AND remote opponent!)
          if (isDrawing) {
            const arrowCol = nockedSpell === 'none' ? '#F4ECE4' : CONFIG.spells[nockedSpell].color;
            ctx.strokeStyle = arrowCol;
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(14 - pullBack, 0);
            ctx.lineTo(35 - pullBack, 0);
            ctx.stroke();
            ctx.fillStyle = arrowCol;
            ctx.beginPath();
            ctx.moveTo(40 - pullBack, 0);
            ctx.lineTo(32 - pullBack, -4);
            ctx.lineTo(32 - pullBack, 4);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }

        // Stuck arrows
        stuck.forEach((sa) => {
          ctx.save();
          ctx.translate(sa.ox / scale, sa.oy / scale);
          ctx.rotate(sa.angle);
          ctx.strokeStyle = sa.color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(-16, 0);
          ctx.lineTo(4, 0);
          ctx.stroke();
          ctx.restore();
        });

        // Overhead HP + Armor (gold) + Shield (cyan-blue) bars
        const barTop = isBat ? -56 : -104;
        const pct = Math.max(0, hp / Math.max(1, maxHp));
        ctx.fillStyle = 'rgba(0,0,0,0.62)';
        ctx.fillRect(-25, barTop, 50, 6);
        ctx.fillStyle = pct > 0.5 ? '#22C55E' : pct > 0.25 ? '#F59E0B' : '#EF4444';
        ctx.fillRect(-25, barTop, 50 * pct, 6);

        let extraY = barTop - 6;
        if (maxArmorHp > 0 && armorHp > 0) {
          const apct = Math.max(0, armorHp / maxArmorHp);
          ctx.fillStyle = 'rgba(0,0,0,0.62)';
          ctx.fillRect(-25, extraY, 50, 4.5);
          ctx.fillStyle = '#FACC15';
          ctx.fillRect(-25, extraY, 50 * apct, 4.5);
          extraY -= 6;
        }
        if (maxShieldHp > 0 && shieldHp > 0) {
          const spct = Math.max(0, shieldHp / maxShieldHp);
          ctx.fillStyle = 'rgba(0,0,0,0.62)';
          ctx.fillRect(-25, extraY, 50, 4.5);
          ctx.fillStyle = '#38BDF8';
          ctx.fillRect(-25, extraY, 50 * spct, 4.5);
        }
        ctx.restore();
}