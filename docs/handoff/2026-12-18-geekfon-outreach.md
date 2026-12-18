# GeekFon Society outreach (Session 3 of the Dec 14 Overview): handoff, 2026-12-18

Playbook: `gfs-marketing-launch` (briefings). Plan page: [GeekFon outreach plan](https://claude.ai/artifact/MyFyAkP5Q9a9R1ZLUhDySK). Bench call `26a21da5-dcce-44c8-b264-50323f10497c`.

Sean, 2026-12-14: "How do we get people listening to the music? ... I think it's going to be through direct outreach, putting it on playlists, networking."

## Done (2026-12-14)
- BOSS baseline with sources (Lofi Girl, Chillhop, NoCopyrightSounds, Monstercat, Bandcamp, Hype Machine, Spotify pitching, Groover, Suno programs). Our call: build on the owned-channel pattern (radio, 24/7 YouTube stream, chart, owned playlists); skip paid pitching except Groover.
- ChatGPT claims checked: Groover's per-curator AI acceptance is confirmed. "SunoArtists" and "Next Wave AI Radio" were not found and were replaced with the Suno Discord, r/SunoAI and W AI-1 radio. SubmitHub is out (since Sept 2026 it blocks tracks its detector scores 85% or more likely AI). Suno commercial rights cover only Pro and Premier downloads (terms since 2026-09-03). Udio downloads are disabled.
- Platform climate, Dec 2026: Spotify keeps AI Persona music out of recommendations; YouTube is cutting royalties on fully AI tracks (announced Dec 4); TIDAL removed fully AI tracks; Musosoup, Bandcamp and Beatport ban AI music.
- Owners: Noor (15 producer communities; lead with free New Finds submission plus a Top 100 shot, and hold the 95% sales line until Session 4 locks it), Simone (13 curators and AI radio, the two owned playlists, the New Wave op-ed to Hypebot), Desmond (Sean as podcast guest; first three are AI Music Revolution, The Unstarving Musician, Music Tectonics), Marisol (weekly public Top 100 with shareable rank links; Billboard tips after 4 weeks; AIM 25 as a peer partner), Reid (AI disclosure in every pitch, rights check, review the ZIK.AIR license terms), Jonah (30-day test Dec 15 to Jan 14 scored by listen minutes per tagged code; a 24/7 GeekFon Radio stream on YouTube from Jan 1).
- Owned playlist concepts (draft, not built): **Lift Off** (uplifting AI pop and anime; ours at most 1 in 3: Roxanne, Riku, Shamanic Resin, LoLA) and **Island Sunrise** (riddim, dancehall, Latin; ours at most 1 in 3: Likkle Bro, Likkle Sis, Nilo Wave, Vuka). Both 25 tracks, refreshed every Friday, mirrored on Spotify, Apple Music and YouTube, and run as a geekfon.ai station.
- Tagged links: `https://geekfon.ai/radio?station=<station>&utm_source=<contact code>&utm_medium=<community|curator|podcast|press>&utm_campaign=society-launch`. No code change needed: `lib/radioListen.ts` already sends utm_source on the first listen and `radio_listen_sessions.utm_source` stores it. GA4 receives all three tags.
- Our own baseline (Dec 14, last 30 days): 77 outside listening sessions, 468 minutes, 0 tagged visits, 1 referrer (Instagram).
- Database: table `gfs_outreach_contacts` (migration `supabase/migrations/20261214_gfs_outreach_contacts.sql`), 50 rows (15 community, 13 curator, 11 podcast, 11 press). The same data is in `docs/outreach/contacts-2026-12-14.json`, and the page source is in `docs/outreach/gfs-outreach-plan-2026-12-14.html`.

## State as of 2026-12-18 (checked live)
- `gfs_outreach_contacts`: all 50 rows are `stage = not_contacted` and `verify_status = partly`; `sean_ok_at` is null on every row. The table has not changed since 2026-12-14.
- Pitch drafts: **none exist.** No Wave 1 pitch was ever written. The default ("drafts and live checks ready by Dec 16, 9:00 am Eastern") was not met, because this session was idle after Dec 14.
- Live verification: **not done.** This cloud environment's network blocks reddit, spotify, groover, discord, tally, buzzsprout, hypebot and the other target hosts. The request to allow them was rejected. A pg_net route was denied as a bypass of network controls and must not be used. See error_registry `CLOUD-NETWORK-BLOCKS-MUSIC-OUTREACH-HOSTS`.
- Nothing has been sent to any outside person or company.

## Open
- Wave 1 was never approved, and its Dec 16 default passed with no drafts made. The ten Wave 1 codes are suno-discord, r-sunoai, r-aimusic, sp-best-ai-generated, w-ai-1, jr-spotlight, unstarving-musician, ai-music-revolution, music-tectonics and hypebot-oped.
- Load each Wave 1 page live from an environment that allows those hosts, then set `verify_status = verified` or drop the row.
- Write the ten draft pitches: AI use disclosed, leading with the people behind the characters and the Society's rules. Save them word for word in `docs/copy/outreach-wave1.md`, labeled draft.
- The 30-day test window (Dec 15 to Jan 14) has started without any placements. Reset it to start on the first approved send.
- Playlists are concepts only. Simone builds them once Sean approves.
- For Session 4 (product): the creator license as a Society perk (NCS and Monstercat pattern), and the 95% sales line.

## Needs Sean
- Approve Wave 1 (ten free contacts; every draft comes to Sean before anything is sent).
- Allow the outreach hosts in the cloud environment network settings ([how](https://code.claude.com/docs/en/cloud-environments#network-access)) so the live check can run.
