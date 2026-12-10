// GeekFon Radio icon set (Seat 2: Discovery).
type P = { size?: number };

export const IcPlay = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.4-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z" /></svg>
);
export const IcPause = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5.5" y="4" width="4.5" height="16" rx="1.2" /><rect x="14" y="4" width="4.5" height="16" rx="1.2" /></svg>
);
const HEART = "M12 20s-7-4.3-9-8.7C1.6 8.2 3.6 5 6.9 5c2 0 3.4 1 5.1 2.9C13.7 6 15.1 5 17.1 5c3.3 0 5.3 3.2 3.9 6.3-2 4.4-9 8.7-9 8.7z";
export const IcHeart = ({ size = 20, on = false }: P & { on?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke={on ? "none" : "currentColor"} strokeWidth="2" aria-hidden="true"><path d={HEART} /></svg>
);
export const IcOut = ({ size = 16 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8" /></svg>
);
export const IcLyrics = ({ size = 20 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 6h11M4 11h11M4 16h6" /><circle cx="18" cy="17" r="2.5" /><path d="M20.5 17V6.5L23 5" /></svg>
);
export const IcX = ({ size = 20 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
);
export const IcBack = ({ size = 14 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
);
export const IcRadio = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4.9 4.9a10 10 0 0 0 0 14.2M19.1 4.9a10 10 0 0 1 0 14.2M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4" /><circle cx="12" cy="12" r="2" fill="currentColor" /></svg>
);
export const IcHome = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3 2.5 10.5V21h7v-6h5v6h7V10.5z" /></svg>
);
export const IcHeartSolid = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.1 5.3 3 1.7-1.9 3.2-3 5.3-3 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z" /></svg>
);
export const IcArrow = ({ size = 16 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
export const IcPopOut = ({ size = 18 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><rect x="3" y="7" width="12" height="14" rx="2" /><path d="M10 3h11v11M21 3l-9 9" /></svg>
);
export const IcInstall = ({ size = 14 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v11" /><path d="M7 10l5 5 5-5" /><path d="M5 20h14" /></svg>
);

export const Eq = ({ still }: { still?: boolean }) => (
  <span className={"eq" + (still ? " still" : "")} aria-hidden="true"><i /><i /><i /></span>
);
export const IcArtists = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="8" r="3.6" /><circle cx="17" cy="9.2" r="2.8" /><path d="M2.5 19.5c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6v.5h-13zM16 20v-.5c0-1.8-.6-3.4-1.6-4.6.8-.4 1.7-.6 2.6-.6 2.8 0 4.5 1.9 4.5 4.8v.9z" /></svg>
);
export const IcUser = ({ size = 16 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 20.5c0-4.1 3.6-6.5 8-6.5s8 2.4 8 6.5v.5H4z" /></svg>
);
export const IcPulse = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 4h12.5A1.5 1.5 0 0 1 18 5.5V8h1.5A1.5 1.5 0 0 1 21 9.5v8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5V5a1 1 0 0 1 1-1zm14 6v7.5a.5.5 0 0 0 1 0V10zM6 7v4h4V7zm6 0v1.5h4V7zm0 2.5V11h4V9.5zM6 13v1.5h10V13zm0 2.5V17h10v-1.5z" /></svg>
);
export const IcInfo = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19zm-1.2 8v7h2.4v-7zm1.2-4.2a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z" /></svg>
);
