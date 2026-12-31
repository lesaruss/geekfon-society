import { NextRequest, NextResponse } from "next/server";
import { isAppRequest, APP_CHECKOUT_REFUSAL } from "@/lib/server/appRequest";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";
import { SOCIETY_PLANS, isSocietyPlan, foundingOpen, SOCIETY_RENEWAL_TERMS } from "@/lib/societyPlans";

const PRICE_MAP: Record<string, string | undefined> = {
  "pack-starter":  process.env.STRIPE_PRICE_LESARS_STARTER,
  "pack-standard": process.env.STRIPE_PRICE_LESARS_STANDARD,
  "pack-power":    process.env.STRIPE_PRICE_LESARS_POWER,
  "all-access":    process.env.STRIPE_PRICE_ALL_ACCESS,
  "passport":      process.env.STRIPE_PRICE_PASSPORT,
  // Added 2026-07-23: one-time $11 per-artist "Full Experience" unlock,
  // the only paid mechanic going forward - see gfs_artist_unlocks. The
  // Points packs and All-Access rows above are left in place (no longer
  // reachable from any UI) rather than deleted, since the RevenueCat
  // webhook still references them and ripping them out isn't needed to
  // ship this.
  "artist-unlock": process.env.STRIPE_PRICE_ARTIST_UNLOCK,
};

const LESARS_MAP: Record<string, number> = {
  "pack-starter":  500,
  "pack-standard": 1000,
  "pack-power":    5000,
  // 2026-09-06 (Sean, direct correction, geekfon-society-blueprint canon):
  // All Access grants 1,500 points/month, not the 1,100 the universal $1=100
  // convention would imply. This is a locked exception for the monthly
  // subscription specifically -- one-off LESARs packs below still follow the
  // strict 100:1 rate. See public.briefings slug geekfon-society-blueprint.
  "all-access":    1500,
  "passport":      111,
  "artist-unlock": 0,
};

export async function POST(req: NextRequest) {
  // Never open Stripe inside the GeekFon app (App Store 3.1.1, Play payments policy).
  if (isAppRequest(req)) return NextResponse.json({ error: APP_CHECKOUT_REFUSAL, app: true }, { status: 403 });
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2024-06-20" });
  const supabase = createClient(
    (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL)!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  try {
    const { plan, userId, returnUrl, artistSlug, season, albumId, packAmount: rawPackAmount, payToken, refCode } = await req.json();

    // GeekFon Society membership. Open join (Sean, 2026-12-31): anyone can join
    // for $11 a month at geekfon.ai/society, signed in or not; Stripe collects the
    // email of a visitor who is not signed in, and the webhook makes their account.
    // An approved applicant's private token (/start/<token>) still works. Founding
    // ($111) is not sold. Price comes from Stripe by lookup_key, never the client.
    // The webhook sets gfs_members.tier and pays the inviter 150 points.
    if (isSocietyPlan(plan)) {
      if (plan === "society-founding" && !foundingOpen()) {
        return NextResponse.json({ error: "Membership is $11 a month." }, { status: 410 });
      }
      const spec = SOCIETY_PLANS[plan];
      const origin = req.headers.get("origin") || "https://geekfon.ai";
      const ref = typeof refCode === "string" && /^[A-Za-z0-9]{4,16}$/.test(refCode.trim()) ? refCode.trim().toUpperCase() : "";

      let email: string | undefined;
      let meta: Record<string, string> = { plan };
      let back = `${origin}/society`;
      if (payToken) {
        if (typeof payToken !== "string") return NextResponse.json({ error: "This link isn't valid." }, { status: 400 });
        const { data: app } = await supabase
          .from("gfs_society_applications")
          .select("id, email, name, status")
          .eq("pay_token", payToken)
          .maybeSingle();
        if (!app) return NextResponse.json({ error: "We couldn't find this invitation." }, { status: 404 });
        if (app.status === "paid") return NextResponse.json({ error: "You're already a member. Welcome back." }, { status: 409 });
        if (app.status !== "approved") return NextResponse.json({ error: "This invitation isn't active." }, { status: 403 });
        email = app.email;
        meta = { ...meta, application_id: app.id, pay_token_tail: payToken.slice(-6) };
        back = `${origin}/start/${encodeURIComponent(payToken)}`;
      } else {
        // Signed in: bill that account. Not signed in: Stripe asks for an email.
        const bearer = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
        if (bearer) {
          const { data: u } = await supabase.auth.getUser(bearer);
          if (u?.user?.email) {
            const { data: m } = await supabase.from("gfs_members").select("tier, subscription_status").eq("user_id", u.user.id).maybeSingle();
            if (m && (m.tier === "founding" || m.tier === "lifetime" || (m.tier === "society" && m.subscription_status !== "canceled"))) {
              return NextResponse.json({ error: "You're already a member. Welcome back." }, { status: 409 });
            }
            email = u.user.email;
            meta.user_id = u.user.id;
          }
        }
        meta.open_join = "1";
      }
      if (ref) meta.ref_code = ref;

      const prices = await stripe.prices.list({ lookup_keys: [spec.lookupKey], active: true, limit: 1 });
      const price = prices.data[0];
      if (!price || price.unit_amount !== spec.cents) {
        console.error("[checkout] society price missing or wrong amount", spec.lookupKey, price?.id, price?.unit_amount);
        return NextResponse.json({ error: "Checkout is not set up yet. Please try again soon." }, { status: 503 });
      }

      const session = await stripe.checkout.sessions.create({
        mode: plan === "society-monthly" ? "subscription" : "payment",
        line_items: [{ price: price.id, quantity: 1 }],
        ...(email ? { customer_email: email } : {}),
        success_url: `${back}?checkout=success`,
        cancel_url: `${back}?checkout=cancelled`,
        metadata: meta,
        ...(meta.application_id ? { client_reference_id: meta.application_id } : meta.user_id ? { client_reference_id: meta.user_id } : {}),
        // Renewal terms beside Stripe's pay button, where the card is entered
        // (ROSCA: disclose before taking billing details; Fla. Stat. 501.165).
        custom_text: { submit: { message: plan === "society-monthly"
          ? SOCIETY_RENEWAL_TERMS
          : "One payment of $111. Your Founding Membership never renews and you will not be charged for it again." } },
        ...(plan === "society-monthly"
          ? { subscription_data: { metadata: meta } }
          : { customer_creation: "always" as const, payment_intent_data: { metadata: meta } }),
      });
      return NextResponse.json({ url: session.url });
    }

    // Album (added 2026-09-27, playbook geekfon-album-model, canon
    // canon-geekfon-album-model): the $11 album - finished or pre-order - is
    // the product, and buying it unlocks that artist's whole world for good.
    // Same shape as season-pass below (inline price_data, guest checkout
    // allowed, webhook records a gfs_artist_unlocks row), but keyed to a
    // gfs_albums row the HQ roster owns. Everything about the album comes
    // from that row server-side; the client only names which one. An album
    // still in_progress is sold as a pre-order at the same $11, and the
    // buyer is marked a Founding Fan. Flat price: the season-pass loyalty
    // rate (gfs_calc_season_price) is deliberately not applied.
    if (plan === "album") {
      if (!albumId || typeof albumId !== "string") {
        return NextResponse.json({ error: "albumId is required for album" }, { status: 400 });
      }
      const { data: album, error: albumErr } = await supabase
        .from("gfs_albums")
        .select("id, artist_slug, title, working_title, status")
        .eq("id", albumId)
        .maybeSingle();
      if (albumErr || !album) {
        return NextResponse.json({ error: "Album not found" }, { status: 404 });
      }
      const { data: artistRow } = await supabase
        .from("gfs_artists")
        .select("name")
        .eq("slug", album.artist_slug)
        .maybeSingle();

      const isPreorder = album.status !== "released";
      const albumName = album.title ?? album.working_title;
      const artistName = (artistRow as { name?: string } | null)?.name ?? album.artist_slug;

      const origin = req.headers.get("origin") || "https://geekfon.ai";
      const successUrl = returnUrl
        ? `${origin}${returnUrl}?checkout=success&plan=album&album=${encodeURIComponent(album.id)}`
        : `${origin}/you?checkout=success&plan=album`;
      const cancelUrl = returnUrl
        ? `${origin}${returnUrl}?checkout=cancelled`
        : `${origin}/${album.artist_slug}?checkout=cancelled`;

      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        line_items: [{
          price_data: {
            currency: "usd",
            unit_amount: 1100,
            product_data: {
              name: `${artistName} - ${albumName}${isPreorder ? " (Pre-order)" : ""}`,
              description: isPreorder
                ? `Pre-order ${albumName}. Hear every track the moment it's finished, months before it's released anywhere else, plus ${artistName}'s full world on GeekFon. Founding Fan badge included.`
                : `Own ${albumName}, remixes included, plus ${artistName}'s full world on GeekFon.`,
            },
          },
          quantity: 1,
        }],
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: {
          user_id: userId || "",
          plan,
          album_id: album.id,
          artist_slug: album.artist_slug,
          preorder: isPreorder ? "true" : "false",
        },
        ...(userId && { client_reference_id: userId }),
      });

      return NextResponse.json({ url: session.url });
    }

    // Season Pass (added 2026-07-30, Sean-approved rebuild): replaces the flat
    // artist-unlock model above for now. artist-unlock is left in place, not
    // deleted, same "leave it, don't rip it out" pattern already used for the
    // retired Points/All-Access rows below. Price is computed server-side per
    // user via gfs_calc_season_price (loyalty rate: $5.50 if they already own
    // any prior season, $11 if not), so there is no fixed Stripe Price ID for
    // this plan - price_data is built inline on every request instead.
    if (plan === "season-pass") {
      if (!artistSlug || !season) {
        return NextResponse.json({ error: "artistSlug and season are required for season-pass" }, { status: 400 });
      }

      let priceCents = 1100;
      let discountPct = 0;
      if (userId) {
        const { data: priceRow, error: priceErr } = await supabase
          .rpc("gfs_calc_season_price", { p_user_id: userId })
          .single();
        if (priceErr) {
          console.error("[checkout] gfs_calc_season_price failed", priceErr);
        } else if (priceRow) {
          const row = priceRow as { price_cents: number; discount_pct: number };
          priceCents = row.price_cents;
          discountPct = row.discount_pct;
        }
      }

      const origin = req.headers.get("origin") || "https://geekfon.ai";
      const successUrl = returnUrl
        ? `${origin}${returnUrl}?checkout=success&plan=season-pass&season=${encodeURIComponent(season)}`
        : `${origin}/you?checkout=success&plan=season-pass`;
      const cancelUrl = returnUrl
        ? `${origin}${returnUrl}?checkout=cancelled`
        : `${origin}/passport?checkout=cancelled`;

      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        line_items: [{
          price_data: {
            currency: "usd",
            unit_amount: priceCents,
            product_data: {
              name: `GeekFon Society - ${artistSlug} - ${season} Pass`,
              description: "Own this season forever. Download every track.",
            },
          },
          quantity: 1,
        }],
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: {
          user_id: userId || "",
          plan,
          artist_slug: artistSlug,
          season,
          discount_pct_applied: String(discountPct),
        },
        ...(userId && { client_reference_id: userId }),
      });

      return NextResponse.json({ url: session.url });
    }

    // LESARs pack (added 2026-08-14, Sean-locked pricing spec; generalized
    // 2026-08-14 to a tiered lookup table per Sean's "different increments"
    // direction). Fixed dollar tiers, each mapping to a fixed LESARs amount
    // - not a derived multiplier, since 1110/11 is not a clean scalar. The
    // bulk top-up that funds per-song unlocks (150 LESARs unlocks one song,
    // locked 2026-09-06 - see app/api/tracks/unlock/route.ts). Built inline like season-pass
    // above instead of via PRICE_MAP/STRIPE_PRICE_* env vars, since these are
    // fixed prices with no server-side pricing logic needed. The webhook's
    // existing generic `if (userId && plan && lesars > 0) creditLesars(...)`
    // branch (app/api/webhooks/stripe/route.ts) already credits any plan
    // that carries a `lesars` metadata value, so no webhook change was
    // needed to ship this or the tier generalization.
    if (plan === "lesars-pack") {
      if (!userId) {
        return NextResponse.json({ error: "Sign in required to buy a LESARs pack" }, { status: 400 });
      }

      const LESARS_PACKS: Record<number, number> = {
        11: 1110,
        22: 2220,
        55: 5550,
        111: 11100,
      };
      const packAmount = Number(rawPackAmount) || 11;
      const lesarsForPack = LESARS_PACKS[packAmount];
      if (!lesarsForPack) {
        return NextResponse.json({ error: "Invalid LESARs pack amount" }, { status: 400 });
      }
      const priceCents = packAmount * 100;

      const origin = req.headers.get("origin") || "https://geekfon.ai";
      const successUrl = returnUrl
        ? `${origin}${returnUrl}?checkout=success&plan=lesars-pack`
        : `${origin}/you?checkout=success&plan=lesars-pack`;
      const cancelUrl = returnUrl
        ? `${origin}${returnUrl}?checkout=cancelled`
        : `${origin}/passport?checkout=cancelled`;

      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        line_items: [{
          price_data: {
            currency: "usd",
            unit_amount: priceCents,
            product_data: {
              name: `GeekFon Society - ${lesarsForPack.toLocaleString()} LESARs`,
              description: `${lesarsForPack.toLocaleString()} LESARs to spend unlocking songs (150 LESARs unlocks one song).`,
            },
          },
          quantity: 1,
        }],
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: {
          user_id: userId,
          plan,
          lesars: String(lesarsForPack),
        },
        client_reference_id: userId,
      });

      return NextResponse.json({ url: session.url });
    }

    if (!plan || !PRICE_MAP[plan]) {
      return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
    }

    if (plan === "artist-unlock" && !artistSlug) {
      return NextResponse.json({ error: "artistSlug is required for artist-unlock" }, { status: 400 });
    }

    if (userId) {
      const { data: member } = await supabase
        .from("gfs_members")
        .select("user_id")
        .eq("user_id", userId)
        .maybeSingle();
      if (!member) {
        return NextResponse.json({ error: "Member not found" }, { status: 404 });
      }
    }

    const origin = req.headers.get("origin") || "https://geekfon.ai";
    const successUrl = returnUrl
      ? `${origin}${returnUrl}?checkout=success&plan=${plan}`
      : `${origin}/you?checkout=success&plan=${plan}`;
    const cancelUrl = returnUrl
      ? `${origin}${returnUrl}?checkout=cancelled`
      : `${origin}/passport?checkout=cancelled`;

    const isSubscription = plan === "all-access";

    const session = await stripe.checkout.sessions.create({
      mode: isSubscription ? "subscription" : "payment",
      line_items: [{ price: PRICE_MAP[plan]!, quantity: 1 }],
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: {
        user_id: userId || "",
        plan,
        lesars: String(LESARS_MAP[plan] || 0),
        ...(plan === "artist-unlock" ? { artist_slug: artistSlug } : {}),
      },
      ...(userId && { client_reference_id: userId }),
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("[checkout]", err);
    return NextResponse.json({ error: "Checkout failed" }, { status: 500 });
  }
}
// redeploy-nudge: 2026-07-30 all-access price rotated
// redeploy-nudge: 2026-08-16 checkout + webhook Stripe account moved VE -> LESARUSS (Sean-approved)
