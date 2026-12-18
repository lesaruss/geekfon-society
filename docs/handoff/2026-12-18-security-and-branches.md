# GeekFon: security fix, drafts guard, Insights migrations, branch triage (handoff 2026-12-18)

Workstream 5 of the GeekFon Overview (goal: a clean, safe geekfon.ai for the Jan 1 2027 Society launch). Session: https://claude.ai/code/session_01Au68b2pMYv4G8m2hPpfMXM. Times Eastern.

## Done

- **Draft news leak fixed and live.** [PR #17](https://github.com/lesaruss/geekfon-society/pull/17), merged as `a38a13f` on 2026-12-12. `/<artist>/news/<slug>` and `/classic/<artist>` drop draft news on the server, so a draft URL 404s and no draft reaches the browser. Proven first on the Vercel preview, then on production: [test draft URL](https://geekfon.ai/roxanne/news/zz-draft-privacy-check) 404, [Who is Roxanne](https://geekfon.ai/roxanne/news/who-is-roxanne) 200 with no draft in its payload. Test draft removed from Roxanne (back to her 3 articles). error_registry `GFS-NEWS-DRAFT-LEAK` resolved.
- **Audit of every other path** where `profile.news` reaches the client: `/<artist>`, `/roster`, `/pulse`, `/api/pulse` (all through `lib/server/artistPage.ts`, which filters drafts and picks fields), radio/home/chat/depot APIs (pick fields, no news), `sitemap.ts` (no article URLs), `pulse_content_public` view (published and approved only). All clean.

## Open

- **[PR #19](https://github.com/lesaruss/geekfon-society/pull/19), drafts guard. NOT applied, NOT on main.** `supabase/migrations/20261212_gfs_artist_news_drafts.sql` exists only on branch `claude/news-drafts-private-table`. Checked 2026-12-18: no `gfs_artist_news_drafts` table, trigger or function in Supabase. 0 drafts in any profile today.
  - Why: `gfs_artists.profile` is SELECT-able by anon and authenticated (policy `using true`), and the anon key ships in the site bundle, so a draft kept in `profile.news` is readable from the Supabase REST API.
  - What it does: a trigger on `gfs_artists` moves any news item with `draft: true` or `"true"` into `gfs_artist_news_drafts` (RLS on, service role only). Publishing is unchanged. No grants on `gfs_artists` change, so `/dashboard/top10` (reads profile in the browser) and the seanarussell.com embed keep working.
  - Proof still to run: one rollback-only DO block on a temp copy of Roxanne's row (checks listed in the PR). On 2026-12-12 the Supabase branch (needs a cost confirmation) and the rollback check both timed out on approval prompts, so nothing ran. The Overview took the proof over; no result came back to this session.
  - HQ scope: no HQ code reads or writes `profile.news`. Writers that read the whole profile and write it back (`app/api/admin/pulse-feature`, `app/api/admin/release-schedule`, HQ `supabase/functions/migrate-artist-images`) are safe with the trigger. After it lands, add one canon line: drafts are reviewed in `gfs_artist_news_drafts`.
- **[PR #18](https://github.com/lesaruss/geekfon-society/pull/18), Insights migrations record.** Files only, no DB change. `radio_insights()`, `gfs_member_insights()` and `gfs_team_accounts` have been live since 2026-11-28 and HQ BrandDesk reads them (`lesaruss-hq/lib/radioInsights.ts`). Source branch `claude/focused-bardeen-p2nnef`; its old admin UI was left out because admin lives in HQ.
- **VOW playbook line.** lesaruss-hq branch `claude/blissful-feynman-7gbs1r`, one line in `tools/playbook-tracker/playbooks.json`, waiting on Sean's go.

## Needs Sean

- Delete the stale branches below (recommend yes; default delete nothing). Merge PR #18 (recommend yes). VOW playbook line go.

## Branch triage (by content, not commit count; main's history was rewritten at a 2026-11-17 snapshot)

### Fully on main: safe to delete (27)
geekfon-pulse-about-1796717248, home-all-artists-1796685167, nightly-fix-geekfon-speed-a11y, nightly-fix-gfs-wit-aria, geekfon-quiet-signin-marker, wonderful-cannon-8vruxk, practical-mayer-gjwbug, zen-fermat-qn9yr4, cool-carson-iwiyek, gifted-gauss-05caik, embed-fit-2, sleepy-brahmagupta-ebbr2t, clever-cerf-b0x50n, site-health-skyline, site-health-speed, exciting-mccarthy-xj1037, lucid-albattani-jw6tzi, jolly-pascal-6rezdq, gallant-bohr-8gz51k, funny-lamport-eiad5f, laughing-rubin-ozzmzx, festive-archimedes-02148r, happy-wozniak-jiivt3, geekfon/nav-safe-area-2026-07-14, geekfon-next, blissful-feynman-7gbs1r (this repo; 0 ahead), news-drafts-private (PR #17 merged). All `claude/` unless shown otherwise.

### Superseded: safe to delete (9)
nice-allen-udv0gu (by PR #17), focused-bardeen-p2nnef (by PR #18 and HQ), code-signin-session, embed-fit, player-dock-and-sizing, embed-artist-page (newer EmbedBridge on main), loving-cori-awaxvw, amazing-gauss-r5bx9z (old lockfile syncs), jolly-newton-aj2lb8 (October phone chat icon; homepage rebuilt since).

### Merged since 2026-12-12: safe to delete (5)
geekfon-app-store-1765741000 (#25), new-finds (#22), radio-background-play (#23), radio-lockscreen-2 (#24), radio-hearts-geo (#26).

### Keep: unshipped work
quirky-maxwell-69aoeh (workstream 1), determined-fermat-o20wv0 (Back in the Day video), serene-volta-op2wjy (house sets), trusting-newton-24q2d8 (GeekFon News scripts), zen-noether-56biyk (xmas commercial tool), geekfon-release-work-m0rd4p (feed snippet tools), ecstatic-lovelace-x85qaa (New Talent page; New Finds #22 and the Apply form likely replace it, confirm before deleting), nice-shannon-79pjg2 (Sean A. Russell door mockups; move to the seanarussell site, then delete), case-study-publishing-6a1f8v (case studies page preview).

### Keep: open PRs or active since 2026-12-12 (owned by other sessions)
insights-migrations-record (#18), news-drafts-private-table (#19), society-payments (#20, open), geekfon-iap-1766000000, gfs-marketing-launch, gfs-social-plan-january, gfs-society-discovery-engine, practical-allen-d0fswd, society-join-copy, underground-top100.

## Next step

Run the PR #19 rollback-only proof, send the results to the Overview, apply after review, then add the drafts canon line. Nothing is deleted until Sean says go.
