import { ArcherAudio } from '@/lib/archerAudio';
import { CONFIG, WAVE_MODIFIERS, getSpellEffectiveStats, type ActiveSpellId, type SaveData, type SpellId, type WaveModifier } from '@/lib/archerConfig';
import { buildCoopWave, nearestCoopTargetX } from './coop';
import { createRig, stepRig } from './physics';
import { stepArrows } from './simArrows';
import type { ArcherNetSession } from './network';
import type { SimState } from './simState';

export interface StepSimulationDeps {
  sim: SimState;
  dt: number;
  rawDt: number;
  saveRef: React.MutableRefObject<SaveData>;
  netRef: React.MutableRefObject<ArcherNetSession | null>;
  updateSave: (updater: (prev: SaveData) => SaveData) => void;
  buildWave: (w: number) => void;
  spawnPickupInternal: (forcedKind?: any) => void;
  getStats: (save: SaveData) => any;
  spawnBurst: (x: number, y: number, color: string, count?: number, speed?: number, gravScale?: number) => void;
  spawnText: (x: number, y: number, text: string, color: string, big?: boolean) => void;
  killEnemy: (e: any, wasHeadshot: boolean, wasFallKo?: boolean) => void;
  triggerDeath: (reason: string) => void;
  damageEnemy: (e: any, dmg: number, isHead: boolean, spell: any, ox: number, oy: number, angle: number, vx: number) => void;
  damagePlayer: (rawDmg: number, knockDir: number, knockForce?: number) => void;
  explodeBomb: (bx: number, by: number) => void;
  advanceChallenge: (id: string, delta: number) => void;
  unlockAchievement: (id: string) => void;
  setHud: React.Dispatch<React.SetStateAction<any>>;
  firePlayerArrow: (angle: number, power: number, spellOverride?: SpellId, freeStamina?: boolean) => void;
}

/**
 * Advances one simulation frame: player physics, pickups, enemies, homing orbs, arrows,
 * network sync, wave progression, particles, ragdolls, hook tethers & HUD snapshots.
 */
export function stepSimulationFrame(deps: StepSimulationDeps): void {
  const {
    sim,
    dt,
    rawDt,
    saveRef,
    netRef,
    updateSave,
    buildWave,
    spawnPickupInternal,
    getStats,
    spawnBurst,
    spawnText,
    killEnemy,
    triggerDeath,
    damageEnemy,
    damagePlayer,
    explodeBomb,
    advanceChallenge,
    unlockAchievement,
    setHud,
    firePlayerArrow,
  } = deps;
        const st = getStats(saveRef.current);

        // Cooldowns & stamina regeneration
        sim.cdEmber = Math.max(0, sim.cdEmber - dt);
        sim.cdFrost = Math.max(0, sim.cdFrost - dt);
        sim.cdStorm = Math.max(0, sim.cdStorm - dt);
        sim.cdChainsaw = Math.max(0, sim.cdChainsaw - dt);
        sim.cdHook = Math.max(0, sim.cdHook - dt);
        sim.cdVortex = Math.max(0, sim.cdVortex - dt);
        sim.cdRail = Math.max(0, sim.cdRail - dt);
        sim.cdCluster = Math.max(0, sim.cdCluster - dt);
        sim.cdDash = Math.max(0, sim.cdDash - dt);
        sim.dashTimer = Math.max(0, sim.dashTimer - dt);
        sim.berserkTimer = Math.max(0, sim.berserkTimer - dt);
        sim.tripleTimer = Math.max(0, sim.tripleTimer - dt);
        sim.cdRapid = Math.max(0, sim.cdRapid - dt);
        if (sim.emotes.length > 0) {
          for (let i = sim.emotes.length - 1; i >= 0; i--) {
            sim.emotes[i].life -= rawDt;
            if (sim.emotes[i].life <= 0) sim.emotes.splice(i, 1);
          }
        }
        sim.playerHitFlash = Math.max(0, sim.playerHitFlash - dt);
        // Stamina: drains continuously while holding/drawing the bow; regenerates slowly ONLY when resting!
        if (sim.dragging && !sim.playerFalling) {
          const pullRatio = Math.min(1, Math.hypot(sim.dragVec.dx, sim.dragVec.dy) / CONFIG.maxPullPx);
          const drain = CONFIG.playerHoldDrainBase + CONFIG.playerHoldDrainPull * pullRatio;
          sim.playerStamina = Math.max(0, sim.playerStamina - drain * dt);
        } else {
          sim.playerStamina = Math.min(sim.playerMaxStamina, sim.playerStamina + st.staminaRegen * dt);
        }

        if (sim.waveBannerTimer > 0) sim.waveBannerTimer = Math.max(0, sim.waveBannerTimer - rawDt);

        // Step local & remote spring-ragdoll rigs + player status effects
        stepRig(sim.playerRig, dt, sim.playerVx, sim.playerGrounded);
        if (sim.isPvp) stepRig(sim.remotePlayer.rig, dt, sim.remotePlayer.vx, true);
        if (sim.playerSlowTimer > 0) sim.playerSlowTimer = Math.max(0, sim.playerSlowTimer - dt);
        if (sim.playerStunTimer > 0) sim.playerStunTimer = Math.max(0, sim.playerStunTimer - dt);
        if (sim.playerBurnTicks > 0) {
          if (Math.random() < 0.55) {
            sim.particles.push({
              x: sim.playerX + (Math.random() - 0.5) * 20,
              y: sim.playerY - 18 - Math.random() * 44,
              vx: (Math.random() - 0.5) * 28,
              vy: -65 - Math.random() * 55,
              color: Math.random() > 0.35 ? '#F97316' : '#FACC15',
              life: 0.35 + Math.random() * 0.2,
              maxLife: 0.55,
              size: 3 + Math.random() * 3.2,
              gravityScale: -0.45,
            });
          }
          sim.playerBurnTimer -= dt;
          if (sim.playerBurnTimer <= 0) {
            sim.playerBurnTicks -= 1;
            sim.playerBurnTimer = CONFIG.spells.ember.burnInterval;
            damagePlayer(CONFIG.spells.ember.burnDmg, 0, 0);
          }
        }

        // Smooth bow angle interpolation
        sim.playerAngle += (sim.targetAngle - sim.playerAngle) * (1 - Math.exp(-22 * rawDt));

        // Player always stands on the LEFT tower (both 1P AI & 2P Online!)
        const pPlat = sim.platforms[0];
        if (!sim.playerFalling) {
          const canControl = !sim.coopDowned && sim.playerStunTimer <= 0;
          const moveInput = canControl ? (sim.moveRight ? 1 : 0) - (sim.moveLeft ? 1 : 0) : 0;
          const walkSpeed = 240 * (sim.playerSlowTimer > 0 ? 0.55 : 1);
          if (moveInput !== 0) {
            const accel = sim.playerGrounded ? 1350 : 720;
            sim.playerVx += moveInput * accel * dt;
            // Clamp voluntary walk velocity while allowing stronger knockback impulses
            if (Math.abs(sim.playerVx) > walkSpeed && Math.sign(sim.playerVx) === moveInput) {
              sim.playerVx += (moveInput * walkSpeed - sim.playerVx) * (1 - Math.exp(-8 * dt));
            }
            sim.walkPhase += dt * 13;
          } else {
            sim.walkPhase *= Math.pow(0.05, dt);
          }

          sim.playerX += sim.playerVx * dt;
          if (sim.playerGrounded) {
            if (moveInput === 0) {
              const damping = 1 - Math.exp(-9.5 * dt);
              sim.playerVx *= 1 - damping;
              if (Math.abs(sim.playerVx) < 3) sim.playerVx = 0;
            }
            // Soft ledge safety when casually walking near the edge (still knocked off by big hits!)
            if (pPlat && moveInput !== 0 && Math.abs(sim.playerVx) <= walkSpeed + 25) {
              sim.playerX = Math.max(pPlat.x + 12, Math.min(pPlat.x + pPlat.w - 12, sim.playerX));
            }
            // Small dust puff when sliding hard
            if (Math.abs(sim.playerVx) > 135 && Math.random() < 0.42) {
              sim.particles.push({
                x: sim.playerX,
                y: sim.playerY,
                vx: -sim.playerVx * 0.2,
                vy: -25 - Math.random() * 25,
                color: '#D6B98C',
                life: 0.28,
                maxLife: 0.28,
                size: 3,
                gravityScale: 0.1,
              });
            }
          }
          // Vertical jump physics
          if (!sim.playerGrounded) {
            sim.playerVy += CONFIG.gravity * dt;
            sim.playerY += sim.playerVy * dt;
            if (
              pPlat &&
              sim.playerVy >= 0 &&
              sim.playerY >= pPlat.y &&
              sim.playerY <= pPlat.y + 26 &&
              sim.playerX >= pPlat.x - 10 &&
              sim.playerX <= pPlat.x + pPlat.w + 10
            ) {
              sim.playerY = pPlat.y;
              sim.playerVy = 0;
              sim.playerGrounded = true;
            }
          }
          // Check tower edge fall-off!
          if (pPlat && (sim.playerX < pPlat.x - 14 || sim.playerX > pPlat.x + pPlat.w + 14) && sim.playerY >= pPlat.y - 4) {
            sim.playerFalling = true;
            sim.playerVy = Math.max(sim.playerVy, 40);
            spawnText(sim.playerX, sim.playerY - 72, 'SLIPPED! Ãƒ°Ã…¸Ã‹Å“Ã‚±', '#F87171', true);
          }
        } else {
          sim.playerVy += CONFIG.gravity * dt;
          sim.playerX += sim.playerVx * dt;
          sim.playerY += sim.playerVy * dt;
          sim.playerFallRot += (sim.playerVx >= 0 ? 1 : -1) * 5.2 * dt;
          if (sim.playerY > CONFIG.worldH + 75) {
            triggerDeath('Knocked off your tower!');
          }
        }

        // Rapid-fire ability
        if (sim.rapidTimer > 0 && !sim.coopDowned && sim.playerStunTimer <= 0) {
          sim.rapidTimer = Math.max(0, sim.rapidTimer - dt);
          sim.rapidFireTick -= dt;
          if (sim.rapidFireTick <= 0) {
            sim.rapidFireTick = CONFIG.rapidFireInterval;
            const spread = (Math.random() - 0.5) * 0.08;
            const len = Math.min(Math.hypot(sim.dragVec.dx, sim.dragVec.dy), CONFIG.maxPullPx);
            const power = Math.max(0.58, len / CONFIG.maxPullPx);
            firePlayerArrow(sim.playerAngle + spread, power, 'none', true);
          }
        }

        // Periodic floating pickups (Apple, Maggi, Bomb) Ãƒ¢ââ€š¬ââ‚¬ guaranteed 2Ãƒ¢ââ€š¬ââ‚¬Å“3ÃƒÆ’ââ‚¬â€+ per wave!
        if (sim.waveClearTimer <= 0) {
          sim.pickupTimer -= dt;
          if (sim.pickupTimer <= 0 && sim.pickups.length < 4) {
            spawnPickupInternal();
            sim.pickupTimer = CONFIG.pickupMinInterval + Math.random() * (CONFIG.pickupMaxInterval - CONFIG.pickupMinInterval);
          }
        }

        // Update pickups: rise into frame Ãƒ¢ââ‚¬ ââ‚¬â„¢ hover 3Ãƒ¢ââ€š¬ââ‚¬Å“4 sec Ãƒ¢ââ‚¬ ââ‚¬â„¢ exit upward out of frame!
        for (let i = sim.pickups.length - 1; i >= 0; i--) {
          const pk = sim.pickups[i];
          pk.life += dt;
          pk.phase += dt * 3.4;
          const enterEnd = 0.75;
          const holdEnd = enterEnd + pk.holdDuration;
          pk.x += pk.vx * dt;

          if (pk.life < enterEnd) {
            const t = pk.life / enterEnd;
            const ease = 1 - Math.pow(1 - t, 3);
            pk.y = (CONFIG.worldH + 45) + (pk.baseY - (CONFIG.worldH + 45)) * ease;
          } else if (pk.life < holdEnd) {
            pk.y = pk.baseY + Math.sin(pk.phase) * 12;
          } else {
            const exitT = (pk.life - holdEnd) / 0.9;
            const easeIn = exitT * exitT;
            pk.y = pk.baseY - easeIn * (pk.baseY + 95);
          }

          if (pk.life >= pk.maxLife || pk.y < -80) {
            sim.pickups.splice(i, 1);
          }
        }

        // Smooth camera pan
        sim.camX += (sim.camTargetX - sim.camX) * Math.min(1, rawDt * 4.5);

        // Moving/bobbing enemy platforms (dynamic platforms!)
        for (const plat of sim.platforms) {
          if (plat.isPlayerTower || !plat.moveAmp || !plat.moveSpeed) continue;
          const prevY = plat.y;
          plat.y = (plat.baseY ?? plat.y) + Math.sin(sim.time * plat.moveSpeed + (plat.movePhase ?? 0)) * plat.moveAmp;
          const dy = plat.y - prevY;
          if (plat.ownerId) {
            const owner = sim.enemies.find((en) => en.id === plat.ownerId && !en.falling);
            if (owner) {
              owner.y += dy;
              owner.baseY = plat.y;
            }
          }
        }

        // Enemies update
        for (const e of sim.enemies) {
          if (e.hp <= 0) continue;
          e.hitFlash = Math.max(0, e.hitFlash - dt);
          e.slowTimer = Math.max(0, e.slowTimer - dt);
          if (!e.rig) e.rig = createRig();
          stepRig(e.rig, dt, e.vx, !e.falling && e.kind !== 'bat' && e.kind !== 'target');

          // Practice range bullseye targets bob smoothly and never attack
          if (e.kind === 'target') {
            e.bobPhase += dt * 1.9;
            e.y = Math.max(115, Math.min(CONFIG.worldH - 130, e.baseY + Math.sin(e.bobPhase) * 65));
            e.x += Math.cos(e.bobPhase * 0.7) * 28 * dt;
            continue;
          }

          // Healer ally restoration
          if (e.kind === 'healer' && !e.falling) {
            e.healTimer = (e.healTimer ?? 3.5) - dt;
            if (e.healTimer <= 0) {
              e.healTimer = 4.2;
              const wounded = sim.enemies.find((other) => other.id !== e.id && other.hp > 0 && other.hp < other.maxHp);
              if (wounded) {
                const heal = Math.round(14 + sim.wave * 2);
                wounded.hp = Math.min(wounded.maxHp, wounded.hp + heal);
                spawnBurst(wounded.x, wounded.y - 40, '#34D399', 10);
                spawnText(wounded.x, wounded.y - 78, `+${heal} HP`, '#34D399');
                sim.bolts.push({ x1: e.x, y1: e.y - 42, x2: wounded.x, y2: wounded.y - 42, life: 0.3, color: '#34D399' });
              }
            }
          }

          // Storm Wizard Boss teleport
          if (e.kind === 'boss' && e.bossType === 'wizard' && !e.falling) {
            e.teleportTimer = (e.teleportTimer ?? 5.0) - dt;
            if (e.teleportTimer <= 0) {
              e.teleportTimer = 4.8;
              const plat = sim.platforms.find((p) => p.ownerId === e.id);
              const newX = 620 + Math.random() * 320;
              const newY = 230 + Math.random() * 190;
              spawnBurst(e.x, e.y - 40, '#38BDF8', 18);
              e.x = newX;
              e.y = newY;
              e.baseY = newY;
              if (plat) {
                plat.x = newX - plat.w / 2;
                plat.baseX = plat.x;
                plat.y = newY;
                plat.baseY = newY;
                e.platX = plat.x;
              }
              spawnBurst(e.x, e.y - 40, '#A78BFA', 18);
              spawnText(e.x, e.y - 108, 'BLINK!', '#38BDF8', true);
            }
          }

          // Sniper laser telegraph
          if (e.kind === 'sniper' && !e.falling) {
            if (e.atkCooldown < 0.9 && e.atkCooldown > 0) {
              e.laserTimer = 0.25;
            } else {
              e.laserTimer = Math.max(0, (e.laserTimer ?? 0) - dt);
            }
          }

          // Falling off platform physics! (Also RING OUT if knocked past left/right screen bounds)
          if (e.falling) {
            e.vy += CONFIG.gravity * dt;
            e.x += e.vx * dt;
            e.y += e.vy * dt;
            e.fallRot += (e.vx >= 0 ? 1 : -1) * 5.6 * dt;
            if (e.y > CONFIG.worldH + 55 || e.x < -140 || e.x > CONFIG.worldW + 140) {
              killEnemy(e, false, true);
            }
            continue;
          }

          if (e.kind === 'bat') {
            e.bobPhase += dt * 3.1;
            e.y = Math.max(95, Math.min(CONFIG.worldH - 110, e.baseY + Math.sin(e.bobPhase) * 38 + Math.cos(e.bobPhase * 0.6) * 14));
            e.x += (Math.sin(e.bobPhase * 0.5) * 36 + e.vx) * dt;
            e.vx *= Math.pow(0.08, dt);
            // Prevent bats from ever getting knocked offscreen and soft-locking the wave!
            if (e.x < -80 || e.x > CONFIG.worldW + 80) {
              killEnemy(e, false, true);
              continue;
            }
            if (e.x < 310 && Math.abs(e.vx) < 80) e.x = 310;
            if (e.x > CONFIG.worldW - 55 && Math.abs(e.vx) < 80) e.x = CONFIG.worldW - 55;
          } else {
            // Horizontal knockback slide + friction
            e.x += e.vx * dt;
            if (Math.abs(e.vx) < 4) e.vx = 0;
            else {
              e.vx -= Math.sign(e.vx) * CONFIG.slideFriction * dt;
              if (Math.abs(e.vx) > 95 && Math.random() < 0.45) {
                sim.particles.push({
                  x: e.x,
                  y: e.y,
                  vx: -e.vx * 0.2,
                  vy: -20 - Math.random() * 22,
                  color: '#D6B98C',
                  life: 0.25,
                  maxLife: 0.25,
                  size: 2.8,
                  gravityScale: 0.1,
                });
              }
            }
            // Check platform edge fall-off!
            if (e.x < e.platX - 10 || e.x > e.platX + e.platW + 10) {
              e.falling = true;
              e.vy = -40;
              spawnText(e.x, e.y - 74, 'WHOA! Ãƒ°Ã…¸ââ‚¬â„¢Ã‚«', '#FACC15');
            }
          }

          // Long-lasting Ember Burn DoT + active flames!
          if (e.burnTicks > 0) {
            if (Math.random() < 0.62) {
              sim.particles.push({
                x: e.x + (Math.random() - 0.5) * 20,
                y: e.y - 20 - Math.random() * 44,
                vx: (Math.random() - 0.5) * 30,
                vy: -70 - Math.random() * 60,
                color: Math.random() > 0.35 ? '#F97316' : '#FACC15',
                life: 0.36 + Math.random() * 0.2,
                maxLife: 0.56,
                size: 3 + Math.random() * 3.8,
                gravityScale: -0.45,
              });
            }
            e.burnTimer -= dt;
            if (e.burnTimer <= 0) {
              e.burnTicks -= 1;
              e.burnTimer = CONFIG.spells.ember.burnInterval;
              if (!sim.isCoop || sim.netRole === 'host') {
                const burnDmgNow = getSpellEffectiveStats('ember', saveRef.current.spellLevels?.ember || 0).burnDmg;
                e.hp = Math.max(0, e.hp - burnDmgNow);
                e.hitFlash = 0.09;
                spawnText(e.x, e.y - 72, `-${burnDmgNow}🔥`, '#F97316');
                if (sim.isCoop && sim.netRole === 'host') {
                  netRef.current?.send({
                    type: 'coopDmg',
                    enemyId: e.id,
                    dmg: burnDmgNow,
                    hp: e.hp,
                    shieldHp: e.shieldHp,
                  });
                }
                if (e.hp <= 0) {
                  killEnemy(e, false);
                }
              }
            }
          }

          // Enemy attacks (intentionally imperfect AI accuracy so they miss too!)
          // In Co-op, ONLY the Host simulates enemy AI firing and broadcasts exact shots via coopEnemyFire.
          const frostFactorNow = getSpellEffectiveStats('frost', saveRef.current.spellLevels?.frost || 0).slowFactor;
          const speedScale = e.slowTimer > 0 ? frostFactorNow : 1;
          e.atkCooldown -= dt * speedScale;
          const canFireLocally = !sim.isCoop || sim.netRole === 'host';
          if (canFireLocally && e.atkCooldown <= 0 && e.hp > 0 && !sim.playerFalling) {
            e.atkCooldown = e.atkInterval + Math.random() * 0.9;
            const targetX = sim.isCoop
              ? nearestCoopTargetX(e.x, sim.playerX, sim.remotePlayer.x, sim.remotePlayer.hasState, sim.remotePlayer.hp, sim.playerHp)
              : sim.playerX;
            const dx = targetX - e.x;
            const dy = (sim.playerY - 42) - (e.y - 42);
            const flightT = Math.max(0.85, Math.min(1.6, Math.abs(dx) / 520));
            // Early waves have generous inaccuracy + occasional wild miss
            const baseInaccuracy = Math.max(58, 195 - (sim.wave - 1) * 18);
            const missChance = Math.max(0.14, 0.44 - (sim.wave - 1) * 0.04);
            const isWildMiss = Math.random() < missChance;
            const spreadMult = isWildMiss ? 1.85 : 1.0;
            const vx = dx / flightT + (Math.random() - 0.5) * baseInaccuracy * spreadMult;
            const vy = (dy - 0.5 * CONFIG.gravity * flightT * flightT) / flightT + (Math.random() - 0.5) * baseInaccuracy * spreadMult;
            e.drawAngle = Math.atan2(vy, vx);
            const sendCoopShot = (shot: { x: number; y: number; vx: number; vy: number; spell: string; dmg: number; isBombArrow?: boolean; isOrb?: boolean; color?: string }) => {
              if (sim.isCoop && sim.netRole === 'host') {
                netRef.current?.send({ type: 'coopEnemyFire', ...shot });
              }
            };

            if (e.kind === 'mage') {
              const orb = { x: e.x, y: e.y - 46, vx: e.x < CONFIG.worldW / 2 ? 155 : -155, vy: -30, dmg: 10 + sim.wave * 1.6, life: 0, color: '#38BDF8' };
              sim.orbs.push(orb);
              sendCoopShot({ x: orb.x, y: orb.y, vx: orb.vx, vy: orb.vy, spell: 'none', dmg: orb.dmg, isOrb: true, color: orb.color });
            } else if (e.kind === 'sniper') {
              const ang = Math.atan2(dy, dx);
              const spd = 820;
              const arr = { x: e.x, y: e.y - 46, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, owner: 'enemy' as const, spell: 'rail' as const, dmg: 14 + sim.wave * 2.0, life: 0, trail: [] };
              sim.arrows.push(arr);
              sendCoopShot({ x: arr.x, y: arr.y, vx: arr.vx, vy: arr.vy, spell: arr.spell, dmg: arr.dmg });
              e.laserTimer = 0;
            } else if (e.kind === 'bomber') {
              const arr = { x: e.x, y: e.y - 46, vx: vx * 0.94, vy: vy - 110, owner: 'enemy' as const, spell: 'ember' as const, dmg: 10 + sim.wave * 1.5, life: 0, trail: [], isBombArrow: true };
              sim.arrows.push(arr);
              sendCoopShot({ x: arr.x, y: arr.y, vx: arr.vx, vy: arr.vy, spell: arr.spell, dmg: arr.dmg, isBombArrow: true });
            } else if (e.kind === 'boss') {
              const enraged = e.hp < e.maxHp * 0.5;
              if (enraged) e.atkCooldown = Math.max(1.05, e.atkCooldown * 0.72);
              e.patternFlip = (e.patternFlip + 1) % 2;
              if (e.bossType === 'pyro' && e.patternFlip === 1) {
                const a1 = { x: e.x, y: e.y - 54, vx: vx * 0.95, vy: vy - 95, owner: 'enemy' as const, spell: 'ember' as const, dmg: 14 + sim.wave * 1.8, life: 0, trail: [], isBombArrow: true };
                const a2 = { x: e.x, y: e.y - 54, vx: vx * 1.06, vy: vy - 40, owner: 'enemy' as const, spell: 'ember' as const, dmg: 12 + sim.wave * 1.6, life: 0, trail: [] };
                sim.arrows.push(a1, a2);
                sendCoopShot({ x: a1.x, y: a1.y, vx: a1.vx, vy: a1.vy, spell: a1.spell, dmg: a1.dmg, isBombArrow: true });
                sendCoopShot({ x: a2.x, y: a2.y, vx: a2.vx, vy: a2.vy, spell: a2.spell, dmg: a2.dmg });
              } else if (e.bossType === 'wizard' && e.patternFlip === 1) {
                const dir = e.x < CONFIG.worldW / 2 ? 1 : -1;
                const o1 = { x: e.x, y: e.y - 72, vx: 155 * dir, vy: -90, dmg: 13 + sim.wave * 1.7, life: 0, color: '#38BDF8' };
                const o2 = { x: e.x, y: e.y - 30, vx: 155 * dir, vy: 55, dmg: 13 + sim.wave * 1.7, life: 0, color: '#A78BFA' };
                sim.orbs.push(o1, o2);
                sendCoopShot({ x: o1.x, y: o1.y, vx: o1.vx, vy: o1.vy, spell: 'none', dmg: o1.dmg, isOrb: true, color: o1.color });
                sendCoopShot({ x: o2.x, y: o2.y, vx: o2.vx, vy: o2.vy, spell: 'none', dmg: o2.dmg, isOrb: true, color: o2.color });
              } else if (e.patternFlip === 0) {
                const fan = enraged ? [-0.2, -0.1, 0, 0.1, 0.2] : [-0.12, 0, 0.12];
                fan.forEach((offset) => {
                  const ang = Math.atan2(vy, vx) + offset;
                  const spd = Math.hypot(vx, vy) * (enraged ? 1.08 : 1);
                  const arr = { x: e.x, y: e.y - 54, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, owner: 'enemy' as const, spell: (e.bossType === 'wizard' ? 'storm' : 'ember') as ActiveSpellId, dmg: 12 + sim.wave * 1.6, life: 0, trail: [] };
                  sim.arrows.push(arr);
                  sendCoopShot({ x: arr.x, y: arr.y, vx: arr.vx, vy: arr.vy, spell: arr.spell, dmg: arr.dmg });
                });
                if (enraged) spawnText(e.x, e.y - 120, 'ENRAGED!', '#FB7185', true);
              } else {
                const dir = e.x < CONFIG.worldW / 2 ? 1 : -1;
                const o1 = { x: e.x, y: e.y - 68, vx: 145 * dir, vy: -85, dmg: 13 + sim.wave * 1.7, life: 0, color: '#F97316' };
                const o2 = { x: e.x, y: e.y - 26, vx: 145 * dir, vy: 50, dmg: 13 + sim.wave * 1.7, life: 0, color: '#E11D48' };
                sim.orbs.push(o1, o2);
                sendCoopShot({ x: o1.x, y: o1.y, vx: o1.vx, vy: o1.vy, spell: 'none', dmg: o1.dmg, isOrb: true, color: o1.color });
                sendCoopShot({ x: o2.x, y: o2.y, vx: o2.vx, vy: o2.vy, spell: 'none', dmg: o2.dmg, isOrb: true, color: o2.color });
              }
            } else {
              const arr = { x: e.x, y: e.y - 44, vx, vy, owner: 'enemy' as const, spell: 'none' as const, dmg: 6 + sim.wave * 1.6, life: 0, trail: [] };
              sim.arrows.push(arr);
              sendCoopShot({ x: arr.x, y: arr.y, vx: arr.vx, vy: arr.vy, spell: arr.spell, dmg: arr.dmg });
            }
          }
        }

        // Homing orbs (in Co-op, each orb chases the nearest living teammate)
        for (let i = sim.orbs.length - 1; i >= 0; i--) {
          const o = sim.orbs[i];
          o.life += dt;
          const orbTargetX = sim.isCoop
            ? nearestCoopTargetX(o.x, sim.playerX, sim.remotePlayer.x, sim.remotePlayer.hasState, sim.remotePlayer.hp)
            : sim.playerX;
          const dx = orbTargetX - o.x;
          const dy = (sim.playerY - 40) - o.y;
          const d = Math.hypot(dx, dy) || 1;
          o.vx += (dx / d) * 215 * dt;
          o.vy += (dy / d) * 215 * dt;
          const sp = Math.hypot(o.vx, o.vy);
          if (sp > 235) { o.vx = (o.vx / sp) * 235; o.vy = (o.vy / sp) * 235; }
          o.x += o.vx * dt;
          o.y += o.vy * dt;

          const hitLocal = Math.hypot(sim.playerX - o.x, (sim.playerY - 40) - o.y) < 25;
          if (hitLocal) {
            damagePlayer(o.dmg, Math.sign(o.vx) || -1, 220);
            spawnBurst(o.x, o.y, o.color, 14);
            sim.orbs.splice(i, 1);
          } else if (o.life > 8) {
            sim.orbs.splice(i, 1);
          }
        }

        // Shifting wind (starts gently from Wave 2+, stronger on stormwind modifier) & combo decay
        if (!sim.isPvp && (sim.wave >= 2 || sim.isPractice)) {
          sim.windTimer -= dt;
          if (sim.windTimer <= 0) {
            sim.windTimer = sim.waveModifier === 'stormwind' ? 3.5 : 6.5 + Math.random() * 4.5;
            const maxWind = sim.waveModifier === 'stormwind' ? 185 : Math.min(115, 28 + sim.wave * 9);
            sim.windTarget = (Math.random() * 2 - 1) * maxWind;
          }
          sim.wind += (sim.windTarget - sim.wind) * Math.min(1, dt * 1.4);
        } else {
          sim.wind += (0 - sim.wind) * Math.min(1, dt * 2);
        }
        if (sim.comboTimer > 0) {
          sim.comboTimer -= dt;
          if (sim.comboTimer <= 0) sim.combo = 0;
        }

        stepArrows({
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
        });
        // In 2P Online PvP / Co-op mode: tight remote prediction + ~28Hz sync
        if (sim.isPvp) {
          const rp = sim.remotePlayer;
          if (rp.hasState) {
            rp.targetX += rp.vx * rawDt * 0.45;
            const kPos = 1 - Math.exp(-26 * rawDt);
            const kAng = 1 - Math.exp(-28 * rawDt);
            rp.x += (rp.targetX - rp.x) * kPos;
            rp.y += (rp.targetY - rp.y) * kPos;
            rp.angle += (rp.targetAngle - rp.angle) * kAng;
            rp.pullRatio += (rp.targetPullRatio - rp.pullRatio) * kAng;
          }
          sim.netSyncTimer += rawDt;
          if (sim.netSyncTimer >= 0.036) {
            sim.netSyncTimer = 0;
            netRef.current?.send({
              type: 'state',
              x: sim.playerX,
              y: sim.playerY,
              vx: sim.playerVx,
              angle: sim.playerAngle,
              hp: sim.playerHp,
              maxHp: sim.playerMaxHp,
              stamina: sim.playerStamina,
              maxStamina: sim.playerMaxStamina,
              armorLv: saveRef.current.levels.armor,
              walkPhase: sim.walkPhase,
              dragging: sim.dragging,
              pullRatio: sim.dragging ? Math.min(1, Math.hypot(sim.dragVec.dx, sim.dragVec.dy) / CONFIG.maxPullPx) : 0,
              activeSpell: sim.activeSpell,
              burning: sim.playerBurnTicks > 0,
              slowed: sim.playerSlowTimer > 0,
              side: sim.isCoop ? 'coop' : 'left',
              helmetId: saveRef.current.equipped?.helmet,
              capeId: saveRef.current.equipped?.cape,
              outfitId: saveRef.current.equipped?.outfit,
            });
          }
          sim.remotePlayer.hitFlash = Math.max(0, sim.remotePlayer.hitFlash - rawDt);
        }

        // Remove dead enemies AND their platforms immediately!
        sim.enemies = sim.enemies.filter((e) => e.hp > 0);
        if (!sim.isPvp || sim.isCoop) {
          const aliveEnemyIds = new Set(sim.enemies.map((e) => e.id));
          sim.platforms = sim.platforms.filter((p) => p.isPlayerTower || (p.ownerId !== undefined && aliveEnemyIds.has(p.ownerId)));
        }
        // In Co-op Center Defense, Host spawns the next varied pincer wave when all enemies fall
        if (sim.isCoop && sim.netRole === 'host' && sim.enemies.length === 0 && !sim.playerFalling) {
          sim.wave += 1;
          const w = sim.wave;
          const countPerSide = Math.min(2, 1 + Math.floor(w / 3));
          sim.waveBannerText = `CO-OP WAVE ${w}! +40🪙`;
          sim.waveBannerTimer = 2.2;
          sim.playerHp = Math.min(sim.playerMaxHp, sim.playerHp + 30);
          sim.playerStamina = sim.playerMaxStamina;
          updateSave((prev) => ({ ...prev, coins: prev.coins + 40 }));
          ArcherAudio.victory();
          // Spawn a helpful bonus pickup every wave right above the center tower
          const coopKinds: ('apple' | 'maggi' | 'shield' | 'berserk' | 'triple')[] = ['apple', 'maggi', 'shield', 'berserk', 'triple'];
          spawnPickupInternal(coopKinds[w % coopKinds.length]);

          const waveEnemies = buildCoopWave(w, CONFIG.worldW, CONFIG.playerPlatY, () => sim.enemyId++);
          for (const sn of waveEnemies) {
            sim.platforms.push({ x: sn.platX, y: sn.y, w: sn.platW, ownerId: sn.id });
            sim.enemies.push({
              id: sn.id, kind: sn.kind, x: sn.x, y: sn.y, vx: 0, vy: 0, baseY: sn.y,
              platX: sn.platX, platW: sn.platW, falling: false, fallRot: 0,
              hp: sn.hp, maxHp: sn.maxHp, shieldHp: sn.shieldHp, maxShieldHp: sn.shieldHp,
              atkCooldown: 1.7 + Math.random() * 0.8, atkInterval: sn.atkInterval,
              patternFlip: 0, drawAngle: sn.x < CONFIG.worldW / 2 ? -0.35 : Math.PI + 0.35,
              burnTicks: 0, burnTimer: 0, slowTimer: 0, hitFlash: 0, bobPhase: Math.random() * 6,
              hatColor: sn.hatColor, capeColor: sn.capeColor, stuckArrows: [],
            });
          }
          // Clear stale RTDB /events BEFORE broadcasting coopSync so DELETE never races with PUT!
          const net = netRef.current;
          if (net) {
            void net.clearEvents().then(() => {
              net.send({ type: 'coopSync', wave: w, enemies: waveEnemies });
            });
          }
        }
        if (!sim.isPvp && sim.enemyQueue.length > 0 && !sim.playerFalling) {
          // Waves 1Ãƒ¢ââ€š¬ââ‚¬Å“2: strictly one-by-one. Wave 3+: next spawns when an enemy dies OR drops below HP threshold.
          const maxActive = sim.wave <= 2 ? 1 : sim.wave <= 4 ? 2 : 3;
          const hpTriggerRatio = sim.wave <= 2 ? 0 : Math.min(0.6, 0.3 + (sim.wave - 3) * 0.12);
          const anyLowHp =
            hpTriggerRatio > 0 &&
            sim.enemies.some((e) => e.hp / Math.max(1, e.maxHp) <= hpTriggerRatio);

          if (sim.enemies.length === 0 || (sim.enemies.length < maxActive && anyLowHp)) {
            const nextEnemy = sim.enemyQueue.shift()!;
            if (nextEnemy.kind !== 'bat') {
              sim.platforms.push({ x: nextEnemy.platX, y: nextEnemy.y, w: nextEnemy.platW, ownerId: nextEnemy.id });
            }
            nextEnemy.atkCooldown = 2.0 + Math.random() * 0.8; // fair grace period on spawn
            sim.enemies.push(nextEnemy);
            spawnBurst(nextEnemy.x, nextEnemy.y - 40, nextEnemy.hatColor, 14, 150, 0.2);
            spawnText(nextEnemy.x, nextEnemy.y - 88, 'NEW CHALLENGER!', nextEnemy.hatColor);
          }
        }

        // Seamless wave transition once BOTH active & queued enemies are cleared
        if (!sim.isPvp && !sim.isPractice && sim.enemies.length === 0 && sim.enemyQueue.length === 0 && !sim.playerFalling) {
          if (sim.waveClearTimer <= 0) {
            sim.waveClearTimer = 1.65;
            sim.waveBannerText = `WAVE ${sim.wave} CLEARED!`;
            sim.waveBannerTimer = 1.6;
            if (sim.wave + 1 >= 5) unlockAchievement('wave_5');
            if (sim.wave + 1 >= 10) unlockAchievement('wave_10');
            // Gently heal + refill stamina + re-center player on tower
            sim.playerHp = Math.min(sim.playerMaxHp, sim.playerHp + 35);
            sim.playerStamina = sim.playerMaxStamina;
            sim.playerX = CONFIG.playerX;
            sim.playerVx = 0;
            spawnText(sim.playerX, sim.playerY - 102, '+35 HP Ãƒâ€šÃ‚· FULL STAMINA', '#4ADE80', true);
          } else {
            sim.waveClearTimer -= rawDt;
            if (sim.waveClearTimer <= 0) {
              sim.camX = 160;
              sim.camTargetX = 0;
              buildWave(sim.wave + 1);
            }
          }
        }

        // Throttled HUD snapshot
        sim.hudTimer += rawDt;
        if (sim.hudTimer >= 0.1) {
          sim.hudTimer = 0;
          const boss = sim.enemies.find((e) => e.kind === 'boss');
          setHud({
            hp: Math.round(sim.playerHp),
            maxHp: sim.playerMaxHp,
            stamina: Math.round(sim.playerStamina),
            maxStamina: sim.playerMaxStamina,
            armor: st.armor,
            wave: sim.wave,
            coins: saveRef.current.coins,
            kills: sim.kills,
            enemiesLeft: sim.enemies.length + sim.enemyQueue.length,
            activeSpell: sim.activeSpell,
            cdEmber: sim.cdEmber,
            cdFrost: sim.cdFrost,
            cdStorm: sim.cdStorm,
            cdChainsaw: sim.cdChainsaw,
            cdHook: sim.cdHook,
            cdVortex: sim.cdVortex,
            cdRail: sim.cdRail,
            cdCluster: sim.cdCluster,
            cdDash: sim.cdDash,
            cdRapid: sim.cdRapid,
            rapidActive: sim.rapidTimer,
            shieldReady: sim.playerShield,
            berserkTimer: sim.berserkTimer,
            tripleTimer: sim.tripleTimer,
            bossHp: boss ? Math.round(boss.hp) : 0,
            bossMaxHp: boss ? boss.maxHp : 0,
            bossName: boss?.bossName || '',
            waveBanner: sim.waveBannerTimer > 0 ? sim.waveBannerText : '',
            waveModifier: sim.waveModifier,
            isPractice: sim.isPractice,
            wind: Math.round(sim.wind),
            combo: sim.combo,
            isCoop: sim.isCoop,
            coopBosses: sim.coopBossesDefeated,
            coopRevives: sim.coopReviveTokens,
            coopDowned: sim.coopDowned,
          });
        }

      // Cap particles so heavy elemental fights stay locked at 60+ fps
      if (sim.particles.length > 140) {
        sim.particles.splice(0, sim.particles.length - 140);
      }

      // Ragdolls, particles, bolts, shockwaves, text
      for (let i = sim.ragdolls.length - 1; i >= 0; i--) {
        const p = sim.ragdolls[i];
        p.vy += CONFIG.gravity * 0.9 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.angle += p.va * dt;
        if (p.y > CONFIG.worldH + 80) sim.ragdolls.splice(i, 1);
      }
      for (let i = sim.particles.length - 1; i >= 0; i--) {
        const pt = sim.particles[i];
        pt.life -= dt;
        pt.vy += 300 * (pt.gravityScale ?? 1) * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.life <= 0) sim.particles.splice(i, 1);
      }
      for (let i = sim.waves.length - 1; i >= 0; i--) {
        const w = sim.waves[i];
        w.life -= rawDt;
        w.r += (w.maxR - w.r) * Math.min(1, rawDt * 12);
        if (w.life <= 0) sim.waves.splice(i, 1);
      }
      for (let i = sim.texts.length - 1; i >= 0; i--) {
        const tx = sim.texts[i];
        tx.life += rawDt;
        tx.y -= 32 * rawDt;
        if (tx.life >= tx.maxLife) sim.texts.splice(i, 1);
      }
      for (let i = sim.bolts.length - 1; i >= 0; i--) {
        sim.bolts[i].life -= rawDt;
        if (sim.bolts[i].life <= 0) sim.bolts.splice(i, 1);
      }
      // Update active latched hook tethers & physically reel enemies/player along the chain!
      for (let i = sim.tethers.length - 1; i >= 0; i--) {
        const th = sim.tethers[i];
        th.life -= rawDt;
        if (th.targetKind === 'enemy' && th.targetId !== undefined) {
          const e = sim.enemies.find((en) => en.id === th.targetId);
          if (!e || e.hp <= 0) { sim.tethers.splice(i, 1); continue; }
          const pullAccel = e.kind === 'boss' ? 420 : 980;
          const shooterX = th.from === 'player' ? sim.playerX : sim.remotePlayer.x;
          const pullDir = Math.sign(shooterX - e.x) || -1;
          e.vx += pullDir * pullAccel * dt;
        } else if (th.targetKind === 'player' && !sim.playerFalling) {
          sim.playerVx += 340 * dt;
        }
        if (th.life <= 0) sim.tethers.splice(i, 1);
      }
}
