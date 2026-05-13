import "./style.css";
import { Game } from "./game";
import { Renderer } from "./render";
import type { Upgrade } from "./upgrades";
import { rarityColor } from "./upgrades";

const canvas = document.getElementById("game") as HTMLCanvasElement;
const ctx = canvas.getContext("2d")!;
const startOverlay = document.getElementById("start")!;
const startButton = document.getElementById("start-button") as HTMLButtonElement;
const overlay = document.getElementById("overlay")!;
const overlayTitle = document.getElementById("overlay-title")!;
const overlaySubtitle = document.getElementById("overlay-subtitle")!;
const overlayChoices = document.getElementById("overlay-choices")!;
const overlayAction = document.getElementById("overlay-action") as HTMLButtonElement;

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
  } else if (s === "paused") {
    showOverlay("Paused", "Press P to resume", null);
  } else if (s === "gameover") {
    showOverlay(
      "Game Over",
      `You survived ${formatTime(game.elapsed)} · Level ${game.player.level}`,
      "Restart (R)",
      () => game.restart(),
    );
  } else if (s === "levelup") {
    // handled via onLevelUp callback
  } else if (s === "menu") {
    overlay.classList.add("hidden");
  }
};

game.onLevelUp = (choices) => {
  showLevelUp(choices);
};

startButton.addEventListener("click", () => {
  startOverlay.classList.add("hidden");
  game.start();
});

function showOverlay(
  title: string,
  subtitle: string,
  actionLabel: string | null,
  onAction?: () => void,
): void {
  overlayChoices.innerHTML = "";
  overlayTitle.textContent = title;
  overlaySubtitle.textContent = subtitle;
  if (actionLabel) {
    overlayAction.textContent = actionLabel;
    overlayAction.classList.remove("hidden");
    overlayAction.onclick = () => {
      if (onAction) onAction();
    };
  } else {
    overlayAction.classList.add("hidden");
    overlayAction.onclick = null;
  }
  overlay.classList.remove("hidden");
}

function showLevelUp(choices: Upgrade[]): void {
  overlayTitle.textContent = `Level Up! (Lv ${game.player.level})`;
  overlaySubtitle.textContent = "Pick an upgrade";
  overlayAction.classList.add("hidden");
  overlayAction.onclick = null;
  overlayChoices.innerHTML = "";
  choices.forEach((u, i) => {
    const btn = document.createElement("button");
    btn.className = "choice";
    btn.style.borderColor = rarityColor(u.rarity);
    btn.innerHTML = `
      <div class="name" style="color:${rarityColor(u.rarity)}">${i + 1}. ${escape(u.name)}</div>
      <div class="desc">${escape(u.desc)}</div>
    `;
    btn.addEventListener("click", () => game.pickUpgrade(u));
    overlayChoices.appendChild(btn);
  });
  overlay.classList.remove("hidden");
}

function escape(s: string): string {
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

function formatTime(t: number): string {
  const mm = Math.floor(t / 60)
    .toString()
    .padStart(2, "0");
  const ss = Math.floor(t % 60)
    .toString()
    .padStart(2, "0");
  return `${mm}:${ss}`;
}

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
