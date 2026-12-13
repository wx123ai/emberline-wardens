// Rendering: board grid with move/range overlays, turn-order bar, unit
// card, forecast panel and battle log. Rebuilt from state each frame;
// the board is 88 tiles, so full redraws are cheap and never stale.

import { W, H, CLASSES } from './data.js';
import {
  mapOf, tileAt, terrainAt, unitAt, activeUnit, upcoming, key, dist,
} from './state.js';
import { ART, TILE_ART } from './art.js';

const $ = (id) => document.getElementById(id);
const TILE_CLASS = { '.': 't-plain', f: 't-f', '^': 't-hill', '~': 't-water', '#': 't-rock', '*': 't-shrine' };

export function render(game, ui) {
  const map = mapOf(game);
  $('objective').textContent = map.name + ' — ' + map.objective;
  $('round-label').textContent = '· Round ' + game.round;
  renderOrder(game);
  renderBoard(game, ui);
  renderCard(game, ui);
  renderForecast(game, ui);
  renderLog(game);
}

function renderOrder(game) {
  const el = $('turn-order');
  el.innerHTML = upcoming(game, 9).map((u, i) => `
    <div class="chip ${u.side} ${i === 0 ? 'now' : ''}" title="${u.name} — ${CLASSES[u.kind].name}, speed ${u.speed}">
      ${i === 0 ? '<span class="arrow">▼</span>' : ''}
      ${ART[u.kind]()}
      <div class="nm">${u.name}</div>
      <div class="hp">♥ ${u.hp}/${u.maxHp}</div>
    </div>`).join('');
}

function renderBoard(game, ui) {
  const board = $('board');
  const active = activeUnit(game);
  let html = '';
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const t = tileAt(game, x, y);
      const classes = ['tile', TILE_CLASS[t]];
      if ((x + y) % 2) classes.push('alt');
      if (ui.moveTiles?.has(key(x, y))) classes.push('can-move');
      if (ui.rangeSet?.has(key(x, y))) classes.push('in-range');
      if (ui.pathSet?.has(key(x, y))) classes.push('path');
      if (ui.cursor.x === x && ui.cursor.y === y) classes.push('cursor');
      const u = unitAt(game, x, y);
      html += `<div class="${classes.join(' ')}" data-x="${x}" data-y="${y}" role="gridcell"
        title="${terrainAt(game, x, y).name} — ${terrainAt(game, x, y).note}">`;
      if (TILE_ART[t]) html += `<div class="tart">${TILE_ART[t]}</div>`;
      if (u) {
        const uc = ['unit', u.side];
        if (active && u.id === active.id) uc.push('active');
        if (u.side === 'hero' && game.queue.indexOf(u.id) > 0 && ui.spent?.has(u.id)) uc.push('spent');
        if (ui.targetIds?.has(u.id)) uc.push('targetable');
        if (ui.healIds?.has(u.id)) uc.push('healable');
        const pct = Math.max(0, Math.round((u.hp / u.maxHp) * 100));
        html += `<div class="${uc.join(' ')}" data-unit="${u.id}">
          ${ART[u.kind]()}
          <div class="hpbar"><i style="width:${pct}%"></i></div>
          <div class="plate">${u.name} ${u.hp}</div>
        </div>`;
      }
      html += '</div>';
    }
  }
  board.innerHTML = html;
}

function statusText(u) {
  const bits = [];
  if (u.rooted) bits.push('🌱 rooted — cannot move');
  if (u.poison) bits.push('☠ poisoned ' + u.poison);
  if (u.cd > 0) bits.push('⏳ ability in ' + u.cd);
  if (u.ward) bits.push('🛡 ward −' + u.ward + ' damage taken');
  return bits.join(' · ');
}

function renderCard(game, ui) {
  const u = ui.inspect || activeUnit(game);
  const el = $('unit-card');
  if (!u) { el.innerHTML = ''; return; }
  const cls = CLASSES[u.kind];
  const range = u.range[0] === u.range[1] ? u.range[0] : u.range[0] + '–' + u.range[1];
  const terrain = terrainAt(game, u.x, u.y);
  el.innerHTML = `
    <div class="head">${ART[u.kind]()}
      <div><h2>${u.name}</h2><div class="cls">${cls.glyph} ${cls.name} · ${u.side === 'hero' ? 'Warden' : 'Enemy'} · on ${terrain.name}</div></div>
    </div>
    <div class="stats">
      <div><b>${u.hp}/${u.maxHp}</b><span>HEALTH</span></div>
      <div><b>${u.move}</b><span>MOVE</span></div>
      <div><b>${range}</b><span>RANGE</span></div>
      <div><b>${u.dmg}</b><span>DAMAGE</span></div>
      <div><b>${u.hit}%</b><span>TO HIT</span></div>
      <div><b>${u.speed}</b><span>SPEED</span></div>
      <div><b>${terrain.def ? '+' + terrain.def : '—'}</b><span>TERRAIN DEF</span></div>
      <div><b>${cls.ability ? (u.cd > 0 ? u.cd + ' turns' : 'READY') : '—'}</b><span>${cls.ability ? cls.ability.name.toUpperCase() : 'ABILITY'}</span></div>
    </div>
    ${statusText(u) ? `<div class="status-line">${statusText(u)}</div>` : ''}
    <p class="blurb">${cls.blurb}${cls.ability ? ' <b>' + cls.ability.name + ':</b> ' + cls.ability.desc : ''}</p>`;
}

function renderForecast(game, ui) {
  const el = $('forecast');
  if (ui.forecast) {
    const { att, def, f, verb } = ui.forecast;
    el.innerHTML = `<h3>FORECAST</h3>
      <b>${att.name}</b> ${verb || 'strikes'} <b>${def.name}</b>:
      <b>${f.dmg} damage</b> at <b>${f.hit}%</b> to hit
      ${f.kill ? '<span class="kill">— a killing blow!</span>' : `(${def.hp} → ${Math.max(0, def.hp - f.dmg)} HP)`}
      ${f.counter ? `<br>Counter: ${f.counter.dmg} damage at ${f.counter.hit}% if ${def.name} survives.` : '<br>No counter possible.'}
      <br><span style="color:#d8bd8a">Click again / Enter to confirm, Esc to cancel.</span>`;
    return;
  }
  const active = activeUnit(game);
  if (game.phase === 'play' && active?.side === 'hero') {
    const foes = game.units.filter((u) => u.alive && u.side === 'enemy').length;
    el.innerHTML = `<h3>${active.name.toUpperCase()}'S ACTIVATION</h3>
      ${active.moved ? 'Moved ✓' : 'Blue tiles: move (costs terrain)'} ·
      ${active.acted ? 'Acted ✓' : 'red hatch: weapon range — click a glowing enemy to strike'}
      <br>${foes} ${foes === 1 ? 'enemy' : 'enemies'} left on this map. Hover any unit to inspect it.`;
  } else if (game.phase === 'play') {
    el.innerHTML = `<h3>ENEMY ACTIVATION</h3>${active ? active.name + ' is moving…' : ''}`;
  } else {
    el.innerHTML = `<h3>CAMPAIGN</h3>${game.kills} enemies defeated · ${game.hits}/${game.shots} strikes landed.`;
  }
}

function renderLog(game) {
  const el = $('log');
  el.innerHTML = game.log.slice(-30).map((l) =>
    `<div class="${l.cls}">${l.text}</div>`).join('');
  el.scrollTop = el.scrollHeight;
}

export function banner(text, ms = 1100) {
  const el = $('banner');
  el.textContent = text;
  el.style.display = 'flex';
  clearTimeout(banner.t);
  banner.t = setTimeout(() => { el.style.display = 'none'; }, ms);
}

export function floatText(x, y, text, cls = '') {
  const tile = document.querySelector(`.tile[data-x="${x}"][data-y="${y}"]`);
  if (!tile) return;
  const s = document.createElement('span');
  s.className = 'float ' + cls;
  s.textContent = text;
  tile.appendChild(s);
  setTimeout(() => s.remove(), 1050);
}
