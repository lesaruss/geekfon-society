// geekfon.ai/society: Join GeekFon Society, $11 a month, open join (Sean, 2026-12-31).
// Parent: app/(site)/apply/page.tsx.
import type { Metadata } from "next";
import SocietyView from "@/components/radio2/SocietyView";

export const dynamic = "force-dynamic";

const TITLE = "Join GeekFon Society";
const DESCRIPTION = "Become part of the GeekFon universe for $11 a month: every song before it's in stores, your own profile and custom avatar, and points for every friend you invite.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "https://geekfon.ai/society" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "https://geekfon.ai/society", siteName: "GeekFon Society", type: "website", images: [{ url: "/icons/icon-512.png", width: 512, height: 512 }] },
  twitter: { card: "summary", title: TITLE, description: DESCRIPTION },
};

export default function SocietyPage() {
  const test = (process.env.STRIPE_SECRET_KEY || "").startsWith("sk_test_");
  return <SocietyView test={test} />;
}
