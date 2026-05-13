import type {
  CharacterPreset,
  Enemy,
  EnemyKind,
  Player,
  PlayerConfig,
  PowerupDrop,
  PowerupKind,
  Projectile,
  StarterBuffId,
  Vec2,
  XpOrb,
} from "./types";
import type { SpriteKey } from "./sprites";
import { WEAPON_BASES } from "./weapons";

const ENEMY_SPRITE: Record<EnemyKind, SpriteKey> = {
  grunt: "enemy_grunt",
  swift: "enemy_swift",
  tank: "enemy_tank",
  shooter: "enemy_shooter",
  exploder: "enemy_exploder",
  summoner: "enemy_summoner",
  boss: "enemy_boss",
};

export function enemySpriteKey(kind: EnemyKind): SpriteKey {
  return ENEMY_SPRITE[kind];
}

let nextId = 1;
export function newId(): number {
  return nextId++;
}

export function resetIds(): void {
  nextId = 1;
}

export function createPlayer(
  pos: Vec2,
  preset: CharacterPreset,
  config: PlayerConfig,
): Player {
  const weapon = WEAPON_BASES[preset.weapon];
  const player: Player = {
    id: newId(),
    kind: "player",
    pos: { x: pos.x, y: pos.y },
    vel: { x: 0, y: 0 },
    radius: preset.baseRadius,
    alive: true,
    characterId: preset.id,
    nickname: config.nickname,
    color: config.color,
    hp: preset.baseHp,
    maxHp: preset.baseHp,
    speed: preset.baseSpeed,
    iframes: 0,
    pickupRange: preset.pickupRange,
    level: 1,
    xp: 0,
    xpToNext: 5,
    weapon: preset.weapon,
    fireCooldown: 0,
    fireInterval: weapon.fireInterval,
    projectileSpeed: weapon.projectileSpeed,
    projectileDamage: weapon.projectileDamage,
    projectileRadius: weapon.projectileRadius,
    projectileLifetime: weapon.projectileLifetime,
    projectilePierce: weapon.projectilePierce,
    projectilesPerShot: weapon.projectilesPerShot,
    spreadDeg: weapon.spreadDeg,
    critChance: 0.05,
    critMultiplier: 2,
    ricochetChains: 0,
    xpGainMultiplier: 1,
    regen: preset.baseRegen,
    orbiters: 0,
    lifestealPct: 0,
    berserkerBonus: 0,
    sniperBonus: 0,
    luckyBonus: 0,
  };
  applyStarterBuff(player, config.starterBuff);
  return player;
}

function applyStarterBuff(p: Player, id: StarterBuffId): void {
  switch (id) {
    case "hp":
      p.maxHp += 25;
      p.hp += 25;
      break;
    case "speed":
      p.speed = Math.round(p.speed * 1.15);
      break;
    case "damage":
      p.projectileDamage = Math.round(p.projectileDamage * 1.1 * 10) / 10;
      break;
    case "multishot":
      p.projectilesPerShot += 1;
      if (p.spreadDeg < 14) p.spreadDeg = Math.max(p.spreadDeg, 14);
      break;
  }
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
  summonInterval?: number;
  preferredDistance?: number;
  explodeRadius?: number;
  explodeDamage?: number;
  fuseTime?: number;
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
  exploder: {
    hp: 30,
    speed: 105,
    damage: 0, // damage comes from explosion only
    radius: 14,
    xpValue: 2,
    color: "#ffae3a",
    fuseTime: 0.7,
    explodeRadius: 78,
    explodeDamage: 22,
  },
  summoner: {
    hp: 55,
    speed: 32,
    damage: 6,
    radius: 17,
    xpValue: 5,
    color: "#5b8bff",
    summonInterval: 3.6,
    preferredDistance: 320,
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

export interface EnemyOptions {
  elite?: boolean;
}

export function createEnemy(
  kind: EnemyKind,
  pos: Vec2,
  difficultyScale = 1,
  opts: EnemyOptions = {},
): Enemy {
  const t = TEMPLATES[kind];
  const elite = !!opts.elite && kind !== "boss" && kind !== "exploder";
  const eliteHpMul = elite ? 2.2 : 1;
  const eliteDmgMul = elite ? 1.4 : 1;
  const eliteSpeedMul = elite ? 1.05 : 1;
  const hp = Math.round(t.hp * difficultyScale * eliteHpMul);
  const e: Enemy = {
    id: newId(),
    kind: "enemy",
    enemyKind: kind,
    pos: { x: pos.x, y: pos.y },
    vel: { x: 0, y: 0 },
    radius: t.radius * (elite ? 1.15 : 1),
    alive: true,
    hp,
    maxHp: hp,
    speed: t.speed * eliteSpeedMul,
    damage: Math.round(t.damage * eliteDmgMul),
    touchCooldown: 0,
    xpValue: elite ? t.xpValue * 2 : t.xpValue,
    color: t.color,
    elite,
    hitFlash: 0,
  };
  if (t.fireInterval !== undefined) {
    e.fireInterval = t.fireInterval;
    e.fireCooldown = Math.random() * t.fireInterval;
    e.projectileSpeed = t.projectileSpeed;
    e.projectileDamage = Math.round(
      (t.projectileDamage ?? 8) * difficultyScale * eliteDmgMul,
    );
  }
  if (t.summonInterval !== undefined) {
    e.summonInterval = t.summonInterval;
    e.summonCooldown = t.summonInterval * 0.6;
    e.preferredDistance = t.preferredDistance;
  }
  if (t.fuseTime !== undefined) {
    e.fuseTime = t.fuseTime;
    e.explodeRadius = t.explodeRadius;
    e.explodeDamage = Math.round(
      (t.explodeDamage ?? 20) * difficultyScale * eliteDmgMul,
    );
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
  ricochetsLeft = 0,
): Projectile {
  return {
    id: newId(),
    kind: "projectile",
    owner,
    pos: { x: pos.x, y: pos.y },
    vel: { x: vel.x, y: vel.y },
    radius,
    alive: true,
    damage,
    lifetime,
    pierce,
    hitIds: new Set(),
    color,
    isCrit,
    ricochetsLeft,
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

export function createPowerupDrop(
  pos: Vec2,
  powerup: PowerupKind,
): PowerupDrop {
  return {
    id: newId(),
    kind: "powerup",
    pos: { x: pos.x, y: pos.y },
    vel: { x: 0, y: 0 },
    radius: 12,
    alive: true,
    powerup,
    age: 0,
  };
}
