# 🍽️ Lunsjmeny Fornebu

Dagens meny for kantinene, bakeriet og kafeene på Telenor Fornebu – samlet på ett sted.

**→ https://lunsj.regrettable.solutions/**

Siden henter menyene automatisk fra kjøkkenets egne visningsskjermer (inisign), og viser dem på norsk og engelsk med allergener, åpningstider og kart. Den samme dataen brukes av Webex-boten [Lunchbot](https://github.com/marbraa/Webexbot-TN-FBU), som poster menyen hver morgen.

---

## Innhold

- [Funksjoner](#funksjoner)
- [Slik henger det sammen](#slik-henger-det-sammen)
- [Kom i gang lokalt](#kom-i-gang-lokalt)
- [Konfigurasjon (.env)](#konfigurasjon-env)
- [Drift](#drift)
- [Admin](#admin)
- [Tester](#tester)
- [Filer og mapper](#filer-og-mapper)

---

## Funksjoner

**For alle**
- Dagens og ukens meny for Fresh 4 You, Kantine M, Cafe M og Bakern – med middag fra Fresh 4 You
- Allergener, og filter for allergener man vil unngå
- Kart over kantiner og kafeer, med hvilke som er åpne nå
- **Grupper** – lag en lunsjgruppe, stem på kantine, eller finn lunsjpartner på et tidspunkt. Valgfri Teams-chat for gruppa
- **Skjer på Fornebu** – arrangementer fra Synergy og manuelle innslag, vises bare den uka de skjer
- Søk i menyene, push-varsel om dagens meny og favorittretter
- Sesongpynt og vær fra Fornebu (snø, regn, sol) – kan skrus av hver for seg
- Kan installeres som app (PWA), fungerer på mobil, sammenleggbare telefoner og PC
- Innspill med 👍 / 👎 (👎 krever en begrunnelse)

**For admin** (`/admin`)
- Statistikk per dag for sidevisninger, funksjoner og Webex-boten
- Manuell overstyring av menyer, banner, dagens tips og morgenmeldingen i Webex
- Arrangementer, grupper og innstillinger for «Spis sammen»
- Kjøringsoversikt, helsesjekk og sikkerhetskopier

## Slik henger det sammen

```
 inisign-skjermene (kjøkkenet)            Synergy (arrangementer)
            │                                       │
            ▼                                       ▼
 scrape_dagens_menu.py / scrape_ukens_menu.py   scrape_events.py
            │                                       │
            ▼                                       ▼
   Menyer/*.txt ──► build_menu_json.py ──► menu.json   events.json
                                              │
                                              ▼
                        Express-server (index.js) ──► nettsiden + /admin
                                              │
                                              ▼
                              Lunchbot (Webex) via /api/*
```

- **Python** henter og tolker menyene. **Node/Express** serverer siden, API-et og admin.
- Serveren kjører selv været (MET), Synergy-importen, helsesjekk, backup og push-varsler – ingen egen cron trengs for dette.
- Menyskriptene kjøres av cron/systemd (se [Drift](#drift)), eller manuelt fra admin.

## Kom i gang lokalt

Krever Node 20+ og Python 3.11+.

```bash
git clone https://github.com/sebastiannordby/lunsj_telenor.git
cd lunsj_telenor/v1

# Python
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt

# Node
npm install

# Hent menyer og bygg menu.json
.venv/bin/python scrape_dagens_menu.py
.venv/bin/python scrape_ukens_menu.py
.venv/bin/python build_menu_json.py

# Start serveren
cp .env.example .env    # og fyll inn verdier, se under
node index.js           # → http://localhost:3000
```

## Konfigurasjon (.env)

Alle verdier er valgfrie med mindre annet står. `.env` og `vapid.json` skal **aldri** inn i git.

| Variabel | Hva den gjør |
|---|---|
| `PORT` | Port for serveren (standard 3000) |
| `ADMIN_PASSWORD` | **Påkrevd** for å logge inn på `/admin` |
| `PYTHON_BIN` | Python som kjører skriptene (f.eks. `.venv/bin/python`) |
| `ALLOWED_ORIGIN` | Tillatt origin for skrivende API-kall |
| `CONTACT_EMAIL` | Kontaktadresse i «Om siden». Uten den skjules kontaktknappene |
| `BOT_EMAIL` | Lunchbot sin adresse. Når satt, går «Bli med i Webex-gruppen» til boten |
| `AUTHOR_NAME` | Navnet som vises i «Om siden» |
| `VOTE_SECRET` | Hemmelighet for stemme-cookies |
| `VAPID_PUBLIC` / `VAPID_PRIVATE` / `VAPID_SUBJECT` | Nøkler for push-varsler (lages automatisk i `vapid.json` om de mangler) |
| `NTFY_URL`, `NTFY_UP`, `NTFY_DOWN`, `NTFY_TEXT`, `NTFY_ALERT` | Varsler til [ntfy](https://ntfy.sh) for innspill og driftsproblemer. `NTFY_ALERT=off` skrur av driftsvarsler |
| `BACKUP_DIR` / `BACKUP_KEEP_DAYS` | Hvor og hvor lenge daglige sikkerhetskopier lagres |

## Drift

Siden kjører som en systemd-tjeneste bak Cloudflare. Menyskriptene kjøres av cron, for eksempel:

```cron
# Dagens meny hvert 10. minutt på hverdager 06–14, og bygg menu.json
*/10 6-14 * * 1-5  cd /sti/til/v1 && .venv/bin/python scrape_dagens_menu.py && .venv/bin/python build_menu_json.py
# Ukesmenyer og middag hver morgen
5 6 * * 1-5        cd /sti/til/v1 && .venv/bin/python scrape_ukens_menu.py && .venv/bin/python build_menu_json.py
```

- Hver kjøring logges via `runlog.py`, og vises under **Admin → Drift** med status og varighet.
- Helsesjekken varsler (ntfy) hvis `menu.json` blir gammel eller et sted mangler meny på en hverdag.
- Data som ikke ligger i git (statistikk, grupper, arrangementer, innspill m.m.) tas med i den daglige sikkerhetskopien.

**Oppdatering**
```bash
git pull
npm install
sudo systemctl restart <tjenestenavn>
```
Endringer i `public/` krever bare at siden lastes på nytt.

## Admin

Gå til `/admin` og logg inn med `ADMIN_PASSWORD`. Fanene:

- **Oversikt** – status akkurat nå, og innspill fra brukerne (👍 / 👎 med tekst)
- **Statistikk** – i dag, i går, 7/30/90 dager, med søyler per dag for hver funksjon og for Webex-boten. Bryter for å vise stemming på forsiden
- **Menyer** – hent menyene på nytt, eller skriv dagens meny manuelt
- **Forside** – banner, dagens tips og sesongpynt
- **Fellesskap** – arrangementer (manuelle og fra Synergy), dagens grupper og maks størrelse på tilfeldige lunsjgrupper
- **Drift** – planlagte kjøringer, helsesjekk og rå HTML fra inisign for feilsøking

## Tester

Skraperne testes mot lagrede HTML-kopier av ekte menyskjermer:

```bash
cd v1/tests
python3 -m pytest -q
```

Nye tilfeller legges i `tests/fixtures/` med forventet resultat i `expected.json`.

Synergy-henteren kan prøvekjøres uten å lagre noe:

```bash
.venv/bin/python scrape_events.py --dry-run
```

## Filer og mapper

```
v1/
├── index.js                 Express-server: sider, API, admin, bakgrunnsjobber
├── public/                  Frontend (index.html, app.js, styles.css, admin.*, sw.js)
├── scrape_dagens_menu.py    Dagens meny fra inisign
├── scrape_ukens_menu.py     Ukesmenyer og middag fra inisign
├── build_menu_json.py       Samler .txt-filene til menu.json
├── scrape_events.py         Arrangementer fra synergyfornebu.no
├── allergen_store.py        Allergen-koder og -navn
├── lunsj_gjovik.py          Menyen på Gjøvik
├── runlog.py                Logger kjøringer til admin
├── Menyer/                  Tolket meny som tekst (generert)
├── tests/                   Tester og HTML-fixtures
└── requirements.txt
```

Genererte filer og runtime-data (`menu.json`, `stats.json`, `groups.json`, `events.json`, `feedback.json`, `weather.json`, `community.json`, `vapid.json` m.fl.) ligger i `.gitignore`.

---

Laget av og for folk på Fornebu. Innspill tas imot direkte på siden (💡-knappen nede til høyre).
