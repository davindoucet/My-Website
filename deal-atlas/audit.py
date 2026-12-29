"""Independent base-case and stress test. Only Python's standard library is needed."""
import csv
import json
import math
import subprocess
import xml.etree.ElementTree as ET
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent
web = json.loads(subprocess.check_output([
    'node', '-e', """const {model,simulation}=require('./model');
    const {need,bracket}=require('./research');
    console.log(JSON.stringify({base:model(),sim:simulation(),need,bracket}))"""
], cwd=ROOT))
base = web['base']

def check(actual, expected):
    if not math.isclose(actual, expected, abs_tol=1e-7, rel_tol=1e-10):
        raise AssertionError((actual, expected))

# Filing inputs in USD millions. Use Close, not the dividend-adjusted series.
target, buyer = 47.75, 81.97
shares = 26.312842
old_debt = 310.750
check(old_debt, 23.125 + 284.406 + 3.219)
net = old_debt - 35.083
bid = target * 1.25
equity = shares * bid
fees = equity * .015
stock = equity * .30
new_debt = .70 * equity + fees + old_debt - 300
issue = stock / buyer
after_tax = .76
wacc = .8 * (.04 + 1.10 * .05) + .20 * .06 * after_tax
cost = equity + net + fees

def price_case(g, margin, disc, scale):
    # Closed-form growing cash-flow stream, separate from the JS projection loop.
    first = 682.389 * ((1 + g) * (margin * after_tax + .005) - .22 * g)
    q = (1 + g) / (1 + disc)
    forecast = first / (1 + disc) * (1 + q + q*q + q**3 + q**4)
    terminal = first * q**4 * 1.025 / (disc - .025) / (1 + disc)
    # Flat annual gains from year 3, with the first two net benefits priced separately.
    gross = 20 * scale
    benefit = after_tax * ((.3 * gross - 18) / (1 + disc)
                + (.7 * gross - 12 + gross / disc) / (1 + disc)**2)
    return forecast + terminal + benefit - cost, forecast + terminal, benefit

npv, ev, synergies = price_case(.05, .15, wacc, 1)
ceiling = (ev + synergies - net) / 1.015 / shares
need = 20 * (1 - npv / (synergies - price_case(.05, .15, wacc, 0)[2]))
check(web['need'], need)
for label, value in dict(w=wacc, price=bid, offer=equity, fees=fees, stock=stock,
                         issue=issue, debt=new_debt, ev=equity+net, npv=npv,
                         sy=synergies, dcf=ev, fair=(ev-net)/shares, max=ceiling,
                         gw=equity-(414.723-257.972-3.219+152),
                         lev=(new_debt+24.696-624.083-35.083+300)/(732.230+123.072)).items():
    check(base[label], value)
for i, multiple in enumerate([13.18,13.28,15.73,18.11]):
    check(web['bracket'][i], (multiple*(95.363+27.709)-net)/shares)
for t, row in enumerate(base['years'], start=1):
    b = 2236.604*1.04**t
    s = 682.389*1.05**t
    gains = [6,14,20,20,20][t-1]
    spending = [18,12,0,0,0][t-1]
    earnings = (.28*b + .03*624.083 - .06*24.696)*after_tax
    increment = (.15*s + gains - spending - 20 - .03*300 - .06*new_debt)*after_tax
    diluted = (earnings+increment)/(169.219+issue)
    check(row['pf'], diluted)
    check(row['delta'], diluted/(earnings/169.219)-1)
    check(row['assets'], row['other'] + row['debt'] + row['dtl'] + row['equity'])
    check(row['sales'], b + s + gains)
    check(row['fc'], s*(.15*after_tax + .005 - .22*.05/1.05))

def sequence():
    state = 42682
    while True:
        state = (1664525 * state + 1013904223) % (2**32)
        yield state / 2**32
rng = sequence()
draws = []
for i in range(10000):
    mult, g, margin, disc = (next(rng) for _ in range(4))
    draws.append(price_case(.01+.07*g, .13+.04*margin, wacc-.01+.02*disc, 1.5*mult)[0])
assert len(web['sim']['z']) == len(draws)
for actual, expected in zip(web['sim']['z'], sorted(draws)):
    check(actual, expected)
check(web['sim']['win'], sum(x>=0 for x in draws)/len(draws))

with (ROOT/'files/ledger.csv').open() as file:
    ledger = list(csv.DictReader(file))
assert all(entry['Filed'] <= '2026-03-31' for entry in ledger)
facts = json.loads((ROOT/'facts.json').read_text())
for issuer, name, revenue, ebit, cik in facts['screen']:
    for value in (revenue,ebit):
        if value is not None:
            assert any(r['Issuer']==issuer and r['FY']=='2025' and math.isclose(float(r['Reported']),value*1e6) for r in ledger)

with ZipFile(ROOT/'files/Deal-Atlas.xlsx') as book:
    names=[e.get('name') for e in ET.fromstring(book.read('xl/workbook.xml')).findall('.//{*}sheet')]
    def tab(name):
        root=ET.fromstring(book.read(f'xl/worksheets/sheet{names.index(name)+1}.xml'))
        return {r.get('r'):r.findtext('{*}v') for r in root.findall('.//{*}c')}
    summary=tab('Summary')
    for key, value in [('C6',bid),('C7',(ev-net)/shares),('C8',ceiling),('C9',equity+net),('C11',npv)]:
        check(float(summary[key]),value)
    assert summary['C26']=='OK'
    for name, symbol in [('Graco','GGG'),('Gorman','GRC')]:
        sheet=tab(name)
        for year, col in enumerate('CDEFG', start=2021):
            for line in [6,7,8,9,10,15,16,18,19,22,23,24,25,26,27]:
                value=float(sheet[col+str(line)])
                assert any(r['Issuer']==symbol and int(r['FY'])==year and math.isclose(float(r['Reported']),value*1e6) for r in ledger), (name,year,line)
print(f'Independent checks passed for 150 historical cells, 5 forecast years and {len(draws):,} simulations.')
print(f'Bid {bid:.4f} | Ceiling {ceiling:.5f} | Buyer NPV {npv:.4f}m | Nonnegative draws {sum(v>=0 for v in draws)}')
