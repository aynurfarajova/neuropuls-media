// NeuroPuls: Skill nədir. High-end flat 2D illustration (layered shapes, soft shadows). Pure function of time.
import * as M from './lib/motion.js';
import TX from './lang.js';
const { W, H, E, prog, lerp, font, fill, bump } = M;
const C = { ink: '#0F1516', blue: '#5FCBEF', blue2: '#BDE8F7', blueD: '#1A88B8', orange: '#D97757', ivory: '#F7F2E8', muted: '#59636A', cream: '#FFFDF8', sand: '#E9E1D3' };
const SC = [0, 4, 10, 16.5, 19.8, 23.8, 29.5, 35];
const SAFE = { x: 60, y: 220, w: 840 };
const CX = 500;
const c01 = (x) => Math.min(1, Math.max(0, x));
const sm = (x) => x * x * (3 - 2 * x);
const P = (t, a, b) => sm(prog(t, a, b));
const sp = (t, t0, cfg = M.SPRING.bouncy) => (t <= t0 ? 0 : M.spring(t - t0, cfg));
const out = (t, a, b) => 1 - E.inBack(prog(t, a, b), 1.4);
const win = (t, a, b, ia, ob) => Math.max(0, Math.min(sp(t, a), out(t, b - ob, b)));

// ---------------------------------------------------------------- headline (2D layer)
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
    ctx.font = font(44, 600, 'Display');
    const w = ctx.measureText(sub).width + 64, sy = y + 46 + (1 - p) * 20;
    ctx.globalAlpha = p * (1 - o);
    ctx.fillStyle = C.orange; M.rrect(ctx, CX - w / 2, sy, w, 76, 38); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.fillText(sub, CX, sy + 53);
    ctx.globalAlpha = 1;
  }
}
function src(ctx, t, a, b) {
  const al = E.outQuint(prog(t, a, a + 0.6)) * (1 - prog(t, b - 0.3, b));
  ctx.globalAlpha = al * 0.8; ctx.fillStyle = C.ink; ctx.font = font(30, 500, 'UI'); ctx.textAlign = 'center'; ctx.fillText(TX.src, CX, 1385); ctx.globalAlpha = 1;
}
// ---------------------------------------------------------------- 2D illustration kit
const rr = (ctx, x, y, w, h, r) => M.rrect(ctx, x, y, w, h, r);
function shadow(ctx, blur = 40, oy = 18, a = 0.16) { ctx.shadowColor = `rgba(15,21,22,${a})`; ctx.shadowBlur = blur; ctx.shadowOffsetY = oy; ctx.shadowOffsetX = 0; }
function noShadow(ctx) { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; }
function vgrad(ctx, y0, y1, a, b) { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
// contact shadow ellipse on the "floor"
function floorShadow(ctx, x, y, w, a = 0.14) { const g = ctx.createRadialGradient(x, y, 0, x, y, w); g.addColorStop(0, `rgba(15,21,22,${a})`); g.addColorStop(1, 'rgba(15,21,22,0)'); ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.16); ctx.translate(-x, -y); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, w, 0, M.TAU); ctx.fill(); ctx.restore(); }

// a sheet of paper with printed lines; reveal in [0,1] writes the lines left to right
function page(ctx, x, y, w, h, { lines = 5, reveal = 1, mark = false, rot = 0, accentFirst = true } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  shadow(ctx, 30, 12, 0.14); ctx.fillStyle = '#FFFFFF'; rr(ctx, -w / 2, -h / 2, w, h, 14); ctx.fill(); noShadow(ctx);
  ctx.strokeStyle = 'rgba(15,21,22,0.07)'; ctx.lineWidth = 2; rr(ctx, -w / 2, -h / 2, w, h, 14); ctx.stroke();
  const L = [0.78, 0.62, 0.7, 0.5, 0.66, 0.4].slice(0, lines);
  const pad = w * 0.12, lh = h * 0.13, y0 = -h / 2 + h * 0.2;
  let tip = null;
  L.forEach((f, i) => {
    const p = c01(reveal * L.length - i); if (p <= 0) return;
    const lw = (w - 2 * pad) * f * p, yy = y0 + i * lh;
    ctx.fillStyle = i === 0 && accentFirst ? C.blueD : C.ink; ctx.globalAlpha *= i === 0 ? 1 : 0.85;
    rr(ctx, -w / 2 + pad, yy, lw, Math.max(8, h * 0.035), 6); ctx.fill(); ctx.globalAlpha /= i === 0 ? 1 : 0.85;
    if (p < 1 || (i === L.length - 1)) tip = [-w / 2 + pad + lw, yy + h * 0.018];
  });
  if (mark) { ctx.fillStyle = C.orange; ctx.beginPath(); ctx.moveTo(w * 0.28, -h / 2 - 12); ctx.lineTo(w * 0.38, -h / 2 - 12); ctx.lineTo(w * 0.38, -h / 2 + 80); ctx.lineTo(w * 0.33, -h / 2 + 64); ctx.lineTo(w * 0.28, -h / 2 + 80); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  return tip ? [x + tip[0] * Math.cos(rot) - tip[1] * Math.sin(rot), y + tip[0] * Math.sin(rot) + tip[1] * Math.cos(rot)] : null;
}

// document folder, front view. open in [0,1] folds the front flap down toward the viewer.
// inside(ctx) draws whatever sits in the folder (between back and front).
function folder(ctx, x, y, w, h, open, inside, { back = C.blueD, front = C.blue, label = null } = {}) {
  const x0 = x - w / 2, y0 = y - h / 2;
  floorShadow(ctx, x, y + h / 2 + 10, w * 0.62, 0.18);
  // back panel + tab
  shadow(ctx, 36, 16, 0.16);
  ctx.fillStyle = back; ctx.beginPath();
  ctx.moveTo(x0, y0 + 26); ctx.arcTo(x0, y0, x0 + 26, y0, 26); ctx.lineTo(x0 + w * 0.34, y0); ctx.lineTo(x0 + w * 0.42, y0 + 40);
  ctx.lineTo(x0 + w - 26, y0 + 40); ctx.arcTo(x0 + w, y0 + 40, x0 + w, y0 + 66, 26); ctx.lineTo(x0 + w, y0 + h - 26); ctx.arcTo(x0 + w, y0 + h, x0 + w - 26, y0 + h, 26);
  ctx.lineTo(x0 + 26, y0 + h); ctx.arcTo(x0, y0 + h, x0, y0 + h - 26, 26); ctx.closePath(); ctx.fill(); noShadow(ctx);
  if (inside) inside(ctx);
  // front flap, hinged at the bottom: its top edge drops and widens (perspective) as it opens
  const fh = (h - 70) * (1 - 0.82 * open), spread = 26 * open, fy = y0 + h - fh;
  ctx.save(); shadow(ctx, 26, -6, 0.12 * (0.4 + open));
  ctx.fillStyle = vgrad(ctx, fy, y0 + h, front, M.mix(front, back, 0.25));
  ctx.beginPath(); ctx.moveTo(x0 - spread, fy + 22); ctx.arcTo(x0 - spread, fy, x0 - spread + 22, fy, 22); ctx.lineTo(x0 + w + spread - 22, fy); ctx.arcTo(x0 + w + spread, fy, x0 + w + spread, fy + 22, 22);
  ctx.lineTo(x0 + w, y0 + h - 22); ctx.arcTo(x0 + w, y0 + h, x0 + w - 22, y0 + h, 22); ctx.lineTo(x0 + 22, y0 + h); ctx.arcTo(x0, y0 + h, x0, y0 + h - 22, 22); ctx.closePath(); ctx.fill();
  noShadow(ctx);
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(x0 - spread + 18, fy + 2, w + 2 * spread - 36, 3);
  if (label && fh > 90) { ctx.fillStyle = '#FFFFFF'; rr(ctx, x - 90, fy + fh * 0.42, 180, 34, 8); ctx.fill(); ctx.fillStyle = 'rgba(15,21,22,0.25)'; rr(ctx, x - 60, fy + fh * 0.42 + 13, 120, 8, 4); ctx.fill(); }
  ctx.restore();
}

// file icon with a folded corner and a coloured band carrying the app's name (text only, no logos)
function fileIcon(ctx, x, y, w, h, col, label, k, rot = 0) {
  if (k <= 0.01) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k);
  const f = w * 0.24, x0 = -w / 2, y0 = -h / 2;
  shadow(ctx, 34, 16, 0.18);
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.moveTo(x0 + 16, y0); ctx.lineTo(x0 + w - f, y0); ctx.lineTo(x0 + w, y0 + f); ctx.lineTo(x0 + w, y0 + h - 16); ctx.arcTo(x0 + w, y0 + h, x0 + w - 16, y0 + h, 16); ctx.lineTo(x0 + 16, y0 + h); ctx.arcTo(x0, y0 + h, x0, y0 + h - 16, 16); ctx.lineTo(x0, y0 + 16); ctx.arcTo(x0, y0, x0 + 16, y0, 16); ctx.closePath(); ctx.fill();
  noShadow(ctx);
  ctx.fillStyle = '#E9E4DA'; ctx.beginPath(); ctx.moveTo(x0 + w - f, y0); ctx.lineTo(x0 + w - f, y0 + f - 8); ctx.quadraticCurveTo(x0 + w - f, y0 + f, x0 + w - f + 8, y0 + f); ctx.lineTo(x0 + w, y0 + f); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(15,21,22,0.13)'; [0.2, 0.32, 0.44].forEach((yy, i) => { rr(ctx, x0 + w * 0.16, y0 + h * yy, w * (i === 0 ? 0.42 : 0.62), 10, 5); ctx.fill(); });
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x0, y0 + h * 0.6); ctx.lineTo(x0 + w, y0 + h * 0.6); ctx.lineTo(x0 + w, y0 + h - 16); ctx.arcTo(x0 + w, y0 + h, x0 + w - 16, y0 + h, 16); ctx.lineTo(x0 + 16, y0 + h); ctx.arcTo(x0, y0 + h, x0, y0 + h - 16, 16); ctx.closePath(); ctx.fill();
  ctx.font = font(label.length > 6 ? w * 0.15 : w * 0.2, 800, 'Display'); ctx.textAlign = 'center'; ctx.fillStyle = col === C.blue ? C.ink : '#FFFFFF';
  ctx.fillText(label, 0, y0 + h * 0.8 + w * 0.06);
  ctx.restore();
}

function pencil(ctx, x, y, rot, k = 1) { // tip at (x, y)
  if (k <= 0.01) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k);
  shadow(ctx, 18, 10, 0.2);
  ctx.fillStyle = vgrad(ctx, -14, 14, '#E8896B', C.orange); ctx.fillRect(56, -15, 250, 30);
  noShadow(ctx);
  ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.fillRect(56, 4, 250, 11);
  ctx.fillStyle = '#E8C9A0'; ctx.beginPath(); ctx.moveTo(56, -15); ctx.lineTo(56, 15); ctx.lineTo(4, 2); ctx.lineTo(4, -2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = C.ink; ctx.beginPath(); ctx.moveTo(18, -5.5); ctx.lineTo(18, 5.5); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = vgrad(ctx, -15, 15, '#D9DDE0', '#9AA2A8'); ctx.fillRect(306, -16, 34, 32);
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
function toggle(ctx, x, y, on, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = M.mix('#CFC9BF', C.blueD, on); rr(ctx, -40, -22, 80, 44, 22); ctx.fill();
  shadow(ctx, 6, 2, 0.25); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(lerp(-18, 18, on), 0, 17, 0, M.TAU); ctx.fill(); noShadow(ctx);
  ctx.restore();
}

// ---------------------------------------------------------------- app screen (scene 4a)
// Only the two menu names that exist (Customize, Skills) are written; everything else is neutral placeholder bars.
const APP = { x: 90, y: 560, w: 840, h: 720 };
const CK1 = 17.15, CK2 = 18.05, CK3 = 18.95;
function appScreen(ctx, t, k) {
  if (k <= 0.01) return;
  const { x, y, w, h } = APP;
  ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.scale(k, k); ctx.translate(-(x + w / 2), -(y + h / 2));
  floorShadow(ctx, x + w / 2, y + h + 18, w * 0.5, 0.2);
  shadow(ctx, 60, 26, 0.2); ctx.fillStyle = '#FFFFFF'; rr(ctx, x, y, w, h, 28); ctx.fill(); noShadow(ctx);
  ctx.save(); rr(ctx, x, y, w, h, 28); ctx.clip();
  // title bar
  ctx.fillStyle = '#F4F1EA'; ctx.fillRect(x, y, w, 64);
  ['#E0DBD2', '#E0DBD2', '#E0DBD2'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + 36 + i * 30, y + 32, 9, 0, M.TAU); ctx.fill(); });
  // sidebar
  const SW = 270; ctx.fillStyle = '#F7F4EE'; ctx.fillRect(x, y + 64, SW, h - 64);
  ctx.fillStyle = 'rgba(15,21,22,0.10)'; [0, 1, 2].forEach((i) => { rr(ctx, x + 30, y + 112 + i * 70, [150, 120, 170][i], 18, 9); ctx.fill(); });
  const cy = y + 112 + 3 * 70 + 8, sel1 = t >= CK1;
  if (sel1) { const p = E.outBack(prog(t, CK1, CK1 + 0.3), 1.6); ctx.fillStyle = C.blue2; rr(ctx, x + 14, cy - 38, (SW - 28) * Math.max(0.2, p), 60, 14); ctx.fill(); }
  ctx.fillStyle = sel1 ? C.ink : C.muted; ctx.font = sel1 ? font(38, 800, 'Display') : font(38, 500, 'UI'); ctx.textAlign = 'left'; ctx.fillText('Customize', x + 30, cy + 3);
  // main panel
  const MX = x + SW + 34;
  if (!sel1) {
    ctx.fillStyle = 'rgba(15,21,22,0.08)'; rr(ctx, MX, y + 130, 300, 22, 11); ctx.fill(); rr(ctx, MX, y + 172, 220, 22, 11); ctx.fill();
    ctx.strokeStyle = 'rgba(15,21,22,0.14)'; ctx.lineWidth = 3; rr(ctx, MX, y + h - 170, w - SW - 68, 110, 22); ctx.stroke();
  } else {
    const a = E.outQuint(prog(t, CK1 + 0.05, CK1 + 0.45));
    ctx.globalAlpha = a;
    // tabs: placeholder + Skills
    const s2 = t >= CK2;
    ctx.fillStyle = 'rgba(15,21,22,0.10)'; rr(ctx, MX, y + 108, 110, 20, 10); ctx.fill();
    ctx.font = s2 ? font(42, 800, 'Display') : font(42, 500, 'UI'); ctx.fillStyle = s2 ? C.ink : C.muted; ctx.fillText('Skills', MX + 150, y + 130);
    if (s2) { const p = E.outCubic(prog(t, CK2, CK2 + 0.25)); ctx.fillStyle = C.orange; ctx.fillRect(MX + 150, y + 142, ctx.measureText('Skills').width * p, 5); }
    ctx.fillStyle = 'rgba(15,21,22,0.08)'; ctx.fillRect(MX, y + 150, w - SW - 68, 2);
    if (s2) {
      const rows = [[C.blueD, 'Excel'], [C.blue, 'Word'], [C.orange, 'PowerPoint'], [C.ink, 'PDF']];
      rows.forEach(([col, nm], i) => {
        const pa = E.outBack(prog(t, CK2 + 0.12 + i * 0.1, CK2 + 0.5 + i * 0.1), 1.4); if (pa <= 0) return;
        const ry = y + 182 + i * 118;
        ctx.save(); ctx.globalAlpha = a * c01(pa); ctx.translate(0, (1 - pa) * 26);
        const lit = i === 0 && t >= CK3;
        ctx.fillStyle = lit ? '#EAF7FC' : '#FAF8F4'; rr(ctx, MX, ry, w - SW - 68, 98, 18); ctx.fill();
        if (lit) { ctx.strokeStyle = C.blue; ctx.lineWidth = 4; rr(ctx, MX, ry, w - SW - 68, 98, 18); ctx.stroke(); }
        ctx.fillStyle = col; rr(ctx, MX + 18, ry + 21, 56, 56, 14); ctx.fill();
        ctx.fillStyle = '#FFFFFF'; rr(ctx, MX + 34, ry + 33, 24, 32, 4); ctx.fill();
        ctx.fillStyle = C.ink; ctx.font = font(nm.length > 6 ? 34 : 38, 700, 'Display'); ctx.textAlign = 'left'; ctx.fillText(nm, MX + 92, ry + 62);
        toggle(ctx, MX + w - SW - 68 - 64, ry + 49, i === 0 ? M.spring(t - CK3, M.SPRING.snappy) * (t > CK3 ? 1 : 0) : 0, 0.9);
        ctx.restore();
      });
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  // cursor
  const P1 = [x + 520, y + 560], P2 = [x + 120, cy - 8], P3 = [MX + 190, y + 120], P4 = [x + w - 112, y + 228];
  const path = [[16.7, P1], [CK1 - 0.05, P2], [CK1 + 0.35, P2], [CK2 - 0.05, P3], [CK2 + 0.35, P3], [CK3 - 0.05, P4], [19.6, P4]];
  let cp = P1; for (let i = 0; i < path.length - 1; i++) { const [a0, A] = path[i], [b0, B] = path[i + 1]; if (t >= a0 && t <= b0) { const e = E.inOutCubic(prog(t, a0, b0)); cp = [lerp(A[0], B[0], e), lerp(A[1], B[1], e)]; } else if (t > b0) cp = B; }
  [CK1, CK2, CK3].forEach((c) => clickRing(ctx, cp[0], cp[1], t, c));
  let cs = 1; [CK1, CK2, CK3].forEach((c) => { const d = t - c; if (d >= 0 && d < 0.18) cs = 1 - 0.18 * Math.sin(d / 0.18 * Math.PI); });
  if (t > 16.6) cursorArrow(ctx, cp[0], cp[1], cs);
  ctx.restore();
}

// ---------------------------------------------------------------- shelf (scene 5)
function binder(ctx, x, y, w, h, col, lit, k) {
  if (k <= 0.01) return;
  ctx.save(); ctx.translate(x, y + h / 2); ctx.scale(k, k); ctx.translate(-x, -(y + h / 2));
  if (lit > 0) { ctx.save(); ctx.globalAlpha = lit * 0.55; const g = ctx.createRadialGradient(x, y + h / 2, 10, x, y + h / 2, w * 2.4); g.addColorStop(0, 'rgba(217,119,87,0.6)'); g.addColorStop(1, 'rgba(217,119,87,0)'); ctx.fillStyle = g; ctx.fillRect(x - w * 3, y - h, w * 6, h * 3); ctx.restore(); }
  shadow(ctx, 24, 10, 0.2); ctx.fillStyle = vgrad(ctx, y, y + h, col, M.mix(col, '#000000', 0.12)); rr(ctx, x - w / 2, y, w, h, 14); ctx.fill(); noShadow(ctx);
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; rr(ctx, x - w / 2 + 8, y + 8, 8, h - 16, 4); ctx.fill();
  ctx.fillStyle = '#FFFFFF'; rr(ctx, x - w * 0.3, y + h * 0.16, w * 0.6, h * 0.24, 6); ctx.fill();
  ctx.fillStyle = 'rgba(15,21,22,0.25)'; rr(ctx, x - w * 0.2, y + h * 0.24, w * 0.4, 7, 3); ctx.fill(); rr(ctx, x - w * 0.2, y + h * 0.3, w * 0.28, 7, 3); ctx.fill();
  ctx.strokeStyle = '#C9CDD1'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y + h * 0.7, w * 0.16, 0, M.TAU); ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- film
const FX = CX, FY = 1010, FW = 600, FH = 430;   // folder geometry (scenes 1-4)
function scenes(ctx, t) {
  const inK = sp(t, 0.1, M.SPRING.gentle);
  const mainK = t < SC[5] ? inK * out(t, SC[5] - 0.35, SC[5]) : 0;
  const bob = 6 * Math.sin(t * 1.7);
  // hide the folder while the app screen is up
  const appK = win(t, SC[3] + 0.05, SC[4] - 0.05, 0, 0.35);
  const folderK = mainK * (1 - c01(appK * 1.4));
  // folder open amount: peeks in the hook, opens for sheets / files, closes for the app, opens to receive the written page
  const open = c01(0.18 * bump(t, 2.2, 0.9) + sp(t, 4.3, M.SPRING.gentle) - sp(t, SC[3] - 0.4, M.SPRING.snappy) + sp(t, 22.3, M.SPRING.snappy) - sp(t, 23.3, M.SPRING.snappy));

  if (folderK > 0.01) {
    ctx.save(); ctx.translate(FX, FY + FH / 2); ctx.scale(folderK, folderK); ctx.translate(-FX, -(FY + FH / 2)); ctx.translate(0, bob);
    // hook: three identical "task" cards loop into the folder (repetitive work)
    const inside = (c) => {
      if (t < SC[1] + 0.3) {
        for (let i = 0; i < 3; i++) {
          const ph = c01((t - 0.6 - i * 0.9) / 1.1);
          if (ph <= 0 || ph >= 1) continue;
          const e = E.inOutCubic(ph);
          const yy = lerp(FY - 330, FY + 20, e), sx = lerp(FX + 130, FX, e), a = ph < 0.8 ? 1 : 1 - (ph - 0.8) / 0.2;
          c.save(); c.globalAlpha = a; c.translate(sx, yy); c.rotate(lerp(0.2, 0, e));
          shadow(c, 20, 8, 0.15); c.fillStyle = '#FFFFFF'; rr(c, -120, -70, 240, 140, 18); c.fill(); noShadow(c);
          c.fillStyle = C.orange; rr(c, -96, -46, 44, 44, 12); c.fill();
          c.strokeStyle = '#FFFFFF'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.arc(-74, -24, 11, -2.6, 2.2); c.stroke();
          { const ax = -74 + 11 * Math.cos(2.2), ay = -24 + 11 * Math.sin(2.2); c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(ax - 8, ay - 2); c.lineTo(ax + 4, ay - 7); c.lineTo(ax + 2, ay + 7); c.closePath(); c.fill(); }
          c.fillStyle = 'rgba(15,21,22,0.2)'; rr(c, -36, -38, 120, 12, 6); c.fill(); rr(c, -36, -16, 84, 12, 6); c.fill(); rr(c, -96, 22, 180, 12, 6); c.fill();
          c.restore();
        }
      }
      // scene 2: instruction sheets rise out
      const up = Math.max(0, sp(t, 4.8, M.SPRING.bouncy) - sp(t, SC[2] - 0.35, M.SPRING.snappy));
      if (up > 0.01) {
        [[-150, -0.1], [0, 0.0], [150, 0.1]].forEach(([dx, r], i) => {
          const u = c01(up * 1.15 - i * 0.07);
          page(c, FX + dx * u, lerp(FY + 40, FY - 210 - (i === 1 ? 30 : 0), u), 300, 380, { mark: i === 2, rot: r * u, lines: 5 });
        });
      }
      // scene 4b: written page drops in
      const dive = E.inOutCubic(prog(t, 22.45, 23.15));
      if (t > 22.4 && t < 23.2) page(c, FX, lerp(FY - 230, FY + 40, dive), 420, 480, { reveal: 1, lines: 5 });
    };
    folder(ctx, FX, FY, FW, FH, open, inside, { label: true });
    ctx.restore();
  }

  // scene 3: four file icons
  if (t > SC[2] - 0.2 && t < SC[3] + 0.2) {
    const G = [[FX - 175, 780], [FX + 175, 780], [FX - 175, 1080], [FX + 175, 1080]];
    const cols = [[C.blueD, 'Excel'], [C.blue, 'Word'], [C.orange, 'PowerPoint'], [C.ink, 'PDF']];
    G.forEach(([gx, gy], i) => {
      const k = Math.max(0, sp(t, SC[2] + 0.15 + i * 0.16, M.SPRING.bouncy) - sp(t, SC[3] - 0.35 + i * 0.03, M.SPRING.snappy));
      const e = c01(k);
      fileIcon(ctx, lerp(FX, gx, e), lerp(FY + 60, gy, e) + 6 * Math.sin(t * 2 + i) * e, 230, 290, cols[i][0], cols[i][1], Math.min(1.08, k), (1 - e) * (i % 2 ? -0.4 : 0.4) + 0.03 * Math.sin(t * 1.3 + i));
    });
  }

  // scene 4a: the app screen
  appScreen(ctx, t, appK);

  // scene 4b: page + pencil writing (above the folder)
  const wk = t > SC[4] - 0.1 && t < 22.5 ? Math.max(0, sp(t, SC[4] + 0.1, M.SPRING.bouncy)) : 0;
  if (wk > 0.01) {
    const rv = prog(t, 20.3, 22.2);
    ctx.save(); ctx.translate(FX, 790); ctx.scale(wk, wk); ctx.translate(-FX, -790);
    const tip = page(ctx, FX, 790 + bob, 420, 480, { reveal: rv, lines: 5 }) || [FX - 120, 700];
    const lift = rv <= 0 || rv >= 1 ? 40 : 6 * Math.abs(Math.sin(t * 9));
    pencil(ctx, tip[0] + 4, tip[1] - lift, -0.85, 1);
    ctx.restore();
  }

  // scene 5: shelf of skills, only the needed one lights up
  if (t >= SC[5] - 0.05 && t < SC[6]) {
    const sy = 1270, cols = [C.blueD, C.ink, C.orange, C.ink, C.blueD];
    floorShadow(ctx, FX, sy + 44, 470, 0.2);
    const pk = sp(t, SC[5] + 0.05, M.SPRING.gentle);
    ctx.save(); ctx.globalAlpha = c01(pk * 1.5);
    shadow(ctx, 20, 10, 0.15); ctx.fillStyle = vgrad(ctx, sy, sy + 40, '#E2C9A6', '#CDAF88'); rr(ctx, FX - 420, sy, 840, 40, 10); ctx.fill(); noShadow(ctx);
    ctx.restore();
    const pull = sp(t, 25.75, M.SPRING.bouncy);
    [-300, -150, 0, 150, 300].forEach((dx, i) => {
      const k = sp(t, SC[5] + 0.1 + Math.abs(i - 2) * 0.12, M.SPRING.bouncy);
      const lit = i === 2 ? c01(pull) : 0;
      const fl = i === 2 ? 60 * pull + 8 * pull * Math.sin(t * 2.6) : 3 * Math.sin(t * 1.7 + i);
      binder(ctx, FX + dx, sy - 400 - fl, 118, 400, i === 2 ? M.mix('#E3A68F', C.orange, lit) : cols[i], lit * (0.8 + 0.2 * Math.sin(t * 3.1)), k);
    });
    // task card flies in
    const fly = prog(t, 24.9, 25.75);
    if (t > 24.9 && t < 25.8) {
      const e = E.inOutCubic(fly), x = lerp(900, FX, e), y = lerp(640, 960, e) - Math.sin(e * Math.PI) * 120, s = lerp(1, 0.4, P(t, 25.5, 25.8));
      ctx.save(); ctx.translate(x, y); ctx.rotate(lerp(-0.4, 0, e)); ctx.scale(s, s);
      shadow(ctx, 20, 8, 0.2); ctx.fillStyle = '#FFFFFF'; rr(ctx, -110, -66, 220, 132, 18); ctx.fill(); noShadow(ctx);
      ctx.fillStyle = C.orange; rr(ctx, -88, -44, 42, 42, 12); ctx.fill(); ctx.fillStyle = 'rgba(15,21,22,0.2)'; rr(ctx, -30, -36, 110, 12, 6); ctx.fill(); rr(ctx, -88, 20, 168, 12, 6); ctx.fill();
      ctx.restore();
    }
  }
}

M.film({
  fonts: [font(100, 800, 'Display'), font(40, 500, 'UI'), font(40, 700, 'Display'), font(40, 600, 'Display')],
  images: { logo: 'assets/logo.png' },
  samples: 1,
  hits: [[CK1, 'click', 'click'], [CK2, 'click', 'click'], [CK3, 'click', 'click']],
  draw(ctx, u, t, IMG) {
    fill(ctx, C.ivory);
    const bl = (x, y, r, col, a) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(247,242,232,0)'); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; };
    if (t >= SC[6]) { outro(ctx, t, IMG); return; }
    bl(W * (0.2 + 0.05 * Math.sin(t * 0.3)), H * 0.62, 760, '#CFEFFA', 0.55);
    bl(W * (0.85 - 0.05 * Math.cos(t * 0.25)), H * 0.3, 620, '#F8DCCD', 0.45);
    scenes(ctx, t);
    const Y0 = SAFE.y + 20;
    if (t < SC[1]) drawLines(ctx, TX.hook, t, 0.05, SC[1], 96, Y0);
    else if (t < SC[2]) drawLines(ctx, TX.s2, t, SC[1], SC[2], 88, Y0, TX.s2sub);
    else if (t < SC[3]) drawLines(ctx, TX.s3, t, SC[2], SC[3], 84, Y0);
    else if (t < SC[4]) drawLines(ctx, TX.s4a, t, SC[3], SC[4], 90, Y0);
    else if (t < SC[5]) drawLines(ctx, TX.s4b, t, SC[4], SC[5], 86, Y0);
    else { drawLines(ctx, TX.s5, t, SC[5], SC[6], 86, Y0); src(ctx, t, SC[5] + 0.8, SC[6]); }
  },
});

function outro(ctx, t, IMG) {
  const t0 = SC[6], T = t - t0;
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
