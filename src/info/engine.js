/* Info sprint engine: multi-part problem generator with Practice and Sprint modes.
   Each game page calls Engine.init({id, types:[{id,label,gen}], sprintSecs}). */
const Engine = (() => {
  const $ = i => document.getElementById(i);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const R = {
    int: (a, b) => a + Math.floor(Math.random() * (b - a + 1)),
    pick: a => a[Math.floor(Math.random() * a.length)],
    shuf: a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    fmt: x => { if (!isFinite(x)) return String(x); const r = Math.round(x * 10000) / 10000; return r.toLocaleString("en-GB", {maximumFractionDigits: 4}); }
  };
  const store = {get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}}, set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

  function parse(s) {
    s = String(s).trim().replace(/[,£\s]/g, "").replace(/−/g, "-");
    if (!s) return NaN;
    const f = s.match(/^(-?\d*\.?\d+)\/(-?\d*\.?\d+)$/);
    if (f) return +f[1] / +f[2];
    if (s.endsWith("%")) return Number(s.slice(0, -1)) / 100;
    return Number(s);
  }
  const close = (x, a, tol) => Math.abs(x - a) <= Math.max(Math.abs(a) * (tol ?? 0.01), 0.011);

  let C, st = {}, timer = null;

  function init(cfg) {
    C = cfg;
    $("types").innerHTML = C.types.map((t, i) => `<label><input type="checkbox" id="ty${i}" checked> ${esc(t.label)}</label>`).join("");
    document.querySelectorAll("#setup input").forEach(e => e.addEventListener("change", showBest));
    $("start").addEventListener("click", start);
    $("again").addEventListener("click", start);
    $("menu").addEventListener("click", () => { show("setup"); showBest(); });
    $("quit").addEventListener("click", () => { if (st.p) finish(); });
    $("area").addEventListener("click", onClick);
    $("area").addEventListener("submit", e => { e.preventDefault(); submit(); });
    addEventListener("keydown", onKey);
    showBest();
  }
  const mode = () => document.querySelector("input[name=mode]:checked").value;
  const chosen = () => C.types.filter((t, i) => $("ty" + i).checked);
  const bestKey = () => `is-best-${C.id}`;
  function showBest() { const b = store.get(bestKey()); $("best").textContent = b ? `Best sprint: ${b} correct parts in ${C.sprintSecs / 60} minutes.` : "No sprint score yet."; }
  function show(id) { for (const s of ["setup", "play", "end"]) $(s).style.display = s === id ? "block" : "none"; }

  function start() {
    const ts = chosen();
    if (!ts.length) { $("best").textContent = "Pick at least one problem type."; return; }
    st = {mode: mode(), ts, score: 0, done: 0, miss: [], left: C.sprintSecs, t0: Date.now()};
    show("play");
    clearInterval(timer); timer = null;
    if (st.mode === "sprint") { timer = setInterval(tick, 1000); tick(); } else { $("time").textContent = "Practice"; }
    $("score").textContent = 0;
    newProblem();
  }
  function tick() { $("time").textContent = st.left + " s"; $("time").classList.toggle("low", st.left <= 20); if (st.left <= 0) return finish(); st.left--; }

  function newProblem() {
    const t = R.pick(st.ts);
    let p; for (let k = 0; k < 400 && !p; k++) p = t.gen(R);
    st.p = p; st.i = 0; st.right = 0; st.fb = false; st.pt0 = Date.now();
    $("ptitle").textContent = p.title;
    $("story").innerHTML = p.story;
    $("src").textContent = p.src ? "Source: " + p.src : "";
    $("log").innerHTML = "";
    drawPart();
  }
  function drawPart() {
    const p = st.p, part = p.parts[st.i];
    st.fb = false;
    const n = p.parts.length > 1 ? `<span class="pn">Part ${st.i + 1} of ${p.parts.length}</span>` : "";
    if (part.kind === "num") {
      $("area").innerHTML = `${n}<p class="pq">${part.q}</p><form class="ans" autocomplete="off"><input id="inp" inputmode="decimal" aria-label="Your answer" placeholder="${esc(part.ph || "Your answer")}"><button type="submit" id="go">Check</button></form><p class="hint">Numbers, decimals or fractions (e.g. 2/3) all work.</p><div id="fb"></div>`;
      setTimeout(() => $("inp") && $("inp").focus(), 30);
    } else {
      const order = part.order || (part.order = R.shuf(part.options.map((o, k) => k)));
      $("area").innerHTML = `${n}<p class="pq">${part.q}</p><div class="opts">${order.map((k, i) => `<button class="opt" data-i="${i}"><span class="k">${i + 1}</span><span>${part.options[k]}</span></button>`).join("")}</div><div id="fb"></div>`;
    }
  }
  function submit(i) {
    if (st.fb) return next();
    const part = st.p.parts[st.i];
    let ok, given;
    if (part.kind === "num") {
      const x = parse($("inp").value);
      if (isNaN(x)) { $("fb").innerHTML = `<p class="warn">Type a number first.</p>`; return; }
      ok = close(x, part.ans, part.tol); given = R.fmt(x);
      $("inp").disabled = true; $("go").disabled = true;
    } else {
      if (i === undefined) return;
      const k = part.order[i]; ok = k === part.correct; given = part.options[k];
      const btns = document.querySelectorAll(".opt");
      btns[i].classList.add(ok ? "ok" : "bad");
      btns[part.order.indexOf(part.correct)].classList.add("ok");
      btns.forEach(b => b.disabled = true);
    }
    const right = part.kind === "num" ? R.fmt(part.ans) + (part.unit ? " " + part.unit : "") : part.options[part.correct];
    if (ok) { st.score++; st.right++; } else st.miss.push({title: st.p.title, q: part.q, ans: right, src: part.src || st.p.src});
    $("score").textContent = st.score;
    $("fb").innerHTML = `<div class="fb ${ok ? "good" : "nope"}"><b>${ok ? "Correct" : "Not quite"}</b>${ok ? "" : `<span>Answer: ${right}</span>`}${part.explain ? `<span class="ex">${part.explain}</span>` : ""}<button id="nx">Next (Enter)</button></div>`;
    $("log").insertAdjacentHTML("beforeend", `<li class="${ok ? "good" : "nope"}">Part ${st.i + 1}: ${ok ? "✓" : "✗"}</li>`);
    st.fb = true;
    if (C.autoNext && st.mode === "sprint") setTimeout(() => st.fb && next(), ok ? 500 : 1600);
  }
  function next() {
    if (!st.fb) return;
    st.i++;
    if (st.i < st.p.parts.length) return drawPart();
    st.done++;
    if (st.p.parts.length > 1) {
      const secs = Math.round((Date.now() - st.pt0) / 1000);
      $("area").innerHTML = `<div class="sum"><b>${st.right} of ${st.p.parts.length} parts right</b><span>Time: ${Math.floor(secs / 60)} min ${secs % 60} s</span><button id="np">Next problem (Enter)</button></div>`;
      st.fb = "sum";
    } else newProblem();
  }
  function onClick(e) {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.i !== undefined) submit(+b.dataset.i);
    else if (b.id === "nx") next();
    else if (b.id === "np") newProblem();
  }
  function onKey(e) {
    if ($("play").style.display !== "block") { if (e.key === "Enter" && $("end").style.display === "block") start(); return; }
    if (e.key === "Enter") {
      if (st.fb === "sum") { e.preventDefault(); return newProblem(); }
      if (st.fb) { e.preventDefault(); return next(); }
      return;
    }
    const part = st.p && st.p.parts[st.i];
    if (part && part.kind === "mc" && !st.fb && /^[1-6]$/.test(e.key) && +e.key <= part.options.length) submit(+e.key - 1);
  }
  function finish() {
    clearInterval(timer); timer = null; show("end");
    const tot = st.score + st.miss.length;
    $("final").textContent = `${st.score} of ${tot} parts correct`;
    window.hqNote && hqNote({game: C.id, score: st.score, parts: tot, mode: st.mode, misses: st.miss.slice(0, 20).map(m => m.title + " | " + String(m.q).replace(/<[^>]+>/g, "").slice(0, 80))});
    const b = store.get(bestKey()) || 0;
    if (st.mode !== "sprint") $("best2").textContent = `Practice session: ${st.done} problems finished.`;
    else if (st.score > b) { store.set(bestKey(), st.score); $("best2").textContent = `New best sprint (previous ${b}).`; } else $("best2").textContent = `Best sprint: ${b}`;
    $("miss").innerHTML = st.miss.length ? `<p class="mh">Got wrong (${st.miss.length}). Redo each on paper:</p>` + st.miss.map(m => `<div><b>${esc(m.title)}</b>${m.q}<br>Answer: ${m.ans}<br><small>${esc(m.src || "")}</small></div>`).join("") : "<p>No mistakes.</p>";
    $("time").textContent = "–";
  }
  return {init, R};
})();
