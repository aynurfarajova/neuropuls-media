// NeuroPuls: AI saytda özü klikləyir (browser-use). Marker sketch / doodle 2D on ivory sketchbook paper. Pure function of time.
import * as M from './lib/motion.js';
import TX from './lang.js';
const { W, H, E, prog, lerp, font, fill } = M;
const C = { ink: '#0F1516', blue: '#5FCBEF', blueD: '#1A88B8', orange: '#D97757', ivory: '#F7F2E8', muted: '#59636A', grid: 'rgba(26,136,184,0.07)', paper: '#FFFDF8' };
const SC = [0, 3.5, 8, 13.5, 20, 25.5];
const OUT = SC[5];
const SAFE = { x: 60, y: 220, w: 840 };
const CX = 500;
const c01 = (x) => Math.min(1, Math.max(0, x));
const sp = (t, t0, cfg = M.SPRING.bouncy) => (t <= t0 ? 0 : M.spring(t - t0, cfg));

// ---------------------------------------------------------------- marker primitives
let T = 0;                                   // current time, for line boil
const boil = () => Math.floor(T * 8);        // lines re-wobble 8x per second (hand-drawn "boil")
function densify(pts, step = 22) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / step));
    for (let k = 1; k <= n; k++) out.push([lerp(ax, bx, k / n), lerp(ay, by, k / n)]);
  }
  return out;
}
function jit(pts, seed, amp) {
  const b = boil();
  return pts.map(([x, y], i) => [x + amp * M.noise1(i * 0.35 + b * 1.7, seed), y + amp * M.noise1(i * 0.35 + b * 1.7, seed + 9)]);
}
// draw-on polyline: p 0..1 of its length
function mline(ctx, pts, p, { col = C.ink, w = 8, seed = 1, amp = 2.2, alpha = 1 } = {}) {
  if (p <= 0) return null;
  const d = jit(densify(pts), seed, amp);
  const L = []; let tot = 0;
  for (let i = 1; i < d.length; i++) { tot += Math.hypot(d[i][0] - d[i - 1][0], d[i][1] - d[i - 1][1]); L.push(tot); }
  const lim = tot * c01(p);
  ctx.save(); ctx.globalAlpha *= alpha; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(...d[0]);
  let tip = d[0];
  for (let i = 1; i < d.length; i++) {
    if (L[i - 1] <= lim) { ctx.lineTo(...d[i]); tip = d[i]; } else { const prev = i > 1 ? L[i - 2] : 0; const f = (lim - prev) / (L[i - 1] - prev); tip = [lerp(d[i - 1][0], d[i][0], f), lerp(d[i - 1][1], d[i][1], f)]; ctx.lineTo(...tip); break; }
  }
  ctx.stroke(); ctx.restore();
  return tip;
}
const rectPts = (x, y, w, h, o = 10) => [[x - o, y + 3], [x + w, y], [x + w + 2, y + h], [x, y + h + 2], [x + 2, y - o]];
function mrect(ctx, x, y, w, h, p, o = {}) { return mline(ctx, rectPts(x, y, w, h), p, o); }
function circPts(x, y, r, n = 40, over = 0.08) { const a = []; for (let i = 0; i <= n * (1 + over); i++) { const q = -Math.PI / 2 + i / n * M.TAU; a.push([x + r * Math.cos(q), y + r * Math.sin(q)]); } return a; }
// highlighter hatch fill inside a path-builder, swept left -> right by p
function hatch(ctx, shape, bx, by, bw, bh, p, col = C.blue, alpha = 0.85, gap = 15) {
  if (p <= 0) return;
  ctx.save(); shape(ctx); ctx.clip();
  ctx.beginPath(); ctx.rect(bx - 40, by - 40, (bw + 80) * c01(p), bh + 80); ctx.clip();
  ctx.globalAlpha *= alpha; ctx.strokeStyle = col; ctx.lineWidth = gap * 0.95; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let x = bx - bh; x < bx + bw + 20; x += gap) { const j = 3 * (M.hash01(Math.round(x), boil()) - 0.5); ctx.moveTo(x + j, by + bh + 10); ctx.lineTo(x + bh + j, by - 10); }
  ctx.stroke(); ctx.restore();
}
const rectShape = (x, y, w, h) => (c) => { c.beginPath(); c.rect(x, y, w, h); };
function scribble(ctx, x, y, w, p, seed, col = C.ink) { // handwriting-like squiggle that writes itself
  const pts = []; const n = Math.max(6, Math.round(w / 18));
  for (let i = 0; i <= n; i++) pts.push([x + i / n * w, y + (i % 2 ? -12 : 10) * (0.6 + 0.4 * M.hash01(i, seed))]);
  return mline(ctx, pts, p, { col, w: 6, seed, amp: 1.5 });
}
function mcheck(ctx, x, y, s, p, col = C.orange) { return mline(ctx, [[x - s, y], [x - s * 0.3, y + s * 0.7], [x + s, y - s * 0.8]], p, { col, w: 12, seed: 77, amp: 1.5 }); }
function cursor(ctx, x, y, s = 1, ai = false, a = 1) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(1.7 * s, 1.7 * s);
  const pts = [[0, 0], [0, 34], [9, 26], [15, 40], [21, 37], [15, 24], [27, 24], [0, 0]];
  ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(...q) : ctx.moveTo(...q))); ctx.closePath();
  ctx.fillStyle = ai ? C.orange : '#FFFFFF'; ctx.fill();
  ctx.restore();
  mline(ctx, pts.map(([px, py]) => [x + px * 1.7 * s, y + py * 1.7 * s]), 1, { w: 5, seed: 31, amp: 1, alpha: a });
  if (ai) { // little "AI" tag riding with the cursor
    ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = C.ink; M.rrect(ctx, x + 40 * s, y + 56 * s, 74, 46, 12); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = font(30, 800, 'Display'); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText('AI', x + 40 * s + 37, y + 56 * s + 34); ctx.restore();
  }
}
function ring(ctx, x, y, t, tc, col = C.orange) { const d = t - tc; if (d < 0 || d > 0.45) return; mline(ctx, circPts(x, y, 16 + d / 0.45 * 52, 28, 0), 1, { col, w: 6, seed: 5, amp: 1.5, alpha: 1 - d / 0.45 }); }
// cursor path through keyframes [[time, x, y], ...]
function path(t, keys) {
  if (t <= keys[0][0]) return [keys[0][1], keys[0][2]];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const e = E.inOutCubic(prog(t, keys[i - 1][0], keys[i][0])); return [lerp(keys[i - 1][1], keys[i][1], e), lerp(keys[i - 1][2], keys[i][2], e)]; }
  const k = keys[keys.length - 1]; return [k[1], k[2]];
}
const press = (t, clicks) => { let s = 1; clicks.forEach((c) => { const d = t - c; if (d >= 0 && d < 0.18) s = 1 - 0.16 * Math.sin(d / 0.18 * Math.PI); }); return s; };

// a sketched browser window; p = draw-on progress of the frame, returns content box
function browser(ctx, x, y, w, h, p, seed = 3) {
  ctx.save(); ctx.globalAlpha *= c01(p * 3); ctx.fillStyle = C.paper; ctx.shadowColor = 'rgba(15,21,22,0.10)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12; M.rrect(ctx, x, y, w, h, 18); ctx.fill(); ctx.restore();
  mrect(ctx, x, y, w, h, p, { seed, w: 9 });
  const q = prog(p, 0.5, 1);
  mline(ctx, [[x, y + 66], [x + w, y + 66]], q, { seed: seed + 1, w: 7 });
  [0, 1, 2].forEach((i) => mline(ctx, circPts(x + 34 + i * 30, y + 33, 9, 16, 0.1), prog(q, i * 0.15, 0.5 + i * 0.15), { col: i === 0 ? C.orange : C.ink, w: 5, seed: seed + 3 + i, amp: 0.8 }));
  hatch(ctx, rectShape(x + 140, y + 18, w - 180, 30), x + 140, y + 18, w - 180, 30, prog(q, 0.4, 1), 'rgba(15,21,22,0.12)', 1, 12);
  return { x: x + 30, y: y + 96, w: w - 60, h: h - 126 };
}

// ---------------------------------------------------------------- headline
function parse(line) { return line.split('*').map((s, i) => [s, i % 2 ? C.orange : C.ink]).filter((s) => s[0]); }
function lineW(ctx, segs) { return segs.reduce((a, s) => a + ctx.measureText(s[0]).width, 0); }
function drawLines(ctx, lines, t, t0, t1, base, y0) {
  ctx.textBaseline = 'alphabetic';
  ctx.font = font(base, 800, 'Display');
  const maxw = Math.max(...lines.map((l) => lineW(ctx, parse(l))));
  const size = Math.min(base, base * SAFE.w / maxw);
  ctx.font = font(size, 800, 'Display');
  const o = E.outQuint(prog(t, t1 - 0.3, t1));
  lines.forEach((l, k) => {
    const a = k * 0.12;
    const p = E.outBack(prog(t, t0 + a, t0 + a + 0.5), 1.3);
    const y = y0 + size + k * size * 1.16;
    if (p <= 0) return;
    const segs = parse(l);
    let x = CX - lineW(ctx, segs) / 2;
    ctx.globalAlpha = Math.max(0, Math.min(1, p * 1.6) * (1 - o));
    for (const [str, col] of segs) {
      const sw = ctx.measureText(str).width;
      if (col === C.orange) mline(ctx, [[x + 4, y + 16], [x + sw * 0.5, y + 20], [x + sw - 2, y + 14]], prog(t, t0 + a + 0.35, t0 + a + 0.85), { col: C.blue, w: 10, seed: 40 + k, amp: 1.5, alpha: 1 - o });
      ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.fillText(str, x, y + (1 - p) * 50 - o * 30); x += sw;
    }
    ctx.globalAlpha = 1;
  });
}
function src(ctx, t, a, b) {
  const al = E.outQuint(prog(t, a, a + 0.6)) * (1 - prog(t, b - 0.3, b));
  ctx.globalAlpha = al * 0.8; ctx.fillStyle = C.ink; ctx.font = font(30, 500, 'UI'); ctx.textAlign = 'center'; ctx.fillText(TX.src, CX, 1390); ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- scenes
function scene1(ctx, t) {
  const b = browser(ctx, 170, 720, 660, 560, prog(t, 0.25, 1.25));
  const q = prog(t, 1.0, 1.6);
  mline(ctx, [[b.x + 10, b.y + 30], [b.x + 380, b.y + 30]], q, { w: 14, seed: 11 });
  [0, 1].forEach((i) => mline(ctx, [[b.x + 10, b.y + 90 + i * 44], [b.x + 520 - i * 140, b.y + 90 + i * 44]], prog(q, 0.2 + i * 0.2, 1), { w: 7, seed: 12 + i, col: C.muted }));
  const bx = 330, by = 1110, bw = 340, bh = 92;
  mrect(ctx, bx, by, bw, bh, prog(t, 1.3, 1.8), { seed: 14, w: 8 });
  hatch(ctx, rectShape(bx, by, bw, bh), bx, by, bw, bh, prog(t, 2.45, 2.85));
  const cp = path(t, [[1.6, 920, 1420], [2.35, bx + bw * 0.55, by + bh * 0.5]]);
  ring(ctx, cp[0], cp[1], t, 2.4);
  cursor(ctx, cp[0], cp[1], press(t, [2.4]), true, c01((t - 1.55) * 4));
  mcheck(ctx, bx + bw + 46, by + 30, 30, prog(t, 2.85, 3.15));
}
const TAPS = [4.7, 5.25, 5.8, 6.35, 6.9, 7.45];
function scene2(ctx, t) {
  // clock
  const cx = 270, cy = 840, r = 130;
  mline(ctx, circPts(cx, cy, r, 44, 0.06), prog(t, 3.6, 4.2), { seed: 21, w: 9 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * M.TAU; mline(ctx, [[cx + Math.cos(a) * (r - 22), cy + Math.sin(a) * (r - 22)], [cx + Math.cos(a) * (r - 8), cy + Math.sin(a) * (r - 8)]], prog(t, 4.0 + i * 0.02, 4.3 + i * 0.02), { w: 5, seed: 22 + i, amp: 0.6 }); }
  const spin = Math.max(0, t - 4.2);
  const am = -Math.PI / 2 + spin * 5.2, ah = -Math.PI / 2 + 0.9 + spin * 0.45;
  const hk = prog(t, 4.1, 4.4);
  mline(ctx, [[cx, cy], [cx + Math.cos(am) * (r - 30), cy + Math.sin(am) * (r - 30)]], hk, { col: C.orange, w: 9, seed: 35, amp: 0.8 });
  mline(ctx, [[cx, cy], [cx + Math.cos(ah) * (r - 62), cy + Math.sin(ah) * (r - 62)]], hk, { w: 11, seed: 36, amp: 0.8 });
  // notepad with tally marks
  const nx = 520, ny = 680, nw = 360, nh = 330;
  ctx.save(); ctx.globalAlpha = c01((t - 3.75) * 4); ctx.fillStyle = C.paper; ctx.shadowColor = 'rgba(15,21,22,0.10)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10; ctx.fillRect(nx, ny, nw, nh); ctx.restore();
  mrect(ctx, nx, ny, nw, nh, prog(t, 3.8, 4.4), { seed: 24, w: 8 });
  [0, 1, 2].forEach((i) => mline(ctx, [[nx + 24, ny + 96 + i * 82], [nx + nw - 24, ny + 96 + i * 82]], prog(t, 4.2 + i * 0.08, 4.6 + i * 0.08), { w: 4, seed: 25 + i, col: 'rgba(26,136,184,0.55)', amp: 0.8 }));
  TAPS.forEach((tc, i) => {
    const g = i < 5 ? i : 5; const p = prog(t, tc + 0.05, tc + 0.22);
    if (g < 4) { const x = nx + 50 + g * 36; mline(ctx, [[x, ny + 40], [x + 4, ny + 150]], p, { w: 9, seed: 50 + i }); }
    else if (g === 4) mline(ctx, [[nx + 30, ny + 130], [nx + 190, ny + 60]], p, { col: C.orange, w: 9, seed: 55 });
    else { const x = nx + 240; mline(ctx, [[x, ny + 40], [x + 4, ny + 150]], p, { w: 9, seed: 56 }); }
  });
  // the same button, tapped again and again
  const bx = 330, by = 1170, bw = 340, bh = 100;
  const bs = press(t, TAPS);
  ctx.save(); ctx.translate(bx + bw / 2, by + bh / 2); ctx.scale(bs, bs); ctx.translate(-(bx + bw / 2), -(by + bh / 2));
  mrect(ctx, bx, by, bw, bh, prog(t, 4.0, 4.5), { seed: 27, w: 9 });
  hatch(ctx, rectShape(bx, by, bw, bh), bx, by, bw, bh, 1, 'rgba(95,203,239,0.45)', 1);
  ctx.restore();
  const cp = path(t, [[4.2, 900, 1420], [4.65, bx + bw * 0.5, by + bh * 0.55]]);
  TAPS.forEach((tc) => ring(ctx, cp[0], cp[1], t, tc, C.ink));
  const lift = TAPS.reduce((a, tc) => a + 26 * M.bump(t, tc - 0.2, 0.2), 0);
  cursor(ctx, cp[0], cp[1] - lift, press(t, TAPS), false, c01((t - 4.15) * 4));
}
function scene3(ctx, t) {
  const b = browser(ctx, 110, 640, 780, 700, prog(t, 8.1, 8.9), 60);
  const f1 = [b.x + 20, b.y + 70, b.w - 40, 78], f2 = [b.x + 20, b.y + 200, b.w - 40, 78], bt = [b.x + 20, b.y + 350, 300, 92];
  mline(ctx, [[b.x + 20, b.y + 26], [b.x + 300, b.y + 26]], prog(t, 8.7, 9.0), { w: 12, seed: 61 });
  mrect(ctx, ...f1, prog(t, 8.8, 9.2), { seed: 62, w: 7 });
  mrect(ctx, ...f2, prog(t, 8.9, 9.3), { seed: 63, w: 7 });
  mrect(ctx, ...bt, prog(t, 9.0, 9.4), { seed: 64, w: 8 });
  const K = [9.55, 10.75, 11.85];
  scribble(ctx, f1[0] + 24, f1[1] + 40, f1[2] * 0.62, prog(t, K[0] + 0.1, K[0] + 0.85), 70, C.blueD);
  scribble(ctx, f2[0] + 24, f2[1] + 40, f2[2] * 0.48, prog(t, K[1] + 0.1, K[1] + 0.75), 71, C.blueD);
  hatch(ctx, rectShape(...bt), bt[0], bt[1], bt[2], bt[3], prog(t, K[2] + 0.05, K[2] + 0.4));
  mcheck(ctx, bt[0] + bt[2] + 50, bt[1] + 34, 30, prog(t, K[2] + 0.4, K[2] + 0.7));
  // extracted info slides out as a little sheet
  const so = E.outBack(prog(t, 12.2, 12.75), 1.4);
  if (so > 0) {
    const sx = lerp(b.x + b.w - 230, b.x + b.w - 170, so), sy = lerp(b.y + 380, b.y + 300, so), sw = 210, sh = 250;
    ctx.save(); ctx.translate(sx + sw / 2, sy + sh / 2); ctx.rotate(0.08 * so); ctx.translate(-(sx + sw / 2), -(sy + sh / 2));
    ctx.fillStyle = C.paper; ctx.shadowColor = 'rgba(15,21,22,0.16)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10; ctx.fillRect(sx, sy, sw, sh); ctx.shadowColor = 'transparent';
    mrect(ctx, sx, sy, sw, sh, 1, { seed: 66, w: 7, col: C.blueD });
    [0, 1, 2, 3].forEach((i) => mline(ctx, [[sx + 26, sy + 50 + i * 48], [sx + sw - 30 - (i % 2) * 50, sy + 50 + i * 48]], prog(t, 12.5 + i * 0.12, 12.75 + i * 0.12), { w: 7, seed: 67 + i, col: i ? C.ink : C.orange }));
    ctx.restore();
  }
  const cp = path(t, [[9.0, 930, 1440], [9.5, f1[0] + f1[2] - 120, f1[1] + 40], [10.25, f1[0] + f1[2] - 120, f1[1] + 40], [10.7, f2[0] + f2[2] - 200, f2[1] + 40], [11.35, f2[0] + f2[2] - 200, f2[1] + 40], [11.8, bt[0] + 170, bt[1] + 48], [12.3, bt[0] + 170, bt[1] + 48], [12.9, bt[0] + 260, bt[1] + 160]]);
  K.forEach((k) => ring(ctx, cp[0], cp[1], t, k));
  cursor(ctx, cp[0], cp[1], press(t, K), true, c01((t - 8.95) * 4));
}
function scene4(ctx, t) {
  // two numbered steps, written into the sketchbook
  TX.steps.forEach((str, i) => {
    const y = 560 + i * 120, a0 = 13.8 + i * 0.8;
    mline(ctx, circPts(130, y - 18, 38, 30, 0.1), prog(t, a0, a0 + 0.35), { col: C.orange, w: 8, seed: 140 + i, amp: 1 });
    const al = c01((t - a0 - 0.1) * 4); if (al <= 0) return;
    ctx.globalAlpha = al; ctx.fillStyle = C.orange; ctx.font = font(48, 800, 'Display'); ctx.textAlign = 'center'; ctx.fillText(String(i + 1), 130, y);
    ctx.fillStyle = C.ink; ctx.textAlign = 'left'; fitFont(ctx, str, 54, 700, 740); ctx.fillText(str, 196 + (1 - al) * 20, y); ctx.globalAlpha = 1;
  });
  // speech bubble with the plain-language task
  const bx = 100, by = 820, bw = 800, bh = 170;
  const bp = prog(t, 15.3, 15.8);
  ctx.save(); ctx.globalAlpha = c01(bp * 3); ctx.fillStyle = C.paper; ctx.shadowColor = 'rgba(15,21,22,0.10)'; ctx.shadowBlur = 28; ctx.shadowOffsetY = 12; M.rrect(ctx, bx, by, bw, bh, 40); ctx.fill(); ctx.restore();
  const bubble = [[bx + 40, by], [bx + bw - 40, by + 2], [bx + bw, by + 40], [bx + bw - 2, by + bh - 40], [bx + bw - 40, by + bh], [bx + 230, by + bh], [bx + 150, by + bh + 60], [bx + 160, by + bh], [bx + 40, by + bh - 2], [bx, by + bh - 40], [bx + 2, by + 40], [bx + 40, by - 2]];
  mline(ctx, bubble, bp, { seed: 81, w: 9 });
  const str = TX.task, n = Math.floor(str.length * prog(t, 15.8, 17.2));
  if (n > 0) {
    ctx.font = font(58, 700, 'Display'); let fs = 58; const mw = ctx.measureText(str).width; if (mw > bw - 80) fs = 58 * (bw - 80) / mw;
    ctx.font = font(fs, 700, 'Display'); ctx.fillStyle = C.blueD; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    const full = ctx.measureText(str).width, x0 = CX - full / 2, part = str.slice(0, n);
    ctx.fillText(part, x0, by + bh / 2 + fs * 0.36);
    if (n < str.length && Math.floor(t * 4) % 2 === 0) { ctx.fillStyle = C.orange; ctx.fillRect(x0 + ctx.measureText(part).width + 6, by + bh / 2 - fs * 0.45, 6, fs * 0.9); }
  }
  // arrow down to a mini form that fills itself
  mline(ctx, [[CX + 40, by + bh + 14], [CX + 80, by + bh + 50], [CX + 60, by + bh + 96]], prog(t, 17.25, 17.6), { col: C.orange, w: 10, seed: 82 });
  mline(ctx, [[CX + 34, by + bh + 74], [CX + 60, by + bh + 96], [CX + 90, by + bh + 76]], prog(t, 17.55, 17.7), { col: C.orange, w: 10, seed: 83 });
  const b = browser(ctx, 230, 1110, 540, 250, prog(t, 17.6, 18.1), 84);
  const rows = [[b.x + 10, b.y - 4, b.w - 20, 48], [b.x + 10, b.y + 60, b.w - 20, 48]];
  rows.forEach((r, i) => { mrect(ctx, ...r, prog(t, 17.9 + i * 0.1, 18.2 + i * 0.1), { seed: 85 + i, w: 6 }); scribble(ctx, r[0] + 20, r[1] + 25, r[2] * (0.6 - i * 0.12), prog(t, 18.4 + i * 0.5, 18.85 + i * 0.5), 87 + i, C.blueD); });
  mcheck(ctx, b.x + b.w + 40, b.y + 40, 32, prog(t, 19.4, 19.65));
  const cp = path(t, [[18.0, 900, 1440], [18.35, rows[0][0] + rows[0][2] - 60, rows[0][1] + 26], [18.8, rows[0][0] + rows[0][2] - 60, rows[0][1] + 26], [19.1, rows[1][0] + rows[1][2] - 90, rows[1][1] + 26]]);
  cursor(ctx, cp[0], cp[1], 0.8, true, c01((t - 17.95) * 4));
}
function starPts(x, y, r) { const a = []; for (let i = 0; i <= 10; i++) { const q = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; a.push([x + rr * Math.cos(q), y + rr * Math.sin(q)]); } return a; }
function scene5(ctx, t) {
  // left: star; right: a stack of copied pages
  const L = 290, R = 710, Y = 820;
  const st = starPts(L, Y, 150);
  mline(ctx, st, prog(t, 20.2, 20.9), { seed: 91, w: 10 });
  hatch(ctx, (c) => { c.beginPath(); st.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.closePath(); }, L - 150, Y - 150, 300, 300, prog(t, 20.9, 21.4));
  [[L - 175, Y - 120, 30], [L + 170, Y - 140, 22], [L + 165, Y + 110, 26]].forEach(([x, y, r], i) => mline(ctx, starPts(x, y, r), prog(t, 21.3 + i * 0.15, 21.6 + i * 0.15), { col: C.orange, w: 6, seed: 92 + i, amp: 0.8 }));
  for (let i = 3; i >= 0; i--) {
    const k = E.outBack(prog(t, 21.5 + (3 - i) * 0.18, 21.9 + (3 - i) * 0.18), 1.6); if (k <= 0) continue;
    const x = R - 110 + i * 22, y = Y - 140 + i * 22 - (1 - k) * 60;
    ctx.save(); ctx.globalAlpha = c01(k * 2); ctx.fillStyle = C.paper; ctx.shadowColor = 'rgba(15,21,22,0.12)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8; ctx.fillRect(x, y, 200, 250); ctx.restore();
    mrect(ctx, x, y, 200, 250, 1, { seed: 95 + i, w: 7, col: i === 0 ? C.blueD : C.ink });
    if (i === 0) [0, 1, 2].forEach((j) => mline(ctx, [[x + 26, y + 60 + j * 52], [x + 170 - j * 30, y + 60 + j * 52]], 1, { w: 6, seed: 99 + j, col: j ? C.muted : C.orange }));
  }
  // numbers count up
  const cnt = (str, p) => { const m = str.match(/[\d ]+/); if (!m) return str; const v = parseInt(m[0].replace(/ /g, ''), 10); const cur = Math.round(v * E.outCubic(p)); const f = m[0].includes(' ') ? cur.toLocaleString('en-US').replace(/,/g, ' ') : String(cur); return str.replace(m[0], f); };
  const p1 = prog(t, 21.0, 22.4), p2 = prog(t, 21.9, 23.1);
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  [[L, TX.n[0], p1, TX.labels[0], 21.0], [R, TX.n[1], p2, TX.labels[1], 21.9]].forEach(([x, s, p, lab, a0]) => {
    const al = c01((t - a0) * 3); if (al <= 0) return;
    ctx.globalAlpha = al; ctx.fillStyle = C.blueD; fitFont(ctx, s, 96, 800, 380); ctx.fillText(cnt(s, p), x, 1120);
    ctx.fillStyle = C.ink; ctx.font = font(46, 600, 'Display'); ctx.fillText(lab, x, 1190); ctx.globalAlpha = 1;
    mline(ctx, [[x - 120, 1215], [x + 120, 1212]], prog(t, a0 + 0.4, a0 + 0.8), { col: C.orange, w: 8, seed: 110 + x });
  });
}
function fitFont(ctx, str, size, weight, maxw, fam = 'Display') { ctx.font = font(size, weight, fam); const w = ctx.measureText(str).width; if (w > maxw) ctx.font = font(size * maxw / w, weight, fam); }

// ---------------------------------------------------------------- paper
function paper(ctx) {
  fill(ctx, C.ivory);
  ctx.strokeStyle = C.grid; ctx.lineWidth = 2;
  ctx.beginPath(); for (let x = 20; x < W; x += 60) { ctx.moveTo(x, 0); ctx.lineTo(x, H); } for (let y = 20; y < H; y += 60) { ctx.moveTo(0, y); ctx.lineTo(W, y); } ctx.stroke();
}
let GRAIN = null;
function grain(ctx) {
  if (!GRAIN) { GRAIN = []; for (let i = 0; i < 900; i++) GRAIN.push([M.hash01(i, 3) * W, M.hash01(i, 7) * H, 1 + M.hash01(i, 11) * 2.2, M.hash01(i, 13)]); }
  for (const [x, y, r, a] of GRAIN) { ctx.fillStyle = a > 0.5 ? `rgba(15,21,22,${0.03 + 0.02 * a})` : `rgba(255,255,255,${0.35 * a})`; ctx.fillRect(x, y, r, r); }
}
// eraser wipe: the drawing area is cleared left -> right at the end of each scene
function erase(ctx, t, end) {
  const p = E.inOutCubic(prog(t, end - 0.4, end));
  return p;
}

M.film({
  fonts: [font(100, 800, 'Display'), font(40, 500, 'UI'), font(40, 700, 'Display'), font(40, 600, 'Display')],
  images: { logo: 'assets/logo.png' },
  samples: 1,
  hits: [[2.4, 'click', 'click'], ...TAPS.map((k) => [k, 'tap', 'click']), [9.55, 'click', 'click'], [10.75, 'click', 'click'], [11.85, 'click', 'click']],
  draw(ctx, u, t, IMG) {
    T = t;
    paper(ctx);
    if (t >= OUT) { outro(ctx, t, IMG); grain(ctx); return; }
    let si = 0; for (let i = 1; i < 5; i++) if (t >= SC[i]) si = i;
    const end = SC[si + 1];
    const ep = erase(ctx, t, end);
    ctx.save();
    if (ep > 0) { ctx.beginPath(); ctx.rect(W * ep * 1.1, 0, W, H); ctx.clip(); }
    [scene1, scene2, scene3, scene4, scene5][si](ctx, t);
    ctx.restore();
    if (ep > 0 && ep < 1) { // the eraser block sweeping across
      const ex = W * ep * 1.1;
      ctx.save(); ctx.translate(ex, 1000); ctx.rotate(-0.12);
      ctx.fillStyle = 'rgba(15,21,22,0.12)'; M.rrect(ctx, -46, -100 + 12, 92, 220, 18); ctx.fill();
      ctx.fillStyle = C.orange; M.rrect(ctx, -46, -110, 92, 150, 18); ctx.fill();
      ctx.fillStyle = '#F4D9CC'; M.rrect(ctx, -46, 30, 92, 70, 14); ctx.fill();
      ctx.restore();
    }
    const Y0 = SAFE.y + 26;
    if (t < SC[1]) drawLines(ctx, TX.hook, t, 0.05, SC[1], 108, Y0);
    else if (t < SC[2]) drawLines(ctx, TX.s2, t, SC[1], SC[2], 92, Y0);
    else if (t < SC[3]) drawLines(ctx, TX.s3, t, SC[2], SC[3], 92, Y0);
    else if (t < SC[4]) drawLines(ctx, TX.s4, t, SC[3], SC[4], 96, Y0);
    else { drawLines(ctx, TX.s5, t, SC[4], OUT, 92, Y0); src(ctx, t, SC[4] + 1.0, OUT); }
    grain(ctx);
  },
});

function outro(ctx, t, IMG) {
  const Tt = t - OUT;
  const ease = (a, b) => E.outCubic(prog(Tt, a, b));
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const km = ease(0, 0.7);
  ctx.globalAlpha = km; if (IMG.logo) { const lw = 620 * (0.96 + 0.04 * km) * (1 + 0.018 * Math.sin(Tt * 3.2)), lh = lw * (356 / 1200); ctx.drawImage(IMG.logo, CX - lw / 2, 470 - lh / 2 + (1 - km) * 16, lw, lh); }
  const l1 = 'Beyond automation,', l2a = 'into ', l2b = 'transformation.';
  ctx.font = font(76, 800, 'Display');
  const fs = Math.min(76, 76 * 820 / Math.max(ctx.measureText(l1).width, ctx.measureText(l2a + l2b).width));
  ctx.font = font(fs, 800, 'Display');
  const a1 = ease(0.3, 0.9), a2 = ease(0.45, 1.05);
  ctx.globalAlpha = a1; ctx.fillStyle = C.ink; ctx.fillText(l1, CX, 720 + (1 - a1) * 26);
  const w2 = ctx.measureText(l2a + l2b).width, x2 = CX - w2 / 2;
  ctx.globalAlpha = a2; ctx.textAlign = 'left'; ctx.fillStyle = C.ink; ctx.fillText(l2a, x2, 720 + fs * 1.12 + (1 - a2) * 26);
  ctx.fillStyle = C.orange; ctx.fillText(l2b, x2 + ctx.measureText(l2a).width, 720 + fs * 1.12 + (1 - a2) * 26);
  ctx.textAlign = 'center'; ctx.globalAlpha = 1;
  // marker pulse line with a travelling dot
  const ey = 900, pts = [[110, ey], [420, ey], [450, ey - 18], [478, ey + 26], [505, ey - 70], [532, ey + 40], [556, ey], [890, ey]];
  const pe = ease(0.7, 1.5);
  mline(ctx, pts, pe, { col: C.blueD, w: 7, seed: 120, amp: 1.2 });
  if (pe > 0) {
    const total = pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
    let q = (Tt > 1.5 ? ((Tt - 1.5) * 0.45 % 1) : pe) * total, tip = pts[0], acc = 0;
    for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], L = Math.hypot(bx - ax, by - ay); if (acc + L >= q) { const f = (q - acc) / L; tip = [ax + (bx - ax) * f, ay + (by - ay) * f]; break; } acc += L; }
    ctx.fillStyle = 'rgba(217,119,87,0.25)'; ctx.beginPath(); ctx.arc(tip[0], tip[1], 16, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = C.orange; ctx.beginPath(); ctx.arc(tip[0], tip[1], 8, 0, Math.PI * 2); ctx.fill();
  }
  const kc = ease(1.2, 1.8), cy = 990 + (1 - kc) * 30;
  ctx.globalAlpha = kc; ctx.fillStyle = '#FFFFFF'; ctx.shadowColor = 'rgba(15,21,22,0.10)'; ctx.shadowBlur = 44; ctx.shadowOffsetY = 14;
  M.rrect(ctx, 120, cy, 760, 214, 34); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  if (kc > 0.5) mrect(ctx, 120, cy, 760, 214, prog(Tt, 1.5, 2.1), { seed: 130, w: 5, col: C.blueD, amp: 1 });
  ctx.globalAlpha = kc;
  ctx.fillStyle = C.ink; ctx.font = font(50, 700, 'Display'); ctx.fillText('Aynur Farajova, Ph.D.', CX, cy + 82);
  ctx.fillStyle = C.muted; ctx.font = font(30, 500, 'UI'); ctx.fillText(TX.founder, CX, cy + 132);
  ctx.fillStyle = C.blueD; ctx.font = font(30, 700, 'Display'); ctx.fillText('@neuropuls.agency', CX, cy + 182);
  const kk = ease(1.7, 2.2);
  ctx.globalAlpha = kk; ctx.font = font(28, 500, 'UI'); const cw = ctx.measureText(TX.soft).width + 56;
  ctx.strokeStyle = 'rgba(15,21,22,0.16)'; ctx.lineWidth = 2; M.rrect(ctx, CX - cw / 2, 1268, cw, 58, 29); ctx.stroke();
  ctx.fillStyle = C.ink; ctx.fillText(TX.soft, CX, 1307);
  ctx.globalAlpha = 1;
}
