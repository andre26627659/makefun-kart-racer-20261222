// Race simulation: grid, countdown, player drift physics, rival AI,
// item pickups and effects, laps, positions and the finish.

import {
  RACERS, TOTAL_LAPS, MAX_SPEED, BOOST_SPEED, OFFROAD_LIMIT, SEGMENT_LENGTH, rollItemForPosition,
} from './config.js';
import { segmentAt, wrapDistance, overlapX } from './track.js';
import { steeringAxis } from './input.js';

export function createRace(track, random = Math.random) {
  const race = {
    track,
    random,
    phase: 'title',
    time: 0,
    countdown: 0,
    countdownBeep: 4,
    racers: [],
    shells: [],
    mines: [],
    particles: [],
    events: [],
    banner: null,
    shake: 0,
    skyOffset: 0,
    hillOffset: 0,
    results: null,
  };
  resetRace(race);
  return race;
}

export function resetRace(race) {
  race.time = 0;
  race.countdown = 0;
  race.countdownBeep = 4;
  race.shells = [];
  race.mines = [];
  race.particles = [];
  race.events = [];
  race.banner = null;
  race.shake = 0;
  race.results = null;
  // Starting grid: two columns, player in 5th with four rivals to hunt down.
  const gridSlots = [
    { dist: -4200, x: 0.02 },     // player, slot 5, arch in view ahead
    { dist: -2550, x: -0.45 }, { dist: -2550, x: 0.45 },
    { dist: -3375, x: -0.45 }, { dist: -3375, x: 0.45 },
    { dist: -5025, x: 0.45 }, { dist: -5850, x: -0.45 }, { dist: -5850, x: 0.45 },
  ];
  race.racers = RACERS.map((def, i) => ({
    def,
    index: i,
    dist: gridSlots[i].dist,
    x: gridSlots[i].x,
    speed: 0,
    steerVisual: 0,
    slip: 0,
    drifting: false,
    driftDir: 0,
    driftCharge: 0,
    item: null,
    roulette: 0,
    boostTime: 0,
    shield: false,
    starTime: 0,
    spinTime: 0,
    finished: false,
    finishTime: null,
    lap: 1,
    lastLapTime: 0,
    bestLap: null,
    lane: gridSlots[i].x,
    laneTimer: 1 + i * 0.7,
    itemTimer: 4 + i * 2.3,
    wobble: i * 1.37,
  }));
  for (const seg of race.track.segments) {
    for (const box of seg.itemBoxes) box.takenUntil = 0;
  }
  updatePositions(race);
}

export function playerOf(race) {
  return race.racers[0];
}

export function startCountdown(race) {
  resetRace(race);
  race.phase = 'countdown';
  race.countdown = 3.6;
  race.countdownBeep = 4;
}

function showBanner(race, text, sub, seconds = 1.8) {
  race.banner = { text, sub, until: race.time + seconds, born: race.time };
}

function emit(race, type, data = {}) {
  race.events.push({ type, ...data });
}

export function spawnParticles(race, kind, count, spread = 1) {
  for (let i = 0; i < count; i++) {
    race.particles.push({
      kind,
      x: (race.random() - 0.5) * 2 * spread,
      y: race.random(),
      vx: (race.random() - 0.5) * 2.4,
      vy: 0.6 + race.random() * 1.6,
      life: 0.5 + race.random() * 0.7,
      maxLife: 1.2,
      size: 4 + race.random() * 10,
      hue: race.random(),
    });
  }
  if (race.particles.length > 420) race.particles.splice(0, race.particles.length - 420);
}

export function updateRace(race, dt, input) {
  race.time += dt;
  updateParticles(race, dt);
  if (race.shake > 0) race.shake = Math.max(0, race.shake - dt * 2.4);

  if (race.phase === 'countdown') {
    race.countdown -= dt;
    const beep = Math.ceil(race.countdown);
    if (beep < race.countdownBeep && beep >= 0) {
      race.countdownBeep = beep;
      emit(race, 'countdown', { final: beep === 0 });
    }
    revEnginesOnGrid(race, input);
    if (race.countdown <= 0) {
      race.phase = 'racing';
      showBanner(race, 'GO!', 'drift the lantern bends — E fires your item', 1.4);
      // A clean launch if you were holding the throttle, a bogged one if not.
      if (input.accelerate) playerOf(race).boostTime = Math.max(playerOf(race).boostTime, 0.55);
    }
    return;
  }

  if (race.phase !== 'racing' && race.phase !== 'finished') return;

  updatePlayer(race, dt, input);
  for (let i = 1; i < race.racers.length; i++) updateRival(race, race.racers[i], dt);
  updateShellsAndMines(race, dt);
  resolveKartBumps(race);
  updatePositions(race);
  checkLapsAndFinish(race);
}

function revEnginesOnGrid(race, input) {
  const player = playerOf(race);
  player.steerVisual = steeringAxis(input);
  player.speed = input.accelerate ? MAX_SPEED * 0.06 : 0;
}

function surfaceAt(race, racer) {
  const seg = segmentAt(race.track, racer.dist);
  if (seg.shortcut && racer.x > 1.02 && racer.x < 1.98) return 'pier';
  if (Math.abs(racer.x) > 1.02) return 'offroad';
  return 'road';
}

function updatePlayer(race, dt, input) {
  const player = playerOf(race);
  const seg = segmentAt(race.track, player.dist);
  const speedPercent = player.speed / MAX_SPEED;
  const steer = steeringAxis(input);
  player.steerVisual += (steer - player.steerVisual) * Math.min(1, dt * 10);

  if (player.spinTime > 0) {
    player.spinTime -= dt;
    player.speed = Math.max(0, player.speed - MAX_SPEED * 1.5 * dt);
    player.slip += dt * 14;
  } else {
    updateDrift(race, player, dt, input, steer, speedPercent);
    const dx = dt * (1.55 + speedPercent * 1.15) * (player.drifting ? 1.25 : 1);
    player.x += steer * dx;
    // Centrifugal push throws you wide; drifting bites back against it.
    const grip = player.drifting ? 0.34 : 0.62;
    player.x -= seg.curve * speedPercent * dt * grip;
    player.x = Math.max(-2.35, Math.min(2.35, player.x));

    const surface = surfaceAt(race, player);
    const boosting = player.boostTime > 0 || player.starTime > 0;
    const topSpeed = boosting ? BOOST_SPEED : MAX_SPEED;
    if (input.accelerate && race.phase === 'racing') {
      player.speed += MAX_SPEED * (boosting ? 0.85 : 0.42) * dt;
    } else if (input.brake) {
      player.speed -= MAX_SPEED * 1.25 * dt;
    } else {
      player.speed -= MAX_SPEED * 0.16 * dt;
    }
    if (surface === 'offroad' && player.speed > OFFROAD_LIMIT && !boosting) {
      player.speed -= MAX_SPEED * 1.1 * dt;
      if (race.random() < dt * 22) spawnParticles(race, 'sand', 2, 1.4);
    }
    if (surface === 'pier') {
      player.speed += MAX_SPEED * 0.22 * dt;
      if (race.random() < dt * 10) spawnParticles(race, 'sparkle', 1, 1.2);
    }
    if (seg.boostPad && Math.abs(player.x) < 0.95 && player.boostTime < 0.7) {
      player.boostTime = 0.85;
      emit(race, 'boostPad');
      spawnParticles(race, 'flame', 14, 1);
    }
    player.speed = Math.max(0, Math.min(topSpeed, player.speed));
  }

  player.boostTime = Math.max(0, player.boostTime - dt);
  player.starTime = Math.max(0, player.starTime - dt);
  if (player.boostTime > 0 || player.starTime > 0) spawnParticles(race, 'flame', 2, 0.7);
  if (player.drifting) spawnParticles(race, player.driftCharge > 1.1 ? 'driftGold' : 'driftBlue', 3, 1.1);

  player.dist += player.speed * dt;
  race.skyOffset += seg.curve * speedPercent * dt * 0.55;
  race.hillOffset += seg.curve * speedPercent * dt * 0.22;
  collectItemBox(race, player);
  updateRoulette(race, player, dt);
}

function updateDrift(race, player, dt, input, steer, speedPercent) {
  const wantsDrift = input.drift && steer !== 0 && speedPercent > 0.42 && race.phase === 'racing';
  if (wantsDrift && !player.drifting) {
    player.drifting = true;
    player.driftDir = Math.sign(steer);
    player.driftCharge = 0;
  }
  if (player.drifting) {
    if (!input.drift || speedPercent < 0.3) {
      // Release: charged drift pays out as a boost, longer charge = bigger tier.
      if (player.driftCharge > 1.05) {
        player.boostTime = Math.max(player.boostTime, 1.25);
        emit(race, 'driftBoost', { tier: 2 });
        spawnParticles(race, 'flame', 22, 1);
      } else if (player.driftCharge > 0.45) {
        player.boostTime = Math.max(player.boostTime, 0.65);
        emit(race, 'driftBoost', { tier: 1 });
        spawnParticles(race, 'flame', 12, 1);
      }
      player.drifting = false;
      player.driftCharge = 0;
    } else {
      player.driftCharge += dt;
      player.slip += ((player.driftDir * 0.62) - player.slip) * Math.min(1, dt * 7);
    }
  }
  if (!player.drifting && player.spinTime <= 0) {
    player.slip += ((steer * 0.16) - player.slip) * Math.min(1, dt * 8);
  }
}

function updateRival(race, rival, dt) {
  const seg = segmentAt(race.track, rival.dist);
  const ahead = segmentAt(race.track, rival.dist + SEGMENT_LENGTH * 14);
  const player = playerOf(race);

  if (rival.spinTime > 0) {
    rival.spinTime -= dt;
    rival.speed = Math.max(0, rival.speed - MAX_SPEED * 1.4 * dt);
  } else {
    // Rubber-banding kept gentle: rivals are beatable, never teleporting.
    const gap = (player.dist - rival.dist) / SEGMENT_LENGTH;
    const rubber = Math.max(-0.045, Math.min(0.055, gap * 0.0016));
    const curveSlow = 1 - Math.min(0.20, Math.abs(ahead.curve) * 0.034);
    const boosting = rival.boostTime > 0 || rival.starTime > 0;
    let target = MAX_SPEED * rival.def.skill * curveSlow * (1 + rubber);
    if (boosting) target = BOOST_SPEED * 0.96;
    if (surfaceAt(race, rival) === 'offroad') target = Math.min(target, OFFROAD_LIMIT * 1.25);
    const accel = rival.speed < target ? MAX_SPEED * 0.52 : MAX_SPEED * 0.9;
    rival.speed += Math.sign(target - rival.speed) * Math.min(Math.abs(target - rival.speed), accel * dt);

    rival.laneTimer -= dt;
    if (rival.laneTimer <= 0) {
      rival.laneTimer = 1.6 + race.random() * 2.6;
      rival.lane = (race.random() * 2 - 1) * 0.68;
      if (seg.shortcut && race.random() < 0.4) rival.lane = 1.45; // some rivals know the pier
    }
    // Dodge mines and karts directly ahead.
    for (const mine of race.mines) {
      const dz = mine.dist - rival.dist;
      if (dz > 0 && dz < SEGMENT_LENGTH * 7 && Math.abs(mine.x - rival.x) < 0.5) {
        rival.lane = mine.x > 0 ? -0.62 : 0.62;
      }
    }
    rival.x += (rival.lane - rival.x) * Math.min(1, dt * 1.5);
    rival.x -= seg.curve * (rival.speed / MAX_SPEED) * dt * 0.16;
    rival.x = Math.max(-1.95, Math.min(1.95, rival.x));
    rival.slip = Math.max(-0.4, Math.min(0.4, (rival.lane - rival.x) * 0.5 - seg.curve * 0.035));
    rival.drifting = Math.abs(seg.curve) > 3 && rival.speed > MAX_SPEED * 0.62;

    if (seg.boostPad && Math.abs(rival.x) < 0.95) rival.boostTime = Math.max(rival.boostTime, 0.8);
  }

  rival.boostTime = Math.max(0, rival.boostTime - dt);
  rival.starTime = Math.max(0, rival.starTime - dt);
  rival.dist += rival.speed * dt;
  collectItemBox(race, rival);
  updateRoulette(race, rival, dt);

  // Rivals use what they pick up, on a human-ish delay.
  rival.itemTimer -= dt;
  if (rival.item && rival.itemTimer <= 0 && race.phase === 'racing') {
    useItem(race, rival);
    rival.itemTimer = 5 + race.random() * 6;
  }
}

function collectItemBox(race, racer) {
  if (racer.item || racer.roulette > 0 || race.phase !== 'racing') return;
  const seg = segmentAt(race.track, racer.dist);
  for (const box of seg.itemBoxes) {
    if (box.takenUntil <= race.time && Math.abs(racer.x - box.x) < 0.38) {
      box.takenUntil = race.time + 6;
      racer.roulette = 0.75;
      if (racer.def.isPlayer) {
        emit(race, 'pickup');
        spawnParticles(race, 'sparkle', 16, 1);
      }
      return;
    }
  }
}

function updateRoulette(race, racer, dt) {
  if (racer.roulette <= 0) return;
  racer.roulette -= dt;
  if (racer.roulette <= 0) {
    racer.item = rollItemForPosition(racer.position || 5, race.random);
    if (racer.def.isPlayer) emit(race, 'itemReady', { item: racer.item });
  }
}

export function usePlayerItem(race) {
  const player = playerOf(race);
  if (race.phase !== 'racing' || !player.item || player.spinTime > 0) return false;
  useItem(race, player);
  return true;
}

function useItem(race, racer) {
  const item = racer.item;
  if (!item) return;
  racer.item = null;
  const isPlayer = racer.def.isPlayer;
  switch (item.id) {
    case 'ember':
      racer.boostTime = Math.max(racer.boostTime, 1.7);
      if (isPlayer) { emit(race, 'boost'); spawnParticles(race, 'flame', 26, 1); }
      break;
    case 'bubble':
      racer.shield = true;
      if (isPlayer) emit(race, 'shield');
      break;
    case 'lantern':
      racer.starTime = 5.5;
      racer.boostTime = Math.max(racer.boostTime, 2.2);
      if (isPlayer) { emit(race, 'boost'); showBanner(race, 'LANTERN STAR!', 'glowing, fast, untouchable', 1.3); }
      break;
    case 'ink':
      race.mines.push({ dist: racer.dist - SEGMENT_LENGTH * 2.2, x: racer.x, owner: racer.index, born: race.time });
      if (isPlayer) emit(race, 'launch');
      break;
    case 'spark': {
      const target = race.racers
        .filter((r) => r.index !== racer.index && r.dist > racer.dist)
        .sort((a, b) => a.dist - b.dist)[0];
      race.shells.push({
        dist: racer.dist + SEGMENT_LENGTH * 1.5, x: racer.x,
        speed: BOOST_SPEED * 1.12, owner: racer.index,
        targetIndex: target ? target.index : -1, born: race.time,
      });
      if (isPlayer) emit(race, 'launch');
      break;
    }
    case 'magnet': {
      const ahead = race.racers
        .filter((r) => r.index !== racer.index && r.dist > racer.dist)
        .sort((a, b) => a.dist - b.dist)[0];
      racer.boostTime = Math.max(racer.boostTime, ahead ? 2.4 : 1.2);
      if (ahead) racer.lane = ahead.x;
      if (isPlayer) { emit(race, 'boost'); showBanner(race, 'MAGNET HOOK!', 'reeling you back to the pack', 1.2); }
      break;
    }
  }
}

function hitRacer(race, racer, sourceName) {
  if (racer.starTime > 0) return false;
  if (racer.shield) {
    racer.shield = false;
    if (racer.def.isPlayer) { showBanner(race, 'SHIELD POPPED!', 'the bubble took that one', 1.2); emit(race, 'shield'); }
    return true;
  }
  racer.spinTime = 1.15;
  racer.drifting = false;
  racer.driftCharge = 0;
  if (racer.def.isPlayer) {
    race.shake = 1;
    emit(race, 'hit');
    showBanner(race, 'SPUN OUT!', sourceName ? `clipped by ${sourceName}` : 'shake it off — go!', 1.3);
    spawnParticles(race, 'sand', 20, 1.6);
  }
  return true;
}

function updateShellsAndMines(race, dt) {
  for (const shell of race.shells) {
    shell.dist += shell.speed * dt;
    const target = race.racers[shell.targetIndex];
    if (target) shell.x += (target.x - shell.x) * Math.min(1, dt * 2.6);
    for (const racer of race.racers) {
      if (racer.index === shell.owner || shell.dead) continue;
      if (Math.abs(racer.dist - shell.dist) < SEGMENT_LENGTH * 0.8 && Math.abs(racer.x - shell.x) < 0.45) {
        hitRacer(race, racer, 'a spark shell');
        shell.dead = true;
      }
    }
    if (race.time - shell.born > 6) shell.dead = true;
  }
  race.shells = race.shells.filter((s) => !s.dead);

  for (const mine of race.mines) {
    for (const racer of race.racers) {
      if (mine.dead || racer.index === mine.owner) continue;
      if (race.time - mine.born < 0.4) continue;
      if (Math.abs(racer.dist - mine.dist) < SEGMENT_LENGTH * 0.75 && Math.abs(racer.x - mine.x) < 0.42) {
        hitRacer(race, racer, 'an ink mine');
        mine.dead = true;
      }
    }
    if (race.time - mine.born > 30) mine.dead = true;
  }
  race.mines = race.mines.filter((m) => !m.dead);
}

function resolveKartBumps(race) {
  for (let i = 0; i < race.racers.length; i++) {
    for (let j = i + 1; j < race.racers.length; j++) {
      const a = race.racers[i];
      const b = race.racers[j];
      const dz = Math.abs(a.dist - b.dist);
      if (dz < SEGMENT_LENGTH * 0.85 && overlapX(a.x, 0.52, b.x, 0.52)) {
        const push = a.x < b.x ? -1 : 1;
        a.x += push * 0.035;
        b.x -= push * 0.035;
        const faster = a.speed > b.speed ? a : b;
        const slower = faster === a ? b : a;
        if (faster.starTime > 0 && slower.spinTime <= 0) hitRacer(race, slower, 'a glowing kart');
        else faster.speed = Math.max(slower.speed * 0.94, faster.speed - MAX_SPEED * 0.12);
        if (a.def.isPlayer || b.def.isPlayer) {
          race.shake = Math.max(race.shake, 0.35);
          emit(race, 'bump');
        }
      }
    }
  }
}

export function updatePositions(race) {
  const sorted = [...race.racers].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.dist - a.dist;
  });
  sorted.forEach((racer, i) => { racer.position = i + 1; });
  race.standings = sorted;
  return sorted;
}

function checkLapsAndFinish(race) {
  const trackLength = race.track.trackLength;
  for (const racer of race.racers) {
    const lap = Math.max(1, Math.floor(Math.max(0, racer.dist) / trackLength) + 1);
    if (lap !== racer.lap && !racer.finished) {
      const lapTime = race.time - racer.lastLapTime;
      if (racer.lastLapTime > 0 && (!racer.bestLap || lapTime < racer.bestLap)) racer.bestLap = lapTime;
      racer.lastLapTime = race.time;
      racer.lap = lap;
      if (racer.def.isPlayer && race.phase === 'racing') {
        if (lap === TOTAL_LAPS) { showBanner(race, 'FINAL LAP!', 'bring it home under the lanterns', 1.8); emit(race, 'lap'); }
        else if (lap <= TOTAL_LAPS) { showBanner(race, `LAP ${lap} / ${TOTAL_LAPS}`, 'item rows restock every few seconds', 1.5); emit(race, 'lap'); }
      }
    }
    if (!racer.finished && racer.dist >= TOTAL_LAPS * trackLength) {
      racer.finished = true;
      racer.finishTime = race.time;
      if (racer.def.isPlayer && race.phase === 'racing') {
        race.phase = 'finished';
        updatePositions(race);
        showBanner(race, 'FINISH!', `you crossed ${racer.position === 1 ? 'first' : 'the line'} — results below`, 3.2);
        emit(race, 'finish');
        spawnParticles(race, 'confetti', 130, 2.2);
      }
    }
  }
  if (race.phase === 'finished' && !race.results) {
    // Rivals keep rolling for a few seconds so the table can settle.
    const player = playerOf(race);
    if (race.time > player.finishTime + 2.5 || race.racers.every((r) => r.finished)) {
      race.results = updatePositions(race).map((r) => ({
        name: r.def.name, body: r.def.body, position: r.position,
        time: r.finished ? r.finishTime : null, isPlayer: !!r.def.isPlayer,
      }));
    }
  }
}

function updateParticles(race, dt) {
  for (const p of race.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy -= dt * 1.4;
  }
  race.particles = race.particles.filter((p) => p.life > 0);
}

export function playerSegment(race) {
  return segmentAt(race.track, playerOf(race).dist);
}

export function wrappedPlayerZ(race) {
  return wrapDistance(race.track, playerOf(race).dist);
}
