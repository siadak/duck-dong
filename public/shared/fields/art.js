export function art(c) {
  function box(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function oval(x, y, w, h, color) {
    for (let j = -h; j <= h; j++) {
      const r = Math.round(w * Math.sqrt(1 - (j / h) ** 2));
      box(x - r, y + j, 2 * r + 1, 1, color);
    }
  }
  function ring(x, y, w, h, color) {
    for (let i = 0; i < 100; i++) {
      const a = i * 0.063;
      box(x + w * Math.sin(a), y + h * Math.cos(a), 2, 1, color);
    }
  }
  function sprite(rows, x, y, colors, k = 2) {
    rows.split("/").forEach((row, j) =>
      [...row].forEach((v, i) => {
        if (colors[v]) box(x + k * i, y + k * j, k, k, colors[v]);
      }),
    );
  }
  return { box, oval, ring, sprite };
}
