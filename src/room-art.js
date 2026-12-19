/* Revision HQ: detailed interiors. RoomArt.build(b, blocky, car) returns a THREE.Scene with userData.me (the player). */
const RoomArt = (() => {
  if (!window.THREE) return null;
  const W = 12, D = 9, H = 4.6;
  let seed = 11; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const tex = (w, h, fn, rep) => { const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };
  const S = (c, o) => new THREE.MeshStandardMaterial(Object.assign({color: c, roughness: .7, metalness: .05}, o || {}));
  const Bm = (c, o) => new THREE.MeshBasicMaterial(Object.assign({color: c}, o || {}));
  const glow = (c, k) => { const m = Bm(c); m.color.multiplyScalar(k || 2.5); return m; };
  const box = (p, w, h, d, m, x, y, z, ry) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); if (ry) o.rotation.y = ry; o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const cyl = (p, r1, r2, h, m, x, y, z, seg) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg || 16), m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  const plane = (p, w, h, m, x, y, z, ry) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.y = ry || 0; p.add(o); return o; };
  const canvasPlane = (p, w, h, cw, ch, fn, x, y, z, ry, lit) => plane(p, w, h, (lit ? Bm : S)(0xffffff, {map: tex(cw, ch, fn)}), x, y, z, ry);

  /* ---------- surfaces ---------- */
  const floors = {
    wood: () => S(0xffffff, {map: tex(512, 512, (g, w, h) => { for (let i = 0; i < 8; i++) { const l = 120 + rnd() * 50; g.fillStyle = `rgb(${l},${l * .7 | 0},${l * .45 | 0})`; g.fillRect(0, i * 64, w, 64); g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(0, i * 64, w, 2);
      const off = rnd() * w; g.fillRect(off, i * 64, 2, 64); for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(60,30,10,${rnd() * .12})`; g.fillRect(rnd() * w, i * 64 + rnd() * 64, 40 + rnd() * 80, 1); } } }, [3, 3]), roughness: .55}),
    checker: (a, b) => S(0xffffff, {map: tex(256, 256, (g, w, h) => { for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { g.fillStyle = (r + c) % 2 ? a : b; g.fillRect(c * 64, r * 64, 64, 64); } }, [6, 4.5]), roughness: .35}),
    marble: () => S(0xffffff, {map: tex(512, 512, (g, w, h) => { g.fillStyle = "#ecebe6"; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(120,120,130,${.05 + rnd() * .15})`; g.lineWidth = 1 + rnd() * 2; g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (rnd() - .5) * 120; y += rnd() * 90; g.lineTo(x, y); } g.stroke(); }
      g.fillStyle = "rgba(0,0,0,.12)"; for (let i = 0; i <= 4; i++) { g.fillRect(i * 128, 0, 2, h); g.fillRect(0, i * 128, w, 2); } }, [3, 2.25]), roughness: .2, metalness: .1}),
    rubber: () => S(0xffffff, {map: tex(256, 256, (g, w, h) => { g.fillStyle = "#1d1d24"; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = rnd() < .5 ? "#2a2a33" : "#3a3a48"; g.fillRect(rnd() * w, rnd() * h, 2, 2); } g.fillStyle = "#111"; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h); }, [6, 4.5]), roughness: .95}),
    concrete: () => S(0xffffff, {map: tex(512, 512, (g, w, h) => { g.fillStyle = "#6e6e78"; g.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${rnd() < .5 ? 0 : 255},${rnd() < .5 ? 0 : 255},${rnd() < .5 ? 0 : 255},.03)`; g.fillRect(rnd() * w, rnd() * h, 3, 3); }
      for (let i = 0; i < 5; i++) { g.fillStyle = "rgba(10,10,15,.35)"; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 20 + rnd() * 40, 10 + rnd() * 20, rnd() * 3, 0, 7); g.fill(); } }, [2, 1.5]), roughness: .9}),
    carpet: (c) => S(0xffffff, {map: tex(256, 256, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 0; i < 2000; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * .08})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); } }, [5, 4]), roughness: 1})
  };
  const wallMat = (c, panel) => S(0xffffff, {map: tex(512, 256, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); if (panel) { g.fillStyle = "rgba(0,0,0,.06)"; for (let i = 0; i < 8; i++) g.fillRect(i * 64, 0, 2, h); g.fillStyle = "rgba(0,0,0,.08)"; g.fillRect(0, h * .62, w, 3); } for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * .03})`; g.fillRect(rnd() * w, rnd() * h, 3, 3); } }, [2, 1]), roughness: .9});
  function shell(s, wallC, floorM, opt) {
    opt = opt || {};
    const fl = plane(s, W, D, floorM, 0, 0, 0); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true;
    const ceil = plane(s, W, D, S(opt.ceil || 0xf4f2ee), 0, H, 0); ceil.rotation.x = Math.PI / 2;
    const wm = wallMat(wallC, opt.panel);
    plane(s, W, H, wm, 0, H / 2, -D / 2); plane(s, D, H, wm, -W / 2, H / 2, 0, Math.PI / 2); plane(s, D, H, wm, W / 2, H / 2, 0, -Math.PI / 2);
    const sk = S(opt.skirt || 0xffffff); box(s, W, .14, .04, sk, 0, .07, -D / 2 + .02); box(s, .04, .14, D, sk, -W / 2 + .02, .07, 0); box(s, .04, .14, D, sk, W / 2 - .02, .07, 0);
    box(s, W, .1, .06, sk, 0, H - .05, -D / 2 + .03);
    for (let x = -4; x <= 4; x += 4) for (let z = -2.5; z <= 2.5; z += 2.5) { box(s, .9, .03, .9, glow(0xfff4dc, 1.6), x, H - .02, z); const l = new THREE.PointLight(0xffe7c4, .28, 7, 2); l.position.set(x, H - .4, z); s.add(l); }
    s.add(new THREE.HemisphereLight(0xfff3e0, 0x3a3050, .55));
    const key = new THREE.DirectionalLight(0xffeedd, .5); key.position.set(4, 8, 6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, {left: -8, right: 8, top: 7, bottom: -7}); s.add(key);
  }
  function cityWindow(s, x, y, z, w, h, ry) {
    const t = tex(512, 400, (g, W2, H2) => { const gr = g.createLinearGradient(0, 0, 0, H2); gr.addColorStop(0, "#231660"); gr.addColorStop(.7, "#9b3fb0"); gr.addColorStop(1, "#ff7ab6"); g.fillStyle = gr; g.fillRect(0, 0, W2, H2);
      for (let i = 0; i < 40; i++) { g.fillStyle = "#fff"; g.globalAlpha = rnd() * .8; g.fillRect(rnd() * W2, rnd() * H2 * .5, 2, 2); } g.globalAlpha = 1;
      for (let i = 0; i < 18; i++) { const bw = 20 + rnd() * 40, bh = 80 + rnd() * 260, bx = i * 30 - 10; g.fillStyle = `rgb(${18 + i % 3 * 6},14,${40 + i % 4 * 8})`; g.fillRect(bx, H2 - bh, bw, bh);
        for (let k = 0; k < bh / 12; k++) for (let j = 0; j < bw / 9; j++) if (rnd() < .4) { g.fillStyle = rnd() < .7 ? "#ffd98a" : "#9fe4ff"; g.fillRect(bx + 3 + j * 9, H2 - bh + 6 + k * 12, 4, 5); } } });
    const g = new THREE.Group(); plane(g, w, h, Bm(0xffffff, {map: t}), 0, 0, 0);
    const fr = S(0xf4f4f4); box(g, w + .16, .08, .1, fr, 0, h / 2 + .04, .02); box(g, w + .16, .1, .2, fr, 0, -h / 2 - .05, .06); box(g, .08, h, .1, fr, -w / 2 - .04, 0, .02); box(g, .08, h, .1, fr, w / 2 + .04, 0, .02); box(g, .05, h, .06, fr, 0, 0, .02);
    g.position.set(x, y, z); g.rotation.y = ry || 0; s.add(g); return g;
  }
  function plant(s, x, z, sc) { sc = sc || 1; cyl(s, .22 * sc, .17 * sc, .4 * sc, S(0xc9b8a6), x, .2 * sc, z, 14);
    for (let i = 0; i < 7; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(.18 * sc, 8, 6), S(0x2f8a55)); l.scale.set(1, 1.6, .4); l.position.set(x + (rnd() - .5) * .3 * sc, (.55 + rnd() * .35) * sc, z + (rnd() - .5) * .3 * sc); l.rotation.set(rnd(), rnd() * 6, rnd()); s.add(l); } }
  function shelfBooks(s, x, z, ry, rows) { const g = new THREE.Group(), wood = S(0x6b4a32); rows = rows || 4;
    const Ht = rows * .62 + .1; box(g, 2.2, Ht, .05, wood, 0, Ht / 2, -.2); for (const x of [-1.08, 1.08]) box(g, .05, Ht, .45, wood, x, Ht / 2, 0); box(g, 2.2, .05, .45, wood, 0, Ht - .025, 0); const cols = [0xc0392b, 0x2980b9, 0xf1c40f, 0x27ae60, 0x8e44ad, 0xe67e22, 0x34495e, 0xecf0f1];
    for (let r = 0; r < rows; r++) { let px = -1; while (px < .95) { const bw = .06 + rnd() * .07, bh = .38 + rnd() * .16; box(g, bw, bh, .3, S(cols[Math.floor(rnd() * cols.length)], {roughness: .6}), px + bw / 2, .1 + r * .62 + bh / 2, .04); px += bw + .01; if (rnd() < .06) px += .15; } box(g, 2.1, .03, .4, wood, 0, .08 + r * .62, .02); }
    g.position.set(x, 0, z); g.rotation.y = ry || 0; s.add(g); return g; }
  function wallClock(s, x, y, z, ry) { canvasPlane(s, .55, .55, 256, 256, (g) => { const d = new Date(); g.fillStyle = "#fff"; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.lineWidth = 10; g.strokeStyle = "#222"; g.stroke();
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.fillStyle = "#222"; g.fillRect(128 + Math.sin(a) * 96 - 4, 128 - Math.cos(a) * 96 - 4, 8, 8); }
      const hand = (a, l, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); g.stroke(); };
      hand((d.getHours() % 12 + d.getMinutes() / 60) / 12 * 6.283, 60, 10); hand(d.getMinutes() / 60 * 6.283, 90, 6); }, x, y, z, ry); }
  function chair(s, x, z, ry, col) { const g = new THREE.Group(), m = S(col || 0x2d3a6b), leg = S(0x333333, {metalness: .6, roughness: .4}); box(g, .5, .06, .5, m, 0, .48, 0); box(g, .5, .5, .06, m, 0, .76, -.22);
    for (const [a, b] of [[-.21, -.21], [.21, -.21], [-.21, .21], [.21, .21]]) box(g, .04, .46, .04, leg, a, .23, b); g.position.set(x, 0, z); g.rotation.y = ry || 0; s.add(g); return g; }
  function laptop(s, x, y, z, ry) { const g = new THREE.Group(); box(g, .42, .02, .3, S(0xb8bcc8, {metalness: .7, roughness: .3}), 0, 0, 0); const sc = box(g, .42, .28, .015, S(0x22252f), 0, .14, -.15);
    const scr = plane(g, .38, .24, glow(rnd() < .5 ? 0x7fd3ff : 0xffe29a, 1.3), 0, .14, -.142); scr.rotation.x = 0; g.position.set(x, y, z); g.rotation.y = ry || 0; s.add(g); }
  function poster(s, text, sub, bg, fg, x, y, z, ry, w) { w = w || 1; canvasPlane(s, w, w * 1.4, 256, 360, (g, W2, H2) => { g.fillStyle = bg; g.fillRect(0, 0, W2, H2); g.fillStyle = fg; g.textAlign = "center"; g.font = "800 40px -apple-system,Arial";
      String(text).split("\n").forEach((l, i) => g.fillText(l, W2 / 2, 120 + i * 48)); g.font = "500 22px -apple-system,Arial"; String(sub || "").split("\n").forEach((l, i) => g.fillText(l, W2 / 2, 260 + i * 28)); }, x, y, z, ry); }
  function neonWord(s, text, color, x, y, z, ry, w) { const t = tex(1024, 256, (g, W2, H2) => { g.font = "800 150px -apple-system,Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.shadowColor = color; g.shadowBlur = 36; g.fillStyle = color; g.fillText(text, W2 / 2, H2 / 2); g.shadowBlur = 0; g.fillStyle = "#fff"; g.globalAlpha = .5; g.fillText(text, W2 / 2, H2 / 2); });
    const m = Bm(0xffffff, {map: t, transparent: true, depthWrite: false}); m.color.setScalar(3); plane(s, w || 3, (w || 3) / 4, m, x, y, z, ry); }
  function seated(s, blocky, x, z, ry, look) { const p = blocky(look[0], look[1], look[2], look[3]); p.position.set(x, .05, z); p.rotation.y = ry || 0; const u = p.userData; u.legL.rotation.x = u.legR.rotation.x = -1.4; u.armL.rotation.x = u.armR.rotation.x = -.9; if (u.kneeL) { u.seated = true; u.kneeL.rotation.x = u.kneeR.rotation.x = 1.4; } p.position.y = .02; s.add(p); return p; }
  const LOOKS = [[0x2e86de, 0x34495e, 0xf1c27d, 0x6b3e26], [0xf39c12, 0x2c3e50, 0xe0ac69, 0x1e1e1e], [0x27ae60, 0x7f8c8d, 0x8d5524, 0x1e1e1e], [0x8e44ad, 0x2d3436, 0xffdbac, 0xd4a017], [0xe84393, 0x34495e, 0xc68642, 0x3b2314]];

  /* ---------- rooms ---------- */
  function lecture(s, ctx) {
    shell(s, "#e8e2d6", floors.carpet("#3b4a6b"), {panel: true});
    // tiered rows: risers with desks, chairs and laptops
    for (let r = 0; r < 4; r++) { const z = -.6 + r * 1.25, y = r * .22; if (r) box(s, W - 1.5, y, 1.25, S(0x2f3b5a), 0, y / 2, z);
      box(s, W - 2.4, .06, .55, S(0xd8c3a0, {roughness: .5}), 0, y + .8, z - .25); box(s, W - 2.4, .7, .04, S(0xc4ad88), 0, y + .45, z - .02);
      for (let c = 0; c < 7; c++) { const x = -4.2 + c * 1.4; chair(s, x, z + .2, Math.PI, 0x34495e).position.y = y; if (rnd() < .6) laptop(s, x, y + .84, z - .25, 0); else { box(s, .3, .02, .22, S(0xffffff), x, y + .84, z - .25).rotation.y = .2; } }
      if (r === 1 || r === 3) seated(s, ctx.blocky, -2.8 + r * 1.4, z + .2, Math.PI, LOOKS[r]).position.y = y; }
    // front: whiteboard, projector screen, lectern
    const wb = tex(1024, 512, (g, w, h) => { g.fillStyle = "#fbfbf7"; g.fillRect(0, 0, w, h); g.fillStyle = "#1d3c8f"; g.font = "700 44px -apple-system,Arial"; g.fillText("EC3623 · Two-period model", 40, 66);
      g.strokeStyle = "#1d3c8f"; g.lineWidth = 6; g.beginPath(); g.moveTo(110, 110); g.lineTo(110, 460); g.lineTo(540, 460); g.stroke(); g.font = "600 32px -apple-system,Arial"; g.fillText("c'", 70, 130); g.fillText("c", 540, 500);
      g.strokeStyle = "#c0392b"; g.beginPath(); g.moveTo(110, 150); g.lineTo(480, 460); g.stroke(); g.strokeStyle = "#27ae60"; g.beginPath(); g.moveTo(170, 140); g.quadraticCurveTo(240, 380, 510, 420); g.stroke();
      g.fillStyle = "#c0392b"; g.fillText("slope −(1+r)", 320, 250); g.fillStyle = "#1d3c8f"; g.font = "600 30px -apple-system,Arial";
      ["MRS = 1 + r", "c + c'/(1+r) = we", "RE: tax timing neutral", "fails if r₁ < r₂ (T4)", "1 + r₂ = (1 + r₁)/a"].forEach((t, i) => g.fillText(t, 600, 160 + i * 56)); });
    box(s, 5, 2.3, .08, S(0xdddddd), -2.2, 2.35, -D / 2 + .08); plane(s, 4.8, 2.15, S(0xffffff, {map: wb, roughness: .3}), -2.2, 2.35, -D / 2 + .13); box(s, 5, .08, .2, S(0xaaaaaa), -2.2, 1.18, -D / 2 + .16);
    for (const [c, x] of [[0x1d3c8f, -3.5], [0xc0392b, -3.2], [0x27ae60, -2.9]]) box(s, .18, .04, .04, S(c), x, 1.24, -D / 2 + .2);
    const slide = tex(800, 450, (g, w, h) => { g.fillStyle = "#0f1a3a"; g.fillRect(0, 0, w, h); g.fillStyle = "#7fe6ff"; g.font = "800 46px -apple-system,Arial"; g.fillText("Topic 5", 40, 80); g.fillStyle = "#fff"; g.font = "600 34px -apple-system,Arial";
      ["Real intertemporal model", "Labour supply: N^s(w, r)", "Output demand Y^d slopes down in r", "Output supply Y^s slopes up in r"].forEach((t, i) => g.fillText(t, 40, 160 + i * 64)); });
    box(s, 3.4, 2, .04, S(0x222222), 3.3, 2.6, -D / 2 + .06); plane(s, 3.3, 1.9, glow(0xffffff, 1.15).clone(), 3.3, 2.6, -D / 2 + .09).material.map = slide;
    box(s, .9, 1.15, .6, S(0x6b4a32), 1, .58, -2.6); laptop(s, 1, 1.17, -2.6, Math.PI); box(s, .05, .4, .05, S(0x333333), .75, 1.35, -2.45);
    box(s, .5, .3, .5, S(0x2b2b33), 0, H - .3, 0); cyl(s, .06, .06, .3, S(0x333333), 0, H - .12, 0, 8);
    shelfBooks(s, -W / 2 + .26, -1, Math.PI / 2, 4); shelfBooks(s, -W / 2 + .26, 1.4, Math.PI / 2, 4);
    cityWindow(s, W / 2 - .03, 2.5, -1.6, 2, 1.6, -Math.PI / 2); cityWindow(s, W / 2 - .03, 2.5, 1.4, 2, 1.6, -Math.PI / 2);
    wallClock(s, 1, 3.9, -D / 2 + .05); neonWord(s, "EXIT", "#39ff88", W / 2 - .05, 3.9, 3.4, -Math.PI / 2, .8);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(.22, 20, 14), S(0x2e86de, {roughness: .4})); globe.position.set(-W / 2 + .7, 2.85, -1); s.add(globe);
    poster(s, "EC3613\n20 JAN", "Economics of\nInformation", "#7a3cff", "#fff", -W / 2 + .03, 2.8, 3, Math.PI / 2, .8);
    plant(s, W / 2 - .6, 3.6, 1.3); plant(s, -W / 2 + .6, 3.6, 1.1);
    return {pos: [0, 0, 3.2], cam: [[6.5, 3.6, 6.2], [1.5, 1.4, -1.2]]};
  }
  function gym(s, ctx) {
    shell(s, "#2c2f45", floors.rubber(), {ceil: 0x1d1d26, skirt: 0x111111});
    const mirror = S(0x9fb6d8, {metalness: .95, roughness: .05}); box(s, W - 1, 2.4, .04, mirror, 0, 1.6, -D / 2 + .04);
    neonWord(s, "NO DAYS OFF", "#ff4fa3", 0, 3.6, -D / 2 + .08, 0, 4.2);
    const chrome = S(0xd0d6e2, {metalness: .6, roughness: .25}), black = S(0x15151b, {roughness: .6}), red = S(0xd63031);
    // dumbbell rack
    box(s, 3.2, .08, .5, black, -3.6, .55, -3.6); box(s, 3.2, .08, .5, black, -3.6, .95, -3.6); for (const x of [-5.1, -2.1]) box(s, .08, 1, .5, black, x, .5, -3.6);
    for (let i = 0; i < 9; i++) for (const y of [.62, 1.02]) { const g = new THREE.Group(), sz = .07 + i * .008; cyl(g, .025, .025, .3, chrome, 0, 0, 0, 8).rotation.z = Math.PI / 2; for (const x of [-.13, .13]) cyl(g, sz, sz, .07, black, x, 0, 0, 12).rotation.z = Math.PI / 2; g.position.set(-5 + i * .34, y + sz, -3.6); s.add(g); }
    // squat rack + barbell
    for (const [x, z] of [[1.2, -3], [2.6, -3], [1.2, -2], [2.6, -2]]) box(s, .1, 2.6, .1, red, x, 1.3, z); box(s, 1.5, .1, .1, red, 1.9, 2.6, -3); box(s, 1.5, .1, .1, red, 1.9, 2.6, -2);
    const bar = new THREE.Group(); cyl(bar, .03, .03, 2.2, chrome, 0, 0, 0, 10).rotation.z = Math.PI / 2; for (const x of [-.85, -.95, .85, .95]) cyl(bar, .28, .28, .06, black, x, 0, 0, 20).rotation.z = Math.PI / 2; bar.position.set(1.9, 1.5, -2.5); s.add(bar);
    // bench press
    box(s, .4, .12, 1.3, black, 4.4, .5, -2.3); box(s, .08, .5, .08, chrome, 4.4, .25, -1.8); box(s, .08, .5, .08, chrome, 4.4, .25, -2.8);
    // treadmills with screens
    for (let i = 0; i < 3; i++) { const x = -3.4 + i * 2.2, z = 1.4; box(s, .9, .25, 1.8, black, x, .2, z); box(s, .75, .02, 1.6, S(0x2a2a30), x, .34, z); for (const dx of [-.4, .4]) box(s, .06, 1.1, .06, chrome, x + dx, .85, z - .8);
      box(s, .9, .06, .2, black, x, 1.38, z - .8); plane(s, .5, .3, glow(0x55e0ff, 1.6), x, 1.55, z - .78).rotation.x = -.4; }
    // punching bag, kettlebells, lockers, water cooler
    cyl(s, .02, .02, 1.2, chrome, 4.6, H - .6, 1.6, 6); cyl(s, .28, .28, 1.3, red, 4.6, 2.6, 1.6, 18);
    for (let i = 0; i < 5; i++) { const k = new THREE.Mesh(new THREE.SphereGeometry(.12 + i * .02, 14, 10), black); k.position.set(-1 + i * .45, .14 + i * .02, -3.8); s.add(k); }
    for (let i = 0; i < 6; i++) { box(s, .55, 2, .5, S(i % 2 ? 0x3d6fa8 : 0x345f90, {metalness: .4, roughness: .5}), W / 2 - .3, 1, -3.2 + i * .58, Math.PI / 2); box(s, .05, .12, .03, chrome, W / 2 - .56, 1.2, -3.2 + i * .58); }
    box(s, .35, 1, .35, S(0xdddddd), -W / 2 + .4, .5, 2.8); cyl(s, .15, .15, .4, S(0x6fc3ff, {transparent: true, opacity: .7}), -W / 2 + .4, 1.2, 2.8, 14);
    if (owned("gym_rack")) neonWord(s, "NEW RACK", "#39ff88", 1.9, 3, -2, 0, 1.4);
    cityWindow(s, -W / 2 + .03, 2.6, -.6, 2, 1.5, Math.PI / 2);
    return {pos: [0, 0, 3], cam: [[6.5, 3.4, 6], [1, 1.2, -1.5]]};
  }
  function home(s, ctx) {
    shell(s, "#e9ddef", floors.wood(), {skirt: 0xffffff});
    const has = owned, wood = S(0x7a5233), white = S(0xf2f2f2);
    // bed (basic or better), nightstand + alarm clock
    if (has("bed")) { box(s, 2.6, .35, 3.4, wood, 3.8, .3, -2); box(s, 2.5, .3, 3.3, S(0xffffff), 3.8, .62, -2); box(s, 2.55, .2, 2.2, S(0x6b8fc2), 3.8, .82, -1.55); box(s, 2.6, 1.4, .18, wood, 3.8, .9, -3.7); for (const x of [3.2, 4.4]) box(s, .8, .2, .45, S(0xf7f7f7), x, .88, -3.3); }
    else { box(s, 1.5, .3, 3, S(0x8a8a8a), 4.3, .2, -2.1); box(s, 1.4, .15, 2.9, S(0xdddddd), 4.3, .42, -2.1); box(s, .7, .14, .4, white, 4.3, .55, -3.3); }
    box(s, .6, .6, .5, wood, 2.1, .3, -3.5); canvasPlane(s, .28, .14, 128, 64, (g) => { g.fillStyle = "#111"; g.fillRect(0, 0, 128, 64); g.fillStyle = "#ff3344"; g.font = "700 44px monospace"; g.fillText("08:00", 6, 48); }, 2.1, .7, -3.24, 0, true);
    // wardrobe and laundry basket (always there)
    box(s, 1.8, 2.6, .7, S(0xe6e0d8), -4.8, 1.3, -3.9); box(s, .02, 2.4, .02, S(0x999999), -4.8, 1.3, -3.54); for (const x of [-4.9, -4.7]) box(s, .04, .3, .04, S(0x888888, {metalness: .8}), x, 1.3, -3.53);
    cyl(s, .3, .25, .55, S(0xb5a27a), -5.4, .28, -2.6, 14);
    if (has("desk")) { box(s, 2.4, .08, .9, wood, -2.6, .9, -3.6); for (const x of [-3.7, -1.5]) box(s, .08, .86, .8, wood, x, .43, -3.6);
      box(s, 1.1, .65, .05, S(0x111111), -2.6, 1.45, -3.9); plane(s, 1, .56, glow(0x7fd3ff, 1.2), -2.6, 1.45, -3.87); box(s, .1, .25, .1, S(0x222222), -2.6, 1.05, -3.88); box(s, .7, .03, .22, S(0x333333), -2.6, .95, -3.4); chair(s, -2.6, -2.8, Math.PI, 0x222222); }
    if (has("lamp")) { cyl(s, .1, .12, .04, S(0x333333), -1.7, .95, -3.7, 12); box(s, .03, .5, .03, S(0x333333), -1.7, 1.2, -3.7); const sh = cyl(s, .08, .18, .2, glow(0xffd27a, 1.4), -1.7, 1.48, -3.65, 14); const l = new THREE.PointLight(0xffc870, .9, 5, 2); l.position.set(-1.7, 1.4, -3.5); s.add(l); }
    if (has("plant")) { plant(s, -5.3, 3.4, 1.4); plant(s, 5.3, 3.6, 1); }
    if (has("rug")) { const r = plane(s, 4, 2.6, S(0xffffff, {map: tex(256, 160, (g, w, h) => { g.fillStyle = "#b5483c"; g.fillRect(0, 0, w, h); g.strokeStyle = "#f3d9a4"; g.lineWidth = 8; g.strokeRect(14, 14, w - 28, h - 28); g.strokeRect(40, 40, w - 80, h - 80); }), roughness: 1}), 0, .01, .6); r.rotation.x = -Math.PI / 2; }
    if (has("shelf")) shelfBooks(s, -W / 2 + .26, .2, Math.PI / 2, 4);
    if (has("poster")) poster(s, "CLASS OF\n2027", "BSc Economics\nJuly 2027", "#14213d", "#ffd23f", .4, 2.6, -D / 2 + .03, 0, 1);
    poster(s, "99 KG", "by 1 July 2027", "#00b894", "#fff", -.9, 2.6, -D / 2 + .03, 0, .8);
    if (has("chair")) { box(s, 1.2, .45, 1, S(0x6b9e5e), -1.4, .4, 2); box(s, 1.2, .8, .25, S(0x6b9e5e), -1.4, .85, 2.45); for (const x of [-1.9, -.9]) box(s, .2, .55, 1, S(0x5a8a4e), x, .5, 2); }
    if (has("tv")) { box(s, 2.4, .5, .5, wood, 1.5, .25, 3.9); box(s, 2, 1.15, .06, S(0x111111), 1.5, 1.15, 3.95); plane(s, 1.9, 1.05, glow(0x2b6cff, .6), 1.5, 1.15, 3.91, Math.PI); }
    wallClock(s, -2.6, 3.4, -D / 2 + .04);
    if (has("window")) { cityWindow(s, W / 2 - .03, 2.3, -.5, 3.4, 2.2, -Math.PI / 2); } else cityWindow(s, W / 2 - .03, 2.5, -.2, 1.4, 1.2, -Math.PI / 2);
    if (!["desk", "lamp", "plant", "rug", "shelf", "chair", "tv"].some(has)) neonWord(s, "BUY FURNITURE IN THE SHOP", "#c47bff", -2.4, 3.75, -D / 2 + .06, 0, 3.6);
    return {pos: [0, 0, 2.6], cam: [[6, 3.4, 6.2], [1.6, 1.2, -1.2]]};
  }
  function bank(s, ctx) {
    shell(s, "#ece6d6", floors.marble(), {panel: true, skirt: 0x8a7a50});
    const gold = S(0xffc83d, {metalness: .7, roughness: .3, emissive: 0x3a2600}), green = S(0x2f5d4a), glass = S(0xbfe8ff, {transparent: true, opacity: .25, metalness: .3, roughness: .05});
    for (let i = 0; i < 4; i++) { const x = -4.5 + i * 2.4; box(s, 2.2, 1.1, .8, green, x, .55, -2.4); box(s, 2.3, .06, .9, S(0x3a3a3a, {roughness: .3}), x, 1.13, -2.4); box(s, 2.2, 1, .03, glass, x, 1.7, -2.05); box(s, 2.2, .05, .05, gold, x, 2.22, -2.05);
      canvasPlane(s, .5, .18, 128, 48, (g) => { g.fillStyle = "#1a1a1a"; g.fillRect(0, 0, 128, 48); g.fillStyle = "#ffd23f"; g.font = "700 26px Arial"; g.fillText("Teller " + (i + 1), 14, 33); }, x, 2.4, -2.05, 0, true); }
    const vault = new THREE.Group(); cyl(vault, 1.3, 1.3, .35, S(0x9aa3ad, {metalness: .85, roughness: .25}), 0, 0, 0, 40).rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++) { const sp = box(vault, .08, 1.6, .08, S(0xd8dde4, {metalness: .9, roughness: .2}), 0, 0, .25); sp.rotation.z = i / 6 * Math.PI; } cyl(vault, .2, .2, .2, gold, 0, 0, .3, 16).rotation.x = Math.PI / 2;
    vault.position.set(3.4, 2.1, -D / 2 + .25); s.add(vault);
    const coins = Math.min(90, Math.floor(economy().coins / 8)); for (let i = 0; i < coins; i++) { const c = cyl(s, .13, .13, .04, gold, 3.4 + (rnd() - .5) * 1.4, .02 + Math.floor(i / 9) * .04, -2.9 + (rnd() - .5) * .6, 14); }
    canvasPlane(s, 3, .8, 512, 128, (g) => { g.fillStyle = "#14213d"; g.fillRect(0, 0, 512, 128); g.fillStyle = "#ffd23f"; g.font = "800 64px Georgia,serif"; g.textAlign = "center"; g.fillText("BANK OF HQ", 256, 86); }, -2.5, 3.6, -D / 2 + .04, 0, true);
    for (let i = 0; i < 5; i++) { cyl(s, .05, .07, .9, gold, -4 + i * 1.3, .45, .6, 10); const top = new THREE.Mesh(new THREE.SphereGeometry(.08, 10, 8), gold); top.position.set(-4 + i * 1.3, .92, .6); s.add(top); if (i < 4) { const rope = new THREE.Mesh(new THREE.TorusGeometry(.65, .03, 6, 20, Math.PI), S(0x8b1a1a)); rope.position.set(-3.35 + i * 1.3, .85, .6); rope.rotation.z = Math.PI; s.add(rope); } }
    box(s, .8, 1.6, .5, S(0x2b2b33), W / 2 - .5, .8, 2.4, -Math.PI / 2); plane(s, .4, .3, glow(0x39ff88, 1.3), W / 2 - .76, 1.2, 2.4, -Math.PI / 2);
    plant(s, -W / 2 + .6, 3.6, 1.4); plant(s, W / 2 - .6, -.4, 1.2);
    for (const x of [-5, 5]) cyl(s, .25, .3, H, S(0xe6dcc6), x, H / 2, -3.6, 18);
    return {pos: [-.5, 0, 2.8], cam: [[6.2, 3.4, 6.2], [1.5, 1.3, -1.4]]};
  }
  function diner(s, ctx) {
    shell(s, "#fff1df", floors.checker("#222222", "#f4f4f4"), {skirt: 0xd63031});
    const red = S(0xd63031, {roughness: .35}), chrome = S(0xd0d6e2, {metalness: .6, roughness: .25});
    box(s, 6.5, 1, .7, S(0xffffff), -1.6, .5, -3.2); box(s, 6.6, .08, .85, S(0x3a3a3a, {roughness: .3}), -1.6, 1.04, -3.2); box(s, 6.5, .1, .05, red, -1.6, .9, -2.84);
    for (let i = 0; i < 6; i++) { const x = -4.4 + i * 1.1; cyl(s, .05, .05, .7, chrome, x, .35, -2.3, 8); cyl(s, .24, .24, .1, red, x, .74, -2.3, 18); }
    box(s, 6.5, .04, .4, S(0x8a8a8a), -1.6, 2.1, -3.95); for (let i = 0; i < 8; i++) { box(s, .25, .3, .25, S([0xffffff, 0xf39c12, 0x2e86de][i % 3]), -4.4 + i * .8, 2.28, -3.95); }
    // booths along the window wall
    for (let i = 0; i < 3; i++) { const z = -1.4 + i * 1.9; box(s, .5, .9, 1.3, red, 4.2, .45, z - .7); box(s, .5, .9, 1.3, red, 4.2, .45, z + .7); box(s, .2, 1.3, 1.3, red, 4.55, .65, z - .7); box(s, .2, 1.3, 1.3, red, 4.55, .65, z + .7);
      box(s, .9, .06, .8, S(0xffffff, {roughness: .3}), 4.1, .78, z); cyl(s, .05, .05, .75, chrome, 4.1, .38, z, 8);
      box(s, .35, .02, .35, S(0xffffff), 4.1, .82, z - .15); cyl(s, .12, .12, .05, S(0x27ae60), 4.1, .85, z - .15, 14);
      cyl(s, .01, .01, 1.2, S(0x222222), 4.1, H - .6, z, 4); cyl(s, .2, .3, .25, glow(0xffd27a, 1.5), 4.1, H - 1.25, z, 16); const l = new THREE.PointLight(0xffc870, .5, 4, 2); l.position.set(4.1, H - 1.4, z); s.add(l); }
    cityWindow(s, W / 2 - .03, 2.2, -.5, 4.5, 1.6, -Math.PI / 2);
    // menu board, fridge, coffee machine with the caffeine rule, jukebox
    canvasPlane(s, 2.6, 1.4, 512, 280, (g, w, h) => { g.fillStyle = "#1b1b1b"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd23f"; g.font = "800 36px Arial"; g.fillText("MENU", 20, 46); g.fillStyle = "#fff"; g.font = "500 26px Arial";
      [["Protein bowl", "45g P"], ["5 eggs + toast", "breakfast"], ["Strawberry whey", "35g"], ["Chicken salad", "high fibre"], ["Takeaway", "Tue/Sat only"]].forEach(([a, b], i) => { g.fillText(a, 20, 96 + i * 38); g.fillStyle = "#9fe4ff"; g.fillText(b, 330, 96 + i * 38); g.fillStyle = "#fff"; }); }, -1.6, 3.2, -D / 2 + .04, 0, true);
    box(s, 1, 2.3, .8, S(0xdfe6e9, {metalness: .4, roughness: .3}), -5.3, 1.15, -3.2); box(s, .05, .6, .05, chrome, -4.85, 1.4, -2.78);
    box(s, .45, .5, .4, S(0x222222), 1, 1.33, -3.2); box(s, .3, .12, .3, S(0x111111), 1, 1.6, -3.2);
    canvasPlane(s, .7, .25, 256, 90, (g) => { g.fillStyle = "#ffd23f"; g.fillRect(0, 0, 256, 90); g.fillStyle = "#1a1530"; g.font = "800 26px Arial"; g.fillText("NO CAFFEINE", 30, 38); g.fillText("AFTER 16:00", 32, 72); }, 1, 1.85, -2.98, 0, true);
    const jb = new THREE.Group(); box(jb, .9, 1.5, .5, S(0x6b2b8a), 0, .75, 0); const arch = new THREE.Mesh(new THREE.TorusGeometry(.38, .06, 8, 24, Math.PI), glow(0xff4fa3, 2)); arch.position.set(0, 1.25, .26); jb.add(arch); plane(jb, .5, .3, glow(0x7fe6ff, 1.4), 0, 1, .26); jb.position.set(-5.2, 0, 2.6); jb.rotation.y = Math.PI / 2; s.add(jb);
    neonWord(s, "DINER", "#ff6b4a", -1.6, 4.1, -D / 2 + .06, 0, 2.4);
    return {pos: [0, 0, 2.6], cam: [[6.2, 3.4, 6.2], [1.6, 1.2, -1.2]]};
  }
  function hall(s, ctx) {
    shell(s, "#e9e0cf", floors.wood(), {panel: true, skirt: 0x6b4a32});
    const wood = S(0x6b4a32, {roughness: .5});
    const board = tex(1024, 560, (g, w, h) => { g.fillStyle = "#2b2236"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd23f"; g.font = "800 50px Arial"; g.fillText("THIS WEEK", 40, 74);
      const days = []; for (let i = 6; i >= 0; i--) days.push(addDays(ds(new Date()), -i));
      days.forEach((d, i) => { const it = itemsFor(d), dn = it.filter(x => statusOf(x, d).s === "done").length, ms = it.filter(x => statusOf(x, d).s === "missed").length, tot = it.length || 1;
        g.fillStyle = "#ece8ff"; g.font = "600 30px Arial"; g.fillText(nice(d).split(" ").slice(0, 2).join(" "), 40, 145 + i * 56);
        g.fillStyle = "#3a3156"; g.fillRect(250, 120 + i * 56, 620, 32); g.fillStyle = "#39d98a"; g.fillRect(250, 120 + i * 56, 620 * dn / tot, 32); g.fillStyle = "#ff6b81"; g.fillRect(250 + 620 * dn / tot, 120 + i * 56, 620 * ms / tot, 32);
        g.fillStyle = "#fff"; g.font = "600 24px Arial"; g.fillText(it.length ? `${dn}/${it.length}` : "–", 890, 145 + i * 56); }); });
    box(s, 6, 3.4, .1, wood, 0, 2.3, -D / 2 + .06); plane(s, 5.7, 3.1, Bm(0xffffff, {map: board}), 0, 2.3, -D / 2 + .12);
    box(s, 1.2, 1.2, .8, wood, 0, .6, -2.4); canvasPlane(s, .9, .3, 256, 80, (g) => { g.fillStyle = "#6b4a32"; g.fillRect(0, 0, 256, 80); g.fillStyle = "#ffd23f"; g.font = "800 34px Georgia,serif"; g.textAlign = "center"; g.fillText("TOWN HALL", 128, 52); }, 0, .9, -1.99, 0, false);
    for (let r = 0; r < 3; r++) for (const side of [-1, 1]) { const x = side * 2.6, z = .2 + r * 1.3; box(s, 3.2, .1, .5, wood, x, .5, z); box(s, 3.2, .6, .08, wood, x, .8, z + .25); for (const dx of [-1.5, 1.5]) box(s, .08, .5, .5, wood, x + dx, .25, z);
      if (rnd() < .5) seated(s, ctx.blocky, x + (rnd() - .5) * 2, z, Math.PI, LOOKS[(r * 2 + (side > 0 ? 1 : 0)) % LOOKS.length]); }
    const ch = new THREE.Group(); cyl(ch, .02, .02, .6, S(0xffc83d, {metalness: .7}), 0, .3, 0, 6); const ring = new THREE.Mesh(new THREE.TorusGeometry(.6, .04, 8, 30), S(0xffc83d, {metalness: .7, roughness: .3})); ring.rotation.x = Math.PI / 2; ch.add(ring);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, b = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), glow(0xfff0c0, 2.4)); b.position.set(Math.cos(a) * .6, .08, Math.sin(a) * .6); ch.add(b); }
    ch.position.set(0, H - 1, .8); s.add(ch); const cl = new THREE.PointLight(0xffe2a8, .8, 8, 2); cl.position.set(0, H - 1.2, .8); s.add(cl);
    for (const [x, c] of [[-5.2, 0x1d3c8f], [5.2, 0xb4483c]]) { cyl(s, .03, .03, 2.6, S(0xffc83d, {metalness: .7}), x, 1.3, -3.6, 8); box(s, .02, .8, .55, S(c, {side: THREE.DoubleSide}), x, 2.2, -3.3); }
    for (const x of [-4, 4]) poster(s, x < 0 ? "EC3623\n13 JAN" : "EC3617\n27 JAN", x < 0 ? "Advanced Macro" : "Coursework", x < 0 ? "#b4483c" : "#1d3c8f", "#fff", x, 2.6, -D / 2 + .04, 0, .9);
    wallClock(s, 4.2, 4, -D / 2 + .04);
    return {pos: [0, 0, 3.6], cam: [[6.2, 3.6, 6.6], [1.2, 1.4, -1.4]]};
  }
  function garage(s, ctx, isShop) {
    shell(s, "#2b2b38", floors.concrete(), {ceil: 0x1e1e26, skirt: 0x111111});
    const red = S(0xd63031), steel = S(0x8a93a5, {metalness: .6, roughness: .35}), black = S(0x15151b);
    const peg = tex(512, 256, (g, w, h) => { g.fillStyle = "#c9b48a"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(0,0,0,.35)"; for (let y = 10; y < h; y += 20) for (let x = 10; x < w; x += 20) { g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); }
      g.strokeStyle = "#444"; g.lineWidth = 8; for (let i = 0; i < 8; i++) { const x = 40 + i * 58; g.beginPath(); g.moveTo(x, 50); g.lineTo(x, 150 + rnd() * 60); g.stroke(); g.fillStyle = ["#d63031", "#2e86de", "#f1c40f"][i % 3]; g.fillRect(x - 10, 150 + rnd() * 40, 20, 40); } });
    plane(s, 4, 2, S(0xffffff, {map: peg}), -3.6, 2.2, -D / 2 + .04);
    box(s, 1.2, 1.1, .6, red, -5, .55, -3.9); for (let i = 0; i < 4; i++) box(s, 1.1, .04, .02, S(0x222222), -5, .3 + i * .22, -3.59);
    for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(.32, .14, 10, 22), black); t.rotation.x = Math.PI / 2; t.position.set(W / 2 - .6, .14 + i * .28, -3.6); s.add(t); }
    // lift
    for (const x of [-1.4, 1.4]) { box(s, .25, 3.2, .25, S(0xffd23f), x + 1.6, 1.6, -2.6); } box(s, 2.6, .12, 1.6, S(0xffd23f), 1.6, 1.3, -2.6);
    neonWord(s, isShop ? "SHOWROOM" : "GARAGE", isShop ? "#ff4fa3" : "#4de1ff", 0, 3.9, -D / 2 + .06, 0, 3.2);
    for (let i = 0; i < 3; i++) { box(s, W - 2, .05, .2, glow(0xe9f6ff, 1.8), 0, H - .03, -2.5 + i * 2.5); }
    const list = SHOP.filter(x => x.cat === "garage" && (isShop || owned(x.id)));
    list.forEach((x, i) => { const k = ctx.car(x.color); k.scale.setScalar(2.4); k.position.set(-3.8 + i * 2.6, isShop ? 0 : (i === 0 ? 1.36 : 0), isShop ? .6 : (i === 0 ? -2.6 : 1.2)); if (!isShop && i === 0) k.position.x = 1.6; k.rotation.y = isShop ? .45 : Math.PI / 2; s.add(k);
      if (isShop) canvasPlane(s, 1.4, .35, 256, 64, (g) => { g.fillStyle = "#1a1733"; g.fillRect(0, 0, 256, 64); g.fillStyle = "#ffd23f"; g.font = "700 26px Arial"; g.fillText(`${x.name}  ${fmtC(x.price)}`, 10, 42); }, -3.8 + i * 2.6, .2, 2.2, 0, true); });
    if (!list.length) { const k = ctx.car(0x555566); k.scale.setScalar(2.4); k.position.set(1.6, 1.36, -2.6); k.rotation.y = Math.PI / 2; k.traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = .25; } }); s.add(k);
      neonWord(s, "YOUR FIRST CAR: 200 COINS", "#ffd23f", 0, 2.9, -D / 2 + .08, 0, 4); }
    if (isShop) { for (let i = 0; i < 3; i++) { const rack = new THREE.Group(); box(rack, 1.6, .04, .04, steel, 0, 1.6, 0); for (const x of [-.75, .75]) box(rack, .04, 1.6, .04, steel, x, .8, 0);
        SHOP.filter(x => x.cat === "wardrobe").forEach((w2, j) => { box(rack, .1, .8, .45, S(w2.color), -.55 + j * .37, 1.15, 0); }); rack.position.set(W / 2 - 1, 0, -2.4 + i * 1.6); rack.rotation.y = Math.PI / 2; s.add(rack); } }
    return {pos: [-.6, 0, 3.2], cam: [[6.4, 3.6, 6.4], [1.4, 1.2, -1.2]]};
  }
  function library(s, ctx) {
    shell(s, "#2f4a3a", floors.wood(), {panel: true, skirt: 0x6b4a32, ceil: 0xe9e2d0});
    const wood = S(0x5a3a22, {roughness: .6}), green = glow(0x9dffb0, 1.2);
    // floor-to-ceiling shelves on the back wall and two free-standing stacks
    for (let i = 0; i < 4; i++) { const sh = shelfBooks(s, -4.4 + i * 2.35, -D / 2 + .3, 0, 6); sh.scale.y = 1.05; }
    for (const x of [-4.6, 4.6]) shelfBooks(s, x, -.9, 0, 3);
    // rolling ladder
    const lad = new THREE.Group(); for (const x of [-.25, .25]) box(lad, .05, 3.9, .05, wood, x, 1.95, 0); for (let i = 0; i < 11; i++) box(lad, .5, .04, .05, wood, 0, .3 + i * .34, 0); lad.position.set(-1.1, 0, -D / 2 + .8); lad.rotation.x = -.18; s.add(lad);
    // reading tables with green banker's lamps, open books and readers
    for (const [x, z] of [[-2.2, 1.4], [2.2, 1.4]]) { box(s, 2.4, .08, 1.1, wood, x, .82, z); for (const [a, b] of [[-1.1, -.45], [1.1, -.45], [-1.1, .45], [1.1, .45]]) box(s, .07, .8, .07, wood, x + a, .4, z + b);
      for (const dx of [-.6, .6]) { cyl(s, .06, .08, .03, S(0xc9a24a, {metalness: .7}), x + dx, .87, z - .25, 10); box(s, .02, .25, .02, S(0xc9a24a, {metalness: .7}), x + dx, 1, z - .25); const sh = box(s, .36, .1, .14, green, x + dx, 1.16, z - .22); const l = new THREE.PointLight(0xbfffd0, .35, 3, 2); l.position.set(x + dx, 1.05, z - .1); s.add(l); }
      for (const dx of [-.6, .6]) { const pg = box(s, .4, .02, .28, S(0xf6f0e0), x + dx, .87, z + .1); pg.rotation.y = .1; }
      for (const dz of [.95, -.95]) chair(s, x + (dz > 0 ? -.6 : .6), z + dz, dz > 0 ? Math.PI : 0, 0x3b5a46); }
    seated(s, ctx.blocky, -2.8, 2.35, Math.PI, LOOKS[3]); seated(s, ctx.blocky, 2.8, .45, 0, LOOKS[1]);
    // fireplace reading nook with armchairs
    box(s, 2, 1.6, .5, S(0xd9cdb5), W / 2 - .3, .8, 2.4, Math.PI / 2); box(s, .9, .7, .1, S(0x1a1410), W / 2 - .56, .55, 2.4, Math.PI / 2); box(s, .7, .3, .05, glow(0xff8a3c, 2.4), W / 2 - .6, .4, 2.4, Math.PI / 2);
    const fire = new THREE.PointLight(0xff8a3c, .9, 5, 2); fire.position.set(W / 2 - 1, .6, 2.4); s.add(fire); s.userData.fire = fire;
    for (const z of [1.2, 3.6]) { box(s, .9, .45, .9, S(0x7a1f2b), W / 2 - 1.7, .35, z); box(s, .9, .8, .2, S(0x7a1f2b), W / 2 - 1.3, .8, z, Math.PI / 2); }
    const rug = plane(s, 3, 3.4, S(0xffffff, {map: tex(256, 256, (g, w, h) => { g.fillStyle = "#5a1f2b"; g.fillRect(0, 0, w, h); g.strokeStyle = "#d9b26a"; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28); g.strokeRect(46, 46, w - 92, h - 92); }), roughness: 1}), W / 2 - 1.8, .012, 2.4); rug.rotation.x = -Math.PI / 2;
    // reading board on the side wall: this month and the current book
    const books = cfg().books || [], cur = books.find(b => !b.finished), mon = ds(new Date()).slice(0, 7), done = books.filter(b => b.finished && b.finished.slice(0, 7) === mon);
    canvasPlane(s, 2.8, 1.6, 700, 400, (g, w, h) => { g.fillStyle = "#14231b"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd98a"; g.font = "700 44px Georgia,serif"; g.fillText("Reading this month", 34, 64);
      g.fillStyle = "#e8f1e8"; g.font = "600 30px Georgia,serif"; g.fillText(`${done.length} finished · ${done.length ? "monthly goal met" : "goal: 1 book"}`, 34, 118);
      done.slice(0, 3).forEach((b, i) => g.fillText("✓ " + String(b.title).slice(0, 34), 34, 168 + i * 40));
      g.fillStyle = "#9fd9b0"; g.font = "italic 600 28px Georgia,serif"; g.fillText(cur ? "Now reading: " + String(cur.title).slice(0, 30) : "No book on the go. Start one →", 34, 310);
      if (cur && cur.pages) { g.fillStyle = "#2c4a39"; g.fillRect(34, 336, w - 68, 24); g.fillStyle = "#ffd98a"; g.fillRect(34, 336, (w - 68) * Math.min(1, (cur.page || 0) / cur.pages), 24); } }, -W / 2 + .03, 2.4, 1.4, Math.PI / 2, true);
    cityWindow(s, W / 2 - .03, 2.6, -1.4, 2.2, 2, -Math.PI / 2); wallClock(s, 0, 4.1, -D / 2 + .05);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(.25, 20, 14), S(0x2e86de, {roughness: .4})); globe.position.set(4.4, 1.35, 1.4); s.add(globe); cyl(s, .05, .2, 1.1, wood, 4.4, .55, 1.4, 10);
    neonWord(s, "QUIET PLEASE", "#ffd98a", -W / 2 + .05, 3.8, -1, Math.PI / 2, 2.4); plant(s, -W / 2 + .6, 3.6, 1.3); plant(s, 1, 3.8, 1.1);
    return {pos: [0, 0, 3.1], cam: [[6.4, 3.4, 6.4], [1.2, 1.4, -1.2]]};
  }
  function build(b, ctx) {
    seed = 11 + b.id.length; const s = new THREE.Scene(); s.background = new THREE.Color(0x15122a);
    const r = {lecture, library, gym, home, bank, kitchen: diner, hall, garage: (s2, c) => garage(s2, c, false), shop: (s2, c) => garage(s2, c, true)}[b.room](s, ctx);
    const me = ctx.blocky(ctx.shirt, 0x2d3a6b, 0x8d5a3b, 0x1e1e1e, {seed: 42, style: "fade", hood: true, cap: false, pack: false, phones: false, glasses: false, eye: 0x3a2a1a}); me.position.set(...r.pos); me.rotation.y = Math.PI; s.add(me);
    s.userData = {me, t: 0, cam: r.cam}; return s;
  }
  return {build};
})();
