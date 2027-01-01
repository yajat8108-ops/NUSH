import { ArcherAudio } from '@/lib/archerAudio';
import { CONFIG, type ActiveSpellId, type SaveData } from '@/lib/archerConfig';
import type { ArcherNetSession } from './network';
import type { SimState } from './simState';

export interface ArrowAbilityDeps {
  sim: SimState;
  save: SaveData;
  netRef: React.MutableRefObject<ArcherNetSession | null>;
  equalStats: boolean;
}

/**
 * Triggers the active special arrow mid-flight ability (S key / double-tap on phone).
 */
export function triggerArrowAbilityForSim({ sim, save, netRef, equalStats }: ArrowAbilityDeps): void {
  const saveRef = { current: save };
  const equalStatsRef = { current: equalStats };
  void saveRef; void equalStatsRef;
    if (sim.screen !== 'playing') return;
    // Find newest in-flight player spell arrow whose mid-air ability hasn't fired yet
    const arrow = [...sim.arrows]
      .reverse()
      .find((a) => a.owner === 'player' && a.spell !== 'none' && !a.abilityUsed);
    if (!arrow) return;
    arrow.abilityUsed = true;
    const sp = arrow.spell;
    const burst = (x: number, y: number, color: string, count = 16) => {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 190;
        sim.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          color,
          life: 0.32 + Math.random() * 0.18,
          maxLife: 0.5,
          size: 2.5 + Math.random() * 2.5,
        });
      }
    };

    if (sp === 'cluster' && !arrow.didSplit) {
      arrow.didSplit = true;
      ArcherAudio.bowRelease(0.8, 'cluster');
      burst(arrow.x, arrow.y, '#34D399', 16);
      sim.waves.push({ x: arrow.x, y: arrow.y, r: 8, maxR: 54, color: '#34D399', life: 0.3 });
      sim.texts.push({ x: arrow.x, y: arrow.y - 24, text: 'SPLIT! ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â€ÃƒÂ¢Ã¢â‚¬Â Ã‹Å“', color: '#34D399', life: 0, maxLife: 1.0, big: true });
      const spd = Math.hypot(arrow.vx, arrow.vy) * 1.05;
      const ang = Math.atan2(arrow.vy, arrow.vx);
      [-0.2, 0.2].forEach((off) => {
        sim.arrows.push({
          x: arrow.x,
          y: arrow.y,
          vx: Math.cos(ang + off) * spd,
          vy: Math.sin(ang + off) * spd,
          owner: 'player',
          spell: 'none',
          dmg: arrow.dmg * 0.9,
          life: arrow.life,
          trail: [],
          didSplit: true,
          abilityUsed: true,
        });
      });
    } else if (sp === 'vortex') {
      ArcherAudio.arrowHit(false, 'vortex');
      sim.waves.push({ x: arrow.x, y: arrow.y, r: 190, maxR: 12, color: '#818CF8', life: 0.45 });
      burst(arrow.x, arrow.y, '#818CF8', 22);
      sim.texts.push({ x: arrow.x, y: arrow.y - 24, text: 'VORTEX PULSE! ÃƒÂ°Ã…Â¸Ã…â€™Ã¢â€šÂ¬', color: '#818CF8', life: 0, maxLife: 1.0, big: true });
      sim.enemies.forEach((e) => {
        if (e.hp <= 0) return;
        const d = Math.hypot(e.x - arrow.x, e.y - 40 - arrow.y);
        if (d <= 240) {
          const pull = e.x > arrow.x ? -1 : 1;
          e.vx += pull * 340;
          e.atkCooldown += 0.9;
          e.hp = Math.max(0, e.hp - Math.round(arrow.dmg * 0.5));
          e.hitFlash = 0.14;
        }
      });
    } else if (sp === 'rail') {
      ArcherAudio.bowRelease(1, 'rail');
      arrow.vx *= 1.35;
      arrow.vy *= 1.35;
      arrow.dmg *= 1.25;
      sim.waves.push({ x: arrow.x, y: arrow.y, r: 10, maxR: 64, color: '#22D3EE', life: 0.3 });
      burst(arrow.x, arrow.y, '#22D3EE', 18);
      sim.texts.push({ x: arrow.x, y: arrow.y - 24, text: 'OVERCHARGE! ÃƒÂ¢Ã…Â¡Ã‚Â¡', color: '#22D3EE', life: 0, maxLife: 1.0, big: true });
    } else if (sp === 'ember') {
      ArcherAudio.pickup('bomb');
      sim.waves.push({ x: arrow.x, y: arrow.y, r: 12, maxR: 135, color: '#F97316', life: 0.4 });
      burst(arrow.x, arrow.y, '#F97316', 24);
      sim.texts.push({ x: arrow.x, y: arrow.y - 24, text: 'AIRBURST! ÃƒÂ°Ã…Â¸Ã¢â‚¬ÂÃ‚Â¥', color: '#F97316', life: 0, maxLife: 1.0, big: true });
      sim.enemies.forEach((e) => {
        if (e.hp <= 0) return;
        if (Math.hypot(e.x - arrow.x, e.y - 40 - arrow.y) <= 145) {
          e.burnTicks = Math.max(e.burnTicks, 6);
          e.burnTimer = 0.5;
          e.hp = Math.max(0, e.hp - Math.round(arrow.dmg * 0.75));
          e.hitFlash = 0.16;
        }
      });
    } else if (sp === 'frost') {
      ArcherAudio.arrowHit(false, 'frost');
      sim.waves.push({ x: arrow.x, y: arrow.y, r: 12, maxR: 145, color: '#38BDF8', life: 0.42 });
      burst(arrow.x, arrow.y, '#38BDF8', 22);
      sim.texts.push({ x: arrow.x, y: arrow.y - 24, text: 'FROST NOVA! ÃƒÂ¢Ã‚ÂÃ¢â‚¬Å¾ÃƒÂ¯Ã‚Â¸Ã‚Â', color: '#38BDF8', life: 0, maxLife: 1.0, big: true });
      sim.enemies.forEach((e) => {
        if (e.hp <= 0) return;
        if (Math.hypot(e.x - arrow.x, e.y - 40 - arrow.y) <= 155) {
          e.slowTimer = Math.max(e.slowTimer, 5.0);
          e.hp = Math.max(0, e.hp - Math.round(arrow.dmg * 0.45));
          e.hitFlash = 0.14;
        }
      });
    } else if (sp === 'storm') {
      ArcherAudio.arrowHit(false, 'storm');
      burst(arrow.x, arrow.y, '#FACC15', 18);
      sim.texts.push({ x: arrow.x, y: arrow.y - 24, text: 'THUNDER! ÃƒÂ¢Ã…Â¡Ã‚Â¡', color: '#FACC15', life: 0, maxLife: 1.0, big: true });
      sim.enemies.forEach((e) => {
        if (e.hp <= 0) return;
        if (Math.hypot(e.x - arrow.x, e.y - 40 - arrow.y) <= 220) {
          sim.bolts.push({ x1: arrow.x, y1: arrow.y, x2: e.x, y2: e.y - 42, life: 0.3, color: '#FACC15' });
          e.hp = Math.max(0, e.hp - Math.round(arrow.dmg * 0.65));
          e.hitFlash = 0.16;
        }
      });
    } else if (sp === 'chainsaw') {
      ArcherAudio.arrowHit(false, 'chainsaw');
      arrow.vx *= 1.25;
      burst(arrow.x, arrow.y, '#F43F5E', 20);
      sim.texts.push({ x: arrow.x, y: arrow.y - 24, text: 'REV SURGE! ÃƒÂ°Ã…Â¸Ã‚ÂªÃ…Â¡', color: '#F43F5E', life: 0, maxLife: 1.0, big: true });
    } else if (sp === 'hook') {
      ArcherAudio.arrowHit(false, 'hook');
      sim.waves.push({ x: arrow.x, y: arrow.y, r: 12, maxR: 130, color: '#A78BFA', life: 0.38 });
      sim.texts.push({ x: arrow.x, y: arrow.y - 24, text: 'SNATCH! ÃƒÂ°Ã…Â¸Ã‚ÂªÃ‚Â', color: '#A78BFA', life: 0, maxLife: 1.0, big: true });
      const target = sim.enemies.find((e) => e.hp > 0 && Math.hypot(e.x - arrow.x, e.y - 40 - arrow.y) <= 170);
      if (target) {
        target.vx = Math.min(target.vx, -420);
        target.vy = -120;
        sim.tethers.push({ from: 'player', targetKind: 'enemy', targetId: target.id, life: 0.55, maxLife: 0.55 });
      }
    }
}