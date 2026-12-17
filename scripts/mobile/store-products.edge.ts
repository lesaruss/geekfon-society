// gfs-once-store-status v10: GeekFon in-app products (Sean approved 2026-12-17: "go ahead and set up the in-app purchases").
// Creates the $11 non-consumable artist unlocks in App Store Connect and Google Play. Idempotent. Returns no keys. Stubbed to 410 after use.
import postgres from "npm:postgres@3.4.4";
const KEY_HASH = "e43cc42bbb304706c245edb4fee0d7d76122520bef4c46f2e3fbb5ae1cb56466";
const APP_ID = "6789909860";
const PKG = "com.lesaruss.geekfon";
async function sha(s: string) { const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join(""); }
const b64u = (u: Uint8Array | string) => { const b = typeof u === "string" ? new TextEncoder().encode(u) : u; let s = ""; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
function der(p: string) { const bin = atob(p.replace(/-----[A-Z ]+-----/g, "").replace(/\s+/g, "")); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }

async function keys() {
  const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false });
  const rows = await sql`select key, value from lesaruss_secrets where key in ('ASC_API_KEY_P8','ASC_KEY_ID','ASC_ISSUER_ID','GOOGLE_PLAY_SERVICE_JSON')`; await sql.end();
  return Object.fromEntries(rows.map((r: any) => [r.key, r.value])) as Record<string, string>;
}
async function ascToken(s: Record<string, string>) {
  const key = await crypto.subtle.importKey("pkcs8", der(s.ASC_API_KEY_P8), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const now = Math.floor(Date.now() / 1000);
  const h = b64u(JSON.stringify({ alg: "ES256", kid: s.ASC_KEY_ID, typ: "JWT" })); const c = b64u(JSON.stringify({ iss: s.ASC_ISSUER_ID, iat: now, exp: now + 1100, aud: "appstoreconnect-v1" }));
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(`${h}.${c}`)));
  return `${h}.${c}.${b64u(sig)}`;
}
async function playToken(s: Record<string, string>) {
  const sa = JSON.parse(s.GOOGLE_PLAY_SERVICE_JSON);
  const key = await crypto.subtle.importKey("pkcs8", der(sa.private_key), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const now = Math.floor(Date.now() / 1000);
  const h = b64u(JSON.stringify({ alg: "RS256", typ: "JWT" })); const c = b64u(JSON.stringify({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/androidpublisher", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3000 }));
  const sig = new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(`${h}.${c}`)));
  return (await (await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${h}.${c}.${b64u(sig)}` })).json()).access_token as string;
}
async function call(url: string, tok: string, init: RequestInit = {}) {
  const r = await fetch(url, { ...init, headers: { Authorization: `Bearer ${tok}`, "Content-Type": "application/json", ...(init.headers || {}) } });
  let j: any = {}; try { j = await r.json(); } catch { /* empty */ }
  return { ok: r.ok, status: r.status, j, err: r.ok ? null : (j.errors?.map((e: any) => `${e.code}: ${e.detail || e.title}`).join("; ") || j.error?.message || String(r.status)) };
}
const A = "https://api.appstoreconnect.apple.com";

type P = { productId: string; name: string; displayName: string; description: string };

async function apple(products: P[], dry: boolean) {
  const s = await keys(); const t = await ascToken(s);
  const out: any = { results: [] };
  const existing = await call(`${A}/v1/apps/${APP_ID}/inAppPurchasesV2?limit=200`, t);
  const byId: Record<string, string> = Object.fromEntries((existing.j.data || []).map((x: any) => [x.attributes.productId, x.id]));
  const terr = await call(`${A}/v1/territories?limit=200`, t);
  const territories = (terr.j.data || []).map((x: any) => ({ type: "territories", id: x.id }));
  out.territories = territories.length;
  for (const p of products) {
    const r: any = { productId: p.productId };
    try {
      let id = byId[p.productId];
      if (!id) {
        if (dry) { r.would = "create"; out.results.push(r); continue; }
        const c = await call(`${A}/v2/inAppPurchases`, t, { method: "POST", body: JSON.stringify({ data: { type: "inAppPurchases", attributes: { name: p.name, productId: p.productId, inAppPurchaseType: "NON_CONSUMABLE", familySharable: false, reviewNote: `Unlocks every song by ${p.displayName.replace(/^Unlock /, "")} on GeekFon Society for good. Sign in, open the artist page, tap Support.` } , relationships: { app: { data: { type: "apps", id: APP_ID } } } } }) });
        if (!c.ok) { r.error = "create " + c.err; out.results.push(r); continue; }
        id = c.j.data.id; r.created = true;
      } else r.existed = true;
      r.id = id;
      // localization (en-US)
      const loc = await call(`${A}/v2/inAppPurchases/${id}/inAppPurchaseLocalizations`, t);
      if (!(loc.j.data || []).some((x: any) => x.attributes.locale === "en-US")) {
        const l = await call(`${A}/v1/inAppPurchaseLocalizations`, t, { method: "POST", body: JSON.stringify({ data: { type: "inAppPurchaseLocalizations", attributes: { locale: "en-US", name: p.displayName, description: p.description }, relationships: { inAppPurchaseV2: { data: { type: "inAppPurchases", id } } } } }) });
        r.localization = l.ok ? "set" : l.err;
      } else r.localization = "existed";
      // price $11.00 in the USA, other territories follow Apple's equalization
      const sched = await call(`${A}/v2/inAppPurchases/${id}/iapPriceSchedule`, t);
      if (sched.ok && sched.j.data) r.price = "existed";
      else {
        let pp: any = null; let next = `${A}/v2/inAppPurchases/${id}/pricePoints?filter[territory]=USA&limit=200`;
        while (next && !pp) { const g = await call(next, t); pp = (g.j.data || []).find((x: any) => Number(x.attributes.customerPrice) === 11); next = g.j.links?.next || ""; }
        if (!pp) r.price = "NO $11.00 price point in USA";
        else {
          const ps = await call(`${A}/v1/inAppPurchasePriceSchedules`, t, { method: "POST", body: JSON.stringify({
            data: { type: "inAppPurchasePriceSchedules", relationships: { inAppPurchase: { data: { type: "inAppPurchases", id } }, baseTerritory: { data: { type: "territories", id: "USA" } }, manualPrices: { data: [{ type: "inAppPurchasePrices", id: "${p1}" }] } } },
            included: [{ type: "inAppPurchasePrices", id: "${p1}", attributes: { startDate: null }, relationships: { inAppPurchasePricePoint: { data: { type: "inAppPurchasePricePoints", id: pp.id } } } }],
          }) });
          r.price = ps.ok ? `set ${pp.attributes.customerPrice} USD` : ps.err;
        }
      }
      // availability: every territory, and new ones
      const av = await call(`${A}/v2/inAppPurchases/${id}/inAppPurchaseAvailability`, t);
      if (av.ok && av.j.data) r.availability = "existed";
      else {
        const a = await call(`${A}/v1/inAppPurchaseAvailabilities`, t, { method: "POST", body: JSON.stringify({ data: { type: "inAppPurchaseAvailabilities", attributes: { availableInNewTerritories: true }, relationships: { inAppPurchase: { data: { type: "inAppPurchases", id } }, availableTerritories: { data: territories } } } }) });
        r.availability = a.ok ? `set ${territories.length} territories` : a.err;
      }
      const st = await call(`${A}/v2/inAppPurchases/${id}`, t);
      r.state = st.j.data?.attributes?.state;
    } catch (e) { r.error = String(e); }
    out.results.push(r);
  }
  return out;
}

async function play(products: P[], dry: boolean) {
  const s = await keys(); const t = await playToken(s);
  const B = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PKG}`;
  const out: any = { results: [] };
  // $11.00 USD converted to every Play region (US stays exactly 11.00).
  const cv = await call(`${B}/pricing:convertRegionPrices`, t, { method: "POST", body: JSON.stringify({ price: { currencyCode: "USD", units: "11" } }) });
  if (!cv.ok) return { error: "convert " + cv.err };
  const version = cv.j.regionVersion?.version;
  const regions = Object.values(cv.j.convertedRegionPrices || {}).map((x: any) => ({
    regionCode: x.regionCode,
    price: x.regionCode === "US" ? { currencyCode: "USD", units: "11" } : x.price,
    availability: "AVAILABLE",
  }));
  const other = cv.j.convertedOtherRegionsPrice || {};
  out.regions = regions.length; out.regionsVersion = version;
  for (const p of products) {
    const r: any = { productId: p.productId };
    try {
      const g = await call(`${B}/onetimeproducts/${p.productId}`, t);
      r.existed = g.ok;
      if (dry) { r.would = g.ok ? "update" : "create"; out.results.push(r); continue; }
      const body = { packageName: PKG, productId: p.productId,
        listings: [{ languageCode: "en-US", title: p.displayName, description: p.description }],
        purchaseOptions: [{ purchaseOptionId: "buy", buyOption: { legacyCompatible: true, multiQuantityEnabled: false },
          regionalPricingAndAvailabilityConfigs: regions,
          ...(other.usdPrice ? { newRegionsConfig: { usdPrice: other.usdPrice, eurPrice: other.eurPrice, availability: "AVAILABLE" } } : {}) }] };
      const u = await call(`${B}/onetimeproducts/${p.productId}?allowMissing=true&updateMask=listings,purchaseOptions&regionsVersion.version=${encodeURIComponent(version)}`, t, { method: "PATCH", body: JSON.stringify(body) });
      if (!u.ok) { r.error = "upsert " + u.err; out.results.push(r); continue; }
      r.saved = true;
      const state = u.j.purchaseOptions?.[0]?.state;
      if (state !== "ACTIVE") {
        const a = await call(`${B}/oneTimeProducts/${p.productId}/purchaseOptions:batchUpdateStates`, t, { method: "POST", body: JSON.stringify({ requests: [{ activatePurchaseOptionRequest: { packageName: PKG, productId: p.productId, purchaseOptionId: "buy" } }] }) });
        r.activate = a.ok ? "ok" : a.err;
      }
      const f = await call(`${B}/onetimeproducts/${p.productId}`, t);
      r.state = f.j.purchaseOptions?.[0]?.state;
      r.usPrice = (f.j.purchaseOptions?.[0]?.regionalPricingAndAvailabilityConfigs || []).find((x: any) => x.regionCode === "US")?.price;
    } catch (e) { r.error = String(e); }
    out.results.push(r);
  }
  return out;
}

Deno.serve(async (req) => {
  if (await sha(req.headers.get("x-run-key") || "") !== KEY_HASH) return new Response("no", { status: 403 });
  const b = await req.json().catch(() => ({}));
  const products: P[] = Array.isArray(b.products) ? b.products : [];
  const res = b.store === "play" ? await play(products, !!b.dry) : await apple(products, !!b.dry);
  return new Response(JSON.stringify(res, null, 1), { headers: { "Content-Type": "application/json" } });
});
