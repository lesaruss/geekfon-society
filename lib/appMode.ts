"use client";
// App mode: true when geekfon.ai is running inside the GeekFon Society app
// (Capacitor shell, capacitor.config.ts appendUserAgent "GeekFonApp/1").
// In the app, digital purchases go through the App Store / Google Play
// (RevenueCat, lib/revenuecat.ts) and Stripe never opens: App Store guideline
// 3.1.1 and Google Play's payments policy. /api/checkout also refuses app
// requests server side (lib/server/appRequest.ts), so a missed button cannot
// slip through.
import { Capacitor } from "@capacitor/core";

export const APP_UA_MARK = "GeekFonApp/";

export function isApp(): boolean {
  if (typeof window === "undefined") return false;
  try { if (Capacitor.isNativePlatform()) return true; } catch { /* web */ }
  return typeof navigator !== "undefined" && navigator.userAgent.includes(APP_UA_MARK);
}

import { useEffect, useState } from "react";

/** isApp() as React state: false on the server and first paint, so hydration matches. */
export function useIsApp(): boolean {
  const [app, setApp] = useState(false);
  useEffect(() => { setApp(isApp()); }, []);
  return app;
}
