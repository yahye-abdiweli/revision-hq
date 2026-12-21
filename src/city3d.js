/* Revision HQ: neon night city (three.js r128).
   Exterior: walkable city with lit towers, palms, billboards, searchlights, cars and people.
   Interiors: each building opens a 3D room with its task panel beside it. */
const City = (() => {
  if (!window.THREE) return null;
  const COLS = 46, ROWS = 26;
  const BLD = [
    {id: "uni", name: "Uni Tower", tab: "uni", c: 2, r: 2, w: 7, h: 6, ht: 13, glass: "#2b3a78", lit: ["#ffd98a", "#9fe4ff"], trim: 0x4de1ff, face: "s", cats: ["uni"], room: "lecture"},
    {id: "gym", name: "Gym", tab: "health", c: 13, r: 2, w: 7, h: 6, ht: 6, glass: "#3a2a5a", lit: ["#ff9bd2", "#ffd98a"], trim: 0xff4fa3, face: "s", cats: ["health"], room: "gym"},
    {id: "bank", name: "Bank", tab: "money", c: 25, r: 2, w: 5, h: 6, ht: 10, glass: "#1f4a5a", lit: ["#a8ffcf", "#ffd98a"], trim: 0x39ffa0, face: "s", cats: ["money"], room: "bank"},
    {id: "home", name: "Home", tab: "home", c: 2, r: 12, w: 7, h: 5, ht: 7, glass: "#4a2f55", lit: ["#ffd98a", "#ffb3e6"], trim: 0xc47bff, face: "s", cats: ["rules"], room: "home"},
    {id: "hall", name: "Town Hall", tab: "week", c: 13, r: 12, w: 7, h: 5, ht: 5, glass: "#3d3a4e", lit: ["#ffd98a", "#ffffff"], trim: 0xffd23f, face: "s", cats: [], room: "hall"},
    {id: "kitchen", name: "Diner", tab: "health", c: 25, r: 12, w: 5, h: 5, ht: 3.4, glass: "#5a2a2a", lit: ["#ffd98a", "#ff9b6b"], trim: 0xff6b4a, face: "s", cats: ["health"], room: "kitchen"},
    {id: "garage", name: "Garage", tab: "shop", c: 2, r: 21, w: 7, h: 4, ht: 3.2, glass: "#2c2c3a", lit: ["#9fe4ff", "#ffd98a"], trim: 0x4de1ff, face: "n", cats: [], room: "garage"},
    {id: "shop", name: "Shop", tab: "shop", c: 13, r: 21, w: 7, h: 4, ht: 4, glass: "#4a2448", lit: ["#ff9bd2", "#ffd98a"], trim: 0xff4fa3, face: "n", cats: [], room: "shop"},
    {id: "arena", name: "1v1 Arena", tab: "town", c: 25, r: 21, w: 5, h: 4, ht: 3.6, glass: "#2a2a3a", lit: ["#9fe4ff", "#ff9bd2"], trim: 0xff4fa3, face: "n", cats: [], room: "arena"},
    {id: "library", name: "Library", tab: "town", c: 37, r: 2, w: 6, h: 6, ht: 7, glass: "#3a2a20", lit: ["#ffd98a", "#ffe9b0"], trim: 0xffd98a, face: "s", cats: [], room: "library"}
  ];
  BLD.forEach(b => { b.dc = b.c + Math.floor(b.w / 2); b.dr = b.face === "s" ? b.r + b.h - 1 : b.r; b.ar = b.face === "s" ? b.dr + 1 : b.dr - 1; });
  const ROADS_R = [9, 10, 18, 19], ROADS_C = [10, 11, 22, 23, 34, 35];
  const wx = c => c - COLS / 2 + .5, wz = r => r - ROWS / 2 + .5;
  const tileOf = (x, z) => [Math.floor(x + COLS / 2), Math.floor(z + ROWS / 2)];
  const M = (c, o) => new THREE.MeshStandardMaterial(Object.assign({color: c, roughness: .8, metalness: .05}, o || {}));
  const B = (c, o) => new THREE.MeshBasicMaterial(Object.assign({color: c}, o || {}));
  let grade = null, bcam = null, blinkers = [], clocks = [], lightsets = [], boats = [], composer = null, bloom = null;
  let renderer, cv, host, raf = 0, clock, scene, cam, camPos, player, grid, keys = {}, path = [], npcs = [], cars = [], beams = [], palms = [], signs = [], bangs = {}, near = null;
  let mode = "city", room = null, roomScene = null, roomCam = null, idle = 0, intro = 1.6, needBuild = true;
  let P = (() => { try { return JSON.parse(localStorage.getItem("hq-city")) || null; } catch (e) { return null; } })() || {x: wx(11), z: wz(14), yaw: Math.PI};
  const save = () => { try { localStorage.setItem("hq-city", JSON.stringify(P)); } catch (e) {} };

  /* ---------- textures ---------- */
  function canvasTex(w, h, fn) { const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }
  function windowTex(b, cols, rows, seed) {
    let s = seed; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    return canvasTex(256, 512, (g, w, h) => {
      g.fillStyle = b.glass; g.fillRect(0, 0, w, h);
      const cw = w / cols, rh = h / rows;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const on = rnd() < .55; g.fillStyle = on ? b.lit[rnd() < .7 ? 0 : 1] : "rgba(10,12,30,.85)";
        g.globalAlpha = on ? .75 + rnd() * .25 : 1; g.fillRect(c * cw + cw * .18, r * rh + rh * .2, cw * .64, rh * .55);
      }
      g.globalAlpha = 1;
    });
  }
  function textTex(text, fg, bg, glow) {
    return canvasTex(512, 128, (g, w, h) => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.font = "800 62px -apple-system,Segoe UI,Arial,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
      if (glow) { g.shadowColor = glow; g.shadowBlur = 22; }
      g.fillStyle = fg; g.fillText(text, w / 2, h / 2 + 4);
    });
  }
  function sprite(text, fg, bg, scale) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({map: textTex(text, fg, bg, fg), transparent: true, depthWrite: false}));
    s.scale.set(scale * 4, scale, 1); return s;
  }
  function boardTex() {
    const ev = (cfg().events || []).filter(e => e.date >= ds(new Date()) && /exam/i.test(e.text)).slice(0, 2);
    const days = d => Math.round((parse(d) - parse(ds(new Date()))) / 864e5);
    return canvasTex(512, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#ff3d8b"); gr.addColorStop(1, "#7a3cff"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "800 40px -apple-system,Arial";
      if (!ev.length) { g.fillText("REVISION HQ", w / 2, h / 2); return; }
      ev.forEach((e, i) => { g.font = "700 30px -apple-system,Arial"; g.fillText(e.text.split(" ")[0], w / 2, 62 + i * 110);
        g.font = "800 52px -apple-system,Arial"; g.fillText(`${days(e.date)} DAYS`, w / 2, 112 + i * 110); });
    });
  }

  /* ---------- realism: normal maps from each texture's own detail ---------- */
  const nmCache = new Map();
  function normalFor(tex, k) { if (nmCache.has(tex)) return nmCache.get(tex); const img = tex.image; if (!img || !img.getContext || img.width > 1024) { nmCache.set(tex, null); return null; }
    const w = img.width, h = img.height, src = img.getContext("2d").getImageData(0, 0, w, h).data, lum = new Float32Array(w * h); for (let i = 0; i < w * h; i++) lum[i] = (src[i * 4] * .3 + src[i * 4 + 1] * .59 + src[i * 4 + 2] * .11) / 255;
    const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"), out = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const L = lum[y * w + (x - 1 + w) % w], Rr = lum[y * w + (x + 1) % w], U = lum[((y - 1 + h) % h) * w + x], Dd = lum[((y + 1) % h) * w + x]; let nx = (L - Rr) * k, ny = (U - Dd) * k; const len = Math.hypot(nx, ny, 1), i = (y * w + x) * 4;
      out.data[i] = (nx / len * .5 + .5) * 255; out.data[i + 1] = (ny / len * .5 + .5) * 255; out.data[i + 2] = (1 / len * .5 + .5) * 255; out.data[i + 3] = 255; }
    g.putImageData(out, 0, 0); const n = new THREE.CanvasTexture(c); n.wrapS = tex.wrapS; n.wrapT = tex.wrapT; n.repeat.copy(tex.repeat); n.offset.copy(tex.offset); nmCache.set(tex, n); return n; }
  function realism(root, strength) { const seen = new Set(); root.traverse(o => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { if (!m || seen.has(m) || !m.isMeshStandardMaterial || !m.map || m.normalMap || m.emissiveMap || m.transparent && m.opacity < 1 && !m.alphaTest) continue; seen.add(m);
      if ((m.emissive && m.emissive.getHex() > 0x101010 && m.emissiveIntensity > .3)) continue; const n = normalFor(m.map, strength || 3); if (n) { m.normalMap = n; m.normalScale = new THREE.Vector2(.9, .9); m.needsUpdate = true; } } }); }
  /* ---------- characters ---------- */
  const ME = {seed: 42, style: "fade", hood: true, cap: false, pack: false, phones: false, glasses: false, eye: 0x3a2a1a};
  function blocky(shirt, pants, skin, hair, opt) {
    let style = "chunky"; try { style = localStorage.getItem("hq_avstyle") || "chunky"; } catch (e) {}
    if (typeof Avatar !== "undefined" && Avatar && style === "chunky" && Avatar.chunky) return Avatar.chunky({shirt, pants, skin, hair}, opt);
    if (typeof Avatar !== "undefined" && Avatar) return Avatar.civilian ? Avatar.civilian({shirt, pants, skin, hair}, opt) : Avatar.make({shirt, pants, skin, hair}, opt);
    const g = new THREE.Group(), add = (w, h, d, col, x, y, z, parent) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(col)); m.position.set(x, y, z); m.castShadow = true; (parent || g).add(m); return m; };
    const limb = (x, y) => { const p = new THREE.Group(); p.position.set(x, y, 0); g.add(p); return p; };
    const legL = limb(-.1, .42), legR = limb(.1, .42), armL = limb(-.28, .8), armR = limb(.28, .8);
    add(.19, .42, .2, pants, 0, -.21, 0, legL); add(.19, .42, .2, pants, 0, -.21, 0, legR);
    add(.15, .4, .17, shirt, 0, -.18, 0, armL); add(.15, .4, .17, shirt, 0, -.18, 0, armR);
    add(.13, .1, .15, skin, 0, -.42, 0, armL); add(.13, .1, .15, skin, 0, -.42, 0, armR);
    add(.42, .44, .23, shirt, 0, .63, 0);
    add(.34, .34, .32, skin, 0, 1.03, 0);
    add(.36, .12, .34, hair, 0, 1.21, 0); add(.36, .2, .07, hair, 0, 1.1, -.15);
    add(.06, .06, .02, 0x111111, -.08, 1.05, .165); add(.06, .06, .02, 0x111111, .08, 1.05, .165);
    g.userData = {legL, legR, armL, armR, ph: Math.random() * 6};
    return g;
  }
  function walk(ch, moving, dt) {
    const u = ch.userData; if (moving) u.ph += dt * 10;
    const s = moving ? Math.sin(u.ph) * .7 : u.legL.rotation.x * .82;
    u.legL.rotation.x = s; u.legR.rotation.x = -s; u.armL.rotation.x = -s; u.armR.rotation.x = s;
    ch.position.y = moving ? Math.abs(Math.sin(u.ph)) * .05 : 0;
    if (u.modern) Avatar.animate(ch, dt, moving);
  }
  function car(color) {
    const g = new THREE.Group(), RB = (w, h, d, r) => typeof Avatar !== "undefined" && Avatar ? Avatar.rbox(w, h, d, r) : new THREE.BoxGeometry(w, h, d), mk = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
    const paint = M(color, {metalness: .6, roughness: .28}), glass = M(0x101820, {metalness: .9, roughness: .05}), rubber = M(0x111111, {roughness: .8}), rim = M(0xc8ccd2, {metalness: .8, roughness: .25});
    mk(RB(.92, .2, .46, .07), paint, 0, .22, 0); mk(RB(.52, .2, .42, .08), paint, -.06, .4, 0); mk(RB(.5, .16, .43, .06), glass, -.06, .42, 0).scale.set(1.02, .9, 1.01);
    mk(RB(.04, .05, .38, .02), M(0x1a1a1a), .46, .2, 0);
    for (const z of [-.15, .15]) { const hl = mk(new THREE.BoxGeometry(.03, .045, .09), B(0xfff6d0), .465, .25, z); hl.material.color.multiplyScalar(1.6); mk(new THREE.BoxGeometry(.03, .04, .09), B(0xff2a3d), -.465, .26, z); }
    for (const [x, z] of [[.28, .235], [-.28, .235], [.28, -.235], [-.28, -.235]]) { const w = mk(new THREE.CylinderGeometry(.1, .1, .07, 16), rubber, x, .1, z); w.rotation.x = Math.PI / 2; const r = mk(new THREE.CylinderGeometry(.055, .055, .075, 10), rim, x, .1, z); r.rotation.x = Math.PI / 2; }
    return g;
  }
  function palm(x, z) {
    const g = new THREE.Group(); let px = 0, py = 0;
    for (let i = 0; i < 6; i++) { const seg = new THREE.Mesh(new THREE.CylinderGeometry(.07, .09, .4, 6), M(0x6b4a32)); px += .03; py += .38; seg.position.set(px, py, 0); seg.rotation.z = -.08; seg.castShadow = true; g.add(seg); }
    const crown = new THREE.Group(); crown.position.set(px, py + .2, 0); g.add(crown);
    for (let i = 0; i < 7; i++) { const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.1, .04, .22), M(0x1f6b4a)); leaf.position.x = .5; const holder = new THREE.Group(); holder.rotation.y = i / 7 * Math.PI * 2; holder.rotation.z = -.45; holder.add(leaf); crown.add(holder); }
    g.position.set(x, 0, z); g.userData = {crown, p: Math.random() * 6}; return g;
  }

  /* ---------- the city ---------- */
  function makeGrid() {
    grid = []; for (let r = 0; r < ROWS; r++) grid.push(new Array(COLS).fill("."));
    for (const r of ROADS_R) for (let c = 0; c < COLS - 3; c++) grid[r][c] = "r";
    for (const c of ROADS_C) for (let r = 0; r < ROWS; r++) grid[r][c] = "r";
    for (let r = 0; r < ROWS; r++) for (let c = COLS - 3; c < COLS; c++) grid[r][c] = "w";
    for (const b of BLD) { for (let r = b.r; r < b.r + b.h; r++) for (let c = b.c; c < b.c + b.w; c++) grid[r][c] = "b"; grid[b.dr][b.dc] = "d"; }
  }
  const solid = (c, r) => c < 0 || r < 0 || c >= COLS || r >= ROWS || "bwt".includes(grid[r][c]);
  const blocked = (x, z) => [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]].some(([a, b]) => { const [c, r] = tileOf(x + a, z + b); return solid(c, r); });
  function bfs(sc, sr, tc, tr) {
    const k = (c, r) => r * COLS + c, prev = new Map([[k(sc, sr), null]]), q = [[sc, sr]];
    while (q.length) { const [c, r] = q.shift(); if (c === tc && r === tr) break;
      for (const [a, b] of [[1,0],[-1,0],[0,1],[0,-1]]) { const nc = c + a, nr = r + b, kk = k(nc, nr); if (prev.has(kk) || solid(nc, nr)) continue; prev.set(kk, [c, r]); q.push([nc, nr]); } }
    if (!prev.has(k(tc, tr))) return [];
    const out = []; let cur = [tc, tr]; while (cur && !(cur[0] === sc && cur[1] === sr)) { out.unshift(cur); cur = prev.get(k(cur[0], cur[1])); } return out;
  }
  /* ---------- time of day: real sky, sun or moon, lit windows at night ---------- */
  const KEYS = [ // hour, top, mid, low, sun colour, sun strength, hemi sky, hemi ground, hemi strength, fog, night amount
    [0, [.02, .03, .07], [.04, .06, .12], [.08, .09, .15], [.55, .62, .85], .35, [.25, .3, .5], [.05, .05, .08], .28, [.06, .07, .12], 1],
    [5.5, [.08, .1, .22], [.35, .3, .42], [.85, .5, .38], [1, .65, .45], .5, [.5, .5, .65], [.25, .2, .2], .4, [.4, .36, .42], .6],
    [7.5, [.3, .5, .82], [.56, .7, .88], [.9, .84, .78], [1, .9, .76], 1.3, [.7, .8, 1], [.42, .38, .3], .6, [.7, .76, .84], 0],
    [12, [.24, .46, .82], [.5, .68, .9], [.82, .86, .9], [1, .97, .9], 1.5, [.72, .82, 1], [.45, .42, .35], .65, [.74, .8, .88], 0],
    [16.5, [.28, .44, .74], [.62, .64, .76], [1, .72, .5], [1, .78, .55], 1.25, [.7, .72, .9], [.45, .35, .28], .55, [.78, .66, .6], 0],
    [18.3, [.14, .16, .36], [.5, .32, .42], [1, .5, .32], [1, .55, .35], .7, [.5, .45, .65], [.3, .2, .18], .42, [.45, .3, .34], .45],
    [20.2, [.03, .04, .1], [.08, .09, .18], [.2, .16, .22], [.55, .62, .85], .38, [.28, .32, .52], [.06, .06, .09], .3, [.08, .09, .14], 1],
    [24, [.02, .03, .07], [.04, .06, .12], [.08, .09, .15], [.55, .62, .85], .35, [.25, .3, .5], [.05, .05, .08], .28, [.06, .07, .12], 1]];
  function envAt(hr) { let a = KEYS[0], b = KEYS[1]; for (let i = 0; i < KEYS.length - 1; i++) if (hr >= KEYS[i][0] && hr <= KEYS[i + 1][0]) { a = KEYS[i]; b = KEYS[i + 1]; break; }
    const t = (hr - a[0]) / (b[0] - a[0] || 1), mix = (x, y) => Array.isArray(x) ? x.map((v, k) => v + (y[k] - v) * t) : x + (y - x) * t, o = {};
    ["", "top", "mid", "low", "sun", "sunI", "hs", "hg", "hI", "fog", "night"].forEach((k, i) => { if (k) o[k] = mix(a[i], b[i]); }); const day = (hr - 6) / 14 * Math.PI; o.sunDir = new THREE.Vector3(-Math.cos(day) * .6, Math.max(.12, Math.sin(day)) , .5).normalize(); return o; }
  function skyDome() {
    const mat = new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false, uniforms: {top: {value: new THREE.Color()}, mid: {value: new THREE.Color()}, low: {value: new THREE.Color()}, sunDir: {value: new THREE.Vector3(0, 1, 0)}, sunCol: {value: new THREE.Color()}, night: {value: 0}},
      vertexShader: "varying vec3 vW; void main(){ vW = (modelMatrix*vec4(position,1.0)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.0); }",
      fragmentShader: "uniform vec3 top, mid, low, sunCol, sunDir; uniform float night; varying vec3 vW; void main(){ vec3 d = normalize(vW); float h = d.y; vec3 c = h < .15 ? mix(low, mid, smoothstep(-.05, .15, h)) : mix(mid, top, smoothstep(.15, .7, h)); float s = max(dot(d, normalize(sunDir)), 0.); c += sunCol * (pow(s, 18.) * .35 + pow(s, 900.) * (2.5 - 2.0 * night)); gl_FragColor = vec4(c, 1.); }"});
    const dome = new THREE.Mesh(new THREE.SphereGeometry(80, 32, 16), mat); dome.name = "sky"; return dome;
  }
  let hemi = null, envT = 0;
  function applyEnv(force) { const d = new Date(), hr = (window.HQ_HOUR != null ? window.HQ_HOUR : d.getHours() + d.getMinutes() / 60), e = envAt(hr), sky = scene.getObjectByName("sky"), moon = scene.getObjectByName("moon");
    const U = sky.material.uniforms; U.top.value.setRGB(...e.top); U.mid.value.setRGB(...e.mid); U.low.value.setRGB(...e.low); U.sunCol.value.setRGB(...e.sun); U.sunDir.value.copy(e.sunDir); U.night.value = e.night;
    moon.color.setRGB(...e.sun); moon.intensity = e.sunI; moon.userData.dir = e.sunDir; if (hemi) { hemi.color.setRGB(...e.hs); hemi.groundColor.setRGB(...e.hg); hemi.intensity = e.hI; } scene.fog.color.setRGB(...e.fog);
    const stars = scene.getObjectByName("stars"); if (stars) stars.material.opacity = .85 * e.night;
    scene.traverse(o => { if (o.name === "lamppool") { o.material.opacity = .32 * e.night; o.visible = e.night > .05; } else if (o.name === "lampbulb") o.material.color.setRGB(1, .94, .75).multiplyScalar(.6 + 2.6 * e.night); });
    if (force || Math.abs((applyEnv.lastNight || -1) - e.night) > .02) { applyEnv.lastNight = e.night; scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) { if (!m || !m.emissive) continue; if (m.userData.baseE == null) m.userData.baseE = m.emissiveIntensity; m.emissiveIntensity = m.userData.baseE * (.12 + .88 * e.night); } }); }
    return e; }
  function build() { setTimeout(() => { if (scene) { clBuild(); if (CL.job === "delivery" && !cl.parcel) newParcel(); } }, 0);
    makeGrid(); scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x8a96a8, 26, 74);
    scene.add(skyDome());
    hemi = new THREE.HemisphereLight(0xbcd0ff, 0x4a4436, .6); scene.add(hemi);
    const moon = new THREE.DirectionalLight(0xfff0dc, 1.3); moon.position.set(-12, 22, 10); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024);
    Object.assign(moon.shadow.camera, {left: -20, right: 20, top: 16, bottom: -16, near: 1, far: 60}); moon.name = "moon"; scene.add(moon);
    const grassT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#4a6236"; g.fillRect(0, 0, w, h); for (let i = 0; i < 14000; i++) { const v = Math.random(); g.fillStyle = v < .33 ? "rgba(30,50,20,.35)" : v < .66 ? "rgba(110,140,70,.3)" : "rgba(160,150,90,.18)"; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 3); } });
    grassT.wrapS = grassT.wrapT = THREE.RepeatWrapping; grassT.repeat.set((COLS + 40) / 3, (ROWS + 40) / 3);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(COLS + 40, ROWS + 40), M(0xffffff, {map: grassT, roughness: 1})); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const waterN = canvasTex(256, 256, (g, w, h) => { const img = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = (Math.sin(x * .11 + Math.sin(y * .07) * 2) + Math.sin(y * .13 + Math.sin(x * .05) * 3)) * .25 + .5, i = (y * w + x) * 4; img.data[i] = 128 + (v - .5) * 120; img.data[i + 1] = 128 + Math.cos(x * .09 + y * .04) * 50; img.data[i + 2] = 255; img.data[i + 3] = 255; } g.putImageData(img, 0, 0); });
    waterN.encoding = THREE.LinearEncoding; waterN.wrapS = waterN.wrapT = THREE.RepeatWrapping; waterN.repeat.set(8, 14);
    const bay = new THREE.Mesh(new THREE.PlaneGeometry(26, ROWS + 40), M(0x1d4656, {roughness: .12, metalness: .55, normalMap: waterN, normalScale: new THREE.Vector2(.6, .6)})); bay.userData.water = waterN; bay.rotation.x = -Math.PI / 2; bay.position.set(wx(COLS - 3) + 12.5, .02, 0); bay.name = "bay"; scene.add(bay);
    const asphalt = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#1d1b24"; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = Math.random(); g.fillStyle = v < .5 ? "rgba(0,0,0,.25)" : "rgba(120,120,140,.12)"; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      g.strokeStyle = "rgba(0,0,0,.5)"; g.lineWidth = 1.5; for (let i = 0; i < 6; i++) { let x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (Math.random() - .5) * 40; y += (Math.random() - .5) * 40; g.lineTo(x, y); } g.stroke(); } });
    const paving = canvasTex(128, 128, (g, w, h) => { g.fillStyle = "#5a5468"; g.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { g.fillStyle = `rgb(${86 + Math.random() * 14 | 0},${80 + Math.random() * 14 | 0},${100 + Math.random() * 14 | 0})`; g.fillRect(c * 32 + 1.5, r * 32 + 1.5, 29, 29); } });
    const roadMat = M(0xffffff, {map: asphalt, roughness: .38, metalness: .3}), dash = B(0xffd23f), side = M(0xffffff, {map: paving, roughness: .85});
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (grid[r][c] === "r" || (grid[r][c] === "d")) { const t = new THREE.Mesh(new THREE.BoxGeometry(1, .03, 1), grid[r][c] === "d" ? side : roadMat); t.position.set(wx(c), .015, wz(r)); t.receiveShadow = true; scene.add(t); }
      else if (grid[r][c] === "." && (ROADS_R.some(x => Math.abs(x - r) === 1) || ROADS_C.some(x => Math.abs(x - c) === 1))) { const t = new THREE.Mesh(new THREE.BoxGeometry(1, .06, 1), side); t.position.set(wx(c), .03, wz(r)); t.receiveShadow = true; scene.add(t); }
    }
    for (const r of [9.5, 18.5]) for (let c = 0; c < COLS - 3; c += 2) { const d = new THREE.Mesh(new THREE.BoxGeometry(.5, .04, .06), dash); d.position.set(wx(c), .04, r - ROWS / 2); scene.add(d); }
    for (const c of [10.5, 22.5]) for (let r = 0; r < ROWS; r += 2) { const d = new THREE.Mesh(new THREE.BoxGeometry(.06, .04, .5), dash); d.position.set(c - COLS / 2, .04, wz(r)); scene.add(d); }
    signs = []; bangs = {}; beams = []; blinkers = []; clocks = []; lightsets = []; boats = [];
    for (const b of BLD) {
      const x = wx(b.c) + (b.w - 1) / 2, z = wz(b.r) + (b.h - 1) / 2;
      const g = CityArt.builders[b.id](b); if (b.face === "n") g.rotation.y = Math.PI;
      const top = g.userData.top || b.ht;
      g.traverse(o => { if (o.isMesh) { o.castShadow = o.castShadow !== false; } });
      const bang = sprite("!", "#ffd23f", "rgba(0,0,0,0)", .7); bang.scale.set(.7, .7, 1); bang.position.set(0, top + .9, 0); bang.visible = false; g.add(bang); bangs[b.id] = {s: bang, y: top + .9};
      if (b.id === "uni") for (const sd of [-1, 1]) { const beam = new THREE.Mesh(new THREE.ConeGeometry(1.8, 22, 20, 1, true), B(0xcfe8ff, {transparent: true, opacity: .07, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending}));
        beam.geometry.translate(0, -11, 0); const piv = new THREE.Group(); piv.position.y = 15; piv.add(beam); piv.rotation.z = Math.PI + sd * .35; piv.userData.s = sd; g.add(piv); beams.push(piv); }
      if (b.id === "uni" && owned("uni_wing")) { const wing = CityArt.builders.home(Object.assign({}, b, {w: 3, h: 4})); wing.scale.set(.6, .7, .7); wing.position.set(b.w / 2 + 1, 0, 0); g.add(wing); }
      if (b.id === "gym" && owned("gym_rack")) { const rack = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1, .3), M(0x333344)); rack.position.set(b.w / 2 + .6, .5, b.h / 2 - .6); g.add(rack); }
      g.position.set(x, 0, z); scene.add(g); b.g = g; b.cx = x; b.cz = z; b.hw = (b.w - .4) / 2; b.hd = (b.h - .4) / 2;
      const own = new Map(); g.traverse(o => { if (o.isMesh || o.isSprite) { const list = [].concat(o.material).map(m => { if (!own.has(m)) { const c = m.clone(); c.transparent = true; own.set(m, c); } return own.get(m); }); o.material = Array.isArray(o.material) ? list : list[0]; } });
      if (g.userData.blink) blinkers.push(g.getObjectByProperty("uuid", g.userData.blink.uuid) || g.userData.blink);
      if (g.userData.clock) clocks.push(g.userData.clock);
    }
    // street furniture
    for (const [c, r] of [[10.5, 9.5], [22.5, 9.5], [10.5, 18.5], [22.5, 18.5]]) { const X = c - COLS / 2, Z = r - ROWS / 2;
      scene.add(CityArt.crosswalk(X, Z - 1.6, false)); scene.add(CityArt.crosswalk(X - 1.6, Z, true));
      const tl = CityArt.trafficLight(); tl.position.set(X + 1.3, 0, Z + 1.3); scene.add(tl); lightsets.push(tl.userData.lights); }
    for (const [c, r, ry] of [[7, 11, 0], [19, 11, 0], [27, 11, 0], [7, 17, Math.PI], [19, 17, Math.PI], [3, 8, Math.PI], [19, 8, Math.PI]]) if (grid[r][c] === ".") { const bn = CityArt.bench(); bn.position.set(wx(c), .06, wz(r)); bn.rotation.y = ry; scene.add(bn); }
    for (let i = 0; i < 3; i++) { const bt = CityArt.boat(); bt.position.set(wx(COLS - 1) + 2 + i * 3.5, 0, wz(4 + i * 7)); bt.rotation.y = i; bt.userData.p = i * 2; scene.add(bt); boats.push(bt); }
    const pier = new THREE.Mesh(new THREE.BoxGeometry(6, .12, 1), M(0x5a4636)); pier.position.set(wx(COLS - 3) + 3, .2, wz(14)); scene.add(pier);
    scene.add(CityArt.skyline(34, 52));
    // billboard over the bay
    const bb = new THREE.Group(); const pole = new THREE.Mesh(new THREE.BoxGeometry(.2, 4, .2), M(0x333344)); pole.position.y = 2; bb.add(pole);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(4, 2, .12), [M(0x222233), M(0x222233), M(0x222233), M(0x222233), B(0xffffff, {map: boardTex()}), M(0x222233)]); panel.position.y = 4.8; bb.add(panel);
    bb.position.set(wx(COLS - 4), 0, wz(14)); bb.rotation.y = -Math.PI / 2 + .5; scene.add(bb);
    if (owned("billboard")) { const t = canvasTex(512, 256, (g, w, h) => { g.fillStyle = "#00c2a8"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "800 46px -apple-system,Arial"; g.fillText("99 KG BY JULY", w / 2, 110); g.font = "700 30px -apple-system,Arial"; g.fillText("one day at a time", w / 2, 170); });
      const b2 = bb.clone(); b2.children[1].material = [M(0x222233), M(0x222233), M(0x222233), M(0x222233), B(0xffffff, {map: t}), M(0x222233)]; b2.position.set(wx(COLS - 4), 0, wz(4)); scene.add(b2); }
    // streetlights
    for (let c = 1; c < COLS - 3; c += 4) for (const r of [8, 20]) { if (solid(c, r)) continue; const L = CityArt.streetLamp(); L.position.set(wx(c), .06, wz(r)); L.rotation.y = r === 8 ? -Math.PI / 2 : Math.PI / 2; scene.add(L); }
    // palms
    palms = []; const spots = [[1, 8], [5, 8], [9, 8], [13, 8], [17, 8], [21, 8], [25, 8], [29, 8], [1, 20], [9, 20], [12, 11], [20, 11], [24, 11], [30, 11], [30, 17], [12, 17], [20, 17], [24, 20]];
    if (owned("palms")) spots.push([3, 11], [7, 11], [15, 11], [17, 11], [27, 11], [3, 17], [7, 17], [27, 17]);
    for (const [c, r] of spots) if (grid[r] && grid[r][c] === "." && !BLD.some(b => Math.abs(c - b.dc) <= 1 && Math.abs(r - b.ar) <= 1)) { const p = palm(wx(c), wz(r)); scene.add(p); palms.push(p); grid[r][c] = "t"; }
    if (owned("fountain")) { const f = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.1, .4, 20), M(0x9a95b8)); f.position.set(wx(16.5), .2, wz(14.2)); scene.add(f);
      const water = new THREE.Mesh(new THREE.CylinderGeometry(.85, .85, .06, 20), B(0x6fe3ff, {transparent: true, opacity: .85})); water.position.set(wx(16.5), .42, wz(14.2)); water.name = "fwater"; scene.add(water); }
    // parked cars outside the garage
    const owns = SHOP.filter(s => s.cat === "garage" && owned(s.id)); owns.forEach((s, i) => { const k = car(s.color); k.position.set(wx(3 + i * 1.6), 0, wz(20)); k.rotation.y = Math.PI / 2; scene.add(k); });
    // traffic
    cars = []; const loop = [[10.5, 9.5], [22.5, 9.5], [22.5, 18.5], [10.5, 18.5]].map(([c, r]) => new THREE.Vector3(c - COLS / 2, 0, r - ROWS / 2));
    const outer = [[-1, 9.5], [30, 9.5]].map(([c, r]) => new THREE.Vector3(c - COLS / 2, 0, r - ROWS / 2));
    [0x5f27cd, 0xff9f43, 0x10ac84, 0xee5253, 0x48dbfb].forEach((col, i) => { const k = car(col); k.userData = {pts: i % 2 ? loop : loop.slice().reverse(), i: i % 4, t: Math.random(), v: .9 + Math.random() * .6}; scene.add(k); cars.push(k); });
    // people
    npcs = []; const looks = [[0x2e86de, 0x34495e, 0xf1c27d, 0x6b3e26], [0xf39c12, 0x2c3e50, 0xe0ac69, 0x1e1e1e], [0x27ae60, 0x7f8c8d, 0x8d5524, 0x1e1e1e], [0x8e44ad, 0x2d3436, 0xffdbac, 0xd4a017], [0xe84393, 0x34495e, 0xc68642, 0x3b2314], [0x00cec9, 0x2d3436, 0x8d5524, 0x111111]];
    const walkable = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (grid[r][c] === "." && (ROADS_R.some(x => Math.abs(x - r) === 1) || ROADS_C.some(x => Math.abs(x - c) === 1))) walkable.push([c, r]);
    for (let i = 0; i < 8; i++) { const L = looks[i % looks.length], n = blocky(L[0], L[1], L[2], L[3], {seed: 11 + i * 37}); n.scale.setScalar(.9); const [c, r] = walkable[(i * 37) % walkable.length]; n.position.set(wx(c), 0, wz(r)); n.userData.route = []; n.userData.wait = Math.random() * 2; n.userData.walk = walkable; n.userData.name = NAMES[i % NAMES.length]; scene.add(n); npcs.push(n); }
    // stars
    const sg = new THREE.BufferGeometry(), pts = []; for (let i = 0; i < 300; i++) { const a = Math.random() * Math.PI * 2, e = .25 + Math.random() * .9; pts.push(Math.cos(a) * 70 * Math.cos(e), 70 * Math.sin(e), Math.sin(a) * 70 * Math.cos(e)); }
    sg.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)); const stars = new THREE.Points(sg, new THREE.PointsMaterial({color: 0xffffff, size: .35, transparent: true, opacity: .8, fog: false})); stars.name = "stars"; scene.add(stars);
    // player (if a saved spot is now blocked, step back onto the road)
    if (blocked(P.x, P.z)) { P.x = wx(11); P.z = wz(14); }
    const fit = SHOP.find(s => s.id === cfg().outfit && owned(s.id));
    player = blocky(fit ? fit.color : 0xc0392b, 0x2d3a6b, 0x8d5a3b, 0x1e1e1e, ME); player.position.set(P.x, 0, P.z); player.rotation.order = "YXZ"; scene.add(player);
    const ring = new THREE.Mesh(new THREE.RingGeometry(.32, .4, 28), B(0xffd23f, {transparent: true, opacity: .8})); ring.rotation.x = -Math.PI / 2; ring.position.y = .05; player.add(ring);
    realism(scene, 3); applyEnv(true);
    cam = new THREE.PerspectiveCamera(46, 16 / 10, .1, 200); camPos = new THREE.Vector3(P.x + 14, 18, P.z + 18); cam.position.copy(camPos);
    needBuild = false; intro = 1.6;
  }

  /* ---------- interiors ---------- */
  function buildRoom(b) {
    if (typeof RoomArt !== "undefined" && RoomArt) { const shirt = (SHOP.find(x => x.id === cfg().outfit && owned(x.id)) || {}).color || 0xc0392b; roomCam = new THREE.PerspectiveCamera(50, 16 / 10, .1, 100); const rs = RoomArt.build(b, {blocky, car, shirt}); realism(rs, 3.5); return rs; }
    const s = new THREE.Scene(); s.background = new THREE.Color(0x15122a);
    s.add(new THREE.HemisphereLight(0xfff3e0, 0x3a3050, .85)); const key = new THREE.PointLight(0xffe2b8, .9, 30); key.position.set(0, 4, 2); s.add(key);
    const W = 12, D = 8, H = 4.4, wallC = {lecture: 0xe9e4da, gym: 0x2c2f45, bank: 0xe8e6dd, home: 0xf1e6f5, hall: 0xece6d8, kitchen: 0xfff1df, garage: 0x2b2b38, shop: 0xfbe9f1}[b.room];
    const floorC = {lecture: 0x8a6a4a, gym: 0x1f1f28, bank: 0xbab4a4, home: 0xa77f5a, hall: 0x7a6650, kitchen: 0xd9d2c5, garage: 0x3a3a46, shop: 0xe8e0e8}[b.room];
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), M(floorC)); floor.rotation.x = -Math.PI / 2; s.add(floor);
    const wm = M(wallC, {side: THREE.DoubleSide});
    const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wm); back.position.set(0, H / 2, -D / 2); s.add(back);
    const left = new THREE.Mesh(new THREE.PlaneGeometry(D, H), wm); left.rotation.y = Math.PI / 2; left.position.set(-W / 2, H / 2, 0); s.add(left);
    const right = left.clone(); right.position.x = W / 2; right.rotation.y = -Math.PI / 2; s.add(right);
    const box = (w, h, d, c, x, y, z, o) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), Array.isArray(c) ? c : M(c, o)); m.position.set(x, y, z); s.add(m); return m; };
    const win = (x) => { const t = canvasTex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#2a1b6e"); gr.addColorStop(1, "#ff6fa8"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 9; i++) { g.fillStyle = "#1a1438"; const bw = 20 + Math.random() * 30, bh = 60 + Math.random() * 120; g.fillRect(i * 30, h - bh, bw, bh); g.fillStyle = "#ffd98a"; for (let k = 0; k < 6; k++) g.fillRect(i * 30 + 4 + Math.random() * (bw - 8), h - bh + 8 + Math.random() * (bh - 16), 3, 4); } });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.4), B(0xffffff, {map: t})); p.position.set(x - 3.2, 2.5, -D / 2 + .03); s.add(p); };
    const books = (x, z, rot) => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.6, .5), M(0x6b4a32))); const cols = [0xc0392b, 0x2980b9, 0xf1c40f, 0x27ae60, 0x8e44ad, 0xe67e22];
      for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const bk = new THREE.Mesh(new THREE.BoxGeometry(.17, .55, .36), M(cols[(i + r * 2) % cols.length])); bk.position.set(-.9 + i * .22, -.85 + r * .82, .08); g.add(bk); }
      g.position.set(x, 1.3, z); g.rotation.y = rot || 0; s.add(g); };
    if (b.room === "lecture") {
      const wb = canvasTex(1024, 512, (g, w, h) => { g.fillStyle = "#fbfbf7"; g.fillRect(0, 0, w, h); g.strokeStyle = "#1d3c8f"; g.lineWidth = 6; g.fillStyle = "#1d3c8f"; g.font = "700 46px -apple-system,Arial"; g.fillText("EC3623 · Two-period model", 40, 70);
        g.beginPath(); g.moveTo(120, 120); g.lineTo(120, 460); g.lineTo(560, 460); g.stroke(); g.font = "600 34px -apple-system,Arial"; g.fillText("c'", 80, 140); g.fillText("c", 560, 500);
        g.strokeStyle = "#c0392b"; g.beginPath(); g.moveTo(120, 160); g.lineTo(500, 460); g.stroke(); g.strokeStyle = "#27ae60"; g.beginPath(); g.moveTo(180, 150); g.quadraticCurveTo(250, 380, 520, 420); g.stroke();
        g.fillStyle = "#c0392b"; g.fillText("slope −(1+r)", 330, 250); g.fillStyle = "#1d3c8f"; g.font = "600 30px -apple-system,Arial";
        ["MRS = 1 + r", "c + c'/(1+r) = we", "Ricardian equivalence:", "timing of taxes doesn't matter", "…unless r₁ < r₂ (T4)"].forEach((t, i) => g.fillText(t, 620, 170 + i * 56)); });
      box(7, 3, .1, [M(0xdddddd), M(0xdddddd), M(0xdddddd), M(0xdddddd), B(0xffffff, {map: wb}), M(0xdddddd)], -.5, 2.3, -D / 2 + .08);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const x = -4 + c * 2.5, z = -1 + r * 1.6; box(1.8, .08, .6, 0xd8c3a0, x, .78, z); box(.08, .76, .5, 0x555555, x - .8, .38, z); box(.08, .76, .5, 0x555555, x + .8, .38, z);
        box(.45, .32, .02, 0x22252f, x - .3, .98, z - .08).rotation.x = -.25; box(.5, .5, .5, 0x2d3a6b, x, .25, z + .65); }
      books(-W / 2 + .3, -1.5, Math.PI / 2); win(-1.4); win(1.4);
    } else if (b.room === "gym") {
      for (let i = 0; i < 3; i++) { box(1.6, .14, .6, 0x555566, -4 + i * 3, .7, -2.8); box(.1, 1.8, .1, 0x888899, -4.6 + i * 3, .9, -3.2); box(.1, 1.8, .1, 0x888899, -3.4 + i * 3, .9, -3.2); box(1.6, .06, .06, 0xcccccc, -4 + i * 3, 1.5, -3.2); }
      for (let i = 0; i < 3; i++) { box(1.8, .3, .7, 0x1c1c22, -3 + i * 3, .4, 1.5); box(.1, 1.2, .1, 0x333333, -3.7 + i * 3, .9, 1.2); box(.7, .4, .1, 0x00d2ff, -3 + i * 3, 1.5, 1.15).material = B(0x00d2ff); }
      box(W - 1, 2.2, .05, 0x9fb6d8, 0, 2, -D / 2 + .05).material = M(0x9fb6d8, {metalness: .9, roughness: .1});
      if (owned("gym_rack")) { box(.12, 2.6, .12, 0xd63031, 4, 1.3, -2); box(.12, 2.6, .12, 0xd63031, 5.4, 1.3, -2); box(1.8, .08, .08, 0xdddddd, 4.7, 1.6, -2); }
      win(0);
    } else if (b.room === "home") {
      const has = owned;
      has("bed") ? (box(2.4, .5, 3.4, 0x6b8fc2, 3.8, .45, -1.8), box(2.4, 1.2, .2, 0x5b4636, 3.8, .8, -3.5), box(.9, .2, .5, 0xffffff, 3.3, .8, -3), box(.9, .2, .5, 0xffffff, 4.3, .8, -3)) : box(1.6, .35, 3, 0x9a9a9a, 4.2, .2, -2);
      if (has("desk")) { box(2.2, .1, .9, 0x7a5233, -3.6, .85, -3.3); box(.1, .82, .8, 0x7a5233, -4.6, .42, -3.3); box(.1, .82, .8, 0x7a5233, -2.6, .42, -3.3); box(.9, .6, .05, 0x111111, -3.6, 1.3, -3.6); }
      if (has("lamp")) { box(.06, .6, .06, 0x333333, -2.9, 1.2, -3.4); const l = new THREE.PointLight(0xffd27a, .8, 5); l.position.set(-2.9, 1.6, -3.2); s.add(l); box(.3, .2, .3, 0xffd54a, -2.9, 1.55, -3.4).material = B(0xffd54a); }
      if (has("plant")) { box(.4, .5, .4, 0xa0522d, -5.2, .25, 2.8); box(.7, .8, .7, 0x3f8f4f, -5.2, .95, 2.8); }
      if (has("rug")) { const r = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, .02, 32), M(0xb5483c)); r.scale.z = .6; r.position.set(0, .01, .5); s.add(r); }
      if (has("shelf")) books(-W / 2 + .3, 0, Math.PI / 2);
      if (has("poster")) { const pt = canvasTex(256, 360, (g, w, h) => { g.fillStyle = "#14213d"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd23f"; g.font = "800 46px Arial"; g.textAlign = "center"; g.fillText("CLASS OF", w / 2, 130); g.fillText("2027", w / 2, 200); });
        const p = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.4), B(0xffffff, {map: pt})); p.position.set(1, 2.5, -D / 2 + .03); s.add(p); }
      if (has("chair")) { box(1.2, .5, 1, 0x6b9e5e, -1, .4, 1.6); box(1.2, .8, .25, 0x6b9e5e, -1, .9, 2.05); }
      if (has("tv")) { box(2, 1.1, .08, 0x111111, -1, 2.2, -D / 2 + .06); }
      has("window") ? (win(-1), win(1.2)) : win(0);
    } else if (b.room === "bank") {
      box(6, 1.1, .8, 0x3c6e5a, 0, .55, -1.8); box(6, .06, .9, 0xd4c08a, 0, 1.13, -1.8);
      const v = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, .25, 28), M(0x9aa3ad, {metalness: .9, roughness: .3})); v.rotation.x = Math.PI / 2; v.position.set(3.5, 2, -D / 2 + .15); s.add(v);
      const coins = Math.min(60, Math.floor(economy().coins / 10)); for (let i = 0; i < coins; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, .04, 12), M(0xffd23f, {metalness: .8, roughness: .3})); c.position.set(-3 + (i % 6) * .3, 1.2 + Math.floor(i / 6) * .045, -1.8 + ((i * 7) % 3) * .1); s.add(c); }
    } else if (b.room === "kitchen") {
      box(W - 1, .95, .8, 0xffffff, 0, .48, -D / 2 + .5); box(W - 1, .06, .9, 0x6d6d6d, 0, .98, -D / 2 + .5); box(1.1, 2.4, .8, 0xdfe6e9, 5, 1.2, -D / 2 + .5).material = M(0xdfe6e9, {metalness: .5, roughness: .3});
      box(2.4, .08, 1.4, 0x8a6a4a, 0, .8, 1); for (const x of [-.7, .7]) { box(.5, .02, .5, 0xffffff, x, .86, 1); box(.3, .06, .3, 0xf39c12, x, .9, 1); }
      win(0);
    } else if (b.room === "hall") {
      const t = canvasTex(1024, 512, (g, w, h) => { g.fillStyle = "#2b2236"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd23f"; g.font = "800 52px Arial"; g.fillText("THIS WEEK", 40, 80);
        const days = []; for (let i = 6; i >= 0; i--) days.push(addDays(ds(new Date()), -i));
        days.forEach((d, i) => { const it = itemsFor(d), dn = it.filter(x => statusOf(x, d).s === "done").length, tot = it.length || 1; g.fillStyle = "#ece8ff"; g.font = "600 30px Arial"; g.fillText(nice(d).split(" ").slice(0, 2).join(" "), 40, 150 + i * 50);
          g.fillStyle = "#3a3156"; g.fillRect(260, 125 + i * 50, 600, 30); g.fillStyle = "#39d98a"; g.fillRect(260, 125 + i * 50, 600 * dn / tot, 30); }); });
      box(7, 3.4, .1, [M(0x333333), M(0x333333), M(0x333333), M(0x333333), B(0xffffff, {map: t}), M(0x333333)], 0, 2.2, -D / 2 + .08);
      for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) box(.6, .5, .6, 0x7a3b3b, -3.5 + c * 1.4, .25, 1 + r * 1.5);
    } else {
      const owns = SHOP.filter(x => x.cat === "garage" && (b.room === "shop" || owned(x.id)));
      owns.forEach((x, i) => { const k = car(x.color); k.scale.setScalar(2.2); k.position.set(-4 + i * 2.8, 0, 0); k.rotation.y = .5; s.add(k); });
      if (!owns.length) { const k = car(0x444455); k.scale.setScalar(2.2); k.position.set(0, 0, 0); k.children.forEach(m => { if (m.material) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = .25; } }); s.add(k); }
      box(W - 1, .06, .06, 0xff4fa3, 0, 3.8, -D / 2 + .1).material = B(b.trim);
    }
    const me = blocky((SHOP.find(x => x.id === cfg().outfit && owned(x.id)) || {}).color || 0xc0392b, 0x2d3a6b, 0x8d5a3b, 0x1e1e1e, ME); me.position.set(0, 0, 2.6); me.rotation.y = Math.PI; s.add(me); s.userData.me = me;
    roomCam = new THREE.PerspectiveCamera(50, 16 / 10, .1, 100); s.userData.t = 0; return s;
  }

  /* ---------- overlays ---------- */
  function rowsFor(cats, date, keep) {
    const items = itemsFor(date).filter(i => cats.includes(i.cat) && (!keep || keep(i)));
    if (!items.length) return `<p class="small muted">Nothing here today.</p>`;
    return items.map(it => { const st = statusOf(it, date), xp = XP[it.cat] || 0, co = COIN[it.cat] || 0;
      return `<div class="qrow ${st.s || ""}"><div class="qtxt">${esc(it.text)}${st.info ? `<br><span class="small muted">${esc(st.info)}</span>` : ""}</div><span class="qxp">+${xp} XP · ${co}c</span>
        ${st.manual ? `<div class="qbtn"><button class="sm ${st.s === "done" ? "main" : ""}" data-set="done" data-id="${esc(it.id)}">✓ Done</button><button class="sm" data-set="missed" data-id="${esc(it.id)}">Missed</button></div>` : `<span class="st ${st.s || "open"}">${st.s === "done" ? "Done" : st.s === "missed" ? "Missed" : "Open"}</span>`}
        ${st.s === "missed" ? `<div class="reason"><input id="r_${esc(it.id)}" placeholder="What happened? (required)" value="${esc(st.reason)}"><button class="sm" data-reason="${esc(it.id)}">Save</button></div>` : ""}</div>`; }).join("");
  }
  function panelHTML(b) {
    const d = ds(new Date());
    let body = "";
    if (b.id === "uni") body = rowsFor(["uni"], d) + `<div class="qlinks"><a href="macro/index.html">Macro Hall</a><a href="info/index.html">Info Hall</a><a href="mock/index.html">Exam Hall</a></div>` +
      `<p class="small muted">${(cfg().events || []).filter(e => /EC3617|EC3612/.test(e.text)).map(e => `${esc(nice(e.date))}: ${esc(e.text)}`).join("<br>")}</p>`;
    else if (b.id === "gym") body = rowsFor(["health"], d, i => !/^(kcal|protein|fibre)$/.test(i.auto || "")) + healthForm(d, S.health[d] || {});
    else if (b.id === "kitchen") body = rowsFor(["health"], d, i => /^(kcal|protein|fibre)$/.test(i.auto || "")) + healthForm(d, S.health[d] || {});
    else if (b.id === "home") body = rowsFor(["rules"], d) + `<p class="small">Bed streak: <b>${economy().streak}</b> nights.</p>`;
    else if (b.id === "bank") body = vMoney() + milestonesHTML();
    else if (b.id === "hall") body = vWeek();
    else if (b.id === "library") body = readingHTML();
    else if (b.id === "garage") body = vShop();
    else body = vShop();
    return `<div class="phead"><span class="small muted">From your Revision tracker · ${esc(b.name)}</span><button class="sm" id="exitRoom" title="Leave (L)">← City <small>(L)</small></button></div>${body}`;
  }
  function weekBars() {
    const t = ds(new Date()), days = []; for (let d = weekStart(t); d <= t; d = addDays(d, 1)) days.push(d);
    const count = (cat, filt) => { let dn = 0, tot = 0; for (const d of days) for (const it of itemsFor(d).filter(i => i.cat === cat && (!filt || filt(i)))) { tot++; if (statusOf(it, d).s === "done") dn++; } return [dn, tot]; };
    const mins = S.sessions.filter(s => days.includes(s.date)).reduce((a, s) => a + (s.mins || 0), 0);
    const bars = [["Uni blocks", ...count("uni")], ["Sleep rules", ...count("rules")], ["Health targets", ...count("health")], ["Money rule", ...count("money")]];
    return `<div class="phase"><b>This week</b>${bars.map(([l, a, b]) => `<div class="pbar"><span>${l}</span><i><em style="width:${b ? Math.round(a / b * 100) : 0}%"></em></i><span>${a}/${b}</span></div>`).join("")}<div class="pbar"><span>Study</span><span class="small">${Math.round(mins)} min logged</span></div></div>`;
  }
  function hud() {
    const e = economy();
    return `<div class="chud"><div><span class="lbl">XP</span><b>${e.xp}</b><i class="xp"><em style="width:${Math.round(e.into / e.need * 100)}%"></em></i></div><div><span class="lbl">Level</span><b>${e.level}</b></div><div><span class="lbl">Coins</span><b class="gold">${fmtC(e.coins)}</b></div><div><span class="lbl">Rep</span><b>★ ${life.rep}</b></div><div><span class="lbl">Bed streak</span><b>${e.streak} ${e.streak === 1 ? "night" : "nights"}</b></div><div class="small muted">${S.db ? "Saved to your account" : "Not saving"}</div></div>`;
  }
  function overlays() {
    if (!host) return; clHUD();
    const h = host.querySelector(".ov-hud"), w = host.querySelector(".ov-week"), p = host.querySelector(".ov-panel"), go = host.querySelector(".ov-go");
    h.innerHTML = hud();
    for (const sel of [".ov-fly", ".ov-chatbtn"]) { const el = host.querySelector(sel); if (el) el.style.display = mode === "city" ? "" : "none"; }
    if (mode !== "city") for (const sel of [".ov-talk", ".ov-errand", ".ov-chat", ".ov-updown"]) { const el = host.querySelector(sel); if (el) el.style.display = "none"; } else { const er = host.querySelector(".ov-errand"); if (er) { er.textContent = errandText(); er.style.display = life.active ? "" : "none"; } const ud = host.querySelector(".ov-updown"); if (ud) ud.style.display = fly.on ? "" : "none"; }
    if (mode === "arena") { h.style.display = w.style.display = p.style.display = go.style.display = "none"; return; }
    h.style.display = "";
    if (mode === "city") { w.innerHTML = weekBars(); w.style.display = ""; p.style.display = "none"; go.style.display = near ? "" : "none"; if (near) go.textContent = `Walk into ${near.name}`; }
    else { w.style.display = "none"; go.style.display = "none"; p.style.display = ""; const a = document.activeElement; if (!(a && p.contains(a) && /INPUT|SELECT/.test(a.tagName))) p.innerHTML = panelHTML(room); }
  }

  /* ---------- flying: double-tap ⌘ (Space up, Shift down) ---------- */
  const fly = {on: false, landing: false, y: 0, alt: 3.2, metaT: 0, clean: false};
  function toggleFly() { if (mode !== "city" || !player) return; if (!fly.on) { fly.on = true; fly.landing = false; fly.alt = Math.max(fly.alt, 3.2); toast("Flying. Space to go up, Shift to go down, double-tap ⌘ to land."); }
    else { fly.on = false; fly.landing = true; fly.alt = 0; } syncFlyBtns(); }
  function nearestFree() { const [c0, r0] = tileOf(P.x, P.z); for (let rad = 0; rad < 12; rad++) for (let dr = -rad; dr <= rad; dr++) for (let dc = -rad; dc <= rad; dc++) { if (Math.max(Math.abs(dr), Math.abs(dc)) !== rad) continue; const c = c0 + dc, r = r0 + dr; if (!solid(c, r) && !BLD.some(b => b.dc === c && b.dr === r)) return [wx(c), wz(r)]; } return [wx(11), wz(14)]; }
  function flyPose(ch, moving, t) { const u = ch.userData; const up = moving ? -2.9 : -.5 + Math.sin(t * 2) * .1; u.armL.rotation.x = u.armR.rotation.x = up; u.armL.rotation.z = -.15; u.armR.rotation.z = .15; u.legL.rotation.x = .25 + Math.sin(t * 3) * .05; u.legR.rotation.x = .3 - Math.sin(t * 3) * .05;
    if (u.kneeL) { u.kneeL.rotation.x = .3; u.kneeR.rotation.x = .4; } ch.rotation.x = moving ? .55 : 0; }
  function syncFlyBtns() { if (!host) return; const b = host.querySelector(".ov-fly"); if (b) { b.textContent = fly.on ? "Land" : "Fly"; b.classList.toggle("on", fly.on); } const ud = host.querySelector(".ov-updown"); if (ud) ud.style.display = fly.on ? "" : "none"; }

  /* ---------- people: speech bubbles, chat, errands ---------- */
  const NAMES = ["Amara", "Jay", "Priya", "Sam", "Leo", "Zara", "Omar", "Mei"];
  const ERRANDS = [
    {type: "fetch", bld: "kitchen", item: "a protein shake", ask: "Could you grab me a protein shake from the Diner?"},
    {type: "fetch", bld: "kitchen", item: "a chicken wrap", ask: "I'm starving. Can you get me a chicken wrap from the Diner?"},
    {type: "fetch", bld: "library", item: "Williamson's Macroeconomics", ask: "Can you borrow Williamson's Macroeconomics from the Library for me?"},
    {type: "fetch", bld: "uni", item: "my T5 lecture notes", ask: "I left my T5 lecture notes in the Uni Tower. Could you grab them?"},
    {type: "fetch", bld: "gym", item: "my gym bag", ask: "I left my gym bag at the Gym. Mind fetching it?"},
    {type: "fetch", bld: "shop", item: "a phone charger", ask: "My phone's on 2%. Could you pick up a charger from the Shop?"},
    {type: "deliver", bld: "bank", item: "a cheque", ask: "Could you pay this cheque in at the Bank for me?"},
    {type: "deliver", bld: "library", item: "an overdue book", ask: "This book is overdue. Can you return it to the Library?"},
    {type: "deliver", bld: "hall", item: "a council form", ask: "Can you drop this form at the Town Hall for me?"},
    {type: "deliver", bld: "garage", item: "the car keys", ask: "Can you take these keys to the Garage?"},
    {type: "deliver", bld: "uni", item: "an essay", ask: "Could you hand my essay in at the Uni Tower? It's due today!"}];
  const AMBIENT = ["Exams are coming up fast.", "Has anyone seen the bus?", "The Gym's packed today.", "EC3623 is on 13 January, right?", "I need a coffee. Before 16:00, obviously.", "These city lights are something else.", "Did you finish your blocks today?", "I'm heading to the Library later.", "The Arena is mad. First to five!", "Bed by 23:00. That's the rule.", "Anyone want to split a chicken wrap?", "I swear the bank's vault is full of gold."];
  const REPLIES = [[/\b(hi|hey|hello|yo|salam|hiya|wagwan)\b/i, ["Hey!", "Yo! What's good?", "Hiya!", "Salam!"]], [/help|errand|job|need|favour|favor/i, null],
    [/exam|revis|macro|study|block|ec36|uni/i, ["Lock in. The blocks won't do themselves.", "Exam season. No excuses.", "Just do the next block."]], [/gym|lift|weight|run|steps/i, ["Leg day?", "12k steps or it didn't happen.", "Gym after the blocks."]],
    [/tired|sleep|bed/i, ["Go to bed by 23:00. Seriously.", "Sleep is revision too."]], [/food|hungry|eat/i, ["The Diner does a mean protein bowl.", "Eat something with protein."]],
    [/thank|cheers|\bty\b/i, ["Any time!", "No worries!"]], [/bye|later|see ya|cya/i, ["Later!", "Catch you around."]], [/arena|fight|1v1|gun|sword/i, ["Run me a 1v1 later.", "Nightmare bot is cheating, I swear."]]];
  const DEFAULT_REPLY = ["Ha, true.", "Say less.", "No way!", "Fair enough.", "Facts.", "Hmm, interesting."];
  const life = {active: null, offerT: 8, rep: (() => { try { return +localStorage.getItem("hq-rep") || 0; } catch (e) { return 0; } })(), pending: [], confetti: [], nearN: null};
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const bname = id => (BLD.find(b => b.id === id) || {}).name || id;
  function wrap(text, n) { const out = []; let line = ""; for (const w of String(text).split(/\s+/)) { if ((line + " " + w).trim().length > n && line) { out.push(line); line = w; } else line = (line + " " + w).trim(); } if (line) out.push(line); return out.slice(0, 4); }
  function bubble(obj, text, secs, who) { const u = obj.userData; if (!u.bub) { const c = document.createElement("canvas"); c.width = 512; c.height = 256; const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
      u.bub = new THREE.Sprite(new THREE.SpriteMaterial({map: t, transparent: true, depthWrite: false, depthTest: false, sizeAttenuation: false})); u.bub.renderOrder = 20; u.bub.center.set(.5, 0); obj.add(u.bub); u.bubC = c; u.bubTex = t; }
    const g = u.bubC.getContext("2d"), lines = wrap(text, 26); g.clearRect(0, 0, 512, 256); g.font = "600 30px -apple-system,Segoe UI,Arial"; const w = Math.min(500, Math.max(120, ...lines.map(l => g.measureText(l).width)) + 40), h = lines.length * 38 + (who ? 66 : 30);
    const x = (512 - w) / 2, y = 236 - h; g.fillStyle = "rgba(0,0,0,.25)"; g.beginPath(); g.roundRect ? g.roundRect(x + 3, y + 5, w, h, 22) : g.rect(x + 3, y + 5, w, h); g.fill();
    g.fillStyle = "#ffffff"; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, 22) : g.rect(x, y, w, h); g.fill(); g.beginPath(); g.moveTo(246, y + h - 1); g.lineTo(256, 254); g.lineTo(268, y + h - 1); g.fill();
    let ty = y + 40; if (who) { g.fillStyle = who === "You" ? "#2b6cff" : "#c2185b"; g.font = "800 24px -apple-system,Arial"; g.fillText(who, x + 20, y + 34); ty += 34; g.font = "600 30px -apple-system,Segoe UI,Arial"; }
    g.fillStyle = "#1a1530"; lines.forEach((l, i) => g.fillText(l, x + 20, ty + i * 38)); u.bubTex.needsUpdate = true;
    const sc = 1 / (obj.scale.x || 1); u.bub.scale.set(.42, .21, 1); u.bub.position.y = 1.62 * sc; u.bub.visible = true; u.bubT = secs || 3.5; }
  function confetti(at) { for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.07, .07, .02), B([0xffd23f, 0xff4fa3, 0x39d0ff, 0x39ff88, 0xffffff][i % 5])); m.position.copy(at); m.position.y += 1.6; scene.add(m); life.confetti.push({m, v: new THREE.Vector3((Math.random() - .5) * 3, 2 + Math.random() * 2.5, (Math.random() - .5) * 3), life: 1.6}); } }
  function errandText() { const a = life.active; if (!a) return ""; return a.type === "fetch" ? (a.have ? `Errand: take ${a.item} back to ${a.who}` : `Errand for ${a.who}: get ${a.item} from the ${bname(a.bld)}`) : `Errand for ${a.who}: drop ${a.item} at the ${bname(a.bld)}`; }
  function lifeHUD() { if (!host) return; const e = host.querySelector(".ov-errand"); if (e) { e.textContent = errandText(); e.style.display = life.active && mode === "city" ? "" : "none"; } overlays(); }
  function offerTo(n, t) { const u = n.userData; u.offer = t || pick(ERRANDS.filter(x => BLD.some(b => b.id === x.bld))); u.asked = false; if (!u.mark) { u.mark = sprite("?", "#1a1530", "#ffd23f", .5); u.mark.scale.set(.5, .5, 1); n.add(u.mark); } u.mark.position.y = 2.25; u.mark.visible = true; }
  function accept(n) { const u = n.userData; life.active = Object.assign({npc: n, who: u.name, have: u.offer.type === "deliver"}, u.offer); u.offer = null; u.asked = false; if (u.mark) u.mark.visible = false; u.hold = true; bubble(n, "Legend, thank you!", 3, u.name); lifeHUD(); }
  function complete() { const a = life.active; if (!a) return; const n = a.npc, u = n.userData; life.rep++; try { localStorage.setItem("hq-rep", life.rep); } catch (e) {} u.hold = false; u.wait = 2;
    bubble(n, pick(["You're a lifesaver!", "Thank you so much!", "Legend. I owe you one!", "Perfect, cheers!"]), 4, u.name); confetti(n.position); toast(`Errand done for ${u.name}. +1 Rep (Rep ★ ${life.rep}).`); life.active = null; life.offerT = 35; lifeHUD(); }
  function reply(n, text) { const u = n.userData; let say = null;
    for (const [re, lines] of REPLIES) if (re.test(text)) { if (!lines) { if (life.active) say = life.active.npc === n ? (life.active.have ? "Have you got it? Press E to hand it over." : "Still waiting on that one!") : "You're already helping someone!"; else { if (!u.offer) offerTo(n); u.asked = true; say = u.offer.ask + " (E to accept)"; } } else say = pick(lines); break; }
    life.pending.push({n, text: say || pick(DEFAULT_REPLY), t: .7}); }
  function talk(n) { const u = n.userData; u.talkT = 4; u.route = []; n.rotation.y = Math.atan2(P.x - n.position.x, P.z - n.position.z); P.yaw = Math.atan2(n.position.x - P.x, n.position.z - P.z);
    if (life.active && life.active.npc === n) { if (life.active.type === "fetch" && life.active.have) complete(); else bubble(n, life.active.type === "fetch" ? `Still need ${life.active.item} from the ${bname(life.active.bld)}!` : `Did you drop it at the ${bname(life.active.bld)} yet?`, 3, u.name); return; }
    if (u.offer && !life.active) { if (!u.asked) { u.asked = true; bubble(n, u.offer.ask + " (E to accept)", 7, u.name); } else accept(n); return; }
    bubble(player, pick(["Hey!", "Yo!", "You good?"]), 2, "You"); life.pending.push({n, text: pick(REPLIES[0][1]) + " " + pick(AMBIENT), t: .7}); }
  function onEnterBuilding(b) { if (b.id === "kitchen" && CL.hunger < 90) { if (CL.cash >= PAY.meal) { CL.cash -= PAY.meal; CL.hunger = 100; clSave(); clToast(`Proper meal at the Diner: hunger full. -$${PAY.meal}.`); } else clToast(`A Diner meal is $${PAY.meal}. Earn cash with a job (Job button).`); }
    if (b.id === "home" && CL.sleep < 100) { CL.sleep = Math.min(100, CL.sleep + 15); clSave(); }
    const a = life.active; if (!a || a.bld !== b.id) return; if (a.type === "fetch" && !a.have) { a.have = true; toast(`Picked up ${a.item}. Take it back to ${a.who}.`); lifeHUD(); } else if (a.type === "deliver") { toast(`Dropped off ${a.item} at the ${b.name}.`); complete(); } }
  function stepLife(dt, t) {
    life.offerT -= dt; if (life.offerT <= 0 && !life.active && !npcs.some(n => n.userData.offer)) { offerTo(pick(npcs)); life.offerT = 45; }
    let near = null, nd = 1.7; for (const n of npcs) { const u = n.userData, d = Math.hypot(n.position.x - P.x, n.position.z - P.z); if (d < nd && !fly.on && !fly.landing) { nd = d; near = n; }
      if (u.mark && u.mark.visible) u.mark.position.y = 2.25 + Math.sin(t * 4) * .08;
      if (u.bubT > 0) { u.bubT -= dt; if (u.bubT <= 0) u.bub.visible = false; } else if (d < 9 && Math.random() < dt / 30 && !npcs.some(o => o !== n && o.userData.bubT > 0)) bubble(n, pick(AMBIENT), 3.5, u.name);
      if (u.talkT > 0) u.talkT -= dt; }
    const pu = player.userData; if (pu.bubT > 0) { pu.bubT -= dt; if (pu.bubT <= 0) pu.bub.visible = false; }
    life.pending = life.pending.filter(p => { p.t -= dt; if (p.t <= 0) { bubble(p.n, p.text, 4, p.n.userData.name); return false; } return true; });
    life.confetti = life.confetti.filter(c => { c.life -= dt; c.v.y -= 6 * dt; c.m.position.addScaledVector(c.v, dt); c.m.rotation.x += dt * 8; c.m.rotation.y += dt * 6; if (c.life <= 0) { scene.remove(c.m); return false; } return true; });
    if (near !== life.nearN || (near && Math.random() < dt * 4)) { life.nearN = near; const tk = host && host.querySelector(".ov-talk"); if (tk) { tk.style.display = near && mode === "city" ? "" : "none"; if (near) { const u = near.userData; tk.textContent = (life.active && life.active.npc === near && life.active.have && life.active.type === "fetch") ? `E · Give ${life.active.item} to ${u.name}` : u.offer && !life.active ? `E · Talk to ${u.name} (needs help)` : `E · Talk to ${u.name}`; } } } }
  function openChat() { if (!host || mode !== "city") return; const box = host.querySelector(".ov-chat"); if (!box) return; box.style.display = ""; const inp = box.querySelector("input"); inp.value = ""; keys = {}; inp.focus(); }
  function sendChat(text) { text = text.trim().slice(0, 120); if (!text) return; bubble(player, text, 5, "You"); let best = null, bd = 5.5; for (const n of npcs) { const d = Math.hypot(n.position.x - P.x, n.position.z - P.z); if (d < bd) { bd = d; best = n; } }
    if (best) { const u = best.userData; u.talkT = 4; u.route = []; best.rotation.y = Math.atan2(P.x - best.position.x, P.z - best.position.z); reply(best, text); } }

  /* ---------- City Life: hunger and sleep, city cash, food carts, jobs (police, delivery), your own car ---------- */
  const CL = (() => { let st; try { st = JSON.parse(localStorage.getItem("hq-citylife")) || null; } catch (e) {} return Object.assign({cash: 120, hunger: 100, sleep: 100, job: null, arrests: 0, deliveries: 0}, st || {}); })();
  const clSave = () => { try { localStorage.setItem("hq-citylife", JSON.stringify({cash: CL.cash, hunger: CL.hunger, sleep: CL.sleep, job: CL.job, arrests: CL.arrests, deliveries: CL.deliveries})); } catch (e) {} };
  const cl = {robbers: [], robT: 6, parcel: null, carry: null, car: null, driving: false, speed: 0, carts: [], prompt: "", act: null, saveT: 5, warnT: 0, arrow: null};
  const PAY = {arrest: 40, deliver: 25, snack: 8, meal: 15};
  function clToast(msg) { if (typeof toast === "function") toast(msg); }
  function walkableNear(x, z, minD, maxD) { for (let k = 0; k < 80; k++) { const a = Math.random() * 6.283, d = minD + Math.random() * (maxD - minD), tx = x + Math.cos(a) * d, tz = z + Math.sin(a) * d; if (Math.abs(tx) < COLS / 2 - 1 && Math.abs(tz) < ROWS / 2 - 1 && !blocked(tx, tz)) return [tx, tz]; } return null; }
  function clBuild() { // food carts beside three buildings
    cl.carts = []; for (const id of ["kitchen", "uni", "shop"]) { const b = BLD.find(x => x.id === id); if (!b) continue; const x = wx(b.dc) + 2.2, z = wz(b.ar) + (b.face === "s" ? .3 : -.3); if (blocked(x, z)) continue;
      const g = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(1.1, .7, .55), M(0xe74c3c, {roughness: .6})); body.position.y = .55; g.add(body);
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.2, .06, .65), M(0xf5f0e6)); top.position.y = .93; g.add(top);
      for (const sx of [-.45, .45]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, .08, 14), M(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(sx, .17, .3); g.add(w); }
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 1.3, 6), M(0xdddddd)); pole.position.set(0, 1.55, 0); g.add(pole);
      const um = new THREE.Mesh(new THREE.ConeGeometry(.95, .4, 10, 1, true), M(0xffd23f, {side: THREE.DoubleSide})); um.position.y = 2.25; g.add(um);
      const sg = sprite("FOOD $" + PAY.snack, "#1a1530", "#ffd23f", .5); sg.position.y = 2.75; g.add(sg); g.position.set(x, 0, z); scene.add(g); cl.carts.push(g); } }
  function makeRobber() { const at = walkableNear(P.x, P.z, 10, 18); if (!at) return; const r = blocky(0x2b2b2b, 0x1a1a1a, [0xe0b48a, 0x8d5a3b, 0xc68642][Math.floor(Math.random() * 3)], 0x111111, {hat: "helmet", face: 2, seed: Math.floor(Math.random() * 1e5)});
    r.position.set(at[0], 0, at[1]); const mk = sprite("!", "#fff", "#e53935", .5); mk.scale.set(.5, .5, 1); mk.position.y = 2.1; r.add(mk); r.userData.mk = mk; r.userData.route = []; r.userData.flee = false; r.userData.caught = 0; scene.add(r); cl.robbers.push(r); bubble(r, "Nobody saw that…", 3, "Robber"); }
  function clearJobBits() { for (const r of cl.robbers) scene.remove(r); cl.robbers = []; if (cl.carry) { player.remove(cl.carry); cl.carry = null; } cl.parcel = null; }
  function setJob(j) { clearJobBits(); CL.job = j; clSave(); if (j === "police") { cl.robT = 3; clToast(`On duty: police. Find robbers (red !) and press E to arrest them. $${PAY.arrest} each.`); }
    else if (j === "delivery") { newParcel(); } else clToast("Off duty."); clHUD(); }
  function newParcel() { const ids = BLD.filter(b => b.id !== "garage").map(b => b.id); cl.parcel = {from: "garage", to: ids[Math.floor(Math.random() * ids.length)], have: false}; clToast(`Delivery job: pick up a parcel at the Garage, then take it to the ${bname(cl.parcel.to)}. $${PAY.deliver}.`); }
  function spawnCar() { if (cl.car) { scene.remove(cl.car); cl.car = null; } const at = walkableNear(P.x, P.z, 1.4, 2.6) || [P.x + 1.5, P.z]; const c = car(0x1e88e5); c.position.set(at[0], 0, at[1]); c.rotation.y = -P.yaw + Math.PI / 2; c.userData.mine = true; scene.add(c); cl.car = c; clToast("Your car is here. Walk up to it and press E to drive. E again to get out."); }
  function toggleDrive() { if (!cl.car) return; if (cl.driving) { cl.driving = false; cl.speed = 0; const h = cl.car.rotation.y, sx = cl.car.position.x + Math.sin(h) * 1.1, sz = cl.car.position.z + Math.cos(h) * 1.1; if (!blocked(sx, sz)) { P.x = sx; P.z = sz; } player.visible = true; }
    else { cl.driving = true; player.visible = false; path = []; } clHUD(); }
  function clHUD() { if (!host) return; let el = host.querySelector(".ov-life"); if (!el) return; const show = mode === "city"; el.style.display = show ? "" : "none"; const pr = host.querySelector(".ov-act"); if (pr) pr.style.display = show && cl.prompt ? "" : "none";
    if (!show) return; el.querySelector(".hb i").style.width = CL.hunger + "%"; el.querySelector(".sb i").style.width = CL.sleep + "%"; el.querySelector(".hb i").style.background = CL.hunger < 25 ? "#e53935" : "#ff9f1c"; el.querySelector(".sb i").style.background = CL.sleep < 25 ? "#e53935" : "#3d8bff";
    el.querySelector(".cash").textContent = "$" + Math.floor(CL.cash); el.querySelector("[data-cl=job]").textContent = "Job: " + ({police: "Police", delivery: "Delivery"}[CL.job] || "none"); el.querySelector("[data-cl=car]").textContent = cl.driving ? "Get out (E)" : cl.car ? "Car: walk up, E" : "Get car (V)";
    const jl = el.querySelector(".jobline"); jl.textContent = CL.job === "police" ? `Arrests ${CL.arrests}${cl.robbers.length ? " · robber " + Math.round(Math.min(...cl.robbers.map(r => Math.hypot(r.position.x - P.x, r.position.z - P.z)))) + " m away" : " · patrolling…"}` : CL.job === "delivery" && cl.parcel ? (cl.parcel.have ? `Deliver to the ${bname(cl.parcel.to)}` : "Pick up the parcel at the Garage") + ` · ${CL.deliveries} done` : ""; if (pr) pr.textContent = cl.prompt; }
  function clAct() { const a = cl.act; if (!a) return false; a(); return true; }
  function stepCityLife(dt, t) {
    // needs drain while you're in the city (about 75 min from full to empty for hunger)
    CL.hunger = Math.max(0, CL.hunger - dt * 100 / 4500); CL.sleep = Math.max(0, CL.sleep - dt * 100 / 7200);
    cl.warnT -= dt; if (cl.warnT <= 0 && (CL.hunger < 20 || CL.sleep < 20)) { cl.warnT = 25; bubble(player, CL.hunger < 20 ? "I'm starving… food cart or Diner." : "So tired… I need my bed at Home.", 4, "You"); }
    cl.saveT -= dt; if (cl.saveT <= 0) { cl.saveT = 5; clSave(); }
    let prompt = "", act = null; const near2 = (o, d) => Math.hypot(o.position.x - P.x, o.position.z - P.z) < d;
    // police: robbers wander, flee when you get close, E to arrest
    if (CL.job === "police") { cl.robT -= dt; if (cl.robT <= 0 && cl.robbers.length < 2) { makeRobber(); cl.robT = 20 + Math.random() * 20; }
      for (const r of cl.robbers.slice()) { const u = r.userData; u.mk.position.y = 2.1 + Math.sin(t * 5) * .08; if (u.bubT > 0) { u.bubT -= dt; if (u.bubT <= 0) u.bub.visible = false; }
        if (u.caught) { u.caught -= dt; walk(r, false, dt); if (u.caught <= 0) { scene.remove(r); cl.robbers.splice(cl.robbers.indexOf(r), 1); } continue; }
        const d = Math.hypot(r.position.x - P.x, r.position.z - P.z); u.flee = d < 6;
        if (u.flee) { const ax = r.position.x - P.x, az = r.position.z - P.z, L = Math.hypot(ax, az) || 1, sp = 2.9 * dt; let nx = r.position.x + ax / L * sp, nz = r.position.z + az / L * sp;
          if (blocked(nx, nz) || Math.abs(nx) > COLS / 2 - 1 || Math.abs(nz) > ROWS / 2 - 1) { const side = Math.sin(t + u.ph) > 0 ? 1 : -1; nx = r.position.x - az / L * sp * side; nz = r.position.z + ax / L * sp * side; }
          if (!blocked(nx, nz)) { r.position.x = nx; r.position.z = nz; } r.rotation.y = Math.atan2(ax, az); walk(r, true, dt * 1.6); }
        else { if (!u.route.length) { const go = walkableNear(r.position.x, r.position.z, 3, 8); if (go) { const [sc, sr] = tileOf(r.position.x, r.position.z), [tc, tr] = tileOf(go[0], go[1]); u.route = bfs(sc, sr, tc, tr).slice(0, 12); } walk(r, false, dt); }
          else { const [c, rr] = u.route[0], ex = wx(c) - r.position.x, ez = wz(rr) - r.position.z, dd = Math.hypot(ex, ez); if (dd < .06) u.route.shift(); else { r.position.x += ex / dd * 1.4 * dt; r.position.z += ez / dd * 1.4 * dt; r.rotation.y = Math.atan2(ex, ez); walk(r, true, dt * .8); } } }
        if (!cl.driving && d < 1.5) { prompt = "E · Arrest the robber"; act = () => { u.caught = 2; u.mk.visible = false; bubble(r, pick(["Alright, alright!", "You got me…", "I want my lawyer!"]), 2, "Robber"); CL.cash += PAY.arrest; CL.arrests++; clSave(); confetti(r.position); clToast(`Arrested! +$${PAY.arrest} (arrests: ${CL.arrests}).`); }; } } }
    // delivery: pick up at the Garage, drop at the target building
    if (CL.job === "delivery" && cl.parcel && !cl.driving) { const tgt = BLD.find(b => b.id === (cl.parcel.have ? cl.parcel.to : cl.parcel.from)), dd = Math.hypot(P.x - wx(tgt.dc), P.z - wz(tgt.ar));
      if (dd < 2) { if (!cl.parcel.have) { prompt = "E · Pick up the parcel"; act = () => { cl.parcel.have = true; const bx = new THREE.Mesh(new THREE.BoxGeometry(.38, .3, .32), M(0xc68b4e, {roughness: .9})); bx.position.set(0, 1.62, .05); player.add(bx); cl.carry = bx; clToast(`Got it. Take it to the ${bname(cl.parcel.to)}.`); }; }
        else { prompt = "E · Deliver the parcel"; act = () => { if (cl.carry) { player.remove(cl.carry); cl.carry = null; } CL.cash += PAY.deliver; CL.deliveries++; clSave(); confetti(player.position); clToast(`Delivered! +$${PAY.deliver}.`); newParcel(); }; } } }
    // food carts
    if (!cl.driving) for (const c of cl.carts) if (near2(c, 1.6)) { prompt = CL.cash >= PAY.snack ? `E · Buy food ($${PAY.snack}) · hunger ${Math.round(CL.hunger)}%` : `Food is $${PAY.snack}. Earn cash with a job first.`; act = CL.cash >= PAY.snack ? () => { CL.cash -= PAY.snack; CL.hunger = Math.min(100, CL.hunger + 35); clSave(); bubble(player, pick(["Mmm, that hits.", "Proper good.", "Needed that."]), 2.5, "You"); } : null; }
    // your car
    if (cl.car) { if (cl.driving) { prompt = "W/S drive · A/D steer · E get out"; act = toggleDrive; } else if (near2(cl.car, 1.8)) { prompt = "E · Drive your car"; act = toggleDrive; } }
    cl.act = act; if (prompt !== cl.prompt || Math.random() < dt * 2) { cl.prompt = prompt; clHUD(); }
    // waypoint arrow over your head pointing to the current target
    let tgt = null; if (CL.job === "police" && cl.robbers.length) tgt = cl.robbers.reduce((a, r) => Math.hypot(r.position.x - P.x, r.position.z - P.z) < Math.hypot(a.position.x - P.x, a.position.z - P.z) ? r : a).position;
    else if (CL.job === "delivery" && cl.parcel) { const b = BLD.find(x => x.id === (cl.parcel.have ? cl.parcel.to : cl.parcel.from)); tgt = new THREE.Vector3(wx(b.dc), 0, wz(b.ar)); }
    if (!cl.arrow) { cl.arrow = new THREE.Mesh(new THREE.ConeGeometry(.16, .45, 8), B(0xffd23f)); cl.arrow.rotation.x = Math.PI / 2; const holder = new THREE.Group(); holder.add(cl.arrow); scene.add(holder); cl.arrow = holder; }
    const ref = cl.driving && cl.car ? cl.car.position : player.position; cl.arrow.visible = !!tgt && Math.hypot(tgt.x - P.x, tgt.z - P.z) > 2.5; if (tgt) { cl.arrow.position.set(ref.x, (cl.driving ? 1.6 : 2.45) + Math.sin(t * 4) * .05, ref.z); cl.arrow.rotation.y = Math.atan2(tgt.x - ref.x, tgt.z - ref.z); }
  }
  function driveCar(dt) { const c = cl.car; let acc = 0, steer = 0; if (keys.up) acc = 1; if (keys.down) acc = -1; if (keys.left) steer = 1; if (keys.right) steer = -1;
    cl.speed += (acc * (acc * cl.speed < 0 ? 18 : 7) - cl.speed * 1.2) * dt; cl.speed = Math.max(-3, Math.min(10, cl.speed)); if (!acc && Math.abs(cl.speed) < .15) cl.speed = 0;
    if (Math.abs(cl.speed) > .2) c.rotation.y += steer * dt * 1.9 * Math.sign(cl.speed) * Math.min(1, Math.abs(cl.speed) / 4);
    const h = c.rotation.y, fx = Math.cos(h), fz = -Math.sin(h), nx = c.position.x + fx * cl.speed * dt, nz = c.position.z + fz * cl.speed * dt;
    const hits = (x, z) => [[.55, 0], [-.55, 0], [0, 0]].some(([a]) => blocked(x + fx * a, z + fz * a)) || Math.abs(x) > COLS / 2 - .6 || Math.abs(z) > ROWS / 2 - .6;
    if (!hits(nx, nz)) { c.position.x = nx; c.position.z = nz; } else cl.speed *= -.25;
    P.x = c.position.x; P.z = c.position.z; P.yaw = Math.atan2(fx, fz); player.position.set(P.x, 0, P.z);
    for (const n of npcs) { const d = Math.hypot(n.position.x - c.position.x, n.position.z - c.position.z); if (d < .7 && Math.abs(cl.speed) > 2) { cl.speed *= .3; bubble(n, pick(["Oi! Watch it!", "Slow down!", "Are you mad?"]), 2.5, n.userData.name); } } }

  /* ---------- City Combat: Space jump, C first person, 1-6 guns (same key again holsters), R reload, G gang fight ---------- */
  const SLOTS = ["pistol", "smg", "ar", "dmr", "mini", "rpg"], SLOTN = ["Pistol", "SMG", "Rifle auto", "Rifle semi", "Minigun", "RPG"], AUTO = {smg: 1, ar: 1, mini: 1};
  const cb = {slot: -1, ammo: {}, rel: 0, cd: 0, spin: 0, bloom: 0, firing: false, fireQ: false, aim: new THREE.Vector2(), mouseIn: false, fp: false, yaw: 0, pitch: 0, jy: 0, vy: 0, hp: 100, hurtT: 9, dead: 0,
    war: false, wave: 0, waveLive: false, spawnQ: 0, spawnT: 0, nextT: 0, kills: 0, foes: [], fx: [], rockets: [], gun: null, vm: null, k: {}, kick: 0, ads: false, adsK: 0, hm: 0, hurtFx: 0, shake: 0, H: 0, feed: [], punchT: 0, flashT: 0, moving: false, sig: ""};
  const cbRay = new THREE.Raycaster();
  const SH = () => (typeof Arena !== "undefined" && Arena && Arena.share) || null;
  const curW = () => { const s = SH(); return s && cb.slot >= 0 ? s.W[SLOTS[cb.slot]] : null; };
  const CMAG = {pistol: 18, smg: 40, ar: 30, dmr: 10, mini: 200, rpg: 3}, magOf = W => CMAG[W.id] || 20;
  function measureH() { if (cb.H) return cb.H; const u = player && player.userData; let H = 1.75; if (u && u.head) { player.updateMatrixWorld(true); const v = new THREE.Vector3(); u.head.getWorldPosition(v); H = v.y - player.position.y + .18; } cb.H = Math.max(1.2, Math.min(2.2, H)); return cb.H; }
  function bulletSolid(x, y, z) { if (y < 0) return true; const [c, r] = tileOf(x, z); if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return true; const ch = grid[r][c]; return ch === "b" ? y < 9 : ch === "t" ? y < 2.6 : false; }
  function wallDist(O, D, max) { for (let s = .3; s < max; s += .2) if (bulletSolid(O.x + D.x * s, O.y + D.y * s, O.z + D.z * s)) return s; return max; }
  function losClear(a, b) { const D = b.clone().sub(a), L = D.length(); D.divideScalar(L || 1); return wallDist(a, D, L) >= L - .05; }
  function sphereT(O, D, cx, cy, cz, r) { const Lx = cx - O.x, Ly = cy - O.y, Lz = cz - O.z, tca = Lx * D.x + Ly * D.y + Lz * D.z; if (tca < 0) return Infinity; const d2 = Lx * Lx + Ly * Ly + Lz * Lz - tca * tca; if (d2 > r * r) return Infinity; return tca - Math.sqrt(r * r - d2); }
  function feed(msg) { cb.feed.unshift({msg, t: 3.2}); cb.feed.length = Math.min(cb.feed.length, 4); cb.sig = ""; }
  function fxAdd(o, life, grow) { scene.add(o); cb.fx.push({o, life, max: life, grow: grow || 0}); }
  function tracer(a, b, col) { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), new THREE.LineBasicMaterial({color: col || 0xffe7a0, transparent: true, opacity: .95})); fxAdd(l, .07); }
  function puff(p, col, size, life) { const m = new THREE.Mesh(new THREE.SphereGeometry(size || .08, 6, 5), new THREE.MeshBasicMaterial({color: col || 0xcfc6b0, transparent: true, opacity: .9, depthWrite: false})); m.position.copy(p); fxAdd(m, life || .25, 2); }
  function gunMount(gun, W) { const H = measureH(); gun.scale.setScalar(.85); if (W.id === "rpg") gun.position.set(.22, H * .8, .05); else gun.position.set(.16, H * .58, .3); gun.traverse(o => { if (o.isMesh) o.castShadow = true; }); }
  function healthBar(f) { const g = new THREE.Group(), mk = (w, h, c, o) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: c, transparent: true, opacity: o, depthTest: false})); const bg = mk(.74, .1, 0x000000, .6), fg = mk(.7, .06, 0xe53935, 1); fg.position.z = .001; bg.renderOrder = 8; fg.renderOrder = 9; g.add(bg, fg); g.position.y = f.H + .32; f.g.add(g); f.bar = g; f.barF = fg; }
  function makeFoe(x, z) { const s = SH(); if (!s) return null; const lvl = Math.min(3, cb.wave), wid = ["pistol", "smg", "ar"][Math.floor(Math.random() * Math.min(3, 1 + lvl))], W = s.W[wid], R = a => a[Math.floor(Math.random() * a.length)];
    const g = blocky(R([0x8b1a1a, 0x1b3a6b, 0x2a2a2a, 0x3d5a1e]), 0x1a1a1a, R([0xe0b48a, 0x8d5a3b, 0xc68642, 0x5a3825]), 0x111111, {hat: R(["beanie", "cap", "hair"]), face: 2, seed: Math.floor(Math.random() * 1e5)});
    g.position.set(x, 0, z); g.rotation.order = "YXZ"; g.rotation.y = Math.atan2(P.x - x, P.z - z); scene.add(g);
    const hp = 55 + lvl * 12, f = {g, hp, max: hp, W, type: "gang", cd: 1.2 + Math.random(), route: [], rT: 0, strafe: 1, sT: 0, H: measureH(), flinch: 0};
    f.gun = s.gunModel(W); gunMount(f.gun, W); g.add(f.gun); healthBar(f); cb.foes.push(f); return f; }
  // a robber you shoot at (or near) pulls a pistol and fights back
  function robberToFoe(r) { const s = SH(); if (!s) return null; const i = cl.robbers.indexOf(r); if (i >= 0) cl.robbers.splice(i, 1); const u = r.userData; if (u.mk) u.mk.visible = false; r.rotation.order = "YXZ";
    const f = {g: r, hp: 70, max: 70, W: s.W.pistol, type: "robber", cd: .7, route: [], rT: 0, strafe: 1, sT: 0, H: measureH(), flinch: 0}; f.gun = s.gunModel(f.W); gunMount(f.gun, f.W); r.add(f.gun); healthBar(f); cb.foes.push(f);
    bubble(r, "You want trouble?!", 2.5, "Robber"); clHUD(); return f; }
  const targets = () => cb.foes.filter(f => !f.dead).concat(cl.robbers.filter(r => !r.userData.caught).map(r => ({g: r, robber: true, H: measureH()})));
  function hurtAny(t, dmg, head) { const f = t.robber ? robberToFoe(t.g) : t; if (!f || f.dead) return; f.hp -= dmg; f.flinch = .14; cb.hm = head ? .3 : .18; const s = SH(); if (s) s.sfx("hit");
    if (f.hp <= 0) { f.dead = 2.6; cb.kills++; const pay = f.type === "robber" ? 20 : 10; CL.cash += pay; clSave(); clHUD(); feed(`${head ? "Headshot! " : ""}${f.type === "robber" ? "Robber" : "Gang member"} down  +$${pay}`); if (s) s.sfx("kill"); if (f.gun) { f.g.remove(f.gun); f.gun = null; } if (f.bar) f.bar.visible = false; } }
  function hurtMe(dmg) { if (cb.dead) return; cb.hp -= dmg; cb.hurtT = 0; cb.hurtFx = Math.min(1, cb.hurtFx + dmg / 28); if (cb.hp <= 0) knockOut(); }
  function knockOut() { cb.hp = 0; cb.dead = 3.2; cb.firing = false; cb.fireQ = false; cb.ads = false; if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) {} CL.cash = Math.max(0, CL.cash - 25); clSave(); clHUD(); if (cb.war) { cb.war = false; } feed("Knocked out. -$25"); }
  function respawn() { for (const f of cb.foes) scene.remove(f.g); cb.foes = []; for (const r of cb.rockets) scene.remove(r.g); cb.rockets = []; cb.hp = 100; cb.hurtFx = 0; cb.jy = 0; cb.vy = 0;
    const b = BLD.find(x => x.id === "home"); if (b) { const z2 = wz(b.ar) + (wz(b.ar) - wz(b.dr)); P.x = wx(b.dc); P.z = blocked(P.x, z2) ? wz(b.ar) + (wz(b.ar) > wz(b.dr) ? .1 : -.1) : z2; path = []; player.position.set(P.x, 0, P.z); } feed("Back on your feet at Home."); }
  function cbAimPoint() { cbRay.setFromCamera(cb.aim, cam); const gs = targets().map(t => t.g), hits = gs.length ? cbRay.intersectObjects(gs, true) : []; if (hits.length) return hits[0].point.clone();
    const o = cbRay.ray.origin, d = cbRay.ray.direction, y0 = measureH() * .62 + cb.jy; if (d.y < -1e-3) { const t = (y0 - o.y) / d.y; if (t > 0) return o.clone().addScaledVector(d, t); } return o.clone().addScaledVector(d, 40); }
  function nearMiss(O, D, L) { const seg = p => { const vx = p.x - O.x, vy = p.y - O.y, vz = p.z - O.z, t = Math.max(0, Math.min(L, vx * D.x + vy * D.y + vz * D.z)); return Math.hypot(O.x + D.x * t - p.x, O.y + D.y * t - p.y, O.z + D.z * t - p.z); }, H = measureH();
    for (const r of cl.robbers.slice()) if (!r.userData.caught && seg({x: r.position.x, y: H * .6, z: r.position.z}) < 1.6) robberToFoe(r);
    for (const n of npcs) { const u = n.userData; if ((u.scareT || 0) > performance.now()) continue; if (seg({x: n.position.x, y: H * .6, z: n.position.z}) < 1.5) { u.scareT = performance.now() + 4000; bubble(n, ["Whoa! Watch it!", "Are you mad?!", "Not near me!", "I'm calling the police!"][Math.floor(Math.random() * 4)], 2.5, u.name || "Local"); } } }
  function pShoot(W) { const s = SH(), O = new THREE.Vector3(), D = new THREE.Vector3(); let from;
    if (cb.fp) { cam.updateMatrixWorld(); cam.getWorldPosition(O); cam.getWorldDirection(D); const rt = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion); from = O.clone().addScaledVector(D, .7 + W.len * .3).addScaledVector(rt, .12 * (1 - cb.adsK)).addScaledVector(up, -.1); }
    else { const yaw = P.yaw; O.set(P.x + Math.sin(yaw) * .35, measureH() * .62 + cb.jy, P.z + Math.cos(yaw) * .35); D.copy(cbAimPoint()).sub(O); if (D.lengthSq() < .01) D.set(Math.sin(yaw), 0, Math.cos(yaw)); D.normalize(); from = O.clone().addScaledVector(D, .25 + W.len * .6); }
    const spr = W.spread * .6 * (cb.moving ? 1.5 : 1) * (cb.jy > .05 ? 2 : 1) * (cb.fp ? 1 - .75 * cb.adsK : 1.15) * (1 + cb.bloom);
    cb.bloom = Math.min(.7, cb.bloom + (AUTO[W.id] ? .06 : .3));
    D.x += (Math.random() - .5) * 2 * spr; D.y += (Math.random() - .5) * 1.2 * spr; D.z += (Math.random() - .5) * 2 * spr; D.normalize();
    if (s) s.shot(W, false); cb.flashT = .05; cb.kick = 1; if (cb.fp) cb.pitch = Math.min(1.35, cb.pitch + (W.id === "dmr" ? .028 : W.rocket ? .05 : .006 + W.dmg * .0004));
    if (!cb.fp) puff(from, 0xffcc55, .1, .05);
    if (W.rocket) { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .5, 8), new THREE.MeshStandardMaterial({color: 0x556b2f, emissive: 0xff6a00, emissiveIntensity: .5})); m.rotation.x = Math.PI / 2; g.add(m); g.position.copy(from); g.lookAt(from.clone().add(D)); scene.add(g); cb.rockets.push({g, v: D.clone().multiplyScalar(30), dist: 0, W, smokeT: 0}); return; }
    const R = 90, tw = wallDist(O, D, R); let best = null, bt = tw;
    for (const t of targets()) { const p = t.g.position, H = t.H; const th = sphereT(O, D, p.x, H * .88, p.z, .25), tb = Math.min(sphereT(O, D, p.x, H * .56, p.z, .42), sphereT(O, D, p.x, H * .24, p.z, .32));
      if (th < bt) { bt = th; best = {t, head: true}; } if (tb < bt) { bt = tb; best = {t, head: false}; } }
    const end = O.clone().addScaledVector(D, Math.min(bt, R)); tracer(from, end);
    if (best) { hurtAny(best.t, W.dmg * (best.head ? 1.8 : 1) * (bt > 30 ? .8 : 1), best.head); puff(end, 0xb3261e, .07); } else if (bt < R) puff(end);
    nearMiss(O, D, Math.min(bt, R)); }
  function explode(p, W) { const s = SH(), R = W.splash || 3.4; if (s) s.boom(Math.hypot(p.x - P.x, p.z - P.z) > 12);
    for (const t of targets()) { const d = Math.hypot(t.g.position.x - p.x, t.g.position.z - p.z, t.H * .5 - p.y); if (d < R) hurtAny(t, W.dmg * (1 - d / R * .7), false); }
    const dp = Math.hypot(P.x - p.x, P.z - p.z, measureH() * .5 + cb.jy - p.y); if (dp < R) hurtMe(45 * (1 - dp / R));
    const ball = (r, col, op, y) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), new THREE.MeshBasicMaterial({color: col, transparent: true, opacity: op, depthWrite: false})); m.position.copy(p); m.position.y += y; return m; };
    fxAdd(ball(.5, 0xffa040, .95, 0), .45, 6); fxAdd(ball(.6, 0x555555, .6, .4), 1.4, 4);
    cb.shake = Math.max(cb.shake, 1 - Math.min(1, dp / 18)); }
  function reload() { const W = curW(); if (!W || cb.rel > 0 || cb.ammo[W.id] >= magOf(W)) return; cb.rel = W.reload; const s = SH(); if (s) s.sfx("reload", W); }
  function punch() { cb.punchT = .25; const fx = Math.sin(cb.yaw), fz = Math.cos(cb.yaw); for (const t of targets()) { const dx = t.g.position.x - P.x, dz = t.g.position.z - P.z, d = Math.hypot(dx, dz); if (d < 1.7 && (dx * fx + dz * fz) / (d || 1) > .55) { hurtAny(t, 18, false); break; } } }
  function equip(i) { const s = SH(); if (!s) { feed("Guns load with the Arena. Reload the page."); return; } if (cl.driving) { feed("Get out of the car first (V)."); return; } if (cb.dead) return;
    if (cb.gun) { player.remove(cb.gun); cb.gun = null; } if (cb.vm) { cam.remove(cb.vm); cb.vm = null; } cb.firing = false; cb.fireQ = false; cb.spin = 0; cb.rel = 0;
    if (cb.slot === i || i < 0) { cb.slot = -1; feed("Holstered"); }
    else { cb.slot = i; const W = curW(); if (cb.ammo[W.id] == null) cb.ammo[W.id] = magOf(W); cb.cd = .3; s.warm(); s.sfx("reload", W); cb.gun = s.gunModel(W); gunMount(cb.gun, W); player.add(cb.gun); buildVM(); path = []; feed(`${i + 1}  ${SLOTN[i]}`); }
    if (cv) cv.style.cursor = cb.slot >= 0 && !cb.fp ? "crosshair" : ""; cb.sig = ""; }
  function buildVM() { if (cb.vm) { cam.remove(cb.vm); cb.vm = null; } const W = curW(), s = SH(); if (!W || !s) return; if (!cam.parent) scene.add(cam);
    const model = s.gunModel(W), glove = new THREE.MeshStandardMaterial({color: 0x2a2620, roughness: .8}), sleeve = new THREE.MeshStandardMaterial({color: 0x23314f, roughness: .9});
    for (const k of ["grip", "fore"]) { const p = model.userData[k]; if (!p) continue; const h = new THREE.Mesh(new THREE.BoxGeometry(.075, .08, .1), glove); h.position.copy(p); model.add(h); const a = new THREE.Mesh(new THREE.BoxGeometry(.09, .09, .55), sleeve); a.position.set(p.x + (k === "fore" ? -.12 : .08), p.y - .14, p.z - .27); a.rotation.set(.5, k === "fore" ? .42 : -.22, 0); model.add(a); }
    const fl = new THREE.Mesh(new THREE.SphereGeometry(.06, 8, 6), new THREE.MeshBasicMaterial({color: 0xffd27a})); fl.position.set(0, .03, W.len + .2); fl.visible = false; model.add(fl); model.rotation.y = Math.PI;
    const vm = new THREE.Group(), sc = W.id === "rpg" || W.id === "mini" ? .6 : .78; vm.add(model); vm.scale.setScalar(sc);
    vm.userData = {base: new THREE.Vector3(.15, -.125, -.4), ads: new THREE.Vector3(0, -(model.userData.sightY || .09) * sc, -.34), flash: fl}; vm.position.copy(vm.userData.base);
    vm.traverse(o => { o.castShadow = false; o.receiveShadow = false; o.renderOrder = 5; o.frustumCulled = false; }); cam.add(vm); vm.visible = cb.fp; cb.vm = vm; }
  function setFP(on) { cb.fp = on == null ? !cb.fp : on; if (cl.driving) cb.fp = false; if (cb.fp) { cb.yaw = P.yaw; cb.pitch = 0; path = []; if (!cb.vm) buildVM(); feed("First person. Click to look around (Esc frees the mouse)."); }
    else { if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) {} cb.ads = false; cb.adsK = 0; if (cb.vm) cb.vm.visible = false; cam.fov = 46; cam.near = .1; cam.updateProjectionMatrix(); if (player && !cl.driving) player.visible = true; feed("Third person"); }
    if (cv) cv.style.cursor = cb.slot >= 0 && !cb.fp ? "crosshair" : ""; cb.sig = ""; }
  function jump() { if (cb.dead || cl.driving || fly.on || fly.landing || cb.jy > 0 || cb.vy > 0) return; cb.vy = 6.3; cb.jy = .001; }
  function setWar(on) { cb.war = on; if (on) { cb.wave = 0; cb.waveLive = false; cb.nextT = .3; feed("Gang fight! Waves keep coming. G to stop."); } else { for (const f of cb.foes.slice()) if (f.type === "gang") { scene.remove(f.g); cb.foes.splice(cb.foes.indexOf(f), 1); } feed(`Fight over. Kills: ${cb.kills}`); } cb.sig = ""; }
  // movement in first person: W/S forward/back, A/D strafe, arrow left/right turn
  function fpMove() { const k = cb.k, f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), st = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0); if (!f && !st) return [0, 0]; const y = cb.yaw; return [f * Math.sin(y) - st * Math.cos(y), f * Math.cos(y) + st * Math.sin(y)]; }
  function cbAfterMove(dt, moving, air) { cb.moving = moving;
    if (air || cl.driving) { cb.jy = 0; cb.vy = 0; } else { if (cb.jy > 0 || cb.vy > 0) { cb.vy -= 18 * dt; cb.jy = Math.max(0, cb.jy + cb.vy * dt); if (cb.jy === 0) cb.vy = 0; } player.position.y = cb.jy; }
    if (cb.fp) P.yaw = cb.yaw; else if (cb.slot >= 0 && cb.mouseIn && !air && !cl.driving && !cb.dead) { const ap = cbAimPoint(); let diff = Math.atan2(ap.x - P.x, ap.z - P.z) - P.yaw; while (diff > Math.PI) diff -= 2 * Math.PI; while (diff < -Math.PI) diff += 2 * Math.PI; P.yaw += diff * Math.min(1, dt * 14); }
    if (!cl.driving) { player.rotation.y = P.yaw; player.visible = !cb.fp; if (cb.dead) player.rotation.x = -1.4; else if (!air) player.rotation.x = 0; }
    const u = player.userData; if (cb.slot >= 0 && u.armR && !air && !cb.dead) { u.armR.rotation.x = -1.35; if (u.armL) u.armL.rotation.x = curW().small ? -1.2 : -1.05; }
    if (cb.punchT > 0) { cb.punchT -= dt; if (u.armR) u.armR.rotation.x = -1.7 * Math.sin(Math.max(0, 1 - cb.punchT / .25) * Math.PI); } }
  function cbCam(dt) { if (!cb.fp || cl.driving) { if (cam.fov !== 46) { cam.fov = 46; cam.near = .1; cam.updateProjectionMatrix(); } if (cb.vm && cb.vm.visible) cb.vm.visible = false; if (cb.shake > 0) { cam.position.x += (Math.random() - .5) * cb.shake * .25; cam.position.y += (Math.random() - .5) * cb.shake * .25; } return; }
    if (cb.k.ArrowLeft) cb.yaw += 2.4 * dt; if (cb.k.ArrowRight) cb.yaw -= 2.4 * dt;
    cb.adsK += ((cb.ads && cb.slot >= 0 && !cb.dead ? 1 : 0) - cb.adsK) * Math.min(1, dt * 12); const W = curW();
    cam.fov = 72 - cb.adsK * (W && W.id === "dmr" ? 42 : 24); cam.near = .04; cam.updateProjectionMatrix();
    const bob = cb.moving && cb.jy === 0 ? Math.sin(performance.now() / 115) * .03 * (1 - cb.adsK) : 0;
    cam.position.set(P.x + Math.sin(cb.yaw) * .12, (cb.dead ? .5 : measureH() * .92) + cb.jy + fly.y + bob, P.z + Math.cos(cb.yaw) * .12);
    cam.rotation.order = "YXZ"; cam.rotation.set(cb.pitch, cb.yaw + Math.PI, cb.dead ? .5 : 0);
    if (cb.shake > 0) { cam.rotation.x += (Math.random() - .5) * cb.shake * .06; cam.rotation.y += (Math.random() - .5) * cb.shake * .06; }
    const vm = cb.vm; if (vm) { const u = vm.userData; vm.visible = !cb.dead; vm.position.lerpVectors(u.base, u.ads, cb.adsK); vm.position.z += cb.kick * .05; vm.position.y += bob * .5 - (cb.rel > 0 ? .1 : 0); vm.rotation.x = cb.kick * .09 + (cb.rel > 0 ? -.5 : 0); if (u.flash) u.flash.visible = cb.flashT > 0; } }
  function stepFoes(dt) { const s = SH(), H = measureH(), me = new THREE.Vector3(P.x, H * .62 + cb.jy, P.z);
    for (const f of cb.foes.slice()) { const g = f.g, u = g.userData;
      if (u.bubT > 0) { u.bubT -= dt; if (u.bubT <= 0 && u.bub) u.bub.visible = false; }
      if (f.dead) { f.dead -= dt; g.rotation.x = Math.max(-1.45, g.rotation.x - dt * 5); walk(g, false, dt); if (f.dead <= 0) { scene.remove(g); cb.foes.splice(cb.foes.indexOf(f), 1); } continue; }
      const dx = P.x - g.position.x, dz = P.z - g.position.z, d = Math.hypot(dx, dz) || .01, eye = new THREE.Vector3(g.position.x, f.H * .85, g.position.z), see = d < 26 && !cb.dead && losClear(eye, me);
      let mx = 0, mz = 0, sp = 0; f.rT -= dt;
      if (cb.dead) { sp = 0; }
      else if (!see || d > 15) { if (f.rT <= 0 || !f.route.length) { f.rT = 1.2; const [sc, sr] = tileOf(g.position.x, g.position.z), [tc, tr] = tileOf(P.x, P.z); f.route = bfs(sc, sr, tc, tr).slice(0, 24); }
        if (f.route.length) { const [c, r] = f.route[0], ex = wx(c) - g.position.x, ez = wz(r) - g.position.z, dist = Math.hypot(ex, ez); if (dist < .12) f.route.shift(); else { mx = ex / dist; mz = ez / dist; sp = 2.8; } } }
      else { f.route = []; f.sT -= dt; if (f.sT <= 0) { f.sT = 1.2 + Math.random() * 1.8; f.strafe = Math.random() < .5 ? -1 : 1; f.hold = Math.random() < .3; }
        if (d < 4.5) { mx = -dx / d; mz = -dz / d; sp = 2; } else if (!f.hold) { mx = -dz / d * f.strafe; mz = dx / d * f.strafe; sp = 1.7; } }
      if (sp) { const nx = g.position.x + mx * sp * dt, nz = g.position.z + mz * sp * dt; if (!blocked(nx, g.position.z)) g.position.x = nx; else f.strafe *= -1; if (!blocked(g.position.x, nz)) g.position.z = nz; else f.strafe *= -1; }
      g.rotation.y = see ? Math.atan2(dx, dz) : sp ? Math.atan2(mx, mz) : g.rotation.y;
      walk(g, !!sp, dt * (sp > 2 ? 1.3 : 1)); if (u.armR) u.armR.rotation.x = -1.35; if (u.armL) u.armL.rotation.x = -1.1;
      if (f.flinch > 0) { f.flinch -= dt; g.rotation.z = Math.sin(f.flinch * 45) * .08; } else g.rotation.z = 0;
      if (f.bar) { f.barF.scale.x = Math.max(.001, f.hp / f.max); f.barF.position.x = -.35 * (1 - f.barF.scale.x); g.updateMatrixWorld(); const q = new THREE.Quaternion(); g.getWorldQuaternion(q); f.bar.quaternion.copy(q.invert().multiply(cam.quaternion)); }
      f.cd -= dt;
      if (see && d < 24 && f.cd <= 0) { const W = f.W; f.cd = 1 / (W.rate * .3) * (.7 + Math.random() * .6);
        const m0 = new THREE.Vector3(g.position.x + Math.sin(g.rotation.y) * .55, f.H * .6, g.position.z + Math.cos(g.rotation.y) * .55);
        const pHit = Math.max(.08, Math.min(.5, .46 - d * .013 - (cb.moving ? .12 : 0) - (cb.jy > .05 ? .1 : 0))), hitMe = Math.random() < pHit, tgt = me.clone();
        if (!hitMe) { tgt.x += (Math.random() - .5) * 2.4; tgt.y += (Math.random() - .3) * 1.2; tgt.z += (Math.random() - .5) * 2.4; }
        const D = tgt.clone().sub(m0).normalize(), L = hitMe ? m0.distanceTo(tgt) : wallDist(m0, D, 40); tracer(m0, m0.clone().addScaledVector(D, L), 0xff8a65); puff(m0, 0xffcc55, .09, .05);
        if (s) s.shot(W, d > 9); if (hitMe) hurtMe(W.dmg * .5); } } }
  function stepCombat(dt) {
    for (const e of cb.fx.slice()) { e.life -= dt; const k = Math.max(0, e.life / e.max); if (e.o.material) e.o.material.opacity = k * (e.o.isLine ? .95 : .9); if (e.grow) e.o.scale.setScalar(1 + e.grow * (1 - k)); if (e.life <= 0) { scene.remove(e.o); if (e.o.geometry) e.o.geometry.dispose(); if (e.o.material) e.o.material.dispose(); cb.fx.splice(cb.fx.indexOf(e), 1); } }
    cb.shake = Math.max(0, cb.shake - dt * 2.5); cb.hm = Math.max(0, cb.hm - dt); cb.flashT -= dt; cb.hurtFx = Math.max(0, cb.hurtFx - dt * .9); cb.bloom = Math.max(0, cb.bloom - dt * 2.2);
    for (const r of cb.rockets.slice()) { const st = r.v.clone().multiplyScalar(dt), p = r.g.position, n = Math.max(1, Math.ceil(st.length() / .3)); let hit = false;
      for (let i = 0; i < n && !hit; i++) { p.addScaledVector(st, 1 / n); r.dist += st.length() / n; if (bulletSolid(p.x, p.y, p.z) || r.dist > 90) hit = true; else for (const t of targets()) if (Math.hypot(t.g.position.x - p.x, t.g.position.z - p.z) < .55 && p.y < t.H + .1) { hit = true; break; } }
      r.smokeT -= dt; if (r.smokeT <= 0) { r.smokeT = .03; puff(p.clone(), 0xbdbdbd, .07, .5); }
      if (hit) { explode(p.clone(), r.W); scene.remove(r.g); cb.rockets.splice(cb.rockets.indexOf(r), 1); } }
    if (cb.dead) { cb.dead -= dt; if (cb.dead <= 0) { cb.dead = 0; respawn(); } }
    else { cb.hurtT += dt; if (cb.hurtT > 4) cb.hp = Math.min(100, cb.hp + 12 * dt); }
    const W = curW(); cb.cd -= dt;
    if (W) { if (cb.rel > 0) { cb.rel -= dt; if (cb.rel <= 0) cb.ammo[W.id] = magOf(W); }
      if (W.spin) cb.spin = cb.firing && !cb.dead ? Math.min(W.spin + .1, cb.spin + dt) : Math.max(0, cb.spin - dt * 2);
      const want = (AUTO[W.id] ? cb.firing : cb.fireQ) && !cb.dead && !cl.driving;
      for (let n = 0; n < 4 && want && cb.rel <= 0 && cb.cd <= 0 && (!W.spin || cb.spin >= W.spin); n++) { if (cb.ammo[W.id] <= 0) { reload(); break; } cb.ammo[W.id]--; cb.cd += 1 / W.rate; if (cb.cd < -.05) cb.cd = 1 / W.rate; cb.fireQ = false; pShoot(W); if (cb.ammo[W.id] <= 0) { reload(); break; } if (!AUTO[W.id]) break; }
      if (cb.cd < -.2) cb.cd = -.2;
      if (!AUTO[W.id] && !cb.firing && cb.cd < -.3) cb.fireQ = false; }
    else if (cb.fireQ) { cb.fireQ = false; if (!cb.dead && !cl.driving) punch(); }
    if (cb.war && !cb.dead) { if (!cb.waveLive) { cb.nextT -= dt; if (cb.nextT <= 0) { cb.wave++; cb.waveLive = true; cb.spawnQ = Math.min(6, 1 + cb.wave); cb.spawnT = .2; feed(`Wave ${cb.wave}: ${cb.spawnQ} incoming`); } }
      else { if (cb.spawnQ > 0) { cb.spawnT -= dt; if (cb.spawnT <= 0) { const at = walkableNear(P.x, P.z, 13, 22) || walkableNear(P.x, P.z, 8, 14); if (at) { makeFoe(at[0], at[1]); cb.spawnQ--; } cb.spawnT = .8; } }
        else if (!cb.foes.some(f => f.type === "gang" && !f.dead)) { cb.waveLive = false; cb.nextT = 5; const bonus = 15 * cb.wave; CL.cash += bonus; clSave(); clHUD(); feed(`Wave ${cb.wave} cleared  +$${bonus}`); } } }
    stepFoes(dt); for (const f of cb.feed) f.t -= dt; if (cb.feed.length && cb.feed[cb.feed.length - 1].t <= 0) { cb.feed.pop(); cb.sig = ""; }
    cbHUD(); }
  let cbCss = false;
  function cbHide() { if (!host) return; for (const s of [".ov-cb", ".ov-xh2", ".ov-hurt", ".ov-ko", ".ov-feed"]) { const e = host.querySelector(s); if (e && e.style.display !== "none") e.style.display = "none"; } }
  function cbHUD() { if (!host) return;
    if (!cbCss) { cbCss = true; const st = document.createElement("style"); st.textContent = `.ov-cb{position:absolute;right:10px;bottom:10px;z-index:5;display:flex;flex-direction:column;align-items:flex-end;gap:6px;pointer-events:none;font:600 12px -apple-system,"Segoe UI",Arial,sans-serif}
.ov-cb .cb-slots{display:flex;gap:4px;pointer-events:auto}.ov-cb .cb-slots button{background:rgba(10,14,30,.8);color:#cfd6ea;border:1px solid #3a4266;border-radius:8px;padding:4px 7px;font:600 11px inherit;font-family:inherit;cursor:pointer;min-width:50px;line-height:1.2}
.ov-cb .cb-slots button b{display:block;font-size:14px;color:#fff}.ov-cb .cb-slots button.on{background:#ffd23f;color:#1a1530;border-color:#ffd23f}.ov-cb .cb-slots button.on b{color:#1a1530}
.ov-cb .cb-hp{width:230px;height:15px;background:rgba(10,14,30,.85);border:1px solid #3a4266;border-radius:8px;position:relative;overflow:hidden}.ov-cb .cb-hp i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#c62828,#ff7043);transition:width .15s}
.ov-cb .cb-hp span{position:relative;display:block;text-align:center;color:#fff;font-size:10px;line-height:15px;font-weight:800}.ov-cb .cb-ammo{color:#fff;font-weight:900;font-size:22px;text-shadow:0 2px 6px #000}.ov-cb .cb-ammo small{font-size:13px;opacity:.8}
.ov-cb .cb-war{pointer-events:auto}.ov-cb .cb-war button{background:#b71c1c;color:#fff;border:0;border-radius:8px;padding:6px 11px;font-weight:800;font-family:inherit;cursor:pointer}.ov-cb .cb-war span{background:rgba(120,10,20,.9);color:#fff;padding:6px 10px;border-radius:8px;display:inline-block;margin-right:6px}
.ov-cb .cb-help{color:#e8ecf8;font-size:11px;text-shadow:0 1px 3px #000}
.ov-xh2{position:absolute;left:50%;top:50%;width:20px;height:20px;margin:-10px 0 0 -10px;pointer-events:none;z-index:6;display:none;border:2px solid rgba(255,255,255,.8);border-radius:50%;box-shadow:0 0 3px #000}.ov-xh2 i{position:absolute;left:7px;top:7px;width:2px;height:2px;background:#fff;border-radius:1px;box-shadow:0 0 2px #000}.ov-xh2.hit{border-color:#ff5252;transform:scale(1.35)}
.ov-hurt{position:absolute;inset:0;pointer-events:none;z-index:4;box-shadow:inset 0 0 140px 50px rgba(190,0,0,.95);opacity:0}
.ov-ko{position:absolute;inset:0;display:none;z-index:7;background:rgba(50,0,0,.55);color:#fff;flex-direction:column;align-items:center;justify-content:center;gap:8px;pointer-events:none;font-family:-apple-system,"Segoe UI",Arial,sans-serif}.ov-ko b{font-size:42px;font-weight:900;letter-spacing:2px}.ov-ko span{font-size:15px}
.ov-feed{position:absolute;left:50%;top:100px;transform:translateX(-50%);z-index:5;display:flex;flex-direction:column;align-items:center;gap:4px;pointer-events:none}.ov-feed div{background:rgba(10,14,30,.82);color:#fff;font:700 12px -apple-system,"Segoe UI",Arial,sans-serif;padding:4px 9px;border-radius:6px}`; document.head.appendChild(st); }
    let el = host.querySelector(".ov-cb");
    if (!el) { el = document.createElement("div"); el.className = "ov-cb"; el.innerHTML = `<div class="cb-war"></div><div class="cb-ammo"></div><div class="cb-hp"><i></i><span></span></div><div class="cb-slots">${SLOTN.map((n, i) => `<button data-slot="${i}"><b>${i + 1}</b>${n}</button>`).join("")}</div><div class="cb-help">Space jump · C first person · R reload · G gang fight</div>`; host.appendChild(el);
      for (const [c, h] of [["ov-xh2", "<i></i>"], ["ov-hurt", ""], ["ov-ko", "<b>KNOCKED OUT</b><span>-$25 · waking up at Home…</span>"], ["ov-feed", ""]]) { const d = document.createElement("div"); d.className = c; d.innerHTML = h; host.appendChild(d); } cb.sig = ""; }
    if (mode !== "city") return cbHide();
    const q = s => host.querySelector(s), W = curW(), show = (e, on, how) => { const v = on ? (how || "") : "none"; if (e.style.display !== v) e.style.display = v; };
    show(el, true, "flex"); show(q(".ov-xh2"), cb.fp && !cb.dead, "block"); q(".ov-xh2").classList.toggle("hit", cb.hm > 0); q(".ov-hurt").style.opacity = cb.hurtFx.toFixed(2); show(q(".ov-ko"), cb.dead > 0, "flex"); show(q(".ov-feed"), true, "flex");
    q(".cb-hp i").style.width = Math.max(0, cb.hp) + "%";
    const sig = [cb.slot, W ? cb.ammo[W.id] : "", cb.rel > 0, cb.spin > 0 && W && W.spin && cb.spin < W.spin, Math.ceil(cb.hp), cb.war, cb.wave, cb.foes.filter(f => f.type === "gang" && !f.dead).length + cb.spawnQ, cb.feed.map(f => f.msg).join("|")].join(",");
    if (sig === cb.sig) return; cb.sig = sig;
    for (const b of el.querySelectorAll("[data-slot]")) b.classList.toggle("on", +b.dataset.slot === cb.slot);
    q(".cb-hp span").textContent = `HP ${Math.ceil(Math.max(0, cb.hp))}`;
    q(".cb-ammo").innerHTML = W ? (cb.rel > 0 ? "Reloading…" : W.spin && cb.firing && cb.spin < W.spin ? "Spinning up…" : `${cb.ammo[W.id]}<small> / ${magOf(W)} · ${SLOTN[cb.slot]}</small>`) : "<small>Fists · click to punch in first person</small>";
    const left = cb.foes.filter(f => f.type === "gang" && !f.dead).length + cb.spawnQ;
    q(".cb-war").innerHTML = cb.war ? `<span>Gang fight · wave ${cb.wave} · ${left} left</span><button data-war="0">Stop (G)</button>` : `<button data-war="1">⚔ Start gang fight (G)</button>`;
    q(".ov-feed").innerHTML = cb.feed.map(f => `<div>${f.msg}</div>`).join(""); }
  function cbDown(e) { if (mode !== "city" || cb.dead) return false;
    if (cb.fp) { if (!document.pointerLockElement) try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (er) {} if (e.button === 2) { cb.ads = true; return true; } if (e.button === 0) { cb.firing = true; cb.fireQ = true; } cv.focus({preventScroll: true}); return true; }
    if (cb.slot >= 0 && !cl.driving) { const r = cv.getBoundingClientRect(); cb.aim.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); cb.mouseIn = true; if (e.button === 0) { cb.firing = true; cb.fireQ = true; } cv.focus({preventScroll: true}); return true; }
    return false; }
  addEventListener("pointerup", e => { if (e.button === 0) cb.firing = false; if (e.button === 2) cb.ads = false; });
  addEventListener("blur", () => { cb.firing = false; cb.ads = false; cb.k = {}; });
  addEventListener("keydown", e => { cb.k[e.code] = true; }, true); addEventListener("keyup", e => { cb.k[e.code] = false; }, true);
  document.addEventListener("pointermove", e => { if (!cv || e.target !== cv && document.pointerLockElement !== cv) return; if (mode !== "city") return;
    if (cb.fp && (document.pointerLockElement === cv || e.buttons)) { cb.yaw -= (e.movementX || 0) * .0024 * (1 - .5 * cb.adsK); cb.pitch = Math.max(-1.35, Math.min(1.35, cb.pitch - (e.movementY || 0) * .0024 * (1 - .5 * cb.adsK))); }
    if (!cb.fp) { const r = cv.getBoundingClientRect(); cb.aim.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); cb.mouseIn = true; } });
  document.addEventListener("contextmenu", e => { if (e.target === cv && mode === "city" && (cb.fp || cb.slot >= 0)) e.preventDefault(); });

  /* ---------- enter / exit ---------- */
  function enter(b) {
    if (cv && cv.animate) cv.animate([{filter: "brightness(2.2) blur(2px)"}, {filter: "none"}], {duration: 420, easing: "ease-out"});
    if (b.room === "arena" && typeof Arena !== "undefined" && Arena) { P.x = wx(b.dc); P.z = wz(b.ar); save(); mode = "arena"; room = b; keys = {}; path = []; overlays();
      Arena.start({cv, host, blocky, me: ME, shirt: (SHOP.find(x => x.id === cfg().outfit && owned(x.id)) || {}).color, camo: (SHOP.find(x => x.id === cfg().camo && owned(x.id)) || {}).skin, gs: typeof gunsmithCfg === "function" ? gunsmithCfg() : {}, keys: () => keys, exit: exitRoom}); return; }
    onEnterBuilding(b);
    if (b.id === "shop") S.shopTab = "home"; if (b.id === "garage") S.shopTab = "garage"; P.x = wx(b.dc); P.z = wz(b.ar); P.yaw = b.face === "s" ? 0 : Math.PI; save(); mode = "room"; room = b; roomScene = buildRoom(b); keys = {}; path = []; overlays(); }
  function exitRoom() { lastRoom = room; if (mode === "arena" && Arena) Arena.stop();
    if (room) { P.x = wx(room.dc); P.z = wz(room.ar) + (room.face === "s" ? .45 : -.45); P.yaw = room.face === "s" ? 0 : Math.PI; if (blocked(P.x, P.z)) P.z = wz(room.ar); save(); }
    if (cv && cv.animate) cv.animate([{filter: "brightness(2.2) blur(2px)"}, {filter: "none"}], {duration: 420, easing: "ease-out"});
    mode = "city"; room = null; roomScene = null; idle = 0; overlays(); const sl = host && host.querySelector(".ov-sleep"); if (sl) sl.style.display = "none"; }
  /* sleeping in your bed: logs tonight's bedtime against the 23:00 target and shows how the day went */
  function endDay() { CL.sleep = 100; clSave(); const nb = host && host.querySelector(".ov-night"); if (!nb) return; const now = new Date(), h = now.getHours(), m = now.getMinutes(), hhmm = String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
    if (h >= 5 && h < 19) { nb.innerHTML = `<div class="nbox"><h2>It's daytime</h2><p>A nap doesn't end the day. Come back tonight, before 23:00.</p><button data-night="stay">OK</button></div>`; nb.style.display = ""; return; }
    const onTime = h >= 19 && (h < 23 || (h === 23 && m === 0)), bedDate = h < 5 ? ds(now) : ds(new Date(now.getTime() + 864e5)), closed = h < 5 ? ds(new Date(now.getTime() - 864e5)) : ds(now);
    const items = itemsFor(closed), st = it => statusOf(it, closed).s, done = items.filter(it => st(it) === "done").length, missed = items.filter(it => st(it) === "missed").length, open = items.length - done - missed;
    const uni = items.filter(it => it.cat === "uni"), uniDone = uni.filter(it => st(it) === "done").length, late = onTime ? 0 : (h < 5 ? h * 60 + m + 60 : (h - 23) * 60 + m);
    setDay(bedDate, d => { d.status.bed = {s: onTime ? "done" : "missed", reason: `Slept at ${hhmm}${onTime ? "" : ", target 23:00"} (logged from the bed in the city)`, at: Date.now()}; });
    nb.innerHTML = `<div class="nbox"><div class="moon">${onTime ? "🌙" : "🌘"}</div><h2>Good night</h2><p class="big">Bedtime logged: <b>${hhmm}</b> · <b class="${onTime ? "ok" : "bad"}">${onTime ? "on time" : late + " min past 23:00"}</b></p>
      <div class="sum"><span><b>${done}</b> done</span><span><b>${missed}</b> missed</span><span><b>${open}</b> left open</span><span><b>${uniDone}/${uni.length}</b> uni</span></div>
      <p>${onTime ? "That counts towards your bed streak." : "That's logged as missed for tonight. Tomorrow: in bed by 23:00."} Screens off now.</p><div class="row"><button data-night="leave">Close the city</button><button data-night="stay">Stay</button></div></div>`; nb.style.display = ""; }

  /* ---------- loop ---------- */
  function loop() {
    if (!cv || !cv.isConnected) { raf = 0; save(); return; }
    const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
    if (mode !== "city") cbHide();
    const w = cv.clientWidth, h = cv.clientHeight, pr = renderer.getPixelRatio();
    if (cv.width !== Math.round(w * pr) || cv.height !== Math.round(h * pr)) renderer.setSize(w, h, false);
    if (mode === "arena") {
      const r = Arena.frame(dt, w, h); if (grade) { grade.enabled = true; grade.uniforms.warm.value = r.bodycam ? .25 : .6; grade.uniforms.time.value = t; } renderer.toneMappingExposure = r.nv ? 1.3 : 1.0;
      if (bcam) { bcam.enabled = !!(r.bodycam || r.nv); bcam.uniforms.on.value = r.bodycam ? 1 : 0; bcam.uniforms.nv.value = r.nv ? 1 : 0; bcam.uniforms.time.value = t; bcam.uniforms.aspect.value = w / Math.max(1, h); }
      if (composer) { composer.passes[0].scene = r.scene; composer.passes[0].camera = r.cam; if (composer._w !== w || composer._h !== h) { composer.setSize(w, h); composer._w = w; composer._h = h; } composer.render(); } else renderer.render(r.scene, r.cam);
      raf = requestAnimationFrame(loop); return;
    }
    if (bcam) bcam.enabled = false;
    if (mode === "room") { if (document.pointerLockElement === cv) try { document.exitPointerLock(); } catch (e) {} if (grade) { grade.enabled = true; grade.uniforms.warm.value = .45; grade.uniforms.time.value = t; } renderer.toneMappingExposure = 1.05;
      const sc = roomScene; sc.userData.t += dt; const tt = sc.userData.t, cp = sc.userData.cam || [[6.5, 3.4, 6.4], [2.4, 1.3, -1.2]];
      const wide = w > 640, shift = wide ? 0 : -1.4;
      roomCam.aspect = w / h; roomCam.fov = wide ? 50 : 62; roomCam.updateProjectionMatrix();
      roomCam.position.set(cp[0][0] + shift + Math.sin(tt * .12) * 1.6, cp[0][1] + Math.sin(tt * .09) * .25, cp[0][2] + Math.cos(tt * .12) * .5); roomCam.lookAt(cp[1][0] + shift, cp[1][1], cp[1][2]);
      const me = sc.userData.me; walk(me, false, dt); me.rotation.y = Math.PI + Math.sin(t * .7) * .3;
      { const sl = host && host.querySelector(".ov-sleep"), want = room && room.id === "home" ? "" : "none"; if (sl && sl.style.display !== want) sl.style.display = want; }
      if (composer) { composer.passes[0].scene = sc; composer.passes[0].camera = roomCam; if (composer._w !== w || composer._h !== h) { composer.setSize(w, h); composer._w = w; composer._h = h; } composer.render(); } else renderer.render(sc, roomCam);
      raf = requestAnimationFrame(loop); return;
    }
    if (composer) { composer.passes[0].scene = scene; composer.passes[0].camera = cam; } if (grade) { grade.enabled = true; grade.uniforms.warm.value = .12; grade.uniforms.time.value = t; } renderer.toneMappingExposure = 1.05;
    let dx = 0, dz = 0;
    if (keys.left) dx--; if (keys.right) dx++; if (keys.up) dz--; if (keys.down) dz++;
    if (cb.fp && !cl.driving) [dx, dz] = fpMove(); if (cb.dead) { dx = 0; dz = 0; path = []; }
    if (dx || dz) path = [];
    else if (path.length) { const [c, r] = path[0], ex = wx(c) - P.x, ez = wz(r) - P.z, dist = Math.hypot(ex, ez); if (dist < .08) path.shift(); else { dx = ex / dist; dz = ez / dist; } }
    let moving = !!(dx || dz); const air = fly.on || fly.landing;
    if (cl.driving && cl.car && !air) { driveCar(dt); moving = Math.abs(cl.speed) > .2; if (moving) idle = 0; else idle += dt; }
    else if (air) {
      if (fly.landing && blocked(P.x, P.z)) { const [tx, tz] = nearestFree(), ex = tx - P.x, ez = tz - P.z, L = Math.hypot(ex, ez); if (L > .05) { dx = ex / L; dz = ez / L; moving = true; } }
      if (moving) { idle = 0; const l = Math.hypot(dx, dz), sp = 7 * dt; dx /= l; dz /= l; P.x = Math.max(-COLS / 2 + .6, Math.min(COLS / 2 - .6, P.x + dx * sp)); P.z = Math.max(-ROWS / 2 + .6, Math.min(ROWS / 2 - .6, P.z + dz * sp));
        let diff = Math.atan2(dx, dz) - P.yaw; while (diff > Math.PI) diff -= 2 * Math.PI; while (diff < -Math.PI) diff += 2 * Math.PI; P.yaw += diff * Math.min(1, dt * 8); } else idle += dt;
      if (fly.on) { if (keys.rise) fly.alt = Math.min(16, fly.alt + 6 * dt); if (keys.sink) fly.alt = Math.max(.8, fly.alt - 6 * dt); }
      const tgt = fly.landing && blocked(P.x, P.z) ? Math.max(Math.min(fly.y, 3), 1) : fly.alt, gap = tgt - fly.y; fly.y += Math.sign(gap) * Math.min(Math.abs(gap), Math.max(Math.abs(gap) * dt * 3, dt * (fly.landing ? 5 : 2)));
      if (fly.landing && fly.y < .01 && !blocked(P.x, P.z)) { fly.landing = false; fly.y = 0; player.rotation.x = 0; syncFlyBtns(); }
      player.position.set(P.x, fly.y + (fly.on ? Math.sin(t * 2) * .08 : 0), P.z); player.rotation.y = P.yaw; flyPose(player, moving, t);
    } else {
      if (moving) { idle = 0; const l = Math.hypot(dx, dz), sp = 3.6 * (CL.hunger < 15 ? .6 : 1) * (CL.sleep < 15 ? .75 : 1) * dt; dx /= l; dz /= l; if (!blocked(P.x + dx * sp, P.z)) P.x += dx * sp; if (!blocked(P.x, P.z + dz * sp)) P.z += dz * sp;
        let diff = Math.atan2(dx, dz) - P.yaw; while (diff > Math.PI) diff -= 2 * Math.PI; while (diff < -Math.PI) diff += 2 * Math.PI; P.yaw += diff * Math.min(1, dt * 12); } else idle += dt;
      player.rotation.x = 0; player.position.set(P.x, player.position.y, P.z); player.rotation.y = P.yaw; walk(player, moving, dt);
    }
    cbAfterMove(dt, moving, air);
    const door = air || cl.driving || cb.dead ? null : BLD.find(b => Math.abs(P.x - wx(b.dc)) < .9 && Math.abs(P.z - (wz(b.dr) + wz(b.ar)) / 2) < .45);
    if (door) return enter(door), raf = requestAnimationFrame(loop);
    stepLife(dt, t); stepCityLife(dt, t); stepCombat(dt);
    const nb = air ? null : BLD.find(b => Math.hypot(P.x - wx(b.dc), P.z - wz(b.ar)) < 1.6) || null;
    if (nb !== near) { near = nb; overlays(); }
    for (const n of npcs) { const u = n.userData;
      if (u.hold || u.talkT > 0) { u.route = []; walk(n, false, dt); continue; }
      if (!u.route.length) { walk(n, false, dt); u.wait -= dt; if (u.wait <= 0) { const [sc, sr] = tileOf(n.position.x, n.position.z), [tc, tr] = u.walk[Math.floor(Math.random() * u.walk.length)]; u.route = bfs(sc, sr, tc, tr).slice(0, 16); u.wait = 1 + Math.random() * 3; } continue; }
      const [c, r] = u.route[0], ex = wx(c) - n.position.x, ez = wz(r) - n.position.z, dist = Math.hypot(ex, ez);
      if (dist < .06) { u.route.shift(); continue; } n.position.x += ex / dist * 1.5 * dt; n.position.z += ez / dist * 1.5 * dt; n.rotation.y = Math.atan2(ex, ez); walk(n, true, dt * .8); }
    for (const k of cars) { const u = k.userData, a = u.pts[u.i], b = u.pts[(u.i + 1) % u.pts.length], len = a.distanceTo(b); u.t += u.v * dt / len;
      if (u.t >= 1) { u.t = 0; u.i = (u.i + 1) % u.pts.length; } const p = a.clone().lerp(b, u.t); const off = new THREE.Vector3(b.z - a.z, 0, a.x - b.x).normalize().multiplyScalar(.28);
      k.position.copy(p.add(off)); k.rotation.y = Math.atan2(-(b.z - a.z), b.x - a.x); }
    envT -= dt; if (envT <= 0) { envT = 20; applyEnv(); } const bayM = scene.getObjectByName("bay"); if (bayM && bayM.userData.water) { bayM.userData.water.offset.x = t * .01; bayM.userData.water.offset.y = t * .006; }
    for (const bl of blinkers) bl.visible = Math.sin(t * 4) > 0;
    for (const bt of boats) { bt.position.y = Math.sin(t * 1.4 + bt.userData.p) * .05; bt.rotation.z = Math.sin(t * 1.1 + bt.userData.p) * .04; }
    const ph = Math.floor(t / 4) % 3; for (const ls of lightsets) ls.forEach((l, i) => l.material.color.setScalar(i === [2, 1, 0][ph] ? 3 : .15));
    if (Math.floor(t / 30) !== Math.floor((t - dt) / 30)) for (const ck of clocks) ck.userData.draw();
    for (const p of palms) p.userData.crown.rotation.z = Math.sin(t * 1.2 + p.userData.p) * .06;
    for (const bm of beams) bm.rotation.z = Math.PI + bm.userData.s * (.35 + Math.sin(t * .5 + bm.userData.s) * .25);
    const marks = {}; if (Math.floor(t * 2) !== Math.floor((t - dt) * 2)) { const d = ds(new Date()); for (const it of itemsFor(d)) if (statusOf(it, d).s !== "done") marks[it.cat] = true;
      for (const b of BLD) bangs[b.id].s.visible = b.cats.some(c => marks[c]);
       }
    for (const b of BLD) { const bg = bangs[b.id]; if (bg.s.visible) bg.s.position.y = bg.y + Math.sin(t * 3) * .15;
      const front = !cb.fp && b.cz - b.hd > P.z - .3 && b.cz - b.hd < P.z + 8 && Math.abs(b.cx - P.x) < b.hw + 1.5, op = front ? .25 : 1;
      if (b.g.userData.op !== op) { b.g.userData.op = op; b.g.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) { m.transparent = true; m.opacity = op; m.depthWrite = op === 1; } }); } }
    const fw = scene.getObjectByName("fwater"); if (fw) fw.material.opacity = .7 + Math.sin(t * 3) * .15;
    // camera: intro fly-in, follow, slow cinematic drift when idle
    intro = Math.max(0, intro - dt * .5);
    const orbit = idle > 5 && !cl.driving && cb.slot < 0 && !cb.foes.length ? (idle - 5) * .12 : 0, dist = (cl.driving ? 9.5 : 7.4) + intro * 12, height = (cl.driving ? 5.6 : 4.6) + intro * 13;
    const want = new THREE.Vector3(P.x + Math.sin(orbit) * dist * .6, height + fly.y * .85, P.z + Math.cos(orbit) * dist);
    camPos.lerp(want, Math.min(1, dt * (intro ? 1.5 : 2.5))); cam.position.copy(camPos); cam.aspect = w / h; cam.updateProjectionMatrix(); cam.lookAt(P.x, 1.25 + fly.y, P.z); cbCam(dt);
    const moon = scene.getObjectByName("moon"); const sd = moon.userData.dir || new THREE.Vector3(-.5, .8, .4); moon.position.set(P.x + sd.x * 26, sd.y * 26, P.z + sd.z * 26); moon.target.position.set(P.x, 0, P.z); moon.target.updateMatrixWorld();
    if (composer) { if (composer._w !== w || composer._h !== h) { composer.setSize(w, h); composer._w = w; composer._h = h; } composer.render(); } else renderer.render(scene, cam); raf = requestAnimationFrame(loop);
  }

  function setupComposer() {
    composer = null;
    if (!THREE.EffectComposer || !THREE.UnrealBloomPass) { renderer.toneMapping = THREE.ACESFilmicToneMapping; return; }
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    composer = new THREE.EffectComposer(renderer);
    composer.addPass(new THREE.RenderPass(scene, cam));
    bloom = new THREE.UnrealBloomPass(new THREE.Vector2(512, 512), .75, .45, .86); composer.addPass(bloom);
    if (THREE.GammaCorrectionShader) composer.addPass(new THREE.ShaderPass(THREE.GammaCorrectionShader));
    grade = new THREE.ShaderPass({uniforms: {tDiffuse: {value: null}, amount: {value: 1}, warm: {value: .5}, time: {value: 0}},
      vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader: "uniform sampler2D tDiffuse; uniform float amount, warm, time; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }" +
        "void main(){ vec4 c=texture2D(tDiffuse,vUv); vec3 col=c.rgb; float l=dot(col,vec3(.299,.587,.114)); col=mix(vec3(l),col,1.0+.08*amount); col=(col-.5)*(1.0+.14*amount)+.5;" +
        "col*=mix(vec3(1.0),vec3(1.06,1.0,.9),warm*amount); col=mix(col, col*vec3(.92,.97,1.08), (1.0-l)*.35*amount); vec2 d=vUv-.5; col*=1.0-dot(d,d)*.85*amount; col+=(h(vUv*vec2(1920.,1080.)+time)-.5)*.035*amount; gl_FragColor=vec4(col,c.a); }"});
    grade.enabled = false; composer.addPass(grade);
    /* bodycam lens: barrel distortion, edge colour fringing and blur, oval lens vignette, sensor grain; optional night vision */
    bcam = new THREE.ShaderPass({uniforms: {tDiffuse: {value: null}, on: {value: 1}, nv: {value: 0}, time: {value: 0}, aspect: {value: 1.6}},
      vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader: "uniform sampler2D tDiffuse; uniform float on, nv, time, aspect; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }" +
        "void main(){ vec2 c=vUv-.5; c.x*=aspect; float r2=dot(c,c); vec2 d=c*(1.0-.14*on*r2-.05*on*r2*r2); d.x/=aspect; vec2 u=d+.5;" +
        "float ca=.012*on*r2; vec2 dir=u-.5; vec3 col=vec3(texture2D(tDiffuse,u+dir*ca).r, texture2D(tDiffuse,u).g, texture2D(tDiffuse,u-dir*ca).b);" +
        "float e=smoothstep(.22,.55,length(vUv-.5)*1.4)*on; vec3 bl=(texture2D(tDiffuse,u+vec2(.005,0.)).rgb+texture2D(tDiffuse,u-vec2(.005,0.)).rgb+texture2D(tDiffuse,u+vec2(0.,.006)).rgb+texture2D(tDiffuse,u-vec2(0.,.006)).rgb)*.25; col=mix(col,bl,e*.85);" +
        "float ov=length((vUv-.5)*vec2(1.0,1.08)); col*=mix(1.0, smoothstep(.63,.40,ov)*.97+.03*smoothstep(.75,.6,ov), on); col+=on*vec3(.11,.06,.02)*smoothstep(.38,.52,ov)*(1.0-smoothstep(.52,.64,ov));" +
        "float l=dot(col,vec3(.299,.587,.114)); col=mix(col, (mix(vec3(l),col,.8)-.5)*1.08+.52, on*.9); col+=on*(h(vUv*vec2(1280.,720.)+fract(time))-.5)*.055; col*=1.0-on*.04*step(.5,fract(vUv.y*240.0+time*3.0));" +
        "if(nv>.5){ float L=pow(clamp(dot(col,vec3(.3,.59,.11))*2.1,0.,1.),.8); col=vec3(.22,1.0,.32)*L+(h(vUv*vec2(900.,600.)+fract(time*1.7))-.5)*.2; col*=smoothstep(.62,.36,length((vUv-.5)*vec2(aspect*.62,1.0))); }" +
        "if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) col=vec3(0.); gl_FragColor=vec4(col,1.0); }"});
    bcam.enabled = false; composer.addPass(bcam);
  }
  /* ---------- mount ---------- */
  function mount() {
    host = document.getElementById("townHost"); if (!host) return;
    if (!renderer) {
      renderer = new THREE.WebGLRenderer({antialias: true}); renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
      renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      cv = renderer.domElement; cv.className = "city3d"; cv.tabIndex = 0; cv.setAttribute("aria-label", "City. Arrow keys or WASD to walk; walk into a door to go inside.");
      clock = new THREE.Clock(); const ray = new THREE.Raycaster(), v = new THREE.Vector2();
      cv.addEventListener("pointerdown", e => { if (mode !== "city") return; if (cbDown(e)) return; const r = cv.getBoundingClientRect(); v.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(v, cam);
        const hit = ray.intersectObjects(scene.children, true).find(h => h.object.type !== "Points" && h.object.name !== "sky"); if (!hit) return;
        let [tc, tr] = tileOf(hit.point.x, hit.point.z); const b = BLD.find(b => b.g && (hit.object === b.g || b.g.getObjectById(hit.object.id))) || BLD.find(b => tc >= b.c && tc < b.c + b.w && tr >= b.r && tr < b.r + b.h);
        const hitN = npcs.find(n => n === hit.object || n.getObjectById(hit.object.id)); if (hitN && !fly.on) { if (Math.hypot(hitN.position.x - P.x, hitN.position.z - P.z) < 2.2) { talk(hitN); return; } }
        if (fly.on) { path = [[tc, tr]]; cv.focus({preventScroll: true}); return; }
        const [sc, sr] = tileOf(P.x, P.z); if (b) { path = bfs(sc, sr, b.dc, b.ar); path.push([b.dc, b.dr]); } else path = solid(tc, tr) ? [] : bfs(sc, sr, tc, tr); cv.focus({preventScroll: true}); });
    }
    if (needBuild) { build(); setupComposer(); }
    host.innerHTML = `<div class="ov-hud"></div><div class="ov-week"></div><button class="ov-go"></button><div class="ov-panel"></div><button class="ov-fs" aria-label="Full screen"></button><button class="ov-fly" title="Fly (double-tap ⌘)">Fly</button><div class="ov-updown" style="display:none"><button data-fly="up">▲</button><button data-fly="down">▼</button></div><button class="ov-talk" style="display:none"></button><button class="ov-sleep" style="display:none">🛏 Press I to sleep and end the day</button><div class="ov-night" style="display:none"></div><div class="ov-errand" style="display:none"></div><div class="ov-chat" style="display:none"><input maxlength="120" placeholder="Say something… (Enter to send, Esc to close)"></div><button class="ov-chatbtn" title="Chat (Enter)">💬</button><div class="ov-life"><div class="bars"><div class="bar hb"><i></i><span>🍔 Hunger</span></div><div class="bar sb"><i></i><span>😴 Sleep</span></div></div><div class="cash">$0</div><div class="jobline"></div><div class="lbtns"><button data-cl="job">Job: none</button><button data-cl="car">Get car (V)</button></div></div><div class="ov-act" style="display:none"></div>`; host.prepend(cv);
    host.classList.toggle("fs", fsOn); fsBtn();
    overlays(); if (mode === "arena" && Arena) Arena.attach(host); clock.getDelta(); if (!raf) raf = requestAnimationFrame(loop);
  }
  function refresh() { overlays(); }
  /* ---------- teleport: Shift+1 Uni, Shift+2 Gym, Shift+3 Diner, Shift+4 Arena, Shift+5 Library (1-6 alone are guns in the city) ---------- */
  const TP = {Digit1: "uni", Numpad1: "uni", Digit2: "gym", Numpad2: "gym", Digit3: "kitchen", Numpad3: "kitchen", Digit4: "arena", Numpad4: "arena", Digit5: "library", Numpad5: "library"};
  let lastRoom = null, fsExitT = 0;
  function teleport(id) { const b = BLD.find(x => x.id === id); if (!b || !scene) return; if (mode !== "city") { exitRoom(); if (room === null && lastRoom === b) { lastRoom = null; return; } } P.x = wx(b.dc); P.z = wz(b.ar); path = []; keys = {}; if (player) player.position.set(P.x, 0, P.z); camPos && camPos.set(P.x + 14, 18, P.z + 18); enter(b); }
  /* ---------- full screen (the map only) ---------- */
  let fsOn = false;
  const nativeFS = () => document.fullscreenElement || document.webkitFullscreenElement;
  function fsBtn() { const b = host && host.querySelector(".ov-fs"); if (!b) return; b.textContent = fsOn ? "✕" : "⛶"; b.title = fsOn ? "Exit full screen (Esc or F)" : "Full screen (F)"; b.setAttribute("aria-label", b.title); }
  function setFS(on) {
    host = document.getElementById("townHost"); if (!host) return; fsOn = on == null ? !fsOn : on;
    host.classList.toggle("fs", fsOn); document.body.classList.toggle("cityfs-on", fsOn);
    if (fsOn) { const req = host.requestFullscreen || host.webkitRequestFullscreen; try { const pr = req && req.call(host); if (pr && pr.catch) pr.catch(() => {}); } catch (e) {} }
    else if (nativeFS()) { try { const pr = (document.exitFullscreen || document.webkitExitFullscreen).call(document); if (pr && pr.catch) pr.catch(() => {}); } catch (e) {} }
    fsBtn(); if (cv) cv.focus({preventScroll: true});
  }
  for (const ev of ["fullscreenchange", "webkitfullscreenchange"]) document.addEventListener(ev, () => { if (!nativeFS() && fsOn) { fsOn = false; fsExitT = performance.now(); if (host) host.classList.remove("fs"); document.body.classList.remove("cityfs-on"); fsBtn(); } });
  addEventListener("keydown", e => {
    if (S.tab !== "town" || !document.getElementById("townHost")) return; if (/INPUT|SELECT|TEXTAREA/.test((document.activeElement || {}).tagName)) return;
    if (e.key === "Meta") { if (!e.repeat && mode === "city") { const now = performance.now(); if (fly.clean && now - fly.metaT < 400) { fly.clean = false; toggleFly(); } else fly.clean = true; fly.metaT = now; } return; } else fly.clean = false;
    if (e.code === "KeyB" && mode === "city" && !e.metaKey && !e.ctrlKey && !e.altKey) { let st = "chunky"; try { st = localStorage.getItem("hq_avstyle") || "chunky"; } catch (er) {} st = st === "chunky" ? "realistic" : "chunky"; try { localStorage.setItem("hq_avstyle", st); } catch (er) {}
      const t = document.createElement("div"); t.textContent = `Avatars: ${st === "chunky" ? "chunky blocks" : "realistic"}. Reload the page to see it.`; t.style.cssText = "position:fixed;left:50%;top:70px;transform:translateX(-50%);background:rgba(0,0,0,.8);color:#fff;padding:10px 16px;border-radius:10px;z-index:99;font:600 14px system-ui"; document.body.appendChild(t); setTimeout(() => t.remove(), 3000); e.preventDefault(); return; }
    if (e.code === "KeyI" && mode === "room" && room && room.id === "home" && !e.metaKey && !e.ctrlKey && !e.altKey) { endDay(); e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (mode === "city" && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const dg = /^(Digit|Numpad)([1-6])$/.exec(e.code);
      if (dg && !e.shiftKey) { if (!e.repeat) equip(+dg[2] - 1); e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (e.code === "Space" && !fly.on && !fly.landing) { if (!e.repeat) jump(); e.preventDefault(); return; }
      if (e.code === "KeyC" && !e.repeat) { setFP(); e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (e.code === "KeyR" && !e.repeat) { reload(); e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (e.code === "KeyG" && !e.repeat) { setWar(!cb.war); e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (e.code === "KeyE" && clAct()) { e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (e.code === "KeyE" && life.nearN && !cl.driving) { talk(life.nearN); e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (e.code === "KeyV" && !e.repeat) { if (cl.driving) toggleDrive(); spawnCar(); e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (e.code === "KeyJ" && !e.repeat) { setJob(CL.job === null ? "police" : CL.job === "police" ? "delivery" : null); e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (e.code === "Enter" || e.code === "Slash") { openChat(); e.preventDefault(); e.stopImmediatePropagation(); return; } }
    if (e.code === "KeyF" && !e.metaKey && !e.ctrlKey && !e.altKey) { setFS(); e.preventDefault(); e.stopImmediatePropagation(); }
    else if (TP[e.code] && mode !== "arena" && !e.metaKey && !e.ctrlKey && !e.altKey) { teleport(TP[e.code]); e.preventDefault(); e.stopImmediatePropagation(); }
    else if (e.code === "KeyL" && !e.metaKey && !e.ctrlKey && !e.altKey && (mode === "room" || mode === "arena")) { exitRoom(); e.preventDefault(); e.stopImmediatePropagation(); }
    else if (e.key === "Escape" && (fsOn || performance.now() - fsExitT < 400)) { if (fsOn) { setFS(false); fsExitT = performance.now(); } e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  document.addEventListener("click", e => {
    if (e.target.closest && e.target.closest(".ov-fs")) { setFS(); return; }
    if (e.target.closest && e.target.closest(".ov-fly")) { toggleFly(); return; }
    if (e.target.closest && e.target.closest(".ov-talk") && life.nearN) { talk(life.nearN); return; }
    if (e.target.closest && e.target.closest(".ov-sleep")) { endDay(); return; }
    if (e.target.closest && e.target.closest("[data-night]")) { const nb = host.querySelector(".ov-night"); if (nb) nb.style.display = "none"; if (e.target.closest("[data-night]").dataset.night === "leave") exitRoom(); return; }
    if (e.target.closest && e.target.closest(".ov-chatbtn")) { openChat(); return; }
    if (e.target.closest && e.target.closest("[data-cl=job]")) { setJob(CL.job === null ? "police" : CL.job === "police" ? "delivery" : null); return; }
    if (e.target.closest && e.target.closest("[data-cl=car]")) { if (cl.driving) toggleDrive(); else if (cl.car && Math.hypot(cl.car.position.x - P.x, cl.car.position.z - P.z) < 1.8) toggleDrive(); else spawnCar(); return; }
    if (e.target.closest && e.target.closest(".ov-act")) { clAct(); return; }
    if (e.target.closest && e.target.closest("[data-slot]")) { equip(+e.target.closest("[data-slot]").dataset.slot); return; }
    if (e.target.closest && e.target.closest("[data-war]")) { setWar(e.target.closest("[data-war]").dataset.war === "1"); return; }
    if (e.target.closest && e.target.closest("#exitRoom")) { exitRoom(); return; }
    if (e.target.closest && e.target.closest(".ov-go") && near) { const b = near; path = []; P.x = wx(b.dc); P.z = wz(b.dr); enter(b); }
  });
  const KM = {ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", Space: "rise", ShiftLeft: "sink", ShiftRight: "sink"};
  addEventListener("keydown", e => { if (S.tab !== "town" || mode !== "city" || !KM[e.code]) return; if (/INPUT|SELECT|TEXTAREA/.test((document.activeElement || {}).tagName)) return; keys[KM[e.code]] = true; e.preventDefault(); });
  addEventListener("keydown", e => { if (S.tab === "town" && mode === "room" && e.key === "Escape") exitRoom(); });
  addEventListener("keyup", e => { if (KM[e.code]) keys[KM[e.code]] = false; });
  document.addEventListener("keydown", e => { const inp = e.target; if (!inp.closest || !inp.closest(".ov-chat")) return; e.stopPropagation();
    if (e.key === "Enter") { sendChat(inp.value); inp.value = ""; inp.blur(); inp.closest(".ov-chat").style.display = "none"; cv && cv.focus({preventScroll: true}); e.preventDefault(); }
    else if (e.key === "Escape") { inp.value = ""; inp.blur(); inp.closest(".ov-chat").style.display = "none"; cv && cv.focus({preventScroll: true}); e.preventDefault(); } }, true);
  document.addEventListener("pointerdown", e => { const b = e.target.closest && e.target.closest("button[data-fly]"); if (b) { e.preventDefault(); keys[b.dataset.fly === "up" ? "rise" : "sink"] = true; } });
  for (const ev of ["pointerup", "pointercancel"]) document.addEventListener(ev, () => { keys.rise = keys.sink = false; });
  document.addEventListener("pointerdown", e => { const b = e.target.closest && e.target.closest("button[data-dir]"); if (b) { e.preventDefault(); keys[b.dataset.dir] = true; } });
  for (const ev of ["pointerup", "pointercancel"]) document.addEventListener(ev, () => { for (const d of ["up", "down", "left", "right"]) keys[d] = false; });
  return {_cam: () => cam, _cb: () => cb, _equip: equip, _fp: setFP, _jump: jump, _war: setWar, _cbAim: (x, y) => { cb.aim.set(x, y); cb.mouseIn = true; }, _fire: on => { cb.firing = on; if (on) cb.fireQ = true; }, _foe: (x, z) => makeFoe(x, z), _dbg: () => { const O = new THREE.Vector3(), D = new THREE.Vector3(); cam.getWorldPosition(O); cam.getWorldDirection(D); const f = cb.foes.find(f => !f.dead); return {O: O.toArray().map(v => +v.toFixed(2)), D: D.toArray().map(v => +v.toFixed(2)), wall: +wallDist(O, D, 90).toFixed(2), foe: f && [f.g.position.x, f.g.position.z].map(v => +v.toFixed(2)), H: cb.H, fov: cam.fov, fp: cb.fp}; }, _free: () => { const {x, z} = P; for (let a = 0; a < 8; a++) { const dx = Math.cos(a * Math.PI / 4), dz = Math.sin(a * Math.PI / 4); let ok = true; for (let s = .5; s < 9; s += .5) if (blocked(x + dx * s, z + dz * s)) { ok = false; break; } if (ok) return [dx, dz]; } return null; }, _cl: () => ({CL, cl, P}), _clAct: clAct, _setJob: setJob, _spawnCar: spawnCar, _drive: toggleDrive, _keys: k => Object.assign(keys, k), rebuildRoom() { if (mode === "room" && room && room.id === "library") roomScene = buildRoom(room); }, fly: () => fly, life: () => life, talkNearest() { if (life.nearN) talk(life.nearN); }, _npcHere() { const n = npcs[0]; n.position.set(P.x + .9, 0, P.z); n.userData.route = []; n.userData.talkT = 30; return n.userData.name; }, _offer() { offerTo(npcs[0], ERRANDS[0]); }, setFS, get fullscreen() { return fsOn; }, mount, refresh, rebuild() { needBuild = true; }, _enter(id) { const b = BLD.find(x => x.id === id); if (b) enter(b); }};
})();
