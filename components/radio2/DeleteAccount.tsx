"use client";
// Delete my account (Your GeekFon). Two steps: the button opens a plain warning,
// the second button deletes (app/api/you/delete). Required in the app by
// App Store 5.1.1(v) and Google Play; available on the website too. 2026-12-14.
import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function DeleteAccount({ onDeleted }: { onDeleted: () => void | Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const go = async () => {
    setBusy(true); setErr(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const r = await fetch("/api/you/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token ?? ""}` },
        body: JSON.stringify({ confirm: "DELETE" }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.deleted) { setErr(j.error || "Something went wrong. Please try again."); setBusy(false); return; }
      await supabase.auth.signOut().catch(() => {});
      await onDeleted();
      window.location.assign("/");
    } catch {
      setErr("Something went wrong. Please try again.");
      setBusy(false);
    }
  };

  return (
    <section className="ysec" aria-labelledby="yDelete">
      <div className="ysec-h"><h2 id="yDelete">Delete my account</h2></div>
      {!open ? (
        <button type="button" className="pill ghost" onClick={() => setOpen(true)}>Delete my account</button>
      ) : (
        <div role="alert">
          <p>This deletes your GeekFon account for good: your profile, hearts, playlists, comments, votes and the artists you unlocked. It cannot be undone. Subscriptions bought through the App Store or Google Play are cancelled in your phone&apos;s settings.</p>
          {err ? <p>{err}</p> : null}
          <div className="yact">
            <button type="button" className="pill" onClick={go} disabled={busy}>{busy ? "Deleting..." : "Yes, delete my account"}</button>
            <button type="button" className="pill ghost" onClick={() => setOpen(false)} disabled={busy}>Cancel</button>
          </div>
        </div>
      )}
    </section>
  );
}
