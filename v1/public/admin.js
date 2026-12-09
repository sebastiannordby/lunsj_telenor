// admin.js - /admin: manuell menyoppdatering og midlertidig banner.

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

const loginCard = $('#loginCard');
const adminBody = $('#adminBody');

function todayIso() {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Oslo' });
}

async function api(path, opts = {}) {
  const r = await fetch(path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) }
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.error || `Feil ${r.status}`), { data });
  return data;
}

function showLoggedIn(yes) {
  loginCard.hidden = yes;
  adminBody.hidden = !yes;
  $('#logoutBtn').hidden = !yes;
  if (yes) { loadBanner(); loadStatus(); loadVotes(); loadOverrides(); loadHealth(); loadTip(); loadRuns(); loadRaw(); loadTheme(); loadStats(); loadFeedback(); loadEvents(); loadGroupsAdmin(); loadSpecial(); }
}

const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};

function when(iso) {
  if (!iso) return 'aldri';
  const d = new Date(iso);
  const mins = Math.round((Date.now() - d) / 60000);
  const stamp = d.toLocaleString('no-NO', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  if (mins < 1) return 'nå nettopp';
  if (mins < 60) return `for ${mins} min siden (${stamp})`;
  if (mins < 1440) return `for ${Math.round(mins / 60)} t siden (${stamp})`;
  return stamp;
}

// ------------------------------------------------------------------ login

$('#loginForm').onsubmit = async e => {
  e.preventDefault();
  const err = $('#loginError');
  err.hidden = true;
  try {
    await api('api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ password: $('#pw').value, remember: $('#remember').checked })
    });
    $('#pw').value = '';
    showLoggedIn(true);
  } catch (e) {
    err.textContent = e.message;
    err.hidden = false;
  }
};

$('#logoutBtn').onclick = async () => {
  await api('api/admin/logout', { method: 'POST' }).catch(() => {});
  showLoggedIn(false);
};

// ------------------------------------------------------------------ menyer

$('#previewBtn').onclick = async () => {
  const btn = $('#previewBtn');
  const status = $('#refreshStatus');
  const log = $('#refreshLog');
  btn.disabled = true;
  status.hidden = false;
  status.className = 'admin-status';
  status.textContent = 'Kjører skraping og bygger forhåndsvisning …';
  try {
    const res = await api('api/admin/preview', { method: 'POST' });
    const list = $('#previewList');
    list.textContent = '';
    res.diff.forEach(p => {
      const row = el('div', 'admin-ov' + (p.changed ? ' changed' : ''));
      const head = el('div', 'admin-ov-head');
      head.appendChild(el('strong', null, p.name));
      head.appendChild(el('span', 'admin-current-until', p.changed ? 'endret' : 'uendret'));
      row.appendChild(head);
      const ul = el('ul', 'admin-ov-items');
      if (p.items.length) p.items.forEach(i => ul.appendChild(el('li', null, i)));
      else ul.appendChild(el('li', 'empty', 'ingen retter'));
      row.appendChild(ul);
      list.appendChild(row);
    });
    $('#previewBox').hidden = false;
    status.className = 'admin-status ok';
    status.textContent = 'Forhåndsvisning klar - ingenting er publisert enda.';
    log.textContent = res.log || '';
    log.hidden = !res.log;
  } catch (e) {
    status.className = 'admin-status bad';
    status.textContent = 'Forhåndsvisning feilet: ' + e.message;
    log.textContent = e.data?.log || '';
    log.hidden = !log.textContent;
  } finally {
    btn.disabled = false;
  }
};

$('#publishBtn').onclick = async () => {
  const status = $('#refreshStatus');
  try {
    await api('api/admin/publish', { method: 'POST' });
    $('#previewBox').hidden = true;
    status.hidden = false;
    status.className = 'admin-status ok';
    status.textContent = 'Publisert - forsiden viser den nye menyen.';
    loadStatus();
  } catch (e) {
    status.className = 'admin-status bad';
    status.textContent = e.message;
  }
};

$('#previewCancel').onclick = () => { $('#previewBox').hidden = true; };

$('#refreshBtn').onclick = async () => {
  const btn = $('#refreshBtn');
  const status = $('#refreshStatus');
  const log = $('#refreshLog');
  btn.disabled = true;
  status.hidden = false;
  status.className = 'admin-status';
  status.textContent = 'Kjører … dette tar normalt 10–30 sekunder.';
  log.hidden = true;

  try {
    const res = await api('api/admin/refresh', { method: 'POST' });
    status.className = 'admin-status ok';
    status.textContent = 'Menyene er oppdatert.';
    loadStatus();
    log.textContent = res.log || '';
    log.hidden = !res.log;
  } catch (e) {
    status.className = 'admin-status bad';
    status.textContent = 'Oppdateringen feilet: ' + e.message;
    log.textContent = e.data?.log || '';
    log.hidden = !log.textContent;
  } finally {
    btn.disabled = false;
  }
};

// ------------------------------------------------------------------ status

const SOURCE_LABEL = {
  manual: ['Skrevet manuelt', 'warn'],
  daily: ['Dagens meny hentet', 'ok'],
  weekly: ['Kun ukesmeny', 'warn'],
  // Middagen har bare ukesmeny - da er det riktig kilde, ikke et varsel
  weeklySource: ['Ukesmeny', 'ok'],
  none: ['Ingen meny', 'bad']
};

function shortStamp(iso) {
  return iso ? new Date(iso).toLocaleString('no-NO', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
}

async function loadStatus() {
  const grid = $('#statusGrid');
  const meta = $('#statusMeta');
  try {
    const s = await api('api/admin/status');
    grid.textContent = '';
    s.places.forEach(p => {
      const key = p.source === 'weekly' && (p.weeklySource || s.weekend) ? 'weeklySource' : p.source;
      let [label, tone] = SOURCE_LABEL[key] || SOURCE_LABEL.none;
      if (p.source === 'weekly' && p.updated) label += ' · fil ' + shortStamp(p.updated);
      const row = el('div', 'status-row');
      row.appendChild(el('span', 'status-dot ' + tone));
      row.appendChild(el('span', 'status-name', p.name));
      row.appendChild(el('span', 'status-src', label));
      row.appendChild(el('span', 'status-count', p.count ? p.count + ' retter' : '-'));
      grid.appendChild(row);
    });

    const bits = ['menu.json bygget ' + when(s.generated)];
    if (s.weekend) bits.unshift('Helg - viser mandagens ukesmeny');
    if (s.pushSubs != null) bits.push(s.pushSubs + ' har pushvarsel');
    if (s.files.dayFile) bits.push('dagsfil skrevet ' + when(s.files.dayFile) + (s.dailyFresh || s.weekend ? '' : ' (ikke fra i dag - brukes ikke)'));
    if (s.lastRun) {
      bits.push(s.lastRun.ok
        ? 'siste kjøring fra admin gikk bra ' + when(s.lastRun.at)
        : 'SISTE KJØRING FEILET ' + when(s.lastRun.at) + ' - ' + s.lastRun.error);
    }
    meta.textContent = bits.join(' · ');
    meta.className = 'admin-status' + (s.lastRun && !s.lastRun.ok ? ' bad' : '');
    meta.hidden = false;
  } catch (e) {
    meta.textContent = 'Kunne ikke hente status: ' + e.message;
    meta.className = 'admin-status bad';
    meta.hidden = false;
  }
}

// ------------------------------------------------------------------ driftsvarsler

async function loadHealth() {
  const list = $('#healthList');
  try {
    const h = await api('api/admin/health');
    $('#healthTopic').textContent = h.topic;
    list.textContent = '';
    if (!h.problems.length) {
      const row = el('div', 'status-row');
      row.appendChild(el('span', 'status-dot ok'));
      row.appendChild(el('span', 'status-src', 'Ingen problemer akkurat nå'));
      list.appendChild(row);
      return;
    }
    h.problems.forEach(p => {
      const row = el('div', 'status-row');
      row.appendChild(el('span', 'status-dot bad'));
      row.appendChild(el('span', null, p.text));
      list.appendChild(row);
    });
  } catch (e) {
    list.textContent = 'Kunne ikke sjekke: ' + e.message;
  }
}

$('#healthTest').onclick = async () => {
  const s = $('#healthStatus');
  s.hidden = false;
  s.className = 'admin-status';
  s.textContent = 'Sender …';
  try {
    const r = await api('api/admin/health/test', { method: 'POST' });
    s.className = 'admin-status ok';
    s.textContent = 'Sendt til ' + r.topic + ' - sjekk ntfy-appen.';
  } catch (e) {
    s.className = 'admin-status bad';
    s.textContent = e.message;
  }
};

// ------------------------------------------------------------------ push-sjekk

$('#pushCheck').onclick = async () => {
  const box = $('#pushCheckList');
  const btn = $('#pushCheck');
  btn.disabled = true;
  box.textContent = '';
  box.appendChild(el('p', 'admin-status', 'Sjekker … (opptil 8 sekunder)'));
  try {
    const r = await api('api/admin/push/check');
    box.textContent = '';
    if (!r.pushReady) {
      box.appendChild(el('p', 'admin-status bad', 'Push er ikke skrudd på - web-push er ikke installert der serveren kjører.'));
      return;
    }
    box.appendChild(el('p', 'admin-status', r.subs + ' abonnement totalt.'));
    r.checks.forEach(c => {
      const row = el('div', 'status-row');
      row.appendChild(el('span', 'status-dot ' + (c.ok ? 'ok' : 'bad')));
      row.appendChild(el('span', 'status-name', c.host));
      row.appendChild(el('span', 'status-src', c.ok
        ? `nås (HTTP ${c.status}, ${c.ms} ms)`
        : `nås IKKE: ${c.error}`));
      const extra = [];
      if (c.subs) extra.push(c.subs + ' abonnent' + (c.subs === 1 ? '' : 'er'));
      if (c.last) extra.push('siste sending: ' + (c.last.ok ? 'OK ' + c.last.status : 'FEIL ' + c.last.detail));
      row.appendChild(el('span', 'status-count', extra.join(' · ')));
      box.appendChild(row);
    });
  } catch (e) {
    box.textContent = 'Sjekken feilet: ' + e.message;
  } finally {
    btn.disabled = false;
  }
};

// ------------------------------------------------------------------ stemmer

function voteMsg(text, bad) {
  const s = $('#voteStatus');
  s.textContent = text;
  s.className = 'admin-status' + (bad ? ' bad' : '');
  s.hidden = !text;
}

// Bryter: vis/skjul stemmingen på forsiden (lagres i community.json)
async function loadShowVotes() {
  try { $('#showVotes').checked = !!(await api('api/admin/community')).showVotes; } catch (e) {}
}
$('#showVotes').onchange = async e => {
  const status = $('#showVotesStatus');
  status.hidden = false;
  try {
    const c = await api('api/admin/community', { method: 'POST', body: JSON.stringify({ showVotes: e.target.checked }) });
    status.className = 'admin-status ok';
    status.textContent = c.showVotes ? 'Stemmingen vises på forsiden.' : 'Stemmingen er skjult på forsiden.';
  } catch (err) {
    status.className = 'admin-status bad';
    status.textContent = err.message;
  }
};

async function loadVotes() {
  loadShowVotes();
  const list = $('#voteList');
  try {
    const v = await api('api/admin/votes');
    list.textContent = '';
    const total = v.places.reduce((n, p) => n + p.count, 0);
    v.places.forEach(p => {
      const row = el('div', 'vote-row');
      row.appendChild(el('span', 'vote-name', p.label));
      row.appendChild(el('span', 'vote-count' + (p.count > 300 ? ' bad' : ''), String(p.count)));
      const btn = el('button', 'btn btn-ghost btn-xs', 'Nullstill');
      btn.type = 'button';
      btn.onclick = () => resetVotes(p.id, p.label);
      row.appendChild(btn);
      list.appendChild(row);
    });

    renderVoteClients(v.clients);

    const bits = [`${total} stemmer i dag (${v.date})`];
    bits.push(`${v.lastMinute} siste minutt`);
    bits.push(`maks ${v.limit} per maskin per dag`);
    if (!v.originLocked) bits.push('ADVARSEL: ALLOWED_ORIGIN er ikke satt');
    voteMsg(bits.join(' · '), !v.originLocked || v.lastMinute > 25);
  } catch (e) {
    voteMsg('Kunne ikke hente stemmer: ' + e.message, true);
  }
}

function renderVoteClients(clients) {
  const box = $('#voteClients');
  box.textContent = '';
  if (!clients || !clients.length) {
    box.appendChild(el('p', 'admin-status', 'Ingen stemmer logget i dag.'));
    return;
  }
  clients.forEach(c => {
    const row = el('div', 'vote-row');
    row.appendChild(el('span', 'vote-key', c.who));

    const detail = [];
    if (c.rate >= 3) detail.push(`${c.rate}/min`);
    if (c.undos) detail.push(`${c.undos} angret`);
    if (c.blocked) detail.push('SPERRET');
    row.appendChild(el('span', 'vote-detail', detail.join(' · ')));

    const suspicious = c.votes > 10 || c.rate >= 3;
    row.appendChild(el('span', 'vote-count' + (suspicious ? ' bad' : ''), String(c.votes)));

    const btn = el('button', 'btn btn-ghost btn-xs', c.blocked ? 'Opphev' : 'Sperr');
    btn.type = 'button';
    btn.onclick = () => (c.blocked ? unblockClient(c.who) : blockClient(c.who, c.votes));
    row.appendChild(btn);
    box.appendChild(row);
  });
}

async function blockClient(who, votes) {
  if (!confirm(`Sperre maskin ${who} og fjerne ${votes} stemmer?`)) return;
  voteMsg('Sperrer ...');
  try {
    const r = await api('api/admin/votes/block', {
      method: 'POST',
      body: JSON.stringify({ who })
    });
    await loadVotes();
    voteMsg(`Sperret ${who} og fjernet ${r.removed} stemmer.`);
  } catch (e) {
    voteMsg('Klarte ikke sperre: ' + e.message, true);
  }
}

async function unblockClient(who) {
  try {
    await api('api/admin/votes/block?who=' + encodeURIComponent(who), { method: 'DELETE' });
    await loadVotes();
    voteMsg(`Sperren for ${who} er opphevet.`);
  } catch (e) {
    voteMsg('Klarte ikke oppheve: ' + e.message, true);
  }
}

async function resetVotes(place, label) {
  const what = place ? `stemmene for ${label}` : 'alle stemmene';
  if (!confirm(`Nullstille ${what}?`)) return;
  voteMsg('Nullstiller ...');
  try {
    await api('api/admin/votes' + (place ? '?place=' + encodeURIComponent(place) : ''), { method: 'DELETE' });
    await loadVotes();
    voteMsg(`Nullstilt ${what}.`);
  } catch (e) {
    voteMsg('Klarte ikke nullstille: ' + e.message, true);
  }
}

$('#voteReload').onclick = loadVotes;
$('#voteResetAll').onclick = () => resetVotes('', '');

// ------------------------------------------------------------------ nødmodus

const PLACE_NAMES = {
  m: 'Kantine M', fresh4you: 'Fresh 4 You',
  bakern: 'Bakern', cafem: 'Cafe M', dinner: 'Fresh 4 You – Middag'
};

function renderOverrides(all) {
  const box = $('#ovActive');
  const list = $('#ovList');
  const ids = Object.keys(all || {});
  box.hidden = !ids.length;
  list.textContent = '';
  ids.forEach(id => {
    const row = el('div', 'admin-ov');
    const head = el('div', 'admin-ov-head');
    head.appendChild(el('strong', null, PLACE_NAMES[id] || id));
    head.appendChild(el('span', 'admin-current-until', 'satt ' + when(all[id].set)));
    const rm = el('button', 'btn btn-ghost btn-xs', 'Fjern');
    rm.type = 'button';
    rm.onclick = async () => {
      const r = await api('api/admin/override?place=' + encodeURIComponent(id), { method: 'DELETE' });
      renderOverrides(r.overrides);
      loadStatus();
    };
    head.appendChild(rm);
    row.appendChild(head);
    const ul = el('ul', 'admin-ov-items');
    all[id].items.forEach(i => ul.appendChild(el('li', null, i)));
    row.appendChild(ul);
    list.appendChild(row);
  });
}

async function loadOverrides() {
  const { overrides } = await api('api/admin/overrides').catch(() => ({ overrides: {} }));
  renderOverrides(overrides);
  fillOverrideBox(overrides);
}

function fillOverrideBox(all) {
  const cur = all?.[$('#ovPlace').value];
  $('#ovText').value = cur ? cur.items.join('\n') : '';
}

$('#ovPlace').onchange = () => loadOverrides();

$('#ovSave').onclick = async () => {
  const status = $('#ovStatus');
  status.hidden = false;
  status.className = 'admin-status';
  status.textContent = 'Lagrer …';
  try {
    const r = await api('api/admin/override', {
      method: 'POST',
      body: JSON.stringify({ place: $('#ovPlace').value, text: $('#ovText').value })
    });
    status.className = 'admin-status ok';
    status.textContent = 'Lagret - ligger ute på forsiden nå.';
    renderOverrides(r.overrides);
    loadStatus();
  } catch (e) {
    status.className = 'admin-status bad';
    status.textContent = e.message;
  }
};

// ------------------------------------------------------------------ banner

const BANNER_STATUS = {
  active: ['Vises nå', 'tag tag-accent'],
  planned: ['Planlagt', 'tag tag-neutral'],
  expired: ['Utløpt', 'tag tag-outline']
};

function niceDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('no-NO', { weekday: 'short', day: 'numeric', month: 'short' });
}

/** Neste forekomst (i år eller neste år) av en dato på formen MM-DD. */
function nextDate(md) {
  const today = todayIso();
  const y = Number(today.slice(0, 4));
  return `${y}-${md}` >= today ? `${y}-${md}` : `${y + 1}-${md}`;
}

let bannerCache = [];

async function loadBanner() {
  const list = $('#bannerList');
  const { banners } = await api('api/admin/banners').catch(() => ({ banners: [] }));
  bannerCache = banners;
  list.textContent = '';
  if (!banners.length) {
    list.appendChild(el('p', 'admin-status', 'Ingen bannere er aktive eller planlagt.'));
  }
  banners.forEach(b => {
    const row = el('div', 'admin-ov');
    const head = el('div', 'admin-ov-head');
    const [label, cls] = BANNER_STATUS[b.status] || BANNER_STATUS.active;
    head.appendChild(el('span', cls, label));
    head.appendChild(el('span', 'admin-current-until',
      b.from === b.until ? niceDate(b.from) : niceDate(b.from) + ' – ' + niceDate(b.until)));
    const edit = el('button', 'btn btn-ghost btn-xs', 'Rediger');
    edit.type = 'button';
    edit.style.marginLeft = 'auto';
    edit.onclick = () => fillBannerForm(b);
    const rm = el('button', 'btn btn-ghost btn-xs', 'Fjern');
    rm.type = 'button';
    rm.style.marginLeft = '0';
    rm.onclick = async () => {
      if (!confirm('Fjerne banneret?')) return;
      await api('api/admin/banner?id=' + encodeURIComponent(b.id), { method: 'DELETE' }).catch(() => {});
      loadBanner();
    };
    head.appendChild(edit);
    head.appendChild(rm);
    row.appendChild(head);
    const preview = el('div', 'site-banner tone-' + b.tone);
    preview.style.margin = '8px 0 0';
    preview.appendChild(el('span', 'site-banner-emoji', b.emoji || ''));
    preview.appendChild(el('span', null, b.text));
    row.appendChild(preview);
    list.appendChild(row);
  });
  if (!$('#bFrom').value) $('#bFrom').value = todayIso();
  if (!$('#bUntil').value) $('#bUntil').value = todayIso();
}

function fillBannerForm(b) {
  $('#bId').value = b.id || '';
  $('#bText').value = b.text || '';
  $('#bTextEn').value = b.textEn || '';
  $('#bEmoji').value = b.emoji || '';
  $('#bFrom').value = b.from || todayIso();
  $('#bUntil').value = b.until || b.from || todayIso();
  $('#bDismiss').checked = b.dismissible !== false;
  const tone = document.querySelector(`input[name="tone"][value="${b.tone || 'info'}"]`);
  if (tone) tone.checked = true;
  const editing = !!b.id;
  $('#bannerFormTitle').textContent = editing ? 'Endre banner' : 'Nytt banner';
  $('#bannerCancel').hidden = !editing;
  $('#bannerForm').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// Utgangspunkt for vanlige bannere - juster tekst og datoer før lagring
const BANNER_PRESETS = {
  jul: () => ({
    emoji: '🎄', tone: 'good', from: nextDate('12-01'), until: nextDate('12-23'),
    text: 'God jul fra lunsjmenyen! Følg med her for endrede åpningstider i romjula.',
    textEn: 'Merry Christmas from the lunch menu! Watch this space for changed opening hours over the holidays.'
  }),
  romjul: () => ({
    emoji: '⭐', tone: 'warn', from: nextDate('12-22'), until: nextDate('12-31'),
    text: 'Romjul: redusert åpningstid i kantinene. Sjekk menyen før du går.',
    textEn: 'Between Christmas and New Year the canteens have reduced opening hours. Check the menu before you go.'
  }),
  paske: () => ({
    emoji: '🐣', tone: 'good', from: todayIso(), until: todayIso(),
    text: 'God påske! Kantinene har redusert åpningstid i påskeuka.',
    textEn: 'Happy Easter! The canteens have reduced opening hours during Easter week.'
  }),
  stengt: () => ({
    emoji: '🔒', tone: 'warn', from: todayIso(), until: todayIso(),
    text: 'Kantina er stengt i dag.',
    textEn: 'The canteen is closed today.'
  })
};

$$('[data-preset]').forEach(b => {
  b.onclick = () => fillBannerForm({ ...BANNER_PRESETS[b.dataset.preset](), dismissible: true });
});

$('#bannerCancel').onclick = () => {
  $('#bannerForm').reset();
  fillBannerForm({ from: todayIso(), until: todayIso(), emoji: '✅', dismissible: true });
};

$('#bannerForm').onsubmit = async e => {
  e.preventDefault();
  const status = $('#bannerStatus');
  status.hidden = false;
  status.className = 'admin-status';
  status.textContent = 'Lagrer …';
  try {
    const r = await api('api/admin/banner', {
      method: 'POST',
      body: JSON.stringify({
        id: $('#bId').value || undefined,
        from: $('#bFrom').value || todayIso(),
        text: $('#bText').value,
        textEn: $('#bTextEn').value,
        emoji: $('#bEmoji').value,
        tone: document.querySelector('input[name="tone"]:checked')?.value,
        until: $('#bUntil').value || todayIso(),
        dismissible: $('#bDismiss').checked
      })
    });
    status.className = 'admin-status ok';
    status.textContent = r.status === 'planned'
      ? 'Banneret er planlagt fra ' + niceDate(r.banner.from).replace(/\.$/, '') + '.'
      : 'Banneret vises på forsiden nå.';
    $('#bannerForm').reset();
    fillBannerForm({ from: todayIso(), until: todayIso(), emoji: '✅', dismissible: true });
    loadBanner();
  } catch (e) {
    status.className = 'admin-status bad';
    status.textContent = e.message;
  }
};

// ------------------------------------------------------------------ kjøringer

function ago(iso) {
  if (!iso) return 'aldri';
  const mins = Math.round((Date.now() - new Date(iso)) / 60000);
  if (mins < 1) return 'nå nettopp';
  if (mins < 60) return mins + ' min siden';
  if (mins < 48 * 60) return Math.round(mins / 60) + ' t siden';
  return Math.round(mins / 1440) + ' dager siden';
}

function clockTime(iso) {
  return new Date(iso).toLocaleString('no-NO', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

async function loadRuns() {
  const box = $('#runList');
  try {
    const r = await api('api/admin/runs');
    box.textContent = '';
    if (r.logMissing) {
      box.appendChild(el('p', 'admin-status',
        'Ingen kjøringer logget ennå. Loggen fylles når skriptene kjører neste gang (runs.json).'));
    }
    r.scripts.forEach(s => {
      const row = el('div', 'admin-ov');
      const head = el('div', 'status-row');
      head.style.borderBottom = '0';
      head.style.padding = '0';
      const tone = !s.last ? 'warn' : !s.last.ok ? 'bad' : s.stale ? 'warn' : 'ok';
      head.appendChild(el('span', 'status-dot ' + tone));
      head.appendChild(el('span', 'status-name', s.label));
      head.appendChild(el('code', 'admin-code', s.script));
      head.appendChild(el('span', 'status-count', s.last
        ? ago(s.last.at) + (s.last.trigger === 'admin' ? ' (admin)' : '')
        : 'aldri'));
      row.appendChild(head);

      if (s.last) {
        const detail = (s.last.ok ? '' : 'FEILET: ') + (s.last.summary || (s.last.ok ? 'OK' : ''));
        const p = el('div', 'admin-current-until', detail.split('\n').pop());
        p.style.marginTop = '4px';
        row.appendChild(p);
        if (!s.last.ok && s.lastOk) {
          row.appendChild(el('div', 'admin-current-until', 'Sist OK: ' + clockTime(s.lastOk.at)));
        }
      }
      if (!s.last) {
        row.appendChild(el('div', 'admin-current-until', 'Ikke logget ennå - vises etter neste kjøring.'));
      }
      if (s.stale) {
        row.appendChild(el('div', 'admin-status warn',
          'Har ikke kjørt på over ' + (s.maxAgeH >= 48 ? Math.round(s.maxAgeH / 24) + ' dager' : s.maxAgeH + ' t') + ' - sjekk crontab.'));
      }
      if (s.runs.length > 1) {
        const det = el('details');
        det.appendChild(el('summary', 'admin-current-until', 'Siste ' + s.runs.length + ' kjøringer'));
        const ul = el('ul', 'admin-ov-items');
        s.runs.forEach(run => ul.appendChild(el('li', null,
          (run.ok ? '✓ ' : '✗ ') + clockTime(run.at) + (run.trigger === 'admin' ? ' (admin)' : '') +
          ' - ' + (run.summary || 'OK').split('\n').pop())));
        det.appendChild(ul);
        row.appendChild(det);
      }
      box.appendChild(row);
    });
  } catch (e) {
    box.textContent = 'Kunne ikke hente kjøreloggen: ' + e.message;
  }
}

$('#runReload').onclick = loadRuns;

// ------------------------------------------------------------------ rå HTML

function kb(n) {
  return n < 1024 ? n + ' B' : Math.round(n / 1024) + ' kB';
}

async function loadRaw() {
  const box = $('#rawList');
  const { files } = await api('api/admin/raw').catch(() => ({ files: [] }));
  box.textContent = '';
  if (!files.length) {
    box.appendChild(el('p', 'admin-status', 'Ingen filer i raw_html/ ennå.'));
    return;
  }
  files.forEach(f => {
    const row = el('div', 'admin-ov');
    const head = el('div', 'admin-ov-head');
    head.appendChild(el('strong', null, f.name.replace(/\.html$/, '')));
    head.appendChild(el('span', 'admin-current-until',
      (f.size ? kb(f.size) : 'tom - hentingen feilet') + ' · ' + ago(f.updated)));

    const text = el('button', 'btn btn-ghost btn-xs', 'Tekst');
    text.type = 'button';
    text.style.marginLeft = 'auto';
    text.onclick = async () => {
      const pre = $('#rawText');
      pre.hidden = false;
      pre.textContent = 'Leser ' + f.name + ' …';
      try {
        const r = await api('api/admin/raw/text?name=' + encodeURIComponent(f.name));
        pre.textContent = f.name + '\n\n' + r.text;
      } catch (e) {
        pre.textContent = 'Feil: ' + e.message;
      }
      pre.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };
    const src = el('a', 'btn btn-ghost btn-xs', 'Kilde');
    src.href = 'api/admin/raw/file?name=' + encodeURIComponent(f.name);
    src.target = '_blank';
    src.rel = 'noopener';
    src.style.marginLeft = '0';
    src.style.textDecoration = 'none';
    head.appendChild(text);
    head.appendChild(src);
    row.appendChild(head);
    box.appendChild(row);
  });
}

// ------------------------------------------------------------------ dagens tips

async function loadTip() {
  try {
    const t = await api('api/admin/tip');
    $('#tipText').value = t.text || '';
    $('#tipTextEn').value = t.textEn || '';
    $('#tipEnabled').checked = t.enabled !== false;
  } catch (e) {}
}

$('#tipSave').onclick = async () => {
  const status = $('#tipStatus');
  status.hidden = false;
  status.className = 'admin-status';
  status.textContent = 'Lagrer …';
  try {
    const r = await api('api/admin/tip', {
      method: 'POST',
      body: JSON.stringify({
        text: $('#tipText').value,
        textEn: $('#tipTextEn').value,
        enabled: $('#tipEnabled').checked
      })
    });
    status.className = 'admin-status ok';
    status.textContent = r.tip.enabled
      ? 'Lagret - vises på forsiden fram til kl. 12 og i morgenposten.'
      : 'Lagret - tipset er skrudd av.';
  } catch (e) {
    status.className = 'admin-status bad';
    status.textContent = e.message;
  }
};

// ------------------------------------------------------------------ tema

async function loadTheme() {
  const seg = $('#themeSeg');
  const status = $('#themeStatus');
  try {
    const t = await api('api/admin/theme');
    seg.textContent = '';
    const opts = [['auto', 'Automatisk'], ...Object.entries(t.seasons), ['off', 'Av']];
    opts.forEach(([value, label]) => {
      const opt = el('label', 'seg-opt');
      const input = el('input');
      input.type = 'radio';
      input.name = 'themeMode';
      input.value = value;
      input.checked = t.mode === value;
      input.onchange = () => saveTheme(value);
      opt.appendChild(input);
      opt.appendChild(el('span', null, label));
      seg.appendChild(opt);
    });
    status.className = 'admin-status';
    let text = t.mode === 'auto'
      ? (t.autoLabel ? 'Automatisk: ' + t.autoLabel + ' nå.' : 'Automatisk: ingen sesong akkurat nå.')
      : t.mode === 'off' ? 'Ingen pynt vises.' : 'Låst til ' + t.seasons[t.mode] + ' uansett dato og vær.';
    if (t.weather) {
      const temp = t.weather.temp != null ? `, ${Math.round(t.weather.temp)} °C` : '';
      text += ` Været på Fornebu: ${t.weather.text}${temp}.`;
      if (t.weather.snowToday) {
        text += ` Snø/sludd meldt i dag fra ${t.weather.snowFrom}`;
        text += t.mode === 'auto' && t.auto === 'vinter' && t.calendar !== 'vinter' ? ' - derfor vintertema.' : '.';
      }
    } else if (t.mode === 'auto') {
      text += ' (Værdata er ikke hentet ennå.)';
    }
    status.textContent = text;
  } catch (e) {
    status.className = 'admin-status bad';
    status.textContent = 'Kunne ikke hente tema: ' + e.message;
  }
}

async function saveTheme(mode) {
  const status = $('#themeStatus');
  try {
    await api('api/admin/theme', { method: 'POST', body: JSON.stringify({ mode }) });
    await loadTheme();
    status.className = 'admin-status ok';
    status.textContent += ' Lagret - gjelder neste gang forsiden lastes.';
  } catch (e) {
    status.className = 'admin-status bad';
    status.textContent = e.message;
  }
}

// ------------------------------------------------------------ statistikk

const STAT_LABELS = {
  dag: 'Bytter ukedag', sprak: 'Bytter språk', allergener: 'Viser allergener',
  se_menyen: '«Se menyen» (øyet)', middagsfane: 'Middagsfanen', kart: 'Trykk på kartet',
  hjul: 'Snurr (lykkehjulet)', flere_valg: 'Åpner «⋯»-menyen', innspill_apne: 'Åpner «Innspill»', om_siden: 'Åpner «Om siden»',
  banner_lukk: 'Lukker banneret', pynt_meny: 'Åpner pynt-menyen', kantinekort: 'Fyll på kantinekort', webex_gruppe: 'Bli med i Webex-gruppen', iss_meny: 'Original ISS-meny', kopier: 'Kopierer menyen', push_pa: 'Slår på/lagrer push',
  push_av: 'Slår av push', tilbakemelding: 'Tilbakemelding', installer: 'Installer-knappen',
  sesong_av: 'Skrur av sesongpynt', spis_sammen: 'Åpner «Grupper»', teams_chat: 'Åpner Teams-chat for gruppe', gruppe_ny: 'Lager lunsjgruppe', gruppe_med: 'Blir med i lunsjgruppe', tilfeldig_lunsj: 'Melder seg på tilfeldig lunsj', hendelse: 'Åpner en hendelse', vaer_av: 'Skrur av værpynt', vaer_pa: 'Skrur på værpynt', sesong_pa: 'Skrur på sesongpynt', mork_modus: 'Mørk modus',
  stem: 'Stemmer', kafeer: 'Åpner «Kafeer og bakeri»', allergifilter: 'Velger allergen å unngå', sok: 'Åpner menysøket', favoritt: 'Lagrer favoritter'
};
const BOT_LABELS = {
  lunsj: 'lunsj', middag: 'middag', bakern: 'bakern', meny: 'meny', allergi: 'allergi',
  imorgen: 'i morgen', ukedag: 'mandag, tirsdag …', kantine: 'kantine m / fresh 4 you', cafem: 'cafe m',
  favoritt: 'favoritt-kommandoer',
  knapp_middag: 'knapp: Middag', knapp_allergi: 'knapp: Allergier', knapp_oppdater: 'knapp: Oppdater menyen',
  knapp_bakern: 'knapp: Bakern (gamle kort)', knapp_cafem: 'knapp: Cafe M (gamle kort)', knapp_annet: 'knapp: annet', sok: 'sist / søk', favoritt_sendt: 'favorittvarsler sendt',
  gjovik: 'gjøvik', kaffe: 'kaffe', hjelp: 'hjelp', paaminnelse: 'påminnelse-kommandoer',
  knapp: 'knappetrykk', paaminnelse_sendt: 'påminnelser sendt', morgenpost: 'morgenposter',
  annet: 'annet', knapp_i_morgen: 'knapp: I morgen', streetfood: 'eat the street', ukesrapport: 'ukesrapport',
  easteregg: 'eastereggs (!roll, /tnt …)', lunch: 'lunch',
  bli_med: '«bli med»', lagt_til_space: 'Lagt til i lunsj-spacet'
};
const PLACE_LABELS = { m: 'Kantine M', fresh4you: 'Fresh 4 You', bakern: 'Bakern', cafem: 'Cafe M', dinner: 'Middag' };
const DAY_LABELS = { mon: 'man', tue: 'tir', wed: 'ons', thu: 'tor', fri: 'fre' };

function sumMaps(days, key) {
  const out = {};
  days.forEach(d => Object.entries(d[key] || {}).forEach(([k, v]) => { out[k] = (out[k] || 0) + v; }));
  return out;
}

// daily (valgfri): [{date, map}] - gir en liten søyle per dag ved siden av tallet,
// så man ser om noe brukes mer eller mindre over tid, ikke bare totalen.
function statRows(box, entries, labels = {}, sort = true, daily = null) {
  box.textContent = '';
  const list = entries.filter(([, v]) => v > 0);
  if (sort) list.sort((a, b) => b[1] - a[1]);
  if (!list.length) { box.appendChild(el('div', 'vote-row vote-detail', 'Ingen data i perioden')); return; }
  list.forEach(([k, v]) => {
    const row = el('div', 'vote-row');
    row.appendChild(el('span', 'vote-name', labels[k] || k));
    if (daily && daily.length > 1) {
      const vals = daily.map(d => d.map?.[k] || 0);
      const max = Math.max(1, ...vals);
      const spark = el('span', 'stat-spark');
      vals.forEach((n, i) => {
        const b = el('i');
        b.style.height = n ? Math.max(12, Math.round(n / max * 100)) + '%' : '2px';
        b.title = `${daily[i].date.slice(8)}.${daily[i].date.slice(5, 7)}: ${n}`;
        spark.appendChild(b);
      });
      row.appendChild(spark);
      const last = vals[vals.length - 1];
      row.appendChild(el('span', 'stat-today', last ? 'i dag ' + last : ''));
    }
    row.appendChild(el('span', 'vote-count', String(v)));
    box.appendChild(row);
  });
}

function statBars(box, items, { tall = false } = {}) {
  box.textContent = '';
  const max = Math.max(1, ...items.map(i => i.value));
  items.forEach(i => {
    const col = el('div', 'stats-bar');
    col.title = i.title;
    const bar = el('span', 'stats-bar-fill');
    bar.style.height = Math.round((i.value / max) * 100) + '%';
    if (i.value && i.value / max < 0.03) bar.style.height = '3%';
    if (i.sub != null) {
      const sub = el('span', 'stats-bar-sub');
      sub.style.height = Math.round((i.sub / max) * 100) + '%';
      col.appendChild(sub);
    }
    col.appendChild(bar);
    col.appendChild(el('span', 'stats-bar-label', i.label || ''));
    box.appendChild(col);
  });
}

async function loadStats() {
  const pick = ($('input[name="statsDays"]:checked') || {}).value || '30';
  const days = pick === 'yday' ? 2 : Number(pick);
  const status = $('#statsStatus');
  try {
    const data = await api('api/admin/stats?days=' + days);
    // «I går»: bare den første av de to dagene
    const list = pick === 'yday' ? data.days.slice(0, 1) : data.days;
    // Snittet regnes bare over hele hverdager: ikke i dag (dagen er ikke over)
    // og ikke dagen statistikken startet (bare delvis talt).
    const weekdays = list.filter(d => {
      const w = new Date(d.date + 'T12:00').getDay();
      return w > 0 && w < 6 && d.views > 0 && d.date !== data.today && d.date !== data.since && d.date > (data.since || '');
    });
    const avg = weekdays.length ? Math.round(weekdays.reduce((a, d) => a + d.uniques, 0) / weekdays.length) : null;
    const best = list.reduce((m, d) => (d.date !== data.today && d.uniques > (m?.uniques || 0) ? d : m), null);
    const today = list[list.length - 1];
    const botTotal = list.reduce((a, d) => a + Object.values(d.bot || {}).reduce((x, y) => x + y, 0), 0);

    const kpis = $('#statsKpis');
    kpis.textContent = '';
    [['I dag', today.uniques, today.views + ' visninger'],
     ['Snitt per hverdag', avg ?? '–', avg == null ? 'trenger én hel hverdag' : `unike, ${weekdays.length} ${weekdays.length === 1 ? 'hel dag' : 'hele dager'}`],
     ['Beste dag', best ? best.uniques : '–', best ? 'unike ' + best.date.slice(8) + '.' + best.date.slice(5, 7) : 'ingen hele dager ennå'],
     ['Webex-bot', botTotal, 'hendelser i perioden']].forEach(([label, value, sub]) => {
      const k = el('div', 'stats-kpi');
      k.appendChild(el('span', 'stats-kpi-label', label));
      k.appendChild(el('span', 'stats-kpi-value', String(value)));
      k.appendChild(el('span', 'stats-kpi-sub', sub));
      kpis.appendChild(k);
    });

    const every = Math.ceil(list.length / 10);
    statBars($('#statsDaily'), list.map((d, i) => ({
      value: d.views, sub: d.uniques,
      label: (i % every === 0 || i === list.length - 1) ? d.date.slice(8) + '.' + d.date.slice(5, 7) : '',
      title: `${d.date}: ${d.uniques} unike, ${d.views} visninger`
    })));

    const hours = sumMaps(list, 'hours');
    const hourItems = [];
    const used = Object.keys(hours).filter(h => hours[h] > 0).map(Number);
    const h0 = Math.min(6, ...used), h1 = Math.max(20, ...used);
    for (let h = h0; h <= h1; h++) hourItems.push({ value: hours[h] || 0, label: h % 2 === 0 ? String(h) : '', title: `kl. ${h}: ${hours[h] || 0} visninger` });
    statBars($('#statsHours'), hourItems);

    const events = sumMaps(list, 'events');
    const per = key => list.map(d => ({ date: d.date, map: d[key] || {} }));
    statRows($('#statsEvents'), Object.entries(events), STAT_LABELS, true, per('events'));
    statRows($('#statsBot'), Object.entries(sumMaps(list, 'bot')), BOT_LABELS, true, per('bot'));
    statRows($('#statsVotes'), Object.entries(sumMaps(list, 'votes')), PLACE_LABELS, true, per('votes'));
    statRows($('#statsFeedback'), Object.entries(sumMaps(list, 'feedback')), { up: '👍 Liker den', down: '👎 Kan bli bedre', text: '💬 Skrevet innspill' }, true, per('feedback'));

    const lang = sumMaps(list, 'lang');
    const dev = sumMaps(list, 'devices');
    const vd = sumMaps(list, 'viewDay');
    const places = sumMaps(list, 'places');
    const eye = Object.entries(places).filter(([k]) => k.startsWith('se_menyen:'))
      .map(([k, v]) => ['Se menyen: ' + (PLACE_LABELS[k.split(':')[1]] || k), v]);
    const appViews = list.reduce((a, d) => a + (d.app || 0), 0);
    statRows($('#statsSplit'), [
      ['Norsk', lang.no || 0], ['Engelsk', lang.en || 0],
      ['Mobil', dev.mobil || 0], ['PC', dev.pc || 0], ['Installert app', appViews],
      ...Object.entries(vd).map(([k, v]) => ['Åpnet på ' + (DAY_LABELS[k] || k), v]),
      ...eye
    ], {}, false);
    status.hidden = true;
  } catch (e) {
    status.hidden = false;
    status.className = 'admin-status bad';
    status.textContent = 'Kunne ikke hente statistikk: ' + e.message;
  }
}

$$('input[name="statsDays"]').forEach(i => { i.onchange = loadStats; });

// ------------------------------------------------------------------ innspill

function fbTime(iso) {
  return new Date(iso).toLocaleString('nb-NO', {
    timeZone: 'Europe/Oslo', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
  });
}

async function loadFeedback() {
  const box = $('#fbList');
  const status = $('#fbAdminStatus');
  try {
    const { items, unread } = await api('api/admin/feedback');
    $('#fbKicker').textContent = unread ? `Innspill · ${unread} ulest${unread === 1 ? '' : 'e'}` : 'Innspill';
    const badge = $('#tabBadgeOversikt');
    badge.hidden = !unread;
    badge.textContent = unread;
    const list = $('#fbOnlyUnread').checked ? items.filter(f => !f.read) : items;
    box.textContent = '';
    if (!list.length) {
      box.appendChild(el('p', 'fb-empty', items.length ? 'Ingen uleste innspill.' : 'Ingen innspill ennå.'));
    }
    list.slice(0, 100).forEach(f => {
      const row = el('div', 'fb-item' + (f.read ? '' : ' is-unread'));
      const head = el('div', 'fb-item-head');
      head.appendChild(el('span', 'fb-time', (f.vote === 'down' ? '👎 ' : f.vote === 'up' ? '👍 ' : '') + fbTime(f.at)));
      const read = el('button', 'btn btn-ghost btn-xs', f.read ? 'Marker ulest' : 'Marker lest');
      read.type = 'button';
      read.onclick = async () => {
        await api('api/admin/feedback/' + f.id, { method: 'POST', body: JSON.stringify({ read: !f.read }) });
        loadFeedback();
      };
      const del = el('button', 'btn btn-ghost btn-xs', 'Slett');
      del.type = 'button';
      del.onclick = async () => {
        if (!confirm('Slette dette innspillet?')) return;
        await api('api/admin/feedback/' + f.id, { method: 'DELETE' });
        loadFeedback();
      };
      head.appendChild(read);
      head.appendChild(del);
      row.appendChild(head);
      row.appendChild(el('p', 'fb-text', f.message));
      box.appendChild(row);
    });
    status.hidden = true;
  } catch (e) {
    status.hidden = false;
    status.className = 'admin-status bad';
    status.textContent = 'Kunne ikke hente innspill: ' + e.message;
  }
}

$('#fbOnlyUnread').onchange = loadFeedback;

// ------------------------------------------------------------------ hendelser

const EV_PRESETS = [
  { emoji: '☕', title: 'Gratis kaffe i Café Expo', titleEn: 'Free coffee at Café Expo', place: 'Café Expo', time: '08:00', endTime: '11:00' },
  { emoji: '🎄', title: 'Julegrantenning', titleEn: 'Christmas tree lighting', place: '', time: '15:00' },
  { emoji: '🎤', title: 'Foredrag', titleEn: 'Talk', place: '', time: '' },
  { emoji: '🎉', title: 'Fest', titleEn: 'Party', place: '', time: '' },
  { emoji: '🏃', title: 'Trening', titleEn: 'Workout', place: '', time: '' }
];

const EV_FIELDS = ['Id', 'Title', 'TitleEn', 'Date', 'End', 'Time', 'EndTime', 'Place', 'Emoji', 'Desc', 'Link'];

function fillEvent(e = {}) {
  EV_FIELDS.forEach(f => {
    const key = f.charAt(0).toLowerCase() + f.slice(1);
    $('#ev' + f).value = e[key] || '';
  });
  if (!e.date) $('#evDate').value = todayIso();
  $('#evCancel').hidden = !e.id;
  $('#evSave').textContent = e.id ? 'Lagre endring' : 'Lagre hendelse';
}

function evWhen(e) {
  const fmt = d => new Date(d + 'T12:00:00').toLocaleDateString('nb-NO', { weekday: 'short', day: 'numeric', month: 'short' });
  let s = fmt(e.date) + (e.end ? ' – ' + fmt(e.end) : '');
  if (e.time) s += ' kl. ' + e.time + (e.endTime ? '–' + e.endTime : '');
  return s;
}

async function loadEvents() {
  const box = $('#evList');
  try {
    const { upcoming } = await api('api/admin/events');
    box.textContent = '';
    if (!upcoming.length) box.appendChild(el('p', 'fb-empty', 'Ingen kommende hendelser.'));
    upcoming.forEach(e => {
      const row = el('div', 'fb-item');
      const head = el('div', 'fb-item-head');
      head.appendChild(el('span', 'fb-time', evWhen(e)));
      const edit = el('button', 'btn btn-ghost btn-xs', 'Endre');
      edit.type = 'button';
      edit.onclick = () => { fillEvent(e); $('#evTitle').focus(); };
      const del = el('button', 'btn btn-ghost btn-xs', 'Slett');
      del.type = 'button';
      del.onclick = async () => {
        if (!confirm(`Slette «${e.title}»?`)) return;
        await api('api/admin/events/' + e.id, { method: 'DELETE' });
        loadEvents();
      };
      head.appendChild(edit);
      head.appendChild(del);
      row.appendChild(head);
      row.appendChild(el('p', 'fb-text', `${e.emoji ? e.emoji + ' ' : ''}${e.title}${e.place ? ' · ' + e.place : ''}`));
      if (e.source === 'synergy') head.insertBefore(el('span', 'tag tag-neutral', 'Synergy'), edit);
      box.appendChild(row);
    });
  } catch (err) {
    box.textContent = 'Kunne ikke hente hendelser: ' + err.message;
  }
}

$('#evForm').onsubmit = async ev => {
  ev.preventDefault();
  const status = $('#evStatus');
  const body = {};
  EV_FIELDS.forEach(f => { body[f.charAt(0).toLowerCase() + f.slice(1)] = $('#ev' + f).value.trim(); });
  try {
    await api('api/admin/events', { method: 'POST', body: JSON.stringify(body) });
    status.hidden = false;
    status.className = 'admin-status ok';
    status.textContent = body.id ? 'Endringen er lagret.' : `«${body.title}» er lagt inn.`;
    fillEvent();
    loadEvents();
  } catch (err) {
    status.hidden = false;
    status.className = 'admin-status bad';
    status.textContent = err.message;
  }
};
$('#evCancel').onclick = () => fillEvent();

$('#evImport').onclick = async () => {
  const btn = $('#evImport');
  const out = $('#evImportOut');
  btn.disabled = true;
  btn.textContent = 'Henter …';
  out.hidden = false;
  out.textContent = '';
  try {
    const r = await api('api/admin/events/import', { method: 'POST' });
    out.textContent = r.output || 'Ferdig.';
    loadEvents();
  } catch (err) {
    out.textContent = 'Feilet: ' + err.message;
  }
  btn.disabled = false;
  btn.textContent = 'Hent fra Synergy nå';
};

EV_PRESETS.forEach(p => {
  const b = el('button', 'btn btn-ghost btn-xs', p.emoji + ' ' + p.title);
  b.type = 'button';
  b.onclick = () => fillEvent({ ...p, date: $('#evDate').value || todayIso() });
  $('#evPresets').appendChild(b);
});
fillEvent();

// ------------------------------------------------------------------ lunsjgrupper

async function loadCommunity() {
  try {
    const c = await api('api/admin/community');
    $('#commMax').value = c.randomMaxSize >= 2 ? c.randomMaxSize : '';
  } catch (e) {}
}

$('#commForm').onsubmit = async ev => {
  ev.preventDefault();
  const status = $('#commStatus');
  status.hidden = false;
  try {
    const c = await api('api/admin/community', { method: 'POST', body: JSON.stringify({ randomMaxSize: $('#commMax').value.trim() }) });
    status.className = 'admin-status ok';
    status.textContent = c.randomMaxSize >= 2 ? `Lagret: grupper på opptil ${c.randomMaxSize}.` : 'Lagret: ingen grense, én gruppe per tidspunkt.';
  } catch (err) {
    status.className = 'admin-status bad';
    status.textContent = err.message;
  }
};

async function loadGroupsAdmin() {
  loadCommunity();
  const box = $('#grpList');
  try {
    const { groups, pool, next } = await api('api/admin/groups');
    box.textContent = '';
    const waiting = Object.entries(pool).filter(([, n]) => n).map(([s, n]) => `${s}: ${n}`).join(' · ');
    box.appendChild(el('p', 'fb-empty', 'Påmeldt tilfeldig lunsj i dag: ' + (waiting || 'ingen')));
    const nextW = next ? Object.entries(next.pool).filter(([, n]) => n).map(([s, n]) => `${s}: ${n}`).join(' · ') : '';
    if (nextW) box.appendChild(el('p', 'fb-empty', `Påmeldt for ${next.date}: ${nextW}`));
    if (!groups.length) box.appendChild(el('p', 'fb-empty', 'Ingen grupper i dag.'));
    groups.forEach(g => {
      const row = el('div', 'fb-item');
      const head = el('div', 'fb-item-head');
      head.appendChild(el('span', 'fb-time', `${g.time} · ${g.random ? 'tilfeldig' : g.open ? 'åpen' : 'privat'} · ${g.members.length} med`));
      const del = el('button', 'btn btn-ghost btn-xs', 'Slett');
      del.type = 'button';
      del.onclick = async () => {
        if (!confirm(`Slette gruppen «${g.name}»?`)) return;
        await api('api/admin/groups/' + g.id, { method: 'DELETE' });
        loadGroupsAdmin();
      };
      head.appendChild(del);
      row.appendChild(head);
      row.appendChild(el('p', 'fb-text', `${g.name}: ${g.members.join(', ')}`));
      box.appendChild(row);
    });
  } catch (err) {
    box.textContent = 'Kunne ikke hente grupper: ' + err.message;
  }
}

// ------------------------------------------------------------------ faner
//
// Kortene er gruppert i faner. Valgt fane står i adressen (#statistikk), så
// den kan bokmerkes og overlever en ny innlasting.

const TABS = {
  oversikt: 'Hvordan det står til akkurat nå, og hva brukerne skriver.',
  statistikk: 'Bruk av siden og Webex-boten, og dagens avstemming.',
  menyer: 'Hent menyene på nytt, eller skriv dagens meny manuelt.',
  forside: 'Det som vises på forsiden: banner, dagens tips og sesongpynt.',
  fellesskap: 'Hendelser på Fornebu og dagens lunsjgrupper.',
  drift: 'Planlagte kjøringer og rå HTML fra inisign - for feilsøking.'
};

function showTab(name) {
  if (!TABS[name]) name = 'oversikt';
  $$('.admin-tabs [data-tab]').forEach(b => {
    const on = b.dataset.tab === name;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  $$('#adminBody section[data-tab]').forEach(sec => { sec.hidden = sec.dataset.tab !== name; });
  $('#tabIntro').textContent = TABS[name];
  if (location.hash !== '#' + name) history.replaceState(null, '', '#' + name);
}

$$('.admin-tabs [data-tab]').forEach(b => { b.onclick = () => showTab(b.dataset.tab); });
window.addEventListener('hashchange', () => showTab(location.hash.slice(1)));
showTab(location.hash.slice(1));

// ------------------------------------------------------------------ boot

api('api/admin/session')
  .then(s => showLoggedIn(!!s.loggedIn))
  .catch(() => showLoggedIn(false));


// ------------------------------------------------------------------ avvikende åpningstider

const SP_PLACES = [
  ['fresh4you', 'Fresh 4 You'], ['dinner', 'Fresh 4 You – middag'], ['m', 'Kantine M'],
  ['bakern', 'Bakern'], ['cafem', 'Cafe M'], ['hotspot', 'Hot Spot'], ['expo', 'Café Expo']
];
let spData = { periods: [] };

function spPeriodEl(p) {
  const box = el('div', 'sp-period');
  box.dataset.id = p.id || '';
  const head = el('div', 'sp-head');
  const mk = (cls, type, value, ph, label) => {
    const i = el('input', 'input ' + cls);
    i.type = type; i.value = value || ''; if (ph) i.placeholder = ph;
    if (label) i.setAttribute('aria-label', label);
    return i;
  };
  head.appendChild(mk('sp-label', 'text', p.label, 'Navn (f.eks. Jul)', 'Navn'));
  head.appendChild(mk('sp-from', 'date', p.from, '', 'Fra'));
  head.appendChild(el('span', 'sp-dash', '–'));
  head.appendChild(mk('sp-to', 'date', p.to, '', 'Til'));
  const del = el('button', 'btn btn-ghost btn-xs', 'Slett');
  del.type = 'button';
  del.onclick = () => { if (confirm(`Slette «${p.label || 'perioden'}»?`)) box.remove(); };
  head.appendChild(del);
  box.appendChild(head);
  const grid = el('div', 'sp-grid');
  SP_PLACES.forEach(([id, name]) => {
    const v = p.places?.[id] || {};
    grid.appendChild(el('span', 'sp-name', name));
    const h = mk('sp-hours', 'text', v.hours === 'closed' ? 'stengt' : v.hours, 'vanlig tid', name + ' tid');
    h.dataset.place = id;
    const n = mk('sp-note', 'text', v.note, 'merknad (valgfritt)', name + ' merknad');
    n.dataset.place = id;
    grid.append(h, n);
  });
  box.appendChild(grid);
  return box;
}

function spRender() {
  const list = $('#spList');
  list.textContent = '';
  const today = new Date().toISOString().slice(0, 10);
  spData.periods.forEach(p => {
    const node = spPeriodEl(p);
    if ((p.to || p.from) < today) node.classList.add('is-past');
    list.appendChild(node);
  });
  if (!spData.periods.length) list.appendChild(el('p', 'card-body', 'Ingen avvikende åpningstider lagt inn.'));
}

async function loadSpecial() {
  try { spData = await api('api/admin/special-hours'); spRender(); } catch (e) {}
}

$('#spAdd').onclick = () => {
  const node = spPeriodEl({ label: '', from: '', to: '', places: {} });
  const empty = $('#spList > p');
  if (empty) empty.remove();
  $('#spList').appendChild(node);
  node.querySelector('.sp-label').focus();
};

$('#spSave').onclick = async () => {
  const status = $('#spStatus');
  status.hidden = false;
  const periods = $$('#spList .sp-period').map(box => {
    const places = {};
    box.querySelectorAll('.sp-hours').forEach(h => {
      const note = box.querySelector(`.sp-note[data-place="${h.dataset.place}"]`).value;
      places[h.dataset.place] = { hours: h.value, note };
    });
    return {
      id: box.dataset.id, label: box.querySelector('.sp-label').value,
      from: box.querySelector('.sp-from').value, to: box.querySelector('.sp-to').value, places
    };
  });
  try {
    spData = await api('api/admin/special-hours', { method: 'POST', body: JSON.stringify({ periods }) });
    spRender();
    status.className = 'admin-status ok';
    status.textContent = `Lagret ${spData.periods.length} periode(r). Gjelder nettsiden og boten med en gang.`;
  } catch (err) {
    status.className = 'admin-status bad';
    status.textContent = err.message;
  }
};
