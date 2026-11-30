// NeuroPuls: Skill nədir. Realistic 3D (glossy plastic, paper, metal) (three.js) + 2D type layer. Pure function of time.
import * as M from './lib/motion.js';
import * as G from './lib/gl.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import TX from './lang.js';
const { THREE } = G;
const { W, H, E, prog, lerp, font, fill } = M;
const C = { ink: '#0F1516', blue: '#5FCBEF', blue2: '#BDE8F7', blueD: '#1A88B8', orange: '#D97757', ivory: '#F7F2E8', muted: '#59636A', cream: '#FFFDF8', sand: '#E9E1D3' };
const SC = [0, 4, 10, 16.5, 19.8, 23.8, 29.5, 35];
const SAFE = { x: 60, y: 220, w: 840 };
const CX = 500;
const c01 = (x) => Math.min(1, Math.max(0, x));
const sm = (x) => x * x * (3 - 2 * x);
const P = (t, a, b) => sm(prog(t, a, b));
const sp = (t, t0, cfg = M.SPRING.bouncy) => (t <= t0 ? 0 : M.spring(t - t0, cfg));
const out = (t, a, b) => 1 - E.inBack(prog(t, a, b), 1.4);   // 1 -> 0 with a small wind-up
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

// ---------------------------------------------------------------- clay set
// realistic materials: glossy lacquered plastic, matte paper, wood, metal (physically based, env reflections)
const clay = (hex, rough = 0.3, o = {}) => new THREE.MeshPhysicalMaterial({ color: new THREE.Color(hex), roughness: rough, metalness: 0, clearcoat: rough < 0.5 ? 0.35 : 0, clearcoatRoughness: 0.25, envMapIntensity: 0.45, ...o });
const rbox = (w, h, d, r, seg = 4) => new RoundedBoxGeometry(w, h, d, seg, r);
function mesh(geo, mat, parent) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m; }
function inkLine(len, parent, mat) { // capsule along +x starting at origin, so scale.x grows it like a pen stroke
  const g = new THREE.BoxGeometry(len, 0.05, 0.004); g.translate(len / 2, 0, 0);   // printed line on paper
  const m = new THREE.Mesh(g, mat); parent.add(m); return m;
}
function sheet(mats, parent, withMark) { // vertical sheet in its local xy plane, front face +z
  const g = new THREE.Group(); parent.add(g);
  mesh(new THREE.BoxGeometry(1.8, 1.3, 0.012), mats.paper, g);
  const lines = [];
  [[-0.7, 0.42, 1.3], [-0.7, 0.16, 1.1], [-0.7, -0.1, 1.25], [-0.7, -0.36, 0.8]].forEach(([x, y, l], i) => {
    const m = inkLine(l, g, i === 0 ? mats.blueInk : mats.ink); m.position.set(x, y, 0.009); lines.push(m);
  });
  if (withMark) { const b = mesh(new THREE.BoxGeometry(0.18, 0.5, 0.006), mats.orangeM, g); b.position.set(0.62, 0.72, 0.012); }
  return { g, lines };
}

function claySet() {
  const scene = new THREE.Scene(), cam = G.camera(40, 0.1, 60);
  scene.environment = G.ENV; scene.environmentIntensity = 0.35;   // RoomEnvironment is very bright: keep reflections, lose the wash-out
  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfc6b8, 0.25));
  scene.fog = new THREE.Fog(new THREE.Color(C.ivory), 10, 22);
  const key = new THREE.DirectionalLight(0xfff4ea, 2.2); key.position.set(-3.5, 8, 5); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 2.5; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.01;
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 }); scene.add(key);
  const rim = new THREE.DirectionalLight(0xdff4ff, 0.8); rim.position.set(4, 3, -5); scene.add(rim);
  // a real tabletop (warm neutral) that fades into the ivory background through fog: gives the depth cue
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: new THREE.Color('#EADFCF'), roughness: 0.7, metalness: 0, envMapIntensity: 0.12 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  const mats = { blueDeep: clay(C.blueD, 0.22), blue: clay(C.blue, 0.25), cream: clay(C.cream, 0.3), sand: clay('#D9C7A8', 0.55, { clearcoat: 0.4 }), ink: clay(C.ink, 0.9, { clearcoat: 0, envMapIntensity: 0.12 }), blueInk: clay(C.blueD, 0.9, { clearcoat: 0, envMapIntensity: 0.12 }), orange: clay(C.orange, 0.22), orangeM: clay(C.orange, 0.7, { clearcoat: 0 }), white: clay('#FFFFFF', 0.25), paper: clay('#FFFEFA', 0.92, { clearcoat: 0, sheen: 0.3 }), wood: clay('#E3C29A', 0.75, { clearcoat: 0 }), metal: clay('#C9CDD1', 0.28, { metalness: 1, clearcoat: 0 }), graphite: clay('#2B2F31', 0.35, { metalness: 0.6, clearcoat: 0 }) };

  // main group: folder + sheets + cards + switch + writing sheet
  const main = new THREE.Group(); scene.add(main);
  const folder = new THREE.Group(); main.add(folder);
  mesh(rbox(2.3, 0.08, 1.7, 0.02, 3), mats.blueDeep, folder).position.set(0, 0.04, 0);
  mesh(rbox(0.8, 0.08, 0.34, 0.02, 3), mats.blueDeep, folder).position.set(-0.62, 0.04, -0.9);
  const hinge = new THREE.Group(); hinge.position.set(0, 0.11, -0.85); folder.add(hinge);
  const cover = mesh(rbox(2.3, 0.06, 1.7, 0.02, 3), mats.blue, hinge); cover.position.set(0, 0, 0.85);
  const coverMark = mesh(new THREE.BoxGeometry(0.9, 0.006, 0.2), mats.paper, hinge); coverMark.position.set(0, 0.024, 1.25);

  const sheets = [0, 1, 2].map((i) => sheet(mats, folder, i === 2));
  const cards = [C.blue, C.cream, C.orange, C.ink].map((c, i) => {
    const m = mesh(rbox(1.08, 0.78, 0.14, 0.035, 3), [clay(C.blueD, 0.4), clay(C.blue, 0.4), clay(C.orange, 0.45), clay(C.ink, 0.35)][i], main);
    return m;
  });
  // toggle switch
  const sw = new THREE.Group(); main.add(sw);
  const swBaseMat = clay(C.ink, 0.2);
  mesh(rbox(1.7, 0.8, 0.22, 0.39, 6), swBaseMat, sw);
  mesh(rbox(1.84, 0.94, 0.12, 0.46, 6), mats.metal, sw).position.z = -0.08;
  const knob = mesh(new THREE.SphereGeometry(0.31, 48, 32), mats.white, sw); knob.position.z = 0.16;
  const wsh = sheet(mats, main, false);
  // pencil (child of writing sheet so the tip follows strokes in sheet space)
  const pencil = new THREE.Group(); wsh.g.add(pencil);
  const pb = new THREE.Group(); pencil.add(pb); pb.rotation.set(0.75, 0, -0.55);
  mesh(new THREE.CylinderGeometry(0.085, 0.085, 1.0, 6), mats.orange, pb).position.y = 0.68;
  const tipG = new THREE.ConeGeometry(0.085, 0.2, 6); tipG.rotateX(Math.PI);
  mesh(tipG, mats.wood, pb).position.y = 0.08;
  const leadG = new THREE.ConeGeometry(0.03, 0.07, 12); leadG.rotateX(Math.PI);
  mesh(leadG, mats.graphite, pb).position.y = 0.0;
  mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 24), mats.metal, pb).position.y = 1.25;
  mesh(new THREE.CylinderGeometry(0.086, 0.086, 0.13, 24), clay(C.blue, 0.8, { clearcoat: 0 }), pb).position.y = 1.385;

  // shelf group (scene 5)
  const shelf = new THREE.Group(); scene.add(shelf);
  mesh(rbox(2.6, 0.12, 1.1, 0.02, 3), mats.sand, shelf).position.set(0, 0.06, 0);
  const binders = [-0.92, -0.46, 0, 0.46, 0.92].map((x, i) => {
    const g = new THREE.Group(); shelf.add(g);
    const mat = i === 2 ? clay(C.orange, 0.22) : i % 2 ? clay(C.ink, 0.25) : clay(C.blueD, 0.25);
    mesh(rbox(0.4, 1.5, 0.95, 0.03, 3), mat, g).position.y = 0.75;
    const ring = mesh(new THREE.TorusGeometry(0.07, 0.014, 10, 24), mats.metal, g); ring.position.set(0, 0.5, 0.48);
    mesh(new THREE.BoxGeometry(0.22, 0.36, 0.01), mats.paper, g).position.set(0, 1.1, 0.478);
    return { g, x, mat };
  });
  const task = mesh(rbox(0.62, 0.42, 0.04, 0.02, 3), mats.orange, scene);
  const taskLine = mesh(new THREE.BoxGeometry(0.36, 0.05, 0.006), mats.paper, task); taskLine.position.z = 0.022;

  const setS = (o, s) => o.scale.setScalar(Math.max(1e-4, s));
  return {
    scene, camera: cam, cards,
    update(t) {
      // camera: slow push + sway (pure in t)
      const push = lerp(8.0, 7.5, P(t, 0, 29.5)), sway = 0.9 * Math.sin(t * 0.32);   // wider orbit: parallax shows depth
      G.lookFrom(cam, [0.12 + sway, 2.7 + 0.2 * Math.sin(t * 0.21), push], [0.12, 0.95, 0]);

      // ---- main group in/out
      const mainK = t < SC[5] ? sp(t, 0.05, M.SPRING.gentle) * out(t, SC[5] - 0.35, SC[5]) : 0;
      setS(main, mainK); main.visible = mainK > 1e-3;
      main.rotation.y = 0.16 * Math.sin(t * 0.45);
      main.position.y = 0.03 * Math.sin(t * 1.6);
      // folder cover: opens 4.3, half-closes for cards? stays; closes 16.3; opens 22.3; closes 23.4
      const peek = 0.14 * (sp(t, 1.5, M.SPRING.wobbly) - sp(t, 3.0, M.SPRING.gentle));
      const open = peek + Math.max(0, sp(t, 4.3, M.SPRING.wobbly) - sp(t, 16.3, M.SPRING.snappy) + sp(t, 22.2, M.SPRING.snappy) - sp(t, 23.15, M.SPRING.snappy));
      hinge.rotation.x = -1.95 * open;
      // hook idle: folder breathes (squash)
      const br = t < 4.3 ? 1 + 0.025 * Math.sin(t * 5) : 1;
      folder.scale.set(1 / Math.sqrt(br), br, 1 / Math.sqrt(br));

      // ---- s2 sheets: rise out of folder and fan toward camera, sink back at 9.6
      sheets.forEach((s, i) => {
        const up = Math.max(0, sp(t, 4.9 + i * 0.18, M.SPRING.bouncy) - sp(t, 9.55 + (2 - i) * 0.06, M.SPRING.snappy));
        const tgt = [[-0.55, 1.45, 0.25, 0.12], [0.0, 1.58, 0.45, 0.0], [0.55, 1.45, 0.65, -0.12]][i];
        s.g.position.set(lerp(0, tgt[0], up), lerp(0.22 + i * 0.05, tgt[1], up), lerp(0, tgt[2], up));
        s.g.rotation.set(lerp(-Math.PI / 2, -0.32, up), 0, lerp(0, tgt[3], up) + 0.03 * Math.sin(t * 2 + i) * up);
        s.g.visible = up > 0.01;
        setS(s.g, lerp(0.95, 0.85, up));
        s.lines.forEach((l) => { l.scale.x = 1; });
      });

      // ---- s3 cards: pop out of the folder into a 2x2 grid
      const GRID = [[-0.6, 1.72], [0.6, 1.72], [-0.6, 0.86], [0.6, 0.86]];
      cards.forEach((m, i) => {
        const k = Math.max(0, sp(t, 10.15 + i * 0.16, M.SPRING.bouncy) - sp(t, 16.0 + i * 0.05, M.SPRING.snappy));
        const [gx, gy] = GRID[i];
        m.position.set(lerp(0, gx, k), lerp(0.25, gy, k) + 0.04 * Math.sin(t * 2.2 + i) * k, lerp(0, 0.95, k));
        m.rotation.set(-0.32, 0.1 * Math.sin(t * 0.9 + i) * k, (1 - k) * (i % 2 ? -0.6 : 0.6));
        setS(m, c01(k * 1.1)); m.visible = k > 0.01;
      });

      // ---- s4a switch: pops in, flips on at 17.8
      const sk = win(t, 16.65, 19.75, 0, 0.35);
      sw.position.set(0, 1.35, 0.9); sw.rotation.set(-0.32, 0, 0);
      setS(sw, sk); sw.visible = sk > 0.01;
      const on = sp(t, 17.8, M.SPRING.snappy);
      knob.position.x = lerp(-0.42, 0.42, on);
      swBaseMat.color.set(C.ink).lerp(new THREE.Color(C.blueD), c01(on));
      const sq = 1 + 0.12 * M.wobble(t - 17.8, 3, 7) * (t > 17.8 ? 1 : 0);
      knob.scale.set(sq, 1 / sq, 1);

      // ---- s4b writing sheet: pencil writes 4 lines, sheet drops into folder
      const wk = Math.max(0, sp(t, 19.95, M.SPRING.bouncy));
      const dive = E.inOutCubic(prog(t, 22.6, 23.2));
      wsh.g.visible = wk > 0.01 && t < 23.25;
      wsh.g.position.set(0, lerp(1.4, 0.3, dive), lerp(0.85, 0.0, dive));
      wsh.g.rotation.set(lerp(-0.32, -Math.PI / 2, dive), 0, 0);
      setS(wsh.g, wk * lerp(1, 0.9, dive));
      const LW = [[20.35, 20.95], [21.0, 21.5], [21.55, 22.1], [22.15, 22.45]];
      let tip = [-0.7, 0.42], lift = 0.25;
      wsh.lines.forEach((l, i) => {
        const p = E.inOutSine(prog(t, LW[i][0], LW[i][1]));
        l.scale.x = Math.max(1e-3, p); l.visible = p > 0.001;
        const len = [1.3, 1.1, 1.25, 0.8][i] + 0.07;
        if (t >= LW[i][0] - 0.05) { tip = [l.position.x + len * p, l.position.y]; lift = (p > 0 && p < 1) ? 0 : 0.18; }
      });
      if (t < LW[0][0]) { tip = [-0.4, 0.2]; lift = 0.35; }
      if (t > LW[3][1]) lift = lerp(0.18, 1.2, P(t, LW[3][1], LW[3][1] + 0.3));
      pencil.position.set(tip[0], tip[1], 0.07 + lift);
      pencil.visible = t < 22.75;

      // ---- shelf (s5): binders pop in, task card flies into the middle one, it lights up and pulls out
      const shK = t >= SC[5] - 0.1 ? 1 : 0;
      shelf.visible = shK > 0 && t < SC[6];
      shelf.position.set(0, 0.25, 0.2);
      shelf.rotation.y = -0.25 + 0.12 * Math.sin(t * 0.5);
      binders.forEach((b, i) => {
        const k = sp(t, SC[5] + 0.05 + Math.abs(i - 2) * 0.12, M.SPRING.bouncy);
        const pull = i === 2 ? sp(t, 25.75, M.SPRING.bouncy) : 0;
        b.g.position.set(b.x, pull * 0.3, pull * 0.75);
        b.g.scale.set(Math.max(1e-4, k), Math.max(1e-4, k * (1 + 0.06 * M.wobble(t - 25.75, 3, 6) * (i === 2 && t > 25.75 ? 1 : 0))), Math.max(1e-4, k));
        if (i === 2) { b.mat.emissive = b.mat.emissive || new THREE.Color(); b.mat.emissive.set(C.orange); b.mat.emissiveIntensity = 0.35 * c01(pull); }
      });
      const fly = prog(t, 24.9, 25.75);
      task.visible = shelf.visible && t > 24.9 && t < 25.8;
      const e = E.inOutCubic(fly);
      task.position.set(lerp(2.6, 0, e), 0.25 + lerp(2.6, 1.3, e) + Math.sin(e * Math.PI) * 0.5, 0.2 + lerp(1.2, 0.6, e));
      task.rotation.set(-0.3, 0, lerp(-0.5, 0, e) + 0.2 * Math.sin(e * 6));
      setS(task, lerp(1, 0.5, P(t, 25.55, 25.8)));
    },
  };
}

// ---------------------------------------------------------------- film
let SET = null;
const LABELS = ['Excel', 'Word', 'PowerPoint', 'PDF'];
const LCOL = ['#FFFFFF', C.ink, '#FFFFFF', '#FFFFFF'];
const v3 = new THREE.Vector3();

M.film({
  fonts: [font(100, 800, 'Display'), font(40, 500, 'UI'), font(40, 700, 'Display'), font(40, 600, 'Display')],
  images: { logo: 'assets/logo.png' },
  samples: 1,
  hits: [[17.8, 'click', 'click']],
  async init() {
    await G.initGL({ exposure: 0.85 });
    G.R.toneMapping = THREE.NeutralToneMapping;
    SET = claySet();
  },
  draw(ctx, u, t, IMG) {
    fill(ctx, C.ivory);
    const bl = (x, y, r, col, a) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(247,242,232,0)'); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; };
    if (t >= SC[6]) { outro(ctx, t, IMG); return; }
    bl(W * (0.2 + 0.05 * Math.sin(t * 0.3)), H * 0.62, 760, '#CFEFFA', 0.55);
    bl(W * (0.85 - 0.05 * Math.cos(t * 0.25)), H * 0.3, 620, '#F8DCCD', 0.45);
    G.renderSet(ctx, SET, t, u);

    // card labels, projected from the clay cards
    if (t > 10.1 && t < 16.6) {
      SET.cards.forEach((m, i) => {
        if (!m.visible || m.scale.x < 0.3) return;
        m.getWorldPosition(v3); v3.project(SET.camera);
        const x = (v3.x + 1) / 2 * W, y = (1 - v3.y) / 2 * H;
        ctx.save(); ctx.translate(x, y); ctx.rotate(-m.rotation.z * 0.8); ctx.globalAlpha = c01((m.scale.x - 0.3) / 0.6);
        const s = i === 2 ? 44 : 50;
        ctx.font = font(s, 800, 'Display'); ctx.fillStyle = LCOL[i]; ctx.textAlign = 'center'; ctx.fillText(LABELS[i], 0, s * 0.36);
        ctx.restore();
      });
    }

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
