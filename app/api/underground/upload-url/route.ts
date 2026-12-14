// Signed upload URL for an Underground song or its cover (2026-12-14). Members only.
// Parent: app/api/new-talent/upload-url/route.ts.
import { NextRequest, NextResponse } from "next/server";
import { viewerFromRequest } from "@/lib/server/entitlements";
import { serviceClient } from "@/lib/server/supabaseAdmin";
import { ugMember, UG_BUCKET } from "@/lib/server/underground";

const AUDIO = new Set(["mp3", "wav", "m4a", "aac", "flac"]);
const IMAGE = new Set(["jpg", "jpeg", "png", "webp"]);

export async function POST(req: NextRequest) {
  const sb = serviceClient();
  const viewer = await viewerFromRequest(req);
  if (!sb || !viewer) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const m = await ugMember(sb, viewer);
  if (!m.isMember) return NextResponse.json({ error: "The Underground is for GeekFon Society members." }, { status: 403 });
  const { kind, filename, contentType, size } = await req.json().catch(() => ({}));
  const ext = String(filename || "").split(".").pop()?.toLowerCase() || "";
  const isAudio = kind === "audio";
  if (isAudio ? !AUDIO.has(ext) || !String(contentType).startsWith("audio/") : !IMAGE.has(ext) || !String(contentType).startsWith("image/"))
    return NextResponse.json({ error: isAudio ? "Audio files only (MP3, WAV, M4A, AAC or FLAC)." : "Cover art must be JPG, PNG or WebP." }, { status: 400 });
  const max = isAudio ? 50 : 8;
  if (typeof size === "number" && size > max * 1024 * 1024) return NextResponse.json({ error: `Up to ${max} MB.` }, { status: 400 });
  const path = `${viewer.id}/${isAudio ? "audio" : "cover"}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  const { data, error } = await sb.storage.from(UG_BUCKET).createSignedUploadUrl(path);
  if (error || !data) return NextResponse.json({ error: "Could not start the upload. Try again." }, { status: 500 });
  return NextResponse.json({ signedUrl: data.signedUrl, path });
}
