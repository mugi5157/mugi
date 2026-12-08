// Render くるくるバス to video.
//   node render.js preview t1 t2 ...   -> out/preview/frame_<t>.png
//   node render.js thumb                -> out/thumbnail.png
//   node render.js video [fps] [workers] -> out/kurukuru_bus.mp4 (needs out/audio.wav)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'out');
const timeline = JSON.parse(fs.readFileSync(path.join(OUT, 'timeline.json'), 'utf8'));

async function openPage(browser) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on('pageerror', e => { console.error('PAGE ERROR', e.message); process.exitCode = 1; });
  await page.goto('file://' + path.join(__dirname, 'scene.html'));
  await page.evaluate(tl => window.init(tl), timeline);
  return page;
}
const dataToBuf = d => Buffer.from(d.slice(d.indexOf(',') + 1), 'base64');

function ffmpeg(args) {
  const p = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => p.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg exit ' + c)))));
  return { p, done };
}

async function renderSegment(browser, fps, f0, f1, file) {
  const page = await openPage(browser);
  const { p, done } = ffmpeg(['-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(fps), file]);
  for (let f = f0; f < f1; f++) {
    const d = await page.evaluate(([t]) => window.renderFrame(t, 0.95), [f / fps]);
    if (!p.stdin.write(dataToBuf(d))) await new Promise(r => p.stdin.once('drain', r));
    if ((f - f0) % 300 === 0) console.log(`  ${path.basename(file)}: ${f - f0}/${f1 - f0}`);
  }
  p.stdin.end();
  await done;
  await page.close();
}

(async () => {
  const mode = process.argv[2] || 'preview';
  const browser = await chromium.launch();
  if (mode === 'preview') {
    const dir = path.join(OUT, 'preview');
    fs.mkdirSync(dir, { recursive: true });
    const page = await openPage(browser);
    for (const ts of process.argv.slice(3)) {
      await page.evaluate(t => window.renderAt(t), parseFloat(ts));
      const d = await page.evaluate(() => document.getElementById('c').toDataURL('image/png'));
      fs.writeFileSync(path.join(dir, `frame_${ts}.png`), dataToBuf(d));
    }
  } else if (mode === 'thumb') {
    const page = await openPage(browser);
    const d = await page.evaluate(() => window.renderThumbPNG());
    fs.writeFileSync(path.join(OUT, 'thumbnail_full.png'), dataToBuf(d));
    // YouTube thumbnail: 1280x720, < 2MB
    await ffmpeg(['-i', path.join(OUT, 'thumbnail_full.png'), '-vf', 'scale=1280:720', path.join(OUT, 'thumbnail.png')]).done;
    fs.unlinkSync(path.join(OUT, 'thumbnail_full.png'));
  } else if (mode === 'overlay') {
    // transparent lyrics/title layer for the 3D version -> out/overlay.mov (PNG codec, alpha)
    const fps = parseInt(process.argv[3] || '24', 10);
    const total = Math.round(timeline.duration * fps);
    const page = await openPage(browser);
    const { p, done } = ffmpeg(['-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-',
      '-c:v', 'copy', path.join(OUT, 'overlay.mov')]);
    for (let f = 0; f < total; f++) {
      const d = await page.evaluate(t => window.renderOverlay(t), f / fps);
      if (!p.stdin.write(dataToBuf(d))) await new Promise(r => p.stdin.once('drain', r));
      if (f % 500 === 0) console.log(`  overlay ${f}/${total}`);
    }
    p.stdin.end();
    await done;
  } else if (mode === 'video') {
    const fps = parseInt(process.argv[3] || '30', 10);
    const workers = parseInt(process.argv[4] || '4', 10);
    const total = Math.round(timeline.duration * fps);
    const tmp = path.join(OUT, 'segments');
    fs.mkdirSync(tmp, { recursive: true });
    const per = Math.ceil(total / workers);
    const files = [];
    const jobs = [];
    for (let w = 0; w < workers; w++) {
      const f0 = w * per, f1 = Math.min(total, (w + 1) * per);
      const file = path.join(tmp, `seg${w}.mp4`);
      files.push(file);
      jobs.push(renderSegment(browser, fps, f0, f1, file));
    }
    const t0 = Date.now();
    await Promise.all(jobs);
    console.log(`rendered ${total} frames in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    const list = path.join(tmp, 'list.txt');
    fs.writeFileSync(list, files.map(f => `file '${f}'`).join('\n'));
    await ffmpeg(['-f', 'concat', '-safe', '0', '-i', list, '-i', path.join(OUT, 'audio.wav'),
      '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart',
      path.join(OUT, 'kurukuru_bus.mp4')]).done;
    fs.rmSync(tmp, { recursive: true });
    console.log('wrote', path.join(OUT, 'kurukuru_bus.mp4'));
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
