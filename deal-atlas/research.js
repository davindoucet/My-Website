const Research = (() => {
  const s = typeof Atlas === "undefined" ? require("./model") : Atlas;
  const { T, B, net, model, simulation, peers, data, ebitda, td, bd } = s,
    m = model(),
    y = m.years,
    h = data.history,
    sim = simulation();
  const f = (n, k = 1) =>
      Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: k, maximumFractionDigits: k }),
    usd = (n, k = 1) => (n < 0 ? "−" : "") + "$" + f(n, k),
    pct = (n, k = 1) => (n < 0 ? "−" : "") + f(n * 100, k) + "%",
    mult = (n) => f(n, 2) + "×";
  const sources = [
    [
      "Graco · FY2025 10-K",
      "https://www.sec.gov/Archives/edgar/data/42888/000004288826000081/ggg-20251226.htm",
    ],
    [
      "Gorman-Rupp · FY2025 10-K",
      "https://www.sec.gov/Archives/edgar/data/42682/000119312526084820/grc-20251231.htm",
    ],
    ["GRC · December 31 closing price", "https://finance.yahoo.com/quote/GRC/history/?period1=1767139200&period2=1767225600"],
    ["GGG · December 31 closing price", "https://finance.yahoo.com/quote/GGG/history/?period1=1767139200&period2=1767225600"],
    ...["FELE", "FLS", "IEX", "XYL"].map((k) => [
      k + " · FY2025 ratios",
      "https://stockanalysis.com/stocks/" + k.toLowerCase() + "/financials/ratios/",
    ]),
    [
      "ITT · SPX FLOW announcement",
      "https://investors.itt.com/news-releases/news-release-details/itt-acquire-spx-flow-significantly-expanding-leadership-position",
    ],
    [
      "Pentair · Manitowoc Ice announcement",
      "https://investors.pentair.com/news-releases/news-release-details/pentair-announces-definitive-agreement-acquire-manitowoc-ice",
    ],
    [
      "Gorman-Rupp · Fill-Rite purchase",
      "https://www.sec.gov/Archives/edgar/data/42682/000119312522164599/d363720dex991.htm",
    ],
    ["SEC · Companyfacts API", "https://www.sec.gov/edgar/sec-api-documentation"],
  ];
  const ceiling = model({ buys: 0, admin: 0, cross: 0 }),
    need = m.syn * (1 - m.npv / (m.sy - ceiling.sy)),
    bracket = peers.map((p) => (p[1] * ebitda - net) / T.shares);
  const xyears = ["2021", "2022", "2023", "2024", "2025"],
    est = ["2026", "2027", "2028", "2029", "2030"];
  const scenarios = [
    ["Downside", { growth: 0.02, margin: 0.13, buys: 4, admin: 3, cross: 10, w: m.w + 0.01 }],
    ["Base case", {}],
    ["Upside", { growth: 0.07, margin: 0.17, buys: 10, admin: 7.5, cross: 25, w: m.w - 0.01 }],
  ];
  const chapters = ["The question", "The search", "Valuation", "The offer", "The decision"];
  const pages = [];
  function page(group, tag, title, copy, stat, note, plot, unit, source, detail) {
    pages.push({ group, tag, title, copy, stat, note, plot, unit, source, detail });
  }
  const bars = (names, values, fmt = usd, focus = -1) => ({ type: "bars", names, values, fmt, focus }),
    line = (names, values, fmt = usd) => ({ type: "line", names, values, fmt }),
    list = (...rows) => ({ type: "list", rows });
  page(
    0,
    "M&A case study",
    "The price of flow",
    "Should Graco acquire Gorman-Rupp?",
    "",
    "",
    { type: "cover" },
    "",
    "Davin Doucet  /  FY2025",
    "A hypothetical acquisition reconstructed from year-end prices and annual filings available by March 31, 2026. Neither company supplied the assumptions. All values are in US dollars.",
  );
  page(
    1,
    "Selection",
    "Two firms in a field of 28",
    "Graco earns a strong operating margin. Gorman-Rupp brings pump systems into reach. We screened for size and profitability, then looked at what each company sells.",
    "27",
    "firms with comparable data",
    { type: "scatter" },
    "Operating margin vs. sales, FY25",
    "SEC filings  /  FY2025",
    "Of 28 firms, 27 reported comparable sales and operating income. Emerson lacks the operating-income tag. Buyers need $2–3bn in revenue and over 20% operating margin. Targets need $500m–$1bn in revenue and an operating profit. The shortlists are GGG and NDSN, GRC and BMI. We chose the higher-margin buyer and the pump specialist. The filters reflect our judgment.",
  );
  page(
    1,
    "Acquirer",
    "Graco has room to invest",
    "For every dollar it sells, Graco keeps nearly 28 cents in operating profit. Cash exceeds borrowings by almost $600 million.",
    usd(B.cash - bd, 0) + "m",
    "cash less debt at year end",
    bars(
      ["Revenue", "Gross profit", "Operating profit", "Net income"],
      [B.sales, B.gross, B.ebit, B.ni],
      usd,
      2,
    ),
    "Graco income statement  /  $m",
    "Graco  /  FY2025 10-K",
    "The case uses cash and equivalents of $624.1m, bank debt of $23.1m and current maturities of $1.6m. A $300m contribution would leave Graco with about $324m before adding target cash. Treasury must confirm how much is accessible.",
  );
  page(
    1,
    "Target",
    "A step up in scale",
    "Gorman-Rupp bought Fill-Rite in 2022 for $525 million. Its revenue rose sharply through 2023, then grew just 3.5% over the next two years combined.",
    usd(T.sales, 0) + "m",
    "2025 revenue",
    line(
      xyears,
      h.GRC.map((r) => r.sales),
    ),
    "Gorman-Rupp sales  /  $m",
    "SEC filings  /  Fill-Rite release",
    "The historical growth rate mixes acquired and organic sales. The model starts from the latest full year. It does not extrapolate the five-year compound growth rate.",
  );
  page(
    1,
    "Demand",
    "Orders support the first year",
    "Gorman-Rupp expects about 90% of its year-end backlog to ship in 2026. That covers roughly a third of last year’s sales.",
    usd(244 * 0.9, 0) + "m",
    "scheduled to ship in 2026",
    bars(["2024 backlog", "2025 backlog", "Due in 2026"], [206, 244, 219.6], (v) => usd(v, 0), 2),
    "Orders on hand  /  $m",
    "Gorman-Rupp  /  FY2025 10-K",
    "Orders may slip or be cancelled. Backlog supports a portion of the forecast. Adding it to forecast sales would count orders twice. Verify delivery dates, cancellations and gross margin by order.",
  );
  page(
    1,
    "Strategic fit",
    "Where the channels meet",
    "Graco sells fluid-handling equipment through distributors. Gorman-Rupp reaches municipal water and fire protection buyers. Which distributors could actually sell both?",
    "$20m",
    "annual cross-sales assumed by year three",
    list(
      ["Graco", "Industrial fluid transfer"],
      ["Gorman-Rupp", "Water and fire pumps"],
      ["First test", "Shared distributors"],
      ["Pilot measure", "Profit per order"],
    ),
    "Commercial diligence",
    "Both companies  /  Item 1",
    "Match distributors by territory and customer. Check exclusivity, certifications, service capacity and bid cycles. Test on a small set of accounts before underwriting any incremental profit.",
  );
  page(
    2,
    "Forecast",
    "Growth has to pick up",
    "The base case assumes 5% annual sales growth and a 15% operating margin. Both exceed Gorman-Rupp’s 2025 performance.",
    usd(y[4].s, 0) + "m",
    "2030 forecast sales",
    line(["2025", ...est], [T.sales, ...y.map((r) => r.s)]),
    "Target sales  /  $m",
    "2025 actual  /  2026–30 estimates",
    "Sales grew 3.4% in FY25 and operating margin was 14.0%. A 5% forward pace needs order conversion and repeat sales. The margin increase depends on better pricing or productivity before any deal savings.",
  );
  page(
    2,
    "Cash generation",
    "What growth leaves behind",
    "After tax and reinvestment, the target could generate $78 million of free cash in 2026. We discount this cash before financing costs.",
    usd(y[0].fc) + "m",
    "year one free cash flow",
    bars(
      ["After-tax EBIT", "Add D&A", "Less capex", "Working capital", "Free cash flow"],
      [y[0].op * 0.76, y[0].da, -y[0].cap, -y[0].wc, y[0].fc],
      usd,
      4,
    ),
    "2026 unlevered cash flow  /  $m",
    "Model  /  Target forecast",
    "Depreciation and amortization equal 4% of sales. Capital spending takes 3.5%. Incremental working capital takes 22% of the sales increase. These are modeling assumptions. Check maintenance spending and customer payment terms.",
  );
  page(
    2,
    "Cost of capital",
    "The hurdle is 8.51%",
    "We assume a 9.5% cost of equity and 6% borrowing cost. With 20% debt and a 24% tax rate, each dollar of future cash faces an 8.51% discount rate.",
    pct(m.w, 2),
    "weighted cost of capital",
    bars(
      ["Risk-free rate", "Equity risk premium", "Cost of equity", "After-tax debt", "Blended cost"],
      [0.04, 0.05, 0.095, 0.0456, m.w],
      (v) => pct(v, 2),
      4,
    ),
    "Assumed annual rates",
    "Model  /  Capital assumptions",
    "Cost of equity uses a 4% risk-free rate plus 1.10 times a 5% equity risk premium. The target capital structure is separate from the acquisition financing. These are scenario inputs, with no claim to observed yields or beta.",
  );
  page(
    2,
    "Intrinsic value",
    "Most value lies beyond 2030",
    "We assume cash flow grows 2.5% a year after 2030. That distant stream accounts for 76% of the target’s standalone enterprise value.",
    usd(m.fair, 2),
    "standalone value per share",
    {
      type: "ring",
      amount: m.tv / m.dcf,
      parts: [
        ["Years 1–5", usd(m.pv) + "m"],
        ["Beyond 2030", usd(m.tv) + "m"],
      ],
    },
    "Discounted cash flow",
    "Model  /  Year-end discounting",
    "Forecast free cash flows for five years. Capitalize the next year’s cash flow at WACC less terminal growth, then discount five years. Subtract target debt net of cash and divide by 26.313 million period-end shares.",
  );
  page(
    2,
    "Public peers",
    "Peers tell a richer story",
    "Four industrial peers traded at a median of 14.505 times EBITDA. Applying that multiple to Gorman-Rupp points to a higher price than discounted cash flow.",
    usd((bracket[1] + bracket[2]) / 2, 2),
    "median implied share value",
    bars(
      peers.map((p) => p[0]),
      peers.map((p) => p[1]),
      mult,
    ),
    "Enterprise value / EBITDA  ·  FY25",
    "Stock Analysis  /  FY2025 ratios",
    "Franklin Electric, Flowserve, IDEX and Xylem differ in product mix, scale and margins. Apply their reported multiples to $123.1m of target EBIT plus D&A. Vendor EBITDA definitions can differ from this proxy.",
  );
  page(
    2,
    "Precedent deals",
    "Why higher multiples mislead",
    "SPX FLOW and Manitowoc Ice earned higher EBITDA margins than Gorman-Rupp. Their transaction prices show what buyers paid for a different profit profile.",
    mult(m.ev / T.sales),
    "proposed enterprise value to sales",
    bars(
      ["Gorman-Rupp", "SPX FLOW", "Manitowoc Ice"],
      [m.ev / T.sales, 4775 / 1300, 1600 / 308],
      mult,
      0,
    ),
    "Gross price / revenue",
    "ITT  /  Pentair  /  Announcements",
    "Gross announced prices before tax benefits divided by reported reference revenue. ITT used the year to September 2025 and Pentair used FY2021. At over 21% and about 30% respectively, their EBITDA margins exceed the target’s 18% proxy. These deals get no weight in the price ceiling.",
  );
  page(
    2,
    "Valuation range",
    "How far apart are the methods?",
    "At the proposed price, public peers offer some support. Even the lower discount rate in our standalone valuation falls short.",
    usd(m.price, 2),
    "offer per target share",
    {
      type: "ranges",
      rows: [
        ["DCF ±1 pt WACC", model({ w: m.w + 0.01 }).fair, model({ w: m.w - 0.01 }).fair],
        ["Peer range", bracket[0], bracket[3]],
        ["Bid at 20–30%", 47.75 * 1.2, 47.75 * 1.3],
      ],
    },
    "Value per GRC share  /  $",
    "Model  /  FY2025 ratios",
    "The white line marks the offer. Peer range uses observed minimum and maximum multiples. The bid band illustrates negotiating choices. The cash flow approach has priority because it explicitly prices the growth and reinvestment we expect.",
  );
  page(
    3,
    "Consideration",
    "A 25% premium",
    "Start at $47.75, the December 31 close. Paying $59.69 per share puts the equity cheque above $1.57 billion. Net debt raises the enterprise price.",
    usd(m.ev / 1000, 2) + "bn",
    "enterprise value",
    bars(
      ["Equity at close", "Control premium", "Net debt", "Enterprise price"],
      [47.75 * T.shares, m.offer - 47.75 * T.shares, net, m.ev],
      usd,
      3,
    ),
    "Purchase price bridge  /  $m",
    "GRC 10-K  /  Yahoo Finance",
    "The premium is hypothetical. Use year-end common shares as a simplified transaction count. Option awards and change-of-control payments need diligence. Annual results were filed after the price date, so this is a retrospective exercise.",
  );
  page(
    3,
    "Funding",
    "Borrowing funds the gap",
    "Graco contributes $300 million in cash and issues 5.75 million shares. New borrowing also covers refinancing and deal fees.",
    mult(m.lev),
    "opening net debt / combined EBITDA",
    bars(
      ["Cash used", "New shares", "New debt", "Total funding"],
      [300, m.stock, m.debt, m.offer + td + m.fees],
      usd,
      2,
    ),
    "Sources of funds  /  $m",
    "Model  /  Sources and uses",
    "Stock covers 30% of equity consideration at $81.97 per Graco share. Refinance $310.75m of target debt at par and retain target cash. Fees equal 1.5% of equity. The leverage denominator excludes synergies.",
  );
  page(
    3,
    "Purchase accounting",
    "A large bet on goodwill",
    "We assign $200 million to identifiable intangible assets. After deferred tax, goodwill absorbs around four fifths of the equity purchase price.",
    usd(m.gw / 1000, 2) + "bn",
    "new goodwill",
    bars(
      ["Book equity", "Old goodwill", "Debt step-up", "Intangibles", "Deferred tax", "New goodwill"],
      [T.equity, -T.goodwill, -T.debtDiscount, 200, -48, m.gw],
      usd,
      5,
    ),
    "Allocation components  /  $m",
    "Model  /  Illustrative allocation",
    "Remove legacy goodwill, restore debt to par, add the asset step-up and deduct a $48m deferred tax liability. New goodwill is the residual. Assume ten-year straight-line amortization with no tax basis increase. A formal appraisal could change earnings materially.",
  );
  page(
    3,
    "Synergies",
    "Where the savings come from",
    "Purchasing and overhead account for $14 million. Cross-selling contributes another $6 million only if $20 million of new sales earns a 30% margin.",
    usd(m.syn, 0) + "m",
    "annual operating gain at full delivery",
    bars(["Purchasing", "Overhead", "Cross-selling", "Total"], [8, 6, 6, 20], usd, 3),
    "Run-rate profit by source  /  $m",
    "Model  /  Underwriting assumptions",
    "Prove purchasing savings with matched supplier quotes and overhead with a named list of duplicated functions. Measure cross-sales after commissions, service and support. No extra growth in synergies after year three.",
  );
  page(
    3,
    "Execution",
    "The first year costs money",
    "Only 30% of benefits arrive in year one. With $18 million of integration costs up front, near-term cash flow takes a hit.",
    usd(m.sy, 1) + "m",
    "present value of net synergies",
    bars(
      est,
      y.map((r) => r.benefit),
      usd,
    ),
    "Net after-tax benefits  /  $m",
    "Model  /  Integration cash flow",
    "Assume 30%, 70% and 100% delivery, and $30m of deductible costs split 60/40. Discount after-tax net benefits at the target WACC. Hold the year-five benefit flat in perpetuity. Validate incremental working capital separately.",
  );
  page(
    3,
    "Earnings",
    "EPS rises above standalone in year three",
    "The combined company initially earns less per share than Graco would alone. As integration costs fall away, the deal starts to lift earnings.",
    "+" + pct(y[2].delta),
    "year three EPS impact",
    bars(
      est,
      y.map((r) => r.delta),
      pct,
    ),
    "Change in Graco EPS  /  %",
    "Model  /  Pro forma vs. standalone",
    "Include debt interest, lost income on cash, amortization and integration expense. Expense fees at close outside forecast EPS. Keep debt constant and earn no income on new cash. EPS measures reported profit per share, while deal value measures the return on the price paid.",
  );
  page(
    4,
    "Value creation",
    "Earnings rise. Value falls.",
    "The buyer pays more than the target and the expected synergies are worth together. Fees widen that gap.",
    usd(m.npv, 0) + "m",
    "net present value to Graco",
    bars(
      ["Standalone EV", "Net synergies", "Offer EV", "Fees", "Buyer value"],
      [m.dcf, m.sy, -m.ev, -m.fees, m.npv],
      usd,
      4,
    ),
    "Value to buyer  /  $m",
    "Model  /  Net present value",
    "Buyer NPV equals standalone enterprise value plus the present value of net synergies, less offer enterprise value and fees. Financing costs enter the earnings model separately. Subtracting interest here would double count the funding burden.",
  );
  page(
    4,
    "Sensitivity",
    "What could change the answer?",
    "Lower capital costs and higher long-term growth can move the bid into positive territory. The base case sits well below break-even.",
    usd(m.max, 2),
    "break-even bid per share",
    { type: "heat" },
    "Buyer NPV  /  $m",
    "Model  /  WACC × perpetual growth",
    "Recalculate the DCF and synergy value for every discount rate. The ceiling solves for zero buyer NPV after fees. It leaves no margin for error. A prudent bid would be below it.",
  );
  page(
    4,
    "Stress test",
    "Only a narrow path works",
    "We ran 10,000 variations of growth, margin, capital cost and synergy delivery. Only a small fraction covered the price.",
    pct(sim.win, 2),
    "of simulated cases create value",
    { type: "hist" },
    "Simulated buyer NPV  /  $m",
    "Model  /  Seeded simulation",
    "Independent uniform draws use 1–8% sales growth, 13–17% EBIT margin, WACC within one point of base and 0–150% of synergies. Integration costs stay fixed. This share describes the chosen experiment. It cannot forecast real-world odds.",
  );
  page(
    4,
    "Negotiation",
    "What would justify the price?",
    "At the proposed bid, annual benefits would have to reach nearly three times our estimate. We would need supplier contracts and customer commitments to support that.",
    usd(need) + "m",
    "annual profit needed to break even",
    bars(["Expected gain", "Required gain"], [20, need], usd, 1),
    "Annual pre-tax synergy  /  $m",
    "Model  /  Reverse valuation",
    "Keep integration costs, ramp and financing fixed. Divide the NPV shortfall by the present value of one dollar of additional annual benefits. Under these assumptions, each extra dollar per share costs Graco $26.7m including fees.",
  );
  page(
    4,
    "Conditional plan",
    "Test the fit in 100 days",
    "If better terms ever justify a deal, protect the dealer network first. Run a limited sales pilot before committing to broader integration.",
    "100",
    "days to review the evidence",
    list(
      ["Day 1", "Secure service coverage"],
      ["Day 30", "Verify vendor savings"],
      ["Day 60", "Pilot shared accounts"],
      ["Day 100", "Review profit and churn"],
    ),
    "Post-close milestones",
    "Proposed integration plan",
    "Operations owns fulfillment and finance verifies recurring savings. The commercial team tracks service failures and distributor retention. Halt expansion if margin or retention falls short of the thresholds in the review plan.",
  );
  page(
    4,
    "Recommendation",
    "Walk away at $59.69",
    "The strategic fit warrants a distribution pilot. At this price, buying the entire company gives away more value than the deal creates.",
    usd(m.max, 2),
    "maximum price before a safety margin",
    { type: "final" },
    "Break-even vs. proposed bid",
    "Davin Doucet  /  Hypothetical case",
    "Reopen talks only after verifying demand, distributor rights, refinancing terms and achievable savings. Seek a price below the modeled ceiling. Use the deal lab to see whether stronger evidence changes the recommendation.",
  );
  return { m, y, sim, h, f, usd, pct, mult, sources, need, bracket, scenarios, chapters, pages };
})();
if (typeof module !== "undefined") module.exports = Research;
