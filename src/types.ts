export interface Vec2 {
  x: number;
  y: number;
}

export interface Entity {
  id: number;
  pos: Vec2;
  vel: Vec2;
  radius: number;
  alive: boolean;
}

export interface Player extends Entity {
  kind: "player";
  hp: number;
  maxHp: number;
  speed: number;
  iframes: number;
  pickupRange: number;
  level: number;
  xp: number;
  xpToNext: number;
  // weapon stats
  fireCooldown: number;
  fireInterval: number; // seconds between shots
  projectileSpeed: number;
  projectileDamage: number;
  projectileRadius: number;
  projectileLifetime: number;
  projectilePierce: number;
  projectilesPerShot: number;
  spreadDeg: number;
  critChance: number;
  // economy
  xpGainMultiplier: number;
  regen: number; // hp per second
}

export type EnemyKind = "grunt" | "swift" | "tank" | "shooter" | "boss";

export interface Enemy extends Entity {
  kind: "enemy";
  enemyKind: EnemyKind;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  touchCooldown: number;
  xpValue: number;
  color: string;
  fireCooldown?: number;
  fireInterval?: number;
  projectileSpeed?: number;
  projectileDamage?: number;
  // visual hit flash
  hitFlash: number;
}

export interface Projectile extends Entity {
  kind: "projectile";
  owner: "player" | "enemy";
  damage: number;
  lifetime: number;
  pierce: number;
  hitIds: Set<number>;
  color: string;
  isCrit: boolean;
}

export interface XpOrb extends Entity {
  kind: "xp";
  value: number;
  age: number;
}

export interface Particle {
  pos: Vec2;
  vel: Vec2;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface FloatingText {
  pos: Vec2;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  vy: number;
}

export type GameState =
  | "menu"
  | "playing"
  | "paused"
  | "levelup"
  | "gameover";
