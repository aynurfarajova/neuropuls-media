// NeuroPuls: Plugin — hazır iş dəsti. Pop-up book (2.5D canvas): paper layers rise from an open book. Pure function of time.
import * as M from './lib/motion.js';
import TX from './lang.js';
const { W, H, E, prog, lerp, font, fill } = M;
const C = { ink: '#0F1516', ink2: '#26333A', blue: '#5FCBEF', blue2: '#BDE8F7', blueD: '#1A88B8', orange: '#D97757', orange2: '#F0B49E', ivory: '#F7F2E8', muted: '#59636A', cream: '#FFFDF8', sand: '#E9E1D3', bar: '#E4DED2' };
const SC = [0, 4, 10, 16, 23.5, 30];
const OUT = SC[5];
const SAFE = { x: 60, y: 220, w: 840 };
const CX = 500;
const BASE = 1238;          // the gutter line where pop-ups stand
const c01 = (x) => Math.min(1, Math.max(0, x));
const sp = (t, t0, cfg = M.SPRING.bouncy) => (t <= t0 ? 0 : M.spring(t - t0, cfg));
const fold = (t, a, b) => 1 - E.inCubic(prog(t, a, b));   // pop-up folds back into the book
const rr = (ctx, x, y, w, h, r) => M.rrect(ctx, x, y, w, h, r);
function shadow(ctx, blur = 30, oy = 14, a = 0.18) { ctx.shadowColor = `rgba(15,21,22,${a})`; ctx.shadowBlur = blur; ctx.shadowOffsetY = oy; ctx.shadowOffsetX = 0; }
function noShadow(ctx) { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; }

// ---------------------------------------------------------------- headline (flat 2D layer)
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
    const a = k * 0.09;
    const p = E.outBack(prog(t, t0 + a, t0 + a + 0.55), 1.3);
    const y = y0 + size + k * size * 1.16;
    if (p <= 0) return;
    const segs = parse(l);
    let x = CX - lineW(ctx, segs) / 2;
    ctx.globalAlpha = Math.max(0, Math.min(1, p * 1.6) * (1 - o));
    for (const [str, col] of segs) { ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.fillText(str, x, y + (1 - p) * 60 - o * 30); x += ctx.measureText(str).width; }
    ctx.globalAlpha = 1;
  });
}
function src(ctx, t, a, b) {
  const al = E.outQuint(prog(t, a, a + 0.6)) * (1 - prog(t, b - 0.3, b));
  ctx.globalAlpha = al * 0.8; ctx.fillStyle = C.ink; ctx.font = font(30, 500, 'UI'); ctx.textAlign = 'center'; ctx.fillText(TX.src, CX, 1392); ctx.globalAlpha = 1;
}
function fitFont(ctx, str, size, weight, maxw, fam = 'Display') { ctx.font = font(size, weight, fam); const w = ctx.measureText(str).width; if (w > maxw) ctx.font = font(size * maxw / w, weight, fam); }

// ---------------------------------------------------------------- the book
const PT = 1150, PB = 1336, PL = 112, PR = 888;  // page box
function pageShape(ctx, side, w = 1) { // side -1 left, +1 right; w = 0..1 width fraction
  const ex = CX + side * (CX - PL) * w;
  ctx.beginPath();
  ctx.moveTo(CX, PT + 14);
  ctx.quadraticCurveTo(CX + side * (CX - PL) * w * 0.5, PT - 10, ex, PT + 6);
  ctx.lineTo(ex + side * 10 * w, PB);
  ctx.quadraticCurveTo(CX + side * (CX - PL) * w * 0.5, PB - 14, CX, PB + 4);
  ctx.closePath();
}
function paperFill(ctx, side, dark = 0) {
  const g = ctx.createLinearGradient(CX, 0, CX + side * 380, 0);
  g.addColorStop(0, `rgb(${222 - dark},${214 - dark},${198 - dark})`); g.addColorStop(0.16, `rgb(${250 - dark},${246 - dark},${236 - dark})`); g.addColorStop(1, `rgb(${255 - dark},${253 - dark},${247 - dark})`);
  return g;
}
function book(ctx, t) {
  const k = sp(t, 0.05, M.SPRING.gentle);
  if (k <= 0.01) return;
  const open = E.inOutCubic(prog(t, 0.55, 1.35));
  ctx.save(); ctx.translate(CX, PB); ctx.scale(0.9 + 0.1 * k, 0.9 + 0.1 * k); ctx.translate(-CX, -PB); ctx.globalAlpha = c01(k * 1.5);
  // table shadow
  const g = ctx.createRadialGradient(CX, PB + 10, 0, CX, PB + 10, 470); g.addColorStop(0, 'rgba(15,21,22,0.22)'); g.addColorStop(1, 'rgba(15,21,22,0)');
  ctx.save(); ctx.translate(CX, PB + 10); ctx.scale(1, 0.16); ctx.translate(-CX, -(PB + 10)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(CX, PB + 10, 470, 0, M.TAU); ctx.fill(); ctx.restore();
  // hard cover under the pages (right half always, left half when open)
  ctx.fillStyle = C.blueD;
  const cw = (CX - PL + 22) * open;
  rr(ctx, CX - cw, PT - 4, cw + (CX - PL + 22), PB - PT + 26, 14); ctx.fill();
  ctx.fillStyle = '#156E95'; ctx.fillRect(CX - cw, PB + 8, cw + (CX - PL + 22), 14);
  // page stack edges
  ctx.fillStyle = '#E9E1D3'; ctx.fillRect(CX - (CX - PL) * open, PB - 2, (CX - PL) * (1 + open), 10);
  // right page
  pageShape(ctx, 1); ctx.fillStyle = paperFill(ctx, 1); ctx.fill();
  // left page appears as the cover swings past the spine
  if (open > 0.5) { pageShape(ctx, -1, 1); ctx.fillStyle = paperFill(ctx, -1); ctx.fill(); }
  // cover swinging over (right -> left)
  if (open < 1) {
    const c = Math.cos(Math.PI * open), side = c >= 0 ? 1 : -1, w = Math.abs(c);
    ctx.fillStyle = side > 0 ? C.blueD : '#F0E9DC';
    ctx.beginPath(); ctx.moveTo(CX, PT - 4 - 40 * (1 - w)); ctx.lineTo(CX + side * (CX - PL + 22) * w, PT - 4 - 60 * (1 - w)); ctx.lineTo(CX + side * (CX - PL + 22) * w, PB + 22); ctx.lineTo(CX, PB + 22); ctx.closePath(); ctx.fill();
    if (side > 0 && w > 0.2) { ctx.fillStyle = C.orange; ctx.fillRect(CX + 40 * w, PT + 60, 300 * w, 20); ctx.fillStyle = C.blue; ctx.fillRect(CX + 40 * w, PT + 96, 180 * w, 12); }
  }
  // gutter
  ctx.strokeStyle = 'rgba(15,21,22,0.18)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(CX, PT + 14); ctx.lineTo(CX, PB + 4); ctx.stroke();
  ctx.restore();
}
// a page turning right -> left during [a, a+d]
function pageTurn(ctx, t, a, d = 0.7) {
  const p = prog(t, a, a + d); if (p <= 0 || p >= 1) return;
  const e = E.inOutCubic(p), c = Math.cos(Math.PI * e), side = c >= 0 ? 1 : -1, w = Math.abs(c);
  ctx.save();
  shadow(ctx, 30, 6, 0.14 * (1 - w));
  const lift = 70 * Math.sin(Math.PI * e);
  ctx.beginPath(); ctx.moveTo(CX, PT + 14);
  ctx.quadraticCurveTo(CX + side * (CX - PL) * w * 0.5, PT - 10 - lift, CX + side * (CX - PL) * w, PT + 6 - lift * 0.6);
  ctx.lineTo(CX + side * (CX - PL) * w, PB - lift * 0.4);
  ctx.quadraticCurveTo(CX + side * (CX - PL) * w * 0.5, PB - 14 - lift * 0.3, CX, PB + 4); ctx.closePath();
  ctx.fillStyle = paperFill(ctx, side, side > 0 ? 6 : 14); ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- pop-up mechanics
// k: 0 flat in the book .. 1 standing. face(ctx, x, y, w, h) draws in local coords with origin at bottom-centre.
function pop(ctx, x, base, w, h, k, face, sway = 0) {
  if (k <= 0.01) return;
  const kk = Math.max(0, k);
  // the folded paper footprint on the page
  ctx.save();
  ctx.fillStyle = `rgba(15,21,22,${0.12 * c01(kk)})`;
  ctx.beginPath(); ctx.ellipse(x, base + 6, w * 0.55, 16 + 30 * (1 - c01(kk)), 0, 0, M.TAU); ctx.fill();
  ctx.translate(x, base); ctx.rotate(sway);
  ctx.transform(1, 0, -0.18 * (1 - c01(kk)), kk, 0, 0);   // rises with a slight lean, like paper unfolding
  face(ctx, -w / 2, -h, w, h);
  if (kk < 1) { ctx.fillStyle = `rgba(15,21,22,${0.25 * (1 - kk)})`; ctx.fillRect(-w / 2 - 4, -h - 4, w + 8, h + 8); }
  ctx.restore();
}
// V-fold support tabs behind a pop-up (reads as paper engineering)
function tabs(ctx, x, base, w, k) {
  if (k <= 0.05) return;
  ctx.save(); ctx.fillStyle = `rgba(214,204,186,${c01(k)})`;
  [-1, 1].forEach((s) => { ctx.beginPath(); ctx.moveTo(x + s * w * 0.3, base); ctx.lineTo(x + s * w * 0.42, base - 70 * k); ctx.lineTo(x + s * w * 0.48, base); ctx.closePath(); ctx.fill(); });
  ctx.restore();
}

// ---------------------------------------------------------------- objects
function briefcase(ctx, x, y, w, h) {
  // handle
  ctx.strokeStyle = C.orange; ctx.lineWidth = 18; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x + w * 0.36, y + 12); ctx.lineTo(x + w * 0.36, y - 34); ctx.lineTo(x + w * 0.64, y - 34); ctx.lineTo(x + w * 0.64, y + 12); ctx.stroke();
  shadow(ctx, 30, 16, 0.22);
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#2C393B'); g.addColorStop(1, C.ink);
  ctx.fillStyle = g; rr(ctx, x, y, w, h, 26); ctx.fill(); noShadow(ctx);
  ctx.fillStyle = C.blueD; ctx.fillRect(x, y + h * 0.38, w, 22);
  ctx.fillStyle = C.orange; [0.22, 0.78].forEach((f) => { rr(ctx, x + w * f - 22, y + h * 0.38 - 12, 44, 46, 8); ctx.fill(); });
  ctx.fillStyle = 'rgba(255,255,255,0.10)'; rr(ctx, x + 14, y + 10, w - 28, 18, 9); ctx.fill();
}
function docIcon(ctx, x, y, s, col) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-34, -44); ctx.lineTo(16, -44); ctx.lineTo(34, -26); ctx.lineTo(34, 44); ctx.lineTo(-34, 44); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; [-18, -2, 14].forEach((yy, i) => { rr(ctx, -20, yy, i === 0 ? 26 : 40, 7, 3.5); ctx.fill(); });
  ctx.restore();
}
function keyIcon(ctx, x, y, s, col) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(-0.6);
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(-26, 0, 26, 0, M.TAU); ctx.fill();
  ctx.fillRect(-6, -9, 64, 18); ctx.fillRect(36, 0, 10, 22); ctx.fillRect(50, 0, 10, 16);
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-30, 0, 9, 0, M.TAU); ctx.fill();
  ctx.restore();
}
function card(ctx, x, y, w, h, col, icon, title, subt) {
  shadow(ctx, 28, 14, 0.2); ctx.fillStyle = '#FFFFFF'; rr(ctx, x, y, w, h, 22); ctx.fill(); noShadow(ctx);
  ctx.fillStyle = col; rr(ctx, x, y, w, 120, 22); ctx.fill(); ctx.fillRect(x, y + 90, w, 30);
  icon(ctx, x + w / 2, y + 62, 0.95, '#FFFFFF');
  ctx.textAlign = 'center'; ctx.fillStyle = C.ink; fitFont(ctx, title, 50, 800, w - 30); ctx.fillText(title, x + w / 2, y + 196);
  ctx.fillStyle = C.muted; fitFont(ctx, subt, 32, 600, w - 30); ctx.fillText(subt, x + w / 2, y + 250);
  ctx.fillStyle = 'rgba(15,21,22,0.10)'; rr(ctx, x + 40, y + h - 46, w - 80, 10, 5); ctx.fill();
}
// open-top box: back rim, contents, front
function boxBack(ctx, x, y, w, h) { ctx.fillStyle = '#0A1011'; ctx.beginPath(); ctx.moveTo(x + 18, y - 34); ctx.lineTo(x + w - 18, y - 34); ctx.lineTo(x + w, y); ctx.lineTo(x, y); ctx.closePath(); ctx.fill(); }
function boxFront(ctx, x, y, w, h, col = C.ink, trim = C.blueD) {
  shadow(ctx, 26, 14, 0.2);
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, col === C.ink ? '#2C393B' : col); g.addColorStop(1, col);
  ctx.fillStyle = g; rr(ctx, x, y, w, h, 16); ctx.fill(); noShadow(ctx);
  ctx.fillStyle = trim; ctx.fillRect(x, y + 26, w, 16);
}
function check(ctx, x, y, r, k, col = C.orange) {
  if (k <= 0.01) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); shadow(ctx, 14, 6, 0.2);
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, r, 0, M.TAU); ctx.fill(); noShadow(ctx);
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = r * 0.26; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-r * 0.42, 0); ctx.lineTo(-r * 0.12, r * 0.3); ctx.lineTo(r * 0.45, -r * 0.32); ctx.stroke(); ctx.restore();
}
function pencil(ctx, x, y, rot, k = 1) { // tip at (x, y)
  if (k <= 0.01) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k);
  shadow(ctx, 18, 10, 0.2);
  const g = ctx.createLinearGradient(0, -14, 0, 14); g.addColorStop(0, '#E8896B'); g.addColorStop(1, C.orange);
  ctx.fillStyle = g; ctx.fillRect(56, -15, 250, 30); noShadow(ctx);
  ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.fillRect(56, 4, 250, 11);
  ctx.fillStyle = '#E8C9A0'; ctx.beginPath(); ctx.moveTo(56, -15); ctx.lineTo(56, 15); ctx.lineTo(4, 2); ctx.lineTo(4, -2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = C.ink; ctx.beginPath(); ctx.moveTo(18, -5.5); ctx.lineTo(18, 5.5); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#B9C0C5'; ctx.fillRect(306, -16, 34, 32);
  ctx.fillStyle = C.blue; rr(ctx, 338, -15, 40, 30, 8); ctx.fill();
  ctx.restore();
}
function cursorArrow(ctx, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1.6 * s, 1.6 * s); shadow(ctx, 8, 3, 0.25);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 34); ctx.lineTo(9, 26); ctx.lineTo(15, 40); ctx.lineTo(21, 37); ctx.lineTo(15, 24); ctx.lineTo(27, 24); ctx.closePath();
  ctx.fillStyle = C.ink; ctx.fill(); noShadow(ctx); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore();
}
function clickRing(ctx, x, y, t, tc) { const d = t - tc; if (d < 0 || d > 0.5) return; ctx.strokeStyle = `rgba(217,119,87,${1 - d / 0.5})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y, 14 + d / 0.5 * 50, 0, M.TAU); ctx.stroke(); }

// ---------------------------------------------------------------- scenes
function scene1(ctx, t) {
  const k = sp(t, 1.25, M.SPRING.bouncy) * fold(t, SC[1] - 0.45, SC[1]);
  const kt = sp(t, 1.6, M.SPRING.bouncy) * fold(t, SC[1] - 0.45, SC[1]);
  tabs(ctx, CX, BASE, 360, k);
  // two small tools leaning beside the case
  pop(ctx, 250, BASE, 120, 160, kt, (c, x, y, w, h) => { shadow(c, 18, 8, 0.16); c.fillStyle = '#FFFFFF'; rr(c, x, y, w, h, 16); c.fill(); noShadow(c); docIcon(c, x + w / 2, y + h / 2, 1, C.blueD); }, -0.12 + 0.02 * Math.sin(t * 2));
  pop(ctx, 750, BASE, 120, 160, kt, (c, x, y, w, h) => { shadow(c, 18, 8, 0.16); c.fillStyle = '#FFFFFF'; rr(c, x, y, w, h, 16); c.fill(); noShadow(c); keyIcon(c, x + w / 2 + 8, y + h / 2 + 6, 0.9, C.orange); }, 0.12 - 0.02 * Math.sin(t * 2));
  pop(ctx, CX, BASE - 4, 380, 290, k, (c, x, y, w, h) => briefcase(c, x, y + 40, w, h - 40), 0.012 * Math.sin(t * 1.7));
}
function scene2(ctx, t) {
  const t0 = SC[1];
  const end = fold(t, SC[2] - 0.45, SC[2]);
  const gather = E.inOutCubic(prog(t, 7.1, 8.3));      // cards fly into the box
  const boxK = sp(t, 6.5, M.SPRING.bouncy) * end;
  const lid = E.outBack(prog(t, 8.35, 8.85), 1.6);
  // box (back)
  const bw = 330, bh = 220, bx = CX - bw / 2, by = BASE - bh;
  if (boxK > 0.01) pop(ctx, CX, BASE, bw, bh + 34, boxK, (c, x, y) => boxBack(c, x, y + 34, bw, bh));
  const cards = [[310, C.blueD, docIcon], [690, C.orange, keyIcon]];
  cards.forEach(([x0, col, icon], i) => {
    const k = sp(t, t0 + 0.35 + i * 0.3, M.SPRING.bouncy) * (gather > 0.98 ? 0 : 1) * end;
    if (k <= 0.01) return;
    const cw = 290, ch = 340;
    const gx = lerp(x0, CX + (i ? 40 : -40), gather);
    const gb = lerp(BASE, BASE - 40 + 220 * gather, gather) - 160 * Math.sin(Math.PI * gather);
    const s = lerp(1, 0.55, gather);
    ctx.save();
    if (gather > 0.55) { ctx.beginPath(); ctx.rect(0, 0, W, by + 6); ctx.clip(); }   // disappear into the box opening
    ctx.translate(gx, gb); ctx.scale(s, s); ctx.translate(-gx, -gb);
    pop(ctx, gx, gb, cw, ch, k, (c, x, y, w, h) => card(c, x, y, w, h, col, icon, TX.cards[i][0], TX.cards[i][1]), (i ? 1 : -1) * (0.05 * (1 - gather) + 0.015 * Math.sin(t * 2 + i)));
    ctx.restore();
  });
  if (boxK > 0.01) {
    pop(ctx, CX, BASE, bw, bh, boxK, (c, x, y, w, h) => {
      boxFront(c, x, y, w, h);
      if (lid > 0.01) { // orange lid swings shut
        c.save(); c.translate(x + w / 2, y - 34); c.scale(1, lid);
        c.fillStyle = C.orange; rr(c, -w / 2 - 8, -10, w + 16, 46, 12); c.fill(); c.restore();
      }
    }, 0.01 * Math.sin(t * 1.9));
    check(ctx, CX + bw / 2 - 10, by + 10, 40, sp(t, 8.9, M.SPRING.bouncy) * end);
  }
}
function scene3(ctx, t) {
  const t0 = SC[2] + 0.55;
  const end = fold(t, SC[3] - 0.45, SC[3]);
  const fk = sp(t, t0, M.SPRING.gentle) * end;
  const fw = 680, fh = 500, fx = CX - fw / 2, fy = BASE - fh;
  pop(ctx, CX, BASE, fw, fh, fk, (c, x, y, w, h) => {
    shadow(c, 30, 14, 0.16); c.fillStyle = '#FFFFFF'; rr(c, x, y, w, h, 24); c.fill(); noShadow(c);
    c.fillStyle = C.blueD; rr(c, x, y, w, 22, 11); c.fill();
    c.fillStyle = '#E9E1D3'; c.fillRect(x + 20, y + h * 0.5 - 6, w - 40, 14); c.fillRect(x + 20, y + h - 30, w - 40, 14);
  });
  if (fk < 0.6) return;
  const cols = [[C.blueD, '#FFFFFF'], [C.orange, '#FFFFFF'], [C.ink, '#FFFFFF'], [C.blue, C.ink]];
  const pos = [[CX - 160, fy + fh * 0.5 - 6], [CX + 160, fy + fh * 0.5 - 6], [CX - 160, fy + fh - 30], [CX + 160, fy + fh - 30]];
  pos.forEach(([x, b], i) => {
    const k = sp(t, t0 + 0.5 + i * 0.35, M.SPRING.bouncy) * end;
    pop(ctx, x, b, 270, 180, k, (c, X, Y, w, h) => {
      boxFront(c, X, Y + 30, w, h - 30, cols[i][0], i === 2 ? C.blueD : 'rgba(255,255,255,0.25)');
      c.fillStyle = cols[i][1]; c.textAlign = 'center'; fitFont(c, TX.labels[i], 44, 800, w - 36); c.fillText(TX.labels[i], X + w / 2, Y + 30 + (h - 30) * 0.68);
      c.fillStyle = cols[i][0] === C.ink ? '#2C393B' : 'rgba(15,21,22,0.25)'; c.beginPath(); c.moveTo(X + 16, Y + 30); c.lineTo(X + w - 16, Y + 30); c.lineTo(X + w - 34, Y + 8); c.lineTo(X + 34, Y + 8); c.closePath(); c.fill();
    }, 0.012 * Math.sin(t * 2.1 + i));
  });
}
// scene 4: app window + cursor
const K1 = 17.7, K2 = 19.5, K3 = 21.3;
function scene4(ctx, t) {
  const t0 = SC[3] + 0.55;
  const end = fold(t, SC[4] - 0.45, SC[4]);
  const k = sp(t, t0, M.SPRING.gentle) * end;
  const ww = 680, wh = 470, wx = CX - ww / 2, wy = BASE - wh;
  const SB = 210;
  const items = [0.55, 0.7, 'Plugins', 0.5, 0.62];
  const itemY = (i) => wy + 92 + i * 62;
  const cardsK = sp(t, K1 + 0.05, M.SPRING.snappy);
  const sel = sp(t, K2 + 0.05, M.SPRING.snappy);
  const added = t > K3;
  const cardPos = (i) => [wx + SB + 24 + i * 145, wy + 92];
  pop(ctx, CX, BASE, ww, wh, k, (c, x, y, w, h) => {
    shadow(c, 40, 18, 0.2); c.fillStyle = '#FFFFFF'; rr(c, x, y, w, h, 24); c.fill(); noShadow(c);
    c.fillStyle = '#F2EDE4'; rr(c, x, y, SB, h, 24); c.fill(); c.fillRect(x + SB - 24, y, 24, h);
    c.fillStyle = C.blueD; rr(c, x, y, w, 52, 24); c.fill(); c.fillRect(x, y + 28, w, 24);
    [0, 1, 2].forEach((i) => { c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); c.arc(x + 28 + i * 24, y + 26, 7, 0, M.TAU); c.fill(); });
    items.forEach((it, i) => {
      const iy = y + 92 + i * 62;
      if (it === 'Plugins') {
        const on = c01(cardsK);
        if (on > 0) { c.fillStyle = `rgba(95,203,239,${0.35 * on})`; rr(c, x + 14, iy - 26, SB - 28, 52, 14); c.fill(); }
        c.fillStyle = C.ink; c.font = font(32, 800, 'Display'); c.textAlign = 'left'; c.fillText('Plugins', x + 34, iy + 11);
      } else { c.fillStyle = C.bar; rr(c, x + 34, iy - 7, (SB - 70) * it, 14, 7); c.fill(); }
    });
    // main area: neutral placeholder before the click, plugin cards after
    if (cardsK < 0.2) { c.fillStyle = C.bar; [0.6, 0.8, 0.45].forEach((f, i) => { rr(c, x + SB + 34, y + 96 + i * 40, (w - SB - 70) * f, 16, 8); c.fill(); }); }
    const cc = [C.blueD, C.orange, C.ink];
    [0, 1, 2].forEach((i) => {
      const kk = c01(sp(t, K1 + 0.05 + i * 0.1, M.SPRING.bouncy));
      if (kk <= 0.01) return;
      const px = cardPos(i)[0] - CX, py = cardPos(i)[1] - BASE, cw2 = 130, ch2 = 190;
      c.save(); c.translate(px + cw2 / 2, py + ch2); c.scale(kk, kk); c.translate(-(px + cw2 / 2), -(py + ch2));
      c.fillStyle = '#FFFFFF'; c.strokeStyle = i === 1 && sel > 0.05 ? C.orange : 'rgba(15,21,22,0.12)'; c.lineWidth = i === 1 && sel > 0.05 ? 6 : 2;
      rr(c, px, py, cw2, ch2, 16); c.fill(); c.stroke();
      c.fillStyle = cc[i]; rr(c, px + 18, py + 18, 50, 50, 12); c.fill();
      c.fillStyle = C.bar; rr(c, px + 18, py + 92, 94, 12, 6); c.fill(); rr(c, px + 18, py + 116, 70, 12, 6); c.fill(); rr(c, px + 18, py + 140, 82, 12, 6); c.fill();
      c.restore();
    });
    // detail strip with the Add button
    if (sel > 0.01) {
      const dy = y + 310, dx = x + SB + 30;
      c.save(); c.globalAlpha = c01(sel * 1.5); c.translate(0, (1 - c01(sel)) * 30);
      c.fillStyle = '#F7F3EC'; rr(c, dx, dy, w - SB - 60, 140, 18); c.fill();
      c.fillStyle = C.orange; rr(c, dx + 22, dy + 26, 60, 60, 14); c.fill();
      c.fillStyle = C.bar; rr(c, dx + 102, dy + 34, 180, 14, 7); c.fill(); rr(c, dx + 102, dy + 64, 130, 14, 7); c.fill();
      const bxx = dx + w - SB - 60 - 170, byy = dy + 36;
      const press = t > K3 && t < K3 + 0.15 ? 0.94 : 1;
      c.save(); c.translate(bxx + 70, byy + 34); c.scale(press, press); c.translate(-(bxx + 70), -(byy + 34));
      c.fillStyle = added ? C.blueD : C.orange; rr(c, bxx, byy, 140, 68, 34); c.fill();
      c.fillStyle = '#FFFFFF'; c.font = font(34, 800, 'Display'); c.textAlign = 'center'; c.fillText('Add', bxx + 70, byy + 46);
      c.restore(); c.restore();
    }
  });
  if (k < 0.95) return;
  // cursor path in screen space (window fully up)
  const P = [[880, 1330], [wx + 110, itemY(2)], [cardPos(1)[0] + 65, cardPos(1)[1] + 110], [wx + ww - 30 - 100, wy + 310 + 70]];
  const keys = [[t0 + 0.6, K1], [K1 + 0.4, K2], [K2 + 0.5, K3]];
  let cp = P[0];
  if (t < keys[0][0]) cp = P[0];
  else if (t < keys[0][1]) { const e = E.inOutCubic(prog(t, keys[0][0], keys[0][1] - 0.05)); cp = [lerp(P[0][0], P[1][0], e), lerp(P[0][1], P[1][1], e)]; }
  else if (t < keys[1][0]) cp = P[1];
  else if (t < keys[1][1]) { const e = E.inOutCubic(prog(t, keys[1][0], keys[1][1] - 0.05)); cp = [lerp(P[1][0], P[2][0], e), lerp(P[1][1], P[2][1], e)]; }
  else if (t < keys[2][0]) cp = P[2];
  else if (t < keys[2][1]) { const e = E.inOutCubic(prog(t, keys[2][0], keys[2][1] - 0.05)); cp = [lerp(P[2][0], P[3][0], e), lerp(P[2][1], P[3][1], e)]; }
  else cp = [P[3][0] + 30 * E.outCubic(prog(t, K3 + 0.4, K3 + 1.2)), P[3][1] + 40 * E.outCubic(prog(t, K3 + 0.4, K3 + 1.2))];
  [K1, K2, K3].forEach((kc) => clickRing(ctx, cp[0], cp[1], t, kc));
  let cs = 1; [K1, K2, K3].forEach((kc) => { const d = t - kc; if (d >= 0 && d < 0.18) cs = 1 - 0.18 * Math.sin(d / 0.18 * Math.PI); });
  ctx.globalAlpha = end; cursorArrow(ctx, cp[0], cp[1], cs); ctx.globalAlpha = 1;
  check(ctx, wx + ww - 24, wy + 300, 44, sp(t, K3 + 0.15, M.SPRING.bouncy) * end);
}
// scene 5: a plugin box with a pencil draws a brand new box
function scene5(ctx, t) {
  const t0 = SC[4] + 0.55;
  const end = fold(t, OUT - 0.45, OUT);
  const k = sp(t, t0, M.SPRING.bouncy) * end;
  const bw = 270, bh = 230;
  const A = 300, B = 690;
  pop(ctx, A, BASE, bw, bh + 34, k, (c, x, y) => boxBack(c, x, y + 34, bw, bh));
  // pencil rises out of box A
  const pu = sp(t, t0 + 0.5, M.SPRING.gentle) * end;
  // outline of box B being drawn
  const dr = prog(t, t0 + 1.4, t0 + 3.2);
  const bx = B - bw / 2, by = BASE - bh;
  const path = [[bx, BASE], [bx, by + 16], [bx + bw, by + 16], [bx + bw, BASE], [bx, BASE]];
  const segL = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1]));
  const tot = segL.reduce((a, b) => a + b, 0);
  let left = dr * tot, tip = path[0];
  const fillK = sp(t, t0 + 3.3, M.SPRING.bouncy) * end;
  if (dr > 0 && fillK < 0.99) {
    ctx.save(); ctx.globalAlpha = end; ctx.strokeStyle = C.orange; ctx.lineWidth = 9; ctx.setLineDash([24, 16]); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(...path[0]);
    for (let i = 1; i < path.length && left > 0; i++) { const L = segL[i - 1]; const f = Math.min(1, left / L); tip = [lerp(path[i - 1][0], path[i][0], f), lerp(path[i - 1][1], path[i][1], f)]; ctx.lineTo(...tip); left -= L; }
    ctx.stroke(); ctx.restore();
  }
  if (fillK > 0.01) {
    pop(ctx, B, BASE, bw, bh, fillK, (c, x, y, w, h) => { boxFront(c, x, y, w, h, C.orange, C.blueD); c.fillStyle = '#FFFFFF'; const s = 30; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * 0.45 : s; c.lineTo(x + w / 2 + r * Math.cos(a), y + h * 0.62 + r * Math.sin(a)); } c.closePath(); c.fill(); }, 0.012 * Math.sin(t * 2));
    check(ctx, B + bw / 2 - 6, by + 4, 38, sp(t, t0 + 3.8, M.SPRING.bouncy) * end);
  }
  // pencil: from box A towards the drawing tip
  if (pu > 0.01) {
    const rest = [A + 40, BASE - bh - 60];
    const target = dr > 0 && dr < 1 ? tip : (dr >= 1 ? [bx + bw * 0.5, by - 50] : rest);
    const mv = E.inOutCubic(prog(t, t0 + 1.0, t0 + 1.4));
    const px = dr > 0 ? target[0] : lerp(rest[0], path[0][0], mv), py = dr > 0 ? target[1] : lerp(rest[1], path[0][1], mv);
    const lift = dr > 0 && dr < 1 ? 4 * Math.abs(Math.sin(t * 10)) : 0;
    ctx.globalAlpha = c01(pu); pencil(ctx, px, py - lift, -2.05, 0.8 * c01(pu)); ctx.globalAlpha = 1;
  }
  pop(ctx, A, BASE, bw, bh, k, (c, x, y, w, h) => boxFront(c, x, y, w, h), 0.01 * Math.sin(t * 1.8));
}

// ---------------------------------------------------------------- film
let GRAIN = null;
function grain(ctx) {
  if (!GRAIN) { GRAIN = []; for (let i = 0; i < 700; i++) GRAIN.push([M.hash01(i, 3) * W, M.hash01(i, 7) * H, 1 + M.hash01(i, 11) * 2.2, M.hash01(i, 13)]); }
  for (const [x, y, r, a] of GRAIN) { ctx.fillStyle = a > 0.5 ? `rgba(15,21,22,${0.025 + 0.02 * a})` : `rgba(255,255,255,${0.35 * a})`; ctx.fillRect(x, y, r, r); }
}

M.film({
  fonts: [font(100, 800, 'Display'), font(40, 500, 'UI'), font(40, 700, 'Display'), font(40, 600, 'Display')],
  images: { logo: 'assets/logo.png' },
  samples: 1,
  hits: [[K1, 'click', 'click'], [K2, 'click', 'click'], [K3, 'click', 'click']],
  draw(ctx, u, t, IMG) {
    fill(ctx, C.ivory);
    const bl = (x, y, r, col, a) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(247,242,232,0)'); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; };
    if (t >= OUT) { outro(ctx, t, IMG); grain(ctx); return; }
    bl(W * (0.2 + 0.05 * Math.sin(t * 0.3)), H * 0.55, 760, '#CFEFFA', 0.55);
    bl(W * (0.85 - 0.05 * Math.cos(t * 0.25)), H * 0.3, 620, '#F8DCCD', 0.45);
    grain(ctx);
    const bookOut = 1 - E.inCubic(prog(t, OUT - 0.4, OUT));
    ctx.save(); ctx.globalAlpha = 1; ctx.translate(0, (1 - bookOut) * 60);
    book(ctx, t);
    ctx.save(); ctx.translate(CX, BASE); ctx.scale(1.18, 1.18); ctx.translate(-CX, -BASE);
    if (t < SC[1] + 0.05) scene1(ctx, t);
    else if (t < SC[2] + 0.05) scene2(ctx, t);
    else if (t < SC[3] + 0.05) scene3(ctx, t);
    else if (t < SC[4] + 0.05) scene4(ctx, t);
    else scene5(ctx, t);
    ctx.restore();
    pageTurn(ctx, t, SC[2] - 0.05); pageTurn(ctx, t, SC[3] - 0.05); pageTurn(ctx, t, SC[4] - 0.05);
    ctx.restore();
    const Y0 = SAFE.y + 26;
    if (t < SC[1]) drawLines(ctx, TX.hook, t, 0.05, SC[1], 104, Y0);
    else if (t < SC[2]) drawLines(ctx, TX.s2, t, SC[1], SC[2], 92, Y0);
    else if (t < SC[3]) drawLines(ctx, TX.s3, t, SC[2], SC[3], 92, Y0);
    else if (t < SC[4]) drawLines(ctx, TX.s4, t, SC[3], SC[4], 88, Y0);
    else { drawLines(ctx, TX.s5, t, SC[4], OUT, 92, Y0); src(ctx, t, SC[4] + 1.0, OUT); }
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
  if (T > 1.5) {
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
