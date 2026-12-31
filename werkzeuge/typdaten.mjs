#!/usr/bin/env node
// Pflegt die Fahrzeug- und Gebäudetypen, die in lss-toolbox.user.js eingebaut sind (Abschnitt TYPDATEN).
//
//   node werkzeuge/typdaten.mjs              vergleicht mit dem LSS-Manager und zeigt die Unterschiede, ändert nichts
//   node werkzeuge/typdaten.mjs --schreiben  übernimmt sie und erhöht die letzte Stelle der Version (danach: git diff ansehen, pushen)
//   node werkzeuge/typdaten.mjs --pruefen    prüft nur die eingebauten Daten, ohne Internet
//   --quelle ORDNER                          vehicles.json und buildings.json aus einem Ordner statt aus dem Netz
//   --script DATEI                           andere Toolbox-Datei bearbeiten
//
// Rückgabe: 0 = alles gut, 1 = Unterschiede gefunden (nur Vergleich), 2 = Fehler in den Daten, nichts geschrieben.
// Quelle der Daten: LSS-Manager (LSS-Manager-Team, github.com/LSS-Manager), Lizenz CC BY-NC-SA 4.0.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const API = 'https://api.lss-manager.de/de_DE/';
const args = process.argv.slice(2);
const opt = name => { const i = args.indexOf(name); return i < 0 ? null : args[i + 1]; };
const FILE = opt('--script') ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'lss-toolbox.user.js');
const START = '    // <typdaten>\n', END = '    // </typdaten>\n';

// Nur diese Felder liest die Toolbox. Braucht ein Modul ein weiteres Feld, hier ergänzen und mit --schreiben neu erzeugen.
const VEHICLE_FIELDS = ['caption', 'color', 'credits', 'staff', 'schooling', 'maxPersonnel', 'possibleBuildings', 'isTrailer', 'tractiveVehicles', 'waterTank', 'foamTank', 'waterBonus', 'foamBonus'];
const BUILDING_FIELDS = ['caption', 'color', 'isDispatchCenter', 'schools', 'startBeds'];
const EXTENSION_FIELDS = ['caption', 'newBeds'];

const pick = (o, fields) => Object.fromEntries(fields.filter(f => o[f] !== undefined && o[f] !== null).map(f => [f, o[f]]));
const shrink = raw => ({
    vehicles: Object.fromEntries(Object.entries(raw.vehicles).map(([id, v]) => [id, pick(v, VEHICLE_FIELDS)])),
    buildings: Object.fromEntries(Object.entries(raw.buildings).map(([id, b]) => [id, {
        ...pick(b, BUILDING_FIELDS), extensions: (b.extensions ?? []).map(e => e && pick(e, EXTENSION_FIELDS)),
    }])),
});

const source = readFileSync(FILE, 'utf8');
function readBlock() {
    const a = source.indexOf(START), b = source.indexOf(END);
    if (a < 0 || b < a) throw new Error('Abschnitt <typdaten> nicht gefunden in ' + FILE);
    const text = source.slice(a + START.length, b);
    return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
}
const rows = o => Object.entries(o).map(([id, x]) => `            "${id}": ${JSON.stringify(x)}`).join(',\n');
const block = d => `${START}    const TYPE_DATA = {\n        "stand": "${d.stand}",\n        "vehicles": {\n${rows(d.vehicles)}\n        },\n` +
    `        "buildings": {\n${rows(d.buildings)}\n        }\n    };\n${END}`;

// Fehler, mit denen die Toolbox falsch arbeiten würde
function check(d) {
    const bad = [], isId = k => /^\d+$/.test(k);
    if (Object.keys(d.vehicles).length < 150 || Object.keys(d.buildings).length < 25) bad.push('Zu wenige Typen, die Daten sind unvollständig.');
    for (const [id, v] of Object.entries(d.vehicles)) {
        const say = t => bad.push(`Fahrzeugtyp ${id} (${v.caption}): ${t}`);
        if (!isId(id) || !v.caption) say('Nummer oder Name fehlt');
        if (!Number.isInteger(v.staff?.min) || !Number.isInteger(v.staff?.max) || v.staff.min > v.staff.max) say('Besatzung (staff.min/max) fehlt oder ist falsch');
        if (v.maxPersonnel !== v.staff?.max) say('maxPersonnel passt nicht zu staff.max');
        if (!/^#[0-9a-f]{3,8}$/i.test(v.color ?? '')) say('Farbe fehlt');
        if (!Array.isArray(v.possibleBuildings) || v.possibleBuildings.some(b => !d.buildings[b])) say('möglicher Standort fehlt oder ist unbekannt');
        if (v.isTrailer && (!v.tractiveVehicles?.length || v.tractiveVehicles.some(t => !d.vehicles[t]))) say('Zugfahrzeug fehlt oder ist unbekannt');
        if (!v.staff?.training !== !v.schooling) say('Ausbildung steht nur in einem der Felder staff.training und schooling');
    }
    for (const [id, b] of Object.entries(d.buildings)) {
        if (!isId(id) || !b.caption || !Array.isArray(b.extensions)) bad.push(`Gebäudetyp ${id} (${b.caption}): Name oder Ausbauten fehlen`);
    }
    return bad;
}

// Stellen im Script, an denen neue Typen von Hand ergänzt werden können. Die Toolbox läuft auch ohne.
function hints(d) {
    const cut = (from, to) => { const a = source.indexOf(from); return a < 0 ? '' : source.slice(a, source.indexOf(to, a)); };
    const out = [];
    const edu = cut('const EDU_MAP = {', '\n        };');
    const courses = new Set(Object.values(d.vehicles).flatMap(v => Object.values(v.schooling ?? {}).flatMap(o => Object.keys(o))));
    for (const c of courses) if (!edu.includes(`'${c}':`)) out.push(`Lehrgang ohne Eintrag in EDU_MAP: ${c}`);
    const cats = new Set([...cut('const VEHICLE_CATEGORIES = {', '\n            };').matchAll(/\[([\d, ]+)\]/g)].flatMap(m => m[1].split(',').map(Number)));
    const bcats = new Set([...cut('const BUILDING_CATEGORIES = {', '\n            };').matchAll(/\[([\d, ]+)\]/g)].flatMap(m => m[1].split(',').map(Number)));
    for (const [id, v] of Object.entries(d.vehicles)) if (!cats.has(+id)) out.push(`Fahrzeugtyp ohne Gruppe im Dashboard (VEHICLE_CATEGORIES): ${id} ${v.caption}`);
    for (const [id, b] of Object.entries(d.buildings)) if (!bcats.has(+id)) out.push(`Gebäudetyp ohne Gruppe im Dashboard (BUILDING_CATEGORIES): ${id} ${b.caption}`);
    return out;
}

function diff(old, neu) {
    const out = [];
    for (const [kind, label] of [['vehicles', 'Fahrzeugtyp'], ['buildings', 'Gebäudetyp']]) {
        for (const id of new Set([...Object.keys(old[kind]), ...Object.keys(neu[kind])])) {
            const a = old[kind][id], b = neu[kind][id];
            if (!a) out.push(`neu:       ${label} ${id} ${b.caption}`);
            else if (!b) out.push(`entfallen: ${label} ${id} ${a.caption}`);
            else for (const f of new Set([...Object.keys(a), ...Object.keys(b)])) {
                const x = JSON.stringify(a[f]), y = JSON.stringify(b[f]);
                if (x !== y) out.push(`geändert:  ${label} ${id} ${b.caption}, ${f}: ${x} -> ${y}`);
            }
        }
    }
    return out;
}

async function load() {
    const dir = opt('--quelle');
    const one = async name => {
        if (dir) return JSON.parse(readFileSync(path.join(dir, name + '.json'), 'utf8'));
        const res = await fetch(API + name, { signal: AbortSignal.timeout(30000) });
        if (!res.ok) throw new Error(`HTTP ${res.status} bei ${API + name}`);
        return res.json();
    };
    return { vehicles: await one('vehicles'), buildings: await one('buildings') };
}

const print = (title, list) => { if (list.length) console.log(`${title}\n${list.map(x => '  ' + x).join('\n')}`); };

async function main() {
    const old = readBlock();
    const only = args.includes('--pruefen');
    const neu = only ? old : { stand: new Date().toLocaleDateString('sv'), ...shrink(await load()) };
    const bad = check(neu);
    if (bad.length) { print('Fehler, nichts geschrieben:', bad); return 2; }
    console.log(`${Object.keys(neu.vehicles).length} Fahrzeugtypen, ${Object.keys(neu.buildings).length} Gebäudetypen, eingebauter Stand ${old.stand}`);
    print('Kann ergänzt werden:', hints(neu));
    if (only) return 0;
    const changes = diff(old, neu);
    if (!changes.length) { console.log('Keine Unterschiede zum LSS-Manager.'); return 0; }
    print('Unterschiede:', changes);
    if (!args.includes('--schreiben')) { console.log('Übernehmen mit: node werkzeuge/typdaten.mjs --schreiben'); return 1; }
    const a = source.indexOf(START), b = source.indexOf(END) + END.length;
    const version = source.match(/^\/\/ @version\s+(\S+)/m)[1];
    const next = version.replace(/\d+$/, n => Number(n) + 1);
    if (source.split(version).length !== 3) throw new Error(`Version ${version} steht nicht genau zweimal im Script, bitte von Hand prüfen.`);
    writeFileSync(FILE, (source.slice(0, a) + block(neu) + source.slice(b)).replaceAll(version, next));
    console.log(`Geschrieben. Version ${version} -> ${next}. Jetzt git diff ansehen, testen, pushen.`);
    return 0;
}
main().then(code => { process.exitCode = code; }, e => { console.error('Fehler: ' + e.message); process.exitCode = 2; });
