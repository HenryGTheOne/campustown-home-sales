# College Town Housing Observatory

## What this site is for

An interactive guide to completed home sales around university campuses, for students, homebuyers, and readers comparing college-town housing markets. Ten questions explore prices, market timing, property taxes, seasonality, and distance to campus. The Explorer provides geographic and home-feature filters, campus comparisons, shareable filter links, and a sortable sales table. The Insights section discusses data quality and working with a coding agent.

## Live site

[Visit the College Town Housing Observatory](https://henrygtheone.github.io/campustown-home-sales/)

## Data notes

The site reads `data/college_town_home_sales.csv` directly in the browser. The dataset contains 35,442 sales around 11 campus areas across 18 cities. Campus areas use `university`, and cities combine `city` and `state`.

- Valid sale prices range from $10,000 to $5,000,000, inclusive. This scope applies to the Explorer and questions except Q2, the all-row ranking in Q3, and Q9, which explicitly use all prices.
- Median is the default summary. Q2 compares mean and median, and Q3 ranks city means. Displayed prices are rounded to whole dollars after calculation.
- Days on market equals `contract_date - list_date` in days. Both dates must be present. Missing dates never count as zero days.
- Tax burden is `sum(tax_annual_amount) / sum(sale_price)`, expressed as a percentage. Included rows must have valid prices and annual tax strictly greater than zero and strictly less than 10% of the sale price.
- Missing feature values are Unknown. Date-dependent calculations use only the dates they require. Q9 uses all rows with a sale date, grouped by closing year and month.
- Each `listing_id` represents a sale. Repeated street addresses are retained. ZIP codes, county FIPS codes, and parcel numbers remain text.
- Distance to campus is straight-line distance. Reported property types are unreliable. Extreme prices, missing listing dates, and unverified source records affect interpretation.

The original dataset files are preserved. Full definitions and limitations appear in `docs/data_description_sheet.md`. The independent Python reference calculations are in `scripts/verify_calculations.py`.

## Tools used

- ChatGPT Codex Cloud with GPT-6 Astra for implementation, refinement, and verification.
- Plain HTML, CSS, and JavaScript for the single-page website.
- Papa Parse 5.4.1 for CSV parsing.
- Plotly.js 2.35.2 for interactive charts and the geographic map, with a local geography asset.
- Google Fonts for Plus Jakarta Sans and Inter.
- Python standard-library CSV, statistics, and date tools for independent calculations.
- Node.js and Playwright with Chromium for browser checks.
- GitHub Actions and GitHub Pages for publishing repository files when changes reach `main`.

## Citation

College-town home sales dataset, version 1.0 (2026). University of Illinois-Deloitte Foundation Center for Business Emerging Technologies. Data collected March 2026.
