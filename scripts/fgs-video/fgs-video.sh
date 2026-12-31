#!/usr/bin/env bash
# Screen-records the GeekFon foreground media service on an emulator (see .github/workflows/fgs-video.yml).
# Usage: fgs-video.sh <app-debug.apk> <out dir>
set -uo pipefail
APK="$1"; OUT="$2"; PKG=com.lesaruss.geekfon
mkdir -p "$OUT"
log() { echo "[fgs $(date +%H:%M:%S)] $*"; }
shot() { adb exec-out screencap -p > "$OUT/$1.png"; }
dump() { adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb exec-out cat /sdcard/ui.xml > "$OUT/ui.xml"; }
# Centre of the first node whose content-desc or text matches $1 (regex), or nothing.
find_node() {
  dump
  python3 - "$1" "$OUT/ui.xml" <<'PY'
import re, sys, xml.etree.ElementTree as ET
pat = re.compile(sys.argv[1])
try: root = ET.parse(sys.argv[2]).getroot()
except Exception: sys.exit(0)
for n in root.iter('node'):
    if pat.search(n.get('content-desc','')) or pat.search(n.get('text','')):
        x1,y1,x2,y2 = map(int, re.findall(r'\d+', n.get('bounds','')))
        if x2 > x1 and y2 > y1:
            print((x1+x2)//2, (y1+y2)//2); break
PY
}
tap_node() { local xy; xy=$(find_node "$1"); [ -n "$xy" ] && adb shell input tap $xy && return 0; return 1; }

adb wait-for-device
adb shell settings put global window_animation_scale 1
adb shell settings put system screen_off_timeout 600000
adb shell svc power stayon true
adb shell wm size
adb install -r -g "$APK" || exit 1
adb shell pm grant $PKG android.permission.POST_NOTIFICATIONS || true
adb shell input keyevent KEYCODE_WAKEUP; adb shell wm dismiss-keyguard; adb shell input keyevent KEYCODE_HOME

log "launch app"
adb shell am start -W -n $PKG/.MainActivity | tee -a "$OUT/cdp.txt"
# Wait for geekfon.ai to load in the web view: poll the DevTools page for an artist play button.
for i in $(seq 1 40); do
  PID=$(adb shell pidof $PKG | tr -d '\r')
  if [ -n "$PID" ]; then
    adb forward tcp:9222 localabstract:webview_devtools_remote_$PID >/dev/null 2>&1
    R=$(node scripts/fgs-video/cdp.mjs 9222 eval "!!document.querySelector('[aria-label=\"Play Roxanne Radio\"]')" 2>&1)
    echo "wait $i pid=$PID $R" >> "$OUT/cdp.txt"
    [ "$R" = "true" ] && break
  else
    echo "wait $i: app not running" >> "$OUT/cdp.txt"
    adb shell am start -n $PKG/.MainActivity >/dev/null
  fi
  sleep 3
done
adb logcat -b crash -d > "$OUT/crash.txt" 2>&1
shot 01-loaded
SIZE=$(adb shell wm size | grep -oE '[0-9]+x[0-9]+' | tail -1); W=${SIZE%x*}; H=${SIZE#*x}
log "screen ${W}x${H}"

log "start recording"
adb shell screenrecord --time-limit 75 --bit-rate 8000000 /sdcard/fgs.mp4 &
REC=$!
sleep 3

# Press Roxanne's play button through the WebView's DevTools socket (a real mouse event, so it
# counts as a user gesture), with a play() hook so the log shows whether audio really started.
CDP="node scripts/fgs-video/cdp.mjs 9222"
$CDP eval "(() => { window.__gfm = []; const o = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function(){ window.__gfm.includes(this) || window.__gfm.push(this); const p = o.call(this); p && p.catch(e => (window.__gfmErr = String(e))); return p; }; return 'hooked'; })()" 2>&1 | tee -a "$OUT/cdp.txt"
found=""
$CDP click '[aria-label="Play Roxanne Radio"]' 2>&1 | tee -a "$OUT/cdp.txt" | grep -q CLICKED && found=roxanne
log "pressed play: ${found:-none}"
sleep 9
$CDP eval "JSON.stringify({err: window.__gfmErr || null, media: (window.__gfm||[]).map(m => ({src: (m.currentSrc||'').slice(0,60), paused: m.paused, t: m.currentTime, e: m.error && m.error.code}))})" | tee -a "$OUT/cdp.txt"
adb shell dumpsys activity services $PKG | grep -i PlaybackService | tee -a "$OUT/cdp.txt"
shot 02-playing

log "home"
adb shell input keyevent KEYCODE_HOME
sleep 5
shot 03-home

log "notification shade"
adb shell cmd statusbar expand-notifications
sleep 7
shot 04-shade
adb shell cmd statusbar collapse
sleep 2

log "lock and wake"
adb shell input keyevent KEYCODE_SLEEP
sleep 3
adb shell input keyevent KEYCODE_WAKEUP
sleep 6
shot 05-lockscreen
adb shell wm dismiss-keyguard
sleep 3

log "back to the app from the notification"
adb shell cmd statusbar expand-notifications
sleep 3
tap_node 'GeekFon|Roxanne|Moments|Radio' || adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1 >/dev/null
sleep 8
shot 06-back-in-app

log "stop recording"
adb shell pkill -INT screenrecord || true
wait $REC 2>/dev/null || true
sleep 3
adb pull /sdcard/fgs.mp4 "$OUT/geekfon-foreground-media-playback.mp4"
adb shell dumpsys activity services $PKG > "$OUT/services.txt" 2>&1 || true
adb shell dumpsys notification --noredact 2>/dev/null | grep -A3 -i geekfon > "$OUT/notifications.txt" || true
adb logcat -b crash -d >> "$OUT/crash.txt" 2>&1; adb logcat -d | grep -vE "AccessibilityNodeInfoDumper|AppsFilter" | grep -iE "geekfon|NowPlaying|PlaybackService|chromium|console|audio" | tail -n 400 > "$OUT/logcat.txt" || true
ls -la "$OUT"
