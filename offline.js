// Offline opstarten: is er internet, en de laatst geladen gegevens per tabel op dit toestel.
// Zonder internet slaat app.js het inloggen bij familie (eisToegang) over: dat zou anders tot 30 seconden blijven proberen
// en je daarna naar de inlogpagina sturen, die offline niet laadt. De app toont dan de gegevens uit localStorage
// (`gezin-data:<gebruiker>:<tabel>`, bijgewerkt na elke geslaagde lading). Wijzigen kan alleen online.

// Snel kijken of Supabase bereikbaar is. Elk antwoord (ook 401) = online; niets binnen `ms` = offline.
export async function bereikbaar(url, key, ms = 4000) {
  if (navigator.onLine === false) return false;
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
  try { await fetch(url + '/auth/v1/health', { headers: { apikey: key }, signal: ac.signal, cache: 'no-store' }); return true; }
  catch { return false; }
  finally { clearTimeout(t); }
}
// Laatst bekende gebruiker op dit toestel (sessie.js van familie bewaart dat in vdk-toegang)
export function bekendeGebruiker(app = 'gezin') {
  try { const o = JSON.parse(localStorage.getItem('vdk-toegang') || 'null'); return o && o.id && (o.apps || []).includes(app) ? o.id : null; } catch { return null; }
}
const key = (uid, t) => `gezin-data:${uid || 'x'}:${t}`;
export function bewaar(uid, t, rows) {
  try { localStorage.setItem(key(uid, t), JSON.stringify(rows)); } catch { /* vol: dan alleen online */ }
}
export function lees(uid, t) {
  try { const v = localStorage.getItem(key(uid, t)); return v ? JSON.parse(v) : null; } catch { return null; }
}
// Netwerkfout (geen internet) in plaats van een fout van de database
export const netwerkFout = e => !!e && /fetch|network|load failed|internet|offline|aborted/i.test(String(e.message || e));
