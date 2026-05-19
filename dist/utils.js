// ─── Utility Functions ────────────────────────────────────────
export function dist(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
}
export function normalize(v) {
    const len = Math.sqrt(v.x * v.x + v.y * v.y);
    if (len === 0)
        return { x: 0, y: 0 };
    return { x: v.x / len, y: v.y / len };
}
export function lerp(a, b, t) {
    return a + (b - a) * t;
}
export function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
}
export function randomRange(min, max) {
    return Math.random() * (max - min) + min;
}
export function randomAngle() {
    return Math.random() * Math.PI * 2;
}
export function angleToVec(angle) {
    return { x: Math.cos(angle), y: Math.sin(angle) };
}
export function vecToAngle(v) {
    return Math.atan2(v.y, v.x);
}
export function circlesCollide(a, ra, b, rb) {
    return dist(a, b) < ra + rb;
}
//# sourceMappingURL=utils.js.map