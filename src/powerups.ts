import type { PowerupKind } from "./types";

export interface PowerupDef {
  id: PowerupKind;
  name: string;
  color: string;
  /** Duration in seconds (0 = instant). */
  duration: number;
  description: string;
}

export const POWERUPS: Record<PowerupKind, PowerupDef> = {
  vacuum: {
    id: "vacuum",
    name: "Vacuum",
    color: "#5ad1ff",
    duration: 0,
    description: "Pull all XP orbs",
  },
  shield: {
    id: "shield",
    name: "Shield",
    color: "#ffd86b",
    duration: 5,
    description: "Invulnerable",
  },
  frenzy: {
    id: "frenzy",
    name: "Frenzy",
    color: "#ff6464",
    duration: 6,
    description: "+200% fire rate, +50% dmg",
  },
  bomb: {
    id: "bomb",
    name: "Bomb",
    color: "#ffffff",
    duration: 0,
    description: "Damage all on-screen",
  },
};

export const POWERUP_KINDS: PowerupKind[] = [
  "vacuum",
  "shield",
  "frenzy",
  "bomb",
];
