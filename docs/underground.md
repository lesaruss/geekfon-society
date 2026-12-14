# The Underground Top 100

Sean, 2026-12-14 (playbook_records f62eb6ed on gfs-marketing-launch): build order 1 checkout, 2 New Finds, 3 the Underground Top 100.
Rules from Session 1's draft (docs/concepts/society-discovery-engine-v1-2026-12-14.md, section 4, branch claude/gfs-society-discovery-engine).

## How it works
- Members ($11 a month `society` or Founding `founding`) submit at geekfon.ai/underground: artist name, title, song (1 to 8 minutes), cover art, AI / Human / both, rights confirmed. Up to 3 songs pending or live, one new song a week. Names matching a GeekFon roster artist are refused; staff accounts cannot submit.
- A person checks the RULES, not taste, at geekfon.ai/dashboard/underground. Approve sets `live` and `live_at`.
- The Door: 7 days from `live_at` the song is in New Arrivals (random order per visitor, seeded) and cannot chart. Votes cast in the Door still count afterward if inside the 7-day window.
- Voting (`/api/underground/vote`): members only, 10 a day, one per song per day, never your own, only after 30 seconds of listening that Eastern day. Listening credit (`/api/underground/listen`) never exceeds wall time since the first ping that day. Trust weight 0 for a member's first 7 days (from `gfs_members.tier_updated_at`), else 1. Weights are never shown.
- Chart: `gfs_underground_rebuild(day)` sums weights from day-7 to day-1, top 100 with score > 0, tie goes to the song live first. Records previous rank, weeks on, first chart day and peak. Songs 84+ days after first charting become `alum`.
- Rules in code: `lib/underground.ts` (tests: `tests/underground.test.mjs`). Server: `lib/server/underground.ts`, `app/api/underground/*`, `app/api/admin/underground/*`. Tables and function: `supabase/migrations/20261214_gfs_underground.sql` (applied). Bucket: `gfs-underground` (private, signed URLs).

## Proven
- 17 rule tests pass.
- Chart function run in a rolled-back transaction (2026-12-14): ranks by 7-day weighted votes, a vote 8 days back ignored, tie broken by earlier live, Door song excluded, zero-weight vote ignored, 12-week song retired to alum, prev rank, weeks and peak recorded.

## At launch (after Sean's yes)
1. Merge, then schedule the nightly chart at 12:05 AM Eastern (EST, 05:05 UTC):
   `select cron.schedule('gfs-underground-chart', '5 5 * * *', $$select public.gfs_underground_rebuild()$$);`
   (In daylight time this runs at 1:05 AM Eastern; same Eastern date, fine.)
2. Add `/underground` to app/sitemap.ts and a rail link.

## Not built yet
- The Underground radio station playing the Top 100 (the radio schedule lives in lib/server/radio.ts).
- Bot and ring detection beyond the 7-day trust weight; chapters (Chapter Top 25); member profiles linking to their Underground songs.
