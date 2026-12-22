// Lantern Harbor Kart — shared tuning: canvas, race format, racers, items, palette.

export const VIEW = { width: 1280, height: 720, horizon: 318 };
export const SEGMENT_LENGTH = 200;
export const RUMBLE = 3;
export const ROAD_HALF_WIDTH = 2150;
export const CAMERA_HEIGHT = 1180;
export const CAMERA_DEPTH = 0.84;
export const DRAW_SEGMENTS = 150;
export const PLAYER_Z = CAMERA_HEIGHT * CAMERA_DEPTH;
export const TOTAL_LAPS = 3;
export const MAX_SPEED = SEGMENT_LENGTH * 62;
export const BOOST_SPEED = SEGMENT_LENGTH * 82;
export const OFFROAD_LIMIT = SEGMENT_LENGTH * 24;

export const PALETTE = {
  ink: '#17203c',
  cream: '#fff3d6',
  coral: '#ff6b57',
  coralDark: '#d94f3d',
  teal: '#12b5a5',
  tealDark: '#0b7f78',
  gold: '#ffc53d',
  skyTop: '#2b3a7a',
  skyMid: '#b8548f',
  skyLow: '#ff9e5e',
  sea: '#1d7f9e',
  seaLight: '#2fa8bf',
  sand: '#f2c078',
  sandDark: '#e0a75e',
  asphalt: '#3d4767',
  asphaltDark: '#35405e',
  lane: '#ffe9b8',
};

export const RACERS = [
  { name: 'YOU', driver: 'Pip', body: '#ffcf3f', trim: '#17203c', helmet: '#ff6b57', skill: 1.0, isPlayer: true },
  { name: 'MIRA', driver: 'Mira', body: '#ff5d8f', trim: '#fff3d6', helmet: '#7c3aed', skill: 0.985 },
  { name: 'JUNO', driver: 'Juno', body: '#12b5a5', trim: '#17203c', helmet: '#fff3d6', skill: 0.972 },
  { name: 'OTTO', driver: 'Otto', body: '#5b8cff', trim: '#fff3d6', helmet: '#17203c', skill: 0.96 },
  { name: 'SABLE', driver: 'Sable', body: '#8b5cf6', trim: '#ffc53d', helmet: '#17203c', skill: 0.95 },
  { name: 'FERN', driver: 'Fern', body: '#58c96b', trim: '#17203c', helmet: '#ffcf3f', skill: 0.94 },
  { name: 'BRAM', driver: 'Bram', body: '#ff8a3d', trim: '#17203c', helmet: '#12b5a5', skill: 0.928 },
  { name: 'LUX', driver: 'Lux', body: '#f4f6ff', trim: '#ff5d8f', helmet: '#5b8cff', skill: 0.915 },
];

export const ITEMS = {
  ember: { id: 'ember', name: 'EMBER BOOST', icon: 'flame', color: '#ff7a2f', hint: 'a hot burst of speed' },
  bubble: { id: 'bubble', name: 'BUBBLE SHIELD', icon: 'bubble', color: '#59d7ff', hint: 'blocks one hit' },
  spark: { id: 'spark', name: 'SPARK SHELL', icon: 'spark', color: '#ffc53d', hint: 'hunts the kart ahead' },
  ink: { id: 'ink', name: 'INK MINE', icon: 'ink', color: '#8b5cf6', hint: 'dropped behind you' },
  magnet: { id: 'magnet', name: 'MAGNET HOOK', icon: 'magnet', color: '#ff5d8f', hint: 'reels you to the pack' },
  lantern: { id: 'lantern', name: 'LANTERN STAR', icon: 'lantern', color: '#ffe066', hint: 'glowing and untouchable' },
};

// Comeback-weighted item table: leaders defend, trailers get the fireworks.
export function rollItemForPosition(position, random) {
  const table = position <= 2
    ? ['bubble', 'ink', 'ember', 'bubble', 'spark']
    : position <= 5
      ? ['ember', 'spark', 'bubble', 'magnet', 'ink', 'ember']
      : ['lantern', 'magnet', 'ember', 'spark', 'lantern', 'magnet'];
  return ITEMS[table[Math.floor(random() * table.length) % table.length]];
}

export function formatRaceTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '--:--.-';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

export function ordinal(n) {
  return ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][n - 1] || `${n}th`;
}
