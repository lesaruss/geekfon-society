"use client";
// Glue between geekfon.ai and the GeekFon Society app shell (no-op on the website).
// 1. window.__gfTab(path): the native tab bar (iOS TabHostViewController, Android
//    MainActivity) calls this so a tab tap is a client-side route, not a full reload.
// 2. Android: tells the NowPlaying plugin when music starts and stops, so the
//    foreground media service keeps GeekFon Radio playing in the background.
//    iOS needs nothing here (AVAudioSession playback + UIBackgroundModes audio).
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Capacitor, registerPlugin } from "@capacitor/core";
import { isApp } from "@/lib/appMode";

type NowPlayingPlugin = {
  start(o: { title?: string; artist?: string }): Promise<void>;
  stop(): Promise<void>;
};
const NowPlaying = registerPlugin<NowPlayingPlugin>("NowPlaying");

export default function AppBridge() {
  const router = useRouter();

  useEffect(() => {
    if (!isApp()) return;
    (window as any).__gfTab = (path: string) => router.push(path);
    document.documentElement.classList.add("gf-app");
    return () => { delete (window as any).__gfTab; };
  }, [router]);

  useEffect(() => {
    if (!isApp() || Capacitor.getPlatform() !== "android") return;
    // Radio players use detached new Audio() elements, whose events never reach
    // document, so every element that plays is tracked through play() itself.
    const tracked = new Set<HTMLMediaElement>();
    let stopTimer: ReturnType<typeof setTimeout> | null = null;
    const meta = () => {
      const m = (navigator as any).mediaSession?.metadata;
      return { title: m?.title || "GeekFon Radio", artist: m?.artist || "GeekFon Society" };
    };
    const check = () => {
      if (stopTimer) clearTimeout(stopTimer);
      // Give a track change a moment before letting the service go.
      stopTimer = setTimeout(() => {
        if (![...tracked].some((m) => !m.paused)) NowPlaying.stop().catch(() => {});
      }, 1500);
    };
    const onPlaying = () => { if (stopTimer) clearTimeout(stopTimer); NowPlaying.start(meta()).catch(() => {}); };
    const watch = (el: HTMLMediaElement) => {
      if (tracked.has(el)) return;
      tracked.add(el);
      el.addEventListener("playing", onPlaying);
      el.addEventListener("pause", check);
      el.addEventListener("ended", check);
    };
    const proto = HTMLMediaElement.prototype;
    const original = proto.play;
    proto.play = function (this: HTMLMediaElement) { watch(this); return original.call(this); };
    document.querySelectorAll("audio,video").forEach((el) => watch(el as HTMLMediaElement));
    return () => { proto.play = original; };
  }, []);

  return null;
}
