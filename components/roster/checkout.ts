"use client";
// Starts the $11 support checkout (the live "album" plan in app/api/checkout;
// its Stripe webhook writes the gfs_artist_unlocks row the entitlement check
// reads). Returns an error message, or null once the browser is redirecting.
import { supabase } from "@/lib/supabase";
import { isEmbedded, openTop } from "@/components/EmbedBridge";
import { isApp, appHidesPurchases } from "@/lib/appMode";
import { purchaseArtistUnlock } from "@/lib/revenuecat";

// Artists without an album yet sell the $11 season pass for that artist
// (plan "season-pass", same gfs_artist_unlocks row and entitlement).
const CURRENT_SEASON = "Season 1";

export async function startSupportCheckout(albumId: string | null, slug: string): Promise<string | null> {
  // App version 1.0 has no in-app purchases (Path B, lib/appMode.ts): do nothing. The buttons are hidden too.
  if (appHidesPurchases()) return null;
  // Inside another site's frame the purchase happens on geekfon.ai in the whole window (2026-11-01).
  if (isEmbedded()) { openTop(`/${slug}?tab=support`); return null; }
  // In the app the same $11 unlock is an App Store / Google Play purchase
  // (RevenueCat product unlock_<artist>; its webhook writes the same
  // gfs_artist_unlocks row). It needs a signed-in account to attach to.
  if (isApp()) {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) {
      window.location.href = `/login?redirect=${encodeURIComponent(`/${slug}`)}`;
      return null;
    }
    const r = await purchaseArtistUnlock(slug);
    if (r.success) { window.location.reload(); return null; }
    return r.error === "cancelled" ? null : "This purchase is not available in the app yet.";
  }
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(albumId
        ? { plan: "album", albumId, userId: session?.user?.id || null, returnUrl: `/${slug}` }
        : { plan: "season-pass", artistSlug: slug, season: CURRENT_SEASON, userId: session?.user?.id || null, returnUrl: `/${slug}` }),
    });
    const body = await res.json();
    if (body.url) { window.location.href = body.url; return null; }
    return body.error || "Checkout could not start. Please try again.";
  } catch {
    return "Checkout could not start. Please try again.";
  }
}
