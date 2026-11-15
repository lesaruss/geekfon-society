// New Finds takedown requests (2026-12-14). Anyone who owns a song on New Finds can ask for it to come
// down; the page promises off the air within 2 business days. Writes gfs_new_finds_takedowns
// (service role only, RLS on, no policies). Staff handle them in /dashboard/new-finds.
// Parent: app/api/new-talent/route.ts.
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const SUPA_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://fwbhwfxpncrsfhttimna.supabase.co";
const SUPA_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

export async function POST(req: NextRequest) {
  try {
    const b = await req.json();
    if (str(b.website, 200)) return NextResponse.json({ ok: true }); // honeypot
    const artist_name = str(b.artistName, 120);
    const song_title = str(b.songTitle, 160);
    const email = str(b.email, 200).toLowerCase();
    const reason = str(b.reason, 1500);
    if (!artist_name || !song_title) return NextResponse.json({ error: "Add the artist name and the song title." }, { status: 400 });
    if (!isEmail(email)) return NextResponse.json({ error: "Check your email address." }, { status: 400 });
    const sb = createClient(SUPA_URL, SUPA_SERVICE_KEY);
    const { error } = await sb.from("gfs_new_finds_takedowns").insert({
      artist_name, song_title, email, reason: reason || null, is_rights_holder: b.isRightsHolder !== false,
    });
    if (error) {
      console.error("new-finds takedown insert error:", error);
      return NextResponse.json({ error: "We could not save that. Try again in a minute." }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("new-finds takedown route error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
