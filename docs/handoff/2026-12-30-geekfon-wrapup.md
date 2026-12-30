# GeekFon wrap-up, Wed Dec 30, 2026

Sean was overwhelmed by too many side sessions. From here on, all GeekFon work runs in one conversation (GeekFon Society Overview). Side sessions open only if Sean asks for one, and each closes as soon as its work is done.

## Closed today (archived; they can be reopened)
Dec 18 Overview, GFS 2 (old app), GFS 6 (year-end report), GFS 7 (year-end video), Mobile app, Label in a box, Shamanic Resin trailer, Logan Video Studio build.

## Top 5
1. **Account deletion fix.** Branch `claude/gfs-account-delete-ledger-1798589837` (commit 426b892: route change plus migration `20261230_gfs_close_signin.sql`). Tested on preview. Merging needs Sean's yes. Apple may test deletion during review.
2. **Google Play.** Sean fills the 10 "Set up your app" items in Play Console, then presses Send for review. Release 1.0 (18) is waiting as a draft. iOS 1.0 (15) has been Waiting for Review since Dec 29 at 10:50 AM.
3. **Year-end video script.** Approve it in HQ Video Studio (script step). The final is due Jan 2.
4. **Label in a box, part 2.** Agreement, consent, Stripe and the view-only partner link are on the preview branch. Next: re-apply migration `219_house_share_tokens`, merge, then a Stripe test-mode walk. Sean confirms the Label Box price ($3,500 for the lead artist plus $1,250 per added artist). An attorney checks the agreement before any real manager signs.
5. **Shamanic Resin trailer.** Sean checks the casting step, then the first shot still plan and its credit cost. 82 of the 600 credits are used.

## Parked, with defaults
- Year-end History items (the 2009 panda art, the meetup group's dates) stay marked "to confirm" after Dec 31.
- The RevenueCat v2 key, renewal wording and in-app purchases wait for app 1.1 in January.
- The Vera bible canon update and the once-function canon conflict wait for Sean.
- The Dec 24 duplicate post is past, so it's dropped. The radio fix counts as done unless Sean reports a problem.

Playbook: geekfon-series-content-strategy (Dec 30 wrap-up row). Checkpoint: brief_checkpoints 1422.

## Update, Dec 30: operating model (replaces the one-conversation rule above)
- **Overview** (this session) handles general questions only and keeps the queue.
- **At most 5 focused sessions**, one task each, strictly in scope. They never suggest new work.
- **New ideas go into the queue.** A queued item takes a slot only when a session is completed or consciously wrapped. Sean can rank a new idea first, but it never replaces an open session.

Done: account deletion fix (PR #30, live).

| Slot | Session | Task |
|---|---|---|
| GFS 1 | session_01Au68azuTaXrakAvn8pxzUh | App live in both stores |
| GFS 2 | session_01Au68b1MvHw9yAzpymPmwVB | Year-end video |
| GFS 3 | session_01Au68ayagSYZRg17jaJRkdE | Year-end report final (Jan 2) |
| GFS 4 | session_01Au68b32cFSinMNkhP8w9p3 | Record Label in a Box part 2 |
| GFS 5 | session_01Au68axdEU72qNVuNksDAod | Shamanic Resin trailer |

Queue, in order:
1. App 1.1 in-app purchases (fresh RevenueCat key, renewal wording)
2. Old open PRs #18, #19, #20
3. Vera canon update to the bible
4. Once-function canon conflict
