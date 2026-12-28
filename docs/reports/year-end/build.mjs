// Builds a year-end marketing report from the brand-agnostic template and one
// brand's data file. Usage: node docs/reports/year-end/build.mjs <data.json> <out.html>
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const [dataPath, outPath] = process.argv.slice(2);
if (!dataPath || !outPath) throw new Error("usage: build.mjs <data.json> <out.html>");

const data = JSON.parse(readFileSync(dataPath, "utf8"));
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
// JSON inside a <script>: keep "</script" and U+2028/9 from breaking out.
const json = JSON.stringify(data).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

const html = readFileSync(join(here, "template.html"), "utf8")
  .replace("{{TITLE}}", esc(data.meta.title))
  .replace("{{SEARCH}}", esc(data.meta.search))
  .replace("{{REPORT_JSON}}", json);

// House rules the build refuses to break (canon house-style): no em or en dashes.
const bad = html.match(/[\u2014\u2013]/g);
if (bad) throw new Error(`em or en dash found (${bad.length}); fix the data file`);
writeFileSync(outPath, html);
console.log(`wrote ${outPath} (${html.length} bytes)`);
