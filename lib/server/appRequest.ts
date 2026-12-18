// Server side check: did this request come from the GeekFon Society app?
// (capacitor.config.ts appendUserAgent "GeekFonApp/1", see lib/appMode.ts)
export function isAppRequest(req: Request): boolean {
  return (req.headers.get("user-agent") || "").includes("GeekFonApp/");
}

export const APP_CHECKOUT_REFUSAL =
  "In the app, purchases go through the App Store or Google Play.";
