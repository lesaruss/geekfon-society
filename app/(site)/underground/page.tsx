// geekfon.ai/underground: the Underground Top 100, the Society's chart (Sean, 2026-12-14,
// playbook_records f62eb6ed). Parent: app/(site)/new-finds/page.tsx. View: components/radio2/UndergroundView.
import type { Metadata } from "next";
import UndergroundView from "@/components/radio2/UndergroundView";

const DESC = "The GeekFon Society chart. Members submit, members vote, and the top 100 rise. A vote counts only if you listened.";

export const metadata: Metadata = {
  title: { absolute: "The Underground Top 100, GeekFon Society" },
  description: DESC,
  alternates: { canonical: "https://geekfon.ai/underground" },
  openGraph: { title: "The Underground Top 100, GeekFon Society", description: DESC, url: "https://geekfon.ai/underground" },
};

export default function UndergroundPage() {
  return <UndergroundView />;
}
