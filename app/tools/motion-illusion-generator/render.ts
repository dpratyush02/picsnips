export const palettes = {
  Confetti: ["#ff774d", "#fa4769", "#ffce57", "#7964ff", "#47d6e3", "#4271ff"],
  Lagoon: ["#25baa5", "#85fff4", "#2466ae", "#4fa3df"],
  Mono: ["#666", "#aaa", "#eee", "#fff"],
};

export function texture(name: keyof typeof palettes) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 720;
  const c = tile.getContext("2d")!;
  c.fillStyle = "#11121c";
  c.fillRect(0, 0, 720, 720);
  const colors = palettes[name];
  let seed = 42;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 19000; i++) {
    const x = random() * 720,
      y = random() * 720,
      angle = random() * Math.PI;
    c.fillStyle = colors[i % colors.length];
    for (const dx of [0, x < 10 ? 720 : -720]) {
      if (dx && x > 10 && x < 710) continue;
      c.setTransform(
        Math.cos(angle),
        Math.sin(angle),
        -Math.sin(angle),
        Math.cos(angle),
        x + dx,
        y,
      );
      c.fillRect(-6, -1.5, 12, 3);
    }
  }
  return tile;
}

export function draw(
  c: CanvasRenderingContext2D,
  tile: HTMLCanvasElement,
  time: number,
  dog: boolean,
  size: number,
  right: boolean,
) {
  const offset = Math.round(time * 260) * (right ? 1 : -1);
  function paint(x: number) {
    const start = ((x % 720) + 720) % 720;
    c.drawImage(tile, start, 0);
    c.drawImage(tile, start - 720, 0);
  }
  paint(-offset);
  const t = time * Math.PI * 3;
  c.save();
  c.beginPath();
  c.translate(360, 360 + 10 * Math.cos(2 * t));
  c.scale(((right ? 1 : -1) * size) / 100, size / 100);
  function oval(x: number, y: number, w: number, h = w) {
    c.moveTo(x + w, y);
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  }
  function limb(x: number, y: number, a: number, length: number, r: number) {
    c.save();
    c.translate(x, y);
    c.rotate(-a);
    c.rect(-r, 0, 2 * r, length);
    oval(0, 0, r);
    oval(0, length, r);
    c.restore();
    return [x + length * Math.sin(a), y + length * Math.cos(a)];
  }
  if (dog) {
    oval(0, -10, 155, 66);
    oval(147, -73, 55, 54);
    oval(191, -61, 45, 22);
    oval(115, -114, 19, 38);
    limb(-126, -28, -2.2 + 0.3 * Math.sin(t), 115, 15);
  } else {
    oval(50, -186, 55, 61);
    oval(96, -178, 15, 12);
    limb(0, 49, Math.PI - 0.21, 166, 43);
  }
  for (const side of [-1, 1]) {
    const swing = side * Math.cos(t);
    if (dog) {
      for (const hip of [-105, 103]) {
        const [x, y] = limb(hip, 8, 0.85 * swing * Math.sign(hip), 75, 21);
        limb(x, y, 0.95 * swing * Math.sign(hip) - 0.3, 79, 14);
      }
    } else {
      const [x, y] = limb(0, 45, 0.32 + 0.96 * swing, 95, 26);
      const [u, v] = limb(
        x,
        y,
        -0.63 + 0.94 * side * Math.cos(t - 0.78),
        95,
        17,
      );
      limb(u, v, 1.35 - 0.48 * swing, 36, 14);
      const [a, b] = limb(29, -87, -0.25 - 1.05 * swing, 79, 18);
      limb(a, b, 1.34 - 0.96 * swing, 73, 14);
    }
  }
  c.clip();
  c.resetTransform();
  c.translate(0, 720);
  c.scale(1, -1);
  paint(offset + 360);
  c.restore();
}
