import type { HighScoreEntry, PlayerConfig } from "./types";

const CONFIG_KEY = "rouge-demo:player-config";
const HIGHSCORE_KEY = "rouge-demo:highscores";

export function loadConfig(): PlayerConfig | null {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PlayerConfig;
    if (!parsed || typeof parsed.characterId !== "string") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveConfig(cfg: PlayerConfig): void {
  try {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage errors (private mode, full disk, etc.)
  }
}

export function loadHighScores(): HighScoreEntry[] {
  try {
    const raw = localStorage.getItem(HIGHSCORE_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr as HighScoreEntry[];
  } catch {
    return [];
  }
}

export function saveHighScore(entry: HighScoreEntry): HighScoreEntry[] {
  const all = loadHighScores();
  all.push(entry);
  all.sort((a, b) => b.score - a.score);
  const trimmed = all.slice(0, 10);
  try {
    localStorage.setItem(HIGHSCORE_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore
  }
  return trimmed;
}
