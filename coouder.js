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
  // Buiten het label zetten: anders springt een tik op de knoppen of het lijstje naar het tekstvak
  (ta.closest('label') || ta).insertAdjacentElement('afterend', wrap);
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
      box.innerHTML = `<button type="button" class="btn co-recbtn" data-m="rec">🎙️ Inspreken</button>
        <small class="co-mictip">Neem een spraakbericht op. De ander kan het daarna beluisteren.</small>`;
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

// Foto's bij een overdracht: verkleind tot max 1600 px JPEG, in bucket 'overdracht' onder foto/<uuid>.jpg
const PLACES = { '': 'Algemeen', appartement: 'Appartement', huis: 'Huis' };
async function shrinkPhoto(file, max = 1600) {
  try {
    const url = URL.createObjectURL(file);
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.82));
    if (blob) return blob;
  } catch { /* origineel gebruiken */ }
  return file;
}
function photoBox(box, { esc, toast, existing = [], urls }) {
  const st = { keep: existing.slice(), add: [] };
  const draw = async () => {
    const old = st.keep.length ? await urls(st.keep) : {};
    box.innerHTML = `<b class="co-sub">📷 Foto's</b>
      <div class="co-thumbs">${st.keep.map((p, i) => `<span class="co-thumb"><img src="${esc(old[p] || '')}" alt=""><button type="button" data-p="del-old" data-i="${i}" aria-label="Foto weghalen">×</button></span>`).join('')}
      ${st.add.map((a, i) => `<span class="co-thumb"><img src="${a.url}" alt=""><button type="button" data-p="del-new" data-i="${i}" aria-label="Foto weghalen">×</button></span>`).join('')}</div>
      <label class="btn co-addphoto">＋ Foto toevoegen<input type="file" accept="image/*" multiple hidden></label>`;
    box.querySelector('input').onchange = async e => {
      const files = [...e.target.files].slice(0, 10 - st.keep.length - st.add.length);
      for (const f of files) { const blob = await shrinkPhoto(f); if (blob.size > 5 * 1048576) { toast('Foto te groot'); continue; } st.add.push({ blob, url: URL.createObjectURL(blob) }); }
      draw();
    };
  };
  box.onclick = e => {
    const b = e.target.closest('[data-p]'); if (!b) return;
    if (b.dataset.p === 'del-old') st.keep.splice(+b.dataset.i, 1);
    if (b.dataset.p === 'del-new') { URL.revokeObjectURL(st.add[+b.dataset.i].url); st.add.splice(+b.dataset.i, 1); }
    draw();
  };
  draw();
  return st;
}
// Lijstje: wat moet er gedaan of gehaald worden, per plek (Appartement / Huis / Algemeen). Afvinken kan later in de lijst.
function listBox(box, { esc, items = [] }) {
  const st = { items: items.map(x => ({ ...x })) };
  const draw = () => {
    box.innerHTML = `<b class="co-sub">☑️ Lijstje (doen of meenemen)</b>
      ${st.items.map((x, i) => `<div class="co-li"><span>${x.where ? `<em>${esc(PLACES[x.where] || '')}</em> ` : ''}${esc(x.text)}</span><button type="button" data-l="del" data-i="${i}" aria-label="Weghalen">×</button></div>`).join('')}
      <div class="co-liadd"><input type="text" placeholder="Bijv. gymtas ophalen" maxlength="120" autocomplete="off">
        <select aria-label="Waar">${Object.entries(PLACES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
        <button type="button" class="btn" data-l="add">＋</button></div>`;
    const inp = box.querySelector('input');
    inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); add(); } };
  };
  const add = () => {
    const inp = box.querySelector('input'), sel = box.querySelector('select'), t = inp.value.trim(); if (!t) return;
    const where = sel.value; st.items.push({ text: t.slice(0, 120), where, done: false });
    draw(); const i2 = box.querySelector('input'); box.querySelector('select').value = where; i2.focus();
  };
  box.onclick = e => {
    const b = e.target.closest('[data-l]'); if (!b) return;
    if (b.dataset.l === 'add') add();
    if (b.dataset.l === 'del') { st.items.splice(+b.dataset.i, 1); draw(); }
  };
  draw();
  // Wat nog in het invulveld staat telt ook mee bij Opslaan
  st.pending = () => { const t = box.querySelector('input')?.value.trim(); return t ? [{ text: t.slice(0, 120), where: box.querySelector('select').value, done: false }] : []; };
  return st;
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
  let ovAll = false, ovArch = false;
  const when = o => { const d = new Date(o.created_at); return `${d.toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' })}, ${d.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}`; };
  function renderOv(rows) {
    if (variant) { ov.innerHTML = ''; return; }
    const all = (ctx.getOverdracht?.() || []).slice().sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    // Open overdrachten bovenaan; met "✓ Klaar" weggezet (done_at) staan ingeklapt onder Afgerond
    const items = all.filter(o => !o.done_at), done = all.filter(o => o.done_at);
    const show = ovAll ? items : items.slice(0, 3);
    const card = o => `<div class="co-ovitem ${o.author === 'frans' ? 'co-f' : 'co-s'}${o.done_at ? ' is-done' : ''}">
        <div class="co-ovhead"><small><b>${esc(PARENTS[o.author] || '')}</b> · ${esc(when(o))}</small>
          <button class="co-ovedit" data-act="ov-edit" data-id="${esc(o.id)}">✎ Aanpassen</button></div>
        ${o.audio ? `<div class="co-ovplay"><button class="btn" data-act="ov-play" data-id="${esc(o.id)}">▶︎ Beluister${o.audio_dur ? ` (${mmss(o.audio_dur)})` : ''}</button></div>` : ''}
        ${o.body ? `<button class="co-ovtext" data-act="ov-edit" data-id="${esc(o.id)}"><span>${esc(o.body)}</span></button>` : ''}
        ${(o.items || []).length ? `<div class="co-ovlist">${Object.keys(PLACES).filter(w => o.items.some(x => (x.where || '') === w)).map(w => `${w ? `<small>${esc(PLACES[w])}</small>` : ''}${o.items.map((x, i) => (x.where || '') === w ? `<button class="co-tick${x.done ? ' done' : ''}" data-act="ov-tick" data-id="${esc(o.id)}" data-i="${i}" aria-pressed="${!!x.done}"><i>${x.done ? '✓' : ''}</i>${esc(x.text)}</button>` : '').join('')}`).join('')}</div>` : ''}
        ${(o.photos || []).length ? `<div class="co-thumbs co-ovphotos">${o.photos.map(p => `<button class="co-thumb" data-act="ov-photo" data-p="${esc(p)}"><img data-src="${esc(p)}" alt="Foto"></button>`).join('')}</div>` : ''}
        <div class="co-ovfoot"><button class="btn${o.done_at ? '' : ' co-done'}" data-act="ov-done" data-id="${esc(o.id)}">${o.done_at ? '↩ Terugzetten' : '✓ Klaar, wegzetten'}</button></div></div>`;
    ov.innerHTML = `<div class="co-why co-ov"><b>📝 Overdracht</b>
      <p>Spreek in wat er speelt, met eventueel een kort tekstje, een lijstje of foto's. Is alles gedaan, tik dan op ✓ Klaar.</p>
      <button class="btn co-ovnew" data-act="ov-new">＋ Nieuwe overdracht</button>
      ${ctx.ovMissing?.() ? '<p class="empty">Overdrachten kunnen nog niet bewaard worden: de tabel staat nog niet in de database.</p>' : ''}
      ${show.map(card).join('')}
      ${items.length > 3 ? `<button class="linkbtn" data-act="ov-all">${ovAll ? 'Minder tonen' : `Alle open overdrachten (${items.length})`}</button>` : ''}
      ${done.length ? `<details class="co-ovarch"${ovArch ? ' open' : ''}><summary>Afgerond (${done.length}) ▾</summary>${done.slice(0, 20).map(card).join('')}</details>` : ''}</div>`;
    const d = ov.querySelector('.co-ovarch'); if (d) d.addEventListener('toggle', () => { ovArch = d.open; if (d.open) fillPhotos(); });
    fillPhotos();
  }
  // Tijdelijke links voor foto's, 50 minuten bewaard zodat de lijst niet bij elke render opnieuw vraagt
  const urlCache = new Map();
  async function photoUrls(paths) {
    const now = Date.now(), need = paths.filter(p => !(urlCache.get(p)?.exp > now));
    if (need.length) {
      const { data } = await sb.storage.from(OV_BUCKET).createSignedUrls(need, 3600).catch(() => ({}));
      (data || []).forEach(d => { if (d.signedUrl) urlCache.set(d.path, { url: d.signedUrl, exp: now + 3000e3 }); });
    }
    return Object.fromEntries(paths.map(p => [p, urlCache.get(p)?.url || '']));
  }
  async function fillPhotos() {
    const imgs = [...ov.querySelectorAll('img[data-src]')]; if (!imgs.length) return;
    const u = await photoUrls([...new Set(imgs.map(i => i.dataset.src))]);
    imgs.forEach(i => { if (u[i.dataset.src]) i.src = u[i.dataset.src]; });
  }
  // Foto's groot bekijken: vegen naar links/rechts voor de volgende, inzoomen met twee vingers of dubbeltik,
  // ingezoomd slepen met één vinger. De app zet zoomen van de pagina uit, dus dit doen we zelf.
  function showPhoto(urls, start = 0) {
    const d = document.createElement('div'); d.className = 'co-lightbox';
    d.innerHTML = `<div class="co-lbtrack">${urls.map(u => `<div class="co-lbslide"><img src="${esc(u)}" alt="Foto" draggable="false"></div>`).join('')}</div>
      <div class="co-lbbar">${urls.length > 1 ? '<button class="btn" data-lb="prev" aria-label="Vorige foto">‹</button>' : ''}<span class="co-lbcount"></span>${urls.length > 1 ? '<button class="btn" data-lb="next" aria-label="Volgende foto">›</button>' : ''}<button class="btn" data-lb="close">✕ Sluiten</button></div>`;
    document.body.append(d);
    const track = d.querySelector('.co-lbtrack'), imgs = [...d.querySelectorAll('.co-lbslide img')], count = d.querySelector('.co-lbcount');
    let i = start, z = { s: 1, x: 0, y: 0 };
    const applyZoom = () => { imgs[i].style.transform = `translate(${z.x}px, ${z.y}px) scale(${z.s})`; };
    const go = (n, anim = true) => {
      imgs[i].style.transform = ''; z = { s: 1, x: 0, y: 0 };
      i = Math.max(0, Math.min(urls.length - 1, n));
      track.style.transition = anim ? 'transform .25s ease' : 'none';
      track.style.transform = `translateX(${-i * 100}%)`;
      count.textContent = urls.length > 1 ? `${i + 1} / ${urls.length}` : '';
    };
    const close = () => { d.remove(); document.removeEventListener('keydown', key); };
    const key = e => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1); };
    document.addEventListener('keydown', key);
    d.querySelector('.co-lbbar').onclick = e => { const b = e.target.closest('[data-lb]')?.dataset.lb; if (b === 'close') close(); if (b === 'prev') go(i - 1); if (b === 'next') go(i + 1); };
    // Aanraken: één vinger = vegen (of slepen als ingezoomd), twee vingers = knijpen
    let t0 = null, lastTap = 0;
    const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    track.addEventListener('touchstart', e => {
      const t = e.touches;
      if (t.length === 2) t0 = { pinch: dist(t), s: z.s };
      else if (t.length === 1) t0 = { x: t[0].clientX, y: t[0].clientY, zx: z.x, zy: z.y, at: Date.now() };
    }, { passive: true });
    track.addEventListener('touchmove', e => {
      if (!t0) return; e.preventDefault();
      const t = e.touches;
      if (t.length === 2 && t0.pinch) { z.s = Math.max(1, Math.min(4, t0.s * dist(t) / t0.pinch)); if (z.s === 1) { z.x = z.y = 0; } applyZoom(); return; }
      if (t.length !== 1 || t0.pinch) return;
      const dx = t[0].clientX - t0.x, dy = t[0].clientY - t0.y;
      if (z.s > 1) { z.x = t0.zx + dx; z.y = t0.zy + dy; applyZoom(); }
      else { track.style.transition = 'none'; track.style.transform = `translateX(calc(${-i * 100}% + ${dx}px))`; t0.dx = dx; }
    }, { passive: false });
    track.addEventListener('touchend', e => {
      if (!t0 || e.touches.length) { if (e.touches.length === 1 && t0?.pinch) t0 = { x: e.touches[0].clientX, y: e.touches[0].clientY, zx: z.x, zy: z.y, at: Date.now(), afterPinch: true }; return; }
      const moved = Math.abs(t0.dx || 0);
      if (z.s === 1 && !t0.pinch && !t0.afterPinch) {
        if (moved > 50) go(i + (t0.dx < 0 ? 1 : -1)); else go(i);
        // Dubbeltik = inzoomen of terug
        if (moved < 10 && Date.now() - t0.at < 250) { if (Date.now() - lastTap < 300) { z.s = 2.5; applyZoom(); lastTap = 0; } else lastTap = Date.now(); }
      } else if (z.s > 1 && !t0.pinch && Date.now() - t0.at < 250 && Math.hypot(z.x - t0.zx, z.y - t0.zy) < 10) {
        if (Date.now() - lastTap < 300) { z = { s: 1, x: 0, y: 0 }; applyZoom(); lastTap = 0; } else lastTap = Date.now();
      }
      t0 = null;
    });
    // Met de muis: dubbelklik zoomt
    track.addEventListener('dblclick', () => { z = z.s > 1 ? { s: 1, x: 0, y: 0 } : { s: 2.5, x: 0, y: 0 }; applyZoom(); });
    go(start, false);
  }
  function editOv(o = {}) {
    if (ctx.ovMissing?.()) { toast('De database is nog niet klaar voor overdrachten'); return; }
    const rows = ctx.isMissing() ? [] : ctx.getItems(), t0 = today();
    // Standaard: wie de kinderen vanochtend had (op een wisseldag is dat wie ze afgeeft)
    const def = o.author || morning(t0, rows) || who(t0, rows) || 'frans';
    let stopMic = () => {}, memo = null, pics = null, lst = null;
    const signed = async path => { const { data } = await sb.storage.from(OV_BUCKET).createSignedUrl(path, 600).catch(() => ({})); return data?.signedUrl || null; };
    ctx.openDialog({
      title: o.id ? 'Overdracht' : 'Nieuwe overdracht',
      fields: [
        { name: 'author', label: 'Van', type: 'select', options: Object.values(PARENTS), value: PARENTS[def] },
        { name: 'body', label: 'Kort tekstje (mag ook leeg)', type: 'textarea', value: o.body || '' }
      ],
      onSave: async v => {
        stopMic();
        if (memo?.busy()) { toast('Tik eerst op Klaar met opnemen'); return false; }
        const ms = memo?.state || {}, body = (v.body || '').slice(0, 4000);
        const list = lst ? [...lst.items, ...lst.pending()] : (o.items || []);
        const nPhotos = pics ? pics.keep.length + pics.add.length : (o.photos || []).length;
        if (!body && !ms.blob && !(ms.keepOld && o.audio) && !list.length && !nPhotos) { toast('Spreek iets in, typ iets, of zet er een foto of lijstje bij'); return false; }
        const author = Object.keys(PARENTS).find(k => PARENTS[k] === v.author) || def;
        const row = { author, body, updated_at: new Date().toISOString() };
        if (lst && (list.length || (o.items || []).length)) row.items = list;
        // Nieuwe foto's uploaden; weggehaalde foto's pas na het opslaan verwijderen
        const newPaths = [];
        if (pics) {
          for (const a of pics.add) {
            const path = `foto/${crypto.randomUUID()}.jpg`;
            const { error } = await sb.storage.from(OV_BUCKET).upload(path, a.blob, { contentType: 'image/jpeg' });
            if (error) { if (newPaths.length) sb.storage.from(OV_BUCKET).remove(newPaths); toast('Foto opslaan mislukt: ' + error.message); return false; }
            newPaths.push(path);
          }
          if (newPaths.length || pics.keep.length !== (o.photos || []).length) row.photos = [...pics.keep, ...newPaths];
        }
        // Nieuwe opname eerst uploaden; de oude pas weghalen als alles gelukt is
        if (ms.blob) {
          const at = audioType(ms.blob) || { type: 'audio/mp4', ext: 'm4a' };
          const path = `${crypto.randomUUID()}.${at.ext}`;
          const { error } = await sb.storage.from(OV_BUCKET).upload(path, ms.blob, { contentType: at.type });
          if (error) { toast('Spraakbericht opslaan mislukt: ' + error.message); return false; }
          row.audio = path; row.audio_dur = ms.secs;
        } else if (!ms.keepOld && o.audio) { row.audio = null; row.audio_dur = null; }
        const ok = await run(o.id ? sb.from('coouder_overdracht').update(row).eq('id', o.id) : sb.from('coouder_overdracht').insert(row), 'Overdracht bewaard');
        if (!ok) { const rm = [...newPaths, ...(row.audio ? [row.audio] : [])]; if (rm.length) sb.storage.from(OV_BUCKET).remove(rm); return ok; }
        if (o.audio && row.audio !== undefined && row.audio !== o.audio) sb.storage.from(OV_BUCKET).remove([o.audio]);
        const gone = (o.photos || []).filter(p => row.photos && !row.photos.includes(p)); if (gone.length) sb.storage.from(OV_BUCKET).remove(gone);
        await ctx.load('coouder_overdracht'); render();
        return ok;
      },
      onDelete: o.id ? async () => { stopMic(); memo?.cancel(); if (await run(sb.from('coouder_overdracht').delete().eq('id', o.id), 'Verwijderd')) { const rm = [...(o.audio ? [o.audio] : []), ...(o.photos || [])]; if (rm.length) sb.storage.from(OV_BUCKET).remove(rm); await ctx.load('coouder_overdracht'); render(); } } : null
    });
    const ta = document.querySelector('#f-body');
    if (ta) {
      ta.rows = 3; ta.placeholder = 'Bijv. Zoë heeft morgen gym.';
      // Eerst het spraakbericht (bovenaan, groot), dan het korte tekstje, het lijstje en de foto's.
      // Inspreken = een geluidsopname om te beluisteren; geen omzetten naar tekst meer (wens van Frans, 9 dec).
      const label = ta.closest('label') || ta;
      const box = document.createElement('div'); box.className = 'co-memobox';
      label.insertAdjacentElement('beforebegin', box);
      memo = voiceMemo(box, { toast, existing: o.audio ? { dur: o.audio_dur, url: () => signed(o.audio) } : null });
      const lb = document.createElement('div'); lb.className = 'co-listbox'; label.insertAdjacentElement('afterend', lb);
      lst = listBox(lb, { esc, items: o.items || [] });
      const pb = document.createElement('div'); pb.className = 'co-photobox'; lb.insertAdjacentElement('afterend', pb);
      pics = photoBox(pb, { esc, toast, existing: o.photos || [], urls: photoUrls });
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
    if (act === 'ov-photo') {
      // Alle foto's van deze overdracht, beginnend bij de aangetikte
      const box = [...el.parentElement.querySelectorAll('[data-act="ov-photo"]')].map(b => b.dataset.p);
      const urls = box.map(p => urlCache.get(p)?.url).filter(Boolean);
      const at = urls.indexOf(urlCache.get(el.dataset.p)?.url);
      if (urls.length) showPhoto(urls, Math.max(0, at));
      return;
    }
    if (act === 'ov-done') {
      const o = (ctx.getOverdracht?.() || []).find(x => x.id === el.dataset.id); if (!o) return;
      const done_at = o.done_at ? null : new Date().toISOString();
      el.disabled = true;
      run(sb.from('coouder_overdracht').update({ done_at }).eq('id', o.id), done_at ? 'Weggezet bij Afgerond' : 'Teruggezet').then(async ok => { if (ok) { await ctx.load('coouder_overdracht'); render(); } else el.disabled = false; });
      return;
    }
    if (act === 'ov-tick') {
      const o = (ctx.getOverdracht?.() || []).find(x => x.id === el.dataset.id); if (!o) return;
      const items = (o.items || []).map((x, i) => i === +el.dataset.i ? { ...x, done: !x.done } : x);
      o.items = items; render();   // meteen tonen, daarna opslaan
      run(sb.from('coouder_overdracht').update({ items }).eq('id', o.id)).then(ok => { if (!ok) ctx.load('coouder_overdracht').then(render); });
      return;
    }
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
