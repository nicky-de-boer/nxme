import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const PROJECTS = {
  poldermolen: {
    title: 'Poldermolen',
    tag: 'Browser game · for kids',
    text: '“Ik word molenaar!” A Dutch browser game where kids learn to run their own windmill. Plays right in the browser, no install.',
    links: [
      ['Play the game', 'https://nicky-de-boer.github.io/poldermolen/'],
      ['Source', 'https://github.com/nicky-de-boer/poldermolen'],
    ],
  },
  klopperij: {
    title: 'Klopperij',
    tag: 'Dashboard · fantasy golf',
    text: 'The dashboard for our fantasy golf league: standings, picks and bragging rights, all in one place.',
    links: [
      ['Open dashboard', 'https://klopperij-fe.onrender.com'],
      ['Source', 'https://github.com/nicky-de-boer/klopperij'],
    ],
  },
  padelballen: {
    title: 'PadelBallen',
    tag: 'Price comparison · padel',
    text: 'Compares padel ball prices across Dutch webshops every day, so you see what one ball really costs, from a single tube to a full box.',
    links: [
      ['Find a deal', 'https://www.padelbalaanbiedingen.nl/'],
      ['Source', 'https://github.com/nicky-de-boer/PadelBallen'],
    ],
  },
};

const C = {
  ink: 0x0e2a47, accent: 0xc4501a, grass: 0x4f8a5b, grassDark: 0x3c6e47,
  soil: 0x6b4f3a, water: 0x6fa3c8, white: 0xffffff, green: 0x7fbf6a, tree: 0x2e5a39,
};

const stage = document.getElementById('stage');
const canvas = document.getElementById('scene');
const panel = document.getElementById('panel');
const labelsEl = document.getElementById('labels');
let openId = null;
let lastFocus = null;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }
  catch { return false; }
}

if (!hasWebGL()) {
  document.documentElement.classList.add('no-3d');
} else {
  init();
}

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...opts });
}
function mesh(geo, material, { x = 0, y = 0, z = 0, cast = true, receive = false } = {}) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

function init() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 200);
  camera.position.set(14, 10, 16);

  // Lights
  scene.add(new THREE.HemisphereLight(0xdfefff, 0x3c6e47, 1.4));
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.2);
  sun.position.set(8, 14, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
  scene.add(sun);

  const world = new THREE.Group();
  scene.add(world);

  // Water and island
  const water = mesh(new THREE.CylinderGeometry(9, 9, 0.2, 48), mat(C.water, { roughness: 0.4 }), { y: -0.55, cast: false, receive: true });
  world.add(water);
  world.add(mesh(new THREE.CylinderGeometry(6, 5.4, 1.2, 10), mat(C.soil), { y: -0.6, receive: true }));
  world.add(mesh(new THREE.CylinderGeometry(6, 6, 0.25, 10), mat(C.grass), { y: 0, cast: false, receive: true }));
  // Canal (polder ditch)
  const canal = mesh(new THREE.BoxGeometry(11.6, 0.06, 0.55), mat(C.water, { roughness: 0.3 }), { y: 0.14, z: -1.2, cast: false });
  canal.rotation.y = 0.35;
  world.add(canal);

  // Trees
  [[-4, 2.6], [-3.2, 3.6], [4.9, -0.6], [-1.4, -4.4], [-4.6, -1.6], [3.6, 3.2]].forEach(([x, z], i) => {
    const h = 0.9 + (i % 3) * 0.25;
    world.add(mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.4, 5), mat(C.soil), { x, y: 0.32, z }));
    world.add(mesh(new THREE.ConeGeometry(0.45, h, 6), mat(C.tree), { x, y: 0.5 + h / 2, z }));
  });

  // Windmill (Poldermolen)
  const mill = new THREE.Group();
  mill.position.set(-1.8, 0.12, 0.6);
  mill.add(mesh(new THREE.CylinderGeometry(0.75, 1.1, 3.2, 8), mat(C.ink), { y: 1.6 }));
  mill.add(mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.12, 8), mat(C.white), { y: 1.1 }));
  mill.add(mesh(new THREE.ConeGeometry(0.95, 1, 8), mat(C.accent), { y: 3.7 }));
  mill.add(mesh(new THREE.BoxGeometry(0.35, 0.6, 0.1), mat(C.white), { y: 0.42, z: 1.02 }));
  const hub = new THREE.Group();
  hub.position.set(0, 3.25, 0.95);
  hub.add(mesh(new THREE.SphereGeometry(0.16, 10, 8), mat(C.accent)));
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2;
    arm.add(mesh(new THREE.BoxGeometry(0.08, 2.4, 0.06), mat(C.ink), { y: 1.2 }));
    arm.add(mesh(new THREE.BoxGeometry(0.5, 1.8, 0.03), mat(C.white), { x: 0.3, y: 1.4 }));
    hub.add(arm);
  }
  mill.add(hub);
  mill.rotation.y = 0.5;
  mill.userData.id = 'poldermolen';
  mill.userData.labelY = 4.6;
  world.add(mill);

  // Golf green (Klopperij)
  const golf = new THREE.Group();
  golf.position.set(2.4, 0.12, 1.4);
  const green = mesh(new THREE.CylinderGeometry(1.8, 1.9, 0.12, 20), mat(C.green), { y: 0.06, receive: true });
  green.scale.z = 0.75;
  golf.add(green);
  golf.add(mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.13, 16), mat(0x10202f), { x: 0.4, y: 0.07, cast: false }));
  golf.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 6), mat(C.white), { x: 0.4, y: 1.15 }));
  const flagShape = new THREE.Shape();
  flagShape.moveTo(0, 0); flagShape.lineTo(0.8, -0.25); flagShape.lineTo(0, -0.5); flagShape.lineTo(0, 0);
  const flag = mesh(new THREE.ShapeGeometry(flagShape), mat(C.accent, { side: THREE.DoubleSide }), { x: 0.43, y: 2.2 });
  golf.add(flag);
  const ball = mesh(new THREE.SphereGeometry(0.11, 14, 10), mat(C.white, { flatShading: false, roughness: 0.4 }), { x: -0.8, y: 0.23, z: 0.3 });
  golf.add(ball);
  // Little bunker
  const bunker = mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.05, 14), mat(0xe8d6a8), { x: -1.5, y: 0.03, z: -1.2, cast: false });
  bunker.scale.z = 0.6;
  golf.add(bunker);
  golf.userData.id = 'klopperij';
  golf.userData.labelY = 2.9;
  world.add(golf);

  // Clouds
  const clouds = [];
  [[-5, 6.5, -4], [5, 7.5, -3], [1, 8, 5]].forEach(([x, y, z], i) => {
    const g = new THREE.Group();
    [[0, 0, 0, 0.7], [0.7, -0.1, 0.1, 0.5], [-0.7, -0.15, 0, 0.5], [0.2, 0.3, -0.2, 0.5]].forEach(([a, b, c, r]) =>
      g.add(mesh(new THREE.SphereGeometry(r, 8, 6), mat(C.white, { roughness: 1 }), { x: a, y: b, z: c, cast: false })));
    g.position.set(x, y, z);
    g.userData.phase = i * 2;
    clouds.push(g);
    scene.add(g);
  });

  // Padel court (PadelBallen)
  const court = new THREE.Group();
  court.position.set(2.1, 0.12, -3.0);
  court.rotation.y = 0.35;
  court.add(mesh(new THREE.BoxGeometry(2.8, 0.08, 1.5), mat(0x2f6fb0), { y: 0.04, receive: true }));
  const line = mat(C.white);
  court.add(mesh(new THREE.BoxGeometry(0.03, 0.01, 1.5), line, { x: -0.8, y: 0.085, cast: false }));
  court.add(mesh(new THREE.BoxGeometry(0.03, 0.01, 1.5), line, { x: 0.8, y: 0.085, cast: false }));
  court.add(mesh(new THREE.BoxGeometry(1.6, 0.01, 0.03), line, { y: 0.085, cast: false }));
  court.add(mesh(new THREE.BoxGeometry(0.03, 0.28, 1.5), mat(C.ink), { y: 0.22 }));
  const glass = new THREE.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.35, roughness: 0.1 });
  [-1.4, 1.4].forEach((x) => court.add(mesh(new THREE.BoxGeometry(0.04, 0.7, 1.5), glass, { x, y: 0.43, cast: false })));
  const padelBall = mesh(new THREE.SphereGeometry(0.09, 12, 8), mat(0xd8f03a, { flatShading: false }), { y: 0.5 });
  court.add(padelBall);
  court.userData.id = 'padelballen';
  court.userData.labelY = 1.4;
  world.add(court);

  const targets = [mill, golf, court];

  // Controls
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.minPolarAngle = 0.6;
  controls.maxPolarAngle = 1.35;
  controls.autoRotateSpeed = 0.6;
  controls.target.set(0, 1, 0);
  canvas.style.touchAction = 'pan-y'; // keep page scroll on phones
  let spinning = !reduce;
  let held = false;
  controls.addEventListener('start', () => { spinning = false; });

  // Floating labels
  const labels = targets.map((obj) => {
    const b = document.createElement('button');
    b.className = 'label';
    b.type = 'button';
    b.textContent = PROJECTS[obj.userData.id].title;
    b.addEventListener('click', () => open(obj.userData.id));
    // Hold still while someone is aiming at a label
    b.addEventListener('pointerenter', () => { held = true; });
    b.addEventListener('pointerleave', () => { held = false; });
    labelsEl.appendChild(b);
    return { obj, el: b };
  });

  // Resize
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    const narrow = w < 760;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = narrow ? 36 : 35;
    // Desktop: shift the island right of the headline. Phone: the scene has its own box.
    if (narrow) camera.clearViewOffset();
    else camera.setViewOffset(w, h, -w * 0.22, 0, w, h);
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  resize();

  // Hover + click
  const ray = new THREE.Raycaster();
  const ptr = new THREE.Vector2();
  let hovered = null;
  let downAt = null;

  function pick(e) {
    const r = canvas.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(targets, true)[0];
    if (!hit) return null;
    let o = hit.object;
    while (o && !o.userData.id) o = o.parent;
    return o;
  }
  canvas.addEventListener('pointermove', (e) => {
    hovered = pick(e);
    canvas.style.cursor = hovered ? 'pointer' : 'grab';
  });
  canvas.addEventListener('pointerleave', () => { hovered = null; });
  canvas.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', (e) => {
    if (!downAt) return;
    const moved = Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]);
    downAt = null;
    if (moved > 6) return; // that was a drag
    const o = pick(e);
    if (o) open(o.userData.id);
  });

  // Animate
  const clock = new THREE.Clock();
  const v = new THREE.Vector3();
  let visible = true;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(stage);

  renderer.setAnimationLoop(() => {
    if (!visible) return;
    const dt = clock.getDelta();
    const t = clock.elapsedTime;
    hub.rotation.z -= dt * (hovered === mill ? 2.4 : reduce ? 0.15 : 0.7);
    flag.rotation.y = Math.sin(t * 2) * 0.25;
    if (!reduce) {
      ball.position.y = 0.23 + Math.abs(Math.sin(t * 2.2)) * (hovered === golf ? 0.5 : 0.12);
      const rally = Math.sin(t * (hovered === court ? 3 : 1.6));
      padelBall.position.x = rally * 1.1;
      padelBall.position.y = 0.2 + (1 - rally * rally) * 0.6;
      clouds.forEach((c) => { c.position.x += Math.sin(t * 0.2 + c.userData.phase) * 0.004; });
    }
    targets.forEach((o) => {
      const s = o === hovered || o.userData.id === openId ? 1.08 : 1;
      o.scale.lerp(v.set(s, s, s), 0.15);
    });
    controls.autoRotate = spinning && !held && !hovered && !openId;
    controls.update();
    renderer.render(scene, camera);

    // Place labels over their objects
    const w = stage.clientWidth, h = stage.clientHeight;
    labels.forEach(({ obj, el }) => {
      v.set(0, obj.userData.labelY, 0);
      obj.localToWorld(v);
      v.project(camera);
      el.style.transform = `translate(-50%, -100%) translate(${(v.x * 0.5 + 0.5) * w}px, ${(-v.y * 0.5 + 0.5) * h}px)`;
      el.classList.toggle('hot', obj === hovered);
    });
  });
}

// Project panel
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function open(id) {
  const p = PROJECTS[id];
  if (!p) return;
  openId = id;
  lastFocus = document.activeElement;
  panel.innerHTML = `
    <button class="close" type="button" aria-label="Close">×</button>
    <p class="tag">${esc(p.tag)}</p>
    <h2>${esc(p.title)}</h2>
    <p>${esc(p.text)}</p>
    <div class="card-links">${p.links.map(([l, u], i) => `<a class="${i ? '' : 'go'}" href="${esc(u)}">${esc(l)}</a>`).join('')}</div>`;
  panel.hidden = false;
  requestAnimationFrame(() => panel.classList.add('show'));
  panel.querySelector('.close').addEventListener('click', close);
  panel.querySelector('.card-links a').focus({ preventScroll: true });
}
function close() {
  openId = null;
  panel.classList.remove('show');
  setTimeout(() => { if (!openId) panel.hidden = true; }, 250);
  if (lastFocus) lastFocus.focus({ preventScroll: true });
}
panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
document.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => open(b.dataset.open)));
