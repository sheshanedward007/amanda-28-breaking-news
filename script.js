/* ==========================================================================
   THE ROYAL CHRONICLE OF AMANDA — 28TH WINTER (CHRISTMAS EVE)
   Vanilla JS: 8 Wax-Sealed Flaps, 5-Scene Synced Storybook,
   Web Audio API Medieval Fantasy Score, Deep Male Web Speech Narrator,
   and Magical Sparkles + Fireworks Canvas Engine
   ========================================================================== */

const CLUES = [
  {
    id: "nickname",
    numeral: "I",
    label: "A royal nickname or alter ego",
    placeholder: "e.g., Lady Chaos, Queen of Naps",
    sample: "Lady Chaos of the Midnight Snack",
    type: "text"
  },
  {
    id: "weapon",
    numeral: "II",
    label: "A random household object (your enchanted weapon)",
    placeholder: "e.g., golden spatula, air fryer",
    sample: "enchanted air fryer",
    type: "text"
  },
  {
    id: "food",
    numeral: "III",
    label: "A food you would fight a dragon for",
    placeholder: "e.g., spicy ramen, garlic bread",
    sample: "truffle garlic bread",
    type: "text"
  },
  {
    id: "celebrity",
    numeral: "IV",
    label: "A celebrity (your loyal knight)",
    placeholder: "e.g., Pedro Pascal, Keanu Reeves",
    sample: "Pedro Pascal",
    type: "text"
  },
  {
    id: "animal",
    numeral: "V",
    label: "A fierce or silly animal (your trusty steed)",
    placeholder: "e.g., capybara, majestic goose",
    sample: "battle-armored capybara",
    type: "text"
  },
  {
    id: "excuse",
    numeral: "VI",
    label: "A ridiculous excuse for being late to battle",
    placeholder: "e.g., my horse needed iced coffee",
    sample: "my steed refused to leave without iced coffee",
    type: "text"
  },
  {
    id: "adjective",
    numeral: "VII",
    label: "A dramatic adjective",
    placeholder: "e.g., legendary, chaotic, unhinged",
    sample: "unhinged",
    type: "text"
  },
  {
    id: "number",
    numeral: "VIII",
    label: "A random number between 2 and 99",
    placeholder: "2 - 99",
    sample: "28",
    type: "number",
    min: 2,
    max: 99
  }
];

const CHAPTER_TITLES = [
  "CHAPTER I • THE STARRY KINGDOM",
  "CHAPTER II • THE DRAGON'S LAIR",
  "CHAPTER III • THE KNIGHTS & QUEST",
  "CHAPTER IV • THE SHOWDOWN",
  "CHAPTER V • THE ROYAL FINALE"
];

/* ==========================================================================
   STATE & DOM REFERENCES
   ========================================================================== */
const answers = {};
let audioCtx = null;
let selectedVoice = null;
const speechSupported =
  "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";

let storyBeats = [];
let currentBeatIndex = 0;
let currentSceneIndex = 0;
let isStoryPlaying = false;
let isStoryPaused = false;
let isStoryFinished = false;
let isMusicMuted = false;
let isVoiceMuted = false;
let playbackSessionId = 0;
let beatTimerId = null;

// DOM Elements
const volumeOverlay = document.getElementById("volume-overlay");
const unsealBtn = document.getElementById("unseal-btn");
const stageProphecy = document.getElementById("stage-prophecy");
const stageStory = document.getElementById("stage-story");
const formEl = document.getElementById("prophecy-form");
const progressLabel = document.getElementById("progress-label");
const progressStatus = document.getElementById("progress-status");
const progressFill = document.getElementById("progress-fill");
const beginLegendBtn = document.getElementById("begin-legend-btn");
const unlockHint = document.getElementById("unlock-hint");
const autofillBtn = document.getElementById("autofill-btn");

const cinemaStage = document.getElementById("cinema-stage");
const chapterBadge = document.getElementById("chapter-badge");
const sceneEls = Array.from(document.querySelectorAll(".scene"));
const dotEls = Array.from(document.querySelectorAll("#scene-dots .dot"));
const subtitleLine = document.getElementById("subtitle-line");
const finaleCtaWrap = document.getElementById("finale-cta-wrap");
const replayRewriteBtn = document.getElementById("replay-rewrite-btn");

const playPauseBtn = document.getElementById("play-pause-btn");
const muteMusicBtn = document.getElementById("mute-music-btn");
const muteVoiceBtn = document.getElementById("mute-voice-btn");
const rewriteMiniBtn = document.getElementById("rewrite-mini-btn");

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
   VOLUME OVERLAY & MOBILE WEB AUDIO UNLOCK
   ========================================================================== */
function ensureAudioContext() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    if (!audioCtx) {
      audioCtx = new AudioCtx();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    // Silent 1-sample buffer unlocks iOS Safari audio reliably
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

unsealBtn.addEventListener("click", () => {
  ensureAudioContext();
  if (speechSupported) selectDeepMaleVoice();
  volumeOverlay.classList.add("is-hidden");
  setTimeout(() => {
    volumeOverlay.hidden = true;
  }, 360);
});

/* ==========================================================================
   STAGE 1: 8 WAX-SEALED PARCHMENT FLAPS
   ========================================================================== */
function buildFlaps() {
  formEl.innerHTML = "";
  CLUES.forEach((clue) => {
    const card = document.createElement("div");
    card.className = "flap-card";
    card.dataset.clueId = clue.id;

    const inputAttrs =
      clue.type === "number"
        ? `type="number" inputmode="numeric" min="${clue.min}" max="${clue.max}"`
        : `type="text" autocomplete="off"`;

    card.innerHTML = `
      <div class="flap-inner">
        <div class="flap-face flap-front" role="button" tabindex="0" aria-label="Break wax seal ${clue.numeral}: ${clue.label}">
          <div class="flap-front-left">
            <div class="wax-emblem">${clue.numeral}</div>
            <div>
              <div class="flap-seal-title">ROYAL SEAL ${clue.numeral}</div>
              <div class="flap-seal-sub">Tap to break wax seal</div>
            </div>
          </div>
          <div class="wax-tag">SEALED</div>
        </div>
        <div class="flap-face flap-back">
          <div class="flap-back-header">
            <label class="flap-label" for="input-${clue.id}">${clue.numeral}. ${clue.label}</label>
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
        setTimeout(() => input.focus(), 280);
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

  progressLabel.textContent = `${count} / ${total} SEALS BROKEN`;
  progressFill.style.width = `${pct}%`;

  const allDone = count === total;
  beginLegendBtn.disabled = !allDone;
  progressStatus.textContent = allDone ? "CHRONICLE READY" : "SEALED";
  progressStatus.classList.toggle("ready", allDone);
  unlockHint.textContent = allDone
    ? "All 8 seals inscribed! Tap above to begin the legend."
    : "Inscribe all 8 seals to awaken the chronicle";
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
  beginLegendBtn.scrollIntoView({ behavior: "smooth", block: "center" });
});

/* ==========================================================================
   PURE WEB AUDIO API MEDIEVAL / FANTASY SCORE (D DORIAN / MINOR)
   Soft low cello pad drone + plucked harp/lute arpeggios + scene mood shifts
   Gentle ~18-22% master gain so narrator stays crystal clear
   ========================================================================== */
const fantasyMusic = {
  masterGain: null,
  delayNode: null,
  feedbackGain: null,
  droneOsc1: null,
  droneOsc2: null,
  droneFilter: null,
  droneGain: null,
  arpTimer: null,
  step: 0,
  mood: 0,
  running: false,

  // Frequencies for D Dorian / minor & Finale D Major
  scales: {
    0: [293.66, 349.23, 440.0, 523.25, 440.0, 392.0, 349.23, 329.63], // Starry Kingdom (D Dorian)
    1: [146.83, 220.0, 233.08, 293.66, 277.18, 220.0, 174.61, 146.83], // Dragon's Lair (deep tense D minor)
    2: [293.66, 329.63, 349.23, 440.0, 493.88, 587.33, 440.0, 392.0], // Knights & Quest (heroic Dorian)
    3: [293.66, 440.0, 523.25, 587.33, 440.0, 349.23, 523.25, 659.25], // Showdown (driving dramatic)
    4: [293.66, 369.99, 440.0, 587.33, 739.99, 880.0, 587.33, 440.0]   // Royal Finale (warm triumphant D Major)
  },

  start(initialMood = 0) {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    this.stop();

    this.mood = initialMood;
    this.step = 0;
    this.running = true;

    const now = ctx.currentTime;
    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.0001, now);
    this.masterGain.gain.linearRampToValueAtTime(isMusicMuted ? 0.0001 : 0.2, now + 1.2);
    this.masterGain.connect(ctx.destination);

    // Subtle atmospheric delay for harp/lute resonance
    this.delayNode = ctx.createDelay(0.6);
    this.delayNode.delayTime.setValueAtTime(0.32, now);
    this.feedbackGain = ctx.createGain();
    this.feedbackGain.gain.setValueAtTime(0.28, now);
    this.delayNode.connect(this.feedbackGain);
    this.feedbackGain.connect(this.delayNode);
    this.delayNode.connect(this.masterGain);

    // Warm cello-like low pad drone (D2 + A2)
    this.droneFilter = ctx.createBiquadFilter();
    this.droneFilter.type = "lowpass";
    this.droneFilter.frequency.setValueAtTime(260, now);

    this.droneGain = ctx.createGain();
    this.droneGain.gain.setValueAtTime(0.28, now);

    this.droneOsc1 = ctx.createOscillator();
    this.droneOsc1.type = "sawtooth";
    this.droneOsc1.frequency.setValueAtTime(73.42, now); // D2

    this.droneOsc2 = ctx.createOscillator();
    this.droneOsc2.type = "triangle";
    this.droneOsc2.frequency.setValueAtTime(110.0, now); // A2

    this.droneOsc1.connect(this.droneFilter);
    this.droneOsc2.connect(this.droneFilter);
    this.droneFilter.connect(this.droneGain);
    this.droneGain.connect(this.masterGain);

    this.droneOsc1.start(now);
    this.droneOsc2.start(now);

    this.scheduleNextPluck();
  },

  setMood(sceneIdx) {
    this.mood = sceneIdx;
    if (!this.running || !audioCtx || !this.droneOsc1 || !this.droneFilter) return;
    const now = audioCtx.currentTime;

    if (sceneIdx === 1) {
      // Dragon's Lair: darker, deeper cello drone
      this.droneOsc1.frequency.exponentialRampToValueAtTime(65.41, now + 1.0); // C2 tension
      this.droneOsc2.frequency.exponentialRampToValueAtTime(103.83, now + 1.0);
      this.droneFilter.frequency.exponentialRampToValueAtTime(190, now + 1.0);
    } else if (sceneIdx === 4) {
      // Royal Finale: lift into warm triumphant D Major pad + chimes
      this.droneOsc1.frequency.exponentialRampToValueAtTime(73.42, now + 1.0); // D2
      this.droneOsc2.frequency.exponentialRampToValueAtTime(146.83, now + 1.0); // D3
      this.droneFilter.frequency.exponentialRampToValueAtTime(420, now + 1.0);
      this.playFinaleChime();
    } else {
      // Starry Kingdom / Knights / Showdown
      this.droneOsc1.frequency.exponentialRampToValueAtTime(73.42, now + 1.0);
      this.droneOsc2.frequency.exponentialRampToValueAtTime(110.0, now + 1.0);
      this.droneFilter.frequency.exponentialRampToValueAtTime(sceneIdx === 3 ? 340 : 270, now + 1.0);
    }
  },

  scheduleNextPluck() {
    if (!this.running || !audioCtx) return;
    const scale = this.scales[this.mood] || this.scales[0];
    const freq = scale[this.step % scale.length];
    this.step += 1;

    this.playHarpPluck(freq);
    if (this.mood === 4 && this.step % 4 === 0) {
      this.playFinaleChime();
    }

    const intervalMs = this.mood === 3 ? 460 : this.mood === 1 ? 680 : 580;
    this.arpTimer = setTimeout(() => this.scheduleNextPluck(), intervalMs);
  },

  playHarpPluck(freq) {
    if (!audioCtx || !this.masterGain) return;
    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const filter = audioCtx.createBiquadFilter();
      const gain = audioCtx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1800, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + 1.1);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.35);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      if (this.delayNode) gain.connect(this.delayNode);

      osc.start(now);
      osc.stop(now + 1.4);
    } catch (_) {
      // Ignore
    }
  },

  playFinaleChime() {
    if (!audioCtx || !this.masterGain) return;
    const chord = [587.33, 739.99, 880.0, 1174.66]; // D5 F#5 A5 D6
    const now = audioCtx.currentTime;
    chord.forEach((freq, idx) => {
      try {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.09);

        gain.gain.setValueAtTime(0.001, now + idx * 0.09);
        gain.gain.linearRampToValueAtTime(0.12, now + idx * 0.09 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 1.8);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now + idx * 0.09);
        osc.stop(now + idx * 0.09 + 1.85);
      } catch (_) {
        // Ignore
      }
    });
  },

  setMuted(muted) {
    if (!this.masterGain || !audioCtx) return;
    const now = audioCtx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.linearRampToValueAtTime(muted ? 0.0001 : 0.2, now + 0.25);
  },

  stop() {
    this.running = false;
    if (this.arpTimer) {
      clearTimeout(this.arpTimer);
      this.arpTimer = null;
    }
    [this.droneOsc1, this.droneOsc2].forEach((osc) => {
      if (osc) {
        try {
          osc.stop();
          osc.disconnect();
        } catch (_) {}
      }
    });
    [this.droneFilter, this.droneGain, this.delayNode, this.feedbackGain, this.masterGain].forEach(
      (node) => {
        if (node) {
          try {
            node.disconnect();
          } catch (_) {}
        }
      }
    );
    this.droneOsc1 = null;
    this.droneOsc2 = null;
    this.droneFilter = null;
    this.droneGain = null;
    this.delayNode = null;
    this.feedbackGain = null;
    this.masterGain = null;
  }
};

/* ==========================================================================
   DEEP MALE NARRATOR (WEB SPEECH API)
   ========================================================================== */
function selectDeepMaleVoice() {
  if (!speechSupported) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;

  const englishVoices = voices.filter((v) => /^en/i.test(v.lang));
  if (englishVoices.length === 0) return voices[0];

  const priorityPatterns = [
    /Google UK English Male/i,
    /\bDaniel\b/i,
    /\bArthur\b/i,
    /\bAlex\b/i,
    /\bAaron\b/i,
    /\bFred\b/i,
    /Male/i,
    /Natural/i,
    /Neural/i
  ];

  for (const pattern of priorityPatterns) {
    const match = englishVoices.find((v) => pattern.test(v.name));
    if (match) {
      selectedVoice = match;
      return match;
    }
  }

  selectedVoice = englishVoices[0];
  return selectedVoice;
}

if (speechSupported) {
  selectDeepMaleVoice();
  if ("onvoiceschanged" in window.speechSynthesis) {
    window.speechSynthesis.onvoiceschanged = selectDeepMaleVoice;
  }
}

/* ==========================================================================
   5-CHAPTER STORY SCRIPT & MOVING SUBTITLES
   ========================================================================== */
function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function pill(val) {
  return `<span class="gold-pill">${escapeHtml(val)}</span>`;
}

function buildStoryBeats() {
  const { nickname, weapon, food, celebrity, animal, excuse, adjective, number } = answers;

  return [
    // Chapter 1 — Scene 1: The Starry Kingdom
    {
      scene: 0,
      spoken: "Long ago, on the frostbitten eve of Christmas in the year 1998, a legend was born into the realm:",
      html: "Long ago, on the frostbitten eve of Christmas in the year 1998, a legend was born into the realm:",
      pitch: 0.8,
      rate: 0.9,
      pauseAfter: 360
    },
    {
      scene: 0,
      spoken: `Amanda, whispered of in taverns only as ${nickname}.`,
      html: `Amanda, whispered of in taverns only as ${pill(nickname)}.`,
      pitch: 0.82,
      rate: 0.88,
      pauseAfter: 520
    },

    // Chapter 2 — Scene 2: The Dragon's Lair
    {
      scene: 1,
      spoken: `Twenty-eight winters later, a fearsome dragon descended upon the kingdom, hoarding all ${number} sacred platters of ${food}—`,
      html: `Twenty-eight winters later, a fearsome dragon descended upon the kingdom, hoarding all ${pill(number)} sacred platters of ${pill(food)}—`,
      pitch: 0.78,
      rate: 0.91,
      pauseAfter: 340
    },
    {
      scene: 1,
      spoken: "and threatening to combine everyone's birthday and Christmas gifts into one.",
      html: "and threatening to combine everyone's birthday and Christmas gifts into one.",
      pitch: 0.78,
      rate: 0.89,
      pauseAfter: 540
    },

    // Chapter 3 — Scene 3: The Knights & Quest
    {
      scene: 2,
      spoken: `The knights trembled in their armor... until Amanda rode forth atop a mighty ${animal},`,
      html: `The knights trembled in their armor… until Amanda rode forth atop a mighty ${pill(animal)},`,
      pitch: 0.81,
      rate: 0.92,
      pauseAfter: 320
    },
    {
      scene: 2,
      spoken: `alongside her sworn knight, Sir ${celebrity}, wielding nothing but an enchanted ${weapon}.`,
      html: `alongside her sworn knight, Sir ${pill(celebrity)}, wielding nothing but an enchanted ${pill(weapon)}.`,
      pitch: 0.83,
      rate: 0.9,
      pauseAfter: 520
    },

    // Chapter 4 — Scene 4: The Showdown
    {
      scene: 3,
      spoken: `When the dragon roared and asked why she had arrived so late to the battle, Amanda stared into the flames and declared: "${excuse}."`,
      html: `When the dragon roared and asked why she had arrived so late to the battle, Amanda stared into the flames and declared: “${pill(excuse)}.”`,
      pitch: 0.8,
      rate: 0.93,
      pauseAfter: 420
    },
    {
      scene: 3,
      spoken: `The dragon was so stunned by this ${adjective} audacity that it immediately fled into the night.`,
      html: `The dragon was so stunned by this ${pill(adjective)} audacity that it immediately fled into the night.`,
      pitch: 0.82,
      rate: 0.9,
      pauseAfter: 550
    },

    // Chapter 5 — Scene 5: The Royal Birthday Finale
    {
      scene: 4,
      spoken: "And so peace—and separate birthday gifts—returned to the realm.",
      html: "And so peace—and separate birthday gifts—returned to the realm.",
      pitch: 0.83,
      rate: 0.91,
      pauseAfter: 400
    },
    {
      scene: 4,
      spoken: "Raise your goblets, for today the legend turns twenty-eight. Happy Birthday, Amanda!",
      html: "Raise your goblets, for today the legend turns twenty-eight. <span class=\"gold-pill\">Happy Birthday, Amanda!</span>",
      pitch: 0.84,
      rate: 0.89,
      pauseAfter: 400
    }
  ];
}

function setActiveScene(sceneIdx) {
  currentSceneIndex = sceneIdx;
  chapterBadge.textContent = CHAPTER_TITLES[sceneIdx] || CHAPTER_TITLES[0];

  sceneEls.forEach((el, idx) => {
    const active = idx === sceneIdx;
    el.classList.toggle("is-active", active);
    el.setAttribute("aria-hidden", String(!active));
  });

  dotEls.forEach((dot, idx) => {
    dot.classList.toggle("is-active", idx === sceneIdx);
  });

  fantasyMusic.setMood(sceneIdx);

  if (sceneIdx === 4) {
    startFinaleFireworks();
  } else {
    stopFinaleFireworks();
  }
}

function showSubtitle(html) {
  subtitleLine.classList.remove("is-visible");
  // Trigger smooth fade/glide-up transition on each beat
  setTimeout(() => {
    subtitleLine.innerHTML = html;
    subtitleLine.classList.add("is-visible");
  }, 110);
}

function cancelSpeechAndTimers() {
  playbackSessionId += 1;
  if (beatTimerId) {
    clearTimeout(beatTimerId);
    beatTimerId = null;
  }
  if (speechSupported) {
    try {
      window.speechSynthesis.cancel();
    } catch (_) {}
  }
}

function playBeat(index) {
  const session = playbackSessionId;
  if (index >= storyBeats.length) {
    isStoryPlaying = false;
    isStoryPaused = false;
    isStoryFinished = true;
    playPauseBtn.textContent = "↻ Replay";
    finaleCtaWrap.hidden = false;
    return;
  }

  currentBeatIndex = index;
  const beat = storyBeats[index];

  if (beat.scene !== currentSceneIndex || index === 0) {
    setActiveScene(beat.scene);
  }
  showSubtitle(beat.html);

  const advance = () => {
    if (session !== playbackSessionId || isStoryPaused) return;
    beatTimerId = setTimeout(() => {
      if (session !== playbackSessionId || isStoryPaused) return;
      playBeat(index + 1);
    }, beat.pauseAfter || 420);
  };

  // If SpeechSynthesis is muted or unsupported, pace subtitles automatically
  if (!speechSupported || isVoiceMuted) {
    const readingMs = Math.max(2800, beat.spoken.length * 64);
    beatTimerId = setTimeout(() => {
      advance();
    }, readingMs);
    return;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(beat.spoken);
    const voice = selectedVoice || selectDeepMaleVoice();
    if (voice) utterance.voice = voice;
    utterance.pitch = beat.pitch ?? 0.8;
    utterance.rate = beat.rate ?? 0.9;

    utterance.onend = () => advance();
    utterance.onerror = () => advance();

    window.speechSynthesis.speak(utterance);
  } catch (_) {
    const readingMs = Math.max(2800, beat.spoken.length * 64);
    beatTimerId = setTimeout(() => advance(), readingMs);
  }
}

function startLegendPlayback() {
  cancelSpeechAndTimers();
  stopFinaleFireworks();

  storyBeats = buildStoryBeats();
  currentBeatIndex = 0;
  isStoryPlaying = true;
  isStoryPaused = false;
  isStoryFinished = false;
  finaleCtaWrap.hidden = true;
  playPauseBtn.textContent = "⏸ Pause";

  setActiveScene(0);
  fantasyMusic.start(0);
  playBeat(0);
}

function resetToProphecyStage() {
  cancelSpeechAndTimers();
  fantasyMusic.stop();
  stopFinaleFireworks();
  isStoryPlaying = false;
  isStoryPaused = false;
  isStoryFinished = false;

  stageStory.hidden = true;
  stageProphecy.hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ==========================================================================
   STAGE 2 CONTROLS
   ========================================================================== */
beginLegendBtn.addEventListener("click", () => {
  if (beginLegendBtn.disabled) return;
  ensureAudioContext();

  stageProphecy.hidden = true;
  stageStory.hidden = false;
  window.scrollTo({ top: 0, behavior: "instant" });

  startLegendPlayback();
  spawnMagicSparkles(window.innerWidth / 2, window.innerHeight * 0.3, 45);
});

playPauseBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  if (isStoryFinished) {
    startLegendPlayback();
    return;
  }

  if (!isStoryPaused) {
    // Pause
    isStoryPaused = true;
    cancelSpeechAndTimers();
    fantasyMusic.setMuted(true);
    playPauseBtn.textContent = "▶ Resume";
  } else {
    // Resume from current beat
    isStoryPaused = false;
    if (!isMusicMuted) fantasyMusic.setMuted(false);
    playPauseBtn.textContent = "⏸ Pause";
    playBeat(currentBeatIndex);
  }
});

muteMusicBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  isMusicMuted = !isMusicMuted;
  muteMusicBtn.setAttribute("aria-pressed", String(isMusicMuted));
  muteMusicBtn.classList.toggle("is-muted", isMusicMuted);
  if (!isStoryPaused) {
    fantasyMusic.setMuted(isMusicMuted);
  }
});

muteVoiceBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  isVoiceMuted = !isVoiceMuted;
  muteVoiceBtn.setAttribute("aria-pressed", String(isVoiceMuted));
  muteVoiceBtn.classList.toggle("is-muted", isVoiceMuted);

  if (isStoryPlaying && !isStoryPaused && !isStoryFinished) {
    // Restart current beat cleanly with new voice setting
    cancelSpeechAndTimers();
    playBeat(currentBeatIndex);
  }
});

replayRewriteBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  resetToProphecyStage();
});

rewriteMiniBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  resetToProphecyStage();
});

// Tap anywhere on the animated scene to spawn glowing magical gold sparkles/embers
cinemaStage.addEventListener("pointerdown", (e) => {
  spawnMagicSparkles(e.clientX, e.clientY, 26);
});

/* ==========================================================================
   CANVAS FX ENGINE: MAGICAL GOLD SPARKLES & FINALE FIREWORKS
   ========================================================================== */
const fxCanvas = document.getElementById("fx-canvas");
const fxCtx = fxCanvas.getContext("2d");
let particles = [];
let fxAnimId = null;
let fireworksTimer = null;

function resizeFxCanvas() {
  fxCanvas.width = window.innerWidth;
  fxCanvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeFxCanvas);
resizeFxCanvas();

const MAGIC_COLORS = ["#fef08a", "#f5c451", "#fb923c", "#ffffff", "#fde047"];
const FIREWORK_COLORS = ["#fde047", "#f59e0b", "#f43f5e", "#38bdf8", "#c084fc", "#ffffff"];

function spawnMagicSparkles(x, y, count = 24) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1.2 + Math.random() * 4.5;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.2,
      radius: 1.5 + Math.random() * 3,
      color: MAGIC_COLORS[Math.floor(Math.random() * MAGIC_COLORS.length)],
      life: 1,
      decay: 0.018 + Math.random() * 0.015,
      gravity: 0.04
    });
  }
  if (!fxAnimId) animateFx();
}

function launchFireworkBurst() {
  const stageRect = cinemaStage.getBoundingClientRect();
  if (stageRect.width === 0) return;

  const x = stageRect.left + stageRect.width * (0.18 + Math.random() * 0.64);
  const y = stageRect.top + stageRect.height * (0.14 + Math.random() * 0.36);
  const baseColor = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];

  for (let i = 0; i < 34; i++) {
    const angle = (Math.PI * 2 * i) / 34 + (Math.random() - 0.5) * 0.15;
    const speed = 1.8 + Math.random() * 3.8;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 1.8 + Math.random() * 2.2,
      color: Math.random() > 0.3 ? baseColor : "#fef08a",
      life: 1,
      decay: 0.014 + Math.random() * 0.01,
      gravity: 0.055
    });
  }
  if (!fxAnimId) animateFx();
}

function startFinaleFireworks() {
  stopFinaleFireworks();
  launchFireworkBurst();
  fireworksTimer = setInterval(launchFireworkBurst, 1500);
}

function stopFinaleFireworks() {
  if (fireworksTimer) {
    clearInterval(fireworksTimer);
    fireworksTimer = null;
  }
}

function animateFx() {
  fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
  particles = particles.filter((p) => p.life > 0.02);

  particles.forEach((p) => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += p.gravity;
    p.vx *= 0.985;
    p.life -= p.decay;

    fxCtx.save();
    fxCtx.globalAlpha = Math.max(0, p.life);
    fxCtx.shadowBlur = 10;
    fxCtx.shadowColor = p.color;
    fxCtx.fillStyle = p.color;
    fxCtx.beginPath();
    fxCtx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    fxCtx.fill();
    fxCtx.restore();
  });

  if (particles.length > 0) {
    fxAnimId = requestAnimationFrame(animateFx);
  } else {
    fxAnimId = null;
  }
}

/* ==========================================================================
   INITIALIZE
   ========================================================================== */
buildFlaps();
updateProgress();
