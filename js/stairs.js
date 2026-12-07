// 엠플로닉 히어로 — "다음 단계로": the orange dot of the M. logo hops up a giant pastel staircase as the page scrolls.
//   0 start  →  1 BUILD  →  2 CARE  →  3 GROW  →  4 top: the dot leaps once more and becomes ▲ (growth).
// Look: the pastel-signs studio (painted panels with real thickness, soft rounded edges, steel posts, one low sun with
// long crisp shadows, a seamless floor fading into the background). 엠플로닉 brand colours are the accent only
// (≈15%): the orange dot / ▲ / one bar, ink type, the black billboard at the top.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const SITE = window.SITE || { progress: 0 };
const WORK = '"Work Sans", Pretendard, "Helvetica Neue", Arial, sans-serif';
const KR = 'Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const COL = {
  // pastel-signs palette (the scene)
  floor: '#d9d9d7', white: '#fbfaf6', steel: '#c3c6cb', cream: '#f4eee2',
  blue: '#2f5cc9', yellow: '#f0b43c', lemon: '#f3d84a', green: '#2f8a45', peri: '#5b63c9', lilac: '#d6cdee',
  purple: '#7b4fd0', coral: '#ef6a4b', teal: '#2aa198', softBlue: '#a8c8f2', peach: '#f7c9bb', black: '#1f2023',
  // 엠플로닉 brand (accent)
  ink: '#111111', orange: '#F54A02',
};

// wait for the web fonts: the sign words are drawn into canvases once
await Promise.race([
  Promise.all(['600 100px "Work Sans"', '700 100px "Work Sans"', '600 100px Pretendard', '700 100px Pretendard'].map((f) => document.fonts.load(f))),
  new Promise((r) => setTimeout(r, 3000)),
]);
// the 엠플로닉 wave M (img/m-wave.png = 둥근 물결선 M과 점 로고 without its dot: the orange ball is the dot)
const M_WAVE = await new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = './img/m-wave.png'; });
// logo geometry in the source image (px): logo incl. dot spans x 299..1225, y 247..791; dot centre (1129, 695), r 96
const LOGO = { cx: 762, cy: 519, w: 926, dot: [1129, 695], dotR: 96 };

// ---- renderer, camera, light ------------------------------------------------------------------------------------------
const SMALL = Math.min(innerWidth, innerHeight) < 700;
// phone held upright (decided at load): the top billboard turns tall (copy over the video) and the robot stands in front of it
const PORTRAIT = innerWidth <= 768 && innerHeight > innerWidth;
// the frame was opened at one shape and resized to the other (a narrow preview widened to PC, a phone turned): rebuild by reloading.
// The parent page keeps sending the scroll progress, so the scene comes back where it was.
{ let t = 0; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => {
    if ((innerWidth <= 768 && innerHeight > innerWidth) !== PORTRAIT && innerWidth > 0 && innerHeight > 0) location.reload();
  }, 250); }); }
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(COL.floor);
scene.fog = new THREE.Fog(COL.floor, 46, 120);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.32;

const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.5, 400);
const sun = new THREE.DirectionalLight('#fffaf4', 4.0);
sun.castShadow = true;
sun.shadow.mapSize.set(SMALL ? 2048 : 4096, SMALL ? 2048 : 4096);
Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 140 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025; sun.shadow.radius = 2;
const SUN_DIR = new THREE.Vector3(-0.75, 0.62, 0.42).normalize();   // low from the left: long crisp shadows to the right
scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight('#ffffff', '#cfcfcd', 0.3));

const view = { wide: true, copy: !document.documentElement.classList.contains('nocopy') };
function layout() {
  const w = innerWidth, h = innerHeight, aspect = w / h;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(w, h, false);
  Object.assign(renderer.domElement.style, { width: w + 'px', height: h + 'px' });
  view.wide = w > 768 && aspect >= 1;
  view.aspect = aspect;
  camera.aspect = aspect;
  camera.fov = aspect < 1 ? 50 : 32;
  camera.updateProjectionMatrix();
}
addEventListener('resize', layout); layout();

const floor = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ color: COL.floor, roughness: 0.96 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

// ---- materials and geometry helpers (from pastel-signs) -----------------------------------------------------------------
const paint = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0, ...o });
const steel = new THREE.MeshStandardMaterial({ color: COL.steel, roughness: 0.3, metalness: 0.85 });
const shadowed = (m) => { m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return m; };

const rrect = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
const disc = (r) => { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, Math.PI * 2, false); return s; };
const poly = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
const blade = (w, h, tip = 0.55) => { const r = Math.min(0.18, h * 0.2), x0 = -w / 2, x1 = w / 2, y0 = -h / 2, y1 = h / 2, s = new THREE.Shape();
  s.moveTo(x0 + r, y0); s.lineTo(x1 - tip * h, y0); s.lineTo(x1, 0); s.lineTo(x1 - tip * h, y1); s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
  return s; };
const bubble = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w * 0.2, y); s.lineTo(x + w * 0.14, y - h * 0.42); s.lineTo(x + w * 0.44, y);   // a proper tail: down to a point at the lower left
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
/** a gear: n trapezoid teeth around radius R, a round hole in the middle */
const gearShape = (R, n, th, hole) => { const s = new THREE.Shape(), steps = n * 4;
  for (let k = 0; k <= steps; k++) { const a = (k / steps) * Math.PI * 2, r = (k % 4 === 1 || k % 4 === 2) ? R + th : R, x = Math.cos(a) * r, y = Math.sin(a) * r; k ? s.lineTo(x, y) : s.moveTo(x, y); }
  const h = new THREE.Path(); h.absarc(0, 0, hole, 0, Math.PI * 2, true); s.holes.push(h); return s; };
/** a map pin: a circle on a point, with a hole */
const pinShape = () => { const s = new THREE.Shape(), cy = 0.2, r = 0.6;
  s.moveTo(0, -1); s.lineTo(r * Math.cos(-Math.PI / 6), cy + r * Math.sin(-Math.PI / 6)); s.absarc(0, cy, r, -Math.PI / 6, Math.PI * 7 / 6, false); s.closePath();
  const h = new THREE.Path(); h.absarc(0, cy, 0.24, 0, Math.PI * 2, true); s.holes.push(h); return s; };
/** a shield */
const shieldShape = () => { const s = new THREE.Shape();
  s.moveTo(-1, 1); s.lineTo(1, 1); s.lineTo(1, 0.1); s.quadraticCurveTo(1, -0.85, 0, -1.35); s.quadraticCurveTo(-1, -0.85, -1, 0.1); s.closePath(); return s; };

const BEVEL = 0.035;
function slab(shape, depth, color, { side = null, mat = null } = {}) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: BEVEL, bevelSize: BEVEL, bevelSegments: 3, curveSegments: 48 });
  g.translate(0, 0, -depth / 2);
  const face = mat || paint(color);
  return new THREE.Mesh(g, [face, side ? paint(side) : face]);
}
function decal(shape, draw, { ppu = 180, z = 0 } = {}) {
  const g = new THREE.ShapeGeometry(shape, 64); g.computeBoundingBox();
  const bb = g.boundingBox, w = bb.max.x - bb.min.x, h = bb.max.y - bb.min.y;
  const k = Math.min(ppu, 2048 / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.ceil(w * k); c.height = Math.ceil(h * k);
  const ctx = c.getContext('2d'); ctx.translate(-bb.min.x * k, bb.max.y * k); ctx.scale(k, -k);
  draw(ctx);
  const uv = g.attributes.uv, p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) - bb.min.x) / w, (p.getY(i) - bb.min.y) / h);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.position.z = z; m.receiveShadow = true; return m;
}
/** text in a decal's y-up units (size ≈ cap height + descender) */
function text(ctx, str, x, y, size, color, { weight = 600, align = 'center', font = WORK, maxW = null, track = 0 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(size / 100, -size / 100);
  ctx.font = `${weight} 100px ${font}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (track) ctx.letterSpacing = track + 'px';   // only ever negative (브랜드: 자간 넓히기 금지)
  if (maxW) ctx.fillText(str, 0, 4, maxW * 100 / size); else ctx.fillText(str, 0, 4); ctx.restore();
}
const dot = (ctx, x, y, r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
function sign(shape, depth, color, draw, { side = null, ppu } = {}) {
  const g = new THREE.Group(); g.add(slab(shape, depth, color, { side }));
  if (draw) g.add(decal(shape, draw, { ppu, z: depth / 2 + BEVEL + 0.002 }));
  return g;
}
const tube = (h, r = 0.075, mat = steel) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 32), mat); m.position.y = h / 2; return m; };
const box = (w, h, d, color, r = 0.08) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), typeof color === 'string' ? paint(color) : color);
const baseDisc = (r = 0.62, color = COL.steel) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.08, 0.18, 48), color === COL.steel ? steel : paint(color)); m.position.y = 0.09; return m; };

// ---- the staircase ---------------------------------------------------------------------------------------------------
const RISE = 2.6, RUN = 12, STEP_W = 260, STEP_D = 14;   // wide enough to fill the screen left to right
// each step's props sit left or right of the last one (zig-zag): the dot hops diagonally and the camera swings with it
const OX = [0, 5, -9, 5, -2];
const STEPS = [
  // neutral studio steps: grey at the bottom, lighter with every step up, white at the top (growth = toward the light)
  { color: '#e2e2e0' },     // 0 start
  { color: '#e9e9e7' },     // 1 BUILD
  { color: '#efefed' },     // 2 CARE
  { color: '#f5f5f3' },     // 3 GROW
  { color: '#fcfcfb' },     // 4 top
].map((s, i) => ({ ...s, top: 1 + i * RISE, z: -i * RUN, ox: OX[i] }));
for (const s of STEPS) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(STEP_W, s.top, STEP_D, 5, 0.28), new THREE.MeshStandardMaterial({ color: s.color, roughness: 0.88 }));
  m.position.set(0, s.top / 2, s.z); m.castShadow = true; m.receiveShadow = true; scene.add(m);
}

// standing things rise out of the step when its slide is reached; small parts pop in after them
const RISERS = STEPS.map(() => []);
function place(i, obj, { x = 0, z = 0, yaw = 0, height = 5, delay = 0 } = {}) {
  const root = new THREE.Group(), s = STEPS[i];
  root.position.set(s.ox + x, s.top, s.z + z); root.rotation.y = yaw; root.add(shadowed(obj)); scene.add(root);
  const r = { root, obj, height, delay, y: -(height + 0.6), v: 0, live: false, wait: 0, phase: Math.random() * 6, onUpdate: null };
  obj.position.y = r.y; obj.visible = false; RISERS[i].push(r); return r;
}
const POPS = [];
function pop(i, mesh, delay, axis = 'all', grow = false) {   // grow: a slower, clearly visible rise (chart bars)
  const p = { mesh, i, delay, axis, grow, s: 0, v: 0, live: false, wait: 0 };
  applyPop(p); POPS.push(p); return p;
}
function applyPop(p) {
  const s = Math.max(0.001, p.s);
  if (p.type) p.mesh.visible = p.s > 0.002;   // a typed line not started yet is not drawn at all (no sliver)
  if (p.axis === 'y') p.mesh.scale.set(1, s, 1); else if (p.axis === 'x') p.mesh.scale.set(s, 1, 1); else p.mesh.scale.setScalar(s);
}

/** 01: an arrow blade on a hexagonal base (pointing on, to the next step) */
function arrowSign(num, word, color, ink) {
  const g = new THREE.Group();
  const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.82, 0.32, 6), paint(COL.ink)); hex.position.y = 0.16; g.add(hex);
  const post = tube(4.9, 0.11); g.add(post);
  const p = sign(blade(5.6, 2.2, 0.5), 0.3, color, (c) => {
    text(c, num, -2.35, 0.62, 0.4, ink, { align: 'left' });
    text(c, word, -2.4, -0.26, 1.15, ink, { align: 'left', maxW: 3.9, track: -2 });
  });
  p.position.set(0.9, 4.1, 0.24); g.add(p);
  return g;
}
/** 02: a round road sign on a tall post */
function roundSign(num, word, color, ink) {
  const g = new THREE.Group();
  g.add(baseDisc(0.62));
  const post = tube(5.6, 0.1); post.position.z = -0.25; g.add(post);
  const p = sign(disc(1.85), 0.26, color, (c) => {
    c.strokeStyle = ink; c.lineWidth = 0.09; c.beginPath(); c.arc(0, 0, 1.6, 0, Math.PI * 2); c.stroke();
    text(c, num, 0, 0.7, 0.42, ink);
    text(c, word, 0, -0.18, 1.0, ink, { maxW: 2.8, track: -2 });
  });
  p.position.y = 4.4; g.add(p);
  return g;
}
/** 03: an A-frame sandwich board standing on the step */
function aFrameSign(num, word, color, ink) {
  const g = new THREE.Group(), L = 4.2, a = 0.21;
  const front = sign(rrect(3.1, L, 0.3), 0.22, color, (c) => {
    text(c, num, 0, 1.3, 0.46, ink);
    text(c, word, 0, 0.3, 1.02, ink, { maxW: 2.6, track: -2 });
    c.fillStyle = COL.ink; c.beginPath(); c.moveTo(-0.5, -1.25); c.lineTo(0.5, -1.25); c.lineTo(0, -0.45); c.closePath(); c.fill();
  }, { side: '#d39a2a' });
  front.position.set(0, (L / 2) * Math.cos(a), (L / 2) * Math.sin(a)); front.rotation.x = -a; g.add(front);
  const back = slab(rrect(3.1, L, 0.3), 0.22, color, { side: '#d39a2a' });
  back.position.set(0, (L / 2) * Math.cos(a), -(L / 2) * Math.sin(a)); back.rotation.x = a; g.add(back);
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.6, 16), steel); hinge.rotation.z = Math.PI / 2; hinge.position.y = L * Math.cos(a) + 0.02; g.add(hinge);
  for (const sx of [-1.1, 1.1]) { const bar = box(0.08, 0.08, 2 * (L * 0.3) * Math.sin(a) + 0.1, steel, 0.03); bar.position.set(sx, L * 0.7 * Math.cos(a), 0); g.add(bar); }
  return g;
}

const dotMark = new THREE.Object3D();
let introSign = null;
const enlarge = (o, k = 1.4) => { o.scale.setScalar(k); return o; };   // the three step signs, larger than the props
// ---- 0. start: the M. disc and a NEXT STEP arrow on one post -------------------------------------------------------------
{
  const g = new THREE.Group();
  g.add(baseDisc(0.7));
  g.add(tube(6.9, 0.12, paint(COL.cream)));
  const k = 2.3 / LOGO.w;   // logo width on the disc, in sign units
  const top = sign(disc(1.5), 0.14, COL.white, (c) => {
    if (!M_WAVE) return;
    c.save(); c.translate(-LOGO.cx * k, LOGO.cy * k); c.scale(k, -k); c.drawImage(M_WAVE, 0, 0); c.restore();
  });
  top.position.set(0, 5.8, 0.22); g.add(top);
  // where the logo's dot sits: the ball starts here, set into the sign, then pops out
  dotMark.position.set((LOGO.dot[0] - LOGO.cx) * k, (LOGO.cy - LOGO.dot[1]) * k, 0.07 + BEVEL);
  dotMark.userData.r = LOGO.dotR * k;
  top.add(dotMark);
  const arrow = sign(blade(4.4, 1.1), 0.14, COL.ink, (c) => text(c, 'WEB AGENCY', -0.35, 0, 0.5, COL.white, { weight: 600, maxW: 3.2 }));
  arrow.position.set(1.0, 3.6, 0.22); g.add(arrow);
  introSign = place(0, g, { x: -2.2, z: -1.2, yaw: 0.22, height: 7.5, delay: 0.1 });   // left of the ball: sign → arrow → ball → BUILD up on the right
}

// ---- 1. BUILD: a browser window whose layout blocks snap in, a stack of toy bricks -----------------------------------------
{
  place(1, enlarge(arrowSign('01', 'BUILD', COL.blue, COL.white)), { x: 7.9, z: -4.6, yaw: 0.2, height: 8.5, delay: 0.05 });   // clear of the browser window

  const g = new THREE.Group();
  for (const sx of [-2.3, 2.3]) { const leg = tube(1.25, 0.09); leg.position.x = sx; g.add(leg); const f = baseDisc(0.4); f.position.x = sx; g.add(f); }
  const win = new THREE.Group(); win.position.y = 3.35; g.add(win);
  win.add(sign(rrect(6.6, 4.4, 0.32), 0.26, COL.white, (c) => {
    c.fillStyle = '#e8e3f2'; c.fillRect(-3.3, 1.72, 6.6, 0.48);
    dot(c, -2.92, 1.96, 0.1, COL.coral); dot(c, -2.6, 1.96, 0.1, COL.yellow); dot(c, -2.28, 1.96, 0.1, COL.green);
  }, { side: '#dcd7e8' }));
  const blocks = [
    [5.8, 0.36, 0, 1.18, COL.lemon],
    [3.5, 1.5, -1.0, 0.2, COL.blue],
    [2.0, 1.5, 1.85, 0.2, COL.orange],
    [1.75, 0.86, -1.95, -1.22, COL.lilac],
    [1.75, 0.86, 0, -1.22, COL.teal],
    [1.75, 0.86, 1.95, -1.22, COL.coral],
  ];
  const blockMeshes = blocks.map(([w, h, x, y, col], k) => { const b = box(w, h, 0.2, col, 0.07); b.position.set(x, y, 0.26); win.add(b); pop(1, b, 0.55 + k * 0.11); return b; });
  // then the content gets typed in: text lines grow left to right, one after another, with a blinking caret
  const W = '#ffffff';
  const lines = [   // [block, x from its left edge, y, width, height, colour]
    [0, 0.2, 0, 0.9, 0.14, COL.ink],
    [1, 0.3, 0.38, 2.6, 0.24, W], [1, 0.3, 0.0, 1.9, 0.24, W], [1, 0.3, -0.42, 2.2, 0.1, W],
    [2, 0.3, 0.3, 1.2, 0.14, W], [2, 0.3, -0.05, 0.9, 0.1, W],
    [3, 0.25, 0.08, 1.1, 0.12, COL.ink], [4, 0.25, 0.08, 1.0, 0.12, W], [5, 0.25, 0.08, 1.2, 0.12, W],
  ];
  let at = 1.25;
  lines.forEach(([bi, lx, y, w, h, col]) => {
    const bw = blocks[bi][0], holder = new THREE.Group();
    holder.position.set(-bw / 2 + lx, y, 0.12); blockMeshes[bi].add(holder);
    const m = box(w, h, 0.04, col, Math.min(0.04, h / 2.2)); m.position.x = w / 2; holder.add(m);
    const caret = box(0.05, Math.max(0.2, h * 1.3), 0.05, COL.ink, 0.02); caret.visible = false; blockMeshes[bi].add(caret);
    const dur = 0.08 + w * 0.1;
    const t = pop(1, holder, at, 'x'); t.type = dur; holder.visible = false; t.caret = caret; t.cx = -bw / 2 + lx; t.cy = y; t.w = w;
    at += dur + 0.05;
  });
  place(1, g, { x: 1.4, z: -2.0, yaw: 0.12, height: 6, delay: 0.15 });

  const bricks = new THREE.Group();
  [[COL.lemon, 0, 0.6, 0], [COL.peri, 0.15, 1.8, 0.35], [COL.coral, -0.1, 3.0, -0.2]].forEach(([col, x, y, yaw], k) => {
    const b = box(1.15, 1.15, 1.15, col, 0.14); b.position.set(x, y - 0.02, 0); b.rotation.y = yaw; bricks.add(b); pop(1, b, 0.9 + k * 0.14);
  });
  place(1, bricks, { x: 5.6, z: 1.6, height: 4, delay: 0.3 });
}

// ---- 2. CARE: two meshing gears that keep turning, a shield with a check ---------------------------------------------------
const GEARS = [];
{
  place(2, enlarge(roundSign('02', 'CARE', COL.green, COL.white)), { x: 6.8, z: -2.8, yaw: 0.2, height: 10, delay: 0.05 });

  const g = new THREE.Group();
  const R1 = 1.7, R2 = 1.05, TH = 0.36, C1 = new THREE.Vector2(0, 3.0);
  const a2 = 0.62, d = R1 + R2 + TH + 0.06, C2 = new THREE.Vector2(C1.x + Math.cos(a2) * d, C1.y + Math.sin(a2) * d);
  const big = slab(gearShape(R1, 12, TH, 0.42), 0.5, COL.teal); big.position.set(C1.x, C1.y, 0);
  const small = slab(gearShape(R2, 8, TH, 0.3), 0.5, COL.yellow); small.position.set(C2.x, C2.y, 0.05);
  g.add(big, small);
  for (const c of [C1, C2]) {
    const post = tube(c.y, 0.11); post.position.set(c.x, c.y / 2, -0.45); g.add(post);
    const b = baseDisc(0.5); b.position.set(c.x, 0.09, -0.45); g.add(b);
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.1, 32), paint(COL.ink)); axle.rotation.x = Math.PI / 2; axle.position.set(c.x, c.y, -0.1); g.add(axle);
  }
  GEARS.push({ m: big, w: 0.55, i: 2 }, { m: small, w: -0.55 * (12 / 8), i: 2, off: Math.PI / 8 });
  place(2, g, { x: 0.6, z: -2.2, yaw: 0.12, height: 6.5, delay: 0.15 });

  const sh = new THREE.Group();
  const s = sign(shieldShape(), 0.3, COL.white, (c) => {
    c.strokeStyle = COL.green; c.lineWidth = 0.26; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-0.45, 0.05); c.lineTo(-0.1, -0.32); c.lineTo(0.5, 0.4); c.stroke();
  }, { side: '#dcd7e8' });
  s.scale.setScalar(0.85); s.position.y = 1.25; sh.add(s);
  place(2, sh, { x: 5.4, z: 1.8, yaw: 0.25, height: 3, delay: 0.45 });
}

// ---- 3. GROW: a rising bar chart, and search · map · AI search floating above it --------------------------------------------
{
  place(3, enlarge(aFrameSign('03', 'GROW', COL.yellow, COL.ink)), { x: 6.4, z: -1.8, yaw: -0.22, height: 7, delay: 0.05 });

  const chart = new THREE.Group();
  [[1.5, COL.peri, -1.5], [2.7, COL.teal, 0], [4.3, COL.orange, 1.5]].forEach(([h, col, x], k) => {
    const geo = new RoundedBoxGeometry(1.15, h, 1.15, 4, 0.12); geo.translate(0, h / 2, 0);
    const b = new THREE.Mesh(geo, paint(col)); b.position.x = x; chart.add(b); pop(3, b, 0.45 + k * 0.2, 'y', true);   // smallest first, one after another, once the chart has landed
  });
  const plinth = box(5.0, 0.2, 1.8, COL.white, 0.08); plinth.position.y = 0.1; chart.add(plinth);
  chart.children.forEach((m) => { if (m !== plinth) m.position.y = 0.2; });
  place(3, chart, { x: 0.5, z: -1.8, yaw: 0.12, height: 5, delay: 0.1 });

  const bob = (r, amp = 0.16, sp = 1.5) => { r.onUpdate = (rr, dt, time) => { rr.obj.position.y += Math.sin(time * sp + rr.phase) * amp; }; };

  const lens = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.15, 24, 64), paint(COL.black)); lens.add(ring);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.72, 48), new THREE.MeshStandardMaterial({ color: '#d8e8ff', transparent: true, opacity: 0.55, roughness: 0.1 })); lens.add(glass);
  const handle = box(0.3, 1.25, 0.3, COL.black, 0.1); handle.position.set(0.72, -1.05, 0); handle.rotation.z = 0.6; lens.add(handle);
  lens.position.set(0, 5.3, 0); lens.rotation.z = -0.15;
  const lensG = new THREE.Group(); lensG.add(lens);
  bob(place(3, lensG, { x: -1.4, z: -2.4, height: 7, delay: 0.75 }), 0.18, 1.4);

  const pin = slab(pinShape(), 0.35, COL.coral); pin.position.y = 6.9; pin.scale.setScalar(0.95);
  const pinG = new THREE.Group(); pinG.add(pin);
  bob(place(3, pinG, { x: 1.6, z: -2.4, height: 8, delay: 0.9 }), 0.2, 1.7);

  const ai = new THREE.Group();
  const b = sign(bubble(2.1, 1.35, 0.32), 0.26, COL.purple, (c) => text(c, 'AI', 0, 0.02, 0.78, COL.white, { weight: 700 }));
  b.position.y = 6.2; ai.add(b);
  bob(place(3, ai, { x: 4.4, z: 0.5, yaw: 0.15, height: 7.5, delay: 1.05 }), 0.15, 1.2);   // in front of the A-frame, not through it
}

// ---- 4. top: the black billboard with a work image in it; the dot turns into ▲ ----------------------------------------------
// The image is cut out on further scroll: page.js lays the same image over it in HTML and flies it into the next section.
// the image on the board, in board units (2:1, like the pill it flies into). Portrait: under the copy, board almost square
const BOARD = PORTRAIT ? { w: 6.2, h: 7.0, legX: 2.5, legH: 9.5, y: 7.5 } : { w: 11.2, h: 3.7, legX: 4.4, legH: 4.6, y: 3.9 };
const CUT = PORTRAIT ? { w: 5.2, h: 5.2 * 534 / 750, x: 0, y: -1.35, r: 0.2 } : { w: 4.6, h: 4.6 * 933 / 1469, x: 2.65, y: 0, r: 4.6 * 27 / 1469 };   // PC: the shape of the PC mockup in the video's last scene (1469×929)
let cutMesh = null;
{
  const g = new THREE.Group();
  for (const sx of [-BOARD.legX, BOARD.legX]) { const leg = tube(BOARD.legH, 0.12); leg.position.set(sx, 0, -0.3); g.add(leg); const f = baseDisc(0.45); f.position.x = sx; f.position.z = -0.3; g.add(f); }
  const board = sign(rrect(BOARD.w, BOARD.h, 0.34), 0.32, COL.ink, (c) => {
    // "Let's build your / website." — as big as fits 4.5 units of the space left of the image slot, orange full stop (= site footer)
    c.save(); c.font = `600 100px ${WORK}`; c.letterSpacing = '-3px';
    const w1 = c.measureText('Let’s build your').width, w2 = c.measureText('website').width; c.restore();
    // PC: left of the image; portrait: above it, as wide as the image
    const sz = PORTRAIT ? Math.min(1.05, CUT.w * 100 / w1) : Math.min(0.95, 4.5 * 100 / w1);
    const LX = PORTRAIT ? -CUT.w / 2 : -5.0, Y1 = PORTRAIT ? 2.35 : 0.46, Y2 = PORTRAIT ? 1.35 : -0.46;
    text(c, 'Let’s build your', LX, Y1, sz, COL.white, { align: 'left', track: -3 });
    text(c, 'website', LX, Y2, sz, COL.white, { align: 'left', track: -3 });
    text(c, '.', LX + w2 * sz / 100, Y2, sz, COL.orange, { align: 'left', track: -3 });
    // the slot the image sits in: seen empty once the image has been cut out
    c.beginPath(); c.roundRect(CUT.x - CUT.w / 2, CUT.y - CUT.h / 2, CUT.w, CUT.h, CUT.r);
    c.fillStyle = '#1c1c1c'; c.fill(); c.strokeStyle = '#3a3a3a'; c.lineWidth = 0.035; c.stroke();
  });
  board.position.y = BOARD.y; g.add(board);
  // the work on the board is a looping 750:534 video (엠플로닉 히어로 모션 2: phone · tablet · PC); its poster shows until the video plays
  const tex = new THREE.TextureLoader().load('./img/mflow-hero-750x534-v2.webp'); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const vid = document.createElement('video');
  Object.assign(vid, { src: './img/mflow-hero-750x534-v2.mp4', muted: true, loop: true, playsInline: true, autoplay: true, preload: 'auto' });
  vid.setAttribute('muted', ''); vid.setAttribute('playsinline', '');
  const vtex = new THREE.VideoTexture(vid); vtex.colorSpace = THREE.SRGBColorSpace;
  // the 2:1 video fills the slot like object-fit: cover (portrait slot is 750:534, so the sides are cropped)
  if (PORTRAIT) { const a = (CUT.w / CUT.h) / (1876 / 1336), rx = Math.min(1, a), ry = Math.min(1, 1 / a);   // cover
    for (const t of [tex, vtex]) { t.repeat.set(rx, ry); t.offset.set((1 - rx) / 2, (1 - ry) / 2); } }
  else for (const t of [tex, vtex]) { t.repeat.set(1469 / 1876, 933 / 1336); t.offset.set(203 / 1876, (1336 - 1134) / 1336); }   // 2px spare above and below the frame   // PC: show exactly the PC mockup's frame (x 203–1671, y 203–1131), so it fills the slot at the end
  vid.addEventListener('playing', () => { if (cutMesh) { cutMesh.material.map = vtex; cutMesh.material.needsUpdate = true; } }, { once: true });
  vid.play().catch(() => addEventListener('pointerdown', () => vid.play(), { once: true }));
  window.__boardVideo = vid;
  // rounded corners: a rounded-rect shape, its UVs mapped 0..1 across the image
  const cutGeo = new THREE.ShapeGeometry(rrect(CUT.w, CUT.h, CUT.r), 24);
  { const uv = cutGeo.attributes.uv, pp = cutGeo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pp.getX(i) / CUT.w + 0.5, pp.getY(i) / CUT.h + 0.5); }
  cutMesh = new THREE.Mesh(cutGeo, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -6 }));
  // in front of the board's decal (which itself is pulled forward)
  cutMesh.position.set(CUT.x, CUT.y, 0.32 / 2 + BEVEL + 0.03); board.add(cutMesh);
  place(4, g, PORTRAIT ? { x: 0.6, z: -3.6, yaw: 0.1, height: 6, delay: 0.1 } : { x: 4.2, z: -3.4, yaw: 0.16, height: 6, delay: 0.1 });
}
// at the top the dot becomes a friendly robot (built like the pastel-signs AI robot); its antenna tip is the orange dot
const tri = new THREE.Group();
{
  const bot = new THREE.Group(), W = COL.white, PL = COL.orange, limb = '#d9d6e4';   // accents in the brand orange
  const glow = (c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.2, roughness: 0.3 });
  for (const sx of [-0.32, 0.32]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.45, 8, 16), paint(limb)); leg.position.set(sx, 0.42, 0); bot.add(leg);
    const foot = box(0.42, 0.18, 0.55, PL, 0.07); foot.position.set(sx, 0.09, 0.06); bot.add(foot);
  }
  const torso = box(1.35, 1.25, 0.95, W, 0.32); torso.position.y = 1.35; bot.add(torso);
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 32), glow('#ff8a4c')); chest.rotation.x = Math.PI / 2; chest.position.set(0, 1.42, 0.49); bot.add(chest);
  const belt = box(1.38, 0.16, 0.98, PL, 0.06); belt.position.y = 0.88; bot.add(belt);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.2, 24), steel); neck.position.y = 2.06; bot.add(neck);
  const head = new THREE.Group(); head.position.y = 2.62; head.rotation.z = 0.08; head.rotation.y = 0.2; bot.add(head);
  head.add(box(1.55, 1.05, 1.05, W, 0.36));
  const visor = box(1.22, 0.62, 0.1, '#25222f', 0.16); visor.position.set(0, -0.02, 0.5); head.add(visor);
  for (const ex of [-0.27, 0.27]) { const e = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.12, 6, 12), glow('#7ff0e0')); e.position.set(ex, 0.03, 0.57); head.add(e); }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 8, 24, Math.PI), glow('#7ff0e0')); smile.rotation.z = Math.PI; smile.position.set(0, -0.14, 0.57); head.add(smile);
  for (const sx of [-0.82, 0.82]) { const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.14, 24), paint(PL)); ear.rotation.z = Math.PI / 2; ear.position.x = sx; head.add(ear); }
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 8), steel); ant.position.y = 0.72; head.add(ant);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 16), paint(COL.orange)); tip.position.y = 0.99; head.add(tip);
  // arms (shoulders on the torso's sides, with a joint ball): the left down at its side; the right reaches forward and up,
  // its hand on the end of a magnifier's handle, the lens held before its right eye — peering through it (the mascot's pose)
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const arm = (side, dir) => {
    const sh = new THREE.Group(); sh.position.set(side * 0.66, 1.72, 0); sh.quaternion.setFromUnitVectors(V(0, -1, 0), dir); bot.add(sh);
    sh.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), paint(limb)));
    const up = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.6, 8, 16), paint(limb)); up.position.y = -0.4; sh.add(up);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.19, 24, 16), paint(PL)); hand.position.y = -0.82; sh.add(hand);
    return sh.position.clone().addScaledVector(dir, 0.82);
  };
  arm(-1, V(-0.3, -1, 0.1).normalize());
  const LENS = V(0.34, 2.68, 1.0), LR = 0.4;
  const HAND = arm(1, V(-0.2, 0.25, 0.93).normalize());
  const ink = paint(COL.ink);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(LR, 0.065, 14, 48), ink); rim.position.copy(LENS); rim.rotation.y = 0.1; bot.add(rim);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(LR - 0.02, 40), new THREE.MeshPhysicalMaterial({ color: '#e6f4ff', roughness: 0.05, transparent: true, opacity: 0.35, clearcoat: 1 }));
  glass.position.copy(LENS); glass.rotation.y = 0.1; bot.add(glass);
  const rimLow = LENS.clone().add(V(0.12, -LR, 0)), hv = rimLow.clone().sub(HAND), hl = hv.length() + 0.14;
  const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, hl, 16), ink); hd.quaternion.setFromUnitVectors(V(0, 1, 0), hv.clone().normalize());
  hd.position.copy(HAND).addScaledVector(hv.clone().normalize(), hl / 2 - 0.1); bot.add(hd);
  // the eye behind the lens, magnified
  const bigEye = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.18, 6, 12), glow('#7ff0e0')); bigEye.position.set(0.27, 0.03, 0.6); head.add(bigEye);
  bot.scale.setScalar(1.35);
  tri.add(bot); shadowed(tri);
  tri.position.set(STEPS[4].ox + (PORTRAIT ? -0.3 : -1.2), STEPS[4].top, STEPS[4].z + (PORTRAIT ? 1.6 : 1.2));   // portrait: in front of the raised board tri.rotation.y = 0.25; tri.scale.setScalar(0.001); tri.visible = false;
  scene.add(tri);
}
// a small chat sign on a post beside the robot ("…")
{
  const c = new THREE.Group(); c.add(baseDisc(0.32)); c.add(tube(1.3, 0.04));
  const b = sign(bubble(1.5, 0.92, 0.34), 0.14, COL.white, (ctx) => { for (let k = -1; k <= 1; k++) dot(ctx, k * 0.32, 0.02, 0.1, COL.purple); });
  b.position.y = 1.75; c.add(b);
  place(4, c, PORTRAIT ? { x: -2.9, z: 1.0, yaw: 0.7, height: 2.6, delay: 0.2 } : { x: -5.3, z: 1.6, yaw: 0.9, height: 2.6, delay: 0.2 });
}

// ---- the dot ----------------------------------------------------------------------------------------------------------
const R = 0.78;
const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 48), paint(COL.orange, { roughness: 0.32 }));
ball.castShadow = true; scene.add(ball);
// start: right of the M sign; CARE: right of the shield; others in front of their props
const REST = STEPS.map((s, i) => (i === 4 ? new THREE.Vector3(s.ox + (PORTRAIT ? -0.3 : -1.2), s.top + R, s.z + (PORTRAIT ? 1.6 : 1.2)) : (i === 0 ? new THREE.Vector3(3.6, s.top + R, s.z + 1.6) : (i === 2 ? new THREE.Vector3(s.ox + 7.7, s.top + R, s.z + 2.6) : new THREE.Vector3(s.ox - 0.8, s.top + R, s.z + 3.6)))));

// ---- camera: one framing per slide, glided by the (smoothed) scroll position -----------------------------------------------
function keyFor(i) {
  const s = STEPS[i], yaw = [0.4, -0.3, 0.12, -0.3, 0.5][i];
  let tx = [1.9, 4.4, 6.5, 3.9, 2.9][i], ty = s.top + [3.3, 3.2, 4.2, 3.4, 3.0][i], dist = [16.5, 19.5, 21, 17, 19][i], pitch = [13, 12, 12, 12, 17][i];
  if (view.copy && view.wide) tx += [0, -5.0, 1.8, -5.4, 0][i];   // PC: copy left on BUILD/GROW (3D right), right on CARE (3D left)
  if (!view.wide) {                                 // mobile: the copy card sits at the bottom; a narrow screen needs the camera further back
    ty -= 2.6; dist *= view.aspect < 0.7 ? 1.85 : 1.3; tx = [2.6, 3.6, 3.9, 3.2, 2.2][i];
    if (i === 0 || i === 4) { ty += 1.6; dist *= 0.9; }
    if (i === 4) { if (PORTRAIT) { tx = 0.7; ty += 3.3; dist *= 0.75; } else { tx = 2.2; dist *= 1.36; } }   // top: no card; portrait = tall board + robot in front, so the camera comes in close
  }
  if (i === 4) ty += 0.6;
  // start: low and close — only the ball and the M sign, big; the front edge of the step fills the bottom
  if (i === 0) { tx = view.wide ? 3.0 : 1.2; ty = s.top + 3.2; dist = view.wide ? 14 : 17.5; pitch = 6; }
  tx += s.ox;
  return { t: [tx, ty, s.z + (i === 4 ? -0.6 : 0.4)], dist, pitch, yaw };
}
const smooth = (u) => u * u * u * (u * (u * 6 - 15) + 10);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
function camAt(p) {
  const n = STEPS.length, i = Math.max(0, Math.min(n - 2, Math.floor(p))), a = keyFor(i), b = keyFor(i + 1);
  const u = smooth(clamp01((p - i - 0.1) / 0.8)), L = (x, y) => x + (y - x) * u;
  const lift = Math.sin(Math.PI * u);
  return { t: [L(a.t[0], b.t[0]), L(a.t[1], b.t[1]) + lift * 1.2, L(a.t[2], b.t[2])], dist: L(a.dist, b.dist) * (1 + 0.18 * lift), pitch: L(a.pitch, b.pitch) + lift * 6, yaw: L(a.yaw, b.yaw) };
}
const target = new THREE.Vector3();
function placeCamera(c, time) {
  const pr = c.pitch * Math.PI / 180, hz = c.dist * Math.cos(pr), drift = Math.sin(time * 0.35) * 0.18;
  target.set(...c.t);
  camera.position.set(c.t[0] + Math.sin(c.yaw) * hz + drift, c.t[1] + Math.sin(pr) * c.dist, c.t[2] + Math.cos(c.yaw) * hz);
  camera.lookAt(target);
  const ground = new THREE.Vector3(c.t[0], c.t[1] - 2.4, c.t[2]);
  sun.target.position.copy(ground); sun.position.copy(ground).addScaledVector(SUN_DIR, 60); sun.target.updateMatrixWorld();
}

// ---- rising: springy, quick, staggered -----------------------------------------------------------------------------------
const risen = new Set();
function riseSlide(i) {
  if (i < 0 || i >= STEPS.length || risen.has(i)) return; risen.add(i);
  if (i === 0 && launch.t0 === null) launch.t0 = time + 1.15;   // the sign settles, then its dot pops out
  for (const r of RISERS[i]) { r.live = true; r.wait = r.delay; r.obj.visible = true; }
  for (const p of POPS) if (p.i === i && !p.live) { p.live = true; p.wait = p.delay; }
}
// a step the dot has left sinks back into the floor, so its tall props never block the next view (they rise again on the way back)
function sinkSlide(i) {
  if (!risen.has(i)) return; risen.delete(i);
  for (const r of RISERS[i]) { r.live = false; r.wait = r.delay * 0.4; }
  for (const p of POPS) if (p.i === i) { p.live = false; p.s = 0; p.v = 0; applyPop(p); if (p.caret) p.caret.visible = false; }   // replay when the step rises again
}
function spring(o, goal, dt, k = 170, c = 15) { o.v += (k * (goal - o.s) - c * o.v) * dt; o.s += o.v * dt; }
function updateRisers(dt, time) {
  for (const list of RISERS) for (const r of list) {
    if (!r.obj.visible) continue;
    if (r.wait > 0) { r.wait -= dt; continue; }
    const goal = r.live ? 0 : -(r.height + 0.6), k = r.live ? 170 : 120, c = r.live ? 15 : 22;
    r.v += (k * (goal - r.y) - c * r.v) * dt; r.y += r.v * dt;   // up in ~0.35 s with one overshoot; down without
    if (r.live && r.y > 0) { r.y = 0; r.v = 0; }   /* stop flush with the step: the base never lifts off, so its underside is never seen */
    if (!r.live && r.y < goal + 0.1) { r.y = goal; r.v = 0; r.obj.visible = false; }
    r.obj.position.y = r.y;
    r.obj.rotation.z = THREE.MathUtils.clamp(-r.v * 0.004, -0.08, 0.08);
    if (r.onUpdate && r.y > -0.5) r.onUpdate(r, dt, time);
  }
  for (const p of POPS) {
    if (!p.live) continue;
    if (p.wait > 0) { p.wait -= dt; continue; }
    if (p.type) {   // typing: steady, left to right, the caret riding the end of the line
      p.s = Math.min(1, p.s + dt / p.type); applyPop(p);
      const typing = p.s < 1, last = !POPS.some((q) => q.type && q.i === p.i && q !== p && q.delay > p.delay && q.s > 0);
      p.caret.visible = typing || (last && Math.floor(time * 2) % 2 === 0);
      p.caret.position.set(p.cx + p.w * p.s + 0.07, p.cy, 0.14);
      continue;
    }
    if (p.grow) spring(p, 1, dt, 300, 11); else spring(p, 1, dt, 190, 13); applyPop(p);
  }
}

// ---- the dot: hops step to step with the scroll, bounces in place at rest, becomes ▲ at the top -------------------------
const ballState = { s: 1, v: 0 }, triState = { s: 0, v: 0 };
const launch = { t0: null, done: false };
const wp = new THREE.Vector3();
const tmp = new THREE.Vector3();
function updateBall(p, dt, time) {
  const n = STEPS.length - 1, i = Math.max(0, Math.min(n - 1, Math.floor(p)));
  const f = clamp01((p - i - 0.12) / 0.62), u = smooth(f);
  tmp.lerpVectors(REST[i], REST[i + 1], u);
  const hop = i === n - 1 ? 5.2 : 3.4;
  tmp.y += Math.sin(Math.PI * u) * hop;
  // at rest: a lively bounce with squash on contact
  const near = Math.abs(p - Math.round(p)), amp = Math.max(0, 1 - near * 5) * (p > n - 0.15 ? 0 : 1);
  const b = Math.abs(Math.sin(time * 3.3));
  tmp.y += b * 0.95 * amp;
  const sq = b < 0.28 ? ((0.28 - b) / 0.28) * 0.24 * amp : 0;
  const stretch = Math.sin(Math.PI * u) * 0.12;
  tmp.y -= sq * R;
  ball.position.copy(tmp);
  // ▲: the dot leaps to the top, shrinks away and the triangle springs up in its place
  const morph = p > n - 0.12;
  spring(ballState, morph ? 0 : 1, dt, 220, 22);
  spring(triState, morph ? 1 : 0, dt, 150, 9);
  const bs = Math.max(0.001, ballState.s);
  ball.scale.set(bs * (1 + sq * 0.6 - stretch * 0.4), bs * (1 - sq + stretch), bs * (1 + sq * 0.6 - stretch * 0.4));
  ball.visible = bs > 0.01;
  const ts = Math.max(0.001, triState.s);
  tri.visible = ts > 0.01;
  tri.scale.set(ts * (1 + Math.max(0, 1 - ts) * 0.25), ts, ts);
  tri.rotation.y = 0.25 + Math.sin(time * 0.8) * 0.12 * Math.min(1, ts);

  // the start: the ball is the logo's dot on the M. sign; it pops out, grows and drops onto the step
  if (!launch.done) {
    dotMark.updateWorldMatrix(true, false); dotMark.getWorldPosition(wp);
    const s0 = dotMark.userData.r / R;
    if (launch.t0 === null || time < launch.t0) {
      ball.position.copy(wp); ball.scale.setScalar(s0); ball.visible = !!introSign?.obj.visible; return;
    }
    const u = clamp01((time - launch.t0) / 1.05);
    const pop = clamp01(u / 0.18), fly = smooth(clamp01((u - 0.12) / 0.88));
    const out = new THREE.Vector3(Math.sin(0.22), 0, Math.cos(0.22)).multiplyScalar(0.6 * pop);   // out of the sign face first
    const end = ball.position.clone(), endScale = ball.scale.clone();
    ball.position.copy(wp).add(out).lerp(end, fly);
    ball.position.y += Math.sin(Math.PI * fly) * 1.6;
    const g = s0 + (1 - s0) * smooth(clamp01((u - 0.05) / 0.5));
    ball.scale.set(endScale.x * g, endScale.y * g, endScale.z * g);
    ball.visible = true;
    if (u >= 1) launch.done = true;
  }
}

// where the board image is on screen (4 corners, px), for page.js to take over in HTML
const cv = new THREE.Vector3();
function exportCut() {
  if (!cutMesh) return;
  cutMesh.updateWorldMatrix(true, false);
  const q = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sy]) => {
    cv.set(sx * CUT.w / 2, sy * CUT.h / 2, 0).applyMatrix4(cutMesh.matrixWorld).project(camera);
    return [(cv.x + 1) / 2 * innerWidth, (1 - cv.y) / 2 * innerHeight];
  });
  SITE.cut = { quad: q, live: risen.has(4) };
  // inside the hero iframe: the parent page lays the HTML image over these corners and flies it on
  if (SITE.embed && window.parent !== window) window.parent.postMessage({ type: 'mf-cut', quad: q, live: risen.has(4), vt: window.__boardVideo ? window.__boardVideo.currentTime : 0 }, '*');
}

// the start sign + the ball on screen (px box), so the parent page can frame them inside the small clover
const fBox = new THREE.Box3(), fV = new THREE.Vector3();
function exportFocus() {
  if (!(SITE.embed && window.parent !== window) || !introSign || shown > 0.6) return;
  fBox.setFromObject(introSign.obj);
  fBox.min.y = Math.max(fBox.min.y, STEPS[0].top);
  fBox.expandByPoint(fV.copy(REST[0]).addScalar(R)).expandByPoint(fV.copy(REST[0]).addScalar(-R));
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let k = 0; k < 8; k++) {
    fV.set(k & 1 ? fBox.max.x : fBox.min.x, k & 2 ? fBox.max.y : fBox.min.y, k & 4 ? fBox.max.z : fBox.min.z).project(camera);
    const x = (fV.x + 1) / 2 * innerWidth, y = (1 - fV.y) / 2 * innerHeight;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  window.parent.postMessage({ type: 'mf-focus', box: [x0, y0, x1, y1] }, '*');
}

// ---- loop ---------------------------------------------------------------------------------------------------------------
let shown = SITE.progress, last = performance.now(), time = 0;
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; time += dt;
  shown += (SITE.progress - shown) * (1 - Math.exp(-dt * 4.5));
  if (Math.abs(SITE.progress - shown) < 1e-4) shown = SITE.progress;
  for (let i = 0; i < STEPS.length; i++) {
    if (Math.abs(SITE.progress - i) < 0.65) riseSlide(i);
    else if (Math.abs(shown - i) > 0.7) sinkSlide(i);
  }
  updateRisers(dt, time);
  for (const g of GEARS) if (risen.has(g.i)) g.m.rotation.z = (g.off || 0) + time * g.w;
  updateBall(shown, dt, time);
  placeCamera(camAt(shown), time);
  if (cutMesh) cutMesh.visible = !(SITE.cutT > 0);
  renderer.render(scene, camera);
  exportCut();
  exportFocus();
  requestAnimationFrame(frame);
}
placeCamera(camAt(shown), 0);
renderer.compile(scene, camera);
requestAnimationFrame((t) => { last = t; frame(t); });
window.__stairs = { ready: true, scene, camera, renderer, cutMesh };
window.SITE?.ready?.();
