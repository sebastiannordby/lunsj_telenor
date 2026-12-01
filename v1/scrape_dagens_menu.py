"""
Parser for "DAGENS MENY"-widgetene.

Skriver outputs/menus_no.txt, menus_en.txt, menus_al.txt i formatet
parse_daily() i build_menu_json.py forventer. Kun menus_al beholder
allergen-informasjon (som ord, ikke tall).

Sett DEBUG=1 som miljovariabel for aa printe alle raa tekstlinjer per
kantine - nyttig hvis en side har uventet struktur.
"""

import json
import os
import re
from pathlib import Path

import requests
from bs4 import BeautifulSoup

import allergen_store
import runlog

DEBUG = os.environ.get("DEBUG") == "1"

OUTPUT_DIR = Path("outputs")
MENYER_DIR = Path("Menyer")

# Bakern har samme meny hele uka, men legger den ut som dagsmeny. Hentes den,
# skrives den også som fast ukesmeny (Norsk/Engelsk-format), så alle ukedager
# på nettsiden og i boten viser den. Feiler hentingen, beholdes forrige fil.
STATIC_WEEK_FILES = {"Bakern": "bakern.txt"}
RAW_HTML_DIR = Path("raw_html")
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
RAW_HTML_DIR.mkdir(parents=True, exist_ok=True)

# Middag hentes KUN fra ukesmenyen (scrape_ukens_menu.py). Dagsmeny-widgeten
# for middag henger igjen med forrige dags rett og ville overstyrt riktig meny.
CANTEENS = {
    "Kantine M": {
        "url": "https://widget.inisign.com/Widget/Customers/Customer.aspx?token=4a0457f8-dbfa-4783-8ebe-b5ee0486843f&scaleToFit=true",
        "opening_hours": "10:30 - 14:00",
        "building": "M, 2. etasje",
    },
    "Fresh 4 You": {
        "url": "https://widget.inisign.com/Widget/Customers/Customer.aspx?token=aa1358ee-d30e-4289-a630-892cd1210857&scaleToFit=true",
        "opening_hours": "10:30 - 14:00",
        "building": "C/D",
    },
    # Bakern gikk i nov. 2026 over fra ukesmeny som bilde til vanlig dagsmeny-side
    "Bakern": {
        "url": "https://widget.inisign.com/Widget/Customers/Customer.aspx?token=e7420bcd-79cf-4268-abb6-08ccca3a7e89&scaleToFit=true",
        "opening_hours": "10:30 - 14:00",
        "building": "C",
    },
    # Cafe M (nov. 2026): kafé med et lite lunsjtilbud, ikke en full kantine
    "Cafe M": {
        "url": "https://widget.inisign.com/Widget/Customers/Customer.aspx?token=44f3e542-f212-4042-b9e2-d450bd84d31c&scaleToFit=true",
        "opening_hours": "08:30 - 15:30",
        "building": "M",
    },
}

ALLERGEN_MAP = {
    1: "Egg", 2: "Fish", 3: "Gluten", 4: "Milk", 5: "Nuts", 6: "Peanuts",
    7: "Celery", 8: "Mustard", 9: "Sesame seed", 10: "Shellfish",
    11: "Soy", 12: "Sulfites", 13: "Molluscs", 14: "Lupine",
}

# Overskrifter som bytter sprak. Bredt nok til aa dekke bade lunsj og middag.
NO_HEADER_RE = re.compile(r"^dagens\s+(lunsj|lunch|middag|meny|rett)", re.IGNORECASE)
EN_HEADER_RE = re.compile(r"^today'?s\s+(lunch|dinner|menu|meal)", re.IGNORECASE)

# "Allergener: 3,4" ELLER "Allergener:" uten tall
ALLERGEN_LINE_RE = re.compile(r"^(?:allergener|allergens)\s*:?\s*(?P<codes>[\d,\s]*)$", re.IGNORECASE)

# Allergener skrevet med ord: "Allergener: Gluten, melk" / "Allergens: Milk".
# Bakern skriver dem slik (des. 2026). Navn -> kode (samme 1-14 som tabellen).
ALLERGEN_WORDS = {
    1: ["egg"],
    2: ["fisk", "fish"],
    3: ["gluten", "hvete", "wheat", "bygg", "barley", "rug", "rye", "havre", "oats", "spelt"],
    4: ["melk", "milk", "laktose", "lactose", "melkeprotein"],
    5: ["nøtter", "notter", "nøtt", "nuts", "nut", "tree nuts", "mandler", "almonds", "hasselnøtter", "valnøtter"],
    6: ["peanøtter", "peanøtt", "peanotter", "peanuts", "peanut"],
    7: ["selleri", "celery"],
    8: ["sennep", "mustard"],
    9: ["sesam", "sesamfrø", "sesamfro", "sesame", "sesame seed", "sesame seeds"],
    10: ["skalldyr", "krepsdyr", "shellfish", "crustaceans"],
    11: ["soya", "soja", "soy", "soybeans"],
    12: ["sulfitt", "sulfitter", "sulfites", "sulphites", "svoveldioksid"],
    13: ["bløtdyr", "blotdyr", "molluscs", "mollusks"],
    14: ["lupin", "lupine", "lupiner"],
}
WORD_TO_CODE = {w: c for c, ws in ALLERGEN_WORDS.items() for w in ws}
ALLERGEN_PREFIX_RE = re.compile(r"^(?:allergener|allergens|allergen)\b\s*:?\s*(?P<rest>.*)$", re.IGNORECASE)


def parse_allergen_list(text: str) -> tuple[list[int], bool]:
    """Tall og/eller allergennavn -> (koder, alt_gjenkjent).
    "Gluten, melk" -> ([3, 4], True), "3,4" -> ([3, 4], True)."""
    tokens = [t.strip(" .()").lower() for t in re.split(r",|/|;|&|\bog\b|\band\b", text)]
    tokens = [t for t in tokens if t]
    codes, known = [], True
    for t in tokens:
        if t.isdigit() and 1 <= int(t) <= 14:
            codes.append(int(t))
        elif t in WORD_TO_CODE:
            codes.append(WORD_TO_CODE[t])
        elif t.rstrip("s") in WORD_TO_CODE:
            codes.append(WORD_TO_CODE[t.rstrip("s")])
        else:
            known = False
    return sorted(set(codes)), known and bool(tokens)


# Allergen-forklaringstabellen ligger nederst, og hver celle er sin egen
# tekstnode ("1", "Egg", "5", "Notter/Nuts", ...). Forste bare tall 1-14
# markerer at vi er inne i tabellen - alt etter det ignoreres.
BARE_NUMBER_RE = re.compile(r"^(1[0-4]|[1-9])$")


def split_trailing_codes(text: str) -> tuple[str, list[int]]:
    """Skiller allergentall fra rettnavn. Handterer '(1,3)', ' 3,4' og 'mozzarella4'."""
    m = re.search(r"\s*\(\s*(\d{1,2}(?:\s*,\s*\d{1,2})*)\s*\)\s*$", text)
    if m:
        # I parentes er det trygt å anta allergenkoder. Et tall over 14 er
        # da som regel et manglende komma: "(79,11)" -> 7, 9, 11.
        codes = []
        for c in re.findall(r"\d+", m.group(1)):
            n = int(c)
            codes += [n] if 1 <= n <= 14 else [int(x) for x in c if x != "0"]
        if codes and all(1 <= c <= 14 for c in codes):
            return split_inline_codes(text[:m.start()].strip(), codes)
        m = None
    if not m:
        m = re.search(r"\s*(\d{1,2}(?:\s*,\s*\d{1,2})*)\s*$", text)
    if m:
        codes = [int(c) for c in re.findall(r"\d+", m.group(1))]
        if codes and all(1 <= c <= 14 for c in codes):
            return split_inline_codes(text[:m.start()].strip(), codes)
    return split_inline_codes(text.strip(), [])


# Kjøkkenet skriver av og til kodene inni teksten, limt til neste ord:
# "råkost og 2,4potet". Bare lister med komma tas, så "2 egg" får stå.
INLINE_CODES_RE = re.compile(r"(?<![\d,])(\d{1,2}(?:,\d{1,2})+)(?=[A-Za-zÆØÅæøå])")


def split_inline_codes(text: str, codes: list[int]) -> tuple[str, list[int]]:
    found = []
    def take(m):
        nums = [int(c) for c in m.group(1).split(",")]
        if all(1 <= c <= 14 for c in nums):
            found.extend(nums)
            return ""
        return m.group(0)
    cleaned = re.sub(r"\s{2,}", " ", INLINE_CODES_RE.sub(take, text)).strip()
    merged = sorted(set(codes) | set(found)) if found else codes
    return cleaned, merged


def fetch_html(url: str) -> str | None:
    try:
        resp = requests.get(url, timeout=20, headers={"User-Agent": "Mozilla/5.0 (compatible; LunchMenuBot/2.0)"})
        resp.raise_for_status()
        return resp.text
    except requests.exceptions.RequestException as e:
        print(f"  Feil ved henting: {e}")
        return None


def extract_leaf_texts(soup: BeautifulSoup) -> list[str]:
    for tag in soup.find_all(["script", "style", "noscript", "img", "svg"]):
        tag.decompose()
    # Allergentall ligger av og til i egen <sup>/<sub>/<small> ("grønnsaker<sup>3</sup>").
    # Da blir retten ikke et blad-element, og det løse "3" ser ut som starten
    # på allergentabellen. Pakk dem ut så tallet havner sammen med retten.
    for tag in soup.find_all(["sup", "sub", "small"]):
        tag.unwrap()
    soup.smooth()

    texts, seen = [], set()
    for el in soup.find_all(True):
        if any(c.get_text(strip=True) for c in el.find_all(True, recursive=False)):
            continue
        text = re.sub(r"\s+", " ", el.get_text(" ", strip=True)).strip()
        if not text or id(el) in seen:
            continue
        seen.add(id(el))
        texts.append(text)

    if len(texts) < 3:
        raw = soup.get_text("\n", strip=True)
        texts = [line.strip() for line in raw.split("\n") if line.strip()]
    return texts


def parse_dagens(html: str) -> dict[str, list[tuple[str, list[int]]]]:
    """Returnerer {"no": [(navn, [koder]), ...], "en": [...]}."""
    soup = BeautifulSoup(html, "html.parser")
    texts = extract_leaf_texts(soup)

    if DEBUG:
        print("  -- raa tekstlinjer --")
        for t in texts:
            print(f"     {t!r}")

    result = {"no": [], "en": []}
    current_lang = None
    in_legend = False
    pending_allergens = False

    for text in texts:
        if BARE_NUMBER_RE.match(text):
            in_legend = True          # allergen-tabellen har startet
            continue
        if in_legend:
            continue

        if NO_HEADER_RE.match(text):
            current_lang = "no"
            continue
        if EN_HEADER_RE.match(text):
            current_lang = "en"
            continue
        if current_lang is None:
            continue

        # "Allergener: 3,4" / "Allergener: Gluten, melk" hører til retten over.
        # Står "Allergener:" alene, kan navnene komme i neste tekstnode.
        m = ALLERGEN_PREFIX_RE.match(text)
        if m:
            codes, _ = parse_allergen_list(m.group("rest"))
            if len(codes) > 6:
                codes = []  # en hel liste er forklaringen, ikke en rett
            if codes and result[current_lang]:
                name, old = result[current_lang][-1]
                result[current_lang][-1] = (name, sorted(set(old) | set(codes)))
            pending_allergens = not m.group("rest").strip()
            continue
        if pending_allergens:
            pending_allergens = False
            codes, all_known = parse_allergen_list(text)
            if all_known and result[current_lang]:
                name, old = result[current_lang][-1]
                result[current_lang][-1] = (name, sorted(set(old) | set(codes)))
                continue

        name, codes = split_trailing_codes(text)
        if len(name) < 2:
            continue
        result[current_lang].append((name, codes))

    return result


def format_block(canteen: str, info: dict, dishes: list[tuple[str, list[int]]], lang: str, allergen_names: bool) -> str:
    label = "Bygg" if lang == "no" else "Building"
    lines = [f"{canteen} ({info['opening_hours']}) - {label}: {info['building']}"]
    if not dishes:
        lines.append("Ingen meny" if lang == "no" else "No menu")
    else:
        for name, codes in dishes:
            if allergen_names and codes:
                allergens = ", ".join(ALLERGEN_MAP[c] for c in codes if c in ALLERGEN_MAP)
                lines.append(f"- {name} ({allergens})")
            else:
                lines.append(f"- {name}")
    return "\n".join(lines)


def write_static_week(canteen: str, parsed: dict) -> None:
    filename = STATIC_WEEK_FILES.get(canteen)
    if not filename or not parsed["no"]:
        return
    no = [name for name, _ in parsed["no"]]
    en = [name for name, _ in parsed["en"]] or no
    text = "Norsk\n" + "\n".join(f"- {n}" for n in no) + "\n\nEngelsk\n" + "\n".join(f"- {n}" for n in en) + "\n"
    MENYER_DIR.mkdir(parents=True, exist_ok=True)
    path = MENYER_DIR / filename
    tmp = path.with_suffix(".txt.tmp")
    tmp.write_text(text, encoding="utf-8")
    os.replace(tmp, path)
    allergen_store.update(MENYER_DIR / "allergener.json", {
        filename: {"static": {lang: [[n, c] for n, c in parsed[lang]] for lang in ("no", "en")}}
    })
    print(f"  Skrev {path} (samme meny hele uka)")


def main():
    no_blocks, en_blocks, al_blocks = [], [], []
    summary, failed = [], []
    allergens = {}

    for canteen, info in CANTEENS.items():
        print(f"Behandler: {canteen}")
        html = fetch_html(info["url"])

        raw_path = RAW_HTML_DIR / f"{canteen.replace(' ', '_').replace('/', '_').lower()}_dagens.html"
        raw_path.write_text(html or "", encoding="utf-8")

        parsed = parse_dagens(html) if html else {"no": [], "en": []}
        print(f"  {len(parsed['no'])} retter (no), {len(parsed['en'])} retter (en)")
        write_static_week(canteen, parsed)
        summary.append(f"{canteen}: {len(parsed['no'])}" if html else f"{canteen}: henting feilet")
        if not html:
            failed.append(canteen)

        allergens[canteen] = {lang: [[n, c] for n, c in parsed[lang]] for lang in ("no", "en")}
        no_blocks.append(format_block(canteen, info, parsed["no"], "no", allergen_names=False))
        en_blocks.append(format_block(canteen, info, parsed["en"], "en", allergen_names=False))
        al_blocks.append(format_block(canteen, info, parsed["en"], "en", allergen_names=True))

    (OUTPUT_DIR / "menus_no.txt").write_text("\n\n".join(no_blocks) + "\n", encoding="utf-8")
    (OUTPUT_DIR / "menus_en.txt").write_text("\n\n".join(en_blocks) + "\n", encoding="utf-8")
    (OUTPUT_DIR / "menus_al.txt").write_text("\n\n".join(al_blocks) + "\n", encoding="utf-8")
    # Hele fila skrives på nytt hver gang - dagsmenyen gjelder bare i dag
    tmp = OUTPUT_DIR / "allergener.json.tmp"
    tmp.write_text(json.dumps(allergens, ensure_ascii=False, indent=1), encoding="utf-8")
    os.replace(tmp, OUTPUT_DIR / "allergener.json")
    print("Skrev outputs/menus_no.txt, menus_en.txt, menus_al.txt, allergener.json")
    return (not failed, ", ".join(summary))


if __name__ == "__main__":
    runlog.run("scrape_dagens_menu.py", main)
