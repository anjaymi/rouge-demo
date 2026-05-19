// ─── Input Handling ───────────────────────────────────────────

const keys = new Set<string>();

export function initInput(): Set<string> {
  window.addEventListener('keydown', (e) => {
    keys.add(e.key.toLowerCase());
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.key.toLowerCase());
  });
  // Prevent keys from sticking when window loses focus
  window.addEventListener('blur', () => keys.clear());
  return keys;
}

export function isMovingUp(keys: Set<string>): boolean {
  return keys.has('w') || keys.has('arrowup');
}
export function isMovingDown(keys: Set<string>): boolean {
  return keys.has('s') || keys.has('arrowdown');
}
export function isMovingLeft(keys: Set<string>): boolean {
  return keys.has('a') || keys.has('arrowleft');
}
export function isMovingRight(keys: Set<string>): boolean {
  return keys.has('d') || keys.has('arrowright');
}
