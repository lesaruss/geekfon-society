// Underground rules check (2026-12-14). Copied from app/api/admin/new-finds/route.ts. Staff only.
// A person checks the rules (rights, honest label, clean audio, cover, Society rules), never taste.
import { NextResponse } from "next/server";
import { adminClient, requireAdmin } from "@/lib/server/societyAdmin";
import { signPaths } from "@/lib/server/underground";

export async function GET(req: Request) {
  const { denied } = await requireAdmin(req);
  if (denied) return denied;
  const sb = adminClient();
  const { data, error } = await sb.from("gfs_underground_songs").select("*").in("status", ["pending", "live"]).order("submitted_at", { ascending: false }).limit(300);
  if (error) return NextResponse.json({ error: "Database error" }, { status: 500 });
  const signed = await signPaths(sb, (data || []).flatMap(s => [s.audio_path, s.cover_path]), 3600);
  return NextResponse.json({ songs: (data || []).map(s => ({ ...s, listen: signed.get(s.audio_path) || null, cover: s.cover_path ? signed.get(s.cover_path) || null : null })) });
}
