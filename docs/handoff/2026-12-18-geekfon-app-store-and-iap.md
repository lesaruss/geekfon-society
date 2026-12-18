# GeekFon Society app: store and in-app purchase state (handoff 2026-12-18, Logan)

Session 2 of 5 under the GeekFon Society Overview (session_01Au68b1ZaH7Cj8HeXHuQW2h). Goal: approved in the
App Store and Google Play for the Jan 1, 2027 Society launch, store submission by Dec 21. Nothing has been
submitted for review. Earlier detail: docs/handoff/2026-12-14-geekfon-app-store-readiness.md.

## Exact store state (read from the store APIs)

Apple, App Store Connect app 6789909860 (com.lesaruss.geekfon)
- Version 1.0: still REJECTED from July (submission ae9abe2a, UNRESOLVED_ISSUES). The next submission attaches a new build to 1.0.
- TestFlight: build 1.0 (15) VALID, IN_BETA_TESTING (internal). Later iOS CI runs were cancelled by GitHub
  ("job was not acquired by Runner", macOS capacity), not by errors; no native iOS code changed after build 15.
- Apple email 2026-12-14 5:01 AM ET (to lesaruss@gmail.com): build 15 warning ITMS-90725 only. From April 2027
  uploads need the iOS 27 SDK (Xcode 27). No effect on launch.
- In-app purchases: 13 non-consumables created by API on 2026-12-17, all MISSING_METADATA (each needs a review screenshot):
  unlock_roxanne 6848399071, unlock_lex_from_brixton 6848399680, unlock_shamanic_resin 6848399738,
  unlock_riku 6848399742, unlock_straight_and_narrow 6848399691, unlock_nilo_wave 6848399835,
  unlock_rustblood_prophets 6848399872, unlock_mad_tings 6848399827, unlock_vuka 6848399782,
  unlock_likkle_bro 6848399903, unlock_likkle_sis 6848399756, unlock_mr_russell 6848399966, unlock_vow 6848399991.
  Each: name and en-US display "Unlock <Artist>", description "Every song by <Artist>, forever.", $11.00 USD base
  price, available in 175 territories and new ones, not family sharable.
- Paid Applications agreement status: not readable by API, unknown.

Google Play, LESARUSS Inc. account 5154985357477749293, app com.lesaruss.geekfon (created by Sean 2026-12-14, Draft)
- Internal testing: release 1.0 (18), status completed (bundle 18).
- CI service account vegans-explore-play@lesaruss-493806 has app permissions (Sean). It also holds account-wide
  production release from the Vegans Explore setup; CI only writes the internal track.
- In-app products: none. The old inappproducts API answers "Please migrate to the new publishing API"; the new
  monetization.onetimeproducts flow (scripts/mobile/store-products.edge.ts) stopped at pricing:convertRegionPrices
  with "Precondition check failed", most likely because the Play account has no payments profile.

RevenueCat
- Live site carries only the iOS public SDK key (appl_...). No Android (goog_) key, no API access from sessions,
  products and the current offering not confirmed. The app finds a product by identifier in offerings.current.

## Code state

- On main (live on geekfon.ai, PR #25, 8849e88): native tab bars, background audio, offline page, app mode
  (Stripe refused in the app, $11 artist unlock through RevenueCat, Society price hidden in the app), Delete my
  account, AppBridge (tab routing, Android now-playing, ignores data: primers), mobile CI and gfs-ci-keys.
- Branch claude/geekfon-iap-1766000000 (146bcf1, Vercel preview green, NOT merged, no PR yet; the merge call was
  held for Sean's approval): RevenueCat webhook grants unlocks on NON_RENEWING_PURCHASE (before this a paid unlock
  was never written), unlock_vow added, RevenueCat key per platform (NEXT_PUBLIC_REVENUECAT_ANDROID_KEY,
  NEXT_PUBLIC_REVENUECAT_IOS_KEY or the existing NEXT_PUBLIC_REVENUECAT_API_KEY), store product script and list
  (scripts/mobile/store-products.edge.ts, scripts/mobile/store-products.json). This handoff is on that branch too.
- $111 Founding is Society membership (PR #20, web pay link after approval): not an in-app product.

## Infrastructure

- gfs-ci-keys (Supabase edge function, verify_jwt false, GitHub OIDC): hands CI the store keys; stores
  GFS_ANDROID_UPLOAD_KEYSTORE_B64 / GFS_ANDROID_UPLOAD_PASSWORD and GFS_IOS_DIST_P12_B64 / GFS_IOS_DIST_P12_PASSWORD /
  GFS_IOS_DIST_CERT_ID (all made by CI, keep forever); logs each run to stream_events (keywords mobile-ci).
- gfs-once-store-status: stubbed to 410. Its last real version is scripts/mobile/store-products.edge.ts; redeploy
  with a fresh run key to finish Play products or add review screenshots.
- CI triggers on pushes to claude/geekfon-app-store-** and mobile/** (paths filter), not on main.

## Ledger (every item from the session, where it is stored)

| # | Item | Stored at |
|---|------|-----------|
| 1 | Canon loaded, live store state read (ASC rejected 1.0, Play none) | playbook_records geekfon-launch 2026-12-14; docs/handoff/2026-12-14 |
| 2 | iOS native tab bar, background audio, offline page, plist fixes | main (PR #25) |
| 3 | Android bottom nav, NowPlaying foreground service | main (PR #25) |
| 4 | App mode: Stripe blocked in app, IAP routing, /apply price hidden | main (PR #25), verified live 2026-12-16 |
| 5 | Delete my account (/api/you/delete) | main (PR #25) |
| 6 | Mobile CI + OIDC key relay, manual signing, Xcode 26 | main; error_registry IOS-CI-CLOUD-SIGNING-PERMISSION, CI-PIPED-STEP-MASKS-FAILURE |
| 7 | Android upload key and Apple Distribution certificate made by CI | lesaruss_secrets GFS_ANDROID_UPLOAD_*, GFS_IOS_DIST_* |
| 8 | TestFlight 1.0 (15), Play internal 1.0 (18) | stream_events 2026-12-14; playbook geekfon-launch |
| 9 | ITMS-90725 email, follow-up before April 2027 | playbook geekfon-launch 2026-12-14 |
| 10 | Play app created, service account permissions | playbook geekfon-launch 2026-12-14 |
| 11 | AppBridge primer fix for the two-element radio | main (PR #25) |
| 12 | 13 App Store in-app products | playbook geekfon-launch 2026-12-17; this doc |
| 13 | Play products blocked at pricing | playbook geekfon-launch 2026-12-17; this doc |
| 14 | Webhook NON_RENEWING_PURCHASE fix, unlock_vow, per-platform key | branch claude/geekfon-iap-1766000000 146bcf1 |
| 15 | Founding $111 is not an in-app product (correction) | playbook geekfon-launch 2026-12-17 |
| 16 | lesaruss@gmail.com Gmail token expired (Apple mail unreadable) | playbook geekfon-launch 2026-12-14 |
| 17 | Push alerts for drops: not built | this doc (open) |
| 18 | Mac runner capacity cancelled iOS runs | this doc |

## Needs Sean

1. Approve merging branch claude/geekfon-iap-1766000000 into main (webhook fix must be live before any real purchase).
2. RevenueCat v2 secret API key for host api.revenuecat.com, entered through the session's secure credential form (the fresh session asks), so Logan can load the 13 products, the current offering and the Android app and its goog_ key.
3. Google Play payments profile for the LESARUSS Inc. account: [Play Console](https://play.google.com/console/u/0/developers/5154985357477749293), Settings, Payments profile. Needed before Play can price products.
4. Confirm the Paid Applications agreement, banking and tax are active: [App Store Connect Business](https://appstoreconnect.apple.com/business).
5. On-device test of TestFlight 1.0 (15): four tabs, radio with the phone locked.
6. Reconnect lesaruss@gmail.com in BrandDesk Outreach so sessions can read Apple's App Store Connect mail.

## Next steps for Logan (in order)

1. After the merge: verify the webhook live (RevenueCat test event) and the per-platform key.
2. With RevenueCat access: products, current offering with 13 packages, Android app, goog_ key into code or Vercel.
3. After the payments profile: run the Play product flow (store-products.edge.ts, store "play"), batches of 3.
4. Review screenshots for the 13 Apple products (artist Support sheet in app mode, iPhone size), then the listing,
   screenshots, privacy labels, review notes and review sign-in account for the Dec 21 submission.
5. Push alerts for drops (APNs key and Firebase needed from Sean).
