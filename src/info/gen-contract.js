/* Contract Lab: L2 p.16–23; L4–L5 (first best); L6–L7 p.4–23 (moral hazard); Problem Sets 5, 7, 8 */
const CONTRACT = (() => {
  const {f, d, fr, val, num, mc, table} = H;
  const PP = [[[1,4],[1,2]], [[1,4],[3,4]], [[1,2],[3,4]], [[1,3],[2,3]], [[1,5],[3,5]], [[2,5],[4,5]], [[1,4],[1,2]], [[1,2],[2,3]], [[0,1],[1,2]], [[1,3],[1,2]]];
  const nice = x => Math.abs(x * 2 - Math.round(x * 2)) < 1e-9;

  function setup(R, opts = {}) {
    const [pp0, pp1] = R.pick(PP), p0 = val(pp0), p1 = val(pp1);
    const [eL, eH] = opts.e01 ? [0, 1] : R.pick([[0, 1], [0, 1], [1, 2]]);
    const a = R.int(1, 6) * (opts.sqrt ? 2 : 10);
    const ub = opts.ub0 ? 0 : R.int(opts.sqrt ? 5 : 0, opts.sqrt ? 30 : 100);
    return {p0, p1, pp0, pp1, eL, eH, a, ub, D: a * (eH - eL)};
  }
  const desc = (s, util, extra = "") => `Output is <b>q<sub>H</sub> = ${f(s.qH)}</b> or <b>q<sub>L</sub> = ${f(s.qL)}</b>. Pr(q<sub>H</sub>) is <b>p<sub>1</sub> = ${fr(s.pp1)}</b> with high effort e<sub>H</sub> = ${s.eH} and <b>p<sub>0</sub> = ${fr(s.pp0)}</b> with low effort e<sub>L</sub> = ${s.eL}. Effort costs the agent <b>c(e) = ${s.a}e</b>. The agent's utility is <b>${util}</b> minus the effort cost, and the reservation utility is <b>ū = ${s.ub}</b>. The principal is risk neutral with payoff q − t.${extra}`;

  function firstBest(R) {
    const sqrt = R.pick([true, true, false]);
    const s = setup(R, {sqrt});
    const inv = sqrt ? (u => u * u) : (u => u);
    const tH = inv(s.ub + s.a * s.eH), tL = inv(s.ub + s.a * s.eL);
    s.qL = R.int(1, 10) * (sqrt ? 200 : 20);
    s.qH = s.qL + Math.round((tH - tL) / (s.p1 - s.p0) * R.pick([0.6, 0.9, 1.3, 2]) / 10) * 10 + 10;
    const PH = s.p1 * s.qH + (1 - s.p1) * s.qL - tH, PL = s.p0 * s.qH + (1 - s.p0) * s.qL - tL;
    if (Math.abs(PH - PL) < 1) return null;
    const util = sqrt ? "u(t) = √t" : "u(t) = t";
    return {
      title: "First best: effort is observable",
      src: "L5 p.10–28; Problem Set 7",
      story: desc(s, util, " <b>Effort is observable and verifiable.</b>"),
      parts: [
        sqrt ? mc("What contract does the principal offer for high effort?", [
            "A flat wage: t<sub>H</sub> = t<sub>L</sub>, because a risk-neutral principal fully insures a risk-averse agent",
            "A bonus, so t<sub>H</sub> > t<sub>L</sub>, to give incentives",
            "t<sub>L</sub> = 0 and t<sub>H</sub> > 0",
            "The agent keeps all the output and pays a fixed fee"], 0,
            "The Kuhn–Tucker conditions give u'(t<sub>H</sub>) = u'(t<sub>L</sub>). With u'' < 0, that means t<sub>H</sub> = t<sub>L</sub>, which is full insurance. (L5 p.13–14, 26)")
          : mc("With a risk-neutral agent, which contracts for high effort are optimal?", [
            `Any (t<sub>H</sub>, t<sub>L</sub>) with p<sub>1</sub>t<sub>H</sub> + (1 − p<sub>1</sub>)t<sub>L</sub> = ū + a·e<sub>H</sub>`,
            "Only a flat wage",
            "Only t<sub>L</sub> = 0",
            "Only contracts with t<sub>H</sub> > t<sub>L</sub>"], 0,
            "With u(t) = t, λ = 1 and only the expected transfer is pinned down. The agent doesn't mind bearing risk. (L5 p.27–28)"),
        num("What transfer t* induces high effort? (For the flat wage, give the wage. With u = t, give the expected transfer.)", tH,
          `u(t*) = ū + a·e<sub>H</sub> = ${s.ub} + ${s.a}·${s.eH} = ${s.ub + s.a * s.eH}${sqrt ? `, so t* = ${s.ub + s.a * s.eH}² = ${f(tH)}` : ""}. (L5 p.15–16)`),
        num("What transfer t* induces low effort?", tL,
          `u(t*) = ū + a·e<sub>L</sub> = ${s.ub + s.a * s.eL}${sqrt ? `, so t* = ${f(tL)}` : ""}. (L5 p.22–23)`),
        num("What is the principal's expected payoff from inducing high effort?", PH,
          `p<sub>1</sub>q<sub>H</sub> + (1 − p<sub>1</sub>)q<sub>L</sub> − t* = ${d(s.p1 * s.qH + (1 - s.p1) * s.qL)} − ${f(tH)} = ${d(PH)}. (L5 p.24)`),
        num("What is the principal's expected payoff from inducing low effort?", PL,
          `p<sub>0</sub>q<sub>H</sub> + (1 − p<sub>0</sub>)q<sub>L</sub> − t* = ${d(s.p0 * s.qH + (1 - s.p0) * s.qL)} − ${f(tL)} = ${d(PL)}. (L5 p.24)`),
        mc("Which effort does the principal induce?", ["High effort", "Low effort"], PH > PL ? 0 : 1,
          `Compare the gain (p<sub>1</sub> − p<sub>0</sub>)(q<sub>H</sub> − q<sub>L</sub>) = ${d((s.p1 - s.p0) * (s.qH - s.qL))} with the extra pay t*<sub>eH</sub> − t*<sub>eL</sub> = ${d(tH - tL)}. (L5 p.25)`)
      ]
    };
  }

  function mhAverse(R) {
    const s = setup(R, {sqrt: true});
    if (s.p0 === 0) return null;
    const step = s.D / (s.p1 - s.p0);
    const uL = s.ub + s.a * s.eH - s.p1 * step, uH = uL + step;
    if (uL < 0 || !nice(uL) || !nice(uH)) return null;
    const tH = uH * uH, tL = uL * uL, Et = s.p1 * tH + (1 - s.p1) * tL;
    const tFB = (s.ub + s.a * s.eH) ** 2, tLow = (s.ub + s.a * s.eL) ** 2;
    s.qL = R.int(2, 20) * 100;
    s.qH = s.qL + Math.round((Et - tLow) / (s.p1 - s.p0) * R.pick([0.6, 0.95, 1.4, 2.2]) / 100) * 100 + 100;
    const ER1 = s.p1 * s.qH + (1 - s.p1) * s.qL, ER0 = s.p0 * s.qH + (1 - s.p0) * s.qL;
    const PSB = ER1 - Et, PL = ER0 - tLow;
    if (Math.abs(PSB - PL) < 1) return null;
    const gen = s.eL !== 0;
    return {
      title: "Moral hazard: risk-averse agent",
      src: "L6 p.13–28; L7 p.4–8; Problem Set 8 P2",
      story: desc(s, "u(t) = √t", " <b>Effort is not observable</b>, so pay can depend only on output."),
      parts: [
        mc("Which constraint makes a flat wage impossible if the principal wants high effort?", ["Incentive compatibility (IC)", "Participation (PC)", "Limited liability", "None. A flat wage works"], 0,
          "With t<sub>H</sub> = t<sub>L</sub>, IC becomes u(t) − a ≥ u(t), so a ≤ 0, which contradicts a > 0. (L6 p.16)"),
        num(`What is u(t<sub>H</sub><sup>SB</sup>)?`, uH,
          `IC binds: u(t<sub>H</sub>) − u(t<sub>L</sub>) = a(e<sub>H</sub> − e<sub>L</sub>)/(p<sub>1</sub> − p<sub>0</sub>) = ${f(step)}. PC binds: p<sub>1</sub>u(t<sub>H</sub>) + (1 − p<sub>1</sub>)u(t<sub>L</sub>) = ū + a·e<sub>H</sub> = ${s.ub + s.a * s.eH}. ${gen ? "" : "Equivalently, u(t<sub>H</sub>) = ū + (1 − p<sub>0</sub>)a/(p<sub>1</sub> − p<sub>0</sub>). "}So u(t<sub>H</sub>) = ${f(uH)}. (L6 p.22–24)`),
        num(`What is u(t<sub>L</sub><sup>SB</sup>)?`, uL, `${gen ? "u(t<sub>L</sub>) = u(t<sub>H</sub>) − " + f(step) : "u(t<sub>L</sub>) = ū − p<sub>0</sub>a/(p<sub>1</sub> − p<sub>0</sub>)"} = ${f(uL)}. (L6 p.23–24)`),
        num("What are the transfers? Give t<sub>H</sub><sup>SB</sup>.", tH, `t<sub>H</sub> = ${f(uH)}² = ${f(tH)}, and t<sub>L</sub> = ${f(uL)}² = ${f(tL)}.`),
        num("What is the expected transfer p<sub>1</sub>t<sub>H</sub> + (1 − p<sub>1</sub>)t<sub>L</sub>?", Et, `${fr(s.pp1)}·${f(tH)} + ${fr([s.pp1[1] - s.pp1[0], s.pp1[1]])}·${f(tL)} = ${d(Et)}.`),
        num("How much more is that than the first-best flat wage for high effort?", Et - tFB,
          `t<sup>FB</sup> = (ū + a·e<sub>H</sub>)² = ${f(tFB)}, so the extra cost is ${d(Et - tFB)}. That is the risk premium the agent must be paid for bearing risk. (L6 p.26–28)`),
        mc("Why is the expected transfer higher than the first best?", [
          "Incentives need t<sub>H</sub> > t<sub>L</sub>, so the risk-averse agent bears risk and must be compensated: incentives and insurance conflict",
          "The agent earns an information rent from knowing their type",
          "The participation constraint stops binding",
          "The principal is risk averse"], 0,
          "Because u is strictly concave, u(E[t]) > E[u(t)] = ū + a = u(t<sup>FB</sup>). (L6 p.26–28)"),
        num("What is the principal's expected payoff from inducing high effort under moral hazard?", PSB, `${d(ER1)} − ${d(Et)} = ${d(PSB)}.`),
        mc(`Inducing low effort costs only the flat wage ${f(tLow)} (payoff ${d(PL)}). Which effort does the principal induce?`, ["High effort", "Low effort"], PSB > PL ? 0 : 1,
          `${d(PSB)} vs ${d(PL)}. A flat wage still works for low effort because IC for low effort just needs a ≥ 0. (L6 p.25)`)
      ]
    };
  }

  function mhNeutral(R) {
    const s = setup(R, {sqrt: false});
    if (s.p0 === 0) return null;
    const step = s.D / (s.p1 - s.p0);
    const tL = s.ub + s.a * s.eH - s.p1 * step, tH = tL + step;
    if (!nice(tL) || !nice(tH)) return null;
    s.qL = 100; s.qH = 300;
    return {
      title: "Moral hazard: risk-neutral agent",
      src: "L7 p.9–17",
      story: desc(s, "u(t) = t", " <b>Effort is not observable.</b> The principal wants high effort and picks the smallest pay gap IC allows."),
      parts: [
        mc("Which multipliers come out of the Kuhn–Tucker conditions?", ["λ = 1, μ = 0", "λ > 0, μ > 0", "λ = 0, μ > 0", "λ = 0, μ = 0"], 0,
          "From (2) and (3), (1 − λ) = 0, so λ = 1 and μ = 0. PC binds, IC may be slack. (L7 p.14–15)"),
        num("What is the minimum t<sub>H</sub> − t<sub>L</sub> that IC requires?", step, `a(e<sub>H</sub> − e<sub>L</sub>)/(p<sub>1</sub> − p<sub>0</sub>) = ${f(s.D)}/${f(s.p1 - s.p0)} = ${f(step)}. (L7 p.16)`),
        num("Give t<sub>L</sub>**.", tL, `${s.eL === 0 ? "t<sub>L</sub>** = ū − p<sub>0</sub>a/(p<sub>1</sub> − p<sub>0</sub>)" : "t<sub>L</sub>** = ū + a·e<sub>H</sub> − p<sub>1</sub>·(gap)"} = ${f(tL)}. ${tL < 0 ? "It is negative: the agent pays the principal if output is low." : ""} (L7 p.17)`),
        num("Give t<sub>H</sub>**.", tH, `t<sub>H</sub>** = t<sub>L</sub>** + ${f(step)} = ${f(tH)}. (L7 p.17)`),
        num("What is the expected transfer?", s.ub + s.a * s.eH, `p<sub>1</sub>t<sub>H</sub> + (1 − p<sub>1</sub>)t<sub>L</sub> = ū + a·e<sub>H</sub> = ${s.ub + s.a * s.eH}, the same as with symmetric information. (L7 p.15)`),
        mc("Compared with symmetric information, is the principal worse off?", [
          "No. Moral hazard creates no distortion when the agent is risk neutral",
          "Yes. They must pay a risk premium",
          "Yes. They must leave the agent a rent",
          "Only if the agent is risk averse and has limited liability"], 0,
          "There's no conflict between insurance and incentives, so the expected payoff is the same. (L7 p.16)")
      ]
    };
  }

  function limited(R) {
    const s = setup(R, {sqrt: false, e01: true, ub0: true});
    if (s.p0 === 0) return null;
    const tH = s.a / (s.p1 - s.p0), Et = s.p1 * tH, rent = s.p0 * tH;
    if (!nice(tH) || !nice(Et)) return null;
    s.qL = R.int(1, 10) * 10;
    s.qH = s.qL + Math.round(Et / (s.p1 - s.p0) * R.pick([0.7, 1.1, 1.6]) / 10) * 10 + 10;
    const PH = s.p1 * s.qH + (1 - s.p1) * s.qL - Et, PL = s.p0 * s.qH + (1 - s.p0) * s.qL;
    if (Math.abs(PH - PL) < 0.5) return null;
    return {
      title: "Moral hazard with limited liability",
      src: "L7 p.18–23; Problem Set 8 P3",
      story: desc(s, "u(t) = t", " Effort is not observable, and <b>transfers must be non-negative</b> (t<sub>L</sub>, t<sub>H</sub> ≥ 0)."),
      parts: [
        num("Without limited liability, what would t<sub>L</sub>** be?", -s.p0 * tH, `ū − p<sub>0</sub>a/(p<sub>1</sub> − p<sub>0</sub>) = −${d(s.p0 * tH)} < 0, which isn't allowed. (L7 p.18)`),
        num("With limited liability, what is t<sub>L</sub>?", 0, "Case 4: t<sub>L</sub> = 0 and t<sub>H</sub> > 0. (L7 p.21)"),
        num("What is t<sub>H</sub>?", tH, `IC binds with t<sub>L</sub> = 0: t<sub>H</sub> = a/(p<sub>1</sub> − p<sub>0</sub>) = ${f(tH)}. (L7 p.22)`),
        num("What is the expected transfer?", Et, `p<sub>1</sub>t<sub>H</sub> = ${d(Et)}, which is more than a + ū = ${s.a}. (L7 p.23)`),
        num("How much rent does the agent get (payoff above ū)?", rent, `p<sub>1</sub>t<sub>H</sub> − a = p<sub>0</sub>a/(p<sub>1</sub> − p<sub>0</sub>) = ${d(rent)}. (L7 p.22–23)`),
        mc("Which constraints bind?", ["IC and t<sub>L</sub> ≥ 0. PC is slack (λ = 0)", "PC and IC", "PC only (λ = 1, μ = 0)", "PC and t<sub>H</sub> ≥ 0"], 0,
          "μ = p<sub>1</sub>/(p<sub>1</sub> − p<sub>0</sub>) > 0 and λ = 0. The PC is slack by p<sub>0</sub>a/(p<sub>1</sub> − p<sub>0</sub>). (L7 p.21–22)"),
        mc(`The low-effort payoff is ${d(PL)} (flat wage 0) and the high-effort payoff is ${d(PH)}. Which effort?`, ["High effort", "Low effort"], PH > PL ? 0 : 1,
          `${d(PH)} vs ${d(PL)}. Limited liability makes the principal worse off because they have to give up rent. (L7 p.23)`)
      ]
    };
  }

  function revTable(R) {
    const gg = R.pick([[1,2],[1,4],[3,4]]), g = val(gg);
    const k = R.int(1, 5) * 1000;
    const Rlb = R.int(3, 10) * 1000, Rlg = Rlb + R.int(1, 5) * 1000, Rhb = Rlg, Rhg = Rhb + R.int(2, 8) * 1000;
    const E0 = (1 - g) * Rlb + g * Rlg, E1 = (1 - g) * Rhb + g * Rhg;
    const scheme = R.pick(["fixed", "fee", "bonus"]);
    let story2, choice, profit, expl;
    if (scheme === "fixed") {
      const w = R.int(1, 4) * 1000;
      story2 = `The owner pays a <b>fixed wage of ${f(w)}</b>.`; choice = 1; profit = E0 - w;
      expl = `With a fixed wage, effort adds cost but no pay, so the worker chooses e = 0. Owner gets ${d(E0)} − ${f(w)}. (L2 p.19; Problem Set 5 P1.3)`;
    } else if (scheme === "fee") {
      const F = Rlb - R.int(0, 2) * 1000; if (F <= 0) return null;
      const hi = E1 - F - k > E0 - F; story2 = `The worker gets <b>revenue minus ${f(F)}</b> (the owner keeps ${f(F)}).`;
      choice = hi ? 0 : 1; profit = F;
      expl = `Worker: high effort gives ${d(E1)} − ${f(F)} − ${f(k)} = ${d(E1 - F - k)}, low effort gives ${d(E0 - F)}. The owner always gets ${f(F)}. (L2 p.22–23; Problem Set 5 P1.4)`;
    } else {
      const B = Math.ceil(k / g / 1000) * 1000 + R.pick([-1000, 0, 1000, 2000]); if (B <= 0) return null;
      const hi = g * B - k > 0; story2 = `The owner pays a <b>bonus of ${f(B)}</b> only if revenue is ${f(Rhg)}, and 0 otherwise.`;
      choice = hi ? 0 : 1; profit = hi ? E1 - g * B : E0;
      expl = `Worker: high effort gives ${fr(gg)}·${f(B)} − ${f(k)} = ${d(g * B - k)} and low effort gives 0. The owner's expected profit is ${hi ? `${d(E1)} − ${d(g * B)}` : d(E0)} = ${d(profit)}. (L2 p.20–21)`;
    }
    return {
      title: "Incentive contracts from a revenue table",
      src: "L2 p.17–23; Problem Set 5 P1",
      story: `Revenue depends on the worker's hidden effort and on luck. Good luck happens with probability <b>${fr(gg)}</b>. High effort costs the worker <b>${f(k)}</b>.` +
        H.table(["", "Bad luck", "Good luck"], [["Low effort (e = 0)", f(Rlb), f(Rlg)], ["High effort (e = 1)", f(Rhb), f(Rhg)]]) + story2,
      parts: [
        num("What is the owner's expected revenue if the worker exerts high effort?", E1, `${fr([gg[1] - gg[0], gg[1]])}·${f(Rhb)} + ${fr(gg)}·${f(Rhg)} = ${d(E1)}.`),
        mc(`Seeing revenue of ${f(Rlg)}, can the owner tell what effort was exerted?`, ["No. It could be low effort with good luck or high effort with bad luck", "Yes, high effort", "Yes, low effort"], 0,
          "Moral hazard: the same outcome can come from either effort. (L2 p.18)"),
        mc("Which effort does the worker choose?", ["High effort", "Low effort"], choice, expl),
        num("What is the owner's expected profit under this scheme?", profit, expl)
      ]
    };
  }

  return [
    {id: "fb", label: "First best (observable effort)", gen: firstBest},
    {id: "mha", label: "Moral hazard, risk-averse (√t)", gen: mhAverse},
    {id: "mhn", label: "Moral hazard, risk-neutral", gen: mhNeutral},
    {id: "ll", label: "Limited liability and rent", gen: limited},
    {id: "rev", label: "Revenue-table schemes (L2, PS5)", gen: revTable}
  ];
})();
