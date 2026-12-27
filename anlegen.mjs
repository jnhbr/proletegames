// Mitglieder in Proletegames anlegen und einen Trip verbinden. Namen und Codes stehen nie im Repo:
//   node anlegen.mjs daten.json [--emu]     daten.json = {code, personen:{id:{vor,nach}}, trips:{TRIPCODE:{key, zu:{"Name im Trip":"id"}}}}
// Bestehende Personen werden nicht überschrieben.
import { readFileSync } from 'node:fs';
const [datei] = process.argv.slice(2), emu = process.argv.includes('--emu');
const D = JSON.parse(readFileSync(datei, 'utf8')), KEY = readFileSync(new URL('../proleteferie/config.js', import.meta.url), 'utf8').match(/apiKey: "([^"]+)"/)[1];
const B = `${emu ? 'http://127.0.0.1:8085' : 'https://firestore.googleapis.com'}/v1/projects/meine-r/databases/(default)/documents/`;
const wert = v => typeof v === 'string' ? { stringValue: v } : typeof v === 'number' ? { integerValue: String(v) } : { mapValue: { fields: felder(v) } };
const felder = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, wert(v)]));
async function ruf(pfad, methode = 'GET', koerper) {
  const r = await fetch(B + pfad + (pfad.includes('?') ? '&' : '?') + 'key=' + KEY, { method: methode, body: koerper && JSON.stringify(koerper) });
  if (r.status === 404) return null; if (!r.ok) throw new Error(`${methode} ${pfad.replace(D.code, '…')}: ${r.status} ${await r.text()}`); return r.json();
}
const da = new Set(((await ruf(`proletegames/${D.code}/personen?pageSize=300`))?.documents || []).map(d => d.name.split('/').pop()));
let neu = 0;
for (const [id, p] of Object.entries(D.personen)) if (!da.has(id)) { await ruf(`proletegames/${D.code}/personen/${id}?currentDocument.exists=false`, 'PATCH', { fields: felder(p) }); neu++; }
console.log(`Personen: ${neu} neu, ${da.size} schon da`);
for (const [code, t] of Object.entries(D.trips || {})) {
  const i = await ruf(`proleteferie/${code}/info/trip`); if (!i) { console.log(`Trip ${code} gibt es nicht`); continue; }
  const pers = (i.fields.personen.arrayValue.values || []).map(x => x.mapValue.fields), zu = {};
  for (const [n, id] of Object.entries(t.zu)) { const p = pers.find(x => x.name.stringValue === n); if (p) zu[p.id.stringValue] = id; else console.log(`  ${n} nicht im Trip`); }
  // nur diese zwei Felder schreiben, alles andere im Trip bleibt
  await ruf(`proleteferie/${code}/info/trip?updateMask.fieldPaths=games&updateMask.fieldPaths=gamesZu&currentDocument.exists=true`, 'PATCH', { fields: felder({ games: { code: D.code, key: i.fields.games?.mapValue.fields.key?.stringValue || t.key }, gamesZu: zu }) });
  console.log(`Trip ${i.fields.name.stringValue}: ${Object.keys(zu).length} von ${pers.length} Namen verbunden`);
}
