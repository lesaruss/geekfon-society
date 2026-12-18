// geekfon.ai/top-10: the 10 most hearted songs on GeekFon Radio (GFS Session 4, 2026-12-18).
// Data: lib/server/topHearts.ts (radio_heart_top, last 30 days). Rebuilt every 10 minutes.
import type { Metadata } from "next";
import TopTenView from "@/components/radio2/TopTenView";
import { topHearted, TOP_DAYS } from "@/lib/server/topHearts";

export const revalidate = 600;

const TITLE = "Top 10, GeekFon Society";
const DESCRIPTION = "The 10 most hearted songs on GeekFon Radio, counted from every heart listeners tap. One heart per person, free to join in.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "https://geekfon.ai/top-10" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "https://geekfon.ai/top-10", siteName: "GeekFon Society", type: "website", images: [{ url: "/icons/icon-512.png", width: 512, height: 512 }] },
  twitter: { card: "summary", title: TITLE, description: DESCRIPTION },
};

export default async function TopTenPage() {
  const songs = await topHearted();
  return <TopTenView songs={songs} days={TOP_DAYS} />;
}
