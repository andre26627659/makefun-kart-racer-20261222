// Lantern Harbor Kart — entry point.
// Wires the circuit, race simulation, renderer, HUD, input and audio together
// and runs the fixed-timestep game loop.

import { RACERS, MAX_SPEED } from './config.js';
import { buildLanternCircuit } from './track.js';
import { createRace, startCountdown, updateRace, usePlayerItem, playerOf } from './race.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { paintKartSprite } from './render-karts.js';
import { renderScene } from './render-road.js';
import { drawHud, drawTitleScreen, drawPauseScreen, drawResultsScreen } from './render-hud.js';
import { stageScreenshot } from './shots.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const track = buildLanternCircuit();
const race = createRace(track);
const kartSprites = RACERS.map((racer, i) => paintKartSprite(racer, i + 1));
const audio = createAudio();

let paused = false;
let muted = false;
let titleOrbit = 0;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotMode = shotName ? stageScreenshot(race, shotName) : false;

function confirmAction() {
  audio.ensureStarted();
  if (race.phase === 'title' || race.phase === 'finished') {
    paused = false;
    startCountdown(race);
  }
}

const input = createInput(canvas, {
  onUseItem() {
    audio.ensureStarted();
    usePlayerItem(race);
  },
  onConfirm: confirmAction,
  onPause() {
    if (race.phase === 'racing' || race.phase === 'countdown') paused = !paused;
  },
  onReset() {
    if (race.phase !== 'title') {
      paused = false;
      startCountdown(race);
    }
  },
  onMute() {
    muted = audio.toggleMute();
  },
  onAnyInput() {
    audio.ensureStarted();
  },
  onCanvasClick(x, y) {
    if (race.phase === 'title' || race.phase === 'finished') {
      confirmAction();
      return;
    }
    if (race.phase === 'racing') usePlayerItem(race);
  },
});

function drainEvents() {
  for (const event of race.events) {
    switch (event.type) {
      case 'countdown': audio.countdown(event.final); break;
      case 'pickup': case 'itemReady': audio.pickup(); break;
      case 'boost': case 'boostPad': case 'driftBoost': audio.boost(); break;
      case 'shield': audio.shield(); break;
      case 'launch': audio.launch(); break;
      case 'hit': case 'bump': audio.hit(); break;
      case 'lap': audio.lap(); break;
      case 'finish': audio.finish(); break;
    }
  }
  race.events.length = 0;
}

let lastTimestamp = performance.now();
let accumulator = 0;
const STEP = 1 / 60;

function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.min(0.1, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  const time = now / 1000;

  if (!shotMode && !paused) {
    accumulator += elapsed;
    while (accumulator >= STEP) {
      if (race.phase === 'title') {
        // Slow orbit around the grid behind the title screen.
        titleOrbit += STEP;
        const player = playerOf(race);
        player.dist = Math.sin(titleOrbit * 0.24) * 420 - 4200;
        player.x = Math.sin(titleOrbit * 0.4) * 0.24;
        race.skyOffset += STEP * 0.05;
      } else {
        updateRace(race, STEP, input);
      }
      accumulator -= STEP;
    }
    drainEvents();
  }

  const player = playerOf(race);
  audio.update(
    elapsed,
    player.speed / MAX_SPEED,
    player.drifting,
    !paused && (race.phase === 'racing' || race.phase === 'countdown'),
  );

  renderScene(ctx, race, kartSprites, shotMode ? 12.5 : time);
  if (race.phase === 'title') {
    drawTitleScreen(ctx, race, time);
  } else {
    drawHud(ctx, race, shotMode ? 12.5 : time);
    if (race.phase === 'finished' && race.results) drawResultsScreen(ctx, race, time);
  }
  if (paused) drawPauseScreen(ctx);
  if (muted) {
    ctx.fillStyle = 'rgba(23,32,60,0.8)';
    ctx.beginPath(); ctx.roundRect(1150, 640, 104, 40, 20); ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.font = '900 19px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🔇 MUTED', 1202, 661);
  }
}

requestAnimationFrame(frame);
