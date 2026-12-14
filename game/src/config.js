// Lanternfall Tactics — static data: maps, terrain rules and unit rosters.
const COLS = 10;
const ROWS = 7;
const TILE = 76;

const TERRAIN = {
  '.': { name: 'Meadow', cost: 1, def: 0, atk: 0 },
  F: { name: 'Lanternwood', cost: 2, def: 2, atk: 0 },
  H: { name: 'Signal Hill', cost: 2, def: 0, atk: 2 },
  R: { name: 'Old Ruin', cost: 1, def: 1, atk: 0 },
  '~': { name: 'River', cost: 99, def: 0, atk: 0 },
  B: { name: 'Stone Bridge', cost: 1, def: 0, atk: 0 },
};

const MAPS = [
  {
    name: 'Ember Ford',
    rows: [
      '..F..~..F.',
      '.R...~.H..',
      '....FB....',
      '.H...~..R.',
      '...F.B.F..',
      '..R..~....',
      '.F...~.H..',
    ],
    allies: [[1, 1], [1, 3], [0, 5], [2, 6]],
    enemies: [[8, 0], [9, 2], [8, 3], [9, 5], [7, 6]],
  },
  {
    name: 'Thorn Hollow',
    rows: [
      '.FF....FF.',
      '.F.R..R.F.',
      '....HH....',
      '.R..FF..R.',
      '....HH....',
      '.F.R..R.F.',
      '.FF....FF.',
    ],
    allies: [[0, 2], [1, 3], [0, 4], [1, 5]],
    enemies: [[9, 1], [8, 2], [9, 3], [8, 4], [9, 5]],
  },
  {
    name: 'Sunken Court',
    rows: [
      '..~....~..',
      '.R~.HH.~R.',
      '...B..B...',
      '.F..RR..F.',
      '...B..B...',
      '.R~.HH.~R.',
      '..~....~..',
    ],
    allies: [[1, 1], [0, 3], [1, 5], [2, 3]],
    enemies: [[8, 1], [9, 3], [8, 5], [7, 3], [8, 3]],
  },
];

// speed decides the interleaved activation order shown in the turn-order rail.
const ALLY_TEMPLATES = [
  { key: 'knight', name: 'Bram', role: 'Lantern Knight', hp: 36, atk: 10, def: 3, move: 4, range: 1, speed: 6, color: '#3f8cff', accent: '#ffd98a', glyph: '⚔', skill: 'Shieldwall Slash' },
  { key: 'archer', name: 'Sella', role: 'Thorn Archer', hp: 25, atk: 8, def: 1, move: 4, range: 3, speed: 9, color: '#39c978', accent: '#eaffb0', glyph: '➶', skill: 'Longshot (range 3)' },
  { key: 'mage', name: 'Ivo', role: 'Ember Mage', hp: 23, atk: 9, def: 0, move: 3, range: 2, speed: 7, color: '#a05cff', accent: '#ffb35c', glyph: '✦', skill: 'Ember Burst (splash)' },
  { key: 'cleric', name: 'Mira', role: 'Dawn Cleric', hp: 27, atk: 6, def: 1, move: 4, range: 2, speed: 8, color: '#f2c94c', accent: '#ffffff', glyph: '✚', skill: 'Lantern Mend (heal 11)' },
];

const ENEMY_TEMPLATES = [
  { key: 'raider', name: 'Kett', role: 'Gloom Raider', hp: 26, atk: 8, def: 1, move: 4, range: 1, speed: 8, color: '#8e2f45', accent: '#d8d8ff', glyph: '†', skill: 'Rusty Hook' },
  { key: 'archer', name: 'Vex', role: 'Thorn Sniper', hp: 22, atk: 7, def: 0, move: 4, range: 3, speed: 9, color: '#5d2a6e', accent: '#9df2c0', glyph: '➶', skill: 'Gloom Arrow (range 3)' },
  { key: 'mage', name: 'Sable', role: 'Hex Acolyte', hp: 21, atk: 8, def: 0, move: 3, range: 2, speed: 7, color: '#27356e', accent: '#7ee7ff', glyph: '☾', skill: 'Hex Burst (splash)' },
  { key: 'raider', name: 'Rusk', role: 'Gloom Raider', hp: 28, atk: 9, def: 2, move: 4, range: 1, speed: 5, color: '#7a2438', accent: '#ffd0a0', glyph: '†', skill: 'Rusty Hook' },
  { key: 'brute', name: 'Vargh', role: 'CAPTAIN OF GLOOM', hp: 46, atk: 12, def: 3, move: 3, range: 1, speed: 4, color: '#c21833', accent: '#1a1a1a', glyph: '♛', skill: 'Crushing Maul' },
];

const DIFFICULTIES = [
  { name: 'Story', hp: -5, atk: -2 },
  { name: 'Standard', hp: 0, atk: 0 },
  { name: 'Hard', hp: 7, atk: 2 },
];
