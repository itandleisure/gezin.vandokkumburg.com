// Tegel Voorlezen: zelf ingesproken boeken voor de kinderen.
// Per boek een foto van de kaft en één of meer opnames (stukjes of hoofdstukken). Opnemen gaat in de app (MediaRecorder,
// op de iPhone audio/mp4) of met een geluidsbestand uit Dictafoon/Bestanden. De kinderen tikken op een kaft en luisteren;
// de speler loopt vanzelf door naar het volgende stuk en daarna naar het volgende boek op de plank (tenzij "Stop na dit boek").
// Offline: per boek "Bewaar op deze telefoon" zet kaft en opnames in IndexedDB (`gezin-voorlezen`, sleutel = pad in de bucket).
// Niet in Cache Storage, want updates.js wist bij een nieuwe versie alle caches. Bewaarde bestanden worden ook online gebruikt.
// Data: tabel `read_books` (`parts` jsonb [{ path, name, dur }], `cover`, `position`), bestanden in de private bucket `voorlezen`
// onder <boek-id>/. Afspelen via tijdelijke links. Waar je gebleven was staat per toestel in localStorage (`voorlezen-plek`).
// Verhaalpagina (versie 129): heeft een boek `verhaal` ({ alineas, plaatjes: [{ vanaf, pad }], tijden? }), dan opent een tik op de kaft
// een scherm met een groot plaatje dat meewisselt met het verhaal en de tekst die meeloopt (huidige alinea gemarkeerd, tik = daarheen).
// Zonder `tijden` wordt de duur verdeeld naar de lengte van de alinea's (`alineaTijden()`).

const BUCKET = 'voorlezen';
const MAX_MB = 50;                  // per bestand, het maximum van het gratis Supabase-plan
const COVER_PX = 1000;
const PLACE_KEY = 'voorlezen-plek', MODE_KEY = 'voorlezen-door', HEARD_KEY = 'voorlezen-gehoord';

const ICON_BOOK = '<svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M19 19v2H6"/></svg>';
const ICON_PLAY = '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';
const ICON_PAUSE = '<svg viewBox="0 0 24 24"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/></svg>';
const ICON_PREV = '<svg viewBox="0 0 24 24"><path d="M6 5v14M18 5L9 12l9 7z"/></svg>';
const ICON_NEXT = '<svg viewBox="0 0 24 24"><path d="M18 5v14M6 5l9 7-9 7z"/></svg>';
const ICON_BACK15 = '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.3-5.6"/><path d="M4 4v4h4"/><text x="12.5" y="15.5" font-size="7" font-weight="800" text-anchor="middle" fill="currentColor" stroke="none">15</text></svg>';
const ICON_X = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const ICON_EDIT = '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>';
const ICON_UP = '<svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>';
const ICON_DOWN = '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>';
const ICON_TRASH = '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>';

const pad = n => String(n).padStart(2, '0');
// De dag (JJJJ-MM-DD, tijd van dit toestel) waar een moment bij hoort; de dag wisselt om 5 uur 's nachts,
// zodat een verhaal om half 1 's nachts nog bij de avond ervoor telt.
export function dagKey(t = new Date()) {
  if (!t) return '';
  const d = new Date(new Date(t).getTime() - 5 * 3600e3);
  return Number.isNaN(d.getTime()) ? '' : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function clock(s) {
  s = Math.max(0, Math.round(s || 0));
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
}
export function total(parts) {
  const s = (parts || []).reduce((a, p) => a + (Number(p.dur) || 0), 0);
  if (!s) return '';
  const m = Math.round(s / 60);
  return m < 1 ? 'minder dan 1 min' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} uur${m % 60 ? ' ' + (m % 60) + ' min' : ''}`;
}
// Bestandsextensie en contenttype bij een opname of gekozen bestand (Dictafoon geeft .m4a, soms zonder type)
export function audioType(file) {
  const t = String(file.type || '').split(';')[0].trim().toLowerCase();
  const ext = (String(file.name || '').match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase();
  const byExt = { m4a: 'audio/mp4', mp4: 'audio/mp4', aac: 'audio/aac', mp3: 'audio/mpeg', wav: 'audio/wav', webm: 'audio/webm', ogg: 'audio/ogg', caf: '' };
  const type = t && t !== 'application/octet-stream' ? (t === 'video/mp4' || t === 'audio/x-m4a' || t === 'audio/m4a' ? 'audio/mp4' : t) : byExt[ext] ?? '';
  const outExt = { 'audio/mp4': 'm4a', 'audio/aac': 'aac', 'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/webm': 'webm', 'audio/ogg': 'ogg' }[type];
  return outExt ? { type, ext: outExt } : null;
}
// Volgende plek in de wachtrij: volgend stuk, anders (bij doorlopen) het eerste stuk van het volgende boek met opnames
export function nextSpot(books, bookId, part, through = true) {
  const bi = books.findIndex(b => b.id === bookId);
  const b = books[bi];
  if (b && part + 1 < (b.parts || []).length) return { bookId, part: part + 1 };
  if (!through) return null;
  for (let i = bi + 1; i < books.length; i++) if ((books[i].parts || []).length) return { bookId: books[i].id, part: 0 };
  return null;
}
export function prevSpot(books, bookId, part) {
  if (part > 0) return { bookId, part: part - 1 };
  const bi = books.findIndex(b => b.id === bookId);
  for (let i = bi - 1; i >= 0; i--) { const n = (books[i].parts || []).length; if (n) return { bookId: books[i].id, part: n - 1 }; }
  return null;
}

// Verhaal bij een boek: tekst per alinea en plaatjes die vanaf een alinea in beeld komen
export function verhaalVan(b) {
  const v = b?.verhaal;
  return v && Array.isArray(v.alineas) && v.alineas.length ? v : null;
}
// Alle bestanden van een boek (kaft, plaatjes bij het verhaal, opnames), voor bewaren en verwijderen
export function bestanden(b) {
  const v = verhaalVan(b);
  return [...new Set([b.cover, ...(v?.plaatjes || []).map(x => x.pad), ...(b.parts || []).map(p => p.path)].filter(Boolean))];
}
// Startseconde per alinea. Met `tijden` uit de database die, anders naar verhouding van de lengte van de tekst
// (plus een vaste pauze per alinea, want tussen alinea's laat de voorlezer een stilte).
export function alineaTijden(v, dur) {
  const n = v.alineas.length;
  if (Array.isArray(v.tijden) && v.tijden.length === n) return v.tijden.map(Number);
  const w = v.alineas.map(a => String(a).length + 30), som = w.reduce((x, y) => x + y, 0) || 1;
  let t = 0;
  return w.map(x => { const s = t; t += x / som * (dur || 0); return s; });
}
export function alineaOp(tijden, t) {
  let i = 0;
  while (i + 1 < tijden.length && tijden[i + 1] <= t + 0.25) i++;
  return i;
}
export function plaatjeBij(v, i) {
  const pl = (v.plaatjes || []).filter(p => p.pad && Number(p.vanaf) <= i).sort((a, b) => a.vanaf - b.vanaf);
  return pl.length ? pl[pl.length - 1].pad : null;
}

// Kaft verkleinen naar JPEG (ook HEIC van de iPhone). Lukt het niet, dan het origineel.
async function shrink(file) {
  try {
    const url = URL.createObjectURL(file);
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
    const k = Math.min(1, COVER_PX / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.84));
    if (blob) return blob;
  } catch { /* origineel */ }
  return file;
}
function durationOf(blob) {
  return new Promise(ok => {
    const a = new Audio(), url = URL.createObjectURL(blob);
    const done = d => { URL.revokeObjectURL(url); ok(Number.isFinite(d) && d > 0 ? Math.round(d) : 0); };
    a.preload = 'metadata'; a.onloadedmetadata = () => done(a.duration); a.onerror = () => done(0);
    setTimeout(() => done(0), 8000); a.src = url;
  });
}

// ---------- Opslag op het toestel (IndexedDB) ----------
let dbP = null;
function db() {
  if (!dbP) dbP = new Promise((ok, no) => {
    const r = indexedDB.open('gezin-voorlezen', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('files');
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
  return dbP;
}
async function idb(mode, fn) {
  const d = await db();
  return new Promise((ok, no) => { const tx = d.transaction('files', mode), q = fn(tx.objectStore('files')); tx.oncomplete = () => ok(q?.result); tx.onerror = () => no(tx.error); });
}
const idbGet = k => idb('readonly', s => s.get(k));
const idbPut = (k, v) => idb('readwrite', s => s.put(v, k));
const idbDel = k => idb('readwrite', s => s.delete(k));
const idbKeys = () => idb('readonly', s => s.getAllKeys()).then(r => r || []).catch(() => []);

// ctx: { root, sb, esc, run, toast, openDialog, load, getBooks, isMissing, kid }
// kid: true = de kinderpagina Luisterboeken (luisteren/): alleen luisteren en bewaren, geen opnemen of wijzigen.
export function mountVoorlezen(ctx) {
  const { root, sb, esc, run, toast } = ctx;
  const books = () => [...ctx.getBooks()].sort((a, b) => (a.position - b.position) || ((a.created_at || '') < (b.created_at || '') ? 1 : -1));
  const urls = new Map();   // pad -> { url, exp }
  const local = new Set();  // paden die op dit toestel staan
  idbKeys().then(k => { k.forEach(x => local.add(x)); if (k.length) render(); });
  const onPhone = b => bestanden(b).every(p => local.has(p)) && (b.parts || []).length > 0;
  async function signed(paths, secs = 3600) {
    const now = Date.now();
    // Eerst wat op de telefoon staat (blob-link, verloopt niet)
    for (const p of new Set(paths)) {
      if (!p || !local.has(p) || urls.get(p)?.exp === Infinity) continue;
      const blob = await idbGet(p).catch(() => null);
      if (blob) urls.set(p, { url: URL.createObjectURL(blob), exp: Infinity }); else local.delete(p);
    }
    const need = [...new Set(paths)].filter(p => p && !(urls.get(p)?.exp > now + 60e3));
    if (need.length) {
      const { data } = await sb.storage.from(BUCKET).createSignedUrls(need, secs).catch(() => ({}));
      (data || []).forEach(x => { if (x.signedUrl) urls.set(x.path, { url: x.signedUrl, exp: now + (secs - 300) * 1e3 }); });
    }
    return p => urls.get(p)?.url;
  }
  const through = () => localStorage.getItem(MODE_KEY) !== 'boek';

  // ---------- Geluisterd (groene vinkjes bij de avondverhalen) ----------
  // Gedeeld via de tabel read_heard, zodat het bij papa en mama op elke telefoon klopt. Ontbreekt die tabel of is er geen
  // internet, dan onthoudt dit toestel het zelf (localStorage) en gaat het later alsnog mee.
  // heard: boek-id -> de dag waarop het geluisterd is (dagKey), zodat we weten of het verhaal van vandaag al geweest is.
  let heard = new Map((() => {
    try { const v = JSON.parse(localStorage.getItem(HEARD_KEY)); return Array.isArray(v) ? v.map(id => [id, '']) : Object.entries(v || {}); } catch { return []; }
  })());
  let heardDb = true;
  const saveHeard = () => { try { localStorage.setItem(HEARD_KEY, JSON.stringify(Object.fromEntries(heard))); } catch {} };
  async function loadHeard() {
    const { data, error } = await sb.from('read_heard').select('book_id, heard_at').catch(e => ({ error: e }));
    if (error) { if (!/fetch|network/i.test(error.message || '')) heardDb = false; return; }
    const mine = heard;
    heard = new Map((data || []).map(x => [x.book_id, dagKey(x.heard_at)]));
    // Wat dit toestel offline als geluisterd had, alsnog opslaan
    const extra = [...mine.keys()].filter(id => !heard.has(id) && bookOf(id));
    if (extra.length) { extra.forEach(id => heard.set(id, mine.get(id))); sb.from('read_heard').upsert(extra.map(book_id => ({ book_id }))).then(() => {}, () => {}); }
    saveHeard(); render();
  }
  async function setHeard(ids, on) {
    ids = [].concat(ids).filter(Boolean);
    if (on) ids = ids.filter(id => !heard.has(id));   // al geluisterd: de dag niet verschuiven
    if (!ids.length) return;
    ids.forEach(id => on ? heard.set(id, dagKey()) : heard.delete(id));
    saveHeard(); render();
    if (!heardDb) return;
    const q = on ? sb.from('read_heard').upsert(ids.map(book_id => ({ book_id }))) : sb.from('read_heard').delete().in('book_id', ids);
    const { error } = await q.catch(e => ({ error: e }));
    if (error && !/fetch|network/i.test(error.message || '')) heardDb = false;
  }
  // Beheer: wat vandaag geluisterd is op gisteren zetten, dan komt het volgende verhaal meteen vrij
  async function extraVrij(name) {
    const ids = books().filter(b => b.series === name && heard.get(b.id) === dagKey()).map(b => b.id);
    if (!ids.length) return;
    const gisteren = new Date(Date.now() - 864e5);
    ids.forEach(id => heard.set(id, dagKey(gisteren)));
    saveHeard(); render(); toast('Het volgende verhaal staat klaar');
    if (heardDb) await sb.from('read_heard').update({ heard_at: gisteren.toISOString() }).in('book_id', ids).then(() => {}, () => {});
  }

  // ---------- Eén nieuw verhaal per dag (reeksen) ----------
  // Het verhaal van vandaag = wat vandaag al geluisterd is, anders het eerste dat nog niet geluisterd is.
  // Op de kinderpagina zijn de verhalen daarna nog op slot: elke dag komt er één bij (de dag wisselt om 5 uur 's nachts).
  const reeks = name => books().filter(b => b.series === name && (b.parts || []).length);
  function vandaagVan(name) {
    const bs = reeks(name), nu = dagKey();
    const vandaag = bs.filter(b => heard.get(b.id) === nu);
    const t = vandaag.length ? vandaag[vandaag.length - 1] : bs.find(b => !heard.has(b.id));
    return { bs, tonight: t || null, klaar: !!vandaag.length };
  }
  // Hoeveel nachtjes nog tot dit verhaal vrijkomt (0 = mag nu)
  function nachtjes(b) {
    if (!b.series || heard.has(b.id)) return 0;
    const { bs, tonight, klaar } = vandaagVan(b.series);
    if (!tonight || tonight.id === b.id) return 0;
    const unheard = bs.filter(x => !heard.has(x.id));
    const i = unheard.indexOf(b), t = unheard.indexOf(tonight);
    return Math.max(1, t < 0 ? i + 1 : i - t + (klaar ? 1 : 0));
  }
  const opSlot = b => kid && nachtjes(b) > 0;
  const vrij = () => books().filter(b => !opSlot(b));
  const isLastPart = () => { const b = cur && bookOf(cur.bookId); return b && cur.part === (b.parts || []).length - 1; };
  const getPlace = () => { try { return JSON.parse(localStorage.getItem(PLACE_KEY)) || null; } catch { return null; } };
  const setPlace = p => { try { localStorage.setItem(PLACE_KEY, JSON.stringify(p)); } catch {} };

  const kid = !!ctx.kid;
  root.innerHTML = `<div class="vl-top${kid ? ' kid' : ''}">
      <button class="btn primary" data-act="all">${ICON_PLAY}<span>Alles afspelen</span></button>
      ${kid ? '' : '<button class="btn" data-act="new">+ Boek toevoegen</button>'}</div>
    <div id="vlSerie"></div>
    <label class="vl-mode"><input type="checkbox" class="dv-switch" id="vlThrough"> <span>Doorlopen naar het volgende boek<small>Uit = stoppen na dit boek, fijn bij het slapengaan</small></span></label>
    <div class="vl-shelf" id="vlShelf"></div>
    <div class="vl-keepall"><button class="btn" data-act="keepall">📥 Alle boeken op dit toestel bewaren</button><small class="mut">Om zonder internet te luisteren, bijvoorbeeld in de auto of op reis.</small></div>`;
  const shelf = root.querySelector('#vlShelf'), thr = root.querySelector('#vlThrough'), serie = root.querySelector('#vlSerie');
  thr.checked = through();
  thr.addEventListener('change', () => { localStorage.setItem(MODE_KEY, thr.checked ? 'door' : 'boek'); toast(thr.checked ? 'Loopt door naar het volgende boek' : 'Stopt na dit boek'); });

  // ---------- Plank met kaften ----------
  function render() {
    if (ctx.isMissing()) { shelf.innerHTML = '<p class="empty">Voorlezen staat nog niet in de database. Zodra die is klaargezet, kun je hier boeken inspreken.</p>'; return; }
    const all = kid ? books().filter(b => (b.parts || []).length) : books();
    // Boeken van een reeks (kolom series, bijv. de avondverhalen) staan apart bovenaan; de rest op de plank.
    const list = all.filter(b => !b.series);
    renderSerie(all.filter(b => b.series));
    if (!list.length && serie.innerHTML) { shelf.innerHTML = ''; return; }
    if (!list.length) { shelf.innerHTML = (kid ? '<p class="empty">Er staan nog geen luisterboeken klaar. Vraag papa of mama om er een in te spreken!</p>' : '<p class="empty">Nog geen boeken. Tik op "Boek toevoegen", maak een foto van de kaft en lees het voor. De kinderen vinden ze daarna in de tegel Luisterboeken op de familiepagina.</p>'); return; }
    const pl = getPlace();
    shelf.innerHTML = list.map(b => {
      const n = (b.parts || []).length, playing = cur && cur.bookId === b.id;
      const resume = !playing && pl && pl.bookId === b.id && (pl.part > 0 || pl.t > 5);
      return `<div class="vl-book${playing ? ' on' : ''}" data-id="${esc(b.id)}">
        <button class="vl-cover" data-act="play" aria-label="${n ? 'Luister' : 'Nog niet ingesproken'}: ${esc(b.title)}">
          ${b.cover ? `<img alt="" data-path="${esc(b.cover)}">` : `<span class="vl-nocover">${ICON_BOOK}<b>${esc(b.title)}</b></span>`}
          ${n ? `<i class="vl-playicon">${playing && !audio.paused ? ICON_PAUSE : ICON_PLAY}</i>` : '<i class="vl-empty">nog inspreken</i>'}
        </button>
        <button class="vl-info" data-act="open"><b>${esc(b.title)}</b>
          <small>${[b.reader && 'door ' + b.reader, n > 1 ? n + ' stukjes' : '', total(b.parts)].filter(Boolean).map(esc).join(' · ')}</small>
          ${onPhone(b) ? '<small class="vl-local">✓ Bewaard, ook zonder internet</small>' : ''}
          ${resume ? `<small class="vl-resume">Verder bij ${n > 1 ? 'stukje ' + (pl.part + 1) + ', ' : ''}${clock(pl.t)}</small>` : ''}
        </button>
        ${kid ? '' : `<button class="mini vl-edit" data-act="open" aria-label="Opnames en kaft: ${esc(b.title)}">${ICON_EDIT}</button>`}
      </div>`;
    }).join('');
    covers(shelf);
  }
  function renderSerie(list) {
    if (!list.length) { serie.innerHTML = ''; return; }
    const names = [...new Set(list.map(b => b.series))];
    const open = new Set([...serie.querySelectorAll('details[open]')].map(d => d.dataset.s));
    serie.innerHTML = names.map(name => {
      const bs = list.filter(b => b.series === name);
      const done = bs.filter(b => heard.has(b.id)).length;
      const { tonight, klaar } = vandaagVan(name);
      const nr = tonight ? bs.indexOf(tonight) + 1 : 0;
      const playing = tonight && cur && cur.bookId === tonight.id;
      const label = klaar ? `✓ Verhaal van vandaag · ${nr} van ${bs.length}` : `🌙 Verhaal van vandaag · ${nr} van ${bs.length}`;
      const morgen = bs.some(b => !heard.has(b.id) && b.id !== tonight?.id);
      const top = tonight ? `<div class="vl-tonight${playing ? ' on' : ''}${klaar ? ' klaar' : ''}" data-id="${esc(tonight.id)}">
          <button class="vl-t-cover" data-act="play" aria-label="Luister: ${esc(tonight.title)}">
            ${tonight.cover ? `<img alt="" data-path="${esc(tonight.cover)}">` : `<span class="vl-nocover">${ICON_BOOK}</span>`}
            <i class="vl-playicon">${playing && !audio.paused ? ICON_PAUSE : ICON_PLAY}</i></button>
          <div class="vl-t-txt"><small>${label}</small><b>${esc(tonight.title)}</b>
            <small>${[tonight.reader && 'door ' + tonight.reader, total(tonight.parts)].filter(Boolean).map(esc).join(' · ')}</small>
            ${klaar && morgen ? '<p class="vl-t-morgen">Morgen staat er weer een nieuw verhaal klaar. Slaap lekker! 💤</p>' : ''}
            ${!kid && klaar && morgen ? `<button class="btn vl-t-extra" data-act="extra" data-s="${esc(name)}">🎁 Vandaag nog een verhaal vrijgeven</button>` : ''}
            ${!kid && !klaar ? '<p class="vl-t-morgen mut">Op de kinderpagina komt elke dag één nieuw verhaal vrij. Hier kun je ze allemaal beluisteren.</p>' : ''}</div>
        </div>`
        : `<div class="vl-alldone"><b>🎉 Alle ${bs.length} verhalen geluisterd!</b><button class="btn" data-act="restart" data-s="${esc(name)}">↺ Opnieuw beginnen</button></div>`;
      const rows = bs.map((b, i) => {
        const h = heard.has(b.id), on = cur && cur.bookId === b.id, n = nachtjes(b), dicht = kid && n > 0;
        const wanneer = n === 1 ? 'morgen' : `over ${n} nachtjes`;
        return `<li class="vl-row${h ? ' heard' : ''}${on ? ' on' : ''}${tonight && b.id === tonight.id ? ' now' : ''}${dicht ? ' dicht' : ''}" data-id="${esc(b.id)}">
          <button class="vl-r-play" data-act="${dicht ? 'dicht' : 'play'}" aria-label="${dicht ? `Op slot, komt ${wanneer}` : 'Luister'}: ${esc(b.title)}"><span class="vl-r-nr">${i + 1}</span>
            <span class="vl-r-thumb">${dicht ? '🎁' : b.cover ? `<img alt="" loading="lazy" data-path="${esc(b.cover)}">` : ICON_BOOK}</span>
            <span class="vl-r-txt"><b>${esc(b.title)}</b><small>${n > 0 ? `${dicht ? '🔒 ' : ''}Komt ${wanneer}` : esc(total(b.parts))}${on ? ' · speelt nu' : ''}</small></span></button>
          ${dicht ? '' : `<button class="vl-r-check" data-act="heard" aria-pressed="${h}" aria-label="${h ? 'Geluisterd. Tik om het vinkje weg te halen' : 'Nog niet geluisterd. Tik om af te vinken'}">${h ? '✓' : ''}</button>`}
          ${kid ? '' : `<button class="mini vl-edit" data-act="open" aria-label="Opnames en kaft: ${esc(b.title)}">${ICON_EDIT}</button>`}
        </li>`;
      }).join('');
      return `<section class="vl-serie">${top}
        <details data-s="${esc(name)}"${open.has(name) ? ' open' : ''}><summary><b>${esc(name)}</b><span>${done} van ${bs.length} geluisterd</span></summary>
          <ol class="vl-list">${rows}</ol></details></section>`;
    }).join('') + (shelfHasBooks() ? '<h2 class="vl-h">📚 Boeken</h2>' : '');
    covers(serie);
  }
  const shelfHasBooks = () => (kid ? books().filter(b => (b.parts || []).length) : books()).some(b => !b.series);
  async function covers(el) {
    const imgs = [...el.querySelectorAll('img[data-path]')]; if (!imgs.length) return;
    const get = await signed(imgs.map(i => i.dataset.path));
    imgs.forEach(i => { const u = get(i.dataset.path); if (u && i.src !== u) i.src = u; });
  }

  // ---------- Speler (onderaan het scherm, ook op andere tabbladen) ----------
  const audio = new Audio(); audio.preload = 'auto';
  let cur = null;           // { bookId, part }
  const bar = document.createElement('div');
  bar.className = 'vl-player'; bar.hidden = true; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Speler voorlezen');
  bar.innerHTML = `<div class="vl-p-top"><span class="vl-p-cover"></span><div class="vl-p-txt"><b></b><small></small></div>
      <button class="mini" data-p="close" aria-label="Speler sluiten">${ICON_X}</button></div>
    <input type="range" class="vl-p-seek" min="0" max="100" step="1" value="0" aria-label="Positie">
    <div class="vl-p-time"><span>0:00</span><span>0:00</span></div>
    <div class="vl-p-btns"><button class="mini" data-p="prev" aria-label="Vorige">${ICON_PREV}</button>
      <button class="mini" data-p="back" aria-label="15 seconden terug">${ICON_BACK15}</button>
      <button class="vl-p-play" data-p="toggle" aria-label="Afspelen">${ICON_PLAY}</button>
      <button class="mini" data-p="next" aria-label="Volgende">${ICON_NEXT}</button></div>`;
  document.body.appendChild(bar);
  const seek = bar.querySelector('.vl-p-seek'), times = bar.querySelectorAll('.vl-p-time span');
  let seeking = false, lastSave = 0;

  const bookOf = id => ctx.getBooks().find(b => b.id === id);
  // Een link die al klaarligt (vooruit opgehaald of op de telefoon bewaard). Zo kan het volgende stukje meteen
  // starten als het vorige afloopt, ook met vergrendeld scherm: daar pauzeert iOS de pagina zodra het geluid stopt,
  // dus op een netwerkverzoek wachten lukt dan niet meer.
  const klaarUrl = p => { const u = urls.get(p); return u && u.exp > Date.now() + 60e3 ? u.url : null; };
  async function play(spot, t = 0) {
    const b = bookOf(spot.bookId), p = b?.parts?.[spot.part];
    if (!p) { stop(); return; }
    cur = { ...spot };
    const start = src => {
      if (t > 0) audio.addEventListener('loadedmetadata', () => { try { audio.currentTime = Math.min(t, (audio.duration || t + 1) - 1); } catch {} }, { once: true });
      audio.src = src;
      return audio.play().catch(e => { if (e.name !== 'AbortError') toast('Tik nog een keer op afspelen'); });
    };
    const klaar = klaarUrl(p.path);
    if (klaar) start(klaar);
    const get = await signed([p.path, b.cover].filter(Boolean), 6 * 3600);
    if (!klaar) {
      const src = get(p.path);
      if (!src) { toast(navigator.onLine === false ? 'Geen internet. Bewaar het boek op de telefoon om offline te luisteren.' : 'Opname laden mislukt'); return; }
      await start(src);
    }
    showBar(b, p, get(b.cover));
    if (story) openStory(b);
    setPlace({ bookId: cur.bookId, part: cur.part, t });
    render();
    haalVolgendeOp();
  }
  // Haal de link van het volgende stukje alvast op terwijl dit stukje speelt.
  async function haalVolgendeOp() {
    if (!cur) return;
    const n = nextSpot(vrij(), cur.bookId, cur.part, through()), b = n && bookOf(n.bookId), p = b?.parts?.[n.part];
    if (p) await signed([p.path, b.cover].filter(Boolean), 6 * 3600).catch(() => {});
  }
  function showBar(b, p, coverUrl) {
    bar.hidden = false; document.body.classList.add('vl-playing');
    bar.querySelector('.vl-p-cover').innerHTML = coverUrl ? `<img alt="" src="${esc(coverUrl)}">` : ICON_BOOK;
    bar.querySelector('.vl-p-txt b').textContent = b.title;
    const n = b.parts.length;
    bar.querySelector('.vl-p-txt small').textContent = [n > 1 ? `Stukje ${cur.part + 1} van ${n}` : '', p.name && p.name !== b.title ? p.name : '', b.reader && 'door ' + b.reader].filter(Boolean).join(' · ');
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({ title: n > 1 ? `${b.title} (${cur.part + 1}/${n})` : b.title, artist: b.reader ? 'Voorgelezen door ' + b.reader : 'Voorlezen', album: 'Voorlezen',
          artwork: coverUrl ? [{ src: coverUrl, sizes: '512x512', type: 'image/jpeg' }] : [] });
      } catch {}
    }
  }
  function stop() {
    audio.pause(); audio.removeAttribute('src'); audio.load();
    cur = null; bar.hidden = true; document.body.classList.remove('vl-playing'); render(); syncStory(true);
  }
  const books4queue = () => books().filter(b => (b.parts || []).length);
  const queue = () => books4queue().filter(b => !opSlot(b));
  function next(auto) {
    if (!cur) return;
    const n = nextSpot(vrij(), cur.bookId, cur.part, auto ? through() : true);
    if (n) play(n);
    else if (auto) { setPlace(null); toast(through() ? 'Alle boeken zijn uit. Slaap lekker!' : 'Het boek is uit. Slaap lekker!'); stop(); }
    else toast('Dit was het laatste stukje');
  }
  function prev() {
    if (!cur) return;
    if (audio.currentTime > 5) { audio.currentTime = 0; return; }
    const p = prevSpot(vrij(), cur.bookId, cur.part);
    if (p) play(p); else audio.currentTime = 0;
  }
  function toggle() { if (!cur) return; if (audio.paused) audio.play().catch(() => {}); else audio.pause(); }
  function syncPlay() {
    const b = bar.querySelector('.vl-p-play');
    b.innerHTML = audio.paused ? ICON_PLAY : ICON_PAUSE; b.setAttribute('aria-label', audio.paused ? 'Afspelen' : 'Pauze');
    root.querySelectorAll('.vl-book, .vl-tonight').forEach(el => { const i = el.querySelector('.vl-playicon'); if (i) i.innerHTML = cur && el.dataset.id === cur.bookId && !audio.paused ? ICON_PAUSE : ICON_PLAY; });
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = cur ? (audio.paused ? 'paused' : 'playing') : 'none';
    syncStory();
  }
  audio.addEventListener('play', syncPlay);
  audio.addEventListener('pause', () => { syncPlay(); if (cur) setPlace({ ...cur, t: audio.currentTime }); });
  audio.addEventListener('ended', () => { if (isLastPart() && bookOf(cur.bookId)?.series) setHeard(cur.bookId, true); next(true); });
  audio.addEventListener('timeupdate', () => {
    const d = audio.duration;
    if (!seeking && Number.isFinite(d) && d > 0) { seek.max = Math.round(d); seek.value = Math.round(audio.currentTime); }
    times[0].textContent = clock(audio.currentTime); times[1].textContent = Number.isFinite(d) ? clock(d) : '';
    if (cur && Date.now() - lastSave > 4000) { lastSave = Date.now(); setPlace({ ...cur, t: audio.currentTime }); }
    // Bijna aan het eind van het laatste stukje telt ook als geluisterd (bijvoorbeeld als iemand op stop drukt bij het slotzinnetje)
    if (cur && Number.isFinite(d) && d - audio.currentTime < 8 && isLastPart() && !heard.has(cur.bookId) && bookOf(cur.bookId)?.series) setHeard(cur.bookId, true);
    syncStory();
  });
  seek.addEventListener('input', () => { seeking = true; times[0].textContent = clock(seek.value); });
  seek.addEventListener('change', () => { audio.currentTime = Number(seek.value); seeking = false; });
  bar.addEventListener('click', e => {
    const b = e.target.closest('[data-p]'); if (!b) return;
    const a = b.dataset.p;
    if (a === 'toggle') toggle();
    if (a === 'next') next(false);
    if (a === 'prev') prev();
    if (a === 'back') audio.currentTime = Math.max(0, audio.currentTime - 15);
    if (a === 'close') { if (cur) setPlace({ ...cur, t: audio.currentTime }); stop(); }
  });
  if ('mediaSession' in navigator) {
    const h = { play: () => audio.play(), pause: () => audio.pause(), previoustrack: prev, nexttrack: () => next(false),
      seekbackward: () => { audio.currentTime = Math.max(0, audio.currentTime - 15); }, seekforward: () => { audio.currentTime += 15; } };
    for (const [k, f] of Object.entries(h)) { try { navigator.mediaSession.setActionHandler(k, f); } catch {} }
  }

  function playBook(b) {
    if (!(b.parts || []).length) { openBook(b); return; }
    if (cur && cur.bookId === b.id) { toggle(); return; }
    const pl = getPlace();
    if (pl && pl.bookId === b.id && b.parts[pl.part]) play({ bookId: b.id, part: pl.part }, pl.t > 3 ? pl.t - 2 : 0);
    else play({ bookId: b.id, part: 0 });
  }

  // ---------- Verhaalpagina: groot plaatje dat meewisselt en de tekst die meeloopt ----------
  let story = null;   // { id, el, i (huidige alinea), pad (huidig plaatje) }
  function openStory(b) {
    if (!b) return;
    if (story && story.id === b.id) { syncStory(true); return; }
    const v = verhaalVan(b), ov = story?.el || document.createElement('div');
    if (!story) {
      ov.className = 'vl-story'; ov.setAttribute('role', 'dialog');
      document.body.appendChild(ov); document.body.classList.add('vl-story-open');
      ov.addEventListener('click', storyClick);
    }
    ov.setAttribute('aria-label', b.title);
    story = { id: b.id, el: ov, i: -1, pad: null };
    const all = rij(b), nr = all.findIndex(x => x.id === b.id), volg = all[nr + 1] && !opSlot(all[nr + 1]) ? all[nr + 1] : null;
    ov.innerHTML = `<div class="vl-st-wrap">
      <header class="vl-st-head"><button class="vl-st-x" data-v="close" aria-label="Terug naar de boekenplank">${ICON_X}</button>
        <div><b>${esc(b.title)}</b><small>${[b.series && nr >= 0 ? `Verhaal ${nr + 1} van ${all.length}` : '', b.reader && 'Voorgelezen door ' + b.reader].filter(Boolean).map(esc).join(' · ')}</small></div></header>
      <div class="vl-st-pic"><img alt="" class="a"><img alt="" class="b"></div>
      <div class="vl-st-ctrl">
        <input type="range" class="vl-st-seek" min="0" max="100" step="1" value="0" aria-label="Positie in het verhaal">
        <div class="vl-st-btns"><button class="mini" data-v="back" aria-label="15 seconden terug">${ICON_BACK15}</button>
          <button class="vl-st-play" data-v="toggle" aria-label="Afspelen">${ICON_PLAY}</button>
          <button class="mini" data-v="next" aria-label="Volgende verhaal"${volg ? '' : ' disabled'}>${ICON_NEXT}</button></div>
      </div>
      <div class="vl-st-text">${v ? v.alineas.map((a, k) => `<p data-k="${k}"${k === 0 ? ' class="titel"' : ''}>${esc(a)}</p>`).join('')
        : `<p class="mut vl-st-geen">Bij dit boek staat nog geen tekst. Luister maar lekker!</p>`}
        ${volg ? `<button class="vl-st-volg" data-v="volg"><span>Volgende verhaal</span><b>${esc(volg.title)}</b><i>${ICON_PLAY}</i></button>` : ''}</div>
    </div>`;
    const seekEl = ov.querySelector('.vl-st-seek');
    seekEl.addEventListener('input', () => { story && (story.seeking = true); });
    seekEl.addEventListener('change', () => { if (cur && cur.bookId === b.id) audio.currentTime = Number(seekEl.value); if (story) story.seeking = false; });
    // Alle plaatjes van dit verhaal alvast ophalen, dan wisselen ze zonder wachten
    const paden = [...new Set([b.cover, ...(v?.plaatjes || []).map(x => x.pad)].filter(Boolean))];
    signed(paden, 6 * 3600).then(() => { (v?.plaatjes || []).forEach(x => { const u = klaarUrl(x.pad); if (u) { const im = new Image(); im.src = u; } }); syncStory(true); });
    syncStory(true);
  }
  // De rij waar een boek in staat: de verhalen van dezelfde reeks, of anders de boeken op de plank
  const rij = b => books4queue().filter(x => (x.series || '') === (b.series || ''));
  function closeStory() {
    if (!story) return;
    story.el.remove(); story = null; document.body.classList.remove('vl-story-open');
  }
  // Tijd per alinea van het boek dat nu open staat (alleen voor het eerste stukje; een verhaal is één opname)
  function storyTimes(b, v) {
    const d = cur && cur.bookId === b.id && Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : Number(b.parts?.[0]?.dur) || 0;
    return alineaTijden(v, d);
  }
  function syncStory(force) {
    if (!story) return;
    const b = bookOf(story.id); if (!b) return;
    const el = story.el, v = verhaalVan(b), mine = cur && cur.bookId === b.id && cur.part === 0;
    const pb = el.querySelector('.vl-st-play');
    if (pb) { const on = cur && cur.bookId === b.id && !audio.paused; pb.innerHTML = on ? ICON_PAUSE : ICON_PLAY; pb.setAttribute('aria-label', on ? 'Pauze' : 'Afspelen'); }
    const d = audio.duration, sk = el.querySelector('.vl-st-seek');
    if (sk && mine && !story.seeking && Number.isFinite(d) && d > 0) { sk.max = Math.round(d); sk.value = Math.round(audio.currentTime); }
    let i = 0;
    if (v && mine) i = alineaOp(storyTimes(b, v), audio.currentTime);
    else if (v && !(cur && cur.bookId === b.id)) i = 0;
    else if (v) i = v.alineas.length - 1;
    if (v && (force || i !== story.i)) {
      story.i = i;
      el.querySelectorAll('.vl-st-text p[data-k]').forEach(p => { const k = Number(p.dataset.k); p.classList.toggle('nu', k === i); p.classList.toggle('al', k < i); });
      const nu = el.querySelector(`.vl-st-text p[data-k="${i}"]`);
      if (nu && (mine || force)) nu.scrollIntoView({ block: 'center', behavior: force ? 'auto' : 'smooth' });
    }
    const pad = (v && plaatjeBij(v, Math.max(0, i))) || b.cover;
    if (pad && (force || pad !== story.pad)) {
      const u = klaarUrl(pad); if (!u) return;
      story.pad = pad;
      const pic = el.querySelector('.vl-st-pic'), [a, c] = pic.querySelectorAll('img'), voor = pic.classList.contains('toonb') ? c : a, achter = voor === a ? c : a;
      if (voor.getAttribute('src') === u) return;
      achter.onload = () => { pic.classList.toggle('toonb', achter === c); };
      achter.src = u;
      if (achter.complete && achter.naturalWidth) achter.onload();
      if ('mediaSession' in navigator && mine && navigator.mediaSession.metadata) { try { navigator.mediaSession.metadata.artwork = [{ src: u, sizes: '1024x576', type: 'image/webp' }]; } catch {} }
    }
  }
  function storyClick(e) {
    const b = story && bookOf(story.id); if (!b) return;
    const t = e.target.closest('[data-v]'), p = e.target.closest('.vl-st-text p[data-k]');
    if (p && verhaalVan(b)) {
      // Tik op een alinea: het verhaal springt daarheen
      const k = Number(p.dataset.k), tijden = storyTimes(b, verhaalVan(b));
      if (!(cur && cur.bookId === b.id && cur.part === 0)) play({ bookId: b.id, part: 0 }, tijden[k]); else { audio.currentTime = tijden[k] + 0.05; if (audio.paused) toggle(); }
      return;
    }
    if (!t) return;
    const a = t.dataset.v;
    if (a === 'close') closeStory();
    if (a === 'toggle') { if (cur && cur.bookId === b.id) toggle(); else playBook(b); }
    if (a === 'back' && cur && cur.bookId === b.id) audio.currentTime = Math.max(0, audio.currentTime - 15);
    if (a === 'next' || a === 'volg') {
      const all = rij(b), volg = all[all.findIndex(x => x.id === b.id) + 1];
      if (volg && !opSlot(volg)) play({ bookId: volg.id, part: 0 });
    }
  }

  // ---------- Bewaren op deze telefoon ----------
  async function keep(b, quiet) {
    const paths = bestanden(b).filter(p => !local.has(p));
    let n = 0;
    for (const p of paths) {
      if (!quiet) toast(`${b.title}: bewaren ${++n} van ${paths.length}…`);
      const { data, error } = await sb.storage.from(BUCKET).createSignedUrl(p, 600);
      if (error || !data?.signedUrl) { toast('Bewaren mislukt. Is er internet?'); return false; }
      try {
        const r = await fetch(data.signedUrl); if (!r.ok) throw new Error(r.status);
        await idbPut(p, await r.blob()); local.add(p);
      } catch { toast('Bewaren mislukt: ' + (navigator.storage ? 'is er genoeg ruimte en internet?' : 'geen opslag')); return false; }
    }
    return true;
  }
  async function unkeep(b) {
    for (const p of bestanden(b)) {
      await idbDel(p).catch(() => {}); local.delete(p);
      const u = urls.get(p); if (u?.exp === Infinity) { URL.revokeObjectURL(u.url); urls.delete(p); }
    }
  }
  const forget = async paths => { for (const p of paths.filter(Boolean)) { await idbDel(p).catch(() => {}); local.delete(p); urls.delete(p); } };

  // ---------- Boek toevoegen of wijzigen (titel, voorlezer, kaft) ----------
  async function uploadFile(path, blob, type) {
    if (blob.size > MAX_MB * 1024 * 1024) { toast(`Het bestand is te groot (max. ${MAX_MB} MB). Neem het op in kortere stukjes.`); return false; }
    const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: type });
    if (error) { toast('Opslaan mislukt: ' + error.message); return false; }
    return true;
  }
  function editBook(b = {}, after) {
    const newId = crypto.randomUUID(), readers = [...new Set(ctx.getBooks().map(x => x.reader).filter(Boolean).concat(['Papa', 'Mama']))];
    ctx.openDialog({
      title: b.id ? 'Boek wijzigen' : 'Nieuw voorleesboek',
      fields: [
        ...(b.id ? [] : [{ name: 'audio', label: '1. Het ingesproken boek (geluidsbestand, bijv. uit Dictafoon). Liever in de app opnemen? Laat dit leeg, dat kan na het opslaan.', type: 'file', accept: 'audio/*,.m4a,.mp3,.aac,.wav' }]),
        { name: 'title', label: b.id ? 'Titel van het boek' : '2. Titel van het boek', value: b.title, required: true },
        { name: 'reader', label: 'Wie leest voor?', value: b.reader, list: readers },
        { name: 'cover', label: b.cover ? 'Nieuwe foto van de kaft (optioneel)' : '3. Foto van de kaft', type: 'file', accept: 'image/*' }
      ],
      onSave: async v => {
        if (!v.title) { toast('Vul de titel in'); return false; }
        const id = b.id || newId, data = { title: v.title.slice(0, 120), reader: v.reader.slice(0, 60) };
        let added = null;
        if (v.cover) {
          toast('Kaft opslaan…');
          const blob = await shrink(v.cover), path = `${id}/kaft-${crypto.randomUUID()}.jpg`;
          if (!await uploadFile(path, blob, blob.type || 'image/jpeg')) return false;
          data.cover = added = path;
        }
        if (!b.id) data.position = Math.min(0, ...ctx.getBooks().map(x => x.position || 0)) - 1;   // nieuw boek vooraan op de plank
        const ok = await run(b.id ? sb.from('read_books').update(data).eq('id', b.id) : sb.from('read_books').insert({ id, ...data }), b.id ? 'Opgeslagen' : 'Boek toegevoegd');
        if (!ok) { if (added) await sb.storage.from(BUCKET).remove([added]); return false; }
        if (added && b.cover) { const was = local.has(b.cover); await sb.storage.from(BUCKET).remove([b.cover]); await forget([b.cover]); if (was) { await idbPut(added, await shrink(v.cover)).catch(() => {}); local.add(added); } }
        await ctx.load('read_books'); render();
        if (!b.id && v.audio) await addAudio(bookOf(id), v.audio, String(v.audio.name || '').replace(/\.[a-z0-9]+$/i, '').slice(0, 80) || 'Stukje 1');
        if (!b.id) setTimeout(() => openBook(bookOf(id)), 50);
        else after?.();
        return true;
      },
      onDelete: b.id ? async () => {
        const paths = bestanden(b);
        if (cur && cur.bookId === b.id) stop();
        if (await run(sb.from('read_books').delete().eq('id', b.id), 'Boek verwijderd') && paths.length) { await sb.storage.from(BUCKET).remove(paths); await forget(paths); }
        document.querySelector('.vl-sheet')?.remove();
        await ctx.load('read_books'); render();
      } : null
    });
  }

  // ---------- Venster van een boek: stukjes, opnemen, volgorde ----------
  async function saveParts(b, parts, msg) {
    const ok = await run(sb.from('read_books').update({ parts }).eq('id', b.id), msg);
    if (ok) { await ctx.load('read_books'); render(); }
    return ok;
  }
  async function addAudio(b, blob, name, dur) {
    const at = audioType(blob);
    if (!at) { toast('Dit soort geluidsbestand kan de iPhone niet afspelen. Kies een opname uit Dictafoon (.m4a) of mp3.'); return false; }
    const path = `${b.id}/${crypto.randomUUID()}.${at.ext}`;
    toast('Opname opslaan…');
    if (!await uploadFile(path, blob, at.type)) return false;
    const fresh = bookOf(b.id) || b, wasLocal = onPhone(fresh);
    const parts = [...(fresh.parts || []), { path, name: name || `Stukje ${(fresh.parts || []).length + 1}`, dur: dur || await durationOf(blob) }];
    if (!await saveParts(fresh, parts, 'Opname bewaard')) { await sb.storage.from(BUCKET).remove([path]); return false; }
    if (wasLocal) { await idbPut(path, blob).catch(() => {}); local.add(path); }   // stond het boek al op de telefoon, dan dit stukje ook
    return true;
  }

  function openBook(b) {
    if (!b) return;
    document.querySelector('.vl-sheet')?.remove();
    const ov = document.createElement('div');
    ov.className = 'vl-sheet'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', b.title);
    document.body.appendChild(ov);
    const draw = () => {
      const bk = bookOf(b.id) || b, parts = bk.parts || [], all = books(), i = all.findIndex(x => x.id === bk.id);
      ov.innerHTML = `<div class="vl-s-card">
        <div class="vl-s-head"><span class="vl-s-cover">${bk.cover ? `<img alt="" data-path="${esc(bk.cover)}">` : ICON_BOOK}</span>
          <div><h2>${esc(bk.title)}</h2><small class="mut">${[bk.reader && 'Voorgelezen door ' + bk.reader, total(parts)].filter(Boolean).map(esc).join(' · ') || 'Nog niets ingesproken'}</small></div>
          <button class="mini" data-s="close" aria-label="Sluiten">${ICON_X}</button></div>
        <div class="vl-rec" id="vlRec">
          <button class="btn vl-recbtn" data-s="rec"><i class="vl-dot"></i>Opnemen${parts.length ? ' (stukje ' + (parts.length + 1) + ')' : ''}</button>
          <label class="btn vl-filebtn">Geluidsbestand kiezen<input type="file" accept="audio/*,.m4a,.mp3,.aac,.wav" hidden data-s="file"></label>
        </div>
        <p class="mut vl-tip">Tip: neem per hoofdstuk een stukje op. Laat het scherm aan tijdens het opnemen; op slot zetten stopt de opname. Een lange opname kan ook met de app Dictafoon, kies hem daarna met "Geluidsbestand kiezen".</p>
        <h3 class="vl-s-h">${parts.length ? 'Opnames' : ''}</h3>
        <ol class="vl-parts">${parts.map((p, k) => `<li data-k="${k}">
          <button class="mini vl-pplay" data-s="play" aria-label="Afspelen: ${esc(p.name)}">${cur && cur.bookId === bk.id && cur.part === k && !audio.paused ? ICON_PAUSE : ICON_PLAY}</button>
          <button class="vl-pname" data-s="rename"><b>${esc(p.name || 'Stukje ' + (k + 1))}</b><small>${p.dur ? clock(p.dur) : ''}</small></button>
          <button class="mini" data-s="up" aria-label="Eerder"${k === 0 ? ' disabled' : ''}>${ICON_UP}</button>
          <button class="mini" data-s="down" aria-label="Later"${k === parts.length - 1 ? ' disabled' : ''}>${ICON_DOWN}</button>
          <button class="mini vl-del" data-s="del" aria-label="Verwijder: ${esc(p.name)}">${ICON_TRASH}</button></li>`).join('')}</ol>
        ${parts.length ? `<div class="vl-keep">${onPhone(bk)
          ? '<span class="vl-local">✓ Staat op deze telefoon, ook zonder internet te beluisteren</span><button class="btn" data-s="unkeep">Van telefoon halen</button>'
          : '<button class="btn primary" data-s="keep">📥 Bewaar op deze telefoon</button><small class="mut">Dan kunnen de kinderen ook zonder internet luisteren.</small>'}</div>` : ''}
        <div class="vl-s-foot">
          <button class="btn" data-s="edit">Titel, voorlezer of kaft</button>
          ${verhaalVan(bk) ? '<button class="btn" data-s="story">📖 Verhaal met plaatjes</button>' : ''}
          <span class="vl-shelfmove"><button class="mini" data-s="sup" aria-label="Eerder op de plank"${i <= 0 ? ' disabled' : ''}>${ICON_UP}</button><small>Plek op de plank</small><button class="mini" data-s="sdown" aria-label="Later op de plank"${i >= all.length - 1 ? ' disabled' : ''}>${ICON_DOWN}</button></span>
        </div></div>`;
      covers(ov);
    };
    draw();
    ov._draw = draw;
    ov.addEventListener('change', async e => {
      const inp = e.target.closest('[data-s=file]'); if (!inp || !inp.files[0]) return;
      const f = inp.files[0]; inp.value = '';
      const bk = bookOf(b.id) || b;
      if (await addAudio(bk, f, String(f.name || '').replace(/\.[a-z0-9]+$/i, '').slice(0, 80))) draw();
    });
    ov.addEventListener('click', async e => {
      if (e.target === ov) { if (!rec) ov.remove(); return; }
      const el = e.target.closest('[data-s]'); if (!el || el.disabled) return;
      const s = el.dataset.s, bk = bookOf(b.id) || b, parts = [...(bk.parts || [])], k = Number(el.closest('li')?.dataset.k);
      if (s === 'close') { if (rec) { toast('Stop eerst de opname'); return; } ov.remove(); }
      if (s === 'keep') { el.disabled = true; el.innerHTML = '<span class="hourglass" aria-hidden="true">⏳</span> Bewaren…'; if (await keep(bk)) toast('Staat op deze telefoon'); render(); draw(); }
      if (s === 'unkeep') { await unkeep(bk); toast('Van deze telefoon gehaald'); render(); draw(); }
      if (s === 'rec') startRec(bk, ov.querySelector('#vlRec'), draw);
      if (s === 'edit') editBook(bk, draw);
      if (s === 'story') { ov.remove(); openStory(bk); }
      if (s === 'play') {
        if (cur && cur.bookId === bk.id && cur.part === k) toggle(); else await play({ bookId: bk.id, part: k });
        setTimeout(draw, 300);
      }
      if (s === 'up' || s === 'down') {
        const j = s === 'up' ? k - 1 : k + 1;
        [parts[k], parts[j]] = [parts[j], parts[k]];
        if (cur && cur.bookId === bk.id) cur.part = cur.part === k ? j : cur.part === j ? k : cur.part;
        if (await saveParts(bk, parts)) draw();
      }
      if (s === 'rename') {
        const p = parts[k];
        ctx.openDialog({ title: 'Naam van dit stukje', fields: [{ name: 'name', label: 'Bijvoorbeeld "Hoofdstuk 1: De draak"', value: p.name }],
          onSave: async v => { parts[k] = { ...p, name: v.name.slice(0, 80) || 'Stukje ' + (k + 1) }; const ok = await saveParts(bk, parts, 'Opgeslagen'); if (ok) draw(); return ok; } });
      }
      if (s === 'del') {
        if (!el.dataset.sure) { el.dataset.sure = 1; el.classList.add('sure'); el.setAttribute('aria-label', 'Zeker? Tik nog een keer'); toast('Tik nog een keer op het prullenbakje om dit stukje te verwijderen'); setTimeout(() => { delete el.dataset.sure; el.classList.remove('sure'); }, 3000); return; }
        const [gone] = parts.splice(k, 1);
        if (cur && cur.bookId === bk.id) { if (cur.part === k) stop(); else if (cur.part > k) cur.part--; }
        if (await saveParts(bk, parts, 'Stukje verwijderd')) { await sb.storage.from(BUCKET).remove([gone.path]); await forget([gone.path]); draw(); }
      }
      if (s === 'sup' || s === 'sdown') {
        const all = books(), i = all.findIndex(x => x.id === bk.id), j = s === 'sup' ? i - 1 : i + 1;
        if (j < 0 || j >= all.length) return;
        [all[i], all[j]] = [all[j], all[i]];
        // Alle posities opnieuw nummeren, dan klopt de volgorde altijd
        const ups = all.map((x, n) => ({ x, n })).filter(({ x, n }) => x.position !== n);
        ups.forEach(({ x, n }) => { x.position = n; });
        await Promise.all(ups.map(({ x, n }) => sb.from('read_books').update({ position: n }).eq('id', x.id)));
        await ctx.load('read_books'); render(); draw();
      }
    });
  }

  // ---------- Opnemen ----------
  let rec = null;
  function pickMime() {
    if (typeof MediaRecorder === 'undefined') return null;
    for (const m of ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/aac', 'audio/webm;codecs=opus', 'audio/webm']) { try { if (MediaRecorder.isTypeSupported(m)) return m; } catch {} }
    return '';
  }
  async function startRec(b, box, redraw) {
    const mime = pickMime();
    if (mime === null || !navigator.mediaDevices?.getUserMedia) { toast('Opnemen kan hier niet. Gebruik Dictafoon en kies daarna het geluidsbestand.'); return; }
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } }); }
    catch { toast('Geen toegang tot de microfoon. Zet die aan via Instellingen › Safari › Microfoon.'); return; }
    if (cur && !audio.paused) audio.pause();
    const mr = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 64000 });
    const chunks = [];
    let secs = 0, tick = null, lock = null;
    rec = { mr, stream };
    try { lock = await navigator.wakeLock?.request('screen'); } catch {}
    mr.ondataavailable = e => { if (e.data?.size) chunks.push(e.data); };
    mr.onstop = async () => {
      clearInterval(tick); stream.getTracks().forEach(t => t.stop()); try { await lock?.release(); } catch {}
      rec = null;
      const blob = new Blob(chunks, { type: (mr.mimeType || mime || 'audio/mp4').split(';')[0] });
      if (!blob.size || secs < 1) { toast('Er is niets opgenomen'); redraw(); return; }
      reviewRec(b, box, blob, secs, redraw);
    };
    const ui = () => {
      box.innerHTML = `<div class="vl-recording"><i class="vl-dot live"></i><b class="vl-rtime">${clock(secs)}</b><span>${mr.state === 'paused' ? 'Gepauzeerd' : 'Bezig met opnemen…'}</span></div>
        <div class="vl-recbtns"><button class="btn" data-r="pause">${mr.state === 'paused' ? 'Verder' : 'Pauze'}</button><button class="btn primary" data-r="stop">Klaar</button></div>`;
    };
    box.onclick = e => {
      const r = e.target.closest('[data-r]'); if (!r) return;
      if (r.dataset.r === 'pause') { if (mr.state === 'recording') mr.pause(); else if (mr.state === 'paused') mr.resume(); ui(); }
      if (r.dataset.r === 'stop' && mr.state !== 'inactive') mr.stop();
    };
    mr.start(1000);
    ui();
    tick = setInterval(() => { if (mr.state === 'recording') { secs++; const t = box.querySelector('.vl-rtime'); if (t) t.textContent = clock(secs); } }, 1000);
  }
  function reviewRec(b, box, blob, secs, redraw) {
    const url = URL.createObjectURL(blob), n = ((bookOf(b.id) || b).parts || []).length + 1;
    box.onclick = null;
    box.innerHTML = `<div class="vl-review"><p><b>Opname van ${clock(secs)}</b> · luister even terug</p>
      <audio controls src="${url}"></audio>
      <label>Naam van dit stukje<input type="text" id="vlName" value="${esc('Stukje ' + n)}" autocomplete="off"></label>
      <div class="vl-recbtns"><button class="btn" data-r="drop">Weggooien</button><button class="btn primary" data-r="keep">Bewaren</button></div></div>`;
    box.onclick = async e => {
      const r = e.target.closest('[data-r]'); if (!r || r.disabled) return;
      if (r.dataset.r === 'drop') {
        if (!r.dataset.sure) { r.dataset.sure = 1; r.classList.add('sure'); r.textContent = 'Zeker? Tik nog een keer'; return; }
        URL.revokeObjectURL(url); box.onclick = null; redraw(); return;
      }
      r.disabled = true; r.innerHTML = '<span class="hourglass" aria-hidden="true">⏳</span> Opslaan…';
      const ok = await addAudio(bookOf(b.id) || b, blob, box.querySelector('#vlName').value.trim().slice(0, 80), secs);
      if (ok) { URL.revokeObjectURL(url); box.onclick = null; redraw(); }
      else { r.disabled = false; r.textContent = 'Nog een keer proberen'; }
    };
  }

  // ---------- Kliks op de plank ----------
  root.addEventListener('click', e => {
    const el = e.target.closest('[data-act]'); if (!el) return;
    const a = el.dataset.act;
    if (a === 'new') { if (ctx.isMissing()) { toast('De database is nog niet klaar voor voorlezen'); return; } editBook(); return; }
    if (a === 'keepall') {
      const todo = books().filter(b => (b.parts || []).length && !onPhone(b));
      if (!todo.length) { toast(books().length ? 'Alles staat al op dit toestel' : 'Er is nog niets ingesproken'); return; }
      el.disabled = true; el.innerHTML = '<span class="hourglass" aria-hidden="true">⏳</span> Bewaren…';
      (async () => { let ok = true; for (const b of todo) if (!(ok = await keep(b))) break; if (ok) toast('Alle boeken staan op dit toestel'); el.disabled = false; el.textContent = '📥 Alle boeken op dit toestel bewaren'; render(); })();
      return;
    }
    if (a === 'all') {
      const q = queue(); if (!q.length) { toast('Er is nog niets ingesproken'); return; }
      if (cur) { toggle(); return; }
      const pl = getPlace(); const b = pl && bookOf(pl.bookId);
      const go = b && b.parts?.[pl.part] && !opSlot(b) ? b : q[0];
      if (go === b) play({ bookId: b.id, part: pl.part }, pl.t > 3 ? pl.t - 2 : 0); else play({ bookId: go.id, part: 0 });
      if (kid || verhaalVan(go)) openStory(go);
      return;
    }
    if (a === 'extra') { extraVrij(el.dataset.s); return; }
    if (a === 'restart') { setHeard(books().filter(b => b.series === el.dataset.s).map(b => b.id), false); toast('De verhalen beginnen weer bij 1'); return; }
    const b = bookOf(el.closest('[data-id]')?.dataset.id); if (!b) return;
    if (a === 'dicht') { const n = nachtjes(b); toast(n === 1 ? 'Dit verhaal komt morgen!' : `Dit verhaal komt over ${n} nachtjes`); return; }
    if (a === 'heard') { setHeard(b.id, !heard.has(b.id)); return; }
    if ((a === 'play' || (a === 'open' && kid)) && opSlot(b)) { toast('Dit verhaal komt later!'); return; }
    if (a === 'play' || (a === 'open' && kid)) {
      // Met een verhaal (of op de kinderpagina) opent de verhaalpagina; daar loopt het geluid gewoon door
      if ((kid || verhaalVan(b)) && (b.parts || []).length) { if (!(cur && cur.bookId === b.id)) playBook(b); else if (audio.paused) toggle(); openStory(b); }
      else playBook(b);
    }
    if (a === 'open' && !kid) openBook(b);
  });

  loadHeard();
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && story) closeStory(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') loadHeard(); });
  return { render, refresh: () => { document.querySelector('.vl-sheet')?._draw?.(); } };
}
