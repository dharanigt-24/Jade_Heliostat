const canvas = document.querySelector("#game");
const context = canvas.getContext("2d");
const statusElement = document.querySelector("#status");
const restartButton = document.querySelector("#restart");

const WORLD = { width: 960, height: 540 };
const platforms = [
  { x: 0, y: 450, width: 295, checkpoint: 0 },
  { x: 375, y: 382, width: 170, checkpoint: 1 },
  { x: 620, y: 312, width: 145, checkpoint: 2 },
  { x: 825, y: 235, width: 135, checkpoint: 3, goal: true },
];
const keys = { left: false, right: false, jump: false };
const player = { x: 76, y: 410, width: 26, height: 40, vx: 0, vy: 0, grounded: true };
const checkpoint = { x: player.x, y: player.y, index: 0 };
const game = {
  phase: "playing",
  elapsed: 0,
  message: "Reach the sunlit platform.",
  messageTimer: 0,
  jumpTrail: [],
  rewindPath: [],
  rewindElapsed: 0,
};

let pixelRatio = 1;
let lastFrame = 0;

function resizeCanvas() {
  const bounds = canvas.getBoundingClientRect();
  pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(bounds.width * pixelRatio);
  canvas.height = Math.round(bounds.height * pixelRatio);
  context.setTransform(
    (canvas.width / WORLD.width),
    0,
    0,
    (canvas.height / WORLD.height),
    0,
    0,
  );
}

function setMessage(message, duration = 0) {
  game.message = message;
  game.messageTimer = duration;
  statusElement.textContent = message;
}

function resetGame() {
  player.x = 76;
  player.y = 410;
  player.vx = 0;
  player.vy = 0;
  player.grounded = true;
  checkpoint.x = player.x;
  checkpoint.y = player.y;
  checkpoint.index = 0;
  game.phase = "playing";
  game.elapsed = 0;
  game.jumpTrail = [];
  game.rewindPath = [];
  game.rewindElapsed = 0;
  setMessage("Reach the sunlit platform.");
  keys.jump = false;
}

function jump() {
  if (!player.grounded || game.phase !== "playing") return;
  player.vy = -565;
  player.grounded = false;
  game.jumpTrail = [{ x: player.x, y: player.y }];
}

function startRewind() {
  game.phase = "rewinding";
  game.rewindElapsed = 0;
  game.rewindPath = [...game.jumpTrail, { x: player.x, y: player.y }].reverse();
  setMessage("Rewinding your last jump…");
}

function updateRewind(dt) {
  const duration = 0.72;
  game.rewindElapsed += dt;
  const progress = Math.min(game.rewindElapsed / duration, 1);
  const index = Math.floor(progress * (game.rewindPath.length - 1));
  const position = game.rewindPath[index];

  if (position) {
    player.x = position.x;
    player.y = position.y;
  }

  if (progress === 1) {
    player.x = checkpoint.x;
    player.y = checkpoint.y;
    player.vx = 0;
    player.vy = 0;
    player.grounded = true;
    game.phase = "playing";
    game.jumpTrail = [];
    game.rewindPath = [];
    setMessage("Jump restored. Give it another go.", 2.2);
  }
}

function update(dt) {
  game.elapsed += dt;

  if (game.phase === "rewinding") {
    updateRewind(dt);
    return;
  }
  if (game.phase === "won") return;

  if (keys.jump) {
    jump();
    keys.jump = false;
  }

  const direction = Number(keys.right) - Number(keys.left);
  player.vx = direction * 250;

  const previousBottom = player.y + player.height;
  player.x += player.vx * dt;
  player.vy += 1450 * dt;
  player.y += player.vy * dt;
  player.x = Math.max(0, Math.min(WORLD.width - player.width, player.x));

  if (!player.grounded) {
    game.jumpTrail.push({ x: player.x, y: player.y });
  }

  if (player.vy >= 0) {
    const platform = platforms.find((item) =>
      previousBottom <= item.y
      && player.y + player.height >= item.y
      && player.x + player.width > item.x
      && player.x < item.x + item.width,
    );

    if (platform) {
      player.y = platform.y - player.height;
      player.vy = 0;
      player.grounded = true;
      game.jumpTrail = [];
      checkpoint.x = player.x;
      checkpoint.y = player.y;
      checkpoint.index = platform.checkpoint;

      if (platform.goal) {
        game.phase = "won";
        setMessage("You made it. The valley is yours.", 0);
      } else if (platform.checkpoint > 0) {
        setMessage(`Checkpoint ${String(platform.checkpoint).padStart(2, "0")} reached.`, 1.8);
      }
    } else {
      player.grounded = false;
    }
  } else {
    player.grounded = false;
  }

  if (player.y > WORLD.height + 80) {
    startRewind();
  }

  if (game.messageTimer > 0) {
    game.messageTimer = Math.max(0, game.messageTimer - dt);
    if (game.messageTimer === 0) {
      setMessage(`Checkpoint ${String(checkpoint.index).padStart(2, "0")} · Keep going.`);
    }
  }
}

function drawBackground() {
  const sky = context.createLinearGradient(0, 0, 0, WORLD.height);
  sky.addColorStop(0, "#14251d");
  sky.addColorStop(0.65, "#253b2d");
  sky.addColorStop(1, "#304631");
  context.fillStyle = sky;
  context.fillRect(0, 0, WORLD.width, WORLD.height);

  const glow = context.createRadialGradient(740, 128, 12, 740, 128, 340);
  glow.addColorStop(0, "rgba(227, 192, 119, 0.20)");
  glow.addColorStop(1, "rgba(227, 192, 119, 0)");
  context.fillStyle = glow;
  context.fillRect(340, 0, 620, 400);

  context.strokeStyle = "rgba(221, 231, 207, 0.055)";
  context.lineWidth = 1;
  context.beginPath();
  for (let x = 20; x < WORLD.width; x += 40) {
    context.moveTo(x, 0);
    context.lineTo(x, WORLD.height);
  }
  for (let y = 20; y < WORLD.height; y += 40) {
    context.moveTo(0, y);
    context.lineTo(WORLD.width, y);
  }
  context.stroke();

  context.fillStyle = "#e9c77e";
  context.beginPath();
  context.arc(744, 128, 28, 0, Math.PI * 2);
  context.fill();

  context.strokeStyle = "rgba(233, 199, 126, 0.24)";
  context.lineWidth = 1;
  for (let i = 0; i < 12; i += 1) {
    const angle = (Math.PI * 2 * i) / 12;
    context.beginPath();
    context.moveTo(744 + Math.cos(angle) * 38, 128 + Math.sin(angle) * 38);
    context.lineTo(744 + Math.cos(angle) * 54, 128 + Math.sin(angle) * 54);
    context.stroke();
  }

  context.fillStyle = "rgba(10, 23, 16, 0.34)";
  context.beginPath();
  context.moveTo(0, 386);
  context.lineTo(135, 287);
  context.lineTo(265, 387);
  context.lineTo(410, 292);
  context.lineTo(584, 388);
  context.lineTo(744, 282);
  context.lineTo(960, 400);
  context.lineTo(960, 540);
  context.lineTo(0, 540);
  context.fill();
}

function drawPlatforms() {
  for (const platform of platforms) {
    context.fillStyle = platform.goal ? "#c8a966" : "#769a69";
    context.fillRect(platform.x, platform.y, platform.width, 9);
    context.fillStyle = platform.goal ? "#586344" : "#354f3b";
    context.fillRect(platform.x, platform.y + 9, platform.width, 25);
    context.fillStyle = "rgba(237, 232, 198, 0.14)";
    context.fillRect(platform.x + 8, platform.y + 16, Math.max(8, platform.width * 0.24), 2);
    context.fillRect(platform.x + platform.width * 0.64, platform.y + 25, Math.max(8, platform.width * 0.16), 2);

    if (platform.checkpoint > 0 || platform.goal) {
      context.fillStyle = platform.goal ? "#f0d48f" : "#add4a2";
      context.beginPath();
      context.arc(platform.x + platform.width / 2, platform.y - 7, 3, 0, Math.PI * 2);
      context.fill();
    }
  }
}

function drawPlayer() {
  const centerX = player.x + player.width / 2;
  const centerY = player.y + player.height / 2;
  const isRewinding = game.phase === "rewinding";

  if (isRewinding && game.rewindPath.length > 1) {
    context.beginPath();
    context.moveTo(centerX, centerY);
    for (let i = 0; i < game.rewindPath.length; i += 5) {
      const point = game.rewindPath[i];
      context.lineTo(point.x + player.width / 2, point.y + player.height / 2);
    }
    context.strokeStyle = "rgba(176, 224, 179, 0.42)";
    context.lineWidth = 2;
    context.setLineDash([4, 7]);
    context.stroke();
    context.setLineDash([]);
  }

  context.fillStyle = "rgba(6, 14, 10, 0.24)";
  context.beginPath();
  context.ellipse(centerX, player.y + player.height + 4, 18, 5, 0, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = isRewinding ? "#b3e5b3" : "#e2d7b4";
  context.beginPath();
  context.roundRect(player.x, player.y, player.width, player.height, 7);
  context.fill();
  context.fillStyle = "#304b37";
  context.fillRect(player.x + 7, player.y + 12, 4, 4);
  context.fillRect(player.x + 17, player.y + 12, 4, 4);
  context.fillStyle = "rgba(48, 75, 55, 0.35)";
  context.fillRect(player.x + 6, player.y + 30, 14, 3);
}

function drawOverlay() {
  if (game.phase === "rewinding") {
    context.fillStyle = "rgba(203, 231, 192, 0.82)";
    context.font = "500 12px monospace";
    context.textAlign = "center";
    context.fillText("↶  REWINDING", WORLD.width / 2, 48);
  }

  if (game.phase === "won") {
    context.fillStyle = "rgba(10, 22, 15, 0.64)";
    context.fillRect(0, 0, WORLD.width, WORLD.height);
    context.textAlign = "center";
    context.fillStyle = "#e7d49e";
    context.font = "500 13px monospace";
    context.fillText("THE HELIOSTAT IS ALIGNED", WORLD.width / 2, 230);
    context.fillStyle = "#f0eee3";
    context.font = "500 36px sans-serif";
    context.fillText("A good place to pause.", WORLD.width / 2, 278);
    context.fillStyle = "rgba(240, 238, 227, 0.72)";
    context.font = "13px sans-serif";
    context.fillText("Restart whenever you're ready.", WORLD.width / 2, 308);
  }
}

function render() {
  context.clearRect(0, 0, WORLD.width, WORLD.height);
  drawBackground();
  drawPlatforms();
  drawPlayer();
  drawOverlay();
}

function frame(timestamp) {
  const dt = Math.min((timestamp - lastFrame) / 1000, 0.05);
  lastFrame = timestamp;
  update(dt);
  render();
  window.requestAnimationFrame(frame);
}

function setControl(control, pressed) {
  if (control === "jump") {
    if (pressed) keys.jump = true;
    return;
  }
  keys[control] = pressed;
}

function handleKeyDown(event) {
  const key = event.key.toLowerCase();
  const controls = ["arrowleft", "arrowright", "arrowup", " ", "a", "d", "w"];
  if (controls.includes(key)) event.preventDefault();

  if (key === "arrowleft" || key === "a") setControl("left", true);
  if (key === "arrowright" || key === "d") setControl("right", true);
  if ((key === "arrowup" || key === " " || key === "w") && !event.repeat) {
    setControl("jump", true);
  }
}

function handleKeyUp(event) {
  const key = event.key.toLowerCase();
  if (key === "arrowleft" || key === "a") setControl("left", false);
  if (key === "arrowright" || key === "d") setControl("right", false);
}

function releaseControls() {
  keys.left = false;
  keys.right = false;
  keys.jump = false;
}

window.addEventListener("resize", resizeCanvas);
window.addEventListener("keydown", handleKeyDown);
window.addEventListener("keyup", handleKeyUp);
window.addEventListener("blur", releaseControls);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) releaseControls();
});
restartButton.addEventListener("click", resetGame);

document.querySelectorAll("[data-control]").forEach((button) => {
  const control = button.dataset.control;
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    setControl(control, true);
  });
  button.addEventListener("pointerup", () => setControl(control, false));
  button.addEventListener("pointercancel", () => setControl(control, false));
  button.addEventListener("lostpointercapture", () => setControl(control, false));
});

resizeCanvas();
window.requestAnimationFrame(frame);
