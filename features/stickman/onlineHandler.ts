import { ArcherAudio } from '@/lib/archerAudio';
import { CONFIG, computeStats, type ActiveSpellId, type SaveData, type SpellId } from '@/lib/archerConfig';
import { impulseRig } from './physics';
import type { Enemy } from './types';
import type { DuelPacket, NetRole, ArcherNetSession } from './network';
import type { SimState } from './simState';

export interface HandleDuelPacketDeps {
  pkt: DuelPacket;
  role: NetRole;
  simRef: React.MutableRefObject<SimState>;
  netRef: React.MutableRefObject<ArcherNetSession | null>;
  saveRef: React.MutableRefObject<SaveData>;
  equalStatsRef: React.MutableRefObject<boolean>;
  updateSave: (updater: (prev: SaveData) => SaveData) => void;
  setPvpStyle: React.Dispatch<React.SetStateAction<'duel' | 'coop'>>;
  setEqualStats: React.Dispatch<React.SetStateAction<boolean>>;
  setPvpScore: React.Dispatch<React.SetStateAction<{ me: number; peer: number }>>;
  setLastDeathSummary: React.Dispatch<React.SetStateAction<any>>;
  setRematchReady: React.Dispatch<React.SetStateAction<boolean>>;
  setScreen: React.Dispatch<React.SetStateAction<any>>;
  unlockAchievement: (id: string) => void;
  launchPvpMatch: (role: NetRole, forceCoop?: boolean) => void;
}

/**
 * Handles all incoming Firebase RTDB packets for both 1v1 Online Duel and 2P Co-op Center Defense.
 */
export function handleDuelPacket(deps: HandleDuelPacketDeps): void {
  const {
    pkt,
    role,
    simRef,
    netRef,
    saveRef,
    equalStatsRef,
    updateSave,
    setPvpStyle,
    setEqualStats,
    setPvpScore,
    setLastDeathSummary,
    setRematchReady,
    setScreen,
    unlockAchievement,
    launchPvpMatch,
  } = deps;
  const getStats = (s: SaveData) => computeStats(s, simRef.current.isPvp && equalStatsRef.current);
        const sim = simRef.current;
        if (pkt.type === 'state') {
          // In Co-op both players stand together on the center tower Ãƒ¢ââ€š¬ââ‚¬ NEVER mirror!
          const shouldMirror = !sim.isCoop && pkt.side !== 'coop' && (pkt.side === 'left' || pkt.x < CONFIG.worldW / 2);
          // In Co-op, ignore stale non-coop left-tower coordinates so partner never floats off the center tower
          const rawX = sim.isCoop && pkt.side !== 'coop'
            ? CONFIG.worldW / 2 + (role === 'host' ? 42 : -42)
            : pkt.x;
          const nextX = shouldMirror ? CONFIG.worldW - rawX : rawX;
          const nextY = pkt.y;
          const nextAngle = shouldMirror ? Math.PI - pkt.angle : pkt.angle;
          const wasFirst = !sim.remotePlayer.hasState;
          sim.remotePlayer.hasState = true;
          sim.remotePlayer.targetX = nextX;
          sim.remotePlayer.targetY = nextY;
          sim.remotePlayer.targetAngle = nextAngle;
          sim.remotePlayer.targetPullRatio = pkt.pullRatio;
          if (wasFirst || Math.hypot(nextX - sim.remotePlayer.x, nextY - sim.remotePlayer.y) > 260) {
            // Snap on initial sync or big respawn/teleport
            sim.remotePlayer.x = nextX;
            sim.remotePlayer.y = nextY;
            sim.remotePlayer.angle = nextAngle;
            sim.remotePlayer.pullRatio = pkt.pullRatio;
          }
          sim.remotePlayer.vx = shouldMirror ? -pkt.vx : pkt.vx;
          sim.remotePlayer.hp = pkt.hp;
          sim.remotePlayer.maxHp = Math.max(1, pkt.maxHp);
          sim.remotePlayer.stamina = pkt.stamina;
          sim.remotePlayer.maxStamina = Math.max(1, pkt.maxStamina || CONFIG.playerBaseStamina);
          sim.remotePlayer.armorLv = pkt.armorLv;
          sim.remotePlayer.walkPhase = pkt.walkPhase;
          sim.remotePlayer.dragging = pkt.dragging;
          sim.remotePlayer.activeSpell = (pkt.activeSpell || 'none') as SpellId;
          sim.remotePlayer.burning = Boolean(pkt.burning);
          sim.remotePlayer.slowed = Boolean(pkt.slowed);
          if (pkt.helmetId) sim.remotePlayer.helmetId = pkt.helmetId;
          if (pkt.capeId) sim.remotePlayer.capeId = pkt.capeId;
          if (pkt.outfitId) sim.remotePlayer.outfitId = pkt.outfitId;
        } else if (pkt.type === 'fire') {
          const isCoopShot = sim.isCoop || pkt.side === 'coop';
          const shouldMirror = !isCoopShot && (pkt.side === 'left' || pkt.x < CONFIG.worldW / 2);
          sim.arrows.push({
            id: pkt.id,
            x: shouldMirror ? CONFIG.worldW - pkt.x : pkt.x,
            y: pkt.y,
            vx: shouldMirror ? -pkt.vx : pkt.vx,
            vy: pkt.vy,
            owner: isCoopShot ? 'partner' : 'enemy',
            spell: (pkt.spell || 'none') as SpellId,
            dmg: pkt.dmg,
            life: 0,
            trail: [],
          });
        } else if (pkt.type === 'hit') {
          if (sim.isCoop) return; // no friendly fire in Co-op Center Defense!
          if (typeof pkt.arrowId === 'number' && !sim.arrows.some((ar) => ar.owner === 'enemy' && ar.id === pkt.arrowId)) {
            // Arrow was already parried locally on defender's screen!
            return;
          }
          if (sim.dashTimer > 0) {
            sim.texts.push({ x: sim.playerX, y: sim.playerY - 92, text: 'DODGE!', color: '#E0F2FE', life: 0, maxLife: 0.9, big: false });
            return;
          }
          if (sim.playerShield && pkt.dmg > 0) {
            sim.playerShield = false;
            ArcherAudio.shieldBreak();
            sim.waves.push({ x: sim.playerX, y: sim.playerY - 40, r: 12, maxR: 72, color: '#38BDF8', life: 0.35 });
            sim.texts.push({ x: sim.playerX, y: sim.playerY - 96, text: 'SHIELD BLOCKED!', color: '#38BDF8', life: 0, maxLife: 1.0, big: true });
            return;
          }
          // Authoritative PvP hit received on defender Ãƒ¢ââ€š¬ââ‚¬ mirror knockback & apply armor reduction!
          const stNow = getStats(saveRef.current);
          const reduced = Math.max(4, Math.round(pkt.dmg - stNow.armor * 0.75));
          sim.playerHp = Math.max(0, sim.playerHp - reduced);
          sim.playerHitFlash = 0.22;
          sim.shake = pkt.isHead ? CONFIG.headshotShake : 7;
          // Mirror: opponent shoots right (+1) which hits us going left (-1); hook pulls us right (+1) toward them!
          const kbDir = pkt.spell === 'hook' ? 1 : -pkt.knockDir;
          if (pkt.spell !== 'hook') {
            sim.playerVx += kbDir * pkt.knockForce * CONFIG.playerKnockbackScale;
          }
          impulseRig(sim.playerRig, pkt.isHead ? 'head' : (pkt.oy ?? -40) > -22 ? 'legs' : 'body', kbDir, pkt.isHead ? 1.3 : 1);

          // Apply full elemental/mechanical PvP status effects on defender!
          if (pkt.spell === 'ember') {
            sim.playerBurnTicks = CONFIG.spells.ember.burnTicks;
            sim.playerBurnTimer = CONFIG.spells.ember.burnInterval;
            sim.texts.push({ x: sim.playerX, y: sim.playerY - 108, text: 'IGNITED! Ãƒ°Ã…¸ââ‚¬Ã‚¥', color: '#F97316', life: 0, maxLife: 1.0 });
          } else if (pkt.spell === 'frost') {
            sim.playerSlowTimer = CONFIG.spells.frost.slowSec;
            sim.texts.push({ x: sim.playerX, y: sim.playerY - 108, text: 'FROZEN! Ãƒ¢Ã‚ââ‚¬Å¾Ãƒ¯Ã‚¸Ã‚', color: '#38BDF8', life: 0, maxLife: 1.0 });
          } else if (pkt.spell === 'storm') {
            sim.playerStunTimer = 0.6;
            sim.dragging = false; // cancel active draw on shock!
            sim.bolts.push({ x1: sim.playerX - 22, y1: sim.playerY - 68, x2: sim.playerX + 22, y2: sim.playerY - 18, life: 0.3 });
            sim.texts.push({ x: sim.playerX, y: sim.playerY - 108, text: 'SHOCKED! Ãƒ¢Ã…¡Ã‚¡', color: '#FACC15', life: 0, maxLife: 1.0 });
          } else if (pkt.spell === 'chainsaw') {
            sim.playerBurnTicks = Math.max(sim.playerBurnTicks, 5);
            sim.playerBurnTimer = 0.5;
            sim.texts.push({ x: sim.playerX, y: sim.playerY - 108, text: 'SHRED! Ãƒ°Ã…¸Ã‚ªÃ…¡', color: '#F43F5E', life: 0, maxLife: 1.0 });
          } else if (pkt.spell === 'hook') {
            // Balanced PvP Hook: firm pull toward attacker without guaranteed instant ring-out!
            sim.playerVx = Math.max(sim.playerVx, 275);
            if (!sim.playerFalling) {
              sim.playerVy = -110;
              sim.playerGrounded = false;
            }
            sim.tethers.push({ from: 'remote', targetKind: 'player', life: 0.36, maxLife: 0.36 });
            sim.waves.push({ x: sim.playerX, y: sim.playerY - 40, r: 10, maxR: 58, color: '#38BDF8', life: 0.32 });
            sim.texts.push({ x: sim.playerX, y: sim.playerY - 108, text: 'HOOKED! Ãƒ°Ã…¸Ã‚ªÃ‚', color: '#7DD3FC', life: 0, maxLife: 1.0 });
          }
          const spellCol =
            pkt.spell && pkt.spell !== 'none' && pkt.spell in CONFIG.spells
              ? CONFIG.spells[pkt.spell as Exclude<SpellId, 'none'>].color
              : '#E11D48';
          sim.playerStuck.push({
            ox: -(pkt.ox ?? 0),
            oy: pkt.oy ?? -40,
            angle: Math.PI - (pkt.angle ?? 0),
            color: spellCol,
          });
          if (sim.playerStuck.length > 6) sim.playerStuck.shift();
          sim.texts.push({
            x: sim.playerX,
            y: sim.playerY - 88,
            text: pkt.isHead ? `HEADSHOT -${reduced}` : `-${reduced}`,
            color: pkt.isHead ? '#FACC15' : '#F87171',
            life: 0,
            maxLife: 1.0,
            big: pkt.isHead,
          });
          // Send updated real HP immediately back to attacker (with full visual flags)!
          netRef.current?.sendImmediateState({
            type: 'state',
            x: sim.playerX,
            y: sim.playerY,
            vx: sim.playerVx,
            angle: sim.playerAngle,
            hp: sim.playerHp,
            maxHp: sim.playerMaxHp,
            stamina: sim.playerStamina,
            maxStamina: sim.playerMaxStamina,
            armorLv: equalStatsRef.current ? 0 : saveRef.current.levels.armor,
            walkPhase: sim.walkPhase,
            dragging: sim.dragging,
            pullRatio: sim.dragging ? Math.min(1, Math.hypot(sim.dragVec.dx, sim.dragVec.dy) / CONFIG.maxPullPx) : 0,
            activeSpell: sim.activeSpell,
            burning: sim.playerBurnTicks > 0,
            slowed: sim.playerSlowTimer > 0,
            side: sim.isCoop ? 'coop' : 'left',
          });
          if (sim.playerHp <= 0) {
            const winner: NetRole = role === 'host' ? 'guest' : 'host';
            netRef.current?.send({ type: 'ko', winner, reason: 'Opponent defeated you!' });
            ArcherAudio.defeat();
            updateSave((prev) => ({ ...prev, pvpLosses: (prev.pvpLosses || 0) + 1 }));
            setPvpScore((s) => ({ ...s, peer: s.peer + 1 }));
            setLastDeathSummary({ wave: 1, kills: 0, reason: 'DEFEAT · Knocked out in duel!', isPvp: true, won: false });
            setRematchReady(true);
            sim.isPvp = false;
            sim.isCoop = false;
            sim.screen = 'home';
            setScreen('home');
          }
        } else if (pkt.type === 'parry') {
          // Remove opponent's arrow by exact ID (fallback to position if ID omitted)
          if (typeof pkt.id === 'number') {
            const idx = sim.arrows.findIndex((ar) => ar.owner === 'player' && ar.id === pkt.id);
            if (idx >= 0) { sim.arrows.splice(idx, 1); return; }
          }
          const mirroredX = sim.isCoop ? pkt.x : CONFIG.worldW - pkt.x;
          let bestIdx = -1;
          let bestD = 90;
          for (let i = 0; i < sim.arrows.length; i++) {
            const ar = sim.arrows[i];
            if (ar.owner !== 'player') continue;
            const d = Math.hypot(ar.x - mirroredX, ar.y - pkt.y);
            if (d < bestD) { bestD = d; bestIdx = i; }
          }
          if (bestIdx >= 0) sim.arrows.splice(bestIdx, 1);
        } else if (pkt.type === 'coopPickup') {
          const pIdx = sim.pickups.findIndex((pk) => pk.id === pkt.id);
          if (pIdx >= 0) sim.pickups.splice(pIdx, 1);
        } else if (pkt.type === 'pickup' && role === 'guest') {
          // Only mirror pickups in 1v1 Duel; in Co-op both players share center world coords!
          const mirrorP = !sim.isCoop;
          sim.pickups.push({
            id: pkt.id,
            kind: pkt.kind,
            x: mirrorP ? CONFIG.worldW - pkt.x : pkt.x,
            y: CONFIG.worldH + 45,
            baseY: pkt.targetY,
            vx: mirrorP ? -pkt.vx : pkt.vx,
            phase: 0,
            life: 0,
            maxLife: 0.75 + pkt.holdDuration + 0.9,
            holdDuration: pkt.holdDuration,
          });
        } else if (pkt.type === 'emote') {
          sim.emotes.push({ who: 'remote', text: pkt.emoji, life: 2.1, maxLife: 2.1 });
        } else if (pkt.type === 'ko') {
          const iWon = pkt.winner === role;
          if (iWon) {
            ArcherAudio.victory();
            updateSave((prev) => ({ ...prev, pvpWins: (prev.pvpWins || 0) + 1, coins: prev.coins + 60 }));
            setPvpScore((s) => ({ ...s, me: s.me + 1 }));
            unlockAchievement('pvp_win');
          } else {
            ArcherAudio.defeat();
            updateSave((prev) => ({ ...prev, pvpLosses: (prev.pvpLosses || 0) + 1 }));
            setPvpScore((s) => ({ ...s, peer: s.peer + 1 }));
          }
          setLastDeathSummary({
            wave: 1,
            kills: iWon ? 1 : 0,
            reason: iWon ? 'VICTORY! You won the duel! (+60Ãƒ°Ã…¸Ã‚ªââ€ž¢)' : pkt.reason,
            isPvp: true,
            won: iWon,
          });
          setRematchReady(true);
          sim.isPvp = false;
    sim.isCoop = false;
          sim.screen = 'home';
          setScreen('home');
        } else if (pkt.type === 'coopSync' && role === 'guest') {
          const wasCoop = sim.isCoop;
          sim.isCoop = true;
          sim.wave = pkt.wave;
          setPvpStyle('coop');
          sim.platforms = [{ x: CONFIG.worldW / 2 - 125, y: CONFIG.playerPlatY, w: 250, isPlayerTower: true }];
          // If Guest wasn't on the center tower yet (e.g. joined before /mode synced), place them on center tower!
          if (!wasCoop || Math.abs(sim.playerX - CONFIG.worldW / 2) > 135) {
            sim.playerX = CONFIG.worldW / 2 + 42;
            sim.playerY = CONFIG.playerPlatY;
            sim.playerVx = 0;
            sim.playerVy = 0;
            sim.playerFalling = false;
            sim.playerGrounded = true;
            netRef.current?.sendImmediateState({
              type: 'state',
              x: sim.playerX,
              y: sim.playerY,
              vx: 0,
              angle: sim.playerAngle,
              hp: sim.playerHp,
              maxHp: sim.playerMaxHp,
              stamina: sim.playerStamina,
              maxStamina: sim.playerMaxStamina,
              armorLv: equalStatsRef.current ? 0 : saveRef.current.levels.armor,
              walkPhase: sim.walkPhase,
              dragging: sim.dragging,
              pullRatio: 0,
              activeSpell: sim.activeSpell,
              burning: sim.playerBurnTicks > 0,
              slowed: sim.playerSlowTimer > 0,
              side: 'coop',
            });
          }
          sim.enemies = pkt.enemies.map((sn) => {
            sim.platforms.push({ x: sn.platX, y: sn.y, w: sn.platW, ownerId: sn.id });
            return {
              id: sn.id, kind: sn.kind, x: sn.x, y: sn.y, vx: 0, vy: 0, baseY: sn.y,
              platX: sn.platX, platW: sn.platW, falling: false, fallRot: 0,
              hp: sn.hp, maxHp: sn.maxHp, shieldHp: sn.shieldHp, maxShieldHp: sn.shieldHp,
              atkCooldown: 2.0 + Math.random() * 0.6, atkInterval: sn.atkInterval,
              patternFlip: 0, drawAngle: sn.x < CONFIG.worldW / 2 ? -0.35 : Math.PI + 0.35,
              burnTicks: 0, burnTimer: 0, slowTimer: 0, hitFlash: 0, bobPhase: Math.random() * 6,
              hatColor: sn.hatColor, capeColor: sn.capeColor, stuckArrows: [],
            };
          });
          if (pkt.wave > 1) {
            sim.playerHp = Math.min(sim.playerMaxHp, sim.playerHp + 30);
            sim.playerStamina = sim.playerMaxStamina;
            updateSave((prev) => ({ ...prev, coins: prev.coins + 40 }));
            ArcherAudio.victory();
            sim.waveBannerText = `CO-OP WAVE ${pkt.wave}! +40🪙`;
          } else {
            sim.waveBannerText = `CO-OP WAVE ${pkt.wave}!`;
          }
          sim.waveBannerTimer = 2.0;
        } else if (pkt.type === 'coopSpawn' && role === 'guest') {
          if (!sim.enemies.some((en) => en.id === pkt.id)) {
            sim.isCoop = true;
            sim.wave = pkt.wave;
            sim.platforms.push({ x: pkt.platX, y: pkt.y, w: pkt.platW, ownerId: pkt.id });
            sim.enemies.push({
              id: pkt.id, kind: pkt.kind, x: pkt.x, y: pkt.y, vx: 0, vy: 0, baseY: pkt.y,
              platX: pkt.platX, platW: pkt.platW, falling: false, fallRot: 0,
              hp: pkt.hp, maxHp: pkt.maxHp,
              shieldHp: pkt.kind === 'shield' ? 40 + pkt.wave * 10 : undefined,
              maxShieldHp: pkt.kind === 'shield' ? 40 + pkt.wave * 10 : undefined,
              atkCooldown: 2.0, atkInterval: pkt.atkInterval,
              patternFlip: 0, drawAngle: pkt.x < CONFIG.worldW / 2 ? -0.35 : Math.PI + 0.35,
              burnTicks: 0, burnTimer: 0, slowTimer: 0, hitFlash: 0, bobPhase: 0,
              hatColor: pkt.hatColor, capeColor: pkt.capeColor, stuckArrows: [],
            });
          }
        } else if (pkt.type === 'coopDmg') {
          const target = sim.enemies.find((en) => en.id === pkt.enemyId);
          if (target) {
            const wasAlive = target.hp > 0;
            target.hp = typeof pkt.hp === 'number' ? Math.max(0, Math.min(target.hp, pkt.hp)) : Math.max(0, target.hp - pkt.dmg);
            if (typeof pkt.shieldHp === 'number') target.shieldHp = Math.max(0, pkt.shieldHp);
            if (typeof pkt.burnTicks === 'number') {
              target.burnTicks = Math.max(target.burnTicks, pkt.burnTicks);
              target.burnTimer = CONFIG.spells.ember.burnInterval;
            }
            if (typeof pkt.slowTimer === 'number') {
              target.slowTimer = Math.max(target.slowTimer, pkt.slowTimer);
            }
            target.hitFlash = 0.16;
            if (pkt.dmg > 0) {
              sim.texts.push({ x: target.x, y: target.y - 76, text: `-${pkt.dmg}`, color: '#FCA5A5', life: 0, maxLife: 0.9, big: false });
              for (let pi = 0; pi < 8; pi++) {
                const pa = Math.random() * Math.PI * 2;
                const psp = 45 + Math.random() * 110;
                sim.particles.push({
                  x: target.x,
                  y: target.y - 42,
                  vx: Math.cos(pa) * psp,
                  vy: Math.sin(pa) * psp - 30,
                  color: '#FCA5A5',
                  life: 0.25 + Math.random() * 0.2,
                  maxLife: 0.45,
                  size: 2.2 + Math.random() * 2.2,
                  gravityScale: 0.7,
                });
              }
            }
            if (wasAlive && target.hp <= 0) {
              sim.kills += 1;
              const dir = target.x < CONFIG.worldW / 2 ? -1 : 1;
              sim.ragdolls.push(
                { x: target.x, y: target.y - 56, vx: dir * (65 + Math.random() * 75), vy: -185, angle: 0, va: 7 * dir, len: 10, color: target.hatColor, isHead: true },
                { x: target.x, y: target.y - 36, vx: dir * (40 + Math.random() * 65), vy: -135, angle: 0.2, va: -6, len: 24, color: '#0b080d' }
              );
              const shareReward = CONFIG.coinKillBase + sim.wave * CONFIG.coinKillPerWave;
              sim.texts.push({ x: target.x, y: target.y - 98, text: `+${shareReward}🪙`, color: '#FACC15', life: 0, maxLife: 1.0, big: false });
              updateSave((prev) => ({
                ...prev,
                coins: prev.coins + shareReward,
                bestWave: Math.max(prev.bestWave, sim.wave),
                bestKills: Math.max(prev.bestKills, sim.kills),
              }));
              ArcherAudio.upgrade();
            }
          }
        } else if (pkt.type === 'coopReady' && role === 'host') {
          if (sim.isCoop && sim.enemies.length > 0) {
            const snapshot = sim.enemies
              .filter((e): e is Enemy & { kind: Exclude<Enemy['kind'], 'target'> } => e.kind !== 'target')
              .map((e) => ({
                id: e.id,
                kind: e.kind,
                x: e.x,
                y: e.y,
                platX: e.platX,
                platW: e.platW,
                hp: e.hp,
                maxHp: e.maxHp,
                shieldHp: e.shieldHp,
                atkInterval: e.atkInterval,
                hatColor: e.hatColor,
                capeColor: e.capeColor,
              }));
            netRef.current?.send({ type: 'coopSync', wave: sim.wave, enemies: snapshot });
          }
        } else if (pkt.type === 'coopEnemyFire' && role === 'guest') {
          if (sim.isCoop) {
            // Rotate the closest enemy on that side so Guest sees the bow/aim telegraph
            let shooter = null as Enemy | null;
            let bestDist = 140;
            for (const en of sim.enemies) {
              const dist = Math.hypot(en.x - pkt.x, (en.y - 46) - pkt.y);
              if (dist < bestDist) {
                bestDist = dist;
                shooter = en;
              }
            }
            if (shooter) {
              shooter.drawAngle = Math.atan2(pkt.vy, pkt.vx);
              shooter.hitFlash = Math.max(shooter.hitFlash, 0.06);
            }
            if (pkt.isOrb) {
              sim.orbs.push({
                x: pkt.x,
                y: pkt.y,
                vx: pkt.vx,
                vy: pkt.vy,
                dmg: pkt.dmg,
                life: 0,
                color: pkt.color || '#38BDF8',
              });
            } else {
              sim.arrows.push({
                x: pkt.x,
                y: pkt.y,
                vx: pkt.vx,
                vy: pkt.vy,
                owner: 'enemy',
                spell: (pkt.spell as ActiveSpellId) || 'none',
                dmg: pkt.dmg,
                life: 0,
                trail: [],
                isBombArrow: pkt.isBombArrow,
              });
            }
          }
        } else if (pkt.type === 'coopRevive') {
          sim.coopReviveTokens = Math.max(0, pkt.tokens);
          sim.coopBossesDefeated = Math.max(sim.coopBossesDefeated, pkt.bosses);
          if (pkt.target === role) {
            sim.coopDowned = false;
            sim.playerHp = Math.max(1, Math.round(sim.playerMaxHp * 0.65));
            sim.playerStamina = sim.playerMaxStamina;
            sim.playerX = CONFIG.worldW / 2 + (role === 'host' ? -28 : 28);
            sim.playerY = CONFIG.playerPlatY;
            sim.playerVx = 0;
            sim.playerVy = 0;
            sim.playerFalling = false;
            sim.playerBurnTicks = 0;
            sim.playerSlowTimer = 0;
            sim.waveBannerText = 'REVIVED BY BOSS TOKEN! (65% HP)';
            sim.waveBannerTimer = 2.5;
            sim.texts.push({ x: sim.playerX, y: sim.playerY - 102, text: 'REVIVED! +65% HP', color: '#4ADE80', life: 0, maxLife: 1.4, big: true });
            ArcherAudio.upgrade();
          } else {
            sim.waveBannerText = 'PARTNER REVIVED!';
            sim.waveBannerTimer = 2.2;
          }
        } else if (pkt.type === 'coopKill') {
          const target = sim.enemies.find((en) => en.id === pkt.enemyId);
          if (target && target.hp > 0) {
            target.hp = 0;
            sim.kills += 1;
            if (target.kind === 'boss') {
              sim.coopBossesDefeated += 1;
              if (sim.coopBossesDefeated % 2 === 0) {
                sim.coopReviveTokens += 1;
                if (sim.coopDowned) {
                  sim.coopReviveTokens = Math.max(0, sim.coopReviveTokens - 1);
                  sim.coopDowned = false;
                  sim.playerHp = Math.max(1, Math.round(sim.playerMaxHp * 0.65));
                  sim.playerStamina = sim.playerMaxStamina;
                  sim.playerX = CONFIG.worldW / 2 + (role === 'host' ? -28 : 28);
                  sim.playerY = CONFIG.playerPlatY;
                  sim.playerFalling = false;
                  sim.waveBannerText = '2 BOSSES DOWN · REVIVED!';
                  sim.waveBannerTimer = 2.5;
                }
              }
            }
            const dir = target.x < CONFIG.worldW / 2 ? -1 : 1;
            sim.ragdolls.push(
              { x: target.x, y: target.y - 56, vx: dir * (70 + Math.random() * 80), vy: -195, angle: 0, va: 7 * dir, len: 10, color: target.hatColor, isHead: true },
              { x: target.x, y: target.y - 36, vx: dir * (45 + Math.random() * 70), vy: -145, angle: 0.2, va: -6, len: 24, color: '#0b080d' },
              { x: target.x - 6, y: target.y - 14, vx: -45 + Math.random() * 90, vy: -95, angle: -0.4, va: 8, len: 22, color: '#0b080d' },
              { x: target.x + 6, y: target.y - 14, vx: 50 + Math.random() * 80, vy: -110, angle: 0.5, va: -9, len: 22, color: '#0b080d' }
            );
            for (let pi = 0; pi < 14; pi++) {
              const pa = Math.random() * Math.PI * 2;
              const psp = 60 + Math.random() * 170;
              sim.particles.push({
                x: target.x,
                y: target.y - 36,
                vx: Math.cos(pa) * psp,
                vy: Math.sin(pa) * psp - 45,
                color: target.hatColor,
                life: 0.4 + Math.random() * 0.35,
                maxLife: 0.75,
                size: 2.5 + Math.random() * 3.2,
                gravityScale: 0.9,
              });
            }
            const shareReward = CONFIG.coinKillBase + sim.wave * CONFIG.coinKillPerWave;
            sim.texts.push({ x: target.x, y: target.y - 98, text: `+${shareReward}Ãƒ°Ã…¸Ã‚ªââ€ž¢`, color: '#FACC15', life: 0, maxLife: 1.0, big: false });
            updateSave((prev) => ({
              ...prev,
              coins: prev.coins + shareReward,
              bestWave: Math.max(prev.bestWave, sim.wave),
              bestKills: Math.max(prev.bestKills, sim.kills),
            }));
            ArcherAudio.upgrade();
          }
        } else if (pkt.type === 'coopOver') {
          ArcherAudio.defeat();
          setLastDeathSummary({
            wave: pkt.wave,
            kills: pkt.kills,
            reason: pkt.reason,
            isPvp: true,
            won: false,
          });
          setRematchReady(true);
          sim.isPvp = false;
          sim.isCoop = false;
          sim.screen = 'home';
          setScreen('home');
        } else if (pkt.type === 'rematch') {
          if (!sim.isPvp && sim.screen !== 'home') return;
          if (typeof pkt.equalStats === 'boolean') {
            if (netRef.current) netRef.current.equalStats = pkt.equalStats;
            equalStatsRef.current = pkt.equalStats;
            setEqualStats(pkt.equalStats);
          }
          if (typeof pkt.coop === 'boolean') setPvpStyle(pkt.coop ? 'coop' : 'duel');
          setRematchReady(false);
          launchPvpMatch(role, pkt.coop);
        }
}