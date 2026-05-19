// ─── Player ───────────────────────────────────────────────────
import { isMovingUp, isMovingDown, isMovingLeft, isMovingRight } from './input.js';
import { normalize, clamp, angleToVec, randomRange } from './utils.js';
export function createDefaultStats() {
    return {
        speed: 200,
        damage: 10,
        fireRate: 3,
        projectileSpeed: 400,
        projectileCount: 1,
        armor: 0,
        maxHp: 100,
        xpMultiplier: 1,
        pickupRange: 60,
    };
}
export function createPlayer(x, y) {
    const stats = createDefaultStats();
    return {
        pos: { x, y },
        vel: { x: 0, y: 0 },
        radius: 14,
        hp: stats.maxHp,
        maxHp: stats.maxHp,
        stats,
        fireCooldown: 0,
        level: 1,
        xp: 0,
        xpToNext: 10,
        invincibleTimer: 0,
    };
}
export function updatePlayer(g, dt) {
    const { player, keys } = g;
    // Movement
    let dx = 0, dy = 0;
    if (isMovingUp(keys))
        dy -= 1;
    if (isMovingDown(keys))
        dy += 1;
    if (isMovingLeft(keys))
        dx -= 1;
    if (isMovingRight(keys))
        dx += 1;
    const dir = normalize({ x: dx, y: dy });
    player.vel.x = dir.x * player.stats.speed;
    player.vel.y = dir.y * player.stats.speed;
    player.pos.x += player.vel.x * dt;
    player.pos.y += player.vel.y * dt;
    // Clamp to world bounds
    player.pos.x = clamp(player.pos.x, player.radius, g.width - player.radius);
    player.pos.y = clamp(player.pos.y, player.radius, g.height - player.radius);
    // Invincibility frames
    if (player.invincibleTimer > 0) {
        player.invincibleTimer -= dt;
    }
    // Auto-fire toward nearest enemy
    player.fireCooldown -= dt;
    if (player.fireCooldown <= 0 && g.enemies.length > 0) {
        fireProjectiles(g);
        player.fireCooldown = 1 / player.stats.fireRate;
    }
}
function fireProjectiles(g) {
    const { player, enemies, projectiles } = g;
    // Find nearest enemy
    let nearest = enemies[0];
    let minDist = Infinity;
    for (const e of enemies) {
        const d = Math.hypot(e.pos.x - player.pos.x, e.pos.y - player.pos.y);
        if (d < minDist) {
            minDist = d;
            nearest = e;
        }
    }
    const baseAngle = Math.atan2(nearest.pos.y - player.pos.y, nearest.pos.x - player.pos.x);
    const count = player.stats.projectileCount;
    const spread = Math.PI / 12; // 15 deg
    for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * spread;
        const angle = baseAngle + offset + randomRange(-0.05, 0.05);
        const dir = angleToVec(angle);
        const proj = {
            pos: { x: player.pos.x, y: player.pos.y },
            vel: { x: dir.x * player.stats.projectileSpeed, y: dir.y * player.stats.projectileSpeed },
            radius: 5,
            damage: player.stats.damage,
            piercing: 1,
        };
        projectiles.push(proj);
    }
}
export function drawPlayer(ctx, player) {
    const { pos, radius, invincibleTimer } = player;
    // Blink when invincible
    if (invincibleTimer > 0 && Math.floor(invincibleTimer * 10) % 2 === 0)
        return;
    ctx.save();
    ctx.fillStyle = '#4fc3f7';
    ctx.shadowColor = '#4fc3f7';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
    ctx.fill();
    // Inner highlight
    ctx.fillStyle = '#b3e5fc';
    ctx.beginPath();
    ctx.arc(pos.x - 3, pos.y - 3, radius * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}
//# sourceMappingURL=player.js.map