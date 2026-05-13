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

export type WeaponId = "pistol" | "shotgun" | "burst" | "arcane";

export type StarterBuffId = "hp" | "speed" | "damage" | "multishot";

export interface CharacterPreset {
  id: string;
  displayName: string;
  baseColor: string;
  description: string;
  weapon: WeaponId;
  baseHp: number;
  baseSpeed: number;
  baseRadius: number;
  baseRegen: number; // passive hp/s
  pickupRange: number;
  /** Sprite key in src/sprites.ts. Renderer draws this image
   *  for the player and the character-select portrait. */
  spriteKey: import("./sprites").SpriteKey;
}

export interface PlayerConfig {
  characterId: string;
  nickname: string;
  color: string;
  starterBuff: StarterBuffId;
}

export interface Player extends Entity {
  kind: "player";
  // identity & cosmetic
  characterId: string;
  nickname: string;
  color: string;
  // vitals
  hp: number;
  maxHp: number;
  speed: number;
  iframes: number;
  pickupRange: number;
  // progression
  level: number;
  xp: number;
  xpToNext: number;
  // weapon stats (mutated by upgrades)
  weapon: WeaponId;
  fireCooldown: number;
  fireInterval: number;
  projectileSpeed: number;
  projectileDamage: number;
  projectileRadius: number;
  projectileLifetime: number;
  projectilePierce: number;
  projectilesPerShot: number;
  spreadDeg: number;
  critChance: number;
  critMultiplier: number;
  ricochetChains: number;
  // economy
  xpGainMultiplier: number;
  regen: number;
  // upgrade flags
  orbiters: number; // count of damaging orbs around player
  lifestealPct: number;
  berserkerBonus: number; // extra damage mult while below 30% HP
  sniperBonus: number; // extra damage when no enemy within 200px
  luckyBonus: number; // additional powerup drop chance
}

export type EnemyKind =
  | "grunt"
  | "swift"
  | "tank"
  | "shooter"
  | "exploder"
  | "summoner"
  | "boss";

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
  // ranged-attack fields (shooter / boss)
  fireCooldown?: number;
  fireInterval?: number;
  projectileSpeed?: number;
  projectileDamage?: number;
  // summoner fields
  summonCooldown?: number;
  summonInterval?: number;
  preferredDistance?: number;
  // exploder fields
  fuseTime?: number; // counts down while close to player; explodes at 0
  explodeRadius?: number;
  explodeDamage?: number;
  // elite variant
  elite: boolean;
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
  ricochetsLeft: number;
}

export interface XpOrb extends Entity {
  kind: "xp";
  value: number;
  age: number;
}

export type PowerupKind = "vacuum" | "shield" | "frenzy" | "bomb";

export interface PowerupDrop extends Entity {
  kind: "powerup";
  powerup: PowerupKind;
  age: number;
}

export interface ActivePowerup {
  kind: PowerupKind;
  timeLeft: number;
}

export interface Orbiter {
  /** Angular offset within the ring */
  angle: number;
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

export interface RunStats {
  kills: number;
  bossKills: number;
  eliteKills: number;
  damageDealt: number;
  xpCollected: number;
  powerupsCollected: number;
  startedAt: number;
}

export interface HighScoreEntry {
  characterId: string;
  nickname: string;
  level: number;
  survivedSec: number;
  kills: number;
  score: number;
  date: number; // epoch ms
}

export type GameState =
  | "menu"
  | "characterselect"
  | "playing"
  | "paused"
  | "levelup"
  | "gameover";
