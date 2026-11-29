// Tegel Dagvragen (onder Meer): elke dag 6 verdiepende vragen, om meer bij je gevoel te komen:
// links 3 voor jezelf, rechts 3 om aan een ander te stellen (bijv. je partner), samen uit alle 6 thema's.
// Geen antwoordveld en geen opslag van antwoorden: je beantwoordt ze zelf, buiten de app.
// De vragen staan in dagvragen.json. De melding (standaard 21:00) stuurt gezond-push, met dezelfde keuze van vragen voor jezelf (`pick()`, kant 0).
// Instelling per persoon in `dagvraag_prefs` (push aan/uit, uur), alleen van jezelf (RLS).
const TZ = 'Europe/Madrid';
export const HOURS = [7, 8, 12, 18, 19, 20, 21, 22];

export function today() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

// Zelfde rekenwijze als in supabase/functions/gezond-push/index.ts (pickDagvragen). Pas je dit aan, doe het daar ook.
// Dag n krijgt voor jezelf (kant 0) de thema's n, n+1 en n+3 (mod 6): elk thema komt 3 keer per 6 dagen voorbij.
// Kant 1 ("aan een ander") krijgt de andere 3 thema's (n+2, n+4, n+5), dus samen elke dag alle 6 en nooit twee keer dezelfde vraag.
// Per thema schuift de vraag één plek op bij elke keer dat het thema aan die kant aan de beurt is; `extra` = "Andere vragen".
// Kant 1 begint halverwege de lijst, zodat hij niet dezelfde vragen volgt als kant 0. De melding gebruikt alleen kant 0.
export function pick(themas, day, extra = 0, side = 0) {
  const T = themas.length, n = Math.round(Date.parse(day + 'T12:00:00Z') / 864e5);
  const mod = (a, b) => ((a % b) + b) % b;
  const own = m => [mod(m, T), mod(m + 1, T), mod(m + 3, T)];
  const set = side ? m => [mod(m + 2, T), mod(m + 4, T), mod(m + 5, T)] : own;
  const ids = set(n).sort((a, b) => a - b);
  return ids.map(t => {
    let occ = 3 * Math.floor(n / 6);
    for (let m = n - mod(n, 6); m < n; m++) if (set(m).includes(t)) occ++;
    const qs = themas[t].vragen, shift = side ? Math.floor(qs.length / 2) : 0;
    return { thema: themas[t].naam, vraag: qs[mod(occ + extra * 7 + shift, qs.length)] };
  });
}

let cache = null;
async function vragen() {
  if (cache) return cache;
  const r = await fetch('dagvragen.json', { cache: 'no-cache' });
  if (!r.ok) throw new Error(r.status);
  cache = await r.json();
  return cache;
}

// "Samen praten": gespreksvragen als kaarten om te trekken, in drie niveaus (licht, dieper, diepst).
// Los van de dagvragen: willekeurig, zonder herhaling tot de stapel op is (alleen in het geheugen).
const NIV_KEY = 'samen-niveau';

// ctx: { root, sb, esc, run, toast, getPrefs, isMissing, load, userId }
export function mountDagvragen(ctx) {
  const { root, esc, sb, run } = ctx;
  let data = null, gesprek = [], failed = false;
  let niv = Number(localStorage.getItem(NIV_KEY) || 0), card = null;
  const stack = {};
  vragen().then(j => { data = j.themas; gesprek = j.gesprek?.niveaus || []; render(); }).catch(() => { failed = true; render(); });
  const extraKey = () => 'dagvragen-extra-' + today();
  const getExtra = () => Number(localStorage.getItem(extraKey()) || 0);

  function draw() {
    const qs = gesprek[niv]?.vragen || [];
    if (!qs.length) return null;
    let st = stack[niv];
    if (!st?.length) {
      st = stack[niv] = qs.map((_, i) => i);
      for (let i = st.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [st[i], st[j]] = [st[j], st[i]]; }
      if (st.length > 1 && card && qs[st[st.length - 1]] === card) st.unshift(st.pop());
    }
    return qs[st.pop()];
  }
  function samenHtml() {
    if (!gesprek.length) return '';
    if (niv >= gesprek.length) niv = 0;
    if (!card) card = draw();
    return `<section class="sp-box"><h2>Samen praten</h2>
      <p class="mut">Geen dagvraag maar een gesprekskaart, om samen of met vrienden te trekken. Kies hoe diep je wilt gaan.</p>
      <div class="sp-lev" role="group" aria-label="Niveau">${gesprek.map((g, i) => `<button class="sp-chip${i === niv ? ' on' : ''}" data-act="niv" data-i="${i}" aria-pressed="${i === niv}"><b>${esc(g.naam)}</b><small>${esc(g.uitleg || '')}</small></button>`).join('')}</div>
      <div class="card sp-card sp-l${niv}"><small>${esc(gesprek[niv].naam)}</small><p>${esc(card || '')}</p></div>
      <button class="btn primary wide" data-act="card">Volgende kaart</button></section>`;
  }

  function render() {
    if (failed) { root.innerHTML = '<p class="empty">De vragen konden niet worden geladen. Probeer het zo nog eens.</p>'; return; }
    if (!data) { root.innerHTML = '<p class="empty">Even laden…</p>'; return; }
    const extra = getExtra(), p = ctx.getPrefs();
    const col = (side, title, sub) => `<div class="dv-col dv-col${side}"><h3>${title}<small>${sub}</small></h3>
      ${pick(data, today(), extra, side).map(q => `<div class="card dv-q"><small>${esc(q.thema)}</small><p>${esc(q.vraag)}</p></div>`).join('')}</div>`;
    const on = !!p?.push, hour = p?.at_hour ?? 21;
    root.innerHTML = `<p class="mut dv-intro">Neem even de tijd. Lees een vraag, sluit je ogen en kijk wat er als eerste opkomt, nog voordat je gaat nadenken. Rechts staan drie vragen om aan een ander te stellen, bijvoorbeeld je partner.</p>
      <div class="dv-list">${col(0, 'Voor jezelf', 'Stil voor jezelf')}${col(1, 'Voor een ander', 'Om hardop te vragen')}</div>
      <button class="btn wide" data-act="other">Andere vragen</button>
      ${extra ? '<button class="btn link dv-back" data-act="back">Terug naar de vragen van vandaag</button>' : ''}
      ${samenHtml()}
      ${ctx.isMissing() ? '<p class="mut dv-set">De melding kan aan zodra de database klaar is.</p>' : `<div class="card dv-set">
        <label class="dv-row"><span><b>Melding elke dag</b><small>Met de 3 vragen voor jezelf erin. Alleen op je eigen telefoon.</small></span>
          <input type="checkbox" class="dv-switch" data-act="push" ${on ? 'checked' : ''} aria-label="Melding elke dag"></label>
        <label class="dv-row"><span><b>Hoe laat?</b><small>Spaanse tijd</small></span>
          <select data-act="hour" ${on ? '' : 'disabled'}>${HOURS.map(h => `<option value="${h}" ${h === hour ? 'selected' : ''}>${String(h).padStart(2, '0')}:00</option>`).join('')}</select></label>
      </div>`}`;
  }

  async function save(change) {
    const p = ctx.getPrefs() || {};
    const row = { owner: ctx.userId(), push: p.push ?? false, at_hour: p.at_hour ?? 21, ...change, updated_at: new Date().toISOString() };
    const ok = await run(sb.from('dagvraag_prefs').upsert(row), row.push ? `Melding staat aan om ${String(row.at_hour).padStart(2, '0')}:00` : 'Melding staat uit');
    await ctx.load('dagvraag_prefs'); render();
    return ok;
  }

  root.addEventListener('click', e => {
    const el = e.target.closest('[data-act]'); if (!el) return;
    if (el.dataset.act === 'other') { localStorage.setItem(extraKey(), String(getExtra() + 1)); render(); window.scrollTo(0, 0); }
    if (el.dataset.act === 'back') { localStorage.removeItem(extraKey()); render(); }
    if (el.dataset.act === 'niv') { niv = Number(el.dataset.i); localStorage.setItem(NIV_KEY, String(niv)); card = draw(); render(); }
    if (el.dataset.act === 'card') { card = draw(); render(); }
  });
  root.addEventListener('change', e => {
    const el = e.target.closest('[data-act]'); if (!el) return;
    if (el.dataset.act === 'push') save({ push: el.checked });
    if (el.dataset.act === 'hour') save({ at_hour: Number(el.value) });
  });

  return { render };
}
