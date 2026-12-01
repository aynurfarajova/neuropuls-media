// NeuroPuls: Anthropic-in hazır skill-ləri (GitHub). Isometric 2D illustration (canvas, fake depth). Pure function of time.
import * as M from './lib/motion.js';
import TX from './lang.js';
const { W, H, E, prog, lerp, font, fill, bump } = M;
const C = { ink: '#0F1516', blue: '#5FCBEF', blue2: '#BDE8F7', blueD: '#1A88B8', orange: '#D97757', ivory: '#F7F2E8', muted: '#59636A', cream: '#FFFDF8', sand: '#E9E1D3' };
const SC = [0, 4, 9.5, 14.5, 20, 26, 31];
const OUT = SC[5];
const SAFE = { x: 60, y: 220, w: 840 };
const CX = 500;
const K = 0.866;
const c01 = (x) => Math.min(1, Math.max(0, x));
const sp = (t, t0, cfg = M.SPRING.bouncy) => (t <= t0 ? 0 : M.spring(t - t0, cfg));
const out = (t, a, b) => 1 - E.inBack(prog(t, a, b), 1.4);

// ---------------------------------------------------------------- headline (flat 2D layer)
function parse(line) { return line.split('*').map((s, i) => [s, i % 2 ? C.orange : C.ink]).filter((s) => s[0]); }
function lineW(ctx, segs) { return segs.reduce((a, s) => a + ctx.measureText(s[0]).width, 0); }
function drawLines(ctx, lines, t, t0, t1, base, y0, sub) {
  ctx.textBaseline = 'alphabetic';
  ctx.font = font(base, 800, 'Display');
  const maxw = Math.max(...lines.map((l) => lineW(ctx, parse(l))));
  const size = Math.min(base, base * SAFE.w / maxw);
  ctx.font = font(size, 800, 'Display');
  const o = E.outQuint(prog(t, t1 - 0.3, t1));
  let y = y0;
  lines.forEach((l, k) => {
    const a = k * 0.09;
    const p = E.outBack(prog(t, t0 + a, t0 + a + 0.55), 1.3);
    y = y0 + size + k * size * 1.16;
    if (p <= 0) return;
    const segs = parse(l);
    let x = CX - lineW(ctx, segs) / 2;
    ctx.globalAlpha = Math.max(0, Math.min(1, p * 1.6) * (1 - o));
    for (const [str, col] of segs) { ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.fillText(str, x, y + (1 - p) * 60 - o * 30); x += ctx.measureText(str).width; }
    ctx.globalAlpha = 1;
  });
  if (sub) {
    const p = E.outCubic(prog(t, t0 + 0.7, t0 + 1.3));
    let fs = 42; ctx.font = font(fs, 600, 'Display');
    const tw = ctx.measureText(sub).width; if (tw > 760) { fs = fs * 760 / tw; ctx.font = font(fs, 600, 'Display'); }
    const w = ctx.measureText(sub).width + 64, sy = y + 44 + (1 - p) * 20;
    ctx.globalAlpha = p * (1 - o);
    ctx.fillStyle = C.orange; M.rrect(ctx, CX - w / 2, sy, w, 74, 37); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.fillText(sub, CX, sy + 37 + fs * 0.36);
    ctx.globalAlpha = 1;
  }
}
function src(ctx, t, a, b) {
  const al = E.outQuint(prog(t, a, a + 0.6)) * (1 - prog(t, b - 0.3, b));
  ctx.globalAlpha = al * 0.8; ctx.fillStyle = C.ink; ctx.font = font(30, 500, 'UI'); ctx.textAlign = 'center'; ctx.fillText(TX.src, CX, 1385); ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- isometric kit
const rr = (ctx, x, y, w, h, r) => M.rrect(ctx, x, y, w, h, r);
function shadow(ctx, blur = 40, oy = 18, a = 0.16) { ctx.shadowColor = `rgba(15,21,22,${a})`; ctx.shadowBlur = blur; ctx.shadowOffsetY = oy; ctx.shadowOffsetX = 0; }
function noShadow(ctx) { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; }
const iso = (ax, ay, x, y, z) => [ax + (x - y) * K, ay + (x + y) * 0.5 - z];
function poly(ctx, pts, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); ctx.fill(); }
function isoShadow(ctx, ax, ay, r, a = 0.16) { const g = ctx.createRadialGradient(ax, ay, 0, ax, ay, r); g.addColorStop(0, `rgba(15,21,22,${a})`); g.addColorStop(1, 'rgba(15,21,22,0)'); ctx.save(); ctx.translate(ax, ay); ctx.scale(1, 0.55); ctx.translate(-ax, -ay); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ax, ay, r, 0, M.TAU); ctx.fill(); ctx.restore(); }
// axis-aligned box: x in [x0,x0+w], y in [y0,y0+d], z in [z0,z0+h]
function isoBox(ctx, ax, ay, x0, y0, z0, w, d, h, col) {
  const x1 = x0 + w, y1 = y0 + d, z1 = z0 + h, p = (x, y, z) => iso(ax, ay, x, y, z);
  poly(ctx, [p(x0, y1, z0), p(x1, y1, z0), p(x1, y1, z1), p(x0, y1, z1)], col.left);
  poly(ctx, [p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1), p(x1, y0, z1)], col.right);
  if (col.top) poly(ctx, [p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1)], col.top);
}
// local drawing planes: (u, v) with v pointing "down" the plane
function planeLeft(ctx, ax, ay, x, y, z) { const [sx, sy] = iso(ax, ay, x, y, z); ctx.transform(K, 0.5, 0, 1, sx, sy); }  // vertical plane along x
function planeTop(ctx, ax, ay, x, y, z) { const [sx, sy] = iso(ax, ay, x, y, z); ctx.transform(K, 0.5, -K, 0.5, sx, sy); } // floor plane
const TILE = { top: '#FFFDF8', left: '#E6DDCD', right: '#D3C6B1' };
const BOX = { top: '#2C393B', left: '#1D2729', right: '#0F1516' };

function star(ctx, x, y, r) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? r * 0.45 : r; ctx.lineTo(x + rr2 * Math.cos(a), y + rr2 * Math.sin(a)); } ctx.closePath(); ctx.fill(); }

// ---------------------------------------------------------------- toolbox
// s: scale about the anchor. open: lid angle 0..1. inner(ctx): drawn in screen space between back and front walls.
const BW = 440, BD = 260, BH = 190, LT = 44;
function toolbox(ctx, ax, ay, s, open, inner, sticker = 0) {
  if (s <= 0.01) return;
  const th = open * 1.95;
  const x0 = -BW / 2, x1 = BW / 2, y0 = -BD / 2, y1 = BD / 2;
  const L = (x, ly, lz) => [x, y0 + ly * Math.cos(th) - lz * Math.sin(th), BH + ly * Math.sin(th) + lz * Math.cos(th)];
  const P = ([x, y, z]) => iso(0, 0, x, y, z);
  const lidFaces = () => {
    const c = [[x0, 0, 0], [x1, 0, 0], [x1, BD, 0], [x0, BD, 0], [x0, 0, LT], [x1, 0, LT], [x1, BD, LT], [x0, BD, LT]].map((q) => L(...q));
    const F = [[[4, 5, 6, 7], BOX.top], [[3, 2, 6, 7], BOX.left], [[1, 2, 6, 5], BOX.right], [[0, 1, 2, 3], '#141C1E'], [[0, 1, 5, 4], '#253133']];
    F.map(([ix, col]) => [ix, col, ix.reduce((a, i) => a + c[i][0] + c[i][1] + c[i][2], 0)]).sort((a, b) => a[2] - b[2])
      .forEach(([ix, col]) => poly(ctx, ix.map((i) => P(c[i])), col));
    // blue trim on the lid's front edge
    const tr = [L(x0, BD, 14), L(x1, BD, 14), L(x1, BD, 26), L(x0, BD, 26)];
    if (th < 1.5) poly(ctx, tr.map(P), C.blueD);
    if (th < 0.6) { // orange handle on top
      ctx.strokeStyle = C.orange; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
      [[-70, BD / 2, LT], [-70, BD / 2, LT + 40], [70, BD / 2, LT + 40], [70, BD / 2, LT]].forEach((q, i) => { const [X, Y] = P(L(...q)); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.stroke();
      if (sticker > 0.01) { const [X, Y] = P(L(110, BD * 0.62, LT)); ctx.save(); ctx.translate(X, Y); ctx.transform(K, 0.5, -K, 0.5, 0, 0); ctx.scale(sticker, sticker); ctx.fillStyle = C.orange; ctx.beginPath(); ctx.arc(0, 0, 54, 0, M.TAU); ctx.fill(); ctx.fillStyle = '#FFFFFF'; star(ctx, 0, 0, 34); ctx.restore(); }
    }
  };
  const enter = () => { ctx.save(); ctx.translate(ax, ay); ctx.scale(s, s); };
  enter();
  isoShadow(ctx, 0, 40, 420, 0.22);
  if (th > 0.9) lidFaces();
  // body top: dark opening when open, plain top when closed
  const t4 = [P([x0, y0, BH]), P([x1, y0, BH]), P([x1, y1, BH]), P([x0, y1, BH])];
  poly(ctx, t4, open > 0.02 ? '#0B1112' : BOX.top);
  if (open > 0.02) { // inner back walls
    poly(ctx, [P([x0, y0, BH]), P([x1, y0, BH]), P([x1, y0 + 20, BH - 24]), P([x0 + 20, y0 + 20, BH - 24])], '#2A3638');
    poly(ctx, [P([x0, y0, BH]), P([x0 + 20, y0 + 20, BH - 24]), P([x0 + 20, y1, BH - 24]), P([x0, y1, BH])], '#202B2D');
  }
  ctx.restore();
  if (inner) inner(ctx);
  enter();
  // front walls with a blue trim band and an orange latch
  const bf = (x, y, z) => iso(0, 0, x, y, z);
  poly(ctx, [bf(x0, y1, 0), bf(x1, y1, 0), bf(x1, y1, BH), bf(x0, y1, BH)], BOX.left);
  poly(ctx, [bf(x1, y0, 0), bf(x1, y1, 0), bf(x1, y1, BH), bf(x1, y0, BH)], BOX.right);
  poly(ctx, [bf(x0, y1, 120), bf(x1, y1, 120), bf(x1, y1, 140), bf(x0, y1, 140)], C.blueD);
  poly(ctx, [bf(x1, y0, 120), bf(x1, y1, 120), bf(x1, y1, 140), bf(x1, y0, 140)], '#156E95');
  poly(ctx, [bf(-30, y1, 104), bf(30, y1, 104), bf(30, y1, 160), bf(-30, y1, 160)], C.orange);
  // rim highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(...bf(x0, y1, BH)); ctx.lineTo(...bf(x1, y1, BH)); ctx.lineTo(...bf(x1, y0, BH)); ctx.stroke();
  if (th <= 0.9) lidFaces();
  ctx.restore();
}

// skill card standing in a vertical plane: (x,y,z) = its top-left corner in world space
function skillCard(ctx, ax, ay, s, x, y, z, w, h, col, label, k = 1) {
  if (k <= 0.01) return;
  ctx.save(); ctx.translate(ax, ay); ctx.scale(s, s); planeLeft(ctx, 0, 0, x, y, z);
  ctx.translate(w / 2, h); ctx.scale(k, k); ctx.translate(-w / 2, -h);
  shadow(ctx, 18, 8, 0.18);
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 14); ctx.arcTo(0, -30, 14, -30, 14); ctx.lineTo(w * 0.36, -30); ctx.lineTo(w * 0.44, 0); ctx.lineTo(w - 14, 0); ctx.arcTo(w, 0, w, 14, 14); ctx.lineTo(w, h - 14); ctx.arcTo(w, h, w - 14, h, 14); ctx.lineTo(14, h); ctx.arcTo(0, h, 0, h - 14, 14); ctx.closePath(); ctx.fill();
  noShadow(ctx);
  const ink = col === C.blue ? C.ink : '#FFFFFF';
  ctx.fillStyle = ink; ctx.font = font(Math.round(w * 0.17), 800, 'Display'); ctx.textAlign = 'left'; ctx.fillText(label, w * 0.11, h * 0.36);
  ctx.globalAlpha = 0.45; rr(ctx, w * 0.11, h * 0.52, w * 0.6, 12, 6); ctx.fill(); rr(ctx, w * 0.11, h * 0.66, w * 0.42, 12, 6); ctx.fill(); ctx.globalAlpha = 1;
  ctx.restore();
}

function fileIcon(ctx, x, y, w, h, col, label, k, rot = 0) {
  if (k <= 0.01) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k);
  const f = w * 0.24, x0 = -w / 2, y0 = -h / 2;
  shadow(ctx, 30, 14, 0.2);
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.moveTo(x0 + 16, y0); ctx.lineTo(x0 + w - f, y0); ctx.lineTo(x0 + w, y0 + f); ctx.lineTo(x0 + w, y0 + h - 16); ctx.arcTo(x0 + w, y0 + h, x0 + w - 16, y0 + h, 16); ctx.lineTo(x0 + 16, y0 + h); ctx.arcTo(x0, y0 + h, x0, y0 + h - 16, 16); ctx.lineTo(x0, y0 + 16); ctx.arcTo(x0, y0, x0 + 16, y0, 16); ctx.closePath(); ctx.fill();
  noShadow(ctx);
  ctx.fillStyle = '#E9E4DA'; ctx.beginPath(); ctx.moveTo(x0 + w - f, y0); ctx.lineTo(x0 + w - f, y0 + f - 8); ctx.quadraticCurveTo(x0 + w - f, y0 + f, x0 + w - f + 8, y0 + f); ctx.lineTo(x0 + w, y0 + f); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(15,21,22,0.13)'; [0.2, 0.32, 0.44].forEach((yy, i) => { rr(ctx, x0 + w * 0.16, y0 + h * yy, w * (i === 0 ? 0.42 : 0.62), 9, 4.5); ctx.fill(); });
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x0, y0 + h * 0.6); ctx.lineTo(x0 + w, y0 + h * 0.6); ctx.lineTo(x0 + w, y0 + h - 16); ctx.arcTo(x0 + w, y0 + h, x0 + w - 16, y0 + h, 16); ctx.lineTo(x0 + 16, y0 + h); ctx.arcTo(x0, y0 + h, x0, y0 + h - 16, 16); ctx.closePath(); ctx.fill();
  ctx.font = font(label.length > 6 ? w * 0.155 : w * 0.21, 800, 'Display'); ctx.textAlign = 'center'; ctx.fillStyle = col === C.blue ? C.ink : '#FFFFFF';
  ctx.fillText(label, 0, y0 + h * 0.8 + w * 0.065);
  ctx.restore();
}

function pencil(ctx, x, y, rot, k = 1) { // tip at (x, y)
  if (k <= 0.01) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k);
  shadow(ctx, 18, 10, 0.2);
  const g = ctx.createLinearGradient(0, -14, 0, 14); g.addColorStop(0, '#E8896B'); g.addColorStop(1, C.orange);
  ctx.fillStyle = g; ctx.fillRect(56, -15, 250, 30);
  noShadow(ctx);
  ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.fillRect(56, 4, 250, 11);
  ctx.fillStyle = '#E8C9A0'; ctx.beginPath(); ctx.moveTo(56, -15); ctx.lineTo(56, 15); ctx.lineTo(4, 2); ctx.lineTo(4, -2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = C.ink; ctx.beginPath(); ctx.moveTo(18, -5.5); ctx.lineTo(18, 5.5); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#B9C0C5'; ctx.fillRect(306, -16, 34, 32);
  ctx.fillStyle = C.blue; rr(ctx, 338, -15, 40, 30, 8); ctx.fill();
  ctx.restore();
}
function cursorArrow(ctx, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1.6 * s, 1.6 * s);
  shadow(ctx, 8, 3, 0.25);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 34); ctx.lineTo(9, 26); ctx.lineTo(15, 40); ctx.lineTo(21, 37); ctx.lineTo(15, 24); ctx.lineTo(27, 24); ctx.closePath();
  ctx.fillStyle = C.ink; ctx.fill(); noShadow(ctx); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore();
}
function clickRing(ctx, x, y, t, tc) { const d = t - tc; if (d < 0 || d > 0.5) return; ctx.strokeStyle = `rgba(217,119,87,${1 - d / 0.5})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y, 14 + d / 0.5 * 50, 0, M.TAU); ctx.stroke(); }
function chip(ctx, x, y, text, k) {
  if (k <= 0.01) return;
  ctx.save(); ctx.globalAlpha = c01(k * 1.4); ctx.translate(x, y + (1 - k) * 20);
  ctx.font = font(40, 700, 'Display'); const w = ctx.measureText(text).width + 92;
  shadow(ctx, 22, 8, 0.14); ctx.fillStyle = '#FFFFFF'; rr(ctx, -w / 2, -36, w, 72, 36); ctx.fill(); noShadow(ctx);
  ctx.fillStyle = C.orange; ctx.beginPath(); ctx.arc(-w / 2 + 34, 0, 9, 0, M.TAU); ctx.fill();
  ctx.fillStyle = C.ink; ctx.textAlign = 'left'; ctx.fillText(text, -w / 2 + 56, 14);
  ctx.restore();
}

// ---------------------------------------------------------------- scene 3: three platforms
function platformDesign(ctx, ax, ay, k, t, t0) {
  ctx.save(); ctx.translate(ax, ay); ctx.scale(k, k); ctx.translate(-ax, -ay);
  isoShadow(ctx, ax, ay + 20, 260, 0.16);
  isoBox(ctx, ax, ay, -110, -110, 0, 220, 220, 36, TILE);
  // palette on the floor plane + orange stroke being painted
  ctx.save(); planeTop(ctx, ax, ay, 0, 0, 36);
  shadow(ctx, 10, 4, 0.12); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(-10, -10, 80, 64, 0, 0, M.TAU); ctx.fill(); noShadow(ctx);
  [[C.blue, -50, -30], [C.orange, -10, -50], [C.blueD, 30, -30], [C.ink, 34, 10]].forEach(([c, x, y]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, 15, 0, M.TAU); ctx.fill(); });
  const pr = c01((t - t0 - 0.5) / 1.6);
  ctx.strokeStyle = C.orange; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath();
  let tip = [-80, 70];
  for (let i = 0; i <= 40 * pr; i++) { const u = -80 + i * 4, v = 70 + 14 * Math.sin(i * 0.35); i ? ctx.lineTo(u, v) : ctx.moveTo(u, v); tip = [u, v]; }
  if (pr > 0) ctx.stroke();
  ctx.restore();
  const [px, py] = iso(ax, ay, tip[0], tip[1], 36);
  pencil(ctx, px, py, -0.75, 0.55);
  ctx.restore();
}
function platformCode(ctx, ax, ay, k, t, t0) {
  ctx.save(); ctx.translate(ax, ay); ctx.scale(k, k); ctx.translate(-ax, -ay);
  isoShadow(ctx, ax, ay + 20, 260, 0.16);
  isoBox(ctx, ax, ay, -110, -110, 0, 220, 220, 36, TILE);
  // app window standing on the platform
  ctx.save(); planeLeft(ctx, ax, ay, -95, 0, 36 + 170);
  shadow(ctx, 16, 8, 0.18); ctx.fillStyle = '#FFFFFF'; rr(ctx, 0, 0, 190, 170, 14); ctx.fill(); noShadow(ctx);
  ctx.fillStyle = C.blueD; rr(ctx, 0, 0, 190, 32, 14); ctx.fill(); ctx.fillRect(0, 18, 190, 14);
  [0, 1, 2].forEach((i) => { ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(18 + i * 20, 16, 5, 0, M.TAU); ctx.fill(); });
  const rows = [[C.ink, 0.62], [C.blueD, 0.45], [C.orange, 0.7], [C.ink, 0.38]];
  const ty = (t - t0 - 0.4) / 0.35;
  let end = [20, 52];
  rows.forEach(([c, f], i) => { const p = c01(ty - i); if (p <= 0) return; const w = 150 * f * p; ctx.fillStyle = c; rr(ctx, 20, 50 + i * 28, w, 12, 6); ctx.fill(); end = [20 + w + 8, 50 + i * 28]; });
  if (Math.floor(t * 2.5) % 2 === 0) { ctx.fillStyle = C.orange; ctx.fillRect(end[0], end[1] - 4, 10, 20); }
  ctx.restore();
  ctx.restore();
}
function platformOffice(ctx, ax, ay, k, t, t0) {
  ctx.save(); ctx.translate(ax, ay); ctx.scale(k, k); ctx.translate(-ax, -ay);
  isoShadow(ctx, ax, ay + 20, 260, 0.16);
  isoBox(ctx, ax, ay, -110, -110, 0, 220, 220, 36, TILE);
  // stack of papers; the top one slides in and gets ticked
  const sl = E.outBack(prog(t, t0 + 0.6, t0 + 1.2), 1.4);
  for (let i = 0; i < 4; i++) {
    const top = i === 3; const dx = top ? lerp(-160, 0, sl) : 0, a = top ? c01(sl * 2) : 1;
    if (a <= 0) continue;
    ctx.save(); ctx.globalAlpha = a; planeTop(ctx, ax, ay, dx, 0, 36 + 8 + i * 12);
    ctx.fillStyle = 'rgba(15,21,22,0.10)'; rr(ctx, -70, -86, 140, 176, 10); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; rr(ctx, -74, -92, 140, 176, 10); ctx.fill();
    ctx.fillStyle = i === 3 ? C.blueD : 'rgba(15,21,22,0.18)'; rr(ctx, -56, -70, 80, 12, 6); ctx.fill();
    ctx.fillStyle = 'rgba(15,21,22,0.18)'; [0, 1, 2].forEach((j) => { rr(ctx, -56, -40 + j * 26, [100, 76, 90][j], 10, 5); ctx.fill(); });
    if (top) { const ck = sp(t, t0 + 1.5, M.SPRING.bouncy); if (ck > 0.01) { ctx.save(); ctx.translate(30, 50); ctx.scale(ck, ck); ctx.fillStyle = C.orange; ctx.beginPath(); ctx.arc(0, 0, 26, 0, M.TAU); ctx.fill(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-11, 1); ctx.lineTo(-3, 9); ctx.lineTo(12, -8); ctx.stroke(); ctx.restore(); } }
    ctx.restore();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- scene 4: pick + adapt
const CK = 15.5;
function scenePick(ctx, t) {
  const ax = CX - 20, ay = 1120;
  const k = 1.18 * Math.max(0, sp(t, SC[3] + 0.05, M.SPRING.gentle) * out(t, 16.15, 16.55));
  if (k > 0.01) {
    ctx.save(); ctx.translate(ax, ay); ctx.scale(k, k); ctx.translate(-ax, -ay);
    isoShadow(ctx, ax, ay + 20, 420, 0.16);
    isoBox(ctx, ax, ay, -330, -80, 0, 660, 160, 30, TILE);
    const lift = sp(t, CK, M.SPRING.bouncy);
    [[-300, C.blue], [-85, C.orange], [130, C.blueD]].forEach(([x, col], i) => {
      const kk = sp(t, SC[3] + 0.2 + i * 0.12, M.SPRING.bouncy);
      const z = 30 + 200 + (i === 1 ? 60 * lift : 4 * Math.sin(t * 2 + i));
      skillCard(ctx, ax, ay, 1, x, 0, z, 170, 200, col, 'skill', kk);
    });
    ctx.restore();
    const P0 = [880, 1380], P1 = [555, 1010];
    const e = E.inOutCubic(prog(t, 14.75, CK - 0.05)); const cp = [lerp(P0[0], P1[0], e), lerp(P0[1], P1[1], e) - (t > CK ? 60 * lift : 0)];
    clickRing(ctx, cp[0], cp[1], t, CK);
    let cs = 1; { const d = t - CK; if (d >= 0 && d < 0.18) cs = 1 - 0.18 * Math.sin(d / 0.18 * Math.PI); }
    if (t > 14.7) { ctx.globalAlpha = k; cursorArrow(ctx, cp[0], cp[1], cs); ctx.globalAlpha = 1; }
  }
  // the chosen card lands as a page on the floor; the pencil rewrites its lines in orange
  const pk = t > 16.2 ? sp(t, 16.25, M.SPRING.bouncy) * out(t, SC[4] - 0.35, SC[4]) : 0;
  if (pk > 0.01) {
    const px = CX, py = 1080;
    ctx.save(); ctx.translate(px, py); ctx.scale(pk, pk); ctx.translate(-px, -py);
    isoShadow(ctx, px, py + 30, 380, 0.18);
    ctx.save(); planeTop(ctx, px, py, 0, 0, 0);
    ctx.fillStyle = 'rgba(15,21,22,0.10)'; rr(ctx, -232, -164, 480, 340, 22); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; rr(ctx, -240, -172, 480, 340, 22); ctx.fill();
    ctx.fillStyle = C.orange; rr(ctx, -240, -172, 480, 46, 22); ctx.fillRect(-240, -150, 480, 24);
    ctx.fillStyle = '#FFFFFF'; ctx.font = font(30, 800, 'Display'); ctx.textAlign = 'left'; ctx.fillText('skill', -210, -138);
    const L = [0.82, 0.64, 0.74, 0.5]; const rv = prog(t, 16.9, 19.2);
    let tip = [-190, -80];
    L.forEach((f, i) => {
      const v = -80 + i * 58, len = 380 * f;
      ctx.fillStyle = 'rgba(15,21,22,0.16)'; rr(ctx, -190, v - 7, len, 14, 7); ctx.fill();
      const p = c01(rv * L.length - i); if (p <= 0) return;
      ctx.fillStyle = C.blueD; rr(ctx, -190, v - 7, len * p, 14, 7); ctx.fill();
      if (p < 1 || i === L.length - 1) tip = [-190 + len * p, v];
    });
    const ck = sp(t, 19.25, M.SPRING.bouncy);
    if (ck > 0.01) { ctx.save(); ctx.translate(170, 110); ctx.scale(ck, ck); ctx.fillStyle = C.orange; ctx.beginPath(); ctx.arc(0, 0, 40, 0, M.TAU); ctx.fill(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-17, 2); ctx.lineTo(-5, 14); ctx.lineTo(18, -12); ctx.stroke(); ctx.restore(); }
    ctx.restore();
    const [tx, ty] = iso(px, py, tip[0], tip[1], 0);
    const lift = rv <= 0 || rv >= 1 ? 30 : 5 * Math.abs(Math.sin(t * 9));
    pencil(ctx, tx + 3, ty - lift, -0.85, 0.85);
    ctx.restore();
  }
}

// ---------------------------------------------------------------- film
function floorGrid(ctx, t) {
  ctx.save(); ctx.beginPath(); ctx.rect(0, 660, W, 780); ctx.clip();
  const g = ctx.createLinearGradient(0, 660, 0, 900); g.addColorStop(0, 'rgba(15,21,22,0)'); g.addColorStop(1, 'rgba(15,21,22,0.055)');
  ctx.strokeStyle = g; ctx.lineWidth = 2;
  planeTop(ctx, CX, 1100, 0, 0, 0);
  const off = (t * 12) % 120;
  ctx.beginPath();
  for (let i = -10; i <= 10; i++) { const q = i * 120 + off; ctx.moveTo(q, -1300); ctx.lineTo(q, 1300); ctx.moveTo(-1300, q); ctx.lineTo(1300, q); }
  ctx.stroke(); ctx.restore();
}

function scenes(ctx, t) {
  const AX = CX, AY = 1200;
  // scenes 1-2: the toolbox
  if (t < SC[2]) {
    const s = sp(t, 0.1, M.SPRING.bouncy) * out(t, SC[2] - 0.45, SC[2]);
    const open = c01(0.07 * bump(t, 2.5, 0.5) + sp(t, 4.35, M.SPRING.gentle));
    const sticker = sp(t, 1.2, M.SPRING.bouncy) * (1 - c01(open * 4));
    const inner = (c) => {
      const up = sp(t, 5.0, M.SPRING.gentle);
      if (up <= 0.01) return;
      [[-70, C.blue, 0], [0, C.blueD, 0.18], [70, C.orange, 0.36]].forEach(([yc, col, dl], i) => {
        const u = c01(sp(t, 5.0 + dl, M.SPRING.bouncy));
        const tilt = i === 2 ? 26 * sp(t, 7.6, M.SPRING.bouncy) : 0;
        const zb = lerp(-60, BH - 50 + i * 26, u);
        skillCard(c, AX, AY, s, -150 + i * 30 + tilt, yc, zb + 250, 260, 250, col, 'skill', 1);
      });
    };
    toolbox(ctx, AX, AY, s, open, inner, sticker);
  }
  // scene 3: three platforms with labels
  if (t > SC[2] - 0.1 && t < SC[3]) {
    const pts = [[320, 775, platformDesign, [730, 745]], [320, 1025, platformCode, [730, 995]], [320, 1272, platformOffice, [730, 1242]]];
    pts.forEach(([x, y, fn, lp], i) => {
      const t0 = SC[2] + 0.2 + i * 0.75;
      const k = Math.max(0, sp(t, t0, M.SPRING.bouncy) * out(t, SC[3] - 0.4 + i * 0.03, SC[3]));
      if (k > 0.01) fn(ctx, x, y + 3 * Math.sin(t * 1.8 + i), k * 0.95, t, t0);
      chip(ctx, lp[0], lp[1], TX.labels[i], Math.max(0, sp(t, t0 + 0.35, M.SPRING.gentle) * out(t, SC[3] - 0.4, SC[3])));
    });
  }
  // scene 4
  if (t > SC[3] - 0.05 && t < SC[4]) scenePick(ctx, t);
  // scene 5: the box opens and the document skills rise out
  if (t > SC[4] - 0.05) {
    const s = 0.78 * sp(t, SC[4] + 0.05, M.SPRING.bouncy) * out(t, OUT - 0.4, OUT);
    const open = c01(sp(t, SC[4] + 0.4, M.SPRING.snappy));
    const T = [[205, 925], [400, 880], [600, 880], [795, 925]];
    const F = [[C.blue, 'Word'], [C.ink, 'PDF'], [C.orange, 'PowerPoint'], [C.blueD, 'Excel']];
    const inner = (c) => {
      T.forEach(([gx, gy], i) => {
        const k = sp(t, SC[4] + 0.75 + i * 0.28, M.SPRING.bouncy) * out(t, OUT - 0.4, OUT);
        if (k <= 0.01) return;
        const e = c01(k);
        const glow = 0.5 + 0.5 * Math.sin(t * 2.4 - i * 0.9);
        fileIcon(c, lerp(CX, gx, e), lerp(AY - 120, gy, e) + 7 * Math.sin(t * 2 + i) * e, 172, 218, F[i][0], F[i][1], Math.min(1.06, 0.5 + 0.5 * k) * (1 + 0.025 * glow * (t > 23 ? 1 : 0)), (1 - e) * (i < 2 ? -0.3 : 0.3) + 0.03 * Math.sin(t * 1.3 + i));
      });
    };
    toolbox(ctx, AX, AY + 30, s, open, inner, 0);
  }
}

M.film({
  fonts: [font(100, 800, 'Display'), font(40, 500, 'UI'), font(40, 700, 'Display'), font(40, 600, 'Display')],
  images: { logo: 'assets/logo.png' },
  samples: 1,
  hits: [[CK, 'click', 'click']],
  draw(ctx, u, t, IMG) {
    fill(ctx, C.ivory);
    const bl = (x, y, r, col, a) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(247,242,232,0)'); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; };
    if (t >= OUT) { outro(ctx, t, IMG); return; }
    bl(W * (0.2 + 0.05 * Math.sin(t * 0.3)), H * 0.62, 760, '#CFEFFA', 0.55);
    bl(W * (0.85 - 0.05 * Math.cos(t * 0.25)), H * 0.3, 620, '#F8DCCD', 0.45);
    floorGrid(ctx, t);
    scenes(ctx, t);
    const Y0 = SAFE.y + 20;
    if (t < SC[1]) drawLines(ctx, TX.hook, t, 0.05, SC[1], 96, Y0);
    else if (t < SC[2]) drawLines(ctx, TX.s2, t, SC[1], SC[2], 88, Y0, TX.s2sub);
    else if (t < SC[3]) drawLines(ctx, TX.s3, t, SC[2], SC[3], 86, Y0);
    else if (t < SC[4]) drawLines(ctx, TX.s4, t, SC[3], SC[4], 92, Y0, TX.s4sub);
    else { drawLines(ctx, TX.s5, t, SC[4], OUT, 80, Y0); src(ctx, t, SC[4] + 1.0, OUT); }
  },
});

function outro(ctx, t, IMG) {
  const T = t - OUT;
  const ease = (a, b) => E.outCubic(prog(T, a, b));
  const blob = (x, y, r, col, a) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(247,242,232,0)'); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; };
  blob(260, 560, 620, '#CFEFFA', 0.55); blob(820, 1150, 560, '#F8DCCD', 0.5);
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const km = ease(0, 0.7);
  ctx.globalAlpha = km; if (IMG.logo) { const lw = 620 * (0.96 + 0.04 * km) * (1 + 0.018 * Math.sin(T * 3.2)), lh = lw * (356 / 1200); ctx.drawImage(IMG.logo, CX - lw / 2, 470 - lh / 2 + (1 - km) * 16, lw, lh); }
  const l1 = 'Beyond automation,', l2a = 'into ', l2b = 'transformation.';
  ctx.font = font(76, 800, 'Display');
  const fs = Math.min(76, 76 * 820 / Math.max(ctx.measureText(l1).width, ctx.measureText(l2a + l2b).width));
  ctx.font = font(fs, 800, 'Display');
  const a1 = ease(0.3, 0.9), a2 = ease(0.45, 1.05);
  ctx.globalAlpha = a1; ctx.fillStyle = C.ink; ctx.fillText(l1, CX, 720 + (1 - a1) * 26);
  const w2 = ctx.measureText(l2a + l2b).width, x2 = CX - w2 / 2;
  ctx.globalAlpha = a2; ctx.textAlign = 'left'; ctx.fillStyle = C.ink; ctx.fillText(l2a, x2, 720 + fs * 1.12 + (1 - a2) * 26);
  ctx.fillStyle = C.orange; ctx.fillText(l2b, x2 + ctx.measureText(l2a).width, 720 + fs * 1.12 + (1 - a2) * 26);
  ctx.textAlign = 'center';
  const ey = 900, pts = [[110, ey], [420, ey], [450, ey - 18], [478, ey + 26], [505, ey - 70], [532, ey + 40], [556, ey], [890, ey]];
  const total = pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
  const pe = ease(0.7, 1.5) * total;
  const gr = ctx.createLinearGradient(110, 0, 890, 0); gr.addColorStop(0, C.blue); gr.addColorStop(1, C.orange);
  ctx.globalAlpha = 1; ctx.strokeStyle = gr; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  let acc = 0, tip = pts[0]; ctx.beginPath(); ctx.moveTo(...pts[0]);
  for (let i = 1; i < pts.length && pe > 0; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], L = Math.hypot(bx - ax, by - ay);
    if (acc + L <= pe) { ctx.lineTo(bx, by); tip = [bx, by]; acc += L; } else { const f = (pe - acc) / L; tip = [ax + (bx - ax) * f, ay + (by - ay) * f]; ctx.lineTo(...tip); break; }
  }
  if (pe > 0) ctx.stroke();
  if (T > 1.5) { // comet keeps travelling along the pulse so the end card never freezes
    const q = ((T - 1.5) * 0.45 % 1) * total; let a2c = 0;
    for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], L = Math.hypot(bx - ax, by - ay); if (a2c + L >= q) { const f = (q - a2c) / L; tip = [ax + (bx - ax) * f, ay + (by - ay) * f]; break; } a2c += L; }
  }
  if (pe > 0) { ctx.fillStyle = 'rgba(217,119,87,0.25)'; ctx.beginPath(); ctx.arc(tip[0], tip[1], 16, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = C.orange; ctx.beginPath(); ctx.arc(tip[0], tip[1], 8, 0, Math.PI * 2); ctx.fill(); }
  const kc = ease(1.2, 1.8), cy = 990 + (1 - kc) * 30;
  ctx.globalAlpha = kc; ctx.fillStyle = '#FFFFFF'; ctx.shadowColor = 'rgba(15,21,22,0.10)'; ctx.shadowBlur = 44; ctx.shadowOffsetY = 14;
  M.rrect(ctx, 120, cy, 760, 214, 34); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.fillStyle = C.ink; ctx.font = font(50, 700, 'Display'); ctx.fillText('Aynur Farajova, Ph.D.', CX, cy + 82);
  ctx.fillStyle = C.muted; ctx.font = font(30, 500, 'UI'); ctx.fillText(TX.founder, CX, cy + 132);
  ctx.fillStyle = C.blueD; ctx.font = font(30, 700, 'Display'); ctx.fillText('@neuropuls.agency', CX, cy + 182);
  const kk = ease(1.7, 2.2);
  ctx.globalAlpha = kk; ctx.font = font(28, 500, 'UI'); const cw = ctx.measureText(TX.soft).width + 56;
  ctx.strokeStyle = 'rgba(15,21,22,0.16)'; ctx.lineWidth = 2; M.rrect(ctx, CX - cw / 2, 1268, cw, 58, 29); ctx.stroke();
  ctx.fillStyle = C.ink; ctx.fillText(TX.soft, CX, 1307);
  ctx.globalAlpha = 1;
}
