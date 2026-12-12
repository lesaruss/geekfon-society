# GeekFon Society member profiles, the Underground and 95% sales (Sean, 2026-12-10)

## Sean's words
"I want members to get their own GeekFon Society Profile. Similar to Myspace. It's a home for their AI artist and access to the same tools
we are using to build their profile and keep their identity together. They can upload their tracks and submit it to our Underground Station.
This is where members can vote daily for their favorite songs and that creates the top 100. The goal is to reach out to AI producers and
offer them the tools and resources, and collectively we push the platform so we don't have to rely on social or other platforms making AI
producers feel like second class content creators. This is a society for people like myself that have experience making music without AI or
producing content in general without AI. I'm presenting myself as the expert and giving our supporters a growing list of content and tools to
grow their music. This also includes the ability to charge for albums, PPVs, etc. with us only taking 5%."

## What it means
- **Who it's for:** AI producers, led by people who made music and content before AI (Sean as the expert).
- **Why:** collectively, so AI producers don't depend on social platforms that treat them as second-class.
- **The member gets:**
  1. **A Society profile**, MySpace style: a home for their AI artist (page, music, look, theme).
  2. **The same tools GeekFon uses** to build their artist and keep the identity consistent (locked identity refs, like the Model Room).
  3. **Track uploads**, plus submitting a track to the **Underground station**.
  4. **Daily voting**: members vote daily for favorite songs, which makes the Underground top 100.
  5. **A growing library** of content and tools to grow their music.
  6. **Selling albums, PPVs and more**, with GeekFon taking 5%.

## Build order (parents to copy, never a blank file)
| Phase | What | Parent |
|---|---|---|
| 1 | Apply to join (built, preview) + $11/mo payment after approval | Pro application; checkout + webhook |
| 2 | Member profile at geekfon.ai/s/<name> (Sean 2026-12-10: no clash with our artist names) | GeekFon artist page (RadioShell artist view, `gfs_artists.profile`) |
| 3 | Identity tools: lock a member's artist look, generate on-model art | Model Room (`gfs_identity_refs`, `gfs_ref_gate`), GeekFon art recipe |
| 4 | Track upload + submit to the Underground (rights check, Human/AI label, picture and audio checks) | `gfs_new_talent_submissions` (owns_rights, permission_to_play) |
| 5 | Daily vote and top 100 Underground station | VE `listing_daily_votes`, `gfs_radio_stations` |
| 6 | Sell albums, member monthly subscriptions (95% to the member) and PPV (50/50) | VE payouts on Stripe Connect (`ve_member_payout_accounts`), application fee 5% |
| 7 | Learning library | Pulse how-tos, Learning Wednesdays |

## Settled (Sean, 2026-12-10)
"Let's go geekfon.ai/s/their-name. This way it won't conflict with any names we create. Good call, let's go 50/50 for PPV and keep it 5%
for album sales or monthly subscriptions. We can give them different options."
- Profiles live at geekfon.ai/s/<name>.
- Albums and member monthly subscriptions: member keeps 95%, GeekFon 5%.
- Pay-per-view: 50/50.
- GeekFon's quarterly showcases keep the 50% affiliate link.
- Members choose which ways to earn they offer.
Locked in canon-geekfon-album-model `member_profiles_and_split_2026_12_10`.
