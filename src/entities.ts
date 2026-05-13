import type {
  Enemy,
  EnemyKind,
  Player,
  Projectile,
  Vec2,
  XpOrb,
} from "./types";

let nextId = 1;
export function newId(): number {
  return nextId++;
}

export function resetIds(): void {
  nextId = 1;
}

export function createPlayer(pos: Vec2): Player {
  return {
    id: newId(),
    kind: "player",
    pos: { x: pos.x, y: pos.y },
    vel: { x: 0, y: 0 },
    radius: 14,
    alive: true,
    hp: 100,
    maxHp: 100,
    speed: 210,
    iframes: 0,
    pickupRange: 90,
    level: 1,
    xp: 0,
    xpToNext: 5,
    fireCooldown: 0,
    fireInterval: 0.55,
    projectileSpeed: 480,
    projectileDamage: 14,
    projectileRadius: 5,
    projectileLifetime: 1.3,
    projectilePierce: 0,
    projectilesPerShot: 1,
    spreadDeg: 0,
    critChance: 0.05,
    xpGainMultiplier: 1,
    regen: 0,
  };
}

interface EnemyTemplate {
  hp: number;
  speed: number;
  damage: number;
  radius: number;
  xpValue: number;
  color: string;
  fireInterval?: number;
  projectileSpeed?: number;
  projectileDamage?: number;
}

const TEMPLATES: Record<EnemyKind, EnemyTemplate> = {
  grunt: {
    hp: 22,
    speed: 70,
    damage: 8,
    radius: 13,
    xpValue: 1,
    color: "#ff7878",
  },
  swift: {
    hp: 10,
    speed: 135,
    damage: 6,
    radius: 10,
    xpValue: 1,
    color: "#ffb05a",
  },
  tank: {
    hp: 110,
    speed: 42,
    damage: 18,
    radius: 22,
    xpValue: 4,
    color: "#b86bff",
  },
  shooter: {
    hp: 18,
    speed: 55,
    damage: 10,
    radius: 12,
    xpValue: 2,
    color: "#7be0a8",
    fireInterval: 2.0,
    projectileSpeed: 220,
    projectileDamage: 8,
  },
  boss: {
    hp: 900,
    speed: 60,
    damage: 25,
    radius: 36,
    xpValue: 40,
    color: "#ff5dc8",
    fireInterval: 1.1,
    projectileSpeed: 260,
    projectileDamage: 12,
  },
};

export function createEnemy(
  kind: EnemyKind,
  pos: Vec2,
  difficultyScale = 1,
): Enemy {
  const t = TEMPLATES[kind];
  const hp = Math.round(t.hp * difficultyScale);
  const e: Enemy = {
    id: newId(),
    kind: "enemy",
    enemyKind: kind,
    pos: { x: pos.x, y: pos.y },
    vel: { x: 0, y: 0 },
    radius: t.radius,
    alive: true,
    hp,
    maxHp: hp,
    speed: t.speed,
    damage: t.damage,
    touchCooldown: 0,
    xpValue: t.xpValue,
    color: t.color,
    hitFlash: 0,
  };
  if (t.fireInterval !== undefined) {
    e.fireInterval = t.fireInterval;
    e.fireCooldown = Math.random() * t.fireInterval;
    e.projectileSpeed = t.projectileSpeed;
    e.projectileDamage = Math.round((t.projectileDamage ?? 8) * difficultyScale);
  }
  return e;
}

export function createProjectile(
  owner: "player" | "enemy",
  pos: Vec2,
  vel: Vec2,
  damage: number,
  radius: number,
  lifetime: number,
  pierce: number,
  color: string,
  isCrit = false,
): Projectile {
  return {
    id: newId(),
    kind: "projectile",
    owner,
    pos: { x: pos.x, y: pos.y },
    vel,
    radius,
    alive: true,
    damage,
    lifetime,
    pierce,
    hitIds: new Set(),
    color,
    isCrit,
  };
}

export function createXpOrb(pos: Vec2, value: number): XpOrb {
  return {
    id: newId(),
    kind: "xp",
    pos: { x: pos.x, y: pos.y },
    vel: { x: 0, y: 0 },
    radius: value >= 4 ? 8 : 6,
    alive: true,
    value,
    age: 0,
  };
}
