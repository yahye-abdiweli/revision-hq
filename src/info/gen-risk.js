/* Risk Casino: L3 p.7–28; Problem Set 6 */
const RISK = (() => {
  const {f, d, fr, val, num, mc, table} = H;
  const U = {
    sqrt: {name: "u(x) = √x", u: Math.sqrt, inv: y => y * y, att: 0, src: "L3 p.21"},
    cube: {name: "u(x) = x<sup>1/3</sup>", u: Math.cbrt, inv: y => y ** 3, att: 0, src: "L3 p.21, 27"},
    lin: {name: "u(x) = x", u: x => x, inv: y => y, att: 1, src: "L3 p.23"},
    sq: {name: "u(x) = x²", u: x => x * x, inv: Math.sqrt, att: 2, src: "L3 p.25"},
    ln: {name: "u(x) = ln x", u: Math.log, inv: Math.exp, att: 0, src: "L3 p.21"}
  };
  const ATT = ["Risk averse (u'' < 0)", "Risk neutral (u'' = 0)", "Risk loving (u'' > 0)"];
  const PROBS = [[[1,2],[1,2]], [[1,4],[3,4]], [[3,4],[1,4]], [[1,5],[4,5]], [[2,5],[3,5]], [[1,10],[9,10]], [[1,3],[2,3]]];

  function lottery(R) {
    const key = R.pick(["sqrt", "sqrt", "lin", "sq", "ln", "cube"]);
    const uu = U[key];
    let xs;
    if (key === "sqrt") { const a = R.int(1, 9), b = R.int(a + 1, 15); xs = [a * a * 100, b * b * 100]; }
    else if (key === "cube") { const a = R.int(1, 5), b = R.int(a + 1, 9); xs = [a ** 3 * 1000, b ** 3 * 1000]; }
    else if (key === "sq") { xs = [R.int(1, 9) * 10, R.int(10, 30) * 10]; }
    else { xs = [R.int(1, 10) * 100, R.int(11, 40) * 100]; }
    if (xs[0] === xs[1]) return null;
    const pp = R.pick(PROBS), p = pp.map(val);
    const EV = p[0] * xs[0] + p[1] * xs[1];
    const EU = p[0] * uu.u(xs[0]) + p[1] * uu.u(xs[1]);
    const CE = uu.inv(EU);
    const tol = 0.002;
    const pref = uu.att === 0 ? 0 : uu.att === 1 ? 2 : 1;
    return {
      title: "Lottery: EV, EU, CE",
      src: `L3 p.11–25; Problem Set 6 P1, P4`,
      story: `A lottery pays <b>${f(xs[0])}</b> with probability <b>${fr(pp[0])}</b> and <b>${f(xs[1])}</b> with probability <b>${fr(pp[1])}</b>. The person's utility is <b>${uu.name}</b>.`,
      parts: [
        num("What is the expected value E(X)?", EV, `${fr(pp[0])}·${f(xs[0])} + ${fr(pp[1])}·${f(xs[1])} = ${d(EV)}. (L3 p.11)`),
        num("What is the expected utility E(U)? (Give up to 2 decimal places.)", EU,
          `${fr(pp[0])}·u(${f(xs[0])}) + ${fr(pp[1])}·u(${f(xs[1])}) = ${d(EU)}. (L3 p.19)`, {tol}),
        num("What is the certainty equivalent (the sure amount with the same utility)?", CE,
          `Solve u(CE) = ${d(EU)}, which gives CE = ${d(CE)}. (Problem Set 6 P4)`, {tol: 0.01}),
        mc("What is this person's risk attitude?", ATT, uu.att, `${uu.name}: ${ATT[uu.att]}. (${uu.src})`),
        mc(`Offered ${d(EV)} for sure or the lottery, what do they choose?`, ["The sure amount", "The lottery", "They are indifferent"], pref,
          `CE = ${d(CE)} ${CE < EV - 0.005 ? "<" : CE > EV + 0.005 ? ">" : "="} EV = ${d(EV)}. ${["A risk-averse person prefers the sure amount.", "A risk-neutral person is indifferent.", "A risk-loving person prefers the gamble."][uu.att]} (L3 p.21–25)`)
      ]
    };
  }

  function insurance(R) {
    const key = R.pick(["sqrt", "sqrt", "cube"]);
    const uu = U[key];
    let W, Wl;
    if (key === "sqrt") { const a = R.int(5, 15), b = R.int(1, a - 1); W = (100 * a) ** 2; Wl = (100 * b) ** 2; }
    else { const a = R.int(4, 10), b = R.int(0, a - 1); W = (10 * a) ** 3; Wl = (10 * b) ** 3; }
    const loss = W - Wl;
    const p = R.pick([0.1, 0.2, 0.25, 0.5]);
    const EU = (1 - p) * uu.u(W) + p * uu.u(Wl);
    const CE = uu.inv(EU), y = W - CE, EL = p * loss;
    return {
      title: "How much would they pay for insurance?",
      src: "L3 p.27–28; Problem Set 6 P2",
      story: `A person with wealth <b>${f(W)}</b> has a <b>${p * 100}%</b> chance of losing <b>${f(loss)}</b>. Their utility is <b>${uu.name}</b>.`,
      parts: [
        num("What is their expected utility?", EU, `${1 - p}·u(${f(W)}) + ${p}·u(${f(Wl)}) = ${d(EU)}. (L3 p.27)`),
        num("What premium equals the expected payout (the expected loss)?", EL, `${p} × ${f(loss)} = ${d(EL)}.`),
        num("What is the most they would pay to avoid the gamble (the risk premium on L3 p.28)?", y,
          `Solve u(${f(W)} − y) = ${d(EU)}: ${f(W)} − y = ${d(CE)}, so y = ${d(y)}. (L3 p.27–28)`),
        num("How much more than the expected loss is that?", y - EL, `${d(y)} − ${d(EL)} = ${d(y - EL)}. A risk-averse person will pay extra to get rid of risk. (Problem Set 6 P2)`),
        (() => { const hiP = R.pick([true, false]); const price = hiP ? y * 1.15 : EL + (y - EL) * 0.5;
          return mc(`Would they buy full insurance priced at ${d(price)}?`, ["Yes", "No"], hiP ? 1 : 0,
          `${hiP ? "No" : "Yes"}: ${d(price)} is ${hiP ? "above" : "below"} their maximum of ${d(y)}. ${hiP ? "They won't pay more than the risk premium." : "The insurer and the risk-averse person both gain from the trade."} (L3 p.28)`); })()
      ]
    };
  }

  function compound(R) {
    const loss = R.pick([1000, 500, 2000]);
    const qq = R.pick([[1,2],[1,4],[1,3],[2,5],[3,4]]), q = val(qq);
    const a = R.pick([0.05, 0.1, 0.2]), b = a + R.pick([0.1, 0.2, 0.3]);
    const p = q * a + (1 - q) * b;
    if (Math.abs(p * 1000 - Math.round(p * 1000)) > 1e-6) return null;
    return {
      title: "Compound lottery",
      src: "L3 p.8–10, 14",
      story: `With probability <b>${fr(qq)}</b> you face lottery L<sub>1</sub>, which has a loss of ${f(loss)} with probability <b>${a}</b>. Otherwise you face L<sub>2</sub>, with a loss of ${f(loss)} with probability <b>${b}</b>.`,
      parts: [
        num("In the reduced lottery, what is the probability of the loss?", p,
          `p = ${fr(qq)}·${a} + ${fr([qq[1] - qq[0], qq[1]])}·${b} = ${+p.toFixed(4)}. (L3 p.8, 10)`),
        num("What is the expected loss?", p * loss, `${+p.toFixed(4)} × ${f(loss)} = ${d(p * loss)}. (L3 p.14)`),
        mc("Why do the reduced lottery's probabilities sum to 1?", [
          "Each lottery's probabilities sum to 1, and so do the weights q_k",
          "Because the outcomes are mutually exclusive in L1 only",
          "Because the expected value is linear",
          "They don't. They sum to q1 + q2"], 0,
          "Σ<sub>i</sub>p<sub>i</sub> = Σ<sub>k</sub>q<sub>k</sub>Σ<sub>i</sub>p<sup>k</sup><sub>i</sub> = Σ<sub>k</sub>q<sub>k</sub> = 1. (L3 p.9)")
      ]
    };
  }

  function compare(R) {
    const X = R.pick([100, 400, 900, 1600, 2500]);
    const dd = X / 2;
    const key = R.pick(["sqrt", "lin", "sq"]);
    const uu = U[key];
    const L = [{n: "A", t: `${f(X)} for sure`, eu: uu.u(X)},
      {n: "B", t: `${f(2 * X)} or 0, 50–50`, eu: 0.5 * uu.u(2 * X) + 0.5 * uu.u(0)},
      {n: "C", t: `${f(X + dd)} or ${f(X - dd)}, 50–50`, eu: 0.5 * uu.u(X + dd) + 0.5 * uu.u(X - dd)}];
    const best = uu.att === 1 ? 3 : L.reduce((bi, l, i) => l.eu > L[bi].eu ? i : bi, 0);
    return {
      title: "Rank three lotteries",
      src: "Problem Set 6 P1; L3 p.15–25",
      story: `Lottery A: ${L[0].t}. Lottery B: ${L[1].t}. Lottery C: ${L[2].t}. Utility: <b>${uu.name}</b>.`,
      parts: [
        num("What is the expected value of lottery C?", X, "All three have the same EV. That is the point: EV can't rank them. (L3 p.16–17)"),
        num("What is the expected utility of lottery B?", L[1].eu, `0.5·u(${f(2 * X)}) + 0.5·u(0) = ${d(L[1].eu)}.`, {tol: 0.01}),
        mc("Which lottery does this person like best?", ["A", "B", "C", "They are indifferent between all three"], best,
          `EU: A = ${d(L[0].eu)}, B = ${d(L[1].eu)}, C = ${d(L[2].eu)}. ${uu.att === 0 ? "A risk-averse person picks the least risky one." : uu.att === 1 ? "With linear utility, only the EV matters." : "A risk-lover picks the most spread."}`)
      ]
    };
  }

  return [
    {id: "lot", label: "Lottery: EV, EU, certainty equivalent", gen: lottery},
    {id: "ins", label: "Insurance willingness to pay", gen: insurance},
    {id: "comp", label: "Compound lotteries", gen: compound},
    {id: "cmp", label: "Rank lotteries A/B/C", gen: compare}
  ];
})();
