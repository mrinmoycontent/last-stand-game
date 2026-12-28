import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import {
  ARENA,
  ENEMY_ARCHETYPES,
  getXpRequiredForLevel,
  INITIAL_PLAYER_STATS,
  PALETTE,
  PLAYER_PHYSICS,
} from '../config/constants';
import { getChassisSkinById, getReactorEffectById } from '../config/cosmetics';
import { OPERATOR_BY_ID } from '../config/operators';
import { STAGE_BY_ID } from '../config/stages';
import { applyUpgradeToStats, rollUpgradeChoices } from '../config/upgrades';
import { gameEvents } from '../events/gameEvents';
import {
  recordLiveAchievementProgress,
  recordRunCompletionAchievements,
} from '../storage/achievements';
import { updatePersonalBest } from '../storage/bestRecord';
import { recordBestiaryDefeat, recordBestiaryEncounter } from '../storage/bestiary';
import { recordStageCompletion } from '../storage/campaign';
import { loadPlayerProfile } from '../storage/profile';
import { loadVisualSettings } from '../storage/settings';
import { calculateRunScore } from '../utils/format';
import { evaluateRunRank } from '../utils/ranking';
import type {
  AchievementId,
  BestiaryId,
  ChassisSkinId,
  EnemyArchetypeConfig,
  EnemyKind,
  EnvironmentTheme,
  GameMode,
  GameScreen,
  HudAnnouncement,
  HudSnapshot,
  OperatorId,
  PlayerStats,
  ReactorEffectId,
  StageId,
  StageObjectiveHud,
  UpgradeId,
  VisualSettings,
} from '../types';

interface EnemyEntity extends Phaser.Physics.Arcade.Sprite {
  enemyKind: EnemyKind;
  isElite: boolean;
  isBoss: boolean;
  isStageTarget: boolean;
  hp: number;
  maxHp: number;
  moveSpeed: number;
  contactDamage: number;
  xpValue: number;
  largeOrb: boolean;
  hitFlashUntil: number;
  knockbackVx: number;
  knockbackVy: number;
  spawnAnimUntil: number;
  hitScaleBoost: number;
  attackState: 'chase' | 'windup' | 'active';
  attackTimerMs: number;
  attackCooldownMs: number;
  telegraphAngle: number;
  telegraphRadius: number;
  bossPhase: 1 | 2;
  bossAttackType: 'volley' | 'slam';
}

interface EnemyBoltEntity extends Phaser.Physics.Arcade.Sprite {
  damage: number;
  bornAt: number;
  lifeMs: number;
}

interface FloorPylonHazard {
  x: number;
  y: number;
  sprite: Phaser.GameObjects.Image;
  state: 'idle' | 'charging' | 'discharging';
  timerMs: number;
  durationMs: number;
  radius: number;
  damagedThisPulse: boolean;
}

interface ProjectileEntity extends Phaser.Physics.Arcade.Sprite {
  damage: number;
  pierceLeft: number;
  bornAt: number;
  lifeMs: number;
  lastTrailAt: number;
  hitEnemies: Set<EnemyEntity>;
}

interface XpOrbEntity extends Phaser.Physics.Arcade.Sprite {
  xpValue: number;
  isLarge: boolean;
  magnetized: boolean;
  magnetSpeed: number;
  spawnTime: number;
  lastTrailAt: number;
}

interface AmbientDrifter {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  rotSpeed: number;
}

export class GameScene extends Phaser.Scene {
  private runState: GameScreen = 'MENU';

  // Environment & Stage Architecture
  private gameMode: GameMode = 'campaign';
  private currentStageId: StageId = 1;
  private currentEnvironment: EnvironmentTheme = 'foundry';
  private stageElapsedMs = 0;
  private stageWavePhase: 1 | 2 = 1;
  private stageObjectiveSpawned = false;
  private stageObjectiveDefeated = 0;
  private stageObjectiveTargetCount = 1;
  private stageBonusScore = 0;
  private environmentProps: Phaser.GameObjects.Image[] = [];
  private animatedProps: Phaser.GameObjects.Image[] = [];

  // World visuals
  private arenaFloor!: Phaser.GameObjects.TileSprite;
  private reactorTurbine!: Phaser.GameObjects.Image;
  private reactorRing!: Phaser.GameObjects.Image;
  private arenaBorderGraphics!: Phaser.GameObjects.Graphics;
  private warningBeacons: Phaser.GameObjects.Image[] = [];
  private worldHudGraphics!: Phaser.GameObjects.Graphics;
  private ambientDrifters: AmbientDrifter[] = [];

  // Entities & groups
  private player!: Phaser.Physics.Arcade.Sprite;
  private playerReactorCore!: Phaser.GameObjects.Image;
  private playerTurret!: Phaser.GameObjects.Image;
  private playerPoolLight!: Phaser.GameObjects.Image;
  private engineerDrone!: Phaser.GameObjects.Image;
  private targetReticle!: Phaser.GameObjects.Image;
  private manualAimReticle!: Phaser.GameObjects.Image;
  private enemies!: Phaser.Physics.Arcade.Group;
  private projectiles!: Phaser.Physics.Arcade.Group;
  private enemyProjectiles!: Phaser.Physics.Arcade.Group;
  private xpOrbs!: Phaser.Physics.Arcade.Group;
  private lockedTarget: EnemyEntity | null = null;
  private activeBoss: EnemyEntity | null = null;
  private floorPylons: FloorPylonHazard[] = [];
  private reactorHazardState: 'idle' | 'charging' | 'discharging' = 'idle';
  private reactorHazardTimerMs = 15000;
  private reactorHazardDamaged = false;
  private pylonCycleTimerMs = 9500;

  // Particle emitters (Phaser 3.60+ unified emitter API)
  private sparkEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
  private glowEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
  private trailEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
  private smokeEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;

  // Input
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: {
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
  };
  private spaceKey?: Phaser.Input.Keyboard.Key;
  private abilityKeyE?: Phaser.Input.Keyboard.Key;
  private abilityKeyShift?: Phaser.Input.Keyboard.Key;
  private rightMouseWasDown = false;
  private manualAimAngle = 0;
  private pointerAimActive = false;
  private touchMoveVec = { x: 0, y: 0 };
  private touchFireActive = false;
  private touchAimAngle: number | undefined;

  // Gameplay state
  private operatorId: OperatorId = loadPlayerProfile().selectedOperator;
  private chassisSkin: ChassisSkinId = loadPlayerProfile().chassisSkin;
  private reactorEffect: ReactorEffectId = loadPlayerProfile().reactorEffect;
  private stats: PlayerStats = { ...INITIAL_PLAYER_STATS };
  private acquiredUpgrades: Partial<Record<UpgradeId, number>> = {};
  private xp = 0;
  private xpToNext = getXpRequiredForLevel(1);
  private level = 1;
  private kills = 0;
  private elitesDefeated = 0;
  private bossDefeats = 0;
  private lastBossWaveSpawned = 0;
  private lastAnnouncedWave = 1;
  private announcementSeq = 0;
  private elapsedMs = 0;
  private simTimeMs = 0;
  private spawnTimerMs = 0;
  private eliteSpawnTimerMs = 36000;
  private fireCooldownMs = 0;
  private abilityCooldownMs = 0;
  private abilityActiveMs = 0;
  private dashDirX = 1;
  private dashDirY = 0;
  private dashHitEnemies = new Set<EnemyEntity>();
  private droneOrbitAngle = 0;
  private droneFireCooldownMs = 0;
  private runUnlockedAchievements = new Set<AchievementId>();
  private invulnerableUntilMs = 0;
  private hudEmitAccumulatorMs = 0;
  private menuCameraAngle = 0;
  private thrusterTrailTimerMs = 0;
  private turretRecoilOffset = 0;
  private hasMoved = false;
  private hasFired = false;
  private hasCollectedXp = false;
  private callsign = loadPlayerProfile().callsign;
  private visualSettings: VisualSettings = loadVisualSettings();
  private damageFlashOverlay!: Phaser.GameObjects.Rectangle;

  // Unsubscribe handlers
  private eventUnsubscribers: Array<() => void> = [];

  constructor() {
    super({ key: 'GameScene' });
  }

  create(): void {
    this.cameras.main.setBackgroundColor(PALETTE.bgCss);
    this.physics.world.setBounds(
      ARENA.borderPadding,
      ARENA.borderPadding,
      ARENA.width - ARENA.borderPadding * 2,
      ARENA.height - ARENA.borderPadding * 2,
    );
    this.cameras.main.setBounds(0, 0, ARENA.width, ARENA.height);

    this.createArenaEnvironment();
    this.createParticleSystems();
    this.createEntityGroups();
    this.createPlayerObjects();
    this.createDamageOverlay();
    this.setupKeyboardInput();
    this.setupCollisions();
    this.createAmbientBackdrop();
    this.bindExternalEvents();

    // Handle responsive window resizing cleanly
    this.scale.on('resize', this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanupScene, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.cleanupScene, this);

    this.enterMenuMode();
    gameEvents.emit('game:ready');
  }

  private applyEnvironmentTheme(theme: EnvironmentTheme): void {
    this.currentEnvironment = theme;
    const cx = ARENA.width / 2;
    const cy = ARENA.height / 2;

    this.arenaFloor.setTexture(`arena-floor-${theme}`);
    this.reactorRing.setTexture(`arena-center-${theme}`);

    for (const prop of this.environmentProps) {
      prop.destroy();
    }
    this.environmentProps = [];
    this.animatedProps = [];

    const pad = ARENA.borderPadding;
    const innerW = ARENA.width - pad * 2;
    const innerH = ARENA.height - pad * 2;
    const inset = pad + 14;
    const bracketLen = 54;

    const accentByTheme: Record<EnvironmentTheme, number> = {
      foundry: PALETTE.amberMain,
      cooling: PALETTE.cyanMain,
      containment: PALETTE.violetMain,
      vault: PALETTE.redMain,
    };
    const accent = accentByTheme[theme];

    this.arenaBorderGraphics.clear();
    this.arenaBorderGraphics.fillStyle(0x07080b, 0.92);
    this.arenaBorderGraphics.fillRect(0, 0, ARENA.width, pad);
    this.arenaBorderGraphics.fillRect(0, ARENA.height - pad, ARENA.width, pad);
    this.arenaBorderGraphics.fillRect(0, pad, pad, innerH);
    this.arenaBorderGraphics.fillRect(ARENA.width - pad, pad, pad, innerH);

    this.arenaBorderGraphics.lineStyle(5, PALETTE.steelMid, 0.78);
    this.arenaBorderGraphics.strokeRect(pad, pad, innerW, innerH);
    this.arenaBorderGraphics.lineStyle(1.8, accent, 0.52);
    this.arenaBorderGraphics.strokeRect(pad + 2, pad + 2, innerW - 4, innerH - 4);

    this.arenaBorderGraphics.lineStyle(1, accent, 0.08);
    this.arenaBorderGraphics.strokeCircle(cx, cy, 460);
    this.arenaBorderGraphics.strokeCircle(cx, cy, 780);

    this.arenaBorderGraphics.lineStyle(2, accent, 0.62);
    this.arenaBorderGraphics.lineBetween(inset, inset, inset + bracketLen, inset);
    this.arenaBorderGraphics.lineBetween(inset, inset, inset, inset + bracketLen);
    this.arenaBorderGraphics.lineBetween(ARENA.width - inset - bracketLen, inset, ARENA.width - inset, inset);
    this.arenaBorderGraphics.lineBetween(ARENA.width - inset, inset, ARENA.width - inset, inset + bracketLen);
    this.arenaBorderGraphics.lineBetween(inset, ARENA.height - inset, inset + bracketLen, ARENA.height - inset);
    this.arenaBorderGraphics.lineBetween(inset, ARENA.height - inset - bracketLen, inset, ARENA.height - inset);
    this.arenaBorderGraphics.lineBetween(
      ARENA.width - inset - bracketLen,
      ARENA.height - inset,
      ARENA.width - inset,
      ARENA.height - inset,
    );
    this.arenaBorderGraphics.lineBetween(
      ARENA.width - inset,
      ARENA.height - inset - bracketLen,
      ARENA.width - inset,
      ARENA.height - inset,
    );

    const addProp = (
      x: number,
      y: number,
      key: string,
      opts?: { angle?: number; alpha?: number; animated?: boolean; depth?: number; scale?: number },
    ) => {
      const img = this.add
        .image(x, y, key)
        .setDepth(opts?.depth ?? 2)
        .setAlpha(opts?.alpha ?? 0.92);
      if (opts?.angle !== undefined) img.setRotation(opts.angle);
      if (opts?.scale !== undefined) img.setScale(opts.scale);
      this.environmentProps.push(img);
      if (opts?.animated) {
        this.animatedProps.push(img);
      }
      return img;
    };

    const addLightPool = (x: number, y: number, tint: number, scale = 9.5, alpha = 0.14) => {
      const glow = this.add
        .image(x, y, 'particle-glow')
        .setDepth(2)
        .setTint(tint)
        .setScale(scale)
        .setAlpha(alpha);
      this.environmentProps.push(glow);
    };

    if (theme === 'foundry') {
      // Industrial conveyors + molten crucibles + amber warning pools
      for (const [x, y] of [
        [cx - 480, cy - 230],
        [cx + 480, cy - 230],
        [cx - 480, cy + 230],
        [cx + 480, cy + 230],
      ]) {
        addProp(x, y, 'prop-foundry-conveyor');
      }
      for (const [x, y] of [
        [cx - 350, cy - 460],
        [cx + 350, cy - 460],
        [cx - 350, cy + 460],
        [cx + 350, cy + 460],
      ]) {
        addLightPool(x, y, PALETTE.amberMain, 10, 0.16);
        addProp(x, y, 'prop-foundry-smelter');
      }
    } else if (theme === 'cooling') {
      // Narrower parallel coolant pipe lanes + spinning cryo fans + teal mist pools
      for (const [x, y] of [
        [cx - 340, cy - 220],
        [cx + 340, cy - 220],
        [cx - 340, cy + 220],
        [cx + 340, cy + 220],
        [cx - 720, cy - 220],
        [cx + 720, cy - 220],
        [cx - 720, cy + 220],
        [cx + 720, cy + 220],
      ]) {
        addProp(x, y, 'prop-cooling-pipe');
      }
      for (const [x, y] of [
        [cx - 480, cy],
        [cx + 480, cy],
        [cx, cy - 470],
        [cx, cy + 470],
      ]) {
        addLightPool(x, y, PALETTE.cyanMain, 11, 0.16);
        addProp(x, y, 'prop-cooling-fan', { animated: true });
      }
    } else if (theme === 'containment') {
      // Radial violet conduits + deflection barriers + violet energy pools
      for (const [x, y, angle] of [
        [cx - 380, cy - 380, Math.PI / 4],
        [cx + 380, cy - 380, -Math.PI / 4],
        [cx - 380, cy + 380, -Math.PI / 4],
        [cx + 380, cy + 380, Math.PI / 4],
      ]) {
        addLightPool(x, y, PALETTE.violetMain, 11, 0.18);
        addProp(x, y, 'prop-containment-conduit', { angle });
      }
      for (const [x, y, angle] of [
        [cx, cy - 430, 0],
        [cx, cy + 430, 0],
        [cx - 430, cy, Math.PI / 2],
        [cx + 430, cy, Math.PI / 2],
      ]) {
        addProp(x, y, 'prop-containment-barrier', { angle });
      }
    } else {
      // Warden Vault: Massive perimeter armored blast doors + dual amber/violet lighting
      for (const [x, y, angle] of [
        [cx, cy - 580, 0],
        [cx, cy + 580, 0],
        [cx - 580, cy, Math.PI / 2],
        [cx + 580, cy, Math.PI / 2],
      ]) {
        addLightPool(x, y, PALETTE.redMain, 12, 0.15);
        addProp(x, y, 'prop-vault-door', { angle });
      }
      for (const [x, y, angle, tint] of [
        [cx - 420, cy - 420, Math.PI / 4, PALETTE.amberMain],
        [cx + 420, cy - 420, -Math.PI / 4, PALETTE.violetMain],
        [cx - 420, cy + 420, -Math.PI / 4, PALETTE.violetMain],
        [cx + 420, cy + 420, Math.PI / 4, PALETTE.amberMain],
      ]) {
        addLightPool(x, y, tint, 11, 0.16);
        addProp(x, y, 'prop-containment-conduit', { angle });
      }
    }
  }

  private createArenaEnvironment(): void {
    const cx = ARENA.width / 2;
    const cy = ARENA.height / 2;

    this.arenaFloor = this.add
      .tileSprite(cx, cy, ARENA.width, ARENA.height, 'arena-floor-foundry')
      .setDepth(0);

    // Sunken central mechanical reactor assembly
    this.reactorTurbine = this.add
      .image(cx, cy, 'arena-reactor-turbine')
      .setDepth(1)
      .setAlpha(0.75);

    this.reactorRing = this.add
      .image(cx, cy, 'arena-center-foundry')
      .setDepth(2)
      .setAlpha(0.95);

    this.arenaBorderGraphics = this.add.graphics().setDepth(3);
    this.applyEnvironmentTheme('foundry');

    const pad = ARENA.borderPadding;
    const inset = pad + 14;

    const beaconPoints: Array<[number, number]> = [
      [inset + 8, inset + 8],
      [ARENA.width - inset - 8, inset + 8],
      [inset + 8, ARENA.height - inset - 8],
      [ARENA.width - inset - 8, ARENA.height - inset - 8],
      [cx, inset],
      [cx, ARENA.height - inset],
      [inset, cy],
      [ARENA.width - inset, cy],
    ];
    for (const [bx, by] of beaconPoints) {
      const beacon = this.add
        .image(bx, by, 'particle-glow')
        .setDepth(4)
        .setTint(PALETTE.amberMain)
        .setScale(1.8)
        .setAlpha(0.24);
      this.warningBeacons.push(beacon);
    }

    this.worldHudGraphics = this.add.graphics().setDepth(28);
  }

  private createParticleSystems(): void {
    this.sparkEmitter = this.add
      .particles(0, 0, 'particle-shard', {
        emitting: false,
        lifespan: { min: 140, max: 320 },
        speed: { min: 75, max: 210 },
        scale: { start: 0.85, end: 0 },
        alpha: { start: 0.95, end: 0 },
        rotate: { min: 0, max: 360 },
        blendMode: 'ADD',
      })
      .setDepth(26);

    this.glowEmitter = this.add
      .particles(0, 0, 'particle-glow', {
        emitting: false,
        lifespan: { min: 130, max: 260 },
        speed: { min: 14, max: 70 },
        scale: { start: 0.85, end: 0.06 },
        alpha: { start: 0.55, end: 0 },
        blendMode: 'ADD',
      })
      .setDepth(15);

    this.trailEmitter = this.add
      .particles(0, 0, 'particle-glow', {
        emitting: false,
        lifespan: { min: 90, max: 145 },
        speed: { min: 0, max: 10 },
        scale: { start: 0.42, end: 0.04 },
        alpha: { start: 0.36, end: 0 },
        blendMode: 'ADD',
      })
      .setDepth(14);

    this.smokeEmitter = this.add
      .particles(0, 0, 'particle-smoke', {
        emitting: false,
        lifespan: { min: 240, max: 460 },
        speed: { min: 12, max: 52 },
        scale: { start: 0.65, end: 1.45 },
        alpha: { start: 0.42, end: 0 },
      })
      .setDepth(13);
  }

  private createEntityGroups(): void {
    this.enemies = this.physics.add.group({
      runChildUpdate: false,
    });

    this.projectiles = this.physics.add.group({
      runChildUpdate: false,
    });

    this.enemyProjectiles = this.physics.add.group({
      runChildUpdate: false,
    });

    this.xpOrbs = this.physics.add.group({
      runChildUpdate: false,
    });

    this.createArenaFloorPylons();
  }

  private createArenaFloorPylons(): void {
    const cx = ARENA.width / 2;
    const cy = ARENA.height / 2;
    const offsets = [
      { dx: -390, dy: -340 },
      { dx: 390, dy: -340 },
      { dx: -390, dy: 340 },
      { dx: 390, dy: 340 },
    ];
    this.floorPylons = offsets.map(({ dx, dy }) => {
      const sprite = this.add
        .image(cx + dx, cy + dy, 'hazard-emitter')
        .setDepth(3)
        .setAlpha(0.92);
      return {
        x: cx + dx,
        y: cy + dy,
        sprite,
        state: 'idle',
        timerMs: 0,
        durationMs: 1850,
        radius: 96,
        damagedThisPulse: false,
      };
    });
  }

  private createPlayerObjects(): void {
    const cx = ARENA.width / 2;
    const cy = ARENA.height / 2;

    this.playerPoolLight = this.add
      .image(cx, cy, 'particle-glow')
      .setDepth(5)
      .setTint(PALETTE.cyanMain)
      .setScale(8.5)
      .setAlpha(0.11);

    this.player = this.physics.add.sprite(cx, cy, 'player-core-vanguard').setDepth(20);
    this.player.setCollideWorldBounds(true);

    const playerBody = this.player.body as Phaser.Physics.Arcade.Body;
    playerBody.setCircle(
      PLAYER_PHYSICS.radius,
      this.player.width / 2 - PLAYER_PHYSICS.radius,
      this.player.height / 2 - PLAYER_PHYSICS.radius,
    );

    this.playerReactorCore = this.add.image(cx, cy, 'player-reactor-core').setDepth(21);
    this.playerTurret = this.add.image(cx, cy, 'player-turret-vanguard').setDepth(22);
    this.engineerDrone = this.add
      .image(cx, cy, 'engineer-drone')
      .setDepth(23)
      .setVisible(false);

    this.targetReticle = this.add
      .image(cx, cy, 'target-reticle')
      .setDepth(19)
      .setVisible(false)
      .setAlpha(0.88);

    this.manualAimReticle = this.add
      .image(cx, cy, 'manual-aim-reticle')
      .setDepth(27)
      .setVisible(false)
      .setAlpha(0.92);
  }

  private createDamageOverlay(): void {
    this.damageFlashOverlay = this.add
      .rectangle(0, 0, this.scale.width, this.scale.height, PALETTE.redMain, 0)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(50);
  }

  private createAmbientBackdrop(): void {
    const cx = ARENA.width / 2;
    const cy = ARENA.height / 2;
    const keys = ['enemy-stalker', 'xp-orb-small', 'xp-orb-large', 'enemy-rusher', 'particle-glow'];

    for (let i = 0; i < 20; i += 1) {
      const key = keys[i % keys.length];
      const angle = (Math.PI * 2 * i) / 20;
      const dist = 140 + (i % 5) * 145;
      const sprite = this.add
        .image(cx + Math.cos(angle) * dist, cy + Math.sin(angle) * dist, key)
        .setDepth(4)
        .setAlpha(key === 'particle-glow' ? 0.16 : 0.2)
        .setScale(0.75 + (i % 3) * 0.18);

      if (key === 'particle-glow') {
        sprite.setTint(i % 2 === 0 ? PALETTE.amberMain : PALETTE.cyanMain);
      }

      this.ambientDrifters.push({
        sprite,
        vx: (Math.random() - 0.5) * 24,
        vy: (Math.random() - 0.5) * 24,
        rotSpeed: (Math.random() - 0.5) * 0.45,
      });
    }
  }

  private setAmbientVisible(visible: boolean): void {
    for (const item of this.ambientDrifters) {
      item.sprite.setVisible(visible);
    }
  }

  private setupKeyboardInput(): void {
    if (!this.input.keyboard) return;
    this.cursors = this.input.keyboard.createCursorKeys();
    // Avoid swallowing Arrow/Space keys when DOM text inputs (e.g. callsign) are focused;
    // window-level key handling prevents page scrolling during active play.
    this.input.keyboard.clearCaptures();
    this.wasd = {
      up: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W, false),
      down: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S, false),
      left: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A, false),
      right: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D, false),
    };
    this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE, false);
    this.abilityKeyE = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E, false);
    this.abilityKeyShift = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT, false);

    this.input.mouse?.disableContextMenu();

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.wasTouch) {
        this.pointerAimActive = true;
      }
    });
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.wasTouch) {
        this.pointerAimActive = true;
      }
    });
  }

  private resetKeyStates(): void {
    this.touchMoveVec = { x: 0, y: 0 };
    this.touchFireActive = false;
    this.touchAimAngle = undefined;
    if (!this.input.keyboard) return;
    this.input.keyboard.resetKeys();
  }

  private setupCollisions(): void {
    this.physics.add.overlap(
      this.projectiles,
      this.enemies,
      (projObj, enemyObj) => {
        this.handleProjectileHitEnemy(projObj as ProjectileEntity, enemyObj as EnemyEntity);
      },
      undefined,
      this,
    );

    this.physics.add.overlap(
      this.player,
      this.enemies,
      (_playerObj, enemyObj) => {
        this.handlePlayerHitEnemy(enemyObj as EnemyEntity);
      },
      undefined,
      this,
    );

    this.physics.add.overlap(
      this.player,
      this.enemyProjectiles,
      (_playerObj, boltObj) => {
        const bolt = boltObj as EnemyBoltEntity;
        if (!bolt.active) return;
        const bx = bolt.x;
        const by = bolt.y;
        const dmg = bolt.damage;
        bolt.destroy();
        this.applyDirectDamage(dmg, bx, by);
      },
      undefined,
      this,
    );
  }

  private bindExternalEvents(): void {
    this.eventUnsubscribers.push(
      gameEvents.on('cmd:start', () => {
        soundEngine.unlock();
        soundEngine.playUiClick();
        this.startNewRun('endless', 1, false);
      }),
      gameEvents.on('cmd:start-endless', () => {
        soundEngine.unlock();
        soundEngine.playUiClick();
        this.startNewRun('endless', 1, false);
      }),
      gameEvents.on('cmd:start-campaign', ({ stageId, preserveBuild }) => {
        soundEngine.unlock();
        soundEngine.playUiClick();
        this.startNewRun('campaign', stageId, preserveBuild);
      }),
      gameEvents.on('cmd:next-stage', () => {
        soundEngine.unlock();
        soundEngine.playUiClick();
        const nextStage = Math.min(4, this.currentStageId + 1) as StageId;
        this.startNewRun('campaign', nextStage, true);
      }),
      gameEvents.on('cmd:restart', () => {
        soundEngine.unlock();
        soundEngine.playUiClick();
        this.startNewRun(this.gameMode, this.gameMode === 'campaign' ? this.currentStageId : 1, false);
      }),
      gameEvents.on('cmd:pause', () => {
        if (this.runState === 'PLAYING') {
          soundEngine.playUiClick();
          this.pauseRun();
        }
      }),
      gameEvents.on('cmd:resume', () => {
        if (this.runState === 'PAUSED') {
          soundEngine.playUiClick();
          this.resumeRun();
        }
      }),
      gameEvents.on('cmd:menu', () => {
        soundEngine.playUiClick();
        this.enterMenuMode();
      }),
      gameEvents.on('cmd:select-upgrade', (upgradeId) => {
        if (this.runState === 'LEVEL_UP') {
          soundEngine.playUiClick();
          this.applySelectedUpgrade(upgradeId);
        }
      }),
      gameEvents.on('cmd:settings', (nextSettings) => {
        this.visualSettings = { ...nextSettings };
        soundEngine.setMusicEnabled(nextSettings.musicEnabled);
        soundEngine.setVolumes({
          sfxVolume: nextSettings.sfxVolume,
          ambienceVolume: nextSettings.ambienceVolume,
          musicVolume: nextSettings.musicVolume,
        });
        this.applyOperatorVisuals();
        this.emitHudSnapshot(true);
      }),
      gameEvents.on('cmd:callsign', (nextCallsign) => {
        this.callsign = nextCallsign;
      }),
      gameEvents.on('cmd:operator', (nextOperatorId) => {
        this.operatorId = nextOperatorId;
      }),
      gameEvents.on('cmd:cosmetics', ({ chassisSkin, reactorEffect }) => {
        this.chassisSkin = chassisSkin;
        this.reactorEffect = reactorEffect;
        this.applyOperatorVisuals();
      }),
      gameEvents.on('cmd:ability', () => {
        this.activateOperatorAbility();
      }),
      gameEvents.on('cmd:touch-move', (vec) => {
        this.touchMoveVec = vec;
      }),
      gameEvents.on('cmd:touch-fire', (payload) => {
        this.touchFireActive = payload.active;
        if (typeof payload.angle === 'number') {
          this.touchAimAngle = payload.angle;
        }
      }),
    );
  }

  private applyControlledShake(durationMs: number, baseIntensity: number): void {
    if (this.visualSettings.screenShake === 'off' || this.visualSettings.reducedMotion) return;
    const factor = this.visualSettings.screenShake === 'subtle' ? 0.45 : 1;
    this.cameras.main.shake(durationMs, baseIntensity * factor);
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    if (!this.damageFlashOverlay || !this.damageFlashOverlay.scene) return;
    this.damageFlashOverlay.setSize(gameSize.width, gameSize.height);
  }

  private cleanupScene(): void {
    for (const unsub of this.eventUnsubscribers) {
      unsub();
    }
    this.eventUnsubscribers = [];
    this.scale?.off('resize', this.handleResize, this);
  }

  private clearActiveEntities(): void {
    this.enemies.clear(true, true);
    this.projectiles.clear(true, true);
    this.enemyProjectiles.clear(true, true);
    this.xpOrbs.clear(true, true);
    this.worldHudGraphics.clear();
    this.lockedTarget = null;
    this.activeBoss = null;
    this.reactorHazardState = 'idle';
    this.reactorHazardTimerMs = 14000;
    this.reactorHazardDamaged = false;
    this.pylonCycleTimerMs = 8500;
    for (const pylon of this.floorPylons) {
      pylon.state = 'idle';
      pylon.timerMs = 0;
      pylon.damagedThisPulse = false;
      pylon.sprite.clearTint();
    }
    this.targetReticle.setVisible(false);
    this.manualAimReticle.setVisible(false);
    this.engineerDrone.setVisible(false);
    this.damageFlashOverlay.setAlpha(0);
    this.touchMoveVec = { x: 0, y: 0 };
    this.touchFireActive = false;
    this.touchAimAngle = undefined;
  }

  private enterMenuMode(): void {
    this.physics.world.resume();
    this.tweens.resumeAll();
    this.clearActiveEntities();
    this.resetKeyStates();
    soundEngine.setAmbientActive(false);
    this.applyEnvironmentTheme('foundry');

    this.runState = 'MENU';
    this.player.setVisible(false);
    this.playerReactorCore.setVisible(false);
    this.playerTurret.setVisible(false);
    this.playerPoolLight.setVisible(false);
    this.engineerDrone.setVisible(false);
    this.player.setVelocity(0, 0);
    this.cameras.main.stopFollow();
    this.cameras.main.centerOn(ARENA.width / 2, ARENA.height / 2);
    this.setAmbientVisible(true);

    gameEvents.emit('game:menu');
  }

  private startNewRun(
    mode: GameMode = 'endless',
    stageId: StageId = 1,
    preserveBuild = false,
  ): void {
    this.physics.world.resume();
    this.tweens.resumeAll();
    this.clearActiveEntities();
    this.resetKeyStates();
    this.setAmbientVisible(false);

    this.gameMode = mode;
    this.currentStageId = mode === 'campaign' ? stageId : 1;
    this.stageElapsedMs = 0;
    this.stageWavePhase = 1;
    this.stageObjectiveSpawned = false;
    this.stageObjectiveDefeated = 0;
    this.stageObjectiveTargetCount = 1;

    const stageDef = STAGE_BY_ID[this.currentStageId];
    this.applyEnvironmentTheme(mode === 'campaign' ? stageDef.environment : 'foundry');

    const profile = loadPlayerProfile();
    this.callsign = profile.callsign;
    this.chassisSkin = profile.chassisSkin;
    this.reactorEffect = profile.reactorEffect;

    if (!preserveBuild) {
      this.operatorId = profile.selectedOperator;
      const op = OPERATOR_BY_ID[this.operatorId];
      this.stats = { ...op.stats };
      this.acquiredUpgrades = {};
      this.xp = 0;
      this.level = 1;
      this.xpToNext = getXpRequiredForLevel(1);
      this.kills = 0;
      this.elitesDefeated = 0;
      this.bossDefeats = 0;
      this.stageBonusScore = 0;
      this.elapsedMs = 0;
      this.runUnlockedAchievements.clear();
      this.hasMoved = false;
      this.hasFired = false;
      this.hasCollectedXp = false;

      // Balanced starter boost when launching directly into later unlocked campaign stages solo
      if (mode === 'campaign' && stageId > 1) {
        const tierBoost = stageId - 1;
        this.level = 1 + tierBoost * 2;
        this.xpToNext = getXpRequiredForLevel(this.level);
        this.stats.damage += tierBoost * 7;
        this.stats.fireRateMs = Math.max(220, this.stats.fireRateMs - tierBoost * 38);
        this.stats.maxHp += tierBoost * 15;
        this.stats.hp = this.stats.maxHp;
      }
    }

    const op = OPERATOR_BY_ID[this.operatorId];
    this.lastBossWaveSpawned = 0;
    this.lastAnnouncedWave = mode === 'campaign' ? stageDef.waveStart : 1;
    this.simTimeMs = 0;
    this.spawnTimerMs = 1500;
    this.eliteSpawnTimerMs = 50000;
    this.fireCooldownMs = 0;
    this.abilityCooldownMs = 0;
    this.abilityActiveMs = 0;
    this.dashHitEnemies.clear();
    this.droneOrbitAngle = 0;
    this.droneFireCooldownMs = 0;
    this.invulnerableUntilMs = 0;
    this.hudEmitAccumulatorMs = 0;
    this.turretRecoilOffset = 0;
    this.manualAimAngle = 0;

    soundEngine.setMusicEnabled(this.visualSettings.musicEnabled);
    soundEngine.setVolumes({
      sfxVolume: this.visualSettings.sfxVolume,
      ambienceVolume: this.visualSettings.ambienceVolume,
      musicVolume: this.visualSettings.musicVolume,
    });
    soundEngine.updateEnvironmentState({
      wave: mode === 'campaign' ? stageDef.waveStart : 1,
      hpRatio: this.stats.hp / Math.max(1, this.stats.maxHp),
      eliteActive: false,
      bossPhase: 0,
    });
    soundEngine.setAmbientActive(true);

    const cx = ARENA.width / 2;
    const cy = ARENA.height / 2;
    this.player.setPosition(cx, cy);
    this.player.setVelocity(0, 0);
    this.player.setAlpha(1);
    this.player.setScale(1);
    this.player.setRotation(0);
    this.player.setVisible(true);

    this.playerReactorCore.setPosition(cx, cy);
    this.playerReactorCore.setVisible(true);

    this.playerPoolLight.setPosition(cx, cy);
    this.playerPoolLight.setVisible(true);

    this.playerTurret.setPosition(cx, cy);
    this.playerTurret.setRotation(0);
    this.playerTurret.setVisible(true);
    this.engineerDrone.setVisible(false);

    this.applyOperatorVisuals();

    this.cameras.main.centerOn(cx, cy);
    this.cameras.main.startFollow(this.player, true, 0.14, 0.14);

    // Restrained reactor activation pulse ring
    this.spawnRingPulse(cx, cy, this.getReactorAccentColor(), 20, 125, 340);

    // Initial perimeter enemies match stage allowed archetypes
    const starterKind: EnemyKind =
      mode === 'campaign' ? stageDef.allowedEnemies[0] ?? 'stalker' : 'stalker';
    for (let i = 0; i < 2; i += 1) {
      this.spawnEnemy(starterKind, false);
    }

    this.runState = 'PLAYING';
    this.processAchievementResult(recordLiveAchievementProgress({ runStarted: true }));
    if (mode === 'campaign') {
      this.emitAnnouncement(
        `${stageDef.code} // ${stageDef.name.toUpperCase()}`,
        stageDef.objectiveTitle,
        stageDef.id === 4 ? 'crimson' : stageDef.id === 3 ? 'violet' : 'teal',
      );
    } else {
      this.emitAnnouncement(
        `WAVE 01 // ${op.name.toUpperCase()} DEPLOYED`,
        `${op.abilityName} ready [Shift / E / RMB]`,
        'teal',
      );
    }
    this.emitHudSnapshot(true);
  }

  private getReactorAccentColor(): number {
    const effect = getReactorEffectById(this.reactorEffect);
    return effect.tintNum ?? OPERATOR_BY_ID[this.operatorId].accentNum;
  }

  private applyOperatorVisuals(): void {
    const op = OPERATOR_BY_ID[this.operatorId];
    this.player.setTexture(op.chassisTexture);
    if (this.visualSettings.reducedMotion) {
      this.player.stop();
      this.player.setFrame(0);
    } else {
      this.player.play(`anim-player-${op.id}`, true);
    }
    this.playerTurret.setTexture(op.turretTexture);

    const skin = getChassisSkinById(this.chassisSkin);
    if (skin.tintNum !== null) {
      this.player.setTint(skin.tintNum);
    } else {
      this.player.clearTint();
    }

    const reactorTint = this.getReactorAccentColor();
    this.playerReactorCore.setTint(reactorTint);
    this.playerPoolLight.setTint(reactorTint);
  }

  private processAchievementResult(res: { newlyUnlocked: AchievementId[] }): void {
    for (const id of res.newlyUnlocked) {
      this.runUnlockedAchievements.add(id);
      soundEngine.playAchievementUnlock();
      gameEvents.emit('game:achievement', id);
    }
  }

  private pauseRun(): void {
    this.runState = 'PAUSED';
    this.physics.world.pause();
    this.tweens.pauseAll();
    this.resetKeyStates();
    this.manualAimReticle.setVisible(false);
    soundEngine.setAmbientActive(false);
    gameEvents.emit('game:paused', this.buildHudSnapshot());
  }

  private resumeRun(): void {
    this.runState = 'PLAYING';
    this.physics.world.resume();
    this.tweens.resumeAll();
    this.resetKeyStates();
    soundEngine.setAmbientActive(true);
    gameEvents.emit('game:resumed');
    this.emitHudSnapshot(true);
  }

  private triggerLevelUp(): void {
    this.xp -= this.xpToNext;
    this.level += 1;
    this.xpToNext = getXpRequiredForLevel(this.level);

    // Reactor level-up stabilization restores a modest 8% hull boost
    const stabilizeHeal = Math.round(this.stats.maxHp * 0.08);
    this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + stabilizeHeal);

    this.processAchievementResult(recordLiveAchievementProgress({ level: this.level }));

    soundEngine.playLevelUp();
    this.spawnRingPulse(this.player.x, this.player.y, PALETTE.violetMain, 22, 195, 420);
    this.spawnRingPulse(this.player.x, this.player.y, PALETTE.ivoryCore, 14, 130, 340);

    this.runState = 'LEVEL_UP';
    this.physics.world.pause();
    this.tweens.pauseAll();
    this.resetKeyStates();
    this.manualAimReticle.setVisible(false);
    soundEngine.setAmbientActive(false);

    const hpRatio = this.stats.maxHp > 0 ? this.stats.hp / this.stats.maxHp : 1;
    const choices = rollUpgradeChoices(this.acquiredUpgrades, 3, hpRatio, this.level);
    this.emitHudSnapshot(true);
    gameEvents.emit('game:level-up', {
      level: this.level,
      choices,
    });
  }

  private applySelectedUpgrade(upgradeId: UpgradeId): void {
    const current = this.acquiredUpgrades[upgradeId] ?? 0;
    this.acquiredUpgrades[upgradeId] = current + 1;
    this.stats = applyUpgradeToStats(this.stats, upgradeId);

    this.physics.world.resume();
    this.tweens.resumeAll();
    this.resetKeyStates();

    // Visual confirmation burst around player
    this.spawnRingPulse(this.player.x, this.player.y, PALETTE.cyanMain, 18, 118, 290);
    this.glowEmitter.setParticleTint(PALETTE.cyanMain);
    this.glowEmitter.explode(8, this.player.x, this.player.y);

    // If excess XP triggers another level immediately, chain cleanly
    if (this.xp >= this.xpToNext) {
      this.triggerLevelUp();
      return;
    }

    this.runState = 'PLAYING';
    soundEngine.setAmbientActive(true);
    gameEvents.emit('game:resumed');
    this.emitHudSnapshot(true);
  }

  private computeTotalScore(elapsedSeconds: number): number {
    return (
      calculateRunScore(elapsedSeconds, this.kills, this.level) +
      this.elitesDefeated * 150 +
      this.bossDefeats * 1500 +
      this.stageBonusScore
    );
  }

  private buildRunSummary() {
    const elapsedSeconds = Math.floor(this.elapsedMs / 1000);
    const wave = this.getCurrentWave();
    const score = this.computeTotalScore(elapsedSeconds);
    const {
      isNewBestTime,
      isNewBestKills,
      isNewBestScore,
      isNewBestWave,
      isNewOperatorBestScore,
    } = updatePersonalBest(
      elapsedSeconds,
      this.kills,
      this.level,
      wave,
      score,
      this.operatorId,
    );

    this.processAchievementResult(
      recordRunCompletionAchievements({
        operatorId: this.operatorId,
        wave,
        level: this.level,
        elapsedSeconds,
      }),
    );

    const rank = evaluateRunRank({
      score,
      wave,
      kills: this.kills,
      elapsedSeconds,
      elitesDefeated: this.elitesDefeated,
    });

    return {
      gameMode: this.gameMode,
      stageReached: this.currentStageId,
      callsign: this.callsign,
      operatorId: this.operatorId,
      elapsedSeconds,
      kills: this.kills,
      elitesDefeated: this.elitesDefeated,
      level: this.level,
      wave,
      score,
      rank,
      newlyUnlockedAchievements: Array.from(this.runUnlockedAchievements),
      upgrades: { ...this.acquiredUpgrades },
      isNewBestTime,
      isNewBestKills,
      isNewBestScore,
      isNewBestWave,
      isNewOperatorBestScore,
    };
  }

  private handleStageCleared(): void {
    if (this.runState !== 'PLAYING' || this.gameMode !== 'campaign') return;

    const stageDef = STAGE_BY_ID[this.currentStageId];
    this.stageBonusScore += stageDef.completionBonus;

    // Vaporize remaining non-target enemies cleanly on stage clear
    const leftovers = this.enemies.getChildren() as EnemyEntity[];
    for (let i = leftovers.length - 1; i >= 0; i -= 1) {
      const rem = leftovers[i];
      if (rem.active) {
        this.spawnRingPulse(rem.x, rem.y, PALETTE.cyanMain, 8, 42, 220);
        rem.destroy();
      }
    }
    this.enemyProjectiles.clear(true, true);

    const elapsedSeconds = Math.floor(this.elapsedMs / 1000);
    const totalScore = this.computeTotalScore(elapsedSeconds);
    const { unlockedNextStage } = recordStageCompletion(this.currentStageId, totalScore);

    this.physics.world.pause();
    this.resetKeyStates();
    soundEngine.setAmbientActive(false);

    if (this.currentStageId === 4) {
      this.runState = 'CAMPAIGN_VICTORY';
      soundEngine.playBossDefeat();
      gameEvents.emit('game:campaign-victory', this.buildRunSummary());
      return;
    }

    this.runState = 'STAGE_CLEAR';
    const hpBeforeRestore = Math.ceil(this.stats.hp);
    const healAmount = Math.round(this.stats.maxHp * stageDef.healRestoreRatio);
    this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + healAmount);
    const hpAfterRestore = Math.ceil(this.stats.hp);
    soundEngine.playLevelUp();

    gameEvents.emit('game:stage-clear', {
      completedStage: this.currentStageId,
      nextStage: (this.currentStageId + 1) as StageId,
      stageName: stageDef.name,
      environment: stageDef.environment,
      operatorId: this.operatorId,
      callsign: this.callsign,
      hpBeforeRestore,
      hpAfterRestore,
      maxHp: this.stats.maxHp,
      hpRestored: Math.max(0, hpAfterRestore - hpBeforeRestore),
      stageBonusScore: stageDef.completionBonus,
      totalScore,
      kills: this.kills,
      elitesDefeated: this.elitesDefeated,
      level: this.level,
      wave: this.getCurrentWave(),
      elapsedSeconds,
      unlockedNextStage,
      upgrades: { ...this.acquiredUpgrades },
    });
  }

  private triggerGameOver(): void {
    if (this.runState === 'GAME_OVER') return;
    this.runState = 'GAME_OVER';
    soundEngine.setAmbientActive(false);

    soundEngine.playGameOver();
    this.applyControlledShake(280, 0.01);

    // Restrained mechanical explosion at player position (scorch smoke + amber metallic sparks)
    this.smokeEmitter.setParticleTint(0x282e38);
    this.smokeEmitter.explode(14, this.player.x, this.player.y);
    this.sparkEmitter.setParticleTint(PALETTE.amberCore);
    this.sparkEmitter.explode(26, this.player.x, this.player.y);
    this.glowEmitter.setParticleTint(PALETTE.amberMain);
    this.glowEmitter.explode(8, this.player.x, this.player.y);
    this.spawnRingPulse(this.player.x, this.player.y, PALETTE.amberMain, 16, 175, 420);

    this.player.setVisible(false);
    this.playerReactorCore.setVisible(false);
    this.playerTurret.setVisible(false);
    this.playerPoolLight.setVisible(false);
    this.engineerDrone.setVisible(false);
    this.targetReticle.setVisible(false);
    this.manualAimReticle.setVisible(false);
    this.worldHudGraphics.clear();

    const summary = this.buildRunSummary();
    this.physics.world.pause();
    this.resetKeyStates();

    gameEvents.emit('game:over', summary);
  }

  update(_time: number, rawDelta: number): void {
    const delta = Math.min(rawDelta, 50);

    if (this.runState === 'MENU') {
      this.updateEnvironmentAnimations(delta, _time);
      this.updateAmbientBackdrop(delta);
      return;
    }

    if (this.runState !== 'PLAYING') {
      return;
    }

    this.elapsedMs += delta;
    if (this.gameMode === 'campaign') {
      this.stageElapsedMs += delta;
    }
    this.simTimeMs += delta;

    this.updateEnvironmentAnimations(delta, this.simTimeMs);
    this.updateWaveProgression(delta);
    this.updateOperatorAbilityInput();
    this.updatePlayerMovement(delta);
    this.updateOperatorAbility(delta);
    this.updatePlayerRegenAndShield(delta);
    this.updateEnemySpawning(delta);
    this.updateEnemies(delta);
    this.updateEnemyProjectiles();
    this.updateEnvironmentalHazards(delta);
    this.updateAutoTargetingAndShooting(delta);
    this.updateProjectiles();
    this.updateXpOrbs(delta);
    this.drawPlayerWorldHud();

    this.hudEmitAccumulatorMs += delta;
    if (this.hudEmitAccumulatorMs >= 80) {
      this.hudEmitAccumulatorMs = 0;
      this.syncDynamicAudioState();
      this.emitHudSnapshot(false);
    }
  }

  private updateEnvironmentAnimations(delta: number, clockMs: number): void {
    if (this.visualSettings.reducedMotion) return;
    const dt = delta / 1000;

    // Subtle slow rotation of central sunken reactor turbine
    this.reactorTurbine.rotation += dt * 0.22;

    for (let i = 0; i < this.animatedProps.length; i += 1) {
      this.animatedProps[i].rotation += dt * (i % 2 === 0 ? 1.35 : -1.15);
    }

    // Restrained perimeter warning beacon pulse
    const pulse = 0.14 + (Math.sin(clockMs * 0.0022) * 0.5 + 0.5) * 0.2;
    for (let i = 0; i < this.warningBeacons.length; i += 1) {
      this.warningBeacons[i].setAlpha(pulse);
    }
  }

  private updateAmbientBackdrop(delta: number): void {
    if (this.visualSettings.reducedMotion) return;
    const dt = delta / 1000;
    this.menuCameraAngle += dt * 0.12;
    const cx = ARENA.width / 2;
    const cy = ARENA.height / 2;

    this.cameras.main.centerOn(
      cx + Math.cos(this.menuCameraAngle) * 100,
      cy + Math.sin(this.menuCameraAngle * 0.7) * 70,
    );

    for (const item of this.ambientDrifters) {
      item.sprite.x += item.vx * dt;
      item.sprite.y += item.vy * dt;
      item.sprite.rotation += item.rotSpeed * dt;

      if (item.sprite.x < cx - 720) item.sprite.x = cx + 720;
      if (item.sprite.x > cx + 720) item.sprite.x = cx - 720;
      if (item.sprite.y < cy - 520) item.sprite.y = cy + 520;
      if (item.sprite.y > cy + 520) item.sprite.y = cy - 520;
    }
  }

  private updateOperatorAbilityInput(): void {
    const ePressed = Boolean(this.abilityKeyE && Phaser.Input.Keyboard.JustDown(this.abilityKeyE));
    const shiftPressed = Boolean(
      this.abilityKeyShift && Phaser.Input.Keyboard.JustDown(this.abilityKeyShift),
    );
    const pointer = this.input.activePointer;
    const rightDown = Boolean(pointer && !pointer.wasTouch && pointer.rightButtonDown());
    const rightJustPressed = rightDown && !this.rightMouseWasDown;
    this.rightMouseWasDown = rightDown;

    if (ePressed || shiftPressed || rightJustPressed) {
      this.activateOperatorAbility();
    }
  }

  private activateOperatorAbility(): void {
    if (this.runState !== 'PLAYING') return;
    if (this.abilityCooldownMs > 0) return;

    const op = OPERATOR_BY_ID[this.operatorId];
    this.abilityCooldownMs = op.abilityCooldownMs;
    this.abilityActiveMs = op.abilityDurationMs;

    if (this.operatorId === 'vanguard') {
      this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + 16);
      soundEngine.playAbility('shield');
      this.spawnRingPulse(this.player.x, this.player.y, PALETTE.cyanMain, 18, 95, 320);
      this.glowEmitter.setParticleTint(PALETTE.cyanCore);
      this.glowEmitter.explode(8, this.player.x, this.player.y);
      this.emitAnnouncement('ENERGY SHIELD ACTIVE', 'Contact damage absorbed · +16 Hull', 'teal');
    } else if (this.operatorId === 'striker') {
      let mx = 0;
      let my = 0;
      if (this.cursors?.left.isDown || this.wasd?.left.isDown) mx -= 1;
      if (this.cursors?.right.isDown || this.wasd?.right.isDown) mx += 1;
      if (this.cursors?.up.isDown || this.wasd?.up.isDown) my -= 1;
      if (this.cursors?.down.isDown || this.wasd?.down.isDown) my += 1;
      if (mx === 0 && my === 0 && (this.touchMoveVec.x !== 0 || this.touchMoveVec.y !== 0)) {
        mx = this.touchMoveVec.x;
        my = this.touchMoveVec.y;
      }

      if (Math.hypot(mx, my) > 0.1) {
        const len = Math.hypot(mx, my);
        this.dashDirX = mx / len;
        this.dashDirY = my / len;
      } else {
        this.dashDirX = Math.cos(this.manualAimAngle);
        this.dashDirY = Math.sin(this.manualAimAngle);
      }

      this.dashHitEnemies.clear();
      this.invulnerableUntilMs = Math.max(this.invulnerableUntilMs, this.simTimeMs + 340);
      soundEngine.playAbility('dash');
      this.spawnRingPulse(this.player.x, this.player.y, PALETTE.amberMain, 16, 78, 220);
      this.sparkEmitter.setParticleTint(PALETTE.amberCore);
      this.sparkEmitter.explode(10, this.player.x, this.player.y);
    } else {
      // Engineer Attack Drone
      this.droneOrbitAngle = 0;
      this.droneFireCooldownMs = 0;
      this.engineerDrone.setPosition(this.player.x + 74, this.player.y);
      this.engineerDrone.setVisible(true);
      soundEngine.playAbility('drone');
      this.spawnRingPulse(this.player.x, this.player.y, PALETTE.violetMain, 16, 92, 300);
      this.emitAnnouncement('ATTACK DRONE DEPLOYED', 'Autonomous orbital turret online', 'violet');
    }

    this.emitHudSnapshot(true);
  }

  private updateOperatorAbility(delta: number): void {
    const dt = delta / 1000;
    if (this.abilityCooldownMs > 0) {
      this.abilityCooldownMs = Math.max(0, this.abilityCooldownMs - delta);
    }

    if (this.abilityActiveMs <= 0) {
      if (this.engineerDrone.visible) {
        this.engineerDrone.setVisible(false);
        this.spawnRingPulse(this.engineerDrone.x, this.engineerDrone.y, PALETTE.violetMain, 8, 36, 180);
      }
      return;
    }

    this.abilityActiveMs = Math.max(0, this.abilityActiveMs - delta);

    if (this.operatorId === 'striker') {
      const dashSpeed = 760;
      this.player.setVelocity(this.dashDirX * dashSpeed, this.dashDirY * dashSpeed);
      this.player.rotation = Math.atan2(this.dashDirY, this.dashDirX);
      if (!this.visualSettings.reducedMotion) {
        this.sparkEmitter.setParticleTint(PALETTE.amberMain);
        this.sparkEmitter.emitParticleAt(this.player.x, this.player.y, 1);
      }

      // Deal kinetic dash impact damage to enemies along dash path
      const dashDamage = 44 + Math.round(this.stats.damage * 1.4);
      const enemyList = this.enemies.getChildren() as EnemyEntity[];
      for (let i = 0; i < enemyList.length; i += 1) {
        const enemy = enemyList[i];
        if (!enemy.active || this.dashHitEnemies.has(enemy)) continue;
        const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, enemy.x, enemy.y);
        if (dist <= 44) {
          this.dashHitEnemies.add(enemy);
          enemy.hp -= dashDamage;
          enemy.setTintFill(0xede8dc);
          enemy.hitFlashUntil = this.simTimeMs + 70;
          enemy.hitScaleBoost = 0.18;
          enemy.knockbackVx = this.dashDirX * 320;
          enemy.knockbackVy = this.dashDirY * 320;
          this.sparkEmitter.setParticleTint(PALETTE.amberCore);
          this.sparkEmitter.explode(6, enemy.x, enemy.y);
          if (this.visualSettings.showDamageNumbers) {
            this.spawnDamageText(enemy.x, enemy.y - 16, dashDamage, enemy.hp <= 0);
          }
          if (enemy.hp <= 0) {
            this.destroyEnemy(enemy);
          } else {
            soundEngine.playEnemyHit();
          }
        }
      }
    } else if (this.operatorId === 'engineer') {
      this.droneOrbitAngle += dt * 2.35;
      const orbitRadius = 74;
      const dx = this.player.x + Math.cos(this.droneOrbitAngle) * orbitRadius;
      const dy = this.player.y + Math.sin(this.droneOrbitAngle) * orbitRadius;
      this.engineerDrone.setPosition(dx, dy);

      // Find nearest enemy to drone within 360px
      const enemyList = this.enemies.getChildren() as EnemyEntity[];
      let best: EnemyEntity | null = null;
      let bestDistSq = 360 * 360;
      for (let i = 0; i < enemyList.length; i += 1) {
        const enemy = enemyList[i];
        if (!enemy.active) continue;
        const ex = enemy.x - dx;
        const ey = enemy.y - dy;
        const dSq = ex * ex + ey * ey;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          best = enemy;
        }
      }

      this.droneFireCooldownMs = Math.max(0, this.droneFireCooldownMs - delta);
      if (best) {
        const aimAngle = Phaser.Math.Angle.Between(dx, dy, best.x, best.y);
        this.engineerDrone.rotation = Phaser.Math.Angle.RotateTo(
          this.engineerDrone.rotation,
          aimAngle,
          0.35,
        );
        if (this.droneFireCooldownMs <= 0) {
          this.droneFireCooldownMs = 320;
          const bolt = this.projectiles.create(
            dx + Math.cos(aimAngle) * 12,
            dy + Math.sin(aimAngle) * 12,
            'projectile-bolt',
          ) as ProjectileEntity;
          bolt.setDepth(16);
          bolt.setRotation(aimAngle);
          bolt.setScale(0.78);
          bolt.setTint(PALETTE.violetCore);
          const body = bolt.body as Phaser.Physics.Arcade.Body;
          body.setCircle(6, bolt.width / 2 - 6, bolt.height / 2 - 6);
          bolt.setVelocity(Math.cos(aimAngle) * 680, Math.sin(aimAngle) * 680);
          bolt.damage = Math.max(12, Math.round(this.stats.damage * 0.72));
          bolt.pierceLeft = 0;
          bolt.bornAt = this.simTimeMs;
          bolt.lifeMs = 850;
          bolt.lastTrailAt = this.simTimeMs;
          bolt.hitEnemies = new Set();
          this.glowEmitter.setParticleTint(PALETTE.violetMain);
          this.glowEmitter.emitParticleAt(dx, dy, 1);
          soundEngine.playShoot();
        }
      } else {
        this.engineerDrone.rotation = this.droneOrbitAngle + Math.PI / 2;
      }

      if (this.abilityActiveMs <= 0) {
        this.engineerDrone.setVisible(false);
        this.spawnRingPulse(dx, dy, PALETTE.violetMain, 8, 38, 180);
      }
    }
  }

  private updatePlayerMovement(delta: number): void {
    const dt = delta / 1000;
    const isDashing = this.operatorId === 'striker' && this.abilityActiveMs > 0;
    let moveX = 0;
    let moveY = 0;

    if (this.cursors?.left.isDown || this.wasd?.left.isDown) moveX -= 1;
    if (this.cursors?.right.isDown || this.wasd?.right.isDown) moveX += 1;
    if (this.cursors?.up.isDown || this.wasd?.up.isDown) moveY -= 1;
    if (this.cursors?.down.isDown || this.wasd?.down.isDown) moveY += 1;

    if (moveX === 0 && moveY === 0 && (this.touchMoveVec.x !== 0 || this.touchMoveVec.y !== 0)) {
      moveX = this.touchMoveVec.x;
      moveY = this.touchMoveVec.y;
    }

    const moving = Math.hypot(moveX, moveY) > 0.05;

    if (!isDashing) {
      if (moving) {
        this.hasMoved = true;
        const length = Math.hypot(moveX, moveY);
        const nx = moveX / length;
        const ny = moveY / length;
        this.player.setVelocity(nx * this.stats.moveSpeed, ny * this.stats.moveSpeed);

        // Mechanical chassis alignment & subtle tread drive pulse
        const moveAngle = Math.atan2(ny, nx);
        this.player.rotation = Phaser.Math.Angle.RotateTo(this.player.rotation, moveAngle, 0.12);

        if (!this.visualSettings.reducedMotion) {
          const stride = 1 + Math.sin(this.simTimeMs * 0.022) * 0.025;
          this.player.setScale(stride, 2 - stride);

          // Restrained exhaust/thruster vent wake tinted by equipped Reactor Effect
          this.thrusterTrailTimerMs -= delta;
          if (this.thrusterTrailTimerMs <= 0) {
            this.thrusterTrailTimerMs = 46;
            this.smokeEmitter.setParticleTint(0x28303b);
            this.smokeEmitter.emitParticleAt(this.player.x - nx * 16, this.player.y - ny * 16, 1);
            this.trailEmitter.setParticleTint(this.getReactorAccentColor());
            this.trailEmitter.emitParticleAt(this.player.x - nx * 14, this.player.y - ny * 14, 1);
          }
        }
      } else {
        this.player.setVelocity(0, 0);
        this.player.setScale(1, 1);
      }
    }

    // Animated internal reactor core rotor (spins faster under movement load)
    const reactorRate = moving ? 4.2 : 2.1;
    this.playerReactorCore.setPosition(this.player.x, this.player.y);
    if (!this.visualSettings.reducedMotion) {
      this.playerReactorCore.rotation += dt * reactorRate;
    }

    // Controlled ambient pool light follows player unit
    this.playerPoolLight.setPosition(this.player.x, this.player.y);

    // Smooth weapon breech recoil recovery along firing axis
    if (this.turretRecoilOffset > 0.05) {
      this.turretRecoilOffset *= Math.exp(-18 * dt);
    } else {
      this.turretRecoilOffset = 0;
    }
    const turretAngle = this.playerTurret.rotation;
    this.playerTurret.setPosition(
      this.player.x - Math.cos(turretAngle) * this.turretRecoilOffset,
      this.player.y - Math.sin(turretAngle) * this.turretRecoilOffset,
    );
  }

  private updatePlayerRegenAndShield(delta: number): void {
    if (this.stats.hpRegenPerSec > 0 && this.stats.hp < this.stats.maxHp) {
      this.stats.hp = Math.min(
        this.stats.maxHp,
        this.stats.hp + this.stats.hpRegenPerSec * (delta / 1000),
      );
    }

    if (this.simTimeMs < this.invulnerableUntilMs) {
      const pulse = Math.sin(this.simTimeMs * 0.045) > 0 ? 0.52 : 1;
      this.player.setAlpha(pulse);
    } else if (this.player.alpha !== 1) {
      this.player.setAlpha(1);
    }
  }

  private getCurrentWave(): number {
    if (this.gameMode === 'campaign') {
      const stageDef = STAGE_BY_ID[this.currentStageId];
      return this.stageWavePhase === 1 ? stageDef.waveStart : stageDef.waveEnd;
    }
    return Math.floor(this.elapsedMs / 45000) + 1;
  }

  private emitAnnouncement(
    title: string,
    subtitle: string,
    tone: HudAnnouncement['tone'],
  ): void {
    this.announcementSeq += 1;
    gameEvents.emit('game:announcement', {
      id: this.announcementSeq,
      title,
      subtitle,
      tone,
    });
  }

  private updateWaveProgression(delta: number): void {
    if (this.gameMode === 'campaign') {
      const stageDef = STAGE_BY_ID[this.currentStageId];
      if (this.stageWavePhase === 1 && this.stageElapsedMs >= stageDef.waveDurationMs) {
        this.stageWavePhase = 2;
        soundEngine.playWaveAlert(true);
        const midKind: EnemyKind =
          stageDef.id >= 2 && stageDef.allowedEnemies.includes('brute')
            ? 'brute'
            : stageDef.allowedEnemies[stageDef.allowedEnemies.length - 1] ?? 'stalker';
        this.spawnEnemy(midKind, false);
        this.emitAnnouncement(
          `${stageDef.code} // WAVE ${String(stageDef.waveEnd).padStart(2, '0')} ESCALATION`,
          `Objective in progress: ${stageDef.objectiveTitle}`,
          stageDef.id === 4 ? 'crimson' : stageDef.id === 3 ? 'violet' : 'amber',
        );
      }

      if (!this.stageObjectiveSpawned && this.stageElapsedMs >= stageDef.waveDurationMs * 2) {
        this.stageObjectiveSpawned = true;
        this.stageObjectiveDefeated = 0;

        if (stageDef.stageEndBoss === 'warden') {
          this.stageObjectiveTargetCount = 1;
          this.spawnWardenBoss(stageDef.waveEnd, true);
        } else if (stageDef.stageEndBoss === 'elite_pack') {
          this.stageObjectiveTargetCount = 2;
          this.spawnEnemy('rusher', true, true);
          this.spawnEnemy('brute', true, true);
          soundEngine.playWaveAlert(true);
          this.emitAnnouncement(
            `${stageDef.code} FINALE // CONTAINMENT GUARD`,
            'Neutralize both Overclocked Elites to stabilise the core',
            'violet',
          );
        } else if (stageDef.stageEndBoss === 'elite_brute') {
          this.stageObjectiveTargetCount = 1;
          this.spawnEnemy('brute', true, true);
          soundEngine.playWaveAlert(true);
          this.emitAnnouncement(
            `${stageDef.code} FINALE // COOLING COMMANDER`,
            'Destroy the Elite Cryo Brute to restore tunnel flow',
            'teal',
          );
        } else {
          this.stageObjectiveTargetCount = 1;
          this.spawnEnemy('stalker', true, true);
          soundEngine.playWaveAlert(true);
          this.emitAnnouncement(
            `${stageDef.code} FINALE // RELAY OVERSEER`,
            'Neutralize the Elite Stalker to secure Perimeter Relay',
            'amber',
          );
        }
      }

      if (this.elapsedMs >= 300000 && !this.runUnlockedAchievements.has('five_minutes')) {
        this.processAchievementResult(
          recordLiveAchievementProgress({ elapsedSeconds: Math.floor(this.elapsedMs / 1000) }),
        );
      }
      return;
    }

    // Endless Survival Mode wave logic (progressive early onboarding -> intense mid/late waves)
    const wave = this.getCurrentWave();
    if (wave > this.lastAnnouncedWave) {
      this.lastAnnouncedWave = wave;
      this.processAchievementResult(recordLiveAchievementProgress({ wave }));
      const isEliteMilestone = wave >= 4;
      soundEngine.playWaveAlert(wave >= 2);

      if (wave >= 3 && wave % 3 === 0 && this.lastBossWaveSpawned !== wave && (!this.activeBoss || !this.activeBoss.active)) {
        this.lastBossWaveSpawned = wave;
        this.spawnWardenBoss(wave, false);
      } else if (isEliteMilestone) {
        const eliteKind: EnemyKind =
          wave >= 4 ? (wave % 2 === 0 ? 'brute' : 'rusher') : wave === 3 ? 'rusher' : 'stalker';
        this.spawnEnemy(eliteKind, true);
        this.emitAnnouncement(
          `WAVE ${String(wave).padStart(2, '0')} // ELITE DETECTED`,
          `Armoured ${eliteKind.toUpperCase()} unit breached perimeter`,
          'amber',
        );
      } else {
        this.emitAnnouncement(
          `WAVE ${String(wave).padStart(2, '0')} // ESCALATION`,
          'Hostile swarm density increasing',
          'teal',
        );
      }
    }

    if (this.elapsedMs >= 180000) {
      this.eliteSpawnTimerMs -= delta;
      if (this.eliteSpawnTimerMs <= 0) {
        const elapsedSec = this.elapsedMs / 1000;
        const eliteKind = this.pickEnemyKind(elapsedSec);
        this.spawnEnemy(eliteKind, true);
        soundEngine.playWaveAlert(true);
        this.emitAnnouncement(
          'ELITE SIGNAL // WARNING',
          `High-threat ${eliteKind.toUpperCase()} inbound`,
          'crimson',
        );
        this.eliteSpawnTimerMs = Math.max(26000, 44000 - wave * 1800);
      }
    }

    if (this.elapsedMs >= 300000 && !this.runUnlockedAchievements.has('five_minutes')) {
      this.processAchievementResult(
        recordLiveAchievementProgress({ elapsedSeconds: Math.floor(this.elapsedMs / 1000) }),
      );
    }
  }

  private updateEnemySpawning(delta: number): void {
    this.spawnTimerMs -= delta;
    if (this.spawnTimerMs > 0) return;

    const elapsedSec = this.elapsedMs / 1000;
    const wave = this.getCurrentWave();
    const bossActiveInEndless =
      this.gameMode === 'endless' && Boolean(this.activeBoss && this.activeBoss.active);
    const maxEnemies =
      this.gameMode === 'campaign'
        ? Math.min(48, Math.round(7 + this.currentStageId * 4 + this.stageWavePhase * 3 + (this.currentStageId >= 2 ? 2 : 0)))
        : bossActiveInEndless
          ? 9
          : Math.min(72, Math.round(6 + elapsedSec * 0.15 + (wave - 1) * 1.9));
    const activeCount = this.enemies.countActive(true);

    if (activeCount < maxEnemies) {
      const packSize =
        this.gameMode === 'campaign'
          ? this.currentStageId >= 3 || (this.currentStageId >= 2 && this.stageWavePhase === 2)
            ? 2
            : 1
          : bossActiveInEndless
            ? 1
            : elapsedSec > 260
              ? 3
              : elapsedSec > 135
                ? 2
                : 1;
      const toSpawn = Math.min(packSize, maxEnemies - activeCount);
      for (let i = 0; i < toSpawn; i += 1) {
        this.spawnEnemy(this.pickEnemyKind(elapsedSec), false);
      }
    }

    let baseInterval =
      this.gameMode === 'campaign'
        ? Math.max(500, 1520 - this.currentStageId * 135 - this.stageWavePhase * 115)
        : Math.max(320, 1950 - elapsedSec * 4.8 - (wave - 1) * 38);
    if (bossActiveInEndless) {
      baseInterval *= 1.8;
    }
    this.spawnTimerMs = baseInterval * (0.85 + Math.random() * 0.3);
  }

  private pickEnemyKind(elapsedSec: number): EnemyKind {
    if (this.gameMode === 'campaign') {
      const stageDef = STAGE_BY_ID[this.currentStageId];
      const allowed = stageDef.allowedEnemies;
      // Stage 1 Wave 1 introduces Stalkers alone before mixing Rushers in Wave 2
      const candidates = allowed.map((kind) => ({
        kind,
        weight:
          this.currentStageId === 1 && this.stageWavePhase === 1 && kind === 'rusher'
            ? 0
            : stageDef.spawnWeights[kind] ?? 20,
      }));
      const total = candidates.reduce((s, c) => s + c.weight, 0);
      let roll = Math.random() * total;
      for (const c of candidates) {
        roll -= c.weight;
        if (roll <= 0) return c.kind;
      }
      return allowed[0] ?? 'stalker';
    }

    const candidates: EnemyArchetypeConfig[] = Object.values(ENEMY_ARCHETYPES).filter(
      (cfg) => elapsedSec >= cfg.minElapsedSeconds,
    );
    const totalWeight = candidates.reduce((sum, item) => sum + item.weight, 0);
    let roll = Math.random() * totalWeight;
    for (const candidate of candidates) {
      roll -= candidate.weight;
      if (roll <= 0) return candidate.kind;
    }
    return 'stalker';
  }

  private spawnEnemy(kind: EnemyKind, isElite = false, isStageTarget = false): void {
    const cfg = ENEMY_ARCHETYPES[kind];
    const cam = this.cameras.main;
    const view = cam.worldView;
    const margin = 78;

    // Pick a random edge just outside the visible viewport
    const edge = Math.floor(Math.random() * 4);
    let x = this.player.x;
    let y = this.player.y;

    if (edge === 0) {
      x = Phaser.Math.Between(view.left - margin, view.right + margin);
      y = view.top - margin;
    } else if (edge === 1) {
      x = view.right + margin;
      y = Phaser.Math.Between(view.top - margin, view.bottom + margin);
    } else if (edge === 2) {
      x = Phaser.Math.Between(view.left - margin, view.right + margin);
      y = view.bottom + margin;
    } else {
      x = view.left - margin;
      y = Phaser.Math.Between(view.top - margin, view.bottom + margin);
    }

    const minBound = ARENA.borderPadding + 28;
    const maxBoundX = ARENA.width - ARENA.borderPadding - 28;
    const maxBoundY = ARENA.height - ARENA.borderPadding - 28;
    x = Phaser.Math.Clamp(x, minBound, maxBoundX);
    y = Phaser.Math.Clamp(y, minBound, maxBoundY);

    // Ensure enemies never spawn directly on top of the player if player hugs a wall
    const distToPlayer = Phaser.Math.Distance.Between(x, y, this.player.x, this.player.y);
    if (distToPlayer < 290) {
      const awayAngle = Phaser.Math.Angle.Between(this.player.x, this.player.y, ARENA.width / 2, ARENA.height / 2);
      x = Phaser.Math.Clamp(this.player.x + Math.cos(awayAngle) * 360, minBound, maxBoundX);
      y = Phaser.Math.Clamp(this.player.y + Math.sin(awayAngle) * 360, minBound, maxBoundY);
    }

    const elapsedSec = this.elapsedMs / 1000;
    const wave = this.getCurrentWave();
    const earlySec = Math.min(180, elapsedSec);
    const midSec = Math.max(0, Math.min(90, elapsedSec - 180));
    const lateSec = Math.max(0, elapsedSec - 270);
    const eliteMult = isElite ? (this.gameMode === 'campaign' ? 1.65 : 1.95) : 1;
    const hpScale =
      (1 + earlySec * 0.0032 + midSec * 0.0075 + lateSec * 0.013 + (wave - 1) * 0.048) *
      eliteMult;
    const speedScale =
      (1 + Math.min(0.46, earlySec * 0.0009 + (midSec + lateSec) * 0.002 + (wave - 1) * 0.015)) *
      (isElite ? 1.1 : 1);
    const lateDamageScale = this.gameMode === 'endless' ? 1 + Math.max(0, wave - 6) * 0.14 : 1;

    const enemy = this.enemies.create(x, y, cfg.textureKey) as EnemyEntity;
    enemy.setDepth(isElite ? 14 : 12);
    enemy.setCollideWorldBounds(true);

    const body = enemy.body as Phaser.Physics.Arcade.Body;
    const effectiveRadius = isElite ? Math.round(cfg.radius * 1.18) : cfg.radius;
    body.setCircle(
      effectiveRadius,
      enemy.width / 2 - effectiveRadius,
      enemy.height / 2 - effectiveRadius,
    );

    enemy.enemyKind = kind;
    enemy.isElite = isElite;
    enemy.isBoss = false;
    enemy.isStageTarget = isStageTarget;
    enemy.maxHp = Math.round(cfg.baseHp * hpScale);
    enemy.hp = enemy.maxHp;
    enemy.moveSpeed = cfg.baseSpeed * speedScale;
    enemy.contactDamage = Math.round(cfg.contactDamage * (isElite ? 1.25 : 1) * lateDamageScale);
    enemy.xpValue = Math.round(cfg.xpValue * (isElite ? 3 : 1));
    enemy.largeOrb = isElite || cfg.largeOrb;
    enemy.hitFlashUntil = 0;
    enemy.knockbackVx = 0;
    enemy.knockbackVy = 0;
    enemy.spawnAnimUntil = this.simTimeMs + 190;
    enemy.hitScaleBoost = 0;
    enemy.attackState = 'chase';
    enemy.attackTimerMs = 0;
    enemy.attackCooldownMs = kind === 'rusher' ? 1400 : kind === 'brute' ? 1800 : 0;
    enemy.telegraphAngle = 0;
    enemy.telegraphRadius = kind === 'brute' ? 115 : 0;
    enemy.bossPhase = 1;
    enemy.bossAttackType = 'volley';
    enemy.setScale(0.4);
    enemy.setAlpha(0.35);

    if (!this.visualSettings.reducedMotion) {
      enemy.play(`anim-enemy-${kind}`, true);
    }

    this.trackBestiaryEncounter(kind);
    if (isElite) {
      this.trackBestiaryEncounter('elite');
      this.spawnRingPulse(x, y, PALETTE.amberMain, 18, 86, 360);
      this.spawnRingPulse(x, y, PALETTE.violetMain, 10, 58, 280);
    }
  }

  private trackBestiaryEncounter(id: BestiaryId): void {
    const res = recordBestiaryEncounter(id);
    if (res.newlyDiscovered) {
      soundEngine.playDiscovery();
      gameEvents.emit('game:bestiary-discovered', id);
    }
  }

  private spawnWardenBoss(wave: number, isStageTarget = false): void {
    const angle = Math.random() * Math.PI * 2;
    const spawnDist = 420;
    const minBound = ARENA.borderPadding + 80;
    const maxBoundX = ARENA.width - ARENA.borderPadding - 80;
    const maxBoundY = ARENA.height - ARENA.borderPadding - 80;
    const x = Phaser.Math.Clamp(this.player.x + Math.cos(angle) * spawnDist, minBound, maxBoundX);
    const y = Phaser.Math.Clamp(this.player.y + Math.sin(angle) * spawnDist, minBound, maxBoundY);

    const boss = this.enemies.create(x, y, 'boss-warden') as EnemyEntity;
    boss.setDepth(16);
    boss.setCollideWorldBounds(true);

    const body = boss.body as Phaser.Physics.Arcade.Body;
    const radius = 44;
    body.setCircle(radius, boss.width / 2 - radius, boss.height / 2 - radius);

    const scaleTier = Math.max(0, Math.floor((wave - 3) / 3));
    boss.enemyKind = 'brute';
    boss.isElite = false;
    boss.isBoss = true;
    boss.isStageTarget = isStageTarget;
    boss.maxHp = isStageTarget ? 1150 : 780 + scaleTier * 480;
    boss.hp = boss.maxHp;
    boss.moveSpeed = 70 + scaleTier * 5;
    boss.contactDamage = 14 + scaleTier * 2;
    boss.xpValue = 180 + scaleTier * 60;
    boss.largeOrb = true;
    boss.hitFlashUntil = 0;
    boss.knockbackVx = 0;
    boss.knockbackVy = 0;
    boss.spawnAnimUntil = this.simTimeMs + 340;
    boss.hitScaleBoost = 0;
    boss.attackState = 'chase';
    boss.attackTimerMs = 0;
    boss.attackCooldownMs = 2400;
    boss.telegraphAngle = 0;
    boss.telegraphRadius = 175;
    boss.bossPhase = 1;
    boss.bossAttackType = 'volley';
    boss.setScale(0.45);
    boss.setAlpha(0.35);

    if (!this.visualSettings.reducedMotion) {
      boss.play('anim-boss-warden', true);
    }

    this.activeBoss = boss;
    this.trackBestiaryEncounter('warden');
    soundEngine.playBossAlert(1);
    this.applyControlledShake(260, 0.009);
    this.spawnRingPulse(x, y, PALETTE.redMain, 26, 175, 460);
    this.spawnRingPulse(x, y, PALETTE.amberMain, 18, 125, 360);
    this.emitAnnouncement(
      isStageTarget ? 'FINAL BOSS // REACTOR WARDEN AWAKENED' : 'APEX THREAT // REACTOR WARDEN',
      `Wave ${String(wave).padStart(2, '0')} Containment Siege Construct online`,
      'crimson',
    );
    this.syncDynamicAudioState();
    this.emitHudSnapshot(true);
  }

  private updateEnemies(delta: number): void {
    const dt = delta / 1000;
    const enemyList = this.enemies.getChildren() as EnemyEntity[];
    const px = this.player.x;
    const py = this.player.y;

    for (let i = 0; i < enemyList.length; i += 1) {
      const enemy = enemyList[i];
      if (!enemy.active) continue;

      // Clear hit flash tint
      if (enemy.hitFlashUntil > 0 && this.simTimeMs >= enemy.hitFlashUntil) {
        enemy.hitFlashUntil = 0;
        enemy.clearTint();
      }

      // Smooth spawn materialization & hit recoil scale punch
      const eliteScale = enemy.isBoss ? 1 : enemy.isElite ? 1.24 : 1;
      const spawnDuration = enemy.isBoss ? 340 : 190;
      let baseScale = eliteScale;
      if (enemy.spawnAnimUntil > 0) {
        const remaining = enemy.spawnAnimUntil - this.simTimeMs;
        if (remaining <= 0) {
          enemy.spawnAnimUntil = 0;
          enemy.setAlpha(1);
        } else {
          const progress = 1 - remaining / spawnDuration;
          baseScale = eliteScale * (0.4 + 0.6 * progress);
          enemy.setAlpha(0.35 + 0.65 * progress);
        }
      }

      if (enemy.hitScaleBoost > 0.004) {
        enemy.hitScaleBoost *= Math.exp(-16 * dt);
      } else {
        enemy.hitScaleBoost = 0;
      }
      enemy.setScale(baseScale + enemy.hitScaleBoost);

      const dx = px - enemy.x;
      const dy = py - enemy.y;
      const dist = Math.hypot(dx, dy) || 1;
      const aimAngle = Math.atan2(dy, dx);

      enemy.attackCooldownMs = Math.max(0, enemy.attackCooldownMs - delta);

      // Boss Phase 2 transition check
      if (enemy.isBoss && enemy.bossPhase === 1 && enemy.hp <= enemy.maxHp * 0.5) {
        enemy.bossPhase = 2;
        enemy.moveSpeed *= 1.18;
        enemy.attackCooldownMs = 950;
        soundEngine.playBossAlert(2);
        this.applyControlledShake(220, 0.008);
        this.spawnRingPulse(enemy.x, enemy.y, PALETTE.violetMain, 26, 165, 380);
        this.spawnRingPulse(enemy.x, enemy.y, PALETTE.redMain, 18, 120, 300);
        this.emitAnnouncement(
          'WARDEN OVERCLOCK // PHASE 2',
          'Plasma barrages intensified · Escort drones launched',
          'crimson',
        );
        for (let e = 0; e < 2; e += 1) {
          this.spawnEnemy('rusher', false);
        }
      }

      // Attack Telegraph & State Machine
      let speedMult = 1;
      let moveAngle = aimAngle;

      if (enemy.isBoss) {
        if (enemy.attackState === 'chase') {
          if (enemy.attackCooldownMs <= 0 && dist < 560) {
            enemy.attackState = 'windup';
            enemy.telegraphAngle = aimAngle;
            if (enemy.bossPhase === 2 && dist < 210 && enemy.bossAttackType === 'volley') {
              enemy.bossAttackType = 'slam';
              enemy.attackTimerMs = 1050;
              enemy.telegraphRadius = 185;
            } else {
              enemy.bossAttackType = 'volley';
              enemy.attackTimerMs = enemy.bossPhase === 2 ? 780 : 920;
            }
            soundEngine.playTelegraphWarning('warden');
          }
        } else if (enemy.attackState === 'windup') {
          speedMult = enemy.bossAttackType === 'slam' ? 0.12 : 0.35;
          if (enemy.bossAttackType === 'volley') {
            // Track slowly up until last 280ms so player can dodge the locked fan
            if (enemy.attackTimerMs > 280) {
              enemy.telegraphAngle = Phaser.Math.Angle.RotateTo(
                enemy.telegraphAngle,
                aimAngle,
                0.04,
              );
            }
          }
          enemy.attackTimerMs -= delta;
          if (enemy.attackTimerMs <= 0) {
            if (enemy.bossAttackType === 'slam') {
              this.spawnRingPulse(enemy.x, enemy.y, PALETTE.redMain, 24, enemy.telegraphRadius, 320);
              this.applyControlledShake(150, 0.006);
              if (dist <= enemy.telegraphRadius) {
                this.applyDirectDamage(14, enemy.x, enemy.y, 400);
              }
            } else {
              this.fireBossVolley(enemy);
            }
            enemy.attackState = 'chase';
            enemy.attackCooldownMs = enemy.bossPhase === 2 ? 2500 : 3400;
          }
        }
      } else if (enemy.enemyKind === 'rusher') {
        if (enemy.attackState === 'chase') {
          if (enemy.attackCooldownMs <= 0 && dist > 110 && dist < 235) {
            enemy.attackState = 'windup';
            enemy.attackTimerMs = 680;
            enemy.telegraphAngle = aimAngle;
            soundEngine.playTelegraphWarning('rusher');
          }
        } else if (enemy.attackState === 'windup') {
          speedMult = 0.16;
          if (enemy.attackTimerMs > 240) {
            enemy.telegraphAngle = Phaser.Math.Angle.RotateTo(
              enemy.telegraphAngle,
              aimAngle,
              0.08,
            );
          }
          enemy.attackTimerMs -= delta;
          if (enemy.attackTimerMs <= 0) {
            enemy.attackState = 'active';
            enemy.attackTimerMs = 310;
            this.spawnRingPulse(enemy.x, enemy.y, PALETTE.amberMain, 8, 36, 180);
          }
        } else if (enemy.attackState === 'active') {
          speedMult = 1.85;
          moveAngle = enemy.telegraphAngle;
          enemy.attackTimerMs -= delta;
          if (enemy.attackTimerMs <= 0) {
            enemy.attackState = 'chase';
            enemy.attackCooldownMs = 3400;
          }
        }
      } else if (enemy.enemyKind === 'brute') {
        if (enemy.attackState === 'chase') {
          if (enemy.attackCooldownMs <= 0 && dist < 130) {
            enemy.attackState = 'windup';
            enemy.attackTimerMs = 920;
            enemy.telegraphRadius = enemy.isElite ? 132 : 115;
            soundEngine.playTelegraphWarning('brute');
          }
        } else if (enemy.attackState === 'windup') {
          speedMult = 0.14;
          enemy.attackTimerMs -= delta;
          if (enemy.attackTimerMs <= 0) {
            const blastR = enemy.telegraphRadius || 115;
            this.spawnRingPulse(enemy.x, enemy.y, PALETTE.redMain, 18, blastR, 280);
            this.applyControlledShake(120, 0.005);
            if (dist <= blastR) {
              this.applyDirectDamage(enemy.isElite ? 14 : 11, enemy.x, enemy.y, 380);
            }
            enemy.attackState = 'chase';
            enemy.attackCooldownMs = 4200;
          }
        }
      }

      let vx = Math.cos(moveAngle) * enemy.moveSpeed * speedMult;
      let vy = Math.sin(moveAngle) * enemy.moveSpeed * speedMult;

      // Soft neighbor separation so swarms fan out organically
      let sepX = 0;
      let sepY = 0;
      const minSep = enemy.isBoss ? 72 : enemy.enemyKind === 'brute' ? 46 : 30;
      const minSepSq = minSep * minSep;

      for (let j = 0; j < enemyList.length; j += 1) {
        if (i === j) continue;
        const other = enemyList[j];
        if (!other.active) continue;

        const ox = enemy.x - other.x;
        const oy = enemy.y - other.y;
        const dSq = ox * ox + oy * oy;
        if (dSq > 0.01 && dSq < minSepSq) {
          const d = Math.sqrt(dSq);
          const push = (minSep - d) / minSep;
          sepX += (ox / d) * push;
          sepY += (oy / d) * push;
        }
      }

      const knockScale = enemy.isBoss ? 0.12 : 1;
      vx += sepX * 95 + enemy.knockbackVx * knockScale;
      vy += sepY * 95 + enemy.knockbackVy * knockScale;

      // Decay knockback smoothly
      const decay = Math.exp(-10 * dt);
      enemy.knockbackVx *= decay;
      enemy.knockbackVy *= decay;

      enemy.setVelocity(vx, vy);

      // Distinctive mechanical orientation & attack anticipation
      if (enemy.isBoss) {
        enemy.rotation = Phaser.Math.Angle.RotateTo(
          enemy.rotation,
          enemy.attackState === 'windup' ? enemy.telegraphAngle : aimAngle,
          0.05,
        );
      } else if (enemy.enemyKind === 'rusher') {
        enemy.rotation = enemy.attackState !== 'chase' ? enemy.telegraphAngle : aimAngle;
        if (enemy.attackState === 'active' && !this.visualSettings.reducedMotion) {
          enemy.setScale(
            (baseScale + enemy.hitScaleBoost) * 1.15,
            (baseScale + enemy.hitScaleBoost) * 0.88,
          );
        }
      } else if (enemy.enemyKind === 'brute') {
        enemy.rotation = Phaser.Math.Angle.RotateTo(enemy.rotation, aimAngle, 0.045);
        if (enemy.attackState === 'windup' && !this.visualSettings.reducedMotion) {
          const chargePulse = 1 + Math.sin(this.simTimeMs * 0.025) * 0.05;
          enemy.setScale((baseScale + enemy.hitScaleBoost) * chargePulse);
        }
      } else {
        // Stalker mechanical pursuit stride sway
        const sway = this.visualSettings.reducedMotion
          ? 0
          : Math.sin(this.simTimeMs * 0.008 + i) * 0.14;
        enemy.rotation = aimAngle + sway;
      }
    }
  }

  private fireBossVolley(boss: EnemyEntity): void {
    const count = boss.bossPhase === 2 ? 7 : 5;
    const spreadRad = boss.bossPhase === 2 ? Math.PI * 0.66 : Math.PI * 0.5;
    const boltSpeed = boss.bossPhase === 2 ? 238 : 210;
    const now = this.simTimeMs;

    for (let i = 0; i < count; i += 1) {
      const ratio = i / (count - 1) - 0.5;
      const angle = boss.telegraphAngle + ratio * spreadRad;
      const bx = boss.x + Math.cos(angle) * 44;
      const by = boss.y + Math.sin(angle) * 44;

      const bolt = this.enemyProjectiles.create(bx, by, 'boss-bolt') as EnemyBoltEntity;
      bolt.setDepth(21);
      bolt.setRotation(angle);
      const body = bolt.body as Phaser.Physics.Arcade.Body;
      body.setCircle(7, bolt.width / 2 - 7, bolt.height / 2 - 7);
      bolt.setVelocity(Math.cos(angle) * boltSpeed, Math.sin(angle) * boltSpeed);
      bolt.damage = boss.bossPhase === 2 ? 11 : 9;
      bolt.bornAt = now;
      bolt.lifeMs = 3600;
    }

    this.spawnRingPulse(boss.x, boss.y, PALETTE.amberMain, 30, 82, 220);
  }

  private updateEnemyProjectiles(): void {
    const bolts = this.enemyProjectiles.getChildren() as EnemyBoltEntity[];
    for (let i = bolts.length - 1; i >= 0; i -= 1) {
      const bolt = bolts[i];
      if (!bolt.active) continue;
      if (
        this.simTimeMs - bolt.bornAt >= bolt.lifeMs ||
        bolt.x < ARENA.borderPadding ||
        bolt.x > ARENA.width - ARENA.borderPadding ||
        bolt.y < ARENA.borderPadding ||
        bolt.y > ARENA.height - ARENA.borderPadding
      ) {
        bolt.destroy();
      }
    }
  }

  private updateEnvironmentalHazards(delta: number): void {
    const wave = this.getCurrentWave();
    const cx = ARENA.width / 2;
    const cy = ARENA.height / 2;
    const reactorRadius = 260;

    const activeClockMs = this.gameMode === 'campaign' ? this.stageElapsedMs : this.elapsedMs;
    const isContainmentOrVault =
      this.currentEnvironment === 'containment' || this.currentEnvironment === 'vault';
    const hazardPulseColor =
      this.currentEnvironment === 'cooling'
        ? PALETTE.cyanMain
        : this.currentEnvironment === 'containment'
          ? PALETTE.violetMain
          : PALETTE.amberCore;

    // 1. Reactor Core Overcharge Pulse
    const coreStartMs =
      this.gameMode === 'campaign'
        ? this.currentStageId === 1
          ? 38000
          : 18000
        : 48000;
    if (activeClockMs >= coreStartMs) {
      this.reactorHazardTimerMs -= delta;
      if (this.reactorHazardState === 'idle' && this.reactorHazardTimerMs <= 0) {
        this.reactorHazardState = 'charging';
        this.reactorHazardTimerMs = isContainmentOrVault ? 1850 : 2100;
        this.reactorHazardDamaged = false;
        soundEngine.playHazardWarning('reactor');
      } else if (this.reactorHazardState === 'charging' && this.reactorHazardTimerMs <= 0) {
        this.reactorHazardState = 'discharging';
        this.reactorHazardTimerMs = 420;
        soundEngine.playHazardDischarge('reactor');
        this.spawnRingPulse(cx, cy, hazardPulseColor, 45, reactorRadius, 360);
        this.spawnRingPulse(cx, cy, PALETTE.violetMain, 25, reactorRadius * 0.78, 300);
        this.applyControlledShake(140, 0.0045);

        if (!this.reactorHazardDamaged) {
          this.reactorHazardDamaged = true;
          const pDist = Phaser.Math.Distance.Between(this.player.x, this.player.y, cx, cy);
          if (pDist <= reactorRadius) {
            this.applyDirectDamage(9, cx, cy, 420);
          }
          this.applyHazardDamageToEnemies(cx, cy, reactorRadius, 38 + wave * 7, 360);
        }
      } else if (this.reactorHazardState === 'discharging' && this.reactorHazardTimerMs <= 0) {
        this.reactorHazardState = 'idle';
        this.reactorHazardTimerMs = isContainmentOrVault
          ? Math.max(11500, 17000 - wave * 800)
          : Math.max(14500, 22000 - wave * 1100);
      }
    }

    // 2. Electrical / Cryo Floor Discharge Pylons
    const pylonStartMs =
      this.gameMode === 'campaign'
        ? this.currentStageId >= 2
          ? 10000
          : 22000
        : 38000;
    if (activeClockMs >= pylonStartMs && this.floorPylons.length > 0) {
      this.pylonCycleTimerMs -= delta;
      if (this.pylonCycleTimerMs <= 0) {
        const idlePylons = this.floorPylons.filter((p) => p.state === 'idle');
        if (idlePylons.length > 0) {
          idlePylons.sort(
            (a, b) =>
              Phaser.Math.Distance.Between(a.x, a.y, this.player.x, this.player.y) -
              Phaser.Math.Distance.Between(b.x, b.y, this.player.x, this.player.y),
          );
          const countToArm = wave >= 3 ? Math.min(2, idlePylons.length) : 1;
          for (let i = 0; i < countToArm; i += 1) {
            const p = idlePylons[i];
            p.state = 'charging';
            p.timerMs = p.durationMs;
            p.damagedThisPulse = false;
            p.sprite.setTint(hazardPulseColor);
          }
          soundEngine.playHazardWarning('electric');
        }
        this.pylonCycleTimerMs = isContainmentOrVault
          ? Math.max(5800, 9200 - wave * 420)
          : Math.max(7200, 11500 - wave * 550);
      }

      for (const pylon of this.floorPylons) {
        if (pylon.state === 'idle') continue;
        pylon.timerMs -= delta;
        if (pylon.state === 'charging' && pylon.timerMs <= 0) {
          pylon.state = 'discharging';
          pylon.timerMs = 450;
          pylon.sprite.setTint(hazardPulseColor);
          soundEngine.playHazardDischarge('electric');
          this.spawnRingPulse(pylon.x, pylon.y, hazardPulseColor, 16, pylon.radius, 280);
          if (!pylon.damagedThisPulse) {
            pylon.damagedThisPulse = true;
            const pDist = Phaser.Math.Distance.Between(this.player.x, this.player.y, pylon.x, pylon.y);
            if (pDist <= pylon.radius) {
              this.applyDirectDamage(8, pylon.x, pylon.y, 320);
            }
            this.applyHazardDamageToEnemies(pylon.x, pylon.y, pylon.radius, 34 + wave * 6, 260);
          }
        } else if (pylon.state === 'discharging' && pylon.timerMs <= 0) {
          pylon.state = 'idle';
          pylon.timerMs = 0;
          pylon.sprite.clearTint();
        }
      }
    }
  }

  private applyHazardDamageToEnemies(
    x: number,
    y: number,
    radius: number,
    damage: number,
    knockbackSpeed: number,
  ): void {
    const enemyList = this.enemies.getChildren() as EnemyEntity[];
    for (let i = enemyList.length - 1; i >= 0; i -= 1) {
      const enemy = enemyList[i];
      if (!enemy.active) continue;
      const dist = Phaser.Math.Distance.Between(x, y, enemy.x, enemy.y);
      if (dist > radius) continue;

      enemy.hp -= damage;
      enemy.hitFlashUntil = this.simTimeMs + 95;
      enemy.setTintFill(PALETTE.cyanCore);
      const pushAngle = Phaser.Math.Angle.Between(x, y, enemy.x, enemy.y);
      enemy.knockbackVx = Math.cos(pushAngle) * knockbackSpeed;
      enemy.knockbackVy = Math.sin(pushAngle) * knockbackSpeed;

      const lethal = enemy.hp <= 0;
      if (this.visualSettings.showDamageNumbers) {
        this.spawnDamageText(enemy.x, enemy.y - 14, damage, lethal);
      }
      if (lethal) {
        this.destroyEnemy(enemy);
      }
    }
  }

  private updateAutoTargetingAndShooting(delta: number): void {
    this.fireCooldownMs = Math.max(0, this.fireCooldownMs - delta);

    if (this.visualSettings.combatMode === 'manual') {
      this.lockedTarget = null;
      this.targetReticle.setVisible(false);

      const pointer = this.input.activePointer;
      if (typeof this.touchAimAngle === 'number' && this.touchFireActive) {
        this.manualAimAngle = this.touchAimAngle;
        this.manualAimReticle.setVisible(false);
      } else if (this.pointerAimActive && pointer && !pointer.wasTouch) {
        const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
        this.manualAimAngle = Phaser.Math.Angle.Between(
          this.player.x,
          this.player.y,
          worldPoint.x,
          worldPoint.y,
        );
        this.manualAimReticle.setVisible(true);
        this.manualAimReticle.setPosition(worldPoint.x, worldPoint.y);
        const cooldownScale = this.fireCooldownMs > 0 ? 1.15 : 0.96;
        this.manualAimReticle.setScale(cooldownScale);
        this.manualAimReticle.setAlpha(this.fireCooldownMs > 0 ? 0.72 : 0.95);
      } else {
        this.manualAimReticle.setVisible(false);
      }

      this.playerTurret.rotation = Phaser.Math.Angle.RotateTo(
        this.playerTurret.rotation,
        this.manualAimAngle,
        0.45,
      );

      const mouseFiring = Boolean(pointer && !pointer.wasTouch && pointer.isDown && pointer.leftButtonDown());
      const keyFiring = Boolean(this.spaceKey?.isDown);
      const wantsFire = mouseFiring || keyFiring || this.touchFireActive;

      if (wantsFire && this.fireCooldownMs <= 0) {
        this.fireVolley(this.manualAimAngle);
        this.fireCooldownMs = this.stats.fireRateMs;
      }
      return;
    }

    // Auto-Fire mode: lock onto nearest valid enemy in range
    this.manualAimReticle.setVisible(false);
    const nearest = this.findNearestEnemy(this.stats.targetRange);
    this.lockedTarget = nearest;

    if (nearest) {
      const targetAngle = Phaser.Math.Angle.Between(
        this.player.x,
        this.player.y,
        nearest.x,
        nearest.y,
      );
      this.manualAimAngle = targetAngle;
      this.playerTurret.rotation = Phaser.Math.Angle.RotateTo(
        this.playerTurret.rotation,
        targetAngle,
        0.26,
      );

      if (this.visualSettings.showTargetReticle) {
        this.targetReticle.setVisible(true);
        this.targetReticle.setPosition(nearest.x, nearest.y);
        this.targetReticle.rotation += (delta / 1000) * 1.8;
        const pulse = 1 + Math.sin(this.simTimeMs * 0.012) * 0.06;
        const reticleScale = (nearest.enemyKind === 'brute' || nearest.isElite ? 1.32 : 0.92) * pulse;
        this.targetReticle.setScale(reticleScale);
      } else {
        this.targetReticle.setVisible(false);
      }

      if (this.fireCooldownMs <= 0) {
        this.fireVolley(targetAngle);
        this.fireCooldownMs = this.stats.fireRateMs;
      }
    } else {
      this.targetReticle.setVisible(false);
    }
  }

  private findNearestEnemy(maxRange: number): EnemyEntity | null {
    const enemyList = this.enemies.getChildren() as EnemyEntity[];
    let best: EnemyEntity | null = null;
    let bestDistSq = maxRange * maxRange;
    const px = this.player.x;
    const py = this.player.y;

    for (let i = 0; i < enemyList.length; i += 1) {
      const enemy = enemyList[i];
      if (!enemy.active) continue;
      const dx = enemy.x - px;
      const dy = enemy.y - py;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = enemy;
      }
    }
    return best;
  }

  private fireVolley(baseAngle: number): void {
    this.hasFired = true;
    const count = this.stats.projectileCount;
    const spreadStep = 0.115;
    const startOffset = -((count - 1) * spreadStep) / 2;

    for (let i = 0; i < count; i += 1) {
      const angle = baseAngle + startOffset + i * spreadStep;
      const spawnDist = 20;
      const sx = this.player.x + Math.cos(angle) * spawnDist;
      const sy = this.player.y + Math.sin(angle) * spawnDist;

      const bolt = this.projectiles.create(sx, sy, 'projectile-bolt') as ProjectileEntity;
      bolt.setDepth(16);
      bolt.setRotation(angle);

      const body = bolt.body as Phaser.Physics.Arcade.Body;
      body.setCircle(7, bolt.width / 2 - 7, bolt.height / 2 - 7);
      bolt.setVelocity(
        Math.cos(angle) * this.stats.projectileSpeed,
        Math.sin(angle) * this.stats.projectileSpeed,
      );

      bolt.damage = this.stats.damage;
      bolt.pierceLeft = this.stats.pierce;
      bolt.bornAt = this.simTimeMs;
      bolt.lifeMs = Math.max(900, Math.round((this.stats.targetRange / this.stats.projectileSpeed) * 1950));
      bolt.lastTrailAt = this.simTimeMs;
      bolt.hitEnemies = new Set();
    }

    // Muzzle flash & twin-barrel recoil kick
    const muzzleX = this.player.x + Math.cos(baseAngle) * 28;
    const muzzleY = this.player.y + Math.sin(baseAngle) * 28;
    this.glowEmitter.setParticleTint(PALETTE.amberCore);
    this.glowEmitter.emitParticleAt(muzzleX, muzzleY, 1);
    if (!this.visualSettings.reducedMotion) {
      const flash = this.add
        .sprite(muzzleX, muzzleY, 'muzzle-flash')
        .setDepth(23)
        .setRotation(baseAngle);
      flash.play('anim-muzzle-flash');
      flash.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
        flash.destroy();
      });
    }
    this.turretRecoilOffset = 6;

    soundEngine.playShoot();
  }

  private updateProjectiles(): void {
    const bolts = this.projectiles.getChildren() as ProjectileEntity[];
    const pad = ARENA.borderPadding;

    for (let i = bolts.length - 1; i >= 0; i -= 1) {
      const bolt = bolts[i];
      if (!bolt.active) continue;

      if (!this.visualSettings.reducedMotion && this.simTimeMs - bolt.lastTrailAt >= 32) {
        bolt.lastTrailAt = this.simTimeMs;
        this.trailEmitter.setParticleTint(PALETTE.cyanMain);
        this.trailEmitter.emitParticleAt(bolt.x, bolt.y, 1);
      }

      const expired = this.simTimeMs - bolt.bornAt >= bolt.lifeMs;
      const outOfBounds =
        bolt.x < pad ||
        bolt.x > ARENA.width - pad ||
        bolt.y < pad ||
        bolt.y > ARENA.height - pad;

      if (expired || outOfBounds) {
        bolt.destroy();
      }
    }
  }

  private handleProjectileHitEnemy(bolt: ProjectileEntity, enemy: EnemyEntity): void {
    if (!bolt.active || !enemy.active) return;
    if (bolt.hitEnemies.has(enemy)) return;

    bolt.hitEnemies.add(enemy);
    enemy.hp -= bolt.damage;

    // Crisp warm-ivory hit flash & mechanical scale punch
    enemy.setTintFill(0xede8dc);
    enemy.hitFlashUntil = this.simTimeMs + 60;
    enemy.hitScaleBoost = enemy.enemyKind === 'brute' ? 0.08 : 0.14;

    // Knockback along projectile trajectory
    const body = bolt.body as Phaser.Physics.Arcade.Body;
    const speed = Math.hypot(body.velocity.x, body.velocity.y) || 1;
    const kbForce = enemy.enemyKind === 'brute' ? 85 : 165;
    enemy.knockbackVx = (body.velocity.x / speed) * kbForce;
    enemy.knockbackVy = (body.velocity.y / speed) * kbForce;

    // Restrained metallic sparks, muzzle impact flash & crisp damage popup
    const sparkCount = this.visualSettings.reducedMotion ? 2 : 4;
    this.sparkEmitter.setParticleTint(PALETTE.amberCore);
    this.sparkEmitter.explode(sparkCount, bolt.x, bolt.y);
    this.glowEmitter.setParticleTint(PALETTE.cyanMain);
    this.glowEmitter.emitParticleAt(bolt.x, bolt.y, 1);

    const lethal = enemy.hp <= 0;
    if (this.visualSettings.showDamageNumbers) {
      this.spawnDamageText(enemy.x, enemy.y - 16, bolt.damage, lethal);
    }

    if (lethal) {
      this.destroyEnemy(enemy);
    } else {
      soundEngine.playEnemyHit();
    }

    if (bolt.pierceLeft > 0) {
      bolt.pierceLeft -= 1;
    } else {
      bolt.destroy();
    }
  }

  private destroyEnemy(enemy: EnemyEntity): void {
    const ex = enemy.x;
    const ey = enemy.y;
    const isBoss = enemy.isBoss;
    const isHeavy = isBoss || enemy.enemyKind === 'brute' || enemy.isElite;
    const isElite = enemy.isElite;
    const isStageTarget = enemy.isStageTarget;

    this.kills += 1;
    if (isElite) {
      this.elitesDefeated += 1;
    }
    if (isBoss) {
      this.bossDefeats += 1;
      if (this.activeBoss === enemy) {
        this.activeBoss = null;
      }
    }

    if (isBoss) {
      recordBestiaryDefeat('warden');
    } else {
      recordBestiaryDefeat(enemy.enemyKind);
      if (isElite) {
        recordBestiaryDefeat('elite');
      }
    }

    this.processAchievementResult(
      recordLiveAchievementProgress({
        killsDelta: 1,
        elitesDelta: isElite || isBoss ? 1 : 0,
      }),
    );

    // Distinctive mechanical destruction: dark scorch smoke + metallic amber sparks + multi-frame explosion
    const smokeCount = this.visualSettings.reducedMotion ? 2 : isBoss ? 18 : isElite ? 12 : isHeavy ? 8 : 4;
    const shardCount = this.visualSettings.reducedMotion ? 4 : isBoss ? 34 : isElite ? 22 : isHeavy ? 16 : 9;

    if (!this.visualSettings.reducedMotion) {
      const burst = this.add
        .sprite(ex, ey, 'explosion-burst')
        .setDepth(22)
        .setScale(isBoss ? 1.85 : isElite ? 1.25 : isHeavy ? 1.05 : 0.72);
      burst.play('anim-explosion-burst');
      burst.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
        burst.destroy();
      });
    }

    this.smokeEmitter.setParticleTint(0x282f3a);
    this.smokeEmitter.explode(smokeCount, ex, ey);
    this.sparkEmitter.setParticleTint(
      isBoss ? PALETTE.amberCore : isElite ? PALETTE.violetCore : isHeavy ? PALETTE.amberCore : PALETTE.redBright,
    );
    this.sparkEmitter.explode(shardCount, ex, ey);
    this.glowEmitter.setParticleTint(isElite ? PALETTE.amberMain : isHeavy ? PALETTE.amberMain : PALETTE.redMain);
    this.glowEmitter.explode(isBoss ? 10 : isElite ? 6 : isHeavy ? 4 : 2, ex, ey);

    if (isBoss) {
      this.spawnRingPulse(ex, ey, PALETTE.redMain, 28, 195, 440);
      this.spawnRingPulse(ex, ey, PALETTE.amberCore, 20, 145, 360);
      this.spawnRingPulse(ex, ey, PALETTE.violetMain, 14, 105, 300);
      this.applyControlledShake(260, 0.009);
      this.emitAnnouncement(
        'WARDEN NEUTRALIZED // +1500 PTS',
        'Containment threat destroyed · High-yield reactor core dropped',
        'amber',
      );
      soundEngine.playBossDefeat();
      for (let orbIdx = 0; orbIdx < 5; orbIdx += 1) {
        const angle = (orbIdx / 5) * Math.PI * 2;
        this.spawnXpOrb(
          ex + Math.cos(angle) * 28,
          ey + Math.sin(angle) * 28,
          Math.round(enemy.xpValue / 5),
          true,
        );
      }
      this.syncDynamicAudioState();
    } else if (isElite) {
      this.spawnRingPulse(ex, ey, PALETTE.amberMain, 20, 118, 320);
      this.spawnRingPulse(ex, ey, PALETTE.violetMain, 14, 86, 260);
      this.applyControlledShake(140, 0.0055);
      this.emitAnnouncement('ELITE NEUTRALIZED', '+150 Tactical Bonus · Radiant Shard Dropped', 'violet');
      this.spawnXpOrb(ex, ey, enemy.xpValue, enemy.largeOrb);
      soundEngine.playEnemyDestroy(isHeavy);
    } else if (isHeavy) {
      this.spawnRingPulse(ex, ey, PALETTE.amberMain, 18, 90, 260);
      this.applyControlledShake(105, 0.004);
      this.spawnXpOrb(ex, ey, enemy.xpValue, enemy.largeOrb);
      soundEngine.playEnemyDestroy(isHeavy);
    } else {
      this.spawnRingPulse(ex, ey, PALETTE.redMain, 10, 40, 175);
      this.spawnXpOrb(ex, ey, enemy.xpValue, enemy.largeOrb);
      soundEngine.playEnemyDestroy(isHeavy);
    }

    if (this.lockedTarget === enemy) {
      this.lockedTarget = null;
      this.targetReticle.setVisible(false);
    }

    enemy.destroy();

    if (this.gameMode === 'campaign' && isStageTarget && this.runState === 'PLAYING') {
      this.stageObjectiveDefeated += 1;
      if (this.stageObjectiveDefeated >= this.stageObjectiveTargetCount) {
        this.handleStageCleared();
      }
    }
  }

  private spawnXpOrb(x: number, y: number, xpValue: number, isLarge: boolean): void {
    const jitterX = (Math.random() - 0.5) * 14;
    const jitterY = (Math.random() - 0.5) * 14;
    const orb = this.xpOrbs.create(
      x + jitterX,
      y + jitterY,
      isLarge ? 'xp-orb-large' : 'xp-orb-small',
    ) as XpOrbEntity;

    orb.setDepth(10);
    orb.xpValue = xpValue;
    orb.isLarge = isLarge;
    orb.magnetized = false;
    orb.magnetSpeed = 230;
    orb.spawnTime = this.simTimeMs;
    orb.lastTrailAt = this.simTimeMs;

    // Pop-in scale tween
    orb.setScale(0.2);
    this.tweens.add({
      targets: orb,
      scale: 1,
      duration: 180,
      ease: 'Back.easeOut',
    });
  }

  private updateXpOrbs(delta: number): void {
    const dt = delta / 1000;
    const orbs = this.xpOrbs.getChildren() as XpOrbEntity[];
    const px = this.player.x;
    const py = this.player.y;
    const magnetRadiusSq = this.stats.magnetRadius * this.stats.magnetRadius;

    for (let i = orbs.length - 1; i >= 0; i -= 1) {
      const orb = orbs[i];
      if (!orb.active) continue;

      const dx = px - orb.x;
      const dy = py - orb.y;
      const distSq = dx * dx + dy * dy;

      if (!orb.magnetized && distSq <= magnetRadiusSq) {
        orb.magnetized = true;
      }

      if (orb.magnetized) {
        const dist = Math.sqrt(distSq) || 1;
        orb.magnetSpeed = Math.min(720, orb.magnetSpeed + 920 * dt);
        orb.x += (dx / dist) * orb.magnetSpeed * dt;
        orb.y += (dy / dist) * orb.magnetSpeed * dt;
        orb.rotation += dt * 7.5;

        if (this.simTimeMs - orb.lastTrailAt >= 36) {
          orb.lastTrailAt = this.simTimeMs;
          this.trailEmitter.setParticleTint(PALETTE.violetMain);
          this.trailEmitter.emitParticleAt(orb.x, orb.y, 1);
        }

        if (dist <= 22) {
          this.collectXpOrb(orb);
          if (this.runState !== 'PLAYING') {
            return;
          }
        }
      } else {
        // Gentle idle crystal shimmer
        const age = (this.simTimeMs - orb.spawnTime) * 0.005;
        orb.rotation = Math.sin(age) * 0.35;
      }
    }
  }

  private collectXpOrb(orb: XpOrbEntity): void {
    const value = orb.xpValue;
    const isLarge = orb.isLarge;

    this.glowEmitter.setParticleTint(PALETTE.violetMain);
    this.glowEmitter.explode(isLarge ? 8 : 4, this.player.x, this.player.y);
    this.sparkEmitter.setParticleTint(PALETTE.violetCore);
    this.sparkEmitter.explode(isLarge ? 7 : 3, this.player.x, this.player.y);
    if (isLarge) {
      this.spawnRingPulse(this.player.x, this.player.y, PALETTE.violetMain, 16, 56, 220);
    }
    orb.destroy();

    soundEngine.playXpPickup(isLarge);
    this.hasCollectedXp = true;
    this.xp += value;

    if (this.xp >= this.xpToNext) {
      this.triggerLevelUp();
    }
  }

  private applyDirectDamage(
    rawDamage: number,
    sourceX: number,
    sourceY: number,
    knockbackPx = 0,
  ): void {
    if (this.runState !== 'PLAYING') return;
    if (this.operatorId === 'vanguard' && this.abilityActiveMs > 0) {
      this.glowEmitter.setParticleTint(PALETTE.cyanCore);
      this.glowEmitter.emitParticleAt(this.player.x, this.player.y, 2);
      return;
    }
    if (this.simTimeMs < this.invulnerableUntilMs) return;

    this.invulnerableUntilMs = this.simTimeMs + PLAYER_PHYSICS.invulnerabilityMs;
    const op = OPERATOR_BY_ID[this.operatorId];
    const mitigatedDamage = Math.max(1, Math.round(rawDamage * (1 - op.armorReduction)));
    this.stats.hp = Math.max(0, this.stats.hp - mitigatedDamage);

    if (knockbackPx > 0) {
      const pushAngle = Phaser.Math.Angle.Between(sourceX, sourceY, this.player.x, this.player.y);
      this.player.setVelocity(
        Math.cos(pushAngle) * Math.min(340, knockbackPx),
        Math.sin(pushAngle) * Math.min(340, knockbackPx),
      );
    }

    soundEngine.playPlayerDamage();
    this.applyControlledShake(160, 0.0065);
    this.spawnRingPulse(this.player.x, this.player.y, PALETTE.redMain, 18, 68, 220);

    this.damageFlashOverlay.setAlpha(0.26);
    this.tweens.add({
      targets: this.damageFlashOverlay,
      alpha: 0,
      duration: 240,
      ease: 'Quad.easeOut',
    });

    this.syncDynamicAudioState();
    this.emitHudSnapshot(true);

    if (this.stats.hp <= 0) {
      this.triggerGameOver();
    }
  }

  private handlePlayerHitEnemy(enemy: EnemyEntity): void {
    if (this.runState !== 'PLAYING' || !enemy.active) return;

    // Vanguard active Energy Shield absorbs contact hits and repels attackers
    if (this.operatorId === 'vanguard' && this.abilityActiveMs > 0) {
      const pushAngle = Phaser.Math.Angle.Between(this.player.x, this.player.y, enemy.x, enemy.y);
      enemy.knockbackVx = Math.cos(pushAngle) * 340;
      enemy.knockbackVy = Math.sin(pushAngle) * 340;
      this.glowEmitter.setParticleTint(PALETTE.cyanCore);
      this.glowEmitter.emitParticleAt(enemy.x, enemy.y, 1);
      return;
    }

    if (this.simTimeMs < this.invulnerableUntilMs) return;

    // Push offending enemy back and apply localized perimeter impact repulsion to prevent cluster chain-hits
    const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, enemy.x, enemy.y);
    enemy.knockbackVx = Math.cos(angle) * PLAYER_PHYSICS.knockbackSpeed;
    enemy.knockbackVy = Math.sin(angle) * PLAYER_PHYSICS.knockbackSpeed;

    const enemyList = this.enemies.getChildren() as EnemyEntity[];
    for (let i = 0; i < enemyList.length; i += 1) {
      const other = enemyList[i];
      if (!other.active || other === enemy || other.isBoss) continue;
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, other.x, other.y);
      if (dist <= 95) {
        const pushAngle = Phaser.Math.Angle.Between(this.player.x, this.player.y, other.x, other.y);
        other.knockbackVx = Math.cos(pushAngle) * 240;
        other.knockbackVy = Math.sin(pushAngle) * 240;
      }
    }

    this.applyDirectDamage(enemy.contactDamage, enemy.x, enemy.y);
  }

  private drawPlayerWorldHud(): void {
    this.worldHudGraphics.clear();
    if (!this.player.visible) return;

    const px = this.player.x;
    const py = this.player.y;

    // Subtle magnet field hint ring (quiet violet hairline)
    this.worldHudGraphics.lineStyle(1, PALETTE.violetMain, 0.11);
    this.worldHudGraphics.strokeCircle(px, py, this.stats.magnetRadius);

    // Vanguard active Energy Shield reactive barrier visual
    if (this.operatorId === 'vanguard' && this.abilityActiveMs > 0) {
      const pulseR = 32 + Math.sin(this.simTimeMs * 0.015) * 2;
      this.worldHudGraphics.lineStyle(2.4, PALETTE.cyanMain, 0.85);
      this.worldHudGraphics.strokeCircle(px, py, pulseR);
      this.worldHudGraphics.lineStyle(1.2, PALETTE.ivoryCore, 0.55);
      this.worldHudGraphics.strokeCircle(px, py, pulseR + 4);
    }

    // Invulnerability reactive armor shimmer ring
    if (this.simTimeMs < this.invulnerableUntilMs) {
      this.worldHudGraphics.lineStyle(2, PALETTE.amberCore, 0.6);
      this.worldHudGraphics.strokeCircle(px, py, 28);
    }

    // World-space mini health bar beneath player when damaged
    if (this.stats.hp < this.stats.maxHp) {
      const barW = 44;
      const barH = 4;
      const bx = px - barW / 2;
      const by = py + 31;
      const ratio = Phaser.Math.Clamp(this.stats.hp / this.stats.maxHp, 0, 1);

      this.worldHudGraphics.fillStyle(0x0b0d10, 0.9);
      this.worldHudGraphics.fillRect(bx - 1, by - 1, barW + 2, barH + 2);

      const barColor = ratio <= 0.3 ? PALETTE.redMain : PALETTE.cyanMain;
      this.worldHudGraphics.fillStyle(barColor, 0.95);
      this.worldHudGraphics.fillRect(bx, by, Math.round(barW * ratio), barH);
    }

    const cx = ARENA.width / 2;
    const cy = ARENA.height / 2;

    // Environmental Hazard 1: Central Reactor Core Overcharge Warning
    if (this.reactorHazardState === 'charging') {
      const progress = Phaser.Math.Clamp(1 - this.reactorHazardTimerMs / 2000, 0, 1);
      const r = 260;
      this.worldHudGraphics.fillStyle(PALETTE.amberMain, 0.05 + progress * 0.11);
      this.worldHudGraphics.fillCircle(cx, cy, r);
      this.worldHudGraphics.lineStyle(2, PALETTE.amberCore, 0.72);
      this.worldHudGraphics.strokeCircle(cx, cy, r);
      this.worldHudGraphics.lineStyle(2.2, PALETTE.violetMain, 0.85);
      this.worldHudGraphics.strokeCircle(cx, cy, r * progress);
    } else if (this.reactorHazardState === 'discharging') {
      this.worldHudGraphics.fillStyle(PALETTE.amberCore, 0.14);
      this.worldHudGraphics.fillCircle(cx, cy, 260);
    }

    // Environmental Hazard 2: Electrical Floor Discharge Pylons
    for (const pylon of this.floorPylons) {
      if (pylon.state === 'charging') {
        const progress = Phaser.Math.Clamp(1 - pylon.timerMs / pylon.durationMs, 0, 1);
        this.worldHudGraphics.fillStyle(PALETTE.amberMain, 0.06 + progress * 0.14);
        this.worldHudGraphics.fillCircle(pylon.x, pylon.y, pylon.radius);
        this.worldHudGraphics.lineStyle(1.8, PALETTE.amberCore, 0.78);
        this.worldHudGraphics.strokeCircle(pylon.x, pylon.y, pylon.radius);
        this.worldHudGraphics.lineStyle(2, PALETTE.cyanCore, 0.85);
        this.worldHudGraphics.strokeCircle(pylon.x, pylon.y, pylon.radius * progress);
      } else if (pylon.state === 'discharging') {
        this.worldHudGraphics.fillStyle(PALETTE.cyanCore, 0.18);
        this.worldHudGraphics.fillCircle(pylon.x, pylon.y, pylon.radius);
        this.worldHudGraphics.lineStyle(2.4, PALETTE.ivoryCore, 0.9);
        this.worldHudGraphics.strokeCircle(pylon.x, pylon.y, pylon.radius);
      }
    }

    const enemyList = this.enemies.getChildren() as EnemyEntity[];
    for (let i = 0; i < enemyList.length; i += 1) {
      const enemy = enemyList[i];
      if (!enemy.active) continue;

      const isBrute = enemy.enemyKind === 'brute' && !enemy.isBoss;

      // Enemy & Boss Readable Attack Telegraphs
      if (enemy.attackState === 'windup') {
        if (enemy.isBoss) {
          if (enemy.bossAttackType === 'slam') {
            const total = 1050;
            const progress = Phaser.Math.Clamp(1 - enemy.attackTimerMs / total, 0, 1);
            const r = enemy.telegraphRadius || 185;
            this.worldHudGraphics.fillStyle(PALETTE.redMain, 0.07 + progress * 0.14);
            this.worldHudGraphics.fillCircle(enemy.x, enemy.y, r);
            this.worldHudGraphics.lineStyle(2, PALETTE.redMain, 0.85);
            this.worldHudGraphics.strokeCircle(enemy.x, enemy.y, r);
            this.worldHudGraphics.lineStyle(2.4, PALETTE.amberCore, 0.9);
            this.worldHudGraphics.strokeCircle(enemy.x, enemy.y, r * progress);
          } else {
            const count = enemy.bossPhase === 2 ? 9 : 7;
            const spreadRad = enemy.bossPhase === 2 ? Math.PI * 0.72 : Math.PI * 0.56;
            const total = enemy.bossPhase === 2 ? 780 : 920;
            const progress = Phaser.Math.Clamp(1 - enemy.attackTimerMs / total, 0, 1);
            this.worldHudGraphics.lineStyle(1.4 + progress, PALETTE.redBright, 0.35 + progress * 0.45);
            for (let b = 0; b < count; b += 1) {
              const ratio = b / (count - 1) - 0.5;
              const a = enemy.telegraphAngle + ratio * spreadRad;
              this.worldHudGraphics.lineBetween(
                enemy.x + Math.cos(a) * 38,
                enemy.y + Math.sin(a) * 38,
                enemy.x + Math.cos(a) * 290,
                enemy.y + Math.sin(a) * 290,
              );
            }
          }
        } else if (enemy.enemyKind === 'rusher') {
          const progress = Phaser.Math.Clamp(1 - enemy.attackTimerMs / 680, 0, 1);
          const a = enemy.telegraphAngle;
          this.worldHudGraphics.lineStyle(1.6 + progress, PALETTE.amberCore, 0.45 + progress * 0.45);
          this.worldHudGraphics.lineBetween(
            enemy.x + Math.cos(a) * 18,
            enemy.y + Math.sin(a) * 18,
            enemy.x + Math.cos(a) * 210,
            enemy.y + Math.sin(a) * 210,
          );
          this.worldHudGraphics.lineStyle(1.4, PALETTE.redBright, 0.8);
          this.worldHudGraphics.strokeCircle(enemy.x, enemy.y, 17 + (1 - progress) * 10);
        } else if (isBrute) {
          const progress = Phaser.Math.Clamp(1 - enemy.attackTimerMs / 920, 0, 1);
          const r = enemy.telegraphRadius || 115;
          this.worldHudGraphics.fillStyle(PALETTE.redMain, 0.06 + progress * 0.15);
          this.worldHudGraphics.fillCircle(enemy.x, enemy.y, r);
          this.worldHudGraphics.lineStyle(1.8, PALETTE.redMain, 0.8);
          this.worldHudGraphics.strokeCircle(enemy.x, enemy.y, r);
          this.worldHudGraphics.lineStyle(2, PALETTE.amberCore, 0.88);
          this.worldHudGraphics.strokeCircle(enemy.x, enemy.y, r * progress);
        }
      }

      // Boss orbital containment aura ring
      if (enemy.isBoss) {
        this.worldHudGraphics.lineStyle(2.2, enemy.bossPhase === 2 ? PALETTE.redBright : PALETTE.amberMain, 0.72);
        this.worldHudGraphics.strokeCircle(enemy.x, enemy.y, 50);
      }

      // Elite enemy distinct reactive amber-violet ring indicator
      if (enemy.isElite) {
        const eliteRadius = isBrute ? 32 : 24;
        this.worldHudGraphics.lineStyle(2, PALETTE.amberMain, 0.78);
        this.worldHudGraphics.strokeCircle(enemy.x, enemy.y, eliteRadius);
        this.worldHudGraphics.lineStyle(1.2, PALETTE.violetMain, 0.65);
        this.worldHudGraphics.strokeCircle(enemy.x, enemy.y, eliteRadius + 4);
      }

      // Accessibility: high-contrast silhouette ring & attack anticipation ring
      if (this.visualSettings.highContrastUnits) {
        const ringRadius = enemy.isBoss
          ? 52
          : (isBrute ? 27 : enemy.enemyKind === 'rusher' ? 17 : 19) * (enemy.isElite ? 1.2 : 1);
        this.worldHudGraphics.lineStyle(1.5, PALETTE.ivoryCore, 0.55);
        this.worldHudGraphics.strokeCircle(enemy.x, enemy.y, ringRadius);
      } else if (!this.visualSettings.reducedMotion && !enemy.isBoss) {
        const dx = px - enemy.x;
        const dy = py - enemy.y;
        const dSq = dx * dx + dy * dy;
        const warnDistSq = isBrute ? 115 * 115 : 92 * 92;
        if (dSq < warnDistSq) {
          const warnRadius = (isBrute ? 28 : 19) * (enemy.isElite ? 1.2 : 1);
          this.worldHudGraphics.lineStyle(1.3, PALETTE.amberMain, 0.42);
          this.worldHudGraphics.strokeCircle(enemy.x, enemy.y, warnRadius);
        }
      }

      // Clean world-space mini health bars above damaged enemies (boss uses dedicated HUD bar too)
      if (this.visualSettings.showEnemyHealthBars && !enemy.isBoss && enemy.hp < enemy.maxHp && enemy.hp > 0) {
        const barW = enemy.isElite ? 44 : isBrute ? 40 : 24;
        const barH = enemy.isElite || isBrute ? 3.5 : 2.5;
        const offsetY = (isBrute ? 31 : 22) * (enemy.isElite ? 1.22 : 1);
        const bx = enemy.x - barW / 2;
        const by = enemy.y - offsetY;
        const ratio = Phaser.Math.Clamp(enemy.hp / enemy.maxHp, 0, 1);

        this.worldHudGraphics.fillStyle(0x090b0f, 0.88);
        this.worldHudGraphics.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
        this.worldHudGraphics.fillStyle(
          enemy.isElite ? PALETTE.violetMain : isBrute ? PALETTE.amberMain : PALETTE.redMain,
          0.94,
        );
        this.worldHudGraphics.fillRect(bx, by, Math.max(2, Math.round(barW * ratio)), barH);
      }
    }
  }

  private spawnDamageText(x: number, y: number, amount: number, lethal = false): void {
    const jitter = (Math.random() - 0.5) * 14;
    const text = this.add
      .text(x + jitter, y, `${amount}`, {
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: lethal ? '14px' : '12px',
        fontStyle: lethal ? '700' : '600',
        color: lethal ? '#E5AA56' : '#EDE8DC',
      })
      .setOrigin(0.5)
      .setScale(lethal ? 1.2 : 1.05)
      .setDepth(30);

    this.tweens.add({
      targets: text,
      y: y - (lethal ? 28 : 22),
      scale: 0.92,
      alpha: 0,
      duration: lethal ? 440 : 360,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        text.destroy();
      },
    });
  }

  private spawnRingPulse(
    x: number,
    y: number,
    color: number,
    startRadius: number,
    endRadius: number,
    durationMs: number,
  ): void {
    const ring = this.add
      .circle(x, y, startRadius)
      .setStrokeStyle(2.5, color, 0.85)
      .setFillStyle(color, 0)
      .setDepth(18);

    const targetScale = endRadius / Math.max(1, startRadius);
    this.tweens.add({
      targets: ring,
      scale: targetScale,
      alpha: 0,
      duration: durationMs,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        ring.destroy();
      },
    });
  }

  private syncDynamicAudioState(): void {
    const enemyList = this.enemies.getChildren() as EnemyEntity[];
    let eliteActive = false;
    for (let i = 0; i < enemyList.length; i += 1) {
      const enemy = enemyList[i];
      if (enemy.active && enemy.isElite) {
        eliteActive = true;
        break;
      }
    }
    const bossPhase: 0 | 1 | 2 =
      this.activeBoss && this.activeBoss.active ? this.activeBoss.bossPhase : 0;

    soundEngine.updateEnvironmentState({
      wave: this.getCurrentWave(),
      hpRatio: this.stats.maxHp > 0 ? this.stats.hp / this.stats.maxHp : 1,
      eliteActive,
      bossPhase,
    });
  }

  private buildHudSnapshot(): HudSnapshot {
    const op = OPERATOR_BY_ID[this.operatorId];
    const fireCooldownRatio =
      this.stats.fireRateMs > 0
        ? Math.max(0, Math.min(1, this.fireCooldownMs / this.stats.fireRateMs))
        : 0;
    const activeBoss =
      this.activeBoss && this.activeBoss.active
        ? {
            name: 'Reactor Warden',
            title:
              this.activeBoss.bossPhase === 2
                ? 'Containment Construct // OVERCLOCKED'
                : 'Containment Siege Construct',
            hp: Math.max(0, Math.ceil(this.activeBoss.hp)),
            maxHp: this.activeBoss.maxHp,
            phase: this.activeBoss.bossPhase,
          }
        : null;
    let stageObjective: StageObjectiveHud | null = null;
    if (this.gameMode === 'campaign') {
      const stageDef = STAGE_BY_ID[this.currentStageId];
      const totalWaveMs = stageDef.waveDurationMs * 2;
      const baseTimeRatio = Math.min(1, this.stageElapsedMs / Math.max(1, totalWaveMs)) * 0.72;
      const targetRatio = this.stageObjectiveSpawned
        ? (this.stageObjectiveDefeated / Math.max(1, this.stageObjectiveTargetCount)) * 0.28
        : 0;
      const phaseLabel = this.stageObjectiveSpawned
        ? stageDef.stageEndBoss === 'warden'
          ? 'WARDEN BOSS'
          : `TARGET ${this.stageObjectiveDefeated}/${this.stageObjectiveTargetCount}`
        : `WAVE ${this.stageWavePhase}/2`;
      const objectiveDetail = this.stageObjectiveSpawned
        ? stageDef.stageEndBoss === 'warden'
          ? 'Eliminate Reactor Warden to clear Campaign'
          : `Destroy Stage Commander (${this.stageObjectiveDefeated}/${this.stageObjectiveTargetCount})`
        : `Endure Wave ${this.stageWavePhase} of 2`;

      stageObjective = {
        stageId: stageDef.id,
        stageCode: stageDef.code,
        stageName: stageDef.name,
        environment: stageDef.environment,
        objectiveTitle: stageDef.objectiveTitle,
        objectiveDetail,
        progressRatio: Math.min(1, baseTimeRatio + targetRatio),
        stageWaveIndex: this.stageWavePhase,
        phaseLabel,
      };
    }

    return {
      gameMode: this.gameMode,
      operatorId: this.operatorId,
      hp: Math.ceil(this.stats.hp),
      maxHp: this.stats.maxHp,
      xp: this.xp,
      xpToNext: this.xpToNext,
      level: this.level,
      elapsedSeconds: Math.floor(this.elapsedMs / 1000),
      kills: this.kills,
      elitesDefeated: this.elitesDefeated,
      wave: this.getCurrentWave(),
      combatMode: this.visualSettings.combatMode,
      fireCooldownRatio,
      abilityName: op.abilityName,
      abilityCooldownMs: Math.ceil(this.abilityCooldownMs),
      abilityMaxCooldownMs: op.abilityCooldownMs,
      abilityActiveMs: Math.ceil(this.abilityActiveMs),
      abilityMaxActiveMs: op.abilityDurationMs,
      hasMoved: this.hasMoved,
      hasFired: this.hasFired,
      hasCollectedXp: this.hasCollectedXp,
      upgrades: { ...this.acquiredUpgrades },
      boss: activeBoss,
      stageObjective,
    };
  }

  private emitHudSnapshot(force: boolean): void {
    if (!force && this.runState !== 'PLAYING') return;
    gameEvents.emit('game:hud', this.buildHudSnapshot());
  }
}
