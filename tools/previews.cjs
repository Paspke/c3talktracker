// Package pictures at build time. Bundle requests are independent of filters or checklist.
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { setTimeout: delay } = require("node:timers/promises");
const sharp = require("sharp");

const root = path.resolve(__dirname, "..");
const site = path.join(root, "public");
const bundles = path.join(site, "previews");
const cache = path.join(root, ".cache", "jpg");
const conferences = path.join(root, ".cache", "conferences");
const offline = process.argv.includes("--offline");
const digest = (value) => createHash("sha256").update(value).digest("hex");
const read = (file) => fs.readFileSync(file, "utf8");
const catalog = JSON.parse(
  read(path.join(site, "catalog.js")).slice("window.catalogData=".length, -2),
);
const strips = new Map();
const sources = new Map(),
  existing = new Map();
const prefix = "addPictures(";
fs.mkdirSync(bundles, { recursive: true });
fs.mkdirSync(cache, { recursive: true });
for (const name of fs.readdirSync(bundles).filter((f) => f.endsWith(".js"))) {
  const script = read(path.join(bundles, name));
  for (const [id, hash, data] of JSON.parse(script.slice(prefix.length, -3))) {
    existing.set(id, { hash, data });
  }
}
const mediaImage =
  /^https:\/\/static\.media\.ccc\.de\/media\/.+\.(jpe?g|png)$/i;
const currentCongress = catalog.talks.find(([, code]) =>
  /^\d+c3$/i.test(code),
)?.[1];
for (const name of fs
  .readdirSync(conferences)
  .filter((f) => f.endsWith(".json"))) {
  const conference = JSON.parse(read(path.join(conferences, name)));
  for (const e of conference.events) {
    // Prefer larger slide previews for the latest Congress, as on the original kit.
    const options =
      conference.acronym === currentCongress
        ? [e.poster_url, e.thumb_url]
        : [e.thumb_url, e.poster_url];
    if (
      /^https:\/\/static\.media\.ccc\.de\/media\/.+\.vtt$/i.test(
        e.thumbnails_url,
      )
    )
      strips.set(e.guid.trim(), e.thumbnails_url);
    sources.set(
      e.guid.trim(),
      options.filter((url) => mediaImage.test(url)),
    );
  }
}

async function download(url, file, type = "image/") {
  for (let attempt = 0; attempt < 3; attempt++) {
    await delay(180);
    const r = await fetch(url, {
      signal: AbortSignal.timeout(15000),
      redirect: "error",
      headers: {
        "User-Agent": "c3talktracker/1.0 (thumbnail cache)",
      },
    });
    if (r.status === 429 || r.status === 503) {
      await r.body.cancel();
      await delay(
        Math.max(30, Number(r.headers.get("retry-after")) || 0) * 1000,
      );
      continue;
    }
    if (
      !r.ok ||
      !r.headers.get("content-type")?.startsWith(type) ||
      Number(r.headers.get("content-length")) > 4e6
    ) {
      await r.body.cancel();
      return;
    }
    const bytes = Buffer.from(await r.arrayBuffer());
    if (bytes.length <= 4e6) fs.writeFileSync(file, bytes);
    return;
  }
}

// Some short recordings supply only a thumbnail sheet with timed frame coordinates.
async function frame(id, old) {
  const vtt = strips.get(id);
  if (!vtt) return;
  const hash = digest(vtt).slice(0, 16);
  if (old?.hash === hash) return [id, hash, old.data];
  const index = path.join(cache, hash + ".vtt");
  if (!fs.existsSync(index) && !offline) await download(vtt, index, "text/");
  if (!fs.existsSync(index)) return;
  const cues = [
    ...read(index).matchAll(
      /^([a-z0-9._-]+\.jpg)[?#]xywh=(\d+),(\d+),(\d+),(\d+)\s*$/gim,
    ),
  ];
  if (!cues.length) return;
  const [, sheet, x, y, w, h] = cues[Math.floor(cues.length / 2)];
  const url = new URL(sheet, vtt).href;
  const file = path.join(cache, digest(url) + ".jpg");
  if (!fs.existsSync(file) && !offline) await download(url, file);
  if (!fs.existsSync(file)) return;
  const bytes = await sharp(file, { limitInputPixels: 16e6 })
    .extract({ left: +x, top: +y, width: +w, height: +h })
    .avif({ quality: 55 })
    .toBuffer();
  return [id, hash, bytes.toString("base64")];
}

async function preview(id, high) {
  const old = existing.get(id);
  const candidates = sources.get(id) || [];
  for (const url of candidates) {
    const hash = digest(url);
    if (old?.hash === hash.slice(0, 16)) return [id, old.hash, old.data];
    const file = path.join(cache, hash + ".jpg");
    try {
      if (!fs.existsSync(file) && !offline) await download(url, file);
      if (!fs.existsSync(file)) continue;
      const width = high ? 640 : 288;
      const bytes = await sharp(file, { limitInputPixels: 16e6 })
        .resize({ width, withoutEnlargement: true })
        .avif({
          quality: width > 288 ? 53 : 40,
          effort: 3,
          chromaSubsampling: "4:2:0",
        })
        .toBuffer();
      return [id, hash.slice(0, 16), bytes.toString("base64")];
    } catch (e) {
      console.warn("Using fallback for", id, e.message);
    }
  }
  try {
    return await frame(id, old);
  } catch (e) {
    console.warn("No thumbnail sheet for", id, e.message);
  }
}

async function build() {
  const groups = new Map(),
    files = [];
  let count = 0;
  // Calendar quarters keep historical bundles stable when new talks arrive.
  for (const [index, [id, , date]] of catalog.talks.entries()) {
    if (index < 24) {
      if (!groups.has("latest")) groups.set("latest", []);
      groups.get("latest").push(id);
      continue;
    }
    const quarter =
      date.slice(0, 4) + "-" + Math.ceil(Number(date.slice(5, 7)) / 3);
    if (!groups.has(quarter)) groups.set(quarter, []);
    groups.get(quarter).push(id);
  }
  for (const [period, ids] of groups) {
    const high =
      period === "latest" || period.startsWith(catalog.talks[0][2].slice(0, 4));
    const rows = [];
    for (let i = 0; i < ids.length; i += 4) {
      const result = await Promise.all(
        ids.slice(i, i + 4).map((id) => preview(id, high)),
      );
      rows.push(...result.filter(Boolean));
    }
    if (!rows.length) continue;
    const js = prefix + JSON.stringify(rows) + ");\n";
    if (Buffer.byteLength(js) >= 25 * 1024 * 1024)
      throw Error("Oversized bundle " + period);
    const name = period + "-" + digest(js).slice(0, 16) + ".js";
    fs.writeFileSync(path.join(bundles, name), js);
    files.push(name);
    count += rows.length;
    console.log(period, rows.length, "/", ids.length);
  }
  if (!count) throw Error("No preview assets found");
  const index = path.join(site, "index.html");
  const html = read(index);
  const scripts = files.map(
    (name, i) =>
      '    <script defer fetchpriority="' +
      (i === 0 ? "high" : "low") +
      '" src="previews/' +
      name +
      '"></script>',
  );
  scripts.splice(
    1,
    0,
    '    <script defer src="terms.js"></script>',
    '    <script defer src="search.js"></script>',
  );
  const block = /<!-- previews -->[\s\S]*?<!-- end previews -->/;
  if (!block.test(html)) throw Error("Missing preview markers");
  fs.writeFileSync(
    index,
    html.replace(
      block,
      "<!-- previews -->\n" +
        scripts.join("\n") +
        "\n    <!-- end previews -->",
    ),
  );
  for (const name of fs.readdirSync(bundles)) {
    if (
      /^(?:latest|\d{4}-[1-4])-[a-f0-9]{16}\.js$/.test(name) &&
      !files.includes(name)
    )
      fs.unlinkSync(path.join(bundles, name));
  }
  console.log(count, "of", catalog.talks.length, "talks with local thumbnails");
}
build().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
