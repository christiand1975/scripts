#!/usr/bin/env node
// Prüft alle Userscripts im Hauptordner, ohne sie auszuführen.
//
//   node werkzeuge/pruefe.mjs                      Syntax, Kopfzeilen, Update-Adressen
//   node werkzeuge/pruefe.mjs --basis origin/main  zusätzlich: geändertes Script braucht eine höhere @version
//
// Rückgabe: 0 = alles gut, 1 = Fehler gefunden.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { compileFunction } from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const EIGENE_ADRESSE = 'https://raw.githubusercontent.com/christiand1975/scripts/';
const i = process.argv.indexOf('--basis');
const basis = i < 0 ? null : process.argv[i + 1];

const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64e6, stdio: ['ignore', 'pipe', 'pipe'] });
const kopf = (text, name) => text.match(new RegExp(`^// @${name}[ \\t]+(.+?)[ \\t]*\\r?$`, 'm'))?.[1];
const neuer = (a, b) => {
    const x = a.split('.').map(Number), y = b.split('.').map(Number);
    for (let n = 0; n < Math.max(x.length, y.length); n++) if ((x[n] ?? 0) !== (y[n] ?? 0)) return (x[n] ?? 0) > (y[n] ?? 0);
    return false;
};

let alteDateien = null;
if (basis) {
    try { alteDateien = new Set(git('ls-tree', '--name-only', '-z', basis).split('\0')); }
    catch { console.error(`FEHLER Vergleichsstand "${basis}" nicht gefunden`); process.exit(1); }
}

let fehler = 0, anzahl = 0;
for (const datei of readdirSync(ROOT, { withFileTypes: true }).filter(d => d.isFile()).map(d => d.name).sort()) {
    const text = readFileSync(path.join(ROOT, datei), 'utf8');
    if (!/\.js$/.test(datei) && !text.includes('// ==UserScript==')) continue;
    anzahl++;
    const probleme = [];

    try { compileFunction(text, [], { filename: datei }); }
    catch (e) { probleme.push(`Syntaxfehler: ${e.message} (${String(e.stack).split('\n')[0]})`); }

    if (!text.includes('// ==UserScript==') || !text.includes('// ==/UserScript==')) probleme.push('Userscript-Kopf fehlt oder ist nicht geschlossen');
    if (!kopf(text, 'name')) probleme.push('@name fehlt');
    const version = kopf(text, 'version');
    if (!/^\d+(\.\d+)*$/.test(version ?? '')) probleme.push(`@version fehlt oder ist ungültig: ${version}`);

    const konstante = text.match(/^\s*const VERSION = '([^']+)'/m)?.[1];
    if (konstante && konstante !== version) probleme.push(`VERSION ist ${konstante}, @version ist ${version}`);

    for (const feld of ['updateURL', 'downloadURL']) {
        const url = kopf(text, feld);
        if (url?.startsWith(EIGENE_ADRESSE) && decodeURI(url) !== `${EIGENE_ADRESSE}main/${datei}`) probleme.push(`@${feld} zeigt nicht auf main/${datei}: ${url}`);
    }

    if (alteDateien?.has(datei)) {
        const alt = git('show', `${basis}:${datei}`), alteVersion = kopf(alt, 'version');
        if (alt !== text && version && alteVersion && !neuer(version, alteVersion)) probleme.push(`geändert, aber @version nicht erhöht (${alteVersion} -> ${version}), so kommt kein Auto-Update an`);
    }

    console.log(`${probleme.length ? 'FEHLER' : 'ok    '} ${datei} ${version ?? ''}`);
    for (const p of probleme) { fehler++; console.log(`         - ${p}`); }
}
console.log(`\n${anzahl} Scripts geprüft, ${fehler} Fehler`);
process.exit(fehler || !anzahl ? 1 : 0);
