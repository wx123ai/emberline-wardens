// Emberline Wardens — input, flow and animation. Mouse and keyboard both
// drive the same commands; enemy activations animate step by step so the
// player can read what happened and why.

import { CLASSES } from './data.js';
import {
  createGame, activeUnit, unitAt, moveTiles, rangeTiles, targetsFrom,
  forecast, doMove, doAttack, doHeal, healTargets, abilityTargets,
  doAbility, endActivation, aiPlan, applyAiPlan, blessingChoices,
  applyBlessing, loadMap, key, dist, log,
} from './state.js';
import { render, banner, floatText } from './render.js';
import { seedFromUrl } from './rng.js';
import { sfx, setMuted, isMuted } from './audio.js';

const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const params = new URLSearchParams(location.search);
const freeze = params.has('freeze');

let game = createGame(seedFromUrl());
let busy = false;
const ui = {
  cursor: { x: 0, y: 0 }, inspect: null, mode: 'idle',
  moveTiles: null, rangeSet: null, pathSet: null,
  targetIds: null, healIds: null, forecast: null, spent: new Set(),
};

function refresh() {
  const active = activeUnit(game);
  ui.moveTiles = null; ui.rangeSet = null; ui.targetIds = null; ui.healIds = null;
  if (game.phase === 'play' && active?.side === 'hero' && !busy) {
    if (!active.moved) ui.moveTiles = moveTiles(game, active);
    if (!active.acted) {
      ui.rangeSet = new Set(rangeTiles(game, active).map((t) => key(t.x, t.y)));
      if (ui.mode === 'attack') ui.targetIds = new Set(targetsFrom(game, active).map((u) => u.id));
      if (ui.mode === 'ability') {
        const ts = abilityTargets(game, active);
        if (ts) ui.targetIds = new Set(ts.map((u) => u.id));
      }
      if (ui.mode === 'heal') ui.healIds = new Set(healTargets(game, active).map((u) => u.id));
    }
  }
  render(game, ui);
  renderActions();
}

function renderActions() {
  const el = $('actions');
  const active = activeUnit(game);
  const mine = game.phase === 'play' && active?.side === 'hero' && !busy;
  if (!mine) {
    el.innerHTML = `<button class="wide" disabled>${game.phase === 'play' ? 'Enemy activation…' : '—'}</button>`;
    return;
  }
  const cls = CLASSES[active.kind];
  const targets = targetsFrom(game, active);
  const heals = healTargets(game, active);
  const abTargets = abilityTargets(game, active);
  const abReady = !active.acted && active.cd <= 0 && (abTargets === null || abTargets.length > 0);
  el.innerHTML = `
    <button id="act-attack" class="${ui.mode === 'attack' ? 'armed' : ''}" ${active.acted || !targets.length ? 'disabled' : ''}>
      ⚔ Attack (${targets.length}) <small>[1]</small></button>
    <button id="act-ability" class="${ui.mode === 'ability' ? 'armed' : ''}" ${abReady ? '' : 'disabled'}
      title="${cls.ability ? cls.ability.desc : ''}">
      ✦ ${cls.ability ? cls.ability.name : 'Ability'}${active.cd > 0 ? ' (' + active.cd + ')' : ''} <small>[2]</small></button>
    <button id="act-heal" class="${ui.mode === 'heal' ? 'armed' : ''}" ${active.acted || !heals.length ? 'disabled' : ''}>
      ✚ Heal (${heals.length}) <small>[3]</small></button>
    <button id="act-wait" ${active.acted ? 'disabled' : ''}>⏸ Wait <small>[4]</small></button>
    <button id="act-end" class="wide primary">End ${active.name}'s activation ▶ <small>[E]</small></button>`;
  $('act-attack').onclick = () => setMode(ui.mode === 'attack' ? 'idle' : 'attack');
  $('act-ability').onclick = () => useAbilityButton();
  $('act-heal').onclick = () => setMode(ui.mode === 'heal' ? 'idle' : 'heal');
  $('act-wait').onclick = () => { active.acted = true; log(game, active.name + ' waits.'); afterHeroAction(); };
  $('act-end').onclick = () => finishActivation();
}

function setMode(mode) {
  ui.mode = mode;
  ui.forecast = null;
  sfx.select();
  refresh();
}

function useAbilityButton() {
  const active = activeUnit(game);
  const ts = abilityTargets(game, active);
  if (ts === null) {
    // Instant ability (arc / bell): confirm through the forecast panel.
    ui.forecast = {
      att: active, def: active, verb: 'uses ' + CLASSES[active.kind].ability.name,
      f: { dmg: 0, hit: 100, kill: false, counter: null }, action: { type: 'ability' },
    };
    ui.mode = 'ability';
    refresh();
  } else {
    setMode(ui.mode === 'ability' ? 'idle' : 'ability');
  }
}

function showFloats(events) {
  for (const e of events) {
    const u = game.units.find((o) => o.id === e.at);
    if (!u) continue;
    if (e.type === 'hit') { floatText(u.x, u.y, '−' + e.dmg); sfx.hit(); if (!u.alive) sfx.die(); }
    if (e.type === 'miss') { floatText(u.x, u.y, 'MISS', 'miss'); sfx.miss(); }
    if (e.type === 'heal') { floatText(u.x, u.y, '+' + e.dmg, 'heal'); sfx.heal(); }
  }
}

async function afterHeroAction() {
  ui.mode = 'idle'; ui.forecast = null;
  refresh();
  if (game.phase !== 'play') return showPhaseOverlay();
  const active = activeUnit(game);
  if (active.moved && active.acted) {
    await sleep(freeze ? 0 : 420);
    finishActivation();
  }
}

async function finishActivation() {
  if (busy || game.phase !== 'play') return;
  const active = activeUnit(game);
  if (active?.side === 'hero') ui.spent.add(active.id);
  endActivation(game);
  ui.mode = 'idle'; ui.forecast = null; ui.inspect = null;
  refresh();
  await runEnemyTurns();
}

async function runEnemyTurns() {
  if (game.phase !== 'play') return showPhaseOverlay();
  let active = activeUnit(game);
  if (active?.side === 'hero') {
    ui.cursor = { x: active.x, y: active.y };
    ui.inspect = active;
    if (!ui.spent.has(active.id)) { /* fresh warden */ }
    sfx.turn();
    refresh();
    return;
  }
  busy = true;
  refresh();
  while (game.phase === 'play' && activeUnit(game)?.side === 'enemy') {
    const unit = activeUnit(game);
    ui.inspect = unit;
    ui.cursor = { x: unit.x, y: unit.y };
    banner(unit.name, freeze ? 0 : 650);
    refresh();
    await sleep(freeze ? 0 : 480);
    const plan = aiPlan(game, unit);
    if (plan.dest && plan.dest.path.length && !freeze) {
      const start = { x: unit.x, y: unit.y };
      for (const step of plan.dest.path) {
        unit.x = step.x; unit.y = step.y;
        sfx.move();
        refresh();
        await sleep(150);
      }
      unit.x = start.x; unit.y = start.y; // applyAiPlan re-does the move + log
    }
    const events = applyAiPlan(game, unit, plan);
    showFloats(events);
    refresh();
    await sleep(freeze ? 0 : 620);
    endActivation(game);
    refresh();
  }
  busy = false;
  if (game.phase !== 'play') return showPhaseOverlay();
  const hero = activeUnit(game);
  if (hero) { ui.cursor = { x: hero.x, y: hero.y }; ui.inspect = hero; }
  // A new round clears the spent shading.
  if (game.queue.length >= game.units.filter((u) => u.alive).length - 0) ui.spent.clear();
  sfx.turn();
  refresh();
}

function confirmForecast() {
  const fc = ui.forecast;
  if (!fc) return false;
  const active = activeUnit(game);
  let events = [];
  if (fc.action.type === 'attack') events = doAttack(game, active, fc.def);
  if (fc.action.type === 'heal') events = doHeal(game, active, fc.def);
  if (fc.action.type === 'ability') { events = doAbility(game, active, fc.action.target || null); sfx.ability(); }
  showFloats(events);
  afterHeroAction();
  return true;
}

function clickTile(x, y) {
  if (busy || game.phase !== 'play') return;
  const active = activeUnit(game);
  if (active?.side !== 'hero') return;
  ui.cursor = { x, y };
  const clicked = unitAt(game, x, y);

  // Confirming a forecast by clicking the same target again.
  if (ui.forecast && clicked && clicked.id === ui.forecast.def.id && ui.forecast.action.type !== 'ability') {
    return confirmForecast();
  }
  if (ui.forecast?.action.type === 'ability' && !ui.forecast.action.target) {
    return confirmForecast();
  }

  if (clicked && ui.mode === 'attack' && clicked.side === 'enemy' && !active.acted) {
    if (targetsFrom(game, active).some((t) => t.id === clicked.id)) {
      ui.forecast = { att: active, def: clicked, f: forecast(game, active, clicked), action: { type: 'attack' } };
      ui.inspect = clicked;
      return refresh();
    }
  }
  if (clicked && ui.mode === 'ability' && clicked.side === 'enemy' && !active.acted) {
    const ts = abilityTargets(game, active) || [];
    if (ts.some((t) => t.id === clicked.id)) {
      const dmg = active.kind === 'bow' ? 5 : 7;
      ui.forecast = {
        att: active, def: clicked, verb: 'uses ' + CLASSES[active.kind].ability.name + ' on',
        f: { dmg, hit: 100, kill: dmg >= clicked.hp, counter: null },
        action: { type: 'ability', target: clicked },
      };
      ui.inspect = clicked;
      return refresh();
    }
  }
  if (clicked && ui.mode === 'heal' && clicked.side === 'hero' && !active.acted) {
    if (healTargets(game, active).some((t) => t.id === clicked.id)) {
      ui.forecast = {
        att: active, def: clicked, verb: 'mends',
        f: { dmg: CLASSES[active.kind].heal, hit: 100, kill: false, counter: null },
        action: { type: 'heal' },
      };
      ui.inspect = clicked;
      return refresh();
    }
  }
  // Direct click on a strikeable enemy arms the attack forecast too.
  if (clicked && clicked.side === 'enemy' && !active.acted && ui.mode === 'idle') {
    if (targetsFrom(game, active).some((t) => t.id === clicked.id)) {
      ui.mode = 'attack';
      ui.forecast = { att: active, def: clicked, f: forecast(game, active, clicked), action: { type: 'attack' } };
      ui.inspect = clicked;
      return refresh();
    }
  }
  // Movement.
  if (!active.moved && ui.moveTiles?.has(key(x, y)) && !(x === active.x && y === active.y)) {
    const dest = ui.moveTiles.get(key(x, y));
    animateHeroMove(active, dest);
    return;
  }
  if (clicked) { ui.inspect = clicked; sfx.select(); }
  ui.forecast = null;
  refresh();
}

async function animateHeroMove(unit, dest) {
  busy = true;
  const start = { x: unit.x, y: unit.y };
  if (!freeze) {
    for (const step of dest.path) {
      unit.x = step.x; unit.y = step.y;
      sfx.move();
      refresh();
      await sleep(130);
    }
  }
  unit.x = start.x; unit.y = start.y;
  doMove(game, unit, dest);
  busy = false;
  ui.cursor = { x: unit.x, y: unit.y };
  ui.inspect = unit;
  // If enemies are now in range, arm attack mode so the next click strikes.
  if (!unit.acted && targetsFrom(game, unit).length) ui.mode = 'attack';
  refresh();
  if (unit.moved && unit.acted) afterHeroAction();
}

function showPhaseOverlay() {
  refresh();
  const el = $('overlay');
  if (game.phase === 'blessing') {
    const choices = blessingChoices(game);
    el.innerHTML = `<div class="panel"><h2>🔥 Map cleared</h2>
      <p>The wardens rest by the ember shrine and mend half their wounds.
      Choose one blessing for the road east — it lasts the whole campaign.</p>
      <div class="cards">${choices.map((b, i) => `
        <button class="blessing" data-i="${i}"><h3>${b.name}</h3><p>${b.desc}</p></button>`).join('')}
      </div><p>Next: ${game.mapIndex === 0 ? 'Map 2 of 3 — Pine Hollow' : "Map 3 of 3 — The Keeper's Gate, where the map ends"}.</p></div>`;
    el.hidden = false;
    el.querySelectorAll('.blessing').forEach((btn) => {
      btn.onclick = async () => {
        el.hidden = true;
        ui.spent.clear();
        applyBlessing(game, choices[Number(btn.dataset.i)]);
        sfx.heal();
        refresh();
        await runEnemyTurns();
      };
    });
    return;
  }
  if (game.phase === 'won' || game.phase === 'lost') {
    const won = game.phase === 'won';
    if (won) sfx.win(); else sfx.lose();
    el.innerHTML = `<div class="panel"><h2>${won ? '🔥 The emberline burns again' : '🌑 The line goes dark'}</h2>
      <p>${won
        ? 'The Ashen Keeper is ash once more, the gate stands open, and four wardens walk home by emberlight. Campaign complete — all 3 maps cleared.'
        : 'Every warden has fallen. The ford, the hollow and the gate keep their dark — this time.'}</p>
      <p>Enemies defeated: <b>${game.kills}</b> · Strikes landed: <b>${game.hits}/${game.shots}</b> ·
      Blessings: <b>${game.blessings.length ? game.blessings.join(', ') : 'none'}</b> · Seed ${game.seed}</p>
      <button class="primary" id="ov-restart">↺ Play again (new seed)</button></div>`;
    el.hidden = false;
    $('ov-restart').onclick = () => restart(Math.floor(Math.random() * 1e9));
  }
}

function showHelp() {
  const el = $('overlay');
  el.innerHTML = `<div class="panel"><h2>How to play</h2>
    <p><b>Goal.</b> Lead four wardens east across <b>3 maps</b> and defeat the Ashen Keeper
    at the gate. Clear a map, choose a blessing, advance. Lose every warden and the line goes dark.</p>
    <p><b>Turn order.</b> Units activate one at a time in <b>speed order</b> — the bar at the top
    always shows who is next. On an activation a unit may <b>move once and act once</b>, in either order.</p>
    <p><b>Moving &amp; striking.</b> Blue tiles are reachable (forest and hills cost 2, rivers and rocks
    block). Red hatch is weapon range. Click a glowing enemy to see the <b>forecast</b> — damage, hit
    chance, kill, and the counter you would take — then click again to confirm.</p>
    <p><b>Terrain.</b> Forest +2 defence and −15% to be hit · hill +1 defence and ranged units +1 range,
    +2 damage · rock blocks shots · ember shrine mends 4 at activation start.</p>
    <p><b>Wardens.</b> Wren the Bladewarden (Cinder Arc), Pip the Longbow (Pinning Shot roots),
    Sable the Embermage (splash damage, Nova), June the Lantern Cleric (heals 10, Dawn Bell).
    Abilities cool down over activations — the card shows when they are ready.</p>
    <p><b>Keys.</b> Arrows/WASD move the cursor, Enter/Space confirms, Tab jumps the cursor to the
    next enemy, 1 attack · 2 ability · 3 heal · 4 wait, E ends the activation, Esc cancels,
    H help, M mute, R restart. Add <b>?seed=123</b> to the address to replay a run exactly.</p>
    <button class="primary" id="ov-close">Back to the battle</button></div>`;
  el.hidden = false;
  $('ov-close').onclick = () => { el.hidden = true; };
}

function restart(seed) {
  game = createGame(seed);
  ui.spent.clear(); ui.mode = 'idle'; ui.forecast = null; ui.inspect = null;
  $('overlay').hidden = true;
  const active = activeUnit(game);
  ui.cursor = { x: active.x, y: active.y };
  ui.inspect = active;
  refresh();
  runEnemyTurns();
}

// --- Screenshot scenes: real game states, staged deterministically. ------
function stageShot(name) {
  const byName = (n) => game.units.find((u) => u.name === n);
  if (name === 'cover') {
    // Mid-ford: Pip on the shrine with a husk in range, forecast open,
    // move tiles and weapon range both on the board.
    const pip = byName('Pip'), wren = byName('Wren'), sable = byName('Sable'), june = byName('June');
    Object.assign(pip, { x: 5, y: 4 }); Object.assign(wren, { x: 4, y: 4 });
    Object.assign(sable, { x: 3, y: 5 }); Object.assign(june, { x: 3, y: 4 });
    const husk = game.units.find((u) => u.kind === 'husk');
    Object.assign(husk, { x: 7, y: 3, hp: 9 });
    game.activeId = pip.id;
    game.queue = [pip.id, ...game.queue.filter((id) => id !== pip.id)];
    ui.mode = 'attack';
    ui.forecast = { att: pip, def: husk, f: forecast(game, pip, husk), action: { type: 'attack' } };
    ui.inspect = pip; ui.cursor = { x: husk.x, y: husk.y };
    log(game, 'Pip draws on the Ash Husk across the ford.', 'sys');
  } else if (name === 'nova') {
    loadMap(game, 1);
    const sable = byName('Sable'), wren = byName('Wren'), pip = byName('Pip'), june = byName('June');
    Object.assign(sable, { x: 5, y: 4 }); Object.assign(wren, { x: 4, y: 4 });
    Object.assign(pip, { x: 3, y: 3 }); Object.assign(june, { x: 4, y: 5 });
    const brute = game.units.find((u) => u.kind === 'brute');
    Object.assign(brute, { x: 7, y: 4, hp: 22 });
    const husk = game.units.find((u) => u.kind === 'husk');
    Object.assign(husk, { x: 7, y: 3, hp: 8 });
    game.activeId = sable.id;
    game.queue = [sable.id, ...game.queue.filter((id) => id !== sable.id)];
    ui.mode = 'ability';
    ui.forecast = {
      att: sable, def: brute, verb: 'uses Nova on',
      f: { dmg: 7, hit: 100, kill: false, counter: null },
      action: { type: 'ability', target: brute },
    };
    ui.inspect = sable; ui.cursor = { x: brute.x, y: brute.y };
    log(game, 'Sable gathers the ember for a Nova.', 'sys');
  } else if (name === 'boss') {
    loadMap(game, 2);
    const wren = byName('Wren'), pip = byName('Pip'), sable = byName('Sable'), june = byName('June');
    Object.assign(wren, { x: 6, y: 3 }); Object.assign(pip, { x: 4, y: 2 });
    Object.assign(sable, { x: 4, y: 5 }); Object.assign(june, { x: 5, y: 4 });
    const keeper = game.units.find((u) => u.kind === 'keeper');
    Object.assign(keeper, { hp: 31 });
    game.activeId = wren.id;
    game.queue = [wren.id, ...game.queue.filter((id) => id !== wren.id)];
    ui.inspect = keeper; ui.cursor = { x: keeper.x, y: keeper.y };
    log(game, 'The Ashen Keeper rises at the gate.', 'sys');
  } else if (name === 'blessing') {
    game.phase = 'blessing';
    showPhaseOverlay();
    return;
  }
  refresh();
}

// --- Wiring ----------------------------------------------------------------
$('board').addEventListener('click', (e) => {
  const tile = e.target.closest('.tile');
  if (tile) clickTile(Number(tile.dataset.x), Number(tile.dataset.y));
});
$('board').addEventListener('mousemove', (e) => {
  const tile = e.target.closest('.tile');
  if (!tile) return;
  const x = Number(tile.dataset.x), y = Number(tile.dataset.y);
  const u = unitAt(game, x, y);
  if (u && u !== ui.inspect && !ui.forecast) { ui.inspect = u; refresh(); }
  const active = activeUnit(game);
  if (active?.side === 'hero' && !active.moved && ui.moveTiles?.has(key(x, y))) {
    const path = ui.moveTiles.get(key(x, y)).path;
    const set = new Set(path.map((p) => key(p.x, p.y)));
    if ([...set].join() !== [...(ui.pathSet || [])].join()) { ui.pathSet = set; refresh(); }
  } else if (ui.pathSet) { ui.pathSet = null; refresh(); }
});
$('btn-help').onclick = showHelp;
$('btn-restart').onclick = () => restart(Math.floor(Math.random() * 1e9));
$('btn-sound').onclick = () => {
  setMuted(!isMuted());
  $('btn-sound').textContent = isMuted() ? '♪ Off' : '♪ On';
};

document.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (!$('overlay').hidden) {
    if (k === 'escape' || k === 'enter') $('overlay').hidden = true;
    return;
  }
  const moves = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
  if (moves[k]) {
    e.preventDefault();
    ui.cursor.x = Math.max(0, Math.min(10, ui.cursor.x + moves[k][0]));
    ui.cursor.y = Math.max(0, Math.min(7, ui.cursor.y + moves[k][1]));
    const u = unitAt(game, ui.cursor.x, ui.cursor.y);
    if (u) ui.inspect = u;
    refresh();
  } else if (k === 'enter' || k === ' ') {
    e.preventDefault();
    if (ui.forecast) confirmForecast();
    else clickTile(ui.cursor.x, ui.cursor.y);
  } else if (k === 'escape') { ui.forecast = null; ui.mode = 'idle'; refresh(); }
  else if (k === 'tab') {
    e.preventDefault();
    const foes = game.units.filter((u) => u.alive && u.side === 'enemy');
    if (foes.length) {
      const i = foes.findIndex((f) => f.x === ui.cursor.x && f.y === ui.cursor.y);
      const next = foes[(i + 1) % foes.length];
      ui.cursor = { x: next.x, y: next.y }; ui.inspect = next; refresh();
    }
  }
  else if (k === '1') setMode('attack');
  else if (k === '2') useAbilityButton();
  else if (k === '3') setMode('heal');
  else if (k === '4') { const a = activeUnit(game); if (a?.side === 'hero' && !busy) { a.acted = true; log(game, a.name + ' waits.'); afterHeroAction(); } }
  else if (k === 'e') finishActivation();
  else if (k === 'h') showHelp();
  else if (k === 'm') $('btn-sound').click();
  else if (k === 'r') restart(Math.floor(Math.random() * 1e9));
});

// Boot: first screen is the battle itself, fastest warden selected with
// move tiles and weapon range already drawn.
const shot = params.get('shot');
if (shot) {
  stageShot(shot);
} else {
  const active = activeUnit(game);
  ui.cursor = { x: active.x, y: active.y };
  ui.inspect = active;
  refresh();
  runEnemyTurns();
}
