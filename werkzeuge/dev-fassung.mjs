#!/usr/bin/env node
// Baut aus den Scripts im Hauptordner die DEV-Fassungen: "DEV" in Name und Beschreibung, eigene Update-Adresse, eigene Versionsnummer.
// Im Quelltext auf dev und main steht davon nichts, deshalb kann die Kennung bei einer Freigabe nicht nach main geraten.
//
//   node werkzeuge/dev-fassung.mjs --ziel ORDNER --nummer 57     2.17.0.0 wird zu 2.17.0.0.57
//
// Genommen werden alle Scripts, die sich selbst aus main aktualisieren. Unveränderte behalten ihre alte Nummer, dann kommt auch kein Update.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileFunction } from 'node:vm';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ADRESSE = 'https://raw.githubusercontent.com/christiand1975/scripts/', ZWEIG = 'dev-install';
const arg = n => { const i = process.argv.indexOf('--' + n); return i < 0 ? null : process.argv[i + 1]; };
const ziel = arg('ziel'), nummer = arg('nummer');
if (!ziel || !/^\d+$/.test(nummer ?? '')) { console.error('Aufruf: --ziel ORDNER --nummer ZAHL'); process.exit(1); }

function einmal(text, muster, neu, was) {
    if (!muster.test(text)) throw new Error(`${was} nicht gefunden`);
    return text.replace(muster, neu);
}
const ohneNummer = text => text.replace(/^(\/\/ @version[ \t]+\S+)\.\d+$/m, '$1').replace(/^(\s*const VERSION = '[^']+)\.\d+'/m, "$1'");

const links = [];
for (const datei of readdirSync(ROOT).filter(d => d.endsWith('.js')).sort()) {
    let t = readFileSync(path.join(ROOT, datei), 'utf8');
    if (!t.includes(`// @updateURL    ${ADRESSE}main/`)) continue;
    const version = t.match(/^\/\/ @version[ \t]+(\S+)/m)[1];
    t = einmal(t, /^(\/\/ @name[ \t]+.*?)[ \t]*$/m, '$1 DEV', '@name');
    t = einmal(t, /^(\/\/ @description[ \t]+)/m, '$1DEV-TESTVERSION. ', '@description');
    t = einmal(t, /^(\/\/ @version[ \t]+\S+)/m, `$1.${nummer}`, '@version');
    t = t.replace(/^(\s*const VERSION = '[^']+)'/m, `$1.${nummer}'`).replace(/^(\s*const DEV = )false;/m, '$1true;');
    t = t.replaceAll(`${ADRESSE}main/`, `${ADRESSE}${ZWEIG}/`);
    // Läuft die normale Fassung des Einzel-Scripts schon, bleibt die DEV-Fassung aus
    t = t.replace(/(if \(claims\['[^']+'\]) === 'toolbox'\) return;/, '$1) return;');
    compileFunction(t, [], { filename: datei });
    const pfad = path.join(ziel, datei), alt = existsSync(pfad) ? readFileSync(pfad, 'utf8') : '';
    const gleich = ohneNummer(alt) === ohneNummer(t);
    if (!gleich) writeFileSync(pfad, t);
    console.log(`${gleich ? 'unverändert' : 'neu        '} ${datei} ${gleich ? '' : `${version}.${nummer}`}`);
    links.push(`- [${t.match(/^\/\/ @name[ \t]+(.+)$/m)[1]}](${ADRESSE}${ZWEIG}/${datei})`);
}
if (!links.length) { console.error('Keine Scripts gefunden'); process.exit(1); }
writeFileSync(path.join(ziel, 'README.md'), `# DEV-Fassungen zum Testen\n\nAutomatisch aus \`dev\` gebaut, hier nichts von Hand ändern. Zum Installieren anklicken, danach kommen Updates von selbst.\nBitte immer nur eine Fassung einschalten: die normale oder die mit DEV.\n\n${links.join('\n')}\n`);
