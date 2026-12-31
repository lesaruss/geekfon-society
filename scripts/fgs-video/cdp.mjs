// Tiny Chrome DevTools client for the app's WebView (debug build), used by fgs-video.sh.
// Usage: node cdp.mjs <port> eval "<js expression>"   -> prints the JSON result
//        node cdp.mjs <port> click "<css selector>"   -> scrolls it into view, real mouse click at its centre
const [port, cmd, arg] = process.argv.slice(2);
setTimeout(() => { console.log("TIMEOUT"); process.exit(4); }, 20000);
const list = await (await fetch(`http://127.0.0.1:${port}/json`, { signal: AbortSignal.timeout(5000) })).json();
const page = list.find((t) => t.type === "page" && /geekfon/.test(t.url)) || list.find((t) => t.type === "page");
if (!page) { console.log("NO_PAGE " + JSON.stringify(list)); process.exit(2); }
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let id = 0; const pending = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => (await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;
if (cmd === "eval") {
  console.log(JSON.stringify(await ev(arg)));
} else if (cmd === "click") {
  const r = await ev(`(() => { const e = document.querySelector(${JSON.stringify(arg)}); if (!e) return null;
    e.scrollIntoView({block: "center"}); const b = e.getBoundingClientRect(); return {x: b.x + b.width/2, y: b.y + b.height/2}; })()`);
  if (!r) { console.log("NOT_FOUND"); process.exit(3); }
  await new Promise((s) => setTimeout(s, 800));
  const r2 = await ev(`(() => { const b = document.querySelector(${JSON.stringify(arg)}).getBoundingClientRect(); return {x: b.x + b.width/2, y: b.y + b.height/2}; })()`);
  for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: r2.x, y: r2.y, button: "left", clickCount: 1 });
  console.log("CLICKED " + JSON.stringify(r2));
}
ws.close(); process.exit(0);
