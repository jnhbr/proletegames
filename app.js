// Proletegames: alle Spiele des MST. Die Spiele selbst (Regeln, Tafel, Rangliste) kommen aus ../proleteferie/games.js,
// hier stehen nur Rahmen, Namen und Datenbank. Daten: Firestore proletegames/<code>/personen und /spiele.
window.GAMES_APP = true;
window.RV = window.RV || {};
const S = { code: null, info: null, personen: null, spiele: [], ansicht: 'games', sheet: null };
const fb = { db: null, unsub: [] };
const EMU = location.hostname === 'localhost' && location.search.includes('emu'); // Test mit lokaler Datenbank, siehe README

/* ---------- Hilfen (gleiche Namen wie in Proleteferie, games.js braucht sie) ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const zahl = s => { const x = parseFloat(String(s).replace(/[’' ]/g, '').replace(',', '.')); return isFinite(x) ? x : 0; };
const ls = { get: (k, d = null) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } }, set: (k, v) => localStorage.setItem(k, JSON.stringify(v)), del: k => localStorage.removeItem(k) };
const pfad = c => `proletegames/${c || S.code}`;
const personen = () => S.info?.personen || [];
const pname = id => personen().find(p => p.id === id)?.name || '?';
const ichId = () => { const id = ls.get('pf_ich_' + S.code); return personen().some(p => p.id === id) ? id : null; };
const initialen = n => String(n || '?').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
const pfeil = '<svg class="r-pfeil" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>';
const normN = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
const fehler = e => toast('Hat nicht geklappt: ' + (e?.code || e?.message || e));
let tt, tAkt = [];
function toast(t, akt = []) { const e = $('#toast'); tAkt = akt; e.innerHTML = `<span>${esc(t)}</span>${akt.map((a, i) => `<button data-ti="${i}">${esc(a[0])}</button>`).join('')}`; e.classList.toggle('aktiv', akt.length > 0); e.classList.add('da'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('da', 'aktiv'), akt.length ? 5500 : 2600); }
$('#toast').addEventListener('click', e => { const b = e.target.closest('[data-ti]'); if (!b) return; const a = tAkt[+b.dataset.ti]; $('#toast').classList.remove('da', 'aktiv'); clearTimeout(tt); a && a[1](); });

const OFFEN = new Set();
const klapp = (id, titel, vorschau, inhalt) => `<details class="klapp" data-sek="${id}" ${OFFEN.has(id) ? 'open' : ''}><summary><span class="k-titel">${esc(titel)}</span><span class="k-vorschau">${esc(vorschau)}</span><span class="k-pfeil"></span></summary><div class="k-inhalt">${inhalt}</div></details>`;
document.addEventListener('toggle', e => { const d = e.target; if (d.matches?.('details[data-sek]')) d.open ? OFFEN.add(d.dataset.sek) : OFFEN.delete(d.dataset.sek); }, true);

function sheet(html, { fest = false, typ = '' } = {}) {
  schliesse();
  const o = document.createElement('div'); o.className = 'overlay'; o.dataset.typ = typ;
  o.innerHTML = `<div class="sheet">${html}</div>`;
  if (!fest) o.addEventListener('click', e => { if (e.target === o) schliesse(); });
  document.body.appendChild(o); S.sheet = o;
  requestAnimationFrame(() => o.classList.add('offen'));
  return o.firstElementChild;
}
function schliesse() { const o = S.sheet; if (!o) return; S.sheet = null; o.classList.remove('offen'); setTimeout(() => o.remove(), 250); }
const kopfS = (t, zu = true) => `<div class="s-kopf"><span class="s-titel">${t}</span>${zu ? '<button class="s-zu" data-a="zu" aria-label="Schliessen">×</button>' : ''}</div>`;

/* ---------- Namen ---------- */
// Angezeigt wird der Vorname. Gibt es ihn mehrmals, kommen so viele Buchstaben vom Nachnamen dazu, bis es eindeutig ist
function namenSetzen(liste) {
  const voll = p => `${p.vor} ${p.nach || ''}`.trim();
  return liste.map(p => {
    const gleich = liste.filter(q => q.id !== p.id && normN(q.vor) === normN(p.vor)), n = p.nach || '';
    let name = p.vor;
    if (gleich.length && n) { let k = 1; while (k < n.length && gleich.some(q => normN((q.nach || '').slice(0, k)) === normN(n.slice(0, k)))) k++; name = `${p.vor} ${n.slice(0, k)}${k < n.length ? '.' : ''}`; }
    return { ...p, name, voll: voll(p) };
  }).sort((a, b) => a.voll.localeCompare(b.voll, 'de'));
}
let suche = '';
const namenListe = () => { const q = normN(suche), l = personen().filter(p => !q || normN(p.voll).split(' ').some(w => w.startsWith(q)) || normN(p.voll).startsWith(q));
  return l.length ? l.map(p => `<button class="n-zeile" data-a="n-ich" data-id="${p.id}"><b>${esc(p.vor)}</b><span>${esc(p.nach || '')}</span></button>`).join('') : '<p class="text">Diesen Namen gibt es noch nicht. Unten kannst du dich hinzufügen.</p>'; };
const neuFelder = zweck => `<div class="n-neu"><input class="feld" id="n-vor" placeholder="Vorname" autocomplete="off" autocapitalize="words"><input class="feld" id="n-nach" placeholder="Nachname" autocomplete="off" autocapitalize="words"></div>
  <button class="btn gelb" data-a="n-dazu" data-zweck="${zweck}">Hinzufügen</button>`;
const werHtml = () => `<div class="wrap n-wer"><img class="n-karte" src="icon-512.png" alt=""><h1>Wie heisst du?</h1>
  <input class="feld" id="n-suche" placeholder="Name suchen" autocomplete="off" value="${esc(suche)}">
  <div id="n-liste">${namenListe()}</div>
  <div class="abschnitt">Nicht in der Liste?</div>${neuFelder('ich')}</div>`;
function neuePerson(zweck) {
  const vor = $('#n-vor').value.trim().replace(/\s+/g, ' '), nach = $('#n-nach').value.trim().replace(/\s+/g, ' ');
  if (!vor || !nach) return toast('Bitte Vorname und Nachname eingeben');
  let p = personen().find(x => normN(x.vor) === normN(vor) && normN(x.nach) === normN(nach));
  if (p) toast(`${p.voll} gibt es schon`);
  else {
    p = { id: 'g' + gUid(), vor, nach };
    const fav = zweck !== 'ich' && favIds();
    fb.db.doc(`${pfad()}/personen/${p.id}`).set({ vor, nach, seit: Date.now() }).catch(fehler);
    S.info = { ...S.info, personen: namenSetzen([...personen(), p]) };
    if (fav) favSpeichern([...fav, p.id]);
  }
  if (zweck === 'ich') { ls.set('pf_ich_' + S.code, p.id); suche = ''; schliesse(); render(); scrollTo(0, 0); }
  else if (zweck === 'spiel' && GN) { if (!GN.liste.includes(p.id)) GN.liste.unshift(p.id); if (!GN.spieler.includes(p.id)) GN.spieler.push(p.id); gnZeichnen(); }
  else { schliesse(); render(); }
}

/* ---------- Favoriten ---------- */
// Wer beim Spielstart zur Auswahl steht, jeder für sich: personen/<ich>.fav (Liste) und .favZeit.
// Ohne eigene Liste gilt der Standard: alle mit personen/<id>.std (gesetzt mit anlegen.mjs). Gibt es keinen, stehen alle da
const ichP = () => personen().find(p => p.id === ichId());
const favIds = () => { const i = ichP(); if (!i) return null; if (i.fav) return i.fav; const std = personen().filter(p => p.std).map(p => p.id); return std.length ? std : null; };
const favNeu = () => { const i = ichP(), f = favIds(); return f ? personen().filter(p => (p.seit || 0) > (i.favZeit || 0) && !f.includes(p.id) && p.id !== i.id) : []; };
window.gFav = () => { const f = favIds(); return f ? new Set([ichId(), ...f]) : null; };
window.gFavKnopf = () => `<button class="g-favknopf" data-a="fav" data-von="spiel"><svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/></svg><span>Favoriten bearbeiten</span>${favNeu().length ? `<b>${favNeu().length} neu</b>` : ''}</button>`;
let FV = null;
function favSpeichern(liste) {
  const id = ichId(), patch = { fav: liste, favZeit: Date.now() }; if (!id) return;
  S.info = { ...S.info, personen: personen().map(p => p.id === id ? { ...p, ...patch } : p) };
  fb.db.doc(`${pfad()}/personen/${id}`).update(patch).catch(fehler);
}
function favSheet(von) { FV = { von, an: window.gFav() || new Set(personen().map(p => p.id)), neu: favNeu().map(p => p.id) }; favZeichnen(); }
function favZeichnen() {
  const box = S.sheet?.dataset.typ === 'fav' ? S.sheet.querySelector('.sheet') : sheet('', { typ: 'fav' }), ich = ichId();
  const chip = p => `<button class="chip ${FV.an.has(p.id) ? 'an' : ''}" data-a="fav-um" data-id="${p.id}">${esc(p.name)}</button>`;
  const andere = personen().filter(p => p.id !== ich), neu = andere.filter(p => FV.neu.includes(p.id));
  box.innerHTML = `${kopfS('Favoriten')}<p class="text">Gelbe Namen stehen beim Spielstart zur Auswahl. Das gilt nur für dich, die anderen findest du dort unter «Alle anzeigen».</p>
    ${neu.length ? `<span class="lab">Neu dabei</span><div class="chips">${neu.map(chip).join('')}</div>` : ''}
    <span class="lab">${FV.an.size - (FV.an.has(ich) ? 1 : 0)} von ${andere.length} ausgewählt</span>
    <div class="chips">${andere.filter(p => !neu.includes(p)).map(chip).join('')}</div>
    <div class="reihe" style="margin-top:14px"><button class="chip g-neuname" data-a="fav-alle">Alle</button><button class="chip g-neuname" data-a="fav-keine">Keine</button></div>
    <button class="btn gelb" data-a="fav-ok">Speichern</button>`;
}

/* ---------- Ansicht ---------- */
window.gamesAppKopf = () => `<header class="kopf"><button class="trip" data-a="menu"><span class="ueber">${esc(pname(ichId()))}</span><span class="tname">Proletegames</span></button><button class="rand-knopf" data-a="teile">Teilen</button></header>${navigator.onLine ? '' : '<div class="offline">Offline · Runden werden gespeichert und später abgeglichen</div>'}`;
function rKopf(titel, unter, zurueck = 'games') {
  return `<header class="kopf r-kopf"><button class="zurueck" data-a="ansicht" data-v="${zurueck}" aria-label="Zurück"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
  <div class="trip"><span class="ueber">${esc(unter || 'Proletegames')}</span><span class="tname ohne">${esc(titel)}</span></div></header>`;
}
function render() {
  if (window.gWarte?.()) return;
  window.gWach?.();
  const app = $('#app');
  if (!S.code) { app.innerHTML = codeHtml(); return; }
  if (!S.info) { app.innerHTML = '<div class="laden">Wird geladen …</div>'; return; }
  if (!ichId()) { if (app.querySelector('.n-wer')) $('#n-liste').innerHTML = namenListe(); else app.innerHTML = werHtml(); app._h = null; return; }
  const h = RV[S.ansicht](); if (app._h !== h || !app.firstChild) { app.innerHTML = h; app._h = h; }
  window.gNachRender?.();
}
const codeHtml = () => `<div class="wrap n-wer"><img class="n-karte" src="icon-512.png" alt=""><h1>Proletegames</h1>
  <p class="text">Öffne den Link aus dem MST-Chat oder füge ihn hier ein.</p>
  <input class="feld" id="c-link" placeholder="Link einfügen" autocomplete="off" autocapitalize="off" spellcheck="false" style="margin-top:16px">
  <button class="btn gelb" data-a="c-ok">Öffnen</button></div>`;
const appLink = () => `${location.origin}${location.pathname.replace(/index\.html$/, '')}?c=${S.code}`;
function menu() {
  const ich = personen().find(p => p.id === ichId());
  sheet(`${kopfS(esc(ich?.voll || ''))}
    <button class="btn gelb" data-a="n-fenster">Neuen Namen hinzufügen</button>
    <button class="btn" data-a="fav" data-von="menu">Favoriten bearbeiten</button>
    <button class="btn leise" data-a="n-andere">Ich bin nicht ${esc(ich?.vor || '')}</button>`, { typ: 'menu' });
}
const nameFenster = zweck => sheet(`${kopfS('Neuer Name')}<p class="text">Angezeigt wird nur der Vorname, bei gleichen Vornamen mit dem Anfang des Nachnamens.</p>${neuFelder(zweck)}`, { typ: 'name' });
function teilen() {
  sheet(`${kopfS('Teilen')}
    <p class="text">Code scannen lassen oder den Link schicken. Wer ihn öffnet, ist dabei.</p>
    <div class="qr" id="qr"></div>
    <button class="btn gelb" data-a="linkteile">Link senden</button>
    <button class="btn" data-a="linkkopiere">Link kopieren</button>`, { typ: 'teile' });
  zeigeQR(appLink());
}
// Der QR-Code wird auf dem Handy gezeichnet, der Link geht an keinen Dienst
async function zeigeQR(url) {
  try {
    if (!window.qrcode) await ladeSkript('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js');
    const q = qrcode(0, 'M'); q.addData(url); q.make(); const el = $('#qr'); if (el) el.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  } catch { $('#qr')?.remove(); }
}
async function linkTeile(kopiere) {
  const url = appLink();
  if (!kopiere && navigator.share) { try { await navigator.share({ title: 'Proletegames', url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast('Link kopiert'); } catch { prompt('Link kopieren:', url); }
}

/* ---------- Gedrückt halten auf einem Spiel: löschen ---------- */
let halteT = null, halteEl = null, halteXY = null, halteSchluck = false;
function halteStop() { clearTimeout(halteT); halteT = null; halteEl?.classList.remove('halten'); halteEl = null; }
document.addEventListener('pointerdown', e => {
  const z = e.target.closest('button.g-zeile[data-a="g-oeffne"]'); if (!z) return;
  halteStop(); halteEl = z; halteXY = [e.clientX, e.clientY]; z.classList.add('halten');
  halteT = setTimeout(() => { const id = z.dataset.id; halteStop(); halteSchluck = true; setTimeout(() => halteSchluck = false, 800); navigator.vibrate?.(15); window.gSpielLoeschFrage(id); }, 550);
});
document.addEventListener('pointermove', e => { if (halteEl && Math.hypot(e.clientX - halteXY[0], e.clientY - halteXY[1]) > 10) halteStop(); });
['pointerup', 'pointercancel', 'scroll'].forEach(t => document.addEventListener(t, halteStop, true));
document.addEventListener('contextmenu', e => { if (e.target.closest('button.g-zeile')) e.preventDefault(); });
document.addEventListener('click', e => { if (halteSchluck && e.target.closest('button.g-zeile')) { e.preventDefault(); e.stopImmediatePropagation(); halteSchluck = false; } }, true);

/* ---------- Klicks ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el) return; const a = el.dataset.a;
  switch (a) {
    case 'zu': schliesse(); break;
    case 'ansicht': S.ansicht = el.dataset.v; S.runde = S.wahl = false; S.mp = S.edit = null; render(); scrollTo(0, 0); break;
    case 'menu': menu(); break;
    case 'teile': teilen(); break;
    case 'linkteile': linkTeile(); break;
    case 'linkkopiere': linkTeile(true); break;
    case 'n-ich': ls.set('pf_ich_' + S.code, el.dataset.id); suche = ''; render(); scrollTo(0, 0); break;
    case 'n-andere': ls.del('pf_ich_' + S.code); schliesse(); S.ansicht = 'games'; render(); scrollTo(0, 0); break;
    case 'n-dazu': neuePerson(el.dataset.zweck); break;
    case 'fav': favSheet(el.dataset.von); break;
    case 'fav-um': FV.an.has(el.dataset.id) ? FV.an.delete(el.dataset.id) : FV.an.add(el.dataset.id); favZeichnen(); break;
    case 'fav-alle': FV.an = new Set(personen().map(p => p.id)); favZeichnen(); break;
    case 'fav-keine': FV.an = new Set([ichId()]); favZeichnen(); break;
    case 'fav-ok': favSpeichern([...FV.an]); if (FV.von === 'spiel' && GN) { GN.alle = false; gnZeichnen(); } else { schliesse(); toast('Favoriten gespeichert'); } break;
    case 'n-fenster': nameFenster('liste'); break;
    case 'g-neuname': nameFenster('spiel'); break;
    case 'c-ok': { const c = codeAus($('#c-link').value); c ? oeffne(c) : toast('Dieser Link stimmt nicht'); break; }
    case 'nochmals': startVersuch = 0; starte(); break;
    default: window.gamesKlick(a, el);
  }
});
document.addEventListener('input', e => { if (e.target.id === 'n-suche') { suche = e.target.value; $('#n-liste').innerHTML = namenListe(); } });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'n-nach') document.querySelector('.sheet [data-a="n-dazu"], .n-wer [data-a="n-dazu"]')?.click(); });
addEventListener('online', render); addEventListener('offline', render);
document.addEventListener('gesturestart', e => e.preventDefault(), { passive: false });

/* ---------- Datenbank ---------- */
function ladeSkript(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src;
  const t = setTimeout(() => { s.remove(); no(new Error('Zeitüberschreitung')); }, 15000);
  s.onload = () => { clearTimeout(t); ok(); }; s.onerror = e => { clearTimeout(t); s.remove(); no(e); }; document.head.appendChild(s); }); }
async function ladeFirebase() {
  if (fb.db) return;
  const u = f => `https://www.gstatic.com/firebasejs/10.12.0/firebase-${f}-compat.js`;
  if (!window.firebase) await ladeSkript(u('app'));
  if (!window.firebase.firestore) await ladeSkript(u('firestore'));
  if (!firebase.apps.length) firebase.initializeApp(window.FIREBASE_CONFIG);
  fb.db = firebase.firestore(); if (EMU) fb.db.useEmulator('127.0.0.1', 8085);
  try { await fb.db.enablePersistence({ synchronizeTabs: true }); } catch (e) {}
}
const codeAus = t => { const m = String(t || '').match(/(?:[?&]c=)?([A-Za-z0-9]{16,40})\s*$/); return m ? m[1] : null; };
function oeffne(code) {
  fb.unsub.forEach(u => u()); fb.unsub = [];
  S.code = code; S.info = null; S.spiele = []; S.ansicht = 'games'; ls.set('pg_code', code); ls.set('pf_games', code);
  // Der Code bleibt in der Adresse: so behält ihn das iPhone beim «Zum Home-Bildschirm»
  history.replaceState(null, '', `${location.pathname}?c=${code}`);
  render(); if (!fb.db) return;
  if (window.RECHNUNG_URL && navigator.onLine) fetch(window.RECHNUNG_URL + '/merke', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ t: code }) }).catch(() => {});
  fb.unsub.push(fb.db.collection(`${pfad(code)}/personen`).onSnapshot(q => {
    if (!q.size) { if (!q.metadata.fromCache) { ls.del('pg_code'); S.code = null; history.replaceState(null, '', location.pathname); toast('Dieser Link stimmt nicht'); render(); } return; }
    S.info = { name: 'Proletegames', personen: namenSetzen(q.docs.map(d => ({ id: d.id, ...d.data() }))) }; render();
  }, fehler));
  let neu = true;
  fb.unsub.push(fb.db.collection(`${pfad(code)}/spiele`).onSnapshot(q => {
    S.spiele = q.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.start || 0) - (a.start || 0)); render();
    if (neu && (q.size || !q.metadata.fromCache)) { neu = false; setTimeout(() => S.code === code && window.gGeladen?.(), 0); }
  }, e => window.gVerbindungWeg?.(e)));
}
let startVersuch = 0, startLaeuft = false, startTimer;
async function starte() {
  if (fb.db || startLaeuft) return; startLaeuft = true; clearTimeout(startTimer);
  try { await ladeFirebase(); }
  catch (e) {
    startLaeuft = false; startVersuch++; const warte = Math.min(30, 2 * startVersuch);
    $('#app').innerHTML = `<div class="laden">Verbindung wird aufgebaut …<br><small style="opacity:.7">Neuer Versuch in ${warte} s</small><br><br><button class="btn" data-a="nochmals" style="max-width:240px;margin:0 auto">Jetzt nochmals</button></div>`;
    startTimer = setTimeout(starte, warte * 1000); return;
  }
  startLaeuft = false; startVersuch = 0; if (S.code) oeffne(S.code);
}
addEventListener('online', () => { if (!fb.db) starte(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !fb.db) starte(); });
// Nach dem Laden von games.js starten
addEventListener('DOMContentLoaded', () => {
  // iPhone ohne Manifest: sonst startet das Symbol ohne Code. Android teilt den Speicher mit dem Browser, dort reicht das Manifest
  if (!/iPhone|iPad/.test(navigator.userAgent)) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.json'; document.head.appendChild(l); }
  if ('serviceWorker' in navigator && location.protocol === 'https:') { const hatte = !!navigator.serviceWorker.controller; let neu = false;
    navigator.serviceWorker.register('sw.js').then(reg => document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); })).catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!hatte) return; neu = true; if (!S.sheet && S.ansicht === 'games') location.reload(); });
    document.addEventListener('visibilitychange', () => { if (neu && !document.hidden && !S.sheet) location.reload(); }); }
  S.code = codeAus(new URLSearchParams(location.search).get('c')) || ls.get('pg_code'); render(); starte();
});
