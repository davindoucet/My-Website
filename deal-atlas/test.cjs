const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  vm = require("node:vm");
const { model, data, simulation, base, T } = require("./model"),
  { pages, need, scenarios } = require("./research");
const eq = (a, b, tol = 1e-7) => assert(Math.abs(a - b) < tol, a + " and " + b + " differ");
const cache = vm.runInNewContext(
  fs.readFileSync(__dirname + "/data.js", "utf8") + ";JSON.stringify(FACTS)",
);
assert.equal(cache, JSON.stringify(data));
assert.equal(pages.length, 25);
assert.equal(data.screen.length, 28);
assert.equal(data.screen.filter((a) => a[2] > 0 && a[3] !== null).length, 27);
const b = model();
eq(b.npv, -318.31810750755);
eq(b.max, 47.7688368992);
eq(b.w, 0.08512);
eq(model({ premium: b.max / base.px - 1 }).npv, 0);
eq(model({ buys: need - 12 }).npv, 0);
assert.throws(() => model({ w: 0.025 }));
for (let [_, change] of scenarios)
  for (let premium of [0, 0.1, 0.25, 0.5])
    for (let stock of [0, 0.3, 0.7, 1]) {
      let r = model({ ...change, premium, stock });
      if (r.debt < 0) r = model({ ...r.a, cash: r.debt + r.a.cash });
      eq(r.open.check, 0);
      eq(r.a.cash + r.stock + r.debt, r.offer + r.fees + T.current + T.long + T.debtDiscount);
      eq(r.npv, (r.max - r.price) * (1 + r.a.fee) * T.shares);
      assert(r.debt >= -1e-7);
      for (let row of r.years) {
        eq(row.check, 0);
        eq(row.pf, row.ni / (169.219 + r.issue));
      }
    }
assert.deepEqual(simulation().p, simulation().p);
eq(simulation().win, 0.056);
assert(b.years[0].delta < 0 && b.years[2].delta > 0);
console.log("Data and financial checks passed for 48 cases and 10,000 seeded draws.");

// Isolate integration costs with no synergies and a 40% then 60% payment schedule.
const noGains = { buys: 0, admin: 0, cross: 0, w: 0.10, tax: 0.25, i1: 0.40 };
const costOnly = model({ ...noGains, integration: 30 });
const costPV = 0.75 * (12 / 1.10 + 18 / 1.10 ** 2);
eq(costOnly.sy, -costPV);
eq(model({ ...noGains, integration: 0 }).npv - costOnly.npv, costPV);
