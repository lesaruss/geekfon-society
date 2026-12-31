// geekfon.ai/<artist>/news/<slug>: a press article, opened inside the artist page (Sean, 2026-12-31:
// "I want it to open up within it, within the actual page ... with a breadcrumb that takes you back to
// all of the press articles"). Same Seat 2 shell and ArtistView as /<artist>, with the Press tab showing
// the article. The address stays shareable; a draft or unknown article 404s, as before.
import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ArtistView from "@/components/radio2/ArtistView";
import { loadArtistPage } from "@/lib/server/artistPage";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ artist: string; slug: string }> };

const load = cache(async (artist: string, slug: string) => {
  const data = await loadArtistPage(artist);
  const item = data?.press.find(p => p.slug === slug) ?? null;
  return data && item ? { data, item } : null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { artist, slug } = await params;
  const r = await load(artist, decodeURIComponent(slug));
  if (!r) return { title: { absolute: "GeekFon Society" } };
  const { data, item } = r;
  const title = `${item.title}, ${data.name}`;
  const url = `https://geekfon.ai/${data.slug}/news/${item.slug}`;
  const image = item.thumb || data.portrait;
  const images = image ? [{ url: image }] : [{ url: "/icons/icon-512.png", width: 512, height: 512 }];
  const description = item.blurb || `${data.name} on GeekFon Society.`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "GeekFon Society", type: "article", images },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, images: images.map(i => i.url) },
  };
}

export default async function ArtistArticlePage({ params }: Props) {
  const { artist, slug } = await params;
  const r = await load(artist, decodeURIComponent(slug));
  if (!r) notFound();
  return <ArtistView initial={r.data} article={r.item.slug} />;
}
