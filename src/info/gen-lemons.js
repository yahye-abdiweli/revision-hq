/* Lemons Lab: L1 p.16–22 (used cars), L1 p.25–29 (insurance); Problem Set 3 */
const LEMONS = (() => {
  const {f, fr, val, num, mc} = H;
  const QS = [[1,4],[1,3],[2,5],[1,2],[3,5],[2,3],[3,4],[4,5],[5,6]];

  function cars(R) {
    const k = 500;
    const bL = R.int(4, 12) * k, sL = bL - R.int(1, 4) * k;
    const sH = bL + R.int(2, 10) * k, bH = sH + R.int(2, 8) * k;
    if (sL <= 0) return null;
    const qq = R.pick(QS), q = val(qq);
    const EV = (1 - q) * bL + q * bH;
    if (Math.abs(EV - Math.round(EV)) > 1e-9) return null;
    const qs = (sH - bL) / (bH - bL);
    if (Math.abs(EV - sH) < 1) return null;
    const trades = EV >= sH;
    return {
      title: "Used cars, two qualities",
      src: "L1 p.16–20; Problem Set 3 (lemons) P1",
      story: `A fraction <b>q = ${fr(qq)}</b> of used cars are high quality. Sellers will sell high-quality cars for <b>${f(sH)}</b> and low-quality cars for <b>${f(sL)}</b>. Buyers value high-quality cars at <b>${f(bH)}</b> and low-quality cars at <b>${f(bL)}</b>. Sellers know their car's quality but buyers don't, so buyers pay the expected value of a car to them.`,
      parts: [
        mc("With <b>full information</b>, what happens?", [
          `Two separate markets: high-quality cars sell for ${f(sH)}–${f(bH)} and low-quality cars for ${f(sL)}–${f(bL)}`,
          `One market where every car sells at the expected value`,
          `Only low-quality cars trade`,
          `No cars trade`], 0,
          `If quality is known, each type trades in its own market at a price between the seller's and the buyer's value. (L1 p.17)`),
        num("If every car were offered, how much would a buyer pay? (EV = (1 − q)·b<sub>L</sub> + q·b<sub>H</sub>)", EV,
          `EV = (1 − ${fr(qq)})·${f(bL)} + ${fr(qq)}·${f(bH)} = ${f(EV)}. (L1 p.20)`),
        mc(`At a price of ${f(EV)}, will owners of high-quality cars sell?`, ["Yes", "No"], trades ? 0 : 1,
          `They need at least ${f(sH)}. Since ${f(EV)} ${trades ? "≥" : "<"} ${f(sH)}, ${trades ? "they sell" : "they hold on to their cars"}.`),
        mc("What is the market outcome?", [
          `Both qualities trade at ${f(EV)}`,
          `Only low-quality cars trade, at a price between ${f(sL)} and ${f(bL)}`,
          `Only high-quality cars trade`,
          `No cars trade`], trades ? 0 : 1,
          trades ? `The expected value covers what high-quality sellers want, so every car sells at the pooled price. (Problem Set 3 answers, P1.3)`
                 : `Buyers know that only lemons are left, so they will pay at most ${f(bL)}. The lemons problem: low-quality cars drive out high-quality ones. (L1 p.18–19)`),
        num("What is the <b>lowest q</b> at which high-quality cars still trade? (A fraction is fine.)", qs,
          `Set b<sub>L</sub> + q(b<sub>H</sub> − b<sub>L</sub>) ≥ s<sub>H</sub>, so q* = (${f(sH)} − ${f(bL)})/(${f(bH)} − ${f(bL)}) = ${f(qs)}. (L1 p.20)`)
      ]
    };
  }

  function unravel(R) {
    const m = R.pick([0.1, 0.2, 0.25, 0.5]);
    const lo = R.int(2, 10) * 1000;
    const vbar = (1 + m) * lo / (1 - m);
    const hi = Math.ceil((vbar * R.pick([1.2, 1.4, 1.6, 2])) / 1000) * 1000;
    if (hi <= vbar + 500) return null;
    const ev1 = (1 + m) * (lo + hi) / 2;
    if (ev1 >= hi) return null;
    const ev2 = (1 + m) * (lo + ev1) / 2;
    if ([vbar, ev1, ev2].some(x => Math.abs(x * 100 - Math.round(x * 100)) > 1e-6)) return null;
    const pct = Math.round(m * 100);
    return {
      title: "Unravelling: a spread of qualities",
      src: "L1 p.21–22",
      story: `Sellers' values are spread evenly (uniform distribution) between <b>${f(lo)}</b> and <b>${f(hi)}</b>. Buyers value every car <b>${pct}% more</b> than its seller does, and pay the expected value to them of the cars on offer.`,
      parts: [
        num("If every car is offered, how much will a buyer pay?", ev1,
          `EV = 0.5·(${1 + m}·${f(lo)} + ${1 + m}·${f(hi)}) = ${f(ev1)}. (L1 p.21)`),
        num(`Sellers who value their car above ${f(ev1)} pull out. How much will a buyer pay now?`, ev2,
          `The most valuable car left is worth ${f(ev1)} to its seller, so EV = 0.5·(${1 + m}·${f(lo)} + ${1 + m}·${f(ev1)}) = ${f(ev2)}. (L1 p.21)`),
        num("Where does the unravelling stop? Find v̄, the highest seller value still on the market.", vbar,
          `Solve 0.5·(${1 + m}·${f(lo)} + ${1 + m}·v̄) = v̄, which gives v̄ = ${1 + m}·${f(lo)}/${+(1 - m).toFixed(2)} = ${f(vbar)}. (L1 p.22)`),
        mc("Which cars are driven out of the market?", [
          `Every car its seller values above ${f(vbar)}`,
          `Every car its seller values below ${f(vbar)}`,
          "None, because buyers value every car more than its seller does",
          `Every car its seller values above ${f(ev1)}, and no others`], 0,
          `Even though every trade would create gains, the best cars drop out until v̄ = ${f(vbar)}. That is adverse selection. (L1 p.22–23)`)
      ]
    };
  }

  function insureAS(R) {
    const loss = R.pick([1000, 2000, 5000, 10000]);
    const pL = R.pick([0.02, 0.05, 0.1]), pH = pL + R.pick([0.05, 0.1, 0.15, 0.2]);
    const hh = R.pick([[1,2],[1,4],[1,5],[2,5],[3,4]]), h = val(hh);
    const pbar = h * pH + (1 - h) * pL, prem = pbar * loss, prem2 = pH * loss;
    if (Math.abs(prem * 100 - Math.round(prem * 100)) > 1e-6) return null;
    return {
      title: "Insurance: adverse selection",
      src: "L1 p.25–26; L3 p.10 (reduced lottery)",
      story: `A fraction <b>${fr(hh)}</b> of people are high-risk and face a cost of <b>${f(loss)}</b> with probability <b>${pH.toFixed(2)}</b>. The rest are low-risk and face the same cost with probability <b>${pL.toFixed(2)}</b>. The insurer can't tell them apart and charges a premium equal to the expected payout.`,
      parts: [
        num("What is the probability that a randomly chosen person faces the cost?", pbar,
          `${fr(hh)}·${pH.toFixed(2)} + ${fr([hh[1] - hh[0], hh[1]])}·${pL.toFixed(2)} = ${(+pbar.toFixed(4))}. (L1 p.25)`),
        num("What is the pooled premium (the expected payout)?", prem, `${(+pbar.toFixed(4))} × ${f(loss)} = ${f(prem)}. (L1 p.25)`),
        mc(`At a premium of ${f(prem)}, who buys insurance?`, ["Only high-risk types", "Only low-risk types", "Both types", "Nobody"], 0,
          `A low-risk person's expected cost uninsured is ${pL.toFixed(2)}·${f(loss)} = ${f(pL * loss)}, which is less than ${f(prem)}, so they don't buy. A high-risk person's is ${f(pH * loss)}, which is more than ${f(prem)}, so they buy. (L1 p.26)`),
        num("Once the insurer realises only high-risk types buy, what premium equals the expected payout?", prem2,
          `${pH.toFixed(2)} × ${f(loss)} = ${f(prem2)}. Low-risk people can't buy reasonably priced insurance, so the market fails. (L1 p.26)`)
      ]
    };
  }

  function insureMH(R) {
    const loss = R.pick([1000, 2000, 5000, 10000]);
    const p = R.pick([0.1, 0.2, 0.25]), pc = R.pick([0.01, 0.02, 0.05]);
    const save = (p - pc) * loss;
    const k = Math.round(save * R.pick([0.3, 0.5, 0.6]) / 10) * 10;
    if (k <= 0 || k >= save) return null;
    const prem = pc * loss, profit = prem - p * loss;
    return {
      title: "Insurance: moral hazard",
      src: "L1 p.27–29",
      story: `Everyone faces a cost of <b>${f(loss)}</b> with probability <b>${p}</b>. Paying <b>${f(k)}</b> for care cuts that probability to <b>${pc}</b>. The insurer can't see whether care was paid for, so the policy can't depend on it.`,
      parts: [
        mc("With <b>no insurance</b>, does a person pay for care?", ["Yes", "No"], 0,
          `Without care the expected cost is ${p}·${f(loss)} = ${f(p * loss)}. With care it is ${pc}·${f(loss)} + ${f(k)} = ${f(pc * loss + k)}. Care is cheaper, so they pay for it.`),
        num("The insurer prices full cover assuming people take care. What is the premium?", prem, `${pc} × ${f(loss)} = ${f(prem)}. (L1 p.28)`),
        mc("Once fully insured, does the person pay for care?", ["No", "Yes"], 0,
          `Insured, their cost is ${f(prem)} without care and ${f(prem + k)} with care. Full cover takes away any reason to take care. (L1 p.29)`),
        num("What is the insurer's expected profit per policy?", profit, `${f(prem)} − ${p}·${f(loss)} = ${f(profit)}. (L1 p.29)`),
        mc("What do insurers do about this?", [
          "Use deductibles, so the insured bears some of the risk and full insurance is never offered",
          "Offer full insurance at a lower price",
          "Make insurance compulsory",
          "Use warranties"], 0,
          "Because care can't be observed, insurers ration cover with deductibles. (L1 p.29–30)")
      ]
    };
  }

  return [
    {id: "cars", label: "Used cars (two qualities)", gen: cars},
    {id: "unravel", label: "Unravelling (uniform values)", gen: unravel},
    {id: "insAS", label: "Insurance: adverse selection", gen: insureAS},
    {id: "insMH", label: "Insurance: moral hazard", gen: insureMH}
  ];
})();
