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
import { applyUpgradeToStats, rollUpgradeChoices } from '../config/upgrades';
import { gameEvents } from '../events/gameEvents';
import {
  recordLiveAchievementProgress,
  recordRunCompletionAchievements,
} from '../storage/achievements';
import { updatePersonalBest } from '../storage/bestRecord';
import { loadPlayerProfile } from '../storage/profile';
import { loadVisualSettings } from '../storage/settings';
import { calculateRunScore } from '../utils/format';
import { evaluateRunRank } from '../utils/ranking';
import type {
  AchievementId,
  ChassisSkinId,
  EnemyArchetypeConfig,
  EnemyKind,
  GameScreen,
  HudAnnouncement,
  HudSnapshot,
  OperatorId,
  PlayerStats,
  ReactorEffectId,
  UpgradeId,
  VisualSettings,
} from '../types';

interface EnemyEntity extends Phaser.Physics.Arcade.Sprite {
  enemyKind: EnemyKind;
  isElite: boolean;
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
  private xpOrbs!: Phaser.Physics.Arcade.Group;
  private lockedTarget: EnemyEntity | null = null;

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

  private createArenaEnvironment(): void {
    const cx = ARENA.width / 2;
    const cy = ARENA.height / 2;

    this.arenaFloor = this.add
      .tileSprite(cx, cy, ARENA.width, ARENA.height, 'arena-grid-tile')
      .setDepth(0);

    // Sunken central mechanical reactor assembly
    this.reactorTurbine = this.add
      .image(cx, cy, 'arena-reactor-turbine')
      .setDepth(1)
      .setAlpha(0.75);

    this.reactorRing = this.add
      .image(cx, cy, 'arena-reactor-ring')
      .setDepth(2)
      .setAlpha(0.95);

    this.arenaBorderGraphics = this.add.graphics().setDepth(3);
    const pad = ARENA.borderPadding;
    const innerW = ARENA.width - pad * 2;
    const innerH = ARENA.height - pad * 2;

    // Dark recessed outer bulkhead outside playable perimeter
    this.arenaBorderGraphics.fillStyle(0x07080b, 0.92);
    this.arenaBorderGraphics.fillRect(0, 0, ARENA.width, pad);
    this.arenaBorderGraphics.fillRect(0, ARENA.height - pad, ARENA.width, pad);
    this.arenaBorderGraphics.fillRect(0, pad, pad, innerH);
    this.arenaBorderGraphics.fillRect(ARENA.width - pad, pad, pad, innerH);

    // Steel perimeter safety rail & subtle warm-amber warning border
    this.arenaBorderGraphics.lineStyle(5, PALETTE.steelMid, 0.75);
    this.arenaBorderGraphics.strokeRect(pad, pad, innerW, innerH);

    this.arenaBorderGraphics.lineStyle(1.5, PALETTE.amberMain, 0.45);
    this.arenaBorderGraphics.strokeRect(pad + 2, pad + 2, innerW - 4, innerH - 4);

    // Concentric subtle facility sector rings
    this.arenaBorderGraphics.lineStyle(1, PALETTE.ivoryMuted, 0.045);
    this.arenaBorderGraphics.strokeCircle(cx, cy, 460);
    this.arenaBorderGraphics.strokeCircle(cx, cy, 780);

    // Tactical corner brackets & warning beacons along perimeter
    const bracketLen = 54;
    const inset = pad + 14;
    this.arenaBorderGraphics.lineStyle(2, PALETTE.amberMain, 0.55);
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

    this.xpOrbs = this.physics.add.group({
      runChildUpdate: false,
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
  }

  private bindExternalEvents(): void {
    this.eventUnsubscribers.push(
      gameEvents.on('cmd:start', () => {
        soundEngine.unlock();
        soundEngine.playUiClick();
        this.startNewRun();
      }),
      gameEvents.on('cmd:restart', () => {
        soundEngine.unlock();
        soundEngine.playUiClick();
        this.startNewRun();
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
    this.xpOrbs.clear(true, true);
    this.worldHudGraphics.clear();
    this.lockedTarget = null;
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

  private startNewRun(): void {
    this.physics.world.resume();
    this.tweens.resumeAll();
    this.clearActiveEntities();
    this.resetKeyStates();
    this.setAmbientVisible(false);

    const profile = loadPlayerProfile();
    this.callsign = profile.callsign;
    this.operatorId = profile.selectedOperator;
    this.chassisSkin = profile.chassisSkin;
    this.reactorEffect = profile.reactorEffect;
    const op = OPERATOR_BY_ID[this.operatorId];

    // Reset stats and run progression from selected operator
    this.stats = { ...op.stats };
    this.acquiredUpgrades = {};
    this.xp = 0;
    this.level = 1;
    this.xpToNext = getXpRequiredForLevel(1);
    this.kills = 0;
    this.elitesDefeated = 0;
    this.lastAnnouncedWave = 1;
    this.elapsedMs = 0;
    this.simTimeMs = 0;
    this.spawnTimerMs = 550; // Quick, approachable initial engagement
    this.eliteSpawnTimerMs = 42000;
    this.fireCooldownMs = 0;
    this.abilityCooldownMs = 0;
    this.abilityActiveMs = 0;
    this.dashHitEnemies.clear();
    this.droneOrbitAngle = 0;
    this.droneFireCooldownMs = 0;
    this.runUnlockedAchievements.clear();
    this.invulnerableUntilMs = 0;
    this.hudEmitAccumulatorMs = 0;
    this.turretRecoilOffset = 0;
    this.manualAimAngle = 0;
    this.hasMoved = false;
    this.hasFired = false;
    this.hasCollectedXp = false;

    soundEngine.setMusicEnabled(this.visualSettings.musicEnabled);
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

    // Spawn a small welcoming vanguard outside camera edges so action begins promptly
    for (let i = 0; i < 3; i += 1) {
      this.spawnEnemy('stalker', false);
    }

    this.runState = 'PLAYING';
    this.processAchievementResult(recordLiveAchievementProgress({ runStarted: true }));
    this.emitAnnouncement(
      `WAVE 01 // ${op.name.toUpperCase()} DEPLOYED`,
      `${op.abilityName} ready [Shift / E / RMB]`,
      'teal',
    );
    this.emitHudSnapshot(true);
  }

  private getReactorAccentColor(): number {
    const effect = getReactorEffectById(this.reactorEffect);
    return effect.tintNum ?? OPERATOR_BY_ID[this.operatorId].accentNum;
  }

  private applyOperatorVisuals(): void {
    const op = OPERATOR_BY_ID[this.operatorId];
    this.player.setTexture(op.chassisTexture);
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

    const choices = rollUpgradeChoices(this.acquiredUpgrades, 3);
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

    const elapsedSeconds = Math.floor(this.elapsedMs / 1000);
    const wave = this.getCurrentWave();
    const score = calculateRunScore(elapsedSeconds, this.kills, this.level) + this.elitesDefeated * 150;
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

    this.physics.world.pause();
    this.resetKeyStates();

    gameEvents.emit('game:over', {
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
    });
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
    this.simTimeMs += delta;

    this.updateEnvironmentAnimations(delta, this.simTimeMs);
    this.updateWaveProgression(delta);
    this.updateOperatorAbilityInput();
    this.updatePlayerMovement(delta);
    this.updateOperatorAbility(delta);
    this.updatePlayerRegenAndShield(delta);
    this.updateEnemySpawning(delta);
    this.updateEnemies(delta);
    this.updateAutoTargetingAndShooting(delta);
    this.updateProjectiles();
    this.updateXpOrbs(delta);
    this.drawPlayerWorldHud();

    this.hudEmitAccumulatorMs += delta;
    if (this.hudEmitAccumulatorMs >= 80) {
      this.hudEmitAccumulatorMs = 0;
      this.emitHudSnapshot(false);
    }
  }

  private updateEnvironmentAnimations(delta: number, clockMs: number): void {
    if (this.visualSettings.reducedMotion) return;
    const dt = delta / 1000;

    // Subtle slow rotation of central sunken reactor turbine
    this.reactorTurbine.rotation += dt * 0.22;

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
      this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + 10);
      soundEngine.playAbility('shield');
      this.spawnRingPulse(this.player.x, this.player.y, PALETTE.cyanMain, 18, 95, 320);
      this.glowEmitter.setParticleTint(PALETTE.cyanCore);
      this.glowEmitter.explode(8, this.player.x, this.player.y);
      this.emitAnnouncement('ENERGY SHIELD ACTIVE', 'Contact damage absorbed · +10 Hull', 'teal');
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
    return Math.floor(this.elapsedMs / 30000) + 1;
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
    const wave = this.getCurrentWave();
    if (wave > this.lastAnnouncedWave) {
      this.lastAnnouncedWave = wave;
      this.processAchievementResult(recordLiveAchievementProgress({ wave }));
      const isMilestone = wave >= 2;
      soundEngine.playWaveAlert(isMilestone);

      if (isMilestone) {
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

    // Periodic elite deployments in mid/late waves
    if (this.elapsedMs >= 45000) {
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
        this.eliteSpawnTimerMs = Math.max(22000, 38000 - wave * 2400);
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
    // Balanced dynamic difficulty curve with sensible upper cap
    const maxEnemies = Math.min(75, Math.round(14 + elapsedSec * 0.45 + (wave - 1) * 2.5));
    const activeCount = this.enemies.countActive(true);

    if (activeCount < maxEnemies) {
      const packSize = elapsedSec > 105 ? 3 : elapsedSec > 40 ? 2 : 1;
      const toSpawn = Math.min(packSize, maxEnemies - activeCount);
      for (let i = 0; i < toSpawn; i += 1) {
        this.spawnEnemy(this.pickEnemyKind(elapsedSec), false);
      }
    }

    // Spawn interval tightens smoothly from 1350ms down to 320ms
    const baseInterval = Math.max(320, 1350 - elapsedSec * 7.5 - (wave - 1) * 45);
    this.spawnTimerMs = baseInterval * (0.85 + Math.random() * 0.3);
  }

  private pickEnemyKind(elapsedSec: number): EnemyKind {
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

  private spawnEnemy(kind: EnemyKind, isElite = false): void {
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
    const hpScale = (1 + elapsedSec * 0.01 + (wave - 1) * 0.08) * (isElite ? 2.5 : 1);
    const speedScale = (1 + Math.min(0.42, elapsedSec * 0.0017 + (wave - 1) * 0.022)) * (isElite ? 1.12 : 1);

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
    enemy.maxHp = Math.round(cfg.baseHp * hpScale);
    enemy.hp = enemy.maxHp;
    enemy.moveSpeed = cfg.baseSpeed * speedScale;
    enemy.contactDamage = Math.round(cfg.contactDamage * (isElite ? 1.35 : 1));
    enemy.xpValue = Math.round(cfg.xpValue * (isElite ? 3 : 1));
    enemy.largeOrb = isElite || cfg.largeOrb;
    enemy.hitFlashUntil = 0;
    enemy.knockbackVx = 0;
    enemy.knockbackVy = 0;
    enemy.spawnAnimUntil = this.simTimeMs + 190;
    enemy.hitScaleBoost = 0;
    enemy.setScale(0.4);
    enemy.setAlpha(0.35);

    if (isElite) {
      this.spawnRingPulse(x, y, PALETTE.amberMain, 18, 86, 360);
      this.spawnRingPulse(x, y, PALETTE.violetMain, 10, 58, 280);
    }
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
      const eliteScale = enemy.isElite ? 1.24 : 1;
      let baseScale = eliteScale;
      if (enemy.spawnAnimUntil > 0) {
        const remaining = enemy.spawnAnimUntil - this.simTimeMs;
        if (remaining <= 0) {
          enemy.spawnAnimUntil = 0;
          enemy.setAlpha(1);
        } else {
          const progress = 1 - remaining / 190;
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

      // Direct chase vector toward player
      const dx = px - enemy.x;
      const dy = py - enemy.y;
      const dist = Math.hypot(dx, dy) || 1;
      let vx = (dx / dist) * enemy.moveSpeed;
      let vy = (dy / dist) * enemy.moveSpeed;

      // Soft neighbor separation so swarms fan out organically
      let sepX = 0;
      let sepY = 0;
      const minSep = enemy.enemyKind === 'brute' ? 46 : 30;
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

      vx += sepX * 95 + enemy.knockbackVx;
      vy += sepY * 95 + enemy.knockbackVy;

      // Decay knockback smoothly
      const decay = Math.exp(-10 * dt);
      enemy.knockbackVx *= decay;
      enemy.knockbackVy *= decay;

      enemy.setVelocity(vx, vy);

      // Distinctive mechanical orientation & attack anticipation
      const aimAngle = Math.atan2(dy, dx);
      if (enemy.enemyKind === 'rusher') {
        enemy.rotation = aimAngle;
        if (dist < 135 && !this.visualSettings.reducedMotion) {
          // Attack anticipation: subtle forward stretch lunge posture
          enemy.setScale((baseScale + enemy.hitScaleBoost) * 1.1, (baseScale + enemy.hitScaleBoost) * 0.92);
        }
      } else if (enemy.enemyKind === 'brute') {
        enemy.rotation = Phaser.Math.Angle.RotateTo(enemy.rotation, aimAngle, 0.045);
        if (dist < 115 && !this.visualSettings.reducedMotion) {
          const chargePulse = 1 + Math.sin(this.simTimeMs * 0.025) * 0.04;
          enemy.setScale((baseScale + enemy.hitScaleBoost) * chargePulse);
        }
      } else {
        // Stalker mechanical pursuit stride sway
        const sway = this.visualSettings.reducedMotion ? 0 : Math.sin(this.simTimeMs * 0.008 + i) * 0.14;
        enemy.rotation = aimAngle + sway;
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
    const isHeavy = enemy.enemyKind === 'brute' || enemy.isElite;
    const isElite = enemy.isElite;

    this.kills += 1;
    if (isElite) {
      this.elitesDefeated += 1;
    }
    this.processAchievementResult(
      recordLiveAchievementProgress({
        killsDelta: 1,
        elitesDelta: isElite ? 1 : 0,
      }),
    );

    // Distinctive mechanical destruction: dark scorch smoke + metallic amber sparks + restrained shockwave
    const smokeCount = this.visualSettings.reducedMotion ? 2 : isElite ? 12 : isHeavy ? 8 : 4;
    const shardCount = this.visualSettings.reducedMotion ? 4 : isElite ? 22 : isHeavy ? 16 : 9;

    this.smokeEmitter.setParticleTint(0x282f3a);
    this.smokeEmitter.explode(smokeCount, ex, ey);
    this.sparkEmitter.setParticleTint(isElite ? PALETTE.violetCore : isHeavy ? PALETTE.amberCore : PALETTE.redBright);
    this.sparkEmitter.explode(shardCount, ex, ey);
    this.glowEmitter.setParticleTint(isElite ? PALETTE.amberMain : isHeavy ? PALETTE.amberMain : PALETTE.redMain);
    this.glowEmitter.explode(isElite ? 6 : isHeavy ? 4 : 2, ex, ey);

    if (isElite) {
      this.spawnRingPulse(ex, ey, PALETTE.amberMain, 20, 118, 320);
      this.spawnRingPulse(ex, ey, PALETTE.violetMain, 14, 86, 260);
      this.applyControlledShake(140, 0.0055);
      this.emitAnnouncement('ELITE NEUTRALIZED', '+150 Tactical Bonus · Radiant Shard Dropped', 'violet');
    } else if (isHeavy) {
      this.spawnRingPulse(ex, ey, PALETTE.amberMain, 18, 90, 260);
      this.applyControlledShake(105, 0.004);
    } else {
      this.spawnRingPulse(ex, ey, PALETTE.redMain, 10, 40, 175);
    }

    // Drop violet XP orb
    this.spawnXpOrb(ex, ey, enemy.xpValue, enemy.largeOrb);

    soundEngine.playEnemyDestroy(isHeavy);

    if (this.lockedTarget === enemy) {
      this.lockedTarget = null;
      this.targetReticle.setVisible(false);
    }

    enemy.destroy();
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

    this.invulnerableUntilMs = this.simTimeMs + PLAYER_PHYSICS.invulnerabilityMs;
    const op = OPERATOR_BY_ID[this.operatorId];
    const mitigatedDamage = Math.max(1, Math.round(enemy.contactDamage * (1 - op.armorReduction)));
    this.stats.hp = Math.max(0, this.stats.hp - mitigatedDamage);

    // Push offending enemy away cleanly
    const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, enemy.x, enemy.y);
    enemy.knockbackVx = Math.cos(angle) * PLAYER_PHYSICS.knockbackSpeed;
    enemy.knockbackVy = Math.sin(angle) * PLAYER_PHYSICS.knockbackSpeed;

    soundEngine.playPlayerDamage();
    this.applyControlledShake(160, 0.0065);
    this.spawnRingPulse(this.player.x, this.player.y, PALETTE.redMain, 18, 68, 220);

    // Brief crimson edge flash
    this.damageFlashOverlay.setAlpha(0.26);
    this.tweens.add({
      targets: this.damageFlashOverlay,
      alpha: 0,
      duration: 240,
      ease: 'Quad.easeOut',
    });

    this.emitHudSnapshot(true);

    if (this.stats.hp <= 0) {
      this.triggerGameOver();
    }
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

    const enemyList = this.enemies.getChildren() as EnemyEntity[];
    for (let i = 0; i < enemyList.length; i += 1) {
      const enemy = enemyList[i];
      if (!enemy.active) continue;

      const isBrute = enemy.enemyKind === 'brute';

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
        const ringRadius = (isBrute ? 27 : enemy.enemyKind === 'rusher' ? 17 : 19) * (enemy.isElite ? 1.2 : 1);
        this.worldHudGraphics.lineStyle(1.5, PALETTE.ivoryCore, 0.55);
        this.worldHudGraphics.strokeCircle(enemy.x, enemy.y, ringRadius);
      } else if (!this.visualSettings.reducedMotion) {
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

      // Clean world-space mini health bars above damaged enemies
      if (this.visualSettings.showEnemyHealthBars && enemy.hp < enemy.maxHp && enemy.hp > 0) {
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

  private buildHudSnapshot(): HudSnapshot {
    const op = OPERATOR_BY_ID[this.operatorId];
    const fireCooldownRatio =
      this.stats.fireRateMs > 0
        ? Math.max(0, Math.min(1, this.fireCooldownMs / this.stats.fireRateMs))
        : 0;
    return {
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
    };
  }

  private emitHudSnapshot(force: boolean): void {
    if (!force && this.runState !== 'PLAYING') return;
    gameEvents.emit('game:hud', this.buildHudSnapshot());
  }
}
