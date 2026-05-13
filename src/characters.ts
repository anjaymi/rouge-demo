import type { CharacterPreset, StarterBuffId } from "./types";

export const CHARACTERS: CharacterPreset[] = [
  {
    id: "gunner",
    displayName: "Knight",
    baseColor: "#6cb9ff",
    description:
      "Balanced fighter. Single-shot pistol. Solid HP, fair speed.",
    weapon: "pistol",
    baseHp: 100,
    baseSpeed: 210,
    baseRadius: 14,
    baseRegen: 0,
    pickupRange: 90,
    spriteKey: "gunner",
  },
  {
    id: "tank",
    displayName: "Warlord",
    baseColor: "#ffb05a",
    description:
      "Big and tough. Slow heavy shotgun bursts. Passive regen 0.5/s.",
    weapon: "shotgun",
    baseHp: 160,
    baseSpeed: 165,
    baseRadius: 18,
    baseRegen: 0.5,
    pickupRange: 80,
    spriteKey: "tank",
  },
  {
    id: "scout",
    displayName: "Ranger",
    baseColor: "#7be0a8",
    description:
      "Glass-cannon. Triple-burst SMG, very fast, fragile, long magnet range.",
    weapon: "burst",
    baseHp: 75,
    baseSpeed: 270,
    baseRadius: 12,
    baseRegen: 0,
    pickupRange: 120,
    spriteKey: "scout",
  },
  {
    id: "mage",
    displayName: "Wizard",
    baseColor: "#cf8bff",
    description:
      "Slow piercing arcane bolt. Hits hard, punches through crowds.",
    weapon: "arcane",
    baseHp: 90,
    baseSpeed: 200,
    baseRadius: 14,
    baseRegen: 0,
    pickupRange: 90,
    spriteKey: "mage",
  },
];

export function getCharacter(id: string): CharacterPreset {
  return CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0]!;
}

export interface StarterBuff {
  id: StarterBuffId;
  name: string;
  desc: string;
}

export const STARTER_BUFFS: StarterBuff[] = [
  { id: "hp", name: "Iron Skin", desc: "+25 starting max HP" },
  { id: "speed", name: "Light Boots", desc: "+15% starting move speed" },
  { id: "damage", name: "Honed Edge", desc: "+10% starting damage" },
  {
    id: "multishot",
    name: "Twin Barrel",
    desc: "Start with +1 projectile per shot",
  },
];

export function getStarterBuff(id: StarterBuffId): StarterBuff {
  return STARTER_BUFFS.find((b) => b.id === id) ?? STARTER_BUFFS[0]!;
}

export const PRESET_COLORS = [
  "#6cb9ff",
  "#7be0a8",
  "#ffb05a",
  "#cf8bff",
  "#ff7878",
  "#ffd86b",
  "#5ad1ff",
  "#ff5dc8",
];
