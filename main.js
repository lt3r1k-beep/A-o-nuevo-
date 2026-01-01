import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const starCanvas = document.getElementById("stars");
const sctx = starCanvas.getContext("2d");

function resizeStars() {
  starCanvas.width = innerWidth;
  starCanvas.height = innerHeight;
}
resizeStars();

const stars = Array.from({ length: 350 }, () => ({
  x: Math.random() * innerWidth,
  y: Math.random() * innerHeight,
  r: Math.random() * 1.5 + 0.5,
  t: Math.random() * 1000
}));

function drawStars() {
  sctx.clearRect(0, 0, starCanvas.width, starCanvas.height);
  stars.forEach(s => {
    sctx.globalAlpha = 0.25 + Math.sin(Date.now() * 0.002 + s.t) * 0.25;
    sctx.beginPath();
    sctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    sctx.fillStyle = "#ffffff";
    sctx.fill();
  });
}

// ---------- Three.js base ----------
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 1000);
camera.position.z = 7;

const renderer = new THREE.WebGLRenderer({
  canvas: document.getElementById("scene"),
  antialias: true,
  alpha: true
});
renderer.setSize(innerWidth, innerHeight);

// ---------- Audio ----------
const listener = new THREE.AudioListener();
camera.add(listener);

const sound = new THREE.Audio(listener);
const audioLoader = new THREE.AudioLoader();
audioLoader.load('musica.mp3', function(buffer) {
  sound.setBuffer(buffer);
  sound.setLoop(true);
  sound.setVolume(0.5);
  sound.play();
});
window.addEventListener("keydown", e => {
  if (e.key.toLowerCase() === "m") {
    if (sound.isPlaying) {
      sound.pause();
    } else {
      sound.play();
    }
  }
});

// ---------- Partículas ----------
const COUNT = 25000;
const geometry = new THREE.BufferGeometry();
const pos = new Float32Array(COUNT * 3);
const col = new Float32Array(COUNT * 3);

geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
geometry.setAttribute("color", new THREE.BufferAttribute(col, 3));
geometry.setDrawRange(0, COUNT);

const material = new THREE.PointsMaterial({
  size: 0.02,
  vertexColors: true,
  transparent: true,
  opacity: 0.95,
  depthWrite: false
});

const particles = new THREE.Points(geometry, material);
scene.add(particles);

// ---------- Estado ----------
let targets = [];
let mode = "cube";
let startTime = Date.now();
let exploding = false;
const velocities = new Float32Array(COUNT * 3);

function clearScene() {
  targets = [];
  velocities.fill(0);
  mode = "";
  particles.rotation.x = 0;
  particles.rotation.y = 0;
}

// ---------- Cubo amarillo inicial ----------
function cubeShape() {
  clearScene();
  const size = 2.5;
  for (let i = 0; i < COUNT; i++) {
    const face = Math.floor(Math.random() * 6);
    let x = (Math.random() - 0.5) * size;
    let y = (Math.random() - 0.5) * size;
    let z = (Math.random() - 0.5) * size;

    if (face === 0) x = -size/2;
    if (face === 1) x =  size/2;
    if (face === 2) y = -size/2;
    if (face === 3) y =  size/2;
    if (face === 4) z = -size/2;
    if (face === 5) z =  size/2;

    targets.push({ x, y, z });

    col[i * 3]     = 1.0;
    col[i * 3 + 1] = 0.95;
    col[i * 3 + 2] = 0.2;
  }
  geometry.attributes.color.needsUpdate = true;
  mode = "cube";
  startTime = Date.now();
}

// ---------- Galaxia ----------
function galaxyShape() {
  clearScene();
  const rings = 8;
  const radiusMax = 4.2;
  const ovalX = 1.5, ovalZ = 0.85;
  const jitter = 0.08;
  material.size = 0.02;

  for (let i = 0; i < COUNT; i++) {
    const ring = Math.floor(Math.random() * rings);
    const baseR = (ring / rings) * radiusMax;
    const r = baseR + Math.random() * 0.25;
    const angle = Math.random() * Math.PI * 2;
    const x = Math.cos(angle) * r * ovalX + (Math.random() - 0.5) * jitter;
    const z = Math.sin(angle) * r * ovalZ + (Math.random() - 0.5) * jitter;
    const y = (Math.random() - 0.5) * 0.06;
    targets.push({ x, y, z });

    const t = r / radiusMax;
    const c1 = { r: 0.30, g: 0.85, b: 1.00 };
    const c2 = { r: 0.15, g: 0.45, b: 0.95 };
    col[i * 3]     = c1.r + (c2.r - c1.r) * t;
    col[i * 3 + 1] = c1.g + (c2.g - c1.g) * t;
    col[i * 3 + 2] = c1.b + (c2.b - c1.b) * t;
  }
  geometry.attributes.color.needsUpdate = true;
  mode = "galaxy";
}

// ---------- Texto FELIZ AÑO LILY ----------
function textShapeCentered() {
  clearScene();
  const c = document.createElement("canvas");
  c.width = 1800;
  c.height = 900;
  const ctx = c.getContext("2d");
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.font = "bold 200px Arial";
  ctx.fillText("FELIZ AÑO LILY", c.width / 2, c.height / 2);

  const img = ctx.getImageData(0, 0, c.width, c.height).data;
  let i = 0;
  const step = 2;
  for (let y = 0; y < c.height; y += step) {
    for (let x = 0; x < c.width; x += step) {
      const idx = (y * c.width + x) * 4;
      if (img[idx + 3] > 150 && i < COUNT) {
        targets.push({
          x: (x - c.width / 2) / 80,
          y: -(y - c.height / 2) / 80,
          z: (Math.random() - 0.5) * 0.35
        });
        col[i * 3]     = 1.0;
        col[i * 3 + 1] = 1.0;
        col[i * 3 + 2] = 1.0;
        i++;
      }
    }
  }
  geometry.attributes.color.needsUpdate = true;
  mode = "text";
}
// ---------- Mensajes ----------
function drawLinesToTargets(lines) {
  clearScene();
  const c = document.createElement("canvas");
  c.width = 1800;
  c.height = 900;
  const ctx = c.getContext("2d");
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const baseY = c.height / 2 - 120;
  ctx.font = "bold 48px Arial";

  lines.forEach((line, li) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillText(line, c.width / 2, baseY + li * 72);
  });

  const img = ctx.getImageData(0, 0, c.width, c.height).data;
  let i = 0;
  const step = 2;
  for (let y = 0; y < c.height; y += step) {
    for (let x = 0; x < c.width; x += step) {
      const idx = (y * c.width + x) * 4;
      if (img[idx + 3] > 150 && i < COUNT) {
        targets.push({
          x: (x - c.width / 2) / 80,
          y: -(y - c.height / 2) / 80,
          z: (Math.random() - 0.5) * 0.35
        });
        col[i * 3]     = img[idx] / 255;
        col[i * 3 + 1] = img[idx + 1] / 255;
        col[i * 3 + 2] = img[idx + 2] / 255;
        i++;
      }
    }
  }
  geometry.attributes.color.needsUpdate = true;
}

function messageForD() {
  const lines = [
    "En este nuevo año,",
    "deseo que sigas cumpliendo tus metas,",
    "sigas esforzándote por ser mejor"
  ];
  drawLinesToTargets(lines);
  mode = "final";
}

function messageForF() {
  const lines = [
    "recuerda que eres una hija amada",
    "de un amoroso Padre celestial,",
    "quien siempre está dispuesto a poder ayudarte",
    "Feliz 2026 ..."
  ];
  drawLinesToTargets(lines);
  mode = "final";
}

// ---------- Rosa de partículas ----------
function roseShape() {
  clearScene();
  const k = 5;
  const scale = 3.5;
  let i = 0;
  for (let theta = 0; theta < Math.PI * 2 && i < COUNT; theta += 0.0005) {
    const r = Math.cos(k * theta) * scale;
    const x = r * Math.cos(theta);
    const y = r * Math.sin(theta);
    const z = (Math.random() - 0.5) * 0.05;
    targets.push({ x, y, z });

    col[i * 3]     = 1.0;
    col[i * 3 + 1] = 0.15;
    col[i * 3 + 2] = 0.25;
    i++;
  }
  geometry.attributes.color.needsUpdate = true;
  mode = "rose";
}

// ---------- Explosiones ----------
function explodeBurst(cx, cy, cz, strength) {
  const p = geometry.attributes.position.array;
  for (let i = 0; i < COUNT; i++) {
    const dx = p[i * 3] - cx;
    const dy = p[i * 3 + 1] - cy;
    const dz = p[i * 3 + 2] - cz;
    const len = Math.max(Math.sqrt(dx*dx + dy*dy + dz*dz), 0.001);
    const nx = dx / len;
    const ny = dy / len;
    const nz = dz / len;
    const s = strength * (0.6 + Math.random() * 0.4);
    velocities[i * 3]     += nx * s + (Math.random() - 0.5) * 0.30;
    velocities[i * 3 + 1] += ny * s + (Math.random() - 0.5) * 0.30;
    velocities[i * 3 + 2] += nz * s + (Math.random() - 0.5) * 0.30;
  }
}

function explodeSequenceThenText() {
  clearScene();
  exploding = true;
  mode = "explode";
  velocities.fill(0);
  const bursts = 4;
  let fired = 0;
  const timer = setInterval(() => {
    const cx = (Math.random() - 0.5) * 3;
    const cy = (Math.random() - 0.5) * 2;
    const cz = (Math.random() - 0.5) * 3;
    explodeBurst(cx, cy, cz, 1.6);
    fired++;
    if (fired >= bursts) {
      clearInterval(timer);
      setTimeout(() => {
        exploding = false;
        textShapeCentered();
      }, 700);
    }
  }, 250);
}

// ---------- Interpolación ----------
function morph() {
  const p = geometry.attributes.position.array;
  if (exploding) {
    for (let i = 0; i < COUNT; i++) {
      p[i * 3]     += velocities[i * 3] * 0.08;
      p[i * 3 + 1] += velocities[i * 3 + 1] * 0.08;
      p[i * 3 + 2] += velocities[i * 3 + 2] * 0.08;
      velocities[i * 3]     *= 0.90;
      velocities[i * 3 + 1] *= 0.90;
      velocities[i * 3 + 2] *= 0.90;
    }
    geometry.attributes.position.needsUpdate = true;
    return;
  }
  const count = Math.min(targets.length, COUNT);
  for (let i = 0; i < count; i++) {
    p[i * 3]     += (targets[i].x - p[i * 3]) * 0.06;
    p[i * 3 + 1] += (targets[i].y - p[i * 3 + 1]) * 0.06;
    p[i * 3 + 2] += (targets[i].z - p[i * 3 + 2]) * 0.06;
  }
  geometry.attributes.position.needsUpdate = true;
}

// ---------- Input ----------
let mx = 0, my = 0;
window.addEventListener("mousemove", e => {
  mx = (e.clientX / innerWidth - 0.5) * 2;
  my = (e.clientY / innerHeight - 0.5) * 2;
});

window.addEventListener("keydown", e => {
  const key = e.key.toLowerCase();
  if (key === "g") galaxyShape();
  if (key === "s") explodeSequenceThenText();
  if (key === "d") messageForD();
  if (key === "f") messageForF();
  if (key === "a") roseShape();
});

// ---------- Animación ----------
function animate() {
  requestAnimationFrame(animate);
  drawStars();
  morph();

  const elapsed = (Date.now() - startTime) / 1000;

  if (mode === "cube") {
    if (elapsed < 10) {
      particles.rotation.y += 0.01;
      particles.rotation.x += 0.005;
    } else {
      textShapeCentered();
    }
  }

  if (["galaxy","text","final","rose"].includes(mode)) {
    particles.rotation.y += mx * 0.03;
    particles.rotation.x += my * 0.02;
  }

  renderer.render(scene, camera);
}
animate();

// ---------- Resize ----------
window.addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  resizeStars();
});

// ---------- Inicialización ----------
cubeShape(); // inicia con el cubo amarillo
