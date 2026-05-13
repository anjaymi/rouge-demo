export class Input {
  private keys = new Set<string>();
  pausePressed = false;
  restartPressed = false;
  startPressed = false;
  digitPressed: number | null = null;

  constructor() {
    window.addEventListener("keydown", (e) => {
      const k = e.key.toLowerCase();
      this.keys.add(k);
      if (k === "p" || k === "escape") this.pausePressed = true;
      if (k === "r") this.restartPressed = true;
      if (k === " " || k === "enter") this.startPressed = true;
      if (k >= "1" && k <= "9") this.digitPressed = parseInt(k, 10);
      // prevent page scroll on arrows / space
      if (
        ["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)
      ) {
        e.preventDefault();
      }
    });
    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.key.toLowerCase());
    });
    window.addEventListener("blur", () => this.keys.clear());
  }

  consumePause(): boolean {
    const p = this.pausePressed;
    this.pausePressed = false;
    return p;
  }

  consumeRestart(): boolean {
    const r = this.restartPressed;
    this.restartPressed = false;
    return r;
  }

  consumeStart(): boolean {
    const s = this.startPressed;
    this.startPressed = false;
    return s;
  }

  consumeDigit(): number | null {
    const d = this.digitPressed;
    this.digitPressed = null;
    return d;
  }

  axis(): { x: number; y: number } {
    let x = 0;
    let y = 0;
    if (this.keys.has("a") || this.keys.has("arrowleft")) x -= 1;
    if (this.keys.has("d") || this.keys.has("arrowright")) x += 1;
    if (this.keys.has("w") || this.keys.has("arrowup")) y -= 1;
    if (this.keys.has("s") || this.keys.has("arrowdown")) y += 1;
    const l = Math.hypot(x, y);
    if (l > 0) {
      x /= l;
      y /= l;
    }
    return { x, y };
  }
}
