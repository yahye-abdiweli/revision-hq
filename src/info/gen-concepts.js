/* Concept Quickfire: one-tap definitions and mechanisms, each cited to a slide */
const CONCEPTS = (() => {
  const B = [
    // [question, correct, [wrong...], source, topic]
    ["Adverse selection is a problem of…", "Hidden information (a hidden type)", ["Hidden action", "Market power", "Externalities from pollution"], "L1 p.23, 27", "as"],
    ["Moral hazard is a problem of…", "Hidden action", ["Hidden information about type", "Price discrimination", "Missing markets for risk"], "L1 p.27; L6 p.5", "mh"],
    ["Insured drivers drive less carefully. This is…", "Moral hazard", ["Adverse selection", "Signalling", "Screening"], "L1 p.27–29", "mh"],
    ["Only high-risk people buy insurance at the pooled premium. This is…", "Adverse selection", ["Moral hazard", "Signalling", "Risk loving"], "L1 p.26", "as"],
    ["In the lemons market, what externality do low-quality sellers impose?", "They lower perceived average quality, and so the price, hurting high-quality sellers", ["They raise the price for everyone", "They improve buyers' information", "None. Each car trades independently"], "L1 p.19", "as"],
    ["With hidden information, what does equilibrium typically have?", "Too little trade", ["Too much trade", "Efficient trade", "Rationing by firms"], "L1 p.30; L2 p.4", "as"],
    ["With hidden action, what does equilibrium typically involve?", "A kind of rationing: firms would like to provide more but it would change incentives", ["Too much trade", "Perfect price discrimination", "Full insurance"], "L1 p.30; L2 p.4", "mh"],
    ["Which is a policy that eases adverse selection in insurance?", "Compulsory insurance or state provision (e.g. the NHS)", ["Deductibles", "Bonuses", "Piece rates"], "L2 p.5", "as"],
    ["Sharing credit histories between lenders eases…", "Adverse selection", ["Moral hazard", "Risk aversion", "Unravelling of wages"], "L2 p.6", "as"],
    ["What makes a signal strong?", "It is cheaper to send for high-productivity than for low-productivity types", ["Everyone can send it", "It raises productivity", "It is required by law"], "L2 p.7", "sig"],
    ["In the Spence model, what does education do to productivity?", "Nothing. It is only a signal", ["Raises it for high types only", "Raises it for everyone", "Lowers it for low types"], "L2 p.9", "sig"],
    ["What does separation require?", "c<sub>h</sub>·e* < a<sub>h</sub> − a<sub>ℓ</sub> < c<sub>ℓ</sub>·e*", ["c<sub>ℓ</sub>·e* < a<sub>h</sub> − a<sub>ℓ</sub> < c<sub>h</sub>·e*", "e* > a<sub>h</sub>/c<sub>h</sub>", "c<sub>h</sub> = c<sub>ℓ</sub>"], "L2 p.10, 13", "sig"],
    ["What happens if c<sub>ℓ</sub> < c<sub>h</sub>?", "Pooling: both types make the same choice", ["Separation is easier", "Only low types get educated", "Wages rise"], "L2 p.14", "sig"],
    ["What is the efficiency cost of separating signalling?", "Education is costly but adds no output, so efficiency falls", ["None. Information improves", "Low types earn too much", "Firms make losses"], "L2 p.14", "sig"],
    ["Why are warranties a credible signal?", "Sellers of good cars can afford the promise and sellers of bad cars can't", ["They are required by law", "They raise the car's quality", "Buyers prefer them regardless of quality"], "L2 p.15", "sig"],
    ["Can signalling make a market work better?", "Yes. Some signals, like warranties, help trade happen", ["Never", "Only in labour markets", "Only if education is productive"], "L2 p.15", "sig"],
    ["Under a fixed wage with hidden effort, what does the worker choose?", "Low effort", ["High effort", "Whatever the owner wants", "To quit"], "L2 p.19", "mh"],
    ["What is the expected-value criterion missing?", "Attitudes to risk", ["Probabilities", "Prizes", "Compound lotteries"], "L3 p.17–19", "risk"],
    ["A risk-averse person's utility is…", "Strictly concave: U' > 0, U'' < 0", ["Linear", "Strictly convex", "Decreasing"], "L3 p.21", "risk"],
    ["Which utility is risk loving?", "U(x) = x<sup>a</sup> with a > 1", ["U(x) = ln x", "U(x) = √x", "U(x) = ax + b"], "L3 p.25", "risk"],
    ["Why are large insurers roughly risk neutral?", "Risks are small relative to their size and well diversified", ["They are legally required to be", "Their managers love risk", "They don't face any risk"], "L3 p.26", "risk"],
    ["How do the slides define the risk premium?", "The most a risk-averse person will pay to avoid a risk", ["The expected loss", "The insurer's profit", "EV minus EU"], "L3 p.28", "risk"],
    ["What do most real people tend to be?", "Risk neutral over small gambles and risk averse over large ones", ["Always risk loving", "Always risk neutral", "Risk averse only over small gambles"], "L3 p.26", "risk"],
    ["In the first best with a risk-averse agent, what does the principal pay?", "A flat wage. The agent is fully insured", ["A bonus for high output", "Nothing if output is low", "A share of output"], "L5 p.14–16, 26", "pa"],
    ["Who bears all the output risk in the first best (risk-averse agent)?", "The risk-neutral principal", ["The agent", "Split 50–50", "The court"], "L5 p.26", "pa"],
    ["What are the three steps for the optimal contract?", "Optimal transfers for each effort, then the principal's payoff for each, then pick the best effort", ["Write IC, drop PC, solve", "Guess a wage, check effort, raise the wage", "Maximise the agent's utility"], "L5 p.8", "pa"],
    ["When is high effort optimal in the first best?", "(p<sub>1</sub> − p<sub>0</sub>)(q<sub>H</sub> − q<sub>L</sub>) ≥ t*<sub>eH</sub> − t*<sub>eL</sub>", ["p<sub>1</sub>q<sub>H</sub> ≥ t*<sub>eH</sub>", "q<sub>H</sub> > q<sub>L</sub>", "a < ū"], "L5 p.25", "pa"],
    ["Why can't a flat wage induce high effort under moral hazard?", "IC would need a ≤ 0, but a > 0", ["PC fails", "The principal is risk neutral", "Output is unobservable"], "L6 p.16", "mh"],
    ["What is the compact IC constraint?", "(p<sub>1</sub> − p<sub>0</sub>)(u(t<sub>H</sub>) − u(t<sub>L</sub>)) ≥ a", ["p<sub>1</sub>u(t<sub>H</sub>) ≥ ū + a", "u(t<sub>H</sub>) = u(t<sub>L</sub>)", "t<sub>H</sub> − t<sub>L</sub> ≤ a"], "L6 p.17", "mh"],
    ["Risk-averse agent with moral hazard: which constraints bind?", "Both PC and IC (λ > 0, μ > 0)", ["PC only", "IC only", "Neither"], "L6 p.22", "mh"],
    ["What does u(t<sub>L</sub><sup>SB</sup>) equal?", "ū − p<sub>0</sub>a/(p<sub>1</sub> − p<sub>0</sub>)", ["ū + (1 − p<sub>0</sub>)a/(p<sub>1</sub> − p<sub>0</sub>)", "ū + a", "0"], "L6 p.24", "mh"],
    ["What does u(t<sub>H</sub><sup>SB</sup>) equal?", "ū + (1 − p<sub>0</sub>)a/(p<sub>1</sub> − p<sub>0</sub>)", ["ū − p<sub>0</sub>a/(p<sub>1</sub> − p<sub>0</sub>)", "ū + a/p<sub>1</sub>", "a/(p<sub>1</sub> − p<sub>0</sub>)"], "L6 p.24", "mh"],
    ["With a risk-averse agent, how does the second-best expected transfer compare with the first best?", "Higher, because the agent bears risk and needs a risk premium", ["Lower", "The same", "Zero"], "L6 p.26–28", "mh"],
    ["Moral hazard with a risk-averse agent creates a conflict between…", "Incentive provision and insurance provision", ["Participation and limited liability", "Experts and novices", "Signalling and screening"], "L6 p.27", "mh"],
    ["To induce LOW effort under moral hazard, what does the principal offer?", "The same flat wage as with symmetric information", ["A bonus", "A negative t<sub>L</sub>", "Nothing"], "L6 p.25", "mh"],
    ["Risk-neutral agent with moral hazard: is there a distortion?", "No. The expected transfer and payoff match symmetric information", ["Yes, a risk premium", "Yes, an information rent", "Yes, low effort"], "L7 p.15–16", "mh"],
    ["Risk-neutral agent: what do the multipliers come out as?", "λ = 1, μ = 0", ["λ > 0, μ > 0", "λ = 0, μ = 1", "λ = 0, μ = 0"], "L7 p.14", "mh"],
    ["Why does limited liability matter?", "t<sub>L</sub>** < 0 isn't allowed, so the principal must leave the agent a rent", ["It removes the need for IC", "It makes the agent risk averse", "It lowers the expected transfer"], "L7 p.18–23", "mh"],
    ["Under limited liability (ū = 0), what is t<sub>H</sub>?", "a/(p<sub>1</sub> − p<sub>0</sub>)", ["a/p<sub>1</sub>", "ū + a", "(1 − p<sub>0</sub>)a/(p<sub>1</sub> − p<sub>0</sub>)"], "L7 p.22", "mh"],
    ["Under limited liability, which constraint is slack?", "Participation (PC)", ["Incentive compatibility", "t<sub>L</sub> ≥ 0", "None"], "L7 p.22", "mh"],
    ["Lazear (2000), windshields: productivity rose about 44%. About how much was selection?", "About a third", ["None", "All of it", "About 90%"], "L7 p.29", "emp"],
    ["Gneezy & Rustichini (2000), daycare fines: what happened?", "Late pickups rose and stayed higher after the fine was removed", ["Late pickups fell to zero", "No effect", "Parents paid in advance"], "L7 p.37", "emp"],
    ["What did Ken O'Brien's interception penalty show?", "Dysfunctional responses: he avoided throwing at all", ["Incentives don't work", "Risk aversion", "Adverse selection"], "L7 p.41", "emp"],
    ["Paying for only some tasks in a multitasking job leads to…", "Effort moving to the paid tasks and away from the others", ["Higher effort on every task", "No change", "Lower pay"], "L7 p.41–42", "emp"],
    ["Kawasaki & McMillan, Japanese subcontractors: who could pass on more costs?", "Small subcontractors and those with more volatile costs", ["Large ones only", "None", "Those with stable costs"], "L7 p.38", "emp"],
    ["Is the evidence on the risk–incentive trade-off in executive pay settled?", "No. It's mixed (Garen vs Aggarwal & Samwick)", ["Yes, strongly confirmed", "Yes, strongly rejected", "Never studied"], "L7 p.39", "emp"],
    ["According to Fehr & Falk, explicit incentives can…", "Signal distrust and undermine voluntary cooperation", ["Always raise effort", "Eliminate reciprocity", "Make agents risk neutral"], "L7 p.35–36", "emp"],
    ["Screening (wine): with hidden types, who gets an information rent?", "Experts (the high-valuation type)", ["Novices", "The monopolist", "Nobody"], "L9 p.20–21", "scr"],
    ["Screening (wine): which constraints bind?", "PC(N) and IC(E)", ["PC(E) and IC(N)", "All four", "PC(E) only"], "L9 p.17–20", "scr"],
    ["Why might the monopolist sell only H when experts are common?", "The rent paid to experts outweighs the profit from novices", ["Novices refuse to buy", "L is costly to produce", "Experts prefer L"], "L9 p.24", "scr"],
    ["Endogenous quality: what does 'no distortion at the top' mean?", "The high type gets the efficient quality", ["The low type gets the efficient quality", "Prices equal costs", "Nobody gets rent"], "L9 p.40", "scr"],
    ["Endogenous quality: why is the low type's quality cut?", "To make the low package less tempting to H, which lowers H's rent", ["Low types value quality more", "Because of the PC for H", "Cost is lower"], "L9 p.40", "scr"],
    ["Screening vs signalling: who moves first?", "Screening: the uninformed side designs the menu. Signalling: the informed side sends a signal", ["Both are informed-first", "Both are uninformed-first", "Neither involves moves"], "L2 p.7–9; L9 p.13–15", "scr"],
    ["Adverse selection with a monopolist means…", "Products of different qualities sell at a single price because buyers or sellers lack information", ["Firms can't observe effort", "Insurers ration cover", "Workers shirk"], "L1 p.23; L9 p.4", "as"]
  ];
  const TOPICS = {as: "Adverse selection and lemons", sig: "Signalling", risk: "Risk and expected utility", pa: "Principal–agent, first best", mh: "Moral hazard", emp: "Empirical evidence (L7)", scr: "Screening (L9)"};
  function make(topic) {
    return R => {
      const pool = B.filter(b => b[4] === topic);
      const [q, ok, wrong, src] = R.pick(pool);
      return {title: TOPICS[topic], src, story: "", parts: [H.mc(q, [ok, ...wrong], 0, `Source: ${src}`)]};
    };
  }
  return Object.keys(TOPICS).map(k => ({id: k, label: TOPICS[k], gen: make(k)}));
})();
