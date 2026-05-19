// ─── Input Handling ───────────────────────────────────────────
const keys = new Set();
export function initInput() {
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
export function isMovingUp(keys) {
    return keys.has('w') || keys.has('arrowup');
}
export function isMovingDown(keys) {
    return keys.has('s') || keys.has('arrowdown');
}
export function isMovingLeft(keys) {
    return keys.has('a') || keys.has('arrowleft');
}
export function isMovingRight(keys) {
    return keys.has('d') || keys.has('arrowright');
}
//# sourceMappingURL=input.js.map