// render-birthday.mjs: lays an animated birthday title, confetti and closing
// message over a video and writes an MP4. The original audio is kept.
//
// usage: node render-birthday.mjs <video> <out.mp4> [name] [message] [belated true|false]

import { chromium } from "playwright";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const [
  videoPath,
  outPath,
  name = "Success",
  message = "Love you endlessly",
  belatedArg = "true",
] = process.argv.slice(2);
if (!videoPath || !outPath) {
  console.error("usage: node render-birthday.mjs <video> <out.mp4> [name] [message] [belated true|false]");
  process.exit(1);
}
const belated = String(belatedArg).toLowerCase() !== "false";

const MIN_SHORT_SIDE = 720; // small clips are scaled up so the text stays sharp
const MAX_SHORT_SIDE = 1080; // big clips are scaled down so renders stay fast
const MAX_FPS = 30;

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

const short = Math.min(W, H);
const k = short < MIN_SHORT_SIDE ? MIN_SHORT_SIDE / short : short > MAX_SHORT_SIDE ? MAX_SHORT_SIDE / short : 1;
const even = (v) => Math.max(2, Math.round(v / 2) * 2);
const outW = even(W * k);
const outH = even(H * k);
const frames = Math.ceil(duration * fps);

console.log(`Video ${W}x${H}, ${duration.toFixed(1)}s -> output ${outW}x${outH}, overlay ${fps}fps, ${frames} frames`);
console.log(`Name: ${name} | Closing message: ${message} | Belated: ${belated}`);

// 2. Start ffmpeg: video in, overlay frames in through a pipe ----------------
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

// 3. Draw the overlay frames ---------------------------------------------------
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: outW, height: outH }, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => console.error("Page error:", e.message));
  await page.goto(pathToFileURL(path.resolve("birthday.html")).href);
  await page.evaluate((c) => window.setup(c), { duration, name, message, belated });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.evaluate(() => window.refit());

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
