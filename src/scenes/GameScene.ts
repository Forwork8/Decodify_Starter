import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { TUNING } from '@/config/physics';
import { resolveTheme } from '@/config/theme';
import { createBackground } from '@/core/background';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { cue, playMusic, sfx, voice, toggleMusic } from '@/core/audio';
import { toggleSound } from '@/core/sound';
import { createPlayer } from '@/content/player';
import type { Coin } from '@/entities/Coin';
import type { Enemy } from '@/entities/Enemy';
import { JowarFerry } from '@/entities/JowarFerry';
import type { Mishti } from '@/entities/Mishti';
import type { MovingPlatform } from '@/entities/MovingPlatform';
import type { Npc } from '@/entities/Npc';
import type { Player } from '@/entities/Player';
import type { Spring } from '@/entities/Spring';
import { getLevel, nextLevel } from '@/levels/worlds';
import { t } from '@/systems/Locale';
import { ReactionEngine } from '@/systems/Reactions';
import { gameState } from '@/systems/GameState';
import { input } from '@/systems/InputManager';
import { LevelManager } from '@/systems/LevelManager';
import { save } from '@/systems/SaveManager';
import { TuningPanel } from '@/ui/TuningPanel';
import type { LevelDef, RunResult } from '@/types';

export interface WorldGroups {
  coins: Phaser.Physics.Arcade.Group;
  enemies: Phaser.Physics.Arcade.Group;
  npcs: Phaser.Physics.Arcade.StaticGroup;
  springs: Phaser.Physics.Arcade.StaticGroup;
  hazards: Phaser.Physics.Arcade.StaticGroup;
  platforms: Phaser.Physics.Arcade.Group;
  mishtis: Phaser.Physics.Arcade.Group;
}

interface GameSceneData {
  levelId?: string;
}

/** The opening narration plays once per session, at the start of 1-1. */
let hookNarrated = false;

/**
 * The level scene: builds the world, owns the player, and resolves every
 * interaction (collect, stomp, hurt, bounce, finish).
 *
 * Deliberately flat — you can read it top to bottom. Systems live in
 * `src/systems` so this file stays about *rules*, not plumbing.
 */
export class GameScene extends Phaser.Scene {
  groups!: WorldGroups;
  level!: LevelManager;
  player!: Player;
  levelDef!: LevelDef;

  private phase: 'playing' | 'respawning' | 'complete' | 'gameover' = 'playing';
  private wasGrounded = false;
  private wasFalling = false;
  private tuning?: TuningPanel;
  /** Last-seen platform positions, so we can compute their per-frame motion. */
  private platformPrev = new Map<MovingPlatform, { x: number; y: number }>();
  private reactions = new ReactionEngine({
    toast: (text) => bus.emit('toast', { text }),
    speak: (key) => voice(key, 0.8),
  });
  private deathsThisLevel = 0;
  private perfectBonusGiven = false;
  private actionContext: 'none' | 'signal' | 'tea' = 'none';
  private actionWasDown = false;
  private chaNpc?: Npc;
  private ferry?: JowarFerry;
  private chaGreeted = false;

  constructor() {
    super(SCENES.GAME);
  }

  create(data: GameSceneData): void {
    const levelId = data.levelId ?? gameState.currentLevelId;
    const def = getLevel(levelId);
    if (!def) {
      this.scene.start(SCENES.LEVEL_SELECT);
      return;
    }

    this.levelDef = def;
    this.phase = 'playing';
    this.wasGrounded = false;
    this.wasFalling = false;
    this.platformPrev.clear();
    this.deathsThisLevel = 0;
    this.perfectBonusGiven = false;
    this.actionContext = 'none';
    this.chaNpc = undefined;
    this.ferry = undefined;
    this.chaGreeted = false;
    this.reactions.reset();
    gameState.startLevel(def.id);
    input.clearTransient();

    this.physics.world.gravity.y = TUNING.gravity;

    // The stage's own soundtrack: village dawn, market bustle, river air,
    // or evening mangroves. playMusic never overlaps two loops.
    playMusic(
      { '1-1': 'music-village', '1-2': 'music-bazaar', '1-3': 'music-river', '1-4': 'music-forest' }[def.id] ??
        'music-village',
    );

    const theme = resolveTheme(def.theme);
    createBackground(this, theme, (def.map[0]?.length ?? 0) * GAME.TILE_SIZE, def.id);

    this.groups = {
      coins: this.physics.add.group({ allowGravity: false }),
      enemies: this.physics.add.group(),
      npcs: this.physics.add.staticGroup(),
      springs: this.physics.add.staticGroup(),
      hazards: this.physics.add.staticGroup(),
      platforms: this.physics.add.group({ allowGravity: false }),
      mishtis: this.physics.add.group({ allowGravity: false }),
    };

    this.level = new LevelManager(this, def);
    this.level.build();

    // Mishti that was already earned never respawns — no reward duplication.
    for (const child of [...this.groups.mishtis.getChildren()]) {
      const mishti = child as Mishti;
      if (save.hasSouvenir(mishti.souvenirId)) mishti.disableForever();
    }
    this.chaNpc = this.groups.npcs.getChildren().find(
      (child) => (child as Npc).npcName === 'Cha Mama',
    ) as Npc | undefined;
    this.ferry = this.groups.platforms.getChildren().find(
      (child) => child instanceof JowarFerry,
    ) as JowarFerry | undefined;

    const spawn = this.level.tileToWorld(def.playerStart.x, def.playerStart.y);
    this.player = createPlayer(this, spawn.x, spawn.y);

    // Opening narration: the mission briefing, once per session on 1-1.
    if (def.id === '1-1' && !hookNarrated) {
      hookNarrated = true;
      this.time.delayedCall(700, () => voice('voice-hook', 0.85));
    }

    this.setupCamera();
    this.setupCollisions();

    // HUD is a parallel scene so it never scrolls or fades with the camera.
    this.scene.launch(SCENES.HUD, { levelId: def.id });
    this.scene.bringToTop(SCENES.HUD);

    bus.emit('level:started', {
      levelId: def.id,
      name: def.name,
      hint: def.hint,
      lives: gameState.lives,
      coins: gameState.coins,
      score: gameState.score,
    });

    this.bindKeys();
    this.bindReactionEvents();

    this.events.once('shutdown', () => {
      this.scene.stop(SCENES.HUD);
      this.tuning?.destroy();
      this.tuning = undefined;
      bus.emit('action:context', { kind: 'none' });
    });
  }

  override update(time: number, delta: number): void {
    if (!this.level || !this.player) return;

    // Live-tunable gravity.
    this.physics.world.gravity.y = TUNING.gravity;

    if (this.phase !== 'playing') return;

    const grounded = this.player.body.blocked.down;
    if (grounded && !this.wasGrounded && this.wasFalling) {
      this.burst(this.player.x, this.player.body.bottom, 0xe8b982, 3);
      cue('land');
    }
    this.wasFalling = !grounded && this.player.body.velocity.y > 100;
    this.wasGrounded = grounded;
    this.player.update(time, delta);
    this.carryRiders();
    this.updateActionContext();

    if (this.player.y > this.level.heightPx + 120) this.killPlayer(true);
  }

  /* ------------------------------------------------------------- setup */

  private setupCamera(): void {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.level.widthPx, Math.max(this.level.heightPx, GAME.HEIGHT));
    cam.startFollow(this.player, true, 0.14, 0.14);
    cam.setDeadzone(150, 90);
    cam.fadeIn(220, 0, 0, 0);
  }

  private setupCollisions(): void {
    this.physics.add.collider(this.player, this.level.solids);
    this.physics.add.collider(this.player, this.level.oneways);
    this.physics.add.collider(this.player, this.groups.platforms);

    this.physics.add.collider(this.groups.enemies, this.level.solids);
    this.physics.add.collider(this.groups.enemies, this.level.oneways);
    this.physics.add.collider(this.groups.enemies, this.groups.platforms);
    this.physics.add.collider(this.groups.enemies, this.groups.enemies);

    this.physics.add.overlap(this.player, this.groups.coins, (_p, object) => {
      this.handleCoin(object as Coin);
    });

    this.physics.add.overlap(this.player, this.groups.mishtis, (_p, object) => {
      this.handleMishti(object as Mishti);
    });

    this.physics.add.overlap(this.player, this.groups.enemies, (_p, object) => {
      this.handleEnemy(object as Enemy);
    });

    this.physics.add.overlap(this.player, this.groups.hazards, () => {
      this.killPlayer(false);
    });

    this.physics.add.overlap(this.player, this.groups.springs, (_p, object) => {
      this.handleSpring(object as Spring);
    });

    this.physics.add.overlap(this.player, this.groups.npcs, (_p, object) => {
      if (this.phase === 'playing') (object as Npc).talk(this.time.now);
    });

    if (this.level.goal) {
      this.physics.add.overlap(this.player, this.level.goal, () => {
        this.completeLevel();
      });
    }
  }

  private bindKeys(): void {
    this.input.keyboard?.on('keydown-ESC', () => this.pauseGame());
    this.input.keyboard?.on('keydown-P', () => this.pauseGame());
    this.input.keyboard?.on('keydown-M', () => {
      const on = toggleSound();
      bus.emit('toast', { text: on ? t('hud.sound-on') : t('hud.sound-off') });
    });
    this.input.keyboard?.on('keydown-N', () => {
      const on = toggleMusic();
      bus.emit('toast', { text: on ? t('hud.music-on') : t('hud.music-off') });
    });
    this.input.keyboard?.on('keydown-R', () => {
      if (this.phase === 'playing') this.scene.restart({ levelId: this.levelDef.id });
    });
    this.input.keyboard?.on('keydown-BACKTICK', () => {
      if (!this.tuning) this.tuning = new TuningPanel(this);
      this.tuning.toggle();
    });
  }

  /**
   * Contextual reactions subscribe to real gameplay events: the missed ferry,
   * the first crossing, perfect boarding, splash deaths, repeated failures.
   * Cooldowns and no-repeat rules live in the ReactionEngine.
   */
  private bindReactionEvents(): void {
    const off = [
      bus.on('ferry:missed', () => this.reactions.handle('missed-ferry', this.time.now)),
      bus.on('ferry:crossed', ({ first }) => {
        if (first) this.reactions.handle('first-crossing', this.time.now);
        else this.reactions.handle('pro-player', this.time.now);
      }),
      bus.on('ferry:boarded', ({ perfect }) => {
        if (!perfect || this.perfectBonusGiven) return;
        this.perfectBonusGiven = true;
        gameState.addScore(25);
        bus.emit('toast', { text: t('ferry.perfect') });
      }),
    ];
    this.events.once('shutdown', () => off.forEach((fn) => fn()));
  }

  /* ------------------------------------------------------- interaction */

  private handleCoin(coin: Coin): void {
    if (this.phase !== 'playing' || !coin.collect()) return;
    gameState.addCoin();
    cue('coin');
    this.burst(coin.x, coin.y, 0xffd166, 6);
    if (gameState.coins > 0 && gameState.coins % 10 === 0) {
      this.reactions.handle('coin-milestone', this.time.now);
    }
  }

  private handleMishti(mishti: Mishti): void {
    if (this.phase !== 'playing' || !mishti.collect()) return;
    this.burst(mishti.x, mishti.y, 0xf8e9cc, 10);
    const levelSouvenirs = save.souvenirs.filter((id) => id.startsWith(this.levelDef.id)).length;
    if (levelSouvenirs === 2) this.reactions.handle('mishti-milestone', this.time.now);
  }

  private handleEnemy(enemy: Enemy): void {
    if (this.phase !== 'playing' || !enemy.alive) return;

    const player = this.player;
    const stomping = player.body.velocity.y > 40 && player.body.bottom <= enemy.body.top + 18;

    if (stomping) {
      enemy.kill();
      player.bounce();
      gameState.addScore(enemy.points);
      this.burst(enemy.x, enemy.y, 0x9a6cff, 8);
      this.cameras.main.shake(70, 0.0035);
      return;
    }

    if (!player.hurt(enemy.x, this.time.now)) return;
    cue('hurt');
    this.burst(player.x, player.y, 0xff6b6b, 5);
    if (!gameState.loseLife()) this.gameOver();
  }

  private handleSpring(spring: Spring): void {
    if (this.phase !== 'playing') return;
    const player = this.player;
    // Only launch when not already travelling upward: avoids re-triggering.
    if (player.body.velocity.y < -50 || !spring.canTrigger()) return;
    spring.trigger();
    player.springBounce();
    sfx('sfx-spring');
    this.burst(spring.x, spring.y - 8, 0xff8ba5, 6);
    this.reactions.handle('spring-tea', this.time.now);
  }

  /* ------------------------------------------------------------- state */

  private killPlayer(fellInWater = false): void {
    if (this.phase !== 'playing') return;
    const alive = gameState.loseLife();
    this.phase = alive ? 'respawning' : 'gameover';

    this.player.kill();
    if (fellInWater) {
      // The Rupsha is not a swimming pool: a funny, distinct splash cue.
      sfx('sfx-splash');
      this.reactions.handle('splash', this.time.now);
      this.burst(this.player.x, this.level.heightPx - 40, 0x91b5b1, 14);
    } else {
      cue('hurt');
    }
    this.deathsThisLevel += 1;
    if (this.deathsThisLevel >= 2) {
      this.reactions.handle('repeated-death', this.time.now);
    }
    voice('voice-oops', 0.7);
    this.cameras.main.shake(140, 0.009);

    this.time.delayedCall(780, () => {
      if (alive) this.scene.restart({ levelId: this.levelDef.id });
      else this.finishRun('gameover');
    });
  }

  private gameOver(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'gameover';
    this.player.body.enable = false;
    this.time.delayedCall(120, () => this.finishRun('gameover'));
  }

  private completeLevel(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'complete';
    cue('complete');
    voice('voice-complete', 0.7);

    this.player.body.setVelocity(0, 0);
    this.player.body.enable = false;

    save.recordBest(this.levelDef.id, {
      coins: gameState.levelCoins,
      score: gameState.levelScore,
    });

    const next = nextLevel(this.levelDef.id);
    if (next) save.unlock(next.id);

    bus.emit('level:complete', {
      levelId: this.levelDef.id,
      coins: gameState.levelCoins,
      score: gameState.levelScore,
      lives: gameState.lives,
    });

    this.burst(this.player.x, this.player.y - 24, 0x7ef2d0, 18);
    this.cameras.main.flash(180, 255, 255, 255);

    this.time.delayedCall(550, () => this.finishRun('complete'));
  }

  private finishRun(outcome: RunResult['outcome']): void {
    const result: RunResult = {
      outcome,
      levelId: this.levelDef.id,
      coins: gameState.coins,
      score: gameState.score,
      lives: outcome === 'gameover' ? 0 : gameState.lives,
    };

    this.scene.stop(SCENES.HUD);
    this.scene.start(SCENES.RESULT, result);
  }

  pauseGame(): void {
    if (this.phase !== 'playing') return;
    input.clearTransient();
    this.scene.pause();
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelDef.id });
  }

  /* -------------------------------------------------- contextual action */

  /**
   * One action button, two jobs: ringing for the ferry (near a dock) and
   * taking a tea break with Cha Mama. The mobile HUD shows the button only
   * when one of these applies; the keyboard intent is Down/S either way.
   */
  private updateActionContext(): void {
    let next: 'none' | 'signal' | 'tea' = 'none';

    if (this.ferry) {
      const ferry = this.ferry;
      const nearDock =
        Math.abs(this.player.x - ferry.x) < 220 || Math.abs(this.player.x - (ferry.x + ferry.width)) < 40;
      if (nearDock && Math.abs(this.player.y - ferry.y) < 140) next = 'signal';
    }

    if (next === 'none' && this.chaNpc) {
      const dx = Math.abs(this.player.x - this.chaNpc.x);
      const dy = Math.abs(this.player.y - this.chaNpc.y);
      if (dx < 80 && dy < 80) next = 'tea';
    }

    if (next !== this.actionContext) {
      this.actionContext = next;
      bus.emit('action:context', { kind: next });
      // Cha Mama greets the player once per visit to his stall.
      if (next === 'tea' && !this.chaGreeted) {
        this.chaGreeted = true;
        voice('voice-cha-greet', 0.85);
      }
    }

    const actionDown = input.down;
    if (actionDown && !this.actionWasDown && next === 'tea') this.openTeaBreak();
    this.actionWasDown = actionDown;
  }

  /** The optional Cha Challenge: overlays the paused level, never loses it. */
  private openTeaBreak(): void {
    if (this.phase !== 'playing') return;
    sfx('sfx-rickshaw-bell');
    this.scene.pause();
    this.scene.launch(SCENES.MINIGAME, { from: SCENES.GAME });
  }

  /* -------------------------------------------------------- platform ride */

  /**
   * Carry whoever stands on a moving platform by its per-frame motion.
   *
   * We cannot use `platform.body.deltaX()` here: Arcade resets its delta after
   * the physics step, so by the time the scene's `update` runs it is always 0.
   * Instead we remember where each platform was last frame and move the rider
   * by the difference.
   */
  private carryRiders(): void {
    const body = this.player.body;
    const seen = new Set<MovingPlatform>();

    for (const child of this.groups.platforms.getChildren()) {
      const platform = child as MovingPlatform;
      const platformBody = platform.body;
      if (!platformBody || !platformBody.enable) continue;

      seen.add(platform);
      const prev = this.platformPrev.get(platform);
      const dx = prev ? platform.x - prev.x : 0;
      const dy = prev ? platform.y - prev.y : 0;
      this.platformPrev.set(platform, { x: platform.x, y: platform.y });
      if (dx === 0 && dy === 0) continue;

      if (!body.blocked.down) continue;
      if (Math.abs(body.bottom - platformBody.top) > 8) continue;
      if (body.right <= platformBody.left || body.left >= platformBody.right) continue;

      this.player.x += dx;
      this.player.y += dy;
    }

    for (const platform of this.platformPrev.keys()) {
      if (!seen.has(platform)) this.platformPrev.delete(platform);
    }
  }

  /* ------------------------------------------------------------ effects */

  private burst(x: number, y: number, tint: number, quantity: number): void {
    const emitter = this.add.particles(x, y, TEX.particle, {
      speed: { min: 60, max: 190 },
      angle: { min: 200, max: 340 },
      lifespan: 420,
      gravityY: 520,
      scale: { start: 0.9, end: 0 },
      alpha: { start: 1, end: 0 },
      tint,
      emitting: false,
    });
    emitter.setDepth(DEPTH.effects);
    emitter.explode(quantity);
    this.time.delayedCall(700, () => emitter.destroy());
  }
}
