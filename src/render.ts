import type { Game } from "./game";
import { POWERUPS } from "./powerups";
import { getCharacter } from "./characters";
import { TAU } from "./math";
import { getSprite } from "./sprites";
import { enemySpriteKey } from "./entities";
import type { Enemy, Player } from "./types";

export class Renderer {
  constructor(private ctx: CanvasRenderingContext2D) {}

  draw(g: Game): void {
    const ctx = this.ctx;
    const { worldWidth: W, worldHeight: H } = g;
    ctx.save();
    // Sprites are 16x16 pixel art; keep them crisp.
    ctx.imageSmoothingEnabled = false;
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

    // powerup drops
    for (const d of g.powerupDrops) {
      const def = POWERUPS[d.powerup];
      const pulse = 1 + Math.sin(d.age * 5) * 0.18;
      ctx.save();
      ctx.shadowColor = def.color;
      ctx.shadowBlur = 16;
      ctx.fillStyle = "rgba(255,255,255,0.10)";
      ctx.beginPath();
      ctx.arc(d.pos.x, d.pos.y, d.radius * 2 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.arc(d.pos.x, d.pos.y, d.radius * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#0a0e1c";
      ctx.font = "bold 12px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(this.powerupGlyph(d.powerup), d.pos.x, d.pos.y + 0.5);
    }

    // enemies
    for (const e of g.enemies) {
      const flash = e.hitFlash > 0;
      // elite halo
      if (e.elite && !flash) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
        ctx.beginPath();
        ctx.arc(e.pos.x, e.pos.y, e.radius + 6, 0, Math.PI * 2);
        ctx.fill();
      }
      this.drawEnemySprite(e, flash);

      // exploder fuse ring
      if (e.enemyKind === "exploder" && e.fuseTime !== undefined) {
        const initial = 0.7;
        const t = 1 - Math.max(0, e.fuseTime) / initial;
        if (t > 0) {
          ctx.strokeStyle = "#ffae3a";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(
            e.pos.x,
            e.pos.y,
            e.radius + 4,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2 * t,
          );
          ctx.stroke();
        }
      }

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
      } else if (e.elite) {
        ctx.fillStyle = "#fff7c0";
        ctx.font = "bold 10px ui-sans-serif, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("ELITE", e.pos.x, e.pos.y - e.radius - 14);
      }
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
    if (p) {
      const iFlash = p.iframes > 0 && Math.floor(p.iframes * 20) % 2 === 0;
      // pickup radius (faint)
      ctx.strokeStyle = "rgba(108, 185, 255, 0.10)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(p.pos.x, p.pos.y, p.pickupRange, 0, Math.PI * 2);
      ctx.stroke();

      // shield ring
      if (g.activePowerups.has("shield")) {
        ctx.strokeStyle = "rgba(255, 216, 107, 0.7)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.pos.x, p.pos.y, p.radius + 7, 0, Math.PI * 2);
        ctx.stroke();
      }

      // frenzy ring
      if (g.activePowerups.has("frenzy")) {
        ctx.strokeStyle = "rgba(255, 100, 100, 0.65)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.pos.x, p.pos.y, p.radius + 4, 0, Math.PI * 2);
        ctx.stroke();
      }

      this.drawPlayerSprite(p, iFlash);

      // facing dot toward velocity direction
      const vx = p.vel.x;
      const vy = p.vel.y;
      const vl = Math.hypot(vx, vy);
      if (vl > 0.0001) {
        const ang = Math.atan2(vy, vx);
        const ex = p.pos.x + Math.cos(ang) * (p.radius + 6);
        const ey = p.pos.y + Math.sin(ang) * (p.radius + 6);
        ctx.fillStyle = "#e6ecff";
        ctx.beginPath();
        ctx.arc(ex, ey, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // orbiters
      if (p.orbiters > 0) {
        const radius = 70;
        for (let i = 0; i < p.orbiters; i++) {
          const a = g.orbiterAngle + (i / p.orbiters) * TAU;
          const ox = p.pos.x + Math.cos(a) * radius;
          const oy = p.pos.y + Math.sin(a) * radius;
          ctx.save();
          ctx.shadowColor = "#cf8bff";
          ctx.shadowBlur = 10;
          ctx.fillStyle = "#cf8bff";
          ctx.beginPath();
          ctx.arc(ox, oy, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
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

  private drawPlayerSprite(p: Player, iFlash: boolean): void {
    const ctx = this.ctx;
    const img = getSprite(getCharacter(p.characterId).spriteKey);
    // Glow aura tinted by player.color
    ctx.save();
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 16;
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.beginPath();
    ctx.arc(p.pos.x, p.pos.y, p.radius + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Sprite (or fallback disc while it loads)
    const sz = Math.max(28, Math.round((p.radius * 2 + 6) / 2) * 2);
    const x = Math.floor(p.pos.x - sz / 2);
    const y = Math.floor(p.pos.y - sz / 2);
    if (img) {
      ctx.drawImage(img, x, y, sz, sz);
      if (iFlash) {
        // Bright overlay during invuln blink.
        ctx.save();
        ctx.globalCompositeOperation = "source-atop";
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.fillRect(x, y, sz, sz);
        ctx.restore();
      }
    } else {
      ctx.fillStyle = iFlash ? "#ffffff" : p.color;
      ctx.beginPath();
      ctx.arc(p.pos.x, p.pos.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawEnemySprite(e: Enemy, flash: boolean): void {
    const ctx = this.ctx;
    const img = getSprite(enemySpriteKey(e.enemyKind));
    const sz = Math.max(20, Math.round((e.radius * 2 + 4) / 2) * 2);
    const x = Math.floor(e.pos.x - sz / 2);
    const y = Math.floor(e.pos.y - sz / 2);
    if (img) {
      ctx.drawImage(img, x, y, sz, sz);
      if (flash) {
        ctx.save();
        ctx.globalCompositeOperation = "source-atop";
        ctx.fillStyle = "rgba(255,255,255,0.92)";
        ctx.fillRect(x, y, sz, sz);
        ctx.restore();
      }
    } else {
      ctx.fillStyle = flash ? "#ffffff" : e.color;
      ctx.beginPath();
      ctx.arc(e.pos.x, e.pos.y, e.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = e.elite ? 3 : 2;
      ctx.strokeStyle = e.elite ? "#fff7c0" : "rgba(0,0,0,0.35)";
      ctx.beginPath();
      ctx.arc(e.pos.x, e.pos.y, e.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  private powerupGlyph(k: string): string {
    switch (k) {
      case "vacuum":
        return "M";
      case "shield":
        return "S";
      case "frenzy":
        return "F";
      case "bomb":
        return "B";
      default:
        return "?";
    }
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
    if (!p) return;

    // top bar background
    const barH = 56;
    ctx.fillStyle = "rgba(8, 11, 22, 0.65)";
    ctx.fillRect(0, 0, W, barH);
    ctx.fillStyle = "rgba(108, 185, 255, 0.18)";
    ctx.fillRect(0, barH - 1, W, 1);

    // Character portrait (left side): sprite over a colored aura disc.
    const portraitX = 26;
    const portraitY = barH / 2;
    const preset = getCharacter(p.characterId);
    ctx.save();
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 10;
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath();
    ctx.arc(portraitX, portraitY, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const portraitImg = getSprite(preset.spriteKey);
    if (portraitImg) {
      const sz = 28;
      ctx.drawImage(portraitImg, portraitX - sz / 2, portraitY - sz / 2, sz, sz);
    }
    ctx.fillStyle = "#e6ecff";
    ctx.font = "bold 11px ui-sans-serif, system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(`${p.nickname}`, portraitX + 22, portraitY - 7);
    ctx.fillStyle = "#8b96b8";
    ctx.font = "10px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText(
      `${preset.displayName} · Lv ${p.level}`,
      portraitX + 22,
      portraitY + 7,
    );

    // HP bar
    const hpX = 150,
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
    const xpX = 150,
      xpY = 32,
      xpW = 220,
      xpH = 10;
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fillRect(xpX, xpY, xpW, xpH);
    ctx.fillStyle = "#5ad1ff";
    ctx.fillRect(xpX, xpY, xpW * Math.min(1, p.xp / p.xpToNext), xpH);
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.strokeRect(xpX + 0.5, xpY + 0.5, xpW, xpH);

    ctx.fillStyle = "#8b96b8";
    ctx.font = "11px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText(
      `${Math.floor(p.xp)} / ${p.xpToNext} XP`,
      xpX + xpW + 8,
      xpY + xpH / 2,
    );

    // timer (centered)
    const t = g.elapsed;
    const mm = Math.floor(t / 60).toString().padStart(2, "0");
    const ss = Math.floor(t % 60).toString().padStart(2, "0");
    ctx.fillStyle = "#e6ecff";
    ctx.font = "bold 22px ui-sans-serif, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${mm}:${ss}`, W / 2, barH / 2);

    // right side stats
    ctx.fillStyle = "#8b96b8";
    ctx.font = "12px ui-sans-serif, system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    const bossIn = Math.max(0, Math.ceil(g.spawner.bossTimer));
    ctx.fillText(
      `Kills ${g.stats?.kills ?? 0}  ·  Enemies ${g.enemies.length}  ·  Boss ${bossIn}s`,
      W - 16,
      barH / 2 - 8,
    );
    // active powerups
    const active = g.activePowerupList();
    if (active.length > 0) {
      const parts = active
        .map((a) => {
          const def = POWERUPS[a.kind];
          return `${def.name} ${a.timeLeft.toFixed(1)}s`;
        })
        .join("   ");
      ctx.fillStyle = "#ffd86b";
      ctx.fillText(parts, W - 16, barH / 2 + 8);
    }

    // game over banner (inline minimal — main.ts shows full panel)
    if (g.state === "gameover") {
      ctx.fillStyle = "rgba(2,4,12,0.45)";
      ctx.fillRect(0, 0, g.worldWidth, g.worldHeight);
    }
  }
}
