// Tegel Documenten: paspoorten, NIE/TIE, rijbewijzen, zorgpassen, verzekeringen. Gevoelig: alleen na inloggen.
// Gedeeld met het gezin. Data: tabel `documents`; bestanden (foto's of pdf) in de privé-bucket `documenten`,
// pad `<id>/<uuid>.jpg|pdf`, getoond via tijdelijke links (createSignedUrls, 10 minuten). Zie supabase/schema.sql.
// Per document een verloopdatum (optioneel): binnen remind_days staat hij bovenaan, en gezond-push stuurt een seintje.

const BUCKET = 'documenten';
const MAX_PX = 2200;                 // scherp genoeg om een paspoort of polis te lezen
const MAX_MB = 10;
const LINK_SEC = 600;                // tijdelijke link: 10 minuten
export const KINDS = ['Paspoort', 'ID-kaart', 'NIE / TIE', 'Rijbewijs', 'Zorgpas', 'Verzekering', 'Kentekenbewijs', 'Geboorteakte', 'Diploma', 'Contract', 'Overig'];
export const REMIND = [[0, 'Geen seintje'], [30, '1 maand vooraf'], [60, '2 maanden vooraf'], [90, '3 maanden vooraf'], [180, '6 maanden vooraf']];
const DEF_REMIND = 90;
const PREF = 'doc-person';           // gekozen gezinslid, per toestel

const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const today = () => iso(new Date());
const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const fmt = s => parse(s).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' });

export function left(s, t0 = today()) {
  const d = daysBetween(t0, s);
  if (d < 0) return 'verlopen';
  if (d === 0) return 'laatste dag!';
  if (d < 14) return `nog ${d} dagen`;
  if (d < 70) return `nog ${Math.round(d / 7)} weken`;
  if (d < 730) return `nog ${Math.round(d / 30.4)} maanden`;
  return `nog ${Math.floor(d / 365.25)} jaar`;
}
// Status: verlopen, bijna (binnen remind_days, of 90 dagen als er geen seintje is), ok, of '' zonder datum
export function status(r, t0 = today()) {
  if (!r.expires_on) return '';
  const d = daysBetween(t0, r.expires_on);
  if (d < 0) return 'gone';
  return d <= (r.remind_days || DEF_REMIND) ? 'soon' : 'ok';
}
const files = r => Array.isArray(r.files) ? r.files : [];

// Foto verkleinen naar JPEG (ook HEIC van de iPhone). Lukt het niet, dan het origineel.
async function shrink(file) {
  try {
    const url = URL.createObjectURL(file);
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
    const k = Math.min(1, MAX_PX / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.85));
    if (blob) return blob;
  } catch { /* origineel gebruiken */ }
  return file;
}
const isPdf = f => f.type === 'application/pdf' || /\.pdf$/i.test(f.name || '');

const ICON_DOC = '<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M8 17h8"/></svg>';
const ICON_PDF = '<svg viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><text x="12.5" y="17" font-size="6" font-weight="800" text-anchor="middle" fill="currentColor" stroke="none">PDF</text></svg>';
const ICON_EDIT = '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>';

// ctx: { root, sb, esc, run, toast, openDialog, load, getItems, getPeople, isMissing }
export function mountDocumenten(ctx) {
  const { root, sb, esc, run, toast } = ctx;
  root.innerHTML = `<div class="row2"><input type="search" id="docSearch" placeholder="Zoeken" aria-label="Zoeken in documenten">
    <button class="btn primary" data-act="new">Document toevoegen</button></div>
    <div class="chips task-who" id="docWho" role="group" aria-label="Van wie"></div><div class="list" id="docList"></div>`;
  const list = root.querySelector('#docList'), search = root.querySelector('#docSearch'), who = root.querySelector('#docWho');
  const urls = new Map();   // pad -> { url, exp }
  let person = localStorage.getItem(PREF) || '';

  // Gezinsleden: uit Financieel/Taken (getPeople) plus wie al documenten heeft; Samen achteraan
  function people() {
    const set = new Set([...(ctx.getPeople() || []), ...ctx.getItems().map(r => r.person)].filter(n => n && n !== 'Samen'));
    return [...set, 'Samen'];
  }

  function row(r) {
    const st = status(r), fs = files(r), first = fs[0];
    const thumb = !first ? ICON_DOC : first.type === 'pdf' ? ICON_PDF : `<img alt="" data-path="${esc(first.path)}">`;
    return `<div class="rc doc ${st}" data-id="${esc(r.id)}">
      <button class="rc-photo" data-act="view" aria-label="${fs.length ? 'Openen' : 'Foto of pdf toevoegen'}: ${esc(r.title)}">${thumb}${fs.length > 1 ? `<i class="doc-n">${fs.length}</i>` : ''}</button>
      <button class="txt" data-act="view"><b>${esc(r.title)}</b>
        <small>${[r.kind !== 'Overig' && r.kind, r.person, r.doc_number].filter(Boolean).map(esc).join(' · ')}</small>
        ${r.expires_on ? `<small class="wt">Geldig tot ${esc(fmt(r.expires_on))} · <span>${esc(left(r.expires_on))}</span></small>` : ''}
        ${r.note ? `<small class="note-txt">${esc(r.note)}</small>` : ''}</button>
      <button class="mini" data-act="edit" aria-label="Bewerken: ${esc(r.title)}">${ICON_EDIT}</button>
    </div>`;
  }

  function render() {
    if (ctx.isMissing()) { who.innerHTML = ''; list.innerHTML = '<p class="empty">De documenten staan nog niet in de database. Zodra die is klaargezet, kun je hier paspoorten, NIE’s en polissen bewaren.</p>'; return; }
    const ps = people();
    if (person && !ps.includes(person)) person = '';
    who.innerHTML = ps.length > 1 ? ['', ...ps].map(p => `<button class="chip${person === p ? ' on' : ''}" data-act="who" data-p="${esc(p)}" aria-pressed="${person === p}">${esc(p || 'Iedereen')}</button>`).join('') : '';
    const items = ctx.getItems();
    if (!items.length) { list.innerHTML = '<p class="empty">Nog geen documenten. Maak een foto van je paspoort, NIE of rijbewijs (voor- en achterkant), of kies een pdf van je verzekering. Dan heb je ze altijd bij de hand, ook bij de gestoría of het consultorio.</p>'; return; }
    const q = search.value.trim().toLowerCase();
    const all = items.filter(r => (!person || r.person === person) && (!q || [r.title, r.kind, r.person, r.doc_number, r.note].join(' ').toLowerCase().includes(q)));
    if (!all.length) { list.innerHTML = '<p class="empty">Niets gevonden.</p>'; return; }
    const soon = all.filter(r => status(r) === 'soon' || status(r) === 'gone').sort((a, b) => a.expires_on < b.expires_on ? -1 : 1);
    const rest = all.filter(r => !soon.includes(r));
    const ki = k => { const i = KINDS.indexOf(k); return i < 0 ? 99 : i; };
    const byKind = (a, b) => ki(a.kind) - ki(b.kind) || a.title.localeCompare(b.title, 'nl');
    // Groepen per gezinslid (bij Iedereen), in de volgorde van people()
    const groups = person ? [[person, rest]] : ps.map(p => [p, rest.filter(r => r.person === p)]);
    list.innerHTML =
      (soon.length ? `<div class="task-alert">${soon.length === 1 ? '1 document verloopt' : soon.length + ' documenten verlopen'} binnenkort of is al verlopen</div>
        <div class="group g-due"><h3>Verloopt binnenkort</h3>${soon.map(row).join('')}</div>` : '')
      + groups.filter(([, l]) => l.length).map(([p, l]) => `<div class="group"><h3>${esc(p)}</h3>${l.sort(byKind).map(row).join('')}</div>`).join('');
    thumbs();
  }

  async function signed(paths) {
    const now = Date.now(), need = paths.filter(p => !(urls.get(p)?.exp > now));
    if (need.length) {
      const { data } = await sb.storage.from(BUCKET).createSignedUrls(need, LINK_SEC);
      (data || []).forEach(x => { if (x.signedUrl) urls.set(x.path, { url: x.signedUrl, exp: now + (LINK_SEC - 60) * 1e3 }); });
    }
    return p => urls.get(p)?.url;
  }
  async function thumbs() {
    const imgs = [...list.querySelectorAll('img[data-path]')]; if (!imgs.length) return;
    const get = await signed([...new Set(imgs.map(i => i.dataset.path))]);
    imgs.forEach(i => { const u = get(i.dataset.path); if (u && i.src !== u) i.src = u; });
  }

  // Bekijken: alle bestanden onder elkaar (foto's groot, pdf als knop), met Openen per bestand
  async function view(r) {
    const fs = files(r);
    if (!fs.length) { edit(r); return; }
    const get = await signed(fs.map(f => f.path));
    if (fs.some(f => !get(f.path))) { toast('Bestand laden mislukt'); return; }
    const ov = document.createElement('div');
    ov.className = 'photo-view doc-view'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', r.title);
    ov.innerHTML = `<div class="dv-head"><b>${esc(r.title)}</b>${r.doc_number ? `<small>Nummer: <span class="dv-num">${esc(r.doc_number)}</span></small>` : ''}</div>
      <div class="dv-files">${fs.map((f, i) => f.type === 'pdf'
        ? `<a class="dv-pdf" href="${esc(get(f.path))}" target="_blank" rel="noopener">${ICON_PDF}<span>${esc(f.name || 'Document ' + (i + 1))}</span><b>Open pdf</b></a>`
        : `<a class="dv-img" href="${esc(get(f.path))}" target="_blank" rel="noopener"><img src="${esc(get(f.path))}" alt="${esc(r.title)}, ${i + 1} van ${fs.length}"></a>`).join('')}</div>
      <div class="pv-bar"><button class="btn" type="button" data-x="edit">Bewerken</button><button class="btn primary" type="button" data-x="close">Sluiten</button></div>`;
    ov.addEventListener('click', e => {
      const b = e.target.closest('[data-x]'); if (!b) return;
      ov.remove(); if (b.dataset.x === 'edit') edit(r);
    });
    document.body.appendChild(ov);
  }

  async function upload(id, file) {
    const pdf = isPdf(file);
    const blob = pdf ? file : await shrink(file);
    if (blob.size > MAX_MB * 1024 * 1024) { toast(`Het bestand is te groot (max. ${MAX_MB} MB)`); return null; }
    const path = `${id}/${crypto.randomUUID()}.${pdf ? 'pdf' : 'jpg'}`;
    const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: pdf ? 'application/pdf' : (blob.type || 'image/jpeg') });
    if (error) { toast('Opslaan mislukt: ' + error.message); return null; }
    return { path, type: pdf ? 'pdf' : 'image', name: String(file.name || '').slice(0, 80) };
  }

  function edit(r = {}) {
    const fs = files(r), remind = r.id ? r.remind_days : DEF_REMIND;
    const ps = people();
    const fields = [
      { name: 'file1', label: fs.length ? 'Nog een foto of pdf toevoegen (optioneel)' : 'Foto of pdf (bijv. de voorkant)', type: 'file', accept: 'image/*,application/pdf' },
      { name: 'file2', label: fs.length ? 'En nog een (optioneel)' : 'Tweede foto of pdf (optioneel, bijv. de achterkant)', type: 'file', accept: 'image/*,application/pdf' },
      { name: 'kind', label: 'Soort', type: 'select', options: KINDS, value: r.kind || KINDS[0] },
      { name: 'person', label: 'Van wie?', value: r.person || person || ps[0] || 'Samen', list: ps, required: true },
      { name: 'title', label: 'Naam (leeg = soort + naam, bijv. "Paspoort Frans")', value: r.title || '' },
      { name: 'doc_number', label: 'Documentnummer (optioneel)', value: r.doc_number },
      { name: 'expires_on', label: 'Geldig tot (optioneel)', type: 'date', value: r.expires_on || '' },
      { name: 'remind', label: 'Seintje vooraf', type: 'select', options: REMIND.map(x => x[1]), value: (REMIND.find(x => x[0] === remind) || REMIND[3])[1] },
      { name: 'note', label: 'Notitie (optioneel, bijv. waar het origineel ligt)', value: r.note },
      ...fs.map((f, i) => ({ name: 'del' + i, label: `Verwijder ${f.type === 'pdf' ? 'pdf' : 'foto'} ${i + 1}${f.name ? ' (' + esc(f.name) + ')' : ''}`, type: 'checkbox' }))
    ];
    ctx.openDialog({
      title: r.id ? 'Document bewerken' : 'Nieuw document',
      fields,
      onSave: async v => {
        if (!v.person) { toast('Vul in van wie het document is'); return false; }
        const id = r.id || crypto.randomUUID();
        const keep = fs.filter((f, i) => !v['del' + i]), gone = fs.filter((f, i) => v['del' + i]);
        const added = [];
        for (const f of [v.file1, v.file2].filter(Boolean)) {
          toast('Bestand opslaan…');
          const up = await upload(id, f); if (!up) return false; added.push(up);
        }
        const data = { kind: v.kind, person: v.person.slice(0, 40), title: (v.title || `${v.kind} ${v.person}`).slice(0, 120),
          doc_number: v.doc_number.slice(0, 60), expires_on: v.expires_on || null,
          remind_days: (REMIND.find(x => x[1] === v.remind) || REMIND[3])[0], note: v.note, files: [...keep, ...added] };
        const ok = await run(r.id ? sb.from('documents').update(data).eq('id', r.id) : sb.from('documents').insert({ id, ...data }), r.id ? 'Opgeslagen' : 'Document bewaard');
        if (!ok) { if (added.length) await sb.storage.from(BUCKET).remove(added.map(f => f.path)); return false; }
        if (gone.length) await sb.storage.from(BUCKET).remove(gone.map(f => f.path));
        await ctx.load('documents'); render();
        return true;
      },
      onDelete: r.id ? async () => {
        if (await run(sb.from('documents').delete().eq('id', r.id), 'Document verwijderd') && fs.length) await sb.storage.from(BUCKET).remove(fs.map(f => f.path));
        await ctx.load('documents'); render();
      } : null
    });
  }

  search.addEventListener('input', render);
  root.addEventListener('click', e => {
    const el = e.target.closest('[data-act]'); if (!el) return;
    if (el.dataset.act === 'new') { if (ctx.isMissing()) { toast('De database is nog niet klaar voor documenten'); return; } edit(); return; }
    if (el.dataset.act === 'who') { person = el.dataset.p; localStorage.setItem(PREF, person); render(); return; }
    const r = ctx.getItems().find(x => x.id === el.closest('.rc')?.dataset.id); if (!r) return;
    if (el.dataset.act === 'view') view(r);
    if (el.dataset.act === 'edit') edit(r);
  });

  return { render };
}
