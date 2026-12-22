// Deterministic screenshot staging (?shot=cover|grid|items|finish).
// Each shot arranges a real race state and lets the normal renderer draw it:
// no compositing, no borrowed art — the same code the player sees.

import { MAX_SPEED, SEGMENT_LENGTH, ITEMS } from './config.js';
import { playerOf, spawnParticles, updatePositions } from './race.js';

export function stageScreenshot(race, shotName) {
  const trackLength = race.track.trackLength;
  const player = playerOf(race);
  race.phase = 'racing';

  const place = (racer, dist, x, speedFrac = 0.9) => {
    racer.dist = dist;
    racer.x = x;
    racer.lane = x;
    racer.speed = MAX_SPEED * speedFrac;
  };

  if (shotName === 'grid') {
    race.phase = 'countdown';
    race.countdown = 2.4;
    race.time = 0;
    // Whole field on the grid under the arch, item row visible up the road.
    const slots = [
      [-4200, 0.02], [-2550, -0.45], [-2550, 0.45], [-3375, -0.45],
      [-3375, 0.45], [-5025, 0.45], [-5850, -0.45], [-5850, 0.45],
    ];
    race.racers.forEach((racer, i) => place(racer, slots[i][0], slots[i][1], 0));
    player.item = null;
    return true;
  }

  if (shotName === 'cover') {
    // The money frame: lap 2, drifting with a charged boost, rivals alongside,
    // an item row and the finish arch ahead, HUD reading POS 3 / LAP 2.
    const base = trackLength * 1.965;
    place(player, base, -0.18, 1.02);
    player.lap = 2;
    player.drifting = true;
    player.driftDir = 1;
    player.driftCharge = 1.2;
    player.slip = 0.58;
    player.boostTime = 0.9;
    player.item = ITEMS.ember;
    race.time = 47.3;
    place(race.racers[1], base + SEGMENT_LENGTH * 9, 0.48, 0.97);
    place(race.racers[2], base + SEGMENT_LENGTH * 5.5, -0.66, 0.96);
    place(race.racers[3], base - 60, 0.82, 0.95);
    place(race.racers[4], base - SEGMENT_LENGTH * 3, 0.55, 0.94);
    place(race.racers[5], base - SEGMENT_LENGTH * 7, -0.6, 0.92);
    place(race.racers[6], base - SEGMENT_LENGTH * 12, 0.2, 0.9);
    place(race.racers[7], base - SEGMENT_LENGTH * 18, -0.3, 0.88);
    race.racers[2].shield = true;
    // An item row waiting just past the arch, as the race would deal it.
    const rowSeg = race.track.segments[
      Math.floor(((base + SEGMENT_LENGTH * 26) % trackLength) / SEGMENT_LENGTH)
    ];
    if (!rowSeg.itemBoxes.length) {
      for (const x of [-0.62, 0, 0.62]) rowSeg.itemBoxes.push({ x, takenUntil: 0, spin: x * 4 });
    }
    spawnParticles(race, 'driftGold', 46, 1.5);
    spawnParticles(race, 'flame', 30, 0.9);
    race.banner = { text: 'LAP 2 / 3', sub: 'drift charged — release for turbo!', born: race.time - 0.5, until: race.time + 4 };
    updatePositions(race);
    return true;
  }

  if (shotName === 'items') {
    // Item chaos on the pier-shortcut bend: boxes ahead, a spark shell flying,
    // a mine dropped, shield up, lantern star glowing on a rival.
    const base = trackLength * 0.405;
    place(player, base, 0.34, 0.94);
    player.lap = 1;
    player.shield = true;
    player.item = ITEMS.spark;
    player.slip = -0.22;
    race.time = 21.6;
    place(race.racers[1], base + SEGMENT_LENGTH * 11, -0.4, 0.96);
    place(race.racers[2], base + SEGMENT_LENGTH * 7, 0.62, 0.95);
    place(race.racers[3], base + SEGMENT_LENGTH * 3.4, -0.72, 0.94);
    place(race.racers[4], base - SEGMENT_LENGTH * 2.5, -0.55, 0.93);
    place(race.racers[5], base - SEGMENT_LENGTH * 6, 0.7, 0.91);
    place(race.racers[6], base - SEGMENT_LENGTH * 11, -0.15, 0.89);
    place(race.racers[7], base - SEGMENT_LENGTH * 16, 0.35, 0.87);
    race.racers[1].starTime = 4;
    race.racers[4].boostTime = 1.2;
    race.shells.push({
      dist: base + SEGMENT_LENGTH * 5.2, x: 0.1, speed: MAX_SPEED,
      owner: 0, targetIndex: 2, born: race.time,
    });
    race.mines.push({ dist: base + SEGMENT_LENGTH * 4.2, x: -0.55, owner: 3, born: race.time - 2 });
    spawnParticles(race, 'sparkle', 26, 1.4);
    race.banner = { text: 'ITEM ROW AHEAD!', sub: 'spark shell away — shield up', born: race.time - 0.5, until: race.time + 4 };
    updatePositions(race);
    return true;
  }

  if (shotName === 'finish') {
    // Crossing first under the arch on the final lap, confetti in the air.
    const base = trackLength * 2.972;
    place(player, base, 0.05, 1.05);
    player.lap = 3;
    player.boostTime = 1.1;
    player.item = ITEMS.lantern;
    race.time = 96.8;
    place(race.racers[1], base - 70, -0.85, 0.97);
    place(race.racers[2], base - SEGMENT_LENGTH * 7.5, 0.6, 0.96);
    place(race.racers[3], base - SEGMENT_LENGTH * 11, -0.2, 0.94);
    place(race.racers[4], base - SEGMENT_LENGTH * 15, 0.45, 0.92);
    place(race.racers[5], base - SEGMENT_LENGTH * 20, -0.65, 0.9);
    place(race.racers[6], base - SEGMENT_LENGTH * 26, 0.15, 0.88);
    place(race.racers[7], base - SEGMENT_LENGTH * 33, -0.35, 0.86);
    spawnParticles(race, 'confetti', 150, 2.3);
    spawnParticles(race, 'flame', 24, 0.9);
    race.banner = null; // confetti + POS 1 + LAP 3/3 tell the finish story
    updatePositions(race);
    return true;
  }

  return false;
}
