#!/usr/bin/env node
// Startet die Toolbox im unsichtbaren Chrome gegen einen nachgebauten Spielserver. Kein Kontakt zum echten Spiel.
//
//   node tests/browser.mjs            testet lss-toolbox.user.js
//   CHROME=/pfad/chrome node ...      anderer Browser
//
// Die Erwartungen stehen je Seite in einer eigenen Datei: startseite.js, einsatz.js, werbung.js.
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
const SEITEN = {
    startseite: { pfad: '/', html: () => `<ul><li><a href="/note">Notizen</a></li></ul><div id="missions_outer"><div class="mission-participation-filters"></div><div class="missions-panel-main"><a class="mission_selection">x</a></div><div id="missions-panel-body"><div id="mission_list">${Array.from({ length: 30 }, (_, i) => eintrag(i + 1, i % 3 + 1, (i + 1) * 500)).join('')}</div></div></div><div id="radio_panel_heading"></div>` },
    einsatz: { pfad: '/missions/1', html: () => `<h1 id="missionH1">E</h1><div id="missing_text" class="alert"><div data-requirement-type="vehicles">Fehlende Fahrzeuge: 2 Löschfahrzeuge (LF), 1 Drehleiter (DLK 23)</div></div><table><tr><td><input type="checkbox" class="vehicle_checkbox" value="11" vehicle_type_id="0" vehicle_type="LF 20"></td></tr><tr><td><input type="checkbox" class="vehicle_checkbox" value="12" vehicle_type_id="2" vehicle_type="DLK 23"></td></tr></table><p id="leer">leer</p>` },
    werbung: { pfad: '/', html: () => '' },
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
    async lauf(test) {
        try { await test(); } catch (e) { this.ergebnisse.push({ name: 'Test abgebrochen', ok: false, ist: String(e.stack ?? e), soll: '' }); }
        await fetch('/bericht', { method: 'POST', body: JSON.stringify({ ergebnisse: this.ergebnisse, err: __err }) });
    },
};`;

const geworben = new Map();      // Gebäude -> Tage, nur im Nachbau
function antwort(seite, url) {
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
    let melde;
    const bericht = new Promise(r => { melde = r; });
    const server = http.createServer((req, res) => {
        if (req.url === '/bericht') {
            let body = '';
            req.on('data', d => { body += d; }).on('end', () => { res.end(); melde(JSON.parse(body)); });
            return;
        }
        const [status, typ, inhalt] = antwort(seite, req.url);
        res.writeHead(status, { 'content-type': typ }).end(inhalt);
    });
    await new Promise(r => server.listen(0, '127.0.0.1', r));

    const profil = mkdtempSync(path.join(os.tmpdir(), 'toolbox-test-'));
    // Alles außer dem Nachbau ist gesperrt: gleiche Ergebnisse auch ohne Internet, und kein Abruf kann nach außen gehen.
    const chrome = spawn(CHROME, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--no-first-run', `--user-data-dir=${profil}`,
        '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1', `http://127.0.0.1:${server.address().port}${SEITEN[seite].pfad}`], { stdio: 'ignore', detached: true });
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
