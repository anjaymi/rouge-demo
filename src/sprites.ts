// Sprite registry for Kenney Tiny Dungeon (CC0) assets.
// All sprites are 16x16 pixel art served from /sprites/*.png.
// We preload images on import and let the renderer check `complete`
// before drawing — if a sprite hasn't loaded yet, the renderer falls
// back to a solid disc so the world is never invisible.

export type SpriteKey =
  | "gunner"
  | "tank"
  | "scout"
  | "mage"
  | "enemy_grunt"
  | "enemy_swift"
  | "enemy_tank"
  | "enemy_shooter"
  | "enemy_exploder"
  | "enemy_summoner"
  | "enemy_boss";

const PATHS: Record<SpriteKey, string> = {
  gunner: "sprites/gunner.png",
  tank: "sprites/tank.png",
  scout: "sprites/scout.png",
  mage: "sprites/mage.png",
  enemy_grunt: "sprites/enemy_grunt.png",
  enemy_swift: "sprites/enemy_swift.png",
  enemy_tank: "sprites/enemy_tank.png",
  enemy_shooter: "sprites/enemy_shooter.png",
  enemy_exploder: "sprites/enemy_exploder.png",
  enemy_summoner: "sprites/enemy_summoner.png",
  enemy_boss: "sprites/enemy_boss.png",
};

const IMAGES = new Map<SpriteKey, HTMLImageElement>();
const PROMISES: Promise<void>[] = [];

// Build absolute URLs against the page's base so the same code works
// for previews served from root and from a subpath.
function resolveUrl(rel: string): string {
  return new URL(rel, document.baseURI).toString();
}

(Object.keys(PATHS) as SpriteKey[]).forEach((key) => {
  const img = new Image();
  img.src = resolveUrl(PATHS[key]);
  IMAGES.set(key, img);
  PROMISES.push(
    new Promise<void>((resolve) => {
      if (img.complete && img.naturalWidth > 0) {
        resolve();
        return;
      }
      img.addEventListener("load", () => resolve());
      img.addEventListener("error", () => resolve());
    }),
  );
});

export function getSprite(key: SpriteKey): HTMLImageElement | undefined {
  const img = IMAGES.get(key);
  if (!img) return undefined;
  if (!img.complete || img.naturalWidth === 0) return undefined;
  return img;
}

export function spriteUrl(key: SpriteKey): string {
  return resolveUrl(PATHS[key]);
}

/** Resolves once every sprite has either loaded or failed. */
export function allSpritesReady(): Promise<void> {
  return Promise.all(PROMISES).then(() => undefined);
}
