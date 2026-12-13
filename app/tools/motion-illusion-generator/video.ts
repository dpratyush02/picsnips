export async function readClip(
  file: File,
  progress: (percent: number) => void,
) {
  const video = document.createElement("video");
  const url = URL.createObjectURL(file);
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  function wait(event: string, start: () => void) {
    return new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(fail, 10000);
      function cleanup() {
        clearTimeout(timeout);
        video.removeEventListener(event, ready);
        video.removeEventListener("error", fail);
      }
      function ready() {
        cleanup();
        resolve();
      }
      function fail() {
        cleanup();
        reject(new Error("Cannot decode this clip. Try an MP4 or WebM file."));
      }
      video.addEventListener(event, ready);
      video.addEventListener("error", fail);
      start();
    });
  }
  try {
    await wait("loadeddata", () => {
      video.src = url;
    });
    if (!Number.isFinite(video.duration)) {
      await wait("seeked", () => { video.currentTime = 16; });
      await wait("seeked", () => { video.currentTime = 0; });
    }
    const duration = video.duration;
    if (!(duration > 0 && duration <= 15.05))
      throw new Error("Choose a video up to 15 seconds long.");
    const canvas = document.createElement("canvas");
    const scale = 192 / Math.max(video.videoWidth, video.videoHeight);
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    const count = Math.max(1, Math.round(duration * 20));
    const frames: ImageData[] = [];
    for (let i = 0; i < count; i++) {
      if (i)
        await wait("seeked", () => {
          video.currentTime = (i * duration) / count;
        });
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      frames.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
      progress(Math.round((100 * (i + 1)) / count));
    }
    return { frames, duration };
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}
