# GeekFon Society as the discovery engine for AI music (Session 1 of 5, draft v1, 2026-12-14)

Status: DRAFT for Sean. Concept mode, V leading. Nothing published, deployed or locked.
Parent: GeekFon Society Overview, [overview page](https://claude.ai/artifact/8WaHaeLfBHo5o48qMT46jX).
Sources: [member profiles](society-member-profiles-v1.md), [why join founder notes](why-join-gfs-founder-notes-2026-12-07.md), [manifesto live record](pulse-founder-manifesto-live-2026-12-07.md), playbook `gfs-marketing-launch` (Decisions 1 to 5, Dec 2), canon-geekfon-album-model v24, `lib/societyRules.ts` (rules draft 1).

## Sean's direction (2026-12-14, condensed)
"If everybody wants to push us off their platforms, let's create our own platform for people who do like the music. Let the cream rise to the top. It becomes the discovery engine for AI music because really there isn't any dominant one... our artists are just a way to showcase the platform, what's possible... that is the play versus, hey, come listen to my music."

---

## 1. The one-line position

**GeekFon Society is where AI music gets discovered. The members are the show; our 12 artists are the showroom.**

Long form, for the About page and pitches: a members' society where AI producers and the people who love their music decide together what rises, with a person-reviewed standard so the best work wins and the slop does not. Our roster is the proof of what you can build here, not the product we are selling.

What changes in how we talk:
- Old pitch: "Come listen to our artists." New pitch: "Come find the best AI music, and get yours found."
- The roster never competes with members. Roxanne and the rest are not in the Underground; they are the demo floor.
- Every post about one of our artists ends on the platform: "Built in GeekFon Society. Build yours."

## 2. BOSS baseline: how real discovery platforms earned a community

**Step 0, the challenge.** AI music has a supply flood and no home. Deezer reports about 90,000 fully AI tracks a day, more than 50% of its daily uploads (June 2026 peak), yet AI music is only 1 to 3% of streams ([Deezer newsroom, July 2026](https://newsroom-deezer.com/2026/07/ai-music-exceeds-50-percent-daily-uploads-deezer/)). Making songs is solved. Getting a good one heard is not. That gap is the opening Sean named.

**Who is closest.** Suno's Explore feed (trending by genre, contests, recommended creators) is the nearest thing to a discovery home ([Contrary Research on Suno](https://research.contrary.com/company/suno)). Its limits are our opening: it only surfaces songs made in Suno, it has no human standard, and it is a tool's feed, not a society. GeekFon is tool-neutral, person-reviewed, and Human artists are welcome.

| Platform | How it earned its community | What we copy | What we do not copy |
|---|---|---|---|
| **Early MySpace** | Every band got a home page they could make their own, with a player, photos and a Top 8. Fans built and spread pages themselves; Arctic Monkeys' page was started by fans ([Official Charts](https://www.officialcharts.com/chart-news/myspace-acts-who-found-success-on-the-official-charts__25882/)). | The profile as home (geekfon.ai/s/name, already settled). A **Society 8**: each member features 8 Society artists on their profile, so every profile is a discovery path to others. | Open sign-up with no rules. We apply, and the rules hold. |
| **SoundCloud** | The player travelled. Embeds on blogs and socials carried the waveform and its timed comments everywhere, so you did not need to be on SoundCloud to take part ([Johns Hopkins, Project MUSE](https://muse.jhu.edu/article/537000/summary); [Signal v. Noise, 2008](https://signalvnoise.com/posts/1143-soundcloud-expands-the-audio-player)). | **Shareable chart cards and embeds**: every Underground song and the daily chart post as a card that plays where people already are. The platforms that push us off still carry our links. Timed reactions later. | Unlimited uploads with no bar. That is how a feed turns to slop. |
| **Bandcamp** | Fans pay artists directly, the platform takes a small share, and a ritual day makes supporting artists an event. Bandcamp Fridays have paid about $154M since 2020, $19M in 2025 alone ([Music Business Worldwide](https://www.musicbusinessworldwide.com/bandcamp-fridays-hit-154m-in-payouts-since-2020-with-19m-paid-in-2025-alone)). | The 95/5 split (already settled), and a **ritual day**: one "Underground Friday" a month when the chart, the show and member releases all land together. | Waiving our 5% on that day, for now. Revisit once member sales exist. |
| **Product Hunt** | A daily leaderboard that resets, so every day is a new chance. Votes are weighted by account trust, weights are never published, bot votes count for nothing, and early hours have been randomized so the first votes do not lock the board ([Product Hunt launch guide](https://www.producthunt.com/launch/launch-day-questions); [fair voting](https://help.producthunt.com/en/articles/11869098-how-does-product-hunt-ensure-fair-voting-and-prevent-spam-or-vote-manipulation); [randomized leaderboard](https://www.producthunt.com/p/general/introducing-randomized-leaderboard-day-on-product-hunt)). | Daily reset, trust-weighted votes, unpublished weights, and a **randomized Door** for new songs. | Raw vote counts as the only signal. Vote-selling followed. |

**Our own proof:** the UCF. Sean ran a community for five years where better writing won the match. Same mechanic: put in the care, and the best work rises.

**What the baseline says to do differently from all four:** a vote only counts if you listened. None of them require it. It is the one rule that makes "let the cream rise" true instead of "let the biggest group chat rise."

## 3. What a member gets: January 1 versus Q1 2027

### What is built today (checked in the repo, 2026-12-14)
- Built: Apply to join page, application API and review queue (commit d2d2a5f); Society rules draft 1 in `lib/societyRules.ts`; album checkout.
- Not built yet: the $11 a month membership checkout and Founding $111 (playbook due Dec 20); New Finds (due Dec 19); profiles, the Underground, identity tools, member payouts.

### Problem on the live preview copy
The Apply page price card says "$11 a month. Stream the whole GeekFon catalog." That sells songs, which Decision 4 ruled out ("sold as joining the Society, never as access to songs"), and it now contradicts the new position. Its four bullets also read as if profiles, the Underground and payouts come with day one. Fix once Sean picks the line below.

### Recommended Jan 1 line (the exact copy)
> **Join the founding season of GeekFon Society.** Claim your name, submit your best song to New Finds, and vote on the GeekFon Society show's Top 5. Founding members get first access to their profiles and the Underground as they open this winter.

**Jan 1, 2027 (the Founding Season):**
1. Membership, $11 a month, by application; Founding lifetime $111 through Sunday, January 31, 2027.
2. **Claim your name**: reserve geekfon.ai/s/your-name at approval (a field on the application; the page comes later).
3. **Pick your home chapter** (a field; see section 5).
4. **Submit to New Finds**: a person reviews every song; picks get played and interviewed on GeekFon Radio and the show.
5. **Vote on the show's weekly Top 5** (the vote part of Decision 5), the first taste of the Underground.
6. The whole GeekFon catalog, playlists, your own radio station, the boards with a Guide posting daily.
7. **Founding Member badge**, forever, and a vote on the Underground rules before they lock.

**Q1 2027 (founding members first, in this order):**
1. **Profiles** at geekfon.ai/s/name with the Society 8. Internal target: Monday, February 15, 2027.
2. **The Underground beta** with daily voting and the Top 100. Internal target: Friday, March 26, 2027 (the first Underground Friday).
3. **Chapters** open with the Underground, each with its own slice of the chart.
4. **Identity tools** (Model Room for members) late Q1 or Q2.

**Q2 2027:** selling albums and member subscriptions (95/5), PPV and showcase tickets (50/50), which need Stripe Connect and a W-9 per artist. Learning library alongside.

Public copy never gives the internal dates. It says "this winter" and "founding members first."

## 4. Underground Top 100 rules (draft)

**What it is.** The Society's chart. Members submit, members vote, the top 100 play on the Underground station. The people decide; a person only checks the rules, never the taste. Taste is the bar for the main stations, not the Underground.

**Who can enter**
1. Members in good standing. Each artist on a membership (one per $11) can have up to 3 songs in the Underground at once.
2. One new submission per artist per week. Quality over volume.
3. GeekFon roster artists are never in the Underground. The showroom does not compete with the members.

**The check before a song enters (rules, not taste)**
- The member confirms they own the rights or have permission (the New Talent form's owns_rights and permission_to_play).
- Labeled honestly: AI, Human, or Both.
- Clean audio, 1 to 8 minutes, cover art, title, and nothing that breaks the Society rules.

**Voting**
1. Every member gets 10 votes a day. One vote per song per day. You cannot vote for your own songs.
2. **Listen to vote**: a vote counts only if you played at least 30 seconds of that song that day.
3. Votes reset at midnight Eastern.
4. Trust-weighted: a new member's votes start counting after 7 days of membership, and accounts that look like rings or bots count for zero. The weights are never published.

**The chart**
1. Score is the sum of a song's weighted votes over the last 7 days. The chart is recomputed every night at midnight Eastern and posted each morning.
2. **The Door**: a new song spends its first 7 days in a New Arrivals lane shown in random order, so every song gets heard before the board locks in.
3. When a song outscores number 100, it enters and number 100 drops (Sean's rule).
4. A song can stay on the chart up to 12 weeks, then retires to its artist's profile as an Underground Alum with its peak position. This keeps the chart moving and gives new songs room.

**What rising earns (features, never cash)**
- Top 10 for the week: reviewed by a person for the main GeekFon stations against the uplifting standard.
- Number 1 for the week: played and named on the GeekFon Society show.
- Each quarter: the top of the chart is invited to the Underground Showcase (ticketed, 50% to the artist through their affiliate link).
- Points can still push a member's song onto a Society radio, as Sean set on Dec 7.

**Integrity**
- Bought votes, vote swaps, rings and second accounts mean the song comes off and the account is reviewed for removal (Society rule "Keep it real").
- Every song shows its rank, movement, weeks on the chart and its label (AI, Human, Both).

## 5. Society rules and chapters

### Society rules (build on draft 1 in the repo)
Keep the six in `lib/societyRules.ts` (No hate music; Share what is yours; Label it honestly; Be good to each other; Keep it real; Break the rules, lose the seat). Add two:
7. **Care over volume.** No mass uploads. Put the time into your artist: a backstory, a look, songs you mean. This is a slop-free zone.
8. **Lift each other.** If you learn something, show it. Critique to help, share what works. (Sean: "No one being told what to do, but shown what to do.")

**How rules are enforced (new):** hate music, stolen work and vote fraud mean removal on the first offense. Everything else: a warning, then the song or post comes off, then the account. Every removal is decided by a person, and a member can ask once for a second look.

### Chapters (Sean: "Chapters. A resistance.")
- **A chapter is a sound, not a city, at first.** Members pick a home chapter at signup. Recommended starting six, matching the stations we have or are reviving: Anime, Hip-Hop and Bars, Reggae and Dancehall, Latin, Rock, Electronic and Pop.
- Each chapter has its own board, its own slice of the Underground chart (Chapter Top 25), and on Underground Friday each chapter's number 1 gets named on the show.
- **A new chapter opens when 25 members ask for it.** A member can be a Chapter Lead after 90 days in good standing, named by GeekFon, with a badge.
- **City chapters come later**, when live showcases start booking real rooms (Round 4: "book a show").

## 6. The bench (logged to bench_calls)

- **Noor Whitaker** (get found, get chosen, count what's real): market the chart, not the artists. A daily "Underground Top 10" Short is the content engine members share because they are in it. Count what is real: in January, founding members, names claimed and New Finds submissions; from March, members who vote on 3 or more days a week.
- **Reid Calloway** (best first reading, how sure, default until an attorney answers): rewards stay features, never cash or prizes tied to votes, so the chart is not a contest or sweepstakes (fairly sure; default until counsel). Submission terms: non-exclusive license to stream and promote, takedown on request. Human label is self-declared with spot checks for now. Payouts wait for Stripe Connect and W-9s. Two items go on the legal questions list.
- **Marisol Vance** (people share people they know): the Society 8 and chapter shout-outs drive shares more than any ad. The first 100 founding members are the whole game; a Guide welcomes each one by name.

Pick: **the Founding Season line, the listen-to-vote chart, chapters by sound.**

## 7. The one decision for Sean

**Do we launch Jan 1 as the Founding Season (membership, claim your name, New Finds, vote the show's Top 5), with profiles and the Underground opening to founding members first this winter?**

- Recommendation: yes. It sells only what will be real on Jan 1, gives founders a reason to join now (first in, badge, a say in the rules), and turns the unbuilt pieces into the reason for urgency instead of a broken promise.
- Default I will take: if there is no answer by Wednesday, December 16, 2026 at 5 PM Eastern, this line stands, and Logan rewrites the Apply page price card and bullets to match before the Dec 20 checkout ships.
