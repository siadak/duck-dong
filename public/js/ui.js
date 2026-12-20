const icons = {
  flag: "111111/111111/111111/100000/100000/100000",
  bolt: "00110/01100/11111/00110/01100/01000",
  box: "01010/11111/00100/11111/11111",
  fullscreen:
    "11100111/10000001/10000001/00000000/00000000/10000001/10000001/11100111",
  music:
    "00111111/00100001/00100001/00100001/01100011/11100111/11000110/00000000",
  sound:
    "00010010/00110001/11110101/11110101/11110101/00110001/00010010/00000000",
  help: "01111100/11000110/00000110/00011100/00110000/00000000/00110000/00110000",
  owner:
    "000010000/100111001/110111011/111111111/011111110/000000000/011111110",
  admin: "0011100/1111111/1111111/1111111/0111110/0011100/0001000",
  mod: "01110000/11011000/11011000/01111000/00001100/00000110/00000011/00000010",
  gear: "00011000/01111110/11111111/11100111/11100111/11111111/01111110/00011000",
  lock: "00111100/01100110/01100110/11111111/11100111/11100111/11111111/11111111",
  ping: "00000011/00000011/00011011/00011011/11011011/11011011",
  close:
    "11000011/01100110/00111100/00011000/00011000/00111100/01100110/11000011",
};
export function icon(name, color = "#50ecd7") {
  const c = document.createElement("canvas"),
    rows = icons[name].split("/");
  c.className = "glyph";
  c.width = rows[0].length;
  c.height = rows.length;
  c.setAttribute("aria-hidden", "true");
  const ctx = c.getContext("2d");
  ctx.fillStyle = color;
  rows.forEach((row, y) =>
    [...row].forEach((v, x) => {
      if (v === "1") ctx.fillRect(x, y, 1, 1);
    }),
  );
  return c;
}
const hints = {
  level: "Trudniejszy bot reaguje szybciej i celniej odbija.",
  special:
    "W singlu moc jest wspólna. W deblu każda drużyna banuje jedną moc. Czterech graczy losuje różne ulti.",
  pickups:
    "Szansa na znajdźkę w wymianie wynosi 0, 25, 50, 75 lub 100%. CHAOS daje dwie naraz.",
  rounds:
    "Wybierz pulę rund. Losowe ustala trzy na mecz, a pusta lista wyłącza rundy.",
  frequency:
    "Po punkcie szansa wynosi 12, 25, 40 lub 60%. Tylko CHAOS dopuszcza kolejne rundy specjalne i piłkę meczową.",
  wall: "Mur i skupiska bloczków na zmianę. Po sekundzie migania piłka może je rozbić.",
  advantage:
    "Po osiągnięciu limitu trzeba prowadzić dwoma punktami. Gra może trwać bez limitu.",
  limit:
    "Ile punktów potrzeba do wygranej. W Królu każde przewinienie daje rywalowi punkt.",
  cupName: "Nazwa widoczna dla uczestników i widzów.",
  capacity: "Limit zapisów od 4 do 32 osób. Start od trzech graczy.",
  cupFormat:
    "Auto dobiera ligę do czterech osób, potem grupy i drabinkę. Eliminacja od razu tworzy drabinkę.",
  series: "BO1 to jedna wygrana, BO3 to dwie. Dotyczy też meczu o brąz.",
  finalSeries: "Tylko w finale. BO5 wymaga trzech wygranych.",
  sensitivity:
    "Czułość ruchu po przejęciu myszy. Zmiana zapisuje się na tym urządzeniu.",
  fieldEffects:
    "Animacje boiska i efekty po golu. Wyłączenie pozostawia statyczne tło.",
  emoteSetting: "Ukrywa emotki innych osób i wycisza ich dźwięk.",
  duck: "Wybierz wygląd kaczki.",
  hat: "Dodatek nakładany na kaczkę.",
  badge: "Odznaka widoczna obok kaczki.",
};
export function hint(node, text) {
  node.dataset.tip = text;
  node.setAttribute("aria-label", text);
  return node;
}
export function audioIcon(button, on) {
  const label =
    (button.id === "music" ? "Muzyka" : "Dźwięki") + (on ? " wł." : " wył.");
  button.replaceChildren(icon(button.id, on ? "#50ecd7" : "#c3bad9"));
  button.setAttribute("aria-pressed", on);
  hint(button, label);
}
export function initUI() {
  const $ = (s) => document.querySelector(s),
    tip = document.createElement("div");
  tip.id = "tip";
  tip.setAttribute("role", "tooltip");
  tip.hidden = true;
  document.body.append(tip);

  function hide() {
    tip.hidden = true;
  }
  function show(a) {
    const r = a.getBoundingClientRect();
    tip.textContent = a.dataset.tip;
    tip.hidden = false;
    tip.style.left =
      Math.max(
        6,
        Math.min(
          innerWidth - tip.offsetWidth - 6,
          r.x + r.width / 2 - tip.offsetWidth / 2,
        ),
      ) + "px";
    tip.style.top =
      (r.bottom + tip.offsetHeight + 12 < innerHeight
        ? r.bottom + 7
        : Math.max(4, r.top - tip.offsetHeight - 7)) + "px";
  }
  document.addEventListener("pointerover", (e) => {
    const a = e.target.closest("[data-tip]");
    if (a) show(a);
    else hide();
  });
  document.addEventListener("focusin", (e) =>
    e.target.dataset.tip ? show(e.target) : hide(),
  );
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-tip]");
    if (a?.classList.contains("question")) {
      e.preventDefault();
      show(a);
    } else hide();
  });
  document.addEventListener("scroll", hide, true);
  window.addEventListener("resize", hide);
  for (const label of document.querySelectorAll("#setup label,#editor label")) {
    const field = label.querySelector("input,select");
    if (!field) continue;
    const text = hints[field.id || field.name || label.id || field.className];
    if (!text) continue;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "question";
    b.append(icon("help"));
    label.append(hint(b, text));
  }
  const full = $("#fullscreen");
  full.append(icon("fullscreen"));
  hint(full, "Pełny ekran (F)");
  const panels = [
    ["#setup", ".back"],
    ["#records", ".back"],
    ["#editor", ".back"],
    ["#cup", "#cupExit"],
    ["#room", "#exitRoom"],
    ["article", "#home"],
  ];
  function closeButton(root, fn) {
    const b = document.createElement("button");
    b.setAttribute("aria-label", "Zamknij");
    b.type = "button";
    b.className = "dismiss";
    b.append(icon("close"));
    b.onclick = fn;
    if (root.matches("#guide,#cup")) root.prepend(b);
    else root.append(b);
    return b;
  }
  for (const [selector, action] of panels) {
    const root = $(selector);
    closeButton(root, () => root.querySelector(action).click());
  }
  for (const d of document.querySelectorAll("dialog")) {
    const add = () => {
      if (d.open && !d.querySelector(".dismiss"))
        closeButton(d, () => d.close());
    };
    new MutationObserver(add).observe(d, {
      attributes: true,
      attributeFilter: ["open"],
      childList: true,
    });
  }
  document.addEventListener("keydown", (e) => {
    if (
      e.key !== "Escape" ||
      e.repeat ||
      $("dialog[open]") ||
      document.pointerLockElement
    )
      return;
    hide();
    for (const [selector] of panels) {
      const root = $(selector);
      if (root.hidden) continue;
      if (selector === "article" && $("#summary").hidden) return;
      root.querySelector(".dismiss").click();
      return;
    }
  });
}
