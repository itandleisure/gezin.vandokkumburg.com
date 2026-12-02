import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import * as gedeeld from 'https://familie.vandokkumburg.com/sessie.js';
import { mountMenu, cleanPlan, freshPlan, menuShopping, cleanDishes } from './menu.js';
import { mountRecepten, byId as recipeById, recipeShopping, RECIPES } from './recepten.js';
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
import { familyMembers } from './financieel.js';
import { mountKettlebell } from './kettlebell.js';
import { mountGezond, nudge, iso } from './gezond.js';
import { registerSW, pushState, enablePush, disablePush, testPush } from './push.js';

// ---------- Helpers ----------
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ICON_CHECK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const ICON_X = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const ICON_REPEAT = '<svg viewBox="0 0 24 24"><path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/></svg>';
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
const CAT_ORDER = ['Groente', 'Fruit', 'Zuivel', 'Vlees, vis & eieren', 'Brood, granen & aardappelen', 'Basis', 'Huishouden', 'Verzorging', 'Overig'];
const DEFAULT_CATALOG = {
  Huishouden: ['WC-papier', 'Keukenpapier', 'Afwasmiddel', 'Vaatwastabletten', 'Wasmiddel', 'Wasverzachter', 'Vuilniszakken', 'Allesreiniger', 'Schoonmaakdoekjes', 'Sponsjes', 'Aluminiumfolie', 'Vershoudfolie', 'Bakpapier', 'Batterijen'],
  Verzorging: ['Tandpasta', 'Tandenborstels', 'Douchegel', 'Shampoo', 'Deodorant', 'Scheermesjes', 'Handzeep', 'Zonnebrand', 'Wattenstaafjes'],
  Basis: ['Koffie', 'Thee', 'Melk', 'Eieren', 'Brood', 'Boter', 'Water', 'Cola Zero', 'Olijfolie', 'Zout', 'Peper', 'Suiker']
};
const CONTACT_CATS = ['Spoed', 'Medisch', 'Gemeente & politie', 'School', 'Huis & klussen', 'Familie', 'Overig'];

// ---------- Supabase ----------
if (SUPABASE_URL === 'VUL_IN' || SUPABASE_ANON_KEY === 'VUL_IN') {
  document.body.innerHTML = '<p style="padding:24px;font:16px system-ui">Vul eerst <code>config.js</code> in met de Project URL en de anon key van Supabase.</p>';
  throw new Error('config.js is nog niet ingevuld');
}
// Inloggen gaat via familie.vandokkumburg.com: één inlog voor gezin, games en leren (cookie op .vandokkumburg.com).
// Zonder inlog of zonder het vinkje Gezin stuurt eisToegang() je naar de beginpagina.
const sb = gedeeld.sb;
const MENU_ID = 'frans-v2';
let tasksMissing = false;
const HEALTH = ['weight_log', 'sport_log', 'health_settings'], healthMissing = {};
let healthDayMissing = false;
let watchMissing = false;
let dvMissing = false, weerMissing = false;
let jobsMissing = false;
let outingsMissing = false;
let receiptsMissing = false;
let docsMissing = false;
let lastenMissing = false;
let coMissing = false;
// Financieel: tabellen fin_*; ontbreekt fin_sources, dan een rustige melding
const FIN = ['fin_sources', 'fin_mortgage', 'fin_snapshots', 'fin_settings', 'fin_todos'];
let finMissing = false;
// Terracotta getal bij Taken: zoveel taken zijn aan de beurt of te laat
function taskBadge() {
  // Taken staat onder Meer: het getal staat op de knop Meer én op de tegel Taken
  const n = dueCount(S.tasks);
  for (const b of [$('#taskBadge'), $('#taskBadgeTile')]) if (b) { b.textContent = n; b.hidden = !n; }
}
const S = { shopping_items: [], catalog_items: [], menu_plan: [], notes: [], contacts: [], gift_lists: [], gift_items: [], tasks: [], family_members: [], weight_log: [], sport_log: [], health_settings: [], health_day: [], watch_items: [], watch_prefs: [], dagvraag_prefs: [], weer_prefs: [], receipts: [], documents: [], expenses: [], house_jobs: [], outings: [], fin_sources: [], fin_mortgage: [], fin_snapshots: [], fin_settings: [], fin_todos: [], coouder_dagen: [] };
const ORDER = { shopping_items: 'created_at', catalog_items: 'name', menu_plan: 'id', notes: 'updated_at', contacts: 'name', gift_lists: 'created_at', gift_items: 'created_at', tasks: 'next_due', family_members: 'name', weight_log: 'day', sport_log: 'day', health_settings: 'owner', health_day: 'day', watch_items: 'created_at', watch_prefs: 'owner', dagvraag_prefs: 'owner', weer_prefs: 'owner', receipts: 'warranty_until', documents: 'title', expenses: 'next_date', house_jobs: 'created_at', outings: 'created_at', fin_sources: 'position', fin_mortgage: 'id', fin_snapshots: 'month', fin_settings: 'id', fin_todos: 'created_at', coouder_dagen: 'day' };

async function load(t) {
  const { data, error } = await sb.from(t).select('*').order(ORDER[t], { ascending: t !== 'notes' });
  // Taken: als de tabel nog niet bestaat, rustig een lege lijst tonen in plaats van een foutmelding
  if (t === 'tasks') tasksMissing = !!error;
  // Gezond: idem, tot de tabellen in Supabase zijn aangemaakt
  if (HEALTH.includes(t)) healthMissing[t] = !!error;
  // Water en snacks (health_day): ontbreekt de tabel nog, dan blijft de rest van Gezond gewoon werken
  if (t === 'health_day') healthDayMissing = !!error;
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
  if (error) { if (t !== 'tasks' && t !== 'family_members' && t !== 'health_day' && !t.startsWith('watch_') && t !== 'dagvraag_prefs' && t !== 'weer_prefs' && t !== 'receipts' && t !== 'documents' && t !== 'expenses' && t !== 'house_jobs' && t !== 'outings' && t !== 'coouder_dagen' && !FIN.includes(t) && !HEALTH.includes(t)) toast('Laden mislukt: ' + error.message); return; }
  S[t] = data || [];
  if (t === 'tasks') taskBadge();
}
async function run(promise, okMsg) {
  const { error } = await promise;
  if (error) { toast('Niet gelukt: ' + error.message); return false; }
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
  show(session);
});
gedeeld.eisToegang('gezin').then(() => sb.auth.getSession()).then(({ data }) => show(data.session));

// ---------- Navigatie ----------
const VIEWS = { menu: 'Weekmenu', gezond: 'Gewicht en sport', boodschappen: 'Boodschappen', cadeaus: 'Cadeaus', notities: 'Notities', nummers: 'Belangrijke nummers', recepten: 'Receptenboekje', taken: 'Terugkerende taken', kijken: 'Kijken', dagvragen: 'Dagvragen', weer: 'Weersvoorspelling', sporten: 'Sporten', bonnetjes: 'Bonnetjes en garantie', documenten: 'Documenten', lasten: 'Vaste lasten', financieel: 'Financieel', klussen: 'Klussen in huis', uitjes: 'Uitjes in de buurt', coouder: 'Co-ouderschap', meer: 'Meer', zoeken: 'Zoeken' };
// Onderdelen die onder de knop Meer staan (de tegels in #view-meer, of een subtegel van Financieel zoals Vaste lasten); dan licht Meer op in de tabbalk
const inMeer = v => v === 'lasten' || !!document.querySelector(`#view-meer a[data-v="${v}"]`);
let lastView = '';
// Oude link #kettlebell heet nu #sporten
if (location.hash === '#kettlebell') history.replaceState(null, '', '#sporten');
window.addEventListener('hashchange', () => { if (location.hash === '#kettlebell') location.replace('#sporten'); });
const current = () => (location.hash.slice(1) in VIEWS ? location.hash.slice(1) : 'menu');
function route() {
  const v = current();
  // Financieel opent vanuit een ander scherm altijd op het startscherm met de subtegels
  if (v === 'financieel' && lastView !== 'financieel' && financieel) financieel.reset();
  lastView = v;
  for (const k in VIEWS) $('#view-' + k).hidden = k !== v;
  const tab = inMeer(v) ? 'meer' : v;
  document.querySelectorAll('.tabs a').forEach(a => { if (a.dataset.v === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  $('#viewTitle').textContent = VIEWS[v];
  render(v); showNudge(); window.scrollTo(0, 0);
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
  ({ boodschappen: renderShop, menu: () => menu.render(), gezond: () => gezond.render(), cadeaus: renderGifts, notities: renderNotes, nummers: renderContacts, recepten: () => recepten.render(), taken: () => taken.render(), kijken: () => kijken.render(), dagvragen: () => dagvragen.render(), weer: () => weer.render(), sporten: () => kettlebell.render(), bonnetjes: () => bonnetjes.render(), documenten: () => documenten.render(), lasten: () => lasten.render(), financieel: () => financieel.render(), klussen: () => klussen.render(), uitjes: () => uitjes.render(), coouder: () => coouder.render(), zoeken: () => zoeken.render(), meer: () => {} })[v]();
}
document.addEventListener('focusout', () => setTimeout(() => { if (pending) { pending = false; render(); } }, 50));

// ---------- Start ----------
let menu, taken, gezond, recepten, kijken, dagvragen, weer, kettlebell, bonnetjes, documenten, lasten, financieel, klussen, uitjes, coouder, zoeken;
async function start() {
  fillShopForm();
  menu = mountMenu($('#menuRoot'), { getPlan, setPlan, toShopping: menuToShopping, getEaten, setEaten, getDefault, setDefault, getDishes, setDishes,
    recipeName: id => (recipeById(id) || {}).n || '', openRecipe: (id, day) => { recepten.show(id, day); location.hash = 'recepten'; } });
  recepten = mountRecepten($('#receptenRoot'), { getPlan, setPlan, getDishes, setDishes, addToShopping: recipeToShopping, toast });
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
  weer = mountWeer({ root: $('#weerRoot'), esc, sb, run, load, getPrefs: () => S.weer_prefs.find(r => r.owner === userId), isMissing: () => weerMissing, userId: () => userId, onSummary: t => { const s = $('#weerTile small'); if (s) s.textContent = t; } });
  kettlebell = mountKettlebell({ root: $('#kettlebellRoot'), esc, toast, today: () => iso(new Date()),
    hasKracht: day => S.sport_log.some(r => r.owner === userId && r.day === day && r.kind === 'kracht'), markKracht: day => toggleSport(day, 'kracht', true),
    getSport: () => S.sport_log.filter(r => r.owner === userId), toggleSport, setMinutes });
  zoeken = mountZoeken({ root: $('#zoekenRoot'), esc, open: openItem,
    data: () => ({ notes: S.notes, contacts: S.contacts, shopping_items: S.shopping_items, recipes: RECIPES, gift_lists: S.gift_lists, gift_items: S.gift_items,
      house_jobs: S.house_jobs, outings: S.outings, receipts: S.receipts, documents: S.documents, expenses: S.expenses }) });
  financieel = mountFinancieel({ root: $('#financieelRoot'), sb, esc, run, toast, openDialog, load, isMissing: () => finMissing,
    get: () => ({ sources: S.fin_sources, mortgage: S.fin_mortgage, snapshots: S.fin_snapshots, settings: S.fin_settings, todos: S.fin_todos }) });
  coouder = mountCoouder({ root: $('#coouderRoot'), sb, esc, run, toast, openDialog, load, getItems: () => S.coouder_dagen, isMissing: () => coMissing });
  lasten = mountLasten({ root: $('#lastenRoot'), sb, esc, run, toast, openDialog, load, getItems: () => S.expenses, isMissing: () => lastenMissing });
  gezond = mountGezond($('#gezondRoot'), { get: healthData, saveWeight, deleteWeight, toggleSport, saveSettings, saveDay, setMinutes, openDialog,
    push: { state: pushState, enable: () => enablePush(sb, userId), disable: () => disablePush(sb), test: () => testPush('test'), week: () => testPush('week') } });
  registerSW();
  route();
  await Promise.all(Object.keys(S).map(load));
  fillShopPick(); route();
  // Live bijwerken
  const timers = {};
  sb.channel('gezin').on('postgres_changes', { event: '*', schema: 'public' }, p => {
    const t = p.table; if (!(t in S)) return;
    clearTimeout(timers[t]);
    timers[t] = setTimeout(async () => { await load(t); if (t === 'catalog_items') fillShopPick(); render(); showNudge(); }, 250);
  }).subscribe();
  // Bijwerken als de app weer naar voren komt (telefoon uit slaapstand)
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState === 'visible') { await Promise.all(Object.keys(S).map(load)); fillShopPick(); render(); showNudge(); }
  });
}

// ---------- Zoeken door de hele app ----------
// Tik op een resultaat: naar het juiste scherm, filters daar uit, en dan het item openen (notitie, klus, bon, vaste last, recept)
// of in beeld schuiven met een korte gloed (nummer om te bellen, regel op de lijst, cadeau).
let revealNext = null;
$('#searchBtn').addEventListener('click', () => { if (current() === 'zoeken') zoeken.focus(); else location.hash = 'zoeken'; });
function openItem(view, item, q) {
  if (view === 'recepten' && item) recepten.show(item.id);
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
  if (view === 'recepten') return;
  const id = CSS.escape(item.id);
  const el = view === 'cadeaus' ? sec.querySelector(item._list ? `.gift[data-id="${id}"]` : `[data-item="${id}"]`) : sec.querySelector(`[data-id="${id}"]`);
  if (!el) { toast('Niet gevonden, misschien net verwijderd'); return; }
  const det = el.closest('details'); if (det) det.open = true;
  el.scrollIntoView({ block: 'center' });
  el.classList.remove('zk-flash'); void el.offsetWidth; el.classList.add('zk-flash');
  setTimeout(() => el.classList.remove('zk-flash'), 2600);
  if (OPEN_DIALOG.includes(view)) { const b = el.querySelector('[data-act=edit],[data-act=open]'); if (b) b.click(); }
}

// ---------- Gezond (gewicht en sport, alleen eigen gegevens) ----------
function healthData() {
  return { missing: HEALTH.some(t => healthMissing[t]), weights: S.weight_log.filter(r => r.owner === userId), sport: S.sport_log.filter(r => r.owner === userId), settings: S.health_settings.find(r => r.owner === userId),
    days: S.health_day.filter(r => r.owner === userId), daysMissing: healthDayMissing };
}
// Water en snacks per dag (health_day). Eerst lokaal bijwerken, zodat tikken meteen zichtbaar is.
async function saveDay(day, v) {
  const cur = S.health_day.find(r => r.owner === userId && r.day === day);
  const row = { owner: userId, day, water: cur?.water ?? 0, snacks: cur?.snacks ?? {}, sleep: cur?.sleep ?? null, waist_cm: cur?.waist_cm ?? null, sleep_hours: cur?.sleep_hours ?? null, sleep_note: cur?.sleep_note ?? null, ...v, updated_at: new Date().toISOString() };
  if (cur) Object.assign(cur, row); else S.health_day.push(row);
  if (!await run(sb.from('health_day').upsert(row), '')) await load('health_day');
}
async function saveWeight(day, kg) {
  const ok = await run(sb.from('weight_log').upsert({ owner: userId, day, kg }), 'Gewicht opgeslagen');
  if (ok) { await load('weight_log'); showNudge(); } return ok;
}
async function deleteWeight(day) {
  if (await run(sb.from('weight_log').delete().eq('owner', userId).eq('day', day), 'Gewicht gewist')) await load('weight_log');
}
async function toggleSport(day, kind, on) {
  const q = on ? sb.from('sport_log').upsert({ owner: userId, day, kind }) : sb.from('sport_log').delete().eq('owner', userId).eq('day', day).eq('kind', kind);
  if (await run(q, on ? 'Lekker bezig!' : '')) { await load('sport_log'); showNudge(); }
}
// Optioneel: hoeveel minuten gewandeld of gelopen (sport_log.minutes); het vinkje blijft gewoon staan
async function setMinutes(day, kind, minutes) {
  if (await run(sb.from('sport_log').upsert({ owner: userId, day, kind, minutes }), minutes ? minutes + ' minuten bewaard' : '')) await load('sport_log');
}
async function saveSettings(v, quiet) {
  const ok = await run(sb.from('health_settings').upsert({ owner: userId, ...v, updated_at: new Date().toISOString() }), quiet ? '' : 'Opgeslagen');
  if (ok) { await load('health_settings'); gezond.render(); showNudge(); } return ok;
}
// Duwtje bovenaan de app ("Heb je vandaag al bewogen?"); wegtikken geldt voor de rest van de dag
const nudgeKey = id => 'gz-nudge-' + iso(new Date()) + '-' + id;
function showNudge() {
  const el = $('#nudge'); if (!el || !userId) return;
  const h = healthData(), n = current() === 'gezond' || h.missing ? null : nudge(h);
  let hidden = false; try { hidden = n && localStorage.getItem(nudgeKey(n.id)); } catch (e) {}
  el.hidden = !n || !!hidden;
  if (n && !hidden) { $('#nudgeText').textContent = n.text; el.dataset.id = n.id; }
}
$('#nudgeGo').addEventListener('click', () => { location.hash = 'gezond'; });
$('#nudgeClose').addEventListener('click', () => { try { localStorage.setItem(nudgeKey($('#nudge').dataset.id), '1'); } catch (e) {} showNudge(); });
setInterval(showNudge, 5 * 60 * 1000);

// ---------- Weekmenu ----------
function getPlan() { const row = S.menu_plan.find(r => r.id === MENU_ID); return row ? cleanPlan(row.plan) : freshPlan(); }
let planTimer;
function setPlan(plan) {
  const row = S.menu_plan.find(r => r.id === MENU_ID);
  if (row) row.plan = plan; else S.menu_plan.push({ id: MENU_ID, plan });
  clearTimeout(planTimer);
  planTimer = setTimeout(() => run(sb.from('menu_plan').upsert({ id: MENU_ID, plan, updated_at: new Date().toISOString() })), 600);
}
// Eigen standaardmenu (via "Maak standaardmenu"); zonder opgeslagen versie geldt het ingebouwde standaardmenu
const DEFAULT_ID = MENU_ID + '-standaard';
function getDefault() { const row = S.menu_plan.find(r => r.id === DEFAULT_ID); return row ? cleanPlan(row.plan) : freshPlan(); }
function setDefault(plan) {
  const row = S.menu_plan.find(r => r.id === DEFAULT_ID);
  if (row) row.plan = plan; else S.menu_plan.push({ id: DEFAULT_ID, plan });
  run(sb.from('menu_plan').upsert({ id: DEFAULT_ID, plan, updated_at: new Date().toISOString() }));
  toast('Opgeslagen als standaardmenu');
}
const EATEN_ID = MENU_ID + '-gegeten';
function getEaten() { const row = S.menu_plan.find(r => r.id === EATEN_ID); return row && row.plan && !Array.isArray(row.plan) ? row.plan : {}; }
function setEaten(obj) {
  const row = S.menu_plan.find(r => r.id === EATEN_ID);
  if (row) row.plan = obj; else S.menu_plan.push({ id: EATEN_ID, plan: obj });
  run(sb.from('menu_plan').upsert({ id: EATEN_ID, plan: obj, updated_at: new Date().toISOString() }));
}
// Vaste avondmaaltijden (gedeelde ideeënlijst); zonder opgeslagen versie gelden de ingebouwde gerechten
const DISHES_ID = MENU_ID + '-gerechten';
function getDishes() { const row = S.menu_plan.find(r => r.id === DISHES_ID); return cleanDishes(row ? row.plan : null); }
function setDishes(list) {
  const row = S.menu_plan.find(r => r.id === DISHES_ID);
  if (row) row.plan = list; else S.menu_plan.push({ id: DISHES_ID, plan: list });
  run(sb.from('menu_plan').upsert({ id: DISHES_ID, plan: list, updated_at: new Date().toISOString() }));
}
// Zelfde product = zelfde naam zonder de Spaanse naam tussen haakjes ("Kipfilet (la pechuga de pollo)" = "Kipfilet",
// maar "Kipfilet (beleg)" blijft apart)
const shopKey = n => String(n).toLowerCase().replace(/\s*\((el|la|los|las|un|una|unos|unas) [^)]*\)/g, '').replace(/\s+/g, ' ').trim();
// Hoeveelheden samenvoegen; twee keer precies hetzelfde wordt "2× ..."
const joinQty = (...parts) => {
  const m = new Map(); parts.filter(Boolean).forEach(q => m.set(q, (m.get(q) || 0) + 1));
  return [...m].map(([q, n]) => (n > 1 ? n + '× ' : '') + q).join(' + ');
};
// Zet producten op de lijst zonder dubbele items. Dubbel binnen de nieuwe lijst: één regel, hoeveelheden samen.
// Staat het al open op de lijst: bij een recept komt de hoeveelheid bij die regel (één keer), bij het menu blijft die regel zoals hij is.
// Wat al in de kar ligt, telt niet mee. Geeft { added, merged } terug, of null als het misging.
async function addShopping(items, source) {
  const batch = new Map();
  items.forEach(i => {
    const k = shopKey(i.name), cur = batch.get(k);
    if (!cur) batch.set(k, { name: i.name, parts: [i.qty], category: i.category || 'Overig' });
    else { cur.parts.push(i.qty); if (i.name.length > cur.name.length) { cur.name = i.name; cur.category = i.category || cur.category; } }
  });
  batch.forEach(i => { i.qty = joinQty(...i.parts); delete i.parts; });
  const open = new Map(S.shopping_items.filter(i => !i.checked).map(i => [shopKey(i.name), i]));
  const fresh = [], merged = [];
  batch.forEach((i, k) => { const ex = open.get(k); if (ex) merged.push([ex, i]); else fresh.push(i); });
  if (fresh.length && !await run(sb.from('shopping_items').insert(fresh.map(i => ({ ...i, source }))))) return null;
  // Hetzelfde recept nog een keer: die hoeveelheid staat er al bij, dus niet verdubbelen
  if (source !== 'menu') for (const [ex, i] of merged) if (i.qty && !(ex.qty || '').includes(i.qty)) await run(sb.from('shopping_items').update({ qty: joinQty(ex.qty, i.qty) }).eq('id', ex.id));
  await load('shopping_items');
  return { added: fresh.length, merged: merged.length };
}
const shopMsg = (r, wat) => (r.added ? r.added + ' ' + wat + ' op de lijst gezet' : 'Niets nieuws op de lijst')
  + (r.merged ? ', ' + r.merged + (r.merged === 1 ? ' stond' : ' stonden') + ' er al op' : '');
// Ingrediënten uit het receptenboekje: komen erbij (source 'recept'), de rest van de lijst blijft staan
async function recipeToShopping(items) {
  const r = await addShopping(items, 'recept'); if (!r) return false;
  toast(shopMsg(r, 'ingrediënten'));
  return true;
}
// Het hele weekmenu (7 dagen vooruit). Wat het menu eerder neerzette en nog open staat, wordt vervangen,
// zodat nog een keer tikken na een wijziging niets dubbel zet. Dagen met een recept nemen de ingrediënten van dat recept mee.
async function menuToShopping() {
  const items = menuShopping(getPlan(), id => { const x = recipeById(id); return x ? recipeShopping(x) : null; });
  if (!await run(sb.from('shopping_items').delete().eq('source', 'menu').eq('checked', false))) return;
  S.shopping_items = S.shopping_items.filter(i => i.source !== 'menu' || i.checked);
  const r = await addShopping(items, 'menu'); if (!r) return;
  toast(shopMsg(r, 'producten uit het menu'));
  location.hash = 'boodschappen';
}

// ---------- Boodschappen ----------
function fillShopForm() {
  $('#shopCat').innerHTML = CAT_ORDER.map(c => `<option${c === 'Overig' ? ' selected' : ''}>${c}</option>`).join('');
  fillShopPick();
}
function fillShopPick() {
  const sel = $('#shopPick'), keep = sel.value;
  const own = S.catalog_items.map(c => `<option value="c:${esc(c.id)}">${esc(c.name)}</option>`).join('');
  sel.innerHTML = '<option value="">Kies iets of typ zelf…</option>'
    + Object.entries(DEFAULT_CATALOG).map(([cat, list]) => `<optgroup label="${cat}">${list.map(n => `<option value="d:${cat}:${esc(n)}">${esc(n)}</option>`).join('')}</optgroup>`).join('')
    + (own ? `<optgroup label="Onze eigen items">${own}</optgroup>` : '')
    + '<option value="__eigen">Iets anders…</option>';
  if ([...sel.options].some(o => o.value === keep)) sel.value = keep;
}
$('#shopPick').addEventListener('change', e => {
  const custom = e.target.value === '__eigen';
  $('#shopCustom').hidden = !custom;
  if (custom) $('#shopName').focus();
});
$('#shopAdd').addEventListener('submit', async e => {
  e.preventDefault();
  const v = $('#shopPick').value; let name = '', category = 'Overig';
  if (v === '__eigen') {
    name = $('#shopName').value.trim(); category = $('#shopCat').value;
    if (!name) { $('#shopName').focus(); return; }
    if ($('#shopRemember').checked && !S.catalog_items.some(c => c.name.toLowerCase() === name.toLowerCase()))
      run(sb.from('catalog_items').insert({ name, category }));
  } else if (v.startsWith('d:')) { const [, cat, ...rest] = v.split(':'); category = cat; name = rest.join(':'); }
  else if (v.startsWith('c:')) { const c = S.catalog_items.find(x => x.id === v.slice(2)); if (c) { name = c.name; category = c.category; } }
  if (!name) { toast('Kies eerst wat er op de lijst moet'); return; }
  const row = { name, category, qty: $('#shopQty').value.trim(), source: 'eigen' };
  if (await run(sb.from('shopping_items').insert(row))) {
    await load('shopping_items'); renderShop(); toast(name + ' toegevoegd');
    $('#shopPick').value = ''; $('#shopQty').value = ''; $('#shopName').value = ''; $('#shopCustom').hidden = true;
  }
});
function itemRow(i) {
  const meta = i.qty || '';
  return `<li class="item${i.checked ? ' done' : ''}" data-id="${esc(i.id)}">
    <button class="tick" data-act="tick" aria-label="${i.checked ? 'Niet afgevinkt maken' : 'Afvinken'}: ${esc(i.name)}"><span>${ICON_CHECK}</span></button>
    <div class="txt" data-act="tick"><b>${esc(i.name)}</b>${meta ? `<small>${esc(meta)}</small>` : ''}</div>
    <button class="mini${i.recurring ? ' on' : ''}" data-act="repeat" aria-pressed="${!!i.recurring}" aria-label="Elke week" title="Elke week terug">${ICON_REPEAT}</button>
    <button class="mini" data-act="del" aria-label="Verwijderen: ${esc(i.name)}">${ICON_X}</button></li>`;
}
function renderShop() {
  const items = S.shopping_items;
  const open = items.filter(i => !i.checked), done = items.filter(i => i.checked);
  const groups = CAT_ORDER.map(c => [c, open.filter(i => (CAT_ORDER.includes(i.category) ? i.category : 'Overig') === c)]).filter(g => g[1].length);
  $('#shopList').innerHTML = (open.length
    ? groups.map(([c, list]) => `<div class="group"><h3>${esc(c)}</h3><ul class="items">${list.map(itemRow).join('')}</ul></div>`).join('')
    : `<p class="empty">${S.shopping_items.length ? 'Alles is binnen. Lekker gewerkt!' : 'De lijst is nog leeg. Voeg hierboven iets toe of zet het weekmenu op de lijst.'}</p>`)
    + (done.length ? `<div class="cart-head"><h3>In de kar (${done.length})</h3></div><ul class="items">${done.map(itemRow).join('')}</ul>` : '');
}
$('#shopList').addEventListener('click', async e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const id = el.closest('.item').dataset.id, it = S.shopping_items.find(i => i.id === id); if (!it) return;
  const act = el.dataset.act;
  if (act === 'tick') { it.checked = !it.checked; renderShop(); run(sb.from('shopping_items').update({ checked: it.checked }).eq('id', id)); }
  if (act === 'repeat') { it.recurring = !it.recurring; renderShop(); run(sb.from('shopping_items').update({ recurring: it.recurring }).eq('id', id), it.recurring ? 'Komt elke week terug' : 'Niet meer elke week'); }
  if (act === 'del') { S.shopping_items = S.shopping_items.filter(i => i.id !== id); renderShop(); run(sb.from('shopping_items').delete().eq('id', id)); }
});
$('#shopNewWeek').addEventListener('click', e => confirmTwice(e.currentTarget, 'Nieuwe week', async () => {
  await run(sb.from('shopping_items').delete().eq('checked', true).eq('recurring', false));
  await run(sb.from('shopping_items').update({ checked: false }).eq('recurring', true));
  await load('shopping_items'); renderShop(); toast('Klaar voor een nieuwe week');
}));
$('#shopClear').addEventListener('click', e => {
  if (!S.shopping_items.length) { toast('De lijst is al leeg'); return; }
  confirmTwice(e.currentTarget, 'Lijst leegmaken', async () => {
    // Alles van de lijst af, ook "In de kar" en "elke week". De keuzelijst (catalog_items) blijft staan.
    if (!await run(sb.from('shopping_items').delete().not('id', 'is', null))) return;
    await load('shopping_items'); renderShop(); toast('De lijst is leeg');
  });
});
$('#shopShare').addEventListener('click', async () => {
  const open = S.shopping_items.filter(i => !i.checked);
  if (!open.length) { toast('Er staat niets open op de lijst'); return; }
  const cat = i => (CAT_ORDER.includes(i.category) ? i.category : 'Overig');
  const text = 'Boodschappen\n' + CAT_ORDER.map(c => {
    const l = open.filter(i => cat(i) === c); return l.length ? `\n${c}\n` + l.map(i => '- ' + i.name + (i.qty ? ' (' + i.qty + ')' : '')).join('\n') : '';
  }).join('');
  try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast('Lijst gekopieerd'); } }
  catch (err) { if (err && err.name !== 'AbortError') toast('Delen lukte niet'); }
});

// ---------- Dialoog ----------
function openDialog({ title, fields, onSave, onDelete }) {
  const dlg = $('#dlg');
  $('#dlgTitle').textContent = title;
  $('#dlgFields').innerHTML = fields.map(f => {
    const id = 'f-' + f.name, v = esc(f.value ?? '');
    if (f.type === 'textarea') return `<label for="${id}">${f.label}<textarea id="${id}" name="${f.name}">${v}</textarea></label>`;
    if (f.type === 'select') return `<label for="${id}">${f.label}<select id="${id}" name="${f.name}">${f.options.map(o => `<option${o === f.value ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
    if (f.type === 'file') return `<label for="${id}">${f.label}<input id="${id}" name="${f.name}" type="file" accept="${esc(f.accept || 'image/*')}"></label>`;
    if (f.type === 'checkbox') return `<label class="check" style="margin-bottom:12px"><input type="checkbox" name="${f.name}"${f.value ? ' checked' : ''}> ${f.label}</label>`;
    return `<label for="${id}">${f.label}<input id="${id}" name="${f.name}" type="${f.type || 'text'}" value="${v}"${f.required ? ' required' : ''}${f.inputmode ? ` inputmode="${f.inputmode}"` : ''}${f.list ? ` list="${id}-list"` : ''} autocomplete="off">${f.list ? `<datalist id="${id}-list">${f.list.map(o => `<option value="${esc(o)}">`).join('')}</datalist>` : ''}</label>`;
  }).join('');
  const del = $('#dlgDelete'); del.hidden = !onDelete; del.textContent = 'Verwijderen'; delete del.dataset.sure; del.classList.remove('sure');
  del.onclick = () => confirmTwice(del, 'Verwijderen', async () => { dlg.close(); await onDelete(); });
  $('#dlgCancel').onclick = () => dlg.close();
  $('#dlgForm').onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData($('#dlgForm')), out = {};
    fields.forEach(f => { out[f.name] = f.type === 'checkbox' ? fd.has(f.name) : f.type === 'file' ? (fd.get(f.name)?.size ? fd.get(f.name) : null) : String(fd.get(f.name) ?? '').trim(); });
    if (await onSave(out) !== false) dlg.close();
  };
  dlg.showModal();
  const first = $('#dlgFields input, #dlgFields textarea'); if (first && !fields[0].value) first.focus();
}

// ---------- Notities ----------
let archiveOpen = false;
function noteRow(n) {
  return `<div class="note-row${n.done ? ' done' : ''}" data-id="${esc(n.id)}">
    <button class="tick" data-act="done" aria-label="${n.done ? 'Terugzetten' : 'Afvinken'}: ${esc(n.title || 'notitie')}"><span>${ICON_CHECK}</span></button>
    <button class="note" data-act="open">${n.pinned && !n.done ? '<span class="pin">Vastgezet</span>' : ''}<b>${esc(n.title || 'Zonder titel')}</b>${n.body ? `<p>${esc(n.body)}</p>` : ''}${n.done && n.done_at ? `<small class="mut">Afgerond op ${new Date(n.done_at).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long' })}</small>` : ''}</button>
    ${n.done ? '' : `<button class="mini pinbtn${n.pinned ? ' on' : ''}" data-act="pin" aria-pressed="${!!n.pinned}" aria-label="${n.pinned ? 'Losmaken' : 'Vastzetten'}: ${esc(n.title || 'notitie')}" title="${n.pinned ? 'Losmaken' : 'Bovenaan vastzetten'}">${ICON_PIN}</button>`}
  </div>`;
}
function renderNotes() {
  const q = $('#noteSearch').value.trim().toLowerCase();
  const all = S.notes.filter(n => !q || (n.title + ' ' + n.body).toLowerCase().includes(q));
  const open = all.filter(n => !n.done).sort((a, b) => (b.pinned - a.pinned) || (b.updated_at > a.updated_at ? 1 : -1));
  const done = all.filter(n => n.done).sort((a, b) => ((b.done_at || '') > (a.done_at || '') ? 1 : -1));
  $('#noteList').innerHTML = (open.length ? open.map(noteRow).join('')
    : `<p class="empty">${q ? 'Niets gevonden.' : done.length ? 'Alles afgerond. Netjes!' : 'Nog geen notities. Denk aan to-do\'s, recepten of wat de loodgieter zei.'}</p>`)
    + (done.length ? `<details class="archive"${archiveOpen || q ? ' open' : ''}><summary>Archief (${done.length})</summary>${done.map(noteRow).join('')}</details>` : '');
  const d = $('#noteList .archive'); if (d) d.addEventListener('toggle', () => { archiveOpen = d.open; });
}
$('#noteSearch').addEventListener('input', renderNotes);
function editNote(n = {}) {
  openDialog({
    title: n.id ? 'Notitie' : 'Nieuwe notitie',
    fields: [{ name: 'title', label: 'Titel', value: n.title }, { name: 'body', label: 'Tekst', type: 'textarea', value: n.body }, { name: 'pinned', label: 'Bovenaan vastzetten', type: 'checkbox', value: n.pinned }],
    onSave: async v => {
      if (!v.title && !v.body) return;
      const row = { ...v, updated_at: new Date().toISOString() };
      const ok = await run(n.id ? sb.from('notes').update(row).eq('id', n.id) : sb.from('notes').insert(row));
      if (ok) { await load('notes'); renderNotes(); } return ok;
    },
    onDelete: n.id ? async () => { await run(sb.from('notes').delete().eq('id', n.id), 'Notitie verwijderd'); await load('notes'); renderNotes(); } : null
  });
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
  n.done = !n.done; n.done_at = n.done ? new Date().toISOString() : null;
  renderNotes();
  run(sb.from('notes').update({ done: n.done, done_at: n.done_at }).eq('id', n.id), n.done ? 'Afgerond en naar het archief' : 'Teruggezet');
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
