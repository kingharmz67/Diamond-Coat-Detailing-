// The spinning car in the hero. A still render (images/car-hero-poster.*) shows first and stays
// for anyone with reduced motion, data saver on, or no WebGL. Model: "Car Concept" by Eric Chadwick,
// CC BY 4.0 (Khronos glTF Sample Assets), repainted in Diamond Coat blue, plate and emblem removed.
import * as THREE from './vendor/three/three.module.min.js';
import { GLTFLoader } from './vendor/three/GLTFLoader.min.js';
import { RoomEnvironment } from './vendor/three/RoomEnvironment.min.js';
import { MeshoptDecoder } from './vendor/three/meshopt_decoder.module.js';

const stage = document.querySelector('[data-car]');
const still = window.matchMedia('(prefers-reduced-motion: reduce)');
const saveData = navigator.connection && navigator.connection.saveData;
const posterMode = window.__carPoster === true; // used once to render the still poster

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }
  catch (e) { return false; }
}

if (stage && (posterMode || (!still.matches && !saveData && webglOK()))) start();

function start() {
  const toggle = document.querySelector('[data-car-toggle]');
  const hint = document.querySelector('[data-car-hint]');

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: posterMode });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement;
  canvas.className = 'car__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  stage.appendChild(canvas);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.9;

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);

  // Lights: a cool key from above-front, and an ice-blue rim from behind that traces the roofline.
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 6, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0x61a3cd, 3.2); rim.position.set(-4, 3, -6); scene.add(rim);
  const fill = new THREE.HemisphereLight(0xc9ccd1, 0x0b1627, 0.6); scene.add(fill);

  // The stand: a navy disc that fades out at its edge, ringed by a thin ice line, plus a soft contact shadow.
  const R = 2.25;
  const stand = new THREE.Group(); scene.add(stand);
  const discTex = radialTexture([[0, 'rgba(30,52,84,1)'], [0.55, 'rgba(19,35,60,1)'], [0.96, 'rgba(13,26,46,1)'], [1, 'rgba(13,26,46,0)']]);
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(R, 128),
    new THREE.MeshBasicMaterial({ map: discTex, transparent: true }) // unlit, so it matches the page's navy exactly
  );
  disc.rotation.x = -Math.PI / 2; disc.position.y = -0.004; stand.add(disc);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(R - 0.03, R, 160),
    new THREE.MeshBasicMaterial({ color: 0xa9d2ee, transparent: true, opacity: 1, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.001; stand.add(ring);
  const halo = new THREE.Mesh( // a faint wider ring, so the edge glows rather than just sits there
    new THREE.RingGeometry(R, R + 0.14, 160),
    new THREE.MeshBasicMaterial({ map: ringFade(R / (R + 0.14)), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  halo.rotation.x = -Math.PI / 2; halo.position.y = 0.0005; stand.add(halo);
  const shadowTex = radialTexture([[0, 'rgba(0,0,0,0.9)'], [0.55, 'rgba(0,0,0,0.5)'], [1, 'rgba(0,0,0,0)']]);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.003;

  const pivot = new THREE.Group(); scene.add(pivot);
  pivot.add(shadow);

  // Size and frame
  function size() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, w < 600 ? 1.5 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Pull the camera back on narrow stages so the whole car always fits.
    const dist = camera.aspect < 1.1 ? 9.4 : 7.3;
    camera.position.set(0, dist * 0.29, dist);
    camera.lookAt(0, 0.2, 0);
    camera.updateProjectionMatrix();
    render();
  }
  new ResizeObserver(size).observe(stage);

  // Spin: auto-rotates; drag flicks it round, then it eases back to its own pace.
  const BASE = 0.32; // radians per second
  let angle = posterMode ? 0.75 : -1.1, speed = posterMode ? 0 : 3.2, paused = false;
  let dragging = false, lastX = 0, lastT = 0, dragVel = 0;

  canvas.addEventListener('pointerdown', (e) => {
    dragging = true; lastX = e.clientX; lastT = performance.now(); dragVel = 0;
    canvas.setPointerCapture(e.pointerId); stage.classList.add('is-grabbing');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const now = performance.now(), dx = e.clientX - lastX;
    angle += dx * 0.009;
    dragVel = (dx * 0.009) / Math.max(1, now - lastT) * 1000;
    lastX = e.clientX; lastT = now; wake();
  });
  const endDrag = () => { if (!dragging) return; dragging = false; speed = Math.max(-6, Math.min(6, dragVel)); stage.classList.remove('is-grabbing'); };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('lostpointercapture', endDrag);

  if (toggle) {
    toggle.addEventListener('click', () => {
      paused = !paused;
      toggle.setAttribute('aria-pressed', String(paused));
      toggle.querySelector('[data-car-label]').textContent = paused ? 'Play spin' : 'Pause spin';
      wake();
    });
  }

  // Only draw while the hero is on screen and the tab is visible.
  let onScreen = true, raf = 0, prev = 0;
  new IntersectionObserver((en) => { onScreen = en[0].isIntersecting; wake(); }, { rootMargin: '80px' }).observe(stage);
  document.addEventListener('visibilitychange', wake);
  // If reduced motion is switched on while the page is open, stop at once.
  still.addEventListener('change', (e) => { if (e.matches) { paused = true; speed = 0; if (toggle) toggle.setAttribute('aria-pressed', 'true'); } });

  function wake() { if (!raf && onScreen && !document.hidden && !posterMode) { prev = performance.now(); raf = requestAnimationFrame(tick); } }
  function tick(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    const target = paused ? 0 : BASE;
    if (!dragging) {
      speed += (target - speed) * Math.min(1, dt * 1.6);
      angle += speed * dt;
    }
    render();
    const moving = dragging || Math.abs(speed - target) > 0.002 || target !== 0;
    if (moving && onScreen && !document.hidden) raf = requestAnimationFrame(tick);
  }
  function render() { pivot.rotation.y = angle; renderer.render(scene, camera); }

  // Load the car
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  loader.load('models/car.glb', (gltf) => {
    const car = gltf.scene;
    const box = new THREE.Box3().setFromObject(car, true); // precise: compressed meshes give loose boxes otherwise
    const c = box.getCenter(new THREE.Vector3());
    car.position.set(-c.x, -box.min.y, -c.z);
    pivot.add(car);
    const s = box.getSize(new THREE.Vector3());
    shadow.scale.set(s.x * 1.25, s.z * 1.15, 1);
    car.traverse((o) => {
      if (o.isMesh && o.material && /Paint/.test(o.material.name)) {
        o.material.envMapIntensity = 1.25;
      }
    });
    size();
    stage.classList.add('is-live');
    if (toggle) toggle.hidden = false;
    if (hint) hint.hidden = false;
    if (posterMode) { render(); window.__carReady = true; } else wake();
  }, undefined, () => { canvas.remove(); });
}

// The halo's texture. Ring UVs are planar (centre 0.5, outer edge 1.0), so the gradient runs from the
// stand's edge (inner/outer = R / (R + 0.22)) out to nothing.
function ringFade(inner) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(256, 256, 0, 256, 256, 256);
  grd.addColorStop(0, 'rgba(97,163,205,0)');
  grd.addColorStop(inner - 0.002, 'rgba(97,163,205,0)');
  grd.addColorStop(inner, 'rgba(97,163,205,0.42)');
  grd.addColorStop(1, 'rgba(97,163,205,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function radialTexture(stops) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  stops.forEach(([o, col]) => grd.addColorStop(o, col));
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
