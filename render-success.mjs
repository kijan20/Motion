import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import sharp from "sharp";

const input = process.argv[2] || "input/success.mp4";
const output = process.argv[3] || "output/success-birthday.mp4";
const W = 1080, H = 1920, FPS = 30;
const frameDir = "frames/success";
const esc = (s) => String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");

function run(cmd, args) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { stdio: ["ignore","pipe","pipe"] });
    let out="", err="";
    p.stdout.on("data", d => out += d);
    p.stderr.on("data", d => err += d);
    p.on("error", reject);
    p.on("close", code => code === 0 ? resolve(out.trim()) : reject(new Error(`${cmd} failed (${code}): ${err}`)));
  });
}
function clamp(v,a=0,b=1){ return Math.max(a,Math.min(b,v)); }
function smooth(v){ v=clamp(v); return v*v*(3-2*v); }
function fade(t,start,end,tail=.45){
  return smooth((t-start)/.45) * (1-smooth((t-(end-tail))/tail));
}
function text(x,y,str,size,fill="#fff",weight=700,spacing=2,anchor="middle",opacity=1,extra=""){
  return `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="DejaVu Sans, sans-serif" font-size="${size}" font-weight="${weight}" letter-spacing="${spacing}" fill="${fill}" opacity="${opacity}" ${extra}>${esc(str)}</text>`;
}
function sceneSvg(t, duration){
  const p = t/duration;
  const intro = fade(t,0,3.7,.7);
  const chapter = fade(t,3.1,8.6,.7);
  const statement = fade(t,8.0,13.7,.7);
  const shine = fade(t,13.0,18.2,.7);
  const finale = fade(t,17.2,duration+.5,.85);
  const pulse = .5 + .5*Math.sin(t*2.4);
  const drift = (t*58)%1400;
  const lineX = -150 + ((t*260)%1380);
  const topGlow = .14 + pulse*.13;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff2c2"/><stop offset=".48" stop-color="#d7a64b"/><stop offset="1" stop-color="#fff0bd"/></linearGradient>
    <linearGradient id="rose" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#ffb3c7"/><stop offset="1" stop-color="#d85b83"/></linearGradient>
    <linearGradient id="veil" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#09070c" stop-opacity=".78"/><stop offset=".28" stop-color="#09070c" stop-opacity="0"/><stop offset=".72" stop-color="#09070c" stop-opacity="0"/><stop offset="1" stop-color="#09070c" stop-opacity=".78"/></linearGradient>
    <filter id="glow"><feGaussianBlur stdDeviation="9" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="soft"><feGaussianBlur stdDeviation="22"/></filter>
  </defs>
  <rect width="1080" height="1920" fill="url(#veil)"/>
  <ellipse cx="540" cy="210" rx="440" ry="180" fill="#d7a64b" opacity="${topGlow}" filter="url(#soft)"/>
  <g fill="none" stroke="url(#gold)" stroke-width="2" opacity=".68">
    <path d="M62 170 H250 M830 170 H1018"/>
    <path d="M62 1750 H250 M830 1750 H1018"/>
    <path d="M62 170 V310 M1018 170 V310 M62 1610 V1750 M1018 1610 V1750" opacity=".42"/>
  </g>
  <g fill="#f4d58c" opacity=".7">`;
  for(let i=0;i<18;i++){
    const x=(i*197 + drift*0.32)%1080, y=(i*311 + drift)%1920;
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(i%3)+2}" opacity="${(.18+((i%4)*.12)).toFixed(2)}"/>`;
  }
  s += `</g>
  <path d="M${lineX.toFixed(1)} 0 L${(lineX+360).toFixed(1)} 0 L${(lineX+40).toFixed(1)} 1920 L${(lineX-320).toFixed(1)} 1920 Z" fill="#fff0c4" opacity=".035"/>
  <g opacity="${intro.toFixed(3)}">
    ${text(540,270,"A DAY TO CELEBRATE",25,"#f4d58c",600,8)}
    <path d="M270 330 H810" stroke="url(#gold)" stroke-width="2" opacity=".8"/>
    ${text(540,470,"SUCCESS",108,"url(#gold)",800,12,"middle",1,`filter="url(#glow)"`)}
    ${text(540,535,"HER MOMENT. HER MAGIC.",25,"#fff",500,6)}
    <circle cx="540" cy="620" r="${70+pulse*12}" fill="none" stroke="#e9c16e" stroke-width="2" opacity="${.35+pulse*.3}"/>
    <circle cx="540" cy="620" r="5" fill="#fff0c4" filter="url(#glow)"/>
  </g>
  <g opacity="${chapter.toFixed(3)}">
    ${text(540,280,"THE ONE AND ONLY",24,"#f4d58c",600,7)}
    ${text(540,355,"UNAPOLOGETICALLY",39,"#fff",700,3)}
    ${text(540,415,"YOU.",84,"url(#rose)",800,8,"middle",1,`filter="url(#glow)"`)}
    <path d="M360 470 Q540 ${440-pulse*18} 720 470" fill="none" stroke="url(#gold)" stroke-width="3"/>
    ${text(540,1540,"A NEW CHAPTER",24,"#f4d58c",600,7)}
  </g>
  <g opacity="${statement.toFixed(3)}">
    <rect x="105" y="260" width="870" height="180" rx="28" fill="#09070c" fill-opacity=".44" stroke="#e5bd70" stroke-opacity=".55"/>
    ${text(540,335,"BOLD.",57,"#fff",800,8)}
    ${text(540,405,"BRIGHT.",57,"url(#gold)",800,8)}
    ${text(540,1500,"BEAUTIFULLY YOU.",27,"#fff",600,6)}
    <path d="M180 1550 H900" stroke="url(#rose)" stroke-width="3" opacity=".8"/>
  </g>
  <g opacity="${shine.toFixed(3)}">
    ${text(540,280,"KEEP",42,"#fff",600,10)}
    ${text(540,390,"SHINING",104,"url(#gold)",800,8,"middle",1,`filter="url(#glow)"`)}
    ${text(540,455,"THE WORLD IS BETTER WITH YOUR LIGHT.",20,"#fff",500,3)}
    <g transform="translate(540 610)" fill="none" stroke="#e9c16e" stroke-width="2" opacity=".75">
      <path d="M0 -88 V-48 M0 48 V88 M-88 0 H-48 M48 0 H88 M-62 -62 L-34 -34 M34 34 L62 62 M62 -62 L34 -34 M-34 34 L-62 62"/>
      <circle r="27"/><circle r="58" opacity=".45"/>
    </g>
    ${text(540,1510,"MORE LIFE. MORE LAUGHTER. MORE WINS.",20,"#f4d58c",600,3)}
  </g>
  <g opacity="${finale.toFixed(3)}">
    <rect x="72" y="1370" width="936" height="390" rx="36" fill="#08070b" fill-opacity=".72" stroke="url(#gold)" stroke-width="2"/>
    ${text(540,1460,"HAPPY BIRTHDAY",34,"#f4d58c",700,7)}
    ${text(540,1585,"SUCCESS",100,"url(#gold)",800,10,"middle",1,`filter="url(#glow)"`)}
    ${text(540,1655,"MAY YOUR NEXT CHAPTER BE EXTRAORDINARY.",19,"#fff",500,2)}
    <path d="M280 1695 H800" stroke="url(#rose)" stroke-width="3"/>
    ${text(540,1735,"WITH LOVE, YOUR SIBLING",17,"#f4d58c",600,4)}
  </g>
  <g opacity=".72" fill="none" stroke="#f4d58c" stroke-width="2">
    <path d="M62 92 H190 M890 92 H1018"/>
    <circle cx="540" cy="92" r="5" fill="#f4d58c"/>
  </g>
  ${text(540,112,"A CELEBRATION FILM  •  ${new Date().getFullYear()}",13,"#fff",500,4,"middle",.7)}
  </svg>`;
  return s;
}

async function main(){
  if(!fs.existsSync(input)) throw new Error(`Input video not found: ${input}`);
  await fs.promises.mkdir(frameDir,{recursive:true});
  await fs.promises.mkdir(path.dirname(output),{recursive:true});
  const duration = Number(await run("ffprobe",["-v","error","-show_entries","format=duration","-of","default=noprint_wrappers=1:nokey=1",input]));
  if(!Number.isFinite(duration) || duration<=0) throw new Error("Could not read video duration.");
  const total = Math.ceil(duration*FPS);
  console.log(`Rendering ${total} transparent graphics frames for ${duration.toFixed(2)}s video...`);
  for(let i=0;i<total;i++){
    const t=i/FPS;
    const svg=Buffer.from(sceneSvg(t,duration));
    const name=path.join(frameDir,`${String(i+1).padStart(6,"0")}.png`);
    await sharp(svg,{density:96}).png().toFile(name);
    if(i%60===0) console.log(`Graphics: ${i}/${total} frames`);
  }
  const args=[
    "-y","-i",input,
    "-framerate",String(FPS),"-i",path.join(frameDir,"%06d.png"),
    "-filter_complex",
    "[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1[base];[base][1:v]overlay=0:0:format=auto,format=yuv420p[v]",
    "-map","[v]","-map","0:a?",
    "-c:v","libx264","-preset","medium","-crf","18",
    "-c:a","aac","-b:a","192k","-movflags","+faststart",
    "-t",String(duration),output
  ];
  await run("ffmpeg",args);
  console.log(`Done: ${output}`);
  console.log(`Duration: ${duration.toFixed(2)}s | Resolution: 1080x1920 | FPS: ${FPS}`);
}
main().catch(e=>{console.error(e);process.exit(1);});
