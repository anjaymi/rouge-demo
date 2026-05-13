import type { Player } from "./types";
import { shuffle } from "./math";

export interface Upgrade {
  id: string;
  name: string;
  desc: string;
  rarity: "common" | "rare" | "epic";
  apply: (p: Player) => void;
  // limit: optional cap on how many times this upgrade can be picked
  maxStacks?: number;
}

interface UpgradeState {
  stacks: Map<string, number>;
}

const STATE: UpgradeState = { stacks: new Map() };

export function resetUpgrades(): void {
  STATE.stacks.clear();
}

function stackedTimes(id: string): number {
  return STATE.stacks.get(id) ?? 0;
}

function bump(id: string): void {
  STATE.stacks.set(id, stackedTimes(id) + 1);
}

const ALL_UPGRADES: Upgrade[] = [
  {
    id: "damage",
    name: "Sharper Bullets",
    desc: "+25% projectile damage",
    rarity: "common",
    apply: (p) => {
      p.projectileDamage *= 1.25;
      bump("damage");
    },
  },
  {
    id: "firerate",
    name: "Rapid Fire",
    desc: "+20% fire rate",
    rarity: "common",
    apply: (p) => {
      p.fireInterval /= 1.2;
      bump("firerate");
    },
  },
  {
    id: "projspeed",
    name: "Velocity",
    desc: "+25% projectile speed & range",
    rarity: "common",
    apply: (p) => {
      p.projectileSpeed *= 1.25;
      p.projectileLifetime *= 1.1;
      bump("projspeed");
    },
  },
  {
    id: "multi",
    name: "Multi-Shot",
    desc: "+1 projectile per shot (slight spread)",
    rarity: "rare",
    apply: (p) => {
      p.projectilesPerShot += 1;
      p.spreadDeg = Math.max(p.spreadDeg, 6) + 4;
      bump("multi");
    },
    maxStacks: 6,
  },
  {
    id: "pierce",
    name: "Piercing Shot",
    desc: "+1 pierce on projectiles",
    rarity: "rare",
    apply: (p) => {
      p.projectilePierce += 1;
      bump("pierce");
    },
    maxStacks: 5,
  },
  {
    id: "biggerbullets",
    name: "Heavy Rounds",
    desc: "+30% projectile size",
    rarity: "common",
    apply: (p) => {
      p.projectileRadius *= 1.3;
      bump("biggerbullets");
    },
    maxStacks: 5,
  },
  {
    id: "maxhp",
    name: "Vitality",
    desc: "+20 max HP and fully heal",
    rarity: "common",
    apply: (p) => {
      p.maxHp += 20;
      p.hp = p.maxHp;
      bump("maxhp");
    },
  },
  {
    id: "regen",
    name: "Regeneration",
    desc: "+0.5 HP/s",
    rarity: "rare",
    apply: (p) => {
      p.regen += 0.5;
      bump("regen");
    },
    maxStacks: 6,
  },
  {
    id: "speed",
    name: "Swift Feet",
    desc: "+12% move speed",
    rarity: "common",
    apply: (p) => {
      p.speed *= 1.12;
      bump("speed");
    },
    maxStacks: 6,
  },
  {
    id: "magnet",
    name: "Magnet",
    desc: "+40% XP pickup range",
    rarity: "common",
    apply: (p) => {
      p.pickupRange *= 1.4;
      bump("magnet");
    },
    maxStacks: 5,
  },
  {
    id: "xpgain",
    name: "Scholar",
    desc: "+25% XP gain",
    rarity: "rare",
    apply: (p) => {
      p.xpGainMultiplier *= 1.25;
      bump("xpgain");
    },
    maxStacks: 5,
  },
  {
    id: "crit",
    name: "Critical Eye",
    desc: "+10% crit chance",
    rarity: "epic",
    apply: (p) => {
      p.critChance = Math.min(0.85, p.critChance + 0.1);
      bump("crit");
    },
    maxStacks: 6,
  },
  {
    id: "critdmg",
    name: "Devastator",
    desc: "+0.5x crit damage multiplier",
    rarity: "rare",
    apply: (p) => {
      p.critMultiplier += 0.5;
      bump("critdmg");
    },
    maxStacks: 5,
  },
  {
    id: "heal",
    name: "Field Medic",
    desc: "Restore 40 HP now",
    rarity: "common",
    apply: (p) => {
      p.hp = Math.min(p.maxHp, p.hp + 40);
      bump("heal");
    },
  },
  {
    id: "orbiter",
    name: "Orbital",
    desc: "Adds a damaging orb circling you",
    rarity: "epic",
    apply: (p) => {
      p.orbiters += 1;
      bump("orbiter");
    },
    maxStacks: 4,
  },
  {
    id: "ricochet",
    name: "Ricochet",
    desc: "+1 ricochet: shots chain to a nearby enemy",
    rarity: "rare",
    apply: (p) => {
      p.ricochetChains += 1;
      bump("ricochet");
    },
    maxStacks: 4,
  },
  {
    id: "vampire",
    name: "Vampiric Aura",
    desc: "Heal 1% max HP per kill",
    rarity: "epic",
    apply: (p) => {
      p.lifestealPct += 0.01;
      bump("vampire");
    },
    maxStacks: 5,
  },
  {
    id: "berserker",
    name: "Berserker",
    desc: "+50% damage when below 30% HP",
    rarity: "rare",
    apply: (p) => {
      p.berserkerBonus += 0.5;
      bump("berserker");
    },
    maxStacks: 2,
  },
  {
    id: "sniper",
    name: "Sniper",
    desc: "+40% damage if no enemy within 200px",
    rarity: "rare",
    apply: (p) => {
      p.sniperBonus += 0.4;
      bump("sniper");
    },
    maxStacks: 2,
  },
  {
    id: "lucky",
    name: "Lucky Charm",
    desc: "+3% powerup drop chance",
    rarity: "common",
    apply: (p) => {
      p.luckyBonus += 0.03;
      bump("lucky");
    },
    maxStacks: 4,
  },
  {
    id: "glasscannon",
    name: "Glass Cannon",
    desc: "-25% max HP, +40% damage",
    rarity: "epic",
    apply: (p) => {
      const newMax = Math.max(20, Math.round(p.maxHp * 0.75));
      p.hp = Math.min(p.hp, newMax);
      p.maxHp = newMax;
      p.projectileDamage *= 1.4;
      bump("glasscannon");
    },
    maxStacks: 2,
  },
];

export function pickUpgradeChoices(count: number): Upgrade[] {
  const pool = ALL_UPGRADES.filter(
    (u) => !u.maxStacks || stackedTimes(u.id) < u.maxStacks,
  );
  // weight by rarity inverse
  const weighted: Upgrade[] = [];
  for (const u of pool) {
    const w = u.rarity === "common" ? 6 : u.rarity === "rare" ? 3 : 1;
    for (let i = 0; i < w; i++) weighted.push(u);
  }
  const out: Upgrade[] = [];
  const seen = new Set<string>();
  for (const u of shuffle(weighted)) {
    if (seen.has(u.id)) continue;
    seen.add(u.id);
    out.push(u);
    if (out.length === count) break;
  }
  // fall back: if pool exhausted, include heal so the player still has something
  if (out.length === 0) {
    out.push(ALL_UPGRADES.find((u) => u.id === "heal")!);
  }
  return out;
}

export function rarityColor(r: Upgrade["rarity"]): string {
  switch (r) {
    case "common":
      return "#a8b6da";
    case "rare":
      return "#6cb9ff";
    case "epic":
      return "#cf8bff";
  }
}
