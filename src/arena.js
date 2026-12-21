/* Revision HQ: 1v1 Arena. Roblox-style studded stadium against a bot, first to 5.
   Two versions: GUNS (default) and BLADES (triple-tap S on the Arena menu). F = first person. No XP or coins here.
   Arena.start(ctx) / Arena.frame(dt, w, h) -> {scene, cam} / Arena.stop() / Arena.attach(host). */
const Arena = (() => {
  if (!window.THREE) return null;
  let AW = 84, AD = 54, HX = AW / 2, HZ = AD / 2; const R = .36; let FIRST_TO = 5;
  const WEAPONS = {
    baz: {id: "baz", name: "M9 Bazooka", rate: .6, dmg: 165, splash: 4.8, rocket: true, rocketSpeed: 12, reload: 3, spread: .012, speed: 3.3, col: 0x6b7a3a, len: 1.25, tone: 160, want: 13},
    gl: {id: "gl", name: "Thumper GL", rate: 1.5, dmg: 105, splash: 3.4, lob: true, reload: 2.2, spread: .03, speed: 4.1, col: 0xb0904a, len: .52, tone: 300, want: 9},
    pistol: {id: "pistol", name: "Viper Pistol", rate: 7, dmg: 19, mag: 18, reload: 1.1, spread: .04, speed: 5.0, col: 0x9b59b6, len: .3, tone: 1500, want: 7, small: true},
    hand: {id: "hand", name: "Hand Cannon", rate: 2.4, dmg: 52, mag: 7, reload: 1.6, spread: .02, speed: 4.8, col: 0xf2f2f2, len: .36, tone: 520, want: 9, small: true},
    ar: {id: "ar", name: "Vector AR", rate: 10, dmg: 18, mag: 30, reload: 1.7, spread: .035, speed: 4.3, col: 0x39d0ff, len: .62, tone: 900, want: 8},
    smg: {id: "smg", name: "Bolt SMG", rate: 15, dmg: 12, mag: 40, reload: 1.35, spread: .075, speed: 4.9, col: 0xff4fa3, len: .46, tone: 1300, want: 6},
    lmg: {id: "lmg", name: "Titan LMG", rate: 8, dmg: 25, mag: 60, reload: 2.6, spread: .05, speed: 3.6, col: 0xffd23f, len: .78, tone: 600, want: 10},
    sg: {id: "sg", name: "Breacher Auto-Shotgun", rate: 3, dmg: 13, pellets: 8, mag: 8, reload: 2.2, spread: .15, speed: 4.2, col: 0xff8c1a, len: .6, tone: 380, want: 3.5, falloff: 6},
    mini: {id: "mini", name: "Shredder Minigun", rate: 22, spin: .55, dmg: 13, mag: 200, reload: 3.6, spread: .085, speed: 3.0, col: 0x39ff88, len: .85, tone: 1100, want: 9},
    revolver: {id: "revolver", name: "Longhorn Revolver", rate: 1.8, dmg: 64, reload: 2, spread: .018, speed: 4.9, col: 0xc9a35a, len: .34, tone: 450, want: 9, small: true},
    mpistol: {id: "mpistol", name: "Hornet Machine Pistol", rate: 16, dmg: 9, reload: 1.2, spread: .07, speed: 5.1, col: 0x7fd6ff, len: .26, tone: 1700, want: 5, small: true},
    raider: {id: "raider", name: "Raider Rifle", rate: 9, dmg: 24, reload: 2, spread: .045, speed: 4.2, col: 0xc0712f, len: .66, tone: 700, want: 8},
    pdw: {id: "pdw", name: "Wasp PDW", rate: 18, dmg: 10, reload: 1.3, spread: .06, speed: 5.0, col: 0xffe14f, len: .4, tone: 1400, want: 6},
    dbl: {id: "dbl", name: "Coach Double-Barrel", rate: 2.2, dmg: 16, pellets: 10, reload: 2.4, spread: .13, speed: 4.4, col: 0x8a5a2b, len: .62, tone: 320, want: 3.5, falloff: 6},
    dmr: {id: "dmr", name: "Sentinel DMR", rate: 3.2, dmg: 48, reload: 2, spread: .012, speed: 4.0, col: 0x5aa0ff, len: .74, tone: 500, want: 14},
    sniper: {id: "sniper", name: "Longshot Sniper", rate: .9, dmg: 115, reload: 2.8, spread: .004, speed: 3.6, col: 0x8a8a8a, len: .92, tone: 300, want: 18},
    rpg: {id: "rpg", name: "Havoc RPG", rate: 1.1, dmg: 115, splash: 3.4, rocket: true, mag: 3, reload: 2.5, spread: .01, speed: 3.7, col: 0xff4d4d, len: 1.0, tone: 220, want: 10}
  };
  const BLADES = {
    katana: {id: "katana", melee: true, name: "Neon Katana", dmg: 36, swing: .42, range: 2.0, arc: 1.4, speed: 4.7, len: 1.0, col: 0x39d0ff},
    dagger: {id: "dagger", melee: true, name: "Twin Daggers", dmg: 21, swing: .22, range: 1.5, arc: 1.2, speed: 5.4, len: .42, col: 0xff4fa3},
    great: {id: "great", melee: true, name: "Titan Greatsword", dmg: 66, swing: .85, range: 2.6, arc: 1.9, speed: 3.9, len: 1.45, col: 0xffd23f},
    spear: {id: "spear", melee: true, name: "Storm Spear", dmg: 42, swing: .6, range: 3.1, arc: .7, speed: 4.4, len: 1.9, col: 0x39ff88},
    axe: {id: "axe", melee: true, name: "Battle Axe", dmg: 54, swing: .7, range: 2.2, arc: 1.7, speed: 4.2, len: 1.1, col: 0xff8c1a},
    rapier: {id: "rapier", melee: true, name: "Duelist Rapier", dmg: 26, swing: .28, range: 2.2, arc: .6, speed: 5.2, len: 1.05, col: 0xe8e8ff},
    sabres: {id: "sabres", melee: true, name: "Twin Sabres", dmg: 27, swing: .3, range: 1.8, arc: 1.4, speed: 5.0, len: .8, col: 0xff3b30, dual: true},
    machete: {id: "machete", melee: true, name: "Jungle Machete", dmg: 32, swing: .36, range: 1.7, arc: 1.5, speed: 5.0, len: .62, col: 0x39ff88},
    hammer: {id: "hammer", melee: true, name: "Thunder Warhammer", dmg: 78, swing: 1.0, range: 2.2, arc: 1.6, speed: 3.7, len: 1.15, col: 0x39d0ff},
    scythe: {id: "scythe", melee: true, name: "Reaper Scythe", dmg: 58, swing: .75, range: 2.8, arc: 2.1, speed: 4.1, len: 1.6, col: 0x9b59ff}
  };
  for (const W of Object.values(WEAPONS)) W.mag = W.id === "mini" ? 9999 : 60;
  WEAPONS.mini.heatPerShot = 1 / 130; WEAPONS.mini.cool = 5;
  // keys 1-5 pick a slot; pressing the same number again swaps to the second weapon in that slot
  const GUN_SLOTS = [["pistol", "hand", "revolver", "mpistol"], ["ar", "raider", "lmg"], ["smg", "pdw"], ["sg", "dbl", "gl"], ["dmr", "sniper", "mini", "rpg", "baz"]], BLADE_SLOTS = [["katana", "rapier"], ["dagger", "sabres", "machete"], ["great", "hammer"], ["spear", "scythe"], ["axe"]];
  const slots = () => blades() ? BLADE_SLOTS : GUN_SLOTS;
  const DIFF = {
    easy: {hs: 0.03, cover: 0.12, flank: 0.2, label: "Easy", react: .75, err: .24, turn: 3, burst: [.35, .7], hp: 100, armor: 0, spd: .9, dash: .15, dodge: .05, guns: ["pistol", "hand", "ar", "smg", "lmg", "sg"]},
    normal: {hs: 0.07, cover: 0.3, flank: 0.45, label: "Normal", react: .36, err: .095, turn: 5.5, burst: [.5, 1], hp: 100, armor: 0, spd: 1, dash: .35, dodge: .15, guns: ["pistol", "hand", "ar", "smg", "lmg", "sg", "mini", "raider", "pdw", "dbl", "mpistol"]},
    hard: {hs: 0.12, cover: 0.45, flank: 0.65, label: "Hard", react: .18, err: .04, turn: 9, burst: [.7, 1.4], hp: 100, armor: 0, spd: 1.04, dash: .6, dodge: .3, guns: ["gl", "baz", "pistol", "hand", "ar", "smg", "lmg", "sg", "mini", "rpg", "raider", "pdw", "dbl", "mpistol", "revolver", "dmr"]},
    extra: {hs: 0.16, cover: 0.55, flank: 0.75, label: "Extra hard", react: .12, err: .028, turn: 12, burst: [.9, 1.8], hp: 125, armor: 0, spd: 1.08, dash: .9, dodge: .45, guns: ["gl", "baz", "pistol", "hand", "ar", "lmg", "sg", "mini", "rpg", "raider", "dbl", "revolver", "dmr", "sniper"]},
    nightmare: {hs: 0.22, cover: 0.65, flank: 0.85, label: "Nightmare", react: .07, err: .018, turn: 16, burst: [1.2, 2.4], hp: 150, armor: 100, spd: 1.15, dash: 1.3, dodge: .6, guns: ["gl", "baz", "pistol", "hand", "lmg", "sg", "mini", "rpg", "raider", "dbl", "revolver", "dmr", "sniper"]}
  };
  /* ---------- maps: generated layouts ----------
     Ruined buildings are wall segments with doorways (walk through) and windows (shoot through, can't walk through).
     Low cover is waist height. Every piece stands free with lanes round it. Spawn points ring the edge. */
  const MAPS = {
    canyon: {name: "Canyon", theme: "canyon", w: 84, d: 54, seed: 11, buildings: 10, cols: [0xb9a58a, 0xc8b08a, 0xc28a6b, 0xa89070], low: {cinder: 4, sand: 6, jersey: 1, car: 3, crate: 5, barrel: 4, rock: 9}},
    snow: {name: "Snow Village", theme: "snow", w: 80, d: 52, seed: 23, buildings: 12, cols: [0xffffff], low: {cinder: 5, sand: 5, jersey: 1, car: 4, crate: 5, barrel: 3, rock: 5}},
    factory: {name: "Factory", theme: "factory", w: 84, d: 56, seed: 51, buildings: 7, cols: [0xe2ded6, 0xd8d2c6], low: {jersey: 7, crate: 4, barrel: 2, container: 9, fence: 5, sand: 2}},
    trenches: {name: "Trenches", theme: "trench", w: 110, d: 60, seed: 91, buildings: 0, cols: [0x8a7a62], low: {}},
    range: {name: "Firing Range", theme: "canyon", w: 96, d: 30, seed: 3, buildings: 0, cols: [0xb9a58a], low: {}},
    house: {name: "Clear House", theme: "house", w: 40, d: 28, seed: 1, buildings: 0, cols: [0x9a9690], low: {}},
    urban: {name: "Urban Ruins", theme: "urban", w: 80, d: 52, seed: 37, buildings: 13, cols: [0x9a9a94, 0x8a8478, 0xa8a296, 0x7c7a76], low: {cinder: 7, sand: 4, jersey: 6, car: 7, crate: 3, barrel: 3, rock: 0}}
  };
  let COVER = [], SPAWNS = [], MED = [], DROPS = [], curMap = "canyon", builtMap = null;
  function building(cx, cz, w, d, h, openings, col) { // openings: [side, offset, width, "door"|"window"]
    const t = .4, sides = {n: [cx, cz - d / 2, w, true], s: [cx, cz + d / 2, w, true], w: [cx - w / 2, cz, d, false], e: [cx + w / 2, cz, d, false]};
    for (const [k, [ox, oz, len, horiz]] of Object.entries(sides)) {
      const ops = openings.filter(o => o[0] === k).map(o => [o[1] - o[2] / 2, o[1] + o[2] / 2, o[3]]).sort((a, b) => a[0] - b[0]); let a = -len / 2 - (horiz ? t / 2 : 0);
      const seg = (s0, s1, kind) => { if (s1 - s0 < .05) return; const m = (s0 + s1) / 2, L = s1 - s0; COVER.push(horiz ? [ox + m, oz, L, t, h, col, kind] : [ox, oz + m, t, L, h, col, kind]); };
      for (const [o0, o1, kind] of ops) { seg(a, o0, "wall"); if (kind === "window") seg(o0, o1, "window"); a = o1; } seg(a, len / 2 + (horiz ? t / 2 : 0), "wall"); }
  }
  const inHouse = (x, z) => curMap === "house" && HB && x > HB.x0 - .5 && x < HB.x0 + HB.W + .5 && Math.abs(z) < HB.D / 2 + .5;
  function genHouse(L) { let sd = 1000 + L * 7919; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    AW = 40; AD = 28; HX = AW / 2; HZ = AD / 2; COVER = []; SPAWNS = []; MED = []; DROPS = []; ESP = []; curMap = "house"; houseDark = (L - 1) / 9;
    const cols = 4, rows = 3, rw = 7, rd = 6.4, W = cols * rw, D = rows * rd, x0 = -W / 2 + 3, z0 = -D / 2, col = 0x9a9690, H = 3;
    const entRow = (r() * rows) | 0, entZ = z0 + (entRow + .5) * rd, ops = [["w", entZ, 1.6, "door"]];
    for (const sd2 of ["n", "s", "e"]) for (let i = 0; i < 2; i++) ops.push([sd2, (r() - .5) * ((sd2 === "e" ? D : W) - 4), 1.2, "window"]);
    building(x0 + W / 2, 0, W, D, H, ops, col);
    const link = new Set(), seen = new Set(), key = (a, b) => a < b ? a + "-" + b : b + "-" + a, id2 = (c, rr) => rr * cols + c, st = [[0, entRow]]; seen.add(id2(0, entRow));
    while (st.length) { const [c, rr] = st[st.length - 1], nb = [[c + 1, rr], [c - 1, rr], [c, rr + 1], [c, rr - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < cols && b < rows && !seen.has(id2(a, b))); if (!nb.length) { st.pop(); continue; } const [a, b] = nb[(r() * nb.length) | 0]; link.add(key(id2(c, rr), id2(a, b))); seen.add(id2(a, b)); st.push([a, b]); }
    const wall = (x, z, w, d) => { if (w > .05 && d > .05) COVER.push([x, z, w, d, H, col, "wall"]); };
    const seg = (vert, fixed, a0, a1, door) => { if (!door) { vert ? wall(fixed, (a0 + a1) / 2, .22, a1 - a0) : wall((a0 + a1) / 2, fixed, a1 - a0, .22); return; } const g = 1.3, m = a0 + 1 + r() * (a1 - a0 - 2 - g);
      if (vert) { wall(fixed, (a0 + m) / 2, .22, m - a0); wall(fixed, (m + g + a1) / 2, .22, a1 - m - g); } else { wall((a0 + m) / 2, fixed, m - a0, .22); wall((m + g + a1) / 2, fixed, a1 - m - g, .22); } };
    for (let c = 1; c < cols; c++) for (let rr = 0; rr < rows; rr++) seg(true, x0 + c * rw, z0 + rr * rd, z0 + (rr + 1) * rd, link.has(key(id2(c - 1, rr), id2(c, rr))) || r() < .22);
    for (let rr = 1; rr < rows; rr++) for (let c = 0; c < cols; c++) seg(false, z0 + rr * rd, x0 + c * rw, x0 + (c + 1) * rw, link.has(key(id2(c, rr - 1), id2(c, rr))) || r() < .22);
    const rooms = []; for (let rr = 0; rr < rows; rr++) for (let c = 0; c < cols; c++) rooms.push({c, rr, x: x0 + (c + .5) * rw, z: z0 + (rr + .5) * rd});
    for (const rm of rooms) { const n = 1 + ((r() * 2.4) | 0); for (let i = 0; i < n; i++) { const big = r() < .5, w = big ? 1.8 : .9, d = big ? .8 : .9, x = rm.x + (r() - .5) * (rw - 3.2), z = rm.z + (r() - .5) * (rd - 3.2); COVER.push([x, z, w, d, big ? .9 : 1.1, big ? 0x6e5a44 : 0, big ? "cinder" : "crate"]); } }
    const inRoom = rm => [rm.x + (r() - .5) * (rw - 2.4), rm.z + (r() - .5) * (rd - 2.4)];
    const order = rooms.filter(rm => !(rm.c === 0 && rm.rr === entRow)).sort((a, b) => (b.c - a.c) + (r() - .5) * 2.5);
    const nE = Math.min(14, 3 + L); for (let i = 0; i < nE; i++) ESP.push(inRoom(order[i % order.length]));
    SQUAD = [[x0 - 2.4, entZ], [x0 - 3.6, entZ - 1.1], [x0 - 3.6, entZ + 1.1]]; SPAWNS = SQUAD.concat(ESP);
    MED.push(inRoom(order[order.length - 1])); HB = {x0, z0, W, D, rw, rd, cols, rows, rooms, L};
    rebuildCol(); }
  let RPOSTS = [];
  function genRange() { AW = 96; AD = 30; HX = AW / 2; HZ = AD / 2; COVER = []; SPAWNS = [[-HX + 4, 0]]; MED = []; DROPS = []; curMap = "range"; RPOSTS = [];
    for (const z of [-8, 8]) COVER.push([-HX + 9, z, 7, .6, 1, 0, "jersey"]);
    [[10, 0, 0], [15, -5, 0], [20, 4, 0], [30, -2, 3], [40, 6, 0], [50, -5, 3.5], [60, 2, 0], [75, -3, 0], [88, 1, 0]].forEach(([d, z, sw]) => RPOSTS.push({x: -HX + 4 + d, z, d, sway: sw}));
    for (const q of RPOSTS) COVER.push([q.x + 1.6, q.z, .5, 2.4, .7, 0, "sand"]);
    rebuildCol(); }
  function genTrench() { const m = MAPS.trenches; curMap = "trenches"; let sd = m.seed * 7919; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    AW = m.w; AD = m.d; HX = AW / 2; HZ = AD / 2; COVER = []; SPAWNS = []; MED = []; DROPS = []; const placed = [];
    const free = (x, z, w, d, pad) => Math.abs(x) + w / 2 < HX - 2 && Math.abs(z) + d / 2 < HZ - 2 && !placed.some(q => x - w / 2 - pad < q[2] && x + w / 2 + pad > q[0] && z - d / 2 - pad < q[3] && z + d / 2 + pad > q[1]);
    const add = (x, z, w, d, h, kind) => { COVER.push([x, z, w, d, h, 0, kind]); placed.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]); };
    for (const sg of [-1, 1]) for (const lx of [16, 31]) { let z = -HZ + 3.5;
      while (z < HZ - 4) { const len = 5 + r() * 5, z1 = Math.min(HZ - 3, z + len), off = (r() - .5) * 2.2, x = sg * lx + off; add(x, (z + z1) / 2, .9, z1 - z, 1.15, "sand");
        if (r() < .55) add(x + sg * 1.5, z1 - .35, 2.1, .6, 1.15, "sand"); z = z1 + 2.4 + r() * 1.4; } }
    for (const sg of [-1, 1]) for (let k = 0; k < 8; k++) SPAWNS.push([sg * (HX - 4), -HZ + 6 + k * (AD - 12) / 7]);
    for (const p of SPAWNS) placed.push([p[0] - 2, p[1] - 2, p[0] + 2, p[1] + 2]);
    for (let i = 0; i < 26; i++) for (let k = 0; k < 40; k++) { const x = (r() - .5) * 24, z = (r() - .5) * (AD - 8), d = 3.5 + r() * 3; if (!free(x, z, .4, d, 1.6)) continue; add(x, z, .4, d, .9, "wire"); break; }
    for (let i = 0; i < 22; i++) for (let k = 0; k < 40; k++) { const x = (r() - .5) * 26, z = (r() - .5) * (AD - 6), sz = 1.2 + r() * .9; if (!free(x, z, sz, sz, 1.5)) continue; add(x, z, sz, sz * (.8 + r() * .4), 1 + r() * .4, "rock"); break; }
    for (let i = 0; i < 6; i++) for (let k = 0; k < 40; k++) { const x = (r() - .5) * 22, z = (r() - .5) * (AD - 8), al = r() < .5; if (!free(x, z, al ? 3 : .5, al ? .5 : 3, 1.6)) continue; add(x, z, al ? 3 : .5, al ? .5 : 3, .95, "cinder"); break; }
    for (let i = 0; i < 8; i++) for (let k = 0; k < 40; k++) { const sg = i % 2 ? 1 : -1, x = sg * (40 + r() * 8), z = (r() - .5) * (AD - 8), kind = r() < .5 ? "crate" : "barrel", w = kind === "crate" ? 1.2 : .8; if (!free(x, z, w, w, 1.4)) continue; add(x, z, w, w, kind === "crate" ? 1.25 : 1.3, kind); break; }
    for (const p of [[-24, -14], [-24, 14], [24, -14], [24, 14], [0, 0]]) MED.push(p); for (let i = 0; i < 8; i++) DROPS.push([(r() - .5) * 20, (r() - .5) * (AD - 10)]);
    rebuildCol(); }
  function genLayout(id) { if (String(id).startsWith("house")) return genHouse(+String(id).slice(5) || 1); if (id === "trenches") return genTrench(); if (id === "range") return genRange();
    const m = MAPS[id] || MAPS.canyon; curMap = MAPS[id] ? id : "canyon"; let sd = m.seed * 7919; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    AW = m.w; AD = m.d; HX = AW / 2; HZ = AD / 2; COVER = []; SPAWNS = []; MED = []; DROPS = []; const placed = [];
    const free = (x, z, w, d, pad) => Math.abs(x) + w / 2 < HX - 2 && Math.abs(z) + d / 2 < HZ - 2 && !placed.some(q => x - w / 2 - pad < q[2] && x + w / 2 + pad > q[0] && z - d / 2 - pad < q[3] && z + d / 2 + pad > q[1]);
    const claim = (x, z, w, d) => placed.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]);
    const nS = 16; for (let i = 0; i < nS; i++) { const a = i / nS * Math.PI * 2, x = Math.cos(a) * (HX - 3.2), z = Math.sin(a) * (HZ - 3.2); SPAWNS.push([x, z]); claim(x, z, 3.5, 3.5); }
    COVER.push([0, 0, 4, 4, 3, 0x7f8c9d, "tower"]); claim(0, 0, 4, 4);
    let tries = 0, nb = 0; while (nb < m.buildings && tries++ < 600) { const w = 5 + Math.floor(r() * 5), d = 4 + Math.floor(r() * 4), x = (r() - .5) * (AW - 16), z = (r() - .5) * (AD - 14);
      if (!free(x, z, w, d, 3.4)) continue; claim(x, z, w, d); const sides = ["n", "s", "e", "w"].sort(() => r() - .5), ops = [];
      sides.forEach((sd2, k) => { const len = sd2 === "n" || sd2 === "s" ? w : d; if (k < 2) ops.push([sd2, (r() - .5) * (len - 3), 2, "door"]); else if (r() < .8) ops.push([sd2, (r() - .5) * (len - 3), 1.6, "window"]); });
      building(x, z, w, d, 2.5 + r() * .9, ops, m.cols[nb % m.cols.length]); nb++; }
    const SZ = {container: () => r() < .5 ? [2.5, 6.2, 2.6] : [6.2, 2.5, 2.6], fence: () => r() < .5 ? [7, .25, 2.8] : [.25, 7, 2.8], cinder: () => r() < .5 ? [3, .5, .95] : [.5, 3, .95], sand: () => r() < .5 ? [2.6, .6, .85] : [.6, 2.6, .85], jersey: () => r() < .5 ? [3, .6, 1] : [.6, 3, 1], car: () => r() < .5 ? [1.8, 3.6, 1.2] : [3.6, 1.8, 1.2], crate: () => [1.2, 1.2, 1.25], barrel: () => [.8, .8, 1.3], rock: () => { const s = 1.1 + r() * .8; return [s, s * (.8 + r() * .4), 1.15 + r() * .5]; }};
    const COL = {container: 0, fence: 0x3f63a8, cinder: 0x8c8c8c, sand: 0xb8a27a, jersey: 0xcfcfcf, car: 0x3a2f2a, crate: 0, barrel: 0, rock: 0};
    for (const [kind, n] of Object.entries(m.low)) for (let i = 0; i < n * 2; i++) for (let k = 0; k < 60; k++) { const [w, d, h] = SZ[kind](), x = (r() - .5) * (AW - 6), z = (r() - .5) * (AD - 6); if (!free(x, z, w, d, 1.7)) continue; COVER.push([x, z, w, d, h, COL[kind], kind]); claim(x, z, w, d); break; }
    const pt = (pad) => { for (let k = 0; k < 200; k++) { const x = (r() - .5) * (AW - 8), z = (r() - .5) * (AD - 8); if (free(x, z, 1, 1, pad)) return [x, z]; } return [0, 6]; };
    for (let i = 0; i < 5; i++) { const p = pt(1.2); MED.push(p); claim(p[0], p[1], 1, 1); } for (let i = 0; i < 10; i++) DROPS.push(pt(1));
    rebuildCol();
  }
  let dust = null, sunL = null, bushG = [], flags = [], occluders = [], smokers = [], flames = [], smokeT = 0, ctx = null, scene, cam, overlay, active = false, stage = "menu", opts = loadOpts(), ents = [], fx, medkit, crowd, board, ticker, shake = 0, time = 0, endT = 0, rnd = Math.random;
  let meds = [], medT = 10, drop = null, dropT = 20, rockets = [], puffs = [], booms = [], scorch = [], vm = null, sTaps = [], titleTaps = [];
  let input = {k: {}, mouse: null, fire: false, joy: null, touch: false, fp: false, pitch: 0};
  function loadOpts() { const d = {weapon: "ar", blade: "katana", diff: "normal", mute: false, w: 0, l: 0}; try { return Object.assign(d, JSON.parse(localStorage.getItem("hq-arena")) || {}); } catch (e) { return d; } }
  const saveOpts = () => { try { localStorage.setItem("hq-arena", JSON.stringify(Object.assign({}, opts, {mode: undefined}))); } catch (e) {} };
  const blades = () => opts.mode === "blades";
  const gm = () => opts.gm || "duel", GOAL = () => ({duel: 5, ffa: 15, tdm: 30, trench: 50, hp: 150, r1: 6, r2: 6, range: 9999})[gm()] || 30, MODES = {duel: "1v1 Duel", ffa: "Free-for-all", tdm: "Team Deathmatch", hp: "Hardpoint", trench: "Trenches 8v8", r1: "1v1 Rounds", r2: "2v2 Rounds", house: "Clear House", range: "Firing Range"};
  const ROUNDS = () => gm() === "r1" || gm() === "r2", TEAMS = () => ["tdm", "trench", "hp", "r1", "r2"].includes(gm()), KSCORE = () => gm() === "tdm" || gm() === "trench";
  const LIMIT = () => ({duel: 360, ffa: 600, tdm: 600, trench: 600, hp: 600, r1: 90, r2: 90, house: 900, range: 1e9})[gm()] || 600;
  function timeUp() { if (gm() === "range") return; if (ROUNDS()) { if (rDelay > 0) return; const al = t => ents.filter(o => o.team === t && o.alive), hp = t => al(t).reduce((a, o) => a + o.hp + o.armor, 0), a0 = al(0).length, a1 = al(1).length; roundOver(a0 !== a1 ? (a0 > a1 ? 0 : 1) : hp(0) === hp(1) ? -1 : hp(0) > hp(1) ? 0 : 1, "TIME"); return; }
    if (gm() === "house") winner = 1; else if (TEAMS()) winner = teamScore[0] > teamScore[1] ? 0 : teamScore[1] > teamScore[0] ? 1 : -1; else { const top = ents.reduce((a, b) => b.kills > a.kills ? b : a, ents[0]); winner = ents.filter(e => e.kills === top.kills).length > 1 ? null : top; } stage = "end"; endT = 1.8; banner("TIME", "#ffd23f"); }
  const STATUS = d => d >= 8 ? "CLEAR LEAD, KEEP PRESSING" : d >= 3 ? "AHEAD, HOLD THEM OFF" : d > 0 ? "AHEAD BY A HAIR, PUSH THE LEAD" : d === 0 ? "LEVEL, TAKE THE LEAD" : d > -3 ? "JUST BEHIND, CLAW IT BACK" : d > -8 ? "BEHIND, REGROUP AND PUSH" : "FAR BEHIND, ALL IN";
  let tagPool = [];
  const hLvl = () => Math.max(1, Math.min(10, opts.houseLvl || 1)), mapKey = () => gm() === "house" ? "house" + hLvl() : gm() === "range" ? "range" : gm() === "trench" ? "trenches" : (opts.map && opts.map !== "range" ? opts.map : "canyon");
  let HB = null, ESP = [], SQUAD = [], houseDark = 0, lamps = [];
  const NAMES = ["Viper", "Ghost", "Reaper", "Nomad", "Hawk", "Blitz", "Wolf", "Saint", "Raven", "Tank", "Echo", "Jinx"], TEAMC = [0x2f7dff, 0xe0352b, 0xff8c1a, 0x2ecc71, 0x9b59b6, 0xf5c518, 0x00bcd4, 0xe91e63, 0x8d6e63, 0x90a4ae];
  const enemy = (a, b) => a !== b && (gm() === "ffa" || a.team !== b.team);
  let teamScore = [0, 0], winner = null, nades = [], mines = [], rDelay = 0, rNum = 1;
  function checkRound() { if (rDelay > 0 || stage !== "play") return; const a0 = ents.some(o => o.team === 0 && o.alive), a1 = ents.some(o => o.team === 1 && o.alive); if (a0 && a1) return; roundOver(a0 ? 0 : a1 ? 1 : -1); }
  function roundOver(w, why) { if (w >= 0) teamScore[w]++; if (w >= 0 && teamScore[w] >= GOAL()) { winner = w; stage = "end"; endT = 2.2; banner(w === 0 ? "MATCH WON  " + teamScore[0] + "–" + teamScore[1] : "MATCH LOST  " + teamScore[0] + "–" + teamScore[1], w === 0 ? "#7dff9a" : "#ff6b6b"); return; }
    rDelay = 3.2; banner(`${why ? why + " · " : ""}${w < 0 ? "ROUND DRAWN" : w === 0 ? "ROUND WON" : "ROUND LOST"}  ${teamScore[0]}–${teamScore[1]}`, w === 0 ? "#7dff9a" : w === 1 ? "#ff6b6b" : "#ffd23f"); if (w === 0) sfx("kill"); }
  function newRound() { for (const n of nades) scene.remove(n.m); for (const mn of mines) scene.remove(mn.g); nades = []; mines = []; for (const r of rockets) scene.remove(r.g); rockets = []; rNum++; for (const e of ents) spawn(e); time = 0; banner(`ROUND ${rNum}  ·  ${teamScore[0]}–${teamScore[1]}`, "#ffd23f"); }
  /* hardpoint: one zone at a time, moves every 60 s; a team alone in it scores 1 a second */
  let hpPts = [], hpIdx = 0, hpT = 60, hpAcc = [0, 0], hpMesh = null, hpState = "neutral";
  const HPR = 4.2;
  function hpSetup() { if (hpMesh && hpMesh.parent) hpMesh.parent.remove(hpMesh); hpMesh = null; hpPts = []; if (gm() !== "hp") return; const c = [];
    for (let k = 0; k < 500; k++) { const x = (rnd() - .5) * (AW - 18), z = (rnd() - .5) * (AD - 14); if (!blockedAt(x, z, 2.4)) c.push([x, z]); } if (!c.length) c.push([0, 6]);
    c.sort((a, b) => Math.hypot(a[0], a[1] * 1.4) - Math.hypot(b[0], b[1] * 1.4)); hpPts.push(c[0]);
    while (hpPts.length < 4) { let best = c[0], bd = -1; for (const q of c) { const d = Math.min(...hpPts.map(h => Math.hypot(h[0] - q[0], h[1] - q[1]))) - Math.abs(q[0]) * .25; if (d > bd) { bd = d; best = q; } } hpPts.push(best); }
    hpIdx = 0; hpT = 60; hpAcc = [0, 0]; const g = new THREE.Group(), mk = (geo, op) => new THREE.Mesh(geo, new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, fog: false}));
    const ring = mk(new THREE.RingGeometry(HPR - .35, HPR, 64), .85), disc = mk(new THREE.CircleGeometry(HPR, 48), .13), wall = mk(new THREE.CylinderGeometry(HPR, HPR, 1.4, 48, 1, true), .12), beam = mk(new THREE.CylinderGeometry(.22, .22, 40, 8, 1, true), .35);
    ring.rotation.x = disc.rotation.x = -Math.PI / 2; ring.position.y = .04; disc.position.y = .03; wall.position.y = .7; beam.position.y = 20; g.add(ring, disc, wall, beam); g.userData = {ring, disc, wall, beam}; hpMesh = g; scene.add(g); g.position.set(hpPts[0][0], 0, hpPts[0][1]); }
  function hpTick(dt, t) { if (gm() !== "hp" || !hpMesh || !hpPts.length) return; hpT -= dt; if (hpT <= 0) { hpIdx = (hpIdx + 1) % hpPts.length; hpT = 60; hpMesh.position.set(hpPts[hpIdx][0], 0, hpPts[hpIdx][1]); banner("HARDPOINT MOVED", "#ffd23f"); for (const b of ents) if (b.ai) { b.ai.hpOff = null; b.ai.path = []; } }
    const [x, z] = hpPts[hpIdx], inZ = tm => ents.filter(o => o.alive && o.team === tm && Math.hypot(o.x - x, o.z - z) < HPR).length, n0 = inZ(0), n1 = inZ(1);
    hpState = n0 && n1 ? "contested" : n0 ? "ours" : n1 ? "theirs" : "neutral";
    if (stage === "play" && (n0 > 0) !== (n1 > 0)) { const tm = n0 ? 0 : 1; hpAcc[tm] += dt; while (hpAcc[tm] >= 1) { hpAcc[tm] -= 1; teamScore[tm]++; } if (teamScore[tm] >= GOAL()) { winner = tm; stage = "end"; endT = 1.8; banner(tm === 0 ? "HARDPOINT WON" : "HARDPOINT LOST", tm === 0 ? "#7dff9a" : "#ff6b6b"); } }
    const col = {neutral: 0xffffff, ours: 0x3fa9ff, theirs: 0xff4a4a, contested: 0xffd23f}[hpState], u = hpMesh.userData, pul = .5 + .5 * Math.sin(t * 5);
    for (const m of [u.ring, u.disc, u.wall, u.beam]) m.material.color.setHex(col); u.ring.material.opacity = .6 + .35 * pul; u.wall.material.opacity = .08 + .08 * pul; }
  let round = 1, plus = 0;
  const D = () => { const b = DIFF[opts.diff] || DIFF.normal; if (opts.diff !== "nightmare" || !plus) return b;
    return Object.assign({}, b, {label: "Nightmare +" + plus, hp: b.hp + 25 * plus, react: b.react * Math.pow(.9, plus), err: b.err * Math.pow(.9, plus), spd: b.spd + .02 * plus}); };

  /* ---------- materials ---------- */
  const tex = (w, h, fn, rep) => { const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } t.userData = {c}; return t; };
  const studTile = (base) => (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); const s = w / 2; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const cx = s * i + s / 2, cy = s * j + s / 2, r = s * .3;
      g.fillStyle = "rgba(0,0,0,.22)"; g.beginPath(); g.arc(cx + 2, cy + 3, r, 0, 7); g.fill(); const gr = g.createRadialGradient(cx - r * .4, cy - r * .4, 1, cx, cy, r); gr.addColorStop(0, "rgba(255,255,255,.45)"); gr.addColorStop(1, "rgba(255,255,255,.05)"); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
      g.strokeStyle = "rgba(0,0,0,.18)"; g.lineWidth = 2; g.stroke(); } g.strokeStyle = "rgba(0,0,0,.08)"; g.strokeRect(0, 0, w, h); };
  const hex = c => "#" + c.toString(16).padStart(6, "0");
  const S = (c, o) => new THREE.MeshStandardMaterial(Object.assign({color: c, roughness: .5, metalness: .02}, o || {}));
  const studded = (col, rx, ry) => S(0xffffff, {map: tex(64, 64, studTile(hex(col)), [rx, ry]), roughness: .45});
  const glow = (c, k) => { const m = new THREE.MeshBasicMaterial({color: c, toneMapped: false}); m.color.multiplyScalar(k || 2.4); return m; };
  const box = (p, w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const cyl = (p, r1, r2, h, m, x, y, z, seg) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg || 18), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  function textSprite(text, col, size, stroke) { const c = document.createElement("canvas"); c.width = 256; c.height = 96; const g = c.getContext("2d"); g.font = "900 64px 'Arial Black',Arial,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.lineWidth = 10; g.strokeStyle = stroke || "#111"; g.strokeText(text, 128, 50); g.fillStyle = col; g.fillText(text, 128, 50); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({map: t, transparent: true, depthWrite: false, depthTest: false, toneMapped: false})); s.scale.set(size * 2.66, size, 1); return s; }

  /* ---------- the stadium ---------- */
  /* ---------- procedural noise, height → normal maps ---------- */
  const perm = (() => { const p = []; for (let i = 0; i < 256; i++) p[i] = i; let sd = 1337; for (let i = 255; i > 0; i--) { sd = (sd * 16807) % 2147483647; const j = sd % (i + 1); [p[i], p[j]] = [p[j], p[i]]; } return p.concat(p); })();
  const fade = t => t * t * (3 - 2 * t), hsh = (x, y) => perm[(perm[x & 255] + y) & 255] / 255;
  function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = fade(xf), v = fade(yf);
    const a = hsh(xi, yi), b = hsh(xi + 1, yi), c = hsh(xi, yi + 1), d = hsh(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  const fbm = (x, y, o) => { let s = 0, a = .5, f = 1; for (let i = 0; i < (o || 4); i++) { s += a * vnoise(x * f, y * f); f *= 2.03; a *= .5; } return s; };
  function hmTex(w, h, H, col, rep, strength) { // H(x,y) -> 0..1 height; col(hgt,x,y) -> [r,g,b]
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const g = cv.getContext("2d"), img = g.createImageData(w, h), hs = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = H(x, y); hs[y * w + x] = v; const [r, gg, b] = col(v, x, y), i = (y * w + x) * 4; img.data[i] = r; img.data[i + 1] = gg; img.data[i + 2] = b; img.data[i + 3] = 255; }
    g.putImageData(img, 0, 0); const nc = document.createElement("canvas"); nc.width = w; nc.height = h; const ng = nc.getContext("2d"), nimg = ng.createImageData(w, h), k = strength || 4;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const l = hs[y * w + (x - 1 + w) % w], r = hs[y * w + (x + 1) % w], u = hs[((y - 1 + h) % h) * w + x], d = hs[((y + 1) % h) * w + x];
      let nx = (l - r) * k, ny = (u - d) * k, nz = 1; const L = Math.hypot(nx, ny, nz); nx /= L; ny /= L; nz /= L; const i = (y * w + x) * 4; nimg.data[i] = (nx * .5 + .5) * 255; nimg.data[i + 1] = (ny * .5 + .5) * 255; nimg.data[i + 2] = (nz * .5 + .5) * 255; nimg.data[i + 3] = 255; }
    ng.putImageData(nimg, 0, 0); const map = new THREE.CanvasTexture(cv), nm = new THREE.CanvasTexture(nc); map.encoding = THREE.sRGBEncoding;
    for (const t of [map, nm]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; } return {map, normalMap: nm}; }
  const ramp = (stops, v) => { for (let i = 1; i < stops.length; i++) if (v <= stops[i][0]) { const [a, ca] = stops[i - 1], [b, cb] = stops[i], t = (v - a) / (b - a || 1); return ca.map((c, k) => c + (cb[k] - c) * t); } return stops[stops.length - 1][1]; };
  let TX = null;
  function textures() { if (TX) return TX; TX = {};
    // layered sandstone: horizontal strata, wobbly ledges, fine grain
    TX.sand = hmTex(512, 512, (x, y) => { const w = fbm(x / 90, y / 40, 3); const band = Math.sin((y + w * 60) / 512 * Math.PI * 2 * 7) * .5 + .5; return .55 * band + .35 * fbm(x / 25, y / 12, 4) + .1 * vnoise(x / 3, y / 3); },
      (v, x, y) => ramp([[0, [120, 62, 34]], [.35, [156, 86, 48]], [.6, [190, 118, 70]], [.85, [214, 150, 98]], [1, [228, 178, 126]]], v), [1, 1], 7);
    // desert ground: fine sand with ripples and pebbles
    TX.ground = hmTex(512, 512, (x, y) => .35 * (Math.sin((x * .9 + y * .35 + fbm(x / 60, y / 60, 2) * 120) / 9) * .5 + .5) + .45 * fbm(x / 40, y / 40, 4) + .2 * (vnoise(x / 2.2, y / 2.2) > .86 ? 1 : 0),
      (v, x, y) => ramp([[0, [150, 112, 74]], [.5, [186, 146, 100]], [.8, [206, 168, 120]], [1, [222, 190, 146]]], v), [AW / 6, AD / 6], 5);
    // sun-baked adobe plaster with cracks and exposed mud bricks
    TX.adobe = hmTex(256, 256, (x, y) => { const brick = ((Math.floor(y / 16) % 2 ? x + 16 : x) % 32 < 2 || y % 16 < 2) ? .15 : .55, expose = fbm(x / 50 + 3, y / 50, 3) > .62; return expose ? brick + .1 * vnoise(x / 2, y / 2) : .7 + .25 * fbm(x / 18, y / 18, 4) - (fbm(x / 6, y / 30, 2) > .78 ? .4 : 0); },
      (v) => ramp([[0, [96, 70, 48]], [.3, [140, 102, 70]], [.6, [184, 150, 112]], [1, [214, 188, 150]]], v), [1, 1], 4);
    TX.rock = hmTex(256, 256, (x, y) => .6 * fbm(x / 30, y / 30, 5) + .4 * (Math.sin((y + fbm(x / 40, y / 40, 2) * 50) / 256 * Math.PI * 2 * 5) * .5 + .5),
      (v) => ramp([[0, [110, 66, 40]], [.5, [168, 104, 64]], [1, [210, 150, 100]]], v), [1, 1], 6);
    TX.snowG = hmTex(512, 512, (x, y) => .55 * fbm(x / 70, y / 70, 3) + .3 * fbm(x / 12, y / 12, 3) + .15 * (Math.sin((x + y * .4 + fbm(x / 50, y / 50, 2) * 90) / 14) * .5 + .5),
      (v) => ramp([[0, [168, 180, 198]], [.45, [214, 222, 234]], [.8, [236, 240, 246]], [1, [250, 252, 255]]], v), [AW / 6, AD / 6], 3);
    TX.snowRock = hmTex(512, 512, (x, y) => { const w = fbm(x / 70, y / 30, 3), band = Math.sin((y + w * 50) / 512 * Math.PI * 2 * 6) * .5 + .5; return .5 * band + .4 * fbm(x / 20, y / 10, 4) + .1 * vnoise(x / 3, y / 3); },
      (v) => v > .72 ? ramp([[.72, [200, 208, 220]], [1, [244, 246, 250]]], v) : ramp([[0, [52, 54, 60]], [.4, [84, 86, 92]], [.72, [120, 122, 128]]], v), [1, 1], 7);
    TX.brick = hmTex(256, 256, (x, y) => { const row = Math.floor(y / 21), bx = (x + (row % 2 ? 26 : 0)) % 52, by = y % 21; const mortar = bx < 3 || by < 3; return mortar ? .15 : .55 + .3 * fbm(x / 9 + row, y / 9, 3) - (fbm(x / 40, y / 40, 2) > .7 ? .25 : 0); },
      (v) => v < .2 ? [120, 116, 108] : ramp([[.2, [92, 44, 34]], [.55, [140, 66, 48]], [1, [176, 96, 70]]], v), [1, 1], 5);
    TX.asphalt = hmTex(512, 512, (x, y) => .5 + .35 * fbm(x / 6, y / 6, 3) - (fbm(x / 60, y / 60, 3) > .66 ? .3 : 0) - (vnoise(x / 2, y / 2) > .93 ? .2 : 0),
      (v) => ramp([[0, [34, 34, 36]], [.5, [62, 62, 64]], [1, [96, 96, 98]]], v), [AW / 8, AD / 8], 3);
    TX.facade = hmTex(256, 512, (x, y) => { const win = (x % 64 > 14 && x % 64 < 50 && y % 64 > 16 && y % 64 < 52); return win ? .1 : .6 + .3 * fbm(x / 14, y / 14, 3) - (fbm(x / 50, y / 80, 2) > .7 ? .35 : 0); },
      (v) => v < .15 ? [18, 18, 22] : ramp([[.15, [70, 68, 66]], [.6, [128, 124, 118]], [1, [168, 162, 154]]], v), [1, 1], 4);
    TX.concrete = hmTex(256, 256, (x, y) => .7 + .25 * fbm(x / 20, y / 20, 4) - (vnoise(x / 4, y / 4) > .9 ? .5 : 0), (v) => ramp([[0, [70, 70, 68]], [.6, [150, 148, 140]], [1, [184, 180, 170]]], v), [1, 1], 3);
    return TX; }
  function displaced(geo, amp, sx, sy, strata) { const p = geo.attributes.position, n = geo.attributes.normal, v = new THREE.Vector3(), nv = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); nv.fromBufferAttribute(n, i); let d = (fbm(v.x * sx + 7, v.y * sy + v.z * sx, 4) - .5) * 2 * amp; if (strata) d += Math.round(v.y * strata) / strata * .0 + (Math.sin(v.y * 5 + fbm(v.x * .3, v.z * .3, 2) * 3) > .6 ? amp * .35 : 0); v.addScaledVector(nv, d); p.setXYZ(i, v.x, v.y, v.z); }
    geo.computeVertexNormals(); return geo; }
  function rockMesh(w, h, d) { const geo = displaced(new THREE.IcosahedronGeometry(1, 3), .22, 1.6, 1.6, 0); const t = textures().rock; const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({map: t.map, normalMap: t.normalMap, roughness: .95}));
    m.scale.set(w / 2 * 1.08, h / 1.8, d / 2 * 1.08); m.castShadow = m.receiveShadow = true; return m; }

  function worldUV(m, tile) { const g = m.geometry, uv = g.attributes.uv, P2 = g.parameters; if (!P2 || !uv) return m; const sx = m.scale.x, sy = m.scale.y, sz = m.scale.z, W2 = P2.width * sx, H2 = P2.height * sy, D2 = P2.depth * sz;
    const dims = [[D2, H2], [D2, H2], [W2, D2], [W2, D2], [W2, H2], [W2, H2]]; m.geometry = g.clone(); const u2 = m.geometry.attributes.uv; for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; u2.setXY(i, u2.getX(i) * dims[f][0] / tile, u2.getY(i) * dims[f][1] / tile); } u2.needsUpdate = true; return m; }
  function buildScene() {
    const T = textures(), TH = (MAPS[curMap] || MAPS.canyon).theme, SNOW = TH === "snow", HOUSE = TH === "house", FACT = TH === "factory", TRN = TH === "trench", URB = TH === "urban" || HOUSE || FACT;
    const P = {canyon: {fog: 0xd8c2a0, fn: 34, ff: 130, low: [.93, .83, .68], top: [.42, .6, .82], sun: 0xffe2b8, sunI: 1.7, hs: 0xbfd8ff, hg: 0xb07a48, hI: .62},
      snow: {fog: 0xc8d0dc, fn: 18, ff: 95, low: [.82, .85, .9], top: [.56, .62, .72], sun: 0xdfe8ff, sunI: .95, hs: 0xdde6f5, hg: 0x8a94a6, hI: .8},
      urban: {fog: 0xa89c8e, fn: 24, ff: 110, low: [.78, .7, .6], top: [.46, .5, .58], sun: 0xffd2a0, sunI: 1.25, hs: 0xc8ccd8, hg: 0x6a5e52, hI: .6}}[HOUSE ? "urban" : FACT ? "urban" : TRN ? "canyon" : TH];
    if (TRN) Object.assign(P, {fog: 0x9b9488, fn: 30, ff: 140, low: [.66, .62, .56], top: [.44, .48, .53], sun: 0xf0e2c8, sunI: 1.15, hs: 0xc9cdd3, hg: 0x5e4c3a, hI: .7});
    if (FACT) Object.assign(P, {fog: 0xaeb2b6, fn: 26, ff: 125, low: [.74, .76, .78], top: [.56, .61, .67], sun: 0xf2f4ff, sunI: .95, hs: 0xd3d9e2, hg: 0x5c5852, hI: .78});
    if (HOUSE) { const k = 1 - houseDark * .93; P.fog = new THREE.Color(0x3a3632).multiplyScalar(.35 + .65 * k).getHex(); P.fn = 4; P.ff = 26 + 20 * k; P.low = P.low.map(v => v * (.2 + .8 * k)); P.top = P.top.map(v => v * (.15 + .85 * k)); P.sunI *= .8 * k; P.hI = .08 + .5 * k; }
    scene = new THREE.Scene(); scene.fog = new THREE.Fog(P.fog, P.fn, P.ff); occluders = [];
    const sky = new THREE.Mesh(new THREE.SphereGeometry(120, 32, 16), new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false, uniforms: {sunDir: {value: new THREE.Vector3(-.5, .55, .4).normalize()}},
      vertexShader: "varying vec3 vW; void main(){ vW=(modelMatrix*vec4(position,1.0)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.0); }",
      fragmentShader: "uniform vec3 sunDir; varying vec3 vW; void main(){ vec3 d=normalize(vW); float h=d.y; vec3 c=mix(vec3(" + P.low.join(",") + "),vec3(" + P.top.join(",") + "),smoothstep(-.02,.5,h)); float s=max(dot(d,sunDir),0.); c+=vec3(1.,.85,.6)*pow(s,24.)*.6+vec3(1.,.95,.85)*pow(s,600.)*3.; gl_FragColor=vec4(c,1.); }"}));
    scene.add(sky);
    scene.add(new THREE.HemisphereLight(P.hs, P.hg, P.hI)); lamps = [];
    if (FACT) { const pipeM = S(0x9a4a3a, {roughness: .7, metalness: .4}), greyM = S(0x6e7378, {roughness: .6, metalness: .5}), steel = S(0x4a3a32, {roughness: .8, metalness: .4});
      for (let i = 0; i < 4; i++) { const z = -HZ * .6 + i * HZ * .4, y = 4.6 + (i % 2) * .9, L = AW * .7, m = i % 2 ? greyM : pipeM; const pp = cyl(scene, .38, .38, L, m, 0, y, z, 14); pp.rotation.z = Math.PI / 2; pp.castShadow = true;
        for (let k = -2; k <= 2; k++) { box(scene, .25, y, .25, steel, k * L / 5, y / 2, z + .6); box(scene, .25, y, .25, steel, k * L / 5, y / 2, z - .6); box(scene, .3, .2, 1.5, steel, k * L / 5, y - .5, z); } }
      for (const [fx2, fz2] of [[-HX + 6, -HZ + 6], [HX - 6, -HZ + 6], [-HX + 6, HZ - 6], [HX - 6, HZ - 6]]) { cyl(scene, .18, .26, 11, greyM, fx2, 5.5, fz2, 10); box(scene, 2.2, .3, .9, greyM, fx2, 11, fz2); for (const dx of [-.7, 0, .7]) { const hd = new THREE.Mesh(new THREE.BoxGeometry(.5, .45, .25), glow(0xfff6e0, 1.4)); hd.position.set(fx2 + dx, 11.4, fz2); scene.add(hd); } } }
    if (HOUSE && HB) { const cm = S(0x8d8a84, {roughness: .95}), ceil = new THREE.Mesh(new THREE.PlaneGeometry(HB.W + .4, HB.D + .4), cm); ceil.rotation.x = Math.PI / 2; ceil.position.set(HB.x0 + HB.W / 2, 3, 0); ceil.castShadow = true; scene.add(ceil);
      const fl2 = new THREE.Mesh(new THREE.PlaneGeometry(HB.W, HB.D), S(0x6b5a48, {roughness: .7})); fl2.rotation.x = -Math.PI / 2; fl2.position.set(HB.x0 + HB.W / 2, .012, 0); fl2.receiveShadow = true; scene.add(fl2);
      const lampOn = HB.L <= 6, lit = [0, 3, 8, 11].map(i => HB.rooms[i]).filter(Boolean);
      for (const rm of HB.rooms) { const panel = new THREE.Mesh(new THREE.BoxGeometry(1.2, .05, .3), lampOn ? glow(0xfff1d6, HB.L <= 3 ? 1.6 : .9) : S(0x333333)); panel.position.set(rm.x, 2.96, rm.z); scene.add(panel); }
      for (const rm of lit) { const pl = new THREE.PointLight(0xffe6c4, 0, 10, 1.8); pl.position.set(rm.x, 2.7, rm.z); pl.userData.base = HB.L <= 3 ? 1.5 : HB.L <= 6 ? .8 : 0; pl.userData.flick = HB.L >= 4; scene.add(pl); lamps.push(pl); } }
    const sun = new THREE.DirectionalLight(P.sun, P.sunI); sunL = sun; scene.add(sun.target); sun.position.set(-14, 20, 11); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, {left: -18, right: 18, top: 16, bottom: -16, near: 1, far: 70}); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; scene.add(sun);
    // sand floor (play area) and dunes beyond
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(AW, AD), new THREE.MeshStandardMaterial({map: (SNOW ? T.snowG : URB ? T.asphalt : T.ground).map, normalMap: (SNOW ? T.snowG : URB ? T.asphalt : T.ground).normalMap, normalScale: new THREE.Vector2(.8, .8), roughness: SNOW ? .75 : 1, color: TRN ? 0x8a7660 : 0xffffff})); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    const outG = new THREE.PlaneGeometry(260, 260, 90, 90); { const p = outG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), inside = Math.abs(x) < HX + 6 && Math.abs(y) < HZ + 6; p.setZ(i, inside ? -.05 : (fbm(x * .03, y * .03, 3) - .3) * 6); } outG.computeVertexNormals(); }
    const GT = SNOW ? T.snowG : URB ? T.asphalt : T.ground, g2 = GT.map.clone(), n2 = GT.normalMap.clone(); g2.needsUpdate = n2.needsUpdate = true; g2.repeat.set(40, 40); n2.repeat.set(40, 40);
    const outside = new THREE.Mesh(outG, new THREE.MeshStandardMaterial({map: g2, normalMap: n2, roughness: 1})); outside.rotation.x = -Math.PI / 2; outside.position.y = -.03; outside.receiveShadow = true; scene.add(outside);
    // canyon cliffs: layered sandstone walls on every side, displaced for ledges and overhangs
    const CL = SNOW ? T.snowRock : URB ? T.facade : T.sand;
    const cliffMat = (L, Hh) => { const m = CL.map.clone(), n = CL.normalMap.clone(); m.needsUpdate = n.needsUpdate = true; m.repeat.set(L / 14, Hh / 9); n.repeat.set(L / 14, Hh / 9); return new THREE.MeshStandardMaterial({map: m, normalMap: n, normalScale: new THREE.Vector2(1.3, 1.3), roughness: .97}); };
    const gapAt = [[0, -1, 9], [0, 1, 9]]; // two open canyon mouths for depth (behind the walls, not walkable)
    for (const [cx, cz, L, ry] of [[0, -HZ - 1.2, AW + 8, 0], [0, HZ + 1.2, AW + 8, Math.PI], [-HX - 1.2, 0, AD + 8, Math.PI / 2], [HX + 1.2, 0, AD + 8, -Math.PI / 2]]) {
      const Hh = 13, geo = new THREE.PlaneGeometry(L, Hh, Math.round(L * 2.2), 46), p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) + Hh / 2, f = fbm(x * .12 + cx, y * .25, 4), ledge = Math.sin(y * 1.7 + fbm(x * .05, cz, 2) * 4) > .55 ? .55 : 0, bulge = (fbm(x * .04 + 9, cz * .1, 2) - .5) * 3.5;
        const top = Hh - 2.5 + fbm(x * .07 + cz, 3, 3) * 5; let yy = Math.min(y, top + (y > top ? 0 : 0)); p.setXYZ(i, x, yy, -(f * 1.6 + ledge + bulge * (y / Hh) + (y < 1 ? 0 : .2))); }
      if (URB) { // a wall of bombed-out tower blocks instead of cliffs
        const grp = new THREE.Group(); grp.position.set(cx, 0, cz); grp.rotation.y = ry; scene.add(grp); let x0 = -L / 2;
        while (x0 < L / 2) { const bw = 5 + rnd() * 6, bh = 8 + rnd() * 14, bd = 6; const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), new THREE.MeshStandardMaterial({map: (() => { const t2 = T.facade.map.clone(); t2.needsUpdate = true; t2.repeat.set(bw / 4, bh / 8); return t2; })(), normalMap: T.facade.normalMap, roughness: .95}));
          m.position.set(x0 + bw / 2, bh / 2 - rnd() * .5, -bd / 2 - .6); m.castShadow = m.receiveShadow = true; grp.add(m); if (rnd() < .4) smokers.push([cx + Math.cos(ry) * (x0 + bw / 2), bh, cz - Math.sin(ry) * (x0 + bw / 2)]); x0 += bw + rnd() * .6; }
        continue; }
      geo.computeVertexNormals(); const m = new THREE.Mesh(geo, cliffMat(L, Hh)); m.position.set(cx, 0, cz); m.rotation.y = ry; m.receiveShadow = true; m.castShadow = true; scene.add(m);
      // cliff-top shelf and scrub
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(L, 1, 14), cliffMat(L, 2)); shelf.position.set(0, 0, 0); const grp = new THREE.Group(); grp.position.set(cx, 0, cz); grp.rotation.y = ry; shelf.position.set(0, 11.2, -8.5); grp.add(shelf); scene.add(grp);
      for (let i = 0; i < L / (SNOW ? 3 : 6); i++) { const tr = SNOW ? pineTree(1 + rnd() * .8) : desertTree(.8 + rnd() * .7); tr.position.set(-L / 2 + rnd() * L, 11.7, -3 - rnd() * 8); grp.add(tr); } }
    // compounds, low cover, rocks
    const WT = SNOW ? T.brick : URB ? T.concrete : T.adobe;
    const wallMats = {}; const wallMat = col => wallMats[col] || (wallMats[col] = (() => { const m = WT.map.clone(), n = WT.normalMap.clone(); m.needsUpdate = n.needsUpdate = true; const c = SNOW ? new THREE.Color(0xffffff) : new THREE.Color(col).lerp(new THREE.Color(0xffffff), .35);
      return new THREE.MeshStandardMaterial({map: m, normalMap: n, color: c, roughness: .95}); })());
    const occ = (m, x, z, w, d) => { m.material = [].concat(m.material).map(x2 => { const c = x2.clone(); c.transparent = true; return c; }); if (m.material.length === 1) m.material = m.material[0]; occluders.push({m, x, z, w, d}); return m; };
    const sandbagM = (() => { const t = hmTex(256, 128, (x, y) => { const r = Math.floor(y / 42), xx = (x + (r % 2 ? 32 : 0)) % 64 - 32, yy = y % 42 - 21; return Math.max(0, 1 - (xx * xx) / 900 - (yy * yy) / 380) * .8 + .2 * vnoise(x / 3, y / 3); }, (v) => ramp([[0, [70, 58, 40]], [.4, [150, 128, 90]], [1, [190, 168, 124]]], v), [2, 1], 6); return new THREE.MeshStandardMaterial({map: t.map, normalMap: t.normalMap, roughness: 1}); })();
    const concM = new THREE.MeshStandardMaterial({map: T.concrete.map, normalMap: T.concrete.normalMap, roughness: .9});
    const crateM = S(0xffffff, {map: tex(128, 128, (g) => { g.fillStyle = "#5d5a3a"; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? "#54512f" : "#67643f"; g.fillRect(0, i * 21, 128, 20); } g.strokeStyle = "#35321c"; g.lineWidth = 10; g.strokeRect(5, 5, 118, 118); g.fillStyle = "#d8d2b8"; g.font = "800 20px Arial"; g.fillText("7.62 MM", 26, 70); }), roughness: .85});
    const barrelM = S(0xffffff, {map: tex(128, 128, (g) => { g.fillStyle = "#4a3a2a"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#7a4a22"; for (let i = 0; i < 70; i++) g.fillRect(rnd() * 128, rnd() * 128, 7, 4); g.fillStyle = "rgba(0,0,0,.35)"; for (const y of [12, 60, 110]) g.fillRect(0, y, 128, 6); }), roughness: .7, metalness: .35});
    for (const [x, z, w, d, h, col, kind] of COVER) {
      if (kind === "wall") { const n = Math.max(1, Math.round(Math.max(w, d) / 1.3)); for (let i = 0; i < n; i++) { const hh = h * (.72 + rnd() * .35), along = w > d;
          const px = along ? x - w / 2 + (i + .5) * w / n : x, pz = along ? z : z - d / 2 + (i + .5) * d / n, pw = along ? w / n + .01 : w, pd = along ? d : d / n + .01; occ(worldUV(box(scene, pw, hh, pd, wallMat(col), px, hh / 2, pz), 2.2), px, pz, pw, pd); }
        box(scene, w + .08, .14, d + .08, S(0x6b5640, {roughness: 1}), x, .07, z); continue; }
      if (kind === "window") { const m = wallMat(col); occ(worldUV(box(scene, w, 1, d, m, x, .5, z), 2.2), x, z, w, d); occ(worldUV(box(scene, w, h - 2.05, d, m, x, 2.05 + (h - 2.05) / 2, z), 2.2), x, z, w, d); box(scene, w > d ? w : d + .04, .07, w > d ? d + .08 : d, S(0x4a3624, {roughness: .8}), x, 1.02, z); continue; }
      if (kind === "cinder") { occ(worldUV(box(scene, w, h, d, wallMat(0xb59a78), x, h / 2, z), 2.2), x, z, w, d); continue; }
      if (kind === "sand") { worldUV(box(scene, w, h, d, sandbagM, x, h / 2, z), 1.3); continue; }
      if (kind === "wire") { const along = d > w, L = Math.max(w, d), n = Math.max(2, Math.round(L / 1.6)), post = S(0x4a3b2c, {roughness: 1}), wm = new THREE.LineBasicMaterial({color: 0x2c2a28}), g = new THREE.Group(), pts = [];
        for (let i = 0; i <= n; i++) { const u = -L / 2 + i * L / n; box(g, .07, h + .15, .07, post, along ? 0 : u, (h + .15) / 2, along ? u : 0).rotation.x = (i % 2 ? .18 : -.18); }
        for (let i = 0; i < n * 10; i++) { const u = -L / 2 + i * L / (n * 10), a = i * 1.9, y = .45 + Math.sin(a) * .32, o = Math.cos(a) * .22; pts.push(new THREE.Vector3(along ? o : u, y, along ? u : o)); }
        for (const yy of [.2, h]) { pts.push(new THREE.Vector3(along ? 0 : L / 2, yy, along ? L / 2 : 0)); pts.push(new THREE.Vector3(along ? 0 : -L / 2, yy, along ? -L / 2 : 0)); }
        g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wm)); g.position.set(x, 0, z); scene.add(g); continue; }
      if (kind === "jersey") { worldUV(box(scene, w, h * .45, d, concM, x, h * .225, z), 1.5); worldUV(box(scene, w > d ? w : d * .55, h * .55, w > d ? d * .55 : d, concM, x, h * .72, z), 1.5); continue; }
      if (kind === "car") { const along = d > w, g = new THREE.Group(), burnt = S(0x2a2420, {roughness: .7, metalness: .35}), rust = S(0x7a4420, {roughness: .95});
        box(g, 1.7, .55, 3.4, burnt, 0, .45, 0); box(g, 1.5, .5, 1.7, rust, 0, .95, -.2); box(g, 1.52, .05, 1.2, S(0x0e0e0e), 0, 1.2, -.2); for (const [a, b] of [[-.8, -1.1], [.8, -1.1], [-.8, 1.1], [.8, 1.1]]) cyl(g, .3, .3, .25, S(0x151515), a, .3, b, 12).rotation.z = Math.PI / 2;
        g.position.set(x, 0, z); if (!along) g.rotation.y = Math.PI / 2; g.rotation.z = (rnd() - .5) * .06; g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); scene.add(g); smokers.push([x, 1.3, z]); continue; }
      if (kind === "crate") { box(scene, w, h, d, crateM, x, h / 2, z); continue; }
      if (kind === "container" || kind === "fence") { const fenceK = kind === "fence", base = fenceK ? "#3f63a8" : ["#b5652a", "#2f5f9e", "#8e2f28", "#3f6b3a", "#c49a3a"][(Math.abs(x * 7 + z * 13) | 0) % 5];
        const ct = tex(128, 128, g => { g.fillStyle = base; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "rgba(0,0,0,.18)" : "rgba(255,255,255,.1)"; g.fillRect(i * 8, 0, 4, 128); } g.fillStyle = "rgba(60,30,10,.35)"; for (let i = 0; i < 40; i++) g.fillRect(rnd() * 128, rnd() * 128, 2 + rnd() * 6, 1 + rnd() * 3); });
        const mat = S(0xffffff, {map: ct, roughness: .75, metalness: .35}); occ(worldUV(box(scene, w, h, d, mat, x, h / 2, z), fenceK ? 2.5 : 3), x, z, w, d);
        if (!fenceK) { const along = d > w; for (const s2 of [-1, 1]) box(scene, along ? w + .04 : .06, .08, along ? .06 : d + .04, S(0x2a2a2a, {metalness: .6}), along ? x : x + s2 * w / 2, h - .05, along ? z + s2 * d / 2 : z); } continue; }
      if (kind === "barrel") { cyl(scene, w / 2, w / 2, h, barrelM, x, h / 2, z, 20); const fire = new THREE.Mesh(new THREE.ConeGeometry(w / 2.4, .6, 10), glow(0xff8a2a, 2.6)); fire.position.set(x, h + .3, z); fire.name = "flame"; scene.add(fire);
        const fl = new THREE.PointLight(0xff8a3c, 1.4, 6, 2); fl.position.set(x, h + .6, z); fl.name = "fireLight"; scene.add(fl); continue; }
      if (kind === "rock" || kind === "tower") { const r = rockMesh(w, kind === "tower" ? 4.2 : h * 1.3, d); r.position.set(x, kind === "tower" ? 1.6 : h * .45, z); r.rotation.y = rnd() * 6; scene.add(r); occluders.push({m: r, x, z, w, d}); continue; }
    }
    // small rocks, dry brush and tufts (visual only)
    { const sm = new THREE.InstancedMesh(displaced(new THREE.IcosahedronGeometry(1, 1), .25, 2, 2, 0), new THREE.MeshStandardMaterial({map: T.rock.map, normalMap: T.rock.normalMap, roughness: .95}), 260), q = new THREE.Matrix4(); let n = 0;
      for (let i = 0; i < 260; i++) { const x = (rnd() - .5) * AW, z = (rnd() - .5) * AD; if (blockedAt(x, z, .35) || inHouse(x, z)) continue; const sz = .05 + rnd() * .18; q.compose(new THREE.Vector3(x, sz * .4, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 3, rnd() * 3, 0)), new THREE.Vector3(sz * 1.3, sz, sz)); sm.setMatrixAt(n++, q); }
      sm.count = n; sm.castShadow = true; sm.receiveShadow = true; scene.add(sm); }
    const brushT = tex(128, 128, (g) => { g.clearRect(0, 0, 128, 128); for (let i = 0; i < 55; i++) { g.strokeStyle = ["#6b5a32", "#8a7442", "#5a4a28", "#9a8a5a", "#6d7040"][i % 5]; g.lineWidth = 1.5 + rnd() * 2; g.beginPath(); let x = 64 + (rnd() - .5) * 20, y = 128; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (rnd() - .5) * 30; y -= 14 + rnd() * 18; g.lineTo(x, y); } g.stroke(); } });
    const brushM = new THREE.MeshStandardMaterial({map: brushT, color: SNOW ? 0xb0b6a0 : URB ? 0x8a8676 : 0xffffff, transparent: true, alphaTest: .35, side: THREE.DoubleSide, roughness: 1});
    for (let i = 0; i < (URB ? 30 : 150); i++) { const x = (rnd() - .5) * (AW - 1), z = (rnd() - .5) * (AD - 1); if (blockedAt(x, z, .6) || inHouse(x, z)) continue; const s2 = .5 + rnd() * .7, b = new THREE.Group(); for (let k = 0; k < 3; k++) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(s2 * 1.2, s2), brushM); pl.position.y = s2 / 2; pl.rotation.y = k * Math.PI / 3; b.add(pl); } b.position.set(x, 0, z); scene.add(b); }
    for (let i = 0; i < (URB ? 8 : 26); i++) { const x = (rnd() - .5) * (AW - 4), z = (rnd() - .5) * (AD - 4); if (blockedAt(x, z, 1.4) || inHouse(x, z)) continue; const tr = SNOW ? pineTree(.8 + rnd() * .5) : URB ? deadTree(.8 + rnd() * .3) : desertTree(.7 + rnd() * .4); tr.position.set(x, 0, z); scene.add(tr); }
    if (SNOW) for (let i = 0; i < 40; i++) { const x = (rnd() - .5) * AW, z = (rnd() - .5) * AD; if (blockedAt(x, z, .9)) continue; const dr = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), S(0xf2f5fa, {roughness: .8})); dr.scale.set(1 + rnd() * 1.4, .18 + rnd() * .2, .7 + rnd()); dr.position.set(x, 0, z); dr.rotation.y = rnd() * 3; dr.receiveShadow = true; scene.add(dr); }
    // floating dust in the sunlight
    { const n = SNOW ? 2200 : 700, gd = new THREE.BufferGeometry(), pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = (rnd() - .5) * 36; pos[i * 3 + 1] = rnd() * (SNOW ? 12 : 6); pos[i * 3 + 2] = (rnd() - .5) * 36; } gd.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const dt2 = tex(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, "rgba(255,240,210,1)"); gr.addColorStop(1, "rgba(255,240,210,0)"); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
      dust = new THREE.Points(gd, new THREE.PointsMaterial({map: dt2, color: SNOW ? 0xffffff : URB ? 0x9a948c : 0xffe8c0, size: SNOW ? .09 : URB ? .05 : .035, transparent: true, opacity: SNOW ? .9 : .5, depthWrite: false, blending: SNOW || URB ? THREE.NormalBlending : THREE.AdditiveBlending}));
      dust.userData.fall = SNOW ? -1.3 : URB ? -.25 : .08; dust.userData.top = SNOW ? 12 : 6; scene.add(dust); }
    board = tex(512, 256, () => {}); drawBoard(); ticker = null;
    // spawn points: sandbag rings with team flags
    for (const [x, z] of SPAWNS) { const m = new THREE.Mesh(new THREE.RingGeometry(.7, .8, 28), new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: .25, depthWrite: false})); m.rotation.x = -Math.PI / 2; m.position.set(x, .02, z); scene.add(m); }
    // medkit template
    medkit = new THREE.Group(); box(medkit, .55, .36, .36, S(0x4a5a3a, {roughness: .8}), 0, 0, 0); box(medkit, .2, .07, .02, S(0xe0352b), 0, 0, .19); box(medkit, .07, .2, .02, S(0xe0352b), 0, 0, .19); box(medkit, .2, .05, .12, S(0x222222), 0, .2, 0);
    const mr = new THREE.Mesh(new THREE.TorusGeometry(.5, .03, 6, 30), glow(0x5dff9b, 1.4)); mr.rotation.x = Math.PI / 2; mr.position.y = -.5; medkit.add(mr); medkit.visible = false; medkit.userData = {t: 6, at: 0}; scene.add(medkit);
    crowd = {list: [], cheer: 0};
    if (!cam) cam = new THREE.PerspectiveCamera(72, 16 / 10, .05, 300);
    fx = makeFx();
  }
  function pineTree(s) { const g = new THREE.Group(); cyl(g, .07 * s, .1 * s, .9 * s, S(0x4a3828, {roughness: 1}), 0, .45 * s, 0, 6);
    for (let i = 0; i < 4; i++) { const r2 = (1 - i * .2) * .9 * s, h2 = .9 * s, y = .7 * s + i * .55 * s; const c2 = new THREE.Mesh(new THREE.ConeGeometry(r2, h2, 9), S(0x243a2a, {roughness: .95})); c2.position.y = y; c2.castShadow = true; g.add(c2);
      const sn = new THREE.Mesh(new THREE.ConeGeometry(r2 * .85, h2 * .35, 9), S(0xf0f4fa, {roughness: .8})); sn.position.y = y + h2 * .28; g.add(sn); } return g; }
  function deadTree(s) { const g = new THREE.Group(), bark = S(0x2e2620, {roughness: 1}); cyl(g, .08 * s, .14 * s, 2.4 * s, bark, 0, 1.2 * s, 0, 7);
    for (let i = 0; i < 5; i++) { const b = cyl(g, .025 * s, .05 * s, 1 * s, bark, 0, (1.2 + i * .25) * s, 0, 5); b.rotation.z = (i % 2 ? 1 : -1) * (.6 + rnd() * .5); b.rotation.y = rnd() * 6; b.position.x = Math.sin(b.rotation.z) * -.4 * s; } return g; }
  function desertTree(s) { const g = new THREE.Group(), bark = S(0x5a4632, {roughness: 1}), leaf = S(0x6f7a3a, {roughness: .95}); let y = 0, x = 0;
    for (let i = 0; i < 4; i++) { const seg = cyl(g, .07 * s, .09 * s, .7 * s, bark, x, y + .35 * s, 0, 6); seg.rotation.z = (i % 2 ? .25 : -.2); x += (i % 2 ? -.1 : .12) * s; y += .66 * s; }
    for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(displaced(new THREE.IcosahedronGeometry(1, 1), .2, 2, 2, 0), leaf); c.scale.set(.75 * s, .22 * s, .6 * s); c.position.set(x + (rnd() - .5) * 1.2 * s, y + rnd() * .3 * s, (rnd() - .5) * 1.1 * s); c.castShadow = true; g.add(c); } return g; }
  function placeCrowd(t) { if (!crowd.torso) return; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), e = new THREE.Euler();
    for (const c of crowd.list) { const jump = crowd.cheer > 0 ? Math.max(0, Math.sin(t * 14 + c.ph)) * .35 * Math.min(1, crowd.cheer) : Math.max(0, Math.sin(t * 1.5 + c.ph)) * .03; const y = c.y + .45 + jump;
      e.set(0, c.sz > 0 ? Math.PI : 0, 0); q.setFromEuler(e); p.set(c.x, y, c.z); m.compose(p, q, s); crowd.torso.setMatrixAt(c.i, m); p.set(c.x, y + .42, c.z); m.compose(p, q, s); crowd.head.setMatrixAt(c.i, m);
      p.set(c.x, y + (crowd.cheer > 0 ? .55 : .05), c.z); m.compose(p, q, s); crowd.arms.setMatrixAt(c.i, m); }
    crowd.torso.instanceMatrix.needsUpdate = crowd.head.instanceMatrix.needsUpdate = crowd.arms.instanceMatrix.needsUpdate = true; }
  function drawBoard() { const c = board.userData.c || (board.userData.c = board.image); const g = c.getContext("2d"), w = c.width, h = c.height; g.fillStyle = "#06070c"; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 4) for (let y = 0; y < h; y += 4) { g.fillStyle = "rgba(255,255,255,.025)"; g.fillRect(x, y, 2, 2); }
    g.textAlign = "center"; g.font = "900 34px 'Arial Black',Arial"; g.fillStyle = "#ffd23f"; g.fillText((blades() ? "BLADES" : "GUNS") + " · ROUND " + round, w / 2, 46);
    const a = ents[0] ? ents[0].kills : 0, b = ents[1] ? ents[1].kills : 0; g.font = "900 110px 'Arial Black',Arial"; g.fillStyle = "#4fb3ff"; g.fillText(a, w * .25, 170); g.fillStyle = "#ff5a5a"; g.fillText(b, w * .75, 170);
    g.fillStyle = "#fff"; g.font = "900 60px Arial"; g.fillText("–", w / 2, 160); g.font = "800 26px Arial"; g.fillStyle = "#cfd6e4"; g.fillText("YOU", w * .25, 222); g.fillText("BOT · " + D().label.toUpperCase(), w * .75, 222); board.needsUpdate = true; }


  /* ---------- weapon models ---------- */
  let _flashTex; function flashTex() { if (_flashTex) return _flashTex; _flashTex = tex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 2, 64, 64, 60); gr.addColorStop(0, "rgba(255,255,230,1)"); gr.addColorStop(.3, "rgba(255,200,80,.9)"); gr.addColorStop(1, "rgba(255,120,0,0)"); g.fillStyle = gr; g.beginPath();
      for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, r = i % 2 ? 22 : 62; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.fill(); }); return _flashTex; }
  const SKINS = {}; function skinMats(id) { if (!id) return null; if (SKINS[id]) return SKINS[id]; let poly = null, metal = null;
    const tex = draw => { const cv = document.createElement("canvas"); cv.width = cv.height = 128; const g = cv.getContext("2d"); draw(g); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t; };
    if (id === "desert") poly = S(0xffffff, {map: Avatar.camoTex("#b49a6a", ["#8c744c", "#d6c49a", "#6e5d3e"]), roughness: .8});
    else if (id === "digital") poly = S(0xffffff, {map: tex(g => { const c = ["#5d6670", "#3c434b", "#8a939c", "#24292e"]; for (let y = 0; y < 128; y += 8) for (let x = 0; x < 128; x += 8) { g.fillStyle = c[(Math.random() * 4) | 0]; g.fillRect(x, y, 8, 8); } }), roughness: .7});
    else if (id === "tiger") poly = S(0xffffff, {map: tex(g => { g.fillStyle = "#e07b1a"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#151515"; for (let i = 0; i < 9; i++) { const x = i * 15 + Math.random() * 6; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 18, 40, x - 12, 80, x + 8, 128); g.lineTo(x + 14, 128); g.bezierCurveTo(x - 4, 80, x + 24, 40, x + 7, 0); g.fill(); } }), roughness: .6});
    else if (id === "gold") { poly = S(0xffc93c, {metalness: .55, roughness: .26, emissive: 0x4a3000, emissiveIntensity: .55}); metal = S(0xd9a520, {metalness: .55, roughness: .32, emissive: 0x332000, emissiveIntensity: .45}); }
    else if (id === "diamond") { poly = S(0xaeeeff, {metalness: .2, roughness: .06, emissive: 0x2a8fb5, emissiveIntensity: .45}); metal = S(0xe8fbff, {metalness: .3, roughness: .08, emissive: 0x5fb8d8, emissiveIntensity: .3}); }
    if (poly && poly.map && !metal) { metal = poly.clone(); metal.color.setScalar(.72); metal.metalness = .35; metal.roughness = .5; }
    return (SKINS[id] = {poly, metal}); }
  function gunsmith() { const G = Object.assign({sights: []}, (ctx && ctx.gs) || {}); G.sight = G.sights.includes(opts.sight) ? opts.sight : null; return G; }
  const takesAtt = W => !W.melee && !W.rocket && !W.lob && !W.spin;
  function attFor(W) { if (!takesAtt(W)) return null; const G = gunsmith(); return {sight: G.sight, light: G.light, laser: G.laser, supp: G.supp, grip: G.grip}; }
  const myAtt = e => !e.isBot && e === ents[0] ? attFor(e.W) : null;
  function gunModel(W, skin, att) {
    const sk = skinMats(skin), g = new THREE.Group(), poly = (sk && sk.poly) || S(0x34363b, {roughness: .55, metalness: .2}), metal = (sk && sk.metal) || S(0x4a4d53, {metalness: .75, roughness: .3}), fde = (sk && sk.poly) || S(0x9a8462, {roughness: .65}), dark = poly;
    let barrel = null, mz = W.len + .16, sightY = .09;
    const P = {ar: {rec: .4, bar: .2, hg: .28, mag: "curved", stock: "col", sight: "holo", fde: true, fg: true}, lmg: {rec: .48, bar: .32, hg: .34, mag: "box", stock: "fixed", sight: "red", bipod: true},
      smg: {rec: .28, bar: .08, hg: .14, mag: "straight", stock: "fold", sight: "red"}, sg: {rec: .34, bar: .3, hg: .22, mag: "tube", stock: "fixed", sight: "iron", fde: true},
      raider: {rec: .4, bar: .18, hg: .26, mag: "curved", stock: "fixed", sight: "iron", fde: true}, pdw: {rec: .24, bar: .06, hg: .12, mag: "straight", stock: "fold", sight: "holo"},
      dbl: {rec: .3, bar: .42, hg: .22, mag: "tube", stock: "fixed", sight: "iron", fde: true}, dmr: {rec: .44, bar: .34, hg: .3, mag: "straight", stock: "fixed", sight: "scope", fde: true},
      sniper: {rec: .5, bar: .5, hg: .3, mag: "box", stock: "fixed", sight: "scope", bipod: true}}[W.id];
    const sk2 = P && att && att.sight ? att.sight : P && P.sight;
    if (P) { const rec = P.rec, front = rec - .15, hgM = P.fde ? fde : poly;
      box(g, .068, .1, rec, metal, 0, 0, rec / 2 - .15); box(g, .05, .014, rec * .95, poly, 0, .057, rec / 2 - .16); for (let z = -.13; z < front - .02; z += .025) box(g, .052, .004, .008, metal, 0, .066, z);
      box(g, .02, .03, .05, metal, .04, .02, .02); // charging handle / ejection port cover
      box(g, .078, .082, P.hg, hgM, 0, .002, front + P.hg / 2); for (let k = 0; k < 3; k++) box(g, .08, .012, .04, poly, 0, -.03 + k * .025, front + P.hg * .3 + k * .05);
      const bz = front + P.hg; cyl(g, .012, .012, P.bar, metal, 0, .005, bz + P.bar / 2, 10).rotation.x = Math.PI / 2; if (W.id === "dbl") { cyl(g, .016, .016, P.bar + P.hg, metal, -.017, .012, front + (P.bar + P.hg) / 2, 10).rotation.x = Math.PI / 2; cyl(g, .016, .016, P.bar + P.hg, metal, .017, .012, front + (P.bar + P.hg) / 2, 10).rotation.x = Math.PI / 2; } cyl(g, .02, .02, .06, poly, 0, .005, bz + P.bar + .03, 10).rotation.x = Math.PI / 2; mz = bz + P.bar + .07;
      if (P.mag === "curved") for (let k = 0; k < 3; k++) { const m = box(g, .045, .075, .07, poly, 0, -.085 - k * .062, .08 + k * .022); m.rotation.x = -.18 - k * .12; }
      if (P.mag === "straight") box(g, .035, .2, .045, poly, 0, -.14, .06); if (P.mag === "box") { box(g, .11, .14, .14, S(0x3a3d2c, {roughness: .7}), -.02, -.1, .08); box(g, .02, .05, .1, metal, .05, -.03, .08); }
      if (P.mag === "tube") cyl(g, .018, .018, P.hg + P.bar * .7, metal, 0, -.045, front + (P.hg + P.bar * .7) / 2, 10).rotation.x = Math.PI / 2;
      const gr = box(g, .035, .1, .05, poly, 0, -.085, -.07); gr.rotation.x = .32; box(g, .012, .04, .05, metal, 0, -.055, -.02);
      if (P.stock === "col") { cyl(g, .016, .016, .2, metal, 0, .0, -.25, 8).rotation.x = Math.PI / 2; box(g, .05, .11, .05, P.fde ? fde : poly, 0, -.02, -.36); box(g, .052, .12, .015, S(0x111111, {roughness: .9}), 0, -.02, -.39); }
      if (P.stock === "fixed") { const st = box(g, .052, .085, .26, P.fde ? fde : poly, 0, -.02, -.28); st.rotation.x = -.06; box(g, .054, .1, .015, S(0x111111), 0, -.03, -.41); }
      if (P.stock === "fold") { for (const y of [-.02, .03]) box(g, .012, .012, .2, metal, .03, y, -.24); box(g, .015, .08, .02, metal, .03, .0, -.34); }
      if (sk2 === "holo") { box(g, .05, .025, .08, poly, 0, .078, .1); for (const [x2, y2, w2, h2] of [[-.034, .118, .005, .062], [.034, .118, .005, .062], [0, .149, .073, .005]]) box(g, w2, h2, .06, poly, x2, y2, .1);
        const gl = new THREE.Mesh(new THREE.PlaneGeometry(.063, .058), new THREE.MeshBasicMaterial({color: 0x9fd8ff, transparent: true, opacity: .12, depthWrite: false})); gl.position.set(0, .118, .1); g.add(gl);
        const ret = new THREE.Mesh(new THREE.RingGeometry(.007, .009, 20), glow(0xff3030, 3)); ret.position.set(0, .118, .095); ret.rotation.y = Math.PI; g.add(ret); const dot = new THREE.Mesh(new THREE.CircleGeometry(.0018, 8), glow(0xff3030, 3)); dot.position.set(0, .118, .094); dot.rotation.y = Math.PI; g.add(dot); sightY = .118; }
      if (sk2 === "red") { cyl(g, .022, .022, .08, poly, 0, .092, .08, 16).rotation.x = Math.PI / 2; const dot = new THREE.Mesh(new THREE.CircleGeometry(.003, 8), glow(0xff2a2a, 3)); dot.position.set(0, .092, .04); dot.rotation.y = Math.PI; g.add(dot); sightY = .092; }
      if (sk2 === "iron") { box(g, .006, .03, .006, metal, 0, .072, mz - .05); box(g, .03, .02, .01, metal, 0, .07, -.05); sightY = .08; }
      if (sk2 === "scope") { for (const z of [-.02, .14]) box(g, .02, .03, .02, metal, 0, .07, z); cyl(g, .027, .027, .24, poly, 0, .104, .06, 16).rotation.x = Math.PI / 2; for (const [z, r] of [[-.07, .033], [.19, .036]]) cyl(g, r, r, .04, poly, 0, .104, z, 16).rotation.x = Math.PI / 2;
        const lens = new THREE.Mesh(new THREE.CircleGeometry(.026, 16), S(0x1b3a5c, {metalness: .9, roughness: .05, emissive: 0x0a2240, emissiveIntensity: .6})); lens.position.set(0, .104, .211); g.add(lens); sightY = .104; g.userData.scope = true; }
      if (P.fg || (att && att.grip)) box(g, .028, .075, .03, poly, 0, -.075, front + P.hg * .55);
      if (P.bipod) for (const x2 of [-.025, .025]) box(g, .008, .008, .2, metal, x2, -.04, front + P.hg - .05);
      g.userData.grip = new THREE.Vector3(0, -.1, -.06); g.userData.fore = new THREE.Vector3(0, -.045, front + P.hg * .55); }
    else if (W.small) { box(g, .036, .045, W.len, metal, 0, .03, W.len / 2 - .08); box(g, .032, .03, W.len * .85, poly, 0, -.005, W.len / 2 - .1); const gr = box(g, .032, .1, .05, poly, 0, -.06, -.06); gr.rotation.x = .25;
      if (W.id === "hand") { cyl(g, .028, .028, .06, metal, 0, .02, .02, 10).rotation.x = Math.PI / 2; cyl(g, .012, .012, .16, metal, 0, .035, .2, 10).rotation.x = Math.PI / 2; } box(g, .004, .012, .006, metal, 0, .058, W.len - .1); box(g, .02, .01, .006, metal, 0, .056, -.06);
      mz = W.len + .02; sightY = .06; g.userData.grip = new THREE.Vector3(0, -.06, -.05); g.userData.fore = null; }
    else if (W.id === "baz") { cyl(g, .085, .085, W.len, S(0x55602e, {roughness: .7}), 0, .04, W.len / 2 - .35, 16).rotation.x = Math.PI / 2; for (const z of [-.3, W.len - .4]) cyl(g, .095, .095, .05, metal, 0, .04, z, 16).rotation.x = Math.PI / 2;
      box(g, .035, .12, .05, poly, 0, -.08, .05); box(g, .035, .1, .05, poly, 0, -.07, .35); box(g, .03, .08, .12, metal, -.09, .13, .2); sightY = .13; mz = W.len - .3; g.userData.grip = new THREE.Vector3(0, -.1, .05); g.userData.fore = new THREE.Vector3(0, -.1, .35); }
    else if (W.id === "gl") { box(g, .07, .1, .3, poly, 0, 0, .0); cyl(g, .048, .048, .36, metal, 0, .02, .3, 14).rotation.x = Math.PI / 2; cyl(g, .052, .052, .05, poly, 0, .02, .46, 14).rotation.x = Math.PI / 2; const gr = box(g, .035, .1, .05, poly, 0, -.085, -.07); gr.rotation.x = .32;
      box(g, .05, .09, .22, S(0x9a8462, {roughness: .65}), 0, -.02, -.24); box(g, .006, .03, .006, metal, 0, .08, .4); sightY = .08; mz = .5; g.userData.grip = new THREE.Vector3(0, -.1, -.06); g.userData.fore = new THREE.Vector3(0, -.04, .3); }
    else if (W.id === "rpg") { cyl(g, .065, .065, W.len, S(0x4b5320, {roughness: .7}), 0, .03, W.len / 2 - .25, 16).rotation.x = Math.PI / 2; cyl(g, .085, .065, .12, poly, 0, .03, W.len - .3, 16).rotation.x = Math.PI / 2;
      box(g, .035, .11, .05, poly, 0, -.07, .05); box(g, .035, .1, .05, poly, 0, -.07, .3); box(g, .04, .05, .1, metal, -.07, .1, .25); sightY = .1;
      const rk = new THREE.Mesh(new THREE.ConeGeometry(.07, .22, 12), S(0x6b6b5a, {metalness: .5})); rk.rotation.x = Math.PI / 2; rk.position.set(0, .03, W.len - .14); g.add(rk); g.userData.loaded = rk; mz = W.len - .05;
      g.userData.grip = new THREE.Vector3(0, -.1, .05); g.userData.fore = new THREE.Vector3(0, -.1, .3); }
    else if (W.id === "mini") { box(g, .18, .18, .34, poly, 0, -.02, .05); barrel = new THREE.Group(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; cyl(barrel, .018, .018, W.len, metal, Math.cos(a) * .05, Math.sin(a) * .05, 0, 6).rotation.x = Math.PI / 2; }
      cyl(barrel, .085, .085, .04, poly, 0, 0, W.len / 2 - .05, 14).rotation.x = Math.PI / 2; barrel.position.set(0, 0, W.len / 2 + .2); g.add(barrel); box(g, .12, .18, .14, S(0x3a3d2c), -.15, -.04, .02); box(g, .03, .12, .05, poly, 0, .14, -.05); mz = W.len + .22; sightY = .2;
      g.userData.grip = new THREE.Vector3(0, -.11, -.08); g.userData.fore = new THREE.Vector3(0, .14, -.05); }
    const flash = new THREE.Sprite(new THREE.SpriteMaterial({map: flashTex(), color: 0xffd28a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false})); flash.scale.setScalar(W.id === "rpg" || W.id === "sg" ? .7 : .42); flash.position.set(0, .005, mz + .04); flash.visible = false; g.add(flash);
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    if (att) { const z0 = mz;
      if (att.light) { cyl(g, .015, .015, .07, metal, .032, -.012, z0 - .13, 12).rotation.x = Math.PI / 2; const ln = new THREE.Mesh(new THREE.CircleGeometry(.013, 12), glow(0xfff6d8, 2)); ln.position.set(.032, -.012, z0 - .094); g.add(ln); }
      if (att.laser) { box(g, .02, .022, .055, poly, -.03, -.014, z0 - .13); const ld = new THREE.Mesh(new THREE.CircleGeometry(.005, 8), glow(0xff1a1a, 4)); ld.position.set(-.03, -.014, z0 - .101); g.add(ld); g.userData.laserAt = new THREE.Vector3(-.03, -.014, z0 - .1); }
      if (att.supp) { cyl(g, .021, .021, .17, poly, 0, .005, z0 + .075, 14).rotation.x = Math.PI / 2; mz = z0 + .17; } }
    if (flash && att && att.supp) flash.scale.setScalar(.01);
    g.userData = Object.assign(g.userData, {flash, barrel, muzzle: new THREE.Vector3(0, .005, mz), sightY}); return g; }
  function bladeModel(W) { const g = new THREE.Group(), edge = glow(W.col, 2.2), steel = S(0xdfe6ee, {metalness: .75, roughness: .2}), grip = S(0x1d1f26, {roughness: .7}), gold = S(0xffc83d, {metalness: .7, roughness: .3});
    if (W.id === "axe") { cyl(g, .03, .03, W.len, S(0x5a3d22, {roughness: .8}), 0, W.len / 2 - .2, 0, 8); const head = box(g, .36, .26, .04, steel, .14, W.len - .28, 0); box(g, .02, .26, .05, edge, .32, W.len - .28, 0); box(g, .12, .08, .06, gold, -.06, W.len - .28, 0); }
    else if (W.id === "scythe") { cyl(g, .025, .025, W.len, S(0x2d2233, {roughness: .8}), 0, W.len / 2 - .3, 0, 8); const bl = box(g, .5, .06, .02, steel, .22, W.len - .3, 0); bl.rotation.z = -.35; const ed = box(g, .5, .012, .026, edge, .22, W.len - .33, 0); ed.rotation.z = -.35; box(g, .08, .08, .05, gold, 0, W.len - .3, 0); }
    else if (W.id === "hammer") { cyl(g, .03, .03, W.len, S(0x3b2a1a, {roughness: .8}), 0, W.len / 2 - .2, 0, 8); box(g, .34, .2, .2, steel, 0, W.len - .2, 0); box(g, .36, .03, .22, edge, 0, W.len - .2, 0); box(g, .08, .22, .22, gold, 0, W.len - .2, 0); }
    else if (W.id === "spear") { cyl(g, .025, .025, W.len, S(0x5a3d22, {roughness: .8}), 0, W.len / 2 - .3, 0, 8); const tip = new THREE.Mesh(new THREE.ConeGeometry(.06, .34, 4), steel); tip.position.y = W.len - .12; g.add(tip); box(g, .14, .03, .03, gold, 0, W.len - .3, 0); box(g, .012, .3, .012, edge, .045, W.len - .12, 0); }
    else { const bw = W.id === "great" ? .14 : W.id === "dagger" ? .06 : W.id === "machete" ? .1 : W.id === "rapier" ? .026 : W.id === "sabres" ? .055 : .07; if (W.id === "rapier") { const cup = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), gold); cup.position.y = .1; g.add(cup); } cyl(g, .028, .028, .22, grip, 0, -.02, 0, 8); box(g, W.id === "great" ? .36 : .2, .04, .06, gold, 0, .1, 0);
      const bl = box(g, bw, W.len, .022, steel, 0, .12 + W.len / 2, 0); box(g, .014, W.len * .92, .026, edge, bw / 2, .12 + W.len / 2, 0); const tip = new THREE.Mesh(new THREE.ConeGeometry(bw / 1.6, .12, 4), steel); tip.scale.z = .3; tip.position.y = .12 + W.len + .06; g.add(tip); }
    g.userData.tip = new THREE.Vector3(0, W.len, 0); return g; }

  /* ---------- fighters ---------- */
  function fighter(isBot, team, name, ally) { team = team || 0; const foeLook = isBot && !ally;
    const W = isBot ? (blades() ? BLADES[pick(Object.keys(BLADES))] : WEAPONS[pick(D().guns)]) : (blades() ? BLADES[opts.blade] : WEAPONS[opts.weapon]);
    const look = isBot ? [0xc62828, 0x222831, 0xf1c27d, 0x1e1e1e] : [ctx.shirt || 0x1e88e5, 0x2d3a6b, 0x8d5a3b, 0x1e1e1e];
    const real = typeof Avatar !== "undefined" && Avatar && Avatar.soldier;
    const g = real ? Avatar.soldier({tc: gm() === "ffa" ? TEAMC[team % TEAMC.length] : team ? TEAMC[1] : TEAMC[0], mask: foeLook, vest: foeLook ? 0x4a4a3a : 0x6b6548, helm: foeLook ? 0x4f4b3a : 0x6f6a4e}) : ctx.blocky(look[0], look[1], look[2], look[3], isBot ? {seed: 7, style: "spiky", mood: "fierce", hood: true} : ctx.me), u = g.userData; g.scale.setScalar(real ? 1.3 : 1.45); u.posed = true; g.rotation.order = "YXZ";
    let gun = null; u.armR.rotation.order = "YXZ";
    const ring = new THREE.Mesh(new THREE.RingGeometry(.42, .52, 30), new THREE.MeshBasicMaterial({color: foeLook ? 0xff4d4d : 0x4fb3ff, transparent: true, opacity: .85, toneMapped: false})); ring.rotation.x = -Math.PI / 2; ring.position.y = .03; g.add(ring);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(.85, 24, 16), new THREE.MeshBasicMaterial({color: foeLook ? 0xff6b6b : 0x6bb8ff, transparent: true, opacity: .22, depthWrite: false, toneMapped: false})); dome.position.y = .75; g.add(dome);
    const vest = new THREE.Mesh(typeof Avatar !== "undefined" && Avatar ? Avatar.rbox(.5, .34, .31, .1) : new THREE.BoxGeometry(.5, .34, .31), new THREE.MeshStandardMaterial({color: 0x2f7dff, emissive: 0x1a4fff, emissiveIntensity: .6, metalness: .5, roughness: .25, transparent: true, opacity: .9})); vest.position.y = .76; vest.visible = false; g.add(vest);
    const tag = textSprite(isBot ? (name || "BOT").toUpperCase() : "YOU", foeLook ? "#ff6b6b" : "#6bb8ff", .32); tag.material.sizeAttenuation = true; tag.material.depthTest = true; tag.position.y = 1.95; g.add(tag);
    const hpBar = new THREE.Group(); const mk = (w, h, c, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: c, depthTest: false, toneMapped: false})); m.position.z = z; m.renderOrder = 9; hpBar.add(m); return m; };
    mk(.9, .16, 0x111111, 0); const fg = mk(.88, .07, 0x39ff88, .001); fg.position.y = -.035; const ag = mk(.88, .05, 0x4fa3ff, .001); ag.position.y = .04; hpBar.position.y = 1.72; g.add(hpBar);
    scene.add(g);
    const e = {g, gun, W, isBot, team, name: name || (isBot ? "Bot" : "You"), ally: !!ally, nades: 3, mines: 2, ammo: {}, swap: 0, g2: null, wT: 2 + rnd() * 2, x: 0, z: 0, yaw: 0, hp: 100, maxHp: 100, armor: 0, mag: W.mag || 0, rel: 0, cd: 0, spin: 0, swingT: 0, swingHit: false, dashT: 0, dashCd: 0, alive: true, resp: 0, prot: 0, kills: 0, deaths: 0, shots: 0, hits: 0, dmg: 0, bloom: 0, ph: 0, flashT: 0, hpBar, fg, ag, dome, vest,
      ai: {path: [], rep: 0, sdir: 1, st: 0, seen: 0, err: 0, errT: 0, burst: 0, pause: 0, cover: 0, aimYaw: 0}};
    attachWeapon(e); return e;
  }
  function attachWeapon(e) { const u = e.g.userData, W = e.W; for (const o of [e.gun, e.g2]) if (o && o.parent) o.parent.remove(o); e.g2 = null;
    if (W.melee) { e.gun = bladeModel(W); const hand = u.elbowR || u.armR; e.gun.position.set(0, hand === u.armR ? -.42 : (u.handY || -.22), .02); e.gun.rotation.x = .9; hand.add(e.gun);
      if (W.id === "dagger" || W.dual) { e.g2 = bladeModel(W); e.g2.position.copy(e.gun.position); e.g2.rotation.x = .9; (u.elbowL || u.armL).add(e.g2); } }
    else { e.gun = gunModel(W, e.isBot ? null : ctx && ctx.camo, e.isBot ? null : attFor(W)); const gp = u.gunPos || [.08, .86, .12]; e.gun.position.set(gp[0], gp[1] + (W.small ? .04 : 0), gp[2] + (W.small ? .1 : 0)); e.g.add(e.gun); }
    e.gun.traverse(o => { if (o.isMesh) o.castShadow = true; }); }
  function equip(e, id) { const W = blades() ? BLADES[id] : WEAPONS[id]; if (!W || W === e.W) return; if (!e.W.melee) e.ammo[e.W.id] = e.mag;
    e.W = W; e.mag = W.melee ? 0 : (e.ammo[id] != null ? e.ammo[id] : W.mag); e.rel = 0; e.spin = 0; e.swingT = 0; e.cd = 0; e.swap = .35; attachWeapon(e);
    if (!e.isBot) { buildVM(); sfx("reload"); slotsHUD(); } }
  function pickSlot(n) { const me = ents[0]; if (!me || stage !== "play") return; const sl = slots()[n - 1]; if (!sl) return; const i = sl.indexOf(me.W.id); equip(me, sl[i >= 0 ? (i + 1) % sl.length : 0]); }
  function cycleWeapon(dir) { const me = ents[0]; if (!me || stage !== "play") return; const flat = [].concat(...slots()), i = flat.indexOf(me.W.id); equip(me, flat[(i + dir + flat.length) % flat.length]); }
  const pick = a => a[Math.floor(rnd() * a.length)];
  function spawnPoint(e) { if (gm() === "house") return e.team === 0 ? SQUAD[(e.hIdx || 0) % SQUAD.length] : ESP[(e.hIdx || 0) % ESP.length]; if (gm() === "range") return e.post || SPAWNS[0]; if (ROUNDS()) { const side = SPAWNS.slice().sort((a, b) => e.team === 0 ? a[0] - b[0] : b[0] - a[0]); return side[(e.hIdx || 0) % 2]; }
    let cand = SPAWNS; if (TEAMS()) cand = SPAWNS.filter(([x]) => e.team === 0 ? x < -2 : x > 2);
    if (gm() === "duel") cand = [SPAWNS.reduce((a, b) => (e.team === 0 ? b[0] < a[0] : b[0] > a[0]) ? b : a)];
    let best = cand[0], bd = -1; for (const sp of cand) { let md = 99; for (const o of ents) if (o !== e && o.alive && enemy(e, o)) md = Math.min(md, Math.hypot(o.x - sp[0], o.z - sp[1])); md += rnd() * 6; if (md > bd) { bd = md; best = sp; } } return best; }
  function spawn(e) { const [x, z] = spawnPoint(e); e.x = x + (rnd() - .5) * .8; e.z = z + (rnd() - .5) * .8; e.yaw = gm() === "house" && e.team === 0 ? Math.PI / 2 : Math.atan2(-x, -z); if (e.post) e.yaw = -Math.PI / 2; e.maxHp = e.isBot && !e.ally && !e.post ? D().hp : 100; e.hp = e.maxHp; e.armor = e.isBot && !e.ally && !e.post ? D().armor : 0; e.nades = 3; e.mines = 2;
    e.ammo = {}; e.mag = e.W.mag || 0; e.rel = 0; e.spin = 0; e.swingT = 0; e.swap = 0; e.heat = 0; e.over = 0; e.alive = true; e.fallT = null; e.g.rotation.x = 0; e.g.position.y = 0; e.prot = e.post ? 0 : 1.6; e.g.visible = !(input.fp && !e.isBot); e.ai.path = []; e.ai.cover = 0; e.ai.coverUsed = false; e.ai.aimYaw = e.yaw; e.ai.tgt = null; if (!e.isBot) input.pitch = -.05; }

  /* ---------- collision, sight, paths ---------- */
  let rects = [], shotRects = [], tallRects = [], lowRects = [], GC = 1, GR = 1, open = [];
  // Low cover (waist height): standing players shoot over it; a crouched player right behind it can't be seen or hit, and can't shoot through it either.
  const isLow = c => c[6] !== "container" && c[6] !== "fence" && ["cinder", "sand", "jersey", "car", "crate", "barrel"].includes(c[6]) || (c[6] === "rock" && c[4] < 1.45);
  const BEHIND = 1.8, toR = ([x, z, w, d]) => [x - w / 2, z - d / 2, x + w / 2, z + d / 2];
  function rebuildCol() { rects = COVER.map(toR); shotRects = COVER.filter(c => c[6] !== "window" && c[6] !== "wire").map(toR); tallRects = COVER.filter(c => c[6] !== "window" && c[6] !== "wire" && !isLow(c)).map(toR); lowRects = COVER.filter(isLow).map(toR);
    GC = AW; GR = AD; open = []; for (let j = 0; j < GR; j++) { open.push([]); for (let i = 0; i < GC; i++) open[j].push(!blockedAt(cellX(i), cellZ(j), R + .03)); } }
  const nearLow = (e, r) => lowRects.some(q => e.x > q[0] - (r || 1.2) && e.x < q[2] + (r || 1.2) && e.z > q[1] - (r || 1.2) && e.z < q[3] + (r || 1.2));
  const blockedAt = (x, z, r) => { r = r == null ? R : r; if (x < -HX + r || x > HX - r || z < -HZ + r || z > HZ - r) return true; for (const q of rects) if (x > q[0] - r && x < q[2] + r && z > q[1] - r && z < q[3] + r) return true; return false; };
  function rayRect(ax, az, dx, dz, q) { let t0 = 0, t1 = 1e9; for (const [o, d, lo, hi] of [[ax, dx, q[0], q[2]], [az, dz, q[1], q[3]]]) { if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return Infinity; continue; } let a = (lo - o) / d, b = (hi - o) / d; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return Infinity; } return t0; }
  function rayWall(ax, az, dx, dz, low) { let t = 1e9, n = [0, 0]; for (const q of (low ? tallRects.concat(lowRects.filter(q2 => rayRect(ax, az, dx, dz, q2) < BEHIND)) : tallRects)) { const tt = rayRect(ax, az, dx, dz, q); if (tt < t) { t = tt; } }
    for (const [lim, d, o] of [[HX, dx, ax], [-HX, dx, ax], [HZ, dz, az], [-HZ, dz, az]]) if (d && (lim - o) / d > 0 && (lim - o) / d < t) t = (lim - o) / d; return [t, n]; }
  const los = (a, b) => { const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz); if (!L) return true; const ux = dx / L, uz = dz / L; for (const q of tallRects) if (rayRect(a.x, a.z, ux, uz, q) < L) return false;
    if (a.crouch || b.crouch) for (const q of lowRects) { const tt = rayRect(a.x, a.z, ux, uz, q); if (tt < L && ((b.crouch && tt > L - BEHIND) || (a.crouch && tt < BEHIND))) return false; } return true; };
  const cellX = i => -HX + .5 + i, cellZ = j => -HZ + .5 + j, cellOf = (x, z) => [Math.max(0, Math.min(GC - 1, Math.floor(x + HX))), Math.max(0, Math.min(GR - 1, Math.floor(z + HZ)))];
  function bfs(fx, fz, tx, tz) { if (![fx, fz, tx, tz].every(Number.isFinite)) return []; const [si, sj] = cellOf(fx, fz), [ti, tj] = cellOf(tx, tz), N = GC * GR, prev = new Int32Array(N).fill(-2), q = new Int32Array(N); let h = 0, t = 0;
    const K = (i, j) => j * GC + i; prev[K(si, sj)] = -1; q[t++] = K(si, sj); const goal = K(ti, tj);
    while (h < t) { const k = q[h++]; if (k === goal) break; const i = k % GC, j = (k / GC) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const ni = i + a, nj = j + b; if (ni < 0 || nj < 0 || ni >= GC || nj >= GR || !open[nj][ni]) continue; const nk = K(ni, nj); if (prev[nk] !== -2) continue; if (a && b && (!open[j][ni] || !open[nj][i])) continue; prev[nk] = k; q[t++] = nk; } }
    if (prev[goal] === -2) return []; const out = []; let k = goal; while (k !== -1 && k !== K(si, sj)) { out.unshift([cellX(k % GC), cellZ((k / GC) | 0)]); k = prev[k]; } return out; }
  function move(e, dx, dz, sp, dt) { const L = Math.hypot(dx, dz); if (!L || !Number.isFinite(L) || !Number.isFinite(sp)) return false; dx /= L; dz /= L; const s = sp * dt; let m = false; if (!blockedAt(e.x + dx * s, e.z)) { e.x += dx * s; m = true; } if (!blockedAt(e.x, e.z + dz * s)) { e.z += dz * s; m = true; } return m; }

  /* ---------- effects ---------- */
  function makeFx() {
    const f = {tracers: [], sparks: [], shells: [], nums: [], debris: []};
    const trM = new THREE.MeshBasicMaterial({color: 0xffe9a8, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false}); trM.color.multiplyScalar(2.2);
    for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.035, .035, 1), trM.clone()); m.visible = false; scene.add(m); f.tracers.push({m, life: 0}); }
    for (let i = 0; i < 140; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.03, .03, .03), new THREE.MeshBasicMaterial({color: 0xffd27a, toneMapped: false})); m.visible = false; scene.add(m); f.sparks.push({m, life: 0, v: new THREE.Vector3()}); }
    const shellM = S(0xd4a017, {metalness: .7, roughness: .3}); for (let i = 0; i < 60; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .07, 6), shellM); m.visible = false; scene.add(m); f.shells.push({m, life: 0, v: new THREE.Vector3(), w: new THREE.Vector3()}); }
    for (let i = 0; i < 16; i++) { const c = document.createElement("canvas"); c.width = 256; c.height = 96; const t = new THREE.CanvasTexture(c); const s = new THREE.Sprite(new THREE.SpriteMaterial({map: t, transparent: true, depthTest: false, toneMapped: false})); s.scale.set(1, .38, 1); s.visible = false; s.renderOrder = 10; scene.add(s); f.nums.push({s, c, t, life: 0}); }
    f.light = new THREE.PointLight(0xffc870, 0, 6, 2); scene.add(f.light);
    return f;
  }
  function tracer(a, b) { const t = fx.tracers.find(x => x.life <= 0) || fx.tracers[0]; const L = a.distanceTo(b); t.m.scale.set(1, 1, L); t.m.position.copy(a).lerp(b, .5); t.m.lookAt(b); t.m.visible = true; t.m.material.opacity = 1; t.life = .07; }
  function sparks(p, n, col) { for (let k = 0; k < (n || 6); k++) { const s = fx.sparks.find(x => x.life <= 0); if (!s) return; s.m.position.copy(p); s.v.set((rnd() - .5) * 6, rnd() * 4 + 1, (rnd() - .5) * 6); s.m.material.color.setHex(col || 0xffc070); s.m.material.color.multiplyScalar(col ? 1 : 1.4); s.m.visible = true; s.life = .25 + rnd() * .2; } }
  function shell(e) { const s = fx.shells.find(x => x.life <= 0); if (!s) return; const p = e.gun.localToWorld(new THREE.Vector3(.06, .05, .2)); s.m.position.copy(p); const side = new THREE.Vector3(Math.cos(e.yaw), 0, -Math.sin(e.yaw));
    s.v.copy(side).multiplyScalar(-1.6 - rnd()).add(new THREE.Vector3(0, 2 + rnd(), 0)); s.w.set(rnd() * 20, rnd() * 20, rnd() * 20); s.m.visible = true; s.life = 1.6; }
  function number(p, txt, col) { const n = fx.nums.find(x => x.life <= 0) || fx.nums[0]; const g = n.c.getContext("2d"); g.clearRect(0, 0, 256, 96); g.font = "900 64px 'Arial Black',Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 10; g.strokeStyle = "#111"; g.strokeText(txt, 128, 50); g.fillStyle = col; g.fillText(txt, 128, 50); n.t.needsUpdate = true;
    n.s.position.copy(p).add(new THREE.Vector3((rnd() - .5) * .4, .3, 0)); n.s.visible = true; n.s.material.opacity = 1; n.life = .8; }
  function stepFx(dt) {
    for (const t of fx.tracers) if (t.life > 0) { t.life -= dt; t.m.material.opacity = Math.max(0, t.life / .07); if (t.life <= 0) t.m.visible = false; }
    for (const s of fx.sparks) if (s.life > 0) { s.life -= dt; s.v.y -= 14 * dt; s.m.position.addScaledVector(s.v, dt); if (s.life <= 0) s.m.visible = false; }
    for (const s of fx.shells) if (s.life > 0) { s.life -= dt; s.v.y -= 12 * dt; s.m.position.addScaledVector(s.v, dt); s.m.rotation.x += s.w.x * dt; s.m.rotation.z += s.w.z * dt; if (s.m.position.y < .03) { s.m.position.y = .03; s.v.y *= -.35; s.v.x *= .6; s.v.z *= .6; s.w.multiplyScalar(.6); } if (s.life <= 0) s.m.visible = false; }
    for (const n of fx.nums) if (n.life > 0) { n.life -= dt; n.s.position.y += dt * 1.2; n.s.material.opacity = Math.min(1, n.life * 3); if (n.life <= 0) n.s.visible = false; }
    fx.debris = fx.debris.filter(d => { d.life -= dt; d.v.y -= 13 * dt; d.m.position.addScaledVector(d.v, dt); d.m.rotation.x += d.w.x * dt; d.m.rotation.y += d.w.y * dt; if (d.m.position.y < .1) { d.m.position.y = .1; d.v.y *= -.3; d.v.x *= .7; d.v.z *= .7; d.w.multiplyScalar(.7); }
      if (d.life < .5) d.m.scale.setScalar(Math.max(.01, d.life * 2.3)); if (d.life <= 0) { scene.remove(d.m); return false; } return true; });
    fx.light.intensity = Math.max(0, fx.light.intensity - dt * 40);
  }


  function shatter(e) { e.g.updateMatrixWorld(true); const parts = []; e.g.traverse(o => { if (o.isMesh && o.userData.part) parts.push(o); });
    if (!parts.length) e.g.traverse(o => { if (o.isMesh && o.geometry.type === "BoxGeometry") parts.push(o); });
    for (const o of parts) { const m = new THREE.Mesh(o.geometry, o.material); o.getWorldPosition(m.position); o.getWorldQuaternion(m.quaternion); o.getWorldScale(m.scale); m.castShadow = true; scene.add(m);
      fx.debris.push({m, s0: m.scale.x, v: new THREE.Vector3(m.position.x - e.x, 0, m.position.z - e.z).normalize().multiplyScalar(1.5 + rnd() * 3).add(new THREE.Vector3(0, 2 + rnd() * 3, 0)), w: new THREE.Vector3(rnd() * 9, rnd() * 9, rnd() * 9), life: 2.6}); }
    e.g.visible = false; sparks(new THREE.Vector3(e.x, 1, e.z), 18, e.isBot ? 0xff5a5a : 0x5ab4ff); }
  /* ---------- sound (synthesised, no files) ---------- */
  let ac = null, noiseBuf = null;
  function audio() { if (opts.mute) return null; try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); noiseBuf = ac.createBuffer(1, ac.sampleRate * .3, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2); } if (ac.state === "suspended") ac.resume(); return ac; } catch (e) { return null; } }
  function sfx(kind, W, far) { const a = audio(); if (!a) return; const t = a.currentTime, g = a.createGain(); g.connect(a.destination); const vol = far ? .05 : .11;
    if (kind === "shot") { gunShot(a, W, far); return; }
    if (kind === "shot_old") { const n = a.createBufferSource(); n.buffer = noiseBuf; const f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = W.tone * (far ? 1.4 : 2.6); n.connect(f); f.connect(g); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .12); n.start(t); n.stop(t + .14);
      const o = a.createOscillator(); o.frequency.setValueAtTime(W.tone / 6, t); o.frequency.exponentialRampToValueAtTime(40, t + .08); const g2 = a.createGain(); g2.gain.setValueAtTime(vol * .9, t); g2.gain.exponentialRampToValueAtTime(.001, t + .09); o.connect(g2); g2.connect(a.destination); o.start(t); o.stop(t + .1); return; }
    const o = a.createOscillator(); o.type = kind === "oof" ? "square" : "sine"; o.connect(g);
    if (kind === "hit") { o.frequency.value = 1500; g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.001, t + .05); o.start(t); o.stop(t + .06); }
    if (kind === "kill") { o.frequency.setValueAtTime(880, t); o.frequency.setValueAtTime(1320, t + .09); g.gain.setValueAtTime(.08, t); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.start(t); o.stop(t + .32); }
    if (kind === "oof") { o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(110, t + .25); g.gain.setValueAtTime(.06, t); g.gain.exponentialRampToValueAtTime(.001, t + .28); o.start(t); o.stop(t + .3); }
    if (kind === "reload") { o.type = "square"; o.frequency.value = 220; g.gain.setValueAtTime(.03, t); g.gain.setValueAtTime(0, t + .03); g.gain.setValueAtTime(.03, t + .18); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.start(t); o.stop(t + .24); }
    if (kind === "heal") { o.frequency.setValueAtTime(520, t); o.frequency.linearRampToValueAtTime(1040, t + .2); g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.001, t + .25); o.start(t); o.stop(t + .26); } }


  /* layered gunshot: crack + body + low thump + mechanical click + outdoor echo tail, per weapon class */
  let gunBus = null, gunVerb = null, gunNoise = null;
  const GUNSND = {pistol: [3200, 1400, 120, .28, .9], heavy: [2400, 900, 88, .5, 1.1], smg: [3600, 1700, 140, .22, .75], rifle: [2800, 1100, 84, .55, 1], lmg: [2400, 900, 70, .65, 1.1], shotgun: [1800, 620, 58, .75, 1.25], dmr: [2600, 1000, 70, .85, 1.15], sniper: [2200, 720, 50, 1.35, 1.35], mini: [3000, 1300, 110, .25, .6]};
  const gunClass = W => ({pistol: "pistol", mpistol: "smg", hand: "heavy", revolver: "heavy", smg: "smg", pdw: "smg", ar: "rifle", raider: "rifle", lmg: "lmg", sg: "shotgun", dbl: "shotgun", dmr: "dmr", sniper: "sniper", mini: "mini"})[W.id] || "rifle";
  function gunInit(a) { if (gunBus && gunBus.context === a) return;
    const lim = a.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .0005; lim.release.value = .09; lim.connect(a.destination);
    const sat = a.createWaveShaper(), cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; cv[i] = Math.tanh(2.6 * x) / Math.tanh(2.6); } sat.curve = cv; sat.oversample = "2x"; sat.connect(lim); gunBus = a.createGain(); gunBus.gain.value = .9; gunBus.connect(sat);
    gunNoise = a.createBuffer(1, a.sampleRate * 1.6 | 0, a.sampleRate); const nd = gunNoise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    gunVerb = a.createConvolver(); const L = a.sampleRate * 1.8 | 0, ir = a.createBuffer(2, L, a.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (const [at, amp, len] of [[.085 + c * .012, .55, .03], [.19 + c * .02, .35, .05], [.34, .22, .08]]) { const s0 = a.sampleRate * at | 0, n0 = a.sampleRate * len | 0; for (let k = 0; k < n0; k++) d[s0 + k] += (Math.random() * 2 - 1) * amp * Math.pow(1 - k / n0, 2); }
      for (let i = 600; i < L; i++) d[i] += (Math.random() * 2 - 1) * .32 * Math.pow(1 - i / L, 3.2); } gunVerb.buffer = ir; const vh = a.createBiquadFilter(); vh.type = "lowpass"; vh.frequency.value = 3500; const vg = a.createGain(); vg.gain.value = .75; gunVerb.connect(vh); vh.connect(vg); vg.connect(lim); }
  // [crack Hz, body Hz, thump Hz, tail s, loudness, blast length s, supersonic]
  const GUN2 = {pistol: [3800, 1300, 140, .45, 1, .045, 0], heavy: [3000, 950, 95, .7, 1.2, .07, 0], smg: [4200, 1500, 150, .38, .85, .04, 0], rifle: [3400, 1150, 90, .8, 1.1, .06, 1], lmg: [3000, 950, 75, .9, 1.2, .07, 1], shotgun: [2400, 700, 62, 1, 1.35, .09, 0], dmr: [3200, 1000, 72, 1.1, 1.25, .075, 1], sniper: [3000, 820, 55, 1.5, 1.45, .09, 1], mini: [3600, 1300, 115, .35, .7, .035, 1]};
  /* real recordings (CC0 Free Firearm Sound Library), decoded once; suppressed shots stay synthesised */
  let gunSmp = null, gunSmpCtx = null; const SMP = {pistol: ["ppq", 1], mpistol: ["ppq", 1.12], hand: ["m1911", .92], revolver: ["sw642", .95], smg: ["m45", 1], pdw: ["ppsh", 1.04], ar: ["ar15", 1], raider: ["ak47", 1], lmg: ["ak47", .9], sg: ["nova", 1], dbl: ["m12", .97], dmr: ["sks", 1], sniper: ["tikka", 1], mini: ["ar15", 1.15]};
  function gunSamplesLoad(a) { if (gunSmpCtx === a || !window.GUN_SAMPLES) return; gunSmpCtx = a; gunSmp = {};
    for (const [k, b64] of Object.entries(window.GUN_SAMPLES)) { try { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const ok = buf => { const d = buf.getChannelData(0); let pk = 0; for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > pk) pk = v; } let i0 = 0; while (i0 < d.length && Math.abs(d[i0]) < pk * .15) i0++; gunSmp[k] = {buf, off: Math.max(0, i0 - 120) / buf.sampleRate}; };
      const pr = a.decodeAudioData(u.buffer, ok, () => {}); if (pr && pr.catch) pr.catch(() => {}); } catch (e) {} } }
  function gunSample(a, W, mode) { if (opts.realGuns === false || mode === "sup" || W.rocket || W.lob) return false; gunSamplesLoad(a); const m = SMP[W.id], sm = m && gunSmp && gunSmp[m[0]]; if (!sm) return false;
    const t = a.currentTime + .003, far = mode === true || mode === "far", s2 = a.createBufferSource(); s2.buffer = sm.buf; s2.playbackRate.value = m[1] * (.965 + Math.random() * .07);
    const g = a.createGain(); g.gain.value = (far ? .5 : 2.6) * (W.id === "mini" ? .55 : 1); let node = s2; if (far) { const lp = a.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1500; s2.connect(lp); node = lp; } node.connect(g); g.connect(gunBus);
    const vs = a.createGain(); vs.gain.value = far ? .55 : .22; g.connect(vs); vs.connect(gunVerb); if (W.id === "mini") s2.start(t, sm.off, .3); else s2.start(t, sm.off);
    if (!far) { const o = a.createOscillator(), og = a.createGain(); o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(42, t + .09); og.gain.setValueAtTime(.28 * (W.id === "sniper" || W.id === "sg" || W.id === "dbl" ? 1.4 : 1), t); og.gain.exponentialRampToValueAtTime(.0001, t + .13); o.connect(og); og.connect(gunBus); o.start(t); o.stop(t + .15); }
    return true; }
  function gunShot(a, W, mode) { gunInit(a); if (gunSample(a, W, mode)) return; if (W.rocket || W.lob) { const t0 = a.currentTime, far0 = mode === "far", n = a.createBufferSource(); n.buffer = gunNoise; const f = a.createBiquadFilter(); f.type = "bandpass"; f.Q.value = .8; f.frequency.setValueAtTime(300, t0); f.frequency.exponentialRampToValueAtTime(2400, t0 + .35); const g = a.createGain(); g.gain.setValueAtTime((far0 ? .08 : .3), t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + .5); n.connect(f); f.connect(g); g.connect(gunBus); g.connect(gunVerb); n.start(t0); n.stop(t0 + .55);
      const o = a.createOscillator(), og = a.createGain(); o.frequency.setValueAtTime(110, t0); o.frequency.exponentialRampToValueAtTime(40, t0 + .2); og.gain.setValueAtTime(far0 ? .12 : .5, t0); og.gain.exponentialRampToValueAtTime(.0001, t0 + .25); o.connect(og); og.connect(gunBus); o.start(t0); o.stop(t0 + .27); return; }
    const t = a.currentTime + .003, far = mode === true || mode === "far", sup = mode === "sup", pr = .95 + Math.random() * .1, [crk, bod, thp, tail, v0, blast, ss] = GUN2[gunClass(W)] || GUN2.rifle, v = v0 * (far ? .3 : sup ? .45 : 1) * .55;
    const src = (dest, dur, off) => { const s2 = a.createBufferSource(); s2.buffer = gunNoise; s2.playbackRate.value = pr; s2.connect(dest); s2.start(t + (off || 0), Math.random() * .8); s2.stop(t + (off || 0) + dur); };
    const env = (peak, att, hold, dec, dest) => { const g = a.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + att); g.gain.setValueAtTime(peak, t + att + hold); g.gain.exponentialRampToValueAtTime(.0001, t + att + hold + dec); g.connect(dest || gunBus); return g; };
    const flt = (type, f, q, dest) => { const b = a.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q || .7; b.connect(dest); return b; };
    // 1. muzzle blast: broadband, instant attack, very loud (muffled for suppressor / distance)
    const bl = env(v * 1.6, .0006, blast * .15, blast, gunBus); bl.connect(gunVerb); const blf = flt("lowpass", far ? 1500 : sup ? 900 : 9000, .6, flt("highpass", 70, .6, bl)); src(blf, blast * 1.6);
    // 2. supersonic crack (rifles, still there when suppressed, gone at distance)
    if (ss && !far) { const cr = env(v * (sup ? .7 : 1), .0003, .002, .012); src(flt("highpass", crk * pr, .9, cr), .02); }
    else if (!sup && !far) { const cr = env(v * .7, .0003, .001, .01); src(flt("highpass", crk * pr, .9, cr), .015); }
    // 3. body resonance
    const bd = env(v * .9, .001, .006, tail * .22, gunBus); bd.connect(gunVerb); const pk = a.createBiquadFilter(); pk.type = "peaking"; pk.frequency.value = bod * pr; pk.gain.value = 9; pk.Q.value = 1.1; pk.connect(bd); src(flt("lowpass", sup ? 1100 : far ? 1300 : 4200, .5, pk), tail * .35);
    // 4. low thump
    const o = a.createOscillator(), og = env(v * (far ? .9 : 2.1) * (sup ? .7 : 1), .0008, .004, .13); o.type = "sine"; o.frequency.setValueAtTime(thp * 2.6 * pr, t); o.frequency.exponentialRampToValueAtTime(thp * .55, t + .07); o.connect(og); o.start(t); o.stop(t + .18);
    // 5. outdoor tail (dry part; the convolver adds the slap-back echoes)
    const tl = env(v * (far ? .5 : sup ? .1 : .28), .004, .01, tail, gunBus); const tlf = a.createBiquadFilter(); tlf.type = "lowpass"; tlf.frequency.setValueAtTime(far ? 900 : 2200, t); tlf.frequency.exponentialRampToValueAtTime(220, t + tail); tlf.connect(tl); src(tlf, tail + .05);
    // 6. action: bolt/slide click, louder when suppressed
    if (!far) { const mc = a.createOscillator(), mf = flt("bandpass", 4200, 3, env(v * (sup ? .5 : .18), .0005, .002, .02)); mc.type = "square"; mc.frequency.value = 3600 * pr; mc.connect(mf); mc.start(t + .014); mc.stop(t + .04);
      if (W.id === "sniper" || W.id === "dbl") for (const [dt2, f2] of [[.45, 1500], [.6, 2300]]) { const bo = a.createOscillator(), bg = a.createGain(); bo.type = "square"; bo.frequency.value = f2; bg.gain.setValueAtTime(.0001, t + dt2); bg.gain.exponentialRampToValueAtTime(v * .25, t + dt2 + .002); bg.gain.exponentialRampToValueAtTime(.0001, t + dt2 + .04); bo.connect(bg); bg.connect(gunBus); bo.start(t + dt2); bo.stop(t + dt2 + .05); } } }
  async function _gunTest(id, mode) { const OAC = window.OfflineAudioContext, oc = new OAC(1, 44100 * 1.5, 44100), keep = [gunBus, gunVerb, gunNoise]; gunBus = null; const ks = [gunSmp, gunSmpCtx]; gunInit(oc); gunSamplesLoad(oc); await new Promise(r => setTimeout(r, 600)); gunShot(oc, WEAPONS[id], mode); [gunSmp, gunSmpCtx] = ks; const buf = await oc.startRendering(); [gunBus, gunVerb, gunNoise] = keep;
    const d = buf.getChannelData(0); let pk = 0, e50 = 0, eAll = 0, zc = 0; for (let i = 0; i < d.length; i++) { const x = Math.abs(d[i]); if (x > pk) pk = x; eAll += d[i] * d[i]; if (i < 2205) { e50 += d[i] * d[i]; if (i && (d[i] > 0) !== (d[i - 1] > 0)) zc++; } }
    return {peak: +pk.toFixed(2), rms50ms: +Math.sqrt(e50 / 2205).toFixed(3), brightness_kHz: +(zc / .05 / 2 / 1000).toFixed(1), tailShare: +(1 - e50 / eAll).toFixed(2)}; }
  function boom(far) { const a = audio(); if (!a) return; const t = a.currentTime, n = a.createBufferSource(); n.buffer = noiseBuf; n.playbackRate.value = .35; const f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(80, t + .7);
    const g = a.createGain(); g.gain.setValueAtTime(far ? .18 : .32, t); g.gain.exponentialRampToValueAtTime(.001, t + .8); n.connect(f); f.connect(g); g.connect(a.destination); n.start(t); n.stop(t + .85); }
  function whoosh() { const a = audio(); if (!a) return; const t = a.currentTime, n = a.createBufferSource(); n.buffer = noiseBuf; const f = a.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 2; f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(2600, t + .16);
    const g = a.createGain(); g.gain.setValueAtTime(.08, t); g.gain.exponentialRampToValueAtTime(.001, t + .2); n.connect(f); f.connect(g); g.connect(a.destination); n.start(t); n.stop(t + .22); }

  /* ---------- music: 8 original generated tracks + intro sting (all synthesised here, nothing sampled or copied) ---------- */
  const Music = (() => {
    let A = null, hb = null, out = null, bus = null, bf = null, sc = null, rev = null, dly = null, dly2 = null, nb = null, timer = 0, next = 0, step = 0, on = false, cur = null;
    const hz = n => 440 * Math.pow(2, (n - 69) / 12);
    const TRACKS = [
      {name: "Machine State", bpm: 136, vol: .66, swing: 0, metal: true, prog: [[40, [52, 55, 59]], [40, [52, 55, 59]], [41, [53, 57, 60]], [38, [50, 53, 57]]], k: "x.x.x.x.x.x.xxx.", s: "....x.......x...", h: "x.x.x.x.x.x.x.x.", bass: "xx.xxx.xxx.x.x.x", bassK: "saw", bassOct: -12, fill: "snare",
        layers: [{k: "chug", p: "xx.xxx.xxx.x.x.x"}, {k: "clank", p: "..x....x..x...x."}, {k: "power", p: "x.......x.......", bars: [1, 3]}, {k: "horn", p: [12, "=", "=", "=", 13, "=", 12, "=", 10, "=", "=", "=", 7, "=", null, null], bars: [2, 3]}]},
      {name: "Iron Front", bpm: 104, prog: [[38, [62, 65, 69]], [34, [58, 62, 65]], [36, [60, 64, 67]], [33, [57, 61, 64]]], k: "x.......x..x....", s: "....x.......x...", h: "x.x.x.x.x.x.x.x.", bass: "x.x.x.x.x.x.xox.", bassK: "saw", pad: "strings", fill: "tom",
        layers: [{k: "spic", p: "x.xxx.xxx.xxx.xx", oct: 0}, {k: "brass", p: [0, "=", "=", null, null, null, null, null, 3, "=", 7, "=", 5, "=", null, null], bars: [0, 2]}]},
      {name: "Dust Protocol", bpm: 142, vol: .62, swing: .12, prog: [[40, [64, 67, 71]], [36, [60, 64, 67]], [43, [62, 67, 71]], [38, [62, 66, 69]]], k: "x.....x...x..x..", c: "........x.......", h: "x.x.x.x.x.x.rrx.", bass: "x=====x===x==x==", bassK: "808", bassOct: -12, pad: "strings",
        layers: [{k: "pluck", p: [12, null, null, 7, null, null, 10, null, 12, null, 15, null, 14, null, 10, null]}]},
      {name: "Cold Steel", bpm: 128, side: true, prog: [[45, [57, 60, 64]], [41, [53, 57, 60]], [48, [55, 60, 64]], [43, [55, 59, 62]]], k: "x...x...x...x...", c: "....x.......x...", h: "x.o.x.o.x.o.x.o.", bass: "..x...x...x...x.", bassK: "saw", pad: "saw", fill: "snare",
        layers: [{k: "arp", p: "xxxxxxxxxxxxxxxx", oct: 12}]},
      {name: "Last Light", bpm: 88, vol: .85, prog: [[36, [60, 63, 67]], [44, [56, 60, 63]], [39, [58, 63, 67]], [43, [55, 59, 62]]], k: "x.......x.......", t: "x..x..x...x.x.o.", tomF: 75, bass: "x=======x=======", bassK: "saw", pad: "strings", fill: "tom",
        layers: [{k: "spic", p: "xxxxxxxxxxxxxxxx", oct: -12}, {k: "horn", p: [7, "=", "=", "=", 8, "=", 7, "=", 3, "=", "=", "=", 2, "=", null, null]}]},
      {name: "Static Line", bpm: 172, vol: .68, swing: .03, prog: [[41, [65, 68, 72]], [37, [61, 65, 68]], [44, [63, 68, 72]], [39, [63, 67, 70]]], k: "x.........x.....", s: "....x.......x..o", h: "x.x.x.x.x.x.x.x.", bass: "x=======x=====x=", bassK: "reese", bassOct: -12, pad: "saw", fill: "snare",
        layers: [{k: "pluck", p: [12, null, null, null, 15, null, null, 12, null, null, 19, null, 17, null, 15, null]}]},
      {name: "Vanguard", bpm: 120, prog: [[43, [67, 70, 74]], [39, [63, 67, 70]], [46, [65, 70, 74]], [41, [65, 69, 72]]], k: "x.....x.x.......", s: "....x.......x...", h: "x.x.x.x.x.x.x.x.", bass: "x.x.x.x.x.x.x.x.", bassK: "saw", fill: "tom",
        layers: [{k: "power", p: "x..x..x.x..x..x."}, {k: "horn", p: [12, "=", null, 10, 12, "=", 15, "=", 14, "=", 12, "=", 10, "=", 7, "="], bars: [1, 3]}]},
      {name: "Night Raid", bpm: 96, swing: .14, prog: [[35, [59, 62, 66]], [43, [55, 59, 62]], [38, [57, 62, 66]], [45, [57, 61, 64]]], k: "x..x...x..x.....", c: "....x.......x...", h: "xxxxxxxxxxxxxxxx", bass: "x..x...x..x.....", bassK: "808", pad: "strings", fill: "tom",
        layers: [{k: "brass", p: [0, "=", null, null, null, null, null, null, -2, "=", null, null, 3, "=", 2, null]}]},
      {name: "Overdrive", bpm: 145, side: true, swing: .02, prog: [[40, [64, 67, 71]], [40, [64, 67, 71]], [36, [60, 64, 67]], [38, [62, 66, 69]]], k: "x...x...x...x...", c: "....x.......x...", h: "..x...x...x...x.", bass: ".xxx.xxx.xxx.xxx", bassK: "saw", pad: "saw", fill: "snare",
        layers: [{k: "arp", p: "x.xx.xx.x.xx.xx.", oct: 12}]}];
    const LOBBY = {name: "Command Post", bpm: 70, vol: .95, prog: [[26, [50, 53, 57]], [26, [50, 53, 58]], [22, [46, 50, 53]], [25, [49, 52, 57]]], k: "x.......x..x....", t: "............x.o.", tomF: 60, h: "....x.......x...", bass: "x===============", bassK: "reese", bassOct: 12, pad: "strings", fill: "tom",
      layers: [{k: "spic", p: "x...x...x...x...", oct: -12}, {k: "horn", p: [12, "=", "=", "=", "=", "=", null, null, 10, "=", "=", "=", 8, "=", 7, "="], bars: [1, 3]}, {k: "brass", p: [0, "=", "=", null, null, null, null, null, null, null, null, null, null, null, null, null], bars: [0]}]};
    function lobby() { const a = init(); if (!a || (on && cur === LOBBY)) return; stopLoop(); unmute(); cur = LOBBY; sc.gain.value = 1; bus.gain.value = LOBBY.vol; bf.frequency.value = 19000; duckAll(false); on = true; next = a.currentTime + .1; step = 0; timer = setInterval(() => schedule(), 90); schedule(); }
    function init(ctxO) { if (!ctxO && opts.music === false) return null; const a = ctxO || audio(); if (!a) return null; if (!ctxO && A === a && out) return a; A = a;
      const bq = (type, f, gn, q) => { const b = a.createBiquadFilter(); b.type = type; b.frequency.value = f; if (gn != null) b.gain.value = gn; if (q) b.Q.value = q; return b; };
      out = a.createGain(); out.gain.value = .26; const hp = bq("highpass", 28), mud = bq("peaking", 320, -2.5, 1), air = bq("highshelf", 9000, 3), comp = a.createDynamicsCompressor(), lim = a.createDynamicsCompressor();
      comp.threshold.value = -18; comp.ratio.value = 3.5; comp.attack.value = .006; comp.release.value = .18; lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .08;
      out.connect(hp); hp.connect(mud); mud.connect(air); air.connect(comp); comp.connect(lim); lim.connect(a.destination);
      bf = bq("lowpass", 20000, null, .9); bf.connect(out); bus = a.createGain(); bus.connect(bf); sc = a.createGain(); sc.connect(bus);
      nb = a.createBuffer(1, a.sampleRate * 3, a.sampleRate); const nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      hb = a.createBuffer(1, a.sampleRate * 2.4 | 0, a.sampleRate); const hd = hb.getChannelData(0), sr = a.sampleRate; for (let i = 0; i < hd.length; i++) { let v = 0; for (const r of HAT) v += Math.sin(2 * Math.PI * 40 * r * i / sr) > 0 ? 1 : -1; hd[i] = v / 6; }
      rev = a.createConvolver(); const len = a.sampleRate * 2.1 | 0, ir = a.createBuffer(2, len, a.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = i < a.sampleRate * .012 ? 0 : (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.4); } rev.buffer = ir;
      const rhp = bq("highpass", 220), rg = a.createGain(); rg.gain.value = .3; rev.connect(rhp); rhp.connect(rg); rg.connect(bf);
      dly = a.createDelay(1.5); dly2 = a.createDelay(1.5); dly.delayTime.value = dly2.delayTime.value = .29; const fb = a.createGain(); fb.gain.value = .34, dl = bq("lowpass", 3200), dh = bq("highpass", 300), mg = a.createChannelMerger(2), dg = a.createGain(); dg.gain.value = .3;
      dly.connect(dl); dl.connect(dh); dh.connect(mg, 0, 0); dh.connect(dly2); dly2.connect(mg, 0, 1); dly2.connect(fb); fb.connect(dly); mg.connect(dg); dg.connect(bf);
      return a; }
    function pan(p, dest) { if (!A.createStereoPanner) return dest; const n = A.createStereoPanner(); n.pan.value = Math.max(-1, Math.min(1, p)); n.connect(dest); return n; }
    const hum = (v, amt = .12) => v * (1 - amt + Math.random() * amt * 2);
    function vib(t, nodes, rate = 5.5, depth = 9, delay = .18) { const l = A.createOscillator(), lg = A.createGain(); l.frequency.value = rate; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(depth, t + delay + .2); l.connect(lg); for (const o of nodes) lg.connect(o.detune); l.start(t); l.stop(t + 4); }
    function vca(t, peak, a, hold, r, dest) { const g = A.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, t + a + hold); g.gain.exponentialRampToValueAtTime(.0001, t + a + hold + r); g.connect(dest || bus); return g; }
    function osc(type, f, t, end, dest, det) { const o = A.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (det) o.detune.value = det; o.connect(dest); o.start(t); o.stop(end + .05); return o; }
    function lp(f, q, dest) { const b = A.createBiquadFilter(); b.type = "lowpass"; b.frequency.value = f; b.Q.value = q || .7; b.connect(dest); return b; }
    function dist(k, dest) { const w = A.createWaveShaper(), c = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = i / 255.5 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); } w.curve = c; w.connect(dest); return w; }
    function send(node, r, d) { if (r) { const g = A.createGain(); g.gain.value = r; node.connect(g); g.connect(rev); } if (d) { const g = A.createGain(); g.gain.value = d; node.connect(g); g.connect(dly); } }
    function nz(t, dur, type, f, peak, dec, q, dest) { const s = A.createBufferSource(); s.buffer = nb; const b = A.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; const g = vca(t, peak, .002, 0, dec, dest); s.connect(b); b.connect(g); s.start(t, Math.random() * .4); s.stop(t + Math.min(dur, 2.5)); return {g, b}; }
    /* drums */
    function duck(t) { if (!cur || !cur.side) return; sc.gain.cancelScheduledValues(t); sc.gain.setValueAtTime(.22, t); sc.gain.linearRampToValueAtTime(1, t + .2); }
    function kick(t, v = 1, big) { const g = vca(t, v, .001, .008, big ? .62 : .4); const o = osc("sine", big ? 185 : 155, t, t + .75, dist(1.5, g)); o.frequency.exponentialRampToValueAtTime(52, t + .05); o.frequency.exponentialRampToValueAtTime(43, t + .32);
      const cg = vca(t, .3 * v, .0005, 0, .012); osc("square", 1700, t, t + .02, lp(5200, 1, cg)); nz(t, .02, "highpass", 4200, .16 * v, .01); duck(t); if (big) send(g, .22); }
    function snare(t, v = 1, p = 0) { const dest = pan(p, bus), bg = vca(t, .5 * v, .001, 0, .075, dest); osc("triangle", 205, t, t + .1, bg).frequency.exponentialRampToValueAtTime(165, t + .07);
      const a1 = nz(t, .3, "bandpass", 1500, .55 * v, .18, .6, dest), a2 = nz(t, .15, "highpass", 5200, .28 * v, .09, 0, dest); send(a1.g, .28); }
    function clap(t, v = 1) { for (let i = 0; i < 4; i++) { const n = nz(t + i * .0095, .22, "bandpass", 1250, .38 * v, i === 3 ? .19 : .016, 1.3, pan((i - 1.5) * .12, bus)); if (i === 3) send(n.g, .38); } }
    const HAT = [2, 3, 4.16, 5.43, 6.79, 8.21];
    function hat(t, v = 1, open, p) { const g = vca(t, .085 * v, .0008, 0, open ? .3 : .045, pan(p != null ? p : .22, bus)), bp = A.createBiquadFilter(), hp = A.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 10000; bp.Q.value = .9; hp.type = "highpass"; hp.frequency.value = 7000; bp.connect(hp); hp.connect(g);
      const sN = A.createBufferSource(); sN.buffer = hb; sN.playbackRate.value = .97 + Math.random() * .06; sN.connect(bp); sN.start(t, Math.random() * 1.5); sN.stop(t + (open ? .34 : .07)); if (open) send(g, .15); }
    function tom(t, f, v = 1, p = 0) { const dest = pan(p, bus), g = vca(t, .7 * v, .002, 0, .5, dest); osc("sine", f, t, t + .6, g).frequency.exponentialRampToValueAtTime(f * .55, t + .4); send(g, .4); nz(t, .05, "lowpass", 900, .2 * v, .05, 0, dest); }
    function crash(t, v = 1) { const g = vca(t, .07 * v, .001, 0, 2.2, pan(-.3, bus)), hp = A.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 5500; hp.connect(g); const sC = A.createBufferSource(); sC.buffer = hb; sC.playbackRate.value = 1.39; sC.connect(hp); sC.start(t); sC.stop(t + 2.3); const n = nz(t, 2.4, "highpass", 6500, .16 * v, 1.9, 0, pan(.3, bus)); send(n.g, .4); send(g, .3); }
    /* melodic */
    function bassN(t, n, dur, kind) { const f = hz(n);
      if (kind === "808") { const g = vca(t, .55, .004, dur * .6, dur * .4 + .12, sc); const o = osc("sine", f * 2, t, t + dur + .25, dist(2.4, g)); o.frequency.exponentialRampToValueAtTime(f, t + .045); return; }
      if (kind === "reese") { const g = vca(t, .3, .01, Math.max(.01, dur - .1), .08, sc); const fl = lp(430, 2, g); osc("sawtooth", f, t, t + dur, fl, -16); osc("sawtooth", f, t, t + dur, fl, 16); osc("sine", f, t, t + dur, g); return; }
      const g = vca(t, .3, .005, dur * .4, dur * .6 + .02, sc); const fl = lp(1600, 4, g); fl.frequency.setValueAtTime(1700, t); fl.frequency.exponentialRampToValueAtTime(240, t + dur + .02); osc("sawtooth", f, t, t + dur + .05, fl); osc("square", f / 2, t, t + dur + .05, fl); }
    function pad(t, notes, dur, kind) { const str = kind === "strings"; for (const n of notes) { const g = vca(t, str ? .04 : .03, str ? .5 : .12, Math.max(.05, dur - .8), .7, sc), hp = A.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 150; hp.connect(g); const fl = lp(str ? 1400 : 2400, .5, hp); send(g, .55);
      const vs = [[-14, -.7], [-5, -.25], [5, .25], [14, .7]].map(([d, p]) => osc("sawtooth", hz(n), t, t + dur + .4, pan(p, fl), d + (Math.random() - .5) * 4)); if (str) vib(t, vs, 4.8, 6, .5); } }
    function lead(t, n, dur, kind, v = 1) { const f = hz(n);
      if (kind === "brass") { const g = vca(t, .1 * v, .035, dur * .6, .32); const fl = lp(500, 1.5, g); fl.frequency.setValueAtTime(420, t); fl.frequency.exponentialRampToValueAtTime(3000, t + .07); fl.frequency.exponentialRampToValueAtTime(950, t + dur); const vs = [[-8, -.35], [0, 0], [8, .35]].map(([d, p]) => osc("sawtooth", f, t, t + dur + .4, pan(p, fl), d)); vib(t, vs); send(g, .45, .15); return; }
      if (kind === "pluck") { const g = vca(t, .13 * v, .002, 0, .4); const fl = lp(4500, 3, g); fl.frequency.exponentialRampToValueAtTime(460, t + .34); osc("sawtooth", f, t, t + .45, pan(-.2, fl)); osc("square", f * 2, t, t + .45, pan(.2, fl), 6); send(g, .3, .45); return; }
      if (kind === "arp") { const p = ((n * 7) % 5 - 2) * .2, g = vca(t, .075 * v, .002, dur * .3, dur * .55, pan(p, bus)); const fl = lp(3400, 6, g); osc("square", f, t, t + dur, fl); osc("sawtooth", f, t, t + dur, fl, 9); send(g, .2, .4); return; }
      if (kind === "spic") { const g = vca(t, .05 * v, .002, 0, .13, sc); const fl = lp(2300, 1, g); osc("sawtooth", f, t, t + .16, pan(-.5, fl), -9); osc("sawtooth", f, t, t + .16, pan(.5, fl), 9); send(g, .32); return; }
      if (kind === "power") { const g = vca(t, .055 * v, .005, dur * .7, .12); const fl = lp(3100, 1, g); const L = dist(9, pan(-.45, fl)), Rr = dist(9, pan(.45, fl)); for (const x of [0, 7, 12]) { osc("sawtooth", hz(n + x), t, t + dur + .15, L, -6); osc("sawtooth", hz(n + x), t, t + dur + .15, Rr, 6); } send(g, .22); return; }
      if (kind === "chug") { const g = vca(t, .07 * v, .002, Math.min(.06, dur * .4), .07); const fl = lp(1900, 1.2, g), hp = A.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 90; hp.connect(fl); const L = dist(22, pan(-.6, hp)), Rr = dist(22, pan(.6, hp)); for (const x of [0, 7, 12]) { osc("sawtooth", hz(n + x), t, t + dur + .1, L, -7); osc("sawtooth", hz(n + x), t, t + dur + .1, Rr, 7); } return; }
      if (kind === "clank") { const pp = (Math.random() - .5) * 1.2, g = vca(t, .06 * v, .0008, 0, .22, pan(pp, bus)); const bp = A.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 2400; bp.Q.value = 1.4; bp.connect(g); for (const f2 of [523, 811, 1187, 1663, 2410]) osc("square", f2 * (.97 + Math.random() * .06), t, t + .25, bp); nz(t, .1, "bandpass", 4200, .12 * v, .07, 2, pan(pp, bus)); send(g, .35, .2); return; }
      if (kind === "horn") { const g = vca(t, .09 * v, .11, dur * .7, .45); const fl = lp(1300, .8, g); const vs = [osc("sawtooth", f, t, t + dur + .5, pan(-.15, fl), -4), osc("triangle", f, t, t + dur + .5, pan(.15, fl), 4)]; vib(t, vs, 5.2, 10, .3); send(g, .6, .12); } }
    /* sequencer: 4-bar cycles. intro (filter opens) → full → full+ (lead up an octave) → breakdown → build (snare roll + riser) → drop … */
    function section(c) { if (c === 0) return "intro"; return ["full", "full2", "break", "build"][(c - 1) % 4]; }
    function tick(t, n, sp) { const T = cur, s = n % 16, nb4 = T.prog.length, bar = Math.floor(n / 16) % nb4, cyc = Math.floor(n / (16 * nb4)), [root, ch] = T.prog[bar], sec = section(cyc), cycLen = sp * 16 * nb4;
      const swH = T.swing != null ? T.swing : .06, odd = s % 2 === 1, jit = a => t + (Math.random() - .5) * a, at = str => str ? str[s] : undefined;
      if (s === 0 && bar === 0) { bf.frequency.cancelScheduledValues(t); if (sec === "intro") { bf.frequency.setValueAtTime(700, t); bf.frequency.exponentialRampToValueAtTime(19000, t + cycLen); } else if (sec === "break") { bf.frequency.setValueAtTime(19000, t); bf.frequency.exponentialRampToValueAtTime(2200, t + sp * 8); } else if (sec === "build") { bf.frequency.setValueAtTime(2200, t); bf.frequency.exponentialRampToValueAtTime(19000, t + cycLen); } else bf.frequency.setValueAtTime(19000, t);
        if (sec === "full" && cyc > 1) { kick(t, 1.1, true); crash(t, 1.1); } else if (cyc > 0 && sec !== "break") crash(t, .8); else if (sec === "break") crash(t, .5); }
      const fill = bar === nb4 - 1 && s >= 12 && T.fill && sec !== "build", lastBars = sec === "build" && bar >= nb4 - 2;
      if (sec === "build") { if (s % 4 === 0) kick(jit(.002), .9); if (lastBars) { const k = (bar - (nb4 - 2)) * 16 + s, r = k < 16 ? 2 : 4; for (let q = 0; q < r / 2; q++) snare(t + q * sp * 2 / r, .25 + .6 * k / 32, ((k + q) % 2 ? .15 : -.15)); } else if (s % 8 === 4) snare(jit(.004), .8);
        if (bar === nb4 - 1 && s === 0) riser(t, sp * 16); if (s % 2 === 0) hat(jit(.004), hum(.6)); }
      else if (sec !== "break") {
        const kk = at(T.k); if (kk === "x") kick(jit(.002), hum(1, .06), false); else if (kk === "o") kick(jit(.003), .6);
        if (!fill) { const sn = at(T.s); if (sn === "x") snare(jit(.005) + (odd ? sp * swH * .5 : 0), hum(1, .08)); else if (sn === "o") snare(jit(.006) + (odd ? sp * swH * .5 : 0), hum(.32, .25)); if (at(T.c) === "x") clap(jit(.004), hum(1, .08)); }
        const hh = at(T.h), ht = jit(.006) + (odd ? sp * swH : 0), hv = s % 4 === 0 ? 1 : s % 2 === 0 ? .78 : .55;
        if (hh === "x") hat(ht, hum(hv, .18)); else if (hh === "o") hat(ht, hum(.85), true); else if (hh === "r") { hat(t, .8); hat(t + sp / 3, .45, false, .35); hat(t + 2 * sp / 3, .62, false, .1); }
        if (sec === "full2" && s % 4 === 2 && hh !== "o") hat(ht, .5, true, -.3);
        const tm = at(T.t); if (tm === "x") tom(jit(.004), T.tomF || 90, hum(1, .1), -.2); else if (tm === "o") tom(jit(.004), (T.tomF || 90) * 1.4, hum(.7, .15), .3);
        if (fill === "tom") tom(t, [170, 135, 108, 86][s - 12], 1, [.5, .2, -.2, -.5][s - 12]); else if (fill === "snare") { snare(t, .55, -.2); snare(t + sp / 2, .8, .2); } }
      const b = at(T.bass); if (sec !== "break" && b && b !== "." && b !== "=") { let run = 1; while (T.bass[s + run] === "=") run++; bassN(jit(.002), root + (T.bassOct || 0) + (b === "o" ? 12 : b === "5" ? 7 : 0), sp * run * .95, T.bassK); }
      if (T.pad && s === 0) pad(t, ch, sp * 16, T.pad);
      if (sec === "intro") return;
      const up = sec === "full2" ? 12 : 0;
      for (const L of T.layers) { if (L.bars && !L.bars.includes(bar) && sec !== "break") continue; if (sec === "break" && L.k !== "horn" && L.k !== "brass" && L.k !== "pluck") continue;
        if (typeof L.p === "string") { if (L.p[s] !== "x") continue; if (L.k === "chug") { lead(jit(.002), root + 12, sp * .8, "chug", hum(s % 4 === 0 ? 1 : .85, .06)); continue; } if (L.k === "clank") { lead(jit(.002), 0, sp, "clank", hum(1, .15)); continue; } if (L.k === "power") { let run = 1; while (L.p[s + run] === ".") run++; lead(jit(.003), root + (T.metal ? 12 : 24), sp * Math.min(run, 3), "power", hum(1, .08)); continue; } const tones = ch.concat(ch.map(x => x + 12)); lead(jit(.003), tones[(s + bar * 2) % tones.length] + (L.oct || 0) + (L.k === "arp" ? up : 0), sp * .9, L.k, hum(s % 4 === 0 ? 1 : .8, .1)); }
        else { const v = L.p[s]; if (v == null || v === "=") continue; let run = 1; while (L.p[s + run] === "=") run++; lead(jit(.004), root + 24 + v + (L.k === "spic" ? 0 : up), sp * run, L.k, hum(1, .08)); } } }
    function schedule(until) { if (!on || !A) return; const sp = 60 / cur.bpm / 4; while (next < (until != null ? until : A.currentTime + .3)) { tick(next, step, sp); next += sp; step++; } }
    function start(idx) { const a = init(); if (!a) return; stopLoop(); unmute(); const i = idx != null ? idx : (opts.track | 0) % TRACKS.length; cur = TRACKS[i]; opts.track = (i + 1) % TRACKS.length; saveOpts(); sc.gain.value = 1; bus.gain.value = cur.vol || 1; const de = Math.min(1.4, 60 / cur.bpm * .75); dly.delayTime.value = de; dly2.delayTime.value = de; bf.frequency.value = 19000; on = true; next = a.currentTime + .08; step = 0; timer = setInterval(() => schedule(), 90); schedule(); return cur.name; }
    function stopLoop() { on = false; clearInterval(timer); timer = 0; }
    /* hard stop: cut what's already scheduled too, so O and menu changes are instant */
    function hardStop() { stopLoop(); if (A && out) { const t = A.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0, t + .025); } }
    function unmute() { if (A && out) { const t = A.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(.26, t + .05); } }
    function nextTrack() { if (opts.music === false) return null; return start(); }
    function duckAll(d) { if (out && A) out.gain.setTargetAtTime(d ? .07 : .22, A.currentTime, .25); }
    /* intro sting, synced to the credits animation (hits at 0, 0.6, 2.0, 3.95 s) */
    function impact(t, v) { kick(t, v, true); const n = nz(t, 1.6, "lowpass", 220, .7 * v, 1.3); send(n.g, .5); crash(t, .7 * v); }
    function zap(t, v) { const g = vca(t, .12 * v, .002, .02, .32); const d = dist(6, g); const o = osc("sawtooth", 3200, t, t + .4, d); o.frequency.exponentialRampToValueAtTime(55, t + .34); const o2 = osc("square", 4700, t, t + .3, d); o2.frequency.exponentialRampToValueAtTime(90, t + .26); send(g, .5, .3); nz(t, .25, "highpass", 6000, .25 * v, .2); }
    function stab(t, notes, dur, v = 1) { for (const n of notes) { const g = vca(t, .045 * v, .006, dur * .3, dur * .7); const fl = lp(700, 2, g); fl.frequency.setValueAtTime(700, t); fl.frequency.exponentialRampToValueAtTime(6000, t + .04); fl.frequency.exponentialRampToValueAtTime(900, t + dur); send(g, .55, .25); for (const d of [-14, -6, 0, 6, 14]) osc("sawtooth", hz(n), t, t + dur + .1, fl, d); } }
    function blip(t, f, d = .04, v = .05) { const g = vca(t, v, .002, 0, d); osc("square", f, t, t + d + .02, lp(5000, 1, g)); send(g, .2, .2); }
    function riser(t, dur) { const s = A.createBufferSource(); s.buffer = nb; s.loop = true; const b = A.createBiquadFilter(); b.type = "bandpass"; b.Q.value = 2; b.frequency.setValueAtTime(400, t); b.frequency.exponentialRampToValueAtTime(9000, t + dur); const g = A.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.4, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + .03); s.connect(b); b.connect(g); g.connect(bus); send(g, .4); s.start(t); s.stop(t + dur + .05);
      const g2 = A.createGain(); g2.gain.setValueAtTime(.0001, t); g2.gain.exponentialRampToValueAtTime(.05, t + dur); g2.gain.linearRampToValueAtTime(0, t + dur + .03); g2.connect(bus); const o = osc("sawtooth", 180, t, t + dur, lp(3000, 2, g2)); o.frequency.exponentialRampToValueAtTime(1800, t + dur); }
    function braam(t, notes, v = 1) { for (const n of notes) { const g = vca(t, .13 * v, .05, .5, 1.6); const fl = lp(120, 3, dist(2, g)); fl.frequency.setValueAtTime(120, t); fl.frequency.exponentialRampToValueAtTime(2000, t + .35); fl.frequency.exponentialRampToValueAtTime(320, t + 1.8); send(g, .6); for (const d of [-8, 8]) osc("sawtooth", hz(n), t, t + 2.3, fl, d); } }
    function stingAt(t0, cardLen) { impact(t0, .8); zap(t0, 1);
      impact(t0 + .6, 1.1); zap(t0 + .6, 1.4); stab(t0 + .6, [50, 57, 62, 65, 69], 1.1);
      for (let i = 0; i < 14; i++) blip(t0 + .75 + i * .035, 1500 + i * 110);
      riser(t0 + 1.1, .9);
      braam(t0 + 2.0, [26, 38, 45, 50]); impact(t0 + 2.0, 1.3); zap(t0 + 2.0, 1.2);
      for (let i = 0; i < 16; i++) { const t = t0 + 2.0 + i * .1172; bassN(t, i % 4 === 3 ? 45 : 38, .11, "saw"); if (i % 2 === 0) kick(t, .65); else hat(t, .9); if (i % 4 === 2) clap(t, .6); }
      for (let i = 0; i < Math.min(40, cardLen || 30); i++) blip(t0 + 2.7 + i * .028, 3100, .025, .03);
      riser(t0 + 3.45, .5); impact(t0 + 3.95, 1.2); stab(t0 + 3.95, [50, 57, 62, 66, 69, 74], 1.6, 1.1); zap(t0 + 3.95, 1); }
    function sting(cardLen) { const a = init(); if (!a) return; stopLoop(); if (opts.music === false) return; unmute(); duckAll(false); stingAt(a.currentTime + .04, cardLen); }
    function stinger(win) { const a = init(); if (!a || opts.music === false) return; unmute(); stopLoop(); const t = a.currentTime + .05; impact(t, 1); if (win) { stab(t, [50, 57, 62, 66, 69, 74], 2.2, 1.1); stab(t + .35, [52, 59, 64, 68, 71, 76], 2.6, 1); } else braam(t, [26, 38, 41, 45], .9); }
    async function render(i, secs, isSting) { const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, oc = new OAC(2, 44100 * secs | 0, 44100), keep = [A, hb, out, bus, bf, sc, rev, dly, dly2, nb, cur, on, next, step];
      init(oc); if (isSting) stingAt(.02, 30); else { cur = TRACKS[i]; bus.gain.value = cur.vol || 1; on = true; next = .02; step = 0; schedule(secs - .1); } on = false;
      const buf = await oc.startRendering(); [A, hb, out, bus, bf, sc, rev, dly, dly2, nb, cur, on, next, step] = keep; const d = buf.getChannelData(0); let pk = 0, ss = 0; for (let j = 0; j < d.length; j++) { const x = Math.abs(d[j]); if (x > pk) pk = x; ss += x * x; } return {peak: +pk.toFixed(3), rms: +Math.sqrt(ss / d.length).toFixed(3), nan: d.some(Number.isNaN)}; }
    return {start, lobby, get inLobby() { return on && cur === LOBBY; }, stop: hardStop, duck: duckAll, sting, stinger, next: nextTrack, tracks: TRACKS, get name() { return cur ? cur.name : ""; }, get on() { return on; }, _render: render};
  })();
  /* ---------- damage ---------- */
  function hurt(att, vic, dmg, pt, col, hs) {
    if (!vic.alive || stage !== "play") return; if (vic.prot > 0) { sparks(pt, 5, 0x8fd3ff); return; }
    dmg = Math.round(dmg); let shown = dmg, absorbed = 0; if (vic.armor > 0) { absorbed = Math.min(vic.armor, dmg); vic.armor -= absorbed; dmg -= absorbed; }
    vic.hp -= dmg; if (att !== vic) { att.hits++; att.dmg += shown; }
    if (!(input.fp && !vic.isBot) && !opts.hardcore) { sparks(pt, 7, absorbed && !dmg ? 0x4fa3ff : vic.g.userData.soldier ? 0x9a1010 : 0xff4d4d); number(pt.clone().setY(1.7), hs ? "✦" + shown : String(shown), hs ? "#ffd23f" : absorbed && !dmg ? "#7fc4ff" : att.isBot ? "#ff6b6b" : "#ffffff"); }
    if (!att.isBot && att !== vic) { if (hs) headSfx(); else sfx("hit"); const hm = overlay && overlay.querySelector(".hitm"); if (hm) hm.classList.toggle("hs", !!hs); flash(".hitm"); }
    if (hs && att !== vic) att.hsN = (att.hsN || 0) + 1; if (!vic.isBot && att !== vic) dmgDir(att);
    if (vic.isBot && att !== vic) { vic.ai.heard = {x: att.x, z: att.z, t: 0, who: att}; if (!vic.ai.cover && !vic.W.melee && vic.hp - dmg > 0 && vic.hp < vic.maxHp * .85 && rnd() < (D().cover || .3)) { vic.ai.cover = 1.6 + rnd() * 1.2; vic.ai.coverAt = null; } } if (!vic.isBot) { shake = Math.max(shake, Math.min(.45, .1 + shown / 180)); flash(".vig"); }
    if (vic.isBot) { vic.ai.seen = Math.max(vic.ai.seen, .2); vic.ai.hurt = 1.2; if (att !== vic && att.alive) { vic.ai.tgt = att; vic.ai.tT = 1.5; } }
    if (vic.hp <= 0) kill(att, vic, hs); }
  const who = e => e === ents[0] ? `<b style="color:#fff">YOU</b>` : `<b style="color:${!enemy(ents[0], e) ? "#6bb8ff" : "#ff6b6b"}">${e.name.toUpperCase()}</b>`;
  function kill(k, v, hs) { v.hp = 0; v.alive = false; v.killer = k !== v ? k : null; if (v === ents[0] && v.killer && gm() !== "house") v.g.visible = true; v.resp = gm() === "house" || ROUNDS() ? 1e9 : gm() === "range" ? 1.2 : gm() === "duel" ? 2.3 : 3.2; v.deaths++; if (v.g.userData.soldier) { v.fallT = 0; blood(v); } else shatter(v);
    if (k === v) { if (gm() === "ffa") v.kills = Math.max(0, v.kills - 1); feed(`${who(v)} <span class="wpn">blew themselves up</span>`); }
    else { k.kills++; if (KSCORE()) teamScore[k.team]++; if (k === ents[0]) { killPopup(k.kills, hs); hitStop = hs ? .12 : .08; } feed(`${who(k)} <span class="wpn">${k.W.name}${hs ? ` <b style="color:#ffd23f">✦ HEADSHOT</b>` : ""}</span> ${who(v)}`); }
    sfx(v === ents[0] ? "oof" : k === ents[0] ? "kill" : "hit");
    if (k === ents[0] && k !== v) banner(hs ? "HEADSHOT" : "ELIMINATION", "#ffd23f"); else if (v === ents[0]) banner(k === v ? "SELF-DESTRUCT" : "KILLED BY " + k.name.toUpperCase(), "#ff5a5a"); drawBoard();
    if (gm() === "duel" && k.isBot && k !== v) { k.ai.home = 2.8; k.ai.homeAt = [4 + rnd() * 8, (rnd() - .5) * 12]; k.ai.path = []; }
    if (gm() === "house") { if (!ents.some(o => o.team === 1 && o.alive)) { winner = 0; stage = "end"; endT = 1.8; opts.houseBest = Math.max(opts.houseBest || 0, hLvl()); saveOpts(); banner("HOUSE CLEARED", "#7dff9a"); } else if (!ents[0].alive) { winner = 1; stage = "end"; endT = 1.8; } return; }
    if (ROUNDS()) { checkRound(); return; } if (gm() === "hp" || gm() === "range") return;
    const goal = GOAL(); if (KSCORE() ? teamScore[k.team] >= goal : k !== v && k.kills >= goal) { winner = KSCORE() ? k.team : k; stage = "end"; endT = 1.8; } }
  const playerWon = () => TEAMS() || gm() === "house" ? winner === 0 : winner === ents[0];
  function nearestEnemy(e, needSight) { let best = null, bd = 1e9; for (const o of ents) { if (!o.alive || !enemy(e, o)) continue; const d = Math.hypot(o.x - e.x, o.z - e.z) - (los(e, o) ? 100 : 0); if (needSight && d > -60) continue; if (d < bd) { bd = d; best = o; } } return best; }
  const DUMMY = {x: 0, z: 0, alive: false, swingT: 0, W: {range: 1}, armor: 0, crouch: false};
  function pickTarget(b, dt) { const ai = b.ai; ai.tT = (ai.tT || 0) - dt; if (ai.tT <= 0 || !ai.tgt || !ai.tgt.alive || !enemy(b, ai.tgt)) { ai.tgt = nearestEnemy(b); ai.tT = .7 + rnd() * .5; } return ai.tgt || DUMMY; }
  /* ---------- guns ---------- */
  const muzzleOf = e => { if (!e.isBot && input.fp && vm) { vm.updateMatrixWorld(true); return vm.userData.model.localToWorld(vm.userData.model.userData.muzzle.clone()); } e.g.updateMatrixWorld(true); return e.gun.localToWorld(e.gun.userData.muzzle.clone()); };
  function shoot(e) {
    const W = e.W; e.mag--; e.shots++;
    if (W.heatPerShot) { e.heat = (e.heat || 0) + W.heatPerShot; if (e.heat >= 1) { e.heat = 1; e.over = W.cool; e.spin = 0; sfx("reload"); if (!e.isBot) banner("OVERHEATED", "#ff7a3c"); } } e.flashT = .045; const fl = (!e.isBot && input.fp && vm) ? vm.userData.model.userData.flash : e.gun.userData.flash; fl.visible = true; fl.material.rotation = rnd() * 6;
    const A2 = myAtt(e), sup = !!(A2 && A2.supp), gr = A2 && A2.grip ? .6 : 1; if (sup) fl.visible = false;
    const mz = muzzleOf(e); fx.light.position.copy(mz); fx.light.intensity = sup ? 0 : W.rocket ? 5 : 3; sfx("shot", W, e.isBot ? "far" : sup ? "sup" : null); if (!W.rocket) shell(e);
    if (!e.isBot) { shake = Math.max(shake, (W.rocket ? .25 : W.id === "sg" ? .12 : .025) * gr); if (vm) vm.userData.kick = Math.min(.09, (vm.userData.kick || 0) + (W.rocket ? .2 : W.id === "sg" ? .07 : .012 + W.dmg / 2500) * gr); input.kick = Math.min(.09, (input.kick || 0) + (W.rocket ? .06 : .006 + W.dmg / 3000) * gr); if (input.fp) e.yaw += (rnd() - .5) * .004; }
    e.lastShot = sup ? 0 : performance.now(); hearShot(e, sup ? 9 : 30);
    if (W.lob) { throwNade(e, {speed: 15, up: 3.4, fuse: 1.8, dmg: W.dmg, splash: W.splash, impact: true, from: mz}); return; }
    if (W.rocket) { const a = e.yaw + (rnd() - .5) * 2 * W.spread; rocket(e, mz, a); if (e.gun.userData.loaded) e.gun.userData.loaded.visible = e.mag > 0; return; }
    const pl3 = !e.isBot && input.fp, spr = W.spread * (pl3 ? .55 : 1) * (e.moving ? (pl3 ? 1.35 : 1.7) : 1) * (e.crouch ? .7 : 1) * (1 + (pl3 ? Math.min(.55, e.bloom) : e.bloom)) * (pl3 && vm ? 1 - .85 * vm.userData.adsK : 1) * (A2 && A2.laser && input.laser && !(vm && vm.userData.adsK > .5) ? .6 : 1); e.bloom = Math.min(1.2, e.bloom + .12 * gr); const hitsBy = new Map(), at = new Map(), heads = new Map();
    const ln = !e.isBot && input.fp ? (input.leanK || 0) * .42 : 0; let sx = e.x - Math.cos(e.yaw) * ln, sz = e.z + Math.sin(e.yaw) * ln;
    const aim3d = !e.isBot && input.fp && cam, eyeY = aim3d ? cam.position.y : 0; let bYaw = e.yaw, bPitch = 0;
    if (aim3d) { const cd = new THREE.Vector3(); cam.updateMatrixWorld(); cam.getWorldDirection(cd); bYaw = Math.atan2(cd.x, cd.z); bPitch = Math.asin(Math.max(-1, Math.min(1, cd.y))); sx = cam.position.x; sz = cam.position.z; }
    for (let p = 0; p < (W.pellets || 1); p++) { const a = bYaw + (rnd() - .5) * 2 * spr, dx = Math.sin(a), dz = Math.cos(a), va = aim3d ? bPitch + (rnd() - .5) * 2 * spr * .6 : 0; let [tw] = rayWall(sx, sz, dx, dz, e.crouch); let hitT = Infinity, hitE = null;
      for (const foe of ents) { if (!foe.alive || !enemy(e, foe)) continue; const rad = aim3d ? .3 : .44, fx2 = foe.x - sx, fz2 = foe.z - sz, b = fx2 * dx + fz2 * dz, c = fx2 * fx2 + fz2 * fz2 - rad * rad, disc = b * b - c; if (disc < 0 || b <= 0) continue; let th = b - Math.sqrt(disc);
        if (aim3d) { const yb = eyeY + Math.tan(va) * th, top = foe.crouch ? 1.4 : 1.88; if (yb < .05 || yb > top) continue; }
        if (foe.crouch) for (const q of lowRects) { const tt = rayRect(sx, sz, dx, dz, q); if (tt < th && tt > th - BEHIND) { th = Infinity; tw = Math.min(tw, tt); } } if (th < hitT) { hitT = th; hitE = foe; } }
      const L = Math.min(tw, hitT), end = new THREE.Vector3(sx + dx * L, mz.y - .05 + (rnd() - .5) * .15, sz + dz * L); if (!(opts.hardcore && !e.isBot)) tracer(mz, end);
      if (hitT < tw) { const fall = W.falloff ? (hitT > W.falloff * 1.7 ? .2 : hitT > W.falloff ? .45 : 1) : (hitT > 12 ? .75 : 1);
        let head; if (aim3d) { const y = eyeY + Math.tan(va) * hitT, hy = hitE.crouch ? 1.22 : 1.7; head = Math.abs(y - hy) < .17; } else head = rnd() < (e.isBot ? (D().hs || .07) : .1) / (W.pellets ? 3 : 1);
        if (head) { heads.set(hitE, true); end.y = hitE.crouch ? 1.22 : 1.7; } if (!e.isBot && gm() === "range") rLast = {d: hitT, head}; hitsBy.set(hitE, (hitsBy.get(hitE) || 0) + W.dmg * fall * (opts.hardcore ? (head ? 3.2 : 2.2) : (head ? 1.6 : 1)) * (.92 + rnd() * .16)); at.set(hitE, end); } else if (p < 3) sparks(end, 3); }
    for (const [foe, dmg] of hitsBy) hurt(e, foe, dmg, at.get(foe), null, heads.get(foe)); }
  /* bots hear gunfire: position known roughly, error grows with distance (Close Quarters-style "facts") */
  function hearShot(e, R0 = 30) { for (const o of ents) { if (!o.isBot || !o.alive || !enemy(o, e)) continue; const d = Math.hypot(o.x - e.x, o.z - e.z); if (d > R0 || los(o, e)) continue; const er = d * .18; o.ai.heard = {x: e.x + (rnd() - .5) * er, z: e.z + (rnd() - .5) * er, t: 0, who: e}; } }
  function trigger(e, held, dt) {
    e.cd -= dt; e.bloom = Math.max(0, e.bloom - dt * (held ? .6 : 2.2)); e.flashT -= dt; if (e.flashT <= 0) { e.gun.userData.flash && (e.gun.userData.flash.visible = false); if (vm && vm.userData.model.userData.flash) vm.userData.model.userData.flash.visible = false; }
    if (e.swap > 0) { e.swap -= dt; return; }
    if (e.W.melee) return swing(e, held, dt);
    if (e.W.spin) { e.spin = Math.max(0, Math.min(1, e.spin + (held ? dt / e.W.spin : -dt))); const bar = (!e.isBot && input.fp && vm ? vm.userData.model : e.gun).userData.barrel; if (bar) bar.rotation.z += e.spin * dt * 40; }
    if (!e.W.heatPerShot && (e.over > 0 || e.heat > 0)) { if (e.over > 0) { e.over -= dt; if (e.over <= 0) { e.over = 0; e.heat = 0; } } else e.heat = Math.max(0, e.heat - dt * .35); }
    if (e.W.heatPerShot) { e.heat = Math.max(0, (e.heat || 0) - (held && !e.over ? 0 : dt * .35)); if (e.over > 0) { e.over -= dt; e.heat = Math.max(e.heat, e.over / e.W.cool); heatFx(e, dt); if (e.over <= 0) { e.over = 0; e.heat = 0; } return; } e.mag = 9999; }
    if (e.rel > 0) { e.rel -= dt; if (e.rel <= 0) { e.mag = e.W.mag; if (e.gun.userData.loaded) e.gun.userData.loaded.visible = true; } return; }
    if (e.mag <= 0) { e.rel = e.W.reload; sfx("reload"); return; }
    if (!held) { e.idleT = (e.idleT || 0) + dt; if (!e.W.heatPerShot && e.idleT > 1.1 && e.mag < e.W.mag * .5) reload(e); } else e.idleT = 0;
    if (!held) { if (e.cd < 0) e.cd = 0; e.latch = 0; return; } e.prot = 0; if (e.W.spin && e.spin < 1) return;
    const fm = !e.isBot && ["pistol", "hand", "revolver"].includes(e.W.id) ? "semi" : !e.isBot && !e.W.spin && !e.W.rocket && !e.W.lob ? (opts.fire || "auto") : "auto", cap = fm === "semi" ? 1 : fm === "burst" ? 3 : Infinity; if ((e.latch || 0) >= cap) return;
    let n = 0; while (e.cd <= 0 && e.mag > 0 && n++ < 3 && (e.latch || 0) < cap) { shoot(e); e.latch = (e.latch || 0) + 1; e.cd += 1 / e.W.rate * (fm === "burst" ? .75 : 1); if (stage !== "play") return; } }
  function reload(e) { if (!e.W.melee && e.rel <= 0 && e.mag < e.W.mag) { e.rel = e.W.reload; sfx("reload"); } }

  /* ---------- rockets and explosions ---------- */
  const rocketGeo = new THREE.CylinderGeometry(.06, .06, .42, 10); rocketGeo.rotateX(Math.PI / 2);
  function rocket(e, from, a) { const g = new THREE.Group(); g.add(new THREE.Mesh(rocketGeo, S(0x9aa3ad, {metalness: .6, roughness: .3}))); const nose = new THREE.Mesh(new THREE.ConeGeometry(.06, .16, 10), S(0xd63031)); nose.rotation.x = Math.PI / 2; nose.position.z = .29; g.add(nose);
    const tail = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), glow(0xffb347, 3)); tail.position.z = -.25; g.add(tail); const pl = new THREE.PointLight(0xff9a3c, 2.5, 4, 2); pl.position.z = -.3; g.add(pl);
    g.position.copy(from); g.rotation.y = a; scene.add(g); rockets.push({g, e, a, v: e.W.rocketSpeed || 21, W: e.W, life: 4, age: 0, puffT: 0}); if (e.W.id === "baz") g.scale.setScalar(1.6); }
  function puff(p, big) { const s = puffs.find(x => x.life <= 0) || (puffs.length < 160 ? (() => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: smokeTex(), color: 0xcfd3da, transparent: true, depthWrite: false})); scene.add(sp); const o = {s: sp, life: 0, v: new THREE.Vector3()}; puffs.push(o); return o; })() : puffs[0]);
    s.s.position.copy(p); s.s.scale.setScalar(big ? .8 : .3); s.s.material.opacity = big ? .8 : .6; s.s.material.color.setHex(big ? 0x6b6b70 : 0xcfd3da); s.s.visible = true; s.life = s.max = big ? 1.4 : .7; s.big = big; s.v.set((rnd() - .5) * (big ? 2 : .3), big ? 1 + rnd() : .3, (rnd() - .5) * (big ? 2 : .3)); }
  let _smoke; function smokeTex() { return _smoke || (_smoke = tex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, "rgba(255,255,255,.9)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); })); }
  function explode(p, owner, dmg0, splash0) { const W = {dmg: dmg0 || owner.W.dmg, splash: splash0 || owner.W.splash || 3.4}; boom(owner.isBot && Math.hypot(p.x - ents[0].x, p.z - ents[0].z) > 8);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({color: 0xffc06a, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false})); ball.material.color.multiplyScalar(2.5); ball.position.copy(p); ball.scale.setScalar(.2); scene.add(ball);
    const ring = new THREE.Mesh(new THREE.RingGeometry(.6, 1, 32), new THREE.MeshBasicMaterial({color: 0xffe0a0, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide})); ring.rotation.x = -Math.PI / 2; ring.position.set(p.x, .06, p.z); scene.add(ring);
    booms.push({ball, ring, t: 0}); fx.light.position.copy(p); fx.light.intensity = 14; fx.light.distance = 12; sparks(p, 30, 0xffa94d); for (let i = 0; i < 10; i++) puff(p.clone().add(new THREE.Vector3((rnd() - .5) * 1.2, rnd() * .6, (rnd() - .5) * 1.2)), true);
    const sc = new THREE.Mesh(new THREE.CircleGeometry(1.1, 24), new THREE.MeshBasicMaterial({color: 0x111111, transparent: true, opacity: .55, depthWrite: false})); sc.rotation.x = -Math.PI / 2; sc.position.set(p.x, .012, p.z); scene.add(sc); scorch.push({m: sc, life: 7});
    const dp = Math.hypot(p.x - ents[0].x, p.z - ents[0].z); shake = Math.max(shake, Math.max(0, .55 - dp * .05));
    for (const e of ents) { if (!e.alive || (e !== owner && !enemy(owner, e))) continue; const d = Math.hypot(e.x - p.x, e.z - p.z); if (d > W.splash) continue; let dmg = W.dmg * (.25 + .75 * (1 - d / W.splash)); if (!los({x: p.x, z: p.z}, e)) dmg *= .35; if (e === owner) dmg *= .5;
      hurt(owner, e, dmg, new THREE.Vector3(e.x, 1, e.z)); if (e.alive) { const k = .9 * (1 - d / W.splash), nx = (e.x - p.x) / (d || 1), nz = (e.z - p.z) / (d || 1); move(e, nx, nz, k * 12, .05); } } }
  function stepRockets(dt) {
    rockets = rockets.filter(r => { r.age += dt; r.life -= dt; const dx = Math.sin(r.a), dz = Math.cos(r.a), steps = 4; let hit = null;
      for (let i = 0; i < steps && !hit; i++) { r.g.position.x += dx * r.v * dt / steps; r.g.position.z += dz * r.v * dt / steps; const x = r.g.position.x, z = r.g.position.z;
        if (blockedAt(x, z, .06)) hit = r.g.position.clone(); for (const e of ents) if (e.alive && (e === r.e ? r.age > .25 : enemy(r.e, e)) && Math.hypot(e.x - x, e.z - z) < .55) hit = r.g.position.clone(); }
      r.puffT -= dt; if (r.puffT <= 0) { puff(r.g.position.clone().add(new THREE.Vector3(-dx * .3, 0, -dz * .3))); r.puffT = .025; }
      if (hit || r.life <= 0) { scene.remove(r.g); explode(hit || r.g.position.clone(), r.e, r.W.dmg, r.W.splash); return false; } return true; });
    for (const s of puffs) if (s.life > 0) { s.life -= dt; s.s.position.addScaledVector(s.v, dt); const k = 1 - s.life / s.max; s.s.scale.setScalar((s.big ? .8 : .3) + k * (s.big ? 2.2 : .9)); s.s.material.opacity = (s.big ? .8 : .55) * (1 - k); if (s.life <= 0) s.s.visible = false; }
    booms = booms.filter(b => { b.t += dt; const k = b.t / .35; b.ball.scale.setScalar(.2 + k * 3.2); b.ball.material.opacity = Math.max(0, 1 - k); b.ring.scale.setScalar(.5 + k * 4); b.ring.material.opacity = Math.max(0, 1 - k);
      if (k >= 1) { scene.remove(b.ball); scene.remove(b.ring); return false; } return true; });
    scorch = scorch.filter(s => { s.life -= dt; s.m.material.opacity = Math.min(.55, s.life / 3); if (s.life <= 0) { scene.remove(s.m); return false; } return true; });
    if (fx.light.distance > 6) fx.light.distance = Math.max(6, fx.light.distance - dt * 20); }

  /* ---------- grenades and mines ---------- */
  const nadeGeo = new THREE.SphereGeometry(.09, 10, 8);
  function throwNade(e, o) { const m = new THREE.Group(); const b = new THREE.Mesh(nadeGeo, S(o.impact ? 0x8a7a3a : 0x3c4a2c, {roughness: .6})); b.scale.set(1, 1.25, 1); m.add(b); const lv = new THREE.Mesh(new THREE.BoxGeometry(.03, .08, .03), S(0x888888, {metalness: .7})); lv.position.set(.05, .08, 0); m.add(lv);
    const from = o.from ? o.from.clone() : new THREE.Vector3(e.x + Math.sin(e.yaw) * .4, 1.5, e.z + Math.cos(e.yaw) * .4), pitch = !e.isBot && input.fp ? input.pitch : 0;
    const v = new THREE.Vector3(Math.sin(e.yaw) * o.speed * Math.cos(pitch * .8), o.up + pitch * 9, Math.cos(e.yaw) * o.speed * Math.cos(pitch * .8)); m.position.copy(from); scene.add(m);
    nades.push({m, v, fuse: o.fuse, owner: e, dmg: o.dmg, splash: o.splash, impact: !!o.impact, age: 0}); if (!o.impact) whoosh(); }
  function dropMine(e) { if (e.mines <= 0 || mines.filter(x => x.owner === e).length >= 3) return; e.mines--; const g = new THREE.Group(); cyl(g, .22, .24, .07, S(0x3a3d2c, {roughness: .7, metalness: .3}), 0, .035, 0, 16); const led = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 6), glow(0xff2a2a, 3)); led.position.y = .08; g.add(led);
    g.position.set(e.x - Math.sin(e.yaw) * .4, 0, e.z - Math.cos(e.yaw) * .4); scene.add(g); mines.push({g, led, x: g.position.x, z: g.position.z, owner: e, arm: 1}); sfx("reload"); }
  function stepThrown(dt, t) {
    nades = nades.filter(n => { n.age += dt; n.fuse -= dt; n.v.y -= 15 * dt; const p = n.m.position, nx = p.x + n.v.x * dt, nz = p.z + n.v.z * dt; let ny = p.y + n.v.y * dt, bounced = false;
      if (blockedAt(nx, p.z, .08) && p.y < 3.2) { n.v.x *= -.45; bounced = true; } else p.x = nx; if (blockedAt(p.x, nz, .08) && p.y < 3.2) { n.v.z *= -.45; bounced = true; } else p.z = nz;
      if (ny < .09) { ny = .09; n.v.y *= -.32; n.v.x *= .66; n.v.z *= .66; bounced = true; } p.y = ny; n.m.rotation.x += dt * 9; n.m.rotation.z += dt * 6;
      const hitE = n.impact && n.age > .12 && ents.some(o => o.alive && enemy(n.owner, o) && Math.hypot(o.x - p.x, o.z - p.z) < .6 && p.y < 2);
      if (n.fuse <= 0 || hitE || (n.impact && bounced && n.age > .15)) { scene.remove(n.m); explode(p.clone(), n.owner, n.dmg, n.splash); return false; } return true; });
    mines = mines.filter(mn => { mn.arm -= dt; mn.led.visible = mn.arm > 0 ? Math.sin(t * 20) > 0 : Math.sin(t * 5) > .3;
      if (mn.arm <= 0 && ents.some(o => o.alive && enemy(mn.owner, o) && Math.hypot(o.x - mn.x, o.z - mn.z) < 1.3)) { scene.remove(mn.g); explode(new THREE.Vector3(mn.x, .3, mn.z), mn.owner, 140, 3.2); return false; } return true; }); }
  /* ---------- blades ---------- */
  let trail = null;
  function swing(e, held, dt) {
    e.dashCd = Math.max(0, e.dashCd - dt);
    if (e.swingT > 0) { e.swingT -= dt; const p = 1 - e.swingT / e.W.swing;
      if (p >= .38 && !e.swingHit) { e.swingHit = true; let foe = null, fd = 1e9; for (const o of ents) { if (!o.alive || !enemy(e, o)) continue; const d0 = Math.hypot(o.x - e.x, o.z - e.z); let a0 = Math.atan2(o.x - e.x, o.z - e.z) - e.yaw; while (a0 > Math.PI) a0 -= 2 * Math.PI; while (a0 < -Math.PI) a0 += 2 * Math.PI; if (d0 < e.W.range + .35 && Math.abs(a0) < e.W.arc / 2 + .15 && d0 < fd) { fd = d0; foe = o; } } foe = foe || {alive: false};
        if (foe.alive) { const d = Math.hypot(foe.x - e.x, foe.z - e.z); let da = Math.atan2(foe.x - e.x, foe.z - e.z) - e.yaw; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
          if (d < e.W.range + .35 && Math.abs(da) < e.W.arc / 2 + .15 && los(e, foe)) { const pt = new THREE.Vector3(foe.x, 1.1, foe.z); hurt(e, foe, e.W.dmg * (.95 + rnd() * .1), pt); sfx("hit"); if (foe.alive) { const nx = (foe.x - e.x) / (d || 1), nz = (foe.z - e.z) / (d || 1); move(foe, nx, nz, 10 * (e.W.id === "great" ? 1.6 : 1), .05); if (foe.isBot) foe.ai.stagger = .25; } } } showTrail(e); }
      return; }
    if (held && e.alive) { e.swingT = e.W.swing; e.swingHit = false; e.prot = 0; whoosh(); } }
  function showTrail(e) { if (!trail) { trail = new THREE.Mesh(new THREE.RingGeometry(.4, 1, 32, 1, 0, 1), new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false})); trail.rotation.x = -Math.PI / 2; scene.add(trail); }
    const W = e.W, g = new THREE.RingGeometry(.35, W.range + .2, 24, 1, -Math.PI / 2 - W.arc / 2, W.arc); trail.geometry.dispose(); trail.geometry = g; trail.material.color.setHex(W.col); trail.material.color.multiplyScalar(2); trail.material.opacity = .85; trail.position.set(e.x, 1.05, e.z); trail.rotation.set(-Math.PI / 2, 0, e.yaw); trail.visible = true; trail.userData.t = .16; }
  function dash(e) { if (!e.W.melee || e.dashCd > 0 || !e.alive) return; e.dashT = .17; e.dashCd = 1.6; whoosh(); for (let i = 0; i < 4; i++) puff(new THREE.Vector3(e.x, .2, e.z)); }
  function poseBlade(e, t) { const u = e.g.userData; if (e.swingT > 0) { const p = 1 - e.swingT / e.W.swing, k = p < .3 ? p / .3 : 1 - (p - .3) / .7; const sweep = e.W.id === "spear" ? 0 : (p < .3 ? 1.3 : 1.3 - (p - .3) / .45 * 2.6);
      u.armR.rotation.set(e.W.id === "spear" ? -1.5 : -1.35 - k * .3, Math.max(-1.3, sweep), 0); if (u.elbowR) u.elbowR.rotation.x = e.W.id === "spear" ? -(.9 - Math.min(1, p / .4) * .9) : -.2; }
    else { u.armR.rotation.set(-.75 + Math.sin(t * 2) * .04, .2, 0); if (u.elbowR) u.elbowR.rotation.x = -.9; }
    u.armL.rotation.set(e.W.id === "dagger" ? -1 : -.25, 0, .15); if (u.elbowL) u.elbowL.rotation.x = e.W.id === "dagger" ? -.9 : -.3; }

  /* ---------- pickups: medkits every 30 s, super armour drops ---------- */
  function makeDrop(at) { const g = new THREE.Group(); const crate = new THREE.Group(); box(crate, .8, .6, .8, S(0x2f7dff, {metalness: .4, roughness: .35}), 0, 0, 0); box(crate, .84, .1, .84, S(0xf5c518, {metalness: .5}), 0, .32, 0); box(crate, .84, .1, .84, S(0xf5c518, {metalness: .5}), 0, -.32, 0);
    const sh = tex(128, 128, (c) => { c.fillStyle = "#0b2a6b"; c.fillRect(0, 0, 128, 128); c.fillStyle = "#7fd0ff"; c.beginPath(); c.moveTo(64, 14); c.lineTo(108, 30); c.lineTo(100, 84); c.lineTo(64, 114); c.lineTo(28, 84); c.lineTo(20, 30); c.closePath(); c.fill(); c.fillStyle = "#0b2a6b"; c.font = "900 30px Arial"; c.textAlign = "center"; c.fillText("100", 64, 76); });
    for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.5, .5), new THREE.MeshBasicMaterial({map: sh, toneMapped: false})); p.position.set(Math.sin(i * Math.PI / 2) * .41, 0, Math.cos(i * Math.PI / 2) * .41); p.rotation.y = i * Math.PI / 2; crate.add(p); }
    g.add(crate); const chute = new THREE.Group(); const can = new THREE.Mesh(new THREE.SphereGeometry(1.3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.4), new THREE.MeshStandardMaterial({color: 0xffffff, side: THREE.DoubleSide, roughness: .8, map: tex(128, 64, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? "#e03c31" : "#ffffff"; c.fillRect(i * 16, 0, 16, 64); } })}));
    can.position.y = 2.4; chute.add(can); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, L = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, 2.2, 4), new THREE.MeshBasicMaterial({color: 0xdddddd})); L.position.set(Math.cos(a) * .55, 1.35, Math.sin(a) * .55); L.rotation.set(Math.sin(a) * .42, 0, -Math.cos(a) * .42); chute.add(L); } g.add(chute);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.45, .45, 30, 20, 1, true), new THREE.MeshBasicMaterial({color: 0x4fa3ff, transparent: true, opacity: .18, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false})); beam.position.set(at[0], 15, at[1]); scene.add(beam);
    const mark = new THREE.Mesh(new THREE.RingGeometry(.7, .85, 32), glow(0x4fa3ff, 2)); mark.rotation.x = -Math.PI / 2; mark.position.set(at[0], .05, at[1]); scene.add(mark);
    g.position.set(at[0], 18, at[1]); scene.add(g); return {g, crate, chute, beam, mark, x: at[0], z: at[1], landed: false, life: 25}; }
  function clearDrop() { if (!drop) return; for (const o of [drop.g, drop.beam, drop.mark]) scene.remove(o); drop = null; }
  function stepPickups(dt, t) {
    medT -= dt; if (medT <= 0) { medT = 30; meds.forEach((m, i) => { if (!m.visible) { m.visible = true; m.position.set(MED[i][0], .7, MED[i][1]); } }); feed(`<span style="color:#5dff9b">+ Medkits are back</span>`); }
    for (const m of meds) if (m.visible) { m.rotation.y += dt * 2; m.position.y = .7 + Math.sin(t * 3) * .08; for (const e of ents) if (e.alive && e.hp < e.maxHp && Math.hypot(e.x - m.position.x, e.z - m.position.z) < .8) { e.hp = Math.min(e.maxHp, e.hp + 50); m.visible = false; number(m.position.clone().setY(1.8), "+50", "#5dff9b"); if (!e.isBot) sfx("heal"); break; } }
    dropT -= dt; if (dropT <= 0 && !drop) { dropT = 40; const spots = DROPS.filter(([x, z]) => !blockedAt(x, z, .5) && ents.every(e => Math.hypot(e.x - x, e.z - z) > 2)); drop = makeDrop(pick(spots.length ? spots : DROPS)); banner("SUPER ARMOUR DROP", "#7fc4ff"); feed(`<span style="color:#7fc4ff">Armour drop incoming</span>`); }
    if (drop) { drop.mark.scale.setScalar(1 + Math.sin(t * 6) * .08);
      if (!drop.landed) { drop.g.position.y = Math.max(.45, drop.g.position.y - dt * 5.5); drop.g.rotation.y += dt * .6; drop.chute.rotation.z = Math.sin(t * 2) * .08; if (drop.g.position.y <= .45) { drop.landed = true; drop.chute.visible = false; puff(new THREE.Vector3(drop.x, .3, drop.z), true); } }
      else { drop.life -= dt; drop.crate.rotation.y += dt; drop.beam.material.opacity = .12 + Math.sin(t * 4) * .05;
        for (const e of ents) if (e.alive && Math.hypot(e.x - drop.x, e.z - drop.z) < .95) { e.armor = 100; number(new THREE.Vector3(drop.x, 1.9, drop.z), "+100 ARMOUR", "#7fc4ff"); banner(e.isBot ? "BOT GOT SUPER ARMOUR" : "SUPER ARMOUR", e.isBot ? "#ff6b6b" : "#7fc4ff"); if (!e.isBot) sfx("heal"); clearDrop(); break; }
        if (drop && drop.life <= 0) clearDrop(); } } }

  /* ---------- bot brain ---------- */
  function think(b, p, dt) {
    if (b.ai.dummy) { const dm = b.ai.dummy; b.moving = false; if (dm.sway) { const tz = dm.z0 + Math.sin(time * .8 + dm.ph) * dm.sway; if (Math.abs(tz - b.z) > .08) b.moving = move(b, 0, tz - b.z, 2.3, dt); } b.yaw = -Math.PI / 2; b.crouch = false; return; }
    const ai = b.ai, Dd = D(), see = p.alive && los(b, p), dist = Math.hypot(p.x - b.x, p.z - b.z);
    if (see) { ai.ls = [p.x, p.z]; ai.lsT = 0; } else ai.lsT = (ai.lsT || 0) + dt;
    if (ai.heard) { ai.heard.t += dt; if (ai.heard.t > 10 || !ai.heard.who.alive) ai.heard = null; else if (!see && ai.heard.who !== p && ai.heard.t < .3 && enemy(b, ai.heard.who)) { ai.tgt = ai.heard.who; ai.tT = 2; } }
    if (see) ai.kn = {x: p.x, z: p.z, t: 0, who: p}; else if (p.alive && dist < (p.crouch ? 3 : p.moving ? 9 : 4.5)) ai.kn = {x: p.x + (rnd() - .5) * 1.5, z: p.z + (rnd() - .5) * 1.5, t: 0, who: p};
    else if (ai.heard && ai.heard.who === p && (!ai.kn || ai.heard.t < ai.kn.t)) ai.kn = {x: ai.heard.x, z: ai.heard.z, t: ai.heard.t, who: p};
    if (ai.kn) { ai.kn.t += dt; if (ai.kn.t > 10 || ai.kn.who !== p || !p.alive) ai.kn = null; else ai.guard = false; }
    let flee = null; for (const n of nades) { const q = n.m.position, dd = Math.hypot(q.x - b.x, q.z - b.z); if (n.age > .2 && !n.impact && dd < n.splash + .9) { const k = 1 / (dd || 1); flee = [(b.x - q.x) * k, (b.z - q.z) * k]; break; } }
    if (!blades() && !see && ai.ls && ai.lsT > .6 && ai.lsT < 5 && b.nades > 0 && b.swap <= 0) { const dl = Math.hypot(ai.ls[0] - b.x, ai.ls[1] - b.z); if (dl > 5 && dl < 17 && rnd() < dt * .45) { b.yaw = Math.atan2(ai.ls[0] - b.x, ai.ls[1] - b.z); b.nades--; throwNade(b, {speed: Math.min(16, 5 + dl * .62), up: 4.6, fuse: 2.2, dmg: 120, splash: 4}); } }
    if (ai.cover > 0 && b.mines > 0 && rnd() < dt * .3) dropMine(b);
    b.wT -= dt; if (b.wT <= 0 && b.swap <= 0 && b.swingT <= 0) { b.wT = 2.5 + rnd() * 2.5; let pool;
      if (blades()) pool = dist > 3 ? ["spear", "katana", "axe", "scythe"] : dist < 1.7 ? ["dagger", "katana", "sabres", "machete", "rapier"] : ["katana", "axe", "great", "hammer", "machete"];
      else { const ok = Dd.guns; pool = (dist < 5 ? ["sg", "smg", "pistol", "dbl", "pdw", "mpistol"] : dist < 11 ? ["ar", "mini", "smg", "hand", "gl", "raider", "revolver"] : ["lmg", "rpg", "baz", "ar", "hand", "dmr", "sniper"]).filter(id => ok.includes(id)); if (!pool.length) pool = ok; }
      if (!pool.includes(b.W.id)) equip(b, pick(pool)); }
    if (b.W.heatPerShot && b.over > 0 && b.swap <= 0 && rnd() < dt * 2) equip(b, pick(Dd.guns.filter(id => id !== "mini")));
    if (!b.W.melee && b.mag <= 0 && b.swap <= 0 && b.W.id !== "pistol" && Dd.guns.includes("pistol") && rnd() < .5) equip(b, "pistol");
    const W = b.W;
    ai.seen = see ? ai.seen + dt : Math.max(0, ai.seen - dt * 2); ai.rep -= dt; ai.st -= dt; ai.hurt = Math.max(0, (ai.hurt || 0) - dt); ai.stagger = Math.max(0, (ai.stagger || 0) - dt); ai.home = Math.max(0, (ai.home || 0) - dt); ai.dodgeT = Math.max(0, (ai.dodgeT || 0) - dt);
    let mx = 0, mz = 0, goal = null;
    const medGoal = meds.filter(m => m.visible && b.hp < b.maxHp * .7).sort((m1, m2) => Math.hypot(m1.position.x - b.x, m1.position.z - b.z) - Math.hypot(m2.position.x - b.x, m2.position.z - b.z))[0];
    const armGoal = drop && drop.landed && b.armor < 50 && Math.hypot(drop.x - b.x, drop.z - b.z) < Math.hypot(drop.x - p.x, drop.z - p.z) + 3 ? [drop.x, drop.z] : null;
    if (!W.melee && b.hp < b.maxHp * .38 && !ai.coverUsed && see) { ai.cover = 4; ai.coverAt = null; ai.coverUsed = true; }
    if (ai.home > 0 && !see) goal = ai.homeAt;
    else if (armGoal && (!see || dist > 5)) goal = armGoal;
    else if (ai.cover > 0) { ai.cover -= dt; if (!ai.coverAt || ai.rep <= 0) { let best = null, bd = 1e9; for (let k = 0; k < 40; k++) { const x = b.x + (rnd() - .5) * 12, z = b.z + (rnd() - .5) * 12; if (blockedAt(x, z, .4) || los({x, z}, p)) continue; const d = Math.hypot(x - b.x, z - b.z); if (d < bd) { bd = d; best = [x, z]; } } ai.coverAt = best; ai.rep = .8; }
      if (ai.coverAt) goal = ai.coverAt; else ai.cover = 0; if (!see && b.mag < W.mag * .6) reload(b); }
    else if (medGoal && Math.hypot(medGoal.position.x - b.x, medGoal.position.z - b.z) < Math.hypot(medGoal.position.x - p.x, medGoal.position.z - p.z) + 2) goal = [medGoal.position.x, medGoal.position.z];
    else if (W.melee) {
      if (see && dist < 7) { const nx = (p.x - b.x) / dist, nz = (p.z - b.z) / dist;
        if (ai.dodgeT > 0) { mx = -nz * ai.sdir; mz = nx * ai.sdir; }
        else if (dist > W.range * .8) { mx = nx; mz = nz; if (ai.st <= 0) { ai.sdir = rnd() < .5 ? -1 : 1; ai.st = .5 + rnd(); } mx += -nz * ai.sdir * .35; mz += nx * ai.sdir * .35; }
        else if (b.swingT <= 0) { mx = -nz * ai.sdir * .6 - nx * .2; mz = nx * ai.sdir * .6 - nz * .2; }
        if (p.swingT > 0 && dist < p.W.range + 1 && ai.dodgeT <= 0 && rnd() < Dd.dodge * dt * 8) { ai.dodgeT = .3; ai.sdir = rnd() < .5 ? -1 : 1; if (rnd() < .5) { b.yaw = Math.atan2(-nz * ai.sdir, nx * ai.sdir); dash(b); } }
        if (dist > 2.8 && dist < 6.5 && b.dashCd <= 0 && ai.seen > Dd.react && rnd() < Dd.dash * dt * 3) dash(b); }
      else goal = [p.x, p.z]; }
    else if (see && dist < 14) { if (ai.st <= 0) { ai.sdir = rnd() < .5 ? -1 : 1; ai.st = .45 + rnd() * .9; } const nx = (p.x - b.x) / dist, nz = (p.z - b.z) / dist; mx = -nz * ai.sdir; mz = nx * ai.sdir; const want = W.want || 8; if (dist > want + 1.5) { mx += nx * .8; mz += nz * .8; } else if (dist < want - 2.5) { mx -= nx * .7; mz -= nz * .7; } }
    else { if (!see && b.mag < W.mag * .35) reload(b);
      if (ai.kn) { const k = ai.kn, dk = Math.hypot(k.x - b.x, k.z - b.z); ai.flT = (ai.flT || 0) - dt;
        if (ai.flT <= 0) { ai.flT = 2 + rnd() * 1.5; ai.fl = null; if (dk > 6 && rnd() < (Dd.flank || .45)) { const side = rnd() < .5 ? -1 : 1, R2 = Math.max(4, Math.min(dk * .65, W.want || 8)), base = Math.atan2(b.x - k.x, b.z - k.z);
          for (const off of [1.3, .95, 1.7]) { const a = base + side * off, fx2 = k.x + Math.sin(a) * R2, fz2 = k.z + Math.cos(a) * R2; if (Math.abs(fx2) < HX - 1.5 && Math.abs(fz2) < HZ - 1.5 && !blockedAt(fx2, fz2, .45)) { ai.fl = [fx2, fz2]; break; } } } }
        if (ai.fl && Math.hypot(ai.fl[0] - b.x, ai.fl[1] - b.z) < 1.2) ai.fl = null; goal = ai.fl || [k.x, k.z]; if (!ai.fl && dk < 1.2 && !see) ai.kn = null; }
      else if (gm() === "house" && b.ally && ents[0].alive) { const me = ents[0], side = b.hIdx % 2 ? .9 : -.9, gx = me.x - Math.sin(me.yaw) * 1.7 + Math.cos(me.yaw) * side, gz = me.z - Math.cos(me.yaw) * 1.7 - Math.sin(me.yaw) * side; goal = Math.hypot(gx - b.x, gz - b.z) > .9 && !blockedAt(gx, gz, .4) ? [gx, gz] : Math.hypot(me.x - b.x, me.z - b.z) > 3 ? [me.x, me.z] : null; }
      else if (ai.guard) goal = null;
      else if (gm() === "hp" && hpPts.length) { const [hx, hz] = hpPts[hpIdx]; if (!ai.hpOff) { ai.hpOff = [0, 0]; for (let k = 0; k < 8; k++) { const o = [(rnd() - .5) * HPR * 1.4, (rnd() - .5) * HPR * 1.4]; if (!blockedAt(hx + o[0], hz + o[1], .45)) { ai.hpOff = o; break; } } } const gx = hx + ai.hpOff[0], gz = hz + ai.hpOff[1]; goal = Math.hypot(gx - b.x, gz - b.z) > 1 ? [gx, gz] : null; }
      else { ai.roamT = (ai.roamT || 0) - dt; if (!ai.roam || ai.roamT <= 0 || Math.hypot(ai.roam[0] - b.x, ai.roam[1] - b.z) < 1.5) { ai.roamT = 5 + rnd() * 3; const near = p.alive && rnd() < .65; let rx = 0, rz = 0;
          for (let tries = 0; tries < 14; tries++) { rx = near ? p.x + (rnd() - .5) * 24 : (rnd() - .5) * (AW - 8); rz = near ? p.z + (rnd() - .5) * 24 : (rnd() - .5) * (AD - 8); if (Math.abs(rx) < HX - 2 && Math.abs(rz) < HZ - 2 && !blockedAt(rx, rz, .45)) break; } ai.roam = [rx, rz]; }
        goal = ai.roam; } }
    if (flee) { goal = null; mx = flee[0]; mz = flee[1]; }
    if (goal) { if (ai.rep <= 0 || !ai.path.length) { ai.path = bfs(b.x, b.z, goal[0], goal[1]); ai.rep = .5; } const nxt = ai.path[0]; if (nxt) { const ex = nxt[0] - b.x, ez = nxt[1] - b.z; if (Math.hypot(ex, ez) < .25) ai.path.shift(); else { mx = ex; mz = ez; } } }
    if (ai.stagger > 0) { mx = mz = 0; }
    const sp = W.speed * Dd.spd * (goal && !see ? 1.08 : .95) * (b.dashT > 0 ? 3.2 : 1);
    const ox = b.x, oz = b.z; let moved = false; if (b.dashT > 0) { moved = move(b, Math.sin(b.yaw), Math.cos(b.yaw), sp, dt); } else if (mx || mz) moved = move(b, mx, mz, sp, dt);
    if ((mx || mz) && !moved) { ai.sdir *= -1; ai.st = .4; ai.path = []; }
    if (mx || mz) { ai.stuck = Math.hypot(b.x - ox, b.z - oz) < sp * dt * .3 ? (ai.stuck || 0) + dt : 0; if (ai.stuck > .4) { ai.path = []; ai.rep = 0; ai.sdir *= -1; move(b, (rnd() - .5), (rnd() - .5), W.speed, dt * 3); ai.stuck = 0; } }
    b.moving = moved;
    ai.errT -= dt; if (ai.errT <= 0) { ai.err = (rnd() - .5) * 2 * Dd.err * (ai.hurt > 0 ? 1.5 : 1) * (W.melee ? .5 : 1); ai.errT = .3 + rnd() * .3; }
    const aimAt = W.rocket ? Math.atan2(p.x - b.x, p.z - b.z) : Math.atan2(p.x - b.x, p.z - b.z);
    let want = see ? aimAt + ai.err : (moved ? Math.atan2(mx || Math.sin(b.yaw), mz || Math.cos(b.yaw)) : b.yaw); if (b.dashT > 0) want = b.yaw; let d = want - b.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; b.yaw += Math.sign(d) * Math.min(Math.abs(d), Dd.turn * dt);
    let fire = false;
    if (W.melee) fire = see && ai.seen > Dd.react && dist < W.range + .1 && Math.abs(d) < W.arc / 2 && ai.stagger <= 0;
    else if (see && ai.seen > Dd.react && Math.abs(d) < .2 && dist < 22 && !(W.rocket && dist < 3.6)) { if (ai.pause > 0) ai.pause -= dt; else { ai.burst += dt; fire = true; if (!W.spin && ai.burst > Dd.burst[0] + rnd() * (Dd.burst[1] - Dd.burst[0])) { ai.burst = 0; ai.pause = .2 + rnd() * .35; } } }
    b.crouch = !fire && !W.melee && (b.rel > 0 || ai.cover > 0 || (ai.hurt > 0 && nearLow(b)) || (ai.pause > 0 && nearLow(b, .9)));
    trigger(b, fire, dt);
  }

  /* ---------- HUD ---------- */
  const css = `.ov-arena{position:absolute;inset:0;font-family:'Arial Black','Segoe UI',Arial,sans-serif;color:#fff;user-select:none;-webkit-user-select:none;pointer-events:none}
.ov-arena .ab{pointer-events:auto;cursor:pointer;border:0;border-radius:10px;font:900 15px 'Arial Black',Arial,sans-serif;padding:10px 16px;color:#fff;background:#2b6cff;box-shadow:0 4px 0 #1a3f99;text-shadow:0 2px 0 #0006}
.ov-arena .ab:active{transform:translateY(3px);box-shadow:0 1px 0 #1a3f99}.ov-arena .ab.g{background:#21b35b;box-shadow:0 4px 0 #137a3b}.ov-arena .ab.x{background:#3a3f4a;box-shadow:0 4px 0 #22252c}.ov-arena .ab.on{outline:3px solid #ffd23f}
.ov-arena .back{position:absolute;top:10px;left:10px}.ov-arena .mute{position:absolute;top:10px;left:128px}.ov-arena .hcb{position:absolute;top:10px;left:344px}.ov-arena > button.ab{z-index:25}
.ov-arena .score{position:absolute;top:10px;left:50%;transform:translateX(-50%);display:flex;gap:10px;align-items:center;background:#0d0f16cc;border-radius:12px;padding:6px 14px;font-size:22px;text-shadow:0 2px 0 #000}
.ov-arena .score .bl{color:#6bb8ff}.ov-arena .score .rd{color:#ff6b6b}.ov-arena .score small{font-size:11px;color:#cfd6e4;letter-spacing:1px}
.ov-arena .hp{position:absolute;left:12px;bottom:14px;width:min(260px,40%);}.ov-arena .hp i{display:block;height:18px;border-radius:9px;background:#0d0f16cc;overflow:hidden;border:2px solid #000}.ov-arena .hp em{display:block;height:100%;background:linear-gradient(#5dff9b,#21b35b);transition:width .12s}
.ov-arena .hp b{font-size:24px;text-shadow:0 2px 0 #000}.ov-arena .ammo{position:absolute;right:14px;bottom:14px;text-align:right;text-shadow:0 2px 0 #000}.ov-arena .ammo b{font-size:30px}.ov-arena .ammo small{display:block;font-size:12px;color:#cfd6e4}
.ov-arena .rel{height:6px;background:#0d0f16cc;border-radius:3px;margin-top:4px;overflow:hidden}.ov-arena .rel em{display:block;height:100%;background:#ffd23f}
.ov-arena .feed{position:absolute;top:58px;right:10px;display:flex;flex-direction:column;gap:4px;align-items:flex-end;font-size:13px}.ov-arena .feed div{background:#0d0f16cc;border-radius:6px;padding:4px 8px;animation:afade 4s forwards}.ov-arena .wpn{color:#ffd23f;font-size:11px}
@keyframes afade{0%,80%{opacity:1}100%{opacity:0}}
.ov-arena .ban{position:absolute;top:22%;left:0;right:0;text-align:center;font-size:34px;letter-spacing:2px;text-shadow:0 3px 0 #000,0 0 20px currentColor;opacity:0}.ov-arena .ban.go{animation:aban 1.2s}
@keyframes aban{0%{opacity:0;transform:scale(1.6)}15%{opacity:1;transform:scale(1)}75%{opacity:1}100%{opacity:0}}
.ov-arena .vig{position:absolute;inset:0;box-shadow:inset 0 0 120px 40px #ff000088;opacity:0;transition:opacity .25s}.ov-arena .vig.go{opacity:1;transition:none}
.ov-arena .xh{position:absolute;width:30px;height:30px;margin:-15px 0 0 -15px;display:none}.ov-arena .xh:before,.ov-arena .xh:after{content:"";position:absolute;background:#fff;box-shadow:0 0 0 1px #000}.ov-arena .xh:before{left:14px;top:0;width:2px;height:30px}.ov-arena .xh:after{top:14px;left:0;height:2px;width:30px}
.ov-arena .hitm{position:absolute;width:24px;height:24px;margin:-12px 0 0 -12px;opacity:0;background:linear-gradient(45deg,transparent 45%,#fff 45%,#fff 55%,transparent 55%),linear-gradient(-45deg,transparent 45%,#fff 45%,#fff 55%,transparent 55%)}.ov-arena .hitm.go{opacity:1}
.ov-arena .menu{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:radial-gradient(#0d0f1688,#0d0f16dd);pointer-events:auto}
.ov-arena .card{background:#171a24f2;border:3px solid #000;border-radius:16px;padding:18px;width:min(560px,92%);box-shadow:0 8px 0 #000a;max-height:92%;overflow:auto}
.ov-arena h2{margin:0 0 4px;font-size:30px;letter-spacing:1px;text-shadow:0 3px 0 #000}.ov-arena .sub{font:600 13px -apple-system,Arial;color:#b8c0d4;margin-bottom:12px}
.ov-arena .wps{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:8px 0 12px}.ov-arena .wp{pointer-events:auto;cursor:pointer;background:#232838;border:3px solid #000;border-radius:12px;padding:8px;text-align:left;color:#fff;font:900 14px 'Arial Black',Arial}
.ov-arena .wp.on{border-color:#ffd23f;background:#2d3550}.ov-arena .wp small{display:block;font:600 11px -apple-system,Arial;color:#b8c0d4;margin-top:4px}.ov-arena .st{display:grid;grid-template-columns:1fr auto;gap:2px 8px;font:600 12px -apple-system,Arial;color:#cfd6e4}
.ov-arena .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:6px 0}.ov-arena .note{font:600 12px -apple-system,Arial;color:#9aa3b8;margin-top:10px}
.ov-arena .joy{position:absolute;left:18px;bottom:60px;width:120px;height:120px;border-radius:50%;background:#ffffff1a;border:3px solid #ffffff55;display:none}.ov-arena .joy i{position:absolute;left:35px;top:35px;width:50px;height:50px;border-radius:50%;background:#ffffffaa}
.ov-arena .tfire{position:absolute;right:20px;bottom:74px;width:92px;height:92px;border-radius:50%;background:#e03c31dd;border:4px solid #000;font:900 16px 'Arial Black',Arial;color:#fff;display:none;pointer-events:auto;touch-action:none}
.ov-arena .trel{position:absolute;right:122px;bottom:84px;width:58px;height:58px;border-radius:50%;background:#3a3f4add;border:3px solid #000;font:900 12px Arial;color:#fff;display:none;pointer-events:auto;touch-action:none}
.ov-arena.touch .joy,.ov-arena.touch .tfire,.ov-arena.touch .trel{display:block}.ov-arena.touch .ammo{bottom:180px}.ov-arena .help{position:absolute;bottom:52px;left:50%;transform:translateX(-50%);font:600 12px -apple-system,Arial;color:#e6ebf5;background:#0d0f16aa;border-radius:8px;padding:4px 10px;white-space:nowrap}
.ov-arena.touch .help{display:none}@media(max-width:640px){.ov-arena .score{top:54px;font-size:18px}.ov-arena .help{display:none}.ov-arena .feed{top:100px}.ov-arena .ab{padding:8px 12px;font-size:13px}.ov-arena .wps{grid-template-columns:1fr}.ov-arena h2{font-size:24px}}.ov-arena .ar{display:block;height:9px;border-radius:5px;background:#0d0f16cc;overflow:hidden;border:2px solid #000;margin-bottom:3px}.ov-arena .ar em{display:block;height:100%;background:linear-gradient(#9fd6ff,#2f7dff);transition:width .12s}
.ov-arena .timers{position:absolute;bottom:78px;left:50%;transform:translateX(-50%);font:700 12px -apple-system,Arial;color:#e6ebf5;background:#0d0f16aa;border-radius:8px;padding:3px 10px;white-space:nowrap}
.ov-arena .mode{display:inline-block;font:900 12px 'Arial Black',Arial;letter-spacing:1px;padding:4px 9px;border-radius:7px;background:#ffd23f;color:#111;margin-left:8px;vertical-align:middle}.ov-arena .mode.bl{background:#ff4fa3;color:#fff}
.ov-arena .wps.g6{grid-template-columns:repeat(3,1fr)}.ov-arena .wps.g4{grid-template-columns:repeat(2,1fr)}.ov-arena .dfs .ab{padding:8px 11px;font-size:13px}.ov-arena .dfs .ab.nm{background:#6a1b9a;box-shadow:0 4px 0 #3e0f5a}
.ov-arena.fp .xh{left:50%!important;top:50%!important;display:block!important}.ov-arena.fp .hitm{left:50%!important;top:50%!important}.ov-arena .cam{position:absolute;top:10px;right:56px}
.ov-arena .slots{position:absolute;bottom:108px;left:50%;transform:translateX(-50%);display:flex;gap:6px;pointer-events:auto}.ov-arena .sl{position:relative;border:2px solid #000;border-radius:9px;background:#0d0f16cc;color:#cfd6e4;font:800 12px 'Arial Black',Arial;padding:6px 9px 6px 24px;cursor:pointer}
.ov-arena .sl b{position:absolute;left:7px;top:5px;color:#ffd23f}.ov-arena .sl i{font-style:normal;font-size:9px;color:#9aa3b8;margin-left:5px}.ov-arena .sl.on{background:#ffd23f;color:#111}.ov-arena .sl.on b{color:#111}
.ov-arena.touch .slots{bottom:auto;top:96px}
.ov-arena{font-family:"Helvetica Neue",Helvetica,Arial,sans-serif}.ov-arena .score{top:8px;background:none;font:600 15px "Helvetica Neue",Arial;letter-spacing:2px;text-shadow:0 1px 3px #000}.ov-arena .score small{font-size:10px;color:#e8dcc4;letter-spacing:3px}
.ov-arena .hp{left:18px;bottom:18px;width:min(230px,36%)}.ov-arena .hp b{font:300 28px "Helvetica Neue",Arial;text-shadow:0 1px 4px #000}.ov-arena .hp i{height:5px;border:0;border-radius:0;background:rgba(255,255,255,.18)}.ov-arena .hp em{background:#e8e2d0}.ov-arena .ar{height:4px!important;border:0!important}
.ov-arena .ammo{right:22px;bottom:18px}.ov-arena .ammo b{font:200 58px "Helvetica Neue",Arial;letter-spacing:-1px;text-shadow:0 1px 6px #000}.ov-arena .ammo small{font:600 11px "Helvetica Neue",Arial;letter-spacing:2px;color:#e8dcc4;text-transform:uppercase}
.ov-arena .rel{height:3px;background:rgba(255,255,255,.15)}.ov-arena .rel em{background:#e8e2d0}.ov-arena .help,.ov-arena .timers{background:rgba(0,0,0,.35);font:500 11px "Helvetica Neue",Arial;letter-spacing:.5px;color:#e8dcc4}
.ov-arena .sl{background:rgba(0,0,0,.4);border:1px solid rgba(255,255,255,.18);font:600 11px "Helvetica Neue",Arial;letter-spacing:1px;text-transform:uppercase;border-radius:3px}.ov-arena .sl.on{background:rgba(232,226,208,.9);color:#111}
.ov-arena .mm{position:absolute;left:14px;top:56px;width:150px;height:150px;opacity:.92}.ov-arena .feed{font:600 12px "Helvetica Neue",Arial}.ov-arena .feed div{background:rgba(0,0,0,.4);border-radius:2px}
.ov-arena .ban{font:700 26px "Helvetica Neue",Arial;letter-spacing:6px;text-shadow:0 2px 8px #000}.ov-arena .grain{position:absolute;inset:0;pointer-events:none;opacity:.06;background-image:repeating-radial-gradient(circle at 17% 32%,#fff 0 1px,transparent 1px 3px);mix-blend-mode:overlay}
.ov-arena.fp .xh{width:22px;height:22px;margin:-11px 0 0 -11px}.ov-arena.fp .xh:before{left:10px;width:2px;height:22px;background:transparent;box-shadow:none;border-top:7px solid #fff;border-bottom:7px solid #fff}.ov-arena.fp .xh:after{top:10px;height:2px;width:22px;background:transparent;box-shadow:none;border-left:7px solid #fff;border-right:7px solid #fff}
.ov-arena.ads .xh{display:none!important}.ov-arena.fp .xh i{position:absolute;left:9px;top:9px;width:4px;height:4px;border-radius:50%;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.7)}.ov-arena .kp{position:absolute;left:50%;bottom:24%;transform:translateX(-50%);text-align:center;opacity:0}.ov-arena .kp.go{animation:kp 1.8s}.ov-arena .kpn{display:inline-block;border:2px solid #ffd23f;color:#ffd23f;font:800 20px "Helvetica Neue",Arial;letter-spacing:2px;padding:4px 14px;background:rgba(0,0,0,.35)}
.ov-arena .kpx{margin-top:6px;font:700 13px "Helvetica Neue",Arial;letter-spacing:1px;color:#ffd23f;text-shadow:0 1px 3px #000}.ov-arena .kpx b{margin-left:8px;color:#fff}@keyframes kp{0%{opacity:0;transform:translateX(-50%) scale(1.3)}12%{opacity:1;transform:translateX(-50%) scale(1)}80%{opacity:1}100%{opacity:0}}
.ov-arena .intro{position:absolute;inset:0;background:#000;display:none;align-items:center;justify-content:center;pointer-events:auto;cursor:pointer;z-index:30}.ov-arena .intro.on{display:flex}.ov-arena .icv{position:absolute;inset:0;width:100%;height:100%}.ov-arena .intro .skip{z-index:2}
.ov-arena .np{position:absolute;left:50%;top:86px;transform:translateX(-50%);font:700 12px "Helvetica Neue",Arial;letter-spacing:3px;color:#ffd23f;text-shadow:0 0 12px rgba(255,174,0,.7),0 1px 3px #000;opacity:0;pointer-events:none;white-space:nowrap}.ov-arena .np.on{animation:np 5s forwards}@keyframes np{0%{opacity:0;transform:translate(-50%,-6px)}8%{opacity:1;transform:translate(-50%,0)}80%{opacity:1}100%{opacity:0}}.ov-arena .ic{position:absolute;text-align:center;opacity:0}
@keyframes ic1{0%{opacity:0;transform:scale(.96)}12%{opacity:1;transform:scale(1)}45%{opacity:1}55%{opacity:0}100%{opacity:0}}@keyframes ic2{0%,52%{opacity:0}62%{opacity:1}92%{opacity:1}100%{opacity:0}}
.ov-arena .st1{font:900 34px "Arial Black",Arial;letter-spacing:4px;margin-top:10px}.ov-arena .st2{font:600 13px "Helvetica Neue",Arial;color:#ffd23f;margin-top:6px;letter-spacing:6px}.ov-arena .st3{font:600 12px "Helvetica Neue",Arial;letter-spacing:6px;color:#bbb}.ov-arena .st4{font:300 44px "Helvetica Neue",Arial;margin:8px 0}.ov-arena .st5{font:600 11px "Helvetica Neue",Arial;letter-spacing:4px;color:#ffd23f}
.ov-arena .skip{position:absolute;bottom:18px;right:22px;font:500 11px "Helvetica Neue",Arial;color:#777;letter-spacing:1px}.ov-arena .mus{position:absolute;top:10px;left:236px}.ov-arena .thr{position:absolute;right:22px;bottom:132px;font:700 11px "Helvetica Neue",Arial;letter-spacing:2px;color:#e8dcc4;text-shadow:0 1px 3px #000}
.ov-arena .board{position:absolute;left:50%;top:70px;transform:translateX(-50%);background:rgba(10,10,12,.78);padding:10px 16px;display:none;font:600 13px "Helvetica Neue",Arial;letter-spacing:1px}.ov-arena .board td,.ov-arena .board th{padding:3px 12px;text-align:left}.ov-arena .board tr.me{color:#ffd23f}.ov-arena .board tr.al{color:#7fc0ff}.ov-arena .board tr.en{color:#ff8a8a}
.ov-arena .pay{margin:8px 0 4px;padding:8px 12px;border-radius:8px;background:rgba(255,210,63,.14);border:1px solid rgba(255,210,63,.5);color:#ffd23f;font:700 14px -apple-system,Arial}.ov-arena .pay.none,.ov-arena .pay.soft{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.15);color:#b8c0d4;font-weight:600;font-size:12px}
.ov-arena .ddi{position:absolute;left:50%;top:50%;width:0;height:0;pointer-events:none}.ov-arena .ddi i{position:absolute;left:-150px;top:-150px;width:300px;height:300px;border-radius:50%;border-top:9px solid rgba(255,35,35,.95);border-left:9px solid transparent;border-right:9px solid transparent;box-sizing:border-box;filter:drop-shadow(0 0 8px rgba(255,0,0,.9));}
.ov-arena .hitm.hs{filter:sepia(1) saturate(8) hue-rotate(-8deg) brightness(1.15)}
.ov-arena .bwc{position:absolute;top:58px;right:22px;display:none;text-align:right;font:500 17px "Courier New",ui-monospace,monospace;color:#f2f2f2;text-shadow:0 0 2px #000,0 1px 3px #000;letter-spacing:.5px;padding-right:46px}@media (max-width:1300px){.ov-arena .bwc{top:auto;bottom:150px;font-size:13px}}.ov-arena .bwc .blogo{position:absolute;right:0;top:2px}.ov-arena .bwc .rec{font-size:12px;margin-top:4px;color:#ff4d4d}.ov-arena .bwc .rec i{display:inline-block;width:8px;height:8px;border-radius:50%;background:#ff3030;margin-right:5px;animation:recb 1s steps(2) infinite}@keyframes recb{50%{opacity:0}}
.ov-arena.fp.bcam .bwc{display:block}.ov-arena .keys{position:absolute;left:14px;bottom:110px;display:none;background:rgba(10,12,14,.55);border-radius:6px;padding:8px 10px;font:500 12px "Helvetica Neue",Arial;letter-spacing:.5px;color:#d9dde3}.ov-arena.fp .keys.on{display:block}
.ov-arena .keys div{display:flex;align-items:center;gap:8px;margin:3px 0}.ov-arena .keys kbd{min-width:20px;padding:2px 5px;border:1px solid #8a9099;border-radius:4px;text-align:center;font:600 11px "Helvetica Neue",Arial;color:#fff;background:rgba(0,0,0,.35)}.ov-arena .keys .s{color:#ff9a3c;font-weight:600}.ov-arena .keys .s.g{color:#7dff9a}
.ov-arena.noxh .xh,.ov-arena.hc .ammo,.ov-arena.hc .mm,.ov-arena.hc .slots,.ov-arena.hc .help,.ov-arena.hc .thr,.ov-arena.hc .hitm,.ov-arena.hc .wn,.ov-arena.hc .stance{display:none!important}
.ov-arena .scopeov{position:absolute;inset:0;display:none;background:radial-gradient(circle at 50% 50%,transparent 0,transparent 31vmin,#000 31.4vmin);pointer-events:none}.ov-arena.scoped .scopeov{display:block}.ov-arena .scopeov i{position:absolute;left:50%;top:50%;width:62vmin;height:62vmin;margin:-31vmin 0 0 -31vmin;border-radius:50%;box-shadow:inset 0 0 40px 10px #000;background:linear-gradient(#000,#000) center/1.5px 100% no-repeat,linear-gradient(#000,#000) center/100% 1.5px no-repeat}.ov-arena.scoped .xh,.ov-arena.scoped .slots{display:none!important}
.ov-arena .score{display:none!important}.ov-arena .cmp{position:absolute;left:50%;top:4px;transform:translateX(-50%);width:560px;height:38px;pointer-events:none}
.ov-arena .sbar{position:absolute;left:50%;top:44px;transform:translateX(-50%);display:grid;grid-template-columns:auto 230px auto 230px auto;align-items:center;gap:10px;font:700 15px "Helvetica Neue",Arial;color:#fff;text-shadow:0 1px 3px #000;pointer-events:none}
.ov-arena .sbar .bb,.ov-arena .sbar .rb{height:6px;background:rgba(20,22,26,.55);border-radius:3px;overflow:hidden}.ov-arena .sbar .bb i,.ov-arena .sbar .rb i{display:block;height:100%;width:0;transition:width .3s}.ov-arena .sbar .bb i{background:#3d8bff;margin-left:auto}.ov-arena .sbar .rb i{background:#ff3b3b}
.ov-arena .sbar .clk{padding:2px 10px;border-radius:4px;background:rgba(20,22,26,.7);font:600 13px "Helvetica Neue",Arial}.ov-arena .sbar .sst{grid-column:1/-1;text-align:center;font:700 13px "Helvetica Neue",Arial;letter-spacing:.5px;margin-top:2px}.ov-arena .sbar .smd{grid-column:1/-1;text-align:center;font:600 10px "Helvetica Neue",Arial;letter-spacing:2px;color:#c9ced8;opacity:.8}
.ov-arena .tags i{position:absolute;transform:translate(-50%,-100%);font:600 13px "Helvetica Neue",Arial;color:#6aa8ff;text-shadow:0 1px 2px #000;white-space:nowrap;text-align:center;pointer-events:none}.ov-arena .tags i:after{content:"◆";display:block;font-size:11px;line-height:12px}
.ov-arena .kc{position:absolute;inset:0;display:none;pointer-events:none}.ov-arena.kcon .kc{display:block}.ov-arena .kct{position:absolute;top:96px;left:50%;transform:translateX(-50%);font:300 34px "Helvetica Neue",Arial;letter-spacing:4px;color:#eef;text-shadow:0 2px 8px #000}
.ov-arena .kcb{position:absolute;bottom:150px;left:50%;transform:translateX(-50%);font:500 17px "Helvetica Neue",Arial;text-shadow:0 1px 4px #000}.ov-arena .kcb b{color:#ff4b4b}.ov-arena .kcb small{color:#c9ced8;margin-left:6px}
.ov-arena .kck{position:absolute;bottom:80px;left:0;right:0;display:flex;justify-content:space-between;padding:0 12%;font:500 14px "Helvetica Neue",Arial;letter-spacing:1px;color:#dfe3ea;text-shadow:0 1px 3px #000}.ov-arena .kck kbd{display:inline-block;margin-right:8px;padding:6px 22px;border:1px solid rgba(255,255,255,.5);border-radius:20px;background:rgba(0,0,0,.35);font:600 13px "Helvetica Neue",Arial}
.ov-arena.kcon .xh,.ov-arena.kcon .keys,.ov-arena.kcon .ammo,.ov-arena.kcon .slots{display:none!important}
.ov-arena .ammo{background:rgba(14,16,19,.55);padding:8px 16px 10px;border-radius:4px;min-width:180px}.ov-arena .ammo b.am{font:300 40px "Helvetica Neue",Arial!important}.ov-arena .ammo small.wn{font:600 10px "Helvetica Neue",Arial;letter-spacing:2px;opacity:.85}
.ov-arena.hc .cmp,.ov-arena.hc .tags{display:none!important}
.ov-arena.inlobby .sbar,.ov-arena.inlobby .cmp,.ov-arena.inlobby .tags,.ov-arena.inlobby .keys,.ov-arena.inlobby .bwc,.ov-arena.inlobby .hcb,.ov-arena.inlobby .mus,.ov-arena.inlobby .mm,.ov-arena.inlobby .ammo,.ov-arena.inlobby .slots,.ov-arena.inlobby .help,.ov-arena.inlobby .thr,.ov-arena.inlobby .hp,.ov-arena.inlobby .timers{display:none!important}
.ov-arena .menu.lobby{display:block;background:linear-gradient(180deg,rgba(8,9,12,.75) 0,rgba(8,9,12,.15) 120px,rgba(8,9,12,0) 50%,rgba(8,9,12,.65) 100%)}
.ov-arena .lnav{position:absolute;top:0;left:50%;transform:translateX(-50%);display:flex;background:rgba(10,11,14,.82)}.ov-arena .lnav button{pointer-events:auto;cursor:pointer;width:118px;padding:10px 0 9px;border:0;background:none;color:#8d939e;font:600 11px "Helvetica Neue",Arial;letter-spacing:1.5px;border-bottom:2px solid transparent}.ov-arena .lnav button span{display:block;font-size:20px;margin-bottom:3px}.ov-arena .lnav button.on{color:#fff;border-bottom-color:#fff;background:rgba(255,255,255,.06)}
.ov-arena .lpanel{position:absolute;top:84px;left:24px;width:min(640px,calc(100% - 48px));max-height:calc(100% - 300px);overflow:auto;pointer-events:auto;background:rgba(14,16,20,.86);border-radius:6px;padding:14px 16px;color:#fff}.ov-arena .lpanel b{display:block;margin:6px 0 4px}
.ov-arena .lpay{position:absolute;top:70px;right:20px;max-width:340px}
.ov-arena .deploy{position:absolute;left:50%;bottom:118px;transform:translateX(-50%);width:400px;padding:12px 0;text-align:center;pointer-events:auto;cursor:pointer;background:linear-gradient(rgba(24,26,30,.85),rgba(14,15,18,.92));border:1px solid rgba(255,255,255,.12);border-radius:4px;color:#fff}.ov-arena .deploy small{display:block;font:600 11px "Helvetica Neue",Arial;letter-spacing:2px;color:#a9afba}.ov-arena .deploy b{display:block;font:800 28px "Helvetica Neue",Arial;letter-spacing:1px;margin:4px 0}.ov-arena .deploy:hover{border-color:#fff}
.ov-arena .reroll{position:absolute;left:50%;bottom:84px;transform:translateX(-50%);font-size:12px!important;padding:6px 12px!important}
.ov-arena .lslots{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);display:flex;gap:4px}.ov-arena .lslots div{width:150px;height:62px;padding:6px 10px;background:rgba(16,18,22,.82);color:#e6e9ee;font:600 12px "Helvetica Neue",Arial}.ov-arena .lslots div.pri{width:220px}.ov-arena .lslots small{display:block;font:600 9px "Helvetica Neue",Arial;letter-spacing:2px;color:#8d939e;margin-bottom:6px}
.ov-arena .stance{position:absolute;left:18px;bottom:66px;font:700 11px "Helvetica Neue",Arial;letter-spacing:3px;color:#e8dcc4;text-shadow:0 1px 3px #000;display:none}.ov-arena.crouched .stance{display:block}
.ov-arena .tduck{position:absolute;right:92px;bottom:180px;width:62px;height:62px;border-radius:50%;background:rgba(0,0,0,.45);border:2px solid #fff;color:#fff;font:800 11px Arial;display:none;pointer-events:auto;touch-action:none}.ov-arena.touch .tduck{display:block}
.ov-arena .tads{position:absolute;right:20px;bottom:180px;width:62px;height:62px;border-radius:50%;background:rgba(0,0,0,.45);border:2px solid #fff;color:#fff;font:800 12px Arial;display:none;pointer-events:auto;touch-action:none}.ov-arena.touch .tads{display:block}.ov-arena .ttl{cursor:default;pointer-events:auto}@media(max-width:640px){.ov-arena .wps.g6{grid-template-columns:repeat(2,1fr)}.ov-arena .timers{bottom:44px}.ov-arena .cam{top:52px;right:10px}}`;
  function attach(host) {
    if (!document.getElementById("arena-css")) { const st = document.createElement("style"); st.id = "arena-css"; document.head.appendChild(st); } document.getElementById("arena-css").textContent = css;
    overlay = document.createElement("div"); overlay.className = "ov-arena" + (input.touch ? " touch" : "") + (input.fp ? " fp" : ""); host.appendChild(overlay);
    overlay.innerHTML = `<div class="vig"></div><div class="grain"></div><canvas class="mm" width="170" height="170"></canvas><div class="kp"></div><div class="intro"></div><div class="np"></div><div class="bwc"><div class="bt"></div><div class="bi">HQ ARENA CAM · BWC-1 YA07</div><div class="blogo"><svg viewBox="0 0 100 100" width="34" height="34"><polygon points="50,6 90,28 90,72 50,94 10,72 10,28" fill="none" stroke="#ffd23f" stroke-width="9"/><circle cx="50" cy="50" r="13" fill="#ffd23f"/></svg></div><div class="rec"><i></i>REC</div></div><div class="keys"></div><canvas class="cmp" width="560" height="38"></canvas><div class="sbar"><b class="sL">0</b><div class="bb"><i></i></div><span class="clk">0:00</span><div class="rb"><i></i></div><b class="sR">0</b><div class="sst"></div><div class="smd"></div></div><div class="tags"></div>
      <div class="kc"><div class="kct">KILLCAM</div><div class="kcb"><span class="kcl">KILLED BY</span> <b class="kcn"></b> <small class="kcw"></small></div><div class="kck"><span><kbd>SPACE</kbd> SPAWN NOW</span><span><kbd>BACKSPACE</kbd> RETURN TO LOBBY</span></div></div><div class="scopeov"><i></i></div><div class="xh"><i></i></div><div class="hitm"></div><div class="ddi"></div><div class="ban"></div><div class="feed"></div>
      <div class="score"><span class="bl"><i class="l0">YOU</i> <b class="k0">0</b></span><small class="rnd">ROUND 1</small><span class="rd"><b class="k1">0</b> <i class="l1">BOT</i></span></div><div class="board"></div><div class="thr"></div>
      <div class="hp"><i class="ar"><em style="width:0"></em></i><b class="hpn">100</b><i class="hpi"><em style="width:100%"></em></i></div><div class="ammo"><small class="wn"></small><b class="am"></b><div class="rel"><em style="width:0"></em></div></div>
      <div class="timers"></div><div class="slots"></div><div class="help"></div>
      <div class="joy"><i></i></div><button class="tfire">FIRE</button><button class="trel">R</button><button class="tads">AIM</button><button class="tduck">DUCK</button><div class="stance">CROUCHED</div>
      <button class="ab x back" data-a="city" title="Leave (L)">← City (L)</button><button class="ab x mute" data-a="mute">${opts.mute ? "Sound off" : "Sound on"}</button><button class="ab x hcb" data-a="hardcore">${opts.hardcore ? "Hardcore ON" : "Hardcore off"}</button><button class="ab x mus" data-a="music">${opts.music === false ? "Music off" : "Music on"}</button><button class="ab x cam" data-a="cam" title="First person (V)">${input.fp ? "3rd person" : "1st person"}</button><div class="menuwrap"></div>`;
    overlay.addEventListener("click", onClick); bindTouchButtons(); renderMenu(); helpText();
  }
  function slotsHUD() { const el = overlay && overlay.querySelector(".slots"); if (!el) return; const me = ents[0], cur = me ? me.W.id : null, list = blades() ? BLADES : WEAPONS;
    el.innerHTML = slots().map((sl, i) => { const on = sl.includes(cur), id = on ? cur : sl[0]; return `<button class="sl ${on ? "on" : ""}" data-slot="${i + 1}"><b>${i + 1}</b>${list[id].name.split(" ").slice(-1)[0]}${sl.length > 1 ? `<i>${sl.indexOf(id) + 1}/${sl.length}</i>` : ""}</button>`; }).join(""); el.style.display = stage === "play" ? "" : "none"; }
  function helpText() { if (!overlay) return; overlay.querySelector(".help").textContent = (input.fp ? "WASD move · mouse / ← → turn" : "WASD move · mouse aim") + (input.fp && opts.keys !== false ? " · 1–5 / scroll weapons · G grenade · B mine · Tab scores · P pause · M next song · O music on/off" : " · C crouch · Q/E lean · 1–5 / scroll weapons · X fire mode · G grenade · B mine · H bodycam · Tab scores · P pause · M next song · O music on/off") + (blades() ? " · click slash · Space dash" : " · click fire · right-click aim · R reload") + " · Shift sprint · V first person · F full screen · Esc pause · L leave";
    overlay.querySelector(".tfire").textContent = blades() ? "SLASH" : "FIRE"; overlay.querySelector(".trel").textContent = blades() ? "DASH" : "R"; overlay.classList.toggle("fp", input.fp); const c = overlay.querySelector(".cam"); if (c) c.textContent = input.fp ? "3rd person" : "1st person"; }
  /* your own lobby track: picked from your computer, kept in this browser (IndexedDB), played instead of the built-in lobby music */
  let lobbyAudio = null, lobbyName = "";
  function idb(fn) { try { const rq = indexedDB.open("hq-arena", 1); rq.onupgradeneeded = () => rq.result.createObjectStore("m"); rq.onsuccess = () => { try { fn(rq.result.transaction("m", "readwrite").objectStore("m")); } catch (e) {} }; } catch (e) {} }
  function setLobbyBlob(blob, name, save) { if (lobbyAudio) { lobbyAudio.pause(); try { URL.revokeObjectURL(lobbyAudio.src); } catch (e) {} } lobbyAudio = null; lobbyName = "";
    if (blob) { lobbyAudio = new Audio(URL.createObjectURL(blob)); lobbyAudio.loop = true; lobbyAudio.volume = .55; lobbyName = name || "your track"; }
    if (save) idb(st => blob ? st.put({blob, name: lobbyName}, "lobby") : st.delete("lobby")); }
  function loadLobbyTrack() { if (lobbyAudio) return; idb(st => { const g = st.get("lobby"); g.onsuccess = () => { if (g.result && g.result.blob) { setLobbyBlob(g.result.blob, g.result.name, false); if (active && (stage === "menu" || stage === "over")) lobbyPlay(); } }; }); }
  function lobbyPlay() { if (opts.music === false || !active) return; if (lobbyAudio) { Music.stop(); lobbyAudio.play().catch(() => {}); } else Music.lobby(); }
  function lobbyStop() { if (lobbyAudio) lobbyAudio.pause(); }
  document.addEventListener("change", e => { const f = e.target && e.target.id === "lobbyfile" && e.target.files && e.target.files[0]; if (!f) return; setLobbyBlob(f, f.name.replace(/\.[^.]+$/, ""), true); lobbyPlay(); renderMenu(); });
  const ROLL_GM = ["tdm", "tdm", "ffa", "duel", "hp", "hp", "trench", "r1", "r2"], ROLL_MAP = ["canyon", "snow", "urban", "factory", "trenches"];
  function rollMatch() { opts.gm = pick(ROLL_GM); opts.map = pick(ROLL_MAP); saveOpts(); if (scene) { for (const e2 of ents) scene.remove(e2.g); ents = []; ensureMap(); } }
  const esc2 = v => String(v).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);
  function lobbyHTML(gmB, mpB, btB, wp, df, list) { const tab = opts.ltab || "deploy", M = MAPS[mapKey()] || MAPS.canyon, W0 = blades() ? BLADES[opts.blade] : WEAPONS[opts.weapon], tabs = [["deploy", "⬇", "DEPLOY"], ["loadout", "⚔", "LOADOUT"], ["modes", "◎", "MODES"], ["settings", "⚙", "SETTINGS"]];
    const nav = `<div class="lnav">${tabs.map(([k, ic, l]) => `<button class="${tab === k ? "on" : ""}" data-lt="${k}"><span>${ic}</span>${l}</button>`).join("")}<button data-a="store"><span>$</span>STORE</button></div>`;
    let body = "";
    if (tab === "loadout") body = `<div class="lpanel"><b>Start with</b><div class="wps ${list.length > 4 ? "g6" : "g4"}">${wp}</div></div>`;
    else if (tab === "modes") body = `<div class="lpanel"><b>Mode</b><div class="row dfs">${gmB}</div>${btB}<b>${gm() === "house" ? "Level (darker each level: T torch, N night vision)" : "Map"}</b><div class="row dfs">${mpB}</div><b>Difficulty</b><div class="row dfs">${df}</div><div class="note">Every time you come back to the lobby you get a random map and mode. Pick here to override it.</div></div>`;
    else if (tab === "settings") body = `<div class="lpanel"><b>Settings</b><div class="row dfs"><button class="ab ${opts.hardcore ? "on" : "x"}" data-a="hardcore">Hardcore ${opts.hardcore ? "ON" : "off"}</button><button class="ab ${opts.realGuns !== false ? "on" : "x"}" data-a="realguns">Gun sounds ${opts.realGuns !== false ? "REAL" : "SYNTH"}</button><button class="ab ${opts.xhair !== false ? "on" : "x"}" data-a="xhair">Crosshair ${opts.xhair !== false ? "ON" : "off"}</button><button class="ab ${opts.bodycam !== false ? "on" : "x"}" data-a="bodycamt">Bodycam ${opts.bodycam !== false ? "ON" : "off"}</button><button class="ab ${opts.music !== false ? "on" : "x"}" data-a="music">${opts.music === false ? "Music off" : "Music on"}</button></div>
      <b>Lobby music</b><div class="row dfs"><label class="ab x" style="cursor:pointer">🎵 Use my own lobby track<input type="file" id="lobbyfile" accept="audio/*" hidden></label>${lobbyAudio ? `<button class="ab x" data-a="lobbyclear">Back to built-in music</button>` : ""}</div><div class="note">${lobbyAudio ? `Playing in the lobby: ${esc2(lobbyName)}. Saved in this browser.` : "Pick an MP3 or other audio file from your computer. It plays in the lobby instead of the built-in war theme and is remembered in this browser."}</div><div class="note">Keys: Q/E lean · X fire mode · Z sight · T light · K laser · N night vision · H bodycam · G grenade · B mine · M next song · P pause.</div></div>`;
    const slotsS = blades() ? "" : `<div class="lslots">${[W0 ? W0.name : "Rifle", WEAPONS.pistol.name, "Grenade ×3", "Mine ×2"].map((n2, i) => `<div class="${i === 0 ? "pri" : ""}"><small>${["PRIMARY", "SECONDARY", "G", "B"][i]}</small>${n2}</div>`).join("")}</div>`;
    return `<div class="menu lobby">${nav}${payHTML().replace('class="pay', 'class="pay lpay')}${body}<div class="deploy" data-a="start"><small>${gm() === "house" ? "CLEAR HOUSE · LEVEL " + hLvl() : M.name.toUpperCase()}</small><b>▶ DEPLOY ◀</b><small>${MODES[gm()].toUpperCase()} · ${D().label.toUpperCase()}${blades() ? " · BLADES" : ""}</small></div><button class="ab x reroll" data-a="reroll">↻ New random match</button>${slotsS}</div>`; }
  function renderMenu() { if (!overlay) return; slotsHUD(); overlay.classList.toggle("inlobby", stage === "menu" || stage === "over"); if (stage === "menu" || stage === "over") overlay.classList.remove("kcon"); if (stage !== "play" && stage !== "end" && opts.music !== false && !Music.inLobby && !(lobbyAudio && !lobbyAudio.paused)) { clearTimeout(renderMenu._lt); renderMenu._lt = setTimeout(() => { if (active && stage !== "play" && stage !== "end" && opts.music !== false) lobbyPlay(); }, stage === "over" ? 3200 : 300); } const mw = overlay.querySelector(".menuwrap"); if (stage === "play") { mw.innerHTML = ""; return; }
    const list = blades() ? Object.values(BLADES) : GUN_SLOTS.flat().map(id => WEAPONS[id]).filter(Boolean), sel = blades() ? opts.blade : opts.weapon;
    const wp = list.map(W => `<button class="wp ${sel === W.id ? "on" : ""}" data-w="${W.id}">${W.name}<small><span class="st">${W.melee ? `<span>Damage</span><span>${W.dmg}</span><span>Swing</span><span>${W.swing}s</span><span>Reach</span><span>${W.range}</span><span>Speed</span><span>${W.speed}</span>` : `<span>Fire rate</span><span>${W.rate}/s</span><span>Damage</span><span>${W.dmg}${W.pellets ? "×" + W.pellets : ""}${W.splash ? " blast" : ""}</span><span>Mag</span><span>${W.heatPerShot ? "heat" : W.mag}</span><span>Speed</span><span>${W.speed}</span>`}</span></small></button>`).join("");
    const gmB = Object.entries(MODES).map(([k, v]) => `<button class="ab ${gm() === k ? "on" : "x"}" data-gm="${k}">${v}</button>`).join("");
    const mpB = gm() === "house" ? Array.from({length: 10}, (_, i) => i + 1).map(n => n <= (opts.houseBest || 0) + 1 ? `<button class="ab ${hLvl() === n ? "on" : "x"}" data-hl="${n}">L${n}</button>` : `<button class="ab x" disabled style="opacity:.35">L${n} 🔒</button>`).join("") : gm() === "trench" || gm() === "range" ? `<button class="ab on">${MAPS[mapKey()].name}</button>` : Object.entries(MAPS).filter(([k]) => k !== "house" && k !== "range").map(([k, v]) => `<button class="ab ${(opts.map || "canyon") === k ? "on" : "x"}" data-map="${k}">${v.name}</button>`).join("");
    const btB = gm() === "ffa" ? `<div class="row dfs"><span class="small" style="font:600 12px Arial;color:#b8c0d4">Bots</span>${[3, 5, 7, 9].map(n => `<button class="ab ${(opts.bots || 7) === n ? "on" : "x"}" data-bots="${n}">${n}</button>`).join("")}</div>` : "";
    const df = Object.entries(DIFF).map(([k, v]) => `<button class="ab ${opts.diff === k ? "on" : "x"} ${k === "nightmare" ? "nm" : ""}" data-d="${k}">${v.label}</button>`).join("");
    const modeTag = blades() ? `<span class="mode bl">BLADES</span>` : `<span class="mode">GUNS</span>`;
    let head = `<h2 class="ttl">${{duel: "1V1 ARENA", ffa: "FREE-FOR-ALL", tdm: "TEAM DEATHMATCH", house: "CLEAR HOUSE", hp: "HARDPOINT", trench: "TRENCHES 8V8", r1: "1V1 ROUNDS", r2: "2V2 ROUNDS", range: "FIRING RANGE"}[gm()]}${modeTag}</h2>${round > 1 ? `<div class="sub">Round ${round} · ${D().label}</div>` : ""}<div class="sub">${{duel: "You against one bot", ffa: `You against ${opts.bots || 7} bots, every fighter for themselves`, tdm: "You and 3 allies (blue) against 4 bots (red)", hp: "You and 4 allies (blue) against 5 bots (red). Stand in the glowing zone to score 1 point a second. It moves every 60 s, and a contested zone scores nothing", trench: "8 against 8 across two lines of trenches. Crouch behind the sandbags and cross no-man's land through the gaps in the wire", r1: "You against one bot. One life each round, first to win 6 rounds", r2: "You and one ally against two bots. One life each round, first to win 6 rounds", range: "No enemies fire back. Targets stand from 10 to 88 m and two of them move. Test your aim, sights and recoil, then press P to leave", house: `You and 2 squadmates clear a house room by room: ${Math.min(14, 3 + hLvl())} hostiles hold positions and wait for you. No respawns. Level ${hLvl()} of 10, darker each level`}[gm()]}${gm() === "house" || gm() === "range" ? "" : ` on ${MAPS[mapKey()].name}, first to ${GOAL()}${ROUNDS() ? " round wins" : gm() === "hp" ? " points" : ""}`}. Medkits every 30 s, super armour drops from the sky every 40 s. Record: ${opts.w} won · ${opts.l} lost.${blades() ? " Blades: click to slash, Space to dash. Triple-tap S for guns." : ""}</div>`;
    if (stage === "over") { const me = ents[0], won = playerWon(), acc = me.shots ? Math.round(me.hits / me.shots * 100) : 0, rank = ents.slice().sort((a, b) => b.kills - a.kills).indexOf(me) + 1, bt = {kills: gm() === "tdm" ? teamScore[1] : (winner && winner !== me ? winner.kills : Math.max(...ents.slice(1).map(x => x.kills)))}; me.kills = gm() === "tdm" ? me.kills : me.kills;
      head = `<h2 class="ttl" style="color:${won ? "#ffd23f" : "#ff6b6b"}">${won ? "VICTORY" : "DEFEAT"}${modeTag}</h2><div class="sub">${gm() === "house" ? `Clear House level ${hLvl()}: ${won ? "every room cleared" : "you went down with " + ents.filter(o => o.team === 1 && o.alive).length + " hostiles left"}, ${me.kills} kills` : `${MODES[gm()]} on ${MAPS[curMap].name} · round ${round}: `}${gm() === "house" ? "" : ROUNDS() ? `rounds ${teamScore[0]} – ${teamScore[1]} · you got ${me.kills} kills` : TEAMS() ? `Blue ${teamScore[0]} – ${teamScore[1]} Red · you got ${me.kills}` : gm() === "ffa" ? `you placed ${ord(rank)} of ${ents.length} with ${me.kills} kills` : `${me.kills} – ${bt.kills} against ${ents[1].name}`} · ${me.W.melee ? "" : "accuracy " + acc + "% · "}damage ${me.dmg} · ${Math.round(time)}s. Record: ${opts.w} won · ${opts.l} lost.</div>`; }
    if (stage === "pause") head = `<h2 class="ttl">PAUSED${modeTag}</h2><div class="sub">${MODES[gm()]} · you have ${ents[0].kills} kills · press P to resume</div>`;
    if (stage === "menu") { mw.innerHTML = lobbyHTML(gmB, mpB, btB, wp, df, list); return; }
    mw.innerHTML = `<div class="menu"><div class="card">${head}${payHTML()}<b>Mode</b><div class="row dfs">${gmB}</div>${btB}<b>${gm() === "house" ? "Level (darker each level: T torch, N night vision)" : "Map"}</b><div class="row dfs">${mpB}</div><b>Start with</b> <span class="small" style="font:600 12px -apple-system,Arial;color:#b8c0d4">· in the match 1–5 or Q switch weapons, G grenade, B mine, P pause</span><div class="wps ${list.length > 4 ? "g6" : "g4"}">${wp}</div><b>Bots</b><div class="row dfs">${df}</div>
      <div class="row" style="margin-top:12px">${btns()}<button class="ab x" data-a="city">← Back to city</button></div>
      <div class="note">The Arena pays a little, capped daily. Revision is still the main earner.</div></div></div>`; }
  function btns() { const won = stage === "over" && ents[0] && playerWon(), nd = nextDiffLabel();
    if (stage === "pause") return `<button class="ab g" data-a="resume">Resume</button><button class="ab x" data-a="restart">Restart round</button>`;
    if (stage === "over" && won) return `<button class="ab g" data-a="next">Next round ▶ <small>(${nd})</small></button><button class="ab" data-a="lobby">Lobby (new random match)</button>`;
    if (stage === "over") return `<button class="ab g" data-a="restart">Rematch</button><button class="ab" data-a="next">Next round ▶ <small>(${nd})</small></button><button class="ab" data-a="lobby">Lobby (new random match)</button>`;
    return `<button class="ab g" data-a="start">Start match</button>`; }
  function nextDiffLabel() { const ks = Object.keys(DIFF), i = ks.indexOf(opts.diff); return i < ks.length - 1 ? DIFF[ks[i + 1]].label : "Nightmare +" + (plus + 1); }
  let lastPay = null;
  function payHTML() { let h = ""; if (stage === "over" && lastPay) h += lastPay.note ? `<div class="pay none">${lastPay.note}</div>` : `<div class="pay">+${lastPay.coins} coins · +${lastPay.xp} XP${lastPay.capped ? " · daily Arena cap reached" : ` · ${lastPay.leftC} coins left today`}</div>`;
    else if (typeof arenaToday === "function") { try { const t = arenaToday(); h += `<div class="pay soft">Arena today: ${t.c}/${t.capC} coins · ${t.x}/${t.capX} XP · ${t.w} won of ${t.m}</div>`; } catch (er) {} } return h; }
  function nextRound() { if (gm() === "house") { if (playerWon()) opts.houseLvl = Math.min(10, hLvl() + 1); saveOpts(); round++; startMatch(); return; } const ks = Object.keys(DIFF), i = ks.indexOf(opts.diff); if (i < ks.length - 1) opts.diff = ks[i + 1]; else plus++; round++; saveOpts(); startMatch(); }
  function toggleMode() { opts.mode = blades() ? "guns" : "blades"; for (const e of ents) scene.remove(e.g); ents = []; stage = "menu"; renderMenu(); helpText(); drawBoard(); banner(blades() ? "BLADES MODE" : "GUNS MODE", blades() ? "#ff4fa3" : "#ffd23f"); sfx("kill"); }
  function onClick(e) { const bt0 = e.target.closest && e.target.closest("button"); if (bt0 && !bt0.disabled) uiBeep(); if (introT > 0 && e.target.closest(".intro")) { endIntro(); return; } const sb = e.target.closest("[data-slot]"); if (sb) { e.stopPropagation(); pickSlot(+sb.dataset.slot); return; } const t = e.target.closest("[data-a],[data-w],[data-d],[data-gm],[data-map],[data-bots],[data-hl],[data-lt],.ttl"); if (!t) return; e.stopPropagation(); audio();
    if (t.dataset.lt) { opts.ltab = t.dataset.lt; renderMenu(); return; }
    if (t.dataset.a === "lobbyclear") { setLobbyBlob(null, "", true); Music.lobby(); renderMenu(); return; }
    if (t.dataset.a === "reroll") { rollMatch(); cam.userData.init = false; renderMenu(); return; } if (t.dataset.a === "lobby") { stage = "menu"; rollMatch(); opts.ltab = "deploy"; renderMenu(); return; }
    if (t.dataset.a === "realguns") { opts.realGuns = opts.realGuns === false; saveOpts(); renderMenu(); if (opts.realGuns !== false) { const a = audio(); if (a) { gunInit(a); gunSamplesLoad(a); setTimeout(() => gunShot(a, WEAPONS.ar), 250); } } return; }
    if (t.dataset.a === "xhair") { opts.xhair = opts.xhair === false; saveOpts(); keysHUD(); renderMenu(); return; }
    if (t.dataset.a === "bodycamt") { opts.bodycam = opts.bodycam === false; saveOpts(); keysHUD(); renderMenu(); return; } if (t.dataset.a === "store") { if (ctx && ctx.exit) ctx.exit(); setTimeout(() => { location.hash = "shop"; }, 50); return; }
    if (t.dataset.gm) { opts.gm = t.dataset.gm; saveOpts(); if (opts.gm !== "house") ensureMap(); renderMenu(); return; } if (t.dataset.hl) { opts.houseLvl = +t.dataset.hl; saveOpts(); renderMenu(); return; } if (t.dataset.bots) { opts.bots = +t.dataset.bots; saveOpts(); renderMenu(); return; }
    if (t.dataset.map) { opts.map = t.dataset.map; saveOpts(); for (const e2 of ents) scene.remove(e2.g); ents = []; stage = "menu"; ensureMap(); cam.userData.init = false; renderMenu(); return; }
    if (t.dataset.a === "hardcore") { opts.hardcore = !opts.hardcore; saveOpts(); t.textContent = opts.hardcore ? "Hardcore ON" : "Hardcore off"; keysHUD(); if (stage === "menu") renderMenu(); return; }
    if (t.dataset.a === "music") { opts.music = opts.music === false; saveOpts(); t.textContent = opts.music === false ? "Music off" : "Music on"; if (opts.music === false) { Music.stop(); lobbyStop(); } else if (stage === "play") showNP(Music.start()); else lobbyPlay(); if (stage === "menu") renderMenu(); return; }
    if (t.classList.contains("ttl")) { const now = performance.now(); titleTaps = titleTaps.filter(x => now - x < 800); titleTaps.push(now); if (titleTaps.length >= 3) { titleTaps = []; toggleMode(); } return; }
    if (t.dataset.w) { if (blades()) opts.blade = t.dataset.w; else opts.weapon = t.dataset.w; saveOpts(); renderMenu(); return; } if (t.dataset.d) { opts.diff = t.dataset.d; plus = 0; saveOpts(); drawBoard(); renderMenu(); return; }
    const a = t.dataset.a; if (a === "city") { ctx.exit(); return; } if (a === "mute") { opts.mute = !opts.mute; saveOpts(); t.textContent = opts.mute ? "Sound off" : "Sound on"; return; } if (a === "cam") { setFP(!input.fp); return; }
    if (a === "start") { round = 1; plus = 0; startMatch(); } if (a === "restart") startMatch(); if (a === "next") nextRound(); if (a === "resume") { stage = "play"; renderMenu(); } }
  function startMatch() { try { const a0 = audio(); if (a0) { gunInit(a0); gunSamplesLoad(a0); } } catch (e) {} for (const e of ents) scene.remove(e.g); ensureMap(); teamScore = [0, 0]; winner = null;
    for (const n of nades) scene.remove(n.m); for (const mn of mines) scene.remove(mn.g); nades = []; mines = [];
    const shuffled = NAMES.slice().sort(() => rnd() - .5); ents = [fighter(false, 0, "You", true)];
    const NB = i => shuffled[i % shuffled.length]; rDelay = 0; rNum = 1; ents[0].hIdx = 0;
    if (gm() === "duel" || gm() === "r1") ents.push(fighter(true, 1, shuffled[0], false));
    else if (gm() === "r2") { const a = fighter(true, 0, NB(0), true); a.hIdx = 1; ents.push(a); for (let i = 0; i < 2; i++) { const en = fighter(true, 1, NB(1 + i), false); en.hIdx = i; ents.push(en); } }
    else if (gm() === "range") RPOSTS.forEach((q, i) => { const d = fighter(true, 1, "Target " + q.d + " m", false); d.post = [q.x, q.z]; d.ai.dummy = {sway: q.sway, z0: q.z, ph: i * 1.7}; ents.push(d); });
    else if (gm() === "trench") { for (let i = 0; i < 7; i++) ents.push(fighter(true, 0, NB(i), true)); for (let i = 0; i < 8; i++) ents.push(fighter(true, 1, NB(7 + i), false)); }
    else if (gm() === "hp") { for (let i = 0; i < 4; i++) ents.push(fighter(true, 0, NB(i), true)); for (let i = 0; i < 5; i++) ents.push(fighter(true, 1, NB(4 + i), false)); }
    else if (gm() === "ffa") for (let i = 0; i < (opts.bots || 7); i++) ents.push(fighter(true, i + 1, shuffled[i % shuffled.length], false));
    else if (gm() === "house") { ents[0].hIdx = 0; for (let i = 0; i < 2; i++) { const a = fighter(true, 0, shuffled[i], true); a.hIdx = i + 1; ents.push(a); } for (let i = 0; i < ESP.length; i++) { const en = fighter(true, 1, shuffled[(2 + i) % shuffled.length], false); en.hIdx = i; en.ai.guard = true; ents.push(en); } }
    else { for (let i = 0; i < 3; i++) ents.push(fighter(true, 0, shuffled[i], true)); for (let i = 0; i < 4; i++) ents.push(fighter(true, 1, shuffled[3 + i], false)); }
    for (const e of ents) spawn(e); if (gm() === "house") for (const e of ents) if (e.team === 1) { e.ai.guard = true; e.yaw = rnd() * 6.283; } time = 0; clearDrop(); medT = 10; dropT = gm() === "house" || ROUNDS() || gm() === "range" ? 1e9 : 20; meds.forEach(m => m.visible = false); hpSetup();
    for (const r of rockets) scene.remove(r.g); rockets = []; buildVM(); stage = "play"; drawBoard(); renderMenu(); slotsHUD(); keysHUD(); intro(); }
  function rangeSigns() { for (const q of RPOSTS) { const c = document.createElement("canvas"); c.width = 256; c.height = 128; const x = c.getContext("2d"); x.fillStyle = "rgba(20,20,20,.85)"; x.fillRect(0, 0, 256, 128); x.strokeStyle = "#ffd23f"; x.lineWidth = 8; x.strokeRect(4, 4, 248, 120); x.fillStyle = "#ffd23f"; x.font = "bold 72px Arial"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(q.d + " m", 128, 68);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: new THREE.CanvasTexture(c), fog: false, depthTest: true})); sp.scale.set(1.6 + q.d * .03, (1.6 + q.d * .03) / 2, 1); sp.position.set(q.x, 3.1 + q.d * .012, q.z); scene.add(sp);
      const pole = new THREE.Mesh(new THREE.BoxGeometry(.08, 2.9, .08), new THREE.MeshStandardMaterial({color: 0x333333})); pole.position.set(q.x, 1.45, q.z + 1.3); scene.add(pole); } }
  function ensureMap() { if (scene && builtMap === mapKey()) return; if (scene) { for (const e of ents) scene.remove(e.g); ents = []; if (vm) { cam.remove(vm); vm = null; } }
    genLayout(mapKey()); smokers = []; flags = []; buildScene(); builtMap = mapKey(); if (curMap === "range") rangeSigns(); scene.add(cam); meds = MED.map(() => { const m = medkit.clone(); m.visible = false; scene.add(m); return m; }); flames = []; scene.traverse(o => { if (o.name === "flame" || o.name === "fireLight") flames.push(o); }); puffs = []; rockets = []; booms = []; scorch = []; trail = null; drop = null; }
  function feed(html) { const f = overlay && overlay.querySelector(".feed"); if (!f) return; const d = document.createElement("div"); d.innerHTML = html; f.prepend(d); while (f.children.length > 5) f.lastChild.remove(); }
  function banner(txt, col) { const b = overlay && overlay.querySelector(".ban"); if (!b) return; b.textContent = txt; b.style.color = col; b.classList.remove("go"); void b.offsetWidth; b.classList.add("go"); }
  function keysHUD() { if (!overlay) return; overlay.classList.toggle("bcam", opts.bodycam !== false); overlay.classList.toggle("hc", !!opts.hardcore); overlay.classList.toggle("noxh", opts.xhair === false); const k = overlay.querySelector(".keys"); if (!k) return; k.classList.toggle("on", opts.keys !== false && !opts.hardcore);
    const G = typeof gunsmith === "function" ? gunsmith() : {}, row = (key, lab, st, ok) => `<div><kbd>${key}</kbd>${lab}${st ? ` <span class="s ${ok ? "g" : ""}">${st}</span>` : ""}</div>`;
    k.innerHTML = row("H", "BODYCAM", opts.bodycam !== false ? "ON" : "OFF", opts.bodycam !== false) + row("N", "NIGHT VISION", G.nv ? (input.nv ? "ON" : "OFF") : "NO GOGGLES", G.nv && input.nv) + row("T", G.light ? "LIGHT" : gm() === "house" ? "HELMET TORCH" : "LIGHT", G.light || gm() === "house" ? (input.light ? "ON" : "OFF") : "NOT FITTED", (G.light || gm() === "house") && input.light)
      + row("K", "LASER", G.laser ? (input.laser ? "ON" : "OFF") : "NOT FITTED", G.laser && input.laser) + row("X", "FIRE MODE", (opts.fire || "auto").toUpperCase(), true) + row("Z", "CHANGE SIGHT", G.sights && G.sights.length ? (G.sight || "IRON").toUpperCase() : "IRON ONLY")
      + row("Q", "", "") .replace("<kbd>Q</kbd>", "<kbd>Q</kbd><kbd>E</kbd>LEAN") + row("C", "CROUCH") + row("R", "RELOAD") + row("I", "HIDE THIS PANEL"); }
  function uiBeep(soft) { const a = audio(); if (!a) return; const t = a.currentTime, g = a.createGain(), f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 2000; f.Q.value = 1.4; g.connect(a.destination); f.connect(g);
    const tones = soft ? [[2400, 0, .018]] : [[1250, 0, .045], [1880, .055, .05]]; for (const [hz2, at, d] of tones) { const o = a.createOscillator(); o.type = "square"; o.frequency.value = hz2; o.connect(f); o.start(t + at); o.stop(t + at + d); }
    g.gain.setValueAtTime(soft ? .02 : .055, t); g.gain.setValueAtTime(soft ? .02 : .055, t + (soft ? .015 : .1)); g.gain.exponentialRampToValueAtTime(.0001, t + (soft ? .03 : .12)); }
  function headSfx() { const a = audio(); if (!a) return; const t = a.currentTime; for (const [f, v] of [[2200, .07], [3300, .045], [1100, .05]]) { const o = a.createOscillator(), g = a.createGain(); o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + .32); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + .34); } }
  function dmgDir(att) { const box = overlay && overlay.querySelector(".ddi"); if (!box || !cam) return; cam.updateMatrixWorld(); const v = new THREE.Vector3(att.x, 1.2, att.z).project(cam); let x = v.x, y = v.y; if (v.z > 1) { x = -x; y = -y; } if (Math.abs(x) < .02 && Math.abs(y) < .02) y = 1;
    const d = document.createElement("i"); d.style.transform = `rotate(${Math.atan2(x, y) * 180 / Math.PI}deg)`; box.appendChild(d); ddis.push({d, t0: performance.now()}); while (ddis.length > 6) ddis.shift().d.remove(); }
  let ddis = []; function ddiTick() { const now = performance.now(); ddis = ddis.filter(o => { const a = (now - o.t0) / 1000; if (a > 1.3) { o.d.remove(); return false; } o.d.style.opacity = a < .55 ? 1 : 1 - (a - .55) / .75; return true; }); }
  function footstep(e, d) { const a = audio(); if (!a || !cam) return; const t = a.currentTime, v = new THREE.Vector3(e.x, .2, e.z).project(cam), px = Math.max(-1, Math.min(1, v.z > 1 ? -v.x : v.x)), n = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    n.buffer = noiseBuf; f.type = "lowpass"; f.frequency.value = (TH_STEP[curMap] || 700) * (.85 + rnd() * .3); g.gain.setValueAtTime(.075 * (1 - d / 16) * (e.crouch ? .4 : 1), t); g.gain.exponentialRampToValueAtTime(.0001, t + .09); n.connect(f); f.connect(g);
    if (a.createStereoPanner) { const pn = a.createStereoPanner(); pn.pan.value = px * .85; g.connect(pn); pn.connect(a.destination); } else g.connect(a.destination); n.start(t); n.stop(t + .1); }
  const TH_STEP = {canyon: 650, snow: 420, urban: 1100, trenches: 480, range: 650};
  function flash(sel) { const el = overlay && overlay.querySelector(sel); if (!el) return; el.classList.add("go"); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("go"), sel === ".vig" ? 90 : 70); }
  let rLast = null; const rangeLine = me => { const acc = me.shots ? Math.round((me.hits || 0) / me.shots * 100) : 0; return `ACCURACY ${acc}%${rLast ? ` · LAST HIT ${rLast.head ? "HEAD" : "BODY"} AT ${Math.round(rLast.d)} M` : " · SHOOT A TARGET"}`; };
  const hpLine = me => { if (!hpPts.length) return ""; const [x, z] = hpPts[hpIdx], d = Math.round(Math.hypot(x - me.x, z - me.z)), mv = Math.ceil(hpT); return `${{neutral: "ZONE EMPTY, GET IN", ours: "WE HOLD THE ZONE", theirs: "ENEMY HOLDS THE ZONE", contested: "ZONE CONTESTED"}[hpState]} · ${d < HPR ? "YOU'RE IN IT" : d + " M"} · MOVES IN ${mv / 60 | 0}:${String(mv % 60).padStart(2, "0")}`; };
  function hudTick() { if (!overlay || !ents.length) return; const me = ents[0], q = s => overlay.querySelector(s);
    if (stage === "play" && introT <= 0 && time >= LIMIT()) timeUp();
    { let L0, R0; if (TEAMS()) { L0 = teamScore[0]; R0 = teamScore[1]; } else if (gm() === "range") { L0 = me.hits || 0; R0 = me.shots || 0; } else if (gm() === "house") { L0 = ents.filter(o => o.team === 0 && o.alive).length; R0 = ents.filter(o => o.team === 1 && o.alive).length; } else { L0 = me.kills; R0 = ents.slice(1).reduce((a, b) => Math.max(a, b.kills), 0); }
      const G0 = gm() === "house" ? Math.max(1, ESP.length) : gm() === "range" ? Math.max(1, me.shots || 0) : GOAL(), left = gm() === "range" ? time : Math.max(0, LIMIT() - time); q(".sL").textContent = L0; q(".sR").textContent = R0; q(".bb i").style.width = Math.min(100, (gm() === "house" ? L0 / 3 : L0 / G0) * 100) + "%"; q(".rb i").style.width = Math.min(100, R0 / G0 * 100) + "%";
      q(".clk").textContent = `${left / 60 | 0}:${String(left % 60 | 0).padStart(2, "0")}`; q(".sst").textContent = gm() === "house" ? (R0 ? `${R0} HOSTILE${R0 > 1 ? "S" : ""} LEFT, CLEAR EVERY ROOM` : "HOUSE CLEAR") : gm() === "range" ? rangeLine(me) : gm() === "hp" ? hpLine(me) : ROUNDS() ? `ROUND ${rNum} · ${ents.filter(o => o.team === 0 && o.alive).length} V ${ents.filter(o => o.team === 1 && o.alive).length} ALIVE${rDelay > 0 ? " · NEXT ROUND IN " + Math.ceil(rDelay) : ""}` : STATUS(L0 - R0);
      q(".smd").textContent = gm() === "house" ? `CLEAR HOUSE · LEVEL ${hLvl()} OF 10` : gm() === "range" ? "FIRING RANGE · HITS / SHOTS · P TO LEAVE" : ROUNDS() ? `${MODES[gm()].toUpperCase()} · FIRST TO ${GOAL()} ROUNDS` : gm() === "hp" ? `HARDPOINT · ${(MAPS[curMap] || {}).name ? MAPS[curMap].name.toUpperCase() : ""} · FIRST TO ${GOAL()}` : `${MODES[gm()].toUpperCase()} · ${(MAPS[curMap] || {}).name ? MAPS[curMap].name.toUpperCase() : ""} · FIRST TO ${GOAL()}`; }
    { const c = q(".cmp"); if (c) { const g = c.getContext("2d"), W2 = c.width, Hc = c.height, hd = ((Math.atan2(Math.sin(me.yaw), -Math.cos(me.yaw)) * 180 / Math.PI) + 360) % 360, NM = {0: "N", 45: "NE", 90: "E", 135: "SE", 180: "S", 225: "SW", 270: "W", 315: "NW"};
      g.clearRect(0, 0, W2, Hc); g.textAlign = "center"; for (let dd = -80; dd <= 80; dd += 5) { const deg = ((Math.round((hd + dd) / 5) * 5) % 360 + 360) % 360, x = W2 / 2 + (deg - hd + (deg - hd > 180 ? -360 : deg - hd < -180 ? 360 : 0)) * (W2 / 160), a = Math.max(0, 1 - Math.abs(x - W2 / 2) / (W2 / 2)); g.globalAlpha = a;
        g.fillStyle = "#fff"; if (NM[deg] != null) { g.font = "600 13px Helvetica Neue,Arial"; g.fillText(NM[deg], x, 30); g.fillRect(x - 1, 2, 2, 9); } else if (deg % 15 === 0) { g.font = "500 9px Helvetica Neue,Arial"; g.globalAlpha = a * .6; g.fillText(String(deg), x, 30); g.fillRect(x - .5, 4, 1, 6); } else { g.fillRect(x - 1.5, 6, 3, 3); } }
      g.globalAlpha = 1; g.fillStyle = "#ffd23f"; g.beginPath(); g.moveTo(W2 / 2 - 5, 0); g.lineTo(W2 / 2 + 5, 0); g.lineTo(W2 / 2, 6); g.fill(); } }
    { const box2 = q(".tags"), allies = cam ? ents.filter(o => o !== me && o.alive && !enemy(me, o)) : []; while (tagPool.length < allies.length) { const el = document.createElement("i"); box2.appendChild(el); tagPool.push(el); }
      const r2 = overlay.getBoundingClientRect(); tagPool.forEach((el, i) => { const o = allies[i]; if (!o) { el.style.display = "none"; return; } const v = new THREE.Vector3(o.x, 2.25, o.z).project(cam); if (v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05) { el.style.display = "none"; return; }
        el.style.display = "block"; el.textContent = o.name; el.style.left = ((v.x + 1) / 2 * r2.width) + "px"; el.style.top = ((1 - v.y) / 2 * r2.height) + "px"; }); }
    overlay.classList.toggle("kcon", !me.alive && stage === "play" && gm() !== "house" && !!me.killer); if (!me.alive && me.killer) { q(".kcn").textContent = me.killer.name.toUpperCase(); q(".kcw").textContent = me.killer.W ? me.killer.W.name : ""; }
    const bt = q(".bwc .bt"); if (bt && opts.bodycam !== false) { const d = new Date(), z = n => String(n).padStart(2, "0"), off = -d.getTimezoneOffset(); bt.textContent = `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())} ${off >= 0 ? "+" : "-"}${z(Math.abs(off) / 60 | 0)}${z(Math.abs(off) % 60)}`; }
    q(".rnd").textContent = `${MODES[gm()].toUpperCase()} · FIRST TO ${GOAL()} · ROUND ${round} · ${D().label.toUpperCase()}`;
    if (gm() === "house") { q(".rnd").textContent = `CLEAR HOUSE · LEVEL ${hLvl()}/10 · ${D().label.toUpperCase()}`; q(".l0").textContent = "SQUAD"; q(".l1").textContent = "HOSTILES"; q(".k0").textContent = ents.filter(o => o.team === 0 && o.alive).length; q(".k1").textContent = ents.filter(o => o.team === 1 && o.alive).length; }
    else if (gm() === "range") { q(".rnd").textContent = "FIRING RANGE · NO ENEMIES FIRE BACK"; q(".l0").textContent = "HITS"; q(".l1").textContent = "SHOTS"; q(".k0").textContent = me.hits || 0; q(".k1").textContent = me.shots || 0; }
    else if (TEAMS()) { q(".l0").textContent = "BLUE"; q(".l1").textContent = "RED"; q(".k0").textContent = teamScore[0]; q(".k1").textContent = teamScore[1]; }
    else { const lead = ents.slice(1).reduce((a, b) => b.kills > a.kills ? b : a, ents[1]); q(".l0").textContent = "YOU"; q(".l1").textContent = gm() === "duel" ? lead.name.toUpperCase() : "LEAD " + lead.name.toUpperCase(); q(".k0").textContent = me.kills; q(".k1").textContent = lead.kills; }
    q(".thr").textContent = blades() ? "" : `G GRENADE ×${me.nades}   B MINE ×${me.mines}`;
    const bd = q(".board"); if (input.tab) { const rows = ents.slice().sort((a, b) => b.kills - a.kills || a.deaths - b.deaths); bd.style.display = "block"; bd.innerHTML = `<table><tr><th></th><th>K</th><th>D</th></tr>${rows.map(e => `<tr class="${e === me ? "me" : !enemy(me, e) ? "al" : "en"}"><td>${e === me ? "YOU" : e.name.toUpperCase()}</td><td>${e.kills}</td><td>${e.deaths}</td></tr>`).join("")}</table>`; } else bd.style.display = "none"; q(".hpn").textContent = Math.max(0, Math.ceil(me.hp)) + (me.armor > 0 ? "  +" + Math.ceil(me.armor) : ""); const em = q(".hpi em"); em.style.width = Math.max(0, me.hp) + "%"; em.style.background = me.hp > 50 ? "" : me.hp > 25 ? "linear-gradient(#ffe066,#f5a623)" : "linear-gradient(#ff8a8a,#e03c31)";
    q(".ar em").style.width = me.armor + "%"; q(".wn").textContent = me.W.name;
    if (me.W.melee) { q(".am").textContent = me.dashCd > 0 ? "DASH " + me.dashCd.toFixed(1) + "s" : "DASH READY"; q(".rel em").style.width = Math.round((1 - me.dashCd / 1.6) * 100) + "%"; }
    else if (me.W.heatPerShot) { q(".am").textContent = me.over > 0 ? `COOLING ${me.over.toFixed(1)}s` : `HEAT ${Math.round((me.heat || 0) * 100)}%`; q(".rel em").style.width = Math.round((me.heat || 0) * 100) + "%"; q(".rel em").style.background = me.heat > .75 || me.over > 0 ? "#ff6a2a" : ""; }
    else { q(".am").textContent = me.rel > 0 ? "RELOADING" : me.W.spin && me.spin < 1 && (input.fire || input.tfire) ? "SPINNING UP" : `${me.mag} / 60`; q(".rel em").style.width = me.rel > 0 ? Math.round((1 - me.rel / me.W.reload) * 100) + "%" : "0"; }
    const any = meds.some(m => m.visible); q(".timers").textContent = !MED.length ? "" : (any ? "Medkits on the field" : `Medkits in ${Math.ceil(medT)}s`) + (gm() === "house" || dropT > 1e6 ? "" : " · " + (drop ? (drop.landed ? "Armour on the field" : "Armour dropping") : `Armour drop in ${Math.ceil(dropT)}s`));
    if (input.mouse && !input.touch && !input.fp) { const xh = q(".xh"), hm = q(".hitm"); xh.style.display = stage === "play" ? "block" : "none"; xh.style.left = hm.style.left = input.mouse.px + "px"; xh.style.top = hm.style.top = input.mouse.py + "px"; } }

  function heatFx(e, dt) { const m = (!e.isBot && input.fp && vm ? vm.userData.model : e.gun).userData.barrel; if (m) m.traverse(o => { if (o.isMesh && o.material && o.material.emissive) { if (!o.material._hot) { o.material = o.material.clone(); o.material._hot = true; } o.material.emissive.setRGB(e.heat * 1.4, e.heat * .35, 0); } });
    if (rnd() < dt * 10) { const p = muzzleOf(e); puff(p.add(new THREE.Vector3(0, .05, 0))); } }
  /* ---------- blood, kill popups, minimap, studio intro ---------- */
  function blood(v) { sparks(new THREE.Vector3(v.x, 1.1, v.z), 14, 0x8a0f0f); const m = new THREE.Mesh(new THREE.CircleGeometry(.55 + rnd() * .3, 18), new THREE.MeshBasicMaterial({color: 0x4a0606, transparent: true, opacity: .7, depthWrite: false}));
    m.rotation.x = -Math.PI / 2; m.position.set(v.x - Math.sin(v.yaw) * .9, .013, v.z - Math.cos(v.yaw) * .9); scene.add(m); scorch.push({m, life: 8}); }
  const ord = n => n + (["th", "st", "nd", "rd"][(n % 100 - 20) % 10] || ["th", "st", "nd", "rd"][n % 100] || "th");
  function killPopup(n, hs) { const el = overlay && overlay.querySelector(".kp"); if (!el) return; el.innerHTML = `<div class="kpn">${ord(n).toUpperCase()} KILL</div><div class="kpx">ENEMY KILLED <b>100</b>${hs ? ` · HEADSHOT <b>+50</b>` : ""}</div>`; el.classList.remove("go"); void el.offsetWidth; el.classList.add("go"); }
  let mmT = 0; function minimap() { const c = overlay && overlay.querySelector(".mm"); if (!c || !ents.length) return; const g = c.getContext("2d"), W2 = c.width, me = ents[0], sc = 3.4;
    g.clearRect(0, 0, W2, W2); g.save(); g.beginPath(); g.arc(W2 / 2, W2 / 2, W2 / 2 - 2, 0, 7); g.clip(); g.fillStyle = "rgba(20,18,14,.55)"; g.fillRect(0, 0, W2, W2);
    g.translate(W2 / 2, W2 / 2); g.rotate(me.yaw + Math.PI); g.scale(-1, 1);
    g.fillStyle = "rgba(230,210,170,.55)"; for (const q of shotRects) g.fillRect((q[0] - me.x) * sc, (q[1] - me.z) * sc, (q[2] - q[0]) * sc, (q[3] - q[1]) * sc);
    g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 2; g.strokeRect((-HX - me.x) * sc, (-HZ - me.z) * sc, AW * sc, AD * sc);
    for (const m of meds) if (m.visible) { g.fillStyle = "#5dff9b"; g.fillRect((m.position.x - me.x) * sc - 3, (m.position.z - me.z) * sc - 3, 6, 6); }
    if (drop) { g.fillStyle = "#7fc4ff"; g.beginPath(); g.arc((drop.x - me.x) * sc, (drop.z - me.z) * sc, 4, 0, 7); g.fill(); }
    for (const o of ents) { if (o === me || !o.alive) continue; const foe = enemy(me, o); if (foe && !(los(me, o) || performance.now() - (o.lastShot || 0) < 1500)) continue; g.fillStyle = foe ? "#ff3b30" : "#4fa8ff"; g.beginPath(); g.arc((o.x - me.x) * sc, (o.z - me.z) * sc, foe ? 5 : 4, 0, 7); g.fill(); }
    for (const mn of mines) if (mn.owner === me || !enemy(me, mn.owner)) { g.fillStyle = "#ffd23f"; g.fillRect((mn.x - me.x) * sc - 2, (mn.z - me.z) * sc - 2, 4, 4); }
    g.restore(); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(W2 / 2, W2 / 2 - 8); g.lineTo(W2 / 2 - 6, W2 / 2 + 6); g.lineTo(W2 / 2 + 6, W2 / 2 + 6); g.fill();
    g.strokeStyle = "rgba(255,255,255,.18)"; g.beginPath(); g.moveTo(W2 / 2, W2 / 2); g.lineTo(W2 / 2 - W2 * .35, W2 * .08); g.moveTo(W2 / 2, W2 / 2); g.lineTo(W2 / 2 + W2 * .35, W2 * .08); g.stroke(); }
  const INTRO = 4.2; let introHold = false, introT = 0, introAt = 0, icv = null, isparks = [];
  const introCard = () => gm() === "house" ? `CLEAR HOUSE  ·  LEVEL ${hLvl()} OF 10  ·  ${hLvl() >= 7 ? "LIGHTS OUT" : hLvl() >= 4 ? "LOW LIGHT" : "LIGHTS ON"}  ·  ${D().label.toUpperCase()}` : `${MODES[gm()].toUpperCase()}  ·  ${MAPS[curMap || opts.map || "canyon"].name.toUpperCase()}  ·  ROUND ${round}  ·  ${D().label.toUpperCase()}${blades() ? "  ·  BLADES" : ""}`;
  function intro() { const el = overlay && overlay.querySelector(".intro"); if (!el) return; introT = INTRO; introAt = performance.now(); el.className = "intro on";
    el.innerHTML = `<canvas class="icv"></canvas><div class="skip">click to skip</div>`; icv = el.querySelector(".icv"); const r = el.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    icv.width = Math.max(480, (r.width || 1280) * dpr) | 0; icv.height = Math.max(300, (r.height || 800) * dpr) | 0;
    isparks = []; for (const at of [.6, 2.0, 3.95]) for (let i = 0; i < 80; i++) { const a = Math.random() * 6.283, v = 160 + Math.random() * 900; isparks.push({at, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, life: .3 + Math.random() * .6}); }
    lobbyStop(); Music.stop(); Music.sting(introCard().length); }
  function boltPts(x1, y1, x2, y2, d, seg) { let pts = [[x1, y1], [x2, y2]]; for (let k = 0; k < seg; k++) { const np = [pts[0]]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; np.push([(a[0] + b[0]) / 2 + (Math.random() - .5) * d, (a[1] + b[1]) / 2 + (Math.random() - .5) * d], b); } pts = np; d *= .55; } return pts; }
  function elec(g, x1, y1, x2, y2, d, w) { const p = boltPts(x1, y1, x2, y2, d, 6); g.save(); g.globalCompositeOperation = "lighter"; g.lineJoin = "round"; const line = () => { g.beginPath(); g.moveTo(p[0][0], p[0][1]); for (const q of p) g.lineTo(q[0], q[1]); g.stroke(); };
    g.strokeStyle = "rgba(70,180,255,.75)"; g.shadowColor = "#2fb4ff"; g.shadowBlur = 26; g.lineWidth = w * 3; line(); g.strokeStyle = "#fff"; g.shadowBlur = 8; g.lineWidth = w; line();
    if (Math.random() < .7) { const m = p[(p.length * (.3 + Math.random() * .4)) | 0]; const b = boltPts(m[0], m[1], m[0] + (Math.random() - .5) * d * 1.6, m[1] + (Math.random() - .3) * d * 1.2, d * .4, 4); g.lineWidth = w * .7; g.beginPath(); g.moveTo(b[0][0], b[0][1]); for (const q of b) g.lineTo(q[0], q[1]); g.stroke(); } g.restore(); }
  function hexPath(g, x, y, R) { g.beginPath(); for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i * Math.PI / 3; g[i ? "lineTo" : "moveTo"](x + Math.cos(a) * R, y + Math.sin(a) * R); } g.closePath(); }
  function rgbText(g, s, x, y, off, col) { if (off > .4) { g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = "rgba(255,30,80,.9)"; g.fillText(s, x - off, y); g.fillStyle = "rgba(30,220,255,.9)"; g.fillText(s, x + off, y + off * .25); g.restore(); } g.fillStyle = col; g.fillText(s, x, y); }
  function spacedW(g, s, ls) { return [...s].reduce((a, c) => a + g.measureText(c).width, 0) + ls * (s.length - 1); }
  function drawIntro(t) { if (!icv) return; const g = icv.getContext("2d"), W = icv.width, H = icv.height, u = Math.min(W / 1280, H / 800) * 1.15, cx = W / 2, cy = H * .43;
    const cl = x => Math.min(1, Math.max(0, x)), ease = x => 1 - Math.pow(1 - cl(x), 3), hit = (h, d = .25) => t >= h && t < h + d ? 1 - (t - h) / d : 0;
    const sh = (hit(0) * 6 + hit(.6) * 16 + hit(2, .35) * 22 + hit(3.95) * 14) * u;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.shadowBlur = 0; g.fillStyle = "#03040a"; g.fillRect(0, 0, W, H);
    g.translate((Math.random() - .5) * sh, (Math.random() - .5) * sh);
    const hz = H * .68, pulse = .5 + .5 * Math.sin(t * 9); g.lineWidth = 1.3 * u; g.strokeStyle = `rgba(40,170,255,${.16 + .1 * pulse + .4 * hit(2, .5)})`;
    for (let i = -16; i <= 16; i++) { g.beginPath(); g.moveTo(cx + i * 46 * u, hz); g.lineTo(cx + i * 300 * u, H); g.stroke(); }
    for (let i = 0; i < 14; i++) { const z = ((i + t * 2.6) % 14) / 14, y = hz + (H - hz) * z * z; g.globalAlpha = z; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } g.globalAlpha = 1;
    const hg = g.createLinearGradient(0, hz - 160 * u, 0, hz + 4 * u); hg.addColorStop(0, "rgba(255,190,40,0)"); hg.addColorStop(1, `rgba(255,170,40,${.16 + .3 * hit(2, .7) + .2 * hit(.6, .5)})`); g.fillStyle = hg; g.fillRect(0, hz - 160 * u, W, 164 * u);
    if (t < 2.05) { const fade = t < 1.85 ? 1 : cl(1 - (t - 1.85) / .2), z = 1 + ease((t - 1.85) / .2) * .22; g.save(); g.translate(cx, cy); g.scale(z, z); g.translate(-cx, -cy); g.globalAlpha = fade;
      const R = 74 * u, pr = ease(t / .55); g.save(); g.lineJoin = "miter"; g.strokeStyle = "#ffd23f"; g.shadowColor = "#ffae00"; g.shadowBlur = (26 + 30 * hit(.6, .5)) * u; g.lineWidth = 8 * u; g.setLineDash([6 * R * pr, 6 * R]); hexPath(g, cx, cy, R); g.stroke();
      g.setLineDash([]); g.lineWidth = 2 * u; g.globalAlpha = fade * .55; hexPath(g, cx, cy, R * (1.18 + .04 * Math.sin(t * 7))); g.stroke(); g.restore();
      if (t > .6) { const f = hit(.6, .45); if (f) { g.fillStyle = `rgba(255,255,255,${f * .85})`; hexPath(g, cx, cy, R); g.fill(); }
        g.font = `900 ${64 * u}px "Arial Black",Arial`; g.textAlign = "center"; g.textBaseline = "middle"; g.save(); g.shadowColor = "#ffd23f"; g.shadowBlur = 18 * u;
        rgbText(g, "YA", cx, cy + 3 * u, t < 1 ? (1 - (t - .6) / .4) * 16 * u : (t > 1.36 && t < 1.46 ? 10 * u : 0), "#fff"); g.restore(); }
      const name = "YAHYE ABDIWELI", ny = cy + R + 62 * u; g.font = `900 ${54 * u}px "Arial Black",Arial`; g.textAlign = "left"; g.textBaseline = "middle"; const ls = 7 * u, tw = spacedW(g, name, ls); let px = cx - tw / 2;
      [...name].forEach((c, i) => { const e = ease((t - .75 - i * .035) / .2), w = g.measureText(c).width; if (e > 0) { g.save(); g.globalAlpha = fade * e; const gl = t > 1.36 && t < 1.46 && i % 3 === 1 ? (Math.random() - .5) * 30 * u : 0; g.shadowColor = "#38bdf8"; g.shadowBlur = 14 * u; rgbText(g, c, px + gl, ny - (1 - e) * 46 * u, (1 - e) * 10 * u, "#fff"); g.restore(); } px += w + ls; });
      const up = ease((t - 1.05) / .4), ux0 = cx - tw / 2, uy = ny + 38 * u; if (up > 0) { g.save(); g.strokeStyle = "#ffd23f"; g.shadowColor = "#ffae00"; g.shadowBlur = 16 * u; g.lineWidth = 4 * u; g.beginPath(); g.moveTo(ux0, uy); g.lineTo(ux0 + tw * up, uy); g.stroke(); g.restore(); if (up < 1) elec(g, ux0 + tw * up, uy, ux0 + tw * up + 40 * u, uy - 26 * u, 22 * u, 1.3 * u); }
      if (t > 1.2) { const e = ease((t - 1.2) / .55); g.font = `700 ${19 * u}px "Helvetica Neue",Arial`; const l2 = (3 + 18 * e) * u, s2 = "STUDIOS", w2 = spacedW(g, s2, l2); let qx = cx - w2 / 2; g.fillStyle = "#ffd23f"; g.globalAlpha = fade * e; for (const c of s2) { g.fillText(c, qx, uy + 32 * u); qx += g.measureText(c).width + l2; } g.globalAlpha = fade; }
      if (t > .55 && t < 1.85) for (let k = 0; k < 2; k++) if (Math.random() < .6) { const a = Math.random() * 6.283, a2 = a + (Math.random() - .5) * 1.3, r2 = R * (1.7 + Math.random() * 1.1); elec(g, cx + Math.cos(a) * R * 1.08, cy + Math.sin(a) * R * 1.08, cx + Math.cos(a2) * r2, cy + Math.sin(a2) * r2, 44 * u, 1.4 * u); }
      g.restore(); }
    for (const h of [0, .6, 2.0, 3.95]) if (t >= h && t < h + .17) { elec(g, cx + (Math.random() - .5) * W * .7, -10, cx + (Math.random() - .5) * 160 * u, cy, 190 * u, 2.4 * u); elec(g, Math.random() < .5 ? -10 : W + 10, cy + (Math.random() - .5) * H * .5, cx, cy, 150 * u, 1.8 * u); }
    if (t >= 2.0) { const tt = t - 2.0, out = t > 3.95 ? ease((t - 3.95) / .25) : 0; g.save(); g.globalAlpha = 1 - out; g.translate(cx, cy); g.scale(1 + out * .3, 1 + out * .3); g.translate(-cx, -cy);
      const e0 = ease(tt / .3); g.font = `700 ${17 * u}px "Helvetica Neue",Arial`; g.textAlign = "left"; g.textBaseline = "middle"; const l0 = (6 + 6 * e0) * u, s0 = "A  GAME  BY", w0 = spacedW(g, s0, l0); let qx = cx - w0 / 2; g.fillStyle = `rgba(190,205,230,${e0 * (1 - out)})`; for (const c of s0) { g.fillText(c, qx, cy - 78 * u); qx += g.measureText(c).width + l0; }
      const e1 = ease((tt - .05) / .38), x = cx + (1 - e1) * W * .7, nm = "Yahye Abdiweli"; g.font = `italic 900 ${92 * u}px "Arial Black",Arial`; g.textAlign = "center";
      if (e1 < .98) for (let k = 4; k >= 1; k--) { g.globalAlpha = (1 - out) * .12 * (5 - k) / 4; g.fillStyle = "#ffd23f"; g.fillText(nm, x + k * (1 - e1) * 90 * u, cy); }
      g.globalAlpha = 1 - out; const gr = g.createLinearGradient(0, cy - 50 * u, 0, cy + 50 * u); gr.addColorStop(0, "#ffffff"); gr.addColorStop(.55, "#fff3c4"); gr.addColorStop(1, "#ffb800"); g.save(); g.shadowColor = "#ffae00"; g.shadowBlur = (20 + 40 * hit(2, .6)) * u; g.fillStyle = gr;
      const gOff = (tt < .55 ? (1 - tt / .55) * 14 : 0) + (tt > .95 && tt < 1.03 ? 12 : 0) + (tt > 1.6 && tt < 1.64 ? 8 : 0); if (gOff > .5) { g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = "rgba(255,30,80,.8)"; g.fillText(nm, x - gOff * u, cy); g.fillStyle = "rgba(30,220,255,.8)"; g.fillText(nm, x + gOff * u, cy + 2 * u); g.restore(); }
      g.fillText(nm, x, cy); g.restore();
      const sw = ((tt * .8) % 1.4) - .2, mw = g.measureText(nm).width; if (sw > 0 && sw < 1) { g.save(); g.globalCompositeOperation = "lighter"; const sg = g.createLinearGradient(x - mw / 2, 0, x + mw / 2, 0); sg.addColorStop(Math.max(0, sw - .07), "rgba(255,255,255,0)"); sg.addColorStop(sw, "rgba(255,255,255,.75)"); sg.addColorStop(Math.min(1, sw + .07), "rgba(255,255,255,0)"); g.fillStyle = sg; g.fillText(nm, x, cy); g.restore(); }
      if (tt > .7) { const e2 = ease((tt - .7) / .25), card = introCard(), n = Math.min(card.length, Math.floor((tt - .7) / .028)); g.font = `800 ${16 * u}px "Helvetica Neue",Arial`; const cw = g.measureText(card).width + 70 * u, bw = cw * e2, by = cy + 92 * u, bh = 38 * u, sk = 14 * u;
        g.save(); g.fillStyle = "#ffd23f"; g.shadowColor = "#ffae00"; g.shadowBlur = 20 * u; g.beginPath(); g.moveTo(cx - bw / 2 + sk, by - bh / 2); g.lineTo(cx + bw / 2 + sk, by - bh / 2); g.lineTo(cx + bw / 2 - sk, by + bh / 2); g.lineTo(cx - bw / 2 - sk, by + bh / 2); g.closePath(); g.fill(); g.restore();
        g.fillStyle = "#0a0a0a"; g.textAlign = "left"; const shown = card.slice(0, n) + (n < card.length || Math.sin(t * 18) > 0 ? "▌" : ""); g.fillText(shown, cx - (cw - 70 * u) / 2, by + 1 * u);
        g.strokeStyle = "rgba(255,210,63,.7)"; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(cx - bw / 2 - 40 * u, by + bh / 2 + 10 * u); g.lineTo(cx + bw / 2 + 40 * u, by + bh / 2 + 10 * u); g.stroke(); }
      g.restore(); }
    g.globalCompositeOperation = "lighter"; for (const s of isparks) { const a = t - s.at; if (a < 0 || a > s.life) continue; const k = 1 - a / s.life, x = cx + s.vx * a * u, y = cy + (s.vy * a + 420 * a * a) * u; g.strokeStyle = `rgba(255,${(190 + 65 * k) | 0},${(90 + 120 * k) | 0},${k})`; g.lineWidth = 2.2 * u; g.beginPath(); g.moveTo(x, y); g.lineTo(x - s.vx * .035 * u, y - s.vy * .035 * u); g.stroke(); }
    g.globalCompositeOperation = "source-over"; g.setTransform(1, 0, 0, 1, 0, 0);
    const fl = Math.max(hit(0, .16), hit(.6, .2) * .75, hit(2.0, .32), hit(3.95, .25)); if (fl > 0) { g.fillStyle = `rgba(255,255,255,${fl})`; g.fillRect(0, 0, W, H); }
    g.fillStyle = "rgba(0,0,0,.2)"; const step3 = Math.max(2, 3 * u | 0); for (let y = 0; y < H; y += step3) g.fillRect(0, y, W, 1);
    const vg = g.createRadialGradient(cx, H / 2, Math.min(W, H) * .3, cx, H / 2, Math.max(W, H) * .75); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.75)"); g.fillStyle = vg; g.fillRect(0, 0, W, H); }
  function showNP(nm) { const np = overlay && overlay.querySelector(".np"); if (!np || !nm) return; np.textContent = `♪  NOW PLAYING  ·  ${nm.toUpperCase()}  ·  N = next`; np.className = "np"; void np.offsetWidth; np.className = "np on"; }
  function endIntro() { introT = 0; icv = null; const el = overlay && overlay.querySelector(".intro"); if (el) { el.className = "intro"; el.innerHTML = ""; } banner("FIGHT!", "#ffd23f"); showNP(Music.start()); Music.duck(false); }
  /* ---------- first person ---------- */
  function buildVM() { if (vm) { cam.remove(vm); vm = null; } const me = ents[0]; if (!me) return; vm = new THREE.Group(); const W = me.W, model = W.melee ? bladeModel(W) : gunModel(W, ctx && ctx.camo, attFor(W));
    const camo = typeof Avatar !== "undefined" && Avatar && Avatar.camoTex ? new THREE.MeshStandardMaterial({map: Avatar.camoTex("#8f7b58", ["#6b5a3c", "#4d462e", "#b09a72"]), roughness: .95}) : S(0x6b6548), glove = S(0x2a2620, {roughness: .8}), RB = (w, h, d, r) => typeof Avatar !== "undefined" && Avatar ? Avatar.rbox(w, h, d, r) : new THREE.BoxGeometry(w, h, d);
    const hand = (p, fore) => { const h = new THREE.Group(); h.add(new THREE.Mesh(RB(.07, .075, .1, .03), glove)); for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(RB(.017, .022, .05, .008), glove); f.position.set(-.026 + i * .017, -.035, .045); h.add(f); } const th = new THREE.Mesh(RB(.022, .024, .055, .01), glove); th.position.set(fore ? -.04 : .04, .005, .02); h.add(th);
      h.position.copy(p); model.add(h); const arm = new THREE.Mesh(RB(.085, .085, .55, .035), camo); arm.position.set(p.x + (fore ? -.12 : .08), p.y - .14, p.z - .27); arm.rotation.set(.5, fore ? .42 : -.22, 0); model.add(arm); };
    if (!W.melee) { if (model.userData.grip) hand(model.userData.grip, false); if (model.userData.fore) hand(model.userData.fore, true); else if (W.small) hand(model.userData.grip.clone().add(new THREE.Vector3(-.035, -.01, .03)), true); model.rotation.y = Math.PI; }
    else { hand(new THREE.Vector3(0, -.02, 0), false); model.rotation.set(-.6, 0, -.25); }
    vm.add(model); const sc = W.id === "rpg" || W.id === "mini" ? .6 : .78; vm.scale.setScalar(sc);
    vm.userData = {model, kick: 0, adsK: 0, sx: 0, sy: 0, base: W.melee ? new THREE.Vector3(.22, -.2, -.48) : new THREE.Vector3(.15, -.125, -.4), ads: new THREE.Vector3(0, -(model.userData.sightY || .09) * sc, -.34)};
    vm.position.copy(vm.userData.base); vm.traverse(o => { o.castShadow = false; o.renderOrder = 5; }); cam.add(vm); vm.visible = input.fp; }
  let flashL = null, laserL = null, laserDot = null;
  function attTick(me, u) { const A3 = attFor(me.W), torch = gm() === "house" && !(A3 && A3.light), lightOn = !!(((A3 && A3.light) || torch) && input.light && me.alive), laserOn = !!(A3 && A3.laser && input.laser && me.alive);
    if (!flashL && cam) { flashL = new THREE.SpotLight(0xfff2dc, 0, 30, .4, .6, 1.6); flashL.position.set(.06, -.08, -1.05); cam.add(flashL); flashL.target.position.set(.03, -.1, -6); cam.add(flashL.target); }
    if (flashL) flashL.intensity = lightOn ? (torch ? .9 : 1.4) : 0;
    if (!laserL && scene) { const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(6), 3)); laserL = new THREE.Line(lg, new THREE.LineBasicMaterial({color: 0xff2020, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false})); laserL.frustumCulled = false; scene.add(laserL);
      laserDot = new THREE.Mesh(new THREE.SphereGeometry(.03, 8, 6), glow(0xff2020, 4)); scene.add(laserDot); }
    if (!laserL) return; laserL.visible = laserDot.visible = laserOn; if (!laserOn || !u.model.userData.laserAt) return;
    u.model.updateMatrixWorld(true); const o = u.model.localToWorld(u.model.userData.laserAt.clone()), d = new THREE.Vector3(); cam.getWorldDirection(d);
    const h = Math.hypot(d.x, d.z) || 1, [tw] = rayWall(me.x, me.z, d.x / h, d.z / h, me.crouch); let L = Math.min(40, tw / h); if (d.y < -.01) L = Math.min(L, o.y / -d.y);
    for (const f of ents) { if (!f.alive || f === me) continue; const fx2 = f.x - o.x, fz2 = f.z - o.z, b = fx2 * d.x + fz2 * d.z; if (b > 0 && b < L && Math.abs(fx2 * d.z - fz2 * d.x) < .4) L = b; }
    const end = o.clone().addScaledVector(d, L), pa = laserL.geometry.attributes.position; pa.setXYZ(0, o.x, o.y, o.z); pa.setXYZ(1, end.x, end.y, end.z); pa.needsUpdate = true; laserDot.position.copy(end); }
  function setFP(on) { input.fp = on; if (vm) vm.visible = on; const me = ents[0]; if (me) me.g.visible = me.alive && !on; cam.userData.init = false; helpText();
    if (!on && document.pointerLockElement) try { document.exitPointerLock(); } catch (e) {} }

  /* ---------- input ---------- */
  const KM = {KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right", ShiftLeft: "sprint", ShiftRight: "sprint", Space: "fire"};
  const onKey = down => e => { if (!active) return; if (/INPUT|SELECT|TEXTAREA/.test((document.activeElement || {}).tagName)) return;
    if (down && e.code === "Escape") { if (document.pointerLockElement) try { document.exitPointerLock(); } catch (er) {} if (stage === "play") { stage = "pause"; Music.duck(true); renderMenu(); } else if (stage === "pause") { stage = "play"; Music.duck(false); renderMenu(); } e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (down && e.code === "KeyP" && !e.repeat) { if (stage === "play") { stage = "pause"; Music.duck(true); if (document.pointerLockElement) try { document.exitPointerLock(); } catch (er) {} renderMenu(); } else if (stage === "pause") { stage = "play"; Music.duck(false); renderMenu(); } e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (e.code === "Tab") { input.tab = down; e.preventDefault(); return; }
    if (down && ents[0] && !ents[0].alive && stage === "play" && gm() !== "house" && (e.code === "Space" || e.code === "Backspace")) { e.preventDefault(); if (e.code === "Space") { if (!ROUNDS()) ents[0].resp = Math.min(ents[0].resp, .05); } else { stage = "menu"; Music.stop(); overlay.classList.remove("kcon"); rollMatch(); renderMenu(); } return; }
    if (down && e.code === "KeyO" && !e.repeat) { opts.music = opts.music === false; saveOpts(); if (opts.music === false) { Music.stop(); lobbyStop(); banner("MUSIC OFF", "#ffd23f"); } else { if (stage === "play") showNP(Music.start()); else lobbyPlay(); banner("MUSIC ON", "#7dff9a"); } if (stage === "menu") renderMenu(); return; }
    if (down && e.code === "KeyM" && !e.repeat && stage === "play" && introT <= 0) { showNP(Music.next()); return; }
    if (down && e.code === "KeyH" && !e.repeat) { opts.bodycam = opts.bodycam === false; saveOpts(); banner(opts.bodycam ? "BODYCAM ON" : "BODYCAM OFF", "#ffd23f"); keysHUD(); return; }
    if (down && !e.repeat && ["KeyZ", "KeyT", "KeyK", "KeyN"].includes(e.code)) { const G = gunsmith(), me = ents[0];
      if (e.code === "KeyZ") { const list = [null].concat(G.sights); if (list.length < 2) { banner("BUY SIGHTS IN THE GUNSMITH", "#ff9a3c"); return; } opts.sight = list[(list.indexOf(G.sight) + 1) % list.length]; saveOpts(); if (me) attachWeapon(me); buildVM(); banner("SIGHT: " + ({red: "RED DOT", holo: "HOLO", scope: "4× SCOPE"}[opts.sight] || "STANDARD"), "#ffd23f"); }
      if (e.code === "KeyT") { if (!G.light && gm() !== "house") { banner("NO WEAPON LIGHT FITTED", "#ff9a3c"); return; } input.light = !input.light; sfx("reload"); }
      if (e.code === "KeyK") { if (!G.laser) { banner("NO LASER FITTED", "#ff9a3c"); return; } input.laser = !input.laser; }
      if (e.code === "KeyN") { if (!G.nv) { banner("NO NIGHT-VISION GOGGLES", "#ff9a3c"); return; } input.nv = !input.nv; banner(input.nv ? "NIGHT VISION ON" : "NIGHT VISION OFF", "#7dff9a"); }
      keysHUD(); return; }
    if (down && e.code === "KeyI" && !e.repeat) { opts.keys = opts.keys === false; saveOpts(); keysHUD(); return; }
    if (down && e.code === "KeyX" && !e.repeat && ents[0] && !ents[0].W.melee) { const fms = ["auto", "burst", "semi"]; opts.fire = fms[(fms.indexOf(opts.fire || "auto") + 1) % 3]; saveOpts(); banner("FIRE MODE: " + opts.fire.toUpperCase(), "#ffd23f"); keysHUD(); return; }
    if ((e.code === "KeyQ" || e.code === "KeyE") && ents[0] && !ents[0].W.melee) { input.lean = down ? (e.code === "KeyQ" ? -1 : 1) : (input.lean === (e.code === "KeyQ" ? -1 : 1) ? 0 : input.lean); e.preventDefault(); return; }
    if (down && !e.repeat && stage === "play" && introT <= 0 && ents[0] && ents[0].alive && !blades()) { if (e.code === "KeyG" && ents[0].nades > 0) { ents[0].nades--; throwNade(ents[0], {speed: 14, up: 4.4, fuse: 2.4, dmg: 120, splash: 4}); return; } if (e.code === "KeyB") { dropMine(ents[0]); return; } }
    if (down && e.code === "KeyV" && !e.repeat) { setFP(!input.fp); e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (down && e.code === "KeyS" && !e.repeat && stage !== "play") { const now = e.timeStamp || performance.now(); sTaps = sTaps.filter(x => now - x < 1400); sTaps.push(now); if (sTaps.length >= 3) { sTaps = []; toggleMode(); } }
    if (down && e.code === "KeyR" && ents[0]) reload(ents[0]);
    if (e.code === "KeyC" && down && !e.repeat) { input.crouch = !input.crouch; e.preventDefault(); return; } if (e.code === "ControlLeft" || e.code === "ControlRight") { input.ctrl = down; e.preventDefault(); return; }
    const dg = /^(Digit|Numpad)([1-5])$/.exec(e.code); if (down && dg && !e.repeat) { pickSlot(+dg[2]); e.preventDefault(); return; }
    if (down && (e.code === "Space" || e.code === "KeyQ") && ents[0] && ents[0].W.melee && stage === "play") { dash(ents[0]); e.preventDefault(); return; }
    if (input.fp && (e.code === "ArrowLeft" || e.code === "ArrowRight")) { input.k[e.code === "ArrowLeft" ? "tl" : "tr"] = down; input.k.left = input.k.left && e.code !== "ArrowLeft" ? input.k.left : (e.code === "ArrowLeft" ? false : input.k.left); e.preventDefault(); return; }
    if (KM[e.code]) { if (e.code === "Space" && ents[0] && ents[0].W.melee) return; input.k[KM[e.code]] = down; e.preventDefault(); } };
  const kd = onKey(true), ku = onKey(false);
  function onMove(e) { const r = ctx.cv.getBoundingClientRect();
    if (e.pointerType === "mouse" || !e.pointerType) { input.touch = false; overlay && overlay.classList.remove("touch"); input.mouse = {x: (e.clientX - r.left) / r.width * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1, px: e.clientX - r.left, py: e.clientY - r.top};
      if (input.fp && stage === "play" && ents[0] && (document.pointerLockElement || e.buttons || true)) { const mx = e.movementX || 0, my = e.movementY || 0; input.mdx = (input.mdx || 0) + mx; input.mdy = (input.mdy || 0) + my; if (Math.abs(mx) < 300) { if (input.ads) ents[0].yaw += mx * .0032 * .45; ents[0].yaw -= mx * .0032; input.pitch = Math.max(-.6, Math.min(.45, input.pitch - my * .0026)); } } }
    if (input.joy && e.pointerId === input.joy.id) { const dx = e.clientX - input.joy.x, dy = e.clientY - input.joy.y, L = Math.hypot(dx, dy), m = Math.min(1, L / 50); input.joy.v = L ? [dx / L * m, dy / L * m] : [0, 0]; const k = overlay.querySelector(".joy i"); k.style.transform = `translate(${input.joy.v[0] * 40}px,${input.joy.v[1] * 40}px)`; }
    if (input.look && e.pointerId === input.look.id && ents[0]) { ents[0].yaw -= (e.clientX - input.look.x) * .007; input.pitch = Math.max(-.6, Math.min(.45, input.pitch - (e.clientY - input.look.y) * .005)); input.look.x = e.clientX; input.look.y = e.clientY; } }
  function onDown(e) { if (!active || stage !== "play") return; audio(); if (introT > 0) { endIntro(); return; }
    if (e.pointerType === "mouse") { if (e.button === 0) input.fire = true; if (e.button === 2 && ents[0]) { if (ents[0].W.melee) dash(ents[0]); else input.ads = true; } if (input.fp && !document.pointerLockElement && ctx.cv.requestPointerLock) { try { const p = ctx.cv.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (er) {} } onMove(e); e.preventDefault(); return; }
    input.touch = true; overlay.classList.add("touch"); const r = ctx.cv.getBoundingClientRect();
    if (e.clientX - r.left < r.width * .5 && !input.joy) { input.joy = {id: e.pointerId, x: e.clientX, y: e.clientY, v: [0, 0]}; const j = overlay.querySelector(".joy"); j.style.left = (e.clientX - r.left - 60) + "px"; j.style.top = (e.clientY - r.top - 60) + "px"; j.style.bottom = "auto"; }
    else if (input.fp && !input.look) input.look = {id: e.pointerId, x: e.clientX, y: e.clientY}; e.preventDefault(); }
  function onUp(e) { if (e.pointerType === "mouse" && e.button === 0) input.fire = false; if (e.pointerType === "mouse" && e.button === 2) input.ads = false; if (input.look && e.pointerId === input.look.id) input.look = null;
    if (input.joy && e.pointerId === input.joy.id) { input.joy = null; if (overlay) { const j = overlay.querySelector(".joy"); j.style.left = "18px"; j.style.top = "auto"; j.style.bottom = "60px"; j.querySelector("i").style.transform = ""; } } }
  function bindTouchButtons() { const f = overlay.querySelector(".tfire"), r = overlay.querySelector(".trel");
    f.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); input.touch = true; input.tfire = true; audio(); }); for (const ev of ["pointerup", "pointercancel", "pointerleave"]) f.addEventListener(ev, () => { input.tfire = false; });
    overlay.querySelector(".tduck").addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); input.crouch = !input.crouch; });
    overlay.querySelector(".tads").addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); input.ads = !input.ads; });
    r.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); if (!ents[0]) return; if (ents[0].W.melee) dash(ents[0]); else reload(ents[0]); }); }
  const noCtx = e => { if (active) e.preventDefault(); };
  let wheelT = 0; const onWheel = e => { if (!active || stage !== "play") return; e.preventDefault(); const now = performance.now(); if (now - wheelT < 160) return; wheelT = now; cycleWeapon(e.deltaY > 0 ? 1 : -1); };

  /* ---------- per frame ---------- */
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1), tmp = new THREE.Vector3();
  let hitStop = 0;
  function frame(dt, w, h) {
    if (hitStop > 0) { hitStop -= dt; dt *= .07; } if (ddis.length) ddiTick();
    time += stage === "play" ? dt : 0; const t = performance.now() / 1000;
    if (ticker) ticker.offset.x = (ticker.offset.x + dt * .04) % 1;
    const orb = scene.getObjectByName("orb"); if (orb) { orb.rotation.y += dt * 1.5; orb.position.y = 3.9 + Math.sin(t * 2) * .12; }
    for (const o of flags) o.rotation.y = Math.sin(t * 3 + o.position.x) * .25;
    for (const l of lamps) l.intensity = l.userData.base * (l.userData.flick && Math.sin(t * 23 + l.position.x) > .93 ? .15 : 1);
    for (const f of flames) { const k = .8 + Math.sin(t * 17 + f.position.x * 3) * .15 + Math.sin(t * 29 + f.position.z) * .1; if (f.isLight) f.intensity = 1.3 * k; else f.scale.set(1, k * 1.2, 1); }
    if (dust && ents[0]) { dust.position.set(ents[0].x, 0, ents[0].z); dust.rotation.y += dt * .02; const pp = dust.geometry.attributes.position; const fall = dust.userData.fall || .08, top = dust.userData.top || 6, step = fall < -.5 ? 1 : 7; for (let i = 0; i < pp.count; i += step) { let y = pp.getY(i) + fall * dt * (step === 1 ? 1 : 1); if (y < 0) y += top; if (y > top) y -= top; pp.setY(i, y); if (step === 1) pp.setX(i, pp.getX(i) + Math.sin(t + i) * dt * .15); } pp.needsUpdate = true; }
    smokeT -= dt; if (smokeT <= 0 && smokers.length) { smokeT = .12; const sp = smokers[Math.floor(rnd() * smokers.length)]; puff(new THREE.Vector3(sp[0] + (rnd() - .5) * .6, sp[1], sp[2] + (rnd() - .5) * .6), true); }
    if (sunL && ents[0]) { const me0 = ents[0]; sunL.position.set(me0.x - 14, 22, me0.z + 12); sunL.target.position.set(me0.x, 0, me0.z); sunL.target.updateMatrixWorld(); }
    crowd.cheer = Math.max(0, crowd.cheer - dt); placeCrowd(t);
    if (trail && trail.visible) { trail.userData.t -= dt; trail.material.opacity = Math.max(0, trail.userData.t / .16 * .85); if (trail.userData.t <= 0) trail.visible = false; }
    if (introT > 0 && !introHold) { const el2 = (performance.now() - introAt) / 1000; introT = INTRO - el2; try { drawIntro(el2); } catch (er) {} if (introT <= 0) endIntro(); }
    if ((stage === "play" && introT <= 0) || stage === "end") {
      const me = ents[0], bot = nearestEnemy(me, true) || DUMMY, ext = input.ext ? input.ext() : {};
      if (stage === "end") { endT -= dt; if (endT <= 0) { const won = playerWon(); Music.stinger(won); won ? opts.w++ : opts.l++; saveOpts(); lastPay = null; try { if (typeof arenaReward === "function") lastPay = arenaReward({won, kills: ents[0].kills, diff: opts.diff, plus, mode: gm()}); } catch (er) { lastPay = null; } stage = "over"; if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) {} renderMenu(); banner(won ? "VICTORY" : "DEFEAT", won ? "#ffd23f" : "#ff5a5a"); } }
      for (const e of ents) { if (!Number.isFinite(e.x) || !Number.isFinite(e.z)) { e.x = SPAWNS[0][0]; e.z = SPAWNS[0][1]; e.ai.path = []; } if (!Number.isFinite(e.yaw)) e.yaw = 0; if (!e.alive) { e.resp -= dt; if (e.resp <= 0 && stage === "play") spawn(e); } e.prot = Math.max(0, e.prot - dt); e.dashT = Math.max(0, e.dashT - dt); e.dome.visible = e.prot > 0 && !(input.fp && !e.isBot); e.dome.material.opacity = .15 + Math.sin(t * 12) * .08; }
      if (stage === "play") { hpTick(dt, t); if (ROUNDS() && rDelay > 0) { rDelay -= dt; if (rDelay <= 0) newRound(); } }
      if (me.alive && stage === "play") {
        let mx = 0, mz = 0; const k = input.k;
        if (input.fp) { const turn = (k.tl ? 1 : 0) - (k.tr ? 1 : 0); me.yaw += turn * 2.8 * dt; if (!document.pointerLockElement && input.mouse && !input.touch) { const ex = input.mouse.x; if (ex < -.82) me.yaw += (-.82 - ex) / .18 * 3.2 * dt; else if (ex > .82) me.yaw -= (ex - .82) / .18 * 3.2 * dt; } }
        if (k.left || ext.left) mx--; if (k.right || ext.right) mx++; if (k.up || ext.up) mz--; if (k.down || ext.down) mz++; if (input.joy) { mx += input.joy.v[0]; mz += input.joy.v[1]; }
        if (input.fp && (mx || mz)) { const f = -mz, s = mx, sy = Math.sin(me.yaw), cy = Math.cos(me.yaw); mx = sy * f - cy * s; mz = cy * f + sy * s; }
        const firing = input.fire || input.tfire || (k.fire && !me.W.melee), sprint = k.sprint && !firing;
        me.crouch = !!(input.crouch || input.ctrl) && me.dashT <= 0; overlay && overlay.classList.toggle("crouched", me.crouch);
        const sp = me.W.speed * (sprint && !me.crouch ? 1.35 : 1) * (firing && !me.W.melee ? .85 : 1) * (input.ads ? .65 : 1) * (me.crouch ? .5 : 1);
        if (me.dashT > 0) { const dx = (mx || mz) ? mx : Math.sin(me.yaw), dz = (mx || mz) ? mz : Math.cos(me.yaw); me.moving = move(me, dx, dz, sp * 3.2, dt); } else me.moving = move(me, mx, mz, sp, dt);
        let want = me.yaw;
        if (!input.fp) { if (!input.touch && input.mouse) { ray.setFromCamera(input.mouse, cam); if (ray.ray.intersectPlane(plane, tmp)) want = Math.atan2(tmp.x - me.x, tmp.z - me.z); }
          else if (bot.alive && los(me, bot) && Math.hypot(bot.x - me.x, bot.z - me.z) < 20) want = Math.atan2(bot.x - me.x, bot.z - me.z); else if (mx || mz) want = Math.atan2(mx, mz);
          let d = want - me.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; me.yaw += d * Math.min(1, dt * (input.touch ? 10 : 30)); }
        else if (input.touch && bot.alive && los(me, bot)) { let d = Math.atan2(bot.x - me.x, bot.z - me.z) - me.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; if (Math.abs(d) < .25) me.yaw += d * Math.min(1, dt * 6); }
        trigger(me, firing && !sprint, dt);
      } else if (me.alive) trigger(me, false, dt);
      for (const b2 of ents) if (b2.isBot && b2.alive) { if (stage === "play") think(b2, pickTarget(b2, dt), dt); else trigger(b2, false, dt);
        if (b2.moving && stage === "play" && ents[0]) { const dd = Math.hypot(b2.x - ents[0].x, b2.z - ents[0].z); b2.stepT = (b2.stepT || 0) - dt; if (dd < 16 && b2.stepT <= 0) { b2.stepT = b2.crouch ? .55 : .33; footstep(b2, dd); } } }
      if (stage === "play") stepPickups(dt, t);
      for (const e of ents) { const g = e.g, u = g.userData;
        if (!e.alive && e.fallT != null) { e.fallT += dt; const k = Math.min(1, e.fallT / .55); g.rotation.x = -k * k * 1.52; u.armL.rotation.set(-2.6 * k, 0, .3); u.armR.rotation.set(-2.4 * k, 0, -.3); if (u.kneeL) { u.kneeL.rotation.x = .4 * k; u.kneeR.rotation.x = .1; }
          e.hpBar.visible = false; e.gun.visible = e.fallT < .3; g.visible = !(input.fp && !e.isBot) && e.fallT < 2.2; continue; }
        e.gun.visible = true; g.position.set(e.x, 0, e.z); g.rotation.y = e.yaw; e.ph += dt * (e.moving ? (e.dashT > 0 ? 22 : 11) : 0); u.legL.rotation.x = Math.sin(e.ph) * .7 * (e.moving ? 1 : 0); u.legR.rotation.x = -u.legL.rotation.x;
        if (e.W.melee) poseBlade(e, t); else { u.armR.rotation.set(-1.45, 0, -.05); u.armL.rotation.set(-1.35, 0, .55); if (u.elbowR) { u.elbowR.rotation.x = -.15; u.elbowL.rotation.x = -.35; } }
        if (typeof Avatar !== "undefined" && Avatar && u.modern) Avatar.animate(g, dt, e.moving);
        g.position.y = e.moving ? Math.abs(Math.sin(e.ph)) * .05 : 0;
        e.crouchK = (e.crouchK || 0) + ((e.crouch ? 1 : 0) - (e.crouchK || 0)) * Math.min(1, dt * 10); if (e.crouchK > .02) { const k = e.crouchK; u.legL.rotation.x = -1.3 * k + u.legL.rotation.x * .3; u.legR.rotation.x = -1.1 * k + u.legR.rotation.x * .3; if (u.kneeL) { u.kneeL.rotation.x = 2.0 * k; u.kneeR.rotation.x = 1.8 * k; } g.position.y -= .36 * k; } if (!e.W.melee) e.gun.position.z = .12 - (e.cd > 0 && e.flashT > 0 ? .04 : 0);
        e.fg.scale.x = Math.max(.001, e.hp / e.maxHp); e.fg.position.x = -.44 * (1 - e.fg.scale.x); e.fg.material.color.setHex(e.hp > e.maxHp * .5 ? 0x39ff88 : e.hp > e.maxHp * .25 ? 0xffc83d : 0xff4d4d);
        e.ag.visible = e.armor > 0; e.ag.scale.x = Math.max(.001, e.armor / 100); e.ag.position.x = -.44 * (1 - e.ag.scale.x); e.vest.visible = e.armor > 0 && e.alive; e.vest.material.opacity = .45 + e.armor / 200; e.vest.material.emissiveIntensity = .4 + Math.sin(t * 5) * .2;
        e.hpBar.visible = !(input.fp && !e.isBot) && !(gm() === "house" && ents[0] && enemy(ents[0], e)) && !(ents[0] && !ents[0].alive && ents[0].killer === e); e.hpBar.quaternion.copy(cam.quaternion); const pw = g.getWorldQuaternion(new THREE.Quaternion()).invert(); e.hpBar.quaternion.premultiply(pw); }
      hudTick(); mmT -= dt; if (mmT <= 0) { mmT = .05; minimap(); }
    }
    stepRockets(dt); stepThrown(dt, t); stepFx(dt);
    // camera: first person, or angled top-down leaning toward the aim
    const me = ents[0], portrait = h > w, inMatch = stage === "play" || stage === "end" || stage === "pause";
    if (!inMatch) { const a = t * .045; cam.position.set(Math.sin(a) * HX * .78, 14, Math.cos(a) * HZ * .78); cam.aspect = w / h; cam.fov = 55; cam.near = .1; cam.updateProjectionMatrix(); cam.lookAt(0, 1.2, 0); if (vm) vm.visible = false; return {scene, cam}; }
    if (me && !me.alive && me.killer && stage === "play" && gm() !== "house") { const k = me.killer, ya = Math.atan2(me.x - k.x, me.z - k.z); cam.position.set(k.x - Math.sin(ya) * 1.7 + Math.cos(ya) * .55, 2.15, k.z - Math.cos(ya) * 1.7 - Math.sin(ya) * .55); cam.aspect = w / h; cam.fov = 62; cam.near = .05; cam.updateProjectionMatrix(); cam.lookAt(me.x, .7, me.z); if (vm) vm.visible = false; return {scene, cam, bodycam: false, nv: false}; }
    if (input.fp && me && inMatch) {
      cam.rotation.order = "YXZ"; me.crouchK = (me.crouchK || 0) + ((me.crouch ? 1 : 0) - (me.crouchK || 0)) * Math.min(1, dt * 10); const eye = me.alive ? 1.62 - .62 * me.crouchK : 2.6; input.kick = (input.kick || 0) * Math.max(0, 1 - dt * 9); input.leanK = (input.leanK || 0) + ((me.alive ? input.lean || 0 : 0) - (input.leanK || 0)) * Math.min(1, dt * 9); const lk = input.leanK * .42, bc = opts.bodycam !== false;
      cam.position.set(me.x - Math.cos(me.yaw) * lk, eye - Math.abs(input.leanK) * .08 + (me.moving ? Math.abs(Math.sin(me.ph)) * (bc ? .06 : .035) : 0), me.z + Math.sin(me.yaw) * lk);
      cam.rotation.set(input.pitch + input.kick + (bc ? Math.sin(t * 1.3) * .004 + (me.moving ? Math.sin(me.ph * 2) * .006 : 0) : 0), me.yaw + Math.PI + (bc && me.moving ? Math.sin(me.ph) * .008 : 0), -input.leanK * .16 + (bc && me.moving ? Math.sin(me.ph) * .012 : 0));
      shake = Math.max(0, shake - dt * .9); cam.rotation.x += (rnd() - .5) * shake * .15; cam.rotation.y += (rnd() - .5) * shake * .15;
      cam.aspect = w / h; cam.near = .05;
      if (vm) { vm.visible = me.alive; const u = vm.userData; u.kick = Math.max(0, u.kick - dt * .9); u.adsK += ((input.ads && !me.W.melee ? 1 : 0) - u.adsK) * Math.min(1, dt * 12);
        u.sx += (-(input.mdx || 0) * .0009 - u.sx) * Math.min(1, dt * 9); u.sy += (-(input.mdy || 0) * .0009 - u.sy) * Math.min(1, dt * 9); input.mdx = (input.mdx || 0) * .6; input.mdy = (input.mdy || 0) * .6;
        vm.position.lerpVectors(u.base, u.ads, u.adsK); vm.position.z += u.kick; vm.position.y += Math.sin(me.ph) * (me.moving ? .012 * (1 - u.adsK * .8) : 0) + Math.sin(t * 1.7) * .003 * (1 - u.adsK); vm.position.x += Math.cos(me.ph * .5) * (me.moving ? .008 * (1 - u.adsK) : 0);
        const scoped = !!u.model.userData.scope; vm.rotation.set(u.kick * 1.4 + u.sy, u.sx, 0); cam.fov = (portrait ? 78 : 72) - (scoped ? 52 : 24) * u.adsK; cam.updateProjectionMatrix(); overlay && overlay.classList.toggle("ads", u.adsK > .6); overlay && overlay.classList.toggle("scoped", scoped && u.adsK > .85); if (scoped) vm.visible = me.alive && u.adsK < .85;
        attTick(me, u);
        if (me.W.melee) { const p = me.swingT > 0 ? 1 - me.swingT / me.W.swing : 0; u.model.rotation.set(-.6 - (me.swingT > 0 ? Math.sin(p * Math.PI) * 1.2 : 0), me.swingT > 0 ? 1 - p * 2 : 0, -.25); } }
      return {scene, cam, bodycam: opts.bodycam !== false && me.alive, nv: !!input.nv};
    }
    if (vm) vm.visible = false; cam.rotation.order = "XYZ"; cam.near = .1;
    const fx0 = me ? me.x : 0, fz0 = me ? me.z : 0; let lx = 0, lz = 0; if (me && me.alive) { lx = Math.sin(me.yaw) * 1.6; lz = Math.cos(me.yaw) * 1.2; }
    const target = !inMatch ? new THREE.Vector3(Math.sin(t * .15) * 6, 0, 0) : new THREE.Vector3(fx0 + lx, 0, fz0 + lz);
    const off = !inMatch ? new THREE.Vector3(Math.sin(t * .15) * 26, 24, 30) : portrait ? new THREE.Vector3(0, 17, 8.5) : new THREE.Vector3(0, 12.5, 8.2);
    if (me) for (const o of occluders) { if (!o.m) continue; const hide = inMatch && o.z > me.z + .2 && o.z - me.z < 7.5 && Math.abs(o.x - me.x) < o.w / 2 + 2.6; const op = hide ? .22 : 1; const ms = [].concat(o.m.material); if (ms[0].opacity !== op) for (const m of ms) { m.opacity = op; m.depthWrite = op === 1; } }
    const want = target.clone().add(off); cam.position.lerp(want, Math.min(1, dt * 5)); if (cam.userData.init !== true) { cam.position.copy(want); cam.userData.init = true; }
    shake = Math.max(0, shake - dt * .9); cam.position.x += (rnd() - .5) * shake; cam.position.y += (rnd() - .5) * shake;
    cam.aspect = w / h; cam.fov = portrait ? 60 : 52; cam.updateProjectionMatrix(); cam.lookAt(target.x, .6, target.z);
    return {scene, cam};
  }

  function start(c) { ctx = c; active = true; stage = "menu"; opts.mode = "guns"; round = 1; plus = 0; input = {k: {}, mouse: null, fire: false, joy: null, touch: matchMedia && matchMedia("(pointer: coarse)").matches, ext: c.keys, fp: true, pitch: 0, ads: false, kick: 0};
    opts.fire = "auto"; if (!opts.msHeard) { opts.track = 0; opts.msHeard = 1; } loadLobbyTrack(); if (opts.gm !== "house") { opts.gm = pick(ROLL_GM); opts.map = pick(ROLL_MAP); } opts.ltab = "deploy"; saveOpts();
    ensureMap(); if (!cam.userData.fill) { const fill = new THREE.PointLight(0xfff0dc, .9, 1.6, 2); fill.position.set(.25, .1, .1); cam.add(fill); cam.userData.fill = fill; }
    for (const e of ents) scene.remove(e.g); ents = []; time = 0; clearDrop(); drawBoard(); cam.userData.init = false;
    attach(c.host); c.cv.style.cursor = "none";
    addEventListener("keydown", kd, true); addEventListener("keyup", ku, true); addEventListener("pointermove", onMove); c.cv.addEventListener("pointerdown", onDown); addEventListener("pointerup", onUp); addEventListener("pointercancel", onUp); c.cv.addEventListener("contextmenu", noCtx); c.cv.addEventListener("wheel", onWheel, {passive: false}); }
  function stop() { active = false; Music.stop(); lobbyStop(); if (!ctx) return; removeEventListener("keydown", kd, true); removeEventListener("keyup", ku, true); removeEventListener("pointermove", onMove); ctx.cv.removeEventListener("pointerdown", onDown); removeEventListener("pointerup", onUp); removeEventListener("pointercancel", onUp); ctx.cv.removeEventListener("contextmenu", noCtx); ctx.cv.removeEventListener("wheel", onWheel);
    if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) {} ctx.cv.style.cursor = ""; if (overlay) overlay.remove(); overlay = null; if (stage === "play" || stage === "pause" || stage === "end") stage = "menu"; }
  /* shared with the city: gun models, weapon stats and sounds */
  const share = {W: WEAPONS, gunModel: (W, skin) => gunModel(W, skin || null, null), shot: (W, far) => { const a = audio(); if (!a) return; if (opts.realGuns !== false) gunSamplesLoad(a); gunShot(a, W, far ? "far" : "near"); }, boom: far => boom(far), sfx: (k, W, far) => sfx(k, W || WEAPONS.ar, far), warm: () => { const a = audio(); if (a && opts.realGuns !== false) gunSamplesLoad(a); }};
  return {share, start, stop, frame, attach: h => { if (overlay) overlay.remove(); attach(h); }, get stage() { return stage; }, get mode() { return opts.mode; }, get fp() { return input.fp; }, _start: startMatch, _skip: () => endIntro(), _crouch: v => { input.crouch = v; }, _equip: id => equip(ents[0], id), _next: nextRound, get round() { return round; }, _ents: () => ents, _toggle: toggleMode, _fp: setFP, _pitch: v => { input.pitch = v; }, _clear: (a, b) => { const d = Math.hypot(b.x - a.x, b.z - a.z), [tw] = rayWall(a.x, a.z, (b.x - a.x) / d, (b.z - a.z) / d, false); return tw > d; }, _drop: () => { dropT = 0; }, _fire: v => { input.fire = v; input.mouse = null; input.touch = false; }, _meds: () => meds.filter(m => m.visible).length, _opts: () => opts, _ads: v => { input.ads = v; }, _gunTest, _sightNDC: () => { if (!vm || !vm.userData.model) return null; const m = vm.userData.model; cam.updateMatrixWorld(true); vm.updateMatrixWorld(true); const sy = m.userData.sightY; return [-.1, .3].map(z => { const v = m.localToWorld(new THREE.Vector3(0, sy, z)).project(cam); return [+v.x.toFixed(3), +v.y.toFixed(3)]; }); }, _music: Music, _hurt: (a, v, d) => hurt(a, v, d, new THREE.Vector3(v.x, 1, v.z)), _intro: () => introT, _drawIntro: t => drawIntro(t), _introHold: v => { introHold = v; if (v) intro(); }, _thrown: () => nades.map(n => ({x: n.m.position.x, y: n.m.position.y, z: n.m.position.z})), _mines: () => mines.length};
})();
