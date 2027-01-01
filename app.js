import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import * as gedeeld from 'https://familie.vandokkumburg.com/sessie.js';
import { mountZoeken } from './zoeken.js';
import { mountTaken, dueCount } from './taken.js';
import { mountKijken } from './kijken.js';
import { mountDagvragen } from './dagvragen.js';
import { mountLasten } from './lasten.js';
import { mountCoouder } from './coouder.js';
import { mountFinancieel } from './financieel.js';
import { mountWeer } from './weer.js';
import { mountKlussen } from './klussen.js';
import { mountUitjes } from './uitjes.js';
import { mountBonnetjes } from './bonnetjes.js';
import { mountDocumenten } from './documenten.js';
import { mountRegelbord, samenvatting } from './regelbord.js';
import { mountDagstart, planLabel, planClass, volgorde, projecten, vandaag, morgen } from './dagstart.js';
import { familyMembers } from './financieel.js';
import { registerSW, pushState, enablePush, disablePush, testPush } from './push.js';
import { bereikbaar, bekendeGebruiker, bewaar, lees, netwerkFout } from './offline.js';

// ---------- Helpers ----------
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ICON_CHECK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const ICON_X = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const ICON_EDIT = '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>';
const ICON_UP = '<svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>';
const ICON_DOWN = '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>';
const ICON_WA = '<svg viewBox="0 0 24 24"><path d="M4 20l1.3-4A8 8 0 1 1 8.4 19z"/><path d="M9 8.5c0 3 2.5 6.5 6.5 6.5l1-1.6-2-1-1 .9c-1-.4-2-1.4-2.4-2.4l.9-1-1-2z"/></svg>';
const ICON_PIN = '<svg viewBox="0 0 24 24"><path d="M9 3h6l-1 6 4 4H6l4-4zM12 13v8"/></svg>';
const ICON_PHONE = '<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1"/></svg>';
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600); }
function confirmTwice(btn, label, fn) {
  if (btn.dataset.sure) { delete btn.dataset.sure; btn.classList.remove('sure'); btn.textContent = label; fn(); return; }
  btn.dataset.sure = 1; btn.classList.add('sure'); btn.textContent = 'Zeker? Tik nog een keer';
  setTimeout(() => { if (btn.dataset.sure) { delete btn.dataset.sure; btn.classList.remove('sure'); btn.textContent = label; } }, 3000);
}

// ---------- Vaste gegevens ----------
const CONTACT_CATS = ['Spoed', 'Medisch', 'Gemeente & politie', 'School', 'Huis & klussen', 'Familie', 'Overig'];

// ---------- Supabase ----------
if (SUPABASE_URL === 'VUL_IN' || SUPABASE_ANON_KEY === 'VUL_IN') {
  document.body.innerHTML = '<p style="padding:24px;font:16px system-ui">Vul eerst <code>config.js</code> in met de Project URL en de anon key van Supabase.</p>';
  throw new Error('config.js is nog niet ingevuld');
}
// Inloggen gaat via familie.vandokkumburg.com: één inlog voor gezin, games en leren (cookie op .vandokkumburg.com).
// Zonder inlog of zonder het vinkje Gezin stuurt eisToegang() je naar de beginpagina.
const sb = gedeeld.sb;
let tasksMissing = false;
let watchMissing = false;
let dvMissing = false, weerMissing = false;
let jobsMissing = false;
let outingsMissing = false;
let receiptsMissing = false;
let docsMissing = false;
let lastenMissing = false;
let coMissing = false, ovMissing = false;
// Financieel: tabellen fin_*; ontbreekt fin_sources, dan een rustige melding
const FIN = ['fin_sources', 'fin_mortgage', 'fin_snapshots', 'fin_settings', 'fin_todos'];
let finMissing = false;
let dsMissing = false;
let rbMissing = false;
// Takenbord voor de ouders: de tegel verschijnt alleen als je account het bord mag zien (RLS), met de naam uit de database
function regelbordTegel() {
  const info = S.regelbord_info[0], tegel = $('#regelbordTile'); if (!tegel) return;
  tegel.hidden = !info;
  VIEWS.regelbord = info?.title || 'Takenbord';
  $('#regelbordNaam').textContent = VIEWS.regelbord;
  tegel.querySelector('small').textContent = samenvatting(S.regelbord_taken);
  if (current() === 'regelbord') $('#viewTitle').textContent = VIEWS.regelbord;
}
// Terracotta getal bij Taken: zoveel taken zijn aan de beurt of te laat
function taskBadge() {
  // Het getal staat op de knop Taken in de tabbalk én op de tegel Taken
  const n = dueCount(S.tasks);
  for (const b of [$('#taskBadge'), $('#taskBadgeTile')]) if (b) { b.textContent = n; b.hidden = !n; }
}
const S = { notes: [], contacts: [], gift_lists: [], gift_items: [], tasks: [], family_members: [], watch_items: [], watch_prefs: [], dagvraag_prefs: [], weer_prefs: [], receipts: [], documents: [], expenses: [], house_jobs: [], outings: [], fin_sources: [], fin_mortgage: [], fin_snapshots: [], fin_settings: [], fin_todos: [], coouder_dagen: [], coouder_overdracht: [], dagstart_prefs: [], regelbord_info: [], regelbord_taken: [], regelbord_voortgang: [] };
const ORDER = { notes: 'updated_at', contacts: 'name', gift_lists: 'created_at', gift_items: 'created_at', tasks: 'next_due', family_members: 'name', watch_items: 'created_at', watch_prefs: 'owner', dagvraag_prefs: 'owner', weer_prefs: 'owner', receipts: 'warranty_until', documents: 'title', expenses: 'next_date', house_jobs: 'created_at', outings: 'created_at', fin_sources: 'position', fin_mortgage: 'id', fin_snapshots: 'month', fin_settings: 'id', fin_todos: 'created_at', coouder_dagen: 'day', coouder_overdracht: 'created_at', dagstart_prefs: 'owner', regelbord_info: 'id', regelbord_taken: 'created_at', regelbord_voortgang: 'created_at' };

// Offline: zonder internet gestart (of verbinding weg). Dan de laatst bewaarde gegevens van dit toestel.
let offline = false;
function offlineBar() { const b = $('#offlineBar'); if (b) b.hidden = !offline; document.body.classList.toggle('is-offline', offline); }
async function load(t) {
  if (offline) { const c = lees(userId, t); if (c) S[t] = c; if (t === 'tasks') taskBadge(); if (t.startsWith('regelbord_')) regelbordTegel(); return; }
  const { data, error } = await sb.from(t).select('*').order(ORDER[t], { ascending: t !== 'notes' });
  if (error && netwerkFout(error)) { const c = lees(userId, t); if (c) { S[t] = c; if (t === 'tasks') taskBadge(); if (t.startsWith('regelbord_')) regelbordTegel(); } return; }
  // Taken: als de tabel nog niet bestaat, rustig een lege lijst tonen in plaats van een foutmelding
  if (t === 'tasks') tasksMissing = !!error;
  // Kijken: idem
  if (t === 'watch_items') watchMissing = !!error;
  // Dagvragen: zonder tabel werken de vragen gewoon, alleen de melding-instelling niet
  if (t === 'dagvraag_prefs') dvMissing = !!error;
  // Weer: zonder tabel werkt het weer gewoon, alleen het regenseintje niet
  if (t === 'weer_prefs') weerMissing = !!error;
  // Bonnetjes: idem, tot de tabel in Supabase staat
  if (t === 'receipts') receiptsMissing = !!error;
  // Documenten: idem, tot de tabel documents bestaat
  if (t === 'documents') docsMissing = !!error;
  // Vaste lasten: idem, tot de tabel expenses in Supabase staat
  if (t === 'expenses') lastenMissing = !!error;
  // Klussen: idem, tot de tabel house_jobs bestaat
  if (t === 'house_jobs') jobsMissing = !!error;
  // Uitjes: idem, tot de tabel outings bestaat
  if (t === 'outings') outingsMissing = !!error;
  if (t === 'fin_sources') finMissing = !!error;
  // Co-ouderschap: zonder tabel werkt het ritme gewoon, alleen aanpassingen niet
  if (t === 'coouder_dagen') coMissing = !!error;
  if (t === 'coouder_overdracht') ovMissing = !!error;
  // Dagstart: zonder tabel werkt alles, alleen de ochtendmelding niet
  if (t === 'dagstart_prefs') dsMissing = !!error;
  if (t === 'regelbord_taken') rbMissing = !!error;
  if (error) { if (t !== 'tasks' && t !== 'family_members' && !t.startsWith('watch_') && t !== 'dagvraag_prefs' && t !== 'weer_prefs' && t !== 'receipts' && t !== 'documents' && t !== 'expenses' && t !== 'house_jobs' && t !== 'outings' && t !== 'coouder_dagen' && t !== 'coouder_overdracht' && t !== 'dagstart_prefs' && !t.startsWith('regelbord_') && !FIN.includes(t)) toast('Laden mislukt: ' + error.message); return; }
  S[t] = data || [];
  bewaar(userId, t, S[t]);
  if (t.startsWith('regelbord_')) regelbordTegel();
  if (t === 'tasks') taskBadge();
}
async function run(promise, okMsg) {
  if (offline) { toast('Geen internet: wijzigen kan alleen online'); return false; }
  const { error } = await promise;
  if (error) { toast(netwerkFout(error) ? 'Geen internet: wijzigen kan alleen online' : 'Niet gelukt: ' + error.message); return false; }
  if (okMsg) toast(okMsg);
  return true;
}

// ---------- Inloggen ----------
let started = false, recovering = false, userId = null;
$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  $('#loginMsg').textContent = 'Bezig…';
  const { error } = await sb.auth.signInWithPassword({ email: $('#loginEmail').value.trim(), password: $('#loginPass').value });
  $('#loginMsg').textContent = error ? 'Inloggen mislukt. Controleer je e-mail en wachtwoord.' : '';
});
$('#forgot').addEventListener('click', async () => {
  const email = $('#loginEmail').value.trim();
  if (!email) { $('#loginMsg').textContent = 'Vul eerst je e-mailadres in.'; return; }
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
  $('#loginMsg').textContent = error ? 'Versturen mislukt: ' + error.message : 'Check je mail voor een link om een nieuw wachtwoord in te stellen.';
});
$('#newPassForm').addEventListener('submit', async e => {
  e.preventDefault();
  const { error } = await sb.auth.updateUser({ password: $('#newPass').value });
  if (error) { $('#loginMsg').textContent = 'Opslaan mislukt: ' + error.message; return; }
  recovering = false; $('#newPassForm').hidden = true; $('#loginForm').hidden = false;
  const { data } = await sb.auth.getSession(); show(data.session);
});
$('#logout').addEventListener('click', () => gedeeld.uitloggen());

function show(session) {
  if (recovering) return;
  $('#login').hidden = !!session; $('#app').hidden = !session;
  if (session) userId = session.user.id;
  if (session && !started) { started = true; start(); }
}
sb.auth.onAuthStateChange((event, session) => {
  if (event === 'PASSWORD_RECOVERY') {
    recovering = true; $('#app').hidden = true; $('#login').hidden = false;
    $('#loginForm').hidden = true; $('#newPassForm').hidden = false; $('#loginMsg').textContent = 'Kies een nieuw wachtwoord.';
    return;
  }
  if (event === 'SIGNED_OUT') { location.href = gedeeld.PORTAAL; return; }
  if (offline && !session) return;   // offline gestart: geen inlogscherm
  show(session);
});
// Zonder internet: niet bij familie controleren (lukt niet en stuurt je naar een pagina die offline niet laadt),
// maar starten met de laatst bekende gebruiker en de bewaarde gegevens. Komt het internet terug, dan alles opnieuw laden.
bereikbaar(gedeeld.SUPABASE_URL, gedeeld.SUPABASE_KEY).then(ok => {
  if (ok) { gedeeld.eisToegang('gezin').then(() => sb.auth.getSession()).then(({ data }) => show(data.session)); return; }
  const id = bekendeGebruiker('gezin');
  if (!id) { $('#login').hidden = false; $('#loginForm').hidden = true; $('#loginMsg').textContent = 'Geen internet. Open de app één keer met internet, daarna werkt hij ook offline.'; return; }
  offline = true; offlineBar(); show({ user: { id } });
});
window.addEventListener('online', async () => {
  if (!offline || !(await bereikbaar(gedeeld.SUPABASE_URL, gedeeld.SUPABASE_KEY))) return;
  offline = false; offlineBar();
  const { data } = await sb.auth.getSession();
  if (data.session) { userId = data.session.user.id; await Promise.all(Object.keys(S).map(load)); render(); toast('Weer online'); }
  else location.reload();
});

// ---------- Navigatie ----------
const VIEWS = { cadeaus: 'Cadeaus', notities: 'Notities', nummers: 'Belangrijke nummers', taken: 'Terugkerende taken', kijken: 'Kijken', dagvragen: 'Dagvragen', weer: 'Weersvoorspelling', bonnetjes: 'Bonnetjes en garantie', documenten: 'Documenten', lasten: 'Vaste lasten', financieel: 'Financieel', klussen: 'Klussen in huis', uitjes: 'Uitjes in de buurt', coouder: 'Co-ouderschap', regelbord: 'Takenbord', meer: 'Gezin', zoeken: 'Zoeken' };
// Onderdelen die onder de knop Meer staan (de tegels in #view-meer, of een subtegel van Financieel zoals Vaste lasten); dan licht Meer op in de tabbalk
const inMeer = v => v === 'lasten' || !!document.querySelector(`#view-meer a[data-v="${v}"]`);
let lastView = '';
// Menu, Gezond, Sporten, de boodschappenlijst en recepten staan sinds versie 98 in Eten (familie.vandokkumburg.com/eten/).
// Oude links en pushmeldingen (url '/#gezond') gaan daarheen door.
const NAAR_ETEN = { menu: 'menu', gezond: 'gezond', boodschappen: 'boodschappen', recepten: 'recepten', sporten: 'sporten', kettlebell: 'sporten' };
// Uitjes is sinds versie 101 de eigen tegel Uitjeskaart op de familiepagina (map uitjeskaart/ in de familie-repo)
function naarEten() { const h = location.hash.slice(1); if (h in NAAR_ETEN) { location.replace('../eten/#' + NAAR_ETEN[h]); return true; } if (h === 'uitjes') { location.replace('../uitjeskaart/'); return true; }
  // Voorlezen is sinds versie 114 "Luisterboeken beheren" (knop in Beheer op de familiepagina)
  if (h === 'voorlezen') { location.replace('luisteren/#beheer'); return true; } return false; }
naarEten();
window.addEventListener('hashchange', naarEten);
const current = () => (location.hash.slice(1) in VIEWS ? location.hash.slice(1) : 'meer');
function route() {
  const v = current();
  // Financieel opent vanuit een ander scherm altijd op het startscherm met de subtegels
  if (v === 'financieel' && lastView !== 'financieel' && financieel) financieel.reset();
  lastView = v;
  for (const k in VIEWS) $('#view-' + k).hidden = k !== v;
  const tab = document.querySelector(`.tabs a[data-v="${v}"]`) ? v : inMeer(v) ? 'meer' : v;
  document.querySelectorAll('.tabs a').forEach(a => { if (a.dataset.v === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  $('#viewTitle').textContent = VIEWS[v];
  // Terugknop linksboven: elk onderdeel gaat terug naar het Gezin-overzicht (Vaste lasten naar Financieel)
  const back = $('#backBtn'); back.hidden = v === 'meer';
  back.href = v === 'lasten' ? '#financieel' : '#meer';
  back.setAttribute('aria-label', v === 'lasten' ? 'Terug naar Financieel' : 'Terug naar het overzicht van Gezin');
  render(v); window.scrollTo(0, 0);
  if (v === 'zoeken') zoeken.focus();
  // Vanuit Zoeken: na het wisselen van scherm het gezochte item openen of aanwijzen
  if (revealNext && revealNext.view === v) { const r = revealNext; revealNext = null; reveal(r); }
}
window.addEventListener('hashchange', route);

// Niet opnieuw tekenen terwijl iemand in een lijst aan het typen is
let pending = false;
function render(v = current()) {
  const list = $('#view-' + v);
  const a = document.activeElement;
  if (a && list.contains(a) && a.closest('.list') && /INPUT|TEXTAREA/.test(a.tagName)) { pending = true; return; }
  ({ cadeaus: renderGifts, notities: renderNotes, nummers: renderContacts, taken: () => taken.render(), kijken: () => kijken.render(), dagvragen: () => dagvragen.render(), weer: () => weer.render(), bonnetjes: () => bonnetjes.render(), documenten: () => documenten.render(), lasten: () => lasten.render(), financieel: () => financieel.render(), klussen: () => klussen.render(), uitjes: () => uitjes.render(), coouder: () => coouder.render(), regelbord: () => regelbord.render(), zoeken: () => zoeken.render(), meer: () => { weer?.home(); dagstart?.home(); renderPush(); } })[v]();
}
document.addEventListener('focusout', () => setTimeout(() => { if (pending) { pending = false; render(); } }, 50));

// ---------- Start ----------
let dagstart, taken, kijken, dagvragen, weer, bonnetjes, documenten, lasten, financieel, klussen, uitjes, coouder, regelbord, zoeken;
// Volgorde van de tegels op Overzicht: per toestel in localStorage (lijst met data-v), pijltjes zoals bij Cadeaus.
const TILE_KEY = 'gezin-tegels';
function applyTileOrder() {
  const nav = $('#view-meer .tiles'); if (!nav) return;
  let order = []; try { order = JSON.parse(localStorage.getItem(TILE_KEY)) || []; } catch {}
  const tiles = [...nav.querySelectorAll(':scope > .tile')];
  const pos = v => { const i = order.indexOf(v); return i < 0 ? 1e3 + tiles.findIndex(t => t.dataset.v === v) : i; };
  tiles.sort((a, b) => pos(a.dataset.v) - pos(b.dataset.v)).forEach(t => nav.appendChild(t));
}
function saveTileOrder() {
  const nav = $('#view-meer .tiles');
  try { localStorage.setItem(TILE_KEY, JSON.stringify([...nav.querySelectorAll(':scope > .tile')].map(t => t.dataset.v))); } catch {}
}
function tileArrows() {
  const nav = $('#view-meer .tiles'), tiles = [...nav.querySelectorAll(':scope > .tile')];
  nav.querySelectorAll('.tile-move').forEach(b => b.remove());
  if (!nav.classList.contains('ordenen')) return;
  tiles.forEach((t, i) => t.insertAdjacentHTML('beforeend', `<span class="tile-move"><button type="button" class="mini" data-move="-1" aria-label="Naar voren"${i === 0 ? ' disabled' : ''}>${ICON_UP}</button><button type="button" class="mini" data-move="1" aria-label="Naar achteren"${i === tiles.length - 1 ? ' disabled' : ''}>${ICON_DOWN}</button></span>`));
}
function mountTileOrder() {
  const nav = $('#view-meer .tiles'), btn = $('#tileOrder'); if (!nav || !btn) return;
  applyTileOrder();
  btn.onclick = () => {
    const on = nav.classList.toggle('ordenen');
    btn.textContent = on ? '✓ Klaar' : '↕ Volgorde aanpassen';
    btn.classList.toggle('primary', on);
    tileArrows();
  };
  nav.addEventListener('click', e => {
    if (!nav.classList.contains('ordenen')) return;
    e.preventDefault();
    const b = e.target.closest('[data-move]'); if (!b || b.disabled) return;
    const t = b.closest('.tile'), d = +b.dataset.move;
    if (d < 0 && t.previousElementSibling) nav.insertBefore(t, t.previousElementSibling);
    if (d > 0 && t.nextElementSibling) nav.insertBefore(t.nextElementSibling, t);
    saveTileOrder(); tileArrows();
    const nb = t.querySelector(`[data-move="${d}"]`); (nb && !nb.disabled ? nb : t.querySelector('[data-move]:not([disabled])'))?.focus();
  });
}

async function start() {
  taken = mountTaken({ root: $('#takenRoot'), getTasks: () => S.tasks, isMissing: () => tasksMissing, esc, sb, load, run, toast, openDialog, onChange: taskBadge,
    getMembers: () => S.family_members, me: () => userId });
  kijken = mountKijken({ root: $('#kijkenRoot'), sb, esc, run, toast, openDialog, load, getItems: () => S.watch_items.filter(r => r.owner === userId), getPrefs: () => S.watch_prefs.find(r => r.owner === userId), isMissing: () => watchMissing, userId: () => userId });
  dagvragen = mountDagvragen({ root: $('#dagvragenRoot'), sb, esc, run, toast, load, getPrefs: () => S.dagvraag_prefs.find(r => r.owner === userId), isMissing: () => dvMissing, userId: () => userId });
  bonnetjes = mountBonnetjes({ root: $('#bonnetjesRoot'), sb, esc, run, toast, openDialog, load, getItems: () => S.receipts, isMissing: () => receiptsMissing });
  // Gezinsleden voor Documenten: uit Financieel (Frans, partner, kinderen), anders de namen bij Taken
  documenten = mountDocumenten({ root: $('#documentenRoot'), sb, esc, run, toast, openDialog, load, getItems: () => S.documents, isMissing: () => docsMissing,
    getPeople: () => { const m = S.fin_settings[0]?.data?.members; return m ? Object.entries(familyMembers(m)).filter(([k]) => k !== 'samen').map(([, n]) => n) : S.family_members.map(r => r.name); } });
  klussen = mountKlussen({ root: $('#klussenRoot'), sb, esc, run, toast, openDialog, load, getJobs: () => S.house_jobs, getContacts: () => S.contacts, isMissing: () => jobsMissing });
  uitjes = mountUitjes({ root: $('#uitjesRoot'), sb, esc, run, toast, openDialog, load, getItems: () => S.outings, isMissing: () => outingsMissing });
  weer = mountWeer({ root: $('#weerRoot'), homeRoot: $('#weerHome'), esc, sb, run, load, getPrefs: () => S.weer_prefs.find(r => r.owner === userId), isMissing: () => weerMissing, userId: () => userId, onSummary: t => { const s = $('#weerTile small'); if (s) s.textContent = t; } });
  zoeken = mountZoeken({ root: $('#zoekenRoot'), esc, open: openItem,
    data: () => ({ notes: S.notes, contacts: S.contacts, gift_lists: S.gift_lists, gift_items: S.gift_items,
      house_jobs: S.house_jobs, outings: S.outings, receipts: S.receipts, documents: S.documents, expenses: S.expenses }) });
  financieel = mountFinancieel({ root: $('#financieelRoot'), sb, esc, run, toast, openDialog, load, isMissing: () => finMissing,
    get: () => ({ sources: S.fin_sources, mortgage: S.fin_mortgage, snapshots: S.fin_snapshots, settings: S.fin_settings, todos: S.fin_todos }) });
  coouder = mountCoouder({ root: $('#coouderRoot'), sb, esc, run, toast, openDialog, load, getItems: () => S.coouder_dagen, isMissing: () => coMissing, getOverdracht: () => S.coouder_overdracht, ovMissing: () => ovMissing });
  regelbord = mountRegelbord({ root: $('#regelbordRoot'), sb, esc, run, toast, openDialog, load, getTaken: () => S.regelbord_taken, getLog: () => S.regelbord_voortgang,
    hasAccess: () => !!S.regelbord_info.length, isMissing: () => rbMissing, onChange: regelbordTegel,
    getNaam: () => { try { return JSON.parse(localStorage.getItem('vdk-toegang'))?.naam || ''; } catch { return ''; } } });
  lasten = mountLasten({ root: $('#lastenRoot'), sb, esc, run, toast, openDialog, load, getItems: () => S.expenses, isMissing: () => lastenMissing });
  dagstart = mountDagstart({ homeRoot: $('#dagstartHome'), setRoot: $('#dagstartSet'), esc, sb, run, load, iconCheck: ICON_CHECK,
    getNotes: () => S.notes, getPrefs: () => S.dagstart_prefs.find(r => r.owner === userId), isMissing: () => dsMissing, userId: () => userId,
    openNote: n => editNote(n), toggleDone: n => toggleNote(n),
    openProject: p => { noteProject = p; localStorage.setItem('notes-project', p); location.hash = 'notities'; if (current() === 'notities') renderNotes(); } });
  mountTileOrder();
  registerSW();
  route();
  await Promise.all(Object.keys(S).map(load));
  route();
  // Live bijwerken
  const timers = {};
  sb.channel('gezin').on('postgres_changes', { event: '*', schema: 'public' }, p => {
    const t = p.table; if (!(t in S)) return;
    clearTimeout(timers[t]);
    timers[t] = setTimeout(async () => { await load(t); render(); }, 250);
  }).subscribe();
  // Bijwerken als de app weer naar voren komt (telefoon uit slaapstand)
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState === 'visible') { await Promise.all(Object.keys(S).map(load)); render(); }
  });
  // Bewaarde gegevens en opnames niet laten opruimen door de iPhone
  navigator.storage?.persist?.().catch(() => {});
}

// ---------- Zoeken door de hele app ----------
// Tik op een resultaat: naar het juiste scherm, filters daar uit, en dan het item openen (notitie, klus, bon, vaste last)
// of in beeld schuiven met een korte gloed (nummer om te bellen, cadeau).
let revealNext = null;
$('#searchBtn').addEventListener('click', () => { if (current() === 'zoeken') zoeken.focus(); else location.hash = 'zoeken'; });
function openItem(view, item, q) {
  revealNext = { view, item, q };
  location.hash = view;
}
const OPEN_DIALOG = ['notities', 'klussen', 'bonnetjes', 'lasten', 'documenten'];
function reveal({ view, item, q }) {
  const sec = $('#view-' + view);
  // Zoekveld van dat scherm: leeg bij één item (zodat het zichtbaar is), gevuld bij "Nog x in …"
  sec.querySelectorAll('input[type=search]').forEach(i => { i.value = item ? '' : q.trim(); i.dispatchEvent(new Event('input', { bubbles: true })); });
  if (!item) return;
  // Klussen: plek-filter op Overal
  const overal = sec.querySelector('[data-act=place][data-place=""]'); if (overal && !overal.classList.contains('on')) overal.click();
  // Uitjes: soort-filter op Alles
  const alles = sec.querySelector('[data-act=kind][data-kind=""]'); if (alles && !alles.classList.contains('on')) alles.click();
  const id = CSS.escape(item.id);
  const el = view === 'cadeaus' ? sec.querySelector(item._list ? `.gift[data-id="${id}"]` : `[data-item="${id}"]`) : sec.querySelector(`[data-id="${id}"]`);
  if (!el) { toast('Niet gevonden, misschien net verwijderd'); return; }
  const det = el.closest('details'); if (det) det.open = true;
  el.scrollIntoView({ block: 'center' });
  el.classList.remove('zk-flash'); void el.offsetWidth; el.classList.add('zk-flash');
  setTimeout(() => el.classList.remove('zk-flash'), 2600);
  if (OPEN_DIALOG.includes(view)) { const b = el.querySelector('[data-act=edit],[data-act=open]'); if (b) b.click(); }
}

// ---------- Meldingen op deze telefoon (onderaan Meer) ----------
// Eén abonnement per telefoon voor alle seintjes: taken, cadeaus, weer, kijken, en ook die van Eten (wegen, padel, bewegen, weekoverzicht).
// Eten heeft daarom geen eigen knop, maar verwijst hierheen. Tik op een melding van Eten opent ../eten/ (zie de doorverwijzing hierboven).
let pushMsg = '';
async function renderPush() {
  const txt = $('#pushTxt'), btns = $('#pushBtns'); if (!txt) return;
  const st = await pushState();
  const T = {
    'unsupported-ios': ['Meldingen werken alleen als je de app opent vanaf je beginscherm, niet in Safari.', ''],
    unsupported: ['Deze telefoon of browser ondersteunt geen pushmeldingen.', ''],
    denied: ['Meldingen zijn geblokkeerd. Zet ze aan via Instellingen › Meldingen, en tik daarna hier nog een keer.', ''],
    off: ['Krijg een seintje voor taken, verjaardagen, regen en meer. Gebruik je Eten, dan ook om 07:00 om te wegen, op ma en wo voor padel, om 17:00 als je nog niet hebt bewogen en op zondag om 19:00 je weekoverzicht.', '<button class="btn primary" data-push="on">Meldingen aanzetten</button>'],
    on: ['Meldingen staan aan ✓ Je krijgt alleen een seintje als er iets is, en op zondag om 19:00 je weekoverzicht.', '<button class="btn" data-push="test">Testmelding</button><button class="btn" data-push="week">Weekoverzicht nu</button><button class="btn" data-push="off">Uitzetten</button>']
  }[st];
  txt.textContent = pushMsg || T[0]; pushMsg = '';
  txt.className = st === 'on' ? 'gz-ok-txt' : 'mut';
  btns.innerHTML = T[1];
}
$('#pushBtns').addEventListener('click', async e => {
  const t = e.target.closest('[data-push]'); if (!t) return;
  t.disabled = true; const old = t.textContent; t.textContent = 'Bezig…';
  const act = t.dataset.push;
  try {
    if (act === 'on') { const r = await enablePush(sb, userId); pushMsg = r.ok ? 'Klaar! Meldingen staan aan op deze telefoon.' : r.msg; }
    if (act === 'off') { await disablePush(sb); pushMsg = 'Meldingen staan uit op deze telefoon.'; }
    if (act === 'week') pushMsg = await testPush('week') ? 'Je weekoverzicht is onderweg.' : 'Het weekoverzicht lukte niet. Zet meldingen uit en weer aan.';
    if (act === 'test') pushMsg = await testPush('test') ? 'Testmelding verstuurd. Hij komt binnen een paar seconden.' : 'De testmelding lukte niet. Zet meldingen uit en weer aan.';
  } catch (err) { pushMsg = 'Dat lukte niet: ' + err.message; }
  t.textContent = old; t.disabled = false; renderPush();
});

// ---------- Dialoog ----------
function openDialog({ title, fields, onSave, onDelete }) {
  const dlg = $('#dlg');
  $('#dlgTitle').textContent = title;
  $('#dlgFields').innerHTML = fields.map(f => {
    const id = 'f-' + f.name, v = esc(f.value ?? '');
    if (f.type === 'textarea') return `<label for="${id}">${f.label}<textarea id="${id}" name="${f.name}">${v}</textarea></label>`;
    if (f.type === 'select') return `<label for="${id}">${f.label}<select id="${id}" name="${f.name}">${f.options.map(o => `<option${o === f.value ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
    if (f.type === 'file') return `<label for="${id}">${f.label}<input id="${id}" name="${f.name}" type="file" accept="${esc(f.accept || 'image/*')}"${f.multiple ? ' multiple' : ''}></label>`;
    if (f.type === 'checkbox') return `<label class="check" style="margin-bottom:12px"><input type="checkbox" name="${f.name}"${f.value ? ' checked' : ''}> ${f.label}</label>`;
    return `<label for="${id}">${f.label}<input id="${id}" name="${f.name}" type="${f.type || 'text'}" value="${v}"${f.required ? ' required' : ''}${f.inputmode ? ` inputmode="${f.inputmode}"` : ''}${f.list ? ` list="${id}-list"` : ''} autocomplete="off">${f.list ? `<datalist id="${id}-list">${f.list.map(o => `<option value="${esc(o)}">`).join('')}</datalist>` : ''}</label>`;
  }).join('');
  const del = $('#dlgDelete'); del.hidden = !onDelete; del.textContent = 'Verwijderen'; delete del.dataset.sure; del.classList.remove('sure');
  del.onclick = () => confirmTwice(del, 'Verwijderen', async () => { dlg.close(); await onDelete(); });
  $('#dlgCancel').onclick = () => dlg.close();
  // Eén keer opslaan: tijdens het opslaan (foto's uploaden kan even duren) staat de knop uit,
  // anders gaf elke extra tik een dubbele bon of klus
  const save = $('#dlgForm button[type=submit]'); save.disabled = false; save.textContent = 'Opslaan';
  $('#dlgForm').onsubmit = async e => {
    e.preventDefault();
    if (save.disabled) return;
    save.disabled = true; save.innerHTML = '<span class="hourglass" aria-hidden="true">⏳</span> Bezig met opslaan…';
    try { await submit(); } finally { save.disabled = false; save.textContent = 'Opslaan'; }
  };
  async function submit() {
    const fd = new FormData($('#dlgForm')), out = {};
    fields.forEach(f => { out[f.name] = f.type === 'checkbox' ? fd.has(f.name) : f.type === 'file' ? (f.multiple ? fd.getAll(f.name).filter(x => x?.size) : fd.get(f.name)?.size ? fd.get(f.name) : null) : String(fd.get(f.name) ?? '').trim(); });
    if (await onSave(out) !== false) dlg.close();
  }
  dlg.showModal();
  const first = $('#dlgFields input, #dlgFields textarea'); if (first && !fields[0].value) first.focus();
}

// ---------- Notities ----------
// Een notitie met een project (bijv. NestMundo) is een to-do voor dat project; met een datum staat hij op de planning.
// Bovenaan keuzeknoppen per project (per toestel in localStorage `notes-project`: '' = alles, '-' = zonder project).
// Alles wat open staat per project komt ook in de Dagstart bovenaan Overzicht (dagstart.js).
let archiveOpen = false;
let noteProject = localStorage.getItem('notes-project') || '';
function noteRow(n) {
  const lab = n.done ? '' : planLabel(n.due_on);
  const tags = [n.project ? `<span class="ptag">${esc(n.project)}</span>` : '', lab ? `<span class="due${planClass(n.due_on)}">${esc(lab)}</span>` : '', n.private ? '<span class="ptag priv">Alleen ik</span>' : ''].join('');
  return `<div class="note-row${n.done ? ' done' : ''}" data-id="${esc(n.id)}">
    <button class="tick" data-act="done" aria-label="${n.done ? 'Terugzetten' : 'Afvinken'}: ${esc(n.title || 'notitie')}"><span>${ICON_CHECK}</span></button>
    <button class="note" data-act="open">${n.pinned && !n.done ? '<span class="pin">Vastgezet</span>' : ''}${tags ? `<span class="tags">${tags}</span>` : ''}<b>${esc(n.title || 'Zonder titel')}</b>${n.body ? `<p>${esc(n.body)}</p>` : ''}${n.done && n.done_at ? `<small class="mut">Afgerond op ${new Date(n.done_at).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long' })}</small>` : ''}</button>
    ${n.done ? '' : `<button class="mini pinbtn${n.pinned ? ' on' : ''}" data-act="pin" aria-pressed="${!!n.pinned}" aria-label="${n.pinned ? 'Losmaken' : 'Vastzetten'}: ${esc(n.title || 'notitie')}" title="${n.pinned ? 'Losmaken' : 'Bovenaan vastzetten'}">${ICON_PIN}</button>`}
  </div>`;
}
function renderNoteChips() {
  // Projecten met iets open (afgeronde projecten blijven wel als suggestie in het venster)
  const open = p => S.notes.filter(n => !n.done && (p === '-' ? !n.project?.trim() : n.project?.trim() === p)).length;
  const alle = projecten(S.notes);
  if (noteProject && noteProject !== '-' && !alle.includes(noteProject)) noteProject = '';
  const pp = alle.filter(p => open(p) || p === noteProject);
  const chip = (v, txt) => `<button class="chip" role="tab" data-p="${esc(v)}" aria-selected="${noteProject === v}">${esc(txt)}</button>`;
  $('#noteChips').innerHTML = pp.length ? chip('', 'Alles') + pp.map(p => chip(p, `${p} · ${open(p)}`)).join('') + chip('-', 'Zonder project') : '';
  $('#noteChips').hidden = !pp.length;
}
function renderNotes() {
  renderNoteChips();
  dagstart?.settings();
  const q = $('#noteSearch').value.trim().toLowerCase();
  const all = S.notes.filter(n => (!q || (n.title + ' ' + n.body + ' ' + (n.project || '')).toLowerCase().includes(q))
    && (q || !noteProject || (noteProject === '-' ? !n.project?.trim() : n.project?.trim() === noteProject)));
  const t = vandaag();
  const open = all.filter(n => !n.done).sort((a, b) => {
    const na = a.due_on && a.due_on <= t, nb = b.due_on && b.due_on <= t;   // vandaag en over tijd eerst
    if (na !== nb) return na ? -1 : 1;
    if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
    return volgorde(a, b);
  });
  const done = all.filter(n => n.done).sort((a, b) => ((b.done_at || '') > (a.done_at || '') ? 1 : -1));
  $('#noteList').innerHTML = (open.length ? open.map(noteRow).join('')
    : `<p class="empty">${q ? 'Niets gevonden.' : done.length ? 'Alles afgerond. Netjes!' : noteProject && noteProject !== '-' ? 'Niets meer open voor dit project.' : 'Nog geen notities. Denk aan to-do\'s, recepten of wat de loodgieter zei. Geef een to-do een project, dan staat hij in de Dagstart.'}</p>`)
    + (done.length ? `<details class="archive"${archiveOpen || q ? ' open' : ''}><summary>Archief (${done.length})</summary>${done.map(noteRow).join('')}</details>` : '');
  const d = $('#noteList .archive'); if (d) d.addEventListener('toggle', () => { archiveOpen = d.open; });
}
$('#noteSearch').addEventListener('input', renderNotes);
$('#noteChips').addEventListener('click', e => {
  const c = e.target.closest('[data-p]'); if (!c) return;
  noteProject = c.dataset.p; localStorage.setItem('notes-project', noteProject); renderNotes();
});
const PLAN = ['Geen datum', 'Vandaag', 'Morgen', 'Andere datum'];
function editNote(n = {}) {
  const proj = n.id ? (n.project || '') : (noteProject && noteProject !== '-' ? noteProject : '');
  const plan = !n.due_on ? 'Geen datum' : n.due_on === vandaag() ? 'Vandaag' : n.due_on === morgen() ? 'Morgen' : 'Andere datum';
  openDialog({
    title: n.id ? 'Notitie' : 'Nieuwe notitie',
    fields: [{ name: 'title', label: 'Titel', value: n.title }, { name: 'body', label: 'Tekst', type: 'textarea', value: n.body },
      { name: 'project', label: 'Project (optioneel, bijv. NestMundo)', value: proj, list: projecten(S.notes) },
      { name: 'plan', label: 'Op de planning', type: 'select', options: PLAN, value: plan },
      { name: 'due_on', label: 'Datum (bij Andere datum)', type: 'date', value: n.due_on || '' },
      { name: 'private', label: 'Alleen voor mij (anderen in het gezin zien hem niet)', type: 'checkbox', value: n.id ? n.private : !!proj },
      { name: 'pinned', label: 'Bovenaan vastzetten', type: 'checkbox', value: n.pinned }],
    onSave: async v => {
      if (!v.title && !v.body) return;
      const due = v.plan === 'Vandaag' ? vandaag() : v.plan === 'Morgen' ? morgen() : v.plan === 'Andere datum' ? (v.due_on || null) : null;
      // Staan de nieuwe kolommen (project, due_on, private) nog niet in de database, dan gewoon zonder opslaan
      const nieuw = !S.notes.length || 'project' in S.notes[0];
      const row = nieuw ? { title: v.title, body: v.body, pinned: v.pinned, project: v.project || null, due_on: due, private: v.private, updated_at: new Date().toISOString() }
        : { title: v.title, body: v.body, pinned: v.pinned, updated_at: new Date().toISOString() };
      // Privé kan alleen wie hem maakte; een oude notitie zonder eigenaar wordt van jou
      if (v.private && n.id && !n.owner) row.owner = userId;
      const ok = await run(n.id ? sb.from('notes').update(row).eq('id', n.id) : sb.from('notes').insert(row));
      if (ok) { await load('notes'); render(); } return ok;
    },
    onDelete: n.id ? async () => { await run(sb.from('notes').delete().eq('id', n.id), 'Notitie verwijderd'); await load('notes'); render(); } : null
  });
  // Datumveld alleen bij "Andere datum"
  const sel = $('#f-plan'), dat = $('#f-due_on')?.closest('label');
  if (sel && dat) { const f = () => { dat.hidden = sel.value !== 'Andere datum'; }; sel.addEventListener('change', f); f(); }
}
function toggleNote(n) {
  n.done = !n.done; n.done_at = n.done ? new Date().toISOString() : null;
  render();
  run(sb.from('notes').update({ done: n.done, done_at: n.done_at }).eq('id', n.id), n.done ? 'Afgerond en naar het archief' : 'Teruggezet');
}
$('#noteNew').addEventListener('click', () => editNote());
$('#noteList').addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const n = S.notes.find(x => x.id === el.closest('.note-row').dataset.id); if (!n) return;
  if (el.dataset.act === 'open') { editNote(n); return; }
  if (el.dataset.act === 'pin') {
    n.pinned = !n.pinned; renderNotes();
    run(sb.from('notes').update({ pinned: n.pinned }).eq('id', n.id), n.pinned ? 'Bovenaan vastgezet' : 'Losgemaakt');
    return;
  }
  toggleNote(n);
});

// ---------- Nummers ----------
const telHref = p => 'tel:' + String(p).replace(/[^\d+]/g, '');
// WhatsApp-nummer in internationale vorm (zonder +), alleen voor mobiele nummers. Leeg = geen WhatsApp-knop.
// Spaans zonder landcode (9 cijfers) krijgt 34 ervoor, Nederlands 06... wordt 316...
function waNumber(p) {
  let s = String(p || '').trim().replace(/[^\d+]/g, '');
  if (s.startsWith('+')) s = s.slice(1);
  else if (s.startsWith('00')) s = s.slice(2);
  else if (/^[6-9]\d{8}$/.test(s)) s = '34' + s;
  else if (/^06\d{8}$/.test(s)) s = '31' + s.slice(1);
  else return '';
  s = s.replace(/\D/g, '');
  if (/^34[89]/.test(s) || /^31[1-57-9]/.test(s)) return ''; // vaste lijn
  return s.length >= 10 ? s : '';
}
const contactCat = x => x.category === 'Nood' ? 'Spoed' : CONTACT_CATS.includes(x.category) ? x.category : 'Overig';
function renderContacts() {
  const spoed = S.contacts.filter(x => contactCat(x) === 'Spoed');
  const groups = CONTACT_CATS.filter(c => c !== 'Spoed').map(c => [c, S.contacts.filter(x => contactCat(x) === c)]).filter(g => g[1].length);
  const spoedHtml = spoed.length ? `<div class="spoed"><h3>Spoed</h3><div class="spoed-grid">${spoed.map(x => `
    <div class="spoed-tile" data-id="${esc(x.id)}">
      <a class="spoed-call" href="${esc(telHref(x.phone))}" aria-label="Bel ${esc(x.name)}, ${esc(x.phone)}">${ICON_PHONE}<span class="nr">${esc(x.phone)}</span><b>${esc(x.name)}</b>${x.note ? `<small>${esc(x.note)}</small>` : ''}</a>
      <button class="mini" data-act="edit" aria-label="Bewerken: ${esc(x.name)}">${ICON_EDIT}</button>
    </div>`).join('')}</div></div>` : '';
  const row = x => { const wa = waNumber(x.phone); return `
    <div class="contact" data-id="${esc(x.id)}">
      <div class="txt"><b>${esc(x.name)}</b><small>${esc(x.phone)}${x.note ? ' · ' + esc(x.note) : ''}</small></div>
      <button class="mini" data-act="edit" aria-label="Bewerken: ${esc(x.name)}">${ICON_EDIT}</button>
      <div class="contact-btns">${wa ? `<a class="wa" href="https://wa.me/${wa}" target="_blank" rel="noopener" aria-label="WhatsApp ${esc(x.name)}">${ICON_WA}<span>WhatsApp</span></a>` : ''}
      <a class="call" href="${esc(telHref(x.phone))}" aria-label="Bel ${esc(x.name)}">${ICON_PHONE}Bel</a></div>
    </div>`; };
  $('#contactList').innerHTML = (spoedHtml || groups.length) ? spoedHtml + groups.map(([c, list]) => `<div class="group"><h3>${esc(c)}</h3>${list.map(row).join('')}</div>`).join('')
    : '<p class="empty">Nog geen nummers. Voeg de huisarts, school, gestor of loodgieter toe.</p>';
}
function editContact(x = {}) {
  openDialog({
    title: x.id ? 'Nummer bewerken' : 'Nummer toevoegen',
    fields: [{ name: 'name', label: 'Naam', value: x.name, required: true }, { name: 'phone', label: 'Telefoonnummer', type: 'tel', value: x.phone, required: true, inputmode: 'tel' },
      { name: 'category', label: 'Groep (Spoed staat bovenaan)', type: 'select', options: CONTACT_CATS, value: x.id ? contactCat(x) : 'Overig' }, { name: 'note', label: 'Notitie (optioneel)', value: x.note }],
    onSave: async v => {
      if (!v.name || !v.phone) return false;
      const ok = await run(x.id ? sb.from('contacts').update(v).eq('id', x.id) : sb.from('contacts').insert(v));
      if (ok) { await load('contacts'); renderContacts(); } return ok;
    },
    onDelete: x.id ? async () => { await run(sb.from('contacts').delete().eq('id', x.id), 'Nummer verwijderd'); await load('contacts'); renderContacts(); } : null
  });
}
$('#contactNew').addEventListener('click', () => editContact());
$('#contactList').addEventListener('click', e => { const b = e.target.closest('[data-act=edit]'); if (b) editContact(S.contacts.find(x => x.id === b.closest('[data-id]').dataset.id)); });

// ---------- Cadeaus ----------
const fmtDate = d => d ? new Date(d + 'T12:00:00').toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
const fmtDay = d => new Date(d + 'T12:00:00').toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' });
const safeUrl = s => /^https:\/\/\S+$/i.test(s) ? s : '';
const euro = n => '€ ' + Number(n).toLocaleString('nl-NL', { minimumFractionDigits: Number(n) % 1 ? 2 : 0, maximumFractionDigits: 2 });
const toNum = s => { const n = parseFloat(String(s ?? '').replace(/[€\s]/g, '').replace(',', '.')); return isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null; };
// Eerstvolgende datum: bij een verjaardag (yearly) dezelfde dag dit jaar of volgend jaar, anders gewoon de datum
function giftNext(l, today = iso(new Date())) {
  if (!l.event_date) return null;
  if (!l.yearly) return l.event_date;
  const [y, m, d] = l.event_date.split('-').map(Number), ty = Number(today.slice(0, 4));
  const on = yr => { const dt = new Date(Date.UTC(yr, m - 1, d, 12)); return dt.toISOString().slice(0, 10); }; // 29 feb wordt 1 maart
  const date = on(ty) >= today ? on(ty) : on(ty + 1), age = Number(date.slice(0, 4)) - y;
  return { date, age: age > 0 && age < 120 ? age : null };
}
const giftDate = l => { const n = giftNext(l); return n && typeof n === 'object' ? n.date : n; };
const daysUntil = d => Math.round((new Date(d + 'T12:00:00') - new Date(iso(new Date()) + 'T12:00:00')) / 864e5);
function giftWhen(l) {
  const n = giftNext(l); if (!n) return '';
  if (!l.yearly) { const k = daysUntil(n); return fmtDate(n) + (k === 0 ? ' · vandaag' : k > 0 && k <= 60 ? ` · over ${k} ${k === 1 ? 'dag' : 'dagen'}` : ''); }
  const k = daysUntil(n.date);
  return `🎂 ${fmtDay(n.date)}${n.age ? ` · wordt ${n.age}` : ''} · ${k === 0 ? 'vandaag jarig!' : `over ${k} ${k === 1 ? 'dag' : 'dagen'}`}`;
}
// Volgorde: eigen volgorde (kolom position, gedeeld), anders op eerstvolgende datum
function sortedGiftLists() {
  return [...S.gift_lists].sort((a, b) => (a.position ?? 1e9) - (b.position ?? 1e9) || ((giftDate(a) || '9999') < (giftDate(b) || '9999') ? -1 : (giftDate(a) || '9999') > (giftDate(b) || '9999') ? 1 : 0));
}
async function moveList(id, dir) {
  const lists = sortedGiftLists(), i = lists.findIndex(l => l.id === id), j = i + dir;
  if (i < 0 || j < 0 || j >= lists.length) return;
  [lists[i], lists[j]] = [lists[j], lists[i]];
  lists.forEach((l, k) => { l.position = k; });
  renderGifts();
  const res = await Promise.all(lists.map((l, k) => sb.from('gift_lists').update({ position: k }).eq('id', l.id)));
  if (res.some(r => r.error)) { toast('Volgorde opslaan mislukt'); await load('gift_lists'); renderGifts(); }
}
// Budget: wat al gekocht is telt als besteed, de rest als idee
function giftBudget(l, items) {
  const spent = items.filter(i => i.bought && i.price != null).reduce((t, i) => t + Number(i.price), 0);
  const ideas = items.filter(i => !i.bought && i.price != null).reduce((t, i) => t + Number(i.price), 0);
  if (l.budget == null) return spent ? `<p class="gift-budget"><span>Besteed ${euro(spent)}</span></p>` : '';
  const b = Number(l.budget), over = spent > b, pct = b ? Math.min(100, spent / b * 100) : 100;
  return `<div class="gift-budget${over ? ' over' : ''}"><span>Besteed ${euro(spent)} van ${euro(b)}${over ? ` · ${euro(spent - b)} erover` : spent < b ? ` · nog ${euro(b - spent)}` : ''}</span>
    <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${b}" aria-valuenow="${spent}"><i style="width:${pct}%"></i></div>
    ${ideas ? `<small>Open ideeën samen ${euro(ideas)}</small>` : ''}</div>`;
}
function renderGifts() {
  const lists = sortedGiftLists();
  $('#giftList').innerHTML = lists.length ? lists.map((l, idx) => {
    const items = S.gift_items.filter(i => i.list_id === l.id), n = items.filter(i => i.bought).length;
    return `<section class="gift" data-id="${esc(l.id)}">
      <div class="gift-head"><div><h3>${esc(l.title)}</h3><small>${[esc(giftWhen(l)), items.length ? `${n} van ${items.length} gekocht` : ''].filter(Boolean).join(' · ')}</small></div>
      <div class="gift-btns">${lists.length > 1 ? `<button class="mini" data-act="up" aria-label="Lijst omhoog"${idx === 0 ? ' disabled' : ''}>${ICON_UP}</button><button class="mini" data-act="down" aria-label="Lijst omlaag"${idx === lists.length - 1 ? ' disabled' : ''}>${ICON_DOWN}</button>` : ''}<button class="mini" data-act="editlist" aria-label="Lijst bewerken">${ICON_EDIT}</button></div></div>
      ${giftBudget(l, items)}
      <ul class="items">${items.map(i => {
        const url = safeUrl(i.note);
        return `<li class="item${i.bought ? ' done' : ''}" data-item="${esc(i.id)}">
        <button class="tick" data-act="buy" aria-label="${i.bought ? 'Nog niet gekocht' : 'Gekocht'}: ${esc(i.name)}"><span>${ICON_CHECK}</span></button>
        <div class="txt"><b>${esc(i.name)}</b>${i.note ? `<small>${url ? `<a href="${esc(url)}" target="_blank" rel="noopener">Link</a>` : esc(i.note)}</small>` : ''}</div>
        <button class="price" data-act="price" aria-label="Prijs: ${esc(i.name)}">${i.price != null ? esc(euro(i.price)) : '€ ?'}</button>
        <button class="mini" data-act="delitem" aria-label="Verwijderen: ${esc(i.name)}">${ICON_X}</button></li>`;
      }).join('')}</ul>
      <form data-act="additem"><input name="name" placeholder="Idee toevoegen (A, B, C…)" aria-label="Cadeau-idee" autocomplete="off"><input name="price" class="price-in" placeholder="€" aria-label="Prijs (optioneel)" inputmode="decimal" autocomplete="off"><button class="btn" type="submit">Voeg toe</button></form>
    </section>`;
  }).join('') : '<p class="empty">Nog geen cadeaulijsten. Maak er een per persoon of feest, bijvoorbeeld "Verjaardag Frans". Vink "Verjaardag" aan, dan krijg je twee weken vooraf een seintje.</p>';
}
function editList(l = {}) {
  openDialog({
    title: l.id ? 'Cadeaulijst bewerken' : 'Nieuwe cadeaulijst',
    fields: [
      { name: 'title', label: 'Voor wie / welke gelegenheid', value: l.title, required: true },
      { name: 'event_date', label: 'Datum (bij een verjaardag: de geboortedatum)', type: 'date', value: l.event_date },
      { name: 'yearly', label: 'Verjaardag: elk jaar terug, met een seintje twee weken vooraf', type: 'checkbox', value: l.yearly },
      { name: 'budget', label: 'Budget in euro (optioneel)', value: l.budget != null ? String(l.budget).replace('.', ',') : '', inputmode: 'decimal' }
    ],
    onSave: async v => {
      if (!v.title) return false;
      if (v.yearly && !v.event_date) { toast('Vul bij een verjaardag de datum in'); return false; }
      const row = { title: v.title, event_date: v.event_date || null, yearly: !!v.yearly, budget: toNum(v.budget) };
      if (!l.id && S.gift_lists.some(x => x.position != null)) row.position = Math.max(...S.gift_lists.map(x => x.position ?? 0)) + 1;
      const ok = await run(l.id ? sb.from('gift_lists').update(row).eq('id', l.id) : sb.from('gift_lists').insert(row));
      if (ok) { await load('gift_lists'); renderGifts(); } return ok;
    },
    onDelete: l.id ? async () => { await run(sb.from('gift_lists').delete().eq('id', l.id), 'Lijst verwijderd'); await Promise.all([load('gift_lists'), load('gift_items')]); renderGifts(); } : null
  });
}
function editPrice(it) {
  openDialog({
    title: it.name,
    fields: [{ name: 'price', label: 'Prijs in euro (leeg = geen prijs)', value: it.price != null ? String(it.price).replace('.', ',') : '', inputmode: 'decimal' }],
    onSave: async v => {
      const price = toNum(v.price);
      const ok = await run(sb.from('gift_items').update({ price }).eq('id', it.id));
      if (ok) { it.price = price; renderGifts(); } return ok;
    }
  });
}
$('#giftNew').addEventListener('click', () => editList());
$('#giftList').addEventListener('click', async e => {
  const el = e.target.closest('[data-act]'); if (!el || el.tagName === 'FORM') return;
  const listId = el.closest('.gift').dataset.id, act = el.dataset.act;
  if (act === 'editlist') { editList(S.gift_lists.find(l => l.id === listId)); return; }
  if (act === 'up' || act === 'down') { moveList(listId, act === 'up' ? -1 : 1); return; }
  const itemId = el.closest('[data-item]')?.dataset.item, it = S.gift_items.find(i => i.id === itemId); if (!it) return;
  if (act === 'buy') { it.bought = !it.bought; renderGifts(); run(sb.from('gift_items').update({ bought: it.bought }).eq('id', it.id)); }
  if (act === 'price') { editPrice(it); return; }
  if (act === 'delitem') { S.gift_items = S.gift_items.filter(i => i.id !== it.id); renderGifts(); run(sb.from('gift_items').delete().eq('id', it.id)); }
});
$('#giftList').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, inp = f.querySelector('input[name=name]'), pin = f.querySelector('input[name=price]'), name = inp.value.trim(); if (!name) return;
  const list_id = f.closest('.gift').dataset.id, price = toNum(pin.value);
  if (await run(sb.from('gift_items').insert({ list_id, name, price }))) { inp.value = ''; pin.value = ''; await load('gift_items'); inp.blur(); pin.blur(); pending = false; renderGifts(); }
});

// Niet in- en uitzoomen (iPhone negeert user-scalable=no in de viewport, dus ook het knijpgebaar tegenhouden)
for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });

// Knop "Zoek naar updates" (onderaan Meer) en automatisch herladen bij een nieuwere versie; gedeeld bestand van familie.
import('../updates.js').then(m => m.updates({
  huidig: Number(document.getElementById('versieNr').textContent.match(/\d+/)[0]),
  bron: 'index.html', patroon: /id="versieNr">versie (\d+)/, knop: document.getElementById('updates'), sleutel: 'gezin',
})).catch(() => {});
