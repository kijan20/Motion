// render.mjs: lays a GSAP caption layer over a video and writes an MP4.
//
// usage: node render.mjs <video> <captions.json> <out.mp4> [accent]
//
// How it works: Chromium loads captions.html, we move its GSAP timeline to
// each frame time, screenshot it with a transparent background, and stream
// those frames into ffmpeg, which lays them over the original video and
// keeps the original audio.

import { chromium } from "playwright";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { readFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const [videoPath, captionsPath, outPath, accent = "#FFD400"] = process.argv.slice(2);
if (!videoPath || !captionsPath || !outPath) {
  console.error("usage: node render.mjs <video> <captions.json> <out.mp4> [accent]");
  process.exit(1);
}

const MAX_SHORT_SIDE = 1080; // 4K footage is scaled down so renders stay fast
const MAX_FPS = 30; // caption layer frame rate (the video keeps its own)

// 1. Look at the video ------------------------------------------------------
const probe = JSON.parse(
  execFileSync("ffprobe", [
    "-v", "error", "-select_streams", "v:0",
    "-show_streams", "-show_format", "-of", "json", videoPath,
  ]).toString()
);
const stream = probe.streams?.[0];
if (!stream) throw new Error(`No video stream found in ${videoPath}`);

let W = stream.width;
let H = stream.height;
// Phone videos are often stored sideways with a rotation flag.
const rotation = Math.abs(
  Number(stream.tags?.rotate ?? stream.side_data_list?.find((d) => d.rotation !== undefined)?.rotation ?? 0)
) % 360;
if (rotation === 90 || rotation === 270) [W, H] = [H, W];

const rate = stream.avg_frame_rate && stream.avg_frame_rate !== "0/0" ? stream.avg_frame_rate : stream.r_frame_rate;
const [num, den] = rate.split("/").map(Number);
const srcFps = den ? num / den : num;
const fps = Math.min(MAX_FPS, Math.max(24, Math.round(srcFps || 30)));

const duration = Number(probe.format?.duration ?? stream.duration);
if (!Number.isFinite(duration) || duration <= 0) throw new Error("Could not read the video length");

const k = Math.min(1, MAX_SHORT_SIDE / Math.min(W, H));
const even = (v) => Math.max(2, Math.round(v / 2) * 2);
const outW = even(W * k);
const outH = even(H * k);
const frames = Math.ceil(duration * fps);

const captions = JSON.parse(readFileSync(captionsPath, "utf8"));
if (!captions.words?.length) {
  throw new Error("captions.json has no words. Is there speech in the video?");
}

console.log(`Video ${W}x${H}, ${duration.toFixed(1)}s -> output ${outW}x${outH}, caption layer ${fps}fps, ${frames} frames`);

// 2. Start ffmpeg: video in, caption frames in through a pipe ----------------
mkdirSync(path.dirname(outPath), { recursive: true });
const ff = spawn(
  "ffmpeg",
  [
    "-y", "-loglevel", "error",
    "-i", videoPath,
    "-f", "image2pipe", "-framerate", String(fps), "-c:v", "png", "-i", "pipe:0",
    "-filter_complex",
    `[0:v]scale=${outW}:${outH}:flags=lanczos,setsar=1[bg];[bg][1:v]overlay=0:0:format=auto:shortest=1[v]`,
    "-map", "[v]", "-map", "0:a?",
    "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k",
    "-movflags", "+faststart",
    outPath,
  ],
  { stdio: ["pipe", "inherit", "pipe"] }
);
let ffmpegLog = "";
ff.stderr.on("data", (d) => (ffmpegLog += d));
ff.stdin.on("error", () => {}); // if ffmpeg stops early we report it below
const ffmpegDone = once(ff, "close");

// 3. Draw the caption frames --------------------------------------------------
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: outW, height: outH }, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => console.error("Page error:", e.message));
  await page.goto(pathToFileURL(path.resolve("captions.html")).href);
  const groups = await page.evaluate(([data, color]) => window.setup(data, { accent: color }), [captions, accent]);
  await page.evaluate(async () => { await document.fonts.ready; });
  console.log(`${captions.words.length} words in ${groups} caption lines`);

  for (let i = 0; i < frames; i++) {
    await page.evaluate((t) => window.seek(t), i / fps);
    const png = await page.screenshot({ type: "png", omitBackground: true });
    if (!ff.stdin.write(png)) await once(ff.stdin, "drain");
    if (i % 150 === 0) console.log(`frame ${i}/${frames}`);
  }
} finally {
  await browser.close();
  ff.stdin.end();
}

// 4. Wait for ffmpeg to finish -------------------------------------------------
const [code] = await ffmpegDone;
if (code !== 0) throw new Error(`ffmpeg failed:\n${ffmpegLog}`);
console.log(`Done: ${outPath}`);
