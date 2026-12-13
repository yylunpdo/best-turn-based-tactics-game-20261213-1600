// main.js — Emberfall Banner game flow: screens (campaign map, battle,
// camp shop), mouse + keyboard command input, the animated enemy phase,
// floating-damage feedback, save data, and staged screenshot states
// (?shot=cover|boss|map|shop, ?seed=N, ?mission=N for a fixed battle).
import { MISSIONS, GEAR, SAVE_KEY } from './data.js';
import { createBattle, reachableTiles, attackTiles, threatenedTiles, forecast, strike,
  useSkill, moveUnit, aiTakeTurn, startPlayerRound, battleStars, battleReward,
  unitAt, heroesOf, foesOf, key, dist } from './engine.js';
import { drawBattle, drawMap, drawShop, pixelToTile, tileCenter, BUTTONS, MAP_NODES, SHOP_CARDS } from './render.js';
import { sfx } from './audio.js';
import { hashSeed } from './rng.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;

function loadSave() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (raw && Array.isArray(raw.stars)) return raw;
  } catch { /* fresh save below */ }
  return { coins: 60, unlocked: 0, stars: Array(12).fill(0), gear: [] };
}
const save = loadSave();
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* private mode */ } };

const s = { screen: 'map', battle: null, missionIndex: 0, selected: null, mode: 'move',
  moveTiles: null, attackTiles: null, danger: null, showDanger: false, hover: null,
  pathPreview: null, forecastInfo: null, floaters: [], particles: [], slash: null,
  banner: null, hint: '', now: 0, save, actingUnit: null, enemyQueue: [], enemyTimer: 0,
  endStars: 0, endReward: 0, cursor: { x: 1, y: 4 }, rewarded: false };

function banner(label, color = 'rgba(146,64,14,0.95)') { s.banner = { label, color, born: s.now }; }
function floater(unit, label, color, big = false) {
  const c = tileCenter(unit.x, unit.y);
  s.floaters.push({ px: c.px, py: c.py - 34, label, color, big, born: s.now });
}
function burst(x, y, color, n = 16) {
  const c = tileCenter(x, y);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 0.4 + Math.random() * 1.3;
    s.particles.push({ px: c.px, py: c.py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.7,
      r: 3 + Math.random() * 4, color, born: s.now, life: 550 + Math.random() * 450 });
  }
}
// Turn engine events into sound, floating numbers and particles.
function playEvents(events) {
  for (const e of events) {
    if (e.type === 'damage') { floater(e.unit, e.label, '#fca5a5', e.dmg >= 10); burst(e.unit.x, e.unit.y, '#f97316', 10); sfx.sword();
      const c = tileCenter(e.unit.x, e.unit.y); s.slash = { px: c.px, py: c.py, born: s.now }; }
    else if (e.type === 'heal') { floater(e.unit, e.label, '#4ade80'); burst(e.unit.x, e.unit.y, '#22c55e', 12); sfx.heal(); }
    else if (e.type === 'miss') { floater(e.unit, e.label, '#e2e8f0'); sfx.miss(); }
    else if (e.type === 'status') floater(e.unit, e.label, '#fde047');
    else if (e.type === 'death') { floater(e.unit, '💀 KO!', '#ffffff', true); burst(e.unit.x, e.unit.y, '#fbbf24', 26); sfx.death(); }
    else if (e.type === 'blast') { burst(e.x, e.y, '#fb923c', 42); burst(e.x, e.y, '#fde047', 24); sfx.fireball(); }
    else if (e.type === 'attack') s.actingUnit = e.unit;
  }
  s.floaters = s.floaters.filter((f) => s.now - f.born < 1400);
  s.particles = s.particles.filter((p) => s.now - p.born < p.life + 100);
}

function refreshOverlays() {
  const b = s.battle, u = s.selected;
  s.moveTiles = null; s.attackTiles = null; s.pathPreview = null; s.forecastInfo = null;
  if (!b || b.over || b.phase !== 'player' || !u || u.side !== 'hero' || u.acted) return;
  if (s.mode === 'skill') {
    s.attackTiles = attackTiles(b, { ...u, minRange: 0, maxRange: u.kind === 'mage' ? 3 : u.kind === 'archer' ? 4 : 2 });
    s.hint = `${u.skill}: click a highlighted target tile (Esc cancels)`;
    return;
  }
  if (!u.moved) s.moveTiles = reachableTiles(b, u);
  s.attackTiles = attackTiles(b, u).filter((t) => {
    const target = unitAt(b, t.x, t.y);
    return target && target.side === 'foe';
  });
  s.hint = `${u.name}: blue = move, red = attack${u.moved ? '' : ' (move first for flank!)'} • ✨ skill • E end turn`;
}
function select(unit) {
  s.selected = unit; s.mode = 'move';
  if (unit) { s.cursor = { x: unit.x, y: unit.y }; sfx.select(); }
  refreshOverlays();
}
function afterAction() {
  const b = s.battle;
  if (s.showDanger) s.danger = threatenedTiles(b);
  if (b.over) return finishBattle();
  if (s.selected && (!s.selected.alive || s.selected.acted)) {
    const next = heroesOf(b).find((h) => !h.acted);
    select(next || s.selected);
  } else refreshOverlays();
}
function finishBattle() {
  const b = s.battle;
  s.moveTiles = s.attackTiles = null;
  if (b.over === 'victory' && !s.rewarded) {
    s.rewarded = true;
    s.endStars = battleStars(b); s.endReward = battleReward(b);
    save.coins += s.endReward;
    save.stars[s.missionIndex] = Math.max(save.stars[s.missionIndex], s.endStars);
    save.unlocked = Math.min(11, Math.max(save.unlocked, s.missionIndex + 1));
    persist(); sfx.victory(); sfx.coin();
  } else if (b.over === 'defeat') sfx.defeat();
}

function startMission(index, battleSeed = seed + index * 977) {
  s.missionIndex = index;
  s.battle = createBattle(index, battleSeed, save.gear);
  s.screen = 'battle'; s.rewarded = false; s.showDanger = false; s.danger = null;
  s.floaters = []; s.particles = [];
  banner(`⚔ ${MISSIONS[index].name}`, 'rgba(20,83,45,0.95)');
  sfx.banner();
  select(heroesOf(s.battle)[0]);
}

function endTurn() {
  const b = s.battle;
  if (!b || b.phase !== 'player' || b.over) return;
  b.phase = 'enemy';
  s.moveTiles = s.attackTiles = null; s.forecastInfo = null;
  banner('🔥 ENEMY PHASE', 'rgba(127,29,29,0.95)');
  sfx.enemyTurn();
  s.enemyQueue = foesOf(b).slice();
  s.enemyTimer = s.now + 650;
}
function stepEnemyPhase() {
  const b = s.battle;
  if (b.phase !== 'enemy' || s.now < s.enemyTimer) return;
  const foe = s.enemyQueue.shift();
  if (!foe) {
    s.actingUnit = null;
    playEvents(startPlayerRound(b));
    if (b.over) return finishBattle();
    banner(`⚑ ROUND ${b.round} — YOUR MOVE`, 'rgba(20,83,45,0.95)');
    sfx.banner();
    if (s.showDanger) s.danger = threatenedTiles(b);
    select(heroesOf(b).find((h) => !h.acted) || heroesOf(b)[0]);
    return;
  }
  s.selected = foe; s.actingUnit = foe;
  playEvents(aiTakeTurn(b, foe));
  s.enemyTimer = s.now + 720;
  if (b.over) finishBattle();
}

function clickTile(tile) {
  const b = s.battle;
  if (!b || b.phase !== 'player' || b.over || !tile) return;
  const clicked = unitAt(b, tile.x, tile.y);
  const u = s.selected;
  if (s.mode === 'skill' && u && u.side === 'hero') {
    const events = useSkill(b, u, tile.x, tile.y);
    if (events) { playEvents(events); s.mode = 'move'; afterAction(); }
    else s.hint = 'That target does not work — pick a highlighted tile.';
    return;
  }
  if (u && u.side === 'hero' && !u.acted && clicked && clicked.side === 'foe' &&
      dist(u, clicked) >= u.minRange && dist(u, clicked) <= u.maxRange + (u.maxRange > 1 ? 1 : 0)) {
    playEvents(strike(b, u, clicked));
    u.acted = true;
    return afterAction();
  }
  if (clicked && clicked.side === 'hero') return select(clicked);
  if (clicked && clicked.side === 'foe') { s.selected = clicked; s.mode = 'move'; return refreshOverlays(); }
  if (u && u.side === 'hero' && !u.moved && s.moveTiles && s.moveTiles.has(key(tile.x, tile.y))) {
    playEvents(moveUnit(b, u, tile));
    sfx.move();
    return afterAction();
  }
}
const inRect = (px, py, r) => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;

function clickBattle(px, py) {
  const b = s.battle;
  if (b.over) {
    if (inRect(px, py, { x: 440, y: 452, w: 190, h: 54 }))
      return b.over === 'victory' ? (s.screen = 'map') : startMission(s.missionIndex, seed + s.now % 100000);
    if (inRect(px, py, { x: 650, y: 452, w: 190, h: 54 })) s.screen = 'shop';
    return;
  }
  if (inRect(px, py, BUTTONS.endTurn)) return endTurn();
  if (inRect(px, py, BUTTONS.map)) { s.screen = 'map'; return; }
  if (inRect(px, py, BUTTONS.shop)) { s.screen = 'shop'; return; }
  if (inRect(px, py, BUTTONS.danger)) {
    s.showDanger = !s.showDanger;
    s.danger = s.showDanger ? threatenedTiles(b) : null;
    sfx.select(); return;
  }
  const u = s.selected;
  if (inRect(px, py, BUTTONS.skill) && u && u.side === 'hero' && !u.acted && u.cooldown === 0) {
    s.mode = s.mode === 'skill' ? 'move' : 'skill'; sfx.select(); return refreshOverlays();
  }
  if (inRect(px, py, BUTTONS.wait) && u && u.side === 'hero' && !u.acted) {
    u.acted = true; u.moved = true; return afterAction();
  }
  clickTile(pixelToTile(px, py));
}
function clickMap(px, py) {
  if (inRect(px, py, { x: 1060, y: 640, w: 190, h: 52 })) { s.screen = 'shop'; return; }
  MAP_NODES.forEach((n, i) => {
    if (Math.hypot(px - n.x, py - n.y) < 52 && i <= save.unlocked) startMission(i);
  });
}
function clickShop(px, py) {
  if (inRect(px, py, { x: 1060, y: 626, w: 190, h: 52 })) { s.screen = 'map'; return; }
  GEAR.forEach((g, i) => {
    const r = SHOP_CARDS[i];
    if (inRect(px, py, { x: r.x + 20, y: r.y + r.h - 50, w: r.w - 40, h: 38 }) &&
        !save.gear.includes(g.id) && save.coins >= g.price) {
      save.coins -= g.price; save.gear.push(g.id); persist(); sfx.coin();
    }
  });
}
canvas.addEventListener('pointerdown', (ev) => {
  const rect = canvas.getBoundingClientRect();
  const px = (ev.clientX - rect.left) * 1280 / rect.width;
  const py = (ev.clientY - rect.top) * 720 / rect.height;
  if (s.screen === 'battle') clickBattle(px, py);
  else if (s.screen === 'map') clickMap(px, py);
  else clickShop(px, py);
});
canvas.addEventListener('pointermove', (ev) => {
  const rect = canvas.getBoundingClientRect();
  const px = (ev.clientX - rect.left) * 1280 / rect.width;
  const py = (ev.clientY - rect.top) * 720 / rect.height;
  s.hover = pixelToTile(px, py);
  const b = s.battle, u = s.selected;
  s.pathPreview = null; s.forecastInfo = null;
  if (!b || s.screen !== 'battle' || !s.hover || !u || u.side !== 'hero') return;
  if (s.moveTiles && s.moveTiles.has(key(s.hover.x, s.hover.y)))
    s.pathPreview = s.moveTiles.get(key(s.hover.x, s.hover.y)).path;
  const target = unitAt(b, s.hover.x, s.hover.y);
  if (target && target.side === 'foe' && !u.acted &&
      dist(u, target) >= u.minRange && dist(u, target) <= u.maxRange + 1)
    s.forecastInfo = forecast(b, u, target);
});
window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (s.screen !== 'battle') { if (k === 'm') s.screen = 'map'; if (k === 's') s.screen = 'shop'; return; }
  if (k === 'e') return endTurn();
  if (k === 'escape') { s.mode = 'move'; return refreshOverlays(); }
  if (k === 'tab') {
    ev.preventDefault();
    const ready = heroesOf(s.battle).filter((h) => !h.acted);
    if (ready.length) select(ready[(ready.indexOf(s.selected) + 1) % ready.length]);
    return;
  }
  const moves = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1],
    arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
  if (moves[k]) {
    ev.preventDefault();
    s.cursor.x = Math.max(0, Math.min(11, s.cursor.x + moves[k][0]));
    s.cursor.y = Math.max(0, Math.min(8, s.cursor.y + moves[k][1]));
    s.hover = { ...s.cursor };
  }
  if (k === 'enter' || k === ' ') { ev.preventDefault(); clickTile({ ...s.cursor }); }
  if (k === 'f') clickBattle(BUTTONS.skill.x + 5, BUTTONS.skill.y + 5);
  if (k === 'm') s.screen = 'map';
});

// ---- Staged screenshot states: real battles, posed mid-action. ----
function stageCover() {
  save.coins = 340; save.gear = ['blade', 'plating'];
  save.stars = [3, 3, 2, 3, 0, 0, 0, 0, 0, 0, 0, 0]; save.unlocked = 5;
  startMission(4, hashSeed('emberfall-cover'));
  const b = s.battle; b.round = 3;
  const [knight, archer, mage, cleric] = heroesOf(b);
  Object.assign(knight, { x: 6, y: 4, hp: 27 });
  Object.assign(archer, { x: 4, y: 2, hp: 24 });
  Object.assign(mage, { x: 7, y: 4, hp: 19 }); // beside the lancer: real flank
  Object.assign(cleric, { x: 4, y: 5, hp: 26 });
  const foes = foesOf(b);
  Object.assign(foes[0], { x: 7, y: 3, hp: 15 });            // lancer, flanked
  Object.assign(foes[1], { x: 8, y: 5, hp: 20 });            // brute
  Object.assign(foes[2], { x: 9, y: 2, hp: 18 });            // scrap archer
  Object.assign(foes[3], { x: 7, y: 6, hp: 9, burn: 2 });   // burning imp
  Object.assign(foes[5], { x: 9, y: 4, hp: 38 });            // gear golem
  b.log.push('Sola\'s Fireball sets the imp BURNING!', 'Bram flanks the lancer — FLANK +15% hit!');
  select(knight);
  s.hover = { x: 7, y: 3 };
  s.forecastInfo = forecast(b, knight, foes[0]);
  s.pathPreview = [{ x: 6, y: 3 }, { x: 7, y: 3 }];
  s.banner = null;
  setTimeout(() => { // frozen mid-blast for the cover render
    burst(7, 6, '#fb923c', 34); burst(7, 6, '#fde047', 20);
    floater(foes[3], 'fireball -9', '#fca5a5', true);
    floater(foes[0], 'FLANK -8', '#fde047', true);
    floater(cleric, '+14', '#4ade80');
  }, 60);
}
function stageBoss() {
  save.coins = 520; save.gear = ['blade', 'bowstring', 'tome', 'plating', 'boots'];
  save.stars = [3, 3, 3, 2, 3, 3, 2, 3, 2, 3, 2, 0]; save.unlocked = 11;
  startMission(11, hashSeed('emberfall-boss'));
  const b = s.battle; b.round = 5;
  const [knight, archer, mage, cleric] = heroesOf(b);
  Object.assign(knight, { x: 7, y: 4, hp: 31 });
  Object.assign(archer, { x: 5, y: 2, hp: 22 });
  Object.assign(mage, { x: 6, y: 6, hp: 20 });
  Object.assign(cleric, { x: 5, y: 5, hp: 24 });
  const boss = foesOf(b).find((u) => u.boss);
  boss.hp = 64;
  b.log.push('The Emberfall Engine vents steam — 64 HP left!', 'Sola readies Fireball on the golem guard.');
  select(mage);
  s.mode = 'skill'; refreshOverlays();
  s.hover = { x: 8, y: 4 };
  s.forecastInfo = null;
  s.banner = null;
  setTimeout(() => {
    burst(9, 4, '#fb923c', 30);
    floater(boss, '-11', '#fca5a5', true);
    floater(knight, 'counter -6', '#fde047');
  }, 60);
}
function stageMap() {
  save.coins = 430; save.unlocked = 7;
  save.stars = [3, 3, 2, 3, 2, 3, 2, 0, 0, 0, 0, 0];
  s.screen = 'map';
}
function stageShop() {
  save.coins = 465; save.gear = ['blade', 'plating', 'hearts'];
  save.stars = [3, 3, 2, 3, 2, 3, 0, 0, 0, 0, 0, 0];
  s.screen = 'shop';
}
const shot = params.get('shot');
if (shot === 'cover') stageCover();
else if (shot === 'boss') stageBoss();
else if (shot === 'map') stageMap();
else if (shot === 'shop') stageShop();
else if (params.get('mission')) startMission(Math.min(11, Number(params.get('mission')) || 0));
else s.screen = 'map';

function frame(now) {
  s.now = now;
  if (s.screen === 'battle') { stepEnemyPhase(); drawBattle(ctx, s); }
  else if (s.screen === 'map') drawMap(ctx, s);
  else drawShop(ctx, s);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
