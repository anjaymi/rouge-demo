// ─── Core Types ───────────────────────────────────────────────

export interface Vec2 {
  x: number;
  y: number;
}

export interface Entity {
  pos: Vec2;
  vel: Vec2;
  radius: number;
  hp: number;
  maxHp: number;
}

export interface PlayerStats {
  speed: number;
  damage: number;
  fireRate: number;       // shots per second
  projectileSpeed: number;
  projectileCount: number;
  armor: number;
  maxHp: number;
  xpMultiplier: number;
  pickupRange: number;
}

export interface Player extends Entity {
  stats: PlayerStats;
  fireCooldown: number;
  level: number;
  xp: number;
  xpToNext: number;
  invincibleTimer: number;
}

export interface Enemy extends Entity {
  speed: number;
  damage: number;
  xpValue: number;
  isBoss: boolean;
  flashTimer: number;
}

export interface Projectile {
  pos: Vec2;
  vel: Vec2;
  radius: number;
  damage: number;
  piercing: number; // how many enemies it can hit before disappearing
}

export interface XpOrb {
  pos: Vec2;
  radius: number;
  value: number;
  magnetized: boolean;
}

export interface Particle {
  pos: Vec2;
  vel: Vec2;
  life: number;
  maxLife: number;
  color: string;
  radius: number;
}

export type UpgradeId =
  | 'damage'
  | 'fireRate'
  | 'speed'
  | 'maxHp'
  | 'armor'
  | 'projectileSpeed'
  | 'projectileCount'
  | 'xpMultiplier'
  | 'pickupRange';

export interface Upgrade {
  id: UpgradeId;
  name: string;
  description: string;
  icon: string; // emoji
  apply: (stats: PlayerStats) => void;
}

export type GameState = 'playing' | 'paused' | 'levelup' | 'gameover';

export interface GameContext {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  state: GameState;
  time: number;       // total elapsed game time in seconds
  waveTimer: number;  // seconds since last boss
  waveNumber: number;
  player: Player;
  enemies: Enemy[];
  projectiles: Projectile[];
  xpOrbs: XpOrb[];
  particles: Particle[];
  keys: Set<string>;
  upgradeChoices: Upgrade[];
  score: number;
  killCount: number;
}
