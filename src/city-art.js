/* Revision HQ: detailed building and street art for the neon city (three.js r128).
   Every builder returns a Group centred on the footprint, front face towards +z. */
const CityArt = (() => {
  if (!window.THREE) return null;
  const mats = {};
  const std = (key, o) => mats[key] || (mats[key] = new THREE.MeshStandardMaterial(Object.assign({roughness: .7, metalness: .05}, o)));
  const basic = (key, o) => mats[key] || (mats[key] = new THREE.MeshBasicMaterial(o));
  const ctex = (w, h, fn, rep) => { const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };
  let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;

  /* ---------- materials ---------- */
  const M = {
    concrete: () => std("concrete", {color: 0xb8b2c8, roughness: .85}),
    darkConcrete: () => std("dconc", {color: 0x4a4560, roughness: .85}),
    stone: () => std("stone", {color: 0xe6dcc6, roughness: .8}),
    steel: () => std("steel", {color: 0xaab3c5, metalness: .5, roughness: .35}),
    chrome: () => std("chrome", {color: 0xd9e2ee, metalness: .45, roughness: .22, emissive: 0x1a1d2e}),
    gold: () => std("gold", {color: 0xffc83d, metalness: .7, roughness: .3, emissive: 0x4a3000}),
    darkGlass: () => std("dglass", {color: 0x1b2340, metalness: .9, roughness: .08}),
    roof: () => std("roof", {color: 0x2a2738, roughness: .9}),
    rail: () => std("rail", {color: 0x2b2b35, metalness: .6, roughness: .4}),
    plant: () => std("plant", {color: 0x2f8a55, roughness: .9}),
    pot: () => std("pot", {color: 0x8a5a3a, roughness: .9}),
    wood: () => std("wood", {color: 0x7a5233, roughness: .8}),
    red: () => std("red", {color: 0xc0392b, roughness: .5}),
    white: () => std("white", {color: 0xf2f2f2, roughness: .6})
  };
  const brick = (base, line) => std("brick" + base, {map: ctex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); g.fillStyle = line;
      for (let r = 0; r < 16; r++) { g.fillRect(0, r * 16, w, 2); for (let c = 0; c < 8; c++) g.fillRect(c * 32 + (r % 2) * 16, r * 16, 2, 16); }
      for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * .08})`; g.fillRect(rnd() * w, rnd() * h, 6, 3); } }, [2, 2]), roughness: .9});
  const winTex = (cols, rows, glass, lit, curtains) => ctex(256, 512, (g, w, h) => {
    g.fillStyle = glass; g.fillRect(0, 0, w, h); const cw = w / cols, rh = h / rows;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const on = rnd() < .6, x = c * cw + cw * .12, y = r * rh + rh * .14, ww = cw * .76, hh = rh * .7;
      if (on) { const col = lit[rnd() < .75 ? 0 : 1]; const gr = g.createLinearGradient(x, y, x, y + hh); gr.addColorStop(0, col); gr.addColorStop(1, "rgba(255,180,90,.55)"); g.fillStyle = gr; g.fillRect(x, y, ww, hh);
        if (curtains && rnd() < .5) { g.fillStyle = "rgba(120,60,90,.55)"; g.fillRect(x, y, ww * .3, hh); g.fillRect(x + ww * .7, y, ww * .3, hh); }
        if (rnd() < .25) { g.fillStyle = "rgba(20,20,40,.5)"; g.fillRect(x + ww * .4, y + hh * .35, ww * .14, hh * .65); } }
      else { g.fillStyle = "rgba(14,16,34,.92)"; g.fillRect(x, y, ww, hh); g.fillStyle = "rgba(160,180,255,.08)"; g.fillRect(x, y, ww * .4, hh); }
    } });
  const litGlass = (key, cols, rows, glass, lit, curtains) => mats[key] || (mats[key] = (() => { const t = winTex(cols, rows, glass, lit, curtains);
    return new THREE.MeshStandardMaterial({map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 1.05, metalness: .6, roughness: .12}); })());
  const neonTex = (text, color, font) => ctex(1024, 256, (g, w, h) => { g.font = font || "800 170px -apple-system,Segoe UI,Arial,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.shadowColor = color; g.shadowBlur = 40; g.fillStyle = color; g.fillText(text, w / 2, h / 2 + 8); g.shadowBlur = 10; g.fillStyle = "#ffffff"; g.globalAlpha = .55; g.fillText(text, w / 2, h / 2 + 8); });
  const neon = (text, color, width, font) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(width, width / 4), new THREE.MeshBasicMaterial({map: neonTex(text, color, font), transparent: true, depthWrite: false, toneMapped: false}));
    m.material.color.setScalar(4); return m; };

  /* ---------- helpers ---------- */
  const box = (g, w, h, d, mat, x, y, z, shadow) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); if (shadow !== false) { m.castShadow = true; m.receiveShadow = true; } g.add(m); return m; };
  const cyl = (g, r1, r2, h, mat, x, y, z, seg) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg || 16), mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  function tower(g, w, d, y0, h, glassMat, opt) {
    opt = opt || {}; const body = box(g, w, h, d, glassMat, 0, y0 + h / 2, 0);
    const fl = opt.floor || 1.1, slab = opt.slabMat || M.concrete();
    for (let y = y0 + fl; y < y0 + h - .1; y += fl) box(g, w + .1, .07, d + .1, slab, 0, y, 0, false);
    if (opt.fins) { const n = Math.round(w / .55); for (let i = 0; i <= n; i++) { const x = -w / 2 + i * w / n; box(g, .05, h, .1, opt.finMat || M.steel(), x, y0 + h / 2, d / 2 + .04, false); box(g, .05, h, .1, opt.finMat || M.steel(), x, y0 + h / 2, -d / 2 - .04, false); }
      const m = Math.round(d / .55); for (let i = 0; i <= m; i++) { const z = -d / 2 + i * d / m; box(g, .1, h, .05, opt.finMat || M.steel(), w / 2 + .04, y0 + h / 2, z, false); box(g, .1, h, .05, opt.finMat || M.steel(), -w / 2 - .04, y0 + h / 2, z, false); } }
    box(g, w + .18, .16, d + .18, M.darkConcrete(), 0, y0 + h + .08, 0); return body;
  }
  function parapetRail(g, w, d, y) { const r = M.rail(); for (const [x, z, ww, dd] of [[0, d / 2, w, .04], [0, -d / 2, w, .04], [w / 2, 0, .04, d], [-w / 2, 0, .04, d]]) box(g, ww, .04, dd, r, x, y + .45, z, false);
    for (let x = -w / 2; x <= w / 2; x += .5) { box(g, .03, .45, .03, r, x, y + .22, d / 2, false); box(g, .03, .45, .03, r, x, y + .22, -d / 2, false); } }
  function roofKit(g, w, d, y, n) { for (let i = 0; i < (n || 3); i++) { const x = (rnd() - .5) * (w - 1), z = (rnd() - .5) * (d - 1); box(g, .7, .45, .5, M.steel(), x, y + .22, z); cyl(g, .16, .16, .05, M.darkConcrete(), x, y + .47, z, 12); }
    const t = cyl(g, .35, .35, .8, M.wood(), w / 2 - .6, y + .9, -d / 2 + .6, 12); cyl(g, .38, .1, .3, M.wood(), w / 2 - .6, y + 1.45, -d / 2 + .6, 12);
    for (const [x, z] of [[w / 2 - .85, -d / 2 + .35], [w / 2 - .35, -d / 2 + .35], [w / 2 - .85, -d / 2 + .85], [w / 2 - .35, -d / 2 + .85]]) box(g, .05, .5, .05, M.steel(), x, y + .25, z); return t; }
  function planter(g, x, z, s) { s = s || 1; box(g, .5 * s, .35 * s, .5 * s, M.pot(), x, .18 * s, z); const p = new THREE.Mesh(new THREE.IcosahedronGeometry(.32 * s, 0), M.plant()); p.position.set(x, .55 * s, z); p.castShadow = true; g.add(p); }
  function glassDoors(g, x, z, w, mat) { box(g, w + .2, 1.5, .1, M.steel(), x, .75, z, false); const gl = std("doorglass", {color: 0xfff1c8, emissive: 0xffd98a, emissiveIntensity: .9, metalness: .3, roughness: .1});
    box(g, w / 2 - .04, 1.3, .04, gl, x - w / 4, .7, z + .05, false); box(g, w / 2 - .04, 1.3, .04, gl, x + w / 4, .7, z + .05, false); }
  function steps(g, x, z, w, n) { for (let i = 0; i < n; i++) box(g, w, .1, .3, M.stone(), x, .05 + i * .1, z + (n - i) * .28 - .1); }
  function columns(g, x0, x1, z, h, n, r) { for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * i / (n - 1); cyl(g, r, r * 1.08, h, M.stone(), x, h / 2 + .2, z, 18); box(g, r * 2.6, .14, r * 2.6, M.stone(), x, h + .26, z); box(g, r * 2.6, .2, r * 2.6, M.stone(), x, .1, z); } }
  function pediment(g, w, y, z, d) { const shape = new THREE.Shape(); shape.moveTo(-w / 2, 0); shape.lineTo(w / 2, 0); shape.lineTo(0, w * .22); shape.lineTo(-w / 2, 0);
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, {depth: d, bevelEnabled: false}), M.stone()); m.position.set(0, y, z - d / 2); m.castShadow = true; g.add(m); return m; }
  function balconies(g, w, d, y0, floors, fl, perRow) { const n = perRow; for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
      const x = -w / 2 + (i + .5) * w / n, y = y0 + f * fl + .02; box(g, w / n - .25, .06, .5, M.concrete(), x, y, d / 2 + .25, false);
      box(g, w / n - .25, .35, .02, std("glassrail", {color: 0x9fd8ff, transparent: true, opacity: .35, metalness: .5, roughness: .1}), x, y + .2, d / 2 + .5, false);
      if (rnd() < .45) planter(g, x + (rnd() - .5) * .6, d / 2 + .3, .45); } }
  function awning(g, x, y, z, w, d, colA, colB) { const t = ctex(256, 64, (c, W, H) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? colA : colB; c.fillRect(i * W / 8, 0, W / 8, H); } });
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, .06, d), new THREE.MeshStandardMaterial({map: t, roughness: .7})); m.position.set(x, y, z + d / 2); m.rotation.x = .25; m.castShadow = true; g.add(m); }
  function clockFace() { const c = document.createElement("canvas"); c.width = c.height = 256; const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    const draw = () => { const g = c.getContext("2d"), d = new Date(); g.fillStyle = "#fff8e6"; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.strokeStyle = "#2b2420"; g.lineWidth = 8; g.stroke();
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.fillStyle = "#2b2420"; g.fillRect(128 + Math.sin(a) * 96 - 4, 128 - Math.cos(a) * 96 - 4, 8, 8); }
      const hand = (a, l, wdt) => { g.lineWidth = wdt; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); g.stroke(); };
      hand((d.getHours() % 12 + d.getMinutes() / 60) / 12 * Math.PI * 2, 60, 10); hand(d.getMinutes() / 60 * Math.PI * 2, 88, 6); t.needsUpdate = true; };
    draw(); t.userData = {draw}; return t; }

  /* ---------- buildings ---------- */
  function uni(b) {
    const g = new THREE.Group(), w = b.w - .4, d = b.h - .4;
    // stone podium with colonnade
    box(g, w, 3, d, brick("#d9cdb5", "#bfb197"), 0, 1.5, 0);
    box(g, w + .3, .25, d + .3, M.stone(), 0, 3.1, 0);
    columns(g, -w / 2 + .5, w / 2 - .5, d / 2 + .6, 2.6, 7, .16); box(g, w, .3, 1.1, M.stone(), 0, 2.95, d / 2 + .5);
    steps(g, 0, d / 2 + .7, w * .7, 3); glassDoors(g, 0, d / 2 + .02, 1.6);
    const s = neon("UNIVERSITY", "#7fe6ff", 3.6); s.position.set(0, 3.45, d / 2 + 1.07); g.add(s);
    // stepped glass tower with fins
    const gm = litGlass("uni", 10, 18, "#20306b", ["#ffd98a", "#bfe9ff"]);
    tower(g, w * .82, d * .78, 3.2, 5.5, gm, {fins: true, floor: 1.1});
    tower(g, w * .64, d * .62, 8.9, 3.6, gm, {fins: true, floor: 1.1});
    tower(g, w * .44, d * .44, 12.7, 2.2, gm, {fins: true, floor: 1.1});
    parapetRail(g, w * .82, d * .78, 8.86); parapetRail(g, w * .64, d * .62, 12.66);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(w * .3, 2.6, 4), std("crown", {color: 0x9fe4ff, metalness: .9, roughness: .1, emissive: 0x2a8fd6, emissiveIntensity: .6})); crown.rotation.y = Math.PI / 4; crown.position.y = 16.3; crown.castShadow = true; g.add(crown);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(w * .3, .05, 8, 40), basic("ring", {color: 0x7fe6ff})); ring.rotation.x = Math.PI / 2; ring.position.y = 15.05; ring.material.color.setScalar(2); g.add(ring);
    cyl(g, .03, .03, 2.2, M.steel(), 0, 18.6, 0, 6); const tip = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), basic("tip", {color: 0xff3355})); tip.position.y = 19.7; tip.material.color.setScalar(3); g.add(tip); g.userData.blink = tip;
    for (const x of [-w / 2 - .4, w / 2 + .4]) { cyl(g, .03, .03, 4, M.steel(), x, 2, d / 2 + 1.4, 6); box(g, .7, .45, .02, std("flag" + x, {color: x < 0 ? 0x1d3c8f : 0xb4483c, side: THREE.DoubleSide}), x + .36, 3.7, d / 2 + 1.4, false); }
    for (const x of [-w / 2 + .6, w / 2 - .6]) planter(g, x, d / 2 + 1.6, 1.2);
    g.userData.top = 17.5; return g;
  }
  function gym(b) {
    const g = new THREE.Group(), w = b.w - .4, d = b.h - .4, h = 5.6;
    box(g, w, h, d, brick("#3b3450", "#2a2438"), 0, h / 2, 0);
    const front = litGlass("gymfront", 6, 2, "#2a1f3d", ["#ff9bd2", "#ffe0a0"]); box(g, w - .6, 3.6, .08, front, 0, 2.1, d / 2 + .02, false);
    for (let i = 0; i <= 6; i++) box(g, .08, 3.6, .1, M.steel(), -w / 2 + .3 + i * (w - .6) / 6, 2.1, d / 2 + .06, false);
    box(g, w - .6, .1, .14, M.steel(), 0, 2.2, d / 2 + .06, false);
    for (let i = 0; i < 5; i++) { const t = new THREE.Group(); box(t, .5, .2, .9, std("tread", {color: 0x111118}), 0, .3, 0); box(t, .08, .7, .08, M.steel(), 0, .6, -.4); box(t, .4, .25, .05, basic("treadscreen", {color: 0x55e0ff}), 0, 1, -.4, false); t.position.set(-w / 2 + .9 + i * 1.2, 0, d / 2 - .7); g.add(t); }
    const s = neon("GYM", "#ff4fa3", 3); s.position.set(0, 4.75, d / 2 + .05); g.add(s);
    const db = new THREE.Group(); cyl(db, .06, .06, 1, M.chrome(), 0, 0, 0, 10).rotation.z = Math.PI / 2; for (const x of [-.5, .5]) cyl(db, .22, .22, .16, M.chrome(), x, 0, 0, 16).rotation.z = Math.PI / 2; db.position.set(w / 2 - .9, 4.75, d / 2 + .25); g.add(db);
    // rooftop running track
    box(g, w + .2, .18, d + .2, M.darkConcrete(), 0, h + .09, 0);
    const track = new THREE.Mesh(new THREE.RingGeometry(1.4, 2, 48), std("track", {color: 0xc0392b, roughness: .9, side: THREE.DoubleSide})); track.rotation.x = -Math.PI / 2; track.scale.set(1.35, .9, 1); track.position.y = h + .2; g.add(track);
    const infield = new THREE.Mesh(new THREE.CircleGeometry(1.4, 40), std("turf", {color: 0x2f8a55})); infield.rotation.x = -Math.PI / 2; infield.scale.set(1.35, .9, 1); infield.position.y = h + .19; g.add(infield);
    parapetRail(g, w, d, h + .18); roofKit(g, w, d, h + .18, 2);
    g.userData.top = h + 1.6; return g;
  }
  function bank(b) {
    const g = new THREE.Group(), w = b.w - .4, d = b.h - .4;
    box(g, w, .5, d + .6, M.stone(), 0, .25, .3); steps(g, 0, d / 2 + .5, w * .8, 4);
    box(g, w, 3.6, d, M.stone(), 0, 2.3, 0);
    columns(g, -w / 2 + .35, w / 2 - .35, d / 2 + .45, 3.2, 6, .17);
    box(g, w + .2, .35, 1.2, M.stone(), 0, 4.05, d / 2 + .35); pediment(g, w + .2, 4.2, d / 2 + .35, 1.2);
    const s = neon("BANK", "#ffd23f", 2.2, "800 150px Georgia,serif"); s.position.set(0, 4.45, d / 2 + .97); g.add(s);
    glassDoors(g, 0, d / 2 + .02, 1.3);
    for (let i = 0; i < 4; i++) box(g, .1, .1, d + .02, M.gold(), -w / 2 + .1, 1 + i * .9, 0, false);
    const gm = litGlass("bank", 7, 14, "#153d4a", ["#a8ffcf", "#ffd98a"]);
    tower(g, w * .78, d * .7, 4.2, 6.6, gm, {fins: true, floor: 1.1, finMat: M.gold()});
    box(g, w * .78 + .3, .2, d * .7 + .3, M.gold(), 0, 10.9, 0);
    const pad = new THREE.Mesh(new THREE.CircleGeometry(1.1, 32), new THREE.MeshStandardMaterial({map: ctex(256, 256, (c, W, H) => { c.fillStyle = "#2b2b38"; c.fillRect(0, 0, W, H); c.strokeStyle = "#ffd23f"; c.lineWidth = 10; c.beginPath(); c.arc(128, 128, 110, 0, 7); c.stroke(); c.fillStyle = "#ffd23f"; c.font = "800 150px Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("H", 128, 136); })}));
    pad.rotation.x = -Math.PI / 2; pad.position.y = 11.02; g.add(pad);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, l = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), basic("padlight", {color: 0x39ffa0})); l.position.set(Math.cos(a) * 1.2, 11.05, Math.sin(a) * 1.2); l.material.color.setScalar(2.5); g.add(l); }
    g.userData.top = 11.8; return g;
  }
  function home(b) {
    const g = new THREE.Group(), w = b.w - .4, d = b.h - .4, h = 6.6, fl = 1.1;
    const wall = litGlass("home", 9, 6, "#4a2f3d", ["#ffcf8a", "#ffb3e6"], true);
    const body = box(g, w, h, d, [brick("#8a4b3c", "#6b382d"), brick("#8a4b3c", "#6b382d"), M.roof(), M.roof(), wall, brick("#8a4b3c", "#6b382d")], 0, h / 2, 0);
    for (let y = fl; y < h; y += fl) box(g, w + .08, .06, d + .08, M.stone(), 0, y, 0, false);
    balconies(g, w, d, fl, 5, fl, 3);
    box(g, 2.2, .12, 1, M.concrete(), 0, 1.35, d / 2 + .5); for (const x of [-1, 1]) box(g, .06, 1.3, .06, M.steel(), x, .65, d / 2 + .95, false);
    glassDoors(g, 0, d / 2 + .02, 1.2); const s = neon("HOME", "#c47bff", 1.6); s.position.set(0, 1.62, d / 2 + 1.02); g.add(s);
    for (let i = 0; i < 6; i++) box(g, .45, .32, .25, M.white(), w / 2 + .14, 1.6 + i * fl, (rnd() - .5) * (d - 1));
    // rooftop garden with string lights
    box(g, w + .1, .15, d + .1, M.darkConcrete(), 0, h + .07, 0); parapetRail(g, w, d, h + .15);
    for (let i = 0; i < 5; i++) planter(g, -w / 2 + .7 + i * (w - 1.4) / 4, -d / 2 + .7, 1.1);
    box(g, 1.6, .08, .9, M.wood(), .8, h + .55, .5); for (const [x, z] of [[.1, .1], [1.5, .1], [.1, .9], [1.5, .9]]) box(g, .05, .4, .05, M.wood(), x, h + .35, z);
    for (let i = 0; i < 14; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 6), basic("fairy", {color: 0xffe9a8})); l.material.color.setScalar(2.4); l.position.set(-w / 2 + .3 + i * (w - .6) / 13, h + 1.25 - Math.sin(i / 13 * Math.PI) * .25, d / 2 - .2); g.add(l); }
    g.userData.top = h + 1.5; return g;
  }
  function hall(b) {
    const g = new THREE.Group(), w = b.w - .4, d = b.h - .4;
    box(g, w, .4, d + .5, M.stone(), 0, .2, .25); steps(g, 0, d / 2 + .5, w * .5, 3);
    const win = litGlass("hall", 8, 3, "#3a3550", ["#ffe2a8", "#ffffff"]);
    box(g, w, 3.4, d, [M.stone(), M.stone(), M.roof(), M.roof(), win, M.stone()], 0, 2.1, 0);
    columns(g, -w / 2 + .6, w / 2 - .6, d / 2 + .4, 2.9, 6, .15); box(g, w + .1, .3, 1, M.stone(), 0, 3.95, d / 2 + .3); pediment(g, w * .6, 4.1, d / 2 + .3, 1);
    glassDoors(g, 0, d / 2 + .02, 1.3);
    box(g, 1.6, 4, 1.6, M.stone(), 0, 5.8, 0); box(g, 1.8, .2, 1.8, M.stone(), 0, 7.9, 0);
    const face = clockFace(); for (const [rot, z, x] of [[0, .81, 0], [Math.PI, -.81, 0], [Math.PI / 2, 0, .81], [-Math.PI / 2, 0, -.81]]) { const c = new THREE.Mesh(new THREE.CircleGeometry(.6, 32), new THREE.MeshBasicMaterial({map: face})); c.position.set(x, 6.6, z); c.rotation.y = rot; c.material.color.setScalar(1.4); g.add(c); }
    const dome = new THREE.Mesh(new THREE.SphereGeometry(.85, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.gold()); dome.position.y = 8; dome.castShadow = true; g.add(dome);
    cyl(g, .02, .02, 1.2, M.steel(), 0, 9.4, 0, 6); box(g, .5, .3, .02, std("hallflag", {color: 0xffd23f, side: THREE.DoubleSide}), .26, 9.8, 0, false);
    g.userData.top = 10.2; g.userData.clock = face; return g;
  }
  function diner(b) {
    const g = new THREE.Group(), w = b.w - .6, d = b.h - 1.2, h = 2.6;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w - d, h, d), M.chrome()); body.position.y = h / 2 + .2; body.castShadow = true; g.add(body);
    for (const x of [-(w - d) / 2, (w - d) / 2]) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(d / 2, d / 2, h, 24, 1, false, x < 0 ? Math.PI : 0, Math.PI), M.chrome()); cap.position.set(x, h / 2 + .2, 0); cap.castShadow = true; g.add(cap); }
    const band = litGlass("diner", 10, 1, "#3a1a1a", ["#ffd98a", "#ff9b6b"]); box(g, w - d, 1, d + .02, band, 0, 1.5, 0, false);
    box(g, w - d, .12, d + .04, basic("dinerstripe", {color: 0xff3355}), 0, .7, 0, false).material.color.setScalar(1.6);
    box(g, w - d, .12, d + .04, basic("dinerstripe2", {color: 0x4de1ff}), 0, 2.3, 0, false).material.color.setScalar(1.6);
    awning(g, 0, 2.25, d / 2, w - d, .7, "#ff3355", "#ffffff");
    const s = neon("DINER", "#ff6b4a", 2.4, "italic 800 150px Georgia,serif"); s.position.set(0, 3.25, d / 2 - .2); g.add(s);
    cyl(g, .06, .06, 4.5, M.steel(), w / 2 + .3, 2.25, d / 2 + .4, 8); const sign = neon("OPEN 24/7", "#7fe6ff", 1.6); sign.position.set(w / 2 + .3, 4.2, d / 2 + .45); g.add(sign);
    for (const x of [-1.2, 1.2]) { box(g, .5, .05, .5, M.white(), x, .75, d / 2 + 1, true); cyl(g, .03, .03, .7, M.steel(), x, .38, d / 2 + 1, 6); }
    g.userData.top = 4.6; return g;
  }
  function garage(b) {
    const g = new THREE.Group(), w = b.w - .4, d = b.h - .4, h = 3;
    box(g, w, h, d, M.darkConcrete(), 0, h / 2, 0);
    const ribs = ctex(128, 128, (c, W, H) => { c.fillStyle = "#8a8fa0"; c.fillRect(0, 0, W, H); for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? "#6e7385" : "#9aa0b2"; c.fillRect(0, i * 8, W, 4); } });
    for (let i = 0; i < 3; i++) { const x = -w / 2 + (i + .5) * w / 3; if (i === 1) { box(g, w / 3 - .4, 2.1, .05, std("garageopen", {color: 0x1a1a24, emissive: 0x332a10}), x, 1.05, d / 2 + .01, false);
        box(g, .1, 1.8, .1, M.steel(), x - .6, .9, d / 2 - .6); box(g, .1, 1.8, .1, M.steel(), x + .6, .9, d / 2 - .6); box(g, 1.4, .08, .9, std("lift", {color: 0xffd23f}), x, 1.1, d / 2 - .6); }
      else box(g, w / 3 - .4, 2.1, .05, new THREE.MeshStandardMaterial({map: ribs, metalness: .6, roughness: .4}), x, 1.05, d / 2 + .02, false);
      box(g, w / 3 - .3, .12, .1, basic("garlight", {color: 0x7fe6ff}), x, 2.25, d / 2 + .05, false).material.color.setScalar(2); }
    const s = neon("GARAGE", "#4de1ff", 2.6); s.position.set(0, 2.7, d / 2 + .06); g.add(s);
    box(g, w + .1, .15, d + .1, M.roof(), 0, h + .07, 0); roofKit(g, w, d, h + .15, 2);
    g.userData.top = h + 1; return g;
  }
  function shop(b) {
    const g = new THREE.Group(), w = b.w - .4, d = b.h - .4, h = 3.8;
    box(g, w, h, d, brick("#e8d5dc", "#cdb6bf"), 0, h / 2, 0);
    const disp = std("shopglass", {color: 0xfff1f6, emissive: 0xffd6e8, emissiveIntensity: .55, metalness: .3, roughness: .1});
    for (const x of [-w / 3, w / 3]) { box(g, w / 3 - .2, 1.7, .05, disp, x, 1.15, d / 2 + .02, false); box(g, w / 3, .1, .12, M.gold(), x, 2.05, d / 2 + .05, false);
      for (const dx of [-.35, .35]) { const man = new THREE.Group(); cyl(man, .12, .14, .6, M.white(), 0, .9, 0, 10); const head = new THREE.Mesh(new THREE.SphereGeometry(.1, 10, 8), M.white()); head.position.y = 1.32; man.add(head); man.position.set(x + dx, 0, d / 2 - .25); g.add(man); } }
    glassDoors(g, 0, d / 2 + .02, 1.1); awning(g, 0, 2.3, d / 2, w - .2, .8, "#ff4fa3", "#ffffff");
    const s = neon("SHOP", "#ff4fa3", 2.2); s.position.set(0, 3.1, d / 2 + .06); g.add(s);
    const upper = litGlass("shopup", 6, 1, "#3a2033", ["#ffd98a", "#ffb3e6"]); box(g, w - .6, .7, .05, upper, 0, 3.15, -d / 2 - .02, false);
    box(g, w + .1, .15, d + .1, M.roof(), 0, h + .07, 0); parapetRail(g, w, d, h + .15);
    g.userData.top = h + 1; return g;
  }
  function arena(b) {
    const g = new THREE.Group(), w = b.w - .4, d = b.h - .4, h = 3.4;
    const stud = (col, rx, ry) => std("stud" + col + rx + ry, {map: ctex(64, 64, (c, W, H) => { c.fillStyle = col; c.fillRect(0, 0, W, H); for (const [x, y] of [[16, 16], [48, 16], [16, 48], [48, 48]]) { c.fillStyle = "rgba(0,0,0,.25)"; c.beginPath(); c.arc(x + 2, y + 3, 9, 0, 7); c.fill(); c.fillStyle = "rgba(255,255,255,.35)"; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); } }, [rx, ry]), roughness: .45});
    // two-tone studded bowl: blue half, red half, white band
    box(g, w / 2, h, d, stud("#1e88e5", w, h * 2), -w / 4, h / 2, 0); box(g, w / 2, h, d, stud("#e03c31", w, h * 2), w / 4, h / 2, 0);
    box(g, w + .12, .5, d + .12, stud("#f2f2f2", w * 2, 1), 0, h - .25, 0); box(g, w + .3, .2, d + .3, std("arenarim", {color: 0x2b2f3a, roughness: .5}), 0, h + .1, 0);
    for (let i = 0; i < 9; i++) for (const z of [-d / 2, d / 2]) cyl(g, .09, .09, .08, std("studc", {color: 0xf2f2f2, roughness: .4}), -w / 2 + .3 + i * (w - .6) / 8, h + .24, z, 10);
    // entrance arch and glowing doors
    box(g, 1.7, 2.2, .2, std("archd", {color: 0x15171d}), 0, 1.1, d / 2 + .02); box(g, 2.1, .3, .3, std("archt", {color: 0xf5c518, roughness: .4}), 0, 2.3, d / 2 + .08);
    for (const x of [-.95, .95]) box(g, .3, 2.4, .3, std("archt", {color: 0xf5c518, roughness: .4}), x, 1.2, d / 2 + .08);
    const dg = std("arenadoor", {color: 0xbfe9ff, emissive: 0x39d0ff, emissiveIntensity: 1.1, metalness: .3, roughness: .1}); for (const x of [-.4, .4]) box(g, .74, 1.9, .05, dg, x, .95, d / 2 + .1, false);
    // LED screen with crossed rifles
    const scr = ctex(512, 256, (c, W, H) => { c.fillStyle = "#06070c"; c.fillRect(0, 0, W, H); c.strokeStyle = "#ffd23f"; c.lineWidth = 18; c.lineCap = "round"; c.beginPath(); c.moveTo(150, 200); c.lineTo(360, 60); c.moveTo(360, 200); c.lineTo(150, 60); c.stroke();
      c.font = "900 54px 'Arial Black',Arial"; c.textAlign = "center"; c.fillStyle = "#39d0ff"; c.fillText("1V1", W / 2, 150); c.font = "800 28px Arial"; c.fillStyle = "#fff"; c.fillText("FIRST TO 5", W / 2, 236); });
    const sm = new THREE.MeshBasicMaterial({map: scr, toneMapped: false}); sm.color.setScalar(1.6); const sc = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .75), sm); sc.position.set(-w / 2 + 1.1, 2.6, d / 2 + .02); g.add(sc);
    const s = neon("ARENA", "#ff4fa3", 2.4); s.position.set(.9, 2.75, d / 2 + .04); g.add(s);
    // floodlight masts on the corners, flags on the roof
    for (const [x, z] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) { cyl(g, .05, .07, 2.4, M.rail(), x, h + 1.2, z, 8); const L = box(g, .7, .35, .1, basic("flood", {color: 0xfff4d6}), x, h + 2.4, z, false); L.material.color.setScalar(2.6); L.lookAt(0, 0, 0); }
    for (const [x, col] of [[-1.2, "#1e88e5"], [1.2, "#e03c31"]]) { cyl(g, .03, .03, 1.2, M.rail(), x, h + .8, 0, 6); box(g, .6, .35, .02, std("flag" + col, {color: col, side: THREE.DoubleSide}), x + .31, h + 1.22, 0, false); }
    planter(g, -1.5, d / 2 + .5, .9); planter(g, 1.5, d / 2 + .5, .9);
    g.userData.top = h + 2.6; return g;
  }
  function library(b) {
    const g = new THREE.Group(), w = b.w - .4, d = b.h - .4, h = 5.2;
    // red-brick hall with a stone base and cornices
    box(g, w, h, d, brick("#8a4b3a", "#6e3a2c"), 0, h / 2, 0); box(g, w + .2, .5, d + .2, M.stone(), 0, .25, 0);
    for (const y of [2.6, h]) box(g, w + .3, .22, d + .3, M.stone(), 0, y, 0);
    // tall arched windows, lit warm, with stone surrounds
    const win = std("libwin", {color: 0xffe2a0, emissive: 0xffc260, emissiveIntensity: 1.1, roughness: .2}), frame = M.stone();
    for (let i = 0; i < 4; i++) { const x = -w / 2 + .75 + i * (w - 1.5) / 3; if (Math.abs(x) < .8) continue;
      for (const y0 of [.8, 3]) { box(g, .62, 1.45, .05, win, x, y0 + .72, d / 2 + .02, false); const arch = new THREE.Mesh(new THREE.CircleGeometry(.31, 18, 0, Math.PI), win); arch.position.set(x, y0 + 1.45, d / 2 + .025); g.add(arch);
        box(g, .76, .08, .1, frame, x, y0 - .02, d / 2 + .06, false); for (const sx of [-.36, .36]) box(g, .07, 1.5, .08, frame, x + sx, y0 + .72, d / 2 + .05, false); box(g, .05, 1.45, .04, frame, x, y0 + .72, d / 2 + .05, false); } }
    // grand entrance: portico, columns, pediment, steps, doors
    columns(g, -1.1, 1.1, d / 2 + .7, 2.4, 4, .13); box(g, 2.8, .25, 1.2, M.stone(), 0, 2.72, d / 2 + .55); pediment(g, 2.9, 2.85, d / 2 + .55, 1.2);
    steps(g, 0, d / 2 + .75, 2.6, 3); glassDoors(g, 0, d / 2 + .02, 1.2);
    const s = neon("LIBRARY", "#ffd98a", 2.8, "800 150px Georgia,serif"); s.position.set(0, 4.1, d / 2 + .06); g.add(s);
    // copper dome with a lantern
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.4, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), std("copper", {color: 0x4fa38a, metalness: .5, roughness: .35})); dome.position.y = h + .3; g.add(dome);
    cyl(g, 1.5, 1.5, .3, M.stone(), 0, h + .2, 0, 28); cyl(g, .22, .22, .5, std("lantern", {color: 0xffe2a0, emissive: 0xffc260, emissiveIntensity: 1.4}), 0, h + 1.9, 0, 12); cyl(g, .02, .02, .7, M.steel(), 0, h + 2.4, 0, 6);
    roofKit(g, w, d, h + .1, 1);
    // banners and a giant open-book sculpture on the lawn
    for (const x of [-w / 2 + .3, w / 2 - .3]) { box(g, .5, 1.6, .03, std("banner" + x, {color: x < 0 ? 0x7a1f2b : 0x1d3c8f, side: THREE.DoubleSide}), x, 3.6, d / 2 + .1, false); }
    const book = new THREE.Group(); for (const sd of [-1, 1]) { const pg = box(book, .7, .06, .9, std("bookpage", {color: 0xf6f0e0, roughness: .8}), sd * .36, .0, 0); pg.rotation.z = sd * -.25; } box(book, .08, .12, .95, std("bookspine", {color: 0x7a1f2b}), 0, -.06, 0);
    cyl(book, .25, .3, .55, M.stone(), 0, -.4, 0, 12); book.position.set(w / 2 - .7, .95, d / 2 + 1.5); g.add(book);
    for (const x of [-w / 2 + .6]) planter(g, x, d / 2 + 1.5, 1.1);
    g.userData.top = h + 2.6; return g;
  }
  const builders = {uni, gym, bank, home, hall, kitchen: diner, garage, shop, arena, library};

  /* ---------- street furniture ---------- */
  function streetLamp() { const g = new THREE.Group(); cyl(g, .05, .07, 2.4, M.rail(), 0, 1.2, 0, 8); box(g, .7, .05, .05, M.rail(), .32, 2.38, 0, false);
    const head = box(g, .3, .08, .18, M.rail(), .62, 2.33, 0, false); const bulb = new THREE.Mesh(new THREE.BoxGeometry(.24, .03, .14), basic("lampbulb", {color: 0xfff0c0})); bulb.material.color.setScalar(3); bulb.position.set(.62, 2.28, 0); g.add(bulb);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1.4, 28), new THREE.MeshBasicMaterial({color: 0xffc878, transparent: true, opacity: .3, depthWrite: false, blending: THREE.AdditiveBlending})); pool.name = "lamppool"; pool.rotation.x = -Math.PI / 2; pool.position.set(.62, .07, 0); g.add(pool); bulb.name = "lampbulb"; return g; }
  function trafficLight() { const g = new THREE.Group(); cyl(g, .04, .04, 2, M.rail(), 0, 1, 0, 8); box(g, .18, .5, .16, std("tlbox", {color: 0x1a1a22}), 0, 2.1, 0);
    const lights = [0xff3344, 0xffc93d, 0x39ff88].map((c, i) => { const l = new THREE.Mesh(new THREE.CircleGeometry(.05, 12), new THREE.MeshBasicMaterial({color: c})); l.position.set(0, 2.26 - i * .15, .085); g.add(l); return l; });
    g.userData.lights = lights; return g; }
  function bench() { const g = new THREE.Group(); box(g, 1, .06, .35, M.wood(), 0, .42, 0); box(g, 1, .3, .05, M.wood(), 0, .62, -.16); for (const x of [-.42, .42]) box(g, .05, .42, .3, M.rail(), x, .21, 0); return g; }
  function crosswalk(x, z, along) { const g = new THREE.Group(); for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(along ? .14 : 1.6, .02, along ? 1.6 : .14), std("zebra", {color: 0xf0f0f0, roughness: .6})); s.position.set(along ? -.75 + i * .3 : 0, .045, along ? 0 : -.75 + i * .3); g.add(s); } g.position.set(x, 0, z); return g; }
  function boat() { const g = new THREE.Group(); const hull = new THREE.Mesh(new THREE.BoxGeometry(1.6, .3, .6), M.white()); hull.position.y = .1; g.add(hull); box(g, .6, .3, .45, std("cabin", {color: 0x2b3a78}), -.1, .4, 0);
    const l = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), basic("boatlight", {color: 0x39ff88})); l.material.color.setScalar(3); l.position.set(.7, .3, 0); g.add(l); return g; }
  function skyline(n, radius) { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const a = -Math.PI * .95 + i / n * Math.PI * 1.9, h = 4 + rnd() * 14, w = 1.5 + rnd() * 2.5;
      const mat = litGlass("sky" + (i % 4), 6, 16, "#141030", ["#ffd98a", "#9fe4ff"]); const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mat); m.position.set(Math.cos(a) * radius, h / 2, Math.sin(a) * radius - 6); g.add(m); } return g; }
  return {builders, streetLamp, trafficLight, bench, crosswalk, boat, skyline};
})();
