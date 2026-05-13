import type { Game } from "./game";

const ENEMY_LABEL: Record<string, string> = {
  grunt: "Grunt",
  swift: "Swift",
  tank: "Tank",
  shooter: "Hexer",
  boss: "BOSS",
};

export class Renderer {
  constructor(private ctx: CanvasRenderingContext2D) {}

  draw(g: Game): void {
    const ctx = this.ctx;
    const { worldWidth: W, worldHeight: H } = g;
    ctx.save();
    ctx.fillStyle = "#0a0e1c";
    ctx.fillRect(0, 0, W, H);

    this.drawGrid(W, H);

    // xp orbs first so they render under entities
    for (const o of g.xpOrbs) {
      const pulse = 1 + Math.sin(o.age * 6) * 0.12;
      ctx.fillStyle = "rgba(90, 209, 255, 0.25)";
      ctx.beginPath();
      ctx.arc(o.pos.x, o.pos.y, o.radius * 2.1 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#5ad1ff";
      ctx.beginPath();
      ctx.arc(o.pos.x, o.pos.y, o.radius * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    // enemies
    for (const e of g.enemies) {
      const flash = e.hitFlash > 0;
      ctx.fillStyle = flash ? "#ffffff" : e.color;
      ctx.beginPath();
      ctx.arc(e.pos.x, e.pos.y, e.radius, 0, Math.PI * 2);
      ctx.fill();
      // small ring outline
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(0,0,0,0.35)";
      ctx.beginPath();
      ctx.arc(e.pos.x, e.pos.y, e.radius, 0, Math.PI * 2);
      ctx.stroke();

      // hp bar (only if damaged)
      if (e.hp < e.maxHp) {
        const w = Math.max(20, e.radius * 2);
        const h = 3;
        const x = e.pos.x - w / 2;
        const y = e.pos.y - e.radius - 8;
        ctx.fillStyle = "rgba(0,0,0,0.55)";
        ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
        ctx.fillStyle = "#5ddb8a";
        ctx.fillRect(x, y, w * (e.hp / e.maxHp), h);
      }

      if (e.enemyKind === "boss") {
        ctx.fillStyle = "#ffd86b";
        ctx.font = "bold 12px ui-sans-serif, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("BOSS", e.pos.x, e.pos.y - e.radius - 14);
      }
      void ENEMY_LABEL;
    }

    // projectiles
    for (const pr of g.projectiles) {
      ctx.save();
      ctx.shadowColor = pr.color;
      ctx.shadowBlur = pr.owner === "player" ? 10 : 6;
      ctx.fillStyle = pr.color;
      ctx.beginPath();
      ctx.arc(pr.pos.x, pr.pos.y, pr.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // particles
    for (const p of g.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.pos.x, p.pos.y, p.size * a + 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // player
    const p = g.player;
    {
      const iFlash = p.iframes > 0 && Math.floor(p.iframes * 20) % 2 === 0;
      // pickup radius (faint)
      ctx.strokeStyle = "rgba(108, 185, 255, 0.10)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(p.pos.x, p.pos.y, p.pickupRange, 0, Math.PI * 2);
      ctx.stroke();

      ctx.save();
      ctx.shadowColor = "#6cb9ff";
      ctx.shadowBlur = 14;
      ctx.fillStyle = iFlash ? "#ffffff" : "#6cb9ff";
      ctx.beginPath();
      ctx.arc(p.pos.x, p.pos.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // facing dot toward velocity direction
      const vx = p.vel.x;
      const vy = p.vel.y;
      const vl = Math.hypot(vx, vy);
      if (vl > 0.0001) {
        const ang = Math.atan2(vy, vx);
        const ex = p.pos.x + Math.cos(ang) * (p.radius + 4);
        const ey = p.pos.y + Math.sin(ang) * (p.radius + 4);
        ctx.fillStyle = "#e6ecff";
        ctx.beginPath();
        ctx.arc(ex, ey, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // floating text
    for (const f of g.floats) {
      const a = Math.max(0, f.life / f.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = f.color;
      ctx.font = "bold 13px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(f.text, f.pos.x, f.pos.y);
    }
    ctx.globalAlpha = 1;

    this.drawHUD(g);
    ctx.restore();
  }

  private drawGrid(W: number, H: number): void {
    const ctx = this.ctx;
    const step = 60;
    ctx.strokeStyle = "rgba(108, 185, 255, 0.06)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= W; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, H);
    }
    for (let y = 0; y <= H; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(W, y + 0.5);
    }
    ctx.stroke();
  }

  private drawHUD(g: Game): void {
    const ctx = this.ctx;
    const W = g.worldWidth;
    const p = g.player;

    // top bar background
    const barH = 56;
    ctx.fillStyle = "rgba(8, 11, 22, 0.65)";
    ctx.fillRect(0, 0, W, barH);
    ctx.fillStyle = "rgba(108, 185, 255, 0.18)";
    ctx.fillRect(0, barH - 1, W, 1);

    // HP bar
    const hpX = 16,
      hpY = 12,
      hpW = 220,
      hpH = 14;
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fillRect(hpX, hpY, hpW, hpH);
    ctx.fillStyle = "#5ddb8a";
    ctx.fillRect(hpX, hpY, hpW * Math.max(0, p.hp / p.maxHp), hpH);
    ctx.strokeStyle = "rgba(255,255,255,0.15)";
    ctx.lineWidth = 1;
    ctx.strokeRect(hpX + 0.5, hpY + 0.5, hpW, hpH);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 12px ui-sans-serif, system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(
      `${Math.max(0, Math.round(p.hp))} / ${Math.round(p.maxHp)} HP`,
      hpX + 8,
      hpY + hpH / 2,
    );

    // XP bar
    const xpX = 16,
      xpY = 32,
      xpW = 220,
      xpH = 10;
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fillRect(xpX, xpY, xpW, xpH);
    ctx.fillStyle = "#5ad1ff";
    ctx.fillRect(xpX, xpY, xpW * Math.min(1, p.xp / p.xpToNext), xpH);
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.strokeRect(xpX + 0.5, xpY + 0.5, xpW, xpH);

    // level label
    ctx.fillStyle = "#e6ecff";
    ctx.font = "bold 14px ui-sans-serif, system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(`Lv ${p.level}`, xpX + xpW + 10, xpY + xpH / 2 - 8);
    ctx.fillStyle = "#8b96b8";
    ctx.font = "12px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText(
      `${Math.floor(p.xp)} / ${p.xpToNext}`,
      xpX + xpW + 10,
      xpY + xpH / 2 + 8,
    );

    // timer
    const t = g.elapsed;
    const mm = Math.floor(t / 60)
      .toString()
      .padStart(2, "0");
    const ss = Math.floor(t % 60)
      .toString()
      .padStart(2, "0");
    ctx.fillStyle = "#e6ecff";
    ctx.font = "bold 22px ui-sans-serif, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${mm}:${ss}`, W / 2, barH / 2);

    // boss timer / enemy count
    ctx.fillStyle = "#8b96b8";
    ctx.font = "12px ui-sans-serif, system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    const bossIn = Math.max(0, Math.ceil(g.spawner.bossTimer));
    const enemyCount = g.enemies.length;
    ctx.fillText(
      `Enemies ${enemyCount}   ·   Next boss ${bossIn}s`,
      W - 16,
      barH / 2,
    );

    // game over banner
    if (g.state === "gameover") {
      ctx.fillStyle = "rgba(2,4,12,0.55)";
      ctx.fillRect(0, 0, g.worldWidth, g.worldHeight);
      ctx.fillStyle = "#ff6464";
      ctx.font = "bold 52px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("GAME OVER", g.worldWidth / 2, g.worldHeight / 2 - 20);
      ctx.fillStyle = "#e6ecff";
      ctx.font = "16px ui-sans-serif, system-ui, sans-serif";
      ctx.fillText(
        `Survived ${mm}:${ss} · Level ${p.level}`,
        g.worldWidth / 2,
        g.worldHeight / 2 + 18,
      );
      ctx.fillStyle = "#8b96b8";
      ctx.fillText(
        "Press R to restart",
        g.worldWidth / 2,
        g.worldHeight / 2 + 44,
      );
    }
    void rarityColor;
  }
}

import { rarityColor } from "./upgrades";
