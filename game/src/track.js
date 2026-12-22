// The Lantern Circuit: a sunset harbor loop built from road segments.
// Each segment carries its curve, height, scenery, item boxes and boost pads.

import { SEGMENT_LENGTH, RUMBLE } from './config.js';

const LENGTH = { short: 26, medium: 48, long: 78 };
const CURVE = { easy: 1.6, medium: 3.1, hard: 4.6 };
const HILL = { low: 14, medium: 30, high: 52 };

function easeInOut(a, b, t) {
  return a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5);
}

export function buildLanternCircuit() {
  const segments = [];
  let lastY = 0;

  function addSegment(curve, y) {
    const n = segments.length;
    segments.push({
      index: n,
      curve,
      band: Math.floor(n / RUMBLE) % 2,
      p1: { world: { x: 0, y: lastY, z: n * SEGMENT_LENGTH }, camera: {}, screen: {} },
      p2: { world: { x: 0, y, z: (n + 1) * SEGMENT_LENGTH }, camera: {}, screen: {} },
      scenery: [],
      itemBoxes: [],
      boostPad: false,
      shortcut: false,
      finishLine: false,
      fog: 0,
      clip: 0,
      looped: false,
    });
    lastY = y;
  }

  function addRoad(enter, hold, leave, curve, hill) {
    const startY = lastY;
    const endY = startY + hill * SEGMENT_LENGTH * 0.42;
    const total = enter + hold + leave;
    for (let n = 0; n < enter; n++) addSegment(easeInOut(0, curve, n / enter), easeInOut(startY, endY, n / total));
    for (let n = 0; n < hold; n++) addSegment(curve, easeInOut(startY, endY, (enter + n) / total));
    for (let n = 0; n < leave; n++) addSegment(easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
  }

  // A lap with a story: harbor straight, lantern S-bends, the lighthouse climb,
  // a pier shortcut on the inside of the big right-hander, then home.
  addRoad(LENGTH.medium, LENGTH.medium, LENGTH.medium, 0, 0);            // start / finish straight
  addRoad(LENGTH.short, LENGTH.medium, LENGTH.short, CURVE.easy, HILL.low); // harbor sweep right
  addRoad(LENGTH.short, LENGTH.short, LENGTH.short, -CURVE.medium, -HILL.low); // lantern bend left
  addRoad(LENGTH.short, LENGTH.medium, LENGTH.short, CURVE.medium, HILL.medium); // climb to the lighthouse
  addRoad(LENGTH.medium, LENGTH.medium, LENGTH.medium, -CURVE.easy, -HILL.medium); // downhill esses
  addRoad(LENGTH.short, LENGTH.long, LENGTH.short, CURVE.hard, 0);       // the big right-hander (pier inside)
  addRoad(LENGTH.short, LENGTH.short, LENGTH.short, -CURVE.hard, HILL.low); // market hairpin left
  addRoad(LENGTH.medium, LENGTH.long, LENGTH.medium, CURVE.easy, -HILL.low); // sunset back straight
  addRoad(LENGTH.short, LENGTH.medium, LENGTH.short, -CURVE.medium, HILL.high); // final climb
  addRoad(LENGTH.medium, LENGTH.medium, LENGTH.medium, CURVE.easy, -HILL.high); // dive to the arch

  const trackLength = segments.length * SEGMENT_LENGTH;

  decorateCircuit(segments);
  placeItemRowsAndBoostPads(segments);
  markPierShortcut(segments);
  segments[0].finishLine = true;
  segments[1].finishLine = true;

  return { segments, trackLength, minimap: traceMinimap(segments) };
}

function decorateCircuit(segments) {
  for (let n = 0; n < segments.length; n++) {
    const seg = segments[n];
    if (n % 6 === 0) seg.scenery.push({ kind: 'lantern', offset: -1.55 });
    if (n % 6 === 3) seg.scenery.push({ kind: 'lantern', offset: 1.55 });
    if (n % 17 === 5) seg.scenery.push({ kind: 'palm', offset: -2.6 - (n % 5) * 0.35 });
    if (n % 23 === 9) seg.scenery.push({ kind: 'crates', offset: 2.3 });
    if (n % 31 === 14) seg.scenery.push({ kind: 'boat', offset: -4.6 });
    if (n % 41 === 20) seg.scenery.push({ kind: 'sign', offset: 2.05, label: n % 82 === 20 ? 'DRIFT!' : 'BOOST →' });
    if (n % 53 === 30) seg.scenery.push({ kind: 'stall', offset: -2.4 });
  }
  // Landmarks the screenshots can brag about.
  const at = (fraction) => segments[Math.floor(segments.length * fraction) % segments.length];
  at(0.30).scenery.push({ kind: 'lighthouse', offset: -5.2 });
  at(0.62).scenery.push({ kind: 'ferris', offset: 6.4 });
  at(0.86).scenery.push({ kind: 'lighthouse', offset: 5.6 });
}

function placeItemRowsAndBoostPads(segments) {
  const rowsAt = [0.07, 0.24, 0.42, 0.58, 0.74, 0.9];
  for (const fraction of rowsAt) {
    const seg = segments[Math.floor(segments.length * fraction)];
    for (const x of [-0.62, 0, 0.62]) seg.itemBoxes.push({ x, takenUntil: 0, spin: x * 4 });
  }
  const padsAt = [0.16, 0.36, 0.52, 0.68, 0.82, 0.96];
  for (const fraction of padsAt) {
    const start = Math.floor(segments.length * fraction);
    for (let i = 0; i < 3; i++) segments[(start + i) % segments.length].boostPad = true;
  }
}

function markPierShortcut(segments) {
  // Inside of the big right-hander: a wooden pier over the water. Riding it is
  // faster than the road, but the planks are narrow and the drop is wet.
  const start = Math.floor(segments.length * 0.465);
  const end = Math.floor(segments.length * 0.545);
  for (let n = start; n < end; n++) {
    segments[n].shortcut = true;
    if (n % 4 === 0) segments[n].scenery.push({ kind: 'pierPost', offset: 1.95 });
  }
  segments[start - 2].scenery.push({ kind: 'sign', offset: 1.9, label: 'PIER →' });
}

function traceMinimap(segments) {
  // A clean closed spline sketch of the circuit for the HUD map: harbor
  // straight at the bottom, lighthouse climb, pier bend, market hairpin.
  const control = [
    [0.30, 0.92], [0.62, 0.94], [0.86, 0.84], [0.92, 0.62],
    [0.78, 0.50], [0.88, 0.32], [0.74, 0.12], [0.48, 0.08],
    [0.30, 0.22], [0.12, 0.18], [0.06, 0.42], [0.20, 0.58],
    [0.10, 0.78], [0.16, 0.92],
  ];
  const points = [];
  const samplesPerSpan = Math.max(4, Math.floor(segments.length / control.length));
  for (let i = 0; i < control.length; i++) {
    const p0 = control[(i + control.length - 1) % control.length];
    const p1 = control[i];
    const p2 = control[(i + 1) % control.length];
    const p3 = control[(i + 2) % control.length];
    for (let j = 0; j < samplesPerSpan; j++) {
      const t = j / samplesPerSpan;
      const t2 = t * t;
      const t3 = t2 * t;
      points.push({
        x: 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t +
          (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
          (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        y: 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t +
          (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
          (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      });
    }
  }
  return points;
}

export function segmentAt(track, z) {
  const wrapped = ((z % track.trackLength) + track.trackLength) % track.trackLength;
  return track.segments[Math.floor(wrapped / SEGMENT_LENGTH) % track.segments.length];
}

export function wrapDistance(track, z) {
  return ((z % track.trackLength) + track.trackLength) % track.trackLength;
}

export function overlapX(aX, aW, bX, bW, percent = 1) {
  const half = percent / 2;
  return !((aX + aW * half) < (bX - bW * half) || (aX - aW * half) > (bX + bW * half));
}
