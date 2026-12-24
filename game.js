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
  subtitle: "2D Cartoon Sports Cycling Arena",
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

const player = {
  x: 420,
  y: WORLD.roadTopY + (WORLD.roadBottomY - WORLD.roadTopY) * 0.52,
  scale: 1.15,
  wheelAngle: 0,
  pedalAngle: 0,
  wheelSpeed: 7.5, // radians/sec
  pedalSpeed: 6.2, // radians/sec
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

const state = {
  canvas: null,
  ctx: null,
  width: 0,
  height: 0,
  dpr: 1,
  view: { scale: 1, offsetX: 0, offsetY: 0 },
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

  resizeCanvas();
  bindEvents();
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
  state.elapsedTime += dt;

  for (const cloud of SCENERY.clouds) {
    cloud.x += cloud.speed * dt;
    if (cloud.x > WORLD.width + 140) {
      cloud.x = -140;
    }
  }

  // Smooth wheel rotation and pedaling cadence
  player.wheelAngle = (player.wheelAngle + player.wheelSpeed * dt) % (Math.PI * 2);
  player.pedalAngle = (player.pedalAngle + player.pedalSpeed * dt) % (Math.PI * 2);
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
  drawTrees(ctx, SCENERY.trees);
  drawRoad(ctx);
  drawStartFinishBanner(ctx);
  drawCyclist(ctx, player);
  drawTrees(ctx, SCENERY.foregroundTrees);
  drawTitleBadge(ctx);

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

  // Red & white racing rumble curbs along top and bottom edges
  const curbSegWidth = 48;
  for (let x = 0; x < WORLD.width; x += curbSegWidth) {
    const isRed = Math.floor(x / curbSegWidth) % 2 === 0;
    ctx.fillStyle = isRed ? PALETTE.curbRed : PALETTE.curbWhite;
    ctx.fillRect(x, WORLD.roadTopY - curbHeight, curbSegWidth, curbHeight);
    ctx.fillRect(x, WORLD.roadBottomY, curbSegWidth, curbHeight);
  }

  // Crisp outer white boundary lines
  ctx.fillStyle = PALETTE.roadEdge;
  ctx.fillRect(0, WORLD.roadTopY + 8, WORLD.width, 6);
  ctx.fillRect(0, WORLD.roadBottomY - 14, WORLD.width, 6);

  // Dashed yellow lane dividers
  const laneHeight = roadHeight / WORLD.laneCount;
  ctx.fillStyle = PALETTE.laneDash;
  const dashWidth = 64;
  const dashGap = 48;
  const dashHeight = 7;

  for (let lane = 1; lane < WORLD.laneCount; lane++) {
    const y = WORLD.roadTopY + lane * laneHeight - dashHeight / 2;
    for (let x = 16; x < WORLD.width; x += dashWidth + dashGap) {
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
