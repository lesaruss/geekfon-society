// geekfon.ai/new-finds: outside AI artists send their music to New Finds on GeekFon Radio
// (Sean, 2026-12-02, Decision 3, playbook gfs-marketing-launch; built on the 2026-11-15 New Talent page).
// /new-talent redirects here (next.config.ts). The form lives in components/radio2/NewTalentView.
import type { Metadata } from "next";
import NewTalentView from "@/components/radio2/NewTalentView";

const DESC = "Make uplifting AI music? Send it to New Finds on GeekFon Radio. Free to send, a person listens to every song, and you keep your rights.";

export const metadata: Metadata = {
  title: { absolute: "New Finds, GeekFon Society" },
  description: DESC,
  alternates: { canonical: "https://geekfon.ai/new-finds" },
  openGraph: { title: "New Finds, GeekFon Society", description: DESC, url: "https://geekfon.ai/new-finds" },
};

export default function NewFindsPage() {
  return <NewTalentView />;
}
