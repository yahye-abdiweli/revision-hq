/* Shared helpers for the problem generators */
const H = (() => {
  const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
  // nice string for a number: integers with commas, simple fractions as a/b, else 2-4 dp
  function f(x) {
    if (!isFinite(x)) return String(x);
    if (Math.abs(x - Math.round(x)) < 1e-9) return Math.round(x).toLocaleString("en-GB");
    for (let d = 2; d <= 20; d++) { const n = x * d; if (Math.abs(n - Math.round(n)) < 1e-9) { const k = gcd(Math.round(n), d); return `${Math.round(n) / k}/${d / k}`; } }
    return (Math.round(x * 100) / 100).toLocaleString("en-GB", {maximumFractionDigits: 2});
  }
  // decimal display (for money-like values that are not whole)
  const d = x => (Math.abs(x - Math.round(x)) < 1e-9) ? Math.round(x).toLocaleString("en-GB") : (Math.round(x * 100) / 100).toLocaleString("en-GB", {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const fr = ([n, dd]) => `${n}/${dd}`;
  const val = ([n, dd]) => n / dd;
  const num = (q, ans, explain, extra = {}) => Object.assign({kind: "num", q, ans, explain}, extra);
  const mc = (q, options, correct, explain, extra = {}) => Object.assign({kind: "mc", q, options, correct, explain}, extra);
  const table = (head, rows) => `<table class="tb"><tr>${head.map(h => `<th>${h}</th>`).join("")}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>`;
  return {f, d, fr, val, num, mc, table, gcd};
})();
