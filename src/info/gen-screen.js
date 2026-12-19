/* Screening Shop: L9 p.7–24 (wine example), p.25–40 (endogenous quality); same example starts in Lecture8 p.30–48 */
const SCREEN = (() => {
  const {f, d, fr, val, num, mc} = H;
  const CS = [[1,10],[1,5],[1,4],[1,3],[2,5],[1,2],[3,5],[2,3],[3,4],[4,5]];

  function wine(R) {
    const cL = R.int(1, 4), cH = cL + R.int(4, 10);
    const vNL = cL + R.int(2, 6), vNH = vNL + R.int(1, cH - cL - 1);
    const vEL = vNL + R.int(2, 6), vEH = vEL + (cH - cL) + R.int(4, 16);
    if (vNH - vNL >= cH - cL) return null;
    if (vNH <= cH) return null;
    if (vEH - vEL <= vNH - vNL) return null;
    const cc = R.pick(CS), c = val(cc);
    const PL = vNL, PH = vEH - (vEL - vNL), rent = vEL - vNL;
    const both = cc_ => { const x = val(cc_); return x * (PH - cH) + (1 - x) * (PL - cL); };
    const onlyL = x => Math.max(vNL - cL, x * (vEL - cL));
    const onlyH = x => Math.max(vNH - cH, x * (vEH - cH));
    const pB = c * (PH - cH) + (1 - c) * (PL - cL), pL1 = onlyL(c), pH1 = onlyH(c);
    const best = [pL1, pH1, pB];
    const bi = best.indexOf(Math.max(...best));
    if (best.filter(x => Math.abs(x - best[bi]) < 1e-9).length > 1) return null;
    const full = c * (vEH - cH) + (1 - c) * (vNL - cL);
    const cstar = (vNL - cL) / (vEL - cL);
    // check: both beats only-L everywhere, and both vs only-H switch exactly at cstar
    let ok = cstar > (vNH - cH) / (vEH - cH);
    for (let x = 0.01; x < 1 && ok; x += 0.01) {
      const b = x * (PH - cH) + (1 - x) * (PL - cL);
      if (b < onlyL(x) - 1e-9) ok = false;
      if ((x < cstar - 1e-6 && b < onlyH(x) - 1e-9) || (x > cstar + 1e-6 && b > onlyH(x) + 1e-9)) ok = false;
    }
    const parts = [
      num("<b>Full information:</b> what is the monopolist's profit?", full,
        `Sell H to experts at ${vEH} and L to novices at ${vNL}: ${fr(cc)}·(${vEH} − ${cH}) + ${fr([cc[1] - cc[0], cc[1]])}·(${vNL} − ${cL}) = ${d(full)}. (L9 p.8)`),
      mc(`<b>Hidden types:</b> if they keep the full-information prices (H at ${vEH}, L at ${vNL}), what do experts buy?`, ["L", "H", "Nothing"], 0,
        `Experts get ${vEL} − ${vNL} = ${vEL - vNL} from L and ${vEH} − ${vEH} = 0 from H. (L9 p.9)`),
      mc("Selling both qualities, which constraints bind?", ["PC(N) and IC(E)", "PC(E) and IC(N)", "PC(E) and PC(N)", "IC(E) and IC(N)"], 0,
        "PC(E) follows from PC(N) and IC(E). Raising prices shows PC(N) binds, then raising P<sub>H</sub> shows IC(E) binds. (L9 p.17–19)"),
      num("What is P<sub>L</sub>?", PL, `PC(N) binds: ${vNL} − P<sub>L</sub> = 0. (L9 p.20)`),
      num("What is P<sub>H</sub>?", PH, `IC(E) binds: ${vEH} − P<sub>H</sub> = ${vEL} − P<sub>L</sub>, so P<sub>H</sub> = ${PH}. (L9 p.20)`),
      num("What is the experts' information rent?", rent, `${vEH} − ${PH} = ${rent}. That's the surplus experts need so they don't buy L. (L9 p.20–21)`),
      num("What is the profit from selling both?", pB, `${fr(cc)}·(${PH} − ${cH}) + ${fr([cc[1] - cc[0], cc[1]])}·(${PL} − ${cL}) = ${d(pB)}. (L9 p.22)`),
      mc(`With c = ${fr(cc)}, what should the monopolist offer?`, ["Only L", "Only H", "Both H and L"], bi,
        `Only L: ${d(pL1)}. Only H: ${d(pH1)}. Both: ${d(pB)}. (L9 p.11–12, 23)`)
    ];
    if (ok) parts.push(num("Above what fraction of experts c does 'only H' beat 'both'?", cstar,
      `Both − only H (at P = ${vEH}) = (1 − c)(${vNL} − ${cL}) − c·${rent} ≥ 0 ⇔ c ≤ ${vNL - cL}/${vEL - cL} = ${f(cstar)}. As the share of experts grows, serving novices costs more in rent. (L9 p.23–24)`));
    return {
      title: "Wine: screening experts and novices",
      src: "L9 p.7–24",
      story: `Low-quality wine costs <b>${cL}</b> to make and high-quality costs <b>${cH}</b>. A fraction <b>c = ${fr(cc)}</b> of customers are experts, who will pay <b>${vEL}</b> for L and <b>${vEH}</b> for H. Novices will pay <b>${vNL}</b> for L and <b>${vNH}</b> for H.`,
      parts
    };
  }

  function quality(R) {
    const tL = R.int(2, 8), tH = R.int(tL + 1, 2 * tL - 1);
    if (tH <= tL) return null;
    const qLf = tL / 2, qHf = tH / 2, TLf = tL * qLf, THf = tH * qHf;
    const qL = (2 * tL - tH) / 2, qH = tH / 2, TL = tL * qL, TH = tH * qH - (tH - tL) * qL, rent = (tH - tL) * qL;
    const pf = 0.5 * (TLf - qLf ** 2) + 0.5 * (THf - qHf ** 2), pa = 0.5 * (TL - qL ** 2) + 0.5 * (TH - qH ** 2);
    return {
      title: "Choosing quality: high and low tastes",
      src: "L9 p.25–40",
      story: `Half of customers are type H with u<sub>H</sub> = <b>${tH}q − t</b>. Half are type L with u<sub>L</sub> = <b>${tL}q − t</b>. Not buying gives 0. The monopolist earns t − q² per sale.`,
      parts: [
        num("<b>Full information:</b> what is q<sub>L</sub>?", qLf, `Charge t<sub>L</sub> = ${tL}q<sub>L</sub>, then maximise ${tL}q<sub>L</sub> − q<sub>L</sub>². So q<sub>L</sub> = ${f(qLf)}. (L9 p.27–28)`),
        num("<b>Full information:</b> what is t<sub>H</sub>?", THf, `q<sub>H</sub> = ${tH}/2 = ${f(qHf)}, so t<sub>H</sub> = ${tH}·${f(qHf)} = ${f(THf)}. (L9 p.28)`),
        mc("Which constraints bind with hidden types?", ["PC<sub>L</sub> and IC<sub>H</sub>", "PC<sub>H</sub> and IC<sub>L</sub>", "PC<sub>H</sub> and PC<sub>L</sub>", "IC<sub>H</sub> and IC<sub>L</sub>"], 0,
          "PC<sub>H</sub> and IC<sub>L</sub> can be ignored. PC<sub>L</sub> and IC<sub>H</sub> bind. (L9 p.34–38)"),
        num("<b>Hidden types:</b> what is q<sub>L</sub>?", qL,
          `Substitute t<sub>L</sub> = ${tL}q<sub>L</sub> and t<sub>H</sub> = ${tH}q<sub>H</sub> − ${tH - tL}q<sub>L</sub>. The FOC (1/2)(${tL} − 2q<sub>L</sub>) − (1/2)·${tH - tL} = 0 gives q<sub>L</sub> = ${f(qL)}. (L9 p.38–39)`),
        num("<b>Hidden types:</b> what is q<sub>H</sub>?", qH, `(1/2)(${tH} − 2q<sub>H</sub>) = 0, so q<sub>H</sub> = ${f(qH)}, the same as with full information. (L9 p.39)`),
        num("<b>Hidden types:</b> what is t<sub>H</sub>?", TH, `${tH}·${f(qH)} − ${tH - tL}·${f(qL)} = ${f(TH)}. (L9 p.38–39)`),
        num("What is type H's information rent?", rent, `${tH}q<sub>H</sub> − t<sub>H</sub> = ${tH - tL}·q<sub>L</sub> = ${f(rent)}. (L9 p.39–40)`),
        num("How much profit does hidden information cost the monopolist?", pf - pa, `Full info ${f(pf)} − hidden ${f(pa)} = ${f(pf - pa)}.`),
        mc("Why is the low type's quality distorted downwards?", [
          "It makes the low package less attractive to H types, so less rent has to be paid",
          "The low type values quality more",
          "Producing low quality is cheaper per unit of value",
          "To satisfy the low type's participation constraint"], 0,
          "No distortion at the top: H gets the efficient q. L gets less than the efficient amount, to cut the rent H needs. (L9 p.40)")
      ]
    };
  }

  return [
    {id: "wine", label: "Wine: experts vs novices (fixed qualities)", gen: wine},
    {id: "qual", label: "Endogenous quality (θq − t, cost q²)", gen: quality}
  ];
})();
