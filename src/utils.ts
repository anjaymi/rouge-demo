// ─── Utility Functions ────────────────────────────────────────

import { Vec2 } from './types.js';

export function dist(a: Vec2, b: Vec2): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

export function normalize(v: Vec2): Vec2 {
  const len = Math.sqrt(v.x * v.x + v.y * v.y);
  if (len === 0) return { x: 0, y: 0 };
  return { x: v.x / len, y: v.y / len };
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function randomRange(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

export function randomAngle(): number {
  return Math.random() * Math.PI * 2;
}

export function angleToVec(angle: number): Vec2 {
  return { x: Math.cos(angle), y: Math.sin(angle) };
}

export function vecToAngle(v: Vec2): number {
  return Math.atan2(v.y, v.x);
}

export function circlesCollide(
  a: Vec2, ra: number,
  b: Vec2, rb: number
): boolean {
  return dist(a, b) < ra + rb;
}
