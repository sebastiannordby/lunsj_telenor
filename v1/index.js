// index.js
//
// Ny side på  /      (public/index.html + app.js + styles.css)
//
import express from 'express';
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs/promises';
import { fileURLToPath } from 'url';
import { randomUUID, createHmac, createHash, timingSafeEqual } from 'crypto';
import { existsSync, readFileSync } from 'fs';

// web-push er valgfri: mangler pakken, skrus pushvarsler bare av.
let webpush = null;
try {
  webpush = (await import('web-push')).default;
} catch {
  console.log('web-push er ikke installert - pushvarsler er av (npm install web-push).');
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Leser v1/.env (NAVN=verdi per linje) hvis den finnes. Verdier som allerede
// er satt i miljøet (f.eks. i systemd-uniten) vinner over fila.
function loadDotEnv(file) {
  let text;
  try { text = readFileSync(file, 'utf-8'); } catch { return; }
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const m = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!m) continue;
    let value = m[2].trim();
    if (/^(["']).*\1$/.test(value)) value = value.slice(1, -1);
    else value = value.replace(/\s+#.*$/, '');
    if (process.env[m[1]] === undefined) process.env[m[1]] = value;
  }
}
loadDotEnv(path.join(__dirname, '.env'));

const app = express();
const port = process.env.PORT || 3000;

// Kontaktadresse i «Om siden» (Webex og e-post) og for pushvarsler.
// Sett CONTACT_EMAIL i .env. Uten den skjules kontaktknappene.
const CONTACT_EMAIL = (process.env.CONTACT_EMAIL || '').trim();
// Lunchbot sin adresse (f.eks. lunchbot@webex.bot). Når den er satt, går knappen
// «Bli med i Webex-gruppen» til boten, som legger folk inn selv når de skriver «bli med».
const BOT_EMAIL = (process.env.BOT_EMAIL || '').trim();
// Navnet i «Laget av» under «Om siden». Uten det står det «en kollega på Fornebu».
const AUTHOR_NAME = (process.env.AUTHOR_NAME || '').trim();
const escAttr = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const MENU_JSON = path.join(__dirname, 'public', 'menu.json');
const STATE_FILE = path.join(__dirname, 'state.json');
const BANNER_FILE = path.join(__dirname, 'banner.json');
const OVERRIDES_FILE = path.join(__dirname, 'overrides.json');
const STATUS_FILE = path.join(__dirname, 'last-run.json');
const PREVIEW_JSON = path.join(__dirname, 'menu.preview.json');
const MENU_DIR = path.join(__dirname, 'Menyer');
const RAW_DIR = path.join(__dirname, 'raw_html');

// Steder som bare har ukesmeny (ingen dagsmeny-widget å skrape). For dem er
// "ukesmeny" riktig kilde, ikke et faresignal.
// Bakern har hatt dagsmeny siden nov. 2026, så bare middagen står her.
const WEEKLY_SOURCE = new Set(['dinner']);
const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri'];

// Kantiner som kan overstyres manuelt fra /admin (nødmodus)
const OVERRIDE_PLACES = ['m', 'fresh4you', 'bakern', 'cafem', 'dinner'];

// Admin-passord. Sett ADMIN_PASSWORD i miljøet (systemd-unit eller .env);
// uten det genereres et engangspassord som skrives til loggen ved oppstart.
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD
  || randomUUID().slice(0, 8);
if (!process.env.ADMIN_PASSWORD) {
  console.log(`\n  ADMIN_PASSWORD er ikke satt - bruker midlertidig passord: ${ADMIN_PASSWORD}\n`);
}

// ntfy-topics - sett som miljøvariabler i produksjon
const NTFY_UP = process.env.NTFY_UP || 'mb-lunsjfbu-lunsjmeny-fornebu-bra';
const NTFY_DOWN = process.env.NTFY_DOWN || 'mb-lunsjfbu-lunsjmeny-fornebu-darlig';
const NTFY_TEXT = process.env.NTFY_TEXT || 'mb-lunsjfbu-lunsjmeny-fornebu-tekst';
// Driftsvarsler (meny mangler, cron står stille). Sett NTFY_ALERT=off for å skru av.
const NTFY_ALERT = process.env.NTFY_ALERT || 'mb-lunsjfbu-lunsjmeny-fornebu-varsel';
const NTFY_URL = process.env.NTFY_URL || 'https://ntfy.sh';

const VOTE_PLACES = new Set(['m', 'fresh4you', 'bakern', 'cafem']);

const VOTE_LABELS = { m: 'M', fresh4you: 'Fresh4You', bakern: 'Bakern', cafem: 'Cafe M' };

// Bot-brems: en klient som ikke tar imot cookien kan ellers poste stemmer i
// det uendelige. Vi teller forsøk per IP per dag i minnet (nullstilles ved
// omstart, som er greit - stemmene nullstilles hver midnatt likevel).
const VOTE_LIMIT_PER_IP = 15;
const voteHits = new Map(); // ip -> { date, n }

function clientIp(req) {
  return (req.headers['x-forwarded-for'] || '').split(',')[0].trim()
    || req.socket.remoteAddress || '?';
}

// Delt kontornett gir én utgående IP for mange folk, så nøkkelen er IP +
// nettleser. Ikke vanntett, men treffer bedre enn IP alene.
function clientKey(req) {
  return clientIp(req) + '|' + String(req.headers['user-agent'] || '').slice(0, 120);
}

function voteRateExceeded(req) {
  const key = clientKey(req);
  const today = todayKey();
  const hit = voteHits.get(key);
  if (!hit || hit.date !== today) {
    voteHits.set(key, { date: today, n: 1 });
    return false;
  }
  hit.n += 1;
  return hit.n > VOTE_LIMIT_PER_IP;
}

// -------------------------------------------------------- stemmesesjon
//
// /api/vote godtok tidligere en naken POST. Nå må klienten først hente
// /api/traffic (som siden alltid gjør ved lasting), som setter en signert
// lunsjsess-cookie. En bot må dermed gjøre to kall i riktig rekkefølge OG ta
// imot cookies. I tillegg må det gå minst SESSION_MIN_AGE_MS fra sesjonen ble
// utstedt til første stemme - gratis for mennesker, i veien for skript.

const VOTE_SECRET = process.env.VOTE_SECRET || randomUUID();
const VOTE_SESSION_MS = 12 * 60 * 60 * 1000;
const SESSION_MIN_AGE_MS = 2000;

// Hvilke Origin/Referer vi godtar. Sett ALLOWED_ORIGIN i produksjon
// (komma-separert hvis flere), ellers godtas alt for lokal utvikling.
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGIN || '')
  .split(',').map(s => s.trim()).filter(Boolean);

function sign(value) {
  return createHmac('sha256', VOTE_SECRET).update(value).digest('hex').slice(0, 32);
}

function newVoteSession() {
  const payload = `${Date.now()}.${randomUUID().replace(/-/g, '').slice(0, 12)}`;
  return `${payload}.${sign(payload)}`;
}

/** Returnerer alder i ms hvis cookien er ekte og fersk, ellers null. */
function voteSessionAge(req) {
  const raw = req.headers.cookie?.match(/lunsjsess=([\w.]+)/)?.[1];
  if (!raw) return null;
  const parts = raw.split('.');
  if (parts.length !== 3) return null;
  const payload = `${parts[0]}.${parts[1]}`;
  const want = Buffer.from(sign(payload));
  const got = Buffer.from(parts[2]);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  const age = Date.now() - Number(parts[0]);
  if (!Number.isFinite(age) || age < 0 || age > VOTE_SESSION_MS) return null;
  return age;
}

function originAllowed(req) {
  if (!ALLOWED_ORIGINS.length) return true;
  const src = req.headers.origin || req.headers.referer || '';
  if (!src) return false; // nettlesere sender alltid en av dem på POST
  return ALLOWED_ORIGINS.some(o => src === o || src.startsWith(o + '/'));
}

// --------------------------------------------------------- stemmelogg
//
// Hver stemme logges med hashet klientnøkkel, så admin kan se HVORDAN juksingen
// skjer (én maskin eller mange?) og fjerne én synder presist i stedet for å
// nullstille alt. Logg og sperreliste ligger i state.json og forsvinner ved
// midnatt sammen med stemmene.

const VOTE_LOG_MAX = 600;
const BURST_WINDOW_MS = 60 * 1000;
const BURST_LIMIT = 25;
let burstNotifiedAt = 0;

function hashKey(key) {
  return createHash('sha256').update(VOTE_SECRET + key).digest('hex').slice(0, 10);
}

async function notifyBurst(count) {
  if (Date.now() - burstNotifiedAt < 30 * 60 * 1000) return;
  burstNotifiedAt = Date.now();
  try {
    await fetch(`https://ntfy.sh/${encodeURIComponent(NTFY_DOWN)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        Title: 'Mistenkelig avstemming',
        Tags: 'warning'
      },
      body: `${count} stemmer siste minutt pa lunsjmeny-siden. Sjekk /admin.`
    });
  } catch (e) {
    console.error('ntfy-varsel feilet:', e);
  }
}

app.use(express.json({ limit: '64kb' }));

// ---------------------------------------------------------------- cache
//
// index.html caches aldri, og app.js/styles.css får en ?v= som følger filenes
// endringstidspunkt. Da henter nettleseren nye filer så snart du deployer,
// uten at noen må tømme cache - og uten at du bumper versjonsnummer manuelt.

const PUBLIC_DIR = path.join(__dirname, 'public');

async function assetStamp() {
  const files = ['app.js', 'admin.js', 'styles.css', 'fornebu-kart.png'];
  const stamps = await Promise.all(files.map(async f => {
    try {
      return (await fs.stat(path.join(PUBLIC_DIR, f))).mtimeMs;
    } catch {
      return 0;
    }
  }));
  return Math.max(...stamps).toString(36);
}

async function sendPage(res, file, script) {
  const [html, v, season, wx, theme] = await Promise.all([
    fs.readFile(path.join(PUBLIC_DIR, file), 'utf-8'),
    assetStamp(),
    file === 'index.html' ? currentSeason() : null,
    file === 'index.html' ? weatherKind().catch(() => null) : null,
    file === 'index.html' ? readTheme() : null
  ]);
  // Sesongen styrer pynten, været hva som faller (snø, regn) eller om sola
  // skinner. Brukeren kan skru av hver for seg; «Av» i admin skrur av begge.
  const showWx = wx && theme?.mode !== 'off';
  const htmlAttrs = (season ? ` data-season="${season}"` : '') + (showWx ? ` data-weather="${wx}"` : '');
  res.set('Cache-Control', 'no-cache, must-revalidate');
  res.type('text/html; charset=utf-8').send(
    html
      // Kontaktadresse fra .env (CONTACT_EMAIL) - se «Om siden»
      .replaceAll('__CONTACT_EMAIL__', encodeURIComponent(CONTACT_EMAIL).replace(/%40/g, '@'))
      .replace('__JOIN_EMAIL__', encodeURIComponent(BOT_EMAIL || CONTACT_EMAIL).replace(/%40/g, '@'))
      .replace('__JOIN_MODE__', BOT_EMAIL ? 'bot' : 'contact')
      .replace('__AUTHOR_NAME__', escAttr(AUTHOR_NAME))
      // Sesongtema på forsiden - satt før første opptegning, ingen blink
      .replace('<html lang="no">', `<html lang="no"${htmlAttrs}>`)
      // Godtar både "/styles.css" og "styles.css" - forhåndsvisning bruker
      // relative stier, serveren bryr seg ikke, men stemplet må treffe begge.
      .replace(/href="\/?styles\.css"/, `href="styles.css?v=${v}"`)
      .replace(new RegExp(`src="/?${script.replace('.', '\\.')}"`), `src="${script}?v=${v}"`)
  );
}

async function sendIndex(res) {
  return sendPage(res, 'index.html', 'app.js');
}

app.get('/', async (req, res, next) => {
  try {
    await sendIndex(res);
  } catch (e) {
    next(e);
  }
});

// ---------------------------------------------------------------- python

//
// Ubuntu 24.04 blokkerer globale pip-pakker, så vi bruker prosjektets venv.
// Rekkefølge: PYTHON_BIN fra miljøet → .venv i prosjektet → system-python3.
const PYTHON_BIN = process.env.PYTHON_BIN
  || (existsSync(path.join(__dirname, '.venv', 'bin', 'python'))
    ? path.join(__dirname, '.venv', 'bin', 'python')
    : 'python3');

console.log(`Bruker Python: ${PYTHON_BIN}`);

function runPython(args, { timeout = 120000, trigger = 'admin' } = {}) {
  return new Promise((resolve, reject) => {
    const python = spawn(PYTHON_BIN, args, {
      cwd: __dirname,
      env: { ...process.env, LUNSJ_TRIGGER: trigger }   // runlog.py skiller admin, server og cron
    });
    let out = '';
    let err = '';
    const timer = setTimeout(() => {
      python.kill('SIGKILL');
      reject(new Error(`Python-script tok over ${timeout / 1000}s: ${args[0]}`));
    }, timeout);
    python.stdout.on('data', d => (out += d.toString('utf-8')));
    python.stderr.on('data', d => (err += d.toString('utf-8')));
    python.on('error', e => {
      clearTimeout(timer);
      reject(new Error(`Klarte ikke starte ${PYTHON_BIN}: ${e.message}`));
    });
    python.on('close', code => {
      clearTimeout(timer);
      if (code !== 0) return reject(new Error(err || `Python exit ${code}`));
      resolve(out);
    });
  });
}

async function rebuildJson() {
  return runPython(['build_menu_json.py', '--out', MENU_JSON]);
}

// ---------------------------------------------------------------- state

// Norsk lokaltid, ikke UTC - ellers nullstilles stemmene kl. 02 om natten
// i stedet for ved midnatt. 'sv-SE' gir YYYY-MM-DD.
function todayKey() {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Oslo' });
}

async function readState() {
  const empty = () => ({ date: todayKey(), votes: {}, log: [], blocked: [] });
  try {
    const state = JSON.parse(await fs.readFile(STATE_FILE, 'utf-8'));
    if (state.date !== todayKey()) return empty();
    state.log ||= [];
    state.blocked ||= [];
    return state;
  } catch {
    return empty();
  }
}

async function writeState(state) {
  const tmp = STATE_FILE + '.tmp';
  await fs.writeFile(tmp, JSON.stringify(state), 'utf-8');
  await fs.rename(tmp, STATE_FILE);
}

function cookieVote(req) {
  return req.headers.cookie?.match(/lunsjvote=([a-z0-9]+)/)?.[1] ?? null;
}

// ---------------------------------------------------------------- banner
//
// Et midlertidig banner øverst på siden, satt fra /admin. Ligger i egen fil
// (ikke state.json, som nullstilles hver midnatt) og har en utløpsdato.

//
// banner.json er en liste, så bannere kan planlegges fram i tid (f.eks. jul).
// Et banner vises fra og med `from` til og med `until`. Gamle filer med ett
// enkelt banner-objekt leses fortsatt.

async function readBanners() {
  try {
    const raw = JSON.parse(await fs.readFile(BANNER_FILE, 'utf-8'));
    const list = Array.isArray(raw) ? raw : (raw?.text ? [raw] : []);
    return list.filter(b => b?.text && b.id);
  } catch {
    return [];
  }
}

function bannerStatus(b, today = todayKey()) {
  if (b.until && b.until < today) return 'expired';
  if (b.from && b.from > today) return 'planned';
  return 'active';
}

/** Banneret som vises nå: det sist opprettede av de aktive. */
async function readBanner() {
  const active = (await readBanners()).filter(b => bannerStatus(b) === 'active');
  active.sort((a, b) => String(b.created).localeCompare(String(a.created)));
  return active[0] || null;
}

async function writeBanners(list) {
  // Utløpte bannere ryddes bort etter en uke
  const cutoff = new Date(Date.now() - 7 * 86400000).toLocaleDateString('sv-SE', { timeZone: 'Europe/Oslo' });
  const keep = list.filter(b => !b.until || b.until >= cutoff);
  const tmp = BANNER_FILE + '.tmp';
  await fs.writeFile(tmp, JSON.stringify(keep, null, 2), 'utf-8');
  await fs.rename(tmp, BANNER_FILE);
}

// ---------------------------------------------------------------- admin auth
//
// Bevisst enkelt: ett delt passord byttes mot en session-token.
// Vanlig innlogging varer 12 timer. «Husk meg på denne enheten» (f.eks. admin
// som app på telefonen) varer 30 dager og overlever omstart: tokenene lagres
// som sha256-hash i admin-sessions.json, aldri i klartekst.

const SESSIONS = new Map();          // sha256(token) -> utløpstidspunkt (ms)
const SESSION_MS = 12 * 60 * 60 * 1000;
const REMEMBER_MS = 30 * 24 * 60 * 60 * 1000;
const SESSIONS_FILE = path.join(__dirname, 'admin-sessions.json');
const hashToken = t => createHash('sha256').update(t).digest('hex');

try {
  const saved = JSON.parse(readFileSync(SESSIONS_FILE, 'utf-8'));
  for (const [h, exp] of Object.entries(saved)) if (exp > Date.now()) SESSIONS.set(h, exp);
} catch {}

function saveSessions() {
  const now = Date.now();
  const keep = Object.fromEntries([...SESSIONS].filter(([, exp]) => exp > now));
  fs.writeFile(SESSIONS_FILE, JSON.stringify(keep), { mode: 0o600 }).catch(() => {});
}

function newSession(ms = SESSION_MS) {
  const token = randomUUID().replace(/-/g, '') + randomUUID().replace(/-/g, '');
  SESSIONS.set(hashToken(token), Date.now() + ms);
  saveSessions();
  return token;
}

function adminToken(req) {
  return req.headers.cookie?.match(/lunsjadmin=([a-f0-9]+)/)?.[1] || null;
}

function isAdmin(req) {
  const token = adminToken(req);
  if (!token) return false;
  const h = hashToken(token);
  const exp = SESSIONS.get(h);
  if (!exp) return false;
  if (exp < Date.now()) { SESSIONS.delete(h); saveSessions(); return false; }
  return true;
}

// Bremse mot gjetting av passordet: maks 8 feil per 15 min per klient
const LOGIN_FAILS = new Map();
function loginBlocked(req) {
  const f = LOGIN_FAILS.get(clientIp(req));
  return !!f && f.until > Date.now() && f.count >= 8;
}
function loginFailed(req) {
  const ip = clientIp(req);
  const f = LOGIN_FAILS.get(ip);
  if (!f || f.until < Date.now()) LOGIN_FAILS.set(ip, { count: 1, until: Date.now() + 15 * 60 * 1000 });
  else f.count++;
}

function requireAdmin(req, res, next) {
  if (!isAdmin(req)) return res.status(401).json({ error: 'ikke innlogget' });
  next();
}

// ---------------------------------------------------------------- api

app.get('/api/traffic', async (req, res) => {
  const state = await readState();
  // Utsteder stemmesesjonen. Fornyes bare hvis den mangler eller er utløpt, så
  // alderskravet ikke nullstilles hver gang siden lastes.
  if (voteSessionAge(req) === null) {
    res.setHeader('Set-Cookie',
      `lunsjsess=${newVoteSession()}; Path=/; Max-Age=${VOTE_SESSION_MS / 1000}; HttpOnly; SameSite=Lax`);
  }
  res.json({ date: state.date, votes: state.votes, myVote: cookieVote(req), showVotes: (await readCommunity()).showVotes });
});

app.post('/api/vote', async (req, res) => {
  const place = String(req.body?.place || '');
  if (!VOTE_PLACES.has(place)) return res.status(400).json({ error: 'ukjent sted' });

  if (!originAllowed(req)) {
    return res.status(403).json({ error: 'ugyldig opphav' });
  }

  const age = voteSessionAge(req);
  if (age === null) {
    // Klienten kan hente /api/traffic og prøve på nytt.
    return res.status(403).json({ error: 'mangler sesjon', retry: true });
  }
  if (age < SESSION_MIN_AGE_MS) {
    return res.status(429).json({ error: 'for raskt - prøv igjen om et øyeblikk' });
  }

  const who = hashKey(clientKey(req));
  const state = await readState();

  if (state.blocked.includes(who)) {
    return res.status(403).json({ error: 'stemming sperret for denne maskinen i dag' });
  }
  if (voteRateExceeded(req)) {
    return res.status(429).json({ error: 'For mange stemmer fra denne maskinen i dag' });
  }

  const prev = cookieVote(req);

  // Én stemme per bruker per dag: flytt stemmen i stedet for å legge til ny
  if (prev && state.votes[prev]) state.votes[prev] = Math.max(0, state.votes[prev] - 1);

  let next = place;
  if (prev === place) {
    next = ''; // trykk på nytt = angre
  } else {
    state.votes[place] = (state.votes[place] || 0) + 1;
  }

  state.log.push({ t: Date.now(), who, place, undo: next === '' });
  if (state.log.length > VOTE_LOG_MAX) state.log = state.log.slice(-VOTE_LOG_MAX);

  await writeState(state);
  statsRecordVotes(state.votes);

  // Uvanlig mange stemmer på kort tid -> varsel på ntfy.
  const recent = state.log.filter(e => Date.now() - e.t < BURST_WINDOW_MS).length;
  if (recent > BURST_LIMIT) notifyBurst(recent);

  const midnight = new Date();
  midnight.setHours(23, 59, 59, 0);
  res.setHeader('Set-Cookie',
    `lunsjvote=${next}; Path=/; Expires=${midnight.toUTCString()}; SameSite=Lax`);
  res.json({ votes: state.votes, myVote: next || null });
});

// Skrevne innspill lagres i feedback.json så de kan leses i admin (i tillegg
// til ntfy). Ingen IP eller annen info om avsender lagres - bare tekst og tid.
const FEEDBACK_FILE = path.join(__dirname, 'feedback.json');
const FEEDBACK_MAX = 500;
const feedbackHits = new Map(); // klient -> { date, n }, maks 20 innspill per dag

async function readFeedback() {
  try { return JSON.parse(await fs.readFile(FEEDBACK_FILE, 'utf-8')); } catch { return []; }
}

async function writeFeedback(list) {
  await fs.writeFile(FEEDBACK_FILE, JSON.stringify(list.slice(0, FEEDBACK_MAX), null, 1), 'utf-8');
}

app.post('/api/feedback', async (req, res) => {
  const kind = String(req.body?.kind || '');
  const message = String(req.body?.message || '').slice(0, 2000).trim();
  // Fritekst etter en tommel opp sendes som 'text' med vote: 'up', så tommelen ikke telles to ganger
  const vote = kind === 'text' && req.body?.vote === 'up' ? 'up' : kind === 'down' ? 'down' : null;

  // HTTP-headere må være ren ASCII - emoji sendes derfor som ntfy-tags,
  // ikke i Title. Æ/Ø/Å og emoji er trygt i selve body.
  const targets = {
    up: [NTFY_UP, 'Tommel opp', 'Noen liker lunsjmeny-siden 👍', '+1'],
    down: [NTFY_DOWN, 'Kan bli bedre', `👎 ${message}`, '-1'],
    text: [NTFY_TEXT, 'Nytt innspill', (vote === 'up' ? '👍 ' : '') + message, 'speech_balloon']
  };

  const target = targets[kind];
  // Tommel ned må ha en begrunnelse, ellers vet vi ikke hva som skal fikses
  if (!target || ((kind === 'text' || kind === 'down') && message.length < 3)) {
    return res.status(400).json({ error: kind === 'down' ? 'Skriv hva som kan bli bedre' : 'ugyldig tilbakemelding' });
  }

  const [topic, title, body, tag] = target;
  // Antall per dag til statistikken og ukesrapporten (ikke selve teksten)
  bump(statsDay().feedback ||= {}, kind);
  statsDirty = true;

  if (kind === 'text' || kind === 'down') {
    const key = clientKey(req), today = todayKey();
    const hit = feedbackHits.get(key);
    if (hit && hit.date === today && hit.n >= 20) return res.status(429).json({ error: 'for mange innspill i dag' });
    feedbackHits.set(key, { date: today, n: hit && hit.date === today ? hit.n + 1 : 1 });
    const list = await readFeedback();
    list.unshift({ id: randomUUID().slice(0, 8), at: new Date().toISOString(), message, vote, read: false });
    await writeFeedback(list);
  }

  try {
    const r = await fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain; charset=utf-8', Title: title, Tags: tag },
      body
    });
    if (!r.ok) {
      const detail = await r.text().catch(() => '');
      throw new Error(`ntfy ${r.status}: ${detail.slice(0, 200)}`);
    }
    res.json({ ok: true });
  } catch (e) {
    // Innspillet er allerede lagret (og talt) - ntfy er bare et ekstra varsel
    console.error('ntfy-feil:', e);
    res.json({ ok: true, ntfy: false });
  }
});

// ---------------------------------------------------------------- admin api

app.get('/api/admin/feedback', requireAdmin, async (req, res) => {
  const list = await readFeedback();
  res.json({ items: list, unread: list.filter(f => !f.read).length });
});

app.post('/api/admin/feedback/:id', requireAdmin, async (req, res) => {
  const list = await readFeedback();
  const item = list.find(f => f.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'finnes ikke' });
  item.read = req.body?.read !== false;
  await writeFeedback(list);
  res.json({ ok: true });
});

app.delete('/api/admin/feedback/:id', requireAdmin, async (req, res) => {
  const list = await readFeedback();
  const next = list.filter(f => f.id !== req.params.id);
  if (next.length === list.length) return res.status(404).json({ error: 'finnes ikke' });
  await writeFeedback(next);
  res.json({ ok: true });
});

app.get('/api/banner', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ banner: await readBanner() });
});

app.get('/api/admin/session', (req, res) => {
  res.json({ loggedIn: isAdmin(req) });
});

app.post('/api/admin/login', (req, res) => {
  if (loginBlocked(req)) {
    return res.status(429).json({ error: 'For mange forsøk. Prøv igjen om et kvarter.' });
  }
  const pw = String(req.body?.password || '');
  if (!ADMIN_PASSWORD || pw !== ADMIN_PASSWORD) {
    loginFailed(req);
    return res.status(401).json({ error: 'Feil passord' });
  }
  const ms = req.body?.remember ? REMEMBER_MS : SESSION_MS;
  const secure = req.secure || req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
  res.setHeader('Set-Cookie',
    `lunsjadmin=${newSession(ms)}; Path=/; Max-Age=${ms / 1000}; HttpOnly; SameSite=Lax${secure}`);
  res.json({ ok: true });
});

app.post('/api/admin/logout', (req, res) => {
  const token = adminToken(req);
  if (token) { SESSIONS.delete(hashToken(token)); saveSessions(); }
  res.setHeader('Set-Cookie', 'lunsjadmin=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax');
  res.json({ ok: true });
});

app.get('/api/admin/banners', requireAdmin, async (req, res) => {
  const today = todayKey();
  const list = (await readBanners())
    .map(b => ({ ...b, status: bannerStatus(b, today) }))
    .sort((a, b) => String(a.from || '').localeCompare(String(b.from || '')));
  res.json({ banners: list, today });
});

// Nytt banner, eller endring av et eksisterende (med id)
app.post('/api/admin/banner', requireAdmin, async (req, res) => {
  const text = String(req.body?.text || '').trim().slice(0, 240);
  if (!text) return res.status(400).json({ error: 'Banneret må ha tekst' });

  const isDate = v => /^\d{4}-\d{2}-\d{2}$/.test(v || '');
  const from = isDate(req.body?.from) ? req.body.from : todayKey();
  const until = isDate(req.body?.until) ? req.body.until : from;
  if (until < from) return res.status(400).json({ error: '«Til og med» er før «Vis fra»' });

  const list = await readBanners();
  const id = String(req.body?.id || '');
  const existing = list.find(b => b.id === id);

  const tones = ['info', 'good', 'warn'];
  const banner = {
    // Endret tekst får ny id, så de som lukket det gamle ser det nye
    id: existing && existing.text === text ? existing.id : randomUUID().slice(0, 8),
    text,
    textEn: String(req.body?.textEn || '').trim().slice(0, 240) || null,
    emoji: String(req.body?.emoji || '').trim().slice(0, 4) || 'ℹ️',
    tone: tones.includes(req.body?.tone) ? req.body.tone : 'info',
    from,
    until,
    dismissible: req.body?.dismissible !== false,
    created: existing?.created || new Date().toISOString()
  };
  const next = list.filter(b => b.id !== id);
  next.push(banner);
  await writeBanners(next);
  res.json({ ok: true, banner, status: bannerStatus(banner) });
});

// ?id=... fjerner ett banner. Uten id fjernes de som er aktive nå.
app.delete('/api/admin/banner', requireAdmin, async (req, res) => {
  const id = String(req.query.id || '');
  const list = await readBanners();
  await writeBanners(id
    ? list.filter(b => b.id !== id)
    : list.filter(b => bannerStatus(b) !== 'active'));
  res.json({ ok: true });
});

// Skraper dagsmenyene (lunsj, også Bakern) og ukesmenyene (lunsj + middag).
async function runScrapers(log) {
  log.push('$ python3 scrape_dagens_menu.py');
  log.push((await runPython(['scrape_dagens_menu.py'])).trimEnd());
  log.push('$ python3 scrape_ukens_menu.py');
  log.push((await runPython(['scrape_ukens_menu.py'])).trimEnd());
}

// Manuell oppdatering: samme kjede som cron/systemd kjører.
app.post('/api/admin/refresh', requireAdmin, async (req, res) => {
  const log = [];
  try {
    await runScrapers(log);
    log.push('$ python3 build_menu_json.py');
    log.push((await runPython(['build_menu_json.py'])).trimEnd());
    await recordRun(true, log.join('\n'));
    res.json({ ok: true, log: log.join('\n') });
  } catch (e) {
    log.push('FEIL: ' + e.message);
    await recordRun(false, log.join('\n'), e.message);
    res.status(500).json({ error: e.message, log: log.join('\n') });
  }
});

// ---------------------------------------------------------------- status

async function recordRun(ok, log, error) {
  const entry = {
    at: new Date().toISOString(),
    ok,
    error: error || null,
    log: (log || '').slice(-4000)
  };
  await fs.writeFile(STATUS_FILE, JSON.stringify(entry, null, 2), 'utf-8').catch(() => {});
}

async function mtime(file) {
  try {
    return (await fs.stat(file)).mtime.toISOString();
  } catch {
    return null;
  }
}

// Ukedag i norsk tid: 0 = mandag ... 6 = søndag
function osloWeekday() {
  const d = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Oslo' }));
  return (d.getDay() + 6) % 7;
}

function osloDate(iso) {
  return iso ? new Date(iso).toLocaleDateString('sv-SE', { timeZone: 'Europe/Oslo' }) : null;
}

/**
 * Hva forsiden viser for hvert sted "i dag" - samme prioritet som app.js:
 * manuell > dagsmeny > ukesmeny. I helgen vises mandagens ukesmeny, og en
 * dagfil fra en annen dag teller ikke.
 */
function resolveMenu(menu) {
  const wd = osloWeekday();
  const weekend = wd > 4;
  const day = weekend ? 'mon' : DAY_KEYS[wd];
  const dailyFresh = !weekend && osloDate(menu?.dailyUpdated) === todayKey();

  const places = Object.entries(menu?.places || {}).map(([id, p]) => {
    const manual = weekend ? [] : (menu?.manual?.[id]?.items || []);
    const daily = dailyFresh && !WEEKLY_SOURCE.has(id) ? (menu?.todayOverride?.no?.[id]?.items || []) : [];
    const weekly = p.week?.no?.[day] || [];
    const items = manual.length ? manual : daily.length ? daily : weekly;
    return {
      id,
      name: p.name,
      kind: p.kind,
      items,
      count: items.length,
      manual: manual.length > 0,
      weeklySource: WEEKLY_SOURCE.has(id),
      updated: p.updated || null,
      source: manual.length ? 'manual' : daily.length ? 'daily' : weekly.length ? 'weekly' : 'none'
    };
  });
  return { day, weekend, dailyFresh, places };
}

app.get('/api/admin/status', requireAdmin, async (req, res) => {
  let menu = null;
  try {
    menu = JSON.parse(await fs.readFile(MENU_JSON, 'utf-8'));
  } catch {}

  const { day, weekend, dailyFresh, places } = resolveMenu(menu);
  const today = day;

  let lastRun = null;
  try {
    lastRun = JSON.parse(await fs.readFile(STATUS_FILE, 'utf-8'));
  } catch {}

  const pushSubs = pushReady ? Object.keys(await readSubs()).length : null;

  res.json({
    generated: menu?.generated || null,
    pushSubs,
    today,
    weekend,
    dailyFresh,
    places: places.map(({ items, ...p }) => p),
    lastRun,
    files: {
      menuJson: await mtime(MENU_JSON),
      dayFile: await mtime(path.join(__dirname, 'outputs', 'menus_no.txt'))
    }
  });
});

// ---------------------------------------------------------------- nødmodus

async function readOverrides() {
  try {
    return JSON.parse(await fs.readFile(OVERRIDES_FILE, 'utf-8')) || {};
  } catch {
    return {};
  }
}

async function writeOverrides(all) {
  const tmp = OVERRIDES_FILE + '.tmp';
  await fs.writeFile(tmp, JSON.stringify(all, null, 2), 'utf-8');
  await fs.rename(tmp, OVERRIDES_FILE);
  await rebuildJson();          // slår gjennom på forsiden med en gang
}

// ---------------------------------------------------------------- stemmer
//
// Nullstilling fra /admin: enten alt, eller én kantine. Cookie-sperren hos dem
// som alt har stemt blir stående, men tellerne starter på null.

app.get('/api/admin/votes', requireAdmin, async (req, res) => {
  const state = await readState();

  // Grupperer loggen per maskin, slik at mønsteret blir synlig: én nøkkel med
  // 800 stemmer er en bot, 200 nøkler med én hver er ekte folk.
  const byWho = new Map();
  state.log.forEach(e => {
    const g = byWho.get(e.who) || { who: e.who, votes: 0, undos: 0, first: e.t, last: e.t, places: {} };
    if (e.undo) g.undos += 1; else g.votes += 1;
    g.first = Math.min(g.first, e.t);
    g.last = Math.max(g.last, e.t);
    if (!e.undo) g.places[e.place] = (g.places[e.place] || 0) + 1;
    byWho.set(e.who, g);
  });

  const clients = [...byWho.values()]
    .map(g => ({
      ...g,
      blocked: state.blocked.includes(g.who),
      // Stemmer per minutt over det tidsrommet maskinen var aktiv.
      rate: g.last > g.first
        ? +(g.votes / ((g.last - g.first) / 60000)).toFixed(1)
        : g.votes
    }))
    .sort((a, b) => b.votes - a.votes)
    .slice(0, 25);

  res.json({
    date: state.date,
    limit: VOTE_LIMIT_PER_IP,
    logged: state.log.length,
    logCapped: state.log.length >= VOTE_LOG_MAX,
    lastMinute: state.log.filter(e => Date.now() - e.t < BURST_WINDOW_MS).length,
    originLocked: ALLOWED_ORIGINS.length > 0,
    clients,
    places: [...VOTE_PLACES].map(id => ({
      id,
      label: VOTE_LABELS[id] || id,
      count: state.votes[id] || 0
    }))
  });
});

// Sperrer én maskin resten av dagen OG trekker fra stemmene den la inn -
// presis opprydding i stedet for å nullstille alt.
app.post('/api/admin/votes/block', requireAdmin, async (req, res) => {
  const who = String(req.body?.who || '');
  if (!/^[a-f0-9]{10}$/.test(who)) return res.status(400).json({ error: 'ugyldig nøkkel' });

  const state = await readState();
  let removed = 0;

  state.log.filter(e => e.who === who && !e.undo).forEach(e => {
    if (state.votes[e.place]) {
      state.votes[e.place] = Math.max(0, state.votes[e.place] - 1);
      removed += 1;
    }
  });

  state.log = state.log.filter(e => e.who !== who);
  if (!state.blocked.includes(who)) state.blocked.push(who);

  await writeState(state);
  res.json({ ok: true, removed, votes: state.votes });
});

app.delete('/api/admin/votes/block', requireAdmin, async (req, res) => {
  const who = String(req.query.who || '');
  const state = await readState();
  state.blocked = state.blocked.filter(w => w !== who);
  await writeState(state);
  res.json({ ok: true });
});

app.delete('/api/admin/votes', requireAdmin, async (req, res) => {
  const place = String(req.query.place || '');
  const state = await readState();

  if (place) {
    if (!VOTE_PLACES.has(place)) return res.status(400).json({ error: 'ukjent sted' });
    state.votes[place] = 0;
    state.log = state.log.filter(e => e.place !== place);
  } else {
    state.votes = {};
    state.log = [];
    state.blocked = [];
    voteHits.clear();
  }

  state.date = todayKey();
  await writeState(state);
  res.json({ ok: true, votes: state.votes });
});

app.get('/api/admin/overrides', requireAdmin, async (req, res) => {
  res.json({ overrides: await readOverrides() });
});

app.post('/api/admin/override', requireAdmin, async (req, res) => {
  const place = String(req.body?.place || '');
  if (!OVERRIDE_PLACES.includes(place)) {
    return res.status(400).json({ error: 'ukjent kantine' });
  }
  const items = String(req.body?.text || '')
    .split('\n').map(l => l.trim().replace(/^[-–•]\s*/, '')).filter(Boolean).slice(0, 20);
  if (!items.length) return res.status(400).json({ error: 'Menyen må ha minst én rett' });

  const all = await readOverrides();
  all[place] = { items, set: new Date().toISOString() };
  await writeOverrides(all);
  res.json({ ok: true, overrides: all });
});

app.delete('/api/admin/override', requireAdmin, async (req, res) => {
  const place = String(req.query.place || '');
  const all = await readOverrides();
  delete all[place];
  await writeOverrides(all);
  res.json({ ok: true, overrides: all });
});

// ------------------------------------------------------------- kjørelogg
//
// runs.json skrives av runlog.py i hvert Python-skript. Her vises siste
// kjøring per skript, og om den er for gammel ut fra hvor ofte den skal gå.

const RUNS_FILE = path.join(__dirname, 'runs.json');
const SCRIPTS = [
  { script: 'scrape_dagens_menu.py', label: 'Dagsmeny (lunsj)', maxAgeH: 2, weekdayMorning: true },
  { script: 'scrape_ukens_menu.py', label: 'Ukesmenyer og middag', maxAgeH: 26 },
  { script: 'build_menu_json.py', label: 'Bygg menu.json', maxAgeH: 2, weekdayMorning: true },
  { script: 'scrape_events.py', label: 'Arrangementer (Synergy)', maxAgeH: 30 }
];

async function readRuns() {
  try {
    return JSON.parse(await fs.readFile(RUNS_FILE, 'utf-8')).history || [];
  } catch {
    return [];
  }
}

app.get('/api/admin/runs', requireAdmin, async (req, res) => {
  const history = await readRuns();
  const { weekday, minutes } = osloClock();
  // Hyppige skript vurderes bare når de faktisk skal gå (hverdager 07-13)
  const inWindow = weekday <= 4 && minutes >= 7 * 60 && minutes <= 13 * 60;

  const scripts = SCRIPTS.map(s => {
    const runs = history.filter(r => r.script === s.script);
    const last = runs[0] || null;
    const lastOk = runs.find(r => r.ok) || null;
    const ageH = last ? (Date.now() - new Date(last.at)) / 3600000 : Infinity;
    const stale = !!last && (!s.weekdayMorning || inWindow) && ageH > s.maxAgeH;
    return { ...s, last, lastOk, stale, runs: runs.slice(0, 15) };
  });
  res.json({ scripts, logMissing: !history.length });
});

// ------------------------------------------------------------- rå HTML
//
// Det scraperne faktisk lastet ned (raw_html/). Vises som ren tekst - aldri
// som HTML på vår egen side - så innholdet fra inisign ikke kan kjøre noe.

const RAW_NAME = /^[\w.\-]+\.html$/;

app.get('/api/admin/raw', requireAdmin, async (req, res) => {
  try {
    const names = (await fs.readdir(RAW_DIR)).filter(n => RAW_NAME.test(n));
    const files = await Promise.all(names.map(async name => {
      const st = await fs.stat(path.join(RAW_DIR, name));
      return { name, size: st.size, updated: st.mtime.toISOString() };
    }));
    files.sort((a, b) => a.name.localeCompare(b.name));
    res.json({ files });
  } catch {
    res.json({ files: [] });
  }
});

app.get('/api/admin/raw/file', requireAdmin, async (req, res) => {
  const name = String(req.query.name || '');
  if (!RAW_NAME.test(name)) return res.status(400).send('Ugyldig filnavn');
  try {
    const text = await fs.readFile(path.join(RAW_DIR, name), 'utf-8');
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Content-Security-Policy', "default-src 'none'");
    res.type('text/plain; charset=utf-8').send(text || '(tom fil - hentingen feilet sist)');
  } catch {
    res.status(404).send('Fant ikke filen');
  }
});

// Tekstlinjene parseren ser, med markering av dagoverskrifter og hvor den stopper
app.get('/api/admin/raw/text', requireAdmin, async (req, res) => {
  const name = String(req.query.name || '');
  if (!RAW_NAME.test(name)) return res.status(400).json({ error: 'Ugyldig filnavn' });
  try {
    const out = await runPython(['debug_raw.py', path.join('raw_html', name)], { timeout: 30000 });
    res.json({ text: out });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ------------------------------------------------------------- sesongtema
//
// Temaet settes som data-season på <html> når siden sendes, så pynten er der
// fra første opptegning. «auto» velger etter dato; admin kan overstyre.

const THEME_FILE = path.join(__dirname, 'theme.json');
const SEASONS = ['host', 'vinter', 'jul', 'paske', '17mai'];
const SEASON_LABELS = { host: 'Høst', vinter: 'Vinter', jul: 'Jul', paske: 'Påske', '17mai': '17. mai' };

/** Første påskedag (gregoriansk, Meeus/Jones/Butcher) som YYYY-MM-DD. */
function easterSunday(year) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

function autoSeason(isoDay = todayKey()) {
  const [y, mo, d] = isoDay.split('-').map(Number);
  const md = mo * 100 + d;
  const today = Date.UTC(y, mo - 1, d);
  const easter = easterSunday(y).getTime();
  if (md >= 510 && md <= 517) return '17mai';
  if (today >= easter - 7 * 86400000 && today <= easter + 86400000) return 'paske';  // palmesøndag - 2. påskedag
  if (mo === 12) return 'jul';
  if (mo === 1 || mo === 2) return 'vinter';
  if (md >= 915 && md <= 1130) return 'host';
  return null;
}

async function readTheme() {
  try {
    const t = JSON.parse(await fs.readFile(THEME_FILE, 'utf-8'));
    if (t.mode === 'off' || t.mode === 'auto' || SEASONS.includes(t.mode)) return t;
  } catch {}
  return { mode: 'auto' };
}

// ---- været på Fornebu (MET Norway / yr)
//
// I «auto» følger temaet også været: snør eller sludder det på Fornebu i dag
// (07-17), blir det vintertema selv om kalenderen sier høst - eller ingen
// sesong, som en snørik mars. Jul, påske og 17. mai beholdes uansett vær.
// Er det meldt snø én gang i løpet av dagen, holdes vintertemaet resten av
// dagen, så det ikke hopper fram og tilbake.
//
// Data fra api.met.no (gratis, krever User-Agent med kontaktinfo). Hentes
// hvert 30. minutt med If-Modified-Since, slik vilkårene deres ber om.

const WEATHER_FILE = path.join(__dirname, 'weather.json');
const WEATHER_URL = 'https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=59.8975&lon=10.6280';
const WEATHER_UA = `lunsjmeny-fornebu/1.0 (+https://lunsj.regrettable.solutions${CONTACT_EMAIL ? '; ' + CONTACT_EMAIL : ''})`;
const SNOWY = /snow|sleet/;
let weather = null; // { date, snowToday, snowFrom, now: { symbol, temp, time }, lastModified, fetched }

const WEATHER_TEXT = {
  clearsky: 'klarvær', fair: 'lettskyet', partlycloudy: 'delvis skyet', cloudy: 'skyet', fog: 'tåke',
  rain: 'regn', lightrain: 'lett regn', heavyrain: 'kraftig regn', rainshowers: 'regnbyger',
  lightrainshowers: 'lette regnbyger', heavyrainshowers: 'kraftige regnbyger',
  sleet: 'sludd', lightsleet: 'lett sludd', heavysleet: 'kraftig sludd', sleetshowers: 'sluddbyger',
  lightsleetshowers: 'lette sluddbyger', heavysleetshowers: 'kraftige sluddbyger',
  snow: 'snø', lightsnow: 'lett snø', heavysnow: 'kraftig snø', snowshowers: 'snøbyger',
  lightsnowshowers: 'lette snøbyger', heavysnowshowers: 'kraftige snøbyger'
};
const weatherText = symbol => {
  const base = String(symbol || '').replace(/_(day|night|polartwilight)$/, '').replace(/andthunder$/, '');
  return WEATHER_TEXT[base] || base || 'ukjent';
};

async function loadWeather() {
  if (weather) return weather;
  try { weather = JSON.parse(await fs.readFile(WEATHER_FILE, 'utf-8')); } catch { weather = {}; }
  return weather;
}

async function updateWeather() {
  const w = await loadWeather();
  const today = todayKey();
  if (w.date !== today) Object.assign(w, { date: today, snowToday: false, snowFrom: null });
  const headers = { 'User-Agent': WEATHER_UA, Accept: 'application/json' };
  if (w.lastModified && w.date === today && w.now) headers['If-Modified-Since'] = w.lastModified;
  const res = await fetch(WEATHER_URL, { headers, signal: AbortSignal.timeout(10000) });
  w.fetched = new Date().toISOString();
  if (res.status === 304) return w;
  if (!res.ok) throw new Error('HTTP ' + res.status);
  w.lastModified = res.headers.get('last-modified') || null;
  const series = (await res.json())?.properties?.timeseries || [];

  const first = series[0];
  if (first) {
    w.now = {
      symbol: first.data?.next_1_hours?.summary?.symbol_code || null,
      temp: first.data?.instant?.details?.air_temperature ?? null,
      time: first.time
    };
  }
  // Snø eller sludd i dagens arbeidstid (07-17, norsk tid)?
  for (const ts of series) {
    const when = new Date(ts.time);
    if (when.toLocaleDateString('sv-SE', { timeZone: 'Europe/Oslo' }) !== today) continue;
    const hour = Number(when.toLocaleString('en-GB', { timeZone: 'Europe/Oslo', hour: '2-digit', hour12: false })) % 24;
    if (hour < 7 || hour > 17) continue;
    const sym = ts.data?.next_1_hours?.summary?.symbol_code || '';
    if (SNOWY.test(sym) && !w.snowToday) {
      w.snowToday = true;
      w.snowFrom = `${String(hour).padStart(2, '0')}:00 (${weatherText(sym)})`;
    }
  }
  await fs.writeFile(WEATHER_FILE, JSON.stringify(w, null, 1), 'utf-8');
  return w;
}

const refreshWeather = () => updateWeather().catch(e => console.error('Værdata feilet:', e.message));
setInterval(refreshWeather, 30 * 60 * 1000);
setTimeout(refreshWeather, 5000);

/** Været akkurat nå som én av: snow, sleet, rain, sun, cloud (null hvis ukjent/gammelt). */
async function weatherKind() {
  const w = await loadWeather();
  if (!w?.now?.symbol || !w.fetched || Date.now() - new Date(w.fetched).getTime() > 3 * 3600 * 1000) return null;
  const s = w.now.symbol;
  if (/sleet/.test(s)) return 'sleet';
  if (/snow/.test(s)) return 'snow';
  if (/rain|drizzle/.test(s)) return 'rain';
  if (/^(clearsky|fair)/.test(s)) return 'sun';
  return 'cloud';
}

/** Sesong etter dato, justert for været i dag. */
async function autoSeasonNow() {
  const season = autoSeason();
  if (season && season !== 'host') return season;       // vinter, jul, påske, 17. mai: som før
  const w = await loadWeather();
  return w.date === todayKey() && w.snowToday ? 'vinter' : season;
}

async function currentSeason() {
  const { mode } = await readTheme();
  if (mode === 'off') return null;
  return mode === 'auto' ? autoSeasonNow() : mode;
}

// ------------------------------------------------------------- dagens tips
//
// Fast råd på forsiden (vises fram til kl. 12 på hverdager) og nederst i
// Webex-postens morgenmelding. Teksten styres fra /admin.

const TIP_FILE = path.join(__dirname, 'tip.json');
const TIP_DEFAULT = {
  enabled: true,
  text: 'Det er vanligvis størst pågang i kantinene mellom kl. 11 og 12. Dersom du har mulighet til å legge lunsjen utenom dette tidsrommet, kan det bidra til kortere kø og en roligere lunsjopplevelse.',
  textEn: 'The canteens are usually busiest between 11:00 and 12:00. If you can have lunch outside that window, it helps keep queues short and lunch calmer for everyone.'
};

async function readTip() {
  try {
    return { ...TIP_DEFAULT, ...JSON.parse(await fs.readFile(TIP_FILE, 'utf-8')) };
  } catch {
    return { ...TIP_DEFAULT };
  }
}

// Åpent: brukes av forsiden og Webex-boten
app.get('/api/tip', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const t = await readTip();
  res.json({ tip: t.enabled && t.text ? { text: t.text, textEn: t.textEn || null } : null });
});

app.get('/api/admin/tip', requireAdmin, async (req, res) => {
  res.json(await readTip());
});

app.post('/api/admin/tip', requireAdmin, async (req, res) => {
  const tip = {
    enabled: req.body?.enabled !== false,
    text: String(req.body?.text || '').trim().slice(0, 400),
    textEn: String(req.body?.textEn || '').trim().slice(0, 400),
    set: new Date().toISOString()
  };
  if (tip.enabled && !tip.text) return res.status(400).json({ error: 'Tipset må ha norsk tekst' });
  const tmp = TIP_FILE + '.tmp';
  await fs.writeFile(tmp, JSON.stringify(tip, null, 2), 'utf-8');
  await fs.rename(tmp, TIP_FILE);
  res.json({ ok: true, tip });
});

// Åpent: sesongen akkurat nå (brukes av Webex-boten til symbol i overskriften)
app.get('/api/theme', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ season: await currentSeason(), weather: await weatherKind().catch(() => null) });
});

app.get('/api/admin/theme', requireAdmin, async (req, res) => {
  const { mode } = await readTheme();
  const auto = await autoSeasonNow();
  const w = await loadWeather();
  const fresh = w.date === todayKey() && w.now;
  res.json({
    mode, auto, autoLabel: auto ? SEASON_LABELS[auto] : null, current: await currentSeason(), seasons: SEASON_LABELS,
    calendar: autoSeason(),
    weather: fresh ? {
      text: weatherText(w.now.symbol), temp: w.now.temp, snowToday: !!w.snowToday, snowFrom: w.snowFrom, fetched: w.fetched
    } : null
  });
});

app.post('/api/admin/theme', requireAdmin, async (req, res) => {
  const mode = String(req.body?.mode || '');
  if (!(mode === 'auto' || mode === 'off' || SEASONS.includes(mode))) {
    return res.status(400).json({ error: 'Ukjent tema' });
  }
  await fs.writeFile(THEME_FILE, JSON.stringify({ mode, set: new Date().toISOString() }, null, 2), 'utf-8');
  res.json({ ok: true, mode, current: await currentSeason() });
});

// ------------------------------------------------------------- forhåndsvis
//
// Kjører skrapingen og bygger til en midlertidig fil, så du ser hva menyen
// VILLE blitt før public/menu.json røres. "Publiser" flytter den på plass.

app.post('/api/admin/preview', requireAdmin, async (req, res) => {
  const log = [];
  try {
    await runScrapers(log);
    log.push(`$ python3 build_menu_json.py --out ${path.basename(PREVIEW_JSON)}`);
    log.push((await runPython(['build_menu_json.py', '--out', PREVIEW_JSON])).trimEnd());

    const next = JSON.parse(await fs.readFile(PREVIEW_JSON, 'utf-8'));
    let current = null;
    try {
      current = JSON.parse(await fs.readFile(MENU_JSON, 'utf-8'));
    } catch {}

    const nextMenu = resolveMenu(next);
    const curItems = Object.fromEntries(resolveMenu(current).places.map(p => [p.id, p.items]));
    const today = nextMenu.day;

    const diff = nextMenu.places.map(p => ({
      id: p.id,
      name: p.name,
      items: p.items,
      changed: JSON.stringify(p.items) !== JSON.stringify(curItems[p.id] || [])
    }));

    res.json({ ok: true, log: log.join('\n'), today, diff });
  } catch (e) {
    log.push('FEIL: ' + e.message);
    res.status(500).json({ error: e.message, log: log.join('\n') });
  }
});

app.post('/api/admin/publish', requireAdmin, async (req, res) => {
  try {
    await fs.copyFile(PREVIEW_JSON, MENU_JSON);
    await recordRun(true, 'Publisert fra forhåndsvisning');
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: 'Ingen forhåndsvisning å publisere: ' + e.message });
  }
});

app.get('/admin', async (req, res, next) => {
  try {
    await sendPage(res, 'admin.html', 'admin.js');
  } catch (e) {
    next(e);
  }
});

// ---------------------------------------------------------------- update

app.get('/update-gjovik', async (req, res) => {
  try {
    const out = await runPython(['Gjovik/fetch_menu_google-spreadsheet.py']);
    res.type('text/plain; charset=utf-8').send(out);
  } catch (e) {
    res.status(500).type('text/plain; charset=utf-8').send(`Feil: ${e.message}`);
  }
});

// ---------------------------------------------------------------- gamle bokmerker
//
// Adresser fra den gamle siden sendes til tilsvarende visning på den nye.

const OLD_DAY_MAP = {
  mandag: 'mon', tirsdag: 'tue', onsdag: 'wed', torsdag: 'thu', fredag: 'fri',
  monday: 'mon', tuesday: 'tue', wednesday: 'wed', thursday: 'thu', friday: 'fri'
};
const oldDay = d => OLD_DAY_MAP[String(d).toLowerCase()];

app.get('/old', (req, res) => res.redirect(301, '/'));
app.get('/en', (req, res) => res.redirect(301, '/?lang=en'));
app.get('/with-allergies', (req, res) => res.redirect(301, '/?allergens=1'));
app.get('/dag/:day', (req, res) => {
  const d = oldDay(req.params.day);
  res.redirect(301, d ? '/?day=' + d : '/');
});
app.get('/en/day/:day', (req, res) => {
  const d = oldDay(req.params.day);
  res.redirect(301, '/?lang=en' + (d ? '&day=' + d : ''));
});

// ---------------------------------------------------------------- gjøvik

const GJ_DAYS = ['Mandag', 'Tirsdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lørdag', 'Søndag'];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Deler den flate teksten fra regnearket i dagens meny, ukens dager og fritekst.
// Rører ikke Python-scriptet - bare tolker linjene det skriver ut.
function parseGjovik(raw) {
  const lines = String(raw).replace(/\r\n?/g, '\n').split('\n').map(l => l.trim());
  const res = { todayLabel: '', today: [], week: [], notes: [] };
  let mode = 'today', cur = null;

  for (const line of lines) {
    if (!line) continue;
    let m;
    if ((m = line.match(/^dagens\s+lunsj\s*[-–:]\s*(.+?):?$/i))) {
      res.todayLabel = m[1]; mode = 'today'; cur = null; continue;
    }
    if (/^ukens\s+meny:?$/i.test(line)) { mode = 'week'; cur = null; continue; }
    if ((m = line.match(/^(mandag|tirsdag|onsdag|torsdag|fredag|lørdag|søndag)\s*:?$/i))) {
      const name = GJ_DAYS.find(d => d.toLowerCase() === m[1].toLowerCase());
      cur = { day: name, items: [] };
      res.week.push(cur); mode = 'week'; continue;
    }
    const item = line.replace(/^[-–•]\s*/, '');
    if (mode === 'week' && cur) cur.items.push(item);
    else if (mode === 'today' && /^[-–•]/.test(line)) res.today.push(item);
    else res.notes.push(item);
  }
  return res;
}

app.get('/gjovik', async (req, res) => {
  try {
    const data = parseGjovik(await runPython(['lunsj_gjovik.py']));
    const todayName = GJ_DAYS[(new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Oslo' })).getDay() + 6) % 7];

    const todayCard = data.today.length ? `
      <section class="hero">
        <p class="kicker">${esc(data.todayLabel || 'Dagens lunsj')}</p>
        <ul class="dishes">${data.today.map(d => `<li>${esc(d)}</li>`).join('')}</ul>
      </section>` : '';

    const week = data.week.length ? `
      <section class="week">
        <h2>Ukens meny</h2>
        <div class="days">${data.week.map(d => `
          <div class="day${d.day === todayName ? ' is-today' : ''}">
            <div class="day-inner">
              <h3>${esc(d.day)}</h3>
              <ul>${d.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>
            </div>
          </div>`).join('')}</div>
      </section>` : '';

    const notes = data.notes.length
      ? `<p class="notes">${data.notes.map(esc).join('<br>')}</p>` : '';

    res.type('text/html; charset=utf-8').send(`<!DOCTYPE html>
<html lang="no"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta http-equiv="refresh" content="900">
<title>Lunsjmeny Gjøvik</title>
<link href="https://fonts.googleapis.com/css2?family=Caprasimo&family=Figtree:wght@400;600;700&display=swap" rel="stylesheet">
<style>
  /* Skjermen i gangen er en Samsung-TV med gammel Tizen-nettleser: ingen
     CSS-variabler, ingen clamp(), ingen grid og ingen gap. Alt her er derfor
     rene hex-farger, faste px-verdier og float-kolonner. Ikke moderniser
     denne stilen - da blir skjermen hvit. */
  * { -webkit-box-sizing: border-box; box-sizing: border-box; }
  body { font-family: 'Figtree', Helvetica, Arial, sans-serif; background: #f5ead8;
         color: #201e1d; margin: 0; padding: 24px; }
  .app { background: #fffdf8; border: 1px solid #ecd9bd; border-radius: 20px;
         padding: 32px 36px 40px; }
  h1 { font-family: 'Caprasimo', Georgia, serif; font-weight: normal; margin: 0 0 22px;
       font-size: 40px; line-height: 1.05; color: #8f4d24; }
  .hero { background: #f7e3d3; border-radius: 16px; padding: 22px 26px; margin-bottom: 30px; }
  .kicker { margin: 0 0 8px; font-size: 15px; font-weight: bold; letter-spacing: 1px;
            text-transform: uppercase; color: #8f4d24; }
  .dishes { list-style: none; margin: 0; padding: 0; }
  .dishes li { font-family: 'Caprasimo', Georgia, serif; font-weight: normal; font-size: 30px;
               line-height: 1.2; margin: 0 0 6px; color: #201e1d; }
  .week h2 { font-family: 'Caprasimo', Georgia, serif; font-weight: normal; margin: 0 0 16px;
             font-size: 23px; color: #7a716a; }
  /* Float i stedet for grid, margin i stedet for gap */
  .days { margin: 0 -7px; }
  .days:after { content: ""; display: block; clear: both; }
  .day { float: left; width: 50%; padding: 0 7px; margin-bottom: 14px; }
  .day-inner { background: #e8ecdf; border-radius: 14px; padding: 16px 18px; color: #201e1d; }
  .day.is-today .day-inner { background: #7a8a5e; color: #ffffff; }
  .day h3 { margin: 0 0 6px; font-size: 14px; font-weight: bold; letter-spacing: 1px;
            text-transform: uppercase; color: #5d6b45; }
  .day.is-today h3 { color: #ffffff; }
  .day ul { list-style: none; margin: 0; padding: 0; }
  .day li { font-size: 20px; line-height: 1.3; margin: 0 0 3px; word-wrap: break-word; }
  .notes { clear: both; margin: 22px 0 0; font-size: 17px; line-height: 1.5; color: #7a716a; }
  /* Skjermen i gangen star pa hoykant - da skal alt leses pa avstand */
  @media (min-width: 700px) {
    body { padding: 34px; } .app { padding: 44px 48px 52px; }
    h1 { font-size: 62px; } .kicker { font-size: 20px; } .dishes li { font-size: 46px; }
    .week h2 { font-size: 32px; } .day h3 { font-size: 19px; } .day li { font-size: 30px; }
    .notes { font-size: 22px; }
  }
  @media (min-width: 1000px) {
    h1 { font-size: 82px; } .kicker { font-size: 26px; } .dishes li { font-size: 60px; }
    .week h2 { font-size: 42px; } .day-inner { padding: 22px 26px; }
    .day h3 { font-size: 24px; } .day li { font-size: 38px; } .notes { font-size: 28px; }
  }
</style></head>
<body><div class="app">
  <h1>Lunsjmeny Gjøvik</h1>
  ${todayCard}${week}${notes}
</div></body></html>`);
  } catch (e) {
    res.status(500).type('text/plain; charset=utf-8').send(`Feil: ${e.message}`);
  }
});

// ---------------------------------------------------------------- driftsvarsler
//
// Sjekker hvert 10. minutt på hverdager om noe er galt, og sender ntfy-varsel
// til NTFY_ALERT. Hvert problem varsles én gang per dag, og du får en
// «Løst»-melding når det går over. Tilstanden ligger i alerts.json, så en
// omstart av serveren ikke sender de samme varslene på nytt.

const ALERT_FILE = path.join(__dirname, 'alerts.json');
const HEALTH_EVERY_MS = 10 * 60 * 1000;

function osloClock() {
  const d = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Oslo' }));
  return { weekday: (d.getDay() + 6) % 7, minutes: d.getHours() * 60 + d.getMinutes() };
}

// ---------------------------------------------------------------- avvikende åpningstider
//
// Jul, påske osv. Lagres i public/special-hours.json, så nettsiden og
// Webex-boten (Python-leserne) leser samme fil. Settes i admin → Menyer.
//   { periods: [ { id, label, from, to, places: { m: { hours, note } } } ] }
// hours: «10:30 – 14:00», «closed», eller tom = vanlig tid.
const SPECIAL_FILE = path.join(PUBLIC_DIR, 'special-hours.json');
const SPECIAL_PLACES = ['fresh4you', 'm', 'dinner', 'bakern', 'cafem', 'hotspot', 'expo'];
const MENU_PLACES = ['fresh4you', 'm', 'bakern', 'cafem', 'dinner'];

async function readSpecial() {
  try { return { periods: [], ...JSON.parse(await fs.readFile(SPECIAL_FILE, 'utf-8')) }; }
  catch { return { periods: [] }; }
}

/** Perioden som gjelder en dato (YYYY-MM-DD), eller null. */
function specialPeriod(special, date) {
  return (special.periods || []).find(p => p.from <= date && date <= (p.to || p.from)) || null;
}

function specialClosed(special, date, id) {
  return specialPeriod(special, date)?.places?.[id]?.hours === 'closed';
}

/** Problemer akkurat nå. Tomt i helgen og utenfor tidsvinduene. */
const OPTIONAL_PLACES = new Set(['cafem']);

async function healthProblems() {
  const { weekday, minutes } = osloClock();
  if (weekday > 4) return [];
  // Helt stengt (f.eks. 1. juledag): ingenting å varsle om
  const special = await readSpecial();
  if (MENU_PLACES.every(id => specialClosed(special, todayKey(), id))) return [];

  let menu;
  try {
    menu = JSON.parse(await fs.readFile(MENU_JSON, 'utf-8'));
  } catch {
    return [{ key: 'menujson', text: 'menu.json mangler eller er ødelagt - forsiden viser ingenting.' }];
  }

  const problems = [];
  const ageMin = Math.round((Date.now() - new Date(menu.generated)) / 60000);

  // Cron bygger menu.json flere ganger i timen om morgenen
  if (minutes >= 7 * 60 && minutes <= 13 * 60 && ageMin > 75) {
    problems.push({ key: 'stale', text: `menu.json er ikke bygget på ${ageMin} min. Kjører cron?` });
  }

  const { places, dailyFresh } = resolveMenu(menu);

  if (minutes >= 9 * 60 && !dailyFresh) {
    problems.push({ key: 'daily', text: 'Dagsmenyen er ikke hentet i dag (scrape_dagens_menu.py har ikke kjørt).' });
  }

  // Sikkerhetskopien skal tas hver natt
  const lastBackup = await newestBackup();
  if (minutes >= 9 * 60 && (!lastBackup || lastBackup < addDays(todayKey(), -1))) {
    problems.push({ key: 'backup', text: `Ingen sikkerhetskopi siden ${lastBackup || 'start'} (se ${BACKUP_DIR}).` });
  }

  // Skript som feilet sist de kjørte i dag
  const runs = await readRuns();
  for (const s of SCRIPTS) {
    const last = runs.find(r => r.script === s.script);
    if (last && !last.ok && osloDate(last.at) === todayKey()) {
      problems.push({ key: 'fail:' + s.script, text: `${s.label} feilet ${new Date(last.at).toLocaleTimeString('no-NO', { timeZone: 'Europe/Oslo', hour: '2-digit', minute: '2-digit' })}: ${String(last.summary).split('\n').pop().slice(0, 160)}` });
    }
  }

  if (minutes >= 10 * 60) {
    // Cafe M legger ikke ut meny hver dag - det skal ikke gi varsel
    const empty = places.filter(p => p.source === 'none' && !OPTIONAL_PLACES.has(p.id)
      && !specialClosed(special, todayKey(), p.id)).map(p => p.name);
    if (empty.length) {
      problems.push({ key: 'empty:' + empty.join(','), text: `Ingen meny for: ${empty.join(', ')}. Skriv den inn under Nødmodus i /admin.` });
    }
    // Dagsmenyen er hentet, men fant ikke noe for en lunsjkantine
    const fallback = dailyFresh
      ? places.filter(p => p.source === 'weekly' && !p.weeklySource && !OPTIONAL_PLACES.has(p.id)).map(p => p.name)
      : [];
    if (fallback.length) {
      problems.push({ key: 'fallback:' + fallback.join(','), text: `Fant ikke dagens meny for: ${fallback.join(', ')}. Viser ukesmenyen i stedet.` });
    }
  }
  return problems;
}

async function sendAlert(title, body, tags, priority = 'default') {
  if (NTFY_ALERT === 'off') return;
  try {
    const r = await fetch(`${NTFY_URL}/${encodeURIComponent(NTFY_ALERT)}`, {
      method: 'POST',
      // Title må være ren ASCII - æøå og emoji går i body/tags
      headers: { 'Content-Type': 'text/plain; charset=utf-8', Title: title, Tags: tags, Priority: priority },
      body
    });
    if (!r.ok) throw new Error(`ntfy ${r.status}`);
  } catch (e) {
    console.error('Driftsvarsel feilet:', e.message);
  }
}

async function readAlerts() {
  try {
    const s = JSON.parse(await fs.readFile(ALERT_FILE, 'utf-8'));
    if (s.date === todayKey()) return s;
  } catch {}
  return { date: todayKey(), active: {} };
}

async function runHealthCheck() {
  try {
    const problems = await healthProblems();
    const state = await readAlerts();
    const now = new Set(problems.map(p => p.key));

    for (const p of problems) {
      if (state.active[p.key]) continue;
      await sendAlert('Lunsjmeny: problem', p.text, 'warning', 'high');
      state.active[p.key] = p.text;
    }
    for (const [key, text] of Object.entries(state.active)) {
      if (now.has(key)) continue;
      await sendAlert('Lunsjmeny: OK', 'Løst: ' + text, 'white_check_mark');
      delete state.active[key];
    }
    await fs.writeFile(ALERT_FILE, JSON.stringify(state, null, 2), 'utf-8');
  } catch (e) {
    console.error('Helsesjekk feilet:', e);
  }
}

setTimeout(runHealthCheck, 60 * 1000);   // ett minutt etter oppstart
setInterval(runHealthCheck, HEALTH_EVERY_MS);

app.get('/api/admin/health', requireAdmin, async (req, res) => {
  res.json({ topic: NTFY_ALERT, problems: await healthProblems() });
});

app.post('/api/admin/health/test', requireAdmin, async (req, res) => {
  if (NTFY_ALERT === 'off') return res.status(400).json({ error: 'Varsler er skrudd av (NTFY_ALERT=off)' });
  await sendAlert('Lunsjmeny: testvarsel', 'Testvarsel fra /admin. Varslene kommer hit.', 'bell');
  res.json({ ok: true, topic: NTFY_ALERT });
});

// ---------------------------------------------------------------- statistikk
//
// Egen, anonym bruksstatistikk i stedet for Google Analytics. Ingen cookies,
// ingen IP-adresser lagres. Unike besøk telles med en hash av IP + nettleser
// og et salt som byttes hver dag, så samme person kan ikke følges over dager.
// Alt lagres som tall per dag i stats.json og beholdes i STATS_KEEP_DAYS dager.

const STATS_FILE = path.join(__dirname, 'stats.json');
const STATS_KEEP_DAYS = 120;
const STATS_FLUSH_MS = 60 * 1000;
const STATS_LIMIT_PER_CLIENT = 300; // hendelser per klient per dag

const STAT_EVENTS = new Set([
  'dag', 'sprak', 'allergener', 'se_menyen', 'middagsfane', 'kart', 'hjul',
  'kopier', 'push_pa', 'push_av', 'tilbakemelding', 'installer',
  'sesong_av', 'sesong_pa', 'vaer_av', 'vaer_pa', 'gruppe_ny', 'gruppe_med', 'tilfeldig_lunsj', 'hendelse', 'gruppe_dialog', 'tilfeldig_dialog', 'spis_sammen', 'teams_chat', 'flere_valg', 'innspill_apne', 'om_siden', 'banner_lukk', 'pynt_meny', 'kantinekort', 'iss_meny', 'webex_gruppe', 'mork_modus', 'stem', 'kafeer', 'allergifilter', 'sok', 'favoritt'
]);
const STAT_PLACES = new Set(['m', 'fresh4you', 'bakern', 'cafem', 'dinner', '']);
const STAT_DAYS = new Set(['mon', 'tue', 'wed', 'thu', 'fri']);
const BOT_EVENTS = new Set([
  'lunsj', 'middag', 'bakern', 'meny', 'allergi', 'imorgen', 'ukedag',
  'kantine', 'cafem', 'gjovik', 'kaffe', 'hjelp', 'favoritt', 'sok', 'favoritt_sendt',
  'knapp_middag', 'knapp_allergi', 'knapp_oppdater', 'knapp_bakern', 'knapp_cafem', 'knapp_annet', 'paaminnelse', 'knapp',
  'paaminnelse_sendt', 'morgenpost', 'annet', 'knapp_i_morgen', 'streetfood', 'ukesrapport', 'easteregg', 'lunch', 'bli_med', 'lagt_til_space'
]);

let stats = null;
let statsDirty = false;
const statsHits = new Map(); // klientnøkkel -> { date, n }

function loadStats() {
  if (stats) return stats;
  try {
    stats = JSON.parse(readFileSync(STATS_FILE, 'utf-8'));
  } catch {
    stats = {};
  }
  stats.days ||= {};
  stats.salt ||= { date: '', value: '' };
  stats.seen ||= { date: '', keys: [] };
  return stats;
}

function statsDay(date = todayKey()) {
  const s = loadStats();
  if (s.salt.date !== date) {
    s.salt = { date, value: randomUUID() };
    s.seen = { date, keys: [] };
  }
  return (s.days[date] ||= {
    views: 0, uniques: 0, hours: {}, lang: {}, viewDay: {}, devices: {},
    app: 0, events: {}, places: {}, votes: {}, bot: {}
  });
}

const statsSeenSet = () => {
  const s = loadStats();
  if (!s._set || s._setDate !== s.seen.date) {
    s._set = new Set(s.seen.keys);
    s._setDate = s.seen.date;
  }
  return s._set;
};

function bump(obj, key, n = 1) {
  obj[key] = (obj[key] || 0) + n;
}

function osloHour() {
  return Number(new Date().toLocaleString('en-GB', { timeZone: 'Europe/Oslo', hour: '2-digit', hour12: false })) % 24;
}

function pruneStats() {
  const s = loadStats();
  const cutoff = new Date(Date.now() - STATS_KEEP_DAYS * 86400000).toLocaleDateString('sv-SE', { timeZone: 'Europe/Oslo' });
  for (const d of Object.keys(s.days)) if (d < cutoff) delete s.days[d];
}

async function flushStats() {
  if (!statsDirty || !stats) return;
  statsDirty = false;
  pruneStats();
  const { _set, _setDate, ...rest } = stats;
  try {
    await fs.writeFile(STATS_FILE, JSON.stringify(rest), 'utf-8');
  } catch (e) {
    console.error('Kunne ikke lagre statistikk:', e.message);
  }
}

setInterval(flushStats, STATS_FLUSH_MS);
for (const sig of ['SIGTERM', 'SIGINT']) {
  process.once(sig, async () => { await flushStats(); process.exit(0); });
}

function statsRateExceeded(req) {
  const key = clientKey(req);
  const today = todayKey();
  const hit = statsHits.get(key);
  if (!hit || hit.date !== today) {
    if (statsHits.size > 20000) statsHits.clear();
    statsHits.set(key, { date: today, n: 1 });
    return false;
  }
  hit.n += 1;
  return hit.n > STATS_LIMIT_PER_CLIENT;
}

// Kalles fra stemme-endepunktet: dagens stemmetall kopieres inn i historikken,
// siden state.json nullstilles hver midnatt.
function statsRecordVotes(votes) {
  const day = statsDay();
  day.votes = { ...votes };
  statsDirty = true;
}

// sendBeacon sender text/plain, så vi tar imot rå tekst også.
app.post('/api/stats', express.text({ type: '*/*', limit: '2kb' }), (req, res) => {
  res.status(204).end();
  try {
    if (!originAllowed(req)) return;
    if (/bot|crawl|spider|preview|headless/i.test(req.headers['user-agent'] || '')) return;
    if (statsRateExceeded(req)) return;

    const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const day = statsDay();

    if (b.t === 'view') {
      day.views += 1;
      bump(day.hours, osloHour());
      bump(day.lang, b.lang === 'en' ? 'en' : 'no');
      bump(day.devices, b.mobile ? 'mobil' : 'pc');
      if (b.app) day.app += 1;
      const vd = String(b.day || '');
      if (STAT_DAYS.has(vd)) bump(day.viewDay, vd);

      // Mange på kontornettet deler samme utgående IP og samme nettleserversjon.
      // Skjermstørrelse, språk og tidssone fra nettleseren skiller dem bedre.
      // Verdiene brukes bare i hashen og lagres aldri.
      const fp = String(b.fp || '').slice(0, 200);
      const key = hashKey(stats.salt.value + '|' + clientKey(req) + '|' + fp);
      const seen = statsSeenSet();
      if (!seen.has(key)) {
        seen.add(key);
        stats.seen.keys.push(key);
        day.uniques += 1;
      }
    } else if (b.t === 'event') {
      const e = String(b.e || '');
      if (!STAT_EVENTS.has(e)) return;
      bump(day.events, e);
      const p = String(b.p || '');
      if (p && STAT_PLACES.has(p)) bump(day.places, e + ':' + p);
    } else {
      return;
    }
    statsDirty = true;
  } catch {
    // Ugyldig innhold ignoreres stille - statistikk skal aldri gi feil.
  }
});

// Webex-boten melder fra om kommandoer. Bare lokale kall godtas (boten går
// på samme server); kall via Cloudflare har x-forwarded-for og avvises.
app.post('/api/stats/bot', (req, res) => {
  const ip = req.socket.remoteAddress || '';
  const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(ip);
  if (!local || req.headers['x-forwarded-for'] || req.headers['cf-connecting-ip']) {
    return res.status(403).json({ error: 'kun lokalt' });
  }
  const e = String(req.body?.e || '');
  if (!BOT_EVENTS.has(e)) return res.status(400).json({ error: 'ukjent hendelse' });
  bump(statsDay().bot, e);
  statsDirty = true;
  res.json({ ok: true });
});

// ---- ukesrapport (hentes av Webex-boten hver mandag)

function addDays(dateStr, n) {
  const d = new Date(dateStr + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function isoWeek(dateStr) {
  const d = new Date(dateStr + 'T12:00:00Z');
  const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day + 3);
  const firstThu = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  return 1 + Math.round(((d - firstThu) / 86400000 - 3 + ((firstThu.getUTCDay() + 6) % 7)) / 7);
}

function sumKey(days, key) {
  const out = {};
  days.forEach(d => Object.entries(d?.[key] || {}).forEach(([k, v]) => { out[k] = (out[k] || 0) + v; }));
  return out;
}

// Mandag-søndag i uka som starter på `monday`
function weekSummary(monday) {
  loadStats();
  const dates = [...Array(7)].map((_, i) => addDays(monday, i));
  const days = dates.map(d => stats.days[d] || null);
  const weekdays = dates.slice(0, 5).map((d, i) => ({ date: d, uniques: days[i]?.uniques || 0, views: days[i]?.views || 0 }));
  const withData = weekdays.filter(d => d.views > 0);
  const avg = withData.length ? Math.round(withData.reduce((a, d) => a + d.uniques, 0) / withData.length) : null;
  const best = weekdays.reduce((m, d) => (d.uniques > (m?.uniques || 0) ? d : m), null);
  const views = days.reduce((a, d) => a + (d?.views || 0), 0);
  const hours = sumKey(days, 'hours');
  const topHour = Object.entries(hours).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  return {
    week: isoWeek(monday), from: dates[0], to: dates[6],
    weekdays, avgWeekday: avg, daysWithData: withData.length, best, views,
    app: days.reduce((a, d) => a + (d?.app || 0), 0),
    devices: sumKey(days, 'devices'), lang: sumKey(days, 'lang'),
    topHour: topHour == null ? null : Number(topHour),
    votes: sumKey(days, 'votes'), events: sumKey(days, 'events'),
    bot: sumKey(days, 'bot'), feedback: sumKey(days, 'feedback')
  };
}

// Bare lokale kall (boten på samme server), som /api/stats/bot
app.get('/api/stats/weekly', async (req, res) => {
  const ip = req.socket.remoteAddress || '';
  const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(ip);
  if (!local || req.headers['x-forwarded-for'] || req.headers['cf-connecting-ip']) {
    return res.status(403).json({ error: 'kun lokalt' });
  }
  // Forrige hele uke (mandag-søndag), og uka før den til sammenligning
  const today = todayKey();
  const dow = (new Date(today + 'T12:00:00Z').getUTCDay() + 6) % 7;
  const thisMonday = addDays(today, -dow);
  const lastMonday = addDays(thisMonday, -7);
  let pushSubs = null;
  try { pushSubs = Object.keys(await readSubs()).length; } catch {}
  // Skrevne innspill fra uka (nyeste først) og hvor mange som er ulest totalt
  const fb = await readFeedback();
  const weekEnd = addDays(lastMonday, 7);
  const feedbackTexts = fb.filter(f => {
    const d = new Date(f.at).toLocaleDateString('sv-SE', { timeZone: 'Europe/Oslo' });
    return d >= lastMonday && d < weekEnd;
  }).map(f => f.message);
  res.json({ ...weekSummary(lastMonday), prev: weekSummary(addDays(lastMonday, -7)), pushSubs,
    feedbackTexts, feedbackUnread: fb.filter(f => !f.read).length });
});

app.get('/api/admin/stats', requireAdmin, (req, res) => {
  const n = Math.min(Math.max(parseInt(req.query.days, 10) || 30, 1), STATS_KEEP_DAYS);
  statsDay(); // sørger for at i dag finnes
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000).toLocaleDateString('sv-SE', { timeZone: 'Europe/Oslo' });
    const day = stats.days[d];
    out.push({ date: d, ...(day || { views: 0, uniques: 0, hours: {}, lang: {}, viewDay: {}, devices: {}, app: 0, events: {}, places: {}, votes: {}, bot: {} }) });
  }
  // Første dag med data var bare delvis (statistikken startet midt på dagen)
  const since = Object.keys(stats.days).filter(d => stats.days[d].views > 0).sort()[0] || null;
  res.json({ days: out, keepDays: STATS_KEEP_DAYS, since, today: todayKey() });
});

// ---------------------------------------------------------------- menyarkiv
//
// Dagens meny lagres i archive/ÅÅÅÅ-MM-DD.json (hverdager, oppdateres til
// kl. 16 så rettelser kommer med). Brukes til «Når var det sist …?» på siden
// og i boten, og til favorittvarsler.

const ARCHIVE_DIR = path.join(__dirname, 'archive');
const ARCHIVE_PLACES = ['fresh4you', 'm', 'cafem', 'bakern', 'dinner'];
let archiveCache = null; // { date: {places} }

/** Dagens retter per sted, i samme rekkefølge som på siden. */
async function todayMenu(lang = 'no', ids = ARCHIVE_PLACES) {
  let menu;
  try {
    menu = JSON.parse(await fs.readFile(MENU_JSON, 'utf-8'));
  } catch {
    return null;
  }
  const { weekday } = osloClock();
  if (weekday > 4) return null;
  const day = DAY_KEYS[weekday];
  const dailyFresh = osloDate(menu?.dailyUpdated) === todayKey();
  return ids.map(id => ({ id, name: menu.places?.[id]?.name || id, items: pushItems(menu, id, lang, day, dailyFresh) }))
    .filter(p => p.items.length);
}

async function archiveToday() {
  const { weekday, minutes } = osloClock();
  if (weekday > 4 || minutes < 9 * 60 || minutes > 16 * 60) return;
  const [no, en] = await Promise.all([todayMenu('no'), todayMenu('en')]);
  if (!no?.length) return;
  const places = {};
  for (const p of no) {
    places[p.id] = { name: p.name, no: p.items, en: en?.find(e => e.id === p.id)?.items || [] };
  }
  const file = path.join(ARCHIVE_DIR, todayKey() + '.json');
  const body = JSON.stringify({ date: todayKey(), places }, null, 1);
  try {
    if ((await fs.readFile(file, 'utf-8')) === body) return;
  } catch {}
  await fs.mkdir(ARCHIVE_DIR, { recursive: true });
  await fs.writeFile(file, body, 'utf-8');
  archiveCache = null;
}

setInterval(() => archiveToday().catch(e => console.error('Menyarkiv feilet:', e.message)), 15 * 60 * 1000);
setTimeout(() => archiveToday().catch(() => {}), 20 * 1000);

async function loadArchive() {
  if (archiveCache) return archiveCache;
  const out = {};
  try {
    for (const f of (await fs.readdir(ARCHIVE_DIR)).filter(f => /^\d{4}-\d{2}-\d{2}\.json$/.test(f))) {
      try { out[f.slice(0, 10)] = JSON.parse(await fs.readFile(path.join(ARCHIVE_DIR, f), 'utf-8')).places; } catch {}
    }
  } catch {}
  archiveCache = out;
  return out;
}

const normText = s => String(s || '').toLowerCase().normalize('NFC');

/** Ord man kan søke på: minst 3 tegn, maks 40. */
function cleanTerm(q) {
  const t = normText(q).replace(/\s+/g, ' ').trim();
  return t.length >= 3 && t.length <= 40 ? t : null;
}

/** Søk i arkivet (bakover) og i resten av ukesmenyen (framover). */
async function searchMenus(q, lang = 'no') {
  const term = cleanTerm(q);
  if (!term) return null;
  const archive = await loadArchive();
  const today = todayKey();
  const past = [];
  for (const date of Object.keys(archive).sort().reverse()) {
    for (const [id, p] of Object.entries(archive[date])) {
      const items = (lang === 'en' && p.en?.length ? p.en : p.no) || [];
      const dish = items.find(d => normText(d).includes(term))
        || (lang === 'en' ? (p.no || []).find(d => normText(d).includes(term)) : null);
      if (dish) past.push({ date, id, name: p.name, dish, today: date === today });
    }
    if (past.length >= 15) break;
  }
  // Framover: resten av denne uka fra ukesmenyene
  const upcoming = [];
  try {
    const menu = JSON.parse(await fs.readFile(MENU_JSON, 'utf-8'));
    const { weekday } = osloClock();
    for (let wd = weekday + 1; wd <= 4; wd++) {
      const day = DAY_KEYS[wd];
      for (const id of ARCHIVE_PLACES) {
        const week = menu.places?.[id]?.week;
        const items = (week?.[lang]?.[day]?.length ? week[lang][day] : week?.no?.[day]) || [];
        const dish = items.find(d => normText(d).includes(term));
        if (dish) upcoming.push({ date: addDays(today, wd - weekday), id, name: menu.places[id].name, dish });
      }
    }
  } catch {}
  return { q: term, past, upcoming };
}

const searchHits = new Map();
app.get('/api/menu/search', async (req, res) => {
  const key = clientKey(req), today = todayKey();
  const hit = searchHits.get(key);
  if (hit && hit.date === today && hit.n > 200) return res.status(429).json({ error: 'for mange søk' });
  if (searchHits.size > 20000) searchHits.clear();
  searchHits.set(key, { date: today, n: hit && hit.date === today ? hit.n + 1 : 1 });
  const result = await searchMenus(req.query.q, req.query.lang === 'en' ? 'en' : 'no');
  if (!result) return res.status(400).json({ error: 'Skriv minst 3 tegn' });
  const archive = await loadArchive();
  res.json({ ...result, since: Object.keys(archive).sort()[0] || null });
});

/** Favorittord som finnes i dagens meny: [{ word, id, name, dish }] */
function favoriteHits(menuToday, words) {
  const out = [];
  for (const w of words || []) {
    const term = cleanTerm(w);
    if (!term) continue;
    for (const p of menuToday || []) {
      const dish = p.items.find(d => normText(d).includes(term));
      if (dish && !out.some(o => o.id === p.id && o.dish === dish)) out.push({ word: term, id: p.id, name: p.name, dish });
    }
  }
  return out;
}

function cleanFavorites(list) {
  return [...new Set((Array.isArray(list) ? list : String(list || '').split(','))
    .map(cleanTerm).filter(Boolean))].slice(0, 10);
}

// Boten (lokalt) henter favoritt-treff og søk herfra
function isLocal(req) {
  const ip = req.socket.remoteAddress || '';
  return ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(ip)
    && !req.headers['x-forwarded-for'] && !req.headers['cf-connecting-ip'];
}

app.post('/api/favorites/match', async (req, res) => {
  if (!isLocal(req)) return res.status(403).json({ error: 'kun lokalt' });
  const menuToday = await todayMenu('no');
  res.json({ ready: !!menuToday?.length, hits: favoriteHits(menuToday, cleanFavorites(req.body?.words)) });
});

// ---------------------------------------------------------------- skjer på fornebu
//
// Hendelser på Fornebu (julegrantenning, fredagskaffe, foredrag ...). Legges
// inn i admin under «Fellesskap» og lagres i events.json. Vises på forsiden
// (i dag og de neste dagene) og i Webex-morgenposten.

const EVENTS_FILE = path.join(__dirname, 'events.json');
const EVENTS_MAX = 300;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const validDate = d => DATE_RE.test(d) && new Date(d + 'T12:00:00Z').toISOString().slice(0, 10) === d;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const cleanLine = (v, max) => String(v || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

async function readEvents() {
  try { return JSON.parse(await fs.readFile(EVENTS_FILE, 'utf-8')); } catch { return []; }
}

async function writeEvents(list) {
  // Gamle hendelser (eldre enn 60 dager) ryddes bort
  const cutoff = addDays(todayKey(), -60);
  const keep = list.filter(e => (e.end || e.date) >= cutoff)
    .sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''))).slice(-EVENTS_MAX);
  const tmp = EVENTS_FILE + '.tmp';
  await fs.writeFile(tmp, JSON.stringify(keep, null, 1), 'utf-8');
  await fs.rename(tmp, EVENTS_FILE);
  return keep;
}

function parseEvent(body) {
  const e = {
    title: cleanLine(body?.title, 90),
    titleEn: cleanLine(body?.titleEn, 90),
    date: String(body?.date || ''),
    end: String(body?.end || ''),
    time: String(body?.time || ''),
    endTime: String(body?.endTime || ''),
    place: cleanLine(body?.place, 80),
    desc: cleanLine(body?.desc, 300),
    link: cleanLine(body?.link, 300),
    emoji: cleanLine(body?.emoji, 4)
  };
  if (!e.title) return { error: 'Hendelsen må ha en tittel' };
  if (!validDate(e.date)) return { error: 'Ugyldig dato' };
  if (e.end && (!validDate(e.end) || e.end < e.date)) return { error: 'Ugyldig sluttdato' };
  if (e.end === e.date) e.end = '';
  if (e.time && !TIME_RE.test(e.time)) return { error: 'Ugyldig klokkeslett' };
  if (e.endTime && !TIME_RE.test(e.endTime)) return { error: 'Ugyldig sluttid' };
  if (e.link && !/^https?:\/\//i.test(e.link)) return { error: 'Lenken må starte med http:// eller https://' };
  return { event: e };
}

/** Hendelser som pågår mellom from og to (begge YYYY-MM-DD, inkludert). */
async function eventsBetween(from, to) {
  return (await readEvents()).filter(e => e.date <= to && (e.end || e.date) >= from);
}

/** Er hendelsen over? Sluttid hvis den finnes, ellers en time etter start,
 *  og uten klokkeslett varer den ut dagen. */
function eventOver(e, today, minutes) {
  const last = e.end || e.date;
  if (last < today) return true;
  if (last > today) return false;
  const endAt = e.endTime || (e.time ? null : '23:59');
  const endMin = endAt ? minutesOf(endAt) : minutesOf(e.time) + 60;
  return minutes > endMin;
}

// Åpent: forsiden og boten. Standard er resten av denne uka (til og med
// søndag); ?days=N gir i stedet i dag + N dager. Hendelser som er over, tas ut.
app.get('/api/events', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const today = todayKey();
  const { weekday, minutes } = osloClock();
  const to = req.query.days != null
    ? addDays(today, Math.min(Math.max(parseInt(req.query.days, 10) || 0, 0), 60))
    : addDays(today, 6 - weekday);
  const list = (await eventsBetween(today, to)).filter(e => !eventOver(e, today, minutes));
  res.json({ today, until: to, events: list.map(({ created, ...e }) => e) });
});

app.get('/api/admin/events', requireAdmin, async (req, res) => {
  const all = await readEvents();
  const today = todayKey();
  res.json({ upcoming: all.filter(e => (e.end || e.date) >= today), past: all.filter(e => (e.end || e.date) < today).reverse().slice(0, 20) });
});

app.post('/api/admin/events', requireAdmin, async (req, res) => {
  const { event, error } = parseEvent(req.body);
  if (error) return res.status(400).json({ error });
  const list = await readEvents();
  const id = String(req.body?.id || '');
  const existing = id && list.find(e => e.id === id);
  if (existing?.source === 'synergy') {
    // Endrer du en importert hendelse, blir den din: den hentes ikke på nytt
    await ignoreImported(existing.id);
    existing.source = 'manual';
  }
  if (existing) Object.assign(existing, event, { updated: new Date().toISOString() });
  else list.push({ id: randomUUID().slice(0, 8), ...event, created: new Date().toISOString() });
  await writeEvents(list);
  res.json({ ok: true });
});

app.delete('/api/admin/events/:id', requireAdmin, async (req, res) => {
  const list = await readEvents();
  const next = list.filter(e => e.id !== req.params.id);
  if (next.length === list.length) return res.status(404).json({ error: 'finnes ikke' });
  // Slettede Synergy-hendelser skal ikke komme tilbake ved neste henting
  if (req.params.id.startsWith('syn-')) await ignoreImported(req.params.id);
  await writeEvents(next);
  res.json({ ok: true });
});

// ---- arrangementer fra Synergy Fornebu (scrape_events.py)
//
// Hentes av serveren selv to ganger om dagen (ingen cron trengs), og fra
// admin med «Hent fra Synergy nå».

const EVENTS_IGNORE_FILE = path.join(__dirname, 'events-ignore.json');

async function ignoreImported(id) {
  let list = [];
  try { list = JSON.parse(await fs.readFile(EVENTS_IGNORE_FILE, 'utf-8')); } catch {}
  if (!list.includes(id)) list.push(id);
  await fs.writeFile(EVENTS_IGNORE_FILE, JSON.stringify(list.slice(-500), null, 1), 'utf-8');
}

let importRunning = false;
async function importEvents(trigger) {
  if (importRunning) throw new Error('Hentingen kjører allerede');
  importRunning = true;
  try {
    return await runPython(['scrape_events.py'], { timeout: 90000, trigger });
  } finally {
    importRunning = false;
  }
}

async function importIfDue() {
  const { minutes } = osloClock();
  if (minutes < 6 * 60 || minutes > 22 * 60) return;
  const last = (await readRuns()).find(r => r.script === 'scrape_events.py');
  if (last && Date.now() - new Date(last.at).getTime() < 11 * 3600 * 1000) return;
  try { await importEvents('server'); } catch (e) { console.error('Synergy-import feilet:', e.message.slice(0, 300)); }
}
setInterval(importIfDue, 30 * 60 * 1000);
setTimeout(importIfDue, 90 * 1000);

app.post('/api/admin/events/import', requireAdmin, async (req, res) => {
  try {
    const out = await importEvents('admin');
    res.json({ ok: true, output: out.trim() });
  } catch (e) {
    res.status(500).json({ error: e.message.slice(0, 1500) });
  }
});

// ---------------------------------------------------------------- lunsj sammen
//
// «Hva skal vi spise?» for grupper og tilfeldig lunsj, samme mekanikk:
// - En gruppe har navn, klokkeslett og medlemmer. Medlemmene stemmer på sted,
//   og flest stemmer vinner. Gruppen deles med en lenke (/?gruppe=abc123).
// - Åpne grupper vises på forsiden, så hvem som helst kan bli med.
// - «Finn lunsjpartner»: man melder seg på et tidspunkt (11:00, 11:30, 12:00).
//   En halvtime før lages tilfeldige grupper på 2-4 av dem som har meldt seg på.
//
// Alt gjelder bare i dag og slettes ved midnatt. Navnet man oppgir vises for
// de andre i gruppen. Hver nettleser har en hemmelig id («me») som brukes til
// å stemme og forlate - den vises aldri til andre.

const GROUPS_FILE = path.join(__dirname, 'groups.json');
const RANDOM_SLOTS = ['10:30', '11:00', '11:30', '12:00', '12:30'];
const MATCH_BEFORE_MIN = 30;
const GROUP_MAX_MEMBERS = 12;
// Innstillinger for tilfeldig lunsj (settes i admin). maxSize 0 = ingen grense:
// alle som er påmeldt samme tidspunkt havner i én gruppe.
const COMMUNITY_FILE = path.join(__dirname, 'community.json');
async function readCommunity() {
  // showVotes: «Jeg spiser her» på kortene. Av som standard - få brukte den.
  try { return { randomMaxSize: 0, showVotes: false, ...JSON.parse(await fs.readFile(COMMUNITY_FILE, 'utf-8')) }; }
  catch { return { randomMaxSize: 0, showVotes: false }; }
}
const groupHits = new Map();
let groupsState = null;

const minutesOf = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const cleanMe = v => (/^[a-z0-9-]{16,64}$/i.test(String(v || '')) ? String(v) : null);

async function loadGroups() {
  if (!groupsState) {
    try { groupsState = JSON.parse(await fs.readFile(GROUPS_FILE, 'utf-8')); } catch { groupsState = {}; }
  }
  if (groupsState.date !== todayKey()) {
    // Ny dag: påmeldinger gjort i går kveld (eller før helgen) for i dag flyttes inn
    const carry = groupsState.next?.date === todayKey() ? groupsState.next.pool : {};
    groupsState = { date: todayKey(), groups: {}, pool: carry || {}, matched: {}, matchedMe: [], next: null };
  }
  groupsState.matchedMe ||= [];
  return groupsState;
}

const hhmm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const slotClosed = (st, slot, minutes) => !!st.matched[slot] || minutes >= minutesOf(slot) - MATCH_BEFORE_MIN;

/** Hvilken dag påmeldingen gjelder: i dag så lenge et tidspunkt er åpent,
 *  ellers neste hverdag (f.eks. i kveld for i morgen, eller fredag for mandag). */
function signupDay(st) {
  const { weekday, minutes } = osloClock();
  if (weekday <= 4 && RANDOM_SLOTS.some(s => !slotClosed(st, s, minutes))) return { date: st.date, today: true };
  const next = addDays(st.date, weekday >= 4 ? 7 - weekday : 1);
  if (st.next?.date !== next) st.next = { date: next, pool: {} };
  return { date: next, today: false };
}

async function saveGroups() {
  const tmp = GROUPS_FILE + '.tmp';
  await fs.writeFile(tmp, JSON.stringify(groupsState), 'utf-8');
  await fs.rename(tmp, GROUPS_FILE);
}

function groupRateLimited(req, max = 30) {
  const key = clientKey(req), today = todayKey();
  const hit = groupHits.get(key);
  if (groupHits.size > 20000) groupHits.clear();
  if (!hit || hit.date !== today) { groupHits.set(key, { date: today, n: 1 }); return false; }
  hit.n += 1;
  return hit.n > max;
}

function tally(group) {
  const votes = {};
  group.members.forEach(m => { if (m.vote) votes[m.vote] = (votes[m.vote] || 0) + 1; });
  const top = Object.entries(votes).sort((a, b) => b[1] - a[1]);
  const winner = top.length && (top.length === 1 || top[0][1] > top[1][1]) ? top[0][0] : null;
  return { votes, winner, tie: top.length > 1 && top[0][1] === top[1][1] };
}

/** Det andre får se av en gruppe - aldri medlemmenes hemmelige id. */
// Valgfri e-post per medlem. Brukes bare til Teams-lenken for gruppen, og
// sendes bare til de som er med i gruppen - aldri i åpne lister.
function cleanEmail(v) {
  const e = String(v || '').trim().toLowerCase().slice(0, 120);
  return /^[^\s@<>,;"'()]+@[^\s@<>,;"'()]+\.[a-z]{2,}$/.test(e) ? e : '';
}

/** Teams-lenke som åpner en gruppechat med de andre i gruppen (som har oppgitt e-post). */
function teamsLink(g, me) {
  const mine = g.members.find(m => m.me === me);
  const others = [...new Set(g.members.filter(m => m.me !== me && m.email && m.email !== mine?.email).map(m => m.email))];
  if (!others.length) return '';
  const topic = g.random ? `Lunsj kl. ${g.time}` : `${g.name} - lunsj kl. ${g.time}`;
  // Teams vil ha @ ukodet; e-postene er allerede vasket for tegn som , & og mellomrom
  return `https://teams.microsoft.com/l/chat/0/0?users=${others.map(e => e.replace(/\+/g, '%2B')).join(',')}` +
    (others.length > 1 ? `&topicName=${encodeURIComponent(topic)}` : '');
}

function publicGroup(g, me) {
  const isMember = !!me && g.members.some(m => m.me === me);
  return {
    teams: isMember ? teamsLink(g, me) : '',
    emailCount: isMember ? g.members.filter(m => m.email).length : 0,
    myEmail: isMember ? !!g.members.find(m => m.me === me)?.email : false,
    id: g.id, name: g.name, time: g.time, open: g.open, random: !!g.random, place: g.place || '',
    members: g.members.map(m => ({ name: m.name, vote: m.vote || null, mine: !!me && m.me === me })),
    isMember: !!me && g.members.some(m => m.me === me),
    isOwner: !!me && g.owner === me,
    ...tally(g)
  };
}

// Tilfeldig lunsj: sett sammen grupper en halvtime før hvert tidspunkt.
// Man kan melde seg på flere tidspunkter. Den som blir satt i en gruppe,
// tas ut av de senere tidspunktene. Er man alene på et tidspunkt, venter man
// på det neste man har valgt - og først etter det siste får man beskjed.
async function matchRandom() {
  const st = await loadGroups();
  const { weekday, minutes } = osloClock();
  if (weekday > 4) return;
  let changed = false;
  const done = new Set(st.matchedMe);
  for (const slot of RANDOM_SLOTS) {
    if (st.matched[slot] || minutes < minutesOf(slot) - MATCH_BEFORE_MIN) continue;
    const pool = (st.pool[slot] || []).filter(p => !done.has(p.me));
    st.matched[slot] = { at: new Date().toISOString(), groups: [], alone: [] };
    changed = true;
    if (pool.length < 2) {
      // Alene: bare «ingen fant deg» hvis dette var siste tidspunkt man valgte
      st.matched[slot].alone = pool.filter(p => !RANDOM_SLOTS.some(s =>
        minutesOf(s) > minutesOf(slot) && (st.pool[s] || []).some(q => q.me === p.me))).map(p => p.me);
      continue;
    }
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    // Uten grense: alle i én gruppe. Med grense: så jevne grupper som mulig,
    // og aldri noen alene (blir det en rest på 1, legges den til en annen gruppe).
    const n = pool.length;
    const max = (await readCommunity()).randomMaxSize;
    const count = max >= 2 ? Math.ceil(n / max) : 1;
    let buckets = Array.from({ length: count }, () => []);
    pool.forEach((p, i) => buckets[i % count].push(p));
    const single = buckets.findIndex(b => b.length === 1);
    if (single >= 0 && buckets.length > 1) {
      const [lonely] = buckets.splice(single, 1);
      buckets[0].push(...lonely);
    }
    buckets.forEach((b, i) => {
      const id = randomUUID().replace(/-/g, '').slice(0, 10);
      st.groups[id] = {
        // Uten grense er gruppen åpen, så de som kommer etter kan bli med
        id, name: `Tilfeldig lunsj ${slot}` + (buckets.length > 1 ? ` (${i + 1})` : ''), time: slot, open: !(max >= 2), random: true,
        owner: null, created: new Date().toISOString(),
        members: b.map(p => ({ me: p.me, name: p.name, email: p.email || '', vote: null, joined: new Date().toISOString() }))
      };
      st.matched[slot].groups.push(id);
      b.forEach(p => { done.add(p.me); st.matchedMe.push(p.me); });
    });
    console.log(`Tilfeldig lunsj ${slot}: ${n} personer i ${buckets.length} gruppe(r)`);
  }
  if (changed) await saveGroups();
}
setInterval(() => matchRandom().catch(e => console.error('Tilfeldig lunsj feilet:', e.message)), 60 * 1000);

// Oversikt: åpne grupper, puljen og «mine» grupper
app.get('/api/groups', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const st = await loadGroups();
  const me = cleanMe(req.query.me);
  const { minutes } = osloClock();
  const groups = Object.values(st.groups);
  const day = signupDay(st);
  const pool = day.today ? st.pool : st.next.pool;
  const done = new Set(st.matchedMe);
  // Tidspunkter jeg venter på (i dag: bare de som ikke er satt sammen ennå)
  const mySlots = me ? RANDOM_SLOTS.filter(s => (pool[s] || []).some(p => p.me === me)
    && !(day.today && (st.matched[s] || done.has(me)))) : [];
  const myAlone = me ? RANDOM_SLOTS.find(s => st.matched[s]?.alone?.includes(me)) || null : null;
  res.json({
    date: st.date,
    open: groups.filter(g => g.open && minutesOf(g.time) + 60 > minutes).map(g => publicGroup(g, me)),
    mine: me ? groups.filter(g => g.members.some(m => m.me === me)).map(g => publicGroup(g, me)) : [],
    signup: { date: day.date, today: day.today },
    maxSize: (await readCommunity()).randomMaxSize,
    // Hvem som har meldt seg på hvert tidspunkt (vises for alle, så man ser at
    // det er noen å spise med). De som alt er satt i en gruppe tidligere i dag, telles ikke.
    slots: RANDOM_SLOTS.map(s => ({
      time: s,
      count: (pool[s] || []).filter(p => !(day.today && done.has(p.me))).length,
      names: (pool[s] || []).filter(p => !(day.today && done.has(p.me))).map(p => p.name),
      group: day.today ? (st.matched[s]?.groups?.[0] || null) : null,
      closesAt: hhmm(minutesOf(s) - MATCH_BEFORE_MIN),
      closed: day.today && slotClosed(st, s, minutes),
      mine: mySlots.includes(s)
    })),
    mySlots, myPool: mySlots[0] || null, myAlone
  });
});

app.get('/api/groups/:id', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const st = await loadGroups();
  const g = st.groups[req.params.id];
  if (!g) return res.status(404).json({ error: 'Gruppen finnes ikke (lenger). Grupper gjelder bare i dag.' });
  res.json(publicGroup(g, cleanMe(req.query.me)));
});

app.post('/api/groups', async (req, res) => {
  if (!originAllowed(req)) return res.status(403).json({ error: 'forbudt' });
  if (groupRateLimited(req, 15)) return res.status(429).json({ error: 'For mange grupper i dag' });
  const me = cleanMe(req.body?.me);
  const name = cleanLine(req.body?.name, 60);
  const group = cleanLine(req.body?.group, 50) || 'Lunsj';
  const time = String(req.body?.time || '');
  if (!me || !name) return res.status(400).json({ error: 'Skriv inn navnet ditt' });
  if (!TIME_RE.test(time)) return res.status(400).json({ error: 'Velg et klokkeslett' });
  const st = await loadGroups();
  const id = randomUUID().replace(/-/g, '').slice(0, 10);
  st.groups[id] = {
    id, name: group, time, open: !!req.body?.open, random: false, owner: me, created: new Date().toISOString(),
    members: [{ me, name, email: cleanEmail(req.body?.email), vote: null, joined: new Date().toISOString() }]
  };
  await saveGroups();
  bump(statsDay().events, 'gruppe_ny'); statsDirty = true;
  res.json(publicGroup(st.groups[id], me));
});

app.post('/api/groups/:id/:action', async (req, res) => {
  if (!originAllowed(req)) return res.status(403).json({ error: 'forbudt' });
  if (groupRateLimited(req, 200)) return res.status(429).json({ error: 'For mange forespørsler' });
  const st = await loadGroups();
  const g = st.groups[req.params.id];
  if (!g) return res.status(404).json({ error: 'Gruppen finnes ikke (lenger)' });
  const me = cleanMe(req.body?.me);
  if (!me) return res.status(400).json({ error: 'mangler id' });
  const member = g.members.find(m => m.me === me);
  switch (req.params.action) {
    case 'join': {
      const name = cleanLine(req.body?.name, 60);
      if (!name) return res.status(400).json({ error: 'Skriv inn navnet ditt' });
      const email = cleanEmail(req.body?.email);
      if (member) { member.name = name; member.email = email; }
      else {
        if (g.members.length >= (g.random ? 100 : GROUP_MAX_MEMBERS)) return res.status(409).json({ error: 'Gruppen er full' });
        g.members.push({ me, name, email, vote: null, joined: new Date().toISOString() });
        bump(statsDay().events, 'gruppe_med'); statsDirty = true;
      }
      break;
    }
    case 'vote': {
      if (!member) return res.status(403).json({ error: 'Bli med i gruppen først' });
      const place = String(req.body?.place || '');
      if (place && !VOTE_PLACES.has(place)) return res.status(400).json({ error: 'Ukjent sted' });
      member.vote = place || null;
      break;
    }
    case 'leave': {
      if (!member) break;
      g.members = g.members.filter(m => m.me !== me);
      if (!g.members.length) delete st.groups[g.id];
      else if (g.owner === me) g.owner = g.members[0].me;
      break;
    }
    case 'settings': {
      if (g.owner !== me) return res.status(403).json({ error: 'Bare den som laget gruppen kan endre den' });
      if (req.body?.time && TIME_RE.test(req.body.time)) g.time = req.body.time;
      if ('open' in (req.body || {})) g.open = !!req.body.open;
      if ('place' in (req.body || {})) g.place = cleanLine(req.body.place, 60);
      break;
    }
    default:
      return res.status(404).json({ error: 'ukjent handling' });
  }
  await saveGroups();
  res.json(st.groups[g.id] ? publicGroup(st.groups[g.id], me) : { left: true });
});

// Tilfeldig lunsj: meld deg på ett eller flere tidspunkter (erstatter forrige
// valg). Tom liste = meld av. Gjelder i dag, eller neste hverdag når dagens
// påmelding er stengt.
app.post('/api/random', async (req, res) => {
  if (!originAllowed(req)) return res.status(403).json({ error: 'forbudt' });
  if (groupRateLimited(req, 100)) return res.status(429).json({ error: 'For mange forespørsler' });
  const me = cleanMe(req.body?.me);
  const name = cleanLine(req.body?.name, 60);
  const email = cleanEmail(req.body?.email);
  const wanted = [...new Set((Array.isArray(req.body?.slots) ? req.body.slots : [req.body?.slot]).filter(Boolean).map(String))];
  if (!me) return res.status(400).json({ error: 'mangler id' });
  if (wanted.some(s => !RANDOM_SLOTS.includes(s))) return res.status(400).json({ error: 'Ukjent tidspunkt' });
  const st = await loadGroups();
  const { minutes } = osloClock();
  const day = signupDay(st);
  const pool = day.today ? st.pool : st.next.pool;
  if (day.today && wanted.some(s => slotClosed(st, s, minutes))) {
    return res.status(409).json({ error: 'Påmeldingen til et av tidspunktene er stengt' });
  }
  if (wanted.length && !name) return res.status(400).json({ error: 'Skriv inn navnet ditt' });
  for (const s of RANDOM_SLOTS) {
    if (day.today && slotClosed(st, s, minutes)) continue;   // allerede satt sammen - ikke rør
    pool[s] = (pool[s] || []).filter(p => p.me !== me);
    if (wanted.includes(s)) pool[s].push({ me, name, email, at: new Date().toISOString() });
  }
  if (wanted.length) { bump(statsDay().events, 'tilfeldig_lunsj'); statsDirty = true; }
  await saveGroups();
  res.json({ ok: true, date: day.date, slots: wanted });
});

app.get('/api/admin/groups', requireAdmin, async (req, res) => {
  const st = await loadGroups();
  res.json({
    groups: Object.values(st.groups).map(g => ({ id: g.id, name: g.name, time: g.time, open: g.open, random: !!g.random, members: g.members.map(m => m.name) })),
    pool: Object.fromEntries(RANDOM_SLOTS.map(s => [s, (st.pool[s] || []).length])),
    next: st.next ? { date: st.next.date, pool: Object.fromEntries(RANDOM_SLOTS.map(s => [s, (st.next.pool[s] || []).length])) } : null
  });
});

app.get('/api/admin/special-hours', requireAdmin, async (req, res) => res.json(await readSpecial()));

app.post('/api/admin/special-hours', requireAdmin, async (req, res) => {
  const isDate = v => /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(new Date(v + 'T12:00:00'));
  const isHours = v => v === '' || v === 'closed' || /^\d{1,2}[:.]\d{2}\s*[–-]\s*\d{1,2}[:.]\d{2}$/.test(v);
  const periods = [];
  for (const raw of Array.isArray(req.body?.periods) ? req.body.periods.slice(0, 60) : []) {
    const label = String(raw.label || '').trim().slice(0, 40);
    const from = String(raw.from || '').trim();
    const to = String(raw.to || '').trim() || from;
    if (!isDate(from) || !isDate(to) || to < from) {
      return res.status(400).json({ error: `Ugyldige datoer for «${label || 'uten navn'}»` });
    }
    const places = {};
    for (const id of SPECIAL_PLACES) {
      const v = raw.places?.[id] || {};
      let hours = String(v.hours || '').trim().toLowerCase() === 'stengt' ? 'closed' : String(v.hours || '').trim();
      hours = hours.replace(/\s*[–-]\s*/, ' – ').replace(/(\d)\.(\d)/g, '$1:$2');
      if (!isHours(hours)) return res.status(400).json({ error: `Ugyldig tid «${v.hours}» (${label}). Skriv f.eks. 10:30 – 14:00 eller stengt` });
      const note = String(v.note || '').trim().slice(0, 80);
      if (hours || note) places[id] = { hours, ...(note ? { note } : {}) };
    }
    periods.push({ id: String(raw.id || randomUUID().slice(0, 8)).slice(0, 40), label, from, to, places });
  }
  periods.sort((a, b) => a.from.localeCompare(b.from));
  await fs.writeFile(SPECIAL_FILE, JSON.stringify({ periods }, null, 2), 'utf-8');
  res.json({ periods });
});

app.get('/api/admin/community', requireAdmin, async (req, res) => res.json(await readCommunity()));

app.post('/api/admin/community', requireAdmin, async (req, res) => {
  // Hvert felt er valgfritt, så skjemaene i admin kan lagre hver sin del
  const next = await readCommunity();
  if ('randomMaxSize' in (req.body || {})) {
    const raw = req.body.randomMaxSize;
    const max = raw === '' || raw == null ? 0 : parseInt(raw, 10);
    if (!Number.isInteger(max) || max < 0 || max === 1 || max > 50) {
      return res.status(400).json({ error: 'Skriv et tall fra 2 til 50, eller la feltet stå tomt for ingen grense' });
    }
    next.randomMaxSize = max;
  }
  if ('showVotes' in (req.body || {})) next.showVotes = !!req.body.showVotes;
  await fs.writeFile(COMMUNITY_FILE, JSON.stringify(next, null, 2), 'utf-8');
  res.json(next);
});

app.delete('/api/admin/groups/:id', requireAdmin, async (req, res) => {
  const st = await loadGroups();
  if (!st.groups[req.params.id]) return res.status(404).json({ error: 'finnes ikke' });
  delete st.groups[req.params.id];
  await saveGroups();
  res.json({ ok: true });
});

// ---------------------------------------------------------------- pushvarsler
//
// Hver bruker velger klokkeslett og ukedager. Abonnementene ligger i
// push-subs.json, nøklet på en hash av push-adressen - ingen navn eller
// e-post. VAPID-nøklene lages ved første oppstart (vapid.json), eller settes
// med VAPID_PUBLIC / VAPID_PRIVATE i miljøet.

const PUSH_FILE = path.join(__dirname, 'push-subs.json');
const VAPID_FILE = path.join(__dirname, 'vapid.json');
const PUSH_MAX_SUBS = 3000;
const PUSH_WINDOW_MIN = 30;            // sendes innen 30 min etter valgt tid
const DAY_NAMES = {
  no: ['mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag'],
  en: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
};
const PUSH_PLACES = ['fresh4you', 'm', 'cafem', 'bakern'];

let pushReady = false;

async function initPushKeys() {
  if (!webpush) return;
  let keys = process.env.VAPID_PUBLIC && process.env.VAPID_PRIVATE
    ? { publicKey: process.env.VAPID_PUBLIC, privateKey: process.env.VAPID_PRIVATE }
    : null;
  if (!keys) {
    try {
      keys = JSON.parse(await fs.readFile(VAPID_FILE, 'utf-8'));
    } catch {
      keys = webpush.generateVAPIDKeys();
      await fs.writeFile(VAPID_FILE, JSON.stringify(keys, null, 2), { encoding: 'utf-8', mode: 0o600 });
      console.log('Laget nye VAPID-nøkler i vapid.json');
    }
  }
  // Push-tjenestene vil ha en kontaktadresse (mailto: eller https:)
  const subject = process.env.VAPID_SUBJECT
    || (CONTACT_EMAIL ? 'mailto:' + CONTACT_EMAIL : 'https://lunsj.regrettable.solutions');
  webpush.setVapidDetails(subject, keys.publicKey, keys.privateKey);
  app.locals.vapidPublic = keys.publicKey;
  pushReady = true;
}
await initPushKeys();

async function readSubs() {
  try {
    return JSON.parse(await fs.readFile(PUSH_FILE, 'utf-8')) || {};
  } catch {
    return {};
  }
}

async function writeSubs(subs) {
  const tmp = PUSH_FILE + '.tmp';
  await fs.writeFile(tmp, JSON.stringify(subs, null, 1), 'utf-8');
  await fs.rename(tmp, PUSH_FILE);
}

const subId = endpoint => createHash('sha256').update(String(endpoint)).digest('hex').slice(0, 20);

/** Rettene for et sted i dag, i ønsket språk - samme prioritet som forsiden. */
function pushItems(menu, id, lang, day, dailyFresh) {
  const manual = menu?.manual?.[id]?.items;
  if (manual?.length) return manual;
  if (dailyFresh && !WEEKLY_SOURCE.has(id)) {
    const daily = menu?.todayOverride?.[lang]?.[id]?.items;
    if (daily?.length) return daily;
  }
  const week = menu?.places?.[id]?.week;
  return week?.[lang]?.[day]?.length ? week[lang][day] : (week?.no?.[day] || []);
}

/** Favoritt-treff først, med ⭐ i tittelen. */
function favoritePayload(base, hits, lang) {
  const first = hits[0];
  const word = first.word.charAt(0).toUpperCase() + first.word.slice(1);
  const title = lang === 'en'
    ? `⭐ ${word} today at ${first.name}!`
    : `⭐ ${word} i dag hos ${first.name}!`;
  const favLines = hits.map(h => `⭐ ${h.name}: ${h.dish}`);
  const rest = base.body.split('\n').filter(l => !hits.some(h => l.startsWith(h.name + ':')));
  return { ...base, title, body: [...favLines, ...rest].join('\n'), tag: base.tag + '-fav' };
}

/** Varselets innhold: én linje per sted med første rett. */
async function buildPushPayload(lang, withDinner) {
  let menu;
  try {
    menu = JSON.parse(await fs.readFile(MENU_JSON, 'utf-8'));
  } catch {
    return null;
  }
  const { weekday } = osloClock();
  if (weekday > 4) return null;
  const day = DAY_KEYS[weekday];
  const dailyFresh = osloDate(menu?.dailyUpdated) === todayKey();
  const ids = withDinner ? [...PUSH_PLACES, 'dinner'] : PUSH_PLACES;

  const lines = ids.map(id => {
    const items = pushItems(menu, id, lang, day, dailyFresh);
    if (!items.length) return null;
    const name = menu.places?.[id]?.name || id;
    return `${name}: ${items[0]}` + (items.length > 1 ? ` (+${items.length - 1})` : '');
  }).filter(Boolean);
  if (!lines.length) return null;

  return {
    title: (lang === 'en' ? 'Today\u2019s lunch – ' : 'Dagens lunsj – ') + DAY_NAMES[lang][weekday],
    body: lines.join('\n'),
    url: '/',
    tag: 'lunsj-' + todayKey()
  };
}

const pushHost = sub => { try { return new URL(sub.endpoint).host; } catch { return '?'; } };

// Siste resultat per push-tjeneste, til feilsøking i /admin
const pushLastResult = new Map();

async function sendPush(entry, payload, details = false) {
  const host = pushHost(entry.sub);
  try {
    const r = await webpush.sendNotification(entry.sub, JSON.stringify(payload),
      { TTL: 3 * 3600, urgency: 'normal', timeout: 15000 });
    console.log(`Push sendt til ${host}: ${r.statusCode}`);
    pushLastResult.set(host, { ok: true, status: r.statusCode, at: new Date().toISOString() });
    return details ? { result: 'ok', status: r.statusCode, host } : 'ok';
  } catch (e) {
    // 404/410 = abonnementet finnes ikke lenger (avinstallert, nullstilt nettleser)
    const gone = e.statusCode === 404 || e.statusCode === 410;
    const detail = e.statusCode
      ? `${e.statusCode} ${String(e.body || '').slice(0, 200)}`
      : (e.code || e.message || String(e));
    console.error(`Push til ${host} feilet:`, detail);
    pushLastResult.set(host, { ok: false, status: e.statusCode || null, detail, at: new Date().toISOString() });
    const result = gone ? 'gone' : 'error';
    return details ? { result, status: e.statusCode || null, detail, host } : result;
  }
}

let pushRunning = false;

async function runPushSchedule() {
  if (!pushReady || pushRunning) return;
  pushRunning = true;
  try {
    const { weekday, minutes } = osloClock();
    if (weekday > 4) return;
    const today = todayKey();
    const subs = await readSubs();
    const payloads = {};
    let changed = false;

    for (const [id, entry] of Object.entries(subs)) {
      if (entry.lastSent === today || !entry.days.includes(weekday)) continue;
      const [h, m] = entry.time.split(':').map(Number);
      const at = h * 60 + m;
      if (minutes < at || minutes > at + PUSH_WINDOW_MIN) continue;

      const key = entry.lang + (at >= 13 * 60 ? '+dinner' : '');
      if (!(key in payloads)) payloads[key] = await buildPushPayload(entry.lang, at >= 13 * 60);
      if (!payloads[key]) continue;          // menyen er ikke klar - prøv igjen neste runde

      let payload = payloads[key];
      if (entry.favorites?.length) {
        const mkey = 'menu:' + entry.lang;
        if (!(mkey in payloads)) payloads[mkey] = await todayMenu(entry.lang);
        const hits = favoriteHits(payloads[mkey], entry.favorites);
        if (!hits.length && entry.onlyFav) {
          entry.lastSent = today;            // ingen favoritter i dag - ikke send
          changed = true;
          continue;
        }
        if (hits.length) payload = favoritePayload(payload, hits, entry.lang);
      }

      const result = await sendPush(entry, payload);
      if (result === 'gone') delete subs[id];
      else if (result === 'ok') entry.lastSent = today;
      changed = true;
    }
    if (changed) await writeSubs(subs);
  } catch (e) {
    console.error('Push-planlegger feilet:', e);
  } finally {
    pushRunning = false;
  }
}

setInterval(runPushSchedule, 30 * 1000);

function validTime(v) {
  const m = /^(\d{2}):(\d{2})$/.exec(v || '');
  return m && +m[1] >= 6 && +m[1] <= 15 && +m[2] < 60 && +m[2] % 5 === 0;
}

app.get('/api/push/key', (req, res) => {
  if (!pushReady) return res.status(503).json({ error: 'Push er ikke skrudd på' });
  res.json({ key: app.locals.vapidPublic });
});

app.post('/api/push/subscribe', async (req, res) => {
  if (!pushReady) return res.status(503).json({ error: 'Push er ikke skrudd på' });
  const sub = req.body?.subscription;
  const endpoint = String(sub?.endpoint || '');
  if (!/^https:\/\//.test(endpoint) || endpoint.length > 1000 || !sub?.keys?.p256dh || !sub?.keys?.auth) {
    return res.status(400).json({ error: 'Ugyldig abonnement' });
  }
  const time = String(req.body?.time || '');
  if (!validTime(time)) return res.status(400).json({ error: 'Ugyldig tidspunkt' });
  const days = [...new Set((req.body?.days || []).map(Number))].filter(d => d >= 0 && d <= 4).sort();
  if (!days.length) return res.status(400).json({ error: 'Velg minst én dag' });

  const subs = await readSubs();
  const id = subId(endpoint);
  if (!subs[id] && Object.keys(subs).length >= PUSH_MAX_SUBS) {
    return res.status(429).json({ error: 'For mange abonnenter' });
  }
  subs[id] = {
    sub: { endpoint, keys: { p256dh: String(sub.keys.p256dh), auth: String(sub.keys.auth) } },
    time,
    days,
    lang: req.body?.lang === 'en' ? 'en' : 'no',
    // Favoritter: ord som gir ⭐ i varselet. onlyFav = varsle bare når en favoritt er på menyen.
    favorites: cleanFavorites(req.body?.favorites),
    onlyFav: !!req.body?.onlyFav && cleanFavorites(req.body?.favorites).length > 0,
    created: subs[id]?.created || new Date().toISOString(),
    // Ny tid senere i dag skal fortsatt gi varsel i dag
    lastSent: subs[id]?.time === time ? subs[id]?.lastSent : null
  };
  await writeSubs(subs);
  res.json({ ok: true });
});

app.post('/api/push/lookup', async (req, res) => {
  const entry = (await readSubs())[subId(req.body?.endpoint)];
  res.json(entry ? { found: true, time: entry.time, days: entry.days, lang: entry.lang,
    favorites: entry.favorites || [], onlyFav: !!entry.onlyFav } : { found: false });
});

app.post('/api/push/unsubscribe', async (req, res) => {
  const subs = await readSubs();
  delete subs[subId(req.body?.endpoint)];
  await writeSubs(subs);
  res.json({ ok: true });
});

const pushTestAt = new Map();
app.post('/api/push/test', async (req, res) => {
  if (!pushReady) return res.status(503).json({ error: 'Push er ikke skrudd på' });
  const id = subId(req.body?.endpoint);
  const entry = (await readSubs())[id];
  if (!entry) return res.status(404).json({ error: 'Fant ikke abonnementet - slå på varsel på nytt' });
  if (Date.now() - (pushTestAt.get(id) || 0) < 20000) {
    return res.status(429).json({ error: 'Vent litt før du tester igjen' });
  }
  pushTestAt.set(id, Date.now());
  const lang = req.body?.lang === 'en' ? 'en' : entry.lang;
  const payload = await buildPushPayload(lang, false) || {
    title: lang === 'en' ? 'Lunch menu Fornebu' : 'Lunsjmeny Fornebu',
    body: lang === 'en' ? 'Test notification - it works! 🎉' : 'Testvarsel - det virker! 🎉',
    url: '/', tag: 'lunsj-test'
  };
  const r = await sendPush(entry, payload, true);
  if (r.result === 'gone') {
    const subs = await readSubs();
    delete subs[id];
    await writeSubs(subs);
    return res.status(410).json({ error: 'Abonnementet er utløpt - slå varselet av og på igjen' });
  }
  if (r.result !== 'ok') {
    return res.status(502).json({ error: `Serveren fikk ikke levert til ${r.host}: ${r.detail}` });
  }
  res.json({ ok: true, host: r.host, status: r.status });
});

// Feilsøking: når serveren push-tjenestene abonnentene bruker? Brannmurer
// med SNI-filtrering kan la TCP gå gjennom men henge TLS for enkelte verter.
app.get('/api/admin/push/check', requireAdmin, async (req, res) => {
  const subs = pushReady ? await readSubs() : {};
  const counts = {};
  Object.values(subs).forEach(e => { const h = pushHost(e.sub); counts[h] = (counts[h] || 0) + 1; });
  const hosts = [...new Set(['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com', ...Object.keys(counts)])];

  const checks = await Promise.all(hosts.map(async host => {
    const t0 = Date.now();
    try {
      const ctrl = AbortSignal.timeout(8000);
      const r = await fetch(`https://${host}/`, { method: 'GET', signal: ctrl });
      return { host, ok: true, status: r.status, ms: Date.now() - t0, subs: counts[host] || 0, last: pushLastResult.get(host) || null };
    } catch (e) {
      const why = e.name === 'TimeoutError' ? 'tidsavbrudd etter 8 s' : (e.cause?.code || e.message);
      return { host, ok: false, error: why, ms: Date.now() - t0, subs: counts[host] || 0, last: pushLastResult.get(host) || null };
    }
  }));
  res.json({ pushReady, subs: Object.keys(subs).length, checks });
});

// ---------------------------------------------------------------- statiske filer
// Til slutt, så rutene over alltid vinner.

app.use(express.static(PUBLIC_DIR, {
  index: false,           // '/' håndteres over, med ?v= injisert
  etag: true,
  lastModified: true,
  setHeaders(res, filePath) {
    if (filePath.endsWith('.html') || filePath.endsWith('menu.json') || filePath.endsWith('sw.js')) {
      // Innhold som endres gjennom dagen må alltid revalideres. sw.js må også
      // alltid sjekkes - ellers holder nettlesere og Cloudflare på en gammel
      // service worker i en uke (og pushvarsler vises ikke).
      res.set('Cache-Control', 'no-cache, must-revalidate');
    } else {
      // Versjonerte filer kan caches lenge - ?v= endres når filen endres
      res.set('Cache-Control', 'public, max-age=604800');
    }
  }
}));

// ---------------------------------------------------------------- sikkerhetskopi
//
// Hver natt (første sjekk etter kl. 03) kopieres tilstandsfilene til
// backups/ÅÅÅÅ-MM-DD/. De siste BACKUP_KEEP_DAYS dagene beholdes. Viktigst er
// vapid.json: mistes den, slutter alle push-abonnementene å virke.
// Sett BACKUP_DIR i .env for å legge kopiene på en annen disk.

const BACKUP_DIR = process.env.BACKUP_DIR || path.join(__dirname, 'backups');
const BACKUP_KEEP_DAYS = Number(process.env.BACKUP_KEEP_DAYS || 14);
const BACKUP_FILES = [
  'vapid.json', 'push-subs.json', 'stats.json', 'feedback.json', 'state.json', 'banner.json',
  'overrides.json', 'tip.json', 'theme.json', 'favorites.json', 'events.json', 'events-ignore.json', 'community.json', 'admin-sessions.json', 'public/special-hours.json', '.env'
];

async function newestBackup() {
  try {
    const dirs = (await fs.readdir(BACKUP_DIR)).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
    return dirs.pop() || null;
  } catch {
    return null;
  }
}

async function runBackup() {
  const today = todayKey();
  const dest = path.join(BACKUP_DIR, today);
  await flushStats();
  await fs.mkdir(dest, { recursive: true });
  const copied = [];
  for (const f of BACKUP_FILES) {
    try {
      await fs.mkdir(path.dirname(path.join(dest, f)), { recursive: true });
      await fs.copyFile(path.join(__dirname, f), path.join(dest, f));
      copied.push(f);
    } catch (e) {
      if (e.code !== 'ENOENT') console.error(`Sikkerhetskopi av ${f} feilet:`, e.message);
    }
  }
  // Menyarkivet er lite og vokser sakte - én samlet kopi holder
  try { await fs.cp(ARCHIVE_DIR, path.join(dest, 'archive'), { recursive: true }); } catch {}

  const cutoff = addDays(today, -BACKUP_KEEP_DAYS);
  for (const d of await fs.readdir(BACKUP_DIR)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(d) && d < cutoff) {
      await fs.rm(path.join(BACKUP_DIR, d), { recursive: true, force: true });
    }
  }
  console.log(`Sikkerhetskopi ${today}: ${copied.join(', ')}`);
  return copied;
}

async function backupIfDue() {
  const { minutes } = osloClock();
  if (minutes < 3 * 60) return;
  if ((await newestBackup()) === todayKey()) return;
  try { await runBackup(); } catch (e) { console.error('Sikkerhetskopi feilet:', e.message); }
}

setInterval(backupIfDue, 30 * 60 * 1000);
setTimeout(backupIfDue, 60 * 1000);

app.post('/api/admin/backup', requireAdmin, async (req, res) => {
  try {
    res.json({ ok: true, files: await runBackup(), dir: BACKUP_DIR });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.listen(port, () => console.log(`LunsjApp kjører på port: ${port}!`));
