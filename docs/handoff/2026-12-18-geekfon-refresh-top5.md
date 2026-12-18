# GeekFon refresh, Fri Dec 18 2026: top 5 and session prompts

Run under canon `canon-refresh-standard` (locked Dec 18 at Sean's request). Every earlier GeekFon session wrapped with a handoff doc, a checkpoint and records. This file is the single source for the new GeekFon Overview, Fri Dec 18 and its five child sessions.

Supabase project: fwbhwfxpncrsfhttimna. Repo: lesaruss/geekfon-society. Playbooks: gfs-marketing-launch, geekfon-launch, geekfon-la-house-storyline.

## Live state checked Dec 18, 5:00 am Eastern

- main head a2f2f24. Open PRs: #20 society payments (conflicts with main; the old payments session is resolving it now), #19 news drafts guard, #18 Insights migration files.
- 62 branches; 41 triaged safe to delete (see security handoff), none deleted.
- Radio lock-screen fix live (PRs #23, #24). Error GFS-RADIO-ENDED-REPLAY-LOCKSCREEN stays open until Sean confirms on his phone.
- New Finds live (#22). Radio hearts and listener location live (#26). App shell live (#25).

## Handoffs from the wrap

| Workstream | Handoff | Checkpoint |
|---|---|---|
| Society concept and checkout | [main](https://github.com/lesaruss/geekfon-society/blob/main/docs/handoff/2026-12-18-society-discovery-engine-and-checkout.md) | 1355 |
| App stores and in-app purchases | [branch claude/geekfon-iap-1766000000](https://github.com/lesaruss/geekfon-society/blob/claude/geekfon-iap-1766000000/docs/handoff/2026-12-18-geekfon-app-store-and-iap.md) | 1357 |
| Outreach | [main](https://github.com/lesaruss/geekfon-society/blob/main/docs/handoff/2026-12-18-geekfon-outreach.md) | 1354 |
| Checkout, New Finds, Underground, hearts | [main](https://github.com/lesaruss/geekfon-society/blob/main/docs/handoff/2026-12-18-gfs4-checkout-new-finds-underground-hearts.md) | 1360 |
| Social and Episode 1 | [branch claude/gfs-social-plan-january](https://github.com/lesaruss/geekfon-society/blob/claude/gfs-social-plan-january/docs/handoff/2026-12-18-gfs-social-story-episode1.md) | 1362 |
| Launch marketing | [main](https://github.com/lesaruss/geekfon-society/blob/main/docs/handoff/2026-12-18-launch-marketing.md) | 1356 |
| Chat finale Dec 18 to Jan 1 | [main](https://github.com/lesaruss/geekfon-society/blob/main/docs/handoff/2026-12-18-chat-finale.md) | 1358 |
| Security and branches | [main](https://github.com/lesaruss/geekfon-society/blob/main/docs/handoff/2026-12-18-security-and-branches.md) | 1359 |
| Dec 12 Overview | [branch claude/clever-wright-e9wnk6](https://github.com/lesaruss/geekfon-society/blob/claude/clever-wright-e9wnk6/docs/handoff/2026-12-18-geekfon-overview-dec12.md) | n/a |
| Society payments (PR #20) | still running at refresh time; its handoff lands on claude/society-payments or main | n/a |

## The top 5, in order

1. **Society checkout live.** $11 a month and Founding $111 take real money on geekfon.ai, with the join copy live beside it.
2. **App in both stores.** Submit to App Review and Play by Dec 21 with working purchases.
3. **Launch story and content.** The chat finale Dec 18 to Jan 1, Episode 1 "The night before", and the launch posts pointed at geekfon.ai/apply.
4. **Discovery engine.** Underground Top 100, New Finds picks on the radio, pick and decline emails, Top 10 by hearts, and join-source tracking.
5. **Outreach Wave 1.** Ten free contacts, drafts to Sean first.

Backlog (Overview keeps it, no session yet): PR #19 drafts guard proof then apply; PR #18 merge; delete 41 stale branches; VOW playbook line into lesaruss-hq main; "AI artists" to "producers" in lib/i18n/en/home.ts (fold into session 4 if quick).

## Sean decision queue (Overview feeds these ONE at a time, in this order)

1. Renewal wording under the $11 and $111 buttons, including "No refunds for part of a month". Recommend yes. (Session 1)
2. Chat finale Dec 18 to Jan 1 as written. Dec 18 is already late. Recommend approve. (Session 3)
3. Merge claude/geekfon-iap-1766000000 (purchase unlock fix). Recommend yes. (Session 2)
4. RevenueCat key through the credential form, Google Play payments profile, Apple agreements and banking check. (Session 2)
5. Join copy branch claude/society-join-copy go. Recommend yes. (Session 1)
6. Founding $111 lifetime: keep or cap. Recommend cap at a fixed number of seats. (Session 1)
7. LoLA script, re-pointed launch posts and the Apply ad as one approval. (Session 3)
8. Merge docs branch claude/gfs-social-plan-january. Recommend yes. (Session 3)
9. Underground Top 100 go, right after checkout is live. (Session 4)
10. Outreach Wave 1 approval plus allowing the outreach hosts in the cloud network. (Session 5)
11. Delete the 41 stale branches; merge PR #18. Recommend yes to both. (Overview)

## Child session prompts

Each child: title "GFS n: topic", tags geekfon-society and refresh-2026-12-18. Each prompt is standalone.

### GFS 1: Society checkout live

```
Logan, GeekFon Society, Session 1 of the Dec 18 refresh: Society checkout live. Repo lesaruss/geekfon-society. Supabase fwbhwfxpncrsfhttimna; load canon always_load rows first. Read: docs/handoff/2026-12-18-society-discovery-engine-and-checkout.md and docs/handoff/2026-12-18-gfs4-checkout-new-finds-underground-hearts.md on main, checkpoints 1355 and 1360, and PR https://github.com/lesaruss/geekfon-society/pull/20 (branch claude/society-payments; the old payments session was resolving its conflict with main in components/radio2/YouView.tsx on Dec 18, so check where that landed first).
Goal: $11 a month and Founding $111 take real money on geekfon.ai. Steps: PR #20 clean against main with Vercel preview green; check the app's in-app purchases from PR #25 match the plans (Society price stays hidden in the app); prepare Stripe live mode; hold for Sean's yes on the renewal wording (exact text in the handoff), then merge, go live and run one real end-to-end checkout and refund test. Also land claude/society-join-copy (88297cf) on Sean's go. Raise the Founding $111 keep-or-cap decision with a recommendation. Artist fan subscriptions: card fees go on the artist side (5% of $11 is below the fee). No real card is charged and nothing merges to main without Sean's yes. Report to your parent session with send_message; log to playbook_records on gfs-marketing-launch.
```

### GFS 2: App in both stores by Dec 21

```
Logan, GeekFon Society, Session 2 of the Dec 18 refresh: the app in both stores. Repo lesaruss/geekfon-society, branch claude/geekfon-iap-1766000000 (not merged; Sean approves the merge first). Supabase fwbhwfxpncrsfhttimna; load canon always_load rows first. Read checkpoint 1357 and docs/handoff/2026-12-18-geekfon-app-store-and-iap.md on that branch. Playbooks geekfon-launch and gfs-marketing-launch.
Goal: submit to App Review and Google Play by Dec 21 with purchases that unlock. Once Sean approves, merge the branch and verify the RevenueCat webhook live. Ask Sean for a RevenueCat v2 secret key for api.revenuecat.com through the credential form, then set up the 13 products plus unlock_vow, the current offering, the Android app and its goog_ key. Play products once the payments profile exists. Review screenshots for the 13 Apple products, store listings, store screenshots, privacy labels, review notes and review account. Nothing goes to App Review or Play production without Sean's yes. Report to your parent session with send_message.
```

### GFS 3: Launch story and content

```
Logan, GeekFon Society, Session 3 of the Dec 18 refresh: launch story and content. Repo lesaruss/geekfon-society. Supabase fwbhwfxpncrsfhttimna; load canon always_load rows first. Read on main: docs/handoff/2026-12-18-chat-finale.md (checkpoint 1358), docs/scripts/2026-12-18-chat-dec18-jan1-draft.md, docs/handoff/2026-12-18-launch-marketing.md (checkpoint 1356). Read on branch claude/gfs-social-plan-january: docs/handoff/2026-12-18-gfs-social-story-episode1.md (checkpoint 1362). Playbooks geekfon-la-house-storyline and gfs-marketing-launch.
Goal: the story carries people to geekfon.ai/apply by Jan 1. First and most urgent: the chat finale Dec 18 to Jan 1 is drafted and unapproved, and Dec 18 is late. Bring Sean the approval in one clear ask; on his yes, schedule each day, fix the Dec 20 photo (Lex missing) and attach photos to lines. Then: re-point launch posts 1 to 8 to geekfon.ai/apply, drop the passed Dec 15 and 17 dates, and bring Sean the LoLA script, posts and Apply ad as one approval. Then Episode 1 "The night before" (Video Studio project 716d4995, at casting) through the animatic for Sean. Merge the social docs branch only on Sean's yes. Nothing posts or publishes without his yes. Report to your parent session with send_message.
```

### GFS 4: Discovery engine

```
Logan, GeekFon Society, Session 4 of the Dec 18 refresh: the discovery engine for AI music. Repo lesaruss/geekfon-society. Supabase fwbhwfxpncrsfhttimna; load canon always_load rows first. Read on main: docs/handoff/2026-12-18-gfs4-checkout-new-finds-underground-hearts.md (checkpoint 1360), docs/concepts/society-discovery-engine-v1-2026-12-14.md, docs/underground.md on branch claude/underground-top100 (5231f17).
Goal: the Society surfaces the best new AI music. Build, in order: New Finds picks playing on the radio; pick and decline emails; a public Top 10 by hearts; a ?src= join-source field on applications and New Talent submissions so the scorecard can count where joins come from; change "AI artists" to "producers" in lib/i18n/en/home.ts. The Underground Top 100 is ready on preview: bring Sean the go, best right after Society checkout is live. Leave the [TEST] rows listed in the handoff alone unless Sean says otherwise. Merges to main need Sean's yes. Report to your parent session with send_message; log to playbook_records on gfs-marketing-launch.
```

### GFS 5: Outreach Wave 1

```
V here, GeekFon Society, Session 5 of the Dec 18 refresh: Outreach Wave 1. Repo lesaruss/geekfon-society. Supabase fwbhwfxpncrsfhttimna; load canon always_load rows first. Read docs/handoff/2026-12-18-geekfon-outreach.md on main (checkpoint 1354) and the plan page https://claude.ai/artifact/MyFyAkP5Q9a9R1ZLUhDySK. State: gfs_outreach_contacts has 50 rows, all not_contacted; no pitch drafts; Wave 1 not approved; this cloud network blocks the curator, press and podcast sites (error CLOUD-NETWORK-BLOCKS-MUSIC-OUTREACH-HOSTS).
Goal: ten Wave 1 drafts in Sean's hands. Write the ten pitch drafts word for word to docs/copy/outreach-wave1.md now (AI use disclosed; lead with the people behind the characters and the Society rules; point to geekfon.ai/apply). Ask Sean once for Wave 1 approval and for the outreach hosts to be allowed (propose the exact host list through the environment tools), then live-check the ten pages and update verify_status. Send nothing to anyone outside without his yes. Report to your parent session with send_message; log to playbook_records on gfs-marketing-launch.
```

## Archived at this refresh

Dec 12 Overview, GFS 1 Ship Apply, GFS 1 Society concept, old GFS 2 Society payments (after its handoff), GFS 2 Mobile app, GFS 3 Outreach, GFS 3 Chat finale, GFS 4 Launch marketing, GFS 4 Membership/New Finds, GFS 5 Social, GFS 5 Security, GeekFon Society marketing strategy, Logan Russell Back in the Day MV, New Talent submissions testing, and the Dec 14 GeekFon Society Overview last. VOW stays open until Sean says go on its HQ playbook line.
