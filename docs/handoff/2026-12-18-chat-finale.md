# Handoff: GeekFon chat finale, Dec 18 2026 to Jan 1 2027 (GFS 3, Eps 9 to 12)

Session: GFS 3, Season 1 chat finale (session_01Au68b2Hwhi7p5rLQJZz9zG), opened 2026-12-12 under the GeekFon Overview, wrapped 2026-12-18 for the refresh.

## State right now (checked live 2026-12-18, about 5 am Eastern)

- **Nothing scheduled or posted.** Dec 18 to Jan 1 (15 days, 473 lines) are all `draft` in `gfs_chat_days` with `published = false` on every line.
- **Dec 18 is today and is not approved**, so the site's chat has no lines for today. Its lines start at midnight LA (3 am Eastern), so they are already behind.
- Nov 29 to Dec 17 are approved and live.
- Full script, word for word: [docs/scripts/2026-12-18-chat-dec18-jan1-draft.md](../scripts/2026-12-18-chat-dec18-jan1-draft.md)
- Review page sent to Sean on 2026-12-12: https://claude.ai/artifact/Sqdk7dYa7Mp5LG5duuPWa4

## What was done (2026-12-12)

1. **Audit.** All lines Dec 18 to Jan 1 read in full and swept against canon: no em dashes, Lord Zorlot / Rustblood / EFFIGY never named before Jan 1, each Shamanic Resin member on her own account, Riku never "he", V never in the chat, Logan checks in every day, time zones correct, countdown holds once on Dec 25 so zero lands at LA midnight.
2. **Fixes in the drafts.** Five food lines changed from "vegan" to "plant-based" (Dec 20 Narrow's pistachios, Dec 21 LoLA's waffles, Dec 22 Roxanne's cake, Dec 23 Bro's trifle spelling, Dec 26 Aoi's stall). Jan 1 Logan "That is enough for tonight." changed to "for now" (it posts at 2 pm LA).
3. **Dec 26 Real Dream tie-in.** Four new draft lines at 06:40 to 06:46 LA (created_by `logan:ws3-2026-12-12 real-dream-streaming`): LoLA, Lex, Aoi, Ren. Gate: confirm the DistroKid release is live on streaming that morning; if not, delete those four lines before 06:40 LA.
4. **Jan 1 Apply to join.** Recommendation: the call to action stays out of the in-world chat (canon: never a press release; Jan 1 ends on Lord Zorlot) and goes on a join card under the finale plus the launch posts. Depends on the Apply page shipping (preview branch `claude/quirky-maxwell-69aoeh`, waiting on Sean's OK of the six Society rules).
5. **Photos** (nano_banana_pro 4k, v4 hard-cel standard, PROOF at face zoom), stored in `geekfon-media/artists/geekfon-society/chat/2026-12/`:
   - `dec24-lola-xmas-eve-v2.png`: passed
   - `dec25-likkle-duo-hats-v1.png`: passed
   - `dec26-roxanne-tokyo-v2.png`: passed
   - `dec31-shamanic-resin-seoul-v2.png`: passed, one flag: Vera's case is guitar-shaped at the bottom
   - `dec20-front-steps-v2-candidate.png`: NOT passed. The locked house set is right and 13 of 14 people are correct, but Lex is missing. A v3 edit regressed (Lex replaced Logan; glasses spread to Roxanne and Momo). Next: composite Lex in from `artists/lex-from-brixton/portraits/cutout.png`, then re-PROOF.
   - None are attached to their chat lines yet.
6. Dec 18 and 19 also have 5 photo lines with prompts and no images.

## How scheduling works (verified in code)

Approving a day in the Writers' Room (`/api/admin/chat-room`, action `approve`) sets `published = true` on its lines. The site (`app/api/roster/[artist]/chat/route.ts`, `lib/server/homeData.ts`) only shows lines whose `posted_at` has passed. Approval also mirrors tagged photo lines to the artists' Social feeds (`lib/server/chatSocial.ts`); `lib/server/social.ts` and the classic page hold future posts until their time (members see them in Exclusive as a locked queue). So approving all 15 days now schedules them correctly.

## Next steps, in order

1. **Sean:** approve Dec 18 to Jan 1 as written, or send notes. Dec 18 is already overdue.
2. On approval: attach the four passed photos (`set_media` with `tagged`), approve each day, then confirm on geekfon.ai that today's lines show and tomorrow's do not.
3. Composite Lex into the Dec 20 group shot, re-PROOF, attach.
4. Dec 26 morning: DistroKid check for Real Dream; pull the four lines if it is not live.
5. Write Jan 2 to 3 and the Jan 4 return (from the Dec 5 handoff).
