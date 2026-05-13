import "./style.css";
import { Game } from "./game";
import { Renderer } from "./render";
import type { Upgrade } from "./upgrades";
import { rarityColor } from "./upgrades";
import type { PlayerConfig, StarterBuffId } from "./types";
import { CHARACTERS, PRESET_COLORS, STARTER_BUFFS } from "./characters";
import { loadConfig, loadHighScores, saveConfig } from "./storage";
import { POWERUPS } from "./powerups";
import { spriteUrl } from "./sprites";

const canvas = document.getElementById("game") as HTMLCanvasElement;
const ctx = canvas.getContext("2d")!;
const startOverlay = document.getElementById("start")!;
const startBody = document.getElementById("start-body")!;
const overlay = document.getElementById("overlay")!;
const overlayTitle = document.getElementById("overlay-title")!;
const overlaySubtitle = document.getElementById("overlay-subtitle")!;
const overlayBody = document.getElementById("overlay-body")!;
const overlayChoices = document.getElementById("overlay-choices")!;
const overlayAction = document.getElementById("overlay-action") as HTMLButtonElement;
const overlaySecondary = document.getElementById("overlay-secondary") as HTMLButtonElement;

const DEFAULT_CONFIG: PlayerConfig = {
  characterId: "gunner",
  nickname: "Player",
  color: CHARACTERS[0]!.baseColor,
  starterBuff: "hp",
};

let currentConfig: PlayerConfig = loadConfig() ?? DEFAULT_CONFIG;
// reconcile in case stored characterId disappeared
if (!CHARACTERS.find((c) => c.id === currentConfig.characterId)) {
  currentConfig = { ...DEFAULT_CONFIG };
}

function resizeCanvas(): void {
  const dpr = window.devicePixelRatio || 1;
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (game) game.resize(w, h);
}

window.addEventListener("resize", resizeCanvas);

const game = new Game({
  worldWidth: window.innerWidth,
  worldHeight: window.innerHeight,
});
resizeCanvas();

const renderer = new Renderer(ctx);

game.onStateChange = (s) => {
  if (s === "playing") {
    overlay.classList.add("hidden");
    overlayAction.classList.add("hidden");
    overlaySecondary.classList.add("hidden");
    startOverlay.classList.add("hidden");
  } else if (s === "paused") {
    showSimpleOverlay("Paused", "Press P to resume");
  } else if (s === "gameover") {
    showGameOver();
  } else if (s === "menu") {
    overlay.classList.add("hidden");
  }
};

game.onLevelUp = (choices) => {
  showLevelUp(choices);
};

game.onPowerupPicked = () => {
  // optional: could trigger a flash; rendered ring is enough for now
};

function showSimpleOverlay(title: string, subtitle: string): void {
  overlayTitle.textContent = title;
  overlaySubtitle.textContent = subtitle;
  overlayBody.innerHTML = "";
  overlayChoices.innerHTML = "";
  overlayAction.classList.add("hidden");
  overlaySecondary.classList.add("hidden");
  overlay.classList.remove("hidden");
}

function showLevelUp(choices: Upgrade[]): void {
  overlayTitle.textContent = `Level Up! (Lv ${game.player.level})`;
  overlaySubtitle.textContent = "Pick an upgrade";
  overlayBody.innerHTML = "";
  overlayAction.classList.add("hidden");
  overlaySecondary.classList.add("hidden");
  overlayChoices.innerHTML = "";
  choices.forEach((u, i) => {
    const btn = document.createElement("button");
    btn.className = "choice";
    btn.style.borderColor = rarityColor(u.rarity);
    btn.innerHTML = `
      <div class="name" style="color:${rarityColor(u.rarity)}">${i + 1}. ${esc(u.name)} <span class="rarity">${u.rarity}</span></div>
      <div class="desc">${esc(u.desc)}</div>
    `;
    btn.addEventListener("click", () => game.pickUpgrade(u));
    overlayChoices.appendChild(btn);
  });
  overlay.classList.remove("hidden");
}

function showGameOver(): void {
  const p = game.player;
  const s = game.stats;
  const t = game.elapsed;
  const mm = Math.floor(t / 60).toString().padStart(2, "0");
  const ss = Math.floor(t % 60).toString().padStart(2, "0");
  overlayTitle.textContent = "Game Over";
  overlaySubtitle.textContent = `${esc(p.nickname)} survived ${mm}:${ss} · Level ${p.level}`;
  overlayChoices.innerHTML = "";

  const hs = loadHighScores();
  const myScore = game.lastHighScore;

  const statsHtml = `
    <div class="summary">
      <div class="stat"><div class="k">Time</div><div class="v">${mm}:${ss}</div></div>
      <div class="stat"><div class="k">Level</div><div class="v">${p.level}</div></div>
      <div class="stat"><div class="k">Score</div><div class="v">${myScore?.score ?? 0}</div></div>
      <div class="stat"><div class="k">Kills</div><div class="v">${s.kills}</div></div>
      <div class="stat"><div class="k">Bosses</div><div class="v">${s.bossKills}</div></div>
      <div class="stat"><div class="k">Elites</div><div class="v">${s.eliteKills}</div></div>
      <div class="stat"><div class="k">XP</div><div class="v">${Math.floor(s.xpCollected)}</div></div>
      <div class="stat"><div class="k">Powerups</div><div class="v">${s.powerupsCollected}</div></div>
    </div>
  `;
  const top = hs.slice(0, 5);
  const myIdx = myScore ? hs.findIndex((h) => h.date === myScore.date) : -1;
  const rows = top
    .map((h, i) => {
      const mine = myScore && h.date === myScore.date;
      return `<tr class="${mine ? "me" : ""}">
        <td>${i + 1}</td>
        <td>${esc(h.nickname)}</td>
        <td>${esc(charLabel(h.characterId))}</td>
        <td>Lv ${h.level}</td>
        <td>${fmtSec(h.survivedSec)}</td>
        <td>${h.kills}</td>
        <td class="score">${h.score}</td>
      </tr>`;
    })
    .join("");
  const leaderboardHtml = `
    <div class="leaderboard">
      <div class="leaderboard-title">Top scores ${myIdx >= 0 ? `· you ranked #${myIdx + 1}` : ""}</div>
      <table>
        <thead><tr><th>#</th><th>Name</th><th>Char</th><th>Lv</th><th>Time</th><th>Kills</th><th>Score</th></tr></thead>
        <tbody>${rows || `<tr><td colspan="7" class="empty">No high scores yet</td></tr>`}</tbody>
      </table>
    </div>
  `;
  overlayBody.innerHTML = statsHtml + leaderboardHtml;

  overlayAction.textContent = "Play Again (R)";
  overlayAction.classList.remove("hidden");
  overlayAction.onclick = () => game.restart();
  overlaySecondary.textContent = "Change Character";
  overlaySecondary.classList.remove("hidden");
  overlaySecondary.onclick = () => {
    overlay.classList.add("hidden");
    game.state = "menu";
    showCharacterSelect();
  };
  overlay.classList.remove("hidden");
}

function charLabel(id: string): string {
  return CHARACTERS.find((c) => c.id === id)?.displayName ?? id;
}

function fmtSec(s: number): string {
  const mm = Math.floor(s / 60).toString().padStart(2, "0");
  const ss = Math.floor(s % 60).toString().padStart(2, "0");
  return `${mm}:${ss}`;
}

function showCharacterSelect(): void {
  startOverlay.classList.remove("hidden");
  renderCharacterSelect();
}

function renderCharacterSelect(): void {
  const selectedChar =
    CHARACTERS.find((c) => c.id === currentConfig.characterId) ?? CHARACTERS[0]!;
  const cards = CHARACTERS.map((c) => {
    const sel = c.id === selectedChar.id;
    const url = spriteUrl(c.spriteKey);
    return `
      <button class="char-card${sel ? " selected" : ""}" data-id="${c.id}" style="--char-color:${c.baseColor}">
        <div class="char-portrait" style="--char-color:${c.baseColor}">
          <img class="char-sprite" src="${url}" alt="${esc(c.displayName)}" draggable="false" />
        </div>
        <div class="char-name">${esc(c.displayName)}</div>
        <div class="char-stats">HP ${c.baseHp} · Spd ${c.baseSpeed}</div>
        <div class="char-desc">${esc(c.description)}</div>
      </button>
    `;
  }).join("");
  const colors = PRESET_COLORS.map(
    (col) =>
      `<button class="color-dot${col === currentConfig.color ? " selected" : ""}" data-color="${col}" style="background:${col}" aria-label="${col}"></button>`,
  ).join("");
  const buffs = STARTER_BUFFS.map(
    (b) =>
      `<button class="buff-card${b.id === currentConfig.starterBuff ? " selected" : ""}" data-buff="${b.id}">
        <div class="buff-name">${esc(b.name)}</div>
        <div class="buff-desc">${esc(b.desc)}</div>
      </button>`,
  ).join("");

  startBody.innerHTML = `
    <h1>Rouge Demo</h1>
    <p class="tag">Choose a character, then survive as long as you can.</p>
    <div class="char-grid">${cards}</div>
    <div class="customize">
      <label class="field">
        <span class="field-label">Nickname</span>
        <input id="nickname-input" class="text-input" type="text" maxlength="14" value="${esc(currentConfig.nickname)}" />
      </label>
      <div class="field">
        <span class="field-label">Color</span>
        <div class="color-row">${colors}</div>
      </div>
      <div class="field">
        <span class="field-label">Starter Boost</span>
        <div class="buff-grid">${buffs}</div>
      </div>
    </div>
    <div class="actions-row">
      <button id="begin-run" class="action">Begin Run</button>
      <button id="show-help" class="ghost">How to Play</button>
    </div>
    <div id="help-body" class="hidden help">
      <ul class="controls">
        <li><b>WASD / Arrows</b> — Move</li>
        <li><b>Auto-fire</b> — at the nearest enemy</li>
        <li><b>P / Esc</b> — Pause</li>
        <li><b>R</b> — Restart on game over</li>
        <li><b>1/2/3</b> — Quick pick upgrade</li>
      </ul>
      <ul class="controls">
        <li><b style="color:${POWERUPS.vacuum.color}">M Vacuum</b> — pull all XP</li>
        <li><b style="color:${POWERUPS.shield.color}">S Shield</b> — ${POWERUPS.shield.duration}s invuln</li>
        <li><b style="color:${POWERUPS.frenzy.color}">F Frenzy</b> — ${POWERUPS.frenzy.duration}s rapid fire</li>
        <li><b style="color:${POWERUPS.bomb.color}">B Bomb</b> — clear screen</li>
      </ul>
    </div>
  `;

  // wire interactions
  for (const btn of startBody.querySelectorAll<HTMLButtonElement>(".char-card")) {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id!;
      currentConfig.characterId = id;
      const c = CHARACTERS.find((cc) => cc.id === id);
      if (c && !PRESET_COLORS.includes(currentConfig.color)) {
        currentConfig.color = c.baseColor;
      }
      renderCharacterSelect();
    });
  }
  for (const btn of startBody.querySelectorAll<HTMLButtonElement>(".color-dot")) {
    btn.addEventListener("click", () => {
      currentConfig.color = btn.dataset.color!;
      renderCharacterSelect();
    });
  }
  for (const btn of startBody.querySelectorAll<HTMLButtonElement>(".buff-card")) {
    btn.addEventListener("click", () => {
      currentConfig.starterBuff = btn.dataset.buff as StarterBuffId;
      renderCharacterSelect();
    });
  }
  const nameInput = startBody.querySelector<HTMLInputElement>("#nickname-input");
  if (nameInput) {
    nameInput.addEventListener("input", () => {
      const v = nameInput.value.trim();
      currentConfig.nickname = v.length === 0 ? "Player" : v;
    });
  }
  const beginBtn = startBody.querySelector<HTMLButtonElement>("#begin-run");
  beginBtn?.addEventListener("click", () => {
    // normalize nickname
    if (!currentConfig.nickname || currentConfig.nickname.trim() === "") {
      currentConfig.nickname = "Player";
    }
    saveConfig(currentConfig);
    startOverlay.classList.add("hidden");
    game.start({ ...currentConfig });
  });
  const helpBtn = startBody.querySelector<HTMLButtonElement>("#show-help");
  const helpBody = startBody.querySelector<HTMLElement>("#help-body");
  helpBtn?.addEventListener("click", () => {
    helpBody?.classList.toggle("hidden");
  });
}

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => {
    switch (c) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      case "'":
        return "&#39;";
      default:
        return c;
    }
  });
}

// initial menu
showCharacterSelect();

let lastTime = performance.now();
function frame(now: number): void {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  game.update(dt);
  renderer.draw(game);
  requestAnimationFrame(frame);
}
requestAnimationFrame((t) => {
  lastTime = t;
  requestAnimationFrame(frame);
});
