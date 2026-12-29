// Run with node tools/check.mjs. Only Node's standard library is required.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = ['rates.js', 'charts.js', 'bonds.js']
  .map(file => readFileSync(new URL('../' + file, import.meta.url), 'utf8')).join('\n');
const {treasury, spread, sample, bondPrice} = runInNewContext(
  source + '\n({treasury, spread, sample, bondPrice})',
  {matchMedia: () => ({matches: true})}
);
assert.equal(treasury.length,443);
const spreads = treasury.map((_,i)=>spread(i));
assert.equal(Math.min(...spreads),-106);
assert.equal(Math.max(...spreads),284);
assert.equal(spreads.filter(s=>s<0).length,48);

let checks = 0;
for (const [i,row] of treasury.entries()) {
  assert.equal(row[0].slice(0,7), new Date(Date.UTC(1990,i,1)).toISOString().slice(0,7));
  assert.equal(row.length,9);
  assert.ok(row.slice(1).every(Number.isInteger));
  for (let j=0; j<8; j++) {
    assert.equal(sample(row,j),row[j+1]);
    if (j===7) break;
    const lo = Math.min(row[j+1],row[j+2]);
    const hi = Math.max(row[j+1],row[j+2]);
    for (let k=1; k<12; k++) {
      const v = sample(row,j+k/12);
      assert.ok(lo<=v && v<=hi);
    }
  }
  for (const [years,coupon] of [[2,row[4]],[10,row[8]]]) {
    let previous = Infinity;
    for (let shock=-200; shock<=200; shock++) {
      const r = (coupon+shock)/20000;
      const n = years*2;
      const principal = 10000*(1+r)**(-n);
      const annuity = r===0 ? n : (1-(1+r)**(-n))/r;
      const expected = principal + annuity*coupon/2;
      const actual = bondPrice(years,coupon,shock);
      assert.ok(Math.abs(expected-actual)<1e-6);
      if (shock===0) assert.ok(Math.abs(actual-10000)<1e-6);
      assert.ok(actual<previous);
      previous=actual;
      checks++;
    }
  }
}
console.log('Verified',treasury.length,'curves and',checks,'bond prices.');
