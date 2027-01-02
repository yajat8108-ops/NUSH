import { ArcherAudio } from '@/lib/archerAudio';
import { CONFIG, WAVE_MODIFIERS, computeStats, getSpellEffectiveStats, type ActiveSpellId, type SaveData, type SpellId, type WaveModifier } from '@/lib/archerConfig';
import { createRig, impulseRig } from './physics';
import type { Enemy } from './types';
import type { ArcherNetSession, NetRole } from './network';
import type { SimState } from './simState';

export interface SimCombatDeps {
  simRef: React.MutableRefObject<SimState>;
  saveRef: React.MutableRefObject<SaveData>;
  netRef: React.MutableRefObject<ArcherNetSession | null>;
  equalStatsRef: React.MutableRefObject<boolean>;
  updateSave: (updater: (prev: SaveData) => SaveData) => void;
  unlockAchievement: (id: string) => void;
  advanceChallenge: (id: string, delta: number) => void;
  setLastDeathSummary: React.Dispatch<React.SetStateAction<any>>;
  setRematchReady: React.Dispatch<React.SetStateAction<boolean>>;
  setPvpScore: React.Dispatch<React.SetStateAction<{ me: number; peer: number }>>;
  setScreen: React.Dispatch<React.SetStateAction<any>>;
  getStats: (save: SaveData) => ReturnType<typeof computeStats>;
  getSpellLvl: (sp: ActiveSpellId) => number;
}

/**
 * Creates combat, VFX, kill, death, and explosion helpers bound to the active simulation refs.
 */
export function createSimCombatHelpers(deps: SimCombatDeps) {
  const {
    simRef,
    saveRef,
    netRef,
    updateSave,
    unlockAchievement,
    advanceChallenge,
    setLastDeathSummary,
    setRematchReady,
    setPvpScore,
    setScreen,
    getStats,
    getSpellLvl,
  } = deps;

    const spawnBurst = (x: number, y: number, color: string, count = 12, speed = 190, gravScale = 1) => {
      const sim = simRef.current;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 55 + Math.random() * speed;
        sim.particles.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 45,
          color,
          life: 0.4 + Math.random() * 0.4,
          maxLife: 0.8,
          size: 2.4 + Math.random() * 3.5,
          gravityScale: gravScale,
        });
      }
    };

    const spawnText = (x: number, y: number, text: string, color: string, big = false) => {
      simRef.current.texts.push({ x, y, text, color, life: 0, maxLife: big ? 1.35 : 1.0, big });
    };

    const spawnRagdoll = (e: Enemy) => {
      const sim = simRef.current;
      const dir = e.vx >= 0 ? 1 : -1;
      sim.ragdolls.push(
        { x: e.x, y: e.y - 56, vx: dir * (70 + Math.random() * 90), vy: -195, angle: 0, va: 7 * dir, len: 10, color: e.hatColor, isHead: true },
        { x: e.x, y: e.y - 36, vx: dir * (50 + Math.random() * 75), vy: -145, angle: 0.2, va: -6, len: 24, color: '#0b080d' },
        { x: e.x - 6, y: e.y - 14, vx: -45 + Math.random() * 95, vy: -95, angle: -0.4, va: 8, len: 22, color: '#0b080d' },
        { x: e.x + 6, y: e.y - 14, vx: 55 + Math.random() * 85, vy: -110, angle: 0.5, va: -9, len: 22, color: '#0b080d' }
      );
    };

    const killEnemy = (e: Enemy, wasHeadshot: boolean, wasFallKo = false) => {
      e.hp = 0;
      const sim = simRef.current;
      if (sim.isCoop) {
        netRef.current?.send({ type: 'coopKill', enemyId: e.id });
      }
      ArcherAudio.upgrade();
      spawnRagdoll(e);
      sim.kills += 1;
      const st = getStats(saveRef.current);
      const comboBonus = Math.min(0.6, sim.combo * 0.08);
      const baseReward =
        CONFIG.coinKillBase +
        sim.wave * CONFIG.coinKillPerWave +
        (wasHeadshot ? CONFIG.coinHeadshotBonus : 0) +
        (wasFallKo ? CONFIG.coinFallKoBonus : 0) +
        (e.kind === 'boss' ? CONFIG.coinBossBonus : 0);
      const modMult = WAVE_MODIFIERS[sim.waveModifier].coinMult;
      const reward = Math.round(baseReward * st.bountyMult * (1 + comboBonus) * modMult);
      unlockAchievement('first_blood');
      advanceChallenge('kills_8', 1);
      if (e.kind === 'boss') {
        unlockAchievement('boss_1');
        updateSave((prev) => ({ ...prev, totalBosses: (prev.totalBosses || 0) + 1 }));
        if (sim.isCoop) {
          sim.coopBossesDefeated += 1;
          if (sim.coopBossesDefeated % 2 === 0) {
            sim.coopReviveTokens += 1;
            const partnerDown = sim.remotePlayer.hasState && sim.remotePlayer.hp <= 0;
            if (partnerDown) {
              sim.coopReviveTokens = Math.max(0, sim.coopReviveTokens - 1);
              const partnerRole: NetRole = sim.netRole === 'host' ? 'guest' : 'host';
              netRef.current?.send({
                type: 'coopRevive',
                target: partnerRole,
                tokens: sim.coopReviveTokens,
                bosses: sim.coopBossesDefeated,
              });
              sim.waveBannerText = '2 BOSSES DOWN · PARTNER REVIVED!';
              sim.waveBannerTimer = 2.6;
              spawnText(sim.remotePlayer.x, sim.remotePlayer.y - 102, 'REVIVED! (2 BOSSES)', '#4ADE80', true);
            } else {
              sim.waveBannerText = `2 BOSSES DOWN · +1 REVIVE TOKEN (${sim.coopReviveTokens})`;
              sim.waveBannerTimer = 2.6;
              spawnText(sim.playerX, sim.playerY - 108, '+1 REVIVE TOKEN!', '#4ADE80', true);
            }
          } else {
            sim.waveBannerText = `BOSS ${sim.coopBossesDefeated % 2}/2 TOWARD REVIVE TOKEN`;
            sim.waveBannerTimer = 2.2;
          }
        }
      }

      if (wasFallKo) {
        spawnText(e.x, Math.min(CONFIG.worldH - 40, e.y - 30), `RING OUT! +${reward}🪙`, '#FACC15', true);
      } else {
        spawnText(e.x, e.y - 98, `+${reward}🪙`, '#FACC15');
      }

      updateSave((prev) => ({
        ...prev,
        coins: prev.coins + reward,
        bestWave: Math.max(prev.bestWave, sim.wave),
        bestKills: Math.max(prev.bestKills, sim.kills),
      }));
    };

    const triggerDeath = (reason: string) => {
      const sim = simRef.current;
      ArcherAudio.error();
      if (sim.isPvp) {
        if (sim.isCoop) {
          const partnerAlive = sim.remotePlayer.hasState && sim.remotePlayer.hp > 0;
          if (partnerAlive && sim.coopReviveTokens > 0) {
            sim.coopReviveTokens -= 1;
            sim.coopDowned = false;
            sim.playerHp = Math.max(1, Math.round(sim.playerMaxHp * 0.65));
            sim.playerStamina = sim.playerMaxStamina;
            sim.playerX = CONFIG.worldW / 2 + (sim.netRole === 'host' ? -28 : 28);
            sim.playerY = CONFIG.playerPlatY;
            sim.playerVx = 0;
            sim.playerVy = 0;
            sim.playerFalling = false;
            sim.playerBurnTicks = 0;
            sim.playerSlowTimer = 0;
            netRef.current?.send({
              type: 'coopRevive',
              target: sim.netRole as NetRole,
              tokens: sim.coopReviveTokens,
              bosses: sim.coopBossesDefeated,
            });
            sim.waveBannerText = `REVIVE TOKEN USED! (65% HP · ${sim.coopReviveTokens} left)`;
            sim.waveBannerTimer = 2.4;
            spawnText(sim.playerX, sim.playerY - 98, 'REVIVED! +65% HP', '#4ADE80', true);
            ArcherAudio.upgrade();
            return;
          }
          if (partnerAlive) {
            sim.coopDowned = true;
            sim.playerHp = 0;
            sim.playerVx = 0;
            sim.playerVy = 0;
            sim.playerFalling = false;
            sim.playerX = CONFIG.worldW / 2 + (sim.netRole === 'host' ? -28 : 28);
            sim.playerY = CONFIG.playerPlatY;
            sim.waveBannerText = `DOWNED · DEFEAT ${2 - (sim.coopBossesDefeated % 2)} BOSS(ES) TO REVIVE!`;
            sim.waveBannerTimer = 3.0;
            spawnText(sim.playerX, sim.playerY - 98, 'DOWNED!', '#FB7185', true);
            return;
          }
          const msg = `Co-op ended on Wave ${sim.wave} (${sim.kills} kills) — ${reason}`;
          netRef.current?.send({ type: 'coopOver', wave: sim.wave, kills: sim.kills, reason: msg });
          setLastDeathSummary({
            wave: sim.wave,
            kills: sim.kills,
            reason: msg,
            isPvp: true,
            won: false,
          });
          setRematchReady(true);
          sim.isPvp = false;
          sim.isCoop = false;
          sim.screen = 'home';
          setScreen('home');
          return;
        }
        const winner: NetRole = sim.netRole === 'host' ? 'guest' : 'host';
        netRef.current?.send({ type: 'ko', winner, reason: 'Opponent knocked you out!' });
        ArcherAudio.defeat();
        updateSave((prev) => ({ ...prev, pvpLosses: (prev.pvpLosses || 0) + 1 }));
        setPvpScore((s) => ({ ...s, peer: s.peer + 1 }));
        setLastDeathSummary({
          wave: 1,
          kills: 0,
          reason: `DEFEAT · ${reason}`,
          isPvp: true,
          won: false,
        });
        setRematchReady(true);
        sim.isPvp = false;
        sim.isCoop = false;
        sim.screen = 'home';
        setScreen('home');
        return;
      }
      setLastDeathSummary({
        wave: sim.wave,
        kills: sim.kills,
        reason,
        shots: sim.runShots,
        hits: sim.runHits,
        headshots: sim.runHeadshots,
        deflects: sim.runDeflects,
        bestCombo: sim.runBestCombo,
        damageDealt: sim.runDamage,
      });
      updateSave((prev) => ({
        ...prev,
        bestWave: Math.max(prev.bestWave, sim.wave),
        bestKills: Math.max(prev.bestKills, sim.kills),
        bestCombo: Math.max(prev.bestCombo || 0, sim.runBestCombo),
      }));
      sim.screen = 'home';
      setScreen('home');
    };

    const firePlayerArrow = (angle: number, power: number, spellOverride?: SpellId, freeStamina = false) => {
      const sim = simRef.current;
      const st = getStats(saveRef.current);
      if (!freeStamina) {
        if (sim.playerStamina < CONFIG.playerShotStaminaCost * 0.5) {
          spawnText(sim.playerX, sim.playerY - 96, 'LOW STAMINA!', '#60A5FA');
          ArcherAudio.error();
          return;
        }
        sim.playerStamina = Math.max(0, sim.playerStamina - CONFIG.playerShotStaminaCost * (0.65 + power * 0.35));
      }

      // Fatigue scaling when stamina is below 40%
      const stamRatio = sim.playerStamina / Math.max(1, sim.playerMaxStamina);
      const fatigueT = Math.max(0, Math.min(1, stamRatio / 0.4));
      const speedFatigue = 0.48 + 0.52 * fatigueT;
      const dmgFatigue = 0.45 + 0.55 * fatigueT;
      const sp = spellOverride ?? sim.activeSpell;
      const speed = (CONFIG.minSpeed + power * (CONFIG.maxSpeed - CONFIG.minSpeed)) * st.speedMult * speedFatigue;

      let dmg = st.dmg * dmgFatigue * (sim.berserkTimer > 0 ? 2 : 1);
      if (sp !== 'none') {
        const spEff = getSpellEffectiveStats(sp, getSpellLvl(sp));
        dmg *= spEff.dmgMult * st.spellMult;
        const cd = spEff.cooldown * st.cdMult;
        if (sp === 'ember') sim.cdEmber = cd;
        else if (sp === 'frost') sim.cdFrost = cd;
        else if (sp === 'storm') sim.cdStorm = cd;
        else if (sp === 'chainsaw') sim.cdChainsaw = cd;
        else if (sp === 'hook') sim.cdHook = cd;
        else if (sp === 'vortex') sim.cdVortex = cd;
        else if (sp === 'rail') sim.cdRail = cd;
        else if (sp === 'cluster') sim.cdCluster = cd;
      }

      if (spellOverride === undefined && sp !== 'none') {
        sim.activeSpell = 'none';
      }

      // Slight bow recoil slide on player
      if (!sim.playerFalling && sim.playerGrounded) {
        sim.playerVx -= Math.cos(angle) * (28 + power * 26) * st.recoilMult;
      }

      const railMult = sp === 'rail' ? 1.55 : 1;
      const shotCount = sim.tripleTimer > 0 && sp !== 'rail' ? 3 : 1;
      const spreadAngles = shotCount === 3 ? [-0.09, 0, 0.09] : [0];
      ArcherAudio.bowRelease(power, sp);
      for (const off of spreadAngles) {
        const a = angle + off;
        sim.runShots += 1;
        const arrowId = sim.enemyId++;
        const arrowPkt = {
          id: arrowId,
          x: sim.playerX,
          y: sim.playerY - 46,
          vx: Math.cos(a) * speed * railMult,
          vy: Math.sin(a) * speed * railMult,
          spell: sp,
          dmg: shotCount === 3 ? dmg * 0.78 : dmg,
        };
        sim.arrows.push({
          ...arrowPkt,
          owner: 'player',
          life: 0,
          trail: [],
        });
        if (sim.isPvp) {
          netRef.current?.send({ type: 'fire', ...arrowPkt, side: sim.isCoop ? 'coop' : 'left' });
        }
      }

      // Volley (Multi-Shot) perk: chance to loose a bonus twin arrow at a slight spread!
        if (!freeStamina && st.volleyChance > 0 && Math.random() < st.volleyChance) {
        const spread = (Math.random() < 0.5 ? -1 : 1) * 0.045;
        const vAng = angle + spread;
        sim.runShots += 1;
        const volleyPkt = {
          id: sim.enemyId++,
          x: sim.playerX,
          y: sim.playerY - 48,
          vx: Math.cos(vAng) * speed * 0.96,
          vy: Math.sin(vAng) * speed * 0.96,
          spell: 'none' as SpellId,
          dmg: dmg * 0.72,
        };
        sim.arrows.push({
          ...volleyPkt,
          owner: 'player',
          life: 0,
          trail: [],
        });
        if (sim.isPvp) {
          netRef.current?.send({ type: 'fire', ...volleyPkt, side: sim.isCoop ? 'coop' : 'left' });
        }
        sim.texts.push({ x: sim.playerX + 18, y: sim.playerY - 82, text: 'VOLLEY!', color: '#34D399', life: 0, maxLife: 0.75 });
      }
    };

    const damageEnemy = (
      e: Enemy,
      rawDmg: number,
      isHead: boolean,
      spell: SpellId,
      ox: number,
      oy: number,
      angle: number,
      arrowVx = 500
    ) => {
      if (e.hp <= 0) return;
      const sim = simRef.current;
      const rawD = Math.max(1, Math.round(rawDmg));
      let d = rawD;
      // Armor absorbs damage first (unless headshot bypasses slightly!)
      if (!isHead && (e.armorHp ?? 0) > 0) {
        const armorPool = e.armorHp ?? 0;
        const absorbed = Math.min(armorPool, Math.round(rawD * 0.85));
        e.armorHp = Math.max(0, armorPool - absorbed);
        d = Math.max(0, rawD - absorbed);
        spawnBurst(e.x, e.y - 42, '#FACC15', 8);
        if (e.armorHp === 0) {
          spawnText(e.x, e.y - 114, 'ARMOR BROKEN! Ãƒ°Ã…¸ââ‚¬ºÃ‚¡Ãƒ¯Ã‚¸Ã‚', '#FACC15', true);
          spawnBurst(e.x, e.y - 42, '#D6B98C', 18);
        } else if (d === 0) {
          spawnText(e.x, e.y - 76, `Ãƒ°Ã…¸ââ‚¬ºÃ‚¡ -${absorbed}`, '#FDE68A');
        }
      }
      e.hp = Math.max(0, e.hp - d);
      sim.runDamage += d;
      if (isHead) {
        sim.runHeadshots += 1;
        advanceChallenge('hs_3', 1);
        updateSave((prev) => ({ ...prev, totalHeadshots: (prev.totalHeadshots || 0) + 1 }));
        if ((saveRef.current.totalHeadshots || 0) + 1 >= 10) unlockAchievement('headshot_10');
      }
      e.hitFlash = 0.16;
      e.stuckArrows.push({
        ox: Math.max(-14, Math.min(14, ox)),
        oy: Math.max(-68, Math.min(-6, oy)),
        angle,
        color: spell === 'none' ? '#D6B98C' : CONFIG.spells[spell].color,
      });
      if (e.stuckArrows.length > 7) e.stuckArrows.shift();

      // Knockback sliding impulse! (Smaller on bosses, boosted by Knockback + Spell upgrades)
      const stNow = getStats(saveRef.current);
      const spEff = spell === 'none' ? null : getSpellEffectiveStats(spell, getSpellLvl(spell));
      const hookPullDir = Math.sign(sim.playerX - e.x) || -1;
      const kbBase =
        spell === 'none' ? (isHead ? 260 : 175) : spell === 'hook' ? Math.abs(spEff!.pullVx) : spEff!.knockback;
      const dir = spell === 'hook' ? hookPullDir : arrowVx >= 0 ? 1 : -1;
      const bossFactor = e.kind === 'boss' ? 0.35 : 1;
      e.vx += dir * kbBase * CONFIG.enemyKnockbackScale * bossFactor * stNow.knockMult;

      // Combo streak tracking
      sim.combo += 1;
      sim.comboTimer = 5.5;
      if (sim.combo > sim.runBestCombo) sim.runBestCombo = sim.combo;
      if (sim.combo >= 5) unlockAchievement('combo_5');
      if (sim.combo === 2) spawnText(e.x, e.y - 122, 'DOUBLE!', '#34D399', false);
      else if (sim.combo === 3) spawnText(e.x, e.y - 122, 'TRIPLE! 3ÃƒÆ’ââ‚¬â€', '#34D399', true);
      else if (sim.combo === 4) spawnText(e.x, e.y - 122, 'SPREE! 4ÃƒÆ’ââ‚¬â€', '#FACC15', true);
      else if (sim.combo >= 5) spawnText(e.x, e.y - 126, `UNSTOPPABLE! ${sim.combo}ÃƒÆ’ââ‚¬â€`, '#FB7185', true);

      // Spring-ragdoll impulse on enemy hit!
      if (!e.rig) e.rig = createRig();
      impulseRig(e.rig, isHead ? 'head' : oy > -22 ? 'legs' : 'body', dir, isHead ? 1.35 : 1);

      sim.shake = isHead ? CONFIG.headshotShake : CONFIG.bodyShake;
      if (isHead) {
        sim.slowMoTimer = CONFIG.headshotSlowMoSec;
        sim.hitstop = 0.042;
        spawnText(e.x, e.y - 88, `HEADSHOT -${d}`, '#FACC15', true);
        spawnBurst(e.x, e.y - 60, '#FACC15', 18);
      } else {
        spawnText(e.x, e.y - 76, `-${d}`, '#FCA5A5');
        spawnBurst(e.x, e.y - 38, spell === 'none' ? '#D6B98C' : CONFIG.spells[spell].color, 11);
      }

      if (spell === 'ember') {
        const eff = getSpellEffectiveStats('ember', getSpellLvl('ember'));
        e.burnTicks = eff.burnTicks;
        e.burnTimer = CONFIG.spells.ember.burnInterval;
        spawnBurst(e.x, e.y - 42, '#F97316', 18, 160, -0.35);
        spawnText(e.x, e.y - 104, 'IGNITED! Ãƒ°Ã…¸ââ‚¬Ã‚¥', '#F97316');
      } else if (spell === 'frost') {
        const eff = getSpellEffectiveStats('frost', getSpellLvl('frost'));
        e.slowTimer = eff.slowSec;
      } else if (spell === 'storm') {
        const eff = getSpellEffectiveStats('storm', getSpellLvl('storm'));
        sim.enemies.forEach((other) => {
          if (other.id === e.id || other.hp <= 0) return;
          if (Math.hypot(other.x - e.x, other.y - e.y) <= eff.chainRange) {
            const chainDmg = Math.round(d * eff.chainMult);
            other.hp = Math.max(0, other.hp - chainDmg);
            other.hitFlash = 0.16;
            other.vx += (other.x >= e.x ? 1 : -1) * 180;
            sim.bolts.push({ x1: e.x, y1: e.y - 40, x2: other.x, y2: other.y - 40, life: 0.28 });
            spawnText(other.x, other.y - 76, `⚡ -${chainDmg}`, '#FACC15');
            if (sim.isCoop && chainDmg > 0) {
              netRef.current?.send({ type: 'coopDmg', enemyId: other.id, dmg: chainDmg, hp: other.hp, shieldHp: other.shieldHp });
            }
            if (other.hp <= 0) killEnemy(other, false);
          }
        });
      } else if (spell === 'hook') {
        const eff = getSpellEffectiveStats('hook', getSpellLvl('hook'));
        e.atkCooldown += 1.8;
        if (!e.falling && e.kind !== 'bat') {
          const pullSign = Math.sign(sim.playerX - e.x) || -1;
          const pullMag = e.kind === 'boss' ? 240 : Math.abs(eff.pullVx);
          e.vx = pullSign * Math.max(Math.abs(e.vx), pullMag);
          if (e.kind !== 'boss') {
            e.vy = -140;
            e.y -= 6;
          }
        }
        spawnBurst(e.x, e.y - 40, '#38BDF8', 22, 220, 0.15);
        sim.waves.push({ x: e.x, y: e.y - 40, r: 10, maxR: 72, color: '#38BDF8', life: 0.36 });
        spawnText(e.x, e.y - 98, 'YANKED! 🪝', '#7DD3FC', true);
        sim.tethers.push({ from: 'player', targetKind: 'enemy', targetId: e.id, life: 0.65, maxLife: 0.65 });
      } else if (spell === 'chainsaw') {
        const eff = getSpellEffectiveStats('chainsaw', getSpellLvl('chainsaw'));
        e.burnTicks = Math.max(e.burnTicks, eff.bleedTicks);
        e.burnTimer = 0.5;
        spawnBurst(e.x, e.y - 40, '#F43F5E', 20);
        spawnText(e.x, e.y - 96, 'SHRED! Ãƒ°Ã…¸Ã‚ªÃ…¡', '#F43F5E');
      } else if (spell === 'vortex') {
        const eff = getSpellEffectiveStats('vortex', getSpellLvl('vortex'));
        sim.waves.push({ x: e.x, y: e.y - 40, r: eff.pullRadius, maxR: 12, color: '#818CF8', life: 0.45 });
        spawnBurst(e.x, e.y - 40, '#818CF8', 22, 190, 0);
        spawnText(e.x, e.y - 98, 'VORTEX! Ãƒ°Ã…¸Ã…â€™ââ€š¬', '#818CF8', true);
        sim.enemies.forEach((other) => {
          if (other.id === e.id || other.hp <= 0) return;
          const dist = Math.hypot(other.x - e.x, other.y - e.y);
          if (dist <= eff.pullRadius && dist > 10) {
            const pull = other.x > e.x ? -1 : 1;
            other.vx += pull * 300;
            other.atkCooldown += 0.8;
          }
        });
      } else if (spell === 'rail') {
        spawnBurst(e.x, e.y - 42, '#22D3EE', 22, 260, 0);
        spawnText(e.x, e.y - 98, 'PIERCE! ⚡', '#22D3EE', true);
      }

      const applyBurn = spell === 'ember' || spell === 'chainsaw';
      const applySlow = spell === 'frost';
      if (sim.isCoop && (d > 0 || applyBurn || applySlow)) {
        netRef.current?.send({
          type: 'coopDmg',
          enemyId: e.id,
          dmg: d,
          hp: e.hp,
          shieldHp: e.shieldHp,
          burnTicks: applyBurn && e.burnTicks > 0 ? e.burnTicks : undefined,
          slowTimer: applySlow && e.slowTimer > 0 ? e.slowTimer : undefined,
        });
      }

      if (e.hp <= 0) {
        killEnemy(e, isHead);
      } else {
        ArcherAudio.jump();
      }
    };

    const damagePlayer = (rawDmg: number, knockDir: number, knockForce = 210) => {
      const sim = simRef.current;
      if (sim.isPractice) return;
      if (sim.dashTimer > 0) {
        spawnText(sim.playerX, sim.playerY - 92, 'DODGE!', '#E0F2FE');
        return;
      }
      if (sim.playerShield && rawDmg > 0) {
        sim.playerShield = false;
        ArcherAudio.shieldBreak();
        spawnBurst(sim.playerX, sim.playerY - 40, '#38BDF8', 22);
        sim.waves.push({ x: sim.playerX, y: sim.playerY - 40, r: 12, maxR: 72, color: '#38BDF8', life: 0.35 });
        spawnText(sim.playerX, sim.playerY - 96, 'SHIELD BLOCKED!', '#38BDF8', true);
        return;
      }
      const st = getStats(saveRef.current);
      const reduced = Math.max(4, Math.round(rawDmg - st.armor * 0.75));
      sim.playerHp = Math.max(0, sim.playerHp - reduced);
      sim.playerHitFlash = 0.22;
      sim.playerVx += knockDir * knockForce * CONFIG.playerKnockbackScale * st.recoilMult;
      sim.shake = 7;
      if (rawDmg > 0) sim.combo = 0;
      spawnText(sim.playerX, sim.playerY - 86, `-${reduced}`, '#F87171');
      if (sim.playerHp <= 0) {
        triggerDeath('Defeated in battle');
      }
    };

    const explodeBomb = (bx: number, by: number) => {
      const sim = simRef.current;
      sim.shake = 16;
      sim.slowMoTimer = 0.14;
      sim.waves.push({ x: bx, y: by, r: 16, maxR: CONFIG.bombRadius, color: '#FB923C', life: 0.45 });
      spawnBurst(bx, by, '#F97316', 28, 320, 0.35);
      spawnBurst(bx, by, '#FACC15', 16, 260, -0.2);
      spawnText(bx, by - 26, 'BOOM! Ãƒ°Ã…¸ââ‚¬â„¢Ã‚¥', '#FACC15', true);
      ArcherAudio.upgrade();

      // Damage & blast enemies away (often off platforms!)
      for (const e of sim.enemies) {
        if (e.hp <= 0) continue;
        const dist = Math.hypot(e.x - bx, (e.y - 36) - by);
        if (dist <= CONFIG.bombRadius) {
          const ratio = 1 - dist / CONFIG.bombRadius;
          const dmg = Math.round(CONFIG.bombDamage * (0.45 + ratio * 0.75));
          const pushDir = e.x >= bx ? 1 : -1;
          e.vx += pushDir * CONFIG.bombKnockback * (0.65 + ratio * 0.6);
          e.burnTicks = Math.max(e.burnTicks, 6);
          e.burnTimer = 0.55;
          damageEnemy(e, dmg, false, 'none', 0, -30, 0, pushDir * 300);
        }
      }

      // Check player blast radius too (scales cleanly with wave instead of flat 32)!
      const pDist = Math.hypot(sim.playerX - bx, (sim.playerY - 36) - by);
      if (pDist <= CONFIG.bombRadius * 0.9) {
        const pushDir = sim.playerX >= bx ? 1 : -1;
        const bombPlayerDmg = Math.round(18 + sim.wave * 2.5);
        damagePlayer(bombPlayerDmg, pushDir, 280);
      }
    };


  return {
    spawnBurst,
    spawnText,
    spawnRagdoll,
    killEnemy,
    triggerDeath,
    damageEnemy,
    damagePlayer,
    explodeBomb,
    firePlayerArrow,
  };
}
