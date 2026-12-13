// Emberline Wardens — the rules. Pure logic, no DOM: the same module the
// browser plays is the module the headless bot simulation tests.
//
// Activations run in speed order (the TURN ORDER bar). On its activation a
// unit may move once and act once, in either order: attack, heal, use its
// ability, or wait. Clear a map, choose a blessing, advance; clear the
// Keeper's Gate to win, lose every warden to fall.

import { W, H, TERRAIN, CLASSES, HEROES, MAPS, BLESSINGS } from './data.js';
import { makeRng } from './rng.js';

export const key = (x, y) => x + ',' + y;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

let nextId = 1;
function makeUnit(kind, name, side, x, y) {
  const c = CLASSES[kind];
  return {
    id: nextId++, kind, name, side, x, y,
    hp: c.hp, maxHp: c.hp, move: c.move, dmg: c.dmg, hit: c.hit,
    speed: c.speed, range: [...c.range], fly: !!c.fly,
    moved: false, acted: false, cd: 0, rooted: false, poison: 0, ward: 0,
    alive: true,
  };
}

export function createGame(seed) {
  nextId = 1;
  const game = {
    rng: makeRng(seed), seed, mapIndex: 0, round: 1,
    units: [], queue: [], activeId: null, phase: 'play',
    log: [], blessings: [], kills: 0, shots: 0, hits: 0,
  };
  game.heroes = HEROES.map((h) => makeUnit(h.kind, h.name, 'hero', 0, 0));
  loadMap(game, 0);
  log(game, 'The emberline is dark. Four wardens walk east to light it.');
  return game;
}

export function log(game, text, cls = '') {
  game.log.push({ text, cls });
  if (game.log.length > 60) game.log.shift();
}

export function mapOf(game) { return MAPS[game.mapIndex]; }
export function tileAt(game, x, y) { return mapOf(game).rows[y][x]; }
export function terrainAt(game, x, y) { return TERRAIN[tileAt(game, x, y)]; }
export function unitAt(game, x, y) {
  return game.units.find((u) => u.alive && u.x === x && u.y === y) || null;
}
export function activeUnit(game) {
  return game.units.find((u) => u.id === game.activeId) || null;
}
export function living(game, side) {
  return game.units.filter((u) => u.alive && u.side === side);
}

export function loadMap(game, index) {
  game.mapIndex = index;
  game.round = 1;
  const map = MAPS[index];
  map.heroes.forEach(([x, y], i) => {
    const h = game.heroes[i];
    h.x = x; h.y = y; h.alive = h.hp > 0; h.cd = 0; h.rooted = false; h.poison = 0;
  });
  const foes = map.enemies.map(([kind, x, y]) =>
    makeUnit(kind, CLASSES[kind].name, 'enemy', x, y));
  game.units = [...game.heroes.filter((h) => h.hp > 0), ...foes];
  game.phase = 'play';
  rebuildQueue(game);
  game.activeId = game.queue[0];
  beginActivation(game);
  log(game, map.name + '. ' + map.objective, 'sys');
}

function rebuildQueue(game) {
  game.queue = game.units
    .filter((u) => u.alive)
    .sort((a, b) => b.speed - a.speed || a.id - b.id)
    .map((u) => u.id);
}

// The next activations, for the TURN ORDER bar: the rest of this round,
// then a fresh round in speed order.
export function upcoming(game, n = 9) {
  const ids = [...game.queue];
  const alive = game.units.filter((u) => u.alive)
    .sort((a, b) => b.speed - a.speed || a.id - b.id).map((u) => u.id);
  while (ids.length < n && alive.length) ids.push(...alive);
  return ids.slice(0, n).map((id) => game.units.find((u) => u.id === id)).filter(Boolean);
}

function beginActivation(game) {
  const unit = activeUnit(game);
  if (!unit) return;
  unit.moved = false; unit.acted = false;
  if (unit.cd > 0) unit.cd -= 1;
  const t = terrainAt(game, unit.x, unit.y);
  if (t.heal && unit.hp < unit.maxHp) {
    unit.hp = Math.min(unit.maxHp, unit.hp + t.heal);
    log(game, unit.name + ' mends ' + t.heal + ' at the ember shrine.', 'heal');
  }
  if (unit.poison > 0) {
    unit.hp -= unit.poison;
    log(game, unit.name + ' burns for ' + unit.poison + ' poison.', 'hurt');
    unit.poison = 0;
    if (unit.hp <= 0) { kill(game, unit, null); advance(game); }
  }
}

// Dijkstra over terrain costs. Returns Map key -> {x, y, cost, path:[{x,y}]}.
export function moveTiles(game, unit) {
  const out = new Map();
  if (unit.rooted) { out.set(key(unit.x, unit.y), { x: unit.x, y: unit.y, cost: 0, path: [] }); return out; }
  const best = new Map([[key(unit.x, unit.y), 0]]);
  const prev = new Map();
  const frontier = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    if (cur.cost > best.get(key(cur.x, cur.y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inBounds(x, y)) continue;
      const occ = unitAt(game, x, y);
      if (occ && occ.side !== unit.side) continue; // cannot pass enemies
      const step = unit.fly ? 1 : terrainAt(game, x, y).cost;
      if (!Number.isFinite(step)) continue;
      const cost = cur.cost + step;
      if (cost > unit.move) continue;
      if (cost < (best.get(key(x, y)) ?? Infinity)) {
        best.set(key(x, y), cost);
        prev.set(key(x, y), key(cur.x, cur.y));
        frontier.push({ x, y, cost });
      }
    }
  }
  for (const [k, cost] of best) {
    const [x, y] = k.split(',').map(Number);
    const occ = unitAt(game, x, y);
    if (occ && occ.id !== unit.id) continue; // may pass allies, not stop on them
    const path = [];
    let c = k;
    while (c !== key(unit.x, unit.y)) {
      const [px, py] = c.split(',').map(Number);
      path.unshift({ x: px, y: py });
      c = prev.get(c);
    }
    out.set(k, { x, y, cost, path });
  }
  return out;
}

// Weapon range from a position, hill bonus included for ranged units.
export function rangeOf(game, unit, x = unit.x, y = unit.y) {
  let [lo, hi] = unit.range;
  if (hi > 1 && tileAt(game, x, y) === '^') hi += 1;
  return [lo, hi];
}

// Rocks block ranged shots: sample the line between tile centres.
export function lineBlocked(game, a, b) {
  if (dist(a, b) <= 1) return false;
  const steps = 24;
  for (let i = 1; i < steps; i++) {
    const x = Math.round(a.x + ((b.x - a.x) * i) / steps);
    const y = Math.round(a.y + ((b.y - a.y) * i) / steps);
    if ((x === a.x && y === a.y) || (x === b.x && y === b.y)) continue;
    if (terrainAt(game, x, y).blocks) return true;
  }
  return false;
}

export function canAttackFrom(game, unit, x, y, target) {
  const [lo, hi] = rangeOf(game, unit, x, y);
  const d = Math.abs(x - target.x) + Math.abs(y - target.y);
  return d >= lo && d <= hi && !lineBlocked(game, { x, y }, target);
}

// Tiles the unit could strike from where it stands (the red overlay).
export function rangeTiles(game, unit) {
  const [lo, hi] = rangeOf(game, unit);
  const out = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
    if (d >= lo && d <= hi && !lineBlocked(game, unit, { x, y })) out.push({ x, y });
  }
  return out;
}

export function targetsFrom(game, unit, x = unit.x, y = unit.y) {
  return living(game, unit.side === 'hero' ? 'enemy' : 'hero')
    .filter((t) => canAttackFrom(game, unit, x, y, t));
}

// Damage and hit chance if `att` strikes `def` standing at (x, y).
export function forecast(game, att, def, x = att.x, y = att.y) {
  const hill = att.range[1] > 1 && tileAt(game, x, y) === '^' ? 2 : 0;
  const defT = terrainAt(game, def.x, def.y);
  const dmg = Math.max(1, att.dmg + hill - defT.def - (def.ward || 0));
  const hit = Math.max(35, Math.min(99, att.hit - (defT.dodge || 0)));
  const counter = canAttackFrom(game, def, def.x, def.y, { ...att, x, y })
    ? forecastRaw(game, def, att, x, y) : null;
  return { dmg, hit, kill: dmg >= def.hp, counter };
}
function forecastRaw(game, att, def, defX, defY) {
  const hill = att.range[1] > 1 && tileAt(game, att.x, att.y) === '^' ? 2 : 0;
  const defT = terrainAt(game, defX, defY);
  return {
    dmg: Math.max(1, att.dmg + hill - defT.def - (def.ward || 0)),
    hit: Math.max(35, Math.min(99, att.hit - (defT.dodge || 0))),
  };
}

function kill(game, unit, by) {
  unit.hp = 0; unit.alive = false;
  game.queue = game.queue.filter((id) => id !== unit.id);
  if (unit.side === 'enemy') game.kills += 1;
  log(game, unit.name + (by ? ' falls to ' + by.name + '.' : ' falls.'), unit.side === 'hero' ? 'hurt' : 'kill');
}

function hurt(game, target, amount, by, label) {
  const dealt = Math.max(0, amount - (target.ward || 0));
  target.hp -= dealt;
  log(game, target.name + ' takes ' + dealt + (label ? ' ' + label : '') + ' (' + Math.max(0, target.hp) + '/' + target.maxHp + ').', target.side === 'hero' ? 'hurt' : '');
  if (target.hp <= 0 && target.alive) kill(game, target, by);
  return dealt;
}

export function doMove(game, unit, dest) {
  unit.x = dest.x; unit.y = dest.y; unit.moved = true;
  log(game, unit.name + ' moves to ' + terrainAt(game, dest.x, dest.y).name.toLowerCase() + '.');
}

export function doAttack(game, att, def) {
  att.acted = true;
  const f = forecast(game, att, def);
  game.shots += 1;
  const roll = Math.floor(game.rng() * 100);
  const events = [{ type: 'attack', from: att.id, to: def.id }];
  if (roll >= f.hit) {
    log(game, att.name + ' attacks ' + def.name + ' — miss (' + f.hit + '% to hit).', 'miss');
    events.push({ type: 'miss', at: def.id });
    return events;
  }
  game.hits += 1;
  hurt(game, def, f.dmg + (def.ward || 0), att);
  events.push({ type: 'hit', at: def.id, dmg: f.dmg });
  const cls = CLASSES[att.kind];
  if (cls.poison && def.alive) { def.poison = cls.poison; log(game, def.name + ' is burning with cinder poison.'); }
  if (cls.splash) {
    for (const u of game.units.filter((o) => o.alive && o.id !== def.id && dist(o, def) === 1)) {
      hurt(game, u, cls.splash + (u.ward || 0), att, 'splash');
      events.push({ type: 'hit', at: u.id, dmg: cls.splash });
    }
  }
  if (def.alive && f.counter) {
    const croll = Math.floor(game.rng() * 100);
    if (croll < f.counter.hit) {
      log(game, def.name + ' counters ' + att.name + '.');
      hurt(game, att, f.counter.dmg + (att.ward || 0), def, 'counter');
      events.push({ type: 'hit', at: att.id, dmg: f.counter.dmg });
    } else {
      log(game, def.name + ' counters — miss.', 'miss');
      events.push({ type: 'miss', at: att.id });
    }
  }
  return events;
}

export function doHeal(game, healer, target) {
  healer.acted = true;
  const amount = CLASSES[healer.kind].heal;
  target.hp = Math.min(target.maxHp, target.hp + amount);
  log(game, healer.name + ' mends ' + target.name + ' for ' + amount + ' (' + target.hp + '/' + target.maxHp + ').', 'heal');
  return [{ type: 'heal', at: target.id, dmg: amount }];
}

export function healTargets(game, unit) {
  const cls = CLASSES[unit.kind];
  if (!cls.heal) return [];
  return living(game, unit.side).filter((t) => dist(unit, t) <= cls.healRange && t.hp < t.maxHp);
}

// Ability targets depend on the class; null means "fires immediately".
export function abilityTargets(game, unit) {
  if (unit.cd > 0 || unit.acted) return [];
  switch (unit.kind) {
    case 'bow': return living(game, 'enemy').filter((t) => {
      const d = dist(unit, t); return d >= 2 && d <= 4 && !lineBlocked(game, unit, t);
    });
    case 'mage': return living(game, 'enemy').filter((t) => dist(unit, t) === 2);
    default: return null; // blade arc, cleric bell, keeper slam
  }
}

export function doAbility(game, unit, target = null) {
  unit.acted = true;
  unit.cd = CLASSES[unit.kind].ability.cd + 1; // ticks down at activation start
  const events = [{ type: 'ability', from: unit.id }];
  if (unit.kind === 'blade') {
    log(game, unit.name + ' sweeps a Cinder Arc!', 'sys');
    for (const t of living(game, 'enemy').filter((e) => dist(unit, e) === 1)) {
      hurt(game, t, 6 + (t.ward || 0), unit); events.push({ type: 'hit', at: t.id, dmg: 6 });
    }
  } else if (unit.kind === 'bow' && target) {
    log(game, unit.name + ' pins ' + target.name + ' to the ground!', 'sys');
    hurt(game, target, 5 + (target.ward || 0), unit);
    if (target.alive) target.rooted = true;
    events.push({ type: 'hit', at: target.id, dmg: 5 });
  } else if (unit.kind === 'mage' && target) {
    log(game, unit.name + ' detonates a Nova on ' + target.name + '!', 'sys');
    hurt(game, target, 7 + (target.ward || 0), unit);
    events.push({ type: 'hit', at: target.id, dmg: 7 });
    for (const u of game.units.filter((o) => o.alive && o.id !== target.id && dist(o, target) === 1)) {
      hurt(game, u, 4 + (u.ward || 0), unit, 'nova'); events.push({ type: 'hit', at: u.id, dmg: 4 });
    }
  } else if (unit.kind === 'cleric') {
    log(game, unit.name + ' rings the Dawn Bell.', 'sys');
    for (const t of living(game, 'hero')) {
      t.hp = Math.min(t.maxHp, t.hp + 5);
      events.push({ type: 'heal', at: t.id, dmg: 5 });
    }
  } else if (unit.kind === 'keeper') {
    log(game, 'The Ashen Keeper slams the gate!', 'sys');
    for (const t of living(game, 'hero').filter((e) => dist(unit, e) === 1)) {
      hurt(game, t, 5 + (t.ward || 0), unit); events.push({ type: 'hit', at: t.id, dmg: 5 });
    }
  }
  return events;
}

export function endActivation(game) {
  const unit = activeUnit(game);
  if (unit) unit.rooted = false;
  advance(game);
}

function advance(game) {
  if (checkEnd(game)) return;
  if (game.queue[0] === game.activeId) game.queue.shift();
  game.queue = game.queue.filter((id) => {
    const u = game.units.find((o) => o.id === id);
    return u && u.alive;
  });
  if (!game.queue.length) {
    game.round += 1;
    rebuildQueue(game);
    log(game, '— Round ' + game.round + ' —', 'sys');
  }
  game.activeId = game.queue[0];
  beginActivation(game);
  checkEnd(game);
}

function checkEnd(game) {
  if (game.phase !== 'play') return true;
  if (!living(game, 'hero').length) {
    game.phase = 'lost';
    log(game, 'The wardens fall. The emberline stays dark.', 'hurt');
    return true;
  }
  if (!living(game, 'enemy').length) {
    if (game.mapIndex >= MAPS.length - 1) {
      game.phase = 'won';
      log(game, 'The gate opens. The emberline burns again.', 'sys');
    } else {
      game.phase = 'blessing';
      for (const h of game.heroes) {
        if (h.hp > 0) h.hp = Math.min(h.maxHp, h.hp + Math.ceil(h.maxHp / 2));
        else { h.hp = Math.ceil(h.maxHp / 2); } // the fallen are carried east
      }
      log(game, 'Map cleared. The wardens rest, mend, and choose a blessing.', 'sys');
    }
    return true;
  }
  return false;
}

export function blessingChoices(game) {
  const pool = BLESSINGS.filter((b) => !game.blessings.includes(b.id));
  const picks = [];
  const copy = [...pool];
  const want = Math.min(3, copy.length);
  while (picks.length < want) {
    picks.push(copy.splice(Math.floor(game.rng() * copy.length), 1)[0]);
  }
  return picks;
}

export function applyBlessing(game, blessing) {
  game.blessings.push(blessing.id);
  for (const h of game.heroes) {
    if (blessing.id === 'heart') { h.maxHp += 5; h.hp = Math.min(h.maxHp, h.hp + 5); }
    if (blessing.id === 'edge') { h.dmg += 1; h.hit += 4; }
    if (blessing.id === 'stride') h.move += 1;
    if (blessing.id === 'ward') h.ward += 1;
  }
  log(game, 'Blessing taken: ' + blessing.name + '.', 'sys');
  loadMap(game, game.mapIndex + 1);
}

// --- Enemy AI -------------------------------------------------------------
// Score every reachable tile: best attack from there (damage, kills, soft
// targets), plus terrain defence, minus standing in everyone's range.
// Healers on the enemy side do not exist; the Keeper slams when surrounded.
export function aiPlan(game, unit) {
  const tiles = [...moveTiles(game, unit).values()];
  const foes = living(game, 'hero');
  let best = null;
  for (const t of tiles) {
    let score = terrainAt(game, t.x, t.y).def * 1.5;
    if (tileAt(game, t.x, t.y) === '*') score += 2;
    let action = null;
    if (unit.kind === 'keeper' && unit.cd <= 0) {
      const adj = foes.filter((f) => Math.abs(f.x - t.x) + Math.abs(f.y - t.y) === 1);
      if (adj.length >= 2) { score += adj.length * 5; action = { type: 'ability' }; }
    }
    if (!action) {
      for (const foe of foes) {
        if (!canAttackFrom(game, unit, t.x, t.y, foe)) continue;
        const f = forecast(game, unit, foe, t.x, t.y);
        let s = (f.dmg * f.hit) / 100;
        if (f.kill) s += 14;
        if (foe.kind === 'cleric' || foe.kind === 'mage') s += 2.5;
        if (f.counter) s -= (f.counter.dmg * f.counter.hit) / 160;
        if (!action || s > action.score) action = { type: 'attack', targetId: foe.id, score: s };
      }
      if (action) score += action.score;
    }
    if (!action) {
      // No shot from here: close the distance to the nearest warden.
      const nearest = Math.min(...foes.map((f) => Math.abs(f.x - t.x) + Math.abs(f.y - t.y)));
      score -= nearest * 1.6;
      if (unit.range[1] > 1) score -= Math.max(0, 3 - nearest) * 2; // keep range
    }
    // Mild caution: tiles many wardens can strike are worse.
    const danger = foes.filter((f) => canAttackFrom(game, f, f.x, f.y, { ...unit, x: t.x, y: t.y })).length;
    score -= danger * 0.7;
    if (!best || score > best.score) best = { dest: t, action, score };
  }
  return best;
}

export function applyAiPlan(game, unit, plan) {
  const events = [];
  if (plan.dest && (plan.dest.x !== unit.x || plan.dest.y !== unit.y)) doMove(game, unit, plan.dest);
  if (plan.action?.type === 'attack') {
    const target = game.units.find((u) => u.id === plan.action.targetId);
    if (target?.alive) events.push(...doAttack(game, unit, target));
  } else if (plan.action?.type === 'ability') {
    events.push(...doAbility(game, unit));
  } else {
    unit.acted = true;
    log(game, unit.name + ' waits, watching.');
  }
  return events;
}
