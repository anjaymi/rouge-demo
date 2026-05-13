import type { Enemy, EnemyKind, Player, Vec2 } from "./types";
import { createEnemy } from "./entities";
import { rand, fromAngle, TAU } from "./math";

export interface SpawnConfig {
  worldWidth: number;
  worldHeight: number;
  spawnPadding: number;
}

type StandardKind = Exclude<EnemyKind, "boss">;

export class Spawner {
  private cfg: SpawnConfig;
  elapsed = 0;
  spawnTimer = 0;
  bossTimer = 60;
  bossesSpawned = 0;

  constructor(cfg: SpawnConfig) {
    this.cfg = cfg;
  }

  reset(): void {
    this.elapsed = 0;
    this.spawnTimer = 0;
    this.bossTimer = 60;
    this.bossesSpawned = 0;
  }

  resize(w: number, h: number): void {
    this.cfg.worldWidth = w;
    this.cfg.worldHeight = h;
  }

  difficulty(): number {
    return 1 + this.elapsed / 45;
  }

  spawnInterval(): number {
    const base = 1.6;
    const minInt = 0.18;
    const t = this.elapsed;
    return Math.max(minInt, base * Math.pow(0.985, t / 1.0));
  }

  spawnAtEdge(player: Player): Vec2 {
    const angle = rand(0, TAU);
    const r = Math.max(this.cfg.worldWidth, this.cfg.worldHeight) * 0.55;
    const off = fromAngle(angle, r);
    const x = clamp(
      player.pos.x + off.x,
      this.cfg.spawnPadding,
      this.cfg.worldWidth - this.cfg.spawnPadding,
    );
    const y = clamp(
      player.pos.y + off.y,
      this.cfg.spawnPadding,
      this.cfg.worldHeight - this.cfg.spawnPadding,
    );
    return { x, y };
  }

  pickKind(): StandardKind {
    const t = this.elapsed;
    const r = Math.random();
    if (t < 15) {
      // grunt + swift only at start
      return r < 0.85 ? "grunt" : "swift";
    } else if (t < 35) {
      if (r < 0.45) return "grunt";
      if (r < 0.7) return "swift";
      if (r < 0.88) return "shooter";
      return "exploder";
    } else if (t < 70) {
      if (r < 0.30) return "grunt";
      if (r < 0.55) return "swift";
      if (r < 0.75) return "shooter";
      if (r < 0.88) return "exploder";
      if (r < 0.96) return "tank";
      return "summoner";
    } else {
      if (r < 0.22) return "grunt";
      if (r < 0.42) return "swift";
      if (r < 0.62) return "shooter";
      if (r < 0.78) return "exploder";
      if (r < 0.92) return "tank";
      return "summoner";
    }
  }

  /** Probability the next standard spawn is an Elite variant. Caps at ~12%. */
  eliteChance(): number {
    const t = this.elapsed;
    return Math.min(0.12, Math.max(0, (t - 30) / 600));
  }

  update(
    dt: number,
    player: Player,
    enemies: Enemy[],
    elapsed?: number,
  ): void {
    if (elapsed !== undefined) this.elapsed = elapsed;
    else this.elapsed += dt;
    this.spawnTimer -= dt;
    this.bossTimer -= dt;

    const cap = 90;
    const room = Math.max(0, cap - enemies.length);
    let spawnedThisTick = 0;
    while (this.spawnTimer <= 0 && spawnedThisTick < room) {
      const kind = this.pickKind();
      const pos = this.spawnAtEdge(player);
      const elite = Math.random() < this.eliteChance();
      enemies.push(createEnemy(kind, pos, this.difficulty(), { elite }));
      this.spawnTimer += this.spawnInterval();
      spawnedThisTick++;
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
