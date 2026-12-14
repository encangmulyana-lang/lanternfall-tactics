// Canvas renderer: textured terrain, chibi units, range overlays, effects.

const px = (x) => x * TILE;
const py = (y) => y * TILE + 14; // 14px sky strip above the grid

function hash(x, y) { let n = x * 374761393 + y * 668265263; n = (n ^ (n >> 13)) * 1274126177; return ((n ^ (n >> 16)) >>> 0) / 4294967295; }

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function drawTerrain(ctx, map, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, 560);
  grad.addColorStop(0, '#3a2b5c'); grad.addColorStop(0.06, '#274a2e'); grad.addColorStop(1, '#16281c');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 760, 560);
  // drifting lantern motes in the sky strip
  ctx.fillStyle = 'rgba(255,210,120,.9)';
  for (let i = 0; i < 26; i++) {
    const x = (hash(i, 7) * 760 + t * 0.008 * (1 + hash(i, 3))) % 760;
    ctx.beginPath(); ctx.arc(x, 3 + hash(i, 9) * 9, 1.6, 0, 7); ctx.fill();
  }
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const c = tileChar(map, x, y), X = px(x), Y = py(y), h = hash(x, y);
    const base = c === '~' ? ['#1d5f8a', '#174a6e'] : c === 'F' ? ['#1e4d2a', '#173d21']
      : c === 'H' ? ['#6e5a35', '#584728'] : c === 'R' ? ['#5c5a66', '#494753']
      : c === 'B' ? ['#8a6f4d', '#755c3e'] : (x + y) % 2 ? ['#2f6b3a', '#2a6134'] : ['#357544', '#306b3d'];
    const g = ctx.createLinearGradient(X, Y, X, Y + TILE);
    g.addColorStop(0, base[0]); g.addColorStop(1, base[1]);
    ctx.fillStyle = g; ctx.fillRect(X + 1, Y + 1, TILE - 2, TILE - 2);
    // texture flecks
    ctx.fillStyle = 'rgba(255,255,255,.10)';
    for (let i = 0; i < 5; i++) ctx.fillRect(X + 6 + hash(x * 9 + i, y) * 62, Y + 6 + hash(x, y * 9 + i) * 62, 3, 2);
    if (c === '~') {
      ctx.strokeStyle = 'rgba(190,235,255,.75)'; ctx.lineWidth = 2.5;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        const yy = Y + 18 + i * 20 + Math.sin(t / 500 + x + i) * 2;
        ctx.moveTo(X + 8, yy); ctx.quadraticCurveTo(X + 26, yy - 6, X + 42, yy); ctx.quadraticCurveTo(X + 56, yy + 6, X + 68, yy); ctx.stroke();
      }
    } else if (c === 'F') {
      for (const [ox, oy, s] of [[24, 40, 1], [50, 30, 0.8], [38, 56, 0.7]]) {
        ctx.fillStyle = '#4a2f18'; ctx.fillRect(X + ox - 3, Y + oy, 6, 14);
        ctx.fillStyle = '#123d20';
        ctx.beginPath(); ctx.moveTo(X + ox, Y + oy - 34 * s); ctx.lineTo(X + ox - 17 * s, Y + oy + 4); ctx.lineTo(X + ox + 17 * s, Y + oy + 4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#1f6b38';
        ctx.beginPath(); ctx.moveTo(X + ox, Y + oy - 30 * s); ctx.lineTo(X + ox - 12 * s, Y + oy - 2); ctx.lineTo(X + ox + 12 * s, Y + oy - 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(X + ox + 9 * s, Y + oy - 8, 3, 0, 7); ctx.fill();
      }
    } else if (c === 'H') {
      ctx.fillStyle = '#8a744a';
      ctx.beginPath(); ctx.moveTo(X + 8, Y + 64); ctx.lineTo(X + 38, Y + 14); ctx.lineTo(X + 68, Y + 64); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e8e2d2';
      ctx.beginPath(); ctx.moveTo(X + 29, Y + 29); ctx.lineTo(X + 38, Y + 14); ctx.lineTo(X + 47, Y + 29); ctx.lineTo(X + 38, Y + 24); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd98a'; ctx.fillRect(X + 35, Y + 38, 6, 10);
    } else if (c === 'R') {
      ctx.fillStyle = '#8d8a99';
      ctx.fillRect(X + 12, Y + 26, 10, 38); ctx.fillRect(X + 52, Y + 20, 10, 44); ctx.fillRect(X + 10, Y + 16, 54, 9);
      ctx.fillStyle = '#6d6a7a'; ctx.fillRect(X + 30, Y + 52, 16, 12);
      ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.strokeRect(X + 12.5, Y + 26.5, 10, 38);
    } else if (c === 'B') {
      ctx.fillStyle = '#a5835c';
      for (let i = 0; i < 4; i++) ctx.fillRect(X + 4, Y + 8 + i * 17, TILE - 8, 11);
      ctx.fillStyle = '#5d4630'; ctx.fillRect(X + 2, Y + 4, 6, TILE - 8); ctx.fillRect(X + TILE - 8, Y + 4, 6, TILE - 8);
    } else if (h > 0.72) {
      ctx.fillStyle = h > 0.88 ? '#ffd98a' : '#e8a2c8';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(X + 14 + hash(x + i, y * 3) * 48, Y + 16 + hash(x, y + i) * 44, 2.6, 0, 7); ctx.fill(); }
    }
    ctx.strokeStyle = 'rgba(10,20,12,.45)'; ctx.lineWidth = 1; ctx.strokeRect(X + 0.5, Y + 0.5, TILE - 1, TILE - 1);
  }
}

function drawOverlays(ctx, state, t) {
  const pulse = 0.55 + Math.sin(t / 220) * 0.18;
  for (const node of state.reach.values()) {
    ctx.fillStyle = `rgba(70,150,255,${pulse * 0.55})`;
    roundRect(ctx, px(node.x) + 4, py(node.y) + 4, TILE - 8, TILE - 8, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(170,215,255,.95)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(String(node.cost), px(node.x) + TILE - 13, py(node.y) + 17);
  }
  for (const p of state.hoverPath) {
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath(); ctx.arc(px(p.x) + TILE / 2, py(p.y) + TILE / 2, 6, 0, 7); ctx.fill();
  }
  const ring = (u, color, label) => {
    ctx.strokeStyle = color; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(px(u.x) + TILE / 2, py(u.y) + TILE / 2, 31 + Math.sin(t / 180) * 2.5, 0, 7); ctx.stroke();
    ctx.fillStyle = color; roundRect(ctx, px(u.x) + TILE / 2 - 21, py(u.y) - 3, 42, 16, 8); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(label, px(u.x) + TILE / 2, py(u.y) + 9);
  };
  for (const u of state.attackTargets) ring(u, '#e63950', 'ATTACK');
  for (const u of state.healTargets) ring(u, '#2fbf71', 'HEAL');
  // keyboard / mouse cursor
  ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 3; ctx.setLineDash([7, 5]);
  ctx.strokeRect(px(state.cursor.x) + 3, py(state.cursor.y) + 3, TILE - 6, TILE - 6);
  ctx.setLineDash([]);
}

function drawUnit(ctx, u, state, t) {
  const cx = px(u.x) + TILE / 2, cy = py(u.y) + TILE / 2 + 4;
  const bob = Math.sin(t / 420 + u.id * 1.7) * 2;
  const isActive = state.activeId === u.id && !state.over;
  if (isActive) {
    ctx.fillStyle = 'rgba(255,217,138,.30)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 24, 30, 11, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(cx, cy + 24, 30, 11, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('▼', cx, py(u.y) + 13 + Math.sin(t / 200) * 3);
  }
  ctx.fillStyle = 'rgba(0,0,0,.38)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 25, 21, 7, 0, 0, 7); ctx.fill();
  const big = u.key === 'brute' ? 1.22 : 1;
  ctx.save(); ctx.translate(cx, cy + bob); ctx.scale(big, big);
  // cloak / body
  ctx.fillStyle = u.color;
  ctx.beginPath(); ctx.moveTo(-17, 24); ctx.quadraticCurveTo(-19, -4, -9, -12); ctx.lineTo(9, -12);
  ctx.quadraticCurveTo(19, -4, 17, 24); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = u.accent; ctx.fillRect(-10, 8, 20, 5);
  // head
  ctx.fillStyle = u.side === 'ally' ? '#f2c9a0' : '#c9b8d8';
  ctx.beginPath(); ctx.arc(0, -20, 12.5, 0, 7); ctx.fill(); ctx.stroke();
  // headgear by class
  ctx.fillStyle = u.color;
  if (u.key === 'knight' || u.key === 'brute') {
    ctx.beginPath(); ctx.arc(0, -23, 13, Math.PI, 0); ctx.fill();
    ctx.fillStyle = u.accent; ctx.fillRect(-2, -40, 4, 12);
    if (u.key === 'brute') { ctx.fillStyle = '#ffd98a'; ctx.fillText('♛', 0, -38); }
  } else if (u.key === 'mage') {
    ctx.beginPath(); ctx.moveTo(-14, -26); ctx.lineTo(3, -48); ctx.lineTo(14, -26); ctx.closePath(); ctx.fill();
    ctx.fillRect(-16, -28, 32, 5);
  } else if (u.key === 'cleric') {
    ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, -36, 10, 3.5, 0, 0, 7); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(0, -24, 13, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.fillStyle = u.accent; ctx.beginPath(); ctx.arc(11, -30, 3.5, 0, 7); ctx.fill();
  }
  // eyes
  ctx.fillStyle = '#1a142c';
  ctx.beginPath(); ctx.arc(-4.5, -20, 1.8, 0, 7); ctx.arc(4.5, -20, 1.8, 0, 7); ctx.fill();
  // weapon / glyph badge
  ctx.strokeStyle = '#e8e2d2'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath();
  if (u.key === 'archer') { ctx.arc(17, -2, 14, -1.2, 1.2); ctx.moveTo(22, -15); ctx.lineTo(22, 11); }
  else if (u.key === 'mage' || u.key === 'cleric') { ctx.moveTo(16, 20); ctx.lineTo(21, -22); }
  else { ctx.moveTo(15, 14); ctx.lineTo(27, -16); }
  ctx.stroke();
  ctx.fillStyle = u.accent; ctx.beginPath(); ctx.arc(21, -24, u.key === 'mage' || u.key === 'cleric' ? 5 : 3, 0, 7); ctx.fill();
  ctx.restore();
  // name + hp (readable when shrunk)
  ctx.font = 'bold 12.5px Georgia'; ctx.textAlign = 'center';
  ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(0,0,0,.75)';
  ctx.strokeText(u.name, cx, py(u.y) + TILE - 15);
  ctx.fillStyle = '#fff'; ctx.fillText(u.name, cx, py(u.y) + TILE - 15);
  const w = 52, frac = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = 'rgba(0,0,0,.65)'; roundRect(ctx, cx - w / 2 - 1, py(u.y) + TILE - 12, w + 2, 9, 4); ctx.fill();
  ctx.fillStyle = frac > 0.5 ? '#57d977' : frac > 0.25 ? '#f2c94c' : '#e63950';
  if (frac > 0) { roundRect(ctx, cx - w / 2, py(u.y) + TILE - 11, w * frac, 7, 3); ctx.fill(); }
  ctx.font = 'bold 9.5px Georgia'; ctx.fillStyle = '#fff';
  ctx.fillText(`${u.hp}/${u.maxHp}`, cx, py(u.y) + TILE - 4.5);
  if (u.acted && !isActive) { ctx.fillStyle = 'rgba(20,16,40,.38)'; ctx.fillRect(px(u.x) + 2, py(u.y) + 2, TILE - 4, TILE - 4); }
}

function draw(ctx, state, t) {
  ctx.save();
  if (state.shake > 0) ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  drawTerrain(ctx, state.map, t);
  drawOverlays(ctx, state, t);
  const sorted = [...state.units].filter((u) => u.hp > 0).sort((a, b) => a.y - b.y);
  for (const u of sorted) drawUnit(ctx, u, state, t);
  // projectiles / beams
  for (const fx of state.effects) {
    const a = fx.from, b = fx.to, p = Math.min(1, fx.age / fx.dur);
    const x = a.x + (b.x - a.x) * p, y = a.y + (b.y - a.y) * p - Math.sin(p * Math.PI) * 26;
    ctx.strokeStyle = fx.color; ctx.lineWidth = 3.5; ctx.globalAlpha = 0.9;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo((a.x + b.x) / 2, Math.min(a.y, b.y) - 42, x, y); ctx.stroke();
    ctx.fillStyle = fx.color; ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1100);
    ctx.font = 'bold 24px Georgia'; ctx.textAlign = 'center';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,.8)';
    const y = f.y - f.age * 0.045;
    ctx.strokeText(f.text, f.x, y); ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, y);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

const centerOf = (u) => ({ x: px(u.x) + TILE / 2, y: py(u.y) + TILE / 2 });
