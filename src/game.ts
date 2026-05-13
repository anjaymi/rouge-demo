import type {
  Enemy,
  FloatingText,
  GameState,
  Particle,
  Player,
  Projectile,
  Vec2,
  XpOrb,
} from "./types";
import {
  createPlayer,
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

export interface GameOptions {
  worldWidth: number;
  worldHeight: number;
}

export class Game {
  state: GameState = "menu";
  worldWidth: number;
  worldHeight: number;

  player!: Player;
  enemies: Enemy[] = [];
  projectiles: Projectile[] = [];
  xpOrbs: XpOrb[] = [];
  particles: Particle[] = [];
  floats: FloatingText[] = [];

  spawner: Spawner;
  input: Input;

  elapsed = 0;
  pendingLevelUps = 0;
  currentChoices: Upgrade[] = [];

  // event hooks for the UI
  onStateChange: (s: GameState) => void = () => {};
  onLevelUp: (choices: Upgrade[]) => void = () => {};

  constructor(opts: GameOptions) {
    this.worldWidth = opts.worldWidth;
    this.worldHeight = opts.worldHeight;
    this.spawner = new Spawner({
      worldWidth: opts.worldWidth,
      worldHeight: opts.worldHeight,
      spawnPadding: 40,
    });
    this.input = new Input();
    this.resetWorld();
  }

  resize(w: number, h: number): void {
    this.worldWidth = w;
    this.worldHeight = h;
    this.spawner = new Spawner({
      worldWidth: w,
      worldHeight: h,
      spawnPadding: 40,
    });
    // re-center player if needed
    if (this.player) {
      this.player.pos.x = clamp(this.player.pos.x, 20, w - 20);
      this.player.pos.y = clamp(this.player.pos.y, 20, h - 20);
    }
  }

  resetWorld(): void {
    resetIds();
    resetUpgrades();
    this.player = createPlayer({
      x: this.worldWidth / 2,
      y: this.worldHeight / 2,
    });
    this.enemies = [];
    this.projectiles = [];
    this.xpOrbs = [];
    this.particles = [];
    this.floats = [];
    this.spawner.reset();
    this.elapsed = 0;
    this.pendingLevelUps = 0;
    this.currentChoices = [];
  }

  setState(s: GameState): void {
    if (this.state === s) return;
    this.state = s;
    this.onStateChange(s);
  }

  start(): void {
    this.resetWorld();
    this.setState("playing");
  }

  restart(): void {
    this.start();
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
      // keep updating particles/floats only
      this.updateVisuals(dt);
      return;
    }
    if (this.state !== "playing") {
      this.updateVisuals(dt);
      return;
    }

    this.elapsed += dt;
    this.updatePlayer(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateXpOrbs(dt);
    this.spawner.update(dt, this.player, this.enemies);
    this.updateVisuals(dt);
    this.handleCollisions(dt);

    // regen
    if (this.player.regen > 0 && this.player.hp < this.player.maxHp) {
      this.player.hp = Math.min(
        this.player.maxHp,
        this.player.hp + this.player.regen * dt,
      );
    }

    if (this.player.hp <= 0) {
      this.player.alive = false;
      this.setState("gameover");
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
    p.fireCooldown -= dt;
    if (p.fireCooldown <= 0) {
      const target = this.nearestEnemyTo(p.pos);
      if (target) {
        p.fireCooldown += p.fireInterval;
        this.firePlayerShot(target.pos);
      } else {
        p.fireCooldown = Math.min(p.fireCooldown + dt, 0); // tick down slowly until something to shoot
      }
    }
  }

  private firePlayerShot(target: Vec2): void {
    const p = this.player;
    const baseAngle = angleBetween(p.pos, target);
    const n = p.projectilesPerShot;
    const totalSpread = (p.spreadDeg * Math.PI) / 180;
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0 : i / (n - 1) - 0.5; // -0.5..0.5
      const angle = baseAngle + t * totalSpread;
      const isCrit = Math.random() < p.critChance;
      const dmg = p.projectileDamage * (isCrit ? 2 : 1);
      const vel = fromAngle(angle, p.projectileSpeed);
      this.projectiles.push(
        createProjectile(
          "player",
          p.pos,
          vel,
          dmg,
          p.projectileRadius,
          p.projectileLifetime,
          p.projectilePierce,
          isCrit ? "#ffd86b" : "#9fdaff",
          isCrit,
        ),
      );
    }
  }

  private updateEnemies(dt: number): void {
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const dx = this.player.pos.x - e.pos.x;
      const dy = this.player.pos.y - e.pos.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.0001) {
        e.vel.x = (dx / d) * e.speed;
        e.vel.y = (dy / d) * e.speed;
      }
      e.pos.x += e.vel.x * dt;
      e.pos.y += e.vel.y * dt;
      if (e.touchCooldown > 0) e.touchCooldown -= dt;
      if (e.hitFlash > 0) e.hitFlash -= dt;

      // shooter behavior
      if (e.fireInterval !== undefined && e.fireCooldown !== undefined) {
        e.fireCooldown -= dt;
        if (e.fireCooldown <= 0 && d < 460) {
          e.fireCooldown += e.fireInterval;
          const angle = angleBetween(e.pos, this.player.pos);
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
    const pickR2 = p.pickupRange * p.pickupRange;
    const collectR2 = (p.radius + 6) * (p.radius + 6);
    for (const o of this.xpOrbs) {
      if (!o.alive) continue;
      o.age += dt;
      const d2 = dist2(o.pos, p.pos);
      if (d2 < pickR2) {
        const dx = p.pos.x - o.pos.x;
        const dy = p.pos.y - o.pos.y;
        const d = Math.sqrt(d2) || 1;
        // accelerate toward player; faster when closer
        const speed = 220 + (1 - d / p.pickupRange) * 380;
        o.pos.x += (dx / d) * speed * dt;
        o.pos.y += (dy / d) * speed * dt;
      }
      if (d2 < collectR2) {
        this.collectXp(o.value);
        o.alive = false;
      }
    }
  }

  private collectXp(amount: number): void {
    const p = this.player;
    const gained = amount * p.xpGainMultiplier;
    p.xp += gained;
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

  private handleCollisions(dt: number): void {
    // player projectiles vs enemies
    for (const pr of this.projectiles) {
      if (!pr.alive || pr.owner !== "player") continue;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (pr.hitIds.has(e.id)) continue;
        if (circlesOverlap(pr.pos, pr.radius, e.pos, e.radius)) {
          e.hp -= pr.damage;
          e.hitFlash = 0.1;
          pr.hitIds.add(e.id);
          this.spawnHitParticles(pr.pos, pr.color);
          this.spawnFloat(
            { x: pr.pos.x, y: pr.pos.y },
            (pr.isCrit ? "!" : "") + Math.round(pr.damage).toString(),
            pr.isCrit ? "#ffd86b" : "#ffffff",
          );
          if (e.hp <= 0) {
            this.killEnemy(e);
          }
          if (pr.pierce > 0) {
            pr.pierce -= 1;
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
    // particles / floats updated in updateVisuals via filter
    void dt;
  }

  private damagePlayer(amount: number): void {
    const p = this.player;
    if (p.iframes > 0) return;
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
    // spawn xp orbs (boss drops a chunky orb plus several small ones)
    if (e.enemyKind === "boss") {
      for (let i = 0; i < 6; i++) {
        const off = fromAngle(rand(0, TAU), rand(10, 40));
        this.xpOrbs.push(
          createXpOrb({ x: e.pos.x + off.x, y: e.pos.y + off.y }, 6),
        );
      }
    } else {
      this.xpOrbs.push(createXpOrb({ ...e.pos }, e.xpValue));
    }
    this.spawnDeathParticles(e.pos, e.color);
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
}
