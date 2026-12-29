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
    // Show the page area once the app-mode re-render (no prices, lib/appMode.ts) has painted (app/layout.tsx APP_CSS).
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => { raf2 = requestAnimationFrame(() => document.documentElement.classList.add("gf-ready")); });
    return () => { cancelAnimationFrame(raf1); cancelAnimationFrame(raf2); delete (window as any).__gfTab; };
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
    // Silent primers (useLiveRadio plays a 0.1 s data: WAV on the first tap) are not music:
    // they never start the service and never count as playing.
    const isMusic = (m: HTMLMediaElement) => !(m.currentSrc || m.src || "").startsWith("data:");
    const check = () => {
      if (stopTimer) clearTimeout(stopTimer);
      // Give a track change a moment before letting the service go.
      stopTimer = setTimeout(() => {
        if (![...tracked].some((m) => !m.paused && isMusic(m))) NowPlaying.stop().catch(() => {});
      }, 1500);
    };
    // Two-element radio (claude/radio-lockscreen-2): at a song change one element plays and the
    // other pauses; check() only stops when no music element has played for 1.5 s.
    const onPlaying = (e: Event) => {
      const m = e.target as HTMLMediaElement;
      if (!isMusic(m)) return;
      if (stopTimer) clearTimeout(stopTimer);
      NowPlaying.start(meta()).catch(() => {});
    };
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
