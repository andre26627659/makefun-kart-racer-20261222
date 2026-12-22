// Heads-up display and screens: position tower, lap counter, item slot,
// speedometer, minimap, countdown, title, pause and results podium.

import { VIEW, TOTAL_LAPS, MAX_SPEED, BOOST_SPEED, PALETTE, ITEMS, formatRaceTime, ordinal } from './config.js';
import { playerOf } from './race.js';

const FONT = '"Trebuchet MS", Verdana, system-ui, sans-serif';

function panel(ctx, x, y, w, h, radius = 16, fill = 'rgba(23,32,60,0.78)') {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,243,214,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, value, x, y, size, color = PALETTE.cream, align = 'left', weight = 900) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

export function drawHud(ctx, race, time) {
  const player = playerOf(race);
  drawPositionAndLap(ctx, race, player);
  drawStandingsTower(ctx, race);
  drawRaceClock(ctx, race, player);
  drawMinimap(ctx, race);
  drawItemSlot(ctx, race, player, time);
  drawSpeedometer(ctx, player);
  drawDriftMeter(ctx, player);
  drawBanner(ctx, race);
  if (race.phase === 'countdown') drawCountdown(ctx, race);
}

function drawPositionAndLap(ctx, race, player) {
  panel(ctx, 22, 20, 218, 104);
  text(ctx, 'POS', 42, 44, 19, PALETTE.gold);
  text(ctx, `${player.position || 5}`, 42, 88, 58);
  text(ctx, `/ 8`, 104, 96, 30, 'rgba(255,243,214,0.75)');
  text(ctx, `LAP ${Math.min(player.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 228, 52, 27, PALETTE.cream, 'right');
  text(ctx, ordinal(player.position || 5), 228, 92, 24, PALETTE.teal, 'right');
}

function drawStandingsTower(ctx, race) {
  const standings = race.standings || race.racers;
  panel(ctx, 22, 138, 196, 8 * 27 + 14, 14, 'rgba(23,32,60,0.62)');
  standings.forEach((racer, i) => {
    const y = 160 + i * 27;
    if (racer.def.isPlayer) {
      ctx.fillStyle = 'rgba(255,197,61,0.28)';
      ctx.beginPath(); ctx.roundRect(30, y - 12, 180, 24, 8); ctx.fill();
    }
    text(ctx, `${i + 1}`, 44, y, 17, 'rgba(255,243,214,0.8)', 'center');
    ctx.fillStyle = racer.def.body;
    ctx.beginPath(); ctx.arc(66, y, 7, 0, Math.PI * 2); ctx.fill();
    text(ctx, racer.def.name, 82, y, 17, racer.def.isPlayer ? PALETTE.gold : PALETTE.cream);
    if (racer.finished) text(ctx, '🏁', 202, y, 15, PALETTE.cream, 'right');
  });
}

function drawRaceClock(ctx, race, player) {
  panel(ctx, VIEW.width / 2 - 128, 18, 256, 62, 16, 'rgba(23,32,60,0.66)');
  text(ctx, formatRaceTime(race.phase === 'countdown' ? 0 : race.time), VIEW.width / 2, 42, 30, PALETTE.cream, 'center');
  const lapInfo = player.bestLap ? `best lap ${formatRaceTime(player.bestLap)}` : '🏮 Lantern Circuit · 3 laps';
  text(ctx, lapInfo, VIEW.width / 2, 66, 15, 'rgba(255,243,214,0.8)', 'center', 700);
}

function drawMinimap(ctx, race) {
  const x = VIEW.width - 196;
  const y = 18;
  const w = 174;
  const h = 150;
  panel(ctx, x, y, w, h, 16, 'rgba(23,32,60,0.66)');
  text(ctx, 'LANTERN CIRCUIT', x + w / 2, y + 20, 14, PALETTE.gold, 'center');
  const points = race.track.minimap;
  const px = (p) => x + 18 + p.x * (w - 36);
  const py = (p) => y + 36 + p.y * (h - 52);
  ctx.strokeStyle = 'rgba(255,243,214,0.9)';
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  points.forEach((p, i) => { if (i === 0) ctx.moveTo(px(p), py(p)); else ctx.lineTo(px(p), py(p)); });
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = PALETTE.asphalt;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Start/finish tick
  ctx.fillStyle = '#fff';
  ctx.fillRect(px(points[0]) - 5, py(points[0]) - 5, 10, 10);
  for (const racer of race.racers) {
    const frac = ((racer.dist % race.track.trackLength) + race.track.trackLength) % race.track.trackLength / race.track.trackLength;
    const p = points[Math.floor(frac * points.length) % points.length];
    ctx.fillStyle = racer.def.body;
    ctx.strokeStyle = '#17203c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px(p), py(p), racer.def.isPlayer ? 7 : 5, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
}

export function drawItemIcon(ctx, item, cx, cy, size) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 60;
  ctx.scale(s, s);
  switch (item.icon) {
    case 'flame':
      ctx.fillStyle = '#ff7a2f';
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.quadraticCurveTo(24, -2, 16, 18);
      ctx.quadraticCurveTo(9, 30, 0, 30);
      ctx.quadraticCurveTo(-16, 28, -18, 8);
      ctx.quadraticCurveTo(-18, -10, 0, -28);
      ctx.fill();
      ctx.fillStyle = '#ffd60a';
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.quadraticCurveTo(13, 8, 7, 20);
      ctx.quadraticCurveTo(0, 27, -7, 20);
      ctx.quadraticCurveTo(-12, 6, 0, -8);
      ctx.fill();
      break;
    case 'bubble':
      ctx.fillStyle = 'rgba(89,215,255,0.35)';
      ctx.strokeStyle = '#59d7ff';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, 26, Math.PI * 1.1, Math.PI * 1.5); ctx.stroke();
      break;
    case 'spark':
      ctx.fillStyle = '#ffc53d';
      ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#17203c';
      ctx.font = `900 34px ${FONT}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('⚡', 0, 2);
      break;
    case 'ink':
      ctx.fillStyle = '#2a2140';
      ctx.beginPath(); ctx.arc(0, 2, 24, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c4b5fd';
      ctx.lineWidth = 5;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 20, 2 + Math.sin(a) * 20);
        ctx.lineTo(Math.cos(a) * 31, 2 + Math.sin(a) * 31);
        ctx.stroke();
      }
      ctx.fillStyle = '#ff5d8f';
      ctx.beginPath(); ctx.arc(0, -4, 8, 0, Math.PI * 2); ctx.fill();
      break;
    case 'magnet':
      ctx.strokeStyle = '#ff5d8f';
      ctx.lineWidth = 15;
      ctx.beginPath(); ctx.arc(0, 2, 20, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = '#ff5d8f';
      ctx.fillRect(-27, 0, 15, 24);
      ctx.fillRect(12, 0, 15, 24);
      ctx.fillStyle = '#fff3d6';
      ctx.fillRect(-27, 14, 15, 10);
      ctx.fillRect(12, 14, 15, 10);
      break;
    case 'lantern':
      ctx.fillStyle = '#ffb703';
      ctx.beginPath(); ctx.ellipse(0, 0, 21, 27, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d94f3d';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(0, 0, 12, 27, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#d94f3d';
      ctx.fillRect(-9, -33, 18, 8);
      ctx.fillRect(-3, 27, 6, 12);
      break;
  }
  ctx.restore();
}

function drawItemSlot(ctx, race, player, time) {
  const x = 26;
  const y = VIEW.height - 138;
  panel(ctx, x, y, 262, 112, 18, 'rgba(23,32,60,0.82)');
  text(ctx, 'ITEM', x + 18, y + 24, 16, PALETTE.gold);
  text(ctx, 'E / CLICK', x + 244, y + 24, 15, 'rgba(255,243,214,0.75)', 'right');
  if (player.roulette > 0) {
    const cycle = Object.values(ITEMS);
    const item = cycle[Math.floor(time * 14) % cycle.length];
    drawItemIcon(ctx, item, x + 52, y + 70, 62);
    text(ctx, 'ROLLING…', x + 96, y + 70, 22, PALETTE.cream);
  } else if (player.item) {
    const pulse = 1 + Math.sin(time * 6) * 0.06;
    drawItemIcon(ctx, player.item, x + 52, y + 70, 66 * pulse);
    text(ctx, player.item.name, x + 94, y + 58, 21, PALETTE.cream);
    text(ctx, player.item.hint, x + 94, y + 84, 15, 'rgba(255,243,214,0.78)', 'left', 700);
  } else if (player.shield) {
    drawItemIcon(ctx, ITEMS.bubble, x + 52, y + 70, 62);
    text(ctx, 'SHIELD UP', x + 94, y + 58, 21, '#59d7ff');
    text(ctx, 'grab a ? box for more', x + 94, y + 84, 15, 'rgba(255,243,214,0.78)', 'left', 700);
  } else {
    ctx.strokeStyle = 'rgba(255,243,214,0.4)';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 7]);
    ctx.beginPath(); ctx.roundRect(x + 24, y + 42, 56, 56, 12); ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, '?', x + 52, y + 71, 34, 'rgba(255,243,214,0.55)', 'center');
    text(ctx, 'NO ITEM', x + 94, y + 58, 21, 'rgba(255,243,214,0.8)');
    text(ctx, 'drive through a ? box', x + 94, y + 84, 15, 'rgba(255,243,214,0.78)', 'left', 700);
  }
}

function drawSpeedometer(ctx, player) {
  const cx = VIEW.width - 118;
  const cy = VIEW.height - 104;
  const r = 82;
  ctx.fillStyle = 'rgba(23,32,60,0.82)';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,243,214,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  const frac = Math.min(1, player.speed / BOOST_SPEED);
  ctx.strokeStyle = 'rgba(255,243,214,0.25)';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.arc(cx, cy, r - 14, Math.PI * 0.75, Math.PI * 2.25); ctx.stroke();
  ctx.strokeStyle = frac > 0.78 ? PALETTE.coral : PALETTE.teal;
  ctx.beginPath(); ctx.arc(cx, cy, r - 14, Math.PI * 0.75, Math.PI * 0.75 + frac * Math.PI * 1.5); ctx.stroke();
  const kmh = Math.round((player.speed / MAX_SPEED) * 132);
  text(ctx, `${kmh}`, cx, cy - 8, 44, PALETTE.cream, 'center');
  text(ctx, 'km/h', cx, cy + 26, 17, 'rgba(255,243,214,0.8)', 'center', 700);
  if (player.boostTime > 0 || player.starTime > 0) {
    text(ctx, 'BOOST!', cx, cy - 46, 19, PALETTE.gold, 'center');
  }
}

function drawDriftMeter(ctx, player) {
  if (!player.drifting && player.driftCharge <= 0) return;
  const w = 280;
  const x = VIEW.width / 2 - w / 2;
  const y = VIEW.height - 44;
  panel(ctx, x, y, w, 30, 15, 'rgba(23,32,60,0.75)');
  const frac = Math.min(1, player.driftCharge / 1.05);
  ctx.fillStyle = frac >= 1 ? PALETTE.gold : frac > 0.43 ? '#59d7ff' : 'rgba(89,215,255,0.55)';
  ctx.beginPath();
  ctx.roundRect(x + 5, y + 5, (w - 10) * frac, 20, 10);
  ctx.fill();
  text(ctx, frac >= 1 ? 'RELEASE FOR TURBO!' : 'DRIFT…', VIEW.width / 2, y + 16, 16, '#17203c', 'center');
}

function drawBanner(ctx, race) {
  const banner = race.banner;
  if (!banner || race.time > banner.until) return;
  const age = race.time - banner.born;
  const scale = age < 0.22 ? 0.7 + (age / 0.22) * 0.3 : 1;
  const alpha = race.time > banner.until - 0.4 ? (banner.until - race.time) / 0.4 : 1;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.translate(VIEW.width / 2, 168);
  ctx.scale(scale, scale);
  ctx.font = `900 54px ${FONT}`;
  const tw = ctx.measureText(banner.text).width;
  panel(ctx, -tw / 2 - 40, -48, tw + 80, banner.sub ? 108 : 88, 24, 'rgba(23,32,60,0.86)');
  text(ctx, banner.text, 0, banner.sub ? -12 : 0, 54, PALETTE.gold, 'center');
  if (banner.sub) text(ctx, banner.sub, 0, 34, 21, PALETTE.cream, 'center', 700);
  ctx.restore();
}

function drawCountdown(ctx, race) {
  const n = Math.ceil(race.countdown);
  const frac = race.countdown - Math.floor(race.countdown);
  const scale = 1.35 - frac * 0.35;
  ctx.save();
  ctx.translate(VIEW.width / 2, 300);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(23,32,60,0.55)';
  ctx.beginPath(); ctx.arc(0, 0, 92, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 6;
  ctx.stroke();
  text(ctx, n > 0 ? `${n}` : 'GO!', 0, 4, 92, PALETTE.cream, 'center');
  ctx.restore();
  panel(ctx, VIEW.width / 2 - 232, 424, 464, 44, 22, 'rgba(23,32,60,0.82)');
  text(ctx, 'hold ↑ / W for a launch boost', VIEW.width / 2, 447, 23, PALETTE.cream, 'center');
}

export function drawTitleScreen(ctx, race, time) {
  ctx.fillStyle = 'rgba(16,22,44,0.42)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, VIEW.width / 2 - 400, 52, 800, 238, 28, 'rgba(23,32,60,0.88)');
  text(ctx, '🏮 LANTERN HARBOR 🏮', VIEW.width / 2, 108, 30, PALETTE.gold, 'center');
  ctx.save();
  ctx.shadowColor = 'rgba(23,32,60,0.8)';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 7;
  text(ctx, 'KART', VIEW.width / 2, 196, 128, PALETTE.cream, 'center');
  ctx.restore();
  text(ctx, 'drift the sunset circuit · 8 karts · 3 laps · items, shortcuts & comebacks',
    VIEW.width / 2, 272, 25, PALETTE.cream, 'center', 700);

  const cards = [
    ['🏁 RACE', 'WASD / arrows drive\nShift + steer = drift\nrelease for turbo'],
    ['🎁 ITEMS', 'E or click fires\nember · bubble · spark\nink · magnet · lantern'],
    ['🌊 SHORTCUT', 'the pier inside the\nbig right-hander is\nfast — and narrow'],
  ];
  cards.forEach(([title, body], i) => {
    const x = VIEW.width / 2 - 468 + i * 320;
    panel(ctx, x, 318, 296, 148, 20, 'rgba(23,32,60,0.84)');
    text(ctx, title, x + 148, 352, 26, PALETTE.gold, 'center');
    body.split('\n').forEach((line, j) => {
      text(ctx, line, x + 148, 392 + j * 27, 20, PALETTE.cream, 'center', 700);
    });
  });

  const pulse = 1 + Math.sin(time * 4.4) * 0.035;
  ctx.save();
  ctx.translate(VIEW.width / 2, 548);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath(); ctx.roundRect(-218, -40, 436, 80, 40); ctx.fill();
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 4;
  ctx.stroke();
  text(ctx, '▶  START RACE', 0, 2, 38, '#fff', 'center');
  ctx.restore();
  text(ctx, 'press ENTER or click · P pause · R restart · M mute', VIEW.width / 2, 622, 20,
    'rgba(255,243,214,0.9)', 'center', 700);
}

export function drawPauseScreen(ctx) {
  ctx.fillStyle = 'rgba(16,22,44,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, VIEW.width / 2 - 260, 238, 520, 220, 24, 'rgba(23,32,60,0.92)');
  text(ctx, '⏸ PAUSED', VIEW.width / 2, 300, 52, PALETTE.cream, 'center');
  text(ctx, 'P / Esc resume · R restart race', VIEW.width / 2, 362, 24, PALETTE.cream, 'center', 700);
  text(ctx, 'Shift drift · E item · find the pier shortcut', VIEW.width / 2, 404, 20,
    'rgba(255,243,214,0.8)', 'center', 700);
}

export function drawResultsScreen(ctx, race, time) {
  const player = playerOf(race);
  const results = race.results || (race.standings || []).map((r) => ({
    name: r.def.name, body: r.def.body, position: r.position,
    time: r.finished ? r.finishTime : null, isPlayer: !!r.def.isPlayer,
  }));
  ctx.fillStyle = 'rgba(16,22,44,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const x = VIEW.width / 2 - 330;
  panel(ctx, x, 92, 660, 520, 26, 'rgba(23,32,60,0.92)');
  const medal = player.position === 1 ? '🥇' : player.position === 2 ? '🥈' : player.position === 3 ? '🥉' : '🏁';
  text(ctx, `${medal} ${ordinal(player.position || 5)} PLACE`, VIEW.width / 2, 146, 54, PALETTE.gold, 'center');
  text(ctx, player.position === 1
    ? 'you crossed the finish first — harbor champion!'
    : 'the lanterns are lit for the rematch', VIEW.width / 2, 192, 21, PALETTE.cream, 'center', 700);
  results.forEach((row, i) => {
    const y = 238 + i * 38;
    if (row.isPlayer) {
      ctx.fillStyle = 'rgba(255,197,61,0.30)';
      ctx.beginPath(); ctx.roundRect(x + 26, y - 17, 608, 34, 10); ctx.fill();
    }
    text(ctx, `${row.position}`, x + 58, y, 23, PALETTE.cream, 'center');
    ctx.fillStyle = row.body;
    ctx.beginPath(); ctx.arc(x + 96, y, 10, 0, Math.PI * 2); ctx.fill();
    text(ctx, row.name, x + 122, y, 23, row.isPlayer ? PALETTE.gold : PALETTE.cream);
    text(ctx, row.time ? formatRaceTime(row.time) : 'still racing…', x + 610, y, 22,
      'rgba(255,243,214,0.9)', 'right');
  });
  const pulse = 1 + Math.sin(time * 4.4) * 0.03;
  ctx.save();
  ctx.translate(VIEW.width / 2, 574);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = PALETTE.teal;
  ctx.beginPath(); ctx.roundRect(-190, -30, 380, 60, 30); ctx.fill();
  text(ctx, '↻  RACE AGAIN', 0, 2, 30, '#fff', 'center');
  ctx.restore();
}
