# Deal Atlas · The price of flow

An interactive, hypothetical acquisition study by Davin Doucet. Graco considers buying Gorman-Rupp at a 25% premium. The offer increases modeled earnings per share in year three while reducing buyer value by $318.3m. The research explains why.

[**Play the case**](https://davindoucet.com/deal-atlas/?play=1) · [Test the bid](https://davindoucet.com/deal-atlas/#25) · [Committee memo](https://davindoucet.com/deal-atlas/files/Memo.pdf) · [Full research report](https://davindoucet.com/deal-atlas/files/Deal-Atlas.pdf) · [Excel model](https://davindoucet.com/deal-atlas/files/Deal-Atlas.xlsx)

Open `index.html` locally or host this folder as a static site. The site is static and runs offline in a modern browser. There are no API keys, cookies, trackers or third-party scripts. The PDFs, workbook and filing ledger sit in the [files folder](files/).

## Explore the case

- Play or pause with Space. Use the arrow keys, swipe, click a progress mark or open Chapters to move manually. Backward navigation pauses the story.
- Open Case notes to see how the scene was calculated. Clicking the visual pauses the report. Reduced motion starts in manual mode.
- In Deal lab, adjust the terms, compare three scenarios and download a CSV of the custom case. This does not change the base case in the report or the workbook.
- Drag the bid marker in the final scene to find the price where the buyer starts to lose value.

## Research basis

This retrospective study combines December 31, 2025 closing prices with annual filings available by March 31, 2026. The modeled closing date is January 1, 2026. The information set includes figures released after that date. This case does not represent a proposal by either company or provide investment advice.

### Evidence and assumptions

The [Graco 10-K](https://www.sec.gov/Archives/edgar/data/42888/000004288826000081/ggg-20251226.htm) and [Gorman-Rupp 10-K](https://www.sec.gov/Archives/edgar/data/42682/000119312526084820/grc-20251231.htm) are the primary references. I used the December 31 **Close** column for [GRC](https://finance.yahoo.com/quote/GRC/history/?period1=1767139200&period2=1767225600) and [GGG](https://finance.yahoo.com/quote/GGG/history/?period1=1767139200&period2=1767225600). Stock Analysis supplies the four peer multiples. The transaction terms, financing, operating forecasts and synergy assumptions are hypothetical.

| Base-case measure | Value |
| --- | ---: |
| GRC close | $47.75 |
| GGG close | $81.97 |
| Offer at a 25% premium | $59.69 |
| Enterprise purchase price | $1,846.2m |
| Standalone enterprise value | $1,406.9m |
| Present value of net synergies | $144.5m |
| Fees | $23.6m |
| Net value to Graco | −$318.3m |
| Break-even bid | $47.77 |

Dollar amounts are in USD. Calculations use unrounded values. The closing payoff uses $310.750m of principal. The $307.531m book amount excludes $3.219m of unamortized discount and issuance costs. The purchase allocation records that difference once.

### Method

1. Screen 28 industrial companies on FY2025 sales and reported operating income. Exclude Emerson for missing comparable operating income. Select from two buyers and two possible targets using products, channels and margin.
2. Estimate Gorman-Rupp's unlevered cash flows through 2030. Discount at 8.512% with 2.5% perpetual growth. Test against public peers and two transactions.
3. Add after-tax synergy value net of integration, subtract bid enterprise value and fees. Solve for the maximum equity bid that gives zero buyer NPV.
4. Model equity issuance, refinancing, purchase accounting, lost interest on cash and consolidation. Check the opening balance and five projected balance sheets. Excess cash accumulates. Refinance $310.75m of principal, including $3.219m above book debt.
5. Run 10,000 seeded sensitivity draws. The simulated frequency reflects selected ranges and independent draws. It is not a forecast of the probability of closing or of success.

The [report](files/Deal-Atlas.pdf) includes the investment committee memo on page 26, operating schedules, scenario assumptions, the conditional 100-day plan and a linked source register on page 46. The [workbook](files/Deal-Atlas.xlsx) exposes the formulas and assumptions. [Ledger](files/ledger.csv) preserves the unscaled SEC facts, filing dates, units and accession links.

## Code

- `model.js` calculates the deal, the share price ceiling, pro formas and the seeded distribution.
- `facts.json` contains the normalized filing data for Node. `data.js` embeds the same data so that a local browser does not need to fetch files.
- `research.js` supplies the narratives, exhibits, peer data, scenario definitions and source register.
- `art.js` draws the interactive streamline cover. `graphs.js` creates the vector exhibits.
- `player.js` handles navigation, timing, scenario controls, bid test and exports.

Run `node test.cjs` and `python3 audit.py` from this directory. The independent Python calculation verifies the bid and valuation, historical worksheet values, consolidated EPS and all simulated outcomes. It requires Node.js and the Python standard library. Use any static host to serve the folder as-is. The five file downloads do not load until requested on the web.
