// Procedural kart sprites: each racer is painted once to an offscreen canvas
// (rear three-quarter view, distinct body/helmet colours, racing number),
// then stamped into the road scene at perspective scale.

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function paintKartSprite(racer, number) {
  const c = document.createElement('canvas');
  c.width = 280;
  c.height = 210;
  const ctx = c.getContext('2d');
  const cx = 140;

  // Ground shadow
  ctx.fillStyle = 'rgba(10,14,34,0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, 192, 118, 17, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rear wheels (big, chunky) and front wheels peeking out
  const wheel = (x, y, w, h) => {
    ctx.fillStyle = '#141a2e';
    roundedRect(ctx, x, y, w, h, 14);
    ctx.fill();
    ctx.fillStyle = '#2c3554';
    roundedRect(ctx, x + 6, y + 8, w - 12, h - 16, 9);
    ctx.fill();
    ctx.fillStyle = '#e8ecf7';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2, Math.min(w, h) * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = racer.body;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2, Math.min(w, h) * 0.12, 0, Math.PI * 2);
    ctx.fill();
  };
  wheel(14, 118, 52, 72);
  wheel(214, 118, 52, 72);
  wheel(38, 92, 34, 46);
  wheel(208, 92, 34, 46);

  // Chassis / rear bodywork
  ctx.fillStyle = racer.body;
  roundedRect(ctx, 52, 104, 176, 72, 26);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  roundedRect(ctx, 62, 110, 156, 20, 10);
  ctx.fill();
  ctx.fillStyle = racer.trim;
  roundedRect(ctx, 52, 150, 176, 26, 12);
  ctx.fill();

  // Side pods
  ctx.fillStyle = racer.body;
  roundedRect(ctx, 30, 122, 44, 40, 14);
  ctx.fill();
  roundedRect(ctx, 206, 122, 44, 40, 14);
  ctx.fill();

  // Seat and driver torso
  ctx.fillStyle = '#232c49';
  roundedRect(ctx, 96, 62, 88, 62, 18);
  ctx.fill();
  ctx.fillStyle = racer.trim;
  roundedRect(ctx, 104, 78, 72, 48, 16);
  ctx.fill();
  // Arms to the wheel
  ctx.strokeStyle = racer.trim;
  ctx.lineWidth = 17;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(112, 92); ctx.lineTo(84, 112);
  ctx.moveTo(168, 92); ctx.lineTo(196, 112);
  ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(82, 114, 10, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(198, 114, 10, 0, Math.PI * 2); ctx.fill();

  // Helmet with stripe and visor shadow
  ctx.fillStyle = racer.helmet;
  ctx.beginPath();
  ctx.arc(cx, 52, 37, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = racer.body;
  ctx.fillRect(cx - 9, 15, 18, 74);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.ellipse(cx - 15, 38, 13, 8, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(16,22,44,0.25)';
  ctx.beginPath();
  ctx.arc(cx, 66, 37, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.fill();

  // Spoiler on struts, with the racing number (kept clear of the helmet)
  ctx.fillStyle = '#232c49';
  ctx.fillRect(66, 84, 9, 30);
  ctx.fillRect(205, 84, 9, 30);
  ctx.fillStyle = racer.trim;
  roundedRect(ctx, 38, 62, 84, 24, 10);
  ctx.fill();
  roundedRect(ctx, 158, 62, 84, 24, 10);
  ctx.fill();
  ctx.fillStyle = racer.body;
  roundedRect(ctx, 38, 62, 84, 8, 5);
  ctx.fill();
  roundedRect(ctx, 158, 62, 84, 8, 5);
  ctx.fill();

  // Exhausts
  for (const x of [104, 158]) {
    ctx.fillStyle = '#9aa6c4';
    roundedRect(ctx, x, 168, 20, 16, 6);
    ctx.fill();
    ctx.fillStyle = '#141a2e';
    ctx.beginPath();
    ctx.ellipse(x + 10, 176, 6, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rear number plate
  ctx.fillStyle = '#fff3d6';
  roundedRect(ctx, 118, 128, 44, 34, 7);
  ctx.fill();
  ctx.fillStyle = '#17203c';
  ctx.font = '900 25px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(number), cx, 146);

  return c;
}

export function paintItemBoxSprite(time) {
  const c = document.createElement('canvas');
  c.width = 120;
  c.height = 120;
  const ctx = c.getContext('2d');
  const bob = Math.sin(time * 3) * 5;
  ctx.translate(60, 60 + bob);
  ctx.rotate(Math.sin(time * 1.7) * 0.16);
  const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, 56);
  glow.addColorStop(0, 'rgba(255,213,79,0.85)');
  glow.addColorStop(1, 'rgba(255,213,79,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, 56, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffb703';
  roundedRect(ctx, -30, -30, 60, 60, 13);
  ctx.fill();
  ctx.fillStyle = '#ffd60a';
  roundedRect(ctx, -30, -30, 60, 26, 13);
  ctx.fill();
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 5;
  roundedRect(ctx, -30, -30, 60, 60, 13);
  ctx.stroke();
  ctx.fillStyle = '#17203c';
  ctx.font = '900 42px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, 3);
  return c;
}
