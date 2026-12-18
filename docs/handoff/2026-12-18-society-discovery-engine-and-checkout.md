# Handoff: Society discovery engine and the membership checkout go-live (2026-12-18)

Session: session_01Au68azZnPuWHQQbdD67eDT (GeekFon Overview Session 1 of 5). Parent: GeekFon Overview, session_01Au68b1ZaH7Cj8HeXHuQW2h, [overview page](https://claude.ai/artifact/8WaHaeLfBHo5o48qMT46jX).
Wrapped on the Overview's Refresh (canon-refresh-standard, Sean, Dec 18). No new work started at wrap.

## What this session did

1. **Concept draft (V, Dec 14).** [docs/concepts/society-discovery-engine-v1-2026-12-14.md](../concepts/society-discovery-engine-v1-2026-12-14.md): position line, BOSS baseline (MySpace, SoundCloud, Bandcamp, Product Hunt, Suno Explore, Deezer AI upload data), Underground Top 100 rules, Society rules 7 and 8, chapters by sound. Bench call logged (bench_calls 456c2254: Noor Whitaker, Reid Calloway, Marisol Vance).
2. **Sean overrode the "Founding Season" plan the same day** (playbook_records f62eb6ed, his words): build now, do not plan around missing pieces. Doors open Jan 1, or sooner if the pending pieces ship first. Order: (1) $11 a month and $111 Founding checkout, (2) New Finds, (3) Underground Top 100. The product for artists is running their own paid fan community on GeekFon (for example a monthly live listening room), GeekFon takes 5%. Every post points somewhere we can earn. Sean's industry notes are internal only. **The Founding Season section of the concept draft is superseded by this decision.**
3. **Sean: "Go ahead Logan, build the membership checkout."** Checked first: it was already built (PR #20, the earlier "GFS 2: Society payments" session, proven in Stripe TEST Dec 12). Nothing rebuilt. The Overview confirmed this session owned the go-live, which was held on Sean's yes to the renewal wording.

## State at wrap (checked 2026-12-18)

- [PR #20](https://github.com/lesaruss/geekfon-society/pull/20) `claude/society-payments`, head c323418: **open, not merged, now has a merge conflict** with main in `components/radio2/YouView.tsx` (main moved on with #24, #25, #26). Was clean on Dec 14.
- **Sean has not answered the renewal wording** (no playbook record after Dec 14). Nothing charges a real card.
- New Finds: merged to main as #22 (Dec 14).
- Underground Top 100: built by Session 4 on branch `claude/underground-top100` (26eeba5), preview only, waiting on Sean (playbook record Dec 14 10:34).
- Watch: [PR #25](https://github.com/lesaruss/geekfon-society/pull/25) put the native app on in-app purchases instead of Stripe. The membership in the app must match the web $11 and $111 plans; check this before go-live.

## The wording waiting on Sean

Under the $11 button (and beside Stripe's pay button):
> $11 today, then $11 every month on the same date until you cancel. To cancel, go to geekfon.ai/you and choose Manage membership; you won't be charged again and you keep access to the end of the month you paid for. No refunds for part of a month. Albums you buy stay yours.

Under the $111 button:
> One payment of $111. It never renews and you won't be charged for it again. Founding membership closes January 31.

Recommendation given: approve as written (standard monthly practice). Default: hold go-live until his yes.

## Next session, in order

1. Resolve the `YouView.tsx` conflict on `claude/society-payments` (keep main's #25/#26 changes plus the Manage membership button), and rerun `npm test`.
2. Get Sean's yes on the wording above.
3. Go live per [docs/society-payments.md](https://github.com/lesaruss/geekfon-society/blob/claude/society-payments/docs/society-payments.md) "Going live": live prices via the once function, add the three subscription webhook events, live billing portal, remove the test endpoint and branch-scoped env, merge, then **one real application end to end** (approve, email, pay, tier read-back) before calling it done.
4. Card fee check (V, Dec 14): on member fan subscriptions, 5% of $11 is $0.55, below the roughly $0.62 card fee. The artist-side (Stripe Connect) build must charge fees to the connected account. Default: the artist pays processing fees.

## Records

playbook_records on gfs-marketing-launch: 0c2d811d (concept draft), f62eb6ed (Sean decision), plus the wrap record. bench_calls 456c2254. stream_events 30080328, f6e20c5f.
