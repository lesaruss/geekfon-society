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

// Path B (owner decision, 2026-12-29): version 1.0 of the app goes to App Store and Google Play review with
// no in-app purchases. Inside the app nobody can buy anything and no prices show (App Store 3.1.1 and 2.1,
// Google Play payments policy; no "buy on the website" text either). Listening, sign-in, radio, artist pages,
// chat and account deletion all stay. The website in a browser is unchanged.
// Version 1.1 turns purchases on with RevenueCat (lib/revenuecat.ts): set this to true, nothing else.
export const APP_PURCHASES_ENABLED = false;

/** True inside the app while in-app purchases are off: hide every price, buy button and purchase sheet. */
export function appHidesPurchases(): boolean {
  return !APP_PURCHASES_ENABLED && isApp();
}

/** appHidesPurchases() as React state (false on the server and first paint, so hydration matches). */
export function useAppHidesPurchases(): boolean {
  const app = useIsApp();
  return app && !APP_PURCHASES_ENABLED;
}
