const canvas = document.querySelector("#game");
const context = canvas.getContext("2d");
const statusElement = document.querySelector("#status");
const restartButton = document.querySelector("#restart");
const nextLevelButton = document.querySelector("#next-level");
const endContinueButton = document.querySelector("#end-continue");
const endRestartButton = document.querySelector("#end-restart");
const endOverlayElement = document.querySelector("#end-overlay");
const endKickerElement = document.querySelector("#end-kicker");
const endTitleElement = document.querySelector("#end-title");
const endMessageElement = document.querySelector("#end-message");
const endSummaryElement = document.querySelector("#end-summary");
const levelNoteElement = document.querySelector("#level-note");
const levelTitleElement = document.querySelector("#level-title");
const livesStatusElement = document.querySelector("#lives-status");
const levelSelectorElement = document.querySelector("#level-select");
const progressNoticeElement = document.querySelector("#progress-notice");
const pauseButton = document.querySelector("#pause");
const pauseIconElement = document.querySelector("#pause-icon");
const pauseLabelElement = document.querySelector("#pause-label");
const pauseOverlayElement = document.querySelector("#pause-overlay");
const resumeButton = document.querySelector("#resume-game");
const restartPausedButton = document.querySelector("#restart-paused");

const WORLD = { width: 960, height: 540 };
const spotlightCanvas = document.createElement("canvas");
spotlightCanvas.width = WORLD.width;
spotlightCanvas.height = WORLD.height;
const spotlightContext = spotlightCanvas.getContext("2d");
const backgroundCanvas = document.createElement("canvas");
backgroundCanvas.width = WORLD.width;
backgroundCanvas.height = WORLD.height;
const backgroundContext = backgroundCanvas.getContext("2d");
const gridCanvas = document.createElement("canvas");
gridCanvas.width = WORLD.width;
gridCanvas.height = WORLD.height;
const gridContext = gridCanvas.getContext("2d");
const terrainCanvas = document.createElement("canvas");
terrainCanvas.width = WORLD.width;
terrainCanvas.height = WORLD.height;
const terrainContext = terrainCanvas.getContext("2d");
const SUN = { x: 744, y: 128 };
const SUN_CYCLE_SECONDS = 80;
const SUN_SWAY_X = 42;
const SUN_SWAY_Y = 18;
const RECEIVER = { x: 892, y: 220, radius: 20 };
const MIRROR_STEP = Math.PI / 8;
const BEAM_RADIUS = 16;
const COLLECTOR_CHARGE_SECONDS = 4;
const SWITCH_SCORE = 100;
const COLLECTOR_SCORE = 150;
const LEVEL_SCORE = 500;
const MAX_LIVES = 3;
const CLOUDS = [
  { x: 90, y: 76, width: 82, speed: 4, phase: 0 },
  { x: 410, y: 116, width: 66, speed: 2.8, phase: 1.7 },
  { x: 720, y: 90, width: 94, speed: 3.4, phase: 3.2 },
];
const sunlightCollectors = [
  { offset: -16, tilt: -0.22, minimumLight: 0.3, phase: 0.4, charge: 0 },
  { offset: 0, tilt: 0, minimumLight: 0.3, phase: 1.8, charge: 0 },
  { offset: 16, tilt: 0.22, minimumLight: 0.3, phase: 3.1, charge: 0 },
];
const platforms = [
  { x: 0, y: 450, width: 295, checkpoint: 0, mirror: { offset: 228, scale: 0.84, phase: 0.3, angleStep: 0, targetStep: 15 } },
  { x: 375, y: 382, width: 170, checkpoint: 1, mirror: { offset: 132, scale: 0.78, phase: 1.7, angleStep: 0, targetStep: 15 } },
  { x: 620, y: 312, width: 145, checkpoint: 2, mirror: { offset: 108, scale: 0.9, phase: 2.8, angleStep: 0, targetStep: 15 } },
  { x: 825, y: 235, width: 135, checkpoint: 3, goal: true },
];
const mirrorPlatforms = platforms.filter((platform) => platform.mirror);
const goalPlatform = platforms.find((platform) => platform.goal);
const puzzleSwitches = [
  { x: 100, y: 450, activated: false },
  { x: 420, y: 382, activated: false },
];
const exitGate = { x: 922, progress: 0 };
const counterweights = [
  { anchorX: 335, anchorY: 205, length: 145, radius: 20, swing: 0.46, speed: 0.88, phase: 0.2, cracks: 1, hitUntil: 0, broken: false, brokenAt: 0 },
  { anchorX: 582, anchorY: 180, length: 110, radius: 20, swing: 0.5, speed: 1.04, phase: 1.9, cracks: 1, hitUntil: 0, broken: false, brokenAt: 0 },
  { anchorX: 795, anchorY: 65, length: 120, radius: 19, swing: 0.45, speed: 0.76, phase: 3.1, cracks: 1, hitUntil: 0, broken: false, brokenAt: 0 },
];
const baseCounterweightSpeeds = counterweights.map((counterweight) => counterweight.speed);
const LEVELS = [
  {
    title: "First Light",
    description: "Set two jade switches in either order; watch the sun drift, then reach the exit.",
    startMessage: "Level 1: Set both jade switches and watch the moving sun.",
    switches: [{ x: 100, y: 450 }, { x: 420, y: 382 }],
    mirrorTargets: [15, 15, 15],
    counterweightSpeed: 1,
    switchSequence: null,
    lightRequirement: "none",
  },
  {
    title: "The Ordered Court",
    description: "Follow the glowing switch sequence and align mirrors as the sun moves.",
    startMessage: "Level 2: Follow the sequence and track the moving sunlight.",
    switches: [{ x: 100, y: 450 }, { x: 420, y: 382 }, { x: 690, y: 312 }],
    mirrorTargets: [3, 9, 5],
    counterweightSpeed: 1.12,
    switchSequence: [1, 0, 2],
    lightRequirement: "receiver",
  },
  {
    title: "The Jade Constellation",
    description: "Solve the four-switch sequence and charge every collector as the sun shifts.",
    startMessage: "Level 3: Follow the sequence; time the sunlight across all collectors.",
    switches: [{ x: 100, y: 450 }, { x: 420, y: 382 }, { x: 690, y: 312 }, { x: 852, y: 235 }],
    mirrorTargets: [11, 4, 8],
    counterweightSpeed: 1.24,
    switchSequence: [0, 2, 1, 3],
    lightRequirement: "collectors",
  },
];
const PROGRESS_STORAGE_KEY = "jade-heliostat-progress-v1";
const keys = { left: false, right: false, jump: false, run: false, interact: false };
const PREVENT_DEFAULT_KEYS = new Set([
  "arrowleft", "arrowright", "arrowup", " ", "a", "d", "w", "shift",
  "e", "q", "f", "enter", "p", "escape", "r",
]);
const player = {
  x: 76, y: 410, width: 26, height: 40, vx: 0, vy: 0, grounded: true, facing: 1,
};
const checkpoint = { x: player.x, y: player.y, index: 0 };
const game = {
  phase: "playing",
  levelIndex: 0,
  switchSequenceIndex: 0,
  score: 0,
  runTime: 0,
  lives: MAX_LIVES,
  endReason: "",
  completedLevels: 0,
  levelCompleted: false,
  elapsed: 0,
  message: "Reach the sunlit platform.",
  messageTimer: 0,
  jumpTrail: [],
  rewindPath: [],
  rewindElapsed: 0,
  pausedPhase: null,
};
const progression = loadProgress();

function getSolarPhase() {
  return (game.elapsed % SUN_CYCLE_SECONDS) / SUN_CYCLE_SECONDS * Math.PI * 2;
}

function getSunPosition() {
  const phase = getSolarPhase();
  return {
    x: SUN.x + Math.sin(phase) * SUN_SWAY_X,
    y: SUN.y + (1 - Math.cos(phase)) * SUN_SWAY_Y,
  };
}

function getMirrorCenter(platform) {
  return {
    x: platform.x + platform.mirror.offset,
    y: platform.y - 30 * platform.mirror.scale,
  };
}

function configureMirrorMounts() {
  const mirrors = mirrorPlatforms;
  let source = SUN;

  for (let i = 0; i < mirrors.length; i += 1) {
    const platform = mirrors[i];
    const origin = getMirrorCenter(platform);
    const target = i + 1 < mirrors.length ? getMirrorCenter(mirrors[i + 1]) : RECEIVER;
    const sourceAngle = Math.atan2(source.y - origin.y, source.x - origin.x);
    const targetAngle = Math.atan2(target.y - origin.y, target.x - origin.x);
    const normalAngle = Math.atan2(
      Math.sin(sourceAngle) + Math.sin(targetAngle),
      Math.cos(sourceAngle) + Math.cos(targetAngle),
    );
    const mountAngle = normalAngle - platform.mirror.targetStep * MIRROR_STEP;
    platform.mirror.mountAngle = Math.atan2(Math.sin(mountAngle), Math.cos(mountAngle));
    source = origin;
  }
}

configureMirrorMounts();

let pixelRatio = 1;
let lastFrame = 0;
let audioContext = null;
let focusBeforePause = null;
let currentLight = null;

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

function loadProgress() {
  try {
    const savedProgress = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (savedProgress === null) return { completedLevels: [] };

    const parsedProgress = JSON.parse(savedProgress);
    if (!parsedProgress || !Array.isArray(parsedProgress.completedLevels)) {
      throw new TypeError("Saved puzzle progress has an invalid format.");
    }

    const savedCompletions = new Set(
      parsedProgress.completedLevels.filter(
        (levelIndex) => Number.isInteger(levelIndex) && levelIndex >= 0 && levelIndex < LEVELS.length,
      ),
    );
    const completedLevels = [];
    for (let levelIndex = 0; levelIndex < LEVELS.length; levelIndex += 1) {
      if (!savedCompletions.has(levelIndex)) break;
      completedLevels.push(levelIndex);
    }
    return { completedLevels };
  } catch (error) {
    console.error("Unable to read saved puzzle progress.", error);
    progressNoticeElement.hidden = false;
    progressNoticeElement.textContent = "Saved progress couldn't be read; level unlocks are session-only.";
    return { completedLevels: [] };
  }
}

function saveProgress() {
  try {
    window.localStorage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({ completedLevels: progression.completedLevels }),
    );
    progressNoticeElement.hidden = true;
    progressNoticeElement.textContent = "";
  } catch (error) {
    console.error("Unable to save puzzle progress.", error);
    progressNoticeElement.hidden = false;
    progressNoticeElement.textContent = "Progress couldn't be saved; level unlocks are session-only.";
  }
}

function getUnlockedLevel() {
  let unlockedLevel = 0;
  while (
    unlockedLevel < LEVELS.length - 1
    && progression.completedLevels.includes(unlockedLevel)
  ) {
    unlockedLevel += 1;
  }
  return unlockedLevel;
}

function renderLevelSelector() {
  levelSelectorElement.replaceChildren();
  for (let levelIndex = 0; levelIndex < LEVELS.length; levelIndex += 1) {
    const level = LEVELS[levelIndex];
    const locked = levelIndex > getUnlockedLevel();
    const completed = progression.completedLevels.includes(levelIndex);
    const button = document.createElement("button");
    const heading = document.createElement("span");
    const status = document.createElement("span");
    const stateLabel = completed
      ? "Complete"
      : locked
        ? "Locked"
        : levelIndex === game.levelIndex
          ? "In progress"
          : "Unlocked";

    button.type = "button";
    button.className = "level-button";
    button.disabled = locked;
    button.classList.toggle("is-current", levelIndex === game.levelIndex);
    button.setAttribute("aria-label", `Level ${levelIndex + 1}: ${level.title} — ${stateLabel}`);
    if (levelIndex === game.levelIndex) button.setAttribute("aria-current", "step");
    heading.className = "level-button-heading";
    heading.textContent = `0${levelIndex + 1} · ${level.title}`;
    status.className = "level-button-status";
    status.textContent = stateLabel;
    button.append(heading, status);
    button.addEventListener("click", () => {
      unlockAudio();
      startLevel(levelIndex, true);
    });
    levelSelectorElement.append(button);
  }
}

function unlockAudio() {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) return;
  if (!audioContext) audioContext = new AudioContextConstructor();
  if (audioContext.state === "suspended") {
    audioContext.resume().catch((error) => console.error("Audio context could not resume.", error));
  }
}

function playTone(startFrequency, endFrequency, duration, waveform, volume, delay = 0) {
  if (!audioContext) return;
  const startTime = audioContext.currentTime + delay;
  const oscillator = audioContext.createOscillator();
  const envelope = audioContext.createGain();
  oscillator.type = waveform;
  oscillator.frequency.setValueAtTime(startFrequency, startTime);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), startTime + duration);
  envelope.gain.setValueAtTime(0.0001, startTime);
  envelope.gain.exponentialRampToValueAtTime(volume, startTime + 0.015);
  envelope.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  oscillator.connect(envelope);
  envelope.connect(audioContext.destination);
  oscillator.onended = () => {
    oscillator.disconnect();
    envelope.disconnect();
  };
  oscillator.start(startTime);
  oscillator.stop(startTime + duration + 0.02);
}

function playSound(effect) {
  if (!audioContext) return;
  if (effect === "jump") {
    playTone(250, 380, 0.12, "triangle", 0.025);
  } else if (effect === "mirror") {
    playTone(470, 760, 0.16, "sine", 0.018);
  } else if (effect === "switch-on") {
    playTone(360, 500, 0.14, "triangle", 0.025);
    playTone(520, 720, 0.18, "sine", 0.02, 0.08);
  } else if (effect === "switch-off") {
    playTone(460, 300, 0.16, "triangle", 0.02);
  } else if (effect === "wrong") {
    playTone(210, 125, 0.2, "triangle", 0.025);
  } else if (effect === "collector") {
    playTone(620, 920, 0.28, "sine", 0.028);
    playTone(780, 1040, 0.24, "triangle", 0.014, 0.08);
  } else if (effect === "impact") {
    playTone(125, 58, 0.22, "triangle", 0.04);
  } else if (effect === "rewind") {
    playTone(560, 190, 0.34, "sine", 0.022);
  } else if (effect === "gate") {
    playTone(260, 440, 0.38, "triangle", 0.025);
    playTone(440, 660, 0.32, "sine", 0.018, 0.12);
  } else if (effect === "complete") {
    playTone(523, 523, 0.2, "sine", 0.026);
    playTone(659, 659, 0.22, "sine", 0.026, 0.12);
    playTone(784, 784, 0.34, "sine", 0.03, 0.24);
  } else if (effect === "game-over") {
    playTone(300, 120, 0.48, "triangle", 0.035);
    playTone(150, 72, 0.62, "sine", 0.024, 0.18);
  }
}

function startLevel(levelIndex, resetRun = levelIndex === 0) {
  if (!Number.isInteger(levelIndex) || levelIndex < 0 || levelIndex >= LEVELS.length) {
    throw new RangeError(`Unknown level index: ${levelIndex}`);
  }
  if (levelIndex > getUnlockedLevel()) {
    setMessage("Complete the previous level to unlock this puzzle.", 2.2);
    return;
  }
  const leftEndScreen = game.phase === "won" || game.phase === "gameover";
  const level = LEVELS[levelIndex];
  if (resetRun) {
    game.score = 0;
    game.runTime = 0;
    game.lives = MAX_LIVES;
    game.completedLevels = 0;
  }
  game.levelIndex = levelIndex;
  game.switchSequenceIndex = 0;
  game.levelCompleted = false;
  game.endReason = "";
  game.phase = "playing";
  game.pausedPhase = null;
  game.elapsed = 0;
  game.messageTimer = 0;
  game.jumpTrail = [];
  game.rewindPath = [];
  game.rewindElapsed = 0;

  player.x = 76;
  player.y = 410;
  player.vx = 0;
  player.vy = 0;
  player.grounded = true;
  player.facing = 1;
  checkpoint.x = player.x;
  checkpoint.y = player.y;
  checkpoint.index = 0;
  let mirrorIndex = 0;
  for (const platform of platforms) {
    if (!platform.mirror) continue;
    platform.mirror.angleStep = 0;
    platform.mirror.targetStep = level.mirrorTargets[mirrorIndex];
    mirrorIndex += 1;
  }
  configureMirrorMounts();
  for (let i = 0; i < counterweights.length; i += 1) {
    const counterweight = counterweights[i];
    counterweight.cracks = 1;
    counterweight.hitUntil = 0;
    counterweight.broken = false;
    counterweight.brokenAt = 0;
    counterweight.speed = baseCounterweightSpeeds[i] * level.counterweightSpeed;
  }
  for (const collector of sunlightCollectors) {
    collector.charge = 0;
    collector.scoreAwarded = false;
  }
  puzzleSwitches.splice(
    0,
    puzzleSwitches.length,
    ...level.switches.map((puzzleSwitch) => ({
      ...puzzleSwitch,
      activated: false,
      scoreAwarded: false,
    })),
  );
  exitGate.progress = 0;
  levelTitleElement.textContent = level.title;
  levelNoteElement.textContent = level.description;
  nextLevelButton.hidden = true;
  syncPauseControls();
  syncEndScreen();
  syncLivesStatus();
  renderLevelSelector();
  if (leftEndScreen) levelSelectorElement.querySelectorAll("button")[levelIndex].focus();
  setMessage(level.startMessage);
  releaseControls();
}

function resetGame() {
  const wasPaused = game.phase === "paused";
  const wasEnded = game.phase === "won" || game.phase === "gameover";
  focusBeforePause = null;
  startLevel(0);
  if (wasPaused || wasEnded) restartButton.focus();
}

function syncPauseControls() {
  const paused = game.phase === "paused";
  pauseButton.hidden = game.phase === "won" || game.phase === "gameover";
  pauseButton.setAttribute("aria-label", paused ? "Resume game" : "Pause game");
  pauseButton.setAttribute("aria-pressed", String(paused));
  pauseIconElement.textContent = paused ? "▶" : "Ⅱ";
  pauseLabelElement.textContent = paused ? "Resume" : "Pause";
  pauseOverlayElement.hidden = !paused;
}

function syncLivesStatus() {
  livesStatusElement.textContent = `LIVES ${game.lives}/${MAX_LIVES}`;
}

function syncEndScreen() {
  const victory = game.phase === "won";
  const gameOver = game.phase === "gameover";
  const visible = victory || gameOver;
  endOverlayElement.hidden = !visible;
  if (!visible) return;

  const finalVictory = victory && game.levelIndex === LEVELS.length - 1;
  const canContinue = victory && game.levelIndex < getUnlockedLevel();
  endKickerElement.textContent = gameOver
    ? "RUN OVER"
    : finalVictory
      ? "ALL PUZZLE COURTS RESTORED"
      : `LEVEL ${game.levelIndex + 1} COMPLETE`;
  endTitleElement.textContent = gameOver
    ? "Game over"
    : finalVictory
      ? "Victory"
      : `${getCurrentLevel().title} complete`;
  endMessageElement.textContent = gameOver
    ? `${game.endReason}. All ${MAX_LIVES} lives have been spent.`
    : finalVictory
      ? "You restored every court. The garden is yours to revisit."
      : "Puzzle solved. Your progress is saved; the next court is ready.";
  endSummaryElement.textContent =
    `SCORE ${String(game.score).padStart(6, "0")} · TIME ${formatTime(game.runTime)} · LIVES ${game.lives}/${MAX_LIVES}`;
  endContinueButton.hidden = !canContinue;
  if (canContinue) endContinueButton.textContent = `Continue to ${LEVELS[game.levelIndex + 1].title}`;
  (canContinue ? endContinueButton : endRestartButton).focus();
}

function pauseGame() {
  if (game.phase !== "playing" && game.phase !== "rewinding") return;
  game.pausedPhase = game.phase;
  game.phase = "paused";
  focusBeforePause = document.activeElement;
  releaseControls();
  syncPauseControls();
  resumeButton.focus();
}

function resumeGame() {
  if (game.phase !== "paused") return;
  game.phase = game.pausedPhase === "rewinding" ? "rewinding" : "playing";
  game.pausedPhase = null;
  syncPauseControls();
  const returnFocus = focusBeforePause;
  focusBeforePause = null;
  if (returnFocus && returnFocus !== document.body && returnFocus.isConnected) {
    returnFocus.focus();
  } else {
    pauseButton.focus();
  }
}

function togglePause() {
  if (game.phase === "paused") {
    resumeGame();
  } else {
    pauseGame();
  }
}

function jump() {
  if (!player.grounded || game.phase !== "playing") return;
  player.vy = -565;
  player.grounded = false;
  game.jumpTrail = [{ x: player.x, y: player.y }];
  playSound("jump");
}

function findNearbyMirror() {
  const playerX = player.x + player.width / 2;
  const playerY = player.y + player.height;
  let nearest = null;

  for (const platform of platforms) {
    if (!platform.mirror) continue;
    const mirrorX = platform.x + platform.mirror.offset;
    const distance = Math.hypot(playerX - mirrorX, playerY - platform.y);
    if (distance <= 76 && (!nearest || distance < nearest.distance)) {
      nearest = { mirror: platform.mirror, x: mirrorX, y: platform.y, distance };
    }
  }

  return nearest;
}

function alignedMirrorCount() {
  return traceLightPath().linked;
}

function mirrorCount() {
  return mirrorPlatforms.length;
}

function rotateMirror(mirror, direction) {
  if (game.phase !== "playing") return;
  mirror.angleStep = (mirror.angleStep + direction + 16) % 16;
  playSound("mirror");
  const light = traceLightPath();
  const ray = light.rays.find((item) => item.platform.mirror === mirror);
  const chargedCollectors = light.collectors.filter((collector) => collector.charged).length;
  setMessage(
    `${ray && ray.hit ? (ray.isReceiver ? "Receiver illuminated" : "Beam reached next tablet") : "Mirror turned"} · ${chargedCollectors}/${light.collectors.length} collectors charged.`,
    1.8,
  );
}

function rotateNearbyMirror(direction) {
  if (game.phase !== "playing") return;
  const nearby = findNearbyMirror();
  if (!nearby) {
    setMessage("Stand beside a jade tablet to turn it.", 1.6);
    return;
  }
  rotateMirror(nearby.mirror, direction);
}

function getMirrorOptics(platform, source, target, targetRadius) {
  const mirror = platform.mirror;
  const origin = getMirrorCenter(platform);
  const incomingVector = { x: origin.x - source.x, y: origin.y - source.y };
  const incomingLength = Math.hypot(incomingVector.x, incomingVector.y);
  const incoming = {
    x: incomingVector.x / incomingLength,
    y: incomingVector.y / incomingLength,
  };
  const normalAngle = mirror.mountAngle + mirror.angleStep * MIRROR_STEP;
  const normal = { x: Math.cos(normalAngle), y: Math.sin(normalAngle) };
  const projection = incoming.x * normal.x + incoming.y * normal.y;
  const direction = {
    x: incoming.x - 2 * projection * normal.x,
    y: incoming.y - 2 * projection * normal.y,
  };
  const targetVector = { x: target.x - origin.x, y: target.y - origin.y };
  const targetProjection = targetVector.x * direction.x + targetVector.y * direction.y;
  const targetOffsetSquared = targetVector.x ** 2 + targetVector.y ** 2;
  const perpendicularSquared = targetOffsetSquared - targetProjection ** 2;
  const hitDistance = targetProjection > 0
    && perpendicularSquared <= targetRadius ** 2
    ? targetProjection - Math.sqrt(Math.max(0, targetRadius ** 2 - perpendicularSquared))
    : null;
  const incidence = Math.abs(projection);
  const attenuation = Math.exp(-incomingLength / 8000);
  const reflectivity = 0.88 + 0.12 * incidence;
  const aperture = hitDistance === null
    ? 1
    : 0.85 + 0.15 * Math.max(0, 1 - perpendicularSquared / targetRadius ** 2);
  const energy = attenuation * reflectivity * aperture;

  return { origin, direction, targetProjection, hitDistance, energy };
}

function traceLightPath() {
  const rays = [];
  const sun = getSunPosition();
  let source = sun;
  let active = true;
  let linked = 0;

  for (let i = 0; i < mirrorPlatforms.length; i += 1) {
    const platform = mirrorPlatforms[i];
    const origin = getMirrorCenter(platform);
    const nextPlatform = mirrorPlatforms[i + 1];
    const target = nextPlatform ? getMirrorCenter(nextPlatform) : RECEIVER;
    const targetRadius = nextPlatform ? 22 * nextPlatform.mirror.scale : RECEIVER.radius;
    const sourceEnergy = i === 0 ? 1 : rays[i - 1].energy;

    if (!active) {
      rays.push({ platform, origin, active: false, hit: false, energy: 0 });
      continue;
    }

    const optics = getMirrorOptics(platform, source, target, targetRadius);
    const hit = optics.hitDistance !== null;
    rays.push({
      platform,
      source,
      origin,
      direction: optics.direction,
      targetProjection: optics.targetProjection,
      hitDistance: optics.hitDistance,
      energy: sourceEnergy * optics.energy,
      active: true,
      hit,
      isReceiver: !nextPlatform,
    });

    if (hit) {
      linked += 1;
      source = origin;
    } else {
      active = false;
    }
  }

  const finalRay = rays[rays.length - 1];
  const collectors = sunlightCollectors.map((collector) => {
    let intensity = 0;
    if (finalRay && finalRay.active) {
      const target = {
        x: RECEIVER.x + collector.offset,
        y: platforms[platforms.length - 1].y - 14,
      };
      const vector = { x: target.x - finalRay.origin.x, y: target.y - finalRay.origin.y };
      const projection = vector.x * finalRay.direction.x + vector.y * finalRay.direction.y;
      const perpendicularSquared = vector.x ** 2 + vector.y ** 2 - projection ** 2;
      const apertureRadius = 8;
      if (projection > 0 && perpendicularSquared <= (BEAM_RADIUS + apertureRadius) ** 2) {
        intensity = finalRay.energy * Math.exp(-perpendicularSquared / (2 * BEAM_RADIUS ** 2));
      }
    }

    return {
      intensity,
      sufficient: intensity >= collector.minimumLight,
      charge: collector.charge,
      charged: collector.charge >= 1,
    };
  });

  return { sun, rays, linked, receiverLit: Boolean(finalRay && finalRay.hit), collectors };
}

function updateCollectorCharge(light, dt) {
  let newlyCharged = 0;
  for (let i = 0; i < sunlightCollectors.length; i += 1) {
    const collector = sunlightCollectors[i];
    const reading = light.collectors[i];
    if (!reading.sufficient || collector.charge >= 1) continue;

    const rate = Math.min(reading.intensity / collector.minimumLight, 1.5);
    collector.charge = Math.min(1, collector.charge + (dt * rate) / COLLECTOR_CHARGE_SECONDS);
    if (collector.charge >= 1) {
      newlyCharged += 1;
      if (!collector.scoreAwarded) {
        game.score += COLLECTOR_SCORE;
        collector.scoreAwarded = true;
      }
    }
  }

  for (let i = 0; i < sunlightCollectors.length; i += 1) {
    light.collectors[i].charge = sunlightCollectors[i].charge;
    light.collectors[i].charged = sunlightCollectors[i].charge >= 1;
  }

  if (newlyCharged > 0 && game.phase === "playing") {
    playSound("collector");
    const chargedCount = sunlightCollectors.filter((collector) => collector.charge >= 1).length;
    setMessage(
      `Sunlight collector charged · +${newlyCharged * COLLECTOR_SCORE} · ${chargedCount}/${sunlightCollectors.length} complete.`,
      1.8,
    );
  }
}

function startRewind(message = "Rewinding your last jump…") {
  game.phase = "rewinding";
  game.rewindElapsed = 0;
  game.rewindPath = [...game.jumpTrail, { x: player.x, y: player.y }].reverse();
  playSound("rewind");
  setMessage(message);
}

function loseLife(reason) {
  if (game.phase !== "playing") return;
  game.lives = Math.max(0, game.lives - 1);
  game.endReason = reason;
  syncLivesStatus();

  if (game.lives === 0) {
    game.phase = "gameover";
    game.pausedPhase = null;
    player.vx = 0;
    player.vy = 0;
    nextLevelButton.hidden = true;
    syncPauseControls();
    releaseControls();
    playSound("game-over");
    setMessage(`Game over: ${reason}. Restart the run to try again.`);
    syncEndScreen();
    return;
  }

  startRewind(`${reason} · ${game.lives} lives remain. Rewinding…`);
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

function getCounterweightPosition(counterweight) {
  const angle = Math.sin(game.elapsed * counterweight.speed + counterweight.phase) * counterweight.swing;
  return {
    x: counterweight.anchorX + Math.sin(angle) * counterweight.length,
    y: counterweight.anchorY + Math.cos(angle) * counterweight.length,
  };
}

function checkCounterweightCollisions() {
  for (const counterweight of counterweights) {
    if (counterweight.broken || game.elapsed < counterweight.hitUntil) continue;

    const position = getCounterweightPosition(counterweight);
    const closestX = Math.max(player.x, Math.min(position.x, player.x + player.width));
    const closestY = Math.max(player.y, Math.min(position.y, player.y + player.height));
    const distanceX = position.x - closestX;
    const distanceY = position.y - closestY;
    if (distanceX * distanceX + distanceY * distanceY > counterweight.radius * counterweight.radius) continue;

    counterweight.cracks += 1;
    counterweight.hitUntil = game.elapsed + 1.2;
    playSound("impact");
    if (counterweight.cracks >= 3) {
      counterweight.broken = true;
      counterweight.brokenAt = game.elapsed;
    }

    loseLife(counterweight.broken ? "A counterweight shattered" : "A stone counterweight struck");
    return;
  }
}

function findNearbyPuzzleSwitch() {
  const playerX = player.x + player.width / 2;
  const playerY = player.y + player.height;
  return puzzleSwitches.find((puzzleSwitch) =>
    Math.hypot(playerX - puzzleSwitch.x, playerY - puzzleSwitch.y) <= 46,
  );
}

function getCurrentLevel() {
  return LEVELS[game.levelIndex];
}

function arePuzzleRequirementsMet(light) {
  const level = getCurrentLevel();
  const switchesComplete = level.switchSequence
    ? game.switchSequenceIndex === level.switchSequence.length
    : puzzleSwitches.every((puzzleSwitch) => puzzleSwitch.activated);
  if (!switchesComplete) return false;
  if (level.lightRequirement === "none") return true;
  const readings = light || traceLightPath();
  if (level.lightRequirement === "receiver") return readings.receiverLit;
  if (level.lightRequirement === "collectors") {
    return readings.collectors.every((collector) => collector.charged);
  }
  return true;
}

function getLevelProgress(light) {
  if (game.levelCompleted) return 1;
  const level = getCurrentLevel();
  const switchProgress = level.switchSequence
    ? game.switchSequenceIndex / puzzleSwitches.length
    : puzzleSwitches.filter((puzzleSwitch) => puzzleSwitch.activated).length / puzzleSwitches.length;
  let objectiveProgress = switchProgress;

  if (level.lightRequirement === "receiver") {
    objectiveProgress = (switchProgress + Number(light.receiverLit)) / 2;
  } else if (level.lightRequirement === "collectors") {
    const chargedProgress = light.collectors.filter((collector) => collector.charged).length
      / light.collectors.length;
    objectiveProgress = (switchProgress + chargedProgress) / 2;
  }

  return Math.min(1, objectiveProgress * 0.9 + exitGate.progress * 0.1);
}

function formatTime(seconds) {
  const wholeSeconds = Math.floor(seconds);
  const minutes = String(Math.floor(wholeSeconds / 60)).padStart(2, "0");
  const remainingSeconds = String(wholeSeconds % 60).padStart(2, "0");
  return `${minutes}:${remainingSeconds}`;
}

function toggleNearbyPuzzleSwitch() {
  if (game.phase !== "playing") return;
  const puzzleSwitch = findNearbyPuzzleSwitch();
  if (!puzzleSwitch) {
    setMessage("Move closer to a jade switch to use it.", 1.5);
    return;
  }

  const level = getCurrentLevel();
  const switchIndex = puzzleSwitches.indexOf(puzzleSwitch);
  let justScored = false;
  if (level.switchSequence) {
    if (puzzleSwitch.activated) {
      setMessage("That switch is latched. Follow the glowing plate.", 1.8);
      return;
    }

    if (switchIndex !== level.switchSequence[game.switchSequenceIndex]) {
      game.switchSequenceIndex = 0;
      for (const item of puzzleSwitches) item.activated = false;
      playSound("wrong");
      setMessage("Wrong order. The sequence reset to the glowing plate.", 2.2);
      return;
    }

    puzzleSwitch.activated = true;
    game.switchSequenceIndex += 1;
  } else {
    puzzleSwitch.activated = !puzzleSwitch.activated;
  }
  playSound(puzzleSwitch.activated ? "switch-on" : "switch-off");

  if (puzzleSwitch.activated && !puzzleSwitch.scoreAwarded) {
    game.score += SWITCH_SCORE;
    puzzleSwitch.scoreAwarded = true;
    justScored = true;
  }
  const scoreMessage = justScored ? ` · +${SWITCH_SCORE}` : "";
  const switchCount = level.switchSequence
    ? game.switchSequenceIndex
    : puzzleSwitches.filter((item) => item.activated).length;
  if (arePuzzleRequirementsMet(currentLight)) {
    setMessage(`Puzzle solved${scoreMessage}. The exit gate is opening.`, 2.2);
  } else if (switchCount === puzzleSwitches.length) {
    setMessage(
      level.lightRequirement === "receiver"
        ? `Switch sequence set${scoreMessage}. Align the mirrors to the receiver.`
        : `Switch sequence set${scoreMessage}. Charge every sunlight collector.`,
      2.2,
    );
  } else if (level.switchSequence) {
    setMessage(`Switch ${switchCount}/${puzzleSwitches.length} set${scoreMessage}. Follow the glowing plate.`, 2.2);
  } else if (puzzleSwitch.activated) {
    setMessage(`Switch set${scoreMessage}. Activate the other switch to open the gate.`, 2.2);
  } else {
    setMessage("Switch released. The exit gate needs both switches.", 2.2);
  }
}

function finishGame() {
  game.phase = "won";
  game.pausedPhase = null;
  player.vx = 0;
  syncPauseControls();
  playSound("complete");
  if (!game.levelCompleted) {
    game.levelCompleted = true;
    game.completedLevels += 1;
    game.score += LEVEL_SCORE;
  }
  if (!progression.completedLevels.includes(game.levelIndex)) {
    progression.completedLevels.push(game.levelIndex);
    progression.completedLevels.sort((first, second) => first - second);
  }
  saveProgress();
  renderLevelSelector();
  releaseControls();
  nextLevelButton.hidden = game.levelIndex >= getUnlockedLevel();
  setMessage(
    game.levelIndex === LEVELS.length - 1
      ? `All three puzzle courts are complete · +${LEVEL_SCORE}.`
      : `${getCurrentLevel().title} complete · +${LEVEL_SCORE}. Continue to the next level.`,
    0,
  );
  syncEndScreen();
}

function update(dt) {
  if (game.phase === "paused" || game.phase === "gameover") return currentLight;
  game.elapsed += dt;
  if (game.phase !== "won") game.runTime += dt;
  currentLight = traceLightPath();
  if (game.phase !== "won") updateCollectorCharge(currentLight, dt);
  const gateTarget = arePuzzleRequirementsMet(currentLight) ? 1 : 0;
  const previousGateProgress = exitGate.progress;
  exitGate.progress += (gateTarget - exitGate.progress) * Math.min(1, dt * 3);
  if (previousGateProgress < 0.98 && exitGate.progress >= 0.98) playSound("gate");

  if (keys.interact) {
    keys.interact = false;
    if (game.phase === "playing") toggleNearbyPuzzleSwitch();
  }

  if (game.phase === "rewinding") {
    updateRewind(dt);
    return currentLight;
  }
  if (game.phase === "won") return currentLight;

  if (keys.jump) {
    jump();
    keys.jump = false;
  }

  const direction = Number(keys.right) - Number(keys.left);
  if (direction !== 0) player.facing = direction;
  player.vx = direction * (keys.run ? 360 : 250);

  const previousBottom = player.y + player.height;
  const maxX = WORLD.width - player.width;
  player.x = Math.max(0, Math.min(maxX, player.x + player.vx * dt));
  if ((player.x === 0 && player.vx < 0) || (player.x === maxX && player.vx > 0)) {
    player.vx = 0;
  }
  player.vy += 1450 * dt;
  player.y += player.vy * dt;
  if (player.y < 0) {
    player.y = 0;
    player.vy = Math.max(0, player.vy);
  }

  if (!player.grounded) {
    game.jumpTrail.push({ x: player.x, y: player.y });
  }

  if (player.vy >= 0) {
    let platform = null;
    for (const candidate of platforms) {
      if (
        previousBottom <= candidate.y
        && player.y + player.height >= candidate.y
        && player.x + player.width > candidate.x
        && player.x < candidate.x + candidate.width
      ) {
        platform = candidate;
        break;
      }
    }

    if (platform) {
      const reachedNewCheckpoint = platform.checkpoint > checkpoint.index;
      player.y = platform.y - player.height;
      player.vy = 0;
      player.grounded = true;
      game.jumpTrail = [];

      if (platform.goal) {
        setMessage(
          exitGate.progress >= 0.98
            ? "The exit is open. Step through the gate."
            : "The exit is sealed. Activate both jade switches.",
          2.2,
        );
      } else {
        checkpoint.x = player.x;
        checkpoint.y = player.y;
        checkpoint.index = platform.checkpoint;
      }

      if (!platform.goal && reachedNewCheckpoint) {
        setMessage(`Checkpoint ${String(platform.checkpoint).padStart(2, "0")} reached.`, 1.8);
      }
    } else {
      player.grounded = false;
    }
  } else {
    player.grounded = false;
  }

  checkCounterweightCollisions();
  if (game.phase === "rewinding" || game.phase === "gameover") return currentLight;

  if (player.y > WORLD.height + 80) {
    loseLife("You fell from the terrace");
    if (game.phase === "rewinding" || game.phase === "gameover") return currentLight;
  }

  if (
    game.phase === "playing"
    && exitGate.progress >= 0.98
    && player.grounded
    && player.y + player.height === goalPlatform.y
    && player.x + player.width >= exitGate.x
  ) {
    finishGame();
  }

  if (game.messageTimer > 0) {
    game.messageTimer = Math.max(0, game.messageTimer - dt);
    if (game.messageTimer === 0) {
      setMessage(`Checkpoint ${String(checkpoint.index).padStart(2, "0")} · Keep going.`);
    }
  }
  return currentLight;
}

function cacheStaticBackground() {
  const sky = backgroundContext.createLinearGradient(0, 0, 0, WORLD.height);
  sky.addColorStop(0, "#14251d");
  sky.addColorStop(0.65, "#253b2d");
  sky.addColorStop(1, "#304631");
  backgroundContext.fillStyle = sky;
  backgroundContext.fillRect(0, 0, WORLD.width, WORLD.height);

  gridContext.strokeStyle = "rgba(221, 231, 207, 0.055)";
  gridContext.lineWidth = 1;
  gridContext.beginPath();
  for (let x = 20; x < WORLD.width; x += 40) {
    gridContext.moveTo(x, 0);
    gridContext.lineTo(x, WORLD.height);
  }
  for (let y = 20; y < WORLD.height; y += 40) {
    gridContext.moveTo(0, y);
    gridContext.lineTo(WORLD.width, y);
  }
  gridContext.stroke();

  terrainContext.fillStyle = "rgba(10, 23, 16, 0.34)";
  terrainContext.beginPath();
  terrainContext.moveTo(0, 386);
  terrainContext.lineTo(135, 287);
  terrainContext.lineTo(265, 387);
  terrainContext.lineTo(410, 292);
  terrainContext.lineTo(584, 388);
  terrainContext.lineTo(744, 282);
  terrainContext.lineTo(960, 400);
  terrainContext.lineTo(960, 540);
  terrainContext.lineTo(0, 540);
  terrainContext.fill();
}

function drawBackground(sun) {
  context.drawImage(backgroundCanvas, 0, 0);
  const glow = context.createRadialGradient(sun.x, sun.y, 12, sun.x, sun.y, 340);
  glow.addColorStop(0, "rgba(227, 192, 119, 0.20)");
  glow.addColorStop(1, "rgba(227, 192, 119, 0)");
  context.fillStyle = glow;
  context.fillRect(0, 0, WORLD.width, 400);

  drawDriftingClouds();
  context.drawImage(gridCanvas, 0, 0);

  context.fillStyle = "#e9c77e";
  context.beginPath();
  context.arc(sun.x, sun.y, 28, 0, Math.PI * 2);
  context.fill();

  context.strokeStyle = "rgba(233, 199, 126, 0.24)";
  context.lineWidth = 1;
  for (let i = 0; i < 12; i += 1) {
    const angle = (Math.PI * 2 * i) / 12;
    context.beginPath();
    context.moveTo(sun.x + Math.cos(angle) * 38, sun.y + Math.sin(angle) * 38);
    context.lineTo(sun.x + Math.cos(angle) * 54, sun.y + Math.sin(angle) * 54);
    context.stroke();
  }

  context.drawImage(terrainCanvas, 0, 0);
  drawFloatingPollen();
}

function drawDriftingClouds() {
  context.save();
  context.fillStyle = "rgba(211, 221, 201, 0.075)";
  for (const cloud of CLOUDS) {
    const span = WORLD.width + cloud.width * 2;
    const x = ((cloud.x + game.elapsed * cloud.speed) % span + span) % span - cloud.width;
    const y = cloud.y + Math.sin(game.elapsed * 0.22 + cloud.phase) * 3;
    context.beginPath();
    context.ellipse(x, y, cloud.width * 0.34, 5, 0, 0, Math.PI * 2);
    context.ellipse(x + cloud.width * 0.3, y - 4, cloud.width * 0.28, 7, 0, 0, Math.PI * 2);
    context.ellipse(x + cloud.width * 0.58, y, cloud.width * 0.36, 5, 0, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

function drawFloatingPollen() {
  for (let i = 0; i < 24; i += 1) {
    const x = (i * 53 + game.elapsed * (4 + (i % 4) * 2)) % WORLD.width;
    const baseY = 48 + (i * 79) % 340;
    const y = baseY + Math.sin(game.elapsed * 0.7 + i * 1.9) * 7;
    const alpha = 0.12 + ((Math.sin(game.elapsed * 1.1 + i) + 1) / 2) * 0.22;
    context.fillStyle = `rgba(239, 218, 154, ${alpha})`;
    context.beginPath();
    context.arc(x, y, 0.8 + (i % 3) * 0.3, 0, Math.PI * 2);
    context.fill();
  }
}

function drawSwayingReeds(platform, platformIndex) {
  context.save();
  context.lineWidth = 1.4;
  context.lineCap = "round";
  context.strokeStyle = "rgba(153, 183, 117, 0.8)";
  for (let side = 0; side < 2; side += 1) {
    const baseX = side === 0 ? platform.x + 13 : platform.x + platform.width - 13;
    for (let blade = 0; blade < 3; blade += 1) {
      const phase = game.elapsed * 1.35 + platformIndex * 1.7 + side * 2 + blade * 0.8;
      const sway = Math.sin(phase) * 3.2;
      const height = 9 + (blade % 2) * 4;
      context.beginPath();
      context.moveTo(baseX, platform.y);
      context.quadraticCurveTo(baseX + sway * 0.35, platform.y - height * 0.65, baseX + sway, platform.y - height);
      context.stroke();
    }
  }
  context.restore();
}

function drawHeliostat(platform, ray) {
  const { mirror } = platform;
  const { scale, phase, angleStep, mountAngle } = mirror;
  const glintX = Math.sin(game.elapsed * 1.3 + phase) * 5;
  const aligned = ray.hit;

  if (ray.active) {
    context.save();
    context.beginPath();
    context.moveTo(ray.source.x, ray.source.y);
    context.lineTo(ray.origin.x, ray.origin.y);
    context.strokeStyle = "rgba(246, 220, 145, 0.2)";
    context.lineWidth = 1;
    context.setLineDash([5, 8]);
    context.stroke();

    context.beginPath();
    context.moveTo(ray.origin.x, ray.origin.y);
    const beamLength = ray.hit
      ? ray.hitDistance
      : Math.max(50, Math.min(ray.targetProjection, 220));
    context.lineTo(
      ray.origin.x + ray.direction.x * beamLength,
      ray.origin.y + ray.direction.y * beamLength,
    );
    context.strokeStyle = aligned ? "rgba(246, 220, 145, 0.9)" : "rgba(125, 196, 158, 0.35)";
    context.lineWidth = aligned ? 2 : 1;
    context.setLineDash(aligned ? [] : [4, 5]);
    if (aligned) {
      context.shadowColor = "rgba(246, 220, 145, 0.8)";
      context.shadowBlur = 9;
    }
    context.stroke();
    context.restore();
  }

  context.save();
  context.translate(platform.x + mirror.offset, platform.y);
  context.scale(scale, scale);

  context.fillStyle = "rgba(8, 18, 12, 0.3)";
  context.beginPath();
  context.ellipse(0, 1, 15, 3.5, 0, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#786442";
  context.fillRect(-3, -9, 6, 8);
  context.fillStyle = "#c5a867";
  context.fillRect(-8, -4, 16, 3);
  context.fillStyle = "#526448";
  context.fillRect(-6, -1, 12, 2);

  context.translate(0, -30);
  context.rotate(mountAngle + angleStep * MIRROR_STEP);
  context.beginPath();
  context.moveTo(-12, 13);
  context.lineTo(-10, -13);
  context.lineTo(0, -21);
  context.lineTo(10, -13);
  context.lineTo(12, 13);
  context.lineTo(0, 19);
  context.closePath();
  context.fillStyle = "#bd9b5b";
  context.fill();
  context.strokeStyle = "#e3cc8e";
  context.lineWidth = 1.5;
  context.stroke();

  context.beginPath();
  context.moveTo(-8.5, 10);
  context.lineTo(-7.3, -11.5);
  context.lineTo(0, -17);
  context.lineTo(7.3, -11.5);
  context.lineTo(8.5, 10);
  context.lineTo(0, 15);
  context.closePath();
  const jade = context.createLinearGradient(-8, 0, 8, 0);
  jade.addColorStop(0, "#174239");
  jade.addColorStop(0.52, "#5f9a7c");
  jade.addColorStop(1, "#234d40");
  context.fillStyle = jade;
  context.fill();

  context.save();
  context.clip();
  const reflection = context.createLinearGradient(glintX - 7, -16, glintX + 5, 14);
  reflection.addColorStop(0, "rgba(236, 235, 190, 0)");
  reflection.addColorStop(0.48, "rgba(236, 235, 190, 0.72)");
  reflection.addColorStop(1, "rgba(236, 235, 190, 0)");
  context.fillStyle = reflection;
  context.fillRect(glintX - 9, -18, 10, 36);
  context.restore();

  context.strokeStyle = "rgba(218, 198, 139, 0.75)";
  context.lineWidth = 0.8;
  context.beginPath();
  context.moveTo(-5, 7);
  context.lineTo(0, 10);
  context.lineTo(5, 7);
  context.lineTo(0, 3);
  context.closePath();
  context.stroke();
  context.fillStyle = "rgba(243, 230, 178, 0.88)";
  context.beginPath();
  context.arc(glintX, -9, aligned ? 2.2 : 1.7, 0, Math.PI * 2);
  context.fill();
  context.restore();

  context.restore();
}

function drawSunlightCollector(collector, reading) {
  const charged = reading.charged;
  const charge = reading.charge;
  const pulse = (Math.sin(game.elapsed * 2.2 + collector.phase) + 1) / 2;
  const x = RECEIVER.x + collector.offset;
  const y = platforms[platforms.length - 1].y;

  context.save();
  context.translate(x, y);
  context.rotate(collector.tilt);

  context.fillStyle = "rgba(8, 18, 12, 0.35)";
  context.beginPath();
  context.ellipse(0, 1, 10, 2.5, 0, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#786442";
  context.fillRect(-1.5, -8, 3, 7);
  context.fillStyle = "#c5a867";
  context.fillRect(-6, -2, 12, 2);
  context.fillStyle = "#526448";
  context.fillRect(-4, 0, 8, 1.5);

  context.beginPath();
  context.moveTo(-8, -15);
  context.quadraticCurveTo(-7, -7, 0, -6);
  context.quadraticCurveTo(7, -7, 8, -15);
  context.quadraticCurveTo(0, -11, -8, -15);
  context.closePath();
  context.fillStyle = `rgb(${Math.round(52 + charge * 45)}, ${Math.round(88 + charge * 52)}, ${Math.round(71 + charge * 33)})`;
  context.fill();
  context.strokeStyle = charged ? "#e4c879" : reading.sufficient ? "#c8bf83" : "#7f8e68";
  context.lineWidth = 1;
  context.stroke();

  context.fillStyle = "rgba(10, 18, 14, 0.8)";
  context.fillRect(-9, -23, 18, 3);
  context.fillStyle = charged ? "#f5d992" : "#9bc58e";
  context.fillRect(-8, -22, 16 * charge, 1);

  context.beginPath();
  context.ellipse(0, -14, 7.5, 2, 0, 0, Math.PI * 2);
  context.strokeStyle = charged || reading.sufficient
    ? "rgba(246, 220, 145, 0.95)"
    : "rgba(179, 194, 151, 0.55)";
  context.stroke();
  context.fillStyle = charged || reading.sufficient ? "#f5d992" : "#8fa98a";
  context.shadowColor = charge > 0 || reading.sufficient ? "#f5d992" : "transparent";
  context.shadowBlur = charged ? 4 + pulse * 7 : reading.sufficient ? 4 : 0;
  context.beginPath();
  context.arc(0, -14, charged ? 2 + pulse * 0.5 : 1.7, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawSunlightCollectors(light) {
  for (let i = 0; i < sunlightCollectors.length; i += 1) {
    drawSunlightCollector(sunlightCollectors[i], light.collectors[i]);
  }
}

function drawPuzzleMechanisms() {
  const level = getCurrentLevel();
  const nextSwitchIndex = level.switchSequence
    ? level.switchSequence[game.switchSequenceIndex]
    : -1;
  for (let i = 0; i < puzzleSwitches.length; i += 1) {
    const puzzleSwitch = puzzleSwitches[i];
    const active = puzzleSwitch.activated;
    context.save();
    context.translate(puzzleSwitch.x, puzzleSwitch.y);
    if (i === nextSwitchIndex && !active) {
      const pulse = (Math.sin(game.elapsed * 4) + 1) / 2;
      context.strokeStyle = `rgba(226, 218, 147, ${0.45 + pulse * 0.45})`;
      context.lineWidth = 2;
      context.beginPath();
      context.ellipse(0, -5, 17 + pulse * 2, 7 + pulse, 0, 0, Math.PI * 2);
      context.stroke();
    }
    context.fillStyle = "#344239";
    context.fillRect(-15, -4, 30, 5);
    context.fillStyle = active ? "#8ebd79" : "#7f795e";
    context.beginPath();
    context.ellipse(0, -4, 13, 4, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = active ? "#d4d69b" : "#b7a16d";
    context.lineWidth = 1.2;
    context.stroke();
    context.fillStyle = "#303a31";
    context.beginPath();
    context.arc(0, -5, 5, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = active ? "#d6df9e" : "#c0aa74";
    context.lineWidth = 2.2;
    context.beginPath();
    context.moveTo(0, -5);
    context.lineTo(active ? -4 : 4, -13);
    context.stroke();
    context.fillStyle = active ? "#d8e6a7" : "#c0aa74";
    context.beginPath();
    context.arc(active ? -4 : 4, -13, 2.3, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  const gateY = goalPlatform.y - 61 - exitGate.progress * 64;
  context.save();
  context.fillStyle = "#475343";
  context.fillRect(exitGate.x - 22, goalPlatform.y - 68, 7, 68);
  context.fillRect(exitGate.x + 15, goalPlatform.y - 68, 7, 68);
  context.fillRect(exitGate.x - 27, goalPlatform.y - 71, 54, 7);
  context.fillStyle = exitGate.progress > 0.02 ? "rgba(201, 218, 147, 0.22)" : "rgba(12, 22, 16, 0.62)";
  context.fillRect(exitGate.x - 14, goalPlatform.y - 61, 28, 61);
  context.fillStyle = "#737665";
  context.fillRect(exitGate.x - 13, gateY, 26, 61);
  context.fillStyle = "#4b5145";
  context.fillRect(exitGate.x - 9, gateY + 5, 18, 51);
  context.fillStyle = "#b9a875";
  context.fillRect(exitGate.x - 2, gateY + 9, 4, 43);
  context.fillStyle = exitGate.progress >= 0.98 ? "#d9e3a0" : "#9c7951";
  context.beginPath();
  context.arc(exitGate.x, gateY + 30, 3.5, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawCounterweights() {
  const crackLines = [
    [[-4, -15], [-1, -9], [-5, -4], [2, 0], [-1, 7], [4, 14]],
    [[10, -10], [5, -4], [10, 1], [5, 7]],
  ];

  for (const counterweight of counterweights) {
    const position = getCounterweightPosition(counterweight);
    if (counterweight.broken) {
      const age = game.elapsed - counterweight.brokenAt;
      if (age >= 0.8) continue;
      context.save();
      context.globalAlpha = 1 - age / 0.8;
      for (let i = 0; i < 5; i += 1) {
        const angle = i * Math.PI * 2 / 5;
        const drift = age * (18 + i * 4);
        const x = position.x + Math.cos(angle) * (8 + drift);
        const y = position.y + Math.sin(angle) * (8 + drift) + age * age * 45;
        context.fillStyle = i % 2 ? "#777968" : "#aaa48a";
        context.beginPath();
        context.moveTo(x, y - 4);
        context.lineTo(x + 4, y + 3);
        context.lineTo(x - 3, y + 2);
        context.closePath();
        context.fill();
      }
      context.restore();
      continue;
    }

    const { anchorX, anchorY, radius } = counterweight;
    const rotation = Math.sin(game.elapsed * counterweight.speed + counterweight.phase) * 0.08;
    const chainEndY = position.y - radius * 0.72;
    context.save();
    context.fillStyle = "#505344";
    context.fillRect(anchorX - 10, anchorY - 5, 20, 10);
    context.fillStyle = "#c0aa74";
    context.beginPath();
    context.arc(anchorX, anchorY, 2.2, 0, Math.PI * 2);
    context.fill();

    context.strokeStyle = "#3e463b";
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(anchorX, anchorY);
    context.lineTo(position.x, chainEndY);
    context.stroke();
    for (let link = 1; link < 7; link += 1) {
      const progress = link / 7;
      const x = anchorX + (position.x - anchorX) * progress;
      const y = anchorY + (chainEndY - anchorY) * progress;
      context.strokeStyle = link % 2 ? "#8f9078" : "#555c4c";
      context.lineWidth = 1.4;
      context.beginPath();
      context.ellipse(x, y, 2.4, 3.2, rotation, 0, Math.PI * 2);
      context.stroke();
    }

    context.translate(position.x, position.y);
    context.rotate(rotation);
    const stone = context.createRadialGradient(-radius * 0.35, -radius * 0.4, 2, 0, 0, radius);
    stone.addColorStop(0, "#aaa58b");
    stone.addColorStop(0.52, "#777968");
    stone.addColorStop(1, "#454d42");
    context.fillStyle = stone;
    context.beginPath();
    context.arc(0, 0, radius, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "rgba(197, 190, 155, 0.65)";
    context.lineWidth = 1.3;
    context.stroke();

    context.fillStyle = "rgba(42, 48, 39, 0.42)";
    context.beginPath();
    context.arc(-7, -5, 2.2, 0, Math.PI * 2);
    context.arc(8, 8, 1.7, 0, Math.PI * 2);
    context.fill();

    for (let crack = 0; crack < counterweight.cracks; crack += 1) {
      const points = crackLines[crack];
      context.beginPath();
      context.moveTo(points[0][0], points[0][1]);
      for (let point = 1; point < points.length; point += 1) {
        context.lineTo(points[point][0], points[point][1]);
      }
      context.strokeStyle = "#34392f";
      context.lineWidth = 2;
      context.lineJoin = "bevel";
      context.stroke();
      context.strokeStyle = "rgba(208, 198, 164, 0.48)";
      context.lineWidth = 0.7;
      context.stroke();
    }
    context.restore();
  }
}

function drawPlatforms(light) {
  let mirrorIndex = 0;
  let platformIndex = 0;

  for (const platform of platforms) {
    context.fillStyle = platform.goal ? "#c8a966" : "#769a69";
    context.fillRect(platform.x, platform.y, platform.width, 9);
    context.fillStyle = platform.goal ? "#586344" : "#354f3b";
    context.fillRect(platform.x, platform.y + 9, platform.width, 25);
    context.fillStyle = "rgba(237, 232, 198, 0.14)";
    context.fillRect(platform.x + 8, platform.y + 16, Math.max(8, platform.width * 0.24), 2);
    context.fillRect(platform.x + platform.width * 0.64, platform.y + 25, Math.max(8, platform.width * 0.16), 2);
    drawSwayingReeds(platform, platformIndex);
    platformIndex += 1;

    if (platform.checkpoint > 0 || platform.goal) {
      context.fillStyle = platform.goal ? "#f0d48f" : "#add4a2";
      context.beginPath();
      context.arc(platform.x + platform.width / 2, platform.y - 7, 3, 0, Math.PI * 2);
      context.fill();
    }

    if (platform.mirror) {
      drawHeliostat(platform, light.rays[mirrorIndex]);
      mirrorIndex += 1;
    }
  }

  drawSunlightCollectors(light);
  context.save();
  context.strokeStyle = light.receiverLit ? "rgba(246, 220, 145, 0.9)" : "rgba(195, 177, 115, 0.45)";
  context.lineWidth = 1.5;
  context.beginPath();
  context.arc(RECEIVER.x, RECEIVER.y, 12, 0, Math.PI * 2);
  context.stroke();
  context.fillStyle = light.receiverLit ? "#f4d98f" : "#6e704f";
  context.beginPath();
  context.arc(RECEIVER.x, RECEIVER.y, light.receiverLit ? 5 : 3, 0, Math.PI * 2);
  context.fill();
  if (light.receiverLit) {
    context.shadowColor = "#f4d98f";
    context.shadowBlur = 18;
    context.fillStyle = "rgba(244, 217, 143, 0.5)";
    context.beginPath();
    context.arc(RECEIVER.x, RECEIVER.y, 14, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

function getSpotlightPower(light) {
  const storedCharge = light.collectors.reduce((total, collector) => total + collector.charge, 0);
  return storedCharge / sunlightCollectors.length;
}

function traceSpotlightCone(targetContext, angle, radius) {
  const halfAngle = 0.34;
  targetContext.beginPath();
  targetContext.moveTo(RECEIVER.x, RECEIVER.y);
  targetContext.arc(
    RECEIVER.x,
    RECEIVER.y,
    radius,
    angle - halfAngle,
    angle + halfAngle,
  );
  targetContext.closePath();
}

function drawSpotlight(light) {
  const power = getSpotlightPower(light);
  if (power <= 0) return power;

  const angle = Math.PI + Math.sin(game.elapsed * 0.55) * 0.82;
  const radius = 1000;
  const layer = spotlightContext;
  layer.clearRect(0, 0, WORLD.width, WORLD.height);
  layer.globalCompositeOperation = "source-over";
  layer.fillStyle = `rgba(2, 5, 3, ${0.94 * power})`;
  layer.fillRect(0, 0, WORLD.width, WORLD.height);

  layer.save();
  layer.globalCompositeOperation = "destination-out";
  traceSpotlightCone(layer, angle, radius);
  layer.clip();
  const reveal = layer.createRadialGradient(RECEIVER.x, RECEIVER.y, 0, RECEIVER.x, RECEIVER.y, radius);
  reveal.addColorStop(0, `rgba(255, 255, 255, ${0.98 * power})`);
  reveal.addColorStop(0.35, `rgba(255, 255, 255, ${0.96 * power})`);
  reveal.addColorStop(0.72, `rgba(255, 255, 255, ${0.78 * power})`);
  reveal.addColorStop(1, `rgba(255, 255, 255, ${0.3 * power})`);
  layer.fillStyle = reveal;
  layer.fillRect(0, 0, WORLD.width, WORLD.height);
  layer.restore();

  context.save();
  context.drawImage(spotlightCanvas, 0, 0);
  context.globalCompositeOperation = "screen";
  traceSpotlightCone(context, angle, radius);
  context.clip();
  const glow = context.createRadialGradient(RECEIVER.x, RECEIVER.y, 4, RECEIVER.x, RECEIVER.y, radius);
  glow.addColorStop(0, `rgba(246, 224, 169, ${0.18 * power})`);
  glow.addColorStop(0.28, `rgba(230, 207, 151, ${0.09 * power})`);
  glow.addColorStop(1, "rgba(230, 207, 151, 0)");
  context.fillStyle = glow;
  context.fillRect(0, 0, WORLD.width, WORLD.height);
  context.restore();

  return power;
}

function drawPlayer() {
  const centerX = player.x + player.width / 2;
  const isRewinding = game.phase === "rewinding";
  const moving = player.grounded && Math.abs(player.vx) > 0;
  const running = moving && keys.run;
  const cycle = game.elapsed * (running ? 17 : 11);
  const stride = moving ? Math.sin(cycle) : 0;
  const bob = moving ? Math.abs(Math.cos(cycle)) * (running ? 1.8 : 1.1) : Math.sin(game.elapsed * 2.8) * 0.6;
  const airborne = !player.grounded && !isRewinding;
  const jumpTuck = airborne ? Math.min(Math.abs(player.vy) / 600, 1) : 0;

  if (isRewinding && game.rewindPath.length > 1) {
    context.beginPath();
    context.moveTo(centerX, player.y + player.height / 2);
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

  context.fillStyle = isRewinding ? "rgba(176, 224, 179, 0.28)" : "rgba(6, 14, 10, 0.24)";
  context.beginPath();
  context.ellipse(centerX, player.y + player.height + 4, airborne ? 13 : 17, 4, 0, 0, Math.PI * 2);
  context.fill();

  context.save();
  context.translate(centerX, player.y + player.height - bob);
  context.scale(player.facing, 1);
  const robe = isRewinding ? "#b3e5b3" : "#416b50";
  const robeShade = isRewinding ? "#83bd91" : "#294a38";
  const skin = isRewinding ? "#d9f0cf" : "#d9b990";

  if (airborne) {
    context.rotate(Math.max(-0.12, Math.min(0.12, -player.vy / 7000)));
  }

  // Soft split tunic and boots animate from the same stride as the arms.
  context.lineCap = "round";
  context.lineWidth = 4;
  context.strokeStyle = isRewinding ? "#b3e5b3" : "#342f28";
  const legSwing = airborne ? 2.3 : stride * (running ? 4.1 : 2.8);
  for (const side of [-1, 1]) {
    const legX = side * 4;
    const legKick = side * legSwing;
    context.beginPath();
    context.moveTo(legX, -12);
    context.lineTo(legX + legKick, -4 - (airborne ? jumpTuck * (side === player.facing ? 3 : 0) : 0));
    context.stroke();
    context.fillStyle = isRewinding ? "#9fd3a5" : "#b99b6c";
    context.beginPath();
    context.ellipse(legX + legKick + 1.5, -3.2, 3.3, 1.8, 0, 0, Math.PI * 2);
    context.fill();
  }

  context.fillStyle = robe;
  context.beginPath();
  context.moveTo(-7, -29);
  context.quadraticCurveTo(-10, -26, -9, -20);
  context.lineTo(-11, -7);
  context.quadraticCurveTo(0, -4, 11, -7);
  context.lineTo(9, -20);
  context.quadraticCurveTo(10, -27, 7, -29);
  context.closePath();
  context.fill();
  context.fillStyle = robeShade;
  context.beginPath();
  context.moveTo(1, -28);
  context.lineTo(4, -8);
  context.lineTo(10, -7);
  context.lineTo(8, -23);
  context.closePath();
  context.fill();

  context.strokeStyle = isRewinding ? "#d5f1cb" : "#d5b875";
  context.lineWidth = 1.5;
  context.beginPath();
  context.moveTo(-7, -14);
  context.quadraticCurveTo(0, -12, 8, -14);
  context.stroke();
  context.fillStyle = isRewinding ? "#d5f1cb" : "#d5b875";
  context.fillRect(-1, -15, 3, 3);

  const armSwing = airborne ? -2 : stride * (running ? 4.2 : 2.8);
  context.strokeStyle = robe;
  context.lineWidth = 4.2;
  context.beginPath();
  context.moveTo(-7, -25);
  context.lineTo(-10 - armSwing, -17);
  context.stroke();
  context.fillStyle = skin;
  context.beginPath();
  context.arc(-10 - armSwing, -16.5, 2.1, 0, Math.PI * 2);
  context.fill();

  context.strokeStyle = robeShade;
  context.lineWidth = 4.2;
  context.beginPath();
  context.moveTo(7, -25);
  context.lineTo(10 + armSwing, -17);
  context.stroke();
  context.fillStyle = skin;
  context.beginPath();
  context.arc(10 + armSwing, -16.5, 2.1, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = skin;
  context.beginPath();
  context.arc(0, -33 + (airborne ? -1 : 0), 5.7, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = isRewinding ? "#b3e5b3" : "#292d25";
  context.beginPath();
  context.arc(0, -35.2 + (airborne ? -1 : 0), 5.8, Math.PI, Math.PI * 2);
  context.lineTo(5.1, -32);
  context.quadraticCurveTo(0, -34, -5.3, -31.5);
  context.closePath();
  context.fill();
  context.fillStyle = isRewinding ? "#d9f0cf" : "#d5b875";
  context.fillRect(-5, -31.3, 10, 1.4);
  context.fillStyle = isRewinding ? "#365c42" : "#594735";
  context.fillRect(2.1, -33.2 + (airborne ? -1 : 0), 1.2, 1.2);

  if (!isRewinding) {
    context.fillStyle = "#a78353";
    context.beginPath();
    context.ellipse(-7, -19, 3.8, 4.8, -0.3, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "#d5b875";
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(-8, -21);
    context.lineTo(-6, -17);
    context.stroke();
  }

  context.restore();
}

function drawOverlay(light, spotlightPower) {
  const level = getCurrentLevel();
  const chargedCollectors = light.collectors.filter((collector) => collector.charged).length;
  const activatedSwitches = level.switchSequence
    ? game.switchSequenceIndex
    : puzzleSwitches.filter((puzzleSwitch) => puzzleSwitch.activated).length;
  const puzzleSolved = arePuzzleRequirementsMet(light);
  const gateStatus = exitGate.progress >= 0.98 ? "OPEN" : puzzleSolved ? "OPENING" : "SEALED";
  context.textAlign = "left";
  context.fillStyle = "rgba(224, 232, 214, 0.72)";
  context.font = "10px monospace";
  context.fillText(`LIGHT PATH  ${light.linked}/${mirrorCount()}`, 22, 30);
  context.fillText(`COLLECTORS  ${chargedCollectors}/${light.collectors.length} CHARGED`, 22, 45);
  context.fillText(`SPOTLIGHT  ${spotlightPower > 0 ? "ACTIVE" : "OFF"}`, 22, 60);
  context.fillText(`SWITCHES  ${activatedSwitches}/${puzzleSwitches.length}`, 22, 75);
  context.fillText(`EXIT GATE  ${gateStatus}`, 22, 90);
  context.fillText(`LEVEL ${game.levelIndex + 1}/${LEVELS.length}  ${level.title.toUpperCase()}`, 22, 105);
  context.fillText(`SOLAR CYCLE  ${String(Math.floor(getSolarPhase() / (Math.PI * 2) * 100)).padStart(2, "0")}%`, 22, 120);
  context.fillText(`SCORE  ${String(game.score).padStart(6, "0")}`, 22, 138);
  context.fillText(`TIME  ${formatTime(game.runTime)}`, 22, 153);

  const levelProgress = getLevelProgress(light);
  context.fillText(`LEVEL PROGRESS  ${Math.round(levelProgress * 100)}%`, 22, 169);
  context.fillStyle = "rgba(10, 18, 14, 0.8)";
  context.fillRect(22, 176, 168, 5);
  context.fillStyle = "#9bd5a5";
  context.fillRect(22, 176, 168 * levelProgress, 5);
  context.strokeStyle = "rgba(224, 232, 214, 0.35)";
  context.lineWidth = 0.7;
  context.strokeRect(22, 176, 168, 5);

  const nearbyMirror = findNearbyMirror();
  if (nearbyMirror) {
    context.fillStyle = "rgba(9, 20, 14, 0.78)";
    context.fillRect(nearbyMirror.x - 39, player.y - 22, 78, 16);
    context.fillStyle = "#e7d49e";
    context.textAlign = "center";
    context.font = "9px monospace";
    context.fillText("E / Q  TURN", nearbyMirror.x, player.y - 11);
  }

  const nearbySwitch = findNearbyPuzzleSwitch();
  if (nearbySwitch) {
    context.fillStyle = "rgba(9, 20, 14, 0.82)";
    context.fillRect(nearbySwitch.x - 48, player.y - 22, 96, 16);
    context.fillStyle = "#e7d49e";
    context.textAlign = "center";
    context.font = "9px monospace";
    context.fillText(
      `F  ${nearbySwitch.activated ? "RELEASE" : "ACTIVATE"}`,
      nearbySwitch.x,
      player.y - 11,
    );
  }

  if (game.phase === "rewinding") {
    context.fillStyle = "rgba(203, 231, 192, 0.82)";
    context.font = "500 12px monospace";
    context.textAlign = "center";
    context.fillText("↶  REWINDING", WORLD.width / 2, 48);
  }

}

function render(light = currentLight || traceLightPath()) {
  context.clearRect(0, 0, WORLD.width, WORLD.height);
  drawBackground(light.sun);
  drawPlatforms(light);
  drawPuzzleMechanisms();
  drawCounterweights();
  drawPlayer();
  const spotlightPower = drawSpotlight(light);
  drawOverlay(light, spotlightPower);
}

function frame(timestamp) {
  const dt = Math.min((timestamp - lastFrame) / 1000, 0.05);
  lastFrame = timestamp;
  const light = update(dt) || currentLight || traceLightPath();
  render(light);
  window.requestAnimationFrame(frame);
}

function setControl(control, pressed) {
  if ((game.phase === "paused" || game.phase === "won" || game.phase === "gameover") && pressed) return;
  if (control === "jump" || control === "interact") {
    if (pressed) keys[control] = true;
    return;
  }
  keys[control] = pressed;
}

function keepFocusWithinDialog(event, dialog) {
  const focusableElements = [...dialog.querySelectorAll(
    'button:not(:disabled):not([hidden]), a[href], [tabindex]:not([tabindex="-1"])',
  )].filter((element) => element.getClientRects().length > 0);
  if (focusableElements.length === 0) {
    event.preventDefault();
    return;
  }

  const activeIndex = focusableElements.indexOf(document.activeElement);
  if (activeIndex === -1) {
    event.preventDefault();
    focusableElements[event.shiftKey ? focusableElements.length - 1 : 0].focus();
  } else if (event.shiftKey && activeIndex === 0) {
    event.preventDefault();
    focusableElements[focusableElements.length - 1].focus();
  } else if (!event.shiftKey && activeIndex === focusableElements.length - 1) {
    event.preventDefault();
    focusableElements[0].focus();
  }
}

function handleKeyDown(event) {
  unlockAudio();
  const key = event.key.toLowerCase();
  if (PREVENT_DEFAULT_KEYS.has(key)) event.preventDefault();

  if (key === "tab") {
    const activeDialog = game.phase === "paused"
      ? pauseOverlayElement
      : game.phase === "won" || game.phase === "gameover"
        ? endOverlayElement
        : null;
    if (activeDialog) keepFocusWithinDialog(event, activeDialog);
    return;
  }

  if ((key === "p" || key === "escape") && !event.repeat) {
    togglePause();
    return;
  }
  if (key === "r" && !event.repeat) {
    resetGame();
    return;
  }
  if (game.phase === "paused") return;

  if (key === "enter" && game.phase === "won") {
    if (game.levelIndex < getUnlockedLevel()) {
      startLevel(game.levelIndex + 1);
    } else {
      resetGame();
    }
    return;
  }
  if (key === "enter" && game.phase === "gameover") {
    resetGame();
    return;
  }
  if (game.phase === "won" || game.phase === "gameover") return;
  if (key === "arrowleft" || key === "a") setControl("left", true);
  if (key === "arrowright" || key === "d") setControl("right", true);
  if (key === "shift") setControl("run", true);
  if ((key === "e" || key === "q") && !event.repeat) {
    rotateNearbyMirror(key === "e" ? 1 : -1);
  }
  if (key === "f" && !event.repeat) keys.interact = true;
  if ((key === "arrowup" || key === " " || key === "w") && !event.repeat) {
    setControl("jump", true);
  }
}

function handleKeyUp(event) {
  const key = event.key.toLowerCase();
  if (key === "arrowleft" || key === "a") setControl("left", false);
  if (key === "arrowright" || key === "d") setControl("right", false);
  if (key === "shift") setControl("run", false);
}

function releaseControls() {
  keys.left = false;
  keys.right = false;
  keys.jump = false;
  keys.run = false;
  keys.interact = false;
}

function handleCanvasPointerDown(event) {
  unlockAudio();
  const bounds = canvas.getBoundingClientRect();
  const x = (event.clientX - bounds.left) * WORLD.width / bounds.width;
  const y = (event.clientY - bounds.top) * WORLD.height / bounds.height;
  let nearest = null;

  for (const platform of platforms) {
    if (!platform.mirror) continue;
    const mirrorX = platform.x + platform.mirror.offset;
    const mirrorY = platform.y - 30;
    const distance = Math.hypot(x - mirrorX, y - mirrorY);
    if (distance <= 32 && (!nearest || distance < nearest.distance)) {
      nearest = { mirror: platform.mirror, distance };
    }
  }

  if (nearest) {
    event.preventDefault();
    rotateMirror(nearest.mirror, 1);
  }
}

window.addEventListener("resize", resizeCanvas);
window.addEventListener("keydown", handleKeyDown);
window.addEventListener("keyup", handleKeyUp);
window.addEventListener("blur", releaseControls);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) releaseControls();
});
restartButton.addEventListener("click", () => {
  unlockAudio();
  resetGame();
});
pauseButton.addEventListener("click", togglePause);
resumeButton.addEventListener("click", resumeGame);
restartPausedButton.addEventListener("click", resetGame);
endContinueButton.addEventListener("click", () => {
  if (game.phase === "won" && game.levelIndex < getUnlockedLevel()) {
    startLevel(game.levelIndex + 1);
  }
});
endRestartButton.addEventListener("click", resetGame);
nextLevelButton.addEventListener("click", () => {
  unlockAudio();
  if (game.phase === "won" && game.levelIndex < getUnlockedLevel()) {
    startLevel(game.levelIndex + 1);
  }
});
canvas.addEventListener("pointerdown", handleCanvasPointerDown);

document.querySelectorAll("[data-control]").forEach((button) => {
  const control = button.dataset.control;
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    unlockAudio();
    button.setPointerCapture(event.pointerId);
    setControl(control, true);
  });
  button.addEventListener("pointerup", () => setControl(control, false));
  button.addEventListener("pointercancel", () => setControl(control, false));
  button.addEventListener("lostpointercapture", () => setControl(control, false));
});

cacheStaticBackground();
startLevel(0);
resizeCanvas();
window.requestAnimationFrame(frame);
