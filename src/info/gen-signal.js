/* Signal Ladder: L2 p.7–15 (Spence signalling); Problem Set 4 */
const SIGNAL = (() => {
  const {f, fr, val, num, mc} = H;
  const BS = [[1,4],[1,3],[2,5],[1,2],[3,5],[2,3],[3,4]];

  function spence(R) {
    const k = 1000;
    const aL = R.int(15, 60) * k, aH = aL + R.int(2, 12) * 5 * k;
    const D = aH - aL;
    const cH = R.pick([2, 3, 4, 5, 6, 8, 10]) * k, cL = cH * R.pick([1.5, 2, 2.5]);
    if (cL % 500) return null;
    const lo = D / cL, hi = D / cH;
    const bb = R.pick(BS), b = val(bb), w = (1 - b) * aL + b * aH;
    if (Math.abs(w - Math.round(w)) > 1e-9) return null;
    const tests = [lo * 0.6, (lo + hi) / 2, hi * 1.3].map(x => Math.round(x * 2) / 2).filter(x => x > 0);
    const e = R.pick(tests);
    const who = e < lo ? 1 : e <= hi ? 0 : 2;
    const minSpend = cH * lo;
    return {
      title: "Education as a signal",
      src: "L2 p.8–14; Problem Set 4 P1",
      story: `A fraction <b>b = ${fr(bb)}</b> of workers are high-ability, with marginal product <b>a<sub>h</sub> = ${f(aH)}</b>. The rest are low-ability, with <b>a<sub>ℓ</sub> = ${f(aL)}</b>. Each unit of education costs high-ability workers <b>c<sub>h</sub> = ${f(cH)}</b> and low-ability workers <b>c<sub>ℓ</sub> = ${f(cL)}</b>. Education doesn't change productivity. Firms pay a<sub>h</sub> to anyone with e ≥ e* and a<sub>ℓ</sub> otherwise.`,
      parts: [
        num("If firms can't tell the types apart and there's no signal, what is the pooling wage?", w,
          `w = (1 − b)a<sub>ℓ</sub> + b·a<sub>h</sub> = ${fr([bb[1] - bb[0], bb[1]])}·${f(aL)} + ${fr(bb)}·${f(aH)} = ${f(w)}. (L2 p.8)`),
        num("What is the <b>lowest</b> e* that low-ability workers won't meet?", lo,
          `Low-ability workers are just indifferent when c<sub>ℓ</sub>e* = a<sub>h</sub> − a<sub>ℓ</sub>, so e* > ${f(D)}/${f(cL)} = ${f(lo)}. (L2 p.10, 13)`),
        num("What is the <b>highest</b> e* that high-ability workers will still meet?", hi,
          `High-ability workers meet it while c<sub>h</sub>e* < a<sub>h</sub> − a<sub>ℓ</sub>, so e* < ${f(D)}/${f(cH)} = ${f(hi)}. (L2 p.10, 13)`),
        mc(`The firm sets e* = ${f(e)}. Who gets the education?`, ["Only high-ability workers (separating)", "Both types", "Neither type"], who,
          `The separating range is ${f(lo)} < e* < ${f(hi)}. ${who === 0 ? "This e* is inside it." : who === 1 ? "This e* is too low, so low-ability workers find it worth getting too." : "This e* is too high, so even high-ability workers won't pay for it."} (Problem Set 4 P1.3)`),
        num("At the lowest separating e*, how much does each high-ability worker spend on education?", minSpend,
          `c<sub>h</sub>·e* = ${f(cH)} × ${f(lo)} = ${f(minSpend)}.`),
        mc("Does this signalling equilibrium improve efficiency?", [
          "No. Output is the same and education is costly, so efficiency falls even though information improves",
          "Yes. Education raises workers' productivity",
          "Yes. Firms can now pay everyone the pooling wage",
          "No. Low-ability workers end up earning more than high-ability workers"], 0,
          "Education here is only a signal. Total output is unchanged, so its cost is a pure loss: better information doesn't have to mean better efficiency. (L2 p.14)")
      ]
    };
  }

  function threshold(R) {
    const wl = R.int(20, 60) * 1000, wh = wl + R.int(4, 16) * 10000;
    const cH = R.pick([2, 4, 5, 6, 8]) * 1000, cL = cH + R.pick([2, 4, 5]) * 1000;
    const D = wh - wl, lo = D / cL, hi = D / cH;
    const e = R.pick([Math.floor(lo * 0.7), Math.round((lo + hi) / 2), Math.ceil(hi * 1.25)]);
    if (e <= 0) return null;
    const nH = wh - cH * e, nL = wh - cL * e;
    const H_ = nH >= wl, L_ = nL >= wl;
    const who = H_ && L_ ? 1 : H_ ? 0 : 2;
    return {
      title: "Who meets the threshold?",
      src: "Problem Set 4 P1; L2 p.10–13",
      story: `An employer pays <b>${f(wl)}</b> to anyone with education y below y* and <b>${f(wh)}</b> to anyone with y ≥ y*. Education costs high-ability workers <b>${f(cH)}y</b> and low-ability workers <b>${f(cL)}y</b>. The threshold is set at <b>y* = ${e}</b>.`,
      parts: [
        num("What is a high-ability worker's net pay if they meet y*?", nH, `${f(wh)} − ${f(cH)}×${e} = ${f(nH)}, compared with ${f(wl)} if they don't.`),
        num("What is a low-ability worker's net pay if they meet y*?", nL, `${f(wh)} − ${f(cL)}×${e} = ${f(nL)}, compared with ${f(wl)} if they don't.`),
        mc("Who meets the threshold?", ["Only high-ability workers", "Both types", "Neither type"], who,
          `High-ability: ${f(nH)} ${H_ ? "≥" : "<"} ${f(wl)}. Low-ability: ${f(nL)} ${L_ ? "≥" : "<"} ${f(wl)}.`),
        num("What is the <b>lowest</b> y* that only high-ability workers meet?", lo, `(${f(wh)} − ${f(wl)})/${f(cL)} = ${f(lo)}. (Problem Set 4 P1.2)`),
        num("What is the <b>highest</b> y* that high-ability workers will still meet?", hi, `(${f(wh)} − ${f(wl)})/${f(cH)} = ${f(hi)}. (Problem Set 4 P1.1)`)
      ]
    };
  }

  function career(R) {
    const T = R.pick([4, 5, 8, 10]);
    const aL = R.int(10, 30) * 1000, aH = aL + R.int(5, 25) * 500;
    const cH = R.pick([5000, 10000, 12500, 15000, 20000]), cL = cH * 2;
    const B = T * (aH - aL), lo = B / cL, hi = B / cH;
    if (lo < 0.5) return null;
    const w = (aH + aL) / 2;
    return {
      title: "Signalling over a career",
      src: "Problem Set 4 P3; L2 p.8–13",
      story: `Equal numbers of high- and low-ability workers apply. A high-ability worker adds <b>${f(aH)}</b> a year to revenue and a low-ability worker adds <b>${f(aL)}</b>. Everyone stays <b>${T} years</b>. A year of education costs high-ability workers <b>${f(cH)}</b> and low-ability workers <b>${f(cL)}</b>.`,
      parts: [
        num("Under competition with types known, what does a high-ability worker earn per year?", aH, "Wages equal marginal product. (L2 p.8)"),
        num("If the firm can't tell types apart, what annual wage does it offer?", w, `It pays the expected marginal product: 0.5·${f(aL)} + 0.5·${f(aH)} = ${f(w)}. (L2 p.8)`),
        num("Over a career, how much extra does a worker get from being paid as high-ability?", B, `${T} × (${f(aH)} − ${f(aL)}) = ${f(B)}.`),
        num("What is the minimum years of education that separates the types?", lo, `Low-ability workers must not find it worth it: y* > ${f(B)}/${f(cL)} = ${f(lo)}.`),
        num("What is the maximum years of education that still separates the types?", hi, `High-ability workers must still find it worth it: y* < ${f(B)}/${f(cH)} = ${f(hi)}.`)
      ]
    };
  }

  return [
    {id: "spence", label: "Spence model (a, c, b)", gen: spence},
    {id: "thresh", label: "Wage thresholds y* (PS4 style)", gen: threshold},
    {id: "career", label: "Career-length signalling", gen: career}
  ];
})();
