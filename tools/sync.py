"""Build the static catalogue from the public media.ccc.de API."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import Request, urlopen
import json
import re
import time

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / ".cache" / "conferences"
API = "https://api.media.ccc.de/public/"
# The API names either host in its links. Requests always go to API.
CONFERENCE = re.compile(r"https://(?:api\.)?media\.ccc\.de/public/conferences/([^/?#]+)")


def request(url):
    for attempt in range(5):
        try:
            with urlopen(Request(url, headers={"User-Agent": "c3talktracker/1.0 (static index)"}), timeout=60) as response:
                return json.load(response), response.headers
        except (OSError, ValueError):
            if attempt == 4:
                raise
            time.sleep(2 ** attempt)


def download(conf):
    match = CONFERENCE.fullmatch(conf["url"])
    if not match:
        raise ValueError(conf["url"])
    key = match[1]
    url = API + "conferences/" + key
    path = CACHE / (key + ".json")
    if path.exists() and time.time() - path.stat().st_mtime < 1800:
        return json.loads(path.read_bytes())
    data, _ = request(url)
    if data["acronym"] != conf["acronym"] or not isinstance(data["events"], list):
        raise ValueError(url)
    path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    time.sleep(0.16)
    return data


def fetch():
    CACHE.mkdir(parents=True, exist_ok=True)
    conferences = request(API + "conferences")[0]["conferences"]
    with ThreadPoolExecutor(max_workers=2) as pool:
        for i, data in enumerate(pool.map(download, conferences), 1):
            if i % 50 == 0:
                print(i, "of", len(conferences), flush=True)
            yield data


def words(description):
    # Index terms only. Do not copy full abstracts or embedded HTML into the site.
    import unicodedata
    plain = unicodedata.normalize("NFKD", (description or "").lower().replace("ß", "ss"))
    plain = "".join(c for c in plain if not unicodedata.combining(c))
    return " ".join(sorted(set(re.findall(r"[^\W_]{2,}", plain))))


def build(conferences):
    from datetime import date
    from urllib.parse import urlsplit
    events, names, urls = {}, {}, set()
    for conference in conferences:
        code = conference["acronym"]
        if not conference["events"] or code in names:
            raise ValueError(f"Empty or duplicate conference: {code}")
        names[code] = conference["title"]
        for e in conference["events"]:
            guid = e["guid"].strip()
            url = urlsplit(e["frontend_link"])
            if (not re.fullmatch(r"[a-zA-Z0-9_-]{1,100}", guid) or guid in events or
                    url.scheme != "https" or url.netloc != "media.ccc.de" or
                    not url.path.startswith("/v/") or url.path in urls or url.query or url.fragment):
                raise ValueError((guid, url))
            urls.add(url.path)
            when = (e["date"] or e["release_date"])[:19]
            tags = [s for s in e["tags"] if s and s.lower() != code.lower()]
            events[guid] = ([guid, code, when, e["duration"], e["original_language"],
                             e["title"].strip(), ", ".join(e["persons"]), url.path,
                             e["subtitle"] or "", " ".join(tags)], words(e["description"]))
    if not events:
        raise ValueError("No recordings returned")
    rows = sorted(events.values(), key=lambda row: (row[0][2], row[0][0]), reverse=True)
    metadata = dict(date=date.today().isoformat(), conferences=names, talks=[r[0] for r in rows])
    return metadata, [r[1] for r in rows]


def write_catalog():
    import hashlib
    metadata, terms = build(fetch())
    version = hashlib.sha256(json.dumps([metadata, terms]).encode()).hexdigest()[:16]
    for name, data in [("terms", {"words": terms}), ("catalog", metadata)]:
        data["version"] = version
        js = "window." + name + "Data=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n"
        tmp = ROOT / ".cache" / (name + ".js")
        tmp.write_text(js, encoding="utf-8")
        if tmp.stat().st_size >= 25 * 1024 * 1024:
            raise ValueError(f"{name} exceeds Cloudflare Pages asset limit")
    for name in ("terms.js", "catalog.js"):
        (ROOT / ".cache" / name).replace(ROOT / "public" / name)
    print(len(metadata["talks"]), "recorded events in", len(metadata["conferences"]), "conferences")


if __name__ == "__main__":
    write_catalog()
