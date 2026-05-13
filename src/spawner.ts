import type { Enemy, Player, Vec2 } from "./types";
import { createEnemy } from "./entities";
import { rand, fromAngle, TAU } from "./math";

export interface SpawnConfig {
  worldWidth: number;
  worldHeight: number;
  spawnPadding: number;
}

export class Spawner {
  elapsed = 0;
  spawnTimer = 0;
  bossTimer = 60; // first boss at 60s
  bossesSpawned = 0;

  constructor(private cfg: SpawnConfig) {}

  reset(): void {
    this.elapsed = 0;
    this.spawnTimer = 0;
    this.bossTimer = 60;
    this.bossesSpawned = 0;
  }

  /** Difficulty grows over time; used to scale enemy HP and spawn frequency. */
  difficulty(): number {
    return 1 + this.elapsed / 45;
  }

  /** Seconds between standard spawns; decreases over time. */
  spawnInterval(): number {
    const base = 1.6;
    const minInt = 0.18;
    const t = this.elapsed;
    return Math.max(minInt, base * Math.pow(0.985, t / 1.0));
  }

  spawnAtEdge(player: Player): Vec2 {
    // pick angle around player, then push to arena edge with some randomness
    const angle = rand(0, TAU);
    const r = Math.max(this.cfg.worldWidth, this.cfg.worldHeight) * 0.55;
    const off = fromAngle(angle, r);
    const x = clamp(player.pos.x + off.x, this.cfg.spawnPadding, this.cfg.worldWidth - this.cfg.spawnPadding);
    const y = clamp(player.pos.y + off.y, this.cfg.spawnPadding, this.cfg.worldHeight - this.cfg.spawnPadding);
    return { x, y };
  }

  pickKind(): "grunt" | "swift" | "tank" | "shooter" {
    const t = this.elapsed;
    const r = Math.random();
    if (t < 15) {
      return r < 0.85 ? "grunt" : "swift";
    } else if (t < 35) {
      if (r < 0.55) return "grunt";
      if (r < 0.85) return "swift";
      return "shooter";
    } else if (t < 70) {
      if (r < 0.4) return "grunt";
      if (r < 0.7) return "swift";
      if (r < 0.9) return "shooter";
      return "tank";
    } else {
      if (r < 0.3) return "grunt";
      if (r < 0.55) return "swift";
      if (r < 0.8) return "shooter";
      return "tank";
    }
  }

  update(dt: number, player: Player, enemies: Enemy[]): void {
    this.elapsed += dt;
    this.spawnTimer -= dt;
    this.bossTimer -= dt;

    // Cap concurrent enemies so the screen isn't unplayable
    const cap = 90;
    const room = Math.max(0, cap - enemies.length);

    while (this.spawnTimer <= 0 && room > 0) {
      const kind = this.pickKind();
      const pos = this.spawnAtEdge(player);
      enemies.push(createEnemy(kind, pos, this.difficulty()));
      this.spawnTimer += this.spawnInterval();
    }

    if (this.bossTimer <= 0) {
      const pos = this.spawnAtEdge(player);
      const boss = createEnemy("boss", pos, 1 + this.bossesSpawned * 0.5);
      enemies.push(boss);
      this.bossesSpawned += 1;
      this.bossTimer = 60 + this.bossesSpawned * 15;
    }
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}
