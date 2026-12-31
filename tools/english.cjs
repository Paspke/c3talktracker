// Build public/en.html from the German start page and public/en.js.
const fs = require("node:fs");
const path = require("node:path");

const site = path.resolve(__dirname, "..", "public");
global.window = {};
require(path.join(site, "en.js"));
const { strings } = global.window;

// Names and words that are the same in both languages.
const same =
  /^(c3talktracker|GitHub|Import|Export|Watchlist|Talks|media\.ccc\.de ↗|\/|0)?$/;
const missing = new Set();
function translate(text) {
  const source = text.replace(/\s+/g, " ").trim();
  if (Object.hasOwn(strings, source)) return strings[source];
  if (!same.test(source)) missing.add(source);
  return source;
}

const german = fs.readFileSync(path.join(site, "index.html"), "utf8");
const [head, body] = german.split("<body>");
let english =
  head.replace(/(<title>)([^<]+)/, (_, tag, text) => tag + translate(text)) +
  "<body>" +
  body.replace(
    />([^<>]*\p{L}[^<>]*)</gu,
    (_, text) =>
      ">" +
      text.match(/^\s*/)[0] +
      translate(text) +
      text.match(/\s*$/)[0] +
      "<",
  );
english = english
  .replace(
    /\b(aria-label|title|placeholder)="([^"]*)"/g,
    (_, name, text) => `${name}="${translate(text)}"`,
  )
  .replace(
    /(name="description"\s+content=")([^"]*)/,
    (_, tag, text) => tag + translate(text),
  )
  .replace('<html lang="de">', '<html lang="en">')
  .replace(/hreflang="en"(\s+)lang="en"/, 'hreflang="de"$1lang="de"')
  .replace(/\bhref="([^"]+)"/g, (_, link) => `href="${strings[link] || link}"`)
  .replace(
    /( *)(<script defer src=")app\.js/,
    '$1$2en.js"></script>\n$1$2app.js',
  );

for (const part of ['<html lang="en">', 'hreflang="de"', '"en.js"'])
  if (!english.includes(part)) missing.add(part);
if (missing.size) {
  console.error("Not translated:\n" + [...missing].join("\n"));
  process.exit(1);
}
fs.writeFileSync(path.join(site, "en.html"), english);
console.log("public/en.html written");
