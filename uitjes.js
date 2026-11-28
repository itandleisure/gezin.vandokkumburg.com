// Tabblad Uitjes: leuke plekken in de buurt (Axarquía): wandelroutes, stranden, restaurants, fiesta's, speeltuinen.
// Per uitje: naam, soort, plaats, foto, korte omschrijving, geschikte leeftijd, link naar de kaart (Apple Maps)
// en wat het gezin ervan vond (sterren + tekst, datum geweest). Gedeeld met het gezin.
// Data: tabel `outings` (zie supabase/schema.sql). Foto: eigen foto in de private bucket `fotos` onder uitjes/,
// of een link naar een foto op internet (`photo_url`, bijv. van de officiële site).

export const KINDS = ['Wandelen', 'Strand', 'Restaurant', 'Fiesta', 'Speeltuin', 'Overig'];
const KIND_ICON = { Wandelen: '🥾', Strand: '🏖️', Restaurant: '🍽️', Fiesta: '🎉', Speeltuin: '🛝', Overig: '📍' };
const BUCKET = 'fotos';
const KIND_KEY = 'uitjes-soort';
const STARS = ['Nog niet beoordeeld', '★', '★★', '★★★', '★★★★', '★★★★★'];

const ICON_EDIT = '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>';

// Leeftijd als tekst: "alle leeftijden", "tot 10 jaar", "vanaf 6 jaar", "4–12 jaar"
export function ageText(min, max) {
  const a = min == null || min === '' ? null : Number(min), b = max == null || max === '' ? null : Number(max);
  if (a == null && b == null) return 'alle leeftijden';
  if (a == null || a === 0) return b == null ? 'alle leeftijden' : `tot ${b} jaar`;
  if (b == null) return `vanaf ${a} jaar`;
  return `${a}–${b} jaar`;
}
// "2-10", "tot 10", "vanaf 6", "alle", "" -> { min, max }; null bij onzin
export function parseAge(s) {
  const t = String(s || '').toLowerCase().replace(/jaar|jr|\s/g, '');
  if (!t || t === 'alle' || t === 'alleleeftijden' || t === 'iedereen') return { min: null, max: null };
  let m;
  if ((m = t.match(/^(\d{1,2})[-–t/m]+(\d{1,2})$/))) { const a = +m[1], b = +m[2]; return a <= b ? { min: a, max: b } : null; }
  if ((m = t.match(/^tot(\d{1,2})$/))) return { min: null, max: +m[1] };
  if ((m = t.match(/^(vanaf|\+)(\d{1,2})$/)) || (m = t.match(/^()(\d{1,2})\+$/))) return { min: +m[2], max: null };
  return null;
}
// Alleen gewone webadressen als link (geen javascript: e.d.)
export const safeUrl = u => /^https:\/\/[^\s"'<>]+$/i.test(String(u || '').trim()) ? String(u).trim() : '';
// Kaartlink: een ingeplakte link, anders zoeken op naam + plaats in Apple Maps
export const mapHref = o => safeUrl(o.map_url) || 'https://maps.apple.com/?q=' + encodeURIComponent([o.title, o.place || 'Axarquía'].filter(Boolean).join(', '));

async function shrink(file) {
  try {
    const bmp = await createImageBitmap(file);
    const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return (await new Promise(r => c.toBlob(r, 'image/jpeg', 0.8))) || file;
  } catch { return file; }
}

// ctx: { root, sb, esc, run, toast, openDialog, load, getItems, isMissing }
export function mountUitjes(ctx) {
  const { root, sb, esc, run, toast } = ctx;
  root.innerHTML = '<button class="btn primary wide" data-act="new">Uitje toevoegen</button><div class="chips task-who" id="uiKinds"></div><div id="uiList"></div>';
  const list = root.querySelector('#uiList'), kindBar = root.querySelector('#uiKinds');
  let kind = localStorage.getItem(KIND_KEY) || '';
  const urls = {};   // pad -> { url, exp }

  async function signUrls(paths) {
    const need = paths.filter(p => !urls[p] || urls[p].exp < Date.now());
    if (!need.length) return;
    const { data } = await sb.storage.from(BUCKET).createSignedUrls(need, 3600);
    (data || []).forEach(d => { if (d.signedUrl) urls[d.path] = { url: d.signedUrl, exp: Date.now() + 3300e3 }; });
  }
  const photoSrc = o => (o.photo && urls[o.photo]?.url) || safeUrl(o.photo_url);

  function card(o) {
    const src = photoSrc(o);
    const meta = [`${KIND_ICON[o.kind] || '📍'} ${o.kind || 'Overig'}`, o.place, ageText(o.age_min, o.age_max)].filter(Boolean);
    const been = o.visited_on ? new Date(o.visited_on + 'T12:00').toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    return `<article class="ui-card" data-id="${esc(o.id)}">
      <div class="ui-photo${src ? '' : ' none'}">${src ? `<img src="${esc(src)}" alt="${esc(o.title)}" loading="lazy" onerror="this.remove()">` : ''}<span>${KIND_ICON[o.kind] || '📍'}</span></div>
      <div class="ui-body">
        <h3>${esc(o.title)}</h3>
        <small class="ui-meta">${meta.map(esc).join(' · ')}</small>
        ${o.description ? `<p>${esc(o.description)}</p>` : ''}
        ${o.rating || o.review || been ? `<div class="ui-review"><b>Wat vonden we ervan?</b>${o.rating ? ` <span class="ui-stars" aria-label="${o.rating} van 5 sterren">${STARS[o.rating]}</span>` : ''}
          ${o.review ? `<p>${esc(o.review)}</p>` : ''}${been ? `<small>Geweest op ${esc(been)}</small>` : ''}</div>` : ''}
        <div class="ui-acts">
          <a class="btn primary" href="${esc(mapHref(o))}" target="_blank" rel="noopener">📍 Open kaart</a>
          <button class="btn" data-act="edit" aria-label="Bewerken: ${esc(o.title)}">${ICON_EDIT}<span>${o.rating || o.review ? 'Bewerken' : 'Wat vonden we?'}</span></button>
        </div>
      </div>
    </article>`;
  }

  function render() {
    if (ctx.isMissing()) {
      kindBar.hidden = true;
      list.innerHTML = '<p class="empty">De lijst met uitjes staat nog niet in de database. Zodra die is klaargezet, kun je hier uitjes toevoegen.</p>';
      return;
    }
    const all = ctx.getItems();
    const kinds = KINDS.filter(k => all.some(o => (o.kind || 'Overig') === k));
    if (kind && !kinds.includes(kind)) kind = '';
    kindBar.hidden = kinds.length < 2;
    kindBar.innerHTML = kinds.length < 2 ? '' : [['', 'Alles'], ...kinds.map(k => [k, `${KIND_ICON[k]} ${k}`])].map(([id, n]) =>
      `<button class="chip${kind === id ? ' on' : ''}" data-act="kind" data-kind="${esc(id)}" aria-pressed="${kind === id}">${esc(n)}</button>`).join('');
    const shown = all.filter(o => !kind || (o.kind || 'Overig') === kind)
      // Nog niet geweest eerst (nieuwste bovenaan), daarna de rest op beoordeling
      .sort((a, b) => (!!a.visited_on - !!b.visited_on) || (b.rating || 0) - (a.rating || 0) || ((b.created_at || '') > (a.created_at || '') ? 1 : -1));
    list.innerHTML = !all.length
      ? '<p class="empty">Nog geen uitjes. Denk aan een wandeling naar El Lucero, het strand van Torrox of de Noche del Vino in augustus.</p>'
      : shown.map(card).join('');
    const paths = shown.filter(o => o.photo && !(urls[o.photo]?.exp > Date.now())).map(o => o.photo);
    if (paths.length) signUrls(paths).then(() => { if (paths.some(p => urls[p])) render(); });
  }

  async function upload(id, file) {
    const blob = await shrink(file);
    const path = `uitjes/${id}-${Date.now()}.jpg`;
    const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: blob.type || 'image/jpeg', upsert: true });
    if (error) { toast('Foto opslaan lukte niet: ' + error.message); return null; }
    return path;
  }
  const removePhoto = path => path ? sb.storage.from(BUCKET).remove([path]) : null;

  function edit(o = {}) {
    ctx.openDialog({
      title: o.id ? 'Uitje bewerken' : 'Nieuw uitje',
      fields: [
        { name: 'title', label: 'Naam', value: o.title, required: true },
        { name: 'kind', label: 'Soort', type: 'select', options: KINDS, value: o.kind || (kind || 'Overig') },
        { name: 'place', label: 'Plaats (bijv. Cómpeta, Torrox, Nerja)', value: o.place, list: [...new Set(ctx.getItems().map(x => x.place).filter(Boolean))] },
        { name: 'description', label: 'Korte omschrijving', type: 'textarea', value: o.description },
        { name: 'age', label: 'Geschikte leeftijd (bijv. 2-10, tot 10, vanaf 6, of leeg = alle)', value: o.id ? (o.age_min == null && o.age_max == null ? '' : o.age_min == null ? `tot ${o.age_max}` : o.age_max == null ? `vanaf ${o.age_min}` : `${o.age_min}-${o.age_max}`) : '' },
        { name: 'map_url', label: 'Link naar de kaart (plak de deellink uit Apple Kaarten)', type: 'url', value: o.map_url },
        { name: 'photo', label: o.photo ? 'Andere eigen foto kiezen (optioneel)' : 'Eigen foto (optioneel)', type: 'file', accept: 'image/*' },
        ...(o.photo ? [{ name: 'nophoto', label: 'Eigen foto weghalen', type: 'checkbox', value: false }] : []),
        { name: 'photo_url', label: 'Of: link naar een foto op internet (optioneel)', type: 'url', value: o.photo_url },
        { name: 'rating', label: 'Wat vonden we ervan?', type: 'select', options: STARS, value: STARS[o.rating || 0] },
        { name: 'review', label: 'Onze ervaring (optioneel, bijv. wat de kinderen ervan vonden)', type: 'textarea', value: o.review },
        { name: 'visited_on', label: 'Geweest op (optioneel)', type: 'date', value: o.visited_on || '' }
      ],
      onSave: async v => {
        if (!v.title) { toast('Vul een naam in'); return false; }
        const age = parseAge(v.age);
        if (!age) { toast('Leeftijd snap ik niet. Schrijf bijv. 2-10, tot 10 of vanaf 6'); return false; }
        if (v.map_url && !safeUrl(v.map_url)) { toast('De kaartlink moet beginnen met https://'); return false; }
        if (v.photo_url && !safeUrl(v.photo_url)) { toast('De fotolink moet beginnen met https://'); return false; }
        const data = { title: v.title.slice(0, 120), kind: KINDS.includes(v.kind) ? v.kind : 'Overig', place: (v.place || '').slice(0, 60),
          description: (v.description || '').slice(0, 1000), age_min: age.min, age_max: age.max, map_url: v.map_url || '', photo_url: v.photo_url || '',
          rating: Math.max(0, STARS.indexOf(v.rating)), review: (v.review || '').slice(0, 2000), visited_on: v.visited_on || null };
        const id = o.id || crypto.randomUUID();
        if (v.photo) { toast('Foto opslaan…'); const p = await upload(id, v.photo); if (p) data.photo = p; else if (!o.id) return false; }
        else if (v.nophoto) data.photo = null;
        const ok = await run(o.id ? sb.from('outings').update(data).eq('id', o.id) : sb.from('outings').insert({ id, ...data }), o.id ? 'Opgeslagen' : 'Uitje toegevoegd');
        if (ok && o.photo && 'photo' in data && data.photo !== o.photo) removePhoto(o.photo);
        if (ok) { await ctx.load('outings'); render(); }
        return ok;
      },
      onDelete: o.id ? async () => {
        if (await run(sb.from('outings').delete().eq('id', o.id), 'Uitje verwijderd')) removePhoto(o.photo);
        await ctx.load('outings'); render();
      } : null
    });
  }

  root.addEventListener('click', e => {
    const el = e.target.closest('[data-act]'); if (!el) return;
    const act = el.dataset.act;
    if (act === 'kind') { kind = el.dataset.kind; localStorage.setItem(KIND_KEY, kind); render(); return; }
    if (act === 'new') { if (ctx.isMissing()) { toast('De database is nog niet klaar voor uitjes'); return; } edit(); return; }
    const o = ctx.getItems().find(x => x.id === el.closest('.ui-card')?.dataset.id); if (!o) return;
    if (act === 'edit') edit(o);
  });

  return { render };
}
