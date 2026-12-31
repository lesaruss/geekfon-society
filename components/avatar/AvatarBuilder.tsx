"use client";
// Build your GeekFon avatar, on Your GeekFon (/you). Game-style: pick a part,
// see every choice drawn on your own avatar, tap to try it. Saved to the
// member's account (Supabase user_metadata.gfs_avatar: ids only, read back
// through cleanAvatar). Anyone signed in can play with it; saving is for
// Society members (Sean, 2026-12-31: "your own profile and custom avatar" is
// part of the $11 membership), so others get a Join link instead.

import { useState } from "react";
import Link from "next/link";
import GeekAvatar, {
  type AvatarConfig, DEFAULT_AVATAR, randomAvatar,
  SKIN, HAIR_COLOR, EYE_COLOR, OUTFIT_COLOR, BG,
  FACES, EYES, BROWS, MOUTHS, HAIRS, OUTFITS, EXTRAS,
} from "./GeekAvatar";
import { supabase } from "@/lib/supabase";

type Tab = "face" | "eyes" | "hair" | "outfit" | "extras";
const TABS: { id: Tab; label: string }[] = [
  { id: "face", label: "Face" }, { id: "eyes", label: "Eyes" }, { id: "hair", label: "Hair" },
  { id: "outfit", label: "Outfit" }, { id: "extras", label: "Extras" },
];

const LABEL: Record<string, string> = {
  oval: "Oval", round: "Round", sharp: "Sharp", anime: "Anime", sleepy: "Sleepy", happy: "Happy",
  soft: "Soft", bold: "Bold", raised: "Raised", angry: "Fierce", smile: "Smile", grin: "Grin", calm: "Calm",
  smirk: "Smirk", open: "Open", spiky: "Spiky", bob: "Bob", long: "Long", buzz: "Buzz", curly: "Curly",
  ponytail: "Ponytail", sweep: "Sweep", buns: "Buns", hoodie: "Hoodie", bomber: "Bomber", kimono: "Kimono",
  leather: "Leather", tee: "Tee", track: "Track", none: "None", glasses: "Glasses", headphones: "Headphones", earrings: "Earrings",
};

const CSS = `
.gfr .avb{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:20px;display:grid;grid-template-columns:220px 1fr;gap:22px;align-items:start}
.gfr .avb-prev{display:grid;gap:10px;justify-items:center;position:sticky;top:12px}
.gfr .avb-prev .row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.gfr .avb-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px}
.gfr .avb-tabs button{border:1px solid var(--line);background:var(--bg);color:var(--text);font-weight:700;font-size:14px;padding:8px 14px;border-radius:999px;cursor:pointer}
.gfr .avb-tabs button[aria-pressed=true]{background:#ECE22D;color:#0B0B0C;border-color:#ECE22D}
.gfr .avb h3{font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin:14px 0 8px}
.gfr .avb-opts{display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:8px}
.gfr .avb-opt{border:2px solid transparent;background:var(--bg);border-radius:10px;padding:6px 4px;cursor:pointer;display:grid;justify-items:center;gap:4px;color:var(--text);font-size:12px;font-weight:700}
.gfr .avb-opt[aria-pressed=true]{border-color:#ECE22D}
.gfr .avb-sw{display:flex;gap:8px;flex-wrap:wrap}
.gfr .avb-sw button{width:34px;height:34px;border-radius:50%;border:2px solid var(--line);cursor:pointer}
.gfr .avb-sw button[aria-pressed=true]{outline:3px solid #ECE22D;outline-offset:2px}
.gfr .avb .note{font-size:14px;color:var(--muted);text-align:center;margin:0}
@media (max-width:760px){.gfr .avb{grid-template-columns:1fr}.gfr .avb-prev{position:static}}
`;

export default function AvatarBuilder({ initial, canSave, onSaved }: { initial: AvatarConfig | null; canSave: boolean; onSaved: (c: AvatarConfig) => void }) {
  const [c, setC] = useState<AvatarConfig>(initial ?? DEFAULT_AVATAR);
  const [tab, setTab] = useState<Tab>("face");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const set = (patch: Partial<AvatarConfig>) => { setC(prev => ({ ...prev, ...patch })); setMsg(""); };

  async function save() {
    setSaving(true); setMsg("");
    const { error } = await supabase.auth.updateUser({ data: { gfs_avatar: c } });
    setSaving(false);
    if (error) { setMsg("Couldn't save right now. Please try again."); return; }
    setMsg("Saved. This is your profile picture now.");
    onSaved(c);
  }

  const parts = <K extends keyof AvatarConfig>(k: K, list: readonly AvatarConfig[K][], title: string) => (
    <>
      <h3>{title}</h3>
      <div className="avb-opts">
        {list.map(v => (
          <button key={String(v)} type="button" className="avb-opt" aria-pressed={c[k] === v} onClick={() => set({ [k]: v } as Partial<AvatarConfig>)}>
            <GeekAvatar config={{ ...c, [k]: v }} size={64} title={LABEL[String(v)]} />
            {LABEL[String(v)] ?? String(v)}
          </button>
        ))}
      </div>
    </>
  );
  const swatches = <K extends keyof AvatarConfig>(k: K, pal: Record<string, string>, title: string) => (
    <>
      <h3>{title}</h3>
      <div className="avb-sw">
        {Object.entries(pal).map(([id, hex]) => (
          <button key={id} type="button" aria-label={`${title}: ${id}`} aria-pressed={c[k] === id} style={{ background: hex }} onClick={() => set({ [k]: id } as Partial<AvatarConfig>)} />
        ))}
      </div>
    </>
  );

  return (
    <section className="ysec" aria-labelledby="yAvatar">
      <style>{CSS}</style>
      <div className="ysec-h"><h2 id="yAvatar">Your avatar</h2></div>
      <div className="avb">
        <div className="avb-prev">
          <GeekAvatar config={c} size={200} title="Your GeekFon avatar" />
          <div className="row">
            <button type="button" className="pill ghost" onClick={() => set(randomAvatar())}>Surprise me</button>
            {canSave
              ? <button type="button" className="pill" onClick={save} disabled={saving}>{saving ? "Saving..." : "Save avatar"}</button>
              : <Link className="pill" href="/society">Join to save it</Link>}
          </div>
          {msg ? <p className="note" role="status">{msg}</p> : !canSave ? <p className="note">Custom avatars come with Society membership.</p> : null}
        </div>
        <div>
          <div className="avb-tabs" role="group" aria-label="Avatar parts">
            {TABS.map(t => <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</button>)}
          </div>
          {tab === "face" ? <>{swatches("skin", SKIN, "Skin")}{parts("face", FACES, "Face shape")}{parts("mouth", MOUTHS, "Mouth")}</> : null}
          {tab === "eyes" ? <>{parts("eyes", EYES, "Eyes")}{swatches("eyeColor", EYE_COLOR, "Eye color")}{parts("brows", BROWS, "Brows")}</> : null}
          {tab === "hair" ? <>{parts("hair", HAIRS, "Hair")}{swatches("hairColor", HAIR_COLOR, "Hair color")}</> : null}
          {tab === "outfit" ? <>{parts("outfit", OUTFITS, "Outfit")}{swatches("outfitColor", OUTFIT_COLOR, "Outfit color")}</> : null}
          {tab === "extras" ? <>{parts("extra", EXTRAS, "Extras")}{swatches("bg", BG, "Background")}</> : null}
        </div>
      </div>
    </section>
  );
}
