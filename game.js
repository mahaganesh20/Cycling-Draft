"use strict";

/**
 * G0216: Cycling Draft
 * Polished 2D cartoon sports cycling game screen with a virtual coordinate
 * system so the canvas scales responsively without distorting game objects.
 * Gameplay logic is intentionally not implemented yet.
 */

const WORLD = {
  width: 1280,
  height: 720,
  horizonY: 270,
  roadTopY: 360,
  roadBottomY: 640,
  laneCount: 3,
};

const CONFIG = {
  title: "G0216: Cycling Draft",
  subtitle: "Level 1 • Drafting Training",
  maxDeltaTime: 0.05,
  backdropColor: "#0f172a",
};

const PALETTE = {
  skyTop: "#38bdf8",
  skyMid: "#7dd3fc",
  skyBottom: "#e0f2fe",
  sunCore: "#fde047",
  sunGlow: "rgba(253, 224, 71, 0.28)",
  cloudLight: "#ffffff",
  cloudShadow: "#bae6fd",
  mountainFar: "#60a5fa",
  mountainFarShade: "#3b82f6",
  mountainNear: "#4ade80",
  mountainNearShade: "#22c55e",
  hillBack: "#22c55e",
  hillFront: "#16a34a",
  grassLight: "#4ade80",
  grassDark: "#22c55e",
  grassTuft: "#15803d",
  roadSurface: "#475569",
  roadShade: "#334155",
  roadEdge: "#f8fafc",
  curbRed: "#ef4444",
  curbWhite: "#f8fafc",
  laneDash: "#fde047",
  trunk: "#78350f",
  trunkHighlight: "#92400e",
  foliageDark: "#15803d",
  foliageMid: "#22c55e",
  foliageLight: "#86efac",
  pineDark: "#166534",
  pineLight: "#22c55e",
  outline: "#0f172a",
  shadow: "rgba(15, 23, 42, 0.22)",
};

const SCENERY = {
  clouds: [
    { x: 140, y: 88, scale: 1.0, speed: 12 },
    { x: 480, y: 62, scale: 1.25, speed: 9 },
    { x: 860, y: 105, scale: 0.9, speed: 15 },
    { x: 1150, y: 74, scale: 1.1, speed: 11 },
  ],
  trees: [
    { x: 75, y: 348, scale: 1.0, type: "round" },
    { x: 190, y: 342, scale: 0.85, type: "pine" },
    { x: 320, y: 350, scale: 1.1, type: "round" },
    { x: 455, y: 344, scale: 0.9, type: "pine" },
    { x: 590, y: 352, scale: 1.05, type: "round" },
    { x: 735, y: 343, scale: 0.92, type: "pine" },
    { x: 870, y: 350, scale: 1.12, type: "round" },
    { x: 1005, y: 345, scale: 0.88, type: "pine" },
    { x: 1130, y: 351, scale: 1.04, type: "round" },
    { x: 1235, y: 344, scale: 0.9, type: "pine" },
  ],
  foregroundTrees: [
    { x: 95, y: 700, scale: 1.25, type: "round" },
    { x: 1190, y: 705, scale: 1.3, type: "pine" },
  ],
  grassTufts: [
    { x: 60, y: 325 }, { x: 170, y: 335 }, { x: 285, y: 322 },
    { x: 410, y: 334 }, { x: 540, y: 324 }, { x: 660, y: 336 },
    { x: 790, y: 325 }, { x: 925, y: 333 }, { x: 1060, y: 322 },
    { x: 1190, y: 335 },
    { x: 185, y: 682 }, { x: 330, y: 670 }, { x: 470, y: 690 },
    { x: 620, y: 676 }, { x: 775, y: 688 }, { x: 930, y: 672 },
    { x: 1065, y: 686 },
  ],
};

const PLAYER_LIMITS = {
  minX: 110,
  maxX: 1170,
  minY: WORLD.roadTopY + 38,
  maxY: WORLD.roadBottomY - 18,
  minSpeed: 110,
  cruiseSpeed: 220,
  maxSpeed: 340,
  speedAccel: 145, // px/s^2 when accelerating (Right/D)
  speedBrake: 210, // px/s^2 when braking (Left/A)
  speedDrag: 68,   // gradual coasting return toward cruise speed
  speedToKmh: 0.16, // arcade readout scale (220 -> ~35 km/h, 340 -> ~54 km/h)
  accelX: 540,
  accelY: 780,
  maxVx: 240,
  maxVy: 220,
  drag: 6.5,
};

const player = {
  id: "player",
  name: "Player",
  x: 340,
  y: getLaneY(1),
  vx: 0,
  vy: 0,
  lane: 1,
  scale: 1.12,
  speed: PLAYER_LIMITS.cruiseSpeed, // logical px/sec reference speed
  energy: 100,
  maxEnergy: 100,
  isDrafting: false,
  draftTarget: null,
  wheelAngle: 0,
  pedalAngle: 0,
  wheelSpeed: 7.5,
  pedalSpeed: 6.2,
  hitbox: { width: 92, height: 28 }, // logical collision footprint on the road
  draftZone: { length: 170, halfWidth: 34 }, // slipstream detection zone behind a rider
  colors: {
    frame: "#f97316",
    frameDark: "#c2410c",
    tire: "#0f172a",
    rim: "#e2e8f0",
    spoke: "#cbd5e1",
    metal: "#94a3b8",
    jersey: "#ef4444",
    jerseyStripe: "#fde047",
    shorts: "#1e293b",
    skin: "#fdba74",
    skinDark: "#fb923c",
    helmet: "#38bdf8",
    helmetStripe: "#ffffff",
    shoe: "#f8fafc",
    outline: "#0f172a",
  },
};

const AI_RIVAL_PRESETS = [
  {
    id: "ai-1",
    name: "Volt",
    lane: 0,
    x: 700,
    baseSpeed: 218,
    speedVariance: 0, // consistent training pace
    swayAmp: 0,
    swayFreq: 0,
    phase: 0.4,
    colors: {
      frame: "#14b8a6",
      frameDark: "#0f766e",
      tire: "#0f172a",
      rim: "#e2e8f0",
      spoke: "#cbd5e1",
      metal: "#94a3b8",
      jersey: "#0ea5e9",
      jerseyStripe: "#ffffff",
      shorts: "#0f172a",
      skin: "#f1c27d",
      skinDark: "#e0ac69",
      helmet: "#fde047",
      helmetStripe: "#0f172a",
      shoe: "#f8fafc",
      outline: "#0f172a",
    },
  },
  {
    id: "ai-2",
    name: "Apex",
    lane: 1,
    x: 820,
    baseSpeed: 220,
    speedVariance: 0, // consistent training pace
    swayAmp: 0,
    swayFreq: 0,
    phase: 1.8,
    colors: {
      frame: "#ec4899",
      frameDark: "#be185d",
      tire: "#0f172a",
      rim: "#f1f5f9",
      spoke: "#cbd5e1",
      metal: "#94a3b8",
      jersey: "#8b5cf6",
      jerseyStripe: "#22d3ee",
      shorts: "#1e1b4b",
      skin: "#d19c72",
      skinDark: "#b88258",
      helmet: "#f8fafc",
      helmetStripe: "#ec4899",
      shoe: "#fde047",
      outline: "#0f172a",
    },
  },
  {
    id: "ai-3",
    name: "Emerald",
    lane: 2,
    x: 640,
    baseSpeed: 216,
    speedVariance: 0, // consistent training pace
    swayAmp: 0,
    swayFreq: 0,
    phase: 3.1,
    colors: {
      frame: "#eab308",
      frameDark: "#a16207",
      tire: "#0f172a",
      rim: "#e2e8f0",
      spoke: "#cbd5e1",
      metal: "#94a3b8",
      jersey: "#10b981",
      jerseyStripe: "#fde047",
      shorts: "#064e3b",
      skin: "#8d5524",
      skinDark: "#70421b",
      helmet: "#ef4444",
      helmetStripe: "#ffffff",
      shoe: "#38bdf8",
      outline: "#0f172a",
    },
  },
];

let aiCyclists = [];

/**
 * Compute the road Y baseline for a given lane index (0 = top, 2 = bottom).
 */
function getLaneY(laneIndex) {
  const roadHeight = WORLD.roadBottomY - WORLD.roadTopY;
  const laneHeight = roadHeight / WORLD.laneCount;
  return WORLD.roadTopY + laneHeight * (laneIndex + 0.5) + 22;
}

/**
 * Create the array of independent AI cyclists positioned in front of the player.
 */
function createAICyclists() {
  return AI_RIVAL_PRESETS.map((preset) => ({
    id: preset.id,
    name: preset.name,
    lane: preset.lane,
    baseY: getLaneY(preset.lane),
    x: preset.x,
    y: getLaneY(preset.lane),
    scale: 1.08,
    baseSpeed: preset.baseSpeed,
    speed: preset.baseSpeed,
    speedVariance: preset.speedVariance,
    swayAmp: preset.swayAmp,
    swayFreq: preset.swayFreq,
    phase: preset.phase,
    wheelAngle: Math.random() * Math.PI * 2,
    pedalAngle: Math.random() * Math.PI * 2,
    wheelSpeed: 7.5,
    pedalSpeed: 6.0,
    hitbox: { width: 88, height: 26 },
    draftZone: { length: 170, halfWidth: 34 },
    colors: preset.colors,
  }));
}

/**
 * Return the road-plane axis-aligned bounding box for collision detection.
 */
function getCyclistBounds(cyclist) {
  const halfW = (cyclist.hitbox.width * cyclist.scale) / 2;
  const halfH = (cyclist.hitbox.height * cyclist.scale) / 2;
  return {
    left: cyclist.x - halfW,
    right: cyclist.x + halfW,
    top: cyclist.y - halfH,
    bottom: cyclist.y + halfH,
  };
}

/**
 * Check whether two cyclists overlap on the road plane.
 */
function checkCyclistCollision(a, b) {
  const boxA = getCyclistBounds(a);
  const boxB = getCyclistBounds(b);
  return (
    boxA.left < boxB.right &&
    boxA.right > boxB.left &&
    boxA.top < boxB.bottom &&
    boxA.bottom > boxB.top
  );
}

/**
 * Detect whether the trailing cyclist is inside the slipstream zone
 * directly behind any lead cyclist. Returns the closest lead target or null.
 */
function getDraftingTarget(trailing, candidates) {
  let closest = null;
  let minGap = Infinity;

  for (const lead of candidates) {
    if (lead.id === trailing.id) {
      continue;
    }
    const dx = lead.x - trailing.x;
    const dy = Math.abs(lead.y - trailing.y);
    const inRangeX = dx > 40 && dx <= lead.draftZone.length;
    const inRangeY = dy <= lead.draftZone.halfWidth;

    if (inRangeX && inRangeY && dx < minGap) {
      minGap = dx;
      closest = lead;
    }
  }

  return closest;
}

const state = {
  canvas: null,
  ctx: null,
  width: 0,
  height: 0,
  dpr: 1,
  view: { scale: 1, offsetX: 0, offsetY: 0 },
  keys: new Set(),
  roadScroll: 0,
  score: 0,
  bestScore: Number(localStorage.getItem("g0216_best_score") || 0),
  draftTime: 0,
  draftCombo: 1,
  maxDraftCombo: 5,
  particles: [],
  particleTimer: 0,
  blockers: [],
  hitCooldown: 0,
  draftNotice: { text: "", color: "#38bdf8", timer: 0, duration: 1.2 },
  level: 1,
  paused: false,
  soundEnabled: true,
  audioCtx: null,
  totalDraftTime: 0,
  level1: {
    draftEntries: 0,
    draftEntriesGoal: 3,
    bestDraftHold: 0,
    draftHoldGoal: 4.0, // seconds
    energySaved: 0,
    energySavedGoal: 30,
    completed: { entries: false, hold: false, energy: false },
    allComplete: false,
  },
  level2: {
    timeRemaining: 45.0,
    timeLimit: 45.0,
    scoreGoal: 400,
    draftHoldGoal: 3.0,
    blockerHits: 0,
    maxBlockerHits: 3,
    completed: { score: false, hold: false },
    finished: false,
  },
  lastTimestamp: 0,
  elapsedTime: 0,
  isRunning: false,
  rafId: null,
};

/**
 * Initialize DOM references, canvas sizing, event listeners, and the game loop.
 */
function init() {
  state.canvas = document.getElementById("gameCanvas");
  if (!state.canvas) {
    throw new Error("Could not find canvas element with id 'gameCanvas'.");
  }

  state.ctx = state.canvas.getContext("2d");
  if (!state.ctx) {
    throw new Error("Could not acquire 2D rendering context.");
  }

  aiCyclists = createAICyclists();
  resizeCanvas();
  bindEvents();
  state.paused = true;
  startGameLoop();
}

/**
 * Resize the canvas backing store and compute aspect-ratio-preserving
 * viewport transform so the 1280x720 world never distorts.
 */
function resizeCanvas() {
  const rect = state.canvas.getBoundingClientRect();
  state.dpr = window.devicePixelRatio || 1;
  state.width = Math.max(1, Math.floor(rect.width));
  state.height = Math.max(1, Math.floor(rect.height));

  state.canvas.width = Math.floor(state.width * state.dpr);
  state.canvas.height = Math.floor(state.height * state.dpr);

  const scale = Math.min(state.width / WORLD.width, state.height / WORLD.height);
  state.view.scale = scale;
  state.view.offsetX = (state.width - WORLD.width * scale) / 2;
  state.view.offsetY = (state.height - WORLD.height * scale) / 2;

  state.ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
}

/**
 * Register global event listeners.
 */
function bindEvents() {
  window.addEventListener("resize", handleResize);
  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);
  window.addEventListener("blur", handleWindowBlur);

  const continueBtn = document.getElementById("continueBtn");
  const restartBtn = document.getElementById("restartBtn");
  const pauseBtn = document.getElementById("pauseBtn");
  const resumeBtn = document.getElementById("resumeBtn");
  const pauseRestartBtn = document.getElementById("pauseRestartBtn");
  const mainMenuBtn = document.getElementById("mainMenuBtn");
  const playLevel1Btn = document.getElementById("playLevel1Btn");
  const playLevel2Btn = document.getElementById("playLevel2Btn");
  const soundBtn = document.getElementById("soundBtn");

  if (continueBtn) continueBtn.addEventListener("click", () => { playSfx("click"); startLevel2(); });
  if (restartBtn) restartBtn.addEventListener("click", () => { playSfx("click"); restartCurrentLevel(); });
  if (pauseBtn) pauseBtn.addEventListener("click", () => { playSfx("click"); togglePause(); });
  if (resumeBtn) resumeBtn.addEventListener("click", () => { playSfx("click"); resumeGame(); });
  if (pauseRestartBtn) pauseRestartBtn.addEventListener("click", () => { playSfx("click"); restartCurrentLevel(); });
  if (mainMenuBtn) mainMenuBtn.addEventListener("click", () => { playSfx("click"); showMainMenu(); });
  if (playLevel1Btn) playLevel1Btn.addEventListener("click", () => { playSfx("click"); startLevel1(); });
  if (playLevel2Btn) playLevel2Btn.addEventListener("click", () => { playSfx("click"); startLevel2(); });
  if (soundBtn) soundBtn.addEventListener("click", toggleSound);
}

/**
 * Toggle sound effects on or off and update the HUD button label.
 */
function toggleSound() {
  state.soundEnabled = !state.soundEnabled;
  const btn = document.getElementById("soundBtn");
  if (btn) {
    btn.textContent = state.soundEnabled ? "🔊 Sound" : "🔇 Muted";
    btn.classList.toggle("muted", !state.soundEnabled);
  }
  if (state.soundEnabled) {
    playSfx("click");
  }
}

/**
 * Play lightweight synthesized Web Audio API sound effects (no external files).
 */
function playSfx(type) {
  if (!state.soundEnabled) {
    return;
  }
  try {
    if (!state.audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      state.audioCtx = new AudioCtx();
    }
    if (state.audioCtx.state === "suspended") {
      state.audioCtx.resume();
    }
    const ctx = state.audioCtx;
    const now = ctx.currentTime;

    const tone = (freq, endFreq, dur, wave = "sine", vol = 0.08, delay = 0) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + delay);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + delay + dur);
      }
      gain.gain.setValueAtTime(vol, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.02);
    };

    if (type === "click") {
      tone(520, 660, 0.055, "triangle", 0.06);
    } else if (type === "draft") {
      tone(380, 740, 0.16, "sine", 0.07);
      tone(580, 920, 0.18, "triangle", 0.05, 0.06);
    } else if (type === "collision") {
      tone(150, 52, 0.18, "sawtooth", 0.09);
    } else if (type === "objective") {
      tone(523, 523, 0.1, "triangle", 0.08, 0);
      tone(659, 659, 0.14, "triangle", 0.08, 0.09);
    } else if (type === "win") {
      tone(523, 523, 0.12, "triangle", 0.08, 0);
      tone(659, 659, 0.12, "triangle", 0.08, 0.1);
      tone(784, 784, 0.22, "triangle", 0.09, 0.2);
    } else if (type === "lose") {
      tone(300, 200, 0.18, "sawtooth", 0.06, 0);
      tone(200, 110, 0.28, "sawtooth", 0.06, 0.15);
    }
  } catch (_err) {
    // Gracefully ignore audio errors
  }
}

/**
 * Toggle pause menu state when not on another modal screen.
 */
function togglePause() {
  const completeOverlay = document.getElementById("levelCompleteOverlay");
  const menuOverlay = document.getElementById("mainMenuOverlay");
  if (
    (completeOverlay && !completeOverlay.classList.contains("hidden")) ||
    (menuOverlay && !menuOverlay.classList.contains("hidden"))
  ) {
    return;
  }

  if (state.paused) {
    resumeGame();
  } else {
    pauseGame();
  }
}

/**
 * Freeze all gameplay updates and display the pause menu.
 */
function pauseGame() {
  state.paused = true;
  state.keys.clear();
  const pauseOverlay = document.getElementById("pauseOverlay");
  if (pauseOverlay) pauseOverlay.classList.remove("hidden");
}

/**
 * Hide the pause menu and resume gameplay.
 */
function resumeGame() {
  state.paused = false;
  state.lastTimestamp = performance.now();
  const pauseOverlay = document.getElementById("pauseOverlay");
  if (pauseOverlay) pauseOverlay.classList.add("hidden");
}

/**
 * Hide all modal overlays and display the main menu.
 */
function showMainMenu() {
  state.paused = true;
  state.keys.clear();
  hideLevelCompleteScreen();
  const pauseOverlay = document.getElementById("pauseOverlay");
  const menuOverlay = document.getElementById("mainMenuOverlay");
  if (pauseOverlay) pauseOverlay.classList.add("hidden");
  if (menuOverlay) menuOverlay.classList.remove("hidden");
}

/**
 * Hide the main menu overlay.
 */
function hideMainMenu() {
  const menuOverlay = document.getElementById("mainMenuOverlay");
  if (menuOverlay) menuOverlay.classList.add("hidden");
}

/**
 * Restart whichever level is currently active (Level 1 or Level 2).
 */
function restartCurrentLevel() {
  hideLevelCompleteScreen();
  hideMainMenu();
  const pauseOverlay = document.getElementById("pauseOverlay");
  if (pauseOverlay) pauseOverlay.classList.add("hidden");

  if (state.level === 2) {
    startLevel2();
  } else {
    startLevel1();
  }
}

/**
 * Start or restart Level 1 cleanly.
 */
function startLevel1() {
  hideLevelCompleteScreen();
  hideMainMenu();
  const pauseOverlay = document.getElementById("pauseOverlay");
  if (pauseOverlay) pauseOverlay.classList.add("hidden");

  state.level = 1;
  CONFIG.subtitle = "Level 1 • Drafting Training";
  resetRunState();
}

/**
 * Track pressed movement keys (Arrow keys and WASD).
 */
function handleKeyDown(event) {
  const code = event.code;
  if (code === "KeyP" || code === "Escape") {
    event.preventDefault();
    togglePause();
    return;
  }

  if (
    code === "ArrowUp" ||
    code === "ArrowDown" ||
    code === "ArrowLeft" ||
    code === "ArrowRight" ||
    code === "KeyW" ||
    code === "KeyA" ||
    code === "KeyS" ||
    code === "KeyD"
  ) {
    event.preventDefault();
    state.keys.add(code);
  }
}

/**
 * Release movement keys when lifted.
 */
function handleKeyUp(event) {
  state.keys.delete(event.code);
}

/**
 * Clear held keys if the window loses focus so the cyclist doesn't get stuck moving.
 */
function handleWindowBlur() {
  state.keys.clear();
}

/**
 * Handle viewport resize events.
 */
function handleResize() {
  resizeCanvas();
  render(state.ctx, state.width, state.height);
}

/**
 * Start the requestAnimationFrame loop.
 */
function startGameLoop() {
  if (state.isRunning) {
    return;
  }
  state.isRunning = true;
  state.lastTimestamp = performance.now();
  state.rafId = window.requestAnimationFrame(gameLoop);
}

/**
 * Stop the requestAnimationFrame loop.
 */
function stopGameLoop() {
  state.isRunning = false;
  if (state.rafId !== null) {
    window.cancelAnimationFrame(state.rafId);
    state.rafId = null;
  }
}

/**
 * Main loop executed once per animation frame.
 * @param {number} timestamp - High-resolution timestamp from requestAnimationFrame.
 */
function gameLoop(timestamp) {
  if (!state.isRunning) {
    return;
  }

  const rawDt = (timestamp - state.lastTimestamp) / 1000;
  const dt = Math.min(Math.max(rawDt, 0), CONFIG.maxDeltaTime);
  state.lastTimestamp = timestamp;

  update(dt);
  render(state.ctx, state.width, state.height);

  state.rafId = window.requestAnimationFrame(gameLoop);
}

/**
 * Advance lightweight ambient and cyclist animation state.
 * @param {number} dt - Clamped frame delta time in seconds.
 */
function update(dt) {
  if (state.paused) {
    return;
  }

  state.elapsedTime += dt;

  for (const cloud of SCENERY.clouds) {
    cloud.x += cloud.speed * dt;
    if (cloud.x > WORLD.width + 140) {
      cloud.x = -140;
    }
  }

  // Update player position, velocity, speed, and animations from keyboard input
  updatePlayer(dt);

  // Independent AI cyclist movement, pace variation, and lane positioning
  updateAICyclists(dt);
}

/**
 * Apply smooth keyboard-controlled movement (Arrow keys / WASD) with
 * acceleration, damping, and strict playable-road boundary clamping.
 */
function updatePlayer(dt) {
  let inputX = 0;
  let inputY = 0;

  if (state.keys.has("ArrowRight") || state.keys.has("KeyD")) {
    inputX += 1;
  }
  if (state.keys.has("ArrowLeft") || state.keys.has("KeyA")) {
    inputX -= 1;
  }
  if (state.keys.has("ArrowDown") || state.keys.has("KeyS")) {
    inputY += 1;
  }
  if (state.keys.has("ArrowUp") || state.keys.has("KeyW")) {
    inputY -= 1;
  }

  // Smooth horizontal acceleration & damping
  if (inputX !== 0) {
    player.vx += inputX * PLAYER_LIMITS.accelX * dt;
  } else {
    player.vx *= Math.max(0, 1 - PLAYER_LIMITS.drag * dt);
    if (Math.abs(player.vx) < 1) {
      player.vx = 0;
    }
  }

  // Smooth vertical acceleration & damping
  if (inputY !== 0) {
    player.vy += inputY * PLAYER_LIMITS.accelY * dt;
  } else {
    player.vy *= Math.max(0, 1 - PLAYER_LIMITS.drag * dt);
    if (Math.abs(player.vy) < 1) {
      player.vy = 0;
    }
  }

  // Clamp velocity limits
  player.vx = Math.max(-PLAYER_LIMITS.maxVx, Math.min(PLAYER_LIMITS.maxVx, player.vx));
  player.vy = Math.max(-PLAYER_LIMITS.maxVy, Math.min(PLAYER_LIMITS.maxVy, player.vy));

  // Integrate position
  player.x += player.vx * dt;
  player.y += player.vy * dt;

  // Strictly enforce playable road boundaries
  if (player.x < PLAYER_LIMITS.minX) {
    player.x = PLAYER_LIMITS.minX;
    player.vx = 0;
  } else if (player.x > PLAYER_LIMITS.maxX) {
    player.x = PLAYER_LIMITS.maxX;
    player.vx = 0;
  }

  if (player.y < PLAYER_LIMITS.minY) {
    player.y = PLAYER_LIMITS.minY;
    player.vy = 0;
  } else if (player.y > PLAYER_LIMITS.maxY) {
    player.y = PLAYER_LIMITS.maxY;
    player.vy = 0;
  }

  // Detect if the player is inside the drafting zone behind any AI cyclist
  const wasDrafting = player.isDrafting;
  const draftTarget = getDraftingTarget(player, aiCyclists);
  player.draftTarget = draftTarget;
  player.isDrafting = draftTarget !== null;

  // Trigger brief visual notice and manage continuous drafting combo/score
  if (player.isDrafting && !wasDrafting) {
    state.level1.draftEntries += 1;
    // Drafting chain entry bonus
    addScore(25 * state.draftCombo);
    playSfx("draft");
    state.draftNotice.text = `DRAFTING ACTIVE — +${25 * state.draftCombo} PTS`;
    state.draftNotice.color = "#38bdf8";
    state.draftNotice.timer = state.draftNotice.duration;
  } else if (!player.isDrafting && wasDrafting) {
    state.draftNotice.text = "LEFT DRAFT — COMBO RESET";
    state.draftNotice.color = "#fbbf24";
    state.draftNotice.timer = state.draftNotice.duration;
    state.draftTime = 0;
    state.draftCombo = 1;
  }

  if (player.isDrafting) {
    state.draftTime += dt;
    state.totalDraftTime += dt;
    state.level1.bestDraftHold = Math.max(state.level1.bestDraftHold, state.draftTime);
    state.draftCombo = Math.min(
      state.maxDraftCombo,
      1 + Math.floor(state.draftTime / 2.5)
    );
    // Continuous drafting + energy conservation score bonus scaled by combo multiplier
    addScore((18 * state.draftCombo + 4) * dt);

    // Emit energy-saving particles around the drafting cyclist
    state.particleTimer += dt;
    if (state.particleTimer >= 0.065) {
      state.particleTimer = 0;
      spawnDraftParticle(player);
    }
  } else {
    state.particleTimer = 0;
  }

  // Update moving blockers and collision checks in Level 2
  if (state.hitCooldown > 0) {
    state.hitCooldown = Math.max(0, state.hitCooldown - dt);
  }
  if (state.level === 2) {
    updateBlockers(dt);
  }

  updateLevel1Objectives();
  resolvePlayerCyclistCollisions();
  if (state.level === 2) {
    updateLevel2Challenge(dt);
  }

  // Lose condition: energy depleted to zero
  if (!state.paused && player.energy <= 0) {
    showLevelCompleteScreen("OUT OF ENERGY", "Conserve Stamina by Drafting!", true);
  }

  updateParticles(dt);

  if (state.draftNotice.timer > 0) {
    state.draftNotice.timer = Math.max(0, state.draftNotice.timer - dt);
  }

  // Energy / stamina management (dramatically reduced consumption while drafting)
  const draftSavingsFactor = player.isDrafting ? 0.28 : 1.0;
  if (inputX > 0 && player.energy > 0) {
    const baseDrain = 14 * dt;
    const actualDrain = baseDrain * draftSavingsFactor;
    player.energy = Math.max(0, player.energy - actualDrain);
    if (player.isDrafting) {
      state.level1.energySaved += baseDrain - actualDrain;
    }
  } else if (inputX < 0) {
    const recovery = player.isDrafting ? 12 : 7;
    player.energy = Math.min(player.maxEnergy, player.energy + recovery * dt);
    if (player.isDrafting) {
      state.level1.energySaved += 5 * dt;
    }
  } else {
    const delta = player.isDrafting ? 5 : -2.2;
    player.energy = Math.max(0, Math.min(player.maxEnergy, player.energy + delta * dt));
    if (player.isDrafting) {
      state.level1.energySaved += 7.2 * dt;
    }
  }

  // Slight slipstream speed cap boost when drafting
  const effectiveMaxSpeed =
    player.energy <= 0
      ? PLAYER_LIMITS.cruiseSpeed + 20
      : player.isDrafting
      ? PLAYER_LIMITS.maxSpeed + 24
      : PLAYER_LIMITS.maxSpeed;

  // Realistic arcade-style cycling speed system:
  // accelerate, brake/decelerate, or gradually coast toward cruise speed
  if (inputX > 0) {
    const accelBonus = player.isDrafting ? 1.25 : 1.0;
    player.speed += PLAYER_LIMITS.speedAccel * accelBonus * dt;
  } else if (inputX < 0) {
    player.speed -= PLAYER_LIMITS.speedBrake * dt;
  } else if (player.speed > PLAYER_LIMITS.cruiseSpeed) {
    const dragFactor = player.isDrafting ? 0.45 : 1.0;
    player.speed = Math.max(
      PLAYER_LIMITS.cruiseSpeed,
      player.speed - PLAYER_LIMITS.speedDrag * dragFactor * dt
    );
  } else if (player.speed < PLAYER_LIMITS.cruiseSpeed) {
    player.speed = Math.min(
      PLAYER_LIMITS.cruiseSpeed,
      player.speed + PLAYER_LIMITS.speedDrag * dt
    );
  }

  player.speed = Math.max(
    PLAYER_LIMITS.minSpeed,
    Math.min(effectiveMaxSpeed, player.speed)
  );

  // Scroll the road markings and curbs smoothly at the player's current speed
  state.roadScroll = (state.roadScroll + player.speed * dt) % 10000;

  // Sync wheel rotation and pedaling cadence to current speed
  const speedRatio = player.speed / PLAYER_LIMITS.cruiseSpeed;
  player.wheelAngle =
    (player.wheelAngle + player.wheelSpeed * speedRatio * dt) % (Math.PI * 2);
  player.pedalAngle =
    (player.pedalAngle + player.pedalSpeed * speedRatio * dt) % (Math.PI * 2);
}

/**
 * Update each AI cyclist independently so they keep distinct speeds,
 * subtle lateral movement, and synchronized wheel/pedal animations.
 */
function updateAICyclists(dt) {
  const t = state.elapsedTime;
  const minX = 520;
  const maxX = 1140;

  // Independent AI cyclist movement, pace variation, lane changes & group formation
  for (const rival of aiCyclists) {
    if (state.level === 2) {
      // Smooth periodic speed surge/ease relative to the player's cruise speed
      rival.speed =
        rival.baseSpeed + Math.sin(t * (0.7 + rival.phase * 0.15) + rival.phase) * rival.speedVariance;

      // Dynamic lane changes & temporary group formation
      rival.laneChangeTimer = (rival.laneChangeTimer || 3.5) - dt;
      if (rival.laneChangeTimer <= 0) {
        if (Math.random() < 0.45 && aiCyclists.length > 1) {
          // Temporarily align with another cyclist's lane to form a drafting group
          const leader = aiCyclists[Math.floor(Math.random() * aiCyclists.length)];
          if (leader.id !== rival.id) {
            rival.targetLane = leader.targetLane !== undefined ? leader.targetLane : leader.lane;
            rival.baseSpeed = leader.baseSpeed + (Math.random() - 0.5) * 8;
          }
        } else {
          rival.targetLane = Math.floor(Math.random() * WORLD.laneCount);
        }
        rival.laneChangeTimer = 3.2 + Math.random() * 2.8;
      }

      const desiredBaseY = getLaneY(rival.targetLane !== undefined ? rival.targetLane : rival.lane);
      rival.baseY += (desiredBaseY - rival.baseY) * Math.min(1, 2.1 * dt);
    } else {
      // Level 1: steady, predictable training pace
      rival.speed = rival.baseSpeed;
    }

    const relativeSpeed = rival.speed - player.speed;
    rival.x += relativeSpeed * dt;

    // Gentle pack-riding sway within the current lane
    rival.y = rival.baseY + Math.sin(t * rival.swayFreq + rival.phase) * rival.swayAmp;

    // Keep rivals visibly racing in front of the player
    if (rival.x < minX) {
      rival.x = minX;
      rival.baseSpeed = Math.max(rival.baseSpeed, player.speed + 8);
    } else if (rival.x > maxX) {
      rival.x = maxX;
      rival.baseSpeed = Math.min(rival.baseSpeed, player.speed - 6);
    }

    // Sync animation cadence with each cyclist's own speed
    const speedRatio = rival.speed / player.speed;
    rival.wheelAngle =
      (rival.wheelAngle + rival.wheelSpeed * speedRatio * dt) % (Math.PI * 2);
    rival.pedalAngle =
      (rival.pedalAngle + rival.pedalSpeed * speedRatio * dt) % (Math.PI * 2);
  }
}

/**
 * Clear the frame and render the scaled virtual world.
 * @param {CanvasRenderingContext2D} ctx - 2D rendering context.
 * @param {number} width - Logical canvas width in CSS pixels.
 * @param {number} height - Logical canvas height in CSS pixels.
 */
function render(ctx, width, height) {
  clearCanvas(ctx, width, height);

  ctx.save();
  ctx.translate(state.view.offsetX, state.view.offsetY);
  ctx.scale(state.view.scale, state.view.scale);

  // Clip strictly to the virtual game viewport for crisp letterbox edges
  ctx.beginPath();
  ctx.rect(0, 0, WORLD.width, WORLD.height);
  ctx.clip();

  drawSky(ctx);
  drawClouds(ctx);
  drawDistantMountains(ctx);
  drawRollingHills(ctx);
  drawGrassField(ctx);
  if (state.level === 2) {
    drawLevel2SceneryFlags(ctx);
    drawScrollingTrees(ctx, SCENERY.trees);
  } else {
    drawTrees(ctx, SCENERY.trees);
  }
  drawRoad(ctx);
  if (state.level === 2) {
    drawRoadArrows(ctx);
  }
  drawStartFinishBanner(ctx);

  // Dynamic aerodynamic drafting zones behind every AI cyclist
  drawAllDraftZones(ctx, aiCyclists, player.draftTarget);

  // Moving road blockers in Level 2
  if (state.level === 2) {
    drawBlockers(ctx, state.blockers);
  }

  // Depth-sort player and AI cyclists by Y so lower riders overlap higher ones
  const allCyclists = [player, ...aiCyclists].sort((a, b) => a.y - b.y);
  for (const cyclist of allCyclists) {
    if (cyclist.id === "player" && state.hitCooldown > 0 && Math.floor(state.hitCooldown * 14) % 2 === 0) {
      ctx.save();
      ctx.globalAlpha = 0.45;
      drawCyclist(ctx, cyclist);
      ctx.restore();
    } else {
      drawCyclist(ctx, cyclist);
    }
  }

  // Animated aerodynamic airflow streaks, speed lines & energy-saving particles
  if (player.speed > 260) {
    drawSpeedLines(ctx);
  }
  if (player.isDrafting) {
    drawDraftAirflow(ctx, player);
  }
  drawParticles(ctx);

  drawTrees(ctx, SCENERY.foregroundTrees);
  drawTitleBadge(ctx);
  drawRaceTimerHUD(ctx);
  drawSpeedHUD(ctx);
  drawEnergyHUD(ctx);
  drawScoreHUD(ctx);
  drawObjectivesHUD(ctx);
  drawTrainingBar(ctx);
  drawDraftNotice(ctx);

  ctx.restore();
}

/**
 * Fill the full canvas backdrop (visible only on letterbox/pillarbox margins).
 */
function clearCanvas(ctx, width, height) {
  ctx.fillStyle = CONFIG.backdropColor;
  ctx.fillRect(0, 0, width, height);
}

/**
 * Draw the vibrant sky gradient and cartoon sun.
 */
function drawSky(ctx) {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, WORLD.horizonY + 40);
  skyGrad.addColorStop(0, PALETTE.skyTop);
  skyGrad.addColorStop(0.55, PALETTE.skyMid);
  skyGrad.addColorStop(1, PALETTE.skyBottom);

  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, WORLD.width, WORLD.horizonY + 40);

  // Sun with soft outer glow
  const sunX = 1040;
  const sunY = 115;

  ctx.fillStyle = PALETTE.sunGlow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 82, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = PALETTE.sunCore;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 48, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Draw puffy cartoon clouds across the sky.
 */
function drawClouds(ctx) {
  for (const cloud of SCENERY.clouds) {
    drawCloud(ctx, cloud.x, cloud.y, cloud.scale);
  }
}

/**
 * Draw a single stylized cloud centered at (x, y).
 */
function drawCloud(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Soft underside shadow
  ctx.fillStyle = PALETTE.cloudShadow;
  ctx.beginPath();
  ctx.ellipse(0, 12, 54, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Main cloud puffs
  ctx.fillStyle = PALETTE.cloudLight;
  ctx.beginPath();
  ctx.arc(-28, 4, 22, 0, Math.PI * 2);
  ctx.arc(0, -10, 30, 0, Math.PI * 2);
  ctx.arc(30, 2, 24, 0, Math.PI * 2);
  ctx.rect(-28, -2, 58, 22);
  ctx.fill();

  ctx.restore();
}

/**
 * Draw layered distant cartoon mountains for depth.
 */
function drawDistantMountains(ctx) {
  // Far blue mountain range
  const farPeaks = [
    { x: -40, base: 310, peakX: 140, peakY: 165, endX: 340 },
    { x: 240, base: 310, peakX: 430, peakY: 140, endX: 650 },
    { x: 560, base: 310, peakX: 770, peakY: 155, endX: 980 },
    { x: 880, base: 310, peakX: 1120, peakY: 135, endX: 1340 },
  ];

  for (const p of farPeaks) {
    // Left sunlit face
    ctx.fillStyle = PALETTE.mountainFar;
    ctx.beginPath();
    ctx.moveTo(p.x, p.base);
    ctx.lineTo(p.peakX, p.peakY);
    ctx.lineTo(p.peakX + 25, p.base);
    ctx.closePath();
    ctx.fill();

    // Right shaded face
    ctx.fillStyle = PALETTE.mountainFarShade;
    ctx.beginPath();
    ctx.moveTo(p.peakX, p.peakY);
    ctx.lineTo(p.endX, p.base);
    ctx.lineTo(p.peakX + 25, p.base);
    ctx.closePath();
    ctx.fill();

    // Snow cap
    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    ctx.beginPath();
    ctx.moveTo(p.peakX, p.peakY);
    ctx.lineTo(p.peakX - 36, p.peakY + 38);
    ctx.lineTo(p.peakX - 10, p.peakY + 30);
    ctx.lineTo(p.peakX + 8, p.peakY + 40);
    ctx.lineTo(p.peakX + 36, p.peakY + 34);
    ctx.closePath();
    ctx.fill();
  }
}

/**
 * Draw rolling green hills behind the roadside.
 */
function drawRollingHills(ctx) {
  // Back hill wave
  ctx.fillStyle = PALETTE.hillBack;
  ctx.beginPath();
  ctx.moveTo(0, WORLD.horizonY + 45);
  ctx.quadraticCurveTo(220, 210, 460, 265);
  ctx.quadraticCurveTo(720, 315, 960, 235);
  ctx.quadraticCurveTo(1160, 195, WORLD.width, 255);
  ctx.lineTo(WORLD.width, WORLD.roadTopY);
  ctx.lineTo(0, WORLD.roadTopY);
  ctx.closePath();
  ctx.fill();

  // Closer hill wave
  ctx.fillStyle = PALETTE.hillFront;
  ctx.beginPath();
  ctx.moveTo(0, 295);
  ctx.quadraticCurveTo(180, 245, 380, 295);
  ctx.quadraticCurveTo(640, 240, 890, 292);
  ctx.quadraticCurveTo(1100, 250, WORLD.width, 288);
  ctx.lineTo(WORLD.width, WORLD.roadTopY);
  ctx.lineTo(0, WORLD.roadTopY);
  ctx.closePath();
  ctx.fill();
}

/**
 * Draw striped cartoon grass verges and small grass tufts.
 */
function drawGrassField(ctx) {
  // Upper verge
  ctx.fillStyle = PALETTE.grassLight;
  ctx.fillRect(0, 295, WORLD.width, WORLD.roadTopY - 295);

  // Lower verge
  ctx.fillStyle = PALETTE.grassLight;
  ctx.fillRect(0, WORLD.roadBottomY, WORLD.width, WORLD.height - WORLD.roadBottomY);

  // Subtle alternating lawn stripes
  ctx.fillStyle = PALETTE.grassDark;
  const stripeWidth = 80;
  for (let x = 0; x < WORLD.width; x += stripeWidth * 2) {
    ctx.fillRect(x, 295, stripeWidth, WORLD.roadTopY - 295);
    ctx.fillRect(x, WORLD.roadBottomY, stripeWidth, WORLD.height - WORLD.roadBottomY);
  }

  // Stylized grass tufts
  ctx.strokeStyle = PALETTE.grassTuft;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (const tuft of SCENERY.grassTufts) {
    ctx.beginPath();
    ctx.moveTo(tuft.x, tuft.y);
    ctx.lineTo(tuft.x - 6, tuft.y - 10);
    ctx.moveTo(tuft.x, tuft.y);
    ctx.lineTo(tuft.x, tuft.y - 13);
    ctx.moveTo(tuft.x, tuft.y);
    ctx.lineTo(tuft.x + 6, tuft.y - 10);
    ctx.stroke();
  }
}

/**
 * Draw the multi-lane racing road with red/white curbs, edge lines,
 * lane dashes, and subtle asphalt shading.
 */
function drawRoad(ctx) {
  const roadHeight = WORLD.roadBottomY - WORLD.roadTopY;
  const curbHeight = 14;

  // Base asphalt
  const roadGrad = ctx.createLinearGradient(0, WORLD.roadTopY, 0, WORLD.roadBottomY);
  roadGrad.addColorStop(0, PALETTE.roadShade);
  roadGrad.addColorStop(0.15, PALETTE.roadSurface);
  roadGrad.addColorStop(0.85, PALETTE.roadSurface);
  roadGrad.addColorStop(1, PALETTE.roadShade);

  ctx.fillStyle = roadGrad;
  ctx.fillRect(0, WORLD.roadTopY, WORLD.width, roadHeight);

  // Red & white racing rumble curbs along top and bottom edges (scrolling)
  const curbSegWidth = 48;
  const curbOffset = state.roadScroll % (curbSegWidth * 2);
  for (let x = -curbOffset; x < WORLD.width + curbSegWidth; x += curbSegWidth) {
    const segIndex = Math.floor((x + curbOffset) / curbSegWidth);
    const isRed = segIndex % 2 === 0;
    ctx.fillStyle = isRed ? PALETTE.curbRed : PALETTE.curbWhite;
    ctx.fillRect(x, WORLD.roadTopY - curbHeight, curbSegWidth + 1, curbHeight);
    ctx.fillRect(x, WORLD.roadBottomY, curbSegWidth + 1, curbHeight);
  }

  // Crisp outer white boundary lines
  ctx.fillStyle = PALETTE.roadEdge;
  ctx.fillRect(0, WORLD.roadTopY + 8, WORLD.width, 6);
  ctx.fillRect(0, WORLD.roadBottomY - 14, WORLD.width, 6);

  // Dashed yellow lane dividers (scrolling)
  const laneHeight = roadHeight / WORLD.laneCount;
  ctx.fillStyle = PALETTE.laneDash;
  const dashWidth = 64;
  const dashGap = 48;
  const dashPeriod = dashWidth + dashGap;
  const dashOffset = state.roadScroll % dashPeriod;
  const dashHeight = 7;

  for (let lane = 1; lane < WORLD.laneCount; lane++) {
    const y = WORLD.roadTopY + lane * laneHeight - dashHeight / 2;
    for (let x = -dashOffset; x < WORLD.width + dashPeriod; x += dashPeriod) {
      drawRoundedRect(ctx, x, y, dashWidth, dashHeight, 3);
    }
  }
}

/**
 * Draw a painted checkered finish/start strip across the road.
 */
function drawStartFinishBanner(ctx) {
  const startX = 250;
  const squareSize = 14;
  const rows = Math.floor((WORLD.roadBottomY - WORLD.roadTopY - 28) / squareSize);
  const startY = WORLD.roadTopY + 14;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < 2; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? "#ffffff" : "#0f172a";
      ctx.fillRect(
        startX + c * squareSize,
        startY + r * squareSize,
        squareSize,
        squareSize
      );
    }
  }
}

/**
 * Draw an array of stylized cartoon trees.
 */
function drawTrees(ctx, trees) {
  for (const tree of trees) {
    if (tree.type === "pine") {
      drawPineTree(ctx, tree.x, tree.y, tree.scale);
    } else {
      drawRoundTree(ctx, tree.x, tree.y, tree.scale);
    }
  }
}

/**
 * Draw a rounded leafy cartoon tree with shadow and highlight.
 */
function drawRoundTree(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Ground shadow
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(0, 2, 34, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Trunk
  ctx.fillStyle = PALETTE.trunk;
  drawRoundedRect(ctx, -8, -46, 16, 48, 4);

  // Crown base
  ctx.fillStyle = PALETTE.foliageDark;
  ctx.beginPath();
  ctx.arc(0, -68, 36, 0, Math.PI * 2);
  ctx.fill();

  // Mid canopy puffs
  ctx.fillStyle = PALETTE.foliageMid;
  ctx.beginPath();
  ctx.arc(-18, -62, 22, 0, Math.PI * 2);
  ctx.arc(18, -64, 21, 0, Math.PI * 2);
  ctx.arc(0, -82, 26, 0, Math.PI * 2);
  ctx.fill();

  // Top-left sunlit highlight
  ctx.fillStyle = PALETTE.foliageLight;
  ctx.beginPath();
  ctx.arc(-10, -84, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draw a stylized layered pine tree.
 */
function drawPineTree(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Ground shadow
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(0, 2, 28, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Trunk
  ctx.fillStyle = PALETTE.trunk;
  drawRoundedRect(ctx, -7, -34, 14, 36, 3);

  // Bottom tier
  ctx.fillStyle = PALETTE.pineDark;
  ctx.beginPath();
  ctx.moveTo(0, -80);
  ctx.lineTo(-34, -26);
  ctx.lineTo(34, -26);
  ctx.closePath();
  ctx.fill();

  // Middle tier
  ctx.fillStyle = PALETTE.pineLight;
  ctx.beginPath();
  ctx.moveTo(0, -104);
  ctx.lineTo(-28, -54);
  ctx.lineTo(28, -54);
  ctx.closePath();
  ctx.fill();

  // Top tier
  ctx.fillStyle = PALETTE.foliageLight;
  ctx.beginPath();
  ctx.moveTo(0, -124);
  ctx.lineTo(-18, -82);
  ctx.lineTo(18, -82);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/**
 * Draw the player cyclist and bicycle with rotating wheels and animated pedaling.
 */
function drawCyclist(ctx, cyclist) {
  const c = cyclist.colors;
  const wheelRadius = 24;
  const rearWheel = { x: -34, y: -wheelRadius };
  const frontWheel = { x: 34, y: -wheelRadius };
  const bottomBracket = { x: -4, y: -22 };
  const seatPost = { x: -17, y: -50 };
  const headTube = { x: 22, y: -52 };
  const crankRadius = 11;

  // Subtle torso bob synced with pedaling stroke
  const bobY = Math.sin(cyclist.pedalAngle * 2) * 1.8;

  // Pedal positions (opposite sides of the crank)
  const backPedal = {
    x: bottomBracket.x + Math.cos(cyclist.pedalAngle + Math.PI) * crankRadius,
    y: bottomBracket.y + Math.sin(cyclist.pedalAngle + Math.PI) * crankRadius,
  };
  const frontPedal = {
    x: bottomBracket.x + Math.cos(cyclist.pedalAngle) * crankRadius,
    y: bottomBracket.y + Math.sin(cyclist.pedalAngle) * crankRadius,
  };

  const hip = { x: seatPost.x + 2, y: seatPost.y - 6 + bobY };
  const shoulder = { x: 10, y: -74 + bobY };
  const handlebar = { x: 30, y: -58 };

  ctx.save();
  ctx.translate(cyclist.x, cyclist.y);
  ctx.scale(cyclist.scale, cyclist.scale);

  // Ground shadow under the bicycle
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(0, 2, 58, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Back leg (drawn behind the bike frame)
  drawCyclistLeg(ctx, hip, backPedal, c, true);

  // Rotating wheels
  drawBikeWheel(ctx, rearWheel.x, rearWheel.y, wheelRadius, cyclist.wheelAngle, c);
  drawBikeWheel(ctx, frontWheel.x, frontWheel.y, wheelRadius, cyclist.wheelAngle, c);

  // Bicycle frame
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = c.frame;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  // Rear triangle
  ctx.moveTo(rearWheel.x, rearWheel.y);
  ctx.lineTo(bottomBracket.x, bottomBracket.y);
  ctx.lineTo(seatPost.x, seatPost.y);
  ctx.closePath();
  // Main triangle
  ctx.moveTo(bottomBracket.x, bottomBracket.y);
  ctx.lineTo(headTube.x, headTube.y);
  ctx.lineTo(seatPost.x, seatPost.y);
  // Fork
  ctx.moveTo(headTube.x, headTube.y);
  ctx.lineTo(frontWheel.x, frontWheel.y);
  ctx.stroke();

  // Handlebar stem & drop bar
  ctx.strokeStyle = c.outline;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(headTube.x, headTube.y);
  ctx.lineTo(25, -60);
  ctx.lineTo(handlebar.x, handlebar.y);
  ctx.quadraticCurveTo(36, -56, 33, -49);
  ctx.stroke();

  // Seatpost & racing saddle
  ctx.strokeStyle = c.outline;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(seatPost.x, seatPost.y);
  ctx.lineTo(seatPost.x - 2, seatPost.y - 6);
  ctx.stroke();

  ctx.fillStyle = c.outline;
  ctx.beginPath();
  ctx.ellipse(seatPost.x - 2, seatPost.y - 7, 9, 3, -0.05, 0, Math.PI * 2);
  ctx.fill();

  // Chainring & crank arms
  ctx.fillStyle = c.metal;
  ctx.strokeStyle = c.outline;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(bottomBracket.x, bottomBracket.y, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = c.outline;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(bottomBracket.x, bottomBracket.y);
  ctx.lineTo(frontPedal.x, frontPedal.y);
  ctx.stroke();

  // Front pedal platform
  ctx.fillStyle = c.outline;
  ctx.fillRect(frontPedal.x - 4, frontPedal.y - 2, 8, 4);

  // Back arm
  ctx.strokeStyle = c.skinDark;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(shoulder.x, shoulder.y);
  ctx.lineTo(shoulder.x + 12, shoulder.y + 10);
  ctx.lineTo(handlebar.x - 1, handlebar.y);
  ctx.stroke();

  // Torso (aerodynamic racing tuck)
  ctx.fillStyle = c.jersey;
  ctx.strokeStyle = c.outline;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(hip.x - 6, hip.y + 2);
  ctx.quadraticCurveTo(hip.x - 8, shoulder.y - 4, shoulder.x + 2, shoulder.y - 4);
  ctx.lineTo(shoulder.x + 6, shoulder.y + 9);
  ctx.lineTo(hip.x + 8, hip.y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Yellow racing stripe on jersey
  ctx.strokeStyle = c.jerseyStripe;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(hip.x - 3, hip.y - 3);
  ctx.lineTo(shoulder.x + 2, shoulder.y + 3);
  ctx.stroke();

  // Head & aerodynamic helmet
  const headX = shoulder.x + 11;
  const headY = shoulder.y - 10;

  ctx.fillStyle = c.skin;
  ctx.strokeStyle = c.outline;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(headX, headY, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Sunglasses visor
  ctx.fillStyle = c.outline;
  ctx.fillRect(headX + 2, headY - 3, 7, 4);

  // Helmet shell
  ctx.fillStyle = c.helmet;
  ctx.beginPath();
  ctx.arc(headX - 1, headY - 3, 10.5, Math.PI * 0.95, Math.PI * 2.05);
  ctx.lineTo(headX - 15, headY - 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Helmet racing stripe
  ctx.fillStyle = c.helmetStripe;
  ctx.beginPath();
  ctx.arc(headX - 1, headY - 4, 8, Math.PI * 1.15, Math.PI * 1.75);
  ctx.fill();

  // Front leg (drawn over the bike frame)
  drawCyclistLeg(ctx, hip, frontPedal, c, false);

  // Front arm (jersey sleeve + forearm gripping bars)
  ctx.strokeStyle = c.jersey;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(shoulder.x, shoulder.y + 1);
  ctx.lineTo(shoulder.x + 10, shoulder.y + 8);
  ctx.stroke();

  ctx.strokeStyle = c.skin;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(shoulder.x + 9, shoulder.y + 7);
  ctx.lineTo(shoulder.x + 15, shoulder.y + 12);
  ctx.lineTo(handlebar.x, handlebar.y + 1);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw a rotating bicycle wheel with tire, rim, spokes, and hub.
 */
function drawBikeWheel(ctx, x, y, radius, angle, c) {
  ctx.save();
  ctx.translate(x, y);

  // Tire
  ctx.strokeStyle = c.tire;
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  // Inner rim
  ctx.strokeStyle = c.rim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, radius - 3, 0, Math.PI * 2);
  ctx.stroke();

  // Rotating spokes
  ctx.save();
  ctx.rotate(angle);
  ctx.strokeStyle = c.spoke;
  ctx.lineWidth = 1.4;
  const spokeCount = 6;
  for (let i = 0; i < spokeCount; i++) {
    const a = (i * Math.PI * 2) / spokeCount;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * (radius - 3), Math.sin(a) * (radius - 3));
    ctx.stroke();
  }
  ctx.restore();

  // Hub
  ctx.fillStyle = c.outline;
  ctx.beginPath();
  ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draw an articulated cyclist leg using 2-bone inverse kinematics.
 */
function drawCyclistLeg(ctx, hip, foot, c, isBack) {
  const thighLen = 20;
  const shinLen = 20;

  const dx = foot.x - hip.x;
  const dy = foot.y - hip.y;
  const dist = Math.min(Math.hypot(dx, dy), thighLen + shinLen - 0.5);

  const baseAngle = Math.atan2(dy, dx);
  const cosAngle =
    (thighLen * thighLen + dist * dist - shinLen * shinLen) / (2 * thighLen * dist);
  const kneeOffset = Math.acos(Math.max(-1, Math.min(1, cosAngle)));

  // Bend knee forward (towards +x)
  const kneeAngle = baseAngle - kneeOffset;
  const knee = {
    x: hip.x + Math.cos(kneeAngle) * thighLen,
    y: hip.y + Math.sin(kneeAngle) * thighLen,
  };

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Shorts / upper thigh
  ctx.strokeStyle = isBack ? "#0f172a" : c.shorts;
  ctx.lineWidth = 8.5;
  ctx.beginPath();
  ctx.moveTo(hip.x, hip.y);
  ctx.lineTo(hip.x + (knee.x - hip.x) * 0.68, hip.y + (knee.y - hip.y) * 0.68);
  ctx.stroke();

  // Exposed knee & lower leg
  ctx.strokeStyle = isBack ? c.skinDark : c.skin;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(hip.x + (knee.x - hip.x) * 0.68, hip.y + (knee.y - hip.y) * 0.68);
  ctx.lineTo(knee.x, knee.y);
  ctx.lineTo(foot.x, foot.y);
  ctx.stroke();

  // Cycling shoe
  ctx.fillStyle = isBack ? "#cbd5e1" : c.shoe;
  ctx.strokeStyle = c.outline;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(foot.x + 2, foot.y + 1, 6.5, 3.2, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw a crisp, non-intrusive sports-style title badge near the top.
 */
function drawTitleBadge(ctx) {
  const badgeW = 460;
  const badgeH = 74;
  const badgeX = (WORLD.width - badgeW) / 2;
  const badgeY = 24;

  ctx.save();

  // Drop shadow
  ctx.fillStyle = "rgba(15, 23, 42, 0.35)";
  drawRoundedRect(ctx, badgeX + 4, badgeY + 5, badgeW, badgeH, 16);

  // Badge panel
  ctx.fillStyle = "#0f172a";
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = 4;
  ctx.beginPath();
  traceRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 16);
  ctx.fill();
  ctx.stroke();

  // Title text
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#f8fafc";
  ctx.font = '800 30px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(CONFIG.title, WORLD.width / 2, badgeY + 30);

  // Subtitle text
  ctx.fillStyle = "#38bdf8";
  ctx.font = '600 14px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(CONFIG.subtitle.toUpperCase(), WORLD.width / 2, badgeY + 54);

  ctx.restore();
}

/**
 * Draw the arcade speedometer HUD in the top-left corner.
 */
function drawSpeedHUD(ctx) {
  const panelX = 24;
  const panelY = 24;
  const panelW = 196;
  const panelH = 74;

  const kmh = Math.round(player.speed * PLAYER_LIMITS.speedToKmh);
  const ratio =
    (player.speed - PLAYER_LIMITS.minSpeed) /
    (PLAYER_LIMITS.maxSpeed - PLAYER_LIMITS.minSpeed);
  const clampedRatio = Math.max(0, Math.min(1, ratio));

  ctx.save();

  // Drop shadow
  ctx.fillStyle = "rgba(15, 23, 42, 0.35)";
  drawRoundedRect(ctx, panelX + 3, panelY + 4, panelW, panelH, 14);

  // Panel background
  ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 3;
  ctx.beginPath();
  traceRoundedRect(ctx, panelX, panelY, panelW, panelH, 14);
  ctx.fill();
  ctx.stroke();

  // Label
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#94a3b8";
  ctx.font = '700 11px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText("SPEED", panelX + 16, panelY + 19);

  // Numeric readout
  ctx.fillStyle = "#f8fafc";
  ctx.font = '800 28px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(String(kmh), panelX + 16, panelY + 42);

  // Unit
  ctx.fillStyle = "#38bdf8";
  ctx.font = '700 13px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText("KM/H", panelX + 68, panelY + 45);

  // Speed gauge track
  const barX = panelX + 16;
  const barY = panelY + 57;
  const barW = panelW - 32;
  const barH = 8;

  ctx.fillStyle = "#334155";
  drawRoundedRect(ctx, barX, barY, barW, barH, 4);

  // Active speed gauge fill
  let barColor = "#38bdf8";
  if (clampedRatio > 0.8) {
    barColor = "#ef4444";
  } else if (clampedRatio > 0.55) {
    barColor = "#fde047";
  }
  ctx.fillStyle = barColor;
  const fillW = Math.max(8, barW * clampedRatio);
  drawRoundedRect(ctx, barX, barY, fillW, barH, 4);

  ctx.restore();
}

/**
 * Draw dynamic transparent blue/cyan aerodynamic drafting zones behind every AI cyclist.
 * Highlights the active zone brightly when the player is drafting inside it.
 */
function drawAllDraftZones(ctx, rivals, activeTarget) {
  for (const rival of rivals) {
    const isActive = activeTarget && activeTarget.id === rival.id;
    drawSingleDraftZone(ctx, rival, isActive);
  }
}

/**
 * Draw a single aerodynamic slipstream pocket behind a cyclist.
 */
function drawSingleDraftZone(ctx, lead, isActive) {
  const zoneLen = lead.draftZone.length - 44; // visual trail starts behind rear wheel
  const startX = lead.x - 42;
  const endX = startX - zoneLen;
  const centerY = lead.y - 24;
  const frontHalfH = 20;
  const backHalfH = 30;
  const pulse = isActive
    ? 0.85 + Math.sin(state.elapsedTime * 12) * 0.15
    : 0.65 + Math.sin(state.elapsedTime * 4 + lead.phase) * 0.15;

  ctx.save();

  // Aerodynamic teardrop / funnel gradient
  const grad = ctx.createLinearGradient(startX, centerY, endX, centerY);
  if (isActive) {
    grad.addColorStop(0, `rgba(56, 189, 248, ${0.42 * pulse})`);
    grad.addColorStop(0.6, `rgba(14, 165, 233, ${0.28 * pulse})`);
    grad.addColorStop(1, "rgba(56, 189, 248, 0.04)");
  } else {
    grad.addColorStop(0, `rgba(56, 189, 248, ${0.22 * pulse})`);
    grad.addColorStop(0.65, `rgba(14, 165, 233, ${0.12 * pulse})`);
    grad.addColorStop(1, "rgba(56, 189, 248, 0.02)");
  }

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(startX, centerY - frontHalfH);
  ctx.quadraticCurveTo(startX - zoneLen * 0.45, centerY - backHalfH, endX, centerY - backHalfH * 0.72);
  ctx.lineTo(endX, centerY + backHalfH * 0.72);
  ctx.quadraticCurveTo(startX - zoneLen * 0.45, centerY + backHalfH, startX, centerY + frontHalfH);
  ctx.closePath();
  ctx.fill();

  // Crisp aerodynamic outline when active, subtle dashed outline otherwise
  ctx.strokeStyle = isActive
    ? `rgba(186, 230, 253, ${0.9 * pulse})`
    : `rgba(56, 189, 248, ${0.35 * pulse})`;
  ctx.lineWidth = isActive ? 2.5 : 1.5;
  if (!isActive) {
    ctx.setLineDash([8, 6]);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  // Flowing chevrons inside the safe drafting pocket
  const chevronCount = 3;
  const chevronSpeed = isActive ? 2.2 : 1.0;
  for (let i = 0; i < chevronCount; i++) {
    const progress = ((state.elapsedTime * chevronSpeed + i / chevronCount) % 1);
    const cx = endX + 18 + progress * (zoneLen - 34);
    const alpha = Math.sin(progress * Math.PI) * (isActive ? 0.9 : 0.42);
    ctx.strokeStyle = `rgba(224, 242, 254, ${alpha.toFixed(2)})`;
    ctx.lineWidth = isActive ? 2.6 : 1.8;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 7, centerY - 9);
    ctx.lineTo(cx + 4, centerY);
    ctx.lineTo(cx - 7, centerY + 9);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draw a brief floating notification when the player enters or leaves a drafting zone.
 */
function drawDraftNotice(ctx) {
  if (state.draftNotice.timer <= 0 || !state.draftNotice.text) {
    return;
  }

  const ratio = state.draftNotice.timer / state.draftNotice.duration;
  const alpha = Math.min(1, ratio * 2.2);
  const floatOffset = (1 - ratio) * 14;
  const x = WORLD.width / 2;
  const y = WORLD.roadTopY - 38 - floatOffset;

  ctx.save();
  ctx.globalAlpha = alpha;

  const badgeW = 248;
  const badgeH = 34;
  ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
  ctx.strokeStyle = state.draftNotice.color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  traceRoundedRect(ctx, x - badgeW / 2, y - badgeH / 2, badgeW, badgeH, 10);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = state.draftNotice.color;
  ctx.font = '800 13px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(state.draftNotice.text, x, y + 1);

  ctx.restore();
}

/**
 * Draw a relaxed bottom training hint bar for Level 1 (no timer or pressure).
 */
function drawTrainingBar(ctx) {
  const barW = 760;
  const barH = 38;
  const barX = (WORLD.width - barW) / 2;
  const barY = WORLD.height - barH - 18;

  ctx.save();

  ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
  ctx.strokeStyle = player.isDrafting ? "#38bdf8" : "#64748b";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  traceRoundedRect(ctx, barX, barY, barW, barH, 12);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = '700 13px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

  if (state.level1.allComplete) {
    ctx.fillStyle = "#4ade80";
    ctx.fillText(
      "LEVEL 1 COMPLETE! All drafting training objectives mastered — keep riding or practice combos!",
      WORLD.width / 2,
      barY + barH / 2 + 1
    );
  } else if (player.isDrafting) {
    ctx.fillStyle = "#7dd3fc";
    ctx.fillText(
      `GREAT POSITION! Stay tucked behind ${player.draftTarget.name} to save stamina & build your combo.`,
      WORLD.width / 2,
      barY + barH / 2 + 1
    );
  } else {
    ctx.fillStyle = "#e2e8f0";
    ctx.fillText(
      "ARROW KEYS / WASD to steer & pace  •  Tuck into a cyan drafting zone behind a rider to conserve energy",
      WORLD.width / 2,
      barY + barH / 2 + 1
    );
  }

  ctx.restore();
}

/**
 * Resolve reliable sprite-based collisions between the player and AI cyclists.
 * Separates overlapping hitboxes along the shallowest axis without pushing
 * the player off the playable road, and applies cooldown-guarded penalties.
 */
function resolvePlayerCyclistCollisions() {
  for (const rival of aiCyclists) {
    if (!checkCyclistCollision(player, rival)) {
      continue;
    }

    const boxP = getCyclistBounds(player);
    const boxR = getCyclistBounds(rival);

    const overlapLeft = boxP.right - boxR.left;
    const overlapRight = boxR.right - boxP.left;
    const overlapTop = boxP.bottom - boxR.top;
    const overlapBottom = boxR.bottom - boxP.top;

    const minOverlapX = Math.min(overlapLeft, overlapRight);
    const minOverlapY = Math.min(overlapTop, overlapBottom);

    // Push player out cleanly along the shallowest penetration axis
    if (minOverlapX < minOverlapY) {
      if (overlapLeft < overlapRight) {
        player.x -= overlapLeft + 2;
      } else {
        player.x += overlapRight + 2;
      }
      player.vx = 0;
    } else {
      if (overlapTop < overlapBottom) {
        player.y -= overlapTop + 2;
      } else {
        player.y += overlapBottom + 2;
      }
      player.vy = 0;
    }

    // Re-clamp to playable road boundaries so separation never glitches off-road
    player.x = Math.max(PLAYER_LIMITS.minX, Math.min(PLAYER_LIMITS.maxX, player.x));
    player.y = Math.max(PLAYER_LIMITS.minY, Math.min(PLAYER_LIMITS.maxY, player.y));

    if (state.hitCooldown <= 0) {
      state.hitCooldown = 0.9;
      playSfx("collision");
      player.speed = Math.max(PLAYER_LIMITS.minSpeed, player.speed - 55);
      player.energy = Math.max(0, player.energy - 8);
      state.draftCombo = 1;
      state.draftTime = 0;
      showNotice("RIDER BUMP! -8 STAMINA", "#f97316");
    }
  }
}

/**
 * Evaluate Level 1 training objectives and trigger positive feedback notices.
 */
function updateLevel1Objectives() {
  const o = state.level1;

  if (!o.completed.entries && o.draftEntries >= o.draftEntriesGoal) {
    o.completed.entries = true;
    addScore(100);
    showNotice("OBJECTIVE COMPLETE: +100 PTS!", "#22c55e");
  }
  if (!o.completed.hold && o.bestDraftHold >= o.draftHoldGoal) {
    o.completed.hold = true;
    addScore(100);
    showNotice("OBJECTIVE COMPLETE: +100 PTS!", "#22c55e");
  }
  if (!o.completed.energy && o.energySaved >= o.energySavedGoal) {
    o.completed.energy = true;
    addScore(100);
    showNotice("OBJECTIVE COMPLETE: +100 PTS!", "#22c55e");
  }

  if (
    state.level === 1 &&
    !o.allComplete &&
    o.completed.entries &&
    o.completed.hold &&
    o.completed.energy
  ) {
    o.allComplete = true;
    addScore(250);
    showLevelCompleteScreen();
  }
}

/**
 * Update the Level 2 race timer and challenge objectives.
 */
function updateLevel2Challenge(dt) {
  const l2 = state.level2;
  if (l2.finished) {
    return;
  }

  l2.timeRemaining = Math.max(0, l2.timeRemaining - dt);

  if (!l2.completed.score && state.score >= l2.scoreGoal) {
    l2.completed.score = true;
    showNotice("CHALLENGE DONE: 400 SCORE!", "#22c55e");
  }
  if (!l2.completed.hold && state.level1.bestDraftHold >= l2.draftHoldGoal) {
    l2.completed.hold = true;
    showNotice("CHALLENGE DONE: 3s DRAFT HOLD!", "#22c55e");
  }

  if (l2.completed.score && l2.completed.hold) {
    l2.finished = true;
    showLevelCompleteScreen("LEVEL 2 COMPLETE", "Pack Racing Mastered!", false);
  } else if (l2.blockerHits >= l2.maxBlockerHits) {
    l2.finished = true;
    showLevelCompleteScreen("RACE OVER", "Too Many Blocker Hits!", true);
  } else if (l2.timeRemaining <= 0) {
    l2.finished = true;
    showLevelCompleteScreen("TIME UP", "Try Drafting Earlier!", true);
  }
}

/**
 * Draw a compact countdown race timer below the title badge during Level 2.
 */
function drawRaceTimerHUD(ctx) {
  const isLevel2 = state.level === 2;
  const t = state.level2.timeRemaining;
  const urgent = isLevel2 && t <= 10;
  const badgeW = 156;
  const badgeH = 36;
  const badgeX = (WORLD.width - badgeW) / 2;
  const badgeY = 108;

  ctx.save();
  ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
  ctx.strokeStyle = urgent ? "#ef4444" : isLevel2 ? "#fde047" : "#38bdf8";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  traceRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 10);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = urgent ? "#fca5a5" : "#f8fafc";
  ctx.font = '800 15px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(
    isLevel2 ? `TIME ${t.toFixed(1)}s` : "TRAINING • FREE",
    WORLD.width / 2,
    badgeY + badgeH / 2 + 1
  );
  ctx.restore();
}

/**
 * Display the level completion modal with final stats and performance rating.
 */
function showLevelCompleteScreen(badgeText, titleText, isLose) {
  state.paused = true;
  state.keys.clear();
  playSfx(isLose ? "lose" : "win");

  const score = Math.floor(state.score);
  const draftTime = state.totalDraftTime;
  const energySaved = Math.floor(state.level1.energySaved);

  let stars = "★☆☆";
  let rating = isLose ? "TRY AGAIN" : "BRONZE RATING";
  if (!isLose && score >= 450 && draftTime >= 10) {
    stars = "★★★";
    rating = "GOLD RATING";
  } else if (!isLose && (score >= 250 || draftTime >= 6)) {
    stars = "★★☆";
    rating = "SILVER RATING";
  } else if (isLose) {
    stars = "☆☆☆";
  }

  const overlay = document.getElementById("levelCompleteOverlay");
  const badgeEl = overlay ? overlay.querySelector(".modal-badge") : null;
  const titleEl = document.getElementById("completeTitle");
  const statScore = document.getElementById("statScore");
  const statDraftTime = document.getElementById("statDraftTime");
  const statEnergySaved = document.getElementById("statEnergySaved");
  const ratingStars = document.getElementById("ratingStars");
  const ratingLabel = document.getElementById("ratingLabel");
  const continueBtn = document.getElementById("continueBtn");

  if (badgeEl) {
    badgeEl.textContent = badgeText || "LEVEL 1 COMPLETE";
    badgeEl.style.background = isLose ? "#ef4444" : "#22c55e";
    badgeEl.style.color = isLose ? "#fef2f2" : "#052e16";
  }
  if (titleEl) titleEl.textContent = titleText || "Drafting Mastered!";
  if (statScore) statScore.textContent = String(score);
  if (statDraftTime) statDraftTime.textContent = `${draftTime.toFixed(1)}s`;
  if (statEnergySaved) statEnergySaved.textContent = String(energySaved);
  if (ratingStars) ratingStars.textContent = stars;
  if (ratingLabel) ratingLabel.textContent = rating;
  if (continueBtn) {
    continueBtn.style.display = !isLose && state.level === 1 ? "" : "none";
  }
  if (overlay) overlay.classList.remove("hidden");
}

/**
 * Hide the completion overlay.
 */
function hideLevelCompleteScreen() {
  const overlay = document.getElementById("levelCompleteOverlay");
  if (overlay) overlay.classList.add("hidden");
}

/**
 * Reset player, score, drafting stats, and AI pack for the current level.
 */
function resetRunState() {
  state.paused = false;
  state.keys.clear();
  state.score = 0;
  state.draftTime = 0;
  state.totalDraftTime = 0;
  state.draftCombo = 1;
  state.particles = [];
  state.particleTimer = 0;
  state.blockers = [];
  state.hitCooldown = 0;
  state.draftNotice.timer = 0;

  player.x = 340;
  player.y = getLaneY(1);
  player.vx = 0;
  player.vy = 0;
  player.speed = PLAYER_LIMITS.cruiseSpeed;
  player.energy = player.maxEnergy;
  player.isDrafting = false;
  player.draftTarget = null;

  state.level1 = {
    draftEntries: 0,
    draftEntriesGoal: 3,
    bestDraftHold: 0,
    draftHoldGoal: 4.0,
    energySaved: 0,
    energySavedGoal: 30,
    completed: { entries: false, hold: false, energy: false },
    allComplete: false,
  };

  state.level2 = {
    timeRemaining: 45.0,
    timeLimit: 45.0,
    scoreGoal: 400,
    draftHoldGoal: 3.0,
    blockerHits: 0,
    maxBlockerHits: 3,
    completed: { score: false, hold: false },
    finished: false,
  };

  aiCyclists = createAICyclists();
}

/**
 * Restart Level 1 cleanly from the completion screen.
 */
function restartLevel() {
  hideLevelCompleteScreen();
  state.level = 1;
  CONFIG.subtitle = "Level 1 • Drafting Training";
  resetRunState();
}

/**
 * Transition to Level 2 with more dynamic AI pack movement, faster speeds,
 * tighter drafting zones, and lively scrolling track scenery.
 */
function startLevel2() {
  hideLevelCompleteScreen();
  hideMainMenu();
  const pauseOverlay = document.getElementById("pauseOverlay");
  if (pauseOverlay) pauseOverlay.classList.add("hidden");
  state.level = 2;
  CONFIG.subtitle = "Level 2 • Pack Racing";
  resetRunState();

  // Give Level 2 AI cyclists faster speeds, larger surges, wider sway, lane changes, and tighter draft zones
  aiCyclists.forEach((rival, idx) => {
    rival.baseSpeed = 232 + idx * 7;
    rival.speedVariance = 24;
    rival.swayAmp = 10;
    rival.swayFreq = 1.45 + idx * 0.25;
    rival.targetLane = rival.lane;
    rival.laneChangeTimer = 2.0 + idx * 1.4;
    rival.draftZone = { length: 145, halfWidth: 26 };
  });

  state.blockers = createLevel2Blockers();
  showNotice("LEVEL 2 START — WATCH FOR BLOCKERS!", "#fde047");
}

/**
 * Create fair, clearly telegraphed moving road blockers for Level 2.
 */
function createLevel2Blockers() {
  return [
    {
      x: 560,
      y: getLaneY(0),
      minY: WORLD.roadTopY + 34,
      maxY: WORLD.roadBottomY - 26,
      dir: 1,
      speed: 78,
      width: 30,
      height: 44,
    },
    {
      x: 920,
      y: getLaneY(2),
      minY: WORLD.roadTopY + 34,
      maxY: WORLD.roadBottomY - 26,
      dir: -1,
      speed: 92,
      width: 30,
      height: 44,
    },
  ];
}

/**
 * Move Level 2 blockers smoothly along their designated vertical road tracks
 * and check for player collisions.
 */
function updateBlockers(dt) {
  for (const b of state.blockers) {
    b.y += b.dir * b.speed * dt;
    if (b.y >= b.maxY) {
      b.y = b.maxY;
      b.dir = -1;
    } else if (b.y <= b.minY) {
      b.y = b.minY;
      b.dir = 1;
    }

    if (state.hitCooldown <= 0 && checkBlockerCollision(player, b)) {
      state.hitCooldown = 1.1;
      state.level2.blockerHits += 1;
      playSfx("collision");
      player.speed = Math.max(PLAYER_LIMITS.minSpeed, player.speed - 75);
      player.energy = Math.max(0, player.energy - 12);
      state.draftCombo = 1;
      state.draftTime = 0;
      showNotice(
        `BLOCKER HIT! (${state.level2.blockerHits}/${state.level2.maxBlockerHits})`,
        "#ef4444"
      );
    }
  }
}

/**
 * Check axis-aligned overlap between the player's road footprint and a blocker.
 */
function checkBlockerCollision(cyclist, blocker) {
  const box = getCyclistBounds(cyclist);
  const bLeft = blocker.x - blocker.width / 2;
  const bRight = blocker.x + blocker.width / 2;
  const bTop = blocker.y - blocker.height / 2;
  const bBottom = blocker.y + blocker.height / 2;

  return (
    box.left < bRight &&
    box.right > bLeft &&
    box.top < bBottom &&
    box.bottom > bTop
  );
}

/**
 * Draw Level 2 moving blockers along with dashed warning travel tracks.
 */
function drawBlockers(ctx, blockers) {
  for (const b of blockers) {
    ctx.save();

    // Dashed vertical travel path indicator so players can anticipate movement
    ctx.strokeStyle = "rgba(251, 191, 36, 0.35)";
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(b.x, b.minY - 8);
    ctx.lineTo(b.x, b.maxY + 8);
    ctx.stroke();
    ctx.setLineDash([]);

    // Ground shadow
    ctx.fillStyle = "rgba(15, 23, 42, 0.3)";
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + b.height / 2 + 2, 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Striped orange/white barricade body
    const left = b.x - b.width / 2;
    const top = b.y - b.height / 2;
    ctx.fillStyle = "#f97316";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    traceRoundedRect(ctx, left, top, b.width, b.height, 6);
    ctx.fill();
    ctx.stroke();

    // Reflective white stripes
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(left + 3, top + 9, b.width - 6, 7);
    ctx.fillRect(left + 3, top + 26, b.width - 6, 7);

    // Flashing amber warning beacon on top
    const flash = Math.sin(state.elapsedTime * 14) > 0;
    ctx.fillStyle = flash ? "#fde047" : "#d97706";
    ctx.beginPath();
    ctx.arc(b.x, top - 3, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
}

/**
 * Draw colorful scrolling roadside racing flags along the top verge in Level 2.
 */
function drawLevel2SceneryFlags(ctx) {
  const spacing = 160;
  const offset = (state.roadScroll * 0.75) % spacing;
  const flagColors = ["#ef4444", "#fde047", "#38bdf8", "#22c55e"];

  ctx.save();
  for (let i = -1; i <= Math.ceil(WORLD.width / spacing) + 1; i++) {
    const x = i * spacing - offset;
    const baseY = WORLD.roadTopY - 14;
    const color = flagColors[(Math.abs(i)) % flagColors.length];

    // Pole
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.lineTo(x, baseY - 46);
    ctx.stroke();

    // Fluttering pennant
    const wave = Math.sin(state.elapsedTime * 7 + i) * 3;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, baseY - 46);
    ctx.lineTo(x - 24, baseY - 38 + wave);
    ctx.lineTo(x, baseY - 30);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Draw scrolling trees synced with road speed for a stronger sense of motion in Level 2.
 */
function drawScrollingTrees(ctx, trees) {
  const wrapWidth = WORLD.width + 160;
  const offset = state.roadScroll * 0.65;

  for (const tree of trees) {
    let x = ((tree.x - offset) % wrapWidth + wrapWidth) % wrapWidth - 80;
    if (tree.type === "pine") {
      drawPineTree(ctx, x, tree.y, tree.scale);
    } else {
      drawRoundTree(ctx, x, tree.y, tree.scale);
    }
  }
}

/**
 * Draw subtle scrolling speed chevrons painted onto the asphalt in Level 2.
 */
function drawRoadArrows(ctx) {
  const roadHeight = WORLD.roadBottomY - WORLD.roadTopY;
  const laneHeight = roadHeight / WORLD.laneCount;
  const spacing = 320;
  const offset = state.roadScroll % spacing;

  ctx.save();
  ctx.strokeStyle = "rgba(248, 250, 252, 0.22)";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (let lane = 0; lane < WORLD.laneCount; lane++) {
    const cy = WORLD.roadTopY + laneHeight * (lane + 0.5);
    for (let x = -offset; x < WORLD.width + spacing; x += spacing) {
      ctx.beginPath();
      ctx.moveTo(x - 14, cy - 16);
      ctx.lineTo(x + 8, cy);
      ctx.lineTo(x - 14, cy + 16);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Trigger a floating feedback notice above the road.
 */
function showNotice(text, color) {
  state.draftNotice.text = text;
  state.draftNotice.color = color;
  state.draftNotice.timer = 2.0;
  state.draftNotice.duration = 2.0;
}

/**
 * Draw the Level 1 Objectives checklist panel below the Score HUD.
 */
function drawObjectivesHUD(ctx) {
  const o = state.level1;
  const l2 = state.level2;
  const isLevel2 = state.level === 2;
  const panelW = 248;
  const panelH = 112;
  const panelX = WORLD.width - panelW - 24;
  const panelY = 110;

  const items = isLevel2
    ? [
        {
          label: "Reach draft score",
          done: l2.completed.score,
          text: `${Math.min(Math.floor(state.score), l2.scoreGoal)}/${l2.scoreGoal}`,
          progress: Math.min(1, state.score / l2.scoreGoal),
        },
        {
          label: "Hold a draft",
          done: l2.completed.hold,
          text: `${Math.min(o.bestDraftHold, l2.draftHoldGoal).toFixed(1)}/${l2.draftHoldGoal.toFixed(1)}s`,
          progress: Math.min(1, o.bestDraftHold / l2.draftHoldGoal),
        },
        {
          label: "Blocker hits",
          done: false,
          text: `${l2.blockerHits}/${l2.maxBlockerHits}`,
          progress: Math.min(1, l2.blockerHits / l2.maxBlockerHits),
        },
      ]
    : [
        {
          label: "Enter draft zones",
          done: o.completed.entries,
          text: `${Math.min(o.draftEntries, o.draftEntriesGoal)}/${o.draftEntriesGoal}`,
          progress: Math.min(1, o.draftEntries / o.draftEntriesGoal),
        },
        {
          label: "Hold a draft",
          done: o.completed.hold,
          text: `${Math.min(o.bestDraftHold, o.draftHoldGoal).toFixed(1)}/${o.draftHoldGoal.toFixed(1)}s`,
          progress: Math.min(1, o.bestDraftHold / o.draftHoldGoal),
        },
        {
          label: "Conserve energy",
          done: o.completed.energy,
          text: `${Math.min(Math.floor(o.energySaved), o.energySavedGoal)}/${o.energySavedGoal}`,
          progress: Math.min(1, o.energySaved / o.energySavedGoal),
        },
      ];

  ctx.save();

  // Drop shadow
  ctx.fillStyle = "rgba(15, 23, 42, 0.35)";
  drawRoundedRect(ctx, panelX + 3, panelY + 4, panelW, panelH, 12);

  // Panel background
  ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
  ctx.strokeStyle = o.allComplete && !isLevel2 ? "#22c55e" : isLevel2 ? "#fde047" : "#475569";
  ctx.lineWidth = o.allComplete || isLevel2 ? 3 : 2.5;
  ctx.beginPath();
  traceRoundedRect(ctx, panelX, panelY, panelW, panelH, 12);
  ctx.fill();
  ctx.stroke();

  // Header
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = o.allComplete && !isLevel2 ? "#4ade80" : isLevel2 ? "#fde047" : "#38bdf8";
  ctx.font = '800 11px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(
    isLevel2
      ? "LEVEL 2 CHALLENGES"
      : o.allComplete
      ? "LEVEL 1 OBJECTIVES • DONE!"
      : "LEVEL 1 OBJECTIVES",
    panelX + 14,
    panelY + 18
  );

  // Objective rows
  items.forEach((item, idx) => {
    const rowY = panelY + 40 + idx * 25;
    ctx.textAlign = "left";
    ctx.fillStyle = item.done ? "#4ade80" : "#e2e8f0";
    ctx.font = '700 12px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(`${item.done ? "✓" : "○"} ${item.label}`, panelX + 14, rowY);

    ctx.textAlign = "right";
    ctx.fillStyle = item.done ? "#4ade80" : "#94a3b8";
    ctx.font = '700 11px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(item.text, panelX + panelW - 14, rowY);

    // Thin progress underline
    const barX = panelX + 30;
    const barY = rowY + 9;
    const barW = panelW - 44;
    ctx.fillStyle = "#334155";
    drawRoundedRect(ctx, barX, barY, barW, 3, 1.5);
    ctx.fillStyle = item.done ? "#22c55e" : "#38bdf8";
    if (item.progress > 0) {
      drawRoundedRect(ctx, barX, barY, Math.max(4, barW * item.progress), 3, 1.5);
    }
  });

  ctx.restore();
}

/**
 * Draw animated aerodynamic airflow lines streaming around the drafting player.
 */
function drawDraftAirflow(ctx, cyclist) {
  const t = state.elapsedTime * 14;
  ctx.save();
  ctx.lineCap = "round";

  const streaks = [
    { dy: -78, len: 52, speed: 1.0, phase: 0.0 },
    { dy: -56, len: 66, speed: 1.25, phase: 1.4 },
    { dy: -36, len: 58, speed: 1.1, phase: 2.8 },
    { dy: -18, len: 46, speed: 0.9, phase: 4.1 },
  ];

  for (const s of streaks) {
    const travel = ((t * s.speed + s.phase) % 1.6) / 1.6;
    const xStart = cyclist.x + 68 - travel * 160;
    const y = cyclist.y + s.dy + Math.sin(t + s.phase) * 3;
    const alpha = Math.sin(travel * Math.PI) * 0.85;

    ctx.strokeStyle = `rgba(186, 230, 253, ${alpha.toFixed(2)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(xStart, y);
    ctx.quadraticCurveTo(xStart - s.len * 0.5, y - 5, xStart - s.len, y);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Return the visual stamina state metadata for high, medium, and low energy.
 */
function getStaminaState(ratio, isDrafting) {
  if (isDrafting) {
    return { label: "DRAFT", color: "#38bdf8", border: "#38bdf8", pulse: false };
  }
  if (ratio >= 0.6) {
    return { label: "HIGH", color: "#22c55e", border: "#22c55e", pulse: false };
  }
  if (ratio >= 0.25) {
    return { label: "MED", color: "#f59e0b", border: "#f59e0b", pulse: false };
  }
  return { label: "LOW", color: "#ef4444", border: "#ef4444", pulse: true };
}

/**
 * Draw subtle horizontal high-speed motion lines when riding fast.
 */
function drawSpeedLines(ctx) {
  const intensity = Math.min(1, (player.speed - 260) / 100);
  const t = state.elapsedTime * 18;
  ctx.save();
  ctx.strokeStyle = `rgba(255, 255, 255, ${(0.18 * intensity).toFixed(2)})`;
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";

  for (let i = 0; i < 6; i++) {
    const y = WORLD.roadTopY + 36 + i * 44;
    const x = WORLD.width - (((t * (110 + i * 28) + i * 210) % (WORLD.width + 200)));
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - (55 + intensity * 45), y);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draw the energy / stamina bar with percentage, high/med/low visual states,
 * low-energy pulse warning, and active DRAFTING badge.
 */
function drawEnergyHUD(ctx) {
  const panelX = 24;
  const panelY = 110;
  const panelW = 216;
  const panelH = 60;
  const ratio = Math.max(0, Math.min(1, player.energy / player.maxEnergy));
  const stamina = getStaminaState(ratio, player.isDrafting);
  const lowPulse = stamina.pulse ? 0.6 + Math.sin(state.elapsedTime * 10) * 0.4 : 1;

  ctx.save();

  // Drop shadow
  ctx.fillStyle = "rgba(15, 23, 42, 0.35)";
  drawRoundedRect(ctx, panelX + 3, panelY + 4, panelW, panelH, 12);

  // Panel background
  ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
  ctx.strokeStyle = stamina.pulse
    ? `rgba(239, 68, 68, ${lowPulse.toFixed(2)})`
    : stamina.border;
  ctx.lineWidth = stamina.pulse || player.isDrafting ? 3 : 2.5;
  ctx.beginPath();
  traceRoundedRect(ctx, panelX, panelY, panelW, panelH, 12);
  ctx.fill();
  ctx.stroke();

  // Label, state tag, and percentage
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = "#94a3b8";
  ctx.font = '700 11px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText("STAMINA", panelX + 16, panelY + 19);

  // Small state pill (HIGH / MED / LOW / DRAFT)
  ctx.fillStyle = stamina.color;
  ctx.font = '800 10px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(`• ${stamina.label}`, panelX + 72, panelY + 19);

  ctx.textAlign = "right";
  ctx.fillStyle = stamina.pulse ? "#fca5a5" : "#f8fafc";
  ctx.font = '800 13px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(`${Math.round(player.energy)}%`, panelX + panelW - 16, panelY + 19);

  // Energy bar track
  const barX = panelX + 16;
  const barY = panelY + 34;
  const barW = panelW - 32;
  const barH = 12;

  ctx.fillStyle = "#334155";
  drawRoundedRect(ctx, barX, barY, barW, barH, 6);

  // Active stamina fill
  ctx.save();
  if (stamina.pulse) {
    ctx.globalAlpha = lowPulse;
  }
  ctx.fillStyle = stamina.color;
  const fillW = Math.max(ratio > 0 ? 8 : 0, barW * ratio);
  if (fillW > 0) {
    drawRoundedRect(ctx, barX, barY, fillW, barH, 6);
  }
  ctx.restore();

  // Subtle threshold ticks at 25% and 60%
  ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
  ctx.fillRect(barX + barW * 0.25, barY, 2, barH);
  ctx.fillRect(barX + barW * 0.6, barY, 2, barH);

  // Floating DRAFTING ACTIVE indicator badge when active
  if (player.isDrafting) {
    const badgeX = panelX + panelW + 12;
    const badgeY = panelY + 9;
    const badgeW = 166;
    const badgeH = 42;

    ctx.fillStyle = "#0ea5e9";
    ctx.strokeStyle = "#e0f2fe";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    traceRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = '800 13px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText("DRAFTING ACTIVE", badgeX + badgeW / 2, badgeY + 15);
    ctx.fillStyle = "#fef08a";
    ctx.font = '800 10px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(`${state.draftCombo}x COMBO • +${18 * state.draftCombo}/s`, badgeX + badgeW / 2, badgeY + 30);
  }

  ctx.restore();
}

/**
 * Spawn a glowing cyan/white energy-saving particle near the drafting cyclist.
 */
function spawnDraftParticle(cyclist) {
  state.particles.push({
    x: cyclist.x + 28 + (Math.random() - 0.5) * 44,
    y: cyclist.y - 24 + (Math.random() - 0.5) * 52,
    vx: -70 - Math.random() * 80,
    vy: -22 + (Math.random() - 0.5) * 28,
    radius: 2.5 + Math.random() * 3.5,
    life: 0.45 + Math.random() * 0.25,
    maxLife: 0.7,
    color: Math.random() > 0.35 ? "#7dd3fc" : "#fef08a",
  });
}

/**
 * Update and prune active energy-saving particles.
 */
function updateParticles(dt) {
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) {
      state.particles.splice(i, 1);
    }
  }
}

/**
 * Render active energy-saving particles.
 */
function drawParticles(ctx) {
  ctx.save();
  for (const p of state.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * (0.6 + alpha * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Add points to the current score and persist the best score in localStorage.
 */
function addScore(points) {
  state.score += points;
  const rounded = Math.floor(state.score);
  if (rounded > state.bestScore) {
    state.bestScore = rounded;
    try {
      localStorage.setItem("g0216_best_score", String(state.bestScore));
    } catch (_err) {
      // Ignore storage errors in restricted contexts
    }
  }
}

/**
 * Draw the score, best score, and drafting combo multiplier HUD in the top-right corner.
 */
function drawScoreHUD(ctx) {
  const panelW = 212;
  const panelH = 74;
  const panelX = WORLD.width - panelW - 24;
  const panelY = 24;

  ctx.save();

  // Drop shadow
  ctx.fillStyle = "rgba(15, 23, 42, 0.35)";
  drawRoundedRect(ctx, panelX + 3, panelY + 4, panelW, panelH, 14);

  // Panel background
  ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
  ctx.strokeStyle = player.isDrafting ? "#fde047" : "#475569";
  ctx.lineWidth = player.isDrafting ? 3 : 2.5;
  ctx.beginPath();
  traceRoundedRect(ctx, panelX, panelY, panelW, panelH, 14);
  ctx.fill();
  ctx.stroke();

  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = "#94a3b8";
  ctx.font = '700 11px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText("SCORE", panelX + 16, panelY + 20);

  // Combo pill on the top right
  ctx.textAlign = "right";
  ctx.fillStyle = player.isDrafting ? "#fde047" : "#64748b";
  ctx.font = '800 12px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(`${state.draftCombo}x COMBO`, panelX + panelW - 16, panelY + 20);

  // Score value
  ctx.textAlign = "left";
  ctx.fillStyle = "#f8fafc";
  ctx.font = '800 28px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(String(Math.floor(state.score)), panelX + 16, panelY + 48);

  // Best score readout
  ctx.textAlign = "right";
  ctx.fillStyle = "#38bdf8";
  ctx.font = '700 11px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(`BEST ${state.bestScore}`, panelX + panelW - 16, panelY + 52);

  ctx.restore();
}

/**
 * Helper to trace a rounded rectangle path.
 */
function traceRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Helper to fill a rounded rectangle.
 */
function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  traceRoundedRect(ctx, x, y, w, h, r);
  ctx.fill();
}

window.addEventListener("DOMContentLoaded", init);
