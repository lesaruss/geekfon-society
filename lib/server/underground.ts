// Server helpers for the Underground Top 100 (2026-12-14). Rules live in lib/underground.ts.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Viewer } from "./entitlements";
import { MEMBER_TIERS } from "@/lib/underground";

export const UG_BUCKET = "gfs-underground";
const ADMIN_EMAIL = "contact@lesaruss.com";

export type UgMember = { isMember: boolean; staff: boolean; since: Date | null };

/** Society members ($11 a month or Founding) take part; staff can look but never submit. */
export async function ugMember(sb: SupabaseClient, viewer: Viewer | null): Promise<UgMember> {
  if (!viewer) return { isMember: false, staff: false, since: null };
  const { data: m } = await sb.from("gfs_members").select("tier, role, tier_updated_at, created_at").eq("user_id", viewer.id).maybeSingle();
  const staff = viewer.email === ADMIN_EMAIL || m?.role === "super_admin";
  const isMember = !!m?.tier && MEMBER_TIERS.has(m.tier);
  const since = m?.tier_updated_at || m?.created_at;
  return { isMember, staff, since: isMember && since ? new Date(since) : null };
}

/** True when the name is (or is the slug of) a GeekFon roster artist. The showroom never competes with members. */
export async function isRosterName(sb: SupabaseClient, name: string): Promise<boolean> {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");
  const n = norm(name);
  if (!n) return false;
  const { data } = await sb.from("gfs_artists").select("slug, name");
  return (data || []).some((a: { slug: string; name: string | null }) => norm(a.slug) === n || norm(a.name || "") === n);
}

/** Short-lived signed URLs for audio and covers, keyed by path. */
export async function signPaths(sb: SupabaseClient, paths: (string | null | undefined)[], ttl = 7200): Promise<Map<string, string>> {
  const list = [...new Set(paths.filter((p): p is string => !!p))];
  const out = new Map<string, string>();
  if (!list.length) return out;
  const { data } = await sb.storage.from(UG_BUCKET).createSignedUrls(list, ttl);
  for (const d of data || []) if (d.path && d.signedUrl) out.set(d.path, d.signedUrl);
  return out;
}
