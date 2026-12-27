// The embed pre-paint script and CSS that app/layout.tsx (a server component) puts in <head>. Keep them out of any "use client" file:
// a constant imported from one reaches the browser as a reference to a JS chunk, React waits on that chunk while it hydrates <head>,
// and about 2 in 100 cached loads failed with React error #418 (Sentinel site walk, 2026-12-27). What they do: components/EmbedBridge.tsx.
export const EMBED_PREPAINT = `try{if(window.self!==window.top&&/[?&]embed=1(&|$)/.test(location.search))document.documentElement.classList.add('gfs-embed')}catch(e){}`;
const HVH = "var(--hvh,7.6px)"; // one hundredth of the host's screen height (760px until the host says)
export const EMBED_CSS = `html.gfs-embed .gtop,html.gfs-embed .gdrawer,html.gfs-embed .gscrim,html.gfs-embed .gfr-mini{display:none!important}html.gfs-embed .gbody{padding-top:0!important}` +
  `@media(min-width:901px){html.gfs-embed .sf{height:calc(${HVH} * 100)!important;min-height:0!important;grid-template-columns:minmax(0,min(46%,calc((${HVH} * 100 - 48px) * .743))) minmax(0,1fr)!important}` +
  `html.gfs-embed .sf-portrait{position:relative!important;top:0!important;height:100%!important}` +
  `html.gfs-embed .sf-name{font-size:clamp(40px,min(5.6vw,calc(${HVH} * 10)),96px)!important}` +
  `html.gfs-embed .tour-panel .tour-visual{min-height:clamp(180px,calc(${HVH} * 38),420px)!important}}` +
  `@media(max-width:900px){html.gfs-embed .sf-portrait{max-height:calc(${HVH} * 70)!important}}` +
  `html.gfs-embed .ch-shell{height:min(720px,calc(${HVH} * 100 - 120px))!important}` +
  // The frame ends just under the page (Sean, 2026-11-01: "the bottom border should stay flush with just a little bit of gap").
  `html.gfs-embed .sf{padding-bottom:24px!important}html.gfs-embed .gbody,html.gfs-embed .apg{padding-bottom:0!important}`;
