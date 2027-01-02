import { ArcherAudio } from '@/lib/archerAudio';
import { CONFIG, type SaveData, type SpellId } from '@/lib/archerConfig';
import { buildCoopWave } from './coop';
import { createRig } from './physics';
import type { ArcherNetSession, NetRole } from './network';

export interface MatchInitDeps {
  simRef: React.MutableRefObject<any>;
  saveRef: React.MutableRefObject<SaveData>;
  netRef: React.MutableRefObject<ArcherNetSession | null>;
  pvpStyleRef: React.MutableRefObject<'duel' | 'coop'>;
  selectedStartSpell: SpellId;
  getStats: (s: SaveData) => any;
  buildWave: (w: number) => void;
  setLastDeathSummary: React.Dispatch<React.SetStateAction<any>>;
  setRematchReady: React.Dispatch<React.SetStateAction<boolean>>;
  setScreen: React.Dispatch<React.SetStateAction<any>>;
  setGameMode: React.Dispatch<React.SetStateAction<'ai' | 'pvp'>>;
  setPvpStyle: React.Dispatch<React.SetStateAction<'duel' | 'coop'>>;
  setEqualStats: React.Dispatch<React.SetStateAction<boolean>>;
  equalStatsRef: React.MutableRefObject<boolean>;
  enterFullscreen: () => void;
}

export function createMatchInitializers(deps: MatchInitDeps) {
  const {
    simRef,
    saveRef,
    netRef,
    pvpStyleRef,
    selectedStartSpell,
    getStats,
    buildWave,
    setLastDeathSummary,
    setRematchReady,
    setScreen,
    setGameMode,
    setPvpStyle,
    setEqualStats,
    equalStatsRef,
    enterFullscreen,
  } = deps;
  const startPracticeMode = () => {
    ArcherAudio.jump();
    const st = getStats(saveRef.current);
    const sim = simRef.current;
    sim.isPvp = false;
    sim.isCoop = false;
    sim.isPractice = true;
    sim.screen = 'playing';
    sim.wave = 1;
    sim.kills = 0;
    sim.waveModifier = 'none';
    sim.playerX = CONFIG.playerX;
    sim.playerY = CONFIG.playerPlatY;
    sim.playerVx = 0;
    sim.playerVy = 0;
    sim.playerFalling = false;
    sim.playerFallRot = 0;
    sim.playerGrounded = true;
    sim.playerHp = st.maxHp;
    sim.playerMaxHp = st.maxHp;
    sim.playerStamina = st.maxStamina;
    sim.playerMaxStamina = st.maxStamina;
    sim.playerStuck = [];
    sim.arrows = [];
    sim.orbs = [];
    sim.pickups = [];
    sim.ragdolls = [];
    sim.particles = [];
    sim.texts = [];
    sim.bolts = [];
    sim.tethers = [];
    sim.waves = [];
    sim.enemyQueue = [];
    sim.enemies = [];
    sim.platforms = [
      { x: CONFIG.playerX - CONFIG.playerPlatW / 2, y: CONFIG.playerPlatY, w: CONFIG.playerPlatW, isPlayerTower: true },
    ];
    // Spawn 3 moving bullseye targets
    const spots = [
      { x: 640, y: 310 },
      { x: 800, y: 210 },
      { x: 920, y: 400 },
    ];
    spots.forEach((pt, idx) => {
      sim.enemies.push({
        id: sim.enemyId++,
        kind: 'target',
        x: pt.x,
        y: pt.y,
        vx: 0,
        vy: 0,
        baseY: pt.y,
        platX: pt.x - 28,
        platW: 56,
        falling: false,
        fallRot: 0,
        hp: 40,
        maxHp: 40,
        atkCooldown: 99,
        atkInterval: 99,
        patternFlip: 0,
        drawAngle: Math.PI,
        burnTicks: 0,
        burnTimer: 0,
        slowTimer: 0,
        hitFlash: 0,
        bobPhase: idx * 2.1,
        hatColor: '#EF4444',
        capeColor: '#FFF1F2',
        stuckArrows: [],
      });
    });
    sim.activeSpell = selectedStartSpell;
    sim.cdEmber = 0; sim.cdFrost = 0; sim.cdStorm = 0; sim.cdChainsaw = 0; sim.cdHook = 0;
    sim.cdVortex = 0; sim.cdRail = 0; sim.cdCluster = 0; sim.cdDash = 0; sim.cdRapid = 0;
    sim.playerShield = false; sim.berserkTimer = 0; sim.tripleTimer = 0; sim.rapidTimer = 0; sim.dashTimer = 0;
    sim.dragging = false; sim.playerBurnTicks = 0; sim.playerBurnTimer = 0; sim.playerSlowTimer = 0; sim.playerStunTimer = 0;
    sim.pickupTimer = 1.8;
    sim.runShots = 0; sim.runHits = 0; sim.runHeadshots = 0; sim.runDeflects = 0; sim.runBestCombo = 0; sim.runDamage = 0;
    sim.waveBannerText = 'PRACTICE RANGE · HIT TARGETS!';
    sim.waveBannerTimer = 2.2;
    setLastDeathSummary(null);
    setScreen('playing');
    enterFullscreen();
  };

  const startNewGame = () => {
    ArcherAudio.jump();
    const sim = simRef.current;
    sim.isPvp = false;
    sim.isCoop = false;
    sim.isPractice = false;
    const st = getStats(saveRef.current);
    sim.screen = 'playing';
    sim.wave = 1;
    sim.kills = 0;
    sim.playerX = CONFIG.playerX;
    sim.playerY = CONFIG.playerPlatY;
    sim.playerVx = 0;
    sim.playerVy = 0;
    sim.playerFalling = false;
    sim.playerFallRot = 0;
    sim.playerGrounded = true;
    sim.playerHp = st.maxHp;
    sim.playerMaxHp = st.maxHp;
    sim.playerStamina = st.maxStamina;
    sim.playerMaxStamina = st.maxStamina;
    sim.playerStuck = [];
    sim.ragdolls = [];
    sim.particles = [];
    sim.texts = [];
    sim.bolts = [];
    sim.tethers = [];
    sim.waves = [];
    sim.waveClearTimer = 0;
    sim.activeSpell = selectedStartSpell;
    sim.cdEmber = 0;
    sim.cdFrost = 0;
    sim.cdStorm = 0;
    sim.cdChainsaw = 0;
    sim.cdHook = 0;
    sim.cdVortex = 0;
    sim.cdRail = 0;
    sim.cdCluster = 0;
    sim.cdDash = 0;
    sim.dashTimer = 0;
    sim.dragging = false;
    sim.playerBurnTicks = 0;
    sim.playerBurnTimer = 0;
    sim.playerSlowTimer = 0;
    sim.playerStunTimer = 0;
    sim.pickupTimer = 1.8;
    sim.playerShield = false;
    sim.berserkTimer = 0;
    sim.tripleTimer = 0;
    sim.runShots = 0;
    sim.runHits = 0;
    sim.runHeadshots = 0;
    sim.runDeflects = 0;
    sim.runBestCombo = 0;
    sim.runDamage = 0;
    sim.emotes = [];
    sim.cdRapid = 0;
    sim.rapidTimer = 0;
    sim.camX = 0;
    sim.camTargetX = 0;
    sim.wind = 0;
    sim.windTarget = 0;
    sim.windTimer = 8;
    sim.combo = 0;
    sim.comboTimer = 0;
    sim.hitstop = 0;
    setLastDeathSummary(null);
    setRematchReady(false);
    buildWave(1);
    setScreen('playing');
    enterFullscreen();
  };

  const launchPvpMatch = (role: NetRole, forceCoop?: boolean) => {
    ArcherAudio.upgrade();
    const roomMode = netRef.current?.roomMode;
    const isCoop = typeof forceCoop === 'boolean'
      ? forceCoop
      : roomMode === 'coop' || roomMode === 'duel'
        ? roomMode === 'coop'
        : pvpStyleRef.current === 'coop';
    setPvpStyle(isCoop ? 'coop' : 'duel');
    if (role === 'guest' && typeof netRef.current?.equalStats === 'boolean') {
      equalStatsRef.current = netRef.current.equalStats;
      setEqualStats(netRef.current.equalStats);
    }
    const sim = simRef.current;
    sim.isPvp = true;
    sim.isCoop = isCoop;
    sim.isPractice = false;
    sim.netRole = role;
    const st = getStats(saveRef.current);
    sim.screen = 'playing';
    sim.wave = 1;
    sim.kills = 0;
    sim.waveModifier = 'none';
    sim.dragging = false;
    sim.playerShield = false;
    sim.berserkTimer = 0;
    sim.tripleTimer = 0;
    sim.rapidTimer = 0;
    sim.dashTimer = 0;
    sim.cdEmber = 0; sim.cdFrost = 0; sim.cdStorm = 0; sim.cdChainsaw = 0;
    sim.cdHook = 0; sim.cdVortex = 0; sim.cdRail = 0; sim.cdCluster = 0;
    sim.cdDash = 0; sim.cdRapid = 0;
    sim.pickupTimer = 1.8;
    sim.arrows = [];
    sim.orbs = [];
    sim.enemies = [];
    sim.enemyQueue = [];
    sim.pickups = [];
    sim.ragdolls = [];
    sim.particles = [];
    sim.texts = [];
    sim.bolts = [];
    sim.tethers = [];
    sim.waves = [];
    sim.playerStuck = [];
    sim.playerBurnTicks = 0;
    sim.playerBurnTimer = 0;
    sim.playerSlowTimer = 0;
    sim.playerStunTimer = 0;
    sim.playerRig = createRig();
    sim.playerFalling = false;
    sim.playerFallRot = 0;
    sim.playerGrounded = true;
    sim.playerVx = 0;
    sim.playerVy = 0;
    sim.playerHp = st.maxHp;
    sim.playerMaxHp = st.maxHp;
    sim.playerStamina = st.maxStamina;
    sim.playerMaxStamina = st.maxStamina;
    const mySpawnX = isCoop
      ? role === 'host'
        ? CONFIG.worldW / 2 - 42
        : CONFIG.worldW / 2 + 42
      : CONFIG.playerX;
    const peerSpawnX = isCoop
      ? role === 'host'
        ? CONFIG.worldW / 2 + 42
        : CONFIG.worldW / 2 - 42
      : CONFIG.worldW - CONFIG.playerX;
    sim.playerX = mySpawnX;
    sim.playerY = CONFIG.playerPlatY;
    sim.targetAngle = isCoop && role === 'host' ? Math.PI + 0.35 : -0.38;
    sim.playerAngle = sim.targetAngle;
    sim.remotePlayer = {
      hasState: false,
      x: peerSpawnX,
      y: CONFIG.playerPlatY,
      targetX: peerSpawnX,
      targetY: CONFIG.playerPlatY,
      vx: 0,
      angle: isCoop && role === 'guest' ? Math.PI + 0.35 : -0.38,
      targetAngle: isCoop && role === 'guest' ? Math.PI + 0.35 : -0.38,
      hp: CONFIG.playerBaseHp,
      maxHp: CONFIG.playerBaseHp,
      stamina: CONFIG.playerBaseStamina,
      maxStamina: CONFIG.playerBaseStamina,
      armorLv: 0,
      walkPhase: 0,
      hitFlash: 0,
      dragging: false,
      pullRatio: 0,
      targetPullRatio: 0,
      activeSpell: 'none' as SpellId,
      burning: false,
      slowed: false,
      helmetId: 'plume',
      capeId: 'slate',
      outfitId: 'steel',
      rig: createRig(),
      stuckArrows: [],
    };
    // Immediately push OUR real upgraded stats (in our local left-side frame Ãƒ¢ââ€š¬ââ‚¬ peer mirrors on receive!)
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
      walkPhase: 0,
      dragging: false,
      pullRatio: 0,
      side: isCoop ? 'coop' : 'left',
      helmetId: saveRef.current.equipped?.helmet,
      capeId: saveRef.current.equipped?.cape,
      outfitId: saveRef.current.equipped?.outfit,
    });
    sim.platforms = isCoop
      ? [{ x: CONFIG.worldW / 2 - 125, y: CONFIG.playerPlatY, w: 250, isPlayerTower: true }]
      : [
          { x: CONFIG.playerX - CONFIG.playerPlatW / 2, y: CONFIG.playerPlatY, w: CONFIG.playerPlatW, isPlayerTower: true },
          { x: CONFIG.worldW - CONFIG.playerX - CONFIG.playerPlatW / 2, y: CONFIG.playerPlatY, w: CONFIG.playerPlatW, isPlayerTower: true },
        ];
    sim.waveBannerText = isCoop
      ? 'CO-OP CENTER Ãƒâ€šÃ‚· DEFEND BOTH SIDES!'
      : role === 'host'
        ? 'ONLINE DUEL Ãƒâ€šÃ‚· YAJAT vs NUSH'
        : 'ONLINE DUEL Ãƒâ€šÃ‚· NUSH vs YAJAT';
    sim.waveBannerTimer = 2.6;
    sim.coopBossesDefeated = 0;
    sim.coopReviveTokens = 0;
    sim.coopDowned = false;
    if (isCoop && role === 'host') {
      // Host builds opening pincer wave and broadcasts ONE atomic coopSync snapshot!
      sim.waveClearTimer = 0;
      const waveEnemies = buildCoopWave(1, CONFIG.worldW, CONFIG.playerPlatY, () => sim.enemyId++);
      for (const sn of waveEnemies) {
        sim.platforms.push({ x: sn.platX, y: sn.y, w: sn.platW, ownerId: sn.id });
        sim.enemies.push({
          id: sn.id, kind: sn.kind, x: sn.x, y: sn.y, vx: 0, vy: 0, baseY: sn.y,
          platX: sn.platX, platW: sn.platW, falling: false, fallRot: 0,
          hp: sn.hp, maxHp: sn.maxHp, shieldHp: sn.shieldHp, maxShieldHp: sn.shieldHp,
          atkCooldown: 2.0 + Math.random() * 0.8, atkInterval: sn.atkInterval,
          patternFlip: 0, drawAngle: sn.x < CONFIG.worldW / 2 ? -0.35 : Math.PI + 0.35,
          burnTicks: 0, burnTimer: 0, slowTimer: 0, hitFlash: 0, bobPhase: Math.random() * 6,
          hatColor: sn.hatColor, capeColor: sn.capeColor, stuckArrows: [],
        });
      }
      netRef.current?.send({ type: 'coopSync', wave: 1, enemies: waveEnemies });
    } else if (isCoop && role === 'guest') {
      // Request an atomic snapshot in case the host sent Wave 1 before we finished mounting
      netRef.current?.send({ type: 'coopReady' });
    }
    setLastDeathSummary(null);
    setScreen('playing');
    enterFullscreen();
  };
  return { startPracticeMode, startNewGame, launchPvpMatch };
}