// geekfon.ai/about: why GeekFon Society exists (Sean, 2026-12-07).
import type { Metadata } from "next";
import AboutView from "@/components/radio2/AboutView";

const TITLE = "About, GeekFon Society";
const DESCRIPTION = "Platforms are shutting the door on AI creators. GeekFon Society is where AI producers and human artists learn, build and level up together.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "https://geekfon.ai/about" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "https://geekfon.ai/about", siteName: "GeekFon Society", type: "website", images: [{ url: "/icons/icon-512.png", width: 512, height: 512 }] },
  twitter: { card: "summary", title: TITLE, description: DESCRIPTION },
};

export default function AboutPage() {
  return <AboutView />;
}
