// Google Analytics and the Meta pixel for geekfon.ai, the LESARUSS measurement standard (canon canon-analytics-standard v2, Sean,
// 2026-11-30: "approved"; reference build vegansexplore.com /analytics.js). GA4 property 547243255 (G-5YTJ0CZLJY), read by HQ.
//  - US and everywhere outside the opt-in regions: analytics and ad measurement on by default.
//  - EU/EEA, UK, Switzerland (European time zones as the stand-in): nothing until the visitor says yes on the banner.
//  - Global Privacy Control, or "Your privacy choices" on /privacy#choices (gfAdsChoice), turns ad measurement off.
//  - The Meta pixel runs only on the pages listed in PIXEL_PAGES (home, roster, join, register, pro), never on artist, radio or story
//    pages where people watch and listen (Video Privacy Protection Act suits over the Meta pixel), never inside the iOS or Android app
//    (Apple's App Tracking Transparency), never inside the seanarussell.com frame, and never gets names, emails or what was played.
(function () {
  if (window.__gfMeasure) return;
  window.__gfMeasure = true;
  // Inside the GeekFon Society iOS or Android app (Capacitor, or the "GeekFonApp/" user agent mark from
  // capacitor.config.ts appendUserAgent) load nothing: no Google Analytics and no Meta pixel (Apple App Tracking
  // Transparency and the store privacy labels, 2026-12-29). Browsers are unchanged.
  var inApp = false;
  try { inApp = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); } catch (e) {}
  if (inApp || (navigator.userAgent || '').indexOf('GeekFonApp/') !== -1) return;
  var ID = 'G-5YTJ0CZLJY', PIXEL = '1700783668421949';
  var KEY = 'gf_consent', ADS_OFF = 'gf_ads_off';
  var PIXEL_PAGES = /^\/($|(roster|join|register|pro)(\/|$))/;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function optInZone() {
    try { var tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; return /^Europe\//.test(tz) || /^Atlantic\/(Reykjavik|Canary|Madeira|Azores|Faroe)$/.test(tz); }
    catch (e) { return false; }
  }
  var native = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  var framed = false; try { framed = window.self !== window.top; } catch (e) { framed = true; }
  var gpc = navigator.globalPrivacyControl === true;
  var consent = get(KEY), zone = optInZone();
  var analyticsOk = zone ? consent === 'granted' : consent !== 'denied';
  var adsOk = analyticsOk && !gpc && get(ADS_OFF) !== '1' && !native;
  var g = function (v) { return v ? 'granted' : 'denied'; };

  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  gtag('consent', 'default', { analytics_storage: g(analyticsOk), ad_storage: g(adsOk), ad_user_data: g(adsOk), ad_personalization: g(adsOk) });
  var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID; document.head.appendChild(s);
  gtag('js', new Date());
  gtag('config', ID);

  // The pixel follows the visitor around the site (a client-side app), so each allowed page sends its own PageView.
  function pixelOk() { return adsOk && !framed && PIXEL_PAGES.test(location.pathname); }
  var lastPath = null;
  function pageView() {
    if (!window.fbq || !pixelOk() || lastPath === location.pathname) return;
    lastPath = location.pathname; fbq('track', 'PageView');
  }
  function pixel() {
    if (window.fbq || !pixelOk()) return pageView();
    var f = window.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); };
    if (!window._fbq) window._fbq = f;
    f.push = f; f.loaded = true; f.version = '2.0'; f.queue = [];
    // Meta's own script also sends a PageView on every history change; this file sends them itself (one per allowed page), so turn
    // Meta's off or each client-side move counts twice (found on lesaruss.com /entry/join, 2026-12-02).
    f.disablePushState = true;
    var m = document.createElement('script'); m.async = true; m.src = 'https://connect.facebook.net/en_US/fbevents.js'; document.head.appendChild(m);
    fbq('init', PIXEL);
    pageView();
  }
  pixel();
  ['pushState', 'replaceState'].forEach(function (k) {
    var o = history[k]; history[k] = function () { var r = o.apply(this, arguments); setTimeout(pixel, 0); return r; };
  });
  window.addEventListener('popstate', function () { setTimeout(pixel, 0); });

  window.gfConsent = function (v) {
    try { localStorage.setItem(KEY, v); } catch (e) {}
    var ok = v === 'granted'; adsOk = ok && !gpc && get(ADS_OFF) !== '1' && !native;
    gtag('consent', 'update', { analytics_storage: g(ok), ad_storage: g(adsOk), ad_user_data: g(adsOk), ad_personalization: g(adsOk) });
    pixel();
    var b = document.getElementById('gf-consent'); if (b) b.remove();
  };
  window.gfAdsChoice = function (on) {
    try { if (on) localStorage.removeItem(ADS_OFF); else localStorage.setItem(ADS_OFF, '1'); } catch (e) {}
    adsOk = on && !gpc && !native && (zone ? get(KEY) === 'granted' : get(KEY) !== 'denied');
    gtag('consent', 'update', { ad_storage: g(adsOk), ad_user_data: g(adsOk), ad_personalization: g(adsOk) });
    if (adsOk) pixel(); else if (window.fbq) try { fbq('consent', 'revoke'); } catch (e) {}
    return adsOk;
  };
  window.gfAdsState = function () { return { gpc: gpc, zone: zone, native: native, consent: get(KEY), adsOff: get(ADS_OFF) === '1', adsOk: adsOk, pixel: !!window.fbq }; };

  function banner() {
    if (document.getElementById('gf-consent') || !document.body || framed) return;
    var d = document.createElement('div');
    d.id = 'gf-consent'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Cookies');
    d.style.cssText = 'position:fixed;left:16px;right:16px;bottom:16px;z-index:99999;max-width:560px;margin:0 auto;background:#1A1A1A;color:#fff;border:1px solid #333;border-radius:6px;box-shadow:0 8px 28px rgba(0,0,0,.4);padding:16px;font:600 15px/1.5 Montserrat,"Helvetica Neue",Arial,sans-serif';
    var btn = 'font-family:inherit;font-weight:700;font-size:15px;line-height:1;padding:12px 18px;border-radius:6px;cursor:pointer;';
    d.innerHTML = '<p style="margin:0 0 12px">We use cookies to count visits and to measure our own ads on Facebook and Instagram. <a href="/privacy#choices" style="color:#fff;text-decoration:underline">Privacy</a></p>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" data-v="granted" style="' + btn + 'border:2px solid #fff;background:#fff;color:#1A1A1A">Accept</button>' +
      '<button type="button" data-v="denied" style="' + btn + 'border:2px solid #fff;background:transparent;color:#fff">No thanks</button></div>';
    d.addEventListener('click', function (e) { var v = e.target && e.target.getAttribute && e.target.getAttribute('data-v'); if (v) window.gfConsent(v); });
    document.body.appendChild(d);
  }
  if (zone && !consent && !native) { if (document.body) banner(); else document.addEventListener('DOMContentLoaded', banner); }
})();
