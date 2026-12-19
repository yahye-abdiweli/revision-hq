/* Revision HQ: 1v1 Arena. Roblox-style studded stadium against a bot, first to 5.
   Two versions: GUNS (default) and BLADES (triple-tap S on the Arena menu). F = first person. No XP or coins here.
   Arena.start(ctx) / Arena.frame(dt, w, h) -> {scene, cam} / Arena.stop() / Arena.attach(host). */
const Arena = (() => {
  if (!window.THREE) return null;
  const AW = 56, AD = 36, HX = AW / 2, HZ = AD / 2, R = .36, FIRST_TO = 5;
  const WEAPONS = {
    pistol: {id: "pistol", name: "Viper Pistol", rate: 7, dmg: 19, mag: 18, reload: 1.1, spread: .04, speed: 5.0, col: 0x9b59b6, len: .3, tone: 1500, want: 7, small: true},
    hand: {id: "hand", name: "Hand Cannon", rate: 2.4, dmg: 52, mag: 7, reload: 1.6, spread: .02, speed: 4.8, col: 0xf2f2f2, len: .36, tone: 520, want: 9, small: true},
    ar: {id: "ar", name: "Vector AR", rate: 10, dmg: 18, mag: 30, reload: 1.7, spread: .035, speed: 4.3, col: 0x39d0ff, len: .62, tone: 900, want: 8},
    smg: {id: "smg", name: "Bolt SMG", rate: 15, dmg: 12, mag: 40, reload: 1.35, spread: .075, speed: 4.9, col: 0xff4fa3, len: .46, tone: 1300, want: 6},
    lmg: {id: "lmg", name: "Titan LMG", rate: 8, dmg: 25, mag: 60, reload: 2.6, spread: .05, speed: 3.6, col: 0xffd23f, len: .78, tone: 600, want: 10},
    sg: {id: "sg", name: "Breacher Auto-Shotgun", rate: 3, dmg: 13, pellets: 8, mag: 8, reload: 2.2, spread: .15, speed: 4.2, col: 0xff8c1a, len: .6, tone: 380, want: 3.5, falloff: 6},
    mini: {id: "mini", name: "Shredder Minigun", rate: 22, spin: .55, dmg: 13, mag: 200, reload: 3.6, spread: .085, speed: 3.0, col: 0x39ff88, len: .85, tone: 1100, want: 9},
    rpg: {id: "rpg", name: "Havoc RPG", rate: 1.1, dmg: 115, splash: 3.4, rocket: true, mag: 3, reload: 2.5, spread: .01, speed: 3.7, col: 0xff4d4d, len: 1.0, tone: 220, want: 10}
  };
  const BLADES = {
    katana: {id: "katana", melee: true, name: "Neon Katana", dmg: 36, swing: .42, range: 2.0, arc: 1.4, speed: 4.7, len: 1.0, col: 0x39d0ff},
    dagger: {id: "dagger", melee: true, name: "Twin Daggers", dmg: 21, swing: .22, range: 1.5, arc: 1.2, speed: 5.4, len: .42, col: 0xff4fa3},
    great: {id: "great", melee: true, name: "Titan Greatsword", dmg: 66, swing: .85, range: 2.6, arc: 1.9, speed: 3.9, len: 1.45, col: 0xffd23f},
    spear: {id: "spear", melee: true, name: "Storm Spear", dmg: 42, swing: .6, range: 3.1, arc: .7, speed: 4.4, len: 1.9, col: 0x39ff88},
    axe: {id: "axe", melee: true, name: "Battle Axe", dmg: 54, swing: .7, range: 2.2, arc: 1.7, speed: 4.2, len: 1.1, col: 0xff8c1a}
  };
  for (const W of Object.values(WEAPONS)) W.mag = W.id === "mini" ? 9999 : 60;
  WEAPONS.mini.heatPerShot = 1 / 130; WEAPONS.mini.cool = 5;
  // keys 1-5 pick a slot; pressing the same number again swaps to the second weapon in that slot
  const GUN_SLOTS = [["pistol", "hand"], ["ar", "lmg"], ["smg"], ["sg"], ["mini", "rpg"]], BLADE_SLOTS = [["katana"], ["dagger"], ["great"], ["spear"], ["axe"]];
  const slots = () => blades() ? BLADE_SLOTS : GUN_SLOTS;
  const DIFF = {
    easy: {label: "Easy", react: .75, err: .24, turn: 3, burst: [.35, .7], hp: 100, armor: 0, spd: .9, dash: .15, dodge: .05, guns: ["pistol", "hand", "ar", "smg", "lmg", "sg"]},
    normal: {label: "Normal", react: .36, err: .095, turn: 5.5, burst: [.5, 1], hp: 100, armor: 0, spd: 1, dash: .35, dodge: .15, guns: ["pistol", "hand", "ar", "smg", "lmg", "sg", "mini"]},
    hard: {label: "Hard", react: .18, err: .04, turn: 9, burst: [.7, 1.4], hp: 100, armor: 0, spd: 1.04, dash: .6, dodge: .3, guns: ["pistol", "hand", "ar", "smg", "lmg", "sg", "mini", "rpg"]},
    extra: {label: "Extra hard", react: .12, err: .028, turn: 12, burst: [.9, 1.8], hp: 125, armor: 0, spd: 1.08, dash: .9, dodge: .45, guns: ["pistol", "hand", "ar", "lmg", "sg", "mini", "rpg"]},
    nightmare: {label: "Nightmare", react: .07, err: .018, turn: 16, burst: [1.2, 2.4], hp: 150, armor: 100, spd: 1.15, dash: 1.3, dodge: .6, guns: ["pistol", "hand", "lmg", "sg", "mini", "rpg"]}
  };
  /* ---------- the map: an urban war zone ----------
     Ruined buildings are wall segments with doorways (walk through) and windows (shoot through, can't walk through).
     Low cover: cinder-block walls, sandbags, concrete barriers, burnt-out cars, crates and barrels. Everything stands free,
     so you can move all the way round it. Point-symmetric so neither side has an edge. */
  const COVER = [];
  function building(cx, cz, w, d, h, openings, col) { // openings: [side, offset, width, "door"|"window"]
    const t = .4, sides = {n: [cx, cz - d / 2, w, true], s: [cx, cz + d / 2, w, true], w: [cx - w / 2, cz, d, false], e: [cx + w / 2, cz, d, false]};
    for (const [k, [ox, oz, len, horiz]] of Object.entries(sides)) {
      const ops = openings.filter(o => o[0] === k).map(o => [o[1] - o[2] / 2, o[1] + o[2] / 2, o[3]]).sort((a, b) => a[0] - b[0]); let a = -len / 2 - (horiz ? t / 2 : 0);
      const seg = (s0, s1, kind) => { if (s1 - s0 < .05) return; const m = (s0 + s1) / 2, L = s1 - s0; COVER.push(horiz ? [ox + m, oz, L, t, h, col, kind] : [ox, oz + m, t, L, h, col, kind]); };
      for (const [o0, o1, kind] of ops) { seg(a, o0, "wall"); if (kind === "window") seg(o0, o1, "window"); a = o1; } seg(a, len / 2 + (horiz ? t / 2 : 0), "wall"); }
  }
  const HALF_B = [[-20, -9, 8, 6, 3, [["s", 0, 2, "door"], ["e", 1, 1.8, "door"], ["n", -2, 1.6, "window"], ["w", 0, 1.6, "window"], ["n", 2, 1.4, "window"]], 0xb9a58a],
    [-19, 9.5, 7, 6, 2.8, [["n", 1, 2, "door"], ["e", -1, 1.8, "door"], ["s", 0, 1.6, "window"], ["w", 1.5, 1.6, "window"]], 0x9aa3ad],
    [-8, -11, 6, 5, 2.6, [["e", 0, 1.8, "door"], ["n", 1, 1.8, "door"], ["s", -1, 1.6, "window"], ["w", 0, 1.4, "window"]], 0xc28a6b],
    [-9, 7, 4, 4, 2.4, [["s", 0, 1.8, "door"], ["n", 0, 1.4, "window"], ["e", 0, 1.4, "window"]], 0xa8b0a0]];
  const HALF_L = [[-13, -1, 3, .5, .95, 0x8c8c8c, "cinder"], [-4, -5.5, .5, 3, .95, 0x8c8c8c, "cinder"], [-14, 15, 3, .5, .95, 0x8c8c8c, "cinder"], [-24.5, -3, .5, 3, .95, 0x8c8c8c, "cinder"], [-3, 12, 3, .5, .95, 0x8c8c8c, "cinder"],
    [-6, 2.6, 2.6, .6, .85, 0xb8a27a, "sand"], [-14, -15, 2.6, .6, .85, 0xb8a27a, "sand"], [-26, 13, .6, 2.6, .85, 0xb8a27a, "sand"],
    [-13, 5, 1.8, 3.6, 1.2, 0x3a2f2a, "car"], [-24, -15, 3.6, 1.8, 1.2, 0x3a2f2a, "car"],
    [-2, -9, 3, .6, 1, 0xcfcfcf, "jersey"], [-16, 3, .6, 3, 1, 0xcfcfcf, "jersey"],
    [-11, 13, 1.2, 1.2, 1.25, 0, "crate"], [-27, -11, 1.6, 1.6, 1.5, 0, "rock"], [-13, -8, 1.4, 1.2, 1.3, 0, "rock"], [-21.5, 4.6, 1.4, 1.2, 1.4, 0, "rock"], [-1.4, -4, 1.2, 1.1, 1.2, 0, "rock"], [-7, 16.5, 1.8, 1.4, 1.6, 0, "rock"], [-26, -8, 1.2, 1.2, 1.25, 0, "crate"], [-4, 16, .8, .8, 1.3, 0, "barrel"], [-17, -3.5, .8, .8, 1.3, 0, "barrel"], [-1.5, 6, .8, .8, 1.3, 0, "barrel"]];
  COVER.push([0, 0, 3, 3, 2.8, 0x7f8c9d, "tower"]);
  for (const [x, z, w, d, h, ops, col] of HALF_B) { building(x, z, w, d, h, ops, col); building(-x, -z, w, d, h, ops.map(([sd, off, wd, k]) => [{n: "s", s: "n", e: "w", w: "e"}[sd], -off, wd, k]), col); }
  for (const c of HALF_L) { COVER.push(c); COVER.push([-c[0], -c[1], c[2], c[3], c[4], c[5], c[6]]); }
  const BUSHES = [], inBush = () => -1;
  const SPAWN = [[-HX + 1.8, 3], [HX - 1.8, -3]], MED = [[0, -4.6], [0, 4.6], [-19, 3], [19, -3]], DROPS = [[-12, -9], [12, 9], [-7, 13], [7, -13], [-20, -2], [20, 2], [0, -14], [0, 14]];
  let dust = null, sunL = null, bushG = [], flags = [], occluders = [], smokers = [], flames = [], smokeT = 0, ctx = null, scene, cam, overlay, active = false, stage = "menu", opts = loadOpts(), ents = [], fx, medkit, crowd, board, ticker, shake = 0, time = 0, endT = 0, rnd = Math.random;
  let meds = [], medT = 10, drop = null, dropT = 20, rockets = [], puffs = [], booms = [], scorch = [], vm = null, sTaps = [], titleTaps = [];
  let input = {k: {}, mouse: null, fire: false, joy: null, touch: false, fp: false, pitch: 0};
  function loadOpts() { const d = {weapon: "ar", blade: "katana", diff: "normal", mute: false, w: 0, l: 0}; try { return Object.assign(d, JSON.parse(localStorage.getItem("hq-arena")) || {}); } catch (e) { return d; } }
  const saveOpts = () => { try { localStorage.setItem("hq-arena", JSON.stringify(Object.assign({}, opts, {mode: undefined}))); } catch (e) {} };
  const blades = () => opts.mode === "blades";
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
    const T = textures();
    scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xd8c2a0, 34, 115); occluders = [];
    const sky = new THREE.Mesh(new THREE.SphereGeometry(120, 32, 16), new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false, uniforms: {sunDir: {value: new THREE.Vector3(-.5, .55, .4).normalize()}},
      vertexShader: "varying vec3 vW; void main(){ vW=(modelMatrix*vec4(position,1.0)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.0); }",
      fragmentShader: "uniform vec3 sunDir; varying vec3 vW; void main(){ vec3 d=normalize(vW); float h=d.y; vec3 c=mix(vec3(.93,.83,.68),vec3(.42,.6,.82),smoothstep(-.02,.5,h)); float s=max(dot(d,sunDir),0.); c+=vec3(1.,.85,.6)*pow(s,24.)*.6+vec3(1.,.95,.85)*pow(s,600.)*3.; gl_FragColor=vec4(c,1.); }"}));
    scene.add(sky);
    scene.add(new THREE.HemisphereLight(0xbfd8ff, 0xb07a48, .62));
    const sun = new THREE.DirectionalLight(0xffe2b8, 1.7); sunL = sun; scene.add(sun.target); sun.position.set(-14, 20, 11); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, {left: -18, right: 18, top: 16, bottom: -16, near: 1, far: 70}); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; scene.add(sun);
    // sand floor (play area) and dunes beyond
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(AW, AD), new THREE.MeshStandardMaterial({map: T.ground.map, normalMap: T.ground.normalMap, normalScale: new THREE.Vector2(.8, .8), roughness: 1})); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    const outG = new THREE.PlaneGeometry(260, 260, 90, 90); { const p = outG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), inside = Math.abs(x) < HX + 6 && Math.abs(y) < HZ + 6; p.setZ(i, inside ? -.05 : (fbm(x * .03, y * .03, 3) - .3) * 6); } outG.computeVertexNormals(); }
    const g2 = T.ground.map.clone(), n2 = T.ground.normalMap.clone(); g2.needsUpdate = n2.needsUpdate = true; g2.repeat.set(40, 40); n2.repeat.set(40, 40);
    const outside = new THREE.Mesh(outG, new THREE.MeshStandardMaterial({map: g2, normalMap: n2, roughness: 1})); outside.rotation.x = -Math.PI / 2; outside.position.y = -.03; outside.receiveShadow = true; scene.add(outside);
    // canyon cliffs: layered sandstone walls on every side, displaced for ledges and overhangs
    const cliffMat = (L, Hh) => { const m = T.sand.map.clone(), n = T.sand.normalMap.clone(); m.needsUpdate = n.needsUpdate = true; m.repeat.set(L / 14, Hh / 9); n.repeat.set(L / 14, Hh / 9); return new THREE.MeshStandardMaterial({map: m, normalMap: n, normalScale: new THREE.Vector2(1.3, 1.3), roughness: .97}); };
    const gapAt = [[0, -1, 9], [0, 1, 9]]; // two open canyon mouths for depth (behind the walls, not walkable)
    for (const [cx, cz, L, ry] of [[0, -HZ - 1.2, AW + 8, 0], [0, HZ + 1.2, AW + 8, Math.PI], [-HX - 1.2, 0, AD + 8, Math.PI / 2], [HX + 1.2, 0, AD + 8, -Math.PI / 2]]) {
      const Hh = 13, geo = new THREE.PlaneGeometry(L, Hh, Math.round(L * 2.2), 46), p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) + Hh / 2, f = fbm(x * .12 + cx, y * .25, 4), ledge = Math.sin(y * 1.7 + fbm(x * .05, cz, 2) * 4) > .55 ? .55 : 0, bulge = (fbm(x * .04 + 9, cz * .1, 2) - .5) * 3.5;
        const top = Hh - 2.5 + fbm(x * .07 + cz, 3, 3) * 5; let yy = Math.min(y, top + (y > top ? 0 : 0)); p.setXYZ(i, x, yy, -(f * 1.6 + ledge + bulge * (y / Hh) + (y < 1 ? 0 : .2))); }
      geo.computeVertexNormals(); const m = new THREE.Mesh(geo, cliffMat(L, Hh)); m.position.set(cx, 0, cz); m.rotation.y = ry; m.receiveShadow = true; m.castShadow = true; scene.add(m);
      // cliff-top shelf and scrub
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(L, 1, 14), cliffMat(L, 2)); shelf.position.set(0, 0, 0); const grp = new THREE.Group(); grp.position.set(cx, 0, cz); grp.rotation.y = ry; shelf.position.set(0, 11.2, -8.5); grp.add(shelf); scene.add(grp);
      for (let i = 0; i < L / 6; i++) { const tr = desertTree(.8 + rnd() * .7); tr.position.set(-L / 2 + rnd() * L, 11.7, -3 - rnd() * 8); grp.add(tr); } }
    // compounds, low cover, rocks
    const wallMats = {}; const wallMat = col => wallMats[col] || (wallMats[col] = (() => { const m = T.adobe.map.clone(), n = T.adobe.normalMap.clone(); m.needsUpdate = n.needsUpdate = true; const c = new THREE.Color(col).lerp(new THREE.Color(0xffffff), .35);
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
      if (kind === "jersey") { worldUV(box(scene, w, h * .45, d, concM, x, h * .225, z), 1.5); worldUV(box(scene, w > d ? w : d * .55, h * .55, w > d ? d * .55 : d, concM, x, h * .72, z), 1.5); continue; }
      if (kind === "car") { const along = d > w, g = new THREE.Group(), burnt = S(0x2a2420, {roughness: .7, metalness: .35}), rust = S(0x7a4420, {roughness: .95});
        box(g, 1.7, .55, 3.4, burnt, 0, .45, 0); box(g, 1.5, .5, 1.7, rust, 0, .95, -.2); box(g, 1.52, .05, 1.2, S(0x0e0e0e), 0, 1.2, -.2); for (const [a, b] of [[-.8, -1.1], [.8, -1.1], [-.8, 1.1], [.8, 1.1]]) cyl(g, .3, .3, .25, S(0x151515), a, .3, b, 12).rotation.z = Math.PI / 2;
        g.position.set(x, 0, z); if (!along) g.rotation.y = Math.PI / 2; g.rotation.z = (rnd() - .5) * .06; g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); scene.add(g); smokers.push([x, 1.3, z]); continue; }
      if (kind === "crate") { box(scene, w, h, d, crateM, x, h / 2, z); continue; }
      if (kind === "barrel") { cyl(scene, w / 2, w / 2, h, barrelM, x, h / 2, z, 20); const fire = new THREE.Mesh(new THREE.ConeGeometry(w / 2.4, .6, 10), glow(0xff8a2a, 2.6)); fire.position.set(x, h + .3, z); fire.name = "flame"; scene.add(fire);
        const fl = new THREE.PointLight(0xff8a3c, 1.4, 6, 2); fl.position.set(x, h + .6, z); fl.name = "fireLight"; scene.add(fl); continue; }
      if (kind === "rock" || kind === "tower") { const r = rockMesh(w, kind === "tower" ? 4.2 : h * 1.3, d); r.position.set(x, kind === "tower" ? 1.6 : h * .45, z); r.rotation.y = rnd() * 6; scene.add(r); occluders.push({m: r, x, z, w, d}); continue; }
    }
    // small rocks, dry brush and tufts (visual only)
    { const sm = new THREE.InstancedMesh(displaced(new THREE.IcosahedronGeometry(1, 1), .25, 2, 2, 0), new THREE.MeshStandardMaterial({map: T.rock.map, normalMap: T.rock.normalMap, roughness: .95}), 260), q = new THREE.Matrix4(); let n = 0;
      for (let i = 0; i < 260; i++) { const x = (rnd() - .5) * AW, z = (rnd() - .5) * AD; if (blockedAt(x, z, .35)) continue; const sz = .05 + rnd() * .18; q.compose(new THREE.Vector3(x, sz * .4, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 3, rnd() * 3, 0)), new THREE.Vector3(sz * 1.3, sz, sz)); sm.setMatrixAt(n++, q); }
      sm.count = n; sm.castShadow = true; sm.receiveShadow = true; scene.add(sm); }
    const brushT = tex(128, 128, (g) => { g.clearRect(0, 0, 128, 128); for (let i = 0; i < 55; i++) { g.strokeStyle = ["#6b5a32", "#8a7442", "#5a4a28", "#9a8a5a", "#6d7040"][i % 5]; g.lineWidth = 1.5 + rnd() * 2; g.beginPath(); let x = 64 + (rnd() - .5) * 20, y = 128; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (rnd() - .5) * 30; y -= 14 + rnd() * 18; g.lineTo(x, y); } g.stroke(); } });
    const brushM = new THREE.MeshStandardMaterial({map: brushT, transparent: true, alphaTest: .35, side: THREE.DoubleSide, roughness: 1});
    for (let i = 0; i < 90; i++) { const x = (rnd() - .5) * (AW - 1), z = (rnd() - .5) * (AD - 1); if (blockedAt(x, z, .6)) continue; const s2 = .5 + rnd() * .7, b = new THREE.Group(); for (let k = 0; k < 3; k++) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(s2 * 1.2, s2), brushM); pl.position.y = s2 / 2; pl.rotation.y = k * Math.PI / 3; b.add(pl); } b.position.set(x, 0, z); scene.add(b); }
    for (let i = 0; i < 12; i++) { const x = (rnd() - .5) * (AW - 4), z = (rnd() - .5) * (AD - 4); if (blockedAt(x, z, 1.4)) continue; const tr = desertTree(.7 + rnd() * .4); tr.position.set(x, 0, z); scene.add(tr); }
    // floating dust in the sunlight
    { const n = 700, gd = new THREE.BufferGeometry(), pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = (rnd() - .5) * 30; pos[i * 3 + 1] = rnd() * 6; pos[i * 3 + 2] = (rnd() - .5) * 30; } gd.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const dt2 = tex(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, "rgba(255,240,210,1)"); gr.addColorStop(1, "rgba(255,240,210,0)"); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
      dust = new THREE.Points(gd, new THREE.PointsMaterial({map: dt2, color: 0xffe8c0, size: .035, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending})); scene.add(dust); }
    board = tex(512, 256, () => {}); drawBoard(); ticker = null;
    // spawn points: sandbag rings with team flags
    SPAWN.forEach(([x, z], i) => { const col = i ? 0xe0352b : 0x2f7dff; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; if (Math.abs(Math.cos(a) * (i ? -1 : 1) - 1) < .3) continue; const sb = box(scene, .9, .4, .4, sandbagM, x + Math.cos(a) * 1.6, .2, z + Math.sin(a) * 1.6); sb.rotation.y = -a + Math.PI / 2; }
      cyl(scene, .03, .03, 3, S(0x8a8a8a, {metalness: .6}), x, 1.5, z - 1.8, 6); const fl = box(scene, .9, .55, .02, S(col, {side: THREE.DoubleSide, roughness: .8}), x + .47, 2.7, z - 1.8); flags.push(fl); });
    // medkit template
    medkit = new THREE.Group(); box(medkit, .55, .36, .36, S(0x4a5a3a, {roughness: .8}), 0, 0, 0); box(medkit, .2, .07, .02, S(0xe0352b), 0, 0, .19); box(medkit, .07, .2, .02, S(0xe0352b), 0, 0, .19); box(medkit, .2, .05, .12, S(0x222222), 0, .2, 0);
    const mr = new THREE.Mesh(new THREE.TorusGeometry(.5, .03, 6, 30), glow(0x5dff9b, 1.4)); mr.rotation.x = Math.PI / 2; mr.position.y = -.5; medkit.add(mr); medkit.visible = false; medkit.userData = {t: 6, at: 0}; scene.add(medkit);
    crowd = {list: [], cheer: 0};
    cam = new THREE.PerspectiveCamera(72, 16 / 10, .05, 300);
    fx = makeFx();
  }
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
  function gunModel(W) {
    const g = new THREE.Group(), poly = S(0x34363b, {roughness: .55, metalness: .2}), metal = S(0x4a4d53, {metalness: .75, roughness: .3}), fde = S(0x9a8462, {roughness: .65}), dark = poly;
    let barrel = null, mz = W.len + .16, sightY = .09;
    const P = {ar: {rec: .4, bar: .2, hg: .28, mag: "curved", stock: "col", sight: "holo", fde: true, fg: true}, lmg: {rec: .48, bar: .32, hg: .34, mag: "box", stock: "fixed", sight: "red", bipod: true},
      smg: {rec: .28, bar: .08, hg: .14, mag: "straight", stock: "fold", sight: "red"}, sg: {rec: .34, bar: .3, hg: .22, mag: "tube", stock: "fixed", sight: "iron", fde: true}}[W.id];
    if (P) { const rec = P.rec, front = rec - .15, hgM = P.fde ? fde : poly;
      box(g, .068, .1, rec, metal, 0, 0, rec / 2 - .15); box(g, .05, .014, rec * .95, poly, 0, .057, rec / 2 - .16); for (let z = -.13; z < front - .02; z += .025) box(g, .052, .004, .008, metal, 0, .066, z);
      box(g, .02, .03, .05, metal, .04, .02, .02); // charging handle / ejection port cover
      box(g, .078, .082, P.hg, hgM, 0, .002, front + P.hg / 2); for (let k = 0; k < 3; k++) box(g, .08, .012, .04, poly, 0, -.03 + k * .025, front + P.hg * .3 + k * .05);
      const bz = front + P.hg; cyl(g, .012, .012, P.bar, metal, 0, .005, bz + P.bar / 2, 10).rotation.x = Math.PI / 2; cyl(g, .02, .02, .06, poly, 0, .005, bz + P.bar + .03, 10).rotation.x = Math.PI / 2; mz = bz + P.bar + .07;
      if (P.mag === "curved") for (let k = 0; k < 3; k++) { const m = box(g, .045, .075, .07, poly, 0, -.085 - k * .062, .08 + k * .022); m.rotation.x = -.18 - k * .12; }
      if (P.mag === "straight") box(g, .035, .2, .045, poly, 0, -.14, .06); if (P.mag === "box") { box(g, .11, .14, .14, S(0x3a3d2c, {roughness: .7}), -.02, -.1, .08); box(g, .02, .05, .1, metal, .05, -.03, .08); }
      if (P.mag === "tube") cyl(g, .018, .018, P.hg + P.bar * .7, metal, 0, -.045, front + (P.hg + P.bar * .7) / 2, 10).rotation.x = Math.PI / 2;
      const gr = box(g, .035, .1, .05, poly, 0, -.085, -.07); gr.rotation.x = .32; box(g, .012, .04, .05, metal, 0, -.055, -.02);
      if (P.stock === "col") { cyl(g, .016, .016, .2, metal, 0, .0, -.25, 8).rotation.x = Math.PI / 2; box(g, .05, .11, .05, P.fde ? fde : poly, 0, -.02, -.36); box(g, .052, .12, .015, S(0x111111, {roughness: .9}), 0, -.02, -.39); }
      if (P.stock === "fixed") { const st = box(g, .052, .085, .26, P.fde ? fde : poly, 0, -.02, -.28); st.rotation.x = -.06; box(g, .054, .1, .015, S(0x111111), 0, -.03, -.41); }
      if (P.stock === "fold") { for (const y of [-.02, .03]) box(g, .012, .012, .2, metal, .03, y, -.24); box(g, .015, .08, .02, metal, .03, .0, -.34); }
      if (P.sight === "holo") { box(g, .05, .025, .08, poly, 0, .078, .1); for (const [x2, y2, w2, h2] of [[-.034, .118, .005, .062], [.034, .118, .005, .062], [0, .149, .073, .005]]) box(g, w2, h2, .06, poly, x2, y2, .1);
        const gl = new THREE.Mesh(new THREE.PlaneGeometry(.063, .058), new THREE.MeshBasicMaterial({color: 0x9fd8ff, transparent: true, opacity: .12, depthWrite: false})); gl.position.set(0, .118, .1); g.add(gl);
        const ret = new THREE.Mesh(new THREE.RingGeometry(.007, .009, 20), glow(0xff3030, 3)); ret.position.set(0, .118, .095); ret.rotation.y = Math.PI; g.add(ret); const dot = new THREE.Mesh(new THREE.CircleGeometry(.0018, 8), glow(0xff3030, 3)); dot.position.set(0, .118, .094); dot.rotation.y = Math.PI; g.add(dot); sightY = .118; }
      if (P.sight === "red") { cyl(g, .022, .022, .08, poly, 0, .092, .08, 16).rotation.x = Math.PI / 2; const dot = new THREE.Mesh(new THREE.CircleGeometry(.003, 8), glow(0xff2a2a, 3)); dot.position.set(0, .092, .04); dot.rotation.y = Math.PI; g.add(dot); sightY = .092; }
      if (P.sight === "iron") { box(g, .006, .03, .006, metal, 0, .072, mz - .05); box(g, .03, .02, .01, metal, 0, .07, -.05); sightY = .08; }
      if (P.fg) box(g, .028, .075, .03, poly, 0, -.075, front + P.hg * .55);
      if (P.bipod) for (const x2 of [-.025, .025]) box(g, .008, .008, .2, metal, x2, -.04, front + P.hg - .05);
      g.userData.grip = new THREE.Vector3(0, -.1, -.06); g.userData.fore = new THREE.Vector3(0, -.045, front + P.hg * .55); }
    else if (W.small) { box(g, .036, .045, W.len, metal, 0, .03, W.len / 2 - .08); box(g, .032, .03, W.len * .85, poly, 0, -.005, W.len / 2 - .1); const gr = box(g, .032, .1, .05, poly, 0, -.06, -.06); gr.rotation.x = .25;
      if (W.id === "hand") { cyl(g, .028, .028, .06, metal, 0, .02, .02, 10).rotation.x = Math.PI / 2; cyl(g, .012, .012, .16, metal, 0, .035, .2, 10).rotation.x = Math.PI / 2; } box(g, .004, .012, .006, metal, 0, .058, W.len - .1); box(g, .02, .01, .006, metal, 0, .056, -.06);
      mz = W.len + .02; sightY = .06; g.userData.grip = new THREE.Vector3(0, -.06, -.05); g.userData.fore = null; }
    else if (W.id === "rpg") { cyl(g, .065, .065, W.len, S(0x4b5320, {roughness: .7}), 0, .03, W.len / 2 - .25, 16).rotation.x = Math.PI / 2; cyl(g, .085, .065, .12, poly, 0, .03, W.len - .3, 16).rotation.x = Math.PI / 2;
      box(g, .035, .11, .05, poly, 0, -.07, .05); box(g, .035, .1, .05, poly, 0, -.07, .3); box(g, .04, .05, .1, metal, -.07, .1, .25); sightY = .1;
      const rk = new THREE.Mesh(new THREE.ConeGeometry(.07, .22, 12), S(0x6b6b5a, {metalness: .5})); rk.rotation.x = Math.PI / 2; rk.position.set(0, .03, W.len - .14); g.add(rk); g.userData.loaded = rk; mz = W.len - .05;
      g.userData.grip = new THREE.Vector3(0, -.1, .05); g.userData.fore = new THREE.Vector3(0, -.1, .3); }
    else if (W.id === "mini") { box(g, .18, .18, .34, poly, 0, -.02, .05); barrel = new THREE.Group(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; cyl(barrel, .018, .018, W.len, metal, Math.cos(a) * .05, Math.sin(a) * .05, 0, 6).rotation.x = Math.PI / 2; }
      cyl(barrel, .085, .085, .04, poly, 0, 0, W.len / 2 - .05, 14).rotation.x = Math.PI / 2; barrel.position.set(0, 0, W.len / 2 + .2); g.add(barrel); box(g, .12, .18, .14, S(0x3a3d2c), -.15, -.04, .02); box(g, .03, .12, .05, poly, 0, .14, -.05); mz = W.len + .22; sightY = .2;
      g.userData.grip = new THREE.Vector3(0, -.11, -.08); g.userData.fore = new THREE.Vector3(0, .14, -.05); }
    const flash = new THREE.Sprite(new THREE.SpriteMaterial({map: flashTex(), color: 0xffd28a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false})); flash.scale.setScalar(W.id === "rpg" || W.id === "sg" ? .7 : .42); flash.position.set(0, .005, mz + .04); flash.visible = false; g.add(flash);
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    g.userData = Object.assign(g.userData, {flash, barrel, muzzle: new THREE.Vector3(0, .005, mz), sightY}); return g; }
  function bladeModel(W) { const g = new THREE.Group(), edge = glow(W.col, 2.2), steel = S(0xdfe6ee, {metalness: .75, roughness: .2}), grip = S(0x1d1f26, {roughness: .7}), gold = S(0xffc83d, {metalness: .7, roughness: .3});
    if (W.id === "axe") { cyl(g, .03, .03, W.len, S(0x5a3d22, {roughness: .8}), 0, W.len / 2 - .2, 0, 8); const head = box(g, .36, .26, .04, steel, .14, W.len - .28, 0); box(g, .02, .26, .05, edge, .32, W.len - .28, 0); box(g, .12, .08, .06, gold, -.06, W.len - .28, 0); }
    else if (W.id === "spear") { cyl(g, .025, .025, W.len, S(0x5a3d22, {roughness: .8}), 0, W.len / 2 - .3, 0, 8); const tip = new THREE.Mesh(new THREE.ConeGeometry(.06, .34, 4), steel); tip.position.y = W.len - .12; g.add(tip); box(g, .14, .03, .03, gold, 0, W.len - .3, 0); box(g, .012, .3, .012, edge, .045, W.len - .12, 0); }
    else { const bw = W.id === "great" ? .14 : W.id === "dagger" ? .06 : .07; cyl(g, .028, .028, .22, grip, 0, -.02, 0, 8); box(g, W.id === "great" ? .36 : .2, .04, .06, gold, 0, .1, 0);
      const bl = box(g, bw, W.len, .022, steel, 0, .12 + W.len / 2, 0); box(g, .014, W.len * .92, .026, edge, bw / 2, .12 + W.len / 2, 0); const tip = new THREE.Mesh(new THREE.ConeGeometry(bw / 1.6, .12, 4), steel); tip.scale.z = .3; tip.position.y = .12 + W.len + .06; g.add(tip); }
    g.userData.tip = new THREE.Vector3(0, W.len, 0); return g; }

  /* ---------- fighters ---------- */
  function fighter(isBot) {
    const W = isBot ? (blades() ? BLADES[pick(Object.keys(BLADES))] : WEAPONS[pick(D().guns)]) : (blades() ? BLADES[opts.blade] : WEAPONS[opts.weapon]);
    const look = isBot ? [0xc62828, 0x222831, 0xf1c27d, 0x1e1e1e] : [ctx.shirt || 0x1e88e5, 0x2d3a6b, 0x8d5a3b, 0x1e1e1e];
    const real = typeof Avatar !== "undefined" && Avatar && Avatar.soldier;
    const g = real ? Avatar.soldier({team: isBot ? "red" : "blue", mask: isBot, vest: isBot ? 0x4a4a3a : 0x6b6548, helm: isBot ? 0x4f4b3a : 0x6f6a4e}) : ctx.blocky(look[0], look[1], look[2], look[3], isBot ? {seed: 7, style: "spiky", mood: "fierce", hood: true} : ctx.me), u = g.userData; g.scale.setScalar(real ? 1.3 : 1.45); u.posed = true; g.rotation.order = "YXZ";
    let gun = null; u.armR.rotation.order = "YXZ";
    const ring = new THREE.Mesh(new THREE.RingGeometry(.42, .52, 30), new THREE.MeshBasicMaterial({color: isBot ? 0xff4d4d : 0x4fb3ff, transparent: true, opacity: .85, toneMapped: false})); ring.rotation.x = -Math.PI / 2; ring.position.y = .03; g.add(ring);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(.85, 24, 16), new THREE.MeshBasicMaterial({color: isBot ? 0xff6b6b : 0x6bb8ff, transparent: true, opacity: .22, depthWrite: false, toneMapped: false})); dome.position.y = .75; g.add(dome);
    const vest = new THREE.Mesh(typeof Avatar !== "undefined" && Avatar ? Avatar.rbox(.5, .34, .31, .1) : new THREE.BoxGeometry(.5, .34, .31), new THREE.MeshStandardMaterial({color: 0x2f7dff, emissive: 0x1a4fff, emissiveIntensity: .6, metalness: .5, roughness: .25, transparent: true, opacity: .9})); vest.position.y = .76; vest.visible = false; g.add(vest);
    const tag = textSprite(isBot ? "BOT" : "YOU", isBot ? "#ff6b6b" : "#6bb8ff", .32); tag.material.sizeAttenuation = true; tag.material.depthTest = true; tag.position.y = 1.95; g.add(tag);
    const hpBar = new THREE.Group(); const mk = (w, h, c, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: c, depthTest: false, toneMapped: false})); m.position.z = z; m.renderOrder = 9; hpBar.add(m); return m; };
    mk(.9, .16, 0x111111, 0); const fg = mk(.88, .07, 0x39ff88, .001); fg.position.y = -.035; const ag = mk(.88, .05, 0x4fa3ff, .001); ag.position.y = .04; hpBar.position.y = 1.72; g.add(hpBar);
    scene.add(g);
    const e = {g, gun, W, isBot, ammo: {}, swap: 0, g2: null, wT: 2 + rnd() * 2, x: 0, z: 0, yaw: 0, hp: 100, maxHp: 100, armor: 0, mag: W.mag || 0, rel: 0, cd: 0, spin: 0, swingT: 0, swingHit: false, dashT: 0, dashCd: 0, alive: true, resp: 0, prot: 0, kills: 0, deaths: 0, shots: 0, hits: 0, dmg: 0, bloom: 0, ph: 0, flashT: 0, hpBar, fg, ag, dome, vest,
      ai: {path: [], rep: 0, sdir: 1, st: 0, seen: 0, err: 0, errT: 0, burst: 0, pause: 0, cover: 0, aimYaw: 0}};
    attachWeapon(e); return e;
  }
  function attachWeapon(e) { const u = e.g.userData, W = e.W; for (const o of [e.gun, e.g2]) if (o && o.parent) o.parent.remove(o); e.g2 = null;
    if (W.melee) { e.gun = bladeModel(W); const hand = u.elbowR || u.armR; e.gun.position.set(0, hand === u.armR ? -.42 : (u.handY || -.22), .02); e.gun.rotation.x = .9; hand.add(e.gun);
      if (W.id === "dagger") { e.g2 = bladeModel(W); e.g2.position.copy(e.gun.position); e.g2.rotation.x = .9; (u.elbowL || u.armL).add(e.g2); } }
    else { e.gun = gunModel(W); const gp = u.gunPos || [.08, .86, .12]; e.gun.position.set(gp[0], gp[1] + (W.small ? .04 : 0), gp[2] + (W.small ? .1 : 0)); e.g.add(e.gun); }
    e.gun.traverse(o => { if (o.isMesh) o.castShadow = true; }); }
  function equip(e, id) { const W = blades() ? BLADES[id] : WEAPONS[id]; if (!W || W === e.W) return; if (!e.W.melee) e.ammo[e.W.id] = e.mag;
    e.W = W; e.mag = W.melee ? 0 : (e.ammo[id] != null ? e.ammo[id] : W.mag); e.rel = 0; e.spin = 0; e.swingT = 0; e.cd = 0; e.swap = .35; attachWeapon(e);
    if (!e.isBot) { buildVM(); sfx("reload"); slotsHUD(); } }
  function pickSlot(n) { const me = ents[0]; if (!me || stage !== "play") return; const sl = slots()[n - 1]; if (!sl) return; const i = sl.indexOf(me.W.id); equip(me, sl[i >= 0 ? (i + 1) % sl.length : 0]); }
  function cycleWeapon(dir) { const me = ents[0]; if (!me || stage !== "play") return; const flat = [].concat(...slots()), i = flat.indexOf(me.W.id); equip(me, flat[(i + dir + flat.length) % flat.length]); }
  const pick = a => a[Math.floor(rnd() * a.length)];
  function spawn(e, idx) { const [x, z] = SPAWN[idx]; e.x = x + (rnd() - .5) * .6; e.z = z + (rnd() - .5) * 1.2; e.yaw = idx ? -Math.PI / 2 : Math.PI / 2; e.maxHp = e.isBot ? D().hp : 100; e.hp = e.maxHp; e.armor = e.isBot ? D().armor : 0;
    e.ammo = {}; e.mag = e.W.mag || 0; e.rel = 0; e.spin = 0; e.swingT = 0; e.swap = 0; e.alive = true; e.fallT = null; e.g.rotation.x = 0; e.g.position.y = 0; e.prot = 1.6; e.g.visible = !(input.fp && !e.isBot); e.ai.path = []; e.ai.cover = 0; e.ai.coverUsed = false; e.ai.aimYaw = e.yaw; if (!e.isBot) input.pitch = 0; }

  /* ---------- collision, sight, paths ---------- */
  const rects = COVER.map(([x, z, w, d]) => [x - w / 2, z - d / 2, x + w / 2, z + d / 2]), shotRects = COVER.filter(c => c[6] !== "window").map(([x, z, w, d]) => [x - w / 2, z - d / 2, x + w / 2, z + d / 2]);
  // Low cover (waist height): standing players shoot over it; a crouched player right behind it can't be seen or hit, and can't shoot through it either.
  const isLow = c => ["cinder", "sand", "jersey", "car", "crate", "barrel"].includes(c[6]) || (c[6] === "rock" && c[4] < 1.45);
  const tallRects = COVER.filter(c => c[6] !== "window" && !isLow(c)).map(([x, z, w, d]) => [x - w / 2, z - d / 2, x + w / 2, z + d / 2]), lowRects = COVER.filter(isLow).map(([x, z, w, d]) => [x - w / 2, z - d / 2, x + w / 2, z + d / 2]);
  const BEHIND = 1.8;
  const nearLow = (e, r) => lowRects.some(q => e.x > q[0] - (r || 1.2) && e.x < q[2] + (r || 1.2) && e.z > q[1] - (r || 1.2) && e.z < q[3] + (r || 1.2));
  const blockedAt = (x, z, r) => { r = r == null ? R : r; if (x < -HX + r || x > HX - r || z < -HZ + r || z > HZ - r) return true; for (const q of rects) if (x > q[0] - r && x < q[2] + r && z > q[1] - r && z < q[3] + r) return true; return false; };
  function rayRect(ax, az, dx, dz, q) { let t0 = 0, t1 = 1e9; for (const [o, d, lo, hi] of [[ax, dx, q[0], q[2]], [az, dz, q[1], q[3]]]) { if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return Infinity; continue; } let a = (lo - o) / d, b = (hi - o) / d; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return Infinity; } return t0; }
  function rayWall(ax, az, dx, dz, low) { let t = 1e9, n = [0, 0]; for (const q of (low ? tallRects.concat(lowRects.filter(q2 => rayRect(ax, az, dx, dz, q2) < BEHIND)) : tallRects)) { const tt = rayRect(ax, az, dx, dz, q); if (tt < t) { t = tt; const px = ax + dx * tt, pz = az + dz * tt; n = Math.abs(px - q[0]) < 1e-3 ? [-1, 0] : Math.abs(px - q[2]) < 1e-3 ? [1, 0] : Math.abs(pz - q[1]) < 1e-3 ? [0, -1] : [0, 1]; } }
    for (const [lim, d, o, nn] of [[HX, dx, ax, [-1, 0]], [-HX, dx, ax, [1, 0]], [HZ, dz, az, [0, -1]], [-HZ, dz, az, [0, 1]]]) if (d && (lim - o) / d > 0 && (lim - o) / d < t) { t = (lim - o) / d; n = nn; } return [t, n]; }
  const los = (a, b) => { const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz); if (!L) return true; const ux = dx / L, uz = dz / L; for (const q of tallRects) if (rayRect(a.x, a.z, ux, uz, q) < L) return false;
    if (a.crouch || b.crouch) for (const q of lowRects) { const tt = rayRect(a.x, a.z, ux, uz, q); if (tt < L && ((b.crouch && tt > L - BEHIND) || (a.crouch && tt < BEHIND))) return false; } return true; };
  const GC = AW, GR = AD, cellX = i => -HX + .5 + i, cellZ = j => -HZ + .5 + j, cellOf = (x, z) => [Math.max(0, Math.min(GC - 1, Math.floor(x + HX))), Math.max(0, Math.min(GR - 1, Math.floor(z + HZ)))];
  const open = []; for (let j = 0; j < GR; j++) { open.push([]); for (let i = 0; i < GC; i++) open[j].push(!blockedAt(cellX(i), cellZ(j), R + .03)); }
  function bfs(fx, fz, tx, tz) { if (![fx, fz, tx, tz].every(Number.isFinite)) return []; const [si, sj] = cellOf(fx, fz), [ti, tj] = cellOf(tx, tz), K = (i, j) => j * GC + i, prev = new Map([[K(si, sj), -1]]), q = [[si, sj]];
    while (q.length) { const [i, j] = q.shift(); if (i === ti && j === tj) break; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const ni = i + a, nj = j + b; if (ni < 0 || nj < 0 || ni >= GC || nj >= GR || !open[nj][ni] || prev.has(K(ni, nj))) continue; if (a && b && (!open[j][ni] || !open[nj][i])) continue; prev.set(K(ni, nj), K(i, j)); q.push([ni, nj]); } }
    if (!prev.has(K(ti, tj))) return []; const out = []; let k = K(ti, tj); while (k !== -1 && k !== K(si, sj)) { out.unshift([cellX(k % GC), cellZ(Math.floor(k / GC))]); k = prev.get(k); } return out; }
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
    if (kind === "shot") { const n = a.createBufferSource(); n.buffer = noiseBuf; const f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = W.tone * (far ? 1.4 : 2.6); n.connect(f); f.connect(g); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .12); n.start(t); n.stop(t + .14);
      const o = a.createOscillator(); o.frequency.setValueAtTime(W.tone / 6, t); o.frequency.exponentialRampToValueAtTime(40, t + .08); const g2 = a.createGain(); g2.gain.setValueAtTime(vol * .9, t); g2.gain.exponentialRampToValueAtTime(.001, t + .09); o.connect(g2); g2.connect(a.destination); o.start(t); o.stop(t + .1); return; }
    const o = a.createOscillator(); o.type = kind === "oof" ? "square" : "sine"; o.connect(g);
    if (kind === "hit") { o.frequency.value = 1500; g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.001, t + .05); o.start(t); o.stop(t + .06); }
    if (kind === "kill") { o.frequency.setValueAtTime(880, t); o.frequency.setValueAtTime(1320, t + .09); g.gain.setValueAtTime(.08, t); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.start(t); o.stop(t + .32); }
    if (kind === "oof") { o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(110, t + .25); g.gain.setValueAtTime(.06, t); g.gain.exponentialRampToValueAtTime(.001, t + .28); o.start(t); o.stop(t + .3); }
    if (kind === "reload") { o.type = "square"; o.frequency.value = 220; g.gain.setValueAtTime(.03, t); g.gain.setValueAtTime(0, t + .03); g.gain.setValueAtTime(.03, t + .18); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.start(t); o.stop(t + .24); }
    if (kind === "heal") { o.frequency.setValueAtTime(520, t); o.frequency.linearRampToValueAtTime(1040, t + .2); g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.001, t + .25); o.start(t); o.stop(t + .26); } }


  function boom(far) { const a = audio(); if (!a) return; const t = a.currentTime, n = a.createBufferSource(); n.buffer = noiseBuf; n.playbackRate.value = .35; const f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(80, t + .7);
    const g = a.createGain(); g.gain.setValueAtTime(far ? .18 : .32, t); g.gain.exponentialRampToValueAtTime(.001, t + .8); n.connect(f); f.connect(g); g.connect(a.destination); n.start(t); n.stop(t + .85); }
  function whoosh() { const a = audio(); if (!a) return; const t = a.currentTime, n = a.createBufferSource(); n.buffer = noiseBuf; const f = a.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 2; f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(2600, t + .16);
    const g = a.createGain(); g.gain.setValueAtTime(.08, t); g.gain.exponentialRampToValueAtTime(.001, t + .2); n.connect(f); f.connect(g); g.connect(a.destination); n.start(t); n.stop(t + .22); }

  /* ---------- damage ---------- */
  function hurt(att, vic, dmg, pt, col) {
    if (!vic.alive || stage !== "play") return; if (vic.prot > 0) { sparks(pt, 5, 0x8fd3ff); return; }
    dmg = Math.round(dmg); let shown = dmg, absorbed = 0; if (vic.armor > 0) { absorbed = Math.min(vic.armor, dmg); vic.armor -= absorbed; dmg -= absorbed; }
    vic.hp -= dmg; if (att !== vic) { att.hits++; att.dmg += shown; }
    if (!(input.fp && !vic.isBot)) { sparks(pt, 7, absorbed && !dmg ? 0x4fa3ff : vic.g.userData.soldier ? 0x9a1010 : 0xff4d4d); number(pt.clone().setY(1.7), String(shown), absorbed && !dmg ? "#7fc4ff" : att.isBot ? "#ff6b6b" : "#ffffff"); }
    if (!att.isBot && att !== vic) { sfx("hit"); flash(".hitm"); } if (!vic.isBot) { shake = Math.max(shake, Math.min(.45, .1 + shown / 180)); flash(".vig"); }
    if (vic.isBot) { vic.ai.seen = Math.max(vic.ai.seen, .2); vic.ai.hurt = 1.2; }
    if (vic.hp <= 0) kill(att === vic ? ents[vic.isBot ? 0 : 1] : att, vic); }
  function kill(k, v) { v.hp = 0; v.alive = false; v.resp = 2.3; v.deaths++; k.kills++; if (v.g.userData.soldier) { v.fallT = 0; blood(v); } else shatter(v); if (!k.isBot) killPopup(k.kills); sfx(k.isBot ? "oof" : "kill"); crowd.cheer = 1.6;
    feed(`<b style="color:${k.isBot ? "#ff6b6b" : "#6bb8ff"}">${k.isBot ? "BOT" : "YOU"}</b> <span class="wpn">${k.W.name}</span> <b style="color:${v.isBot ? "#ff6b6b" : "#6bb8ff"}">${v.isBot ? "BOT" : "YOU"}</b>`);
    banner(k.isBot ? "ELIMINATED" : "ELIMINATION", k.isBot ? "#ff5a5a" : "#ffd23f"); drawBoard();
    if (k.isBot) { k.ai.home = 2.8; k.ai.homeAt = [4 + rnd() * 8, (rnd() - .5) * 12]; k.ai.path = []; }
    if (k.kills >= FIRST_TO) { stage = "end"; endT = 1.6; } }

  /* ---------- guns ---------- */
  const muzzleOf = e => { if (!e.isBot && input.fp && vm) { vm.updateMatrixWorld(true); return vm.userData.model.localToWorld(vm.userData.model.userData.muzzle.clone()); } e.g.updateMatrixWorld(true); return e.gun.localToWorld(e.gun.userData.muzzle.clone()); };
  function shoot(e) {
    const W = e.W, foe = ents[e.isBot ? 0 : 1]; e.mag--; e.shots++;
    if (W.heatPerShot) { e.heat = (e.heat || 0) + W.heatPerShot; if (e.heat >= 1) { e.heat = 1; e.over = W.cool; e.spin = 0; sfx("reload"); if (!e.isBot) banner("OVERHEATED", "#ff7a3c"); } } e.flashT = .045; const fl = (!e.isBot && input.fp && vm) ? vm.userData.model.userData.flash : e.gun.userData.flash; fl.visible = true; fl.material.rotation = rnd() * 6;
    const mz = muzzleOf(e); fx.light.position.copy(mz); fx.light.intensity = W.rocket ? 5 : 3; sfx("shot", W, e.isBot); if (!W.rocket) shell(e);
    if (!e.isBot) { shake = Math.max(shake, W.rocket ? .25 : W.id === "sg" ? .12 : .025); if (vm) vm.userData.kick = Math.min(.09, (vm.userData.kick || 0) + (W.rocket ? .2 : W.id === "sg" ? .07 : .012 + W.dmg / 2500)); input.kick = Math.min(.09, (input.kick || 0) + (W.rocket ? .06 : .006 + W.dmg / 3000)); if (input.fp) e.yaw += (rnd() - .5) * .004; }
    e.lastShot = performance.now();
    if (W.rocket) { const a = e.yaw + (rnd() - .5) * 2 * W.spread; rocket(e, mz, a); if (e.gun.userData.loaded) e.gun.userData.loaded.visible = e.mag > 0; return; }
    const spr = W.spread * (e.moving ? 1.7 : 1) * (e.crouch ? .7 : 1) * (1 + e.bloom) * (!e.isBot && input.fp && vm ? 1 - .72 * vm.userData.adsK : 1); e.bloom = Math.min(1.2, e.bloom + .12); let total = 0, at = null;
    for (let p = 0; p < (W.pellets || 1); p++) { const a = e.yaw + (rnd() - .5) * 2 * spr, dx = Math.sin(a), dz = Math.cos(a); let [tw] = rayWall(e.x, e.z, dx, dz, e.crouch); let hitT = Infinity;
      if (foe.alive) { const fx2 = foe.x - e.x, fz2 = foe.z - e.z, b = fx2 * dx + fz2 * dz, c = fx2 * fx2 + fz2 * fz2 - .44 * .44, disc = b * b - c; if (disc >= 0 && b > 0) hitT = b - Math.sqrt(disc);
        if (foe.crouch && hitT < tw) for (const q of lowRects) { const tt = rayRect(e.x, e.z, dx, dz, q); if (tt < hitT && tt > hitT - BEHIND) tw = Math.min(tw, tt); } }
      const L = Math.min(tw, hitT), end = new THREE.Vector3(e.x + dx * L, mz.y - .05 + (rnd() - .5) * .15, e.z + dz * L); tracer(mz, end);
      if (hitT < tw) { const fall = W.falloff ? (hitT > W.falloff * 1.7 ? .2 : hitT > W.falloff ? .45 : 1) : (hitT > 12 ? .75 : 1); total += W.dmg * fall * (.92 + rnd() * .16); at = end; } else if (p < 3) sparks(end, 3); }
    if (total > 0) hurt(e, foe, total, at); }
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
    if (!held) { if (e.cd < 0) e.cd = 0; return; } e.prot = 0; if (e.W.spin && e.spin < 1) return;
    let n = 0; while (e.cd <= 0 && e.mag > 0 && n++ < 3) { shoot(e); e.cd += 1 / e.W.rate; if (stage !== "play") return; } }
  function reload(e) { if (!e.W.melee && e.rel <= 0 && e.mag < e.W.mag) { e.rel = e.W.reload; sfx("reload"); } }

  /* ---------- rockets and explosions ---------- */
  const rocketGeo = new THREE.CylinderGeometry(.06, .06, .42, 10); rocketGeo.rotateX(Math.PI / 2);
  function rocket(e, from, a) { const g = new THREE.Group(); g.add(new THREE.Mesh(rocketGeo, S(0x9aa3ad, {metalness: .6, roughness: .3}))); const nose = new THREE.Mesh(new THREE.ConeGeometry(.06, .16, 10), S(0xd63031)); nose.rotation.x = Math.PI / 2; nose.position.z = .29; g.add(nose);
    const tail = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), glow(0xffb347, 3)); tail.position.z = -.25; g.add(tail); const pl = new THREE.PointLight(0xff9a3c, 2.5, 4, 2); pl.position.z = -.3; g.add(pl);
    g.position.copy(from); g.rotation.y = a; scene.add(g); rockets.push({g, e, a, v: 21, life: 3, age: 0, puffT: 0}); }
  function puff(p, big) { const s = puffs.find(x => x.life <= 0) || (puffs.length < 160 ? (() => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: smokeTex(), color: 0xcfd3da, transparent: true, depthWrite: false})); scene.add(sp); const o = {s: sp, life: 0, v: new THREE.Vector3()}; puffs.push(o); return o; })() : puffs[0]);
    s.s.position.copy(p); s.s.scale.setScalar(big ? .8 : .3); s.s.material.opacity = big ? .8 : .6; s.s.material.color.setHex(big ? 0x6b6b70 : 0xcfd3da); s.s.visible = true; s.life = s.max = big ? 1.4 : .7; s.big = big; s.v.set((rnd() - .5) * (big ? 2 : .3), big ? 1 + rnd() : .3, (rnd() - .5) * (big ? 2 : .3)); }
  let _smoke; function smokeTex() { return _smoke || (_smoke = tex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, "rgba(255,255,255,.9)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); })); }
  function explode(p, owner) { const W = owner.W; boom(owner.isBot && Math.hypot(p.x - ents[0].x, p.z - ents[0].z) > 8);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({color: 0xffc06a, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false})); ball.material.color.multiplyScalar(2.5); ball.position.copy(p); ball.scale.setScalar(.2); scene.add(ball);
    const ring = new THREE.Mesh(new THREE.RingGeometry(.6, 1, 32), new THREE.MeshBasicMaterial({color: 0xffe0a0, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide})); ring.rotation.x = -Math.PI / 2; ring.position.set(p.x, .06, p.z); scene.add(ring);
    booms.push({ball, ring, t: 0}); fx.light.position.copy(p); fx.light.intensity = 14; fx.light.distance = 12; sparks(p, 30, 0xffa94d); for (let i = 0; i < 10; i++) puff(p.clone().add(new THREE.Vector3((rnd() - .5) * 1.2, rnd() * .6, (rnd() - .5) * 1.2)), true);
    const sc = new THREE.Mesh(new THREE.CircleGeometry(1.1, 24), new THREE.MeshBasicMaterial({color: 0x111111, transparent: true, opacity: .55, depthWrite: false})); sc.rotation.x = -Math.PI / 2; sc.position.set(p.x, .012, p.z); scene.add(sc); scorch.push({m: sc, life: 7});
    const dp = Math.hypot(p.x - ents[0].x, p.z - ents[0].z); shake = Math.max(shake, Math.max(0, .55 - dp * .05));
    for (const e of ents) { if (!e.alive) continue; const d = Math.hypot(e.x - p.x, e.z - p.z); if (d > W.splash) continue; let dmg = W.dmg * (.25 + .75 * (1 - d / W.splash)); if (!los({x: p.x, z: p.z}, e)) dmg *= .35; if (e === owner) dmg *= .5;
      hurt(owner, e, dmg, new THREE.Vector3(e.x, 1, e.z)); if (e.alive) { const k = .9 * (1 - d / W.splash), nx = (e.x - p.x) / (d || 1), nz = (e.z - p.z) / (d || 1); move(e, nx, nz, k * 12, .05); } } }
  function stepRockets(dt) {
    rockets = rockets.filter(r => { r.age += dt; r.life -= dt; const dx = Math.sin(r.a), dz = Math.cos(r.a), steps = 4; let hit = null;
      for (let i = 0; i < steps && !hit; i++) { r.g.position.x += dx * r.v * dt / steps; r.g.position.z += dz * r.v * dt / steps; const x = r.g.position.x, z = r.g.position.z;
        if (blockedAt(x, z, .06)) hit = r.g.position.clone(); for (const e of ents) if (e.alive && (e !== r.e || r.age > .25) && Math.hypot(e.x - x, e.z - z) < .55) hit = r.g.position.clone(); }
      r.puffT -= dt; if (r.puffT <= 0) { puff(r.g.position.clone().add(new THREE.Vector3(-dx * .3, 0, -dz * .3))); r.puffT = .025; }
      if (hit || r.life <= 0) { scene.remove(r.g); explode(hit || r.g.position.clone(), r.e); return false; } return true; });
    for (const s of puffs) if (s.life > 0) { s.life -= dt; s.s.position.addScaledVector(s.v, dt); const k = 1 - s.life / s.max; s.s.scale.setScalar((s.big ? .8 : .3) + k * (s.big ? 2.2 : .9)); s.s.material.opacity = (s.big ? .8 : .55) * (1 - k); if (s.life <= 0) s.s.visible = false; }
    booms = booms.filter(b => { b.t += dt; const k = b.t / .35; b.ball.scale.setScalar(.2 + k * 3.2); b.ball.material.opacity = Math.max(0, 1 - k); b.ring.scale.setScalar(.5 + k * 4); b.ring.material.opacity = Math.max(0, 1 - k);
      if (k >= 1) { scene.remove(b.ball); scene.remove(b.ring); return false; } return true; });
    scorch = scorch.filter(s => { s.life -= dt; s.m.material.opacity = Math.min(.55, s.life / 3); if (s.life <= 0) { scene.remove(s.m); return false; } return true; });
    if (fx.light.distance > 6) fx.light.distance = Math.max(6, fx.light.distance - dt * 20); }

  /* ---------- blades ---------- */
  let trail = null;
  function swing(e, held, dt) {
    e.dashCd = Math.max(0, e.dashCd - dt);
    if (e.swingT > 0) { e.swingT -= dt; const p = 1 - e.swingT / e.W.swing;
      if (p >= .38 && !e.swingHit) { e.swingHit = true; const foe = ents[e.isBot ? 0 : 1];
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
    const ai = b.ai, Dd = D(), see = p.alive && los(b, p), dist = Math.hypot(p.x - b.x, p.z - b.z);
    b.wT -= dt; if (b.wT <= 0 && b.swap <= 0 && b.swingT <= 0) { b.wT = 2.5 + rnd() * 2.5; let pool;
      if (blades()) pool = dist > 3 ? ["spear", "katana", "axe"] : dist < 1.7 ? ["dagger", "katana"] : ["katana", "axe", "great"];
      else { const ok = Dd.guns; pool = (dist < 5 ? ["sg", "smg", "pistol"] : dist < 11 ? ["ar", "mini", "smg", "hand"] : ["lmg", "rpg", "ar", "hand"]).filter(id => ok.includes(id)); if (!pool.length) pool = ok; }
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
    else { goal = [p.x, p.z]; if (!see && b.mag < W.mag * .35) reload(b); }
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
.ov-arena .back{position:absolute;top:10px;left:10px}.ov-arena .mute{position:absolute;top:10px;left:128px}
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
.ov-arena.ads .xh{display:none!important}.ov-arena .kp{position:absolute;left:50%;bottom:24%;transform:translateX(-50%);text-align:center;opacity:0}.ov-arena .kp.go{animation:kp 1.8s}.ov-arena .kpn{display:inline-block;border:2px solid #ffd23f;color:#ffd23f;font:800 20px "Helvetica Neue",Arial;letter-spacing:2px;padding:4px 14px;background:rgba(0,0,0,.35)}
.ov-arena .kpx{margin-top:6px;font:700 13px "Helvetica Neue",Arial;letter-spacing:1px;color:#ffd23f;text-shadow:0 1px 3px #000}.ov-arena .kpx b{margin-left:8px;color:#fff}@keyframes kp{0%{opacity:0;transform:translateX(-50%) scale(1.3)}12%{opacity:1;transform:translateX(-50%) scale(1)}80%{opacity:1}100%{opacity:0}}
.ov-arena .intro{position:absolute;inset:0;background:#000;display:none;align-items:center;justify-content:center;pointer-events:auto;cursor:pointer;z-index:30}.ov-arena .intro.on{display:flex}.ov-arena .ic{position:absolute;text-align:center;opacity:0}
@keyframes ic1{0%{opacity:0;transform:scale(.96)}12%{opacity:1;transform:scale(1)}45%{opacity:1}55%{opacity:0}100%{opacity:0}}@keyframes ic2{0%,52%{opacity:0}62%{opacity:1}92%{opacity:1}100%{opacity:0}}
.ov-arena .st1{font:900 34px "Arial Black",Arial;letter-spacing:4px;margin-top:10px}.ov-arena .st2{font:600 13px "Helvetica Neue",Arial;color:#ffd23f;margin-top:6px;letter-spacing:6px}.ov-arena .st3{font:600 12px "Helvetica Neue",Arial;letter-spacing:6px;color:#bbb}.ov-arena .st4{font:300 44px "Helvetica Neue",Arial;margin:8px 0}.ov-arena .st5{font:600 11px "Helvetica Neue",Arial;letter-spacing:4px;color:#ffd23f}
.ov-arena .skip{position:absolute;bottom:18px;right:22px;font:500 11px "Helvetica Neue",Arial;color:#777;letter-spacing:1px}.ov-arena .stance{position:absolute;left:18px;bottom:66px;font:700 11px "Helvetica Neue",Arial;letter-spacing:3px;color:#e8dcc4;text-shadow:0 1px 3px #000;display:none}.ov-arena.crouched .stance{display:block}
.ov-arena .tduck{position:absolute;right:92px;bottom:180px;width:62px;height:62px;border-radius:50%;background:rgba(0,0,0,.45);border:2px solid #fff;color:#fff;font:800 11px Arial;display:none;pointer-events:auto;touch-action:none}.ov-arena.touch .tduck{display:block}
.ov-arena .tads{position:absolute;right:20px;bottom:180px;width:62px;height:62px;border-radius:50%;background:rgba(0,0,0,.45);border:2px solid #fff;color:#fff;font:800 12px Arial;display:none;pointer-events:auto;touch-action:none}.ov-arena.touch .tads{display:block}.ov-arena .ttl{cursor:default;pointer-events:auto}@media(max-width:640px){.ov-arena .wps.g6{grid-template-columns:repeat(2,1fr)}.ov-arena .timers{bottom:44px}.ov-arena .cam{top:52px;right:10px}}`;
  function attach(host) {
    if (!document.getElementById("arena-css")) { const st = document.createElement("style"); st.id = "arena-css"; document.head.appendChild(st); } document.getElementById("arena-css").textContent = css;
    overlay = document.createElement("div"); overlay.className = "ov-arena" + (input.touch ? " touch" : "") + (input.fp ? " fp" : ""); host.appendChild(overlay);
    overlay.innerHTML = `<div class="vig"></div><div class="grain"></div><canvas class="mm" width="170" height="170"></canvas><div class="kp"></div><div class="intro"></div><div class="xh"></div><div class="hitm"></div><div class="ban"></div><div class="feed"></div>
      <div class="score"><span class="bl">YOU <b class="k0">0</b></span><small class="rnd">ROUND 1 · FIRST TO ${FIRST_TO}</small><span class="rd"><b class="k1">0</b> BOT</span></div>
      <div class="hp"><i class="ar"><em style="width:0"></em></i><b class="hpn">100</b><i class="hpi"><em style="width:100%"></em></i></div><div class="ammo"><small class="wn"></small><b class="am"></b><div class="rel"><em style="width:0"></em></div></div>
      <div class="timers"></div><div class="slots"></div><div class="help"></div>
      <div class="joy"><i></i></div><button class="tfire">FIRE</button><button class="trel">R</button><button class="tads">AIM</button><button class="tduck">DUCK</button><div class="stance">CROUCHED</div>
      <button class="ab x back" data-a="city" title="Leave (L)">← City (L)</button><button class="ab x mute" data-a="mute">${opts.mute ? "Sound off" : "Sound on"}</button><button class="ab x cam" data-a="cam" title="First person (V)">${input.fp ? "3rd person" : "1st person"}</button><div class="menuwrap"></div>`;
    overlay.addEventListener("click", onClick); bindTouchButtons(); renderMenu(); helpText();
  }
  function slotsHUD() { const el = overlay && overlay.querySelector(".slots"); if (!el) return; const me = ents[0], cur = me ? me.W.id : null, list = blades() ? BLADES : WEAPONS;
    el.innerHTML = slots().map((sl, i) => { const on = sl.includes(cur), id = on ? cur : sl[0]; return `<button class="sl ${on ? "on" : ""}" data-slot="${i + 1}"><b>${i + 1}</b>${list[id].name.split(" ").slice(-1)[0]}${sl.length > 1 ? `<i>${sl.indexOf(id) + 1}/${sl.length}</i>` : ""}</button>`; }).join(""); el.style.display = stage === "play" ? "" : "none"; }
  function helpText() { if (!overlay) return; overlay.querySelector(".help").textContent = (input.fp ? "WASD move · mouse / ← → turn" : "WASD move · mouse aim") + " · C crouch · 1–5 weapons" + (blades() ? " · click slash · Space dash" : " · click fire · right-click aim · R reload") + " · Shift sprint · V first person · F full screen · Esc pause · L leave";
    overlay.querySelector(".tfire").textContent = blades() ? "SLASH" : "FIRE"; overlay.querySelector(".trel").textContent = blades() ? "DASH" : "R"; overlay.classList.toggle("fp", input.fp); const c = overlay.querySelector(".cam"); if (c) c.textContent = input.fp ? "3rd person" : "1st person"; }
  function renderMenu() { if (!overlay) return; slotsHUD(); const mw = overlay.querySelector(".menuwrap"); if (stage === "play") { mw.innerHTML = ""; return; }
    const list = blades() ? Object.values(BLADES) : Object.values(WEAPONS), sel = blades() ? opts.blade : opts.weapon;
    const wp = list.map(W => `<button class="wp ${sel === W.id ? "on" : ""}" data-w="${W.id}">${W.name}<small><span class="st">${W.melee ? `<span>Damage</span><span>${W.dmg}</span><span>Swing</span><span>${W.swing}s</span><span>Reach</span><span>${W.range}</span><span>Speed</span><span>${W.speed}</span>` : `<span>Fire rate</span><span>${W.rate}/s</span><span>Damage</span><span>${W.dmg}${W.pellets ? "×" + W.pellets : ""}${W.splash ? " blast" : ""}</span><span>Mag</span><span>${W.heatPerShot ? "heat" : W.mag}</span><span>Speed</span><span>${W.speed}</span>`}</span></small></button>`).join("");
    const df = Object.entries(DIFF).map(([k, v]) => `<button class="ab ${opts.diff === k ? "on" : "x"} ${k === "nightmare" ? "nm" : ""}" data-d="${k}">${v.label}</button>`).join("");
    const modeTag = blades() ? `<span class="mode bl">BLADES</span>` : `<span class="mode">GUNS</span>`;
    let head = `<h2 class="ttl">1V1 ARENA${modeTag}</h2>${round > 1 ? `<div class="sub">Round ${round} · ${D().label}</div>` : ""}<div class="sub">You against a bot, first to ${FIRST_TO}. Medkits every 30 s, super armour drops from the sky every 40 s. Record: ${opts.w} won · ${opts.l} lost.${blades() ? " Blades: click to slash, Space to dash. Triple-tap S for guns." : ""}</div>`;
    if (stage === "over") { const me = ents[0], bt = ents[1], won = me.kills > bt.kills, acc = me.shots ? Math.round(me.hits / me.shots * 100) : 0;
      head = `<h2 class="ttl" style="color:${won ? "#ffd23f" : "#ff6b6b"}">${won ? "VICTORY" : "DEFEAT"}${modeTag}</h2><div class="sub">Round ${round}: ${me.kills} – ${bt.kills} against the ${D().label.toLowerCase()} bot · ${me.W.melee ? "" : "accuracy " + acc + "% · "}damage ${me.dmg} · ${Math.round(time)}s. Record: ${opts.w} won · ${opts.l} lost.</div>`; }
    if (stage === "pause") head = `<h2 class="ttl">PAUSED${modeTag}</h2><div class="sub">You ${ents[0].kills} – ${ents[1].kills} Bot</div>`;
    mw.innerHTML = `<div class="menu"><div class="card">${head}<b>${blades() ? "Start with" : "Start with"}</b> <span class="small" style="font:600 12px -apple-system,Arial;color:#b8c0d4">· in the match, 1–5 switch (same number again = second gun in that slot), or scroll</span><div class="wps ${list.length > 4 ? "g6" : "g4"}">${wp}</div><b>Bot</b><div class="row dfs">${df}</div>
      <div class="row" style="margin-top:12px">${btns()}<button class="ab x" data-a="city">← Back to city</button></div>
      <div class="note">No XP or coins in here. XP only comes from real work.</div></div></div>`; }
  function btns() { const won = stage === "over" && ents[0] && ents[0].kills > ents[1].kills, nd = nextDiffLabel();
    if (stage === "pause") return `<button class="ab g" data-a="resume">Resume</button><button class="ab x" data-a="restart">Restart round</button>`;
    if (stage === "over" && won) return `<button class="ab g" data-a="next">Next round ▶ <small>(${nd})</small></button>`;
    if (stage === "over") return `<button class="ab g" data-a="restart">Rematch</button><button class="ab" data-a="next">Next round ▶ <small>(${nd})</small></button>`;
    return `<button class="ab g" data-a="start">Start match</button>`; }
  function nextDiffLabel() { const ks = Object.keys(DIFF), i = ks.indexOf(opts.diff); return i < ks.length - 1 ? DIFF[ks[i + 1]].label : "Nightmare +" + (plus + 1); }
  function nextRound() { const ks = Object.keys(DIFF), i = ks.indexOf(opts.diff); if (i < ks.length - 1) opts.diff = ks[i + 1]; else plus++; round++; saveOpts(); startMatch(); }
  function toggleMode() { opts.mode = blades() ? "guns" : "blades"; for (const e of ents) scene.remove(e.g); ents = []; stage = "menu"; renderMenu(); helpText(); drawBoard(); banner(blades() ? "BLADES MODE" : "GUNS MODE", blades() ? "#ff4fa3" : "#ffd23f"); sfx("kill"); }
  function onClick(e) { if (introT > 0 && e.target.closest(".intro")) { endIntro(); return; } const sb = e.target.closest("[data-slot]"); if (sb) { e.stopPropagation(); pickSlot(+sb.dataset.slot); return; } const t = e.target.closest("[data-a],[data-w],[data-d],.ttl"); if (!t) return; e.stopPropagation(); audio();
    if (t.classList.contains("ttl")) { const now = performance.now(); titleTaps = titleTaps.filter(x => now - x < 800); titleTaps.push(now); if (titleTaps.length >= 3) { titleTaps = []; toggleMode(); } return; }
    if (t.dataset.w) { if (blades()) opts.blade = t.dataset.w; else opts.weapon = t.dataset.w; saveOpts(); renderMenu(); return; } if (t.dataset.d) { opts.diff = t.dataset.d; plus = 0; saveOpts(); drawBoard(); renderMenu(); return; }
    const a = t.dataset.a; if (a === "city") { ctx.exit(); return; } if (a === "mute") { opts.mute = !opts.mute; saveOpts(); t.textContent = opts.mute ? "Sound off" : "Sound on"; return; } if (a === "cam") { setFP(!input.fp); return; }
    if (a === "start") { round = 1; plus = 0; startMatch(); } if (a === "restart") startMatch(); if (a === "next") nextRound(); if (a === "resume") { stage = "play"; renderMenu(); } }
  function startMatch() { for (const e of ents) scene.remove(e.g); ents = [fighter(false), fighter(true)]; spawn(ents[0], 0); spawn(ents[1], 1); time = 0; clearDrop(); medT = 10; dropT = 20; meds.forEach(m => m.visible = false);
    for (const r of rockets) scene.remove(r.g); rockets = []; buildVM(); stage = "play"; drawBoard(); renderMenu(); slotsHUD(); intro(); }
  function feed(html) { const f = overlay && overlay.querySelector(".feed"); if (!f) return; const d = document.createElement("div"); d.innerHTML = html; f.prepend(d); while (f.children.length > 5) f.lastChild.remove(); }
  function banner(txt, col) { const b = overlay && overlay.querySelector(".ban"); if (!b) return; b.textContent = txt; b.style.color = col; b.classList.remove("go"); void b.offsetWidth; b.classList.add("go"); }
  function flash(sel) { const el = overlay && overlay.querySelector(sel); if (!el) return; el.classList.add("go"); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("go"), sel === ".vig" ? 90 : 70); }
  function hudTick() { if (!overlay || !ents.length) return; const me = ents[0], q = s => overlay.querySelector(s);
    q(".rnd").textContent = `ROUND ${round} · ${D().label.toUpperCase()}`; q(".k0").textContent = ents[0].kills; q(".k1").textContent = ents[1].kills; q(".hpn").textContent = Math.max(0, Math.ceil(me.hp)) + (me.armor > 0 ? "  +" + Math.ceil(me.armor) : ""); const em = q(".hpi em"); em.style.width = Math.max(0, me.hp) + "%"; em.style.background = me.hp > 50 ? "" : me.hp > 25 ? "linear-gradient(#ffe066,#f5a623)" : "linear-gradient(#ff8a8a,#e03c31)";
    q(".ar em").style.width = me.armor + "%"; q(".wn").textContent = me.W.name;
    if (me.W.melee) { q(".am").textContent = me.dashCd > 0 ? "DASH " + me.dashCd.toFixed(1) + "s" : "DASH READY"; q(".rel em").style.width = Math.round((1 - me.dashCd / 1.6) * 100) + "%"; }
    else if (me.W.heatPerShot) { q(".am").textContent = me.over > 0 ? `COOLING ${me.over.toFixed(1)}s` : `HEAT ${Math.round((me.heat || 0) * 100)}%`; q(".rel em").style.width = Math.round((me.heat || 0) * 100) + "%"; q(".rel em").style.background = me.heat > .75 || me.over > 0 ? "#ff6a2a" : ""; }
    else { q(".am").textContent = me.rel > 0 ? "RELOADING" : me.W.spin && me.spin < 1 && (input.fire || input.tfire) ? "SPINNING UP" : `${me.mag} / 60`; q(".rel em").style.width = me.rel > 0 ? Math.round((1 - me.rel / me.W.reload) * 100) + "%" : "0"; }
    const any = meds.some(m => m.visible); q(".timers").textContent = (any ? "Medkits on the field" : `Medkits in ${Math.ceil(medT)}s`) + " · " + (drop ? (drop.landed ? "Armour on the field" : "Armour dropping") : `Armour drop in ${Math.ceil(dropT)}s`);
    if (input.mouse && !input.touch && !input.fp) { const xh = q(".xh"), hm = q(".hitm"); xh.style.display = stage === "play" ? "block" : "none"; xh.style.left = hm.style.left = input.mouse.px + "px"; xh.style.top = hm.style.top = input.mouse.py + "px"; } }

  function heatFx(e, dt) { const m = (!e.isBot && input.fp && vm ? vm.userData.model : e.gun).userData.barrel; if (m) m.traverse(o => { if (o.isMesh && o.material && o.material.emissive) { if (!o.material._hot) { o.material = o.material.clone(); o.material._hot = true; } o.material.emissive.setRGB(e.heat * 1.4, e.heat * .35, 0); } });
    if (rnd() < dt * 10) { const p = muzzleOf(e); puff(p.add(new THREE.Vector3(0, .05, 0))); } }
  /* ---------- blood, kill popups, minimap, studio intro ---------- */
  function blood(v) { sparks(new THREE.Vector3(v.x, 1.1, v.z), 14, 0x8a0f0f); const m = new THREE.Mesh(new THREE.CircleGeometry(.55 + rnd() * .3, 18), new THREE.MeshBasicMaterial({color: 0x4a0606, transparent: true, opacity: .7, depthWrite: false}));
    m.rotation.x = -Math.PI / 2; m.position.set(v.x - Math.sin(v.yaw) * .9, .013, v.z - Math.cos(v.yaw) * .9); scene.add(m); scorch.push({m, life: 8}); }
  const ord = n => n + (["th", "st", "nd", "rd"][(n % 100 - 20) % 10] || ["th", "st", "nd", "rd"][n % 100] || "th");
  function killPopup(n) { const el = overlay && overlay.querySelector(".kp"); if (!el) return; el.innerHTML = `<div class="kpn">${ord(n).toUpperCase()} KILL</div><div class="kpx">ENEMY KILLED <b>100</b></div>`; el.classList.remove("go"); void el.offsetWidth; el.classList.add("go"); }
  let mmT = 0; function minimap() { const c = overlay && overlay.querySelector(".mm"); if (!c || !ents.length) return; const g = c.getContext("2d"), W2 = c.width, me = ents[0], bot = ents[1], sc = 4.2;
    g.clearRect(0, 0, W2, W2); g.save(); g.beginPath(); g.arc(W2 / 2, W2 / 2, W2 / 2 - 2, 0, 7); g.clip(); g.fillStyle = "rgba(20,18,14,.55)"; g.fillRect(0, 0, W2, W2);
    g.translate(W2 / 2, W2 / 2); g.rotate(me.yaw + Math.PI); g.scale(-1, 1);
    g.fillStyle = "rgba(230,210,170,.55)"; for (const q of shotRects) g.fillRect((q[0] - me.x) * sc, (q[1] - me.z) * sc, (q[2] - q[0]) * sc, (q[3] - q[1]) * sc);
    g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 2; g.strokeRect((-HX - me.x) * sc, (-HZ - me.z) * sc, AW * sc, AD * sc);
    for (const m of meds) if (m.visible) { g.fillStyle = "#5dff9b"; g.fillRect((m.position.x - me.x) * sc - 3, (m.position.z - me.z) * sc - 3, 6, 6); }
    if (drop) { g.fillStyle = "#7fc4ff"; g.beginPath(); g.arc((drop.x - me.x) * sc, (drop.z - me.z) * sc, 4, 0, 7); g.fill(); }
    if (bot && bot.alive && (los(me, bot) || performance.now() - (bot.lastShot || 0) < 1500)) { g.fillStyle = "#ff3b30"; g.beginPath(); g.arc((bot.x - me.x) * sc, (bot.z - me.z) * sc, 5, 0, 7); g.fill(); }
    g.restore(); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(W2 / 2, W2 / 2 - 8); g.lineTo(W2 / 2 - 6, W2 / 2 + 6); g.lineTo(W2 / 2 + 6, W2 / 2 + 6); g.fill();
    g.strokeStyle = "rgba(255,255,255,.18)"; g.beginPath(); g.moveTo(W2 / 2, W2 / 2); g.lineTo(W2 / 2 - W2 * .35, W2 * .08); g.moveTo(W2 / 2, W2 / 2); g.lineTo(W2 / 2 + W2 * .35, W2 * .08); g.stroke(); }
  let introT = 0, introAt = 0; function intro() { const el = overlay && overlay.querySelector(".intro"); if (!el) return; introT = 3.6; introAt = performance.now(); el.className = "intro on";
    el.innerHTML = `<div class="ic c1"><div class="logo"><svg viewBox="0 0 100 100" width="92" height="92"><polygon points="50,4 92,28 92,72 50,96 8,72 8,28" fill="none" stroke="#ffd23f" stroke-width="5"/><text x="50" y="62" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-size="34" fill="#fff">YA</text></svg></div><div class="st1">YAHYE ABDIWELI</div><div class="st2">S T U D I O S</div></div>
      <div class="ic c2"><div class="st3">A GAME BY</div><div class="st4">Yahye Abdiweli</div><div class="st5">HQ ARENA · ${blades() ? "BLADES" : "GUNS"} · ROUND ${round}</div></div><div class="skip">click to skip</div>`; }
  function endIntro() { introT = 0; const el = overlay && overlay.querySelector(".intro"); if (el) el.className = "intro"; banner("FIGHT!", "#ffd23f"); }
  /* ---------- first person ---------- */
  function buildVM() { if (vm) { cam.remove(vm); vm = null; } const me = ents[0]; if (!me) return; vm = new THREE.Group(); const W = me.W, model = W.melee ? bladeModel(W) : gunModel(W);
    const camo = typeof Avatar !== "undefined" && Avatar && Avatar.camoTex ? new THREE.MeshStandardMaterial({map: Avatar.camoTex("#8f7b58", ["#6b5a3c", "#4d462e", "#b09a72"]), roughness: .95}) : S(0x6b6548), glove = S(0x2a2620, {roughness: .8}), RB = (w, h, d, r) => typeof Avatar !== "undefined" && Avatar ? Avatar.rbox(w, h, d, r) : new THREE.BoxGeometry(w, h, d);
    const hand = (p, fore) => { const h = new THREE.Group(); h.add(new THREE.Mesh(RB(.07, .075, .1, .03), glove)); for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(RB(.017, .022, .05, .008), glove); f.position.set(-.026 + i * .017, -.035, .045); h.add(f); } const th = new THREE.Mesh(RB(.022, .024, .055, .01), glove); th.position.set(fore ? -.04 : .04, .005, .02); h.add(th);
      h.position.copy(p); model.add(h); const arm = new THREE.Mesh(RB(.085, .085, .55, .035), camo); arm.position.set(p.x + (fore ? -.12 : .08), p.y - .14, p.z - .27); arm.rotation.set(.5, fore ? .42 : -.22, 0); model.add(arm); };
    if (!W.melee) { if (model.userData.grip) hand(model.userData.grip, false); if (model.userData.fore) hand(model.userData.fore, true); else if (W.small) hand(model.userData.grip.clone().add(new THREE.Vector3(-.035, -.01, .03)), true); model.rotation.y = Math.PI; }
    else { hand(new THREE.Vector3(0, -.02, 0), false); model.rotation.set(-.6, 0, -.25); }
    vm.add(model); const sc = W.id === "rpg" || W.id === "mini" ? .6 : .78; vm.scale.setScalar(sc);
    vm.userData = {model, kick: 0, adsK: 0, sx: 0, sy: 0, base: W.melee ? new THREE.Vector3(.22, -.2, -.48) : new THREE.Vector3(.15, -.125, -.4), ads: new THREE.Vector3(0, -(model.userData.sightY || .09) * sc, -.34)};
    vm.position.copy(vm.userData.base); vm.traverse(o => { o.castShadow = false; o.renderOrder = 5; }); cam.add(vm); vm.visible = input.fp; }
  function setFP(on) { input.fp = on; if (vm) vm.visible = on; const me = ents[0]; if (me) me.g.visible = me.alive && !on; cam.userData.init = false; helpText();
    if (!on && document.pointerLockElement) try { document.exitPointerLock(); } catch (e) {} }

  /* ---------- input ---------- */
  const KM = {KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right", ShiftLeft: "sprint", ShiftRight: "sprint", Space: "fire"};
  const onKey = down => e => { if (!active) return; if (/INPUT|SELECT|TEXTAREA/.test((document.activeElement || {}).tagName)) return;
    if (down && e.code === "Escape") { if (document.pointerLockElement) try { document.exitPointerLock(); } catch (er) {} if (stage === "play") { stage = "pause"; renderMenu(); } else if (stage === "pause") { stage = "play"; renderMenu(); } e.preventDefault(); e.stopImmediatePropagation(); return; }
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
  function frame(dt, w, h) {
    time += stage === "play" ? dt : 0; const t = performance.now() / 1000;
    if (ticker) ticker.offset.x = (ticker.offset.x + dt * .04) % 1;
    const orb = scene.getObjectByName("orb"); if (orb) { orb.rotation.y += dt * 1.5; orb.position.y = 3.9 + Math.sin(t * 2) * .12; }
    for (const o of flags) o.rotation.y = Math.sin(t * 3 + o.position.x) * .25;
    for (const f of flames) { const k = .8 + Math.sin(t * 17 + f.position.x * 3) * .15 + Math.sin(t * 29 + f.position.z) * .1; if (f.isLight) f.intensity = 1.3 * k; else f.scale.set(1, k * 1.2, 1); }
    if (dust && ents[0]) { dust.position.set(ents[0].x, 0, ents[0].z); dust.rotation.y += dt * .02; const pp = dust.geometry.attributes.position; for (let i = 0; i < pp.count; i += 7) pp.setY(i, (pp.getY(i) + dt * .08) % 6); pp.needsUpdate = true; }
    smokeT -= dt; if (smokeT <= 0 && smokers.length) { smokeT = .12; const sp = smokers[Math.floor(rnd() * smokers.length)]; puff(new THREE.Vector3(sp[0] + (rnd() - .5) * .6, sp[1], sp[2] + (rnd() - .5) * .6), true); }
    if (sunL && ents[0]) { const me0 = ents[0]; sunL.position.set(me0.x - 14, 22, me0.z + 12); sunL.target.position.set(me0.x, 0, me0.z); sunL.target.updateMatrixWorld(); }
    crowd.cheer = Math.max(0, crowd.cheer - dt); placeCrowd(t);
    if (trail && trail.visible) { trail.userData.t -= dt; trail.material.opacity = Math.max(0, trail.userData.t / .16 * .85); if (trail.userData.t <= 0) trail.visible = false; }
    if (introT > 0) { const el2 = (performance.now() - introAt) / 1000; introT = 3.6 - el2; const c1 = overlay && overlay.querySelector(".intro .c1"), c2 = overlay && overlay.querySelector(".intro .c2");
      const fadeIO = (a, b) => el2 < a || el2 > b ? 0 : Math.min(1, (el2 - a) / .35, (b - el2) / .35); if (c1) { c1.style.opacity = fadeIO(.1, 1.7); c1.style.transform = `scale(${.96 + .04 * Math.min(1, el2 / .5)})`; } if (c2) c2.style.opacity = fadeIO(1.85, 3.45); if (introT <= 0) endIntro(); }
    if ((stage === "play" && introT <= 0) || stage === "end") {
      const me = ents[0], bot = ents[1], ext = input.ext ? input.ext() : {};
      if (stage === "end") { endT -= dt; if (endT <= 0) { const won = me.kills > bot.kills; won ? opts.w++ : opts.l++; saveOpts(); stage = "over"; if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) {} renderMenu(); banner(won ? "VICTORY" : "DEFEAT", won ? "#ffd23f" : "#ff5a5a"); } }
      for (const [e, idx] of [[me, 0], [bot, 1]]) { if (!Number.isFinite(e.x) || !Number.isFinite(e.z)) { e.x = SPAWN[idx][0]; e.z = SPAWN[idx][1]; e.ai.path = []; } if (!Number.isFinite(e.yaw)) e.yaw = idx ? -Math.PI / 2 : Math.PI / 2; if (!e.alive) { e.resp -= dt; if (e.resp <= 0 && stage === "play") spawn(e, idx); } e.prot = Math.max(0, e.prot - dt); e.dashT = Math.max(0, e.dashT - dt); e.dome.visible = e.prot > 0 && !(input.fp && !e.isBot); e.dome.material.opacity = .15 + Math.sin(t * 12) * .08; }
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
      if (bot.alive && stage === "play") think(bot, me, dt); else if (bot.alive) trigger(bot, false, dt);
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
        e.hpBar.visible = !(input.fp && !e.isBot); e.hpBar.quaternion.copy(cam.quaternion); const pw = g.getWorldQuaternion(new THREE.Quaternion()).invert(); e.hpBar.quaternion.premultiply(pw); }
      hudTick(); mmT -= dt; if (mmT <= 0) { mmT = .05; minimap(); }
    }
    stepRockets(dt); stepFx(dt);
    // camera: first person, or angled top-down leaning toward the aim
    const me = ents[0], portrait = h > w, inMatch = stage === "play" || stage === "end" || stage === "pause";
    if (input.fp && me && inMatch) {
      cam.rotation.order = "YXZ"; me.crouchK = (me.crouchK || 0) + ((me.crouch ? 1 : 0) - (me.crouchK || 0)) * Math.min(1, dt * 10); const eye = me.alive ? 1.62 - .62 * me.crouchK : 2.6; input.kick = (input.kick || 0) * Math.max(0, 1 - dt * 9); cam.position.set(me.x, eye + (me.moving ? Math.abs(Math.sin(me.ph)) * .035 : 0), me.z); cam.rotation.set(input.pitch + input.kick, me.yaw + Math.PI, 0);
      shake = Math.max(0, shake - dt * .9); cam.rotation.x += (rnd() - .5) * shake * .15; cam.rotation.y += (rnd() - .5) * shake * .15;
      cam.aspect = w / h; cam.near = .05;
      if (vm) { vm.visible = me.alive; const u = vm.userData; u.kick = Math.max(0, u.kick - dt * .9); u.adsK += ((input.ads && !me.W.melee ? 1 : 0) - u.adsK) * Math.min(1, dt * 12);
        u.sx += (-(input.mdx || 0) * .0009 - u.sx) * Math.min(1, dt * 9); u.sy += (-(input.mdy || 0) * .0009 - u.sy) * Math.min(1, dt * 9); input.mdx = (input.mdx || 0) * .6; input.mdy = (input.mdy || 0) * .6;
        vm.position.lerpVectors(u.base, u.ads, u.adsK); vm.position.z += u.kick; vm.position.y += Math.sin(me.ph) * (me.moving ? .012 * (1 - u.adsK * .8) : 0) + Math.sin(t * 1.7) * .003 * (1 - u.adsK); vm.position.x += Math.cos(me.ph * .5) * (me.moving ? .008 * (1 - u.adsK) : 0);
        vm.rotation.set(u.kick * 1.4 + u.sy, u.sx, 0); cam.fov = (portrait ? 78 : 72) - 24 * u.adsK; cam.updateProjectionMatrix(); overlay && overlay.classList.toggle("ads", u.adsK > .6);
        if (me.W.melee) { const p = me.swingT > 0 ? 1 - me.swingT / me.W.swing : 0; u.model.rotation.set(-.6 - (me.swingT > 0 ? Math.sin(p * Math.PI) * 1.2 : 0), me.swingT > 0 ? 1 - p * 2 : 0, -.25); } }
      return {scene, cam};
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
    if (!scene) { buildScene(); const fill = new THREE.PointLight(0xfff0dc, .9, 1.6, 2); fill.position.set(.25, .1, .1); cam.add(fill); flames = []; scene.traverse(o => { if (o.name === "flame" || o.name === "fireLight") flames.push(o); }); scene.add(cam); meds = MED.map(() => { const m = medkit.clone(); m.visible = false; scene.add(m); return m; }); }
    for (const e of ents) scene.remove(e.g); ents = []; time = 0; clearDrop(); drawBoard(); cam.userData.init = false;
    attach(c.host); c.cv.style.cursor = "none";
    addEventListener("keydown", kd, true); addEventListener("keyup", ku, true); addEventListener("pointermove", onMove); c.cv.addEventListener("pointerdown", onDown); addEventListener("pointerup", onUp); addEventListener("pointercancel", onUp); c.cv.addEventListener("contextmenu", noCtx); c.cv.addEventListener("wheel", onWheel, {passive: false}); }
  function stop() { active = false; if (!ctx) return; removeEventListener("keydown", kd, true); removeEventListener("keyup", ku, true); removeEventListener("pointermove", onMove); ctx.cv.removeEventListener("pointerdown", onDown); removeEventListener("pointerup", onUp); removeEventListener("pointercancel", onUp); ctx.cv.removeEventListener("contextmenu", noCtx); ctx.cv.removeEventListener("wheel", onWheel);
    if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) {} ctx.cv.style.cursor = ""; if (overlay) overlay.remove(); overlay = null; if (stage === "play" || stage === "pause" || stage === "end") stage = "menu"; }
  return {start, stop, frame, attach: h => { if (overlay) overlay.remove(); attach(h); }, get stage() { return stage; }, get mode() { return opts.mode; }, get fp() { return input.fp; }, _start: startMatch, _skip: () => endIntro(), _crouch: v => { input.crouch = v; }, _equip: id => equip(ents[0], id), _next: nextRound, get round() { return round; }, _ents: () => ents, _toggle: toggleMode, _fp: setFP, _drop: () => { dropT = 0; }, _fire: v => { input.fire = v; input.mouse = null; input.touch = false; }, _meds: () => meds.filter(m => m.visible).length};
})();
