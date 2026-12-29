[![Yield Atlas · U.S. Treasury yield curves](cover.svg)](https://davindoucet.com/#atlas)

[**Open Yield Atlas ↗**](https://davindoucet.com/#atlas) · [Portfolio](https://davindoucet.com/) · [Payoff](https://davindoucet.github.io/Finance-Calculator/) · [Daymark](https://davindoucet.com/daymark/)

# Yield Atlas

A bilingual portfolio and interactive study of U.S. Treasury yields by Davin Doucet.

Open `index.html` directly in a current browser. All charts are drawn locally with Canvas 2D. No API keys, build step, analytics, or runtime dependencies are required. The repository root is ready for GitHub Pages.

## Try it

- Move clockwise around the homepage illustration to scroll through month ends. Click a point to open that month. The shape is decorative, and the ten-year yield in the caption comes from the data.
- On the surface, time moves left to right, the eight maturities run front to back, and height represents the annual par yield. Hover to preview a cross-section. Click or tap to select it. Front view collapses the maturity axis.
- Use the time slider, arrow keys, or Shift + left/right outside the slider to move by a year. Playback runs at six months per second at 1×.
- Choose **Compare** to pin a reference. The solid line shows the selected month and the dashed line shows the reference. Changes are selected minus reference. Open **View rates** for all observations and dates. A comparison can be reopened with a fragment like `#atlas/2023-06/2011-01`.
- **Stress test bonds** uses the selected month, independent of the pinned comparison. Move the pointer over the graph or adjust the slider to shock both yields at once.

## Data

[U.S. Treasury archive](https://home.treasury.gov/interest-rates-data-csv-archive/) and [daily Treasury par yield curves](https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve). This is a fixed historical sample of 443 consecutive month ends, January 1990 through November 2026. Use the last published observation of each month. No missing rates are imputed.

Run `python3 tools/build_rates.py` to regenerate `rates.js` from Treasury CSVs. To use a cached source directory, pass its path as an argument. It must contain 1990-2024.csv, 2025.csv, and 2026.csv. Observations are stored in integer basis points. The CSV download converts yields to annual percentages. The spread is ten-year minus two-year in basis points. Orange timeline sections indicate negative spreads. Rankings cover only the sampled observations. Maturities are equally spaced categories, with monotone cubic interpolation for visual continuity. All readouts use observed points.

## Rate shock model

Each hypothetical USD 10,000 bond starts at par on a coupon date. The nominal annual coupon equals the observed par yield for that maturity. For each shock, discount the original semiannual coupons and final principal at the shocked annual yield divided by two. A zero shock returns par. The implementation works at zero or negative simulated yields. The scenario is instantaneous, with no accrued interest, taxes, fees, credit spread changes, or passage of time. It illustrates sensitivity to interest rates and does not model a realized investment return. See [TreasuryDirect](https://www.treasurydirect.gov/marketable-securities/treasury-notes/) and the [SEC bulletin on interest rate risk](https://www.sec.gov/investor/alerts/ib_interestraterisk.pdf).

Run `node tools/check.mjs` to verify the sample, interpolation bounds, and both bond prices for every integer shock between −200 and +200 basis points against an independent annuity calculation.

## Companion project

The [Daymark demo](daymark/) is served from this domain. Its source of record and scheduling tests live in [calendar-task-scheduler](https://github.com/davindoucet/calendar-task-scheduler/tree/main/frontend/public/daymark). To update the demo, copy that directory into this repository's `daymark/` directory.
