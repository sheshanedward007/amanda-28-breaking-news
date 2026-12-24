/* ==========================================================================
   BROADCAST IMAGE PLACEHOLDERS (Upload your photos to the images/ folder)
   ========================================================================== */
const BROADCAST_IMAGES = [
  {
    src: "images/amanda.jpg",
    caption: "FILE PHOTO: AMANDA (AGE 28) LOOKING SUSPICIOUSLY INNOCENT",
    mode: "portrait"
  },
  {
    src: "images/monkey.jpg",
    caption: "EXCLUSIVE CCTV FOOTAGE: SUSPECT FLEEING THE SCENE AT HIGH SPEED",
    mode: "cctv"
  }
];

// Optional custom MP3 for Dwayne "The Rock" Johnson's birthday serenade.
// If this file is not uploaded, the site automatically falls back to the YouTube embed below.
const ROCK_AUDIO_PATH = "audio/rock-birthday.mp3";
const ROCK_YOUTUBE_EMBED = "https://www.youtube.com/embed/aQs3KabHOBM?rel=0";

/* ==========================================================================
   STAGE 1 CLUE DEFINITIONS
   ========================================================================== */
const CLUES = [
  {
    id: "nickname",
    label: "A silly nickname or alter ego",
    placeholder: "e.g., Agent Tinsel",
    sample: "Captain Sparkle-Pants",
    type: "text"
  },
  {
    id: "object",
    label: "A random household object",
    placeholder: "e.g., air fryer",
    sample: "industrial waffle iron",
    type: "text"
  },
  {
    id: "celebrity",
    label: "A famous celebrity",
    placeholder: "e.g., Taylor Swift",
    sample: "Nicolas Cage",
    type: "text"
  },
  {
    id: "food",
    label: "A food you'd happily eat at 2:00 AM",
    placeholder: "e.g., spicy ramen",
    sample: "loaded nachos",
    type: "text"
  },
  {
    id: "excuse",
    label: "A ridiculous excuse for being late",
    placeholder: "e.g., my cat hid my keys",
    sample: "a rogue reindeer blocked my driveway",
    type: "text"
  },
  {
    id: "adjective",
    label: "A dramatic adjective",
    placeholder: "e.g., chaotic, legendary, suspicious",
    sample: "chaotic",
    type: "text"
  },
  {
    id: "number",
    label: "A random number between 2 and 99",
    placeholder: "2 - 99",
    sample: "42",
    type: "number",
    min: 2,
    max: 99
  }
];

/* ==========================================================================
   STATE & DOM REFERENCES
   ========================================================================== */
const answers = {};
let activeCamIndex = 0;
let camIntervalId = null;
let isVoiceMuted = false;
let currentNarrationBeats = [];
let sharedAudioCtx = null;
let selectedVoice = null;
let narrationSessionId = 0;
let narrationTimeoutId = null;
let speechSupported = "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";

const volumeOverlay = document.getElementById("volume-overlay");
const volumeConfirmBtn = document.getElementById("volume-confirm-btn");

const stageBriefing = document.getElementById("stage-briefing");
const stageBroadcast = document.getElementById("stage-broadcast");
const formEl = document.getElementById("madlibs-form");
const progressLabel = document.getElementById("progress-label");
const progressStatus = document.getElementById("progress-status");
const progressFill = document.getElementById("progress-fill");
const goLiveBtn = document.getElementById("go-live-btn");
const unlockHint = document.getElementById("unlock-hint");
const autofillBtn = document.getElementById("autofill-btn");

const tvScreen = document.getElementById("tv-screen");
const tvMediaLayer = document.getElementById("tv-media-layer");
const tvCaption = document.getElementById("tv-caption");
const heliHud = document.getElementById("heli-hud");
const studioHud = document.getElementById("studio-hud");
const staticFlash = document.getElementById("static-flash");
const switchCamBtn = document.getElementById("switch-cam-btn");
const camIndicator = document.getElementById("cam-indicator");

const voiceControls = document.getElementById("voice-controls");
const voiceEq = document.getElementById("voice-eq");
const voiceStatusText = document.getElementById("voice-status-text");
const muteVoiceBtn = document.getElementById("mute-voice-btn");
const replayVoiceBtn = document.getElementById("replay-voice-btn");

const bulletinStoryEl = document.getElementById("bulletin-story");
const playAgainBtn = document.getElementById("play-again-btn");

const rockFinaleCard = document.getElementById("rock-finale-card");
const rockAudioBox = document.getElementById("rock-audio-box");
const rockSoundwave = document.getElementById("rock-soundwave");
const rockAudioStatus = document.getElementById("rock-audio-status");
const rockPlayBtn = document.getElementById("rock-play-btn");
const rockYoutubeBox = document.getElementById("rock-youtube-box");
const rockYoutubeIframe = document.getElementById("rock-youtube-iframe");
const rockStandbyNote = document.getElementById("rock-standby-note");
let rockAudioEl = null;
let rockFinaleActivated = false;

/* ==========================================================================
   VOLUME-UP PROMPT & MOBILE AUDIO UNLOCK
   ========================================================================== */
function unlockAudioContext() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === "suspended") {
      sharedAudioCtx.resume();
    }
    // Play a silent 1-sample buffer to fully unlock iOS Safari Web Audio
    const buffer = sharedAudioCtx.createBuffer(1, 1, 22050);
    const source = sharedAudioCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(sharedAudioCtx.destination);
    source.start(0);
    return sharedAudioCtx;
  } catch (_) {
    return null;
  }
}

if (volumeConfirmBtn && volumeOverlay) {
  volumeConfirmBtn.addEventListener("click", () => {
    unlockAudioContext();
    if (speechSupported) {
      selectBestAnchorVoice();
    }
    volumeOverlay.classList.add("is-hidden");
    setTimeout(() => {
      volumeOverlay.hidden = true;
    }, 320);
  });
}

/* ==========================================================================
   TACTILE RIPPLE EFFECT
   ========================================================================== */
function attachRipple(el) {
  el.addEventListener("pointerdown", (e) => {
    if (el.disabled) return;
    const rect = el.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const wave = document.createElement("span");
    wave.className = "ripple-wave";
    wave.style.width = `${size}px`;
    wave.style.height = `${size}px`;
    wave.style.left = `${e.clientX - rect.left - size / 2}px`;
    wave.style.top = `${e.clientY - rect.top - size / 2}px`;
    el.appendChild(wave);
    wave.addEventListener("animationend", () => wave.remove());
  });
}

document.querySelectorAll(".ripple-target").forEach(attachRipple);

/* ==========================================================================
   STAGE 1: BUILD 3D TAP-TO-FLIP PAPER FLAPS
   ========================================================================== */
function buildFlaps() {
  formEl.innerHTML = "";
  CLUES.forEach((clue, idx) => {
    const card = document.createElement("div");
    card.className = "flap-card";
    card.dataset.clueId = clue.id;

    const inputAttrs =
      clue.type === "number"
        ? `type="number" inputmode="numeric" min="${clue.min}" max="${clue.max}"`
        : `type="text" autocomplete="off"`;

    card.innerHTML = `
      <div class="flap-inner">
        <div class="flap-face flap-front" role="button" tabindex="0" aria-label="Tap to open clue ${idx + 1}: ${clue.label}">
          <div class="flap-front-left">
            <div class="flap-num">${idx + 1}</div>
            <div>
              <div class="flap-seal-title">CLASSIFIED CLUE #${idx + 1}</div>
              <div class="flap-seal-sub">Tap to break seal</div>
            </div>
          </div>
          <div class="wax-seal">SEALED</div>
        </div>
        <div class="flap-face flap-back">
          <div class="flap-back-header">
            <label class="flap-label" for="input-${clue.id}">${idx + 1}. ${clue.label}</label>
            <span class="flap-check" aria-hidden="true">✓</span>
          </div>
          <input
            id="input-${clue.id}"
            class="flap-input"
            ${inputAttrs}
            placeholder="${clue.placeholder}"
          />
        </div>
      </div>
    `;

    const front = card.querySelector(".flap-front");
    const input = card.querySelector(".flap-input");

    const openFlap = () => {
      if (!card.classList.contains("is-open")) {
        card.classList.add("is-open");
        setTimeout(() => input.focus(), 260);
      }
    };

    front.addEventListener("click", openFlap);
    front.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openFlap();
      }
    });

    input.addEventListener("input", () => {
      validateClue(clue, input, card);
      updateProgress();
    });

    formEl.appendChild(card);
  });
}

function validateClue(clue, input, card) {
  const raw = input.value.trim();
  let valid = false;

  if (clue.type === "number") {
    const num = Number(raw);
    valid = raw !== "" && Number.isInteger(num) && num >= clue.min && num <= clue.max;
    if (valid) answers[clue.id] = String(num);
    else delete answers[clue.id];
  } else {
    valid = raw.length > 0;
    if (valid) answers[clue.id] = raw;
    else delete answers[clue.id];
  }

  card.classList.toggle("is-complete", valid);
}

function updateProgress() {
  const count = Object.keys(answers).length;
  const total = CLUES.length;
  const pct = Math.round((count / total) * 100);

  progressLabel.textContent = `${count} / ${total} CLUES COMPLETED`;
  progressFill.style.width = `${pct}%`;

  const allDone = count === total;
  goLiveBtn.disabled = !allDone;
  progressStatus.textContent = allDone ? "READY TO AIR" : "CLASSIFIED";
  progressStatus.classList.toggle("ready", allDone);
  unlockHint.textContent = allDone
    ? "All clues locked in! Tap above to broadcast live."
    : "Complete all 7 flaps to unlock the live broadcast";
}

autofillBtn.addEventListener("click", () => {
  CLUES.forEach((clue) => {
    const card = formEl.querySelector(`[data-clue-id="${clue.id}"]`);
    const input = card.querySelector(".flap-input");
    card.classList.add("is-open");
    input.value = clue.sample;
    validateClue(clue, input, card);
  });
  updateProgress();
  goLiveBtn.scrollIntoView({ behavior: "smooth", block: "center" });
});

/* ==========================================================================
   WEB AUDIO API: SYNTHESIZED BREAKING NEWS JINGLE
   ========================================================================== */
function playBreakingNewsJingle() {
  const ctx = unlockAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    // Punchy broadcast news rhythm (beeps + dramatic brassy chord)
    const notes = [
      { freq: 523.25, start: 0.0, dur: 0.11, type: "sawtooth", gain: 0.14 },
      { freq: 523.25, start: 0.14, dur: 0.11, type: "sawtooth", gain: 0.14 },
      { freq: 659.25, start: 0.28, dur: 0.14, type: "sawtooth", gain: 0.16 },
      { freq: 783.99, start: 0.45, dur: 0.18, type: "sawtooth", gain: 0.18 },
      { freq: 1046.5, start: 0.66, dur: 0.55, type: "triangle", gain: 0.22 },
      // Deep timpani / bass hit
      { freq: 130.81, start: 0.66, dur: 0.55, type: "sine", gain: 0.28 }
    ];

    notes.forEach((n) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = n.type;
      osc.frequency.setValueAtTime(n.freq, now + n.start);

      gain.gain.setValueAtTime(0.001, now + n.start);
      gain.gain.exponentialRampToValueAtTime(n.gain, now + n.start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.start);
      osc.stop(now + n.start + n.dur + 0.03);
    });
  } catch (_) {
    // Gracefully ignore audio errors on restricted devices
  }
}

/* ==========================================================================
   WEB SPEECH API: CALIBRATED TV NEWS ANCHOR NARRATION
   ========================================================================== */
function selectBestAnchorVoice() {
  if (!speechSupported) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;

  const englishVoices = voices.filter((v) => /^en/i.test(v.lang));
  if (englishVoices.length === 0) return voices[0];

  // Prioritize crisp, lower-register / broadcast-style English voices
  const priorityPatterns = [
    /Google US English/i,
    /Google UK English Male/i,
    /\bDaniel\b/i,
    /\bAlex\b/i,
    /\bAaron\b/i,
    /Natural/i,
    /Neural/i
  ];

  for (const pattern of priorityPatterns) {
    const match =
      englishVoices.find((v) => pattern.test(v.name) && /en-US/i.test(v.lang)) ||
      englishVoices.find((v) => pattern.test(v.name));
    if (match) {
      selectedVoice = match;
      return match;
    }
  }

  selectedVoice =
    englishVoices.find((v) => /en-US/i.test(v.lang)) || englishVoices[0];
  return selectedVoice;
}

function setupVoiceUI() {
  if (!speechSupported) {
    voiceControls.hidden = true;
    return;
  }
  selectBestAnchorVoice();
  if ("onvoiceschanged" in window.speechSynthesis) {
    window.speechSynthesis.onvoiceschanged = () => {
      selectBestAnchorVoice();
    };
  }
}

function stopBroadcastNarration() {
  narrationSessionId += 1;
  if (narrationTimeoutId) {
    clearTimeout(narrationTimeoutId);
    narrationTimeoutId = null;
  }
  if (speechSupported) {
    try {
      window.speechSynthesis.cancel();
    } catch (_) {
      // Ignore
    }
  }
  voiceEq.classList.remove("speaking");
}

function buildNarrationBeats() {
  const { nickname, object, celebrity, food, excuse, adjective, number } = answers;

  return [
    {
      // Opening alert: crisp & authoritative
      text: "This is a Breaking News bulletin.",
      pitch: 0.96,
      rate: 1.08,
      pauseAfter: 420
    },
    {
      // Main anchor facts: lower broadcast baseline
      text: "On Christmas Eve, North Pole authorities report that Amanda, known to officials as...",
      pitch: 0.87,
      rate: 1.05,
      pauseAfter: 180
    },
    {
      // Mad Libs punchline: slower, firmer enunciation
      text: `${nickname}.`,
      pitch: 0.93,
      rate: 0.95,
      pauseAfter: 350
    },
    {
      // Main anchor facts
      text: "celebrated turning 28 by teaming up with...",
      pitch: 0.87,
      rate: 1.05,
      pauseAfter: 180
    },
    {
      // Celebrity reveal
      text: `${celebrity}, to protest combined birthday and Christmas gifts.`,
      pitch: 0.93,
      rate: 0.95,
      pauseAfter: 350
    },
    {
      // Heist setup
      text: "Eyewitnesses say she hijacked a...",
      pitch: 0.87,
      rate: 1.05,
      pauseAfter: 180
    },
    {
      // Household object + number + 2 AM food
      text: `${object}, and made off with ${number} servings of ${food}.`,
      pitch: 0.93,
      rate: 0.95,
      pauseAfter: 350
    },
    {
      // Swinging-monkey CCTV getaway line: deadpan low pitch + Cam 2 cut
      text: "She then swung away through the trees, as seen in this exclusive CCTV footage, after yelling...",
      pitch: 0.84,
      rate: 1.02,
      pauseAfter: 180,
      onStart: () => {
        renderCamera(1, true);
        startCamCycle();
      }
    },
    {
      // Ridiculous excuse punchline
      text: `"${excuse}" at Santa's elves.`,
      pitch: 0.93,
      rate: 0.95,
      pauseAfter: 350
    },
    {
      // Official quote setup + dramatic adjective
      text: "Officials are calling it the most...",
      pitch: 0.87,
      rate: 1.05,
      pauseAfter: 180
    },
    {
      text: `${adjective} Christmas Eve birthday in history.`,
      pitch: 0.93,
      rate: 0.95,
      pauseAfter: 380
    },
    {
      // Classic downward TV news sign-off handing off to The Rock
      text: "That's the latest from the newsroom... we now go live to a special message.",
      pitch: 0.82,
      rate: 0.98,
      pauseAfter: 450
    }
  ];
}

function speakBroadcastBeats(beats, onComplete) {
  if (!speechSupported || isVoiceMuted || !beats || beats.length === 0) {
    if (typeof onComplete === "function") onComplete();
    return;
  }

  stopBroadcastNarration();
  const session = narrationSessionId;
  const voice = selectedVoice || selectBestAnchorVoice();

  function speakBeatAt(index) {
    if (session !== narrationSessionId || isVoiceMuted) return;
    if (index >= beats.length) {
      voiceEq.classList.remove("speaking");
      voiceStatusText.textContent = "Broadcast Complete";
      if (typeof onComplete === "function") onComplete();
      return;
    }

    const beat = beats[index];
    try {
      const utterance = new SpeechSynthesisUtterance(beat.text);
      utterance.pitch = beat.pitch ?? 0.88;
      utterance.rate = beat.rate ?? 1.06;
      if (voice) utterance.voice = voice;

      utterance.onstart = () => {
        if (session !== narrationSessionId) return;
        voiceEq.classList.add("speaking");
        voiceStatusText.textContent = "Anchor On Air";
        if (typeof beat.onStart === "function") {
          beat.onStart();
        }
      };

      utterance.onend = () => {
        if (session !== narrationSessionId || isVoiceMuted) return;
        const delay = beat.pauseAfter || 0;
        if (delay > 0) {
          narrationTimeoutId = setTimeout(() => {
            speakBeatAt(index + 1);
          }, delay);
        } else {
          speakBeatAt(index + 1);
        }
      };

      utterance.onerror = () => {
        if (session !== narrationSessionId) return;
        voiceEq.classList.remove("speaking");
        voiceStatusText.textContent = "Anchor Ready";
        if (typeof onComplete === "function") onComplete();
      };

      window.speechSynthesis.speak(utterance);
    } catch (_) {
      voiceEq.classList.remove("speaking");
      voiceStatusText.textContent = "Anchor Ready";
      if (typeof onComplete === "function") onComplete();
    }
  }

  speakBeatAt(0);
}

/* ==========================================================================
   SPECIAL LIVE FEED FINALE: DWAYNE "THE ROCK" JOHNSON
   ========================================================================== */
function showRockYoutubeFallback() {
  rockStandbyNote.hidden = true;
  rockAudioBox.hidden = true;
  rockYoutubeBox.hidden = false;
  if (rockYoutubeIframe.src !== ROCK_YOUTUBE_EMBED) {
    rockYoutubeIframe.src = ROCK_YOUTUBE_EMBED;
  }
  rockFinaleCard.classList.add("is-live");
}

function playRockAudioFile() {
  if (!rockAudioEl) {
    rockAudioEl = new Audio(ROCK_AUDIO_PATH);
    rockAudioEl.preload = "auto";

    rockAudioEl.addEventListener("play", () => {
      rockSoundwave.classList.add("is-playing");
      rockPlayBtn.textContent = "⏸ Pause The Rock";
      rockAudioStatus.textContent = "Now Playing: The People's Champ 🎸";
    });

    rockAudioEl.addEventListener("pause", () => {
      rockSoundwave.classList.remove("is-playing");
      rockPlayBtn.textContent = "▶ Play The Rock";
    });

    rockAudioEl.addEventListener("ended", () => {
      rockSoundwave.classList.remove("is-playing");
      rockPlayBtn.textContent = "↻ Replay The Rock";
      rockAudioStatus.textContent = "Happy Birthday from The Rock! 🎸";
    });

    rockAudioEl.addEventListener("error", () => {
      showRockYoutubeFallback();
    });
  }

  rockAudioBox.hidden = false;
  rockYoutubeBox.hidden = true;

  const playPromise = rockAudioEl.play();
  if (playPromise && typeof playPromise.catch === "function") {
    playPromise.catch(() => {
      if (rockAudioEl.error || rockAudioEl.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) {
        showRockYoutubeFallback();
      } else {
        rockSoundwave.classList.remove("is-playing");
        rockPlayBtn.textContent = "▶ Tap to Play The Rock 🎸";
      }
    });
  }
}

function activateRockFinale() {
  if (rockFinaleActivated) return;
  rockFinaleActivated = true;
  rockFinaleCard.classList.add("is-live");
  rockStandbyNote.hidden = true;

  // Check if audio/rock-birthday.mp3 exists; if not, immediately show YouTube embed
  fetch(ROCK_AUDIO_PATH, { method: "HEAD" })
    .then((res) => {
      if (res.ok) {
        playRockAudioFile();
      } else {
        showRockYoutubeFallback();
      }
    })
    .catch(() => {
      showRockYoutubeFallback();
    });

  rockFinaleCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function resetRockFinale() {
  rockFinaleActivated = false;
  rockFinaleCard.classList.remove("is-live");
  rockStandbyNote.hidden = false;
  rockAudioBox.hidden = true;
  rockYoutubeBox.hidden = true;
  rockYoutubeIframe.src = "";
  rockSoundwave.classList.remove("is-playing");
  if (rockAudioEl) {
    try {
      rockAudioEl.pause();
      rockAudioEl.currentTime = 0;
    } catch (_) {
      // Ignore
    }
  }
}

if (rockPlayBtn) {
  rockPlayBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!rockAudioEl) return;
    if (rockAudioEl.paused) {
      rockAudioEl.play().catch(() => showRockYoutubeFallback());
    } else {
      rockAudioEl.pause();
    }
  });
}

muteVoiceBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  isVoiceMuted = !isVoiceMuted;
  muteVoiceBtn.setAttribute("aria-pressed", String(isVoiceMuted));
  muteVoiceBtn.textContent = isVoiceMuted ? "Unmute" : "Mute";

  if (isVoiceMuted) {
    stopBroadcastNarration();
    voiceStatusText.textContent = "Anchor Muted";
  } else {
    voiceStatusText.textContent = "Anchor Ready";
  }
});

replayVoiceBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  isVoiceMuted = false;
  muteVoiceBtn.setAttribute("aria-pressed", "false");
  muteVoiceBtn.textContent = "Mute";
  resetRockFinale();
  renderCamera(0, false);
  startCamCycle();
  speakBroadcastBeats(currentNarrationBeats, activateRockFinale);
});

/* ==========================================================================
   STAGE 2: 2-IMAGE KEN BURNS BROADCAST FEED
   ========================================================================== */
function renderCamera(index, withFlash = false) {
  activeCamIndex = index % BROADCAST_IMAGES.length;
  const feed = BROADCAST_IMAGES[activeCamIndex];

  if (withFlash) {
    staticFlash.classList.remove("flash-on");
    void staticFlash.offsetWidth;
    staticFlash.classList.add("flash-on");
  }

  tvCaption.textContent = feed.caption;
  camIndicator.textContent = `${activeCamIndex + 1}/${BROADCAST_IMAGES.length}`;

  const isCctv = feed.mode === "cctv";
  heliHud.hidden = !isCctv;
  studioHud.hidden = isCctv;

  // Build image element with graceful TV static fallback
  tvMediaLayer.innerHTML = "";
  const img = document.createElement("img");
  img.src = feed.src;
  img.alt = feed.caption;
  img.className = `tv-feed-img ${isCctv ? "ken-burns-cctv" : "ken-burns-portrait"}`;

  img.onerror = () => {
    tvMediaLayer.innerHTML = `
      <div class="tv-static-placeholder">
        <div class="static-bars" aria-hidden="true">
          <span></span><span></span><span></span><span></span><span></span><span></span><span></span>
        </div>
        <div class="static-title">STAND BY • SIGNAL AWAITING PHOTO</div>
        <div class="static-filename">${feed.src}</div>
        <div class="static-note">Add this image file to your repository's <strong>images/</strong> folder to go live.</div>
      </div>
    `;
  };

  tvMediaLayer.appendChild(img);
}

function startCamCycle() {
  stopCamCycle();
  camIntervalId = setInterval(() => {
    renderCamera(activeCamIndex + 1, true);
  }, 5200);
}

function stopCamCycle() {
  if (camIntervalId) {
    clearInterval(camIntervalId);
    camIntervalId = null;
  }
}

function manualSwitchCam(e) {
  if (e) e.stopPropagation();
  renderCamera(activeCamIndex + 1, true);
  startCamCycle(); // reset 5s timer on manual tap
}

tvScreen.addEventListener("click", manualSwitchCam);
tvScreen.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    manualSwitchCam(e);
  }
});
switchCamBtn.addEventListener("click", manualSwitchCam);

/* ==========================================================================
   MAD LIBS STORY BUILDER
   ========================================================================== */
function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function pill(text) {
  return `<span class="news-pill">${escapeHtml(text)}</span>`;
}

function populateBroadcastStory() {
  const { nickname, object, celebrity, food, excuse, adjective, number } = answers;

  bulletinStoryEl.innerHTML = `
    On Christmas Eve, Amanda—known to North Pole authorities as "${pill(nickname)}"—celebrated turning 28 by teaming up with ${pill(celebrity)} to protest combined birthday-and-Christmas gifts.
    Eyewitnesses say she hijacked a ${pill(object)}, made off with ${pill(number)} servings of ${pill(food)}, and swung away through the trees (as seen in exclusive CCTV footage) after yelling "${pill(excuse)}" at Santa's elves, in what officials are calling "the most ${pill(adjective)} Christmas Eve birthday in history."
  `;

  currentNarrationBeats = buildNarrationBeats();
}

/* ==========================================================================
   STAGE TRANSITIONS
   ========================================================================== */
goLiveBtn.addEventListener("click", () => {
  if (goLiveBtn.disabled) return;

  populateBroadcastStory();
  resetRockFinale();

  // Switch stages
  stageBriefing.hidden = true;
  stageBroadcast.hidden = false;
  window.scrollTo({ top: 0, behavior: "instant" });

  // Trigger audio, calibrated anchor narration, camera cycle, and confetti right on tap
  playBreakingNewsJingle();
  renderCamera(0, false);
  startCamCycle();
  speakBroadcastBeats(currentNarrationBeats, activateRockFinale);
  launchConfettiBurst(window.innerWidth / 2, window.innerHeight * 0.35, 90);
});

playAgainBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  stopCamCycle();
  stopBroadcastNarration();
  resetRockFinale();

  stageBroadcast.hidden = true;
  stageBriefing.hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
});

// Tap anywhere on Stage 2 for extra birthday confetti
stageBroadcast.addEventListener("click", (e) => {
  if (e.target.closest("button, a, input, #tv-screen")) return;
  launchConfettiBurst(e.clientX, e.clientY, 36);
});

/* ==========================================================================
   LIGHTWEIGHT VANILLA CANVAS CONFETTI ENGINE
   ========================================================================== */
const canvas = document.getElementById("confetti-canvas");
const ctx = canvas.getContext("2d");
let particles = [];
let confettiAnimId = null;

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

const CONFETTI_COLORS = ["#ef4444", "#facc15", "#22c55e", "#38bdf8", "#f472b6", "#ffffff"];

function launchConfettiBurst(x, y, count = 60) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 3 + Math.random() * 8;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 3.5,
      size: 5 + Math.random() * 6,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      rotation: Math.random() * 360,
      vr: (Math.random() - 0.5) * 12,
      life: 1
    });
  }
  if (!confettiAnimId) animateConfetti();
}

function animateConfetti() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  particles = particles.filter((p) => p.life > 0.02 && p.y < canvas.height + 20);

  particles.forEach((p) => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.22; // gravity
    p.vx *= 0.99;
    p.rotation += p.vr;
    p.life -= 0.012;

    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.translate(p.x, p.y);
    ctx.rotate((p.rotation * Math.PI) / 180);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
    ctx.restore();
  });

  if (particles.length > 0) {
    confettiAnimId = requestAnimationFrame(animateConfetti);
  } else {
    confettiAnimId = null;
  }
}

/* ==========================================================================
   INITIALIZE
   ========================================================================== */
buildFlaps();
setupVoiceUI();
updateProgress();
