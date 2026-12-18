# Handoff: GeekFon Society launch marketing (workstream 4), 2026-12-18

Session: GFS 4: Launch marketing (claude.ai/code session_01Au68ayfMyim2z8LNWjMb87), opened 2026-12-12, wrapped 2026-12-18 for Sean's refresh (canon-refresh-standard).
Playbook: `gfs-marketing-launch` ([open in HQ](https://hq.lesaruss.ai/new/branddesk/geekfon-society?view=blueprint&pb=gfs-marketing-launch)).
Supabase: fwbhwfxpncrsfhttimna. Work branch: `claude/gfs-marketing-launch` (not merged; commits 6d1f422, fe97713, 61a47fe).
Status: every deliverable is a DRAFT. Nothing was approved, published or pushed to Metricool.

## Sean's Dec 14 decision changes this work

Playbook record, V, 2026-12-14: every time we post, there must be a place where people can be monetized; build now, doors open Jan 1 or when the membership checkout and New Finds ship. The Founding Season framing is dropped.

What that means for these drafts:
- Posts 1 to 8 link to the three free founder articles on the Pulse. Re-point each to a place we earn (geekfon.ai/apply, which is live as of Dec 18, or the membership checkout) and keep the article as the secondary read.
- Posts 1 (Dec 15) and 2 (Dec 17) passed unapproved. Re-slot or skip them.
- No draft here uses "Founding Season". The $111 Founding Member lifetime offer (through Jan 31) is still canon and still in the copy; confirm it stays.

## Ledger

| # | Item | State | Stored at |
|---|------|-------|-----------|
| 1 | Plan line for gfs-marketing-launch in ve_playbook_index (clears the nightly Playbook check gap) | Done 2026-12-12 | ve_playbook_index slug gfs-marketing-launch |
| 2 | LoLA why-join script v1: 10 lines, about 60 s, fact-checked against canon-geekfon-album-model v24 | Draft, Gate 1 sent to Sean Dec 12, no answer | This doc (word for word); branch file docs/marketing/launch/lola-why-join-script-v1.md; playbook_records 2026-12-12 |
| 3 | LoLA video cost: 150 Higgsfield credits (4 Wan 2.7 clips, 1080p, 37.5 each) plus about $4 sync-3; balance was 2,084 | Quoted, nothing spent | This doc; playbook_records 2026-12-12 |
| 4 | Voice plan: Sean records LoLA's lines in HQ Voices (canon-guide-voices-sean-performs); ElevenLabs only if he asks | Waiting on script approval | This doc |
| 5 | 9 founder-series carousels, noon Eastern Dec 15 to Jan 1, IG, FB, TikTok | Draft, status proposed, words not approved, no slide art | This doc (word for word); ve_social_slots batch society-launch-founder (9 rows); branch file founder-social-campaign-v1.json |
| 6 | Apply to join 300x600 HTML5 ad for slot lesaruss-pulse-story-skyscraper | Draft, built and proofed at 1440 and 390, not in rotation | This doc (copy word for word); branch files public/ads/society-apply.html, public/ads/society-apply/scene.jpg, proofs docs/marketing/launch/society-apply-*.png |
| 7 | Money flag: $111 lifetime is about 10 months of $11, so each Founding seat gives up about $132 a year from year 2. Option: cap Founding seats (for example the first 111) | Not yet raised with Sean | This doc; playbook_records 2026-12-12 |
| 8 | Brief checkpoints | Written | brief_checkpoints 1289 (Dec 12) and the Dec 18 wrap row |

## What waits on Sean

1. Approve the LoLA why-join script below (or edit it). Then he records the 10 lines in HQ Voices.
2. Approve the carousel words, once they are re-pointed to a place we earn (per Dec 14).
3. Approve the 300x600 ad. Then merge the branch so geekfon.ai/ads/society-apply.html is live and add an ad_campaigns row on placement lesaruss-pulse-story-skyscraper.
4. Keep or cap the $111 Founding lifetime (item 7).

## Next task (first thing for the next session)

Re-point the 9 posts to geekfon.ai/apply (now live, 200 on 2026-12-18) and drop the two past dates, then send the words and the LoLA script to Sean together as one approval.

## Draft 1: LoLA why-join script v1 (word for word)

## Lines

| # | Line | Direction |
|---|------|-----------|
| 1 | Hey, I'm LoLA. Welcome to GeekFon Society. | Warm, a little proud. Small smile. |
| 2 | If you make things with AI, you know the feeling. Everybody has a reason to come after you. | Knowing, a touch of a laugh on "come after you." |
| 3 | So our founder said it plain: we don't need your platforms. We built our own. | Firm on the second sentence. This is the headline. |
| 4 | This is a room you choose on purpose. People who build, share what they learn, and lift each other up. No slop. | Lean in. "No slop" short and dry. |
| 5 | Members get the whole catalog, your own playlists, your own radio station, and a page for your artist. | Quick list, upbeat. |
| 6 | Put the work in and your songs climb. Members vote the Underground. The best make our main stations. | Building energy. |
| 7 | Making music without AI? Come on in. Your work gets the Human label. | Open, inviting. |
| 8 | It's not automatic. You apply. It's a society. | Slow down. Each sentence its own beat. |
| 9 | Eleven dollars a month. Or go Founding Member: one hundred eleven, lifetime, only through January thirty-first. | Clear, no hype voice. Urgency on "only." |
| 10 | We open January first. Apply at geekfon dot A I slash apply. See you inside. | Sign-off, small wave on "See you inside." |

## On-screen captions (end card)

GeekFon Society. Opens January 1, 2027.
$11 a month, by application. Founding Member $111 lifetime, through January 31.
Apply: geekfon.ai/apply


## Draft 2: the 9 founder-series carousels (word for word)

Batch `society-launch-founder` in ve_social_slots, status proposed, channels Instagram, Facebook, TikTok. 1080 x 1350 carousels; slide art not made yet.

#### Founder 1/9: We built our own (2026-12-15, 12:00 PM Eastern)

Link: https://lesaruss.com/pulse/story/geekfon-we-dont-need-your-platforms

Slides:
1. We don't need your platforms.
2. We built our own.
3. If you make things with AI right now, it feels like the X-Men. Everybody has a reason to come after you.
4. In 2000, Netflix offered to sell itself to Blockbuster for $50 million. Blockbuster passed.
5. When platforms won't move with innovation, innovation takes over the platform.
6. GeekFon Society opens January 1. A home for AI artists. Human artists too.

Caption:

```
If you make things with AI, you know the feeling. Everybody has a reason to come after you, and every one of them believes their reason is valid.

Our founder believes in guardrails. He also knows the genie is out of the bottle. So we stopped waiting for room on other people's platforms and built our own.

Read his letter, We Don't Need Your Platforms. We Built Our Own. Link in bio.

GeekFon Society opens January 1, 2027.

#GeekFonSociety #AIMusic #AIArtists #IndependentMusic
```

First comment: Blockbuster or Netflix: which one are you choosing to be?

#### Founder 2/9: The most anti-establishment thing (2026-12-17, 12:00 PM Eastern)

Link: https://lesaruss.com/pulse/story/geekfon-we-dont-need-your-platforms

Slides:
1. Jumping into AI is the most anti-establishment thing you can do right now.
2. For as long as I've been alive, a few big companies decided what gets made, who gets heard, and who gets paid.
3. AI is the closest thing to a level playing field we've ever had.
4. Should everyone be using AI? Yes.
5. Should everyone be building with it? No. Building is the hard part. So is knowing what you're building it for.
6. GeekFon Society opens January 1.

Caption:

```
A few big companies have decided what gets made, who gets heard and who gets paid for a long time. AI changes who gets a seat at the table.

From our founder's letter, We Don't Need Your Platforms. We Built Our Own. Link in bio.

GeekFon Society opens January 1, 2027.

#GeekFonSociety #AIMusic #Creators #BuildInPublic
```

First comment: What would you build if nobody could tell you no?

#### Founder 3/9: Cool, without the compromise (2026-12-19, 12:00 PM Eastern)

Link: https://lesaruss.com/pulse/story/geekfon-we-dont-need-your-platforms

Slides:
1. I made this music because I couldn't stand what was out there.
2. A lot of it is polished and lyrically impressive.
3. But the content is so toxic I get embarrassed playing it around someone older than me, or someone much younger.
4. So every GeekFon song is about leveling up. Consciousness. Awareness.
5. Cool, without the compromise.
6. GeekFon Radio is free. The Society opens January 1.

Caption:

```
Every GeekFon song is about leveling up. Even Rustblood Prophets, our most controversial artists.

Hear it free on GeekFon Radio at geekfon.ai. The Society opens January 1, 2027.

Every GeekFon artist is AI. Songs written and produced by our founder.

#GeekFonSociety #AIMusic #UpliftingMusic #NewMusic
```

First comment: What's the one song you play when you need to level up?

#### Founder 4/9: Master of some (2026-12-22, 12:00 PM Eastern)

Link: https://lesaruss.com/pulse/story/geekfon-the-rise-of-the-multi-specialist

Slides:
1. Jack of all trades, master of none. You've heard it.
2. Here's the hard truth: every specialist is in trouble right now.
3. Not because their skills stopped mattering. Because the gap between them and everyone else just got a lot smaller.
4. The multi-specialist looks like a generalist on the surface. Underneath, they've mastered several skills.
5. "Master of none" turns into "master of some."
6. GeekFon Society opens January 1.

Caption:

```
For most of his life, our founder was told to pick one thing. He never could. Turns out he was training for this moment.

Read The Rise of the Multi-Specialist. Link in bio.

GeekFon Society opens January 1, 2027.

#GeekFonSociety #MultiSpecialist #Creators #AIMusic
```

First comment: How many skills are you stacking right now? Drop them below.

#### Founder 5/9: Use it, build with it (2026-12-26, 12:00 PM Eastern)

Link: https://lesaruss.com/pulse/story/geekfon-the-rise-of-the-multi-specialist

Slides:
1. Should everyone be using AI? Yes.
2. It's the calculator, the search engine and the spell check of this generation, all at once.
3. Should everyone be building with it? No.
4. If everybody can draw, make videos and make podcasts, the next level is the person who pieces it all together into a universe.
5. That's the job now. Not making one thing. Making the whole world it lives in.
6. GeekFon Society opens January 1.

Caption:

```
Using AI and building with it are two different jobs. The second one takes depth in every piece and the range to see how they fit.

From The Rise of the Multi-Specialist. Link in bio.

GeekFon Society opens January 1, 2027.

#GeekFonSociety #AIMusic #Worldbuilding #Creators
```

First comment: Are you a user or a builder? Be honest.

#### Founder 6/9: Shown, not told (2026-12-28, 12:00 PM Eastern)

Link: https://lesaruss.com/pulse/story/geekfon-the-rise-of-the-multi-specialist

Slides:
1. Nobody is going to be told what to do here. We're going to show you.
2. When I figure something out about making a video, I show you.
3. When a song works, I show you why. When something breaks, you see that too.
4. The world told us to choose. We don't have to anymore.
5. Founding Member: $111 lifetime. January 1 to 31 only.
6. GeekFon Society opens January 1.

Caption:

```
GeekFon Society is where we show the work: what worked, what broke and why.

Founding Member is $111 for life, sold January 1 to 31 only. After that it's $11 a month, by application.

Read The Rise of the Multi-Specialist. Link in bio.

#GeekFonSociety #AIMusic #LearnTogether #Creators
```

First comment: What do you want us to show you first?

#### Founder 7/9: Which environment? (2026-12-30, 12:00 PM Eastern)

Link: https://lesaruss.com/pulse/story/geekfon-your-environment

Slides:
1. People talk about the environment all the time.
2. Most of the time, they mean their environment.
3. The environment is everything you can't control.
4. Your environment is the room you're in, the people you talk to every day, what's on your screen.
5. One of them you can complain about. The other one you can change today.
6. GeekFon Society opens January 1.

Caption:

```
"It's just a bad environment for creatives right now." Which one? The answer to one is patience. The answer to the other is a decision.

Read Your Environment, part 3 of From the Founder. Link in bio.

GeekFon Society opens January 1, 2027.

#GeekFonSociety #Mindset #Creators #AIMusic
```

First comment: Which one have you been blaming lately?

#### Founder 8/9: Change the room (2026-12-31, 12:00 PM Eastern)

Link: https://lesaruss.com/pulse/story/geekfon-your-environment

Slides:
1. In 2017 I made a declaration: within 100 days, I'd quit my job and become a full-time entrepreneur.
2. Nothing about the big environment changed. Same economy. Same bank account.
3. What changed was the room I was standing in.
4. Put yourself in the right room and you start becoming the person that room expects.
5. Tomorrow the room opens.
6. GeekFon Society. January 1.

Caption:

```
New year, new room. Change what's on your screen, who you talk to and how you show up.

GeekFon Society opens tomorrow, January 1, 2027. Founding Member is $111 for life, January 1 to 31 only.

Read Your Environment. Link in bio.

#GeekFonSociety #NewYear #Creators #AIMusic
```

First comment: Who's in your room for 2027?

#### Founder 9/9: GeekFon Society is open (2027-01-01, 12:00 PM Eastern)

Link: https://geekfon.ai/apply

Slides:
1. GeekFon Society is open.
2. A home for AI artists. Human artists too.
3. The whole catalog. Your own playlists. Your own radio station. A page for your artist.
4. Then you climb: the Society, the Underground, Showcases, GeekFon Radio.
5. $11 a month, by application. It's a society.
6. Founding Member: $111 lifetime, through January 31. Apply at geekfon.ai/apply

Caption:

```
GeekFon Society is open.

Apply to join: $11 a month, or Founding Member at $111 for life, through January 31 only. Every member gets the whole catalog, playlists, your own radio station and a page for your artist. Making music without AI? Come on in. Your work gets the Human label.

Apply at geekfon.ai/apply. Link in bio.

Every GeekFon artist is AI. Songs written and produced by our founder.

#GeekFonSociety #AIMusic #AIArtists #NewYear
```

First comment: Tell us about the artist you're building.

## Draft 3: Apply to join 300x600 ad (word for word)

File: public/ads/society-apply.html on branch claude/gfs-marketing-launch. Parent: vegansexplore.com/ads/guides/guide.html (same clickTag contract and veAd click message). Look: geekfon.ai Apply promo (black, yellow #ECE22D, pink shadow, Bricolage Grotesque and Figtree), the logo composited from /geekfon-logo.png, the picture cropped from the founder letter cover.

- Kicker: GeekFon Society
- Headline: We built our own.
- Sub: A home for AI artists. Human artists too.
- Picture: rooftop crowd from the founder letter cover
- Offer: Apply to join. $11 a month, by application. It's a society.
- Box: Founding Member: $111 for life, through January 31 only.
- Button: Apply now
- Footer: Opens January 1, 2027
- Click: clickTag, default https://geekfon.ai/apply

## Read the latest state

```sql
select * from brief_checkpoints where brand_slug='geekfon-society' and session_label ilike 'GFS launch marketing%' order by created_at desc limit 2;
select created_at, author, kind, body from playbook_records where slug='gfs-marketing-launch' order by created_at desc limit 10;
select slot_at at time zone 'America/New_York', title, status, links from ve_social_slots where batch='society-launch-founder' order by slot_at;
```
