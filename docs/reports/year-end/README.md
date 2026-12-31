# Year-end marketing report: template v1

One brand-agnostic template for every LESARUSS brand and for clients who buy the feature. GeekFon Society 2026 is the first fill; Vegans Explore is next.

## Parent

- Structure: the LESARUSS `Report` template (templates table, type `document`, subtype `report`, id `ad6b08e9-b7a4-4733-abce-1b32fd65280d`: title, brand, period, summary, findings, author).
- Look: the LESARUSS house tokens from the Story Chapter shell (templates id `d877d660-b71c-4e74-b464-c8f0139149b0`): Montserrat, `#1A1A1A`, accent `#F69820`, accent text `#7d4a00`. A brand overrides `theme.band` and `theme.accent` in its data file.

## Baseline (BOSS, Dec 28, 2026)

- Investor updates: Y Combinator's format (KPIs, growth, highlights, lowlights, asks), lead with the news, share lowlights early because they build trust ([Carta](https://carta.com/learn/startups/fundraising/investors/investor-updates/), [Visible](https://visible.vc/blog/investor-updates/)).
- Annual marketing reports: one-page executive summary, goals and KPIs, channel analysis, candid lessons, next-year plan tied to company strategy ([Improvado](https://improvado.io/blog/build-comprehensive-annual-marketing-reports), [Supermetrics](https://supermetrics.com/blog/annual-marketing-sales-report), [Talkwalker](https://www.talkwalker.com/blog/end-of-year-marketing-report)).
- Our call: build on both. Cover with key figures and one chart, then summary, temperature of the brand, the story, quarter by quarter, channels, what worked (highlights), what did not (lowlights), next quarter with every undecided item marked Proposed, asks, and a data section that names every gap instead of estimating.

## Sections (fixed order)

Cover and KPIs, chart, Summary, Temperature, The story, By quarter, Channels (plus a social table), What worked, What did not, Next quarter (with a weekly scorecard), Asks, Data and sources.

## Rules the data file must follow

1. Every number names its source; a number we do not have goes in `data.gaps`, never into a tile.
2. Team and test rows are removed before counting (members, submissions, plays).
3. Anything not decided carries `"status": "Proposed"`; only Sean's recorded decisions carry `"Locked"`.
4. No em or en dashes (the build refuses them), Vegan capitalized, dates named, times Eastern.
5. Run PROOF (Provenance, Recompute, Opposition, Observe, Fit) before the owner sees it.

## Build

```
node docs/reports/year-end/build.mjs docs/reports/year-end/data/<brand>-<year>.json out/index.html
```

Then publish `out/index.html` as the report page and log the link to the brand's playbook.

## Fills

| Brand | Data file | Status |
|---|---|---|
| GeekFon Society, 2026 | `data/geekfon-society-2026.json` | Final, approved by Sean Dec 31, 2026 (after BOSS, PROOF and a five-member panel); live in HQ Insights |
