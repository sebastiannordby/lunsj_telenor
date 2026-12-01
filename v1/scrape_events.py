"""
Henter arrangementer fra Synergy Fornebu (synergyfornebu.no/arrangementer)
inn i «Skjer på Fornebu» på forsiden.

Siden er laget i Webflow og har ingen kalenderfeed, så skriptet leser
oversikten (lenker til /event/<navn>) og deretter hver arrangementsside for
tittel, dato («1.12.26»), klokkeslett og sted.

Importerte hendelser lagres i events.json med source="synergy" og id
"syn-<navn>". Ved hver kjøring byttes alle kommende Synergy-hendelser ut med
det siden viser nå - manuelle hendelser fra admin røres ikke. Sletter du en
Synergy-hendelse i admin, havner den i events-ignore.json og hentes ikke igjen.

Kjør:  .venv/bin/python scrape_events.py            (lagrer)
       .venv/bin/python scrape_events.py --dry-run  (viser bare hva som ble funnet)
"""
import json
import os
import re
import sys
from datetime import date, datetime
from pathlib import Path
from urllib.parse import urljoin

import requests
from bs4 import BeautifulSoup

import runlog

BASE = "https://www.synergyfornebu.no"
LIST_URL = BASE + "/arrangementer"
ROOT = Path(__file__).resolve().parent
EVENTS_FILE = ROOT / "events.json"
IGNORE_FILE = ROOT / "events-ignore.json"
HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; LunsjmenyFornebu/1.0; +https://lunsj.regrettable.solutions)"}
MAX_EVENTS = 40

DATE_RE = re.compile(r"\b(\d{1,2})\.(\d{1,2})\.(\d{2}|\d{4})\b")
TIME_RE = re.compile(r"\b([01]?\d|2[0-3])[:.]([0-5]\d)\b")
RANGE_RE = re.compile(r"\b([01]?\d|2[0-3])[:.]([0-5]\d)\s*[–\-]\s*([01]?\d|2[0-3])[:.]([0-5]\d)\b")
CATEGORIES = {"social": "🎉", "wellness": "🧘", "talks": "🎤"}
CATEGORY_RE = re.compile(r"\b(social|wellness|talks)\b", re.I)
MONTHS = ["januar", "februar", "mars", "april", "mai", "juni", "juli",
          "august", "september", "oktober", "november", "desember"]
# «Onsdag 9. og torsdag 10. desember», «9.–10. desember», «9. til 11. des»
SPAN_RE = re.compile(r"\b(\d{1,2})\.\s*(?:og|til|[–-])\s*(?:[a-zæøå]+dag\s+)?(\d{1,2})\.\s*(" +
                     "|".join(m[:3] for m in MONTHS) + r")[a-zæøå]*", re.I)


def fetch(url: str) -> str:
    resp = requests.get(url, timeout=20, headers=HEADERS)
    resp.raise_for_status()
    return resp.text


def texts_of(node) -> list[str]:
    """Synlige tekstbiter i rekkefølge, uten skript/stil og tomme linjer."""
    for bad in node.find_all(["script", "style", "noscript", "svg"]):
        bad.decompose()
    return [t.strip() for t in node.stripped_strings if t.strip()]


def list_events(html: str) -> list[dict]:
    """Lenker til arrangementer fra oversikten, med sted og kategori fra kortet."""
    soup = BeautifulSoup(html, "html.parser")
    found, seen = [], set()
    for a in soup.find_all("a", href=True):
        href = a["href"]
        m = re.match(r"^(?:https?://[^/]+)?/event/([a-z0-9][a-z0-9-]*)/?$", href)
        if not m or m.group(1) in seen:
            continue
        seen.add(m.group(1))
        # Kortet er lenken selv eller nærmeste forelder som har tekst nok
        card = a
        for _ in range(4):
            if len(" ".join(texts_of(BeautifulSoup(str(card), "html.parser")))) > 25 or card.parent is None:
                break
            card = card.parent
        parts = texts_of(BeautifulSoup(str(card), "html.parser"))
        cm = CATEGORY_RE.search(" ".join(parts))
        category = cm.group(1).lower() if cm else None
        found.append({"slug": m.group(1), "url": urljoin(BASE, href), "card": parts, "category": category})
    return found[:MAX_EVENTS]


def parse_date(text: str, today: date) -> str | None:
    m = DATE_RE.search(text)
    if not m:
        return None
    d, mo, y = int(m.group(1)), int(m.group(2)), int(m.group(3))
    if y < 100:
        y += 2000
    try:
        return date(y, mo, d).isoformat()
    except ValueError:
        return None


def parse_event(html: str, listed: dict, today: date) -> dict | None:
    soup = BeautifulSoup(html, "html.parser")
    og = soup.find("meta", property="og:title")
    h1 = soup.find("h1")
    title = (og.get("content", "").strip() if og else "") or (h1.get_text(" ", strip=True) if h1 else "")
    title = re.sub(r"\s*[|–-]\s*Synergy.*$", "", title, flags=re.I).strip()
    main = soup.find("main") or soup.body or soup
    parts = texts_of(main)
    text = "\n".join(parts)

    # Datoen står som «1.12.26»; første treff er arrangementets dato
    m = DATE_RE.search(text)
    iso = parse_date(text, today)
    if not title or not iso:
        return None
    # Tidsrommet i beskrivelsen («🕒 11:00 – 15:00») vinner over klokkeslettet
    # i faktaboksen - der står det av og til feil (f.eks. 22:00).
    r = RANGE_RE.search(text)
    if r:
        time = f"{int(r.group(1)):02d}:{r.group(2)}"
        end_time = f"{int(r.group(3)):02d}:{r.group(4)}"
    else:
        after = text[m.end():] if m else text
        t = TIME_RE.search(after)
        time = f"{int(t.group(1)):02d}:{t.group(2)}" if t else ""
        end_time = ""

    # Flere dager: «Onsdag 9. og torsdag 10. desember»
    end = ""
    start = date.fromisoformat(iso)
    for sp in SPAN_RE.finditer(text):
        d1, d2 = int(sp.group(1)), int(sp.group(2))
        mo = next(i for i, mn in enumerate(MONTHS, 1) if mn.startswith(sp.group(3).lower()))
        if d1 == start.day and mo == start.month and d2 > d1:
            try:
                end = date(start.year, mo, d2).isoformat()
            except ValueError:
                pass
            break

    # Sted: «S30», «ML33», «Auditorium, ML33» o.l. fra kortet i oversikten
    place = ""
    for p in listed.get("card", []):
        if re.search(r"\b(S30|S36|ML33|Bygg\s+\w+|Auditori|Treningsrom|torget)\b", p, re.I) and p != title:
            place = re.sub(r"^Synergy\s+(Social|Wellness|Talks),?\s*", "", p).strip(" ,")
            break
    if not place:
        for p in parts:
            if re.search(r"\b(S30|S36|ML33)\b", p) and len(p) <= 60 and p != title:
                place = p
                break

    emoji = CATEGORIES.get(listed.get("category") or "", "📅")
    if re.search(r"\bjul", title, re.I):
        emoji = "🎄"
    return {
        "id": "syn-" + listed["slug"],
        "source": "synergy",
        "title": title[:90],
        "titleEn": "",
        "date": iso,
        "end": end,
        "time": time,
        "endTime": end_time,
        "place": place[:80],
        "desc": "",
        "link": listed["url"],
        "emoji": emoji,
    }


def read_json(path: Path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return default


def main():
    dry = "--dry-run" in sys.argv
    today = date.today()
    listed = list_events(fetch(LIST_URL))
    if not listed:
        sys.exit("Fant ingen arrangementer på synergyfornebu.no/arrangementer - har siden endret seg?")

    ignore = set(read_json(IGNORE_FILE, []))
    events, failed = [], []
    for item in listed:
        if "syn-" + item["slug"] in ignore:
            continue
        try:
            ev = parse_event(fetch(item["url"]), item, today)
        except requests.RequestException as e:
            failed.append(f"{item['slug']} ({e.__class__.__name__})")
            continue
        if not ev:
            failed.append(f"{item['slug']} (fant ikke dato)")
            continue
        if ev["date"] >= today.isoformat():
            events.append(ev)

    for e in events:
        print(f"  {e['date']}{'..' + e['end'] if e['end'] else ''} {e['time'] or '--:--'}{'-' + e['endTime'] if e['endTime'] else ''}  "
              f"{e['emoji']} {e['title']}  [{e['place']}]")
    if failed:
        print("  Hoppet over:", ", ".join(failed))
    if dry:
        return True, f"Tørrkjøring: {len(events)} arrangementer"

    # Bytt ut kommende Synergy-hendelser, behold alt annet (manuelle + gamle)
    current = read_json(EVENTS_FILE, [])
    keep = [e for e in current if e.get("source") != "synergy" or (e.get("end") or e["date"]) < today.isoformat()]
    stamp = datetime.now().astimezone().isoformat(timespec="seconds")
    merged = keep + [{**e, "created": stamp} for e in events]
    merged.sort(key=lambda e: (e["date"], e.get("time") or ""))
    tmp = EVENTS_FILE.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(merged, ensure_ascii=False, indent=1), encoding="utf-8")
    os.replace(tmp, EVENTS_FILE)
    summary = f"Synergy: {len(events)} arrangementer" + (f", hoppet over {len(failed)}" if failed else "")
    return (not failed), summary


if __name__ == "__main__":
    runlog.run("scrape_events.py", main)
