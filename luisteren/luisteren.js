// Luisterboeken: de kinderpagina bij Voorlezen (gezin/luisteren/). Met #beheer (knop "Luisterboeken beheren" in Beheer op de
// familiepagina) is het de beheerpagina voor de ouders: boek toevoegen, opnemen of geluidsbestand kiezen, kaft, volgorde. Daarvoor
// is het vinkje Gezin nodig (schrijven mag alleen met Gezin, zie RLS op read_books). Eigen tegel op familie.vandokkumburg.com met app-id 'luisteren',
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
const beheer = location.hash === '#beheer';
window.addEventListener('hashchange', () => location.reload());

// Dialoog: zelfde als in app.js van Gezin
function confirmTwice(btn, label, fn) {
  if (btn.dataset.sure) { delete btn.dataset.sure; btn.classList.remove('sure'); btn.textContent = label; fn(); return; }
  btn.dataset.sure = 1; btn.classList.add('sure'); btn.textContent = 'Zeker? Tik nog een keer';
  setTimeout(() => { if (btn.dataset.sure) { delete btn.dataset.sure; btn.classList.remove('sure'); btn.textContent = label; } }, 3000);
}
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


async function load() {
  if (offline) { books = lees(uid, 'read_books') || []; return; }
  const { data, error } = await sb.from('read_books').select('*').order('position');
  if (error) { if (netwerkFout(error)) books = lees(uid, 'read_books') || books; else missing = true; return; }
  books = data || []; missing = false; bewaar(uid, 'read_books', books);
}
async function run(promise, okMsg) {
  if (!beheer) { toast('Hier kun je alleen luisteren'); return false; }
  if (offline) { toast('Geen internet: wijzigen kan alleen online'); return false; }
  const { error } = await promise;
  if (error) { toast(netwerkFout(error) ? 'Geen internet: wijzigen kan alleen online' : 'Niet gelukt: ' + error.message); return false; }
  if (okMsg) toast(okMsg);
  return true;
}

async function start() {
  vl = mountVoorlezen({ root: $('#luRoot'), sb, esc, run, toast, openDialog, load: async () => { await load(); }, getBooks: () => books, isMissing: () => missing, kid: !beheer });
  await load(); vl.render();
  if (!offline) sb.channel('luisteren').on('postgres_changes', { event: '*', schema: 'public', table: 'read_books' }, async () => { await load(); vl.render(); }).subscribe();
  document.addEventListener('visibilitychange', async () => { if (document.visibilityState === 'visible' && !offline) { await load(); vl.render(); } });
  navigator.storage?.persist?.().catch(() => {});
}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js', { scope: '../', updateViaCache: 'none' }).catch(() => {});
bereikbaar(gedeeld.SUPABASE_URL, gedeeld.SUPABASE_KEY).then(async ok => {
  if (beheer) {
    document.title = 'Luisterboeken beheren';
    $('.top h1').textContent = '🎧 Luisterboeken beheren';
    const home = $('.top .icon-btn'); home.href = 'https://familie.vandokkumburg.com/#beheer'; home.setAttribute('aria-label', 'Terug naar Beheer');
    $('#luUitleg').hidden = false;
  }
  if (ok) { const ik = await gedeeld.eisToegang(beheer ? 'gezin' : 'luisteren'); uid = ik.id || bekendeGebruiker('luisteren'); offline = !!ik.offline; }
  else {
    uid = bekendeGebruiker(beheer ? 'gezin' : 'luisteren');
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
