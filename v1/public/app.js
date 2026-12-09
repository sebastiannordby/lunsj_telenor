/* app.js - Lunsjmeny Fornebu
   Leser public/menu.json og snakker med /api/traffic, /api/vote, /api/feedback. */

const UI = {
  no: {
    heading: 'LUNSJMENY FORNEBU',
    sub: 'To kantiner, et bakeri og en kafé - dagens meny på ett sted.',
    showingToday: 'Viser dagens meny', themeDark: 'Bytt til mørk modus', themeLight: 'Bytt til lys modus',
    weekendKicker: 'Helg', weekendTitle: 'Kantinene er stengt',
    weekendBody: 'Det serveres ingen lunsj i helgen. Kom tilbake på mandag - eller se menyen for en ukedag nå.',
    weekendCta: 'Se mandagens meny',
    mon: 'Mandag', tue: 'Tirsdag', wed: 'Onsdag', thu: 'Torsdag', fri: 'Fredag',
    monShort: 'Man', tueShort: 'Tir', wedShort: 'Ons', thuShort: 'Tor', friShort: 'Fre',
    todaySuffix: '(dagens)', copiedToast: 'Hele menyen er kopiert', voteTodayOnly: 'Du kan bare stemme på dagens meny.',
    lunch: 'Lunsj', dinner: 'Middag', allergyToggle: 'Allergener',
    voteLabel: '🙋 Jeg spiser her', votedLabel: '✓ Du spiser her', votesLabel: 'stemmer i dag', votesLabelOne: 'stemme i dag', votesShort: 'stemmer', votesShortOne: 'stemme',
    mapTitle: 'Hvor er kantinene?',
    mapSub: 'Hold musepekeren over en markør for å se menyen - eller trykk på den på mobil.',
    mapSubTouch: 'Trykk på en markør for å se menyen.',
    mapEmpty: 'Velg et sted i kartet over.',
    staticMenu: 'Ny meny hver dag', buildingLabel: 'Bygg', cafeLabel: 'Kafé',
    openLabel: 'Åpent', lunchWindow: 'lunsjtilbudet gjelder',
    bakeryAlways: 'Bakevarer og nystekt brød hele åpningstiden.',
    bannerHide: 'Skjul melding', lunchWindowShort: 'Lunsjtilbud',
    cafesTitle: 'Kafeer og bakeri', bakeryLabel: 'Bakeri', cafesOpen: '{n} av {m} åpne nå', cafesAll: 'Kaffe, bakevarer og brus',
    cafesLunch: 'Lunsj {t} - se menyen over', lunchTag: 'Lunsjtilbud',
    offerBakern: 'Kaffe, nystekt brød og bakevarer', offerCafe: 'Kaffe, bakevarer og brus',
    offerExpo: 'Kaffe, bakevarer, brus og is',
    manualFlag: 'Skrevet manuelt', bakernLink: 'Åpne Bakern sin egen meny', bakernLinkShort: 'Se menyen', dinnerFrom: 'Middag',
    bakernPreviewTitle: 'Bakern – meny', openNewTab: 'Åpne i ny fane',
    bakernFrameHint: 'Vises ikke menyen? Åpne den i ny fane.',
    lastUpdated: 'Sist oppdatert',
    allergyTodayOnly: 'Allergener vises kun for dagens meny',
    wheelBtn: 'Snurr',
    wheelTitle: 'Hvor skal vi spise?',
    wheelSub: 'Klarer du ikke bestemme deg? Ta med stedene du vurderer og spinn.',
    wheelSpin: 'Spinn hjulet',
    wheelSpinning: 'Spinner ...',
    wheelAgain: 'Spinn på nytt',
    wheelNeedTwo: 'Velg minst to steder for å spinne.',
    wheelWinner: 'Dagens valg:',
    wheelClosed: 'stengt i dag',
    allergyOnHint: 'Vises bak hver rett i listen',
    avoidLabel: 'Jeg unngår:', avoidHint: 'Retter med det du unngår, tones ned og merkes.',
    avoidClear: 'Nullstill', avoidMatch: 'Inneholder {list}',
    allergyOffHint: 'Slå på for å se allergener i menyen',
    legendCanteens: 'Kantiner', legendBakery: 'Baker', legendCafes: 'Kafeer',
    expoFriday: 'Fredager: gratis kaffe frem til kl. 11 for Telenor-ansatte',
    expoFridayToday: 'I dag: gratis kaffe frem til kl. 11 for Telenor-ansatte',
    fridayCoffee: 'Gratis kaffe på Café Expo frem til kl. 11',
    topUpCard: 'Fyll på kantinekort', issOriginal: 'Original ISS-meny',
    copyMenu: 'Kopier hele menyen', copied: 'Kopiert!',
    install: 'Installer app',
    installIos: 'Trykk Del-ikonet nederst, og velg «Legg til på Hjem-skjerm».',
    installed: 'Snarveien er lagt til',
    copyManual: 'Marker teksten og kopier (Ctrl/Cmd + C):', close: 'Lukk',
    noMenu: 'Ingen meny publisert.',
    spClosed: 'Stengt ({l})', spClosedMenu: 'Stengt denne dagen ({l}).', spNotice: '📅 {l}: avvikende åpningstider.',
    spAllClosed: '📅 {l}: alle kantinene er stengt i dag.',
    noMenuYet: 'Ikke lagt ut ennå.', noMenuChecked: 'Sist sjekket {t}.', noMenuToday: 'Ingen meny lagt ut i dag.',
    noMenuPast: 'Ingen meny for denne dagen.', noMenuSameDay: 'Legges ut samme morgen.',
    fbButton: 'Innspill', fbTitle: 'Hva synes du om siden?',
    fbSub: 'Ris, ros eller ønsker - alle innspill leses. Du er anonym.',
    fbUp: 'Liker den', fbDown: 'Kan bli bedre', fbDetail: 'Skriv et innspill',
    fbPlaceholder: 'Hva liker du, hva savner du, eller hva kan bli bedre?', fbSend: 'Send innspill',
    fbDownPlaceholder: 'Hva kan bli bedre? Skriv kort hva som ikke fungerer eller hva du savner.',
    fbDownNeedText: 'Skriv hva som kan bli bedre, så vi vet hva vi skal fikse.',
    fbThanks: 'Takk for innspillet!', fbSending: 'Sender …',
    fbError: 'Kunne ikke sende - prøv igjen.',
    aboutBtn: 'Om siden', aboutTitle: 'Om denne løsningen',
    aboutMadeH: 'Laget av', aboutMadeP: 'Siden er laget på fritiden av {name}, som et hobbyprosjekt. Den er ikke et offisielt ISS- eller bedriftsverktøy.',
    aboutHostH: 'Drift og hosting', aboutHostP: 'Løsningen kjører på en egen liten server utenfor bedriftens nettverk. Menyene hentes automatisk fra kjøkkenets egne filer flere ganger hver morgen - ingen personopplysninger lagres. Siden teller anonymt hvor mange som er innom og hvilke funksjoner som brukes, uten cookies, sporing eller lagring av IP-adresser.',
    aboutWebexH: 'Bli med i Webex-gruppen', aboutWebexP: 'Det finnes en åpen Webex-gruppe som varsler dagens meny automatisk. Ta kontakt, så legges du til.',
    aboutWebexCta: 'Send melding på Webex',
    aboutWebexPBot: 'Det finnes en åpen Webex-gruppe som poster dagens meny hver morgen. Send «bli med» til Lunchbot, så legges du til automatisk.',
    aboutWebexCtaBot: 'Åpne Lunchbot i Webex',
    aboutWebexAlt: 'Eller send e-post i stedet',
    aboutNote: 'Forslag og feil? Bruk «Gi tilbakemelding» nede til høyre.',
    opensIn: 'Åpner om {n} min', opensAt: 'Åpner kl. {t}', openNow: 'Åpent nå',
    closesIn: 'Stenger om {n} min', closedToday: 'Stengt for i dag',
    walkTitle: 'Beregnet gangtid fra A3 og J3', dinnerKicker: 'Middag',
    seasonOff: 'Skru av sesongpynt', seasonOn: 'Skru på sesongpynt',
    fxButton: 'Pynt og vær', fxSeason: 'Sesongpynt', fxWeather: 'Været på Fornebu',
    fxWeatherNames: { rain: 'regn', snow: 'snø', sleet: 'sludd', sun: 'sol', cloud: 'overskyet' },
    fxNote: 'Valget lagres i denne nettleseren.',
    pushBtn: 'Varsel om dagens meny', pushTitle: 'Dagens meny som varsel',
    pushIntroOff: 'Få dagens lunsj som varsel på PC eller mobil, til tiden du velger. Varselet kommer selv om siden er lukket.',
    pushIntroOn: 'Varselet er på. Du kan endre tidspunkt og dager når du vil.',
    pushIos: 'På iPhone og iPad virker varsler bare når siden er lagt til på Hjem-skjermen: trykk Del-ikonet og velg «Legg til på Hjem-skjerm». Åpne den derfra og trykk på bjella igjen.',
    pushTimeLabel: 'Tidspunkt', pushDaysLabel: 'Dager',
    offlineNote: '📴 Du er frakoblet - viser menyen som ble lagret {t}.',
    pushFavLabel: 'Favoritter (valgfritt)', pushFavHint: 'F.eks. taco, fiskesuppe. Treff får ⭐ øverst i varselet.',
    pushOnlyFav: 'Varsle bare når en favoritt er på menyen',
    searchBtn: 'Søk i menyene', searchTitle: 'Når var det sist …?', searchPlaceholder: 'Søk etter en rett, f.eks. taco',
    searchMin: 'Skriv minst 3 tegn.', searchNone: 'Ingen treff på «{q}».', searchPast: 'Tidligere', searchUpcoming: 'Kommer denne uka',
    searchToday: 'i dag', searchSince: 'Arkivet går tilbake til {d}.', searchFav: '⭐ Varsle meg når det er {q}',
    searchFavDone: 'Lagt til i favoritter for pushvarsel.', searchFavNeedPush: 'Slå på pushvarsel først (bjella), så kan du legge til favoritter.',
    pushEnable: 'Slå på varsel', pushSaveBtn: 'Lagre endringer', pushOff: 'Slå av varsel', pushTest: 'Send et testvarsel nå',
    pushSaved: 'Lagret - du får varsel kl. {t}.', pushOffDone: 'Varselet er slått av.', pushTestSent: 'Testvarsel sendt.',
    pushDenied: 'Nettleseren har blokkert varsler for denne siden. Tillat varsler i nettleserens innstillinger og prøv igjen.',
    pushNeedDay: 'Velg minst én dag.', pushError: 'Noe gikk galt: {e}',
    footerNote: 'Menyene hentes automatisk fra kjøkkenets egne filer.'
  },
  en: {
    heading: 'LUNCH MENU FORNEBU',
    sub: 'Two canteens, a bakery and a café - today\u2019s menu in one place.',
    showingToday: 'Showing today\u2019s menu', themeDark: 'Switch to dark mode', themeLight: 'Switch to light mode',
    weekendKicker: 'Weekend', weekendTitle: 'The canteens are closed',
    weekendBody: 'No lunch is served at the weekend. Come back on Monday - or browse a weekday menu now.',
    weekendCta: 'See Monday\u2019s menu',
    mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday',
    monShort: 'Mon', tueShort: 'Tue', wedShort: 'Wed', thuShort: 'Thu', friShort: 'Fri',
    todaySuffix: '(today)', copiedToast: 'The whole menu was copied', voteTodayOnly: 'You can only vote on today\u2019s menu.',
    lunch: 'Lunch', dinner: 'Dinner', allergyToggle: 'Allergens',
    voteLabel: '🙋 Eating here', votedLabel: '✓ You\u2019re eating here', votesLabel: 'votes today', votesLabelOne: 'vote today', votesShort: 'votes', votesShortOne: 'vote',
    mapTitle: 'Where are the canteens?',
    mapSub: 'Hover a marker to see its menu - or tap it on mobile.',
    mapSubTouch: 'Tap a marker to see its menu.',
    mapEmpty: 'Pick a spot on the map above.',
    staticMenu: 'New menu every day', buildingLabel: 'Building', cafeLabel: 'Café',
    openLabel: 'Open', lunchWindow: 'lunch offer served',
    bakeryAlways: 'Pastries and freshly baked bread all day.',
    bannerHide: 'Hide message', lunchWindowShort: 'Lunch offer',
    cafesTitle: 'Cafés and bakery', bakeryLabel: 'Bakery', cafesOpen: '{n} of {m} open now', cafesAll: 'Coffee, pastries and soft drinks',
    cafesLunch: 'Lunch {t} - see the menu above', lunchTag: 'Lunch offer',
    offerBakern: 'Coffee, fresh bread and pastries', offerCafe: 'Coffee, pastries and soft drinks',
    offerExpo: 'Coffee, pastries, soft drinks and ice cream',
    manualFlag: 'Entered manually', bakernLink: 'Open Bakern\u2019s own menu', bakernLinkShort: 'See menu', dinnerFrom: 'Dinner',
    bakernPreviewTitle: 'Bakern – menu', openNewTab: 'Open in new tab',
    bakernFrameHint: 'Menu not showing? Open it in a new tab.',
    lastUpdated: 'Last updated',
    allergyTodayOnly: 'Allergens are only available for today\u2019s menu',
    wheelBtn: 'Spin',
    wheelTitle: 'Where should we eat?',
    wheelSub: 'Can\u2019t decide? Keep the places you are considering and give it a spin.',
    wheelSpin: 'Spin the wheel',
    wheelSpinning: 'Spinning ...',
    wheelAgain: 'Spin again',
    wheelNeedTwo: 'Pick at least two places to spin.',
    wheelWinner: 'Today\u2019s pick:',
    wheelClosed: 'closed today',
    allergyOnHint: 'Shown after each dish in the list',
    avoidLabel: 'I avoid:', avoidHint: 'Dishes with what you avoid are dimmed and marked.',
    avoidClear: 'Clear', avoidMatch: 'Contains {list}',
    allergyOffHint: 'Turn on to see allergens in the menu',
    legendCanteens: 'Canteens', legendBakery: 'Bakery', legendCafes: 'Cafés',
    expoFriday: 'Fridays: free coffee until 11:00 for Telenor employees',
    expoFridayToday: 'Today: free coffee until 11:00 for Telenor employees',
    fridayCoffee: 'Free coffee at Café Expo until 11:00',
    topUpCard: 'Top up canteen card', issOriginal: 'Original ISS menu',
    copyMenu: 'Copy whole menu', copied: 'Copied!',
    install: 'Install app',
    installIos: 'Tap the Share icon at the bottom, then choose “Add to Home Screen”.',
    installed: 'Shortcut added',
    copyManual: 'Select the text and copy (Ctrl/Cmd + C):', close: 'Close',
    noMenu: 'No menu published.',
    spClosed: 'Closed ({l})', spClosedMenu: 'Closed this day ({l}).', spNotice: '📅 {l}: special opening hours.',
    spAllClosed: '📅 {l}: all canteens are closed today.',
    noMenuYet: 'Not published yet.', noMenuChecked: 'Last checked {t}.', noMenuToday: 'No menu published today.',
    noMenuPast: 'No menu for this day.', noMenuSameDay: 'Published the same morning.',
    fbButton: 'Feedback', fbTitle: 'What do you think of the site?',
    fbSub: 'Praise, complaints or wishes - every suggestion is read. You are anonymous.',
    fbUp: 'I like it', fbDown: 'Could be better', fbDetail: 'Write a suggestion',
    fbPlaceholder: 'What do you like, what is missing, or what could be better?', fbSend: 'Send',
    fbDownPlaceholder: 'What could be better? Tell us briefly what is not working or what you miss.',
    fbDownNeedText: 'Tell us what could be better, so we know what to fix.',
    fbThanks: 'Thanks for the feedback!', fbSending: 'Sending \u2026',
    fbError: 'Could not send - please try again.',
    aboutBtn: 'About', aboutTitle: 'About this site',
    aboutMadeH: 'Made by', aboutMadeP: 'Built in spare time by {name} as a hobby project. It is not an official ISS or company tool.',
    aboutHostH: 'Hosting and operations', aboutHostP: 'The site runs on a small private server outside the company network. Menus are pulled automatically from the kitchen\u2019s own files several times each morning - no personal data is stored. The site keeps anonymous counts of visits and which features are used, with no cookies, tracking or stored IP addresses.',
    aboutWebexH: 'Join the Webex group', aboutWebexP: 'There is an open Webex space that posts today\u2019s menu automatically. Get in touch and you will be added.',
    aboutWebexCta: 'Message on Webex',
    aboutWebexPBot: 'There is an open Webex space that posts today\u2019s menu every morning. Send “join” to Lunchbot and you are added automatically.',
    aboutWebexCtaBot: 'Open Lunchbot in Webex',
    aboutWebexAlt: 'Or send an email instead',
    aboutNote: 'Suggestions or bugs? Use “Give feedback” in the bottom right.',
    opensIn: 'Opens in {n} min', opensAt: 'Opens at {t}', openNow: 'Open now',
    closesIn: 'Closes in {n} min', closedToday: 'Closed for today',
    walkTitle: 'Estimated walking time from A3 and J3', dinnerKicker: 'Dinner',
    seasonOff: 'Turn off seasonal decorations', seasonOn: 'Turn on seasonal decorations',
    fxButton: 'Decorations and weather', fxSeason: 'Seasonal decorations', fxWeather: 'Weather at Fornebu',
    fxWeatherNames: { rain: 'rain', snow: 'snow', sleet: 'sleet', sun: 'sun', cloud: 'cloudy' },
    fxNote: 'Saved in this browser.',
    pushBtn: 'Notify me about today\u2019s menu', pushTitle: 'Today\u2019s menu as a notification',
    pushIntroOff: 'Get today\u2019s lunch as a notification on your computer or phone, at a time you choose. It arrives even when the site is closed.',
    pushIntroOn: 'Notifications are on. Change the time and days whenever you like.',
    pushIos: 'On iPhone and iPad, notifications only work when the site is added to the Home Screen: tap the Share icon and choose \u201cAdd to Home Screen\u201d. Open it from there and tap the bell again.',
    pushTimeLabel: 'Time', pushDaysLabel: 'Days',
    offlineNote: '📴 You are offline - showing the menu saved {t}.',
    pushFavLabel: 'Favourites (optional)', pushFavHint: 'E.g. taco, fish soup. Matches get a ⭐ at the top of the notification.',
    pushOnlyFav: 'Only notify me when a favourite is on the menu',
    searchBtn: 'Search the menus', searchTitle: 'When was it last served?', searchPlaceholder: 'Search for a dish, e.g. taco',
    searchMin: 'Type at least 3 characters.', searchNone: 'No matches for “{q}”.', searchPast: 'Earlier', searchUpcoming: 'Coming this week',
    searchToday: 'today', searchSince: 'The archive goes back to {d}.', searchFav: '⭐ Notify me when there is {q}',
    searchFavDone: 'Added to your push favourites.', searchFavNeedPush: 'Turn on push notifications first (the bell), then you can add favourites.',
    pushEnable: 'Turn on notifications', pushSaveBtn: 'Save changes', pushOff: 'Turn off', pushTest: 'Send a test notification now',
    pushSaved: 'Saved - you will be notified at {t}.', pushOffDone: 'Notifications are turned off.', pushTestSent: 'Test notification sent.',
    pushDenied: 'The browser has blocked notifications for this site. Allow them in the browser settings and try again.',
    pushNeedDay: 'Pick at least one day.', pushError: 'Something went wrong: {e}',
    footerNote: 'Menus are pulled automatically from the kitchen\u2019s own files.'
  }
};

// Bakern legger ukesmenyen sin ut som bilde i denne skjermwidgeten
const BAKERN_MENU_URL =
  'https://widget.inisign.com/Widget/Customers/Customer.aspx?token=e7420bcd-79cf-4268-abb6-08ccca3a7e89';
const BAKERN_FRAME_URL = BAKERN_MENU_URL;

// Kjøkkenets egne skjermwidgeter, til «Se menyen» på kortene.
// today = dagsmenyen (brukes når du ser på i dag), week = ukesmenyen.
// Middagens dagsmeny-side henger igjen fra dagen før, så den bruker ukesmenyen.
const INISIGN = token => 'https://widget.inisign.com/Widget/Customers/Customer.aspx?token=' + token;
const MENU_WIDGETS = {
  m:         { today: INISIGN('4a0457f8-dbfa-4783-8ebe-b5ee0486843f'), week: INISIGN('756a5aa2-a95f-4d15-ad5a-59829741075b') },
  fresh4you: { today: INISIGN('aa1358ee-d30e-4289-a630-892cd1210857'), week: INISIGN('a8923cdb-9d92-46bc-b6a4-d026c2cf9a89') },
  // Dagens middag i dag, ukesmenyen på andre dager
  dinner:    { today: INISIGN('39b4039b-f157-4921-acac-6108ec5a88f3'), week: INISIGN('dd6ee59b-6e03-4215-8543-a01dbda54db7') },
  bakern:    { today: BAKERN_MENU_URL, week: BAKERN_MENU_URL },
  cafem:     { today: INISIGN('44f3e542-f212-4042-b9e2-d450bd84d31c'), week: INISIGN('e7a0be40-4bb4-462a-8feb-0f9b3f5012b9') }
};

function widgetUrl(id) {
  const w = MENU_WIDGETS[id];
  if (!w) return null;
  return (showingToday() && w.today) || w.week || w.today;
}

/** «Se menyen»-lenke som åpner kjøkkenets egen side i dialogen. */
function menuLink(id, name) {
  const url = widgetUrl(id);
  if (!url) return null;
  // Bare et øye nederst til venstre - teksten ligger i title/aria-label
  const link = el('a', 'menu-eye');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener';
  link.title = t().bakernLinkShort + ' – ' + name;
  link.setAttribute('aria-label', t().bakernLink.replace('Bakern', name));
  link.innerHTML = '<svg viewBox="0 0 24 24" class="ico-16"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  link.onclick = e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return; // la nettleseren åpne ny fane
    track('se_menyen', id);
    e.preventDefault();
    toggleBakern(true, url, name);
  };
  return link;
}

const FRIDAY_LINES = {
  no: ['Endelig fredag!', 'Ha en fin fredag!', 'Er det fredag? Ja. 🙌', 'God helg - men først lunsj.'],
  en: ['Finally Friday!', 'Have a great Friday!', 'Is it Friday? Yes. 🙌', 'Happy weekend - lunch first.']
};
const FRIDAY_IDX = Math.floor(Math.random() * 4);

// Kartposisjon og farge per sted. Juster left/top for å flytte markørene.
const GEO = {
  m:         { color: '#0080a6', dark: '#38c9e8', left: '74%', top: '56%', vote: true },
  fresh4you: { color: '#070452', dark: '#a08cff', left: '78%', top: '21%', vote: true },
  bakern:    { color: '#8a5a2b', dark: '#e0a066', left: '61%', top: '21%', vote: true },
  // Kafeer uten meny - bare navn og åpningstid
  expo:      { color: '#7a8a5e', dark: '#b3c48c', left: '86%', top: '30%', vote: false, cafe: true,
               name: 'Café Expo', hours: '08:00 – 15:00', noteKey: 'expoFriday' },
  hotspot:   { color: '#7a8a5e', dark: '#b3c48c', left: '45%', top: '50%', vote: false, cafe: true,
               name: 'Hot Spot', hours: '07:30 – 14:30' },
  // Cafe M har lunsjtilbud (nov. 2026) og vises som kort under Bakern
  cafem:     { color: '#6b7d4a', dark: '#b3c48c', left: '68%', top: '63%', vote: true,
               name: 'Cafe M', hours: '08:30 – 15:30' }
};

function isDark() {
  return document.documentElement.dataset.theme === 'dark';
}

// Eat The Street er lagt ned. Middagen er flyttet til Fresh 4 You og vises
// som en fane inne i det kortet.
// Rekkefølgen på siden: Fresh 4 You, Kantine M, Cafe M, Bakern
const LUNCH_IDS = ['fresh4you', 'm'];
const DINNER_HOST = 'fresh4you';
const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri'];

// Beregnet gangtid i minutter fra A3 og J3. Vises i kartpopupen.
const WALK = {
  bakern:    { A3: 3, J3: 4 },
  fresh4you: { A3: 4, J3: 5 },
  m:         { A3: 5, J3: 4 }
};

function walkText(id) {
  const w = WALK[id];
  return w ? '🚶 ' + Object.entries(w).map(([from, min]) => `${from}: ${min} min`).join(' · ') : '';
}

/** "10:30 – 14:00" -> [630, 780] i minutter, eller null. */
function parseHours(hours) {
  const m = String(hours || '').match(/(\d{1,2})[:.](\d{2})\s*[–-]\s*(\d{1,2})[:.](\d{2})/);
  return m ? [m[1] * 60 + +m[2], m[3] * 60 + +m[4]] : null;
}

/** Åpner/stenger-tekst for dagens tidspunkt, eller null når den ikke gjelder. */
function openState(hours) {
  const span = parseHours(hours);
  if (!span || !showingToday()) return null;
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  const [open, close] = span;
  const fmt = (s, v) => t()[s].replace('{n}', v).replace('{t}', v);
  if (mins < open - 90) {
    const hh = String(Math.floor(open / 60)).padStart(2, '0') + ':' + String(open % 60).padStart(2, '0');
    return { cls: 'later', text: fmt('opensAt', hh) };
  }
  if (mins < open) return { cls: 'soon', text: fmt('opensIn', open - mins) };
  if (mins >= close) return { cls: 'closed', text: t().closedToday };
  if (close - mins <= 45) return { cls: close - mins <= 15 ? 'closing' : 'open', text: fmt('closesIn', close - mins) };
  return { cls: 'open', text: t().openNow };
}

/** Liten status-tekst som oppdateres av klokka hvert halve minutt. */
function openBadge(hours) {
  const span = el('span', 'open-state');
  span.dataset.hours = hours || '';
  fillOpenBadge(span);
  return span;
}

function fillOpenBadge(span) {
  const s = openState(span.dataset.hours);
  span.hidden = !s;
  if (s) {
    span.className = 'open-state is-' + s.cls;
    span.textContent = s.text;
  }
  // Menykortet blir grått når stedet har stengt for i dag (ikke før det åpner)
  const card = span.closest('.lunch-layout .card, .cafe-tile');
  if (card) card.classList.toggle('is-closed', !!s && s.cls === 'closed');
}

setInterval(() => {
  $$('.open-state').forEach(fillOpenBadge);
  $$('.pin[data-hours]').forEach(p => p.classList.toggle('is-closed', openState(p.dataset.hours)?.cls === 'closed'));
  renderTip();
  updateCafeSummary();
  renderEvents();
}, 30000);

// Dagens tips fra /admin - vises bare på dagens meny og fram til kl. 12
function renderTip() {
  const box = document.getElementById('lunchTip');
  if (!box) return;
  const tip = state.tip;
  const show = !!tip && showingToday() && new Date().getHours() < 12;
  box.hidden = !show;
  if (!show) return;
  box.innerHTML = CLOCK;
  box.appendChild(el('span', null, (state.lang === 'en' && tip.textEn) ? tip.textEn : tip.text));
}

async function loadTip() {
  try {
    const r = await fetch('api/tip', { cache: 'no-store' });
    state.tip = (await r.json()).tip;
  } catch (e) {
    state.tip = null;
  }
  renderTip();
}

/** Fresh 4 You viser middagen (i kort og kart) når middagsfanen er valgt. */
function shownPlace(id) {
  const info = placeInfo(id);
  if (id !== DINNER_HOST || f4yTab() !== 'dinner') return info;
  return { ...placeInfo('dinner'), id, color: info.color, left: info.left, top: info.top,
           name: info.name, building: info.building, isDinner: true };
}

const state = {
  lang: 'no',
  day: null,
  f4yTab: null, // null = automatisk: middag etter kl. 14 i dag, ellers lunsj
  allergens: false,
  avoid: new Set(), // personlig allergenfilter (koder 1-14), lagret i nettleseren
  data: null,
  votes: {},
  myVote: null,
  hovered: null,
  selected: null,
  zoom: 1,
  panX: 0,
  panY: 0,
  copied: false
};

const $ = sel => document.querySelector(sel);
const $$ = sel => [...document.querySelectorAll(sel)];
const t = () => UI[state.lang];

// ------------------------------------------------------------------ url

function readUrl() {
  const p = new URLSearchParams(location.search);
  const lang = p.get('lang');
  const day = p.get('day');
  if (lang === 'en' || lang === 'no') state.lang = lang;
  if (DAY_KEYS.includes(day)) state.day = day;
  if (p.get('allergens') === '1') state.allergens = true;
}

function writeUrl() {
  const p = new URLSearchParams();
  if (state.lang !== 'no') p.set('lang', state.lang);
  if (state.day) p.set('day', state.day);
  if (state.allergens) p.set('allergens', '1');
  const qs = p.toString();
  history.replaceState(null, '', qs ? '?' + qs : location.pathname);
  document.documentElement.lang = state.lang;
}

// ------------------------------------------------------------------ data

function todayWeekKey() {
  const wd = new Date().getDay(); // 0 = søndag
  return wd >= 1 && wd <= 5 ? DAY_KEYS[wd - 1] : null;
}

/** Sant i helgen, så lenge brukeren ikke selv har valgt en ukedag. */
function isWeekend() {
  return !todayWeekKey() && !state.day;
}

/** Valgt dag, eller dagens ukedag når ingenting er valgt. */
function activeDay() {
  return state.day || todayWeekKey() || 'mon';
}

/** Sant når vi viser dagens dato - da gjelder dagfilene. */
function showingToday() {
  const today = todayWeekKey();
  return !!today && activeDay() === today;
}

/** Stemmetelling med riktig entalls-/flertallsform. */
function votesText(n) {
  return n + ' ' + (n === 1 ? t().votesLabelOne : t().votesLabel);
}

// Allergenkodene (1-14) fra kjøkkenet, oversatt til valgt språk
const ALLERGEN_NAMES = {
  no: ['', 'Egg', 'Fisk', 'Gluten', 'Melk', 'Nøtter', 'Peanøtter', 'Selleri', 'Sennep',
       'Sesamfrø', 'Skalldyr', 'Soya', 'Sulfitter', 'Bløtdyr', 'Lupin'],
  en: ['', 'Egg', 'Fish', 'Gluten', 'Milk', 'Nuts', 'Peanuts', 'Celery', 'Mustard',
       'Sesame seed', 'Shellfish', 'Soy', 'Sulphites', 'Molluscs', 'Lupine']
};

/** Rettene og deres allergenkoder for et sted på valgt dag, i valgt språk. */
function menuFor(id) {
  const data = state.data;
  if (!data || !data.places[id]) return { items: [], codes: [] };

  // Dagfilene er ferskere enn ukesmenyen - bruk dem når valgt dag er i dag
  if (showingToday()) {
    // Manuelt skrevet meny fra /admin vinner over alt (har ingen koder)
    const manual = data.manual?.[id]?.items;
    if (manual && manual.length) return { items: manual, codes: [] };

    const override = data.todayOverride?.[state.lang]?.[id];
    if (override?.items?.length) return { items: override.items, codes: override.codes || [] };
  }

  const place = data.places[id];
  const day = activeDay();
  return {
    items: place.week?.[state.lang]?.[day] || [],
    codes: place.weekCodes?.[state.lang]?.[day] || []
  };
}

/** Rettene som tekst - med allergener bak hver rett når de er slått på. */
function dishesFor(id) {
  const { items, codes } = menuFor(id);
  if (!state.allergens) return items;
  const names = ALLERGEN_NAMES[state.lang] || ALLERGEN_NAMES.no;
  return items.map((item, i) => {
    const list = (codes[i] || []).map(c => names[c]).filter(Boolean);
    return list.length ? `${item} (${list.join(', ')})` : item;
  });
}

// ------------------------------------------------------------------ avvikende åpningstider
// Jul, påske osv. fra /special-hours.json (settes i admin → Menyer).

/** Datoen (YYYY-MM-DD) for dagen som vises. I helgen: kommende uke. */
function activeDate() {
  const now = new Date();
  const wd = now.getDay();                       // 0 = søndag
  const monday = new Date(now);
  monday.setDate(now.getDate() + (wd === 0 ? 1 : wd === 6 ? 2 : 1 - wd));
  const d = new Date(monday);
  d.setDate(monday.getDate() + Math.max(0, DAY_KEYS.indexOf(activeDay())));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function specialPeriod(date = activeDate()) {
  return (state.special?.periods || []).find(p => p.from <= date && date <= (p.to || p.from)) || null;
}

/** { label, hours, note } for et sted på dagen som vises, eller null. hours: '' = vanlig tid. */
function specialFor(id, date) {
  const p = specialPeriod(date);
  if (!p) return null;
  const v = p.places?.[id] || {};
  return { label: p.label || '', hours: v.hours || '', note: v.note || '' };
}

function placeInfo(id) {
  const p = state.data?.places[id];
  const geo = GEO[id] || {};
  const sp = specialFor(id);
  const spHours = sp?.hours && sp.hours !== 'closed' ? sp.hours : '';
  return {
    id,
    name: p?.name || geo.name || id,
    hours: spHours || p?.hours || geo.hours || '',
    lunchHours: spHours || p?.lunchHours || '',
    closedLabel: sp?.hours === 'closed' ? (sp.label || '–') : '',
    specialLabel: spHours ? sp.label : '',
    specialNote: sp?.note || '',
    building: p?.building || '',
    color: (isDark() ? geo.dark : geo.color) || '#1c16c5',
    left: geo.left,
    top: geo.top,
    cafe: !!geo.cafe,
    manual: showingToday() && !!state.data?.manual?.[id]?.items?.length,
    note: geo.noteKey ? t()[geo.noteKey] : '',
    dishes: geo.cafe ? [] : dishesFor(id),
    dishCodes: geo.cafe ? [] : menuFor(id).codes
  };
}

// ------------------------------------------------------------------ render

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

const CLOCK = '<svg viewBox="0 0 24 24" class="ico-14"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>';

// Navnet i «Om siden» settes av serveren fra AUTHOR_NAME i .env
function authorName() {
  const v = document.querySelector('meta[name="author-name"]')?.content || '';
  return v && !v.includes('__AUTHOR_NAME__') ? v
    : (state.lang === 'en' ? 'a colleague at Fornebu' : 'en kollega på Fornebu');
}

function renderStrings() {
  // Berøringsskjerm uten mus (mobil, nettbrett, utbrettet iPhone Duo): «trykk» i stedet for «hold musepekeren»
  const touch = matchMedia('(hover: none)').matches;
  // «Bli med i Webex-gruppen»: egen tekst når knappen går til Lunchbot (BOT_EMAIL satt)
  const viaBot = document.getElementById('aboutWebexLink')?.dataset.mode === 'bot';
  $$('[data-t]').forEach(n => {
    let key = touch && t()[n.dataset.t + 'Touch'] ? n.dataset.t + 'Touch' : n.dataset.t;
    if (viaBot && t()[key + 'Bot']) key += 'Bot';
    n.textContent = (t()[key] || '').replace('{name}', authorName());
  });
  $('#copyBtn').title = t().copyMenu;
  $('#copyBtn').setAttribute('aria-label', t().copyMenu);
  const inst = $('#installBtn');
  if (inst) {
    inst.title = t().install;
    inst.setAttribute('aria-label', t().install);
  }
  $('#fbMessage').placeholder = t().fbPlaceholder;
  if (state.banner) renderBanner();
  const now = new Date();
  $('#datestamp').textContent = now.toLocaleDateString(
    state.lang === 'en' ? 'en-GB' : 'nb-NO',
    { weekday: 'long', day: 'numeric', month: 'long' }
  ) + ' (' + (state.lang === 'en' ? 'Week ' : 'Uke ') + isoWeek(now) + ')';
  document.title = state.lang === 'en' ? 'Lunch Menu Fornebu' : 'Lunsjmeny Fornebu';
  syncThemeLabel();
  if (typeof syncSeasonBtn === 'function') syncSeasonBtn();
  if (typeof syncPushBtn === 'function') syncPushBtn();

  const brand = $('.nav-brand');
  if (brand) brand.textContent = '🍽️ ' + (state.lang === 'en' ? 'Lunch Menu Fornebu' : 'Lunsjmeny Fornebu');

  const isFriday = todayWeekKey() === 'fri';
  const lines = FRIDAY_LINES[state.lang];
  $('#fridayLine').textContent = lines[FRIDAY_IDX % lines.length];
  $('#fridayBanner').hidden = !isFriday;
  const coffee = $('#fridayCoffee');
  if (coffee) {
    coffee.textContent = t().fridayCoffee;
    coffee.hidden = !isFriday;
  }
}

function renderTabs() {
  $$('[data-lang]').forEach(b => {
    b.className = 'btn btn-sm ' + (b.dataset.lang === state.lang ? 'btn-secondary' : 'btn-ghost');
  });
  // Allergener vises på valgt språk for alle dager (kodene ligger i menu.json)
  const allergyBtn = $('#allergyToggle');
  allergyBtn.classList.toggle('is-on', state.allergens);
  allergyBtn.disabled = false;
  allergyBtn.setAttribute('aria-pressed', state.allergens ? 'true' : 'false');
  allergyBtn.title = state.allergens ? t().allergyOnHint : t().allergyOffHint;

  const active = activeDay();
  const group = $('#weekTabs');
  group.textContent = '';
  const today = todayWeekKey();
  DAY_KEYS.forEach(k => {
    const b = el('button', 'btn ' + (active === k ? 'btn-primary' : 'btn-ghost'));
    b.type = 'button';
    const isToday = k === today;
    if (isToday) b.classList.add('is-today');

    const long = el('span', 'd-long', t()[k]);
    const short = el('span', 'd-short', t()[k + 'Short']);
    if (isToday) {
      long.appendChild(el('span', 'today-suffix', ' ' + t().todaySuffix));
      short.appendChild(el('span', 'today-dot'));
    }
    b.appendChild(long);
    b.appendChild(short);
    b.onclick = () => { if (state.day !== k) track('dag'); state.day = k; state.selected = null; writeUrl(); render(); };
    group.appendChild(b);
  });

  const weekend = isWeekend();
  $('.day-row').hidden = weekend;
  $('.section-row').hidden = weekend;
  $('#weekendCard').hidden = !weekend;
  $('#lunchSection').hidden = weekend;
  $('#cafeSection').hidden = weekend;
}

/** Fanen i Fresh 4 You-kortet. Uten eget valg: middag etter kl. 14 i dag. */
function f4yTab() {
  if (placeInfo('dinner').closedLabel) return 'lunch';
  if (state.f4yTab) return state.f4yTab;
  return showingToday() && new Date().getHours() >= 14 ? 'dinner' : 'lunch';
}

// Tom meny: si om den ikke er lagt ut ennå, om dagen er over, eller om stedet
// bare legger ut samme dag - i stedet for et generelt «Ingen meny publisert».
const WEEK_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri'];
function emptyMenuText(id) {
  const today = todayWeekKey();
  const day = activeDay();
  if (showingToday()) {
    const end = (placeInfo(id).lunchHours || placeInfo(id).hours || '').match(/(\d{1,2})[:.](\d{2})\s*$/);
    const now = new Date();
    if (end && now.getHours() * 60 + now.getMinutes() > +end[1] * 60 + +end[2]) return t().noMenuToday;
    const gen = state.data?.generated ? new Date(state.data.generated) : null;
    const checked = gen && !isNaN(gen) && gen.toDateString() === now.toDateString()
      ? ' ' + fill(t().noMenuChecked, { t: gen.toLocaleTimeString(state.lang === 'en' ? 'en-GB' : 'nb-NO', { hour: '2-digit', minute: '2-digit' }) })
      : '';
    return t().noMenuYet + checked;
  }
  if (today && WEEK_KEYS.indexOf(day) < WEEK_KEYS.indexOf(today)) return t().noMenuPast;
  // Steder uten ukesmeny (f.eks. Bakern) legger bare ut dagens meny
  const week = state.data?.places?.[id]?.week?.[state.lang] || {};
  if (!WEEK_KEYS.some(k => week[k]?.length)) return t().noMenuSameDay;
  return t().noMenuYet;
}

function dishList(info) {
  const box = el('div', 'dishes');
  if (!info.dishes.length) {
    box.appendChild(el('div', 'empty', emptyMenuText(info.id)));
    return box;
  }
  const names = ALLERGEN_NAMES[state.lang] || ALLERGEN_NAMES.no;
  info.dishes.forEach((d, i) => {
    const row = el('div', 'dish');
    // Personlig filter: bare aktivt når allergenene vises
    const hit = state.allergens && state.avoid.size
      ? (info.dishCodes?.[i] || []).filter(c => state.avoid.has(c)) : [];
    const dot = el('span', 'dot');
    dot.style.background = info.color;
    if (hit.length) {
      row.classList.add('is-avoid');
      dot.textContent = '⚠';
      dot.style.background = 'none';
    }
    row.appendChild(dot);
    const text = el('span');
    text.appendChild(el('span', 'dish-name', d));
    if (hit.length) {
      text.appendChild(el('span', 'avoid-match',
        t().avoidMatch.replace('{list}', hit.map(c => names[c].toLowerCase()).join(', '))));
    }
    row.appendChild(text);
    box.appendChild(row);
  });
  return box;
}

// Kompakt toppline i kortene: «BYGG C/D · 🕒 10:30 – 14:00 · Åpent nå», med
// øyet (og evt. «Lunsjtilbud») helt til høyre. Erstatter den egne timer-linjen.
function cardMeta(info, hours, right = [], sp = info) {
  const meta = el('div', 'card-meta');
  // Venstre del brytes ved behov; øyet står alltid til høyre på første linje
  const left = el('div', 'meta-left');
  const kicker = el('span', 'card-kicker', t().buildingLabel + ' ' + info.building);
  if (info.manual) kicker.appendChild(el('span', 'manual-flag', t().manualFlag));
  left.appendChild(kicker);
  if (sp.closedLabel) {
    // Avvikende åpningstider: stengt hele dagen
    left.appendChild(el('span', 'meta-closed', fill(t().spClosed, { l: sp.closedLabel })));
  } else {
    const h = el('span', 'meta-hours');
    h.innerHTML = CLOCK;
    h.appendChild(el('span', null, hours));
    left.appendChild(h);
    if (sp.specialLabel) left.appendChild(el('span', 'meta-special', sp.specialLabel));
    left.appendChild(openBadge(hours));
  }
  if (sp.specialNote) left.appendChild(el('span', 'meta-note', sp.specialNote));
  meta.appendChild(left);
  const r = el('span', 'meta-right');
  right.filter(Boolean).forEach(x => r.appendChild(x));
  if (r.childNodes.length) meta.appendChild(r);
  return meta;
}

function canteenCard(info, withVote) {
  const card = el('div', 'card elev-sm canteen');
  card.style.borderTopColor = info.color;
  const head = el('div', 'card-head');   // fylles under, når vi vet om middag vises
  card.appendChild(head);
  const titleRow = el('div', 'card-title-row');
  titleRow.appendChild(el('div', 'card-title', info.name));
  card.appendChild(titleRow);

  let shown = info;
  // Middagsfanen vises ikke når middagen er stengt (f.eks. i romjula)
  if (info.id === DINNER_HOST && !placeInfo('dinner').closedLabel) {
    const tab = f4yTab();
    const seg = el('div', 'card-seg');
    seg.setAttribute('role', 'tablist');
    [['lunch', t().lunch], ['dinner', t().dinner]].forEach(([k, label]) => {
      const b = el('button', 'card-seg-opt' + (tab === k ? ' is-on' : ''), label);
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', tab === k ? 'true' : 'false');
      b.onclick = () => { if (k === 'dinner' && state.f4yTab !== 'dinner') track('middagsfane'); state.f4yTab = k; renderCanteens(); renderMap(); };
      seg.appendChild(b);
    });
    titleRow.appendChild(seg);   // Lunsj | Middag står ved navnet
    if (tab === 'dinner') shown = { ...placeInfo('dinner'), color: info.color };
  }

  const showingDinner = info.id === DINNER_HOST && f4yTab() === 'dinner';
  const link = menuLink(shown.isDinner || showingDinner ? 'dinner' : info.id, info.name);
  head.replaceWith(cardMeta(info, shown.hours, [link], shown));
  const chip = shown.isDinner ? null : groupChip(info.id);
  if (chip) card.appendChild(chip);

  if (shown.closedLabel) {
    card.classList.add('is-closed');
    const box = el('div', 'dishes');
    box.appendChild(el('div', 'empty', fill(t().spClosedMenu, { l: shown.closedLabel })));
    card.appendChild(box);
    return card;
  }
  card.appendChild(dishList(shown));

  card.style.setProperty('--place', info.color);   // hover-farge på «Se menyen»
  // Stemmingen gjelder lunsjen - ikke vis den på middagsfanen
  const foot = voteFoot(info, withVote && !showingDinner);
  if (foot) card.appendChild(foot);
  return card;
}

// Bunnlinjen i kortet: stemmetall og «Jeg spiser her». Vises bare når
// stemming er slått på i admin (av som standard - få brukte den).
function voteFoot(info, withVote = true) {
  if (!withVote || !state.showVotes) return null;
  const foot = el('div', 'vote-foot');
  {
    const count = state.votes[info.id] || 0;
    const mine = state.myVote === info.id;

    // Kort versjon («7 stemmer») vises når kortet er smalt - se styles.css
    const vc = el('span', 'vote-count');
    vc.appendChild(el('span', 'vote-count-long', votesText(count)));
    vc.appendChild(el('span', 'vote-count-short', count + ' ' + (count === 1 ? t().votesShortOne : t().votesShort)));
    foot.appendChild(vc);

    const btn = el('button', 'btn btn-sm ' + (mine ? 'btn-secondary' : 'btn-ghost'),
      mine ? t().votedLabel : t().voteLabel);
    btn.type = 'button';
    btn.onclick = () => castVote(info.id, btn);
    btn.onmouseenter = () => setHover(info.id);
    btn.onmouseleave = () => setHover(null);
    btn.onfocus = () => setHover(info.id);
    btn.onblur = () => setHover(null);
    foot.appendChild(btn);
    return foot;
  }
}

// Linje under datoen når en avvikende periode gjelder dagen som vises
function renderSpecialNotice() {
  let n = $('#specialNotice');
  if (!n) {
    n = el('p', 'special-notice');
    n.id = 'specialNotice';
    $('#datestamp')?.after(n);
  }
  const p = specialPeriod();
  n.hidden = !p;
  if (!p) return;
  const allClosed = ['fresh4you', 'm', 'bakern', 'cafem'].every(id => p.places?.[id]?.hours === 'closed');
  n.textContent = fill(allClosed ? t().spAllClosed : t().spNotice, { l: p.label || '' });
}

function renderCanteens() {
  renderSpecialNotice();
  const grid = $('#canteenCards');
  grid.textContent = '';
  LUNCH_IDS.forEach(id => grid.appendChild(canteenCard(placeInfo(id), showingToday())));
  renderSideCards(); // stemmetallene i Bakern- og Cafe M-kortet følger kantinene
  $$('.lunch-layout .open-state').forEach(fillOpenBadge); // nå er kortene i DOM-en
}

// Midlertidig banner satt fra /admin. Skjules per bruker via localStorage,
// nøkkelen inneholder bannerets id så et nytt banner alltid vises igjen.
async function loadBanner() {
  const box = $('#siteBanner');
  if (!box) return;
  try {
    const r = await fetch('api/banner', { cache: 'no-store' });
    const { banner } = await r.json();
    if (!banner) { box.hidden = true; return; }

    let hidden = null;
    try { hidden = localStorage.getItem('lunsj-banner-hidden'); } catch (e) {}
    if (hidden === banner.id) { box.hidden = true; return; }

    state.banner = banner;
    renderBanner();
  } catch (e) {
    box.hidden = true;
  }
}

function renderBanner() {
  const box = $('#siteBanner');
  const banner = state.banner;
  if (!box || !banner) return;
  box.className = 'site-banner tone-' + banner.tone;
  $('#siteBannerEmoji').textContent = banner.emoji || '';
  $('#siteBannerText').textContent =
    (state.lang === 'en' && banner.textEn) ? banner.textEn : banner.text;
  const x = $('#siteBannerClose');
  x.hidden = !banner.dismissible;
  x.title = t().bannerHide;
  x.setAttribute('aria-label', t().bannerHide);
  x.onclick = () => {
    box.hidden = true;
    try { localStorage.setItem('lunsj-banner-hidden', banner.id); } catch (e) {}
  };
  box.hidden = false;
}

// Bakern og Cafe M står under hverandre i en sidekolonne ved siden av de to
// kantinene - tonet i stedets farge så de skiller seg fra kantinekortene.
// Øverst handler det bare om mat: kortene viser lunsjtiden (og blir grå
// kl. 14). Kafétilbudet og åpningstidene står i «Kafeer og bakeri» lenger ned.
const SIDE_CARDS = [
  { id: 'cafem', el: '#cafemCard' },
  { id: 'bakern', el: '#bakeryCard' }
];

function renderSideCards() {
  SIDE_CARDS.forEach(renderSideCard);
}

function renderSideCard({ id, el: sel }) {
  const info = placeInfo(id);
  const card = $(sel);
  if (!card) return;
  card.textContent = '';
  card.style.setProperty('--place', info.color);

  const lunch = info.lunchHours || info.hours;
  card.appendChild(cardMeta(info, lunch, [menuLink(id, info.name)]));
  const titleRow = el('div', 'card-title-row');
  titleRow.appendChild(el('div', 'card-title', info.name));
  titleRow.appendChild(el('span', 'lunch-tag', t().lunchTag));
  card.appendChild(titleRow);
  const chip = groupChip(id);
  if (chip) card.appendChild(chip);

  card.classList.toggle('is-closed', !!info.closedLabel);
  if (info.closedLabel) {
    const box = el('div', 'dishes');
    box.appendChild(el('div', 'empty', fill(t().spClosedMenu, { l: info.closedLabel })));
    card.appendChild(box);
    return;
  }
  card.appendChild(dishList(info));

  // Forhåndsvisning i dialog; ny fane som reserve inne i dialogen
  const foot = voteFoot(info, showingToday());
  if (foot) card.appendChild(foot);
}

/** Sist endret på kildefila menyen faktisk kommer fra. */
function updatedFor(id) {
  const data = state.data;
  if (!data) return '';
  const daily = data.todayOverride?.no?.[id]?.items?.length;
  return (showingToday() && daily && data.dailyUpdated)
    ? data.dailyUpdated
    : data.places?.[id]?.updated || '';
}

function stampText(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d)) return '';
  const locale = state.lang === 'en' ? 'en-GB' : 'no-NO';
  return t().lastUpdated + ' ' + d.toLocaleString(locale, {
    day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
  });
}

function applyMapTransform() {
  const inner = $('#mapInner');
  inner.style.transform =
    `translate(${state.panX}px, ${state.panY}px) scale(${state.zoom})`;
  $('#mapZoomOut').disabled = state.zoom <= 1;
  $('#mapZoomIn').disabled = state.zoom >= 4;
  $('#map').classList.toggle('zoomed', state.zoom > 1);
}

/** Holder kartet innenfor rammen når man zoomer eller drar. */
function clampPan() {
  const box = $('#map').getBoundingClientRect();
  const maxX = (box.width * (state.zoom - 1)) / 2;
  const maxY = (box.height * (state.zoom - 1)) / 2;
  state.panX = Math.max(-maxX, Math.min(maxX, state.panX));
  state.panY = Math.max(-maxY, Math.min(maxY, state.panY));
}

function setZoom(next, originX, originY) {
  const prev = state.zoom;
  state.zoom = Math.max(1, Math.min(4, next));
  if (state.zoom === 1) {
    state.panX = 0;
    state.panY = 0;
  } else if (originX != null) {
    // Zoom mot punktet under pekeren
    const k = state.zoom / prev;
    state.panX = originX - k * (originX - state.panX);
    state.panY = originY - k * (originY - state.panY);
    clampPan();
  } else {
    clampPan();
  }
  applyMapTransform();
}

function renderLegend() {
  const box = $('#mapLegend');
  if (!box) return;
  box.textContent = '';
  const c = id => placeInfo(id).color;
  const groups = [
    { label: t().legendCanteens, fill: 'linear-gradient(100deg, ' + c('m') + ' 0 50%, ' + c('fresh4you') + ' 50% 100%)' },
    { label: t().legendBakery, fill: c('bakern') },
    { label: t().legendCafes, fill: c('expo') }
  ];
  groups.forEach(g => {
    const chip = el('span', 'legend-chip', g.label);
    chip.style.background = g.fill;
    box.appendChild(chip);
  });
}

function renderMap() {
  const map = $('#mapInner');
  map.textContent = '';

  const img = el('img');
  img.src = 'fornebu-kart.png';
  img.alt = 'Kart over Fornebu';
  img.draggable = false;
  map.appendChild(img);

  Object.keys(GEO).forEach(id => {
    const info = shownPlace(id);
    const holder = el('div', 'pin-holder' + (state.hovered === id ? ' hot' : ''));
    holder.style.left = info.left;
    holder.style.top = info.top;
    holder.onmouseenter = () => setHover(id);
    holder.onmouseleave = () => setHover(null);

    const pin = el('button', 'pin');
    pin.type = 'button';
    pin.style.background = info.color;
    // Markøren blir grå når stedet har stengt for i dag, som kortene
    pin.dataset.hours = info.hours || '';
    pin.classList.toggle('is-closed', !!info.closedLabel || openState(info.hours)?.cls === 'closed');
    pin.appendChild(el('span', 'dot'));
    pin.appendChild(el('span', 'pin-label', info.name));
    if (state.myVote === id) pin.appendChild(el('span', 'pin-star', '★'));
    pin.onclick = () => {
      // Trykk på samme markør igjen lukker den - både på mobil og PC
      if (state.selected === id) {
        state.selected = null;
        setHover(null);
      } else {
        state.selected = id;
        setHover(id);
        track('kart', id);
      }
      renderMap();
    };
    pin.onfocus = () => setHover(id);
    pin.onblur = () => setHover(null);
    holder.appendChild(pin);

    // Motvirk skaleringen så markørene beholder lesbar størrelse
    holder.style.setProperty('--pin-scale', (1 / state.zoom).toFixed(3));

    const narrow = window.matchMedia('(max-width: 620px)').matches;
    const above = parseFloat(info.top) >= 45;
    // Ankre popupen mot nærmeste kartkant, ellers stikker den utenfor bildet
    const left = parseFloat(info.left);
    const side = left > 60 ? 'to-right' : (left < 40 ? 'to-left' : 'centered');
    const pop = el('div', 'pin-pop ' + (above ? 'above' : 'below') + ' ' + side +
      (narrow ? ' compact' : ''));

    // På mobil er kartet lavt - kicker og åpningstid utgår, de står i
    // detaljkortet under kartet. Bare navn og retter får plass.
    if (!narrow) {
      pop.appendChild(el('div', 'pin-pop-kicker',
        (info.cafe ? t().cafeLabel : t().buildingLabel + ' ' + info.building) +
        (info.isDinner ? ' · ' + t().dinnerKicker : '')));
    }
    pop.appendChild(el('div', 'pin-pop-name', info.name));
    if (info.closedLabel) {
      pop.appendChild(el('div', 'pin-pop-hours', fill(t().spClosed, { l: info.closedLabel })));
    } else if (!narrow || info.cafe) {
      const ph = el('div', 'pin-pop-hours', info.hours + (info.specialNote ? ' · ' + info.specialNote : ''));
      ph.appendChild(openBadge(info.hours));
      pop.appendChild(ph);
    }
    if (!narrow && WALK[id]) {
      const walk = el('div', 'pin-pop-walk', walkText(id));
      walk.title = t().walkTitle;
      pop.appendChild(walk);
    }
    if (info.lunchHours && info.lunchHours !== info.hours && !narrow && !info.closedLabel) {
      pop.appendChild(el('div', 'pin-pop-window',
        '(' + t().lunchWindow + ' ' + info.lunchHours + ')'));
    }
    if (info.cafe) {
      if (info.note) {
        const fri = todayWeekKey() === 'fri';
        pop.appendChild(el('div', 'pin-pop-note' + (fri ? ' hot' : ''),
          fri ? t().expoFridayToday : info.note));
      }
    } else if (!info.closedLabel) {
      const dishes = el('div', 'pin-pop-dishes');
      if (info.dishes.length) {
        info.dishes.forEach(d => dishes.appendChild(el('div', null, d)));
      } else {
        dishes.appendChild(el('div', 'empty', emptyMenuText(id)));
      }
      pop.appendChild(dishes);
    }
    holder.appendChild(pop);

    map.appendChild(holder);
  });

  applyMapTransform();
  renderMapDetail();
}

function renderMapDetail() {
  const detail = $('#mapDetail');
  detail.textContent = '';
  const shownId = state.selected || state.hovered;
  if (!shownId) {
    detail.appendChild(el('p', 'map-hint', t().mapEmpty));
    return;
  }
  const info = shownPlace(shownId);
  const card = el('div', 'card map-detail');
  card.appendChild(el('div', 'card-kicker',
    (info.cafe ? t().cafeLabel : t().buildingLabel + ' ' + info.building) +
    (info.isDinner ? ' · ' + t().dinnerKicker : '')));
  card.appendChild(el('div', 'card-title', info.name));
  const dh = el('div', 'detail-hours', info.hours);
  dh.appendChild(openBadge(info.hours));
  card.appendChild(dh);
  if (WALK[shownId]) {
    const walk = el('div', 'detail-walk', walkText(shownId));
    walk.title = t().walkTitle;
    card.appendChild(walk);
  }
  if (info.lunchHours) {
    card.appendChild(el('div', 'detail-window',
      '(' + t().lunchWindow + ' ' + info.lunchHours + ')'));
  }
  if (info.cafe) {
    if (info.note) {
      const fri = todayWeekKey() === 'fri';
      card.appendChild(el('div', 'detail-note' + (fri ? ' hot' : ''),
        fri ? t().expoFridayToday : info.note));
    }
  } else {
    const dishes = el('div', 'detail-dishes');
    info.dishes.forEach(d => dishes.appendChild(el('div', null, d)));
    card.appendChild(dishes);
  }
  if (GEO[shownId]?.vote) {
    card.appendChild(el('div', 'card-meta', votesText(state.votes[shownId] || 0)));
  }
  detail.appendChild(card);
}

function setHover(id) {
  state.hovered = id;
  $$('.pin-holder').forEach((n, i) => {
    n.classList.toggle('hot', Object.keys(GEO)[i] === id);
  });
  renderMapDetail();
}

/** Nyeste endring på tvers av alle menyfilene, til bunnlinja. */
function renderLastStamp() {
  const box = $('#lastStamp');
  const data = state.data;
  if (!box || !data) return;
  const all = [data.generated, data.dailyUpdated,
    ...Object.values(data.places || {}).map(p => p.updated)]
    .map(s => new Date(s)).filter(d => !isNaN(d));
  if (!all.length) { box.textContent = ''; return; }
  box.textContent = stampText(new Date(Math.max(...all)).toISOString());
}

/** ISO 8601-ukenummer (norsk standard: uka starter mandag). */
function isoWeek(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  return Math.ceil(((d - new Date(Date.UTC(d.getUTCFullYear(), 0, 1))) / 86400000 + 1) / 7);
}

function render() {
  renderStrings();
  renderLastStamp();
  renderTabs();
  // Hjulet tegnes på nytt ved språk- og temabytte mens dialogen står åpen.
  if (wheelModal && !wheelModal.hidden) renderWheel();
  const sb = $('#searchBtn');
  if (sb) { sb.title = t().searchBtn; sb.setAttribute('aria-label', t().searchBtn); }
  renderAvoid();
  renderCanteens();
  renderCafes();
  renderEvents();
  renderTogether();
  renderMap();
  renderLegend();
  renderTip();
}

// ------------------------------------------------------------------ kafeer

// Kafeer og bakeri: kaffe, bakst og åpningstider, adskilt fra maten øverst.
// Sammenfoldet som standard; valget huskes i nettleseren.
// Rekkefølgen følger lunsjkortene: Cafe M og Bakern står rett under sitt eget
// lunsjkort (kolonne 3 og 4), Hot Spot og Café Expo under kantinene.
const CAFES = [
  { id: 'hotspot', offer: 'offerCafe' },
  { id: 'expo', offer: 'offerExpo' },
  { id: 'cafem', offer: 'offerCafe', lunch: true },
  { id: 'bakern', kind: 'bakery', offer: 'offerBakern', lunch: true }
];

// Hele åpningstiden, ikke lunsjvinduet som står på kortene øverst
function cafeHours(id) {
  const sp = specialFor(id);
  if (sp?.hours === 'closed') return '';
  return sp?.hours || state.data?.places?.[id]?.hours || GEO[id]?.hours || '';
}

function renderCafes() {
  const box = $('#cafeSection');
  if (!box) return;
  const grid = $('#cafeGrid');
  grid.textContent = '';
  CAFES.forEach(c => {
    const info = placeInfo(c.id);
    const hours = cafeHours(c.id);
    const tile = el('div', 'cafe-tile');
    tile.style.setProperty('--place', info.color);
    const kind = c.kind === 'bakery' ? t().bakeryLabel : t().cafeLabel;
    tile.appendChild(el('span', 'card-kicker',
      (info.building ? t().buildingLabel + ' ' + info.building + ' · ' : '') + kind));
    tile.appendChild(el('span', 'cafe-name', info.name));
    const h = el('span', 'cafe-hours');
    if (info.closedLabel) {
      tile.classList.add('is-closed');
      h.appendChild(el('span', 'meta-closed', fill(t().spClosed, { l: info.closedLabel })));
    } else {
      h.innerHTML = CLOCK;
      h.appendChild(el('span', 'nowrap', hours));
      if (info.specialLabel) h.appendChild(el('span', 'meta-special', info.specialLabel));
      h.appendChild(openBadge(hours));
    }
    tile.appendChild(h);
    tile.appendChild(el('span', 'cafe-offer', t()[c.offer]));
    if (c.lunch && info.lunchHours) {
      tile.appendChild(el('span', 'cafe-lunch', '🍽 ' + t().cafesLunch.replace('{t}', info.lunchHours)));
    }
    if (info.note) {
      const fri = todayWeekKey() === 'fri';
      tile.appendChild(el('span', 'cafe-note' + (fri ? ' hot' : ''), fri ? t().expoFridayToday : info.note));
    }
    grid.appendChild(tile);
  });
  $$('#cafeGrid .open-state').forEach(fillOpenBadge);
  $('#cafeTitle').textContent = t().cafesTitle;
  updateCafeSummary();
}

function updateCafeSummary() {
  const sum = $('#cafeSummary');
  if (!sum) return;
  const states = CAFES.map(c => openState(cafeHours(c.id)));
  if (!states.some(Boolean)) { sum.textContent = t().cafesAll; return; }
  const open = states.filter(s => s && ['open', 'closing'].includes(s.cls)).length;
  sum.textContent = t().cafesOpen.replace('{n}', open).replace('{m}', CAFES.length);
}

(() => {
  const box = $('#cafeSection');
  if (!box) return;
  try { box.open = localStorage.getItem('lunsj-cafes') === 'open'; } catch (e) {}
  box.addEventListener('toggle', () => {
    try { localStorage.setItem('lunsj-cafes', box.open ? 'open' : 'closed'); } catch (e) {}
    if (box.open) track('kafeer');
  });
})();

// ------------------------------------------------------------------ fellesskap
//
// To ting som ikke handler om selve menyen:
// - «Skjer på Fornebu»: hendelser lagt inn i admin. Dagens vises øverst,
//   resten av uka i en sammenfoldbar seksjon under kafeene.
// - «Lunsj sammen»: lag en gruppe og stem på hvor dere skal spise, bli med i
//   åpne grupper, eller meld deg på tilfeldig lunsj og bli satt sammen med
//   andre. Alt gjelder bare i dag.

const CUI = {
  no: {
    evTitle: 'Skjer på Fornebu', evToday: 'I dag', evTomorrow: 'I morgen', evWeek: '{n} senere denne uka',
    evOne: '1 senere denne uka', evNone: 'Ingenting meldt de neste dagene.', evMore: 'Les mer',
    tgTitle: 'Spis sammen', tgBtn: 'Grupper', tgChip: '👥 {g} spiser her kl. {t} ({n})',
    tgIntro: 'Bestem hvor dere skal spise sammen, eller bli med andre - også folk du ikke kjenner ennå.',
    tgCreate: 'Lag gruppe', tgRandom: 'Finn lunsjpartner', tgOpen: 'Åpne grupper i dag - alle kan bli med',
    tgJoin: 'Bli med', tgLeave: 'Forlat gruppen', tgShare: 'Kopier lenke', tgCopied: 'Lenken er kopiert!',
    tgMembers: '{n} med', tgVote: 'Hvor skal dere spise?', tgWinner: '🏆 Dere spiser på {p} kl. {t}',
    tgTie: 'Uavgjort - stem videre!', tgNoVotes: 'Ingen har stemt ennå.', tgYou: 'deg',
    tgYourName: 'Fullt navn', tgNameHint: 'Skriv gjerne fullt navn, så er det lettere å kjenne hverandre igjen. Vises for de andre og slettes ved midnatt.',
    tgNamePh: 'Fornavn Etternavn', tgEmail: 'E-post (valgfritt)', tgEmailPh: 'fornavn.etternavn@telenor.com',
    tgEmailHint: 'Brukes bare til å lage en Teams-chat med gruppen. Bare de andre i gruppen ser den, og den slettes ved midnatt.',
    tgTeams: '💬 Teams-chat med gruppen', tgTeamsWait: 'Teams-chat blir mulig når noen andre i gruppen også har lagt inn e-post.',
    tgAddEmail: 'Legg til e-post', tgEmailTitle: 'Din e-post i «{g}»', tgSave: 'Lagre',
    tgGroupName: 'Navn på gruppen', tgGroupPh: 'F.eks. Team Smart Feilsøk', tgTime: 'Klokkeslett',
    tgOpenCheck: 'Åpen gruppe - vis den på forsiden så andre kan bli med',
    tgCreateBtn: 'Lag gruppe', tgJoinTitle: 'Bli med i «{g}»', tgJoinBtn: 'Bli med',
    tgRandomTitle: 'Finn lunsjpartner',
    tgRandomIntro: 'Velg ett eller flere tidspunkter som passer. En halvtime før hvert tidspunkt settes de påmeldte sammen {size}, og gruppen dukker opp her. Er du alene på et tidspunkt, prøver vi det neste du har valgt.',
    tgSizeAll: 'i én gruppe', tgSizeMax: 'i tilfeldige grupper på opptil {n}',
    tgRandomBtn: 'Meld meg på', tgRandomSave: 'Lagre', tgRandomOff: 'Meld meg av', tgPickSlot: 'Velg minst ett tidspunkt.',
    tgSlotCount: '{n} påmeldt', tgSlotClosed: 'stengt',
    tgSignedUp: 'Tilfeldig lunsj {d} - hvem er med?', tgSignedUpJoin: 'Meld på',
    tgDayTitleToday: 'i dag',
    tgDayToday: 'Gjelder i dag.', tgDayNext: 'Påmeldingen for i dag er stengt - dette gjelder {d}.',
    tgInPool: 'Du er påmeldt tilfeldig lunsj {d} kl. {t}. Gruppen settes sammen en halvtime før - kom tilbake hit da.',
    tgInPoolAll: 'Du er med på lunsj {d} kl. {t}. Alle som velger samme tidspunkt spiser sammen. En halvtime før blir dere en gruppe her, der dere kan stemme om kantine.',
    tgRandomIntroAll: 'Velg ett eller flere tidspunkter som passer. Alle som velger samme tidspunkt spiser sammen, og du ser hvem som er med. En halvtime før blir dere en gruppe her, der dere kan stemme om kantine. Velger du flere tidspunkter, havner du på det første der noen andre også er med.',
    tgDayWordToday: 'i dag', tgAnd: ' eller ', tgChange: 'Endre',
    tgInPoolOff: 'Meld av', tgAlone: 'Ingen andre meldte seg på tilfeldig lunsj kl. {t} i dag. Prøv igjen en annen dag!',
    tgRandomGroup: 'Tilfeldig lunsj - si hei til hverandre! 👋', tgOpenTag: 'åpen', tgPrivateTag: 'privat',
    tgShareHint: 'Del lenken med dem du vil spise med.', tgGone: 'Gruppen finnes ikke lenger - grupper gjelder bare for i dag.',
    tgFull: 'Gruppen er full.', tgError: 'Noe gikk galt: {e}', tgClose: 'Lukk'
  },
  en: {
    evTitle: 'Happening at Fornebu', evToday: 'Today', evTomorrow: 'Tomorrow', evWeek: '{n} later this week',
    evOne: '1 later this week', evNone: 'Nothing scheduled for the next few days.', evMore: 'Read more',
    tgTitle: 'Eat together', tgBtn: 'Groups', tgChip: '👥 {g} is eating here at {t} ({n})',
    tgIntro: 'Decide where to eat together, or join others - including people you have not met yet.',
    tgCreate: 'Create group', tgRandom: 'Find a lunch buddy', tgOpen: 'Open groups today - anyone can join',
    tgJoin: 'Join', tgLeave: 'Leave group', tgShare: 'Copy link', tgCopied: 'Link copied!',
    tgMembers: '{n} going', tgVote: 'Where do you want to eat?', tgWinner: '🏆 You are eating at {p} at {t}',
    tgTie: 'It is a tie - keep voting!', tgNoVotes: 'No votes yet.', tgYou: 'you',
    tgYourName: 'Full name', tgNameHint: 'Use your full name so it is easier to recognise each other. Shown to the others and deleted at midnight.',
    tgNamePh: 'First Last', tgEmail: 'Email (optional)', tgEmailPh: 'first.last@telenor.com',
    tgEmailHint: 'Only used to start a Teams chat with the group. Only the others in the group see it, and it is deleted at midnight.',
    tgTeams: '💬 Teams chat with the group', tgTeamsWait: 'A Teams chat becomes available when someone else in the group has added their email too.',
    tgAddEmail: 'Add email', tgEmailTitle: 'Your email in “{g}”', tgSave: 'Save',
    tgGroupName: 'Group name', tgGroupPh: 'E.g. Team Smart Troubleshooting', tgTime: 'Time',
    tgOpenCheck: 'Open group - show it on the front page so others can join',
    tgCreateBtn: 'Create group', tgJoinTitle: 'Join “{g}”', tgJoinBtn: 'Join',
    tgRandomTitle: 'Find a lunch buddy',
    tgRandomIntro: 'Pick one or more times that suit you. Half an hour before each time, everyone signed up is put together {size}, and your group shows up here. If you are alone at one time, we try the next one you picked.',
    tgSizeAll: 'in one group', tgSizeMax: 'in random groups of up to {n}',
    tgRandomBtn: 'Sign me up', tgRandomSave: 'Save', tgRandomOff: 'Cancel my sign-up', tgPickSlot: 'Pick at least one time.',
    tgSlotCount: '{n} signed up', tgSlotClosed: 'closed',
    tgSignedUp: 'Random lunch {d} - who is in?', tgSignedUpJoin: 'Sign up',
    tgDayTitleToday: 'today',
    tgDayToday: 'For today.', tgDayNext: 'Sign-up for today is closed - this is for {d}.',
    tgInPool: 'You are signed up for random lunch {d} at {t}. Your group is made half an hour before - come back here then.',
    tgInPoolAll: 'You are in for lunch {d} at {t}. Everyone who picks the same time eats together. Half an hour before, you become a group here and can vote on where to eat.',
    tgRandomIntroAll: 'Pick one or more times that suit you. Everyone who picks the same time eats together, and you can see who is in. Half an hour before, you become a group here and can vote on where to eat. If you pick several times, you end up at the first one where someone else is in too.',
    tgDayWordToday: 'today', tgAnd: ' or ', tgChange: 'Change',
    tgInPoolOff: 'Cancel', tgAlone: 'Nobody else signed up for random lunch at {t} today. Try again another day!',
    tgRandomGroup: 'Random lunch - say hi to each other! 👋', tgOpenTag: 'open', tgPrivateTag: 'private',
    tgShareHint: 'Share the link with the people you want to eat with.', tgGone: 'The group no longer exists - groups only last for today.',
    tgFull: 'The group is full.', tgError: 'Something went wrong: {e}', tgClose: 'Close'
  }
};
const ct = () => CUI[state.lang] || CUI.no;
const todayIso = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Oslo' });
const fill = (s, map) => Object.entries(map).reduce((a, [k, v]) => a.replaceAll('{' + k + '}', v), s);

// ---- Skjer på Fornebu

let eventsData = [];

function evLabel(e) {
  return (state.lang === 'en' && e.titleEn) ? e.titleEn : e.title;
}

function evTimeText(e) {
  return e.time ? e.time + (e.endTime ? '–' + e.endTime : '') : '';
}

function evDateText(d, today) {
  if (d === today) return ct().evToday;
  const tomorrow = new Date(today + 'T12:00:00');
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (d === tomorrow.toLocaleDateString('sv-SE')) return ct().evTomorrow;
  return new Date(d + 'T12:00:00').toLocaleDateString(state.lang === 'en' ? 'en-GB' : 'nb-NO', { weekday: 'long', day: 'numeric', month: 'long' });
}

function eventRow(e, showDate, today) {
  const row = el(e.link ? 'a' : 'div', 'ev-row');
  if (e.link) { row.href = e.link; row.target = '_blank'; row.rel = 'noopener'; row.onclick = () => track('hendelse'); }
  row.appendChild(el('span', 'ev-emoji', e.emoji || '📅'));
  const body = el('span', 'ev-body');
  const head = el('span', 'ev-head');
  let when = [showDate ? evDateText(e.date, today) : '', evTimeText(e)].filter(Boolean).join(' · ');
  when = when.charAt(0).toUpperCase() + when.slice(1);
  if (when) head.appendChild(el('span', 'ev-when', when));
  head.appendChild(el('b', 'ev-title', evLabel(e)));
  if (e.place) head.appendChild(el('span', 'ev-place', e.place));
  body.appendChild(head);
  if (e.desc) body.appendChild(el('span', 'ev-desc', e.desc));
  row.appendChild(body);
  return row;
}

function renderEvents() {
  const strip = $('#todayEvents');
  const box = $('#eventSection');
  if (!strip || !box) return;
  const today = todayIso();
  // Bare det som ikke er over ennå (sluttid, ellers en time etter start)
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const over = e => {
    const last = e.end || e.date;
    if (last !== today) return last < today;
    if (e.endTime) return nowMin > toMin(e.endTime);
    return e.time ? nowMin > toMin(e.time) + 60 : false;
  };
  const upcoming = eventsData.filter(e => !over(e));
  const todays = upcoming.filter(e => e.date <= today && (e.end || e.date) >= today);
  strip.hidden = !todays.length;
  strip.textContent = '';
  todays.slice(0, 3).forEach(e => strip.appendChild(eventRow(e, false, today)));

  // Seksjonen vises bare når noe er planlagt senere denne uka
  const later = upcoming.filter(e => e.date > today);
  box.hidden = !later.length;
  $('#eventTitle').textContent = ct().evTitle;
  const n = later.length;
  $('#eventSummary').textContent = n === 1 ? ct().evOne : fill(ct().evWeek, { n });
  const list = $('#eventList');
  list.textContent = '';
  later.forEach(e => list.appendChild(eventRow(e, true, today)));
}

async function loadEvents() {
  try {
    const r = await fetch('/api/events').then(x => x.json());
    eventsData = r.events || [];
  } catch (e) {
    eventsData = [];
  }
  renderEvents();
}

(() => {
  const box = $('#eventSection');
  if (!box) return;
  try { box.open = localStorage.getItem('lunsj-events') === 'open'; } catch (e) {}
  box.addEventListener('toggle', () => {
    try { localStorage.setItem('lunsj-events', box.open ? 'open' : 'closed'); } catch (e) {}
  });
})();

// ---- Lunsj sammen

const TG_PLACES = ['fresh4you', 'm', 'cafem', 'bakern'];
// Lenken /?gruppe=id leses før writeUrl() rydder adressen
const tg = { data: null, viewGroup: null, busy: false, shared: new URLSearchParams(location.search).get('gruppe'),
  fromLink: location.hash === '#spis-sammen' }; // lenken fra Webex-morgenposten

function myId() {
  try {
    let id = localStorage.getItem('lunsj-me');
    if (!id) {
      id = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2));
      localStorage.setItem('lunsj-me', id);
    }
    return id;
  } catch (e) {
    return tg.tmpId || (tg.tmpId = Date.now().toString(36) + Math.random().toString(36).slice(2, 14));
  }
}

function myName() {
  try { return localStorage.getItem('lunsj-name') || ''; } catch (e) { return ''; }
}

function saveName(n) {
  try { localStorage.setItem('lunsj-name', n); } catch (e) {}
}

function myEmail() {
  try { return localStorage.getItem('lunsj-email') || ''; } catch (e) { return ''; }
}

function emailInput() {
  const i = el('input', 'input');
  i.id = 'grpEmail';
  i.type = 'email';
  i.maxLength = 120;
  i.autocomplete = 'email';
  i.placeholder = ct().tgEmailPh;
  i.value = myEmail();
  return i;
}

/** Navn + valgfri e-post, felles for alle dialogene. */
function whoFields() {
  const name = nameInput();
  const email = emailInput();
  return {
    fields: [field(ct().tgYourName, name, ct().tgNameHint), field(ct().tgEmail, email, ct().tgEmailHint)],
    values() {
      const v = { name: name.value.trim(), email: email.value.trim() };
      if (v.email && !email.checkValidity()) throw new Error(email.validationMessage);
      saveName(v.name);
      try { localStorage.setItem('lunsj-email', v.email); } catch (e) {}
      return v;
    }
  };
}

async function tgApi(path, body) {
  const r = await fetch(path, body ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ me: myId(), ...body })
  } : undefined);
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'HTTP ' + r.status);
  return data;
}

function groupLink(id) {
  return location.origin + '/?gruppe=' + id;
}

function groupCard(g) {
  const card = el('div', 'tg-group');
  const head = el('div', 'tg-group-head');
  head.appendChild(el('b', 'tg-group-name', g.name));
  head.appendChild(el('span', 'tg-group-time', g.time));
  head.appendChild(el('span', 'tg-tag', g.random ? '🎲' : g.open ? ct().tgOpenTag : ct().tgPrivateTag));
  card.appendChild(head);
  if (g.random) card.appendChild(el('p', 'tg-note', ct().tgRandomGroup));

  const people = el('div', 'tg-people');
  g.members.forEach(m => {
    const chip = el('span', 'tg-person' + (m.mine ? ' is-me' : ''), m.name + (m.mine ? ` (${ct().tgYou})` : ''));
    if (m.vote) {
      const dot = el('span', 'dot');
      dot.style.background = placeInfo(m.vote).color;
      chip.prepend(dot);
    }
    people.appendChild(chip);
  });
  card.appendChild(people);

  if (g.isMember) {
    card.appendChild(el('div', 'tg-label', ct().tgVote));
    const votes = el('div', 'tg-votes');
    const mine = g.members.find(m => m.mine)?.vote || null;
    TG_PLACES.forEach(id => {
      const info = placeInfo(id);
      const n = g.votes[id] || 0;
      const b = el('button', 'tg-vote' + (mine === id ? ' is-mine' : '') + (g.winner === id ? ' is-winner' : ''));
      b.type = 'button';
      b.style.setProperty('--place', info.color);
      b.appendChild(el('span', null, info.name));
      if (n) b.appendChild(el('span', 'tg-count', String(n)));
      b.onclick = () => groupAction(g.id, 'vote', { place: mine === id ? '' : id });
      votes.appendChild(b);
    });
    card.appendChild(votes);
    const result = g.winner ? fill(ct().tgWinner, { p: placeInfo(g.winner).name, t: g.time })
      : g.tie ? ct().tgTie : ct().tgNoVotes;
    card.appendChild(el('p', 'tg-result' + (g.winner ? ' is-win' : ''), result));

    const actions = el('div', 'tg-actions');
    if (g.teams) {
      const teams = el('a', 'btn btn-primary btn-sm', ct().tgTeams);
      teams.href = g.teams;
      teams.target = '_blank';
      teams.rel = 'noopener';
      teams.onclick = () => track('teams_chat');
      actions.appendChild(teams);
    } else if (g.members.length > 1 && g.myEmail) {
      card.appendChild(el('p', 'tg-note', ct().tgTeamsWait));
    }
    if (!g.myEmail) {
      const add = el('button', 'btn btn-ghost btn-sm', ct().tgAddEmail);
      add.type = 'button';
      add.onclick = () => openJoin(g, true);
      actions.appendChild(add);
    }
    if (!g.random) {
      const share = el('button', 'btn btn-ghost btn-sm', ct().tgShare);
      share.type = 'button';
      share.onclick = async () => {
        try { await navigator.clipboard.writeText(groupLink(g.id)); } catch (e) { prompt('', groupLink(g.id)); return; }
        share.textContent = ct().tgCopied;
        setTimeout(() => { share.textContent = ct().tgShare; }, 2000);
      };
      actions.appendChild(share);
    }
    const leave = el('button', 'btn btn-ghost btn-sm', ct().tgLeave);
    leave.type = 'button';
    leave.onclick = () => groupAction(g.id, 'leave', {});
    actions.appendChild(leave);
    card.appendChild(actions);
  } else {
    const join = el('button', 'btn btn-primary btn-sm', ct().tgJoin);
    join.type = 'button';
    join.onclick = () => openJoin(g);
    card.appendChild(join);
  }
  return card;
}

// Knappen «Spis sammen» står ved siden av «Velg for meg». Den viser et tall
// når du er med i en gruppe eller venter på tilfeldig lunsj.
function renderTgButton() {
  const btn = $('#tgBtn');
  if (!btn) return;
  btn.hidden = isWeekend() || !tg.data;
  if (btn.hidden) return;
  $('#tgBtnLabel').textContent = ct().tgBtn;
  btn.title = ct().tgBtn;
  btn.setAttribute('aria-label', ct().tgBtn);
  const n = (tg.data.mine?.length || 0) + (tg.data.mySlots?.length ? 1 : 0);
  const badge = $('#tgBtnBadge');
  badge.hidden = !n;
  badge.textContent = n;
}

/** Merke på lunsjkortet - bare for dem som er med i en gruppe som har valgt stedet. */
function groupChip(placeId) {
  if (!tg.data?.mine?.length || !showingToday()) return null;
  const g = tg.data.mine.find(x => x.winner === placeId);
  if (!g) return null;
  const chip = el('button', 'tg-chip', fill(ct().tgChip, { g: g.name, t: g.time, n: g.members.length }));
  chip.type = 'button';
  chip.onclick = () => toggleTogether(true);
  return chip;
}

function toggleTogether(open) {
  const sec = $('#togetherSection');
  if (!sec) return;
  sec.hidden = !open;
  $('#tgBackdrop').hidden = !open;
  if (open) { track('spis_sammen'); renderTogether(); $('#tgClose').focus(); }
  else $('#tgBtn')?.focus();
}

function renderTogether() {
  renderTgButton();
  const sec = $('#togetherSection');
  if (!sec || !tg.data) return;
  $('#tgTitle').textContent = ct().tgTitle;
  $('#tgIntro').textContent = ct().tgIntro;
  $('#tgCreateBtn').textContent = ct().tgCreate;
  $('#tgRandomBtn').textContent = ct().tgRandom;

  const body = $('#tgBody');
  body.textContent = '';
  const d = tg.data;
  if (tg.gone) body.appendChild(el('p', 'tg-pool', ct().tgGone));
  const mineIds = new Set(d.mine.map(g => g.id));
  // En gruppe fra en delt lenke som man ikke er med i ennå
  if (tg.viewGroup && !mineIds.has(tg.viewGroup.id)) body.appendChild(groupCard(tg.viewGroup));
  d.mine.forEach(g => body.appendChild(groupCard(g)));

  if (d.mySlots?.length) {
    const p = el('div', 'tg-pool');
    p.appendChild(el('span', null, '🎲 ' + fill(d.maxSize >= 2 ? ct().tgInPool : ct().tgInPoolAll, { d: signupDayText(d.signup), t: d.mySlots.join(ct().tgAnd) })));
    const change = el('button', 'btn btn-ghost btn-xs', ct().tgRandomSave);
    change.type = 'button';
    change.textContent = ct().tgChange;
    change.onclick = openRandom;
    const off = el('button', 'btn btn-ghost btn-xs', ct().tgInPoolOff);
    off.type = 'button';
    off.onclick = async () => { await tgApi('/api/random', { slots: [] }); refreshTogether(); };
    p.appendChild(change);
    p.appendChild(off);
    body.appendChild(p);
  }
  if (d.myAlone) body.appendChild(el('p', 'tg-pool', fill(ct().tgAlone, { t: d.myAlone })));

  // Hvem som har meldt seg på tilfeldig lunsj, per tidspunkt - synlig for alle
  const waiting = (d.slots || []).filter(s => s.count && !s.closed);
  if (waiting.length) {
    body.appendChild(el('div', 'tg-label', fill(ct().tgSignedUp, {
      d: d.signup?.today === false ? signupDayText(d.signup) : ct().tgDayTitleToday })));
    const list = el('div', 'tg-open');
    waiting.forEach(s => {
      const row = el('div', 'tg-open-row');
      row.appendChild(el('span', 'tg-group-time', s.time));
      row.appendChild(el('span', 'tg-open-names tg-wrap', s.names.join(', ')));
      if (!s.mine) {
        const join = el('button', 'btn btn-ghost btn-xs', ct().tgSignedUpJoin);
        join.type = 'button';
        join.onclick = () => openRandom(s.time);
        row.appendChild(join);
      }
      list.appendChild(row);
    });
    body.appendChild(list);
  }

  const others = d.open.filter(g => !g.isMember && g.id !== tg.viewGroup?.id);
  if (others.length) {
    body.appendChild(el('div', 'tg-label', ct().tgOpen));
    const list = el('div', 'tg-open');
    others.forEach(g => {
      const row = el('div', 'tg-open-row');
      row.appendChild(el('span', 'tg-group-time', g.time));
      row.appendChild(el('b', null, g.name));
      const names = g.members.map(m => m.name);
      row.appendChild(el('span', 'tg-open-names', names.slice(0, 3).join(', ') + (names.length > 3 ? ` +${names.length - 3}` : '')));
      const join = el('button', 'btn btn-ghost btn-xs', ct().tgJoin);
      join.type = 'button';
      join.onclick = () => openJoin(g);
      row.appendChild(join);
      list.appendChild(row);
    });
    body.appendChild(list);
  }
}

async function refreshTogether() {
  try {
    tg.data = await tgApi('/api/groups?me=' + encodeURIComponent(myId()));
    const shared = tg.shared;
    if (shared && !tg.data.mine.some(g => g.id === shared)) {
      try { tg.viewGroup = await tgApi(`/api/groups/${encodeURIComponent(shared)}?me=${encodeURIComponent(myId())}`); }
      catch (e) { tg.viewGroup = null; tg.gone = true; }
    } else {
      tg.viewGroup = null;
    }
  } catch (e) {
    tg.data = null;
  }
  renderTogether();
  // Kortene viser hvor gruppene dine skal spise
  renderCanteens();
  // Delt gruppelenke: åpne panelet med en gang (én gang)
  if ((tg.shared || tg.fromLink) && !tg.openedShared && tg.data) { tg.openedShared = true; toggleTogether(true); }
}

async function groupAction(id, action, body) {
  if (tg.busy) return;
  tg.busy = true;
  try {
    await tgApi(`/api/groups/${encodeURIComponent(id)}/${action}`, body);
    if (action === 'leave' && tg.shared === id) tg.shared = null;
  } catch (e) {
    alert(fill(ct().tgError, { e: e.message }));
  }
  tg.busy = false;
  refreshTogether();
}

// ---- dialogen (lag gruppe / bli med / tilfeldig lunsj)

const grpModal = $('#grpModal');

function toggleGrpModal(open) {
  if (!grpModal) return;
  grpModal.hidden = !open;
  $('#grpBackdrop').hidden = !open;
}

function modalForm(title, fields, submitLabel, onSubmit) {
  $('#grpModalTitle').textContent = title;
  const body = $('#grpModalBody');
  body.textContent = '';
  const form = el('form', 'grp-form');
  fields.forEach(f => form.appendChild(f));
  const status = el('p', 'grp-status');
  const btn = el('button', 'btn btn-primary btn-block', submitLabel);
  btn.type = 'submit';
  form.appendChild(btn);
  form.appendChild(status);
  form.onsubmit = async e => {
    e.preventDefault();
    btn.disabled = true;
    status.textContent = '';
    try {
      await onSubmit();
      toggleGrpModal(false);
      refreshTogether();
    } catch (err) {
      status.textContent = err.message;
    }
    btn.disabled = false;
  };
  body.appendChild(form);
  toggleGrpModal(true);
  form.querySelector('input')?.focus();
}

function field(label, input, hint) {
  const f = el('div', 'field');
  const l = el('label', null, label);
  if (input.id) l.htmlFor = input.id;
  f.appendChild(l);
  f.appendChild(input);
  if (hint) f.appendChild(el('span', 'push-fav-hint', hint));
  return f;
}

function nameInput() {
  const i = el('input', 'input');
  i.id = 'grpName';
  i.maxLength = 60;
  i.required = true;
  i.autocomplete = 'name';
  i.placeholder = ct().tgNamePh;
  i.value = myName();
  return i;
}

function timeOptions(select, from = 10 * 60 + 30, to = 13 * 60 + 30) {
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  let selected = false;
  for (let m = from; m <= to; m += 15) {
    const v = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    const o = el('option', null, v);
    o.value = v;
    if (!selected && m >= Math.max(nowMin + 15, 11 * 60 + 30)) { o.selected = true; selected = true; }
    select.appendChild(o);
  }
}

function openCreate() {
  track('gruppe_dialog');
  const who = whoFields();
  const group = el('input', 'input');
  group.id = 'grpGroup';
  group.maxLength = 50;
  group.placeholder = ct().tgGroupPh;
  const time = el('select', 'input');
  time.id = 'grpTime';
  timeOptions(time);
  const open = el('label', 'push-only');
  const cb = el('input');
  cb.type = 'checkbox';
  cb.id = 'grpOpen';
  open.appendChild(cb);
  open.appendChild(el('span', null, ct().tgOpenCheck));
  modalForm(ct().tgCreate, [
    ...who.fields, field(ct().tgGroupName, group), field(ct().tgTime, time), open
  ], ct().tgCreateBtn, async () => {
    const g = await tgApi('/api/groups', { ...who.values(), group: group.value, time: time.value, open: cb.checked });
    try { await navigator.clipboard.writeText(groupLink(g.id)); } catch (e) {}
  });
}

// Også for å legge til e-post etterpå (edit): «join» oppdaterer navn og e-post for den som alt er med
function openJoin(g, edit) {
  const who = whoFields();
  modalForm(fill(edit ? ct().tgEmailTitle : ct().tgJoinTitle, { g: g.name }), who.fields, edit ? ct().tgSave : ct().tgJoinBtn, async () => {
    await tgApi(`/api/groups/${encodeURIComponent(g.id)}/join`, who.values());
  });
}

function signupDayText(signup) {
  if (!signup || signup.today) return ct().tgDayWordToday;
  return new Date(signup.date + 'T12:00:00').toLocaleDateString(state.lang === 'en' ? 'en-GB' : 'nb-NO',
    { weekday: 'long', day: 'numeric', month: 'long' });
}

function openRandom(preselect) {
  track('tilfeldig_dialog');
  const d = tg.data || {};
  const who = whoFields();
  const slots = el('div', 'tg-slots');
  const chosen = new Set(d.mySlots || []);
  if (typeof preselect === 'string') chosen.add(preselect);
  const had = chosen.size > 0;
  (d.slots || []).forEach(s => {
    const b = el('button', 'tg-slot' + (chosen.has(s.time) ? ' is-on' : ''));
    b.type = 'button';
    b.disabled = s.closed;
    b.setAttribute('aria-pressed', chosen.has(s.time) ? 'true' : 'false');
    b.appendChild(el('b', null, s.time));
    b.appendChild(el('span', null, s.closed ? ct().tgSlotClosed : fill(ct().tgSlotCount, { n: s.count })));
    if (!s.closed && s.names?.length) b.title = s.names.join(', ');
    b.onclick = () => {
      if (chosen.has(s.time)) chosen.delete(s.time); else chosen.add(s.time);
      b.classList.toggle('is-on', chosen.has(s.time));
      b.setAttribute('aria-pressed', chosen.has(s.time) ? 'true' : 'false');
    };
    slots.appendChild(b);
  });
  const size = d.maxSize >= 2 ? fill(ct().tgSizeMax, { n: d.maxSize }) : ct().tgSizeAll;
  const intro = el('p', 'tg-note', d.maxSize >= 2 ? fill(ct().tgRandomIntro, { size }) : ct().tgRandomIntroAll);
  const dayLine = el('p', 'tg-day', d.signup?.today === false
    ? fill(ct().tgDayNext, { d: signupDayText(d.signup) }) : ct().tgDayToday);
  modalForm(ct().tgRandomTitle, [intro, ...who.fields, dayLine, slots],
    had ? ct().tgRandomSave : ct().tgRandomBtn, async () => {
      if (!chosen.size && !had) throw new Error(ct().tgPickSlot);
      await tgApi('/api/random', { slots: [...chosen], ...who.values() });
    });
}

if (grpModal) {
  $('#tgBtn').onclick = () => toggleTogether(true);
  $('#tgClose').onclick = () => toggleTogether(false);
  $('#tgBackdrop').onclick = () => toggleTogether(false);
  $('#togetherSection').addEventListener('keydown', e => {
    if (e.key === 'Escape' && grpModal.hidden) toggleTogether(false);
  });
  $('#tgCreateBtn').onclick = openCreate;
  $('#tgRandomBtn').onclick = openRandom;
  $('#grpClose').onclick = () => toggleGrpModal(false);
  $('#grpBackdrop').onclick = () => toggleGrpModal(false);
  grpModal.addEventListener('keydown', e => { if (e.key === 'Escape') toggleGrpModal(false); });
  // Hold stemmene oppdatert mens siden er åpen
  setInterval(() => { if (!document.hidden && tg.data) refreshTogether(); }, 30000);
}

// ------------------------------------------------------------------ voting

async function loadTraffic() {
  try {
    const r = await fetch('/api/traffic');
    if (!r.ok) { state.offline = true; return; }
    const d = await r.json();
    state.votes = d.votes || {};
    state.myVote = d.myVote || null;
    state.showVotes = !!d.showVotes;
    renderCanteens();
    renderMap();
  } catch { /* trafikk er ikke kritisk */ }
}

/** Liten konfettifontene fra stemmeknappen - 14 biter, ~900 ms, ryddes bort. */
function microConfetti(origin) {
  if (!origin || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = el('div', 'confetti');
  box.style.left = origin.x + 'px';
  box.style.top = origin.y + 'px';
  const tones = ['#c67139', '#7a8a5e', '#1c16c5', '#e0a066', '#0080a6'];
  for (let i = 0; i < 14; i++) {
    const bit = el('i');
    const ang = (-90 + (Math.random() * 120 - 60)) * Math.PI / 180;
    const dist = 26 + Math.random() * 34;
    bit.style.background = tones[i % tones.length];
    bit.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
    bit.style.setProperty('--dy', Math.sin(ang) * dist + 'px');
    bit.style.setProperty('--rot', (Math.random() * 540 - 270) + 'deg');
    bit.style.animationDelay = (Math.random() * 70) + 'ms';
    box.appendChild(bit);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 1100);
}

/** Teller stemmen lokalt når API-et ikke svarer (forhåndsvisning uten server). */
function voteOffline(id) {
  const v = { ...state.votes };
  if (state.myVote) v[state.myVote] = Math.max(0, (v[state.myVote] || 1) - 1);
  if (state.myVote === id) {
    state.myVote = null;
  } else {
    v[id] = (v[id] || 0) + 1;
    state.myVote = id;
  }
  state.votes = v;
}

function postVote(id) {
  return fetch('/api/vote', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ place: id })
  });
}

/** Avvist stemme (for rask, sperret, for mange): si det i stedet for å late
    som den ble registrert lokalt. */
function showVoteError(msg) {
  const box = el('div', 'vote-error');
  box.textContent = msg;
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 3200);
}

async function castVote(id, anchor) {
  const wasMine = state.myVote === id;
  if (!wasMine) track('stem', id);
  // Posisjonen må leses nå - etter render er knappen byttet ut og måler 0.
  let origin = null;
  if (anchor) {
    const r = anchor.getBoundingClientRect();
    origin = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  try {
    if (state.offline) throw new Error('offline');
    let r = await postVote(id);

    // Sesjonscookien mangler eller er utløpt: hent /api/traffic (som utsteder
    // en ny) og prøv én gang til.
    if (r.status === 403) {
      const d = await r.clone().json().catch(() => ({}));
      if (d.retry) {
        await fetch('/api/traffic');
        r = await postVote(id);
      }
    }

    if (!r.ok) {
      const d = await r.json().catch(() => ({}));
      if (d.error) { showVoteError(d.error); return; }
      throw new Error(r.status);
    }
    const d = await r.json();
    state.votes = d.votes || {};
    state.myVote = d.myVote || null;
  } catch {
    state.offline = true;
    voteOffline(id);
  }
  renderCanteens();
  renderMap();
  if (!wasMine && state.myVote === id) microConfetti(origin);
}

// ------------------------------------------------------------------ copy

function menuAsText() {
  const lines = [t().heading + ' - ' + $('#datestamp').textContent, ''];
  [...LUNCH_IDS, 'cafem', 'bakern', 'dinner'].forEach(id => {
    const info = placeInfo(id);
    if (info.closedLabel) {
      lines.push(`${info.name}: ${fill(t().spClosed, { l: info.closedLabel })}`, '');
      return;
    }
    lines.push(`${info.name} (${t().buildingLabel} ${info.building}, ${info.hours})` + (info.specialNote ? ` · ${info.specialNote}` : ''));
    if (info.dishes.length) {
      info.dishes.forEach(d => lines.push('  • ' + d));
    } else {
      lines.push('  ' + emptyMenuText(id));
    }
    lines.push('');
  });
  return lines.join('\n').trim();
}

let toastTimer = null;

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.hidden = false;
  // to frames så overgangen faktisk kjører
  requestAnimationFrame(() => toast.classList.add('on'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('on');
    setTimeout(() => { toast.hidden = true; }, 250);
  }, 2400);
}

function flashCopied() {
  showToast(t().copiedToast);
}

function copyMenu() {
  track('kopier');
  const text = menuAsText();
  const fallback = () => {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch {}
    document.body.removeChild(ta);
    if (ok) {
      flashCopied();
    } else {
      $('#copyFallbackText').value = text;
      $('#copyFallback').hidden = false;
    }
  };
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(flashCopied).catch(fallback);
  } else {
    fallback();
  }
}

// ------------------------------------------------------------------ feedback

async function sendFeedback(kind, message, vote) {
  track('tilbakemelding');
  const status = $('#fbStatus');
  status.textContent = t().fbSending;
  try {
    const r = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind, message, vote })
    });
    if (!r.ok) throw new Error(r.status);
    status.textContent = t().fbThanks;
    if (message) {
      // Fritekst er sendt - da er vi ferdige
      $('#fbVotes').hidden = true;
      $('#fbText').hidden = true;
      $('#fbDetail').hidden = true;
      $('#fbMessage').value = '';
    } else {
      // Tommelen er registrert, men fritekstfeltet skal bli stående
      $('#fbText').hidden = false;
      $('#fbDetail').hidden = true;
      $('#fbMessage').placeholder = t().fbPlaceholder;
    }
  } catch {
    status.textContent = t().fbError;
  }
}

function resetFeedback() {
  state.fbKind = null;
  $$('[data-fb]').forEach(b => b.classList.remove('picked'));
  $('#fbVotes').hidden = false;
  $('#fbText').hidden = true;
  $('#fbDetail').hidden = false;
  $('#fbStatus').textContent = '';
  $('#fbMessage').placeholder = t().fbPlaceholder;
}

// --------------------------------------------------------------- statistikk
// Anonym telling til egen server (ingen cookies, ingen tredjepart).
// Grove kjennetegn som skiller nettlesere bak samme IP-adresse fra hverandre.
// Sendes bare med for å telle unike riktig - serveren lagrer dem ikke.
function clientHint() {
  try {
    return [screen.width + 'x' + screen.height, devicePixelRatio,
      (navigator.languages || [navigator.language]).join(','),
      Intl.DateTimeFormat().resolvedOptions().timeZone,
      navigator.hardwareConcurrency || ''].join('|');
  } catch (e) {
    return '';
  }
}

function track(e, p) {
  const body = JSON.stringify(e === 'view'
    ? { t: 'view', lang: state.lang, day: state.day, fp: clientHint(),
        mobile: matchMedia('(max-width: 700px)').matches,
        app: matchMedia('(display-mode: standalone)').matches }
    : { t: 'event', e, p: p || '' });
  try {
    if (navigator.sendBeacon && navigator.sendBeacon('/api/stats', new Blob([body], { type: 'text/plain' }))) return;
    fetch('/api/stats', { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => {});
  } catch (err) {}
}

// ------------------------------------------------------------------ wiring

$$('[data-lang]').forEach(b => {
  b.onclick = () => { if (state.lang !== b.dataset.lang) track('sprak'); state.lang = b.dataset.lang; writeUrl(); render(); };
});

// Trykk utenfor en markør lukker popupen og detaljkortet
document.addEventListener('pointerdown', e => {
  if (e.target.closest && e.target.closest('.pin-holder')) return;
  if (state.selected || state.hovered) {
    state.selected = null;
    state.hovered = null;
    renderMap();
  }
});

// ------------------------------------------------------------------ allergenfilter

function loadAvoid() {
  try {
    const saved = JSON.parse(localStorage.getItem('lunsj-avoid') || '[]');
    state.avoid = new Set(saved.filter(c => Number.isInteger(c) && c >= 1 && c <= 14));
  } catch (e) {}
}

function saveAvoid() {
  try { localStorage.setItem('lunsj-avoid', JSON.stringify([...state.avoid])); } catch (e) {}
}

// Vises bare når «Vis allergener» er slått på
function renderAvoid() {
  const box = $('#avoidPanel');
  if (!box) return;
  box.hidden = !state.allergens;
  if (!state.allergens) return;
  box.textContent = '';
  const names = ALLERGEN_NAMES[state.lang] || ALLERGEN_NAMES.no;
  box.appendChild(el('span', 'avoid-label', t().avoidLabel));
  const chips = el('div', 'avoid-chips');
  for (let c = 1; c <= 14; c++) {
    const on = state.avoid.has(c);
    const b = el('button', 'avoid-chip' + (on ? ' is-on' : ''), names[c]);
    b.type = 'button';
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.onclick = () => {
      if (state.avoid.has(c)) state.avoid.delete(c);
      else { state.avoid.add(c); track('allergifilter'); }
      saveAvoid();
      render();
    };
    chips.appendChild(b);
  }
  if (state.avoid.size) {
    const clr = el('button', 'avoid-clear', t().avoidClear);
    clr.type = 'button';
    clr.onclick = () => { state.avoid.clear(); saveAvoid(); render(); };
    chips.appendChild(clr);
  }
  box.appendChild(chips);
  box.appendChild(el('p', 'avoid-hint', t().avoidHint));
}

loadAvoid();

$('#allergyToggle').onclick = () => {
  state.allergens = !state.allergens;
  if (state.allergens) track('allergener');
  writeUrl();
  render();
};

$('#weekendCta').onclick = () => {
  state.day = 'mon';
  writeUrl();
  render();
};

$('#mapZoomIn').onclick = () => setZoom(state.zoom + 0.5);
$('#mapZoomOut').onclick = () => setZoom(state.zoom - 0.5);
$('#mapZoomReset').onclick = () => setZoom(1);

const mapBox = $('#map');

mapBox.addEventListener('wheel', e => {
  if (!e.ctrlKey && Math.abs(e.deltaY) < 2) return;
  e.preventDefault();
  const box = mapBox.getBoundingClientRect();
  const ox = e.clientX - box.left - box.width / 2;
  const oy = e.clientY - box.top - box.height / 2;
  setZoom(state.zoom + (e.deltaY < 0 ? 0.3 : -0.3), ox, oy);
}, { passive: false });

let drag = null;

mapBox.addEventListener('pointerdown', e => {
  if (state.zoom <= 1 || e.target.closest('.pin')) return;
  drag = { x: e.clientX, y: e.clientY, px: state.panX, py: state.panY };
  mapBox.setPointerCapture(e.pointerId);
  mapBox.classList.add('dragging');
});

mapBox.addEventListener('pointermove', e => {
  if (!drag) return;
  state.panX = drag.px + (e.clientX - drag.x);
  state.panY = drag.py + (e.clientY - drag.y);
  clampPan();
  applyMapTransform();
});

mapBox.addEventListener('pointerup', () => {
  drag = null;
  mapBox.classList.remove('dragging');
});

// Dobbelttrykk = zoom inn/ut
mapBox.addEventListener('dblclick', e => {
  const box = mapBox.getBoundingClientRect();
  const ox = e.clientX - box.left - box.width / 2;
  const oy = e.clientY - box.top - box.height / 2;
  setZoom(state.zoom > 1 ? 1 : 2, ox, oy);
});

const themeBtn = $('#themeToggle');

function syncThemeLabel() {
  const dark = document.documentElement.dataset.theme === 'dark';
  const label = dark ? t().themeLight : t().themeDark;
  themeBtn.title = label;
  themeBtn.setAttribute('aria-label', label);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = dark ? '#16181d' : '#1c16c5';
}

themeBtn.onclick = () => {
  const dark = document.documentElement.dataset.theme === 'dark';
  if (!dark) track('mork_modus');
  if (dark) {
    delete document.documentElement.dataset.theme;
  } else {
    document.documentElement.dataset.theme = 'dark';
  }
  try { localStorage.setItem('lunsj-theme', dark ? 'light' : 'dark'); } catch {}
  syncThemeLabel();
  render(); // markørfarger og kort må tegnes på nytt for det nye temaet
};

$('#copyBtn').onclick = copyMenu;
$('#closeFallback').onclick = () => { $('#copyFallback').hidden = true; };

$('#fbLaunch').onclick = () => {
  const panel = $('#fbPanel');
  panel.hidden = !panel.hidden;
  if (!panel.hidden) resetFeedback();
};
$('#fbClose').onclick = () => { $('#fbPanel').hidden = true; };
$('#fbDetail').onclick = () => {
  $('#fbVotes').hidden = true;
  $('#fbText').hidden = false;
  $('#fbDetail').hidden = true;
  $('#fbMessage').focus();
};
$$('[data-fb]').forEach(b => {
  b.onclick = () => {
    state.fbKind = b.dataset.fb;
    $$('[data-fb]').forEach(x => x.classList.toggle('picked', x === b));
    if (b.dataset.fb === 'down') {
      // Tommel ned sendes ikke før det er skrevet en begrunnelse
      $('#fbText').hidden = false;
      $('#fbDetail').hidden = true;
      $('#fbStatus').textContent = '';
      $('#fbMessage').placeholder = t().fbDownPlaceholder;
      $('#fbMessage').focus();
    } else {
      sendFeedback('up');
    }
  };
});
$('#fbSend').onclick = () => {
  const msg = $('#fbMessage').value.trim();
  if (state.fbKind === 'down') {
    if (msg.length < 3) { $('#fbStatus').textContent = t().fbDownNeedText; $('#fbMessage').focus(); return; }
    sendFeedback('down', msg);
  } else if (msg) {
    sendFeedback('text', msg, state.fbKind === 'up' ? 'up' : null);
  }
};

// ------------------------------------------------------------------ install
//
// Chrome/Edge/Android gir oss beforeinstallprompt og en ekte installdialog.
// iOS Safari har ikke noe API, så der forklarer vi framgangsmåten i stedet.

const installBtn = $('#installBtn');
let installPrompt = null;

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

const isIos = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

if (installBtn) {
  if (isIos() && !isStandalone()) installBtn.hidden = false;

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    installPrompt = e;
    installBtn.hidden = false;
  });

  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    installBtn.hidden = true;
    showToast(t().installed);
  });

  installBtn.onclick = async () => {
    track('installer');
    if (installPrompt) {
      installPrompt.prompt();
      const { outcome } = await installPrompt.userChoice;
      installPrompt = null;
      if (outcome === 'accepted') installBtn.hidden = true;
    } else {
      showToast(t().installIos);
    }
  };
}

// ------------------------------------------------------------------ hjulet
//
// «Velg for meg»: et lykkehjul mellom stedene brukeren vurderer. Hvilke steder
// som er med lagres i localStorage, så valget står til neste besøk.

const WHEEL_IDS = [...LUNCH_IDS, 'cafem', 'bakern'];
const WHEEL_KEY = 'lunsj-wheel-picks';

const wheelModal = $('#wheelModal');
const wheelBackdrop = $('#wheelBackdrop');
const wheelCanvas = $('#wheelCanvas');

const wheel = { picks: [...WHEEL_IDS], angle: 0, spinning: false, winner: null, timer: null };

try {
  const saved = JSON.parse(localStorage.getItem(WHEEL_KEY) || 'null');
  if (Array.isArray(saved)) {
    const kept = saved.filter(id => WHEEL_IDS.includes(id));
    if (kept.length) wheel.picks = kept;
  }
} catch {}

function savePicks() {
  try { localStorage.setItem(WHEEL_KEY, JSON.stringify(wheel.picks)); } catch {}
}

/** Stedene på hjulet, i fast rekkefølge, med navn og farge fra menydataene. */
function wheelSlices() {
  return WHEEL_IDS.filter(id => wheel.picks.includes(id) && !placeInfo(id).closedLabel).map(id => {
    const p = placeInfo(id);
    return { id, name: p.name, color: p.color };
  });
}

function renderWheelOpts() {
  const box = $('#wheelOpts');
  box.textContent = '';
  WHEEL_IDS.forEach(id => {
    const p = placeInfo(id);
    const on = wheel.picks.includes(id);
    const b = el('button', 'wheel-opt' + (on ? ' is-on' : ''));
    b.type = 'button';
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.disabled = wheel.spinning;

    const dot = el('span', 'wheel-dot');
    dot.style.background = on ? p.color : 'transparent';
    dot.style.borderColor = p.color;
    b.appendChild(dot);
    b.appendChild(el('span', null, p.name));

    b.onclick = () => {
      if (wheel.spinning) return;
      wheel.picks = on ? wheel.picks.filter(x => x !== id) : [...wheel.picks, id];
      savePicks();
      wheel.winner = null;
      renderWheel();
    };
    box.appendChild(b);
  });
}

function drawWheel() {
  const ctx = wheelCanvas.getContext('2d');
  const size = wheelCanvas.width;
  const r = size / 2;
  const slices = wheelSlices();

  ctx.clearRect(0, 0, size, size);
  wheelCanvas.style.transform = `rotate(${wheel.angle}deg)`;

  if (slices.length < 2) {
    ctx.beginPath();
    ctx.arc(r, r, r - 8, 0, Math.PI * 2);
    ctx.fillStyle = isDark() ? 'rgba(255,255,255,0.07)' : 'rgba(11,16,32,0.06)';
    ctx.fill();
    return;
  }

  const step = (Math.PI * 2) / slices.length;
  const hub = 44;
  const textOuter = r - 34;
  const room = textOuter - hub - 8; // radial plass mellom nav og ytterkant

  slices.forEach((s, i) => {
    const from = -Math.PI / 2 + i * step;

    ctx.beginPath();
    ctx.moveTo(r, r);
    ctx.arc(r, r, r - 8, from, from + step);
    ctx.closePath();
    ctx.fillStyle = s.color;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = isDark() ? '#12161f' : '#ffffff';
    ctx.stroke();
  });

  // Navet først, så teksten - ellers spiser fyllet de første bokstavene.
  ctx.beginPath();
  ctx.arc(r, r, hub, 0, Math.PI * 2);
  ctx.fillStyle = isDark() ? '#12161f' : '#ffffff';
  ctx.fill();

  slices.forEach((s, i) => {
    const from = -Math.PI / 2 + i * step;

    // Navnet skrives langs radien, med bunnen mot sentrum. Lange navn
    // krympes til de får plass mellom nav og ytterkant.
    let size = 34;
    ctx.font = `700 ${size}px Figtree, system-ui, sans-serif`;
    while (size > 16 && ctx.measureText(s.name).width > room) {
      size -= 1;
      ctx.font = `700 ${size}px Figtree, system-ui, sans-serif`;
    }

    ctx.save();
    ctx.translate(r, r);
    ctx.rotate(from + step / 2);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(s.name, textOuter, 0);
    ctx.restore();
  });
}

function renderWheel() {
  renderWheelOpts();
  drawWheel();

  const slices = wheelSlices();
  const spin = $('#wheelSpin');
  spin.disabled = slices.length < 2 || wheel.spinning;
  spin.textContent = wheel.spinning
    ? t().wheelSpinning
    : (wheel.winner ? t().wheelAgain : t().wheelSpin);

  const out = $('#wheelResult');
  out.textContent = '';
  out.className = 'wheel-result';

  if (slices.length < 2) {
    out.className = 'wheel-result is-hint';
    out.textContent = t().wheelNeedTwo;
    return;
  }
  if (wheel.winner && !wheel.spinning) {
    const p = placeInfo(wheel.winner);
    out.className = 'wheel-result is-win';
    out.appendChild(el('span', 'wheel-result-kicker', t().wheelWinner));
    const name = el('span', 'wheel-result-name', p.name);
    name.style.color = p.color;
    out.appendChild(name);
    const meta = [p.building, p.lunchHours || p.hours].filter(Boolean).join(' · ');
    if (meta) out.appendChild(el('span', 'wheel-result-meta', meta));
  }
}

function spinWheel() {
  const slices = wheelSlices();
  if (slices.length < 2 || wheel.spinning) return;
  track('hjul');

  const i = Math.floor(Math.random() * slices.length);
  const step = 360 / slices.length;
  const center = i * step + step / 2; // grader fra pinnen, med klokka
  const target = wheel.angle - (wheel.angle % 360) + 360 * 4 + ((360 - center) % 360);

  wheel.winner = null;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const land = () => {
    clearTimeout(wheel.timer);
    wheel.timer = null;
    wheel.spinning = false;
    wheel.winner = slices[i].id;
    renderWheel();
  };

  if (still) {
    wheel.angle = target;
    land();
    return;
  }

  wheel.spinning = true;
  wheel.angle = target;
  renderWheel();
  // Klokka avslutter spinnen. transitionend er upålitelig her: den kommer
  // ikke i alle nettlesere, og uteblir helt om dialogen lukkes underveis.
  wheel.timer = setTimeout(land, 4000);
}

function toggleWheel(open) {
  if (!wheelModal) return;
  // En spinn som ble avbrutt ved lukking skal ikke etterlate knappen låst.
  if (!open && wheel.spinning) {
    clearTimeout(wheel.timer);
    wheel.timer = null;
    wheel.spinning = false;
  }
  wheelModal.hidden = !open;
  wheelBackdrop.hidden = !open;
  if (open) {
    renderWheel();
    $('#wheelClose').focus();
  }
}

if (wheelModal) {
  $('#wheelBtn').onclick = () => toggleWheel(true);
  $('#wheelClose').onclick = () => toggleWheel(false);
  wheelBackdrop.onclick = () => toggleWheel(false);
  $('#wheelSpin').onclick = spinWheel;
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !wheelModal.hidden) toggleWheel(false);
  });
}

// ------------------------------------------------------------------ bakern-meny
//
// Bakern legger ukemenyen ut som en skjermwidget. Den vises i en iframe i en
// dialog; src settes først ved åpning så siden ikke laster widgeten unødig.

// Skjermen widgeten er laget for. Iframen får denne størrelsen og skaleres
// ned til rammen, så hele menyen synes uten scrolling eller beskjæring.
const BAKERN_W = 1080;
const BAKERN_H = 1920;

function fitBakern() {
  const frame = $('#bakernFrame');
  if (!frame || bakernModal.hidden) return;
  const s = frame.parentElement.clientWidth / BAKERN_W;
  frame.style.transform = 'scale(' + s + ')';
}

const bakernModal = $('#bakernModal');
const bakernBackdrop = $('#bakernBackdrop');

function toggleBakern(open, url = BAKERN_FRAME_URL, name = 'Bakern') {
  if (!bakernModal) return;
  const frame = $('#bakernFrame');
  if (open && frame.src !== url) frame.src = url;
  if (open) {
    $('#bakernExternal').href = url;
    $('#bakernTitle').textContent = t().bakernPreviewTitle.replace('Bakern', name);
    frame.title = name;
  }
  bakernModal.hidden = !open;
  bakernBackdrop.hidden = !open;
  if (open) {
    fitBakern();
    $('#bakernClose').focus();
  }
}

if (bakernModal) {
  $('#bakernClose').onclick = () => toggleBakern(false);
  bakernBackdrop.onclick = () => toggleBakern(false);
  window.addEventListener('resize', fitBakern);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !bakernModal.hidden) toggleBakern(false);
  });
}

// ------------------------------------------------------------------ om siden

// ------------------------------------------------------------------ søk i menyene
// «Når var det sist taco?» - søker i menyarkivet på serveren og i resten av
// ukas ukesmenyer.

const searchModal = $('#searchModal');
let searchTimer = null;
let searchSeq = 0;

function toggleSearch(open) {
  if (!searchModal) return;
  searchModal.hidden = !open;
  $('#searchBackdrop').hidden = !open;
  if (open) {
    track('sok');
    const input = $('#searchInput');
    input.placeholder = t().searchPlaceholder;
    input.focus();
    if (!input.value) $('#searchResults').textContent = '';
  } else {
    $('#moreBtn').focus();
  }
}

function fmtSearchDate(iso) {
  const d = new Date(iso + 'T12:00:00');
  return d.toLocaleDateString(state.lang === 'en' ? 'en-GB' : 'nb-NO', { weekday: 'long', day: 'numeric', month: 'long' });
}

async function runSearch(q) {
  const box = $('#searchResults');
  const seq = ++searchSeq;
  q = q.trim();
  if (q.length < 3) { box.textContent = q ? t().searchMin : ''; return; }
  try {
    const r = await fetch('/api/menu/search?q=' + encodeURIComponent(q) + '&lang=' + state.lang).then(x => x.json());
    if (seq !== searchSeq) return; // et nyere søk er på vei
    box.textContent = '';
    if (!r.past?.length && !r.upcoming?.length) {
      box.appendChild(el('p', 'search-none', t().searchNone.replace('{q}', q)));
    }
    const group = (title, rows) => {
      if (!rows?.length) return;
      box.appendChild(el('div', 'search-h', title));
      rows.forEach(x => {
        const row = el('div', 'search-row');
        const when = x.today ? t().searchToday : fmtSearchDate(x.date);
        row.appendChild(el('span', 'search-when', when));
        const what = el('span', 'search-what');
        const dot = el('span', 'dot');
        dot.style.background = placeInfo(x.id).color;
        what.appendChild(dot);
        what.appendChild(el('b', null, x.name + ': '));
        what.appendChild(document.createTextNode(x.dish));
        row.appendChild(what);
        box.appendChild(row);
      });
    };
    group(t().searchUpcoming, r.upcoming);
    group(t().searchPast, r.past);
    if (r.since) box.appendChild(el('p', 'search-since', t().searchSince.replace('{d}', fmtSearchDate(r.since))));
    if (pushSupported) {
      const fav = el('button', 'btn btn-ghost btn-sm search-fav', t().searchFav.replace('{q}', q));
      fav.type = 'button';
      fav.onclick = async () => {
        if (!PUSH.on) { fav.replaceWith(el('p', 'search-since', t().searchFavNeedPush)); return; }
        const list = PUSH.favorites.split(',').map(s => s.trim()).filter(Boolean);
        if (!list.some(w => w.toLowerCase() === q.toLowerCase())) list.push(q);
        PUSH.favorites = list.join(', ');
        await savePush();
        fav.replaceWith(el('p', 'search-since', t().searchFavDone));
      };
      box.appendChild(fav);
    }
  } catch (e) {
    box.textContent = '';
  }
}

if (searchModal) {
  $('#searchBtn').onclick = () => toggleSearch(true);
  $('#searchClose').onclick = () => toggleSearch(false);
  $('#searchBackdrop').onclick = () => toggleSearch(false);
  $('#searchInput').oninput = e => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => runSearch(e.target.value), 250);
  };
  searchModal.addEventListener('keydown', e => { if (e.key === 'Escape') toggleSearch(false); });
}

const aboutModal = $('#aboutModal');
const aboutBackdrop = $('#aboutBackdrop');

function toggleAbout(open) {
  if (!aboutModal) return;
  aboutModal.hidden = !open;
  aboutBackdrop.hidden = !open;
  if (open) $('#aboutClose').focus();
  else $('#aboutBtn').focus();
}

// Kontaktknappene fylles med CONTACT_EMAIL av serveren. Er den ikke satt,
// skjules de i stedet for å peke på en adresse som ikke finnes.
(() => {
  const link = $('#aboutWebexLink');
  if (!link) return;
  const email = (link.getAttribute('href') || '').split('email=')[1] || '';
  if (!email || email.includes('__')) {
    link.hidden = true;
    const alt = document.querySelector('.about-alt');
    if (alt) alt.hidden = true;
  }
  const alt = document.querySelector('.about-alt');
  if (alt && /mailto:(\?|$)/.test(alt.getAttribute('href') || '')) alt.hidden = true;
})();

if (aboutModal) {
  $('#aboutBtn').onclick = () => toggleAbout(true);
  $('#aboutClose').onclick = () => toggleAbout(false);
  aboutBackdrop.onclick = () => toggleAbout(false);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !aboutModal.hidden) toggleAbout(false);
  });
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

// ------------------------------------------------------------------ sesongpynt
//
// Serveren setter data-season på <html> (høst, vinter, jul, påske, 17. mai).
// Her legges snø/løv i bakgrunnen, og brukeren kan skru pynten av og på.
// Partiklene ligger bak innholdet, så de aldri dekker tekst.

const SEASON_ICON = { host: '🍂', vinter: '❄️', jul: '🎄', paske: '🐣', '17mai': '🇳🇴' };
const SEASON_FX = {
  host: { count: 9, glyphs: ['🍂', '🍁', '🍂'] },
  vinter: { count: 18 },
  jul: { count: 22 }
};

// Været på Fornebu (data-weather fra serveren) bestemmer hva som faller:
// regn gir regndråper, snø gir snø, sludd litt av begge, og sol gir en varm
// glød i hjørnet i stedet for snø. Overskyet: sesongens vanlige pynt.
const WEATHER_FX = {
  rain: { count: 18, kind: 'drop' },
  snow: { count: 22 },
  sleet: { count: 20, mix: true },
  sun: { sun: true }
};

function weatherFx(season) {
  const wx = WEATHER_FX[document.documentElement.dataset.weather];
  const base = season ? SEASON_FX[season] : null;
  if (!wx) return base;
  if (wx.sun) {
    // Sol: behold løv om høsten, men ingen snø som faller fra klar himmel
    return { ...(base?.glyphs ? base : { count: 0 }), sun: true };
  }
  return wx;
}

function renderSeasonFx() {
  document.querySelector('.season-fx')?.remove();
  const season = document.documentElement.dataset.season;
  const fx = weatherFx(season);
  if (!fx) return;
  const layer = el('div', 'season-fx');
  layer.setAttribute('aria-hidden', 'true');
  if (fx.sun) layer.appendChild(el('span', 'sun-glow'));
  for (let i = 0; i < fx.count; i++) {
    const drop = fx.kind === 'drop' || (fx.mix && i % 2 === 0);
    if (drop) {
      const d = el('i', 'drop');
      d.style.left = (Math.random() * 100).toFixed(1) + '%';
      d.style.setProperty('--size', (12 + Math.random() * 10).toFixed(0) + 'px');
      d.style.setProperty('--drift', (-8 - Math.random() * 14).toFixed(0) + 'px');
      d.style.animationDuration = (3.2 + Math.random() * 1.8).toFixed(2) + 's';
      d.style.animationDelay = (-Math.random() * 5).toFixed(2) + 's';
      layer.appendChild(d);
      continue;
    }
    const p = el('i', fx.glyphs ? 'leaf' : 'flake');
    if (fx.glyphs) p.textContent = fx.glyphs[i % fx.glyphs.length];
    const size = fx.glyphs ? 12 + Math.random() * 8 : 3 + Math.random() * 4;
    p.style.left = (Math.random() * 100).toFixed(1) + '%';
    p.style.setProperty('--size', size.toFixed(1) + 'px');
    p.style.setProperty('--drift', ((Math.random() - 0.5) * 120).toFixed(0) + 'px');
    p.style.animationDuration = (fx.glyphs ? 16 + Math.random() * 12 : 12 + Math.random() * 14).toFixed(1) + 's';
    p.style.animationDelay = (-Math.random() * 26).toFixed(1) + 's';
    layer.appendChild(p);
  }
  document.body.prepend(layer);
}

const seasonBtn = $('#seasonToggle');
const fxMenu = $('#fxMenu');
const WEATHER_ICON = { rain: '🌧️', snow: '❄️', sleet: '🌨️', sun: '☀️', cloud: '☁️' };

// Knappen i menylinjen åpner en liten meny med to brytere: sesongpynt og vær.
// Hver lagres for seg i nettleseren (lunsj-season / lunsj-weather).
function syncSeasonBtn() {
  if (!seasonBtn) return;
  const root = document.documentElement;
  const seasonAvail = root.dataset.seasonAvail;
  const wxAvail = root.dataset.weatherAvail;
  seasonBtn.hidden = !seasonAvail && !wxAvail;
  if (seasonBtn.hidden) return;
  const seasonOn = !!root.dataset.season;
  const wxOn = !!root.dataset.weather;
  seasonBtn.querySelector('.season-ico').textContent =
    (seasonAvail ? SEASON_ICON[seasonAvail] : WEATHER_ICON[wxAvail]) || '✨';
  seasonBtn.classList.toggle('is-off', !seasonOn && !wxOn);
  seasonBtn.title = t().fxButton;
  seasonBtn.setAttribute('aria-label', t().fxButton);

  $('#fxSeasonRow').hidden = !seasonAvail;
  $('#fxSeasonIco').textContent = SEASON_ICON[seasonAvail] || '';
  $('#fxSeasonLabel').textContent = t().fxSeason;
  $('#fxSeason').checked = seasonOn;
  $('#fxWeatherRow').hidden = !wxAvail;
  $('#fxWeatherIco').textContent = WEATHER_ICON[wxAvail] || '';
  $('#fxWeatherLabel').textContent = t().fxWeather + (wxAvail ? ' (' + t().fxWeatherNames[wxAvail] + ')' : '');
  $('#fxWeather').checked = wxOn;
  $('#fxNote').textContent = t().fxNote;
}

function toggleFxMenu(open) {
  if (!fxMenu) return;
  fxMenu.hidden = !open;
  seasonBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  if (open) syncSeasonBtn();
}

function setFx(kind, on) {
  const root = document.documentElement;
  if (kind === 'season') {
    if (on) root.dataset.season = root.dataset.seasonAvail;
    else delete root.dataset.season;
    track(on ? 'sesong_pa' : 'sesong_av');
  } else {
    if (on) root.dataset.weather = root.dataset.weatherAvail;
    else delete root.dataset.weather;
    track(on ? 'vaer_pa' : 'vaer_av');
  }
  try { localStorage.setItem(kind === 'season' ? 'lunsj-season' : 'lunsj-weather', on ? 'on' : 'off'); } catch (e) {}
  renderSeasonFx();
  syncSeasonBtn();
}

if (seasonBtn && fxMenu) {
  seasonBtn.onclick = e => { e.stopPropagation(); toggleFxMenu(fxMenu.hidden); };
  $('#fxSeason').onchange = e => setFx('season', e.target.checked);
  $('#fxWeather').onchange = e => setFx('weather', e.target.checked);
  fxMenu.addEventListener('click', e => e.stopPropagation());
  document.addEventListener('click', () => { if (!fxMenu.hidden) toggleFxMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !fxMenu.hidden) { toggleFxMenu(false); seasonBtn.focus(); }
  });
}

// «⋯»-menyen: søk, varsler og kopier. Knappene inni har sine egne handlere;
// menyen lukkes bare når et valg er gjort.
const moreBtn = $('#moreBtn');
const moreMenu = $('#moreMenu');
function toggleMore(open) {
  moreMenu.hidden = !open;
  moreBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  if (open) track('flere_valg');
}
if (moreBtn && moreMenu) {
  moreBtn.title = state.lang === 'en' ? 'More' : 'Flere valg';
  moreBtn.setAttribute('aria-label', moreBtn.title);
  moreBtn.onclick = e => { e.stopPropagation(); toggleMore(moreMenu.hidden); };
  moreMenu.addEventListener('click', e => { if (e.target.closest('.more-item')) toggleMore(false); });
  document.addEventListener('click', e => { if (!moreMenu.hidden && !moreMenu.contains(e.target)) toggleMore(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !moreMenu.hidden) { toggleMore(false); moreBtn.focus(); }
  });
}

// Telling av knapper som ellers ikke telles: lenker med data-track, og noen få faste knapper
document.addEventListener('click', e => {
  const tr = e.target.closest('[data-track]');
  if (tr) track(tr.dataset.track);
  if (e.target.closest('#fbLaunch') && $('#fbPanel').hidden) track('innspill_apne');
  if (e.target.closest('#aboutBtn')) track('om_siden');
  if (e.target.closest('#siteBannerClose')) track('banner_lukk');
  if (e.target.closest('#seasonToggle')) track('pynt_meny');
}, true);

// ------------------------------------------------------------------ push
//
// Daglig varsel med dagens meny, til et tidspunkt og dager hver bruker velger
// selv. Abonnementet lagres på serveren (uten navn eller e-post - bare
// nettleserens push-adresse), som sender varselet via Web Push.

const pushBtn = $('#pushBtn');
const pushModal = $('#pushModal');
const pushBackdrop = $('#pushBackdrop');
const PUSH = { key: null, sub: null, on: false, time: '10:25', days: [0, 1, 2, 3, 4], iosHint: false, favorites: '', onlyFav: false };
const pushSupported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

function b64ToBytes(b64) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, c => c.charCodeAt(0));
}

async function pushApi(path, body) {
  const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'HTTP ' + r.status);
  return data;
}

async function initPush() {
  if (!pushBtn) return;
  if (!pushSupported) {
    // iPhone uten Hjem-skjerm: vis bjella, men forklar hva som må til
    if (isIos() && !isStandalone()) { PUSH.iosHint = true; pushBtn.hidden = false; syncPushBtn(); }
    return;
  }
  try {
    const r = await fetch('/api/push/key');
    if (!r.ok) return;               // serveren har ikke push skrudd på
    PUSH.key = (await r.json()).key;
  } catch (e) { return; }
  pushBtn.hidden = false;
  try {
    const reg = await navigator.serviceWorker.ready;
    PUSH.sub = await reg.pushManager.getSubscription();
    if (PUSH.sub) {
      const r = await pushApi('/api/push/lookup', { endpoint: PUSH.sub.endpoint });
      if (r.found) Object.assign(PUSH, { on: true, time: r.time, days: r.days, favorites: (r.favorites || []).join(', '), onlyFav: !!r.onlyFav });
    }
  } catch (e) {}
  syncPushBtn();
}

function syncPushBtn() {
  if (!pushBtn) return;
  pushBtn.classList.toggle('is-on', PUSH.on);
  pushBtn.title = t().pushBtn;
  pushBtn.setAttribute('aria-label', t().pushBtn);
}

function pushMsg(text, bad) {
  const m = $('#pushMsg');
  m.textContent = text || '';
  m.className = 'push-msg' + (bad ? ' bad' : text ? ' ok' : '');
}

function renderPushModal() {
  $('#pushIntro').textContent = PUSH.iosHint ? t().pushIos : (PUSH.on ? t().pushIntroOn : t().pushIntroOff);
  $('#pushSettings').hidden = PUSH.iosHint;
  $('#pushSave').hidden = PUSH.iosHint;
  $('#pushSave').textContent = PUSH.on ? t().pushSaveBtn : t().pushEnable;
  $('#pushOff').hidden = !PUSH.on;
  $('#pushTest').hidden = !PUSH.on;

  const sel = $('#pushTime');
  if (!sel.options.length) {
    for (let m = 7 * 60; m <= 14 * 60; m += 5) {
      const v = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
      sel.appendChild(new Option(v, v));
    }
  }
  sel.value = PUSH.time;

  const days = $('#pushDays');
  days.textContent = '';
  DAY_KEYS.forEach((k, i) => {
    const b = el('button', 'wheel-opt' + (PUSH.days.includes(i) ? ' is-on' : ''), t()[k + 'Short']);
    b.type = 'button';
    b.setAttribute('aria-pressed', PUSH.days.includes(i) ? 'true' : 'false');
    b.onclick = () => {
      PUSH.days = PUSH.days.includes(i) ? PUSH.days.filter(d => d !== i) : [...PUSH.days, i].sort();
      renderPushModal();
    };
    days.appendChild(b);
  });

  const fav = $('#pushFav');
  if (document.activeElement !== fav) fav.value = PUSH.favorites;
  fav.placeholder = 'taco, fiskesuppe';
  fav.oninput = () => { PUSH.favorites = fav.value; };
  const only = $('#pushOnlyFav');
  only.checked = PUSH.onlyFav;
  only.onchange = () => { PUSH.onlyFav = only.checked; };
}

function togglePush(open) {
  if (!pushModal) return;
  pushModal.hidden = !open;
  pushBackdrop.hidden = !open;
  if (open) {
    pushMsg('');
    renderPushModal();
    $('#pushClose').focus();
  } else {
    $('#moreBtn').focus();
  }
}

async function savePush() {
  PUSH.time = $('#pushTime').value || PUSH.time; // tom hvis lagret fra søket uten at modalen er åpnet
  if (!PUSH.days.length) return pushMsg(t().pushNeedDay, true);
  track('push_pa');
  const btn = $('#pushSave');
  btn.disabled = true;
  try {
    if (Notification.permission !== 'granted') {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') return pushMsg(t().pushDenied, true);
    }
    const reg = await navigator.serviceWorker.ready;
    PUSH.sub = await reg.pushManager.getSubscription() ||
      await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(PUSH.key) });
    await pushApi('/api/push/subscribe', {
      subscription: PUSH.sub.toJSON(), time: PUSH.time, days: PUSH.days, lang: state.lang,
      favorites: PUSH.favorites, onlyFav: PUSH.onlyFav
    });
    if (PUSH.favorites.trim()) track('favoritt');
    PUSH.on = true;
    renderPushModal();
    syncPushBtn();
    pushMsg(t().pushSaved.replace('{t}', PUSH.time));
  } catch (e) {
    pushMsg(t().pushError.replace('{e}', e.message), true);
  } finally {
    btn.disabled = false;
  }
}

async function disablePush() {
  track('push_av');
  try {
    if (PUSH.sub) {
      await pushApi('/api/push/unsubscribe', { endpoint: PUSH.sub.endpoint }).catch(() => {});
      await PUSH.sub.unsubscribe().catch(() => {});
    }
    PUSH.sub = null;
    PUSH.on = false;
    renderPushModal();
    syncPushBtn();
    pushMsg(t().pushOffDone);
  } catch (e) {
    pushMsg(t().pushError.replace('{e}', e.message), true);
  }
}

async function testPush() {
  const btn = $('#pushTest');
  btn.disabled = true;
  pushMsg('…');
  try {
    await pushApi('/api/push/test', { endpoint: PUSH.sub?.endpoint, lang: state.lang });
    pushMsg(t().pushTestSent);
  } catch (e) {
    btn.disabled = false;
    pushMsg(t().pushError.replace('{e}', e.message), true);
  } finally {
    btn.disabled = false;
  }
}

if (pushModal) {
  pushBtn.onclick = () => togglePush(true);
  $('#pushClose').onclick = () => togglePush(false);
  pushBackdrop.onclick = () => togglePush(false);
  $('#pushSave').onclick = savePush;
  $('#pushOff').onclick = disablePush;
  $('#pushTest').onclick = testPush;
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !pushModal.hidden) togglePush(false);
  });
}

// ------------------------------------------------------------------ offline

// Uten nett viser service workeren siste lagrede meny. Da sier vi fra, og
// laster siden på nytt av seg selv når nettet er tilbake.
function renderOffline() {
  const box = $('#offlineNote');
  if (!box) return;
  box.hidden = !state.offline;
  if (!state.offline) return;
  const when = state.data?.generated ? new Date(state.data.generated) : null;
  const time = when ? when.toLocaleString(state.lang === 'en' ? 'en-GB' : 'nb-NO',
    { weekday: 'long', hour: '2-digit', minute: '2-digit' }) : '';
  box.textContent = t().offlineNote.replace('{t}', time);
}

window.addEventListener('online', () => { if (state.offline) location.reload(); });

// ------------------------------------------------------------------ boot

async function boot() {
  readUrl();
  writeUrl();
  renderStrings();
  try {
    const [r, sp] = await Promise.all([
      fetch('menu.json?v=' + Date.now()),
      fetch('special-hours.json?v=' + Date.now()).then(x => x.ok ? x.json() : null).catch(() => null)
    ]);
    state.data = await r.json();
    state.special = sp;
    state.offline = r.headers.get('X-Lunsj-Offline') === '1';
  } catch (e) {
    console.error('Kunne ikke laste menu.json', e);
  }
  render();
  renderOffline();
  track('view');
  loadTraffic();
  loadBanner();
  loadTip();
  loadEvents();
  refreshTogether();
  renderSeasonFx();
  initPush();
}

let resizeTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(renderMap, 200);
});

boot();
