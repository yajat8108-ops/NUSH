import { CONFIG, WAVE_MODIFIERS, type BossArchetype, type EnemyKind, type WaveModifier } from '@/lib/archerConfig';
import type { Enemy } from './types';
import type { SimState } from './simState';

export interface BuildWaveDeps {
  simRef: React.MutableRefObject<SimState>;
  spawnPickupInternal: (forcedKind?: any) => void;
}

/**
 * Generates a single-player AI wave (queue + opening enemies + modifier + pickups).
 */
export function buildWaveForSim(w: number, deps: BuildWaveDeps): void {
  const { simRef, spawnPickupInternal } = deps;
    const sim = simRef.current;
    sim.wave = w;
    sim.arrows = [];
    sim.orbs = [];
    sim.enemies = [];
    sim.enemyQueue = [];
    sim.pickups = [];
    sim.waveAppleCount = 0;
    sim.waveMaggiCount = 0;
    sim.waveBombCount = 0;
    sim.pickupTimer = 1.8;

    // Keep player tower platform sturdy and centered at CONFIG.playerX
    sim.platforms = [
      {
        x: CONFIG.playerX - CONFIG.playerPlatW / 2,
        y: CONFIG.playerPlatY,
        w: CONFIG.playerPlatW,
        isPlayerTower: true,
      },
    ];

    const isBoss = w % 5 === 0;
    const modList: WaveModifier[] = ['bigheads', 'lowgrav', 'stormwind', 'bombrain'];
    sim.waveModifier = !isBoss && w >= 3 && w % 3 === 0 ? modList[(Math.floor(w / 3) - 1) % modList.length] : 'none';
    if (isBoss) {
      const px = 815;
      const py = 405;
      const pw = 210;
      const bossId = sim.enemyId++;
      const bossCycle: BossArchetype[] = ['warlord', 'wizard', 'pyro'];
      const bossType = bossCycle[(Math.floor(w / 5) - 1) % bossCycle.length];
      const bossName =
        bossType === 'wizard' ? 'STORM WIZARD' : bossType === 'pyro' ? 'PYRO KING' : 'IRON WARLORD';
      const bossHat =
        bossType === 'wizard' ? '#38BDF8' : bossType === 'pyro' ? '#FB923C' : '#D6B98C';
      const bossCape =
        bossType === 'wizard' ? '#1E3A8A' : bossType === 'pyro' ? '#9A3412' : '#991B1B';
      sim.platforms.push({
        x: px - pw / 2,
        y: py,
        w: pw,
        ownerId: bossId,
        baseX: px - pw / 2,
        baseY: py,
        moveAmp: bossType === 'wizard' ? 28 : 14,
        moveSpeed: bossType === 'wizard' ? 1.1 : 0.7,
        movePhase: 0,
      });
      const bossHp = 240 + w * 48;
      const bossArmor = bossType === 'warlord' ? 120 + w * 22 : 80 + w * 16;
      sim.enemies.push({
        id: bossId,
        kind: 'boss',
        bossType,
        bossName,
        x: px,
        y: py,
        vx: 0,
        vy: 0,
        baseY: py,
        platX: px - pw / 2,
        platW: pw,
        falling: false,
        fallRot: 0,
        hp: bossHp,
        maxHp: bossHp,
        armorHp: bossArmor,
        maxArmorHp: bossArmor,
        atkCooldown: 2.3,
        atkInterval: Math.max(1.4, 2.75 - w * 0.04),
        patternFlip: 0,
        drawAngle: Math.PI - 0.35,
        burnTicks: 0,
        burnTimer: 0,
        slowTimer: 0,
        hitFlash: 0,
        bobPhase: 0,
        hatColor: bossHat,
        capeColor: bossCape,
        stuckArrows: [],
        teleportTimer: bossType === 'wizard' ? 4.8 : 0,
      });

      // Spawn a floating winged apple + bomb on boss wave right away
      spawnPickupInternal('apple');
      spawnPickupInternal('bomb');

      if (w >= 5) {
        const bx = 590;
        const by = 195;
        sim.enemyQueue.push({
          id: sim.enemyId++,
          kind: 'bat',
          x: bx,
          y: by,
          vx: 0,
          vy: 0,
          baseY: by,
          platX: 0,
          platW: 0,
          falling: false,
          fallRot: 0,
          hp: 48 + w * 8,
          maxHp: 48 + w * 8,
          atkCooldown: 2.6,
          atkInterval: 3.1,
          patternFlip: 0,
          drawAngle: Math.PI,
          burnTicks: 0,
          burnTimer: 0,
          slowTimer: 0,
          hitFlash: 0,
          bobPhase: Math.random() * 6,
          hatColor: '#A855F7',
          capeColor: '#581C87',
          stuckArrows: [],
        });
      }
    } else {
      // Staggered wave queue: waves 1ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“2 spawn strictly ONE BY ONE!
      const count = Math.min(5, 2 + Math.floor(w / 2));
      const slots = [
        { x: 640, y: 430 },
        { x: 785, y: 315 },
        { x: 925, y: 425 },
        { x: 685, y: 225 },
        { x: 865, y: 220 },
      ];

      for (let i = 0; i < count; i++) {
        const slot = slots[i % slots.length];
        const jitterX = (Math.random() - 0.5) * 44;
        const jitterY = (Math.random() - 0.5) * 28;
        const ex = slot.x + jitterX;
        const ey = Math.max(185, Math.min(475, slot.y + jitterY));

        let kind: EnemyKind = 'archer';
        const r = Math.random();
        if (w >= 4 && r > 0.87) kind = 'sniper';
        else if (w >= 3 && r > 0.77) kind = 'bomber';
        else if (w >= 4 && r > 0.68 && i > 0) kind = 'healer';
        else if (w >= 2 && r > 0.56) kind = 'bat';
        else if (w >= 2 && r > 0.36) kind = 'shield';
        else if (w >= 3 && r > 0.2 && i === count - 1) kind = 'mage';

        const pw = kind === 'shield' ? 114 : 102;
        const platX = ex - pw / 2;

        // Easier early-wave HP scaling
        const hpBase =
          kind === 'shield'
            ? 84
            : kind === 'mage'
              ? 64
              : kind === 'healer'
                ? 58
                : kind === 'bomber'
                  ? 62
                  : kind === 'sniper'
                    ? 54
                    : kind === 'bat'
                      ? 44
                      : 58;
        const hp = Math.round(hpBase + (w - 1) * 14);
        const maxShieldHp = kind === 'shield' ? Math.round(65 + w * 16) : 0;
        const maxArmorHp =
          kind === 'shield' ? Math.round(28 + w * 10) : w >= 2 && kind !== 'bat' ? Math.round(20 + (w - 1) * 10) : 0;

        const enemy: Enemy = {
          id: sim.enemyId++,
          kind,
          x: ex,
          y: ey,
          vx: 0,
          vy: 0,
          baseY: ey,
          platX,
          platW: pw,
          falling: false,
          fallRot: 0,
          hp,
          maxHp: hp,
          armorHp: maxArmorHp,
          maxArmorHp,
          shieldHp: maxShieldHp,
          maxShieldHp,
          atkCooldown: 2.4 + Math.random() * 1.1,
          atkInterval: Math.max(1.85, 3.85 - (w - 1) * 0.22),
          patternFlip: 0,
          drawAngle: Math.PI - 0.35,
          burnTicks: 0,
          burnTimer: 0,
          slowTimer: 0,
          hitFlash: 0,
          bobPhase: Math.random() * Math.PI * 2,
          hatColor:
            kind === 'mage'
              ? '#38BDF8'
              : kind === 'shield'
                ? '#94A3B8'
                : kind === 'sniper'
                  ? '#F43F5E'
                  : kind === 'bomber'
                    ? '#FB923C'
                    : kind === 'healer'
                      ? '#34D399'
                      : '#E11D48',
          capeColor:
            kind === 'mage'
              ? '#1E3A8A'
              : kind === 'shield'
                ? '#475569'
                : kind === 'sniper'
                  ? '#881337'
                  : kind === 'bomber'
                    ? '#9A3412'
                    : kind === 'healer'
                      ? '#065F46'
                      : '#881337',
          stuckArrows: [],
          laserTimer: 0,
          healTimer: kind === 'healer' ? 3.5 : 0,
        };

        // First enemy enters immediately; remaining wait in queue!
        if (i === 0) {
          if (enemy.kind !== 'bat') {
            sim.platforms.push({
              x: enemy.platX,
              y: enemy.y,
              w: enemy.platW,
              ownerId: enemy.id,
              baseX: enemy.platX,
              baseY: enemy.y,
              moveAmp: w >= 3 ? 16 : 0,
              moveSpeed: 0.9 + Math.random() * 0.6,
              movePhase: Math.random() * Math.PI * 2,
            });
          }
          sim.enemies.push(enemy);
        } else {
          sim.enemyQueue.push(enemy);
        }
      }

      // Immediately guarantee an apple & bomb appear early so the wave feels alive
      spawnPickupInternal('apple');
      setTimeout(() => {
        if (simRef.current.screen === 'playing' && simRef.current.wave === w) {
          spawnPickupInternal('bomb');
        }
      }, 2800);
    }

    const modLabel = sim.waveModifier !== 'none' ? ` Ãƒâ€šÃ‚Â· ${WAVE_MODIFIERS[sim.waveModifier].label}` : '';
    const bossTitle = isBoss ? sim.enemies[0]?.bossName || 'BOSS' : '';
    sim.waveBannerText = isBoss ? `WAVE ${w} Ãƒâ€šÃ‚Â· ${bossTitle}!` : `WAVE ${w}${modLabel}`;
    sim.waveBannerTimer = 2.4;
}