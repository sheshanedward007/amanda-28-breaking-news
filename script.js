/* ==========================================================================
   PLAYER FACE CUTOUT CONFIGURATION
   Upload Amanda's transparent PNG face cutout to: images/amanda-face.png
   Fine-tune scale and offset below if needed for perfect neck alignment!
   ========================================================================== */
const PLAYER_FACE_CUTOUT = "images/amanda-face.png";
const FACE_SCALE = 1.0;       // Increase/decrease to resize her cutout head (e.g., 0.85 or 1.15)
const FACE_OFFSET_X = 0;      // Shift head left (-) or right (+) in pixels
const FACE_OFFSET_Y = -22;    // Shift head up (-) or down (+) relative to body center

/* ==========================================================================
   GAME CONSTANTS & FORGIVING TUNING
   Target: 28 Golden Cupcakes in ~45-55 seconds on a mobile phone
   ========================================================================== */
const GOAL_CUPCAKES = 28;
const BEST_SCORE_KEY = "flappy_amanda_best_28";

const MILESTONE_MESSAGES = {
  5: "Warming up! 🔥",
  10: "1998 Vintage Energy! ✨",
  15: "Dodging combined gifts like a pro! 🎁",
  20: "Almost 28! 🧁",
  25: "3 more cupcakes! 👑"
};

const CRASH_MESSAGES = [
  "Ambush by a rogue candy cane!",
  "Caught by a combined Christmas/Birthday gift!",
  "Fruitcake collision!",
  "Santa's sleigh cut you off in traffic!",
  "Tangled in emergency tinsel!",
  "Blinded by aggressively festive wrapping paper!"
];

/* ==========================================================================
   DOM REFERENCES & CANVAS SETUP
   ========================================================================== */
const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const scoreDisplay = document.getElementById("score-display");
const bestDisplay = document.getElementById("best-display");
const soundBtn = document.getElementById("sound-btn");
const milestoneToast = document.getElementById("milestone-toast");

const overlayStart = document.getElementById("overlay-start");
const overlayCrash = document.getElementById("overlay-crash");
const overlayVictory = document.getElementById("overlay-victory");

const startBtn = document.getElementById("start-btn");
const retryBtn = document.getElementById("retry-btn");
const playAgainBtn = document.getElementById("play-again-btn");

const crashMessageEl = document.getElementById("crash-message");
const crashScoreEl = document.getElementById("crash-score");
const crashBestEl = document.getElementById("crash-best");
const chillModeWrap = document.getElementById("chill-mode-wrap");
const chillModeCheckbox = document.getElementById("chill-mode-checkbox");
const victoryAttemptsEl = document.getElementById("victory-attempts");

let viewW = 390;
let viewH = 740;
let dpr = Math.min(window.devicePixelRatio || 1, 2);

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  viewW = rect.width;
  viewH = rect.height;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

/* ==========================================================================
   LOAD OPTIONAL TRANSPARENT FACE CUTOUT
   ========================================================================== */
const faceImg = new Image();
let faceImgLoaded = false;
faceImg.onload = () => {
  faceImgLoaded = true;
};
faceImg.onerror = () => {
  faceImgLoaded = false;
};
faceImg.src = PLAYER_FACE_CUTOUT;

/* ==========================================================================
   PURE WEB AUDIO API SYNTHESIZED ARCADE SOUND EFFECTS
   ========================================================================== */
let audioCtx = null;
let isMuted = false;

function unlockAudio() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    if (!audioCtx) audioCtx = new AudioCtx();
    if (audioCtx.state === "suspended") audioCtx.resume();
    // Silent 1-sample buffer unlocks iOS Safari audio
    const buf = audioCtx.createBuffer(1, 1, 22050);
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    src.connect(audioCtx.destination);
    src.start(0);
    return audioCtx;
  } catch (_) {
    return null;
  }
}

function playFlapSound() {
  if (isMuted) return;
  const ac = unlockAudio();
  if (!ac) return;
  try {
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(290, now);
    osc.frequency.exponentialRampToValueAtTime(560, now + 0.11);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  } catch (_) {}
}

function playCupcakeChime() {
  if (isMuted) return;
  const ac = unlockAudio();
  if (!ac) return;
  try {
    const now = ac.currentTime;
    const notes = [880, 1174.66, 1567.98]; // A5 -> D6 -> G6 sparkling arpeggio
    notes.forEach((freq, idx) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.055);

      gain.gain.setValueAtTime(0.001, now + idx * 0.055);
      gain.gain.linearRampToValueAtTime(0.16, now + idx * 0.055 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.24);

      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.26);
    });
  } catch (_) {}
}

function playCrashBonk() {
  if (isMuted) return;
  const ac = unlockAudio();
  if (!ac) return;
  try {
    const now = ac.currentTime;
    // Cartoon descending bonk + thud
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.26);

    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  } catch (_) {}
}

function playHappyBirthdayFanfare() {
  if (isMuted) return;
  const ac = unlockAudio();
  if (!ac) return;
  try {
    const now = ac.currentTime;
    // Cheerful retro-arcade "Happy Birthday to You" melody in C Major
    const melody = [
      { f: 392.0, d: 0.22 }, // G4
      { f: 392.0, d: 0.14 }, // G4
      { f: 440.0, d: 0.36 }, // A4
      { f: 392.0, d: 0.36 }, // G4
      { f: 523.25, d: 0.36 }, // C5
      { f: 493.88, d: 0.65 }, // B4

      { f: 392.0, d: 0.22 }, // G4
      { f: 392.0, d: 0.14 }, // G4
      { f: 440.0, d: 0.36 }, // A4
      { f: 392.0, d: 0.36 }, // G4
      { f: 587.33, d: 0.36 }, // D5
      { f: 523.25, d: 0.72 }  // C5
    ];

    let t = now + 0.06;
    melody.forEach((note) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(note.f, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.2, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + note.d);

      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + note.d + 0.02);
      t += note.d + 0.03;
    });
  } catch (_) {}
}

soundBtn.addEventListener("pointerdown", (e) => {
  e.stopPropagation();
  isMuted = !isMuted;
  soundBtn.textContent = isMuted ? "🔇" : "🔊";
  soundBtn.setAttribute("aria-pressed", String(isMuted));
  if (!isMuted) unlockAudio();
});

/* ==========================================================================
   GAME STATE
   ========================================================================== */
let gameState = "start"; // "start" | "playing" | "crashed" | "victory"
let score = 0;
let bestScore = Number(localStorage.getItem(BEST_SCORE_KEY) || "0");
let attempts = 0;
let crashCount = 0;
let chillMode = false;

bestDisplay.textContent = String(bestScore);

const player = {
  x: 110,
  y: 300,
  vy: 0,
  radius: 17, // Forgiving hitbox radius
  wingPhase: 0,
  wingBoost: 0,
  tilt: 0,
  spin: 0,
  flailTimer: 0
};

let pillars = [];
let giftObstacles = [];
let cupcakes = [];
let particles = [];
let floatingTexts = [];
let spawnTimer = 0;
let obstacleCount = 0;
let toastTimer = null;
let fireworkTimer = 0;

// Parallax Background Elements
const stars = Array.from({ length: 52 }, () => ({
  x: Math.random(),
  y: Math.random() * 0.72,
  r: 0.9 + Math.random() * 1.9,
  speed: 6 + Math.random() * 14,
  twinkle: Math.random() * Math.PI * 2
}));

const snowflakes = Array.from({ length: 42 }, () => ({
  x: Math.random(),
  y: Math.random(),
  r: 1.3 + Math.random() * 2.4,
  vy: 22 + Math.random() * 34,
  vx: -10 - Math.random() * 16,
  wobble: Math.random() * Math.PI * 2
}));

let villageOffset = 0;

/* ==========================================================================
   MILESTONE TOASTS & PARTICLES
   ========================================================================== */
function showMilestoneToast(text) {
  milestoneToast.textContent = text;
  milestoneToast.hidden = false;
  requestAnimationFrame(() => milestoneToast.classList.add("is-shown"));
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    milestoneToast.classList.remove("is-shown");
    setTimeout(() => {
      milestoneToast.hidden = true;
    }, 260);
  }, 2000);
}

function spawnSparkles(x, y, count, colors) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 55 + Math.random() * 175;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 40,
      size: 3 + Math.random() * 4.5,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 1,
      decay: 1.1 + Math.random() * 0.8,
      gravity: 260,
      isRect: Math.random() > 0.5,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 10
    });
  }
}

function spawnFirework() {
  const fx = viewW * (0.15 + Math.random() * 0.7);
  const fy = viewH * (0.12 + Math.random() * 0.34);
  const palette = ["#fde047", "#ef4444", "#22c55e", "#38bdf8", "#f472b6", "#ffffff"];
  const mainColor = palette[Math.floor(Math.random() * palette.length)];
  spawnSparkles(fx, fy, 30, [mainColor, "#fef08a", "#ffffff"]);
}

/* ==========================================================================
   GAME FLOW: START, FLAP, CRASH, VICTORY
   ========================================================================== */
function resetRun() {
  score = 0;
  scoreDisplay.textContent = `0 / ${GOAL_CUPCAKES}`;
  pillars = [];
  giftObstacles = [];
  cupcakes = [];
  floatingTexts = [];
  spawnTimer = 0.55; // First obstacle appears quickly
  obstacleCount = 0;

  player.x = Math.min(viewW * 0.28, 120);
  player.y = viewH * 0.44;
  player.vy = 0;
  player.tilt = 0;
  player.spin = 0;
  player.wingBoost = 0;
  player.flailTimer = 0;
}

function startGame() {
  unlockAudio();
  attempts += 1;
  resetRun();
  gameState = "playing";
  overlayStart.hidden = true;
  overlayCrash.hidden = true;
  overlayVictory.hidden = true;
  flap();
}

function flap() {
  if (gameState !== "playing") return;
  const flapVelocity = chillMode ? -345 : -365;
  player.vy = flapVelocity;
  player.wingBoost = 1;
  playFlapSound();
  spawnSparkles(player.x - 16, player.y + 8, 6, ["#fef08a", "#ffffff", "#f87171"]);
}

function triggerCrash(reason) {
  if (gameState !== "playing") return;
  gameState = "crashed";
  crashCount += 1;
  player.vy = -210;
  player.flailTimer = 1.2;
  playCrashBonk();
  spawnSparkles(player.x, player.y, 24, ["#ef4444", "#facc15", "#ffffff"]);

  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem(BEST_SCORE_KEY, String(bestScore));
    bestDisplay.textContent = String(bestScore);
  }

  crashMessageEl.textContent =
    reason || CRASH_MESSAGES[Math.floor(Math.random() * CRASH_MESSAGES.length)];
  crashScoreEl.textContent = `${score} / ${GOAL_CUPCAKES}`;
  crashBestEl.textContent = String(bestScore);

  // Show Chill Mode toggle after 3 crashes
  chillModeWrap.hidden = crashCount < 3;

  setTimeout(() => {
    if (gameState === "crashed") {
      overlayCrash.hidden = false;
    }
  }, 420);
}

function triggerVictory() {
  gameState = "victory";
  bestScore = GOAL_CUPCAKES;
  localStorage.setItem(BEST_SCORE_KEY, String(bestScore));
  bestDisplay.textContent = String(bestScore);

  playHappyBirthdayFanfare();
  spawnFirework();
  spawnFirework();

  const attemptWord = attempts === 1 ? "1 attempt" : `${attempts} attempts`;
  victoryAttemptsEl.textContent = `Completed in ${attemptWord} • 28 / 28 Cupcakes!`;
  overlayVictory.hidden = false;
}

/* ==========================================================================
   INPUT HANDLERS (INSTANT ZERO-LAG POINTERDOWN + KEYBOARD)
   ========================================================================== */
canvas.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  if (gameState === "playing") {
    flap();
  }
});

startBtn.addEventListener("pointerdown", (e) => {
  e.stopPropagation();
  e.preventDefault();
  startGame();
});

retryBtn.addEventListener("pointerdown", (e) => {
  e.stopPropagation();
  e.preventDefault();
  startGame();
});

playAgainBtn.addEventListener("pointerdown", (e) => {
  e.stopPropagation();
  e.preventDefault();
  attempts = 0;
  startGame();
});

chillModeCheckbox.addEventListener("change", () => {
  chillMode = chillModeCheckbox.checked;
});

window.addEventListener("keydown", (e) => {
  if (e.code === "Space" || e.code === "ArrowUp") {
    e.preventDefault();
    if (gameState === "playing") {
      flap();
    } else if (gameState === "start" || gameState === "crashed") {
      startGame();
    }
  }
});

/* ==========================================================================
   SPAWNING OBSTACLES & GOLDEN CUPCAKES
   ========================================================================== */
function getCurrentSpeed() {
  // Gentle speed ramp from 148 px/s up to 196 px/s over 28 cupcakes
  const base = chillMode ? 138 : 150;
  return base + Math.min(score, GOAL_CUPCAKES) * 1.65;
}

function spawnWave() {
  obstacleCount += 1;
  const groundY = viewH - 54;
  const pillarWidth = 56;

  // Forgiving gap height (even wider in Chill Mode)
  const baseGap = chillMode ? 215 : 182;
  const gapHeight = Math.max(158, baseGap - score * 0.55);

  const minTop = 86;
  const maxTop = Math.max(minTop + 40, groundY - gapHeight - 86);
  const gapTop = minTop + Math.random() * (maxTop - minTop);
  const gapCenterY = gapTop + gapHeight / 2;

  pillars.push({
    x: viewW + 40,
    width: pillarWidth,
    gapTop,
    gapBottom: gapTop + gapHeight
  });

  // Always place a glowing Golden Cupcake right inside or slightly after the gap
  // so 28 cupcakes takes ~45-55 seconds of fun gameplay!
  cupcakes.push({
    x: viewW + 40 + pillarWidth / 2,
    y: gapCenterY + (Math.random() - 0.5) * (gapHeight * 0.26),
    r: 17,
    bob: Math.random() * Math.PI * 2,
    collected: false
  });

  // Occasionally add a floating "Combined Birthday + Christmas Gift" box between pillars
  if (obstacleCount >= 3 && obstacleCount % 3 === 0) {
    const giftY = Math.max(
      115,
      Math.min(groundY - 115, gapCenterY + (Math.random() > 0.5 ? 95 : -95))
    );
    giftObstacles.push({
      x: viewW + 175,
      y: giftY,
      baseY: giftY,
      size: 38,
      phase: Math.random() * Math.PI * 2
    });
  }
}

/* ==========================================================================
   UPDATE LOOP
   ========================================================================== */
function update(dt, time) {
  // Background parallax stars & falling snow
  const skySpeed = gameState === "playing" ? 1 : 0.45;
  stars.forEach((s) => {
    s.x -= (s.speed * skySpeed * dt) / viewW;
    if (s.x < -0.02) s.x = 1.02;
  });

  snowflakes.forEach((f) => {
    f.y += (f.vy * dt) / viewH;
    f.x += ((f.vx + Math.sin(time * 2 + f.wobble) * 14) * dt) / viewW;
    if (f.y > 1.02) {
      f.y = -0.02;
      f.x = Math.random();
    }
    if (f.x < -0.02) f.x = 1.02;
  });

  if (gameState === "playing") {
    villageOffset = (villageOffset + getCurrentSpeed() * 0.25 * dt) % 240;
  } else {
    villageOffset = (villageOffset + 18 * dt) % 240;
  }

  // Particles
  particles.forEach((p) => {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.gravity * dt;
    p.rot += p.vrot * dt;
    p.life -= p.decay * dt;
  });
  particles = particles.filter((p) => p.life > 0);

  floatingTexts.forEach((ft) => {
    ft.y -= 42 * dt;
    ft.life -= 1.2 * dt;
  });
  floatingTexts = floatingTexts.filter((ft) => ft.life > 0);

  // State-specific character & world updates
  if (gameState === "start") {
    player.x = viewW / 2;
    player.y = viewH * 0.45 + Math.sin(time * 3.4) * 12;
    player.wingPhase += dt * 11;
    player.tilt = Math.sin(time * 2.2) * 0.08;
    return;
  }

  if (gameState === "victory") {
    player.x = viewW / 2;
    player.y = viewH * 0.28 + Math.abs(Math.sin(time * 5.2)) * -26;
    player.wingPhase += dt * 18;
    player.tilt = Math.sin(time * 6) * 0.14;
    fireworkTimer -= dt;
    if (fireworkTimer <= 0) {
      spawnFirework();
      fireworkTimer = 0.7 + Math.random() * 0.65;
    }
    return;
  }

  if (gameState === "crashed") {
    const groundY = viewH - 54;
    player.vy += 980 * dt;
    player.y = Math.min(groundY - 18, player.y + player.vy * dt);
    player.spin += dt * 9;
    player.flailTimer = Math.max(0, player.flailTimer - dt);
    return;
  }

  // PLAYING STATE
  const gravity = chillMode ? 880 : 940;
  const speed = getCurrentSpeed();
  const groundY = viewH - 54;

  player.vy = Math.min(480, player.vy + gravity * dt);
  player.y += player.vy * dt;

  // Wing flap speed boosts right after each tap
  player.wingBoost = Math.max(0, player.wingBoost - dt * 3.5);
  player.wingPhase += dt * (11 + player.wingBoost * 24);

  // Smooth tilt: nose up on flap, gently nose down when falling
  const targetTilt = Math.max(-0.42, Math.min(0.65, player.vy / 580));
  player.tilt += (targetTilt - player.tilt) * Math.min(1, dt * 10);

  // Ceiling soft clamp & Ground crash
  if (player.y < 36) {
    player.y = 36;
    player.vy = 0;
  }
  if (player.y + player.radius > groundY) {
    player.y = groundY - player.radius;
    triggerCrash("Face-planted into a festive snowbank!");
    return;
  }

  // Spawn candy cane pillars + cupcakes
  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    spawnWave();
    // Roughly ~1.7s between cupcakes -> ~48s to collect 28
    spawnTimer = chillMode ? 1.85 : 1.65;
  }

  // Move pillars & check collision
  for (let i = pillars.length - 1; i >= 0; i--) {
    const p = pillars[i];
    p.x -= speed * dt;

    // Circle-vs-Rect collision with forgiving inset
    const hitR = player.radius - 2;
    if (player.x + hitR > p.x + 3 && player.x - hitR < p.x + p.width - 3) {
      if (player.y - hitR < p.gapTop || player.y + hitR > p.gapBottom) {
        triggerCrash("Ambush by a rogue candy cane!");
        return;
      }
    }

    if (p.x + p.width < -20) pillars.splice(i, 1);
  }

  // Move floating "Combined Gift" boxes & check collision
  for (let i = giftObstacles.length - 1; i >= 0; i--) {
    const g = giftObstacles[i];
    g.x -= speed * dt;
    g.y = g.baseY + Math.sin(time * 2.8 + g.phase) * 18;

    const half = g.size / 2 - 4;
    if (
      player.x + player.radius - 2 > g.x - half &&
      player.x - player.radius + 2 < g.x + half &&
      player.y + player.radius - 2 > g.y - half &&
      player.y - player.radius + 2 < g.y + half
    ) {
      triggerCrash("Caught by a combined Christmas/Birthday gift!");
      return;
    }

    if (g.x < -50) giftObstacles.splice(i, 1);
  }

  // Move Golden Cupcakes & check pickup
  for (let i = cupcakes.length - 1; i >= 0; i--) {
    const c = cupcakes[i];
    c.x -= speed * dt;
    const drawY = c.y + Math.sin(time * 4.5 + c.bob) * 6;

    if (!c.collected) {
      const dx = player.x - c.x;
      const dy = player.y - drawY;
      const pickupDist = player.radius + c.r + 8; // Generous pickup magnet feel
      if (dx * dx + dy * dy <= pickupDist * pickupDist) {
        c.collected = true;
        score += 1;
        scoreDisplay.textContent = `${score} / ${GOAL_CUPCAKES}`;
        playCupcakeChime();
        spawnSparkles(c.x, drawY, 16, ["#fde047", "#f59e0b", "#ffffff", "#f472b6"]);
        floatingTexts.push({ x: c.x, y: drawY - 12, text: "+1 🧁", life: 1 });

        if (score > bestScore) {
          bestScore = score;
          localStorage.setItem(BEST_SCORE_KEY, String(bestScore));
          bestDisplay.textContent = String(bestScore);
        }

        if (MILESTONE_MESSAGES[score]) {
          showMilestoneToast(MILESTONE_MESSAGES[score]);
        }

        if (score >= GOAL_CUPCAKES) {
          triggerVictory();
          return;
        }
      }
    }

    if (c.x < -40 || c.collected) cupcakes.splice(i, 1);
  }
}

/* ==========================================================================
   RENDERING HELPERS
   ========================================================================== */
function drawBackground(time) {
  // Vibrant snowy Christmas Eve night sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, viewH);
  skyGrad.addColorStop(0, "#090f28");
  skyGrad.addColorStop(0.55, "#172554");
  skyGrad.addColorStop(1, "#2a2052");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, viewW, viewH);

  // Full moon glow
  const moonX = viewW * 0.82;
  const moonY = viewH * 0.16;
  const moonGlow = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 72);
  moonGlow.addColorStop(0, "rgba(254, 249, 195, 0.95)");
  moonGlow.addColorStop(0.35, "rgba(253, 224, 71, 0.35)");
  moonGlow.addColorStop(1, "rgba(253, 224, 71, 0)");
  ctx.fillStyle = moonGlow;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 72, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#fef9c3";
  ctx.beginPath();
  ctx.arc(moonX, moonY, 22, 0, Math.PI * 2);
  ctx.fill();

  // Parallax twinkling stars
  stars.forEach((s) => {
    const alpha = 0.45 + 0.55 * Math.sin(time * 2.5 + s.twinkle);
    ctx.fillStyle = `rgba(255, 250, 220, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(s.x * viewW, s.y * viewH, s.r, 0, Math.PI * 2);
    ctx.fill();
  });

  // Distant festive village silhouette (parallax)
  const groundY = viewH - 54;
  ctx.save();
  ctx.fillStyle = "#0d1433";
  for (let x = -villageOffset; x < viewW + 240; x += 240) {
    // Pine trees
    drawPine(x + 25, groundY, 48);
    drawPine(x + 58, groundY, 38);
    // Cozy cottage
    ctx.fillStyle = "#0f1738";
    ctx.fillRect(x + 92, groundY - 46, 52, 46);
    ctx.beginPath();
    ctx.moveTo(x + 84, groundY - 46);
    ctx.lineTo(x + 118, groundY - 76);
    ctx.lineTo(x + 152, groundY - 46);
    ctx.closePath();
    ctx.fill();
    // Warm glowing cottage windows
    ctx.fillStyle = "#fde047";
    ctx.fillRect(x + 104, groundY - 34, 10, 12);
    ctx.fillRect(x + 122, groundY - 34, 10, 12);
    // Tall church/clocktower silhouette
    ctx.fillStyle = "#0d1433";
    ctx.fillRect(x + 172, groundY - 68, 36, 68);
    ctx.beginPath();
    ctx.moveTo(x + 168, groundY - 68);
    ctx.lineTo(x + 190, groundY - 104);
    ctx.lineTo(x + 212, groundY - 68);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.arc(x + 190, groundY - 52, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Falling snow
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  snowflakes.forEach((f) => {
    ctx.beginPath();
    ctx.arc(f.x * viewW, f.y * viewH, f.r, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawPine(cx, baseY, h) {
  ctx.fillStyle = "#0c1430";
  ctx.beginPath();
  ctx.moveTo(cx, baseY - h);
  ctx.lineTo(cx - h * 0.42, baseY);
  ctx.lineTo(cx + h * 0.42, baseY);
  ctx.closePath();
  ctx.fill();
}

function drawGround() {
  const groundY = viewH - 54;
  // Snowy hilltop ground
  const snowGrad = ctx.createLinearGradient(0, groundY, 0, viewH);
  snowGrad.addColorStop(0, "#f8fafc");
  snowGrad.addColorStop(0.35, "#dbeafe");
  snowGrad.addColorStop(1, "#93c5fd");
  ctx.fillStyle = snowGrad;
  ctx.fillRect(0, groundY, viewW, 54);

  // Festive red-and-gold trim line
  ctx.fillStyle = "#dc2626";
  ctx.fillRect(0, groundY, viewW, 5);
}

function drawCandyCanePillar(x, y, w, h, isTop) {
  if (h <= 0) return;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, isTop ? [0, 0, 12, 12] : [12, 12, 0, 0]);
  ctx.clip();

  // White peppermint base
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x, y, w, h);

  // Diagonal festive red & green stripes
  ctx.lineWidth = 14;
  for (let sy = y - w; sy < y + h + w; sy += 34) {
    ctx.strokeStyle = "#dc2626";
    ctx.beginPath();
    ctx.moveTo(x - 10, sy);
    ctx.lineTo(x + w + 10, sy + w);
    ctx.stroke();

    ctx.strokeStyle = "#16a34a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 10, sy + 14);
    ctx.lineTo(x + w + 10, sy + w + 14);
    ctx.stroke();
    ctx.lineWidth = 14;
  }

  // Glossy cylindrical highlight
  const gloss = ctx.createLinearGradient(x, 0, x + w, 0);
  gloss.addColorStop(0, "rgba(0,0,0,0.18)");
  gloss.addColorStop(0.28, "rgba(255,255,255,0.42)");
  gloss.addColorStop(0.75, "rgba(0,0,0,0.06)");
  gloss.addColorStop(1, "rgba(0,0,0,0.28)");
  ctx.fillStyle = gloss;
  ctx.fillRect(x, y, w, h);
  ctx.restore();

  // Pillar cap border
  ctx.strokeStyle = "#991b1b";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, isTop ? [0, 0, 12, 12] : [12, 12, 0, 0]);
  ctx.stroke();
}

function drawCombinedGift(g) {
  const s = g.size;
  const half = s / 2;
  ctx.save();
  ctx.translate(g.x, g.y);

  // Subtle warning glow
  ctx.shadowBlur = 12;
  ctx.shadowColor = "rgba(239, 68, 68, 0.75)";

  // Gift box body
  ctx.fillStyle = "#dc2626";
  ctx.beginPath();
  ctx.roundRect(-half, -half, s, s, 6);
  ctx.fill();

  // Gold ribbon cross
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#facc15";
  ctx.fillRect(-4, -half, 8, s);
  ctx.fillRect(-half, -4, s, 8);

  // Bow on top
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(-6, -half - 3, 6, 4, -0.35, 0, Math.PI * 2);
  ctx.ellipse(6, -half - 3, 6, 4, 0.35, 0, Math.PI * 2);
  ctx.stroke();

  // Funny "2-in-1" tag
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.roundRect(-16, -8, 32, 15, 4);
  ctx.fill();
  ctx.fillStyle = "#fef08a";
  ctx.font = "800 8.5px 'Plus Jakarta Sans', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("2-IN-1", 0, 0);

  ctx.restore();
}

function drawGoldenCupcake(c, time) {
  const drawY = c.y + Math.sin(time * 4.5 + c.bob) * 6;
  ctx.save();
  ctx.translate(c.x, drawY);

  // Glowing golden aura
  const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 26);
  aura.addColorStop(0, "rgba(253, 224, 71, 0.7)");
  aura.addColorStop(1, "rgba(253, 224, 71, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();

  // Cupcake wrapper (gold)
  ctx.fillStyle = "#d97706";
  ctx.beginPath();
  ctx.moveTo(-11, 2);
  ctx.lineTo(11, 2);
  ctx.lineTo(8, 13);
  ctx.lineTo(-8, 13);
  ctx.closePath();
  ctx.fill();

  // Frosting swirl (golden cream)
  ctx.fillStyle = "#fef08a";
  ctx.beginPath();
  ctx.arc(-6, 0, 7, 0, Math.PI * 2);
  ctx.arc(6, 0, 7, 0, Math.PI * 2);
  ctx.arc(0, -5, 8, 0, Math.PI * 2);
  ctx.fill();

  // Birthday candle + flame
  ctx.fillStyle = "#ef4444";
  ctx.fillRect(-2, -16, 4, 8);
  ctx.fillStyle = "#fde047";
  ctx.beginPath();
  ctx.ellipse(0, -19, 2.5, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/* ==========================================================================
   ANIMATED CARTOON BODY + TRANSPARENT FACE CUTOUT CHARACTER
   ========================================================================== */
function drawAmandaCharacter(time) {
  ctx.save();
  ctx.translate(player.x, player.y);

  // Tilt upward on flap, nose down when falling, comedic spin on crash
  const rotation = gameState === "crashed" ? player.spin : player.tilt;
  ctx.rotate(rotation);

  const isFlailing = gameState === "crashed";
  const wingFlap = Math.sin(player.wingPhase);
  const limbWiggle = Math.sin(time * (isFlailing ? 28 : 13));
  const capeWave = Math.sin(time * 12);

  // 1. Flowing Red Christmas Cape rippling behind her
  ctx.save();
  ctx.fillStyle = "#dc2626";
  ctx.beginPath();
  ctx.moveTo(-6, -2);
  ctx.quadraticCurveTo(-28, -4 + capeWave * 7, -44, 6 + capeWave * 11);
  ctx.lineTo(-38, 22 + capeWave * 8);
  ctx.quadraticCurveTo(-20, 14 + capeWave * 4, -4, 14);
  ctx.closePath();
  ctx.fill();
  // Fluffy white Christmas fur trim on cape
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-44, 6 + capeWave * 11);
  ctx.lineTo(-38, 22 + capeWave * 8);
  ctx.stroke();
  ctx.restore();

  // 2. Animated Flapping Wings on her back
  ctx.save();
  ctx.translate(-8, 0);
  ctx.rotate(-0.4 + wingFlap * 0.65);
  ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(-10, -8, 14, 7, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 3. Kicking Cartoon Legs (wiggle dynamically, flail on crash)
  ctx.strokeStyle = "#fde68a";
  ctx.lineWidth = 4.5;
  ctx.lineCap = "round";

  // Left leg
  ctx.beginPath();
  ctx.moveTo(-5, 16);
  ctx.lineTo(-9 + limbWiggle * (isFlailing ? 10 : 5), 29 + limbWiggle * 4);
  ctx.stroke();
  // Right leg
  ctx.beginPath();
  ctx.moveTo(5, 16);
  ctx.lineTo(9 - limbWiggle * (isFlailing ? 10 : 5), 29 - limbWiggle * 4);
  ctx.stroke();

  // Cute festive red boots
  ctx.fillStyle = "#b91c1c";
  ctx.beginPath();
  ctx.arc(-9 + limbWiggle * (isFlailing ? 10 : 5), 30 + limbWiggle * 4, 4, 0, Math.PI * 2);
  ctx.arc(9 - limbWiggle * (isFlailing ? 10 : 5), 30 - limbWiggle * 4, 4, 0, Math.PI * 2);
  ctx.fill();

  // 4. Festive Superhero / Birthday Outfit Torso
  ctx.fillStyle = "#16a34a"; // Festive evergreen suit
  ctx.beginPath();
  ctx.roundRect(-11, -3, 22, 22, 9);
  ctx.fill();

  // Gold belt + buckle
  ctx.fillStyle = "#facc15";
  ctx.fillRect(-11, 9, 22, 4);
  ctx.fillStyle = "#ef4444";
  ctx.fillRect(-3, 8, 6, 6);

  // Cute "28" emblem on chest
  ctx.fillStyle = "#fef08a";
  ctx.font = "800 8px 'Fredoka', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("28", 0, 3);

  // 5. Little Cartoon Arms (stretch forward / flail on crash)
  ctx.strokeStyle = "#fde68a";
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(9, 2);
  ctx.lineTo(20, -2 + limbWiggle * (isFlailing ? 12 : 5));
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-9, 3);
  ctx.lineTo(-18, 6 - limbWiggle * (isFlailing ? 12 : 4));
  ctx.stroke();

  // 6. Neck + Transparent Face Cutout (NO circular crop — preserves PNG alpha!)
  const headX = FACE_OFFSET_X;
  const headY = FACE_OFFSET_Y;
  const baseHeadSize = 48 * FACE_SCALE;

  if (faceImgLoaded) {
    const aspect = faceImg.naturalWidth / (faceImg.naturalHeight || 1);
    const drawH = baseHeadSize;
    const drawW = drawH * aspect;
    ctx.drawImage(faceImg, headX - drawW / 2, headY - drawH / 2, drawW, drawH);
  } else {
    // Clean illustrated smiley face fallback if images/amanda-face.png isn't uploaded yet
    const r = baseHeadSize * 0.44;
    ctx.fillStyle = "#fde68a";
    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(headX, headY, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rosy cheeks
    ctx.fillStyle = "rgba(244, 114, 182, 0.55)";
    ctx.beginPath();
    ctx.arc(headX - r * 0.48, headY + r * 0.14, 4, 0, Math.PI * 2);
    ctx.arc(headX + r * 0.48, headY + r * 0.14, 4, 0, Math.PI * 2);
    ctx.fill();

    // Eyes (X_X on crash, happy eyes otherwise)
    ctx.fillStyle = "#1c1917";
    ctx.strokeStyle = "#1c1917";
    ctx.lineWidth = 2;
    if (isFlailing) {
      [-1, 1].forEach((dir) => {
        const ex = headX + dir * r * 0.34;
        const ey = headY - r * 0.12;
        ctx.beginPath();
        ctx.moveTo(ex - 3, ey - 3);
        ctx.lineTo(ex + 3, ey + 3);
        ctx.moveTo(ex + 3, ey - 3);
        ctx.lineTo(ex - 3, ey + 3);
        ctx.stroke();
      });
    } else {
      ctx.beginPath();
      ctx.arc(headX - r * 0.34, headY - r * 0.14, 2.8, 0, Math.PI * 2);
      ctx.arc(headX + r * 0.34, headY - r * 0.14, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Smile (or surprised O on crash)
    ctx.beginPath();
    if (isFlailing) {
      ctx.arc(headX, headY + r * 0.32, 4, 0, Math.PI * 2);
    } else {
      ctx.arc(headX, headY + r * 0.12, r * 0.36, 0.2, Math.PI - 0.2);
    }
    ctx.stroke();
  }

  // 7. Tiny Tilted Golden Birthday Crown on top of her head
  ctx.save();
  ctx.translate(headX + 3, headY - baseHeadSize * 0.48);
  ctx.rotate(0.18);
  ctx.fillStyle = "#facc15";
  ctx.strokeStyle = "#b45309";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-10, 4);
  ctx.lineTo(-12, -8);
  ctx.lineTo(-4, -2);
  ctx.lineTo(0, -11);
  ctx.lineTo(4, -2);
  ctx.lineTo(12, -8);
  ctx.lineTo(10, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Little ruby gem on crown
  ctx.fillStyle = "#ef4444";
  ctx.beginPath();
  ctx.arc(0, -1, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function drawParticlesAndText() {
  particles.forEach((p) => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    if (p.isRect) {
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });

  floatingTexts.forEach((ft) => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, ft.life);
    ctx.font = "700 16px 'Fredoka', sans-serif";
    ctx.fillStyle = "#fef08a";
    ctx.strokeStyle = "#92400e";
    ctx.lineWidth = 3;
    ctx.textAlign = "center";
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  });
}

/* ==========================================================================
   MAIN ANIMATION LOOP
   ========================================================================== */
let lastTs = performance.now();

function loop(ts) {
  const dt = Math.min(0.04, (ts - lastTs) / 1000);
  lastTs = ts;
  const time = ts / 1000;

  update(dt, time);

  // Render scene
  drawBackground(time);

  // Candy cane pillars
  const groundY = viewH - 54;
  pillars.forEach((p) => {
    drawCandyCanePillar(p.x, 0, p.width, p.gapTop, true);
    drawCandyCanePillar(p.x, p.gapBottom, p.width, groundY - p.gapBottom, false);
  });

  // Floating Combined Gifts
  giftObstacles.forEach(drawCombinedGift);

  // Golden Cupcakes
  cupcakes.forEach((c) => drawGoldenCupcake(c, time));

  drawGround();
  drawAmandaCharacter(time);
  drawParticlesAndText();

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
