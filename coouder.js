// Tabblad Co-ouderschap (#coouder): bij wie zijn de kinderen op welke dag, Frans of Samantha.
// Basis is een vast ritme (base()): start vrijdag 4 december 2026 om 14:00, eerst twee blokken
// (4–8 dec Frans, 9–12 dec Samantha: Frans vertrekt do 10 dec vroeg, dus de wissel is woensdag 9 dec;
// hij komt za 12 dec 's nachts terug, dus zondag 13 dec terug naar hem), daarna vanaf ma 14 december 2-2-3 (VARIANTS[0]).
// Spelregel: wisselen altijd om 14:00. Wie ze afgeeft brengt ze om 9:00 naar school, wie ze krijgt haalt ze om 14:00 op.
// Een dag = bij wie de kinderen die nacht zijn. Een wisseldag is schuin gedeeld: linksboven wie ze 's ochtends had, rechtsonder wie ze ophaalt.
// Uitzonderingen (ruilen, kerst, oud en nieuw) staan per dag in de tabel `coouder_dagen`; die gaan voor het ritme.
// Tik op een dag: kies Frans, Samantha of "Volgens ritme", met een optionele notitie (bijv. "kerstavond").
// Gedeeld met het gezin. Afspraken zelf staan in Apple Agenda; dit is alleen wie de kinderen heeft.

import { SUPABASE_URL } from './config.js';
import { audioType } from './voorlezen.js';

export const PARENTS = { frans: 'Frans', samantha: 'Samantha' };
export const START = '2026-12-04';          // eerste dag van het schema (vrijdag 14:00 overdracht)
const BLOCKS = [['2026-12-04', '2026-12-08', 'frans'], ['2026-12-09', '2026-12-12', 'samantha']]
const ANCHOR = '2026-12-13';                // vanaf hier 2 op, 2 af; ANCHOR en de dag erna = Frans
const RITME = 'Volgens ritme';

const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const today = () => iso(new Date());

// Varianten om te vergelijken (alleen bekijken, niet opgeslagen). Allemaal gelijk t/m zo 13 dec; daarna het eigen ritme.
// Index 0 is het ritme dat nu geldt (2-2-3, gekozen door Frans op 4 dec 2026). Wissels bij 2-2-5-5, 2-2-3 en week om week om 14:00 bij school.
const wd = s => (parse(s).getDay() + 6) % 7;                    // ma = 0
const wk = s => Math.floor(daysBetween('2026-12-14', s) / 7);    // week 0 = ma 14 dec
const flip = p => (p === 'frans' ? 'samantha' : 'frans');
export const VARIANTS = [
  { name: '2-2-3', tag: 'Spelregels',
    why: ['Week 1: ma-di Frans, wo-do Samantha, vr-zo Frans. Week 2 precies andersom.', 'Nooit langer dan 3 dagen zonder de kinderen, en om de week een heel weekend.', 'Wisselen altijd om 14:00: wie ze afgeeft brengt ze om 9:00 naar school, wie ze krijgt haalt ze om 14:00 op.'],
    f: d => { const w = wd(d), a = w <= 1 || w >= 4 ? 'frans' : 'samantha'; return wk(d) % 2 === 0 ? a : flip(a); } },
];
let variant = 0; // welke variant er getoond wordt; alles behalve 0 is alleen een voorbeeld

// Het vaste ritme zonder uitzonderingen; null vóór de start
export function base(day, v = variant) {
  if (day < START) return null;
  for (const [a, b, p] of BLOCKS) if (day >= a && day <= b) return p;
  if (day <= ANCHOR) return 'frans';
  return VARIANTS[v].f(day);
}
// Wie heeft de kinderen op `day`: eerst een uitzondering uit de tabel, anders het ritme.
// In een voorbeeldvariant tellen de uitzonderingen niet mee, zodat je het kale ritme ziet.
export function who(day, rows) {
  const r = variant ? null : rows.find(x => x.day === day);
  return r && PARENTS[r.parent] ? r.parent : base(day);
}
// Wie had ze 's ochtends (brengt om 9:00): zelf gekozen (`morning`), anders wie ze de nacht ervoor had
export function morning(day, rows) {
  const r = variant ? null : rows.find(x => x.day === day);
  return r && PARENTS[r.morning] ? r.morning : who(addDays(day, -1), rows);
}
// Keuzes per dag: [tekst, ochtend, middag en nacht]
const CHOICES = [
  ['Hele dag Frans (blauw)', 'frans', 'frans'],
  ['Hele dag Samantha (rood)', 'samantha', 'samantha'],
  ['Ochtend Frans, vanaf 14:00 Samantha', 'frans', 'samantha'],
  ['Ochtend Samantha, vanaf 14:00 Frans', 'samantha', 'frans']
];

// Overdracht inspreken: spraak wordt meteen tekst. Eerst de spraakherkenning van de browser (Web Speech API, nl-NL);
// werkt die niet (bijv. in de beginscherm-app op de iPhone), dan het microfoontje op het toetsenbord (dicteren van iOS).
const SR = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
// Gesproken opmaak: "nieuwe regel" / "enter" = nieuwe regel, "nieuwe alinea" = witregel (zoals dicteren op de iPhone)
export function spoken(t) {
  return t.replace(/\s*\b(nieuwe alinea|witregel)\b[.,]?\s*/gi, '\n\n')
    .replace(/\s*\b(nieuwe regel|volgende regel|enter)\b[.,]?\s*/gi, '\n')
    .replace(/\n /g, '\n');
}
// "Netjes maken": stopwoordjes en dubbele woorden eruit, hoofdletter aan het begin, elke zin op een eigen regel.
// Alles op de telefoon zelf, er gaat geen tekst naar buiten.
const FILLERS = ['ehm', 'ehh', 'eh', 'uhm', 'uh', 'hè', 'he', 'zeg maar', 'als het ware', 'weet je', 'nou ja', 'nou', 'joh'];
export function tidy(text) {
  const fill = new RegExp(`(^|[\\s,])(${FILLERS.map(f => f.replace(/ /g, '\\s+')).join('|')})(?=[\\s,.!?]|$)[,]?`, 'gi');
  return text.split(/\n{2,}/).map(par => par.split('\n').map(line => {
    let l = line.replace(fill, '$1').replace(/\s+/g, ' ')
      .replace(/\b(\p{L}+)(\s+\1\b)+/giu, '$1')               // "de de" → "de"
      .replace(/\s+([,.!?])/g, '$1').replace(/,{2,}/g, ',').replace(/^[\s,.]+/, '').trim();
    // Eén zin per regel, met hoofdletter en een punt aan het eind
    return l.split(/(?<=[.!?])\s+/).map(z => z.replace(/^[,\s]+/, '').trim()).filter(z => z.replace(/[.,!?]/g, '').trim())
      .map(z => { z = z[0].toUpperCase() + z.slice(1); return /[.!?:]$/.test(z) ? z : z.replace(/,$/, '') + '.'; }).join('\n');
  }).filter(Boolean).join('\n')).filter(Boolean).join('\n\n');
}
export function micButton(ta, toast) {
  const wrap = document.createElement('div'); wrap.className = 'co-mic';
  wrap.innerHTML = `<button type="button" class="btn co-micbtn">🎙️ Inspreken</button>
    <div class="co-tools"><button type="button" class="btn" data-t="nl">↵ Nieuwe regel</button><button type="button" class="btn" data-t="tidy">✨ Netjes maken</button><button type="button" class="btn" data-t="undo" hidden>↩ Terug</button></div>
    <small class="co-mictip">Zeg "nieuwe regel" voor een enter. Elke keer dat je opnieuw inspreekt, begint ook een nieuwe regel.</small>`;
  ta.insertAdjacentElement('afterend', wrap);
  const btn = wrap.querySelector('.co-micbtn'), tip = wrap.querySelector('small'), undo = wrap.querySelector('[data-t="undo"]');
  const hint = () => { tip.textContent = 'Tik in het tekstvak en dan op het microfoontje 🎤 op je toetsenbord. Zeg "nieuwe regel" voor een enter.'; ta.focus(); };
  let rec = null, base = '', before = null;
  const stop = () => { if (rec) { const r = rec; rec = null; try { r.stop(); } catch {} } btn.textContent = '🎙️ Inspreken'; btn.classList.remove('on'); };
  wrap.querySelector('.co-tools').onclick = e => {
    const t = e.target.closest('[data-t]')?.dataset.t; if (!t) return;
    if (t === 'nl') { stop(); ta.value = ta.value.replace(/[ \t]+$/, '') + '\n'; ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); return; }
    if (t === 'tidy') { stop(); const n = tidy(ta.value); if (n === ta.value.trim()) { toast('Ziet er al netjes uit'); return; } before = ta.value; ta.value = n; undo.hidden = false; return; }
    if (t === 'undo' && before !== null) { ta.value = before; before = null; undo.hidden = true; }
  };
  ta.addEventListener('input', () => { before = null; undo.hidden = true; });
  btn.onclick = () => {
    if (rec) { stop(); return; }
    if (!SR) { hint(); return; }
    try {
      rec = new SR(); rec.lang = 'nl-NL'; rec.continuous = true; rec.interimResults = true;
      base = ta.value.replace(/\s+$/, '');
      // Elke keer de hele uitslag opnieuw opbouwen: zo komen woorden op de iPhone niet dubbel
      rec.onresult = e => {
        let t = ''; for (const r of e.results) t += r[0].transcript;
        t = spoken(t.trim()); if (t) t = t[0].toUpperCase() + t.slice(1);
        // Opnieuw inspreken = nieuwe regel
        ta.value = base ? base + '\n' + t : t;
      };
      rec.onerror = e => { const r = rec; stop(); if (r && ['not-allowed', 'service-not-allowed', 'audio-capture'].includes(e.error)) hint(); else if (e.error !== 'no-speech' && e.error !== 'aborted') toast('Inspreken stopte, probeer het nog eens'); };
      rec.onend = () => { if (rec) stop(); };
      rec.start();
      btn.textContent = '⏹ Stop met inspreken'; btn.classList.add('on'); tip.textContent = 'Praat maar. Zeg "nieuwe regel" voor een enter.';
    } catch { stop(); hint(); }
  };
  return stop;
}

// Spraakbericht bij een overdracht: opnemen met MediaRecorder (iPhone: audio/mp4), terugluisteren, opnieuw of weghalen.
// Het geluid gaat bij Opslaan naar de private bucket 'overdracht'; tonen via een tijdelijke link.
const OV_BUCKET = 'overdracht';
const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
function pickMime() {
  if (typeof MediaRecorder === 'undefined') return null;
  for (const m of ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/aac', 'audio/webm;codecs=opus', 'audio/webm']) { try { if (MediaRecorder.isTypeSupported(m)) return m; } catch {} }
  return '';
}
export function voiceMemo(box, { toast, existing = null, beforeStart = () => {} }) {
  // state: blob = nieuwe opname, keepOld = bestaande opname houden
  const st = { blob: null, secs: 0, keepOld: !!existing, url: null };
  let mr = null, stream = null, tick = null, lock = null;
  const draw = () => {
    if (mr) {
      box.innerHTML = `<div class="co-recording"><i class="co-dot"></i><b class="co-rtime">${mmss(st.secs)}</b><span>Spraakbericht wordt opgenomen…</span></div>
        <button type="button" class="btn co-recstop" data-m="stop">⏹ Klaar met opnemen</button>`;
    } else if (st.blob || (st.keepOld && existing)) {
      box.innerHTML = `<div class="co-memo"><b>🔊 Spraakbericht${st.blob ? ` (${mmss(st.secs)})` : existing.dur ? ` (${mmss(existing.dur)})` : ''}</b>
        ${st.blob ? `<audio controls src="${st.url}"></audio>` : `<button type="button" class="btn" data-m="play">▶︎ Afspelen</button>`}
        <div class="co-tools"><button type="button" class="btn" data-m="rec">🔴 Opnieuw</button><button type="button" class="btn" data-m="drop">🗑 Weghalen</button></div></div>`;
    } else {
      box.innerHTML = `<button type="button" class="btn co-recbtn" data-m="rec">🔴 Spraakbericht opnemen</button>
        <small class="co-mictip">Dan kan de ander het ook gewoon beluisteren. Tekst erbij is handig, maar hoeft niet.</small>`;
    }
  };
  const stopTracks = async () => { clearInterval(tick); stream?.getTracks().forEach(t => t.stop()); stream = null; try { await lock?.release(); } catch {} lock = null; };
  async function start() {
    const mime = pickMime();
    if (mime === null || !navigator.mediaDevices?.getUserMedia) { toast('Opnemen kan hier niet'); return; }
    beforeStart();
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { noiseSuppression: true, autoGainControl: true } }); }
    catch { toast('Geen toegang tot de microfoon. Zet die aan via Instellingen › Safari › Microfoon.'); return; }
    const chunks = [];
    mr = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 48000 });
    st.secs = 0;
    try { lock = await navigator.wakeLock?.request('screen'); } catch {}
    mr.ondataavailable = e => { if (e.data?.size) chunks.push(e.data); };
    mr.onstop = async () => {
      const type = (mr.mimeType || mime || 'audio/mp4').split(';')[0];
      mr = null; await stopTracks();
      const blob = new Blob(chunks, { type });
      if (!blob.size || st.secs < 1) { toast('Er is niets opgenomen'); draw(); return; }
      if (st.url) URL.revokeObjectURL(st.url);
      st.blob = blob; st.url = URL.createObjectURL(blob); st.keepOld = false; draw();
    };
    mr.start(1000); draw();
    tick = setInterval(() => { st.secs++; const t = box.querySelector('.co-rtime'); if (t) t.textContent = mmss(st.secs); if (st.secs >= 600) stop(); }, 1000);
  }
  function stop() { if (mr && mr.state !== 'inactive') mr.stop(); }
  box.onclick = async e => {
    const m = e.target.closest('[data-m]')?.dataset.m; if (!m) return;
    if (m === 'rec') start();
    if (m === 'stop') stop();
    if (m === 'drop') { if (st.url) URL.revokeObjectURL(st.url); st.blob = null; st.url = null; st.keepOld = false; draw(); }
    if (m === 'play' && existing) { const u = await existing.url(); if (u) { e.target.outerHTML = `<audio controls autoplay src="${u}"></audio>`; } else toast('Afspelen lukt nu niet'); }
  };
  draw();
  return { state: st, stop, busy: () => !!mr, cancel: () => { if (mr) { mr.onstop = null; try { mr.stop(); } catch {} mr = null; } stopTracks(); } };
}

// ctx: { root, sb, esc, run, toast, openDialog, load, getItems, isMissing, getOverdracht, ovMissing }
export function mountCoouder(ctx) {
  const { root, sb, esc, run, toast } = ctx;
  let month = null; // 'JJJJ-MM' die nu getoond wordt
  // Keuzeknoppen alleen bij meer dan één variant (Frans koos 2-2-3; de andere zijn weggehaald omdat ze verwarrend waren)
  root.innerHTML = `${VARIANTS.length > 1 ? `<div class="chips co-vars" role="tablist" aria-label="Varianten">${VARIANTS.map((v, i) => `<button class="chip" role="tab" data-act="var" data-i="${i}">${esc(v.name)}</button>`).join('')}</div>` : ''}
    <div id="coNow"></div>
    <div id="coOv"></div>
    <div class="co-nav"><button class="btn" data-act="prev" aria-label="Vorige maand">‹</button><h3 id="coMonth"></h3><button class="btn" data-act="next" aria-label="Volgende maand">›</button></div>
    <div class="co-legend"><span class="co-f">Frans</span><span class="co-s">Samantha</span><span class="co-x">● aangepast</span></div>
    <div class="co-grid" id="coGrid"></div>
    <p class="ls-hint">Een dag is bij wie de kinderen die nacht slapen. Op een wisseldag is het vakje schuin gedeeld: linksboven wie ze om 9:00 naar school brengt, rechtsonder wie ze om 14:00 ophaalt. Tik op een dag om hem om te zetten of er een notitie bij te zetten.</p>
    <div id="coList"></div>
    <div id="coCal"></div>
    <div id="coVar"></div>`;
  const ov = root.querySelector('#coOv');
  const vbox = root.querySelector('#coVar'), now = root.querySelector('#coNow'), grid = root.querySelector('#coGrid'), list = root.querySelector('#coList'), title = root.querySelector('#coMonth');

  function render() {
    const rows = ctx.isMissing() ? [] : ctx.getItems(), t0 = today();
    if (!month) month = (t0 < START ? START : t0).slice(0, 7);
    root.querySelectorAll('[data-act="var"]').forEach(b => b.setAttribute('aria-selected', String(+b.dataset.i === variant)));
    const V = VARIANTS[variant];
    vbox.innerHTML = `<div class="co-why${variant ? ' preview' : ''}"><b>${esc(V.name)}</b> <small>${variant ? 'Voorbeeld, nog niet ingesteld' : esc(V.tag)}</small>
      <ul>${V.why.map(w => `<li>${esc(w)}</li>`).join('')}</ul></div>`;
    // Bovenaan: vandaag en de volgende wissel
    const ref = t0 < START ? START : t0, cur = who(ref, rows);
    let next = null;
    for (let i = 1; i < 120; i++) { const d = addDays(ref, i); if (who(d, rows) !== cur) { next = d; break; } }
    now.innerHTML = `<div class="co-now ${cur === 'frans' ? 'co-f' : 'co-s'}">
      <small>${t0 < START ? 'Start vrijdag 4 december, 14:00' : 'Vandaag'}</small>
      <b>Kinderen bij ${esc(PARENTS[cur])}</b>
      ${next ? `<small>Wissel ${esc(parse(next).toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' }))} om 14:00: ${esc(PARENTS[who(next, rows)])} haalt ze op${wd(next) <= 4 ? ' bij school' : ''}</small>` : ''}
    </div>${ctx.isMissing() ? '<p class="empty">Aanpassingen kunnen nog niet bewaard worden: de tabel staat nog niet in de database. Het ritme zie je wel.</p>' : ''}`;
    renderOv(rows);
    // Maandkalender, maandag eerst
    const first = month + '-01', d0 = parse(first);
    title.textContent = d0.toLocaleDateString('nl-NL', { month: 'long', year: 'numeric' });
    const lead = (d0.getDay() + 6) % 7, len = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate();
    let html = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map(w => `<span class="co-wd">${w}</span>`).join('');
    html += '<span></span>'.repeat(lead);
    for (let i = 0; i < len; i++) {
      const d = addDays(first, i), p = who(d, rows), r = rows.find(x => x.day === d);
      const changed = r && ((PARENTS[r.parent] && r.parent !== base(d)) || PARENTS[r.morning]);
      // Wisseldag: linksboven wie ze 's ochtends had (brengt om 9:00), rechtsonder wie ze om 14:00 ophaalt
      const before = morning(d, rows), sw = !!before && before !== p;
      const split = sw ? ` sw sw-${before ? before[0] : 'x'}${p[0]}` : '';
      const lbl = sw ? (before ? `${PARENTS[before]} brengt om 9:00, ${PARENTS[p]} haalt om 14:00` : `${PARENTS[p]} haalt om 14:00`) : PARENTS[p];
      html += p ? `<button class="co-day ${p === 'frans' ? 'co-f' : 'co-s'}${split}${d === t0 ? ' today' : ''}" data-act="day" data-d="${d}" aria-label="${esc(parse(d).toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' }))}: ${esc(lbl)}${r?.note ? ', ' + esc(r.note) : ''}">
          <b>${i + 1}</b><small>${sw ? '14:00' : p === 'frans' ? 'F' : 'S'}${changed ? ' ●' : ''}${r?.note ? ' ✎' : ''}</small></button>`
        : `<span class="co-day off"><b>${i + 1}</b></span>`;
    }
    grid.innerHTML = html;
    // Daaronder: de blokken van deze maand, met notities
    const blocks = [];
    for (let i = 0; i < len; i++) {
      const d = addDays(first, i), p = who(d, rows); if (!p) continue;
      const last = blocks[blocks.length - 1];
      if (last && last.p === p) last.to = d; else blocks.push({ p, from: d, to: d });
    }
    const fmt = s => parse(s).toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' });
    const notes = rows.filter(r => r.note && r.day.startsWith(month)).sort((a, b) => (a.day < b.day ? -1 : 1));
    list.innerHTML = blocks.length ? `<div class="group"><h3><span>Blokken deze maand</span></h3>${blocks.map(b =>
      `<p class="co-block ${b.p === 'frans' ? 'co-f' : 'co-s'}"><b>${esc(PARENTS[b.p])}</b> ${esc(fmt(b.from))}${b.to !== b.from ? ' t/m ' + esc(fmt(b.to)) : ''} <small>(${daysBetween(b.from, b.to) + 1} ${b.to !== b.from ? 'dagen' : 'dag'})</small></p>`).join('')}</div>` : '';
    if (notes.length) list.innerHTML += `<div class="group"><h3><span>Notities</span></h3>${notes.map(r => `<p class="co-block"><b>${esc(fmt(r.day))}</b> ${esc(r.note)}</p>`).join('')}</div>`;
  }

  // Overdracht: wat speelt er, wat is er gebeurd. Ingesproken of getypt, nieuwste bovenaan, gedeeld met beide ouders.
  let ovAll = false;
  const when = o => { const d = new Date(o.created_at); return `${d.toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' })}, ${d.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}`; };
  function renderOv(rows) {
    if (variant) { ov.innerHTML = ''; return; }
    const items = (ctx.getOverdracht?.() || []).slice().sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    const show = ovAll ? items : items.slice(0, 3);
    ov.innerHTML = `<div class="co-why co-ov"><b>📝 Overdracht</b>
      <p>Wat speelt er, wat is er gebeurd? Spreek het in voor de ander: als tekst, als spraakbericht of allebei.</p>
      <button class="btn co-ovnew" data-act="ov-new">🎙️ Overdracht inspreken</button>
      ${ctx.ovMissing?.() ? '<p class="empty">Overdrachten kunnen nog niet bewaard worden: de tabel staat nog niet in de database.</p>' : ''}
      ${show.map(o => `<div class="co-ovitem ${o.author === 'frans' ? 'co-f' : 'co-s'}">
        <button class="co-ovtext" data-act="ov-edit" data-id="${esc(o.id)}"><small><b>${esc(PARENTS[o.author] || '')}</b> · ${esc(when(o))}</small>${o.body ? `<span>${esc(o.body)}</span>` : ''}</button>
        ${o.audio ? `<div class="co-ovplay"><button class="btn" data-act="ov-play" data-id="${esc(o.id)}">▶︎ Beluister${o.audio_dur ? ` (${mmss(o.audio_dur)})` : ''}</button></div>` : ''}</div>`).join('')}
      ${items.length > 3 ? `<button class="linkbtn" data-act="ov-all">${ovAll ? 'Minder tonen' : `Alle overdrachten (${items.length})`}</button>` : ''}</div>`;
  }
  function editOv(o = {}) {
    if (ctx.ovMissing?.()) { toast('De database is nog niet klaar voor overdrachten'); return; }
    const rows = ctx.isMissing() ? [] : ctx.getItems(), t0 = today();
    // Standaard: wie de kinderen vanochtend had (op een wisseldag is dat wie ze afgeeft)
    const def = o.author || morning(t0, rows) || who(t0, rows) || 'frans';
    let stopMic = () => {}, memo = null;
    const signed = async path => { const { data } = await sb.storage.from(OV_BUCKET).createSignedUrl(path, 600).catch(() => ({})); return data?.signedUrl || null; };
    ctx.openDialog({
      title: o.id ? 'Overdracht' : 'Nieuwe overdracht',
      fields: [
        { name: 'author', label: 'Van', type: 'select', options: Object.values(PARENTS), value: PARENTS[def] },
        { name: 'body', label: 'Wat speelt er? (slaap, eten, school, huiswerk, medicijnen, stemming, afspraken)', type: 'textarea', value: o.body || '' }
      ],
      onSave: async v => {
        stopMic();
        if (memo?.busy()) { toast('Tik eerst op Klaar met opnemen'); return false; }
        const ms = memo?.state || {}, body = (v.body || '').slice(0, 4000);
        if (!body && !ms.blob && !(ms.keepOld && o.audio)) { toast('Spreek eerst iets in of typ een paar woorden'); return false; }
        const author = Object.keys(PARENTS).find(k => PARENTS[k] === v.author) || def;
        const row = { author, body, updated_at: new Date().toISOString() };
        // Nieuwe opname eerst uploaden; de oude pas weghalen als alles gelukt is
        if (ms.blob) {
          const at = audioType(ms.blob) || { type: 'audio/mp4', ext: 'm4a' };
          const path = `${crypto.randomUUID()}.${at.ext}`;
          const { error } = await sb.storage.from(OV_BUCKET).upload(path, ms.blob, { contentType: at.type });
          if (error) { toast('Spraakbericht opslaan mislukt: ' + error.message); return false; }
          row.audio = path; row.audio_dur = ms.secs;
        } else if (!ms.keepOld && o.audio) { row.audio = null; row.audio_dur = null; }
        const ok = await run(o.id ? sb.from('coouder_overdracht').update(row).eq('id', o.id) : sb.from('coouder_overdracht').insert(row), 'Overdracht bewaard');
        if (!ok) { if (row.audio) sb.storage.from(OV_BUCKET).remove([row.audio]); return ok; }
        if (o.audio && row.audio !== undefined && row.audio !== o.audio) sb.storage.from(OV_BUCKET).remove([o.audio]);
        await ctx.load('coouder_overdracht'); render();
        return ok;
      },
      onDelete: o.id ? async () => { stopMic(); memo?.cancel(); if (await run(sb.from('coouder_overdracht').delete().eq('id', o.id), 'Verwijderd')) { if (o.audio) sb.storage.from(OV_BUCKET).remove([o.audio]); await ctx.load('coouder_overdracht'); render(); } } : null
    });
    const ta = document.querySelector('#f-body');
    if (ta) {
      ta.rows = 8; ta.placeholder = 'Bijv. Zoë sliep slecht, heeft morgen gym. Sven moet zijn leesboek nog afmaken.';
      stopMic = micButton(ta, toast);
      // Spraakbericht onder de tekst; opnemen zet het inspreken-als-tekst stil (één microfoon tegelijk)
      const box = document.createElement('div'); box.className = 'co-memobox';
      ta.parentElement.parentElement.querySelector('.co-mic')?.insertAdjacentElement('afterend', box) || ta.insertAdjacentElement('afterend', box);
      memo = voiceMemo(box, { toast, beforeStart: () => stopMic(), existing: o.audio ? { dur: o.audio_dur, url: () => signed(o.audio) } : null });
      ta.closest('dialog')?.addEventListener('close', () => { stopMic(); memo?.cancel(); }, { once: true });
    }
  }

  // Agenda-abonnement voor Apple Agenda: één link, per dag één regel (🔵 Frans, 🟠 Samantha, 🔁 Wissel 14:00).
  // De feed komt van de edge function coouder-agenda; de token staat in de tabel agenda_feed (niet in de repo).
  const cal = root.querySelector('#coCal');
  async function showCal() {
    const { data } = await sb.from('agenda_feed').select('token').eq('id', 1).maybeSingle();
    if (!data?.token) { cal.innerHTML = ''; return; }
    const url = `webcal://${new URL(SUPABASE_URL).host}/functions/v1/coouder-agenda?token=${encodeURIComponent(data.token)}`;
    cal.innerHTML = `<div class="co-why co-cal"><b>📅 In Apple Agenda</b>
      <p>Tik op de knop en kies <b>Abonneer</b>. Je krijgt één agenda "Co-ouderschap" met per dag bij wie de kinderen zijn: 🔵 Frans, 🟠 Samantha of 🔁 Wissel 14:00. Wijzigingen hier komen vanzelf mee. Doe het op elke iPhone apart.</p>
      <a class="btn co-f" href="${esc(url)}">Zet in Apple Agenda</a></div>`;
  }
  showCal();

  function edit(day) {
    if (ctx.isMissing()) { toast('De database is nog niet klaar voor aanpassingen'); return; }
    const rows = ctx.getItems(), r = rows.find(x => x.day === day);
    const opts = [RITME, ...CHOICES.map(c => c[0])];
    const cur = r && (PARENTS[r.parent] || PARENTS[r.morning]) ? CHOICES.find(c => c[1] === morning(day, rows) && c[2] === who(day, rows)) : null;
    ctx.openDialog({
      title: parse(day).toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' }),
      fields: [
        { name: 'parent', label: 'Bij wie zijn de kinderen? (wissel altijd om 14:00)', type: 'select', options: opts, value: cur ? cur[0] : RITME },
        { name: 'note', label: 'Notitie (optioneel, bijv. kerstavond of ruil)', value: r?.note || '' }
      ],
      onSave: async v => {
        const c = CHOICES.find(x => x[0] === v.parent), parent = c ? c[2] : null, morningP = c ? c[1] : null;
        const note = (v.note || '').slice(0, 120);
        // Volgens ritme en geen notitie: de uitzondering weghalen
        const ok = !parent && !note
          ? (r ? await run(sb.from('coouder_dagen').delete().eq('day', day), 'Terug naar het ritme') : true)
          : await run(sb.from('coouder_dagen').upsert({ day, parent, morning: morningP, note, updated_at: new Date().toISOString() }), 'Opgeslagen');
        if (ok) { await ctx.load('coouder_dagen'); render(); }
        return ok;
      }
    });
  }

  root.addEventListener('click', ev => {
    const el = ev.target.closest('[data-act]'); if (!el) return;
    const act = el.dataset.act;
    if (act === 'prev' || act === 'next') {
      const d = parse(month + '-01'); d.setMonth(d.getMonth() + (act === 'next' ? 1 : -1));
      const m = iso(d).slice(0, 7); if (m < START.slice(0, 7)) return;
      month = m; render(); return;
    }
    if (act === 'ov-new') { editOv(); return; }
    if (act === 'ov-play') {
      const o = (ctx.getOverdracht?.() || []).find(x => x.id === el.dataset.id); if (!o?.audio) return;
      el.disabled = true;
      sb.storage.from(OV_BUCKET).createSignedUrl(o.audio, 600).then(({ data }) => {
        if (!data?.signedUrl) { el.disabled = false; toast('Afspelen lukt nu niet'); return; }
        el.parentElement.innerHTML = `<audio controls autoplay src="${esc(data.signedUrl)}"></audio>`;
      }).catch(() => { el.disabled = false; toast('Afspelen lukt nu niet'); });
      return;
    }
    if (act === 'ov-edit') { const o = (ctx.getOverdracht?.() || []).find(x => x.id === el.dataset.id); if (o) editOv(o); return; }
    if (act === 'ov-all') { ovAll = !ovAll; render(); return; }
    if (act === 'var') { variant = +el.dataset.i; render(); return; }
    if (act === 'day') { if (variant) { toast('Dit is een voorbeeld. Kies "2 op, 2 af" om dagen aan te passen.'); return; } edit(el.dataset.d); }
  });

  return { render };
}
