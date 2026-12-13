// Emberline Wardens — static data: unit classes, terrain, the three maps,
// blessings. Everything the rules in state.js need, nothing they do not.

export const W = 11;
export const H = 8;

// Terrain legend for the map strings below.
//   . plain   f forest   ^ hill   ~ water   # rock   * ember shrine
export const TERRAIN = {
  '.': { name: 'Plain', cost: 1, def: 0, note: 'Open ground.' },
  f: { name: 'Pine forest', cost: 2, def: 2, dodge: 15, note: 'Costs 2 to enter. +2 defence, attackers −15% to hit.' },
  '^': { name: 'Hill', cost: 2, def: 1, note: 'Costs 2 to enter. +1 defence; ranged units +1 range and +2 damage from here.' },
  '~': { name: 'River', cost: Infinity, def: 0, note: 'Impassable — except to things that fly.' },
  '#': { name: 'Rock', cost: Infinity, def: 0, blocks: true, note: 'Impassable, and blocks ranged shots.' },
  '*': { name: 'Ember shrine', cost: 1, def: 1, heal: 4, note: 'Start your activation here to mend 4 HP. +1 defence.' },
};

export const CLASSES = {
  blade: {
    name: 'Bladewarden', glyph: '⚔', hp: 30, move: 4, range: [1, 1], dmg: 10, hit: 92, speed: 7,
    ability: { name: 'Cinder Arc', cd: 3, desc: 'Hit every adjacent enemy for 6. Cannot miss.' },
    blurb: 'Front line. Holds the ford so others do not have to.',
  },
  bow: {
    name: 'Longbow', glyph: '➶', hp: 21, move: 4, range: [2, 3], dmg: 8, hit: 88, speed: 9,
    ability: { name: 'Pinning Shot', cd: 3, desc: 'Range 2–4 shot for 5 that roots: the target cannot move next activation.' },
    blurb: 'Shoots over the river. Fragile up close — minimum range 2.',
  },
  mage: {
    name: 'Embermage', glyph: '✦', hp: 19, move: 3, range: [2, 2], dmg: 9, hit: 84, speed: 6, splash: 2,
    ability: { name: 'Nova', cd: 4, desc: 'Range 2 blast: 7 to the target and 4 to everything beside it, friend or foe.' },
    blurb: 'Every hit splashes 2 onto neighbours. Mind your own line.',
  },
  cleric: {
    name: 'Lantern Cleric', glyph: '✚', hp: 23, move: 4, range: [1, 1], dmg: 5, hit: 90, speed: 8, heal: 10, healRange: 2,
    ability: { name: 'Dawn Bell', cd: 4, desc: 'Ring the bell: every living ally mends 5 HP.' },
    blurb: 'Heals 10 at range 2 instead of attacking. Keep her standing.',
  },
  husk: {
    name: 'Ash Husk', glyph: '♟', hp: 13, move: 3, range: [1, 1], dmg: 5, hit: 82, speed: 5,
    blurb: 'What the fire left walking.',
  },
  spitter: {
    name: 'Cinder Spitter', glyph: '♜', hp: 11, move: 3, range: [2, 3], dmg: 4, hit: 80, speed: 6, poison: 2,
    blurb: 'Its spit keeps burning: 2 poison at your activation start.',
  },
  brute: {
    name: 'Slag Brute', glyph: '♞', hp: 28, move: 3, range: [1, 1], dmg: 9, hit: 78, speed: 4,
    blurb: 'Slow, enormous, and very sure of itself.',
  },
  wraith: {
    name: 'Tide Wraith', glyph: '♝', hp: 14, move: 5, range: [1, 1], dmg: 6, hit: 86, speed: 10, fly: true,
    blurb: 'Flies over river and rock. Goes for whoever is softest.',
  },
  keeper: {
    name: 'The Ashen Keeper', glyph: '♛', hp: 42, move: 3, range: [1, 2], dmg: 10, hit: 85, speed: 6,
    ability: { name: 'Gate Slam', cd: 3, desc: 'Slams the ground: 5 to every adjacent warden.' },
    blurb: 'It keeps the gate shut. You are here to open it.',
  },
};

export const HEROES = [
  { kind: 'blade', name: 'Wren' },
  { kind: 'bow', name: 'Pip' },
  { kind: 'mage', name: 'Sable' },
  { kind: 'cleric', name: 'June' },
];

// Three maps, west to east. The campaign ends at the Keeper's gate:
// clear map 3 and the emberline is lit again.
export const MAPS = [
  {
    name: 'Map 1 of 3 — Ember Ford',
    objective: 'Defeat all 5 enemies. The river is crossable only at the ford.',
    rows: [
      '..f....f...',
      '....~~..f..',
      '.f..~~.....',
      '.....~..#..',
      '.....*.....',
      '.^...~..f..',
      '....~~.....',
      '..f.~~..^..',
    ],
    heroes: [[1, 3], [0, 2], [0, 5], [1, 5]],
    enemies: [
      ['husk', 7, 3], ['husk', 8, 5], ['spitter', 9, 2], ['husk', 6, 6], ['spitter', 10, 4],
    ],
  },
  {
    name: 'Map 2 of 3 — Pine Hollow',
    objective: 'Defeat all 7 enemies. Wraiths fly the river; forests blunt their claws.',
    rows: [
      '.ff...#..f.',
      'f....~~....',
      '...f.~~.^..',
      '.#....~....',
      '....f.*.f..',
      '.^....~....',
      '....f~~..#.',
      '..f...~~.f.',
    ],
    heroes: [[1, 3], [0, 2], [0, 5], [1, 5]],
    enemies: [
      ['husk', 7, 2], ['wraith', 8, 4], ['spitter', 10, 1], ['brute', 8, 6],
      ['husk', 6, 5], ['wraith', 9, 7], ['spitter', 10, 5],
    ],
  },
  {
    name: "Map 3 of 3 — The Keeper's Gate",
    objective: 'Defeat the Ashen Keeper and its guard. This is where the map ends.',
    rows: [
      '..f..##..f.',
      '....f....^.',
      '.^......f..',
      '.....*.....',
      '...f....#..',
      '.f....^....',
      '....##..f..',
      '..f......^.',
    ],
    heroes: [[1, 3], [0, 2], [0, 5], [1, 5]],
    enemies: [
      ['keeper', 9, 3], ['brute', 8, 5], ['wraith', 8, 1], ['spitter', 10, 6], ['husk', 7, 3],
    ],
  },
];

export const BLESSINGS = [
  { id: 'heart', name: 'Ember Heart', desc: 'Every warden +5 max HP and mends 5 more.' },
  { id: 'edge', name: 'Keen Edge', desc: 'Every warden +1 damage, +4% to hit.' },
  { id: 'stride', name: 'Long Stride', desc: 'Every warden +1 move. The line advances faster.' },
  { id: 'ward', name: 'Ash Ward', desc: 'Every warden takes 1 less damage from every hit.' },
];
