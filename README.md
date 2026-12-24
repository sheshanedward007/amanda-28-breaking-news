# Amanda's 28th Birthday — Christmas Eve Breaking News 🎄🎂

A mobile-first, zero-dependency static birthday website built with vanilla HTML, CSS, and JavaScript.

## Adding Your Photos

To replace the styled TV static placeholders in the live broadcast feed, add these two images to the `images/` folder:

1. `images/amanda.jpg` — Displayed on **Cam 1** with a slow Ken Burns zoom-in (*"FILE PHOTO: AMANDA (AGE 28) LOOKING SUSPICIOUSLY INNOCENT"*).
2. `images/monkey.jpg` — Displayed on **Cam 2** with shaky-cam + `"LIVE HELICOPTER CAM"` overlay (*"EXCLUSIVE CCTV FOOTAGE: SUSPECT FLEEING THE SCENE AT HIGH SPEED"*).

## Project Structure

- `index.html` — Stage 1 (Classified Press Briefing) and Stage 2 (Live Broadcast Reveal)
- `style.css` — Mobile-first layout (`max-width: 480px`), 3D paper flap animations, Ken Burns & shaky-cam effects, scrolling news ticker
- `script.js` — 2-image configuration at the top, interactive flaps, Web Audio API jingle, Web Speech API anchor narration, and canvas confetti
- `images/` — Drop `amanda.jpg` and `monkey.jpg` here
