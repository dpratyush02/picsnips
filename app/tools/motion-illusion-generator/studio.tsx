"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Pause, Play } from "lucide-react";
import { draw, palettes, texture, shapes } from "./render";
import { readImage, silhouette } from "./image";
import { readClip } from "./video";

export default function Studio() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const clock = useRef(0);
  const [playing, play] = useState(true);
  const [subject, setSubject] = useState("Running child");
  const [image, setImage] = useState<ImageData>();
  const [clip, setClip] = useState<Awaited<ReturnType<typeof readClip>>>();
  const [progress, setProgress] = useState(0);
  const video = subject === "My video" ? clip : undefined;
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState("Dark areas");
  const [threshold, setThreshold] = useState(128);
  const preview = useRef<HTMLCanvasElement>(null);
  const custom = useMemo(
    () =>
      video
        ? silhouette(video.frames[0], mode, threshold)
        : image && subject === "My image"
          ? silhouette(image, mode, threshold)
          : undefined,
    [image, subject, mode, threshold, video],
  );
  useEffect(() => {
    if (custom)
      preview.current?.getContext("2d")?.drawImage(custom.preview, 0, 0);
  }, [custom]);
  async function upload(file: File) {
    setLoading(true);
    setError("");
    setProgress(0);
    try {
      if (
        file.type.startsWith("video/") ||
        /\.(mp4|webm|mov|m4v)$/i.test(file.name)
      ) {
        const result = await readClip(file, setProgress);
        clock.current = 0;
        setClip(result);
        setSubject("My video");
        setMode("Dark areas");
        setThreshold(128);
        play(true);
        return;
      }
      const result = await readImage(file);
      setImage(result.pixels);
      setMode(result.alpha ? "Transparency" : "Dark areas");
      setThreshold(result.threshold);
      setSubject("My image");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Choose a readable image or short clip.",
      );
    } finally {
      setLoading(false);
    }
  }
  const [pattern, setPattern] = useState<keyof typeof palettes>("Confetti");
  const [direction, setDirection] = useState("Right");
  const [size, setSize] = useState(100);
  const [speed, setSpeed] = useState(1);
  const [duration, setDuration] = useState(6);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const cancel = useRef<() => void>(() => {});
  useEffect(() => () => cancel.current(), []);
  useEffect(() => {
    const ctx = canvas.current!.getContext("2d")!;
    const tile = texture(pattern);
    let lastIndex = -1;
    let mask =
      custom?.path ??
      (Object.hasOwn(shapes, subject)
        ? new Path2D(shapes[subject as keyof typeof shapes])
        : undefined);
    let previous = performance.now(),
      frame = 0;
    function tick(now: number) {
      if (playing || busy) {
        const elapsed = Math.max(0, Math.min(now - previous, 100));
        clock.current += (elapsed * speed) / 1000;
        frame = requestAnimationFrame(tick);
      }
      previous = now;
      if (video) {
        const index = Math.floor(
          ((clock.current % video.duration) / video.duration) *
            video.frames.length,
        );
        if (index !== lastIndex) {
          const current = silhouette(video.frames[index], mode, threshold);
          mask = current.path;
          preview.current?.getContext("2d")?.drawImage(current.preview, 0, 0);
          lastIndex = index;
        }
      }
      draw(
        ctx,
        tile,
        clock.current,
        subject,
        size,
        direction === "Right",
        mask,
      );
    }
    tick(previous);
    return () => cancelAnimationFrame(frame);
  }, [
    playing,
    busy,
    pattern,
    subject,
    size,
    speed,
    direction,
    custom,
    video,
    mode,
    threshold,
  ]);

  function record() {
    setError("");
    let stream: MediaStream | undefined;
    try {
      const mimeType = [
        "video/mp4;codecs=avc1.42E01F",
        "video/webm;codecs=vp8",
        "video/webm",
        "video/mp4",
      ].find((type) => MediaRecorder.isTypeSupported(type));
      if (!mimeType) throw Error();
      stream = canvas.current!.captureStream(30);
      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 8000000,
      });
      const chunks: Blob[] = [];
      function clean() {
        clearTimeout(timer);
        document.removeEventListener("visibilitychange", interrupt);
        stream?.getTracks().forEach((track) => track.stop());
        cancel.current = () => {};
      }
      function abort() {
        recorder.onstop = null;
        if (recorder.state !== "inactive") recorder.stop();
        clean();
      }
      function interrupt() {
        abort();
        setBusy(false);
        setError("Recording interrupted. Keep this tab visible and try again.");
      }
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      recorder.onerror = interrupt;
      recorder.onstop = () => {
        clean();
        setBusy(false);
        if (!chunks.length)
          return setError("No video captured. Try another browser.");
        const link = document.createElement("a");
        link.href = URL.createObjectURL(new Blob(chunks, { type: mimeType }));
        link.download = `picsnips-illusion.${mimeType.includes("mp4") ? "mp4" : "webm"}`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      };
      if (video) clock.current = 0;
      recorder.start();
      cancel.current = abort;
      document.addEventListener("visibilitychange", interrupt);
      const timer = window.setTimeout(() => {
        if (recorder.state !== "inactive") recorder.stop();
      }, duration * 1000);
      setBusy(true);
    } catch {
      stream?.getTracks().forEach((track) => track.stop());
      setError(
        "Video recording is unavailable. Try a recent version of Chrome or Safari.",
      );
    }
  }

  const select = "mt-2 w-full rounded-xl border bg-background px-3 py-3";
  return (
    <div className="grid items-start gap-6 md:grid-cols-[1.3fr_1fr]">
      <button
        disabled={busy}
        onClick={() => play(!playing)}
        className="group relative overflow-hidden rounded-2xl"
        aria-label={playing ? "Pause preview" : "Play preview"}
      >
        <canvas
          ref={canvas}
          width={720}
          height={720}
          className="block w-full"
        />
        <span className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full bg-black/85 px-4 py-2 text-sm text-white">
          {playing || busy ? <Pause size={15} /> : <Play size={15} />}
          {busy ? "Recording…" : playing ? "Pause" : "Play"}
        </span>
      </button>
      <fieldset
        disabled={busy || loading}
        className="grid min-w-0 gap-5 rounded-2xl border bg-card p-6 text-sm font-medium"
      >
        <label>
          Subject
          <select
            className={select}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          >
            <option>Running child</option>
            <option>Running dog</option>
            {Object.keys(shapes).map((name) => (
              <option key={name}>{name}</option>
            ))}
            {image && <option>My image</option>}
            {clip && <option>My video</option>}
          </select>
        </label>
        <label className="relative cursor-pointer rounded-xl border border-dashed p-3 text-center focus-within:ring-2">
          {loading
            ? `Preparing media… ${progress}%`
            : "+ Upload image or short video"}
          <input
            type="file"
            accept="image/*,video/*"
            className="absolute inset-0 w-full cursor-pointer opacity-0"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void upload(file);
            }}
          />
          <span className="block text-xs text-muted-foreground">
            Use a transparent PNG or a high-contrast clip up to 15 seconds.
            Files stay on your device.
          </span>
        </label>
        {custom && (
          <div className="grid grid-cols-[80px_1fr] items-center gap-3">
            <canvas
              aria-label="Silhouette preview"
              className="max-h-20 w-full rounded border bg-white object-contain"
              ref={preview}
              width={custom.preview.width}
              height={custom.preview.height}
            />
            <label>
              Hide the black shape
              <select
                className={select}
                value={mode}
                onChange={(e) => setMode(e.target.value)}
              >
                <option>Dark areas</option>
                <option>Light areas</option>
                <option>Transparency</option>
              </select>
            </label>
            {mode !== "Transparency" && (
              <label className="col-span-2">
                Brightness cutoff · {threshold}
                <input
                  className="w-full accent-foreground"
                  type="range"
                  min="0"
                  max="255"
                  value={threshold}
                  onChange={(e) => setThreshold(+e.target.value)}
                />
              </label>
            )}
            {video && (
              <p className="col-span-2 text-xs text-muted-foreground">
                Your {video.duration.toFixed(1)}s clip loops without sound.
                Adjust the cutoff until the moving subject appears black.
              </p>
            )}
            {!video && !custom.area && (
              <p role="alert" className="col-span-2">
                No shape selected. Change the cutoff or mask mode.
              </p>
            )}
          </div>
        )}
        <div>
          Pattern
          <div className="mt-2 grid grid-cols-3 gap-2">
            {(Object.keys(palettes) as (keyof typeof palettes)[]).map(
              (name) => (
                <button
                  key={name}
                  aria-pressed={name === pattern}
                  onClick={() => setPattern(name)}
                  className="rounded-xl border p-2 text-xs aria-pressed:ring-2"
                >
                  <span
                    className="mb-2 block h-6 rounded-md"
                    style={{
                      background: `linear-gradient(115deg,${palettes[name].join(",")})`,
                    }}
                  />
                  {name}
                </button>
              ),
            )}
          </div>
        </div>
        <label>
          Motion speed <span className="float-right">{speed}×</span>
          <input
            className="mt-3 w-full accent-foreground"
            type="range"
            min=".5"
            max="2"
            step=".25"
            value={speed}
            onChange={(e) => setSpeed(+e.target.value)}
          />
        </label>
        <label>
          Subject size <span className="float-right">{size}%</span>
          <input
            className="mt-3 w-full accent-foreground"
            type="range"
            min="50"
            max="125"
            value={size}
            onChange={(e) => setSize(+e.target.value)}
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label>
            Direction
            <select
              className={select}
              value={direction}
              onChange={(e) => setDirection(e.target.value)}
            >
              <option>Right</option>
              <option>Left</option>
            </select>
          </label>
          <label>
            Duration
            <select
              className={select}
              value={duration}
              onChange={(e) => setDuration(+e.target.value)}
            >
              {[3, 6, 10, 15].map((n) => (
                <option key={n} value={n}>
                  {n} sec
                </option>
              ))}
            </select>
          </label>
        </div>
        <button
          onClick={record}
          disabled={!video && custom?.area === 0}
          className="flex items-center justify-center gap-2 rounded-full bg-primary py-4 text-primary-foreground"
        >
          <Download size={17} />
          {busy ? "Recording… Keep this tab open" : "Download video"}
        </button>
        <p role="status" className="text-center text-xs text-muted-foreground">
          {error || "720 × 720 · MP4 or WebM · Processed on your device"}
        </p>
      </fieldset>
    </div>
  );
}
