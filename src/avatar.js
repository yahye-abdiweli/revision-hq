/* Revision HQ: modern avatars. Rounded R15-style bodies (upper/lower arms and legs, elbows and knees),
   expressive faces that blink, layered clothes, hair styles and accessories.
   Avatar.make({shirt, pants, skin, hair}, {style, seed, hood, cap, pack, phones, glasses}) returns a THREE.Group whose
   userData has legL/legR/armL/armR (hip and shoulder pivots) plus kneeL/kneeR/elbowL/elbowR, matching the old blocky API. */
const Avatar = (() => {
  if (!window.THREE) return null;
  const geo = {}, mats = {}, faces = {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function rbox(w, h, d, r, s) {
    const key = [w, h, d, r].join(); if (geo[key]) return geo[key]; s = s || 3; r = Math.min(r, w / 2, h / 2, d / 2) - 1e-4;
    const g = new THREE.BoxGeometry(w, h, d, s * 2, s * 2, s * 2), p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), c = new THREE.Vector3(), o = new THREE.Vector3();
    const hw = w / 2 - r, hh = h / 2 - r, hd = d / 2 - r;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(clamp(v.x, -hw, hw), clamp(v.y, -hh, hh), clamp(v.z, -hd, hd)); o.subVectors(v, c);
      if (o.lengthSq() > 1e-12) { o.normalize(); n.setXYZ(i, o.x, o.y, o.z); v.copy(c).addScaledVector(o, r); p.setXYZ(i, v.x, v.y, v.z); } }
    p.needsUpdate = n.needsUpdate = true; return (geo[key] = g);
  }
  const sph = (r, ws, hs) => geo["s" + r] || (geo["s" + r] = new THREE.SphereGeometry(r, ws || 14, hs || 10));
  const mat = (c, o) => { const k = c + JSON.stringify(o || {}); return mats[k] || (mats[k] = new THREE.MeshStandardMaterial(Object.assign({color: c, roughness: .7, metalness: 0}, o || {}))); };
  const hex = c => "#" + (c >>> 0).toString(16).padStart(6, "0");
  function shade(c, k) { const col = new THREE.Color(c); col.multiplyScalar(k); return col.getHex(); }
  function faceTex(skin, hair, eye, mood) {
    const key = [skin, hair, eye, mood].join(); if (faces[key]) return faces[key];
    const cv = document.createElement("canvas"); cv.width = 256; cv.height = 256; const g = cv.getContext("2d");
    // brows
    g.strokeStyle = hex(shade(hair, .9)); g.lineCap = "round"; g.lineWidth = 11;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128 + s * 30, 84 - (mood === "fierce" ? -6 : 0)); g.quadraticCurveTo(128 + s * 50, 74, 128 + s * 70, mood === "fierce" ? 74 : 82); g.stroke(); }
    // eyes: sclera, iris, pupil, highlights, lash line
    for (const s of [-1, 1]) { const x = 128 + s * 48, y = 118;
      g.fillStyle = "#fff"; g.beginPath(); g.ellipse(x, y, 21, mood === "fierce" ? 14 : 18, 0, 0, 7); g.fill();
      g.fillStyle = hex(eye); g.beginPath(); g.arc(x + s * 1, y + 2, 13, 0, 7); g.fill(); g.fillStyle = "#0b0b0f"; g.beginPath(); g.arc(x + s * 1, y + 2, 7, 0, 7); g.fill();
      g.fillStyle = "rgba(255,255,255,.95)"; g.beginPath(); g.arc(x - 4, y - 4, 4.5, 0, 7); g.fill(); g.beginPath(); g.arc(x + 5, y + 6, 2, 0, 7); g.fill();
      g.strokeStyle = "#1b1410"; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, 21, mood === "fierce" ? 14 : 18, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); }
    // nose shading and cheeks
    g.fillStyle = "rgba(0,0,0,.12)"; g.beginPath(); g.ellipse(132, 158, 9, 6, 0, 0, 7); g.fill();
    g.fillStyle = "rgba(255,120,120,.16)"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(128 + s * 66, 160, 18, 11, 0, 0, 7); g.fill(); }
    // mouth
    g.strokeStyle = "#5b2a24"; g.lineWidth = 7; g.beginPath();
    if (mood === "fierce") { g.moveTo(102, 196); g.quadraticCurveTo(128, 186, 154, 196); g.stroke(); }
    else { g.moveTo(98, 186); g.quadraticCurveTo(128, 212, 158, 186); g.stroke(); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(106, 190); g.quadraticCurveTo(128, 204, 150, 190); g.quadraticCurveTo(128, 196, 106, 190); g.fill(); }
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return (faces[key] = t);
  }
  function logoTex(seed, shirt) { const key = "logo" + seed % 6 + shirt; if (faces[key]) return faces[key]; const cv = document.createElement("canvas"); cv.width = cv.height = 128; const g = cv.getContext("2d");
    const light = new THREE.Color(shirt).getHSL({}).l < .5; g.fillStyle = light ? "rgba(255,255,255,.9)" : "rgba(20,20,30,.85)"; g.strokeStyle = g.fillStyle; g.lineWidth = 8; g.textAlign = "center"; g.textBaseline = "middle";
    const k = seed % 6; if (k === 0) { g.font = "900 54px Arial"; g.fillText("HQ", 64, 66); } else if (k === 1) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 - Math.PI / 2, r = i % 2 ? 22 : 50; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.fill(); }
    else if (k === 2) { g.beginPath(); g.arc(64, 64, 40, 0, 7); g.stroke(); g.beginPath(); g.arc(64, 64, 16, 0, 7); g.fill(); } else if (k === 3) { g.font = "900 40px Arial"; g.fillText("BLOX", 64, 66); }
    else if (k === 4) { g.beginPath(); g.moveTo(20, 90); g.lineTo(64, 24); g.lineTo(108, 90); g.closePath(); g.stroke(); } else { g.font = "900 60px Arial"; g.fillText("27", 64, 68); }
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; return (faces[key] = t); }

  function make(look, opt) {
    opt = opt || {}; let seed = opt.seed != null ? opt.seed : Math.floor(Math.random() * 1e6); const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const {shirt, pants, skin, hair} = look, eye = opt.eye || [0x5a3a22, 0x3a2a1a, 0x2e6b9e, 0x3f7a3a][Math.floor(rnd() * 4)];
    const style = opt.style || ["curly", "fade", "bun", "long", "spiky", "buzz"][Math.floor(rnd() * 6)];
    const hood = opt.hood != null ? opt.hood : rnd() < .45, cap = opt.cap != null ? opt.cap : rnd() < .2, pack = opt.pack != null ? opt.pack : rnd() < .3, phones = opt.phones != null ? opt.phones : rnd() < .2, glasses = opt.glasses != null ? opt.glasses : rnd() < .15;
    const g = new THREE.Group(), cloth = mat(shirt, {roughness: .85}), clothD = mat(shade(shirt, .78), {roughness: .85}), pantM = mat(pants, {roughness: .85}), skinM = mat(skin, {roughness: .55}), hairM = mat(hair, {roughness: .5, metalness: .05});
    const shoeM = mat(opt.shoe || 0x22232b, {roughness: .5}), soleM = mat(0xf2f2f2, {roughness: .6});
    const part = (geom, m, x, y, z, parent) => { const o = new THREE.Mesh(geom, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; o.userData.part = true; (parent || g).add(o); return o; };
    const pivot = (x, y, z, parent) => { const p = new THREE.Group(); p.position.set(x, y, z || 0); (parent || g).add(p); return p; };
    // legs: hip -> upper leg -> knee -> lower leg -> shoe
    const legs = [-1, 1].map(s => { const hip = pivot(s * .095, .47, 0); part(rbox(.165, .25, .18, .06), pantM, 0, -.12, 0, hip); const knee = pivot(0, -.245, 0, hip);
      part(rbox(.15, .2, .16, .055), pantM, 0, -.09, 0, knee); part(rbox(.17, .085, .26, .04), shoeM, 0, -.2, .035, knee); part(rbox(.175, .025, .27, .012), soleM, 0, -.245, .035, knee); return [hip, knee]; });
    // torso: hips/belt, waist, chest
    part(rbox(.37, .15, .22, .06), pantM, 0, .52, 0); part(rbox(.38, .025, .225, .01), mat(0x1c1c22, {roughness: .4}), 0, .585, 0);
    part(rbox(.39, .16, .23, .07), cloth, 0, .665, 0); part(rbox(.44, .23, .25, .09), cloth, 0, .815, 0);
    const logo = new THREE.Mesh(new THREE.PlaneGeometry(.15, .15), new THREE.MeshStandardMaterial({map: logoTex(Math.floor(rnd() * 6), shirt), transparent: true, roughness: .8})); logo.position.set(.03, .82, .127); logo.userData.part = false; g.add(logo);
    if (hood) { part(rbox(.3, .12, .14, .06), clothD, 0, .95, -.1); part(rbox(.16, .07, .02, .01), clothD, 0, .62, .118); for (const s of [-1, 1]) part(rbox(.015, .1, .015, .007), mat(0xf2f2f2), s * .05, .84, .13); }
    else part(new THREE.TorusGeometry(.085, .02, 6, 16), clothD, 0, .93, .0).rotation.x = Math.PI / 2;
    // arms: shoulder -> upper arm (sleeve) -> elbow -> forearm -> hand
    const arms = [-1, 1].map(s => { const sh = pivot(s * .265, .9, 0); part(rbox(.14, .14, .15, .065), cloth, 0, -.03, 0, sh); part(rbox(.125, .21, .135, .055), cloth, 0, -.12, 0, sh);
      const el = pivot(0, -.225, 0, sh); part(rbox(.115, .18, .125, .05), hood ? cloth : skinM, 0, -.085, 0, el); if (hood) part(rbox(.12, .03, .13, .012), clothD, 0, -.17, 0, el);
      part(rbox(.105, .1, .11, .045), skinM, 0, -.22, .005, el); return [sh, el]; });
    if (rnd() < .4) part(rbox(.12, .035, .125, .012), mat(0x222222, {metalness: .5, roughness: .3}), 0, -.16, 0, arms[0][1]);
    // neck and head
    part(new THREE.CylinderGeometry(.065, .07, .09, 12), skinM, 0, .965, 0);
    const head = pivot(0, 1.0, 0); part(rbox(.31, .33, .3, .12, 4), skinM, 0, .14, 0, head);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(.27, .27), new THREE.MeshStandardMaterial({map: faceTex(skin, hair, eye, opt.mood || "smile"), roughness: .55, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2})); face.position.set(0, .135, .151); head.add(face);
    const lid = new THREE.Mesh(new THREE.PlaneGeometry(.2, .05), skinM); lid.position.set(0, .155, .152); lid.visible = false; head.add(lid);
    for (const s of [-1, 1]) part(rbox(.04, .08, .06, .02), skinM, s * .158, .13, 0, head);
    // hair styles
    const hy = .14;
    if (style === "curly") { part(rbox(.33, .14, .31, .07), hairM, 0, hy + .13, -.005, head); for (let i = 0; i < 26; i++) { const a = rnd() * 6.283, b = rnd() * 1.25; const r = .17; part(sph(.055 + rnd() * .025), hairM, Math.cos(a) * Math.sin(b) * r, hy + .1 + Math.cos(b) * .12, Math.sin(a) * Math.sin(b) * r * .95 - .01, head); } }
    else if (style === "fade") { part(rbox(.325, .1, .31, .05), hairM, 0, hy + .14, -.005, head); part(rbox(.322, .16, .05, .02), hairM, 0, hy + .05, -.135, head); for (const s of [-1, 1]) part(rbox(.02, .11, .2, .01), hairM, s * .156, hy + .07, -.03, head); }
    else if (style === "bun") { part(rbox(.33, .12, .32, .06), hairM, 0, hy + .13, -.01, head); part(rbox(.33, .2, .06, .03), hairM, 0, hy + .03, -.14, head); part(sph(.08), hairM, 0, hy + .24, -.08, head); }
    else if (style === "long") { part(rbox(.34, .13, .33, .07), hairM, 0, hy + .13, -.01, head); part(rbox(.34, .38, .08, .04), hairM, 0, hy - .06, -.14, head); for (const s of [-1, 1]) part(rbox(.05, .3, .14, .03), hairM, s * .16, hy - .02, -.04, head); part(rbox(.3, .06, .05, .025), hairM, 0, hy + .12, .14, head); }
    else if (style === "spiky") { part(rbox(.32, .09, .3, .04), hairM, 0, hy + .14, -.01, head); for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(.045, .13, 6), hairM); c.position.set(-.12 + (i % 5) * .06, hy + .22, -.08 + Math.floor(i / 5) * .12); c.rotation.set(-.3 + rnd() * .3, 0, (rnd() - .5) * .5); c.castShadow = true; c.userData.part = true; head.add(c); } }
    else { part(rbox(.318, .07, .305, .03), hairM, 0, hy + .145, -.003, head); }
    if (cap) { const capM = mat(opt.capCol || [0x111111, 0xe03c31, 0x1e88e5, 0xf5c518][Math.floor(rnd() * 4)], {roughness: .6}); part(rbox(.34, .11, .33, .06), capM, 0, hy + .19, -.01, head); part(rbox(.26, .02, .14, .01), capM, 0, hy + .15, .2, head); }
    if (phones) { const pm = mat(0x1a1a1f, {roughness: .35, metalness: .3}); part(new THREE.TorusGeometry(.18, .018, 6, 18, Math.PI), pm, 0, hy + .03, 0, head).rotation.z = 0; for (const s of [-1, 1]) part(rbox(.05, .1, .09, .025), pm, s * .175, hy - .01, 0, head); }
    if (glasses) { const gm = mat(0x111111, {roughness: .3}); for (const s of [-1, 1]) part(rbox(.09, .05, .015, .01), gm, s * .055, hy + .015, .158, head); part(rbox(.03, .012, .012, .005), gm, 0, hy + .02, .158, head); }
    if (pack) { const pkM = mat(opt.packCol || [0x2d3436, 0x6c5ce7, 0x00b894, 0xe17055][Math.floor(rnd() * 4)], {roughness: .8}); part(rbox(.3, .32, .13, .05), pkM, 0, .78, -.18); part(rbox(.22, .12, .04, .02), mat(shade(pkM.color.getHex(), .8)), 0, .7, -.255); for (const s of [-1, 1]) part(rbox(.03, .3, .03, .012), pkM, s * .12, .8, .125); }
    g.userData = {legL: legs[0][0], legR: legs[1][0], kneeL: legs[0][1], kneeR: legs[1][1], armL: arms[0][0], armR: arms[1][0], elbowL: arms[0][1], elbowR: arms[1][1], head, lid, ph: rnd() * 6, blink: 1 + rnd() * 3, modern: true};
    g.onBeforeRender = () => {};
    return g;
  }
  // per-frame extras: blinking and natural knee/elbow bend (call after the hip/shoulder swing is set)
  function animate(ch, dt, moving) { const u = ch.userData; if (!u.modern) return;
    u.blink -= dt; if (u.blink <= 0) { u.lid.visible = true; if (u.blink < -.11) { u.lid.visible = false; u.blink = 2 + Math.random() * 3.5; } }
    if (u.kneeL && !u.seated) { u.kneeL.rotation.x = Math.max(0, u.legL.rotation.x) * 1.2 + (moving ? .1 : 0); u.kneeR.rotation.x = Math.max(0, u.legR.rotation.x) * 1.2 + (moving ? .1 : 0); }
    if (u.elbowL && !u.posed) { u.elbowL.rotation.x = -.22 - Math.max(0, -u.armL.rotation.x) * .7; u.elbowR.rotation.x = -.22 - Math.max(0, -u.armR.rotation.x) * .7; } }

  /* ---------- realistic soldier (same pivots as make(): legL/legR/armL/armR, knees, elbows) ---------- */
  const camoCache = {};
  function camoTex(base, spots) { const k = base + spots.join(); if (camoCache[k]) return camoCache[k]; const cv = document.createElement("canvas"); cv.width = cv.height = 256; const g = cv.getContext("2d"); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    let sd = 7; const r = () => (sd = (sd * 9301 + 49297) % 233280) / 233280; for (const c of spots) for (let i = 0; i < 26; i++) { g.fillStyle = c; g.beginPath(); const x = r() * 256, y = r() * 256; for (let k2 = 0; k2 < 7; k2++) { const a = k2 / 7 * 6.283, rr = 8 + r() * 18; g.lineTo(x + Math.cos(a) * rr * 1.4, y + Math.sin(a) * rr); } g.fill(); }
    for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(0,0,0,${r() * .06})`; g.fillRect(r() * 256, r() * 256, 2, 2); }
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; return (camoCache[k] = t); }
  function soldier(opt) {
    opt = opt || {}; const team = opt.team || "blue", tc = opt.tc != null ? opt.tc : team === "blue" ? 0x2f7dff : 0xe0352b;
    const g = new THREE.Group(), camo = new THREE.MeshStandardMaterial({map: camoTex("#a8916a", ["#7d6a48", "#5a5236", "#c8b48a"]), roughness: .95}), camoD = new THREE.MeshStandardMaterial({map: camoTex("#8f7b58", ["#6b5a3c", "#4d462e", "#b09a72"]), roughness: .95});
    const vest = mat(opt.vest || 0x6b6548, {roughness: .85}), vestD = mat(shade(opt.vest || 0x6b6548, .75), {roughness: .85}), boot = mat(0x3a3226, {roughness: .7}), glove = mat(0x2a2620, {roughness: .8}), skin = mat(opt.skin || 0x9c6b4a, {roughness: .6});
    const helm = mat(opt.helm || 0x6f6a4e, {roughness: .75}), black = mat(0x16171a, {roughness: .5, metalness: .3}), teamM = mat(tc, {roughness: .5, emissive: tc, emissiveIntensity: .25});
    const part = (geom, m, x, y, z, parent) => { const o = new THREE.Mesh(geom, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; o.userData.part = true; (parent || g).add(o); return o; };
    const pivot = (x, y, z, parent) => { const p = new THREE.Group(); p.position.set(x, y, z || 0); (parent || g).add(p); return p; };
    // legs with knee pads and boots
    const legs = [-1, 1].map(s => { const hip = pivot(s * .085, .64, 0); part(rbox(.135, .33, .15, .05), camo, 0, -.16, 0, hip); part(rbox(.05, .1, .1, .02), vestD, s * .07, -.17, 0, hip);
      const knee = pivot(0, -.33, 0, hip); part(rbox(.115, .27, .125, .045), camo, 0, -.13, 0, knee); part(rbox(.11, .09, .05, .03), black, 0, -.02, .065, knee);
      part(rbox(.13, .1, .23, .04), boot, 0, -.27, .035, knee); part(rbox(.135, .03, .24, .012), mat(0x1c1a16), 0, -.315, .035, knee); return [hip, knee]; });
    // pelvis, belt with pouches, torso, plate carrier with mag pouches, radio, hydration pack
    part(rbox(.29, .13, .18, .05), camo, 0, .69, 0); part(rbox(.31, .05, .2, .02), vestD, 0, .76, 0); for (const x of [-.12, .12]) part(rbox(.06, .07, .05, .02), vestD, x, .74, .1);
    part(rbox(.33, .36, .2, .07), camoD, 0, .95, 0);
    part(rbox(.36, .3, .25, .05), vest, 0, .96, 0); for (const x of [-.09, 0, .09]) part(rbox(.075, .1, .05, .015), vestD, x, .88, .14); part(rbox(.26, .06, .03, .01), vestD, 0, 1.04, .135);
    part(rbox(.06, .12, .05, .015), black, -.17, .95, .06); part(new THREE.CylinderGeometry(.006, .006, .16, 4), black, -.17, 1.08, .06);
    part(rbox(.22, .26, .07, .03), vestD, 0, .98, -.16); for (const s of [-1, 1]) part(rbox(.06, .04, .26, .015), vest, s * .12, 1.1, 0);
    const flag = part(rbox(.06, .04, .005, .003), teamM, .13, 1.03, .127);
    // arms: sleeves, team armband, gloves
    const arms = [-1, 1].map(s => { const sh = pivot(s * .21, 1.07, 0); part(rbox(.12, .12, .13, .05), camoD, 0, -.02, 0, sh); part(rbox(.095, .26, .1, .04), camoD, 0, -.13, 0, sh); part(rbox(.1, .04, .105, .015), teamM, 0, -.08, 0, sh);
      const el = pivot(0, -.26, 0, sh); part(rbox(.085, .22, .09, .035), camoD, 0, -.1, 0, el); part(rbox(.09, .09, .095, .035), glove, 0, -.25, .005, el); return [sh, el]; });
    // neck, head with balaclava or face, helmet with NVG mount, goggles, headset
    part(new THREE.CylinderGeometry(.05, .055, .07, 10), skin, 0, 1.15, 0);
    const head = pivot(0, 1.18, 0); part(rbox(.165, .2, .185, .07, 4), opt.mask ? mat(0x2a2a26, {roughness: .95}) : skin, 0, .1, 0, head);
    if (!opt.mask) { const fc = document.createElement("canvas"); fc.width = fc.height = 128; const fg = fc.getContext("2d"); fg.fillStyle = "rgba(0,0,0,0)"; fg.fillRect(0, 0, 128, 128); fg.fillStyle = "#f2efe8"; for (const s2 of [-1, 1]) { fg.beginPath(); fg.ellipse(64 + s2 * 22, 58, 9, 5, 0, 0, 7); fg.fill(); fg.fillStyle = "#3a2618"; fg.beginPath(); fg.arc(64 + s2 * 22, 58, 4, 0, 7); fg.fill(); fg.fillStyle = "#f2efe8"; }
      fg.strokeStyle = "#2a1c12"; fg.lineWidth = 5; for (const s2 of [-1, 1]) { fg.beginPath(); fg.moveTo(64 + s2 * 12, 44); fg.lineTo(64 + s2 * 32, 42); fg.stroke(); } fg.strokeStyle = "rgba(60,30,20,.7)"; fg.lineWidth = 4; fg.beginPath(); fg.moveTo(52, 96); fg.lineTo(76, 96); fg.stroke(); fg.fillStyle = "rgba(0,0,0,.15)"; fg.fillRect(58, 64, 12, 18);
      const ft = new THREE.CanvasTexture(fc); ft.encoding = THREE.sRGBEncoding; const face = new THREE.Mesh(new THREE.PlaneGeometry(.15, .15), new THREE.MeshStandardMaterial({map: ft, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: .6})); face.position.set(0, .1, .094); head.add(face); }
    else { part(rbox(.12, .035, .02, .01), mat(0x0b0c0e, {roughness: .2, metalness: .5}), 0, .12, .093, head); }
    const hm = new THREE.Mesh(new THREE.SphereGeometry(.122, 18, 10, 0, Math.PI * 2, 0, Math.PI / 1.9), helm); hm.scale.set(1, .95, 1.08); hm.position.set(0, .14, -.005); hm.castShadow = true; hm.userData.part = true; head.add(hm);
    part(rbox(.25, .014, .02, .006), teamM, 0, .15, -.005, head).scale.set(1, 1, 12); // helmet band
    part(rbox(.05, .05, .03, .01), black, 0, .22, .11, head); for (const s of [-1, 1]) { part(rbox(.02, .03, .14, .008), black, s * .118, .16, 0, head); part(rbox(.03, .07, .06, .015), mat(0x2b2d25, {roughness: .6}), s * .1, .08, 0, head); }
    part(rbox(.15, .045, .03, .015), mat(0x22241e, {roughness: .4}), 0, .23, .085, head); // goggles on helmet
    const lid = new THREE.Mesh(new THREE.PlaneGeometry(.01, .01), skin); lid.visible = false; head.add(lid);
    g.userData = {legL: legs[0][0], legR: legs[1][0], kneeL: legs[0][1], kneeR: legs[1][1], armL: arms[0][0], armR: arms[1][0], elbowL: arms[0][1], elbowR: arms[1][1], head, lid, ph: 0, blink: 99, modern: true, handY: -.25, gunPos: [.06, 1.0, .14], soldier: true};
    return g;
  }

  /* ---------- realistic civilian (city people and you) ---------- */
  function civilian(look, opt) {
    opt = opt || {}; let seed = opt.seed != null ? opt.seed : Math.floor(Math.random() * 1e6); const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const {shirt, pants, skin, hair} = look, style = opt.style || ["fade", "curly", "long", "buzz", "bun"][Math.floor(rnd() * 5)], jacket = opt.hood != null ? opt.hood : rnd() < .5;
    const g = new THREE.Group(), top = mat(shirt, {roughness: .85}), topD = mat(shade(shirt, .75), {roughness: .85}), jeans = mat(pants, {roughness: .9}), skinM = mat(skin, {roughness: .58}), hairM = mat(hair, {roughness: .55});
    const shoe = mat(opt.shoe || [0xf2f2f2, 0x1c1c1c, 0x8a6a4a][Math.floor(rnd() * 3)], {roughness: .55}), sole = mat(0xe8e8e8, {roughness: .6});
    const part = (geom, m, x, y, z, parent) => { const o = new THREE.Mesh(geom, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; o.userData.part = true; (parent || g).add(o); return o; };
    const pivot = (x, y, z, parent) => { const p = new THREE.Group(); p.position.set(x, y, z || 0); (parent || g).add(p); return p; };
    const legs = [-1, 1].map(sd => { const hip = pivot(sd * .082, .66, 0); part(rbox(.13, .34, .145, .055), jeans, 0, -.17, 0, hip); const knee = pivot(0, -.34, 0, hip); part(rbox(.112, .28, .12, .045), jeans, 0, -.13, 0, knee);
      part(rbox(.12, .085, .24, .04), shoe, 0, -.28, .04, knee); part(rbox(.124, .03, .25, .012), sole, 0, -.32, .04, knee); return [hip, knee]; });
    part(rbox(.28, .13, .17, .05), jeans, 0, .71, 0); part(rbox(.29, .03, .175, .01), mat(0x2a2218, {roughness: .5}), 0, .77, 0);
    part(rbox(.31, .37, .19, .08), top, 0, .96, 0); if (jacket) { part(rbox(.33, .36, .2, .08), topD, 0, .955, -.005).scale.set(1, 1, .98); part(rbox(.02, .34, .01, .005), mat(0xcccccc, {metalness: .6, roughness: .3}), 0, .96, .101); part(rbox(.18, .08, .1, .04), topD, 0, 1.13, -.08); }
    const arms = [-1, 1].map(sd => { const sh = pivot(sd * .19, 1.08, 0); part(rbox(.11, .11, .12, .05), jacket ? topD : top, 0, -.02, 0, sh); part(rbox(.09, .27, .095, .04), jacket ? topD : top, 0, -.13, 0, sh);
      const el = pivot(0, -.27, 0, sh); part(rbox(.08, .23, .085, .035), jacket ? topD : skinM, 0, -.1, 0, el); part(rbox(.075, .09, .06, .03), skinM, 0, -.25, .005, el); return [sh, el]; });
    part(new THREE.CylinderGeometry(.048, .052, .07, 10), skinM, 0, 1.16, 0);
    const head = pivot(0, 1.19, 0); part(rbox(.16, .2, .18, .07, 4), skinM, 0, .1, 0, head); for (const sd of [-1, 1]) part(rbox(.025, .05, .035, .012), skinM, sd * .082, .09, 0, head);
    const fc = document.createElement("canvas"); fc.width = fc.height = 128; const fg = fc.getContext("2d"); const eye = opt.eye || 0x3a2618;
    for (const sd of [-1, 1]) { fg.fillStyle = "#f4f0ea"; fg.beginPath(); fg.ellipse(64 + sd * 22, 58, 9, 5.5, 0, 0, 7); fg.fill(); fg.fillStyle = "#" + eye.toString(16).padStart(6, "0"); fg.beginPath(); fg.arc(64 + sd * 22, 58, 4.2, 0, 7); fg.fill(); fg.fillStyle = "#000"; fg.beginPath(); fg.arc(64 + sd * 22, 58, 2, 0, 7); fg.fill(); fg.fillStyle = "rgba(255,255,255,.9)"; fg.fillRect(64 + sd * 22 - 2, 55, 2, 2); }
    fg.strokeStyle = "#" + shade(hair, .8).toString(16).padStart(6, "0"); fg.lineWidth = 5; fg.lineCap = "round"; for (const sd of [-1, 1]) { fg.beginPath(); fg.moveTo(64 + sd * 12, 45); fg.quadraticCurveTo(64 + sd * 22, 40, 64 + sd * 32, 44); fg.stroke(); }
    fg.fillStyle = "rgba(0,0,0,.13)"; fg.beginPath(); fg.ellipse(64, 76, 6, 9, 0, 0, 7); fg.fill(); fg.strokeStyle = "rgba(110,50,40,.75)"; fg.lineWidth = 4; fg.beginPath(); fg.moveTo(52, 95); fg.quadraticCurveTo(64, 100, 76, 95); fg.stroke();
    const ft = new THREE.CanvasTexture(fc); ft.encoding = THREE.sRGBEncoding; const face = new THREE.Mesh(new THREE.PlaneGeometry(.15, .15), new THREE.MeshStandardMaterial({map: ft, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: .6})); face.position.set(0, .1, .0905); head.add(face);
    const hy = .1;
    if (style === "curly") { part(rbox(.17, .07, .18, .035), hairM, 0, hy + .1, -.005, head); for (let i = 0; i < 22; i++) { const a = rnd() * 6.283, b = rnd() * 1.2; part(sph(.03 + rnd() * .012), hairM, Math.cos(a) * Math.sin(b) * .09, hy + .08 + Math.cos(b) * .06, Math.sin(a) * Math.sin(b) * .09 - .01, head); } }
    else if (style === "long") { part(rbox(.175, .07, .19, .035), hairM, 0, hy + .1, -.01, head); part(rbox(.175, .26, .05, .025), hairM, 0, hy - .06, -.085, head); for (const sd of [-1, 1]) part(rbox(.03, .18, .1, .015), hairM, sd * .085, hy - .01, -.02, head); }
    else if (style === "bun") { part(rbox(.17, .06, .185, .03), hairM, 0, hy + .1, -.01, head); part(sph(.045), hairM, 0, hy + .15, -.06, head); }
    else if (style === "buzz") part(rbox(.163, .04, .183, .02), hairM, 0, hy + .095, -.003, head);
    else { part(rbox(.166, .055, .185, .027), hairM, 0, hy + .1, -.004, head); part(rbox(.164, .09, .03, .012), hairM, 0, hy + .05, -.08, head); }
    if (opt.cap || (opt.cap == null && rnd() < .15)) { const cm = mat([0x111111, 0x1e3a6b, 0x7a1f2b][Math.floor(rnd() * 3)], {roughness: .6}); part(rbox(.175, .06, .19, .03), cm, 0, hy + .12, -.005, head); part(rbox(.14, .012, .08, .005), cm, 0, hy + .095, .11, head); }
    if (opt.pack || (opt.pack == null && rnd() < .3)) { const pk = mat([0x2d3436, 0x3a4a3a, 0x5a3a2a][Math.floor(rnd() * 3)], {roughness: .8}); part(rbox(.24, .3, .1, .04), pk, 0, .97, -.15); for (const sd of [-1, 1]) part(rbox(.025, .28, .025, .01), pk, sd * .1, .98, .1); }
    const lid = new THREE.Mesh(new THREE.PlaneGeometry(.06, .015), skinM); lid.position.set(0, .115, .092); lid.visible = false; head.add(lid);
    g.userData = {legL: legs[0][0], legR: legs[1][0], kneeL: legs[0][1], kneeR: legs[1][1], armL: arms[0][0], armR: arms[1][0], elbowL: arms[0][1], elbowR: arms[1][1], head, lid, ph: rnd() * 6, blink: 1 + rnd() * 3, modern: true, handY: -.25, real: true};
    return g;
  }
  /* ---------- chunky block avatars (toy-like: big head, square torso, straight limbs, smiley face) ---------- */
  const smileCache = {};
  function smileTex(kind){ if (smileCache[kind]) return smileCache[kind]; const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
    g.fillStyle = "#151515"; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(64 + sd * 20, 52, 7, kind === 2 ? 4 : 10, 0, 0, 7); g.fill(); }
    if (kind === 1) { g.fillStyle = "#fff"; for (const sd of [-1, 1]) { g.beginPath(); g.arc(64 + sd * 20 + 2, 48, 2.6, 0, 7); g.fill(); } }
    g.strokeStyle = "#151515"; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); if (kind === 2) { g.moveTo(48, 88); g.lineTo(80, 86); } else { g.moveTo(42, 80); g.quadraticCurveTo(64, 100, 86, 80); } g.stroke();
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return (smileCache[kind] = t); }
  function chunky(look, opt) {
    opt = opt || {}; let seed = opt.seed != null ? opt.seed : Math.floor(Math.random() * 1e6); const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const {shirt, pants, skin, hair} = look, g = new THREE.Group(), U = .205;
    const part = (geom, m, x, y, z, parent) => { const o = new THREE.Mesh(geom, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; o.userData.part = true; (parent || g).add(o); return o; };
    const pivot = (x, y, z, parent) => { const p = new THREE.Group(); p.position.set(x, y, z || 0); (parent || g).add(p); return p; };
    const top = mat(shirt, {roughness: .75}), legsM = mat(pants, {roughness: .8}), skinM = mat(skin, {roughness: .6}), hairM = mat(hair, {roughness: .6}), shoe = mat(shade(pants, .45), {roughness: .7});
    const legY = 2 * U, torsoH = 2 * U, shY = legY + torsoH;
    const legs = [-1, 1].map(sd => { const hip = pivot(sd * U / 2, legY, 0); part(rbox(U * .98, 2 * U, U, .025), legsM, 0, -U, 0, hip); part(rbox(U, U * .28, U * 1.08, .02), shoe, 0, -2 * U + U * .14, U * .04, hip); return hip; });
    part(rbox(2 * U, torsoH, U, .03), top, 0, legY + torsoH / 2, 0);
    const vest = opt.vest; if (vest) { part(rbox(2 * U * 1.04, torsoH * .78, U * 1.12, .03), mat(vest, {roughness: .6}), 0, legY + torsoH * .55, 0); for (let i = 0; i < 3; i++) part(rbox(2 * U * .7, U * .05, .01, .004), mat(shade(vest, .7)), 0, legY + torsoH * (.35 + i * .13), U * .57); }
    const sleeve = rnd() < .5;
    const arms = [-1, 1].map(sd => { const sh = pivot(sd * U * 1.5, shY - U * .1, 0); part(rbox(U * .98, 2 * U, U, .025), sleeve ? top : skinM, 0, -U + U * .1, 0, sh); if (!sleeve) part(rbox(U * 1.02, U * .7, U * 1.04, .025), top, 0, -U * .25, 0, sh); return sh; });
    const head = pivot(0, shY, 0), hs = U * 1.25; part(rbox(hs, hs, hs, .07, 4), skinM, 0, hs / 2 + .01, 0, head);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(hs * .9, hs * .9), new THREE.MeshStandardMaterial({map: smileTex(opt.face != null ? opt.face : Math.floor(rnd() * 3)), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2})); face.position.set(0, hs / 2, hs / 2 + .002); head.add(face);
    const hat = opt.hat || ["none", "hair", "hair", "cap", "beanie", "helmet"][Math.floor(rnd() * 6)];
    if (hat === "hair") { part(rbox(hs * 1.06, hs * .3, hs * 1.06, .04), hairM, 0, hs * .98, -.003, head); part(rbox(hs * 1.06, hs * .55, hs * .18, .03), hairM, 0, hs * .7, -hs * .47, head); }
    else if (hat === "cap" || hat === "police") { const cm = mat(hat === "police" ? 0x1f3f8a : [0x111111, 0xb22222, 0x1e5aa8][Math.floor(rnd() * 3)], {roughness: .55}); part(rbox(hs * 1.08, hs * .26, hs * 1.08, .04), cm, 0, hs * 1.02, 0, head); part(rbox(hs * .9, hs * .06, hs * .5, .02), cm, 0, hs * .9, hs * .62, head); if (hat === "police") part(rbox(hs * .2, hs * .2, .01, .004), mat(0xf2c94c, {metalness: .6, roughness: .3}), 0, hs * 1.04, hs * .55, head); }
    else if (hat === "beanie") part(rbox(hs * 1.08, hs * .4, hs * 1.08, .08), mat([0x2c3e50, 0x8e44ad, 0x16a085][Math.floor(rnd() * 3)], {roughness: .9}), 0, hs * 1.0, 0, head);
    else if (hat === "helmet") { const hm = mat(0x5a6470, {roughness: .5}); part(rbox(hs * 1.12, hs * .5, hs * 1.12, .1), hm, 0, hs * .95, -.005, head); part(rbox(hs * 1.14, hs * .5, hs * .12, .03), mat(0x111111, {roughness: .4}), 0, hs * .35, hs * .52, head); }
    g.userData = {legL: legs[0], legR: legs[1], armL: arms[0], armR: arms[1], head, ph: rnd() * 6, modern: false, handY: -2 * U, chunky: true};
    return g;
  }
  return {make, soldier, civilian, chunky, camoTex, animate, rbox};
})();
