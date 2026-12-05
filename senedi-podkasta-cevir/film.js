// NeuroPuls: Sənədini AI podkastına çevir (Gemini Notebook). Origami 2D: crisp paper facets, real folds
// (half-plane split + foreshortened flap, back face shown past 90°). Pure function of time.
import * as M from './lib/motion.js';
import TX from './lang.js';
const { W, H, E, prog, lerp, font, fill } = M;
const C = { ink: '#0F1516', blue: '#5FCBEF', blueD: '#1A88B8', blueL: '#BFE9F8', orange: '#D97757', orangeD: '#B9583A', orangeL: '#F2C2AF', ivory: '#F6F0E4', muted: '#59636A', paper: '#FFFDF7', grey: '#DDD6C9', greyD: '#B9B1A3' };
const SC = [0, 3.6, 9.6, 13.8, 18.0, 22.5];
const OUT = SC[5];
const SAFE = { x: 60, y: 220, w: 840 };
const CX = 500;
const c01 = (x) => Math.min(1, Math.max(0, x));
const sp = (t, t0, cfg = M.SPRING.bouncy) => (t <= t0 ? 0 : M.spring(t - t0, cfg));
const PI = Math.PI;

// ---------------------------------------------------------------- paper primitives
function trace(ctx, pts) { ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); }
function bbox(pts) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return [x0, y0, x1, y1]; }
// one flat paper facet: soft drop shadow, a gentle light-to-shade gradient, a crisp light edge
function poly(ctx, pts, col, { sh = 0, grad = 0.10, alpha = 1, edge = true } = {}) {
  if (pts.length < 3 || alpha <= 0.01) return;
  ctx.save(); ctx.globalAlpha *= alpha;
  if (sh > 0) { ctx.shadowColor = `rgba(15,21,22,${0.10 + 0.07 * sh})`; ctx.shadowBlur = 6 + 16 * sh; ctx.shadowOffsetX = 2 + 3 * sh; ctx.shadowOffsetY = 4 + 10 * sh; }
  const [x0, y0, x1, y1] = bbox(pts);
  if (grad) { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, M.mix(col, '#FFFFFF', grad)); g.addColorStop(1, M.mix(col, C.ink, grad)); ctx.fillStyle = g; } else ctx.fillStyle = col;
  trace(ctx, pts); ctx.fill();
  ctx.shadowColor = 'transparent';
  if (edge) { ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1.5; ctx.lineJoin = 'round'; ctx.stroke(); }
  ctx.restore();
}
function crease(ctx, a, b, alpha = 1) {
  ctx.save(); ctx.globalAlpha *= alpha; ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(15,21,22,0.18)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(a[0] + 1.5, a[1] + 1.5); ctx.lineTo(b[0] + 1.5, b[1] + 1.5); ctx.stroke();
  ctx.restore();
}
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
// keep the part of a polygon on one side of the line a→b (Sutherland–Hodgman, one plane)
function clipHalf(pts, a, b, left) {
  const s = (p) => { const v = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]); return left ? v : -v; };
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length], sp_ = s(p), sq = s(q);
    if (sp_ >= 0) out.push(p);
    if ((sp_ >= 0) !== (sq >= 0)) { const k = sp_ / (sp_ - sq); out.push([lerp(p[0], q[0], k), lerp(p[1], q[1], k)]); }
  }
  return out;
}
// fold the "left" side of a→b over the line by angle ang (0 flat, π fully folded on top)
function fold(ctx, pts, a, b, ang, front, back, o = {}) {
  const base = clipHalf(pts, a, b, false), flap = clipHalf(pts, a, b, true);
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, c = Math.cos(ang);
  const fl = flap.map((p) => { const d = (p[0] - a[0]) * nx + (p[1] - a[1]) * ny; return [p[0] - nx * d * (1 - c), p[1] - ny * d * (1 - c)]; });
  poly(ctx, base, front, { sh: o.sh ?? 0.6, alpha: o.alpha });
  if (o.decor && base.length > 2) { ctx.save(); trace(ctx, base); ctx.clip(); o.decor(); ctx.restore(); }
  const col = c >= 0 ? M.mix(front, C.ink, 0.28 * (1 - c)) : M.mix(back, C.ink, 0.28 * (1 + c));
  poly(ctx, fl, col, { sh: c < 0.2 ? 0.35 : 0, alpha: o.alpha });
  crease(ctx, a, b, (o.alpha ?? 1) * c01(Math.sin(ang) * 3 + (ang > 1 ? 1 : 0)));
  return { base, fl, c };
}
function label(ctx, str, x, y, size, col, weight = 800, fam = 'Display', align = 'center', maxw = 0) {
  ctx.font = font(size, weight, fam);
  if (maxw) { const w = ctx.measureText(str).width; if (w > maxw) ctx.font = font(size * maxw / w, weight, fam); }
  ctx.fillStyle = col; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillText(str, x, y);
}
function card(ctx, x, y, w, h, col, r = 18, sh = 0.7, alpha = 1) {
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.shadowColor = `rgba(15,21,22,${0.10 + 0.07 * sh})`; ctx.shadowBlur = 6 + 16 * sh; ctx.shadowOffsetY = 4 + 10 * sh; ctx.shadowOffsetX = 2 + 3 * sh;
  ctx.fillStyle = col; M.rrect(ctx, x, y, w, h, r); ctx.fill(); ctx.restore();
}
const bar = (ctx, x, y, w, h, col, a = 1) => { if (w <= 0.5) return; ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = col; M.rrect(ctx, x, y, w, h, h / 2); ctx.fill(); ctx.restore(); };
function check(ctx, x, y, r, p) { // faceted orange seal with a white tick
  if (p <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(p, p); ctx.rotate(-0.12);
  const oct = []; for (let i = 0; i < 8; i++) { const a = i / 8 * M.TAU + PI / 8; oct.push([r * Math.cos(a), r * Math.sin(a)]); }
  poly(ctx, oct, C.orange, { sh: 0.8 });
  poly(ctx, [[0, 0], oct[4], oct[5], oct[6]], C.orangeD, { grad: 0, edge: false, alpha: 0.35 });
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = r * 0.22; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-r * 0.45, 0); ctx.lineTo(-r * 0.12, r * 0.33); ctx.lineTo(r * 0.48, -r * 0.35); ctx.stroke();
  ctx.restore();
}
function cursor(ctx, x, y, s = 1, a = 1) {
  if (a <= 0.01) return;
  const k = 1.8 * s, pts = [[0, 0], [0, 34], [9, 26], [15, 40], [21, 37], [15, 24], [27, 24]].map(([px, py]) => [x + px * k, y + py * k]);
  poly(ctx, pts, '#FFFFFF', { sh: 0.8, grad: 0, alpha: a });
  ctx.save(); ctx.globalAlpha *= a; trace(ctx, pts); ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
}
function ringFx(ctx, x, y, t, tc, col = C.orange) {
  const d = t - tc; if (d < 0 || d > 0.42) return;
  ctx.save(); ctx.globalAlpha = 1 - d / 0.42; ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(x, y, 18 + d / 0.42 * 54, 0, M.TAU); ctx.stroke(); ctx.restore();
}
function path(t, keys) {
  if (t <= keys[0][0]) return [keys[0][1], keys[0][2]];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const e = E.inOutCubic(prog(t, keys[i - 1][0], keys[i][0])); return [lerp(keys[i - 1][1], keys[i][1], e), lerp(keys[i - 1][2], keys[i][2], e)]; }
  const k = keys[keys.length - 1]; return [k[1], k[2]];
}
const press = (t, clicks) => { let s = 1; clicks.forEach((c) => { const d = t - c; if (d >= 0 && d < 0.18) s = 1 - 0.16 * Math.sin(d / 0.18 * PI); }); return s; };
const about = (ctx, x, y, s, r = 0) => { ctx.translate(x, y); ctx.rotate(r); ctx.scale(s, s); ctx.translate(-x, -y); };

// a document page: paper with a folded corner and text lines
function docLines(ctx, x, y, w, h, a = 1) {
  bar(ctx, x + w * 0.1, y + h * 0.1, w * 0.5, h * 0.05, C.ink, a);
  for (let i = 0; i < 7; i++) bar(ctx, x + w * 0.1, y + h * (0.24 + i * 0.09), w * (i % 3 === 2 ? 0.55 : 0.8), h * 0.03, C.greyD, a);
}
// sound bars made of small paper strips
function waves(ctx, cx, cy, n, gap, wBar, hMax, t, cols, seed = 1, a = 1) {
  for (let i = 0; i < n; i++) {
    const k = Math.abs(i - (n - 1) / 2) / ((n - 1) / 2);
    const h = hMax * (0.28 + 0.72 * (1 - k * 0.7) * (0.5 + 0.5 * Math.sin(t * 7 + i * 1.3 + seed)) ** 1.2);
    const x = cx + (i - (n - 1) / 2) * gap - wBar / 2;
    poly(ctx, rect(x, cy - h / 2, wBar, h), cols[i % cols.length], { sh: 0.25, alpha: a, grad: 0.14 });
  }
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
  let last = y0;
  lines.forEach((l, k) => {
    const a = k * 0.1;
    const p = E.outBack(prog(t, t0 + a, t0 + a + 0.5), 1.3);
    const y = y0 + size + k * size * 1.16; last = y;
    if (p <= 0) return;
    const segs = parse(l);
    let x = CX - lineW(ctx, segs) / 2;
    const al = Math.max(0, Math.min(1, p * 1.6) * (1 - o));
    for (const [str, col] of segs) {
      const sw = ctx.measureText(str).width;
      if (col === C.orange) { // a blue paper ribbon unfolds under the highlighted words
        const q = E.outCubic(prog(t, t0 + a + 0.25, t0 + a + 0.7));
        if (q > 0) {
          const rx = x - 10, ry = y - size * 0.24, rw = sw + 20, rh = size * 0.36;
          ctx.save(); ctx.globalAlpha = al;
          fold(ctx, rect(rx, ry, rw, rh), [rx + rw * 0.5, ry + rh], [rx + rw * 0.5, ry], PI * (1 - q), C.blueL, C.blue, { sh: 0.15 });
          ctx.restore(); ctx.font = font(size, 800, 'Display');
        }
      }
      ctx.globalAlpha = al; ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.fillText(str, x, y + (1 - p) * 50 - o * 30); x += sw;
      ctx.globalAlpha = 1;
    }
  });
  return last;
}
function src(ctx, t, a, b) {
  const al = E.outQuint(prog(t, a, a + 0.6)) * (1 - prog(t, b - 0.3, b));
  ctx.globalAlpha = al * 0.85; ctx.fillStyle = C.ink; label(ctx, TX.src, CX, 1390, 30, C.ink, 500, 'UI', 'center', 820); ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- origami models
function headphones(ctx, cx, cy, s, t) {
  ctx.save(); about(ctx, cx, cy, s);
  const R0 = 200, R1 = 158, n = 8;
  for (let i = 0; i < n; i++) {                                        // faceted band
    const a0 = PI + i / n * PI, a1 = PI + (i + 1) / n * PI;
    const pts = [[cx + R0 * Math.cos(a0), cy + R0 * Math.sin(a0)], [cx + R0 * Math.cos(a1), cy + R0 * Math.sin(a1)], [cx + R1 * Math.cos(a1), cy + R1 * Math.sin(a1)], [cx + R1 * Math.cos(a0), cy + R1 * Math.sin(a0)]];
    poly(ctx, pts, i % 2 ? C.blueD : M.mix(C.blueD, C.ink, 0.22), { sh: 0.4, grad: 0.08 });
  }
  [-1, 1].forEach((d) => {                                             // ear cups: two facets + cushion
    const ex = cx + d * 180, ey = cy + 40;
    const cup = [[ex - 52, ey - 80], [ex + 52, ey - 80], [ex + 62, ey + 70], [ex - 62, ey + 70]];
    poly(ctx, cup, C.orange, { sh: 0.9 });
    poly(ctx, [[ex, ey - 80], [ex + d * 52, ey - 80], [ex + d * 62, ey + 70], [ex, ey + 70]], C.orangeD, { grad: 0, edge: false, alpha: 0.45 });
    poly(ctx, rect(ex - d * 72 - 10, ey - 64, 20, 118), C.ink, { grad: 0, sh: 0.2 });
    crease(ctx, [ex, ey - 80], [ex, ey + 70]);
  });
  ctx.restore();
}
// origami bird facing right (dir=1) or left (-1); talk 0..1 opens the beak, wing folds with flap
function bird(ctx, x, y, dir, s, cols, talk, flap, bob) {
  ctx.save(); ctx.translate(x, y + bob); ctx.scale(dir * s, s);
  const [c1, c2, c3] = cols;
  poly(ctx, [[-150, 30], [-230, -60], [-110, 10]], c2, { sh: 0.6 });                     // tail
  poly(ctx, [[-150, 30], [70, 30], [10, -50]], c1, { sh: 0.9 });                          // body
  poly(ctx, [[-150, 30], [70, 30], [-20, 90]], c2, { sh: 0.5 });                          // belly
  poly(ctx, [[30, 30], [70, 30], [118, -120], [92, -120]], c1, { sh: 0.4 });              // neck
  poly(ctx, [[92, -120], [118, -120], [100, -150]], c2, { grad: 0 });                       // head
  const op = 0.05 + 0.32 * talk;                                                          // beak
  ctx.save(); ctx.translate(112, -130);
  poly(ctx, [[0, -14], [62, -6], [0, 4]], c3, { grad: 0 });
  ctx.rotate(op); poly(ctx, [[0, 2], [54, 4], [0, 14]], M.mix(c3, C.ink, 0.25), { grad: 0 }); ctx.restore();
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(102, -132, 5, 0, M.TAU); ctx.fill();
  fold(ctx, [[-100, 20], [40, 20], [-40, -150]], [40, 20], [-100, 20], 0.2 + flap, c2, M.mix(c1, '#FFFFFF', 0.25), { sh: 0.3 }); // wing on its crease
  ctx.restore();
}

// ---------------------------------------------------------------- scenes
function scene1(ctx, t) {
  const pw = 400, ph = 520, px = CX - pw / 2, py = 760;
  const enter = sp(t, 0.15, M.SPRING.bouncy);
  const f = E.inOutCubic(prog(t, 0.9, 1.6));
  const morph = prog(t, 1.65, 1.95);
  if (morph < 1 && enter > 0) {
    ctx.save(); about(ctx, CX, py + ph / 2, lerp(0.6, 1, enter) * (1 - 0.5 * morph), (1 - enter) * 0.2 + morph * 0.5); ctx.globalAlpha = 1 - morph;
    const pg = [[px, py], [px + pw - 60, py], [px + pw, py + 60], [px + pw, py + ph], [px, py + ph]];
    if (f < 0.02) { poly(ctx, pg, C.paper, { sh: 0.8 }); docLines(ctx, px, py, pw, ph); }
    else fold(ctx, pg, [CX, py + ph], [CX, py], PI * f, C.paper, C.blueD, { sh: 0.8, decor: () => docLines(ctx, px, py, pw, ph) });
    if (f < 0.02) poly(ctx, [[px + pw - 60, py], [px + pw - 60, py + 60], [px + pw, py + 60]], C.grey, { grad: 0 });
    ctx.restore();
  }
  const hs = sp(t, 1.8, M.SPRING.bouncy);
  if (hs > 0) {
    headphones(ctx, CX, 1050, hs, t);
    const wa = c01((t - 2.1) * 4);
    waves(ctx, CX, 1300, 13, 52, 26, 110, t, [C.blueD, C.blue, C.orange], 2, wa);
  }
}
function scene2(ctx, t) {
  const L = t - SC[1];
  const x = 80, y = 760, w = 840, h = 600;
  const wp = E.outBack(prog(L, 0.0, 0.5), 1.2); if (wp <= 0) return;
  ctx.save(); about(ctx, CX, y + h, lerp(0.7, 1, wp)); ctx.globalAlpha = c01(wp * 2);
  card(ctx, x, y, w, h, C.paper, 22, 1);
  ctx.save(); M.rrect(ctx, x, y, w, h, 22); ctx.clip(); ctx.fillStyle = C.ink; ctx.fillRect(x, y, w, 64); ctx.restore();
  [0, 1, 2].forEach((i) => { ctx.fillStyle = i ? '#5A6266' : C.orange; ctx.beginPath(); ctx.arc(x + 36 + i * 30, y + 32, 9, 0, M.TAU); ctx.fill(); });
  bar(ctx, x + 150, y + 22, 220, 20, '#39424A');
  // sources column (neutral), chat column (neutral), Studio panel (real menu name)
  const colL = { x: x + 20, y: y + 84, w: 230, h: h - 104 };
  const colR = { x: x + w - 270, y: y + 84, w: 250, h: h - 104 };
  card(ctx, colL.x, colL.y, colL.w, colL.h, '#F3EEE4', 14, 0); card(ctx, colR.x, colR.y, colR.w, colR.h, '#F3EEE4', 14, 0);
  bar(ctx, colL.x + 20, colL.y + 24, 120, 18, C.greyD);
  [0, 1].forEach((i) => { ctx.fillStyle = C.greyD; ctx.fillRect(colL.x + 20, colL.y + 70 + i * 66, 34, 42); bar(ctx, colL.x + 66, colL.y + 82 + i * 66, 130, 16, C.grey); });
  for (let i = 0; i < 5; i++) bar(ctx, x + 280, y + 110 + i * 46, (i % 2 ? 220 : 280), 18, C.grey);
  label(ctx, 'Studio', colR.x + 24, colR.y + 50, 38, C.ink, 800, 'Display', 'left');
  // Studio tiles: the audio tile (wave icon) + neutral ones
  const tiles = [[colR.x + 18, colR.y + 80], [colR.x + 132, colR.y + 80], [colR.x + 18, colR.y + 186], [colR.x + 132, colR.y + 186]];
  const K = [3.25];
  const on = c01((L - K[0]) * 6);
  tiles.forEach(([tx, ty], i) => {
    const hot = i === 0;
    card(ctx, tx, ty, 100, 90, hot ? M.mix('#FFFFFF', C.orange, on) : '#FFFFFF', 12, hot ? 0.3 + on * 0.5 : 0.2);
    if (hot) { for (let b = 0; b < 5; b++) { const hh = [18, 34, 48, 30, 20][b] * (1 + (on ? 0.25 * Math.sin(L * 9 + b) : 0)); bar(ctx, tx + 24 + b * 12, ty + 45 - hh / 2, 7, hh, on ? '#FFFFFF' : C.blueD); } }
    else bar(ctx, tx + 22, ty + 38, 56, 14, C.grey);
  });
  ctx.restore();
  // the document flies in, folds in half and becomes a new source entry
  const dp = prog(L, 0.6, 1.9);
  if (dp > 0 && dp < 1) {
    const e = E.inOutCubic(dp), dx = lerp(720, colL.x + 20, e), dy = lerp(1420, colL.y + 202, e), s = lerp(1, 0.16, E.inCubic(dp));
    ctx.save(); about(ctx, dx, dy, s, (1 - e) * 0.25);
    const pgw = 260, pgh = 340;
    fold(ctx, rect(dx, dy, pgw, pgh), [dx + pgw / 2, dy + pgh], [dx + pgw / 2, dy], PI * E.inOutCubic(prog(dp, 0.15, 0.6)), C.paper, C.blueD, { sh: 0.9, decor: () => docLines(ctx, dx, dy, pgw, pgh) });
    ctx.restore();
  }
  if (dp >= 1) {
    const k = sp(L, 1.9, M.SPRING.snappy);
    ctx.save(); about(ctx, colL.x + 37, colL.y + 223, k);
    poly(ctx, rect(colL.x + 20, colL.y + 202, 34, 42), C.blueD, { sh: 0.5 }); ctx.restore();
    bar(ctx, colL.x + 66, colL.y + 214, 130 * c01(k), 16, C.orange);
    check(ctx, colL.x + colL.w - 10, colL.y + 222, 30, sp(L, 2.1));
  }
  // cursor → audio tile → click → generated audio card unfolds below
  const tx0 = tiles[0][0] + 50, ty0 = tiles[0][1] + 45;
  const cp = path(L, [[2.3, 760, 1440], [3.05, tx0, ty0], [3.9, tx0, ty0], [4.6, tx0 + 40, ty0 + 300]]);
  const gp = E.inOutCubic(prog(L, 3.6, 4.4));
  if (gp > 0) {
    const gx = colR.x + 18, gy = colR.y + 296, gw = 214, gh = 170;
    const r = fold(ctx, rect(gx, gy, gw, gh), [gx, gy], [gx + gw, gy], (PI / 2) * (1 - gp), C.blueD, C.blueL, { sh: 0.8 });
    if (gp > 0.6) {
      ctx.save(); trace(ctx, r.fl); ctx.clip(); ctx.globalAlpha = c01((gp - 0.6) * 3);
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.moveTo(gx + 30, gy + 38); ctx.lineTo(gx + 30, gy + 82); ctx.lineTo(gx + 68, gy + 60); ctx.closePath(); ctx.fill();
      for (let b = 0; b < 9; b++) { const hh = 14 + 30 * (0.5 + 0.5 * Math.sin(L * 8 + b * 1.1)); bar(ctx, gx + 90 + b * 13, gy + 60 - hh / 2, 7, hh, b < 4 ? C.orange : '#FFFFFF'); }
      bar(ctx, gx + 28, gy + 124, 158, 10, 'rgba(255,255,255,0.35)'); bar(ctx, gx + 28, gy + 124, 158 * prog(L, 4.4, 6.0), 10, C.orange);
      ctx.restore();
    }
  }
  ringFx(ctx, cp[0], cp[1], L, K[0]);
  cursor(ctx, cp[0], cp[1], press(L, K), c01((L - 2.25) * 5));
}
function scene3(ctx, t) {
  const L = t - SC[2];
  const turn = Math.floor(Math.max(0, L - 0.7) / 0.9) % 2;           // who is speaking
  const tl = (Math.max(0, L - 0.7) % 0.9) / 0.9;
  const talking = L > 0.7;
  const birds = [[300, 1110, 1, [C.blueD, M.mix(C.blueD, C.ink, 0.25), C.orange]], [700, 1110, -1, [C.orange, C.orangeD, C.ink]]];
  // the shared document sits between them
  const dk = sp(L, 0.35, M.SPRING.snappy);
  if (dk > 0) { ctx.save(); about(ctx, CX, 1300, dk, -0.05); poly(ctx, rect(CX - 70, 1215, 140, 170), C.paper, { sh: 0.8 }); docLines(ctx, CX - 70, 1215, 140, 170); ctx.restore(); }
  birds.forEach(([bx, by, dir, cols], i) => {
    const e = sp(L, 0.05 + i * 0.18, M.SPRING.bouncy); if (e <= 0) return;
    const me = talking && turn === i;
    const talk = me ? Math.abs(Math.sin(tl * PI * 4)) : 0;
    const bob = me ? -10 * Math.sin(tl * PI * 2) : 3 * Math.sin(L * 2 + i);
    const flap = 0.5 + 0.35 * Math.sin(L * 3.2 + i * 1.7) + (me ? 0.2 : 0);
    // folds open from a square sheet: squash in, then the bird
    ctx.save(); about(ctx, bx, by, 1); ctx.translate(bx, by); ctx.scale(lerp(0.2, 1, Math.min(e, 1.2)), e); ctx.translate(-bx, -by);
    bird(ctx, bx, by, dir, 1.05, cols, talk, flap, bob);
    ctx.restore();
    if (me) {                                                         // voice arcs travel toward the listener
      for (let k = 0; k < 3; k++) {
        const q = (tl * 1.4 - k * 0.22); if (q <= 0 || q >= 1) continue;
        const ax = bx + dir * (150 + q * 120), ay = by - 140 + bob;
        ctx.save(); ctx.globalAlpha = 1 - q; ctx.strokeStyle = cols[0]; ctx.lineWidth = 9; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(ax, ay, 26 + q * 40, dir > 0 ? -0.8 : PI - 0.8, dir > 0 ? 0.8 : PI + 0.8); ctx.stroke(); ctx.restore();
      }
    }
  });
  waves(ctx, CX, 820, 15, 46, 22, 90 * c01((L - 0.7) * 3), L, [C.blueD, C.orange, C.blue], 5);
}
function scene4(ctx, t) {
  const L = t - SC[3];
  const pw = 330, ph = 590, px = CX - pw / 2, py = 770, third = pw / 3;
  const pop = sp(L, 0.0, M.SPRING.snappy); if (pop <= 0) return;
  const u = E.inOutCubic(prog(L, 0.35, 1.2));                          // accordion unfolds
  ctx.save(); about(ctx, CX, py + ph / 2, lerp(0.5, 1, Math.min(pop, 1.1)));
  const mid = rect(px + third, py, third, ph);
  poly(ctx, mid, C.ink, { sh: 0.9 });
  const l = fold(ctx, rect(px, py, third + 1, ph), [px + third, py], [px + third, py + ph], PI * (1 - u), C.ink, C.blueD, { sh: 0 });
  const r = fold(ctx, rect(px + 2 * third - 1, py, third + 1, ph), [px + 2 * third, py + ph], [px + 2 * third, py], PI * (1 - u), C.ink, C.blueD, { sh: 0 });
  if (u > 0.98) {
    const sx = px + 16, sy = py + 50, sw = pw - 32, sh = ph - 100;
    ctx.fillStyle = C.paper; M.rrect(ctx, sx, sy, sw, sh, 14); ctx.fill();
    // a mini vertical video inside: a sheet with a wave, a play button and a 60-second progress bar
    const k = sp(L, 1.25, M.SPRING.bouncy);
    ctx.save(); about(ctx, CX, sy + 190, k);
    poly(ctx, rect(sx + 30, sy + 50, sw - 60, 280), C.blueL, { sh: 0.3 });
    docLines(ctx, sx + 30, sy + 50, sw - 60, 280);
    ctx.restore();
    const pk = sp(L, 1.55, M.SPRING.bouncy);
    if (pk > 0) { ctx.save(); about(ctx, CX, sy + 190, pk); const tri = [[CX - 34, sy + 150], [CX - 34, sy + 230], [CX + 44, sy + 190]]; poly(ctx, [[CX - 64, sy + 120], [CX + 64, sy + 120], [CX + 64, sy + 260], [CX - 64, sy + 260]].map(([a, b]) => [a, b]), C.orange, { sh: 0.9 }); poly(ctx, tri, '#FFFFFF', { grad: 0, edge: false }); ctx.restore(); }
    waves(ctx, CX, sy + 380, 7, 34, 16, 60 * c01((L - 1.6) * 3), L, [C.blueD, C.orange], 9);
    const pr = prog(L, 1.7, 4.2);
    bar(ctx, sx + 26, sy + sh - 50, sw - 52, 12, C.grey); bar(ctx, sx + 26, sy + sh - 50, (sw - 52) * pr, 12, C.orange);
    const secs = Math.round(pr * 60); label(ctx, `0:${String(secs).padStart(2, '0')}`.replace('0:60', '1:00'), sx + sw - 26, sy + sh - 66, 28, C.muted, 500, 'UI', 'right');
    bar(ctx, CX - 40, py + 22, 80, 10, '#39424A');
  }
  ctx.restore();
  // little paper planes of "pages" orbit the phone so the frame never sits still
  for (let i = 0; i < 3; i++) {
    const a = L * 1.3 + i * M.TAU / 3, ox = CX + Math.cos(a) * 300, oy = 1065 + Math.sin(a) * 250 * 0.9;
    const s = c01((L - 0.9) * 3);
    ctx.save(); ctx.translate(ox, oy); ctx.rotate(a + PI / 2); ctx.scale(s, s);
    poly(ctx, [[0, -30], [22, 26], [0, 14]], [C.blueD, C.orange, C.blue][i], { sh: 0.5 }); poly(ctx, [[0, -30], [0, 14], [-22, 26]], M.mix([C.blueD, C.orange, C.blue][i], C.ink, 0.25), { grad: 0 });
    ctx.restore();
  }
}
function scene5(ctx, t) {
  const L = t - SC[4];
  const rows = [750, 915, 1080], cols = [C.blueD, C.orange, C.blue, C.ink];
  rows.forEach((ry, ri) => {
    const sag = 34, x0 = 90, x1 = 910;
    const sy = (x) => ry + sag * Math.sin(PI * (x - x0) / (x1 - x0));
    const sp2 = E.outCubic(prog(L, 0.1 + ri * 0.2, 0.6 + ri * 0.2));
    if (sp2 <= 0) return;
    ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.beginPath();
    for (let x = x0; x <= lerp(x0, x1, sp2); x += 10) (x === x0 ? ctx.moveTo(x, sy(x)) : ctx.lineTo(x, sy(x))); ctx.stroke(); ctx.restore();
    for (let i = 0; i < 7; i++) {
      const fx = 150 + i * 117, idx = ri * 7 + i;
      const t0 = 0.45 + ri * 0.2 + i * 0.07, u = E.outBack(prog(L, t0, t0 + 0.5), 1.2);
      if (u <= 0) continue;
      const top = sy(fx), wv = 0.06 * Math.sin(L * 2.2 + idx * 0.7);
      ctx.save(); ctx.translate(fx, top); ctx.rotate(wv); ctx.translate(-fx, -top);
      const col = cols[(idx + ri) % 4];
      const tri = [[fx - 46, top], [fx + 46, top], [fx, top + 110]];
      // the pennant unfolds down from its string like a paper flap
      fold(ctx, tri, [fx - 46, top + 2], [fx + 46, top + 2], PI * (1 - Math.min(1, u)), col, M.mix(col, '#FFFFFF', 0.4), { sh: 0.5 });
      if (u > 0.85) { poly(ctx, [[fx, top], [fx + 46, top], [fx, top + 110]], C.ink, { grad: 0, edge: false, alpha: 0.12 }); crease(ctx, [fx, top + 4], [fx, top + 104], 0.7); }
      ctx.restore();
    }
  });
  // a speech bubble folds up front and keeps talking
  const bk = sp(L, 1.6, M.SPRING.bouncy);
  if (bk > 0) {
    ctx.save(); about(ctx, CX, 1300, bk, 0.04 * Math.sin(L * 2));
    const b = [[CX - 150, 1258], [CX + 150, 1258], [CX + 150, 1338], [CX - 20, 1338], [CX - 70, 1370], [CX - 60, 1338], [CX - 150, 1338]];
    poly(ctx, b, C.paper, { sh: 1 });
    poly(ctx, [[CX, 1258], [CX + 150, 1258], [CX + 150, 1338], [CX, 1338]], C.ink, { grad: 0, edge: false, alpha: 0.06 });
    waves(ctx, CX, 1298, 9, 26, 12, 50, L, [C.blueD, C.orange], 3);
    ctx.restore();
  }
}

// ---------------------------------------------------------------- paper background: faint fold creases
function paperBg(ctx) {
  fill(ctx, C.ivory);
  ctx.save();
  const lines = [[[0, 0], [W, H]], [[W, 0], [0, H]], [[W / 2, 0], [W / 2, H]], [[0, H / 2], [W, H / 2]]];
  lines.forEach(([a, b]) => { ctx.strokeStyle = 'rgba(15,21,22,0.035)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a[0] + 2, a[1] + 2); ctx.lineTo(b[0] + 2, b[1] + 2); ctx.stroke(); });
  // two very soft facets shaded like a sheet that was once folded
  ctx.fillStyle = 'rgba(15,21,22,0.018)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W / 2, H / 2); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.beginPath(); ctx.moveTo(W, 0); ctx.lineTo(W / 2, H / 2); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  const v = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.3, W / 2, H * 0.45, H * 0.8); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(120,96,60,0.09)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

M.film({
  fonts: [font(100, 800, 'Display'), font(40, 500, 'UI'), font(40, 700, 'Display'), font(40, 600, 'Display')],
  images: { logo: 'assets/logo.png' },
  samples: 1,
  hits: [],
  draw(ctx, u, t, IMG) {
    paperBg(ctx);
    if (t >= OUT) { outro(ctx, t, IMG); return; }
    let si = 0; for (let i = 1; i < 5; i++) if (t >= SC[i]) si = i;
    const end = SC[si + 1];
    const Y0 = SAFE.y + 26;
    if (t < SC[1]) drawLines(ctx, TX.hook, t, 0.05, SC[1], 110, Y0);
    else if (t < SC[2]) {
      const last = drawLines(ctx, TX.s2, t, SC[1], SC[2], 84, Y0);
      const a = E.outCubic(prog(t, SC[1] + 0.6, SC[1] + 1.1)) * (1 - prog(t, SC[2] - 0.3, SC[2]));
      ctx.globalAlpha = a; label(ctx, TX.sub2, CX, last + 66, 38, C.blueD, 500, 'UI', 'center', 820); ctx.globalAlpha = 1;
    }
    else if (t < SC[3]) drawLines(ctx, TX.s3, t, SC[2], SC[3], 104, Y0);
    else if (t < SC[4]) drawLines(ctx, TX.s4, t, SC[3], SC[4], 104, Y0);
    else { drawLines(ctx, TX.s5, t, SC[4], OUT, 104, Y0); src(ctx, t, SC[4] + 1.0, OUT); }
    // at the cut the content folds flat (vertical squash about its middle) like closing a sheet
    const ep = E.inCubic(prog(t, end - 0.3, end));
    ctx.save();
    if (ep > 0) { ctx.translate(0, 1060); ctx.scale(1, 1 - ep); ctx.translate(0, -1060); ctx.globalAlpha = 1 - ep * 0.5; }
    [scene1, scene2, scene3, scene4, scene5][si](ctx, t);
    ctx.restore();
  },
});

function outro(ctx, t, IMG) {
  const Tt = t - OUT;
  const ease = (a, b) => E.outCubic(prog(Tt, a, b));
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const km = ease(0, 0.7);
  // logo card unfolds from a horizontal crease
  const cu = E.inOutCubic(prog(Tt, 0, 0.6));
  fold(ctx, rect(CX - 380, 330, 760, 280), [CX - 380, 470], [CX + 380, 470], PI * (1 - cu), C.paper, C.blueL, { sh: 0.8 });
  ctx.globalAlpha = km; if (IMG.logo && cu > 0.9) { const lw = 620 * (0.96 + 0.04 * km) * (1 + 0.02 * Math.sin(Tt * 3.2)), lh = lw * (356 / 1200); ctx.drawImage(IMG.logo, CX - lw / 2, 470 - lh / 2 + (1 - km) * 16, lw, lh); }
  const l1 = 'Beyond automation,', l2a = 'into ', l2b = 'transformation.';
  ctx.font = font(76, 800, 'Display');
  const fs = Math.min(76, 76 * 820 / Math.max(ctx.measureText(l1).width, ctx.measureText(l2a + l2b).width));
  ctx.font = font(fs, 800, 'Display');
  const a1 = ease(0.3, 0.9), a2 = ease(0.45, 1.05);
  ctx.globalAlpha = a1; ctx.fillStyle = C.ink; ctx.fillText(l1, CX, 730 + (1 - a1) * 26);
  const w2 = ctx.measureText(l2a + l2b).width, x2 = CX - w2 / 2;
  ctx.globalAlpha = a2; ctx.textAlign = 'left'; ctx.fillStyle = C.ink; ctx.fillText(l2a, x2, 730 + fs * 1.12 + (1 - a2) * 26);
  ctx.fillStyle = C.orange; ctx.fillText(l2b, x2 + ctx.measureText(l2a).width, 730 + fs * 1.12 + (1 - a2) * 26);
  ctx.textAlign = 'center'; ctx.globalAlpha = 1;
  const ey = 910, pts = [[110, ey], [420, ey], [450, ey - 18], [478, ey + 26], [505, ey - 70], [532, ey + 40], [556, ey], [890, ey]];
  const pe = ease(0.7, 1.5);
  if (pe > 0) {
    const total = pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
    const walk = (q) => { let acc = 0; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], L = Math.hypot(bx - ax, by - ay); if (acc + L >= q) { const f = (q - acc) / L; return [i, [ax + (bx - ax) * f, ay + (by - ay) * f]]; } acc += L; } return [pts.length - 1, pts[pts.length - 1]]; };
    const [ie, end] = walk(pe * total);
    ctx.strokeStyle = C.blueD; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(...pts[0]); for (let i = 1; i < ie; i++) ctx.lineTo(...pts[i]); ctx.lineTo(...end); ctx.stroke();
    const [, tip] = walk((Tt > 1.5 ? ((Tt - 1.5) * 0.45 % 1) : pe) * total);
    ctx.fillStyle = 'rgba(217,119,87,0.25)'; ctx.beginPath(); ctx.arc(tip[0], tip[1], 16, 0, M.TAU); ctx.fill(); ctx.fillStyle = C.orange; ctx.beginPath(); ctx.arc(tip[0], tip[1], 8, 0, M.TAU); ctx.fill();
  }
  const kc = ease(1.2, 1.8), cy = 1000 + (1 - kc) * 30;
  if (kc > 0) {
    card(ctx, 120, cy, 760, 214, '#FFFFFF', 30, 0.8, kc);
    ctx.globalAlpha = kc;
    ctx.fillStyle = C.ink; ctx.font = font(50, 700, 'Display'); ctx.fillText('Aynur Farajova, Ph.D.', CX, cy + 82);
    ctx.fillStyle = C.muted; ctx.font = font(30, 500, 'UI'); ctx.fillText(TX.founder, CX, cy + 132);
    ctx.fillStyle = C.blueD; ctx.font = font(30, 700, 'Display'); ctx.fillText('@neuropuls.agency', CX, cy + 182);
  }
  const kk = ease(1.7, 2.2);
  ctx.globalAlpha = kk; ctx.font = font(28, 500, 'UI'); const cw = ctx.measureText(TX.soft).width + 56;
  ctx.strokeStyle = 'rgba(15,21,22,0.16)'; ctx.lineWidth = 2; M.rrect(ctx, CX - cw / 2, 1278, cw, 58, 29); ctx.stroke();
  ctx.fillStyle = C.ink; ctx.fillText(TX.soft, CX, 1317);
  ctx.globalAlpha = 1;
}
