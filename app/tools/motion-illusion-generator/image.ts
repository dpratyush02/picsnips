export async function readImage(file: File) {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = 192 / Math.max(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const values = [];
    let transparent = 0;
    for (let i = 0; i < pixels.data.length; i += 4) {
      const [r, g, b, a] = pixels.data.subarray(i, i + 4);
      if (a < 128) transparent++;
      else values.push(Math.round(0.299 * r + 0.587 * g + 0.114 * b));
    }
    if (!values.length) throw Error("This image is fully transparent.");
    values.sort((a, b) => a - b);
    return {
      pixels,
      alpha: transparent > values.length * 0.02,
      threshold: Math.floor((values[0] + values[values.length - 1]) / 2),
    };
  } finally {
    bitmap.close();
  }
}

export function silhouette(
  { width, height, data }: ImageData,
  mode: string,
  threshold: number,
) {
  const path = new Path2D();
  const preview = document.createElement("canvas");
  preview.width = width;
  preview.height = height;
  const ctx = preview.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "black";
  let area = 0;
  for (let y = 0; y < height; y++) {
    let start = -1;
    for (let x = 0; x <= width; x++) {
      const i = (y * width + x) * 4;
      const light = Math.round(
        data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114,
      );
      const inside =
        x < width &&
        data[i + 3] >= 128 &&
        (mode === "Transparency" ||
          (mode === "Dark areas" ? light <= threshold : light > threshold));
      if (inside && start < 0) start = x;
      if (!inside && start >= 0) {
        area += x - start;
        ctx.fillRect(start, y, x - start, 1);
        path.rect(
          (start - width / 2) * 2.5,
          (y - height / 2) * 2.5,
          (x - start) * 2.5,
          2.5,
        );
        start = -1;
      }
    }
  }
  return { path, preview, area };
}
