import { ArcherAudio } from '@/lib/archerAudio';
import { CONFIG, type SaveData, type SpellId } from '@/lib/archerConfig';
import { impulseRig } from './physics';
import type { ArcherNetSession } from './network';
import type { SimState } from './simState';

export interface StepArrowsDeps {
  sim: SimState;
  dt: number;
  saveRef: React.MutableRefObject<SaveData>;
  netRef: React.MutableRefObject<ArcherNetSession | null>;
  updateSave: (updater: (prev: SaveData) => SaveData) => void;
  getStats: (save: SaveData) => any;
  spawnBurst: (x: number, y: number, color: string, count?: number, speed?: number, gravScale?: number) => void;
  spawnText: (x: number, y: number, text: string, color: string, big?: boolean) => void;
  damageEnemy: (e: any, dmg: number, isHead: boolean, spell: any, ox: number, oy: number, angle: number, vx: number) => void;
  damagePlayer: (rawDmg: number, knockDir: number, knockForce?: number) => void;
  explodeBomb: (bx: number, by: number) => void;
  advanceChallenge: (id: string, delta: number) => void;
  unlockAchievement: (id: string) => void;
}

/**
 * Steps all active arrows, handles player/enemy/shield/pickup/headshot collisions & elemental impacts.
 */
export function stepArrows(deps: StepArrowsDeps): void {
  const {
    sim,
    dt,
    saveRef,
    netRef,
    updateSave,
    getStats,
    spawnBurst,
    spawnText,
    damageEnemy,
    damagePlayer,
    explodeBomb,
    advanceChallenge,
    unlockAchievement,
  } = deps;
        // Arrows
        const gravScale = sim.waveModifier === 'lowgrav' ? 0.58 : 1.0;
        for (let i = sim.arrows.length - 1; i >= 0; i--) {
          const a = sim.arrows[i];
          a.life += dt;
          const arrowWeight = a.spell === 'none' ? 1.0 : CONFIG.spells[a.spell].weight;
          if (a.spell !== 'rail') {
            a.vx += sim.wind * dt;
          }
          a.vy += CONFIG.gravity * gravScale * arrowWeight * dt;
          const stepDist = Math.hypot(a.vx * dt, a.vy * dt);
          const subSteps = Math.max(1, Math.min(8, Math.ceil(stepDist / 10)));
          const subDt = dt / subSteps;

          let remove = false;
          for (let sub = 0; sub < subSteps && !remove; sub++) {
            a.x += a.vx * subDt;
            a.y += a.vy * subDt;
            if (sub === subSteps - 1) {
              a.trail.push({ x: a.x, y: a.y });
              if (a.trail.length > 18) a.trail.shift();
            }

            // Partner arrows in Co-op are visual-only on peer (shooter reports authoritative coopDmg)
            if (a.owner === 'partner') {
              for (const e of sim.enemies) {
                if (e.hp <= 0 || e.falling || e.kind === 'target') continue;
                const scale = e.kind === 'boss' ? 1.45 : 1;
                const hit =
                  Math.hypot(a.x - e.x, a.y - (e.y - 60 * scale)) < 16 * scale ||
                  (Math.abs(a.x - e.x) < 19 * scale && a.y >= e.y - 52 * scale && a.y <= e.y + 4);
                if (hit) {
                  const col = a.spell === 'none' ? '#F472B6' : CONFIG.spells[a.spell].color;
                  spawnBurst(a.x, a.y, col, 10, 140, 0.4);
                  e.stuckArrows.push({ ox: a.x - e.x, oy: a.y - e.y, angle: Math.atan2(a.vy, a.vx), color: col });
                  if (e.stuckArrows.length > 6) e.stuckArrows.shift();
                  remove = a.spell !== 'rail';
                  break;
                }
              }
              continue;
            }

            // Cluster arrow splits into 3 just past apex!
            if (a.spell === 'cluster' && !a.didSplit && a.life > 0.22 && a.vy > 10) {
              a.didSplit = true;
              ArcherAudio.bowRelease(0.6, 'cluster');
              spawnBurst(a.x, a.y, '#34D399', 12);
              const spd = Math.hypot(a.vx, a.vy);
              const ang = Math.atan2(a.vy, a.vx);
              [-0.18, 0.18].forEach((off) => {
                sim.arrows.push({
                  x: a.x,
                  y: a.y,
                  vx: Math.cos(ang + off) * spd,
                  vy: Math.sin(ang + off) * spd,
                  owner: a.owner,
                  spell: 'none',
                  dmg: a.dmg * 0.85,
                  life: a.life,
                  trail: [],
                  didSplit: true,
                });
              });
            }

            if (sub === 0) {
              // Live mid-flight elemental particles per arrow type!
              if (a.spell === 'ember' && Math.random() < 0.7) {
                sim.particles.push({
                  x: a.x + (Math.random() - 0.5) * 6,
                  y: a.y + (Math.random() - 0.5) * 6,
                  vx: -a.vx * 0.08 + (Math.random() - 0.5) * 35,
                  vy: -35 - Math.random() * 45,
                  color: Math.random() < 0.45 ? '#FEF08A' : Math.random() < 0.78 ? '#F97316' : '#64748B',
                  life: 0.25 + Math.random() * 0.2,
                  maxLife: 0.45,
                  size: 2.2 + Math.random() * 3.0,
                  gravityScale: -0.35,
                });
              } else if (a.spell === 'frost' && Math.random() < 0.55) {
                sim.particles.push({
                  x: a.x + (Math.random() - 0.5) * 8,
                  y: a.y + (Math.random() - 0.5) * 8,
                  vx: (Math.random() - 0.5) * 28,
                  vy: 15 + Math.random() * 28,
                  color: Math.random() < 0.5 ? '#E0F2FE' : '#38BDF8',
                  life: 0.28 + Math.random() * 0.18,
                  maxLife: 0.46,
                  size: 1.8 + Math.random() * 2.2,
                  gravityScale: 0.1,
                });
              } else if (a.spell === 'storm' && Math.random() < 0.55) {
                sim.particles.push({
                  x: a.x + (Math.random() - 0.5) * 10,
                  y: a.y + (Math.random() - 0.5) * 10,
                  vx: (Math.random() - 0.5) * 90,
                  vy: (Math.random() - 0.5) * 90,
                  color: Math.random() < 0.5 ? '#FEF9C3' : '#FACC15',
                  life: 0.14 + Math.random() * 0.1,
                  maxLife: 0.24,
                  size: 1.6 + Math.random() * 1.8,
                  gravityScale: 0,
                });
              } else if (a.spell === 'chainsaw' && Math.random() < 0.65) {
                sim.particles.push({
                  x: a.x,
                  y: a.y,
                  vx: -a.vx * 0.18 + (Math.random() - 0.5) * 70,
                  vy: -20 + (Math.random() - 0.5) * 90,
                  color: Math.random() < 0.5 ? '#FEF08A' : '#F43F5E',
                  life: 0.2 + Math.random() * 0.15,
                  maxLife: 0.35,
                  size: 1.8 + Math.random() * 2.1,
                  gravityScale: 0.6,
                });
              } else if (a.spell === 'hook' && Math.random() < 0.4) {
                sim.particles.push({
                  x: a.x,
                  y: a.y,
                  vx: (Math.random() - 0.5) * 35,
                  vy: (Math.random() - 0.5) * 35,
                  color: '#C4B5FD',
                  life: 0.2 + Math.random() * 0.12,
                  maxLife: 0.32,
                  size: 1.8 + Math.random() * 1.6,
                  gravityScale: 0,
                });
              }
            }

          // Apples & Maggi skewer onto the arrow and pass through; Bombs explode & stop the arrow!
          if (a.owner === 'player') {
            for (let k = sim.pickups.length - 1; k >= 0; k--) {
              const pk = sim.pickups[k];
              if (Math.hypot(a.x - pk.x, a.y - pk.y) < CONFIG.pickupBaseRadius + 10) {
                sim.pickups.splice(k, 1);
                if (sim.isCoop) netRef.current?.send({ type: 'coopPickup', id: pk.id });
                if (pk.kind === 'apple') {
                  sim.playerHp = Math.min(sim.playerMaxHp, sim.playerHp + CONFIG.appleHeal);
                  a.carriedPickup = 'apple';
                  spawnBurst(pk.x, pk.y, '#EF4444', 16);
                  spawnText(pk.x, pk.y - 20, `+${CONFIG.appleHeal} HP Ãƒ°Ã…¸Ã‚Ã…½`, '#4ADE80', true);
                  ArcherAudio.deflect();
                } else if (pk.kind === 'maggi') {
                  sim.playerHp = Math.min(sim.playerMaxHp, sim.playerHp + CONFIG.maggiHeal);
                  sim.playerStamina = sim.playerMaxStamina;
                  a.carriedPickup = 'maggi';
                  sim.cdEmber = 0; sim.cdFrost = 0; sim.cdStorm = 0; sim.cdChainsaw = 0; sim.cdHook = 0;
                  sim.cdVortex = 0; sim.cdRail = 0; sim.cdCluster = 0;
                  spawnBurst(pk.x, pk.y, '#FACC15', 20);
                  spawnText(pk.x, pk.y - 22, '2AM MAGGI! FULL STAMINA Ãƒ°Ã…¸Ã‚Ã…â€œ', '#FACC15', true);
                  ArcherAudio.upgrade();
                } else if (pk.kind === 'shield') {
                  sim.playerShield = true;
                  spawnBurst(pk.x, pk.y, '#38BDF8', 18);
                  spawnText(pk.x, pk.y - 22, 'SHIELD READY! Ãƒ°Ã…¸ââ‚¬ºÃ‚¡Ãƒ¯Ã‚¸Ã‚', '#38BDF8', true);
                  ArcherAudio.pickup('shield');
                } else if (pk.kind === 'berserk') {
                  sim.berserkTimer = CONFIG.berserkDuration;
                  spawnBurst(pk.x, pk.y, '#FACC15', 20);
                  spawnText(pk.x, pk.y - 22, '2ÃƒÆ’ââ‚¬â€ DAMAGE! Ãƒ¢Ã…¡Ã‚¡', '#FACC15', true);
                  ArcherAudio.pickup('berserk');
                } else if (pk.kind === 'triple') {
                  sim.tripleTimer = CONFIG.tripleDuration;
                  spawnBurst(pk.x, pk.y, '#34D399', 20);
                  spawnText(pk.x, pk.y - 22, 'TRIPLE SHOT! Ãƒ°Ã…¸Ã‚Ã‚¹', '#34D399', true);
                  ArcherAudio.pickup('triple');
                } else {
                  explodeBomb(pk.x, pk.y);
                  remove = true;
                  break;
                }
              }
            }

            // Deflect homing orbs
            if (!remove) {
              for (let j = sim.orbs.length - 1; j >= 0; j--) {
                const o = sim.orbs[j];
                if (Math.hypot(a.x - o.x, a.y - o.y) < 23) {
                  spawnBurst(o.x, o.y, o.color, 12);
                  spawnText(o.x, o.y - 16, 'DEFLECTED!', '#38BDF8');
                  ArcherAudio.deflect();
                  sim.runDeflects += 1;
                  sim.playerStamina = Math.min(sim.playerMaxStamina, sim.playerStamina + 16);
                  advanceChallenge('deflect_2', 1);
                  updateSave((prev) => ({ ...prev, totalDeflects: (prev.totalDeflects || 0) + 1 }));
                  if ((saveRef.current.totalDeflects || 0) + 1 >= 5) unlockAchievement('deflect_5');
                  sim.orbs.splice(j, 1);
                  remove = true;
                  break;
                }
              }
            }

            // Arrow-vs-arrow clashing / parry!
            if (!remove) {
              for (let j = sim.arrows.length - 1; j >= 0; j--) {
                if (j === i) continue;
                const ea = sim.arrows[j];
                if (ea.owner !== 'enemy') continue;
                if (Math.hypot(a.x - ea.x, a.y - ea.y) < 20) {
                  spawnBurst((a.x + ea.x) * 0.5, (a.y + ea.y) * 0.5, '#FEF08A', 16);
                  spawnText((a.x + ea.x) * 0.5, (a.y + ea.y) * 0.5 - 16, 'PARRY! +15', '#FEF08A', true);
                  ArcherAudio.deflect();
                  sim.runDeflects += 1;
                  sim.playerStamina = Math.min(sim.playerMaxStamina, sim.playerStamina + 18);
                  advanceChallenge('deflect_2', 1);
                  updateSave((prev) => ({ ...prev, totalDeflects: (prev.totalDeflects || 0) + 1, coins: prev.coins + 15 }));
                  if ((saveRef.current.totalDeflects || 0) + 1 >= 5) unlockAchievement('deflect_5');
                  sim.arrows.splice(j, 1);
                  if (j < i) i -= 1;
                  if (sim.isPvp && !sim.isCoop) {
                    netRef.current?.send({ type: 'parry', id: ea.id, x: ea.x, y: ea.y });
                  }
                  remove = true;
                  break;
                }
              }
            }

            // Online 2P PvP: player arrow colliding with remote opponent (disabled in Co-op!)
            if (!remove && sim.isPvp && !sim.isCoop) {
              const rp = sim.remotePlayer;
              const headDist = Math.hypot(a.x - rp.x, a.y - (rp.y - 60));
              const inBody = Math.abs(a.x - rp.x) < 18 && a.y >= rp.y - 52 && a.y <= rp.y - 22;
              const inLegs = Math.abs(a.x - rp.x) < 19 && a.y > rp.y - 22 && a.y <= rp.y + 4;
              if (headDist < 16 || inBody || inLegs) {
                const isHead = headDist < 16;
                const stHit = getStats(saveRef.current);
                const mult = isHead ? stHit.headMult : inBody ? CONFIG.bodyMult : CONFIG.limbMult;
                const d = Math.max(1, Math.round(a.dmg * mult));
                rp.hitFlash = 0.2;
                // Spring-ragdoll impulse on remote opponent hit!
      impulseRig(rp.rig, isHead ? 'head' : inLegs ? 'legs' : 'body', Math.sign(a.vx) || 1, isHead ? 1.35 : 1);

      sim.shake = isHead ? CONFIG.headshotShake : CONFIG.bodyShake;
                if (isHead) {
                  sim.slowMoTimer = CONFIG.headshotSlowMoSec * 0.7;
                  spawnText(rp.x, rp.y - 88, `HEADSHOT -${d}`, '#FACC15', true);
                  spawnBurst(a.x, a.y, '#FACC15', 18);
                } else {
                  spawnText(rp.x, rp.y - 76, `-${d}`, '#FCA5A5');
                }
                // Distinct on-body impact effect matching the arrow type!
                if (a.spell === 'ember') {
                  spawnBurst(a.x, a.y, '#F97316', 20, 175, -0.4);
                  spawnBurst(a.x, a.y, '#FACC15', 12, 130, -0.5);
                  spawnText(rp.x, rp.y - 102, 'IGNITED! Ãƒ°Ã…¸ââ‚¬Ã‚¥', '#F97316');
                } else if (a.spell === 'frost') {
                  spawnBurst(a.x, a.y, '#38BDF8', 20, 160, 0.2);
                  spawnBurst(a.x, a.y, '#E0F2FE', 10, 110, -0.1);
                  spawnText(rp.x, rp.y - 102, 'FROZEN! Ãƒ¢Ã‚ââ‚¬Å¾Ãƒ¯Ã‚¸Ã‚', '#38BDF8');
                } else if (a.spell === 'storm') {
                  spawnBurst(a.x, a.y, '#FACC15', 18, 220, 0);
                  sim.bolts.push({ x1: rp.x - 22, y1: rp.y - 68, x2: rp.x + 22, y2: rp.y - 18, life: 0.28 });
                  spawnText(rp.x, rp.y - 102, 'SHOCKED! Ãƒ¢Ã…¡Ã‚¡', '#FACC15');
                } else if (a.spell === 'chainsaw') {
                  spawnBurst(a.x, a.y, '#F43F5E', 22, 210, 0.5);
                  spawnBurst(a.x, a.y, '#FEF08A', 10, 240, 0.3);
                  spawnText(rp.x, rp.y - 102, 'SHRED! Ãƒ°Ã…¸Ã‚ªÃ…¡', '#F43F5E');
                } else if (a.spell === 'hook') {
                  sim.tethers.push({ from: 'player', targetKind: 'remote', life: 0.36, maxLife: 0.36 });
                  sim.waves.push({ x: rp.x, y: rp.y - 40, r: 10, maxR: 58, color: '#38BDF8', life: 0.32 });
                  spawnBurst(a.x, a.y, '#38BDF8', 16, 175, 0.1);
                  spawnText(rp.x, rp.y - 102, 'HOOKED! Ãƒ°Ã…¸Ã‚ªÃ‚', '#7DD3FC');
                } else {
                  spawnBurst(a.x, a.y, '#D6B98C', 11);
                }
                const hitOx = Math.max(-14, Math.min(14, a.x - rp.x));
                const hitOy = Math.max(-68, Math.min(-6, a.y - rp.y));
                const hitAng = Math.atan2(a.vy, a.vx);
                rp.stuckArrows.push({
                  ox: hitOx,
                  oy: hitOy,
                  angle: hitAng,
                  color: a.spell === 'none' ? '#D6B98C' : CONFIG.spells[a.spell].color,
                });
                if (rp.stuckArrows.length > 6) rp.stuckArrows.shift();
                ArcherAudio.jump();
                netRef.current?.send({
                  type: 'hit',
                  arrowId: a.id,
                  dmg: d,
                  knockDir: Math.sign(a.vx) || 1,
                  knockForce: a.spell === 'hook' ? 115 : isHead ? 245 : 180,
                  isHead,
                  spell: a.spell,
                  ox: hitOx,
                  oy: hitOy,
                  angle: hitAng,
                });
                remove = true;
              }
            }

            // Enemy hitboxes
            if (!remove && (!sim.isPvp || sim.isCoop)) {
              for (const e of sim.enemies) {
                if (e.hp <= 0 || e.falling) continue;
                if (a.hitIds?.includes(e.id)) continue;
                // Practice bullseye target!
                if (e.kind === 'target') {
                  const td = Math.hypot(a.x - e.x, a.y - e.y);
                  if (td < 28) {
                    const bull = td < 10;
                    spawnBurst(e.x, e.y, bull ? '#FACC15' : '#EF4444', bull ? 18 : 10);
                    spawnText(e.x, e.y - 34, bull ? 'BULLSEYE! +12g' : 'HIT! +5g', bull ? '#FACC15' : '#FFF1F2', bull);
                    ArcherAudio.arrowHit(bull, a.spell);
                    updateSave((prev) => ({ ...prev, coins: prev.coins + (bull ? 12 : 5) }));
                    sim.runHits += 1;
                    if (bull) sim.runHeadshots += 1;
                    e.x = 590 + Math.random() * 380;
                    e.baseY = 160 + Math.random() * 280;
                    e.y = e.baseY;
                    remove = true;
                    break;
                  }
                  continue;
                }
                const scale = e.kind === 'boss' ? 1.45 : 1;
                const headBonus = sim.waveModifier === 'bigheads' ? 1.6 : 1;
                const headDist = Math.hypot(a.x - e.x, a.y - (e.y - 60 * scale));
                const inBody = Math.abs(a.x - e.x) < 18 * scale && a.y >= e.y - 50 * scale && a.y <= e.y - 22 * scale;
                const inLegs = Math.abs(a.x - e.x) < 19 * scale && a.y > e.y - 22 * scale && a.y <= e.y + 4;

                const shieldBlocks = e.x < CONFIG.worldW / 2 ? a.vx < 0 : a.vx > 0;
                if (e.kind === 'shield' && (e.shieldHp ?? 0) > 0 && inBody && shieldBlocks && a.spell !== 'rail') {
                  const shieldDmg = Math.round(a.dmg * (a.spell === 'chainsaw' ? 2.0 : 1.0));
                  e.shieldHp = Math.max(0, (e.shieldHp ?? 0) - shieldDmg);
                  e.vx += e.x < CONFIG.worldW / 2 ? -145 : 145; // Blocked arrows slide the shield bearer away from center!
                  if (sim.isCoop) {
                    netRef.current?.send({
                      type: 'coopDmg',
                      enemyId: e.id,
                      dmg: 0,
                      hp: e.hp,
                      shieldHp: e.shieldHp,
                    });
                  }
                  if (e.shieldHp === 0) {
                    spawnText(e.x, e.y - 108, 'SHIELD BROKEN! Ãƒ°Ã…¸ââ‚¬â„¢Ã‚¥', '#38BDF8', true);
                    spawnBurst(e.x - 14, e.y - 40, '#94A3B8', 22, 230, 0.45);
                    // Broken shield tumbles off and falls straight into the void!
                    sim.ragdolls.push({
                      x: e.x - 18,
                      y: e.y - 38,
                      vx: -115 + Math.random() * 40,
                      vy: -220,
                      angle: 0,
                      va: -6.8,
                      len: 32,
                      color: '#475569',
                      isShield: true,
                    });
                    ArcherAudio.upgrade();
                  } else {
                    spawnText(e.x - 16, e.y - 44, `BLOCK -${shieldDmg}`, '#93C5FD');
                    spawnBurst(a.x, a.y, '#CBD5E1', 9);
                    ArcherAudio.click();
                  }
                  remove = true;
                  break;
                }

                const ang = Math.atan2(a.vy, a.vx);
                const stHit = getStats(saveRef.current);
                if (headDist < 15.5 * scale * headBonus) {
                  (a.hitIds ??= []).push(e.id);
                  if (!a.countedHit) { a.countedHit = true; sim.runHits += 1; }
                  damageEnemy(e, a.dmg * stHit.headMult, true, a.spell, a.x - e.x, a.y - e.y, ang, a.vx);
                  remove = a.spell !== 'rail';
                  if (remove) break;
                } else if (inBody) {
                  (a.hitIds ??= []).push(e.id);
                  if (!a.countedHit) { a.countedHit = true; sim.runHits += 1; }
                  damageEnemy(e, a.dmg * CONFIG.bodyMult, false, a.spell, a.x - e.x, a.y - e.y, ang, a.vx);
                  remove = a.spell !== 'rail';
                  if (remove) break;
                } else if (inLegs) {
                  (a.hitIds ??= []).push(e.id);
                  if (!a.countedHit) { a.countedHit = true; sim.runHits += 1; }
                  damageEnemy(e, a.dmg * CONFIG.limbMult, false, a.spell, a.x - e.x, a.y - e.y, ang, a.vx);
                  remove = a.spell !== 'rail';
                  if (remove) break;
                }
              }
            }
          } else if (!sim.isPvp || sim.isCoop) {
            // In 1P vs AI: enemy arrow hits player locally. (In 2P Online, attacker's `hit` packet is authoritative!)
            const headDist = Math.hypot(a.x - sim.playerX, a.y - (sim.playerY - 60));
            const bodyHit = Math.abs(a.x - sim.playerX) < 17 && a.y >= sim.playerY - 52 && a.y <= sim.playerY;
            if (headDist < 15 || bodyHit) {
              if (a.isBombArrow) {
                explodeBomb(a.x, a.y);
              } else {
                const dmg = a.dmg * (headDist < 15 ? 1.4 : 1);
                damagePlayer(dmg, Math.sign(a.vx) || -1, headDist < 15 ? 245 : 185);
                sim.playerStuck.push({ ox: a.x - sim.playerX, oy: a.y - sim.playerY, angle: Math.atan2(a.vy, a.vx), color: '#E11D48' });
                if (sim.playerStuck.length > 5) sim.playerStuck.shift();
              }
              remove = true;
            }
          }
          } // end subSteps loop

          if (remove || a.x < -90 || a.x > CONFIG.worldW + 90 || a.y > CONFIG.worldH + 90 || a.life > 5.5) {
            sim.arrows.splice(i, 1);
          }
        }

}