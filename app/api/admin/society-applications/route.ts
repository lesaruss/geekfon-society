// Society applications queue (Sean, 2026-12-10). Copied from app/api/admin/pro-applications/route.ts.
import { NextResponse } from "next/server";
import { adminClient, requireAdmin } from "@/lib/server/societyAdmin";


export async function GET(req: Request) {
  const { denied } = await requireAdmin(req);
  if (denied) return denied;
  const { data, error } = await adminClient()
    .from("gfs_society_applications").select("*").order("created_at", { ascending: false }).limit(200);
  if (error) return NextResponse.json({ error: "Database error" }, { status: 500 });
  return NextResponse.json({ applications: data || [] });
}
