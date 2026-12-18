// Dagstart: to-do's per project, elke ochtend in één oogopslag (versie 132).
// Een to-do is gewoon een notitie met een project (`notes.project`) en/of een plandatum (`notes.due_on`).
// Bovenaan Overzicht staat het blok "Dagstart": wat vandaag op de planning staat (of over tijd is) en per project
// hoeveel er open staat, met de eerste paar. Tik op een project = Notities met dat project als filter.
// De ochtendmelding stuurt `gezond-push` (`runDagstart()`), instelling per persoon in `dagstart_prefs` (RLS eigen gegevens).
// Privé to-do's (`notes.private`) ziet alleen wie ze maakte (RLS); de melding noemt alleen projecten en aantallen.

export const vandaag = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const morgen = () => { const d = new Date(); d.setDate(d.getDate() + 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// "Vandaag", "Morgen", "Over tijd", of "ma 21 dec"
export function planLabel(d) {
  if (!d) return '';
  const t = vandaag();
  if (d < t) return 'Over tijd';
  if (d === t) return 'Vandaag';
  if (d === morgen()) return 'Morgen';
  return new Date(d + 'T12:00:00').toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' });
}
export const planClass = d => !d ? '' : d <= vandaag() ? ' due-now' : d === morgen() ? ' due-soon' : '';

// Open to-do's per project, projecten op alfabet; binnen een project eerst wat een datum heeft
export function perProject(notes) {
  const m = new Map();
  for (const n of notes) if (!n.done && n.project) { const k = n.project.trim(); if (k) (m.get(k) || m.set(k, []).get(k)).push(n); }
  for (const l of m.values()) l.sort(volgorde);
  return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0], 'nl'));
}
export function volgorde(a, b) {
  const da = a.due_on || '9999', db = b.due_on || '9999';
  if (da !== db) return da < db ? -1 : 1;
  return ((b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)) || ((b.updated_at || '') > (a.updated_at || '') ? 1 : -1);
}
export const projecten = notes => [...new Set(notes.filter(n => n.project?.trim()).map(n => n.project.trim()))].sort((a, b) => a.localeCompare(b, 'nl'));

const HOURS = [5, 6, 7, 8, 9, 10, 11];

export function mountDagstart(ctx) {
  const { homeRoot, setRoot, esc, sb, run, load } = ctx;

  function item(n) {
    const lab = planLabel(n.due_on);
    return `<li class="ds-item" data-id="${esc(n.id)}">
      <button class="tick" data-ds="done" aria-label="Afvinken: ${esc(n.title || 'to-do')}"><span>${ctx.iconCheck}</span></button>
      <button class="ds-open" data-ds="open"><b>${esc(n.title || n.body.split('\n')[0] || 'Zonder titel')}</b>${lab ? ` <span class="due${planClass(n.due_on)}">${esc(lab)}</span>` : ''}</button></li>`;
  }

  function home() {
    if (!homeRoot) return;
    const notes = ctx.getNotes(), t = vandaag();
    const nu = notes.filter(n => !n.done && n.due_on && n.due_on <= t).sort(volgorde);
    const pp = perProject(notes);
    const datum = new Date().toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' });
    if (!nu.length && !pp.length) {
      homeRoot.innerHTML = `<div class="card ds"><h3 class="gz-h3">☀️ Dagstart <small>${esc(datum)}</small></h3>
        <p class="mut">Nog geen to-do's per project. Geef een notitie een project (bijv. NestMundo) of een datum, dan staat hij hier elke ochtend.</p>
        <a class="btn" href="#notities">Naar Notities</a></div>`;
      return;
    }
    homeRoot.innerHTML = `<div class="card ds"><h3 class="gz-h3">☀️ Dagstart <small>${esc(datum)}</small></h3>
      ${nu.length ? `<h4 class="ds-h">Vandaag op de planning</h4><ul class="ds-list">${nu.map(n => item({ ...n, title: (n.project ? n.project + ': ' : '') + (n.title || '') })).join('')}</ul>` : ''}
      ${pp.length ? `<h4 class="ds-h">Per project</h4>${pp.map(([p, l]) => `<div class="ds-proj">
        <button class="ds-projkop" data-ds="proj" data-p="${esc(p)}"><b>${esc(p)}</b><span class="ds-n">${l.length} open</span></button>
        <ul class="ds-list">${l.slice(0, 3).map(item).join('')}</ul>${l.length > 3 ? `<button class="linkbtn ds-meer" data-ds="proj" data-p="${esc(p)}">Nog ${l.length - 3} meer</button>` : ''}</div>`).join('')}` : ''}
    </div>`;
  }

  function settings() {
    if (!setRoot) return;
    if (ctx.isMissing()) { setRoot.innerHTML = ''; return; }
    const p = ctx.getPrefs(), on = !!p?.push, hour = p?.at_hour ?? 8;
    setRoot.innerHTML = `<div class="card dv-set">
      <label class="dv-row"><span><b>☀️ Dagstart-melding</b><small>Elke ochtend hoeveel er per project open staat. Alleen projecten en aantallen, geen titels op het vergrendelscherm.</small></span>
        <input type="checkbox" class="dv-switch" data-ds="push" ${on ? 'checked' : ''} aria-label="Dagstart-melding"></label>
      <label class="dv-row"><span><b>Hoe laat?</b><small>Spaanse tijd</small></span>
        <select data-ds="hour" ${on ? '' : 'disabled'}>${HOURS.map(h => `<option value="${h}" ${h === hour ? 'selected' : ''}>${String(h).padStart(2, '0')}:00</option>`).join('')}</select></label>
    </div>`;
  }

  async function save(change) {
    const p = ctx.getPrefs() || {};
    const row = { owner: ctx.userId(), push: p.push ?? false, at_hour: p.at_hour ?? 8, ...change, updated_at: new Date().toISOString() };
    await run(sb.from('dagstart_prefs').upsert(row), row.push ? `Dagstart staat aan om ${String(row.at_hour).padStart(2, '0')}:00` : 'Dagstart-melding staat uit');
    await load('dagstart_prefs'); settings();
  }

  homeRoot?.addEventListener('click', e => {
    const el = e.target.closest('[data-ds]'); if (!el) return;
    if (el.dataset.ds === 'proj') { ctx.openProject(el.dataset.p); return; }
    const n = ctx.getNotes().find(x => x.id === el.closest('.ds-item')?.dataset.id); if (!n) return;
    if (el.dataset.ds === 'open') ctx.openNote(n);
    if (el.dataset.ds === 'done') ctx.toggleDone(n);
  });
  setRoot?.addEventListener('change', e => {
    const el = e.target.closest('[data-ds]'); if (!el) return;
    if (el.dataset.ds === 'push') save({ push: el.checked });
    if (el.dataset.ds === 'hour') save({ at_hour: Number(el.value) });
  });

  return { home, settings };
}
