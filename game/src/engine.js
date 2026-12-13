// engine.js — the pure tactics rules of Emberfall Banner, with no DOM at
// all: battle setup, Dijkstra movement over terrain, attack forecasts
// (hit chance, cover, flanking, counter-attack), skills and status
// effects, the enemy AI, and win/lose/star scoring. Node bot tests drive
// this file directly; the browser only renders what it decides.
import { BOARD_W, BOARD_H, TERRAIN, HERO_CLASSES, ENEMY_KINDS, MISSIONS, HERO_STARTS } from './data.js';
import { makeRng } from './rng.js';

export const key = (x, y) => x + ',' + y;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const inBoard = (x, y) => x >= 0 && y >= 0 && x < BOARD_W && y < BOARD_H;

let nextId = 1;
function makeUnit(base, side, x, y, kind) {
  return { id: nextId++, kind, side, x, y, name: base.name, title: base.title || base.name,
    hp: base.hp, maxHp: base.hp, atk: base.atk, def: base.def, move: base.move,
    minRange: base.minRange, maxRange: base.maxRange, color: base.color, dark: base.dark,
    skill: base.skill || null, cooldown: 0, moved: false, acted: false,
    burn: 0, stun: 0, boss: !!base.boss, xp: base.xp || 0, alive: true };
}

// Gear owned in the camp shop bends hero stats before a battle starts.
export function applyGear(hero, gear) {
  const has = (id) => gear.includes(id);
  if (hero.kind === 'knight' && has('blade')) hero.atk += 3;
  if (hero.kind === 'archer' && has('bowstring')) hero.atk += 3;
  if (hero.kind === 'mage' && has('tome')) hero.atk += 3;
  if (has('plating')) hero.def += 2;
  if (has('boots')) hero.move += 1;
  if (has('hearts')) { hero.maxHp += 8; hero.hp += 8; }
  return hero;
}

export function createBattle(missionIndex, seed, gear = []) {
  const mission = MISSIONS[missionIndex];
  const heroes = HERO_CLASSES.map((c, i) =>
    applyGear(makeUnit(c, 'hero', HERO_STARTS[i][0], HERO_STARTS[i][1], c.id), gear));
  const foes = mission.foes.map(([kind, x, y]) => {
    const u = makeUnit(ENEMY_KINDS[kind], 'foe', x, y, kind);
    const scale = Math.floor(missionIndex / 4); // late missions hit harder
    u.hp += scale * 3; u.maxHp += scale * 3; u.atk += scale;
    return u;
  });
  return { missionIndex, mission, map: mission.map, units: [...heroes, ...foes],
    round: 1, phase: 'player', rng: makeRng(seed), gear: [...gear],
    log: [`${mission.name} — ${mission.objective}.`], over: null, kills: 0 };
}

export const unitAt = (b, x, y) => b.units.find((u) => u.alive && u.x === x && u.y === y) || null;
export const terrainAt = (b, x, y) => TERRAIN[b.map[y][x]];
export const heroesOf = (b) => b.units.filter((u) => u.side === 'hero' && u.alive);
export const foesOf = (b) => b.units.filter((u) => u.side === 'foe' && u.alive);
export const rangeOf = (b, u) => u.maxRange + (terrainAt(b, u.x, u.y).rangeBonus && u.maxRange > 1 ? 1 : 0);

// Dijkstra over terrain costs; enemies block, allies may be passed through
// but not stopped on. Returns Map key -> {x,y,cost,path}.
export function reachableTiles(b, unit) {
  const best = new Map([[key(unit.x, unit.y), { x: unit.x, y: unit.y, cost: 0, path: [] }]]);
  const queue = [best.get(key(unit.x, unit.y))];
  while (queue.length) {
    queue.sort((p, q) => p.cost - q.cost);
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inBoard(x, y)) continue;
      const t = terrainAt(b, x, y);
      if (t.cost >= 99) continue;
      const occ = unitAt(b, x, y);
      if (occ && occ.side !== unit.side) continue;
      const cost = cur.cost + t.cost;
      if (cost > unit.move) continue;
      const k = key(x, y);
      if (!best.has(k) || cost < best.get(k).cost) {
        const node = { x, y, cost, path: [...cur.path, { x, y }] };
        best.set(k, node); queue.push(node);
      }
    }
  }
  for (const [k, node] of best) {
    const occ = unitAt(b, node.x, node.y);
    if (occ && occ !== unit) best.delete(k);
  }
  return best;
}

// Tiles a unit could strike from where it stands (red overlay), and tiles
// any enemy threatens next round (the danger preview).
export function attackTiles(b, unit, from = unit) {
  const tiles = [];
  const max = rangeOf(b, { ...unit, x: from.x, y: from.y });
  for (let y = 0; y < BOARD_H; y++) for (let x = 0; x < BOARD_W; x++) {
    const d = Math.abs(x - from.x) + Math.abs(y - from.y);
    if (d >= unit.minRange && d <= max) tiles.push({ x, y });
  }
  return tiles;
}
export function threatenedTiles(b) {
  const set = new Set();
  for (const foe of foesOf(b)) {
    for (const spot of reachableTiles(b, foe).values())
      for (const t of attackTiles(b, foe, spot)) set.add(key(t.x, t.y));
  }
  return set;
}

// Flanking: another ally of the attacker stands beside the defender.
export function isFlanked(b, attacker, defender) {
  return b.units.some((u) => u.alive && u !== attacker && u.side === attacker.side &&
    Math.abs(u.x - defender.x) + Math.abs(u.y - defender.y) === 1);
}

// The forecast panel: exactly what will happen, before you commit.
export function forecast(b, attacker, defender, bonusDmg = 0) {
  const ground = terrainAt(b, defender.x, defender.y);
  const flank = isFlanked(b, attacker, defender);
  const hill = terrainAt(b, attacker.x, attacker.y).rangeBonus ? 10 : 0;
  const hit = Math.max(35, Math.min(100, 92 - ground.cover + hill + (flank ? 15 : 0)));
  const flankDmg = flank ? (b.gear.includes('banner') && attacker.side === 'hero' ? 5 : 2) : 0;
  const dmg = Math.max(1, attacker.atk + bonusDmg + flankDmg - defender.def - ground.def);
  const d = dist(attacker, defender);
  const canCounter = defender.alive && d >= defender.minRange && d <= rangeOf(b, defender) && !defender.stun;
  const counterDmg = canCounter
    ? Math.max(1, defender.atk - attacker.def - terrainAt(b, attacker.x, attacker.y).def) : 0;
  return { hit, dmg, flank, cover: ground.cover, coverName: ground.name,
    kills: dmg >= defender.hp, canCounter, counterDmg };
}

function hurt(b, unit, dmg, events, label) {
  unit.hp -= dmg;
  events.push({ type: 'damage', unit, dmg, label: label || ('-' + dmg) });
  if (unit.hp <= 0 && unit.alive) {
    unit.alive = false; unit.hp = 0;
    events.push({ type: 'death', unit });
    b.log.push(`${unit.name} falls!`);
    if (unit.side === 'foe') b.kills++;
  }
  checkOver(b);
}
export function checkOver(b) {
  if (b.over) return b.over;
  if (!foesOf(b).length) b.over = 'victory';
  else if (!heroesOf(b).length) b.over = 'defeat';
  return b.over;
}

// One strike with hit roll, miss reason, and a counter-attack.
export function strike(b, attacker, defender, bonusDmg = 0) {
  const events = [];
  const f = forecast(b, attacker, defender, bonusDmg);
  if (b.rng() * 100 >= f.hit) {
    const why = f.cover ? `${f.coverName} cover!` : 'it slips aside!';
    events.push({ type: 'miss', unit: defender, label: 'MISS — ' + why });
    b.log.push(`${attacker.name} misses ${defender.name} (${why})`);
  } else {
    b.log.push(`${attacker.name} hits ${defender.name} for ${f.dmg}${f.flank ? ' (FLANK!)' : ''}.`);
    hurt(b, defender, f.dmg, events, (f.flank ? 'FLANK ' : '') + '-' + f.dmg);
  }
  if (!b.over && defender.alive && f.canCounter) {
    const cf = forecast(b, defender, attacker);
    if (b.rng() * 100 < cf.hit) {
      b.log.push(`${defender.name} counters for ${cf.dmg}.`);
      hurt(b, attacker, cf.dmg, events, 'counter -' + cf.dmg);
    } else events.push({ type: 'miss', unit: attacker, label: 'counter MISS' });
  }
  return events;
}

export function moveUnit(b, unit, tile) {
  unit.x = tile.x; unit.y = tile.y; unit.moved = true;
  const t = terrainAt(b, tile.x, tile.y);
  const events = [];
  if (t.heal && unit.hp < unit.maxHp) {
    const healed = Math.min(t.heal, unit.maxHp - unit.hp);
    unit.hp += healed;
    events.push({ type: 'heal', unit, dmg: healed, label: '+' + healed + ' shrine' });
  }
  return events;
}

// The four hero skills; returns events, or null if the target is invalid.
export function useSkill(b, hero, tx, ty) {
  const events = [];
  const target = unitAt(b, tx, ty);
  if (hero.kind === 'knight') {
    if (!target || target.side !== 'foe' || dist(hero, target) !== 1) return null;
    events.push(...strike(b, hero, target, 3));
    if (target.alive) { target.stun = 1; events.push({ type: 'status', unit: target, label: 'STUNNED' }); }
  } else if (hero.kind === 'archer') {
    const dx = Math.sign(tx - hero.x), dy = Math.sign(ty - hero.y);
    if (!dx && !dy || (dx && dy)) return null;
    let hitAny = false;
    for (let step = 1; step <= 4; step++) {
      const u = unitAt(b, hero.x + dx * step, hero.y + dy * step);
      if (u && u.side === 'foe') { hitAny = true; hurt(b, u, Math.max(1, hero.atk + 2 - u.def), events, 'pierce'); }
    }
    if (!hitAny) return null;
    b.log.push(`${hero.name}'s Piercing Gale skewers the line!`);
  } else if (hero.kind === 'mage') {
    if (Math.abs(tx - hero.x) + Math.abs(ty - hero.y) > 3) return null;
    const bonus = b.gear.includes('tome') ? 2 : 0;
    let hitAny = false;
    for (let y = ty - 1; y <= ty + 1; y++) for (let x = tx - 1; x <= tx + 1; x++) {
      if (!inBoard(x, y)) continue;
      const u = unitAt(b, x, y);
      if (u && u.side === 'foe') {
        hitAny = true;
        hurt(b, u, Math.max(1, hero.atk + bonus - u.def), events, 'fireball');
        if (u.alive) { u.burn = 2; events.push({ type: 'status', unit: u, label: 'BURNING' }); }
      }
    }
    if (!hitAny) return null;
    events.push({ type: 'blast', x: tx, y: ty });
    b.log.push(`${hero.name} hurls a Fireball!`);
  } else if (hero.kind === 'cleric') {
    if (!target || target.side !== 'hero' || dist(hero, target) > 2) return null;
    const amount = 14 + (b.gear.includes('charm') ? 6 : 0);
    const healed = Math.min(amount, target.maxHp - target.hp);
    target.hp += healed; target.burn = 0; target.stun = 0;
    events.push({ type: 'heal', unit: target, dmg: healed, label: '+' + healed });
    b.log.push(`${hero.name} mends ${target.name} for ${healed}.`);
  }
  hero.acted = true;
  hero.cooldown = HERO_CLASSES.find((c) => c.id === hero.kind).cooldown;
  return events;
}

// Enemy AI: score every reachable tile by the best strike it enables
// (kill > damage > closing distance, cover and safety as tie-breakers),
// then move and attack. One foe per call so the UI can animate the phase.
export function aiTakeTurn(b, foe) {
  const events = [];
  if (!foe.alive || b.over) return events;
  if (foe.stun > 0) {
    foe.stun = 0;
    events.push({ type: 'status', unit: foe, label: 'STUNNED — skips' });
    b.log.push(`${foe.name} is stunned and skips its turn.`);
    return events;
  }
  let best = null;
  for (const spot of reachableTiles(b, foe).values()) {
    const ghost = { ...foe, x: spot.x, y: spot.y };
    for (const hero of heroesOf(b)) {
      const d = dist(ghost, hero);
      if (d < foe.minRange || d > rangeOf(b, ghost)) continue;
      const f = forecast(b, ghost, hero);
      const score = (f.kills ? 1000 : 0) + f.dmg * f.hit / 10 - f.counterDmg * 4
        + terrainAt(b, spot.x, spot.y).cover / 5 - spot.cost;
      if (!best || score > best.score) best = { score, spot, hero };
    }
  }
  if (best) {
    events.push(...moveUnit(b, foe, best.spot));
    events.push({ type: 'attack', unit: foe, target: best.hero });
    events.push(...strike(b, foe, best.hero));
  } else {
    // No strike in reach: advance toward the nearest hero, prefer cover.
    let bestSpot = null;
    for (const spot of reachableTiles(b, foe).values()) {
      const nearest = Math.min(...heroesOf(b).map((h) => Math.abs(h.x - spot.x) + Math.abs(h.y - spot.y)));
      const score = -nearest * 10 + terrainAt(b, spot.x, spot.y).cover / 4 - spot.cost;
      if (!bestSpot || score > bestSpot.score) bestSpot = { score, spot };
    }
    if (bestSpot) events.push(...moveUnit(b, foe, bestSpot.spot));
  }
  foe.acted = true;
  return events;
}

// Round bookkeeping: burn ticks, shrine mending, cooldowns, fresh flags.
export function startPlayerRound(b) {
  const events = [];
  b.round++;
  b.phase = 'player';
  for (const u of b.units) {
    if (!u.alive) continue;
    u.moved = false; u.acted = false;
    if (u.cooldown > 0) u.cooldown--;
    if (u.burn > 0) {
      u.burn--;
      b.log.push(`${u.name} burns for 2.`);
      hurt(b, u, 2, events, 'burn -2');
    }
  }
  b.log.push(`— Round ${b.round}: your move, Commander.`);
  return events;
}

export function battleStars(b) {
  if (b.over !== 'victory') return 0;
  let stars = 1;
  if (b.round <= b.mission.par) stars++;
  if (heroesOf(b).length === 4) stars++;
  return stars;
}
export function battleReward(b) {
  return b.over === 'victory' ? b.mission.reward + battleStars(b) * 25 : 0;
}
