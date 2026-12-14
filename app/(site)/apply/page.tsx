// geekfon.ai/apply: Apply to join GeekFon Society (Sean, 2026-12-10). Membership is by application
// (canon-geekfon-album-model society_model_2026_12_07).
import type { Metadata } from "next";
import ApplyView from "@/components/radio2/ApplyView";

const TITLE = "Apply to join, GeekFon Society";
const DESCRIPTION = "GeekFon Society is a home for AI artists and human artists. Membership is by application: $11 a month for a seat in the Society, with first access to your own artist page and the Underground as they open.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "https://geekfon.ai/apply" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "https://geekfon.ai/apply", siteName: "GeekFon Society", type: "website", images: [{ url: "/icons/icon-512.png", width: 512, height: 512 }] },
  twitter: { card: "summary", title: TITLE, description: DESCRIPTION },
};

export default function ApplyPage() {
  return <ApplyView />;
}
