"use strict";

const $ = (id) => document.getElementById(id);
// German is the source language. en.js adds the English text.
const english = document.documentElement.lang === "en";
const locale = english ? "en-GB" : "de-DE";
const tr = (text, values = {}) =>
  (window.strings?.[text] ?? text).replace(
    /\{(\w+)\}/g,
    (_, name) => values[name],
  );
const fmt = new Intl.NumberFormat(locale).format;
const countTalks = (n) =>
  n === 1 ? tr("1 Talk") : tr("{n} Talks", { n: fmt(n) });
const shapes = {
  shield: "M12 2 3.5 5.5V11q0 7 8.5 11 8.5-4 8.5-11V5.5z M8 12l3 3 5-6",
  upload: "M12 16V3m-5 5 5-5 5 5M3 15v5h18v-5",
  download: "M12 3v13m-5-5 5 5 5-5M3 15v5h18v-5",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5",
  moon: "M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11z",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6",
  down: "M6 9l6 6 6-6",
  dice: "M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2z M7.5 7.5h.3m8.7 9h.3M12 12h.3M7.5 16.5h.3m8.7-9h.3",
  circle: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0",
  seen: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M8 12l3 3 5-6",
  first: "M18 5l-7 7 7 7M7 5v14",
  bookmark: "M6 3h12q1 0 1 1v17l-7-5-7 5V4q0-1 1-1z",
  sort: "M3 6h13M3 11h9M3 16h6M18 10v11m-3-3 3 3 3-3",
  x: "M6 6l12 12M6 18 18 6",
  code: "M8 7l-5 5 5 5m8-10 5 5-5 5M14 4l-4 16",
  link: "M5 19 19 5M6 5h13v13",
  check: "M4 12l5 5L20 6",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
};
function icon(name) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' +
    shapes[name] +
    '"/></svg>'
  );
}
for (const el of document.querySelectorAll("i[data-icon]"))
  el.outerHTML = icon(el.dataset.icon);

// Display the same immutable packs for every visitor. No talk-specific image URLs.
const pictures = new Map();
function addPictures(rows) {
  for (const [id, , avif] of rows) pictures.set(id, avif);
  for (const el of document.querySelectorAll(".preview[data-pending]")) {
    const t = talks[Number(el.dataset.talk)];
    if (t && pictures.has(t.id)) {
      el.firstElementChild.replaceWith(photo(t));
      delete el.dataset.pending;
    }
  }
}
function photo(t) {
  const img = new Image();
  img.alt = "";
  img.width = 400;
  img.height = 225;
  img.decoding = "async";
  img.loading = "lazy";
  img.src = "data:image/avif;base64," + pictures.get(t.id);
  return img;
}
const topics = [
  [
    "pol",
    tr("Gesellschaft & Politik"),
    /ethics|society|politics|gesellschaft|politik|recht &|überwachung/,
  ],
  ["sec", "Security & Hacking", /security|hacking|sicherheit|cryptograph/],
  ["com", "Chaos Community", /chaos community|community|assemblies/],
  ["sci", tr("Wissenschaft"), /science|wissenschaft|research/],
  ["hw", "Hardware", /hardware|making|elektronik|embedded/],
  [
    "art",
    tr("Kunst & Kultur"),
    /art, culture|arts? &|culture|kunst|kultur|design/,
  ],
  ["ent", tr("Unterhaltung"), /entertainment|games|gaming|spiel|lounge/],
  ["mic", tr("Audio & Medien"), /sendezentrum|musik|music|radio|podcast|media/],
  ["dev", "Software", /software|development|programmierung|coding|linux/],
];
function topic(t) {
  const tags = t.tags.toLowerCase(),
    title = t.title.toLowerCase();
  return (
    topics.find(([, , pattern]) => pattern.test(tags)) ||
    topics.find(([, , pattern]) => pattern.test(title)) || ["dev", "Talk"]
  );
}
function partIcon(t) {
  return (
    '<svg class="part-icon" viewBox="0 0 64 64" aria-hidden="true"><use href="#s-' +
    topic(t)[0] +
    '"/></svg>'
  );
}
function cover(t) {
  return (
    '<div class="cover">' +
    partIcon(t) +
    "<b>" +
    escapeText(eventCode(t.code)) +
    "</b></div>"
  );
}
function preview(t) {
  const ready = pictures.has(t.id);
  return (
    '<div class="preview" data-talk="' +
    t.index +
    '"' +
    (ready ? "" : " data-pending") +
    ">" +
    (ready ? photo(t).outerHTML : cover(t)) +
    '<span class="time">' +
    lengthText(t) +
    "</span></div>"
  );
}
// Leave the shaped cover in place on browsers without AVIF support.
document.addEventListener(
  "error",
  (event) => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement) || !img.matches(".preview img"))
      return;
    const t = talks[Number(img.parentElement.dataset.talk)];
    pictures.delete(t.id);
    img.outerHTML = cover(t);
  },
  true,
);
// Every part of the kit is an event. Clicking it shows all of its talks.
const isCongress = (code) => /^(\d+c3|rc3)(-|$)/i.test(code);
const series = [
  ["Congress", "rocket", isCongress],
  [
    "Camps",
    "tent",
    (c) => /^(camp|emf|sha|mch|why|har|hal|bornhack|eth0_)\d/i.test(c),
  ],
  ["Easterhegg", "egg", (c) => /^eh\d/i.test(c)],
  ["GPN", "pot", (c) => /^gpn\d/i.test(c)],
  ["MRMCD", "disk", (c) => /^mrmcd/i.test(c)],
  ["Datenspuren", "lens", (c) => /^ds\d/i.test(c)],
  ["FrOSCon", "frog", (c) => /^froscon/i.test(c)],
  ["FOSSGIS", "pin", (c) => /^fossgis/i.test(c)],
  [tr("Weitere"), "date", () => true],
];
const events = new Map();
let group = 0,
  unfolded = false;
const groupOf = (code) => series.findIndex(([, , match]) => match(code));
function initKit() {
  for (const t of talks) {
    let e = events.get(t.code);
    if (!e) {
      e = { code: t.code, talks: [], first: t.date, last: t.date };
      e.group = groupOf(t.code);
      events.set(t.code, e);
    }
    e.talks.push(t);
    if (t.date < e.first) e.first = t.date;
    if (t.date > e.last) e.last = t.date;
  }
  const side = (e) =>
    e.group === 0 && e.code.includes("-") && !/\d$/.test(e.code);
  for (const e of events.values()) {
    const { code } = e;
    const [, shape] = series[e.group];
    const year = e.last.slice(2, 4);
    e.side = side(e);
    e.shape = shape;
    if (e.group === 0) {
      e.number = code.match(/^\d+/)?.[0] || "r";
      e.label = e.side
        ? code.slice(code.indexOf("-") + 1)
        : code.replace(/^rc3/i, "rC3").replace(/^(\d+)c3$/i, "$1C3");
    } else {
      e.label =
        shape === "date"
          ? conferences[code].replace(/\s*\(?\b(19|20)\d\d\)?$/, "").trim()
          : code.replace(/^(eh|gpn|ds|mrmcd|emf|har|hal)(?=\d)/i, (s) =>
              s.toUpperCase(),
            );
      e.number = code.match(/\d\d$/)?.[0] || year;
      // Regular meetups without an edition have no number.
      if (!/\d/.test(code) && e.first.slice(0, 4) !== e.last.slice(0, 4)) {
        e.shape = "com";
        e.number = "";
      }
    }
  }
  $("series").innerHTML = series
    .map(
      ([name], i) =>
        '<button data-group="' +
        i +
        '">' +
        name +
        " <span>" +
        [...events.values()].filter((e) => e.group === i).length +
        "</span></button>",
    )
    .join("");
  $("kit").hidden = false;
}
function hoursLeft(list) {
  const seconds = list.reduce(
    (n, t) => n + (state.seen.has(t.id) ? 0 : t.seconds),
    0,
  );
  const minutes = Math.ceil(seconds / 60);
  if (!minutes) return tr("Alles gesehen!");
  const hours = Math.floor(minutes / 60);
  return tr("Noch {time}", {
    time: [
      hours && tr("{n} Std.", { n: fmt(hours) }),
      minutes % 60 && hours < 100 && tr("{n} Min.", { n: minutes % 60 }),
    ]
      .filter(Boolean)
      .join(" "),
  });
}
const seenIn = (list) => list.filter((t) => state.seen.has(t.id)).length;
function part(shape, number) {
  return (
    '<svg class="part-icon" viewBox="0 0 64 64" aria-hidden="true"><use href="#s-' +
    shape +
    '"/>' +
    (number
      ? '<text class="' + shape + '" x="32" y="46">' + number + "</text>"
      : "") +
    "</svg>"
  );
}
function showKit() {
  const chosen = events.get($("conference").value);
  for (const b of $("series").children)
    b.setAttribute("aria-pressed", String(Number(b.dataset.group) === group));
  const list = [...events.values()]
    .filter((e) => e.group === group)
    .sort((a, b) => a.side - b.side || b.last.localeCompare(a.last));
  const limit = smallScreen.matches ? 12 : 24;
  const tooMany = list.length > limit;
  let visible = list;
  if (tooMany && !unfolded) {
    visible = list.slice(0, limit - 1);
    if (chosen?.group === group && !visible.includes(chosen))
      visible[limit - 2] = chosen;
  }
  $("sprue").classList.toggle("named", series[group][1] === "date");
  $("sprue").innerHTML =
    visible
      .map((e) => {
        const total = e.talks.length,
          seen = seenIn(e.talks);
        const title = escapeText(
          conferences[e.code].trim() +
            " · " +
            tr("{seen} von {total} Talks gesehen", {
              seen: fmt(seen),
              total: fmt(total),
            }),
        );
        return (
          '<button class="part' +
          (seen === total ? " seen" : "") +
          '" data-event="' +
          escapeText(e.code) +
          '" aria-pressed="' +
          (e === chosen) +
          '" aria-label="' +
          title +
          '" title="' +
          title +
          '">' +
          part(e.shape, e.number) +
          "<b>" +
          escapeText(e.label) +
          "</b><small>" +
          (seen ? fmt(seen) + "/" : "") +
          fmt(total) +
          "</small></button>"
        );
      })
      .join("") +
    (tooMany
      ? '<button class="part" id="more" aria-expanded="' +
        unfolded +
        '">' +
        part(unfolded ? "less" : "more") +
        "<b>" +
        (unfolded ? tr("Weniger") : tr("Mehr")) +
        "</b><small>" +
        (unfolded ? tr("anzeigen") : "+" + (list.length - visible.length)) +
        "</small></button>"
      : "");
  const scope = chosen ? chosen.talks : talks;
  $("progress").textContent =
    (chosen ? conferences[chosen.code].trim() + " · " : "") +
    tr("{seen} von {total} gesehen", {
      seen: fmt(seenIn(scope)),
      total: fmt(scope.length),
    });
  $("remaining").textContent = hoursLeft(scope);
}
function chooseEvent(code) {
  const select = $("conference");
  const again = select.value === code;
  // The part promises all talks of the event, so other filters must not hide any.
  if (!again) {
    for (const k of [...filterKeys, "query"]) $(k).value = "";
    setTab("all");
  }
  select.value = again ? "" : code;
  refresh();
  [...$("sprue").children]
    .find((p) => p.dataset.event === code)
    ?.focus({ preventScroll: true });
  if (!again)
    $("talks").scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
}
$("fold").onclick = () => {
  $("sprue").hidden = $("series").hidden = !$("sprue").hidden;
  $("fold").setAttribute("aria-expanded", String(!$("sprue").hidden));
};
$("series").onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  group = Number(b.dataset.group);
  unfolded = false;
  showKit();
};
$("sprue").onclick = (e) => {
  const target = e.target.closest(".part");
  if (!target) return;
  if (target.id !== "more") return chooseEvent(target.dataset.event);
  unfolded = !unfolded;
  showKit();
  $("more").focus({ preventScroll: !unfolded });
};

const key = "c3talktracker.v1";
// Lists and exports from before the renames stay usable.
const formerNames = ["c3tracker", "chaostracker"];
const formerKeys = formerNames.map((name) => name + ".v1");
const emptyState = () => ({ seen: new Set(), saved: new Set() });
let state = emptyState();
function parseState(raw) {
  const obj = JSON.parse(raw);
  const legacy = Array.isArray(obj);
  if (
    !legacy &&
    (!["c3talktracker", ...formerNames].includes(obj?.format) ||
      obj.version !== 1)
  )
    throw Error();
  function ids(list) {
    if (
      !Array.isArray(list) ||
      list.length > 50000 ||
      list.some(
        (id) => typeof id !== "string" || !/^[a-zA-Z0-9_-]{1,100}$/.test(id),
      )
    )
      throw Error();
    return new Set(list);
  }
  return {
    seen: ids(legacy ? obj : obj.seen),
    saved: ids(legacy ? [] : obj.saved),
  };
}
function serialized() {
  return JSON.stringify({
    format: "c3talktracker",
    version: 1,
    seen: [...state.seen],
    saved: [...state.saved],
  });
}
function warn(text) {
  $("warning").textContent = text;
}
function readState() {
  try {
    const data = [key, ...formerKeys]
      .map((name) => localStorage.getItem(name))
      .find(Boolean);
    state = data ? parseState(data) : emptyState();
  } catch {
    warn(
      tr(
        "Lokale Liste nicht lesbar. Änderungen bitte vor dem Schließen exportieren.",
      ),
    );
  }
}
function persist() {
  try {
    if (state.seen.size || state.saved.size)
      localStorage.setItem(key, serialized());
    else localStorage.removeItem(key);
    for (const name of formerKeys) localStorage.removeItem(name);
    warn("");
  } catch {
    warn(
      tr(
        "Speichern blockiert. Änderungen gelten nur in diesem Tab. Bitte exportiere deine Liste vor dem Schließen.",
      ),
    );
  }
}
let timer;
function notify(msg) {
  clearTimeout(timer);
  $("toast").textContent = msg;
  timer = setTimeout(() => ($("toast").textContent = ""), 3500);
}
function escapeText(str) {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
const normalize = (s) =>
  s
    .toLowerCase()
    .replaceAll("ß", "ss")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "");
const langs = {
  deu: tr("Deutsch"),
  eng: tr("Englisch"),
  gsw: tr("Schweizerdeutsch"),
  nld: tr("Niederländisch"),
  fra: tr("Französisch"),
  spa: tr("Spanisch"),
};
const languageCodes = {
  deu: "de",
  eng: "en",
  gsw: "gsw",
  nld: "nl",
  fra: "fr",
  spa: "es",
};
const lengthText = (t) =>
  tr("{n} Min.", { n: Math.max(1, Math.ceil(t.seconds / 60)) });
const eventCode = (c) => (/^\d+c3$/i.test(c) ? c.toUpperCase() : c);
const url = (t) => "https://media.ccc.de" + t.path;
const dateFormat = new Intl.DateTimeFormat(locale, {
  day: english ? "numeric" : "2-digit",
  month: english ? "short" : "2-digit",
  year: "numeric",
  timeZone: "UTC",
});
const displayDate = (iso) => dateFormat.format(new Date(iso.slice(0, 10)));
const tabs = [...document.querySelectorAll("[data-tab]")];
const smallScreen = matchMedia("(max-width: 690px)");
let pageSize = 24;
// A single event is shown in full, larger lists are split into pages.
function updatePageSize() {
  pageSize = events.has($("conference").value)
    ? Math.max(1, hits.length)
    : smallScreen.matches
      ? 12
      : 24;
}
smallScreen.addEventListener("change", () => {
  if (!talks.length) return;
  const offset = (page - 1) * pageSize;
  updatePageSize();
  showKit();
  showPage(Math.floor(offset / pageSize) + 1);
});
let talks = [],
  conferences = {},
  hits = [],
  tab = "all",
  page = 1,
  active = null;
const filterKeys = ["conference", "year", "language", "duration"];
// Order of state.saved is the order of the watchlist.
const byId = new Map();
let previousSort = "new";
function setTab(next) {
  const sort = $("sort");
  if (next === "saved" && tab !== "saved") {
    previousSort = sort.value;
    sort.prepend(new Option(tr("Eigene Reihenfolge"), "custom"));
    sort.value = "custom";
  } else if (next !== "saved" && tab === "saved") {
    sort.querySelector("[value=custom]").remove();
    sort.value = previousSort;
  }
  tab = next;
}
const ownOrder = () => tab === "saved" && $("sort").value === "custom";
const watchlist = () =>
  [...state.saved].map((id) => byId.get(id)).filter(Boolean);
function showWatchlist() {
  const list = watchlist();
  $("saved-count").textContent = fmt(list.length);
  $("watchlist").hidden = tab !== "saved" || !list.length;
  const seen = seenIn(list);
  $("watchlist-info").textContent =
    countTalks(list.length) +
    (seen ? " · " + tr("{n} gesehen", { n: fmt(seen) }) : "") +
    " · " +
    hoursLeft(list);
  $("next").disabled = seen === list.length;
  $("tidy").hidden = !seen;
}
function openWatchlist() {
  for (const k of [...filterKeys, "query"]) $(k).value = "";
  setTab("saved");
  refresh();
  $("talks").scrollIntoView({
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth",
  });
}
function move(t, step) {
  const position = hits.indexOf(t);
  const neighbour = step === "first" ? null : hits[position + Number(step)];
  if (step !== "first" && !neighbour) return;
  const list = [...state.saved].filter((id) => id !== t.id);
  // Unknown IDs and talks hidden by filters keep their place.
  const target = neighbour
    ? list.indexOf(neighbour.id) + (Number(step) > 0 ? 1 : 0)
    : 0;
  list.splice(target, 0, t.id);
  state.saved = new Set(list);
  persist();
  render();
  showPage(Math.floor(hits.indexOf(t) / pageSize) + 1);
  const card = $("results").querySelector('[data-index="' + t.index + '"]');
  const button = card.querySelector('[data-move="' + step + '"]');
  (button.disabled
    ? card.querySelector("[data-move]:not(:disabled)")
    : button
  )?.focus();
  $("announce").textContent = tr("Jetzt auf Platz {n}", {
    n: hits.indexOf(t) + 1,
  });
}
$("open-watchlist").onclick = openWatchlist;
$("next").onclick = () => {
  const t = watchlist().find((t) => !state.seen.has(t.id));
  if (t) details(t);
};
$("tidy").onclick = () => {
  const done = watchlist().filter((t) => state.seen.has(t.id));
  for (const t of done) state.saved.delete(t.id);
  persist();
  refresh();
  $("open-watchlist").focus({ preventScroll: true });
  notify(
    done.length === 1
      ? tr("1 gesehener Talk von der Watchlist entfernt.")
      : tr("{n} gesehene Talks von der Watchlist entfernt.", {
          n: fmt(done.length),
        }),
  );
};
const sorts = {
  old: (a, b) => b.index - a.index,
  short: (a, b) => a.seconds - b.seconds,
  long: (a, b) => b.seconds - a.seconds,
  az: (a, b) => a.title.localeCompare(b.title, locale),
};

function init(data) {
  conferences = data.conferences;
  talks = data.talks.map(
    (
      [id, code, date, seconds, lang, title, person, path, subtitle, tags],
      index,
    ) => ({
      id,
      code,
      date,
      seconds,
      lang,
      title,
      person,
      path,
      subtitle,
      tags,
      index,
      text: normalize(
        [
          title,
          person,
          subtitle,
          code,
          conferences[code],
          date.slice(0, 10),
          tags,
          langs[lang],
          path,
        ].join(" "),
      ),
    }),
  );
  for (const t of talks) byId.set(t.id, t);
  const codes = Object.keys(conferences);
  const strong = (n) => "<strong>" + fmt(n) + "</strong>";
  $("stats").innerHTML = tr("{talks} Talks aus {events} Veranstaltungen", {
    talks: strong(talks.length),
    events: strong(codes.length),
  });
  $("stamp").textContent = tr("Stand {date}", {
    date: displayDate(data.date),
  });
  const congress = document.createElement("optgroup");
  congress.label = "Chaos Communication Congress";
  const rest = document.createElement("optgroup");
  rest.label = tr("Weitere Veranstaltungen");
  for (const c of codes.sort((a, b) =>
    a.localeCompare(b, locale, { numeric: true }),
  )) {
    const isC3 = isCongress(c);
    const group = isC3 ? congress : rest;
    const label = conferences[c].toLowerCase().startsWith(c.toLowerCase())
      ? conferences[c]
      : eventCode(c) + " · " + conferences[c];
    group.insertBefore(new Option(label, c), isC3 ? group.firstChild : null);
  }
  $("conference").append(congress, rest);
  for (const y of [...new Set(talks.map((t) => t.date.slice(0, 4)))]
    .sort()
    .reverse())
    $("year").add(new Option(y, y));
  for (const l of [...new Set(talks.map((t) => t.lang))].sort())
    $("language").add(new Option(langs[l] || l, l));
  initKit();
  readState();
  render();
}

function render() {
  const [code, year, language, duration] = filterKeys.map((k) => $(k).value);
  const words = normalize($("query").value.trim()).split(/\s+/).filter(Boolean);
  const filtered = Boolean(
    words.length || code || year || language || duration,
  );
  const base = filtered
    ? talks.filter(
        (t) =>
          (!code ||
            (code === "@congress" ? isCongress(t.code) : t.code === code)) &&
          (!year || t.date.startsWith(year)) &&
          (!language || language === t.lang) &&
          (!duration ||
            duration ===
              (t.seconds <= 1800
                ? "short"
                : t.seconds <= 3600
                  ? "medium"
                  : "long")) &&
          words.every(
            (w) => t.text.includes(w) || (w.length > 1 && t.terms?.includes(w)),
          ),
      )
    : talks;
  const seen = base.filter((t) => state.seen.has(t.id));
  const listed = new Set(base);
  const saved = ownOrder()
    ? watchlist().filter((t) => listed.has(t))
    : base.filter((t) => state.saved.has(t.id));
  const counts = {
    all: base.length,
    seen: seen.length,
    saved: saved.length,
    open: base.length - seen.length,
  };
  for (const btn of tabs) {
    btn.setAttribute("aria-pressed", btn.dataset.tab === tab);
    btn.querySelector("span").textContent = fmt(counts[btn.dataset.tab]);
  }
  hits =
    tab === "all"
      ? base
      : tab === "open"
        ? base.filter((t) => !state.seen.has(t.id))
        : tab === "seen"
          ? seen
          : saved;
  const order = sorts[$("sort").value];
  if (order) hits = [...hits].sort(order);
  else if (words.length && $("sort").value === "relevance") {
    // Surface direct matches before results found only in description terms.
    const direct = [],
      related = [];
    for (const t of hits)
      (words.every((w) => t.text.includes(w)) ? direct : related).push(t);
    hits = direct.concat(related);
  }
  $("summary").hidden = !filtered;
  $("matches").textContent =
    (conferences[code] ? conferences[code].trim() + " · " : "") +
    (conferences[code]
      ? countTalks(hits.length)
      : tr("{n} Treffer", { n: fmt(hits.length) })) +
    (words.length && typeof talks[0]?.terms !== "string"
      ? " · " + tr("Suche in Metadaten")
      : "");
  $("announce").textContent =
    tr("{n} Treffer", { n: fmt(hits.length) }) +
    ", " +
    tr("{n} gesehen", { n: fmt(seen.length) });
  $("shuffle").disabled = !hits.length;
  $("empty").hidden = !!hits.length;
  if (!hits.length) {
    const help = filtered
      ? tr("Versuch es mit weniger Filtern oder einem anderen Suchbegriff.")
      : {
          saved: tr("Mit dem Lesezeichen setzt du Talks auf deine Watchlist."),
          seen: tr("Hake gesehene Talks ab, um sie hier zu sammeln."),
          open: tr("Du hast alle Talks gesehen."),
        }[tab];
    $("empty").querySelector("h2").textContent = filtered
      ? tr("Keine Treffer")
      : tr("Keine Talks in dieser Liste");
    $("empty").querySelector("p").textContent = help;
  }
  updatePageSize();
  showKit();
  showWatchlist();
  showPage(page);
}

function actions(t) {
  const saved = state.saved.has(t.id),
    seen = state.seen.has(t.id);
  return (
    '<button class="save" aria-pressed="' +
    saved +
    '" title="' +
    (saved
      ? tr("Von der Watchlist entfernen")
      : tr("Auf die Watchlist setzen")) +
    '">' +
    icon("bookmark") +
    'Watchlist</button><label class="tick"><input type="checkbox" ' +
    (seen ? "checked" : "") +
    "><span>" +
    icon("check") +
    "</span>" +
    tr("Gesehen") +
    "</label>"
  );
}
function orderButton(step, name, label, disabled) {
  return (
    '<button data-move="' +
    step +
    '" aria-label="' +
    label +
    '" title="' +
    label +
    '"' +
    (disabled ? " disabled" : "") +
    ">" +
    icon(name) +
    "</button>"
  );
}
function order(t) {
  const place = hits.indexOf(t);
  return (
    '<div class="order" role="group" aria-label="' +
    tr("Reihenfolge") +
    '">' +
    orderButton("first", "first", tr("Ganz nach vorn"), !place) +
    orderButton("-1", "left", tr("Einen Platz nach vorn"), !place) +
    "<b>" +
    fmt(place + 1) +
    "</b>" +
    orderButton(
      "1",
      "right",
      tr("Einen Platz nach hinten"),
      place === hits.length - 1,
    ) +
    "</div>"
  );
}
function row(t) {
  const title = escapeText(t.title);
  const category = topic(t)[1];
  return (
    '<article data-index="' +
    t.index +
    '">' +
    preview(t) +
    (ownOrder() ? order(t) : "") +
    '<p class="meta">' +
    partIcon(t) +
    '<span title="' +
    escapeText(conferences[t.code]) +
    '">' +
    escapeText(eventCode(t.code)) +
    (category === "Talk" ? "" : " · " + category) +
    "</span></p>" +
    '<h2 lang="' +
    escapeText(languageCodes[t.lang] || "und") +
    '"><button class="detail">' +
    title +
    "</button></h2>" +
    '<p class="speaker">' +
    (t.person ? escapeText(t.person) + "<br>" : "") +
    displayDate(t.date) +
    " · " +
    escapeText(langs[t.lang] || t.lang) +
    "</p>" +
    '<div class="actions">' +
    actions(t) +
    '<a class="external" aria-label="' +
    tr("Auf media.ccc.de öffnen") +
    '" title="' +
    tr("Auf media.ccc.de öffnen") +
    '" target="_blank" rel="noreferrer" href="' +
    escapeText(url(t)) +
    '">' +
    icon("link") +
    "</a></div></article>"
  );
}
function showPage(n) {
  const last = Math.ceil(hits.length / pageSize);
  page = Math.max(1, Math.min(last, n));
  const start = (page - 1) * pageSize;
  const items = hits.slice(start, start + pageSize);
  $("results").innerHTML = items.map(row).join("");
  const pages = $("pages");
  pages.replaceChildren();
  if (last < 2) return;
  function add(num, label, html) {
    const b = document.createElement("button");
    b.innerHTML = html;
    b.setAttribute("aria-label", label);
    if (num === page) b.setAttribute("aria-current", "page");
    b.disabled = num < 1 || num > last;
    b.onclick = () => {
      showPage(num);
      document.querySelector(".toolbar").scrollIntoView();
      $("results").querySelector(".detail").focus({ preventScroll: true });
    };
    pages.append(b);
  }
  add(page - 1, tr("Vorherige Seite"), icon("left"));
  let prev = 0;
  for (const num of new Set([1, page - 1, page, page + 1, last])) {
    if (num < 1 || num > last) continue;
    if (num > prev + 1) pages.append("…");
    add(num, tr("Seite {n}", { n: num }), String(num));
    prev = num;
  }
  add(page + 1, tr("Nächste Seite"), icon("right"));
}

function refresh() {
  page = 1;
  render();
}
function reset() {
  for (const k of [...filterKeys, "query"]) $(k).value = "";
  setTab("all");
  refresh();
}
$("clear").onclick = $("reset").onclick = reset;
for (const b of tabs)
  b.onclick = () => {
    setTab(b.dataset.tab);
    refresh();
  };
for (const k of [...filterKeys, "sort"]) $(k).onchange = refresh;
$("conference").onchange = () => {
  const code = $("conference").value;
  const next = events.get(code)?.group ?? (code ? 0 : group);
  if (next !== group) unfolded = false;
  group = next;
  refresh();
};
let debounce;
$("query").oninput = () => {
  clearTimeout(debounce);
  debounce = setTimeout(refresh, 100);
};
document.addEventListener("keydown", (e) => {
  if (
    e.key === "/" &&
    !$("dialog").open &&
    e.target !== $("query") &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey
  ) {
    e.preventDefault();
    $("query").focus();
  }
});
$("theme").onclick = () => {
  const light = document.body.classList.toggle("light");
  $("theme").innerHTML = icon(light ? "moon" : "sun");
  $("theme").title = light ? tr("Dunkle Ansicht") : tr("Helle Ansicht");
  $("theme").setAttribute("aria-label", $("theme").title);
};

function modal(html, talk = null) {
  active = talk;
  $("content").innerHTML = html;
  if (!$("dialog").open) $("dialog").showModal();
}
$("close").onclick = () => $("dialog").close();
$("dialog").onclose = () => {
  active = null;
};
$("dialog").onclick = (e) => {
  if (e.target !== $("dialog")) return;
  const r = e.target.getBoundingClientRect();
  if (
    e.clientX < r.left ||
    e.clientX > r.right ||
    e.clientY < r.top ||
    e.clientY > r.bottom
  )
    e.target.close();
};
function details(t) {
  modal(
    preview(t) +
      "<p>" +
      escapeText(conferences[t.code]) +
      " · " +
      displayDate(t.date) +
      '</p><h2 id="heading" lang="' +
      escapeText(languageCodes[t.lang] || "und") +
      '">' +
      escapeText(t.title) +
      "</h2>" +
      (t.subtitle ? "<p>" + escapeText(t.subtitle) + "</p>" : "") +
      "<p>" +
      escapeText(t.person) +
      "</p><p>" +
      escapeText(langs[t.lang] || t.lang) +
      '</p><div class="actions">' +
      actions(t) +
      "</div>" +
      '<a class="primary" target="_blank" rel="noreferrer" href="' +
      escapeText(url(t)) +
      '">' +
      tr("Auf media.ccc.de ansehen") +
      " " +
      icon("link") +
      "</a>",
    t,
  );
}
$("shuffle").onclick = () => {
  const unseen = hits.filter((t) => !state.seen.has(t.id));
  const pool = unseen.length ? unseen : hits;
  if (pool.length) details(pool[Math.floor(Math.random() * pool.length)]);
};

function toggle(t, field) {
  const set = state[field];
  if (set.has(t.id)) set.delete(t.id);
  else set.add(t.id);
  persist();
  const selector = field === "saved" ? ".save" : "input";
  const position = hits.indexOf(t) % pageSize;
  render();
  if (active) {
    // Dialog remains open even if the talk leaves this filter.
    $("content").querySelector(".actions").innerHTML = actions(t);
    $("content").querySelector(selector).focus({ preventScroll: true });
  } else {
    const rows = $("results").children;
    const target =
      rows[Math.min(position, rows.length - 1)]?.querySelector(selector);
    (target || $("clear")).focus({ preventScroll: true });
  }
}
for (const area of [$("results"), $("content")]) {
  const getTalk = (el) =>
    area === $("content") ? active : talks[el.closest("article").dataset.index];
  area.addEventListener("click", (e) => {
    if (e.target.closest(".detail")) details(getTalk(e.target));
    if (e.target.closest(".save")) toggle(getTalk(e.target), "saved");
    const step = e.target.closest("[data-move]");
    if (step) move(getTalk(step), step.dataset.move);
  });
  area.addEventListener("change", (e) => {
    if (e.target.matches("input[type=checkbox]"))
      toggle(getTalk(e.target), "seen");
  });
}
window.addEventListener("storage", (e) => {
  if (e.key !== key && e.key !== null) return;
  readState();
  render();
  if (active) details(active);
});

$("privacy").onclick = () => {
  modal(
    '<h2 id="heading">' +
      tr("Deine Daten") +
      "</h2>" +
      [
        tr(
          "Suchbegriffe und Filter bleiben in diesem Tab. Nur die IDs deiner gesehenen Talks und deiner Watchlist werden im lokalen Speicher dieses Browsers abgelegt. Ohne Konto, Cookies oder Tracking durch die App.",
        ),
        tr(
          "Beim Laden erhält der Hoster technische Verbindungsdaten wie deine IP-Adresse. Katalog, Vorschaubilder und Schriften kommen von dieser Seite. Alle laden dieselben Bildpakete, unabhängig von ihrer Auswahl. Erst wenn du einen externen Link öffnest, verbindest du dich mit der Zielseite.",
        ),
        tr(
          "Wenn du die Websitedaten löschst oder den Browser wechselst, brauchst du für die Übernahme einen Export. Die JSON-Datei enthält deine Auswahl im Klartext.",
        ),
        tr(
          'Ein unabhängiges Projekt nach der <a href="{ethics}" target="_blank" rel="noreferrer">Hackerethik des CCC ↗</a>. Die Metadaten stammen von {media}.',
          {
            ethics: tr("https://www.ccc.de/de/hackerethik"),
            media:
              '<a href="https://media.ccc.de/" rel="noreferrer" target="_blank">media.ccc.de ↗</a>',
          },
        ),
      ]
        .map((text) => "<p>" + text + "</p>")
        .join("") +
      '<button class="outline" id="delete">' +
      tr("Lokale Liste löschen") +
      "</button>",
  );
  $("delete").onclick = () => {
    modal(
      '<h2 id="heading">' +
        tr("Lokale Liste löschen?") +
        "</h2><p>" +
        tr(
          "Alle Häkchen und die Watchlist dieses Trackers werden aus diesem Browser entfernt.",
        ) +
        '</p><button id="confirm" class="outline">' +
        tr("Endgültig löschen") +
        "</button>",
    );
    $("confirm").onclick = () => {
      state = emptyState();
      persist();
      refresh();
      $("dialog").close();
      notify(tr("Liste im aktuellen Tab geleert."));
    };
  };
};
$("export").onclick = () => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([serialized()], { type: "application/json" }),
  );
  link.download = "c3talktracker.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
};
$("import").onclick = () => $("file").click();
$("file").onchange = async () => {
  const file = $("file").files[0];
  $("file").value = "";
  if (!file) return;
  try {
    if (file.size > 5 * 1024 * 1024) throw Error();
    const other = parseState(await file.text());
    const all = new Set([...other.seen, ...other.saved]);
    const missing = all.size - talks.filter((t) => all.has(t.id)).length;
    modal(
      '<h2 id="heading">' +
        tr("Liste importieren") +
        "</h2><p>" +
        tr("{seen} gesehen · {saved} auf der Watchlist", {
          seen: fmt(other.seen.size),
          saved: fmt(other.saved.size),
        }) +
        "</p>" +
        (missing
          ? "<p>" +
            tr(
              "{n} IDs fehlen im aktuellen Archiv und bleiben im Export erhalten.",
              { n: fmt(missing) },
            ) +
            "</p>"
          : "") +
        "<p>" +
        tr(
          "Zusammenführen behält deine bisherige Liste. Ersetzen überschreibt alle bisherigen Einträge.",
        ) +
        '</p><div class="choices"><button id="merge" class="primary">' +
        tr("Zusammenführen") +
        '</button><button id="replace" class="outline">' +
        tr("Ersetzen") +
        "</button></div>",
    );
    function apply(merge) {
      // Keep the own watchlist order and append what is new.
      if (merge)
        for (const field of ["seen", "saved"])
          other[field] = new Set([...state[field], ...other[field]]);
      state = other;
      persist();
      refresh();
      $("dialog").close();
      notify(tr("Liste importiert."));
    }
    $("merge").onclick = () => apply(true);
    $("replace").onclick = () => apply(false);
  } catch {
    modal(
      '<h2 id="heading">' +
        tr("Import fehlgeschlagen") +
        "</h2><p>" +
        tr(
          "Bitte wähle einen gültigen JSON-Export bis 5 MB. Deine Liste bleibt unverändert.",
        ) +
        "</p>",
    );
  }
};

if (window.catalogData?.talks?.length) init(window.catalogData);
else
  $("loading").textContent = tr(
    "Katalog konnte nicht geladen werden. Bitte lade die Seite erneut.",
  );
