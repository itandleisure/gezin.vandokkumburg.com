// Luisterboeken: de kinderpagina bij Voorlezen (gezin/luisteren/). Eigen tegel op familie.vandokkumburg.com met app-id 'luisteren',
// zodat de kinderen geen toegang tot Gezin nodig hebben. Alleen lezen: tabel read_books en bucket voorlezen (RLS: gezin óf luisteren).
// Zelfde speler, plank en offline bewaren als Gezin › Voorlezen (voorlezen.js met kid: true). Zonder internet: laatst geladen boeken.
import * as gedeeld from 'https://familie.vandokkumburg.com/sessie.js';
import { mountVoorlezen } from '../voorlezen.js';
import { bereikbaar, bekendeGebruiker, bewaar, lees, netwerkFout } from '../offline.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600); }
const sb = gedeeld.sb;
let books = [], missing = false, offline = false, uid = null, vl = null;

async function load() {
  if (offline) { books = lees(uid, 'read_books') || []; return; }
  const { data, error } = await sb.from('read_books').select('*').order('position');
  if (error) { if (netwerkFout(error)) books = lees(uid, 'read_books') || books; else missing = true; return; }
  books = data || []; missing = false; bewaar(uid, 'read_books', books);
}
const run = async () => { toast('Hier kun je alleen luisteren'); return false; };

async function start() {
  vl = mountVoorlezen({ root: $('#luRoot'), sb, esc, run, toast, openDialog: () => {}, load, getBooks: () => books, isMissing: () => missing, kid: true });
  await load(); vl.render();
  if (!offline) sb.channel('luisteren').on('postgres_changes', { event: '*', schema: 'public', table: 'read_books' }, async () => { await load(); vl.render(); }).subscribe();
  document.addEventListener('visibilitychange', async () => { if (document.visibilityState === 'visible' && !offline) { await load(); vl.render(); } });
  navigator.storage?.persist?.().catch(() => {});
}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js', { scope: '../', updateViaCache: 'none' }).catch(() => {});
bereikbaar(gedeeld.SUPABASE_URL, gedeeld.SUPABASE_KEY).then(async ok => {
  if (ok) { const ik = await gedeeld.eisToegang('luisteren'); uid = ik.id || bekendeGebruiker('luisteren'); offline = !!ik.offline; }
  else {
    uid = bekendeGebruiker('luisteren');
    if (!uid) { $('#luRoot').innerHTML = '<p class="empty">Geen internet. Open Luisterboeken één keer met internet, daarna werkt het ook zonder.</p>'; return; }
    offline = true;
  }
  $('#offlineBar').hidden = !offline;
  start();
});
window.addEventListener('online', async () => {
  if (!offline || !(await bereikbaar(gedeeld.SUPABASE_URL, gedeeld.SUPABASE_KEY))) return;
  offline = false; $('#offlineBar').hidden = true; await load(); vl?.render();
});
