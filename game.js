"use strict";

/**
 * G0216: Cycling Draft
 * Initial project scaffold — responsive canvas and requestAnimationFrame loop.
 * Gameplay logic is intentionally not implemented yet.
 */

const CONFIG = {
  title: "G0216: Cycling Draft",
  subtitle: "Project initialized — ready for gameplay implementation",
  maxDeltaTime: 0.05, // Clamp dt (seconds) to avoid huge jumps when tabbing away
  backgroundColor: "#1e293b",
  accentColor: "#38bdf8",
  textPrimary: "#f8fafc",
  textSecondary: "#94a3b8",
};

const state = {
  canvas: null,
  ctx: null,
  width: 0,
  height: 0,
  dpr: 1,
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
 * Resize the canvas backing store to match its CSS size and device pixel ratio.
 */
function resizeCanvas() {
  const rect = state.canvas.getBoundingClientRect();
  state.dpr = window.devicePixelRatio || 1;
  state.width = Math.max(1, Math.floor(rect.width));
  state.height = Math.max(1, Math.floor(rect.height));

  state.canvas.width = Math.floor(state.width * state.dpr);
  state.canvas.height = Math.floor(state.height * state.dpr);

  state.ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
}

/**
 * Register global event listeners (resize, visibility, etc.).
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
 * Advance simulation state by delta time (seconds).
 * Gameplay systems will be plugged in here.
 * @param {number} dt - Clamped frame delta time in seconds.
 */
function update(dt) {
  state.elapsedTime += dt;
}

/**
 * Clear the frame and draw the current scene.
 * @param {CanvasRenderingContext2D} ctx - 2D rendering context.
 * @param {number} width - Logical canvas width in CSS pixels.
 * @param {number} height - Logical canvas height in CSS pixels.
 */
function render(ctx, width, height) {
  clearCanvas(ctx, width, height);
  drawPlaceholder(ctx, width, height);
}

/**
 * Fill the canvas with the base background color.
 * @param {CanvasRenderingContext2D} ctx - 2D rendering context.
 * @param {number} width - Logical canvas width in CSS pixels.
 * @param {number} height - Logical canvas height in CSS pixels.
 */
function clearCanvas(ctx, width, height) {
  ctx.fillStyle = CONFIG.backgroundColor;
  ctx.fillRect(0, 0, width, height);
}

/**
 * Draw a minimal centered placeholder indicating the scaffold is active.
 * @param {CanvasRenderingContext2D} ctx - 2D rendering context.
 * @param {number} width - Logical canvas width in CSS pixels.
 * @param {number} height - Logical canvas height in CSS pixels.
 */
function drawPlaceholder(ctx, width, height) {
  const centerX = width / 2;
  const centerY = height / 2;

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Title
  const titleSize = Math.max(24, Math.min(48, Math.floor(width * 0.045)));
  ctx.font = `700 ${titleSize}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.fillStyle = CONFIG.textPrimary;
  ctx.fillText(CONFIG.title, centerX, centerY - titleSize * 0.4);

  // Subtle accent divider
  const lineWidth = Math.min(220, width * 0.35);
  ctx.fillStyle = CONFIG.accentColor;
  ctx.fillRect(centerX - lineWidth / 2, centerY + 6, lineWidth, 3);

  // Subtitle
  const subSize = Math.max(13, Math.min(18, Math.floor(width * 0.018)));
  ctx.font = `400 ${subSize}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.fillStyle = CONFIG.textSecondary;
  ctx.fillText(CONFIG.subtitle, centerX, centerY + 28 + subSize * 0.4);

  ctx.restore();
}

window.addEventListener("DOMContentLoaded", init);
