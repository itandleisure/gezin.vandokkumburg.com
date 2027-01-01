// Takenbord voor de ouders (#regelbord): kaarten in de kolommen Te doen, Bezig en Klaar, zoals Trello.
// Per kaart: titel, uitleg, wie het doet, deadline en een logboek met de voortgang.
// GEVOELIG: alleen zichtbaar voor de ouders (RLS `regelbord_mag()`), niet in Zoeken. De naam van het bord staat
// alleen in de database (`regelbord_info.title`); zet die naam of echte taken nooit in deze openbare repo.
import { vandaag, planLabel } from './dagstart.js';

export const KOLOMMEN = [['todo', 'Te doen'], ['bezig', 'Bezig'], ['klaar', 'Klaar']];
const PERSONEN = { frans: 'Frans', samantha: 'Samantha' };
const NIEMAND = 'Nog niemand';
const WIE_KEY = 'regelbord-wie';
const ICON_LEFT = '<svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>';
const ICON_RIGHT = '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>';
const kolomNaam = k => KOLOMMEN.find(([id]) => id === k)?.[1] || '';

const isLaat = t => t.kolom !== 'klaar' && !!t.deadline && t.deadline < vandaag();
// Open kaarten: eerst wat het eerst af moet, zonder deadline achteraan. Klaar: laatst afgerond bovenaan.
export function sorteer(taken, kolom) {
  const l = taken.filter(t => t.kolom === kolom);
  if (kolom === 'klaar') return l.sort((a, b) => (b.done_at || '').localeCompare(a.done_at || ''));
  return l.sort((a, b) => (a.deadline || '9999').localeCompare(b.deadline || '9999') || (a.created_at || '').localeCompare(b.created_at || ''));
}
// Regel op de tegel
export function samenvatting(taken) {
  const open = taken.filter(t => t.kolom !== 'klaar'), laat = open.filter(isLaat).length;
  return !open.length ? 'Niets open' : `${open.length} open${laat ? ` · ${laat} over tijd` : ''}`;
}

// ctx: { root, sb, esc, run, toast, openDialog, load, getTaken, getLog, hasAccess, isMissing, getNaam, onChange }
export function mountRegelbord(ctx) {
  const { root, sb, esc, run, toast } = ctx;
  root.innerHTML = '<button class="btn primary wide" data-act="new">Taak toevoegen</button><div class="chips task-who" id="rbWie"></div><div class="chips rb-jump" id="rbJump"></div><div class="rb-bord" id="rbBord"></div><p class="empty" id="rbLeeg" hidden></p>';
  const $ = s => root.querySelector(s);
  const bord = $('#rbBord'), wieBar = $('#rbWie'), jump = $('#rbJump'), leeg = $('#rbLeeg'), nieuw = $('[data-act=new]');
  let wie = localStorage.getItem(WIE_KEY) || '';
  if (!(wie in PERSONEN)) wie = '';

  const logVan = id => ctx.getLog().filter(r => r.taak_id === id).sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  const datum = s => new Date(s).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' });
  async function herlaad(...tabellen) { await Promise.all(tabellen.map(ctx.load)); ctx.onChange(); render(); }

  function kaart(t) {
    const i = KOLOMMEN.findIndex(([k]) => k === t.kolom), vorige = KOLOMMEN[i - 1], volgende = KOLOMMEN[i + 1];
    const laatste = logVan(t.id)[0], laat = isLaat(t);
    const dl = !t.deadline || t.kolom === 'klaar' ? '' : `<span class="rb-dl${laat ? ' laat' : ''}">${laat ? 'Over tijd: ' + esc(datum(t.deadline + 'T12:00:00')) : 'Deadline: ' + esc(planLabel(t.deadline))}</span>`;
    return `<article class="rb-kaart${laat ? ' laat' : ''}" data-id="${esc(t.id)}">
      <button class="rb-open" data-act="edit"><b>${esc(t.title)}</b>
        <span class="rb-tags"><span class="rb-wie ${esc(t.persoon || 'geen')}">${esc(PERSONEN[t.persoon] || NIEMAND)}</span>${dl}${t.kolom === 'klaar' && t.done_at ? `<span class="rb-dl ok">Klaar op ${esc(datum(t.done_at))}</span>` : ''}</span>
        ${laatste ? `<small class="rb-laatste">${esc(laatste.body)}</small>` : t.note ? `<small class="rb-laatste">${esc(t.note)}</small>` : ''}</button>
      <div class="rb-knoppen">
        ${vorige ? `<button class="btn" data-act="naar" data-k="${vorige[0]}" aria-label="Naar ${vorige[1]}: ${esc(t.title)}">${ICON_LEFT}${vorige[1]}</button>` : ''}
        ${volgende ? `<button class="btn rb-verder" data-act="naar" data-k="${volgende[0]}" aria-label="Naar ${volgende[1]}: ${esc(t.title)}">${volgende[1]}${ICON_RIGHT}</button>` : ''}
      </div></article>`;
  }

  function render() {
    const mag = !ctx.isMissing() && ctx.hasAccess();
    for (const el of [nieuw, wieBar, jump, bord]) el.hidden = !mag;
    leeg.hidden = mag;
    if (!mag) { leeg.textContent = 'Dit bord is niet beschikbaar op dit account.'; return; }
    wieBar.innerHTML = [['', 'Iedereen'], ...Object.entries(PERSONEN)].map(([id, n]) =>
      `<button class="chip${wie === id ? ' on' : ''}" data-act="wie" data-wie="${id}" aria-pressed="${wie === id}">${n}</button>`).join('');
    const taken = ctx.getTaken().filter(t => !wie || t.persoon === wie);
    jump.innerHTML = KOLOMMEN.map(([k, n]) => `<button class="chip" data-act="jump" data-k="${k}">${n} <b>${taken.filter(t => t.kolom === k).length}</b></button>`).join('');
    const x = bord.scrollLeft;
    bord.innerHTML = KOLOMMEN.map(([k, n]) => { const l = sorteer(taken, k);
      return `<section class="rb-kolom ${k}" data-k="${k}"><h3>${n} <span>${l.length}</span></h3>${l.map(kaart).join('') || '<p class="rb-niets">Geen taken</p>'}</section>`; }).join('');
    bord.scrollLeft = x;
  }

  const kolomData = (t, kolom) => kolom === t.kolom ? {} : { kolom, done_at: kolom === 'klaar' ? new Date().toISOString() : null };

  async function naar(t, kolom) {
    const d = kolomData(t, kolom);
    if (await run(sb.from('regelbord_taken').update(d).eq('id', t.id), 'Verplaatst naar ' + kolomNaam(kolom))) Object.assign(t, d);
    await herlaad('regelbord_taken');
  }

  function edit(t = {}) {
    const naam = ctx.getNaam();
    ctx.openDialog({
      title: t.id ? 'Taak' : 'Nieuwe taak',
      fields: [
        { name: 'title', label: 'Wat moet er gebeuren?', value: t.title, required: true },
        { name: 'persoon', label: 'Wie doet het?', type: 'select', options: [NIEMAND, ...Object.values(PERSONEN)], value: PERSONEN[t.persoon ?? (t.id ? '' : wie)] || NIEMAND },
        { name: 'deadline', label: 'Deadline (optioneel)', type: 'date', value: t.deadline },
        { name: 'kolom', label: 'Kolom', type: 'select', options: KOLOMMEN.map(k => k[1]), value: kolomNaam(t.kolom || 'todo') },
        { name: 'note', label: 'Uitleg (optioneel)', type: 'textarea', value: t.note },
        { name: 'log', label: 'Voortgang toevoegen (optioneel)', type: 'textarea' }
      ],
      onSave: async v => {
        if (!v.title) { toast('Vul in wat er moet gebeuren'); return false; }
        if (v.title.length > 200) { toast('De titel is te lang (max 200 tekens)'); return false; }
        if (v.note.length > 4000 || v.log.length > 2000) { toast('De tekst is te lang'); return false; }
        const nieuwe = { title: v.title, note: v.note, deadline: v.deadline || null,
          persoon: Object.keys(PERSONEN).find(k => PERSONEN[k] === v.persoon) || null,
          ...kolomData(t, KOLOMMEN.find(k => k[1] === v.kolom)[0]) };
        // Alleen wat veranderd is, zodat je een wijziging van de ander niet terugdraait
        const data = Object.fromEntries(Object.entries(nieuwe).filter(([k, w]) => !t.id || w !== (t[k] ?? (k === 'note' ? '' : null))));
        const id = t.id || crypto.randomUUID();
        if (Object.keys(data).length && !await run(t.id ? sb.from('regelbord_taken').update(data).eq('id', id) : sb.from('regelbord_taken').insert({ id, ...data }))) return false;
        // Vanaf hier bestaat de taak: nog een keer opslaan (als de voortgang mislukt) maakt geen dubbele
        t = { ...t, ...data, id };
        const ok = !v.log || await run(sb.from('regelbord_voortgang').insert({ taak_id: id, author: naam, body: v.log }));
        if (ok) toast('Opgeslagen');
        await herlaad('regelbord_taken', 'regelbord_voortgang');
        return ok;
      },
      onDelete: t.id ? async () => {
        await run(sb.from('regelbord_taken').delete().eq('id', t.id), 'Taak verwijderd');
        await herlaad('regelbord_taken', 'regelbord_voortgang');
      } : null
    });
    const velden = document.querySelector('#dlgFields');
    velden.querySelectorAll('textarea').forEach(a => a.classList.add('rb-kort'));
    if (!t.id) return;
    const log = logVan(t.id);
    velden.insertAdjacentHTML('beforeend', `<div class="rb-log"><h3>Voortgang tot nu toe</h3>${log.length ? log.map(r =>
      `<div><small>${esc(datum(r.created_at))}${r.author ? ' · ' + esc(r.author) : ''}</small><p>${esc(r.body)}</p></div>`).join('') : '<p class="mut">Nog niets genoteerd.</p>'}</div>`);
  }

  root.addEventListener('click', e => {
    const el = e.target.closest('[data-act]'); if (!el) return;
    const act = el.dataset.act;
    if (act === 'new') { edit(); return; }
    if (act === 'wie') { wie = el.dataset.wie; localStorage.setItem(WIE_KEY, wie); render(); return; }
    if (act === 'jump') { const k = bord.querySelector(`.rb-kolom[data-k=${el.dataset.k}]`); bord.scrollTo({ left: k.offsetLeft - bord.offsetLeft, behavior: 'smooth' }); return; }
    const t = ctx.getTaken().find(x => x.id === el.closest('.rb-kaart')?.dataset.id); if (!t) return;
    if (act === 'edit') edit(t);
    if (act === 'naar') { el.disabled = true; naar(t, el.dataset.k); }
  });

  return { render };
}
