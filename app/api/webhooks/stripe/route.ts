// @ts-nocheck
import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";
import { creditLesars, creditReferralCommission } from "@/lib/ledger";
import { findOrCreateUserIdByEmail } from "@/lib/server/stripeUsers";
import { handleSocietyCheckout, handleSocietySubscription, handleSocietyPaymentFailed } from "@/lib/server/societyMembership";

export const config = { api: { bodyParser: false } };

// findOrCreateUserIdByEmail moved to lib/server/stripeUsers.ts (2026-12-12) so
// the Society membership handler shares it.

export async function POST(req: NextRequest) {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2024-06-20" });
  const supabase = createClient(
    (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL)!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const body = await req.text();
  const sig = req.headers.get("stripe-signature")!;

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch (err) {
    console.error("[webhook] sig verify failed", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;

    // GeekFon Society membership (2026-12-12): society-monthly / society-founding.
    // Handled first and on its own; it never touches LESARs or artist unlocks.
    if (session.metadata?.plan?.startsWith("society-")) {
      const r = await handleSocietyCheckout(stripe, supabase, session);
      if (!r.ok) {
        console.error("[webhook] society checkout failed", session.id, r.error);
        return NextResponse.json({ error: "Society membership write failed" }, { status: 500 });
      }
      return NextResponse.json({ received: true, society: r.note || "recorded" });
    }
    const userId = session.metadata?.user_id;
    const plan = session.metadata?.plan;
    const lesars = parseInt(session.metadata?.lesars || "0", 10);

    if (userId && plan && lesars > 0) {
      await creditLesars(supabase, userId, lesars, plan, session.id);

      // Cross-platform entitlement: tier is the single source of truth read by
      // both web and the native app. tier_source records which purchase surface
      // last set it (stripe here; the RevenueCat webhook sets apple/google).
      if (plan === "passport") {
        await supabase
          .from("gfs_members")
          .update({ tier: "passport", tier_source: "stripe" })
          .eq("user_id", userId)
          .eq("tier", "free");
      }

      if (plan === "all-access") {
        await supabase
          .from("gfs_members")
          .update({ tier: "all-access", tier_source: "stripe" })
          .eq("user_id", userId);
      }

      // Affiliate commission (added 2026-07-27, see lib/ledger.ts) - no-ops
      // silently if this purchaser wasn't referred by anyone.
      await creditReferralCommission(supabase, userId, session.amount_total ?? 0);
    }

    // Per-artist "Full Experience" unlock (added 2026-07-23). Separate branch
    // from the lesars>0 block above since this plan intentionally carries
    // 0 lesars - it is not a Points purchase, it just grants permanent
    // playback access to one artist's full catalog, released or not.
    //
    // Fixed 2026-07-26 per Sean: the unlock button used to force sign-in
    // before checkout, purely so this webhook would have a userId to write.
    // That's backwards - the fix is here, not a login wall on the button.
    // Guests now check out with no account at all; Stripe Checkout always
    // collects an email for one-time payments, so on a guest purchase we
    // find-or-create a Supabase auth user for that email, give them a free
    // gfs_members row, and grant the unlock against that user_id. If they
    // ever log in with the same email (existing email-code login flow),
    // their unlock is already there under the account matched by email.
    if (plan === "artist-unlock" && session.metadata?.artist_slug) {
      let unlockUserId = userId || null;

      if (!unlockUserId) {
        const guestEmail = session.customer_details?.email || (session as any).customer_email;
        if (guestEmail) {
          try {
            unlockUserId = await findOrCreateUserIdByEmail(supabase, guestEmail);
            await supabase
              .from("gfs_members")
              .upsert(
                { user_id: unlockUserId, tier: "free", tier_source: "stripe" },
                { onConflict: "user_id", ignoreDuplicates: true }
              );
          } catch (e) {
            console.error("[webhook] guest artist-unlock provisioning failed", e);
          }
        } else {
          console.error("[webhook] guest artist-unlock with no email on session", session.id);
        }
      }

      if (unlockUserId) {
        await supabase
          .from("gfs_artist_unlocks")
          .upsert(
            {
              user_id: unlockUserId,
              artist_slug: session.metadata.artist_slug,
              source: "stripe",
              amount_cents: session.amount_total ?? 1100,
              external_id: session.id,
            },
            { onConflict: "user_id,artist_slug" }
          );

        // Affiliate commission (added 2026-07-27, see lib/ledger.ts) - covers
        // the guest-checkout path too, since unlockUserId is set either way.
        await creditReferralCommission(supabase, unlockUserId, session.amount_total ?? 1100);
      }
    }

    // Season Pass (added 2026-07-30, Sean-approved rebuild): the new default
    // purchase mechanic, replacing artist-unlock above for now without
    // deleting it. Same guest-checkout pattern as artist-unlock - find or
    // create a Supabase user by email so no one has to log in before paying.
    // Unlike artist-unlock, this writes season + purchase_type + a permanent
    // download_enabled=true flag, and is keyed unique on
    // (user_id, artist_slug, season) so a second season for the same artist
    // creates a new row instead of overwriting the first one's flags.
    if (plan === "season-pass" && session.metadata?.artist_slug && session.metadata?.season) {
      let seasonUserId = userId || null;

      if (!seasonUserId) {
        const guestEmail = session.customer_details?.email || (session as any).customer_email;
        if (guestEmail) {
          try {
            seasonUserId = await findOrCreateUserIdByEmail(supabase, guestEmail);
            await supabase
              .from("gfs_members")
              .upsert(
                { user_id: seasonUserId, tier: "free", tier_source: "stripe" },
                { onConflict: "user_id", ignoreDuplicates: true }
              );
          } catch (e) {
            console.error("[webhook] guest season-pass provisioning failed", e);
          }
        } else {
          console.error("[webhook] guest season-pass with no email on session", session.id);
        }
      }

      if (seasonUserId) {
        await supabase
          .from("gfs_artist_unlocks")
          .upsert(
            {
              user_id: seasonUserId,
              artist_slug: session.metadata.artist_slug,
              season: session.metadata.season,
              purchase_type: "season_pass",
              download_enabled: true,
              discount_pct_applied: Number(session.metadata.discount_pct_applied || 0),
              source: "stripe",
              amount_cents: session.amount_total ?? 1100,
              external_id: session.id,
            },
            { onConflict: "user_id,artist_slug,season" }
          );

        await creditReferralCommission(supabase, seasonUserId, session.amount_total ?? 1100);
      }
    }

    // Album (added 2026-09-27, playbook geekfon-album-model). Same guest
    // pattern as season-pass. The row lands in gfs_artist_unlocks because
    // geekfon.ai already reads any row there as "owns this artist", which
    // is the album rule. season = 'album:<id>' keeps the existing unique key
    // doing the work: a repeat delivery of this event is a no-op, and one
    // person can own several albums by the same artist. A pre-order records
    // founding_fan and holds downloads until the album releases on GeekFon.
    //
    // Unlike the branches above, a failed write returns 500 so Stripe
    // retries delivery - the upsert is idempotent, and a paid album that
    // silently never recorded is the one outcome this must not allow.
    if (plan === "album" && session.metadata?.album_id && session.metadata?.artist_slug) {
      let albumUserId = userId || null;

      if (!albumUserId) {
        const guestEmail = session.customer_details?.email || (session as any).customer_email;
        if (!guestEmail) {
          console.error("[webhook] guest album purchase with no email on session", session.id);
          return NextResponse.json({ error: "No buyer to record album against" }, { status: 500 });
        }
        try {
          albumUserId = await findOrCreateUserIdByEmail(supabase, guestEmail);
          await supabase
            .from("gfs_members")
            .upsert(
              { user_id: albumUserId, tier: "free", tier_source: "stripe" },
              { onConflict: "user_id", ignoreDuplicates: true }
            );
        } catch (e) {
          console.error("[webhook] guest album provisioning failed", session.id, e);
          return NextResponse.json({ error: "Guest provisioning failed" }, { status: 500 });
        }
      }

      const isPreorder = session.metadata.preorder === "true";
      const { error: albumWriteErr } = await supabase
        .from("gfs_artist_unlocks")
        .upsert(
          {
            user_id: albumUserId,
            artist_slug: session.metadata.artist_slug,
            season: `album:${session.metadata.album_id}`,
            album_id: session.metadata.album_id,
            purchase_type: isPreorder ? "album_preorder" : "album",
            founding_fan: isPreorder,
            download_enabled: !isPreorder,
            source: "stripe",
            amount_cents: session.amount_total ?? 1100,
            external_id: session.id,
          },
          { onConflict: "user_id,artist_slug,season" }
        );
      if (albumWriteErr) {
        console.error("[webhook] album unlock write failed", session.id, albumWriteErr);
        return NextResponse.json({ error: "Album unlock write failed" }, { status: 500 });
      }

      await creditReferralCommission(supabase, albumUserId, session.amount_total ?? 1100);
    }
  }

  if (event.type === "invoice.payment_succeeded") {
    const invoice = event.data.object as Stripe.Invoice;
    const userId =
      invoice.metadata?.user_id ||
      (invoice as any).subscription_details?.metadata?.user_id;
    const subId =
      typeof invoice.subscription === "string"
        ? invoice.subscription
        : (invoice.subscription as any)?.id;

    if (userId && subId && invoice.billing_reason === "subscription_cycle") {
      // 2026-09-06 (Sean, direct correction, geekfon-society-blueprint canon):
      // $11/mo renewal grants 1,500 points, a locked exception to the
      // universal 100:1 convention used elsewhere (LESARs packs, etc.).
      await creditLesars(supabase, userId, 1500, "all-access-renewal", invoice.id);
    }
  }

  // GeekFon Society monthly: keep gfs_members.tier in step with the subscription
  // (cancellation, card failure, recovery). Founding is never lowered.
  if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
    const r = await handleSocietySubscription(supabase, event.data.object as Stripe.Subscription, event.type === "customer.subscription.deleted", (event.data as { previous_attributes?: Partial<Stripe.Subscription> }).previous_attributes);
    if (!r.ok) {
      console.error("[webhook] society subscription update failed", event.id, r.error);
      return NextResponse.json({ error: "Society subscription write failed" }, { status: 500 });
    }
  }
  if (event.type === "invoice.payment_failed") {
    const r = await handleSocietyPaymentFailed(supabase, event.data.object as Stripe.Invoice);
    if (!r.ok) {
      console.error("[webhook] society payment_failed write failed", event.id, r.error);
      return NextResponse.json({ error: "Society payment_failed write failed" }, { status: 500 });
    }
  }

  return NextResponse.json({ received: true });
}
