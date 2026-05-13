import type {
  ActivePowerup,
  Enemy,
  EnemyKind,
  FloatingText,
  GameState,
  HighScoreEntry,
  Particle,
  Player,
  PlayerConfig,
  PowerupDrop,
  PowerupKind,
  Projectile,
  RunStats,
  Vec2,
  XpOrb,
} from "./types";
import {
  createEnemy,
  createPlayer,
  createPowerupDrop,
  createProjectile,
  createXpOrb,
  resetIds,
} from "./entities";
import { Input } from "./input";
import { Spawner } from "./spawner";
import {
  angleBetween,
  circlesOverlap,
  clamp,
  dist2,
  fromAngle,
  rand,
  TAU,
} from "./math";
import {
  pickUpgradeChoices,
  resetUpgrades,
  type Upgrade,
} from "./upgrades";
import { POWERUP_KINDS, POWERUPS } from "./powerups";
import { getCharacter } from "./characters";
import { buildShot, damageMultiplier } from "./weapons";
import { saveHighScore } from "./storage";

export interface GameOptions {
  worldWidth: number;
  worldHeight: number;
}

export class Game {
  state: GameState = "menu";
  worldWidth: number;
  worldHeight: number;

  config!: PlayerConfig;
  player!: Player;
  enemies: Enemy[] = [];
  projectiles: Projectile[] = [];
  xpOrbs: XpOrb[] = [];
  powerupDrops: PowerupDrop[] = [];
  particles: Particle[] = [];
  floats: FloatingText[] = [];

  /** Map of active powerup kind → remaining seconds. Powerups with duration>0. */
  activePowerups = new Map<PowerupKind, number>();

  /** Visual ring rotation for orbiters. */
  orbiterAngle = 0;
  /** Whose orbiters have hit which enemy (frame-key set, refreshed every frame). */
  private orbiterHits = new Set<number>();

  spawner: Spawner;
  input: Input;

  elapsed = 0;
  pendingLevelUps = 0;
  currentChoices: Upgrade[] = [];

  stats!: RunStats;

  /** Final entry persisted on death (so the UI can show it). */
  lastHighScore: HighScoreEntry | null = null;

  // event hooks for the UI
  onStateChange: (s: GameState) => void = () => {};
  onLevelUp: (choices: Upgrade[]) => void = () => {};
  onPowerupPicked: (kind: PowerupKind) => void = () => {};

  constructor(opts: GameOptions) {
    this.worldWidth = opts.worldWidth;
    this.worldHeight = opts.worldHeight;
    this.spawner = new Spawner({
      worldWidth: opts.worldWidth,
      worldHeight: opts.worldHeight,
      spawnPadding: 40,
    });
    this.input = new Input();
  }

  resize(w: number, h: number): void {
    this.worldWidth = w;
    this.worldHeight = h;
    this.spawner.resize(w, h);
    if (this.player) {
      this.player.pos.x = clamp(this.player.pos.x, 20, w - 20);
      this.player.pos.y = clamp(this.player.pos.y, 20, h - 20);
    }
  }

  resetWorld(config: PlayerConfig): void {
    resetIds();
    resetUpgrades();
    this.config = config;
    const preset = getCharacter(config.characterId);
    this.player = createPlayer(
      { x: this.worldWidth / 2, y: this.worldHeight / 2 },
      preset,
      config,
    );
    this.enemies = [];
    this.projectiles = [];
    this.xpOrbs = [];
    this.powerupDrops = [];
    this.particles = [];
    this.floats = [];
    this.activePowerups.clear();
    this.spawner.reset();
    this.elapsed = 0;
    this.pendingLevelUps = 0;
    this.currentChoices = [];
    this.lastHighScore = null;
    this.stats = {
      kills: 0,
      bossKills: 0,
      eliteKills: 0,
      damageDealt: 0,
      xpCollected: 0,
      powerupsCollected: 0,
      startedAt: Date.now(),
    };
  }

  setState(s: GameState): void {
    if (this.state === s) return;
    this.state = s;
    this.onStateChange(s);
  }

  start(config: PlayerConfig): void {
    this.resetWorld(config);
    this.setState("playing");
  }

  restart(): void {
    if (!this.config) return;
    this.start(this.config);
  }

  togglePause(): void {
    if (this.state === "playing") this.setState("paused");
    else if (this.state === "paused") this.setState("playing");
  }

  pickUpgrade(u: Upgrade): void {
    if (this.state !== "levelup") return;
    u.apply(this.player);
    this.currentChoices = [];
    this.pendingLevelUps -= 1;
    if (this.pendingLevelUps > 0) {
      this.queueLevelUpChoices();
    } else {
      this.setState("playing");
    }
  }

  private queueLevelUpChoices(): void {
    this.currentChoices = pickUpgradeChoices(3);
    this.onLevelUp(this.currentChoices);
    this.setState("levelup");
  }

  update(dt: number): void {
    // global input
    if (this.input.consumePause()) {
      if (this.state === "playing" || this.state === "paused") {
        this.togglePause();
      }
    }
    if (this.input.consumeRestart() && this.state === "gameover") {
      this.restart();
      return;
    }
    if (this.state === "levelup") {
      const d = this.input.consumeDigit();
      if (d && d >= 1 && d <= this.currentChoices.length) {
        const choice = this.currentChoices[d - 1];
        if (choice) this.pickUpgrade(choice);
      }
      this.updateVisuals(dt);
      return;
    }
    if (this.state !== "playing") {
      this.updateVisuals(dt);
      return;
    }

    this.elapsed += dt;
    this.tickActivePowerups(dt);
    this.updatePlayer(dt);
    this.updateOrbiters(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateXpOrbs(dt);
    this.updatePowerupDrops(dt);
    this.spawner.update(dt, this.player, this.enemies, this.elapsed);
    this.updateVisuals(dt);
    this.handleCollisions(dt);

    if (this.player.regen > 0 && this.player.hp < this.player.maxHp) {
      this.player.hp = Math.min(
        this.player.maxHp,
        this.player.hp + this.player.regen * dt,
      );
    }

    if (this.player.hp <= 0) {
      this.player.alive = false;
      this.recordHighScore();
      this.setState("gameover");
    }
  }

  private tickActivePowerups(dt: number): void {
    for (const [k, t] of this.activePowerups) {
      const left = t - dt;
      if (left <= 0) this.activePowerups.delete(k);
      else this.activePowerups.set(k, left);
    }
  }

  private updatePlayer(dt: number): void {
    const p = this.player;
    const axis = this.input.axis();
    p.vel.x = axis.x * p.speed;
    p.vel.y = axis.y * p.speed;
    p.pos.x = clamp(p.pos.x + p.vel.x * dt, p.radius, this.worldWidth - p.radius);
    p.pos.y = clamp(p.pos.y + p.vel.y * dt, p.radius, this.worldHeight - p.radius);

    if (p.iframes > 0) p.iframes -= dt;
    const frenzy = this.activePowerups.has("frenzy");
    const fireRateMul = frenzy ? 3 : 1;
    p.fireCooldown -= dt * fireRateMul;
    if (p.fireCooldown <= 0) {
      const target = this.nearestEnemyTo(p.pos);
      if (target) {
        p.fireCooldown += p.fireInterval;
        this.firePlayerShot(target.pos);
      } else {
        p.fireCooldown = Math.min(p.fireCooldown + dt, 0);
      }
    }
  }

  private firePlayerShot(target: Vec2): void {
    const p = this.player;
    const frenzy = this.activePowerups.has("frenzy");
    const nearest = this.nearestEnemyTo(p.pos);
    const nearestD2 = nearest ? dist2(nearest.pos, p.pos) : Infinity;
    const dmgMul = damageMultiplier(p, frenzy, nearestD2);
    const shots = buildShot(p, target, dmgMul, frenzy ? 3 : 1);
    for (const s of shots) this.projectiles.push(s);
  }

  private updateOrbiters(dt: number): void {
    this.orbiterAngle += dt * 2.4;
    this.orbiterHits.clear();
    if (this.player.orbiters <= 0) return;
    const p = this.player;
    const radius = 70;
    const dmg = 16 * this.player.orbiters;
    for (let i = 0; i < p.orbiters; i++) {
      const a = this.orbiterAngle + (i / p.orbiters) * TAU;
      const ox = p.pos.x + Math.cos(a) * radius;
      const oy = p.pos.y + Math.sin(a) * radius;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (this.orbiterHits.has(e.id)) continue;
        const r = e.radius + 14;
        const ddx = e.pos.x - ox;
        const ddy = e.pos.y - oy;
        if (ddx * ddx + ddy * ddy < r * r) {
          this.applyDamageToEnemy(e, dmg * dt * 4, p.color, false);
          this.orbiterHits.add(e.id);
        }
      }
    }
  }

  private updateEnemies(dt: number): void {
    const player = this.player;
    const newSummons: Enemy[] = [];
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const dx = player.pos.x - e.pos.x;
      const dy = player.pos.y - e.pos.y;
      const d = Math.hypot(dx, dy);

      // movement: summoner keeps distance, others chase
      let moveScale = 1;
      if (
        e.enemyKind === "summoner" &&
        e.preferredDistance !== undefined &&
        d < e.preferredDistance
      ) {
        moveScale = -0.7;
      }
      if (d > 0.0001) {
        e.vel.x = (dx / d) * e.speed * moveScale;
        e.vel.y = (dy / d) * e.speed * moveScale;
      }
      e.pos.x += e.vel.x * dt;
      e.pos.y += e.vel.y * dt;
      if (e.touchCooldown > 0) e.touchCooldown -= dt;
      if (e.hitFlash > 0) e.hitFlash -= dt;

      // ranged shooter
      if (e.fireInterval !== undefined && e.fireCooldown !== undefined) {
        e.fireCooldown -= dt;
        if (e.fireCooldown <= 0 && d < 460) {
          e.fireCooldown += e.fireInterval;
          const angle = angleBetween(e.pos, player.pos);
          const vel = fromAngle(angle, e.projectileSpeed ?? 220);
          this.projectiles.push(
            createProjectile(
              "enemy",
              e.pos,
              vel,
              e.projectileDamage ?? 8,
              6,
              4.0,
              0,
              "#ff9b6b",
            ),
          );
        }
      }

      // summoner spawns grunts
      if (
        e.enemyKind === "summoner" &&
        e.summonInterval !== undefined &&
        e.summonCooldown !== undefined
      ) {
        e.summonCooldown -= dt;
        if (e.summonCooldown <= 0) {
          e.summonCooldown += e.summonInterval;
          const ang = rand(0, TAU);
          const off = fromAngle(ang, 36);
          newSummons.push(
            createEnemy(
              "grunt",
              { x: e.pos.x + off.x, y: e.pos.y + off.y },
              this.spawner.difficulty() * 0.7,
            ),
          );
          this.spawnFloat(
            { x: e.pos.x, y: e.pos.y - e.radius - 6 },
            "Summon",
            "#5b8bff",
          );
        }
      }

      // exploder fuse: tick when close
      if (e.enemyKind === "exploder" && e.fuseTime !== undefined) {
        if (d < (e.explodeRadius ?? 60) * 0.75) {
          e.fuseTime -= dt;
          if (e.fuseTime <= 0) {
            this.explodeAt(e);
            e.alive = false;
          }
        }
      }
    }
    for (const s of newSummons) this.enemies.push(s);
  }

  private explodeAt(e: Enemy): void {
    const r = e.explodeRadius ?? 60;
    const dmg = e.explodeDamage ?? 20;
    // big particle ring
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * TAU;
      this.particles.push({
        pos: { x: e.pos.x, y: e.pos.y },
        vel: fromAngle(a, rand(180, 280)),
        life: 0.5,
        maxLife: 0.5,
        color: "#ffae3a",
        size: rand(2.5, 5),
      });
    }
    // shock-ring float
    this.spawnFloat(
      { x: e.pos.x, y: e.pos.y },
      "BOOM",
      "#ffae3a",
    );
    // damage player if within radius
    const pd = Math.hypot(this.player.pos.x - e.pos.x, this.player.pos.y - e.pos.y);
    if (pd < r + this.player.radius) {
      this.damagePlayer(dmg);
    }
    // damage other enemies (smaller share, helps gameplay)
    for (const other of this.enemies) {
      if (other === e || !other.alive) continue;
      const od = Math.hypot(other.pos.x - e.pos.x, other.pos.y - e.pos.y);
      if (od < r + other.radius) {
        this.applyDamageToEnemy(other, dmg * 0.5, "#ffae3a", false);
      }
    }
  }

  private updateProjectiles(dt: number): void {
    for (const pr of this.projectiles) {
      if (!pr.alive) continue;
      pr.pos.x += pr.vel.x * dt;
      pr.pos.y += pr.vel.y * dt;
      pr.lifetime -= dt;
      if (
        pr.lifetime <= 0 ||
        pr.pos.x < -20 ||
        pr.pos.y < -20 ||
        pr.pos.x > this.worldWidth + 20 ||
        pr.pos.y > this.worldHeight + 20
      ) {
        pr.alive = false;
      }
    }
  }

  private updateXpOrbs(dt: number): void {
    const p = this.player;
    const vacuum = this.activePowerups.has("vacuum");
    const pickR = vacuum
      ? Math.max(this.worldWidth, this.worldHeight) * 1.2
      : p.pickupRange;
    const pickR2 = pickR * pickR;
    const collectR2 = (p.radius + 6) * (p.radius + 6);
    for (const o of this.xpOrbs) {
      if (!o.alive) continue;
      o.age += dt;
      const d2 = dist2(o.pos, p.pos);
      if (d2 < pickR2) {
        const dx = p.pos.x - o.pos.x;
        const dy = p.pos.y - o.pos.y;
        const d = Math.sqrt(d2) || 1;
        const speed = vacuum ? 900 : 220 + (1 - d / pickR) * 380;
        o.pos.x += (dx / d) * speed * dt;
        o.pos.y += (dy / d) * speed * dt;
      }
      if (d2 < collectR2) {
        this.collectXp(o.value);
        o.alive = false;
      }
    }
  }

  private updatePowerupDrops(dt: number): void {
    const p = this.player;
    const r2 = (p.radius + 14) * (p.radius + 14);
    for (const d of this.powerupDrops) {
      if (!d.alive) continue;
      d.age += dt;
      if (dist2(d.pos, p.pos) < r2) {
        d.alive = false;
        this.applyPowerup(d.powerup);
      }
    }
    this.powerupDrops = this.powerupDrops.filter((d) => d.alive);
  }

  private applyPowerup(k: PowerupKind): void {
    const def = POWERUPS[k];
    this.stats.powerupsCollected += 1;
    this.onPowerupPicked(k);
    this.spawnFloat(
      { x: this.player.pos.x, y: this.player.pos.y - this.player.radius - 14 },
      def.name,
      def.color,
    );
    switch (k) {
      case "vacuum":
        // updateXpOrbs reads the flag; just set a brief active timer
        this.activePowerups.set("vacuum", 1.0);
        break;
      case "shield":
        this.activePowerups.set("shield", def.duration);
        this.player.iframes = Math.max(this.player.iframes, def.duration);
        break;
      case "frenzy":
        this.activePowerups.set("frenzy", def.duration);
        break;
      case "bomb": {
        // damage all on-screen enemies; bigger to bosses
        const radius = Math.max(this.worldWidth, this.worldHeight);
        for (const e of this.enemies) {
          if (!e.alive) continue;
          const d2 = dist2(e.pos, this.player.pos);
          if (d2 < radius * radius) {
            const dmg = e.enemyKind === "boss" ? 60 : 200;
            this.applyDamageToEnemy(e, dmg, "#ffffff", false);
          }
        }
        // screen-shake-ish visual
        for (let i = 0; i < 50; i++) {
          const a = (i / 50) * TAU;
          this.particles.push({
            pos: { x: this.player.pos.x, y: this.player.pos.y },
            vel: fromAngle(a, rand(220, 420)),
            life: 0.6,
            maxLife: 0.6,
            color: "#ffffff",
            size: rand(2, 4),
          });
        }
        break;
      }
    }
  }

  private collectXp(amount: number): void {
    const p = this.player;
    const gained = amount * p.xpGainMultiplier;
    p.xp += gained;
    this.stats.xpCollected += gained;
    while (p.xp >= p.xpToNext) {
      p.xp -= p.xpToNext;
      p.level += 1;
      p.xpToNext = Math.round(5 + Math.pow(p.level, 1.55) * 2.4);
      this.pendingLevelUps += 1;
    }
    if (this.pendingLevelUps > 0 && this.state === "playing") {
      this.queueLevelUpChoices();
    }
  }

  private nearestEnemyTo(pos: Vec2): Enemy | null {
    let best: Enemy | null = null;
    let bestD = Infinity;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const d = dist2(e.pos, pos);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  private applyDamageToEnemy(
    e: Enemy,
    dmg: number,
    sourceColor: string,
    showFloat: boolean,
    isCrit = false,
  ): boolean {
    const before = e.hp;
    e.hp -= dmg;
    e.hitFlash = 0.1;
    this.stats.damageDealt += Math.max(0, before - Math.max(0, e.hp));
    this.spawnHitParticles(e.pos, sourceColor);
    if (showFloat) {
      this.spawnFloat(
        { x: e.pos.x, y: e.pos.y },
        (isCrit ? "!" : "") + Math.round(dmg).toString(),
        isCrit ? "#ffd86b" : "#ffffff",
      );
    }
    if (e.hp <= 0) {
      this.killEnemy(e);
      return true;
    }
    return false;
  }

  private handleCollisions(dt: number): void {
    // player projectiles vs enemies
    for (const pr of this.projectiles) {
      if (!pr.alive || pr.owner !== "player") continue;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (pr.hitIds.has(e.id)) continue;
        if (circlesOverlap(pr.pos, pr.radius, e.pos, e.radius)) {
          pr.hitIds.add(e.id);
          this.applyDamageToEnemy(e, pr.damage, pr.color, true, pr.isCrit);
          if (pr.pierce > 0) {
            pr.pierce -= 1;
          } else if (pr.ricochetsLeft > 0) {
            // chain to nearest unhit enemy
            const target = this.nearestUnhitEnemy(pr.pos, pr.hitIds);
            if (target) {
              pr.ricochetsLeft -= 1;
              const ang = angleBetween(pr.pos, target.pos);
              const speed = Math.hypot(pr.vel.x, pr.vel.y) || 480;
              pr.vel.x = Math.cos(ang) * speed;
              pr.vel.y = Math.sin(ang) * speed;
              pr.lifetime = Math.max(pr.lifetime, 0.6);
            } else {
              pr.alive = false;
            }
            break;
          } else {
            pr.alive = false;
            break;
          }
        }
      }
    }

    // enemy projectiles vs player
    if (this.player.iframes <= 0) {
      for (const pr of this.projectiles) {
        if (!pr.alive || pr.owner !== "enemy") continue;
        if (circlesOverlap(pr.pos, pr.radius, this.player.pos, this.player.radius)) {
          this.damagePlayer(pr.damage);
          pr.alive = false;
          this.spawnHitParticles(pr.pos, "#ff9b6b");
          break;
        }
      }
    }

    // enemy melee on player
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (e.touchCooldown > 0) continue;
      if (e.damage <= 0) continue; // exploders deal damage only on explosion
      if (circlesOverlap(e.pos, e.radius, this.player.pos, this.player.radius)) {
        this.damagePlayer(e.damage);
        e.touchCooldown = 0.6;
      }
    }

    // light separation: push overlapping enemies apart so they don't all stack
    for (let i = 0; i < this.enemies.length; i++) {
      const a = this.enemies[i]!;
      if (!a.alive) continue;
      for (let j = i + 1; j < this.enemies.length; j++) {
        const b = this.enemies[j]!;
        if (!b.alive) continue;
        const minR = a.radius + b.radius;
        const dx = b.pos.x - a.pos.x;
        const dy = b.pos.y - a.pos.y;
        const d2 = dx * dx + dy * dy;
        if (d2 > 0 && d2 < minR * minR) {
          const d = Math.sqrt(d2);
          const overlap = (minR - d) * 0.5;
          const nx = dx / d;
          const ny = dy / d;
          a.pos.x -= nx * overlap;
          a.pos.y -= ny * overlap;
          b.pos.x += nx * overlap;
          b.pos.y += ny * overlap;
        }
      }
    }

    // clean up dead entities
    this.projectiles = this.projectiles.filter((p) => p.alive);
    this.enemies = this.enemies.filter((e) => e.alive);
    this.xpOrbs = this.xpOrbs.filter((o) => o.alive);
    void dt;
  }

  private nearestUnhitEnemy(pos: Vec2, hitIds: Set<number>): Enemy | null {
    let best: Enemy | null = null;
    let bestD = Infinity;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (hitIds.has(e.id)) continue;
      const d = dist2(e.pos, pos);
      if (d < bestD && d < 320 * 320) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  private damagePlayer(amount: number): void {
    const p = this.player;
    if (p.iframes > 0 || this.activePowerups.has("shield")) return;
    p.hp -= amount;
    p.iframes = 0.6;
    this.spawnFloat(
      { x: p.pos.x, y: p.pos.y - p.radius - 6 },
      `-${Math.round(amount)}`,
      "#ff6464",
    );
    this.spawnHitParticles(p.pos, "#ff6464");
  }

  private killEnemy(e: Enemy): void {
    e.alive = false;
    this.stats.kills += 1;
    if (e.enemyKind === "boss") this.stats.bossKills += 1;
    if (e.elite) this.stats.eliteKills += 1;
    // lifesteal
    if (this.player.lifestealPct > 0) {
      const heal =
        Math.max(0.5, Math.round(this.player.maxHp * this.player.lifestealPct * 10) / 10);
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + heal);
    }
    // spawn xp orbs
    if (e.enemyKind === "boss") {
      for (let i = 0; i < 6; i++) {
        const off = fromAngle(rand(0, TAU), rand(10, 40));
        this.xpOrbs.push(
          createXpOrb({ x: e.pos.x + off.x, y: e.pos.y + off.y }, 6),
        );
      }
    } else {
      const drops = e.elite ? 2 : 1;
      for (let i = 0; i < drops; i++) {
        const off = drops > 1 ? fromAngle(rand(0, TAU), rand(2, 16)) : { x: 0, y: 0 };
        this.xpOrbs.push(
          createXpOrb({ x: e.pos.x + off.x, y: e.pos.y + off.y }, e.xpValue),
        );
      }
    }
    this.spawnDeathParticles(e.pos, e.color);
    this.maybeDropPowerup(e);
  }

  private maybeDropPowerup(e: Enemy): void {
    let chance = 0.018 + this.player.luckyBonus;
    if (e.elite) chance += 0.15;
    if (e.enemyKind === "boss") chance = 1;
    if (Math.random() < chance) {
      const kind = POWERUP_KINDS[Math.floor(Math.random() * POWERUP_KINDS.length)]!;
      this.powerupDrops.push(createPowerupDrop({ ...e.pos }, kind));
    }
  }

  private spawnHitParticles(pos: Vec2, color: string): void {
    for (let i = 0; i < 4; i++) {
      const angle = rand(0, TAU);
      const speed = rand(40, 130);
      const v = fromAngle(angle, speed);
      this.particles.push({
        pos: { x: pos.x, y: pos.y },
        vel: v,
        life: 0.25,
        maxLife: 0.25,
        color,
        size: rand(1.5, 3),
      });
    }
  }

  private spawnDeathParticles(pos: Vec2, color: string): void {
    for (let i = 0; i < 12; i++) {
      const angle = rand(0, TAU);
      const speed = rand(60, 220);
      const v = fromAngle(angle, speed);
      this.particles.push({
        pos: { x: pos.x, y: pos.y },
        vel: v,
        life: rand(0.3, 0.7),
        maxLife: 0.7,
        color,
        size: rand(2, 4),
      });
    }
  }

  private spawnFloat(pos: Vec2, text: string, color: string): void {
    this.floats.push({
      pos: { x: pos.x + rand(-6, 6), y: pos.y },
      text,
      color,
      life: 0.6,
      maxLife: 0.6,
      vy: -34,
    });
  }

  private updateVisuals(dt: number): void {
    for (const p of this.particles) {
      p.pos.x += p.vel.x * dt;
      p.pos.y += p.vel.y * dt;
      p.vel.x *= 0.92;
      p.vel.y *= 0.92;
      p.life -= dt;
    }
    for (const f of this.floats) {
      f.pos.y += f.vy * dt;
      f.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    this.floats = this.floats.filter((f) => f.life > 0);
  }

  activePowerupList(): ActivePowerup[] {
    const out: ActivePowerup[] = [];
    for (const [k, t] of this.activePowerups) {
      if (k === "vacuum" || k === "bomb") continue; // not visible timers
      out.push({ kind: k, timeLeft: t });
    }
    return out;
  }

  private recordHighScore(): void {
    if (!this.config) return;
    const s = this.stats;
    const score = Math.round(
      s.kills * 10 +
        s.bossKills * 250 +
        s.eliteKills * 25 +
        this.player.level * 60 +
        Math.floor(this.elapsed),
    );
    const entry: HighScoreEntry = {
      characterId: this.config.characterId,
      nickname: this.config.nickname,
      level: this.player.level,
      survivedSec: Math.floor(this.elapsed),
      kills: s.kills,
      score,
      date: Date.now(),
    };
    saveHighScore(entry);
    this.lastHighScore = entry;
  }
}

// Tiny helper exported for tests / future hooks.
export function _typeAssert(k: EnemyKind): EnemyKind {
  return k;
}
