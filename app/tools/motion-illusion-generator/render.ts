export const palettes = {
  Confetti: ["#ff774d", "#fa4769", "#ffce57", "#7964ff", "#47d6e3", "#4271ff"],
  Lagoon: ["#25baa5", "#85fff4", "#2466ae", "#4fa3df"],
  Mono: ["#666", "#aaa", "#eee", "#fff"],
  Bubbles: ["#4763ff", "#64dfff", "#ccbcff", "#fafaff"],
  Pixels: ["#c2fc58", "#16c697", "#6370fa", "#ffb735"],
  Sparks: ["#ff486f", "#ff8b35", "#ffe072", "#fcbeea"],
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
      if (name === "Bubbles") {
        c.beginPath();
        c.arc(0, 0, 3.3, 0, Math.PI * 2);
        c.fill();
      } else if (name === "Pixels") {
        c.setTransform(1, 0, 0, 1, x + dx, y);
        c.fillRect(-3, -3, 6, 6);
      } else if (name === "Sparks") {
        c.fillRect(-5, -1, 10, 2);
        c.fillRect(-1, -5, 2, 10);
      } else {
        c.fillRect(-6, -1.5, 12, 3);
      }
    }
  }
  return tile;
}

export const shapes = {
  "Beating heart": "M0 205 C-390 -70 -130 -290 0 -130 C130 -290 390 -70 0 205Z",
  "Spinning star":
    "M0 -235 L54 -75 224 -73 88 29 138 190 0 93 -138 190 -88 29 -224 -73 -54 -75Z",
  "Swimming fish": "M-125 0 Q35 -200 235 0 Q35 200 -125 0 L-226 99 -226 -99Z",
  Butterfly:
    "M0 -35 C-330 -390 -255 40 -104 15 C-280 161 -45 250 0 42 C45 250 280 161 104 15 C255 40 330 -390 0 -35Z",
  "Flying rocket":
    "M245 0 Q130 -100 -50 -65 L-165 -150 -125 -42 -230 0 -125 42 -165 150 -50 65 Q130 100 245 0Z",
};

export function draw(
  c: CanvasRenderingContext2D,
  tile: HTMLCanvasElement,
  time: number,
  subject: string,
  size: number,
  right: boolean,
  mask?: Path2D,
) {
  const dog = subject === "Running dog";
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
  if (mask) {
    const pulse = Math.sin(t);
    if (subject === "Spinning star") c.rotate(time * 1.4);
    if (subject === "Butterfly") c.scale(0.72 + 0.28 * pulse, 1);
    if (subject === "Swimming fish") c.rotate(0.14 * pulse);
    if (subject === "Flying rocket") c.translate(25 * pulse, 0);
    if (subject === "Beating heart")
      c.scale(1 + 0.12 * pulse, 1 + 0.12 * pulse);
    c.clip(mask);
  } else {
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
  }
  c.resetTransform();
  c.translate(0, 720);
  c.scale(1, -1);
  paint(offset + 360);
  c.restore();
}
