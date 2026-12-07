// Who can appear in the artists' group chat, with how they look there. One
// list for the Chat Writers' Room and the chat on the artist pages, so a
// line from anyone the room can cast always renders with a name and face.
//
// The roster (gfs_artists) plus the GeekFon figures who aren't roster artists
// (2026-10-04, Sean: "we don't need to have V on there. Logan's now going to
// take the role that V used to have... he definitely needs to be on there...
// LoLA needs to be on there for sure"). V is left out; Mr. Russell is the old
// display identity merged into Logan, so it's left out as its own row, but
// Logan's chat username matches his profile, "Logan Russell" since
// 2026-10-23 (Sean: the artist is Logan, the son of Lazarus and V; Mr. Russell
// is now only an alias and Sean's human legacy catalog). The others call him
// Logan in their lines.
//
// Avatars: a square head-and-shoulders crop made for the chat
// (profile.chatAvatar on gfs_artists, meta.chatAvatar on artists), falling
// back to the full portrait (Sean, 2026-10-05: faces were cut off).
import type { SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./supabaseAdmin";

export type ChatCastMember = {
  slug: string; name: string; avatar: string | null; accent: string | null; hasVoice: boolean;
  /** The band a member account belongs to, shown next to her name. */
  group?: { slug: string; name: string } | null;
};
type Member = { name?: string; color?: string; chatAvatar?: string; img?: string };

/** Chat slug of a band member: her name in lowercase (Aoi -> aoi). */
export const memberSlug = (name: string) => name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");

const LEAVE_OUT = new Set(["v", "mr-russell"]);
// Unlisted artists (profile.unlisted, not launched yet) stay out of the chat cast too.
const listed = (a: { slug: string; profile?: Record<string, unknown> | null }) => !LEAVE_OUT.has(a.slug) && a.profile?.unlisted !== true;
// Non-roster figures who take part in the chat: slug -> character_agents slug.
const FIGURES = ["logan", "lola"];
// Chat usernames that differ from the character's name.
const DISPLAY_NAME: Record<string, string> = { logan: "Logan Russell" };
// gfs_artists slugs that differ from their character_agents slug.
export const AGENT_SLUG: Record<string, string> = { riku: "riku-hayasaka" };

function mediaAvatar(path: string | null): string | null {
  if (!path) return null;
  if (/^https?:/.test(path)) return path;
  return `${SUPABASE_URL}/storage/v1/render/image/public/geekfon-media/artists/${path}?width=240&quality=80`;
}

export async function loadChatCast(sb: SupabaseClient): Promise<ChatCastMember[]> {
  const [{ data: artists }, { data: agents }, { data: figures }] = await Promise.all([
    sb.from("gfs_artists").select("slug, name, profile").order("name"),
    sb.from("character_agents").select("slug, display_name").eq("brand_slug", "geekfon-society").eq("active", true),
    sb.from("artists").select("slug, name, hero_art_path, color, meta").in("slug", FIGURES),
  ]);
  const voice = new Map((agents ?? []).map((a: { slug: string; display_name: string }) => [a.slug, a.display_name]));

  const roster: ChatCastMember[] = (artists ?? [])
    .filter(listed)
    .map((a: { slug: string; name: string; profile: Record<string, unknown> | null }) => ({
      slug: a.slug,
      name: a.name,
      avatar: (a.profile?.chatAvatar as string) || (a.profile?.profileUrl as string) || null,
      accent: (a.profile?.accent as string) || null,
      hasVoice: voice.has(AGENT_SLUG[a.slug] || a.slug),
    }));

  const members: ChatCastMember[] = (artists ?? [])
    .filter(listed)
    .flatMap((a: { slug: string; name: string; profile: Record<string, unknown> | null }) =>
      ((Array.isArray(a.profile?.members) ? a.profile!.members : []) as Member[])
        .filter(m => m?.name)
        .map(m => ({
          slug: memberSlug(m.name!),
          name: m.name!,
          avatar: m.chatAvatar || m.img || null,
          accent: m.color || (a.profile?.accent as string) || null,
          // Members speak through the band's persona until they get their own.
          hasVoice: voice.has(AGENT_SLUG[a.slug] || a.slug),
          group: { slug: a.slug, name: a.name },
        })));

  const extra: ChatCastMember[] = FIGURES.map(slug => {
    const f = (figures ?? []).find((x: { slug: string }) => x.slug === slug) as { name: string; hero_art_path: string | null; color: string | null; meta: Record<string, unknown> | null } | undefined;
    return {
      slug,
      name: DISPLAY_NAME[slug] || voice.get(slug) || f?.name || slug,
      avatar: (f?.meta?.chatAvatar as string) || mediaAvatar(f?.hero_art_path ?? null),
      accent: f?.color || null,
      hasVoice: voice.has(slug),
    };
  });

  return [...extra, ...roster, ...members];
}
