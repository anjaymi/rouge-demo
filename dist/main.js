// ─── Main Entry Point ─────────────────────────────────────────
import { initInput } from './input.js';
import { createPlayer, updatePlayer, drawPlayer } from './player.js';
import { updateEnemies, drawEnemies, handleSpawning, resetSpawning, } from './enemy.js';
import { updateProjectiles, handleEnemyDeath, handleEnemyPlayerCollision, updateParticles, drawProjectiles, drawParticles, } from './projectile.js';
import { updateXpOrbs, drawXpOrbs, applyUpgradeChoice } from './xp.js';
import { drawHUD, drawPauseScreen, drawGameOverScreen, drawLevelUpScreen, } from './ui.js';
// ─── Bootstrap ────────────────────────────────────────────────
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    if (g) {
        g.width = canvas.width;
        g.height = canvas.height;
    }
}
window.addEventListener('resize', resize);
const keys = initInput();
let g = createGame();
resize();
function createGame() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    return {
        canvas,
        ctx,
        width: w,
        height: h,
        state: 'playing',
        time: 0,
        waveTimer: 0,
        waveNumber: 1,
        player: createPlayer(w / 2, h / 2),
        enemies: [],
        projectiles: [],
        xpOrbs: [],
        particles: [],
        keys,
        upgradeChoices: [],
        score: 0,
        killCount: 0,
    };
}
function resetGame() {
    resetSpawning();
    g = createGame();
}
// ─── Input handlers for state transitions ────────────────────
window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (g.state === 'playing') {
        if (k === 'p' || k === 'escape')
            g.state = 'paused';
    }
    else if (g.state === 'paused') {
        if (k === 'p' || k === 'escape')
            g.state = 'playing';
    }
    else if (g.state === 'gameover') {
        if (k === 'r')
            resetGame();
    }
    else if (g.state === 'levelup') {
        if (k === '1')
            applyUpgradeChoice(g, 0);
        else if (k === '2')
            applyUpgradeChoice(g, 1);
        else if (k === '3')
            applyUpgradeChoice(g, 2);
    }
});
// ─── Game Loop ───────────────────────────────────────────────
let lastTime = performance.now();
function loop(now) {
    const dtRaw = (now - lastTime) / 1000;
    // Clamp dt to avoid huge jumps if tab is backgrounded
    const dt = Math.min(dtRaw, 0.1);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
}
function update(dt) {
    if (g.state !== 'playing')
        return;
    g.time += dt;
    updatePlayer(g, dt);
    updateEnemies(g, dt);
    updateProjectiles(g, dt);
    handleEnemyDeath(g);
    handleEnemyPlayerCollision(g, dt);
    updateXpOrbs(g, dt);
    updateParticles(g, dt);
    handleSpawning(g, dt);
    if (g.player.hp <= 0) {
        g.state = 'gameover';
    }
}
function render() {
    // Background
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, g.width, g.height);
    drawGrid();
    drawXpOrbs(ctx, g.xpOrbs);
    drawProjectiles(ctx, g.projectiles);
    drawEnemies(ctx, g.enemies);
    drawPlayer(ctx, g.player);
    drawParticles(ctx, g.particles);
    drawHUD(g);
    if (g.state === 'paused')
        drawPauseScreen(g);
    else if (g.state === 'gameover')
        drawGameOverScreen(g);
    else if (g.state === 'levelup')
        drawLevelUpScreen(g);
}
function drawGrid() {
    const step = 64;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x < g.width; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, g.height);
    }
    for (let y = 0; y < g.height; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(g.width, y);
    }
    ctx.stroke();
    ctx.restore();
}
requestAnimationFrame(loop);
//# sourceMappingURL=main.js.map