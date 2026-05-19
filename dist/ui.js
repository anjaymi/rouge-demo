// ─── UI Drawing ───────────────────────────────────────────────
export function drawHUD(g) {
    const { ctx, player, width } = g;
    ctx.save();
    // HP bar
    const barW = 200;
    const barH = 16;
    const barX = 16;
    const barY = 16;
    ctx.fillStyle = '#333';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = '#ef5350';
    ctx.fillRect(barX, barY, barW * Math.max(0, player.hp / player.maxHp), barH);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, barY, barW, barH);
    ctx.fillStyle = '#fff';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.ceil(player.hp)} / ${player.maxHp}`, barX + barW / 2, barY + 12);
    // XP bar
    const xpBarY = barY + barH + 6;
    ctx.fillStyle = '#333';
    ctx.fillRect(barX, xpBarY, barW, 8);
    ctx.fillStyle = '#69f0ae';
    ctx.fillRect(barX, xpBarY, barW * (player.xp / player.xpToNext), 8);
    // Info text
    ctx.textAlign = 'left';
    ctx.font = '13px monospace';
    ctx.fillStyle = '#eee';
    ctx.fillText(`Lv ${player.level}`, barX, xpBarY + 22);
    ctx.fillText(`Score: ${g.score}`, barX + 70, xpBarY + 22);
    ctx.fillText(`Kills: ${g.killCount}`, barX + 180, xpBarY + 22);
    // Wave / time
    ctx.textAlign = 'right';
    const mins = Math.floor(g.time / 60);
    const secs = Math.floor(g.time % 60);
    ctx.fillText(`Wave ${g.waveNumber}  ${mins}:${secs.toString().padStart(2, '0')}`, width - 16, 28);
    ctx.restore();
}
export function drawPauseScreen(g) {
    const { ctx, width, height } = g;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 36px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', width / 2, height / 2);
    ctx.font = '16px monospace';
    ctx.fillText('Press P or Esc to resume', width / 2, height / 2 + 40);
    ctx.restore();
}
export function drawGameOverScreen(g) {
    const { ctx, width, height } = g;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#ef5350';
    ctx.font = 'bold 40px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', width / 2, height / 2 - 40);
    ctx.fillStyle = '#fff';
    ctx.font = '18px monospace';
    ctx.fillText(`Score: ${g.score}  |  Kills: ${g.killCount}  |  Level: ${g.player.level}`, width / 2, height / 2 + 10);
    ctx.font = '14px monospace';
    ctx.fillStyle = '#bbb';
    ctx.fillText('Press R to restart', width / 2, height / 2 + 50);
    ctx.restore();
}
export function drawLevelUpScreen(g) {
    const { ctx, width, height, upgradeChoices } = g;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#ffee58';
    ctx.font = 'bold 28px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('LEVEL UP! Choose an upgrade:', width / 2, height / 2 - 130);
    const cardW = 180;
    const cardH = 130;
    const gap = 20;
    const totalW = upgradeChoices.length * cardW + (upgradeChoices.length - 1) * gap;
    const startX = (width - totalW) / 2;
    const cardY = height / 2 - 60;
    for (let i = 0; i < upgradeChoices.length; i++) {
        const u = upgradeChoices[i];
        const x = startX + i * (cardW + gap);
        // Card background
        ctx.fillStyle = '#263238';
        ctx.strokeStyle = '#4fc3f7';
        ctx.lineWidth = 2;
        ctx.fillRect(x, cardY, cardW, cardH);
        ctx.strokeRect(x, cardY, cardW, cardH);
        // Icon
        ctx.font = '28px serif';
        ctx.textAlign = 'center';
        ctx.fillText(u.icon, x + cardW / 2, cardY + 36);
        // Name
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 13px monospace';
        ctx.fillText(u.name, x + cardW / 2, cardY + 64);
        // Description
        ctx.fillStyle = '#b0bec5';
        ctx.font = '11px monospace';
        ctx.fillText(u.description, x + cardW / 2, cardY + 84);
        // Key hint
        ctx.fillStyle = '#ffee58';
        ctx.font = 'bold 14px monospace';
        ctx.fillText(`[${i + 1}]`, x + cardW / 2, cardY + 115);
    }
    ctx.restore();
}
//# sourceMappingURL=ui.js.map