/* Revision HQ: 1v1 Arena. Roblox-style studded stadium, automatic weapons, first to 5 against a bot.
   Arena.start(ctx) / Arena.frame(dt, w, h) -> {scene, cam} / Arena.stop() / Arena.attach(host). No XP or coins here. */
const Arena = (() => {
  if (!window.THREE) return null;
  const AW = 28, AD = 18, HX = AW / 2, HZ = AD / 2, R = .36, FIRST_TO = 5;
  const WEAPONS = {
    ar: {id: "ar", name: "Vector AR", rate: 10, dmg: 17, mag: 30, reload: 1.7, spread: .035, speed: 4.3, col: 0x39d0ff, len: .62, tone: 900},
    smg: {id: "smg", name: "Bolt SMG", rate: 15, dmg: 11, mag: 40, reload: 1.35, spread: .075, speed: 4.9, col: 0xff4fa3, len: .46, tone: 1300},
    lmg: {id: "lmg", name: "Titan LMG", rate: 8, dmg: 23, mag: 60, reload: 2.6, spread: .05, speed: 3.6, col: 0xffd23f, len: .78, tone: 600}
  };
  const DIFF = {easy: {react: .75, err: .24, turn: 3, burst: [.35, .7]}, normal: {react: .36, err: .095, turn: 5.5, burst: [.5, 1]}, hard: {react: .18, err: .04, turn: 9, burst: [.7, 1.4]}};
  // cover: x, z, w, d, h, colour, kind. Point-symmetric so neither side has an edge.
  const HALF = [[-8, -4, 1, 3, 1.7, 0xe03c31, "brick"], [-8, 4.6, 2.2, 1, 1.7, 0x1e88e5, "brick"], [-4, 0, 1, 4, 2.3, 0xf5c518, "brick"], [0, -6, 4, 1, 1.7, 0x2ecc71, "brick"],
    [-11, -6, 2, 2, 1.5, 0xff8c1a, "brick"], [-11, 6.2, 1.2, 1.2, 1.25, 0, "crate"], [-4.6, -6.6, 1.2, 1.2, 1.25, 0, "crate"], [-4.6, 6, 1, 2, 1.7, 0x9b59b6, "brick"], [-1.6, 3.2, .8, .8, 1.3, 0, "barrel"], [-12.4, -2.4, .8, .8, 1.3, 0, "barrel"]];
  const COVER = [[0, 0, 2, 2, 2.8, 0x7f8c9d, "tower"]]; HALF.forEach(c => { COVER.push(c); COVER.push([-c[0], -c[1], c[2], c[3], c[4], c[5], c[6]]); });
  const SPAWN = [[-12.4, 2], [12.4, -2]], MED = [[0, -3.4], [0, 3.4]];
  let flags = [], ctx = null, scene, cam, overlay, active = false, stage = "menu", opts = loadOpts(), stats, ents = [], fx, medkit, crowd, board, ticker, shake = 0, time = 0, endT = 0, rnd = Math.random;
  let input = {k: {}, mouse: null, fire: false, joy: null, touch: false, aim: new THREE.Vector3()};
  function loadOpts() { try { return Object.assign({weapon: "ar", diff: "normal", mute: false, w: 0, l: 0}, JSON.parse(localStorage.getItem("hq-arena")) || {}); } catch (e) { return {weapon: "ar", diff: "normal", mute: false, w: 0, l: 0}; } }
  const saveOpts = () => { try { localStorage.setItem("hq-arena", JSON.stringify(opts)); } catch (e) {} };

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
  function buildScene() {
    scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x9fd3ff, 60, 140);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(120, 32, 16), new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: "varying vec3 vW; void main(){ vW=(modelMatrix*vec4(position,1.0)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.0); }",
      fragmentShader: "varying vec3 vW; void main(){ float h=normalize(vW).y; vec3 c=mix(vec3(.62,.82,.98),vec3(.18,.45,.86),smoothstep(0.,.55,h)); gl_FragColor=vec4(c*.82,1.); }"}));
    scene.add(sky);
    for (let i = 0; i < 14; i++) { const cl = new THREE.Group(), a = i / 14 * 6.283, rr = 70 + rnd() * 25; for (let k = 0; k < 4; k++) box(cl, 5 + rnd() * 6, 1.6 + rnd() * 1.4, 3 + rnd() * 3, S(0xffffff, {roughness: 1, emissive: 0x556677}), k * 3 - 4, rnd(), rnd() * 2);
      cl.position.set(Math.cos(a) * rr, 26 + rnd() * 10, Math.sin(a) * rr); cl.rotation.y = rnd() * 3; cl.traverse(o => { o.castShadow = false; }); scene.add(cl); }
    scene.add(new THREE.HemisphereLight(0xdff1ff, 0x4a5a3a, .5));
    const sun = new THREE.DirectionalLight(0xfff2d6, .78); sun.position.set(-14, 26, 12); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, {left: -24, right: 24, top: 20, bottom: -20, near: 1, far: 80}); sun.shadow.bias = -.0005; scene.add(sun);
    // classic grey baseplate around, arena floor on top
    const base = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), studded(0x7a8088, 140, 140)); base.rotation.x = -Math.PI / 2; base.position.y = -.01; base.receiveShadow = true; scene.add(base);
    const floorT = tex(1024, 660, (g, w, h) => { const st = document.createElement("canvas"); st.width = st.height = 37; studTile("#3d4452")(st.getContext("2d"), 37, 37);
      for (let x = 0; x < w; x += 36.6) for (let y = 0; y < h; y += 36.6) g.drawImage(st, x, y, 36.6, 36.6);
      g.fillStyle = "rgba(30,136,229,.35)"; g.fillRect(0, 0, w * .18, h); g.fillStyle = "rgba(224,60,49,.35)"; g.fillRect(w * .82, 0, w * .18, h);
      g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, 110, 0, 7); g.stroke();
      g.font = "900 70px 'Arial Black',Arial"; g.textAlign = "center"; g.fillStyle = "rgba(255,255,255,.22)"; g.save(); g.translate(w * .09, h / 2); g.rotate(-Math.PI / 2); g.fillText("BLUE", 0, 24); g.restore(); g.save(); g.translate(w * .91, h / 2); g.rotate(Math.PI / 2); g.fillText("RED", 0, 24); g.restore(); });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(AW, .2, AD), [S(0x2f3542), S(0x2f3542), S(0xffffff, {map: floorT, roughness: .5}), S(0x2f3542), S(0x2f3542), S(0x2f3542)]); floor.position.y = -.1; floor.receiveShadow = true; scene.add(floor);
    // boundary walls: team colours, studs on top, LED ad strip
    ticker = tex(2048, 64, (g, w, h) => { g.fillStyle = "#07070d"; g.fillRect(0, 0, w, h); g.font = "900 40px 'Arial Black',Arial"; g.textBaseline = "middle"; const msgs = ["HQ ARENA", "FIRST TO 5", "★", "EC3623 · 13 JAN", "EC3613 · 20 JAN", "★", "NO XP IN HERE", "WORK FIRST, PLAY AFTER", "★"]; let x = 20; let i = 0; while (x < w) { const m = msgs[i++ % msgs.length]; g.fillStyle = ["#39d0ff", "#ffd23f", "#ff4fa3", "#39ff88"][i % 4]; g.fillText(m, x, h / 2); x += g.measureText(m).width + 60; } }, [1, 1]);
    const ledM = new THREE.MeshBasicMaterial({map: ticker, toneMapped: false}); ledM.color.setScalar(1.6);
    const wallTop = studded(0xcfd3da, 1, 1);
    for (const [x, z, w, d] of [[0, -HZ - .4, AW + 1.6, .8], [0, HZ + .4, AW + 1.6, .8], [-HX - .4, 0, .8, AD], [HX + .4, 0, .8, AD]]) {
      const col = x < 0 ? 0x1e88e5 : x > 0 ? 0xe03c31 : 0xbfc4cc; const wm = studded(col, Math.max(w, d) * 2, 3);
      box(scene, w, 1.5, d, [wm, wm, wallTop, wm, wm, wm], x, .75, z);
      if (!x) { for (const s of [-1, 1]) { const led = new THREE.Mesh(new THREE.PlaneGeometry(AW, .45), ledM); led.position.set(0, .95, z - Math.sign(z) * .41); led.rotation.y = z < 0 ? 0 : Math.PI; if (s > 0) scene.add(led); } } }
    for (const z of [-HZ - .4, HZ + .4]) for (let i = 0; i < 6; i++) { const x = -AW / 2 + 2 + i * 4.8; box(scene, 2.6, 1.1, .12, S(0xffffff, {map: tex(256, 110, (g, w, h) => { const c = ["#ffd23f", "#39d0ff", "#ff4fa3", "#2ecc71", "#ff8c1a", "#9b59b6"][i]; g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = "#111"; g.font = "900 40px 'Arial Black',Arial"; g.textAlign = "center"; g.fillText(["BLOX", "HQ", "1V1", "GG", "OOF", "EZ"][i], w / 2, 72); })}), x, 2.1, z + (z < 0 ? -.2 : .2)); }
    // cover blocks
    const crateM = S(0xffffff, {map: tex(128, 128, (g, w, h) => { g.fillStyle = "#b07a3c"; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? "#a06c32" : "#bd8746"; g.fillRect(0, i * 21, w, 20); } g.strokeStyle = "#6d4520"; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12); g.beginPath(); g.moveTo(10, 10); g.lineTo(w - 10, h - 10); g.stroke(); }), roughness: .8});
    const barrelM = S(0xffffff, {map: tex(128, 128, (g, w, h) => { g.fillStyle = "#d63031"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd23f"; g.fillRect(0, 50, w, 26); g.fillStyle = "#111"; g.font = "900 22px Arial"; g.fillText("☢", 50, 72); g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(0, 10, w, 6); g.fillRect(0, 112, w, 6); }), roughness: .4, metalness: .3});
    for (const [x, z, w, d, h, col, kind] of COVER) {
      if (kind === "crate") { box(scene, w, h, d, crateM, x, h / 2, z); continue; }
      if (kind === "barrel") { cyl(scene, w / 2, w / 2, h, barrelM, x, h / 2, z, 20); cyl(scene, w / 2 + .02, w / 2 + .02, .06, S(0x333333, {metalness: .6}), x, h, z, 20); continue; }
      const side = S(col, {roughness: .45}), top = studded(col, w * 2, d * 2); box(scene, w, h, d, [side, side, top, side, side, side], x, h / 2, z);
      if (kind === "tower") { box(scene, w + .3, .25, d + .3, S(0xf2f2f2), x, h + .12, z); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cyl(scene, .12, .12, 1.2, S(0xf2f2f2), x + a * w / 2, h + .7, z + b * d / 2, 10);
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(.45), glow(0x39ff88, 2.2)); orb.position.set(x, h + 1.2, z); orb.name = "orb"; scene.add(orb); }
    }
    // spawn pads with forcefield domes
    SPAWN.forEach(([x, z], i) => { const col = i ? 0xe03c31 : 0x1e88e5; cyl(scene, 1.3, 1.4, .12, studded(col, 4, 4), x, .06, z, 32); const ring = new THREE.Mesh(new THREE.TorusGeometry(1.2, .06, 8, 40), glow(col, 2.2)); ring.rotation.x = Math.PI / 2; ring.position.set(x, .14, z); scene.add(ring);
      const lbl = textSprite("SPAWN", i ? "#ff6b6b" : "#6bb8ff", .45); lbl.position.set(x, 2.6, z); scene.add(lbl); });
    // medkit
    medkit = new THREE.Group(); const mb = box(medkit, .55, .4, .4, S(0xf5f5f5, {roughness: .35}), 0, 0, 0); box(medkit, .56, .12, .1, S(0xe03c31), 0, 0, .21); box(medkit, .12, .32, .1, S(0xe03c31), 0, 0, .21); box(medkit, .2, .06, .2, S(0x333333), 0, .23, 0);
    const mr = new THREE.Mesh(new THREE.TorusGeometry(.5, .04, 6, 30), glow(0x39ff88, 2)); mr.rotation.x = Math.PI / 2; mr.position.y = -.5; medkit.add(mr); medkit.visible = false; medkit.userData = {t: 6, at: 0}; scene.add(medkit);
    for (const [x, z] of MED) cyl(scene, .55, .6, .06, studded(0x2ecc71, 2, 2), x, .03, z, 24);
    // stands with an instanced crowd
    const step = S(0xc8ccd2, {roughness: .7}), seatCols = [0x1e88e5, 0xe03c31];
    crowd = {list: []}; const N = 2 * 4 * 22, torso = new THREE.InstancedMesh(new THREE.BoxGeometry(.42, .5, .26), S(0xffffff), N), head = new THREE.InstancedMesh(new THREE.BoxGeometry(.32, .32, .3), S(0xffffff), N), arms = new THREE.InstancedMesh(new THREE.BoxGeometry(.6, .14, .14), S(0xffffff), N);
    const skins = [0xf1c27d, 0xe0ac69, 0x8d5524, 0xc68642, 0xffdbac, 0xffcc00], shirts = [0x1e88e5, 0xe03c31, 0x2ecc71, 0xf5c518, 0x9b59b6, 0xff8c1a, 0x00cec9, 0xffffff, 0x222222]; let n = 0; const col = new THREE.Color();
    for (const sz of [-1, 1]) for (let t = 0; t < 4; t++) { const z = sz * (HZ + 1.6 + t * .9), y = .5 + t * .5; box(scene, AW + 2, y, .9, step, 0, y / 2, z); box(scene, AW + 2, .08, .2, S(seatCols[t % 2]), 0, y + .04, z - sz * .3);
      for (let i = 0; i < 22; i++) { if (rnd() < .12) continue; const x = -AW / 2 + .8 + i * 1.25 + (rnd() - .5) * .2; crowd.list.push({i: n, x, y, z, ph: rnd() * 6, sz}); col.setHex(shirts[Math.floor(rnd() * shirts.length)]); torso.setColorAt(n, col); arms.setColorAt(n, col); col.setHex(skins[Math.floor(rnd() * skins.length)]); head.setColorAt(n, col); n++; } }
    for (const m of [torso, head, arms]) { m.count = n; m.castShadow = true; scene.add(m); } Object.assign(crowd, {torso, head, arms, cheer: 0}); placeCrowd(0);
    box(scene, AW + 2, 3.6, .3, S(0xdfe3e8), 0, 1.8, -(HZ + 5.2)); box(scene, AW + 2, 3.6, .3, S(0xdfe3e8), 0, 1.8, HZ + 5.2);
    // jumbotrons at both ends
    board = tex(512, 256, () => {}); drawBoard();
    for (const sx of [-1, 1]) { const g = new THREE.Group(); box(g, .4, 7, .4, S(0x3a3f4a, {metalness: .5}), 0, 3, 0); box(g, 6.4, 3.4, .4, S(0x1a1d24), 0, 7, 0); const sc = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshBasicMaterial({map: board, toneMapped: false})); sc.position.set(0, 7, .21); g.add(sc);
      const back = sc.clone(); back.rotation.y = Math.PI; back.position.z = -.21; g.add(back); g.position.set(sx * 9.5, 1.4, -(HZ + 6)); scene.add(g); }
    // floodlight towers
    for (const [x, z] of [[-HX - 2, -HZ - 3.5], [HX + 2, -HZ - 3.5], [-HX - 2, HZ + 3.5], [HX + 2, HZ + 3.5]]) { const g = new THREE.Group(); cyl(g, .16, .24, 11, S(0x9aa3ad, {metalness: .6, roughness: .35}), 0, 5.5, 0, 10); box(g, 2.6, 1.4, .3, S(0x2a2f38), 0, 11.2, 0);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) box(g, .62, .5, .05, glow(0xfff4d6, 2.6), -.85 + i * .85, 10.9 + j * .62, .16); g.position.set(x, 0, z); g.rotation.y = Math.atan2(-x, -z); scene.add(g); }
    // neon sign, flags and blocky trees outside
    const sign = new THREE.Group(); box(sign, 7, 1.6, .2, S(0x111318), 0, 0, 0); const sT = tex(1024, 240, (g, w, h) => { g.font = "900 150px 'Arial Black',Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.shadowColor = "#ff4fa3"; g.shadowBlur = 30; g.fillStyle = "#ff4fa3"; g.fillText("1V1 ARENA", w / 2, h / 2); g.shadowBlur = 0; g.fillStyle = "rgba(255,255,255,.55)"; g.fillText("1V1 ARENA", w / 2, h / 2); });
    const sm = new THREE.MeshBasicMaterial({map: sT, transparent: true, toneMapped: false}); sm.color.setScalar(2.2); const sp = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 1.55), sm); sp.position.z = .11; sign.add(sp); sign.position.set(0, 5.1, -(HZ + 5.4)); scene.add(sign);
    for (const x of [-10, -5, 5, 10]) { const col2 = x < 0 ? 0x1e88e5 : 0xe03c31; cyl(scene, .05, .05, 3, S(0xdddddd, {metalness: .6}), x, 5.1, -(HZ + 5.2), 8); const fl = box(scene, 1.1, .6, .03, S(col2, {side: THREE.DoubleSide}), x + .58, 6.3, -(HZ + 5.2)); flags.push(fl); }
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, rr = 26 + rnd() * 8, x = Math.cos(a) * rr * 1.25, z = Math.sin(a) * rr * .9; const tr = new THREE.Group(); box(tr, .6, 2, .6, S(0x7a4b25, {roughness: .9}), 0, 1, 0); box(tr, 2.4, 1.6, 2.4, S(0x2fa84f, {roughness: .8}), 0, 2.6, 0); box(tr, 1.6, 1, 1.6, S(0x38c05c, {roughness: .8}), 0, 3.7, 0); tr.position.set(x, 0, z); tr.rotation.y = rnd(); scene.add(tr); }
    cam = new THREE.PerspectiveCamera(52, 16 / 10, .1, 260);
    fx = makeFx();
  }
  function placeCrowd(t) { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), e = new THREE.Euler();
    for (const c of crowd.list) { const jump = crowd.cheer > 0 ? Math.max(0, Math.sin(t * 14 + c.ph)) * .35 * Math.min(1, crowd.cheer) : Math.max(0, Math.sin(t * 1.5 + c.ph)) * .03; const y = c.y + .45 + jump;
      e.set(0, c.sz > 0 ? Math.PI : 0, 0); q.setFromEuler(e); p.set(c.x, y, c.z); m.compose(p, q, s); crowd.torso.setMatrixAt(c.i, m); p.set(c.x, y + .42, c.z); m.compose(p, q, s); crowd.head.setMatrixAt(c.i, m);
      p.set(c.x, y + (crowd.cheer > 0 ? .55 : .05), c.z); m.compose(p, q, s); crowd.arms.setMatrixAt(c.i, m); }
    crowd.torso.instanceMatrix.needsUpdate = crowd.head.instanceMatrix.needsUpdate = crowd.arms.instanceMatrix.needsUpdate = true; }
  function drawBoard() { const c = board.userData.c || (board.userData.c = board.image); const g = c.getContext("2d"), w = c.width, h = c.height; g.fillStyle = "#06070c"; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 4) for (let y = 0; y < h; y += 4) { g.fillStyle = "rgba(255,255,255,.025)"; g.fillRect(x, y, 2, 2); }
    g.textAlign = "center"; g.font = "900 34px 'Arial Black',Arial"; g.fillStyle = "#ffd23f"; g.fillText(stage === "play" ? "FIRST TO " + FIRST_TO : "HQ ARENA", w / 2, 46);
    const a = ents[0] ? ents[0].kills : 0, b = ents[1] ? ents[1].kills : 0; g.font = "900 110px 'Arial Black',Arial"; g.fillStyle = "#4fb3ff"; g.fillText(a, w * .25, 170); g.fillStyle = "#ff5a5a"; g.fillText(b, w * .75, 170);
    g.fillStyle = "#fff"; g.font = "900 60px Arial"; g.fillText("–", w / 2, 160); g.font = "800 26px Arial"; g.fillStyle = "#cfd6e4"; g.fillText("YOU", w * .25, 222); g.fillText("BOT · " + opts.diff.toUpperCase(), w * .75, 222); board.needsUpdate = true; }

  /* ---------- fighters ---------- */
  function gunModel(W) { const g = new THREE.Group(), dark = S(0x1d2027, {roughness: .4, metalness: .4}), acc = glow(W.col, 1.6);
    box(g, .09, .13, W.len, dark, 0, 0, W.len / 2 - .1); cyl(g, .025, .025, .22, S(0x333740, {metalness: .7, roughness: .3}), 0, .01, W.len + .02, 8).rotation.x = Math.PI / 2;
    box(g, .07, W.id === "lmg" ? .14 : .2, .1, dark, 0, -.14, W.len * .45); box(g, .08, .12, .2, dark, 0, -.04, -.18); box(g, .06, .07, .18, S(0x111318), 0, .11, W.len * .4); box(g, .095, .02, W.len * .7, acc, 0, .02, W.len * .45);
    if (W.id === "lmg") { cyl(g, .12, .12, .1, dark, -.1, -.1, W.len * .4, 14).rotation.z = Math.PI / 2; box(g, .03, .14, .03, dark, .03, -.12, W.len * .85); }
    const flash = new THREE.Sprite(new THREE.SpriteMaterial({map: flashTex(), color: 0xffe08a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false})); flash.scale.set(.6, .6, 1); flash.position.set(0, .01, W.len + .2); flash.visible = false; g.add(flash);
    g.userData = {flash, muzzle: new THREE.Vector3(0, .01, W.len + .16)}; return g; }
  let _flashTex; function flashTex() { if (_flashTex) return _flashTex; _flashTex = tex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 2, 64, 64, 60); gr.addColorStop(0, "rgba(255,255,230,1)"); gr.addColorStop(.3, "rgba(255,200,80,.9)"); gr.addColorStop(1, "rgba(255,120,0,0)"); g.fillStyle = gr; g.beginPath();
      for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, r = i % 2 ? 22 : 62; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.fill(); }); return _flashTex; }
  function fighter(isBot) {
    const look = isBot ? [0xe03c31, 0x222831, 0xf1c27d, 0x1e1e1e] : [ctx.shirt || 0x1e88e5, 0x2d3a6b, 0x8d5a3b, 0x1e1e1e];
    const g = ctx.blocky(look[0], look[1], look[2], look[3]), u = g.userData; g.scale.setScalar(1.45);
    const W = WEAPONS[isBot ? botWeapon() : opts.weapon], gun = gunModel(W); gun.position.set(.08, .86, .12); g.add(gun);
    u.armR.rotation.set(-1.45, 0, -.05); u.armL.rotation.set(-1.35, 0, .55);
    const ring = new THREE.Mesh(new THREE.RingGeometry(.42, .52, 30), new THREE.MeshBasicMaterial({color: isBot ? 0xff4d4d : 0x4fb3ff, transparent: true, opacity: .85, toneMapped: false})); ring.rotation.x = -Math.PI / 2; ring.position.y = .03; g.add(ring);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(.85, 24, 16), new THREE.MeshBasicMaterial({color: isBot ? 0xff6b6b : 0x6bb8ff, transparent: true, opacity: .22, depthWrite: false, toneMapped: false})); dome.position.y = .75; g.add(dome);
    const tag = textSprite(isBot ? "BOT" : "YOU", isBot ? "#ff6b6b" : "#6bb8ff", .32); tag.position.y = 1.95; g.add(tag);
    const hpBar = new THREE.Group(); const bg = new THREE.Mesh(new THREE.PlaneGeometry(.9, .1), new THREE.MeshBasicMaterial({color: 0x111111, depthTest: false, toneMapped: false})); const fg = new THREE.Mesh(new THREE.PlaneGeometry(.88, .08), new THREE.MeshBasicMaterial({color: 0x39ff88, depthTest: false, toneMapped: false})); fg.position.z = .001; hpBar.add(bg, fg); hpBar.position.y = 1.72; hpBar.renderOrder = 9; g.add(hpBar);
    scene.add(g);
    return {g, gun, W, isBot, x: 0, z: 0, yaw: 0, hp: 100, mag: W.mag, rel: 0, cd: 0, alive: true, resp: 0, prot: 0, kills: 0, deaths: 0, shots: 0, hits: 0, dmg: 0, bloom: 0, ph: 0, flashT: 0, hpBar, fg, dome, ai: {path: [], rep: 0, sdir: 1, st: 0, seen: 0, err: 0, errT: 0, burst: 0, pause: 0, cover: 0, aimYaw: 0}};
  }
  const botWeapon = () => opts.botWeapon || ["ar", "smg", "lmg"][Math.floor(rnd() * 3)];
  function spawn(e, idx) { const [x, z] = SPAWN[idx]; e.x = x + (rnd() - .5) * .6; e.z = z + (rnd() - .5) * 1.2; e.yaw = idx ? -Math.PI / 2 : Math.PI / 2; e.hp = 100; e.mag = e.W.mag; e.rel = 0; e.alive = true; e.prot = 1.6; e.g.visible = true; e.ai.path = []; e.ai.cover = 0; e.ai.coverUsed = false; e.ai.aimYaw = e.yaw; }

  /* ---------- collision, sight, paths ---------- */
  const rects = COVER.map(([x, z, w, d]) => [x - w / 2, z - d / 2, x + w / 2, z + d / 2]);
  const blockedAt = (x, z, r) => { r = r == null ? R : r; if (x < -HX + r || x > HX - r || z < -HZ + r || z > HZ - r) return true; for (const q of rects) if (x > q[0] - r && x < q[2] + r && z > q[1] - r && z < q[3] + r) return true; return false; };
  function rayRect(ax, az, dx, dz, q) { let t0 = 0, t1 = 1e9; for (const [o, d, lo, hi] of [[ax, dx, q[0], q[2]], [az, dz, q[1], q[3]]]) { if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return Infinity; continue; } let a = (lo - o) / d, b = (hi - o) / d; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return Infinity; } return t0; }
  function rayWall(ax, az, dx, dz) { let t = 1e9, n = [0, 0]; for (const q of rects) { const tt = rayRect(ax, az, dx, dz, q); if (tt < t) { t = tt; const px = ax + dx * tt, pz = az + dz * tt; n = Math.abs(px - q[0]) < 1e-3 ? [-1, 0] : Math.abs(px - q[2]) < 1e-3 ? [1, 0] : Math.abs(pz - q[1]) < 1e-3 ? [0, -1] : [0, 1]; } }
    for (const [lim, d, o, nn] of [[HX, dx, ax, [-1, 0]], [-HX, dx, ax, [1, 0]], [HZ, dz, az, [0, -1]], [-HZ, dz, az, [0, 1]]]) if (d && (lim - o) / d > 0 && (lim - o) / d < t) { t = (lim - o) / d; n = nn; } return [t, n]; }
  const los = (a, b) => { const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz); for (const q of rects) if (rayRect(a.x, a.z, dx / L, dz / L, q) < L) return false; return true; };
  const GC = AW, GR = AD, cellX = i => -HX + .5 + i, cellZ = j => -HZ + .5 + j, cellOf = (x, z) => [Math.max(0, Math.min(GC - 1, Math.floor(x + HX))), Math.max(0, Math.min(GR - 1, Math.floor(z + HZ)))];
  const open = []; for (let j = 0; j < GR; j++) { open.push([]); for (let i = 0; i < GC; i++) open[j].push(!blockedAt(cellX(i), cellZ(j), R + .03)); }
  function bfs(fx, fz, tx, tz) { const [si, sj] = cellOf(fx, fz), [ti, tj] = cellOf(tx, tz), K = (i, j) => j * GC + i, prev = new Map([[K(si, sj), -1]]), q = [[si, sj]];
    while (q.length) { const [i, j] = q.shift(); if (i === ti && j === tj) break; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const ni = i + a, nj = j + b; if (ni < 0 || nj < 0 || ni >= GC || nj >= GR || !open[nj][ni] || prev.has(K(ni, nj))) continue; if (a && b && (!open[j][ni] || !open[nj][i])) continue; prev.set(K(ni, nj), K(i, j)); q.push([ni, nj]); } }
    if (!prev.has(K(ti, tj))) return []; const out = []; let k = K(ti, tj); while (k !== -1 && k !== K(si, sj)) { out.unshift([cellX(k % GC), cellZ(Math.floor(k / GC))]); k = prev.get(k); } return out; }
  function move(e, dx, dz, sp, dt) { const L = Math.hypot(dx, dz); if (!L) return false; dx /= L; dz /= L; const s = sp * dt; let m = false; if (!blockedAt(e.x + dx * s, e.z)) { e.x += dx * s; m = true; } if (!blockedAt(e.x, e.z + dz * s)) { e.z += dz * s; m = true; } return m; }

  /* ---------- effects ---------- */
  function makeFx() {
    const f = {tracers: [], sparks: [], shells: [], nums: [], debris: []};
    const trM = new THREE.MeshBasicMaterial({color: 0xffe9a8, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false}); trM.color.multiplyScalar(2.2);
    for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.035, .035, 1), trM.clone()); m.visible = false; scene.add(m); f.tracers.push({m, life: 0}); }
    for (let i = 0; i < 140; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.06, .06, .06), new THREE.MeshBasicMaterial({color: 0xffd27a, toneMapped: false})); m.visible = false; scene.add(m); f.sparks.push({m, life: 0, v: new THREE.Vector3()}); }
    const shellM = S(0xd4a017, {metalness: .7, roughness: .3}); for (let i = 0; i < 60; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .07, 6), shellM); m.visible = false; scene.add(m); f.shells.push({m, life: 0, v: new THREE.Vector3(), w: new THREE.Vector3()}); }
    for (let i = 0; i < 16; i++) { const c = document.createElement("canvas"); c.width = 256; c.height = 96; const t = new THREE.CanvasTexture(c); const s = new THREE.Sprite(new THREE.SpriteMaterial({map: t, transparent: true, depthTest: false, toneMapped: false})); s.scale.set(1, .38, 1); s.visible = false; s.renderOrder = 10; scene.add(s); f.nums.push({s, c, t, life: 0}); }
    f.light = new THREE.PointLight(0xffc870, 0, 6, 2); scene.add(f.light);
    return f;
  }
  function tracer(a, b) { const t = fx.tracers.find(x => x.life <= 0) || fx.tracers[0]; const L = a.distanceTo(b); t.m.scale.set(1, 1, L); t.m.position.copy(a).lerp(b, .5); t.m.lookAt(b); t.m.visible = true; t.m.material.opacity = 1; t.life = .07; }
  function sparks(p, n, col) { for (let k = 0; k < (n || 6); k++) { const s = fx.sparks.find(x => x.life <= 0); if (!s) return; s.m.position.copy(p); s.v.set((rnd() - .5) * 6, rnd() * 4 + 1, (rnd() - .5) * 6); s.m.material.color.setHex(col || 0xffd27a); s.m.material.color.multiplyScalar(2); s.m.visible = true; s.life = .25 + rnd() * .2; } }
  function shell(e) { const s = fx.shells.find(x => x.life <= 0); if (!s) return; const p = e.gun.localToWorld(new THREE.Vector3(.06, .05, .2)); s.m.position.copy(p); const side = new THREE.Vector3(Math.cos(e.yaw), 0, -Math.sin(e.yaw));
    s.v.copy(side).multiplyScalar(-1.6 - rnd()).add(new THREE.Vector3(0, 2 + rnd(), 0)); s.w.set(rnd() * 20, rnd() * 20, rnd() * 20); s.m.visible = true; s.life = 1.6; }
  function number(p, txt, col) { const n = fx.nums.find(x => x.life <= 0) || fx.nums[0]; const g = n.c.getContext("2d"); g.clearRect(0, 0, 256, 96); g.font = "900 64px 'Arial Black',Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 10; g.strokeStyle = "#111"; g.strokeText(txt, 128, 50); g.fillStyle = col; g.fillText(txt, 128, 50); n.t.needsUpdate = true;
    n.s.position.copy(p).add(new THREE.Vector3((rnd() - .5) * .4, .3, 0)); n.s.visible = true; n.s.material.opacity = 1; n.life = .8; }
  function shatter(e) { e.g.updateMatrixWorld(true); const parts = []; e.g.traverse(o => { if (o.isMesh && o.geometry.type === "BoxGeometry" && o.parent !== e.gun && !o.parent.isSprite) parts.push(o); });
    for (const o of parts) { const m = new THREE.Mesh(o.geometry, o.material); o.getWorldPosition(m.position); o.getWorldQuaternion(m.quaternion); m.scale.setScalar(1.45); m.castShadow = true; scene.add(m);
      fx.debris.push({m, v: new THREE.Vector3(m.position.x - e.x, 0, m.position.z - e.z).normalize().multiplyScalar(1.5 + rnd() * 3).add(new THREE.Vector3(0, 2 + rnd() * 3, 0)), w: new THREE.Vector3(rnd() * 9, rnd() * 9, rnd() * 9), life: 2.6}); }
    e.g.visible = false; sparks(new THREE.Vector3(e.x, 1, e.z), 18, e.isBot ? 0xff5a5a : 0x5ab4ff); }
  function stepFx(dt) {
    for (const t of fx.tracers) if (t.life > 0) { t.life -= dt; t.m.material.opacity = Math.max(0, t.life / .07); if (t.life <= 0) t.m.visible = false; }
    for (const s of fx.sparks) if (s.life > 0) { s.life -= dt; s.v.y -= 14 * dt; s.m.position.addScaledVector(s.v, dt); if (s.life <= 0) s.m.visible = false; }
    for (const s of fx.shells) if (s.life > 0) { s.life -= dt; s.v.y -= 12 * dt; s.m.position.addScaledVector(s.v, dt); s.m.rotation.x += s.w.x * dt; s.m.rotation.z += s.w.z * dt; if (s.m.position.y < .03) { s.m.position.y = .03; s.v.y *= -.35; s.v.x *= .6; s.v.z *= .6; s.w.multiplyScalar(.6); } if (s.life <= 0) s.m.visible = false; }
    for (const n of fx.nums) if (n.life > 0) { n.life -= dt; n.s.position.y += dt * 1.2; n.s.material.opacity = Math.min(1, n.life * 3); if (n.life <= 0) n.s.visible = false; }
    fx.debris = fx.debris.filter(d => { d.life -= dt; d.v.y -= 13 * dt; d.m.position.addScaledVector(d.v, dt); d.m.rotation.x += d.w.x * dt; d.m.rotation.y += d.w.y * dt; if (d.m.position.y < .1) { d.m.position.y = .1; d.v.y *= -.3; d.v.x *= .7; d.v.z *= .7; d.w.multiplyScalar(.7); }
      if (d.life < .5) d.m.scale.setScalar(Math.max(.01, d.life * 2.3)); if (d.life <= 0) { scene.remove(d.m); return false; } return true; });
    fx.light.intensity = Math.max(0, fx.light.intensity - dt * 40);
  }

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

  /* ---------- shooting ---------- */
  function shoot(e) {
    const W = e.W, foe = ents[e.isBot ? 0 : 1]; e.mag--; e.shots++; e.flashT = .045; e.gun.userData.flash.visible = true; e.gun.userData.flash.material.rotation = rnd() * 6;
    const moving = e.moving ? 1.7 : 1; const spr = W.spread * moving * (1 + e.bloom); e.bloom = Math.min(1.2, e.bloom + .12);
    const a = e.yaw + (rnd() - .5) * 2 * spr, dx = Math.sin(a), dz = Math.cos(a);
    e.g.updateMatrixWorld(true); const mz = e.gun.localToWorld(e.gun.userData.muzzle.clone());
    const [tw, n] = rayWall(e.x, e.z, dx, dz); let hitT = Infinity;
    if (foe.alive) { const fx2 = foe.x - e.x, fz2 = foe.z - e.z, b = fx2 * dx + fz2 * dz, c = fx2 * fx2 + fz2 * fz2 - .42 * .42, disc = b * b - c; if (disc >= 0 && b > 0) hitT = b - Math.sqrt(disc); }
    const end = new THREE.Vector3(e.x + dx * Math.min(tw, hitT), mz.y - .05 + (rnd() - .5) * .15, e.z + dz * Math.min(tw, hitT));
    tracer(mz, end); fx.light.position.copy(mz); fx.light.intensity = 3; shell(e); sfx("shot", W, e.isBot);
    if (!e.isBot) shake = Math.max(shake, .05);
    if (hitT < tw) { const dist = hitT, dmg = Math.round(W.dmg * (dist > 12 ? .75 : 1) * (.92 + rnd() * .16)); if (foe.prot > 0) { sparks(end, 4, 0x8fd3ff); return; }
      foe.hp -= dmg; e.hits++; e.dmg += dmg; sparks(end, 7, 0xff4d4d); number(end.clone().setY(1.6), String(dmg), e.isBot ? "#ff6b6b" : "#ffffff");
      if (!e.isBot) { sfx("hit"); flash(".hitm"); } else { shake = Math.max(shake, .18); flash(".vig"); }
      if (foe.isBot) { foe.ai.seen = Math.max(foe.ai.seen, .2); foe.ai.hurt = 1.2; }
      if (foe.hp <= 0) kill(e, foe);
    } else sparks(end, 5); }
  function kill(k, v) { v.hp = 0; v.alive = false; v.resp = 2.3; v.deaths++; k.kills++; shatter(v); sfx(k.isBot ? "oof" : "kill"); crowd.cheer = 1.6;
    feed(`<b style="color:${k.isBot ? "#ff6b6b" : "#6bb8ff"}">${k.isBot ? "BOT" : "YOU"}</b> <span class="wpn">${k.W.name}</span> <b style="color:${v.isBot ? "#ff6b6b" : "#6bb8ff"}">${v.isBot ? "BOT" : "YOU"}</b>`);
    banner(k.isBot ? "ELIMINATED" : "ELIMINATION", k.isBot ? "#ff5a5a" : "#ffd23f"); drawBoard();
    if (k.isBot) { k.ai.home = 2.8; k.ai.homeAt = [4 + rnd() * 8, (rnd() - .5) * 12]; k.ai.path = []; }
    if (k.kills >= FIRST_TO) { stage = "end"; endT = 1.6; } }
  function trigger(e, held, dt) {
    e.cd -= dt; e.bloom = Math.max(0, e.bloom - dt * (held ? .6 : 2.2)); e.flashT -= dt; if (e.flashT <= 0) e.gun.userData.flash.visible = false;
    if (e.rel > 0) { e.rel -= dt; if (e.rel <= 0) { e.mag = e.W.mag; } return; }
    if (e.mag <= 0) { e.rel = e.W.reload; sfx("reload"); return; }
    if (!held) { if (e.cd < 0) e.cd = 0; return; } e.prot = 0;
    let n = 0; while (e.cd <= 0 && e.mag > 0 && n++ < 3) { shoot(e); e.cd += 1 / e.W.rate; if (stage !== "play" && stage !== "end") return; } }
  function reload(e) { if (e.rel <= 0 && e.mag < e.W.mag) { e.rel = e.W.reload; sfx("reload"); } }

  /* ---------- bot brain ---------- */
  function think(b, p, dt) {
    const ai = b.ai, D = DIFF[opts.diff] || DIFF.normal, see = p.alive && los(b, p), dist = Math.hypot(p.x - b.x, p.z - b.z);
    ai.seen = see ? ai.seen + dt : Math.max(0, ai.seen - dt * 2); ai.rep -= dt; ai.st -= dt; ai.hurt = Math.max(0, (ai.hurt || 0) - dt);
    let mx = 0, mz = 0, goal = null;
    ai.home = Math.max(0, (ai.home || 0) - dt);
    if (b.hp < 38 && !ai.coverUsed && see) { ai.cover = 4; ai.coverAt = null; ai.coverUsed = true; }
    if (ai.home > 0 && !see) goal = ai.homeAt;
    else if (ai.cover > 0) { ai.cover -= dt; if (!ai.coverAt || ai.rep <= 0) { let best = null, bd = 1e9; for (let k = 0; k < 40; k++) { const x = b.x + (rnd() - .5) * 12, z = b.z + (rnd() - .5) * 12; if (blockedAt(x, z, .4) || los({x, z}, p)) continue; const d = Math.hypot(x - b.x, z - b.z); if (d < bd) { bd = d; best = [x, z]; } } ai.coverAt = best; ai.rep = .8; }
      if (ai.coverAt) goal = ai.coverAt; else ai.cover = 0; if (!see && b.mag < b.W.mag * .6) reload(b); }
    else if (medkit.visible && b.hp < 70 && Math.hypot(medkit.position.x - b.x, medkit.position.z - b.z) < Math.hypot(medkit.position.x - p.x, medkit.position.z - p.z) + 2) goal = [medkit.position.x, medkit.position.z];
    else if (see && dist < 13) { if (ai.st <= 0) { ai.sdir = rnd() < .5 ? -1 : 1; ai.st = .45 + rnd() * .9; } const nx = (p.x - b.x) / dist, nz = (p.z - b.z) / dist; mx = -nz * ai.sdir; mz = nx * ai.sdir; const want = b.W.id === "smg" ? 6 : b.W.id === "lmg" ? 10 : 8; if (dist > want + 1.5) { mx += nx * .8; mz += nz * .8; } else if (dist < want - 2.5) { mx -= nx * .7; mz -= nz * .7; } }
    else { goal = [p.x, p.z]; if (!see && b.mag < b.W.mag * .35) reload(b); }
    if (goal) { if (ai.rep <= 0 || !ai.path.length) { ai.path = bfs(b.x, b.z, goal[0], goal[1]); ai.rep = .5; } const nxt = ai.path[0]; if (nxt) { const ex = nxt[0] - b.x, ez = nxt[1] - b.z; if (Math.hypot(ex, ez) < .25) ai.path.shift(); else { mx = ex; mz = ez; } } }
    const ox = b.x, oz = b.z, moved = (mx || mz) ? move(b, mx, mz, b.W.speed * (goal && !see ? 1.08 : .92), dt) : false; if ((mx || mz) && !moved) { ai.sdir *= -1; ai.st = .4; ai.path = []; }
    if (mx || mz) { ai.stuck = Math.hypot(b.x - ox, b.z - oz) < b.W.speed * dt * .3 ? (ai.stuck || 0) + dt : 0; if (ai.stuck > .4) { ai.path = []; ai.rep = 0; ai.sdir *= -1; move(b, (rnd() - .5), (rnd() - .5), b.W.speed, dt * 3); ai.stuck = 0; } }
    b.moving = moved;
    // aim with lag and error, then fire in bursts
    ai.errT -= dt; if (ai.errT <= 0) { ai.err = (rnd() - .5) * 2 * D.err * (ai.hurt > 0 ? 1.5 : 1); ai.errT = .3 + rnd() * .3; }
    let want = see ? Math.atan2(p.x - b.x, p.z - b.z) + ai.err : (moved ? Math.atan2(mx, mz) : b.yaw); let d = want - b.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; b.yaw += Math.sign(d) * Math.min(Math.abs(d), D.turn * dt);
    let fire = false; if (see && ai.seen > D.react && Math.abs(d) < .2 && dist < 22) { if (ai.pause > 0) ai.pause -= dt; else { ai.burst += dt; fire = true; if (ai.burst > D.burst[0] + rnd() * (D.burst[1] - D.burst[0])) { ai.burst = 0; ai.pause = .2 + rnd() * .35; } } }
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
.ov-arena.touch .help{display:none}@media(max-width:640px){.ov-arena .score{top:54px;font-size:18px}.ov-arena .help{display:none}.ov-arena .feed{top:100px}.ov-arena .ab{padding:8px 12px;font-size:13px}.ov-arena .wps{grid-template-columns:1fr}.ov-arena h2{font-size:24px}}`;
  function attach(host) {
    if (!document.getElementById("arena-css")) { const st = document.createElement("style"); st.id = "arena-css"; st.textContent = css; document.head.appendChild(st); }
    overlay = document.createElement("div"); overlay.className = "ov-arena" + (input.touch ? " touch" : ""); host.appendChild(overlay);
    overlay.innerHTML = `<div class="vig"></div><div class="xh"></div><div class="hitm"></div><div class="ban"></div><div class="feed"></div>
      <div class="score"><span class="bl">YOU <b class="k0">0</b></span><small>FIRST TO ${FIRST_TO}</small><span class="rd"><b class="k1">0</b> BOT</span></div>
      <div class="hp"><b class="hpn">100</b><i><em style="width:100%"></em></i></div><div class="ammo"><small class="wn"></small><b class="am"></b><div class="rel"><em style="width:0"></em></div></div>
      <div class="help">WASD move · mouse aim · hold click to fire · R reload · Shift sprint · Esc menu · F full screen · L leave · 1–4 teleport</div>
      <div class="joy"><i></i></div><button class="tfire">FIRE</button><button class="trel">R</button>
      <button class="ab x back" data-a="city" title="Leave (L)">← City (L)</button><button class="ab x mute" data-a="mute">${opts.mute ? "Sound off" : "Sound on"}</button><div class="menuwrap"></div>`;
    overlay.addEventListener("click", onClick); bindTouchButtons(); renderMenu();
  }
  function renderMenu() { if (!overlay) return; const mw = overlay.querySelector(".menuwrap"); if (stage === "play") { mw.innerHTML = ""; return; }
    const wp = Object.values(WEAPONS).map(W => `<button class="wp ${opts.weapon === W.id ? "on" : ""}" data-w="${W.id}">${W.name}<small><span class="st"><span>Fire rate</span><span>${W.rate}/s</span><span>Damage</span><span>${W.dmg}</span><span>Mag</span><span>${W.mag}</span><span>Speed</span><span>${W.speed}</span></span></small></button>`).join("");
    const df = Object.keys(DIFF).map(k => `<button class="ab ${opts.diff === k ? "on" : "x"}" data-d="${k}">${k[0].toUpperCase() + k.slice(1)}</button>`).join("");
    let head = `<h2>1V1 ARENA</h2><div class="sub">You against a bot. Automatic weapons, first to ${FIRST_TO} eliminations. Record: ${opts.w} won · ${opts.l} lost.</div>`;
    if (stage === "over") { const me = ents[0], bt = ents[1], won = me.kills > bt.kills, acc = me.shots ? Math.round(me.hits / me.shots * 100) : 0;
      head = `<h2 style="color:${won ? "#ffd23f" : "#ff6b6b"}">${won ? "VICTORY" : "DEFEAT"}</h2><div class="sub">${me.kills} – ${bt.kills} against ${opts.diff} bot · accuracy ${acc}% · damage ${me.dmg} · ${Math.round(time)}s. Record: ${opts.w} won · ${opts.l} lost.</div>`; }
    if (stage === "pause") head = `<h2>PAUSED</h2><div class="sub">You ${ents[0].kills} – ${ents[1].kills} Bot</div>`;
    mw.innerHTML = `<div class="menu"><div class="card">${head}<b>Your gun</b><div class="wps">${wp}</div><b>Bot</b><div class="row">${df}</div>
      <div class="row" style="margin-top:12px">${stage === "pause" ? `<button class="ab g" data-a="resume">Resume</button>` : ""}<button class="ab g" data-a="start">${stage === "over" ? "Rematch" : stage === "pause" ? "Restart" : "Start match"}</button><button class="ab x" data-a="city">← Back to city</button></div>
      <div class="note">No XP or coins in here. XP only comes from real work.</div></div></div>`; }
  function onClick(e) { const t = e.target.closest("[data-a],[data-w],[data-d]"); if (!t) return; e.stopPropagation(); audio();
    if (t.dataset.w) { opts.weapon = t.dataset.w; saveOpts(); renderMenu(); return; } if (t.dataset.d) { opts.diff = t.dataset.d; saveOpts(); drawBoard(); renderMenu(); return; }
    const a = t.dataset.a; if (a === "city") { ctx.exit(); return; } if (a === "mute") { opts.mute = !opts.mute; saveOpts(); t.textContent = opts.mute ? "Sound off" : "Sound on"; return; }
    if (a === "start") startMatch(); if (a === "resume") { stage = "play"; renderMenu(); } }
  function startMatch() { for (const e of ents) scene.remove(e.g); ents = [fighter(false), fighter(true)]; spawn(ents[0], 0); spawn(ents[1], 1); time = 0; medkit.visible = false; medkit.userData.t = 8; stage = "play"; drawBoard(); renderMenu(); banner("FIGHT!", "#ffd23f"); }
  function feed(html) { const f = overlay && overlay.querySelector(".feed"); if (!f) return; const d = document.createElement("div"); d.innerHTML = html; f.prepend(d); while (f.children.length > 5) f.lastChild.remove(); }
  function banner(txt, col) { const b = overlay && overlay.querySelector(".ban"); if (!b) return; b.textContent = txt; b.style.color = col; b.classList.remove("go"); void b.offsetWidth; b.classList.add("go"); }
  function flash(sel) { const el = overlay && overlay.querySelector(sel); if (!el) return; el.classList.add("go"); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("go"), sel === ".vig" ? 90 : 70); }
  function hudTick() { if (!overlay || !ents.length) return; const me = ents[0], q = s => overlay.querySelector(s);
    q(".k0").textContent = ents[0].kills; q(".k1").textContent = ents[1].kills; q(".hpn").textContent = Math.max(0, Math.ceil(me.hp)); const em = q(".hp em"); em.style.width = Math.max(0, me.hp) + "%"; em.style.background = me.hp > 50 ? "" : me.hp > 25 ? "linear-gradient(#ffe066,#f5a623)" : "linear-gradient(#ff8a8a,#e03c31)";
    q(".wn").textContent = me.W.name; q(".am").textContent = me.rel > 0 ? "RELOADING" : `${me.mag} / ∞`; q(".rel em").style.width = me.rel > 0 ? Math.round((1 - me.rel / me.W.reload) * 100) + "%" : "0";
    if (input.mouse && !input.touch) { const xh = q(".xh"), hm = q(".hitm"); xh.style.display = stage === "play" ? "block" : "none"; xh.style.left = hm.style.left = input.mouse.px + "px"; xh.style.top = hm.style.top = input.mouse.py + "px"; } }

  /* ---------- input ---------- */
  const KM = {KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right", ShiftLeft: "sprint", ShiftRight: "sprint", Space: "fire"};
  const onKey = down => e => { if (!active) return; if (/INPUT|SELECT|TEXTAREA/.test((document.activeElement || {}).tagName)) return;
    if (down && e.code === "Escape") { if (stage === "play") { stage = "pause"; renderMenu(); } else if (stage === "pause") { stage = "play"; renderMenu(); } e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (down && e.code === "KeyR" && ents[0]) reload(ents[0]); if (KM[e.code]) { input.k[KM[e.code]] = down; e.preventDefault(); } };
  const kd = onKey(true), ku = onKey(false);
  function onMove(e) { const r = ctx.cv.getBoundingClientRect(); if (e.pointerType === "mouse") { input.touch = false; overlay && overlay.classList.remove("touch"); input.mouse = {x: (e.clientX - r.left) / r.width * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1, px: e.clientX - r.left, py: e.clientY - r.top}; }
    if (input.joy && e.pointerId === input.joy.id) { const dx = e.clientX - input.joy.x, dy = e.clientY - input.joy.y, L = Math.hypot(dx, dy), m = Math.min(1, L / 50); input.joy.v = L ? [dx / L * m, dy / L * m] : [0, 0]; const k = overlay.querySelector(".joy i"); k.style.transform = `translate(${input.joy.v[0] * 40}px,${input.joy.v[1] * 40}px)`; } }
  function onDown(e) { if (!active || stage !== "play") return; audio(); if (e.pointerType === "mouse") { if (e.button === 0) input.fire = true; onMove(e); e.preventDefault(); return; }
    input.touch = true; overlay.classList.add("touch"); const r = ctx.cv.getBoundingClientRect(); if (e.clientX - r.left < r.width * .55 && !input.joy) { input.joy = {id: e.pointerId, x: e.clientX, y: e.clientY, v: [0, 0]}; const j = overlay.querySelector(".joy"); j.style.left = (e.clientX - r.left - 60) + "px"; j.style.top = (e.clientY - r.top - 60) + "px"; j.style.bottom = "auto"; } e.preventDefault(); }
  function onUp(e) { if (e.pointerType === "mouse" && e.button === 0) input.fire = false; if (input.joy && e.pointerId === input.joy.id) { input.joy = null; if (overlay) { const j = overlay.querySelector(".joy"); j.style.left = "18px"; j.style.top = "auto"; j.style.bottom = "60px"; j.querySelector("i").style.transform = ""; } } }
  function bindTouchButtons() { const f = overlay.querySelector(".tfire"), r = overlay.querySelector(".trel");
    f.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); input.touch = true; input.tfire = true; audio(); }); for (const ev of ["pointerup", "pointercancel", "pointerleave"]) f.addEventListener(ev, () => { input.tfire = false; });
    r.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); if (ents[0]) reload(ents[0]); }); }
  const noCtx = e => { if (active) e.preventDefault(); };

  /* ---------- per frame ---------- */
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1), tmp = new THREE.Vector3();
  function frame(dt, w, h) {
    time += stage === "play" ? dt : 0; const t = performance.now() / 1000;
    if (ticker) ticker.offset.x = (ticker.offset.x + dt * .04) % 1;
    const orb = scene.getObjectByName("orb"); if (orb) { orb.rotation.y += dt * 1.5; orb.position.y = 3.9 + Math.sin(t * 2) * .12; }
    for (const o of flags) o.rotation.y = Math.sin(t * 3 + o.position.x) * .25;
    crowd.cheer = Math.max(0, crowd.cheer - dt); placeCrowd(t);
    if (stage === "play" || stage === "end") {
      const me = ents[0], bot = ents[1], ext = input.ext ? input.ext() : {};
      if (stage === "end") { endT -= dt; if (endT <= 0) { const won = me.kills > bot.kills; won ? opts.w++ : opts.l++; saveOpts(); stage = "over"; renderMenu(); banner(won ? "VICTORY" : "DEFEAT", won ? "#ffd23f" : "#ff5a5a"); } }
      for (const [e, idx] of [[me, 0], [bot, 1]]) { if (!e.alive) { e.resp -= dt; if (e.resp <= 0 && stage === "play") spawn(e, idx); } e.prot = Math.max(0, e.prot - dt); e.dome.visible = e.prot > 0; e.dome.material.opacity = .15 + Math.sin(t * 12) * .08; }
      if (me.alive && stage === "play") {
        let mx = 0, mz = 0; const k = input.k; if (k.left || ext.left) mx--; if (k.right || ext.right) mx++; if (k.up || ext.up) mz--; if (k.down || ext.down) mz++; if (input.joy) { mx += input.joy.v[0]; mz += input.joy.v[1]; }
        const sprint = k.sprint && !input.fire; me.moving = move(me, mx, mz, me.W.speed * (sprint ? 1.35 : 1) * (input.fire ? .85 : 1), dt);
        let want = me.yaw;
        if (!input.touch && input.mouse) { ray.setFromCamera(input.mouse, cam); if (ray.ray.intersectPlane(plane, tmp)) want = Math.atan2(tmp.x - me.x, tmp.z - me.z); }
        else if (bot.alive && los(me, bot) && Math.hypot(bot.x - me.x, bot.z - me.z) < 20) want = Math.atan2(bot.x - me.x, bot.z - me.z); else if (mx || mz) want = Math.atan2(mx, mz);
        let d = want - me.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; me.yaw += d * Math.min(1, dt * (input.touch ? 10 : 30));
        trigger(me, (input.fire || input.tfire || k.fire) && !sprint, dt);
      } else if (me.alive) trigger(me, false, dt);
      if (bot.alive && stage === "play") think(bot, me, dt); else if (bot.alive) trigger(bot, false, dt);
      // medkit
      const md = medkit.userData; if (!medkit.visible && stage === "play") { md.t -= dt; if (md.t <= 0) { md.at = (md.at + 1) % 2; medkit.position.set(MED[md.at][0], .7, MED[md.at][1]); medkit.visible = true; } }
      if (medkit.visible) { medkit.rotation.y += dt * 2; medkit.position.y = .7 + Math.sin(t * 3) * .08; for (const e of ents) if (e.alive && e.hp < 100 && Math.hypot(e.x - medkit.position.x, e.z - medkit.position.z) < .75) { e.hp = Math.min(100, e.hp + 40); medkit.visible = false; md.t = 12; number(medkit.position.clone().setY(1.8), "+40", "#5dff9b"); if (!e.isBot) sfx("heal"); } }
      for (const e of ents) { const g = e.g, u = g.userData; g.position.set(e.x, 0, e.z); g.rotation.y = e.yaw; e.ph += dt * (e.moving ? 11 : 0); u.legL.rotation.x = Math.sin(e.ph) * .7 * (e.moving ? 1 : 0); u.legR.rotation.x = -u.legL.rotation.x;
        g.position.y = e.moving ? Math.abs(Math.sin(e.ph)) * .05 : 0; e.gun.position.z = .12 - (e.cd > 0 && e.flashT > 0 ? .04 : 0); e.fg.scale.x = Math.max(.001, e.hp / 100); e.fg.position.x = -.44 * (1 - e.fg.scale.x); e.fg.material.color.setHex(e.hp > 50 ? 0x39ff88 : e.hp > 25 ? 0xffc83d : 0xff4d4d);
        e.hpBar.quaternion.copy(cam.quaternion); const pw = g.getWorldQuaternion(new THREE.Quaternion()).invert(); e.hpBar.quaternion.premultiply(pw); }
      hudTick();
    }
    stepFx(dt);
    // camera: angled top-down, leaning toward the aim
    const me = ents[0], fx0 = me ? me.x : 0, fz0 = me ? me.z : 0, portrait = h > w;
    let lx = 0, lz = 0; if (me && me.alive) { lx = Math.sin(me.yaw) * 1.6; lz = Math.cos(me.yaw) * 1.2; }
    const target = stage === "menu" || stage === "over" ? new THREE.Vector3(Math.sin(t * .15) * 6, 0, 0) : new THREE.Vector3(fx0 + lx, 0, fz0 + lz);
    const off = stage === "menu" || stage === "over" ? new THREE.Vector3(Math.sin(t * .15) * 14, 15, 17) : portrait ? new THREE.Vector3(0, 15, 8) : new THREE.Vector3(0, 10.5, 7.4);
    const want = target.clone().add(off); cam.position.lerp(want, Math.min(1, dt * 5)); if (cam.userData.init !== true) { cam.position.copy(want); cam.userData.init = true; }
    shake = Math.max(0, shake - dt * .9); cam.position.x += (rnd() - .5) * shake; cam.position.y += (rnd() - .5) * shake;
    cam.aspect = w / h; cam.fov = portrait ? 60 : 52; cam.updateProjectionMatrix(); cam.lookAt(target.x, .6, target.z);
    return {scene, cam};
  }

  function start(c) { ctx = c; active = true; stage = "menu"; input = {k: {}, mouse: null, fire: false, joy: null, touch: matchMedia && matchMedia("(pointer: coarse)").matches, ext: c.keys};
    if (!scene) buildScene(); for (const e of ents) scene.remove(e.g); ents = []; time = 0; drawBoard(); cam.userData.init = false;
    attach(c.host); c.cv.style.cursor = "none";
    addEventListener("keydown", kd, true); addEventListener("keyup", ku, true); c.cv.addEventListener("pointermove", onMove); addEventListener("pointermove", onMove); c.cv.addEventListener("pointerdown", onDown); addEventListener("pointerup", onUp); addEventListener("pointercancel", onUp); c.cv.addEventListener("contextmenu", noCtx); }
  function stop() { active = false; if (!ctx) return; removeEventListener("keydown", kd, true); removeEventListener("keyup", ku, true); ctx.cv.removeEventListener("pointermove", onMove); removeEventListener("pointermove", onMove); ctx.cv.removeEventListener("pointerdown", onDown); removeEventListener("pointerup", onUp); removeEventListener("pointercancel", onUp); ctx.cv.removeEventListener("contextmenu", noCtx);
    ctx.cv.style.cursor = ""; if (overlay) overlay.remove(); overlay = null; if (stage === "play" || stage === "pause") stage = "menu"; }
  return {start, stop, frame, attach: h => { if (overlay) overlay.remove(); attach(h); }, get stage() { return stage; }, _start: startMatch, _ents: () => ents};
})();
