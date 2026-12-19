/* Revision HQ: 3D blocky town (three.js r128). Falls back to the 2D town if three.js isn't loaded. */
const Town3D = (() => {
  if (!window.THREE) return null;
  const COLS = 30, ROWS = 22;
  const BLD = [
    {id: "uni", name: "University", tab: "uni", c: 2, r: 2, w: 10, h: 6, ht: 4.2, wall: 0xefe2cf, roof: 0xb4483c, cat: "uni"},
    {id: "gym", name: "Gym", tab: "health", c: 17, r: 2, w: 6, h: 5, ht: 3.2, wall: 0xdfe8f3, roof: 0x3d6fa8, cat: "health"},
    {id: "kitchen", name: "Kitchen", tab: "health", c: 24, r: 8, w: 5, h: 4, ht: 2.6, wall: 0xfbefd9, roof: 0xd08a2b, cat: "health"},
    {id: "bank", name: "Bank", tab: "money", c: 2, r: 14, w: 6, h: 5, ht: 3.2, wall: 0xeef0e6, roof: 0x5c7a52, cat: "money"},
    {id: "hall", name: "Town Hall", tab: "week", c: 10, r: 15, w: 5, h: 4, ht: 3, wall: 0xf3efe7, roof: 0x7a6a55},
    {id: "home", name: "Home", tab: "home", c: 17, r: 15, w: 5, h: 4, ht: 2.6, wall: 0xf6eefa, roof: 0x8a5a9e, cat: "rules"},
    {id: "shop", name: "Shop", tab: "shop", c: 24, r: 15, w: 5, h: 4, ht: 2.6, wall: 0xfdeef3, roof: 0xc4577a}
  ];
  BLD.forEach(b => { b.dc = b.c + Math.floor(b.w / 2); b.dr = b.r + b.h - 1; });
  const TREES = [[0,0],[1,9],[0,20],[13,1],[16,6],[23,6],[28,1],[29,6],[0,12],[9,20],[16,21],[23,21],[29,13],[9,9],[22,12],[29,20],[13,13],[1,1],[28,4],[8,13]];
  const wx = c => c - COLS / 2 + .5, wz = r => r - ROWS / 2 + .5;
  const M = c => new THREE.MeshLambertMaterial({color: c});
  let renderer, scene, camera, sun, hemi, player, clock, built = false, cv, grid, raf = 0, keys = {}, path = [], lastDoor = null, npcs = [], clouds = [], trees = [], marks = {}, lit = [], camPos;
  let P = (() => { try { return JSON.parse(localStorage.getItem("hq-player3d")) || null; } catch (e) { return null; } })() || {x: wx(14.5), z: wz(12), yaw: 0};
  const savePos = () => { try { localStorage.setItem("hq-player3d", JSON.stringify(P)); } catch (e) {} };

  function makeGrid() {
    grid = []; for (let r = 0; r < ROWS; r++) grid.push(new Array(COLS).fill("g"));
    for (let c = 0; c < COLS; c++) { grid[10][c] = "p"; grid[11][c] = "p"; grid[20][c] = "p"; }
    for (let r = 0; r < ROWS; r++) { grid[r][14] = "p"; grid[r][15] = "p"; }
    for (const b of BLD) {
      for (let r = b.r; r < b.r + b.h; r++) for (let c = b.c; c < b.c + b.w; c++) grid[r][c] = "b";
      grid[b.dr][b.dc] = "d";
      for (let r = b.dr + 1; r < ROWS && grid[r][b.dc] !== "b"; r++) { if (grid[r][b.dc] === "p" && r !== b.dr + 1) break; grid[r][b.dc] = "p"; }
    }
    for (const [c, r] of TREES) if (grid[r] && grid[r][c] === "g") grid[r][c] = "t";
    if (owned("fountain")) for (const [c, r] of [[14,10],[15,10],[14,11],[15,11]]) grid[r][c] = "w";
  }
  const solidAt = (x, z) => { const c = Math.floor(x + COLS / 2), r = Math.floor(z + ROWS / 2); return c < 0 || r < 0 || c >= COLS || r >= ROWS || "btw".includes(grid[r][c]); };
  const blocked = (x, z) => [[-.22, -.22], [.22, -.22], [-.22, .22], [.22, .22]].some(([a, b]) => solidAt(x + a, z + b));

  function label(text, bg, fg, scale) {
    const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = 256; c.height = 64;
    g.fillStyle = bg; g.beginPath(); g.roundRect ? g.roundRect(4, 4, 248, 56, 14) : g.rect(4, 4, 248, 56); g.fill();
    g.fillStyle = fg; g.font = "bold 30px -apple-system,Segoe UI,Arial,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 128, 34);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({map: new THREE.CanvasTexture(c), depthWrite: false})); s.scale.set(scale * 4, scale, 1); return s;
  }
  function blocky(shirt, pants, skin, hair) {
    const g = new THREE.Group(), box = (w, h, d, col, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(col)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
    const legL = new THREE.Group(), legR = new THREE.Group(), armL = new THREE.Group(), armR = new THREE.Group();
    legL.position.set(-.1, .4, 0); legR.position.set(.1, .4, 0); armL.position.set(-.27, .78, 0); armR.position.set(.27, .78, 0);
    for (const [grp, col, w, h] of [[legL, pants, .18, .4], [legR, pants, .18, .4], [armL, skin, .14, .38], [armR, skin, .14, .38]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .18), M(col)); m.position.y = -h / 2; m.castShadow = true; grp.add(m); g.add(grp); }
    box(.4, .42, .22, shirt, 0, .61, 0);
    for (const a of [armL, armR]) { const s = new THREE.Mesh(new THREE.BoxGeometry(.15, .14, .19), M(shirt)); s.position.y = -.05; a.add(s); }
    box(.32, .32, .3, skin, 0, 1, 0);
    box(.34, .1, .32, hair, 0, 1.17, 0); box(.34, .18, .06, hair, 0, 1.08, -.14);
    box(.05, .05, .02, 0x111111, -.07, 1.02, .155); box(.05, .05, .02, 0x111111, .07, 1.02, .155);
    g.userData = {legL, legR, armL, armR, phase: 0};
    return g;
  }
  function animateWalk(ch, moving, dt) {
    const u = ch.userData; u.phase += moving ? dt * 10 : 0;
    const s = moving ? Math.sin(u.phase) * .7 : u.legL.rotation.x * .8;
    u.legL.rotation.x = s; u.legR.rotation.x = -s; u.armL.rotation.x = -s; u.armR.rotation.x = s;
    ch.position.y = moving ? Math.abs(Math.sin(u.phase)) * .04 : 0;
  }

  function build() {
    makeGrid();
    scene = new THREE.Scene(); scene.background = new THREE.Color(0x9fd3f0); scene.fog = new THREE.Fog(0x9fd3f0, 22, 46);
    hemi = new THREE.HemisphereLight(0xffffff, 0x6d8a4f, .75); scene.add(hemi);
    sun = new THREE.DirectionalLight(0xffffff, .85); sun.position.set(-10, 18, 8); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, {left: -18, right: 18, top: 14, bottom: -14, near: 1, far: 50}); scene.add(sun);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(COLS + 20, ROWS + 20), M(0x8cc56e)); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.name = "ground"; scene.add(ground);
    const pathMat = M(0xe5cf9c), pg = new THREE.BoxGeometry(1, .04, 1);
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if ("pd".includes(grid[r][c])) { const t = new THREE.Mesh(pg, pathMat); t.position.set(wx(c), .02, wz(r)); t.receiveShadow = true; scene.add(t); }
    lit = [];
    for (const b of BLD) {
      const g = new THREE.Group(), w = b.w - .2, d = b.h - .2, x = wx(b.c) + (b.w - 1) / 2, z = wz(b.r) + (b.h - 1) / 2;
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, b.ht, d), M(b.wall)); body.position.y = b.ht / 2; body.castShadow = body.receiveShadow = true; g.add(body);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * .62, 1.4, 4), M(b.roof)); roof.rotation.y = Math.PI / 4; roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); roof.position.y = b.ht + .7; roof.castShadow = true; g.add(roof);
      const winMat = new THREE.MeshLambertMaterial({color: 0xbfe3f5, emissive: 0x000000}); lit.push(winMat);
      for (let i = -w / 2 + .9; i < w / 2 - .5; i += 1.6) { if (Math.abs(x + i - wx(b.dc)) < .7) continue;
        for (const y of b.ht > 3 ? [1.2, 2.6] : [1.3]) { const wn = new THREE.Mesh(new THREE.BoxGeometry(.6, .6, .05), winMat); wn.position.set(i, y, d / 2 + .03); g.add(wn); } }
      const door = new THREE.Mesh(new THREE.BoxGeometry(.7, 1.2, .06), M(0x6b4a32)); door.position.set(wx(b.dc) - x, .6, d / 2 + .04); g.add(door);
      const sign = label(b.name, "rgba(255,255,255,.95)", "#2b2420", .4); sign.position.set(0, b.ht + 1.9, 0); g.add(sign); b.sign = sign;
      const bang = label("!", "#e0a800", "#2b2420", .5); bang.scale.set(.5, .5, 1); bang.position.set(0, b.ht + 2.6, 0); bang.visible = false; g.add(bang); b.bang = bang;
      if (b.id === "uni" && owned("uni_wing")) { const wing = new THREE.Mesh(new THREE.BoxGeometry(2, 3, 3), M(b.wall)); wing.position.set(w / 2 + 1, 1.5, 0); wing.castShadow = true; g.add(wing); }
      if (b.id === "gym" && owned("gym_rack")) { const rack = new THREE.Mesh(new THREE.BoxGeometry(1, 1, .3), M(0x333333)); rack.position.set(w / 2 + .7, .5, d / 2 - .3); g.add(rack); }
      g.position.set(x, 0, z); scene.add(g); b.group = g; b.cx = x; b.cz = z; b.hw = w / 2; b.hd = d / 2;
      g.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; } });
    }
    trees = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (grid[r][c] === "t") {
      const t = new THREE.Group(); const trunk = new THREE.Mesh(new THREE.BoxGeometry(.25, .8, .25), M(0x6b4a32)); trunk.position.y = .4; trunk.castShadow = true; t.add(trunk);
      const top = new THREE.Group(); top.position.y = .8; t.add(top);
      for (const [s, y] of [[.9, .35], [.6, .85]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(s, s * .8, s), M(0x5aa04f)); l.position.y = y; l.castShadow = true; top.add(l); }
      t.position.set(wx(c), 0, wz(r)); t.userData = {top, p: Math.random() * 6}; scene.add(t); trees.push(t);
    }
    if (owned("fountain")) { const f = new THREE.Mesh(new THREE.CylinderGeometry(.95, 1.05, .35, 16), M(0xb8b2a6)); f.position.set(0, .18, 0); scene.add(f);
      const water = new THREE.Mesh(new THREE.CylinderGeometry(.8, .8, .05, 16), new THREE.MeshLambertMaterial({color: 0x7fc3e0, emissive: 0x113344})); water.position.set(0, .36, 0); water.name = "water"; scene.add(water); }
    clouds = [];
    for (let i = 0; i < 7; i++) { const cl = new THREE.Group(); for (let k = 0; k < 3; k++) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.4 + Math.random(), .5, .9), new THREE.MeshLambertMaterial({color: 0xffffff})); p.position.set(k * .8 - .8, Math.random() * .2, Math.random() * .4); p.castShadow = true; cl.add(p); }
      cl.position.set(-20 + Math.random() * 40, 13 + Math.random(), -14 + Math.random() * 24); cl.scale.setScalar(1.6); cl.userData.v = .3 + Math.random() * .4; scene.add(cl); clouds.push(cl); }
    npcs = [];
    const looks = [[0x2e86de, 0x34495e, 0xf1c27d, 0x6b3e26], [0xf39c12, 0x2c3e50, 0xe0ac69, 0x1e1e1e], [0x27ae60, 0x7f8c8d, 0x8d5524, 0x1e1e1e], [0x8e44ad, 0x2d3436, 0xffdbac, 0xd4a017], [0xe84393, 0x34495e, 0xc68642, 0x3b2314]];
    for (let i = 0; i < 6; i++) { const L = looks[i % looks.length], n = blocky(L[0], L[1], L[2], L[3]); n.scale.setScalar(.92);
      const pathTiles = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (grid[r][c] === "p") pathTiles.push([c, r]);
      const [c, r] = pathTiles[Math.floor(Math.random() * pathTiles.length)]; n.position.set(wx(c), 0, wz(r)); n.userData.route = []; n.userData.wait = Math.random() * 3; scene.add(n); npcs.push(n); }
    player = blocky(0xc0392b, 0x2d3a6b, 0x8d5a3b, 0x1e1e1e); player.position.set(P.x, 0, P.z); player.rotation.y = P.yaw; scene.add(player);
    const ring = new THREE.Mesh(new THREE.RingGeometry(.3, .38, 24), new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: .7})); ring.rotation.x = -Math.PI / 2; ring.position.y = .03; player.add(ring);
    camera = new THREE.PerspectiveCamera(45, 4 / 3, .1, 100); camPos = new THREE.Vector3(P.x, 9, P.z + 9); camera.position.copy(camPos);
    clock = new THREE.Clock(); built = true;
  }
  function bfs(sc, sr, tc, tr) {
    const key = (c, r) => r * COLS + c, prev = new Map([[key(sc, sr), null]]), q = [[sc, sr]];
    while (q.length) { const [c, r] = q.shift(); if (c === tc && r === tr) break;
      for (const [a, b] of [[1,0],[-1,0],[0,1],[0,-1]]) { const nc = c + a, nr = r + b, k = key(nc, nr);
        if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS || prev.has(k)) continue;
        if ("btw".includes(grid[nr][nc])) continue; prev.set(k, [c, r]); q.push([nc, nr]); } }
    if (!prev.has(key(tc, tr))) return [];
    const out = []; let cur = [tc, tr]; while (cur && !(cur[0] === sc && cur[1] === sr)) { out.unshift(cur); cur = prev.get(key(cur[0], cur[1])); } return out;
  }
  const tileOf = (x, z) => [Math.floor(x + COLS / 2), Math.floor(z + ROWS / 2)];
  function enter(b) { lastDoor = b.id; P.x = wx(b.dc); P.z = wz(b.dr + 1) + .2; P.yaw = 0; savePos(); S.tab = b.tab; location.hash = b.tab; render(); }
  function updateMarks() { const d = ds(new Date()), o = {}; for (const it of itemsFor(d)) if (statusOf(it, d).s !== "done") o[it.cat] = true; marks = o; for (const b of BLD) if (b.bang) b.bang.visible = !!(b.cat && marks[b.cat]); }
  function daylight() {
    const h = new Date().getHours() + new Date().getMinutes() / 60, night = h >= 22 || h < 6 ? 1 : h >= 19 ? (h - 19) / 3 : h < 7 ? 7 - h : 0;
    const sky = new THREE.Color(0x9fd3f0).lerp(new THREE.Color(0x1b2346), night);
    scene.background = sky; scene.fog.color = sky; hemi.intensity = .75 - .45 * night; sun.intensity = .85 - .7 * night;
    for (const m of lit) m.emissive.setHex(night > .4 ? 0xffc94a : 0x000000);
    return h;
  }
  function loop() {
    if (!cv || !cv.isConnected) { raf = 0; savePos(); return; }
    const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
    let dx = 0, dz = 0;
    if (keys.left) dx--; if (keys.right) dx++; if (keys.up) dz--; if (keys.down) dz++;
    if (dx || dz) path = [];
    else if (path.length) { const [c, r] = path[0], tx = wx(c), tz = wz(r), ex = tx - P.x, ez = tz - P.z, dist = Math.hypot(ex, ez);
      if (dist < .08) { path.shift(); } else { dx = ex / dist; dz = ez / dist; } }
    const moving = !!(dx || dz);
    if (moving) { const len = Math.hypot(dx, dz), sp = 3.4 * dt; dx /= len; dz /= len;
      if (!blocked(P.x + dx * sp, P.z)) P.x += dx * sp; if (!blocked(P.x, P.z + dz * sp)) P.z += dz * sp;
      const target = Math.atan2(dx, dz); let diff = target - P.yaw; while (diff > Math.PI) diff -= 2 * Math.PI; while (diff < -Math.PI) diff += 2 * Math.PI; P.yaw += diff * Math.min(1, dt * 12); }
    player.position.x = P.x; player.position.z = P.z; player.rotation.y = P.yaw; animateWalk(player, moving, dt);
    const [pc, pr] = tileOf(P.x, P.z - .45), door = BLD.find(b => b.dc === pc && b.dr === pr && P.z - wz(b.dr) < .2);
    if (door && door.id !== lastDoor) return enter(door);
    if (!door && lastDoor) { const lb = BLD.find(b => b.id === lastDoor); if (!lb || Math.hypot(P.x - wx(lb.dc), P.z - wz(lb.dr + 1)) > 1.2) lastDoor = null; }
    for (const n of npcs) { const u = n.userData;
      if (!u.route.length) { u.wait -= dt; animateWalk(n, false, dt); if (u.wait <= 0) { const [sc, sr] = tileOf(n.position.x, n.position.z); let tc, tr, tries = 0;
          do { tc = Math.floor(Math.random() * COLS); tr = Math.floor(Math.random() * ROWS); } while (grid[tr][tc] !== "p" && ++tries < 50);
          u.route = bfs(sc, sr, tc, tr).slice(0, 14); u.wait = 1 + Math.random() * 3; } continue; }
      const [c, r] = u.route[0], tx = wx(c), tz = wz(r), ex = tx - n.position.x, ez = tz - n.position.z, dist = Math.hypot(ex, ez);
      if (dist < .06) { u.route.shift(); continue; }
      n.position.x += ex / dist * 1.6 * dt; n.position.z += ez / dist * 1.6 * dt; n.rotation.y = Math.atan2(ex, ez); animateWalk(n, true, dt * .8); }
    for (const cl of clouds) { cl.position.x += cl.userData.v * dt; if (cl.position.x > 24) cl.position.x = -24; }
    for (const tr of trees) { tr.userData.top.rotation.z = Math.sin(t * 1.3 + tr.userData.p) * .04; }
    for (const b of BLD) if (b.bang && b.bang.visible) b.bang.position.y = b.ht + 2.6 + Math.sin(t * 3) * .12;
    const water = scene.getObjectByName("water"); if (water) water.material.emissive.setHSL(.55, .5, .12 + Math.sin(t * 2) * .04);
    for (const b of BLD) if (b.group) { const front = b.cz - b.hd > P.z - .3 && b.cz - b.hd < P.z + 7 && Math.abs(b.cx - P.x) < b.hw + 1.2, op = front ? .28 : 1;
      if (b.sign) b.sign.visible = !front && Math.abs(b.cz - P.z) < 12; b.group.traverse(o => { if (o.isMesh && o.material.opacity !== op) { o.material.opacity = op; o.material.depthWrite = op === 1; } }); }
    const want = new THREE.Vector3(P.x, 10.5, P.z + 7.5); camPos.lerp(want, Math.min(1, dt * 3)); camera.position.copy(camPos); camera.lookAt(P.x, .6, P.z);
    sun.position.set(P.x - 10, 18, P.z + 8); sun.target.position.set(P.x, 0, P.z); sun.target.updateMatrixWorld();
    if (Math.floor(t * 2) !== Math.floor((t - dt) * 2)) { updateMarks(); daylight(); }
    const w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== w * renderer.getPixelRatio() || cv.height !== h * renderer.getPixelRatio()) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  }
  function mount() {
    const host = document.getElementById("townHost"); if (!host) return;
    if (!renderer) {
      renderer = new THREE.WebGLRenderer({antialias: true}); renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      cv = renderer.domElement; cv.className = "town3d"; cv.tabIndex = 0; cv.setAttribute("aria-label", "3D town. Arrow keys or WASD to walk; walk into a door to enter.");
      const ray = new THREE.Raycaster(), v = new THREE.Vector2();
      cv.addEventListener("pointerdown", e => { const r = cv.getBoundingClientRect(); v.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(v, camera);
        const hits = ray.intersectObjects(scene.children, true); if (!hits.length) return; const p = hits[0].point;
        let [tc, tr] = tileOf(p.x, p.z); const b = BLD.find(b => tc >= b.c && tc < b.c + b.w && tr >= b.r && tr < b.r + b.h);
        if (b) { tc = b.dc; tr = b.dr + 1; lastDoor = null; }
        const [sc, sr] = tileOf(P.x, P.z); path = bfs(sc, sr, tc, tr); if (b) path.push([b.dc, b.dr]); cv.focus({preventScroll: true}); });
    }
    if (!built || mount.need) { build(); mount.need = false; }
    host.appendChild(cv); updateMarks(); daylight(); clock.getDelta();
    if (!raf) raf = requestAnimationFrame(loop);
  }
  const KM = {ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right"};
  addEventListener("keydown", e => { if (S.tab !== "town" || !KM[e.code]) return; if (/INPUT|SELECT|TEXTAREA/.test((document.activeElement || {}).tagName)) return; keys[KM[e.code]] = true; e.preventDefault(); });
  addEventListener("keyup", e => { if (KM[e.code]) keys[KM[e.code]] = false; });
  document.addEventListener("pointerdown", e => { const b = e.target.closest && e.target.closest("button[data-dir]"); if (b) { e.preventDefault(); keys[b.dataset.dir] = true; } });
  for (const ev of ["pointerup", "pointercancel"]) document.addEventListener(ev, () => { for (const d of ["up", "down", "left", "right"]) keys[d] = false; });
  return {mount, rebuild() { mount.need = true; }};
})();
