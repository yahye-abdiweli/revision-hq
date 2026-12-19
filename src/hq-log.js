/* Revision HQ study-time logger.
   Counts active time on this page (visible, and some input in the last 2 minutes),
   shows it in a small badge, and saves one session document to the HQ database. */
(function () {
  const IDLE = 120000;
  const start = Date.now();
  const id = "s" + start + Math.random().toString(36).slice(2, 6);
  const day = d => { const x = new Date(d); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
  const path = location.pathname.split("/").filter(Boolean).slice(-2).join("/");
  let active = 0, last = Date.now(), lastTick = Date.now(), extra = {}, db = null, savedMins = -1, today = 0;

  for (const e of ["keydown", "pointerdown", "wheel", "input", "touchstart"]) addEventListener(e, () => { last = Date.now(); }, {passive: true, capture: true});

  const badge = document.createElement("a");
  badge.href = (path.includes("/") ? "../" : "") + "index.html#study";
  badge.title = "Study time logged to Revision HQ";
  badge.style.cssText = "position:fixed;right:10px;bottom:10px;z-index:9999;background:#fff;color:#111;border:1px solid #111;padding:4px 9px;font:600 13px/1.3 -apple-system,Segoe UI,Arial,sans-serif;text-decoration:none;border-radius:3px;opacity:.92";
  const draw = () => {
    const m = Math.floor(active / 60000);
    badge.textContent = `⏱ ${m} min${db ? ` · today ${Math.round(today + active / 60000)} min` : " (not saving)"}`;
  };
  addEventListener("DOMContentLoaded", () => { document.body.appendChild(badge); draw(); });
  if (document.body) { document.body.appendChild(badge); draw(); }

  setInterval(() => {
    const now = Date.now();
    if (document.visibilityState === "visible" && now - last < IDLE) active += now - lastTick;
    lastTick = now; draw();
  }, 5000);

  async function save() {
    if (!db) return;
    const mins = Math.round(active / 6000) / 10;
    if (mins < 1 || (mins === savedMins && !extra._dirty)) return;
    savedMins = mins; delete extra._dirty;
    try {
      await db.doc("sessions/" + id).set(Object.assign({page: document.title, path, date: day(start), start, end: Date.now(), mins}, extra));
    } catch (e) {}
  }
  window.hqNote = o => { Object.assign(extra, o, {_dirty: true}); save(); };
  setInterval(save, 60000);
  addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") save(); });
  addEventListener("pagehide", save);

  (async () => {
    try {
      if (!window.claude || !claude.use) return;
      const d = await claude.use("db");
      if (!d) return;
      db = d;
      const snap = await db.collection("sessions").where("date", "==", day(start)).get();
      today = snap.docs.filter(s => s.id !== id).reduce((t, s) => t + (s.data().mins || 0), 0);
      draw();
    } catch (e) {}
  })();
})();
