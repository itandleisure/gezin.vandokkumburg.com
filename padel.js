// Padel staat vast op maandag en woensdag van 11 tot 12 uur.
// PADEL_PAUZE: periodes (van, tot en met) zonder padel, bijv. om een blessure te laten herstellen.
// Dan staat er op ma en wo wandelen van 11 tot 12, telt de padelreeks niet als gebroken en komen er geen padelmeldingen.
// Na de einddatum komt padel vanzelf terug. Dezelfde lijst staat in supabase/functions/gezond-push/index.ts: pas die samen aan.
export const PADEL_PAUZE = [['2026-11-30', '2026-12-31']];
const pad = n => String(n).padStart(2, '0');
const isoOf = d => (typeof d === 'string' ? d : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
const dowOf = d => (new Date(isoOf(d) + 'T12:00:00').getDay() + 6) % 7;
// Ligt deze dag (iso-tekst of Date) in een pauze?
export const padelPauze = d => { const s = isoOf(d); return PADEL_PAUZE.some(([a, b]) => s >= a && s <= b); };
// Laatste dag van de pauze waar deze dag in valt, als "31 december"
export const pauzeTot = d => { const s = isoOf(d), p = PADEL_PAUZE.find(([a, b]) => s >= a && s <= b);
  return p ? new Date(p[1] + 'T12:00:00').toLocaleDateString('nl-NL', { day: 'numeric', month: 'long' }) : ''; };
const vast = d => { const w = dowOf(d); return w === 0 || w === 2; };
// Wordt er op deze dag gepadeld (ma/wo, buiten een pauze)?
export const isPadelDag = d => vast(d) && !padelPauze(d);
// Is dit een ma/wo in een pauze, dus wandelen in plaats van padel?
export const isWandelDag = d => vast(d) && padelPauze(d);
