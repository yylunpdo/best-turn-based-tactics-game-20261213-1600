// data.js — every static table of Emberfall Banner: the four hero classes,
// the rust-born enemy kinds, terrain rules, gear for the camp shop, and the
// twelve campaign missions (hand-drawn 12x9 maps, enemy rosters, rewards).

export const BOARD_W = 12;
export const BOARD_H = 9;

// Terrain: move cost to enter, cover = hit-chance penalty for a defender
// standing there, def = flat damage soaked, rangeBonus for high ground.
export const TERRAIN = {
  '.': { name: 'Meadow', cost: 1, cover: 0, def: 0 },
  'F': { name: 'Pine Forest', cost: 2, cover: 25, def: 1 },
  'W': { name: 'River', cost: 99, cover: 0, def: 0 },
  '~': { name: 'Shallows', cost: 2, cover: 0, def: 0 },
  '^': { name: 'High Hill', cost: 2, cover: 10, def: 1, rangeBonus: 1 },
  '#': { name: 'Old Wall', cost: 99, cover: 0, def: 0 },
  '=': { name: 'Bridge', cost: 1, cover: 0, def: 0 },
  '*': { name: 'Ember Shrine', cost: 1, cover: 0, def: 0, heal: 3 },
};

export const HERO_CLASSES = [
  { id: 'knight', name: 'Bram', title: 'Banner Knight', hp: 34, atk: 9, def: 4, move: 4, minRange: 1, maxRange: 1,
    color: '#3b82f6', dark: '#1d4ed8', skill: 'Shield Bash', skillDesc: 'Slam for +3 dmg and STUN the target for a round.', cooldown: 3 },
  { id: 'archer', name: 'Wren', title: 'Gale Archer', hp: 24, atk: 8, def: 2, move: 5, minRange: 2, maxRange: 3,
    color: '#22c55e', dark: '#15803d', skill: 'Piercing Gale', skillDesc: 'A shot that pierces every enemy in a line.', cooldown: 3 },
  { id: 'mage', name: 'Sola', title: 'Ember Mage', hp: 22, atk: 10, def: 1, move: 4, minRange: 1, maxRange: 2,
    color: '#f97316', dark: '#c2410c', skill: 'Fireball', skillDesc: 'Blast a 3x3 area and set enemies BURNING.', cooldown: 3 },
  { id: 'cleric', name: 'Mira', title: 'Tide Cleric', hp: 26, atk: 6, def: 3, move: 4, minRange: 1, maxRange: 2,
    color: '#06b6d4', dark: '#0e7490', skill: 'Mending Tide', skillDesc: 'Heal an ally for 14 and wash away burn/stun.', cooldown: 2 },
];

export const ENEMY_KINDS = {
  brute:  { name: 'Rust Brute', hp: 26, atk: 8, def: 2, move: 3, minRange: 1, maxRange: 1, color: '#b45309', dark: '#78350f', xp: 30 },
  archer: { name: 'Scrap Archer', hp: 18, atk: 7, def: 1, move: 4, minRange: 2, maxRange: 3, color: '#a16207', dark: '#713f12', xp: 35 },
  imp:    { name: 'Cinder Imp', hp: 15, atk: 7, def: 0, move: 5, minRange: 1, maxRange: 2, color: '#dc2626', dark: '#7f1d1d', xp: 35 },
  lancer: { name: 'Pike Revenant', hp: 22, atk: 9, def: 2, move: 4, minRange: 1, maxRange: 2, color: '#7c3aed', dark: '#4c1d95', xp: 45 },
  golem:  { name: 'Gear Golem', hp: 44, atk: 10, def: 5, move: 2, minRange: 1, maxRange: 1, color: '#64748b', dark: '#334155', xp: 80 },
  boss1:  { name: 'Vex, the Rust Herald', hp: 62, atk: 12, def: 4, move: 3, minRange: 1, maxRange: 2, color: '#be123c', dark: '#881337', xp: 200, boss: true },
  boss2:  { name: 'The Emberfall Engine', hp: 96, atk: 13, def: 6, move: 2, minRange: 1, maxRange: 2, color: '#991b1b', dark: '#450a0a', xp: 400, boss: true },
};

// Camp shop: one-time gear, bought with coins earned between missions.
export const GEAR = [
  { id: 'blade', name: 'Sunsteel Blade', icon: 'sword', price: 120, desc: 'Bram +3 ATK', who: 'knight' },
  { id: 'bowstring', name: 'Storm Bowstring', icon: 'bow', price: 120, desc: 'Wren +3 ATK', who: 'archer' },
  { id: 'tome', name: 'Ember Tome', icon: 'book', price: 130, desc: 'Sola +3 ATK, Fireball +2', who: 'mage' },
  { id: 'charm', name: 'Tide Charm', icon: 'drop', price: 110, desc: 'Mira heals +6 more', who: 'cleric' },
  { id: 'plating', name: 'Banner Plating', icon: 'shield', price: 140, desc: 'Every hero +2 DEF', who: 'all' },
  { id: 'boots', name: 'Gale Boots', icon: 'boot', price: 150, desc: 'Every hero +1 MOVE', who: 'all' },
  { id: 'hearts', name: 'Heartwood Amulets', icon: 'heart', price: 130, desc: 'Every hero +8 max HP', who: 'all' },
  { id: 'banner', name: 'War Banner', icon: 'flag', price: 160, desc: 'Flanking hits deal +4 dmg', who: 'all' },
];

// Twelve missions. Map rows are terrain chars; foes are [kind, x, y].
export const MISSIONS = [
  { name: '1. Meadow Ambush', reward: 90, par: 6, objective: 'Defeat every rust-born raider',
    map: ['............','..F......F..','....F..F....','......##....','..F...##..F.','....F.......','..F....F....','.....F...F..','............'],
    foes: [['brute',9,2],['brute',10,5],['archer',10,3],['imp',8,6]] },
  { name: '2. River Crossing', reward: 110, par: 7, objective: 'Cross the bridge and clear the far bank',
    map: ['.....WW.....','..F..WW..F..','.....WW.....','..F..==..F..','.....==.....','.^...WW...^.','.....WW.....','..F..WW..F..','.....WW.....'],
    foes: [['brute',8,3],['archer',10,1],['archer',10,7],['imp',9,4],['brute',9,5]] },
  { name: '3. Pinewood Skirmish', reward: 120, par: 7, objective: 'Use the forest cover — clear the pines',
    map: ['.FF....FF...','.F.F..F..F..','..F.FF...F..','....FF..FF..','.F...^^..F..','..FF.^^.....','....FF..F.F.','.F....FF..F.','...FF....FF.'],
    foes: [['imp',8,2],['imp',9,6],['archer',10,4],['brute',8,4],['lancer',10,2]] },
  { name: '4. Shrine of Embers', reward: 140, par: 8, objective: 'Hold the shrine: defeat all attackers',
    map: ['............','..#......#..','..#..FF..#..','.....**.....','.^...**...^.','.....FF.....','..#......#..','..#..FF..#..','............'],
    foes: [['brute',9,1],['brute',9,7],['imp',10,4],['archer',11,2],['archer',11,6],['lancer',8,4]] },
  { name: '5. The Sunken Ford', reward: 160, par: 8, objective: 'Wade the shallows and break the warband',
    map: ['....~~......','..F.~~..F...','....~~..##..','.^..~~......','....==..F...','....~~......','..F.~~..^...','....~~..F...','....~~......'],
    foes: [['lancer',8,3],['brute',9,5],['archer',10,2],['imp',8,6],['imp',10,7],['golem',10,4]] },
  { name: '6. Vex, the Rust Herald', reward: 260, par: 9, objective: 'BOSS — bring down Vex and his guard',
    map: ['............','..F..##..F..','.....##.....','.^........^.','....F..F....','.^........^.','.....##.....','..F..##..F..','............'],
    foes: [['boss1',10,4],['brute',8,3],['brute',8,5],['archer',11,1],['archer',11,7],['imp',7,4]] },
  { name: '7. Twin Hills', reward: 190, par: 8, objective: 'Take the high ground, then the valley',
    map: ['..^^....^^..','.^^^^..^^^^.','..^^.FF.^^..','....F..F....','..#......#..','....F..F....','..^^.FF.^^..','.^^^^..^^^^.','..^^....^^..'],
    foes: [['archer',2,1],['archer',9,1],['lancer',8,4],['brute',9,3],['brute',9,5],['imp',10,4],['golem',10,6]] },
  { name: '8. Flooded Ruins', reward: 210, par: 9, objective: 'Fight through the drowned colonnade',
    map: ['.#..~~..#...','.#..~~..#.F.','....~~......','..F.==..##..','....~~......','.#..~~..#...','....~~..F...','..F.~~..#...','....~~......'],
    foes: [['imp',8,2],['imp',9,6],['lancer',10,4],['archer',11,1],['archer',11,7],['golem',9,4],['brute',8,5]] },
  { name: '9. Emberwood Fire', reward: 230, par: 9, objective: 'Imps in the pines — do not get surrounded',
    map: ['.F.F....F.F.','..F..FF..F..','F...F..F...F','...FF..FF...','.^..F..F..^.','...FF..FF...','F...F..F...F','..F..FF..F..','.F.F....F.F.'],
    foes: [['imp',7,2],['imp',8,6],['imp',10,4],['archer',11,2],['lancer',9,3],['lancer',9,5],['brute',10,6]] },
  { name: '10. The Gearworks Gate', reward: 260, par: 10, objective: 'Crack the gate guard of golems',
    map: ['.....##.....','..F..##..F..','.....##.....','.^...==...^.','.....==.....','.^...==...^.','.....##.....','..F..##..F..','.....##.....'],
    foes: [['golem',8,3],['golem',8,5],['archer',10,1],['archer',10,7],['lancer',9,4],['imp',7,4],['brute',10,4]] },
  { name: '11. Bannerfall Ridge', reward: 300, par: 10, objective: 'Last ridge before the Engine — hold it',
    map: ['....^^^^....','..F.^^^^.F..','....^^^^....','..#......#..','....F..F....','..#......#..','.^........^.','..F..FF..F..','............'],
    foes: [['lancer',8,2],['lancer',8,6],['golem',10,4],['archer',11,1],['archer',11,7],['imp',7,4],['brute',9,3],['brute',9,5]] },
  { name: '12. The Emberfall Engine', reward: 500, par: 12, objective: 'FINAL BOSS — silence the Engine forever',
    map: ['..#......#..','..#..FF..#..','.....**.....','.^........^.','....#..#....','.^........^.','.....FF.....','..#..FF..#..','..#......#..'],
    foes: [['boss2',10,4],['golem',8,3],['golem',8,5],['archer',11,1],['archer',11,7],['imp',7,2],['imp',7,6],['lancer',9,4]] },
];

export const HERO_STARTS = [[1, 2], [0, 4], [1, 6], [0, 6]];
export const SAVE_KEY = 'emberfall-banner-save-v1';
