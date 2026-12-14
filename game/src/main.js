// Lanternfall Tactics — game state, activation loop, enemy AI and input.

const $ = (id) => document.getElementById(id);
const canvas = $('board');
const ctx = canvas.getContext('2d');

const state = {
  map: MAPS[0], units: [], order: [], turnIdx: 0, round: 1, score: 0,
  activeId: null, moved: false, undoPos: null, busy: false, over: false,
  reach: new Map(), attackTargets: [], healTargets: [], hoverPath: [],
  cursor: { x: 1, y: 3 }, effects: [], floaters: [], shake: 0, log: [],
};
let lastTime = performance.now();

const active = () => state.units.find((u) => u.id === state.activeId) || null;
const alive = (side) => state.units.filter((u) => u.hp > 0 && u.side === side);

function makeUnits(mapIdx, diffIdx) {
  const map = MAPS[mapIdx], diff = DIFFICULTIES[diffIdx];
  const units = [];
  ALLY_TEMPLATES.forEach((tpl, i) => units.push({
    ...tpl, id: i + 1, side: 'ally', x: map.allies[i][0], y: map.allies[i][1],
    maxHp: tpl.hp, hp: tpl.hp, acted: false,
  }));
  ENEMY_TEMPLATES.forEach((tpl, i) => units.push({
    ...tpl, id: 11 + i, side: 'enemy', x: map.enemies[i][0], y: map.enemies[i][1],
    maxHp: tpl.hp + diff.hp, hp: tpl.hp + diff.hp, atk: tpl.atk + diff.atk, acted: false,
  }));
  return units;
}

function logMsg(text) {
  state.log.unshift(text);
  state.log = state.log.slice(0, 6);
  $('log').innerHTML = state.log.map((l) => `<li>${l}</li>`).join('');
}

function refreshTargets() {
  const u = active();
  state.reach = new Map(); state.attackTargets = []; state.healTargets = []; state.hoverPath = [];
  if (!u || state.over || state.busy || u.side !== 'ally') return;
  if (!state.moved) state.reach = reachable(state.map, state.units, u);
  state.attackTargets = targetsInRange(state.units, u, 'enemy');
  if (u.key === 'cleric') {
    state.healTargets = state.units.filter((a) => a.hp > 0 && a.side === 'ally' && a.hp < a.maxHp && dist(u, a) <= 2);
  }
}

function updatePanel() {
  const u = active();
  $('roundBadge').textContent = `ROUND ${state.round}`;
  $('scoreBadge').textContent = `SCORE ${state.score}`;
  $('allyCount').textContent = `Lantern Guard ${alive('ally').length}`;
  $('enemyCount').textContent = `Gloom Court ${alive('enemy').length}`;
  if (u) {
    const terr = terrainAt(state.map, u.x, u.y);
    $('activeTitle').textContent = u.side === 'ally' ? 'YOUR ACTIVATION' : 'ENEMY ACTIVATION';
    $('activeInfo').innerHTML =
      `<span class="name">${u.glyph} ${u.name}</span> — ${u.role}<br>` +
      `<div class="hpbar"><div class="hpfill" style="width:${(u.hp / u.maxHp) * 100}%"></div></div>` +
      `HP <b>${u.hp}/${u.maxHp}</b> · ATK ${u.atk} · DEF ${u.def} · MOVE ${u.move} · RANGE ${u.range}<br>` +
      `Skill: <b>${u.skill}</b> · Standing on ${terr.name}` +
      (u.side === 'ally' ? `<br>${state.moved ? 'Moved — now attack, heal, or wait.' : 'Click a blue tile to move, or strike from here.'}` : '<br>The Gloom Court is moving…');
  }
  $('waitBtn').disabled = !u || u.side !== 'ally' || state.busy || state.over;
  $('undoBtn').disabled = !state.undoPos || state.busy || state.over;
  $('turnOrder').innerHTML = state.order.map((id, i) => {
    const t = state.units.find((x) => x.id === id);
    const cls = t.hp <= 0 ? 'dead' : i === state.turnIdx ? 'now' : i < state.turnIdx ? 'done' : '';
    return `<li class="${cls}"><span class="side-${t.side}">${i === state.turnIdx && t.hp > 0 ? '▶ ' : ''}${t.glyph} ${t.name}</span><span>${t.role} · ${Math.max(0, t.hp)} HP</span></li>`;
  }).join('');
}

function forecastFor(target) {
  const u = active();
  if (!u || !target) return;
  if (target.side === 'enemy' && state.attackTargets.includes(target)) {
    const f = damageForecast(state.map, state.units, u, target);
    const notes = [f.hill ? `+${f.hill} hill` : '', f.flank ? '+2 FLANK' : '', f.cover ? `-${f.cover} cover` : '', f.guard ? '-2 guarding' : ''].filter(Boolean).join(' · ');
    $('forecast').innerHTML = `⚔ <b>${u.name} → ${target.name}: ${f.dmg} damage</b>${notes ? ` (${notes})` : ''}` +
      (u.key === 'mage' ? ' + 3 splash to adjacent foes' : '') + (f.kills ? ' — <b>LETHAL!</b>' : ` — leaves ${target.hp - f.dmg} HP`);
  } else if (state.healTargets.includes(target)) {
    $('forecast').innerHTML = `✚ <b>${u.name} mends ${target.name} for ${Math.min(11, target.maxHp - target.hp)} HP</b>`;
  } else {
    const terr = terrainAt(state.map, target.x, target.y);
    $('forecast').textContent = `${target.name} — ${target.role}, ${target.hp}/${target.maxHp} HP, ATK ${target.atk}, range ${target.range}, on ${terr.name}.`;
  }
}

function floater(unit, text, color) {
  const c = centerOf(unit);
  state.floaters.push({ x: c.x, y: c.y - 34, text, color, age: 0 });
}

function checkEnd() {
  if (alive('enemy').length === 0) return endGame(true);
  if (alive('ally').length === 0) return endGame(false);
  return false;
}

function endGame(won) {
  state.over = true; state.reach = new Map(); state.attackTargets = []; state.healTargets = [];
  if (won) state.score += alive('ally').length * 150 + Math.max(0, 900 - state.round * 60);
  const banner = $('banner');
  banner.classList.remove('hidden');
  banner.innerHTML = won
    ? `<h2>🏮 VICTORY</h2><p>The lanterns burn on. Captain Vargh and the Gloom Court are routed in ${state.round} rounds with ${alive('ally').length} of the Guard standing.<br><b>Final score ${state.score}</b></p><button id="againBtn" type="button">PLAY AGAIN [R]</button>`
    : `<h2>GLOOM FALLS</h2><p>The last lantern gutters out in round ${state.round}. Reposition, use forest cover, and flank Captain Vargh.<br><b>Score ${state.score}</b></p><button id="againBtn" type="button">TRY AGAIN [R]</button>`;
  $('againBtn').addEventListener('click', () => newBattle());
  (won ? sfx.win : sfx.lose)();
  updatePanel();
  return true;
}

function applyAttack(attacker, target) {
  const f = damageForecast(state.map, state.units, attacker, target);
  state.effects.push({ from: centerOf(attacker), to: centerOf(target), age: 0, dur: 260, color: attacker.side === 'ally' ? '#ffd98a' : '#ff7a92' });
  target.hp -= f.dmg;
  floater(target, `-${f.dmg}`, f.kills ? '#ffdf6b' : '#ffffff');
  state.shake = attacker.key === 'brute' ? 9 : 5;
  (attacker.range > 1 ? sfx.shoot : sfx.hit)();
  logMsg(`${attacker.name} hits ${target.name} for ${f.dmg}${f.flank ? ' (flank!)' : ''}.`);
  if (attacker.side === 'ally') state.score += f.dmg * 10;
  if (attacker.key === 'mage') {
    for (const other of state.units.filter((u) => u.hp > 0 && u.side !== attacker.side && u.id !== target.id && dist(u, target) === 1)) {
      other.hp -= 3; floater(other, '-3 splash', '#ffb35c');
      logMsg(`Ember splash burns ${other.name} for 3.`);
      if (other.hp <= 0) killUnit(other, attacker);
    }
  }
  if (target.hp <= 0) killUnit(target, attacker);
}

function killUnit(unit, by) {
  unit.hp = 0;
  floater(unit, 'KO!', '#ffdf6b');
  sfx.death();
  logMsg(`☠ ${unit.name} is defeated${by ? ` by ${by.name}` : ''}!`);
  if (by && by.side === 'ally') state.score += unit.key === 'brute' ? 500 : 200;
}

function applyHeal(cleric, target) {
  const amount = Math.min(11, target.maxHp - target.hp);
  target.hp += amount;
  state.effects.push({ from: centerOf(cleric), to: centerOf(target), age: 0, dur: 300, color: '#8df0a4' });
  floater(target, `+${amount}`, '#8df0a4');
  sfx.heal();
  logMsg(`Mira mends ${target.name} for ${amount} HP.`);
  state.score += amount * 5;
}

function nextActivation() {
  if (checkEnd()) return;
  for (;;) {
    state.turnIdx += 1;
    if (state.turnIdx >= state.order.length) {
      state.round += 1;
      state.units.forEach((u) => { u.acted = false; });
      state.order = buildOrder(state.units);
      state.turnIdx = 0;
      logMsg(`— Round ${state.round} —`);
    }
    const u = state.units.find((x) => x.id === state.order[state.turnIdx]);
    if (u && u.hp > 0) break;
  }
  beginActivation();
}

function finishActivation() {
  const u = active();
  if (u) u.acted = true;
  state.moved = false; state.undoPos = null;
  setTimeout(nextActivation, 420);
}

function beginActivation() {
  const u = state.units.find((x) => x.id === state.order[state.turnIdx]);
  state.activeId = u.id; state.moved = false; state.undoPos = null; u.guarding = false;
  state.cursor = { x: u.x, y: u.y };
  $('forecast').textContent = u.side === 'ally'
    ? 'Blue tiles = move. Red rings = attack. Hover a foe for the forecast.'
    : `${u.name} of the Gloom Court acts…`;
  refreshTargets(); updatePanel();
  if (u.side === 'enemy' && !state.over) {
    state.busy = true; updatePanel();
    setTimeout(() => enemyAct(u), 650);
  } else {
    sfx.turn();
  }
}

// Enemy AI: take the best reachable attack; otherwise advance on the nearest hero.
function enemyAct(u) {
  if (state.over || u.hp <= 0) { state.busy = false; finishActivation(); return; }
  const spots = [{ x: u.x, y: u.y }, ...reachable(state.map, state.units, u).values()];
  let best = null;
  for (const spot of spots) {
    const ghost = { ...u, x: spot.x, y: spot.y };
    for (const hero of alive('ally')) {
      if (dist(ghost, hero) >= 1 && dist(ghost, hero) <= u.range) {
        const f = damageForecast(state.map, state.units, ghost, hero);
        const value = f.dmg + (f.kills ? 40 : 0) + (hero.maxHp - hero.hp) * 0.3;
        if (!best || value > best.value) best = { spot, target: hero, value };
      }
    }
  }
  if (!best) {
    let bestDist = Infinity;
    for (const spot of spots) {
      const d = Math.min(...alive('ally').map((h) => dist(spot, h)));
      const cover = terrainAt(state.map, spot.x, spot.y).def;
      if (d - cover * 0.4 < bestDist) { bestDist = d - cover * 0.4; best = { spot, target: null }; }
    }
  }
  if (best.spot.x !== u.x || best.spot.y !== u.y) {
    u.x = best.spot.x; u.y = best.spot.y; sfx.move();
    logMsg(`${u.name} advances.`);
    updatePanel();
  }
  setTimeout(() => {
    if (best.target && best.target.hp > 0) applyAttack(u, best.target);
    else logMsg(`${u.name} waits in the gloom.`);
    state.busy = false;
    updatePanel();
    finishActivation();
  }, 480);
}

function playerClick(x, y) {
  const u = active();
  if (!u || u.side !== 'ally' || state.busy || state.over) return;
  const clicked = unitAt(state.units, x, y);
  if (clicked && state.attackTargets.includes(clicked)) {
    state.busy = true; refreshTargets(); updatePanel();
    applyAttack(u, clicked);
    setTimeout(() => { state.busy = false; updatePanel(); finishActivation(); }, 430);
    return;
  }
  if (clicked && state.healTargets.includes(clicked)) {
    state.busy = true; refreshTargets(); updatePanel();
    applyHeal(u, clicked);
    setTimeout(() => { state.busy = false; updatePanel(); finishActivation(); }, 430);
    return;
  }
  if (!state.moved && state.reach.has(key(x, y))) {
    state.undoPos = { x: u.x, y: u.y };
    u.x = x; u.y = y; state.moved = true;
    sfx.move();
    logMsg(`${u.name} moves to ${terrainAt(state.map, x, y).name}.`);
    refreshTargets(); updatePanel();
    if (state.attackTargets.length) forecastFor(state.attackTargets[0]);
    return;
  }
  if (clicked) { forecastFor(clicked); sfx.select(); }
}

function newBattle(shot = 0) {
  const mapIdx = Number($('mapSelect').value);
  const diffIdx = Number($('diffSelect').value);
  state.map = MAPS[mapIdx];
  state.units = makeUnits(mapIdx, diffIdx);
  state.round = 1; state.score = 0; state.over = false; state.busy = false;
  state.effects = []; state.floaters = []; state.log = [];
  $('banner').classList.add('hidden');
  if (shot) stageShot(shot);
  state.order = buildOrder(state.units);
  state.turnIdx = shot ? state.order.indexOf(state.shotActiveId) : 0;
  if (state.turnIdx < 0) state.turnIdx = 0;
  logMsg(`Battle at ${state.map.name} — ${DIFFICULTIES[diffIdx].name}. Sella acts first (speed 9).`);
  beginActivation();
  if (shot === 4) { state.units.filter((u) => u.side === 'enemy').forEach((u) => { u.hp = 0; }); state.score = 2840; endGame(true); }
  if (shot) refreshTargets(), updatePanel();
}

// Deterministic staged scenes so screenshots show real mid-battle states.
function stageShot(n) {
  const byName = (name) => state.units.find((u) => u.name === name);
  const place = (name, x, y, hp) => { const u = byName(name); u.x = x; u.y = y; if (hp) u.hp = hp; };
  state.round = n === 1 ? 2 : 3; state.score = 640 + n * 210;
  place('Bram', 4, 3, 29); place('Sella', 3, 2, 25); place('Ivo', 2, 4, 18); place('Mira', 2, 5, 24);
  place('Kett', 6, 2, 17); place('Vex', 8, 1, 22); place('Sable', 7, 4, 14); place('Rusk', 6, 4, 21); place('Vargh', 7, 3, 38);
  if (n === 1) { state.shotActiveId = byName('Sella').id; state.cursor = { x: 6, y: 2 }; }
  if (n === 2) { place('Ivo', 4, 4, 18); state.shotActiveId = byName('Ivo').id; state.cursor = { x: 6, y: 4 }; }
  if (n === 3) { place('Bram', 5, 3, 21); place('Mira', 3, 4, 15); state.shotActiveId = byName('Mira').id; state.cursor = { x: 3, y: 4 }; }
  if (n === 4) { state.shotActiveId = byName('Bram').id; place('Bram', 6, 3, 24); }
}

function tileFromEvent(e) {
  const r = canvas.getBoundingClientRect();
  const x = Math.floor(((e.clientX - r.left) / r.width) * 760 / TILE);
  const y = Math.floor((((e.clientY - r.top) / r.height) * 560 - 14) / TILE);
  return { x: Math.max(0, Math.min(9, x)), y: Math.max(0, Math.min(6, y)) };
}

canvas.addEventListener('mousemove', (e) => {
  const { x, y } = tileFromEvent(e);
  state.cursor = { x, y };
  const u = active();
  state.hoverPath = u && !state.moved && state.reach.has(key(x, y)) ? pathTo(state.reach, u, x, y) : [];
  const hovered = unitAt(state.units, x, y);
  if (hovered) forecastFor(hovered);
});
canvas.addEventListener('click', (e) => { const { x, y } = tileFromEvent(e); playerClick(x, y); });

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  const moves = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
  if (moves[k]) {
    e.preventDefault();
    state.cursor.x = Math.max(0, Math.min(9, state.cursor.x + moves[k][0]));
    state.cursor.y = Math.max(0, Math.min(6, state.cursor.y + moves[k][1]));
    const u = active();
    state.hoverPath = u && !state.moved && state.reach.has(key(state.cursor.x, state.cursor.y))
      ? pathTo(state.reach, u, state.cursor.x, state.cursor.y) : [];
    const hovered = unitAt(state.units, state.cursor.x, state.cursor.y);
    if (hovered) forecastFor(hovered);
  } else if (k === ' ' || k === 'enter') { e.preventDefault(); playerClick(state.cursor.x, state.cursor.y); }
  else if (k === 'e') $('waitBtn').click();
  else if (k === 'u') $('undoBtn').click();
  else if (k === 'r') newBattle();
});

$('waitBtn').addEventListener('click', () => {
  const u = active();
  if (!u || u.side !== 'ally' || state.busy || state.over) return;
  u.guarding = true; // Wait = Guard: +2 DEF until this unit's next activation
  logMsg(`${u.name} guards (+2 DEF until next activation).`);
  state.busy = true; refreshTargets(); updatePanel();
  setTimeout(() => { state.busy = false; finishActivation(); }, 200);
});
$('undoBtn').addEventListener('click', () => {
  const u = active();
  if (!u || !state.undoPos || state.busy) return;
  u.x = state.undoPos.x; u.y = state.undoPos.y;
  state.moved = false; state.undoPos = null;
  refreshTargets(); updatePanel();
});
$('restartBtn').addEventListener('click', () => newBattle());
$('mapSelect').addEventListener('change', () => newBattle());
$('diffSelect').addEventListener('change', () => newBattle());
$('soundBtn').addEventListener('click', () => {
  setSound(!soundOn());
  $('soundBtn').textContent = soundOn() ? 'SOUND ON' : 'SOUND OFF';
});

function frame(now) {
  const dt = Math.min(50, now - lastTime); lastTime = now;
  for (const fx of state.effects) fx.age += dt;
  state.effects = state.effects.filter((fx) => fx.age < fx.dur + 120);
  for (const f of state.floaters) f.age += dt;
  state.floaters = state.floaters.filter((f) => f.age < 1150);
  state.shake = Math.max(0, state.shake - dt * 0.03);
  draw(ctx, state, now);
  requestAnimationFrame(frame);
}

const shot = Number(new URLSearchParams(location.search).get('shot') || 0);
newBattle(shot);
if (shot === 1) forecastFor(state.units.find((u) => u.name === 'Kett'));
if (shot === 2) forecastFor(state.units.find((u) => u.name === 'Rusk'));
if (shot === 3) forecastFor(state.units.find((u) => u.name === 'Ivo'));
requestAnimationFrame(frame);
window.__lanternfall = state; // playtest hook
