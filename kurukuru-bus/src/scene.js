/* くるくるバス – deterministic 2D animation renderer.
 * window.init(timeline) then window.renderFrame(t) draws the frame at time t (seconds).
 * All motion is a pure function of t, so frames can be rendered in any order / in parallel. */
'use strict';

const W = 1920, H = 1080;
const ROAD_Y = 860;          // where the bus wheels touch the road
const BUS_X = 900;           // bus centre during the song
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
let TL = null, B = 0.6;
let SCROLL = null, SCROLL_DT = 1 / 240;
let POPS = [];
let STOP_DOOR = 0, STOP_SIGNAL = 0;
const STOP_POLE_X = 340; // screen x of the bus-stop pole once the bus has stopped (just behind the bus)

// ------------------------------------------------------------ math helpers
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const easeOut = k => 1 - Math.pow(1 - clamp(k), 3);
const easeIn = k => Math.pow(clamp(k), 2);
const easeOutBack = k => { k = clamp(k); const c = 1.6; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const hash = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const TAU = Math.PI * 2;

function rr(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function circle(x, y, r, fill) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); if (fill) { ctx.fillStyle = fill; ctx.fill(); } }
function ellipse(x, y, rx, ry, rot, fill) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU); if (fill) { ctx.fillStyle = fill; ctx.fill(); } }
function mix(c1, c2, k) {
  const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const a = p(c1), b = p(c2);
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], k))).join(',')})`;
}

// ------------------------------------------------------------ timeline helpers
const V = i => TL.verses[i];
const beatPhase = t => ((t / B) % 1 + 1) % 1;
const bounce = t => Math.abs(Math.sin(Math.PI * beatPhase(t)));

function stopFactor(t, a, b, c, d) {
  if (t < a) return 1;
  if (t < b) return 1 - smooth(a, b, t);
  if (t < c) return 0;
  if (t < d) return smooth(c, d, t);
  return 1;
}
function speedAt(t) {
  const base = 330;
  let s = base * smooth(TL.intro_end - 2.6, TL.intro_end - 0.2, t);
  const d = V(3), g = V(4);
  s *= stopFactor(t, d.start - 1.8, d.bar1 + 4 * B, d.lines[4].t0 - 0.2, d.lines[4].t0 + 1.6);
  s *= stopFactor(t, g.start - 1.2, g.bar1 + 4 * B, g.lines[4].t0, g.lines[4].t0 + 1.6);
  return s;
}
function buildScroll() {
  const n = Math.ceil(TL.duration / SCROLL_DT) + 2;
  SCROLL = new Float64Array(n);
  for (let i = 1; i < n; i++) SCROLL[i] = SCROLL[i - 1] + speedAt((i - 0.5) * SCROLL_DT) * SCROLL_DT;
}
function scrollAt(t) {
  const f = clamp(t / SCROLL_DT, 0, SCROLL.length - 2), i = Math.floor(f);
  return lerp(SCROLL[i], SCROLL[i + 1], f - i);
}
function busXAt(t) {
  if (t < 3.6) return lerp(-700, BUS_X, easeOutBack((t - 0.3) / 3.3));
  const o = TL.outro_start + 1.8;
  if (t > o) return BUS_X + 2200 * easeIn((t - o) / 4.2);
  return BUS_X;
}
// wheel spin = distance travelled
const spinAt = t => (scrollAt(t) + busXAt(t)) / 75;

function popsFor(verse) { return POPS.filter(p => p.verse === verse); }

// ------------------------------------------------------------ characters
const INK = '#4a3b33';
function face(x, y, r, happy, opts = {}) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK; ctx.fillStyle = INK;
  const ey = y - r * 0.05, ex = r * 0.36;
  if (happy) {
    ctx.lineWidth = r * 0.09;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(x + s * ex, ey + r * 0.05, r * 0.13, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
  } else {
    for (const s of [-1, 1]) {
      ellipse(x + s * ex, ey, r * 0.1, r * 0.13, 0, INK);
      circle(x + s * ex + r * 0.035, ey - r * 0.045, r * 0.035, '#fff');
    }
  }
  ellipse(x - r * 0.58, y + r * 0.24, r * 0.15, r * 0.1, 0, 'rgba(255,120,140,0.55)');
  ellipse(x + r * 0.58, y + r * 0.24, r * 0.15, r * 0.1, 0, 'rgba(255,120,140,0.55)');
  if (opts.noMouth) return;
  const my = y + r * (opts.mouthY || 0.28);
  if (happy) {
    ctx.beginPath(); ctx.arc(x, my - r * 0.04, r * 0.16, 0, Math.PI); ctx.closePath();
    ctx.fillStyle = '#e8505b'; ctx.fill(); ctx.lineWidth = r * 0.05; ctx.stroke();
  } else {
    ctx.lineWidth = r * 0.06;
    ctx.beginPath(); ctx.arc(x - r * 0.08, my - r * 0.05, r * 0.08, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + r * 0.08, my - r * 0.05, r * 0.08, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }
}
function headBase(x, y, r, fill) {
  circle(x, y, r, fill);
  ctx.lineWidth = r * 0.07; ctx.strokeStyle = 'rgba(74,59,51,0.85)'; ctx.stroke();
}
function rabbit(x, y, r, happy, t) {
  const wig = Math.sin(t * 6) * 0.08;
  for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(x + s * r * 0.38, y - r * 0.75); ctx.rotate(s * 0.18 + wig * s);
    ellipse(0, -r * 0.6, r * 0.26, r * 0.75, 0, '#fff');
    ctx.lineWidth = r * 0.07; ctx.strokeStyle = 'rgba(74,59,51,0.85)'; ctx.stroke();
    ellipse(0, -r * 0.55, r * 0.12, r * 0.55, 0, '#ffb3c6');
    ctx.restore();
  }
  headBase(x, y, r, '#ffffff');
  face(x, y, r, happy);
}
function chick(x, y, r, happy, t) {
  // tuft
  ctx.strokeStyle = '#e8a700'; ctx.lineWidth = r * 0.09; ctx.lineCap = 'round';
  for (const a of [-0.35, 0, 0.35]) { ctx.beginPath(); ctx.moveTo(x, y - r * 0.95); ctx.quadraticCurveTo(x + a * r, y - r * 1.25, x + a * r * 1.4, y - r * 1.3); ctx.stroke(); }
  headBase(x, y, r, '#ffd93d');
  face(x, y, r, happy, { noMouth: true });
  // beak
  ctx.fillStyle = '#ff8c2b';
  const open = happy ? r * 0.12 : 0;
  ctx.beginPath(); ctx.moveTo(x - r * 0.16, y + r * 0.18); ctx.lineTo(x + r * 0.16, y + r * 0.18); ctx.lineTo(x, y + r * 0.34 - open * 0.3); ctx.closePath(); ctx.fill();
  if (happy) { ctx.beginPath(); ctx.moveTo(x - r * 0.13, y + r * 0.24 + open); ctx.lineTo(x + r * 0.13, y + r * 0.24 + open); ctx.lineTo(x, y + r * 0.38 + open); ctx.closePath(); ctx.fill(); }
}
function cat(x, y, r, happy, t) {
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(x + s * r * 0.85, y - r * 0.35); ctx.lineTo(x + s * r * 0.72, y - r * 1.15); ctx.lineTo(x + s * r * 0.2, y - r * 0.85); ctx.closePath();
    ctx.fillStyle = '#ffae5e'; ctx.fill(); ctx.lineWidth = r * 0.07; ctx.strokeStyle = 'rgba(74,59,51,0.85)'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + s * r * 0.72, y - r * 0.5); ctx.lineTo(x + s * r * 0.66, y - r * 0.95); ctx.lineTo(x + s * r * 0.36, y - r * 0.78); ctx.closePath(); ctx.fillStyle = '#ffd2b0'; ctx.fill();
  }
  headBase(x, y, r, '#ffae5e');
  ctx.strokeStyle = '#e98a35'; ctx.lineWidth = r * 0.1;
  for (const dx of [-0.22, 0, 0.22]) { ctx.beginPath(); ctx.moveTo(x + dx * r, y - r * 0.97); ctx.lineTo(x + dx * r, y - r * 0.7); ctx.stroke(); }
  face(x, y, r, happy);
  ctx.strokeStyle = 'rgba(74,59,51,0.6)'; ctx.lineWidth = r * 0.035;
  for (const s of [-1, 1]) for (const dy of [0.12, 0.26]) { ctx.beginPath(); ctx.moveTo(x + s * r * 0.75, y + dy * r); ctx.lineTo(x + s * r * 1.15, y + (dy - 0.06) * r); ctx.stroke(); }
}
function pig(x, y, r, happy, t) {
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(x + s * r * 0.85, y - r * 0.45); ctx.quadraticCurveTo(x + s * r * 1.05, y - r * 1.05, x + s * r * 0.35, y - r * 0.9); ctx.closePath();
    ctx.fillStyle = '#ff9fbd'; ctx.fill(); ctx.lineWidth = r * 0.07; ctx.strokeStyle = 'rgba(74,59,51,0.85)'; ctx.stroke();
  }
  headBase(x, y, r, '#ffb8cf');
  face(x, y - r * 0.08, r, happy, { mouthY: 0.62 });
  ellipse(x, y + r * 0.22, r * 0.3, r * 0.2, 0, '#ff8fb1');
  ctx.lineWidth = r * 0.05; ctx.strokeStyle = 'rgba(74,59,51,0.7)'; ctx.stroke();
  ellipse(x - r * 0.1, y + r * 0.22, r * 0.05, r * 0.08, 0, '#c4587d');
  ellipse(x + r * 0.1, y + r * 0.22, r * 0.05, r * 0.08, 0, '#c4587d');
}
function bear(x, y, r, happy, t, wave = 0) {
  for (const s of [-1, 1]) { circle(x + s * r * 0.72, y - r * 0.72, r * 0.3, '#a8693f'); ctx.lineWidth = r * 0.07; ctx.strokeStyle = 'rgba(74,59,51,0.85)'; ctx.stroke(); circle(x + s * r * 0.72, y - r * 0.72, r * 0.15, '#e7c29a'); }
  headBase(x, y, r, '#a8693f');
  ellipse(x, y + r * 0.3, r * 0.42, r * 0.3, 0, '#e7c29a');
  face(x, y - r * 0.05, r, happy, { mouthY: 0.5 });
  ellipse(x, y + r * 0.18, r * 0.12, r * 0.08, 0, INK);
  // cap
  ctx.fillStyle = '#2f6fde';
  ctx.beginPath(); ctx.arc(x, y - r * 0.45, r * 0.78, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath(); ctx.fill();
  rr(x - r * 0.85, y - r * 0.55, r * 1.7, r * 0.22, r * 0.1); ctx.fill();
  circle(x, y - r * 0.82, r * 0.13, '#ffd93d');
  if (wave > 0) { // waving paw
    const a = Math.sin(t * 14) * 0.5 * wave;
    ctx.save(); ctx.translate(x + r * 1.05, y + r * 0.7); ctx.rotate(-0.6 + a);
    ellipse(0, -r * 0.5, r * 0.22, r * 0.45, 0, '#a8693f'); ctx.lineWidth = r * 0.06; ctx.strokeStyle = 'rgba(74,59,51,0.85)'; ctx.stroke();
    circle(0, -r * 0.85, r * 0.12, '#e7c29a');
    ctx.restore();
  }
}
const CHAR = { rabbit, chick, cat, pig, bear };

// ------------------------------------------------------------ background (side view)
function skyColors(t) {
  const k = smooth(V(7).start + 4, TL.outro_start + 4, t);
  return [mix('#6cc8ff', '#ff9a76', k), mix('#d9f3ff', '#ffe3a3', k), k];
}
function cloud(x, y, s) {
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  for (const [dx, dy, r] of [[-60, 10, 45], [-15, -15, 60], [45, 0, 50], [85, 18, 35], [0, 25, 45]]) circle(x + dx * s, y + dy * s, r * s, null), ctx.fill();
}
function drawSkySide(t, scroll) {
  const [top, bottom, sunset] = skyColors(t);
  const g = ctx.createLinearGradient(0, 0, 0, 760);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  ctx.fillStyle = g; ctx.fillRect(-400, -400, W + 800, 1200);
  // sun
  const sy = lerp(170, 380, sunset), sx = 1580;
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(t * 0.15);
  ctx.fillStyle = sunset > 0.5 ? 'rgba(255,200,120,0.5)' : 'rgba(255,236,140,0.55)';
  for (let i = 0; i < 12; i++) { ctx.rotate(TAU / 12); ctx.beginPath(); ctx.moveTo(-14, -95); ctx.lineTo(0, -140); ctx.lineTo(14, -95); ctx.fill(); }
  ctx.restore();
  circle(sx, sy, 80, mix('#ffe066', '#ff7b54', sunset));
  if (sunset < 0.6) { face(sx, sy, 80 * (1), true); }
  // rainbow in the last verse
  const rb = smooth(V(7).bar1, V(7).bar1 + 3, t) * (1 - smooth(TL.outro_start + 6, TL.outro_start + 9, t));
  if (rb > 0) {
    ctx.save(); ctx.globalAlpha = rb * 0.55; ctx.lineWidth = 34;
    ['#ff595e', '#ff924c', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93'].forEach((c, i) => {
      ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(620, 760, 620 - i * 34, Math.PI, TAU); ctx.stroke();
    });
    ctx.restore();
  }
  // clouds
  const cs = scroll * 0.06 + t * 8;
  for (let i = -1; i < 8; i++) {
    const per = 520, base = Math.floor(cs / per);
    const idx = base + i, x = idx * per - cs + hash(idx) * 200;
    cloud(x, 110 + hash(idx + 7) * 200, 0.8 + hash(idx + 3) * 0.6);
  }
}
function hills(scroll, par, y0, amp, col, seed) {
  const off = scroll * par;
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.moveTo(-400, H);
  for (let x = -400; x <= W + 400; x += 20) {
    const u = (x + off) / 300;
    ctx.lineTo(x, y0 - amp * (0.6 * Math.sin(u + seed) + 0.4 * Math.sin(u * 2.3 + seed * 2)));
  }
  ctx.lineTo(W + 400, H); ctx.closePath(); ctx.fill();
}
const HOUSE_COLS = ['#ffcf56', '#ff8fab', '#8ecae6', '#b8e986', '#ffb4a2', '#cdb4db'];
const ROOF_COLS = ['#e85d75', '#4d7cfe', '#ff7b2c', '#7b61ff', '#2ec4b6'];
function house(x, base, i) {
  const w = 170 + hash(i) * 60, h = 140 + hash(i + 1) * 70;
  ctx.fillStyle = HOUSE_COLS[Math.floor(hash(i + 2) * HOUSE_COLS.length)];
  rr(x - w / 2, base - h, w, h, 12); ctx.fill();
  ctx.fillStyle = ROOF_COLS[Math.floor(hash(i + 3) * ROOF_COLS.length)];
  ctx.beginPath(); ctx.moveTo(x - w / 2 - 22, base - h + 8); ctx.quadraticCurveTo(x, base - h - 120 - hash(i + 4) * 30, x + w / 2 + 22, base - h + 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff8e1';
  rr(x - w / 2 + 22, base - h + 30, 44, 44, 10); ctx.fill();
  rr(x + w / 2 - 66, base - h + 30, 44, 44, 10); ctx.fill();
  ctx.fillStyle = '#8d5a3b'; rr(x - 22, base - 70, 44, 70, 18); ctx.fill();
}
function tree(x, base, i) {
  const h = 110 + hash(i + 9) * 70;
  ctx.fillStyle = '#9a6b45'; rr(x - 12, base - h, 24, h, 8); ctx.fill();
  const c = ['#5cc46a', '#4fb35f', '#7bd389'][Math.floor(hash(i + 5) * 3)];
  for (const [dx, dy, r] of [[0, -h - 20, 62], [-45, -h + 15, 45], [45, -h + 15, 45]]) circle(x + dx, base + dy, r, c);
}
function drawTown(scroll) {
  hills(scroll, 0.12, 560, 60, '#a6e3a1', 1);
  hills(scroll, 0.25, 640, 50, '#7cd27a', 4);
  const off = scroll * 0.55, per = 290, base = 720;
  const start = Math.floor((off - 300) / per);
  for (let k = start; k < start + 10; k++) {
    const x = k * per - off;
    const r = hash(k * 1.3);
    if (r < 0.55) house(x, base, k * 11); else tree(x, base, k * 7);
    if (hash(k + 99) < 0.5) tree(x + per / 2, base, k * 5 + 1);
  }
}
function drawRoadSide(scroll) {
  // far sidewalk
  ctx.fillStyle = '#f3e2c3'; ctx.fillRect(-400, 712, W + 800, 58);
  ctx.fillStyle = '#e2cca4'; ctx.fillRect(-400, 766, W + 800, 10);
  // road
  ctx.fillStyle = '#707887'; ctx.fillRect(-400, 776, W + 800, 220);
  ctx.fillStyle = '#ffffff';
  const off = scroll % 240;
  for (let x = -400 - off; x < W + 400; x += 240) { rr(x, 952, 130, 14, 7); ctx.fill(); }
  // near sidewalk
  ctx.fillStyle = '#e2cca4'; ctx.fillRect(-400, 996, W + 800, 10);
  ctx.fillStyle = '#f3e2c3'; ctx.fillRect(-400, 1006, W + 800, 400);
  // tiny flowers on the near sidewalk
  const off2 = scroll % 180;
  for (let x = -400 - off2, k = 0; x < W + 400; x += 180, k++) {
    const id = Math.floor((scroll + x) / 180);
    const c = ['#ff6b6b', '#ffd93d', '#6bcBff', '#ff9ff3'][Math.abs(id) % 4];
    for (let p = 0; p < 5; p++) circle(x + 40 + Math.cos(p * TAU / 5) * 9, 1030 + Math.sin(p * TAU / 5) * 9, 7, c);
    circle(x + 40, 1030, 6, '#fff');
  }
}

// ------------------------------------------------------------ the bus (side view)
const WINDOWS = [[-420, 'rabbit'], [-280, 'chick'], [-140, 'cat'], [0, 'pig']]; // x of left edge
function passengerHappy(t, name) {
  // a passenger smiles on pops of "their" verse and in the last verse
  const map = { chick: 5, bear: 6 };
  for (const p of POPS) {
    if (t >= p.t && t < p.t + p.d + 0.1) {
      if (p.verse === 7) return true;
      if (map[name] === p.verse) return true;
    }
  }
  return false;
}
function boarded(t, name) {
  const v = V(3);
  if (name === 'cat') return t > v.lines[1].t1 - 0.2;
  if (name === 'pig') return t > v.lines[2].t1;
  return true;
}
function drawBus(t, x, y, opts = {}) {
  const sp = spinAt(t);
  const moving = speedAt(t) > 20 || (t < 3.4 && t > 0.3) || t > TL.outro_start + 1.8;
  let by = moving ? -7 * bounce(t * 1) : 0;
  // squash on pops (horn / signal / all)
  let sq = 0;
  for (const p of POPS) {
    if ((p.verse === 2 || p.verse === 4 || p.verse === 7) && t >= p.t && t < p.t + 0.35) sq = Math.max(sq, Math.sin(Math.PI * (t - p.t) / 0.35));
  }
  ctx.save();
  ctx.translate(x, y);
  // shadow
  ellipse(0, 6, 500, 26, 0, 'rgba(0,0,0,0.18)');
  // wheels
  for (const wx of [-280, 280]) wheel(wx, -75, 75, sp);
  ctx.translate(0, by);
  ctx.scale(1 + sq * 0.04, 1 - sq * 0.05);
  // body
  ctx.fillStyle = '#3ec6b5';
  ctx.beginPath();
  ctx.moveTo(-470, -120);
  ctx.lineTo(-470, -520); ctx.quadraticCurveTo(-470, -580, -410, -580);
  ctx.lineTo(330, -580); ctx.quadraticCurveTo(470, -580, 480, -420);
  ctx.lineTo(490, -150); ctx.quadraticCurveTo(492, -95, 440, -95);
  ctx.lineTo(-430, -95); ctx.quadraticCurveTo(-470, -95, -470, -120);
  ctx.closePath(); ctx.fill();
  ctx.lineWidth = 8; ctx.strokeStyle = '#2a9d8f'; ctx.stroke();
  // roof highlight & stripe
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; rr(-430, -566, 700, 22, 11); ctx.fill();
  ctx.fillStyle = '#ff8a5b'; ctx.fillRect(-466, -260, 950, 46);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(-466, -214, 950, 14);
  // roof sign
  ctx.fillStyle = '#fff6e0'; rr(-170, -640, 340, 70, 30); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#2a9d8f'; ctx.stroke();
  ctx.font = '800 44px KR'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ff7a59';
  ctx.fillText('くるくるバス', 0, -604);
  // wheel arches
  for (const wx of [-280, 280]) { ctx.fillStyle = '#2a9d8f'; ctx.beginPath(); ctx.arc(wx, -75, 98, Math.PI, TAU); ctx.fill(); }
  for (const wx of [-280, 280]) wheel(wx, -75, 75, sp);
  // passenger windows
  for (const [wx, who] of WINDOWS) {
    windowWith(wx, -480, 122, 175, t, who, boarded(t, who) ? who : null);
  }
  // door
  drawDoor(t);
  // driver window (windshield)
  ctx.save();
  ctx.beginPath(); ctx.moveTo(300, -480); ctx.lineTo(400, -480); ctx.quadraticCurveTo(452, -470, 458, -380); ctx.lineTo(462, -300); ctx.lineTo(300, -300); ctx.closePath();
  ctx.fillStyle = '#cfefff'; ctx.fill(); ctx.clip();
  const dh = passengerHappy(t, 'bear');
  bear(380, -350 - (dh ? 8 * bounce(t * 2) : 3 * bounce(t)), 50, dh, t, dh ? 1 : 0);
  glare(300, -480, 162, 180);
  ctx.restore();
  ctx.lineWidth = 9; ctx.strokeStyle = '#2a9d8f';
  ctx.beginPath(); ctx.moveTo(300, -480); ctx.lineTo(400, -480); ctx.quadraticCurveTo(452, -470, 458, -380); ctx.lineTo(462, -300); ctx.lineTo(300, -300); ctx.closePath(); ctx.stroke();
  // front face: eye + smile + cheek
  const blink = (t % 4.3) < 0.12;
  ellipse(452, -175, 30, blink ? 3 : 34, 0, '#fff');
  ctx.lineWidth = 5; ctx.strokeStyle = '#2a9d8f'; ctx.stroke();
  if (!blink) { ellipse(458, -172, 15, 19, 0, INK); circle(463, -180, 6, '#fff'); }
  ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(462, -138, 16, 0.2 * Math.PI, 0.75 * Math.PI); ctx.stroke();
  ellipse(420, -128, 16, 10, 0, 'rgba(255,120,140,0.6)');
  // headlight + bumper
  ellipse(486, -232, 10, 20, 0, '#fff3b0');
  ctx.fillStyle = '#c9d1d9'; rr(380, -112, 125, 30, 15); ctx.fill();
  ctx.fillStyle = '#c9d1d9'; rr(-490, -112, 90, 30, 15); ctx.fill();
  // horn burst lines
  if (opts.hornK > 0) {
    ctx.strokeStyle = `rgba(255,200,0,${opts.hornK})`; ctx.lineWidth = 10;
    for (let i = -2; i <= 2; i++) { const a = i * 0.32; ctx.beginPath(); ctx.moveTo(515 + Math.cos(a) * 30, -210 + Math.sin(a) * 30); ctx.lineTo(515 + Math.cos(a) * (70 + opts.hornK * 40), -210 + Math.sin(a) * (70 + opts.hornK * 40)); ctx.stroke(); }
  }
  ctx.restore();
}
function glare(x, y, w, h) {
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.moveTo(x + w * 0.15, y); ctx.lineTo(x + w * 0.4, y); ctx.lineTo(x + w * 0.05, y + h); ctx.lineTo(x - w * 0.2, y + h); ctx.closePath(); ctx.fill();
}
function windowWith(x, y, w, h, t, who, present) {
  ctx.save();
  rr(x, y, w, h, 22); ctx.fillStyle = '#cfefff'; ctx.fill(); ctx.clip();
  // seat back
  ctx.fillStyle = '#ff8a5b'; rr(x + 14, y + h - 70, w - 28, 90, 16); ctx.fill();
  if (present) {
    const happy = passengerHappy(t, who);
    const amp = happy ? 16 : 5;
    const ph = (who.length * 0.13) % 1;
    const yy = y + h - 58 - amp * bounce(t + ph * B);
    CHAR[who](x + w / 2, yy, 44, happy, t);
  }
  glare(x, y, w, h);
  ctx.restore();
  rr(x, y, w, h, 22); ctx.lineWidth = 9; ctx.strokeStyle = '#2a9d8f'; ctx.stroke();
}
function doorOpenAt(t) {
  const v = V(3);
  const a = v.lines[0].chunks[6].t, c = v.lines[3].chunks[6].t;
  return smooth(a - 0.05, a + 0.35, t) * (1 - smooth(c - 0.05, c + 0.45, t));
}
function drawDoor(t) {
  const x = 150, y = -490, w = 128, h = 378;
  const k = doorOpenAt(t);
  ctx.fillStyle = '#20566b'; rr(x, y, w, h, 16); ctx.fill();
  ctx.save(); rr(x, y, w, h, 16); ctx.clip();
  // steps visible when open
  ctx.fillStyle = '#ffd166'; ctx.fillRect(x, y + h - 30, w, 12);
  const pw = w / 2;
  for (const s of [0, 1]) {
    const px = s === 0 ? x - k * pw * 0.9 : x + pw + k * pw * 0.9;
    ctx.fillStyle = '#3ec6b5'; ctx.fillRect(px, y, pw, h);
    ctx.fillStyle = '#cfefff'; rr(px + 10, y + 14, pw - 20, h * 0.55, 12); ctx.fill();
    ctx.fillStyle = '#cfefff'; rr(px + 10, y + h * 0.62, pw - 20, h * 0.3, 12); ctx.fill();
    ctx.strokeStyle = '#2a9d8f'; ctx.lineWidth = 5; ctx.strokeRect(px, y, pw, h);
  }
  ctx.restore();
  rr(x, y, w, h, 16); ctx.lineWidth = 9; ctx.strokeStyle = '#2a9d8f'; ctx.stroke();
}
function wheel(x, y, r, spin) {
  circle(x, y, r, '#3b3b48');
  circle(x, y, r * 0.62, '#f7f7f7');
  ctx.save(); ctx.translate(x, y); ctx.rotate(spin);
  const cols = ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#c77dff'];
  for (let i = 0; i < 5; i++) {
    ctx.rotate(TAU / 5);
    ctx.fillStyle = cols[i]; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r * 0.55, -0.35, 0.35); ctx.closePath(); ctx.fill();
  }
  circle(0, 0, r * 0.18, '#ffffff');
  ctx.lineWidth = r * 0.06; ctx.strokeStyle = '#3b3b48'; ctx.stroke();
  ctx.restore();
}

// ------------------------------------------------------------ props: bus stop, traffic light
function busStop(t, sx) {
  // sx: screen x of the stop pole (world, parallax 1)
  const y = 1000;
  ctx.fillStyle = '#8a94a6'; rr(sx - 9, 600, 18, y - 600, 9); ctx.fill();
  circle(sx, 590, 62, '#ff6b6b'); ctx.lineWidth = 8; ctx.strokeStyle = '#fff'; ctx.stroke();
  ctx.font = '800 40px KR'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('バス', sx, 580); ctx.font = '800 24px KR'; ctx.fillText('てい', sx, 614);
  ctx.fillStyle = '#c99a6b'; rr(sx + 40, y - 70, 200, 24, 10); ctx.fill(); ctx.fillRect(sx + 55, y - 50, 14, 50); ctx.fillRect(sx + 210, y - 50, 14, 50);
}
function waitingPassenger(t, name, homeX, doorX, tGo, tIn) {
  // hops from the stop to the door between tGo and tIn, then disappears inside
  if (t > tIn + 0.05) return;
  const k = smooth(tGo, tIn, t);
  const x = lerp(homeX, doorX, k);
  const hop = Math.abs(Math.sin(k * Math.PI * 3)) * 70 * (k > 0 && k < 1 ? 1 : 0);
  const idle = 6 * bounce(t);
  const s = 1 - 0.35 * smooth(0.75, 1, k);
  ctx.save(); ctx.globalAlpha = 1 - smooth(0.85, 1, k);
  const y = 995 - hop - idle;
  ellipse(x, 1000, 50 * s, 10, 0, 'rgba(0,0,0,0.15)');
  // body
  const col = name === 'cat' ? '#ffae5e' : '#ffb8cf';
  ellipse(x, y - 55 * s, 48 * s, 55 * s, 0, col); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(74,59,51,0.85)'; ctx.stroke();
  ellipse(x, y - 45 * s, 28 * s, 32 * s, 0, 'rgba(255,255,255,0.5)');
  CHAR[name](x, y - 150 * s, 58 * s, k > 0, t);
  ctx.restore();
}
function trafficLight(t, sx) {
  const v = V(4);
  const red0 = v.start - 1.0, green0 = v.lines[4].t0 - 0.1;
  let state = 'green';
  if (t > red0 - 1.2 && t < red0) state = 'yellow';
  if (t >= red0 && t < green0) state = 'red';
  ctx.fillStyle = '#8a94a6'; rr(sx - 11, 420, 22, 1000 - 420, 10); ctx.fill();
  ctx.fillStyle = '#39414f'; rr(sx - 60, 210, 120, 300, 40); ctx.fill();
  const lamps = [['red', '#ff4d4d'], ['yellow', '#ffd23f'], ['green', '#3ddc84']];
  lamps.forEach(([n, c], i) => {
    const on = state === n;
    circle(sx, 262 + i * 98, 38, on ? c : '#5b6474');
    if (on) {
      ctx.save(); ctx.globalAlpha = 0.35 + 0.15 * bounce(t); circle(sx, 262 + i * 98, 58, c); ctx.restore();
      face(sx, 262 + i * 98, 32, n !== 'red');
    }
  });
}

// ------------------------------------------------------------ front view (wiper verse)
function drawFrontScene(t) {
  const scroll = scrollAt(t);
  const hz = 520;
  const g = ctx.createLinearGradient(0, 0, 0, hz);
  g.addColorStop(0, '#7d93b2'); g.addColorStop(1, '#c4d3e6');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, hz);
  // grey clouds
  for (let i = 0; i < 7; i++) { ctx.save(); ctx.globalAlpha = 0.9; cloudGrey(i * 330 - (t * 12 % 330), 90 + hash(i) * 120, 1.1 + hash(i + 2) * 0.4); ctx.restore(); }
  // city silhouettes
  for (let i = 0; i < 14; i++) {
    const w = 120 + hash(i) * 80, h = 80 + hash(i + 1) * 160, x = i * 145 - 30;
    ctx.fillStyle = ['#9fb3cc', '#a9bdd4', '#93a8c3'][i % 3]; rr(x, hz - h, w, h + 5, 10); ctx.fill();
    ctx.fillStyle = 'rgba(255,248,200,0.8)';
    for (let wy = hz - h + 20; wy < hz - 20; wy += 40) for (let wx = x + 18; wx < x + w - 30; wx += 36) if (hash(i * 37 + wx + wy) > 0.45) { rr(wx, wy, 18, 20, 4); ctx.fill(); }
  }
  // ground
  ctx.fillStyle = '#86c98a'; ctx.fillRect(0, hz, W, H - hz);
  // road in perspective
  const vx = W / 2;
  ctx.fillStyle = '#6b7381';
  ctx.beginPath(); ctx.moveTo(vx - 70, hz); ctx.lineTo(vx + 70, hz); ctx.lineTo(W + 500, H); ctx.lineTo(-500, H); ctx.closePath(); ctx.fill();
  // dashes moving toward viewer
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 12; i++) {
    let z = ((i / 12) + (scroll / 2600)) % 1; // 0 far, 1 near
    const p0 = Math.pow(z, 2.2), p1 = Math.pow(Math.min(1, z + 0.035), 2.2);
    const y0 = lerp(hz, H, p0), y1 = lerp(hz, H, p1);
    const w0 = lerp(2, 40, p0), w1 = lerp(2, 40, p1);
    ctx.beginPath(); ctx.moveTo(vx - w0 / 2, y0); ctx.lineTo(vx + w0 / 2, y0); ctx.lineTo(vx + w1 / 2, y1); ctx.lineTo(vx - w1 / 2, y1); ctx.closePath(); ctx.fill();
  }
  // trees on both sides coming closer
  for (let i = 0; i < 8; i++) {
    let z = ((i / 8) + scroll / 3000) % 1;
    const p = Math.pow(z, 2);
    const y = lerp(hz, H + 200, p), s = lerp(0.1, 2.4, p);
    for (const side of [-1, 1]) {
      const x = vx + side * lerp(160, 1500, p);
      ctx.fillStyle = '#9a6b45'; rr(x - 10 * s, y - 120 * s, 20 * s, 120 * s, 6 * s); ctx.fill();
      circle(x, y - 150 * s, 60 * s, '#4fb35f'); circle(x - 40 * s, y - 120 * s, 42 * s, '#5cc46a'); circle(x + 40 * s, y - 120 * s, 42 * s, '#5cc46a');
    }
  }
  // the bus, front view
  const by = -8 * bounce(t);
  ctx.save(); ctx.translate(W / 2, 1000 + by);
  const z = 1 + 0.015 * bounce(t);
  ctx.scale(z, z);
  ellipse(0, 10, 560, 30, 0, 'rgba(0,0,0,0.2)');
  ctx.fillStyle = '#3b3b48'; rr(-470, -90, 130, 100, 30); ctx.fill(); rr(340, -90, 130, 100, 30); ctx.fill();
  ctx.fillStyle = '#3ec6b5'; rr(-540, -800, 1080, 760, 110); ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = '#2a9d8f'; ctx.stroke();
  // destination sign
  ctx.fillStyle = '#20384a'; rr(-260, -770, 520, 80, 24); ctx.fill();
  ctx.font = '800 50px KR'; ctx.fillStyle = '#ffd166'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('くるくるバス', 0, -728);
  // windshield
  ctx.save(); rr(-470, -670, 940, 330, 60); ctx.fillStyle = '#cfefff'; ctx.fill(); ctx.clip();
  // interior: driver bear on viewer's left, friends behind
  ctx.fillStyle = '#ff8a5b'; rr(-430, -440, 860, 160, 30); ctx.fill();
  rabbit(130, -455 - 6 * bounce(t + 0.2), 62, false, t);
  chick(330, -440 - 6 * bounce(t + 0.4), 58, false, t);
  bear(-240, -470 - 5 * bounce(t), 85, beatPhase(t) < 0.5, t);
  ctx.fillStyle = '#4a4f5c'; ctx.beginPath(); ctx.ellipse(-240, -350, 110, 26, 0, 0, TAU); ctx.lineWidth = 14; ctx.strokeStyle = '#4a4f5c'; ctx.stroke();
  // raindrops on glass
  for (let i = 0; i < 40; i++) {
    const x = -460 + hash(i * 3) * 920, y0 = -660 + hash(i * 5) * 320;
    const y = -660 + ((y0 + 660 + t * (20 + hash(i) * 30)) % 320);
    ellipse(x, y, 7, 10, 0, 'rgba(255,255,255,0.55)');
  }
  glare(-470, -670, 600, 330);
  ctx.restore();
  rr(-470, -670, 940, 330, 60); ctx.lineWidth = 12; ctx.strokeStyle = '#2a9d8f'; ctx.stroke();
  // wipers: sweep once per beat while it rains
  const v = V(1);
  const on = smooth(v.start - 0.6, v.start, t) * (1 - smooth(v.end, v.end + 0.4, t));
  const ph = t / B;
  const sweep = (Math.floor(ph) % 2 === 0) ? easeInOutSine(ph % 1) : 1 - easeInOutSine(ph % 1);
  const ang = lerp(-0.12, -Math.PI + 0.35, on * sweep);
  for (const px of [-300, 120]) {
    ctx.save(); ctx.translate(px, -350); ctx.rotate(ang);
    ctx.strokeStyle = '#2b2f38'; ctx.lineCap = 'round';
    ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(300, 0); ctx.stroke();
    ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(90, 8); ctx.lineTo(320, 8); ctx.stroke();
    ctx.restore();
    circle(px, -350, 16, '#2b2f38');
  }
  // face: headlight eyes, smile grille, cheeks
  const blink = (t % 3.7) < 0.12;
  for (const s of [-1, 1]) {
    circle(s * 360, -215, 80, '#fff'); ctx.lineWidth = 10; ctx.strokeStyle = '#2a9d8f'; ctx.stroke();
    if (blink) { ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(s * 360 - 45, -215); ctx.lineTo(s * 360 + 45, -215); ctx.stroke(); }
    else { ellipse(s * 360 + s * 8, -205, 36, 44, 0, INK); circle(s * 360 + s * 8 + 12, -222, 13, '#fff'); }
    ellipse(s * 380, -110, 50, 28, 0, 'rgba(255,120,140,0.55)');
  }
  ctx.fillStyle = '#e8505b';
  ctx.beginPath(); ctx.moveTo(-170, -250); ctx.quadraticCurveTo(0, -60, 170, -250); ctx.closePath(); ctx.fill();
  ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.stroke();
  ctx.fillStyle = '#ff9aa2'; ellipse(0, -150, 60, 28, 0, '#ff9aa2');
  ctx.fillStyle = '#c9d1d9'; rr(-560, -80, 1120, 50, 25); ctx.fill();
  ctx.restore();
  // rain streaks in front of everything
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;
  for (let i = 0; i < 140; i++) {
    const x = hash(i) * (W + 200) - 100;
    const y = ((hash(i + 50) * H + t * (900 + hash(i + 9) * 500)) % (H + 100)) - 50;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 10, y + 40); ctx.stroke();
  }
}
const easeInOutSine = k => -(Math.cos(Math.PI * clamp(k)) - 1) / 2;
function cloudGrey(x, y, s) {
  ctx.fillStyle = '#e3e9f2';
  for (const [dx, dy, r] of [[-60, 10, 45], [-15, -15, 60], [45, 0, 50], [85, 18, 35], [0, 25, 45]]) { circle(x + dx * s, y + dy * s, r * s); ctx.fill(); }
}

// ------------------------------------------------------------ pops (onomatopoeia text + particles)
const POP_STYLE = {
  0: { col: '#ff6b6b', anchor: () => [BUS_X + 280, ROAD_Y - 260] },
  1: { col: '#4d96ff', anchor: () => [W / 2, 215] },
  2: { col: '#ffb703', anchor: () => [BUS_X + 640, ROAD_Y - 420] },
  3: { col: '#8e7dff', anchor: () => [BUS_X + 660, ROAD_Y - 470] },
  4: { col: '#ff4d4d', anchor: () => [BUS_X + 280, ROAD_Y - 660] },
  5: { col: '#ffb703', anchor: () => [BUS_X - 219, ROAD_Y - 560] },
  6: { col: '#ff7aa2', anchor: () => [BUS_X + 380, ROAD_Y - 560] },
  7: { col: '#06d6a0', anchor: () => [BUS_X, ROAD_Y - 700] },
};
function outlinedText(text, x, y, size, fill, outline = '#fff', ow = 0.22) {
  ctx.font = `800 ${size}px KR`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = size * ow; ctx.strokeStyle = outline; ctx.strokeText(text, x, y);
  ctx.fillStyle = fill; ctx.fillText(text, x, y);
}
function drawPops(t, front) {
  for (const p of POPS) {
    const age = t - p.t;
    if (age < 0 || age > 1.1) continue;
    if ((p.verse === 1) !== front) continue;
    const st = POP_STYLE[p.verse];
    let [x, y] = st.anchor();
    const j = p.n % 3;
    x += (j - 1) * (front ? 470 : 175);
    y += (j === 1 ? -40 : 0) - age * 60;
    const s = easeOutBack(age / 0.25) * (1 - smooth(0.7, 1.1, age) * 0.3);
    ctx.save(); ctx.globalAlpha = 1 - smooth(0.75, 1.1, age);
    ctx.translate(x, y); ctx.rotate((j - 1) * 0.12); ctx.scale(s, s);
    outlinedText(p.text, 0, 0, front ? 104 : 92, st.col, '#ffffff', 0.24);
    ctx.restore();
    // little stars
    ctx.save(); ctx.globalAlpha = 1 - smooth(0.4, 0.9, age);
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * TAU + p.n, d = 40 + age * 260;
      star(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, 14 * (1 - age), ['#ffd93d', '#ff6b6b', '#4d96ff', '#6bcb77'][k % 4]);
    }
    ctx.restore();
  }
}
function star(x, y, r, c) {
  if (r <= 0) return;
  ctx.fillStyle = c; ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr_ = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr_, y + Math.sin(a) * rr_); }
  ctx.closePath(); ctx.fill();
}
function drawSteam(t) {
  for (const p of popsFor(3)) {
    const age = t - p.t; if (age < 0 || age > 1) continue;
    for (let k = 0; k < 5; k++) {
      const x = BUS_X + 214 + (k - 2) * 40 + age * (k - 2) * 60, y = ROAD_Y - 80 - age * 120 - hash(k + p.n) * 30;
      ctx.save(); ctx.globalAlpha = 0.8 * (1 - age); circle(x, y, 28 + age * 40, '#ffffff'); ctx.restore();
    }
  }
}
function drawMotionLines(t) {
  // speed lines behind the bus while moving
  const s = speedAt(t) / 330;
  if (s < 0.2) return;
  ctx.save(); ctx.globalAlpha = 0.5 * s; ctx.strokeStyle = '#ffffff'; ctx.lineCap = 'round'; ctx.lineWidth = 10;
  const bx = busXAt(t);
  for (let i = 0; i < 4; i++) {
    const y = ROAD_Y - 140 - i * 110, len = 80 + 40 * Math.sin(t * 9 + i);
    const x0 = bx - 520 - ((t * 400 + i * 60) % 120);
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 - len, y); ctx.stroke();
  }
  ctx.restore();
}
function drawWheelSwirl(t) {
  const v = V(0);
  const k = smooth(v.lines[0].chunks[6].t - 0.2, v.lines[0].chunks[6].t, t) * (1 - smooth(v.lines[3].t1, v.lines[3].t1 + 0.4, t));
  if (k <= 0) return;
  for (const wx of [-280, 280]) {
    ctx.save(); ctx.translate(BUS_X + wx, ROAD_Y - 75); ctx.rotate(-t * 6);
    ctx.globalAlpha = 0.85 * k; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ['#ff6b6b', '#ffd93d', '#4d96ff'].forEach((c, i) => { ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(0, 0, 100 + i * 18, i * 2, i * 2 + 1.6); ctx.stroke(); });
    ctx.restore();
  }
}
function drawNotes(t, x, y, n, seed) {
  for (let i = 0; i < n; i++) {
    const ph = (t * 0.6 + hash(seed + i)) % 1;
    const nx = x + Math.sin(ph * 6 + i) * 60 + (i - n / 2) * 70, ny = y - ph * 260;
    ctx.save(); ctx.globalAlpha = Math.sin(ph * Math.PI);
    ctx.fillStyle = ['#ff6b6b', '#4d96ff', '#ffb703', '#06d6a0'][i % 4];
    ellipse(nx, ny, 16, 12, -0.4, null); ctx.fill();
    ctx.fillRect(nx + 12, ny - 52, 6, 52);
    ctx.beginPath(); ctx.moveTo(nx + 18, ny - 52); ctx.quadraticCurveTo(nx + 44, ny - 40, nx + 34, ny - 20); ctx.lineWidth = 6; ctx.strokeStyle = ctx.fillStyle; ctx.stroke();
    ctx.restore();
  }
}
function drawConfetti(t) {
  const v = V(7);
  const k = smooth(v.lines[0].chunks[6].t - 0.1, v.lines[0].chunks[6].t + 0.3, t) * (1 - smooth(TL.outro_start + 3, TL.outro_start + 6, t));
  if (k <= 0) return;
  ctx.save(); ctx.globalAlpha = k;
  for (let i = 0; i < 120; i++) {
    const x = (hash(i) * (W + 200) + Math.sin(t * 2 + i) * 40) - 100;
    const y = ((hash(i + 3) * H + t * (160 + hash(i + 7) * 140)) % (H + 60)) - 30;
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 3 + i);
    ctx.fillStyle = ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#c77dff', '#ff9ff3'][i % 6];
    ctx.fillRect(-9, -5, 18, 10); ctx.restore();
  }
  ctx.restore();
}

// ------------------------------------------------------------ camera
function camAt(t) {
  const def = { x: W / 2, y: H / 2, z: 1 };
  const wins = [];
  const v0 = V(0), v2 = V(2), v3 = V(3), v4 = V(4), v5 = V(5), v6 = V(6);
  wins.push([v0.lines[1].t0 - 0.2, v0.lines[2].t1 - 0.2, { x: BUS_X + 230, y: ROAD_Y - 150, z: 1.75 }]);
  wins.push([v2.lines[1].t0 - 0.2, v2.lines[2].t1 - 0.2, { x: BUS_X + 420, y: ROAD_Y - 330, z: 1.4 }]);
  wins.push([v3.start + 0.6, v3.lines[3].t1 - 0.3, { x: BUS_X + 80, y: ROAD_Y - 260, z: 1.22 }]);
  wins.push([v4.start + 0.8, v4.lines[3].t1 - 0.3, { x: BUS_X + 330, y: ROAD_Y - 330, z: 1.15 }]);
  wins.push([v5.start + 0.4, v5.lines[3].t1 - 0.3, { x: BUS_X - 219, y: ROAD_Y - 400, z: 2.2 }]);
  wins.push([v6.start + 0.4, v6.lines[3].t1 - 0.3, { x: BUS_X + 370, y: ROAD_Y - 400, z: 2.2 }]);
  // intro: wide shot with the bus low in frame so the title has room
  const iw = 1 - smooth(TL.intro_end - 1.6, TL.intro_end - 0.2, t);
  if (iw > 0) return { x: W / 2, y: lerp(def.y, 330, iw), z: lerp(1, 0.75, iw) };
  for (const [a, b, tg] of wins) {
    const w = smooth(a - 0.7, a, t) * (1 - smooth(b, b + 0.7, t));
    if (w > 0) return { x: lerp(def.x, tg.x, w), y: lerp(def.y, tg.y, w), z: lerp(1, tg.z, w) };
  }
  return def;
}

// ------------------------------------------------------------ overlays: lyrics, badge, title
function lineAt(t) {
  let cur = null;
  for (const v of TL.verses) for (const l of v.lines) if (t >= l.t0 - 0.45 && t <= l.t1 + 0.6) cur = l;
  return cur;
}
function drawLyrics(t) {
  const l = lineAt(t);
  if (!l) return;
  const size = 78;
  ctx.font = `800 ${size}px KR`;
  const widths = l.chunks.map(c => ctx.measureText(c.text).width);
  const gap = 4;
  const total = widths.reduce((a, b) => a + b, 0) + gap * (widths.length - 1);
  const app = smooth(l.t0 - 0.45, l.t0 - 0.2, t);
  const cx = W / 2, cy = 1000;
  const bw = total + 110, bh = 118;
  ctx.save();
  ctx.globalAlpha = app;
  ctx.translate(0, (1 - app) * 30);
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; rr(cx - bw / 2 + 6, cy - bh / 2 + 8, bw, bh, 59); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.96)'; rr(cx - bw / 2, cy - bh / 2, bw, bh, 59); ctx.fill();
  ctx.lineWidth = 8; ctx.strokeStyle = '#3ec6b5'; ctx.stroke();
  let x = cx - total / 2;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  l.chunks.forEach((c, i) => {
    const w = widths[i];
    const k = clamp((t - c.t) / Math.min(c.d, 0.35));
    const jump = c.t <= t && t < c.t + 0.18 ? -10 * Math.sin(Math.PI * (t - c.t) / 0.18) : 0;
    ctx.fillStyle = '#5a5566'; ctx.fillText(c.text, x, cy + 4);
    if (k > 0) {
      ctx.save(); ctx.beginPath(); ctx.rect(x - 4, cy - 80, (w + 8) * k, 160); ctx.clip();
      ctx.lineJoin = 'round'; ctx.lineWidth = 10; ctx.strokeStyle = '#fff';
      ctx.strokeText(c.text, x, cy + 4 + jump);
      ctx.fillStyle = c.pop ? '#ff5a36' : '#ff7a59'; ctx.fillText(c.text, x, cy + 4 + jump);
      ctx.restore();
    }
    x += w + gap;
  });
  // bouncing ball over the current chunk
  let bi = -1;
  l.chunks.forEach((c, i) => { if (t >= c.t - 0.05) bi = i; });
  if (bi >= 0 && t < l.t1 + 0.1) {
    let bx = cx - total / 2;
    for (let i = 0; i < bi; i++) bx += widths[i] + gap;
    bx += widths[bi] / 2;
    const c = l.chunks[bi];
    const ph = clamp((t - c.t) / Math.max(0.2, c.d));
    const by = cy - 82 - 26 * Math.sin(Math.PI * Math.min(1, ph * 1.4));
    circle(bx, by, 15, '#ffd23f'); ctx.lineWidth = 4; ctx.strokeStyle = '#ff9f1c'; ctx.stroke();
  }
  ctx.restore();
}
function drawBadge(t) {
  TL.verses.forEach((v, i) => {
    const k = smooth(v.start - 0.6, v.start - 0.1, t) * (1 - smooth(v.end - 0.5, v.end, t));
    if (k <= 0) return;
    ctx.save(); ctx.globalAlpha = k; ctx.translate(-(1 - k) * 80, 0);
    ctx.font = '800 50px KR';
    const w = ctx.measureText(v.label).width + 150;
    ctx.fillStyle = 'rgba(255,255,255,0.95)'; rr(40, 36, w, 96, 48); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = '#3ec6b5'; ctx.stroke();
    circle(100, 84, 36, '#ff7a59');
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(i + 1), 100, 86);
    ctx.fillStyle = '#3a3346'; ctx.textAlign = 'left'; ctx.fillText(v.label, 150, 86);
    ctx.restore();
  });
}
function drawTitle(t) {
  const out = smooth(TL.intro_end - 1.0, TL.intro_end - 0.2, t);
  if (out >= 1) return;
  const title = 'くるくるバス';
  ctx.save();
  ctx.translate(0, -out * 500);
  const chars = [...title];
  const size = 170, cols = ['#ff6b6b', '#ffb703', '#06d6a0', '#4d96ff', '#c77dff', '#ff7aa2'];
  ctx.font = `800 ${size}px KR`;
  const total = chars.reduce((a, c) => a + ctx.measureText(c).width, 0);
  let x = W / 2 - total / 2;
  chars.forEach((c, i) => {
    const w = ctx.measureText(c).width;
    const t0 = 1.0 + i * 0.14;
    const s = easeOutBack((t - t0) / 0.4);
    const bob = Math.sin((t - t0) * 5 + i) * 8 * clamp(t - t0 - 0.4);
    if (s > 0) {
      ctx.save(); ctx.translate(x + w / 2, 230 + bob); ctx.scale(s, s); ctx.rotate((i % 2 ? 1 : -1) * 0.05);
      outlinedText(c, 0, 0, size, cols[i % cols.length], '#ffffff', 0.2);
      ctx.restore();
    }
    x += w;
  });
  const sk = easeOutBack((t - 2.4) / 0.5);
  if (sk > 0) {
    ctx.save(); ctx.translate(W / 2, 380); ctx.scale(sk, sk);
    ctx.font = '800 64px KR';
    const w = ctx.measureText('〜 バスのうた 〜').width + 80;
    ctx.fillStyle = '#ff7a59'; rr(-w / 2, -48, w, 96, 48); ctx.fill();
    outlinedText('〜 バスのうた 〜', 0, 2, 64, '#ffffff', '#ff7a59', 0.0);
    ctx.restore();
  }
  ctx.restore();
}
function drawEnding(t) {
  const t0 = TL.outro_start + 4.6;
  const k = easeOutBack((t - t0) / 0.6);
  if (k <= 0) return;
  ctx.save(); ctx.translate(W / 2, 420 + Math.sin(t * 3) * 10); ctx.scale(k, k);
  outlinedText('またね！', 0, 0, 200, '#ff6b6b', '#ffffff', 0.2);
  ctx.restore();
  const k2 = easeOutBack((t - t0 - 0.8) / 0.5);
  if (k2 > 0) { ctx.save(); ctx.translate(W / 2, 600); ctx.scale(k2, k2); outlinedText('おしまい', 0, 0, 76, '#3ec6b5', '#ffffff', 0.25); ctx.restore(); }
}
function transitionOverlay(t) {
  for (const T of [V(1).start - 0.45, V(2).start - 0.45]) {
    const d = Math.abs(t - T);
    if (d < 0.38) {
      const k = 1 - d / 0.38;
      const r = easeInOutSine(k) * 1250;
      ctx.save();
      circle(W / 2, H / 2, r, '#fff1d6');
      ctx.globalAlpha = smooth(0.6, 1, k);
      outlinedText('🚌', W / 2, H / 2, 160, '#000', '#fff1d6', 0);
      ctx.restore();
    }
  }
}

// ------------------------------------------------------------ frame
function renderSide(t, opts = {}) {
  const scroll = scrollAt(t);
  const cam = opts.cam || camAt(t);
  ctx.save();
  ctx.translate(W / 2, H / 2); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y);
  drawSkySide(t, scroll);
  drawTown(scroll);
  drawRoadSide(scroll);
  // music notes floating above the bus in the final verse
  if (t > V(7).start && t < TL.outro_start + 6) drawNotes(t, busXAt(t), ROAD_Y - 650, 5, 3);
  drawMotionLines(t);
  // horn burst intensity
  let hornK = 0;
  for (const p of popsFor(2)) if (t >= p.t && t < p.t + 0.4) hornK = Math.max(hornK, 1 - (t - p.t) / 0.4);
  drawBus(t, busXAt(t), ROAD_Y, { hornK });
  drawWheelSwirl(t);
  drawSteam(t);
  // foreground props
  if (t > V(3).start - 6 && t < V(4).start + 2) {
    const sx = STOP_DOOR - scrollAt(t);
    busStop(t, sx);
    const v = V(3);
    const doorX = sx + (BUS_X + 214 - STOP_POLE_X);
    waitingPassenger(t, 'cat', sx + 300, doorX, v.lines[1].t0 - 0.3, v.lines[1].t1 - 0.2);
    waitingPassenger(t, 'pig', sx + 470, doorX, v.lines[2].t0 - 0.6, v.lines[2].t1);
  }
  if (t > V(4).start - 8 && t < V(5).start + 3) trafficLight(t, STOP_SIGNAL - scrollAt(t));
  if (!opts.thumb) drawPops(t, false);
  drawConfetti(t);
  ctx.restore();
}
function render(t, opts = {}) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const front = t >= V(1).start - 0.45 && t < V(2).start - 0.45;
  if (front) {
    drawFrontScene(t);
    drawPops(t, true);
  } else renderSide(t, opts);
  if (!opts.thumb) {
    drawTitle(t);
    drawEnding(t);
    drawBadge(t);
    drawLyrics(t);
    transitionOverlay(t);
  }
}

function renderThumb() {
  const t = V(7).lines[0].chunks[7].t + 0.05;
  render(t, { thumb: true, cam: { x: BUS_X + 10, y: 340, z: 1.0 } });
  // dim lower area & big title
  const g = ctx.createLinearGradient(0, 0, 0, 420);
  g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 420);
  const chars = [...'くるくるバス'], cols = ['#ff6b6b', '#ffb703', '#06d6a0', '#4d96ff', '#c77dff', '#ff7aa2'];
  ctx.font = '800 230px KR';
  const total = chars.reduce((a, c) => a + ctx.measureText(c).width, 0);
  let x = W / 2 - total / 2;
  chars.forEach((c, i) => {
    const w = ctx.measureText(c).width;
    ctx.save(); ctx.translate(x + w / 2, 150 + (i % 2 ? 18 : -10)); ctx.rotate((i % 2 ? 1 : -1) * 0.06);
    outlinedText(c, 0, 0, 230, cols[i], '#ffffff', 0.22);
    ctx.restore();
    x += w;
  });
  ctx.save(); ctx.translate(W / 2 + 560, 330); ctx.rotate(-0.05);
  ctx.font = '800 78px KR'; const w = ctx.measureText('バスのうた').width + 100;
  ctx.fillStyle = '#ff7a59'; rr(-w / 2, -58, w, 116, 58); ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = '#fff'; ctx.stroke();
  outlinedText('バスのうた', 0, 2, 78, '#ffffff', '#ff7a59', 0);
  ctx.restore();
}

// ------------------------------------------------------------ overlay-only mode (for the Blender 3D version)
// Screen positions (1920x1080) where each verse's sound word pops, matched to the 3D camera shots.
const POP_SCREEN = { 0: [1300, 330, 175], 1: [960, 190, 470], 2: [1450, 360, 175], 3: [1350, 330, 175],
  4: [720, 250, 175], 5: [960, 200, 200], 6: [1350, 220, 190], 7: [960, 230, 220] };
function drawPopsScreen(t) {
  for (const p of POPS) {
    const age = t - p.t;
    if (age < 0 || age > 1.1) continue;
    const [ax, ay, spread] = POP_SCREEN[p.verse];
    const j = p.n % 3;
    const x = ax + (j - 1) * spread, y = ay + (j === 1 ? -40 : 0) - age * 60;
    const s = easeOutBack(age / 0.25) * (1 - smooth(0.7, 1.1, age) * 0.3);
    ctx.save(); ctx.globalAlpha = 1 - smooth(0.75, 1.1, age);
    ctx.translate(x, y); ctx.rotate((j - 1) * 0.12); ctx.scale(s, s);
    outlinedText(p.text, 0, 0, p.verse === 1 ? 104 : 96, POP_STYLE[p.verse].col, '#ffffff', 0.24);
    ctx.restore();
    ctx.save(); ctx.globalAlpha = 1 - smooth(0.4, 0.9, age);
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * TAU + p.n, d = 40 + age * 260;
      star(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, 14 * (1 - age), ['#ffd93d', '#ff6b6b', '#4d96ff', '#6bcb77'][k % 4]);
    }
    ctx.restore();
  }
}
window.renderOverlay = function (t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  drawPopsScreen(t);
  drawTitle(t);
  drawEnding(t);
  drawBadge(t);
  drawLyrics(t);
  transitionOverlay(t);
  return cv.toDataURL('image/png');
};

window.init = async function (timeline) {
  TL = timeline; B = TL.beat;
  POPS = [];
  TL.verses.forEach((v, vi) => {
    let n = 0;
    v.lines.forEach(l => l.chunks.forEach(c => { if (c.pop) POPS.push({ t: c.t, d: c.d, text: c.text, verse: vi, n: n++ }); }));
  });
  buildScroll();
  // world x positions of props, so they line up with the stopped bus
  STOP_DOOR = scrollAt(V(3).bar1 + 4 * B) + STOP_POLE_X;
  STOP_SIGNAL = scrollAt(V(4).bar1 + 4 * B) + BUS_X + 700;
  await document.fonts.load('800 50px KR');
  await document.fonts.load('700 50px KR');
  return TL.duration;
};
window.renderFrame = function (t, quality = 0.92) {
  render(t);
  return cv.toDataURL('image/jpeg', quality);
};
window.renderThumbPNG = function () { renderThumb(); return cv.toDataURL('image/png'); };
window.renderAt = t => render(t);
