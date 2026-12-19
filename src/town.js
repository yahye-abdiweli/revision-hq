/* Revision HQ: the town. XP and coins are worked out from the saved data, never stored,
   so they can't drift. Purchases are kept in config/main.purchases. */
/* ---------- ECONOMY ----------
   One coin is meant to feel like £1, so shop prices follow real-life ratios (a desk is ~£120, a first car ~£6k,
   a hypercar ~£250k). Earning is calibrated so ONE FULLY COMPLETED REVISION DAY ≈ 300 coins:
     4 uni blocks × 40 + 3 sleep rules × 12 + 4 health targets × 10 + money rule 15 + all-done bonus 60 ≈ 311.
   So: furniture = a day or two of real work · first car ≈ 3–4 perfect weeks · the hypercar needs the big
   life milestones (exams sat, dissertation in, graduation, job offer) on top. Games and errands pay nothing.
   To rebalance, change the numbers in COIN / XP / MILESTONES / BOOK_REWARD below; nothing else needs editing. */
const SHOP = [
  {id: "desk", cat: "home", name: "Study desk", note: "Where the real work happens", price: 120, lvl: 1},
  {id: "lamp", cat: "home", name: "Desk lamp", note: "Warm light for late blocks", price: 35, lvl: 1},
  {id: "plant", cat: "home", name: "Plant", note: "Something alive in the room", price: 25, lvl: 1},
  {id: "poster", cat: "home", name: "Graduation poster", note: "July 2027", price: 20, lvl: 1},
  {id: "rug", cat: "home", name: "Rug", note: "", price: 90, lvl: 2},
  {id: "shelf", cat: "home", name: "Bookshelf", note: "Fills with the books you finish", price: 80, lvl: 2},
  {id: "chair", cat: "home", name: "Armchair", note: "", price: 250, lvl: 3},
  {id: "tv", cat: "home", name: "TV", note: "For rest days only", price: 450, lvl: 4},
  {id: "bed", cat: "home", name: "Better bed", note: "Bed by 23:00 feels better in this", price: 600, lvl: 4},
  {id: "window", cat: "home", name: "Floor-to-ceiling window", note: "City view", price: 1500, lvl: 6},
  {id: "car_hatch", cat: "garage", name: "Hatchback", note: "First car. Parks outside your garage.", price: 6000, lvl: 5, color: 0x3a7bd5},
  {id: "car_coupe", cat: "garage", name: "Sports coupe", note: "Red, two doors, loud.", price: 22000, lvl: 9, color: 0xd63031},
  {id: "car_ev", cat: "garage", name: "Electric saloon", note: "Silent and quick.", price: 38000, lvl: 12, color: 0xdfe6e9},
  {id: "car_hyper", cat: "garage", name: "Hypercar", note: "Carbon body, green trim. Graduation money.", price: 250000, lvl: 18, color: 0x00b894},
  {id: "fit_hoodie", cat: "wardrobe", name: "Navy hoodie", note: "", price: 45, lvl: 1, color: 0x24345e},
  {id: "fit_varsity", cat: "wardrobe", name: "Varsity jacket", note: "", price: 140, lvl: 2, color: 0x7d1f2b},
  {id: "fit_suit", cat: "wardrobe", name: "Interview suit", note: "For grad-scheme season", price: 380, lvl: 4, color: 0x1d1d24},
  {id: "fit_gold", cat: "wardrobe", name: "Gold tracksuit", note: "Earned, not bought", price: 2500, lvl: 8, color: 0xd4a017},
  {id: "palms", cat: "city", name: "Palm boulevard", note: "More palms along the main road", price: 800, lvl: 3},
  {id: "gym_rack", cat: "city", name: "Gym: squat rack", note: "", price: 1200, lvl: 4},
  {id: "billboard", cat: "city", name: "Your own billboard", note: "Shows your weight goal over the bay", price: 3500, lvl: 6},
  {id: "fountain", cat: "city", name: "Plaza fountain", note: "", price: 6000, lvl: 8},
  {id: "uni_wing", cat: "city", name: "Uni tower: new wing", note: "", price: 25000, lvl: 11},
  {id: "camo_desert", cat: "arena", name: "Desert camo", note: "Sand and stone pattern on every gun", price: 150, lvl: 2, skin: "desert"},
  {id: "camo_digital", cat: "arena", name: "Digital camo", note: "Urban pixel pattern", price: 450, lvl: 3, skin: "digital"},
  {id: "camo_tiger", cat: "arena", name: "Tiger stripe", note: "Orange and black", price: 1200, lvl: 5, skin: "tiger"},
  {id: "camo_gold", cat: "arena", name: "Gold camo", note: "Polished gold, every gun", price: 4000, lvl: 8, skin: "gold"},
  {id: "camo_diamond", cat: "arena", name: "Diamond camo", note: "Ice-blue crystal finish", price: 15000, lvl: 12, skin: "diamond"},
  {id: "att_reddot", cat: "gunsmith", name: "Red dot sight", note: "Clean dot for rifles. Z switches sights", price: 200, lvl: 2, att: "red"},
  {id: "att_light", cat: "gunsmith", name: "Weapon light", note: "Lights dark rooms. T on/off", price: 250, lvl: 2},
  {id: "att_laser", cat: "gunsmith", name: "Laser", note: "Red beam, tighter hip fire. K on/off", price: 300, lvl: 3},
  {id: "att_holo", cat: "gunsmith", name: "Holo sight", note: "Wide window, fast aim", price: 350, lvl: 3, att: "holo"},
  {id: "att_grip", cat: "gunsmith", name: "Vertical grip", note: "About 40% less recoil", price: 400, lvl: 3},
  {id: "att_supp", cat: "gunsmith", name: "Suppressor", note: "Quiet, no flash: bots hear you from 9 m, not 30", price: 700, lvl: 4},
  {id: "att_scope", cat: "gunsmith", name: "4× scope", note: "Zoomed aim for long lanes", price: 900, lvl: 5, att: "scope"},
  {id: "att_nv", cat: "gunsmith", name: "Night-vision goggles", note: "See in the dark. N on/off", price: 1500, lvl: 6}
];
function gunsmithCfg() { const off = cfg().unfit || [], has = id => owned(id) && !off.includes(id);
  return {sights: ["att_reddot", "att_holo", "att_scope"].filter(has).map(id => SHOP.find(x => x.id === id).att), light: has("att_light"), laser: has("att_laser"), supp: has("att_supp"), grip: has("att_grip"), nv: has("att_nv")}; }
const ICON = {desk: "🖥️", lamp: "💡", plant: "🪴", poster: "🎓", rug: "🟫", shelf: "📚", chair: "🛋️", tv: "📺", bed: "🛏️", window: "🪟", car_hatch: "🚗", car_coupe: "🏎️", car_ev: "🚘", car_hyper: "🏁", fit_hoodie: "🧥", fit_varsity: "🧥", fit_suit: "👔", fit_gold: "🥇", palms: "🌴", gym_rack: "🏋️", billboard: "🪧", fountain: "⛲", uni_wing: "🏛️", camo_desert: "🏜️", camo_digital: "👾", camo_tiger: "🐯", camo_gold: "🔱", camo_diamond: "💎", att_reddot: "🔴", att_light: "🔦", att_laser: "📍", att_holo: "🎯", att_grip: "✊", att_supp: "🔇", att_scope: "🔭", att_nv: "🥽"};
const RARITY = [[100, "Common", "#9aa3b2"], [500, "Uncommon", "#4cd964"], [2000, "Rare", "#3aa0ff"], [10000, "Epic", "#b45cff"], [Infinity, "Legendary", "#ffb21e"]];
const rarityOf = s => RARITY.find(r => s.price < r[0]);
const DEAL = .15, FULL_DAY = () => 4 * COIN.uni + 3 * COIN.rules + 4 * COIN.health + COIN.money + COIN.allDone;
/* one hero item a day (deterministic from the date), 15% off; skips things you own */
function featured() { const d = ds(new Date()); let h = 7; for (const ch of d) h = (h * 31 + ch.charCodeAt(0)) >>> 0; for (let k = 0; k < SHOP.length; k++) { const it = SHOP[(h + k) % SHOP.length]; if (!owned(it.id)) return it; } return null; }
const priceOf = it => { const f = featured(); return f && f.id === it.id ? Math.round(it.price * (1 - DEAL)) : it.price; };
/* daily supply drop: unlocks once a uni block is ticked today, grows with the bed streak */
function uniDoneToday() { const d = ds(new Date()); return itemsFor(d).some(it => it.cat === "uni" && statusOf(it, d).s === "done"); }
function dropReward(streak) { return {coins: 10 + 2 * Math.min(10, streak || 0), xp: 20}; }
const XP = {uni: 30, rules: 10, health: 10, money: 5, allDone: 50, perStudyMin: 1 / 3, studyCap: 40, scoreCap: 60, mock: 100, mockFirst: 100};
const COIN = {uni: 40, rules: 12, health: 10, money: 15, allDone: 60, mock: 250};
// Big one-off rewards. Ticked in the Bank (config/main.milestones = [{id, date}]).
const MILESTONES = [
  {id: "ec3623", name: "Sat the EC3623 exam (13 Jan)", coins: 3000, xp: 1000},
  {id: "ec3613", name: "Sat the EC3613 exam (20 Jan)", coins: 3000, xp: 1000},
  {id: "ec3617", name: "Submitted EC3617 coursework (27 Jan)", coins: 3000, xp: 1000},
  {id: "diss", name: "Submitted the dissertation (14 Apr)", coins: 10000, xp: 3000},
  {id: "finals", name: "Finished every final exam", coins: 15000, xp: 3000},
  {id: "first", name: "Got a First", coins: 60000, xp: 8000},
  {id: "offer", name: "Signed a graduate job offer", coins: 75000, xp: 8000},
  {id: "grad", name: "Graduated (July 2027)", coins: 50000, xp: 6000}
];
// Reading: the first book finished in a calendar month, then each extra book that month.
const BOOK_REWARD = {first: {coins: 500, xp: 400}, extra: {coins: 300, xp: 250}};
/* Arena pays a little, capped per day, so revision stays the main earner (a full revision day ≈ 311 coins). */
const ARENA = {play: {coins: 3, xp: 10}, win: {easy: 5, normal: 10, hard: 15, extra: 20, nightmare: 30}, plusWin: 5, winXpPer: 2, killXp: 3, killXpCap: 60, teamBonus: 1.5, capCoins: 60, capXp: 200};
function arenaToday() { const t = (cfg().arena || {})[ds(new Date())] || {c: 0, x: 0, m: 0, w: 0}; return Object.assign({capC: ARENA.capCoins, capX: ARENA.capXp}, t); }
function arenaReward(r) {
  if (!r || !(r.kills > 0)) return {coins: 0, xp: 0, note: "No reward: get at least one kill for the match to count."};
  const mult = r.mode === "duel" ? 1 : ARENA.teamBonus, w = (ARENA.win[r.diff] || ARENA.win.nightmare) + (r.plus || 0) * ARENA.plusWin;
  const c = ARENA.play.coins + (r.won ? Math.round(w * mult) : 0), x = ARENA.play.xp + Math.min(ARENA.killXpCap, r.kills * ARENA.killXp) + (r.won ? Math.round(w * ARENA.winXpPer * mult) : 0);
  const d = ds(new Date()), cf = JSON.parse(JSON.stringify(cfg())), A = cf.arena || {}, t = A[d] || {c: 0, x: 0, m: 0, w: 0};
  const c2 = Math.max(0, Math.min(c, ARENA.capCoins - t.c)), x2 = Math.max(0, Math.min(x, ARENA.capXp - t.x));
  t.c += c2; t.x += x2; t.m++; if (r.won) t.w++; A[d] = t; cf.arena = A; saveCfg(cf);
  return {coins: c2, xp: x2, capped: c2 < c || x2 < x, leftC: ARENA.capCoins - t.c, leftX: ARENA.capXp - t.x};
}
const fmtC = n => Math.round(n).toLocaleString("en-GB");
function bookRewards(books) { const byMonth = {}; let xp = 0, coins = 0; const per = [];
  for (const b of (books || []).filter(b => b.finished).sort((a, c) => a.finished < c.finished ? -1 : 1)) { const m = b.finished.slice(0, 7); const r = byMonth[m] ? BOOK_REWARD.extra : BOOK_REWARD.first; byMonth[m] = (byMonth[m] || 0) + 1; xp += r.xp; coins += r.coins; per.push({b, r, month: m}); }
  return {xp, coins, byMonth, per}; }

function economy() {
  const start = cfg().start || ds(new Date()), today = ds(new Date());
  let xp = 0, coins = 0, streak = 0, best = 0, log = {};
  for (let d = start; d <= today; d = addDays(d, 1)) {
    let dx = 0, dc = 0;
    const items = itemsFor(d); let anyOpen = false, anyMiss = false;
    for (const it of items) {
      const st = statusOf(it, d).s;
      if (st === "done") { dx += XP[it.cat] || 0; dc += COIN[it.cat] || 0; }
      else if (st === "missed") anyMiss = true; else anyOpen = true;
    }
    if (items.length && !anyOpen && !anyMiss) { dx += XP.allDone; dc += COIN.allDone; }
    const ses = S.sessions.filter(s => s.date === d);
    dx += Math.min(XP.studyCap, Math.floor(ses.reduce((t, s) => t + (s.mins || 0), 0) * XP.perStudyMin));
    dx += Math.min(XP.scoreCap, ses.reduce((t, s) => t + (s.mockScore == null && s.score ? s.score : 0), 0));
    for (const s of ses) if (s.mockScore != null) { dx += XP.mock + (s.mockScore >= 70 ? XP.mockFirst : 0); dc += COIN.mock; }
    const bed = items.find(i => i.id === "bed");
    if (bed && statusOf(bed, d).s === "done") { streak++; best = Math.max(best, streak); dx += Math.min(50, 5 * streak); }
    else if (d < today) streak = 0;
    xp += dx; coins += dc; log[d] = {xp: dx, coins: dc};
  }
  for (const m of (cfg().milestones || [])) { const M = MILESTONES.find(x => x.id === m.id); if (M) { xp += M.xp; coins += M.coins; } }
  const br = bookRewards(cfg().books); xp += br.xp; coins += br.coins;
  for (const [d, a] of Object.entries(cfg().arena || {})) { xp += a.x || 0; coins += a.c || 0; if (log[d]) { log[d].xp += a.x || 0; log[d].coins += a.c || 0; } }
  for (const [d, r] of Object.entries(cfg().drops || {})) { xp += r.xp || 0; coins += r.coins || 0; if (log[d]) { log[d].xp += r.xp || 0; log[d].coins += r.coins || 0; } }
  const spent = (cfg().purchases || []).reduce((t, p) => t + (p.paid != null ? p.paid : ((SHOP.find(s => s.id === p.id) || {}).price || 0)), 0);
  const level = Math.floor((Math.sqrt(1 + 8 * xp / 100) - 1) / 2) + 1;
  const base = 100 * (level - 1) * level / 2, next = 100 * level * (level + 1) / 2;
  return {xp, coins: coins - spent, earned: coins, level, into: xp - base, need: next - base, streak, best, log};
}
const owned = id => (cfg().purchases || []).some(p => p.id === id);

function vTown() {
  if (!S.ready) return `<p class="muted">Loading your data…</p>`;
  const e = economy(), today = ds(new Date()), items = itemsFor(today);
  const done = items.filter(i => statusOf(i, today).s === "done").length;
  if (typeof City !== "undefined" && City) return `<div id="townHost" class="cityhost"></div>
    <div class="pad"><button data-dir="up" aria-label="Up">▲</button><button data-dir="left" aria-label="Left">◀</button><button data-dir="down" aria-label="Down">▼</button><button data-dir="right" aria-label="Right">▶</button></div>
    <p class="small muted">Walk with WASD or the arrow keys, or tap a building to walk there. Walk into a door to go inside, or press 1 Uni · 2 Gym · 3 Diner · 4 Arena · 5 Library to teleport straight in (press the same number again to come back out; inside the Arena 1–5 switch weapons instead). L leaves, F is full screen, Esc leaves full screen, double-tap ⌘ to fly, E talks, Enter chats. A yellow "!" means something there is still open today. Leave it idle and the camera drifts around the city. XP: uni item ${XP.uni} · rule ${XP.rules} · health ${XP.health} · all done ${XP.allDone} · study 1 per 3 min (max ${XP.studyCap}/day) · mock sit ${XP.mock}, +${XP.mockFirst} for 70%+. Misses earn nothing; nothing is taken away.</p>`;
  return `<div class="hud"><b>Level ${e.level}</b><div class="xpbar"><div style="width:${Math.round(e.into / e.need * 100)}%"></div></div><span class="small">${e.into}/${e.need} XP</span><span>🪙 <b>${fmtC(e.coins)}</b></span><span class="small">🔥 bed streak ${e.streak}</span></div>
    <p class="small">Today's quests: <b>${done}/${items.length}</b> done${items.length && done === items.length ? " · bonus earned" : ""}. <span class="muted">Walk with the arrow keys or WASD, or tap where to go. Walk into a door to go in. "!" marks a building with something still open.</span></p>
    <div id="townHost"></div>
    <div class="pad"><button data-dir="up" aria-label="Up">▲</button><button data-dir="left" aria-label="Left">◀</button><button data-dir="down" aria-label="Down">▼</button><button data-dir="right" aria-label="Right">▶</button></div>
    <p class="small muted">XP: uni item ${XP.uni} · rule ${XP.rules} · health ${XP.health} · all done ${XP.allDone} · study 1 per 3 min (max ${XP.studyCap}/day) · game points (max ${XP.scoreCap}/day) · mock sit ${XP.mock}, +${XP.mockFirst} for 70%+. Misses earn nothing; nothing is ever taken away.</p>`;
}

/* ---------- walkable town (canvas) ---------- */
const Town = (() => {
  const T = 16, COLS = 30, ROWS = 22;
  const BLD = [
    {id: "uni", name: "UNIVERSITY", tab: "uni", c: 2, r: 2, w: 10, h: 6, wall: "#efe2cf", roof: "#b4483c", cat: "uni"},
    {id: "gym", name: "GYM", tab: "health", c: 17, r: 2, w: 6, h: 5, wall: "#e6edf5", roof: "#3d6fa8", cat: "health"},
    {id: "kitchen", name: "KITCHEN", tab: "health", c: 24, r: 8, w: 5, h: 4, wall: "#fbefd9", roof: "#d08a2b", cat: "health"},
    {id: "bank", name: "BANK", tab: "money", c: 2, r: 14, w: 6, h: 5, wall: "#eef0e6", roof: "#5c7a52", cat: "money"},
    {id: "hall", name: "TOWN HALL", tab: "week", c: 10, r: 15, w: 5, h: 4, wall: "#f3efe7", roof: "#7a6a55"},
    {id: "home", name: "HOME", tab: "home", c: 17, r: 15, w: 5, h: 4, wall: "#f6eefa", roof: "#8a5a9e", cat: "rules"},
    {id: "shop", name: "SHOP", tab: "shop", c: 24, r: 15, w: 5, h: 4, wall: "#fdeef3", roof: "#c4577a"}
  ];
  BLD.forEach(b => { b.dc = b.c + Math.floor(b.w / 2); b.dr = b.r + b.h - 1; });
  const TREES = [[0,0],[1,9],[0,20],[13,1],[15,6],[23,6],[28,1],[29,6],[0,12],[9,20],[16,20],[23,20],[29,13],[9,9],[22,12],[29,20],[13,13]];
  let grid = null, cv = null, ctx = null, raf = 0, keys = {}, path = [], frame = 0, lastDoor = null, msg = "", msgT = 0;
  let P = (() => { try { return JSON.parse(localStorage.getItem("hq-player")) || null; } catch (e) { return null; } })() || {x: 14.5 * T, y: 12.5 * T, dir: "down"};
  const savePos = () => { try { localStorage.setItem("hq-player", JSON.stringify(P)); } catch (e) {} };

  function build() {
    grid = []; for (let r = 0; r < ROWS; r++) { grid.push(new Array(COLS).fill("g")); }
    for (let c = 0; c < COLS; c++) { grid[10][c] = "p"; grid[11][c] = "p"; }
    for (let r = 0; r < ROWS; r++) { grid[r][14] = "p"; grid[r][15] = "p"; }
    for (const b of BLD) { for (let r = b.r; r < b.r + b.h; r++) for (let c = b.c; c < b.c + b.w; c++) grid[r][c] = "b";
      grid[b.dr][b.dc] = "d"; const dir = b.dr + 1 < 10 ? 1 : -1;
      for (let r = b.dr + 1; r < ROWS && r >= 0 && grid[r][b.dc] !== "p"; r += 1) { if (grid[r][b.dc] === "b") break; grid[r][b.dc] = "p"; if (r > 20) break; }
      if (b.dr > 11) for (let r = b.dr + 1; r < ROWS; r++) grid[r][b.dc] = "p";
    }
    // paths below lower buildings join the bottom road
    for (let c = 0; c < COLS; c++) grid[20][c] = grid[20][c] === "g" ? "p" : grid[20][c];
    for (let c = 0; c < COLS; c++) grid[21][c] = grid[21][c] === "p" ? "g" : grid[21][c];
    for (const b of BLD) if (b.dr > 11) grid[21][b.dc] = "g";
    for (const [c, r] of TREES) if (grid[r] && grid[r][c] === "g") grid[r][c] = "t";
    if (owned("fountain")) { grid[10][14] = grid[10][15] = grid[11][14] = grid[11][15] = "w"; }
  }
  const solid = (c, r) => c < 0 || r < 0 || c >= COLS || r >= ROWS || "btw".includes(grid[r][c]);
  const blocked = (x, y) => { const pts = [[x - 5, y - 2], [x + 5, y - 2], [x - 5, y + 6], [x + 5, y + 6]]; return pts.some(([a, b]) => solid(Math.floor(a / T), Math.floor(b / T))); };

  function openCats() {
    const d = ds(new Date()), o = {};
    for (const it of itemsFor(d)) { const s = statusOf(it, d).s; if (s !== "done") o[it.cat] = true; }
    return o;
  }
  function hourShade() { const h = new Date().getHours() + new Date().getMinutes() / 60; return h >= 23 || h < 6 ? .48 : h >= 20 ? .28 : h >= 18 ? .12 : 0; }

  function drawTile(c, r) {
    const t = grid[r][c], x = c * T, y = r * T;
    ctx.fillStyle = (c + r) % 2 ? "#a8d58a" : "#a2cf84"; ctx.fillRect(x, y, T, T);
    if (t === "p" || t === "d") { ctx.fillStyle = "#e8d3a2"; ctx.fillRect(x, y, T, T); ctx.fillStyle = "#dcc48e"; ctx.fillRect(x + ((c * 7 + r * 3) % 12), y + ((c * 5 + r * 11) % 12), 2, 2); }
    if (t === "t") { ctx.fillStyle = "#6b4a32"; ctx.fillRect(x + 6, y + 10, 4, 6); ctx.fillStyle = "#4f8f4a"; ctx.fillRect(x + 2, y + 1, 12, 10); ctx.fillStyle = "#67a95f"; ctx.fillRect(x + 4, y + 2, 6, 4); }
    if (t === "w") { ctx.fillStyle = "#7fc3e0"; ctx.fillRect(x, y, T, T); ctx.fillStyle = "#b8e2f2"; ctx.fillRect(x + ((frame >> 4) % 10), y + 6, 4, 1); }
  }
  function drawBuilding(b, marks, shade) {
    const x = b.c * T, y = b.r * T, w = b.w * T, h = b.h * T;
    ctx.fillStyle = "#3b2f2a"; ctx.fillRect(x - 1, y + 5, w + 2, h - 4);
    ctx.fillStyle = b.wall; ctx.fillRect(x, y + 6, w, h - 6);
    ctx.fillStyle = b.roof; ctx.fillRect(x - 2, y, w + 4, 10); ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.fillRect(x - 2, y + 8, w + 4, 2);
    const lit = shade > .2;
    for (let i = 0; i < b.w - 1; i += 2) { if (b.c + i + 1 === b.dc || b.c + i === b.dc) continue;
      ctx.fillStyle = "#3b2f2a"; ctx.fillRect(x + i * T + 9, y + 17, 10, 9); ctx.fillStyle = lit ? "#ffe27a" : "#bfe3f5"; ctx.fillRect(x + i * T + 10, y + 18, 8, 7); }
    ctx.fillStyle = "#6b4a32"; ctx.fillRect(b.dc * T + 3, b.dr * T + 2, 10, 14); ctx.fillStyle = "#e0a800"; ctx.fillRect(b.dc * T + 10, b.dr * T + 9, 2, 2);
    if (b.id === "uni" && owned("uni_wing")) { ctx.fillStyle = b.wall; ctx.fillRect(x + w, y + 30, 22, h - 30); ctx.fillStyle = b.roof; ctx.fillRect(x + w, y + 26, 24, 6); }
    if (b.id === "gym" && owned("gym_rack")) { ctx.fillStyle = "#333"; ctx.fillRect(x + w - 14, y + h - 14, 10, 2); ctx.fillRect(x + w - 13, y + h - 18, 2, 8); ctx.fillRect(x + w - 7, y + h - 18, 2, 8); }
    ctx.font = "bold 7px monospace"; ctx.textAlign = "center";
    const lw = ctx.measureText(b.name).width + 6; ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.fillRect(x + w / 2 - lw / 2, y - 9, lw, 9);
    ctx.fillStyle = "#2b2420"; ctx.fillText(b.name, x + w / 2, y - 2);
    if (b.cat && marks[b.cat]) { const by = y - 22 + Math.sin(frame / 8) * 2; ctx.fillStyle = "#e0a800"; ctx.fillRect(x + w / 2 - 4, by, 8, 11); ctx.fillStyle = "#2b2420"; ctx.fillRect(x + w / 2 - 1, by + 2, 2, 5); ctx.fillRect(x + w / 2 - 1, by + 8, 2, 2); }
  }
  function drawPlayer() {
    const x = Math.round(P.x), y = Math.round(P.y), step = (keys.moving && (frame >> 3) % 2) ? 1 : 0;
    ctx.fillStyle = "rgba(0,0,0,.2)"; ctx.fillRect(x - 5, y + 6, 10, 3);
    ctx.fillStyle = "#2d3a6b"; ctx.fillRect(x - 4, y + 1, 3, 6 - step); ctx.fillRect(x + 1, y + 1, 3, 6 - (1 - step) * (keys.moving ? 1 : 0));
    ctx.fillStyle = "#c0392b"; ctx.fillRect(x - 5, y - 6, 10, 8);
    ctx.fillStyle = "#8d5a3b"; ctx.fillRect(x - 4, y - 13, 8, 7);
    ctx.fillStyle = "#1e1e1e"; ctx.fillRect(x - 5, y - 15, 10, 4); ctx.fillRect(x - 5, y - 13, 2, 3); ctx.fillRect(x + 3, y - 13, 2, 3);
    ctx.fillStyle = "#111";
    if (P.dir === "down") { ctx.fillRect(x - 3, y - 10, 2, 2); ctx.fillRect(x + 1, y - 10, 2, 2); }
    else if (P.dir === "left") ctx.fillRect(x - 4, y - 10, 2, 2); else if (P.dir === "right") ctx.fillRect(x + 2, y - 10, 2, 2);
  }
  function enter(b) {
    lastDoor = b.id; savePos();
    P.y = (b.dr + 1.5) * T; P.x = (b.dc + .5) * T; P.dir = "down"; savePos();
    S.tab = b.tab; location.hash = b.tab; render();
  }
  function tick() {
    if (!cv || !cv.isConnected) { raf = 0; return; }
    frame++;
    let dx = 0, dy = 0;
    if (keys.left) dx--; if (keys.right) dx++; if (keys.up) dy--; if (keys.down) dy++;
    if (!dx && !dy && path.length) { const [tc, tr] = path[0], tx = (tc + .5) * T, ty = (tr + .5) * T;
      if (Math.abs(tx - P.x) < 1.6 && Math.abs(ty - P.y) < 1.6) { P.x = tx; P.y = ty; path.shift(); } else { dx = Math.sign(Math.round(tx - P.x)); dy = Math.sign(Math.round(ty - P.y)); } }
    else if (dx || dy) path = [];
    keys.moving = !!(dx || dy);
    if (dx || dy) { const sp = 1.5; P.dir = dy < 0 ? "up" : dy > 0 ? "down" : dx < 0 ? "left" : "right";
      if (!blocked(P.x + dx * sp, P.y)) P.x += dx * sp; if (!blocked(P.x, P.y + dy * sp)) P.y += dy * sp; }
    const pc = Math.floor(P.x / T), pr = Math.floor((P.y - 2) / T);
    const door = BLD.find(b => b.dc === pc && b.dr === pr);
    if (door && door.id !== lastDoor) return enter(door);
    if (!door && lastDoor && grid[pr] && grid[pr][pc] !== "d") lastDoor = null;
    if (frame % 120 === 0) savePos();
    const marks = openCats(), shade = hourShade();
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) drawTile(c, r);
    const bl = BLD.filter(b => (b.r + b.h) * T <= P.y + 4), fr = BLD.filter(b => (b.r + b.h) * T > P.y + 4);
    bl.forEach(b => drawBuilding(b, marks, shade)); drawPlayer(); fr.forEach(b => drawBuilding(b, marks, shade));
    if (shade) { ctx.fillStyle = `rgba(18,20,60,${shade})`; ctx.fillRect(0, 0, COLS * T, ROWS * T); }
    const h = new Date().getHours() + new Date().getMinutes() / 60;
    if (h >= 22.5 || h < 5) { msg = h >= 23 || h < 5 ? "It's past 23:00. Head HOME." : "Bed by 23:00. Start winding down."; msgT = 1; }
    if (msgT) { ctx.font = "bold 8px monospace"; ctx.textAlign = "center"; const w = ctx.measureText(msg).width + 12;
      ctx.fillStyle = "rgba(255,255,255,.95)"; ctx.fillRect(COLS * T / 2 - w / 2, 4, w, 14); ctx.fillStyle = "#c00"; ctx.fillText(msg, COLS * T / 2, 14); }
    raf = requestAnimationFrame(tick);
  }
  function bfs(tc, tr) {
    const sc = Math.floor(P.x / T), sr = Math.floor(P.y / T), key = (c, r) => r * COLS + c, prev = new Map([[key(sc, sr), null]]), q = [[sc, sr]];
    while (q.length) { const [c, r] = q.shift(); if (c === tc && r === tr) break;
      for (const [a, b] of [[1,0],[-1,0],[0,1],[0,-1]]) { const nc = c + a, nr = r + b, k = key(nc, nr);
        if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS || prev.has(k)) continue;
        if (solid(nc, nr) && !(nc === tc && nr === tr && grid[nr][nc] === "d")) continue; prev.set(k, [c, r]); q.push([nc, nr]); } }
    if (!prev.has(key(tc, tr))) return [];
    const out = []; let cur = [tc, tr]; while (cur && !(cur[0] === sc && cur[1] === sr)) { out.unshift(cur); cur = prev.get(key(cur[0], cur[1])); } return out;
  }
  function mount() {
    const host = document.getElementById("townHost"); if (!host) return;
    if (!cv) {
      cv = document.createElement("canvas"); cv.width = COLS * T; cv.height = ROWS * T; cv.className = "town"; cv.tabIndex = 0;
      cv.setAttribute("aria-label", "Town map. Use the arrow keys to walk; walk into a door to enter.");
      ctx = cv.getContext("2d"); ctx.imageSmoothingEnabled = false;
      cv.addEventListener("pointerdown", e => { const r = cv.getBoundingClientRect(); const c = Math.floor((e.clientX - r.left) / r.width * COLS), rr = Math.floor((e.clientY - r.top) / r.height * ROWS);
        const b = BLD.find(b => c >= b.c && c < b.c + b.w && rr >= b.r && rr < b.r + b.h); lastDoor = null;
        path = b ? bfs(b.dc, b.dr) : solid(c, rr) ? [] : bfs(c, rr); cv.focus({preventScroll: true}); });
    }
    build();
    host.appendChild(cv);
    if (!raf) raf = requestAnimationFrame(tick);
  }
  const KM = {ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right"};
  addEventListener("keydown", e => { if (S.tab !== "town" || !KM[e.code]) return; if (/INPUT|SELECT|TEXTAREA/.test((document.activeElement || {}).tagName)) return; keys[KM[e.code]] = true; e.preventDefault(); });
  addEventListener("keyup", e => { if (KM[e.code]) keys[KM[e.code]] = false; });
  const hold = (dir, on) => { keys[dir] = on; };
  document.addEventListener("pointerdown", e => { const b = e.target.closest && e.target.closest("button[data-dir]"); if (b) { e.preventDefault(); hold(b.dataset.dir, true); } });
  for (const ev of ["pointerup", "pointercancel", "pointerleave"]) document.addEventListener(ev, () => { for (const d of ["up", "down", "left", "right"]) keys[d] = false; });
  return {mount};
})();

function vUniTown() {
  const ev = (cfg().events || []);
  const find = re => ev.filter(e => re.test(e.text)).map(e => `${esc(nice(e.date))}: ${esc(e.text)}`).join("<br>") || "–";
  return `<div class="rooms">
    <a class="room" href="macro/index.html"><b>Macro Hall</b><span>EC3623 sprint games</span></a>
    <a class="room" href="info/index.html"><b>Info Hall</b><span>EC3613 problem labs</span></a>
    <a class="room" href="mock/index.html"><b>Exam Hall</b><span>Mock exam timer and marks</span></a>
    <div class="room"><b>EC3617 Lab</b><span>${find(/EC3617/)}</span></div>
    <div class="room"><b>Dissertation Office</b><span>${find(/EC3612/)}</span></div>
    </div>` + vUni();
}
function vHome() {
  const e = economy(), has = owned;
  const items = itemsFor(S.date).filter(i => i.cat === "rules");
  const room = `<svg class="room-svg" viewBox="0 0 600 300" xmlns="http://www.w3.org/2000/svg">
    <rect width="600" height="300" fill="#f3e6d3"/><rect y="220" width="600" height="80" fill="#c9a77c"/>
    ${has("window") ? `<rect x="230" y="40" width="140" height="100" fill="#bfe3f5" stroke="#5b4636" stroke-width="5"/><path d="M300 40 V140 M230 90 H370" stroke="#5b4636" stroke-width="4"/>` : `<rect x="270" y="60" width="60" height="50" fill="#bfe3f5" stroke="#5b4636" stroke-width="4"/>`}
    ${has("rug") ? `<ellipse cx="300" cy="262" rx="150" ry="22" fill="#b5483c" opacity=".85"/>` : ""}
    ${has("bed") ? `<rect x="400" y="170" width="170" height="60" rx="8" fill="#6b8fc2" stroke="#3b2f2a" stroke-width="2"/><rect x="400" y="150" width="40" height="80" fill="#5b4636"/>` : `<rect x="420" y="195" width="140" height="35" rx="4" fill="#9a9a9a" stroke="#3b2f2a" stroke-width="2"/>`}
    ${has("desk") ? `<rect x="40" y="170" width="130" height="12" fill="#7a5233"/><rect x="48" y="182" width="8" height="42" fill="#7a5233"/><rect x="154" y="182" width="8" height="42" fill="#7a5233"/><rect x="80" y="140" width="50" height="32" fill="#333" stroke="#111"/>` : ""}
    ${has("lamp") ? `<path d="M150 170 V135 L165 125" stroke="#333" stroke-width="3" fill="none"/><polygon points="158,118 178,128 170,138" fill="#ffd54a"/>` : ""}
    ${has("plant") ? `<rect x="196" y="200" width="22" height="24" fill="#a0522d"/><circle cx="207" cy="190" r="16" fill="#5b9b57"/>` : ""}
    ${has("shelf") ? `<rect x="30" y="40" width="110" height="80" fill="#8a5a3a" stroke="#3b2f2a" stroke-width="2"/><path d="M30 80 H140" stroke="#3b2f2a" stroke-width="2"/><rect x="40" y="50" width="10" height="28" fill="#c0392b"/><rect x="54" y="52" width="10" height="26" fill="#2c7bb6"/><rect x="68" y="88" width="10" height="28" fill="#e0a800"/>` : ""}
    ${has("poster") ? `<rect x="410" y="50" width="60" height="80" fill="#fff" stroke="#3b2f2a" stroke-width="2"/><text x="440" y="96" text-anchor="middle" font-size="28">🎓</text>` : ""}
    ${has("chair") ? `<rect x="250" y="190" width="70" height="40" rx="10" fill="#6b9e5e" stroke="#3b2f2a" stroke-width="2"/><rect x="250" y="165" width="70" height="30" rx="8" fill="#6b9e5e" stroke="#3b2f2a" stroke-width="2"/>` : ""}
    ${has("tv") ? `<rect x="200" y="40" width="0" height="0"/><rect x="480" y="60" width="90" height="55" fill="#222" stroke="#000" stroke-width="3"/>` : ""}
  </svg>`;
  return `<h2>Home</h2>${room}<p class="small muted">Buy furniture in the Shop. You have 🪙 ${fmtC(e.coins)}.</p>
    <h2>Sleep and caffeine</h2>${items.map(it => { const st = statusOf(it, S.date); return `<div class="item"><div class="txt">${esc(it.text)}</div><span class="st ${st.s || "open"}">${st.s === "done" ? "Done" : st.s === "missed" ? "Missed" : "Open"}</span><button class="sm" data-set="done" data-id="${esc(it.id)}">Done</button><button class="sm" data-set="missed" data-id="${esc(it.id)}">Missed</button>${st.s === "missed" ? `<div class="reason"><input id="r_${esc(it.id)}" placeholder="What happened? (required)" value="${esc(st.reason)}"><button class="sm" data-reason="${esc(it.id)}">Save reason</button></div>` : ""}</div>`; }).join("")}
    <p class="small">Bed streak: ${e.streak} night${e.streak === 1 ? "" : "s"} (best ${e.best}).</p>`;
}
function shopCSS() { if (document.getElementById("shopcss")) return; const st = document.createElement("style"); st.id = "shopcss"; st.textContent = `
.shopbar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:6px 0 10px}.shopbar .bal{font:800 1.25rem system-ui;color:#ffd23f}.shopbar .lv{padding:3px 9px;border-radius:99px;background:#2a2548;font-weight:700;font-size:.85rem}
.goal{padding:10px 12px;border-radius:12px;background:linear-gradient(90deg,#221d40,#1a1733);border:1px solid #3a3460;margin-bottom:10px}.goal .bar,.sc .bar{height:8px;border-radius:99px;background:#2a2548;overflow:hidden;margin:6px 0 3px}.goal .bar i,.sc .bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#ffd23f,#ff9f1c)}
.hero{display:grid;grid-template-columns:110px 1fr;gap:14px;align-items:center;padding:14px;border-radius:16px;margin-bottom:10px;border:2px solid var(--rc);background:radial-gradient(circle at 15% 50%,color-mix(in srgb,var(--rc) 35%,transparent),#15122b 70%);box-shadow:0 0 24px color-mix(in srgb,var(--rc) 35%,transparent)}
.hero .hic{font-size:68px;text-align:center;filter:drop-shadow(0 6px 10px #0009);animation:bob 3s ease-in-out infinite}@keyframes bob{50%{transform:translateY(-6px)}}.hero .tag{display:inline-block;font:800 .72rem system-ui;letter-spacing:2px;padding:3px 8px;border-radius:6px;background:#ffd23f;color:#1a1530;margin-right:6px}
.hero .was{text-decoration:line-through;color:#8a85a8;margin-right:6px}.hero h3{margin:6px 0 2px}
.drop{display:flex;gap:10px;align-items:center;padding:10px 12px;border-radius:12px;border:1px dashed #5d5592;margin-bottom:10px;background:#17142e}.drop .dic{font-size:30px}.drop.ready{border:1px solid #4cd964;background:linear-gradient(90deg,#173326,#17142e)}.drop.ready .dic{animation:bob 1.4s ease-in-out infinite}
.scards{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px}
.sc{position:relative;display:grid;gap:4px;padding:10px;border-radius:12px;border:1px solid color-mix(in srgb,var(--rc) 55%,#3a3460);background:linear-gradient(170deg,color-mix(in srgb,var(--rc) 22%,#1a1733),#1a1733 55%);transition:transform .12s}.sc:hover{transform:translateY(-2px)}
.sc .ic{font-size:40px;text-align:center;padding:6px 0;filter:drop-shadow(0 4px 6px #0008)}.sc .rar{font:800 .66rem system-ui;letter-spacing:2px;color:var(--rc)}.sc .price{color:#ffd23f;font-weight:700}.sc.own{opacity:.78}.sc.lock .ic{filter:grayscale(1) brightness(.6)}
.star{position:absolute;top:6px;right:6px;background:none;border:0;font-size:18px;color:#5d5592;cursor:pointer;padding:2px}.star.on{color:#ffd23f}
.buymodal{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:#0009;animation:fadein .2s}.buymodal .box{text-align:center;padding:24px 28px;border-radius:18px;border:2px solid var(--rc);background:radial-gradient(circle at 50% 30%,color-mix(in srgb,var(--rc) 40%,#15122b),#15122b 70%);max-width:320px;box-shadow:0 0 40px color-mix(in srgb,var(--rc) 50%,transparent);animation:pop .35s cubic-bezier(.2,1.6,.4,1)}
.buymodal .bic{font-size:80px}@keyframes pop{0%{transform:scale(.6);opacity:0}100%{transform:scale(1);opacity:1}}@keyframes fadein{from{opacity:0}}.buymodal .rar{font:800 .75rem system-ui;letter-spacing:3px;color:var(--rc)}.buymodal .row{display:flex;gap:8px;justify-content:center;margin-top:12px}`; document.head.appendChild(st); }
function endsIn() { const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0); const s2 = Math.max(0, (m - n) / 1000 | 0); return `${s2 / 3600 | 0}h ${String((s2 % 3600) / 60 | 0).padStart(2, "0")}m`; }
function vShop() { shopCSS();
  const e = economy(), tab = S.shopTab || "home", tabs = [["home", "Home"], ["garage", "Garage"], ["wardrobe", "Wardrobe"], ["arena", "Arena camos"], ["gunsmith", "Gunsmith"], ["city", "City"]], c0 = cfg(), outfit = c0.outfit, camo = c0.camo, fd = FULL_DAY();
  const days = n => n <= 0 ? "" : `≈ ${Math.ceil(n / fd)} full revision day${Math.ceil(n / fd) === 1 ? "" : "s"}`;
  const btnFor = (s, pr) => { const have = owned(s.id), locked = e.level < s.lvl, need = pr - e.coins;
    if (have) { if (s.cat === "wardrobe") return outfit === s.id ? `<span class="st done">Wearing</span>` : `<button class="sm main" data-wear="${s.id}">Wear</button>`; if (s.cat === "gunsmith") return (c0.unfit || []).includes(s.id) ? `<span class="st">Not fitted</span> <button class="sm main" data-fit="${s.id}">Fit</button>` : `<span class="st done">Fitted</span> <button class="sm" data-fit="${s.id}">Remove</button>`;
      if (s.cat === "arena") return camo === s.id ? `<span class="st done">Equipped</span> <button class="sm" data-camo="">Remove</button>` : `<button class="sm main" data-camo="${s.id}">Equip</button>`; return `<span class="st done">Owned</span>`; }
    return locked ? `<button class="sm" disabled>Unlocks at level ${s.lvl}</button>` : need > 0 ? `<button class="sm" disabled>Need ${fmtC(need)} more</button>` : `<button class="sm main" data-buy="${s.id}">Buy · 🪙 ${fmtC(pr)}</button>`; };
  const bar = (pr, s) => owned(s.id) || pr <= e.coins ? "" : `<div class="bar"><i style="width:${Math.min(100, Math.max(2, e.coins / pr * 100)).toFixed(1)}%"></i></div><span class="small muted">${days(pr - e.coins)}</span>`;
  const wish = SHOP.find(x => x.id === c0.wish && !owned(x.id));
  const goal = wish ? (() => { const pr = priceOf(wish), pc = Math.min(100, e.coins / pr * 100); return `<div class="goal"><b>⭐ Saving for: ${ICON[wish.id] || ""} ${esc(wish.name)}</b> <span class="small muted">· 🪙 ${fmtC(Math.min(e.coins, pr))} / ${fmtC(pr)} (${pc.toFixed(0)}%)</span><div class="bar"><i style="width:${Math.max(2, pc).toFixed(1)}%"></i></div><span class="small muted">${pr <= e.coins ? (e.level < wish.lvl ? `You have the coins. Reach level ${wish.lvl} to unlock it.` : "You can afford it now.") : `${fmtC(pr - e.coins)} to go, ${days(pr - e.coins)}.`}</span>${pr <= e.coins && e.level >= wish.lvl ? ` ${btnFor(wish, pr)}` : ""}</div>`; })()
    : `<div class="goal small muted">Tap ☆ on any item to set it as your savings goal.</div>`;
  const f = featured(), hero = f ? (() => { const r = rarityOf(f), pr = priceOf(f); return `<div class="hero" style="--rc:${r[2]}"><div class="hic">${ICON[f.id] || "🎁"}</div><div><span class="tag">FEATURED TODAY</span><span class="tag" style="background:#ff4d6d;color:#fff">−${DEAL * 100}%</span><span class="small muted">ends in <span data-endsin>${endsIn()}</span></span>
      <h3>${esc(f.name)}</h3><span class="rar" style="font:800 .7rem system-ui;letter-spacing:2px;color:${r[2]}">${r[1].toUpperCase()} · ${({home: "Home", garage: "Garage", wardrobe: "Wardrobe", arena: "Arena camo", gunsmith: "Gunsmith", city: "City"})[f.cat]}</span><div class="small muted">${esc(f.note || "")}</div>
      <div style="margin:6px 0"><span class="was">🪙 ${fmtC(f.price)}</span><b style="color:#ffd23f">🪙 ${fmtC(pr)}</b></div>${bar(pr, f)}${btnFor(f, pr)}</div></div>`; })() : "";
  const today = ds(new Date()), got = (c0.drops || {})[today], rw = dropReward(e.streak), ready = !got && uniDoneToday();
  const drop = `<div class="drop ${ready ? "ready" : ""}"><span class="dic">${got ? "📦" : ready ? "🎁" : "🔒"}</span><div style="flex:1"><b>Daily supply drop</b><br><span class="small muted">${got ? `Claimed today: +${got.coins} coins, +${got.xp} XP. Next one tomorrow.` : ready ? `Ready: +${rw.coins} coins, +${rw.xp} XP (bigger with your bed streak).` : `Unlocks after you tick your first uni block today. Worth +${rw.coins} coins.`}</span></div>${ready ? `<button class="sm main" data-claimdrop="1">Claim</button>` : ""}</div>`;
  const cards = SHOP.filter(s => s.cat === tab).map(s => { const r = rarityOf(s), pr = priceOf(s), have = owned(s.id), locked = !have && e.level < s.lvl, deal = f && f.id === s.id;
    return `<div class="sc ${have ? "own" : ""} ${locked ? "lock" : ""}" style="--rc:${r[2]}">${have ? "" : `<button class="star ${c0.wish === s.id ? "on" : ""}" data-wish="${s.id}" title="Save for this">${c0.wish === s.id ? "★" : "☆"}</button>`}<div class="ic">${ICON[s.id] || "🎁"}</div><span class="rar">${r[1].toUpperCase()}${deal ? " · −15% TODAY" : ""}</span><b>${esc(s.name)}</b><span class="small muted">${esc(s.note || "")}</span>
      <span class="price">🪙 ${fmtC(pr)}${deal ? ` <s class="small muted">${fmtC(s.price)}</s>` : ""}</span>${bar(pr, s)}${btnFor(s, pr)}</div>`; }).join("");
  return `<h2>Shop</h2><div class="shopbar"><span class="bal">🪙 ${fmtC(e.coins)}</span><span class="lv">Level ${e.level}</span><span class="small muted">1 coin ≈ £1 · a full revision day ≈ ${fmtC(fd)}</span></div>${drop}${goal}${hero}
    <div class="shoptabs">${tabs.map(([k, l]) => `<button data-shoptab="${k}" class="${tab === k ? "on" : ""}">${l}</button>`).join("")}</div><div class="scards">${cards}</div>` + earnCard(); }
function buyModal(it, paid) { shopCSS(); const r = rarityOf(it), where = {home: "It's in your room now. Open Home in the city to see it.", garage: "Parked outside your garage in the city.", wardrobe: "Wear it from the Wardrobe tab.", arena: "Equip it, then press 4 for the Arena: every gun you hold gets it.", gunsmith: "Fitted to your guns already. In the Arena: Z sights, T light, K laser, N night vision.", city: "It's in the city now."}[it.cat];
  const m = document.createElement("div"); m.className = "buymodal"; m.innerHTML = `<div class="box" style="--rc:${r[2]}"><div class="rar">${r[1].toUpperCase()} UNLOCKED</div><div class="bic">${ICON[it.id] || "🎁"}</div><h3 style="margin:4px 0">${esc(it.name)}</h3><div class="small muted">Paid 🪙 ${fmtC(paid)}</div><p class="small">${where}</p>
    <div class="row">${it.cat === "wardrobe" ? `<button class="sm main" data-wear="${it.id}">Wear now</button>` : it.cat === "arena" ? `<button class="sm main" data-camo="${it.id}">Equip now</button>` : ""}<button class="sm" data-closebuy="1">Nice</button></div></div>`; document.body.appendChild(m); }
setInterval(() => { const el = document.querySelector("[data-endsin]"); if (el) el.textContent = endsIn(); }, 30000);
function earnCard() {
  return `<details class="earn"><summary>How coins are earned</summary><p class="small muted">1 coin ≈ £1, so prices follow real life. A fully done revision day ≈ ${fmtC(4 * COIN.uni + 3 * COIN.rules + 4 * COIN.health + COIN.money + COIN.allDone)} coins. The Arena pays a little, capped daily. Errands pay Rep, not coins.</p>
    <table class="small"><tr><td>Uni block</td><td>${COIN.uni}</td></tr><tr><td>Sleep rule kept</td><td>${COIN.rules}</td></tr><tr><td>Health target hit</td><td>${COIN.health}</td></tr><tr><td>Money rule kept</td><td>${COIN.money}</td></tr><tr><td>Everything done in a day</td><td>+${COIN.allDone}</td></tr>
    <tr><td>Mock / past paper sat</td><td>${fmtC(COIN.mock)}</td></tr><tr><td>First book of the month</td><td>${fmtC(BOOK_REWARD.first.coins)}</td></tr><tr><td>Each extra book that month</td><td>${fmtC(BOOK_REWARD.extra.coins)}</td></tr><tr><td>Arena match (at least 1 kill)</td><td>${ARENA.play.coins}</td></tr><tr><td>Arena win (easy → nightmare, ×1.5 in FFA/TDM)</td><td>${ARENA.win.easy}–${ARENA.win.nightmare}</td></tr><tr><td>Arena daily cap</td><td>${ARENA.capCoins} coins · ${ARENA.capXp} XP</td></tr>
    ${MILESTONES.map(m => `<tr><td>${esc(m.name)}</td><td>${fmtC(m.coins)}</td></tr>`).join("")}</table></details>`;
}
function milestonesHTML() { const have = cfg().milestones || [];
  return `<h3>Milestones</h3><p class="small muted">Big one-offs. Tick them only when they've really happened.</p>` + MILESTONES.map(m => { const got = have.find(x => x.id === m.id);
    return `<div class="qrow ${got ? "done" : ""}"><div class="qtxt">${esc(m.name)}<br><span class="small muted">+${fmtC(m.coins)} coins · +${fmtC(m.xp)} XP${got ? " · ticked " + esc(nice(got.date)) : ""}</span></div>${got ? `<span class="st done">Done</span>` : `<button class="sm" data-ms="${m.id}">Tick</button>`}</div>`; }).join(""); }
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("button[data-ms]"); if (!b) return;
  if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = "Tap again: it really happened"; return; }
  const c = Object.assign({}, cfg()); c.milestones = (c.milestones || []).concat([{id: b.dataset.ms, date: ds(new Date())}]); saveCfg(c); toast("Milestone ticked."); });
document.addEventListener("click", e => {
  const g = e.target.closest(".bld"); if (g) { S.tab = g.dataset.tab; location.hash = S.tab; render(); return; }
  const b = e.target.closest("button[data-buy]"); if (!b) return;
  const it = SHOP.find(s => s.id === b.dataset.buy), ec = economy(), pr = it ? priceOf(it) : 0;
  if (!it || owned(it.id) || ec.coins < pr || ec.level < it.lvl) return;
  if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = `Tap again: spend 🪙 ${fmtC(pr)}`; return; }
  const c = JSON.parse(JSON.stringify(cfg())); c.purchases = (c.purchases || []).concat({id: it.id, at: Date.now(), paid: pr}); if (c.wish === it.id) delete c.wish; saveCfg(c); if (typeof City !== "undefined" && City) City.rebuild(); buyModal(it, pr);
});
document.addEventListener("click", e => { const q = sel => e.target.closest && e.target.closest(sel);
  const cl = q("[data-closebuy]"); if (cl) { const m = cl.closest(".buymodal"); if (m) m.remove(); return; }
  const wb = q("button[data-wish]"); if (wb) { const c = JSON.parse(JSON.stringify(cfg())); if (c.wish === wb.dataset.wish) delete c.wish; else c.wish = wb.dataset.wish; saveCfg(c); return; }
  const fb = q("button[data-fit]"); if (fb) { const c = JSON.parse(JSON.stringify(cfg())), u = c.unfit || [], id = fb.dataset.fit; c.unfit = u.includes(id) ? u.filter(x => x !== id) : u.concat(id); saveCfg(c); return; }
  const cb = q("button[data-camo]"); if (cb) { const c = JSON.parse(JSON.stringify(cfg())); if (cb.dataset.camo) c.camo = cb.dataset.camo; else delete c.camo; saveCfg(c); const m = cb.closest(".buymodal"); if (m) m.remove(); toast(cb.dataset.camo ? "Camo equipped. It shows next time you enter the Arena." : "Camo removed."); return; }
  const db = q("button[data-claimdrop]"); if (db) { const today = ds(new Date()), c = JSON.parse(JSON.stringify(cfg())); c.drops = c.drops || {}; if (c.drops[today] || !uniDoneToday()) return; const rw = dropReward(economy().streak); c.drops[today] = rw; saveCfg(c); toast(`Supply drop: +${rw.coins} coins, +${rw.xp} XP`); return; }
});
document.addEventListener("click", e => {
  const t = e.target.closest && e.target.closest("button[data-shoptab]"); if (t) { S.shopTab = t.dataset.shoptab; render(); return; }
  const w = e.target.closest && e.target.closest("button[data-wear]"); if (w) { const m = w.closest(".buymodal"); if (m) m.remove(); const c = JSON.parse(JSON.stringify(cfg())); c.outfit = w.dataset.wear; saveCfg(c); if (typeof City !== "undefined" && City) City.rebuild(); }
});
document.addEventListener("keydown", e => { const g = e.target.closest && e.target.closest(".bld"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); g.dispatchEvent(new MouseEvent("click", {bubbles: true})); } });

/* ---------- Library: reading tracker (config/main.books) ---------- */
function readingHTML() {
  const books = cfg().books || [], today = ds(new Date()), mon = today.slice(0, 7), br = bookRewards(books), n = br.byMonth[mon] || 0;
  const cur = books.filter(b => !b.finished), done = books.filter(b => b.finished).sort((a, c) => a.finished < c.finished ? 1 : -1);
  const next = n ? BOOK_REWARD.extra : BOOK_REWARD.first;
  return `<h3>Reading</h3><p class="small">This month: <b>${n}</b> book${n === 1 ? "" : "s"} finished · ${n ? "goal met ✓" : "goal: 1 book"}. Next finish pays <b>+${fmtC(next.coins)} coins · +${fmtC(next.xp)} XP</b>${n ? " (extra book)" : " (first of the month)"}.</p>
    ${cur.map(b => `<div class="qrow"><div class="qtxt"><b>${esc(b.title)}</b>${b.author ? " · " + esc(b.author) : ""}<br><span class="small muted">Started ${esc(nice(b.started))}${b.pages ? ` · page ${b.page || 0} of ${b.pages} (${Math.round((b.page || 0) / b.pages * 100)}%)` : ""}</span>
      <div class="reason"><input id="bk_pg_${b.id}" type="number" min="0" placeholder="Page you're on" value="${b.page || ""}"><button class="sm" data-book="page" data-id="${b.id}">Save page</button></div></div>
      <div class="qbtn"><button class="sm main" data-book="finish" data-id="${b.id}">Finished ✓</button><button class="sm" data-book="drop" data-id="${b.id}">Drop</button></div></div>`).join("")}
    <div class="qrow"><div class="qtxt"><b>Start a book</b><div class="reason"><input id="bk_title" placeholder="Title"><input id="bk_author" placeholder="Author (optional)"><input id="bk_pages" type="number" min="1" placeholder="Pages"><button class="sm main" data-book="start">Start</button></div></div></div>
    <h3>Finished</h3>${done.length ? done.map(b => { const r = br.per.find(p => p.b.id === b.id); return `<div class="qrow done"><div class="qtxt">${esc(b.title)}${b.author ? " · " + esc(b.author) : ""}<br><span class="small muted">Finished ${esc(nice(b.finished))}${r ? ` · +${fmtC(r.r.coins)} coins · +${fmtC(r.r.xp)} XP` : ""}</span></div></div>`; }).join("") : `<p class="small muted">Nothing yet. One book a month is the goal; every extra one pays too.</p>`}`;
}
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("button[data-book]"); if (!b) return; const c = Object.assign({}, cfg()), books = (c.books || []).map(x => Object.assign({}, x)), act = b.dataset.book, id = b.dataset.id, $v = i => (document.getElementById(i) || {}).value || "";
  if (act === "start") { const title = $v("bk_title").trim(); if (!title) return toast("Give the book a title first."); books.push({id: Date.now().toString(36), title: title.slice(0, 120), author: $v("bk_author").trim().slice(0, 80), pages: Math.max(0, parseInt($v("bk_pages")) || 0), page: 0, started: ds(new Date())}); toast("Book started. Happy reading."); }
  else if (act === "page") { const bk = books.find(x => x.id === id); if (!bk) return; bk.page = Math.max(0, parseInt($v("bk_pg_" + id)) || 0); if (bk.pages) bk.page = Math.min(bk.page, bk.pages); toast("Page saved."); }
  else if (act === "finish" || act === "drop") { if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = act === "finish" ? "Tap again: really finished" : "Tap again to drop"; return; }
    const i = books.findIndex(x => x.id === id); if (i < 0) return; if (act === "drop") books.splice(i, 1); else { books[i].finished = ds(new Date()); if (books[i].pages) books[i].page = books[i].pages; toast("Book finished. Coins and XP added."); } }
  c.books = books; saveCfg(c); if (typeof City !== "undefined" && City && City.rebuildRoom) City.rebuildRoom();
});
