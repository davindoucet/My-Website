// USD millions, except per share, shares in millions. FY-end 2025 retrospective.
const Atlas = (() => {
  const data = typeof FACTS === "undefined" ? require("./facts.json") : FACTS;
  const [B, T] = ["GGG", "GRC"].map((k) => data.history[k][4]);
  const peers = [
    ["FELE", 13.18],
    ["FLS", 13.28],
    ["IEX", 15.73],
    ["XYL", 18.11],
  ];
  const base = {
    premium: 0.25,
    stock: 0.3,
    cash: 300,
    rate: 0.06,
    growth: 0.05,
    margin: 0.15,
    buys: 8,
    admin: 6,
    cross: 20,
    contrib: 0.3,
    integration: 30,
    rf: 0.04,
    beta: 1.1,
    erp: 0.05,
    wd: 0.2,
    kd: 0.06,
    terminal: 0.025,
    tax: 0.24,
    fee: 0.015,
    td: 0.04,
    tc: 0.035,
    tw: 0.22,
    bg: 0.04,
    bm: 0.28,
    bd: 0.045,
    bc: 0.04,
    bw: 0.2,
    yield: 0.03,
    step: 200,
    life: 10,
    payout: 0.35,
    px: 47.75,
    bpx: 81.97,
    r1: 0.3,
    r2: 0.7,
    i1: 0.6,
  };
  const bd = B.current + B.bank,
    bookDebt = T.current + T.long,
    td = bookDebt + T.debtDiscount,
    net = td - T.cash,
    ebitda = T.ebit + T.da;
  function model(change = {}) {
    const a = { ...base, ...change },
      tax = 1 - a.tax,
      ke = a.rf + a.beta * a.erp,
      w = a.w ?? ke * (1 - a.wd) + a.kd * tax * a.wd;
    if (w <= a.terminal) throw Error("Discount rate must exceed perpetuity growth");
    const price = a.px * (1 + a.premium),
      offer = price * T.shares,
      ev = offer + net,
      fees = a.fee * offer,
      stock = offer * a.stock,
      issue = stock / a.bpx,
      debt = offer + fees + td - stock - a.cash;
    const syn = a.buys + a.admin + a.cross * a.contrib,
      dtl = a.step * a.tax,
      gw = offer - (T.equity - T.goodwill - T.debtDiscount + a.step - dtl),
      other = B.assets + T.assets - B.equity - T.equity - bd - bookDebt;
    const open = {
      cash: B.cash + T.cash - a.cash,
      oa: B.assets + T.assets - B.cash - T.cash - T.goodwill + a.step + gw,
      dtl,
      equity: B.equity + stock - fees,
      debt: bd + debt,
      other,
    };
    function balance(r) {
      r.assets = r.cash + r.oa;
      r.check = r.assets - (r.dtl + r.equity + r.debt + other);
      return r;
    }
    balance(open);
    let prev = open,
      ts = T.sales,
      bs = B.sales,
      years = [],
      pv = 0,
      sy = 0;
    for (let i = 1; i <= 5; i++) {
      let s = ts * (1 + a.growth),
        b = bs * (1 + a.bg),
        op = s * a.margin,
        da = s * a.td,
        cap = s * a.tc,
        wc = (s - ts) * a.tw,
        fc = op * tax + da - cap - wc,
        df = (1 + w) ** -i;
      let ramp = [a.r1, a.r2, 1, 1, 1][i - 1],
        integration = a.integration * [a.i1, 1 - a.i1, 0, 0, 0][i - 1],
        gain = syn * ramp,
        benefit = (gain - integration) * tax;
      pv += fc * df;
      sy += benefit * df;
      let bni = (b * a.bm + B.cash * a.yield - bd * a.rate) * tax,
        eps = bni / B.diluted;
      let amort = i <= a.life ? a.step / a.life : 0,
        sales = s + b + a.cross * ramp,
        ebit = b * a.bm + op + gain - integration - amort,
        interest = (bd + debt) * a.rate - (B.cash - a.cash) * a.yield,
        ni = (ebit - interest) * tax;
      let pf = ni / (B.diluted + issue),
        delta = pf / eps - 1,
        dep = b * a.bd + da,
        inv = b * a.bc + cap,
        nwc = (b - bs) * a.bw + wc,
        release = amort * a.tax,
        div = ni * a.payout,
        cfo = ni + dep + amort - release - nwc;
      let r = balance({
        i,
        s,
        b,
        op,
        da,
        cap,
        wc,
        fc,
        df,
        ramp,
        integration,
        gain,
        benefit,
        bni,
        eps,
        amort,
        sales,
        ebit,
        interest,
        ni,
        pf,
        delta,
        dep,
        inv,
        nwc,
        release,
        div,
        cfo,
        cash: prev.cash + cfo - inv - div,
        oa: prev.oa + inv - dep - amort + nwc,
        dtl: prev.dtl - release,
        equity: prev.equity + ni - div,
        debt: bd + debt,
        other,
      });
      years.push(r);
      prev = r;
      ts = s;
      bs = b;
    }
    const last = years[4],
      tv = ((last.fc * (1 + a.terminal)) / (w - a.terminal)) * last.df,
      stv = (last.benefit / w) * last.df;
    sy += stv;
    const dcf = pv + tv,
      fair = (dcf - net) / T.shares,
      max = (dcf + sy - net) / T.shares / (1 + a.fee),
      npv = dcf + sy - ev - fees,
      lev = (open.debt - open.cash) / (B.ebit + B.da + ebitda);
    return {
      a,
      w,
      ke,
      price,
      offer,
      ev,
      fees,
      stock,
      issue,
      debt,
      syn,
      dtl,
      gw,
      other,
      open,
      years,
      pv,
      tv,
      sy,
      stv,
      dcf,
      fair,
      max,
      npv,
      lev,
      multiple: ev / ebitda,
    };
  }
  function simulation(n = 10000) {
    let seed = 42682;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    let z = [],
      w = model().w;
    for (let i = 0; i < n; i++) {
      let k = rand() * 1.5;
      z.push(
        model({
          buys: 8 * k,
          admin: 6 * k,
          cross: 20 * k,
          growth: 0.01 + 0.07 * rand(),
          margin: 0.13 + 0.04 * rand(),
          w: w - 0.01 + 0.02 * rand(),
        }).npv,
      );
    }
    z.sort((a, b) => a - b);
    return {
      z,
      win: z.filter((v) => v >= 0).length / n,
      p: [0.1, 0.5, 0.9].map((q) => z[Math.floor(q * n)]),
    };
  }
  return { data, B, T, td, bd, net, ebitda, base, peers, model, simulation };
})();
if (typeof module !== "undefined") module.exports = Atlas;
