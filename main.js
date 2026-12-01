const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

const state = {
  width: 0,
  height: 0,
  dpr: 1,
  time: 0,
  pointer: {
    x: 0,
    y: 0,
    active: false,
  },
};

function resize() {
  state.dpr = Math.min(window.devicePixelRatio || 1, 2);
  state.width = window.innerWidth;
  state.height = window.innerHeight;

  canvas.width = Math.floor(state.width * state.dpr);
  canvas.height = Math.floor(state.height * state.dpr);
  ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

  if (!state.pointer.active) {
    state.pointer.x = state.width / 2;
    state.pointer.y = state.height / 2;
  }
}

function handlePointerMove(event) {
  const rect = canvas.getBoundingClientRect();
  state.pointer.x = event.clientX - rect.left;
  state.pointer.y = event.clientY - rect.top;
  state.pointer.active = true;
}

function handlePointerLeave() {
  state.pointer.active = false;
}

function update(dt) {
  state.time += dt;
}

function drawBackground() {
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, state.width, state.height);

  const spacing = 40;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();

  for (let x = spacing; x < state.width; x += spacing) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, state.height);
  }
  for (let y = spacing; y < state.height; y += spacing) {
    ctx.moveTo(0, y);
    ctx.lineTo(state.width, y);
  }
  ctx.stroke();
}

function render() {
  drawBackground();

  const cx = state.pointer.active ? state.pointer.x : state.width / 2;
  const cy = state.pointer.active ? state.pointer.y : state.height / 2;
  const radius = 36 + Math.sin(state.time * 2.5) * 6;

  const gradient = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius * 2.5);
  gradient.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
  gradient.addColorStop(1, 'rgba(56, 189, 248, 0)');

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(248, 250, 252, 0.75)';
  ctx.font = '500 14px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HTML5 Canvas Ready — Move pointer or edit main.js', state.width / 2, state.height - 28);
}

let lastTime = performance.now();

function loop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;

  update(dt);
  render();

  requestAnimationFrame(loop);
}

window.addEventListener('resize', resize);
canvas.addEventListener('pointermove', handlePointerMove);
canvas.addEventListener('pointerleave', handlePointerLeave);

resize();
requestAnimationFrame(loop);
