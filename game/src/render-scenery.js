// Harbor scenery sprites, painted once and stamped beside the road:
// paper lanterns, palms, market stalls, boats, a lighthouse and a ferris wheel.

const cache = new Map();

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function paintLanternPost(ctx) {
  ctx.fillStyle = '#26304f';
  ctx.fillRect(146, 90, 8, 210);
  ctx.fillRect(112, 84, 76, 8);
  for (const x of [122, 150, 178]) {
    const glow = ctx.createRadialGradient(x, 122, 4, x, 122, 46);
    glow.addColorStop(0, 'rgba(255,190,80,0.9)');
    glow.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, 122, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb703';
    ctx.beginPath(); ctx.ellipse(x, 122, 17, 21, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d94f3d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, 122, 10, 21, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#d94f3d';
    ctx.fillRect(x - 7, 98, 14, 6);
    ctx.fillRect(x - 2, 143, 4, 14);
  }
}

function paintPalm(ctx) {
  ctx.strokeStyle = '#7a4a2b';
  ctx.lineWidth = 17;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(150, 300);
  ctx.quadraticCurveTo(138, 190, 168, 108);
  ctx.stroke();
  ctx.strokeStyle = '#1e9e6a';
  ctx.lineWidth = 13;
  for (let i = 0; i < 7; i++) {
    const a = -0.25 - i * 0.42;
    ctx.beginPath();
    ctx.moveTo(168, 108);
    ctx.quadraticCurveTo(168 + Math.cos(a) * 78, 108 + Math.sin(a) * 62 - 26,
      168 + Math.cos(a) * 128, 108 + Math.sin(a) * 96 + 34);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath(); ctx.arc(158, 118, 11, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(180, 120, 10, 0, Math.PI * 2); ctx.fill();
}

function paintCrates(ctx) {
  const crate = (x, y, s, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, s, s);
    ctx.strokeStyle = 'rgba(23,32,60,0.55)';
    ctx.lineWidth = 5;
    ctx.strokeRect(x + 3, y + 3, s - 6, s - 6);
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x + s, y + s);
    ctx.moveTo(x + s, y); ctx.lineTo(x, y + s);
    ctx.stroke();
  };
  crate(52, 208, 92, '#c98a4b');
  crate(150, 222, 78, '#a9713a');
  crate(96, 126, 82, '#e0a75e');
  ctx.fillStyle = '#12b5a5';
  ctx.beginPath(); ctx.arc(210, 196, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath(); ctx.arc(210, 196, 17, 0, Math.PI * 2); ctx.fill();
}

function paintBoat(ctx) {
  ctx.fillStyle = '#8a4b2f';
  ctx.beginPath();
  ctx.moveTo(28, 238); ctx.lineTo(272, 238); ctx.lineTo(232, 286); ctx.lineTo(70, 286);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff6b57';
  ctx.fillRect(28, 224, 244, 16);
  ctx.fillStyle = '#26304f';
  ctx.fillRect(146, 74, 8, 154);
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath();
  ctx.moveTo(158, 82); ctx.lineTo(158, 214); ctx.lineTo(240, 214);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath();
  ctx.moveTo(142, 96); ctx.lineTo(142, 214); ctx.lineTo(76, 214);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff5d8f';
  ctx.beginPath();
  ctx.moveTo(154, 74); ctx.lineTo(196, 86); ctx.lineTo(154, 100);
  ctx.closePath(); ctx.fill();
}

function paintSign(ctx, label) {
  ctx.fillStyle = '#26304f';
  ctx.fillRect(142, 150, 14, 150);
  ctx.fillStyle = '#17203c';
  ctx.beginPath();
  ctx.roundRect(28, 66, 244, 92, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffc53d';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(28, 66, 244, 92, 16);
  ctx.stroke();
  ctx.fillStyle = '#fff3d6';
  ctx.font = '900 44px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label || 'GO!', 150, 114);
}

function paintStall(ctx) {
  ctx.fillStyle = '#7a4a2b';
  ctx.fillRect(58, 188, 184, 96);
  ctx.fillStyle = '#a9713a';
  ctx.fillRect(48, 176, 204, 18);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#fff3d6' : '#ff6b57';
    ctx.beginPath();
    ctx.moveTo(38 + i * 38, 176);
    ctx.lineTo(58 + i * 38, 104);
    ctx.lineTo(96 + i * 38, 104);
    ctx.lineTo(76 + i * 38, 176);
    ctx.closePath(); ctx.fill();
  }
  const fruit = ['#ff8a3d', '#ffd60a', '#58c96b', '#ff5d8f'];
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = fruit[i % 4];
    ctx.beginPath();
    ctx.arc(76 + (i % 6) * 30, 164 - Math.floor(i / 6) * 16, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const x of [92, 150, 208]) {
    const glow = ctx.createRadialGradient(x, 210, 3, x, 210, 34);
    glow.addColorStop(0, 'rgba(255,190,80,0.85)');
    glow.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, 210, 34, 0, Math.PI * 2); ctx.fill();
  }
}

function paintLighthouse(ctx) {
  ctx.fillStyle = '#5b6b8c';
  ctx.beginPath();
  ctx.ellipse(150, 292, 118, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#ff6b57' : '#fff3d6';
    const y = 258 - i * 38;
    const w = 76 - i * 7;
    ctx.beginPath();
    ctx.moveTo(150 - w / 2, y);
    ctx.lineTo(150 + w / 2, y);
    ctx.lineTo(150 + (w - 7) / 2, y - 38);
    ctx.lineTo(150 - (w - 7) / 2, y - 38);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#26304f';
  ctx.fillRect(118, 34, 64, 40);
  const glow = ctx.createRadialGradient(150, 54, 4, 150, 54, 74);
  glow.addColorStop(0, 'rgba(255,230,140,0.95)');
  glow.addColorStop(1, 'rgba(255,210,90,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(150, 54, 74, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe066';
  ctx.fillRect(132, 42, 36, 24);
  ctx.fillStyle = '#d94f3d';
  ctx.beginPath();
  ctx.moveTo(108, 36); ctx.lineTo(150, 6); ctx.lineTo(192, 36);
  ctx.closePath(); ctx.fill();
}

function paintFerris(ctx) {
  ctx.strokeStyle = '#26304f';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(150, 150); ctx.lineTo(84, 300);
  ctx.moveTo(150, 150); ctx.lineTo(216, 300);
  ctx.stroke();
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(150, 148, 128, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(150, 148, 92, 0, Math.PI * 2); ctx.stroke();
  const colors = ['#ff6b57', '#ffc53d', '#12b5a5', '#ff5d8f', '#5b8cff', '#58c96b'];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const x = 150 + Math.cos(a) * 128;
    const y = 148 + Math.sin(a) * 128;
    ctx.strokeStyle = 'rgba(255,243,214,0.7)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(150, 148); ctx.lineTo(x, y); ctx.stroke();
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath(); ctx.roundRect(x - 17, y - 4, 34, 28, 8); ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.fillRect(x - 11, y + 3, 22, 10);
  }
  ctx.fillStyle = '#ffc53d';
  ctx.beginPath(); ctx.arc(150, 148, 17, 0, Math.PI * 2); ctx.fill();
}

function paintPierPost(ctx) {
  ctx.fillStyle = '#6e4525';
  ctx.fillRect(136, 120, 28, 180);
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(128, 104, 44, 22);
  const glow = ctx.createRadialGradient(150, 82, 4, 150, 82, 52);
  glow.addColorStop(0, 'rgba(255,190,80,0.9)');
  glow.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(150, 82, 52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffb703';
  ctx.beginPath(); ctx.ellipse(150, 82, 19, 23, 0, 0, Math.PI * 2); ctx.fill();
}

const PAINTERS = {
  lantern: paintLanternPost,
  palm: paintPalm,
  crates: paintCrates,
  boat: paintBoat,
  stall: paintStall,
  lighthouse: paintLighthouse,
  ferris: paintFerris,
  pierPost: paintPierPost,
};

export const SCENERY_SIZE = {
  lantern: 0.62, palm: 1.15, crates: 0.72, boat: 1.5, sign: 0.85,
  stall: 1.0, lighthouse: 2.6, ferris: 3.1, pierPost: 0.55,
};

export function scenerySprite(kind, label) {
  const key = kind === 'sign' ? `sign:${label}` : kind;
  if (cache.has(key)) return cache.get(key);
  const [canvas, ctx] = makeCanvas(300, 300);
  if (kind === 'sign') paintSign(ctx, label);
  else (PAINTERS[kind] || paintLanternPost)(ctx);
  cache.set(key, canvas);
  return canvas;
}
