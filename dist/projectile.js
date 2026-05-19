// ─── Projectiles & Collision ──────────────────────────────────
import { circlesCollide, randomRange, randomAngle, angleToVec } from './utils.js';
export function updateProjectiles(g, dt) {
    const { projectiles, enemies, player, particles } = g;
    for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        p.pos.x += p.vel.x * dt;
        p.pos.y += p.vel.y * dt;
        // Remove if off-screen
        if (p.pos.x < -50 || p.pos.x > g.width + 50 ||
            p.pos.y < -50 || p.pos.y > g.height + 50) {
            projectiles.splice(i, 1);
            continue;
        }
        // Check collision with enemies
        for (let j = enemies.length - 1; j >= 0; j--) {
            const e = enemies[j];
            if (circlesCollide(p.pos, p.radius, e.pos, e.radius)) {
                e.hp -= p.damage;
                e.flashTimer = 0.08;
                p.piercing--;
                // Hit particles
                spawnHitParticles(particles, p.pos.x, p.pos.y, '#ffab40');
                if (p.piercing <= 0) {
                    projectiles.splice(i, 1);
                    break;
                }
            }
        }
    }
}
export function handleEnemyDeath(g) {
    const { enemies, xpOrbs, particles } = g;
    for (let i = enemies.length - 1; i >= 0; i--) {
        if (enemies[i].hp <= 0) {
            const e = enemies[i];
            g.score += e.xpValue;
            g.killCount++;
            // Death particles
            spawnHitParticles(particles, e.pos.x, e.pos.y, e.isBoss ? '#ff1744' : '#ff8a65');
            // Drop XP orb
            xpOrbs.push({
                pos: { x: e.pos.x, y: e.pos.y },
                radius: e.isBoss ? 8 : 5,
                value: e.xpValue,
                magnetized: false,
            });
            enemies.splice(i, 1);
        }
    }
}
export function handleEnemyPlayerCollision(g, dt) {
    const { player, enemies } = g;
    if (player.invincibleTimer > 0)
        return;
    for (const e of enemies) {
        if (circlesCollide(player.pos, player.radius, e.pos, e.radius)) {
            const damage = Math.max(1, e.damage - player.stats.armor);
            player.hp -= damage;
            player.invincibleTimer = 0.5;
            spawnHitParticles(g.particles, player.pos.x, player.pos.y, '#ef5350');
            break;
        }
    }
}
function spawnHitParticles(particles, x, y, color) {
    const count = 6;
    for (let i = 0; i < count; i++) {
        const angle = randomAngle();
        const speed = randomRange(80, 200);
        const dir = angleToVec(angle);
        particles.push({
            pos: { x, y },
            vel: { x: dir.x * speed, y: dir.y * speed },
            life: randomRange(0.2, 0.5),
            maxLife: 0.5,
            color,
            radius: randomRange(2, 5),
        });
    }
}
export function updateParticles(g, dt) {
    for (let i = g.particles.length - 1; i >= 0; i--) {
        const p = g.particles[i];
        p.pos.x += p.vel.x * dt;
        p.pos.y += p.vel.y * dt;
        p.vel.x *= 0.95;
        p.vel.y *= 0.95;
        p.life -= dt;
        if (p.life <= 0) {
            g.particles.splice(i, 1);
        }
    }
}
export function drawProjectiles(ctx, projectiles) {
    ctx.save();
    ctx.fillStyle = '#ffee58';
    ctx.shadowColor = '#ffee58';
    ctx.shadowBlur = 8;
    for (const p of projectiles) {
        ctx.beginPath();
        ctx.arc(p.pos.x, p.pos.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}
export function drawParticles(ctx, particles) {
    for (const p of particles) {
        const alpha = p.life / p.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.pos.x, p.pos.y, p.radius * alpha, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}
//# sourceMappingURL=projectile.js.map