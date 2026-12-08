// geekfon.ai/pulse: the GeekFon Pulse, every artist story and interview in one place (Sean, 2026-12-07).
import type { Metadata } from "next";
import PulseView from "@/components/radio2/PulseView";
import { loadPulse } from "@/lib/server/artistPage";

export const dynamic = "force-dynamic";

const TITLE = "The Pulse, GeekFon Society";
const DESCRIPTION = "Interviews, backstories and news from every GeekFon artist. Read the story, then go meet the artist.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "https://geekfon.ai/pulse" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "https://geekfon.ai/pulse", siteName: "GeekFon Society", type: "website", images: [{ url: "/icons/icon-512.png", width: 512, height: 512 }] },
  twitter: { card: "summary", title: TITLE, description: DESCRIPTION },
};

export default async function PulsePage() {
  const stories = await loadPulse();
  return <PulseView stories={stories} />;
}
