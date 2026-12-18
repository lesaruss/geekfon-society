// Apply to join GeekFon Society (Sean, 2026-12-10). Copied from app/api/pro-apply/route.ts.
// No sign-in needed to apply; Sean reviews at /dashboard/society-applications. Payment comes after approval.
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { SOCIETY_RULES_VERSION } from "@/lib/societyRules";
import { cleanSource } from "@/lib/joinSource";

const SUPA_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://fwbhwfxpncrsfhttimna.supabase.co";
const SUPA_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const MAKES = ["ai", "human", "both", "listen"];
const cut = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);

export async function POST(req: NextRequest) {
  try {
    const b = await req.json();
    if (b.website) return NextResponse.json({ ok: true }); // honeypot: bots fill every field
    const name = cut(b.name, 120);
    const email = cut(b.email, 200).toLowerCase();
    const makes = cut(b.makes, 10);
    const artistName = cut(b.artistName, 120);
    const links = cut(b.links, 1000);
    const artistUrl = cut(b.artistUrl, 500);
    const reason = cut(b.reason, 2000);
    if (!name || !reason || !MAKES.includes(makes)) return NextResponse.json({ error: "Please fill in every required field." }, { status: 400 });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Please enter a valid email." }, { status: 400 });
    if (makes !== "listen" && (!artistName || !artistUrl || !links)) return NextResponse.json({ error: "Tell us your artist name, share a link to your artist and where we can hear your music." }, { status: 400 });
    if (artistUrl && !/^(https?:\/\/)?[^\s.]+\.[^\s]+$/i.test(artistUrl)) return NextResponse.json({ error: "Please share a working link to your artist." }, { status: 400 });
    if (!b.rulesAgreed) return NextResponse.json({ error: "Please agree to the Society rules." }, { status: 400 });

    const sb = createClient(SUPA_URL, SUPA_SERVICE_KEY);
    const { error } = await sb.from("gfs_society_applications").insert({
      name, email, makes, reason,
      city: cut(b.city, 120) || null,
      artist_name: artistName || null,
      artist_url: artistUrl ? (/^https?:\/\//i.test(artistUrl) ? artistUrl : "https://" + artistUrl) : null,
      genres: cut(b.genres, 300) || null,
      links: links || null,
      rules_agreed_at: new Date().toISOString(),
      rules_version: SOCIETY_RULES_VERSION,
      src: cleanSource(b.src), // where they came from (?src=), for the launch scorecard
    });
    if (error) {
      if (error.code === "23505") return NextResponse.json({ ok: true, already: true });
      console.error("society-apply insert error:", error);
      return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("society-apply route error:", err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
