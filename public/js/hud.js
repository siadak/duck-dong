import { spectatorOnly } from "./device.js";
import { WIDTH, HEIGHT as STANDARD_HEIGHT } from "../shared/config.js";
export const hud = document.querySelector("#hud").getContext("2d");
const board = document.querySelector("#board");
let ratio = 0;
export function resize() {
  const HEIGHT = board.height;
  ratio = window.devicePixelRatio || 1;
  const main = document.querySelector("main");
  const available = innerWidth - 16;
  const setWidth = (w) =>
    main.style.setProperty("--board-width", Math.max(1, Math.floor(w)) + "px");
  if (spectatorOnly) {
    setWidth(available);
    syncCanvas();
    return;
  }
  let scale = Math.floor(Math.min(available / WIDTH, innerHeight / HEIGHT));
  while (scale >= 2) {
    setWidth(scale * WIDTH);
    if (main.offsetHeight <= innerHeight) break;
    scale--;
  }
  if (scale === 1 && HEIGHT > STANDARD_HEIGHT) {
    setWidth(WIDTH);
    if (main.offsetHeight <= innerHeight) return syncCanvas();
  }
  if (scale < 2) {
    let width = Math.min(
      available,
      WIDTH * 2 - 1,
      (innerHeight * WIDTH) / HEIGHT,
    );
    setWidth(width);
    for (let i = 0; i < 3 && main.offsetHeight > innerHeight; i++) {
      width *= innerHeight / main.offsetHeight;
      setWidth(width);
    }
  }
  syncCanvas();
}
function syncCanvas() {
  const box = board.getBoundingClientRect();
  hud.canvas.width = Math.round(box.width * ratio);
  hud.canvas.height = Math.round(box.height * ratio);
  hud.imageSmoothingEnabled = false;
}
window.addEventListener("resize", resize);
new ResizeObserver(syncCanvas).observe(board);
resize();
document.fonts.ready.then(resize);
export function beginFrame() {
  if (ratio !== devicePixelRatio) resize();
  hud.clearRect(0, 0, hud.canvas.width, hud.canvas.height);
}
export function label(value, x, y, size, color, max = 185) {
  const k = hud.canvas.width / WIDTH;
  let px = Math.max(8, Math.round((size * k) / 8) * 8);
  let text = String(value);
  const limit = Math.floor(max * k);
  hud.font = px + 'px "Press Start 2P",monospace';
  while (px > 8 && hud.measureText(text).width > limit) {
    px -= 8;
    hud.font = px + 'px "Press Start 2P",monospace';
  }
  if (hud.measureText(text).width > limit) {
    let n = text.length;
    while (n && hud.measureText(text.slice(0, n) + "…").width > limit) n--;
    text = text.slice(0, n) + "…";
  }
  hud.fillStyle = color;
  hud.textAlign = "left";
  hud.fillText(
    text,
    Math.round(x * k - hud.measureText(text).width / 2),
    Math.round(y * k),
  );
}
const full = document.querySelector("#fullscreen");
full.hidden = !document.fullscreenEnabled;
async function toggleScreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    full.title = "Pełny ekran niedostępny";
  }
}
document.addEventListener("fullscreenchange", () => {
  full.title = document.fullscreenElement
    ? "Opuść pełny ekran (F)"
    : "Pełny ekran (F)";
  full.setAttribute("aria-pressed", String(!!document.fullscreenElement));
  requestAnimationFrame(resize);
});
full.onclick = toggleScreen;
document.addEventListener("keydown", (event) => {
  if (
    event.code === "KeyF" &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.metaKey &&
    !event.repeat &&
    !event.target.matches("input,textarea,select,[contenteditable]") &&
    !full.hidden
  )
    toggleScreen();
});
