# GFS 4 handoff: checkout, New Finds, Underground Top 100, radio hearts and location (2026-12-18)

Session: GFS 4, "Membership, checkout and New Finds" (Claude Code session_01Au68b1iEfrQRz5Vu2BEBTc), under the GeekFon Society Overview (session_01Au68b1ZaH7Cj8HeXHuQW2h). Dec 14 to Dec 18, 2026. Playbook: `gfs-marketing-launch` (brand `geekfon-society`). Wrapped per canon-wrap-up-standard at Sean's Dec 18 refresh.

## Read first

```sql
-- this session's playbook rows
select created_at, kind, body from playbook_records
 where slug = 'gfs-marketing-launch' and author = 'Logan' and created_at > '2026-12-14' order by created_at;
-- the checkpoint for this wrap
select * from brief_checkpoints where brand_slug = 'geekfon-society' order by created_at desc limit 1;
```

## Ledger (every item, and where it is stored)

| # | Item | State | Stored at |
|---|------|-------|-----------|
| 1 | Current-state check Dec 14: album checkout live (real Stripe live session), Society checkout not live, /new-talent 404 | Done | playbook_records 5bdea681 |
| 2 | Society payments PR #20 (owned by session GFS 2): $11/mo + Founding $111, test-mode proven | OPEN, not merged | PR #20, branch `claude/society-payments`, docs/society-payments.md on that branch |
| 3 | Fix on PR #20: monthly members were shown as owning every album; now stream all, own and download only what they bought, Buy stays | Pushed (c323418), not merged | playbook_records 5bdea681 |
| 4 | New Finds: /new-finds (was /new-talent, redirects), How was it made, terms v2026-12-14, takedown form, staff queue /dashboard/new-finds | LIVE, PR #22 (247a740) | playbook_records 4dec4602; migration supabase/migrations/20261214_gfs_new_finds.sql |
| 5 | New Finds terms (Sean approved Dec 14) | LIVE on the page | components/radio2/NewTalentView.tsx (NewFindsTerms) |
| 6 | Reid Calloway review of the terms | Done | bench_calls (mode review, Dec 14); 2 legal_questions rows (radio performance licensing; DMCA agent) |
| 7 | Live upload test on geekfon.ai (real WAV, row and file confirmed) | Done | playbook_records 4dec4602 |
| 8 | Join copy: no "stream the whole catalog", no founding-season hedge, "Your own fan community ... keep 95%" | OPEN, not merged, waits on Sean | branch `claude/society-join-copy` (88297cf); playbook_records 68c8f2d0 |
| 9 | Underground Top 100: submit, rules check, listen-to-vote, the Door, nightly chart, 17 rule tests, chart SQL proven | OPEN, not merged, waits on Sean | branch `claude/underground-top100` (5231f17); docs/underground.md on that branch; migration 20261214_gfs_underground.sql (applied); playbook_records d16f274e |
| 10 | Underground preview with sample songs (?demo=1, never on geekfon.ai) | Done | branch `claude/underground-top100` |
| 11 | Radio listening numbers for Sean (Dec 17) | Done | playbook_records 099027e2 |
| 12 | Anonymous hearts (counted for everyone, saved to the account when signed in) and listener city, region, country | LIVE, PR #26 (2b0cba0) | playbook_records d77d08aa; migration 20261217_gfs_radio_hearts_geo.sql (applied); privacy policy updated |
| 13 | [TEST] data | Held by the Overview | 3 submissions + 1 takedown, see below; playbook_records 4950280c |
| 14 | Not built: New Finds picks playing on a radio channel; pick and decline emails; public Top 10 by hearts; Underground radio station | Backlog | playbook_records 4950280c |

## Live, as of Dec 18 morning

- https://geekfon.ai/new-finds and staff queue https://geekfon.ai/dashboard/new-finds. 0 real submissions so far.
- Hearts and location: Radio Listeners panel on https://geekfon.ai/dashboard (Hearts total, Most hearted, Where they're listening). 3 listening sessions since the deploy, all with location, all team devices; 0 real hearts yet.
- Not live: Society monthly and Founding checkout (PR #20).

## Open branches

- `claude/society-payments` (PR #20): owned by GFS 2. Go-live steps in docs/society-payments.md on that branch (live prices, webhook events, billing portal, remove test endpoint).
- `claude/society-join-copy`: ready, waits on Sean's go.
- `claude/underground-top100`: ready on preview, waits on Sean's go. At launch, schedule the nightly chart (docs/underground.md) and add /underground to the sitemap and rail.

## [TEST] data still in the database (the Overview asked to leave it)

- gfs_new_talent_submissions: "[TEST] Logan Test Artist" (Nov 15, mp3 in bucket gfs-new-talent), "[TEST] New Finds E2E" (Dec 14), "[TEST] Live upload" (Dec 14, wav in bucket gfs-new-talent).
- gfs_new_finds_takedowns: "[TEST] New Finds E2E" (Dec 14).
- Hearts test device `zz-hearttest-1217` is marked team, so it is out of every count.

## Needs Sean

1. Go on the join copy (branch `claude/society-join-copy`), so the Apply page sells joining and your own fan community, not streaming.
2. Go on the Underground Top 100 (preview branch `claude/underground-top100`), best right after Society checkout is live so members can vote.
3. Whether the unsigned phone with 12 hours of listening is his; if so, open https://geekfon.ai/?team=1 on it once.

## Next (recommended order)

1. Society checkout live (GFS 2, PR #20), then test a signed-in member voting in the Underground.
2. New Finds picks play on GeekFon Radio (the radio schedule is in lib/server/radio.ts; picks are in gfs_new_talent_submissions.picked_song_titles), then the pick and decline emails.
3. Public "Top 10 most hearted" countdown from radio_heart_top once a few days of hearts exist.
