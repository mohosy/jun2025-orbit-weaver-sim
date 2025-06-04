const canvas = document.getElementById("space");
const ctx = canvas.getContext("2d");

const playPauseBtn = document.getElementById("playPause");
const clearBtn = document.getElementById("clearBodies");
const binaryBtn = document.getElementById("presetBinary");
const chaosBtn = document.getElementById("presetChaos");
const timeScaleInput = document.getElementById("timeScale");
const statsEl = document.getElementById("stats");

const G = 130;
const softening = 90;
let paused = false;
let timeScale = 1;

const starColors = ["#6ef4ff", "#ffd86e", "#ff7ec6", "#9eff7a", "#ffa97f"];
const bodies = [];

let dragStart = null;
let dragNow = null;

function randomColor() {
  return starColors[Math.floor(Math.random() * starColors.length)];
}

function addBody({ x, y, vx, vy, mass, color }) {
  bodies.push({
    x,
    y,
    vx,
    vy,
    mass,
    radius: Math.max(2, Math.sqrt(mass) * 0.9),
    color: color || randomColor(),
    trail: [],
  });
}

function clearBodies() {
  bodies.length = 0;
}

function seedBinary() {
  clearBodies();
  addBody({ x: canvas.width * 0.42, y: canvas.height * 0.5, vx: 0, vy: -1.4, mass: 120, color: "#ffd86e" });
  addBody({ x: canvas.width * 0.58, y: canvas.height * 0.5, vx: 0, vy: 1.4, mass: 120, color: "#6ef4ff" });
  for (let i = 0; i < 20; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 120 + Math.random() * 210;
    const x = canvas.width * 0.5 + Math.cos(angle) * radius;
    const y = canvas.height * 0.5 + Math.sin(angle) * radius;
    const speed = Math.sqrt((G * 240) / radius) / 12;
    addBody({
      x,
      y,
      vx: -Math.sin(angle) * speed,
      vy: Math.cos(angle) * speed,
      mass: 6 + Math.random() * 5,
      color: "#9eff7a",
    });
  }
}

function seedChaosRing() {
  clearBodies();
  for (let i = 0; i < 36; i += 1) {
    const angle = (i / 36) * Math.PI * 2;
    const radius = 65 + (i % 8) * 18;
    const x = canvas.width * 0.5 + Math.cos(angle) * radius;
    const y = canvas.height * 0.5 + Math.sin(angle) * radius;
    addBody({
      x,
      y,
      vx: -Math.sin(angle) * (1.3 + Math.random() * 0.8),
      vy: Math.cos(angle) * (1.3 + Math.random() * 0.8),
      mass: 7 + Math.random() * 10,
    });
  }
  addBody({ x: canvas.width * 0.5, y: canvas.height * 0.5, vx: 0, vy: 0, mass: 220, color: "#ffd86e" });
}

function updatePhysics(dt) {
  for (let i = 0; i < bodies.length; i += 1) {
    for (let j = i + 1; j < bodies.length; j += 1) {
      const a = bodies[i];
      const b = bodies[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distSq = dx * dx + dy * dy + softening;
      const dist = Math.sqrt(distSq);

      const force = (G * a.mass * b.mass) / distSq;
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;

      a.vx += (fx / a.mass) * dt;
      a.vy += (fy / a.mass) * dt;
      b.vx -= (fx / b.mass) * dt;
      b.vy -= (fy / b.mass) * dt;

      if (dist < (a.radius + b.radius) * 0.65) {
        const bigger = a.mass >= b.mass ? a : b;
        const smaller = bigger === a ? b : a;
        bigger.vx = (bigger.vx * bigger.mass + smaller.vx * smaller.mass) / (bigger.mass + smaller.mass);
        bigger.vy = (bigger.vy * bigger.mass + smaller.vy * smaller.mass) / (bigger.mass + smaller.mass);
        bigger.mass += smaller.mass;
        bigger.radius = Math.sqrt(bigger.mass) * 0.9;
        bodies.splice(bodies.indexOf(smaller), 1);
        j -= 1;
      }
    }
  }

  for (const body of bodies) {
    body.x += body.vx * dt * 60;
    body.y += body.vy * dt * 60;

    if (body.x < -200 || body.x > canvas.width + 200 || body.y < -200 || body.y > canvas.height + 200) {
      body.mass *= 0.997;
    }

    body.trail.push({ x: body.x, y: body.y });
    if (body.trail.length > 44) body.trail.shift();
  }
}

function drawBackground() {
  ctx.fillStyle = "rgba(2,5,13,0.36)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < 3; i += 1) {
    const x = (performance.now() * 0.002 + i * 320) % canvas.width;
    const y = (i * 180 + performance.now() * 0.0015) % canvas.height;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 180);
    g.addColorStop(0, "rgba(44,88,180,0.12)");
    g.addColorStop(1, "rgba(44,88,180,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 180, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBodies() {
  for (const body of bodies) {
    for (let i = 1; i < body.trail.length; i += 1) {
      const p0 = body.trail[i - 1];
      const p1 = body.trail[i];
      ctx.strokeStyle = `${body.color}${Math.floor((i / body.trail.length) * 180).toString(16).padStart(2, "0")}`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }

    const glow = ctx.createRadialGradient(body.x, body.y, 0, body.x, body.y, body.radius * 4);
    glow.addColorStop(0, `${body.color}cc`);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(body.x, body.y, body.radius * 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = body.color;
    ctx.beginPath();
    ctx.arc(body.x, body.y, body.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  if (dragStart && dragNow) {
    ctx.strokeStyle = "#6ef4ff";
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(dragStart.x, dragStart.y);
    ctx.lineTo(dragNow.x, dragNow.y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "#6ef4ff";
    ctx.beginPath();
    ctx.arc(dragStart.x, dragStart.y, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function totalMass() {
  return bodies.reduce((sum, b) => sum + b.mass, 0).toFixed(1);
}

let last = performance.now();
function frame(now) {
  const rawDt = (now - last) / 1000;
  last = now;
  const dt = Math.min(0.03, rawDt) * timeScale;

  drawBackground();
  if (!paused) updatePhysics(dt);
  drawBodies();

  statsEl.textContent = `Bodies: ${bodies.length} | Total Mass: ${totalMass()}`;
  requestAnimationFrame(frame);
}

function cursorPoint(evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((evt.clientX - rect.left) / rect.width) * canvas.width,
    y: ((evt.clientY - rect.top) / rect.height) * canvas.height,
  };
}

canvas.addEventListener("mousedown", (evt) => {
  dragStart = cursorPoint(evt);
  dragNow = dragStart;
});

canvas.addEventListener("mousemove", (evt) => {
  if (!dragStart) return;
  dragNow = cursorPoint(evt);
});

window.addEventListener("mouseup", (evt) => {
  if (!dragStart) return;
  const end = cursorPoint(evt);
  const vx = (dragStart.x - end.x) * 0.02;
  const vy = (dragStart.y - end.y) * 0.02;
  const dragDist = Math.hypot(dragStart.x - end.x, dragStart.y - end.y);
  const mass = Math.max(6, Math.min(120, dragDist * 0.55));
  addBody({ x: dragStart.x, y: dragStart.y, vx, vy, mass });
  dragStart = null;
  dragNow = null;
});

playPauseBtn.addEventListener("click", () => {
  paused = !paused;
  playPauseBtn.textContent = paused ? "Resume" : "Pause";
});

clearBtn.addEventListener("click", clearBodies);
binaryBtn.addEventListener("click", seedBinary);
chaosBtn.addEventListener("click", seedChaosRing);
timeScaleInput.addEventListener("input", () => {
  timeScale = Number(timeScaleInput.value);
});

seedBinary();
requestAnimationFrame(frame);
