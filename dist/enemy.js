// ─── Enemies ──────────────────────────────────────────────────
import { normalize, randomAngle, randomRange } from './utils.js';
export function spawnEnemy(g, isBoss = false) {
    // Spawn at random point outside the viewport
    const angle = randomAngle();
    const dist = Math.max(g.width, g.height) * 0.6;
    const spawnPos = {
        x: g.player.pos.x + Math.cos(angle) * dist,
        y: g.player.pos.y + Math.sin(angle) * dist,
    };
    const wave = g.waveNumber;
    if (isBoss) {
        const boss = {
            pos: spawnPos,
            vel: { x: 0, y: 0 },
            radius: 32 + wave * 2,
            hp: 200 + wave * 100,
            maxHp: 200 + wave * 100,
            speed: 60 + wave * 5,
            damage: 20 + wave * 5,
            xpValue: 50 + wave * 20,
            isBoss: true,
            flashTimer: 0,
        };
        g.enemies.push(boss);
    }
    else {
        const hp = 15 + wave * 8;
        const enemy = {
            pos: spawnPos,
            vel: { x: 0, y: 0 },
            radius: randomRange(10, 15),
            hp,
            maxHp: hp,
            speed: randomRange(70, 120) + wave * 5,
            damage: 8 + wave * 2,
            xpValue: 3 + wave,
            isBoss: false,
            flashTimer: 0,
        };
        g.enemies.push(enemy);
    }
}
export function updateEnemies(g, dt) {
    for (const e of g.enemies) {
        // Move toward player
        const dx = g.player.pos.x - e.pos.x;
        const dy = g.player.pos.y - e.pos.y;
        const dir = normalize({ x: dx, y: dy });
        e.vel.x = dir.x * e.speed;
        e.vel.y = dir.y * e.speed;
        e.pos.x += e.vel.x * dt;
        e.pos.y += e.vel.y * dt;
        // Flash timer
        if (e.flashTimer > 0)
            e.flashTimer -= dt;
    }
}
export function drawEnemies(ctx, enemies) {
    for (const e of enemies) {
        ctx.save();
        if (e.isBoss) {
            ctx.fillStyle = e.flashTimer > 0 ? '#fff' : '#ff1744';
            ctx.shadowColor = '#ff1744';
            ctx.shadowBlur = 16;
        }
        else {
            ctx.fillStyle = e.flashTimer > 0 ? '#fff' : '#ff8a65';
            ctx.shadowColor = '#ff8a65';
            ctx.shadowBlur = 8;
        }
        ctx.beginPath();
        ctx.arc(e.pos.x, e.pos.y, e.radius, 0, Math.PI * 2);
        ctx.fill();
        // HP bar for bosses
        if (e.isBoss) {
            const barW = e.radius * 2.5;
            const barH = 5;
            const x = e.pos.x - barW / 2;
            const y = e.pos.y - e.radius - 12;
            ctx.fillStyle = '#333';
            ctx.fillRect(x, y, barW, barH);
            ctx.fillStyle = '#ff1744';
            ctx.fillRect(x, y, barW * (e.hp / e.maxHp), barH);
        }
        ctx.restore();
    }
}
// Spawn system
let spawnAccumulator = 0;
export function handleSpawning(g, dt) {
    const spawnRate = Math.max(0.3, 1.5 - g.waveNumber * 0.1); // seconds between spawns
    spawnAccumulator += dt;
    while (spawnAccumulator >= spawnRate) {
        spawnAccumulator -= spawnRate;
        // Spawn 1-3 enemies at a time depending on wave
        const count = Math.min(1 + Math.floor(g.waveNumber / 2), 4);
        for (let i = 0; i < count; i++) {
            if (g.enemies.length < 80) {
                spawnEnemy(g, false);
            }
        }
    }
    // Boss every 60 seconds
    g.waveTimer += dt;
    if (g.waveTimer >= 60) {
        g.waveTimer = 0;
        g.waveNumber++;
        spawnEnemy(g, true);
    }
}
export function resetSpawning() {
    spawnAccumulator = 0;
}
//# sourceMappingURL=enemy.js.map