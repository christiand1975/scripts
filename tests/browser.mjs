#!/usr/bin/env node
// Startet die Toolbox im unsichtbaren Chrome gegen einen nachgebauten Spielserver. Kein Kontakt zum echten Spiel.
//
//   node tests/browser.mjs            testet lss-toolbox.user.js
//   CHROME=/pfad/chrome node ...      anderer Browser
//
// Die Erwartungen stehen je Seite in einer eigenen Datei: startseite.js, einsatz.js, werbung.js, frhelfer.js, ueberlastet.js, zurueckstellen.js, protokoll.js, ausstatter.js, doppelt.js.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const TOOLBOX = path.join(DIR, '..', 'lss-toolbox.user.js');
const ZEITLIMIT = 90_000;
const CHROME = process.env.CHROME ?? ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync);
if (!CHROME) { console.error('Kein Chrome oder Chromium gefunden'); process.exit(1); }

// Meldungen, die nur am Nachbau liegen (er hat kein jQuery).
const ERLAUBT = [/missionshare\] jQuery nicht gefunden/];

const eintrag = (i, typ, credits) => `<div id="mission_${i}" class="missionSideBarEntry" mission_type_id="${typ}" data-sortable-by='{"average_credits":${credits},"created_at":${Math.floor(Date.now() / 1000) - (i % 2 ? 200000 : 60)}}'><div id="mission_panel_${i}" class="panel ${i % 3 ? '' : 'panel-success'}"><div class="panel-heading">E${i}</div></div><span id="mission_participant_${i}" class="hidden"></span></div>`;
// Einsatz mit laufendem FR-Helfer. Der Knopf von FirstResponderReloaded und der Alarm-Knopf sind nachgebaut, gezählt wird in window.alarme.
const EINSATZ_MIT_FR = `<script>window.alarme = []; if (!sessionStorage['lss-fr-helfer']) sessionStorage['lss-fr-helfer'] = JSON.stringify({ done: [], skipped: [], last: 0 }); localStorage['lss-fr-helfer.filter'] = JSON.stringify({ pause: 3 });</script>
<h1 id="missionH1">E</h1><input type="checkbox" class="vehicle_checkbox" value="11"><span id="vehicle_element_content_11" vehicle_type="KdoW"></span>
<button id="frrAlertButton" onclick="document.querySelector('.vehicle_checkbox').checked = true">FR</button><button id="mission_alarm_btn" onclick="alarme.push(Date.now())">Alarm</button>`;
// Für zurueckstellen.js: drei Straßenblockaden (2, 3, 4) brauchen je eine Zivilstreife, es ist aber nur eine frei.
// Erst wenn Einsatz 1 alarmiert ist, kommen zwei zurück. Nachladen bringt immer nur weitere Löschfahrzeuge.
const reihe = { besuche: [], alarme: [], geladen: {} };
const ART = { 1: [2, 500], 2: [1, 5000], 3: [1, 5000], 4: [1, 5000], 5: [3, 3000] };
function einsatzDerReihe(id) {
    reihe.besuche.push(id);
    const blockaden = reihe.alarme.filter(x => ART[x][0] === 1).length;
    const zivil = (reihe.alarme.includes(1) ? 3 : 1) - blockaden > 0;
    return `<h1 id="missionH1">E</h1><div id="mission_general_info" data-mission-title="Art ${ART[id][0]}"></div><a id="mission_help" href="/einsaetze/${ART[id][0]}">Hilfe</a>
<button class="missing_vehicles_load" onclick="fetch('/geladen/${id}'); const b = document.querySelector('.vehicle_checkbox').cloneNode(); b.value = 1000 + document.querySelectorAll('.vehicle_checkbox').length; b.checked = false; document.getElementById('liste').append(b)">Fahrzeuge nachladen</button>
<div id="liste"><input type="checkbox" class="vehicle_checkbox" value="11" vehicle_type_id="0">${zivil ? '<input type="checkbox" class="vehicle_checkbox" value="12" vehicle_type_id="98">' : ''}</div>
<input type="hidden" id="next_mission_id"><button id="mission_alarm_btn" onclick="location.href = '/alarm/${id}/' + document.getElementById('next_mission_id').value">Alarm</button>`;
}
// Für protokoll.js und ausstatter.js (jede Seite läuft auf eigenen Fahrzeugen): Leitstelle mit Protokoll-Tab. SEG 3001 hat ein freies Hundefahrzeug (91), eins auf Status 6 (91), ein besetztes und einen KTW.
// SEG 3002 hat zu wenig Ausgebildete. Nummer 31 und 32 haben die Ausbildung, 33 nicht, 34 ist an ein anderes Fahrzeug gebunden.
const zuweisung = { posts: [], fms: { 21: 2, 22: 6, 23: 2, 24: 2, 25: 2, 41: 6, 45: 2 } };
const SEG = { 3001: [[21, 91, 0], [22, 91, 0], [23, 91, 9], [24, 28, 0]], 3002: [[25, 91, 0]], 3003: [] };
const person = (fz, nr, kann, extra = '') => `<tr data-filterable-by='${kann ? '["rettungshund"]' : '[]'}'><td>P${nr}</td><td>${kann ? 'Rettungshundeführer (SEG)' : ''}</td><td>${extra || `<a class="btn btn-success" personal_id="${nr}" href="/vehicles/${fz}/zuweisungDo/${nr}">Zuweisen</a>`}</td></tr>`;
const personal = fz => `<select class="education-filter"><option value="all">Alle</option><option value="rettungshund">Rettungshundeführer (SEG)</option></select><table id="personal_table"><thead><tr><th>Name</th><th>Ausbildung</th><th></th></tr></thead><tbody>
${person(fz, 33, false)}${person(fz, 34, true, '<a href="/vehicles/99">anderes</a>')}${person(fz, 35, true)}${fz % 10 === 5 ? '' : [31, 32, 36, 37, 38, 39].map(n => person(fz, n, true)).join('')}</tbody></table>`;
const wache = (id, name) => `<a href="/buildings/${id}">${name}</a>`;
const PROTOKOLL = `<table id="protocol_table"><thead><tr><th>Name</th><th>Gebäude</th></tr></thead><tbody>
<tr id="e1"><td>01. Januar, 08:51 Uhr</td><td>Lehrgang erfolgreich</td><td>Rettungshundeführer</td><td>${wache(3900, 'Schule')}</td><td>${wache(3001, 'SEG A')}<br>- Hannah J.<br>${wache(3002, 'SEG B')} - Emma C.<br>${wache(3001, 'SEG A')} - Anna Y.<br>${wache(3003, 'SEG C')} - Tim A.</td></tr>
<tr id="e2"><td>01. Januar, 08:51 Uhr</td><td>Lehrgang erfolgreich</td><td>Rettungshundeführer</td><td>${wache(3900, 'Schule')}</td></tr>
<tr id="e2b"><td colspan="4">${wache(3001, 'SEG A')} - Lisa O.</td></tr>
<tr id="e3"><td>31. Dezember, 23:02 Uhr</td><td>Gebäude-Erweiterung fertiggestellt</td><td>Zelle</td><td>${wache(3004, 'PW')}</td></tr></tbody></table>`;
const SEITEN = {
    doppelt: { pfad: '/', html: () => '<ul><li><a href="/note">Notizen</a></li></ul><script>window.LSSToolbox = { erste: true };</script>' },
    ausstatter: { pfad: '/', html: () => `<meta name="csrf-token" content="geheim"><ul><li><a href="/note">Notizen</a></li></ul><script>localStorage['lsstb.wachen-ausstatter.state'] = JSON.stringify({ training: { 41: { b: 3001, t: 91, n: 'Hund 41', m: 5, f: 6 }, 45: { b: 3002, t: 91, n: 'Hund 45', m: 5, f: 2 } } });</script>` },
    protokoll: { pfad: '/buildings/3000', html: () => `<meta name="csrf-token" content="geheim"><div id="tab_protocol"></div><template id="nachgeladen">${PROTOKOLL}</template>` },
    zurueckstellen: { pfad: '/', html: () => `<div class="mission-participation-filters"></div><div id="mission_list">${Object.entries(ART).map(([i, [typ, credits]]) => eintrag(i, typ, credits).replace('class="panel "', 'class="panel panel-success"')).join('')}</div>` },
    startseite: { pfad: '/', html: () => `<ul><li><a href="/note">Notizen</a></li></ul><div id="missions_outer"><div class="mission-participation-filters"></div><div class="missions-panel-main"><a class="mission_selection">x</a></div><div id="missions-panel-body"><div id="mission_list">${Array.from({ length: 30 }, (_, i) => eintrag(i + 1, i % 3 + 1, (i + 1) * 500)).join('')}</div></div></div><div id="radio_panel_heading"></div>` },
    einsatz: { pfad: '/missions/1', html: () => `<h1 id="missionH1">E</h1><div id="missing_text" class="alert"><div data-requirement-type="vehicles">Fehlende Fahrzeuge: 2 Löschfahrzeuge (LF), 1 Drehleiter (DLK 23)</div></div><table><tr><td><input type="checkbox" class="vehicle_checkbox" value="11" vehicle_type_id="0" vehicle_type="LF 20"></td></tr><tr><td><input type="checkbox" class="vehicle_checkbox" value="12" vehicle_type_id="2" vehicle_type="DLK 23"></td></tr></table><p id="leer">leer</p>` },
    werbung: { pfad: '/', html: () => '' },
    frhelfer: { pfad: '/missions/1', html: () => EINSATZ_MIT_FR },
    ueberlastet: { pfad: '/missions/2', html: () => EINSATZ_MIT_FR },
};
// Für werbung.js: Gebäude je Typ. Krankenhaus (4) und Leitstelle (7) haben keine Werbung.
const WACHEN = [0, 2, 4, 5, 6, 7, 13, 28].map((typ, i) => ({ id: 2000 + i, caption: 'Typ ' + typ, building_type: typ, latitude: 1, longitude: 1 }));

// Läuft in der Seite, vor der Toolbox: Fehler sammeln und kleine Testhelfer.
const VORSPANN = `
window.__err = [];
addEventListener('error', e => __err.push(e.message));
addEventListener('unhandledrejection', e => __err.push('Promise: ' + (e.reason?.message ?? e.reason)));
{ const alt = console.error; console.error = (...a) => { __err.push(a.map(String).join(' ').slice(0, 300)); alt(...a); }; }
window.T = {
    ergebnisse: [],
    warte: ms => new Promise(r => setTimeout(r, ms)),
    text: el => (el?.textContent ?? '').replace(/\\s+/g, ' '),
    gleich(name, ist, soll) { this.ergebnisse.push({ name, ok: ist === soll, ist, soll }); },
    // Fragt bis zu 10 Sekunden lang nach, bis der erwartete Wert da ist.
    async bis(name, lies, soll) {
        let ist;
        for (const ende = Date.now() + 10000; Date.now() < ende; await this.warte(100)) {
            try { ist = lies(); } catch (e) { ist = 'Fehler: ' + e.message; }
            if (ist === soll) break;
        }
        this.gleich(name, ist, soll);
    },
    // Echter Tastendruck über die Fernsteuerung des Browsers, Scripte können das sonst nicht
    taste: key => fetch('/taste', { method: 'POST', body: key }),
    // Echter Mausklick auf ein Element
    klick(el) { const r = el.getBoundingClientRect(); return fetch('/klick', { method: 'POST', body: JSON.stringify([r.x + r.width / 2, r.y + r.height / 2]) }); },
    async lauf(test) {
        try { await test(); } catch (e) { this.ergebnisse.push({ name: 'Test abgebrochen', ok: false, ist: String(e.stack ?? e), soll: '' }); }
        await fetch('/bericht', { method: 'POST', body: JSON.stringify({ ergebnisse: this.ergebnisse, err: __err }) });
    },
};`;

const geworben = new Map();      // Gebäude -> Tage, nur im Nachbau
let ueberlastet = 1;             // so viele Aufrufe beantwortet die Seite "ueberlastet" mit 503
function antwort(seite, url) {
    if (seite === 'ueberlastet' && url === SEITEN[seite].pfad && ueberlastet-- > 0)
        return [503, 'text/html; charset=utf-8', `<!DOCTYPE html><meta charset="utf-8"><body><script>${VORSPANN}</script>Fehler<script>sessionStorage['lss-fr-helfer'] = JSON.stringify({ done: ['7'], skipped: [], last: 0 })</script><script src="/toolbox.js"></script><script src="/test.js"></script>`];
    if (seite === 'zurueckstellen') {
        const [, was, id, next] = /^\/(missions|alarm|geladen)\/(\d)(?:\/(\d?))?$/.exec(url) ?? [];
        if (was === 'alarm') reihe.alarme.push(Number(id));
        if (was === 'geladen') reihe.geladen[id] = (reihe.geladen[id] ?? 0) + 1;
        if (was === 'missions' || was === 'alarm') {
            const inhalt = was === 'missions' ? einsatzDerReihe(Number(id)) : next ? `<script>location.replace('/missions/${next}')</script>` : '';
            return [200, 'text/html; charset=utf-8', `<!DOCTYPE html><meta charset="utf-8"><body>${inhalt}${was === 'alarm' && next ? '' : `<script>${VORSPANN}</script><script src="/toolbox.js"></script><script src="/test.js"></script>`}`];
        }
        if (url === '/reihe') return [200, 'application/json', JSON.stringify(reihe)];
        if (url === '/einsaetze.json') return [200, 'application/json', JSON.stringify([1, 2, 3].map(i => ({ id: String(i), name: 'Art ' + i, requirements: i === 1 ? { civil_patrolcar: 1 } : { firetrucks: 1 } })))];
        if (url.startsWith('/api/v2/vehicles')) return [200, 'application/json', JSON.stringify({ result: [0, 98].map((t, i) => ({ id: 11 + i, vehicle_type: t, fms_real: 2, building_id: 1000 })), paging: {} })];
    }
    if (seite === 'protokoll' || seite === 'ausstatter') {
        if (url === '/zustand') return [200, 'application/json', JSON.stringify(zuweisung)];
        if (url === '/api/buildings') return [200, 'application/json', JSON.stringify([[3000, 7], [3001, 12], [3002, 12], [3003, 12], [3900, 3]].map(([id, t]) => ({ id, caption: 'G' + id, building_type: t, latitude: 1, longitude: 1 })))];
        const fahrzeug = ([id, t, n]) => ({ id, caption: 'Hund ' + id, vehicle_type: t, assigned_personnel_count: n, fms_real: zuweisung.fms[id], building_id: 3001 });
        let m;
        if ((m = /^\/api\/v2\/buildings\/(\d+)\/vehicles$/.exec(url))) return [200, 'application/json', JSON.stringify({ result: (seite === 'ausstatter' ? { 3001: [[41, 91, 0]], 3002: [[45, 91, 0]] } : SEG)[m[1]].map(fahrzeug) })];
        if ((m = /^\/api\/v2\/vehicles\/(\d+)$/.exec(url))) return [200, 'application/json', JSON.stringify({ result: { id: Number(m[1]), fms_real: zuweisung.fms[m[1]] } })];
        if ((m = /^\/vehicles\/(\d+)\/set_fms\/(\d)$/.exec(url))) { zuweisung.fms[m[1]] = Number(m[2]); return [200, 'text/html', 'ok']; }
        if ((m = /^\/vehicles\/(\d+)\/zuweisung$/.exec(url))) return [200, 'text/html; charset=utf-8', personal(Number(m[1]))];
        if ((m = /^\/vehicles\/(\d+)\/zuweisungDo\/(\d+)$/.exec(url))) { zuweisung.posts.push(m[1] + ':' + m[2]); return [200, 'text/html', '<a class="btn-assigned"></a>']; }
    }
    if (seite === 'werbung') {
        if (url === '/api/buildings') return [200, 'application/json', JSON.stringify(WACHEN)];
        if (url === '/geworben') return [200, 'application/json', JSON.stringify(WACHEN.filter(w => geworben.has(w.id)).map(w => w.building_type))];
        const [, id, aktion, tage] = /^\/buildings\/(\d+)\/(hire|hire_do)(?:\/(\d+))?$/.exec(url) ?? [];
        if (aktion === 'hire_do') geworben.set(Number(id), tage);
        if (aktion) return [200, 'text/html; charset=utf-8', geworben.has(Number(id)) ? `<p>Die Werbeaktion läuft noch ${geworben.get(Number(id))} Tage</p>`
            : [1, 2, 3].map(t => `<a href="/buildings/${id}/hire_do/${t}">${t} Tage werben</a>`).join('')];
    }
    const js = 'text/javascript; charset=utf-8', json = 'application/json';
    if (url === '/toolbox.js') return [200, js, readFileSync(TOOLBOX, 'utf8').replaceAll('https://api.lss-manager.de', '/lssm')];
    if (url === '/test.js') return [200, js, readFileSync(path.join(DIR, `${seite}.js`), 'utf8')];
    if (url === SEITEN[seite].pfad) return [200, 'text/html; charset=utf-8', `<!DOCTYPE html><meta charset="utf-8"><body>${SEITEN[seite].html()}<script>${VORSPANN}</script><script src="/toolbox.js"></script><script src="/test.js"></script>`];
    if (url === '/einsaetze.json') return [200, json, JSON.stringify([1, 2, 3].map(i => ({ id: String(i), name: 'T' + i, average_credits: i * 1000, mission_categories: [['fire'], ['police'], ['ambulance']][i - 1], requirements: {} })))];
    if (url === '/api/buildings') return [200, json, JSON.stringify(Array.from({ length: 12 }, (_, i) => ({ id: 1000 + i, caption: 'W' + i, building_type: 0, latitude: 1, longitude: 1 })))];
    if (url.startsWith('/api/v2/vehicles')) return [200, json, JSON.stringify({ result: [{ id: 11, vehicle_type: 0, fms_real: 2, building_id: 1000 }], paging: {} })];
    if (url === '/tasks/index') return [200, 'text/html', '<div></div>'];
    if (/\/hire/.test(url)) return [503, 'text/plain', 'x'];
    if (url.startsWith('/lssm')) return [500, 'text/plain', 'x'];
    return [404, json, '{}'];
}

async function teste(seite) {
    let melde, chrome, nr = 0, rest = '', sitzung = null;
    // Chrome DevTools Protocol über eine Leitung: JSON-Nachrichten, getrennt durch ein Nullzeichen
    const antworten = new Map();
    const befehl = (method, params = {}, sessionId) => new Promise(r => { antworten.set(++nr, r); chrome.stdio[3].write(JSON.stringify({ id: nr, method, params, sessionId }) + '\0'); });
    async function verbinde() {
        if (!sitzung) {
            const ziel = (await befehl('Target.getTargets')).targetInfos.find(t => t.type === 'page');
            sitzung = (await befehl('Target.attachToTarget', { targetId: ziel.targetId, flatten: true })).sessionId;
        }
    }
    async function klicke(x, y) {
        await verbinde();
        for (const type of ['mousePressed', 'mouseReleased']) await befehl('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }, sitzung);
    }
    async function druecke(key) {
        await verbinde();
        for (const type of ['keyDown', 'keyUp']) await befehl('Input.dispatchKeyEvent', { type, key, text: type === 'keyDown' ? key : undefined, code: 'Key' + key.toUpperCase(), windowsVirtualKeyCode: key.toUpperCase().charCodeAt(0) }, sitzung);
    }
    const bericht = new Promise(r => { melde = r; });
    const server = http.createServer((req, res) => {
        if (req.url === '/bericht') {
            let body = '';
            req.on('data', d => { body += d; }).on('end', () => { res.end(); melde(JSON.parse(body)); });
            return;
        }
        if (req.url === '/klick') {
            let ort = '';
            req.on('data', d => { ort += d; }).on('end', async () => { res.end(); await klicke(...JSON.parse(ort)); });
            return;
        }
        if (req.url === '/taste') {
            let key = '';
            req.on('data', d => { key += d; }).on('end', async () => { await druecke(key); res.end(); });
            return;
        }
        const [status, typ, inhalt] = antwort(seite, req.url);
        res.writeHead(status, { 'content-type': typ }).end(inhalt);
    });
    await new Promise(r => server.listen(0, '127.0.0.1', r));

    const profil = mkdtempSync(path.join(os.tmpdir(), 'toolbox-test-'));
    // Alles außer dem Nachbau ist gesperrt: gleiche Ergebnisse auch ohne Internet, und kein Abruf kann nach außen gehen.
    chrome = spawn(CHROME, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--no-first-run', '--remote-debugging-pipe', `--user-data-dir=${profil}`,
        '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1', `http://127.0.0.1:${server.address().port}${SEITEN[seite].pfad}`], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'], detached: true });
    chrome.stdio[3].on('error', () => { /* Browser schon beendet */ });
    chrome.stdio[4].on('error', () => { /* Browser schon beendet */ }).on('data', d => {
        const teile = (rest + d).split('\0');
        rest = teile.pop();
        for (const m of teile.map(t => JSON.parse(t))) if (m.id) { antworten.get(m.id)?.(m.result ?? {}); antworten.delete(m.id); }
    });
    const ende = new Promise(r => chrome.once('exit', r));
    chrome.once('error', e => melde({ abbruch: `Browser startet nicht: ${e.message}` }));
    chrome.once('exit', code => melde({ abbruch: `Browser vorzeitig beendet (${code})` }));
    const uhr = setTimeout(() => melde({ abbruch: `keine Antwort nach ${ZEITLIMIT / 1000} s` }), ZEITLIMIT);

    const b = await bericht;
    clearTimeout(uhr);
    if (chrome.pid && chrome.exitCode === null) { try { process.kill(-chrome.pid, 'SIGKILL'); } catch { /* schon beendet */ } await ende; }
    server.closeAllConnections();
    server.close();
    rmSync(profil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });

    if (b.abbruch) b.ergebnisse = [{ name: b.abbruch, ok: false }];
    const fehlermeldungen = (b.err ?? []).filter(e => !ERLAUBT.some(x => x.test(e)));
    if (!b.abbruch) b.ergebnisse.push({ name: 'keine Fehlermeldungen in der Konsole', ok: !fehlermeldungen.length, ist: fehlermeldungen.join(' | '), soll: '' });
    console.log(`\n${seite}`);
    for (const e of b.ergebnisse) console.log(e.ok ? `  ok     ${e.name}` : `  FEHLER ${e.name}\n           ist:  ${e.ist}\n           soll: ${e.soll}`);
    return b.ergebnisse.filter(e => !e.ok).length;
}

// Höchstens zwei Browser gleichzeitig, damit es auch auf dem Raspberry Pi läuft.
const offen = Object.keys(SEITEN);
let fehler = 0;
await Promise.all([1, 2].map(async () => { while (offen.length) { const n = await teste(offen.shift()); fehler += n; } }));
console.log(`\n${fehler ? `${fehler} Fehler` : 'Alle Browsertests bestanden'}`);
process.exit(fehler ? 1 : 0);
