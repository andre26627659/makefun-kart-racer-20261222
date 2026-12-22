// Scene renderer: sunset sky and harbor skyline, the projected road,
// scenery, item boxes, rival karts, the start arch and the player's kart.

import {
  VIEW, SEGMENT_LENGTH, ROAD_HALF_WIDTH, CAMERA_HEIGHT, CAMERA_DEPTH,
  DRAW_SEGMENTS, PLAYER_Z, PALETTE, MAX_SPEED,
} from './config.js';
import { segmentAt, wrapDistance } from './track.js';
import { scenerySprite, SCENERY_SIZE } from './render-scenery.js';
import { paintItemBoxSprite } from './render-karts.js';
import { playerOf } from './race.js';

function project(point, cameraX, cameraY, cameraZ) {
  point.camera.x = (point.world.x || 0) - cameraX;
  point.camera.y = (point.world.y || 0) - cameraY;
  point.camera.z = (point.world.z || 0) - cameraZ;
  point.screen.scale = CAMERA_DEPTH / Math.max(1, point.camera.z);
  point.screen.x = Math.round(VIEW.width / 2 + (point.screen.scale * point.camera.x * VIEW.width) / 2);
  point.screen.y = Math.round(VIEW.height / 2 - (point.screen.scale * point.camera.y * VIEW.height) / 2);
  point.screen.w = Math.round(point.screen.scale * ROAD_HALF_WIDTH * VIEW.width / 2);
}

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
}

export function renderScene(ctx, race, kartSprites, time) {
  const player = playerOf(race);
  const shakeX = race.shake ? (Math.random() - 0.5) * 14 * race.shake : 0;
  const shakeY = race.shake ? (Math.random() - 0.5) * 10 * race.shake : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawSkyAndHarbor(ctx, race, time);
  const visible = projectRoad(ctx, race, player);
  drawRoadSegments(ctx, visible);
  drawSegmentContents(ctx, race, visible, kartSprites, time);
  drawPlayerKart(ctx, race, kartSprites[0], time);
  drawScreenParticles(ctx, race);
  if (player.boostTime > 0 || player.starTime > 0) drawSpeedLines(ctx, time);
  ctx.restore();
  drawVignette(ctx);
}

function drawSkyAndHarbor(ctx, race, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.horizon + 60);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.45, PALETTE.skyMid);
  sky.addColorStop(0.8, PALETTE.skyLow);
  sky.addColorStop(1, '#ffd29a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Low sun with a halo, drifting slowly against the curves.
  const sunX = VIEW.width * 0.72 - (race.skyOffset % 2) * 90;
  const sunY = 238;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  halo.addColorStop(0, 'rgba(255,236,170,0.95)');
  halo.addColorStop(0.35, 'rgba(255,180,100,0.45)');
  halo.addColorStop(1, 'rgba(255,150,80,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#fff0bc';
  ctx.beginPath(); ctx.arc(sunX, sunY, 46, 0, Math.PI * 2); ctx.fill();

  drawCloudLayer(ctx, race.skyOffset * 26 + time * 2, 70, 'rgba(255,205,190,0.75)', 1);
  drawCloudLayer(ctx, race.skyOffset * 48 + time * 4, 132, 'rgba(255,170,160,0.55)', 0.7);

  // Distant hills, then the harbor skyline with lit windows.
  drawHillLayer(ctx, race.hillOffset * 120, VIEW.horizon - 6, '#5b4a86', 64);
  drawHarborSkyline(ctx, race.skyOffset * 220);
}

function drawCloudLayer(ctx, offset, baseY, color, scale) {
  ctx.fillStyle = color;
  const spacing = 340 * scale;
  const start = -((offset % spacing) + spacing) % spacing;
  for (let x = start - spacing; x < VIEW.width + spacing; x += spacing) {
    const y = baseY + Math.sin(x * 0.01) * 12;
    ctx.beginPath();
    ctx.ellipse(x + 80 * scale, y, 86 * scale, 20 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 140 * scale, y - 14 * scale, 62 * scale, 17 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 30 * scale, y - 8 * scale, 52 * scale, 14 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHillLayer(ctx, offset, baseY, color, amp) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  for (let x = 0; x <= VIEW.width; x += 32) {
    const y = baseY - amp * (0.45 + 0.55 * Math.abs(Math.sin((x + offset) * 0.0042)));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW.width, baseY);
  ctx.closePath();
  ctx.fill();
}

function drawHarborSkyline(ctx, offset) {
  const baseY = VIEW.horizon + 4;
  const spacing = 96;
  const start = -(((offset % spacing) + spacing) % spacing);
  let i = Math.floor(offset / spacing);
  for (let x = start - spacing; x < VIEW.width + spacing; x += spacing, i++) {
    const h = 30 + ((i * 37) % 38);
    const w = 56 + ((i * 23) % 26);
    ctx.fillStyle = '#33315e';
    ctx.fillRect(x, baseY - h, w, h);
    ctx.beginPath();
    ctx.moveTo(x - 4, baseY - h);
    ctx.lineTo(x + w / 2, baseY - h - 20);
    ctx.lineTo(x + w + 4, baseY - h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,205,110,0.95)';
    for (let wy = baseY - h + 12; wy < baseY - 10; wy += 17) {
      for (let wx = x + 9; wx < x + w - 8; wx += 19) {
        if (((wx * 7 + wy * 13) % 5) !== 0) ctx.fillRect(wx, wy, 7, 9);
      }
    }
  }
  // Masts and sails on the water line.
  ctx.strokeStyle = 'rgba(38,42,78,0.9)';
  ctx.lineWidth = 3;
  for (let x = start - 60; x < VIEW.width + 120; x += 256) {
    ctx.beginPath();
    ctx.moveTo(x, baseY + 2); ctx.lineTo(x, baseY - 74);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,243,214,0.9)';
    ctx.beginPath();
    ctx.moveTo(x + 3, baseY - 70); ctx.lineTo(x + 3, baseY - 8); ctx.lineTo(x + 42, baseY - 8);
    ctx.closePath(); ctx.fill();
  }
}

function projectRoad(ctx, race, player) {
  const track = race.track;
  const cameraZ = wrapDistance(track, player.dist - PLAYER_Z);
  const baseSegment = segmentAt(track, cameraZ);
  const basePercent = (wrapDistance(track, cameraZ) % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerSegment = segmentAt(track, player.dist);
  const playerPercent = (wrapDistance(track, player.dist) % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerY = playerSegment.p1.world.y +
    (playerSegment.p2.world.y - playerSegment.p1.world.y) * playerPercent;

  const visible = [];
  let maxY = VIEW.height;
  let x = 0;
  let dx = -(baseSegment.curve * basePercent);

  for (let n = 0; n < DRAW_SEGMENTS; n++) {
    const segment = track.segments[(baseSegment.index + n) % track.segments.length];
    segment.looped = segment.index < baseSegment.index;
    segment.fog = Math.pow(n / DRAW_SEGMENTS, 2.1);
    segment.clip = maxY;
    const loopOffset = segment.looped ? track.trackLength : 0;
    project(segment.p1, player.x * ROAD_HALF_WIDTH - x, CAMERA_HEIGHT + playerY, cameraZ - loopOffset);
    project(segment.p2, player.x * ROAD_HALF_WIDTH - x - dx, CAMERA_HEIGHT + playerY, cameraZ - loopOffset);
    x += dx;
    dx += segment.curve;
    segment.visible = !(
      segment.p1.camera.z <= CAMERA_DEPTH ||
      segment.p2.screen.y >= segment.p1.screen.y ||
      segment.p2.screen.y >= maxY
    );
    if (segment.visible) {
      visible.push(segment);
      maxY = segment.p1.screen.y;
    }
  }
  return visible;
}

function drawRoadSegments(ctx, visible) {
  for (let i = visible.length - 1; i >= 0; i--) {
    const seg = visible[i];
    const p1 = seg.p1.screen;
    const p2 = seg.p2.screen;
    const band = seg.band;

    // Ground: sea-sand verge alternating, with a teal water shoulder.
    ctx.fillStyle = band ? PALETTE.sand : PALETTE.sandDark;
    ctx.fillRect(0, p2.y, VIEW.width, p1.y - p2.y);
    ctx.fillStyle = band ? PALETTE.seaLight : PALETTE.sea;
    const waterW1 = Math.max(0, p1.x - p1.w * 2.35);
    const waterW2 = Math.max(0, p2.x - p2.w * 2.35);
    polygon(ctx, 0, p1.y, waterW1, p1.y, waterW2, p2.y, 0, p2.y, ctx.fillStyle);
    const waterR1 = Math.min(VIEW.width, p1.x + p1.w * 2.55);
    const waterR2 = Math.min(VIEW.width, p2.x + p2.w * 2.55);
    polygon(ctx, waterR1, p1.y, VIEW.width, p1.y, VIEW.width, p2.y, waterR2, p2.y, band ? PALETTE.sea : PALETTE.seaLight);

    // Pier shortcut planks over the right-hand water.
    if (seg.shortcut) {
      polygon(ctx,
        p1.x + p1.w * 1.04, p1.y, p1.x + p1.w * 2.0, p1.y,
        p2.x + p2.w * 2.0, p2.y, p2.x + p2.w * 1.04, p2.y,
        band ? '#9a6a3d' : '#85592f');
      ctx.strokeStyle = 'rgba(255,243,214,0.75)';
      ctx.lineWidth = Math.max(1, p1.w * 0.018);
      ctx.beginPath();
      ctx.moveTo(p1.x + p1.w * 1.04, p1.y);
      ctx.lineTo(p2.x + p2.w * 1.04, p2.y);
      ctx.moveTo(p1.x + p1.w * 2.0, p1.y);
      ctx.lineTo(p2.x + p2.w * 2.0, p2.y);
      ctx.stroke();
    }

    // Rumble strips and asphalt.
    const r1 = p1.w * 1.14;
    const r2 = p2.w * 1.14;
    polygon(ctx, p1.x - r1, p1.y, p1.x + r1, p1.y, p2.x + r2, p2.y, p2.x - r2, p2.y,
      band ? PALETTE.coral : PALETTE.cream);
    polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y,
      band ? PALETTE.asphalt : PALETTE.asphaltDark);

    if (seg.finishLine) drawFinishChecker(ctx, p1, p2);
    else if (band) {
      // Lane dashes.
      for (const laneX of [-0.34, 0.34]) {
        const lw1 = Math.max(1, p1.w * 0.022);
        const lw2 = Math.max(1, p2.w * 0.022);
        polygon(ctx,
          p1.x + p1.w * laneX - lw1, p1.y, p1.x + p1.w * laneX + lw1, p1.y,
          p2.x + p2.w * laneX + lw2, p2.y, p2.x + p2.w * laneX - lw2, p2.y,
          PALETTE.lane);
      }
    }

    if (seg.boostPad) drawBoostPad(ctx, p1, p2, band);

    if (seg.fog > 0.03) {
      ctx.fillStyle = `rgba(255,166,102,${(seg.fog * 0.42).toFixed(3)})`;
      ctx.fillRect(0, p2.y, VIEW.width, p1.y - p2.y);
    }
  }
}

function drawFinishChecker(ctx, p1, p2) {
  const cols = 10;
  for (let c = 0; c < cols; c++) {
    const t0 = -1 + (c / cols) * 2;
    const t1 = -1 + ((c + 1) / cols) * 2;
    polygon(ctx,
      p1.x + p1.w * t0, p1.y, p1.x + p1.w * t1, p1.y,
      p2.x + p2.w * t1, p2.y, p2.x + p2.w * t0, p2.y,
      c % 2 ? '#17203c' : '#fff3d6');
  }
}

function drawBoostPad(ctx, p1, p2, band) {
  const color = band ? '#19e3c2' : '#0fbfa9';
  polygon(ctx,
    p1.x - p1.w * 0.72, p1.y, p1.x + p1.w * 0.72, p1.y,
    p2.x + p2.w * 0.72, p2.y, p2.x - p2.w * 0.72, p2.y, color);
  ctx.fillStyle = 'rgba(255,243,214,0.95)';
  const midY = (p1.y + p2.y) / 2;
  const midX = (p1.x + p2.x) / 2;
  const w = p1.w * 0.34;
  const h = Math.max(2, (p1.y - p2.y) * 0.55);
  ctx.beginPath();
  ctx.moveTo(midX - w, midY + h / 2);
  ctx.lineTo(midX, midY - h / 2);
  ctx.lineTo(midX + w, midY + h / 2);
  ctx.lineTo(midX + w * 0.55, midY + h / 2);
  ctx.lineTo(midX, midY - h * 0.08);
  ctx.lineTo(midX - w * 0.55, midY + h / 2);
  ctx.closePath();
  ctx.fill();
}

function stampSprite(ctx, sprite, destX, destY, destW, destH, clipY) {
  const clipH = clipY ? Math.max(0, Math.min(destH, clipY - destY)) : destH;
  if (clipH <= 0 || destW <= 1) return;
  const srcH = sprite.height * (clipH / destH);
  ctx.drawImage(sprite, 0, 0, sprite.width, srcH, destX, destY, destW, clipH);
}

function drawSegmentContents(ctx, race, visible, kartSprites, time) {
  const player = playerOf(race);
  const byIndex = new Map(visible.map((s) => [s.index, s]));
  const itemBox = paintItemBoxSprite(time);

  // Attach moving things to their visible segment.
  const attachments = new Map();
  const attach = (dist, thing) => {
    const seg = segmentAt(race.track, dist);
    if (!byIndex.has(seg.index)) return;
    if (!attachments.has(seg.index)) attachments.set(seg.index, []);
    attachments.get(seg.index).push(thing);
  };
  for (let i = 1; i < race.racers.length; i++) {
    const rival = race.racers[i];
    const dz = rival.dist - player.dist;
    if (dz > -SEGMENT_LENGTH * 2 && dz < DRAW_SEGMENTS * SEGMENT_LENGTH) {
      attach(rival.dist, { kind: 'kart', rival });
    }
  }
  for (const mine of race.mines) attach(mine.dist, { kind: 'mine', mine });
  for (const shell of race.shells) attach(shell.dist, { kind: 'shell', shell });

  for (let i = visible.length - 1; i >= 0; i--) {
    const seg = visible[i];
    const p1 = seg.p1.screen;

    for (const item of seg.scenery) {
      const sprite = scenerySprite(item.kind, item.label);
      const destW = p1.w * (SCENERY_SIZE[item.kind] || 0.8) * 0.92;
      const destH = destW;
      const destX = p1.x + p1.w * item.offset - destW / 2;
      stampSprite(ctx, sprite, destX, p1.y - destH, destW, destH, seg.clip);
    }

    if (seg.index === 0) drawStartArch(ctx, p1, seg.clip);

    for (const box of seg.itemBoxes) {
      if (box.takenUntil > race.time) continue;
      const destW = Math.max(8, p1.w * 0.42);
      const bob = Math.sin(time * 3.2 + box.spin) * destW * 0.07;
      stampSprite(ctx, itemBox,
        p1.x + p1.w * box.x - destW / 2,
        p1.y - destW * 1.28 + bob, destW, destW, seg.clip);
    }

    const things = attachments.get(seg.index) || [];
    for (const thing of things) {
      if (thing.kind === 'kart') drawRivalKart(ctx, race, thing.rival, kartSprites[thing.rival.index], p1, seg.clip, time);
      else if (thing.kind === 'mine') drawMine(ctx, thing.mine, p1, seg.clip, time);
      else if (thing.kind === 'shell') drawShell(ctx, thing.shell, p1, seg.clip, time);
    }
  }
}

function drawStartArch(ctx, p1, clipY) {
  const w = p1.w;
  if (w < 26) return;
  const postH = w * 1.5;
  const leftX = p1.x - w * 1.22;
  const rightX = p1.x + w * 1.22;
  const topY = p1.y - postH;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIEW.width, clipY);
  ctx.clip();
  ctx.fillStyle = '#26304f';
  ctx.fillRect(leftX - w * 0.05, topY, w * 0.1, postH);
  ctx.fillRect(rightX - w * 0.05, topY, w * 0.1, postH);
  // Banner
  const bannerH = Math.max(18, w * 0.34);
  ctx.fillStyle = '#17203c';
  ctx.beginPath();
  ctx.roundRect(leftX - w * 0.12, topY - bannerH * 0.4, (rightX - leftX) + w * 0.24, bannerH, Math.min(16, bannerH * 0.3));
  ctx.fill();
  ctx.strokeStyle = '#ffc53d';
  ctx.lineWidth = Math.max(2, w * 0.022);
  ctx.stroke();
  if (w > 90) {
    ctx.fillStyle = '#fff3d6';
    ctx.font = `900 ${Math.round(bannerH * 0.52)}px "Trebuchet MS", Verdana, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🏮 LANTERN HARBOR 🏮', p1.x, topY + bannerH * 0.12);
  }
  // Checker strip under the banner
  const stripY = topY + bannerH * 0.62;
  const cols = 16;
  const stripW = rightX - leftX;
  for (let c = 0; c < cols; c++) {
    ctx.fillStyle = c % 2 ? '#17203c' : '#fff3d6';
    ctx.fillRect(leftX + (stripW / cols) * c, stripY, stripW / cols, Math.max(5, w * 0.07));
  }
  ctx.restore();
}

function drawRivalKart(ctx, race, rival, sprite, p1, clipY, time) {
  const destW = Math.max(10, p1.w * 0.50);
  const destH = destW * (sprite.height / sprite.width);
  const destX = p1.x + p1.w * rival.x - destW / 2;
  const bounce = Math.abs(Math.sin(time * 16 + rival.wobble)) * destH * 0.03 * (rival.speed / MAX_SPEED);
  const destY = p1.y - destH - bounce;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIEW.width, clipY);
  ctx.clip();
  if (rival.starTime > 0) {
    const glow = ctx.createRadialGradient(destX + destW / 2, destY + destH / 2, 4, destX + destW / 2, destY + destH / 2, destW * 0.85);
    glow.addColorStop(0, 'rgba(255,224,102,0.75)');
    glow.addColorStop(1, 'rgba(255,224,102,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(destX + destW / 2, destY + destH / 2, destW * 0.85, 0, Math.PI * 2); ctx.fill();
  }
  if (rival.boostTime > 0) drawFlames(ctx, destX + destW / 2, destY + destH * 0.94, destW * 0.5, time);
  ctx.translate(destX + destW / 2, destY + destH / 2);
  ctx.rotate(rival.spinTime > 0 ? Math.sin(time * 18) * 0.9 : rival.slip * 0.32);
  ctx.drawImage(sprite, -destW / 2, -destH / 2, destW, destH);
  ctx.restore();

  if (rival.shield) {
    ctx.strokeStyle = 'rgba(89,215,255,0.9)';
    ctx.lineWidth = Math.max(2, destW * 0.03);
    ctx.fillStyle = 'rgba(89,215,255,0.16)';
    ctx.beginPath();
    ctx.arc(destX + destW / 2, destY + destH * 0.52, destW * 0.52, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }

  if (destW > 64) {
    const label = `${rival.position || ''} ${rival.def.name}`;
    ctx.font = `900 ${Math.max(13, Math.min(22, destW * 0.13))}px "Trebuchet MS", Verdana, sans-serif`;
    const tw = ctx.measureText(label).width + 18;
    const lx = destX + destW / 2 - tw / 2;
    const ly = destY - 30;
    ctx.fillStyle = 'rgba(23,32,60,0.82)';
    ctx.beginPath(); ctx.roundRect(lx, ly, tw, 24, 12); ctx.fill();
    ctx.fillStyle = rival.def.body;
    ctx.beginPath(); ctx.arc(lx + 13, ly + 12, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, lx + 24, ly + 13);
  }
}

function drawMine(ctx, mine, p1, clipY, time) {
  const r = Math.min(27, Math.max(4, p1.w * 0.13));
  const x = p1.x + p1.w * mine.x;
  const y = p1.y - r * 0.7;
  if (y > clipY) return;
  ctx.fillStyle = '#2a2140';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = Math.sin(time * 9) > 0 ? '#ff5d8f' : '#8b5cf6';
  ctx.beginPath(); ctx.arc(x, y - r * 0.25, r * 0.34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c4b5fd';
  ctx.lineWidth = Math.max(1, r * 0.14);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8);
    ctx.lineTo(x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3);
    ctx.stroke();
  }
}

function drawShell(ctx, shell, p1, clipY, time) {
  const r = Math.min(34, Math.max(5, p1.w * 0.16));
  const x = p1.x + p1.w * shell.x;
  const y = p1.y - r * 1.6 + Math.sin(time * 14) * r * 0.2;
  if (y > clipY) return;
  const glow = ctx.createRadialGradient(x, y, 2, x, y, r * 2.4);
  glow.addColorStop(0, 'rgba(255,213,79,0.95)');
  glow.addColorStop(1, 'rgba(255,150,40,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, r * 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffb703';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.font = `900 ${Math.round(r * 1.3)}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('⚡', x, y + 1);
}

function drawFlames(ctx, cx, baseY, width, time) {
  for (const side of [-0.24, 0.24]) {
    const flicker = 0.75 + Math.sin(time * 42 + side * 20) * 0.3;
    const len = width * 0.85 * flicker;
    const x = cx + width * side;
    const grad = ctx.createLinearGradient(0, baseY, 0, baseY + len);
    grad.addColorStop(0, 'rgba(255,240,170,0.95)');
    grad.addColorStop(0.4, 'rgba(255,150,50,0.9)');
    grad.addColorStop(1, 'rgba(255,80,40,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x - width * 0.13, baseY);
    ctx.lineTo(x, baseY + len);
    ctx.lineTo(x + width * 0.13, baseY);
    ctx.closePath();
    ctx.fill();
  }
}

function drawPlayerKart(ctx, race, sprite, time) {
  const player = playerOf(race);
  const speedPercent = player.speed / MAX_SPEED;
  const destW = 330;
  const destH = destW * (sprite.height / sprite.width);
  const bounce = Math.sin(time * (10 + speedPercent * 14)) * (1.5 + speedPercent * 3.5);
  const offroadShake = Math.abs(player.x) > 1.02 && speedPercent > 0.2 ? Math.sin(time * 47) * 4 : 0;
  const cx = VIEW.width / 2 + player.slip * 46;
  const baseY = VIEW.height - 26 + bounce + offroadShake;

  if (player.starTime > 0) {
    const glow = ctx.createRadialGradient(cx, baseY - destH / 2, 10, cx, baseY - destH / 2, 300);
    glow.addColorStop(0, 'rgba(255,224,102,0.65)');
    glow.addColorStop(1, 'rgba(255,224,102,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(cx, baseY - destH / 2, 300, 0, Math.PI * 2); ctx.fill();
  }
  if (player.boostTime > 0 || player.starTime > 0) {
    drawFlames(ctx, cx, baseY - destH * 0.1, destW * 0.72, time);
  }

  ctx.save();
  ctx.translate(cx, baseY - destH / 2);
  ctx.rotate(player.spinTime > 0 ? Math.sin(time * 16) * 0.85 : player.slip * 0.30);
  ctx.drawImage(sprite, -destW / 2, -destH / 2, destW, destH);
  ctx.restore();

  if (player.shield) {
    ctx.strokeStyle = 'rgba(89,215,255,0.95)';
    ctx.lineWidth = 5;
    ctx.fillStyle = 'rgba(89,215,255,0.14)';
    ctx.beginPath();
    ctx.arc(cx, baseY - destH * 0.48, destW * 0.60, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, baseY - destH * 0.48, destW * 0.60, Math.PI * 1.15, Math.PI * 1.55);
    ctx.stroke();
  }
}

function drawScreenParticles(ctx, race) {
  const cx = VIEW.width / 2;
  const baseY = VIEW.height - 60;
  for (const p of race.particles) {
    const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    const x = cx + p.x * 190;
    const y = baseY - p.y * 130;
    if (p.kind === 'confetti') {
      ctx.save();
      ctx.translate(x, y - 160);
      ctx.rotate(p.hue * 9 + race.time * 6);
      ctx.fillStyle = ['#ff6b57', '#ffc53d', '#12b5a5', '#ff5d8f', '#5b8cff'][Math.floor(p.hue * 5) % 5];
      ctx.globalAlpha = alpha;
      ctx.fillRect(-7, -4, 14, 8);
      ctx.restore();
      continue;
    }
    const colors = {
      flame: '255,150,50', sand: '232,190,130', sparkle: '255,224,102',
      driftBlue: '89,215,255', driftGold: '255,197,61',
    };
    ctx.fillStyle = `rgba(${colors[p.kind] || '255,255,255'},${(alpha * 0.85).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, p.size * (1.6 - alpha * 0.6), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawSpeedLines(ctx, time) {
  ctx.strokeStyle = 'rgba(255,243,214,0.4)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + Math.sin(time * 3 + i) * 0.1;
    const r0 = 330 + ((time * 900 + i * 137) % 180);
    const x0 = VIEW.width / 2 + Math.cos(a) * r0;
    const y0 = VIEW.height / 2 + Math.sin(a) * r0 * 0.62;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + Math.cos(a) * 64, y0 + Math.sin(a) * 40);
    ctx.stroke();
  }
}

function drawVignette(ctx) {
  const grad = ctx.createRadialGradient(
    VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.42,
    VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.95,
  );
  grad.addColorStop(0, 'rgba(10,14,34,0)');
  grad.addColorStop(1, 'rgba(10,14,34,0.34)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}
