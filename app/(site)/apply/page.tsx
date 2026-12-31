// geekfon.ai/apply: for artists, labels and managers, the path to TalentVangelist
// (Sean, 2026-12-31). Fans join at /society. Was the GeekFon artist application
// (ApplyView, Sean 2026-12-10); approved applicants' /start/<token> links still work.
import type { Metadata } from "next";
import ArtistPathView from "@/components/radio2/ArtistPathView";

const TITLE = "For artists, labels and managers, GeekFon Society";
const DESCRIPTION = "GeekFon Society is our own universe of artists and fans. For your artists or your label, TalentVangelist brings the same production, marketing and management.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "https://geekfon.ai/apply" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "https://geekfon.ai/apply", siteName: "GeekFon Society", type: "website", images: [{ url: "/icons/icon-512.png", width: 512, height: 512 }] },
  twitter: { card: "summary", title: TITLE, description: DESCRIPTION },
};

export default function ApplyPage() {
  return <ArtistPathView />;
}
