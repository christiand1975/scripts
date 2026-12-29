// ==UserScript==
// @name         LSS Leitstellen-Abriss
// @namespace    lss-leitstellen-abriss
// @version      0.1.2
// @description  Löscht alle Gebäude einer Leitstelle und danach optional die Leitstelle selbst (mit Testlauf, Bestätigung und Abbruch)
// @match        https://www.leitstellenspiel.de/*
// @match        https://polizei.leitstellenspiel.de/*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    if (window.top !== window.self) return;

    const LEITSTELLE_TYPE = 7;   // building_type der Leitstelle
    const DELAY_MS = 700;        // Pause zwischen zwei Löschungen
    const CONFIRM_WORD = 'LÖSCHEN';

    let running = false;
    let abortFlag = false;

    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const csrf = () => document.querySelector('meta[name="csrf-token"]')?.content || '';

    async function getBuildings() {
        const r = await fetch('/api/buildings', { credentials: 'same-origin' });
        if (!r.ok) throw new Error('API /api/buildings: HTTP ' + r.status);
        return r.json();
    }

    async function deleteBuilding(id) {
        const token = csrf();
        for (let attempt = 0; attempt < 4; attempt++) {
            const r = await fetch('/buildings/' + id, {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'X-CSRF-Token': token,
                    'X-Requested-With': 'XMLHttpRequest'
                },
                body: new URLSearchParams({ _method: 'delete', authenticity_token: token })
            });
            if (r.status === 429) {
                await sleep(3000 * (attempt + 1));
                if (abortFlag) return false;   // während der Wartezeit abgebrochen
                continue;
            }
            return r.ok;
        }
        return false;
    }

    // ---------- UI ----------
    const css = `
    #lar-btn{position:fixed;left:10px;bottom:10px;z-index:99998;background:#c9302c;color:#fff;border:0;border-radius:4px;padding:6px 10px;cursor:pointer;font-size:12px}
    #lar-modal{position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.6);display:none;align-items:center;justify-content:center}
    #lar-box{background:#fff;color:#222;width:640px;max-width:95vw;max-height:90vh;overflow:auto;border-radius:6px;padding:16px;font-size:13px}
    #lar-box h3{margin:0 0 10px}
    #lar-list{max-height:200px;overflow:auto;border:1px solid #ccc;padding:6px;margin-bottom:10px}
    #lar-list label{display:block;margin:2px 0;cursor:pointer}
    #lar-log{width:100%;height:180px;font-family:monospace;font-size:11px;margin-top:10px}
    #lar-box .lar-row{margin:6px 0}
    #lar-box button{margin-right:6px}
    #lar-confirm{width:120px}
    `;
    const style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);

    const btn = document.createElement('button');
    btn.id = 'lar-btn';
    btn.textContent = '🗑 Leitstellen-Abriss';
    document.body.appendChild(btn);

    const modal = document.createElement('div');
    modal.id = 'lar-modal';
    modal.innerHTML = `
      <div id="lar-box">
        <h3>Leitstellen-Abriss</h3>
        <div>Leitstellen auswählen (alle zugeordneten Gebäude werden gelöscht):</div>
        <div id="lar-list">Lade …</div>
        <div class="lar-row"><label><input type="checkbox" id="lar-del-ls" checked> Leitstelle selbst nach den Gebäuden ebenfalls löschen</label></div>
        <div class="lar-row"><label><input type="checkbox" id="lar-dry" checked> Testlauf (es wird nichts gelöscht)</label></div>
        <div class="lar-row">Zur Bestätigung <b>${CONFIRM_WORD}</b> eingeben (nur nötig ohne Testlauf):
          <input id="lar-confirm" type="text" autocomplete="off"></div>
        <div class="lar-row">
          <button id="lar-start" class="btn btn-danger btn-xs">Start</button>
          <button id="lar-abort" class="btn btn-default btn-xs" disabled>Abbrechen</button>
          <button id="lar-reload" class="btn btn-default btn-xs">Liste neu laden</button>
          <button id="lar-close" class="btn btn-default btn-xs">Schließen</button>
        </div>
        <textarea id="lar-log" readonly></textarea>
      </div>`;
    document.body.appendChild(modal);

    const $ = (id) => modal.querySelector('#' + id);
    const logEl = $('lar-log');
    const log = (msg) => {
        logEl.value += '[' + new Date().toLocaleTimeString() + '] ' + msg + '\n';
        logEl.scrollTop = logEl.scrollHeight;
    };

    async function loadList() {
        const list = $('lar-list');
        list.textContent = 'Lade …';
        try {
            const buildings = await getBuildings();
            const leitstellen = buildings.filter((b) => b.building_type === LEITSTELLE_TYPE);
            list.textContent = '';
            if (!leitstellen.length) {
                list.textContent = 'Keine Leitstellen gefunden.';
                return;
            }
            leitstellen.forEach((l) => {
                const count = buildings.filter((b) => b.leitstelle_building_id === l.id && b.id !== l.id).length;
                const label = document.createElement('label');
                const cb = document.createElement('input');
                cb.type = 'checkbox';
                cb.value = l.id;
                label.appendChild(cb);
                label.appendChild(document.createTextNode(' ' + l.caption + ' (ID ' + l.id + ') – ' + count + ' zugeordnete Gebäude'));
                list.appendChild(label);
            });
        } catch (e) {
            list.textContent = 'Fehler: ' + e.message;
        }
    }

    async function run() {
        if (running) return;
        const selected = [...modal.querySelectorAll('#lar-list input:checked')].map((c) => Number(c.value));
        const dry = $('lar-dry').checked;
        const delLs = $('lar-del-ls').checked;

        if (!selected.length) return log('Keine Leitstelle ausgewählt.');
        if (!dry && $('lar-confirm').value.trim() !== CONFIRM_WORD) {
            return log('Bestätigung fehlt: bitte "' + CONFIRM_WORD + '" eingeben.');
        }

        running = true;
        abortFlag = false;
        $('lar-start').disabled = true;
        $('lar-abort').disabled = false;
        log(dry ? '=== TESTLAUF ===' : '=== ECHTLAUF ===');

        try {
            for (const lsId of selected) {
                if (abortFlag) break;
                let buildings = await getBuildings();
                const ls = buildings.find((b) => b.id === lsId);
                if (!ls) { log('Leitstelle ' + lsId + ' nicht mehr vorhanden, übersprungen.'); continue; }

                const targets = buildings.filter((b) => b.leitstelle_building_id === lsId && b.id !== lsId);
                log('Leitstelle "' + ls.caption + '": ' + targets.length + ' Gebäude.');

                let done = 0;
                for (const t of targets) {
                    if (abortFlag) break;
                    if (dry) {
                        log('  [Test] würde löschen: ' + t.caption + ' (ID ' + t.id + ')');
                        continue;
                    }
                    const ok = await deleteBuilding(t.id);
                    done++;
                    log('  ' + (ok ? 'OK ' : 'FEHLER ') + t.caption + ' (' + done + '/' + targets.length + ')');
                    await sleep(DELAY_MS);
                }
                if (abortFlag) break;

                if (dry) {
                    if (delLs) log('  [Test] würde danach Leitstelle "' + ls.caption + '" löschen.');
                    continue;
                }

                // Prüfen, ob wirklich alles weg ist, bevor die Leitstelle gelöscht wird
                buildings = await getBuildings();
                // Leere/unvollständige Antwort (Abfragelimit) darf nicht als "alles gelöscht" gelten
                if (!Array.isArray(buildings) || !buildings.some((b) => b.id === lsId)) {
                    log('  Prüfung nicht möglich (Gebäudeliste leer oder unvollständig) – Leitstelle bleibt bestehen.');
                    continue;
                }
                const remaining = buildings.filter((b) => b.leitstelle_building_id === lsId && b.id !== lsId);
                if (remaining.length) {
                    log('  ' + remaining.length + ' Gebäude konnten nicht gelöscht werden – Leitstelle bleibt bestehen:');
                    remaining.forEach((b) => log('    - ' + b.caption + ' (ID ' + b.id + ')'));
                    continue;
                }

                if (delLs && !abortFlag) {
                    const ok = await deleteBuilding(lsId);
                    log('  Leitstelle "' + ls.caption + '": ' + (ok ? 'gelöscht' : 'FEHLER beim Löschen'));
                    await sleep(DELAY_MS);
                }
            }
            log(abortFlag ? '=== ABGEBROCHEN ===' : '=== FERTIG ===');
        } catch (e) {
            log('FEHLER: ' + e.message);
        } finally {
            running = false;
            $('lar-start').disabled = false;
            $('lar-abort').disabled = true;
            // Jeder Echtlauf braucht eine neue Bestätigung
            if (!dry) { $('lar-confirm').value = ''; $('lar-dry').checked = true; }
            loadList();
        }
    }

    btn.addEventListener('click', () => { modal.style.display = 'flex'; loadList(); });
    $('lar-close').addEventListener('click', () => { if (!running) modal.style.display = 'none'; });
    $('lar-reload').addEventListener('click', loadList);
    $('lar-abort').addEventListener('click', () => { abortFlag = true; log('Abbruch angefordert …'); });
    $('lar-start').addEventListener('click', run);
})();
