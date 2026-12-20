import { H, SENSITIVITY } from "../shared/config.js";
import { relativeCursor, sensitivity } from "../shared/cursor.js";
export function pointer(canvas, socket, getPaddle, setTarget) {
  const banner = document.querySelector("#capture");
  const sliders = document.querySelectorAll(".sensitivity");
  let speed = sensitivity(localStorage.sensitivity);
  function sync() {
    for (const el of sliders) {
      Object.assign(el, {
        min: SENSITIVITY.min,
        max: SENSITIVITY.max,
        step: SENSITIVITY.step,
        value: speed,
      });
      el.nextElementSibling.textContent = speed.toFixed(1) + "×";
    }
  }
  sync();
  for (const el of sliders)
    el.oninput = () => {
      speed = sensitivity(el.value);
      localStorage.sensitivity = String(speed);
      sync();
    };
  let started = false,
    position,
    phase,
    returning = false,
    failed = false,
    requesting = false;
  let fallback = typeof canvas.requestPointerLock !== "function";
  const locked = () => document.pointerLockElement === canvas;
  const active = () => ["start", "count", "play", "break"].includes(phase);
  function refresh() {
    canvas.classList.toggle("absolute", fallback && active());
    banner.hidden =
      !active() || locked() || (fallback && (phase !== "start" || started));
    banner.textContent = failed
      ? "Nie udało się przejąć myszy. Kliknij ponownie"
      : phase === "start"
        ? "Kliknij, aby zacząć"
        : returning
          ? "Kliknij, aby wrócić do gry"
          : "Kliknij, aby przejąć mysz";
  }
  function pause(value) {
    if (socket.connected) socket.emit("mousePause", value);
  }
  function error() {
    requesting = false;
    if (!locked()) {
      failed = true;
      refresh();
    }
  }
  document.addEventListener("pointerlockerror", error);
  document.addEventListener("pointerlockchange", () => {
    requesting = false;
    failed = false;
    const p = getPaddle();
    if (locked()) {
      if (!active() || !p) {
        document.exitPointerLock();
        return;
      }
      position = { x: p.x, y: p.y };
      setTarget(position);
      pause(false);
    } else if (active()) {
      returning = true;
      position = null;
      setTarget(null);
      pause(true);
    }
    refresh();
  });
  async function request() {
    if (requesting) return;
    requesting = true;
    failed = false;
    try {
      let result;
      try {
        result = canvas.requestPointerLock({ unadjustedMovement: true });
        if (result?.then) {
          await result;
          return;
        }
      } catch (e) {
        if (e.name !== "NotSupportedError") throw e;
      }
      await canvas.requestPointerLock();
    } catch (e) {
      if (e.name === "NotSupportedError") {
        fallback = true;
        pause(false);
      }
      error();
    }
  }
  return {
    reset(point) {
      position = { ...point };
    },
    update(next) {
      if (next !== "start") started = false;
      phase = next;
      if (next === "replay") {
        refresh();
        return;
      }
      if (!active()) {
        if (locked()) document.exitPointerLock();
        position = null;
        returning = failed = requesting = false;
      }
      refresh();
    },
    capture() {
      if (!active()) return true;
      if (phase === "start") {
        started = true;
        socket.emit("start");
        refresh();
      }
      if (fallback || locked()) return false;
      request();
      return true;
    },
    absolute: () => fallback && active(),
    move(e) {
      if (!locked() || !position || !active()) return;
      position = relativeCursor(
        getPaddle(),
        position,
        e,
        canvas.getBoundingClientRect(),
        speed,
      );
      setTarget(position);
    },
  };
}
