import type { Player, Projectile, Vec2, WeaponId } from "./types";
import { createProjectile } from "./entities";
import { angleBetween, fromAngle } from "./math";

interface WeaponBaseStats {
  fireInterval: number;
  projectileSpeed: number;
  projectileDamage: number;
  projectileRadius: number;
  projectileLifetime: number;
  projectilePierce: number;
  projectilesPerShot: number;
  spreadDeg: number;
  color: string;
}

export const WEAPON_BASES: Record<WeaponId, WeaponBaseStats> = {
  pistol: {
    fireInterval: 0.55,
    projectileSpeed: 480,
    projectileDamage: 14,
    projectileRadius: 5,
    projectileLifetime: 1.3,
    projectilePierce: 0,
    projectilesPerShot: 1,
    spreadDeg: 0,
    color: "#9fdaff",
  },
  shotgun: {
    fireInterval: 1.0,
    projectileSpeed: 420,
    projectileDamage: 10, // per pellet
    projectileRadius: 5,
    projectileLifetime: 0.6,
    projectilePierce: 0,
    projectilesPerShot: 5,
    spreadDeg: 32,
    color: "#ffd86b",
  },
  burst: {
    fireInterval: 0.30,
    projectileSpeed: 540,
    projectileDamage: 7,
    projectileRadius: 4,
    projectileLifetime: 1.0,
    projectilePierce: 0,
    projectilesPerShot: 1,
    spreadDeg: 6,
    color: "#7be0a8",
  },
  arcane: {
    fireInterval: 0.85,
    projectileSpeed: 380,
    projectileDamage: 28,
    projectileRadius: 7,
    projectileLifetime: 1.8,
    projectilePierce: 2,
    projectilesPerShot: 1,
    spreadDeg: 0,
    color: "#cf8bff",
  },
};

/**
 * Compute the player's current damage multiplier from time-/state-based upgrades
 * (berserker / sniper bonuses, active Frenzy powerup, etc.).
 */
export function damageMultiplier(
  player: Player,
  hasFrenzy: boolean,
  nearestEnemyDist2: number,
): number {
  let m = 1;
  if (player.berserkerBonus > 0 && player.hp / player.maxHp <= 0.3) {
    m *= 1 + player.berserkerBonus;
  }
  if (player.sniperBonus > 0 && nearestEnemyDist2 > 200 * 200) {
    m *= 1 + player.sniperBonus;
  }
  if (hasFrenzy) m *= 1.5;
  return m;
}

/** Fire a volley of projectiles for the player, applying weapon defaults. */
export function buildShot(
  player: Player,
  target: Vec2,
  damageMul: number,
  fireRateMul: number,
): Projectile[] {
  const base = WEAPON_BASES[player.weapon];
  void base; // weapon already baked into player stats; we only consult color
  const baseAngle = angleBetween(player.pos, target);
  const n = player.projectilesPerShot;
  const totalSpread = (player.spreadDeg * Math.PI) / 180;
  const out: Projectile[] = [];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : i / (n - 1) - 0.5; // -0.5 .. 0.5
    const angle = baseAngle + t * totalSpread;
    const isCrit = Math.random() < player.critChance;
    const baseDmg = player.projectileDamage * damageMul;
    const dmg = baseDmg * (isCrit ? player.critMultiplier : 1);
    const vel = fromAngle(angle, player.projectileSpeed);
    out.push(
      createProjectile(
        "player",
        player.pos,
        vel,
        dmg,
        player.projectileRadius,
        player.projectileLifetime,
        player.projectilePierce,
        isCrit ? "#ffd86b" : WEAPON_BASES[player.weapon].color,
        isCrit,
        player.ricochetChains,
      ),
    );
  }
  void fireRateMul;
  return out;
}
