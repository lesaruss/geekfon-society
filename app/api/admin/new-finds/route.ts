// New Finds review queue (2026-12-14). Copied from app/api/admin/society-applications/route.ts.
// Staff only. Returns submissions with short-lived signed audio links (so a person can listen to
// every song) and takedown requests.
import { NextResponse } from "next/server";
import { adminClient, requireAdmin } from "@/lib/server/societyAdmin";

type Song = { title: string; kind: "file" | "link"; path?: string; url?: string };

export async function GET(req: Request) {
  const { denied } = await requireAdmin(req);
  if (denied) return denied;
  const sb = adminClient();
  const [{ data: subs, error }, { data: takedowns, error: tdErr }] = await Promise.all([
    sb.from("gfs_new_talent_submissions").select("*").order("created_at", { ascending: false }).limit(200),
    sb.from("gfs_new_finds_takedowns").select("*").order("created_at", { ascending: false }).limit(200),
  ]);
  if (error || tdErr) return NextResponse.json({ error: "Database error" }, { status: 500 });

  // Bucket paths are stored as "gfs-new-talent/<date>/<file>"; sign the part after the bucket.
  const paths = (subs || []).flatMap(s => ((s.songs as Song[]) || []).filter(x => x.kind === "file" && x.path).map(x => x.path!.replace(/^gfs-new-talent\//, "")));
  const signed = new Map<string, string>();
  if (paths.length) {
    const { data } = await sb.storage.from("gfs-new-talent").createSignedUrls(paths, 3600);
    for (const d of data || []) if (d.signedUrl && d.path) signed.set(d.path, d.signedUrl);
  }
  const submissions = (subs || []).map(s => ({
    ...s,
    songs: ((s.songs as Song[]) || []).map(x => ({ ...x, listen: x.kind === "file" ? signed.get((x.path || "").replace(/^gfs-new-talent\//, "")) || null : x.url || null })),
  }));
  return NextResponse.json({ submissions, takedowns: takedowns || [] });
}
