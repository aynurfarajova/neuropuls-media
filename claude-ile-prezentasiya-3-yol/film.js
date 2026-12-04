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
  box(ctx, 60, 1180, 840, 26, C.grey, { seed: 3, tex: true, r: 6, alpha: c01(t * 3) });
  [0, 1, 2].forEach((i) => {
    const x = 92 + i * 285, y = 800, w = 220, h = 370;
    const s = sp(t, 0.25 + i * 0.22, M.SPRING.bouncy);
    if (s <= 0) return;
    ctx.save(); jig(ctx, t, x + w / 2, y + h, 10 + i);
    ctx.translate(0, (1 - s) * 520);
    const op = 0.28 * E.outCubic(prog(t, 2.3 + i * 0.15, 2.9 + i * 0.15));
    door(ctx, x, y, w, h, op, i + 1, cols[i], 20 + i * 10);
    ctx.restore();
  });
}
function scene2(ctx, t) {
  const L = t - SC[1];
  ctx.save(); jig(ctx, t, 185, 1100, 50); enterPop(ctx, L, 0, 185, 1100);
  door(ctx, DOOR.x, DOOR.y, DOOR.w, DOOR.h, E.outCubic(prog(L, 0.3, 1.0)), 1, C.blueD, 60);
  ctx.restore();
  // chat bubble with the request
  const bi = E.outBack(prog(L, 0.6, 1.1), 1.4);
  if (bi > 0) {
    const bx = 340, by = 650, bw = 580, bh = 150;
    ctx.save(); jig(ctx, t, bx + bw / 2, by, 51); ctx.translate((1 - bi) * 520, 0);
    cut(ctx, [...rrPts(bx, by, bw, bh, 34), [bx + 90, by + bh], [bx + 60, by + bh + 44], [bx + 50, by + bh]].slice(0), C.paper, { seed: 52, lift: 0.5 });
    const str = TX.ask, n = Math.floor(str.length * prog(L, 1.1, 2.4));
    ctx.font = font(40, 500, 'UI'); let fs = 40; const mw = ctx.measureText(str).width; if (mw > bw - 70) fs = 40 * (bw - 70) / mw;
    ctx.font = font(fs, 500, 'UI'); ctx.fillStyle = C.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    const x0 = bx + 36, part = str.slice(0, n); ctx.fillText(part, x0, by + bh / 2 + fs * 0.36);
    if (n < str.length && Math.floor(t * 4) % 2 === 0) { ctx.fillStyle = C.orange; ctx.fillRect(x0 + ctx.measureText(part).width + 6, by + bh / 2 - fs * 0.45, 5, fs * 0.9); }
    ctx.restore();
  }
  // the PowerPoint file walks out of the door and grows into a deck
  const fp = E.inOutCubic(prog(L, 2.6, 3.5));
  if (fp > 0) {
    const fx = lerp(190, 640, fp), fy = lerp(930, 1120, fp), s = lerp(0.25, 1, fp);
    const fan = [E.outBack(prog(L, 3.7, 4.1), 1.5), E.outBack(prog(L, 3.95, 4.35), 1.5)];
    [[-0.12, 1, 2], [0.12, 0, 1]].forEach(([r, k, th]) => {
      if (fan[k] <= 0) return;
      ctx.save(); ctx.translate(fx, fy); ctx.rotate(r * fan[k]); ctx.translate(-fx, -fy);
      slide(ctx, fx - 190, fy - 140, 380, 280, 70 + k * 20, th); ctx.restore();
    });
    ctx.save(); jig(ctx, t, fx, fy, 53); ctx.translate(fx, fy); ctx.scale(s, s); ctx.translate(-fx, -fy);
    slide(ctx, fx - 190, fy - 140, 380, 280, 90, 0);
    ctx.restore();
    check(ctx, fx + 190, fy - 140, 46, sp(L, 4.5));
  }
}
function scene3(ctx, t) {
  const L = t - SC[2];
  ctx.save(); jig(ctx, t, 185, 1100, 60); enterPop(ctx, L, 0, 185, 1100);
  door(ctx, DOOR.x, DOOR.y, DOOR.w, DOOR.h, E.outCubic(prog(L, 0.2, 0.9)), 2, C.ink, 100);
  ctx.restore();
  const wp = E.inOutCubic(prog(L, 0.8, 1.6));
  if (wp <= 0) return;
  const x = 330, y = 680, w = 590, h = 520;
  const cx = lerp(185, x + w / 2, wp), cy = lerp(935, y + h / 2, wp), s = lerp(0.2, 1, wp);
  const K = [2.6, 3.6];
  ctx.save(); jig(ctx, t, x + w / 2, y + h, 61, 0.6); ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-(x + w / 2), -(y + h / 2));
  box(ctx, x, y, w, h, C.paper, { seed: 110, lift: 1, r: 16 });
  box(ctx, x, y, w, 56, C.ink, { seed: 111, tex: false, r: 16 });
  [0, 1, 2].forEach((i) => disc(ctx, x + 30 + i * 26, y + 28, 7, i ? '#5A6266' : C.orange, { seed: 112 + i, tex: false }));
  box(ctx, x + 120, y + 18, 150, 20, '#39424A', { seed: 115, tex: false, r: 6 });
  // the "Claude" button in the toolbar (real name only, no logo)
  const on = c01((L - K[0]) * 6);
  const pillCol = M.mix('#39424A', C.orange, on);
  box(ctx, x + w - 168, y + 10, 152, 38, pillCol, { seed: 116, tex: false, r: 19 });
  label(ctx, 'Claude', x + w - 92, y + 39, 27, '#FFFFFF', 700);
  // thumbnails
  [0, 1, 2].forEach((i) => { box(ctx, x + 18, y + 76 + i * 92, 104, 76, i === 0 ? '#FFFFFF' : '#F1ECE2', { seed: 117 + i, tex: false, r: 6 }); ctx.strokeStyle = i === 0 ? C.orange : C.grey; ctx.lineWidth = 3; M.rrect(ctx, x + 18, y + 76 + i * 92, 104, 76, 6); ctx.stroke(); });
  // main slide
  const sx = x + 142, sy = y + 76, sw = w - 160, sh = h - 96;
  box(ctx, sx, sy, sw, sh, '#FFFFFF', { seed: 120, tex: false, r: 8 });
  box(ctx, sx + 30, sy + 30, sw * 0.6, 26, C.ink, { seed: 121, tex: false, r: 5 });
  const mp = E.inOutCubic(prog(L, 3.7, 4.3));                     // bullets -> diagram
  [0, 1, 2].forEach((i) => {
    const a = 1 - c01(mp * 1.6 - i * 0.2); if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a; disc(ctx, sx + 44, sy + 120 + i * 80, 9, C.blueD, { seed: 122 + i, tex: false }); box(ctx, sx + 66, sy + 110 + i * 80, sw * (0.7 - i * 0.12), 20, C.grey, { seed: 125 + i, tex: false, r: 5 }); ctx.restore();
  });
  const nodes = [[sx + sw * 0.2, sy + 250], [sx + sw * 0.5, sy + 160], [sx + sw * 0.8, sy + 250]];
  const nc = [C.blue, C.blueD, C.orange];
  if (mp > 0.2) {
    ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 6; ctx.lineCap = 'round';
    const lp = prog(mp, 0.4, 1);
    [[0, 1], [1, 2]].forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(...nodes[a]); ctx.lineTo(lerp(nodes[a][0], nodes[b][0], lp), lerp(nodes[a][1], nodes[b][1], lp)); ctx.stroke(); });
    ctx.restore();
    nodes.forEach(([nx, ny], i) => { const k = sp(L, 3.85 + i * 0.15); if (k <= 0) return; ctx.save(); ctx.translate(nx, ny); ctx.scale(k, k); disc(ctx, 0, 0, 44, nc[i], { seed: 130 + i, lift: 0.4 }); ctx.restore(); box(ctx, nx - 50, ny + 62, 100 * c01(k), 16, C.grey, { seed: 135 + i, tex: false, r: 4 }); });
  }
  ctx.restore();
  // cursor: toolbar button, then the slide
  if (wp >= 1) {
    const cp = path(L, [[1.8, 960, 1420], [2.45, x + w - 100, y + 30], [3.1, x + w - 100, y + 30], [3.5, sx + sw * 0.5, sy + 200], [4.6, sx + sw * 0.5, sy + 200], [5.4, sx + sw * 0.7, sy + 380]]);
    K.forEach((k) => ringFx(ctx, cp[0], cp[1], L, k));
    cursor(ctx, cp[0], cp[1], press(L, K), c01((L - 1.75) * 5));
    check(ctx, x + w - 70, y + h - 40, 46, sp(L, 4.7));
  }
}
function scene4(ctx, t, top) {
  const L = t - SC[3];
  ctx.save(); jig(ctx, t, 185, 1100, 70); enterPop(ctx, L, 0, 185, 1100);
  door(ctx, DOOR.x, DOOR.y + 20, DOOR.w, DOOR.h, E.outCubic(prog(L, 0.2, 0.9)), 3, C.orange, 140);
  ctx.restore();
  const y1 = Math.max(top, 700), y2 = y1 + 250;
  const card = (t0, y, col, txt, tcol, seed) => {
    const p = E.inOutCubic(prog(L, t0, t0 + 0.7)); if (p <= 0) return;
    const cx = lerp(185, 640, p), cy = lerp(950, y + 60, p), s = lerp(0.2, 1, p);
    ctx.save(); jig(ctx, t, cx, cy, seed); ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-640, -(y + 60));
    box(ctx, 390, y, 500, 120, col, { seed, lift: 0.8, r: 18 });
    label(ctx, txt, 640, y + 80, 58, tcol, 800);
    ctx.restore();
  };
  card(0.8, y1, C.blueD, 'Claude', '#FFFFFF', 150);
  card(1.3, y2, C.paper, 'Gamma', C.ink, 160);
  // paper cable: two halves grow and snap together
  const cp = prog(L, 2.1, 2.7), mid = (y1 + 120 + y2) / 2;
  if (cp > 0) {
    const g = E.outCubic(cp);
    box(ctx, 626, y1 + 118, 28, (mid - y1 - 118) * g + 4, C.orange, { seed: 170, tex: false, r: 6 });
    box(ctx, 626, y2 - (y2 - mid) * g - 2, 28, (y2 - mid) * g + 4, C.orange, { seed: 171, tex: false, r: 6 });
    const snap = sp(L, 2.7, M.SPRING.snappy);
    if (snap > 0) { ctx.save(); ctx.translate(640, mid); ctx.scale(snap, snap); box(ctx, -34, -24, 68, 48, C.ink, { seed: 172, r: 10, lift: 0.6 }); box(ctx, -12, -24, 4, 48, C.orange, { seed: 173, tex: false, r: 1 }); box(ctx, 8, -24, 4, 48, C.orange, { seed: 174, tex: false, r: 1 }); ctx.restore(); }
    ringFx(ctx, 640, mid, L, 2.72);
  }
  // designed slides fan out of the Gamma card
  [0, 1, 2].forEach((i) => {
    const p = E.outBack(prog(L, 3.2 + i * 0.25, 3.7 + i * 0.25), 1.5); if (p <= 0) return;
    const tx = 395 + i * 172, ty = y2 + 170;
    const cx = lerp(640, tx + 80, p), cy = lerp(y2 + 60, ty + 55, p);
    ctx.save(); jig(ctx, t, cx, cy, 180 + i); ctx.translate(cx, cy); ctx.rotate((i - 1) * 0.06 * p); ctx.scale(lerp(0.3, 1, p), lerp(0.3, 1, p)); ctx.translate(-(tx + 80), -(ty + 55));
    const bg = [C.blueD, C.orange, C.ink][i];
    box(ctx, tx, ty, 160, 110, bg, { seed: 190 + i, lift: 0.5, r: 8 });
    disc(ctx, tx + 118, ty + 40, 22, [C.orange, C.paper, C.blue][i], { seed: 195 + i, tex: false });
    box(ctx, tx + 16, ty + 22, 66, 12, '#FFFFFF', { seed: 198 + i, tex: false, r: 3 });
    box(ctx, tx + 16, ty + 46, 50, 8, 'rgba(255,255,255,0.6)', { seed: 201 + i, tex: false, r: 3 });
    box(ctx, tx + 16, ty + 74, 128, 18, 'rgba(255,255,255,0.28)', { seed: 204 + i, tex: false, r: 4 });
    ctx.restore();
  });
}
function scene5(ctx, t) {
  const L = t - SC[4];
  const x = 330, y = 760, w = 250, h = 400;
  ctx.save(); jig(ctx, t, x + w / 2, y + h, 80); enterPop(ctx, L, 0, x + w / 2, y + h);
  door(ctx, x, y, w, h, E.outCubic(prog(L, 0.25, 0.9)), 1, C.blueD, 210);
  ctx.restore();
  // the slide file comes forward through the open door
  const fp = E.outBack(prog(L, 0.8, 1.4), 1.3);
  if (fp > 0) { ctx.save(); jig(ctx, t, 560, 1060, 81); ctx.translate(560, 1060); ctx.scale(fp, fp); ctx.rotate(0.05); ctx.translate(-560, -1060); slide(ctx, 420, 960, 300, 220, 220, 0); ctx.restore(); }
  check(ctx, 730, 950, 62, sp(L, 1.5));
  // paper confetti on 12s
  for (let i = 0; i < 18; i++) {
    const t0 = 1.6 + M.hash01(i, 5) * 0.4; if (L < t0) continue;
    const d = L - t0, px = 120 + M.hash01(i, 6) * 780, py = 640 + d * (160 + M.hash01(i, 8) * 140) + Math.sin(d * 3 + i) * 10;
    if (py > 1380) continue;
    ctx.save(); ctx.translate(px, py); ctx.rotate(d * (2 + M.hash01(i, 9) * 3) + i);
    box(ctx, -10, -6, 20, 12, [C.orange, C.blue, C.blueD][i % 3], { seed: 230 + i, tex: false, r: 2, alpha: 1 - prog(py, 1250, 1380) });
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
