// NeuroPuls: Claude ilə prezentasiyanın 3 yolu. Paper cut-out 2D (stop-motion on 12s) on ivory paper. Pure function of time.
import * as M from './lib/motion.js';
import TX from './lang.js';
const { W, H, E, prog, lerp, font, fill } = M;
const C = { ink: '#0F1516', blue: '#5FCBEF', blueD: '#1A88B8', orange: '#D97757', orangeD: '#C25E3E', ivory: '#F6F0E4', muted: '#59636A', paper: '#FFFDF7', light: '#FFF3D6', grey: '#D9D3C7' };
const SC = [0, 3.5, 9.5, 16, 22.5, 26.5];
const OUT = SC[5];
const SAFE = { x: 60, y: 220, w: 840 };
const CX = 500;
const c01 = (x) => Math.min(1, Math.max(0, x));
const sp = (t, t0, cfg = M.SPRING.bouncy) => (t <= t0 ? 0 : M.spring(t - t0, cfg));
const FPS_ANIM = 12;                               // stop-motion: objects move on 12 fps steps
const step = (t) => Math.floor(t * FPS_ANIM) / FPS_ANIM;

// ---------------------------------------------------------------- paper primitives
function densify(pts, stepLen = 26, closed = true) {
  const out = []; const n = pts.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % n];
    const k = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / stepLen));
    for (let j = 0; j < k; j++) out.push([lerp(ax, bx, j / k), lerp(ay, by, j / k)]);
  }
  return out;
}
// hand-cut edge: static jitter (scissors don't boil)
const deckle = (pts, seed, amp = 1.8) => densify(pts).map(([x, y], i) => [x + amp * (M.hash01(i, seed) - 0.5) * 2, y + amp * (M.hash01(i, seed + 5) - 0.5) * 2]);
function rrPts(x, y, w, h, r = 14) {
  const p = []; r = Math.min(r, w / 2, h / 2);
  const corner = (cx, cy, a0) => { for (let i = 0; i <= 4; i++) { const a = a0 + i / 4 * Math.PI / 2; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } };
  corner(x + w - r, y + r, -Math.PI / 2); corner(x + w - r, y + h - r, 0); corner(x + r, y + h - r, Math.PI / 2); corner(x + r, y + r, Math.PI);
  return p;
}
function trace(ctx, pts) { ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(...q) : ctx.moveTo(...q))); ctx.closePath(); }
// a cut-out piece of coloured paper with a soft drop shadow and fibre texture
function cut(ctx, pts, col, { seed = 1, lift = 0, tex = true, alpha = 1 } = {}) {
  if (alpha <= 0.01) return;
  const d = deckle(pts, seed);
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.shadowColor = `rgba(15,21,22,${0.18 + lift * 0.06})`; ctx.shadowBlur = 10 + lift * 14; ctx.shadowOffsetX = 3 + lift * 3; ctx.shadowOffsetY = 7 + lift * 9;
  ctx.fillStyle = col; trace(ctx, d); ctx.fill();
  ctx.shadowColor = 'transparent';
  if (tex) {
    ctx.clip();
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of d) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const n = Math.min(60, Math.round((x1 - x0) * (y1 - y0) / 2600));
    for (let i = 0; i < n; i++) {
      const x = x0 + M.hash01(i, seed + 21) * (x1 - x0), y = y0 + M.hash01(i, seed + 33) * (y1 - y0), l = 6 + M.hash01(i, seed + 7) * 16, a = M.hash01(i, seed + 9) * Math.PI;
      ctx.strokeStyle = M.hash01(i, seed + 3) > 0.5 ? 'rgba(255,255,255,0.20)' : 'rgba(15,21,22,0.06)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
    }
  }
  ctx.restore();
}
const box = (ctx, x, y, w, h, col, o = {}) => cut(ctx, rrPts(x, y, w, h, o.r ?? 12), col, o);
const disc = (ctx, x, y, r, col, o = {}) => { const p = []; for (let i = 0; i < 28; i++) { const a = i / 28 * M.TAU; p.push([x + r * Math.cos(a), y + r * Math.sin(a)]); } cut(ctx, p, col, o); };
// stop-motion jitter: tiny re-placement of a hand-moved piece on every 12 fps step
function jig(ctx, t, x, y, seed, amt = 1) {
  const s = Math.floor(t * FPS_ANIM);
  ctx.translate(x, y); ctx.rotate((M.hash01(s, seed) - 0.5) * 0.014 * amt); ctx.translate(-x + (M.hash01(s, seed + 1) - 0.5) * 2.4 * amt, -y + (M.hash01(s, seed + 2) - 0.5) * 2.4 * amt);
}
function label(ctx, str, x, y, size, col, weight = 800, fam = 'Display', align = 'center', maxw = 0) {
  ctx.font = font(size, weight, fam);
  if (maxw) { const w = ctx.measureText(str).width; if (w > maxw) ctx.font = font(size * maxw / w, weight, fam); }
  ctx.fillStyle = col; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillText(str, x, y);
}
function check(ctx, x, y, r, p, seed = 7) { // orange paper stamp with a white tick
  if (p <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(p, p); ctx.rotate(-0.12);
  disc(ctx, 0, 0, r, C.orange, { seed, lift: 1 });
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = r * 0.22; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-r * 0.45, 0); ctx.lineTo(-r * 0.12, r * 0.33); ctx.lineTo(r * 0.48, -r * 0.35); ctx.stroke();
  ctx.restore();
}
function cursor(ctx, x, y, s = 1, a = 1) {
  if (a <= 0.01) return;
  const k = 1.8 * s, pts = [[0, 0], [0, 34], [9, 26], [15, 40], [21, 37], [15, 24], [27, 24]].map(([px, py]) => [x + px * k, y + py * k]);
  cut(ctx, pts, '#FFFFFF', { seed: 31, lift: 1, tex: false, alpha: a });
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
const press = (t, clicks) => { let s = 1; clicks.forEach((c) => { const d = t - c; if (d >= 0 && d < 0.18) s = 1 - 0.16 * Math.sin(d / 0.18 * Math.PI); }); return s; };

// a paper door in its frame; op 0..1 swings the panel open on its left hinge (2-D foreshortening)
function door(ctx, x, y, w, h, op, num, col, seed) {
  box(ctx, x - 18, y - 18, w + 36, h + 18, C.ink, { seed, r: 10 });             // frame
  // warm light inside, brighter as the door opens
  ctx.save(); const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#FFF8E6'); g.addColorStop(1, C.light);
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  if (op > 0) { ctx.globalAlpha = 0.5 * op; const rg = ctx.createRadialGradient(x + w * 0.6, y + h * 0.5, 10, x + w * 0.6, y + h * 0.5, w); rg.addColorStop(0, '#FFFFFF'); rg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = rg; ctx.fillRect(x, y, w, h); }
  ctx.restore();
  const pw = w * (1 - 0.8 * op), dh = h * 0.07 * op;                            // panel shrinks toward the hinge
  const panel = [[x, y], [x + pw, y + dh], [x + pw, y + h - dh], [x, y + h]];
  cut(ctx, panel, M.mix(col, C.ink, 0.28 * op), { seed: seed + 1, lift: op * 0.8 });
  if (op < 0.98) {
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, pw, h); ctx.clip();
    const sx = 1 - 0.8 * op;
    ctx.translate(x, 0); ctx.scale(sx, 1); ctx.translate(-x, 0);
    box(ctx, x + w * 0.16, y + h * 0.1, w * 0.68, h * 0.34, 'rgba(255,255,255,0.16)', { seed: seed + 2, tex: false, lift: -0.8 });
    box(ctx, x + w * 0.16, y + h * 0.54, w * 0.68, h * 0.34, 'rgba(255,255,255,0.16)', { seed: seed + 3, tex: false, lift: -0.8 });
    label(ctx, String(num), x + w / 2, y + h * 0.33, h * 0.24, '#FFFFFF');
    disc(ctx, x + w * 0.84, y + h * 0.56, w * 0.055, C.paper, { seed: seed + 4, tex: false });
    ctx.restore();
  }
}
// a paper slide card: header band, title strip, little chart
function slide(ctx, x, y, w, h, seed, theme = 0) {
  const head = [C.orange, C.blueD, C.ink][theme % 3];
  box(ctx, x, y, w, h, C.paper, { seed, lift: 0.6, r: 10 });
  box(ctx, x, y, w, h * 0.2, head, { seed: seed + 1, tex: false, r: 10 });
  box(ctx, x + w * 0.08, y + h * 0.3, w * 0.55, h * 0.07, C.ink, { seed: seed + 2, tex: false, r: 4 });
  const bars = [0.35, 0.6, 0.85];
  bars.forEach((b, i) => box(ctx, x + w * (0.1 + i * 0.16), y + h * (0.9 - b * 0.45), w * 0.11, h * b * 0.45, [C.blue, C.blueD, C.orange][i], { seed: seed + 3 + i, tex: false, r: 3 }));
  [0, 1].forEach((i) => box(ctx, x + w * 0.62, y + h * (0.5 + i * 0.16), w * 0.28, h * 0.06, C.grey, { seed: seed + 7 + i, tex: false, r: 3 }));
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
    const a = k * 0.12;
    const p = E.outBack(prog(t, t0 + a, t0 + a + 0.5), 1.3);
    const y = y0 + size + k * size * 1.16; last = y;
    if (p <= 0) return;
    const segs = parse(l);
    let x = CX - lineW(ctx, segs) / 2;
    const al = Math.max(0, Math.min(1, p * 1.6) * (1 - o));
    for (const [str, col] of segs) {
      const sw = ctx.measureText(str).width;
      if (col === C.orange) { // blue paper strip glued under the highlighted words
        const q = E.outCubic(prog(t, t0 + a + 0.3, t0 + a + 0.7));
        if (q > 0) { ctx.save(); ctx.translate(x - 8, y - size * 0.18); ctx.rotate(-0.015); cut(ctx, [[0, 0], [(sw + 16) * q, 2], [(sw + 16) * q, size * 0.34], [0, size * 0.36]], 'rgba(95,203,239,0.55)', { seed: 40 + k, tex: false, alpha: al, lift: -0.9 }); ctx.restore(); ctx.font = font(size, 800, 'Display'); }
      }
      ctx.globalAlpha = al; ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.fillText(str, x, y + (1 - p) * 50 - o * 30); x += sw;
      ctx.globalAlpha = 1;
    }
  });
  return last;
}
function src(ctx, t, a, b) {
  const al = E.outQuint(prog(t, a, a + 0.6)) * (1 - prog(t, b - 0.3, b));
  ctx.globalAlpha = al * 0.85; ctx.fillStyle = C.ink; ctx.font = font(30, 500, 'UI'); ctx.textAlign = 'center'; ctx.fillText(TX.src, CX, 1390); ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- scenes (t is stepped to 12 fps inside)
const DOOR = { x: 80, y: 770, w: 210, h: 330 };
function enterPop(ctx, t, t0, cx, cy) { const s = sp(t, t0); ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy); return s; }

function scene1(ctx, t) {
  const cols = [C.blueD, C.ink, C.orange];
  // floor strip
  box(ctx, 70, 1270, 860, 28, C.grey, { seed: 3, tex: true, r: 6, alpha: c01(t * 3) });
  [0, 1, 2].forEach((i) => {
    const x = 90 + i * 290, y = 800, w = 240, h = 470;
    const s = sp(t, 0.25 + i * 0.22, M.SPRING.bouncy);
    if (s <= 0) return;
    ctx.save(); jig(ctx, t, x + w / 2, y + h, 10 + i);
    ctx.translate(0, (1 - s) * 520);
    const op = 0.28 * E.outCubic(prog(t, 2.3 + i * 0.15, 2.9 + i * 0.15));
    door(ctx, x, y, w, h, op, i + 1, cols[i], 20 + i * 10);
    ctx.restore();
  });
}
function bubble(ctx, bx, by, bw, bh, seed) {
  const p = rrPts(bx, by, bw, bh, 40);
  p.splice(10, 0, [bx + 190, by + bh], [bx + 110, by + bh + 60], [bx + 120, by + bh]);   // tail on the bottom edge
  cut(ctx, p, C.paper, { seed, lift: 0.7 });
}
// a big PowerPoint-style file: page with folded corner, header band and a slide preview
function fileCard(ctx, x, y, w, h, seed) {
  const f = w * 0.16;
  cut(ctx, [[x, y], [x + w - f, y], [x + w, y + f], [x + w, y + h], [x, y + h]], C.paper, { seed, lift: 1 });
  cut(ctx, [[x + w - f, y], [x + w - f, y + f], [x + w, y + f]], C.grey, { seed: seed + 1, tex: false });
  box(ctx, x + w * 0.08, y + h * 0.08, w * 0.42, h * 0.1, C.orange, { seed: seed + 2, tex: false, r: 8 });
  slide(ctx, x + w * 0.08, y + h * 0.26, w * 0.84, h * 0.62, seed + 3, 1);
}
function scene2(ctx, t) {
  const L = t - SC[1];
  // request in a chat bubble, typed out
  const bi = E.outBack(prog(L, 0.0, 0.45), 1.4);
  const bx = 80, by = 640, bw = 840, bh = 150;
  if (bi > 0) {
    ctx.save(); jig(ctx, t, bx + bw / 2, by, 51); ctx.translate(bx + 100, by + bh); ctx.scale(bi, bi); ctx.translate(-(bx + 100), -(by + bh));
    bubble(ctx, bx, by, bw, bh, 52);
    const str = TX.ask, n = Math.floor(str.length * prog(L, 0.4, 1.6));
    ctx.font = font(50, 600, 'UI'); let fs = 50; const mw = ctx.measureText(str).width; if (mw > bw - 100) fs = 50 * (bw - 100) / mw;
    ctx.font = font(fs, 600, 'UI'); ctx.fillStyle = C.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    const x0 = bx + 50, part = str.slice(0, n); ctx.fillText(part, x0, by + bh / 2 + fs * 0.36);
    if (n < str.length && Math.floor(t * 4) % 2 === 0) { ctx.fillStyle = C.orange; ctx.fillRect(x0 + ctx.measureText(part).width + 6, by + bh / 2 - fs * 0.45, 6, fs * 0.9); }
    ctx.restore();
  }
  // three slide pages fly in and stack, then the finished file lands on top
  const deck = [[-0.10, 230, 0], [0.07, 380, 2], [-0.02, 530, 1]];
  deck.forEach(([r, dx, th], i) => {
    const p = E.outBack(prog(L, 0.9 + i * 0.3, 1.4 + i * 0.3), 1.4); if (p <= 0) return;
    const cx = lerp(dx + 240, 500, p), cy = lerp(1500, 1110, p);
    ctx.save(); jig(ctx, t, cx, cy, 55 + i); ctx.translate(cx, cy); ctx.rotate(r * p + (i - 1) * 0.04); ctx.translate(-cx, -cy);
    slide(ctx, cx - 280, cy - 190, 560, 380, 70 + i * 13, th); ctx.restore();
  });
  const fp = E.outBack(prog(L, 2.4, 3.0), 1.3);
  if (fp > 0) {
    ctx.save(); jig(ctx, t, 500, 1110, 59); ctx.translate(500, 1110); ctx.scale(lerp(1.25, 1, fp), lerp(1.25, 1, fp)); ctx.rotate(0.03); ctx.translate(-500, -1110);
    ctx.globalAlpha = c01(fp * 2); fileCard(ctx, 260, 880, 480, 470, 90); ctx.globalAlpha = 1; ctx.restore();
    check(ctx, 760, 900, 60, sp(L, 3.3));
  }
}
function scene3(ctx, t) {
  const L = t - SC[2];
  const x = 70, y = 640, w = 860, h = 700;
  const wp = E.outBack(prog(L, 0.0, 0.5), 1.2);
  if (wp <= 0) return;
  const K = [1.4, 2.9];
  ctx.save(); jig(ctx, t, x + w / 2, y + h, 61, 0.5); ctx.translate(x + w / 2, y + h); ctx.scale(lerp(0.6, 1, wp), lerp(0.6, 1, wp)); ctx.translate(-(x + w / 2), -(y + h));
  box(ctx, x, y, w, h, C.paper, { seed: 110, lift: 1, r: 20 });
  box(ctx, x, y, w, 70, C.ink, { seed: 111, tex: false, r: 20 });
  [0, 1, 2].forEach((i) => disc(ctx, x + 36 + i * 30, y + 35, 9, i ? '#5A6266' : C.orange, { seed: 112 + i, tex: false }));
  box(ctx, x + 140, y + 24, 200, 22, '#39424A', { seed: 115, tex: false, r: 7 });
  const on = c01((L - K[0]) * 6);
  box(ctx, x + w - 200, y + 13, 182, 46, M.mix('#39424A', C.orange, on), { seed: 116, tex: false, r: 23 });
  label(ctx, 'Claude', x + w - 109, y + 47, 32, '#FFFFFF', 700);
  // thumbnails
  [0, 1, 2, 3].forEach((i) => { box(ctx, x + 22, y + 96 + i * 104, 120, 86, i === 0 ? '#FFFFFF' : '#F1ECE2', { seed: 117 + i, tex: false, r: 6 }); ctx.strokeStyle = i === 0 ? C.orange : C.grey; ctx.lineWidth = 3; M.rrect(ctx, x + 22, y + 96 + i * 104, 120, 86, 6); ctx.stroke(); });
  // Claude side panel slides in after the click
  const pp = E.outCubic(prog(L, K[0] + 0.1, K[0] + 0.6));
  const pw = 250 * pp;
  // main slide shrinks to make room
  const sx = x + 166, sy = y + 96, sw = w - 190 - pw, sh = h - 130;
  box(ctx, sx, sy, sw, sh, '#FFFFFF', { seed: 120, tex: false, r: 10 });
  box(ctx, sx + 36, sy + 40, sw * 0.6, 30, C.ink, { seed: 121, tex: false, r: 6 });
  const mp = E.inOutCubic(prog(L, 3.0, 3.6));
  [0, 1, 2].forEach((i) => {
    const a = 1 - c01(mp * 1.6 - i * 0.2); if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a; disc(ctx, sx + 52, sy + 150 + i * 100, 11, C.blueD, { seed: 122 + i, tex: false }); box(ctx, sx + 80, sy + 138 + i * 100, sw * (0.72 - i * 0.12), 24, C.grey, { seed: 125 + i, tex: false, r: 6 }); ctx.restore();
  });
  if (mp > 0.15) {
    const nodes = [[sx + sw * 0.2, sy + 330], [sx + sw * 0.5, sy + 190], [sx + sw * 0.8, sy + 330]], nc = [C.blue, C.blueD, C.orange];
    const lp = prog(mp, 0.3, 1);
    ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 7; ctx.lineCap = 'round';
    [[0, 1], [1, 2]].forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(...nodes[a]); ctx.lineTo(lerp(nodes[a][0], nodes[b][0], lp), lerp(nodes[a][1], nodes[b][1], lp)); ctx.stroke(); });
    ctx.restore();
    nodes.forEach(([nx, ny], i) => { const k = sp(L, 3.1 + i * 0.15); if (k <= 0) return; ctx.save(); ctx.translate(nx, ny); ctx.scale(k, k); disc(ctx, 0, 0, 56, nc[i], { seed: 130 + i, lift: 0.5 }); ctx.restore(); box(ctx, nx - 60, ny + 78, 120 * c01(k), 18, C.grey, { seed: 135 + i, tex: false, r: 5 }); });
  }
  if (pp > 0) {
    const px = x + w - 14 - pw, py = y + 96, ph = h - 130;
    ctx.save(); ctx.beginPath(); ctx.rect(px, py - 10, pw + 20, ph + 30); ctx.clip();
    box(ctx, px, py, 236, ph, '#F3EEE4', { seed: 140, tex: false, r: 10 });
    label(ctx, 'Claude', px + 24, py + 50, 34, C.orangeD, 800, 'Display', 'left');
    // a request bubble + a reply that "writes" itself
    box(ctx, px + 50, py + 80, 170, 64, C.blueD, { seed: 141, tex: false, r: 18 });
    box(ctx, px + 66, py + 100, 120, 10, 'rgba(255,255,255,0.8)', { seed: 142, tex: false, r: 4 });
    box(ctx, px + 66, py + 120, 80, 10, 'rgba(255,255,255,0.6)', { seed: 143, tex: false, r: 4 });
    const rp = prog(L, 2.0, 3.0);
    [0, 1, 2, 3].forEach((i) => box(ctx, px + 18, py + 176 + i * 34, 190 * c01(rp * 4 - i) * (1 - (i % 2) * 0.3), 14, C.grey, { seed: 144 + i, tex: false, r: 4 }));
    ctx.restore();
  }
  ctx.restore();
  const cp = path(L, [[0.6, 960, 1440], [1.25, x + w - 109, y + 36], [2.2, x + w - 109, y + 36], [2.8, sx + sw * 0.5, sy + 230], [3.9, sx + sw * 0.5, sy + 230], [4.6, sx + sw * 0.62, sy + 500]]);
  K.forEach((k) => ringFx(ctx, cp[0], cp[1], L, k));
  cursor(ctx, cp[0], cp[1], press(L, K), c01((L - 0.55) * 5));
  check(ctx, x + w - 80, y + h - 60, 56, sp(L, 4.0));
}
function scene4(ctx, t, top) {
  const L = t - SC[3];
  const y1 = Math.max(top, 690);
  const card = (t0, x, col, txt, tcol, seed) => {
    const p = E.outBack(prog(L, t0, t0 + 0.5), 1.4); if (p <= 0) return;
    const cx = x + 170, cy = y1 + 110;
    ctx.save(); jig(ctx, t, cx, cy, seed); ctx.translate(cx, cy); ctx.scale(p, p); ctx.translate(-cx, -cy);
    box(ctx, x, y1, 340, 220, col, { seed, lift: 0.9, r: 26 });
    label(ctx, txt, cx, cy + 22, 66, tcol, 800);
    ctx.restore();
  };
  card(0.0, 70, C.blueD, 'Claude', '#FFFFFF', 150);
  card(0.35, 590, C.paper, 'Gamma', C.ink, 160);
  // paper cable grows from both cards and snaps in the middle
  const cp = prog(L, 0.9, 1.5), cy = y1 + 110;
  if (cp > 0) {
    const g = E.outCubic(cp);
    box(ctx, 408, cy - 16, 92 * g, 32, C.orange, { seed: 170, tex: false, r: 8 });
    box(ctx, 592 - 92 * g, cy - 16, 92 * g, 32, C.orange, { seed: 171, tex: false, r: 8 });
    const snap = sp(L, 1.5, M.SPRING.snappy);
    if (snap > 0) { ctx.save(); ctx.translate(500, cy); ctx.scale(snap, snap); box(ctx, -44, -34, 88, 68, C.ink, { seed: 172, r: 12, lift: 0.6 }); box(ctx, -14, -34, 6, 68, C.orange, { seed: 173, tex: false, r: 1 }); box(ctx, 10, -34, 6, 68, C.orange, { seed: 174, tex: false, r: 1 }); ctx.restore(); }
    ringFx(ctx, 500, cy, L, 1.52);
  }
  // three designed slides fan out below
  const ty = y1 + 300, slideH = Math.min(260, 1390 - ty - 20), slideW = slideH * 1.45;
  [0, 1, 2].forEach((i) => {
    const p = E.outBack(prog(L, 2.0 + i * 0.3, 2.55 + i * 0.3), 1.4); if (p <= 0) return;
    const fx = 500 + (i - 1) * 215, fy = ty + slideH / 2;
    const cx = lerp(760, fx, p), cyy = lerp(y1 + 110, fy, p);
    ctx.save(); jig(ctx, t, cx, cyy, 180 + i); ctx.translate(cx, cyy); ctx.rotate((i - 1) * 0.12 * p); ctx.scale(lerp(0.3, 1, p), lerp(0.3, 1, p));
    const bg = [C.blueD, C.ink, C.orange][i], acc = [C.orange, C.blue, C.paper][i];
    box(ctx, -slideW / 2, -slideH / 2, slideW, slideH, bg, { seed: 190 + i, lift: 0.8, r: 12 });
    disc(ctx, slideW * 0.25, -slideH * 0.12, slideH * 0.2, acc, { seed: 195 + i, tex: false });
    box(ctx, -slideW * 0.4, -slideH * 0.3, slideW * 0.38, slideH * 0.09, '#FFFFFF', { seed: 198 + i, tex: false, r: 4 });
    box(ctx, -slideW * 0.4, -slideH * 0.12, slideW * 0.28, slideH * 0.06, 'rgba(255,255,255,0.65)', { seed: 201 + i, tex: false, r: 4 });
    box(ctx, -slideW * 0.4, slideH * 0.18, slideW * 0.8, slideH * 0.16, 'rgba(255,255,255,0.25)', { seed: 204 + i, tex: false, r: 5 });
    ctx.restore();
  });
}
function scene5(ctx, t) {
  const L = t - SC[4];
  const cols = [C.blueD, C.ink, C.orange];
  box(ctx, 70, 1300, 860, 28, C.grey, { seed: 3, r: 6 });
  // door 2 and 3 stay shut and step back; door 1 swings wide open and steps forward
  [1, 2, 0].forEach((i) => {
    const front = i === 0, k = front ? E.outBack(prog(L, 0.2, 0.7), 1.4) : 0;
    const w = 240, h = 460, x = 90 + i * 290, y = 840;
    ctx.save(); jig(ctx, t, x + w / 2, y + h, 240 + i);
    if (front) { ctx.translate(x + w / 2, y + h); ctx.scale(1 + 0.18 * k, 1 + 0.18 * k); ctx.translate(-(x + w / 2), -(y + h)); }
    else ctx.globalAlpha = 1 - 0.45 * E.outCubic(prog(L, 0.2, 0.7));
    door(ctx, x, y, w, h, front ? E.outCubic(prog(L, 0.4, 1.1)) : 0, i + 1, cols[i], 250 + i * 10);
    ctx.restore();
  });
  // the PowerPoint file comes out through the open door
  const fp = E.outBack(prog(L, 1.0, 1.5), 1.3);
  if (fp > 0) { ctx.save(); ctx.translate(250, 1130); ctx.scale(fp, fp); ctx.rotate(-0.06); ctx.translate(-250, -1130); fileCard(ctx, 150, 1000, 200, 220, 280); ctx.restore(); }
  check(ctx, 330, 860, 64, sp(L, 1.5));
  for (let i = 0; i < 18; i++) {
    const t0 = 1.6 + M.hash01(i, 5) * 0.4; if (L < t0) continue;
    const d = L - t0, px = 100 + M.hash01(i, 6) * 800, py = 640 + d * (160 + M.hash01(i, 8) * 140) + Math.sin(d * 3 + i) * 10;
    if (py > 1290) continue;
    ctx.save(); ctx.translate(px, py); ctx.rotate(d * (2 + M.hash01(i, 9) * 3) + i);
    box(ctx, -11, -7, 22, 14, [C.orange, C.blue, C.blueD][i % 3], { seed: 230 + i, tex: false, r: 2 });
    ctx.restore();
  }
}

// ---------------------------------------------------------------- paper background
let FIB = null;
function paperBg(ctx) {
  fill(ctx, C.ivory);
  if (!FIB) { FIB = []; for (let i = 0; i < 700; i++) FIB.push([M.hash01(i, 3) * W, M.hash01(i, 7) * H, 4 + M.hash01(i, 11) * 14, M.hash01(i, 13) * Math.PI, M.hash01(i, 17)]); }
  ctx.lineWidth = 1.4;
  for (const [x, y, l, a, k] of FIB) { ctx.strokeStyle = k > 0.5 ? 'rgba(15,21,22,0.045)' : 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke(); }
  const v = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.3, W / 2, H * 0.45, H * 0.8); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(120,96,60,0.10)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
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
    // headline first (so it knows where the content may start)
    let top = 700;
    if (t < SC[1]) drawLines(ctx, TX.hook, t, 0.05, SC[1], 112, Y0);
    else if (t < SC[2]) drawLines(ctx, TX.s2, t, SC[1], SC[2], 92, Y0);
    else if (t < SC[3]) drawLines(ctx, TX.s3, t, SC[2], SC[3], 92, Y0);
    else if (t < SC[4]) {
      const last = drawLines(ctx, TX.s4, t, SC[3], SC[4], 92, Y0);
      const a = E.outCubic(prog(t, SC[3] + 0.5, SC[3] + 1.0)) * (1 - prog(t, SC[4] - 0.3, SC[4]));
      ctx.globalAlpha = a; ctx.font = font(42, 500, 'UI'); let fs = 42; const mw = ctx.measureText(TX.sub4).width; if (mw > 820) fs = 42 * 820 / mw;
      ctx.font = font(fs, 500, 'UI'); ctx.fillStyle = C.blueD; ctx.textAlign = 'center'; ctx.fillText(TX.sub4, CX, last + 78); ctx.globalAlpha = 1;
      top = last + 130;
    } else { drawLines(ctx, TX.s5, t, SC[4], OUT, 104, Y0); src(ctx, t, SC[4] + 1.0, OUT); }
    // scene content on stop-motion time; pulled off to the left like a sheet of paper at the cut
    const ts = step(t), ep = E.inCubic(prog(t, end - 0.35, end));
    ctx.save();
    if (ep > 0) { ctx.translate(-1150 * ep, 40 * ep); ctx.rotate(-0.06 * ep); }
    [scene1, scene2, scene3, scene4, scene5][si](ctx, ts, top);
    ctx.restore();
  },
});

function outro(ctx, t, IMG) {
  const Tt = t - OUT;
  const ease = (a, b) => E.outCubic(prog(Tt, a, b));
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const km = ease(0, 0.7);
  // logo on a cut paper card
  const cs = sp(step(Tt), 0, M.SPRING.bouncy);
  if (cs > 0) { ctx.save(); ctx.translate(CX, 470); ctx.scale(cs, cs); ctx.translate(-CX, -470); box(ctx, CX - 380, 330, 760, 280, C.paper, { seed: 300, lift: 0.8, r: 26 }); ctx.restore(); }
  ctx.globalAlpha = km; if (IMG.logo) { const lw = 620 * (0.96 + 0.04 * km) * (1 + 0.02 * Math.sin(Tt * 3.2)), lh = lw * (356 / 1200); ctx.drawImage(IMG.logo, CX - lw / 2, 470 - lh / 2 + (1 - km) * 16, lw, lh); }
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
  // pulse line with a travelling dot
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
    box(ctx, 120, cy, 760, 214, '#FFFFFF', { seed: 310, lift: 0.8, r: 30, alpha: kc });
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
