// ==UserScript==
// @name         LSS Toolbox DEV
// @namespace    lss-toolbox
// @version      2.17.0.0.15
// @author       Gr1su
// @homepageURL  https://github.com/christiand1975/scripts
// @description  DEV-TESTVERSION. Bündelt mehrere Leitstellenspiel-Helfer als einzeln schaltbare Module (Fahrzeug-Abgleich, Ausbildungscheck, Personal-Übersicht, MissionShare, Massenausbau, Lehrgangszuweiser, Anwerbungen nicht Premium, Personalzuweiser, Personalbeschaffer, Ausbildungs-Mausschoner, Zentrale Einstellungen, Fahrzeuge umbenennen, Statuszähler, Wachen-Ausstatter, Einsatzfilter, Tageszusammenfassung, Schnellanfahrt, FR-Helfer, Freigabenwert, Mitglieder-Karte, Verfallswarnung, Credits-Knick, Dashboard, Personal zuweisen im Protokoll)
// @match        https://www.leitstellenspiel.de/*
// @match        https://leitstellenspiel.de/*
// @match        https://polizei.leitstellenspiel.de/*
// @run-at       document-idle
// @updateURL    https://raw.githubusercontent.com/christiand1975/scripts/dev-install/lss-toolbox.user.js
// @downloadURL  https://raw.githubusercontent.com/christiand1975/scripts/dev-install/lss-toolbox.user.js
// @grant        none
// ==/UserScript==

/*
 * HINWEIS ZUR ENTSTEHUNG
 * Diese Toolbox wurde mit KI-Unterstützung erstellt (Claude von Anthropic,
 * ChatGPT von OpenAI und Gemini von Google) und im Spiel getestet.
 * Sie kann Fehler enthalten, Rückmeldungen sind willkommen.
 *
 * FAIR USE
 *  Aktionen laufen nach Klick bzw. mit Pausen zwischen den Requests.
 *  Der Einstellungsphase-Automat läuft zeitgesteuert (Intervall einstellbar).
 */

/*
 * INHALTSVERZEICHNIS
 * So springst du zu einer Stelle: im Editor suchen (Strg+F), z. B. nach "MODUL 14:".
 *
 *  KONFIGURATION      Version und Update-Adresse
 *  KERN:              An/Aus der Module, Einstellungen, Toolbox-Fenster
 *  GEMEINSAMER KERN:  Abfragen ans Spiel, gemeinsame Listen (Gebäude, Fahrzeuge, Typen, Einsätze), Ausbildungs-Zuordnung (EDU)
 *  MODUL 1:   Fahrzeug-Abgleich
 *            Vergleicht im Einsatzfenster, was der Einsatz noch braucht, mit dem, was unterwegs, vor Ort oder angehakt ist.
 *  MODUL 2:   Ausbildungscheck (Fahrzeugkauf)
 *            Zeigt auf der Kaufseite, welche Ausbildungen die Wache hat, und markiert Fahrzeuge, für die Leute fehlen.
 *  MODUL 3:   Personal-Übersicht
 *            Zusätzlicher Tab in der Leitstelle: Personal, Ausbildungen und Fahrzeugbindung aller zugehörigen Wachen.
 *  MODUL 4:   MissionShare
 *            Gibt gefilterte Einsätze (Credits) im Verband frei, auf Wunsch mit einer Rückmeldung.
 *  MODUL 5:   Massenausbau
 *            Baut Erweiterungen für viele Wachen und setzt sie einsatzbereit.
 *  MODUL 6:   Lehrgangszuweiser
 *            Wählt auf Schulseiten eine bestimmte Anzahl Leute je Wache für einen Lehrgang aus.
 *  MODUL 7:   Kauf → Zuweisungs-Tab
 *            Führt nach dem Kauf durch die Personalzuweisung und zeigt dort nur Leute mit passender Ausbildung.
 *  MODUL 8:   Einstellungsphase-Automat
 *            Startet die Einstellungsphase (Personal werben) aller Gebäude neu.
 *  MODUL 9:   Personalzuweiser
 *            Weist auf der Zuweisungsseite passendes Personal zu (Haken-Knopf oder Taste K) und hebt es wieder auf (L).
 *  MODUL 10:  Personalbeschaffer & Personalübersicht
 *            Personalübersicht und Ausbildungsfilter auf der Personalseite einer Wache, Anwerbung für die BePo.
 *  MODUL 11:  Ausbildungs-Mausschoner
 *            Spart Klicks beim Starten vieler Lehrgänge und verwaltet freie Klassenräume.
 *  MODUL 12:  Zentrale Einstellungen
 *            Zellen- und Bettenfreigaben, Transporte, Zugfahrzeuge und Ausstattung für viele Gebäude auf einmal.
 *  MODUL 13:  Fahrzeuge umbenennen
 *            Benennt Fahrzeuge einer Wache oder Leitstelle nach einer Vorlage um, mit Vorschau und Rückgängig.
 *  MODUL 14:  Statuszähler
 *            Zeigt über dem Funk, wie viele Fahrzeuge in welchem Status sind.
 *  MODUL 16:  Wachen-Ausstatter
 *            Kauft die Fahrzeuge einer Vorlage-Wache für andere Wachen nach und weist ausgebildetes Personal zu.
 *  MODUL 18:  Einsatzfilter FW / POL / RD
 *            Knöpfe über der Einsatzliste: nur Feuerwehr-, Polizei- oder Rettungsdienst-Einsätze anzeigen, auf Wunsch passend zu den Aufgaben.
 *  MODUL 19:  Tageszusammenfassung (Credits)
 *            Fasst unter Credits > Zusammenfassung die Buchungen des Tages nach Kategorien zusammen.
 *  MODUL 20:  Schnellanfahrt
 *            Stellt im Einsatzfenster die benötigten Fahrzeuge zusammen und führt durch deine eigenen freigegebenen Einsätze.
 *  MODUL 21:  FR-Helfer (Verbandsfreigaben)
 *            Führt durch die Verbandseinsätze ohne dich und wählt den First Responder vor. Alarmiert wird nur mit S.
 *  MODUL 22:  Freigabenwert
 *            Zeigt neben der Sortierung, wie viel deine freigegebenen, beteiligten und eigenen Einsätze ungefähr wert sind.
 *  MODUL 23:  Mitglieder-Karte
 *            Filter auf der Landkarte: zeigt die Gebäude eines einzelnen Verbandsmitglieds.
 *  MODUL 24:  Verfallswarnung
 *            Markiert in der Einsatzliste die Einsätze, die in der kommenden Nacht verfallen.
 *  MODUL 25:  Credits-Knick
 *            Berechnet, ab welchem Verdienst sich Einsätze lohnen, markiert sie und blendet auf Klick den Kleinkram aus.
 *  MODUL 26:  Dashboard
 *            Diagramme zu Gebäuden und Fahrzeugen, Statusübersicht mit Fahrzeuglisten, alle Gebäude mit Ausbauten.
 *  MODUL 27:  Protokoll: Personal zuweisen
 *            Knopf an beendeten Lehrgängen im Protokoll der Leitstelle: besetzt die Fahrzeuge, denen diese Ausbildung fehlt.
 *  NEUES MODUL        Vorlage für ein weiteres Modul
 *  TYPDATEN           Alle Fahrzeug- und Gebäudetypen, erzeugt mit werkzeuge/typdaten.mjs
 *  START              Update-Hinweis und Start der Module
 *
 * SELBST ETWAS ÄNDERN
 *  - Suche nach "★ ANPASSBAR". Nur diese Werte sind zum Ändern gedacht, der Kommentar sagt, was geht.
 *  - Ändere nur den Wert, nicht den Namen davor. Kommas, Klammern und Anführungszeichen stehen lassen.
 *  - Texte stehen in '…'. Zahlen ohne Anführungszeichen, 1000 = 1 Sekunde.
 *  - Pausen nicht verkürzen: Sie schützen das Spiel und deinen Account.
 *  - Ein Update überschreibt Änderungen in Tampermonkey. Was bleiben soll, gehört in die Datei auf GitHub.
 *  - Neue Version: die Nummer an zwei Stellen gleich erhöhen, bei @version ganz oben und bei VERSION.
 */

/*
 * LIZENZEN
 *
 * Eigene Teile (Gr1su): Lizenz noch nicht festgelegt, alle Rechte vorbehalten.
 * Die Toolbox ist nicht kommerziell, das verlangt die Lizenz der Teile aus dem LSS-Manager.
 * Fremde Teile bleiben unter ihrer Lizenz, diese Hinweise müssen bei Weitergabe drinbleiben:
 *
 *  - BSD-3-Clause (Text unten):
 *      Modul 6  Lehrgangszuweiser: nach [LSS] Schooling Assigner von BOS-Ernie, neu aufgebaut
 *      Modul 9  Personalzuweiser: BOS-Ernie / leeSalami (v2.6.8), angepasst
 *      Modul 10 Personalbeschaffer: BOS-Ernie, angepasst
 *  - MIT (Text unten), jxn_30, Repository jxn-30/LSS-Scripts:
 *      Modul 11 Ausbildungs-Mausschoner (v2026.06.04+1326), angepasst
 *      Modul 12 Zentrale Einstellungen: nach [LSS] Central Settings, neu geschrieben
 *  - CC BY-NC-SA 4.0 (https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de), LSS-Manager V4 vom
 *    LSS-Manager-Team (https://github.com/LSS-Manager/LSSM-V.4):
 *      Modul 1  Fahrzeug-Abgleich: nur die Zuordnung Anforderungstext -> Fahrzeugtypen (REQ_TYPES), ergänzt
 *      Modul 26 Dashboard: Aufbau, Aussehen, Texte, Kategorien und Formeln, Code neu geschrieben und erweitert
 *      Abschnitt TYPDATEN: Fahrzeug- und Gebäudetypen, auf die benötigten Felder gekürzt
 *  - CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/deed.de):
 *      Modul 26 Symbole aus Font Awesome Free 6 von Fonticons, Inc. (https://fontawesome.com)
 *  - Modul 4 MissionShare: Autor und Lizenz noch ungeklärt.
 *
 * ---------------------------------------------------------------------------
 * BSD 3-Clause License
 *
 * Copyright (c) BOS-Ernie
 * Copyright (c) leeSalami
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice, this
 *    list of conditions and the following disclaimer.
 *
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the documentation
 *    and/or other materials provided with the distribution.
 *
 * 3. Neither the name of the copyright holder nor the names of its
 *    contributors may be used to endorse or promote products derived from
 *    this software without specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
 * AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
 * IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
 * DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
 * FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
 * DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
 * SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
 * CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
 * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
 * OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
 *
 * ---------------------------------------------------------------------------
 * MIT License
 *
 * Copyright (c) 2025 jxn_30
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

(function () {
    'use strict';

    // ======================================================================
    // KONFIGURATION – hier deine Werte eintragen
    // ======================================================================
    // ★ ANPASSBAR: Versionsnummer, muss gleich der @version oben sein.
    const VERSION = '2.17.0.0.15';      // muss zur @version im Header passen
    const DEV = true;               // true steht nur in der DEV-Fassung, das setzt werkzeuge/dev-fassung.mjs
    const CONFIG = {
        // Adresse der veröffentlichten .user.js, z. B.
        // 'https://raw.githubusercontent.com/DEINNAME/lss-toolbox/main/lss-toolbox.user.js'
        // Gesetzt: Toolbox meldet im Panel, wenn dort eine neuere @version liegt. '' = aus.
        updateUrl: 'https://raw.githubusercontent.com/christiand1975/scripts/dev-install/lss-toolbox.user.js',
    };

    // ======================================================================
    // KERN: Registry, Einstellungen, Kontext pro Modul, Steuer-UI
    // ======================================================================
    // Die normale und die DEV-Fassung dürfen nie gleichzeitig arbeiten, sonst liefe alles doppelt. Wer zuerst startet, läuft.
    function warnTwice() {
        if (window.top !== window || document.getElementById('lsstb-doppelt')) return;
        const box = document.createElement('div');
        box.id = 'lsstb-doppelt';
        box.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:100000;padding:10px 16px;background:#a94442;color:#fff;font:bold 14px sans-serif;text-align:center;cursor:pointer';
        box.textContent = 'LSS Toolbox und LSS Toolbox DEV sind beide eingeschaltet. Bitte eine davon in Tampermonkey ausschalten und neu laden. (Klick blendet den Hinweis aus)';
        box.addEventListener('click', () => box.remove());
        document.body.append(box);
    }
    if (window.LSSToolbox) { warnTwice(); return; }

    const PREFIX = 'lsstb';
    const IS_TOP = window.top === window;      // Steuer-UI nur im Hauptfenster, Module laufen auch in iFrames
    const modules = [];
    const running = new Map();                 // id -> { ctx, cleanups, instance }

    // Einstellungen im localStorage (gilt für alle Frames derselben Domain)
    const store = {
        get(key, def) {
            try {
                const raw = localStorage.getItem(`${PREFIX}.${key}`);
                return raw === null ? def : JSON.parse(raw);
            } catch (e) { return def; }
        },
        set(key, val) {
            try { localStorage.setItem(`${PREFIX}.${key}`, JSON.stringify(val)); } catch (e) { /* ignorieren */ }
        },
    };

    const isEnabled = mod => store.get('enabled.' + mod.id, mod.defaultEnabled !== false);

    // ======================================================================
    // GEMEINSAMER KERN: Request-Warteschlange und Daten-Cache
    // Listen wie /api/buildings oder /einsaetze.json werden über diese Funktionen geholt: ein Abruf statt einer je Modul.
    // Der Zwischenspeicher liegt am obersten Fenster und gilt damit für alle Frames des Spiels (Lightbox-Fenster).
    // ======================================================================
    const SHARED = (() => {
        try {
            const t = window.top;
            if (!t.__lsstbShared) t.__lsstbShared = {};
            if (!t.__lsstbShared.data) t.__lsstbShared.data = {};
            return t.__lsstbShared;
        } catch (e) {
            window.__lsstbShared = window.__lsstbShared || { data: {} };
            return window.__lsstbShared;
        }
    })();

    // Abrufe an das Spiel: höchstens 3 gleichzeitig je Frame, mindestens 120 ms Abstand, Wiederholung bei 429/503 (mit Wartezeit)
    // acts: true = der Link löst etwas aus (Umschalter, Start-Link), auch wenn er ein GET ist. Dann bei 503 nie wiederholen, sonst passiert es doppelt.
    const http = (() => {
        const MAX_PARALLEL = 3;
        const MIN_GAP_MS = 120;
        const waiting = [];
        let active = 0, lastStart = 0, timer = null;
        const sleep = ms => new Promise(r => setTimeout(r, ms));

        function pump() {
            if (timer) return;
            while (active < MAX_PARALLEL && waiting.length) {
                const gap = lastStart + MIN_GAP_MS - Date.now();
                if (gap > 0) { timer = setTimeout(() => { timer = null; pump(); }, gap); return; }
                const job = waiting.shift();
                active++;
                lastStart = Date.now();
                job().finally(() => { active--; pump(); });
            }
        }
        const enqueue = fn => new Promise((resolve, reject) => {
            // Promise.resolve().then(fn): auch ein synchroner Fehler in fn landet im reject und gibt den Platz wieder frei
            waiting.push(() => Promise.resolve().then(fn).then(resolve, reject));
            pump();
        });

        async function request(url, opts = {}, { tries = 4, acts = false } = {}) {
            const method = String(opts.method || 'GET').toUpperCase();
            let status = 0;
            for (let i = 0; i < tries; i++) {
                const res = await enqueue(() => fetch(url, { credentials: 'same-origin', ...opts }));
                status = res.status;
                if (status === 429 || (status === 503 && method === 'GET' && !acts)) {
                    const ra = parseInt(res.headers.get('Retry-After') || '', 10);
                    await sleep((isNaN(ra) ? 1500 * (i + 1) : ra * 1000) + Math.random() * 300);
                    continue;
                }
                return res;
            }
            throw new Error('HTTP ' + status + ' (zu viele Versuche) bei ' + url);
        }
        async function json(url, opts, cfg) {
            const res = await request(url, opts, cfg);
            if (!res.ok) throw new Error('HTTP ' + res.status + ' bei ' + url);
            return res.json();
        }
        async function text(url, opts, cfg) {
            const res = await request(url, opts, cfg);
            if (!res.ok) throw new Error('HTTP ' + res.status + ' bei ' + url);
            return res.text();
        }
        return { request, json, text };
    })();

    const api = (() => {
        const mem = SHARED.data;          // name -> { t, data }, gilt für alle Frames
        const inflight = new Map();       // läuft je Frame, verhindert Doppelabfragen
        const DAY = 24 * 36e5;
        function cached(name, maxAge, loader, opts = {}) {
            const c = mem[name];
            if (!opts.force && c && Date.now() - c.t < maxAge) return Promise.resolve(c.data);
            if (!opts.force && inflight.has(name)) return inflight.get(name);
            const p = Promise.resolve().then(loader)
                .then(data => { mem[name] = { t: Date.now(), data }; return data; })
                .finally(() => { if (inflight.get(name) === p) inflight.delete(name); });
            inflight.set(name, p);
            return p;
        }

        const listLoader = url => async () => {
            const d = await http.json(url);
            if (!Array.isArray(d)) throw new Error('Unerwartetes Format bei ' + url);
            return d;
        };

        // Typ-Nummern, die im Spiel vorkommen, aber noch nicht in TYPE_DATA stehen: merken und im Toolbox-Fenster melden
        function noteTypes(kind, ids) {
            const known = TYPE_DATA[kind], seen = store.get('neueTypen', {});
            const list = [...new Set([...(seen[kind] || []), ...ids])].map(Number).filter(t => Number.isInteger(t) && !known[t]);
            if (list.join() === (seen[kind] || []).join()) return;
            store.set('neueTypen', { ...seen, [kind]: list });
            console.warn(`[LSS-Toolbox] Unbekannte Typen (${kind}): ${list.join(', ') || 'keine mehr'}`);
        }
        const newTypes = () => {
            const seen = store.get('neueTypen', {}), of = kind => (seen[kind] || []).filter(t => !TYPE_DATA[kind][t]);
            return { vehicles: of('vehicles'), buildings: of('buildings') };
        };

        // Kompletter Fahrzeugbestand, seitenweise über /api/v2/vehicles (die alte Gesamtliste /api/vehicles läuft bei
        // sehr vielen Fahrzeugen in Timeouts/503). Ein gemeinsamer Bestand für Statuszähler, Dashboard und
        // Fahrzeug-Abgleich; gemerkt werden nur die Felder, die diese Module brauchen.
        const PAGE_SIZE = 10000;          // Höchstwert laut api-infos
        const PAGE_PAUSE_MS = 400;
        const slimVehicle = v => ({
            id: v.id, caption: v.caption, vehicle_type: v.vehicle_type ?? v.vehicle_type_id,
            vehicle_type_caption: v.vehicle_type_caption || '',
            fms_real: Number(v.fms_real), fms_show: Number(v.fms_show ?? v.fms_real),
            building_id: v.building_id, target_type: v.target_type || null, target_id: v.target_id || null,
            tractive_vehicle_id: v.tractive_vehicle_id ?? null, tractive_random: !!v.tractive_random,
        });
        async function loadVehiclePages() {
            const all = new Map();        // nach ID, falls sich Seiten beim Laden überschneiden
            const seen = new Set();
            let url = '/api/v2/vehicles?limit=' + PAGE_SIZE;
            while (url && !seen.has(url)) {
                if (seen.size) await new Promise(r => setTimeout(r, PAGE_PAUSE_MS));
                seen.add(url);
                const d = await http.json(url);
                if (!d || typeof d.result !== 'object' || d.result === null) throw new Error('Unerwartetes Format bei ' + url);
                Object.values(d.result).forEach(v => all.set(v.id, slimVehicle(v)));
                const next = d.paging && d.paging.next_page;
                if (!next) break;
                const u = new URL(next, location.origin);
                url = u.pathname + u.search;
            }
            noteTypes('vehicles', [...all.values()].map(v => v.vehicle_type));
            return [...all.values()];
        }
        function allVehicles({ maxAge = 60000, force = false } = {}) {
            const name = 'allVehicles';
            const c = mem[name];
            if (!force && c && Date.now() - c.t < maxAge) return Promise.resolve(c.data);
            // Läuft im Hauptfenster schon ein Abruf, darauf warten. Abrufe aus Lightbox-Fenstern werden nicht geteilt:
            // schließt sich so ein Fenster, würde sein Abruf nie fertig.
            if (SHARED.vehiclesLoading) return SHARED.vehiclesLoading;
            if (inflight.has(name)) return inflight.get(name);
            const p = cached(name, 0, loadVehiclePages, { force: true });
            if (IS_TOP) {
                SHARED.vehiclesLoading = p;
                const done = () => { if (SHARED.vehiclesLoading === p) SHARED.vehiclesLoading = null; };
                p.then(done, done);
            }
            return p;
        }

        // Typ eines einzelnen Fahrzeugs (meist Zugfahrzeuge, die das Spiel nicht auflistet). Typen ändern sich nie: dauerhaft gemerkt.
        const TYPES_KEY = PREFIX + '.vehicleTypes';               // { Fahrzeug-ID: Typ-ID }
        const knownVehicleTypes = () => { try { return JSON.parse(localStorage.getItem(TYPES_KEY) || '{}') || {}; } catch (e) { return {}; } };
        const typeLoading = new Map();                           // fragen zwei Module nach demselben Fahrzeug, reicht eine Abfrage
        function vehicleType(id) {
            const known = knownVehicleTypes()[id];
            if (known) return Promise.resolve(known);
            if (!typeLoading.has(id)) {
                typeLoading.set(id, http.json('/api/v2/vehicles/' + id).then(d => {
                    const t = d?.result?.vehicle_type ?? d?.result?.vehicle_type_id;
                    if (t === undefined || t === null) return null;
                    try { localStorage.setItem(TYPES_KEY, JSON.stringify({ ...knownVehicleTypes(), [id]: String(t) })); } catch (e) { /* voll: gilt nur für diese Seite */ }
                    return String(t);
                }).finally(() => typeLoading.delete(id)));
            }
            return typeLoading.get(id);
        }

        // ---------- Einsatzliste ----------
        // Alle möglichen Einsätze (/einsaetze.json), höchstens einmal in 24 Stunden geladen. Benutzt von Fahrzeug-Abgleich, Schnellanfahrt,
        // Einsatzfilter, Freigabenwert und Tageszusammenfassung. Sie liegt im großen Zwischenspeicher des Browsers (Cache), weil der
        // normale Speicher (localStorage) dafür zu klein ist. Ändert sich compactMission(), muss die Nummer in LIST_URL hoch.
        const LIST_CACHE = 'lsstb-schnellanfahrt', LIST_URL = '/lsstb-einsatzliste-v9';
        const LIST_ERROR = PREFIX + '.einsatzliste.fehler';
        function compactMission(m) {
            const r = {};
            Object.entries(m.requirements || {}).forEach(([k, v]) => { if (typeof v === 'number' && v > 0) r[k] = v; });
            const a = m.additional || {};
            return {
                r, name: m.name || '', e: (a.expansion_missions_ids || []).map(Number),
                staff: Object.fromEntries(['fire', 'police', 'thw'].map(w => [w, Number(a[`average_min_${w}_personnel`]) || 0]).filter(x => x[1])),
                edu: a.personnel_educations || {}, pump: Number(a.pump_water_amount) || 0,
                care: Number(a.care_affected_people_max || a.care_affected_people_min) || 0, careStaff: !!a.care_includes_staff_members,
                p: Number(a.possible_patient) || 0, nef: Number(m.chances?.nef) || 0, g: Number(a.max_possible_prisoners) || 0,
                ch: m.chances && !Array.isArray(m.chances) ? m.chances : {},
                f: [a.allow_rw_instead_of_lf && 'rw', a.allow_arff_instead_of_lf && 'arff', a.allow_ktw_instead_of_rtw && 'ktw'].filter(Boolean),
                credits: m.average_credits ?? null, cats: m.mission_categories || [],
            };
        }
        async function readMissions() {
            if (mem.missions && Date.now() - mem.missions.t < DAY) return mem.missions;
            try {
                const r = await (await caches.open(LIST_CACHE)).match(LIST_URL);
                const saved = r ? await r.json() : null;
                if (saved?.list && !(mem.missions?.t >= saved.t)) mem.missions = saved;
            } catch (e) { /* Zwischenspeicher nicht verfügbar */ }
            return mem.missions || null;
        }
        const hasBase = (list, base) => Object.keys(list).some(k => k === base || k.startsWith(base + '-') || k.startsWith(base + '/'));
        // base  = Nummer der Einsatzart, die gebraucht wird. Fehlt sie in der Liste (z. B. ein Event, das heute begonnen hat), wird
        //         vorzeitig neu geladen: je Einsatzart höchstens einmal am Tag, frühestens nach einer Stunde.
        // force = auch kurz nach einem Ladefehler noch einmal versuchen (nur auf deinen Knopfdruck)
        // Ergebnis: { "ID", "ID-Overlay", "ID/Zusatz": Eintrag } oder null, wenn nichts ladbar ist
        async function missionsNow(base, force) {
            const old = await readMissions();
            const miss = Object.fromEntries(Object.entries(old?.miss || {}).filter(([, t]) => Date.now() - t < DAY));       // vergeblich gesucht
            const reload = old && base && !hasBase(old.list, base) && !miss[base] && Date.now() - old.t > 36e5;
            if (old && Date.now() - old.t < DAY && !reload) return old.list;
            let failed = 0;
            try { failed = Number(localStorage.getItem(LIST_ERROR)) || 0; } catch (e) { /* Speicher gesperrt */ }
            if (!force && Date.now() - failed < 10 * 60000) return old?.list || null;                                      // nach einem Fehler 10 min Pause
            let left = false;                                    // Seite während des Ladens gewechselt: zählt nicht als Fehler
            const leave = () => { left = true; };
            window.addEventListener('pagehide', leave);
            try {
                const list = {};
                Object.values(await http.json('/einsaetze.json')).forEach(m => { list[m.id] = compactMission(m); });
                if (!Object.keys(list).length) throw new Error('Einsatzliste ist leer');
                if (base && !hasBase(list, base)) miss[base] = Date.now();
                mem.missions = { t: Date.now(), list, miss };
                try {
                    const c = await caches.open(LIST_CACHE);
                    await c.put(LIST_URL, new Response(JSON.stringify(mem.missions)));
                    await Promise.all(['v7', 'v8'].map(v => c.delete('/lsstb-einsatzliste-' + v)));
                } catch (e) { console.warn('[LSS-Toolbox] Einsatzliste ließ sich nicht speichern:', e); }
                return list;
            } catch (e) {
                if (!left) { try { localStorage.setItem(LIST_ERROR, String(Date.now())); } catch (x) { /* egal */ } }
                console.warn('[LSS-Toolbox] Einsatzliste nicht ladbar:', e);
                return old?.list || null;
            } finally { window.removeEventListener('pagehide', leave); }
        }
        // Immer nur einer lädt, auch wenn mehrere Module und Tabs gleichzeitig fragen. Die anderen warten und lesen dann mit.
        const missions = ({ base = '', force = false } = {}) => navigator.locks
            ? navigator.locks.request('lsstb-einsatzliste', () => missionsNow(base, force)) : missionsNow(base, force);

        return {
            cached, allVehicles, vehicleType, knownVehicleTypes, missions,
            missionsLoadedAt: async () => (await readMissions())?.t || 0,
            buildings: o => cached('buildings', 60000, async () => {
                const list = await listLoader('/api/buildings')();
                noteTypes('buildings', list.map(b => b.building_type));
                return list;
            }, o),
            allianceBuildings: o => cached('allianceBuildings', 60000, listLoader('/api/alliance_buildings'), o),
            // Fahrzeug- und Gebäudetypen, eingebaut im Script (Abschnitt TYPDATEN): { Typ-ID: { caption, … } }
            vehicleTypes: async () => TYPE_DATA.vehicles,
            buildingTypes: async () => TYPE_DATA.buildings,
            noteTypes, newTypes,
            invalidate: name => { delete mem[name]; },
        };
    })();

    // Alte, jetzt überflüssige Zwischenspeicher aufräumen (Typliste ist eingebaut, Einsatzliste liegt nur noch an einer Stelle)
    ['lssAbgleichTypes', ...['vehicles', 'buildings'].flatMap(k => ['lsstb.cache.lssm.' + k, 'lsstb.cache.lssm.' + k + '.fehler']),
        'lsstb.zentrale-einstellungen.vehicleTypesCache', 'lsstb.einsatzfilter.cats', 'lsstb.tageszusammenfassung.namen',
        'lsstb.schnellanfahrt.listError', ...['missions', 'missions2', 'missions3', 'missionsTry', 'missionsTry2', 'missionsTry3'].map(k => 'lsstb.schnellanfahrt.' + k),
    ].forEach(k => {
        try { localStorage.removeItem(k); } catch (e) { /* ignorieren */ }
    });

    // ======================================================================
    // GEMEINSAME HELFER: Elemente bauen und die Einsatzliste auf der Startseite lesen (ohne Abfrage ans Spiel)
    // ======================================================================
    const dom = {
        $: (sel, root = document) => root.querySelector(sel),
        $$: (sel, root = document) => [...root.querySelectorAll(sel)],
        // Baut ein Element, z. B. h('button', { className: 'btn' }, 'Text'). Texte werden als reiner Text eingesetzt, nie als HTML.
        h(tag, props = {}, ...children) {
            const el = Object.assign(document.createElement(tag), props);
            el.append(...children);
            return el;
        },
    };
    const game = (() => {
        const real = v => (v && v !== 'null' && v !== 'undefined' ? v : '');
        return {
            // Nummer des Einsatzes, '' = kein Einsatz-Eintrag
            missionId: el => (el.id.match(/^mission_(\d+)$/) || [])[1] || '',
            // Bist du mit einem Fahrzeug dabei? (Personen-Symbol in der Liste)
            joined(id, doc = document) {
                const user = doc.getElementById('mission_participant_' + id);
                return !!user && !user.classList.contains('hidden');
            },
            // Kennung eines Eintrags in api.missions(): Einsatzart, mit Overlay, mit Zusatz. Leer = Einsatzart unbekannt
            missionKeys(el) {
                const base = real(el.getAttribute('mission_type_id'));
                if (!base || base === '-1') return null;
                const overlay = real(el.getAttribute('data-overlay-index')), extra = real(el.getAttribute('data-additive-overlays'));
                const head = base + (overlay ? '-' + overlay : '');
                return { base, head, full: head + (extra ? '/' + extra : '') };
            },
            // Durchschnittliche Credits, die das Spiel zum Sortieren am Eintrag ablegt. null = das Spiel nennt keinen Wert
            credits(el) {
                try {
                    const c = JSON.parse(el.getAttribute('data-sortable-by')).average_credits;
                    return c === null || c === undefined || !Number.isFinite(Number(c)) ? null : Number(c);
                } catch (e) { return null; }
            },
            // Durchschnittlicher Verdienst eines Eintrags, list = Ergebnis von api.missions() oder null. null = unbekannt
            value(el, list) {
                const hit = list && list[this.missionKeys(el)?.full];
                return hit ? hit.credits : this.credits(el);          // nicht in der Liste: Wert, den das Spiel zum Sortieren ablegt
            },
            // Knopf von FirstResponderReloaded: eigener Knopf oder, falls dort eine AAO eingestellt ist, diese AAO
            frButton(doc = document) {
                const own = doc.getElementById('frrAlertButton');
                if (own) return own;
                const prev = doc.getElementById('frrOpenModal')?.previousElementSibling;
                const avail = prev && (prev.matches('[id^="available_aao_"]') ? prev : prev.querySelector('[id^="available_aao_"]'));
                return avail ? doc.getElementById('aao_' + avail.id.replace('available_aao_', '')) : null;
            },
        };
    })();

    // Ein gemeinsamer Beobachter der Einsatzliste für alle Module. Änderungen werden gebündelt gemeldet und nur bei sichtbarem Tab,
    // nach der Rückkehr in den Tab wird Verpasstes einmal nachgeholt. Module melden sich über ctx.onMissions(fn) an.
    // classes: true = auch bei geänderten Klassen melden (freigegeben, beteiligt, erledigt)
    const missionList = (() => {
        const WAIT_MS = 300;
        const subs = new Set();
        let body = null, timer = null, poll = null;
        let changed = false, structure = false;                  // structure = mehr als nur Klassen geändert
        function flush() {
            timer = null;
            if (!changed || document.hidden) return;
            const all = structure;
            changed = structure = false;
            [...subs].forEach(x => {
                if (!all && !x.classes) return;
                try { x.fn(); } catch (e) { console.error('[LSS-Toolbox] Einsatzliste', e); }
            });
        }
        function mark(more) {
            changed = true;
            structure = structure || more;
            if (!timer && !document.hidden) timer = setTimeout(flush, WAIT_MS);
        }
        const observer = new MutationObserver(list => mark(list.some(m => m.type === 'childList' || m.attributeName !== 'class')));
        // Die Liste kann später kommen oder neu aufgebaut werden
        function attach() {
            const now = document.getElementById('missions-panel-body') || document.getElementById('missions');
            if (!now || now === body) return;
            body = now;
            observer.disconnect();
            observer.observe(body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'mission_type_id', 'data-overlay-index', 'data-additive-overlays'] });
            mark(true);
        }
        const back = () => { if (!document.hidden) { attach(); flush(); } };
        return {
            subscribe(fn, { classes = false } = {}) {
                const sub = { fn, classes };
                subs.add(sub);
                if (subs.size === 1) {
                    attach();
                    poll = setInterval(attach, 3000);
                    document.addEventListener('visibilitychange', back);
                }
                return () => {
                    if (!subs.delete(sub) || subs.size) return;
                    clearInterval(poll);
                    clearTimeout(timer);
                    timer = body = null;
                    changed = structure = false;
                    observer.disconnect();
                    document.removeEventListener('visibilitychange', back);
                };
            },
        };
    })();

    // ======================================================================
    // AUSBILDUNGS-ZUORDNUNG: gemeinsame Quelle für Ausbildungscheck (Modul 2) und Kauf-Tab (Modul 7)
    // Bis v2.3.10.5 hatte der Ausbildungscheck eine eigene Kopie mit anderen Werten:
    //   41 (MzGW FGr N) -> 'FGr E' und 124 (MTW-OV) -> 'GW-Wasserrettung' (eigene Belegung).
    // Wer das weiter so möchte, trägt es unten bei USER_OVERRIDES ein, dann gilt es in beiden Modulen.
    // ======================================================================
    const EDU = (() => {
        // ── Ausbildungs-Zuordnung (eine gemeinsame Quelle für Ausbildungscheck und Kauf-Tab) ──
        // Zugfahrzeuge ohne eigenen Lehrgangseintrag in den LSSM-Daten, deren Anhänger aber einen Lehrgang verlangen
        // (abgeleitet aus tractiveVehicles der Anhänger; Stand LSSM-API de_DE).
        // Bewusst NICHT drin: 41 MzGW (FGr N) – weder LSSM-Daten noch Wiki nennen dafür eine Ausbildung.
        // 124 MTW-OV: laut Leitstellenspiel-Wiki braucht er "Fachgruppe Rettungshundeführer" (die LSSM-Daten führen dafür den MTW-O).
        const MISSING_SCHOOLING = {
            122: { eduName: 'FGr E',                           min: 1 }, // zieht NEA200 (Fachgruppe Elektroversorgung)
            123: { eduName: 'Fachgruppe Wasserschaden/Pumpen', min: 1 }, // zieht Anh SwPu / Anh 7
            65:  { eduName: 'Fachgruppe Wassergefahren',       min: 1 }, // zieht Anh MzB / SchlB / MzAB
            93:  { eduName: 'Rettungshundeführer (THW)',       min: 1 }, // zieht Anh Hund
            124: { eduName: 'Rettungshundeführer (THW)',       min: 1 }, // laut Wiki
            149: { eduName: 'Höhenretter',                    min: 1 }, // laut Wiki: Zugfahrzeug für Anh Höhenrettung
            150: { eduName: 'Höhenretter',                    min: 1 }, // laut Wiki: Zugfahrzeug für Anh Höhenrettung
        };
        const EDU_MAP = {
            'GW-Messtechnik Lehrgang': 'GW-Messtechnik', 'Höhenrettung Lehrgang': 'GW-Höhenrettung',
            'Wechsellader Lehrgang': 'Wechsellader', 'GW-Taucher Lehrgang': 'GW-Taucher',
            'GW-Wasserrettung Lehrgang': 'GW-Wasserrettung', 'Flugfeldlöschfahrzeug-Ausbildung': 'Flugfeldlöschfahrzeug',
            'Rettungstreppen-Ausbildung': 'Rettungstreppen', 'Werkfeuerwehr-Ausbildung': 'Werkfeuerwehr',
            'Feuerwehr-Verpflegungseinheit': 'Feuerwehr-Verpflegungseinheit', 'NEA200 Fortbildung': 'NEA200',
            'Bahnrettung': 'Bahnrettung',
            'Notarzt-Ausbildung': 'Notarzt', 'LNA-Ausbildung': 'LNA (Leitender Notarzt)', 'OrgL-Ausbildung': 'OrgL',
            'SEG - Einsatzleitung': 'Einsatzleitung (SEG)', 'SEG - GW-San': 'GW-San', 'Betreuungsdienst': 'Betreuungshelfer',
            'Rettungshundeführer': 'Rettungshundeführer (SEG)', 'Höhenretter': 'Höhenretter',
            'Einsatzleiter Bergrettung': 'Einsatzleiter Bergrettung', 'Drohnenoperator': 'Drohnenoperator',
            'Verpflegungshelfer': 'Verpflegungshelfer', 'Windenoperator': 'Windenoperator (RD)', 'Intensivpflege': 'Intensivpflege',
            'Zugführer (leBefKw)': 'Zugführer (Pol)', 'Hundertschaftsführer (FüKw)': 'Hundertschaftsführer',
            'Polizeihubschrauber': 'Polizeihubschrauber', 'Hundeführer (Schutzhund)': 'Hundeführer (Schutzhund)',
            'Motorradstaffel': 'Motorradstaffel', 'Brandbekämpfung': 'Brandbekämpfung (Pol)', 'Kriminalpolizei': 'Kriminalpolizist',
            'Dienstgruppenleitung': 'Dienstgruppenleitung', 'Reiterstaffel': 'Reiterstaffel', 'SEK': 'SEK', 'MEK': 'MEK',
            'Wasserwerfer': 'Wasserwerfer', 'Lautsprecheroperator': 'Lautsprecheroperator',
            'Zugtrupp': 'Zugtrupp', 'Fachgruppe Räumen': 'Fachgruppe Räumen', 'Fachgruppe Wassergefahren': 'Fachgruppe Wassergefahren',
            'Fachgruppe Bergungstaucher': 'Fachgruppe Bergungstaucher', 'Fachgruppe Rettungshundeführer': 'Rettungshundeführer (THW)',
            'Fachgruppe Wasserschaden/Pumpen': 'Fachgruppe Wasserschaden/Pumpen', 'Fachgruppe Schwere Bergung': 'FGr SB',
            'Fachgruppe Elektroversorgung': 'FGr E', 'Trupp Unbemannte Luftfahrtsysteme': 'Tr UL',
            'Fachzug Führung und Kommunikation': 'Fachzug Führung und Kommunikation',
            'Seenotretter': 'Seenotretter', 'Hubschrauberpilot (Seenotrettung)': 'Hubschrauberpilot (Seenotrettung)',
            'Wasserrettungsausbildung für Notfallsanitäter': 'Wasserrettungsausbildung Notfallsanitäter',
            'Technik und Sicherheit': 'Technik und Sicherheit', 'Logistik-Verpflegung': 'Logistik-Verpflegung',
            // Ergänzt (laut LSSM-Daten/Wiki im Spiel vorhanden). Personalname = Kurzname aus der Wiki bzw. gleicher Name:
            'ELW 2 Lehrgang': 'ELW 2', 'GW-Gefahrgut Lehrgang': 'GW-Gefahrgut', 'Dekon-P Lehrgang': 'Dekon-P',
            'Feuerwehrkran Lehrgang': 'Feuerwehrkran', 'Drohnen-Schulung': 'Drohnen-Schulung',
            // nicht in der Wiki (nur LSSM-Daten) – Personalname noch ungeprüft, daher gleicher Name:
            'Wald- und Vegetationsbrandbekämpfung': 'Wald- und Vegetationsbrandbekämpfung', 'Autobahnpolizei': 'Autobahnpolizei',
            'Fachgruppe Brückenbau': 'Fachgruppe Brückenbau', 'Kranführer': 'Kranführer',
        };
        const bereinige = name => name.toLowerCase()
            .replace(/lehrgang/g, '').replace(/ausbildung/g, '').replace(/fortbildung/g, '')
            .replace(/^gw-/, '').replace(/[-_]/g, ' ').replace(/  +/g, ' ').trim();
        function matchEduName(lssmName, personalName) {
            const mapped = EDU_MAP[lssmName];
            if (mapped && mapped.toLowerCase() === personalName.toLowerCase()) return true;
            const a = lssmName.toLowerCase().trim(), b = personalName.toLowerCase().trim();
            if (a === b || a.includes(b) || b.includes(a)) return true;
            // bereinigt nur auf Gleichheit prüfen: "enthält" ließ "LNA (Leitender Notarzt)" als "Notarzt" durchgehen
            return bereinige(lssmName) === bereinige(personalName);
        }

        // Anzahl Personen je Lehrgang und Fahrzeug laut Leitstellenspiel-Wiki (Seite "Lehrgänge", Stand der Seite: Jan. 2025).
        // Nur Lehrgänge, bei denen die Wiki eine Zahl nennt; sonst gelten die LSSM-Regeln.
        const WIKI_NEED = {
            'GW-Messtechnik Lehrgang': 1, 'GW-Gefahrgut Lehrgang': 1, 'Höhenrettung Lehrgang': 1,
            'Flugfeldlöschfahrzeug-Ausbildung': 2, 'Rettungstreppen-Ausbildung': 2, 'ELW 2 Lehrgang': 1,
            'Dekon-P Lehrgang': 6, 'Feuerwehrkran Lehrgang': 1, 'GW-Taucher Lehrgang': 2, 'GW-Wasserrettung Lehrgang': 4,
            'Notarzt-Ausbildung': 1, 'Werkfeuerwehr-Ausbildung': 1, 'Intensivpflege': 2, 'NEA200 Fortbildung': 1,
            'Drohnen-Schulung': 1, 'Feuerwehr-Verpflegungseinheit': 1, 'Verpflegungshelfer': 2, 'Bahnrettung': 1,
            'Drohnenoperator': 1, 'Betreuungsdienst': 1, 'Einsatzleiter Bergrettung': 1, 'Windenoperator': 1,
            'Reiterstaffel': 2, 'Fachgruppe Schwere Bergung': 1, 'Fachgruppe Elektroversorgung': 1,
            'Fachzug Führung und Kommunikation': 1, 'Seenotretter': 1, 'Hubschrauberpilot (Seenotrettung)': 1,
            'Wasserrettungsausbildung für Notfallsanitäter': 1,
        };
        // 'wiki': Zahl der Wiki gewinnt. 'max': der höhere Wert aus Wiki und LSSM-Daten (vorsichtiger).
        // ★ ANPASSBAR: 'wiki' oder 'max' (rechnet vorsichtiger mit dem höheren Wert).
        const NEED_MODE = 'wiki';

        // Was braucht ein Fahrzeugtyp? LSSM-Regeln:
        //   { all: true } -> alle Besatzungsmitglieder (staff.min); { min: N } -> mindestens N; N = 0 -> am Fahrzeug niemand nötig
        // Anhänger (staff.max = 0) haben keine Besatzung und bekommen keinen Knopf; es werden nie mehr Personen
        // eingeplant, als ins Fahrzeug passen (staff.max).
        function requirements(typeId, typ) {
            const reqs = [];
            const st = (typ && typ.staff) || null;
            if (typ && typ.schooling && st && st.max !== 0) {
                const seats = st.max === undefined ? Infinity : st.max;
                Object.values(typ.schooling).forEach(org => Object.entries(org).forEach(([name, rule]) => {
                    let api = rule && rule.all ? (st.min || 0) : ((rule && rule.min) || 0);
                    if (api <= 0 && st.trainingAtScene) api = Math.min(st.trainingAtScene, seats);
                    const wiki = WIKI_NEED[name];
                    let need = wiki === undefined ? api : (NEED_MODE === 'max' ? Math.max(wiki, api) : wiki);
                    need = Math.min(need, seats);
                    if (need <= 0) return;
                    const ex = reqs.find(r => r.name === name);       // gleicher Lehrgang unter mehreren Organisationen
                    if (ex) ex.need = Math.max(ex.need, need); else reqs.push({ name, need });
                }));
            }
            const miss = MISSING_SCHOOLING[typeId];
            if (miss && !reqs.some(r => matchEduName(r.name, miss.eduName))) reqs.push({ name: miss.eduName, need: miss.min });
            return reqs;
        }

        // Eigene Abweichungen für Fahrzeugtypen ohne Lehrgangseintrag in den LSSM-Daten (gilt für beide Module), z. B.:
        //   41:  { eduName: 'FGr E',            min: 1 },
        //   124: { eduName: 'GW-Wasserrettung', min: 1 },
        // ★ ANPASSBAR: fehlende Ausbildungen ergänzen, Beispiele stehen direkt darüber.
        const USER_OVERRIDES = {};
        Object.assign(MISSING_SCHOOLING, USER_OVERRIDES);

        return { MISSING_SCHOOLING, EDU_MAP, bereinige, matchEduName, WIKI_NEED, NEED_MODE, requirements };
    })();


    // Jedes Modul bekommt einen eigenen Kontext. Alles, was darüber registriert wird
    // (Listener, Timer, Styles), wird beim Ausschalten automatisch wieder entfernt.
    function createContext(mod) {
        const cleanups = [];
        const tag = `[LSS-Toolbox:${mod.id}]`;
        const ctx = {
            id: mod.id,
            log:   (...a) => console.log(tag, ...a),
            warn:  (...a) => console.warn(tag, ...a),
            error: (...a) => console.error(tag, ...a),

            // gemeinsamer Kern: gedrosselte Abrufe und geteilter Daten-Cache
            http, api,
            // gemeinsame Helfer: Elemente bauen, Einsatzliste der Startseite lesen
            dom, game,

            // modul-eigene Einstellungen
            get: (key, def) => store.get(`${mod.id}.${key}`, def),
            set: (key, val) => store.set(`${mod.id}.${key}`, val),

            // Aufräum-Helfer
            onCleanup(fn) { cleanups.push(fn); },
            on(target, type, handler, opts) {
                target.addEventListener(type, handler, opts);
                cleanups.push(() => target.removeEventListener(type, handler, opts));
            },
            interval(fn, ms) {
                const t = setInterval(fn, ms);
                cleanups.push(() => clearInterval(t));
                return t;
            },
            // Bei Änderungen der Einsatzliste aufrufen, siehe missionList
            onMissions(fn, opts) { cleanups.push(missionList.subscribe(fn, opts)); },
            addStyle(css) {
                const s = document.createElement('style');
                s.textContent = css;
                (document.head || document.documentElement).appendChild(s);
                cleanups.push(() => s.remove());
                return s;
            },
        };
        return { ctx, cleanups };
    }

    // Module, die es auch als einzelnes Script gibt (standalone = Elemente, an denen man es erkennt), laufen nie doppelt.
    // Wer zuerst startet, trägt sich hier ein, der andere bleibt aus.
    const claims = window.__lssAktiv = window.__lssAktiv || {};
    const doubled = new Set();

    function startModule(mod) {
        if (running.has(mod.id)) return;
        try { if (mod.match && !mod.match(location)) return; }
        catch (e) { console.error('[LSS-Toolbox] match-Fehler in', mod.id, e); return; }
        if (mod.standalone && (claims[mod.id] === 'einzeln' || document.querySelector(mod.standalone))) {
            doubled.add(mod.id);
            console.warn(`[LSS-Toolbox] ${mod.name} läuft schon als einzelnes Script. Bitte das einzelne Script in Tampermonkey ausschalten.`);
            return;
        }

        const { ctx, cleanups } = createContext(mod);
        if (mod.standalone) {
            claims[mod.id] = 'toolbox';
            cleanups.push(() => { delete claims[mod.id]; });
        }
        const entry = { ctx, cleanups, instance: null };
        running.set(mod.id, entry);
        try {
            entry.instance = mod.init(ctx);
            ctx.log('gestartet');
        } catch (e) {
            ctx.error('Fehler beim Start:', e);
            stopModule(mod);   // schon Registriertes wieder aufräumen
        }
    }

    function stopModule(mod) {
        const entry = running.get(mod.id);
        if (!entry) return;
        running.delete(mod.id);
        try { if (typeof mod.destroy === 'function') mod.destroy(entry.instance, entry.ctx); }
        catch (e) { entry.ctx.error('Fehler in destroy():', e); }
        while (entry.cleanups.length) {
            try { entry.cleanups.pop()(); } catch (e) { entry.ctx.error('Fehler beim Aufräumen:', e); }
        }
        entry.ctx.log('gestoppt');
    }

    function register(mod) {
        if (!mod || !mod.id || typeof mod.init !== 'function') {
            console.error('[LSS-Toolbox] Ungültiges Modul', mod);
            return;
        }
        modules.push(mod);
    }

    // Schalter, die in einem anderen Frame/Tab umgelegt wurden, auch hier übernehmen
    window.addEventListener('storage', e => {
        const key = `${PREFIX}.enabled.`;
        if (!e.key || !e.key.startsWith(key)) return;
        const mod = modules.find(m => m.id === e.key.slice(key.length));
        if (!mod) return;
        isEnabled(mod) ? startModule(mod) : stopModule(mod);
    });

    // ----------------------------------------------------------------------
    // Steuer-UI: nur als Eintrag im Spielmenü (direkt unter "Notizen").
    // Nichts schwebt auf der Seite; das Panel öffnet sich erst per Klick auf den Menüeintrag.
    // ----------------------------------------------------------------------
    const panelApi = {};
    let updateRemote = null;
    const menuLabel = () => `🛠 Toolbox${DEV ? ' DEV' : ''}${updateRemote ? ' ⬆' : ''}`;

    function findNotesLink() {
        const byHref = document.querySelector('a[href="/note"], a[href="/notes"], a[href^="/note?"]');
        if (byHref && !byHref.closest('#lsstb-overlay')) return byHref;
        return [...document.querySelectorAll('nav a, .navbar a, .dropdown-menu a')]
            .find(a => /\bNotizen\b/.test(a.textContent) && a.id !== 'lsstb-menu-link' && !a.closest('#lsstb-overlay')) || null;
    }

    function ensureMenuItem() {
        if (document.getElementById('lsstb-menu-link')) return true;
        const notes = findNotesLink();
        if (!notes) return false;

        const link = document.createElement('a');
        link.id = 'lsstb-menu-link';
        link.href = '#';
        // Klassen des Notizen-Eintrags übernehmen (gleiches Aussehen), aber nicht die Lightbox-Klassen des Spiels
        link.className = [...notes.classList].filter(c => !/lightbox/i.test(c)).join(' ');
        link.textContent = menuLabel();
        link.addEventListener('click', e => {
            e.preventDefault();
            if (panelApi.open) panelApi.open();
        });

        const noteLi = notes.closest('li');
        if (noteLi) {
            const li = noteLi.cloneNode(false);
            li.id = 'lsstb-menu-item';
            li.append(link);
            noteLi.after(li);
        } else {
            notes.after(link);
        }
        return true;
    }

    // ★ ANPASSBAR: Spalten im Toolbox-Fenster, mit den Modulen (id) in der Reihenfolge der Anzeige.
    // Module, die hier fehlen, erscheinen unter "Weitere".
    const GROUPS = [
        ['Einsatzliste & Karte', ['einsatzfilter', 'credits-knick', 'freigabenwert', 'verfallswarnung', 'missionshare', 'tageszusammenfassung', 'mitglieder-karte']],
        ['Alarmieren & Status', ['schnellanfahrt', 'fahrzeug-abgleich', 'fr-helfer', 'status-zaehler', 'zusammenfassung']],
        ['Personal & Ausbildung', ['personal-uebersicht', 'protokoll-zuweisen', 'personalzuweiser', 'personalbeschaffer', 'hire', 'lehrgangszuweiser', 'ausbildungs-mausschoner']],
        ['Wachen & Fahrzeuge', ['wachen-ausstatter', 'ausbildungscheck', 'kaufcheck', 'fahrzeuge-umbenennen', 'massenausbau', 'zentrale-einstellungen']],
    ];

    function buildUI() {
        const style = document.createElement('style');
        style.textContent = `
            #lsstb-overlay { position:fixed; top:0; right:0; bottom:0; left:0; z-index:99999;
                background:rgba(0,0,0,.5); display:none; align-items:center; justify-content:center; }
            #lsstb-overlay.open { display:flex; }
            #lsstb-panel { background:#222; color:#eee; border:1px solid #555; border-radius:6px;
                padding:12px 16px; width:1400px; max-width:96vw; max-height:94vh; box-sizing:border-box; overflow:auto;
                font:13px sans-serif; }
            #lsstb-panel .lsstb-grid { display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:12px 14px; align-items:start; }
            #lsstb-panel h5 { display:flex; justify-content:space-between; margin:0 0 6px; padding:0 2px 4px; border-bottom:2px solid #3c6e3c; font-size:13px; font-weight:bold; color:#eee; }
            #lsstb-panel h5 span { color:#999; font-weight:normal; font-size:11px; }
            @media (max-width: 1050px) { #lsstb-panel .lsstb-grid { grid-template-columns:repeat(2, minmax(0, 1fr)); } }
            @media (max-width: 640px) { #lsstb-panel .lsstb-grid { grid-template-columns:1fr; } }
            #lsstb-panel .lsstb-head { position:relative; display:flex; align-items:center; justify-content:center; margin-bottom:8px; min-height:24px; }
            #lsstb-panel h4 { margin:0; font-size:14px; color:#eee; text-align:center; }
            #lsstb-panel .lsstb-head .lsstb-x { position:absolute; right:0; top:50%; transform:translateY(-50%); }
            #lsstb-panel .lsstb-x { background:none; border:none; color:#aaa; font-size:20px; line-height:1; cursor:pointer; padding:0 4px; }
            #lsstb-panel .lsstb-x:hover { color:#fff; }
            #lsstb-panel label { display:block; padding:5px 8px; cursor:pointer; font-weight:normal; margin:0 0 4px; color:#eee;
                border:1px solid #333; border-radius:4px; background:#262626; }
            #lsstb-panel label:hover { background:#2e2e2e; border-color:#444; }
            #lsstb-panel label.on { border-color:#3c6e3c; }
            #lsstb-panel small { color:#999; display:block; margin-left:18px; font-size:11px; line-height:1.3; }
            #lsstb-panel small.warn { color:#f0ad4e; }
            #lsstb-panel .lsstb-foot { margin-top:8px; padding-top:6px; border-top:1px solid #444; color:#888; font-size:11px; }
        `;
        document.head.appendChild(style);

        const overlay = document.createElement('div');
        overlay.id = 'lsstb-overlay';
        const panel = document.createElement('div');
        panel.id = 'lsstb-panel';

        const head = document.createElement('div');
        head.className = 'lsstb-head';
        const title = document.createElement('h4');
        title.textContent = '– LSS Toolbox –';
        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'lsstb-x';
        closeBtn.textContent = '×';
        closeBtn.title = 'Schließen';
        head.append(title, closeBtn);
        panel.append(head);

        // Module nach Themen in Spalten, damit die Liste ohne Scrollen passt (nur die Anzeige; Startreihenfolge bleibt unverändert)
        const grid = document.createElement('div');
        grid.className = 'lsstb-grid';
        panel.append(grid);

        function moduleCard(mod, changed) {
            const label = document.createElement('label');
            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.checked = isEnabled(mod);
            label.classList.toggle('on', cb.checked);
            cb.addEventListener('change', () => {
                store.set('enabled.' + mod.id, cb.checked);
                label.classList.toggle('on', cb.checked);
                cb.checked ? startModule(mod) : stopModule(mod);
                changed();
            });
            label.append(cb, ' ', mod.name || mod.id);
            if (mod.where) label.title = 'Aktiv auf: ' + mod.where;
            [[doubled.has(mod.id) && '⚠ Läuft noch als einzelnes Script, bitte dort ausschalten', 'warn'], [mod.description, '']].forEach(([text, cls]) => {
                if (!text) return;
                const s = document.createElement('small');
                s.className = cls;
                s.textContent = text;
                label.append(s);
            });
            return label;
        }

        const grouped = new Set(GROUPS.flatMap(([, ids]) => ids));
        [...GROUPS, ['Weitere', modules.filter(m => !grouped.has(m.id)).map(m => m.id)]].forEach(([name, ids]) => {
            const mods = ids.map(id => modules.find(m => m.id === id)).filter(Boolean);
            if (!mods.length) return;
            const section = document.createElement('section');
            const heading = document.createElement('h5');
            const count = document.createElement('span');
            const update = () => { count.textContent = `${mods.filter(isEnabled).length} von ${mods.length} an`; };
            heading.append(name, count);
            section.append(heading, ...mods.map(mod => moduleCard(mod, update)));
            update();
            grid.append(section);
        });

        const foot = document.createElement('div');
        foot.className = 'lsstb-foot';
        foot.textContent = 'Änderungen wirken sofort, auch in offenen Einsatzfenstern. Mit der Maus auf einem Modul siehst du, auf welcher Seite es aktiv ist.';
        const ver = document.createElement('div');
        ver.id = 'lsstb-ver';
        ver.className = 'lsstb-foot';
        ver.style.cssText = 'border-top:none;margin-top:0;padding-top:0;';
        ver.textContent = (DEV ? 'DEV-Testversion ' : '') + 'v' + VERSION;
        const fresh = document.createElement('div');              // Typen, die es im Spiel gibt, aber noch nicht in TYPE_DATA
        fresh.className = 'lsstb-foot';
        fresh.style.color = '#f0ad4e';
        const showNewTypes = () => {
            const { vehicles, buildings } = api.newTypes();
            fresh.hidden = !vehicles.length && !buildings.length;
            fresh.textContent = `⚠ Neu im Spiel, der Toolbox noch unbekannt: ${[...vehicles.map(t => 'Fahrzeugtyp ' + t), ...buildings.map(t => 'Gebäudetyp ' + t)].join(', ')}. ` +
                'Name und Ausbildung dazu fehlen bis zum nächsten Update.';
        };
        panel.append(foot, fresh, ver);

        overlay.append(panel);
        document.body.append(overlay);

        const open = () => { showNewTypes(); overlay.classList.add('open'); };
        const close = () => overlay.classList.remove('open');
        closeBtn.addEventListener('click', close);
        overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
        document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
        panelApi.open = open;
        panelApi.close = close;

        // Menüeintrag einsetzen; das Menü kann später geladen oder neu aufgebaut werden -> regelmäßig nachsehen
        let misses = 0;
        ensureMenuItem();
        setInterval(() => {
            if (ensureMenuItem()) { misses = 0; return; }
            if (++misses === 15) {
                console.warn('[LSS-Toolbox] Menüeintrag "Notizen" nicht gefunden – Toolbox-Menüpunkt kann nicht eingefügt werden. Notfalls im Konsolenfenster: LSSToolbox.open()');
            }
        }, 2000);
    }

    // ======================================================================
    // MODUL 1: Fahrzeug-Abgleich (benötigt vs. unterwegs)
    // ======================================================================
    // KURZ ERKLÄRT
    //   Was es tut:   Vergleicht im Einsatzfenster, was der Einsatz noch braucht, mit dem, was unterwegs, vor Ort oder angehakt ist.
    //   Wann es lädt: Beim Öffnen eines Einsatzes. Den kompletten Fahrzeugbestand etwa einmal am Tag, bei unbekannten Fahrzeugen öfter.
    //   Braucht:      Gemeinsamer Fahrzeugbestand, Typdaten.
    //   Anpassbar:    HIDE_ORIGINAL (Suche nach "★ ANPASSBAR")
    register({
        id: 'fahrzeug-abgleich',
        name: 'Fahrzeug-Abgleich',
        description: 'Zeigt pro Anforderung: fehlt / Anfahrt / vor Ort / gewählt. Polizeipferde nach Transportkapazität, Zugfahrzeuge und Anhänger werden erkannt.',
        where: 'Einsatzfenster',
        match: loc => loc.pathname.startsWith('/missions/'),

        init(ctx) {
    let alive = true;

    // ---------- Einstellungen ----------
    const SOURCE_ID = 'missing_text';
    const BOX_ID = 'lss-abgleich';
    // ★ ANPASSBAR: true blendet den Originaltext der fehlenden Fahrzeuge aus.
    const HIDE_ORIGINAL = false;

    // Zuordnung Anforderung -> Fahrzeugtyp (nur nötig, wenn Namen nicht gleich lauten).
    // Die erste passende Regel entscheidet.
    const RULES = [
        { req: /(funkstreifenwagen|fustw).*(dienstgruppen|dgl)/i, veh: /(fustw|funkstreifenwagen|streifenwagen).*(dgl|dienstgruppen)/i },
        { req: /drehleiter/i,            veh: /^(DLK|DL |Drehleiter)/i },
        { req: /rüstwagen|ruestwagen/i,  veh: /^(RW|Rüstwagen)/i },
        { req: /rettungswagen|^rtw$/i,   veh: /^(RTW|Rettungswagen)/i },
        { req: /notarzt|^nef$/i,         veh: /^(NEF|NAW|Notarzt)/i },
        { req: /krankentransport|ktw/i,  veh: /^(KTW|Krankentransport)/i },
        { req: /elw ?1|einsatzleit/i,    veh: /^ELW ?1/i },
        { req: /elw ?2/i,                veh: /^ELW ?2/i },
        { req: /gw-?öl|gw-?oel/i,        veh: /^GW-?(Öl|Oel)/i },
        { req: /gw-?atemschutz/i,        veh: /^GW-?Atemschutz/i },
        { req: /gw-?messtechnik/i,       veh: /^GW-?Messtechnik/i },
        { req: /gw-?gefahrgut/i,         veh: /^GW-?Gefahrgut/i },
        { req: /schlauch/i,              veh: /^(GW-?Schlauch|SW)/i },
        { req: /streifenwagen|fustw/i,   veh: /^(Streifenwagen|FuStW)(?!.*(DGL|Dienstgruppen))/i },
        { req: /wasserwerfer/i,          veh: /^(WaWe|Wasserwerfer)/i },
        { req: /löschfahrzeug|loeschfahrzeug|\blf\b|hlf/i, veh: /^(LF|HLF|TLF|TSF|KLF|MLF|StLF)/i },
    ];

    // Fahrzeuggruppen mit eigener Zählweise. w = Beitrag zur Zeile (0 = fährt mit, zählt aber nicht).
    // Typ-IDs laut LSSM-API (de_DE).
    const GROUPS = [
        {   // Reiterstaffel (eigenes Gebäude und BePo-Erweiterung): "Polizeipferde" zählt Pferde nach Transportkapazität
            key: 'horses', unit: 'Pferde',
            req: n => /pferde?n?\b/i.test(n) && !/pferdetransport|reiterstaffel/i.test(n),
            w: { 134: 2, 135: 4, 136: 2, 137: 0 },
        },
        {   // Pferdetransporter als Fahrzeug-Anforderung
            key: 'horseVehicles',
            req: n => /pferdetransport|reiterstaffel/i.test(n),
            w: { 134: 1, 135: 1, 136: 1, 137: 0 },
        },
        {   // Betreuungs- und Verpflegungsausstattung (SEG, Feuerwehr, THW): GW-Bt, Feldkochherde und Küchen zählen,
            // reine Zugfahrzeuge (Bt LKW, GW-Verpflegung) und Personal-Fahrzeuge (Bt-Kombi, MTW) fahren nur mit
            key: 'care',
            req: n => /verpflegungsausstattung|betreuungsausstattung/i.test(n),
            w: { 130: 1, 132: 1, 139: 1, 141: 1, 142: 1, 176: 1, 178: 1, 133: 0, 138: 0, 131: 0, 140: 0, 177: 0 },
        },
    ];
    // Namen als Rückfall, wenn keine Typ-ID bekannt ist
    const TYPE_BY_NAME = [
        [/^pferdetransporter\s+klein/i, 134], [/^pferdetransporter\s+gro(ß|ss)/i, 135],
        [/^anh(\.|änger|aenger)?\s*pferdetransport/i, 136], [/^zugfahrzeug\s+pferdetransport/i, 137],
        [/^gw-?bt\b/i, 130], [/^bt-?kombi/i, 131], [/^(anh(änger)?\s*)?(fkh|feldkochherd)\b/i, 132], [/^bt[- ]?lkw/i, 133],
        [/^gw-?(verpflegung|v)\b/i, 138], [/^gw-?(küche|kueche|k)\b/i, 139], [/^mtw-?verpflegung/i, 140],
        [/^ab-?(küche|kueche)/i, 142], [/^lkw\s*7\s*lbw/i, 176], [/^mtw-?fgr\s*log-?v/i, 177], [/^anh\s*12\s*lbw/i, 178],
    ];
    const HORSE_SHORT = { 134: 'Transporter klein', 135: 'Transporter groß', 136: 'Anhänger', 137: 'Zugfahrzeug' };

    // <pure>
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
    const splitItems = t => t.split(/,(?![^(]*\))/).map(s => s.trim()).filter(Boolean);
    const fold = s => s.toLowerCase().replace(/ä/g,'a').replace(/ö/g,'o').replace(/ü/g,'u').replace(/ß/g,'ss')
        .replace(/[^a-z0-9]+/g, ' ').trim();

    // Art einer Anforderungszeile: Gruppen-Schlüssel oder null (normal)
    const groupOf = key => GROUPS.find(g => g.key === key);
    function rowKind(name) {
        const g = GROUPS.find(x => x.req(String(name)));
        return g ? g.key : null;
    }

    // Typ-ID eines Fahrzeugs: bekannt (eigene Fahrzeuge, Checkbox) oder über den Typnamen (Verbandsfahrzeuge), sonst null
    const typeIdByName = new Map();   // gefalteter LSSM-Typname -> Typ-ID (wird beim Laden der Typliste gefüllt)
    function vehType(v) {
        if (v.typeId != null && v.typeId !== '') return Number(v.typeId);
        const byName = typeIdByName.get(fold(String(v.name || '')));
        if (byName != null) return byName;
        for (const [rx, id] of TYPE_BY_NAME) if (rx.test(String(v.name || '').trim())) return id;
        return null;
    }

    // Anforderungstext -> Fahrzeugtyp-IDs, die dafür zählen. Jedes Fahrzeug zählt in JEDER Zeile, deren Liste
    // seinen Typ enthält (wie im Spiel: ein HLF erfüllt "Löschfahrzeug" und "Rüstwagen" zugleich).
    // Abgeglichen mit der Zuordnung im LSS-Manager V4 (Modul extendedCallWindow, LSS-Manager-Team, CC BY-NC-SA 4.0),
    // ergänzt um die Kurzformen der Einsatzhilfe ("GW-A", "GW-Mess" …).
    const LF = [0, 1, 6, 7, 8, 9, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 30, 37, 87, 88, 89, 90, 107, 119, 121, 163, 166, 167, 187, 188, 189];
    const REQ_TYPES = [
        [['Löschfahrzeug (LF)', 'Löschfahrzeuge (LF)', 'Löschfahrzeug', 'Löschfahrzeuge'], LF],
        [['Feuerlöschpumpe (z. B. LF)', 'Feuerlöschpumpen (z. B. LF)', 'Feuerlöschpumpe', 'Feuerlöschpumpen'], [...LF.filter(x => x !== 166 && x !== 167), 101, 102]],
        [['Löschfahrzeug oder Rüstwagen', 'Löschfahrzeuge oder Rüstwagen'], [...LF, 4, 47, 162]],
        [['Löschfahrzeug, Rüstwagen oder Gerätewagen Öl'], [...LF, 4, 47, 162, 10, 49]],
        [['Rüstwagen oder HLF', 'Rüstwagen'], [4, 30, 39, 47, 90, 162, 163]],
        [['Drehleiter (DLK 23)', 'Drehleitern (DLK 23)', 'Drehleiter', 'Drehleitern'], [2, 85]],
        [['ELW 1'], [3, 34, 78, 128, 129]],
        [['ELW 2'], [34, 78, 129]],
        [['ELW 1 (SEG)'], [59]],
        [['GW-Atemschutz', 'GW-A'], [5, 48]],
        [['GW-Öl'], [10, 49]],
        [['GW-Gefahrgut'], [27, 77]],
        [['GW-Messtechnik', 'GW-Mess'], [12]],
        [['GW-Höhenrettung'], [33, 155, 158]],
        [['GW-Taucher'], [63, 69]],
        [['GW-Werkfeuerwehr'], [83]],
        [['GW-San'], [60]],
        [['Schlauchwagen (GW-L2 Wasser, SW 1000, SW 2000 oder Ähnliches)', 'Schlauchwagen (GW-L2 Wasser oder SW)', 'Schlauchwagen', 'Schlauchwagen (GW-L2 Wasser, SW 1000, SW 2000 o.Ä.)'],
            [11, 13, 14, 15, 16, 62, 101, 102, 143, 190, 191, 192]],
        [['Schmutzwasserpumpe', 'Schmutzwasserpumpen'], [101, 102]],
        [['Flugfeldlöschfahrzeug', 'Flugfeldlöschfahrzeuge'], [75]],
        [['Rettungstreppe', 'Rettungstreppen'], [76]],
        [['Teleskopmast', 'Teleskopmasten'], [85]],
        [['Turbolöscher'], [86]],
        [['ULF mit Löscharm'], [84]],
        [['FwK', 'Mobilkran', 'Mobilkräne'], [57, 182]],
        [['Dekon-P'], [53, 54]],
        [['Lüfter'], [114, 115, 116]],
        [['Drohneneinheit', 'Drohneneinheiten'], [125, 126, 127, 128, 129]],
        [['Boot', 'Boote'], [66, 67, 68, 70, 71]],
        [['Anhänger Drucklufterzeugung'], [44]],
        [['Außenlastbehälter', 'Außenlastbehälter (allgemein)'], [96]],
        [['GW-Waldbrand'], [190, 191, 192]],
        [['Großtankfahrzeug', 'Großtankfahrzeuge', 'Beliebiges Großtankfahrzeug'], [117, 118, 120, 121, 189]],
        [['TLF-W'], [187, 188, 189]],
        [['GW-Tierrettung'], [185, 186]],
        // Rettungsdienst
        [['RTW'], [28, 74, 97]],
        [['RTW oder KTW oder KTW-B'], [28, 38, 58, 74, 97]],
        [['Rettungshundestaffel', 'Rettungshundestaffeln'], [91, 92]],
        [['Bt-Kombi', 'Bt-Kombis'], [131]],
        // Polizei
        [['FuStW', 'Funkstreifenwagen'], [32, 103]],
        [['Funkstreifenwagen oder Polizeimotorrad', 'Funkstreifenwagen oder Polizeimotorräder'], [32, 95, 103]],
        [['Funkstreifenwagen oder Zivilstreifenwagen'], [32, 98, 103]],
        [['Funkstreifenwagen oder Zivilstreifenwagen oder Polizeimotorrad', 'Funkstreifenwagen oder Zivilstreifenwagen oder Polizeimotorräder'], [32, 95, 98, 103]],
        [['Funkstreifenwagen (Dienstgruppenleitung)', 'FuStW (DGL)'], [103]],
        [['FuStW (AP)'], [184]],
        [['Zivilstreifenwagen'], [98]],
        [['Polizeimotorrad', 'Polizeimotorräder'], [95]],
        [['Polizeihubschrauber'], [61, 156]],
        [['GruKw', 'Gruppenkraftwagen (GruKw)'], [50]],
        [['FüKW (Polizei)', 'FüKW'], [51]],
        [['GefKw', 'Gefangenenkraftwagen (GefKw)'], [52]],
        [['leBefKw'], [35]],
        [['Wasserwerfer'], [72]],
        [['SEK-Fahrzeug', 'SEK-Fahrzeuge'], [79, 80]],
        [['MEK-Fahrzeug', 'MEK-Fahrzeuge'], [81, 82]],
        [['DHuFüKW'], [94]],
        [['LauKw'], [165]],
        // THW
        [['Fahrzeug des THW (MzKW oder GKW)'], [39, 41]],
        [['Gerätekraftwagen (GKW)', 'GKW'], [39]],
        [['THW-Einsatzleitung (MTW-TZ)', 'MTW-TZ'], [40]],
        [['MzGW (FGr N)'], [41]],
        [['LKW Kipper (LKW K 9)', 'LKW K 9'], [42]],
        [['Radlader (BRmG R)', 'BRmG R'], [43]],
        [['MzGW SB'], [109]],
        [['NEA50'], [110, 111, 112, 113, 175, 179]],
        [['NEA200'], [112, 113, 180]],
        [['FüKW (THW)'], [144]], [['FüKomKW'], [145]], [['Anh FüLa'], [146]], [['FmKW'], [147]], [['MTW FGr K', 'MTW-FGr K'], [148]],
        [['MzGW (FGr BrB)'], [181]], [['Anh Plattform (FGr BrB)'], [183]],
        [['GW-TeSi'], [171]], [['MTW-TeSi'], [173]], [['Anh TeSi'], [174]],
        // Berg-, See- und Bahnrettung
        [['ATV'], [152]], [['ELW Bergrettung'], [151]], [['GW-Bergrettung'], [149, 150]],
        [['Höhenrettung (Bergrettung)'], [155, 158]], [['Hubschrauber mit Winde'], [156, 157]],
        [['Bergrettungsfahrzeug', 'Bergrettungsfahrzeuge'], [149, 150, 151, 152, 158]],
        [['Schneefahrzeug', 'Schneefahrzeuge'], [154]],
        [['Seenotrettungsboot', 'Seenotrettungsboote'], [160]], [['Seenotrettungskreuzer'], [159]],
        [['Seenotrettungsboot oder Seenotrettungskreuzer', 'Seenotrettungsboote oder Seenotrettungskreuzer'], [159, 160]],
        [['Hubschrauber (Seenotrettung)'], [161]],
        [['Bahnrettungsfahrzeug', 'Bahnrettungsfahrzeuge'], [162, 163, 164]],
    ];
    const REQ_INDEX = new Map();
    REQ_TYPES.forEach(([texts, ids]) => texts.forEach(t => REQ_INDEX.set(fold(t), new Set(ids))));
    // Typ-IDs für eine Anforderung (exakt, sonst ohne Klammerzusatz), sonst null = Namenssuche
    function reqTypes(name) {
        const f = fold(name);
        return REQ_INDEX.get(f) || REQ_INDEX.get(fold(String(name).replace(/\s*\([^()]*\)\s*$/, ''))) || null;
    }

    function parseRequired(text) {
        text = text.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
        text = text.split(/Fehlendes Personal/i)[0];               // Personal-Teil abschneiden
        const colon = text.indexOf(':');
        const list = (colon > -1 ? text.slice(colon + 1) : text).replace(/\.\s*$/, '');
        return splitItems(list).map(item => {
            const m = item.match(/^(\d+)\s*x?\s+(.+)$/i);
            return m ? { missing: +m[1], name: m[2].trim() } : { missing: 1, name: item };
        }).filter(r => r.name && !/^fehlende\b/i.test(r.name));
    }

    // Pferde-Anforderung irgendwo im Text (steht je nach Einsatz nicht im Fahrzeug-Block)
    function parseHorses(text) {
        const m = String(text).replace(/\u00a0/g, ' ').match(/(\d+)\s*x?\s*((?:Polizei)?pferde?n?)\b/i);
        return m ? { missing: +m[1], name: m[2] } : null;
    }

    // Wie gut passt ein Fahrzeugtyp zu einer Anforderung? 3 = exakt, 2 = Regel, 1 = Namensähnlichkeit, 0 = nein
    function scoreAlt(req, veh) {
        const a = fold(req), b = fold(veh);
        if (!a || !b) return 0;
        if (a === b) return 3;
        for (const r of RULES) if (r.req.test(req)) return r.veh.test(veh) ? 2 : 0;
        if (b.startsWith(a + ' ')) return 1;                                              // "wasserwerfer" ~ "wasserwerfer 10000"
        if (a.startsWith(b) && /^(e|er|en|n|s)$/.test(a.slice(b.length))) return 1;       // Plural
        return 0;
    }
    const score = (req, veh) => {
        let best = Math.max(...req.split(/\s+oder\s+/i).map(x => scoreAlt(x.trim(), veh)));
        const inner = req.match(/\(([^()]+)\)/);                 // "Radlader (BRmG R)" -> Typ "BRmG R"
        if (inner && fold(inner[1]) === fold(veh)) best = Math.max(best, 3);
        return best;
    };

    // Fahrzeugtypen, die zusätzlich eine andere Anforderung erfüllen dürfen (nur mit Überschuss, nur in diese Richtung)
    const SUBSTITUTES = [
        { veh: /^ELW ?2/i, covers: /^ELW ?1\b/i },   // ELW 2 ersetzt ELW 1, ein ELW 1 aber keinen ELW 2
    ];

    // Fahrzeugtypen, die gleichzeitig für mehrere Anforderungen zählen (kein Entweder-oder):
    // jedes HLF (10, 20, Schiene …) zählt sofort als LF und als RW
    const MULTI = [
        { veh: /^HLF/i, covers: [/^(löschfahrzeug|loeschfahrzeug|lf\b)/i, /^(rüstwagen|ruestwagen|rw\b)/i] },
    ];

    // Jedes Fahrzeug einer Anforderung zuordnen. Einträge sind { v, w }: w = wie viel das Fahrzeug zur Zeile beiträgt
    // (normal 1, bei Pferden die Transportkapazität, 0 = fährt nur mit).
    function assign(rows, vehicles) {
        const extra = [];
        rows.forEach(r => { r.list = []; r.kind = rowKind(r.name); r.ids = r.kind ? null : reqTypes(r.name); });
        const normalRows = rows.filter(r => !r.kind);
        const groupRows = rows.filter(r => r.kind);
        const tableRows = normalRows.filter(r => r.ids);
        const nameRows = normalRows.filter(r => !r.ids);   // unbekannte Anforderungen: Namenssuche wie bisher

        vehicles.forEach(v => {
            // Gruppen-Fahrzeug? Eine ausdrücklich genannte Anforderung genau dieses Typs hat Vorrang.
            const t = vehType(v);
            const exactRow = t !== null && tableRows.some(r => r.ids.has(t) && r.ids.size === 1);
            if (t !== null && !exactRow && !normalRows.some(r => score(r.name, v.name) === 3)) {
                const r = groupRows.find(x => groupOf(x.kind).w[t] !== undefined);
                if (r) { r.list.push({ v, w: groupOf(r.kind).w[t] }); return; }
            }
            // Typ bekannt und in der Zuordnungstabelle: in jeder passenden Zeile zählen
            if (t !== null) {
                const hits = tableRows.filter(r => r.ids.has(t));
                if (hits.length) { hits.forEach(r => r.list.push({ v, w: 1 })); return; }
                if (tableRows.length && !nameRows.length) { extra.push({ v, w: 1 }); return; }
            }
            const candidates = t !== null ? nameRows : normalRows;   // ohne Typ: auch Tabellenzeilen per Name prüfen
            const multi = MULTI.find(m => m.veh.test(v.name));
            if (multi) {                                   // zählt in allen passenden Zeilen
                let any = false;
                candidates.forEach(r => {
                    if (multi.covers.some(rx => rx.test(r.name)) || score(r.name, v.name) > 0) { r.list.push({ v, w: 1 }); any = true; }
                });
                if (!any) extra.push({ v, w: 1 });
                return;
            }
            let best = null, bs = 0;
            candidates.forEach(r => { const sc = score(r.name, v.name); if (sc > bs) { bs = sc; best = r; } });
            if (best) best.list.push({ v, w: 1 }); else extra.push({ v, w: 1 });
        });

        // Bereits eingetroffene Fahrzeuge zieht das Spiel selbst ab, nur Anfahrt/Auswahl zählt hier
        const counted = r => r.list.filter(e => e.v.state !== 'atSite').reduce((s, e) => s + e.w, 0);
        SUBSTITUTES.forEach(sub => {
            nameRows.forEach(target => {   // Tabellenzeilen kennen ihre Ersatztypen schon
                if (!sub.covers.test(target.name)) return;
                let need = Math.max(0, target.missing - counted(target));
                const move = (from, e) => { from.splice(from.indexOf(e), 1); target.list.push(e); need--; };

                // 1) Fahrzeuge ohne eigene Anforderung
                extra.filter(e => e.v.state !== 'atSite' && sub.veh.test(e.v.name)).forEach(e => { if (need > 0) move(extra, e); });

                // 2) Überschuss aus anderen Zeilen (über deren eigenen Bedarf hinaus)
                normalRows.forEach(o => {
                    if (o === target || need <= 0) return;
                    let spare = counted(o) - o.missing;
                    o.list.filter(e => e.v.state !== 'atSite' && sub.veh.test(e.v.name)).forEach(e => {
                        if (spare > 0 && need > 0) { move(o.list, e); spare--; }
                    });
                });
            });
        });

        // Zähler aus den zugeordneten Fahrzeugen bilden (gewichtet)
        rows.forEach(r => {
            const sum = st => r.list.filter(e => e.v.state === st).reduce((s, e) => s + e.w, 0);
            r.driving = sum('driving');
            r.atSite  = sum('atSite');
            r.sel     = sum('sel');
        });
        return extra;
    }

    // "2× HLF 20 · 1× LF 10" – Fahrzeuge einer Liste nach Typ gruppiert.
    // short: Kurznamen für die Pferde-Zeile; withWeight: Beitrag je Fahrzeug anzeigen (für den Tooltip)
    function groupNames(entries, withWeight, short) {
        const m = new Map();
        entries.forEach(e => {
            const k = (short && HORSE_SHORT[vehType(e.v)]) || e.v.name || '?';
            const g = m.get(k) || { n: 0, w: e.w, via: false };
            g.n++;
            if (e.v.viaTrailer) g.via = true;
            m.set(k, g);
        });
        return [...m].map(([name, g]) => {
            let s = `${g.n}× ${name}`;
            if (g.via) s += ' (als Zugfahrzeug)';
            if (g.w === 0) s += ' (zählt nicht)';
            else if (withWeight && g.w !== 1) s += ` (je ${g.w})`;
            return s;
        }).join(' · ');
    }
    // </pure>

    // ---------- Daten ----------
    const missionId = (location.pathname.match(/\/missions\/(\d+)/) || [])[1];
    const looksLikeType = t => !!t && !/^[\d.,:\s]+\s*(km|m|min|h)?$/i.test(t);
    const isVehicleHref = h => /^\/vehicles\/\d+$/.test(h || '');
    const stripParens = s => s.trim().replace(/^\(|\)$/g, '').trim();
    const isTypeSmall = s => !s.querySelector('a, button') && /^\(.+\)$/.test(s.textContent.trim());

    // Das Spiel zeigt den Typ in Klammern hinter dem Namen: "LAPD 107 - FuStW/8 (FuStW)"
    function typeFromRow(tr) {
        if (!tr) return null;
        const smalls = [...tr.querySelectorAll('small')].filter(isTypeSmall);
        if (smalls.length) return stripParens(smalls[0].textContent);
        const td = tr.querySelector('td');
        if (!td) return null;
        const c = td.cloneNode(true);
        c.querySelectorAll('.btn-group, .visible-xs, .hidden-xs, a.btn, button').forEach(e => e.remove());
        const m = c.textContent.replace(/\s+/g, ' ').trim().match(/\(([^()]+)\)\s*$/);
        return m ? m[1].trim() : null;
    }

    // Typ direkt hinter einem bestimmten Fahrzeuglink. Stehen mehrere Fahrzeuge in einer Zeile
    // (z. B. Zugfahrzeug mit Anhänger), bekam früher jedes den Typ des ersten -> Anhänger als Zugfahrzeug gezählt.
    function typeNearLink(a) {
        const tr = a.closest('tr');
        if (!tr) return null;
        const links = [...tr.querySelectorAll('a[href^="/vehicles/"]')].filter(x => isVehicleHref(x.getAttribute('href')));
        if (links.length <= 1) return typeFromRow(tr);
        const next = links[links.indexOf(a) + 1];
        const hit = [...tr.querySelectorAll('small')].find(s => isTypeSmall(s) &&
            (a.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING) &&
            (!next || (next.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_PRECEDING)));
        return hit ? stripParens(hit.textContent) : null;
    }

    // Ist ein Element Teil der Anfahrt- oder Vor-Ort-Liste?
    function classify(el) {
        for (let n = el; n && n !== document.body; n = n.parentElement) {
            const k = ((n.id || '') + ' ' + (typeof n.className === 'string' ? n.className : '')).toLowerCase();
            if (/at_mission|atmission|on_site|onsite|vor_ort/.test(k)) return 'atSite';
            if (/driving|on_way|onway|anfahr/.test(k)) return 'driving';
        }
        return null;
    }

    // Typ-Nummer -> Name (aus den Typdaten)
    const typeNames = new Map();
    const trailerTractors = new Map();   // Anhänger-Typ -> erlaubte Zugfahrzeug-Typen
    let typeNamesTry = 0;
    async function loadTypeNames() {
        if (typeNames.size || Date.now() - typeNamesTry < 60000) return false;
        typeNamesTry = Date.now();
        try {
            const data = await ctx.api.vehicleTypes();
            Object.entries(data).forEach(([id, v]) => {
                if (v && v.caption) { typeNames.set(id, v.caption); typeIdByName.set(fold(v.caption), Number(id)); }
                if (v && v.isTrailer && Array.isArray(v.tractiveVehicles)) trailerTractors.set(id, v.tractiveVehicles.map(String));
            });
            return typeNames.size > 0;
        } catch (e) {
            ctx.warn('Typnamen nicht ladbar:', e);
            return false;
        }
    }

    // Eigene Fahrzeuge: ID -> Typ-ID aus dem gemeinsamen Bestand (ctx.api.allVehicles). Typen ändern sich nie, daher dauerhaft gemerkt;
    // neu geladen höchstens einmal am Tag oder alle 10 min, wenn eine unbekannte eigene ID auftaucht.
    // Damit werden Anhänger und Zugfahrzeuge sicher erkannt, unabhängig davon, wie das Spiel sie anzeigt.
    let ownTypes = ctx.get('ownTypes', null);   // { t, map: id -> Typ-ID, tow: Anhänger-ID -> Zugfahrzeug-ID }
    if (!ownTypes || typeof ownTypes.map !== 'object' || typeof ownTypes.tow !== 'object') ownTypes = { t: 0, map: {}, tow: {} };
    let ownTypesLoading = null;
    function loadOwnTypes(unknownIds) {
        const age = Date.now() - (ownTypes.t || 0);
        const due = age > 24 * 36e5 || (unknownIds.length && age > 10 * 60000);
        if (!due || ownTypesLoading) return ownTypesLoading || Promise.resolve(false);
        if (Date.now() - ctx.get('ownTypesError', 0) < 10 * 60000) return Promise.resolve(false);   // Pause gilt auch für neu geöffnete Einsätze
        ownTypesLoading = ctx.api.allVehicles({ maxAge: 10 * 60000 }).then(list => {
            const map = {}, tow = {};
            list.forEach(v => {
                const t = v.vehicle_type ?? v.vehicle_type_id;
                if (v.id != null && t != null) map[v.id] = String(t);
                // fest zugeordnetes Zugfahrzeug eines Anhängers (bei "zufällig" leer)
                if (v.id != null && v.tractive_vehicle_id != null && !v.tractive_random) tow[v.id] = String(v.tractive_vehicle_id);
            });
            ownTypes = { t: Date.now(), map, tow };
            ctx.set('ownTypes', ownTypes);
            return true;
        }).catch(e => {
            ownTypes.t = Date.now();   // nach Fehler frühestens in 10 min erneut (bisherige Zuordnung bleibt gültig)
            if (/HTTP/.test((e && e.message) || '')) ctx.set('ownTypesError', Date.now());
            ctx.warn('Eigene Fahrzeugliste nicht ladbar:', e);
            return false;
        }).finally(() => { ownTypesLoading = null; });
        return ownTypesLoading;
    }

    // Einzelne unbekannte Fahrzeuge (meist Zugfahrzeuge, die das Spiel automatisch mitschickt und nicht auflistet):
    // Typ kurz einzeln abfragen und dauerhaft merken, statt auf den kompletten Bestand zu warten. Wechselt die Seite schnell,
    // wird der große Abruf sonst nie fertig. Die Liste teilt sich dieses Modul mit der Schnellanfahrt.
    const SINGLE_MAX = 20;                       // höchstens so viele Einzelabfragen je Einsatz
    const SINGLE_PAUSE = 350;                    // Pause dazwischen in Millisekunden
    let knownTypes = ctx.api.knownVehicleTypes();   // { Fahrzeug-ID: Typ-ID }
    const asked = new Set();
    let singlesRunning = false;
    async function loadSingles(ids) {
        if (singlesRunning) return false;
        singlesRunning = true;
        let found = false;
        try {
            for (const id of ids) {
                if (!alive || asked.size >= SINGLE_MAX) break;
                if (asked.has(id)) continue;
                knownTypes = { ...knownTypes, ...ctx.api.knownVehicleTypes() };          // hat die Schnellanfahrt ihn inzwischen geholt?
                if (knownTypes[id]) { found = true; continue; }
                asked.add(id);
                try {
                    const t = await ctx.api.vehicleType(id);
                    if (t) { knownTypes = { ...knownTypes, [id]: t }; found = true; }
                } catch (e) { ctx.warn('Fahrzeug ' + id + ' nicht abrufbar:', e); }
                await new Promise(res => setTimeout(res, SINGLE_PAUSE));
            }
        } finally { singlesRunning = false; }
        return found;
    }
    // Steht das Fahrzeug selbst (nicht angehakt) in der Liste, kommt der Typ direkt von dort
    function typeFromList(id) {
        const cb = document.querySelector(`input.vehicle_checkbox[value="${id}"]`);
        return (cb && cb.getAttribute('vehicle_type_id')) || null;
    }

    function vehicleOf(id, state, typeId, domName) {
        typeId = typeId != null && typeId !== '' ? String(typeId) : (ownTypes.map[id] || knownTypes[id] || typeFromList(id) || null);
        const name = (typeId && typeNames.get(typeId)) || (looksLikeType(domName) ? domName : null) || '?';
        return { id: String(id), state, typeId, name };
    }

    function domSent() {
        const out = new Map();   // id -> vehicle
        document.querySelectorAll('a[href^="/vehicles/"]').forEach(a => {
            if (a.closest('#' + BOX_ID)) return;
            const m = a.getAttribute('href').match(/^\/vehicles\/(\d+)$/);
            if (!m || out.has(m[1])) return;
            const st = classify(a);
            if (st) out.set(m[1], vehicleOf(m[1], st, null, typeNearLink(a)));
        });
        return out;
    }

    // Angehakte, noch nicht alarmierte Fahrzeuge
    function selectedVehicles() {
        return [...document.querySelectorAll('input.vehicle_checkbox:checked, input[type="checkbox"][name="vehicle_ids[]"]:checked')]
            .map(cb => {
                const domName = cb.getAttribute('vehicle_type') || cb.getAttribute('vehicle_type_caption') || typeFromRow(cb.closest('tr'));
                const v = vehicleOf(String(cb.value || ''), 'sel', cb.getAttribute('vehicle_type_id'), domName);
                const tow = cb.getAttribute('tractive_vehicle_id');
                if (tow && /^\d+$/.test(tow)) v.towId = tow;
                return v;
            });
    }

    function readRequired(source) {
        const block = source.querySelector('[data-requirement-type="vehicles"]');
        const list = parseRequired((block || source).textContent);
        if (!list.some(r => rowKind(r.name) === 'horses')) {
            const h = parseHorses(source.textContent);
            if (h) list.push(h);
        }
        return list;
    }

    // ---------- Bedarf laut Einsatzhilfe (solange noch kein Fahrzeug vor Ort ist) ----------
    // Das Spiel zeigt "Fehlende Fahrzeuge" erst nach Eintreffen des ersten Fahrzeugs. Bis dahin kommt der
    // Bedarf von der Hilfeseite des Einsatztyps (Link "Hilfe zu diesem Einsatz", inkl. Einsatzvariante).
    const helpCache = new Map();   // href -> { rows, chances } | null (= nicht ladbar)
    function helpHref() {
        const a = document.getElementById('mission_help');
        const h = a && a.getAttribute('href');
        return h && /\/einsaetze\/\d+/.test(h) ? h : null;
    }
    // Zeilen der Tabelle "Benötigte Fahrzeuge und Personal". Personal, Wasser, Sonderlöschmittel usw. bleiben außen vor.
    // Werte wie "1 pro 250 Betroffene und Einsatzkräfte" sind dynamisch: mindestens 1, Text als Hinweis.
    const NOT_VEHICLE = /personal|personen|feuerwehrleute|polizisten|einsatzkr|helfer|ausbildung|wasser|schaum|bedarf|patient|mindest|maxim|credits|voraussetzung|dauer|sonderrechte|nur angefordert|^poi$/i;
    function parseHelp(html) {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const tables = [...doc.querySelectorAll('table')];
        const vehTable = tables.find(t => /benötigte fahrzeuge/i.test((t.querySelector('th') || {}).textContent || ''));
        const rows = [], chances = [];
        (vehTable ? [vehTable] : tables).forEach(table => table.querySelectorAll('tr').forEach(tr => {
            const td = tr.querySelectorAll('td');
            if (td.length < 2) return;
            const label = td[0].textContent.replace(/\s+/g, ' ').trim();
            const val = td[1].textContent.replace(/\s+/g, ' ').trim();
            if (!label || !val) return;
            if (/wahrscheinlichkeit/i.test(label)) {
                const name = label.replace(/(anforderungs)?wahrscheinlichkeit/ig, '').replace(/^benötigte[sn]?\s+/i, '').trim();
                const pct = parseInt(val, 10);
                if (name && !isNaN(pct) && !NOT_VEHICLE.test(name)) chances.push({ name, pct });
                return;
            }
            const m = label.match(/^Benötigte[sn]?\s+(.+)$/i);
            if (!m && !vehTable) return;                   // ohne erkannte Tabelle nur "Benötigte ..."-Zeilen
            const name = (m ? m[1] : label).trim();
            if (NOT_VEHICLE.test(name)) return;
            let missing, note = '';
            if (/\bpro\b/i.test(val)) { missing = 1; note = val; }                 // dynamisch
            else if (/^\d[\d.]*$/.test(val)) missing = parseInt(val.replace(/\./g, ''), 10);
            else return;                                                          // "Ja" u. Ä.
            if (missing > 0) rows.push({ name, missing, note });
        }));
        return { rows, chances };
    }
    // <einsatzliste>
    // ---------- Gemeinsame Einsatzliste ----------
    // Der Bedarf kommt aus der Liste aller Einsätze (ctx.api.missions), die sich mehrere Module teilen.
    // Die einzelne Hilfeseite wird nur noch geöffnet, wenn der Einsatz in der Liste fehlt oder etwas Unbekanntes verlangt.
    const PAGE_AGE = 24 * 36e5;                  // so lange gilt eine gelesene Hilfeseite, in Millisekunden
    // Anforderung in der Liste -> Name wie im Spiel (muss in REQ_TYPES weiter oben stehen)
    const REQ_NAMES = {
        firetrucks: 'Löschfahrzeuge', battalion_chief_vehicles: 'ELW 1', mobile_command_vehicles: 'ELW 2', platform_trucks: 'Drehleitern',
        heavy_rescue_vehicles: 'Rüstwagen', mobile_air_vehicles: 'GW-Atemschutz', gwoil: 'GW-Öl', gwmess: 'GW-Messtechnik',
        hazmat_vehicles: 'GW-Gefahrgut', hazmat_dekon: 'Dekon-P', height_rescue_units: 'GW-Höhenrettung', water_tankers: 'Schlauchwagen',
        fwk: 'FwK', ventilation: 'Lüfter', drone: 'Drohneneinheiten', ulf: 'ULF mit Löscharm', turboloescher: 'Turbolöscher',
        teleskopmast: 'Teleskopmasten', gw_werkfeuerwehr: 'GW-Werkfeuerwehr', rettungstreppe: 'Rettungstreppen', arff: 'Flugfeldlöschfahrzeuge',
        helicopter_bucket: 'Außenlastbehälter', brush_truck: 'TLF-W', wildfire_equipment: 'GW-Waldbrand', railway_fire: 'Bahnrettungsfahrzeuge',
        animal_rescue: 'GW-Tierrettung', water_carrier: 'Großtankfahrzeuge', oneof_fire_engine_or_rescue: 'Löschfahrzeuge oder Rüstwagen',
        oneof_fire_engine_or_rescue_or_oil_equipment: 'Löschfahrzeug, Rüstwagen oder Gerätewagen Öl',
        pump: 'Schmutzwasserpumpen', water_damage_pump: 'Feuerlöschpumpen',
        thw_gkw: 'GKW', thw_mtwtz: 'MTW-TZ', thw_mzkw: 'MzGW (FGr N)', thw_brmg_r: 'BRmG R', thw_lkw: 'LKW K 9', thw_dle: 'Anhänger Drucklufterzeugung',
        thw_command: 'FüKW (THW)', thw_command_2: 'FüKomKW', thw_command_3: 'FmKW', thw_command_4: 'MTW-FGr K', thw_command_trailer: 'Anh FüLa',
        heavy_rescue: 'MzGW SB', energy_supply: 'NEA50', energy_supply_2: 'NEA200',
        disaster_response_technology_equipment: 'GW-TeSi', disaster_response_technology_crew: 'MTW-TeSi', disaster_response_technology_trailer: 'Anh TeSi',
        thw_bridge_construction_equipment: 'MzGW (FGr BrB)', thw_bridge_construction_crane: 'Mobilkran', thw_bridge_construction_trailer: 'Anh Plattform (FGr BrB)',
        police_cars: 'Funkstreifenwagen', oneof_police_patrol_or_motorcycle: 'Funkstreifenwagen oder Polizeimotorrad',
        oneof_police_patrol_or_civil_patrol: 'Funkstreifenwagen oder Zivilstreifenwagen',
        oneof_police_patrol_or_civil_patrol_or_motorcycle: 'Funkstreifenwagen oder Zivilstreifenwagen oder Polizeimotorrad',
        civil_patrolcar: 'Zivilstreifenwagen', police_motorcycle: 'Polizeimotorräder', police_service_group_leader: 'FuStW (DGL)', highway_police: 'FuStW (AP)',
        grukw: 'GruKw', lebefkw: 'leBefKw', fukw: 'FüKW (Polizei)', gefkw: 'GefKw', wasserwerfer: 'Wasserwerfer', police_speaker: 'LauKw', k9: 'DHuFüKW',
        police_helicopters: 'Polizeihubschrauber', police_horse: 'Polizeipferde', mek: 'MEK-Fahrzeuge', sek: 'SEK-Fahrzeuge',
        ambulances: 'RTW', gw_san: 'GW-San', seg_elw: 'ELW 1 (SEG)', rescue_dog_units: 'Rettungshundestaffeln', boats: 'Boote', diver_units: 'GW-Taucher',
        lift: 'Hubschrauber mit Winde', coastal_boat_large: 'Seenotrettungskreuzer',
        oneof_coastal_rescue_boat_or_boat_large: 'Seenotrettungsboot oder Seenotrettungskreuzer', coastal_helicopter: 'Hubschrauber (Seenotrettung)',
        mountain: 'Bergrettungsfahrzeuge', mountain_equipment: 'GW-Bergrettung', mountain_command: 'ELW Bergrettung', mountain_atv: 'ATV',
        mountain_snow: 'Schneefahrzeuge', mountain_height_rescue: 'Höhenrettung (Bergrettung)',
    };
    // Angaben, die keine Fahrzeuge sind oder nur unter Bedingungen gelten
    const REQ_SKIP = /^(water_needed|foam_needed|min_pump_speed|duration|possible_patient.*|care_.*|.*_only_if_needed|max_civil_patrol_replac.*|personnel.*)$/;

    // Eintrag -> Zeilen für den Abgleich. null = enthält etwas Unbekanntes, dann lieber die Hilfeseite nehmen.
    function rowsFromMission(m) {
        const keys = Object.keys(m.r).filter(k => !REQ_SKIP.test(k));
        if (keys.some(k => !REQ_NAMES[k])) return null;
        const special = { firetrucks: m.f.includes('rw') && 'Löschfahrzeuge oder Rüstwagen', ambulances: m.f.includes('ktw') && 'RTW oder KTW oder KTW-B' };
        const rows = keys.map(k => ({ name: special[k] || REQ_NAMES[k], missing: m.r[k], note: '' }));
        if (m.care || m.careStaff) rows.push({ name: 'Betreuungs- und Verpflegungsausstattung', missing: 1, note: `1 pro 250 ${m.careStaff ? 'Betroffene und Einsatzkräfte' : 'Betroffene'}` });
        const other = { nef: 'NEF', helicopter: 'RTH', patient_other_treatment: 'Tragehilfe' };
        const chances = Object.entries(m.ch || {}).map(([k, v]) => ({ name: REQ_NAMES[k] || other[k], pct: Number(v) || 0 })).filter(c => c.name && c.pct > 0);
        return { rows, chances };
    }
    // Welche Variante des Einsatzes ist das? Nur ein genauer Treffer zählt.
    function pickMission(list, base, overlay, extra) {
        const head = base + (overlay ? '-' + overlay : ''), sorted = x => [...x].sort().join('');
        const exact = list[head + (extra ? '/' + extra : '')];
        if (exact || !extra) return exact || null;
        const key = Object.keys(list).find(k => k.startsWith(head + '/') && sorted(k.slice(head.length + 1)) === sorted(extra));
        return key ? list[key] : null;
    }
    // </einsatzliste>
    // Kennung des Einsatzes, erst aus der Seite, sonst aus dem Link zur Einsatzhilfe
    function helpVariant(href) {
        const info = document.getElementById('mission_general_info');
        const attr = n => { const v = info && info.getAttribute(n); return v && v !== 'null' && v !== 'undefined' ? v : ''; };
        const q = new URLSearchParams(href.split('?')[1] || '');
        return { base: href.match(/\/einsaetze\/(\d+)/)[1], overlay: attr('data-overlay-index') || q.get('overlay_index') || '',
            extra: attr('data-additive-overlays') || q.get('additive_overlays') || '' };
    }
    const PAGES_KEY = 'lsstb.einsatzhilfe.seiten';
    const readPages = () => { try { return JSON.parse(localStorage.getItem(PAGES_KEY) || '{}') || {}; } catch (e) { return {}; } };
    async function loadHelp(href) {
        const { base, overlay, extra } = helpVariant(href);
        const list = await ctx.api.missions({ base });
        const m = list && pickMission(list, base, overlay, extra);
        const hit = m && rowsFromMission(m);
        if (hit) return hit;
        // Ersatz: die einzelne Hilfeseite, je Einsatzart und Variante höchstens einmal in 24 Stunden
        const key = [base, overlay, extra].join('|');
        const saved = readPages()[key];
        if (saved && Date.now() - saved.t < PAGE_AGE) return saved.data;
        const data = parseHelp(await ctx.http.text(href));
        const pages = Object.fromEntries(Object.entries(readPages()).filter(([, v]) => Date.now() - v.t < PAGE_AGE));     // Altes gleich aufräumen
        pages[key] = { t: Date.now(), data };
        try { localStorage.setItem(PAGES_KEY, JSON.stringify(pages)); } catch (e) { /* voll: gilt dann nur für diese Seite */ }
        return data;
    }
    function helpRequired() {
        const href = helpHref();
        if (!href) return undefined;
        if (helpCache.has(href)) return helpCache.get(href);
        helpCache.set(href, undefined);   // läuft
        loadHelp(href)
            .then(r => { helpCache.set(href, r); schedule(); })
            .catch(e => { helpCache.set(href, null); ctx.warn('Einsatzhilfe nicht ladbar:', e); schedule(); });
        return undefined;
    }

    // Steht im Spieltext schon etwas? (vor dem ersten Eintreffen ist er leer oder ausgeblendet)
    // Eigener Betreuungs-Kasten des Spiels: "340 Betroffene und 0 Einsatzkräfte müssen versorgt werden …
    // Benötigte Betreuungs- und Verpflegungsausstattung: 2". Dort steht die fertig berechnete Zahl.
    function readCareBox() {
        const rx = /Benötigte\s+Betreuungs-\s*und\s+Verpflegungsausstattung\s*:?\s*(\d+)/i;
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
            acceptNode: n => /Verpflegungsausstattung/i.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP,
        });
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
            const el = n.parentElement;
            if (!el || el.closest('#' + BOX_ID + ', [id^="lsstb-"], #' + SOURCE_ID)) continue;
            const block = el.closest('.alert, div, p, li, td') || el;
            const text = block.textContent.replace(/\s+/g, ' ');
            const m = text.match(rx);
            if (!m) continue;
            const aff = text.match(/(\d[\d.]*)\s+Betroffene\s+und\s+(\d[\d.]*)\s+Einsatzkr/i);
            return { need: Number(m[1]), note: aff ? `laut Spiel: ${aff[1]} Betroffene, ${aff[2]} Einsatzkräfte` : 'laut Spiel' };
        }
        return null;
    }

    function gameTextShown(source) {
        if (!source || !source.textContent.trim()) return false;
        if (source.classList.contains('hidden')) return false;
        return (source.style.display || '') !== 'none';
    }

    // Alle Fahrzeuge (unterwegs, vor Ort, angehakt). Hat ein eigener Anhänger ein fest zugeordnetes Zugfahrzeug,
    // das die Seite nicht selbst listet oder anhakt (das Spiel schickt es automatisch mit), wird es ergänzt.
    // Haken der Spielseite; Häkchen der Toolbox selbst (Startseite, eigene Fenster) zählen nicht mit
    const pageTicks = () => [...document.querySelectorAll('input[type="checkbox"]:checked')]
        .filter(cb => !cb.closest('#lsstb-overlay, #lsstb-panel, #' + BOX_ID + ', [id^="lsstb-"], .ltr')).length;

    function collectVehicles() {
        const byId = domSent();
        selectedVehicles().forEach(v => { if (!byId.has(v.id)) byId.set(v.id, v); });
        [...byId.values()].forEach(v => {
            const tid = v.towId || ownTypes.tow[v.id];
            if (!tid || byId.has(String(tid))) return;
            const tv = vehicleOf(String(tid), v.state, null, null);
            tv.viaTrailer = true;
            byId.set(tv.id, tv);
        });
        const out = [...byId.values()];
        // Anhänger, für die kein passendes Zugfahrzeug in der Liste steht (z. B. "zufälliges" Zugfahrzeug)
        out.forEach(v => {
            const allowed = v.typeId && trailerTractors.get(v.typeId);
            v.noTractor = !!allowed && v.state !== 'atSite' &&
                !out.some(o => o !== v && o.state === v.state && allowed.includes(String(o.typeId)));
        });
        return out;
    }

    // ---------- Darstellung ----------
    const B = '#' + BOX_ID;
    ctx.addStyle(`
        ${B} { margin: 8px 0; border: 1px solid rgba(128,128,128,.35); border-radius: 6px; overflow: hidden; font-size: 13px; }
        ${B} .hd { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; padding: 6px 10px; background: rgba(128,128,128,.12); cursor: pointer; user-select: none; }
        ${B} .hd .t { font-weight: bold; margin-right: 4px; }
        ${B} .hd .tg { margin-left: auto; opacity: .6; font-size: 11px; }
        ${B} .chip { display: inline-block; padding: 1px 8px; border-radius: 10px; font-size: 12px; font-weight: bold; background: rgba(128,128,128,.22); white-space: nowrap; }
        ${B} .chip.miss { background: #d9534f; color: #fff; }
        ${B} .chip.ok   { background: #5cb85c; color: #fff; }
        ${B} .chip.drv  { background: #5bc0de; color: #fff; }
        ${B} .chip.sel  { background: #f0ad4e; color: #fff; }
        ${B} .chip.hrs  { background: #8e6c3a; color: #fff; }
        ${B} .chip.prog { background: transparent; border: 1px dashed rgba(128,128,128,.8); font-weight: normal; }
        ${B}.collapsed .bd { display: none; }
        ${B} .bd { padding: 4px 10px 8px; }
        ${B} .cols { display: grid; grid-template-columns: minmax(0,1fr) minmax(0,1fr); gap: 0 16px; align-items: start; }
        @media (max-width: 900px) { ${B} .cols { grid-template-columns: 1fr; } }
        ${B} table { width: 100%; border-collapse: collapse; margin: 4px 0 0; }
        ${B} th { font-size: 11px; text-transform: uppercase; letter-spacing: .03em; opacity: .7; font-weight: bold;
                  text-align: left; padding: 4px 6px; border-bottom: 1px solid rgba(128,128,128,.5); }
        ${B} td { padding: 4px 6px; border-bottom: 1px solid rgba(128,128,128,.15); vertical-align: top; }
        ${B} td.n, ${B} th.n { text-align: center; width: 1%; padding-left: 4px; padding-right: 4px; white-space: nowrap; font-variant-numeric: tabular-nums; }
        ${B} td.n { min-width: 34px; }
        ${B} tr.done td { opacity: .55; }
        ${B} .nm { font-weight: 600; }
        ${B} .unit { font-size: 10px; font-weight: normal; opacity: .7; margin-left: 4px; text-transform: uppercase; }
        ${B} .sub { font-size: 11px; opacity: .7; margin-top: 1px; overflow-wrap: anywhere; }
        ${B} .sub.wrn { color: #f0ad4e; opacity: 1; }
        ${B} .bar { display: flex; height: 4px; margin-top: 3px; border-radius: 2px; overflow: hidden; background: rgba(128,128,128,.2); }
        ${B} .bar i { display: block; height: 100%; }
        ${B} .bar .a { background: #5cb85c; } ${B} .bar .d { background: #5bc0de; } ${B} .bar .s { background: #f0ad4e; }
        ${B} .z { opacity: .35; }
        ${B} .miss { color: #d9534f; font-weight: bold; }
        ${B} .drv { color: #31b0d5; font-weight: bold; }
        ${B} .selmark { color: #f0ad4e; font-weight: bold; }
        ${B} .pill { display: inline-block; min-width: 24px; padding: 0 6px; border-radius: 9px; font-weight: bold; color: #fff; background: #d9534f; }
        ${B} .pill.ok { background: #5cb85c; }
        ${B} .foot { font-size: 11px; opacity: .75; padding-top: 6px; }
        ${B} .warn { color: #f0ad4e; font-size: 12px; padding-top: 4px; }
        ${B} .okmsg { color: #5cb85c; font-weight: bold; padding: 4px 0; }
    `);

    let collapsed = !!ctx.get('collapsed', false);

    let rendering = false, again = false;
    let timer = null;
    let lastSig = '', lastHtml = '';     // zuletzt gezeichneter Stand

    async function render() {
        if (!alive) return;
        if (rendering) { again = true; return; }
        rendering = true;
        try {
            const source = document.getElementById(SOURCE_ID);
            const anchor = source || document.querySelector('#mission_general_info, #missionH1, h1');
            if (!anchor) return;
            lastSig = signature();      // dieser Stand wird gerade gezeichnet, die Sekundenprüfung muss ihn nicht noch einmal melden
            let box = document.getElementById(BOX_ID);
            if (!box) {
                lastHtml = '';
                box = document.createElement('div');
                box.id = BOX_ID;
                box.addEventListener('click', e => {
                    if (!e.target.closest('.hd')) return;
                    collapsed = !collapsed;
                    ctx.set('collapsed', collapsed);
                    box.classList.toggle('collapsed', collapsed);
                });
                anchor.insertAdjacentElement('afterend', box);
            }
            box.classList.toggle('collapsed', collapsed);

            // Nachladen ohne zu warten; bei neuen Daten einmal neu aufbauen
            loadTypeNames().then(ok => { if (ok) schedule(); });
            const vehicles = collectVehicles();
            const anyAtSite = vehicles.some(v => v.state === 'atSite');
            let required = gameTextShown(source) ? readRequired(source) : [];
            // Noch nichts vor Ort und kein Spieltext: Bedarf laut Einsatzhilfe (nicht in "seen" merken, Namen weichen ab)
            let mode = 'game';
            let help = null;
            if (!required.length && !anyAtSite) {
                help = helpRequired();
                mode = help ? 'help' : (help === null ? 'nohelp' : 'loading');
                // Einsatzhilfe nicht ladbar, aber der Betreuungs-Kasten ist da: wenigstens den anzeigen
                if (mode === 'nohelp' && readCareBox()) { help = { rows: [], chances: [] }; mode = 'help'; }
            }
            // Nur Fahrzeuge, deren Typ auch über den Namen unklar ist: Verbandsfahrzeuge stehen nie im eigenen Bestand und lösten sonst alle 10 min ein volles Neuladen aus
            const unknownOwn = typeNames.size ? vehicles.filter(v => v.state !== 'atSite' && vehType(v) === null).map(v => v.id) : [];
            // Zugfahrzeuge eigener Anhänger einzeln nachschlagen, den kompletten Bestand nur außerhalb des Schnellanfahrt-Tabs laden
            const unknownTows = vehicles.filter(v => !v.typeId && v.viaTrailer).map(v => v.id);
            if (unknownTows.length) loadSingles(unknownTows).then(ok => { if (ok) schedule(); });
            if (window.top.name !== 'lsstb-schnellanfahrt') {
                loadOwnTypes(unknownOwn.filter(x => !unknownTows.includes(x))).then(ok => { if (ok) schedule(); });
            }

            // Anforderungen merken: erfüllte verschwinden aus dem Spieltext, sollen hier aber stehen bleiben (Fehlt 0)
            const KEY = 'lssAbgleichReq_' + missionId;
            let seen = [];
            try { seen = JSON.parse(sessionStorage.getItem(KEY) || '[]'); } catch (e) { /* ignorieren */ }
            let rows;
            if (mode === 'help') {
                required = help.rows;
                rows = help.rows.map(r => ({ name: r.name, missing: r.missing, note: r.note ? 'mind. 1 · ' + r.note : '', driving: 0, atSite: 0, sel: 0 }));
                // Betreuung: Zahl aus dem Betreuungs-Kasten des Spiels statt "1 pro 250 …"
                const care = readCareBox();
                if (care) {
                    const r = rows.find(x => rowKind(x.name) === 'care');
                    if (r) { r.missing = care.need; r.note = care.note; }
                    else rows.push({ name: 'Betreuungs- und Verpflegungsausstattung', missing: care.need, note: care.note, driving: 0, atSite: 0, sel: 0 });
                }
            } else {
                required.forEach(r => { if (!seen.includes(r.name)) seen.push(r.name); });
                try { sessionStorage.setItem(KEY, JSON.stringify(seen)); } catch (e) { /* ignorieren */ }
                rows = seen.map(n => {
                    const r = required.find(x => x.name === n);
                    return { name: n, missing: r ? r.missing : 0, driving: 0, atSite: 0, sel: 0 };
                });
            }
            const extra = assign(rows, vehicles);

            // Wie im LSSM: "Fehlt" = Spieltext (Eingetroffene sind dort schon abgezogen, Anfahrende nicht).
            // Rest = Fehlt - Anfahrt - Gewählt
            const restOf = r => Math.max(0, r.missing - r.driving - r.sel);
            const isHorse = r => r.kind === 'horses';

            // Summen über Fahrzeug-Zeilen; Pferde werden getrennt ausgewiesen (andere Einheit)
            const vehRows = rows.filter(r => !isHorse(r));
            const horseRows = rows.filter(isHorse);
            const uniq = new Map();
            vehRows.forEach(r => r.list.forEach(e => { if (e.w > 0) uniq.set(e.v.id, e.v); }));   // HLF in LF- und RW-Zeile zählt einmal
            const sum = st => [...uniq.values()].filter(v => v.state === st).length;
            const totalMissing = vehRows.reduce((s, r) => s + r.missing, 0);
            const restTotal = vehRows.reduce((t, r) => t + restOf(r), 0);
            const horseRest = horseRows.reduce((t, r) => t + restOf(r), 0);

            const num = (n, cls) => n ? `<span class="${cls}">${n}</span>` : `<span class="z">0</span>`;
            const rowHtml = r => {
                const rest = restOf(r);
                const total = Math.max(1, r.missing + r.atSite);
                const pct = n => Math.min(100, (n / total) * 100).toFixed(1);
                const unit = isHorse(r) ? '<span class="unit" title="Zählt Pferde nach Transportkapazität: klein 2, groß 4, Anhänger 2, Zugfahrzeug 0">Pferde</span>' : '';
                const sub = !r.list.length ? ''
                    : `<div class="sub" title="${esc(groupNames(r.list, true))}">${esc(groupNames(r.list, false, isHorse(r)))}</div>`;
                const note = r.note ? `<div class="sub">${esc(r.note)}</div>` : '';
                const lone = r.list.filter(e => e.v.noTractor).length;
                const wrn = lone ? `<div class="sub wrn">⚠ ${lone} Anhänger ohne erkanntes Zugfahrzeug</div>` : '';
                return `<tr class="${rest || r.missing ? '' : 'done'}">
                    <td>
                        <div class="nm">${esc(r.name)}${unit}</div>${note}${sub}${wrn}
                        <div class="bar"><i class="a" style="width:${pct(r.atSite)}%"></i><i class="d" style="width:${pct(r.driving)}%"></i><i class="s" style="width:${pct(r.sel)}%"></i></div>
                    </td>
                    <td class="n">${num(r.missing, 'miss')}</td>
                    <td class="n">${num(r.driving, 'drv')}</td>
                    <td class="n">${num(r.atSite, '')}</td>
                    <td class="n">${num(r.sel, 'selmark')}</td>
                    <td class="n"><span class="pill ${rest ? '' : 'ok'}">${rest || '✓'}</span></td>
                </tr>`;
            };
            const tableHtml = list => `
                <table>
                    <thead><tr><th>Anforderung</th><th class="n">Fehlt</th><th class="n">Anfahrt</th><th class="n">Vor Ort</th><th class="n">Gewählt</th><th class="n">Rest</th></tr></thead>
                    <tbody>${list.map(rowHtml).join('')}</tbody>
                </table>`;

            // Zwei Spalten nebeneinander (bei wenigen Zeilen oder schmalem Fenster eine)
            const split = rows.length >= 4 ? Math.ceil(rows.length / 2) : rows.length;
            const unnamed = vehicles.filter(v => v.name === '?' && v.state !== 'atSite').length;
            const ticked = pageTicks();
            const warn = unnamed
                ? `⚠ ${unnamed} Fahrzeuge ohne erkannten Typ (neuer Fahrzeugtyp oder Fahrzeugbestand noch nicht geladen)`
                : (ticked && !vehicles.some(v => v.state === 'sel') ? `⚠ ${ticked} Haken gesetzt, aber keine Fahrzeug-Checkbox erkannt` : '');
            const extraOpen = extra.filter(e => e.v.state !== 'atSite');

            // Status ohne Tabelle: wirklich erledigt nur, wenn schon etwas vor Ort ist
            const pending = {
                loading: 'Bedarf wird aus der Einsatzhilfe geladen …',
                nohelp:  'Noch kein Fahrzeug vor Ort – das Spiel nennt den Bedarf erst nach dem ersten Eintreffen (Einsatzhilfe nicht ladbar).',
            }[mode];
            const emptyMsg = pending
                ? `<div class="foot">${esc(pending)}</div>`
                : '<div class="okmsg">✓ Nichts fehlt mehr.</div>';
            const chips = rows.length ? [
                mode === 'help' ? '<span class="chip prog" title="Noch kein Fahrzeug vor Ort: Bedarf laut Einsatzhilfe">Prognose</span>' : '',
                `<span class="chip ${totalMissing ? 'miss' : 'ok'}">${totalMissing} fehlen</span>`,
                sum('driving') ? `<span class="chip drv">${sum('driving')} Anfahrt</span>` : '',
                sum('atSite') ? `<span class="chip">${sum('atSite')} vor Ort</span>` : '',
                sum('sel') ? `<span class="chip sel">${sum('sel')} gewählt</span>` : '',
                `<span class="chip ${restTotal ? 'miss' : 'ok'}">Rest ${restTotal}</span>`,
                horseRows.length ? `<span class="chip hrs" title="Pferde zählen nach Transportkapazität">🐴 Rest ${horseRest}</span>` : '',
            ].join('') : (pending ? '<span class="chip">Bedarf offen</span>' : '<span class="chip ok">Nichts fehlt</span>');
            const helpNote = mode === 'help'
                ? `<div class="foot">Noch kein Fahrzeug vor Ort: Bedarf laut Einsatzhilfe (Grundbedarf ohne Patienten).${
                    help.chances.length ? ' Mögliche Nachforderung: ' + esc(help.chances.map(c => `${c.name} ${c.pct} %`).join(', ')) + '.' : ''}</div>`
                : '';

            const html = `
                <div class="hd" title="Klicken zum Ein-/Ausklappen">
                    <span class="t">Fahrzeug-Abgleich</span>${chips}
                    <span class="tg">${collapsed ? '▸' : '▾'}</span>
                </div>
                <div class="bd">
                    ${rows.length && !required.length && mode === 'game' ? '<div class="okmsg">✓ Nichts fehlt mehr.</div>' : ''}
                    ${rows.length ? `
                    <div class="cols">
                        <div>${tableHtml(rows.slice(0, split))}</div>
                        ${split < rows.length ? `<div>${tableHtml(rows.slice(split))}</div>` : ''}
                    </div>` : emptyMsg}
                    ${helpNote}
                    ${extraOpen.length ? `<div class="foot">Ohne passende Anforderung: ${esc(groupNames(extraOpen, false))}</div>` : ''}
                    ${warn ? `<div class="warn">${esc(warn)}</div>` : ''}
                </div>
            `;
            if (html !== lastHtml) box.innerHTML = lastHtml = html;      // nichts geändert: Kasten stehen lassen
            if (HIDE_ORIGINAL && source) source.style.display = 'none';
        } catch (e) {
            ctx.error('Fehler beim Aufbau', e);
        } finally {
            rendering = false;
            if (again) { again = false; schedule(); }
        }
    }

    // ---------- Auslöser ----------
    // Kein MutationObserver: Spiel und LSSM ändern das DOM ständig, ein verzögerter Neuaufbau käme nie dran.
    // Stattdessen jede Sekunde eine Kennung (Haken + Anforderungstext + Fahrzeuglinks) vergleichen, bei verstecktem Tab gar nicht.
    function signature() {
        const src = document.getElementById(SOURCE_ID);
        return [
            pageTicks(),
            src ? src.textContent + (src.style.display || '') + src.className : '',
            document.querySelectorAll('a[href^="/vehicles/"]').length,
        ].join('|');
    }

    // Feste Verzögerung (kein Zurücksetzen bei weiteren Änderungen)
    function schedule() {
        if (!alive) return;
        if (!timer) timer = setTimeout(() => { timer = null; render(); }, 250);
    }

    ctx.on(document, 'change', e => {
        if (e.target && e.target.matches && e.target.matches('input[type="checkbox"]')) schedule();
    }, true);
    ctx.on(document, 'click', e => {
        if (e.target && e.target.closest && e.target.closest('#' + BOX_ID)) return;
        schedule();
    }, true);

    ctx.interval(() => {
        if (!document.hidden && !timer && signature() !== lastSig) render();
    }, 1000);

    // Aufräumen beim Ausschalten
    ctx.onCleanup(() => {
        alive = false;
        clearTimeout(timer);
        timer = null;
        const box = document.getElementById(BOX_ID);
        if (box) box.remove();
        const src = document.getElementById(SOURCE_ID);
        if (src && HIDE_ORIGINAL) src.style.display = '';
    });

    render();
        },
    });

    // ======================================================================
    // MODUL 2: Ausbildungscheck – Fahrzeugkauf
    // ======================================================================
    // KURZ ERKLÄRT
    //   Was es tut:   Zeigt auf der Kaufseite, welche Ausbildungen die Wache hat, und markiert Fahrzeuge, für die Leute fehlen.
    //   Wann es lädt: Beim Öffnen der Kaufseite, nur für diese eine Wache.
    //   Braucht:      Ausbildungs-Zuordnung (EDU, weiter oben), Typdaten.
    //   Anpassbar:    nichts im Code
    register({
        id: 'ausbildungscheck',
        name: 'Ausbildungscheck (Fahrzeugkauf)',
        description: 'Ausbildungsstand der Wache auf der Kaufseite, FZG rot bei zu wenig Personal.',
        where: '/buildings/…/vehicles/new',
        match: loc => /^\/buildings\/\d+\/vehicles\/new/.test(loc.pathname),

        init(ctx) {
    let alive = true;
    let observer = null;

    ctx.addStyle(`
        #lss-ausbildungscheck {
            background: #1a1a2e;
            border: 1px solid #2d2d5e;
            border-radius: 10px;
            padding: 14px 18px;
            margin-bottom: 16px;
            font-family: 'Segoe UI', sans-serif;
            color: #e8eaf6;
            font-size: 13px;
        }
        #lss-ausbildungscheck h4 {
            margin: 0 0 10px;
            color: #90caf9;
            font-size: 14px;
            display: flex;
            align-items: center;
            gap: 8px;
        }
        #lss-ac-sub {
            font-size: 11px;
            color: #546e7a;
            font-weight: normal;
        }
        #lss-ac-toggle {
            background: none;
            border: none;
            color: #546e7a;
            cursor: pointer;
            font-size: 12px;
            margin-left: auto;
            padding: 0;
        }
        #lss-ac-toggle:hover { color: #90caf9; }
        #lss-edu-grid {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
        }
        #lss-edu-grid.collapsed { display: none; }
        .lss-edu-badge {
            background: #12122a;
            border: 1px solid #2d2d5e;
            border-radius: 6px;
            padding: 5px 12px;
            display: flex;
            align-items: center;
            gap: 6px;
            font-size: 12px;
            color: #e8eaf6;
        }
        .lss-edu-count {
            background: #1565c0;
            color: #fff;
            border-radius: 4px;
            padding: 1px 7px;
            font-weight: bold;
            font-size: 12px;
            min-width: 22px;
            text-align: center;
        }
        .lss-loading { color: #78909c; font-style: italic; }
        .lss-error   { color: #ef9a9a; }

        /* Fahrzeug-Badges auf der Kaufseite */
        .lss-fzg-badge {
            display: inline-block;
            background: #12122a;
            border: 1px solid #2d2d5e;
            border-radius: 4px;
            padding: 1px 7px;
            font-size: 11px;
            font-weight: bold;
            margin-left: 6px;
            vertical-align: middle;
            color: #e8eaf6;
        }
        .lss-fzg-warn { border-color: #7f1d1d; color: #fca5a5; }
    `);

    const pathMatch = location.pathname.match(/\/buildings\/(\d+)\/vehicles\/new/);
    if (!pathMatch) return;
    const buildingId = pathMatch[1];

    // ── Box oben einfügen ──────────────────────────────────────────────
    const box = document.createElement('div');
    box.id = 'lss-ausbildungscheck';
    box.innerHTML = `
        <h4>
            🎓 Ausbildungscheck
            <span id="lss-ac-sub">Lade...</span>
            <button id="lss-ac-refresh" type="button" style="background:#12122a;border:1px solid #3d3d7a;color:#90caf9;border-radius:5px;padding:2px 10px;cursor:pointer;font-size:12px;margin-left:8px;">↺ Aktualisieren</button>
            <button id="lss-ac-toggle" type="button">▲ einklappen</button>
        </h4>
        <div id="lss-edu-grid"><span class="lss-loading">⏳ Lade Personal...</span></div>
    `;
    const insertTarget =
        document.querySelector('h1')?.parentElement ||
        document.querySelector('.container') ||
        document.body;
    insertTarget.prepend(box);

    // Aufräumen beim Ausschalten
    ctx.onCleanup(() => {
        alive = false;
        if (observer) observer.disconnect();
        document.querySelectorAll('.lss-fzg-badge').forEach(b => b.remove());
        document.querySelectorAll('a[data-lss-checked]').forEach(a => delete a.dataset.lssChecked);
        box.remove();
    });

    let collapsed = false;
    document.getElementById('lss-ac-toggle').addEventListener('click', () => {
        collapsed = !collapsed;
        document.getElementById('lss-edu-grid').classList.toggle('collapsed', collapsed);
        document.getElementById('lss-ac-toggle').textContent = collapsed ? '▼ ausklappen' : '▲ einklappen';
    });

    document.getElementById('lss-ac-refresh').addEventListener('click', () => {
        document.getElementById('lss-edu-grid').innerHTML = '<span class="lss-loading">⏳ Aktualisiere...</span>';
        // FZG-Badges zurücksetzen damit sie neu gezeichnet werden
        document.querySelectorAll('.lss-fzg-badge').forEach(b => b.remove());
        document.querySelectorAll('a[data-lss-checked]').forEach(a => delete a.dataset.lssChecked);
        ladeDaten();
    });

    // Ausbildungs-Tabellen und Namensvergleich kommen aus dem gemeinsamen Kern (EDU), identisch zum Kauf-Tab
    const { EDU_MAP, matchEduName, requirements } = EDU;
    const escA = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    function findePersonalName(lssmEduName, ausgebildetGesamt) {
        // Zuerst statisches Mapping prüfen
        const mapped = EDU_MAP[lssmEduName];
        if (mapped && ausgebildetGesamt[mapped] !== undefined) return mapped;
        // Dann fuzzy
        return Object.keys(ausgebildetGesamt).find(k => matchEduName(lssmEduName, k));
    }

    // ── Daten laden ───────────────────────────────────────────────────
    function ladeDaten() {
    Promise.all([
        // 1. Wachenname
        ctx.http.request(`/api/buildings/${buildingId}`)
            .then(r => r.ok ? r.json() : {})
            .catch(() => ({})),

        // 2. Personal + Ausbildungen (via schooling_personal_select HTML)
        ctx.http.request(`/buildings/${buildingId}/schooling_personal_select`)
            .then(r => { if (!r.ok) throw new Error('Personal nicht ladbar (HTTP ' + r.status + ')'); return r.text(); }),

        // 3. Vorhandene Fahrzeuge der Wache
        ctx.http.request(`/api/buildings/${buildingId}/vehicles`)
            .then(r => { if (!r.ok) throw new Error('Fahrzeuge der Wache nicht ladbar (HTTP ' + r.status + ')'); return r.json(); }),

        // 4. Fahrzeugtypen (Ausbildungs-Mapping)
        ctx.api.vehicleTypes(),
    ])
    .then(([building, personalHtml, vorhandeneFzg, lssmVehicles]) => {
        if (!alive) return;

        // Wachennamen setzen
        document.getElementById('lss-ac-sub').textContent =
            `– ${building.caption || 'Wache #' + buildingId}`;

        // ── Ausbildungen aus HTML zählen ─────────────────────────────
        const doc = new DOMParser().parseFromString(personalHtml, 'text/html');
        const ausgebildetGesamt = {}; // eduName → Anzahl Personen
        let personalCount = 0;

        doc.querySelectorAll('[id^="school_personal_education_"]').forEach(span => {
            personalCount++;
            span.textContent.split(',').forEach(edu => {
                edu = edu.trim();
                if (edu) ausgebildetGesamt[edu] = (ausgebildetGesamt[edu] || 0) + 1;
            });
        });

        // ── Gebundenes Personal durch vorhandene FZG berechnen ─────────
        // Pro vorhandenem FZG: schooling-Ausbildung * staff.min abziehen
        // Pro vorhandenem FZG: je Lehrgang höchstens so viele, wie das Fahrzeug braucht (gleiche Regel wie Kauf-Tab),
        // und nie mehr, als zugewiesen sind. Früher zählte jede zugewiesene Person für jeden Lehrgang des Fahrzeugs.
        const gebunden = {}; // eduName → Anzahl gebunden
        const fzgListe = Array.isArray(vorhandeneFzg) ? vorhandeneFzg : [];
        const nurEigene = fzgListe.filter(v => String(v.building_id) === String(buildingId));

        nurEigene.forEach(fzg => {
            const zugewiesen = Number(fzg.assigned_personnel_count) > 0 ? Number(fzg.assigned_personnel_count) : 0;
            if (zugewiesen === 0) return;
            requirements(fzg.vehicle_type, lssmVehicles[fzg.vehicle_type]).forEach(r => {
                const key = findePersonalName(r.name, ausgebildetGesamt) || r.name;
                gebunden[key] = (gebunden[key] || 0) + Math.min(zugewiesen, r.need);
            });
        });

        // ── Verfügbar = Gesamt - Gebunden (min. 0) ───────────────────
        const verfuegbar = {};
        Object.entries(ausgebildetGesamt).forEach(([edu, count]) => {
            verfuegbar[edu] = Math.max(0, count - (gebunden[edu] || 0));
        });

        // ── Ausbildungs-Box rendern ──────────────────────────────────
        const grid = document.getElementById('lss-edu-grid');
        const eintraege = Object.entries(ausgebildetGesamt)
            .filter(([, n]) => n > 0)
            .sort(([, a], [, b]) => b - a);

        if (eintraege.length === 0) {
            grid.innerHTML = '<span class="lss-loading">Keine Ausbildungen vorhanden.</span>';
        } else {
            grid.innerHTML = eintraege.map(([name, gesamt]) => {
                const frei = verfuegbar[name] ?? gesamt;
                const geb  = gebunden[name] || 0;
                const tooltip = geb > 0
                    ? `${gesamt} gesamt, ${geb} gebunden, ${frei} frei`
                    : `${gesamt} gesamt`;
                return `<div class="lss-edu-badge" title="${escA(tooltip)}">
                    <span class="lss-edu-count">${frei}</span>
                    <span>${escA(name)}</span>
                    ${geb > 0 ? `<span style="color:#546e7a;font-size:11px;">(${gesamt}−${geb})</span>` : ''}
                </div>`;
            }).join('');
        }

        document.getElementById('lss-ac-sub').textContent +=
            ` · ${personalCount} Personal · ${eintraege.length} Ausbildungsarten`;

        // ── Fahrzeug-Kaufliste markieren ─────────────────────────────
        // FZG-Links auf der Seite haben href="/vehicles/new?type=X" oder ähnlich
        // Wir warten kurz bis Tabs geladen sind und markieren dann
        markiereFahrzeuge(lssmVehicles, verfuegbar);

        // Tab-Wechsel beobachten (alten Observer ersetzen, damit sich keine ansammeln).
        // Gebündelt: viele DOM-Änderungen hintereinander lösen nur einen Durchlauf aus.
        if (observer) observer.disconnect();
        let markTimer = null;
        observer = new MutationObserver(() => {
            if (markTimer) return;
            markTimer = setTimeout(() => { markTimer = null; if (alive) markiereFahrzeuge(lssmVehicles, verfuegbar); }, 100);
        });
        const tabContent = document.querySelector('.tab-content') || document.querySelector('#vehicle-buy-tabs');
        if (tabContent) observer.observe(tabContent, { childList: true, subtree: true });
    })
    .catch(err => {
        if (!alive) return;
        document.getElementById('lss-edu-grid').innerHTML =
            `<span class="lss-error">❌ Fehler: ${escA(err.message || err)}</span>`;
        console.error('[LSS Ausbildungscheck]', err);
    });
    } // end ladeDaten

    ladeDaten();

    // Hinweis auf Fahrzeugtypen, die der Toolbox noch fehlen: für sie gibt es keinen Ausbildungscheck
    function zeigeUnbekannte(lssmVehicles) {
        const unbekannt = new Set();
        document.querySelectorAll('a[href*="type="], a[href*="/vehicle/"]').forEach(link => {
            const href = link.getAttribute('href') || '';
            const m = href.match(/[?&](?:vehicle_)?type=(\d+)/) || href.match(/\/buildings\/\d+\/vehicle\/\d+\/(\d+)(?:\/|\?|$)/);
            if (m && !lssmVehicles[m[1]]) unbekannt.add(m[1]);
        });
        let el = document.getElementById('lss-ac-neu');
        if (!unbekannt.size) { el?.remove(); return; }
        if (!el) {
            el = document.createElement('div');
            el.id = 'lss-ac-neu';
            el.className = 'lss-error';
            el.style.marginTop = '8px';
            box.append(el);
        }
        const ids = [...unbekannt];
        const text = `⚠ Der Toolbox noch unbekannt: Fahrzeugtyp ${ids.join(', ')}. Nötige Ausbildungen werden dafür nicht geprüft, bitte selbst nachsehen.`;
        if (el.textContent === text) return;
        el.textContent = text;
        ctx.api.noteTypes('vehicles', ids);
    }

    // ── Fahrzeuge auf der Kaufseite markieren ──────────────────────────
    function markiereFahrzeuge(lssmVehicles, verfuegbar) {
        zeigeUnbekannte(lssmVehicles);
        // FZG-Kauflinks: <a href="...?type=XX"> oder data-vehicle-type
        document.querySelectorAll('a[href*="vehicle_type="], a[href*="type="]').forEach(link => {
            if (link.dataset.lssChecked) return; // nicht doppelt markieren

            const urlMatch = link.href.match(/[?&](?:vehicle_)?type=(\d+)/);
            if (!urlMatch) return;
            const typeId = urlMatch[1];
            const typ = lssmVehicles[typeId];
            if (!typ) return;               // Typliste (noch) nicht da: nicht als erledigt markieren
            link.dataset.lssChecked = '1';

            // Gleiche Bedarfsregel wie im Kauf-Tab (Wiki-Zahlen, LSSM-Regeln, Zugfahrzeuge ohne eigenen Eintrag)
            const reqs = requirements(typeId, typ);
            if (!reqs.length) return;       // Kein Lehrgang nötig – gar kein Badge

            const teile = [];
            let zuWenig = false;
            reqs.forEach(r => {
                const anzeigeName = findePersonalName(r.name, verfuegbar) || r.name;
                const frei = verfuegbar[anzeigeName] ?? 0;
                teile.push(`${anzeigeName}: ${frei}/${r.need}`);
                if (frei < r.need) zuWenig = true;
            });

            const badge = document.createElement('span');
            badge.className = 'lss-fzg-badge';
            badge.textContent = teile.join(' · ');
            badge.title = teile.join('\n') + '\n(verfügbar/benötigt)';
            if (zuWenig) badge.classList.add('lss-fzg-warn');
            link.appendChild(badge);
        });
    }
        },
    });

    // ======================================================================
    // MODUL 3: Personal-Übersicht (Tab in der Leitstelle)
    // ======================================================================
    // KURZ ERKLÄRT
    //   Was es tut:   Zusätzlicher Tab in der Leitstelle: Personal, Ausbildungen und Fahrzeugbindung aller zugehörigen Wachen.
    //   Wann es lädt: Erst beim Anklicken des Tabs, dann jede Wache dieser Leitstelle.
    //   Braucht:      Gebäudeliste.
    //   Anpassbar:    nichts im Code
    register({
        id: 'personal-uebersicht',
        name: 'Personal-Übersicht',
        description: 'Tab mit Personal, Ausbildungen und Fahrzeugbindung aller zugehörigen Wachen.',
        where: 'Leitstellen-Seite (/buildings/…)',
        match: loc => /^\/buildings\/\d+$/.test(loc.pathname),

        init(ctx) {
  let observer = null;
  let tabLi = null;
  let tabPanel = null;

  const TAB_ID   = 'grisu-personal-uebersicht';
  const STYLE_ID = 'grisu-personal-style';

  // ─── Hilfsfunktionen ──────────────────────────────────────────────────
  // Gleiche Domain -> normales fetch reicht (kein GM_xmlhttpRequest nötig)

  // Seiten werden über die gedrosselte Warteschlange des Kerns geholt (höchstens 3 gleichzeitig)
  function fetchDoc(url) {
    return ctx.http.text(url).then(t => new DOMParser().parseFromString(t, 'text/html'));
  }

  function getCurrentBuildingId() {
    const m = location.pathname.match(/\/buildings\/(\d+)/);
    return m ? m[1] : null;
  }

  function escHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ─── CSS ──────────────────────────────────────────────────────────────

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const s = ctx.addStyle(`
#${TAB_ID}-panel {
  padding: 12px 4px;
  font-size: 13px;
}
#${TAB_ID}-panel .grisu-search {
  width: 100%;
  max-width: 360px;
  margin-bottom: 12px;
  padding: 5px 10px;
  border: 1px solid #999 !important;
  border-radius: 4px;
  font-size: 13px;
  box-sizing: border-box;
  color: #222 !important;
  background: #fff !important;
}
#${TAB_ID}-panel .grisu-filter-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 14px;
  align-items: center;
}
#${TAB_ID}-panel .grisu-btn-filter {
  padding: 4px 12px;
  border-radius: 12px;
  border: 2px solid #222 !important;
  background: #333 !important;
  color: #fff !important;
  cursor: pointer;
  font-size: 12px;
  font-weight: 600 !important;
  white-space: nowrap;
}
#${TAB_ID}-panel .grisu-btn-filter:hover { background: #111 !important; border-color: #000 !important; }
#${TAB_ID}-panel .grisu-btn-filter.active { background: #0066cc !important; color: #fff !important; border-color: #004499 !important; }
#${TAB_ID}-panel .grisu-table-wrap { overflow-x: auto; }
#${TAB_ID}-panel table.grisu-tbl {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
  min-width: 700px;
}
#${TAB_ID}-panel table.grisu-tbl th {
  background: #e8e8e8 !important;
  color: #222 !important;
  border-bottom: 2px solid #bbb !important;
  padding: 6px 8px;
  text-align: left;
  white-space: nowrap;
  font-weight: 600;
  cursor: pointer;
  user-select: none;
}
#${TAB_ID}-panel table.grisu-tbl th:hover { background: #d0d0d0 !important; color: #000 !important; }
#${TAB_ID}-panel table.grisu-tbl td {
  padding: 5px 8px;
  border-bottom: 1px solid #444 !important;
  vertical-align: top;
  color: #fff !important;
  background: #111 !important;
}
#${TAB_ID}-panel table.grisu-tbl tr.grisu-main-row:hover td { background: #1e1e2e !important; cursor: pointer; }
#${TAB_ID}-panel table.grisu-tbl tr.grisu-detail-row td { background: #0a0a14 !important; }
#${TAB_ID}-panel .grisu-badge {
  display: inline-block;
  padding: 2px 7px;
  border-radius: 10px;
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
  margin: 1px 2px 1px 0;
}
#${TAB_ID}-panel .badge-ok      { background:#1e7e1e !important; color:#fff !important; border:1px solid #155715; }
#${TAB_ID}-panel .badge-partial { background:#cc8800 !important; color:#fff !important; border:1px solid #996600; }
#${TAB_ID}-panel .badge-missing { background:#cc2200 !important; color:#fff !important; border:1px solid #991a00; }
#${TAB_ID}-panel .badge-none    { background:#555    !important; color:#fff !important; border:1px solid #333; }
#${TAB_ID}-panel .badge-edu     { background:#2255aa !important; color:#fff !important; border:1px solid #163d78; }
#${TAB_ID}-panel .grisu-badge-list { display:flex; flex-wrap:wrap; gap:2px; max-width:320px; }
#${TAB_ID}-panel .grisu-loading  { padding:20px; color:#333 !important; text-align:center; }
#${TAB_ID}-panel .grisu-error    { padding:20px; color:#cc2200 !important; font-weight:600; }
#${TAB_ID}-panel .grisu-summary  { margin-bottom:10px; color:#333 !important; font-size:12px; }
#${TAB_ID}-panel .grisu-link     { color:#66aaff !important; text-decoration:none; }
#${TAB_ID}-panel .grisu-link:hover { text-decoration:underline; }
#${TAB_ID}-panel .grisu-col-name { min-width:160px; }
#${TAB_ID}-panel .sort-asc::after  { content:' ▲'; font-size:10px; }
#${TAB_ID}-panel .sort-desc::after { content:' ▼'; font-size:10px; }
#${TAB_ID}-panel .grisu-detail-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 10px;
}
#${TAB_ID}-panel .grisu-detail-box {
  background: #1a1a26 !important;
  border: 1px solid #333;
  border-radius: 6px;
  padding: 8px 10px;
}
#${TAB_ID}-panel .grisu-detail-box h4 {
  margin: 0 0 6px 0;
  font-size: 12px;
  color: #ccc !important;
  border-bottom: 1px solid #333;
  padding-bottom: 4px;
}
#${TAB_ID}-panel .grisu-detail-line {
  display: flex;
  justify-content: space-between;
  font-size: 11.5px;
  color: #ddd !important;
  padding: 1px 0;
}
#${TAB_ID}-panel .grisu-edufilter-toggle {
  padding: 4px 12px;
  border-radius: 12px;
  border: 2px dashed #555 !important;
  background: transparent !important;
  color: #222 !important;
  cursor: pointer;
  font-size: 12px;
  font-weight: 600 !important;
  white-space: nowrap;
}
#${TAB_ID}-panel .grisu-edufilter-toggle:hover { background: #ddd !important; }
#${TAB_ID}-panel .grisu-edufilter-toggle.active { background: #0066cc !important; color: #fff !important; border-color: #004499 !important; border-style: solid; }
#${TAB_ID}-panel .grisu-edufilter-box {
  background: #eee !important;
  border: 1px solid #bbb;
  border-radius: 6px;
  padding: 10px 12px;
  margin-bottom: 14px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
}
#${TAB_ID}-panel .grisu-edufilter-row {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: #222 !important;
}
#${TAB_ID}-panel .grisu-edufilter-row input[type="checkbox"] { cursor: pointer; }
#${TAB_ID}-panel .grisu-edufilter-row label { cursor: pointer; user-select: none; }
#${TAB_ID}-panel .grisu-edufilter-min {
  width: 44px;
  padding: 2px 5px;
  border: 1px solid #999 !important;
  border-radius: 4px;
  font-size: 12px;
  color: #222 !important;
  background: #fff !important;
}
`);
    s.id = STYLE_ID;
  }

  // ─── Tab einfügen ─────────────────────────────────────────────────────

  function findTabContainer() {
    return document.querySelector('ul.nav-tabs');
  }

  function injectTab() {
    const ul = findTabContainer();
    const tabContent = document.querySelector('.tab-content');
    // Erst einfügen, wenn beides da ist (sonst bliebe ein Tab ohne Inhalt zurück)
    if (!ul || !tabContent || document.getElementById(TAB_ID + '-tab')) return false;

    const li = document.createElement('li');
    li.innerHTML = `<a id="${TAB_ID}-tab" href="#${TAB_ID}-panel" data-toggle="tab">👥 Personal-Übersicht</a>`;
    ul.appendChild(li);
    tabLi = li;

    const panel = document.createElement('div');
    panel.id = TAB_ID + '-panel';
    panel.className = 'tab-pane';
    panel.innerHTML = `<p class="grisu-loading">Tab anklicken zum Laden…</p>`;
    tabContent.appendChild(panel);
    tabPanel = panel;

    let loaded = false;
    document.getElementById(TAB_ID + '-tab').addEventListener('click', () => {
      if (!loaded) { loaded = true; loadData(panel).then(ok => { if (ok === false) loaded = false; }); }   // nach Fehler erneut klickbar
    });
    return true;
  }

  // ─── Personal-Seite parsen ────────────────────────────────────────────

  function parsePersonalsDoc(doc) {
    const rows = [...doc.querySelectorAll('#personal_table tbody tr')];
    return rows.map(tr => {
      const tds = tr.querySelectorAll('td');
      const name      = tds[1] ? tds[1].textContent.trim() : '';
      if (tds[2]) tds[2].querySelectorAll('br').forEach(br => br.replaceWith('\n'));
      const education  = tds[2] ? tds[2].textContent.trim() : '';
      const boundTo   = tds[3] ? tds[3].textContent.trim() : '';
      const statusEl  = tds[4] ? tds[4].querySelector('span') : null;
      const status    = statusEl ? statusEl.textContent.trim() : (tds[4] ? tds[4].textContent.trim() : '');
      return { name, education, boundTo, status };
    });
  }

  function buildStats(personals) {
    const stats = {
      total: personals.length,
      byStatus: {},
      byEducation: {},
      byVehicle: {},
      unbound: 0,
      noEducation: 0,
      noEducationByStatus: {},
    };
    for (const p of personals) {
      const st = p.status || 'Unbekannt';
      stats.byStatus[st] = (stats.byStatus[st] || 0) + 1;

      // Mehrere Ausbildungen einer Person einzeln zählen, nicht als Kombination
      const edus = [...new Set((p.education || '').split(/[,;\n]+/).map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean))];
      if (edus.length) {
        edus.forEach(edu => { stats.byEducation[edu] = (stats.byEducation[edu] || 0) + 1; });
      } else {
        stats.noEducation++;
        stats.noEducationByStatus[st] = (stats.noEducationByStatus[st] || 0) + 1;
      }

      if (p.boundTo) {
        stats.byVehicle[p.boundTo] = (stats.byVehicle[p.boundTo] || 0) + 1;
      } else {
        stats.unbound++;
      }
    }
    return stats;
  }

  // ─── Daten laden ──────────────────────────────────────────────────────

  async function loadData(panel) {
    panel.innerHTML = `<p class="grisu-loading">⏳ Lade Gebäudedaten…</p>`;
    const buildingId = getCurrentBuildingId();
    try {
      const allBuildings = await ctx.api.buildings();
      const leitstelleId = parseInt(buildingId, 10);

      const LEIT_FIELDS = [
        'leitstelle_building_id', 'leitstelle_id', 'assigned_leitstelle_id',
        'dispatch_center_id', 'leitstellen_id', 'assigned_dispatch_center_building_id',
      ];

      const assigned = allBuildings.filter(b => {
        if (b.id === leitstelleId) return false;
        for (const f of LEIT_FIELDS) {
          if (b[f] != null && parseInt(b[f], 10) === leitstelleId) return true;
        }
        return false;
      });

      if (assigned.length === 0) {
        panel.innerHTML = `<p class="grisu-error">Keine zugeordneten Gebäude gefunden.<br>
          Leitstellen-ID: <code>${leitstelleId}</code></p>`;
        return;
      }

      panel.innerHTML = `<p class="grisu-loading">⏳ Lade Personal… (0/${assigned.length})</p>`;
      const BATCH = 6;
      const results = [];
      let done = 0;
      for (let i = 0; i < assigned.length; i += BATCH) {
        const batch = assigned.slice(i, i + BATCH);
        const batchResults = await Promise.all(batch.map(async b => {
          try {
            const doc = await fetchDoc(`/buildings/${b.id}/personals`);
            const personals = parsePersonalsDoc(doc);
            done++;
            const pEl = panel.querySelector('p');
            if (pEl) pEl.textContent = `⏳ Lade Personal… (${done}/${assigned.length})`;
            return { id: b.id, caption: b.caption || `Gebäude #${b.id}`, personals, stats: buildStats(personals) };
          } catch (e) {
            done++;
            return { id: b.id, caption: b.caption || `Gebäude #${b.id}`, personals: [], stats: buildStats([]), error: true };
          }
        }));
        results.push(...batchResults);
      }

      renderTable(panel, results);
    } catch (e) {
      panel.innerHTML = `<p class="grisu-error">Fehler: ${escHtml(e.message || e)}<br>Zum Wiederholen den Tab erneut anklicken.</p>`;
      return false;
    }
  }

  // ─── Tabelle rendern ──────────────────────────────────────────────────

  function renderTable(panel, buildings) {
    let searchVal  = '';
    let filterMode = 'all';
    let sortCol    = 'name';
    let sortDir    = 1;
    const expanded = new Set();

    // Alle im Datensatz vorkommenden Ausbildungen einsammeln (einmalig)
    const allEducations = [...new Set(
      buildings.flatMap(b => Object.keys(b.stats.byEducation))
    )].sort((a, b) => a.localeCompare(b, 'de'));

    // Pro Ausbildung: aktiv? + Mindestanzahl, ab der eine Wache als "genug besetzt" gilt
    const eduFilters = {};
    for (const edu of allEducations) {
      eduFilters[edu] = { active: false, min: 1 };
    }
    let eduFilterBoxOpen = false;

    function statusRatio(b) {
      const total = b.stats.noEducation;
      if (total === 0) return 1;
      const verf = b.stats.noEducationByStatus['Verfügbar'] || 0;
      return verf / total;
    }

    function filterBuilding(b) {
      const name = (b.caption || '').toLowerCase();
      if (searchVal && !name.includes(searchVal.toLowerCase())) return false;
      if (filterMode === 'problems' && !(statusRatio(b) < 1 && b.stats.total > 0)) return false;
      if (filterMode === 'noeducation' && !(b.stats.noEducation > 0)) return false;
      if (filterMode === 'unbound' && !(b.stats.unbound > 0)) return false;
      if (filterMode === 'empty' && !(b.stats.total === 0)) return false;

      // Ausbildungs-Schwellwert-Filter: zeige Wache nur, wenn sie bei mind. einer
      // aktivierten Ausbildung NICHT die eingestellte Mindestanzahl erreicht
      const activeEdu = allEducations.filter(edu => eduFilters[edu].active);
      if (activeEdu.length > 0) {
        const anyInsufficient = activeEdu.some(edu => {
          const count = b.stats.byEducation[edu] || 0;
          return count < eduFilters[edu].min;
        });
        if (!anyInsufficient) return false;
      }

      return true;
    }

    function sortBuildings(list) {
      return [...list].sort((a, b) => {
        let va, vb;
        if (sortCol === 'name')      { va = (a.caption || '').toLowerCase(); vb = (b.caption || '').toLowerCase(); }
        else if (sortCol === 'total')     { va = a.stats.total;            vb = b.stats.total; }
        else if (sortCol === 'verfuegbar') { va = statusRatio(a);           vb = statusRatio(b); }
        else if (sortCol === 'noeducation') { va = a.stats.noEducation;    vb = b.stats.noEducation; }
        if (va < vb) return -sortDir;
        if (va > vb) return  sortDir;
        return 0;
      });
    }

    function thCls(col) {
      return sortCol === col ? (sortDir === 1 ? 'sort-asc' : 'sort-desc') : '';
    }

    function educationBadges(stats) {
      const entries = Object.entries(stats.byEducation).sort((a, b) => a[0].localeCompare(b[0], 'de'));
      let html = entries.map(([edu, count]) =>
        `<span class="grisu-badge badge-edu">${escHtml(edu)}: ${count}</span>`
      ).join('');
      if (stats.noEducation > 0) {
        html += `<span class="grisu-badge badge-missing">Ohne Ausbildung: ${stats.noEducation}</span>`;
      }
      return html || `<span class="grisu-badge badge-none">–</span>`;
    }

    function statusBadge(b) {
      const total = b.stats.noEducation;
      if (total === 0) {
        return b.stats.total === 0
          ? `<span class="grisu-badge badge-none">Kein Personal</span>`
          : `<span class="grisu-badge badge-ok">Alle ausgebildet</span>`;
      }
      const verf = b.stats.noEducationByStatus['Verfügbar'] || 0;
      const ratio = verf / total;
      const otherStatuses = Object.entries(b.stats.noEducationByStatus).filter(([s]) => s !== 'Verfügbar');
      let cls = 'badge-ok';
      if (ratio < 0.75) cls = 'badge-missing';
      else if (ratio < 1) cls = 'badge-partial';
      let html = `<span class="grisu-badge ${cls}">${verf}/${total} unausgeb. verfügbar</span>`;
      for (const [st, count] of otherStatuses) {
        html += `<span class="grisu-badge badge-partial">${escHtml(st)}: ${count}</span>`;
      }
      return html;
    }

    function renderDetail(b) {
      const vehicleEntries = Object.entries(b.stats.byVehicle).sort((a, b2) => a[0].localeCompare(b2[0], 'de'));
      const eduEntries = Object.entries(b.stats.byEducation).sort((a, b2) => a[0].localeCompare(b2[0], 'de'));
      return `
        <div class="grisu-detail-grid">
          <div class="grisu-detail-box">
            <h4>Zuordnung zu Fahrzeugen (${vehicleEntries.length})</h4>
            ${vehicleEntries.length ? vehicleEntries.map(([veh, count]) =>
              `<div class="grisu-detail-line"><span>${escHtml(veh)}</span><span>${count}</span></div>`
            ).join('') : '<div class="grisu-detail-line"><span>Keine Zuordnungen</span></div>'}
            ${b.stats.unbound > 0 ? `<div class="grisu-detail-line"><span>Ohne Fahrzeugbindung</span><span>${b.stats.unbound}</span></div>` : ''}
          </div>
          <div class="grisu-detail-box">
            <h4>Ausbildungen (${eduEntries.length})</h4>
            ${eduEntries.length ? eduEntries.map(([edu, count]) =>
              `<div class="grisu-detail-line"><span>${escHtml(edu)}</span><span>${count}</span></div>`
            ).join('') : '<div class="grisu-detail-line"><span>Keine</span></div>'}
            ${b.stats.noEducation > 0 ? `<div class="grisu-detail-line" style="color:#ff6666 !important;"><span>Ohne Ausbildung</span><span>${b.stats.noEducation}</span></div>` : ''}
          </div>
          <div class="grisu-detail-box">
            <h4>Status (unausgebildetes Personal)</h4>
            ${Object.keys(b.stats.noEducationByStatus).length ? Object.entries(b.stats.noEducationByStatus).map(([st, count]) =>
              `<div class="grisu-detail-line"><span>${escHtml(st)}</span><span>${count}</span></div>`
            ).join('') : '<div class="grisu-detail-line"><span>Alle ausgebildet</span></div>'}
          </div>
        </div>`;
    }

    function render() {
      const filtered = buildings.filter(filterBuilding);
      const sorted   = sortBuildings(filtered);

      const totalProblems    = buildings.filter(b => statusRatio(b) < 1 && b.stats.total > 0).length;
      const totalNoEducation = buildings.filter(b => b.stats.noEducation > 0).length;
      const totalUnbound     = buildings.filter(b => b.stats.unbound > 0).length;
      const totalEmpty       = buildings.filter(b => b.stats.total === 0).length;

      const activeEduCount = allEducations.filter(edu => eduFilters[edu].active).length;

      let html = `
        <input class="grisu-search" type="text" placeholder="🔍 Wache suchen…" value="${escHtml(searchVal)}" id="${TAB_ID}-search">
        <div class="grisu-filter-row">
          <span style="font-size:12px;color:#222;font-weight:700;margin-right:4px;">Filter:</span>
          <button class="grisu-btn-filter ${filterMode==='all'?'active':''}"          data-filter="all">Alle (${buildings.length})</button>
          <button class="grisu-btn-filter ${filterMode==='problems'?'active':''}"     data-filter="problems">⚠ Unterbesetzt/Krank (${totalProblems})</button>
          <button class="grisu-btn-filter ${filterMode==='noeducation'?'active':''}"  data-filter="noeducation">Ohne Ausbildung vorhanden (${totalNoEducation})</button>
          <button class="grisu-btn-filter ${filterMode==='unbound'?'active':''}"      data-filter="unbound">Nicht gebundenes Personal (${totalUnbound})</button>
          <button class="grisu-btn-filter ${filterMode==='empty'?'active':''}"        data-filter="empty">Kein Personal (${totalEmpty})</button>
          ${allEducations.length ? `<button class="grisu-edufilter-toggle ${eduFilterBoxOpen || activeEduCount ? 'active':''}" id="${TAB_ID}-edufilter-toggle">🎓 Ausbildungsfilter ${activeEduCount ? `(${activeEduCount})` : ''}</button>` : ''}
        </div>
        ${eduFilterBoxOpen ? `
        <div class="grisu-edufilter-box">
          ${allEducations.map((edu, i) => `
            <div class="grisu-edufilter-row">
              <input type="checkbox" id="${TAB_ID}-edu-active-${i}" data-edu="${escHtml(edu)}" ${eduFilters[edu].active ? 'checked' : ''}>
              <label for="${TAB_ID}-edu-active-${i}">${escHtml(edu)} — mind.</label>
              <input type="number" min="0" class="grisu-edufilter-min" id="${TAB_ID}-edu-min-${i}" data-edu-min="${escHtml(edu)}" value="${eduFilters[edu].min}">
            </div>
          `).join('')}
        </div>` : ''}
        <div class="grisu-summary">${filtered.length} von ${buildings.length} Gebäuden — Zeile anklicken für Details</div>
        <div class="grisu-table-wrap">
          <table class="grisu-tbl">
            <thead><tr>
              <th class="grisu-col-name ${thCls('name')}" data-col="name">Wache</th>
              <th class="${thCls('total')}"                data-col="total">Gesamt</th>
              <th class="${thCls('verfuegbar')}"            data-col="verfuegbar">Status</th>
              <th class="${thCls('noeducation')}"           data-col="noeducation">Ausbildungen</th>
            </tr></thead>
            <tbody>`;

      for (const b of sorted) {
        const isOpen = expanded.has(b.id);
        html += `
          <tr class="grisu-main-row" data-bid="${b.id}">
            <td class="grisu-col-name"><a class="grisu-link" href="/buildings/${b.id}" target="_blank">${escHtml(b.caption)}</a> ${b.error ? '⚠' : ''}</td>
            <td>${b.stats.total}</td>
            <td>${statusBadge(b)}</td>
            <td><div class="grisu-badge-list">${educationBadges(b.stats)}</div></td>
          </tr>`;
        if (isOpen) {
          html += `<tr class="grisu-detail-row" data-bid-detail="${b.id}"><td colspan="4">${renderDetail(b)}</td></tr>`;
        }
      }

      html += `</tbody></table></div>`;

      const activeEl = document.activeElement;
      const activeId = activeEl && activeEl.id;
      const selStart = activeEl && typeof activeEl.selectionStart === 'number' ? activeEl.selectionStart : null;
      const selEnd   = activeEl && typeof activeEl.selectionEnd   === 'number' ? activeEl.selectionEnd   : null;

      panel.innerHTML = html;

      document.getElementById(`${TAB_ID}-search`).addEventListener('input', e => {
        searchVal = e.target.value; render();
      });
      panel.querySelectorAll('.grisu-btn-filter').forEach(btn => {
        btn.addEventListener('click', () => { filterMode = btn.dataset.filter; render(); });
      });
      panel.querySelectorAll('th[data-col]').forEach(th => {
        th.addEventListener('click', () => {
          const col = th.dataset.col;
          if (sortCol === col) sortDir *= -1;
          else { sortCol = col; sortDir = 1; }
          render();
        });
      });
      panel.querySelectorAll('.grisu-main-row').forEach(tr => {
        tr.addEventListener('click', e => {
          if (e.target.closest('a')) return;   // Klick auf den Wachen-Link öffnet nur den Link
          const bid = parseInt(tr.dataset.bid, 10);
          if (expanded.has(bid)) expanded.delete(bid);
          else expanded.add(bid);
          render();
        });
      });

      const eduToggleBtn = document.getElementById(`${TAB_ID}-edufilter-toggle`);
      if (eduToggleBtn) {
        eduToggleBtn.addEventListener('click', () => {
          eduFilterBoxOpen = !eduFilterBoxOpen;
          render();
        });
      }
      panel.querySelectorAll('[data-edu]').forEach(cb => {
        cb.addEventListener('change', e => {
          eduFilters[cb.dataset.edu].active = e.target.checked;
          render();
        });
      });
      panel.querySelectorAll('[data-edu-min]').forEach(inp => {
        inp.addEventListener('input', e => {
          const v = parseInt(e.target.value, 10);
          eduFilters[inp.dataset.eduMin].min = Number.isFinite(v) ? v : 0;
          render();
        });
      });

      if (activeId) {
        const el = document.getElementById(activeId);
        if (el) {
          el.focus();
          if (selStart !== null && el.setSelectionRange) {
            try { el.setSelectionRange(selStart, selEnd); } catch (e) { /* type=number erlaubt keine Selection */ }
          }
        }
      }
    }

    render();
  }

  // ─── Start ────────────────────────────────────────────────────────────

  function setup() {
    observer = new MutationObserver(() => {
      if (findTabContainer() && document.querySelector('.tab-content')) {
        observer.disconnect();
        injectStyles();
        injectTab();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    if (findTabContainer() && document.querySelector('.tab-content')) {
      observer.disconnect();
      injectStyles();
      injectTab();
    }
  }

  // Aufräumen beim Ausschalten
  ctx.onCleanup(() => {
    if (observer) observer.disconnect();
    if (tabLi) tabLi.remove();
    if (tabPanel) tabPanel.remove();
  });

  setup();
        },
    });

    // ======================================================================
    // MODUL 4: MissionShare NEU
    // Autor und Lizenz noch ungeklärt, siehe LIZENZEN am Dateianfang.
    // ======================================================================
    // KURZ ERKLÄRT
    //   Was es tut:   Gibt gefilterte Einsätze (Credits) und alle geplanten Einsätze im Verband frei. Auf Wunsch mit Rückmeldung, bei geplanten immer ohne.
    //   Wann es lädt: Nur nach Klick auf "Freigeben". Dann nacheinander alle gefilterten und geplanten Einsätze.
    //   Braucht:      jQuery des Spiels. Filter und Texte stellst du im Fenster ein.
    //   Anpassbar:    SHARE_DELAY_MS, filterByMission (Suche nach "★ ANPASSBAR")
    register({
        id: 'missionshare',
        name: 'MissionShare',
        description: 'Einsätze mit Credit-Filter und Nachricht in der Allianz teilen.',
        where: 'Hauptseite (Einsatzliste)',
        match: loc => loc.pathname === '/' && window.top === window,

        init(ctx) {
    const $ = window.jQuery;
    if (!$) { ctx.error('jQuery nicht gefunden – Modul nicht gestartet.'); return; }

    const NS = '.lsstbMissionShare';   // Namensraum, damit alle Handler beim Ausschalten sauber entfernt werden

    // Einsatznamen filtern – nur Einsätze mit diesen Namen teilen
    // ★ ANPASSBAR: true teilt nur Einsätze, die in der Liste darunter stehen. Die Liste darfst du ergänzen.
    const filterByMission = false; //true - Filter wird benutzt -- false - Filter wird ignoriert
    const allowedMissions = [
        "Brückeneinsturz (Groß)",
        "Brückeneinsturz (klein)",
        "Einsturz Terminal",
        "Damm droht zu brechen",
        "Gasexplosion",
        "Feuer auf Bauernhof - Groß",
        "Großbrand in Museum",
        "Brand bei Holzverarbeiter",
        "Großer Supermarkt eingestürzt",
        "Schwimmbaddach eingestürzt",
        "Brand auf Kompostieranlage",
        "Havarie in Kläranlage",
        "Brand in Getreidesilo",
        "Havariertes Flussfahrtschiff",
        "Zusammenstoß zweier Busse",
        "Wassereinbruch Großbaustelle",
        "Eingestürztes Wohnhaus",
        "Gewässer gekippt (Groß)",
        "Verschüttete Personen",
    ];
    const normName = s => String(s).toLowerCase().trim();
    const allowedNorm = allowedMissions.map(normName);

    $("body")
        .prepend(`
        <div id="shMiModal" style="display: none;" class="modal fade">
        <div role="document" class="modal-dialog" style="width: fit-content">
            <div class="modal-content">

                <!-- Header -->
                <div class="modal-header">
                    <h3>
                        <center>Eins&auml;tze teilen</center>
                    </h3>
                </div>

                <!-- Content -->
                <br>
                <table style="width: 90%; margin-left: 10px; margin-right: 10px" id="shMiSettingsV2">
                    <tr>
                        <td>
                            <h4>Einstellungen</h4>
                        </td>
                    </tr>
                    <tr title="Einsätze bis einschließlich dieser Credit-Grenze freigeben (untere Einsätze)">
                        <td>
                            <strong>
                                Credits bis:
                            </strong>
                        </td>
                        <td style="text-align: center;">
                            <input type="checkbox" id="shMiLowEnabled" title="Bereich aktiv">
                        </td>
                        <td>
                            <input type="number" id="shMiLow" class="form-control" min="0" placeholder="z. B. 1500">
                        </td>
                        <td></td>
                    </tr>
                    <tr title="Einsätze ab einschließlich dieser Credit-Grenze freigeben (obere Einsätze)">
                        <td>
                            <strong>
                                Credits ab:
                            </strong>
                        </td>
                        <td style="text-align: center;">
                            <input type="checkbox" id="shMiHighEnabled" title="Bereich aktiv">
                        </td>
                        <td>
                            <input type="number" id="shMiHigh" class="form-control" min="0" placeholder="z. B. 5000">
                        </td>
                        <td></td>
                    </tr>
                    <tr title="Geplante Einsätze (Sicherheitswachen) werden immer mit freigegeben, unabhängig von den Credits. Eine Nachricht bekommen sie nicht.">
                        <td>
                            <strong>
                                Geplante:
                            </strong>
                        </td>
                        <td></td>
                        <td>
                            <small>werden immer mit freigegeben, ohne Nachricht</small>
                        </td>
                        <td></td>
                    </tr>
                    <tr class="shMiAddRowRow">
                        <td colspan="3"></td>
                        <td>
                            <div class="btn btn-success btn-xs btn-shMiMessageAdd">+</div>
                        </td>
                    </tr>
                    <tr>
                        <td>
                            <h4>Status</h4>
                        </td>
                    </tr>
                    <tr>
                        <td colspan="2">
                            <strong>
                                Initialisieren:
                            </strong>
                        </td>
                        <td>
                            <div class="progress">
                                <div class="progress-bar bg-success" role="progressbar" style="width: 0%" aria-valuenow="0"
                                    aria-valuemin="0" aria-valuemax="100" id="shMiPrgsInitialize"></div>
                            </div>
                        </td>
                    </tr>
                    <tr>
                        <td colspan="2">
                            <strong>
                                Teilen:
                            </strong>
                        </td>
                        <td>
                            <div class="progress">
                                <div class="progress-bar bg-success" role="progressbar" style="width: 0%" aria-valuenow="0"
                                    aria-valuemin="0" aria-valuemax="100" id="shMiPrgsShare"></div>
                            </div>
                        </td>
                    </tr>
                    <tr>
                        <td colspan="2">
                            <strong>
                                R&uuml;ckmeldung:
                            </strong>
                        </td>
                        <td>
                            <div class="progress">
                                <div class="progress-bar bg-success" role="progressbar" style="width: 0%" aria-valuenow="0"
                                    aria-valuemin="0" aria-valuemax="100" id="shMiPrgsMessage"></div>
                            </div>
                        </td>
                    </tr>
                </table>
                <br>

                <!-- Footer -->
                <div class="modal-footer">
                    <button type="button" id="shMiShare" class="btn btn-success">Freigeben</button>
                    <button type="button" class="btn btn-danger" data-dismiss="modal">Schlie&szlig;en</button>
                </div>

            </div>
        </div>
    </div>
    `);

    // Alle Regeln sind auf #shMiModal beschränkt, damit andere Modals/Tabellen des Spiels unberührt bleiben
    ctx.addStyle(`
        #shMiModal.modal {
              display: none;
              position: fixed;
              padding-top: 100px;
              left: 0;
              right:0;
              top: 0;
              bottom: 0;
              overflow: auto;
              background-color: rgb(0,0,0);
              background-color: rgba(0,0,0,0.4);
              z-index: 9999;
        }
        #shMiModal .modal-body {
              height: 650px;
              overflow-y: auto;
        }
        body.dark #shMiModal tr { background-color: #505050; }
        #shMiModal .progress { margin-bottom: 0px; }
        #shMiModal td { padding: 2px; }
        #shMiModal .shMiMessage { width: 21ch; font: 11pt monospace; }
        #shMiModal .btn-shMiMessageRemove { font: 11pt monospace; }
        #shMiModal .btn-shMiMessageAdd { font: 11pt monospace; }
        /* Handy: schwebender Knopf und Fenster in voller Breite. Schrift 16px, sonst zoomt das iPhone beim Tippen hinein. */
        #shMiOpenModal { touch-action: manipulation; }
        #shMiOpenModal.shMiFloat { position: fixed; right: 12px; z-index: 1020; margin: 0; min-height: 48px; padding: 12px 18px;
            border-radius: 24px; font-size: 16px; line-height: 24px; font-weight: bold; box-shadow: 0 2px 8px rgba(0,0,0,.45); }
        #shMiOpenModal:not(.shMiFloat) .shMiLabel { display: none; }
        @media (max-width: 767px) {
            #shMiModal.modal { padding-top: 0; }
            #shMiModal .modal-dialog { width: auto !important; margin: 10px; }
            #shMiModal .modal-header h3 { margin: 0; }
            #shMiModal #shMiSettingsV2 { width: calc(100% - 20px) !important; }
            #shMiModal .form-control { width: 100% !important; min-width: 0; font-size: 16px; }
            #shMiModal .btn-shMiMessageRemove, #shMiModal .btn-shMiMessageAdd { min-width: 36px; padding: 8px 0; }
            #shMiModal input[type="checkbox"], #shMiModal input[type="radio"] { width: 22px; height: 22px; }
            #shMiModal .modal-footer { display: flex; gap: 10px; }
            #shMiModal .modal-footer .btn { flex: 1; min-height: 48px; margin: 0; }
        }
    `);

    // PC: Knopf in der Filterleiste der Einsatzliste.
    // Handy: Dort ist die Liste samt Filterleiste oft ausgeblendet. Der Knopf schwebt deshalb über der Fußleiste,
    // eine Zeile höher als der Knopf der Schnellanfahrt.
    const openBtn = $(`<a href="#"
        class="btn btn-default"
        id="shMiOpenModal"
        title="Einsätze teilen (MissionShare)"
        data-toggle="modal"
        data-target="#shMiModal">
        <span class="glyphicon glyphicon-forward"></span>&nbsp;<span class="shMiLabel">Teilen</span>
    </a>`)[0];
    function placeButton() {
        const filters = document.querySelector('.mission-participation-filters');
        // Fußleiste am Handy: im alten und im neuen Design (v2) des Spiels heißt sie verschieden
        const footerH = Math.max(0, ...['navbar-mobile-footer', 'design-v2-navbar-spacer']
            .map(id => document.getElementById(id)).filter(el => el && el.getClientRects().length).map(el => el.offsetHeight));
        const float = footerH > 0 || window.innerWidth < 768 || !filters || !filters.getClientRects().length;
        const home = float ? document.body : filters;
        if (openBtn.parentElement !== home) home.prepend(openBtn);
        openBtn.classList.toggle('shMiFloat', float);
        openBtn.classList.toggle('btn-xs', !float);
        openBtn.style.bottom = float ? `calc(${footerH + 72}px + env(safe-area-inset-bottom, 0px))` : '';
    }
    placeButton();
    ctx.on(window, 'resize', placeButton);
    ctx.interval(placeButton, 5000);          // falls das Spiel Leiste oder Fußleiste erst später aufbaut

    // Aufräumen beim Ausschalten
    ctx.onCleanup(() => {
        $("body").off(NS);
        if ($('#shMiModal').is(':visible')) {
            $('.modal-backdrop').remove();
            $('body').removeClass('modal-open');
        }
        $('#shMiModal').remove();
        $('#shMiOpenModal').remove();
    });

    var missions = new Array;
    const form = new FormData;

    (function () {
        const DEFAULT_SETTINGS = { credits: 0, messages: [{ c: true, m: '' }] };
        // migrate old settings
        try {
            if (localStorage.shMiSettings && !localStorage.shMiSettingsV2) {
                const old = JSON.parse(localStorage.shMiSettings);
                localStorage.setItem("shMiSettingsV2", JSON.stringify({ credits: old.credits, messages: [{ c: true, m: old.message || '' }] }));
                localStorage.removeItem('shMiSettings');
            }
        } catch (e) { ctx.warn('Alte Einstellungen nicht lesbar, werden ignoriert', e); }

        // Einstellungen lesen; beschädigte Daten führen nicht mehr zum Abbruch des Moduls
        let data;
        try { data = JSON.parse(localStorage.shMiSettingsV2 || 'null'); } catch (e) { data = null; }
        if (!data || typeof data !== 'object') data = { ...DEFAULT_SETTINGS };
        data.messages = (Array.isArray(data.messages) ? data.messages : [])
            .filter(m => m && typeof m === 'object').map(m => ({ c: !!m.c, m: String(m.m ?? '') }));
        if (!data.messages.length) data.messages = [{ c: true, m: '' }];
        if (!data.messages.some(m => m && m.c)) data.messages[0].c = true;   // genau eine Nachricht muss gewählt sein
        // Migration: früher gab es nur eine Untergrenze ("credits", effektiv mind. 2500) -> wird zum Bereich "ab"
        if (data.high === undefined) {
            data.high = Math.max(Number(data.credits) || 0, 2500);
            data.highEnabled = true;
            data.low = 0;
            data.lowEnabled = false;
        }
        $("#shMiLowEnabled").prop('checked', !!data.lowEnabled);
        $("#shMiLow").val(data.low);
        $("#shMiHighEnabled").prop('checked', !!data.highEnabled);
        $("#shMiHigh").val(data.high);
        data.messages.forEach(message => {
            addMessageRow(message.c, message.m);
        });
    })();

    // Modal initial
    $("body").on("shown.bs.modal" + NS, "#shMiModal", async function () {
        missions = await updateShareableMissions();
    });

    // credits input event handler
    $("body").on("change" + NS, "#shMiLow, #shMiHigh, #shMiLowEnabled, #shMiHighEnabled", function () {
        saveSettings();
    });

    // message input event handler
    $("body").on("change" + NS, ".shMiMessage", function () {
        saveSettings();
    });

    $("body").on("click" + NS, ".shMiMessageSelect", function () {
        saveSettings();
    });

    // message input resizing
    $("body").on("input" + NS, ".shMiMessage", function () {
        setInputWidth();
    });

    function setInputWidth() {
        const maxWidth = 128;
        const minWidth = 25;

        var maxCurrentWidth = 0;
        const inputs = document.querySelectorAll('.shMiMessage');

        inputs.forEach(input => {
            const width = input.value.length + 4;
            maxCurrentWidth = Math.max(maxCurrentWidth, width);
        });

        const clampedWidth = Math.min(Math.max(maxCurrentWidth, minWidth), maxWidth);

        inputs.forEach(input => {
            input.style.width = clampedWidth + 'ch';
        });
    }

    $("body").on("click" + NS, ".btn-shMiMessageAdd", function () {
        addMessageRow();
    });

    function addMessageRow(selected = false, text = "") {
        // Wert nicht ins HTML schreiben (Anführungszeichen im Text würden das Attribut abbrechen), sondern danach setzen
        $('.shMiAddRowRow').before(`
        <tr class="shMiMessageRow">
            <td></td>
            <td>
                <input class="shMiMessageSelect" type="radio" name="shMiReplySelect" ${(selected) ? 'checked="checked"' : ''}>
            </td>
            <td>
                <input class="shMiMessage form-control" title="Freilassen um keine Nachricht zu senden">
            </td>
            <td>
                <div class="btn btn-danger btn-xs btn-shMiMessageRemove">-</div>
            </td>
        </tr>
        `);
        $('.shMiMessageRow').last().find('.shMiMessage').val(text);

        $('.shMiMessageRow:first td:first')[0].innerHTML = `<strong>Nachricht:</strong>`;

        setInputWidth();
        saveSettings();

        if ($('.shMiMessageRow').length >= 10) {
            $('.btn-shMiMessageAdd').addClass('hidden');
        }
    }

    $("body").on("click" + NS, ".btn-shMiMessageRemove", function () {
        removeMessageRow(this);
    });

    function removeMessageRow(btnElement) {
        if ($('.shMiMessageRow').length > 1) {
            $(btnElement).closest('tr').remove();
        } else {
            // letzte Zeile bleibt stehen, nur der Text wird geleert
            $(btnElement).closest('tr').find('.shMiMessage').val('');
        }

        $('.shMiMessageRow:first td:first')[0].innerHTML = `<strong>Nachricht:</strong>`;

        if (!$('.shMiMessageSelect:checked').length) {
            $('.shMiMessageSelect:first').prop('checked', 'checked');
        }

        $('.btn-shMiMessageAdd').removeClass('hidden');

        setInputWidth();
        saveSettings();
    }

    // Share Button event handler
    $("body").on("click" + NS, "#shMiShare", async function () {
        if (this.hasAttribute('disabled')) return;   // läuft schon
        this.setAttribute('disabled', 'disabled');
        try {
            missions = await updateShareableMissions();
            ['#shMiPrgsInitialize', '#shMiPrgsShare', '#shMiPrgsMessage'].forEach(sel =>
                $(sel).attr("aria-valuemax", missions.length).css({ width: "0%" }).text("0 / " + missions.length.toLocaleString()));
            await shareMissions(missions);
        } catch (e) {
            ctx.error('Teilen fehlgeschlagen', e);
        } finally {
            // Knopf in jedem Fall wieder freigeben (früher blieb er nach einem Fehler dauerhaft gesperrt)
            $('#shMiShare').removeAttr('disabled');
        }
    });

    // Settings
    function saveSettings() {
        const dataArray = [];
        document.querySelectorAll('.shMiMessageRow').forEach(row => {
            const isSelected = row.querySelector('.shMiMessageSelect').checked;
            const message = row.querySelector('.shMiMessage').value;

            dataArray.push({
                c: isSelected,
                m: message
            });
        });

        const settings = JSON.stringify({
            lowEnabled: $("#shMiLowEnabled").prop('checked'),
            low: $("#shMiLow").val(),
            highEnabled: $("#shMiHighEnabled").prop('checked'),
            high: $("#shMiHigh").val(),
            messages: dataArray
        });
        // Voller Speicher darf das Modul nicht beenden
        try { localStorage.setItem("shMiSettingsV2", settings); } catch (e) { console.warn('[LSS-Toolbox] MissionShare: Einstellungen nicht speicherbar:', e); }
    }

    // Liste der geplanten Einsätze (Sicherheitswachen) im Spiel
    const PLANNED_LIST = '#mission_list_sicherheitswache';

    function parseSortable(el) {
        const raw = $(el).attr("data-sortable-by");
        if (!raw) return null;
        try {
            return JSON.parse(raw);
        } catch (e) {
            try { return JSON.parse(raw.replace(/&quot;/g, '"')); } catch { return null; }
        }
    }

    const shareableIn = list => Array.from($(list + ' div.panel-default:not(.panel-success,.mission_panel_green)').parent());

    // Geplante Einsätze werden immer mit freigegeben, Credit- und Namensfilter gelten hier nicht
    const plannedMissions = () => shareableIn(PLANNED_LIST);

    // Mission selection
    async function updateShareableMissions() {
        const normal = normalMissions();
        const seen = new Set(normal.map(el => el.id));
        return normal.concat(plannedMissions().filter(el => !seen.has(el.id)));
    }

    function normalMissions() {
        return shareableIn('#mission_list').filter(el => {
            const parsed = parseSortable(el);
            if (!parsed) return false;

            // Filter Credits
            // Zwei Bereiche, beide einschließlich, einzeln aktivierbar; ein Einsatz wird geteilt,
            // wenn er in mindestens einem aktiven Bereich liegt. Ohne aktiven Bereich wird nichts geteilt.
            const credits = parsed.average_credits == null ? NaN : Number(parsed.average_credits);
            const lowOn  = $('#shMiLowEnabled').prop('checked')  && $('#shMiLow').val()  !== '';
            const highOn = $('#shMiHighEnabled').prop('checked') && $('#shMiHigh').val() !== '';
            const creditsOk = Number.isFinite(credits) && (
                (lowOn  && credits <= Number($('#shMiLow').val())) ||
                (highOn && credits >= Number($('#shMiHigh').val()))
            );

            // Filter Einsatznamen
            let missionOk = true;
            if (filterByMission) {
                missionOk = !allowedNorm.length || allowedNorm.includes(normName(parsed.caption));
            }

            return creditsOk && missionOk;
        });
    }

    // Mission Share
    // Pause zwischen den einzelnen Freigaben (in Millisekunden)
    // ★ ANPASSBAR: darf größer werden, nicht kleiner.
    const SHARE_DELAY_MS = 500;
    const sleep = ms => new Promise(r => setTimeout(r, ms));

    // Mission Share – nacheinander, mit Pause
    async function shareMissions(missions) {
        const total = missions.length;
        if (!total) return;
        // Ohne gewählte Nachricht: keine Rückmeldung senden (früher Absturz an dieser Stelle)
        const msgInput = $('.shMiMessageRow:has(.shMiMessageSelect:checked) .shMiMessage')[0];
        const msgText = msgInput && msgInput.value.trim() !== '' ? msgInput.value : '';

        form.set('utf8', '\u2713');
        form.set('authenticity_token', $('meta[name="csrf-token"]').attr('content'));
        form.set('mission_reply[alliance_chat]', '0');
        form.set('mission_reply[content]', msgText);
        form.set('button', '');

        // Geplante Einsätze sind zeitlich begrenzt und bekommen keine Rückmeldung. Vorab merken, weil das Spiel die Liste neu aufbauen kann.
        const planned = new Set(missions.filter(m => $(m).closest(PLANNED_LIST).length));
        const msgTotal = total - planned.size;

        const setPrg = (sel, n, max = total) => $(sel)
            .attr({ 'aria-valuenow': n, 'aria-valuemax': max })
            .css({ width: (max ? Math.round(n / max * 100) : 0) + '%' })
            .text(n + ' / ' + max.toLocaleString());
        setPrg('#shMiPrgsMessage', 0, msgTotal);

        let nInit = 0, nShare = 0, nMsg = 0;

        for (let i = 0; i < total; i++) {
            // Modul wurde zwischendurch ausgeschaltet oder Dialog entfernt -> abbrechen
            if (!document.getElementById('shMiModal')) break;

            const m = missions[i];
            const missionId = String(m.id || '').replace(/^mission_/, '');
            setPrg('#shMiPrgsInitialize', ++nInit);
            if (!/^\d+$/.test(missionId)) { ctx.warn('Unbekannte Einsatz-ID', m.id); continue; }

            try {
                await $.get('/missions/' + missionId + '/alliance');
                setPrg('#shMiPrgsShare', ++nShare);

                if (!planned.has(m)) {
                    if (msgText !== '') {
                        form.set('mission_reply[mission_id]', missionId);
                        const res = await ctx.http.request('/mission_replies', {
                            method: 'POST',
                            credentials: 'same-origin',
                            body: new URLSearchParams(form),
                        });
                        if (!res.ok) throw new Error('Rückmeldung HTTP ' + res.status);
                    }
                    setPrg('#shMiPrgsMessage', ++nMsg, msgTotal);
                }
            } catch (e) {
                ctx.warn('Freigabe fehlgeschlagen für', m.id, e);
            }

            // Pause vor dem nächsten Einsatz (nach dem letzten nicht nötig)
            if (i < total - 1) await sleep(SHARE_DELAY_MS);
        }
    }
        },
    });

    // ======================================================================
    // MODUL 5: Massenausbau (Erweiterungen bauen / einsatzbereit setzen)
    // ======================================================================
    // KURZ ERKLÄRT
    //   Was es tut:   Baut Erweiterungen für viele Wachen und setzt sie einsatzbereit.
    //   Wann es lädt: Nur nach dem Öffnen und Klicken im eigenen Fenster. Scan-Ergebnisse werden 15 Minuten gemerkt.
    //   Braucht:      Gebäudeliste.
    //   Anpassbar:    CACHE_TTL (Suche nach "★ ANPASSBAR")
    register({
        id: 'massenausbau',
        name: 'Massenausbau',
        description: 'Erweiterungen leitstellenübergreifend bauen (Credits) und einsatzbereit setzen, mit Leitstellenfilter.',
        where: 'Spielmenü (unter „Notizen“)',
        match: loc => window.top === window,

        init(ctx) {
    let alive = true;
    let menuObserver = null;
    let menuTimer = null;
    let fallbackTimer = null;
    let modal = null;
    let opener = null;
    let scanning = false;
    let scanAbort = false;

    // Auslöser (nur als Fallback sichtbar, wenn kein Menüeintrag gefunden wird)
    const btn = document.createElement('button');
    btn.id = 'mx-open-btn';

    function cleanClass(c) {
        return (c || '').split(/\s+/).filter(function (x) {
            return x && x.indexOf('lightbox') === -1;
        }).join(' ');
    }

    // quick = nur nach der Adresse suchen, statt den Text jedes Links der Seite zu prüfen
    function findNotesLinks(quick) {
        const res = [];
        const links = document.querySelectorAll(quick ? 'a[href^="/note"]' : 'a');
        for (let i = 0; i < links.length; i++) {
            const x = links[i];
            if (x.closest('.mx-menu-entry') || x.closest('#lsstb-overlay')) continue;
            const h = x.getAttribute('href') || '';
            const t = (x.textContent || '').replace(/\s+/g, ' ').trim();
            if (/^\/notes?(\/|\?|$)/.test(h) || /^Notizen?$/i.test(t)) res.push(x);
        }
        return res;
    }

    function openMx(e) {
        e.preventDefault();
        e.stopPropagation();
        btn.click();
    }

    let lastMenuScan = 0;
    function addMenuEntry() {
        if (!alive) return false;
        // Ohne Eintrag werden alle Links der Seite geprüft, höchstens 1x pro Sekunde. Mit Eintrag reicht alle 5 s die schnelle Suche,
        // falls noch ein zweites Menü (Handy) dazukommt.
        const hasEntry = document.querySelector('.mx-menu-entry') !== null;
        if (Date.now() - lastMenuScan < (hasEntry ? 5000 : 1000)) return hasEntry;
        lastMenuScan = Date.now();
        findNotesLinks(hasEntry).forEach(function (notes) {
            const li = notes.closest('li');
            const anchor = li || notes;
            const parent = anchor.parentNode;
            // Schon ein Eintrag in diesem Menü? (der Toolbox-Eintrag kann direkt hinter "Notizen" stehen)
            if (parent.querySelector(':scope > .mx-menu-entry')) return;

            let entry;
            if (li) {
                entry = document.createElement('li');
                entry.className = cleanClass(li.className) + ' mx-menu-entry';
                entry.setAttribute('role', 'presentation');
                const a = document.createElement('a');
                a.href = '#';
                a.className = cleanClass(notes.className);
                a.textContent = '🏗 Massenausbau';
                a.onclick = openMx;
                entry.appendChild(a);
            } else {
                entry = document.createElement('a');
                entry.href = '#';
                entry.className = cleanClass(notes.className) + ' mx-menu-entry';
                entry.textContent = '🏗 Massenausbau';
                entry.onclick = openMx;
            }
            parent.insertBefore(entry, anchor.nextSibling);
        });
        return document.querySelector('.mx-menu-entry') !== null;
    }

    // Reste einer eventuell noch laufenden Einzel-Version entfernen
    document.querySelectorAll('#mx-open-btn, #mx-modal, .mx-menu-entry').forEach(n => n.remove());

    addMenuEntry();
    let pending = false;
    menuObserver = new MutationObserver(function () {
        if (pending) return;
        pending = true;
        menuTimer = setTimeout(function () { pending = false; addMenuEntry(); }, 300);
    });
    menuObserver.observe(document.body, { childList: true, subtree: true });

    // Fallback: nur auf der Hauptseite, nur wenn kein Menüeintrag gefunden wurde
    fallbackTimer = setTimeout(function () {
        if (!alive) return;
        if (document.querySelector('.mx-menu-entry')) return;
        if (location.pathname !== '/') return;
        btn.textContent = '🏗 Massenausbau';
        btn.style.cssText = 'position:fixed;right:10px;bottom:80px;z-index:2147483647;padding:10px 14px;' +
            'background:#337ab7;color:#fff;border:0;border-radius:6px;font-size:16px;' +
            'box-shadow:0 2px 8px rgba(0,0,0,.5);';
        document.body.appendChild(btn);
        ctx.log('Notizen-Link nicht gefunden, Fallback-Button aktiv');
    }, 12000);

    // Aufräumen beim Ausschalten
    ctx.onCleanup(() => {
        alive = false;
        scanAbort = true;
        if (menuObserver) menuObserver.disconnect();
        clearTimeout(menuTimer);
        clearTimeout(fallbackTimer);
        document.querySelectorAll('.mx-menu-entry').forEach(n => n.remove());
        btn.remove();
        if (modal) modal.remove();
    });

    let initError = null;
    try {
        setup();
    } catch (e) {
        initError = e;
        ctx.error('Initialisierungsfehler', e);
    }

    btn.onclick = function () {
        if (initError) { alert('Massenausbau-Fehler: ' + initError); return; }
        if (opener) opener();
    };

    function setup() {
        const TYPE_NAMES = {
            0: 'Feuerwache', 1: 'Feuerwehrschule', 2: 'Rettungswache', 3: 'Rettungsschule',
            4: 'Krankenhaus', 5: 'Rettungshubschrauber-Station', 6: 'Polizeiwache',
            7: 'Leitstelle', 8: 'Polizeischule', 9: 'THW', 10: 'THW Bundesschule',
            11: 'Bereitschaftspolizei', 12: 'SEG', 13: 'Polizeihubschrauber-Station',
            14: 'Bereitstellungsraum', 15: 'Wasserrettung', 17: 'Polizei-Sondereinheit',
            18: 'Feuerwache (Kleinwache)', 19: 'Polizeiwache (Kleinwache)',
            20: 'Rettungswache (Kleinwache)'
        };
        const typeName = t => TYPE_NAMES[t] || ('Typ ' + t);
        const sleep = ms => new Promise(r => setTimeout(r, ms));
        const csrf = () => { const m = document.querySelector('meta[name="csrf-token"]'); return m ? m.content : ''; };
        const fmt = n => Number(n).toLocaleString('de-DE');
        const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
        const firstNum = function () {
            for (let i = 0; i < arguments.length; i++) {
                const v = arguments[i];
                if (typeof v === 'number' && !isNaN(v)) return v;
            }
            return null;
        };

        // ---------- Einstellungen für den Scan ----------
        const CONCURRENCY = 3;                 // gleichzeitige Requests (zusätzlich drosselt die Warteschlange des Kerns)
        // ★ ANPASSBAR: wie lange der Scan gemerkt wird. Die 15 sind Minuten.
        const CACHE_TTL = 15 * 60 * 1000;      // Scan-Ergebnisse 15 Minuten wiederverwenden
        const CACHE_KEY = 'mx-scan-cache-v2';

        let buildings = [];
        let scanned = [];                      // [{b, links, acts}]
        let scannedLs = {};
        let lsList = [];
        let credits = null;
        let mode = 'build';                    // 'build' | 'activate'
        let busy = false;                      // true: Bauen/Einsatzbereit-Setzen läuft (sperrt Knöpfe gegen Doppelstart)
        let scanPartial = false;               // true: Scan nur für "Einsatzbereit" (API-Vorfilter), Bauen-Liste wäre unvollständig

        // ---------- Cache ----------
        let cache = {};
        try {
            cache = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
            const now = Date.now();
            Object.keys(cache).forEach(function (k) {
                if (!cache[k] || !cache[k].links || !cache[k].acts || now - cache[k].t > CACHE_TTL) delete cache[k];
            });
        } catch (e) { cache = {}; }
        function saveCache() {
            try { localStorage.setItem(CACHE_KEY, JSON.stringify(cache)); } catch (e) { /* voll/gesperrt: egal */ }
        }
        // JSON macht aus NaN ein null -> wieder zu NaN, sonst würde ein unbekannter Preis als 0 gelten
        function normLink(l) {
            return {
                extId: l.extId,
                name: l.name,
                cost: (l.cost === null || l.cost === undefined) ? NaN : l.cost,
                href: l.href
            };
        }

        // ---------- Parallel-Ausführung mit Limit ----------
        async function runPool(items, limit, worker) {
            let idx = 0;
            const runners = [];
            for (let k = 0; k < limit; k++) {
                runners.push((async function () {
                    while (idx < items.length && !scanAbort) {
                        const my = idx++;
                        await worker(items[my], my);
                    }
                })());
            }
            await Promise.all(runners);
        }

        function lsKey(b) {
            if (b.leitstelle_building_id !== null && b.leitstelle_building_id !== undefined) return String(b.leitstelle_building_id);
            if (b.building_type === 7) return String(b.id);
            return 'none';
        }

        // ---------- Fenster ----------
        modal = document.createElement('div');
        modal.id = 'mx-modal';
        modal.style.cssText = 'display:none;position:fixed;top:5%;left:50%;transform:translateX(-50%);' +
            'width:700px;max-width:95vw;max-height:88vh;overflow:auto;background:#fff;color:#000;' +
            'border:2px solid #444;border-radius:6px;padding:15px;z-index:2147483647;box-shadow:0 0 25px #000;';
        modal.innerHTML =
            '<div style="display:flex;justify-content:space-between;align-items:center">' +
            '<h4 style="margin:0">Erweiterungen leitstellenübergreifend</h4>' +
            '<button id="mx-close" class="btn btn-default btn-xs">✕</button></div><hr>' +
            '<div style="margin-bottom:8px">' +
            '<label style="font-weight:normal;margin-right:14px"><input type="radio" name="mx-mode" value="build" checked> Bauen (Credits)</label>' +
            '<label style="font-weight:normal"><input type="radio" name="mx-mode" value="activate"> Einsatzbereit setzen</label></div>' +
            '<div id="mx-status">Lade Gebäude…</div>' +
            '<div style="margin:10px 0;padding:8px;border:1px solid #ccc;border-radius:4px">' +
            '<b>Leitstellen</b> ' +
            '<button id="mx-ls-all" class="btn btn-default btn-xs">Alle</button> ' +
            '<button id="mx-ls-none" class="btn btn-default btn-xs">Keine</button>' +
            '<div id="mx-ls" style="max-height:160px;overflow:auto;margin-top:6px"></div></div>' +
            '<div style="margin:10px 0">' +
            '<select id="mx-type" class="form-control" style="display:inline-block;width:auto" disabled></select> ' +
            '<button id="mx-scan" class="btn btn-info btn-sm" disabled>Erweiterungen suchen</button> ' +
            '<label style="font-weight:normal;margin-left:8px"><input type="checkbox" id="mx-fresh"> Cache ignorieren</label> ' +
            '<label style="font-weight:normal;margin-left:8px" title="Sonst werden beim Einsatzbereit-Setzen nur Gebäude gescannt, bei denen die API nicht einsatzbereite Erweiterungen meldet"><input type="checkbox" id="mx-full"> alle Gebäudeseiten scannen (ohne API-Vorfilter)</label></div>' +
            '<div id="mx-hint" style="color:#b94a00;margin-bottom:6px"></div>' +
            '<div id="mx-list"></div>' +
            '<div id="mx-actions" style="display:none;margin-top:10px">' +
            '<div id="mx-summary" style="padding:8px;border:1px solid #ccc;border-radius:4px;margin-bottom:8px"></div>' +
            '<button id="mx-refresh" class="btn btn-default btn-sm">Credits aktualisieren</button> ' +
            '<button id="mx-build" class="btn btn-success" disabled>Ausgewählte bauen</button>' +
            '<button id="mx-act" class="btn btn-success" disabled style="display:none">Ausgewählte einsatzbereit setzen</button></div>' +
            '<pre id="mx-log" style="max-height:200px;overflow:auto;margin-top:10px;display:none"></pre>';
        document.body.appendChild(modal);

        const $ = id => modal.querySelector('#' + id);
        const log = msg => {
            const l = $('mx-log');
            l.style.display = 'block';
            l.textContent += msg + '\n';
            l.scrollTop = l.scrollHeight;
        };

        opener = async function () {
            modal.style.display = 'block';
            if (!buildings.length) {
                try { await loadBuildings(); }
                catch (e) { $('mx-status').textContent = 'Fehler beim Laden: ' + e; }
            }
        };
        $('mx-close').onclick = () => { modal.style.display = 'none'; };

        // ---------- Modus ----------
        modal.querySelectorAll('input[name="mx-mode"]').forEach(function (r) {
            r.onchange = async function () {
                mode = r.value;
                if (mode === 'build' && scanned.length && scanPartial) {
                    scanned = [];
                    scannedLs = {};
                    $('mx-list').innerHTML = '';
                    $('mx-actions').style.display = 'none';
                    $('mx-hint').textContent = 'Der letzte Scan galt nur dem Einsatzbereit-Setzen (API-Vorfilter). Für „Bauen“ bitte neu scannen.';
                    return;
                }
                if (scanned.length) renderList();
                if (mode === 'build' && scanned.length && credits === null) await refreshCredits();
            };
        });

        // ---------- Leitstellenfilter ----------
        function selectedLsKeys() {
            return Array.prototype.map.call(modal.querySelectorAll('.mx-ls:checked'), c => c.value);
        }

        function renderLs() {
            $('mx-ls').innerHTML = lsList.map(ls =>
                '<div><label style="font-weight:normal"><input type="checkbox" class="mx-ls" value="' + ls.key + '" checked> ' +
                esc(ls.name) + ' <small>(' + ls.count + ' Gebäude)</small></label></div>'
            ).join('');
            modal.querySelectorAll('.mx-ls').forEach(c => { c.onchange = onLsChange; });
        }

        function onLsChange() {
            rebuildTypeOptions();
            if (scanned.length) renderList();
            updateHint();
        }

        function updateHint() {
            if (!scanned.length) { $('mx-hint').textContent = ''; return; }
            const missing = selectedLsKeys().filter(k => !scannedLs[k]);
            $('mx-hint').textContent = missing.length
                ? '⚠ ' + missing.length + ' gewählte Leitstelle(n) wurden noch nicht gescannt – bitte „Erweiterungen suchen“ erneut klicken.'
                : '';
        }

        $('mx-ls-all').onclick = () => {
            modal.querySelectorAll('.mx-ls').forEach(c => { c.checked = true; });
            onLsChange();
        };
        $('mx-ls-none').onclick = () => {
            modal.querySelectorAll('.mx-ls').forEach(c => { c.checked = false; });
            onLsChange();
        };

        function rebuildTypeOptions() {
            const keys = selectedLsKeys();
            const counts = {};
            buildings.forEach(b => {
                if (keys.indexOf(lsKey(b)) === -1) return;
                counts[b.building_type] = (counts[b.building_type] || 0) + 1;
            });
            const sel = $('mx-type');
            const prev = sel.value;
            sel.innerHTML = Object.keys(counts).map(Number).sort((a, b) => a - b)
                .map(t => '<option value="' + t + '">' + typeName(t) + ' (' + counts[t] + ')</option>').join('');
            if (prev && counts[prev]) sel.value = prev;
            sel.disabled = !Object.keys(counts).length;
            $('mx-scan').disabled = sel.disabled;
        }

        // ---------- Credits ----------
        async function fetchCredits() {
            const urls = ['/api/credits', '/api/userinfo'];
            for (const url of urls) {
                try {
                    const j = await ctx.http.json(url);
                    const v = firstNum(j.credits_user_current, j.user_credits, j.credits_user, j.credits);
                    if (v !== null) return v;
                } catch (e) { /* nächste Quelle */ }
            }
            return null;
        }

        async function refreshCredits() {
            credits = await fetchCredits();
            if (credits === null) {
                const input = prompt('Credits konnten nicht automatisch gelesen werden.\nBitte aktuellen Credit-Stand eingeben:');
                const n = parseInt((input || '').replace(/[^\d]/g, ''), 10);
                credits = isNaN(n) ? null : n;
            }
            updateSummary();
        }

        function parseCost(rowText, linkText) {
            const m = (rowText || '').match(/([\d.,]+)\s*Credits/i) || (linkText || '').match(/([\d.,]+)/);
            if (!m) return NaN;
            const n = parseInt(m[1].replace(/[^\d]/g, ''), 10);
            return isNaN(n) ? NaN : n;
        }

        // ---------- Gebäude laden ----------
        async function loadBuildings() {
            $('mx-status').textContent = 'Lade alle Gebäude…';
            buildings = await ctx.api.buildings();

            const names = {};
            buildings.forEach(b => { if (b.building_type === 7) names[String(b.id)] = b.caption; });
            const cnt = {};
            buildings.forEach(b => { const k = lsKey(b); cnt[k] = (cnt[k] || 0) + 1; });
            lsList = Object.keys(cnt).map(k => ({
                key: k,
                name: k === 'none' ? 'Ohne Zuordnung' : (names[k] || ('Leitstelle ' + k)),
                count: cnt[k]
            })).sort((a, b) => a.name.localeCompare(b.name));

            renderLs();
            rebuildTypeOptions();
            $('mx-status').textContent = buildings.length + ' Gebäude aus ' + lsList.length + ' Leitstellen-Gruppen geladen.';
        }

        // ---------- Gebäudeseite auswerten ----------
        function rowOf(a) {
            return a.closest('tr') || a.closest('.row') || (a.parentNode ? a.parentNode.parentNode : null);
        }
        function rowTitle(row, fallback) {
            if (!row) return fallback;
            const bold = row.querySelector('b, strong');
            const src = bold || row.querySelector('td') || row;
            const t = (src.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 120);
            return t || fallback;
        }

        function parsePage(html, b) {
            const doc = new DOMParser().parseFromString(html, 'text/html');
            const links = [];
            const acts = [];
            const seen = {};

            // Baubare Erweiterungen (Credits)
            doc.querySelectorAll('a[href*="/credits"]').forEach(function (a) {
                const href = a.getAttribute('href') || '';
                if (href.indexOf('/buildings/' + b.id + '/') === -1) return;
                const m = href.match(/\/buildings\/\d+\/(?:extension|expand_do|specialization)[^?]*\/credits\/?([^?\s]*)/);
                if (!m) { log('Unbekanntes Credit-Link-Format: ' + href); return; }
                const extId = m[1] || href;
                if (seen[extId]) return;
                seen[extId] = true;
                const row = a.closest('tr');
                const firstTd = row ? row.querySelector('td') : null;
                const name = firstTd ? firstTd.textContent.trim().replace(/\s+/g, ' ') : ('Erweiterung ' + extId);
                const linkText = a.textContent.trim().replace(/\s+/g, ' ');
                const rowText = row ? row.textContent.replace(/\s+/g, ' ') : '';
                links.push({ extId: extId, name: name, cost: parseCost(rowText, linkText), href: href });
            });

            // Fertige, aber nicht einsatzbereite Erweiterungen:
            // Knopf mit exakt dem Text "Einsatzbereit" in einer Zeile mit "Nicht einsatzbereit"
            const seenAct = {};
            doc.querySelectorAll('a').forEach(function (a) {
                const t = (a.textContent || '').replace(/\s+/g, ' ').trim();
                if (!/^einsatzbereit$/i.test(t)) return;
                const href = a.getAttribute('href') || '';
                if (!href || href === '#' || href.indexOf('javascript:') === 0) return;
                const row = rowOf(a);
                if (!row || !/nicht einsatzbereit/i.test(row.textContent || '')) return;
                if (seenAct[href]) return;
                seenAct[href] = true;
                acts.push({
                    name: rowTitle(row, 'Erweiterung'),
                    href: href,
                    method: (a.getAttribute('data-method') || 'get').toLowerCase()
                });
            });
            if (!acts.length && /nicht einsatzbereit/i.test(doc.body ? doc.body.textContent : '')) {
                log('Hinweis ' + b.caption + ': „Nicht einsatzbereit“ gefunden, aber kein Einsatzbereit-Link (evtl. ein Formular-Knopf).');
            }
            return { links: links, acts: acts };
        }

        // ---------- Scan (parallel, mit Cache und Abbruch) ----------
        $('mx-scan').onclick = async function () {
            if (scanning) {
                scanAbort = true;
                $('mx-scan').textContent = 'Breche ab…';
                return;
            }
            const type = Number($('mx-type').value);
            const keys = selectedLsKeys();
            let targets = buildings.filter(b => b.building_type === type && keys.indexOf(lsKey(b)) !== -1);
            if (!targets.length) { alert('Keine Gebäude für diese Auswahl.'); return; }
            const fresh = $('mx-fresh').checked;

            scanning = true;
            // Moduswechsel während des Scans ergäbe eine unvollständige Bauen-Liste
            modal.querySelectorAll('input[name="mx-mode"]').forEach(r => { r.disabled = true; });
            scanAbort = false;
            scanned = [];
            scannedLs = {};
            $('mx-list').innerHTML = '';
            $('mx-hint').textContent = '';
            $('mx-actions').style.display = 'none';
            $('mx-scan').textContent = 'Abbrechen';
            $('mx-type').disabled = true;

            // Beim Einsatzbereit-Setzen genügt die API, um die Gebäude zu finden, die etwas zu tun haben:
            // Erweiterungen mit available && !enabled. Nur diese Gebäudeseiten werden danach noch geladen (für den Link).
            let useFilter = false;
            const needsAct = b => Array.isArray(b.extensions) && b.extensions.some(e => e && e.available && !e.enabled);
            if (mode === 'activate' && !$('mx-full').checked) {
                $('mx-status').textContent = 'Lade aktuellen Gebäudestand…';
                try {
                    buildings = await ctx.api.buildings({ force: true });
                    targets = buildings.filter(b => b.building_type === type && keys.indexOf(lsKey(b)) !== -1);
                    if (buildings.some(b => Array.isArray(b.extensions))) {
                        useFilter = true;
                        const need = targets.filter(needsAct);
                        const sample = need[0] && need[0].extensions.find(e => e && e.available && !e.enabled);
                        log('API-Vorfilter: ' + need.length + ' von ' + targets.length + ' Gebäuden mit nicht einsatzbereiten Erweiterungen.' +
                            (sample ? ' Beispiel: ' + JSON.stringify(sample) : ''));
                    } else {
                        log('Die API liefert keine Erweiterungsdaten (extensions) – es werden alle Gebäudeseiten gescannt.');
                    }
                } catch (e) {
                    log('API-Vorfilter nicht möglich, alle Gebäudeseiten werden gescannt: ' + e);
                }
            }
            scanPartial = useFilter;

            const results = {};
            let done = 0, cached = 0, errors = 0, skipped = 0;
            const t0 = Date.now();

            await runPool(targets, CONCURRENCY, async function (b) {
                const entry = cache[b.id];
                if (useFilter && !needsAct(b)) {
                    results[b.id] = { links: [], acts: [] };      // laut API nichts zu tun; bewusst nicht im Seiten-Cache gespeichert
                    skipped++;
                } else if (!fresh && entry && Date.now() - entry.t < CACHE_TTL && !(useFilter && !entry.acts.length)) {
                    results[b.id] = { links: entry.links.map(normLink), acts: entry.acts };
                    cached++;
                } else {
                    try {
                        const res = await ctx.http.request('/buildings/' + b.id, { credentials: 'same-origin' });
                        if (!res.ok) throw new Error('HTTP ' + res.status);
                        const parsed = parsePage(await res.text(), b);
                        results[b.id] = parsed;
                        cache[b.id] = { t: Date.now(), links: parsed.links, acts: parsed.acts };
                    } catch (e) {
                        errors++;
                        log('Fehler beim Scan von ' + b.caption + ': ' + e);
                    }
                    await sleep(60);
                }
                done++;
                $('mx-status').textContent = 'Scanne ' + done + '/' + targets.length +
                    (cached ? ' (' + cached + ' aus Cache)' : '') + '…';
            });

            saveCache();
            targets.forEach(function (b) {
                if (results[b.id]) scanned.push({ b: b, links: results[b.id].links, acts: results[b.id].acts });
            });
            const aborted = scanAbort;
            if (!aborted) keys.forEach(function (k) { scannedLs[k] = true; });

            scanning = false;
            modal.querySelectorAll('input[name="mx-mode"]').forEach(r => { r.disabled = false; });
            scanAbort = false;
            $('mx-scan').textContent = 'Erweiterungen suchen';
            rebuildTypeOptions();

            const secs = Math.round((Date.now() - t0) / 1000);
            if (aborted && !scanned.length) {
                $('mx-status').textContent = 'Scan abgebrochen.';
                return;
            }
            $('mx-status').textContent = (aborted ? 'Scan abgebrochen: ' : 'Scan fertig: ') + scanned.length +
                ' Gebäude in ' + secs + ' s (' + (skipped ? skipped + ' per API übersprungen, ' : '') + cached + ' aus Cache' + (errors ? ', ' + errors + ' Fehler' : '') + ').';
            renderList();
            updateHint();
            if (mode === 'build') await refreshCredits();
        };

        function activeScanned() {
            const keys = selectedLsKeys();
            return scanned.filter(s => keys.indexOf(lsKey(s.b)) !== -1);
        }

        function computeExtMap() {
            const map = {};
            activeScanned().forEach(s => s.links.forEach(l => {
                if (!map[l.extId]) map[l.extId] = Object.assign({}, l, { count: 0 });
                map[l.extId].count++;
            }));
            return map;
        }

        // Inaktive Erweiterungen werden über den Namen gruppiert (die IDs sind pro Gebäude verschieden)
        function computeActMap() {
            const map = {};
            activeScanned().forEach(s => s.acts.forEach(a => {
                if (!map[a.name]) map[a.name] = { name: a.name, count: 0 };
                map[a.name].count++;
            }));
            return map;
        }

        function renderList() {
            const checkedBefore = Array.prototype.map.call(modal.querySelectorAll('.mx-ext:checked'), c => c.value);
            let html = '';

            if (mode === 'build') {
                const items = Object.entries(computeExtMap()).sort((a, b) => a[1].name.localeCompare(b[1].name));
                if (!items.length) {
                    $('mx-list').innerHTML = '<i>Keine mit Credits baubaren Erweiterungen für diese Auswahl gefunden (evtl. alles gebaut).</i>';
                    $('mx-actions').style.display = 'none';
                    return;
                }
                html = items.map(([k, v]) => {
                    const price = isNaN(v.cost) ? '<span style="color:red">Preis unbekannt</span>' : fmt(v.cost) + ' Credits';
                    const extra = isNaN(v.cost) ? '' : ', gesamt ' + fmt(v.cost * v.count) + ' Credits';
                    const chk = checkedBefore.indexOf(k) !== -1 ? ' checked' : '';
                    return '<div><label><input type="checkbox" class="mx-ext" value="' + esc(k) + '"' + chk + '> ' +
                        '<b>' + esc(v.name) + '</b> – ' + price +
                        ' <small>(fehlt in ' + v.count + ' Gebäuden' + extra + ')</small></label></div>';
                }).join('');
            } else {
                const items = Object.values(computeActMap()).sort((a, b) => a.name.localeCompare(b.name));
                if (!items.length) {
                    $('mx-list').innerHTML = '<i>Keine Erweiterungen mit „Nicht einsatzbereit“ für diese Auswahl gefunden.</i>';
                    $('mx-actions').style.display = 'none';
                    return;
                }
                html = items.map(v => {
                    const key = encodeURIComponent(v.name);
                    const chk = checkedBefore.indexOf(key) !== -1 ? ' checked' : '';
                    return '<div><label><input type="checkbox" class="mx-ext" value="' + key + '"' + chk + '> ' +
                        '<b>' + esc(v.name) + '</b> <small>(nicht einsatzbereit in ' + v.count + ' Gebäuden)</small></label></div>';
                }).join('');
            }

            $('mx-list').innerHTML = html;
            modal.querySelectorAll('.mx-ext').forEach(c => { c.onchange = updateSummary; });
            $('mx-actions').style.display = 'block';
            updateSummary();
        }

        // ---------- Jobs & Summe ----------
        function selectedValues() {
            return Array.prototype.map.call(modal.querySelectorAll('.mx-ext:checked'), c => c.value);
        }

        function selectedJobs() {
            const ids = selectedValues();
            const jobs = [];
            activeScanned().forEach(s => s.links.forEach(l => {
                if (ids.indexOf(l.extId) !== -1) jobs.push({ b: s.b, l: l });
            }));
            return jobs;
        }

        function selectedActJobs() {
            const names = selectedValues().map(decodeURIComponent);
            const jobs = [];
            activeScanned().forEach(s => s.acts.forEach(a => {
                if (names.indexOf(a.name) !== -1) jobs.push({ b: s.b, a: a });
            }));
            return jobs;
        }

        function updateSummary() {
            const isBuild = mode === 'build';
            $('mx-refresh').style.display = isBuild ? '' : 'none';
            $('mx-build').style.display = isBuild ? '' : 'none';
            $('mx-act').style.display = isBuild ? 'none' : '';

            if (!isBuild) {
                const jobs = selectedActJobs();
                $('mx-summary').innerHTML = jobs.length
                    ? 'Einsatzbereit setzen: <b>' + jobs.length + '</b> Erweiterungen in <b>' + new Set(jobs.map(j => j.b.id)).size +
                      '</b> Gebäuden (<b>' + new Set(jobs.map(j => lsKey(j.b))).size + '</b> Leitstellen)'
                    : 'Nichts ausgewählt.';
                $('mx-act').disabled = !jobs.length || busy;
                return;
            }

            const jobs = selectedJobs();
            const unknown = jobs.some(j => isNaN(j.l.cost));
            const total = jobs.reduce((s, j) => s + (isNaN(j.l.cost) ? 0 : j.l.cost), 0);
            const buildingsCount = new Set(jobs.map(j => j.b.id)).size;
            const lsCount = new Set(jobs.map(j => lsKey(j.b))).size;
            const creditsTxt = credits === null ? '<span style="color:red">unbekannt</span>' : fmt(credits) + ' Credits';

            let state = '';
            let canBuild = false;
            if (!jobs.length) {
                state = 'Nichts ausgewählt.';
            } else if (unknown) {
                state = '<b style="color:red">⚠ Für mindestens eine Erweiterung ist der Preis unbekannt – Bauen gesperrt.</b>';
            } else if (credits === null) {
                state = '<b style="color:red">⚠ Credit-Stand unbekannt – Bauen gesperrt. „Credits aktualisieren“ klicken.</b>';
            } else if (total > credits) {
                state = '<b style="color:red">✖ Zu wenig Credits – es fehlen ' + fmt(total - credits) + ' Credits.</b>';
            } else {
                state = '<b style="color:green">✔ Ausreichend Credits – danach bleiben ' + fmt(credits - total) + ' übrig.</b>';
                canBuild = true;
            }

            $('mx-summary').innerHTML =
                'Ausbauten: <b>' + jobs.length + '</b> in <b>' + buildingsCount + '</b> Gebäuden (<b>' + lsCount + '</b> Leitstellen)<br>' +
                'Gesamtkosten: <b>' + fmt(total) + ' Credits</b><br>' +
                'Dein Guthaben: <b>' + creditsTxt + '</b><br>' + state;
            $('mx-build').disabled = !canBuild || busy;
        }

        $('mx-refresh').onclick = refreshCredits;

        // ---------- Bauen ----------
        const exclusive = run => async () => {
            if (busy || scanning) return;
            busy = true;
            $('mx-build').disabled = $('mx-act').disabled = $('mx-scan').disabled = true;
            try { await run(); }
            finally { busy = false; $('mx-scan').disabled = false; updateSummary(); }
        };
        $('mx-build').onclick = exclusive(async () => {
            await refreshCredits();
            const jobs = selectedJobs();
            if (!jobs.length) { alert('Nichts ausgewählt.'); return; }
            if (jobs.some(j => isNaN(j.l.cost)) || credits === null) { alert('Preis oder Credit-Stand unbekannt.'); return; }

            const total = jobs.reduce((s, j) => s + j.l.cost, 0);
            if (total > credits) { alert('Zu wenig Credits! Benötigt: ' + fmt(total) + ', vorhanden: ' + fmt(credits) + '.'); return; }
            if (!confirm(jobs.length + ' Ausbauten in ' + new Set(jobs.map(j => j.b.id)).size +
                ' Gebäuden (' + new Set(jobs.map(j => lsKey(j.b))).size + ' Leitstellen) für ' + fmt(total) + ' Credits starten?')) return;

            $('mx-build').disabled = true;
            let ok = 0, fail = 0, remaining = credits;
            const okJobs = [];
            for (let i = 0; i < jobs.length; i++) {
                if (!alive) break;   // Modul wurde ausgeschaltet
                const b = jobs[i].b;
                const l = jobs[i].l;
                if (l.cost > remaining) {
                    log('⏹ Abbruch: nicht genug Credits für ' + b.caption + ': ' + l.name);
                    fail += jobs.length - i;
                    break;
                }
                $('mx-status').textContent = 'Baue ' + (i + 1) + '/' + jobs.length + '…';
                try {
                    // POST wird nur bei HTTP 429 wiederholt (nicht bei 5xx), damit nichts doppelt gebaut wird
                    const res = await ctx.http.request(l.href, {
                        method: 'POST',
                        credentials: 'same-origin',
                        headers: { 'X-CSRF-Token': csrf(), 'X-Requested-With': 'XMLHttpRequest' }
                    }, { acts: true });
                    if (res.ok) {
                        ok++;
                        remaining -= l.cost;
                        okJobs.push(jobs[i]);
                        log('✔ ' + b.caption + ': ' + l.name + ' (' + fmt(l.cost) + ' Credits)');
                    } else {
                        fail++;
                        log('✖ ' + b.caption + ': ' + l.name + ' (HTTP ' + res.status + ')');
                    }
                } catch (e) {
                    fail++;
                    log('✖ ' + b.caption + ': ' + l.name + ' (' + e + ')');
                }
                await sleep(400);
            }

            // Gebaute Erweiterungen aus Liste und Cache entfernen
            okJobs.forEach(function (j) {
                delete cache[j.b.id];
                scanned.forEach(function (s) {
                    if (s.b.id === j.b.id) s.links = s.links.filter(function (x) { return x.extId !== j.l.extId; });
                });
            });
            if (okJobs.length) ctx.api.invalidate('buildings');
            saveCache();

            $('mx-status').textContent = 'Fertig: ' + ok + ' gestartet, ' + fail + ' fehlgeschlagen/übersprungen.';
            renderList();
            await refreshCredits();
        });

        // ---------- Einsatzbereit setzen ----------
        $('mx-act').onclick = exclusive(async () => {
            const jobs = selectedActJobs();
            if (!jobs.length) { alert('Nichts ausgewählt.'); return; }
            if (!confirm(jobs.length + ' Erweiterungen in ' + new Set(jobs.map(j => j.b.id)).size +
                ' Gebäuden (' + new Set(jobs.map(j => lsKey(j.b))).size + ' Leitstellen) auf „Einsatzbereit“ setzen?')) return;

            $('mx-act').disabled = true;
            let ok = 0, fail = 0;
            const okJobs = [];
            log('Methode/Link des ersten Auftrags: ' + jobs[0].a.method.toUpperCase() + ' ' + jobs[0].a.href);

            for (let i = 0; i < jobs.length; i++) {
                if (!alive) break;   // Modul wurde ausgeschaltet
                const b = jobs[i].b;
                const a = jobs[i].a;
                $('mx-status').textContent = 'Setze einsatzbereit ' + (i + 1) + '/' + jobs.length + '…';
                try {
                    const opts = {
                        credentials: 'same-origin',
                        headers: { 'X-CSRF-Token': csrf(), 'X-Requested-With': 'XMLHttpRequest' }
                    };
                    if (a.method !== 'get') opts.method = a.method.toUpperCase();
                    const res = await ctx.http.request(a.href, opts, { acts: true });
                    if (res.ok) {
                        ok++;
                        okJobs.push(jobs[i]);
                        log('✔ ' + b.caption + ': ' + a.name);
                    } else {
                        fail++;
                        log('✖ ' + b.caption + ': ' + a.name + ' (HTTP ' + res.status + ')');
                    }
                } catch (e) {
                    fail++;
                    log('✖ ' + b.caption + ': ' + a.name + ' (' + e + ')');
                }
                await sleep(300);
            }

            okJobs.forEach(function (j) {
                delete cache[j.b.id];
                scanned.forEach(function (s) {
                    if (s.b.id === j.b.id) s.acts = s.acts.filter(function (x) { return x.href !== j.a.href; });
                });
            });
            if (okJobs.length) ctx.api.invalidate('buildings');
            saveCache();

            $('mx-status').textContent = 'Fertig: ' + ok + ' einsatzbereit gesetzt, ' + fail + ' fehlgeschlagen.';
            renderList();
        });
    }
        },
    });

// ======================================================================
    // MODUL 6: Lehrgangszuweiser (Zusatzausbildung) – Neuaufbau
    // Nach [LSS] Schooling Assigner von BOS-Ernie, BSD-3-Clause, siehe LIZENZEN am Dateianfang.
    // - Auswahl per echtem click(), damit die Spiel-Handler (Kosten, freie
    //   Plätze) mitlaufen und das Formular die Personen sicher übernimmt.
    // - Freie Plätze kommen aus dem Spiel, nicht aus eigener Zählung.
    // - Diagnose-Log pro Wache (warum wurde wer übersprungen).
    // - Eigener Cleanup, keine fremden Spiel-Handler werden entfernt.
    // ======================================================================
    // KURZ ERKLÄRT
    //   Was es tut:   Wählt auf Schulseiten eine bestimmte Anzahl Leute je Wache für einen Lehrgang aus.
    //   Wann es lädt: Auf Schul- und Lehrgangsseiten.
    //   Braucht:      Personenauswahl des Spiels, Gebäudeliste.
    //   Anpassbar:    nichts im Code
    register({
        id: 'lehrgangszuweiser',
        name: 'Lehrgangszuweiser',
        description: 'Personal je Wache per Anzahl auswählen; Zusatzausbildung mit Basislehrgang.',
        where: 'Schulungsseiten (/buildings/… und /schoolings/…)',
        match: loc => /^\/(buildings|schoolings)\//.test(loc.pathname),

        init(ctx) {
            const $ = window.jQuery || window.$;
            const W = window;

            if (!$ || !Array.isArray(W.loadedBuildings)) {
                ctx.log('Schulungsfunktionen nicht verfügbar (jQuery/loadedBuildings fehlen).');
                return;
            }

            const OPTIONS_ID = 'schooling-assigner-options';
            const PREFIX_ID = 'schooling-assigner-';
            const COUNTER_PREFIX = 'personnel-selection-counter-';
            // Platzhalter, die das Spiel statt einer leeren Ausbildungszelle zeigen könnte.
            const PLACEHOLDER = /^(keine?|keine ausbildung|-+|–+|—+|\/)$/i;
            let built = false;

            // ---------------------------------------------------------------
            // Hilfsfunktionen
            // ---------------------------------------------------------------
            const norm = value => String(value || '')
                .replace(/\s+/g, ' ')
                .trim()
                .toLocaleLowerCase('de');

            // Dauer/Kosten/Klammern aus dem Label entfernen.
            // Schneidet erst bei Klammern oder bei Dauer/Kosten ab ("3 Tage", "100 Credits"),
            // damit Namen mit Ziffern wie "ELW 2" erhalten bleiben.
            const cleanName = value => String(value || '')
                .replace(/\s+/g, ' ')
                .trim()
                .split(/\s*[\(\[]|\s+\d+\s*(?:Tage?|Stunden?|Std\.?|Credits?)\b/i)[0]
                .trim();

            // Vergleichsform: klein, ohne Klammerzusatz, ohne Endung wie "Lehrgang"/"Ausbildung".
            const core = value => norm(cleanName(value))
                .replace(/[-\s]+(lehrgang|ausbildung|fortbildung)$/i, '')
                .trim();

            function matchesEducation(part, name) {
                const p = core(part);
                const n = core(name);
                if (!p || !n) return false;
                return p === n ||
                    (n.length >= 4 && p.includes(n)) ||
                    (p.length >= 4 && n.includes(p));
            }

            // Liste der Ausbildungen einer Person; null = Zelle nicht gefunden.
            function educationsOf(checkbox) {
                const cell = document.getElementById('school_personal_education_' + checkbox.value);
                if (!cell) return null;
                return cell.textContent
                    .split(/[,;\n]+/)
                    .map(x => x.replace(/\s+/g, ' ').trim())
                    .filter(x => x && !PLACEHOLDER.test(x));
            }

            function labelOf(radio) {
                const label = radio.closest('label') || radio.parentElement;
                return cleanName(label ? label.textContent : '');
            }

            // Lehrgangsname ohne Dauer und ohne das Wort „Lehrgang“ am Ende.
            const educationName = text =>
                cleanName(text).replace(/\s+Lehrgang$/i, '').trim();

            // Die Schule kann den Lehrgang als Dropdown ODER als Radiobuttons anbieten.
            function educationSelect() {
                return document.querySelector(
                    'select#education_select, select[name="education_select"], ' +
                    'select[name="education"], select#education') ||
                    [...document.querySelectorAll('select')].find(select =>
                        [...select.options].some(o => /\(\s*\d+\s*Tage?\s*\)/i.test(o.textContent))
                    ) || null;
            }

            function schoolEducations() {
                const seen = new Set();
                const result = [];
                const add = name => {
                    if (name && !seen.has(name)) {
                        seen.add(name);
                        result.push(name);
                    }
                };
                const select = educationSelect();
                if (select) {
                    [...select.options]
                        .filter(o => o.value !== '')
                        .forEach(o => add(educationName(o.textContent)));
                }
                document.querySelectorAll('input[name="education"]').forEach(radio =>
                    add(educationName(labelOf(radio)))
                );
                return result;
            }

            function selectedTarget() {
                const radio = document.querySelector('input[name="education"]:checked');
                if (radio) return educationName(labelOf(radio));
                const select = educationSelect();
                const option = select && select.selectedOptions[0];
                return option && option.value !== '' ? educationName(option.textContent) : '';
            }

            // education_key des gewählten Lehrgangs (Radio oder Dropdown).
            function selectedEducationKey() {
                const radio = document.querySelector('input[name="education"]:checked');
                if (radio) return radio.getAttribute('education_key');
                const select = educationSelect();
                const option = select && select.selectedOptions[0];
                return option ? optionKey(option) : null;
            }

            // Freie Plätze laut Spiel; Infinity, wenn das Element fehlt.
            function readFree() {
                const el = document.getElementById('schooling_free');
                if (!el) return Infinity;
                const n = Number.parseInt(el.textContent, 10);
                return Number.isNaN(n) ? Infinity : n;
            }

            // Schlüssel einer Lehrgangs-Option: Attribut education_key, sonst der Teil
            // vor dem Doppelpunkt im value (z. B. "thw_bridge_construction:12").
            function optionKey(el) {
                const attr = el.getAttribute('education_key');
                if (attr) return attr;
                if (el.tagName === 'OPTION' && el.value) return el.value.split(':')[0] || null;
                return null;
            }

            // education_key zu einem Lehrgangsnamen (aus Dropdown-Optionen oder Radiobuttons).
            function keyForName(name) {
                const n = core(name);
                if (!n) return null;
                const select = educationSelect();
                const candidates = [
                    ...(select ? [...select.options] : []),
                    ...document.querySelectorAll('input[name="education"]')
                ];
                for (const el of candidates) {
                    const text = el.tagName === 'OPTION' ? el.textContent : labelOf(el).toString();
                    const key = optionKey(el);
                    if (key && core(text) === n) return key;
                }
                return null;
            }

            // Hat die Person die Ausbildung? Bevorzugt über das Attribut der Checkbox
            // (z. B. thw_bridge_construction="true"), sonst über den Text der Zelle.
            function hasEducation(checkbox, parts, key, name) {
                if (key && checkbox.hasAttribute(key)) return checkbox.getAttribute(key) === 'true';
                return parts.some(part => matchesEducation(part, name));
            }

            function refreshGameCounters() {
                if (typeof W.update_schooling_free === 'function') W.update_schooling_free();
                if (typeof W.update_costs === 'function') W.update_costs();
            }

            function applySchoolingRules() {
                const selected = selectedEducationKey() ?? undefined;
                if (typeof selected === 'undefined') {
                    if (typeof W.globalEducationKey !== 'undefined' &&
                        typeof W.schooling_disable === 'function') {
                        W.schooling_disable(W.globalEducationKey);
                    }
                } else {
                    if (typeof W.schooling_disable === 'function') W.schooling_disable(selected);
                    refreshGameCounters();
                }
            }

            const getPanelHeading = id =>
                document.querySelector(`.personal-select-heading[building_id="${id}"]`);
            const getPanelBody = id =>
                document.querySelector(`.panel-body[building_id="${id}"]`);
            const checkboxesOf = id =>
                [...document.querySelectorAll(`.schooling_checkbox[building_id="${id}"]`)];
            const countSelected = id =>
                document.querySelectorAll(`.schooling_checkbox[building_id="${id}"]:checked`).length;

            // ---------------------------------------------------------------
            // Oberfläche: Optionsbox
            // ---------------------------------------------------------------
            function createOptionsBox() {
                const box = document.createElement('div');
                box.id = OPTIONS_ID;
                box.className = 'well well-sm';
                box.style.marginBottom = '10px';
                box.innerHTML = `
                    <label style="font-weight:bold;margin:0">
                        <input type="checkbox" id="sa-extra">
                        Zusatzausbildung (nur Personal mit Basislehrgang auswählen)
                    </label>
                    <div id="sa-basis-wrap" style="display:none;margin-top:6px">
                        Basislehrgang:
                        <input type="text" id="sa-basis" list="sa-basis-list"
                            class="form-control input-sm"
                            style="display:inline-block;width:320px;max-width:100%"
                            placeholder="Aus der Schule wählen oder eintippen">
                        <datalist id="sa-basis-list"></datalist>
                    </div>
                    <div class="text-muted" id="sa-hint" style="margin-top:4px"></div>`;

                const extra = box.querySelector('#sa-extra');
                const wrap = box.querySelector('#sa-basis-wrap');
                const basis = box.querySelector('#sa-basis');
                const hint = box.querySelector('#sa-hint');

                function fillList() {
                    const list = box.querySelector('#sa-basis-list');
                    list.replaceChildren();
                    schoolEducations().forEach(name => {
                        const option = document.createElement('option');
                        option.value = name;
                        list.appendChild(option);
                    });
                }

                function refresh() {
                    wrap.style.display = extra.checked ? '' : 'none';
                    hint.textContent = extra.checked
                        ? 'Es wird Personal ausgewählt, das den Basislehrgang besitzt, den Ziel-Lehrgang aber noch nicht.'
                        : 'Es wird ausschließlich Personal ohne eingetragene Ausbildung ausgewählt.';
                    fillList();
                }

                extra.addEventListener('change', refresh);
                basis.addEventListener('focus', fillList);
                refresh();
                return box;
            }

            function getMode() {
                const extra = document.getElementById('sa-extra');
                const basis = document.getElementById('sa-basis');
                return {
                    extra: !!(extra && extra.checked),
                    basis: basis ? basis.value.trim() : ''
                };
            }

            // ---------------------------------------------------------------
            // Personalbereich einer Wache laden (ohne Spiel-Handler anzufassen)
            // ---------------------------------------------------------------
            async function ensurePanelLoaded(buildingId) {
                const heading = getPanelHeading(buildingId);
                const body = getPanelBody(buildingId);
                if (!heading || !body) throw new Error('Wachenbereich ' + buildingId + ' nicht gefunden.');

                const link = heading.querySelector('a[href]') || heading;
                const href = link.getAttribute('href');
                if (!href) throw new Error('Ladeadresse der Wache ' + buildingId + ' fehlt.');

                if (!W.loadedBuildings.includes(href) || !body.querySelector('.schooling_checkbox')) {
                    const html = await new Promise((resolve, reject) => {
                        $.get(href).done(resolve).fail((xhr, status, error) =>
                            reject(new Error(error || status || 'Laden fehlgeschlagen'))
                        );
                    });
                    body.innerHTML = html;
                    if (!W.loadedBuildings.includes(href)) W.loadedBuildings.push(href);
                }
                try {
                    applySchoolingRules();
                } catch (error) {
                    ctx.log('Lehrgangsregeln des Spiels übersprungen:', error.message);
                }
                return body;
            }

            function updateSelectionCounter(buildingId, note = '') {
                const controls = document.getElementById(PREFIX_ID + buildingId);
                if (!controls) return;

                let counter = document.getElementById(COUNTER_PREFIX + buildingId);
                if (!counter) {
                    counter = document.createElement('span');
                    counter.id = COUNTER_PREFIX + buildingId;
                    controls.parentNode.insertBefore(counter, controls);
                }
                counter.className = note ? 'label label-warning' : 'label label-primary';
                counter.style.marginRight = '6px';
                counter.textContent = countSelected(buildingId) + ' ausgewählt' +
                    (note ? ' – ' + note : '');
            }

            // Klickt die Checkbox wie ein Nutzer; true, wenn sie danach gesetzt ist.
            function clickCheckbox(checkbox, wantChecked) {
                if (checkbox.checked !== wantChecked) checkbox.click();
                return checkbox.checked === wantChecked;
            }

            // ---------------------------------------------------------------
            // Auswahl / Zurücksetzen
            // ---------------------------------------------------------------
            async function selectPersonnel(buildingId, rawWanted) {
                const mode = getMode();
                if (mode.extra && !mode.basis) {
                    alert('Bitte zuerst den Basislehrgang wählen (oder Zusatzausbildung abwählen).');
                    return;
                }

                const wanted = Number.parseInt(rawWanted, 10);
                if (!Number.isInteger(wanted) || wanted < 1) {
                    alert('Bitte eine Anzahl größer 0 eintragen.');
                    return;
                }

                const target = selectedTarget();
                if (!target) {
                    alert('Bitte zuerst oben den Ziel-Lehrgang auswählen.');
                    return;
                }

                await ensurePanelLoaded(buildingId);

                const already = countSelected(buildingId);
                let remaining = Math.max(0, wanted - already);
                let eligible = 0;
                let added = 0;
                let rejected = false;
                const stats = {
                    bereitsGewaehlt: 0, gesperrt: 0, imFahrzeug: 0,
                    ohneAusbildungszelle: 0, nichtGeeignet: 0
                };

                const targetKey = selectedEducationKey() || keyForName(target);
                const basisKey = mode.extra ? keyForName(mode.basis) : null;

                for (const checkbox of checkboxesOf(buildingId)) {
                    if (checkbox.checked) { stats.bereitsGewaehlt++; continue; }
                    if (checkbox.disabled) { stats.gesperrt++; continue; }

                    // Bereits einem Fahrzeug zugewiesene Personen überspringen.
                    const row = checkbox.closest('tr') || checkbox.parentElement?.parentElement;
                    if (row && row.querySelector('a[href^="/vehicles/"]')) { stats.imFahrzeug++; continue; }

                    const parts = educationsOf(checkbox);
                    if (parts === null) { stats.ohneAusbildungszelle++; continue; } // nie blind auswählen

                    const ok = mode.extra
                        ? hasEducation(checkbox, parts, basisKey, mode.basis) &&
                          !hasEducation(checkbox, parts, targetKey, target)
                        : parts.length === 0;
                    if (!ok) { stats.nichtGeeignet++; continue; }

                    eligible++;
                    if (remaining <= 0 || rejected) continue;
                    // Freie Plätze direkt vom Spiel erfragen.
                    if (readFree() <= 0) { rejected = true; continue; }

                    if (clickCheckbox(checkbox, true)) {
                        remaining--;
                        added++;
                    } else {
                        rejected = true; // Spiel hat die Auswahl abgelehnt (Lehrgang voll)
                    }
                }

                refreshGameCounters();

                const total = already + added;
                let note = '';
                if (total < wanted) {
                    if (rejected || readFree() <= 0) note = 'Lehrgang voll';
                    else if (eligible === 0) note = 'niemand geeignet';
                    else note = 'nur ' + total + ' geeignet/verfügbar';
                }
                updateSelectionCounter(buildingId, note);

                ctx.log('Wache ' + buildingId + ':',
                    'gewünscht=' + wanted, 'geeignet=' + eligible, 'neu=' + added,
                    'frei=' + readFree(), JSON.stringify(stats),
                    'ziel="' + target + '" key=' + targetKey,
                    mode.extra ? 'basis="' + mode.basis + '" key=' + basisKey : '');
            }

            async function resetPersonnel(buildingId) {
                await ensurePanelLoaded(buildingId);
                checkboxesOf(buildingId)
                    .filter(checkbox => checkbox.checked && !checkbox.disabled)
                    .forEach(checkbox => clickCheckbox(checkbox, false));
                refreshGameCounters();
                updateSelectionCounter(buildingId);
            }

            // ---------------------------------------------------------------
            // Oberfläche: Steuerelemente je Wache
            // ---------------------------------------------------------------
            function createPersonnelSelector(buildingId) {
                const group = document.createElement('div');
                group.id = PREFIX_ID + buildingId;
                group.className = 'btn-group btn-group-xs';
                group.style.cssText = 'display:inline-flex;align-items:center;margin-left:8px;gap:3px';

                const reset = document.createElement('button');
                reset.type = 'button';
                reset.className = 'btn btn-default btn-sm schooling-personnel-reset-button';
                reset.title = 'Auswahl dieser Wache zurücksetzen';
                reset.textContent = '↶';
                reset.addEventListener('click', async event => {
                    event.preventDefault();
                    event.stopPropagation();
                    try {
                        await resetPersonnel(buildingId);
                    } catch (error) {
                        ctx.error('Zurücksetzen fehlgeschlagen:', error);
                        alert('Zurücksetzen fehlgeschlagen: ' + error.message);
                    }
                });

                const input = document.createElement('input');
                input.type = 'number';
                input.min = '1';
                input.step = '1';
                input.id = PREFIX_ID + 'count-' + buildingId;
                input.placeholder = 'Anzahl';
                input.title = 'Gewünschte Gesamtzahl von dieser Wache';
                input.className = 'form-control input-sm';
                input.style.cssText = 'width:76px;display:inline-block;float:none;height:30px;padding:3px 6px';
                // Verhindert, dass der Klick das Panel auf-/zuklappt.
                ['click', 'mousedown', 'keyup', 'keypress', 'keydown'].forEach(type =>
                    input.addEventListener(type, event => event.stopPropagation())
                );

                const select = document.createElement('button');
                select.type = 'button';
                select.className = 'btn btn-default btn-sm schooling-personnel-select-button';
                select.textContent = 'Auswählen';
                select.addEventListener('click', async event => {
                    event.preventDefault();
                    event.stopPropagation();
                    try {
                        await selectPersonnel(buildingId, input.value);
                    } catch (error) {
                        ctx.error('Personalauswahl fehlgeschlagen:', error);
                        alert('Personalauswahl fehlgeschlagen: ' + error.message);
                    }
                });

                input.addEventListener('keydown', event => {
                    if (event.key === 'Enter') {
                        event.preventDefault();
                        select.click();
                    }
                });

                group.append(reset, input, select);
                return group;
            }

            function build() {
                if (document.getElementById(OPTIONS_ID)) {
                    built = true;
                    return true;
                }

                const headings = [...document.querySelectorAll(
                    '.panel-heading.personal-select-heading[building_id]'
                )];
                if (!headings.length) return false;

                headings.forEach(heading => {
                    const buildingId = heading.getAttribute('building_id');
                    if (!buildingId || document.getElementById(PREFIX_ID + buildingId)) return;
                    const host = heading.querySelector(':scope > *') || heading;
                    host.appendChild(createPersonnelSelector(buildingId));
                });

                const firstPanel = headings[0].closest('.panel');
                if (firstPanel?.parentNode) {
                    firstPanel.parentNode.insertBefore(createOptionsBox(), firstPanel);
                } else {
                    headings[0].parentNode.insertBefore(createOptionsBox(), headings[0]);
                }

                built = true;
                ctx.log('Oberfläche aufgebaut (' + headings.length + ' Wachen).');
                return true;
            }

            // ---------------------------------------------------------------
            // Start: vorerst nur für EIGENE Schulen
            // ---------------------------------------------------------------
            let stopped = false;
            let teardown = null;
            ctx.onCleanup(() => {
                stopped = true;
                if (teardown) teardown();
            });

            // true = eigenes Gebäude, false = fremd (z. B. Verbandsschule), null = unbekannt.
            async function isOwnBuilding(id) {
                // Ohne Verbandslink auf der Seite (wie beim Ausbildungs-Mausschoner) ist es eine eigene Schule: kein Abruf nötig.
                // Falls Verbandsschulen künftig doch den Lehrgangszuweiser bekommen, diesen Selektor prüfen.
                if (!document.querySelector('dl > dd > a[href^="/alliances/"]')) return true;
                try {
                    const list = await ctx.api.buildings();
                    return list.some(b => String(b.id) === String(id));
                } catch (error) {
                    ctx.log('Besitzprüfung fehlgeschlagen:', error.message);
                    return null;
                }
            }

            function startUi() {
                let timer = null;
                if (!build()) {
                    let attempts = 0;
                    timer = ctx.interval(() => {
                        if (build() || ++attempts >= 30) clearInterval(timer);
                    }, 500);
                }

                // Falls die Spielseite die Wachenliste nachträglich ergänzt.
                const observer = new MutationObserver(() => {
                    if (!built) build();
                });
                observer.observe(document.body, { childList: true, subtree: true });

                teardown = () => {
                    if (timer) clearInterval(timer);
                    observer.disconnect();
                    document.querySelectorAll(
                        `[id^="${PREFIX_ID}"], [id^="${COUNTER_PREFIX}"]`
                    ).forEach(node => node.remove());
                    const options = document.getElementById(OPTIONS_ID);
                    if (options) options.remove();
                };
            }

            const idMatch = location.pathname.match(/^\/buildings\/(\d+)/);
            (async () => {
                // Die Besitzprüfung läuft nur auf echten Schulseiten (Lehrgangs-Dropdown vorhanden).
                if (idMatch && document.getElementById('education_select')) {
                    const own = await isOwnBuilding(idMatch[1]);
                    if (stopped) return;
                    if (own === false) {
                        ctx.log('Gebäude ' + idMatch[1] + ' gehört nicht dir (Verbandsschule?) – ' +
                            'Lehrgangszuweiser ist vorerst nur für eigene Schulen aktiv.');
                        return;
                    }
                    if (own === null) {
                        ctx.log('Besitz konnte nicht geprüft werden – Modul startet trotzdem.');
                    }
                }
                if (!stopped) startUi();
            })();
        }
    });

    // ======================================================================
    // MODUL 7: Kauf -> Zuweisungs-Tab
    // Der Kauf läuft unverändert über die normalen Kauf-Knöpfe des Spiels.
    //   - Kaufseite: Klickst du bei einem Fahrzeug mit Ausbildungsbedarf auf Kaufen, öffnet sich EIN Tab (Warteschlange).
    //     Weitere Käufe kommen in dieselbe Warteschlange, ohne neuen Tab. Der Tab springt nacheinander in die
    //     Zuweisungsmenüs (/vehicles/ID/zuweisung); oben steht "Fahrzeug x von n" mit Zurück/Weiter (auch Pfeiltasten).
    //     Alter Modus "ein Tab pro Fahrzeug" ist auf der Kaufseite wählbar.
    //   - Zuweisungsseite: zeigt nur Personal mit der passenden Ausbildung (Knopf "Alle anzeigen" hebt den Filter auf).
    // ======================================================================
    // KURZ ERKLÄRT
    //   Was es tut:   Führt nach dem Kauf durch die Personalzuweisung und zeigt dort nur Leute mit passender Ausbildung.
    //   Wann es lädt: Nach dem Kauf und auf jeder Zuweisungsseite, auch im Fenster des Wachen-Ausstatters.
    //   Braucht:      Ausbildungs-Zuordnung (EDU, weiter oben), Typdaten.
    //   Anpassbar:    nichts im Code
    register({
        id: 'kaufcheck',
        name: 'Kauf → Zuweisungs-Tab',
        description: 'Nach dem Kauf von Fahrzeugen mit Ausbildungsbedarf: ein Tab mit Warteschlange, der nacheinander die Zuweisungsmenüs öffnet und nur passendes Personal zeigt.',
        where: 'Kaufseite und /vehicles/…/zuweisung',
        match: loc => /^\/buildings\/\d+\/vehicles\/new/.test(loc.pathname)
            || /^\/vehicles\/\d+\/zuweisung/.test(loc.pathname)
            || (/^\/buildings\/\d+\/?$/.test(loc.pathname) && (loc.hash.indexOf('#lsskc-wait=') === 0 || loc.hash.indexOf('#lsskc-queue') === 0)),

        init(ctx) {
            const path = location.pathname;
            let alive = true;
            ctx.onCleanup(() => { alive = false; });

            // Ausbildungs-Zuordnung kommt aus dem gemeinsamen Kern (EDU), identisch zum Ausbildungscheck
            const { requirements, matchEduName } = EDU;


            // ── gemeinsame Helfer ───────────────────────────────────────────────
            let typesCache = null;
            const loadTypes = async () => (typesCache ??= await ctx.api.vehicleTypes());

            const typeOf = v => [v.vehicle_type, v.vehicle_type_id, v.type_id].find(x => x !== undefined && x !== null);

            // Liefert nur {id, building_id, vehicle_type}. Mit maxAgeMs > 0 wird eine Liste wiederverwendet,
            // die ein anderer Tab vor Kurzem geholt hat (gleiche Wache), damit viele Wartetabs nicht je einzeln abfragen.
            async function loadVehicles(bid, maxAgeMs = 0) {
                if (maxAgeMs > 0) {
                    const c = ctx.get('vcache', null);
                    if (c && String(c.bid) === String(bid) && Array.isArray(c.list) && Date.now() - c.t < maxAgeMs) return c.list;
                }
                const r = await ctx.http.request('/api/buildings/' + bid + '/vehicles', { cache: 'no-store' });
                if (!r.ok) throw new Error('HTTP ' + r.status + ' (Fahrzeugliste)');
                const list = await r.json();
                if (!Array.isArray(list)) throw new Error('Unerwartetes API-Format: Fahrzeugliste ist kein Array');
                const slim = list.filter(v => v && String(v.building_id) === String(bid))
                    .map(v => ({ id: v.id, building_id: v.building_id, vehicle_type: typeOf(v) }));
                ctx.set('vcache', { bid: String(bid), t: Date.now(), list: slim });
                return slim;
            }

            function hashJson(prefix) {
                try {
                    if (location.hash.indexOf(prefix) !== 0) return null;
                    return JSON.parse(decodeURIComponent(location.hash.slice(prefix.length)));
                } catch (e) { return null; }
            }

            const barStyle = `
                .lsskc-bar { background:#1a1a2e; border:1px solid #2d2d5e; border-radius:10px; padding:8px 14px; margin:0 0 12px;
                    font:13px 'Segoe UI',sans-serif; color:#e8eaf6; }
                .lsskc-bar label { font-weight:normal; margin:0 14px 0 0; cursor:pointer; }
                .lsskc-bar .lsskc-info { font-size:11px; color:#90a4ae; margin-top:4px; }
                .lsskc-bar pre { display:none; max-height:200px; overflow:auto; margin:8px 0 0; font-size:11px; background:#12122a; color:#cfd8dc; border:1px solid #2d2d5e; }
            `;
            const mountTarget = () => document.querySelector('.container') || document.body;

            // ── Warteschlange (geteilt zwischen Kauf-Tab und Zuweisungs-Tab über den Speicher) ──
            // q.items: Käufe in Reihenfolge (nur der Kauf-Tab hängt an)  [{ bid, t, after, req, ts }]
            // q.state: Fortschritt (nur der Zuweisungs-Tab schreibt)     { vids: {Index: Fahrzeug-ID}, skip: {Index: true}, pos, hb }
            const Q = {
                items: () => { const a = ctx.get('q.items', []); return Array.isArray(a) ? a : []; },
                state: () => Object.assign({ vids: {}, skip: {}, pos: 0, hb: 0 }, ctx.get('q.state', {})),
                saveState: st => ctx.set('q.state', st),
                alive: () => Date.now() - (Q.state().hb || 0) < 8000,          // Zuweisungs-Tab meldet sich alle 2 s
                beat: () => { const st = Q.state(); st.hb = Date.now(); Q.saveState(st); },
                clear: () => { ctx.set('q.items', []); ctx.set('q.state', { vids: {}, skip: {}, pos: 0, hb: 0 }); },
            };
            const queueUrl = (bid) => '/buildings/' + bid + '#lsskc-queue';
            const assignUrl = (vid, pos) => '/vehicles/' + vid + '/zuweisung#lsskc-q=' + pos;
            // Zu einer Position springen: Fahrzeug bekannt -> direkt ins Zuweisungsmenü, sonst Wartetab (sucht es)
            function gotoPos(pos) {
                const items = Q.items();
                if (pos < 0 || pos >= items.length) return false;
                const st = Q.state();
                st.pos = pos; st.hb = Date.now(); Q.saveState(st);
                const vid = st.vids[pos];
                location.replace(vid ? assignUrl(vid, pos) : queueUrl(items[pos].bid));
                return true;
            }


            // ══ Kaufseite: beim Kauf einen Wartetab öffnen ═══════════════════════
            function initBuyPage() {
                const buildingId = path.match(/\/buildings\/(\d+)\/vehicles\/new/)[1];
                let maxId = null;      // höchste Fahrzeug-ID der Wache vor dem Kauf (neue Fahrzeuge haben höhere IDs)
                let idCount = 0;

                async function refreshMax() {
                    try {
                        const list = await loadVehicles(buildingId);
                        maxId = list.reduce((m, v) => Math.max(m, Number(v.id) || 0), 0);
                        idCount = list.length;
                    } catch (e) { /* nächster Versuch */ }
                    updateInfo();
                }

                function isBuyLink(a) {
                    const h = a.getAttribute('href') || '';
                    if (!h || /coins/i.test(h)) return false;
                    return /credits/i.test(h) || /\/vehicle\/\d+\/\d+(?:\/|\?|$)/.test(h);
                }
                function typeIdOf(a) {
                    const h = a.getAttribute('href') || '';
                    const m = h.match(/\/vehicle\/\d+\/(\d+)(?:\/|\?|$)/) || h.match(/[?&](?:vehicle_)?type=(\d+)/);
                    return m ? m[1] : null;
                }

                ctx.addStyle(barStyle);
                const box = document.createElement('div');
                box.id = 'lss-kaufcheck';
                box.className = 'lsskc-bar';
                box.innerHTML = `
                    <b>🎓 Zuweisungs-Tab nach dem Kauf</b> <small>v0.5</small>
                    <label style="margin-left:12px"><input type="checkbox" id="lss-kc-open"> beim Kauf eines Fahrzeugs mit Ausbildungsbedarf Zuweisung öffnen</label>
                    <label>als <select id="lss-kc-mode" style="color:#222">
                        <option value="queue">ein Tab mit Warteschlange</option><option value="tabs">ein Tab pro Fahrzeug</option></select></label>
                    <div class="lsskc-info" id="lss-kc-info">Lade …</div>`;
                const anchor = document.getElementById('lss-ausbildungscheck');
                if (anchor) anchor.insertAdjacentElement('afterend', box);
                else mountTarget().prepend(box);
                const open = box.querySelector('#lss-kc-open');
                open.checked = ctx.get('open', true);
                open.addEventListener('change', e => { ctx.set('open', e.target.checked); if (e.target.checked) refreshMax(); });
                const modeSel = box.querySelector('#lss-kc-mode');
                modeSel.value = ctx.get('mode', 'queue');
                modeSel.addEventListener('change', e => ctx.set('mode', e.target.value));
                const info = t => { const el = box.querySelector('#lss-kc-info'); if (el) el.textContent = t; };
                let lastEvent = '';
                function updateInfo(ev) {
                    if (ev) lastEvent = ev;
                    const links = [...document.querySelectorAll('a[href]')].filter(isBuyLink).length;
                    const qn = Q.items().length;
                    info((modeSel.value === 'queue' && qn ? 'Warteschlange: ' + qn + ' Fahrzeuge' + (Q.alive() ? ' (Tab offen)' : ' (Tab geschlossen)') + ' · ' : '') +
                        'Typliste: ' + (typesCache ? Object.keys(typesCache).length + ' Typen' : 'nicht geladen') +
                        ' · Fahrzeuge der Wache: ' + (maxId === null ? 'nicht geladen' : idCount + ' (höchste ID ' + maxId + ')') +
                        ' · Kauf-Links erkannt: ' + links + (lastEvent ? ' · ' + lastEvent : ''));
                }

                loadTypes().then(() => updateInfo());
                refreshMax();
                // Fahrzeugliste nur selten und nur bei aktiver Option im sichtbaren Tab erneuern (neue Fahrzeuge sind über die Sperrliste abgesichert)
                ctx.interval(() => { if (alive && open.checked && !document.hidden) refreshMax(); }, 30000);
                ctx.interval(() => { if (alive && !document.hidden) updateInfo(); }, 5000);

                // Klick auf einen Kauf-Link beobachten (der Kauf selbst läuft über das Spiel, nichts wird abgefangen)
                ctx.on(document, 'click', e => {
                    if (!open.checked) return;
                    const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
                    if (!a || !isBuyLink(a)) return;
                    const tid = typeIdOf(a);
                    if (!tid || !typesCache) return;
                    const reqs = requirements(tid, typesCache[tid]);
                    if (!reqs.length) {
                        if (!typesCache[tid]) updateInfo('⚠ Fahrzeugtyp ' + tid + ' ist der Toolbox noch unbekannt – kein Tab geöffnet, bitte Personal selbst zuweisen');
                        return;
                    }
                    if (maxId === null) { updateInfo('Fahrzeugliste noch nicht geladen – kein Tab geöffnet'); return; }
                    const payload = { t: tid, after: maxId, req: reqs, ts: Date.now() };
                    const what = 'Typ ' + tid + ': ' + reqs.map(r => r.need + '× ' + r.name).join(', ');
                    if (modeSel.value === 'queue') {
                        // Warteschlange: nur beim ersten Kauf einen Tab öffnen, danach nur anhängen
                        const items = Q.items();
                        const last = items.length ? items[items.length - 1].ts : 0;
                        const alive = Q.alive();
                        // Tab zu und letzte Käufe älter als 30 min (oder alles erledigt): neue Warteschlange beginnen
                        const st = Q.state();
                        const allDone = items.length && st.pos >= items.length - 1 && st.vids[items.length - 1];
                        if (!alive && (!items.length || Date.now() - last > 30 * 60000 || allDone)) Q.clear();
                        const list = Q.items();
                        list.push({ bid: buildingId, ...payload });
                        ctx.set('q.items', list);
                        if (alive) { updateInfo('zur Warteschlange hinzugefügt (' + list.length + ') – ' + what); return; }
                        const s2 = Q.state(); s2.hb = Date.now(); Q.saveState(s2);   // gilt als offen, bis der Tab sich selbst meldet
                        const w = window.open(queueUrl(buildingId), 'lsskc-queue');      // synchron im Klick (Popup-Blocker)
                        if (!w) { const s3 = Q.state(); s3.hb = 0; Q.saveState(s3); }
                        updateInfo(w ? 'Warteschlangen-Tab geöffnet (' + list.length + ') – ' + what
                                     : 'Popup blockiert – bitte Popups für leitstellenspiel.de erlauben');
                        return;
                    }
                    const url = '/buildings/' + buildingId + '#lsskc-wait=' + encodeURIComponent(JSON.stringify(payload));
                    const w = window.open(url, '_blank');       // synchron im Klick, damit der Popup-Blocker nicht eingreift
                    updateInfo(w ? 'Tab geöffnet (' + what + ')'
                                 : 'Popup blockiert – bitte Popups für leitstellenspiel.de erlauben');
                }, true);

                ctx.onCleanup(() => box.remove());
            }

            // ══ Warteschlange: Fahrzeug der aktuellen Position suchen und ins Zuweisungsmenü springen ══
            function initQueueWaitPage() {
                const ov = document.createElement('div');
                ov.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:2147483647;background:#1a1a2e;color:#e8eaf6;' +
                    'padding:14px 18px;font:15px sans-serif;border-bottom:3px solid #3d3d7a;text-align:center';
                document.body.appendChild(ov);
                ctx.onCleanup(() => ov.remove());
                const say = t => { ov.textContent = t; };
                Q.beat();
                ctx.interval(() => Q.beat(), 2000);

                let pos = Q.state().pos || 0;
                let t0 = Date.now(), busy = false, done = false, timer = null, delay = 1500;
                const claims = () => {
                    const c = ctx.get('claimed', {});
                    Object.keys(c).forEach(k => { if (Date.now() - c[k] > 3600e3) delete c[k]; });
                    return c;
                };
                async function poll() {
                    if (busy || done || !alive) return;
                    busy = true;
                    try {
                        const items = Q.items();
                        if (!items.length) { done = true; say('Warteschlange ist leer. Du kannst diesen Tab schließen.'); return; }
                        if (pos >= items.length) { t0 = Date.now(); delay = 1500; say('✔ Alle ' + items.length + ' Fahrzeuge bearbeitet. Warte auf weitere Käufe … (Tab kann geschlossen werden)'); return; }
                        const it = items[pos];
                        const st = Q.state();
                        if (st.vids[pos]) { done = true; location.replace(assignUrl(st.vids[pos], pos)); return; }
                        say('⏳ Fahrzeug ' + (pos + 1) + ' von ' + items.length + ': warte auf das neue Fahrzeug … (benötigt: ' +
                            it.req.map(r => r.need + '× ' + r.name).join(', ') + ')');
                        if (Date.now() - t0 > 180000) {
                            // nicht gefunden (Kauf abgebrochen?): überspringen und mit dem nächsten weitermachen
                            const s2 = Q.state(); s2.skip[pos] = true; s2.pos = pos + 1; Q.saveState(s2);
                            pos++; t0 = Date.now(); delay = 1500;
                            return;
                        }
                        const list = await loadVehicles(it.bid, 1000);
                        const c = claims();
                        const taken = new Set(Object.values(Q.state().vids).map(String));
                        const fresh = list.filter(v => Number(v.id) > Number(it.after) && !c[String(v.id)] && !taken.has(String(v.id))
                            && (typeOf(v) === undefined || String(typeOf(v)) === String(it.t)))
                            .sort((a, b) => Number(a.id) - Number(b.id));
                        if (!fresh.length) return;
                        const v = fresh[0];
                        const again = claims();
                        if (again[String(v.id)]) return;
                        again[String(v.id)] = Date.now();
                        ctx.set('claimed', again);
                        const s3 = Q.state(); s3.vids[pos] = v.id; s3.pos = pos; Q.saveState(s3);
                        done = true;
                        say('✔ Fahrzeug ' + (pos + 1) + ' von ' + items.length + ' gefunden – öffne die Zuweisung …');
                        location.replace(assignUrl(v.id, pos));
                    } catch (e) { say('Fehler beim Warten: ' + e.message + ' (neuer Versuch …)'); }
                    finally { busy = false; }
                }
                const loop = () => {
                    if (!alive || done) return;
                    poll().finally(() => {
                        delay = Math.min(Math.round(delay * 1.3), 6000);
                        if (alive && !done) timer = setTimeout(loop, delay);
                    });
                };
                timer = setTimeout(loop, 300);
                ctx.onCleanup(() => clearTimeout(timer));
            }

            // ══ Wartetab: wartet auf das neue Fahrzeug und springt ins Zuweisungsmenü ══
            function initWaitPage() {
                const bid = path.match(/\/buildings\/(\d+)/)[1];
                const p = hashJson('#lsskc-wait=');
                const ov = document.createElement('div');
                ov.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:2147483647;background:#1a1a2e;color:#e8eaf6;' +
                    'padding:14px 18px;font:15px sans-serif;border-bottom:3px solid #3d3d7a;text-align:center';
                document.body.appendChild(ov);
                ctx.onCleanup(() => ov.remove());
                const say = t => { ov.textContent = t; };
                if (!p || !Array.isArray(p.req)) { say('Ungültiger Aufruf (Wartetab ohne Daten).'); return; }
                const names = p.req.map(r => r.need + '× ' + r.name).join(', ');
                say('⏳ Warte auf das neue Fahrzeug … (benötigt: ' + names + ')');

                const t0 = Date.now();
                let busy = false, done = false;
                const claims = () => {
                    const c = ctx.get('claimed', {});
                    Object.keys(c).forEach(k => { if (Date.now() - c[k] > 3600e3) delete c[k]; });
                    return c;
                };

                async function poll() {
                    if (busy || done || !alive) return;
                    busy = true;
                    try {
                        if (Date.now() - t0 > 180000) { done = true; say('Kein neues Fahrzeug gefunden (3 Minuten). Wurde der Kauf abgebrochen? Du kannst diesen Tab schließen.'); return; }
                        const list = await loadVehicles(bid, 1000);   // nur gleichzeitig pollende Tabs teilen sich eine Antwort
                        const c = claims();
                        const fresh = list.filter(v => Number(v.id) > Number(p.after) && !c[String(v.id)]
                            && (typeOf(v) === undefined || String(typeOf(v)) === String(p.t)))
                            .sort((a, b) => Number(a.id) - Number(b.id));
                        if (!fresh.length) return;
                        const v = fresh[0];
                        const again = claims();
                        if (again[String(v.id)]) return;                 // ein anderer Wartetab war schneller
                        again[String(v.id)] = Date.now();
                        ctx.set('claimed', again);
                        done = true;
                        say('✔ Fahrzeug ' + v.id + ' gefunden – öffne die Zuweisung …');
                        location.replace('/vehicles/' + v.id + '/zuweisung#lsskc=' + encodeURIComponent(JSON.stringify(p.req)));
                    } catch (e) { say('Fehler beim Warten: ' + e.message + ' (neuer Versuch …)'); }
                    finally { busy = false; }
                }
                // Abstände wachsen (Backoff), damit mehrere Wartetabs den Server nicht dauerhaft belasten
                let delay = 1500, timer = null;
                const loop = () => {
                    if (!alive || done) return;
                    poll().finally(() => {
                        delay = Math.min(Math.round(delay * 1.3), 6000);
                        if (alive && !done) timer = setTimeout(loop, delay);
                    });
                };
                timer = setTimeout(loop, 1000);
                ctx.onCleanup(() => clearTimeout(timer));
            }

            // ══ Zuweisungsseite: nur Personal mit passender Ausbildung zeigen ══════
            // Aufbau der Seite (Stand: echte Seite): <table id="personal_table"> mit Spalten Name | Ausbildung | Status | Zugewiesen an,
            // je Zeile <tr id="personal_ID" data-filterable-by='["k9", …]'>. Das Spiel hat dort einen eigenen Lehrgangsfilter
            // (select.education-filter, Werte = Lehrgangsschlüssel), der aber nur einen Lehrgang gleichzeitig kann.
            async function initAssignPage() {
                const vid = path.match(/\/vehicles\/(\d+)\/zuweisung/)[1];
                ctx.addStyle(barStyle);
                const bar = document.createElement('div');
                bar.id = 'lss-kz-bar';
                bar.className = 'lsskc-bar';
                bar.style.cssText = 'position:sticky;top:0;z-index:1000';
                bar.innerHTML = `<span id="lss-kz-txt">Lade Anforderung …</span>
                    <button type="button" id="lss-kz-toggle" class="btn btn-xs btn-default" style="display:none;margin-left:10px"></button>
                    <button type="button" id="lss-kz-diag" class="btn btn-xs btn-default" style="margin-left:6px">Diagnose</button>
                    <pre id="lss-kz-log"></pre>`;
                (document.querySelector('#iframe-inside-container') || mountTarget()).prepend(bar);
                ctx.onCleanup(() => bar.remove());
                const txt = bar.querySelector('#lss-kz-txt');
                const toggle = bar.querySelector('#lss-kz-toggle');
                const logEl = bar.querySelector('#lss-kz-log');
                const log = t => { logEl.style.display = 'block'; logEl.textContent += t + '\n'; logEl.scrollTop = logEl.scrollHeight; };

                let reqs = hashJson('#lsskc=');
                // Warteschlangen-Modus: Position aus "#lsskc-q=N", Anforderung aus der Warteschlange
                const qm = location.hash.match(/^#lsskc-q=(\d+)/);
                const qPos = qm ? Number(qm[1]) : null;
                if (qPos !== null) {
                    const it = Q.items()[qPos];
                    if (it && Array.isArray(it.req)) reqs = it.req;
                    initQueueBar(qPos);
                }
                if (!Array.isArray(reqs)) {
                    // Seite direkt geöffnet (ohne Wartetab): Anforderung über Fahrzeugtyp ermitteln
                    try {
                        const r = await ctx.http.request('/api/vehicles/' + vid);
                        if (!r.ok) throw new Error('HTTP ' + r.status + ' (Fahrzeug)');
                        const j = await r.json();
                        const veh = j.vehicle || j;
                        const tid = typeOf(veh);
                        if (tid === undefined) throw new Error('Fahrzeugtyp nicht ermittelbar');
                        const types = await loadTypes();
                        reqs = requirements(tid, types[tid]);
                    } catch (e) { txt.textContent = 'Anforderung nicht ermittelbar: ' + e.message; return; }
                }
                if (!reqs.length) { txt.textContent = 'Dieses Fahrzeug braucht keine Ausbildung – kein Filter.'; return; }

                const need = reqs.map(r => r.need + '× ' + r.name).join(', ');
                const matchesEdus = edus => reqs.some(r => edus.some(e => matchEduName(r.name, e)));
                const tableRows = () => [...document.querySelectorAll('#personal_table tbody tr')].filter(tr => tr.querySelector('td'));
                const eduCol = () => [...document.querySelectorAll('#personal_table thead th')].findIndex(th => /ausbildung/i.test(th.textContent));

                function cellTokens(td) {
                    if (!td) return [];
                    const tmp = document.createElement('div');
                    tmp.innerHTML = td.innerHTML.replace(/<br\s*\/?>/gi, '\n');
                    return tmp.textContent.split(/[,;\n]+/).map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
                }
                function rowKeys(row) {
                    try { const k = JSON.parse(row.getAttribute('data-filterable-by') || '[]'); return Array.isArray(k) ? k : []; }
                    catch (e) { return []; }
                }
                // Lehrgangsschlüssel der benötigten Ausbildungen, aus dem Lehrgangsfilter des Spiels (Wert = Schlüssel, Text = Name)
                function wantedKeys() {
                    const out = new Set();
                    document.querySelectorAll('select.education-filter option').forEach(o => {
                        if (o.value === 'all' || o.value === 'no-education') return;
                        if (matchesEdus([o.textContent.trim()])) out.add(o.value);
                    });
                    return out;
                }
                function rowMatches(row, keys, col) {
                    if (rowKeys(row).some(k => keys.has(k))) return true;
                    const tds = row.querySelectorAll('td');
                    if (col >= 0) return matchesEdus(cellTokens(tds[col]));
                    return [...tds].some(td => matchesEdus(cellTokens(td)));      // Spalte nicht gefunden: alle Zellen prüfen
                }

                let filterOn = true;
                let obs = null, obsTarget = null, applyTimer = null;   // Beobachter der Personenliste (siehe unten)
                function apply() {
                    if (!alive) return;
                    const rows = tableRows();
                    const keys = wantedKeys();
                    const col = eduCol();
                    let shown = 0;
                    rows.forEach(row => {
                        const m = rowMatches(row, keys, col);
                        if (m) { shown++; row.style.boxShadow = 'inset 5px 0 0 #5cb85c'; } else row.style.boxShadow = '';
                        row.style.display = (filterOn && !m) ? 'none' : '';
                    });
                    toggle.style.display = rows.length ? '' : 'none';
                    toggle.textContent = filterOn ? 'Alle anzeigen' : 'Nur passende zeigen';
                    if (!rows.length) txt.textContent = '🎓 Benötigt: ' + need + ' – Personenliste nicht gefunden (lädt noch?). Bei Dauerzustand: Diagnose.';
                    else if (!shown) txt.textContent = '🎓 Benötigt: ' + need + ' – niemand mit dieser Ausbildung in der Wache (' + rows.length + ' Personen geprüft).';
                    else txt.textContent = '🎓 Benötigt: ' + need + ' – ' + shown + ' von ' + rows.length + ' Personen passen' + (filterOn ? ' (nur diese werden angezeigt).' : '.');
                    if (obs) obs.takeRecords();      // eigene Stil-Änderungen verwerfen, damit sich der Beobachter nicht selbst auslöst
                }
                toggle.addEventListener('click', () => { filterOn = !filterOn; apply(); });
                bar.querySelector('#lss-kz-diag').addEventListener('click', () => {
                    const rows = tableRows();
                    log('--- Diagnose --- Fahrzeug ' + vid + ', Anforderung: ' + need);
                    log('Zeilen: ' + rows.length + ', Spalte "Ausbildung": ' + eduCol() + ', passende Lehrgangsschlüssel: ' + JSON.stringify([...wantedKeys()]));
                    log('Lehrgangsfilter des Spiels: ' + JSON.stringify([...document.querySelectorAll('select.education-filter option')].map(o => o.value + '=' + o.textContent.trim())));
                    rows.slice(0, 3).forEach((r, i) => log('Zeile ' + (i + 1) + ': keys=' + JSON.stringify(rowKeys(r)) + ' Ausbildung=' + JSON.stringify(cellTokens(r.querySelectorAll('td')[eduCol()]))));
                });
                // Die Liste wird nach jeder Zuweisung per Ajax zeilenweise neu aufgebaut: auf Änderungen reagieren statt jede Sekunde neu zu prüfen.
                const schedule = () => { clearTimeout(applyTimer); applyTimer = setTimeout(apply, 150); };
                const attach = () => {
                    const tbl = document.getElementById('personal_table');
                    if (!tbl || obsTarget === tbl) return;
                    if (obs) obs.disconnect();
                    obs = new MutationObserver(schedule);
                    obs.observe(tbl, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class', 'data-filterable-by'] });
                    obsTarget = tbl;
                };
                ctx.interval(() => { attach(); apply(); }, 5000);      // Sicherheitsnetz, falls die Tabelle ersetzt wird
                attach();
                apply();
                ctx.onCleanup(() => {
                    if (obs) obs.disconnect();
                    clearTimeout(applyTimer);
                    tableRows().forEach(r => { r.style.display = ''; r.style.boxShadow = ''; });
                });
            }

            // Leiste "Fahrzeug x von n" mit Zurück / Weiter / Beenden; Pfeiltasten blättern in der Warteschlange
            function initQueueBar(pos) {
                ctx.addStyle(`
                    #lss-kq-bar { position:sticky; top:0; z-index:1001; display:flex; align-items:center; gap:8px; flex-wrap:wrap;
                        background:#1f3b1f; color:#e8f5e9; border:1px solid #2e6b2e; border-radius:10px; padding:8px 14px; margin:0 0 8px;
                        font:14px 'Segoe UI',sans-serif; }
                    #lss-kq-bar b { font-size:15px; }
                    #lss-kq-bar .kq-sp { flex:1; }
                    #lss-kq-bar .kq-hint { font-size:11px; opacity:.75; }
                `);
                const bar = document.createElement('div');
                bar.id = 'lss-kq-bar';
                bar.innerHTML = `<b id="lss-kq-pos"></b><span id="lss-kq-msg" class="kq-hint"></span><span class="kq-sp"></span>
                    <button type="button" class="btn btn-sm btn-default" id="lss-kq-prev">◀ Zurück</button>
                    <button type="button" class="btn btn-sm btn-success" id="lss-kq-next">Weiter ▶</button>
                    <button type="button" class="btn btn-sm btn-default" id="lss-kq-end" title="Warteschlange leeren">Beenden</button>
                    <span class="kq-hint">Pfeiltasten ← → blättern</span>`;
                (document.querySelector('#iframe-inside-container') || mountTarget()).prepend(bar);
                ctx.onCleanup(() => bar.remove());
                const $ = id => bar.querySelector('#' + id);
                let ended = false, finished = false;
                function update() {
                    if (ended || finished) return;
                    const n = Q.items().length;
                    const st = Q.state();
                    const skipped = Object.keys(st.skip || {}).length;
                    $('lss-kq-pos').textContent = 'Fahrzeug ' + (pos + 1) + ' von ' + n;
                    $('lss-kq-prev').disabled = pos <= 0;
                    const last = pos >= n - 1;
                    $('lss-kq-next').textContent = last ? 'Fertig ✓' : 'Weiter ▶';
                    $('lss-kq-msg').textContent = skipped ? '(' + skipped + ' nicht gefunden, übersprungen)' : '';
                }
                function next() {
                    if (ended || finished) return;
                    const n = Q.items().length;
                    if (pos < n - 1) { gotoPos(pos + 1); return; }
                    // letztes Fahrzeug: fertig – neue Käufe würden später "Weiter" wieder freigeben
                    finished = true;
                    const st = Q.state(); st.pos = n; Q.saveState(st);
                    $('lss-kq-pos').textContent = '✔ Fertig – alle ' + n + ' Fahrzeuge bearbeitet';
                    $('lss-kq-msg').textContent = 'Du kannst diesen Tab schließen. Neue Käufe erscheinen hier, solange er offen ist.';
                    $('lss-kq-next').disabled = true;
                    const wait = setInterval(() => {
                        if (!alive) { clearInterval(wait); return; }
                        if (Q.items().length > n) { clearInterval(wait); gotoPos(n); }
                    }, 2000);
                }
                function prev() { if (!ended && pos > 0) gotoPos(pos - 1); }
                $('lss-kq-next').addEventListener('click', next);
                $('lss-kq-prev').addEventListener('click', prev);
                $('lss-kq-end').addEventListener('click', () => {
                    Q.clear();
                    ended = true;
                    $('lss-kq-pos').textContent = 'Warteschlange beendet';
                    $('lss-kq-msg').textContent = 'Du kannst diesen Tab schließen.';
                    ['lss-kq-prev', 'lss-kq-next', 'lss-kq-end'].forEach(id => { $(id).disabled = true; });
                });
                // Vor dem Personalzuweiser abfangen (der blättert sonst durch alle Fahrzeuge der Wache)
                ctx.on(window, 'keydown', e => {
                    if (ended || e.ctrlKey || e.altKey || e.metaKey) return;
                    const t = e.target;
                    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
                    if (e.code !== 'ArrowRight' && e.code !== 'ArrowLeft') return;
                    e.preventDefault();
                    e.stopImmediatePropagation();
                    if (e.code === 'ArrowRight') next(); else prev();
                }, true);
                update();
                ctx.interval(() => { if (!ended) { Q.beat(); update(); } }, 2000);
                Q.beat();
            }

            if (/^\/buildings\/\d+\/vehicles\/new/.test(path)) initBuyPage();
            else if (/^\/vehicles\/\d+\/zuweisung/.test(path)) initAssignPage();
            else if (location.hash.indexOf('#lsskc-queue') === 0) initQueueWaitPage();
            else initWaitPage();
        },
    });


    // ======================================================================
    // MODUL 8: Einstellungsphase-Automat
    // Erneuert im Hintergrund die Einstellungsphase (Personal werben) aller Gebäude.
    // Läuft nur auf der Startseite (/), damit nicht jeder Tab/iframe mitarbeitet.
    // ======================================================================
    // KURZ ERKLÄRT
    //   Was es tut:   Startet die Einstellungsphase (Personal werben) aller Gebäude neu.
    //   Wann es lädt: Von selbst im Hintergrund, solange die Startseite offen ist. Ruft dabei jedes Gebäude einzeln ab.
    //   Braucht:      Gebäudeliste. Einstellungen unten links im Spiel.
    //   Anpassbar:    DEFAULTS (Suche nach "★ ANPASSBAR")
    register({
        id: 'hire',
        name: 'Einstellungsphase-Automat',
        description: 'Erneuert automatisch die Einstellungsphase (Personal werben) aller Gebäude.',
        where: 'Startseite',
        defaultEnabled: true,
        match: loc => loc.pathname === '/',

        init(ctx) {
            let alive = true;
            ctx.onCleanup(() => { alive = false; });

            const DEFAULTS = {
                // ★ ANPASSBAR: Startwerte. Sie gelten nur, solange im Spiel nichts eingestellt ist, dort geht es einfacher.
                days: 3,                 // 1, 2 oder 3 Tage werben
                requestGapMs: 700,       // Pause zwischen Requests
                runEveryH: 6,            // automatischer Durchlauf höchstens alle X Stunden
                dryRun: false,           // true = nur prüfen, nichts auslösen
                skipTypes: [4, 7, 14, 16], // Krankenhaus, Leitstelle, Bereitstellungsraum, Zellen
            };
            const clamp = (v, lo, hi, def) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def; };
            const HOUR = 3600 * 1000;
            const sleep = ms => new Promise(r => setTimeout(r, ms));
            const log = (...a) => console.log('[Toolbox/Einstellungsphase]', ...a);

            // Gespeicherte Werte prüfen: ein leeres Feld (0) hätte sonst z. B. Intervall 0 h bedeutet
            const getCfg = () => {
                const c = Object.assign({}, DEFAULTS, ctx.get('cfg', {}));
                c.days = Math.round(clamp(c.days, 1, 3, DEFAULTS.days));
                c.runEveryH = clamp(c.runEveryH, 1, 48, DEFAULTS.runEveryH);
                c.requestGapMs = clamp(c.requestGapMs, 300, 10000, DEFAULTS.requestGapMs);
                c.dryRun = !!c.dryRun;
                // Immer die Liste von oben: Bis 2.3.10.0 wurde eine ältere mitgespeichert, die Rettungs- und Polizeihubschrauber ausließ
                c.skipTypes = DEFAULTS.skipTypes;
                return c;
            };
            const setCfg = c => ctx.set('cfg', c);

            // Abrufe in Folge, bei denen das Spiel überlastet war oder nicht geantwortet hat. Ab MAX_FAILS bricht der Durchlauf ab.
            const MAX_FAILS = 3;
            let failsInRow = 0;
            async function getText(url, acts = false) {
                try {
                    const res = await ctx.http.request(url, {}, { tries: 3, acts });
                    const text = await res.text();
                    failsInRow = res.status >= 500 ? failsInRow + 1 : 0;
                    return { ok: res.ok, status: res.status, text };
                } catch (e) { failsInRow++; throw e; }
            }

  async function processBuilding(b, force, state, cfg) {
    if (!force && state[b.id] && state[b.id] > Date.now()) return 'übersprungen (noch nicht fällig)';
    const tag = ' [Typ ' + b.building_type + ']';

    const page = await getText('/buildings/' + b.id + '/hire');
    if (!page.ok) {
        // Vorübergehende Serverfehler (429/5xx) nicht für 24 h merken
        if (page.status !== 429 && page.status < 500) state[b.id] = Date.now() + 24 * HOUR;
        return 'keine Werbe-Seite (' + page.status + ')' + tag;
    }

    const run = page.text.match(/läuft noch\s+(\d+)\s+Tag/);
    if (run) {
        const days = parseInt(run[1], 10);
        state[b.id] = Date.now() + Math.max(12 * HOUR, (days - 1) * 24 * HOUR);
        return 'läuft noch ' + days + ' Tag(e)';
    }

    const re = new RegExp('/buildings/' + b.id + '/hire_do/(\\d+)', 'g');
    const avail = [...page.text.matchAll(re)].map(m => parseInt(m[1], 10));
    if (!avail.length) {
        state[b.id] = Date.now() + 24 * HOUR;
        log('Kein Start-Link', b.caption, tag, page.text.replace(/\s+/g, ' ').slice(0, 800));
        return 'kein Start-Link gefunden' + tag;
    }
    const d = avail.filter(n => n <= cfg.days).sort((x, y) => y - x)[0] || Math.min(...avail);
    const startUrl = '/buildings/' + b.id + '/hire_do/' + d;
    if (cfg.dryRun) return 'würde ' + startUrl + ' auslösen';

    await getText(startUrl, true);
    await sleep(300);

    const check = await getText('/buildings/' + b.id + '/hire');
    if (!check.ok) return 'Start ausgelöst, Kontrolle fehlgeschlagen (' + check.status + ')' + tag;
    if (/läuft noch/.test(check.text) || !check.text.includes(startUrl)) {
        state[b.id] = Date.now() + Math.max(12 * HOUR, (d - 1) * 24 * HOUR);
        return 'NEU GESTARTET (' + d + ' Tage)';
    }
    log('Nicht bestätigt', b.caption, tag, check.text.replace(/\s+/g, ' ').slice(0, 800));
    return 'Start ausgelöst, aber nicht bestätigt!' + tag;
}

            let running = false;
            let onStatus = () => {};

            async function runAll(force) {
                if (running || !alive) return;
                if (Date.now() - ctx.get('lock', 0) < 15 * 60 * 1000) {          // anderer Tab arbeitet gerade
                    if (force) onStatus('Ein anderer Tab prüft gerade – bitte später erneut versuchen.');
                    return;
                }
                running = true;
                ctx.set('lock', Date.now());
                const cfg = getCfg();
                try {
                    onStatus('Lade Gebäudeliste …');
                    const buildings = (await ctx.api.buildings()).filter(b => !cfg.skipTypes.includes(b.building_type));
                    const state = ctx.get('state', {});
                    let started = 0, active = 0, other = 0;
                    failsInRow = 0;

                    for (let i = 0; i < buildings.length && alive; i++) {
                        const b = buildings[i];
                        onStatus('Prüfe ' + (i + 1) + '/' + buildings.length + ': ' + b.caption);
                        let result;
                        try { result = await processBuilding(b, force, state, cfg); }
                        catch (e) { result = 'Fehler: ' + e.message; }
                        if (result.startsWith('NEU')) started++;
                        else if (result.startsWith('läuft')) active++;
                        else other++;
                        if (!result.startsWith('übersprungen')) {
                            log(b.caption, '→', result);
                            ctx.set('state', state);
                            ctx.set('lock', Date.now());
                            if (failsInRow >= MAX_FAILS) {                // gilt nicht als erledigt: der nächste Versuch kommt von selbst
                                onStatus('Abgebrochen: Das Spiel antwortet gerade nicht. Neuer Versuch in höchstens 30 Minuten.');
                                log('Abgebrochen nach ' + failsInRow + ' Fehlern in Folge', { started, active, other });
                                return;
                            }
                            await sleep(cfg.requestGapMs);
                        }
                    }
                    ctx.set('state', state);
                    if (!alive) return;   // mittendrin ausgeschaltet: Lauf gilt nicht als erledigt
                    ctx.set('last_run', Date.now());
                    onStatus('Fertig: ' + started + ' neu gestartet, ' + active + ' laufen, ' + other + ' sonstige');
                    log('Fertig', { started, active, other });
                } catch (e) {
                    onStatus('Fehler: ' + e.message);
                    log(e);
                } finally {
                    ctx.set('lock', 0);
                    running = false;
                }
            }

            const isDue = () => Date.now() - ctx.get('last_run', 0) > getCfg().runEveryH * HOUR;

            // ── kleines Einstellungs-Panel (Schaltfläche unten links auf der Startseite) ──
            const box = document.createElement('div');
            box.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:9999;font:12px "Segoe UI",sans-serif;color:#e8eaf6';
            const cfg0 = getCfg();
            box.innerHTML =
                '<button type="button" class="btn btn-xs btn-default" id="tb-hire-toggle">👥 Einstellungsphase</button>' +
                '<div id="tb-hire-panel" style="display:none;margin-top:4px;background:#1a1a2e;border:1px solid #2d2d5e;border-radius:8px;padding:8px 10px">' +
                '<label>Tage werben: <select data-k="days">' +
                [1, 2, 3].map(d => '<option value="' + d + '"' + (cfg0.days === d ? ' selected' : '') + '>' + d + '</option>').join('') +
                '</select></label><br>' +
                '<label>Intervall (Std.): <input type="number" min="1" max="48" data-k="runEveryH" value="' + cfg0.runEveryH + '" style="width:50px"></label><br>' +
                '<label>Pause (ms): <input type="number" min="300" step="100" data-k="requestGapMs" value="' + cfg0.requestGapMs + '" style="width:70px"></label><br>' +
                '<label><input type="checkbox" data-k="dryRun"' + (cfg0.dryRun ? ' checked' : '') + '> Testlauf (nichts auslösen)</label><br>' +
                '<button type="button" class="btn btn-xs btn-default" id="tb-hire-run">Jetzt alle prüfen</button>' +
                '<div id="tb-hire-status" style="margin-top:4px;font-size:11px;opacity:.8">bereit</div></div>';
            document.body.appendChild(box);
            ctx.onCleanup(() => box.remove());

            const panel = box.querySelector('#tb-hire-panel');
            const statusEl = box.querySelector('#tb-hire-status');
            onStatus = t => { statusEl.textContent = t; };
            box.querySelector('#tb-hire-toggle').addEventListener('click', () => {
                panel.style.display = panel.style.display === 'none' ? '' : 'none';
            });
            panel.addEventListener('change', e => {
                const k = e.target.dataset && e.target.dataset.k;
                if (!k) return;
                const c = ctx.get('cfg', {});
                c[k] = e.target.type === 'checkbox' ? e.target.checked : Number(e.target.value);
                setCfg(c);
                if (e.target.type !== 'checkbox') e.target.value = getCfg()[k];   // ungültige Eingabe sichtbar korrigieren
            });
            box.querySelector('#tb-hire-run').addEventListener('click', () => runAll(true));

            // ── automatischer Durchlauf ──
            setTimeout(() => { if (alive && isDue()) runAll(false); }, 8000);
            ctx.interval(() => { if (isDue()) runAll(false); }, 30 * 60 * 1000);
        },
    });
    // ======================================================================
    // MODUL 9: Personalzuweiser (BOS-Ernie / leeSalami, v2.6.8)
    // BSD-3-Clause, siehe LIZENZEN am Dateianfang.
    // ======================================================================
    // KURZ ERKLÄRT
    //   Was es tut:   Weist auf der Zuweisungsseite passendes Personal zu (Haken-Knopf oder Taste K) und hebt es wieder auf (L).
    //   Wann es lädt: Nur nach Klick oder Taste. Ein Klick weist dabei mehrere Leute zu.
    //   Braucht:      Typdaten. Basiert auf fremdem Script, möglichst nicht verändern.
    //   Anpassbar:    die vier Tasten (…_HOTKEY) (Suche nach "★ ANPASSBAR")
    register({
        id: 'personalzuweiser',
        name: 'Personalzuweiser',
        description: 'Weist Personal passend zu Fahrzeugtyp und Ausbildung zu (Tastenkürzel K/L, Pfeiltasten).',
        where: 'Fahrzeug-Zuweisung und Wachenansicht',
        match: loc => /^\/vehicles\/\d+\/zuweisung$/.test(loc.pathname) || /^\/buildings\/\d+$/.test(loc.pathname),
        init(ctx) {
            const unsafeWindow = window;
            const previousPersonnelInit = unsafeWindow.personnelInit;
            // Tastenkürzel nicht auslösen, wenn gerade in ein Feld getippt wird oder Strg/Alt/Meta gedrückt ist
            // (früher löste z. B. ein "k" im Suchfeld die Zuweisung aus, Pfeiltasten im Feld wechselten das Fahrzeug)
            const isTyping = e => {
                if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return true;
                const t = e.target;
                return !!(t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)));
            };
            ctx.onCleanup(() => {
                document.getElementById('vehicle-assigner-button-group')?.remove();
                document.getElementById('vehicle-assigner-unknown')?.remove();
                if (previousPersonnelInit === undefined) delete unsafeWindow.personnelInit;
                else unsafeWindow.personnelInit = previousPersonnelInit;
            });
            (async function () {
              'use strict';

              // You can customize the hotkeys according to your needs. Helpful tool to find the codes: https://www.toptal.com/developers/keycode
              // ★ ANPASSBAR: Tasten für Zuweisen, Zurücksetzen und Blättern, z. B. 'KeyJ' für J.
              const ASSIGN_PERSONNEL_HOTKEY = 'KeyK';
              const RESET_PERSONNEL_HOTKEY = 'KeyL';
              const PREVIOUS_HOTKEY = 'ArrowLeft';
              const NEXT_HOTKEY = 'ArrowRight';

              const CUSTOM_VEHICLE_TRAINING = {
                150: { 'no_training': true },
              };

              // ★ ANPASSBAR: Bei diesen Fahrzeugtypen tauscht "Zuweisen" schon zugewiesene Leute ohne passende Ausbildung gegen
              // freie Ausgebildete aus. 79/80 SEK, 81/82 MEK, 122 LKW 7 Lbw (FGr E).
              const REPLACE_UNTRAINED_TYPES = [79, 80, 81, 82, 122];

              let running = false;

              if (document.getElementById('personal_table')) {
                ctx.on(document, 'keydown', (e) => {
                  if (isTyping(e)) return;
                  if (e.code === ASSIGN_PERSONNEL_HOTKEY) {
                    assign();
                  } else if (e.code === RESET_PERSONNEL_HOTKEY) {
                    reset();
                  }
                });

                if (document.querySelector('.btn-group.pull-right:has(a[href^="/vehicles/"][href$="/zuweisung"])') !== null) {
                  ctx.on(document, 'keydown', (e) => {
                  if (isTyping(e)) return;
                    if (e.code === PREVIOUS_HOTKEY) {
                      const previousVehicleButton = getVehicleNavigationButton(1);

                      if (previousVehicleButton !== null) {
                        previousVehicleButton.click();
                      }
                    } else if (e.code === NEXT_HOTKEY) {
                      const nextVehicleButton = getVehicleNavigationButton(2);

                      if (nextVehicleButton !== null) {
                        nextVehicleButton.click();
                      }
                    }
                  });
                }
              } else if (document.getElementById('building-navigation-container') !== null) {
                ctx.on(document, 'keydown', (e) => {
                  if (isTyping(e)) return;
                  if (e.code === PREVIOUS_HOTKEY) {
                    const previousBuildingButton = getBuildingNavigationButton(1);

                    if (previousBuildingButton !== null) {
                      previousBuildingButton.click();
                    }
                  } else if (e.code === NEXT_HOTKEY) {
                    const nextBuildingButton = getBuildingNavigationButton(3);
                    if (nextBuildingButton !== null) {
                      nextBuildingButton.click();
                    }
                  }
                });

                return;
              } else {
                return;
              }

              updatePersonalCount();
              const csrfToken = document.querySelector('meta[name=csrf-token]')?.content;

              if (!csrfToken) {
                return;
              }

              let vehicleTypes = {};   // Typ-ID -> Fahrzeugtyp
              const loadingText = I18n.t('common.loading');
              addButtonGroup();
              ctx.api.vehicleTypes().then(types => {
                vehicleTypes = types;
                const typeId = document.getElementById('back_to_vehicle')?.getAttribute('vehicle_type_id');
                if (typeId) warnUnknownType(parseInt(typeId, 10));
              });

              // Hinweis statt stillem Nichtstun, wenn der Fahrzeugtyp in den eingebauten Typdaten fehlt
              function warnUnknownType(typeId) {
                if (!Number.isInteger(typeId) || vehicleTypes[typeId] || typeId in CUSTOM_VEHICLE_TRAINING || document.getElementById('vehicle-assigner-unknown')) return;
                const note = document.createElement('div');
                note.id = 'vehicle-assigner-unknown';
                note.className = 'alert alert-warning';
                note.textContent = `⚠ Fahrzeugtyp ${typeId} ist der Toolbox noch unbekannt. Automatisch zuweisen geht erst nach einem Update, bitte das Personal selbst auswählen.`;
                document.getElementById('personal_table').before(note);
                ctx.api.noteTypes('vehicles', [typeId]);
              }

              async function assign() {
                if (running) {
                  return;
                }

                running = true;
                try {
                  await assignInner();
                } catch (e) {
                  ctx.error('Zuweisung fehlgeschlagen:', e);
                } finally {
                  running = false;   // früher blieb "running" nach einem Fehler dauerhaft gesetzt -> K und Knopf taten nichts mehr
                }
              }

              async function assignInner() {
                const assignedPersonsElement = getAssignedPersonsElement();
                if (!assignedPersonsElement) return;
                const numberOfAssignedPersonnel = parseInt(assignedPersonsElement.innerText, 10);
                const vehicleCapacity = parseInt(assignedPersonsElement.parentElement.firstElementChild.innerText, 10);

                let numberOfPersonnelToAssign = vehicleCapacity - numberOfAssignedPersonnel;
                const vehicleTypeId = await getVehicleTypeId();

                const replaceUntrained = REPLACE_UNTRAINED_TYPES.includes(vehicleTypeId);
                vehicleTypes = await ctx.api.vehicleTypes();
                warnUnknownType(vehicleTypeId);

                if (replaceUntrained) {
                  numberOfPersonnelToAssign += await swapUntrained(vehicleTypeId, numberOfPersonnelToAssign);
                }

                if (numberOfPersonnelToAssign > 0 && vehicleTypeId !== null) {
                  const vehicleTraining = await getIdentifierByVehicleTypeId(vehicleTypeId);

                  if (vehicleTraining === null) {
                    await personnelAssigned();
                    return;
                  }

                  const trainingCount = Object.keys(vehicleTraining).length;

                  if (trainingCount === 0) {
                    await personnelAssigned();
                    return;
                  }

                  if (trainingCount !== 1 || !('no_training' in vehicleTraining)) {
                    const rowsWithTraining = document.querySelectorAll('tbody tr:not([data-filterable-by="[]"]):has(a.btn-success):not(:has(span[data-education-key]))');
                    const sortedRowsWithTraining = sortRows(rowsWithTraining);
                    // Beim Tausch blieben genug freie Leute für die leeren Plätze übrig: sie kommen vor denen aus anderen Fahrzeugen dran
                    if (replaceUntrained) sortedRowsWithTraining.sort((a, b) => isBoundElsewhere(a) - isBoundElsewhere(b));

                    for (let i = 0, n = sortedRowsWithTraining.length; i < n; i++) {
                      let hasIdentifier = true;
                      let currentIdentifier = null;

                      for (const educationIdentifier in vehicleTraining) {
                        if (educationIdentifier === 'no_training') {
                          continue;
                        }

                        const rowHasTraining = sortedRowsWithTraining[i].dataset.filterableBy.includes('"' + educationIdentifier + '"');

                        if (vehicleTraining[educationIdentifier] === true && !rowHasTraining) {
                          hasIdentifier = false;
                        } else if (typeof vehicleTraining[educationIdentifier] === 'number') {
                          if (!rowHasTraining || vehicleTraining[educationIdentifier] <= 0) {
                            hasIdentifier = false;
                          } else {
                            hasIdentifier = true;
                            currentIdentifier = educationIdentifier;
                            break;
                          }
                        }
                      }

                      if (!hasIdentifier) {
                        continue;
                      }

                      if (await changeAssignment(sortedRowsWithTraining[i].querySelector('a.btn-success'))) {
                        numberOfPersonnelToAssign--;

                        if (currentIdentifier) {
                          vehicleTraining[currentIdentifier]--;
                        }

                        if (numberOfPersonnelToAssign === 0) {
                          break;
                        }

                        await new Promise(r => setTimeout(r, 5));
                      }
                    }
                  }
                  if (numberOfPersonnelToAssign === 0) {
                    await personnelAssigned();
                    return;
                  }

                  if ('no_training' in vehicleTraining) {
                    if (typeof vehicleTraining['no_training'] === 'number') {
                      numberOfPersonnelToAssign = Math.min(numberOfPersonnelToAssign, vehicleTraining['no_training']);
                    }

                    await assignPersonsWithoutTraining(numberOfPersonnelToAssign);
                  }
                }

                await personnelAssigned();
              }

              // An ein anderes Fahrzeug gebunden?
              function isBoundElsewhere(row) {
                return [...row.querySelectorAll('a[href*="/vehicles/"]:not([personal_id])')]
                  .some(a => !a.getAttribute('href').endsWith('/' + getVehicleId()));
              }

              // Tauscht Leute ohne passende Ausbildung einzeln gegen freie Ausgebildete aus. Frei = nicht im Lehrgang und an kein
              // anderes Fahrzeug gebunden. Für leere Plätze bleiben genug Freie übrig. Klappt ein Tausch nicht, kommt die vorherige
              // Person zurück und der Tausch endet. Gibt die Zahl der Plätze zurück, die dabei doch leer geblieben sind (0 oder 1).
              async function swapUntrained(vehicleTypeId, emptySeats) {
                const training = await getIdentifierByVehicleTypeId(vehicleTypeId) || {};
                const keys = Object.keys(training).filter(key => training[key] === true && key !== 'no_training');
                if (!keys.length) return 0;

                const isTrained = row => keys.every(key => (row.dataset.filterableBy || '').includes('"' + key + '"'));
                const rows = [...document.querySelectorAll('#personal_table tbody tr')];
                const free = sortRows(rows.filter(row => isTrained(row) && row.querySelector('a.btn-success')
                  && !row.querySelector('span[data-education-key]') && !isBoundElsewhere(row)));
                const untrained = rows.filter(row => row.querySelector('.btn-assigned') && !isTrained(row));
                const pause = () => new Promise(r => setTimeout(r, 5));

                for (let i = 0, n = Math.min(untrained.length, free.length - emptySeats); i < n; i++) {
                  if (!await changeAssignment(untrained[i].querySelector('.btn-assigned'))) return 0;
                  await pause();
                  if (!await changeAssignment(free[i].querySelector('a.btn-success'))) {
                    await pause();
                    return await changeAssignment(untrained[i].querySelector('a.btn-success')) ? 0 : 1;
                  }
                  await pause();
                }
                return 0;
              }

              async function personnelAssigned() {
                const counterElement = document.getElementById('count_personal');
                const vehicleCapacity = parseInt(counterElement.parentElement.firstElementChild.innerText, 10);

                if (parseInt(counterElement.innerText, 10) !== vehicleCapacity) {
                  if (unsafeWindow.resetIncompleteVehicles) {
                    await resetInner();   // reset() selbst würde abbrechen, weil die Zuweisung noch läuft
                  }
                  document.dispatchEvent(new CustomEvent('personnel-assignment-incomplete'));
                } else {
                  document.dispatchEvent(new CustomEvent('personnel-assignment-complete'));
                }

                document.dispatchEvent(new CustomEvent('personnel-assigned'));
              }


              async function assignPersonsWithoutTraining(amount) {
                const rowsWithoutTraining = document.querySelectorAll('tbody tr[data-filterable-by="[]"]:has(a.btn-success):not(:has(span[data-education-key]))');
                const sortedRowsWithoutTraining = sortRows(rowsWithoutTraining);

                for (let i = 0, n = sortedRowsWithoutTraining.length; i < n; i++) {
                  if (await changeAssignment(sortedRowsWithoutTraining[i].querySelector('a.btn-success'))) {
                    amount--;

                    if (amount === 0) {
                      break;
                    }

                    await new Promise(r => setTimeout(r, 5));
                  }
                }
              }

              async function changeAssignment(button) {
                if (button) {
                  const personalId = button.getAttribute('personal_id');
                  const personalElement = document.getElementById(`personal_${personalId}`);
                  if (!personalElement) return false;
                  const before = personalElement.innerHTML;   // bei Fehlern wiederherstellen, sonst bleibt der Ladetext stehen
                  personalElement.innerHTML = `<td colspan="4">${loadingText}</td>`;

                  try {
                    const response = await fetch(button.href, {
                      method: 'POST',
                      headers: {
                        'content-type': 'application/x-www-form-urlencoded; charset=UTF-8',
                        'x-csrf-token': csrfToken,
                        'x-requested-with': 'XMLHttpRequest',
                      },
                    });

                    if (!response.ok) {
                      personalElement.innerHTML = before;
                      return false;
                    }

                    personalElement.innerHTML = await response.text();
                    updatePersonalCount();

                    return true;
                  } catch (e) {
                    personalElement.innerHTML = before;
                    return false;
                  }
                }

                return false
              }

              function updatePersonalCount() {
                const counterElement = document.getElementById('count_personal');

                if (!counterElement) {
                  return;
                }

                const counter = document.querySelectorAll('.btn-assigned').length;
                const vehicleCapacity = parseInt(counterElement.parentElement.firstElementChild.innerText, 10);
                counterElement.innerText = String(counter);

                if (counter !== vehicleCapacity) {
                  counterElement.classList.remove('label-success');
                  counterElement.classList.add('label-warning');
                } else {
                  counterElement.classList.remove('label-warning');
                  counterElement.classList.add('label-success');
                }
              }

              function sortRows(rows) {
                const vehicleId = getVehicleId();

                return Array.from(rows)
                  .sort((a, b) => {
                    const aEducationLength = a.dataset.filterableBy.split(',').length - 1;
                    const bEducationLength = b.dataset.filterableBy.split(',').length - 1;
                    const aInVehicle = a.querySelector('td:nth-child(3) a')?.href?.endsWith('/' + vehicleId);
                    const bInVehicle = b.querySelector('td:nth-child(3) a')?.href?.endsWith('/' + vehicleId);

                    if (aEducationLength < bEducationLength) {
                      return -1;
                    } else if (aEducationLength > bEducationLength) {
                      return 1;
                    } else if ((aInVehicle === true && !bInVehicle) || (aInVehicle === undefined && bInVehicle === false)) {
                      return -1;
                    } else if (aInVehicle === bInVehicle) {
                      return 0;
                    } else {
                      return 1;
                    }
                });
              }

              async function reset() {
                if (running) {
                  return;
                }

                running = true;
                try {
                  await resetInner();
                } catch (e) {
                  ctx.error('Zurücksetzen fehlgeschlagen:', e);
                } finally {
                  running = false;
                  document.dispatchEvent(new CustomEvent('personnel-reset'));
                }
              }

              async function resetInner() {
                const selectButtons = document.getElementsByClassName('btn btn-default btn-assigned');

                // Since the click event removes the button from the DOM, only every second item would be clicked.
                // To prevent this, the loop is executed backwards.
                for (let i = selectButtons.length - 1; i >= 0; i--) {
                  await changeAssignment(selectButtons[i]);
                  await new Promise(r => setTimeout(r, 5));
                }
              }

              function assignClickEvent(event) {
                assign();
                event.preventDefault();
              }

              function resetClickEvent(event) {
                reset();
                event.preventDefault();
              }

              function getAssignedPersonsElement() {
                return document.getElementById("count_personal");
              }

              function addButtonGroup() {
                const okIcon = document.createElement("span");
                okIcon.className = "glyphicon glyphicon-ok";

                const assignButton = document.createElement("button");
                assignButton.type = "button";
                assignButton.className = "btn btn-default";
                assignButton.id = "assign_personnel";
                assignButton.appendChild(okIcon);
                assignButton.addEventListener("click", assignClickEvent);

                const resetIcon = document.createElement("span");
                resetIcon.className = "glyphicon glyphicon-trash";

                const resetButton = document.createElement("button");
                resetButton.type = "button";
                resetButton.className = "btn btn-default";
                resetButton.id = "reset_assigned_personnel";
                resetButton.appendChild(resetIcon);
                resetButton.addEventListener("click", resetClickEvent);

                const buttonGroup = document.createElement("div");
                buttonGroup.id = "vehicle-assigner-button-group";
                buttonGroup.className = "btn-group";
                buttonGroup.style.marginLeft = "5px";
                buttonGroup.appendChild(assignButton);
                buttonGroup.appendChild(resetButton);

                // Append button group to element with class "vehicles-education-filter-box"
                const filterBox = document.getElementsByClassName("vehicles-education-filter-box")[0];
                if (filterBox) filterBox.appendChild(buttonGroup);
              }

              function getVehicleId() {
                return window.location.pathname.split("/")[2];
              }

              /**
               * @return {number|null}
               */
              async function getVehicleTypeId() {
                const vehicleTypeId = document.getElementById('back_to_vehicle')?.getAttribute('vehicle_type_id');

                if (vehicleTypeId) {
                  return parseInt(vehicleTypeId, 10);
                }

                const vehicleId = getVehicleId();
                try {
                  const response = await fetch(`/api/v2/vehicles/${vehicleId}`);

                  if (response.ok) {
                    return (await response.json()).result.vehicle_type;
                  }
                } catch (e) {
                  return null;
                }

                return null;
              }

              function getVehicleNavigationButton(number) {
                return document.querySelector('.btn-group.pull-right:has(a[href^="/vehicles/"][href$="/zuweisung"]) > a[href^="/vehicles/"][href$="/zuweisung"]:nth-child(' + number + ')')
              }

              function getBuildingNavigationButton(number) {
                return document.querySelector('#building-navigation-container:has(a[href^="/buildings/"]) > a[href^="/buildings/"]:nth-child(' + number + ')')
              }

              /**
               * @return {{}|null}
               */
              async function getIdentifierByVehicleTypeId(vehicleTypeId, allowTrailer = false, maxPersonnel = null) {
                if (vehicleTypeId in CUSTOM_VEHICLE_TRAINING) {
                  return CUSTOM_VEHICLE_TRAINING[vehicleTypeId];
                }

                const vehicle = vehicleTypes[vehicleTypeId];

                if (!vehicle || (allowTrailer === false && vehicle['isTrailer'] === true)) {
                  return null;
                }

                if (maxPersonnel === null) {
                  maxPersonnel = vehicle['maxPersonnel'];
                }

                if (!('training' in vehicle['staff'])) {
                  const vehicles = vehicleTypes;
                  for (const vehicleId in vehicles) {
                    if ('tractiveVehicles' in vehicles[vehicleId] && vehicles[vehicleId]['tractiveVehicles'].includes(vehicleTypeId) && 'training' in vehicles[vehicleId]['staff'] && vehicles[vehicleId]['tractiveVehicles'].length <= 5) {
                      return getIdentifierByVehicleTypeId(parseInt(vehicleId, 10), true, maxPersonnel);
                    }
                  }

                  return { 'no_training': true };
                }

                const trainings = vehicle['staff']['training'][Object.keys(vehicle['staff']['training'])[0]];
                const trainingKeys = Object.keys(trainings);
                const trainingsCount = trainingKeys.length;
                let training = {};
                let personnelToTrain = 0;
                let trainingAtScene = 0;
                let isHelicopter = trainingKeys.some(key => key.includes('helicopter'));

                if ('trainingAtScene' in vehicle['staff']) {
                  trainingAtScene = vehicle['staff']['trainingAtScene'];
                }

                for (let i = 0; i < trainingsCount; i++) {
                  let trainingCount = trainingAtScene;

                  if (trainingCount >= maxPersonnel || isHelicopter) {
                    trainingCount = true;
                  } else if (trainingCount === 0) {
                    trainingCount = trainings[trainingKeys[i]][Object.keys(trainings[trainingKeys[i]])[0]];
                  }

                  if (trainingCount !== true && trainingsCount === 1 && trainingCount < maxPersonnel && trainingKeys[i] !== 'notarzt') {
                    trainingCount = true;
                  }

                  if (trainingCount === true) {
                    personnelToTrain = maxPersonnel;
                  } else {
                    personnelToTrain += trainingCount;
                  }

                  training[trainingKeys[i]] = trainingCount;
                }

                if (personnelToTrain < maxPersonnel) {
                  training['no_training'] = maxPersonnel - personnelToTrain;
                }

                return training;
              }

              document.dispatchEvent(new CustomEvent('personnel-init'));
              unsafeWindow.personnelInit = true;
            })();
        },
    });

    // ======================================================================
    // MODUL 10: Personalbeschaffer / Personal-Übersicht (BOS-Ernie / Gr1su, v3.1.0)
    // BSD-3-Clause, siehe LIZENZEN am Dateianfang.
    // ======================================================================
    // KURZ ERKLÄRT
    //   Was es tut:   Personalübersicht und Ausbildungsfilter auf der Personalseite einer Wache, Anwerbung für die BePo.
    //   Wann es lädt: Auf der Personalseite (/hire).
    //   Braucht:      Personenauswahl des Spiels. Basiert auf fremdem Script, möglichst nicht verändern.
    //   Anpassbar:    nichts im Code
    register({
        id: 'personalbeschaffer',
        name: 'Personalbeschaffer & Personalübersicht',
        description: 'Personalübersicht und Qualifikationsfilter auf Wachen; automatische Anwerbung auf BePo.',
        where: 'Wachen-Personal-Seite (/buildings/…/hire)',
        match: loc => /^\/buildings\/\d+\/hire$/.test(loc.pathname),
        init(ctx) {
            const initialPanelStates = [...document.querySelectorAll('.panel-body')].map(el => [el, el.classList.contains('hidden')]);
            ctx.onCleanup(() => {
                document.getElementById('lsstb-bepo-qualification-toolbar')?.remove();
                document.getElementById('lsstb-bepo-footer')?.remove();
                document.querySelectorAll('.personnel-info-button, .personnel-select-button, .personnel-reset-button, .personnel-overview').forEach(el => { const parent = el.parentElement; el.remove(); if (parent?.classList.contains('btn-group') && !parent.children.length) parent.remove(); });
                document.querySelectorAll('.personal-select-heading').forEach(el => el.replaceWith(el.cloneNode(true)));
                initialPanelStates.forEach(([el, wasHidden]) => { if (el.isConnected) el.classList.toggle('hidden', wasHidden); });
            });
            /* global $, loadedBuildings */

            (function () {
              'use strict';

              const minimalRemainingPersonnelInPoliceStation = 34;

              // Pseudo-Key für Personal ohne jede Ausbildung (weder fertig noch im Unterricht) – BePo-Ist-Stand
              const NO_EDUCATION_KEY = '__no_education__';

              // ── BePo-spezifisch: Soll-Werte pro Qualifikation (nur für Auto-Anwerbung auf BePo-Wachen) ──
              // key: null = Personal ohne jede Ausbildung
              const personnelSettingsInternal = [
                { caption: "Ohne Ausbildung",            key: null,                     numberOfRequiredPersonnel: 83  },
                { caption: "Hundeführer (Schutzhund)",   key: "k9",                     numberOfRequiredPersonnel: 6   },
                { caption: "Hundertschaftsführer (FüKw)",key: "police_fukw",            numberOfRequiredPersonnel: 15  },
                { caption: "MEK",                        key: "police_mek",             numberOfRequiredPersonnel: 42  },
                { caption: "SEK",                        key: "police_sek",             numberOfRequiredPersonnel: 42  },
                { caption: "Reiterstaffel",              key: "police_horse",           numberOfRequiredPersonnel: 24  },
                { caption: "Wasserwerfer",               key: "police_wasserwerfer",    numberOfRequiredPersonnel: 15  },
                { caption: "Zugführer (leBefKw)",        key: "police_einsatzleiter",   numberOfRequiredPersonnel: 12  },
                { caption: "Lautsprecheroperator",       key: "police_speaker_operator",numberOfRequiredPersonnel: 5   },
              ];

              const originalRequiredByKey = {};
              personnelSettingsInternal.forEach(s => { originalRequiredByKey[s.key] = s.numberOfRequiredPersonnel; });

              // Effektiver Bedarf nach Abzug des Ist-Stands (BePo)
              const effectiveNeeds = {};

              const personnelSettingsProxy = personnelSettingsInternal.map(setting => {
                return new Proxy({ ...setting, numberOfSelectedPersonnel: 0 }, {
                  set(target, prop, value) {
                    target[prop] = value;
                    if (prop === 'numberOfSelectedPersonnel') {
                      updateFooter(target.key, value);
                    }
                    return true;
                  }
                });
              });

              // ── Bekannte, schöne Bezeichnungen für Qualifikations-Keys (Fallback: automatisch generiert) ──
              const KNOWN_CAPTIONS = {
                k9: "Hundeführer (Schutzhund)",
                police_fukw: "Hundertschaftsführer (FüKw)",
                police_mek: "MEK",
                police_sek: "SEK",
                police_horse: "Reiterstaffel",
                police_wasserwerfer: "Wasserwerfer",
                police_einsatzleiter: "Zugführer (leBefKw)",
                police_speaker_operator: "Lautsprecheroperator",
              };

              // ─── HTML-Fragment-Cache ───────────────────────────────────────────────────
              const hrefHtmlCache = new Map(); // href -> Promise<string html>

              function fetchHrefCached(href) {
                if (!hrefHtmlCache.has(href)) {
                  const p = Promise.resolve($.get(href));
                  // Fehlgeschlagene Abrufe nicht dauerhaft merken, sonst klappt ein erneuter Versuch nie
                  p.catch(() => { if (hrefHtmlCache.get(href) === p) hrefHtmlCache.delete(href); });
                  hrefHtmlCache.set(href, p);
                }
                return hrefHtmlCache.get(href);
              }

              // ─── Ist-Stand der BePo-Wache laden (nur BePo-Auto-Anwerbung) ─────────────

              async function fetchIstStand(buildingId) {
                const html = await $.get(`/buildings/${buildingId}/personals`);
                const doc = new DOMParser().parseFromString(html, 'text/html');
                const rows = doc.querySelectorAll('#personal_table tr[data-filterable-by]');
                const counts = {};

                rows.forEach(row => {
                  let keys = [];
                  try {
                    keys = JSON.parse(row.dataset.filterableBy);
                  } catch (e) { /* leer */ }
                  keys.forEach(k => { counts[k] = (counts[k] || 0) + 1; });

                  const eduSpan = row.querySelector('[data-education-key]');
                  if (eduSpan) {
                    const k = eduSpan.dataset.educationKey;
                    counts[k] = (counts[k] || 0) + 1;
                  }

                  if (keys.length === 0 && !eduSpan) {
                    counts[NO_EDUCATION_KEY] = (counts[NO_EDUCATION_KEY] || 0) + 1;
                  }
                });

                return counts;
              }

              async function initEffectiveNeeds(buildingId) {
                let istStand = {};
                try {
                  istStand = await fetchIstStand(buildingId);
                  console.log('[BePo DEBUG] Ist-Stand geladen:', istStand);
                } catch (e) {
                  console.warn('[BePo] Fehler beim Laden des Ist-Stands:', e);
                  document.getElementById('lsstb-bepo-footer')?.append(' ⚠ Ist-Stand nicht ladbar – bitte Seite neu laden.');
                  return false;   // ohne Ist-Stand würde zu viel angeworben
                }

                personnelSettingsInternal.forEach(setting => {
                  const idKey = setting.key === null ? 'null' : setting.key;
                  const ist = setting.key ? (istStand[setting.key] || 0) : (istStand[NO_EDUCATION_KEY] || 0);
                  const noch = Math.max(0, setting.numberOfRequiredPersonnel - ist);
                  effectiveNeeds[setting.key] = { required: noch, selected: 0 };
                  console.log(`[BePo DEBUG] ${setting.caption}: Soll=${setting.numberOfRequiredPersonnel}, Ist=${ist}, Noch=${noch}`);

                  const istEl = document.getElementById(`ist-stand-${idKey}`);
                  if (istEl) istEl.innerHTML = ist;

                  const proxySetting = personnelSettingsProxy.find(s => s.key === setting.key);
                  if (proxySetting) proxySetting.numberOfRequiredPersonnel = noch;

                  const reqEl = document.getElementById(`number-of-required-personnel-${idKey}`);
                  if (reqEl) reqEl.innerHTML = noch;

                  // Ist-Stand deckt Soll bereits ab (Rest = 0) -> Zeile im Footer komplett ausblenden
                  const summaryLiEl = document.getElementById(`personnel-summary-${idKey}`);
                  if (summaryLiEl) {
                    summaryLiEl.style.display = noch <= 0 ? 'none' : '';
                  }
                });

                console.log('[BePo DEBUG] initEffectiveNeeds abgeschlossen');
              }

              // ─── DOM-Initialisierung (generisch, für alle Wachenarten) ────────────────

              function initPanelBodies() {
                Array.from(document.getElementsByClassName('panel-body'))
                  .forEach(el => el.classList.add('hidden'));
              }

              function removePanelHeadingClickEvent() {
                Array.from(document.getElementsByClassName('personal-select-heading'))
                  .forEach(el => {
                    const clone = el.cloneNode(true);
                    el.replaceWith(clone);
                    clone.addEventListener('click', panelHeadingClickEvent);
                  });
              }

              /**
               * Fügt pro gelisteter Wache eine Button-Gruppe hinzu.
               * includeHireControls=true (nur BePo): zusätzlich Reset- & Anwerben-Button.
               * Der Info-Button (Personal-Übersicht) wird immer hinzugefügt.
               */
              function addPersonnelSelectors(includeHireControls) {
                Array.from(document.getElementsByClassName('panel-heading personal-select-heading'))
                  .forEach(el => {
                    const buildingId = el.getAttribute('building_id');
                    const group = document.createElement('div');
                    group.classList.add('btn-group', 'btn-group-xs');
                    group.setAttribute('role', 'group');

                    if (includeHireControls) {
                      group.appendChild(createResetButton(buildingId));
                      group.appendChild(createSelectButton(buildingId));
                    }
                    group.appendChild(createInfoButton(buildingId));

                    el.children[1].prepend(group);
                  });
              }

              // ─── Footer (nur BePo) ─────────────────────────────────────────────────────

              function addFooter() {
                const wrapper = document.createElement('div');
                wrapper.id = 'lsstb-bepo-footer';
                wrapper.style = 'display:flex;flex-wrap:wrap;flex-direction:row;column-gap:15px';

                const list = document.createElement('ul');
                list.classList.add('list-inline');
                list.style = 'color:#fff;padding-top:8px;';

                personnelSettingsProxy.forEach(s => list.appendChild(createTotalSummaryElement(s)));
                wrapper.appendChild(list);

                const anchor = document.querySelector('.navbar.navbar-default.navbar-fixed-bottom')?.children[0]?.children[0];
                if (anchor) anchor.insertAdjacentElement('afterend', wrapper);
                else document.body.appendChild(wrapper);
              }

              function updateFooter(key, selectedPersonnel) {
                const idKey = key === null ? 'null' : key;
                const elSelected = document.getElementById(`number-of-selected-personnel-${idKey}`);
                if (elSelected) elSelected.innerHTML = selectedPersonnel;

                const need = effectiveNeeds[key];
                const required = need ? need.required : (personnelSettingsProxy.find(s => s.key === key) || {}).numberOfRequiredPersonnel;
                const labelClass = selectedPersonnel === required ? 'label-success' : 'label-warning';
                const spanPersonnel = document.getElementById(`personnel-${idKey}`);
                if (spanPersonnel) {
                  spanPersonnel.classList.remove('label-success', 'label-warning');
                  spanPersonnel.classList.add(labelClass);
                }
              }

              function createTotalSummaryElement(setting) {
                const idKey = setting.key === null ? 'null' : setting.key;
                const li = document.createElement('li');
                li.id = `personnel-summary-${idKey}`;

                const spanCaption = document.createElement('span');
                spanCaption.innerHTML = `${setting.caption} (Soll ${originalRequiredByKey[setting.key]}): `;

                const spanIst = document.createElement('span');
                spanIst.id = `ist-stand-${idKey}`;
                spanIst.innerHTML = '…';
                spanIst.style = 'color:#9fd6ff;font-weight:bold;';

                const spanIstLabel = document.createElement('span');
                spanIstLabel.innerHTML = ' vorhanden, ';

                const spanSelected = document.createElement('span');
                spanSelected.id = `number-of-selected-personnel-${idKey}`;
                spanSelected.innerHTML = '0';

                const spanRequired = document.createElement('span');
                spanRequired.id = `number-of-required-personnel-${idKey}`;
                spanRequired.innerHTML = '…';

                const spanPersonnel = document.createElement('span');
                spanPersonnel.id = `personnel-${idKey}`;
                spanPersonnel.classList.add('label', 'label-warning');
                spanPersonnel.appendChild(spanSelected);
                spanPersonnel.appendChild(document.createTextNode('/'));
                spanPersonnel.appendChild(spanRequired);

                const spanAngeworbenLabel = document.createElement('span');
                spanAngeworbenLabel.innerHTML = ' angeworben (Rest)';

                li.appendChild(spanCaption);
                li.appendChild(spanIst);
                li.appendChild(spanIstLabel);
                li.appendChild(spanPersonnel);
                li.appendChild(spanAngeworbenLabel);
                return li;
              }

              // ─── Generische Personal-Übersicht & Qualifikations-Filter (alle Wachenarten) ─

              // key -> Anzeigename. Wird beim Auszählen automatisch befüllt (unbekannte
              // Keys werden hübsch formatiert, bekannte Keys nutzen KNOWN_CAPTIONS).
              const discoveredQualifications = new Map();

              // buildingId -> { counts: { key: anzahlFrei }, noQual: anzahlOhneQualifikation }
              const buildingPersonnelCounts = new Map();

              function prettifyKey(key) {
                return key
                  .split('_')
                  .filter(Boolean)
                  .map(w => w.charAt(0).toUpperCase() + w.slice(1))
                  .join(' ');
              }

              function getCaptionForKey(key) {
                if (KNOWN_CAPTIONS[key]) return KNOWN_CAPTIONS[key];
                return prettifyKey(key);
              }

              function registerQualification(key) {
                if (!discoveredQualifications.has(key)) {
                  discoveredQualifications.set(key, getCaptionForKey(key));
                }
              }

              /**
               * Zählt in einem geladenen HTML-Fragment (Personal-Auswahlliste einer Wache,
               * beliebige Wachenart), wie viele FREIE (nicht an ein Fahrzeug gebundene)
               * Personen welche Qualifikation haben. Qualifikationen werden automatisch
               * anhand der Checkbox-Attribute mit Wert "true" erkannt.
               *
               * Annahmen (wie im übrigen Skript schon genutzt):
               *  - Checkbox pro Person: input.schooling_checkbox mit Attributen wie
               *    police_mek="true" usw.
               *  - "An Fzg gebunden"-Info steht in der 4. Zelle der Zeile (children[3])
               *  - Schulungs-Zelle hat id="school_personal_education_..."
               *
               * Gibt zurück: { counts: {key: N}, noQual: N }
               */
              function countPersonnelGeneric(html) {
                const doc = new DOMParser().parseFromString(html, 'text/html');
                const counts = {};
                let noQual = 0;

                const checkboxes = doc.querySelectorAll('input.schooling_checkbox');
                checkboxes.forEach(cb => {
                  const tr = cb.closest('tr');
                  if (!tr) return;

                  const assignedCell = tr.children[3];
                  const isBoundToVehicle = !!assignedCell && assignedCell.innerHTML.replace(/\s/g, '').length > 0;
                  if (isBoundToVehicle) return; // an Fzg gebundenes Personal komplett ausblenden

                  let matchedAny = false;
                  Array.from(cb.attributes).forEach(attr => {
                    if (attr.value === 'true') {
                      registerQualification(attr.name);
                      counts[attr.name] = (counts[attr.name] || 0) + 1;
                      matchedAny = true;
                    }
                  });

                  const schoolCell = tr.querySelector("td[id^='school_personal_education_']");
                  const inSchool = !!schoolCell && schoolCell.innerHTML.replace(/\s/g, '').length > 0;

                  if (!matchedAny && !inSchool) {
                    noQual++;
                  }
                });

                return { counts, noQual };
              }

              function buildOverviewElement(buildingId, data) {
                const div = document.createElement('div');
                div.id = `personnel-overview-${buildingId}`;
                div.classList.add('personnel-overview');
                div.style = 'padding:6px 15px;background:#f5f5f5;border-top:1px solid #ddd;font-size:12px;color:#333;';

                const entries = Object.keys(data.counts)
                  .map(key => ({ caption: getCaptionForKey(key), count: data.counts[key] }))
                  .sort((a, b) => a.caption.localeCompare(b.caption, 'de'));

                if (data.noQual > 0) {
                  entries.push({ caption: 'Ohne Qualifikation', count: data.noQual });
                }

                if (entries.length === 0) {
                  div.innerHTML = '<em>Kein freies Personal gefunden.</em>';
                } else {
                  div.innerHTML = entries
                    .map(e => `<span style="margin-right:14px;display:inline-block;"><strong>${e.caption}:</strong> ${e.count}</span>`)
                    .join('');
                }

                return div;
              }

              function getHrefForBuilding(buildingId) {
                const heading = getPanelHeading(buildingId);
                if (!heading) return null;
                const match = heading.outerHTML.match(/href="([^"]+)"/);
                return match ? match[1] : null;
              }

              /**
               * Lädt (bzw. nutzt aus dem Cache) das Personal-Fragment einer Wache,
               * zählt die Qualifikationen aus, speichert das Ergebnis und blendet die
               * Übersicht direkt unter deren Überschrift ein. Erneuter Aufruf blendet
               * eine bereits vorhandene Übersicht nur ein/aus, ohne neu zu laden.
               */
              async function showPersonnelOverview(buildingId, triggerBtn) {
                const existing = document.getElementById(`personnel-overview-${buildingId}`);
                if (existing) {
                  existing.classList.toggle('hidden');
                  return;
                }

                if (triggerBtn) triggerBtn.disabled = true;

                const href = getHrefForBuilding(buildingId);
                if (!href) {
                  console.warn('[BePo] Konnte href für Wache', buildingId, 'nicht ermitteln');
                  if (triggerBtn) triggerBtn.disabled = false;
                  return;
                }

                let html;
                try {
                  html = await fetchHrefCached(href);
                } catch (e) {
                  console.warn('[BePo] Fehler beim Laden der Personal-Übersicht für Wache', buildingId, e);
                  if (triggerBtn) triggerBtn.disabled = false;
                  return;
                }

                const data = countPersonnelGeneric(html);
                buildingPersonnelCounts.set(buildingId, data);

                const overviewEl = buildOverviewElement(buildingId, data);
                const heading = getPanelHeading(buildingId);
                heading.parentElement.insertBefore(overviewEl, heading.nextSibling);

                refreshQualificationDropdown();

                if (triggerBtn) triggerBtn.disabled = false;
              }

              function createInfoButton(buildingId) {
                const icon = document.createElement('span');
                icon.classList.add('glyphicon', 'glyphicon-info-sign');

                const btn = document.createElement('button');
                btn.classList.add('btn', 'btn-xs', 'btn-default', 'personnel-info-button');
                btn.id = `personnel-info-button-${buildingId}`;
                btn.setAttribute('type', 'button');
                btn.setAttribute('data-building-id', buildingId);
                btn.title = 'Personal-Übersicht dieser Wache anzeigen';
                btn.appendChild(icon);
                btn.addEventListener('click', infoButtonClick);
                return btn;
              }

              async function infoButtonClick(event) {
                event.preventDefault();
                event.stopPropagation();
                const btn = event.target.closest('button');
                const buildingId = btn.dataset.buildingId;
                await showPersonnelOverview(buildingId, btn);
              }

              // Referenz auf das Dropdown-Element, damit wir es später befüllen können
              let qualificationSelectEl = null;

              function addQualificationToolbar() {
                const wrapper = document.createElement('div');
                wrapper.id = 'lsstb-bepo-qualification-toolbar';
                wrapper.style = 'display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin:10px 15px;';

                const loadAllBtn = document.createElement('button');
                loadAllBtn.type = 'button';
                loadAllBtn.classList.add('btn', 'btn-xs', 'btn-info');
                loadAllBtn.innerText = 'Personal-Übersicht aller Wachen laden';

                const select = document.createElement('select');
                select.classList.add('form-control', 'input-sm');
                select.style = 'width:auto;display:inline-block;';
                select.disabled = true;

                const placeholderOption = document.createElement('option');
                placeholderOption.value = '';
                placeholderOption.innerText = 'Erst "Alle laden" klicken …';
                select.appendChild(placeholderOption);

                select.addEventListener('change', () => {
                  filterPanelsByQualification(select.value || null);
                });

                qualificationSelectEl = select;

                loadAllBtn.addEventListener('click', async () => {
                  loadAllBtn.disabled = true;
                  const originalText = loadAllBtn.innerText;
                  const headings = Array.from(document.getElementsByClassName('panel-heading personal-select-heading'));

                  for (let i = 0; i < headings.length; i++) {
                    const buildingId = headings[i].getAttribute('building_id');
                    loadAllBtn.innerText = `Lade Wache ${i + 1}/${headings.length} …`;
                    await showPersonnelOverview(buildingId, null);
                    await new Promise(r => setTimeout(r, 150)); // kleine Pause, um den Server zu schonen
                  }

                  loadAllBtn.innerText = originalText;
                  loadAllBtn.disabled = false;

                  select.disabled = false;
                  placeholderOption.innerText = 'Alle anzeigen';
                  refreshQualificationDropdown();
                });

                wrapper.appendChild(loadAllBtn);
                wrapper.appendChild(select);

                const firstHeading = document.querySelector('.panel-heading.personal-select-heading');
                const panelGroup = firstHeading ? firstHeading.closest('.panel-group') : null;

                if (panelGroup && panelGroup.parentElement) {
                  panelGroup.parentElement.insertBefore(wrapper, panelGroup);
                } else {
                  document.body.prepend(wrapper);
                }
              }

              /**
               * Baut die Optionsliste des Dropdowns neu auf Basis aller bisher
               * entdeckten Qualifikationen (discoveredQualifications). Die aktuelle
               * Auswahl bleibt erhalten, falls sie noch existiert.
               */
              function refreshQualificationDropdown() {
                if (!qualificationSelectEl) return;

                const previousValue = qualificationSelectEl.value;
                const placeholderText = qualificationSelectEl.disabled
                  ? 'Erst "Alle laden" klicken …'
                  : 'Alle anzeigen';

                qualificationSelectEl.innerHTML = '';

                const placeholderOption = document.createElement('option');
                placeholderOption.value = '';
                placeholderOption.innerText = placeholderText;
                qualificationSelectEl.appendChild(placeholderOption);

                const sortedKeys = Array.from(discoveredQualifications.keys())
                  .sort((a, b) => discoveredQualifications.get(a).localeCompare(discoveredQualifications.get(b), 'de'));

                sortedKeys.forEach(key => {
                  const option = document.createElement('option');
                  option.value = key;
                  option.innerText = discoveredQualifications.get(key);
                  qualificationSelectEl.appendChild(option);
                });

                if (sortedKeys.includes(previousValue)) {
                  qualificationSelectEl.value = previousValue;
                }
              }

              /**
               * Blendet Wachen-Panels ein/aus, je nachdem ob sie freies Personal mit der
               * gewählten Qualifikation haben. key=null/'' → alle Wachen anzeigen.
               * Wachen, deren Personal noch nicht geladen wurde, werden bei aktivem
               * Filter sicherheitshalber ausgeblendet (kein Datenstand = nicht bestätigt).
               */
              function filterPanelsByQualification(key) {
                Array.from(document.getElementsByClassName('panel-heading personal-select-heading'))
                  .forEach(heading => {
                    const buildingId = heading.getAttribute('building_id');
                    const panel = heading.closest('.panel') || heading.parentElement;
                    if (!panel) return;

                    if (!key) {
                      panel.style.display = '';
                      return;
                    }

                    const data = buildingPersonnelCounts.get(buildingId);
                    const count = data && data.counts[key] ? data.counts[key] : 0;
                    panel.style.display = count > 0 ? '' : 'none';
                  });
              }

              // ─── BePo-spezifische Buttons (Auto-Anwerbung) ────────────────────────────

              function createResetButton(buildingId) {
                const trashIcon = document.createElement('span');
                trashIcon.classList.add('glyphicon', 'glyphicon-trash');

                const resetButton = document.createElement('button');
                resetButton.classList.add('btn', 'btn-xs', 'btn-default', 'personnel-reset-button');
                resetButton.setAttribute('type', 'button');
                resetButton.setAttribute('data-building-id', buildingId);
                resetButton.addEventListener('click', resetPersonnelClick);
                resetButton.appendChild(trashIcon);
                return resetButton;
              }

              function createSelectButton(buildingId) {
                const userIcon = document.createElement('span');
                userIcon.classList.add('glyphicon', 'glyphicon-user');

                const btn = document.createElement('button');
                btn.classList.add('btn', 'btn-xs', 'btn-default', 'personnel-select-button');
                btn.id = `personnel-select-button-${buildingId}`;
                btn.setAttribute('type', 'button');
                btn.setAttribute('data-building-id', buildingId);
                btn.addEventListener('click', selectPersonnelClick);
                btn.innerText = ' Personal auswählen';
                btn.prepend(userIcon);
                return btn;
              }

              // ─── Click-Handler (BePo Auto-Anwerbung) ──────────────────────────────────

              async function selectPersonnelClick(event) {
                event.preventDefault();
                const button = event.target.closest('button');
                button.disabled = true;
                button.classList.replace('btn-default', 'btn-success');
                const okIcon = document.createElement('span');
                okIcon.classList.add('glyphicon', 'glyphicon-ok');
                button.replaceChild(okIcon, button.children[0]);

                const buildingId = button.dataset.buildingId;
                try {
                  await selectPersonnel(buildingId);
                } catch (e) {
                  console.warn('[BePo] Personalauswahl fehlgeschlagen für Wache', buildingId, e);
                }

                const panelBody = getPanelBody(buildingId);
                const count = panelBody ? panelBody.querySelectorAll('input:checked').length : 0;
                button.append(` (${count})`);
              }

              async function resetPersonnelClick(event) {
                event.preventDefault();
                const resetButton = event.target.closest('button');
                const buildingId = resetButton.dataset.buildingId;
                document.getElementById(`personnel-select-button-${buildingId}`)
                  .replaceWith(createSelectButton(buildingId));
                resetPersonnel(buildingId);
              }

              // ─── Kernlogik: Personal auswählen (BePo Auto-Anwerbung) ──────────────────

              async function selectPersonnel(buildingId) {
                await panelHeadingClick(buildingId);

                for (let i = personnelSettingsProxy.length - 1; i >= 0; i--) {
                  const setting = personnelSettingsProxy[i];
                  const need    = effectiveNeeds[setting.key];

                  const required = need ? need.required : setting.numberOfRequiredPersonnel;

                  if (required <= 0) continue;

                  const panelBody = getPanelBody(buildingId);
                  let inputElements = [];

                  if (setting.key === null) {
                    const cells = panelBody.querySelectorAll("td[id^='school_personal_education_']");
                    cells.forEach(cell => {
                      if (cell.innerHTML.replace(/\s/g, '').length === 0) {
                        inputElements.push(cell.parentElement.children[0].children[0]);
                      }
                    });
                  } else {
                    inputElements = Array.from(panelBody.querySelectorAll(`input[${setting.key}='true']`));
                  }

                  inputElements = inputElements.filter(el => {
                    if (!el || el.checked || el.disabled) return false;   // Angehakte nicht wieder abwählen
                    return el.parentElement.parentElement.children[3].innerHTML.replace(/\s/g, '').length === 0;
                  });

                  let j = inputElements.length - 1;
                  let picked = 0;   // nur in dieser Wache; die Mindestbesetzung gilt je Wache
                  while (setting.numberOfSelectedPersonnel < required && j >= 0) {
                    if (
                      setting.key === null &&
                      inputElements.length - picked <= minimalRemainingPersonnelInPoliceStation
                    ) {
                      break;
                    }
                    inputElements[j].click();
                    picked++;
                    j--;
                  }
                }
              }

              function resetPersonnel(buildingId) {
                getPanelBody(buildingId).querySelectorAll('input:checked')
                  .forEach(el => el.click());
              }

              // ─── Panel-Logik (generisch) ───────────────────────────────────────────────

              // Nur die Checkboxen der gerade geladenen Wache: früher bekamen bei jedem Laden ALLE Checkboxen der Seite
              // einen weiteren Listener, dadurch zählte die Fußleiste bereits geladene Wachen doppelt und dreifach.
              function addClickEventHandlerToCheckboxes(root) {
                Array.from(root.getElementsByClassName('schooling_checkbox'))
                  .forEach(el => {
                    if (el.dataset.lsstbCounted) return;
                    el.dataset.lsstbCounted = '1';
                    el.addEventListener('change', updateNumberOfSelectedPersonnel);
                  });
              }

              function updateNumberOfSelectedPersonnel(event) {
                const attrs = Object.keys(event.target.attributes);
                const attrIdx = attrs.find(k => event.target.attributes[k].value === 'true');
                const key = attrIdx !== undefined ? event.target.attributes[attrIdx].name : null;

                const setting = personnelSettingsProxy.find(s => s.key === key);
                if (!setting) return;

                setting.numberOfSelectedPersonnel += event.target.checked ? 1 : -1;
              }

              async function panelHeadingClickEvent(event) {
                if (
                  event.target.classList.contains('personnel-select-button') ||
                  event.target.classList.contains('personnel-info-button') ||
                  event.target.classList.contains('glyphicon-trash') ||
                  event.target.classList.contains('glyphicon-info-sign') ||
                  event.target.classList.contains('glyphicon-user')
                ) return;

                let match = event.target.outerHTML.match(/building_id="(\d+)"/);
                if (!match) {
                  match = event.target.parentElement.parentElement
                    .parentElement.parentElement.outerHTML.match(/building_id="(\d+)"/);
                }
                if (match) await panelHeadingClick(match[1], true);
              }

              async function panelHeadingClick(buildingId, toggle = false) {
                const panelHeading = getPanelHeading(buildingId);
                const panelBody    = getPanelBody(buildingId);
                const hrefMatch    = panelHeading && panelHeading.outerHTML.match(/href="([^"]+)"/);
                if (!hrefMatch || !panelBody) return;
                const href = hrefMatch[1];
                const loaded = Array.isArray(window.loadedBuildings) ? window.loadedBuildings : (window.loadedBuildings = []);

                if (loaded.indexOf(href) > -1) {
                  if (toggle) togglePanelBody(panelBody);
                  return;
                }

                // erst nach erfolgreichem Laden als geladen markieren (sonst bliebe die Wache nach einem Fehler leer)
                const data = await fetchHrefCached(href);
                if (loaded.indexOf(href) === -1) loaded.push(href);
                panelBody.innerHTML = data;

                Array.from(panelBody.getElementsByClassName('schooling_select_available'))
                  .forEach(el => el.parentElement.remove());

                addClickEventHandlerToCheckboxes(panelBody);
                if (toggle) showPanelBody(panelBody);
              }

              function togglePanelBody(panelBody) {
                panelBody.classList.toggle('hidden');
              }

              function showPanelBody(panelBody) {
                panelBody.classList.remove('hidden');
              }

              function getPanelHeading(buildingId) {
                return document.querySelector(`.personal-select-heading[building_id='${buildingId}']`);
              }

              function getPanelBody(buildingId) {
                return document.querySelector(`.panel-body[building_id='${buildingId}']`);
              }

              // ─── Einstieg ─────────────────────────────────────────────────────────────

              async function main() {
                if (!window.location.href.match(/\/buildings\/\d+\/hire/)) return;

                const h1 = document.querySelector('h1[building_type]');
                const buildingType = h1 ? h1.getAttribute('building_type') : null;
                const isBePo = buildingType === '11';

                // Building-ID aus URL
                const buildingId = window.location.href.match(/\/buildings\/(\d+)\//)[1];

                initPanelBodies();
                removePanelHeadingClickEvent();

                // Generisch, für ALLE Wachenarten: Info-Buttons, Übersicht, Dropdown-Filter
                addPersonnelSelectors(isBePo);
                addQualificationToolbar();

                if (!isBePo) {
                  // Auf Nicht-BePo-Wachen ist hier Schluss – die Auto-Anwerbung ist BePo-spezifisch
                  return;
                }

                // Ab hier nur für BePo-Wachen: bisherige Auto-Anwerbung mit Ist-Stand-Footer
                addFooter();

                const selectButtons = document.querySelectorAll('.personnel-select-button');
                selectButtons.forEach(b => {
                  b.disabled = true;
                  b.title = 'Ist-Stand wird geladen …';
                });

                if (await initEffectiveNeeds(buildingId) === false) return;   // Knöpfe bleiben gesperrt

                selectButtons.forEach(b => {
                  b.disabled = false;
                  b.title = '';
                });
              }

              main();

              // Toolbox-Aufräumen: ergänzte UI entfernen und ursprüngliche Panel-Sichtbarkeit
              // wiederherstellen. Die Spiel-Überschriften werden geklont, um unsere Handler
              // zu lösen; nach dem Ausschalten ist ein Neuladen für den Original-Spielhandler nötig.
            })();
        },
    });

    // ======================================================================
    // MODUL 11: Ausbildungs-Mausschoner (Jan / jxn_30, v2026.06.04+1326)
    // MIT, Copyright (c) 2025 jxn_30, siehe LIZENZEN am Dateianfang.
    // ======================================================================
    // KURZ ERKLÄRT
    //   Was es tut:   Spart Klicks beim Starten vieler Lehrgänge und verwaltet freie Klassenräume.
    //   Wann es lädt: Auf Schulseiten mit Ausbildungsformular.
    //   Braucht:      Gebäudeliste. Fremdes Script, möglichst nicht verändern.
    //   Anpassbar:    SETTING_SHOW_CONFIRM_DIALOG (Suche nach "★ ANPASSBAR")
    register({
        id: 'ausbildungs-mausschoner',
        name: 'Ausbildungs-Mausschoner',
        description: 'Reduziert unnötige Klicks bei Massenausbildungen und verwaltet freie Klassenräume.',
        where: 'Schulseite mit Ausbildungsformular',
        match: loc => /^\/buildings\/\d+$/.test(loc.pathname) && !!document.querySelector('form[action$="/education"]'),
        init(ctx) {
            const unsafeWindow = window;
            const GM_getValue = (key, def) => ctx.get(key, def);
            const GM_setValue = (key, value) => ctx.set(key, value);
            const GM_addStyle = css => ctx.addStyle(css);
            const originalRoomsSelect = document.querySelector('#building_rooms_use');
            const moduleObservers = [];
            const hadAccordion = !!document.querySelector('#accordion');
            const originalRoomsState = originalRoomsSelect ? { disabled: originalRoomsSelect.disabled, id: originalRoomsSelect.id, name: originalRoomsSelect.name } : null;
            ctx.onCleanup(() => {
                moduleObservers.forEach(observer => observer.disconnect());
                document.getElementById('lsstb-training-allow-empty-label')?.remove();
                document.getElementById('lsstb-training-specific-schools-label')?.remove();
                document.getElementById('lsstb-training-specific-school-selection')?.remove();
                document.getElementById('lsstb-training-specific-schools-help')?.remove();
                document.getElementById('lsstb-training-spinner')?.remove();
                document.getElementById('lsstb-training-load-error')?.remove();
                document.getElementById('lsstb-training-education-costs')?.remove();
                document.getElementById('lsstb-training-current-state')?.remove();
                document.getElementById('lsstb-training-progress-wrapper')?.remove();
                document.getElementById('lsstb-training-progress-style')?.remove();
                document.getElementById('lsstb-training-select-style')?.remove();
                if (!hadAccordion) {
                    const addedAccordion = document.getElementById('accordion');
                    const heading = addedAccordion?.previousElementSibling;
                    addedAccordion?.remove();
                    if (heading?.tagName === 'H3' && heading.textContent.trim() === 'Personal auswählen') heading.remove();
                }
                document.querySelectorAll('.jxn-training_mouse_protector-rooms_use').forEach(el => el.classList.remove('jxn-training_mouse_protector-rooms_use'));
                document.querySelectorAll('.jxn-training_mouse_protector-is-durchschloedeling').forEach(el => el.classList.remove('jxn-training_mouse_protector-is-durchschloedeling'));
                document.querySelectorAll('form[action$="/education"] > style').forEach(el => el.remove());
                document.querySelector('form[action$="/education"]')?.classList.remove('jxn-training_mouse_protector-is-durchschloedeling');
                document.querySelectorAll('#schooling pre').forEach(el => { if (el.textContent.includes('MultipleSchools')) el.remove(); });
                if (originalRoomsSelect && originalRoomsState) {
                    originalRoomsSelect.disabled = originalRoomsState.disabled;
                    originalRoomsSelect.id = originalRoomsState.id;
                    originalRoomsSelect.name = originalRoomsState.name;
                } else {
                    document.getElementById('building_rooms_use')?.remove();
                }
                document.getElementById('jxn-centralSettings-modal')?.remove();
            });
            /* global $ */

            // EINSTELLUNG: Soll ein Bestätigungsdialog vor dem Ausbilden angezeigt werden?
            // ★ ANPASSBAR: false startet Lehrgänge ohne Rückfrage.
            const SETTING_SHOW_CONFIRM_DIALOG = true; // true: Bestätigungsdialog vor dem Ausbilden anzeigen.
            //                                           false: Keinen Bestätigungsdialog anzeigen, sondern direkt ausbilden.
            // ENDE DER EINSTELLUNGEN! DA DRUNTER LIEBER NICHTS ÄNDERN!

            const isAllianceSchool =
                document.querySelector('dl > dd > a[href^="/alliances/"]') !== null;
            const buildingType = parseInt(
                document.querySelector('h1')?.getAttribute('building_type') ?? '-1'
            );
            const schoolBuildingId = parseInt(
                unsafeWindow.location.pathname.split('/')[2] ?? '-1'
            );
            const form = document.querySelector('form[action$="/education"]');

            /** @type {HTMLSelectElement} */
            const roomsSelection =
                document.querySelector('#building_rooms_use') ??
                document.createElement('select');

            if (!roomsSelection.id) {
                ctx.on(roomsSelection, 'change', () => unsafeWindow.update_personnel_counter_navbar?.());   // Funktion entsteht evtl. erst später
            }

            roomsSelection.id ||= 'building_rooms_use';
            roomsSelection.name ||= 'building_rooms_use';

            // disable selection and show spinner until total available rooms are calculated
            roomsSelection.disabled = true;
            const spinner = document.createElement('img');
            spinner.id = 'lsstb-training-spinner';
            spinner.src = '/images/ajax-loader.gif';
            spinner.style.setProperty('height', '1lh');

            // checkbox to (dis-)allow opening empty schools
            const allowEmptyLabel = document.createElement('label');
            allowEmptyLabel.id = 'lsstb-training-allow-empty-label';
            allowEmptyLabel.textContent = '\xa0Leere Klassenzimmer öffnen?';
            const allowEmptyCheckbox = document.createElement('input');
            allowEmptyCheckbox.type = 'checkbox';
            allowEmptyCheckbox.id = allowEmptyLabel.htmlFor = 'allow_empty_schools';
            allowEmptyCheckbox.dataset.storageKey = 'allowEmptySchools';
            allowEmptyCheckbox.checked = GM_getValue(
                allowEmptyCheckbox.dataset.storageKey,
                false
            );
            allowEmptyCheckbox.addEventListener('change', () =>
                GM_setValue(
                    allowEmptyCheckbox.dataset.storageKey,
                    allowEmptyCheckbox.checked
                )
            );
            allowEmptyLabel.prepend(allowEmptyCheckbox);

            // checkbox to toggle whether only specific schools should be used
            const useSpecificSchoolsLabel = document.createElement('label');
            useSpecificSchoolsLabel.id = 'lsstb-training-specific-schools-label';
            useSpecificSchoolsLabel.textContent = '\xa0Nur spezielle Schulen nutzen?';
            const useSpecificSchoolsCheckbox = document.createElement('input');
            useSpecificSchoolsCheckbox.type = 'checkbox';
            useSpecificSchoolsCheckbox.id = useSpecificSchoolsLabel.htmlFor =
                'use_specific_schools';
            useSpecificSchoolsCheckbox.dataset.storageKey = 'useSpecificSchools';
            useSpecificSchoolsCheckbox.checked = GM_getValue(
                useSpecificSchoolsCheckbox.dataset.storageKey,
                false
            );
            useSpecificSchoolsCheckbox.addEventListener('change', () =>
                GM_setValue(
                    useSpecificSchoolsCheckbox.dataset.storageKey,
                    useSpecificSchoolsCheckbox.checked
                )
            );
            useSpecificSchoolsLabel.prepend(useSpecificSchoolsCheckbox);

            GM_addStyle(`
             label:has(#${useSpecificSchoolsCheckbox.id}:not(:checked)) + select[multiple],
                         label:has(#${useSpecificSchoolsCheckbox.id}:not(:checked)) + select[multiple] + .help-block {
                             display: none;
                         }`);

            const specificSchoolSelection = document.createElement('select');
            specificSchoolSelection.id = 'lsstb-training-specific-school-selection';
            specificSchoolSelection.classList.add('form-control');
            specificSchoolSelection.multiple = true;
            specificSchoolSelection.size = 7;

            const specificSchoolsHelp = document.createElement('p');
            specificSchoolsHelp.id = 'lsstb-training-specific-schools-help';
            specificSchoolsHelp.classList.add('help-block');
            specificSchoolsHelp.textContent =
                'Durch das Drücken von Strg können mehrere Schulen einzeln ausgewählt werden.';

            form.querySelector(':scope > h3')?.before(roomsSelection);
            roomsSelection.after(
                spinner,
                document.createElement('br'),
                allowEmptyLabel,
                ' | ',
                useSpecificSchoolsLabel,
                specificSchoolSelection,
                specificSchoolsHelp
            );

            // create a label if none exists
            if (roomsSelection.labels.length === 0) {
                const label = document.createElement('label');
                label.htmlFor = roomsSelection.id;
                label.textContent =
                    'Wie viele Räume sollen für diese Ausbildung genutzt werden?\xa0';
                roomsSelection.before(label);
            }

            /** @type {Set<{select: HTMLSelectElement, input: HTMLInputElement}>} */
            const schoolingRoomSelections = new Set();

            const roomsSelectionClass = 'jxn-training_mouse_protector-rooms_use';
            const lastShownOptionClass = 'jxn-training_mouse_protector-last_shown';
            const isDurchschloedelingClass =
                'jxn-training_mouse_protector-is-durchschloedeling';

            const selectStyle = document.createElement('style');
            selectStyle.id = 'lsstb-training-select-style';
            form?.append(selectStyle);

            const updateSelectStyle = () => {
                roomsSelection.disabled = false;

                const remainingRooms =
                    parseInt(roomsSelection.lastElementChild?.value ?? '0') -
                    Array.from(schoolingRoomSelections.values()).reduce(
                        (acc, { select }) => acc + parseInt(select.value),
                        0
                    );

                form?.querySelectorAll(
                    `.${roomsSelectionClass} .${lastShownOptionClass}`
                ).forEach(option => option.classList.remove(lastShownOptionClass));

                schoolingRoomSelections.forEach(({ select }) => {
                    select.disabled = !allowEmptyCheckbox.checked;
                    const current = parseInt(select.value);
                    select
                        .querySelector(
                            `option[value="${Math.max(remainingRooms + current, current)}"]`
                        )
                        ?.classList.add(lastShownOptionClass);
                });

                selectStyle.textContent = `
                 .${roomsSelectionClass} .${lastShownOptionClass} ~ option {
                     display: none;
                     pointer-events: none;
                 }

                 body:has(#${allowEmptyCheckbox.id}:checked) #accordion > .panel,
                 form.${isDurchschloedelingClass} #accordion > .panel {
                     opacity: 0.5;
                     pointer-events: none;
                 }
                 `.trim();
            };

            ctx.on(roomsSelection, 'change', updateSelectStyle);
            ctx.on(allowEmptyCheckbox, 'change', updateSelectStyle);

            /**
             * @typedef {Object} Schooling
             * @property {number} id
             * @property {number} education_id
             * @property {string} education
             * @property {string} education_start_time
             * @property {string} education_end_time
             */

            /**
             * @typedef {Object} BuildingExtension
             * @property {string} caption
             * @property {boolean} available
             * @property {boolean} enabled
             * @property {number} type_id
             */

            /**
             * @typedef {Object} Building
             * @property {number} id
             * @property {string} caption
             * @property {number} building_type
             * @property {number} personal_count
             * @property {Schooling[]} [schoolings]
             * @property {BuildingExtension[]} [extensions]
             */

            /**
             * @typedef {Object} BuildingType
             * @property {string} caption
             * @property {number[]} [schools]
             */

            /**
             * @param {Building} school
             * @returns {number}
             */
            const getFreeRooms = school => {
                const total =
                    1 + school.extensions?.filter(e => e.available && e.enabled).length;
                return total - (school.schoolings?.length ?? 0);
            };

            /**
             * @param {Building[]} schools
             */
            const getUsableSchools = schools => {
                if (!useSpecificSchoolsCheckbox.checked) return schools;
                const selectedSchools = Array.from(
                    specificSchoolSelection.selectedOptions
                ).map(option => option.value);
                return schools.filter(({ id }) => selectedSchools.includes(id.toString()));
            };

            /**
             * @param {Building[]} schools
             */
            const setRoomSelection = schools => {
                const filteredSchools = getUsableSchools(schools);

                const totalFreeRooms = filteredSchools.reduce(
                    (acc, school) => acc + getFreeRooms(school),
                    0
                );

                // fill rooms selection with available rooms
                roomsSelection.replaceChildren();

                const zeroOption = document.createElement('option');
                zeroOption.value = '0';
                zeroOption.textContent = '0';
                schoolingRoomSelections.forEach(({ select }) =>
                    select.replaceChildren(zeroOption.cloneNode(true))
                );

                for (let i = 1; i <= totalFreeRooms; i++) {
                    const option = document.createElement('option');
                    option.value = i.toString();
                    option.textContent = i.toString();
                    roomsSelection.append(option);
                    schoolingRoomSelections.forEach(({ select }) =>
                        select.append(option.cloneNode(true))
                    );
                }

                roomsSelection.dispatchEvent(new InputEvent('change'));
            };

            const eduField = form.elements.education_select;
            const getTrainingDuration = () =>
                parseInt(
                    eduField
                        .querySelector('option:checked')
                        ?.textContent?.match(/(?<=\()\d+(?=\s*.*?\)$)/)?.[0] ?? '0'
                );

            const confirmDialogId = 'jxn-training_mouse-protector_confirm-dialog';

            // remove modal style added by Traxx
            GM_addStyle(`
                 #${confirmDialogId} {
                 position: fixed;
                 padding-top: 0;
                 left: 0;
                 right: 0;
                 top: 0;
                 bottom: 0;
                 overflow: hidden;
                 z-index: 1050;
                 }
                 #${confirmDialogId} .modal-dialog {
                 max-width: 500px;
                 }
                 #${confirmDialogId} .modal-body {
                 height: unset;
                 overflow-y: unset;
                 }

                 #${confirmDialogId} u {
                 text-decoration-color: #aaa;
                 }

                 #${confirmDialogId} .buttons {
                 text-align: center;
                 margin: -15px;
                 margin-top: 15px;
                 border-top: 1px solid;
                 }

                 #${confirmDialogId} .buttons > a {
                 width: 50%;
                 display: inline-block;
                 color: inherit;
                 cursor: pointer;
                 padding: 15px;
                 }

                 #${confirmDialogId} .buttons > a:hover {
                 background-color: #aaa;
                 text-decoration: none;
                 }

                 #${confirmDialogId} .buttons > a:not(:last-child) {
                 border-right: 1px solid;
                 }
                 `);

            /**
             * @param {string} educationName
             * @param {number} staffAmount
             * @param {number} schoolsAmount
             * @param {number} duration
             * @param {number} emptyRooms
             * @param {number} emptySchools
             * @param {number} pricePerSeatPerDay
             * @param {string} openDuration
             * @returns {Promise<boolean>}
             */
            const confirmDialog = (
                educationName,
                staffAmount,
                schoolsAmount,
                duration,
                emptyRooms,
                emptySchools,
                pricePerSeatPerDay,
                openDuration
            ) => {
                const modal = document.createElement('div');
                modal.classList.add('modal', 'fade');
                modal.id = confirmDialogId;

                const dialog = document.createElement('div');
                dialog.classList.add('modal-dialog');
                dialog.style.setProperty('width', 'fit-content');

                const content = document.createElement('div');
                content.classList.add('modal-content');

                const body = document.createElement('div');
                body.classList.add('modal-body');
                body.style.setProperty('overflow', 'auto');
                body.style.setProperty('box-sizing', 'content-box');

                /**
                 * @param {number} num
                 * @returns {string}
                 */
                const str = num => num.toLocaleString('de');

                const trainingP = document.createElement('p');
                trainingP.innerHTML = `Ausbildung: <b>${educationName}</b>`;
                body.append(trainingP);

                if (staffAmount) {
                    const staffAmountP = document.createElement('p');
                    staffAmountP.innerHTML = `Es werden <b>${str(staffAmount)}&nbsp;Personen</b> in <b>${str(Math.ceil(staffAmount / 10))}&nbsp;Zimmern</b> (<b>${str(schoolsAmount)}&nbsp;Schulen</b>) ausgebildet.`; // <br/>Die Ausbildung dauert <b>${duration}&nbsp;Tage</b>.
                    if (pricePerSeatPerDay && isAllianceSchool) {
                        staffAmountP.innerHTML += `<br/>Die Kosten betragen <b>${str(pricePerSeatPerDay)}&nbsp;*&nbsp;${str(staffAmount)}&nbsp;*&nbsp;${duration}&nbsp;=&nbsp;<u>${str(pricePerSeatPerDay * staffAmount * duration)}&nbsp;Credits</u></b>.`;
                    }
                    body.append(staffAmountP);
                }
                if (emptyRooms) {
                    const emptyRoomsP = document.createElement('p');
                    emptyRoomsP.innerHTML = `Es werden <b>${str(emptyRooms)}&nbsp;leere&nbsp;Zimmer</b> in <b>${str(emptySchools)}&nbsp;Schulen</b> zum Preis von <b>${str(pricePerSeatPerDay)}&nbsp;Credits</b> pro Person pro Tag für die Dauer von <b>${openDuration}</b> im Verband freigegeben.`;
                    body.append(emptyRoomsP);
                }

                const buttons = document.createElement('div');
                buttons.classList.add('buttons');
                const abortBtn = document.createElement('a');
                abortBtn.href = '#';
                abortBtn.textContent = 'Abbrechen';
                const confirmBtn = document.createElement('a');
                confirmBtn.textContent = 'Fortfahren';

                buttons.append(abortBtn, confirmBtn);
                body.append(buttons);
                content.append(body);
                dialog.append(content);
                modal.append(dialog);
                document.body.append(modal);

                modal.classList.add('in');
                modal.style.setProperty('display', 'block');

                return new Promise(resolve => {
                    abortBtn.addEventListener('click', event => {
                        event.preventDefault();
                        modal.remove();
                        resolve(false);
                    });
                    confirmBtn.addEventListener('click', event => {
                        event.preventDefault();
                        modal.remove();
                        resolve(true);
                    });
                });
            };

            let abortedDueToMultipleSchools = false;
            const multipleSchoolsAlert = `
                 ⚠️🚨 𝐀𝐜𝐡𝐭𝐮𝐧𝐠 𝐀𝐜𝐡𝐭𝐮𝐧𝐠. 𝐄𝐢𝐧𝐞 𝐰𝐢𝐜𝐡𝐭𝐢𝐠𝐞 𝐃𝐮𝐫𝐜𝐡𝐬𝐚𝐠𝐞! 🚨⚠️

                 Das Script "Ausbildungs-Mausschoner" ist NICHT mit dem Script "MultipleSchools" von Allure149 kompatibel. Bitte deaktiviere das Script "MultipleSchools", um dieses Script hier verwenden zu können.

                 Andernfalls kann es zu unerwartetem Verhalten kommen, für dieses übernimmt der Autor dieses Scriptes keine Haftung.

                 Viele Grüße
                 Euer Tutorial-Polizist mit dem langen Zeigefinger! 👮👆
                 `.trim();

            let multipleSchoolsChecks = 0;
            const checkMultipleSchools = ctx.interval(() => {
                if (++multipleSchoolsChecks > 10) { clearInterval(checkMultipleSchools); return; }   // nur die ersten 10 s prüfen
                if (document.querySelector('#multipleClassesSelect')) {
                    const pre = document.createElement('pre');
                    pre.textContent = multipleSchoolsAlert;
                    document.querySelector('#schooling')?.prepend(pre);
                    alert(multipleSchoolsAlert);
                    abortedDueToMultipleSchools = true;
                    clearInterval(checkMultipleSchools);
                }
            }, 1000);

            new Promise((resolve, reject) => {
                // only continue if we're in a school and the school has free classrooms
                if (form) resolve();
                else reject();
            })
                .then(() =>
                    Promise.all([
                        // building types built into the toolbox (TYPE_DATA)
                        ctx.api.buildingTypes(),
                        // buildings from the game API: always fresh (free rooms change), through the throttled queue
                        ...(isAllianceSchool ?
                            [
                                ctx.api.allianceBuildings({ force: true }),
                                ctx.api.buildings({ force: true }),
                            ]
                        :   [ctx.api.buildings({ force: true })]),
                    ])
                )
                .then(
                    ([
                        buildingTypes,
                        ownOrAllianceBuildings,
                        buildings = ownOrAllianceBuildings,
                    ]) => ({
                        /** @type {Building[]} */
                        buildings,
                        /** @type {Building[]} */
                        // Kopien, denn openSchool() trägt belegte Räume ein; die Liste im gemeinsamen Cache darf nicht verändert werden
                        schools: ownOrAllianceBuildings
                            .filter(b => b.building_type === buildingType)
                            .toSorted((a, b) => a.id - b.id)
                            .map(b => ({ ...b, schoolings: [...(b.schoolings ?? [])] })),
                        /** @type {Record<number, BuildingType>} */
                        buildingTypes,
                    })
                )
                .then(({ buildings, schools, buildingTypes }) => {
                    setRoomSelection(schools);

                    // fill specific school selection with available schools
                    specificSchoolSelection.replaceChildren();
                    schools.forEach(school => {
                        const freeRooms = getFreeRooms(school);
                        if (!freeRooms) return;
                        const option = document.createElement('option');
                        option.value = school.id.toString();
                        option.textContent = `${school.caption} (${freeRooms} Zimmer frei)`;
                        specificSchoolSelection.append(option);
                    });

                    useSpecificSchoolsCheckbox.addEventListener('change', () =>
                        setRoomSelection(schools)
                    );

                    let updateTimeout;
                    specificSchoolSelection.addEventListener('change', () => {
                        if (updateTimeout) clearTimeout(updateTimeout);
                        updateTimeout = setTimeout(() => setRoomSelection(schools), 500);   // früher nie gespeichert -> jede Änderung rechnete neu
                    });

                    return { buildings, buildingTypes, schools };
                })
                .then(({ buildings, buildingTypes, schools }) => {
                    // building and staff selection already exists -> no need to manually add it
                    if (document.querySelector('.personal-select-heading')) return schools;

                    unsafeWindow.loadedBuildings = [];

                    const validBuildingTypeIds = Object.keys(buildingTypes)
                        .filter(type =>
                            buildingTypes[type]?.schools?.includes(buildingType)
                        )
                        .map(type => parseInt(type));

                    // create the field where buildings are put into
                    const staffSelectHeading = document.createElement('h3');
                    staffSelectHeading.textContent = 'Personal auswählen';
                    const accordion = document.createElement('div');
                    accordion.id = 'accordion';
                    buildings
                        .filter(({ building_type }) =>
                            validBuildingTypeIds.includes(building_type)
                        )
                        .toSorted((a, b) => a.caption.localeCompare(b.caption))
                        .forEach(building => {
                            const buildingDiv = document.createElement('div');
                            buildingDiv.classList.add('panel', 'panel-default');

                            const heading = document.createElement('div');
                            heading.classList.add(
                                'panel-heading',
                                'personal-select-heading'
                            );
                            heading.setAttribute('building_id', building.id.toString());
                            heading.setAttribute(
                                'href',
                                `/buildings/${building.id}/schooling_personal_select`
                            );
                            heading.textContent = building.caption;
                            const headingRight = document.createElement('div');
                            headingRight.classList.add('pull-right');
                            const selectSpan = document.createElement('span');
                            selectSpan.id = `personal-select-heading-building-${building.id}`;
                            selectSpan.classList.add('personal-select-heading-building');
                            selectSpan.setAttribute('building_id', building.id.toString());
                            const currentLabel = document.createElement('span');
                            currentLabel.classList.add('label', 'label-default');
                            currentLabel.textContent = `${building.personal_count}\xa0Angestellte`;

                            const body = document.createElement('div');
                            body.classList.add('panel-body', 'hidden');
                            body.setAttribute('building_id', building.id.toString());
                            const loadingImg = document.createElement('img');
                            loadingImg.classList.add('ajaxLoader');
                            loadingImg.src = '/images/ajax-loader.gif';

                            const moduleObserver = new MutationObserver((list, observer) => {
                                if (
                                    list.some(records =>
                                        Array.from(records.addedNodes).some(
                                            el => el instanceof HTMLTableElement
                                        )
                                    )
                                ) {
                                    observer.disconnect();
                                    unsafeWindow.schooling_disable(
                                        unsafeWindow.getSelectedEducationKey()
                                    );
                                }
                            });
                        moduleObservers.push(moduleObserver);
                        moduleObserver.observe(body, { childList: true });

                            headingRight.append(selectSpan, currentLabel);
                            heading.append(headingRight);
                            body.append(loadingImg);
                            buildingDiv.append(heading, body);
                            accordion.append(buildingDiv);
                        });

                    document
                        .querySelector('#alliance_cost')
                        ?.after(staffSelectHeading, accordion);

                    const educationCosts = document.createElement('span');
                    educationCosts.id = 'lsstb-training-education-costs';
                    educationCosts.classList.add('label', 'label-success');
                    educationCosts.textContent = '0\xa0Credits';
                    document
                        .querySelector('#schooling_free')
                        ?.after(' Gesamtkosten:\xa0', educationCosts);

                    // add functions to imitate the behaviour of own schools
                    // fetch amount of educated staff
                    let scrollTimeout;
                    const loadVisibleEducatedCounters = () =>
                        document
                            .querySelectorAll(
                                '.personal-select-heading-building:not([data-education-loaded])'
                            )
                            .forEach(building => {
                                const rect = building.getBoundingClientRect();
                                // this building is not visible => do not load it
                                if (
                                    rect.top <= 0 ||
                                    rect.bottom >=
                                        (unsafeWindow.innerHeight ||
                                            document.documentElement.clientHeight)
                                ) {
                                    return;
                                }
                                const buildingId = building.getAttribute('building_id');
                                const onlyNumber = parseInt(
                                    eduField.value.split(':')[1],
                                    10
                                );

                                fetch(
                                    `/buildings/${schoolBuildingId}/schoolingEducationCheck?education=${onlyNumber}&only_building_id=${buildingId}`
                                )
                                    .then(res =>
                                        res.ok ? res.text() : Promise.reject(res)
                                    )
                                    .then(res => {
                                        building.dataset.educationLoaded = 'true';
                                        // the game uses eval and sends JS as response text 🥴
                                        // eslint-disable-next-line no-eval
                                        eval(res);
                                    })
                                    .catch(console.error);
                            });
                    const scrollEvent = () => {
                        // if no education is selected, abort
                        if (!eduField.value) return;
                        if (scrollTimeout) clearTimeout(scrollTimeout);
                        scrollTimeout = setTimeout(loadVisibleEducatedCounters, 100);
                    };
                    document
                        .querySelector('#iframe-inside-container')
                        ?.addEventListener('scroll', scrollEvent);
                    ctx.on(unsafeWindow, 'scroll', scrollEvent);

                    // create the `schooling_disable` function
                    unsafeWindow.schooling_disable ??= educationKey => {
                        document
                            .querySelectorAll('.schooling_checkbox:disabled')
                            .forEach(checkbox => (checkbox.disabled = false));

                        document
                            .querySelectorAll(`.schooling_checkbox[${educationKey}="true"]`)
                            .forEach(checkbox => {
                                checkbox.checked = false;
                                checkbox.disabled = true;
                            });
                    };
                    // create the `schooling_check_educated_counter` function
                    unsafeWindow.schooling_check_educated_counter ??= () => {
                        document
                            .querySelectorAll('.personal-select-heading-building')
                            .forEach(span => {
                                span.textContent = 'Lade...';
                                span.classList.remove('label', 'label-success');
                                delete span.dataset.educationLoaded;
                            });
                        loadVisibleEducatedCounters();
                    };
                    // create the `free_space_for_personnel_selection` function
                    unsafeWindow.free_space_for_personnel_selection ??= () => {
                        return 10 * parseInt(roomsSelection.value);
                    };
                    // create the `is_free_place_available` function
                    unsafeWindow.is_free_place_available ??= () =>
                        parseInt(
                            document.querySelector('#schooling_free')?.textContent ?? '0'
                        ) > 0;
                    // create the `update_personnel_counter_navbar` function
                    unsafeWindow.update_personnel_counter_navbar ??= () => {
                        const max = unsafeWindow.free_space_for_personnel_selection();
                        const selected = document.querySelectorAll(
                            '.schooling_checkbox:checked'
                        ).length;
                        const free = max - selected;
                        const freeSpan = document.querySelector('#schooling_free');
                        if (freeSpan) {
                            freeSpan.textContent = free.toString();
                        }
                        const duration = getTrainingDuration();
                        educationCosts.textContent = `${(selected * parseInt(form['alliance[cost]'].value ?? '0') * duration).toLocaleString()}\xa0Credits`;
                    };
                    unsafeWindow.update_personnel_counter_navbar();
                    // create the `selectAvailable` function
                    unsafeWindow.selectAvailable ??= (buildingId, withoutEducation) => {
                        const free = parseInt(
                            document.querySelector('#schooling_free')?.textContent ?? '0'
                        );
                        Array.from(
                            document.querySelectorAll(
                                `#personal_table_${buildingId} .schooling_checkbox:not(:disabled):not(:checked)`
                            )
                        )
                            .filter(checkbox => {
                                if (!withoutEducation) return true;
                                return (
                                    (document
                                        .querySelector(
                                            `#school_personal_education_${checkbox.value}`
                                        )
                                        ?.textContent?.trim() ?? '') === ''
                                );
                            })
                            .slice(0, free)
                            .forEach(checkbox => (checkbox.checked = true));
                        unsafeWindow.update_personnel_counter_navbar();
                    };
                    unsafeWindow.update_schooling_free ??= () => {};
                    unsafeWindow.update_costs =
                        unsafeWindow.update_personnel_counter_navbar;

                    unsafeWindow.getSelectedEducation ??= () => {
                        const selectedOption = $('#education_select');
                        // todo update when changed to dropdown
                        const selectedValue = selectedOption.val();
                        if (!selectedValue) {
                            return [];
                        }
                        const valueSplit = selectedValue.split(':');
                        if (valueSplit.length !== 2) {
                            return [];
                        }
                        return valueSplit;
                    };

                    unsafeWindow.getSelectedEducationKey ??= () => {
                        const educationKey = unsafeWindow.getSelectedEducation();
                        if (educationKey.length !== 2) {
                            return undefined;
                        }
                        return educationKey[0];
                    };

                    unsafeWindow.getSelectedEducationValue ??= () => {
                        const educationKey = unsafeWindow.getSelectedEducation();
                        if (educationKey.length !== 2) {
                            return undefined;
                        }
                        return educationKey[1];
                    };

                    // open a building when clicking on the heading
                    ctx.on(document, 'click', e => {
                        const target = e.target;
                        if (!(target instanceof HTMLElement)) return;
                        const heading = target.closest('.personal-select-heading');
                        if (!heading) return;

                        // prevent incompatibility with Lehrgangszuweiser by BOS-Ernie
                        if (
                            heading.querySelector(
                                '.schooling-personnel-select-button, .schooling-personnel-reset-button'
                            )
                        ) {
                            return;
                        }

                        const body = heading.nextElementSibling;
                        body.classList.toggle('hidden');

                        // has not been loaded yet
                        // that may not be executed if other scripts do that too
                        if (heading.matches(':has( + .panel-body .ajaxLoader)')) {
                            const href = heading.getAttribute('href');
                            unsafeWindow.loadedBuildings.push(href);
                            fetch(href)
                                .then(res => res.text())
                                .then(html => {
                                    // ohhh how secure dear game devs 🎶
                                    // we need to use jQuery html here to execute the JS inside
                                    $(body).html(html);
                                    unsafeWindow.schooling_disable(
                                        unsafeWindow.getSelectedEducationKey()
                                    );
                                });
                        }
                    });

                    // detect clicks on staff selectors
                    ctx.on(document, 'click', e => {
                        const target = e.target;
                        if (!(target instanceof HTMLElement)) return;

                        const selectAvailable = target.closest(
                            '.schooling_select_available'
                        );
                        const selectAvailableWithoutEducation = target.closest(
                            '.schooling_select_available_without_education'
                        );
                        const btn = selectAvailable || selectAvailableWithoutEducation;
                        if (!btn) return;

                        e.preventDefault();
                        btn.disabled = true;
                        unsafeWindow.selectAvailable(
                            btn.getAttribute('building_id'),
                            !!selectAvailableWithoutEducation
                        );
                        btn.disabled = false;
                    });

                    // update the total costs when price per day per staff changes
                    const allianceCost = document.querySelector('#alliance_cost');
                    if (allianceCost) ctx.on(allianceCost, 'change', unsafeWindow.update_costs);

                    document.dispatchEvent(
                        new CustomEvent('lehrgangszuweiser:render-personnel-selectors')
                    );
                    document.dispatchEvent(
                        new CustomEvent('ausbildungs-mausschoner:buildings-appended')
                    );

                    return schools;
                })
                .then(schools => {
                    const authToken =
                        document
                            .querySelector('meta[name="csrf-token"]')
                            ?.getAttribute('content') ?? '';

                    // replace the submit buttons
                    // 1. find out which school will be filled with how much staff
                    // 2. if own school: send request to create training for each school
                    // 3. if alliance school: for each school create trainings and fill them
                    const schoolNameMap = new Map();
                    const getRooms = () => {
                        /** @type {string[][]} */
                        const allRooms = [];

                        if (allowEmptyCheckbox.checked) {
                            const roomCount = parseInt(roomsSelection.value || '0');
                            for (let i = 0; i < roomCount; i++) {
                                allRooms.push([]);
                            }

                            const firstSelected = Array.from(schoolingRoomSelections).find(
                                ({ select }) => select.value !== '0'
                            );
                            if (firstSelected) {
                                firstSelected.input.click();
                                eduField.value = firstSelected.input.value;
                            }

                            return allRooms;
                        } else {
                            /** @type {string[]} */
                            const allStaff = Array.from(
                                document.querySelectorAll('.schooling_checkbox:checked')
                            ).map(checkbox => checkbox.value);
                            // slice staff into rooms of 10 peeps each
                            for (let i = 0; i < allStaff.length; i += 10) {
                                allRooms.push(allStaff.slice(i, i + 10));
                            }
                            return allRooms;
                        }
                    };
                    /**
                     * @param {string[][]} rooms
                     * @returns {Record<number, string[][]>}
                     */
                    const assignRoomsToSchools = rooms => {
                        const roomsBySchool = {};
                        for (const school of getUsableSchools(schools)) {
                            schoolNameMap.set(school.id.toString(), school.caption);
                            const freeRooms = getFreeRooms(school);
                            if (!freeRooms) continue;
                            roomsBySchool[school.id] = rooms.splice(0, freeRooms);
                            if (!rooms.length) break;
                        }
                        return roomsBySchool;
                    };

                    /**
                     * @param {number|string} schoolId
                     * @param {string[]} staff
                     * @param {number} rooms
                     * @param {string} education
                     * @param {string} duration
                     * @param {string} cost
                     * @returns {Promise<Response>}
                     */
                    const openSchool = (
                        schoolId,
                        staff,
                        rooms,
                        education,
                        duration,
                        cost
                    ) => {
                        const schoolUrl = new URL(
                            `/buildings/${schoolId}`,
                            unsafeWindow.location.href
                        );
                        schoolUrl.searchParams.set('utf8', '✓');
                        schoolUrl.searchParams.set('authenticity_token', authToken);
                        schoolUrl.searchParams.set('education_select', education);
                        schoolUrl.searchParams.set('alliance[duration]', duration);
                        schoolUrl.searchParams.set('alliance[cost]', cost);
                        schoolUrl.searchParams.set('building_rooms_use', rooms.toString());
                        staff.forEach(id =>
                            schoolUrl.searchParams.append('personal_ids[]', id)
                        );
                        schoolUrl.searchParams.set('commit', 'Ausbilden');
                        const school = schools.find(
                            s => s.id.toString() === schoolId.toString()
                        );
                        for (let i = 0; i < rooms; i++) school.schoolings.push(undefined);
                        return fetch(`/buildings/${schoolId}/education`, {
                            credentials: 'include',
                            headers: {
                                'Content-Type': 'application/x-www-form-urlencoded',
                            },
                            referrer: schoolUrl.href.replace(/\?.*$/, ''),
                            body: schoolUrl.search.replace(/^\?/, ''),
                            method: 'POST',
                            mode: 'cors',
                        });
                    };

                    /**
                     * @param {number|string} schoolingId
                     * @param {string[]} staff
                     * @returns {Promise<Response>}
                     */
                    const fillRoom = (schoolingId, staff) => {
                        const schoolingUrl = new URL(
                            `/schoolings/${schoolingId}`,
                            unsafeWindow.location.href
                        );
                        schoolingUrl.searchParams.set('utf8', '✓');
                        schoolingUrl.searchParams.set('authenticity_token', authToken);
                        staff.forEach(id =>
                            schoolingUrl.searchParams.append('personal_ids[]', id)
                        );
                        schoolingUrl.searchParams.set('commit', 'Ausbilden');
                        return fetch(`/schoolings/${schoolingId}/education`, {
                            credentials: 'include',
                            headers: {
                                'Content-Type': 'application/x-www-form-urlencoded',
                            },
                            referrer: schoolingUrl.href.replace(/\?.*$/, ''),
                            body: schoolingUrl.search.replace(/^\?/, ''),
                            method: 'POST',
                            mode: 'cors',
                        }).catch(e => console.error(e));
                    };

                    const reqOr100ms = req =>
                        Promise.all([req, new Promise(r => setTimeout(r, 1000))])
                            .then(([res]) => res)
                            .catch(e => {
                                console.error(e);
                            });

                    const progressStyle = document.createElement('style');
                    progressStyle.id = 'lsstb-training-progress-style';
                    document.head.append(progressStyle);
                    const setProgressStyle = staff => {
                        const staffSelector = staff.map(s => `[value="${s}"]`).join(', ');
                        progressStyle.textContent = `
                         .panel:has(~ .panel .panel-body .schooling_checkbox:where(${staffSelector})) .panel-heading::before {
                             content: "✅";
                             text-align: center;
                             border-radius: .25em;
                             margin-right: 1em;
                         }

                         .panel-heading:has(+ .panel-body .schooling_checkbox:where(${staffSelector}))::before {
                             content: "⏳️";
                             text-align: center;
                             border-radius: .25em;
                             margin-right: 1em;
                         }
                         `;
                    };

                    const doTheDurchschloedeln = async () => {
                        if (abortedDueToMultipleSchools) return alert(multipleSchoolsAlert);

                        const plannedRooms = getRooms();
                        if (!plannedRooms.length) return alert('Bitte zuerst Personal auswählen.');
                        const roomPlan = assignRoomsToSchools(plannedRooms);
                        if (!Object.keys(roomPlan).length) return alert('Keine freien Klassenzimmer in den gewählten Schulen.');
                        const totalSchools = Object.keys(roomPlan).length;
                        let totalStaff = 0;
                        let filledSchools = 0;
                        let emptyRooms = 0;
                        let emptySchools = 0;
                        for (const rooms of Object.values(roomPlan)) {
                            const staff = rooms.flat().length;
                            totalStaff += staff;

                            if (staff) filledSchools++;

                            const emptyRoomsInSchool = rooms.length - Math.ceil(staff / 10);
                            emptyRooms += emptyRoomsInSchool;
                            if (emptyRoomsInSchool) emptySchools++;
                        }

                        const education = eduField.value;
                        const duration = form['alliance[duration]'].value;
                        const cost = form['alliance[cost]'].value;

                        if (
                            SETTING_SHOW_CONFIRM_DIALOG &&
                            !(await confirmDialog(
                                document
                                    .querySelector(
                                        `select[name="education_select"] option:checked`
                                    )
                                    ?.textContent?.trim() ?? '',
                                totalStaff,
                                filledSchools,
                                getTrainingDuration(),
                                emptyRooms,
                                emptySchools,
                                parseInt(cost),
                                document
                                    .querySelector(
                                        `#alliance_duration option[value="${duration}"]`
                                    )
                                    ?.textContent?.trim() ?? ''
                            ))
                        ) {
                            return;
                        }

                        // disable all form elements and submission fields to prevent edits and double submissions
                        form.querySelectorAll('input, select').forEach(
                            input => (input.disabled = true)
                        );
                        form.classList.add(isDurchschloedelingClass);

                        const currentStateSpan = document.createElement('span');
                        currentStateSpan.id = 'lsstb-training-current-state';
                        currentStateSpan.classList.add('label', 'label-warning');
                        currentStateSpan.style.setProperty('font-size', '14px');
                        currentStateSpan.textContent = `0/${totalSchools.toLocaleString()} Schulen verarbeitet`;
                        const progressWrapper = document.createElement('div');
                        progressWrapper.id = 'lsstb-training-progress-wrapper';
                        progressWrapper.classList.add('progress');
                        progressWrapper.style.setProperty('margin-bottom', '0');
                        progressWrapper.style.setProperty('width', '50%');
                        const progressBar = document.createElement('div');
                        progressBar.classList.add(
                            'progress-bar',
                            'progress-bar-striped',
                            'active'
                        );
                        progressBar.style.setProperty('width', '0%');
                        progressWrapper.append(progressBar);

                        const progressAnchor = document.querySelector(
                            '.navbar.navbar-fixed-bottom div:has(> input[type=submit])'
                        );
                        if (progressAnchor) progressAnchor.after(currentStateSpan, progressWrapper);
                        else form.prepend(currentStateSpan, progressWrapper);

                        const start = Date.now();
                        let progress = 0;

                        const doProgress = schoolId => {
                            progress++;

                            currentStateSpan.textContent = `${progress.toLocaleString()}/${totalSchools.toLocaleString()} Schulen verarbeitet [${schoolNameMap.get(schoolId)}]`;
                            const percentage = progress / totalSchools;
                            progressBar.style.setProperty('width', `${percentage * 100}%`);
                            const elapsed = Date.now() - start;
                            const remaining =
                                (elapsed / progress) * (totalSchools - progress);
                            const endDate = new Date(Date.now() + remaining);
                            progressBar.textContent = [
                                `${percentage.toLocaleString('de', { style: 'percent' })}`,
                                `${Math.ceil(remaining / 1000).toLocaleString('de')}\xa0s`,
                                `ETA: ${endDate.toLocaleTimeString('de')}`,
                            ].join(' / ');
                        };

                        if (!Object.keys(roomPlan).length) return;
                        if (isAllianceSchool) {
                            for (const [schoolId, staff] of Object.entries(roomPlan)) {
                                const staffForSchool = staff.flat();
                                /** @type {Response} */
                                const res = await reqOr100ms(
                                    openSchool(
                                        schoolId,
                                        [],
                                        staff.length,
                                        education,
                                        duration,
                                        cost
                                    )
                                );
                                if (!res || !res.ok) {
                                    throw new Error('Schule ' + (schoolNameMap.get(schoolId) || schoolId) +
                                        ' konnte nicht geöffnet werden' + (res ? ' (HTTP ' + res.status + ')' : ''));
                                }
                                /** @type {number[]} */
                                const schoolingIds = [];
                                if (res.url.includes('/schoolings/')) {
                                    schoolingIds.push(
                                        parseInt(new URL(res.url).pathname.split('/')[2])
                                    );
                                } else {
                                    const schoolDoc = await res
                                        .text()
                                        .then(html =>
                                            new DOMParser().parseFromString(
                                                html,
                                                'text/html'
                                            )
                                        );
                                    schoolingIds.push(
                                        ...Array.from(
                                            schoolDoc.querySelectorAll(
                                                'td:has(.label-warning) + td[sortvalue="10"] + td span[id^="education_schooling_"]'
                                            )
                                        )
                                            .map(span =>
                                                parseInt(
                                                    span.id.split('_').pop()?.toString() ??
                                                        '-1'
                                                )
                                            )
                                            .toSorted((a, b) => b - a)
                                    );
                                }
                                let roomNum = 0;

                                await Promise.all(
                                    // eslint-disable-next-line no-loop-func
                                    staff.map(async room => {
                                        if (!room.length) return;
                                        // setProgressStyle(room);
                                        const schoolingId = schoolingIds.shift();
                                        if (!schoolingId) throw new Error('Geöffnetes Klassenzimmer nicht gefunden');
                                        const fillRes = await reqOr100ms(fillRoom(schoolingId, room));
                                        if (!fillRes || !fillRes.ok) {
                                            throw new Error('Klassenzimmer ' + schoolingId + ' konnte nicht gefüllt werden' +
                                                (fillRes ? ' (HTTP ' + fillRes.status + ')' : ''));
                                        }
                                        roomNum++;
                                        progressBar.style.setProperty(
                                            'width',
                                            `${((progress + roomNum / staff.length) / totalSchools) * 100}%`
                                        );
                                    })
                                );
                                doProgress(schoolId, staffForSchool.length);
                            }
                        } else {
                            // this is an own school
                            for (const [schoolId, staff] of Object.entries(roomPlan)) {
                                const staffForSchool = staff.flat();
                                // setProgressStyle(staffForSchool);
                                const res = await reqOr100ms(
                                    openSchool(
                                        schoolId,
                                        staffForSchool,
                                        staff.length,
                                        education,
                                        duration,
                                        cost
                                    )
                                );
                                if (!res || !res.ok) {
                                    throw new Error('Schule ' + (schoolNameMap.get(schoolId) || schoolId) +
                                        ' konnte nicht gefüllt werden' + (res ? ' (HTTP ' + res.status + ')' : ''));
                                }
                                doProgress(schoolId, staffForSchool.length);
                            }
                        }

                        currentStateSpan.classList.replace(
                            'label-warning',
                            'label-success'
                        );
                        currentStateSpan.textContent = `${totalSchools.toLocaleString()} Schulen erfolgreich gefüllt! 😊`;

                        setTimeout(() => {
                            const nonEmpties = Array.from(schoolingRoomSelections).filter(
                                ({ select }) => select.value !== '0'
                            );
                            const firstEmpty = nonEmpties.shift();
                            if (firstEmpty) firstEmpty.select.value = '0';
                            if (allowEmptyCheckbox.checked && nonEmpties.length) {
                                currentStateSpan.remove();
                                progressWrapper.remove();
                                doTheDurchschloedeln().catch(showFailure);
                            } else {
                                window.location.reload();
                            }
                        }, 2000);
                    };

                    function showFailure(err) {
                            // Formular wieder bedienbar machen, sonst bleibt die Seite gesperrt
                            console.error('[Ausbildungs-Mausschoner]', err);
                            form.querySelectorAll('input, select').forEach(input => (input.disabled = false));
                            form.classList.remove(isDurchschloedelingClass);
                            const state = document.getElementById('lsstb-training-current-state');
                            if (state) {
                                state.classList.replace('label-warning', 'label-danger');
                                state.textContent = 'Fehler: ' + (err.message || err) + ' – bitte Seite neu laden und prüfen.';
                            } else {
                                alert('Ausbilden fehlgeschlagen: ' + (err.message || err));
                            }
                    }

                    ctx.on(form, 'submit', async e => {
                        e.preventDefault();
                        try { await doTheDurchschloedeln(); } catch (err) { showFailure(err); }
                    });
                })
                .catch(err => {
                    if (!form) return;   // keine Schule: nichts zu tun
                    console.error('[Ausbildungs-Mausschoner] Daten nicht ladbar:', err);
                    const errEl = document.createElement('span');
                    errEl.id = 'lsstb-training-load-error';
                    errEl.className = 'text-danger';
                    errEl.textContent = ' ⚠ Daten für freie Klassenzimmer nicht ladbar: ' + (err?.message || err);
                    spinner.after(errEl);
                })
                .finally(() => {
                    spinner.remove();
                    updateSelectStyle();
                });
        },
    });

    // ======================================================================
    // MODUL 12: Zentrale Einstellungen (Neuschrieb, Idee: Jan / jxn_30)
    // Nach [LSS] Central Settings, MIT, Copyright (c) 2025 jxn_30, siehe LIZENZEN am Dateianfang.
    // - Alle Daten laden einzeln; Ladefehler werden im Fenster angezeigt
    //   (nicht mehr verschluckt).
    // - Fahrzeuge werden je Wache geladen, und zwar nur in den Wachen, in denen der
    //   gew\u00e4hlte Typ stehen kann (bei sehr vielen Fahrzeugen ist die Gesamtliste unbrauchbar).
    // - Eigene Tabs, eigenes Overlay: keine Abh\u00e4ngigkeit von Bootstrap-JS.
    // ======================================================================
    // KURZ ERKLÄRT
    //   Was es tut:   Zellen- und Bettenfreigaben, Transporte, Zugfahrzeuge und Ausstattung für viele Gebäude auf einmal.
    //   Wann es lädt: Nur im eigenen Fenster. Fahrzeuge nur aus Wachen, in denen der gewählte Typ stehen kann.
    //   Braucht:      Gebäudeliste, Typdaten.
    //   Anpassbar:    nichts im Code
    register({
        id: 'zentrale-einstellungen',
        name: 'Zentrale Einstellungen',
        description: 'Zentrale Verwaltung von Zellen-/Bettenfreigaben, Transporten, Zugfahrzeugen und Ausstattung.',
        where: 'Spielstartseite (Profilmen\u00fc)',
        match: loc => loc.pathname === '/' || loc.pathname === '',

        init(ctx) {
            const MODAL_ID = 'lsstb-cs-modal';
            const HINT = 'Bitte w\u00e4hle in allen Auswahlfeldern eine Option aus.';
            const NOTE_ALL = 'Leider ist aktuell nicht feststellbar, welche Fahrzeuge neu konfiguriert werden m\u00fcssen, ' +
                'daher werden alle Fahrzeuge konfiguriert und unter falsch gelistet.';

            // ---------- Helfer ----------
            const h = (tag, props = {}, ...kids) => {
                const el = document.createElement(tag);
                Object.entries(props).forEach(([k, v]) => {
                    if (v === null || v === undefined || v === false) return;
                    if (k === 'class') el.className = v;
                    else if (k === 'style') el.style.cssText = v;
                    else el.setAttribute(k, v);
                });
                el.append(...kids.flat().filter(k => k !== null && k !== undefined && k !== false));
                return el;
            };
            const sleep = ms => new Promise(r => setTimeout(r, ms));
            const pct = v => v.toLocaleString('de', { style: 'percent' });
            const link = (href, text) => h('a', { href, class: 'lightbox-open' }, text);
            const csrf = () => document.querySelector('meta[name="csrf-token"]')?.content || '';

            // ---------- Daten ----------
            const cache = {};
            const errors = {};
            let statusEl = null;   // Statuszeile im Ladefenster
            const list = key => cache[key] ?? [];
            const LABELS = {
                vehicles: 'Fahrzeuge', vehiclesPartial: 'Fahrzeuge (teilweise)', buildings: 'Geb\u00e4ude', allianceBuildings: 'Verbandsgeb\u00e4ude',
                equipment: 'Ausr\u00fcstung', roles: 'Verbandsrechte',
            };
            const byCaption = (a, b) => String(a.caption || '').localeCompare(String(b.caption || ''), 'de');

            // Lesende Abrufe laufen über die gedrosselte Warteschlange des Kerns (Wiederholung bei 429/503 inklusive)
            async function fetchJson(url, tries = 4) {
                return ctx.http.json(url, {}, { tries });
            }

            async function fetchArray(url, tries) {
                const data = await fetchJson(url, tries);
                if (!Array.isArray(data)) throw new Error('Unerwartetes Format bei ' + url);
                return data;
            }

            // ---------- Fahrzeuge: nur Wachen laden, in denen der gesuchte Typ stehen kann ----------
            const vehCache = new Map();      // building_id -> [Fahrzeug]
            const vehInflight = new Map();   // building_id -> Promise (gegen Doppelabfragen)
            const cachedVehicles = () => [...vehCache.values()].flat();
            // Index einmal pro Anzeige bauen: spart bei vielen Fahrzeugen die Suche über die ganze Liste je Anhänger/Ausrüstung
            function vehicleIndex() {
                const all = cachedVehicles();
                const byId = new Map();
                const byBT = new Map();   // "Wache:Typ" -> [Fahrzeug] (Reihenfolge wie in der Liste)
                for (const v of all) {
                    byId.set(v.id, v);
                    const k = v.building_id + ':' + v.vehicle_type;
                    const a = byBT.get(k);
                    if (a) a.push(v); else byBT.set(k, [v]);
                }
                return { all, byId, byBT };
            }
            const forgetVehicles = bids => { if (bids) [...bids].forEach(id => vehCache.delete(id)); else vehCache.clear(); };

            function buildingVehicles(b) {
                if (vehCache.has(b.id)) return Promise.resolve();
                if (!vehInflight.has(b.id)) {
                    vehInflight.set(b.id, fetchArray(`/api/buildings/${b.id}/vehicles`, 2)
                        .then(arr => { vehCache.set(b.id, arr.map(normVehicle)); })
                        .finally(() => vehInflight.delete(b.id)));
                }
                return vehInflight.get(b.id);
            }

            // L\u00e4dt die Fahrzeuge aller Wachen, in denen einer der Typen vorkommen kann (laut LSSM-Typliste).
            async function ensureVehicles(typeIds) {
                const types = cache.types || {};
                const btypes = new Set();
                let unknown = false;
                typeIds.forEach(id => {
                    const pb = types[id]?.possibleBuildings;
                    if (Array.isArray(pb) && pb.length) pb.forEach(t => btypes.add(Number(t)));
                    else unknown = true;
                });
                const todo = list('buildings').filter(b => (unknown || btypes.has(Number(b.building_type))) && !vehCache.has(b.id));
                let idx = 0, done = 0, failed = 0;
                const worker = async () => {
                    while (overlay && idx < todo.length) {   // Fenster zu: nicht weiterladen
                        const b = todo[idx++];
                        try { await buildingVehicles(b); }
                        catch (e) { failed++; console.warn('[Zentrale Einstellungen] Wache', b.id, e.message); }
                        done++;
                        if (statusEl) statusEl.textContent = `Lade Fahrzeuge \u2026 Wache ${done}/${todo.length}`;
                    }
                };
                await Promise.all(Array.from({ length: Math.min(3, todo.length) }, worker));
                return { failed, total: todo.length };
            }

            const normVehicle = v => ({
                ...v,
                id: Number(v.id),
                building_id: Number(v.building_id),
                vehicle_type: Number(v.vehicle_type ?? v.vehicle_type_id ?? v.type_id),
                tractive_vehicle_id: v.tractive_vehicle_id == null ? null : Number(v.tractive_vehicle_id),
            });

            // Gebäudelisten kommen aus dem gemeinsamen Cache (Kopie, damit sortiert werden darf)
            const sources = {
                buildings: async force => [...(await ctx.api.buildings({ force }))].sort(byCaption),
                allianceBuildings: async force => [...(await ctx.api.allianceBuildings({ force }))].sort(byCaption),
                equipment: async () => (await fetchArray('/api/equipments')).sort(byCaption),
            };

            // L\u00e4dt eine Quelle; Fehler werden gemerkt, nicht geworfen. Ergebnis nur bei Erfolg im Cache.
            async function load(key, force = false) {
                if (cache[key] && !force) return cache[key];
                try {
                    cache[key] = await sources[key](force);
                    delete errors[key];
                } catch (e) {
                    errors[key] = e;
                    console.error('[Zentrale Einstellungen]', LABELS[key], 'nicht ladbar:', e);
                }
                return cache[key] ?? [];
            }
            const reload = key => { delete cache[key]; return load(key, true); };

            const loadTypes = async () => (cache.types ??= await ctx.api.vehicleTypes());

            let roleFlags = {};
            async function loadRoles() {
                try {
                    const info = await ctx.api.cached('allianceinfo', 10 * 60000, () => fetchJson('/api/allianceinfo'));
                    const me = (info?.users || []).find(u => Number(u.id) === Number(window.user_id));
                    roleFlags = me?.role_flags || {};
                } catch (e) { roleFlags = {}; }
            }
            const hasFinanceRights = () => !!(roleFlags.owner || roleFlags.admin || roleFlags.coadmin || roleFlags.finance);

            // ---------- Anfragen an das Spiel ----------
            // Über die Warteschlange des Kerns, mit Pause danach. acts = der Link löst etwas aus (siehe http)
            async function request(url, opts = {}, acts = false) {
                const res = await ctx.http.request(url, opts, { acts });
                if (!res.ok) throw new Error(`HTTP ${res.status} bei ${url}`);
                await sleep(350);
                return res;
            }

            async function editVehicle(id, data) {
                const html = await (await request(`/vehicles/${id}/edit`)).text();
                const doc = new DOMParser().parseFromString(html, 'text/html');
                const form = doc.querySelector('form.edit_vehicle, form[action^="/vehicles/"]') || doc.querySelector('form');
                if (!form) throw new Error(`Kein Formular gefunden unter /vehicles/${id}/edit`);
                const fd = new FormData(form);
                Object.entries(data).forEach(([k, v]) => { if (v !== -1) fd.set(k, String(v)); });   // -1 = nichts ausgewählt: Wert des Fahrzeugs behalten
                const action = new URL(form.getAttribute('action') || `/vehicles/${id}`, location.origin).href;
                return request(action, { method: (form.getAttribute('method') || 'post').toUpperCase(), body: fd });
            }

            const assignEquipment = (eq, vehicleId) => request(`/equipment_assign_to/${eq.building_id}/${eq.id}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                    utf8: '\u2713', authenticity_token: csrf(), assigned_vehicle_id: String(vehicleId),
                }).toString(),
            });

            // ---------- Formular-Bausteine ----------
            function checkbox(text, key, def = false) {
                const input = h('input', { type: 'checkbox' });
                input.checked = !!ctx.get(key, def);
                input.addEventListener('change', () => ctx.set(key, input.checked));
                return { input, label: h('label', { class: 'cs-check' }, input, '\u00a0' + text) };
            }

            function select(key, title, options = []) {
                const sel = h('select', { class: 'form-control' });
                const saved = key ? String(ctx.get(key, '-1')) : '-1';
                const titleOpt = new Option(title, '-1', saved === '-1', saved === '-1');
                titleOpt.disabled = true;
                sel.append(titleOpt);
                sel.titleOption = titleOpt;
                options.forEach(o => {
                    const { value, text } = typeof o === 'object' ? o : { value: o, text: o };
                    const on = String(value) === saved;
                    sel.append(new Option(text, String(value), on, on));
                });
                if (key) sel.addEventListener('change', () => ctx.set(key, sel.value));
                return sel;
            }

            function taxGroup(key) {
                const group = h('div', { class: 'btn-group' });
                let value = Number(ctx.get(key, 0)) || 0;
                for (let i = 0; i <= 50; i += 10) {
                    const b = h('button', { type: 'button', class: 'btn btn-xs ' + (i === value ? 'btn-success' : 'btn-default') },
                        i ? pct(i / 100) : 'Kostenlos');
                    b.dataset.tax = String(i);
                    group.append(b);
                }
                group.addEventListener('click', e => {
                    const b = e.target.closest('button');
                    if (!b || b.disabled) return;
                    e.preventDefault();
                    group.querySelectorAll('button').forEach(x => { x.className = 'btn btn-xs btn-default'; });
                    b.className = 'btn btn-xs btn-success';
                    value = Number(b.dataset.tax);
                    ctx.set(key, value);
                    group.dispatchEvent(new Event('change', { bubbles: true }));
                });
                group.get = () => value;
                return group;
            }

            const taxOptions = () => [0, 1, 2, 3, 4, 5].map(i => ({ value: i * 10, text: i ? pct(i / 10) : 'Kostenlos' }));
            const distanceOptions = () => [1, 5, 20, 50, 100, 200].map(i => ({ value: i, text: `${i}\u00a0km` }));

            // ---------- Tabs ----------
            function makeTabs(items) {
                const nav = h('ul', { class: 'nav nav-tabs', role: 'tablist' });
                const content = h('div', { class: 'tab-content' });
                let current = null;
                const activate = i => {
                    current = items[i];
                    items.forEach((it, j) => {
                        it.li.classList.toggle('active', j === i);
                        it.holder.classList.toggle('active', j === i);
                    });
                    current.pane.render?.();
                };
                items.forEach((it, i) => {
                    const a = h('a', { href: '#', role: 'tab' }, it.title);
                    a.addEventListener('click', e => { e.preventDefault(); activate(i); });
                    it.li = h('li', { role: 'presentation' }, a);
                    it.holder = h('div', { class: 'tab-pane', role: 'tabpanel' }, it.pane.el);
                    nav.append(it.li);
                    content.append(it.holder);
                });
                return {
                    el: h('div', {}, nav, content),
                    render: () => current?.pane.render?.(),
                    start: () => activate(0),
                };
            }

            // ---------- Pane: Formular + Liste richtig/falsch + "\u00dcbernehmen" ----------
            // compute() liefert { message } oder { correct: [item], wrong: [item] },
            // item = { nodes: [...], apply?: async fn }. Ohne apply = nicht behebbar.
            function makePane({ controls, correct, wrong, note, refresh = [], prepare, compute, loading = 'Lade Fahrzeuge \u2026' }) {
                const form = h('div', { class: 'cs-form' }, ...controls);
                const lists = h('div', { class: 'cs-lists' });
                const warn = h('div', {});
                const el = h('div', {}, form, note ? h('p', { class: 'cs-note' }, note) : null, warn, lists);
                let token = 0;
                const title = (t, n) => t.replace('%s', n.toLocaleString('de'));
                const makeItem = it => {
                    const badge = h('span', { class: 'cs-badge' });
                    const li = h('li', {}, badge, ...it.nodes);
                    li.badge = badge;
                    return li;
                };

                async function render() {
                    const my = ++token;
                    let info = null;
                    const need = prepare ? prepare() : null;
                    if (need) {
                        const hint = h('div', { class: 'cs-hint' }, loading);
                        lists.replaceChildren(hint);
                        statusEl = hint;
                        try { info = await need; }
                        catch (e) { info = { failed: 1, total: 1 }; console.warn('[Zentrale Einstellungen]', e); }
                        if (my !== token) return;   // eine neuere Anzeige hat \u00fcbernommen
                    }
                    warn.className = info?.failed ? 'cs-error' : '';
                    warn.textContent = info?.failed && info.text ? info.text : info?.failed
                        ? `${info.failed} von ${info.total} Wachen nicht ladbar \u2013 die Fahrzeugliste ist unvollst\u00e4ndig. \u201eFahrzeugdaten neu laden\u201c versucht es erneut.`
                        : '';
                    const res = compute();
                    lists.replaceChildren();
                    if (res.message) { lists.append(h('div', { class: 'cs-hint' }, res.message)); return; }

                    const okUl = h('ul', { class: 'cs-list' });
                    const badUl = h('ul', { class: 'cs-list' });
                    const okHead = h('li', { class: 'cs-head' }, title(correct, res.correct.length));
                    const badHead = h('li', { class: 'cs-head' }, title(wrong, res.wrong.length));
                    okUl.append(okHead);
                    badUl.append(badHead);

                    res.correct.forEach(it => okUl.append(makeItem(it)));
                    const fixable = [];
                    res.wrong.forEach(it => {
                        const li = makeItem(it);
                        badUl.append(li);
                        if (it.apply) fixable.push({ li, apply: it.apply, bid: it.bid });
                        else { li.classList.add('cs-danger'); li.badge.textContent = '\u274c'; }
                    });

                    const btn = h('button', { type: 'button', class: 'btn btn-success btn-xs cs-right' }, 'Einstellungen \u00fcbernehmen');
                    btn.disabled = !fixable.length;
                    badHead.append(btn);
                    lists.append(okUl, badUl);

                    btn.addEventListener('click', async e => {
                        e.preventDefault();
                        const dialog = el.closest('.cs-dialog');
                        dialog?.classList.add('cs-busy');
                        let aborted = false;
                        const abort = h('button', { type: 'button', class: 'btn btn-danger btn-xs cs-right' }, 'Abbrechen');
                        abort.addEventListener('click', ev => { ev.preventDefault(); aborted = true; abort.disabled = true; });
                        okHead.append(abort);

                        const bar = h('div', { class: 'progress-bar progress-bar-striped active', style: 'width:0%' });
                        badHead.replaceChildren(h('div', { class: 'progress', style: 'margin:0' }, bar));

                        const t0 = Date.now();
                        let done = 0;
                        const okBids = new Set();
                        for (const it of fixable) {
                            if (aborted) break;
                            it.li.badge.textContent = '\u23f3\ufe0f';
                            try {
                                await it.apply();
                                if (it.bid !== undefined) okBids.add(it.bid);
                                it.li.badge.textContent = '\u2705';
                                okHead.after(it.li);
                            } catch (err) {
                                console.warn('[Zentrale Einstellungen]', err);
                                it.li.badge.textContent = '\u274c';
                                it.li.title = String(err.message || err);
                            }
                            done++;
                            const elapsed = Date.now() - t0;
                            const remaining = (elapsed / done) * (fixable.length - done);
                            bar.style.width = (done / fixable.length * 100) + '%';
                            bar.textContent = [
                                pct(done / fixable.length),
                                `${Math.ceil(remaining / 1000).toLocaleString('de')}\u00a0s`,
                                `ETA:\u00a0${new Date(Date.now() + remaining).toLocaleTimeString('de')}`,
                            ].join(' / ');
                        }
                        await sleep(1000);
                        for (const key of refresh) {
                            if (typeof key === 'function') key(okBids);
                            else await reload(key);
                        }
                        dialog?.classList.remove('cs-busy');
                        render();
                    });
                }

                form.addEventListener('change', render);
                return { el, render };
            }

            // ---------- Pane: Freigaben (Krankenh\u00e4user / Zellen) ----------
            function sharePane({ noun, filter, listKey, shareInput, taxEl, controls }) {
                return makePane({
                    controls,
                    correct: `Passend eingestellte ${noun}: %s`,
                    wrong: `Falsch eingestellte ${noun}: %s`,
                    refresh: [listKey],
                    loading: 'Lade ' + (LABELS[listKey] || listKey) + ' \u2026',
                    prepare: () => (cache[listKey] ? null : load(listKey).then(() => (errors[listKey]
                        ? { failed: 1, total: 1, text: `${LABELS[listKey]} nicht ladbar: ${errors[listKey].message}` }
                        : null))),
                    compute() {
                        const share = shareInput.checked;
                        const tax = taxEl.get();
                        const target = share ? (tax ? pct(tax / 100) : 'Kostenlos') : 'nicht geteilt';
                        const correct = [];
                        const wrong = [];
                        list(listKey).filter(filter).forEach(b => {
                            const shared = !!b.is_alliance_shared;
                            const curTax = Number(b.alliance_share_credits_percentage || 0);
                            const ok = share ? (shared && curTax === tax) : !shared;
                            const current = shared ? (curTax ? pct(curTax / 100) : 'Kostenlos') : 'nicht geteilt';
                            const nodes = [link(`/buildings/${b.id}`, b.caption), ': ', ...(ok ? [] : [current, ' \u27a1\ufe0f ']), target];
                            if (ok) correct.push({ nodes });
                            else wrong.push({
                                nodes,
                                apply: async () => {
                                    if (shared !== share) await request(`/buildings/${b.id}/alliance`, {}, true);
                                    if (share) await request(`/buildings/${b.id}/alliance_costs/${tax / 10}`, {}, true);
                                },
                            });
                        });
                        return { correct, wrong };
                    },
                });
            }

            // ---------- Pane: Fahrzeug-Konfiguration (alle gelten als "falsch") ----------
            function configPane({ typeId, name, controls, ready, summary, fields }) {
                return makePane({
                    controls,
                    correct: `Korrekt konfigurierte ${name}: %s Fahrzeuge`,
                    wrong: `Falsch konfigurierte ${name}: %s Fahrzeuge`,
                    note: NOTE_ALL,
                    refresh: [forgetVehicles],
                    prepare: () => (ready() ? null : ensureVehicles([typeId])),
                    compute() {
                        const msg = ready();
                        if (msg) return { message: msg };
                        const wrong = cachedVehicles().filter(v => v.vehicle_type === typeId).map(v => ({
                            nodes: [link(`/vehicles/${v.id}`, v.caption), ': \u27a1\ufe0f ', summary()],
                            apply: () => editVehicle(v.id, fields()),
                            bid: v.building_id,
                        }));
                        return { correct: [], wrong };
                    },
                });
            }

            // ---------- Fenster ----------
            function fillModal(body) {
                const types = cache.types || {};
                const finance = hasFinanceRights();
                const tabs = [];

                // Krankenh\u00e4user
                const shareBeds = checkbox('Betten freigeben?', 'shareBeds', true);
                const ownBedsTax = taxGroup('ownBedsTax');
                ownBedsTax.classList.add('cs-grow');
                const bedsToggle = () => ownBedsTax.querySelectorAll('button').forEach(b => { b.disabled = !shareBeds.input.checked; });
                shareBeds.input.addEventListener('change', bedsToggle);
                bedsToggle();
                const isHospital = b => b.building_type === 4;
                const ownBeds = sharePane({
                    noun: 'Krankenh\u00e4user', filter: isHospital, listKey: 'buildings',
                    shareInput: shareBeds.input, taxEl: ownBedsTax, controls: [shareBeds.label, ownBedsTax],
                });
                let bedsPane = ownBeds;
                if (finance) {
                    const allianceBedsTax = taxGroup('allianceBedsTax');
                    const allianceBeds = sharePane({
                        noun: 'Krankenh\u00e4user', filter: isHospital, listKey: 'allianceBuildings',
                        shareInput: shareBeds.input, taxEl: allianceBedsTax, controls: [allianceBedsTax],
                    });
                    const t = makeTabs([{ title: 'Eigene Krankenh\u00e4user', pane: ownBeds }, { title: 'Verbands-Krankenh\u00e4user', pane: allianceBeds }]);
                    t.start();
                    bedsPane = t;
                }
                tabs.push({ title: 'Krankenh\u00e4user', pane: bedsPane });

                // Zellen
                const shareCells = checkbox('Zellen freigeben?', 'shareCells', true);
                const ownCellsTax = taxGroup('ownCellsTax');
                ownCellsTax.classList.add('cs-grow');
                const cellsToggle = () => ownCellsTax.querySelectorAll('button').forEach(b => { b.disabled = !shareCells.input.checked; });
                shareCells.input.addEventListener('change', cellsToggle);
                cellsToggle();
                const isCell = b => [6, 16, 19, 29].includes(b.building_type);
                const ownCells = sharePane({
                    noun: 'Geb\u00e4ude', filter: isCell, listKey: 'buildings',
                    shareInput: shareCells.input, taxEl: ownCellsTax, controls: [shareCells.label, ownCellsTax],
                });
                let cellsPane = ownCells;
                if (finance) {
                    const allianceCellsTax = taxGroup('allianceCellsTax');
                    const allianceCells = sharePane({
                        noun: 'Geb\u00e4ude', filter: isCell, listKey: 'allianceBuildings',
                        shareInput: shareCells.input, taxEl: allianceCellsTax, controls: [allianceCellsTax],
                    });
                    const t = makeTabs([{ title: 'Eigene Zellen', pane: ownCells }, { title: 'Verbands-Zellen', pane: allianceCells }]);
                    t.start();
                    cellsPane = t;
                }
                tabs.push({ title: 'Zellen', pane: cellsPane });

                // ELW 1 (SEG)
                {
                    const enabled = checkbox('Sprechw\u00fcnsche automatisch bearbeiten?', 'elw1Enabled', true);
                    const own = checkbox('Nur eigene Krankenh\u00e4user?', 'elw1Own');
                    const ext = checkbox('Nur Krankenh\u00e4user mit passender Erweiterung?', 'elw1Extension');
                    const auto = checkbox('Pendelverkehr aktivieren?', 'elw1Automatic');
                    const general = checkbox('Allgemeine Einstellung?', 'elw1OwnSettings');
                    const tax = select('elw1Tax', 'Maximale Verbandsabgabe', taxOptions());
                    const dist = select('elw1Distance', 'Maximale Entfernung', distanceOptions());
                    const free = select('elw1Free', 'Pl\u00e4tze freilassen', [0, 1, 2, 3, 4, 5]);
                    const dependents = [own.input, ext.input, auto.input, general.input, tax, dist, free];
                    const toggle = () => dependents.forEach(el => { el.disabled = !enabled.input.checked; });
                    enabled.input.addEventListener('change', toggle);
                    toggle();
                    const flags = () => [enabled, own, ext, auto, general].map(c => (c.input.checked ? '\u2705' : '\u274c')).join('');
                    tabs.push({
                        title: 'ELW 1 (SEG)',
                        pane: configPane({
                            typeId: 59, name: 'ELW 1 (SEG)',
                            controls: [enabled.label, own.label, ext.label, auto.label, general.label, tax, dist, free],
                            ready: () => (enabled.input.checked && [tax, dist, free].some(s => s.value === '-1') ? HINT : null),
                            summary: () => `${flags()} ${tax.value}\u00a0%; ${dist.value}\u00a0km; ${free.value}\u00a0Pl\u00e4tze`,
                            fields: () => ({
                                'vehicle[use_general_transport_settings]': Number(general.input.checked),
                                'vehicle[hospital_automatic]': Number(enabled.input.checked),
                                'vehicle[hospital_own]': Number(own.input.checked),
                                'vehicle[hospital_right_building_extension]': Number(ext.input.checked),
                                'vehicle[hospital_automatic_return]': Number(auto.input.checked),
                                'vehicle[hospital_max_price]': Number(tax.value),
                                'vehicle[hospital_max_distance]': Number(dist.value),
                                'vehicle[hospital_free_space]': Number(free.value),
                            }),
                        }),
                    });
                }

                // FuStW (DGL)
                {
                    const enabled = checkbox('Sprechw\u00fcnsche automatisch bearbeiten?', 'fustwDglEnabled', true);
                    const own = checkbox('Nur eigene Zellen?', 'fustwDglOwn');
                    const general = checkbox('Allgemeine Einstellung?', 'fustwDglOwnSettings');
                    const tax = select('fustwDglTax', 'Maximale Verbandsabgabe', taxOptions());
                    const dist = select('fustwDglDistance', 'Maximale Entfernung', distanceOptions());
                    const free = select('fustwDglFree', 'Pl\u00e4tze freilassen', [0, 1, 2, 3, 4, 5]);
                    const delay = h('input', {
                        type: 'number', min: '0', max: '240', class: 'form-control',
                        placeholder: 'Verz\u00f6gerung in Minuten (leer = globaler Standardwert)',
                        title: 'Verz\u00f6gerung in Minuten (leer = globaler Standardwert)',
                    });
                    const dependents = [own.input, general.input, tax, dist, free, delay];
                    const toggle = () => dependents.forEach(el => { el.disabled = !enabled.input.checked; });
                    enabled.input.addEventListener('change', toggle);
                    toggle();
                    const flags = () => [enabled, own, general].map(c => (c.input.checked ? '\u2705' : '\u274c')).join('');
                    const X = 'vehicle[vehicle_extra_information_attributes]';
                    tabs.push({
                        title: 'FuStW (DGL)',
                        pane: configPane({
                            typeId: 103, name: 'FuStW (DGL)',
                            controls: [enabled.label, own.label, general.label, tax, dist, free, delay],
                            ready: () => (enabled.input.checked && [tax, dist, free].some(s => s.value === '-1') ? HINT : null),
                            summary: () => `${flags()} ${tax.value}\u00a0%; ${dist.value}\u00a0km; ${free.value}\u00a0Pl\u00e4tze; ` +
                                (delay.value === '' ? 'Standard-Verz\u00f6gerung' : `${delay.value}\u00a0min`),
                            fields: () => ({
                                'vehicle[use_general_transport_settings]': Number(general.input.checked),
                                [`${X}[police_cell_automatic]`]: Number(enabled.input.checked),
                                [`${X}[police_cell_own]`]: Number(own.input.checked),
                                [`${X}[police_cell_max_price]`]: Number(tax.value),
                                [`${X}[police_cell_max_distance]`]: Number(dist.value),
                                [`${X}[police_cell_free_space]`]: Number(free.value),
                                // leer = globaler Standardwert: leer senden (früher wurde daraus 0 Minuten)
                                'vehicle[prisoner_transportation_delay]': delay.value === '' ? '' : Number(delay.value),
                            }),
                        }),
                    });
                }

                // GRTW
                {
                    const modes = {
                        0: 'Max. 7 leichtverletzte Patienten',
                        1: 'Max. 3 Patienten (auch Schwerverletzte), Notarzt als Besatzung n\u00f6tig',
                    };
                    const mode = select('grtwMode', 'Modus ausw\u00e4hlen', [{ value: 0, text: modes[0] }, { value: 1, text: modes[1] }]);
                    tabs.push({
                        title: 'GRTW',
                        pane: configPane({
                            typeId: 73, name: 'GRTW', controls: [mode],
                            ready: () => (mode.value === '-1' ? HINT : null),
                            summary: () => modes[mode.value],
                            fields: () => ({ 'vehicle[vehicle_mode]': Number(mode.value) }),
                        }),
                    });
                }

                // Zugfahrzeuge
                {
                    const trailerIds = Object.keys(types).filter(id => types[id]?.isTrailer)
                        .sort((a, b) => String(types[a].caption).localeCompare(String(types[b].caption), 'de'));
                    const trailerSel = select('', 'Anh\u00e4nger ausw\u00e4hlen', trailerIds.map(id => ({ value: id, text: types[id].caption })));
                    const random = checkbox('Zuf\u00e4lliges Zugfahrzeug?', 'randomTowing');
                    const towingSel = select('', 'Zugfahrzeug ausw\u00e4hlen');
                    const toggle = () => { towingSel.disabled = random.input.checked; };
                    random.input.addEventListener('change', toggle);
                    toggle();
                    trailerSel.addEventListener('change', () => {
                        towingSel.replaceChildren(towingSel.titleOption);
                        towingSel.titleOption.selected = true;
                        (types[trailerSel.value]?.tractiveVehicles || []).forEach(v => {
                            if (types[v]) towingSel.append(new Option(types[v].caption, String(v)));
                        });
                    });

                    const findTowing = (trailer, towingType, used, idx) => {
                        const cap = String(trailer.caption || '');
                        const roman = cap.match(/[^IVXLCDM][IVXLCDM]+$/)?.[0] ?? '';
                        const arabic = cap.match(/\D\d+$/)?.[0] ?? '';
                        const cands = (idx.byBT.get(trailer.building_id + ':' + towingType) || []).filter(v => !used.has(v.id));
                        const found = cands.find(v => (roman ? String(v.caption || '').endsWith(roman) : true)
                            && (arabic ? String(v.caption || '').endsWith(arabic) : true)) ?? cands[0];
                        if (found) used.add(found.id);
                        return found;
                    };

                    const towingPane = makePane({
                        controls: [trailerSel, random.label, towingSel],
                        correct: 'Korrektes Zugfahrzeug: %s Fahrzeuge',
                        wrong: 'Falsches Zugfahrzeug: %s Fahrzeuge',
                        note: 'Die Zugfahrzeugerkennung arbeitet aktuell sehr primitiv und arbeitet gr\u00f6\u00dftenteils mit den Namen und ' +
                            'vergleicht, ob Anh\u00e4nger & Zugfahrzeug auf die gleiche (r\u00f6mische oder arabische) Zahl enden. Wenn nein, wird ' +
                            'stattdessen das erste Fahrzeug des Types, welches noch nicht verwendet wurde, auf dieser Wache gew\u00e4hlt.',
                        refresh: [forgetVehicles],
                        prepare: () => {
                            if (trailerSel.value === '-1' || (!random.input.checked && towingSel.value === '-1')) return null;
                            // Das Zugfahrzeug muss auf derselben Wache stehen wie der Anh\u00e4nger. Es reicht also,
                            // die Wachen zu laden, in denen der Anh\u00e4ngertyp stehen kann (dort kommt die ganze Fahrzeugliste mit).
                            return ensureVehicles([Number(trailerSel.value)]);
                        },
                        compute() {
                            if (trailerSel.value === '-1' || (!random.input.checked && towingSel.value === '-1')) return { message: HINT };
                            const idx = vehicleIndex();
                            const trailers = idx.all.filter(v => v.vehicle_type === Number(trailerSel.value));
                            const used = new Set();
                            const correct = [];
                            const wrong = [];
                            trailers.forEach(v => {
                                const towing = random.input.checked ? null : findTowing(v, Number(towingSel.value), used, idx);
                                const ok = random.input.checked
                                    ? !!v.tractive_random
                                    : (!v.tractive_random && towing && v.tractive_vehicle_id === towing.id);
                                const target = random.input.checked ? '\ud83c\udfb2'
                                    : (towing ? link(`/vehicles/${towing.id}`, towing.caption) : '\u26a0\ufe0f Kein passendes Zugfahrzeug gefunden!');
                                const cur = v.tractive_random ? '\ud83c\udfb2'
                                    : (v.tractive_vehicle_id
                                        ? link(`/vehicles/${v.tractive_vehicle_id}`, idx.byId.get(v.tractive_vehicle_id)?.caption || `#${v.tractive_vehicle_id}`)
                                        : 'keins');
                                const nodes = [link(`/vehicles/${v.id}`, v.caption), ': ', ...(ok ? [] : [cur, ' \u27a1\ufe0f ']), target];
                                if (ok) { correct.push({ nodes }); return; }
                                if (!random.input.checked && !towing) { wrong.push({ nodes }); return; }
                                const data = { 'vehicle[tractive_random]': Number(random.input.checked) };
                                if (towing) data['vehicle[tractive_vehicle_id]'] = towing.id;
                                wrong.push({ nodes, apply: () => editVehicle(v.id, data), bid: v.building_id });
                            });
                            return { correct, wrong };
                        },
                    });
                    tabs.push({ title: 'Zugfahrzeuge', pane: towingPane });
                }

                // Ausr\u00fcstung
                {
                    const eqTypes = new Map();
                    const eqSel = select('', 'Ausr\u00fcstung ausw\u00e4hlen');
                    const eqNote = h('div', { class: 'cs-hint' });
                    let eqReady = false, eqLoading = null;
                    // Die Ausrüstungsliste ist groß: sie wird erst geladen, wenn der Tab geöffnet wird
                    function ensureEquipment() {
                        if (eqReady) return Promise.resolve(true);
                        if (!eqLoading) {
                            eqLoading = (async () => {
                                await load('equipment');
                                if (errors.equipment || !cache.equipment) return false;
                                list('equipment').forEach(e => eqTypes.set(e.equipment_type, { caption: e.caption, size: e.size }));
                                [...eqTypes].forEach(([value, { caption }]) => eqSel.append(new Option(caption, String(value))));
                                eqReady = true;
                                return true;
                            })().finally(() => { eqLoading = null; });
                        }
                        return eqLoading;
                    }
                    const logSel = select('', 'Logistik-Fahrzeug ausw\u00e4hlen');
                    eqSel.addEventListener('change', () => {
                        logSel.replaceChildren(logSel.titleOption);
                        logSel.titleOption.selected = true;
                        if (eqSel.value === '-1') return;
                        const size = eqTypes.get(eqSel.value)?.size ?? 0;
                        Object.entries(types).filter(([, t]) => (t?.equipmentCapacity ?? 0) >= size)
                            .forEach(([id, t]) => logSel.append(new Option(t.caption, String(id))));
                    });

                    const eqBase = makePane({
                        controls: [eqSel, logSel],
                        correct: 'Korrektes Logistikfahrzeug: %s Ausr\u00fcstungen',
                        wrong: 'Falsches Logistikfahrzeug: %s Ausr\u00fcstungen',
                        note: 'Diese Funktion ist zum halbwegs funktionieren gedacht, nicht zum gut aussehen.',
                        refresh: ['equipment'],
                        prepare: () => (eqSel.value === '-1' || logSel.value === '-1' ? null : ensureVehicles([Number(logSel.value)])),
                        compute() {
                            if (eqSel.value === '-1' || logSel.value === '-1') return { message: HINT };
                            const idx = vehicleIndex();
                            const buildingsById = new Map(list('buildings').map(b => [b.id, b]));
                            const correct = [];
                            const wrong = [];
                            list('equipment').filter(e => e.equipment_type === eqSel.value).forEach(e => {
                                const logistic = (idx.byBT.get(Number(e.building_id) + ':' + Number(logSel.value)) || [])[0];
                                const ok = !!logistic && logistic.id === Number(e.assigned_vehicle_id);
                                const cur = idx.byId.get(Number(e.assigned_vehicle_id));
                                const building = buildingsById.get(e.building_id);
                                const nodes = [
                                    e.caption, ': ',
                                    ...(ok ? [] : [cur?.caption ?? '', ' \u27a1\ufe0f ']),
                                    ...(logistic ? [logistic.caption] : [
                                        '\u26a0\ufe0f Kein passendes Logistik-Fahrzeug gefunden! ',
                                        ...(building ? [link(`/buildings/${e.building_id}`, `(${building.caption})`)] : []),
                                    ]),
                                ];
                                if (ok) correct.push({ nodes });
                                else if (logistic) wrong.push({ nodes, apply: () => assignEquipment(e, logistic.id) });
                                else wrong.push({ nodes });
                            });
                            return { correct, wrong };
                        },
                    });
                    eqBase.el.prepend(eqNote);
                    const eqPane = {
                        el: eqBase.el,
                        render: async () => {
                            if (!eqReady) {
                                eqNote.className = 'cs-hint';
                                eqNote.textContent = 'Lade Ausr\u00fcstung \u2026';
                                const ok = await ensureEquipment();
                                if (!ok) {
                                    eqNote.className = 'cs-error';
                                    eqNote.textContent = `${LABELS.equipment} nicht ladbar: ${errors.equipment?.message || 'unbekannter Fehler'}`;
                                    return;
                                }
                                eqNote.className = '';
                                eqNote.textContent = '';
                            }
                            eqBase.render();
                        },
                    };
                    tabs.push({ title: 'Ausr\u00fcstung', pane: eqPane });
                }

                const main = makeTabs(tabs);
                main.start();
                const reloadBtn = h('button', { type: 'button', class: 'btn btn-default btn-xs' }, 'Fahrzeugdaten neu laden');
                reloadBtn.addEventListener('click', () => { forgetVehicles(); main.render(); });
                body.append(main.el, h('p', { class: 'cs-note' },
                    'Wenn Werte offensichtlich falsch sind, kann es helfen, das Spiel einmal neu zu laden. ', reloadBtn));
            }

            // ---------- Overlay ----------
            ctx.addStyle(`
                #${MODAL_ID} { position:fixed; top:0; right:0; bottom:0; left:0; z-index:3000; background:rgba(0,0,0,.5);
                    display:flex; justify-content:center; align-items:flex-start; padding:30px 15px; overflow:auto; }
                #${MODAL_ID} .cs-dialog { position:relative; background:#fff; color:#333; border-radius:6px; width:min(1250px,100%);
                    max-height:calc(100vh - 60px); overflow:auto; padding:15px; box-sizing:border-box; }
                body.dark #${MODAL_ID} .cs-dialog { background:#2b2b2b; color:#eee; }
                #${MODAL_ID} .cs-close { position:sticky; top:0; float:right; z-index:2; cursor:pointer; font-size:24px; line-height:1; }
                #${MODAL_ID} .cs-dialog.cs-busy .cs-close { display:none; }
                #${MODAL_ID} .cs-dialog.cs-busy .nav-tabs, #${MODAL_ID} .cs-dialog.cs-busy .cs-form { pointer-events:none; opacity:.55; }
                #${MODAL_ID} .cs-form { display:flex; flex-wrap:wrap; gap:1em; align-items:center; margin:12px 0; }
                #${MODAL_ID} .cs-form > * { flex:1 1 0; min-width:180px; }
                #${MODAL_ID} .cs-form > .btn-group { flex:0 0 auto; }
                #${MODAL_ID} .cs-form > .cs-grow { flex:1 1 0; }
                #${MODAL_ID} .cs-check { font-weight:normal; margin:0; text-align:right; }
                #${MODAL_ID} .cs-note, #${MODAL_ID} .cs-hint { margin:8px 0; }
                #${MODAL_ID} .cs-lists { display:flex; gap:1em; align-items:flex-start; }
                #${MODAL_ID} .cs-list { flex:1 1 0; margin:0; padding:0; list-style:none; min-width:0; }
                #${MODAL_ID} .cs-list li { padding:10px 15px; margin-bottom:-1px; border:1px solid #ddd; background:#fff; color:#333; }
                body.dark #${MODAL_ID} .cs-list li { background:#3a3a3a; border-color:#000; color:#fff; }
                #${MODAL_ID} .cs-list li.cs-head { font-weight:bold; background:#f5f5f5; }
                body.dark #${MODAL_ID} .cs-list li.cs-head { background:#505050; }
                #${MODAL_ID} .cs-list li.cs-danger { background:#f2dede; }
                body.dark #${MODAL_ID} .cs-list li.cs-danger { background:rgb(67,26,26); }
                #${MODAL_ID} .cs-badge { float:right; }
                #${MODAL_ID} .cs-right { float:right; margin-left:6px; }
                #${MODAL_ID} .cs-error { margin:10px 0; padding:8px 12px; border-radius:4px; background:#f2dede; color:#a94442; }
            `);

            let overlay = null;
            const closeModal = () => { if (overlay) { overlay.remove(); overlay = null; } };

            async function openModal() {
                closeModal();
                const dialog = h('div', { class: 'cs-dialog' });
                const close = h('span', { class: 'cs-close', title: 'Schlie\u00dfen' }, '\u00d7');
                close.addEventListener('click', closeModal);
                statusEl = h('span', {}, 'Lade Daten \u2026');
                const body = h('div', {}, statusEl);
                dialog.append(close, body);
                overlay = h('div', { id: MODAL_ID }, dialog);
                overlay.addEventListener('mousedown', e => {
                    if (e.target === overlay && !dialog.classList.contains('cs-busy')) closeModal();
                });
                document.body.append(overlay);
                const mine = overlay;

                // Verbandsrechte zuerst: Verbandsgeb\u00e4ude werden nur mit Finanzrechten gebraucht
                await loadRoles();
                // Ausrüstung und Verbandsgebäude werden erst geladen, wenn der jeweilige Tab geöffnet wird
                // Gebäude immer frisch: die Freigabe ist ein Umschalter, ein alter Stand würde sie umkehren
                delete cache.allianceBuildings;
                await Promise.all([loadTypes(), load('buildings', true)]);
                if (overlay !== mine) return;   // zwischenzeitlich geschlossen

                body.replaceChildren();
                const problems = Object.keys(errors);
                if (problems.length) {
                    body.append(h('div', { class: 'cs-error' },
                        h('b', {}, 'Nicht alles konnte geladen werden:'),
                        h('ul', { style: 'margin:4px 0 0' },
                            ...problems.map(k => h('li', {}, `${LABELS[k] || k}: ${errors[k].message}`)))));
                }
                fillModal(body);
            }

            // Nicht schließen, während Einstellungen übernommen werden (der Vorgang liefe sonst unsichtbar weiter)
            ctx.on(document, 'keydown', e => {
                if (e.key === 'Escape' && overlay && !overlay.querySelector('.cs-dialog.cs-busy')) closeModal();
            });

            // ---------- Men\u00fceintrag ----------
            const triggerA = h('a', { href: '#' },
                h('img', { src: '/favicon.ico', width: '24', height: '24' }), '\u00a0Zentrale Einstellungen');
            triggerA.addEventListener('click', e => { e.preventDefault(); openModal(); });
            const triggerLi = h('li', { class: 'lsstb-central-settings' }, triggerA);
            const ensureTrigger = () => {
                if (triggerLi.isConnected) return;
                document.querySelector('#menu_profile + .dropdown-menu > li.divider')?.before(triggerLi);
            };
            ensureTrigger();
            ctx.interval(ensureTrigger, 2000);

            ctx.onCleanup(() => { closeModal(); triggerLi.remove(); });
        },
    });
    // ======================================================================
    // MODUL 13: Fahrzeuge umbenennen
    // Fahrzeuge einer Wache oder Leitstelle nach Vorlage umbenennen, mit Vorschau, Gegenprobe und Rückgängig.
    // Vorlagen aus dem LSS-Manager V3 ({old}, {vehicleType}, {tagging} …) funktionieren unverändert.
    // Einstellungen liegen wie im Einzel-Script unter "lssToolbox_rename", vorhandene Vorlagen bleiben also erhalten.
    // ======================================================================
    // KURZ ERKLÄRT
    //   Was es tut:   Benennt Fahrzeuge einer Wache oder Leitstelle nach einer Vorlage um, mit Vorschau und Rückgängig.
    //   Wann es lädt: Nur nach Klick auf den Knopf. Bei einer Leitstelle alle zugehörigen Wachen nacheinander.
    //   Braucht:      Gebäudeliste, Typdaten. Vorlagen stellst du im Fenster ein.
    //   Anpassbar:    DELAY_MS (Suche nach "★ ANPASSBAR")
    register({
        id: 'fahrzeuge-umbenennen',
        name: 'Fahrzeuge umbenennen',
        description: 'Fahrzeuge einer Wache oder Leitstelle nach Vorlage umbenennen, mit Vorschau und Rückgängig.',
        where: 'Wachen- und Leitstellenseite',
        match: loc => /^\/buildings\/\d+\/?$/.test(loc.pathname),

        init(ctx) {
            // ---------------------------------------------------------------- Konfiguration
            const STORE_KEY = 'lssToolbox_rename';
            const MIN_LEN = 2;
            const MAX_LEN = 150;
            // ★ ANPASSBAR: darf größer werden, nicht kleiner.
            const DELAY_MS = 250;          // Pause zwischen zwei Fahrzeugen
            const MAX_ERRORS_IN_ROW = 3;   // danach bricht das Speichern ab
            const DISPATCH_TYPE = 7;       // Gebäudetyp Leitstelle

            // Typnamen nach Typ-ID (Index = ID). Neue Typen ohne Eintrag kommen aus der LSSM-Typliste.
            const TYPES = (
                'LF 20|LF 10|DLK 23|ELW 1|RW|GW-A|LF 8/6|LF 20/16|LF 10/6|LF 16-TS|' +
                'GW-Öl|GW-L2-Wasser|GW-Messtechnik|SW 1000|SW 2000|SW 2000-Tr|SW-Kats|TLF 2000|TLF 3000|TLF 8/8|' +
                'TLF 8/18|TLF 16/24-Tr|TLF 16/25|TLF 16/45|TLF 20/40|TLF 20/40-SL|TLF 16|GW-Gefahrgut|RTW|NEF|' +
                'HLF 20|RTH|FuStW|GW-Höhenrettung|ELW 2|leBefKw|MTW|TSF-W|KTW|GKW|' +
                'MTW-TZ|MzGW (FGr N)|LKW K 9|BRmG R|Anh DLE|MLW 5|WLF|AB-Rüst|AB-Atemschutz|AB-Öl|' +
                'GruKw|FüKW (Polizei)|GefKw|Dekon-P|AB-Dekon-P|KdoW-LNA|KdoW-OrgL|FwK|KTW Typ B|ELW 1 (SEG)|' +
                'GW-San|Polizeihubschrauber|AB-Schlauch|GW-Taucher|GW-Wasserrettung|LKW 7 Lkr 19 tm|Anh MzB|Anh SchlB|Anh MzAB|Tauchkraftwagen|' +
                'MZB|AB-MZB|WaWe 10|GRTW|NAW|FLF|Rettungstreppe|AB-Gefahrgut|AB-Einsatzleitung|SEK - ZF|' +
                'SEK - MTF|MEK - ZF|MEK - MTF|GW-Werkfeuerwehr|ULF mit Löscharm|TM 50|Turbolöscher|TLF 4000|KLF|MLF|' +
                'HLF 10|Rettungshundefahrzeug|Anh Hund|MTW-O|DHuFüKW|Polizeimotorrad|Außenlastbehälter (allgemein)|ITW|Zivilstreifenwagen||' +
                'MLW 4|Anh SwPu|Anh 7|FuStW (DGL)|GW-L1|GW-L2|MTF-L|LF-L|AB-L|MzGW SB|' +
                'NEA50|NEA50|NEA200|NEA200|GW-Lüfter|Anh Lüfter|AB-Lüfter|AB-Tank|Kleintankwagen|AB-Lösch|' +
                'Tankwagen|GTLF|LKW 7 Lbw (FGr E)|LKW 7 Lbw (FGr WP)|MTW-OV|MTW-Tr UL|MTF Drohne|GW-UAS|ELW Drohne|ELW 2 Drohne|' +
                'GW-Bt|Bt-Kombi|FKH|Bt LKW|Pferdetransporter klein|Pferdetransporter groß|Anh Pferdetransport|Zugfahrzeug Pferdetransport|GW-Verpflegung|GW-Küche|' +
                'MTW-Verpflegung|FKH|AB-Küche|Anh Schlauch|FüKW (THW)|FüKomKW|Anh FüLa|FmKW|MTW-FGr K|GW-Bergrettung (NEF)|' +
                'GW-Bergrettung|ELW Bergrettung|ATV|Hundestaffel (Bergrettung)|Schneefahrzeug|Anh Höhenrettung (Bergrettung)|Polizeihubschrauber mit verbauter Winde|RTH Winde|GW-Höhenrettung (Bergrettung)|Seenotrettungskreuzer|' +
                'Seenotrettungsboot|Hubschrauber (Seenotrettung)|RW-Schiene|HLF Schiene|AB-Schiene|LauKw|PTLF 4000|SLF|Anh Sonderlöschmittel|AB-Sonderlöschmittel|' +
                'AB-Wasser/Schaum|GW-TeSi|LKW Technik (Notstrom)|MTW-TeSi|Anh TeSi|Anh NEA 50|LKW 7 Lbw (FGr Log-V)|MTW-FGr Log-V|Anh 12 Lbw (FGr Log-V)|AB-NEA50|' +
                'AB-NEA200|MzGW (FGr BrB)|Mobilkran|Anh Plattform (FGr BrB)|FuStW (AP)|GW-Tierrettung|Anh Tierrettung|TLF 3000 W|TLF 5000 W|GTLF 10000 W|' +
                'GW-Waldbrand|Anh Waldbrand|AB-Waldbrand|ITH'
            ).split('|');

            const PLACEHOLDERS = {
                kuerzel: 'Eigenes Kürzel für den Fahrzeugtyp',
                typ: 'Fahrzeugtyp',
                nr: 'Zähler je Typ und Wache',
                nr2: 'Zähler zweistellig (01, 02 …)',
                nrroem: 'Zähler in römischen Zahlen',
                wache: 'Name der Wache',
                wachenalias: 'Eigener Alias der Wache',
                leitstelle: 'Name der Leitstelle',
                leitstellenalias: 'Eigener Alias der Leitstelle',
                alt: 'Bisheriger Name',
                id: 'Fahrzeug-ID',
            };

            // Vorlagen aus dem LSS-Manager V3 funktionieren damit unverändert.
            const SYNONYMS = {
                old: 'alt',
                vehicleType: 'typ',
                tagging: 'kuerzel',
                stationName: 'wache',
                stationAlias: 'wachenalias',
                dispatch: 'leitstelle',
                dispatchAlias: 'leitstellenalias',
                number: 'nr',
                numberRoman: 'nrroem',
            };

            // ---------------------------------------------------------------- Speicher
            const loadStore = () => {
                let saved = {};
                try { saved = JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { saved = {}; }
                const s = Object.assign({ template: '{kuerzel} {nr}', start: 1, singleWithout: false, types: {}, buildings: {}, undo: null }, saved);
                if (!s.types || typeof s.types !== 'object') s.types = {};
                if (!s.buildings || typeof s.buildings !== 'object') s.buildings = {};
                if (!Array.isArray(s.undo) || !s.undo.length) s.undo = null;
                return s;
            };
            const store = loadStore();
            const persist = () => {
                try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); return true; } catch { return false; }
            };

            // ---------------------------------------------------------------- Namenslogik
            const lssmNames = new Map();   // Typ-ID -> Name aus der LSSM-Typliste (Rückfall für neue Typen)
            const typeName = v => TYPES[v.vehicle_type] || lssmNames.get(String(v.vehicle_type)) ||
                v.vehicle_type_caption || `Typ ${v.vehicle_type}`;
            const clean = s => String(s).replace(/\s+/g, ' ').trim();

            function toRoman(n) {
                const map = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
                    [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
                let out = '';
                for (const [value, sign] of map) while (n >= value) { out += sign; n -= value; }
                return out;
            }

            function unknownPlaceholders(template) {
                return [...template.matchAll(/{([^{}]*)}/g)]
                    .map(m => m[1])
                    .filter(key => !Object.hasOwn(PLACEHOLDERS, key) && !Object.hasOwn(SYNONYMS, key));
            }

            /** Liefert für jedes Fahrzeug { id, vehicle, old, name, error }. Ändert nichts. */
            function buildNames(vehicles, buildings, cfg) {
                const groups = new Map();
                for (const v of [...vehicles].sort((a, b) => a.id - b.id)) {
                    const key = `${v.building_id}/${v.vehicle_type}`;
                    if (!groups.has(key)) groups.set(key, []);
                    groups.get(key).push(v.id);
                }
                const start = Math.max(0, parseInt(cfg.start, 10) || 0);

                return vehicles.map(v => {
                    const group = groups.get(`${v.building_id}/${v.vehicle_type}`);
                    const nr = cfg.singleWithout && group.length === 1 ? null : start + group.indexOf(v.id);
                    const station = buildings.get(v.building_id);
                    const dispatch = buildings.get(station?.leitstelle_building_id);
                    const values = {
                        id: v.id,
                        alt: v.caption,
                        typ: typeName(v),
                        kuerzel: cfg.types[v.vehicle_type] || typeName(v),
                        wache: station?.caption ?? '',
                        wachenalias: cfg.buildings[station?.id] || station?.caption || '',
                        leitstelle: dispatch?.caption ?? '',
                        leitstellenalias: cfg.buildings[dispatch?.id] || dispatch?.caption || '',
                        nr: nr ?? '',
                        nr2: nr === null ? '' : String(nr).padStart(2, '0'),
                        nrroem: nr === null ? '' : toRoman(nr),
                    };
                    const name = clean(
                        cfg.template.replace(/{([^{}]*)}/g, (match, key) => values[SYNONYMS[key] ?? key] ?? match)
                    );
                    const error =
                        name.length > MAX_LEN ? `zu lang (${name.length}/${MAX_LEN})` : name.length < MIN_LEN ? 'zu kurz' : '';
                    return { id: v.id, vehicle: v, old: v.caption, name, error };
                });
            }

            // ---------------------------------------------------------------- Zugriff aufs Spiel
            const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

            async function request(url, init = {}) {
                const res = await ctx.http.request(url, { cache: 'no-store', ...init });
                if (res.redirected && /\/users\/sign_in/.test(res.url)) throw new Error('nicht eingeloggt');
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return res;
            }

            async function loadData(buildingId, onProgress) {
                ctx.api.vehicleTypes()
                    .then(d => Object.entries(d || {}).forEach(([id, t]) => { if (t && t.caption) lssmNames.set(id, t.caption); }))
                    .catch(() => { /* nur Rückfall, nicht nötig */ });
                const list = await ctx.api.buildings({ force: true });
                const buildings = new Map(list.map(b => [b.id, b]));
                const building = buildings.get(buildingId);
                if (!building) throw new Error('Das ist keines deiner Gebäude.');
                return { building, buildings, vehicles: await loadVehicles(building, buildings, { onProgress }) };
            }

            // Gebäude ohne eigene Fahrzeuge (Schulen, Krankenhaus, Leitstelle, Bereitstellungsraum, Verbandszellen)
            const NO_VEHICLES = new Set([1, 3, 4, 7, 8, 10, 14, 16, 27]);
            const READ_PAUSE_MS = 300;

            /**
             * Einzelne Wache: ein Abruf. Leitstelle: ihre Wachen nacheinander, nicht mehr alle Fahrzeuge des Accounts.
             * only: nur diese Wachen lesen (Gegenprobe). onProgress(fertig, gesamt) === false bricht ab.
             */
            async function loadVehicles(building, buildings, { only = null, onProgress = null } = {}) {
                const ids = building.building_type !== DISPATCH_TYPE ? [building.id]
                    : [...buildings.values()]
                        .filter(b => b.leitstelle_building_id === building.id && !NO_VEHICLES.has(b.building_type) && (!only || only.has(b.id)))
                        .map(b => b.id);
                const all = [];
                for (let i = 0; i < ids.length; i++) {
                    if (onProgress && onProgress(i, ids.length) === false) throw new Error('abgebrochen');
                    if (i) await sleep(READ_PAUSE_MS);
                    const url = `/api/buildings/${ids[i]}/vehicles`;
                    const d = await (await request(url)).json();
                    if (!Array.isArray(d)) throw new Error('Unerwartetes Format bei ' + url);
                    all.push(...d);
                }
                return all;
            }

            /** Holt das Formular des Spiels, trägt den Namen ein und schickt es unverändert ab. */
            async function saveName(vehicleId, name) {
                const html = await (await request(`/vehicles/${vehicleId}/editName`)).text();
                const doc = new DOMParser().parseFromString(html, 'text/html');
                const input = doc.querySelector(`[name="vehicle[caption]"], #vehicle_new_name_${vehicleId}`);
                const form = input?.closest('form');
                if (!form) throw new Error('Formular nicht gefunden');
                input.value = name;

                const headers = {
                    'X-Requested-With': 'XMLHttpRequest',
                    Accept: 'text/javascript, text/html, */*;q=0.5',
                };
                const token = document.querySelector('meta[name="csrf-token"]')?.content;
                if (token) headers['X-CSRF-Token'] = token;
                await request(form.getAttribute('action') || `/vehicles/${vehicleId}`, {
                    method: 'POST',
                    headers,
                    body: new URLSearchParams(new FormData(form)),
                });
            }

            // ---------------------------------------------------------------- Oberfläche
            function h(tag, props = {}, ...children) {
                const el = Object.assign(document.createElement(tag), props);
                el.append(...children);
                return el;
            }

            ctx.addStyle(`
.ltr{--bg:#fff;--fg:#222;--mut:#666;--line:#d5d5d5;--soft:#f4f4f4;--bad:#b3261e;
 width:min(960px,96vw);max-height:92vh;padding:0;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--fg);font-size:14px}
body.dark .ltr{--bg:#2b2b2b;--fg:#eee;--mut:#aaa;--line:#4a4a4a;--soft:#363636;--bad:#ff8a80}
.ltr[open]{display:flex;flex-direction:column}
.ltr::backdrop{background:rgba(0,0,0,.5)}
.ltr header,.ltr footer{display:flex;gap:8px;align-items:center;padding:10px 14px;flex-wrap:wrap}
.ltr header{border-bottom:1px solid var(--line)}.ltr footer{border-top:1px solid var(--line)}
.ltr header strong,.ltr .ltr-status{flex:1;min-width:0}
.ltr main{padding:12px 14px;overflow:auto;flex:1;min-height:0}
.ltr input[type=text],.ltr input[type=number],.ltr select{background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:4px;padding:5px 8px;font:inherit}
.ltr .ltr-tpl{width:100%;font-family:monospace}
.ltr .ltr-row{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center;margin:8px 0}
.ltr label{font-weight:normal;margin:0;display:inline-flex;gap:6px;align-items:center}
.ltr input[type=checkbox]{margin:0}.ltr input[type=number]{width:70px}
.ltr .ltr-chip{background:var(--soft);color:var(--fg);border:1px solid var(--line);border-radius:4px;padding:2px 7px;font-family:monospace;font-size:12px;cursor:pointer}
.ltr details{margin:8px 0}.ltr summary{cursor:pointer;display:list-item}
.ltr .ltr-alias{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:6px 16px;padding:8px 0}
.ltr .ltr-alias label{display:grid;grid-template-columns:1fr 130px}
.ltr .ltr-alias input{width:100%}
.ltr table{width:100%;border-collapse:collapse}
.ltr th,.ltr td{text-align:left;padding:5px 8px;border-bottom:1px solid var(--line);overflow-wrap:anywhere}
.ltr td:first-child,.ltr th:first-child{width:28px}.ltr td:last-child{width:130px}
.ltr .ltr-mut{color:var(--mut)}.ltr .ltr-bad{color:var(--bad)}`);

            let dialog = null;
            let abortRun = null;   // bricht ein laufendes Speichern ab (beim Ausschalten des Moduls)

            async function open(buildingId) {
                if (dialog) return;

                const title = h('strong', { textContent: 'Fahrzeuge umbenennen' });
                const closeBtn = h('button', { type: 'button', className: 'btn btn-default btn-sm', textContent: 'Schließen' });
                const main = h('main', {}, 'Lade Fahrzeuge …');
                const dlg = h('dialog', { className: 'ltr' }, h('header', {}, title, closeBtn), main);
                dialog = dlg;
                let busy = false;
                closeBtn.onclick = () => !busy && dlg.close();
                dlg.addEventListener('cancel', e => busy && e.preventDefault());
                dlg.addEventListener('close', () => {
                    dlg.remove();
                    if (dialog === dlg) dialog = null;
                });
                // Tastenkürzel des Spiels (und anderer Module) sollen beim Tippen nicht auslösen
                for (const type of ['keydown', 'keyup', 'keypress']) dlg.addEventListener(type, e => e.stopPropagation());
                document.body.append(dlg);
                dlg.showModal();

                let data;
                try {
                    data = await loadData(buildingId, (done, total) => {
                        if (dialog !== dlg) return false;   // Fenster geschlossen: nicht weiterladen
                        if (total > 1) main.textContent = `Lade Fahrzeuge … Wache ${done + 1} von ${total}`;
                    });
                } catch (err) {
                    main.replaceChildren(h('p', { className: 'ltr-bad', textContent: `Laden fehlgeschlagen: ${err.message}` }));
                    return;
                }
                if (dialog !== dlg) return;
                title.textContent = `Fahrzeuge umbenennen: ${data.building.caption}`;
                if (!data.vehicles.length) return main.replaceChildren('Hier gibt es keine Fahrzeuge.');

                // --- Eingaben
                const excluded = new Set();
                const results = new Map(); // id -> Text nach dem Speichern
                let rows = [];

                const tpl = h('input', { type: 'text', className: 'ltr-tpl', value: store.template });
                tpl.setAttribute('aria-label', 'Namensvorlage');
                const chips = Object.entries(PLACEHOLDERS).map(([key, info]) =>
                    h('button', {
                        type: 'button',
                        className: 'ltr-chip',
                        textContent: `{${key}}`,
                        title: info,
                        onclick() {
                            tpl.setRangeText(`{${key}}`, tpl.selectionStart, tpl.selectionEnd, 'end');
                            tpl.focus();
                            changed();
                        },
                    })
                );
                const start = h('input', { type: 'number', min: 0, value: store.start });
                const single = h('input', { type: 'checkbox', checked: store.singleWithout });
                const present = new Map(data.vehicles.map(v => [v.vehicle_type, typeName(v)]));
                const typesSorted = [...present].sort((a, b) => a[1].localeCompare(b[1], 'de'));
                const filter = h('select', {}, new Option('Alle Typen', ''), ...typesSorted.map(([id, n]) => new Option(n, id)));

                const aliasInput = (label, target, id) =>
                    h('label', {}, label, h('input', {
                        type: 'text',
                        value: target[id] ?? '',
                        placeholder: label,
                        oninput() {
                            if (this.value.trim()) target[id] = this.value.trim();
                            else delete target[id];
                            changed();
                        },
                    }));
                const usedBuildings = new Map();
                for (const v of data.vehicles) {
                    const station = data.buildings.get(v.building_id);
                    const dispatch = data.buildings.get(station?.leitstelle_building_id);
                    for (const b of [dispatch, station]) if (b) usedBuildings.set(b.id, b);
                }

                const preview = h('div');
                const status = h('span', { className: 'ltr-status' });
                status.setAttribute('role', 'status');
                const undoBtn = h('button', { type: 'button', className: 'btn btn-default btn-sm' });
                const stopBtn = h('button', { type: 'button', className: 'btn btn-danger btn-sm', textContent: 'Stopp', hidden: true });
                const saveBtn = h('button', { type: 'button', className: 'btn btn-success btn-sm' });

                const controls = h('fieldset', { style: 'border:0;padding:0;margin:0;min-width:0' },
                    tpl,
                    h('div', { className: 'ltr-row', style: 'gap:6px' }, ...chips),
                    h('div', { className: 'ltr-row' },
                        h('label', {}, 'Zähler ab', start),
                        h('label', {}, single, 'Einzelne Fahrzeuge ohne Nummer'),
                        h('label', {}, 'Nur', filter)
                    ),
                    h('details', {}, h('summary', { textContent: 'Kürzel für Fahrzeugtypen' }),
                        h('div', { className: 'ltr-alias' }, ...typesSorted.map(([id, n]) => aliasInput(n, store.types, id)))),
                    h('details', {}, h('summary', { textContent: 'Aliase für Wachen und Leitstelle' }),
                        h('div', { className: 'ltr-alias' }, ...[...usedBuildings.values()].map(b => aliasInput(b.caption, store.buildings, b.id)))),
                    preview
                );
                main.replaceChildren(controls);
                dlg.append(h('footer', {}, status, undoBtn, stopBtn, saveBtn));

                // --- Vorschau
                const selected = () => rows.filter(r => !r.error && !excluded.has(r.id));

                function updateButtons() {
                    const n = selected().length;
                    saveBtn.textContent = n === 1 ? '1 Fahrzeug umbenennen' : `${n} Fahrzeuge umbenennen`;
                    saveBtn.disabled = busy || !n;
                    undoBtn.hidden = !store.undo?.length;
                    undoBtn.textContent = `Letzte Umbenennung rückgängig (${store.undo?.length ?? 0})`;
                    undoBtn.disabled = closeBtn.disabled = controls.disabled = busy;
                    stopBtn.hidden = !busy;
                }

                function render() {
                    const unknown = unknownPlaceholders(store.template);
                    const all = unknown.length || !store.template
                        ? []
                        : buildNames(data.vehicles, data.buildings, store).filter(
                            r => !filter.value || r.vehicle.vehicle_type === Number(filter.value)
                        );
                    rows = all.filter(r => r.name !== r.old);
                    if (unknown.length) {
                        preview.replaceChildren(h('p', {
                            className: 'ltr-bad',
                            textContent: `Unbekannter Platzhalter: ${unknown.map(k => `{${k}}`).join(', ')}`,
                        }));
                    } else {
                        const selectable = rows.filter(r => !r.error);
                        const toggleAll = h('input', {
                            type: 'checkbox',
                            checked: selectable.some(r => !excluded.has(r.id)),
                            disabled: !selectable.length,
                            onchange() {
                                for (const r of selectable) this.checked ? excluded.delete(r.id) : excluded.add(r.id);
                                render();
                            },
                        });
                        toggleAll.setAttribute('aria-label', 'Alle auswählen');
                        const body = rows.map(r => {
                            const box = h('input', {
                                type: 'checkbox',
                                checked: !r.error && !excluded.has(r.id),
                                disabled: !!r.error,
                                onchange() {
                                    this.checked ? excluded.delete(r.id) : excluded.add(r.id);
                                    updateButtons();
                                },
                            });
                            box.setAttribute('aria-label', `${r.old} umbenennen`);
                            r.cell = h('td', { textContent: r.error || results.get(r.id) || '', className: r.error || results.has(r.id) ? 'ltr-bad' : '' });
                            return h('tr', {}, h('td', {}, box), h('td', { textContent: r.old }), h('td', { textContent: r.name }), r.cell);
                        });
                        const same = all.length - rows.length;
                        preview.replaceChildren(
                            h('p', { className: 'ltr-mut', textContent: `${rows.length} Änderungen, ${same} Fahrzeuge heißen schon richtig.` }),
                            ...(rows.length
                                ? [h('table', {},
                                    h('thead', {}, h('tr', {}, h('th', {}, toggleAll), h('th', { textContent: 'Alt' }), h('th', { textContent: 'Neu' }), h('th'))),
                                    h('tbody', {}, ...body))]
                                : [])
                        );
                    }
                    updateButtons();
                }

                let timer;
                function changed() {
                    store.template = tpl.value.trim();
                    store.start = Math.max(0, parseInt(start.value, 10) || 0);
                    store.singleWithout = single.checked;
                    // Bis die Vorschau stimmt, darf nicht gespeichert werden.
                    saveBtn.disabled = true;
                    clearTimeout(timer);
                    timer = setTimeout(() => {
                        persist();
                        results.clear();
                        render();
                    }, 200);
                }
                tpl.oninput = start.oninput = single.onchange = filter.onchange = changed;

                // --- Speichern
                async function run(jobs, isUndo) {
                    if (busy || !jobs.length) return;
                    let stop = false;
                    let errorsInRow = 0;
                    const sent = [];
                    busy = true;
                    results.clear();
                    stopBtn.disabled = false;
                    stopBtn.onclick = () => {
                        stop = true;
                        stopBtn.disabled = true;
                    };
                    abortRun = () => { stop = true; };
                    updateButtons();
                    const warnUnload = e => e.preventDefault();
                    window.addEventListener('beforeunload', warnUnload);

                    const previousUndo = store.undo ?? [];
                    try {
                        for (const [i, job] of jobs.entries()) {
                            if (stop) break;
                            status.textContent = `${i + 1} von ${jobs.length}: ${job.name}`;
                            // Vor dem Absenden merken, damit Rückgängig auch nach einem Absturz geht
                            if (!isUndo) {
                                store.undo = [...sent, job].map(j => ({ id: j.id, name: j.old }));
                                persist();
                            }
                            try {
                                await saveName(job.id, job.name);
                                sent.push(job);
                                errorsInRow = 0;
                                if (job.cell) job.cell.textContent = '✓';
                            } catch (err) {
                                results.set(job.id, err.message);
                                if (job.cell) Object.assign(job.cell, { textContent: err.message, className: 'ltr-bad' });
                                if (++errorsInRow >= MAX_ERRORS_IN_ROW) break;
                            }
                            await sleep(DELAY_MS);
                        }

                        // Gegenprobe: Was steht jetzt wirklich im Spiel?
                        let confirmed = null;
                        const sentIds = new Set(sent.map(j => j.id));
                        status.textContent = 'Prüfe Ergebnis …';
                        try {
                            // nur die Wachen neu lesen, in denen etwas umbenannt wurde
                            const touched = new Set(data.vehicles.filter(v => sentIds.has(v.id)).map(v => v.building_id));
                            const fresh = await loadVehicles(data.building, data.buildings, {
                                only: touched,
                                onProgress: (i, n) => { if (n > 1) status.textContent = `Gegenprobe … Wache ${i + 1} von ${n}`; },
                            });
                            data.vehicles = data.building.building_type === DISPATCH_TYPE
                                ? [...data.vehicles.filter(v => !touched.has(v.building_id)), ...fresh] : fresh;
                            const now = new Map(data.vehicles.map(v => [v.id, v.caption]));
                            confirmed = 0;
                            for (const job of sent) {
                                // Rückgängig kann Fahrzeuge anderer Wachen betreffen
                                if (!now.has(job.id) || clean(now.get(job.id)) === clean(job.name)) confirmed++;
                                else results.set(job.id, 'nicht übernommen');
                            }
                        } catch {
                            for (const v of data.vehicles) if (sentIds.has(v.id)) v.caption = jobs.find(j => j.id === v.id).name;
                        }

                        if (isUndo) store.undo = previousUndo.filter(u => !sentIds.has(u.id));
                        else store.undo = sent.length ? sent.map(j => ({ id: j.id, name: j.old })) : previousUndo;
                        if (!store.undo.length) store.undo = null;
                        persist();

                        const done = confirmed ?? sent.length;
                        status.textContent =
                            `${done} von ${jobs.length} umbenannt` +
                            (confirmed === null ? ' (Gegenprobe fehlgeschlagen)' : '') +
                            (stop ? ', gestoppt' : errorsInRow >= MAX_ERRORS_IN_ROW ? ', nach mehreren Fehlern abgebrochen' : '') +
                            '. Die Seite zeigt die neuen Namen nach dem Neuladen.';
                    } finally {
                        window.removeEventListener('beforeunload', warnUnload);
                        abortRun = null;
                        busy = false;
                        if (dialog === dlg) {
                            const msg = status.textContent;
                            render();
                            status.textContent = msg;
                        }
                    }
                }

                saveBtn.onclick = () => run(selected(), false);
                undoBtn.onclick = () => run((store.undo ?? []).map(u => ({ ...u })), true);
                render();
                tpl.focus();
            }

            // ---------------------------------------------------------------- Einbindung
            const buildingId = Number(location.pathname.match(/^\/buildings\/(\d+)\/?$/)?.[1]);
            function ensureButton() {
                if (document.getElementById('ltr-open')) return;
                const anchor = document.querySelector('h1') || document.querySelector('#vehicle_table');
                if (!buildingId || !anchor || !document.querySelector('#vehicle_table, #tab_vehicle')) return;
                const btn = h('button', {
                    id: 'ltr-open',
                    type: 'button',
                    className: 'btn btn-default btn-xs',
                    textContent: 'Fahrzeuge umbenennen',
                    onclick: () => open(buildingId),
                });
                btn.style.marginLeft = '6px';
                anchor.tagName === 'H1' ? anchor.after(btn) : anchor.before(btn);
            }
            ensureButton();
            ctx.interval(ensureButton, 2000);   // Fahrzeug-Tab kann nachgeladen werden

            ctx.onCleanup(() => {
                if (abortRun) abortRun();
                document.getElementById('ltr-open')?.remove();
                if (dialog) { try { dialog.close(); } catch { /* schon zu */ } dialog?.remove(); dialog = null; }
            });
        },
    });

    // ======================================================================
    // GEMEINSAM: Fahrzeugbestand mit Live-Status (für Statuszähler und Dashboard)
    // Lädt den gemeinsamen Bestand (api.allVehicles, seitenweise) einmal und hält den Status danach über die Funkmeldungen des Spiels
    // (window.radioMessage) aktuell. Alle 10 min wird zur Sicherheit neu geladen.
    // ======================================================================
    const STATUSES = [1, 2, 3, 4, 5, 6, 7, 9];
    const STATUS_TEXT = {
        1: 'Einsatzbereit über Funk', 2: 'Einsatzbereit auf Wache', 3: 'Alarmiert / auf Anfahrt',
        4: 'Am Einsatzort', 5: 'Sprechwunsch', 6: 'Nicht einsatzbereit', 7: 'Patient aufgenommen',
        9: 'Warten auf Transport / Zielort',
    };
    const Fleet = (() => {
        const vehicles = new Map();      // id -> { id, caption, vehicle_type, vehicle_type_caption, fms_real, fms_show, building_id, target_type, target_id }
        const subs = new Set();
        let loadedAt = 0, loading = null, hookWrapper = null, hookActive = false, hookOrig = null;
        let notifyTimer = null, reloadTimer = null, refreshTimer = null;

        let missed = [];                 // Funkmeldungen, die während des Ladens eintreffen

        function notify() {
            if (notifyTimer) return;
            notifyTimer = setTimeout(() => { notifyTimer = null; subs.forEach(cb => { try { cb(); } catch (e) { console.error('[LSS-Toolbox] Fleet', e); } }); }, 250);
        }
        function load(force) {
            if (loading) return loading;
            if (!force && loadedAt && Date.now() - loadedAt < 60000) return Promise.resolve(vehicles);
            missed = [];
            loading = api.allVehicles({ force: !!force }).then(list => {
                vehicles.clear();
                list.forEach(v => vehicles.set(v.id, v));
                loadedAt = Date.now();
                notify();
                return vehicles;
            }).finally(() => {
                loading = null;
                // Das Laden dauert mehrere Seiten: inzwischen gemeldete Status auf den neuen Bestand anwenden
                const late = missed;
                missed = [];
                if (loadedAt) late.forEach(onRadio);
            });
            return loading;
        }
        // Funkmeldung eines eigenen Fahrzeugs: Status und Ziel übernehmen; unbekanntes Fahrzeug -> bald neu laden
        function onRadio(m) {
            if (!m || m.type !== 'vehicle_fms' || (window.user_id && m.user_id !== window.user_id)) return;
            if (loading) missed.push(m);
            const v = vehicles.get(m.id);
            if (!v) {
                if (loading || !loadedAt) return;   // Bestand kommt noch, kein zusätzliches Neuladen
                if (!reloadTimer) reloadTimer = setTimeout(() => { reloadTimer = null; load(true).catch(() => {}); }, 30000);
                return;
            }
            v.fms_real = Number(m.fms_real);
            v.fms_show = Number(m.fms ?? m.fms_real);
            if (m.caption) v.caption = m.caption;
            v.target_type = m.target_building_id ? 'building' : (m.mission_id ? 'mission' : null);
            v.target_id = m.target_building_id || m.mission_id || null;
            notify();
        }
        function hook() {
            hookActive = true;
            if (hookWrapper && window.radioMessage === hookWrapper) return;
            if (typeof window.radioMessage !== 'function') return;   // noch nicht da -> nächster Versuch
            hookOrig = window.radioMessage;
            const orig = hookOrig;
            hookWrapper = function (m) {
                if (hookActive) { try { onRadio(m); } catch (e) { console.error('[LSS-Toolbox] Funk', e); } }
                return orig.apply(this, arguments);
            };
            window.radioMessage = hookWrapper;
        }
        function unhook() {
            hookActive = false;   // Wrapper bleibt ggf. in der Kette (andere Scripte), tut dann aber nichts
            if (hookWrapper && window.radioMessage === hookWrapper) { window.radioMessage = hookOrig; hookWrapper = null; }
        }
        return {
            vehicles, load,
            // Anmelden: lädt bei Bedarf, hängt sich an den Funk; Rückgabe = Abmelden
            subscribe(cb) {
                subs.add(cb);
                if (subs.size === 1) {
                    hook();
                    refreshTimer = setInterval(() => { hook(); if (!document.hidden && Date.now() - loadedAt > 10 * 60000) load(true).catch(() => {}); }, 30000);
                }
                load().catch(e => console.warn('[LSS-Toolbox] Fahrzeuge nicht ladbar:', e));
                return () => {
                    subs.delete(cb);
                    if (!subs.size) { unhook(); clearInterval(refreshTimer); refreshTimer = null; }
                };
            },
            // Status lokal setzen (nach erfolgreichem Umschalten), bis die Funkmeldung kommt
            setLocal(id, fms) { const v = vehicles.get(id); if (v) { v.fms_real = fms; v.fms_show = fms; notify(); } },
            counts() {
                const c = Object.fromEntries(STATUSES.map(s => [s, 0]));
                vehicles.forEach(v => { if (c[v.fms_show] !== undefined) c[v.fms_show]++; });
                return c;
            },
            get loaded() { return loadedAt > 0; },
        };
    })();
    // Öffnet im Dashboard die Fahrzeugliste eines Status
    const openStatusOverview = status => window.dispatchEvent(new CustomEvent('lsstb:status-overview', { detail: status }));

    // ======================================================================
    // MODUL 14: Statuszähler
    // ======================================================================
    // KURZ ERKLÄRT
    //   Was es tut:   Zeigt über dem Funk, wie viele Fahrzeuge in welchem Status sind.
    //   Wann es lädt: Beim Start den kompletten Fahrzeugbestand, danach alle 10 Minuten. Dazwischen zählt der Funk mit.
    //   Braucht:      Gemeinsamer Fahrzeugbestand (Fleet). Einstellungen über das Zahnrad im Spiel.
    //   Anpassbar:    nichts im Code
    register({
        id: 'status-zaehler',
        name: 'Statuszähler',
        description: 'Zeigt über dem Funk, wie viele Fahrzeuge in welchem Status sind. Klick auf einen Status öffnet die Fahrzeugliste (Modul Dashboard).',
        where: 'Hauptseite (Funk)',
        match: loc => IS_TOP && (loc.pathname === '/' || loc.pathname === ''),

        init(ctx) {
            const ID = 'lsstb-statuscounter';
            const cfg = () => Object.assign({ hideZero: false, percent: false, blinkOnlyGt0: true }, ctx.get('cfg', {}));

            ctx.addStyle(`
                #${ID} { display:flex; flex-wrap:wrap; align-items:center; gap:3px; width:100%; margin-top:.4em; }
                #${ID} .building_list_fms { cursor:pointer; margin:0; }
                #${ID} .building_list_fms.lsstb-noblink { background-image:none; animation:none; }
                #${ID} .lsstb-sc-gear { margin-left:auto; cursor:pointer; opacity:.6; font-size:13px; padding:0 4px; user-select:none; }
                #${ID} .lsstb-sc-gear:hover { opacity:1; }
                #${ID} .lsstb-sc-pct { font-weight:normal; opacity:.85; margin-left:3px; }
                #${ID}-menu { position:absolute; z-index:10050; background:#222; color:#eee; border:1px solid #555; border-radius:4px;
                    padding:6px 10px; font-size:12px; box-shadow:0 2px 8px rgba(0,0,0,.4); }
                #${ID}-menu label { display:block; font-weight:normal; margin:3px 0; cursor:pointer; white-space:nowrap; }
            `);

            let box = null;
            function ensureBox() {
                if (box && document.body.contains(box)) return box;
                const heading = document.getElementById('radio_panel_heading');
                if (!heading) return null;
                box = document.createElement('div');
                box.id = ID;
                box.addEventListener('click', e => {
                    const b = e.target.closest('[data-status]');
                    if (b) { openStatusOverview(Number(b.dataset.status)); return; }
                    if (e.target.closest('.lsstb-sc-gear')) toggleMenu(e.target);
                });
                heading.append(box);
                return box;
            }

            function render() {
                const el = ensureBox();
                if (!el) return;
                if (el.matches(':active')) return;   // Maustaste gerade gedrückt: Klick nicht verlieren
                const c = cfg();
                const counts = Fleet.counts();
                const total = Fleet.vehicles.size || 1;
                el.textContent = '';
                if (!Fleet.loaded) {
                    el.append(Object.assign(document.createElement('small'), { textContent: 'Statuszähler lädt …' }));
                    return;
                }
                STATUSES.forEach(s => {
                    const n = counts[s] || 0;
                    if (c.hideZero && !n) return;
                    const b = document.createElement('span');
                    b.className = `building_list_fms building_list_fms_${s}`;
                    if (s === 5 && c.blinkOnlyGt0 && !n) b.classList.add('lsstb-noblink');
                    b.dataset.status = s;
                    b.title = `Status ${s}: ${STATUS_TEXT[s]} – ${n.toLocaleString('de-DE')} Fahrzeuge (Klick: Liste)`;
                    b.textContent = n.toLocaleString('de-DE');
                    if (c.percent) {
                        const p = document.createElement('span');
                        p.className = 'lsstb-sc-pct';
                        p.textContent = `(${(n / total * 100).toLocaleString('de-DE', { maximumFractionDigits: 1 })} %)`;
                        b.append(p);
                    }
                    el.append(b);
                });
                const gear = document.createElement('span');
                gear.className = 'lsstb-sc-gear';
                gear.title = 'Einstellungen Statuszähler';
                gear.textContent = '⚙';
                el.append(gear);
            }

            function toggleMenu(anchor) {
                const old = document.getElementById(ID + '-menu');
                if (old) { old.remove(); return; }
                const c = cfg();
                const menu = document.createElement('div');
                menu.id = ID + '-menu';
                [['hideZero', 'Status ohne Fahrzeuge ausblenden'], ['percent', 'Prozente anzeigen'], ['blinkOnlyGt0', 'S5 nur blinken, wenn Fahrzeuge in S5']]
                    .forEach(([k, label]) => {
                        const l = document.createElement('label');
                        const cb = Object.assign(document.createElement('input'), { type: 'checkbox', checked: !!c[k] });
                        cb.addEventListener('change', () => { const n = cfg(); n[k] = cb.checked; ctx.set('cfg', n); render(); });
                        l.append(cb, ' ', label);
                        menu.append(l);
                    });
                const r = anchor.getBoundingClientRect();
                menu.style.top = (window.scrollY + r.bottom + 4) + 'px';
                menu.style.left = Math.max(4, window.scrollX + r.right - 260) + 'px';
                document.body.append(menu);
            }
            ctx.on(document, 'click', e => {
                const menu = document.getElementById(ID + '-menu');
                if (menu && !menu.contains(e.target) && !e.target.closest('.lsstb-sc-gear')) menu.remove();
            });

            const unsub = Fleet.subscribe(render);
            render();
            ctx.interval(() => { if (!box || !document.body.contains(box)) render(); }, 3000);   // Funkbereich kann neu aufgebaut werden
            ctx.onCleanup(() => {
                unsub();
                document.getElementById(ID)?.remove();
                document.getElementById(ID + '-menu')?.remove();
            });
        },
    });

    // ======================================================================
    // PERSONAL ZUWEISEN: gemeinsame Regeln für Wachen-Ausstatter (Modul 16) und Protokoll (Modul 27)
    //   Ein Aufruf von assign() gilt für genau ein Fahrzeug. Aufrufen nur nach einem echten Klick, nie in einer Schleife.
    //   request kommt aus createRequest(): immer nacheinander und ohne automatische Wiederholung.
    // ======================================================================
    const STAFF = (() => {
        const sleep = ms => new Promise(r => setTimeout(r, ms));

        // Kleinwachen zählen zur gleichen Art wie die große Wache
        const SMALL = { 18: 0, 19: 6, 20: 2 };
        const kindOf = b => SMALL[b.building_type] ?? b.building_type;
        // Welche Ausbildung zählt, wenn ein Typ (z. B. NEF) in mehreren Organisationen vorkommt
        const ORG = {
            0: 'Feuerwehr', 2: 'Rettungsdienst', 5: 'Rettungsdienst', 6: 'Polizei', 9: 'THW',
            11: 'Polizei', 12: 'Rettungsdienst', 13: 'Polizei', 17: 'Polizei', 24: 'Polizei', 29: 'Polizei',
            26: 'Wasserrettung', 28: 'Wasserrettung',
        };

        // Anfragen nacheinander mit Abstand. state.pauseUntil und state.blocked merken sich eine Bremse des Servers (429)
        function createRequest(S, CFG) {
            let chain = Promise.resolve();
            let lastRequest = 0;
            return function request(url, init) {
                const run = async () => {
                    const block = S.pauseUntil - Date.now();
                    if (S.blocked && block > 0)
                        throw new Error(
                            `Der Server bremst gerade. Bitte noch ${Math.ceil(block / 1000)} s warten.`
                        );
                    S.blocked = false;
                    const wait = lastRequest + CFG.readPauseMs - Date.now();
                    if (wait > 0) await sleep(wait);
                    try {
                        const res = await fetch(url, { credentials: 'same-origin', ...init });
                        if (res.status === 429) {
                            S.blocked = true;
                            S.pauseUntil = Date.now() + CFG.blockedMs;
                            throw new Error('Zu viele Anfragen (429). Eine Minute Pause.');
                        }
                        return res;
                    } finally {
                        lastRequest = Date.now();
                    }
                };
                const p = chain.then(run);
                chain = p.catch(() => {});
                return p;
            };
        }

        // Kurzname aus dem Personal -> Name des Lehrgangs, damit derselbe Lehrgang nicht doppelt auftaucht
        const courseName = n => EDU.EDU_MAP[n] ? n
            : (Object.keys(EDU.EDU_MAP).find(k => EDU.EDU_MAP[k] === n) ?? n);

        // Sitzplätze eines Fahrzeugtyps, typ = Eintrag aus den Typdaten
        const seatsOf = typ => typ?.staff?.max || typ?.staff?.min || 1;

        // [{ name, need }]: gleiche Quelle wie Ausbildungscheck und Kauf-Tab (EDU)
        function coursesFor(type, typ, building, seats = seatsOf(typ)) {
            if (!typ) return [];
            const own = building && ORG[kindOf(building)];
            const only = typ.schooling?.[own] ? { ...typ, schooling: { [own]: typ.schooling[own] } } : typ;
            const list = EDU.requirements(type, only).map(q => ({ name: courseName(q.name), need: Math.min(q.need, seats) }));
            // Alle Sitzplätze werden mit Ausgebildeten besetzt, auch wenn das Fahrzeug selbst weniger verlangt:
            // Einsätze fordern oft mehrere Ausgebildete, sonst heißt es dort "es fehlen noch x".
            // Bei mehreren Lehrgängen gilt je Lehrgang die nötige Zahl, der Rest hat irgendeinen davon (siehe planStaff).
            if (list.length === 1) list[0].need = seats;
            return list;
        }

        const csrf = () => document.querySelector('meta[name="csrf-token"]')?.content ?? '';

        // Zuweisungsseite lesen: wer ist frei, wer schon zugewiesen, wer passt zu welchem Lehrgang?
        function parseStaff(html, courses) {
            const doc = new DOMParser().parseFromString(html, 'text/html');
            const trs = [...doc.querySelectorAll('#personal_table tbody tr')].filter(tr => tr.querySelector('td'));
            if (!trs.length) throw new Error('Personalliste nicht gefunden.');
            const eduCol = [...doc.querySelectorAll('#personal_table thead th')].findIndex(th => /ausbildung/i.test(th.textContent));
            // Lehrgangsschlüssel stehen im Filter des Spiels (Wert = Schlüssel, Text = Name)
            const options = [...doc.querySelectorAll('select.education-filter option')]
                .filter(o => o.value !== 'all' && o.value !== 'no-education');
            const keysOf = courses.map(c => new Set(options.filter(o => EDU.matchEduName(c.name, o.textContent.trim())).map(o => o.value)));
            return trs.map(tr => {
                let keys = [];
                try { keys = JSON.parse(tr.getAttribute('data-filterable-by') || '[]'); } catch (e) { /* ohne Angabe */ }
                const cell = eduCol >= 0 ? tr.querySelectorAll('td')[eduCol] : null;
                if (cell) cell.querySelectorAll('br').forEach(br => br.replaceWith('\n'));
                const names = (cell?.textContent ?? '').split(/[,;\n]+/).map(x => x.trim()).filter(Boolean);
                const button = tr.querySelector('a.btn-success[personal_id]');
                const assigned = !!tr.querySelector('.btn-assigned');
                const inSchool = !!tr.querySelector('span[data-education-key]');
                const elsewhere = !assigned && !!tr.querySelector('a[href*="/vehicles/"]:not([personal_id])');
                return {
                    href: button?.getAttribute('href'),
                    assigned, inSchool, elsewhere,
                    free: !!button && !assigned && !inSchool && !elsewhere,
                    skills: keys.length || names.length,
                    fits: courses.map((c, i) => keys.some(k => keysOf[i].has(k)) || names.some(n => EDU.matchEduName(c.name, n))),
                };
            });
        }

        // Wen zuweisen? Nur Leute mit passender Ausbildung: erst was je Lehrgang nötig ist, dann bis alle
        // Sitzplätze (crew) besetzt sind. lacking = Lehrgänge, für die es nicht reicht, short = so viele Leute fehlen insgesamt
        function planStaff(people, courses, crew) {
            const open = courses.map((c, i) => Math.max(0, c.need - people.filter(p => p.assigned && p.fits[i]).length));
            const pick = [];
            const useful = p => p.fits.filter((f, i) => f && open[i] > 0).length;
            const pool = people.filter(p => p.free);
            for (;;) {
                const best = pool.filter(p => !pick.includes(p) && useful(p) > 0)
                    .sort((a, b) => useful(b) - useful(a) || a.skills - b.skills)[0];
                if (!best) break;
                pick.push(best);
                best.fits.forEach((f, i) => { if (f && open[i] > 0) open[i]--; });
            }
            const lacking = courses.map((c, i) => ({ ...c, i, lack: open[i] })).filter(c => c.lack > 0);
            let short = Math.max(0, crew - people.filter(p => p.assigned && p.fits.some(Boolean)).length - pick.length);
            for (const p of pool.sort((a, b) => a.skills - b.skills))
                if (short > 0 && p.fits.some(Boolean) && !pick.includes(p)) { pick.push(p); short--; }
            return { pick, lacking, short };
        }

        // Aktuellen Status frisch vom Spiel holen. no-store: sonst kann der Browser die Antwort von eben noch einmal liefern
        async function readFms(request, id) {
            const res = await request(`/api/v2/vehicles/${id}`, { cache: 'no-store' });
            if (!res.ok) throw new Error(`Status nicht lesbar (${res.status}).`);
            return Number((await res.json()).result?.fms_real);
        }
        // Status setzen und nachprüfen. Das Spiel zeigt den neuen Status manchmal erst nach ein paar Sekunden an,
        // deshalb wird bis zu viermal nachgesehen. Gesetzt wird nur einmal.
        async function setStatus(request, id, to) {
            const res = await request(`/vehicles/${id}/set_fms/${to}`, { cache: 'no-store' });
            if (!res.ok) throw new Error(`Status ${to} nicht gesetzt (${res.status}).`);
            let now;
            for (const wait of [700, 1500, 2500, 4000]) {
                await sleep(wait);
                now = await readFms(request, id);
                if (now === to) { Fleet.setLocal(Number(id), to); return; }
            }
            throw new Error(`Status ${to} wurde gesetzt, das Spiel meldet aber weiter Status ${now}. Bitte am Fahrzeug nachsehen.`);
        }

        // Ein Fahrzeug besetzen. Ergebnis: { kind, text, complete, s2 = steht noch auf Status 6, set6 = eben auf 6 gesetzt }
        async function assign({ id, courses, crew, fms: fms0, request, CFG, say }) {
            let done = 0;
            try {
                const res = await request(`/vehicles/${id}/zuweisung`);
                if (!res.ok) throw new Error(`Zuweisungsseite nicht erreichbar (${res.status}).`);
                const people = parseStaff(await res.text(), courses);
                const { pick, lacking, short } = planStaff(people, courses, crew);

                for (const p of pick) {
                    say(`Weise zu … ${done + 1} von ${pick.length}`);
                    if (done) await sleep(CFG.assignPauseMs + Math.random() * CFG.buyJitterMs);
                    const url = new URL(p.href, location.origin);
                    if (url.origin !== location.origin) throw new Error('Unerwarteter Zuweisungs-Link.');
                    const r = await request(url.pathname + url.search, {
                        method: 'POST',
                        headers: {
                            'content-type': 'application/x-www-form-urlencoded; charset=UTF-8',
                            'x-csrf-token': csrf(),
                            'x-requested-with': 'XMLHttpRequest',
                        },
                    });
                    // Das Spiel schickt die Zeile zurück; "btn-assigned" heißt: zugewiesen
                    if (!r.ok || !(await r.text()).includes('btn-assigned')) throw new Error('Das Spiel hat die Zuweisung nicht bestätigt.');
                    done++;
                }
                const count = `${done} ${done === 1 ? 'Person' : 'Personen'} zugewiesen.`;

                if (lacking.length || short) {
                    const why = (lacking.length ? lacking : courses.map((c, i) => ({ ...c, i, lack: 0 }))).map(c => {
                        const fit = people.filter(p => p.fits[c.i]);
                        const bound = fit.filter(p => p.elsewhere).length;
                        const school = fit.filter(p => !p.elsewhere && p.inSchool).length;
                        const extra = [bound && `${bound} an andere Fahrzeuge gebunden`, school && `${school} in Ausbildung`].filter(Boolean);
                        return `${c.name}: ${c.need - c.lack} von ${c.need} besetzt${extra.length ? ` (${extra.join(', ')})` : ''}`;
                    }).join('; ');
                    const text = `${done ? count + ' ' : ''}Nicht genügend ausgebildetes Personal. ${why}${short && courses.length > 1 ? `; insgesamt ${crew - short} von ${crew} Ausgebildeten` : ''}.`;
                    await sleep(CFG.assignPauseMs);
                    const fms = await readFms(request, id);
                    if (fms === 6) return { kind: 'err', text: `${text} Steht bereits auf Status 6.` };
                    if (fms !== 2) return { kind: 'err', text: `${text} Status 6 nicht gesetzt, weil das Fahrzeug gerade nicht auf Status 2 steht.` };
                    try {
                        await setStatus(request, id, 6);
                        return { kind: 'err', text: `${text} Auf Status 6 gesetzt.`, set6: true };
                    } catch (err) { return { kind: 'err', text: `${text} ${err.message}` }; }
                }
                // Eine Person kann mehrere Lehrgänge abdecken: dann reichen weniger Leute, als der Zähler erwartet
                const s2 = fms0 === 6 ? id : null;
                return {
                    kind: 'ok', complete: true, s2,
                    text: (done ? count : 'Ausgebildetes Personal ist schon zugewiesen.') + (s2 ? ' Das Fahrzeug steht noch auf Status 6.' : ''),
                };
            } catch (err) {
                throw new Error(`${done ? `${done} zugewiesen, dann abgebrochen. ` : ''}${err.message}`);
            }
        }

        return { SMALL, kindOf, createRequest, courseName, seatsOf, coursesFor, setStatus, assign };
    })();

    // ======================================================================
    // MODUL 16: Wachen-Ausstatter (Vorlage -> Zielwachen -> fehlende Fahrzeuge abklicken)
    // Grundregeln (bitte beim Weiterbauen beibehalten):
    //   - Jeder Kauf braucht einen eigenen, echten Klick: keine Schleife, keine Warteschlange, kein "Alles kaufen".
    //   - Klicks während eines laufenden Kaufs oder der Pause (mind. 1 s) verfallen, sie werden nicht nachgeholt.
    //   - Es wird nur der Credits-Link benutzt, den die Marktseite des Spiels selbst anbietet, nie Coins.
    //   - Ein fehlgeschlagener Kauf wird nie automatisch wiederholt.
    //   - Personal: ein Klick auf "Zuweisen" gilt für genau ein Fahrzeug, es gibt kein "Alle zuweisen". Genommen wird nur,
    //     wer frei ist und die passende Ausbildung hat, und zwar für alle Sitzplätze. Reicht es nicht, werden die vorhandenen
    //     zugewiesen und das Fahrzeug wird auf Status 6 gesetzt.
    // ======================================================================
    // KURZ ERKLÄRT
    //   Was es tut:   Kauft die Fahrzeuge einer Vorlage-Wache für andere Wachen nach und weist ausgebildetes Personal zu.
    //   Wann es lädt: Nur im eigenen Fenster. Fahrzeuge immer nur von der Wache, um die es gerade geht.
    //   Braucht:      Gebäudeliste, Typdaten, Ausbildungs-Zuordnung (EDU).
    //   Anpassbar:    CFG (Suche nach "★ ANPASSBAR")
    register({
        id: 'wachen-ausstatter',
        name: 'Wachen-Ausstatter',
        description: 'Fahrzeuge einer Vorlage-Wache für andere Wachen nachkaufen: ein Klick pro Fahrzeug, mit Kostenvorschau. Ausgebildetes Personal zuweisen, ohne passendes Personal Status 6.',
        where: 'Hauptseite (Spielmenü)',
        match: loc => IS_TOP && (loc.pathname === '/' || loc.pathname === ''),

        init(ctx) {
            // ★ ANPASSBAR: Pausen dürfen größer werden, nicht kleiner.
            const CFG = {
                buyPauseMs: 1000, // Mindestabstand zwischen zwei Käufen
                buyJitterMs: 300, // zufälliger Aufschlag
                readPauseMs: 400, // Abstand zwischen reinen Abfragen
                blockedMs: 60000, // Pause, wenn der Server "429 zu viele Anfragen" meldet
                assignPauseMs: 1000, // Mindestabstand zwischen zwei Zuweisungen
                calcMax: 100, // höchstens so viele Wachen je Kostenberechnung abfragen
            };

            // Schulen, Krankenhäuser, Leitstellen usw. haben keine kaufbaren Fahrzeuge
            const NO_VEHICLES = new Set([1, 3, 4, 7, 8, 10, 14, 16, 27]);
            const TYPE_NAMES = {
                0: 'Feuerwache',
                2: 'Rettungswache',
                5: 'Rettungshubschrauber-Station',
                6: 'Polizeiwache',
                9: 'THW',
                11: 'Bereitschaftspolizei',
                12: 'SEG',
                13: 'Polizeihubschrauberstation',
                15: 'Wasserrettung',
                17: 'Polizei-Sondereinheiten',
                21: 'Rettungshundestaffel',
                22: 'Großer Komplex',
                23: 'Kleiner Komplex',
                24: 'Reiterstaffel',
                25: 'Bergrettungswache',
                26: 'Seenotrettungswache',
                28: 'Hubschrauberstation (Seenotrettung)',
                29: 'Autobahnpolizei',
            };

            const S = {
                loaded: false,
                view: 'source',
                buildings: [],
                byId: new Map(),
                counts: new Map(), // nur bereits geöffnete Wachen: Wachen-ID -> Map(Fahrzeugtyp -> Anzahl)
                names: {},
                prices: {}, // Listenpreise, nur für die Vorschau; gekauft wird zum Marktpreis
                staff: {}, // Fahrzeugtyp -> LSSM-Daten, nur für Typen mit Ausbildungsbedarf
                training: {}, // Fahrzeug-ID -> { b: Wache, t: Typ, n: Name, max, done }
                trainGroup: 'course',
                staffMsg: null, // Rückmeldung der letzten Zuweisung: { kind, text, s2 }
                assign: null, // Zuweisung im Fenster: { order: [Fahrzeug-IDs], pos }
                calc: 0, // Kennung der laufenden Kostenberechnung, 0 = keine
                credits: null,
                source: null,
                wanted: new Map(), // Fahrzeugtyp -> Soll-Anzahl
                srcFilter: { dispatch: '', text: '' },
                dstFilter: { dispatch: '', text: '' },
                dstSort: 'staffDesc',
                targets: new Set(),
                queue: [],
                pos: 0,
                market: null, // Map(Fahrzeugtyp -> { href, method, price, enabled })
                stationState: 'idle', // idle | loading | ready | error
                busy: false,
                pauseUntil: 0,
                message: null,
                bought: 0,
                spent: 0,
            };

            /* ---------- Hilfen ---------- */

            const sleep = ms => new Promise(r => setTimeout(r, ms));
            const fmt = n => Number(n).toLocaleString('de-DE');
            const { kindOf } = STAFF;
            const isSmall = b => b.small_building === true || b.building_type in STAFF.SMALL;
            const kindName = b =>
                (TYPE_NAMES[kindOf(b)] ?? `Gebäudetyp ${b.building_type}`) +
                (isSmall(b) ? ' (klein)' : '');
            const nameOf = t => S.names[t] ?? `Fahrzeugtyp ${t}`;
            const byName = (a, b) =>
                a.caption.localeCompare(b.caption, 'de', { numeric: true });

            // Sortierung der Zielwachen; bei Gleichstand zählt der jeweils andere Wert, dann der Name
            const staff = b => b.personal_count ?? 0;
            const level = b => b.level ?? 0;
            const SORTS = {
                staffDesc: ['Personal: meiste zuerst', (a, b) => staff(b) - staff(a) || level(b) - level(a)],
                staffAsc: ['Personal: wenigste zuerst', (a, b) => staff(a) - staff(b) || level(a) - level(b)],
                levelDesc: ['Ausbaustufe: höchste zuerst', (a, b) => level(b) - level(a) || staff(b) - staff(a)],
                levelAsc: ['Ausbaustufe: niedrigste zuerst', (a, b) => level(a) - level(b) || staff(a) - staff(b)],
                name: ['Name', () => 0],
            };
            const bySort = (a, b) => SORTS[S.dstSort][1](a, b) || byName(a, b);

            function h(tag, props, ...kids) {
                const el = document.createElement(tag);
                for (const [k, v] of Object.entries(props ?? {})) {
                    if (v === undefined || v === null || v === false) continue;
                    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
                    else if (k === 'class') el.className = v;
                    else if (k in el && k !== 'list') el[k] = v;
                    else el.setAttribute(k, v === true ? '' : v);
                }
                el.append(...kids.flat().filter(x => x !== null && x !== undefined && x !== false));
                return el;
            }

            // Gespeichertes liegt im Modul-Speicher der Toolbox. Stände des früheren Einzel-Scripts einmalig übernehmen.
            const readStore = () => ctx.get('state', null) ?? {};
            const writeStore = patch => ctx.set('state', { ...readStore(), ...patch });
            if (ctx.get('state', null) === null) {
                let old = {};
                try { old = JSON.parse(localStorage.getItem('lssWachenAusstatter')) ?? {}; } catch (e) { /* nichts zu übernehmen */ }
                const { source, training, dstSort } = old;
                ctx.set('state', { source, training, dstSort });
            }

            /* ---------- Anfragen: immer nacheinander, nie parallel ---------- */
            // Bewusst nicht über ctx.http: das wiederholt bei 429/503 automatisch. Der Kauf-Link ist ein GET,
            // und ein Kauf darf hier nie von selbst wiederholt werden.

            const request = STAFF.createRequest(S, CFG);

            async function getJson(url) {
                const res = await request(url, { cache: 'no-store', headers: { Accept: 'application/json' } });
                if (!res.ok) throw new Error(`Abfrage ${url} fehlgeschlagen (${res.status}).`);
                return res.json();
            }

            const listOf = data => {
                const list = Array.isArray(data) ? data : (data?.result ?? []);
                return Array.isArray(list) ? list : Object.values(list);
            };

            let namesReady = null;
            // Namen, Preise und Lehrgänge aus den Typdaten der Toolbox
            async function loadNames() {
                try {
                    for (const [id, v] of Object.entries(await ctx.api.vehicleTypes())) {
                        if (v?.caption) S.names[id] = v.caption;
                        if (v?.credits > 0) S.prices[id] = v.credits;
                        if (EDU.requirements(id, v).length) S.staff[id] = v;
                    }
                } catch (e) {
                    namesReady = null; // beim nächsten "Neu laden" erneut versuchen
                    ctx.warn('Typliste nicht ladbar:', e);
                }
            }

            /* ---------- Fahrzeuge mit Ausbildungsbedarf ---------- */

            // Sitzplätze und Lehrgänge eines Fahrzeugtyps, Regeln siehe STAFF
            const seatsOf = type => STAFF.seatsOf(S.staff[type]);
            const coursesFor = (type, building, seats) => STAFF.coursesFor(type, S.staff[type], building, seats);
            const persons = n => `${n} ${n === 1 ? 'Person' : 'Personen'}`;
            const courseText = (type, b) => {
                const c = coursesFor(type, b);
                return c.length ? `Ausbildung: ${c.map(x => x.name).join(', ')}` : '';
            };

            // Merkt sich Fahrzeuge mit Ausbildungsbedarf, solange zu wenig Personal zugewiesen ist
            function trackTraining(buildingId, vehicles) {
                const found = new Set();
                for (const v of vehicles) {
                    const courses = coursesFor(v.vehicle_type, S.byId.get(buildingId));
                    if (!courses.length) continue;
                    // Hast du im Spiel weniger Plätze eingestellt, gilt deine Einstellung
                    const seats = v.max_personnel_override || seatsOf(v.vehicle_type);
                    if ((v.assigned_personnel_count ?? 0) >= seats) continue;
                    found.add(String(v.id));
                    S.training[v.id] = {
                        b: buildingId,
                        t: v.vehicle_type,
                        n: v.caption ?? '',
                        m: seats, // so viele Ausgebildete sollen drauf
                        f: Number(v.fms_real),
                        s6: (S.training[v.id]?.s6 && Number(v.fms_real) === 6) || false, // von diesem Modul auf 6 gesetzt
                        done: S.training[v.id]?.done ?? false,
                    };
                }
                // Ohne Typliste ist nichts beurteilbar, dann die gemerkten Fahrzeuge behalten
                if (!Object.keys(S.staff).length) return;
                for (const [vid, e] of Object.entries(S.training))
                    if (e.b === buildingId && !found.has(vid)) delete S.training[vid];
                writeStore({ training: S.training });
            }
            const openTraining = () =>
                Object.entries(S.training)
                    .filter(([, e]) => !e.done && S.byId.has(e.b) && S.staff[e.t])
                    .map(([id, e]) => ({ id, ...e, building: S.byId.get(e.b) }));

            function countTypes(vehicles) {
                const m = new Map();
                for (const v of vehicles)
                    m.set(v.vehicle_type, (m.get(v.vehicle_type) ?? 0) + 1);
                return m;
            }

            // Beim Start: genau eine Abfrage, keine Fahrzeuge. Die Gebäude-API kennt keinen
            // Filter nach Leitstelle, deshalb wird die Antwort später nur im Speicher gefiltert.
            async function loadAll(force) {
                S.loaded = false;
                setBody(h('p', { class: 'center' }, 'Lade Leitstellen …'));
                namesReady ??= loadNames(); // eigener Server, läuft nebenher
                try {
                    S.buildings = await ctx.api.buildings({ force: force === true });
                    S.byId = new Map(S.buildings.map(b => [b.id, b]));
                    S.counts.clear();
                    // Ohne Bestand darf die alte Kaufliste nicht weiter benutzbar sein (sonst Doppelkauf)
                    S.queue = [];
                    S.pos = 0;
                    S.market = null;
                    S.stationState = 'idle';
                    S.credits = null;
                    S.loaded = true;
                    render();
                } catch (e) {
                    showError(e, () => loadAll(true));
                    return;
                }
                await namesReady;
                updateTrainingTab();
                if (S.view === 'training') render();
                await loadCredits(); // läuft nach, damit die Auswahl sofort da ist
                renderCredits();
                if (S.view === 'targets') targetsUpdate?.();
            }

            function showError(e, retry, back) {
                setBody(
                    h('div', { class: 'center' },
                        h('p', { class: 'err' }, e.message),
                        h('button', { class: 'btn', onclick: retry }, 'Erneut versuchen'), ' ',
                        back && h('button', { class: 'btn', onclick: back }, 'Zurück')
                    )
                );
            }

            async function loadCredits() {
                try {
                    const u = await getJson('/api/userinfo');
                    S.credits = u.credits_user_current ?? null;
                } catch {
                    S.credits = null;
                }
            }

            /* ---------- Vorlage und Bedarf ---------- */

            // Lädt nur die Fahrzeuge der gewählten Vorlage
            async function selectSource(building, savedWanted) {
                setBody(h('p', { class: 'center' }, `Lade Fahrzeuge von ${building.caption} …`));
                try {
                    await loadStationCounts(building.id, false);
                    await namesReady;
                } catch (e) {
                    showError(e, () => selectSource(building, savedWanted), render);
                    return;
                }
                S.source = building;
                S.queue = [];
                S.targets.clear();
                S.wanted = new Map(S.counts.get(building.id) ?? []);
                if (savedWanted)
                    for (const [t, n] of savedWanted) if (S.wanted.has(t)) S.wanted.set(t, n);
                saveSource();
                render();
            }
            function saveSource() {
                writeStore({ source: { id: S.source.id, wanted: [...S.wanted] } });
            }

            // Liste der fehlenden Fahrzeuge: [{ type, have, want, missing }]
            function needOf(id) {
                const have = S.counts.get(id) ?? new Map();
                return [...S.wanted]
                    .filter(([, want]) => want > 0)
                    .map(([type, want]) => {
                        const h = have.get(type) ?? 0;
                        return { type, have: h, want, missing: Math.max(0, want - h) };
                    })
                    .sort((a, b) => nameOf(a.type).localeCompare(nameOf(b.type), 'de', { numeric: true }));
            }
            const missingOf = id => needOf(id).reduce((s, n) => s + n.missing, 0);

            // Kosten zum Listenpreis; unknown = Fahrzeuge ohne bekannten Preis
            function costOf(items) {
                let credits = 0, count = 0, unknown = 0;
                for (const [type, n] of items) {
                    count += n;
                    if (S.prices[type]) credits += n * S.prices[type];
                    else unknown += n;
                }
                return { credits, count, unknown };
            }
            const templateCost = () => costOf(S.wanted);
            const missingCost = id => costOf(needOf(id).map(n => [n.type, n.missing]));

            /* ---------- Marktseite lesen ---------- */

            function parseMarket(html, id) {
                const doc = new DOMParser().parseFromString(html, 'text/html');
                const path = new RegExp(`^/buildings/${id}/vehicle/${id}/(\\d+)/credits$`);
                const market = new Map();
                for (const a of doc.querySelectorAll('a[href*="/credits"]')) {
                    const url = new URL(a.getAttribute('href'), location.origin);
                    const m = url.origin === location.origin && url.pathname.match(path);
                    if (!m) continue;
                    const type = Number(m[1]);
                    const enabled = !a.classList.contains('disabled') && !a.hasAttribute('disabled');
                    if (market.get(type)?.enabled) continue; // doppelt gelistet
                    const price = a.textContent.match(/(\d[\d.,\s]*)\s*Credits/i);
                    ctx.api.noteTypes('vehicles', [type]);
                    market.set(type, {
                        href: url.pathname + url.search,
                        method: (a.dataset.method ?? 'get').toUpperCase(),
                        price: price ? Number(price[1].replace(/\D/g, '')) : null,
                        enabled,
                    });
                }
                return market;
            }

            async function loadStationCounts(id, track = true) {
                const list = listOf(await getJson(`/api/v2/buildings/${id}/vehicles`));
                S.counts.set(id, countTypes(list));
                if (track) {
                    await namesReady;
                    trackTraining(id, list);
                }
            }
            async function loadMarket(id) {
                const res = await request(`/buildings/${id}/vehicles/new`);
                if (!res.ok) throw new Error(`Fahrzeugmarkt nicht erreichbar (${res.status}).`);
                return parseMarket(await res.text(), id);
            }

            async function openStation(pos) {
                S.pos = pos;
                S.market = null;
                S.message = null;
                S.stationState = 'loading';
                const id = S.queue[pos];
                render();
                try {
                    await loadCredits(); // Einnahmen aus Einsätzen zwischendurch berücksichtigen
                    await loadStationCounts(id);
                    const market = missingOf(id) > 0 ? await loadMarket(id) : null;
                    if (S.queue[S.pos] !== id) return;
                    S.market = market;
                    S.stationState = 'ready';
                } catch (e) {
                    if (S.queue[S.pos] !== id) return;
                    S.stationState = 'error';
                    S.message = { kind: 'err', text: e.message };
                }
                if (S.view === 'buy') render();
            }

            /* ---------- Kaufen: genau ein Fahrzeug pro echtem Klick ---------- */

            async function buy(event, type) {
                if (!event.isTrusted) return;
                if (S.busy || Date.now() < S.pauseUntil || S.stationState !== 'ready') return;
                const id = S.queue[S.pos];
                const offer = S.market?.get(type);
                const need = needOf(id).find(n => n.type === type);
                if (!offer?.enabled || !need?.missing) return;
                if (!offer.href.startsWith(`/buildings/${id}/vehicle/`)) return;

                S.busy = true;
                S.pauseUntil = Date.now() + CFG.buyPauseMs + Math.random() * CFG.buyJitterMs;
                S.message = { kind: 'info', text: `${nameOf(type)} wird gekauft …` };
                updateBuyView();

                const before = need.have;
                let problem = null;
                try {
                    const init = {};
                    if (offer.method !== 'GET') {
                        const token = document.querySelector('meta[name="csrf-token"]')?.content ?? '';
                        init.method = 'POST';
                        init.headers = { 'X-CSRF-Token': token };
                        init.body = new URLSearchParams({
                            _method: offer.method.toLowerCase(),
                            authenticity_token: token,
                        });
                    }
                    const res = await request(offer.href, init);
                    if (!res.ok) problem = `Server antwortet mit ${res.status}.`;
                } catch (e) {
                    problem = e.message;
                }
                // Pause ab dem tatsächlichen Kauf zählen, nicht ab dem Klick
                S.pauseUntil = Math.max(S.pauseUntil, Date.now() + CFG.buyPauseMs + Math.random() * CFG.buyJitterMs);

                // Nicht der Antwort glauben, sondern den Bestand der Wache prüfen
                try {
                    await loadStationCounts(id);
                    let after = S.counts.get(id).get(type) ?? 0;
                    if (after <= before) {   // Bestand kann verzögert ankommen: einmal nachsehen, nie erneut kaufen
                        await sleep(2500);
                        await loadStationCounts(id);
                        after = S.counts.get(id).get(type) ?? 0;
                    }
                    if (after > before) {
                        S.bought++;
                        if (offer.price) {
                            S.spent += offer.price;
                            if (S.credits !== null) S.credits -= offer.price;
                        }
                        S.message = { kind: 'ok', text: `${nameOf(type)} gekauft.` };
                    } else {
                        S.message = {
                            kind: 'err',
                            text: `${nameOf(type)} wurde nicht gekauft. ${problem ?? 'Vermutlich fehlen Stellplatz, Ausbau oder Credits.'}`,
                        };
                        S.market = await loadMarket(id);
                    }
                } catch (e) {
                    // Unklar, ob gekauft wurde: erst neu laden, dann weiter
                    S.stationState = 'error';
                    S.message = {
                        kind: 'err',
                        text: `Unklar, ob ${nameOf(type)} gekauft wurde. Bitte die Wache neu laden. (${e.message})`,
                    };
                }

                S.busy = false;
                updateBuyView();
                const rest = S.pauseUntil - Date.now();
                if (rest > 0) setTimeout(updateBuyView, rest + 10);
            }

            /* ---------- Oberfläche ---------- */

            const CSS = `
:host { all: initial; }
* { box-sizing: border-box; }
.back { position: fixed; inset: 0; z-index: 100000; background: rgba(0,0,0,.55);
  display: flex; align-items: center; justify-content: center; padding: 12px;
  --bg:#fff; --fg:#1d2125; --mut:#5a636c; --line:#d5dade; --soft:#f2f4f6; --acc:#b3201b; --accfg:#fff; --ok:#1b7a3d; --err:#b3201b;
  font: 15px/1.45 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: var(--fg); }
.back.dark { --bg:#22262a; --fg:#eceff1; --mut:#a9b2ba; --line:#3d444b; --soft:#2c3136; --acc:#d23a34; --ok:#62c884; --err:#ff8a84; }
.back[hidden] { display: none; }
.dlg { background: var(--bg); width: min(760px, 100%); height: min(780px, 100%); border-radius: 8px;
  display: flex; flex-direction: column; overflow: hidden; }
header { display: flex; align-items: center; gap: 12px; padding: 12px 16px; border-bottom: 1px solid var(--line); }
header h2 { font-size: 17px; margin: 0; flex: 1; }
header .cr { color: var(--mut); font-variant-numeric: tabular-nums; }
nav { display: flex; border-bottom: 1px solid var(--line); }
nav button { flex: 1; padding: 4px 6px; min-height: 44px; border: 0; border-bottom: 3px solid transparent; background: none; color: var(--mut); font: inherit; cursor: pointer; }
nav button[aria-current] { color: var(--fg); font-weight: 600; border-bottom-color: var(--acc); }
nav button:disabled { opacity: .5; cursor: default; }
main { flex: 1; overflow: auto; padding: 14px 16px; }
main.framed { padding: 0; overflow: hidden; }
main iframe { display: block; width: 100%; height: 100%; border: 0; background: #fff; }
.dlg:has(main.framed) { width: min(1100px, 100%); height: 100%; }
footer { border-top: 1px solid var(--line); padding: 12px 16px; display: flex; gap: 10px; align-items: center; }
footer .grow { flex: 1; min-width: 0; color: var(--mut); }
.btn { font: inherit; min-height: 40px; padding: 6px 14px; border: 1px solid var(--line); border-radius: 6px; background: var(--soft); color: var(--fg); cursor: pointer; }
.btn.pri { background: var(--acc); border-color: var(--acc); color: var(--accfg); font-weight: 600; }
.btn[hidden] { display: none; }
.sum { color: var(--fg); font-weight: 600; font-variant-numeric: tabular-nums; }
.row .num { text-align: right; }
.btn:disabled { opacity: .5; cursor: default; }
.btn.big { flex: 1; min-height: 54px; font-size: 16px; }
:focus-visible { outline: 3px solid #4c9ffe; outline-offset: 1px; }
.bar { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; align-items: center; }
select, input[type=search], input[type=number] { font: inherit; min-height: 40px; padding: 6px 10px; border: 1px solid var(--line); border-radius: 6px; background: var(--bg); color: var(--fg); }
select, input[type=search] { flex: 1 1 200px; min-width: 0; }
input[type=number] { width: 72px; text-align: right; }
input[type=checkbox] { width: 18px; height: 18px; margin: 0; flex: none; accent-color: var(--acc); }
.list { list-style: none; margin: 0; padding: 0; }
.row { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 48px; padding: 6px 4px; border: 0; border-bottom: 1px solid var(--line); background: none; color: inherit; font: inherit; text-align: left; }
button.row, label.row { cursor: pointer; }
button.row:hover, label.row:hover { background: var(--soft); }
.row .t { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.row small, .mut { color: var(--mut); font-size: 13px; }
.row small { display: block; }
.num { font-variant-numeric: tabular-nums; white-space: nowrap; }
.done .t, .done .num { color: var(--ok); }
.row .btn { min-width: 124px; }
section .row .btn { min-width: 0; }
a.btn { display: inline-flex; align-items: center; justify-content: center; text-decoration: none; }
.grp { margin: 18px 0 0; }
h3 { font-size: 16px; margin: 0 0 4px; }
.msg { min-height: 24px; margin: 8px 0; }
.bar + .msg { position: sticky; top: -14px; background: var(--bg); padding: 6px 0; z-index: 1; }
.ok { color: var(--ok); } .err { color: var(--err); }
.center { text-align: center; padding: 40px 0; }
@media (max-width: 520px) { section .row { flex-wrap: wrap; } section .row .t { flex-basis: 100%; } footer { flex-wrap: wrap; } footer .grow { flex-basis: 100%; } .back { padding: 0; } .dlg { border-radius: 0; } .row .btn { min-width: 104px; padding: 6px 8px; } }
`;

            let ui = null;
            let opener = null;

            function buildUi() {
                const host = document.createElement('div');
                host.id = 'lsstb-wa';
                const root = host.attachShadow({ mode: 'open' });
                const credits = h('span', { class: 'cr' });
                const nav = h('nav');
                const body = h('main');
                const foot = h('footer');
                const back = h('div', { class: 'back', hidden: true },
                    h('div', { class: 'dlg', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Wachen-Ausstatter' },
                        h('header', null, h('h2', null, 'Wachen-Ausstatter'), credits,
                            h('button', { class: 'btn', title: 'Bestand neu laden', onclick: () => { if (!S.busy && S.loaded && S.stationState !== 'loading') { S.calc = 0; S.assign = null; S.view = S.view === 'buy' ? 'targets' : S.view; loadAll(true); } } }, 'Neu laden'),
                            h('button', { class: 'btn', onclick: close }, 'Schließen')),
                        nav, body, foot));
                // Gehaltene Enter-/Leertaste darf keine Kaufserie auslösen
                back.addEventListener('keydown', e => {
                    if (e.repeat && (e.key === 'Enter' || e.key === ' ') && e.target.closest?.('button'))
                        e.preventDefault();
                    if (e.key === 'Escape') close();
                    e.stopPropagation(); // Tastenkürzel des Spiels nicht auslösen
                });
                root.append(h('style', null, CSS), back);
                document.body.append(host);
                ui = { host, back, nav, body, foot, credits };
            }

            function open() {
                if (!ui) buildUi();
                opener = document.activeElement;
                ui.back.classList.toggle('dark', document.body.classList.contains('dark'));
                ui.back.hidden = false;
                ui.back.querySelector('header .btn:last-child').focus();
                if (S.loaded) render();
                else loadAll();
            }
            function close() {
                S.calc = 0;
                if (!ui) return;
                if (S.assign) { leaveAssign(); ui.body.replaceChildren(); }
                ui.back.hidden = true;
                opener?.focus?.();
            }

            function setBody(...els) {
                if (!ui) return;
                ui.body.classList.remove('framed');
                ui.nav.replaceChildren();
                ui.foot.replaceChildren();
                ui.body.replaceChildren(...els);
            }

            function goto(view) {
                if (S.busy) return;
                S.calc = 0;
                leaveAssign();
                S.view = view;
                render();
            }

            function render() {
                if (!S.loaded || !ui) return;
                const tabs = [
                    ['source', '1. Vorlage', true],
                    ['targets', '2. Zielwachen', !!S.source],
                    ['buy', '3. Kaufen', S.queue.length > 0],
                    ['training', '4. Ausbildung', true],
                ];
                ui.nav.replaceChildren(
                    ...tabs.map(([v, label, on]) =>
                        h('button', { disabled: !on, 'aria-current': S.view === v ? 'step' : null, onclick: () => goto(v) }, label))
                );
                updateTrainingTab();
                renderCredits();
                ui.body.classList.remove('framed');
                const keep = S.view === 'training' && !S.assign && S.shown === 'training' ? ui.body.scrollTop : 0;
                S.shown = S.assign ? 'assign' : S.view;
                ({ source: renderSource, targets: renderTargets, buy: renderBuy, training: renderTraining })[S.view]();
                ui.body.scrollTop = keep;
            }
            function updateTrainingTab() {
                if (!ui) return;
                const n = openTraining().length;
                const tab = ui.nav.children[3];
                if (tab) tab.textContent = '4. Ausbildung' + (n ? ` (${n})` : '');
            }
            function renderCredits() {
                if (!ui) return;
                ui.credits.textContent = S.credits === null ? '' : `${fmt(S.credits)} Credits`;
            }

            function dispatchSelect(filter, onchange) {
                const centers = S.buildings.filter(b => b.building_type === 7).sort(byName);
                const sel = h('select', { 'aria-label': 'Leitstelle', onchange: () => { filter.dispatch = sel.value; onchange(); } },
                    h('option', { value: '' }, 'Leitstelle wählen'),
                    centers.map(c => h('option', { value: String(c.id) }, c.caption)),
                    h('option', { value: 'none' }, 'Ohne Leitstelle'));
                sel.value = filter.dispatch;
                return sel;
            }
            function searchBox(filter, oninput) {
                const inp = h('input', { type: 'search', placeholder: 'Wache suchen', 'aria-label': 'Wache suchen', value: filter.text, oninput: () => { filter.text = inp.value; oninput(); } });
                return inp;
            }
            function matches(b, f) {
                if (!f.dispatch || NO_VEHICLES.has(b.building_type)) return false;
                if (String(b.leitstelle_building_id ?? 'none') !== f.dispatch) return false;
                return b.caption.toLowerCase().includes(f.text.trim().toLowerCase());
            }

            /* Schritt 1 */
            function renderSource() {
                if (S.source) return renderSourceDetail();
                const saved = readStore().source;
                const last = saved && S.byId.get(saved.id);
                const list = h('ul', { class: 'list' });
                const fill = () => {
                    const items = S.buildings
                        .filter(b => matches(b, S.srcFilter))
                        .sort(byName);
                    list.replaceChildren(
                        ...items.slice(0, 200).map(b => {
                            return h('li', null, h('button', { class: 'row', onclick: () => selectSource(b) },
                                h('span', { class: 't' }, b.caption, h('small', null, `${kindName(b)}, Stufe ${b.level ?? '?'}`))));
                        }),
                        ...(items.length > 200 ? [h('li', { class: 'mut' }, `${items.length - 200} weitere. Bitte Suche oder Leitstelle eingrenzen.`)] : []),
                        ...(items.length ? [] : [h('li', { class: 'center mut' }, S.srcFilter.dispatch ? 'Keine Wache gefunden.' : 'Wähle zuerst eine Leitstelle.')])
                    );
                };
                ui.body.replaceChildren(
                    ...(last ? [h('div', { class: 'bar' }, h('button', { class: 'btn', onclick: () => selectSource(last, saved.wanted) }, `Letzte Vorlage: ${last.caption}`))] : []),
                    h('div', { class: 'bar' }, dispatchSelect(S.srcFilter, fill), searchBox(S.srcFilter, fill)), list);
                ui.foot.replaceChildren(h('span', { class: 'grow' }, 'Wähle eine fertig ausgestattete Wache als Vorlage.'));
                fill();
            }

            function renderSourceDetail() {
                const types = [...S.wanted.keys()].sort((a, b) => nameOf(a).localeCompare(nameOf(b), 'de', { numeric: true }));
                const total = h('span', { class: 'grow' });
                const next = h('button', { class: 'btn pri', onclick: () => goto('targets') }, 'Weiter zu den Zielwachen');
                const upd = () => {
                    const n = [...S.wanted.values()].reduce((a, c) => a + c, 0);
                    const c = templateCost();
                    total.textContent = `Soll: ${n} Fahrzeuge je Wache` +
                        (c.credits ? `, ca. ${fmt(c.credits)} Credits` : '') +
                        (c.unknown && c.credits ? ` (${c.unknown} ohne Preis)` : '');
                    next.disabled = n === 0;
                };
                ui.body.replaceChildren(
                    h('div', { class: 'bar' },
                        h('div', { style: 'flex:1' }, h('h3', null, S.source.caption), h('span', { class: 'mut' }, kindName(S.source))),
                        h('button', { class: 'btn', onclick: () => { S.source = null; S.queue = []; S.targets.clear(); render(); } }, 'Andere Vorlage')),
                    h('p', { class: 'mut' }, types.length ? 'Anzahl je Zielwache. 0 lässt den Typ weg.' : 'Diese Wache hat keine Fahrzeuge. Bitte eine andere Vorlage wählen.'),
                    h('ul', { class: 'list' }, types.map(t => {
                        const inp = h('input', { type: 'number', min: 0, max: 99, value: S.wanted.get(t), 'aria-label': `Anzahl ${nameOf(t)}`, oninput: () => {
                            S.wanted.set(t, Math.min(99, Math.max(0, Math.floor(Number(inp.value)) || 0)));
                            S.queue = [];
                            ui.nav.children[2].disabled = true;
                            saveSource();
                            upd();
                        } });
                        return h('li', null, h('label', { class: 'row' }, h('span', { class: 't' }, nameOf(t),
                            courseText(t, S.source) && h('small', null, courseText(t, S.source))), inp));
                    })));
                ui.foot.replaceChildren(total, next);
                upd();
            }

            /* Schritt 2 */
            let targetsUpdate = null;
            function renderTargets() {
                const f = S.dstFilter;
                const list = h('ul', { class: 'list' });
                const info = h('span', { class: 'grow' });
                const start = h('button', { class: 'btn pri', onclick: () => {
                    S.queue = [...S.targets].map(id => S.byId.get(id)).filter(Boolean).sort(bySort).map(b => b.id);
                    S.calc = 0;
                    S.view = 'buy';
                    openStation(0);
                } }, 'Fahrzeugliste öffnen');
                let shown = [];
                let progress = '';
                let calcError = '';
                // Bestand der gewählten Wachen nacheinander abfragen, nur auf Klick und abbrechbar
                const calc = h('button', { class: 'btn', onclick: async () => {
                    if (S.calc) { S.calc = 0; upd(); return; }
                    const token = (S.calc = Date.now());
                    const ids = [...S.targets].filter(id => !S.counts.has(id)).slice(0, CFG.calcMax);
                    calcError = '';
                    try {
                        for (let i = 0; i < ids.length; i++) {
                            progress = `${i + 1} von ${ids.length}`;
                            upd();
                            if (S.targets.has(ids[i])) await loadStationCounts(ids[i]);
                            if (S.calc !== token) break;
                        }
                    } catch (e) {
                        calcError = e.message;
                    }
                    if (S.calc === token) S.calc = 0;
                    updateTrainingTab();
                    if (S.view === 'targets' && list.isConnected) fill();
                } });
                const upd = () => {
                    const ids = [...S.targets];
                    const open = ids.filter(id => !S.counts.has(id));
                    let credits = 0, count = 0, unknown = 0;
                    for (const id of ids) {
                        const c = S.counts.has(id) ? missingCost(id) : templateCost();
                        credits += c.credits;
                        count += c.count;
                        unknown += c.unknown;
                    }
                    const n = ids.length;
                    const short = S.credits !== null && !open.length ? credits - S.credits : 0;
                    info.replaceChildren(
                        h('div', null, `${n} ${n === 1 ? 'Wache' : 'Wachen'} ausgewählt` +
                            (n && !open.length ? `, ${fmt(count)} Fahrzeuge fehlen` : '')),
                        ...(n && (credits || !unknown) ? [h('div', { class: 'sum' }, `${open.length ? 'Höchstens ca.' : 'Kosten: ca.'} ${fmt(credits)} Credits`)] : []),
                        ...(n && unknown ? [h('div', null, `${fmt(unknown)} Fahrzeuge ohne bekannten Preis`)] : []),
                        ...(short > 0 ? [h('div', { class: 'err' }, `Dir fehlen ca. ${fmt(short)} Credits`)] : []),
                        ...(calcError ? [h('div', { class: 'err' }, calcError)] : []));
                    start.disabled = n === 0;
                    const batch = Math.min(open.length, CFG.calcMax);
                    calc.hidden = !S.calc && !open.length;
                    calc.textContent = S.calc ? `Abbrechen (${progress})`
                        : `Genau berechnen (${batch} ${batch === 1 ? 'Abfrage' : 'Abfragen'})`;
                };
                const fill = () => {
                    shown = S.buildings
                        .filter(b => b.id !== S.source.id && kindOf(b) === kindOf(S.source) && matches(b, f))
                        // Fehlbestand ist nur für schon geöffnete Wachen bekannt
                        .map(b => ({ b, miss: S.counts.has(b.id) ? missingOf(b.id) : null }))
                        .sort((x, y) => bySort(x.b, y.b));
                    list.replaceChildren(
                        ...shown.map(({ b, miss }) => {
                            const box = h('input', { type: 'checkbox', checked: S.targets.has(b.id), onchange: () => {
                                S.targets[box.checked ? 'add' : 'delete'](b.id);
                                upd();
                            } });
                            return h('li', null, h('label', { class: 'row' }, box,
                                h('span', { class: 't' }, b.caption, h('small', null, `${kindName(b)}, Personal ${b.personal_count ?? '?'}, Stufe ${b.level ?? '?'}`)),
                                miss !== null && h('span', { class: 'num' + (miss ? '' : ' ok') }, miss ? `${miss} fehlen` : 'vollständig',
                                    miss > 0 && missingCost(b.id).credits > 0 && h('small', null, `ca. ${fmt(missingCost(b.id).credits)}`))));
                        }),
                        ...(shown.length ? [] : [h('li', { class: 'center mut' }, f.dispatch ? `Keine passende Wache gefunden (${kindName(S.source)}).` : 'Wähle zuerst eine Leitstelle.')])
                    );
                    upd();
                };
                const sort = h('select', { 'aria-label': 'Sortierung', onchange: () => {
                    S.dstSort = sort.value;
                    writeStore({ dstSort: S.dstSort });
                    fill();
                } }, Object.entries(SORTS).map(([k, [label]]) => h('option', { value: k }, label)));
                sort.value = S.dstSort;
                ui.body.replaceChildren(
                    // Beim Wechsel der Leitstelle die Auswahl leeren, damit nichts Unsichtbares markiert bleibt
                    h('div', { class: 'bar' }, dispatchSelect(f, () => { S.targets.clear(); fill(); }), searchBox(f, fill)),
                    h('div', { class: 'bar' },
                        sort,
                        h('button', { class: 'btn', onclick: () => { shown.forEach(x => S.targets.add(x.b.id)); fill(); } }, 'Alle angezeigten'),
                        h('button', { class: 'btn', onclick: () => { S.targets.clear(); fill(); } }, 'Keine')),
                    list);
                ui.foot.replaceChildren(info, calc, start);
                targetsUpdate = upd;
                fill();
            }

            /* Schritt 3 */
            let buyEls = null;

            function renderBuy() {
                const id = S.queue[S.pos];
                const b = S.byId.get(id);
                const msg = h('div', { class: 'msg', role: 'status' });
                const list = h('ul', { class: 'list' });
                const main = h('button', { class: 'btn pri big', onclick: e => buyEls.action?.(e) });
                const prev = h('button', { class: 'btn', onclick: () => { if (!S.busy) openStation(S.pos - 1); } }, 'Zurück');
                const skip = h('button', { class: 'btn', onclick: () => { if (!S.busy) openStation(S.pos + 1); } }, 'Überspringen');
                const sum = h('span', { class: 'mut' });

                // Zeilen bleiben an ihrem Platz, damit man sich nicht verklickt
                const rows = needOf(id).map(n => {
                    const num = h('span', { class: 'num' });
                    const why = h('small');
                    const btn = h('button', { class: 'btn', onclick: e => buy(e, n.type) });
                    const li = h('li', { class: 'row' }, h('span', { class: 't' }, nameOf(n.type), why), num, btn);
                    return { type: n.type, li, num, why, btn };
                });
                list.append(...rows.map(r => r.li));

                buyEls = { id, rows, msg, main, prev, skip, sum, action: null };
                ui.body.replaceChildren(
                    h('div', { class: 'bar' },
                        h('div', { style: 'flex:1' }, h('h3', null, b.caption),
                            h('span', { class: 'mut' }, `${kindName(b)}, Wache ${S.pos + 1} von ${S.queue.length}`)),
                        sum),
                    msg, list);
                ui.foot.replaceChildren(prev, main, skip);
                updateBuyView();
            }

            function updateBuyView() {
                if (S.view !== 'buy' || !buyEls) return;
                const { rows, msg, main, prev, skip, sum } = buyEls;
                const id = S.queue[S.pos];
                if (buyEls.id !== id) return;
                const need = new Map(needOf(id).map(n => [n.type, n]));
                const ready = S.stationState === 'ready';
                const locked = S.busy || !ready || Date.now() < S.pauseUntil;
                renderCredits();
                updateTrainingTab();

                let cost = 0;
                let next = null;
                let blockedCount = 0;
                for (const r of rows) {
                    const n = need.get(r.type);
                    const offer = S.market?.get(r.type);
                    const tooPoor = S.credits !== null && offer?.price > S.credits;
                    const can = !!offer?.enabled && !tooPoor;
                    r.li.classList.toggle('done', !n.missing);
                    r.num.textContent = S.counts.has(id) ? `${n.have} / ${n.want}` : `… / ${n.want}`;
                    const lock = !ready || !n.missing || can ? ''
                        : tooPoor ? 'Credits reichen nicht'
                        : 'Vom Spiel gesperrt (Stellplatz, Ausbau oder Credits)';
                    r.why.textContent = [lock, courseText(r.type, S.byId.get(id))].filter(Boolean).join('. ');
                    r.btn.textContent = !n.missing ? 'Fertig'
                        : offer?.price ? fmt(offer.price) : 'Kaufen';
                    r.btn.setAttribute('aria-label', n.missing ? `${nameOf(r.type)} für ${offer?.price ? fmt(offer.price) : '?'} Credits kaufen` : `${nameOf(r.type)} vollständig`);
                    r.btn.disabled = locked || !n.missing || !can;
                    cost += n.missing * (offer?.price ?? 0);
                    if (n.missing && !can) blockedCount += n.missing;
                    if (n.missing && can && !next) next = { type: r.type, price: offer.price };
                }
                sum.textContent = cost ? `Noch ${fmt(cost)} Credits` : '';

                const isLast = S.pos >= S.queue.length - 1;
                prev.disabled = S.busy || S.pos === 0;
                skip.disabled = S.busy || isLast;

                if (S.stationState === 'loading') {
                    main.textContent = 'Lade Wache …';
                    main.disabled = true;
                    buyEls.action = null;
                } else if (S.stationState === 'error') {
                    main.textContent = 'Wache neu laden';
                    main.disabled = S.busy;
                    buyEls.action = () => openStation(S.pos);
                } else if (next) {
                    main.textContent = `Kaufen: ${nameOf(next.type)}${next.price ? `, ${fmt(next.price)}` : ''}`;
                    main.disabled = locked;
                    buyEls.action = e => buy(e, next.type);
                } else if (!isLast) {
                    main.textContent = 'Nächste Wache';
                    main.disabled = locked;
                    buyEls.action = () => openStation(S.pos + 1);
                } else {
                    main.textContent = 'Zurück zur Auswahl';
                    main.disabled = locked;
                    buyEls.action = () => { S.targets.clear(); S.queue = []; goto('targets'); };
                }

                let m = S.message;
                if (!m && ready && !next)
                    m = blockedCount
                        ? { kind: 'err', text: `${blockedCount} Fahrzeuge sind hier gerade nicht kaufbar.` }
                        : { kind: 'ok', text: 'Diese Wache ist vollständig.' };
                msg.className = `msg ${m?.kind ?? ''}`;
                msg.textContent = [m?.text, S.bought ? `Bisher ${S.bought} gekauft, ${fmt(S.spent)} Credits.` : ''].filter(Boolean).join(' ');
            }

            /* ---------- Personal zuweisen: ein Klick = ein Fahrzeug ---------- */

            async function assignStaff(event, id) {
                if (!event.isTrusted || S.busy || S.calc || Date.now() < S.pauseUntil) return;
                let e = S.training[id];
                const b = e && S.byId.get(e.b);
                if (!b) return;
                const title = `${e.n || nameOf(e.t)}, ${b.caption}`;
                const say = (kind, text, s2) => { S.staffMsg = { kind, text: `${title}: ${text}`, s2 }; if (S.view === 'training' && !S.assign) render(); };
                S.busy = true;
                say('info', 'Personal wird geprüft …');
                try {
                    if (e.m === undefined) {   // Eintrag aus einer älteren Version: Angaben nachladen
                        await loadStationCounts(e.b);
                        if (!S.training[id]) throw new Error('Dieses Fahrzeug ist schon besetzt.');
                        e = S.training[id];
                    }
                    const r = await STAFF.assign({ id, courses: coursesFor(e.t, b, e.m), crew: e.m, fms: e.f, request, CFG, say: text => say('info', text) });
                    if (S.training[id]) {
                        if (r.complete) S.training[id].done = true;
                        if (r.set6) Object.assign(S.training[id], { s6: true, f: 6 });
                    }
                    say(r.kind, r.text, r.s2);
                } catch (err) {
                    say('err', err.message);
                }
                // Bestand neu lesen und Mindestpause abwarten, erst dann ist der nächste Klick möglich
                await Promise.all([recheck(e.b), sleep(CFG.buyPauseMs + Math.random() * CFG.buyJitterMs)]);
                S.busy = false;
                if (S.view === 'training' && !S.assign) render();
            }

            // Rückmeldung über der Liste, bei Bedarf mit Knopf zurück auf Status 2
            function staffMessage() {
                const m = S.staffMsg;
                return h('div', { class: `msg ${m?.kind ?? ''}`, role: 'status' }, m?.text ?? '',
                    m?.s2 && h('button', { class: 'btn', style: 'margin-left:10px', onclick: async ev => {
                        if (!ev.isTrusted || S.busy) return;
                        S.busy = true;
                        ev.target.disabled = true;
                        try {
                            await STAFF.setStatus(request, m.s2, 2);
                            S.staffMsg = { kind: 'ok', text: 'Fahrzeug steht wieder auf Status 2.' };
                        } catch (err) { S.staffMsg = { kind: 'err', text: err.message }; }
                        S.busy = false;
                        if (S.view === 'training' && !S.assign) render();
                    } }, 'Auf Status 2 setzen'));
            }

            /*
             * Zuweisung von Hand, direkt im Fenster: zeigt die Zuweisungsseite des Spiels in einem Rahmen. Darin laufen auch die
             * Module "Kauf -> Zuweisungs-Tab" (filtert auf passendes Personal) und "Personalzuweiser", wenn sie an sind.
             * Hier weist nur du zu, dieses Modul klickt in der Seite nichts an.
             */
            function renderAssign() {
                const { order, pos } = S.assign;
                const id = order[pos];
                const e = S.training[id];
                const b = e && S.byId.get(e.b);
                if (!b) { S.assign = null; renderTraining(); return; }
                // nächstes noch offenes Fahrzeug, inzwischen versorgte überspringen
                const nextPos = order.findIndex((v, i) => i > pos && S.training[v] && !S.training[v].done);
                const what = coursesFor(e.t, b, e.m).map(c => `${c.need}× ${c.name}`).join(', ');
                const hint = h('div', { class: 'err', role: 'status' });
                const frame = h('iframe', { src: `/vehicles/${id}/zuweisung`, title: `Personal zuweisen: ${e.n || nameOf(e.t)}` });
                frame.addEventListener('load', () => {
                    let vid = null;
                    try { vid = frame.contentWindow.location.pathname.match(/^\/vehicles\/(\d+)/)?.[1]; } catch (err) { /* fremde Seite */ }
                    hint.textContent = vid === id ? '' : 'Im Rahmen ist gerade eine andere Seite offen.';
                });
                ui.body.classList.add('framed');
                ui.body.replaceChildren(frame);
                ui.foot.replaceChildren(
                    h('div', { class: 'grow' },
                        h('div', { class: 'sum' }, `${e.n || nameOf(e.t)}, ${b.caption}`),
                        h('div', null, `${pos + 1} von ${order.length}. Benötigt: ${what}`), hint),
                    h('button', { class: 'btn', onclick: () => { leaveAssign(); render(); } }, 'Zur Liste'),
                    h('button', { class: 'btn pri', disabled: nextPos < 0, onclick: () => {
                        recheck(e.b);
                        S.assign = { order, pos: nextPos };
                        render();
                    } }, 'Nächstes Fahrzeug'));
            }

            // Wache neu abfragen, damit versorgte Fahrzeuge aus der Liste verschwinden
            function recheck(buildingId) {
                return loadStationCounts(buildingId).then(() => {
                    updateTrainingTab();
                    if (ui && S.view === 'training' && !S.assign && !S.calc) render();
                }).catch(err => ctx.warn('Stand der Wache nicht prüfbar:', err));
            }
            function leaveAssign() {
                if (!S.assign) return;
                const e = S.training[S.assign.order[S.assign.pos]];
                S.assign = null;
                if (e) recheck(e.b);
            }

            /* Schritt 4: wer braucht noch ausgebildetes Personal? */
            function renderTraining() {
                if (S.assign) { renderAssign(); return; }
                const list = h('div');
                const info = h('span', { class: 'grow' });
                let progress = '';
                let error = '';

                const group = h('select', { 'aria-label': 'Gruppierung', onchange: () => {
                    S.trainGroup = group.value;
                    fill();
                } }, h('option', { value: 'course' }, 'Nach Lehrgang'), h('option', { value: 'station' }, 'Nach Wache'));
                group.value = S.trainGroup;

                const refresh = h('button', { class: 'btn', onclick: async () => {
                    if (S.busy) return;
                    if (S.calc) { S.calc = 0; upd(); return; }
                    const token = (S.calc = Date.now());
                    const ids = [...new Set(openTraining().map(e => e.b))].slice(0, CFG.calcMax);
                    error = '';
                    try {
                        for (let i = 0; i < ids.length; i++) {
                            progress = `${i + 1} von ${ids.length}`;
                            upd();
                            await loadStationCounts(ids[i]);
                            if (S.calc !== token) break;
                        }
                    } catch (e) {
                        error = e.message;
                    }
                    if (S.calc === token) S.calc = 0;
                    updateTrainingTab();
                    if (list.isConnected) fill();
                } });

                const upd = () => {
                    const open = openTraining();
                    const stations = new Set(open.map(e => e.b)).size;
                    const batch = Math.min(stations, CFG.calcMax);
                    info.replaceChildren(
                        h('div', null, `${open.length} ${open.length === 1 ? 'Fahrzeug' : 'Fahrzeuge'} in ${stations} ${stations === 1 ? 'Wache' : 'Wachen'} offen`),
                        ...(error ? [h('div', { class: 'err' }, error)] : []));
                    refresh.hidden = !S.calc && !stations;
                    refresh.textContent = S.calc ? `Abbrechen (${progress})`
                        : `Stand prüfen (${batch} ${batch === 1 ? 'Abfrage' : 'Abfragen'})`;
                };

                let order = [];   // Fahrzeuge in der angezeigten Reihenfolge, zum Weiterblättern beim Zuweisen
                const row = (e, byCourse) => {
                    const courses = coursesFor(e.t, e.building, e.m);
                    const type = nameOf(e.t);
                    const title = e.n && e.n !== type ? `${e.n} (${type})` : type;
                    const people = c => persons(c.need);
                    return h('li', { class: 'row' },
                        h('span', { class: 't' }, title,
                            h('small', null, byCourse
                                ? `${e.building.caption}, ${people(byCourse)}`
                                : courses.map(c => `${c.name}: ${people(c)}`).join(', ')),
                            courses.length > 1 && h('small', null, `Insgesamt ${persons(e.m ?? seatsOf(e.t))} mit einer dieser Ausbildungen`),
                            e.f === 6 && h('small', { class: 'err' }, 'Status 6')),
                        h('button', { class: 'btn pri', disabled: S.busy, 'aria-label': `Personal für ${title} zuweisen`, onclick: ev => assignStaff(ev, e.id) }, 'Zuweisen'),
                        h('button', { class: 'btn', disabled: S.busy, 'aria-label': `Personal für ${title} von Hand auswählen`, onclick: () => {
                            if (S.busy) return;
                            S.calc = 0;
                            S.staffMsg = null;
                            S.assign = { order, pos: order.indexOf(e.id) };
                            render();
                        } }, 'Von Hand'),
                        h('button', { class: 'btn', 'aria-label': `${title} als erledigt ausblenden`, onclick: () => {
                            if (S.training[e.id]) S.training[e.id].done = true;
                            writeStore({ training: S.training });
                            updateTrainingTab();
                            fill();
                        } }, 'Erledigt'));
                };

                const fill = () => {
                    const open = openTraining().sort((a, b) =>
                        byName(a.building, b.building) || nameOf(a.t).localeCompare(nameOf(b.t), 'de', { numeric: true }));
                    const groups = new Map();
                    const add = (key, item) => groups.set(key, [...(groups.get(key) ?? []), item]);
                    for (const e of open) {
                        if (S.trainGroup === 'station') add(e.b, { e });
                        else for (const c of coursesFor(e.t, e.building, e.m)) add(c.name, { e, c });
                    }
                    let entries = [...groups];
                    if (S.trainGroup === 'course') entries.sort((a, b) => a[0].localeCompare(b[0], 'de'));
                    order = [...new Set(entries.flatMap(([, items]) => items.map(x => x.e.id)))];
                    list.replaceChildren(
                        ...entries.map(([key, items]) => {
                            const sum = items.reduce((n, x) => n + (x.c?.need ?? 0), 0);
                            const station = S.trainGroup === 'station' && S.byId.get(key);
                            return h('section', null,
                                h('div', { class: 'bar grp' },
                                    h('h3', { style: 'flex:1' }, station ? station.caption : key),
                                    h('span', { class: 'mut' }, station
                                        ? `${items.length} ${items.length === 1 ? 'Fahrzeug' : 'Fahrzeuge'}, Personal ${station.personal_count ?? '?'}`
                                        : `${items.length} ${items.length === 1 ? 'Fahrzeug' : 'Fahrzeuge'}, ${persons(sum)}`)),
                                h('ul', { class: 'list' }, items.map(x => row(x.e, x.c))));
                        }),
                        ...(entries.length ? [] : [h('p', { class: 'center mut' }, 'Nichts offen. Hier erscheinen Fahrzeuge mit Ausbildungsbedarf ohne ausreichend zugewiesenes Personal, sobald du ihre Wache zum Kaufen öffnest oder in Schritt 2 genau berechnest.')]));
                    upd();
                };
                ui.body.replaceChildren(h('div', { class: 'bar' }, group), staffMessage(), list);
                ui.foot.replaceChildren(info, refresh);
                fill();
            }

            /* ---------- Menüeintrag (unter dem Toolbox-Eintrag) ---------- */

            // Ein noch aktives Einzel-Script würde mit eigenen Pausen parallel laufen: dessen Einstieg entfernen
            function removeStandalone() {
                document.getElementById('lss-wachen-ausstatter')?.remove();
                const old = [...document.querySelectorAll('#menu_profile + .dropdown-menu a, body > button')]
                    .find(a => a.textContent === 'Wachen-Ausstatter');
                if (!old) return;
                (old.closest('li') ?? old).remove();
                ctx.warn('Einzel-Script "LSS Wachen-Ausstatter" ist noch aktiv, bitte in Tampermonkey ausschalten.');
            }

            function ensureMenu() {
                removeStandalone();
                if (document.getElementById('lsstb-wa-menu')) return;
                const after = document.getElementById('lsstb-menu-item');
                if (!after) return;
                const li = after.cloneNode(false);
                li.id = 'lsstb-wa-menu';
                li.append(h('a', {
                    href: '#',
                    class: document.getElementById('lsstb-menu-link')?.className ?? '',
                    onclick: e => { e.preventDefault(); open(); },
                }, '🚒 Wachen-Ausstatter'));
                after.after(li);
            }

            S.training = readStore().training ?? {};
            const savedSort = readStore().dstSort;
            if (Object.hasOwn(SORTS, savedSort ?? '')) S.dstSort = savedSort;
            ensureMenu();
            ctx.interval(ensureMenu, 2000);

            ctx.onCleanup(() => {
                close();
                ui?.host.remove();
                ui = null;
                document.getElementById('lsstb-wa-menu')?.remove();
            });
            return { open };
        },
    });

    // ======================================================================
    // MODUL 18: Einsatzfilter FW / POL / RD (für Tagesaufgaben)
    // ======================================================================
    // KURZ ERKLÄRT
    //   Was es tut:   Knöpfe FW, POL und RD über der Einsatzliste, auch mehrere gleichzeitig. "Auto" wählt, was die offenen Aufgaben verlangen.
    //   Wann es lädt: Die Einsatzarten aus der gemeinsamen Einsatzliste (höchstens einmal in 24 Stunden), die Aufgabenseite alle 5 Minuten, solange der Tab
    //                 sichtbar ist. Das Filtern selbst fragt nichts ab.
    //   Braucht:      nichts
    //   Anpassbar:    ORGS und TASKS_MS (Suche nach "★ ANPASSBAR")
    register({
        id: 'einsatzfilter',
        name: 'Einsatzfilter FW / POL / RD',
        description: 'Knöpfe über der Einsatzliste: nur Feuerwehr-, Polizei- oder Rettungsdienst-Einsätze anzeigen. „Auto“ richtet sich nach den offenen Tages- und Eventaufgaben.',
        where: 'Hauptseite (Einsatzliste)',
        match: loc => IS_TOP && (loc.pathname === '/' || loc.pathname === ''),

        init(ctx) {
            // ★ ANPASSBAR: welche Kategorien des Spiels zu welchem Knopf zählen. Ein Einsatz mit mehreren Kategorien zählt bei jeder passenden.
            // Weitere Kategorien: factory_fire_brigade (Werkfeuerwehr), highway_police (Autobahnpolizei), criminal_investigation (Kripo),
            // airport, water_rescue, mountain, coastal, thw, riot_police (BePol), seg, seg_medical_service
            // task: daran wird die Aufgabe erkannt. Das Wort muss am Anfang stehen, "Werkfeuerwehr" oder "Bereitschaftspolizei" passen also nicht.
            const ORGS = [
                { key: 'f', label: 'FW',  title: 'Feuerwehr',      cats: ['fire'],      task: /(?<![\p{L}-])(feuerwehr|fw(?!\p{L}))/iu },
                { key: 'p', label: 'POL', title: 'Polizei',        cats: ['police'],    task: /(?<![\p{L}-])(polizei|pol(?!\p{L}))/iu },
                { key: 'r', label: 'RD',  title: 'Rettungsdienst', cats: ['ambulance'], task: /(?<![\p{L}-])(rettungsdienst|rettungs-?eins|rd(?!\p{L}))/iu },
            ];
            // ★ ANPASSBAR: so oft wird die Aufgabenseite gelesen, in Millisekunden. Darf größer werden, nicht kleiner.
            const TASKS_MS = 5 * 60000;
            const ID = 'lsstb-einsatzfilter';
            const ENTRY = '.missionSideBarEntry';

            ctx.addStyle(`
                #${ID} { display:inline-block; margin-left:4px; }
            `);
            const hideStyle = ctx.addStyle('');   // Regel für die gerade gewählten Arten, siehe render()

            let cats = null;                      // gemeinsame Einsatzliste (Einsatzart -> Eintrag mit cats); null = noch nicht geladen
            let active = String(ctx.get('active', '') || '');      // von Hand gewählte Arten, z. B. 'fp'
            let auto = !!ctx.get('auto', false);
            let tasks = null, tasksError = false, tasksLoading = false, nextTasks = 0;
            let box = null, body = null, loading = false, stopped = false;

            function orgsOf(el) {
                const k = cats && ctx.game.missionKeys(el);
                const hit = k && (cats[k.full] || cats[k.head] || cats[k.base]);
                return hit ? ORGS.filter(o => o.cats.some(c => hit.cats.includes(c))).map(o => o.key).join('') : null;
            }

            // Aufgabenseite auswerten: [{ name, orgs, done, total }], nur noch nicht erfüllte Aufgaben
            const num = t => Number(String(t).replace(/\D/g, ''));
            function parseTasks(html) {
                const doc = new DOMParser().parseFromString(html, 'text/html');
                // Jede Aufgabe steht mehrfach auf der Seite (PC, Handy, Reiter)
                let panels = [...doc.querySelectorAll('#all .task_panel.hidden-xs')];
                if (!panels.length) panels = [...doc.querySelectorAll('.task_panel')];
                const found = new Map();
                panels.forEach(panel => {
                    const head = panel.querySelector('.panel-heading > div:first-child > div:first-child') || panel.querySelector('.panel-heading');
                    const name = (head?.textContent || '').replace(/\s+/g, ' ').trim();
                    const bar = panel.querySelector('.progress > .progress-bar + div')?.textContent || panel.querySelector('.task_body')?.textContent || '';
                    const m = bar.match(/(\d[\d.,]*)\s*\/\s*(\d[\d.,]*)/);
                    const done = m ? num(m[1]) : 0, total = m ? num(m[2]) : 0;
                    if (!name || (total && done >= total)) return;
                    // Eventnamen in [ ] oder " " zählen nicht mit ("Tag der Feuerwehr"), und es muss um Einsätze gehen
                    const text = name.replace(/\[.*?\]|".*?"|„.*?[“”]/g, ' ');
                    const orgs = /eins(ä|a|ae)tz/i.test(text) ? ORGS.filter(o => o.task.test(text)).map(o => o.key).join('') : '';
                    found.set(name + '|' + done + '|' + total, { name, orgs, done, total });
                });
                return [...found.values()];
            }
            async function loadTasks() {
                if (tasksLoading || document.hidden || Date.now() < nextTasks) return;
                tasksLoading = true;
                nextTasks = Date.now() + TASKS_MS;
                try {
                    const res = await ctx.http.request('/tasks/index');
                    if (!res.ok || (res.redirected && !/\/tasks/.test(res.url))) throw new Error('HTTP ' + res.status + ' bei ' + res.url);
                    tasks = parseTasks(await res.text());
                    tasksError = false;
                } catch (e) {
                    tasksError = true;                 // letzter bekannter Stand gilt weiter
                    ctx.warn('Aufgaben nicht ladbar:', e);
                } finally {
                    tasksLoading = false;
                }
            }
            const tasksFor = key => (tasks || []).filter(t => t.orgs.includes(key));
            const wanted = () => ORGS.filter(o => (auto ? tasksFor(o.key).length : active.includes(o.key))).map(o => o.key);
            const taskLine = t => `${t.name}: ${t.total ? `${t.done.toLocaleString('de-DE')} / ${t.total.toLocaleString('de-DE')}` : 'Stand unbekannt'}`;
            function autoTitle() {
                const lines = [auto ? 'Auto ist an: zeigt, was die offenen Aufgaben verlangen. Klick: aus' : 'Automatisch nach den offenen Aufgaben filtern'];
                if (tasksError) lines.push('Aufgaben gerade nicht ladbar, neuer Versuch folgt');
                if (!tasks) return lines.concat(tasksError ? [] : 'Aufgaben werden geladen …').join('\n');
                const hit = tasks.filter(t => t.orgs), rest = tasks.filter(t => !t.orgs);
                lines.push('', hit.length ? 'Erkannt:' : 'Keine offene FW-, POL- oder RD-Aufgabe erkannt, alle Einsätze bleiben sichtbar', ...hit.map(taskLine));
                if (rest.length) lines.push('', 'Nicht zugeordnet:', ...rest.map(taskLine));
                return lines.join('\n');
            }

            // Einträge ohne bekannte Einsatzart bekommen kein Merkmal und bleiben deshalb immer sichtbar
            function mark() {
                const counts = {};
                body.querySelectorAll(ENTRY).forEach(el => {
                    const orgs = orgsOf(el);
                    if (orgs === null) el.removeAttribute('data-lsstb-org');
                    else if (el.getAttribute('data-lsstb-org') !== orgs) el.setAttribute('data-lsstb-org', orgs);
                    for (const k of orgs || '') counts[k] = (counts[k] || 0) + 1;
                });
                return counts;
            }

            function ensureBox() {
                if (box && box.isConnected && body && body.isConnected) return true;
                const list = document.getElementById('missions-panel-body');
                if (!list) return false;
                body = list;
                box?.remove();
                box = document.createElement('div');
                box.id = ID;
                box.className = 'btn-group';
                ORGS.forEach(o => {
                    const b = document.createElement('button');
                    b.type = 'button';
                    b.dataset.org = o.key;
                    b.addEventListener('click', () => {
                        // Von Hand geklickt: Auto aus, mit der gerade sichtbaren Auswahl weitermachen
                        const now = wanted();
                        active = ORGS.map(x => x.key).filter(k => (k === o.key) !== now.includes(k)).join('');
                        auto = false;
                        choose();
                    });
                    box.append(b);
                });
                const a = document.createElement('button');
                a.type = 'button';
                a.dataset.auto = '1';
                a.textContent = 'Auto';
                a.addEventListener('click', () => { auto = !auto; if (!auto) active = ''; choose(); });
                box.append(a);
                const last = [...document.querySelectorAll('.missions-panel-main .mission_selection')].pop();
                if (last) last.after(box); else body.before(box);
                return true;
            }

            function choose() {
                ctx.set('active', active);
                ctx.set('auto', auto);
                render();
            }

            let shown = '';
            function render() {
                if (stopped || !ensureBox()) return;
                const counts = mark();
                const on = cats ? wanted() : [];
                const css = on.length ? `#missions-panel-body ${ENTRY}[data-lsstb-org]${on.map(k => `:not([data-lsstb-org*="${k}"])`).join('')} { display:none !important; }` : '';
                if (css !== shown) {
                    shown = hideStyle.textContent = css;
                    // Das Spiel zeichnet Einträge erst, wenn sie in Sicht kommen
                    try { window.missionScrollUpdate?.(); } catch (e) { /* dann beim nächsten Scrollen */ }
                }
                ORGS.forEach(o => {
                    const b = box.querySelector(`[data-org="${o.key}"]`);
                    const open = tasksFor(o.key);
                    const left = Math.max(0, ...open.map(t => t.total - t.done));
                    const text = (cats ? `${o.label} ${counts[o.key] || 0}` : o.label) + (left ? ` (noch ${left.toLocaleString('de-DE')})` : '');
                    if (b.textContent !== text) b.textContent = text;
                    b.className = 'btn btn-xs ' + (on.includes(o.key) ? 'btn-success' : 'btn-default');
                    b.disabled = !cats;
                    b.title = !cats ? (loading ? 'Einsatzarten werden geladen …' : 'Einsatzarten nicht ladbar, neuer Versuch folgt')
                        : [`${o.title}-Einsätze ${on.includes(o.key) ? 'abwählen' : 'anzeigen'}`, ...open.map(taskLine)].join('\n');
                });
                const a = box.querySelector('[data-auto]');
                a.className = 'btn btn-xs ' + (auto ? 'btn-success' : 'btn-default');
                a.title = autoTitle();
            }
            async function load() {
                if (loading) return;
                loading = true;
                try { cats = await ctx.api.missions() || cats; }
                finally { loading = false; }
            }
            const refresh = () => { load().then(render); loadTasks().then(render); render(); };

            refresh();
            ctx.onMissions(render);
            ctx.interval(() => { if (!box || !box.isConnected || !body.isConnected) render(); }, 3000);   // Liste kann neu aufgebaut werden
            ctx.interval(refresh, 60000);
            ctx.on(document, 'visibilitychange', () => { if (!document.hidden) refresh(); });
            // Zähler fertiger Aufgaben im Spielmenü: ändert er sich, wurde eine Aufgabe fertig oder abgeholt
            const readCounter = () => document.getElementById('completed_tasks_counter')?.textContent.trim() ?? null;
            let doneCounter = readCounter();
            ctx.interval(() => {
                const n = readCounter();
                if (doneCounter !== null && n !== null && n !== doneCounter) { nextTasks = 0; loadTasks().then(render); }
                if (n !== null) doneCounter = n;
            }, 3000);
            ctx.onCleanup(() => {
                stopped = true;
                box?.remove();
                document.querySelectorAll('[data-lsstb-org]').forEach(el => el.removeAttribute('data-lsstb-org'));
            });
        },
    });

    // ======================================================================
    // MODUL 19: Tageszusammenfassung (Credits)
    // ======================================================================
    // KURZ ERKLÄRT
    //   Was es tut:   Fasst die Seite Credits > Zusammenfassung nach Kategorien zusammen, als farbige Felder.
    //                 Das "i" öffnet Kreisdiagramme und eine Tabelle mit Sortierung und Suche (bleibt gespeichert).
    //   Wann es lädt: Nur auf dieser Seite. Die Namen der Einsätze kommen aus der gemeinsamen Einsatzliste
    //                 (höchstens einmal in 24 Stunden geladen).
    //   Braucht:      nichts
    //   Anpassbar:    KINDS (Suche nach "★ ANPASSBAR")
    register({
        id: 'tageszusammenfassung',
        name: 'Tageszusammenfassung (Credits)',
        description: 'Zeigt unter Credits > Zusammenfassung farbige Felder je Kategorie. Das „i“ öffnet Kreisdiagramme und eine sortierbare Tabelle mit Suche.',
        where: 'Credits > Zusammenfassung',
        match: loc => /^\/credits\/daily\/?$/.test(loc.pathname),

        init(ctx) {
            const table = document.getElementById('daily_table');
            if (!table) { ctx.warn('Tabelle nicht gefunden'); return; }
            // ★ ANPASSBAR: Kategorien in dieser Reihenfolge, die erste passende zählt: Name, Farbe, Schriftfarbe, woran die Buchung erkannt wird.
            //   Die ersten vier haben kein Muster, sie werden in kindOf() erkannt bzw. sammeln den Rest.
            const OWN = 'Eigene Einsätze', ALLIANCE = 'Verbandseinsätze', CANCELLED = 'Abgebrochene Einsätze', OTHER = 'Sonstiges';
            const KINDS = [
                [OWN, '#00796b', '#fff'],
                [ALLIANCE, '#ff2800', '#fff'],
                [CANCELLED, '#7c7978', '#fff'],
                [OTHER, '#dcdcdc', '#000'],
                ['Eventeinsätze', '#7b3fb5', '#fff', /Belohnung für das Verbands-Event/i],
                ['Erfüllte Aufgaben', '#bb3385', '#fff', /^Erfüllte Aufgabe/i],
                ['Täglicher Login-Bonus', '#8db600', '#000', /Login-Bonus/i],
                ['Patienten', '#fff600', '#000', /^Patienten.?Behandlung/i],
                ['Krankenhaus - Verbandseinlieferung', '#ffff99', '#000', /Krankenhaus.*Verbandseinlieferung/i],
                ['Polizei - Verbandseinlieferung', '#a8d8ff', '#000', /Verbandseinlieferung/i],
                ['Gefangene', '#0bda51', '#000', /^Gefangenen? transportiert/i],
                ['Fahrzeug gekauft', '#007fff', '#fff', /Fahrzeug gekauft/i],
                ['Fahrzeug Umrüstung', '#5f9ea0', '#000', /Fahrzeug umgerüstet/i],
                ['Ausrüstung gekauft', '#00b7d4', '#000', /Ausrüstung gekauft/i],
                ['Gebäudekomplexe', '#b5651d', '#fff', /Gebäudekomplex/i],
                ['Gebäude ausgebaut', '#000080', '#fff', /Wache (erweitert|ausgebaut)|^Abbrechen:|Rückerstattung Gebäudeausbau|Spezialisierung (gebaut|abgebrochen)/i],
                ['Gebäude gebaut/abgerissen', '#ed872d', '#000', /Gebäude (gebaut|abgerissen)|Rückerstattung Gebäude/i],
                ['Lehrgang', '#ff00ff', '#000', /Lehrgang|Ausbildung( fremdes)? Personal/i],
            ];
            const COLORS = new Map(KINDS.map(([kind, back, text]) => [kind, { back, text }]));
            const ID = 'lsstb-tz';
            const fmt = n => Math.round(n).toLocaleString('de-DE');
            const pct = n => (n * 100).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' %';
            const tone = n => (n > 0 ? 'tz-plus' : n < 0 ? 'tz-minus' : '');

            ctx.addStyle(`
                #${ID} { --plus:#1f7a33; --minus:#b3261e; --val:#f0f0f0; --panel:#d9edf7; --edge:#9acfea; --head:#c3dfee; --line:rgba(0,0,0,.16); margin:10px 0 16px; font-size:13px; }
                body.dark #${ID} { --plus:#5fe07a; --minus:#ff8f86; --val:#2f2f2f; --panel:#1f4058; --edge:#3a6f94; --head:#17303f; --line:rgba(255,255,255,.18); }
                #${ID} .tz-plus { color:var(--plus); } #${ID} .tz-minus { color:var(--minus); }
                #${ID} .tz-head { display:flex; flex-wrap:wrap; gap:4px 18px; align-items:center; margin-bottom:8px; }
                #${ID} .tz-head b { font-variant-numeric:tabular-nums; }
                #${ID} .tz-i { width:22px; height:22px; padding:0; border:0; border-radius:50%; background:#2a78d6; color:#fff; font:bold 14px/22px Georgia,serif; }
                #${ID}.tz-open { padding:10px 14px 14px; border:1px solid var(--edge); border-radius:4px; background:var(--panel); }
                #${ID}:not(.tz-open) .tz-more { display:none; }
                #${ID} .tz-cols { display:grid; gap:14px 24px; }
                #${ID}.tz-open .tz-cols { grid-template-columns:repeat(auto-fit, minmax(min(100%, 420px), 1fr)); }
                #${ID} .tz-cols > div { min-width:0; }
                #${ID} .tz-badges { display:flex; flex-wrap:wrap; gap:8px 10px; }
                #${ID} .tz-badge { display:inline-flex; max-width:100%; padding:0; border:1px solid rgba(128,128,128,.7); border-radius:4px; overflow:hidden; background:var(--val); color:inherit; text-align:left; }
                #${ID} .tz-badge span { padding:4px 10px; }
                #${ID} .tz-pies { display:grid; grid-template-columns:repeat(auto-fit, minmax(190px, 1fr)); gap:12px; margin-top:14px; }
                #${ID} .tz-pie { padding:8px 10px; border-radius:4px; background:rgba(128,128,128,.13); }
                #${ID} .tz-pie h4 { margin:0 0 6px; font-size:15px; }
                #${ID} .tz-pie svg { display:block; width:100%; max-width:200px; margin:0 auto 8px; }
                #${ID} .tz-pie svg * { stroke:var(--panel); stroke-width:1.5; }
                #${ID} .tz-pie svg *:hover { opacity:.8; }
                #${ID} .tz-key { display:grid; grid-template-columns:11px 1fr auto; gap:6px; align-items:baseline; font-size:12px; line-height:1.5; }
                #${ID} .tz-key i { width:11px; height:11px; border-radius:2px; border:1px solid rgba(128,128,128,.7); }
                #${ID} .tz-tools { display:flex; flex-wrap:wrap; gap:6px; justify-content:flex-end; margin-bottom:6px; }
                #${ID} .tz-tools input { width:180px; padding:3px 8px; border:1px solid rgba(128,128,128,.7); border-radius:3px; background:var(--val); color:inherit; }
                #${ID} table { width:100%; border-collapse:collapse; }
                #${ID} th, #${ID} td { padding:6px 8px; border-bottom:1px solid var(--line); text-align:right; font-variant-numeric:tabular-nums; }
                #${ID} th:first-child, #${ID} td:first-child { text-align:left; }
                #${ID} th { background:var(--head); cursor:pointer; user-select:none; white-space:nowrap; }
                #${ID} #${ID} tbody tr:nth-child(odd) { background:rgba(128,128,128,.12); }
                #${ID} tbody tr:hover { background:rgba(128,128,128,.28); }
            `);

            // Namen aller Einsätze, um eigene Einsätze zu erkennen
            async function missionNames() {
                const list = await ctx.api.missions();
                return list && new Set(Object.values(list).map(m => m.name).filter(Boolean));
            }

            const clean = s => String(s || '').replace(/\s+/g, ' ').trim();
            // "-1.234 Credits" -> -1234
            const num = s => {
                const m = clean(s).match(/([-−–]?)\s*(\d[\d.,]*)/);
                return m ? (m[1] ? -1 : 1) * Number(m[2].replace(/\D/g, '')) : 0;
            };
            function kindOf(text, names) {
                if (/ - abgebrochen$/i.test(text)) return CANCELLED;
                if (/^\[Verband\]/i.test(text)) return ALLIANCE;
                if (names && (names.has(text) || names.has(text.replace(/( - Fehlalarm)$/i, '').replace(/ \(Brandmeldeanlage\)$/i, '')))) return OWN;
                const hit = KINDS.find(k => k[3] && k[3].test(text));
                return hit ? hit[0] : OTHER;
            }
            const readRows = names => [...table.querySelectorAll('tbody tr')].filter(tr => tr.children.length >= 4).map(tr => {
                const total = num(tr.children[0].textContent);
                return { total, amount: Math.max(1, Math.abs(num(tr.children[2].textContent))), kind: kindOf(clean(tr.children[3].textContent), names) };
            });

            const el = (tag, cls, ...kids) => { const x = document.createElement(tag); if (cls) x.className = cls; x.append(...kids); return x; };
            let box = null, groups = [], search = '';
            let sort = { by: 'kind', dir: 1 };
            const button = (cls, text, fn, title) => {
                const b = el('button', cls, text);
                b.type = 'button';
                if (title) b.title = title;
                b.addEventListener('click', fn);
                return b;
            };
            function badge(g) {
                const name = el('span', '', g.kind), c = COLORS.get(g.kind);
                name.style.cssText = `background:${c.back};color:${c.text}`;
                return el('span', 'tz-badge', name, el('span', tone(g.sum), `${fmt(g.sum)} (${fmt(g.n)}x, ${fmt(g.avg)} Ø)`));
            }
            function pie(title, side) {
                const list = groups.filter(g => Math.sign(g.sum) === side).sort((a, b) => Math.abs(b.sum) - Math.abs(a.sum));
                const all = list.reduce((s, g) => s + Math.abs(g.sum), 0);
                const card = el('div', 'tz-pie', el('h4', '', title));
                if (!list.length) { card.append('Keine Buchungen'); return card; }
                const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
                svg.setAttribute('viewBox', '-101 -101 202 202');
                svg.setAttribute('role', 'img');
                svg.setAttribute('aria-label', title + ' nach Kategorien');
                const at = share => { const w = share * 2 * Math.PI; return `${(100 * Math.sin(w)).toFixed(3)} ${(-100 * Math.cos(w)).toFixed(3)}`; };
                let from = 0;
                list.forEach(g => {
                    const share = Math.abs(g.sum) / all, to = from + share;
                    const shape = document.createElementNS(NS, share > .9999 ? 'circle' : 'path');
                    if (share > .9999) shape.setAttribute('r', '100');
                    else shape.setAttribute('d', `M0 0L${at(from)}A100 100 0 ${share > .5 ? 1 : 0} 1 ${at(to)}Z`);
                    shape.setAttribute('fill', COLORS.get(g.kind).back);
                    const tip = document.createElementNS(NS, 'title');
                    tip.textContent = `${g.kind}: ${fmt(g.sum)} (${pct(share)})`;
                    shape.append(tip);
                    svg.append(shape);
                    from = to;
                });
                card.append(svg);
                list.forEach(g => {
                    const dot = el('i');
                    dot.style.background = COLORS.get(g.kind).back;
                    card.append(el('div', 'tz-key', dot, el('span', '', g.kind), el('span', '', pct(Math.abs(g.sum) / all))));
                });
                return card;
            }
            const COLS = [['kind', 'Kategorie'], ['sum', 'Insgesamt'], ['avg', 'Ø'], ['n', 'Anzahl']];
            function drawTable() {
                const tab = box.querySelector('table'), hr = el('tr');
                COLS.forEach(([by, label]) => {
                    const th = el('th', '', label + (sort.by === by ? (sort.dir > 0 ? ' ▲' : ' ▼') : ' ↕'));
                    th.addEventListener('click', () => { sort = { by, dir: sort.by === by ? -sort.dir : by === 'kind' ? 1 : -1 }; drawTable(); });
                    hr.append(th);
                });
                const list = groups.filter(g => g.kind.toLowerCase().includes(search.trim().toLowerCase()))
                    .sort((a, b) => sort.dir * (sort.by === 'kind' ? a.kind.localeCompare(b.kind, 'de') : a[sort.by] - b[sort.by]));
                const body = el('tbody', '', ...list.map(g => el('tr', '', el('td', '', g.kind), el('td', tone(g.sum), fmt(g.sum)), el('td', tone(g.sum), fmt(g.avg)), el('td', '', fmt(g.n)))));
                tab.replaceChildren(el('thead', '', hr), body);
            }
            function build(names) {
                const rows = readRows(names);
                const map = new Map();
                rows.forEach(r => {
                    const g = map.get(r.kind) || { kind: r.kind, sum: 0, n: 0 };
                    g.sum += r.total; g.n += r.amount; g.avg = g.sum / g.n;
                    map.set(r.kind, g);
                });
                groups = [...map.values()].sort((a, b) => a.kind.localeCompare(b.kind, 'de'));
                const plus = rows.reduce((s, r) => s + Math.max(0, r.total), 0), minus = rows.reduce((s, r) => s + Math.min(0, r.total), 0);
                const figure = (label, n) => el('span', '', label + ' ', el('b', tone(n), fmt(n)));

                const info = button('tz-i', 'i', () => setOpen(!box.classList.contains('tz-open')), 'Diagramme und Tabelle ein- oder ausblenden');
                const find = el('input');
                find.type = 'search';
                find.placeholder = 'Suche';
                find.addEventListener('input', () => { search = find.value; drawTable(); });
                ['keydown', 'keyup', 'keypress'].forEach(t => find.addEventListener(t, e => e.stopPropagation()));
                const tools = el('div', 'tz-tools', find);
                const setOpen = open => { box.classList.toggle('tz-open', open); info.setAttribute('aria-expanded', String(open)); ctx.set('offen', open); };

                box = el('div', '',
                    el('div', 'tz-head', info, figure('Einnahmen', plus), figure('Ausgaben', minus), figure('Ergebnis', plus + minus)),
                    el('div', 'tz-cols',
                        el('div', '', el('div', 'tz-badges', ...groups.map(badge)), el('div', 'tz-pies tz-more', pie('Einnahmen', 1), pie('Ausgaben', -1))),
                        el('div', 'tz-more', tools, el('table'))));
                box.id = ID;
                if (!names) box.append(el('div', '', 'Die Einsatznamen ließen sich nicht laden, eigene Einsätze stehen deshalb unter „Sonstiges“.'));
                const open = !!ctx.get('offen', false);
                box.classList.toggle('tz-open', open);
                info.setAttribute('aria-expanded', String(open));
                table.before(box);
                drawTable();
            }

            let stopped = false;
            ctx.onCleanup(() => {
                stopped = true;
                box?.remove();
            });
            missionNames().then(names => { if (!stopped) build(names); }).catch(e => ctx.error('Zusammenfassung nicht möglich:', e));
        },
    });

    // ======================================================================
    // MODUL 20: Schnellanfahrt
    // ======================================================================
    // KURZ ERKLÄRT
    //   Was es tut:   Stellt im Einsatzfenster die benötigten Fahrzeuge zusammen und führt durch deine eigenen freigegebenen Einsätze.
    //   Wann es lädt: Einsatzliste und Fahrzeugbestand höchstens einmal in 24 Stunden (beides teilt es sich mit anderen Modulen).
    //   Braucht:      nichts
    //   Anpassbar:    TEIL 1: EINSTELLUNGEN (Suche nach "★ ANPASSBAR")
    // ======================================================================
/*
 * ZWEI METHODEN (Knopf "Methode" in der Leiste oder Taste H)
 *  Bedarf: Das Script liest die Anforderungen aus der Einsatzliste des Spiels (/einsaetze), zieht ab, was
 *          schon vor Ort oder unterwegs ist (auch von anderen Spielern), und hakt die nächsten freien
 *          Fahrzeuge an. AAOs werden dafür nicht gebraucht.
 *  AAO:    Das Script klickt deine passende AAO an, wie unten beschrieben.
 *
 * AUSBREITUNG (nur Methode Bedarf, Knopf "Ausbreitung" oder Taste J)
 *  Ein Einsatz kann sich ausbreiten, z. B. Gefahrgut-LKW in Brand zu Gasexplosion. Das Script kann die Fahrzeuge
 *  dafür gleich mitschicken: immer (voreingestellt), klug (nur bei gefährlichen oder größeren Einsätzen) oder aus.
 *
 * SO FUNKTIONIERT ES
 *  1. In der Einsatzliste auf "Schnellanfahrt" klicken. Das Script sucht deine eigenen
 *     Einsätze heraus, die du im Verband freigegeben hast und bei denen du noch nicht
 *     dabei bist, und öffnet den ersten in einem eigenen Tab. Alle weiteren laufen im selben Tab.
 *     Einsätze anderer Spieler bleiben außen vor.
 *  2. Taste F: Die passende AAO wird angeklickt. Du siehst, wie viele Fahrzeuge gewählt sind.
 *     Ist das Banner "Fahrzeuganzeige begrenzt" da, wird vorher nachgeladen (wie Taste N im Spiel),
 *     gewartet, bis die Fahrzeuge da sind, und wieder geprüft. Das wiederholt sich, bis die AAO
 *     vollständig oder das Banner weg ist. Erst dann wird die AAO gewählt. G bricht ab.
 *     Ist der AAO-Name abgekürzt, macht das Script einen Vorschlag. Sind mehrere AAOs möglich,
 *     wählst du mit Taste 1, 2 oder 3. Nach dem Alarmieren ist die Zuordnung gemerkt.
 *  3. Taste F noch einmal: Es wird alarmiert, und der nächste Einsatz öffnet sich.
 *  Die Liste läuft nach Credits, die höchsten zuerst.
 *  Fehlen bei der Methode Bedarf auch nach 10-mal Nachladen noch nötige Fahrzeuge, stellt F den Einsatz zurück, zusammen mit allen
 *  noch offenen Einsätzen derselben Art. Zurückgestelltes kommt am Ende der Liste wieder dran, bis alles alarmiert ist.
 *  Taste G stellt nur diesen einen Einsatz ans Ende.
 *  Am Handy gibt es statt der Tasten große Knöpfe, und der Startknopf schwebt über der Fußleiste.
 *
 * WAS DAS SCRIPT ABSICHTLICH NICHT TUT
 *  - Nichts läuft von allein. Ohne deinen Tastendruck oder Klick passiert nichts.
 *  - Eine gedrückt gehaltene Taste zählt nur einmal.
 *  - Keine Dauerabfragen. Eigene Abfragen: einmal am Tag die Liste der Einsatzanforderungen und der eigene Fahrzeugbestand,
 *    die Personallisten der eigenen Wachen mit Pferdetransportern (Reiter zählen), einmalig der Typ von Zugfahrzeugen, die das Spiel nicht auflistet (danach gemerkt).
 *    Alles andere läuft über die Knöpfe des Spiels.
 */
    register({
        id: 'schnellanfahrt',
        name: 'Schnellanfahrt',
        description: 'Findet die passende AAO und führt mit einer Taste durch deine eigenen freigegebenen Einsätze.',
        where: 'Einsatzliste und Einsatzfenster',
        standalone: '#lsstb-sa-start, #lsstb-sa',
        match: loc => (IS_TOP && loc.pathname === '/') || /^\/missions\/\d+(\/|$)/.test(loc.pathname),

        init(ctx) {
            // ==============================================================
            // TEIL 1: EINSTELLUNGEN
            // ==============================================================
            // ★ ANPASSBAR: Taste für "AAO wählen" und danach "Alarmieren + weiter".
            //   Nicht nehmen: a d e n q s w x b, die benutzt das Spiel schon selbst.
            const KEY_GO = 'f';
            // ★ ANPASSBAR: Taste für "Überspringen".
            const KEY_SKIP = 'g';
            // ★ ANPASSBAR: Taste zum Umschalten der Ausbreitung (immer, klug, aus).
            const KEY_EXPAND = 'j';
            // ★ ANPASSBAR: Ausbreitung. "immer" gilt für alle Einsätze. "klug" schickt nur dann mehr, wenn der Einsatz selbst so viele Löschfahrzeuge
            //   braucht oder sein Name passt. Sonst würde schon ein Mülleimerbrand einen halben Löschzug mehr bekommen.
            const EXPAND = {
                fromLf: 3,
                names: /gefahrgut|gas|lkw|chemie|ammoniak|tank|explosi/i,
                maxVehicles: 9999,       // Ausbreitungen mit mehr Fahrzeugen nur anzeigen, z. B. 80. 9999 = keine Grenze
                steps: 1,                // 2 = auch die Ausbreitung der Ausbreitung (LKW -> Gefahrgut-LKW -> Gasexplosion)
            };
            // ★ ANPASSBAR: Taste zum Umschalten zwischen den Methoden "Bedarf" und "AAO".
            const KEY_METHOD = 'h';
            // ★ ANPASSBAR: Rettungsdienst bei der Methode "Bedarf".
            //   'max'   = für alle Patienten, die laut Einsatzliste möglich sind
            //   'jetzt' = nur für Patienten, die gerade schon im Einsatz angezeigt werden
            const PATIENTS = 'max';
            // ★ ANPASSBAR: Rettungsdienst-Satz für große Lagen.
            //   Gilt ab so vielen Patienten. Darunter fährt ein RTW pro Patient, dazu ELW 1 (SEG), NEF, LNA (ab 5) und OrgL (ab 10).
            const RD_SET_FROM = 20;
            //   Mindestens so viel fährt ab dieser Grenze.
            //   arzt = Notarzt-Einheiten: je ein NAW oder ein ITW oder NEF + RTW, was näher ist
            const RD_SET = { rtw: 10, arzt: 10, rth: 1, segElw: 1, lna: 1, orgl: 1 };
            //   Mit mehr Patienten wächst der Satz, aber nie über diese Zahlen je Einsatz (Kollegen und schon Alarmiertes zählen mit).
            const RD_MAX = { rtw: 20, arzt: 20, rth: 4 };
            const PATIENTS_PER_RTH = 20;     // ein RTH je so viele Patienten
            // ★ ANPASSBAR: Erst ab so vielen Patienten darf ein KTW Typ B einen fehlenden RTW ersetzen. Darunter fahren nur RTW. 1 = immer, 9999 = nie.
            const KTWB_FROM = 20;
            // ★ ANPASSBAR: RTH bei kleineren Einsätzen (unter RD_SET_FROM Patienten). Er fährt mit, wenn mindestens mit dieser
            //   Wahrscheinlichkeit (in Prozent) einer gebraucht wird. 1 = sobald überhaupt möglich, 101 = nie auf Verdacht.
            //   Fordert ein Patient im Einsatz ausdrücklich einen RTH, kommt er immer. Der RTH ersetzt ein NEF, der RTW fährt trotzdem mit.
            const RTH_FROM_PERCENT = 50;
            //   Ist kein NEF frei, dürfen höchstens so viele RTH zusätzlich zu den oben berechneten als Ersatz fliegen. 0 = keiner.
            const RTH_AS_NEF_MAX = 1;
            // ★ ANPASSBAR: Gefangene. Ab so vielen möglichen Gefangenen fahren zusätzlich zum Bedarf ein FuStW (DGL) und einige Streifen mit.
            //   dgl = so viele DGL mindestens, streifen = so viele FuStW mehr als gefordert. Beides 0 = keine Zusatzstreifen.
            const PRISONERS = { from: 1, dgl: 1, streifen: 2 };
            // ★ ANPASSBAR: Ab so vielen Patienten fährt immer ein ELW 1 (SEG) mit.
            const SEG_ELW_FROM = 1;
            // ★ ANPASSBAR: Große Löschwassermengen. Aufgefüllt wird mit HLF 20 (sonst andere LF) und Schlauchwagen,
            //   nie mit Außenlast- oder Abrollbehältern. Die fahren nur, wenn der Einsatz sie ausdrücklich verlangt.
            const HOSE_FROM = 10000;     // ab so vielen Litern Wasserbedarf kommt ein Schlauchwagen dazu
            const HLF_PER_HOSE = 10;     // ein Schlauchwagen je so viele Löschfahrzeuge
            // ★ ANPASSBAR: Sonderlöschmittel. Zuerst zählt, was die Löschfahrzeuge ohnehin mitbringen (HLF 20: 150 l).
            //   Den Rest decken zusätzliche HLF, wenn höchstens so viele nötig sind. Sonst fahren SLF, AB oder GTLF.
            const FOAM_MAX_HLF = 20;
            // ★ ANPASSBAR: Abpumpen (z. B. Keller unter Wasser, Dammbruch). THW-Pumpen fahren nur in geforderter Zahl,
            //   dafür kommen zusätzliche HLF 20 mit.
            const PUMP = {
                literPerHlf: 10000,      // ein zusätzliches HLF je so viele Liter abzupumpendes Wasser
                bigFrom: 100000,         // ab so vielen Litern gilt der Einsatz als groß
                bigNames: /damm|deich|hochwasser|überflut|überschwemm|flut/i,   // oder wenn der Name so klingt
                bigMin: 20,              // große Einsätze: mindestens so viele HLF zusätzlich
                max: 50,                 // nie mehr als so viele zusätzlich
            };
            // ★ ANPASSBAR: Personal mit Wasserrettungs-Ausbildung. Jedes geforderte Boot braucht so viele Ausgebildete an der
            //   Einsatzstelle. Reicht es nicht, fährt ein GW-Wasserrettung zusätzlich, notfalls ein weiteres THW-Boot.
            const WATER_RESCUE = {
                perBoat: 4,
                // Fährt fest zu jedem THW-Boot mit (124 = MTW-OV), sofern vorhanden und frei. Ob die Leute ausgebildet sind, sieht das
                // Script nicht: Als Wasserretter zählen sie erst, wenn der Typ über den Knopf "Wasserretter" eingetragen ist.
                // Sind dort andere Fahrzeuge eingetragen, fahren stattdessen die mit. 0 = kein festes Fahrzeug.
                helper: 124,
                // Ausgebildete je Fahrzeugtyp: 64 = GW-Wasserrettung, 66/67/68 = THW-Boote (kommen mit dem LKW 7 Lkr 19 tm, 2 Leute).
                // Eigene Fahrzeuge mit dieser Ausbildung bitte NICHT hier eintragen, sondern im Einsatz über den Knopf "Wasserretter".
                // Das bleibt im Browser gespeichert und übersteht Updates. Zu jedem THW-Boot fährt dann immer eins davon mit.
                crew: { 64: 6, 66: 2, 67: 2, 68: 2 },
            };
            // ★ ANPASSBAR: Reiterstaffel. Zu jedem dieser Pferdetransporter fährt ein Zugfahrzeug Pferdetransport (137) mit den Reitern mit.
            //   135 = Pferdetransporter groß. Soll es auch für den kleinen gelten: [134, 135]. Leer [] = nur so viele, wie Reiter fehlen.
            const HORSE_ESCORT = [135];
            // ★ ANPASSBAR: Mindestpersonal. Das Spiel nennt nur einen Durchschnitt und verlangt im Einsatz mal mehr, mal weniger.
            //   1.5 = rechnet mit 50 % mehr als dem Durchschnitt, 1 = nur der Durchschnitt, 0 = Personal nicht beachten.
            //   Gerechnet wird mit voll besetzten Fahrzeugen.
            const STAFF_FACTOR = 1.5;
            // ★ ANPASSBAR: Betreuung und Verpflegung. Schlüssel laut Hilfecenter des Spiels.
            const CARE = {
                perHelperAffected: 10,   // ein Betreuungshelfer je so viele Betroffene
                perHelperStaff: 25,      // ein Helfer je so viele Einsatzkräfte
                spare: { gwBt: 2, btKombi: 2 },   // Reserve: so viele GW-Bt und Bt-Kombi mehr als nötig, 0 = keine
                perKitchen: 250,         // eine Feldküche je so viele Personen (Betroffene + Einsatzkräfte)
                // Helfer je Fahrzeug. Fahren deine Bt-Kombis nicht voll besetzt, hier die 9 verkleinern.
                helpers: { 131: 9, 130: 1, 133: 1, 140: 6, 138: 4, 139: 1, 177: 5, 176: 1 },
            };
            // Mindestabstand zwischen zwei Alarmierungen (1000 = 1 Sekunde). Bitte nicht verkürzen.
            const MIN_PAUSE = 1000;
            // ★ ANPASSBAR: Wie soll F nachladen, wenn das Banner "Fahrzeuganzeige begrenzt" da ist?
            //   'einmal' = einmal immer, danach nur weiter, solange der AAO noch Fahrzeuge fehlen
            //   'alles'  = so lange, bis das Banner weg ist (am langsamsten)
            //   'fehlt'  = nur, wenn der AAO Fahrzeuge fehlen (am schnellsten)
            const LOAD_MODE = 'einmal';
            // Notbremse, damit es nie endlos lädt. Vorher hört es schon auf, wenn nichts Neues mehr kommt.
            const MAX_LOADS = 50;
            // ★ ANPASSBAR: So oft wird beim Durchgehen der Liste (Methode Bedarf) je Einsatz höchstens nachgeladen.
            //   Fehlt danach noch etwas Nötiges, wird der Einsatz ans Ende der Liste gestellt.
            const QUEUE_LOADS = 10;
            // ★ ANPASSBAR: So oft wird höchstens nachgeladen, wenn nur noch Verzichtbares fehlt (Ausbreitung, Reserve, NEF ...).
            const SOFT_LOADS = 3;
            // ★ ANPASSBAR: War eine Fahrzeugart in der kompletten Liste nicht mehr frei, wird so viele Minuten lang nicht
            //   noch einmal extra dafür nachgeladen. Es wird trotzdem angezeigt, dass sie fehlt. 0 = immer neu suchen.
            const EMPTY_MINUTES = 3;
            // Pause zwischen zwei Nachlade-Runden (1000 = 1 Sekunde). Bitte nicht verkürzen.
            const LOAD_PAUSE = 400;
            // ★ ANPASSBAR: Kürzel in deinen AAO-Namen, die nicht einfach Wortanfänge sind. Alles klein schreiben.
            //   Muster: kürzel: 'ausgeschriebenes wort', (ä = ae, ö = oe, ü = ue, ß = ss)
            const SHORT = {
                vu: 'verkehrsunfall', kh: 'krankenhaus', efh: 'einfamilienhaus', mfh: 'mehrfamilienhaus',
                bma: 'brandmeldeanlage', wb: 'wohnungsbrand', hlp: 'hilflose person', rd: 'rettungsdienst',
            };
            // So lange nach "AAO wählen" zählt noch kein Alarmieren (Schutz vor versehentlichem Doppeltipp).
            const DOUBLE_TAP = 500;
            // Nach so vielen Stunden gilt eine angefangene Liste als alt und wird nicht mehr benutzt.
            const QUEUE_HOURS = 12;

            // ==============================================================
            // TEIL 2: HILFSFUNKTIONEN
            // ==============================================================
            const { $, $$, h } = ctx.dom;

            // <vergleich>
            // Macht Namen vergleichbar: klein geschrieben, ohne "[Verband]", ohne Nummer am Anfang, ohne Sonderzeichen
            const norm = s => String(s || '').toLowerCase()
                .replace(/\[[^\]]*\]/g, ' ')
                .replace(/^\s*\d+\s*[.):-]?\s+/, '')
                .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
                .replace(/[^a-z0-9]+/g, ' ')
                .trim();
            // Füllwörter, die in AAO-Namen gern weggelassen werden
            const FILLER = new Set(['in', 'im', 'auf', 'an', 'am', 'aus', 'bei', 'durch', 'von', 'vom', 'mit', 'und', 'der', 'die', 'das', 'den', 'dem', 'einem', 'einer', 'nach', 'zu', 'zur']);
            const words = s => norm(s).split(' ').flatMap(w => (SHORT[w] || w).split(' ')).filter(w => w && !FILLER.has(w));

            // Wie gut kürzt "short" das Wort "word" ab? 1 = gleich, 0 = gar nicht
            function wordScore(short, word) {
                if (short === word) return 1;
                if (/\d/.test(short + word)) return 0;                                   // Zahlen müssen genau stimmen
                if (short.length < 2 || short.length >= word.length || short[0] !== word[0]) return 0;
                if (word.startsWith(short)) return short.length > 2 ? 0.95 : 0.85;       // Brenn. = Brennender
                if (short.length < 3) return 0;
                let i = 0;                                                               // VerkUnf = VERKehrsUNFall
                for (const c of word) if (c === short[i]) i++;
                return i === short.length ? 0.8 : 0;
            }
            // Wie gut passt ein AAO-Name zu einem Einsatz? 0 bis 1. Fehlende und überzählige Wörter kosten Punkte.
            function nameScore(aao, mission) {
                const a = words(aao), m = words(mission);
                if (!a.length || !m.length) return 0;
                const ja = a.join(''), jm = m.join('');
                if (ja === jm) return 1;                                                 // Motorradbrand = Motorrad-Brand
                const free = [...a];
                let sum = 0;
                m.forEach(w => {
                    let best = 0, at = -1;
                    free.forEach((x, i) => { const v = wordScore(x, w); if (v > best) { best = v; at = i; } });
                    if (at >= 0) { sum += best; free.splice(at, 1); }
                });
                // Zusammengeschrieben und gekürzt (Motorradbr.): nur, wenn nicht zu viel fehlt
                const single = (a.length === 1 || m.length === 1) && ja.length >= jm.length * 0.7 ? wordScore(ja, jm) * 0.95 : 0;
                return Math.max(single, sum / (m.length + free.length));
            }
            // Beste Treffer. sure = eindeutig genug für einen Vorschlag
            function rank(list, mission) {
                const hits = list.map(a => ({ a, v: nameScore(a.name, mission) })).filter(x => x.v >= 0.45).sort((x, y) => y.v - x.v);
                const sure = hits.length > 0 && hits[0].v >= 0.75 && (hits.length === 1 || hits[0].v - hits[1].v >= 0.1 || (hits[0].v === 1 && hits[1].v < 1));
                return { sure, top: hits.slice(0, 3).map(x => x.a) };
            }
            // </vergleich>

            // Name des Tabs für die Schnellanfahrt. Durch den festen Namen wird immer derselbe Tab benutzt.
            const TAB_NAME = 'lsstb-schnellanfahrt';

            // Tab, aus dem die Schnellanfahrt gestartet wurde (null, wenn er geschlossen ist)
            function startTab() {
                try { return window.opener && !window.opener.closed && window.opener.document ? window.opener : null; }
                catch (e) { return null; }
            }
            // Seite mit der Einsatzliste: das Fenster um den Einsatz herum oder der Tab, aus dem gestartet wurde
            function mainDoc() {
                try { if ($('.missionSideBarEntry', window.top.document)) return window.top.document; } catch (e) { /* nicht erreichbar */ }
                return startTab()?.document || document;
            }
            // Ist ein Einsatz noch offen und bist du noch nicht dabei?
            function isOpen(id, doc = mainDoc()) {
                if (!$('.missionSideBarEntry', doc)) return true;       // Liste nicht erreichbar: nicht aussortieren
                return !!doc.getElementById('mission_' + id)?.matches(':not(.mission_deleted)') && !ctx.game.joined(id, doc);
            }

            // ==============================================================
            // TEIL 2b: BEDARF
            // ==============================================================
            // <bedarf>
            // Fahrzeuggruppen (Zahlen = Fahrzeugtyp-Nummern des Spiels)
            const LF = [0, 1, 6, 7, 8, 9, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 30, 37, 87, 88, 89, 90, 107];
            const LF_ALL = [...LF, 119, 121, 163, 166, 167, 187, 188, 189];
            const RW = [4, 47, 162, 163, 30, 90];
            // Anforderung im Spiel: [Name, passende Fahrzeugtypen, Ersatz nur im Notfall, Ausrüstung im Rollcontainer]
            // ★ ANPASSBAR: Reihenfolge und Ersatz, z. B. wenn du ELW 2 nie als ELW 1 schicken willst.
            const NEED = {
                firetrucks: ['Löschfahrzeug', LF, [119, 121, 163, 166, 167, 187, 188, 189]],
                battalion_chief_vehicles: ['ELW 1', [3], [128, 34, 78, 129]],
                mobile_command_vehicles: ['ELW 2', [34, 78], [129]],
                platform_trucks: ['DLK', [2], [85]],
                heavy_rescue_vehicles: ['Rüstwagen', [4, 47], [30, 90, 162, 163, 39], ['heavy_rescue']],
                mobile_air_vehicles: ['GW-Atemschutz', [5, 48], [], ['breathing_protection']],
                gwoil: ['GW-Öl', [10, 49], [], ['oil']],
                gwmess: ['GW-Messtechnik', [12]],
                hazmat_vehicles: ['GW-Gefahrgut', [27, 77], [], ['hazmat']],
                hazmat_dekon: ['Dekon-P', [53, 54], [], ['decon']],
                height_rescue_units: ['GW-Höhenrettung', [33], [155, 158], ['hight_rescue']],
                water_tankers: ['Schlauchwagen', [11, 13, 14, 15, 16, 62, 143], [190, 191, 192], ['hose_water', 'hose_water_2', 'wildfire']],
                water_carrier: ['Großtankfahrzeug', [117, 118, 120, 121], [189]],
                fwk: ['Feuerwehrkran', [57], [182]],
                ventilation: ['Lüfter', [114, 115, 116]],
                drone: ['Drohneneinheit', [126, 125, 127], [128, 129], ['drone', 'mountain_drone']],
                ulf: ['ULF mit Löscharm', [84]],
                turboloescher: ['Turbolöscher', [86]],
                teleskopmast: ['TM 50', [85]],
                gw_werkfeuerwehr: ['GW-Werkfeuerwehr', [83]],
                rettungstreppe: ['Rettungstreppe', [76]],
                arff: ['FLF', [75]],
                helicopter_bucket: ['Außenlastbehälter', [96]],
                bucket_only_if_needed: ['Außenlastbehälter', [96]],
                brush_truck: ['TLF-W', [187, 188, 189]],
                wildfire_equipment: ['GW-Waldbrand', [190, 191, 192], [], ['wildfire']],
                railway_fire: ['Bahnrettungsfahrzeug', [162, 163, 164], [], ['railway_fire']],
                animal_rescue: ['GW-Tierrettung', [185, 186], [], ['animal_rescue']],
                oneof_fire_engine_or_rescue: ['LF oder RW', [...LF, 4, 47], [...LF_ALL, ...RW], ['heavy_rescue']],
                oneof_fire_engine_or_rescue_or_oil_equipment: ['LF, RW oder GW-Öl', [...LF, 4, 47, 10, 49], [...LF_ALL, ...RW], ['heavy_rescue', 'oil']],
                pump: ['Schmutzwasserpumpe', [101, 102]],
                water_damage_pump: ['Feuerlöschpumpe', [...LF], [101, 102, 119, 121, 163, 187, 188, 189]],
                thw_gkw: ['GKW', [39]],
                thw_mtwtz: ['MTW-TZ', [40]],
                thw_mzkw: ['MzGW (FGr N)', [41]],
                thw_brmg_r: ['BRmG R', [43]],
                thw_lkw: ['LKW K 9', [42]],
                thw_dle: ['Anh DLE', [44]],
                thw_command: ['FüKW (THW)', [144]],
                thw_command_2: ['FüKomKW', [145]],
                thw_command_3: ['FmKW', [147]],
                thw_command_4: ['MTW-FGr K', [148]],
                thw_command_trailer: ['Anh FüLa', [146]],
                heavy_rescue: ['MzGW SB', [109]],
                energy_supply: ['NEA50', [110, 111, 175, 179], [112, 113]],
                energy_supply_2: ['NEA200', [112, 113, 180]],
                disaster_response_technology_equipment: ['GW-TeSi', [171]],
                disaster_response_technology_crew: ['MTW-TeSi', [173]],
                disaster_response_technology_trailer: ['Anh TeSi', [174]],
                thw_bridge_construction_equipment: ['MzGW (FGr BrB)', [181]],
                thw_bridge_construction_crane: ['Mobilkran', [182], [57]],
                thw_bridge_construction_trailer: ['Anh Plattform', [183]],
                police_cars: ['FuStW', [32], [103]],
                oneof_police_patrol_or_motorcycle: ['FuStW oder Motorrad', [32, 95], [103]],
                oneof_police_patrol_or_civil_patrol: ['FuStW oder Zivil', [32, 98], [103]],
                oneof_police_patrol_or_civil_patrol_or_motorcycle: ['FuStW, Zivil oder Motorrad', [32, 98, 95], [103]],
                civil_patrolcar: ['Zivilstreife', [98]],
                police_motorcycle: ['Polizeimotorrad', [95]],
                police_service_group_leader: ['FuStW (DGL)', [103]],
                highway_police: ['FuStW (AP)', [184]],
                grukw: ['GruKw', [50]],
                lebefkw: ['leBefKw', [35]],
                fukw: ['FüKW (Polizei)', [51]],
                gefkw: ['GefKw', [52]],
                wasserwerfer: ['WaWe 10', [72]],
                police_speaker: ['LauKw', [165]],
                k9: ['DHuFüKW', [94]],
                k9_only_if_needed: ['DHuFüKW', [94]],
                police_helicopters: ['Polizeihubschrauber', [61], [156]],
                police_horse: ['Polizeipferd', [135, 134, 136]],
                mek: ['MEK', [81, 82]],
                sek: ['SEK', [79, 80]],
                ambulances: ['RTW', [28], [58, 74, 97]],   // 58 = KTW Typ B als Ersatz, erst ab KTWB_FROM Patienten; bei Notarzt-Einheiten zählen NAW und ITW mit
                gw_san: ['GW-San', [60]],
                seg_elw: ['ELW 1 (SEG)', [59]],
                rescue_dog_units: ['Rettungshunde', [91, 92], [153]],
                boats: ['Boot', [70, 71, 66, 67, 68]],
                diver_units: ['Taucher', [63, 69], [], ['diver']],
                lift: ['Hubschrauber mit Winde', [157, 156], [], ['rescue_lift', 'police_lift']],
                coastal_boat_large: ['Seenotrettungskreuzer', [159]],
                oneof_coastal_rescue_boat_or_boat_large: ['Seenotrettungsboot', [160], [159]],
                coastal_helicopter: ['Seenot-Hubschrauber', [161]],
                mountain: ['Bergrettungsfahrzeug', [150, 149], [151, 152, 158]],
                mountain_equipment: ['GW-Bergrettung', [150, 149]],
                mountain_command: ['ELW Bergrettung', [151]],
                mountain_atv: ['ATV', [152]],
                mountain_snow: ['Schneefahrzeug', [154]],
                mountain_height_rescue: ['Höhenrettung (Berg)', [158, 155]],
                // Kommt nicht aus der Einsatzliste, sondern aus der Zahl der Patienten
                rd_nef: ['NEF', [29], [74, 97, 31, 157, 193]],          // ein RTH ersetzt das NEF
                rd_arzt: ['Notarzt (NEF, NAW oder ITW)', [29, 74, 97]],
                rd_rth: ['RTH', [31, 157], [193]],
                rd_lna: ['LNA', [55]],
                rd_orgl: ['OrgL', [56]],
            };
            // Nur schicken, wenn vorhanden. Fehlt es, gilt der Einsatz trotzdem als vollständig.
            const OPTIONAL = new Set(['bucket_only_if_needed', 'k9_only_if_needed', 'rd_nef', 'rd_rth']);
            // Angaben, die keine Fahrzeuge sind
            const NO_VEHICLE = new Set(['possible_patient', 'possible_patient_min', 'duration', 'care_affected_people_min',
                'care_affected_people_max', 'care_includes_staff_members', 'max_civil_patrol_replace_police_cars']);
            const HORSES = { 134: 2, 135: 4, 136: 2 };
            const HORSE_TYPES = [134, 135, 137];          // Fahrzeuge der Reiterstaffel mit Besatzung
            // Sonderlöschmittel je Fahrzeugtyp in Litern
            const FOAM = {
                0: 150, 1: 150, 6: 150, 7: 150, 8: 150, 9: 150, 17: 150, 18: 150, 19: 150, 20: 150, 21: 150, 22: 750,
                23: 750, 24: 150, 25: 750, 26: 150, 30: 150, 37: 150, 75: 1500, 84: 3000, 87: 500, 88: 150, 89: 150, 90: 150,
                107: 150, 121: 1500, 163: 150, 166: 1000, 167: 5000, 168: 250, 169: 10000, 170: 5000, 187: 150, 188: 500, 189: 1000, 190: 50,
                191: 50,
            };

            // Wassertank je Fahrzeugtyp in Litern (falls das Spiel ihn nicht am Fahrzeug angibt)
            const WATER = {
                0: 2000, 1: 1200, 6: 600, 7: 1600, 8: 600, 17: 2000, 18: 3000, 19: 800, 20: 1800, 21: 2400, 22: 2400, 23: 4500,
                24: 4000, 25: 4000, 26: 1800, 30: 1600, 37: 500, 75: 12000, 84: 5000, 87: 4000, 88: 500, 89: 1000, 90: 1000, 96: 1000,
                107: 2000, 117: 10000, 118: 10000, 119: 8000, 120: 20000, 121: 10000, 163: 1460, 166: 4000, 167: 3500, 170: 3000, 187: 3000, 188: 5000,
                189: 10000, 190: 500, 191: 500,
            };

            // Anhänger und Abrollbehälter. Sie werden zuerst angehakt, weil das Spiel dabei oft das Zugfahrzeug mit anhakt.
            const TRAILERS = new Set([43, 44, 47, 48, 49, 54, 62, 66, 67, 68, 70, 71, 77, 78, 92, 96, 101, 102, 108, 110, 111, 112, 113, 115, 116,
                117, 119, 132, 136, 141, 142, 143, 146, 155, 164, 168, 169, 170, 174, 175, 178, 179, 180, 183, 186, 191, 192]);
            // Anhänger, die nur von einem einzigen Fahrzeugtyp gezogen werden: { Anhänger: Zugfahrzeug }. Damit zählt das Zugfahrzeug auch dann mit,
            // wenn es im Spiel auf "zufällig" steht oder sein Typ noch nicht bekannt ist. Abrollbehälter fahren immer mit WLF (46).
            const TOWED_BY = {
                43: 42, 66: 65, 67: 65, 68: 65, 92: 93, 110: 41, 112: 122, 132: 133, 141: 138, 146: 145, 175: 172, 178: 176, 183: 181,
                ...Object.fromEntries([47, 48, 49, 54, 62, 71, 77, 78, 108, 116, 117, 119, 142, 164, 169, 170, 179, 180, 192].map(t => [t, 46])),
            };
            // Höchste Besatzung je Fahrzeugtyp, zum Berechnen der Verpflegung
            const CREW = {
                0: 9, 1: 9, 2: 3, 3: 3, 4: 3, 5: 3, 6: 9, 7: 9, 8: 9, 9: 9, 10: 3, 11: 3, 12: 3, 13: 3, 14: 6, 15: 3, 16: 3, 17: 3,
                18: 3, 19: 3, 20: 3, 21: 3, 22: 6, 23: 3, 24: 3, 25: 3, 26: 3, 27: 3, 28: 2, 29: 2, 30: 9, 31: 2, 32: 2, 33: 9, 34: 6, 35: 3,
                36: 9, 37: 6, 38: 2, 39: 9, 40: 4, 41: 9, 42: 3, 45: 6, 46: 3, 50: 9, 51: 3, 52: 2, 53: 6, 55: 1, 56: 1, 57: 2, 58: 2, 59: 2,
                60: 6, 61: 3, 63: 2, 64: 6, 65: 2, 69: 2, 72: 5, 73: 6, 74: 3, 75: 3, 76: 2, 79: 4, 80: 9, 81: 4, 82: 9, 83: 9, 84: 3, 85: 3,
                86: 3, 87: 3, 88: 6, 89: 6, 90: 9, 91: 5, 93: 5, 94: 2, 95: 1, 97: 3, 98: 2, 100: 7, 103: 2, 104: 6, 105: 6, 106: 6, 107: 9, 109: 9,
                114: 2, 118: 3, 120: 3, 121: 3, 122: 3, 123: 3, 124: 7, 125: 4, 126: 5, 127: 4, 128: 5, 129: 6, 130: 3, 131: 9, 133: 3, 134: 4, 135: 2, 137: 6,
                138: 6, 139: 3, 140: 6, 144: 4, 145: 7, 147: 7, 148: 4, 149: 6, 150: 6, 151: 3, 152: 1, 153: 5, 154: 1, 156: 3, 157: 2, 158: 4, 159: 9, 160: 2,
                161: 4, 162: 3, 163: 9, 165: 5, 166: 2, 167: 2, 171: 5, 172: 6, 173: 7, 176: 3, 177: 5, 181: 9, 182: 1, 184: 2, 185: 6, 187: 3, 188: 3, 189: 3,
                190: 3, 193: 4,
            };
            // Wer als Personal zählt und welches Fahrzeug bei Personalmangel zusätzlich fährt (erstes zuerst)
            const STAFF = {
                fire: ['Feuerwehrleute', [...LF_ALL, 2, 3, 4, 5, 10, 11, 12, 13, 14, 15, 16, 27, 33, 34, 36, 53, 57, 75, 76, 83, 84, 85, 86], [30, 0, 6, 7, 8, 9, 88, 89]],
                police: ['Polizisten', [32, 35, 50, 51, 52, 72, 79, 80, 81, 82, 94, 95, 98, 103, 165, 184], [50, 32]],
                thw: ['THW-Helfer', [39, 40, 41, 42, 45, 65, 69, 93, 100, 109, 122, 123, 124, 144, 145, 147, 148, 177, 181, 182], [39, 41, 40]],
            };
            const KITCHEN = [130, 132, 139, 141, 142, 178];              // Feldküchen und Verpflegungsausstattung
            const CARE_SEG = [131, 130, 133];                            // betreuen Betroffene (und Einsatzkräfte)
            const CARE_ALL = [131, 140, 177, 138];                       // versorgen Einsatzkräfte
            const isCare = v => KITCHEN.includes(v.type) || v.type in CARE.helpers;

            // Pumpenleistung in Litern pro Minute
            const PUMP_RATE = {
                0: 2000, 1: 1000, 6: 800, 7: 2000, 8: 1000, 9: 1600, 17: 1000, 18: 2000, 19: 800, 20: 800, 21: 1600, 22: 1600,
                23: 1600, 24: 2000, 25: 2000, 26: 1600, 30: 2000, 37: 1000, 87: 2000, 88: 1000, 89: 1000, 90: 1000, 101: 15000,
                102: 12400, 107: 2000, 163: 2400, 166: 2000, 187: 2000, 188: 2000, 189: 2000, 190: 500, 191: 500, 192: 500,
            };
            // So viele HLF sollen beim Abpumpen zusätzlich mitfahren
            function extraPumps(m) {
                if (!m.pump && !m.r.min_pump_speed && !m.r.pump && !m.r.water_damage_pump) return 0;
                const big = m.pump >= PUMP.bigFrom || PUMP.bigNames.test(m.name || '');
                return Math.min(PUMP.max, Math.max(Math.floor(m.pump / PUMP.literPerHlf), big ? PUMP.bigMin : 0));
            }

            // Welche Fahrzeugtypen besitzt der Spieler? null = noch nicht bekannt. Wer z. B. kein TeSi ausgebaut hat,
            // bekommt dafür auch keine Fahrzeuge vorgeschlagen.
            let owned = null;
            const owns = k => !owned || !NEED[k] || [...NEED[k][1], ...(NEED[k][2] || [])].some(t => owned.has(String(t))) || (NEED[k][3] || []).some(g => owned.has('g:' + g));

            // Fahrzeugarten, die eben erst in der kompletten Liste gesucht und nicht gefunden wurden: { Anforderung: Uhrzeit }
            let emptyKeys = {};
            const worthLoading = k => owns(k) && !(emptyKeys[k] > Date.now() - EMPTY_MINUTES * 6e4);

            // Bedarf der möglichen Ausbreitungen dazunehmen: je Fahrzeugart zählt der höchste Wert, nicht die Summe.
            // Rettungsdienst, Betreuung und Abpumpen bleiben beim eigentlichen Einsatz, sonst führen auf Verdacht Dutzende RTW los.
            // Von jeder Ausbreitung wird die größte Variante genommen, für die der Spieler alle Fahrzeugarten besitzt.
            // Ist der Bestand noch unbekannt, die Grundvariante.
            const NOT_AHEAD = new Set(['ambulances', 'min_pump_speed', 'pump', 'water_damage_pump', 'seg_elw', 'gw_san']);
            function withExpansion(m, list, mode) {
                const found = [], seen = new Set();
                let next = m.e || [];
                for (let step = 0; step < EXPAND.steps && next.length; step++) {
                    const more = [];
                    next.forEach(id => {
                        if (seen.has(id)) return;
                        seen.add(id);
                        const keys = Object.keys(list).filter(k => k === String(id) || k.startsWith(id + '/')).sort((x, y) => y.length - x.length);
                        if (!keys.length) return;
                        const fitting = owned && keys.find(k => Object.keys(list[k].r).every(owns));
                        const hit = list[fitting || (keys.includes(String(id)) ? String(id) : keys[keys.length - 1])];
                        found.push(hit);
                        more.push(...(hit.e || []));
                    });
                    next = more;
                }
                if (!found.length) return { ...m, spread: null };
                const usable = o => Object.entries(o.r).filter(([k]) => !NOT_AHEAD.has(k) && owns(k) && (NEED[k] || k === 'water_needed' || k === 'foam_needed'));
                const size = o => usable(o).reduce((n, [k, v]) => n + (NEED[k] ? v : 0), 0);
                const risky = (m.r.firetrucks || 0) >= EXPAND.fromLf || EXPAND.names.test(m.name);
                const on = mode === 'immer' || (mode === 'klug' && risky);
                const used = on ? found.filter(o => size(o) <= EXPAND.maxVehicles) : [];
                const merged = { ...m.r };
                used.forEach(o => usable(o).forEach(([k, v]) => { merged[k] = Math.max(merged[k] || 0, v); }));
                const names = l => [...new Set(l.map(o => o.name))];
                return { ...m, r: merged, base: m, spread: { all: names(found), used: names(used) } };
            }

            // Aus der Einsatzliste und den Patienten eine Bedarfsliste machen
            let prisonersNow = () => 0;      // so viele Gefangene sind gerade im Einsatz (setzt das Einsatzfenster)
            const PATROL = ['police_cars', 'oneof_police_patrol_or_motorcycle', 'oneof_police_patrol_or_civil_patrol', 'oneof_police_patrol_or_civil_patrol_or_motorcycle'];
            let rthCalled = () => 0;         // so viele RTH fordern die Patienten gerade (setzt das Einsatzfenster)
            function needList(m, patientsNow) {
                const need = {}, unknown = [];
                Object.entries(m.r).forEach(([k, n]) => {
                    if (NEED[k]) need[k] = n;
                    else if (!NO_VEHICLE.has(k) && !['water_needed', 'foam_needed', 'min_pump_speed'].includes(k)) unknown.push(k);
                });
                const patients = Math.max(patientsNow, PATIENTS === 'max' ? m.p || 0 : 0);
                const atLeast = (k, n) => { if (n > (need[k] || 0)) need[k] = n; };
                if (patients && patients >= SEG_ELW_FROM) atLeast('seg_elw', 1);
                if (patients >= RD_SET_FROM) {
                    // NAW und ITW zählen als Notarzt UND als RTW, ein NEF nur als Notarzt. Deshalb RTW insgesamt = rtw + arzt:
                    // Für jedes NEF kommt so automatisch ein RTW dazu, für NAW und ITW nicht.
                    // Die Patienten teilen sich je zur Hälfte auf RTW und Notarzt-Einheiten auf.
                    const grow = (min, wish, max) => Math.min(max, Math.max(min, wish));
                    const rtw = grow(RD_SET.rtw, Math.ceil(patients / 2), RD_MAX.rtw);
                    const arzt = grow(RD_SET.arzt, Math.ceil(patients / 2), RD_MAX.arzt);
                    atLeast('ambulances', rtw + arzt);
                    atLeast('rd_arzt', arzt);
                    atLeast('seg_elw', RD_SET.segElw);
                    atLeast('rd_lna', RD_SET.lna);
                    atLeast('rd_orgl', RD_SET.orgl);
                    atLeast('rd_rth', grow(RD_SET.rth, Math.floor(patients / PATIENTS_PER_RTH), RD_MAX.rth));
                } else if (patients) {
                    atLeast('ambulances', patients);
                    atLeast('rd_nef', Math.ceil(patients * m.nef / 100));
                    const rth = Math.min(1, (Number(m.ch?.helicopter) || 0) / 100);          // Wahrscheinlichkeit je Patient
                    const anyRth = (1 - (1 - rth) ** patients) * 100;                         // dass mindestens einer einen braucht
                    if (rth && anyRth >= RTH_FROM_PERCENT) {
                        const n = Math.min(RD_MAX.rth, Math.max(1, Math.round(patients * rth)));
                        atLeast('rd_rth', n);
                        atLeast('rd_nef', n);                            // ist kein RTH frei, kommt dafür ein NEF
                    }
                    if (patients >= 5) atLeast('rd_lna', 1);
                    if (patients >= 10) atLeast('rd_orgl', 1);
                }
                if (rthCalled()) atLeast('rd_rth', rthCalled());
                // Gefangene: DGL und Zusatzstreifen. Ein DGL zählt auch als FuStW, deshalb wird ein zusätzlicher DGL oben draufgerechnet.
                if (Math.max(m.g || 0, prisonersNow()) >= PRISONERS.from) {
                    const own = 'police_service_group_leader';
                    const moreDgl = owns(own) ? Math.max(0, PRISONERS.dgl - (m.r[own] || 0)) : 0;
                    const more = PRISONERS.streifen + moreDgl;
                    PATROL.filter(k => m.r[k]).forEach(k => atLeast(k, m.r[k] + more));
                    if (more) atLeast('police_cars', more);
                    if (PRISONERS.dgl) atLeast(own, PRISONERS.dgl);
                }
                // Eigene Zusatzregeln (SEG-ELW, LNA, RTH ...) nur, wenn es solche Fahrzeuge gibt. Was der Einsatz verlangt, bleibt immer stehen.
                Object.keys(need).forEach(k => { if (!m.r[k] && !owns(k)) delete need[k]; });
                return { need, unknown, patients, water: m.r.water_needed || 0, foam: m.r.foam_needed || 0,
                    speed: m.r.min_pump_speed || 0, extra: extraPumps(m) };
            }

            // So viele Leute mit Wasserrettungs-Ausbildung: 4 je Boot, oder mehr, wenn der Einsatz selbst eine höhere Zahl nennt
            const IS_WATER_EDU = /^(gw-)?wasserrettung(?!s)/i;
            const waterRescuers = (m, boats) => Math.max((boats || 0) * WATER_RESCUE.perBoat,
                ...Object.entries(m.edu || {}).filter(([k]) => IS_WATER_EDU.test(k)).map(([, n]) => Number(n) || 0));

            // So viele Leute mit Reiterstaffel-Ausbildung verlangt der Einsatz
            const IS_RIDER_EDU = /^reiterstaffel/i;
            // Ausgebildete Reiter je eigenem Fahrzeug: { Fahrzeugnummer: Leute }, einmal am Tag aus den Personallisten der Wachen gelesen.
            let riderMap = {};
            // Der Pferdetransporter klein (134) fährt nie ohne 2 Reiter, das gilt auch für Kollegen und noch nicht eingelesene Fahrzeuge.
            const ridersIn = v => v.type === 135 ? 0 : Math.min(CREW[v.type] || 0, Math.max(riderMap[v.id] || 0, v.type === 134 ? 2 : 0));
            // Der Pferdetransporter groß (135) bringt die Pferde, die Reiter kommen im Zugfahrzeug Pferdetransport (137). Ausgebildete im
            // Transporter zählen deshalb nur als Notlösung, wenn kein Zugfahrzeug frei ist.
            const ridersSpare = v => v.type === 135 ? Math.min(CREW[135], riderMap[v.id] || 0) : 0;
            // Zugfahrzeug ohne eingelesene Reiter (auch von Kollegen): vermutlich voll besetzt
            const ridersGuess = v => ridersIn(v) || (v.type === 137 ? CREW[137] : 0);
            const ridersNeeded = m => Math.max(0, ...Object.entries(m.edu || {}).filter(([k]) => IS_RIDER_EDU.test(k)).map(([, n]) => Number(n) || 0));

            // Fahrzeuge auswählen. free = freie Fahrzeuge, nächstes zuerst. there = schon gewählt, unterwegs oder vor Ort.
            // Ein Fahrzeug zählt wie im Spiel für alles, was es erfüllt (HLF = Löschfahrzeug und Rüstwagen).
            function plan(m, patientsNow, free, there, joinAnyway = true) {
                const { need, unknown, patients, water, foam, speed, extra } = needList(m, patientsNow);
                // Was der Einsatz selbst braucht. Fehlt nur etwas für die Ausbreitung, hält das nicht auf.
                const core = m.base ? needList(m.base, patientsNow) : { need, water, foam };
                const allow = {                                          // Ausnahmen, die der Einsatz erlaubt
                    firetrucks: [...(m.f.includes('rw') ? [4, 47, 39] : []), ...(m.f.includes('arff') ? [75] : [])],
                    ambulances: m.f.includes('ktw') ? [58, 38] : [],
                };
                const fits = (v, k) => {                                 // 0 = passt nicht, 1 = passt, 2 = Ersatz
                    const [, main, spare = [], gear = []] = NEED[k];
                    if (main.includes(v.type) || gear.some(g => v.gear.includes(g))) return 1;
                    return spare.includes(v.type) || allow[k]?.includes(v.type) ? 2 : 0;
                };
                const worth = (v, k) => fits(v, k) ? (k === 'police_horse' ? HORSES[v.type] || 1 : 1) : 0;
                const chosen = [], pool = new Set(free);
                const towed = [];                                        // Zugfahrzeuge der gewählten Anhänger: Das Spiel schickt sie von allein mit
                const all = () => [...there, ...chosen, ...towed];
                // RTH statt NEF: Es zählen die eingeplanten RTH und höchstens RTH_AS_NEF_MAX weitere
                const isRth = v => fits(v, 'rd_rth') > 0;
                const rthCount = () => all().filter(isRth).length;
                const rthLimit = (need.rd_rth || 0) + RTH_AS_NEF_MAX;
                const have = k => all().reduce((sum, v) => sum + (k === 'rd_nef' && isRth(v) ? 0 : worth(v, k)), k === 'rd_nef' ? Math.min(rthCount(), rthLimit) : 0);
                const take = v => {
                    chosen.push(v);
                    pool.delete(v);
                    if (!v.tow) return;
                    // Zugfahrzeug gleich mitzählen und nicht noch einmal gesondert wählen (id leer = zufälliges Zugfahrzeug)
                    const id = v.tow.id;
                    if (id && all().some(x => x.id === id)) return;
                    const inList = id && [...pool].find(x => x.id === id);
                    if (inList) pool.delete(inList);
                    const type = v.tow.type;
                    if (inList || type >= 0) towed.push(inList || { id, type, gear: [], water: WATER[type] || 0 });
                };

                // Seltenes zuerst: Ein ELW 2 zählt danach schon als ELW 1 mit
                const width = k => NEED[k][1].length + (NEED[k][2] || []).length;
                // RTW zuletzt: NAW und ITW, die als Notarzt fahren, zählen dann schon mit
                const late = k => Number(k === 'ambulances');
                // Anhänger noch davor: Ihre Zugfahrzeuge zählen dann schon mit (BRmG R bringt den LKW K 9 mit)
                const trailerFirst = k => Number(!NEED[k][1].every(t => TRAILERS.has(t)));
                const keys = Object.keys(need).sort((a, b) => trailerFirst(a) - trailerFirst(b) || late(a) - late(b) || width(a) - width(b));
                const missing = [];
                let wantMore = false;                                    // lohnt sich Nachladen, obwohl nichts fehlt?
                // Reiter zuerst: Ihre Transporter zählen danach schon bei den Pferden mit. Fahrzeuge mit den meisten Reitern zuerst.
                const riders = ridersNeeded(m);
                if (riders) {
                    const trained = () => all().reduce((t, v) => t + ridersIn(v), 0);
                    // Erst die Fahrzeuge der Reiterstaffel, dann andere mit Reitern an Bord (z. B. GruKw), bei Gleichstand das nächste
                    const horse = v => Number(HORSE_TYPES.includes(v.type));
                    const able = [...pool].filter(v => ridersIn(v) > 0).sort((a, b) => horse(b) - horse(a) || ridersIn(b) - ridersIn(a));
                    for (const v of able) { if (trained() >= riders) break; take(v); }
                    // Reicht das nicht: Zugfahrzeuge, deren Reiter nicht eingelesen sind, dann Ausgebildete in großen Transportern
                    const guessed = () => all().reduce((t, v) => t + ridersGuess(v), 0);
                    for (const v of [...pool]) { if (guessed() >= riders) break; if (v.type === 137) take(v); }
                    const known = Object.keys(riderMap).length > 0;
                    const anyRiders = !owned || owned.has('134') || owned.has('137') || known;
                    const canLoad = worthLoading('reiter') && anyRiders;
                    if (guessed() < riders && canLoad && (!owned || owned.has('137'))) wantMore = true;     // vielleicht steht ein Zugfahrzeug weiter hinten in der Liste
                    const sure = () => trained() + all().reduce((t, v) => t + ridersSpare(v), 0);
                    if (guessed() < riders) for (const v of [...pool]) { if (sure() >= riders) break; if (ridersSpare(v)) take(v); }
                    if (sure() < riders) {
                        // Zugfahrzeuge fahren mit, nur ihre Reiter sind nicht eingelesen: anzeigen, aber nicht aufhalten
                        const likely = guessed() >= riders;
                        missing.push({ text: `${riders - sure()} Reiter${likely ? ' nicht sicher' : ''}${known && !likely ? '' : ' (Tipp: Knopf „Reiter einlesen“)'}`,
                            optional: likely, load: canLoad && !likely, can: anyRiders, key: likely ? '' : 'reiter' });
                    }
                }
                const replaced = [];                                     // Anforderungen, für die nur ein Ersatz gefunden wurde
                keys.forEach(k => {
                    let got = have(k);                                   // rechnet über alle Fahrzeuge, deshalb nur nach jeder Auswahl neu
                    for (const level of [1, 2]) {
                        for (const v of pool) {
                            if (got >= need[k]) break;
                            if (fits(v, k) !== level) continue;
                            // NAW und ITW nur als Notarzt-Einheit losschicken, nicht als Ersatz-RTW über das Limit hinaus
                            if (k === 'ambulances' && v.type === 58 && patients < KTWB_FROM) continue;
                            if (k === 'ambulances' && need.rd_arzt && (v.type === 74 || v.type === 97)) continue;
                            const forNef = k === 'rd_nef' && isRth(v);
                            if (forNef && rthCount() >= rthLimit) continue;
                            take(v);
                            got = have(k);
                            if (forNef && (!owned || owned.has('29'))) {              // lieber erst weiter nach einem NEF suchen
                                replaced.push(k);
                                if (worthLoading(k)) wantMore = true;
                            }
                            if (level === 2 && k === 'firetrucks') wantMore = true;   // lieber echte LF suchen
                        }
                    }
                    const open = need[k] - got;
                    if (open > 0) missing.push({ text: `${open}× ${NEED[k][0]}`, optional: OPTIONAL.has(k) || got >= (core.need[k] || 0) || (k === 'seg_elw' && !m.r.seg_elw)
                        || ([...PATROL, 'police_service_group_leader'].includes(k) && got >= ((m.base || m).r[k] || 0)), load: !k.endsWith('_only_if_needed') && worthLoading(k),
                        can: !k.endsWith('_only_if_needed') && owns(k), key: k });
                });
                const sum = of => all().reduce((t, v) => t + of(v), 0);
                // Je Pferdetransporter ein Zugfahrzeug mit Reitern
                if (need.police_horse && (!owned || owned.has('137'))) {
                    const open = () => sum(v => Number(HORSE_ESCORT.includes(v.type))) - sum(v => Number(v.type === 137));
                    for (const v of [...pool]) { if (v.type !== 137) continue; if (open() <= 0) break; take(v); }
                    if (open() > 0) missing.push({ text: `${open()}× Zugfahrzeug Pferdetransport`, optional: true, load: worthLoading('zugfahrzeug_pferde'), key: 'zugfahrzeug_pferde' });
                }
                // Nächstes HLF 20, sonst ein anderes Löschfahrzeug, das die Bedingung erfüllt
                const nextLf = ok => {
                    let other = null;
                    for (const v of pool) {
                        if (v.type === 30) return v;
                        if (!other && LF.includes(v.type) && ok(v)) other = v;
                    }
                    if (other) wantMore = true;
                    return other;
                };

                // Löschwasser: HLF 20 und Schlauchwagen. Der erste Schlauchwagen gibt 25 % Bonus auf das Wasser der Löschfahrzeuge.
                // Ob weitere den Bonus erhöhen, ist nicht belegt. Deshalb rechnet das Script vorsichtig nur mit einem.
                if (water) {
                    const isHose = v => fits(v, 'water_tankers') === 1;
                    const isLf = v => LF_ALL.includes(v.type);
                    const total = () => sum(v => v.water) + (sum(v => Number(isHose(v))) ? 0.25 * sum(v => isLf(v) ? v.water : 0) : 0);
                    const hoses = () => {
                        if (water < HOSE_FROM) return;
                        const target = Math.max(1, Math.ceil(sum(v => Number(isLf(v))) / HLF_PER_HOSE));
                        for (const v of pool) { if (!isHose(v)) continue; if (sum(x => Number(isHose(x))) >= target) break; take(v); }
                    };
                    hoses();
                    while (total() < water) {
                        const v = nextLf(x => x.water > 0);
                        if (!v) break;
                        take(v);
                    }
                    hoses();
                    if (total() < water) missing.push({ text: `${Math.ceil(water - total())} l Wasser`, optional: total() >= core.water, load: true });
                }

                // Abpumpen: geforderte Pumpenleistung erreichen und zusätzliche HLF mitschicken
                if (speed || extra) {
                    const base = Math.max(0, ...['firetrucks', 'water_damage_pump', 'oneof_fire_engine_or_rescue', 'oneof_fire_engine_or_rescue_or_oil_equipment'].map(k => need[k] || 0));
                    const rate = () => sum(v => PUMP_RATE[v.type] || 0);
                    const engines = () => sum(v => Number(LF_ALL.includes(v.type)));
                    while (rate() < speed || engines() < base + extra) {
                        const v = nextLf(() => true);
                        if (!v) break;
                        take(v);
                    }
                    if (rate() < speed) missing.push({ text: `${speed - rate()} l/min Pumpenleistung`, optional: false, load: true });
                    const open = base + extra - engines();
                    if (open > 0) missing.push({ text: `${open}× HLF extra zum Abpumpen`, optional: true, load: true });
                }

                // Sonderlöschmittel auffüllen: mit HLF, solange es nicht zu viele werden, sonst mit Sonderfahrzeugen
                if (foam) {
                    const of = v => FOAM[v.type] || 0;
                    const isLf = v => LF.includes(v.type);
                    const withLf = max => {
                        for (let n = 0; n < max && sum(of) < foam; n++) {
                            const v = nextLf(x => of(x) > 0);
                            if (!v) break;
                            take(v);
                        }
                    };
                    const inLf = [...pool].filter(isLf).length * 150;                    // so viel könnten freie LF etwa liefern
                    const few = foam - sum(of) <= Math.min(FOAM_MAX_HLF * FOAM[30], inLf);
                    if (few) withLf(FOAM_MAX_HLF);
                    // Das kleinste Sonderfahrzeug, das den Rest allein deckt, sonst das größte und weiter
                    const special = () => [...pool].filter(v => of(v) > 0 && !isLf(v));
                    while (sum(of) < foam) {
                        const rest = foam - sum(of), left = special();
                        if (!left.length) break;
                        const enough = left.filter(v => of(v) >= rest);
                        const best = enough.length ? Math.min(...enough.map(of)) : Math.max(...left.map(of));
                        take(left.find(v => of(v) === best));
                    }
                    withLf(Infinity);                                                    // keine Sonderfahrzeuge frei: doch HLF
                    if (sum(of) < foam) missing.push({ text: `${foam - sum(of)} l Sonderlöschmittel`, optional: sum(of) >= core.foam, load: true });
                }
                // Boote: genug Leute mit Wasserrettungs-Ausbildung mitschicken
                const rescuers = waterRescuers(m, need.boats);
                if (rescuers) {
                    const crewOf = type => WATER_RESCUE.crew[type] || 0;
                    const trained = () => sum(v => crewOf(v.type));
                    const thwBoats = [66, 67, 68];
                    const own = Object.keys(WATER_RESCUE.crew).map(Number).filter(t => t !== 64 && !thwBoats.includes(t));
                    // THW-Boot dabei: immer je Boot ein Ergänzungsfahrzeug mitschicken (eingetragenes Fahrzeug, sonst MTW-OV)
                    const count = types => sum(v => Number(types.includes(v.type)));
                    const helpers = own.length ? own : [WATER_RESCUE.helper];
                    for (const v of pool) { if (!helpers.includes(v.type)) continue; if (count(helpers) >= count(thwBoats)) break; take(v); }
                    // Reicht das Personal noch nicht: auffüllen
                    for (const types of [[64], own, thwBoats]) {
                        for (const v of pool) { if (!types.includes(v.type)) continue; if (trained() >= rescuers) break; take(v); }
                    }
                    if (trained() < rescuers) {
                        const anyCrew = !owned || Object.keys(WATER_RESCUE.crew).some(t => owned.has(t));
                        missing.push({ text: `${rescuers - trained()} Wasserretter${own.length ? '' : ' (Tipp: Knopf „Wasserretter“)'}`, optional: trained() >= waterRescuers(m.base || m, core.need.boats),
                            load: worthLoading('wasserretter') && anyCrew, can: anyCrew, key: 'wasserretter' });
                    }
                }

                // Mindestpersonal auffüllen
                Object.entries(m.staff || {}).forEach(([who, average]) => {
                    const [name, types, fillers] = STAFF[who];
                    const goal = Math.ceil(average * STAFF_FACTOR);
                    const crew = () => sum(v => types.includes(v.type) ? CREW[v.type] || 0 : 0);
                    for (const t of fillers) for (const v of pool) { if (v.type !== t) continue; if (crew() >= goal) break; take(v); }
                    if (crew() < goal) missing.push({ text: `${goal - crew()} ${name}`, optional: true, load: true });
                });

                // Betreuung und Verpflegung, ganz zum Schluss: Erst jetzt steht fest, wie viele Einsatzkräfte kommen
                if (m.care || m.careStaff) {
                    const staff = m.careStaff ? sum(v => isCare(v) ? 0 : CREW[v.type] || 0) : 0;
                    const helpers = types => sum(v => types.includes(v.type) ? CARE.helpers[v.type] || 0 : 0);
                    const grab = (types, open) => { for (const v of pool) { if (!types.includes(v.type)) continue; if (open() <= 0) break; take(v); } };
                    const kitchens = () => Math.ceil((m.care + staff) / CARE.perKitchen) - sum(v => Number(KITCHEN.includes(v.type)));
                    const affected = Math.ceil(m.care / CARE.perHelperAffected);
                    const forAffected = () => affected - helpers(CARE_SEG);
                    // Für Einsatzkräfte zählen die Verpflegungsdienste und alle Betreuer, die bei den Betroffenen übrig sind
                    const others = Object.keys(CARE.helpers).map(Number).filter(x => !CARE_SEG.includes(x));
                    const forStaff = () => Math.ceil(staff / CARE.perHelperStaff) - helpers(others) - Math.max(0, -forAffected());
                    // Reserve nur bei Betroffenen oder wenn GW-Bt / Bt-Kombi ohnehin fahren
                    const uses = type => m.care > 0 || sum(v => Number(v.type === type)) > 0;
                    grab(KITCHEN, kitchens);
                    const spareBt = () => uses(130) ? kitchens() + CARE.spare.gwBt : 0;
                    grab([130], spareBt);
                    grab([131], forAffected);
                    grab(CARE_ALL, forStaff);
                    const spareKombi = () => {                           // noch offene Bt-Kombi einschließlich Reserve
                        if (!uses(131)) return 0;
                        return Math.ceil((forAffected() + Math.max(0, Math.ceil(staff / CARE.perHelperStaff) - helpers(others))) / CARE.helpers[131]) + CARE.spare.btKombi;
                    };
                    grab([131], spareKombi);
                    // Fehlt nur die Reserve, wird es angezeigt, hält aber nicht auf
                    const reserve = [kitchens() <= 0 && spareBt() > 0 && `${spareBt()}× GW-Bt Reserve`,
                        forAffected() <= 0 && forStaff() <= 0 && spareKombi() > 0 && `${spareKombi()}× Bt-Kombi Reserve`].filter(Boolean);
                    reserve.forEach(text => missing.push({ text, optional: true, load: true }));
                    if (kitchens() > 0) missing.push({ text: `${kitchens()}× Feldküche`, optional: false, load: true });
                    const open = Math.max(0, forAffected()) + Math.max(0, forStaff());
                    if (open > 0) missing.push({ text: `${open} Betreuungshelfer`, optional: false, load: true });
                }

                // Andere haben schon alles geschickt: das nächste passende Fahrzeug, damit du dabei bist
                if (joinAnyway && !chosen.length && !missing.some(x => !x.optional)) {
                    const one = free.find(v => keys.some(k => fits(v, k) === 1));
                    if (one) take(one);
                }
                return { chosen, missing, unknown, wantMore, replaced };
            }

            // </bedarf>

            const DAY = 864e5;
            // Ersatz, wenn eine Einsatzart gar nicht in der Liste steht: die Hilfeseite dieses einen Einsatzes lesen und 24 Stunden merken.
            // Name auf der Seite (ohne "Benötigte") -> Anforderung. Unbekanntes wird in der Leiste zum Selbst-Prüfen angezeigt.
            const PAGE_NAMES = [
                [/^(lösch|feuerwehr)fahrzeuge?$/i, 'firetrucks'], [/^elw 1$/i, 'battalion_chief_vehicles'], [/^elw 2$/i, 'mobile_command_vehicles'],
                [/^(drehleitern?|dlk.*)$/i, 'platform_trucks'], [/^rüstwagen/i, 'heavy_rescue_vehicles'], [/^gw-a(temschutz)?$/i, 'mobile_air_vehicles'],
                [/^gw-öl$/i, 'gwoil'], [/^gw-mess(technik)?$/i, 'gwmess'], [/^gw-gefahrgut$/i, 'hazmat_vehicles'], [/^dekon-p$/i, 'hazmat_dekon'],
                [/^gw-höhenrettung$/i, 'height_rescue_units'], [/^(schlauchwagen|gw-l2)/i, 'water_tankers'], [/^(fwk|feuerwehrkr[aä]ne?)$/i, 'fwk'],
                [/^(funkstreifenwagen|fustw)$/i, 'police_cars'], [/^zivilstreifenwagen$/i, 'civil_patrolcar'], [/^fustw \(?dgl\)?$/i, 'police_service_group_leader'],
                [/^grukw$/i, 'grukw'], [/^lebefkw$/i, 'lebefkw'], [/^gefkw$/i, 'gefkw'], [/^wasserwerfer$/i, 'wasserwerfer'], [/^polizeihubschrauber$/i, 'police_helicopters'],
                [/^(rtw|rettungswagen)$/i, 'ambulances'], [/^gw-san$/i, 'gw_san'], [/^gkw$/i, 'thw_gkw'], [/^mtw-tz$/i, 'thw_mtwtz'], [/^mzgw \(fgr n\)$/i, 'thw_mzkw'],
                [/^nea ?50$/i, 'energy_supply'], [/^nea ?200$/i, 'energy_supply_2'], [/^boote?$/i, 'boats'], [/^gw-taucher$/i, 'diver_units'],
            ];
            function parsePage(html) {
                const m = { r: {}, name: '', e: [], staff: {}, edu: {}, pump: 0, care: 0, careStaff: false, p: 0, nef: 0, g: 0, ch: {}, f: [] };
                const doc = new DOMParser().parseFromString(html, 'text/html');
                m.name = (doc.querySelector('h1')?.textContent || '').trim();
                doc.querySelectorAll('table tr').forEach(row => {
                    const [a, b] = [...row.querySelectorAll('td')].map(x => x.textContent.replace(/\s+/g, ' ').trim());
                    const n = /^[\d.]+$/.test(b || '') ? Number(b.replace(/\./g, '')) : 0;
                    if (!a || !n) return;
                    const need = a.match(/^Benötigte[rsn]? (.+)$/i);
                    if (need) { const hit = PAGE_NAMES.find(([rx]) => rx.test(need[1])); m.r[hit ? hit[1] : need[1]] = n; }
                    else if (/^Maximale Patientenanzahl/i.test(a)) m.p = n;
                    else if (/^NEF Anforderungswahrscheinlichkeit/i.test(a)) { m.nef = n; m.ch.nef = n; }
                    else if (/^RTH Anforderungswahrscheinlichkeit/i.test(a)) m.ch.helicopter = n;
                    else if (/^Max.*Gefangene/i.test(a)) m.g = n;
                    else if (/^Wasser abzupumpen/i.test(a)) m.pump = n;
                });
                return Object.keys(m.r).length || m.p ? m : null;          // nichts Brauchbares gefunden: dann lieber die AAO
            }
            async function loadPage(href, key) {
                const pages = Object.fromEntries(Object.entries(ctx.get('hilfeseiten', {})).filter(([, x]) => Date.now() - x.t < DAY));
                if (pages[key]) return pages[key].m;
                try {
                    pages[key] = { t: Date.now(), m: parsePage(await ctx.http.text(href)) };
                    ctx.set('hilfeseiten', pages);
                    return pages[key].m;
                } catch (e) { ctx.log('Hilfeseite nicht lesbar:', e); return null; }
            }
            // Eigene Fahrzeugtypen: Bestand der letzten 24 Stunden, dazu alles, was in Einsatzfenstern zu sehen war
            function readOwned() {
                const mine = ctx.get('typen', null);
                let box = {};
                try { box = JSON.parse(localStorage.getItem('lsstb.fahrzeug-abgleich.ownTypes') || '{}') || {}; } catch (e) { /* egal */ }
                const full = mine?.full || Object.keys(box.map || {}).length > 0;       // ohne kompletten Bestand lieber "unbekannt"
                owned = full ? new Set([...(mine?.list || []), ...Object.values(box.map || {}).map(String)]) : null;
            }
            function rememberTypes(list) {
                const mine = ctx.get('typen', null) || { t: 0, full: false, list: [] };
                const fresh = list.filter(x => !mine.list.includes(x));
                if (fresh.length) { ctx.set('typen', { ...mine, list: [...mine.list, ...fresh] }); readOwned(); }
            }
            // Bestand einmal am Tag im Spiel-Tab lesen (gemeinsamer Bestand der Toolbox). Gemerkt werden nur die Typ-Nummern.
            async function loadOwned(force = false) {
                const mine = ctx.get('typen', null);
                if (!force && mine?.full && Date.now() - mine.t < DAY && ctx.get('pferde', null)) return;
                try {
                    const all = await ctx.api.allVehicles({ maxAge: 10 * 60000, force });
                    if (!all.length) return;
                    const types = new Set((mine?.list || []).filter(x => x.startsWith('g:')));
                    all.forEach(v => types.add(String(v.vehicle_type)));
                    ctx.set('typen', { t: Date.now(), full: true, list: [...types] });
                    // Fahrzeuge der Reiterstaffel: [Nummer, Wache]
                    ctx.set('pferde', all.filter(v => HORSE_TYPES.includes(Number(v.vehicle_type)) && v.building_id).map(v => [v.id, v.building_id]));
                    ctx.set('typenFehler', '');
                } catch (e) { ctx.warn('Fahrzeugbestand nicht geladen:', e); ctx.set('typenFehler', String(e?.message || e).slice(0, 80)); }
            }

            // Reiter einlesen: Personalliste jeder Wache mit Pferdetransportern, einmal am Tag, nacheinander und mit Pause.
            // Gezählt wird, wer die Ausbildung hat UND einem Fahrzeug fest zugewiesen ist. Gemerkt wird nach jeder Wache,
            // ein Neuladen der Seite macht also dort weiter, wo es aufgehört hat.
            function parseRiders(html) {
                const v = {};
                let loose = 0;                                           // ausgebildet, aber keinem Fahrzeug zugewiesen
                const doc = new DOMParser().parseFromString(html, 'text/html');
                const table = doc.querySelector('#personal_table');
                if (!table) throw new Error('Personalliste nicht gefunden');
                table.querySelectorAll('tbody tr').forEach(row => {
                    let keys = [];
                    try { keys = JSON.parse(row.getAttribute('data-filterable-by') || '[]'); } catch (e) { /* egal */ }
                    if (!Array.isArray(keys) || !keys.includes('police_horse')) return;
                    const link = [...row.querySelectorAll('a[href*="/vehicles/"]')].map(a => a.getAttribute('href').match(/\/vehicles\/(\d+)\/?$/)).find(Boolean);
                    if (link) v[link[1]] = (v[link[1]] || 0) + 1; else loose++;
                });
                return { v, loose };
            }
            const useRiders = () => { riderMap = Object.assign({}, ...Object.values(ctx.get('reiterAuto', {})).map(w => w.v)); };
            async function loadRidersNow(force, onStep) {
                const stations = [...new Set((ctx.get('pferde', null) || []).map(x => String(x[1])))];
                const old = ctx.get('reiterAuto', {});
                const data = Object.fromEntries(stations.filter(b => old[b]).map(b => [b, old[b]]));       // verkaufte Wachen vergessen
                const todo = stations.filter(b => force || !data[b] || Date.now() - data[b].t > DAY);
                let failed = 0;
                for (const [i, b] of todo.entries()) {
                    onStep?.(i + 1, todo.length);
                    if (i) await new Promise(done => setTimeout(done, 500));
                    try {
                        data[b] = { t: Date.now(), ...parseRiders(await ctx.http.text('/buildings/' + b + '/personals')) };
                        ctx.set('reiterAuto', data);
                    } catch (e) {
                        ctx.log('Personal der Wache nicht lesbar:', b, e);
                        if (++failed >= 3) break;                        // Spiel antwortet nicht: später noch einmal
                    }
                }
                useRiders();
                return { stations: stations.length, failed, loose: Object.values(data).reduce((n, w) => n + (w.loose || 0), 0) };
            }
            // Immer nur ein Tab liest ein
            const loadRiders = (force = false, onStep = null) => navigator.locks
                ? navigator.locks.request('lsstb-reiter', () => loadRidersNow(force, onStep)) : loadRidersNow(force, onStep);

            // <variante>
            // Eintrag zum Einsatz suchen. Gibt es genau diese Variante nicht, wird die ähnlichste genommen, im Zweifel die größere.
            function findMission(list, base, overlay, extra) {
                const id = (o, x) => base + (o ? '-' + o : '') + (x ? '/' + x : '');
                const exact = list[id(overlay, extra)];
                if (exact) return { m: exact, near: false };
                const letters = x => [...(x || '')].sort().join('');
                const all = Object.keys(list).filter(k => k === base || k.startsWith(base + '-') || k.startsWith(base + '/'))
                    .map(k => ({ k, o: (k.match(/-([^/]+)/) || [])[1] || '', x: k.includes('/') ? k.slice(k.indexOf('/') + 1) : '' }));
                const same = all.find(v => v.o === overlay && letters(v.x) === letters(extra));       // nur andere Reihenfolge
                if (same) return { m: list[same.k], near: false };
                const score = v => {
                    const common = [...v.x].filter(c => (extra || '').includes(c)).length;
                    return (v.o === overlay ? 1000 : 0) + common * 10 - ((extra || '').length - common) * 5 - (v.x.length - common)
                        - Object.keys(list[v.k].r).filter(k => !owns(k)).length * 50;       // keine Variante mit Fahrzeugen, die es nicht gibt
                };
                all.sort((p, q) => score(q) - score(p));
                return all.length ? { m: list[all[0].k], near: true } : null;
            }
            // </variante>

            const mission = location.pathname.match(/^\/missions\/(\d+)/);
            if (mission) missionWindow(mission[1]); else mainWindow();

            // ==============================================================
            // TEIL 3: HAUPTFENSTER
            // ==============================================================
            function mainWindow() {
                // Deine eigenen Einsätze, die du freigegeben hast (Klasse "panel-success") und bei denen du noch nicht dabei bist.
                // Alles aus den Verbandslisten wird übersprungen: Seine Freigaben schließt jeder selbst.
                // Die Filter-Knöpfe des Spiels spielen keine Rolle, auch gerade ausgeblendete Einsätze zählen mit.
                function ownShared() {
                    return $$('.missionSideBarEntry')
                        .filter(el => !el.closest('[id^="mission_list"][id*="alliance"]'))
                        .map(ctx.game.missionId)
                        .filter(id => id && isOpen(id, document) &&
                            document.getElementById('mission_panel_' + id)?.classList.contains('panel-success'));
                }
                // Liste für den Durchgang: höchste Credits zuerst, dazu die Einsatzart (mit Variante) je Einsatz
                function newQueue(ids) {
                    const list = [...new Set(ids)].map(id => {
                        const el = document.getElementById('mission_' + id);
                        return { id, type: ctx.game.missionKeys(el)?.full || '', credits: ctx.game.credits(el) ?? -1 };
                    }).sort((a, b) => b.credits - a.credits);
                    return { ids: list.map(x => x.id), types: Object.fromEntries(list.map(x => [x.id, x.type])), done: [], later: [], round: 1, t: Date.now() };
                }

                ctx.addStyle(`
                    #lsstb-sa-start { margin-left: 4px; touch-action: manipulation; }
                    #lsstb-sa-start.sa-float { position: fixed; right: 12px; z-index: 1020; margin: 0; min-height: 48px;
                        padding: 12px 18px; border-radius: 24px; font-size: 16px; line-height: 24px; font-weight: bold;
                        box-shadow: 0 2px 8px rgba(0,0,0,.45); }
                    #lsstb-sa-start.sa-float.sa-empty { display: none; }
                `);
                const btn = h('a', { href: '#', id: 'lsstb-sa-start', title: 'Deine freigegebenen Einsätze ohne eigene Beteiligung nacheinander öffnen' });
                ctx.onCleanup(() => btn.remove());

                // PC: Knopf in der Filterleiste der Einsatzliste.
                // Handy: Dort gibt es eine eigene Fußleiste und die Liste ist oft ausgeblendet, deshalb schwebt der Knopf darüber.
                function place() {
                    const filters = $('.mission-participation-filters');
                    const footer = document.getElementById('navbar-mobile-footer');
                    const footerH = footer && footer.getClientRects().length ? footer.offsetHeight : 0;
                    const float = footerH > 0 || !filters;
                    const home = float ? document.body : filters;
                    if (btn.parentElement !== home) home.append(btn);
                    btn.className = 'btn btn-primary ' + (float ? 'sa-float' : 'btn-xs');
                    btn.style.bottom = float ? `calc(${footerH + 12}px + env(safe-area-inset-bottom, 0px))` : '';
                }
                // Anzahl auffrischen (liest nur die Liste auf der Seite, keine Abfrage ans Spiel)
                function refresh() {
                    const ids = ownShared();
                    place();
                    btn.textContent = `⚡ Schnellanfahrt (${ids.length})`;
                    btn.classList.toggle('sa-empty', !ids.length);
                    return ids;
                }
                refresh();
                const later = setTimeout(() => loadOwned().then(() => loadRiders()), 4000);               // in Ruhe, wenn das Spiel fertig geladen ist
                ctx.onCleanup(() => clearTimeout(later));
                ctx.interval(() => { if (!document.hidden) refresh(); }, 10000);
                ctx.on(window, 'resize', place);

                ctx.on(btn, 'click', e => {
                    e.preventDefault();
                    if (!e.isTrusted) return;                            // nur echte Klicks
                    const ids = refresh();
                    if (!ids.length) { alert('Keine eigenen freigegebenen Einsätze gefunden, bei denen du noch nicht dabei bist.'); return; }
                    const queue = newQueue(ids);
                    ctx.set('queue', queue);
                    const url = '/missions/' + queue.ids[0];
                    const tab = window.open(url, TAB_NAME);
                    if (tab) tab.focus(); else location.href = url;      // Tab vom Browser blockiert: hier öffnen
                });
            }

            // ==============================================================
            // TEIL 4: EINSATZFENSTER
            // ==============================================================
            function missionWindow(id) {
                // ---------- Liste der Einsätze ----------
                // queue bleibt null, wenn dieser Einsatz nicht zu einer frischen Liste gehört
                const queue = (() => {
                    const q = ctx.get('queue', null);
                    return q && Array.isArray(q.done) && q.ids.includes(id) && Date.now() - q.t < QUEUE_HOURS * 36e5
                        ? { types: {}, later: [], round: 1, ...q } : null;           // Liste aus einer älteren Version ergänzen
                })();
                const waiting = x => !queue.done.includes(x) && isOpen(x);
                // Alles, was in diesem Durchgang nach diesem Einsatz noch kommt
                const ahead = () => queue.ids.slice(queue.ids.indexOf(id) + 1).filter(x => !queue.later.includes(x) && waiting(x));
                // Nächster Einsatz. Ist der Durchgang zu Ende, kommen die zurückgestellten wieder dran.
                const nextId = () => ahead()[0] || queue.later.find(waiting) || null;
                function markDone() {
                    if (!queue || queue.done.includes(id)) return;
                    queue.done.push(id);
                    ctx.set('queue', queue);
                }
                // Diesen Einsatz ans Ende stellen, auf Wunsch mit allen noch offenen derselben Art. Ergebnis: Zahl der weiteren Einsätze
                function postpone(wholeType) {
                    const type = queue.types[id];
                    const same = wholeType && type ? ahead().filter(x => queue.types[x] === type) : [];
                    queue.later = [...queue.later.filter(x => x !== id), id, ...same];
                    ctx.set('queue', queue);
                    return same.length;
                }
                // Vor dem Wechsel zu next: Beginnt damit ein neuer Durchgang, rücken die zurückgestellten Einsätze ans Ende der Liste
                function enter(next, msg = '') {
                    if (queue.later.includes(next)) {
                        queue.ids = [...queue.ids.filter(x => !queue.later.includes(x)), ...queue.later];
                        queue.from = queue.ids.length - queue.later.length;          // hier beginnt der neue Durchgang
                        queue.later = [];
                        queue.round++;
                    }
                    queue.msg = { id: next, text: msg };
                    ctx.set('queue', queue);
                }

                const alarmBtn = document.getElementById('mission_alarm_btn');
                const info = document.getElementById('mission_general_info');
                const canAlarm = !!(alarmBtn && info);
                if (!canAlarm && !queue) return;                         // normaler Besuch, hier gibt es nichts zu tun

                // ---------- Welcher Einsatz ist das? ----------
                const attr = name => {
                    const v = info?.getAttribute(name);
                    return v && v !== 'null' && v !== 'undefined' ? v : '';
                };
                const title = attr('data-mission-title');
                // Einsatzart aus dem Link zur Einsatzhilfe, Varianten (z. B. Brandmeldeanlage) werden getrennt gemerkt
                const helpId = ($('#mission_help')?.getAttribute('href') || '').match(/\/einsaetze\/(\d+)/);
                const typeKey = helpId ? [helpId[1], attr('data-overlay-index'), attr('data-additive-overlays')].join('|') : 'name:' + norm(title);

                // Variante des Einsatzes, aus der Seite oder aus dem Link zur Einsatzhilfe
                const helpParams = new URLSearchParams(($('#mission_help')?.getAttribute('href') || '').split('?')[1] || '');
                const overlay = attr('data-overlay-index') || helpParams.get('overlay_index') || '';
                const extraOverlays = attr('data-additive-overlays') || helpParams.get('additive_overlays') || '';

                // ---------- AAOs ----------
                // Name ohne Verfügbarkeits-Zeichen und Zähler. Wird nur bei Bedarf gelesen, das spart Zeit bei vielen AAOs.
                function toAao(el) {
                    const c = el.cloneNode(true);
                    c.querySelectorAll('.label, .aao_timer, [class*="counter"]').forEach(x => x.remove());
                    return { el, id: el.getAttribute('aao_id'), name: c.textContent.replace(/\s+/g, ' ').trim() };
                }
                let nameList = null;
                const allAaos = () => nameList || (nameList = $$('.aao[aao_id]').map(toAao).map(a => ({ ...a, n: norm(a.name) })));
                const byName = name => { const n = norm(name); return n ? allAaos().filter(a => a.n === n) : []; };

                // Passende AAO suchen: 1. gemerkte Zuordnung, 2. gleicher Name, 3. abgekürzter Name (nur als Vorschlag)
                // options = mehrere mögliche AAOs, aus denen du mit 1, 2 oder 3 wählst
                function findAaos() {
                    const mem = ctx.get('map', {})[typeKey];
                    if (mem) {
                        // erst über die Nummer suchen, sonst über den Namen (falls die AAO neu angelegt wurde)
                        const hit = mem.map(m => {
                            const el = document.getElementById('aao_' + m.id);
                            return el?.matches('.aao[aao_id]') ? toAao(el) : byName(m.name)[0];
                        });
                        return hit.every(Boolean) ? { list: hit, how: 'gemerkt', options: [] } : { list: [], how: 'weg', options: rank(allAaos(), title).top };
                    }
                    const same = byName(title);
                    if (same.length === 1) return { list: same, how: 'gleicher Name', options: [] };
                    if (same.length > 1) return { list: [], how: '', options: same.slice(0, 3) };
                    const { sure, top } = rank(allAaos(), title);
                    return sure ? { list: [top[0]], how: 'Vorschlag', options: [] } : { list: [], how: '', options: top };
                }

                // ---------- Zustand ----------
                let found = canAlarm ? findAaos() : { list: [], how: '', options: [] };
                let method = ctx.get('methode', 'bedarf');      // 'bedarf' oder 'aao'
                let spreadMode = ctx.get('ausbreitung2', 'immer');  // 'immer', 'klug' oder 'aus'
                let rawNeeds = null, missionList = null;          // Einsatz ohne Ausbreitung und die ganze Einsatzliste
                let near = false;           // true = genaue Variante fehlt in der Einsatzliste, ähnlichste genommen
                let needs = null;           // Anforderungen dieses Einsatzes, null = noch nicht geladen oder unbekannt
                let source = '-';           // woher der Bedarf kommt: 'Liste' oder 'Hilfeseite'
                let listState = 'lädt';     // Einsatzliste: 'lädt', 'da' oder 'fehlt'
                const byNeed = () => method === 'bedarf' && listState !== 'fehlt';
                let chosenAt = 0;           // Zeitpunkt von "AAO wählen", 0 = noch nicht gewählt
                let incomplete = false;     // laut Spiel sind nicht alle Fahrzeuge der AAO frei
                let lacking = '';           // was beim Durchgehen der Liste Nötiges fehlt: F stellt den Einsatz dann zurück
                let lackingAt = 0;          // seit wann (Schutz vor Doppeltipp)
                let busy = false;           // Alarmierung oder Seitenwechsel läuft
                let stopped = false;        // Modul wurde ausgeschaltet
                let loading = false;        // Fahrzeuge werden gerade nachgeladen
                let own = [];               // AAOs, die du selbst angeklickt hast (zum Merken)
                let note = '';
                // Erledigt: hier schon alarmiert oder nichts mehr zu alarmieren. Verhindert doppeltes Ausrücken.
                // Hast du die Fahrzeuge wieder abgezogen, gilt der Einsatz wieder als offen.
                function ownVehicleThere() {
                    const rows = $$('#mission_vehicle_driving tbody tr, #mission_vehicle_at_mission tbody tr').filter(x => x.querySelector('[vehicle_type_id]'));
                    if (!rows.length) return false;
                    if (rows.some(x => x.querySelector('a[href*="backalarm"]'))) return true;        // Rückalarm geht nur bei eigenen
                    const me = window.user_id || startTab()?.user_id;
                    const owner = x => (x.querySelector('a[href^="/profile/"]')?.getAttribute('href').match(/\d+/) || [])[0];
                    if (me && rows.every(owner)) return rows.some(x => owner(x) === String(me));
                    return true;                                         // nicht erkennbar: lieber nicht doppelt schicken
                }
                function reopen() {
                    queue.done = queue.done.filter(x => x !== id);
                    ctx.set('queue', queue);
                }
                if (canAlarm && queue?.done.includes(id) && !ownVehicleThere()) reopen();
                let finished = !canAlarm || !!queue?.done.includes(id);
                // Nach dem Nachladen stehen manche Fahrzeuge doppelt in der Liste. Gezählt wird deshalb nach Fahrzeugnummer.
                const uniqueBoxes = list => [...new Map(list.map(b => [b.value, b])).values()];
                const tickedBoxes = () => uniqueBoxes($$('.vehicle_checkbox:checked'));
                const checked = () => tickedBoxes().length;
                const isReady = n => n > 0 && (chosenAt > 0 || own.length > 0 || (!byNeed() && !found.list.length));

                // ---------- Leiste ----------
                ctx.addStyle(`
                    #lsstb-sa { position: fixed; left: 0; right: 0; bottom: 0; z-index: 1040; display: flex; flex-wrap: wrap;
                        gap: 8px; align-items: center; padding: 8px 12px; background: #20262d; color: #f2f4f6;
                        border-top: 2px solid #3f8fd2; font-size: 14px; }
                    #lsstb-sa .sa-text { flex: 1 1 240px; min-width: 0; line-height: 1.35; overflow-wrap: anywhere; }
                    #lsstb-sa .sa-options { display: flex; flex-wrap: wrap; gap: 6px; margin: 4px 0; }
                    #lsstb-sa .sa-options button { min-height: 34px; padding: 4px 10px; background: #1f6fb2; }
                    #lsstb-sa .sa-note { color: #ffc46b; }
                    #lsstb-sa .sa-small { font-size: 12px; color: #b8c1ca; }
                    #lsstb-sa button { min-height: 44px; padding: 6px 14px; border: 0; border-radius: 5px; font-size: 14px;
                        font-weight: bold; background: #46515d; color: #fff; touch-action: manipulation; }
                    #lsstb-sa button.sa-go { background: #1f6fb2; min-width: 210px; }
                    #lsstb-sa button.sa-alarm { background: #2f7d32; }
                    #lsstb-sa button.sa-warn { background: #a85400; }
                    #lsstb-sa button:disabled { opacity: .5; }
                    #lsstb-sa button[hidden] { display: none; }
                    /* Handy: Text oben, großer Hauptknopf in Daumennähe ganz unten */
                    @media (max-width: 767px) {
                        #lsstb-sa { padding: 8px 10px; }
                        #lsstb-sa .sa-text { flex-basis: 100%; }
                        #lsstb-sa button { flex: 1 1 0; }
                        #lsstb-sa button.sa-go { order: 9; flex-basis: 100%; min-height: 56px; font-size: 17px; }
                    }
                    /* Ohne Tastatur keine Tasten-Hinweise */
                    @media (hover: none) and (pointer: coarse) { #lsstb-sa .sa-key { display: none; } }
                `);
                const label = (el, txt, key) => el.replaceChildren(txt, h('span', { className: 'sa-key' }, ` (${key})`));
                const text = h('div', { className: 'sa-text' });
                const go = h('button', { type: 'button', className: 'sa-go' });
                const skip = h('button', { type: 'button' });
                const change = h('button', { type: 'button', title: 'Gemerkte AAO für diese Einsatzart löschen' }, 'AAO ändern');
                const swap = h('button', { type: 'button', title: 'Zwischen Einsatzbedarf und AAO umschalten' });
                const spreadBtn = h('button', { type: 'button', title: 'Fahrzeuge für mögliche Ausbreitungen mitschicken: immer, klug oder aus' });
                const waterBtn = h('button', { type: 'button', title: 'Eigene Fahrzeuge mit Wasserrettungs-Ausbildung eintragen (bleibt bei Updates erhalten)' }, 'Wasserretter');
                const riderBtn = h('button', { type: 'button', title: 'Liest neu ein, wie viele Leute mit Reiterstaffel-Ausbildung deinen Fahrzeugen zugewiesen sind (sonst einmal am Tag von allein)' }, 'Reiter einlesen');
                const report = h('button', { type: 'button', title: 'Kopiert alle Angaben zu diesem Einsatz, um einen Fehler zu melden' }, 'Bericht');
                const again = h('button', { type: 'button', title: 'Einsatz noch einmal mit der Schnellanfahrt bearbeiten' }, 'Nochmal alarmieren');
                const home = h('button', { type: 'button', hidden: true }, startTab() ? 'Tab schließen' : 'Zur Einsatzliste');
                const bar = h('div', { id: 'lsstb-sa' }, text, go, skip, change, swap, spreadBtn, waterBtn, riderBtn, report, again, home);
                document.body.append(bar);
                const oldPad = document.body.style.paddingBottom;
                // busy bricht eine laufende Auswahl ab, falls das Modul mittendrin ausgeschaltet wird
                ctx.onCleanup(() => { stopped = busy = true; bar.remove(); document.body.style.paddingBottom = oldPad; });

                // Leiste über die Knopfleiste des Spiels setzen und unten Platz lassen, damit nichts verdeckt wird
                function place() {
                    const nav = $$('.navbar-fixed-bottom').find(n => n.getClientRects().length);
                    const navH = nav ? nav.offsetHeight : 0;
                    bar.style.bottom = navH + 'px';
                    bar.style.paddingBottom = navH ? '' : 'calc(8px + env(safe-area-inset-bottom, 0px))';
                    document.body.style.paddingBottom = (navH + bar.offsetHeight + 10) + 'px';
                }

                function headline() {
                    if (finished) return [canAlarm ? 'Hier hast du schon alarmiert.' : 'Hier gibt es nichts mehr zu alarmieren.'];
                    if (byNeed()) {
                        if (!needs) return ['Lade die Einsatzanforderungen …'];
                        const { need, water, foam, speed, extra } = needList(needs, patientsNow());
                        const parts = Object.entries(need).map(([k, n]) => `${n}× ${NEED[k][0]}`);
                        if (water) parts.push(`${water} l Wasser`);
                        if (waterRescuers(needs, need.boats)) parts.push(`${waterRescuers(needs, need.boats)} Wasserretter`);
                        if (ridersNeeded(needs)) parts.push(`${ridersNeeded(needs)} Reiter`);
                        if (speed) parts.push(`${speed} l/min Pumpenleistung`);
                        if (extra) parts.push(`${extra} HLF extra zum Abpumpen`);
                        Object.entries(needs.staff || {}).forEach(([w, n]) => { if (STAFF_FACTOR) parts.push(`${Math.ceil(n * STAFF_FACTOR)} ${STAFF[w][0]}`); });
                        Object.entries(needs.edu || {}).filter(([k]) => !IS_WATER_EDU.test(k) && !IS_RIDER_EDU.test(k)).forEach(([k, n]) => parts.push(`${n}× Ausbildung ${k} (bitte selbst prüfen)`));
                        if (needs.care) parts.push(`Betreuung für bis zu ${needs.care} Betroffene`);
                        if (needs.careStaff) parts.push('Verpflegung der Einsatzkräfte');
                        if (foam) parts.push(`${foam} l Sonderlöschmittel`);
                        return [h('b', {}, near ? 'Bedarf (ähnliche Variante, bitte prüfen): ' : 'Bedarf: '), parts.join(', ') || 'keine Fahrzeuge angegeben'];
                    }
                    const guess = found.how === 'Vorschlag';
                    if (found.list.length && !(guess && own.length && !chosenAt)) {
                        return [h('b', {}, found.list.map(a => a.name).join(' + ')), guess ? ` (Vorschlag für „${title}“, bitte prüfen)` : ` (${found.how})`];
                    }
                    if (own.length) return [h('b', {}, own.map(a => a.name).join(' + ')), ' wird beim Alarmieren gemerkt'];
                    if (found.options.length) return [`Welche AAO passt zu „${title}“? Einmal wählen, dann ist sie gemerkt.`];
                    if (found.how === 'weg') return ['Die gemerkte AAO gibt es nicht mehr. Bitte neu anklicken.'];
                    return [`Noch keine AAO für „${title}“ bekannt. Klick sie einmal an, dann wird sie gemerkt.`];
                }

                function draw() {
                    if (stopped) return;
                    const n = checked();
                    const ready = isReady(n);
                    const last = !!queue && !nextId();
                    const tows = byNeed() && !finished ? autoTows().length : 0;
                    const info2 = finished ? [] : [`${n} Fahrzeuge gewählt${tows ? ` + ${tows} Zugfahrzeuge automatisch` : ''}`, loadBtn() ? 'Fahrzeuganzeige begrenzt' : 'alle Fahrzeuge geladen'];
                    if (queue) {
                        const from = queue.ids.indexOf(id) >= (queue.from || 0) ? queue.from || 0 : 0;
                        info2.push(`${queue.round > 1 ? `Durchgang ${queue.round}: ` : ''}Einsatz ${queue.ids.indexOf(id) + 1 - from} von ${queue.ids.length - from}`,
                            `${queue.done.length} alarmiert, ${queue.later.length} zurückgestellt`);
                    }
                    text.replaceChildren(h('div', {}, ...headline()));
                    if (!finished && byNeed() && needs?.spread) {
                        const { all, used } = needs.spread;
                        const rest = all.filter(x => !used.includes(x));
                        const short = l => l.slice(0, 5).join(', ') + (l.length > 5 ? ` und ${l.length - 5} weitere` : '');
                        text.append(h('div', { className: 'sa-small' }, 'Ausbreitung: ' + [used.length && `eingeplant ${short(used)}`,
                            rest.length && `möglich ${short(rest)}`].filter(Boolean).join(' · ')));
                    }
                    if (!finished && !byNeed() && !own.length && found.options.length) {
                        text.append(h('div', { className: 'sa-options' }, ...found.options.map((a, i) => {
                            const b = h('button', { type: 'button', disabled: busy || loading, onclick: e => { if (e.isTrusted) pick(i); } });
                            label(b, a.name, i + 1);
                            return b;
                        })));
                    }
                    if (last && finished) text.append(h('div', { className: 'sa-note' }, 'Fertig, das war der letzte Einsatz deiner Liste.'));
                    else if (note) text.append(h('div', { className: 'sa-note' }, note));
                    if (queue?.msg?.id === id && queue.msg.text && !finished && !lacking) text.append(h('div', { className: 'sa-small' }, queue.msg.text));
                    text.append(h('div', { className: 'sa-small' }, info2.join(' · ')));

                    const K = KEY_GO.toUpperCase();
                    go.hidden = finished;
                    go.className = 'sa-go' + (ready ? (incomplete ? ' sa-warn' : ' sa-alarm') : '');
                    go.disabled = busy || loading || (!ready && !(byNeed() ? needs : found.list.length));
                    if (busy) go.textContent = 'Moment …';
                    else if (loading) go.textContent = 'Lädt Fahrzeuge …';
                    else if (!ready) label(go, byNeed() ? 'Fahrzeuge wählen' : 'AAO wählen', K);
                    else if (incomplete) label(go, 'Trotzdem alarmieren', 'nur Klick');
                    else label(go, last ? 'Alarmieren' : 'Alarmieren + weiter', K);
                    if (lacking && !finished) label(skip, last ? 'Noch einmal suchen' : 'Zurückstellen + weiter', K);
                    else label(skip, finished ? 'Weiter' : queue ? 'Ans Ende stellen' : 'Überspringen', KEY_SKIP.toUpperCase());
                    skip.hidden = last && !(lacking && !finished);
                    skip.disabled = busy;
                    change.disabled = swap.disabled = busy || loading;
                    label(swap, byNeed() ? 'Methode: Bedarf' : method === 'bedarf' ? 'Bedarf neu laden' : 'Methode: AAO', KEY_METHOD.toUpperCase());
                    swap.hidden = finished;
                    label(spreadBtn, 'Ausbreitung: ' + spreadMode, KEY_EXPAND.toUpperCase());
                    spreadBtn.hidden = finished || !byNeed() || !needs?.spread;
                    spreadBtn.disabled = busy || loading;
                    waterBtn.hidden = finished || !byNeed() || !needs || !waterRescuers(needs, needList(needs, patientsNow()).need.boats);
                    waterBtn.disabled = busy || loading;
                    riderBtn.hidden = finished || !byNeed() || !needs || !ridersNeeded(needs);
                    riderBtn.disabled = busy || loading;
                    again.hidden = !finished || !canAlarm;
                    change.hidden = finished || byNeed() || found.how !== 'gemerkt' && found.how !== 'weg' && !found.list.length;
                    home.hidden = !((last && finished || queue?.round > 1) && window.top === window);   // nur wenn der Einsatz als ganze Seite offen ist
                    place();
                }
                // Viele Änderungen auf einmal (eine AAO hakt oft Dutzende Fahrzeuge an) nur einmal zeichnen
                let planned = false;
                function drawSoon() {
                    if (planned) return;
                    planned = true;
                    setTimeout(() => { planned = false; draw(); }, 50);
                }

                // ---------- Aktionen (immer nur nach Taste oder Klick) ----------
                const sleep = ms => new Promise(done => setTimeout(done, ms));
                // Knopf im Banner "Fahrzeuganzeige begrenzt! Mehr Fahrzeuge laden!". Gibt es ihn nicht, sind alle Fahrzeuge da.
                // Zuerst über den festen Namen im Spiel, sonst über den Text.
                function loadBtn() {
                    const usable = b => b.getClientRects().length > 0 && !b.closest('#lsstb-sa');
                    return $$('.missing_vehicles_load').find(usable) ||
                        $$('a, button').find(b => /fahrzeuge\s+(nach)?laden/i.test(b.textContent) && usable(b)) ||
                        $$('.alert a, .alert button').find(b => /fahrzeug-?\s?anzeige\s+(ist\s+)?begrenzt/i.test(b.closest('.alert').textContent) && !b.matches('.close') && usable(b));
                }
                const boxes = () => document.querySelectorAll('.vehicle_checkbox').length;

                // ---------- Bedarf berechnen ----------
                const patientsNow = () => document.querySelectorAll('.mission_patient').length;
                prisonersNow = () => Number(($('#h2_prisoners')?.textContent.match(/\d+/) || [])[0]) || 0;
                // Patienten, bei denen "Wir benötigen ... RTH" steht. RTH vor Ort sind mit anderen beschäftigt und kommen deshalb obendrauf.
                rthCalled = () => {
                    const open = $$('.mission_patient').filter(x => /benötig[\s\S]{0,80}?\bRTH\b/i.test(x.textContent)).length;
                    return open && open + $$('#mission_vehicle_at_mission tbody tr').filter(x => /^(31|157)$/.test(x.querySelector('[vehicle_type_id]')?.getAttribute('vehicle_type_id') || '')).length;
                };
                // Zugfahrzeug eines Anhängers: fest zugeordnet mit Nummer und Typ, bei "zufällig" nur der Typ, wenn er feststeht. Sonst null.
                const towOf = b => {
                    const x = b.getAttribute('tractive_vehicle_id');
                    const only = TOWED_BY[b.getAttribute('vehicle_type_id')];
                    if (/^[1-9]\d*$/.test(x || '') && b.getAttribute('tractive_random') !== '1') return { id: x, type: Number(towType(x) ?? only) };
                    return only ? { id: '', type: only } : null;
                };
                const readBox = b => ({
                    el: b, id: b.value, tow: towOf(b), type: Number(b.getAttribute('vehicle_type_id') ?? -1),
                    gear: (b.dataset.equipmentTypes || '').split(',').filter(Boolean), water: Number(b.getAttribute('wasser_amount')) || WATER[b.getAttribute('vehicle_type_id')] || 0,
                });
                // Fahrzeuge, die schon unterwegs oder vor Ort sind, auch die von anderen Spielern
                // Stehen Anhänger und Zugfahrzeug zusammen in einer Zeile, zählen beide.
                // Oft hat jedes der beiden eine eigene Zeile, in der auch das andere steht: jedes Fahrzeug nur einmal zählen (seen).
                const readRow = (row, seen) => {
                    const cells = $$('[vehicle_type_id]', row);
                    const links = [...new Set($$('a[href^="/vehicles/"]', row).map(a => a.getAttribute('href')).filter(x => /^\/vehicles\/\d+$/.test(x)))];
                    return cells.slice(0, Math.max(1, links.length)).map((c, i) => {
                        const type = Number(c.getAttribute('vehicle_type_id'));
                        const href = c.closest('a')?.getAttribute('href');
                        const key = links.includes(href) ? href : links[i];
                        if (key && seen.has(key)) return null;
                        if (key) seen.add(key);
                        return { id: (key || '').replace(/\D/g, ''), type, gear: i ? [] : $$('[data-equipment-type]', row).map(x => x.dataset.equipmentType), water: WATER[type] || 0 };
                    }).filter(Boolean);
                };
                const protocol = [];        // Ablauf für den Prüfbericht
                const tries = {};           // Fahrzeugnummer -> so oft ist der Haken nicht geblieben
                function makePlan() {
                    const all = $$('.vehicle_checkbox');
                    const taken = new Set([...tickedBoxes().map(b => b.value), ...towIds()]);
                    const seen = new Set();
                    // Nicht nehmen: Fahrzeuge in anderen Einsätzen (Reiter "occupied") und solche, die sich nicht anhaken lassen
                    const free = all.filter(b => !b.checked && !b.disabled && b.getAttribute('ignore_aao') !== '1' &&
                        !b.closest('#occupied') && (tries[b.value] || 0) < 3 && !taken.has(b.value))
                        .filter(b => !seen.has(b.value) && seen.add(b.value)).map(readBox);      // jedes Fahrzeug nur einmal
                    return plan(needs, patientsNow(), free, thereNow(), checked() === 0);
                }
                // ---------- Fest zugeordnete Zugfahrzeuge ----------
                // Hat ein Anhänger ein festes Zugfahrzeug (z. B. Anh TeSi mit GW-TeSi), schickt das Spiel es automatisch mit.
                // Es zählt deshalb als gewählt, auch wenn es nicht in der Liste steht. Bekannte Typen teilt sich das Script mit der Toolbox.
                const readJson = key => { try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (e) { return {}; } };
                let towTypes = { ...(readJson('lsstb.fahrzeug-abgleich.ownTypes').map || {}), ...ctx.api.knownVehicleTypes() };
                const towAsked = new Set();
                function towIds() {
                    const ticked = tickedBoxes();
                    const have = new Set(ticked.map(b => b.value));
                    return [...new Set(ticked.filter(b => b.getAttribute('tractive_random') !== '1')
                        .map(b => b.getAttribute('tractive_vehicle_id')).filter(x => /^[1-9]\d*$/.test(x || '') && !have.has(x)))];
                }
                const towBox = x => $(`.vehicle_checkbox[value="${x}"]`);
                const towType = x => towBox(x)?.getAttribute('vehicle_type_id') ?? towTypes[x];
                // Unbekannte Zugfahrzeuge einzeln nachschlagen, höchstens 20 je Einsatz und mit Pause
                async function lookUpTows() {
                    for (const x of towIds()) {
                        towTypes = { ...towTypes, ...ctx.api.knownVehicleTypes() };
                        if (towType(x) !== undefined || towAsked.has(x) || towAsked.size >= 20) continue;
                        towAsked.add(x);
                        try {
                            const t = await ctx.api.vehicleType(x);
                            if (t) towTypes[x] = t;
                        } catch (e) { ctx.log('Zugfahrzeug nicht abrufbar:', x, e); }
                        await sleep(350);
                    }
                }

                // Zugfahrzeuge, die das Spiel zu den angehakten Anhängern von allein mitschickt (fest zugeordnet oder zufällig mit klarem Typ)
                function autoTows(ticked = tickedBoxes().map(readBox)) {
                    const ids = new Set(ticked.map(v => v.id));
                    return ticked.map(v => v.tow).filter(t => t && (!t.id || (!ids.has(t.id) && ids.add(t.id)))).map(t => {
                        const box = t.id && towBox(t.id);
                        return box ? readBox(box) : { type: t.type, gear: [], water: WATER[t.type] || 0, id: t.id };
                    });
                }
                // Angehakt (mit Zugfahrzeugen), unterwegs und vor Ort
                function thereNow() {
                    const ticked = tickedBoxes().map(readBox);
                    const seen = new Set();
                    return [...ticked, ...autoTows(ticked),
                        ...$$('#mission_vehicle_driving tbody tr, #mission_vehicle_at_mission tbody tr').flatMap(x => readRow(x, seen))].filter(v => v.type >= 0);
                }

                // Fehlen laut Spiel Fahrzeuge für die AAO? Vorher lässt das Script das Spiel neu nachrechnen.
                function isShort(round = 0) {
                    if (byNeed()) {
                        const { missing, wantMore } = makePlan();
                        // Beim Durchgehen der Liste wird Nötiges immer neu gesucht, auch wenn es eben noch nirgends frei war
                        return missing.some(x => (queue ? x.can ?? x.load : x.load) && !x.optional) || (round < SOFT_LOADS && (wantMore || missing.some(x => x.load)));
                    }
                    found.list.forEach(a => {
                        try { window.aao_available?.(Number(a.id), false); } catch (e) { /* dann gilt die bisherige Anzeige */ }
                    });
                    return found.list.some(a => a.el.querySelector('.label-danger'));
                }
                // Macht dasselbe wie Taste N: drückt den Nachlade-Knopf des Spiels und wartet, bis die Fahrzeuge da sind.
                // Lädt das Spiel dafür die ganze Seite neu, geht es nach dem Laden bei resume() weiter.
                let leaving = false;
                ctx.on(window, 'beforeunload', () => { leaving = true; });
                async function loadMore(round) {
                    const more = loadBtn();
                    if (!more) return false;                                         // Banner inzwischen weg
                    const before = boxes();
                    ctx.set('resume', { id, round, boxes: before, method, how: found.how, aaos: found.list.map(a => a.id), t: Date.now() });
                    const began = Date.now();
                    more.click();
                    for (let i = 0; i < 800 || leaving; i++) {                           // höchstens 40 Sekunden, große Listen brauchen länger
                        await sleep(50);
                        if (leaving) continue;                                           // Seite lädt neu: hier nichts mehr tun
                        if (boxes() !== before) {                                        // neue Zeilen: warten, bis 150 ms lang keine mehr dazukommen
                            for (let last = -1, k = 0; k < 40 && last !== boxes(); k++) { last = boxes(); await sleep(150); }
                            break;
                        }
                        if (i % 4 === 3 && !loadBtn()) break;                            // Banner weg, nichts Neues dabei
                    }
                    ctx.set('resume', null);
                    protocol.push(`Runde ${round}: ${before} -> ${boxes()} Zeilen in ${((Date.now() - began) / 1000).toFixed(1)} s`);
                    return boxes() !== before;
                }
                // Nach dem Neuladen der Seite: den angefangenen Druck auf F zu Ende bringen (nur AAO wählen, nie alarmieren)
                function resume() {
                    const r = ctx.get('resume', null);
                    if (!r || r.id !== id) return;
                    ctx.set('resume', null);
                    if (finished || Date.now() - r.t > 30000) return;
                    // Seite von Hand neu geladen: nicht von allein weitermachen
                    if (performance.getEntriesByType('navigation')[0]?.type === 'reload') return;
                    if (byNeed()) { if (needs) choose(boxes() > r.boxes ? r.round : MAX_LOADS); return; }
                    if (r.how === 'gewählt') {
                        const list = r.aaos.map(x => document.getElementById('aao_' + x)).filter(Boolean).map(toAao);
                        if (list.length) found = { list, how: 'gewählt', options: [] };
                    }
                    // Kamen durch das Neuladen keine Fahrzeuge dazu, nicht weiter nachladen
                    if (found.list.length) choose(boxes() > r.boxes ? r.round : MAX_LOADS);
                }

                // Wartet, bis sich die Fahrzeugliste nicht mehr verändert (das Spiel baut sie nach dem Nachladen teils neu auf)
                async function settle() {
                    const state = () => { const l = document.querySelectorAll('.vehicle_checkbox'); return [l.length, l[0], l[l.length - 1]]; };
                    let last = state(), calm = 0;
                    for (let i = 0; i < 40 && calm < 3; i++) {
                        await sleep(200);
                        const now = state();
                        calm = now.every((x, k) => x === last[k]) ? calm + 1 : 0;
                        last = now;
                    }
                }
                // Hakt die Fahrzeuge an und prüft nach, ob die Haken geblieben sind. Fehlt etwas, wird neu gerechnet und nachgehakt.
                async function tickVehicles() {
                    // Runden 1 bis 8 zuerst Anhänger, danach alles zusammen. Schluss, wenn nichts mehr zu tun ist.
                    for (let i = 0; i < 40; i++) {
                        if (busy) return;                                // inzwischen übersprungen
                        const { chosen } = makePlan();
                        if (!chosen.length) break;
                        // Erst nur Anhänger, danach neu rechnen: Mit angehakte Zugfahrzeuge zählen dann schon mit
                        const trailers = chosen.filter(v => TRAILERS.has(v.type));
                        const batch = trailers.length && i < 8 ? trailers : chosen;
                        batch.forEach(v => {
                            if (v.el.checked) return;
                            if ((tries[v.el.value] || 0) < 1) { v.el.click(); return; }        // wie ein Klick von Hand
                            // Klick hat nicht gehalten: Haken direkt setzen, beim Anhänger auch am fest zugeordneten Zugfahrzeug
                            const tow = v.el.getAttribute('tractive_random') === '0' && document.getElementById('vehicle_checkbox_' + v.el.getAttribute('tractive_vehicle_id'));
                            [v.el, tow].forEach(b => { if (b && !b.disabled && !b.checked) { b.checked = true; b.dispatchEvent(new Event('change', { bubbles: true })); } });
                        });
                        await sleep(250);
                        const ok = new Set(tickedBoxes().map(b => b.value));
                        if (trailers.length) await lookUpTows();
                        const lost = batch.filter(v => !ok.has(v.el.value));
                        lost.forEach(v => { tries[v.el.value] = (tries[v.el.value] || 0) + 1; });
                        protocol.push(`Anhaken ${i + 1}: ${batch.length} Fahrzeuge, ${lost.length} nicht geblieben${lost.length ? ' (Typen ' + [...new Set(lost.map(v => v.type))].join(', ') + ')' : ''}`);
                    }
                }
                // Was fehlt nach dem Anhaken wirklich noch?
                function review() {
                    // Bewusst ohne freie Fahrzeuge gerechnet: Es zählt nur, was angehakt, unterwegs oder vor Ort ist
                    const { missing: open, unknown } = plan(needs, patientsNow(), [], thereNow());
                    const hard = open.filter(x => !x.optional).map(x => x.text);
                    const soft = open.filter(x => x.optional && x.load).map(x => x.text);
                    incomplete = hard.length > 0 || unknown.length > 0;
                    // Nur zurückstellen, wenn Warten hilft: Fahrzeuge, die du gar nicht besitzt, kommen auch später nicht
                    const open2 = open.filter(x => !x.optional && (x.can ?? x.load)).map(x => x.text);
                    lacking = !queue ? '' : open2.join(', ') || (checked() ? '' : 'keine passenden Fahrzeuge frei');
                    if (lacking) lackingAt = Date.now();
                    note = [hard.length && `Fehlt noch: ${hard.join(', ')}.`, soft.length && `Fährt ohne: ${soft.join(', ')} (nicht frei).`, unknown.length && `Unbekannte Anforderung, bitte selbst prüfen: ${unknown.join(', ')}.`,
                        !checked() && 'Keine passenden Fahrzeuge gefunden.'].filter(Boolean).join(' ');
                }

                // Ein Fehler darf die Alarm-Knöpfe nicht dauerhaft gesperrt lassen
                async function choose(round = 0) {
                    try { await chooseNow(round); }
                    catch (e) {
                        ctx.error('Auswahl abgebrochen:', e);
                        incomplete = true;
                        loading = false;
                        note = 'Fehler bei der Auswahl. Bitte prüfen und noch einmal versuchen.';
                        draw();
                    }
                    finally { if (loading) { loading = false; draw(); } }
                }
                async function chooseNow(round) {
                    useRiders();                                         // der Spiel-Tab hat inzwischen vielleicht eingelesen
                    // Verfügbarkeit VOR dem Anklicken prüfen: danach sind die Fahrzeuge schon verplant
                    incomplete = isShort(round);
                    lacking = '';
                    note = '';
                    const maxLoads = queue && byNeed() ? QUEUE_LOADS : MAX_LOADS;
                    const wanted = () => incomplete || LOAD_MODE === 'alles' || (LOAD_MODE === 'einmal' && round === 0 && !byNeed());
                    while (wanted() && round < maxLoads && loadBtn()) {
                        loading = true;
                        note = `Lade Fahrzeuge nach, Runde ${round + 1}. Bisher ${uniqueBoxes($$('.vehicle_checkbox')).length} in der Liste.`;
                        draw();
                        if (round > 0) await sleep(LOAD_PAUSE);
                        if (busy) return;                                // inzwischen übersprungen
                        let more = await loadMore(++round);
                        if (!more && round < maxLoads && loadBtn()) more = await loadMore(++round);          // einmal wiederholen, falls der Server hakte
                        incomplete = isShort(round);
                        if (!more) break;
                    }
                    // Ganze Liste durchsucht: merken, was nirgends frei war
                    if (byNeed() && round > 0 && !loadBtn()) {
                        const { missing, replaced } = makePlan();
                        [...missing.map(x => x.key), ...replaced].forEach(k => { if (k) emptyKeys[k] = Date.now(); });
                        ctx.set('leer', emptyKeys);
                    }
                    loading = false;
                    note = '';
                    if (busy) return;                                    // inzwischen übersprungen
                    const before = checked();
                    if (byNeed()) {
                        loading = true;
                        note = 'Hake die Fahrzeuge an und prüfe nach …';
                        draw();
                        if (round > 0) await settle();
                        await tickVehicles();
                        loading = false;
                        if (busy) return;                                // inzwischen übersprungen
                        review();
                        chosenAt = checked() ? Date.now() : 0;
                        draw();
                        return;
                    }
                    const started = Date.now();
                    found.list.forEach(a => a.el.click());
                    // Das Spiel hakt die Fahrzeuge oft erst kurz danach an: bis zu 4 Sekunden warten, bis die Zahl steht
                    loading = true;
                    note = 'Warte, bis das Spiel die AAO angehakt hat …';
                    draw();
                    let after = checked();
                    for (let i = 0, calm = 0; i < 40 && calm < (after > before ? 4 : 15); i++) {
                        await sleep(100);
                        const now = checked();
                        calm = now === after ? calm + 1 : 0;
                        after = now;
                    }
                    loading = false;
                    if (busy) return;                                    // inzwischen übersprungen
                    chosenAt = after ? started : 0;                      // die Wartezeit zählt für den Doppeltipp-Schutz mit
                    note = after === before ? 'Keine freien Fahrzeuge für diese AAO gefunden.'
                        : incomplete ? 'Achtung: Laut Spiel sind nicht alle Fahrzeuge der AAO frei.' : '';
                    draw();
                }

                // Eine der möglichen AAOs wählen (Taste 1, 2, 3 oder Klick)
                function pick(i) {
                    const a = found.options[i];
                    if (!a || busy || loading || finished || own.length) return;
                    found = { list: [a], how: 'gewählt', options: [] };
                    choose();
                }

                // Zuordnung merken: selbst angeklickte AAOs, ausgewählte Möglichkeiten und bestätigte Vorschläge
                function learn() {
                    if (byNeed() || found.how === 'gemerkt' || found.how === 'gleicher Name') return;
                    const list = [...(chosenAt ? found.list : []), ...own];
                    if (!list.length) return;
                    const map = ctx.get('map', {});
                    map[typeKey] = list.map(a => ({ id: a.id, name: a.name }));
                    ctx.set('map', map);
                }

                // Seite wechselt gleich. Passiert das nicht (z. B. Netzfehler), Leiste nach 8 Sekunden wieder freigeben.
                function leave(problem) {
                    busy = true;
                    setTimeout(() => { busy = stopped; note = problem; draw(); }, 8000);
                }

                function alarm() {
                    const wait = ctx.get('last', 0) + MIN_PAUSE - Date.now();
                    if (wait > 0 && wait <= MIN_PAUSE) { note = 'Kurz warten, dann noch einmal drücken.'; return; }
                    ctx.set('last', Date.now());
                    learn();
                    markDone();
                    const next = queue && nextId();
                    if (next) enter(next);
                    leave('Die Seite hat nicht gewechselt. Bitte prüfen, ob alarmiert wurde.');
                    const field = document.getElementById('next_mission_id');
                    const nativeNext = document.getElementById('alert_next_btn');
                    if (next && field) { field.value = next; alarmBtn.click(); }     // weiter in deiner Liste
                    else if (!queue && nativeNext) nativeNext.click();               // ohne Liste: Reihenfolge des Spiels
                    else alarmBtn.click();                                           // letzter Einsatz
                }

                function press(byKey) {
                    if (busy || loading || finished) return;
                    if (lacking && byKey) {
                        if (Date.now() - lackingAt < DOUBLE_TAP) return;             // Doppeltipp
                        review();                                                    // inzwischen von Hand ergänzt?
                        if (lacking) { doSkip(); return; }
                        chosenAt = Date.now();
                        draw();
                        return;
                    }
                    if (isReady(checked())) {
                        // Letzte Kontrolle direkt vor dem Alarmieren: Sind inzwischen Haken verschwunden?
                        if (byNeed() && needs && !incomplete) {
                            review();
                            if (incomplete) { draw(); return; }
                        }
                        if (incomplete && byKey) return;                 // unvollständig: bewusst nur per Klick
                        if (Date.now() - chosenAt < DOUBLE_TAP) return;  // Doppeltipp
                        alarm();
                    } else if (byNeed() ? needs : found.list.length) { choose(); return; }
                    draw();
                }

                function doSkip() {
                    if (busy) return;
                    let next = queue && nextId();
                    const nativeNext = document.getElementById('mission_next_mission_btn');
                    ctx.set('resume', null);
                    if (next || (queue && lacking && !finished)) {
                        let msg = '';
                        if (!finished) {
                            const more = postpone(!!lacking);
                            if (lacking) msg = `„${title}“ zurückgestellt${more ? `, dazu ${more} weitere dieser Art` : ''}. Es fehlte: ${lacking}.`;
                            next = nextId() || id;
                        }
                        enter(next, msg);
                        leave('Der nächste Einsatz ließ sich nicht öffnen.');
                        location.href = '/missions/' + next;
                    }
                    else if (!queue && nativeNext) { leave('Der nächste Einsatz ließ sich nicht öffnen.'); nativeNext.click(); }
                    else note = 'Das war der letzte Einsatz deiner Liste.';
                    draw();
                }

                function forget() {
                    const map = ctx.get('map', {});
                    delete map[typeKey];
                    ctx.set('map', map);
                    found = { list: [], how: '', options: rank(allAaos(), title).top };   // jetzt gilt, was du wählst oder selbst anklickst
                    chosenAt = 0; incomplete = false; lacking = ''; own = [];
                    if (typeof window.vehicleSelectionReset === 'function') window.vehicleSelectionReset();
                    note = 'Wähl jetzt die richtige AAO oder klick sie im Einsatzfenster an.';
                    draw();
                }

                // Zwischen "Bedarf" und "AAO" wechseln, die bisherige Auswahl wird geleert
                function switchMethod() {
                    if (busy || loading || finished) return;
                    // Läuft die AAO nur ersatzweise, versucht H die Einsatzanforderungen noch einmal zu laden
                    if (method === 'bedarf' && listState === 'fehlt') { note = 'Lade die Einsatzanforderungen noch einmal …'; draw(); getNeeds(true); return; }
                    method = method === 'bedarf' ? 'aao' : 'bedarf';
                    ctx.set('methode', method);
                    chosenAt = 0; incomplete = false; lacking = ''; own = [];
                    if (typeof window.vehicleSelectionReset === 'function') window.vehicleSelectionReset();
                    note = '';
                    draw();
                }
                // Prüfbericht: alles, was man zum Suchen eines Fehlers braucht, als Text in die Zwischenablage. Er wird nirgendwohin gesendet.
                async function copyReport() {
                    const loadedAt = await ctx.api.missionsLoadedAt();
                    const perType = list => {
                        const n = {};
                        list.forEach(v => { n[v.type] = (n[v.type] || 0) + 1; });
                        return Object.entries(n).map(([t, c]) => `${t}:${c}`).join(' ');
                    };
                    const all = uniqueBoxes($$('.vehicle_checkbox')).map(readBox);
                    const game = $('#missing_text');
                    const lines = [
                        `Schnellanfahrt-Prüfbericht, Toolbox ${VERSION}`,
                        `Einsatz: ${title} | Art ${helpId ? helpId[1] : '?'} | Variante "${overlay}" "${extraOverlays}"${near ? ' (ähnliche genommen)' : ''}`,
                        `Bedarf aus: ${source}, Liste geladen: ${loadedAt ? new Date(loadedAt).toLocaleString('de-DE') : 'nie'}, ${Object.keys(missionList || {}).length} Einträge`,
                        `Methode: ${method} (${listState}) | Ausbreitung: ${spreadMode} ${needs?.spread ? needs.spread.used.join(', ') : ''}`,
                        `Angaben im Spiel: ${JSON.stringify(rawNeeds)}`,
                        `Leiste: ${text.innerText.replace(/\s+/g, ' ')}`,
                        `Gewählt (Typ:Anzahl): ${perType(tickedBoxes().map(readBox))}`,
                        `Zugfahrzeuge: ${autoTows().map(v => v.type >= 0 ? v.type : '?').join(' ')}`,
                        `Unterwegs/vor Ort: ${perType($$('#mission_vehicle_driving tbody tr, #mission_vehicle_at_mission tbody tr').flatMap((x => row => readRow(row, x))(new Set())))}`,
                        `In der Liste: ${perType(all)} | ${boxes()} Zeilen, ${all.length} verschiedene | Banner: ${loadBtn() ? 'ja' : 'nein'}`,
                        `Gefangene: ${prisonersNow()}, laut Liste möglich: ${needs?.g || 0}`,
                        `Patienten: ${patientsNow()}, davon fordern RTH: ${rthCalled()}, RTH-Wahrscheinlichkeit: ${Number(needs?.ch?.helicopter) || 0} %`,
                        `Eigene Fahrzeugtypen: ${owned ? [...owned].sort((x, y) => x - y).join(' ') : 'noch unbekannt'}`,
                        `Fehler beim Laden des Bestands: ${ctx.get('typenFehler', '') || 'keiner'}`,
                        `Reiter: ${JSON.stringify(Object.fromEntries(Object.entries(ctx.get('reiterAuto', {})).map(([b, w]) => [b, { v: w.v, ohne: w.loose }])))}`,
                        `Fehlt laut Spiel: ${game ? game.innerText.replace(/\s+/g, ' ').trim() : 'keine Angabe'}`,
                        `Ablauf: ${protocol.join(' | ') || 'noch nichts gewählt'}`,
                    ].join('\n');
                    try { await navigator.clipboard.writeText(lines); note = 'Prüfbericht kopiert. Einfach im Chat einfügen.'; }
                    catch (e) { window.prompt('Bitte mit Strg+C kopieren:', lines); }
                    draw();
                }
                // Ausbreitung umschalten: immer -> klug -> aus. Die bisherige Auswahl wird geleert.
                function switchSpread() {
                    if (busy || loading || finished || !byNeed() || !needs?.spread) return;
                    spreadMode = { immer: 'klug', klug: 'aus', aus: 'immer' }[spreadMode] || 'immer';
                    ctx.set('ausbreitung2', spreadMode);
                    needs = withExpansion(rawNeeds, missionList, spreadMode);
                    chosenAt = 0; incomplete = false; lacking = ''; own = []; note = '';
                    if (typeof window.vehicleSelectionReset === 'function') window.vehicleSelectionReset();
                    draw();
                }
                // Eigene Fahrzeuge mit Wasserrettungs-Ausbildung: Fahrzeugtyp -> Zahl der Ausgebildeten. Liegt im Browser, nicht im Script.
                const fixedCrew = { ...WATER_RESCUE.crew };
                const useWaterCrew = () => { WATER_RESCUE.crew = { ...fixedCrew, ...ctx.get('wasserretter', {}) }; };
                function editWaterCrew() {
                    if (busy || loading || finished) return;
                    const now = Object.entries(ctx.get('wasserretter', {})).map(([t, n]) => `${t}=${n}`).join(', ');
                    const typed = window.prompt('Tipp für THW-Boote: Der LKW 7 Lkr 19 tm bringt nur 2 Leute mit, pro Boot werden etwa 4 mit Wasserrettungs-Ausbildung gebraucht. ' +
                        'Bilde die Besatzung eines THW-Fahrzeugs aus, das du sonst selten brauchst, und trage es hier ein. Der MTW-OV fährt schon von allein zu jedem THW-Boot mit, zählt aber erst mit Eintrag als Wasserretter.\n\n' +
                        'Welche eigenen Fahrzeuge haben Personal mit Wasserrettungs-Ausbildung?\n' +
                        'Schreibweise: Fahrzeugtyp=Leute, mehrere mit Komma. Beispiel: 124=5\n\n' +
                        '39 = GKW, 40 = MTW-TZ, 41 = MzGW (FGr N), 124 = MTW-OV\n\n' +
                        'Gilt für alle Fahrzeuge dieses Typs. Leer lassen = nichts eintragen.', now);
                    if (typed === null) return;                          // Abbrechen
                    const parts = typed.split(/[,;]/).map(x => x.trim()).filter(Boolean);
                    const read = parts.map(x => x.match(/^(\d{1,3})\s*[=:]\s*([1-9]\d?)$/));
                    if (read.some(x => !x)) { note = 'Nicht gespeichert. Bitte so schreiben: 124=5'; draw(); return; }
                    ctx.set('wasserretter', Object.fromEntries(read.map(x => [Number(x[1]), Number(x[2])])));
                    useWaterCrew();
                    delete emptyKeys.wasserretter;
                    ctx.set('leer', emptyKeys);
                    chosenAt = 0; incomplete = false; lacking = ''; own = [];          // bisherige Auswahl leeren, F wählt neu
                    if (typeof window.vehicleSelectionReset === 'function') window.vehicleSelectionReset();
                    note = parts.length ? 'Wasserretter gespeichert.' : 'Eigene Wasserretter gelöscht.';
                    draw();
                }
                useWaterCrew();
                // Reiter von Hand neu einlesen, z. B. nach neuen Zuweisungen
                async function readRiders() {
                    if (busy || loading || finished) return;
                    loading = true;
                    note = 'Lese deine Fahrzeuge …';
                    draw();
                    let r = null;
                    try {
                        await loadOwned(true);
                        r = await loadRiders(true, (i, n) => { note = `Lese Reiter ein, Wache ${i} von ${n} …`; draw(); });
                    } catch (e) { ctx.log('Reiter nicht eingelesen:', e); }
                    loading = false;
                    if (busy) return;
                    delete emptyKeys.reiter;
                    ctx.set('leer', emptyKeys);
                    chosenAt = 0; incomplete = false; lacking = ''; own = [];          // bisherige Auswahl leeren, F wählt neu
                    if (typeof window.vehicleSelectionReset === 'function') window.vehicleSelectionReset();
                    const total = Object.values(riderMap).reduce((a, b) => a + b, 0);
                    note = !r ? 'Reiter konnten nicht eingelesen werden.' : !r.stations ? 'Keine eigenen Pferdetransporter gefunden.'
                        : `${total} Reiter auf ${Object.keys(riderMap).length} Fahrzeugen gefunden.` +
                            (r.loose ? ` ${r.loose} Ausgebildete sind keinem Fahrzeug zugewiesen und zählen nicht.` : '') + (r.failed ? ' Nicht alle Wachen waren lesbar.' : '');
                    draw();
                }
                function getNeeds(force) {
                    readOwned();
                    useRiders();
                    emptyKeys = ctx.get('leer', {});
                    rememberTypes([...new Set($$('.vehicle_checkbox').flatMap(b => [b.getAttribute('vehicle_type_id'), ...readBox(b).gear.map(g => 'g:' + g)]).filter(Boolean))]);
                    return ctx.api.missions({ base: helpId ? helpId[1] : '', force }).then(async list => {
                        let hit = list && helpId ? findMission(list, helpId[1], overlay, extraOverlays) : null;
                        source = hit ? 'Liste' : '-';
                        if (!hit && helpId) {
                            const m = await loadPage($('#mission_help').getAttribute('href'), [helpId[1], overlay, extraOverlays].join('|'));
                            if (m) { hit = { m, near: false }; source = 'Hilfeseite'; }
                        }
                        missionList = list || {};
                        rawNeeds = hit ? hit.m : null;
                        needs = hit ? withExpansion(rawNeeds, list || {}, spreadMode) : null;
                        near = !!hit?.near;
                        listState = needs ? 'da' : 'fehlt';
                        if (method === 'bedarf') {
                            note = needs ? '' : !list ? 'Einsatzanforderungen nicht geladen, nehme ersatzweise die AAO. Mit H noch einmal versuchen.'
                                : 'Dieser Einsatz steht nicht in der Einsatzliste, nehme ersatzweise die AAO.';
                        }
                        draw();
                    });
                }

                // ---------- Bedienung ----------
                ctx.on(swap, 'click', switchMethod);
                ctx.on(spreadBtn, 'click', switchSpread);
                ctx.on(waterBtn, 'click', editWaterCrew);
                ctx.on(riderBtn, 'click', readRiders);
                ctx.on(report, 'click', copyReport);
                ctx.on(again, 'click', () => { if (busy) return; reopen(); finished = false; note = ''; draw(); });
                ctx.on(go, 'click', e => { if (e.isTrusted) press(false); });
                ctx.on(skip, 'click', e => { if (e.isTrusted) doSkip(); });
                ctx.on(change, 'click', forget);
                ctx.on(home, 'click', () => {
                    if (startTab()) window.close();
                    setTimeout(() => { location.href = '/'; }, 300);     // falls sich der Tab nicht schließen lässt
                });

                ctx.on(document, 'keydown', e => {
                    // Gehaltene Taste, Kombinationen und Eingabefelder ignorieren
                    if (!e.isTrusted || !e.key || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
                    if (document.body.classList.contains('frh-on')) return;      // der FR-Helfer führt gerade, unsere Leiste ist ausgeblendet
                    if (e.target.closest?.('input:not([type="checkbox"]):not([type="radio"]), textarea, select, [contenteditable="true"]')) return;
                    const k = e.key.toLowerCase();
                    if (k === KEY_GO) { e.preventDefault(); press(true); }
                    else if (k === KEY_SKIP) { e.preventDefault(); doSkip(); }
                    else if (k === KEY_EXPAND) { e.preventDefault(); switchSpread(); }
                    else if (k === KEY_METHOD) { e.preventDefault(); switchMethod(); }
                    else if (/^[1-3]$/.test(k) && !byNeed() && found.options.length) { e.preventDefault(); pick(Number(k) - 1); }
                });

                // Solange das Script noch lädt oder anhakt, sind auch die Alarm-Knöpfe des Spiels gesperrt.
                // Sonst fährt nur los, was bis dahin angehakt ist, z. B. nur die Anhänger.
                const GAME_ALARM = '#mission_alarm_btn, .alert_next, #alert_next_btn, .alert_next_alliance';
                ctx.on(window, 'click', e => {
                    if (!loading || !e.target.closest?.(GAME_ALARM)) return;
                    e.preventDefault();
                    e.stopImmediatePropagation();
                    note = 'Moment, es sind noch nicht alle Fahrzeuge angehakt. Gleich noch einmal drücken.';
                    draw();
                }, true);

                // Eigene Klicks auf AAOs mitschreiben, die normalen Alarm-Knöpfe des Spiels lernen und zählen ebenfalls mit
                ctx.on(document, 'click', e => {
                    if (!e.isTrusted) return;
                    const el = e.target.closest?.('.aao[aao_id]');
                    if (el) {
                        if (el.getAttribute('reset') === 'true') own = [];
                        if (!own.some(a => a.el === el)) own.push(toAao(el));
                    }
                    // Haken von Hand geändert
                    if (e.target.closest?.('#mission_alarm_btn, .alert_next, #alert_next_btn, .alert_next_alliance') && checked()) { learn(); markDone(); }
                    drawSoon();
                }, true);
                ctx.on(document, 'change', drawSoon);
                ctx.on(window, 'resize', place);
                // Haken, die das Spiel oder andere Scripts setzen, melden sich nicht: einmal pro Sekunde nachzählen
                let shown = checked();
                ctx.interval(() => { const n = checked(); if (n !== shown) { shown = n; if (!loading) draw(); } }, 1000);

                draw();
                if (canAlarm) getNeeds(false).then(resume);
                try { window.focus(); } catch (e) { /* egal */ }         // damit die Taste sofort im Einsatzfenster ankommt
            }
        },
    });

    // ======================================================================
    // MODUL 21: FR-Helfer (Verbandsfreigaben)
    // ======================================================================
    // KURZ ERKLÄRT
    //   Was es tut:   Führt durch die Verbandseinsätze, bei denen du noch nicht dabei bist, und wählt den First Responder vor.
    //   Wann es lädt: Deine Gebäude beim Öffnen der Liste, sonst nichts.
    //   Braucht:      [LSS]FirstResponderReloaded (SaibotH), fertig eingestellt.
    //   Anpassbar:    TEIL 1: EINSTELLUNGEN (Suche nach "★ ANPASSBAR")
    // ======================================================================
/*
 * BRAUCHT
 *  Das Script [LSS]FirstResponderReloaded (SaibotH), fertig eingestellt. Hier wird nur dessen Knopf gedrückt,
 *  es ist kein Code daraus enthalten.
 *
 * SO FUNKTIONIERT ES
 *  1. Auf der Startseite auf "FR-Helfer" klicken. Du siehst alle Verbandseinsätze, bei denen du noch nicht dabei bist.
 *  2. "Starten" klicken oder einen Einsatz in der Liste anklicken. Er öffnet sich in einem neuen Tab, alle weiteren im selben Tab.
 *     Den Tab mit der Startseite offen lassen: Von dort kommt die Liste der Einsätze.
 *  3. Der First Responder wird angehakt. Unten in der Leiste steht, welches Fahrzeug es ist.
 *     Mit Mindest-Credits, Entfernung und Wörtern im Namen bestimmst du, welche Einsätze überhaupt drankommen.
 *  4. Taste S: alarmieren, der nächste passende Einsatz öffnet sich. Taste G: überspringen.
 *     Drückst du S, während der First Responder noch gesucht wird, merkt sich der Helfer das für genau diesen Einsatz.
 *  5. Findet sich kein First Responder, blendet der Helfer den Einsatz für 30 Minuten aus. Mit dem Haken "Ohne First Responder
 *     automatisch überspringen" öffnet er danach selbst den nächsten, solange der Tab sichtbar ist.
 *  Schließt du den Einsatz-Tab oder klickst du auf "Beenden", ist der Helfer aus.
 *
 * WAS DAS SCRIPT ABSICHTLICH NICHT TUT
 *  - Es alarmiert nie von allein. Jeder Alarm braucht deinen echten Tastendruck oder Klick.
 *    Auch das automatische Alarmieren von FirstResponderReloaded ist gesperrt, solange der Helfer läuft.
 *  - Es geht nicht von allein zum nächsten Einsatz. Einzige Ausnahme: der Haken aus Punkt 5, ab Werk ist er aus.
 *  - Eine gedrückt gehaltene Taste zählt nur einmal. Schnelles Drücken auch: Zwischen zwei Alarmen liegt eine Pause (einstellbar,
 *    ab Werk 2 Sekunden), ein S in dieser Zeit wird einmal vorgemerkt.
 *  - Es fragt beim Spiel nur eines ab: deine Gebäude (/api/buildings, gemeinsam mit anderen Modulen), um Entfernungen zu berechnen.
 *    Alles andere liest es von der Seite.
 */
    register({
        id: 'fr-helfer',
        name: 'FR-Helfer (Verbandsfreigaben)',
        description: 'Führt durch die Verbandseinsätze, bei denen du noch nicht dabei bist, und wählt den First Responder vor. Alarmiert wird nur, wenn du S drückst.',
        where: 'Einsatzliste und eigener Einsatz-Tab',
        standalone: '#frh-start, #frh-bar',
        match: loc => IS_TOP && (loc.pathname === '/' || /^\/missions\/\d+\/?$/.test(loc.pathname)),

        init(ctx) {
            // ======================================================================
            // TEIL 1: EINSTELLUNGEN
            // ======================================================================
            // ★ ANPASSBAR: Taste für "Alarmieren und weiter" (Kleinbuchstabe).
            const KEY_ALARM = 's';
            // ★ ANPASSBAR: Taste für "Überspringen" (Kleinbuchstabe).
            const KEY_SKIP = 'g';
            // ★ ANPASSBAR: Diese Listen werden ausgelassen. Voreingestellt: Krankentransporte.
            //   Sollen auch geplante Einsätze (Sicherheitswachen) wegbleiben: /krankentransport|sicherheitswache/i
            const SKIP_LISTS = /krankentransport/i;
            // Gebäude ohne eigene Fahrzeuge, zählen bei der Entfernung nicht: Schulen, Krankenhäuser, Leitstelle, Zellen
            // ★ ANPASSBAR: Nummern der Gebäudearten.
            const NO_VEHICLES = [1, 3, 4, 7, 8, 10, 16, 27];
            // ★ ANPASSBAR: So lange bleibt ein Einsatz ohne passenden First Responder ausgeblendet, in Minuten.
            //   Danach wird er wieder angeboten, vielleicht ist dann ein Fahrzeug frei.
            const NONE_MINUTES = 30;
            // Pause vor dem automatischen Überspringen in Millisekunden. Bitte nicht verkürzen.
            const AUTO_PAUSE = 2000;
            // Pause zwischen zwei Alarmen in Sekunden. Einstellbar im Fenster des Helfers, hier stehen Startwert und Grenzen.
            // Zu kurz heißt: Das Spiel kommt bei schnellem Drücken nicht mehr hinterher. Bitte das Minimum nicht verkürzen.
            const PAUSE = { start: 2, min: 1, max: 10 };
            // Spiel überlastet (Fehlerseite statt Einsatz): so lange warten, dann neu laden, höchstens so oft hintereinander.
            const RETRY = { seconds: 10, tries: 3 };

            // ======================================================================
            // TEIL 2: HILFSFUNKTIONEN
            // ======================================================================
            const { $, $$, h } = ctx.dom;

            // Name des Einsatz-Tabs (ein zweiter Start benutzt ihn wieder) und Kennzeichen in der Adresse, das dort einen neuen Durchgang startet
            const TAB = 'lss-fr-helfer';
            const START_HASH = '#frh-start';

            // Der laufende Durchgang. Gilt nur im Einsatz-Tab und ist weg, wenn der Tab geschlossen wird.
            //   done = alarmiert, skipped = übersprungen, last = Zeitpunkt des letzten Alarms
            const STORE = 'lss-fr-helfer';
            const session = {
                get() { try { return JSON.parse(sessionStorage.getItem(STORE)); } catch (e) { return null; } },
                set(s) { try { sessionStorage.setItem(STORE, JSON.stringify(s)); } catch (e) { /* Speicher gesperrt */ } },
                end() { try { sessionStorage.removeItem(STORE); } catch (e) { /* Speicher gesperrt */ } },
            };

            // Filter aus der Liste im Hauptfenster. Bleibt gespeichert.
            //   credits = Mindest-Credits (0 = alle), km = höchstens so weit von deiner nächsten Wache (0 = egal), only = nur mit diesen Wörtern, skip = ohne diese Wörter,
            //   auto = Einsätze ohne First Responder automatisch überspringen, pause = Sekunden zwischen zwei Alarmen
            const FILTER = 'lss-fr-helfer.filter';
            function getFilter() {
                let f = null;
                try { f = JSON.parse(localStorage.getItem(FILTER)); } catch (e) { /* Speicher gesperrt oder defekt */ }
                return { credits: Math.max(0, Number(f?.credits) || 0), km: Math.max(0, Number(f?.km) || 0), only: String(f?.only || ''), skip: String(f?.skip || ''), auto: f?.auto === true,
                    pause: Math.min(PAUSE.max, Math.max(PAUSE.min, Number(f?.pause) || PAUSE.start)) };
            }
            function setFilter(f) { try { localStorage.setItem(FILTER, JSON.stringify(f)); } catch (e) { /* Speicher gesperrt */ } }
            const words = text => text.toLowerCase().split(',').map(w => w.trim()).filter(Boolean);

            // Einsätze, für die kein First Responder gefunden wurde: { Einsatz-ID: Zeitpunkt }
            const NONE = 'lss-fr-helfer.ohne-fr';
            function getNone() {
                let all = null;
                try { all = JSON.parse(localStorage.getItem(NONE)); } catch (e) { /* Speicher gesperrt oder defekt */ }
                return Object.fromEntries(Object.entries(all || {}).filter(([, t]) => Date.now() - t < NONE_MINUTES * 60000));
            }
            function saveNone(all) { try { localStorage.setItem(NONE, JSON.stringify(all)); } catch (e) { /* Speicher gesperrt */ } }
            function markNone(id, none) {
                const all = getNone();
                if (!none && !all[id]) return;
                if (none) all[id] = Date.now(); else delete all[id];
                saveNone(all);
            }

            // ---------- Entfernung: Luftlinie vom Einsatz zu deiner nächsten Wache ----------
            // Die Wachen liegen im Tab mit der Startseite, der Einsatz-Tab liest sie dort mit: { points: [[Breite, Länge]], km: Zwischenspeicher }
            const HOME_DATA = '__lssFrHelferWachen';
            let loading = null;
            function loadStations() {
                if (window[HOME_DATA]) return Promise.resolve(true);
                return loading ??= (async () => {
                    try {
                        const points = (await ctx.api.buildings({}))
                            .filter(b => !NO_VEHICLES.includes(Number(b.building_type)))
                            .map(b => [Number(b.latitude), Number(b.longitude)])
                            .filter(([lat, lon]) => lat && lon);
                        if (!points.length) throw new Error('keine Wachen gefunden');
                        window[HOME_DATA] = { points, km: new Map() };
                        return true;
                    } catch (e) {
                        ctx.warn('Wachen nicht ladbar:', e);
                        return false;
                    } finally { loading = null; }                // nach einem Fehler beim nächsten Öffnen neu versuchen
                })();
            }
            // null = unbekannt (Wachen noch nicht geladen oder Einsatz ohne Koordinaten)
            function distanceOf(el, doc) {
                const data = doc.defaultView?.[HOME_DATA];
                const lat = Number(el.getAttribute('latitude')), lon = Number(el.getAttribute('longitude'));
                if (!data || !lat || !lon) return null;
                const key = lat + '/' + lon;
                if (!data.km.has(key)) {
                    // Ebene Näherung, bis einige hundert Kilometer genau genug und viel schneller als die exakte Formel
                    const perLon = 111.32 * Math.cos(lat * Math.PI / 180);
                    let best = Infinity;
                    for (const [a, b] of data.points) {
                        const y = (a - lat) * 111.19, x = (b - lon) * perLon, d = x * x + y * y;
                        if (d < best) best = d;
                    }
                    data.km.set(key, Math.sqrt(best));
                }
                return data.km.get(key);
            }

            // Alle Verbandseinsätze aus der Einsatzliste, bei denen du noch nicht dabei bist.
            // Die Filter-Knöpfe des Spiels spielen keine Rolle, auch gerade ausgeblendete Einsätze zählen mit.
            // withNone = auch die mitzählen, für die kein First Responder gefunden wurde
            function openMissions(doc, withNone) {
                const none = withNone ? {} : getNone();
                const filter = getFilter(), only = words(filter.only), skip = words(filter.skip);
                const s = session.get();
                const handled = new Set(s ? [...s.done, ...s.skipped] : []);
                const found = new Map();
                $$('[id^="mission_list"][id*="alliance"] .missionSideBarEntry[id^="mission_"]', doc).forEach(el => {
                    if (SKIP_LISTS.test(el.closest('[id^="mission_list"]').id)) return;
                    if (el.classList.contains('mission_deleted')) return;                          // schon beendet
                    const id = ctx.game.missionId(el);
                    if (!id || none[id] || handled.has(id) || found.has(id)) return;
                    if (ctx.game.joined(id, doc)) return;                                          // du bist schon dabei
                    const text = (doc.getElementById('mission_caption_' + id) || el).textContent.replace(/\s+/g, ' ').trim();
                    const credits = ctx.game.credits(el), low = text.toLowerCase();
                    if (credits !== null && credits < filter.credits) return;                      // ohne Angabe: lieber anzeigen
                    const km = distanceOf(el, doc);
                    if (filter.km && km !== null && km > filter.km) return;                        // zu weit weg
                    if (only.length && !only.some(w => low.includes(w))) return;
                    if (skip.some(w => low.includes(w))) return;
                    found.set(id, { id, credits, km, name: text.slice(0, 100) || 'Einsatz ' + id });
                });
                return [...found.values()];
            }

            // ======================================================================
            // TEIL 3: HAUPTFENSTER
            // ======================================================================
            function mainWindow() {
                session.end();                                   // Seite neu geladen: alter Durchgang gilt nicht mehr

                ctx.addStyle(`
                    #frh-start { margin-left: 4px; touch-action: manipulation; }
                    #frh-start.frh-float { position: fixed; left: 12px; bottom: 76px; z-index: 1020; margin: 0; }
                    #frh-panel { position: fixed; left: 50%; top: 70px; transform: translateX(-50%); z-index: 1030; width: min(520px, 94vw);
                        background: #20262d; color: #f2f4f6; border: 1px solid #3f8fd2; border-radius: 6px; padding: 12px; font-size: 14px; }
                    #frh-panel .frh-list { max-height: 50vh; overflow-y: auto; margin: 10px 0; }
                    #frh-panel label { display: flex; gap: 8px; align-items: center; margin: 6px 0 0; font-weight: normal; }
                    #frh-panel label span { flex: 0 0 150px; }
                    #frh-panel input { flex: 1 1 auto; min-width: 0; padding: 4px 6px; color: #222; background: #fff; border: 1px solid #8a949e; border-radius: 4px; }
                    #frh-panel input[type="checkbox"] { flex: 0 0 auto; margin: 0; }
                    #frh-panel .frh-hint { margin-top: 6px; color: #ffc46b; }
                    #frh-panel .frh-list button { display: block; width: 100%; text-align: left; padding: 8px; border: 0;
                        border-bottom: 1px solid #3a434d; background: none; color: inherit; }
                    #frh-panel .frh-list button:hover { background: #2f3842; }
                `);

                const btn = h('button', { type: 'button', id: 'frh-start', title: 'Verbandseinsätze ohne eigene Beteiligung zeigen' });
                const title = h('strong');
                const list = h('div', { className: 'frh-list' });
                const go = h('button', { type: 'button', className: 'btn btn-success', textContent: 'Starten' });
                const close = h('button', { type: 'button', className: 'btn btn-default', textContent: 'Schließen' });
                // Filterfelder: wirken sofort und bleiben gespeichert
                const field = (key, text, props) => {
                    const input = h('input', { value: getFilter()[key], ...props });
                    input.addEventListener('input', () => { setFilter({ ...getFilter(), [key]: input.value }); showList(); });
                    return h('label', {}, h('span', { textContent: text }), input);
                };
                const fields = [
                    field('credits', 'Mindest-Credits', { type: 'number', min: '0', step: '500' }),
                    field('km', 'Höchstens km entfernt', { type: 'number', min: '0', step: '5', title: 'Luftlinie zu deiner nächsten Wache, 0 = egal' }),
                    field('only', 'Nur mit im Namen', { type: 'text', placeholder: 'z. B. Brand, Unfall (leer = alle)' }),
                    field('skip', 'Auslassen', { type: 'text', placeholder: 'z. B. Mülleimer, Ölspur' }),
                    field('pause', 'Pause je Alarm (Sek.)', { type: 'number', min: PAUSE.min, max: PAUSE.max, step: '0.5', title: 'So viel Zeit liegt mindestens zwischen zwei Alarmen. Höher stellen, wenn das Spiel bei schnellem Drücken hängt.' }),
                ];
                const auto = h('input', { type: 'checkbox', checked: getFilter().auto });
                auto.addEventListener('change', () => setFilter({ ...getFilter(), auto: auto.checked }));
                fields.push(h('label', {}, auto, 'Ohne First Responder automatisch überspringen'));
                const noneText = h('span'), noneShow = h('button', { type: 'button', className: 'btn btn-default btn-xs', textContent: 'Wieder anzeigen' });
                noneShow.addEventListener('click', () => { saveNone({}); showList(); });
                const noneRow = h('div', { className: 'frh-hint' }, noneText, ' ', noneShow);
                const hint = h('div', { className: 'frh-hint' });
                const panel = h('div', { id: 'frh-panel', hidden: true }, title, ...fields, hint, noneRow, list, go, ' ', close);
                document.body.append(panel);
                ctx.onCleanup(() => { btn.remove(); panel.remove(); });

                // Knopf in die Filterleiste der Einsatzliste setzen, sonst schwebend unten links
                function refresh() {
                    const filters = $('.mission-participation-filters');
                    const home = filters && filters.getClientRects().length ? filters : document.body;
                    if (btn.parentElement !== home) home.append(btn);
                    btn.className = 'btn btn-primary btn-xs' + (home === document.body ? ' frh-float' : '');
                    const missions = openMissions(document);
                    btn.textContent = '🚑 FR-Helfer (' + missions.length + ')';
                    return missions;
                }

                function start(id) {
                    // Ohne "noopener": Der Einsatz-Tab liest die Einsatzliste aus diesem Tab
                    const tab = window.open('/missions/' + id + START_HASH, TAB);
                    if (!tab) { alert('FR-Helfer: Der Browser hat den neuen Tab blockiert. Bitte Pop-ups für das Leitstellenspiel erlauben.'); return; }
                    tab.focus();
                    panel.hidden = true;
                }

                function showList() {
                    const missions = refresh();
                    title.textContent = missions.length + ' Verbandseinsätze, bei denen du noch nicht dabei bist';
                    list.replaceChildren(...missions.map(m => {
                        const row = h('button', { type: 'button', textContent: m.name + (m.credits === null ? '' : ' · ' + m.credits.toLocaleString('de-DE') + ' Credits')
                            + (m.km === null ? '' : ' · ' + (m.km < 10 ? m.km.toLocaleString('de-DE', { maximumFractionDigits: 1 }) : Math.round(m.km).toLocaleString('de-DE')) + ' km') });
                        row.addEventListener('click', e => { if (e.isTrusted) start(m.id); });
                        return row;
                    }));
                    const hidden = openMissions(document, true).length - missions.length;
                    noneText.textContent = hidden + ' ohne passenden First Responder ausgeblendet';
                    noneRow.hidden = !hidden;
                    go.disabled = !missions.length;
                    panel.hidden = false;
                }

                btn.addEventListener('click', e => {
                    e.preventDefault();
                    if (!panel.hidden) { panel.hidden = true; return; }
                    hint.textContent = window[HOME_DATA] ? '' : 'Entfernungen werden geladen …';
                    showList();
                    loadStations().then(ok => {
                        hint.textContent = ok ? '' : 'Deine Wachen ließen sich nicht laden, die Entfernung wird nicht berücksichtigt.';
                        if (!panel.hidden) showList();
                    });
                });
                go.addEventListener('click', e => {
                    if (!e.isTrusted) return;                    // nur echte Klicks
                    const first = refresh()[0];
                    if (first) start(first.id); else showList();
                });
                close.addEventListener('click', () => { panel.hidden = true; });

                refresh();
                if (getFilter().km) loadStations().then(() => { if (panel.isConnected) refresh(); });   // damit Knopf und ein laufender Einsatz-Tab gleich richtig zählen
                ctx.interval(() => { if (!document.hidden) refresh(); }, 10000);
            }

            // ======================================================================
            // TEIL 4: EINSATZ-TAB
            // ======================================================================
            function missionWindow(id) {
                if (location.hash === START_HASH) {              // frisch von der Startseite gestartet
                    session.set({ done: [], skipped: [], last: 0 });
                    history.replaceState(history.state, '', location.pathname + location.search);   // Neuladen soll nicht von vorn beginnen
                }
                if (!session.get()) return;                      // Helfer läuft nicht: normale Einsatzseite
                const alarmBtn = document.getElementById('mission_alarm_btn');
                // Fehlerseite des Spiels (429 oder 5xx) statt des Einsatzes
                const overloaded = !alarmBtn && (performance.getEntriesByType('navigation')[0]?.responseStatus || 0) >= 429;
                const canAlarm = !!alarmBtn && !$('.mission-success');

                let note = '';
                let busy = false;                                // Seitenwechsel läuft
                let choosing = false;                            // First Responder wird gerade gesucht
                let wanted = false;                              // S ist vorgemerkt: First Responder fehlt noch oder die Pause läuft
                let timer = 0;                                   // läuft, solange ein vorgemerktes S auf das Ende der Pause wartet
                let own = false;                                 // unser eigener Klick auf den Alarm-Knopf
                let active = true;

                const checked = () => $$('.vehicle_checkbox:checked');
                const sleep = ms => new Promise(r => setTimeout(r, ms));
                // Wartet, bis test() zutrifft. Reagiert sofort auf Änderungen der Seite, zur Sicherheit wird zusätzlich alle 0,2 s geprüft.
                function until(test, ms) {
                    return new Promise(resolve => {
                        const end = Date.now() + ms;
                        let timer = 0, watcher = null;
                        const check = () => {
                            const r = active ? test() : null;
                            if (!r && active && Date.now() < end) return;
                            clearInterval(timer); watcher?.disconnect();
                            resolve(r || null);
                        };
                        watcher = new MutationObserver(check);
                        watcher.observe(document.body, { childList: true, subtree: true });
                        timer = setInterval(check, 200);
                        check();
                    });
                }
                // Der Tab mit der Startseite. null = geschlossen oder dort ist gerade eine andere Seite offen
                const home = () => {
                    try { const w = window.opener; return w && !w.closed && w.location.pathname === '/' ? w : null; } catch (e) { return null; }
                };
                const next = () => {
                    try { return openMissions(home().document).filter(m => m.id !== id); } catch (e) { return []; }
                };
                // Für die Anzeige reicht ein bis zu 3 Sekunden alter Stand, die Liste kann sehr lang sein
                let left = { t: 0, n: 0 };
                const openCount = () => { if (Date.now() - left.t > 3000) left = { t: Date.now(), n: next().length }; return left.n; };
                const NO_HOME = 'Der Tab mit der Startseite ist zu, deshalb fehlt die Einsatzliste. Bitte den Helfer dort neu starten.';

                // Ist schon ein eigenes Fahrzeug vor Ort oder unterwegs?
                function alreadyThere() {
                    const rows = $$('#mission_vehicle_driving tbody tr, #mission_vehicle_at_mission tbody tr').filter(r => $('[vehicle_type_id]', r));
                    if (rows.some(r => $('a[href*="backalarm"]', r))) return true;                 // Rückalarm geht nur bei eigenen
                    const me = window.user_id || home()?.user_id;
                    return !!me && rows.some(r => $('a[href="/profile/' + me + '"]', r));
                }

                // ---------- Leiste ----------
                // Die Leiste der Schnellanfahrt wird hier ausgeblendet, sonst lägen beide übereinander
                ctx.addStyle(`
                    body.frh-on #lsstb-sa { display: none !important; }
                    body.frh-on { padding-bottom: 80px; }
                    #frh-bar { position: fixed; left: 0; right: 0; bottom: 0; z-index: 1041; display: flex; flex-wrap: wrap; gap: 8px;
                        align-items: center; padding: 8px 12px; background: #20262d; color: #f2f4f6; border-top: 2px solid #3f8fd2; font-size: 14px; }
                    #frh-bar .frh-text { flex: 1 1 240px; min-width: 0; overflow-wrap: anywhere; }
                    #frh-bar .frh-note { color: #ffc46b; }
                `);
                const main = h('div'), noteEl = h('div', { className: 'frh-note' });
                const button = (text, cls) => h('button', { type: 'button', className: 'btn ' + cls, textContent: text });
                const go = button('Alarmieren (' + KEY_ALARM.toUpperCase() + ')', 'btn-success');
                const again = button('FR neu wählen', 'btn-default');
                const skip = button('Überspringen (' + KEY_SKIP.toUpperCase() + ')', 'btn-default');
                const quit = button('Beenden', 'btn-default');
                const bar = h('div', { id: 'frh-bar' }, h('div', { className: 'frh-text' }, main, noteEl), go, again, skip, quit);
                document.body.append(bar);
                document.body.classList.add('frh-on');
                ctx.onCleanup(stop);

                const finished = () => !canAlarm || session.get()?.done.includes(id) || alreadyThere();

                function vehicleText() {
                    const boxes = checked();
                    if (!boxes.length) return 'Noch kein Fahrzeug gewählt';
                    const label = document.getElementById('vehicle_element_content_' + boxes[0].value);
                    const name = label ? (label.getAttribute('vehicle_type') || label.textContent.trim().slice(0, 60)) : 'Fahrzeug';
                    return boxes.length === 1 ? 'Gewählt: ' + name : boxes.length + ' Fahrzeuge gewählt, zuerst: ' + name;
                }
                function draw() {
                    if (!active) return;
                    const s = session.get();
                    if (!s) { stop(); return; }
                    const done = finished(), n = openCount();
                    main.textContent = (busy ? 'Einen Moment …' : overloaded ? 'Das Spiel ist gerade überlastet' : done ? (canAlarm ? 'Hier bist du schon dabei' : 'Hier gibt es nichts zu alarmieren')
                        : choosing ? (wanted ? 'S vorgemerkt, First Responder wird gesucht …' : 'First Responder wird gesucht …') : (wanted ? 'S vorgemerkt, alarmiert gleich · ' : '') + vehicleText()) + ' · noch ' + n + ' offen · ' + s.done.length + ' alarmiert';
                    noteEl.textContent = note || (!home() ? NO_HOME : done && !n ? 'Das war der letzte Einsatz.' : '');
                    go.disabled = busy || done || wanted || (!choosing && !checked().length);
                    again.disabled = busy || choosing || done;
                    skip.disabled = busy || !n;
                    skip.textContent = (done ? 'Weiter (' : 'Überspringen (') + KEY_SKIP.toUpperCase() + ')';
                }
                function stop() {
                    active = false;
                    clearTimeout(timer);
                    bar.remove();
                    document.body.classList.remove('frh-on');
                }

                // ---------- First Responder vorwählen ----------
                let frUsed = false;                              // FirstResponderReloaded wählt nur einmal je Seitenaufruf
                async function choose() {
                    if (choosing || busy || finished() || checked().length) return;
                    choosing = true; note = ''; let none = false; draw();
                    const btn = await until(() => ctx.game.frButton(), 15000);
                    if (btn) await until(() => $('.vehicle_checkbox'), 5000);
                    if (active && !busy) {
                        if (!btn) note = 'FirstResponderReloaded nicht gefunden. Ist das Script installiert und aktiv?';
                        else if (!checked().length) {            // du warst nicht schneller
                            btn.click();
                            await until(() => checked().length, 1500);
                            none = !checked().length;
                            if (!none) frUsed = true;
                            else note = 'Kein passendes Fahrzeug gefunden. Lade weitere Fahrzeuge nach und klick auf „FR neu wählen“, oder überspring den Einsatz.';
                            if (active) markNone(id, none);
                        }
                    }
                    choosing = false;
                    // Du hast S schon gedrückt: jetzt genau einmal alarmieren, aber nur, wenn wirklich ein Fahrzeug gewählt ist
                    if (wanted && active && !busy && checked().length) {
                        wanted = false;
                        alarm();                                                                   // hält die Pause selbst ein
                        return;
                    }
                    wanted = false;
                    draw();
                    if (none) autoSkip();
                }
                // Kein First Responder: auf Wunsch selbst weiter. Greifst du in der Pause ein, bleibt der Einsatz offen.
                async function autoSkip() {
                    if (!getFilter().auto || !next().length) return;
                    const mine = note = 'Kein First Responder in Reichweite, gleich geht es weiter …';
                    draw();
                    await sleep(AUTO_PAUSE);
                    while (active && document.hidden) await sleep(500);                            // nur, solange du zusiehst
                    if (!active || busy || choosing || note !== mine) return;
                    if (!checked().length && session.get() && getFilter().auto) doSkip();
                    else { note = ''; draw(); }
                }

                // ---------- Spiel überlastet: kurz warten und denselben Einsatz neu laden. Alarmiert dabei nichts. ----------
                async function retry() {
                    const s = session.get();
                    if (!s) return;
                    if ((s.tries || 0) >= RETRY.tries) { note = 'Das Spiel antwortet nicht. Bitte kurz warten und die Seite dann selbst neu laden.'; draw(); return; }
                    s.tries = (s.tries || 0) + 1;
                    session.set(s);
                    note = `Neuer Versuch in ${RETRY.seconds} Sekunden (${s.tries} von ${RETRY.tries}) …`;
                    draw();
                    await sleep(RETRY.seconds * 1000);
                    if (active && !busy) location.replace(location.pathname);                      // neuer Abruf, schickt kein Formular erneut ab
                }

                // ---------- Alarmieren und weiter ----------
                function leaving(problem) {
                    busy = true; note = ''; draw();
                    setTimeout(() => { busy = false; note = problem; draw(); }, 8000);             // nur sichtbar, wenn die Seite stehen bleibt
                }
                function alarm() {
                    const s = session.get();
                    if (!s || busy || finished()) return;
                    if (choosing) { wanted = true; draw(); return; }                               // vormerken, choose() alarmiert dann
                    if (!checked().length) { note = 'Es ist noch kein Fahrzeug gewählt.'; draw(); return; }
                    // Zu schnell: genau einen Alarm vormerken, egal wie oft S noch kommt
                    const rest = getFilter().pause * 1000 - (Date.now() - s.last);
                    if (rest > 0) {
                        if (wanted) return;
                        wanted = true; note = ''; draw();
                        timer = setTimeout(() => { if (wanted && active) { wanted = false; alarm(); draw(); } }, rest);
                        return;
                    }
                    const following = next()[0];
                    const field = document.getElementById('next_mission_id');
                    if (following && field) field.value = following.id;                            // sagt dem Spiel, welcher Einsatz danach kommt
                    s.done.push(id); s.last = Date.now();
                    session.set(s);
                    leaving('Die Seite hat nicht gewechselt. Bitte prüfen, ob alarmiert wurde.');
                    own = true;
                    try { alarmBtn.click(); } finally { own = false; }
                }
                function doSkip() {
                    const s = session.get();
                    if (!s || busy) return;
                    const following = next()[0];
                    if (!following) { note = home() ? 'Kein weiterer Einsatz offen.' : ''; draw(); return; }
                    if (!s.done.includes(id)) { s.skipped.push(id); session.set(s); }
                    wanted = false; clearTimeout(timer);                                           // Überspringen hebt ein vorgemerktes S auf
                    leaving('Der nächste Einsatz ließ sich nicht öffnen.');
                    location.href = '/missions/' + following.id;
                }

                // ---------- Bedienung: nur echte Klicks und Tastendrücke ----------
                go.addEventListener('click', e => { if (e.isTrusted) alarm(); });
                skip.addEventListener('click', e => { if (e.isTrusted) doSkip(); });
                again.addEventListener('click', () => {
                    if (frUsed && document.getElementById('frrAlertButton')) { location.reload(); return; }   // choose() läuft nach dem Laden erneut
                    checked().forEach(b => b.click());                                             // alte Auswahl abwählen
                    choose();
                });
                quit.addEventListener('click', () => { session.end(); stop(); });

                // Die Knöpfe des Spiels: Scripte dürfen sie hier nicht drücken. Drückst du selbst auf Alarmieren, übernimmt der Helfer,
                // damit danach der nächste Einsatz aus der Liste kommt.
                const ALARM = '#mission_alarm_btn, #alert_next_btn, .alert_next, .alert_next_alliance';
                ctx.on(window, 'click', e => {
                    if (!active || own) return;
                    const isAlarm = e.target.closest?.(ALARM);
                    if (!isAlarm && !(e.target.closest?.('#mission_next_mission_btn') && !e.isTrusted)) return;
                    if (isAlarm && e.isTrusted && !busy && finished()) return;                     // schon dabei: echter Klick geht ans Spiel
                    e.preventDefault();
                    e.stopImmediatePropagation();
                    if (isAlarm && e.isTrusted) alarm();
                }, true);

                // Tasten abfangen, bevor das Spiel oder andere Scripte sie sehen
                const typing = t => t.closest?.('input:not([type="checkbox"]):not([type="radio"]), textarea, select, [contenteditable="true"]');
                ['keydown', 'keypress', 'keyup'].forEach(type => ctx.on(window, type, e => {
                    if (!active || !e.isTrusted || !e.key || e.ctrlKey || e.altKey || e.metaKey || typing(e.target)) return;
                    const k = e.key.toLowerCase();
                    if (k !== KEY_ALARM && k !== KEY_SKIP) return;
                    e.preventDefault();
                    e.stopImmediatePropagation();
                    if (type !== 'keydown' || e.repeat) return;  // gehaltene Taste zählt nur einmal
                    if (k === KEY_ALARM) alarm(); else doSkip();
                }, true));

                ctx.interval(draw, 1000);                        // Auswahl und Zähler auffrischen
                draw();
                if (overloaded) retry(); else { const s = session.get(); if (s?.tries) { s.tries = 0; session.set(s); } choose(); }
                window.focus();                                  // damit die Tasten sofort hier ankommen
            }

            const mission = location.pathname.match(/^\/missions\/(\d+)/);
            if (!mission) { mainWindow(); return; }
            // Neustart mit dem Einsatz, der hier schon offen ist: Der Browser ändert dann nur die Adresse und lädt nicht neu
            ctx.on(window, 'hashchange', () => { if (location.hash === START_HASH) location.reload(); });
            missionWindow(mission[1]);
        },
    });

    // ======================================================================
    // MODUL 22: Freigabenwert
    // ======================================================================
    // KURZ ERKLÄRT
    //   Was es tut:   Zeigt neben der Sortierung der Einsatzliste, wie viel deine Einsätze ungefähr wert sind.
    //   Wann es lädt: Die gemeinsame Einsatzliste (höchstens einmal in 24 Stunden), sonst nichts.
    //   Braucht:      nichts
    //   Anpassbar:    LABEL, LABEL_MINE, LABEL_OWN (Suche nach "★ ANPASSBAR")
    // ======================================================================
/*
 * WAS ES TUT
 *  Drei Felder, jeweils mit dem addierten durchschnittlichen Verdienst und der Zahl der Einsätze:
 *  1. Freigegeben: deine eigenen Einsätze, die du im Verband freigegeben hast (grün in der Liste).
 *  2. Beteiligt: alle Einsätze, bei denen du mit mindestens einem Fahrzeug dabei bist (Personen-Symbol in der Liste),
 *     egal ob eigener Einsatz oder Freigabe aus dem Verband.
 *  3. Eigene: alle deine eigenen Einsätze, freigegeben oder nicht.
 *  Ein Einsatz kann in mehreren Feldern zählen.
 *  Die Filter-Knöpfe des Spiels spielen keine Rolle, auch gerade ausgeblendete Einsätze zählen mit.
 *
 * GUT ZU WISSEN
 *  - Es ist ein grober Wert: Das Spiel nennt nur Durchschnittswerte, der echte Verdienst schwankt.
 *  - Reine Rettungsdienst-Einsätze haben dort keinen Wert. Wie viele das sind, steht im Hinweis, wenn du mit der Maus darauf zeigst.
 */
    register({
        id: 'freigabenwert',
        name: 'Freigabenwert',
        description: 'Zeigt neben der Sortierung der Einsatzliste den ungefähren Wert deiner freigegebenen Einsätze, aller Einsätze mit deinen Fahrzeugen und aller eigenen Einsätze.',
        where: 'Hauptseite (Einsatzliste)',
        standalone: '#lss-freigabenwert',
        match: loc => IS_TOP && loc.pathname === '/',

        init(ctx) {
            // ★ ANPASSBAR: Texte vor den Werten.
            const LABEL = 'Freigegeben';
            const LABEL_MINE = 'Beteiligt';
            const LABEL_OWN = 'Eigene';
            const ENTRIES = '[id^="mission_list"] .missionSideBarEntry[id^="mission_"]';

            let list = null;                     // gemeinsame Einsatzliste (Einsatzart -> Eintrag mit credits), null = noch nicht geladen

            function count() {
                const seen = new Set();
                const shared = { n: 0, sum: 0, unknown: 0 }, mine = { n: 0, sum: 0, unknown: 0 }, all = { n: 0, sum: 0, unknown: 0 };
                document.querySelectorAll(ENTRIES).forEach(el => {
                    const id = ctx.game.missionId(el);
                    if (!id || seen.has(id) || el.classList.contains('mission_deleted')) return;
                    seen.add(id);
                    const own = !el.closest('[id^="mission_list"]').id.includes('alliance');
                    const isShared = own && document.getElementById('mission_panel_' + id)?.classList.contains('panel-success');
                    const isMine = ctx.game.joined(id);
                    if (!own && !isMine) return;
                    const v = ctx.game.value(el, list);
                    [isShared && shared, isMine && mine, own && all].filter(Boolean).forEach(x => {
                        x.n++;
                        if (v === null) x.unknown++; else x.sum += v;
                    });
                });
                return { shared, mine, all };
            }

            // ---------- Anzeige ----------
            const box = document.createElement('span');
            box.id = 'lss-freigabenwert';
            const field = color => {
                const el = document.createElement('span');
                el.className = 'label ' + color;
                el.style.cssText = 'display:inline-block;margin:2px 0 2px 4px;padding:4px 6px;font-size:12px;line-height:1.2;vertical-align:middle;white-space:nowrap;cursor:help';
                box.append(el);
                return el;
            };
            const sharedEl = field('label-success'), mineEl = field('label-primary'), allEl = field('label-default');

            // Das Dropdown zum Sortieren, vom Spiel oder vom LSS-Manager. Sonst neben die Filter-Knöpfe, notfalls über die Liste.
            let sortMenu = null;                 // gefundenes Dropdown, spart die Suche beim nächsten Mal
            function place() {
                if (sortMenu?.isConnected && sortMenu.nextElementSibling === box) return true;
                const body = document.getElementById('missions-panel-body');
                const area = document.getElementById('missions_outer') || document.getElementById('missions') || body?.parentElement;
                if (!area) return false;
                const menus = [...area.querySelectorAll('select, .dropdown, .btn-group')]
                    .filter(x => !body?.contains(x) && (x.matches('select') || x.querySelector('.dropdown-toggle, [data-toggle="dropdown"], .dropdown-menu')));
                const about = x => [x.id, x.className, x.title, x.getAttribute('aria-label'), x.textContent, x.innerHTML.match(/(?:id|class|title)="[^"]*sort[^"]*"/i)?.[0]].join(' ');
                const sort = menus.find(x => /sort/i.test(about(x))) || menus.find(x => /credits|verdienst|alter\b|älteste|neueste/i.test(about(x)));
                sortMenu = sort || null;
                const anchor = sort || area.querySelector('.mission-participation-filters') || [...area.querySelectorAll('.missions-panel-main .mission_selection')].pop();
                if (anchor) { if (anchor.nextElementSibling !== box) anchor.after(box); }
                else if (body && body.previousElementSibling !== box) body.before(box);
                return box.isConnected;
            }

            const full = n => n.toLocaleString('de-DE');
            const rough = n => n >= 1e6 ? (n / 1e6).toLocaleString('de-DE', { maximumFractionDigits: 2 }) + ' Mio.' : full(n);
            function show(el, label, what, { n, sum, unknown }) {
                const text = `${label}: ≈ ${rough(sum)} (${full(n)})`;
                if (el.textContent !== text) el.textContent = text;
                el.title = [`${full(n)} ${what}`, `Durchschnittlicher Verdienst zusammen: ${full(sum)} Credits`,
                    unknown && `${full(unknown)} davon ohne Wertangabe, z. B. reine Rettungsdienst-Einsätze`,
                    'Grober Wert laut „Mögliche Einsätze“'].filter(Boolean).join('\n');
            }
            function draw() {
                if (!box.isConnected && !place()) return;
                const { shared, mine, all } = count();
                show(sharedEl, LABEL, 'eigene Einsätze im Verband freigegeben', shared);
                show(mineEl, LABEL_MINE, 'Einsätze mit mindestens einem Fahrzeug von dir (eigene und Verband)', mine);
                show(allEl, LABEL_OWN, 'eigene Einsätze insgesamt, freigegeben oder nicht', all);
            }

            // Gerechnet wird, wenn sich die Liste ändert, zur Sicherheit zusätzlich einmal pro Minute
            let stopped = false, drawn = 0;
            const update = () => { drawn = Date.now(); draw(); };
            async function tick() {
                if (document.hidden) return;
                const had = box.isConnected;
                place();                         // das Dropdown kann später dazukommen
                if (!had || Date.now() - drawn > 60000) update();
                const fresh = await ctx.api.missions();
                if (stopped || !fresh || fresh === list) return;
                list = fresh;
                update();
            }
            ctx.onCleanup(() => { stopped = true; box.remove(); });
            tick();
            ctx.onMissions(update, { classes: true });
            ctx.interval(tick, 5000);
            ctx.on(document, 'visibilitychange', tick);
        },
    });

    // ======================================================================
    // MODUL 23: Mitglieder-Karte
    // ======================================================================
    // KURZ ERKLÄRT
    //   Was es tut:   Feld im Filter-Menü der Landkarte, unter "Gebäude von Verbandsmitgliedern": Namen wählen, die Karte zeigt dessen Gebäude.
    //                 Solange ein Mitglied gewählt ist, hat der Knopf des Menüs einen roten Rand.
    //                 "nur" blendet alles andere auf der Karte aus (andere Gebäude, Einsätze, Fahrzeuge), solange ein Mitglied gewählt ist.
    //   Wann es lädt: Die Mitgliederliste beim ersten Klick ins Feld, die Gebäude eines Mitglieds, wenn du es auswählst (eine Abfrage,
    //                 5 Minuten gemerkt). Sonst nichts.
    //   Braucht:      die normale Karte des Spiels (Leaflet). Mit Apple Maps geht es nicht.
    //   Anpassbar:    MAX_ICONS (Suche nach "★ ANPASSBAR")
    register({
        id: 'mitglieder-karte',
        name: 'Mitglieder-Karte',
        description: 'Zusätzliches Feld im Filter-Menü der Landkarte: zeigt die Gebäude eines einzelnen Verbandsmitglieds, auf Wunsch ohne alles andere.',
        where: 'Hauptseite (Landkarte)',
        match: loc => IS_TOP && loc.pathname === '/',

        init(ctx) {
            // ★ ANPASSBAR: bis zu so vielen Gebäuden im Kartenausschnitt werden Symbole gezeichnet, darüber Punkte (sonst ruckelt die Karte).
            const MAX_ICONS = 800;
            const KEEP_MS = 5 * 60000;
            const ID = 'lsstb-mitglieder-karte', ONLY = 'lsstb-mk-only', ACTIVE = 'lsstb-mk-active';
            const h = ctx.dom.h;

            ctx.addStyle(`
                #${ID} { padding:4px 6px; font-size:12px; line-height:1.4; white-space:nowrap; list-style:none; }
                #${ID}.leaflet-control { background:#fff; color:#333; border-radius:4px; box-shadow:0 1px 5px rgba(0,0,0,.5); }
                .${ACTIVE} { box-shadow:0 0 0 3px #d9230f !important; }
                #${ID} input[type=text] { width:150px; height:24px; padding:2px 5px; color:#333; background:#fff; border:1px solid #aaa; border-radius:3px; }
                #${ID} button { height:24px; padding:0 7px; color:#333; background:#eee; border:1px solid #aaa; border-radius:3px; }
                #${ID} label { display:inline-block !important; width:auto; margin:0 0 0 5px; padding:0; font-weight:normal; cursor:pointer; }
                #${ID} label input { margin:0 3px 0 0; vertical-align:middle; }
                #${ID} .info:empty { display:none; }
                .lsstb-mk-icon { translate:-50% -100%; }
                .${ONLY} .leaflet-marker-pane, .${ONLY} .leaflet-shadow-pane, .${ONLY} .leaflet-overlay-pane > canvas { display:none !important; }
            `);

            let map = null, control = null, group = null, dots = null, gameCanvas = null;
            let members = null, chosen = null, buildings = [], only = !!ctx.get('only', true), stopped = false;

            // ---------- Bedienfeld ----------
            const names = h('datalist', { id: ID + '-namen' });
            const input = h('input', { type: 'text', placeholder: 'Mitglied im Verband …', autocomplete: 'off', title: 'Name eingeben oder auswählen: Die Karte zeigt die Gebäude dieses Mitglieds' });
            input.setAttribute('list', names.id);
            const clear = h('button', { type: 'button', textContent: '✕', title: 'Filter aufheben' });
            const onlyBox = h('input', { type: 'checkbox', checked: only });
            const info = h('div', { className: 'info' });
            const box = h('li', { id: ID }, input, ' ', clear,
                h('label', { title: 'Alles andere auf der Karte ausblenden (andere Gebäude, Einsätze, Fahrzeuge), solange ein Mitglied gewählt ist' }, onlyBox, 'nur'), names, info);
            const say = text => { info.textContent = text; };

            async function loadMembers() {
                try {
                    const d = await ctx.api.cached('allianceinfo', 10 * 60000, () => ctx.http.json('/api/allianceinfo'));
                    if (!Array.isArray(d?.users)) throw new Error('keine Mitgliederliste');
                    if (members === d.users) return true;
                    members = d.users;
                    names.replaceChildren(...[...members].sort((a, b) => a.name.localeCompare(b.name, 'de')).map(u => h('option', { value: u.name })));
                    return true;
                } catch (e) {
                    ctx.warn('Mitglieder nicht ladbar:', e);
                    if (!stopped) say('Mitgliederliste nicht ladbar');
                    return !!members;
                }
            }

            // ---------- Karte ----------
            // Bei der Canvas-Karte des Spiels reagieren auch unsichtbare Symbole auf die Maus, deshalb dort die Mausereignisse abhängen
            function hideRest(on) {
                const el = map.getContainer();
                if (el.classList.contains(ONLY) === on) return;
                el.classList.toggle(ONLY, on);
                if (on) map.eachLayer(l => { if (l._latlngsIdx && l._onClick) gameCanvas = l; });
                if (!gameCanvas) return;
                map[on ? 'off' : 'on']({ click: gameCanvas._onClick, mousemove: gameCanvas._onMouseMove }, gameCanvas);
                if (!on) gameCanvas = null;
            }

            function draw() {
                if (!group) return;
                group.clearLayers();
                const area = map.getBounds().pad(0.2);
                const seen = buildings.filter(b => area.contains([b.latitude, b.longitude]));
                const asDots = seen.length > MAX_ICONS;
                if (!asDots) dots.remove();                  // sonst liegt eine leere Fläche über der Karte
                seen.forEach(b => {
                    const pos = [b.latitude, b.longitude];
                    const marker = asDots || !b.icon
                        ? window.L.circleMarker(pos, { renderer: dots, pane: ID + '-punkte', radius: 4, weight: 1, color: '#fff', fillColor: '#d9230f', fillOpacity: 0.9 })
                        : window.L.marker(pos, { pane: ID + '-symbole', icon: window.L.icon({ iconUrl: b.icon, className: 'lsstb-mk-icon' }) });
                    marker.bindTooltip(() => h('span', {}, b.name || ''))       // als Text, Namen stammen von Mitspielern
                        .on('click', () => window.lightboxOpen('/buildings/' + b.id))
                        .addTo(group);
                });
            }

            function show(user, list) {
                chosen = user;
                buildings = list;
                markButton();
                hideRest(only && list.length > 0);
                draw();
            }

            async function choose() {
                const text = input.value.trim().toLowerCase();
                if (!text) { say(''); show(null, []); return; }
                if (!await loadMembers() || stopped) return;
                if (input.value.trim().toLowerCase() !== text) return;           // inzwischen anders gewählt
                const user = members.find(u => u.name.toLowerCase() === text);
                if (!user) { show(null, []); say('Kein Mitglied mit diesem Namen'); return; }
                if (chosen && chosen.id === user.id) return;
                show(null, []);
                chosen = user;
                say('Gebäude werden geladen …');
                try {
                    const list = await ctx.api.cached('memberBuildings.' + user.id, KEEP_MS, async () => {
                        const d = await ctx.http.json('/building/buildings_json?user_to_load_id=' + user.id);
                        if (!Array.isArray(d?.buildings)) throw new Error('Unerwartetes Format der Gebäudeliste');
                        return d.buildings.filter(b => Number(b.user_id) === Number(user.id))
                            .map(b => ({ id: b.id, name: b.name, icon: b.icon, latitude: Number(b.latitude), longitude: Number(b.longitude) }))
                            .filter(b => Number.isFinite(b.latitude) && Number.isFinite(b.longitude));
                    });
                    if (stopped || chosen !== user) return;
                    say(list.length ? `${user.name}: ${list.length.toLocaleString('de-DE')} Gebäude` : `${user.name}: keine Gebäude sichtbar`);
                    show(user, list);
                    // unten Platz lassen, falls das Bedienfeld dort liegt, sonst verdeckt es Gebäude
                    if (list.length) map.fitBounds(list.map(b => [b.latitude, b.longitude]), { paddingTopLeft: [30, 50], paddingBottomRight: [30, control ? 85 : 30], maxZoom: 13 });
                } catch (e) {
                    ctx.warn('Gebäude nicht ladbar:', e);
                    if (stopped || chosen !== user) return;
                    chosen = null;                           // gleiche Auswahl darf es noch einmal versuchen
                    say('Gebäude nicht ladbar');
                }
            }

            ctx.on(input, 'focus', loadMembers);
            ctx.on(input, 'change', choose);
            ctx.on(input, 'input', () => {                   // Auswahl aus der Liste gilt sofort, nicht erst beim Verlassen des Feldes
                if (!input.value || members?.some(u => u.name === input.value)) choose();
            });
            ctx.on(input, 'keydown', e => { e.stopPropagation(); if (e.key === 'Enter') choose(); });
            ctx.on(clear, 'click', () => { input.value = ''; choose(); });
            ctx.on(onlyBox, 'change', () => {
                only = onlyBox.checked;
                ctx.set('only', only);
                hideRest(only && buildings.length > 0);
            });

            // Das Filter-Menü des Spiels meldet jede geänderte Checkbox an den Server, "nur" gehört nicht dazu
            ctx.on(box, 'change', e => e.stopPropagation());

            // ---------- Platz im Filter-Menü ----------
            // Neues Menü des Spiels, sonst die ältere Ebenen-Auswahl. Gibt es keins von beiden, kommt das Feld unten links auf die Karte.
            let tries = 0;
            const button = () => document.getElementById('dropdownMapFiltersBtn') || map.getContainer().querySelector('.leaflet-control-layers');
            function markButton() { button()?.classList.toggle(ACTIVE, buildings.length > 0); }
            function place() {
                if (!map || (box.isConnected && !control)) return;
                const menu = document.getElementById('map_filters');
                const ready = menu?.firstElementChild ? menu : map.getContainer().querySelector('.leaflet-control-layers-list');
                if (ready) {
                    control?.remove();
                    control = null;
                    box.className = 'filter_list__element filter_list__element--second';
                    const after = ready === menu && document.getElementById('alliance_members')?.closest('#map_filters > li');
                    if (after) after.after(box); else ready.append(box);
                    markButton();
                } else if (!control && ++tries > 5) {
                    box.className = '';
                    control = window.L.control({ position: 'bottomleft' });
                    control.onAdd = () => box;
                    control.addTo(map);
                }
            }

            // Die Karte kann später fertig werden als dieses Script
            function attach() {
                const L = window.L, m = window.map;
                if (map || !L || !L.Map || !(m instanceof L.Map)) return;
                map = m;
                [['-punkte', 590], ['-symbole', 610]].forEach(([name, z]) => { (map.getPane(ID + name) || map.createPane(ID + name)).style.zIndex = z; });
                dots = L.canvas({ pane: ID + '-punkte' });
                group = L.layerGroup().addTo(map);
                L.DomEvent.disableClickPropagation(box);
                L.DomEvent.disableScrollPropagation(box);
                map.on('moveend', draw);
            }
            attach();
            place();
            ctx.interval(() => { attach(); place(); }, 1000);     // das Menü kommt später dazu und kann neu aufgebaut werden
            ctx.onCleanup(() => {
                stopped = true;
                if (!map) return;
                hideRest(false);
                buildings = [];
                markButton();
                map.off('moveend', draw);
                group.remove();
                dots.remove();
                control?.remove();
                box.remove();
                [ID + '-punkte', ID + '-symbole'].forEach(p => { map.getPane(p)?.remove(); delete map.getPanes()[p]; });
            });
        },
    });

    // ======================================================================
    // MODUL 24: Verfallswarnung
    // ======================================================================
    // KURZ ERKLÄRT
    //   Was es tut:   Markiert in der Einsatzliste alle Einsätze, die in der kommenden Nacht verfallen: roter Balken und Hinweis mit Uhrzeit.
    //   Regel:        Das Spiel räumt ab 2 Uhr UTC auf (3 Uhr Winterzeit, 4 Uhr Sommerzeit) und löscht, was vor 2 Uhr UTC am Vortag entstanden ist.
    //                 Quelle: LSS-Team, zitiert im Forum (Thema 26856), genauso rechnet der LSS-Manager V4 (Modul extendedCallWindow).
    //                 Der Aufräumlauf dauert, ein Einsatz kann also auch erst etwas später verschwinden.
    //   Wann es lädt: Nie. Die Entstehungszeit steht schon in der Einsatzliste.
    //   Braucht:      nichts
    //   Anpassbar:    CLEANUP_HOUR_UTC und COLOR (Suche nach "★ ANPASSBAR")
    register({
        id: 'verfallswarnung',
        name: 'Verfallswarnung',
        description: 'Markiert in der Einsatzliste die Einsätze, die in der kommenden Nacht verfallen.',
        where: 'Hauptseite (Einsatzliste)',
        match: loc => IS_TOP && loc.pathname === '/',

        init(ctx) {
            // ★ ANPASSBAR: Stunde (UTC), ab der das Spiel alte Einsätze löscht. Nur ändern, wenn das Spiel die Regel ändert.
            const CLEANUP_HOUR_UTC = 2;
            // ★ ANPASSBAR: Farbe der Markierung.
            const COLOR = '#d9230f';
            const DAY = 24 * 36e5;
            const ATTR = 'data-lsstb-verfall';

            ctx.addStyle(`
                [${ATTR}] .panel-heading { box-shadow:inset 5px 0 0 ${COLOR}; }
                [${ATTR}] .panel-heading::after { display:table; margin-top:3px; padding:1px 6px; border-radius:3px; background:${COLOR}; color:#fff; font-size:11px; font-weight:bold; }
            `);

            const textStyle = ctx.addStyle('');              // Hinweistext mit Uhrzeit, siehe mark()

            // Beginn des nächsten Aufräumens. Gelöscht wird dann, was mindestens 24 Stunden davor entstanden ist.
            function nextCleanup() {
                const d = new Date();
                d.setUTCHours(CLEANUP_HOUR_UTC, 0, 0, 0);
                return d.getTime() <= Date.now() ? d.getTime() + DAY : d.getTime();
            }

            // Entstehungszeit in Millisekunden, null = unbekannt. Bei Freigaben zählt nicht die Freigabe ("age"), sondern die Entstehung.
            const born = new Map();
            function createdAt(el) {
                if (born.has(el.id)) return born.get(el.id);
                let t = null;
                try {
                    const raw = JSON.parse(el.getAttribute('data-sortable-by')).created_at;
                    const n = Number(raw);
                    t = Number.isFinite(n) ? (n < 1e11 ? n * 1000 : n) : Date.parse(raw);     // das Spiel rechnet in Sekunden
                } catch (e) { /* unbekannt */ }
                if (!(t > 0)) return null;
                born.set(el.id, t);
                return t;
            }

            function mark() {
                const next = nextCleanup();
                const time = new Date(next).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
                const css = `[${ATTR}] .panel-heading::after { content:'⏳ verfällt heute Nacht ab ${time} Uhr'; }`;
                if (textStyle.textContent !== css) textStyle.textContent = css;
                const seen = new Set();
                document.querySelectorAll('.missionSideBarEntry[id^="mission_"]').forEach(el => {
                    seen.add(el.id);
                    const t = createdAt(el);
                    if (t !== null && t < next - DAY) { if (!el.hasAttribute(ATTR)) el.setAttribute(ATTR, ''); }
                    else if (el.hasAttribute(ATTR)) el.removeAttribute(ATTR);
                });
                born.forEach((_, id) => { if (!seen.has(id)) born.delete(id); });
            }
            mark();
            ctx.onMissions(mark);
            ctx.interval(mark, 60000);                       // nach dem Aufräumen gilt die nächste Nacht
            ctx.on(document, 'visibilitychange', () => { if (!document.hidden) mark(); });
            ctx.onCleanup(() => {
                document.querySelectorAll(`[${ATTR}]`).forEach(el => el.removeAttribute(ATTR));
            });
        },
    });

    // ======================================================================
    // MODUL 25: Credits-Knick
    // ======================================================================
    // KURZ ERKLÄRT
    //   Was es tut:   Sucht in deiner Einsatzliste den Betrag, ab dem sich Einsätze lohnen, und trennt sie vom Kleinkram.
    //                 Lohnende Einsätze bekommen rechts einen grünen Balken. Ein Klick auf den Knopf blendet den Kleinkram aus.
    //                 Gerechnet wird nur mit deinen eigenen Einsätzen. Verbandseinsätze und geplante bleiben unmarkiert und immer sichtbar.
    //                 Trägst du einen eigenen Betrag ein, siehst du, wie viele Einsätze mindestens so viel bringen und wie viele Credits das sind.
    //   Rechnung:     Einsätze nach Verdienst sortieren und aufsummieren. Der Knick ist die Stelle, an der die Kurve am weitesten über der
    //                 gleichmäßigen Verteilung liegt. Das ist genau dort, wo ein Einsatz unter den Durchschnitt der Liste fällt.
    //                 Statt "Knick" geht auch ein fester Anteil: die wertvollsten Einsätze, die zusammen 70, 80 oder 90 % der Credits bringen.
    //   Wann es lädt: Die gemeinsame Einsatzliste (höchstens einmal in 24 Stunden), sonst nichts.
    //   Braucht:      nichts
    //   Anpassbar:    MIN_MISSIONS und COLOR (Suche nach "★ ANPASSBAR")
    register({
        id: 'credits-knick',
        name: 'Credits-Knick',
        description: 'Berechnet aus deinen eigenen Einsätzen, ab welchem Verdienst die meisten Credits zusammenkommen, markiert diese Einsätze und blendet auf Klick den Kleinkram aus. Auch mit eigenem Betrag.',
        where: 'Hauptseite (Einsatzliste)',
        match: loc => IS_TOP && loc.pathname === '/',

        init(ctx) {
            // ★ ANPASSBAR: unter so vielen Einsätzen mit bekanntem Wert wird nichts berechnet, der Schnitt wäre Zufall.
            const MIN_MISSIONS = 10;
            // ★ ANPASSBAR: Farbe der Markierung.
            const COLOR = '#3c9a3c';
            const ID = 'lsstb-credits-knick', ATTR = 'data-lsstb-knick';
            // Nur die Liste der eigenen Notfälle, wie der rote Zähler des Spiels: ohne Verband, geplante ("sicherheitswache") und Krankentransporte
            const OWN = '[id^="mission_list"]:not([id*="alliance"]):not([id*="sicherheitswache"]):not([id*="krankentransport"]) .missionSideBarEntry[id^="mission_"]';
            const h = ctx.dom.h, num = n => Math.round(n).toLocaleString('de-DE');
            const short = n => (n >= 1e6 ? (n / 1e6).toLocaleString('de-DE', { maximumFractionDigits: 2 }) + ' Mio.' : num(n));

            ctx.addStyle(`
                #${ID} { display:inline-block; margin:2px 0 2px 4px; white-space:nowrap; }
                #${ID} select { height:22px; padding:0 2px; font-size:12px; color:#333; background:#fff; border:1px solid #ccc; border-radius:3px; vertical-align:middle; }
                #${ID} input { width:72px; height:22px; padding:0 4px; font-size:12px; text-align:right; color:#333; background:#fff; border:1px solid #ccc; border-radius:3px; vertical-align:middle; }
                [${ATTR}="top"] > .panel { border-right:5px solid ${COLOR}; }
            `);
            const hideStyle = ctx.addStyle('');

            let list = null, hide = !!ctx.get('hide', false), mode = String(ctx.get('mode', 'knick'));
            let stopped = false;

            const button = h('button', { type: 'button' });
            const select = h('select', { title: 'Wie der Schnitt berechnet wird' },
                ...[['knick', 'Knick'], ['70', '70 %'], ['80', '80 %'], ['90', '90 %'], ['wert', 'ab Betrag']].map(([value, text]) => h('option', { value, textContent: text })));
            select.value = mode;
            if (!select.value) select.value = mode = 'knick';
            // Eigener Betrag, 0 = keiner eingetragen
            let own = Number(ctx.get('own', 0)) || 0;
            if (mode === 'wert' && !own) select.value = mode = 'knick';
            const input = h('input', { type: 'text', inputMode: 'numeric', placeholder: 'ab Credits', value: own ? num(own) : '',
                title: 'Eigener Betrag, z. B. 5000: zeigt, wie viele Einsätze mindestens so viel bringen. Leer = wieder automatisch' });
            const box = h('span', { id: ID }, button, ' ', select, ' ', input);

            // Kleinster Betrag, der noch lohnt. null = zu wenige Einsätze
            function threshold(values) {
                if (mode === 'wert') return values.length ? own : null;
                if (values.length < MIN_MISSIONS) return null;
                const sorted = [...values].sort((a, b) => b - a);
                const total = sorted.reduce((a, b) => a + b, 0);
                if (mode === 'knick') return total / sorted.length;
                let sum = 0;
                return sorted.find(v => (sum += v) >= total * Number(mode) / 100) ?? sorted[sorted.length - 1];
            }

            function place() {
                if (box.isConnected) return true;
                const area = document.getElementById('missions-panel-body');
                if (!area) return false;
                const last = document.getElementById('lsstb-einsatzfilter') || [...document.querySelectorAll('.missions-panel-main .mission_selection')].pop();
                if (last) last.after(box); else area.before(box);
                return true;
            }

            function draw() {
                if (stopped || !place()) return;
                const found = new Map();                     // Nummer -> { els, value }, jeder Einsatz zählt einmal
                document.querySelectorAll(OWN).forEach(el => {
                    const id = ctx.game.missionId(el);
                    // Erledigte Einsätze lässt das Spiel versteckt in der Liste stehen
                    if (!id || el.classList.contains('mission_deleted')) {
                        el.removeAttribute(ATTR);
                        return;
                    }
                    const hit = found.get(id);
                    if (hit) hit.els.push(el); else found.set(id, { els: [el], value: ctx.game.value(el, list) });
                });
                const all = [...found.values()], known = all.filter(x => x.value > 0);
                const limit = threshold(known.map(x => x.value));
                all.forEach(x => {
                    // Einsätze ohne Wertangabe bekommen kein Merkmal und bleiben deshalb immer sichtbar
                    const mark = limit === null || !(x.value > 0) ? null : x.value >= limit ? 'top' : 'klein';
                    x.els.forEach(el => {
                        if (mark === null) el.removeAttribute(ATTR);
                        else if (el.getAttribute(ATTR) !== mark) el.setAttribute(ATTR, mark);
                    });
                });
                const css = hide && limit !== null ? `[${ATTR}="klein"] { display:none !important; }` : '';
                if (css !== hideStyle.textContent) {
                    hideStyle.textContent = css;
                    // Das Spiel zeichnet Einträge erst, wenn sie in Sicht kommen
                    try { window.missionScrollUpdate?.(); } catch (e) { /* dann beim nächsten Scrollen */ }
                }

                button.className = 'btn btn-xs ' + (css ? 'btn-success' : 'btn-default');
                button.disabled = limit === null;
                if (limit === null) {
                    button.textContent = 'Lohnend: –';
                    button.title = mode === 'wert' ? 'Gerade keine eigenen Einsätze mit bekanntem Verdienst' : `Erst ab ${MIN_MISSIONS} Einsätzen mit bekanntem Verdienst (gerade ${known.length})`;
                    return;
                }
                const top = known.filter(x => x.value >= limit), sum = a => a.reduce((s, x) => s + x.value, 0);
                const share = Math.round(sum(top) / sum(known) * 100);
                const from = mode === 'wert' ? own : Math.min(...top.map(x => x.value));
                button.textContent = `Lohnend ab ${num(from)}: ${num(top.length)} von ${num(all.length)} ≈ ${short(sum(top))} Credits (${share} %)`;
                counted = all;
                tip = [
                    `${num(top.length)} Einsätze bringen zusammen ≈ ${num(sum(top))} Credits (${share} %)`,
                    `Kleinkram: ${num(known.length - top.length)} Einsätze, ≈ ${num(sum(known) - sum(top))} Credits (${100 - share} %)`,
                    all.length > known.length && `${num(all.length - known.length)} ohne Verdienstangabe vom Spiel (z. B. reiner Rettungsdienst): nicht in den Prozenten, bleiben sichtbar`,
                    'Verbandseinsätze und geplante zählen nicht mit und bleiben sichtbar',
                    '', css ? 'Klick: Kleinkram wieder zeigen' : 'Klick: Kleinkram ausblenden',
                ].filter(x => x !== false).join('\n');
                button.title = tip;
            }

            // Wie viele der gezählten Einsätze gerade nicht zu sehen sind. Erst beim Zeigen mit der Maus berechnet, weil das Nachmessen der Liste Zeit kostet.
            let counted = [], tip = '';
            function explain() {
                if (button.disabled) return;
                const css = hideStyle.textContent;
                hideStyle.textContent = '';                  // den eigenen Filter nicht als "ausgeblendet" mitzählen
                const hidden = counted.filter(({ els }) => els.every(el => !el.getClientRects().length)).length;
                hideStyle.textContent = css;
                button.title = [
                    `Gezählt: ${num(counted.length)} eigene Einsätze`,
                    `Davon gerade durch Filter oder Suche ausgeblendet: ${num(hidden)}`, '', tip,
                ].join('\n');
            }

            ctx.on(button, 'click', () => { hide = !hide; ctx.set('hide', hide); draw(); });
            ctx.on(button, 'mouseenter', explain);
            function setMode(m) {
                select.value = mode = m;
                ctx.set('mode', mode);
                draw();
            }
            ctx.on(select, 'change', () => {
                if (select.value !== 'wert' || own) { setMode(select.value); return; }
                select.value = mode;                         // noch kein Betrag da: erst eintragen
                input.focus();
            });
            // Punkte und Leerzeichen sind erlaubt ("5.000"). Gilt schon beim Tippen, beim Verlassen wird die Zahl schön geschrieben.
            ctx.on(input, 'input', () => {
                own = Number(input.value.replace(/\D/g, '')) || 0;
                ctx.set('own', own);
                if (own) setMode('wert'); else if (mode === 'wert') setMode('knick');
            });
            ctx.on(input, 'change', () => { input.value = own ? num(own) : ''; });
            ctx.on(input, 'keydown', e => { e.stopPropagation(); if (e.key === 'Enter') input.blur(); });

            async function tick() {
                if (document.hidden) return;
                if (!box.isConnected) draw();
                const fresh = await ctx.api.missions();
                if (stopped || !fresh || fresh === list) return;
                list = fresh;
                draw();
            }
            tick();
            ctx.onMissions(draw, { classes: true });
            ctx.interval(tick, 5000);
            ctx.on(document, 'visibilitychange', tick);
            ctx.onCleanup(() => {
                stopped = true;
                box.remove();
                document.querySelectorAll(`[${ATTR}]`).forEach(el => el.removeAttribute(ATTR));
            });
        },
    });

    // ======================================================================
    // MODUL 26: Dashboard (Zusammenfassung, Statusübersicht, Gebäudeübersicht)
    // Nach dem Dashboard des LSS-Manager V4 (LSS-Manager-Team), CC BY-NC-SA 4.0, siehe LIZENZEN am Dateianfang.
    // ======================================================================
    // KURZ ERKLÄRT
    //   Was es tut:   Zeigt Gebäude und Fahrzeuge in Diagrammen, eine Tabelle Fahrzeugtyp × Status mit Fahrzeuglisten (S2/S6 umschaltbar,
    //                 auch für mehrere auf einmal) und alle Gebäude mit ihren Ausbauten.
    //   Wann es lädt: Erst beim Öffnen. Die Diagramme zeichnet das Modul selbst (SVG).
    //   Braucht:      Gemeinsamer Fahrzeugbestand (Fleet), Gebäudeliste, Typdaten.
    //   Anpassbar:    nichts im Code
    register({
        id: 'zusammenfassung',       // alte Kennung behalten, sonst geht die Ein/Aus-Einstellung verloren
        name: 'Dashboard',
        description: 'Zusammenfassung mit Diagrammen, Statusübersicht mit Fahrzeuglisten (S2/S6 umschaltbar) und Gebäudeübersicht mit Ausbauten.',
        where: 'Hauptseite (Spielmenü und Statuszähler)',
        standalone: '#lssdb-menu',
        match: loc => IS_TOP && loc.pathname === '/',

        init(ctx) {
            const BUILDING_CATEGORIES = {
                Feuerwehr: { color: '#ff2d2d', buildings: [0, 1, 18] },
                Rettungsdienst: { color: '#ffa500', buildings: [2, 3, 5, 12, 15, 20, 21, 25] },
                Polizei: { color: '#00ac00', buildings: [6, 8, 11, 13, 17, 19, 24, 29] },
                THW: { color: '#0000ff', buildings: [9, 10] },
                Seenotrettung: { color: '#87530a', buildings: [26, 27, 28] },
                Sonstiges: { color: '#02a18c', buildings: [4, 7, 14, 16, 22, 23] },
            };
            const VEHICLE_CATEGORIES = {
                Feuerwehr: { color: '#ff2d2d', vehicles: {
                    Löschfahrzeuge: [0, 1, 6, 7, 8, 9, 30, 37, 88, 89, 90],
                    Tanklöschfahrzeuge: [17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 87, 121],
                    Schlauchwagen: [11, 13, 14, 15, 16],
                    Sonderfahrzeuge: [2, 3, 4, 5, 10, 12, 27, 33, 34, 36, 53, 57, 114, 118, 120, 126, 128, 129, 166, 167, 185],
                    'WLF & Abrollbehälter': [46, 47, 48, 49, 54, 62, 71, 77, 78, 108, 116, 117, 119, 142, 169, 170, 178, 179, 180],
                    Anhänger: [115, 143, 168, 186],
                    Flughafenfeuerwehr: [75, 76],
                    Werkfeuerwehr: [83, 84, 85, 86],
                    Logistikfahrzeuge: [104, 105, 106, 107],
                    Netzersatzanlagen: [111, 113],
                    Verpflegung: [138, 139, 140, 141],
                    Bahnrettung: [162, 163, 164],
                    'Wald- und Vegetationsbrandbekämpfung': [187, 188, 189, 190, 191, 192],
                } },
                Rettungsdienst: { color: '#ffa500', vehicles: {
                    Rettungsdienstfahrzeuge: [28, 29, 55, 56, 73, 74, 97],
                    Rettungshubschrauber: [31, 157, 193],
                    KTW: [38],
                    'SEG-Fahrzeuge': [58, 59, 60],
                    Rettungshundefahrzeuge: [91],
                    Drohne: [127],
                    'BT & VPF': [130, 131, 132, 133],
                    Bergrettung: [149, 150, 151, 152, 153, 154, 155, 156, 157, 158],
                    TeSi: [171, 172, 173, 174, 175],
                } },
                Polizei: { color: '#00ac00', vehicles: {
                    Funkstreifenwagen: [32, 95, 98, 103, 184],
                    'Bereitschaftspolizei-Fahrzeuge': [35, 50, 51, 52, 72, 165],
                    Polizeihubschrauber: [61, 96, 156],
                    SEK: [79, 80],
                    MEK: [81, 82],
                    Diensthunde: [94],
                    Reiterstaffel: [134, 135, 136, 137],
                } },
                THW: { color: '#0000ff', vehicles: {
                    GKW: [39],
                    Notversorgung: [41, 110],
                    Zugtrupp: [40],
                    'Fachgruppe Räumen': [42, 43, 44, 45],
                    'Fachgruppe Ortung': [92, 93],
                    'Fachgruppe Wasserschaden/Pumpen': [100, 101, 102, 123],
                    'Schwere Bergung': [109],
                    Netzersatzanlagen: [112, 122],
                    'MTW-OV': [124],
                    'Tr UL': [125],
                    'Fachzug Führung und Kommunikation': [144, 145, 146, 147, 148],
                    'Logistik-Verpflegung': [176, 177, 178],
                    'Fachgruppe Brückenbau': [181, 182, 183],
                } },
                Wasserrettung: { color: '#02a18c', vehicles: {
                    'Rettungsdienst & Feuerwehr': [63, 64, 70],
                    THW: [65, 66, 67, 68, 69],
                } },
                Seenotrettung: { color: '#ac640a', vehicles: {
                    Boote: [159, 160],
                    Hubschrauber: [161],
                } },
            };

            // Wie viele Gebäude möglich sind. n = Zahl aller eigenen Gebäude
            const per25 = n => (n < 125 ? 4 : Math.floor(n / 25));
            const MAX_BUILDINGS = { 5: per25, 7: n => Math.floor(n / 10) + 1, 13: per25, 14: () => 1 };
            // Wie viele Ausbauten möglich sind, wenn es nicht einfach "je Gebäude" ist. Schlüssel: Gebäudetyp_Ausbau, c(typ) = Zahl der Gebäude
            const tenth = (a, b) => c => Math.floor((c(a) + c(b)) / 10);
            const MAX_EXTENSIONS = {
                '0_8': tenth(0, 18), '0_9': tenth(0, 18), '18_8': tenth(0, 18), '2_0': tenth(2, 20), '6_14': tenth(6, 19), '6_15': tenth(6, 19),
                '4_9': c => Math.floor(c(4) / 5), '16_10': c => Math.floor(c(16) / 5),
            };
            const STATUS_COLORS = { 1: '#5a97f3', 2: '#77dc81', 3: '#f3d470', 4: '#f58558', 5: '#ff0000', 6: '#000000', 7: '#ff8600', 9: '#f3d470' };
            // Font Awesome Free 6 (CC BY 4.0): [Breite, Pfad]
            const ICONS = {
                'building': [384, 'M48 0C21.5 0 0 21.5 0 48L0 464c0 26.5 21.5 48 48 48l96 0 0-80c0-26.5 21.5-48 48-48s48 21.5 48 48l0 80 96 0c26.5 0 48-21.5 48-48l0-416c0-26.5-21.5-48-48-48L48 0zM64 240c0-8.8 7.2-16 16-16l32 0c8.8 0 16 7.2 16 16l0 32c0 8.8-7.2 16-16 16l-32 0c-8.8 0-16-7.2-16-16l0-32zm112-16l32 0c8.8 0 16 7.2 16 16l0 32c0 8.8-7.2 16-16 16l-32 0c-8.8 0-16-7.2-16-16l0-32c0-8.8 7.2-16 16-16zm80 16c0-8.8 7.2-16 16-16l32 0c8.8 0 16 7.2 16 16l0 32c0 8.8-7.2 16-16 16l-32 0c-8.8 0-16-7.2-16-16l0-32zM80 96l32 0c8.8 0 16 7.2 16 16l0 32c0 8.8-7.2 16-16 16l-32 0c-8.8 0-16-7.2-16-16l0-32c0-8.8 7.2-16 16-16zm80 16c0-8.8 7.2-16 16-16l32 0c8.8 0 16 7.2 16 16l0 32c0 8.8-7.2 16-16 16l-32 0c-8.8 0-16-7.2-16-16l0-32zM272 96l32 0c8.8 0 16 7.2 16 16l0 32c0 8.8-7.2 16-16 16l-32 0c-8.8 0-16-7.2-16-16l0-32c0-8.8 7.2-16 16-16z'],
                'chart-pie': [576, 'M304 240l0-223.4c0-9 7-16.6 16-16.6C443.7 0 544 100.3 544 224c0 9-7.6 16-16.6 16L304 240zM32 272C32 150.7 122.1 50.3 239 34.3c9.2-1.3 17 6.1 17 15.4L256 288 412.5 444.5c6.7 6.7 6.2 17.7-1.5 23.1C371.8 495.6 323.8 512 272 512C139.5 512 32 404.6 32 272zm526.4 16c9.3 0 16.6 7.8 15.4 17c-7.7 55.9-34.6 105.6-73.9 142.3c-6 5.6-15.4 5.2-21.2-.7L320 288l238.4 0z'],
                'check': [448, 'M438.6 105.4c12.5 12.5 12.5 32.8 0 45.3l-256 256c-12.5 12.5-32.8 12.5-45.3 0l-128-128c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0L160 338.7 393.4 105.4c12.5-12.5 32.8-12.5 45.3 0z'],
                'chevron-up': [512, 'M233.4 105.4c12.5-12.5 32.8-12.5 45.3 0l192 192c12.5 12.5 12.5 32.8 0 45.3s-32.8 12.5-45.3 0L256 173.3 86.6 342.6c-12.5 12.5-32.8 12.5-45.3 0s-12.5-32.8 0-45.3l192-192z'],
                'compress': [448, 'M160 64c0-17.7-14.3-32-32-32s-32 14.3-32 32l0 64-64 0c-17.7 0-32 14.3-32 32s14.3 32 32 32l96 0c17.7 0 32-14.3 32-32l0-96zM32 320c-17.7 0-32 14.3-32 32s14.3 32 32 32l64 0 0 64c0 17.7 14.3 32 32 32s32-14.3 32-32l0-96c0-17.7-14.3-32-32-32l-96 0zM352 64c0-17.7-14.3-32-32-32s-32 14.3-32 32l0 96c0 17.7 14.3 32 32 32l96 0c17.7 0 32-14.3 32-32s-14.3-32-32-32l-64 0 0-64zM320 320c-17.7 0-32 14.3-32 32l0 96c0 17.7 14.3 32 32 32s32-14.3 32-32l0-64 64 0c17.7 0 32-14.3 32-32s-14.3-32-32-32l-96 0z'],
                'expand': [448, 'M32 32C14.3 32 0 46.3 0 64l0 96c0 17.7 14.3 32 32 32s32-14.3 32-32l0-64 64 0c17.7 0 32-14.3 32-32s-14.3-32-32-32L32 32zM64 352c0-17.7-14.3-32-32-32s-32 14.3-32 32l0 96c0 17.7 14.3 32 32 32l96 0c17.7 0 32-14.3 32-32s-14.3-32-32-32l-64 0 0-64zM320 32c-17.7 0-32 14.3-32 32s14.3 32 32 32l64 0 0 64c0 17.7 14.3 32 32 32s32-14.3 32-32l0-96c0-17.7-14.3-32-32-32l-96 0zM448 352c0-17.7-14.3-32-32-32s-32 14.3-32 32l0 64-64 0c-17.7 0-32 14.3-32 32s14.3 32 32 32l96 0c17.7 0 32-14.3 32-32l0-96z'],
                'pencil': [512, 'M410.3 231l11.3-11.3-33.9-33.9-62.1-62.1L291.7 89.8l-11.3 11.3-22.6 22.6L58.6 322.9c-10.4 10.4-18 23.3-22.2 37.4L1 480.7c-2.5 8.4-.2 17.5 6.1 23.7s15.3 8.5 23.7 6.1l120.3-35.4c14.1-4.2 27-11.8 37.4-22.2L387.7 253.7 410.3 231zM160 399.4l-9.1 22.7c-4 3.1-8.5 5.4-13.3 6.9L59.4 452l23-78.1c1.4-4.9 3.8-9.4 6.9-13.3l22.7-9.1 0 32c0 8.8 7.2 16 16 16l32 0zM362.7 18.7L348.3 33.2 325.7 55.8 314.3 67.1l33.9 33.9 62.1 62.1 33.9 33.9 11.3-11.3 22.6-22.6 14.5-14.5c25-25 25-65.5 0-90.5L453.3 18.7c-25-25-65.5-25-90.5 0zm-47.4 168l-144 144c-6.2 6.2-16.4 6.2-22.6 0s-6.2-16.4 0-22.6l144-144c6.2-6.2 16.4-6.2 22.6 0s6.2 16.4 0 22.6z'],
                'sort-down': [320, 'M182.6 470.6c-12.5 12.5-32.8 12.5-45.3 0l-128-128c-9.2-9.2-11.9-22.9-6.9-34.9s16.6-19.8 29.6-19.8l256 0c12.9 0 24.6 7.8 29.6 19.8s2.2 25.7-6.9 34.9l-128 128z'],
                'sort-up': [320, 'M182.6 41.4c-12.5-12.5-32.8-12.5-45.3 0l-128 128c-9.2 9.2-11.9 22.9-6.9 34.9s16.6 19.8 29.6 19.8l256 0c12.9 0 24.6-7.8 29.6-19.8s2.2-25.7-6.9-34.9l-128-128z'],
                'sort': [320, 'M137.4 41.4c12.5-12.5 32.8-12.5 45.3 0l128 128c9.2 9.2 11.9 22.9 6.9 34.9s-16.6 19.8-29.6 19.8L32 224c-12.9 0-24.6-7.8-29.6-19.8s-2.2-25.7 6.9-34.9l128-128zm0 429.3l-128-128c-9.2-9.2-11.9-22.9-6.9-34.9s16.6-19.8 29.6-19.8l256 0c12.9 0 24.6 7.8 29.6 19.8s2.2 25.7-6.9 34.9l-128 128c-12.5 12.5-32.8 12.5-45.3 0z'],
                'users': [640, 'M144 0a80 80 0 1 1 0 160A80 80 0 1 1 144 0zM512 0a80 80 0 1 1 0 160A80 80 0 1 1 512 0zM0 298.7C0 239.8 47.8 192 106.7 192l42.7 0c15.9 0 31 3.5 44.6 9.7c-1.3 7.2-1.9 14.7-1.9 22.3c0 38.2 16.8 72.5 43.3 96c-.2 0-.4 0-.7 0L21.3 320C9.6 320 0 310.4 0 298.7zM405.3 320c-.2 0-.4 0-.7 0c26.6-23.5 43.3-57.8 43.3-96c0-7.6-.7-15-1.9-22.3c13.6-6.3 28.7-9.7 44.6-9.7l42.7 0C592.2 192 640 239.8 640 298.7c0 11.8-9.6 21.3-21.3 21.3l-213.3 0zM224 224a96 96 0 1 1 192 0 96 96 0 1 1 -192 0zM128 485.3C128 411.7 187.7 352 261.3 352l117.3 0C452.3 352 512 411.7 512 485.3c0 14.7-11.9 26.7-26.7 26.7l-330.7 0c-14.7 0-26.7-11.9-26.7-26.7z'],
                'xmark': [384, 'M342.6 150.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L192 210.7 86.6 105.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L146.7 256 41.4 361.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L192 301.3 297.4 406.6c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L237.3 256 342.6 150.6z'],
            };

            // ---------- Daten: alles aus dem gemeinsamen Kern der Toolbox ----------
            const D = { buildings: [], byId: new Map(), bTypes: {}, vTypes: {}, vehicles: Fleet.vehicles };
            const sleep = ms => new Promise(r => setTimeout(r, ms));
            const byCaption = (a, b) => (a.caption < b.caption ? -1 : a.caption > b.caption ? 1 : 0);
            const num = n => Number(n).toLocaleString('de-DE');
            const vName = t => D.vTypes[t]?.caption ?? `Fahrzeugtyp ${t}`;
            const bName = t => D.bTypes[t]?.caption ?? `Gebäudetyp ${t}`;
            const vColor = t => D.vTypes[t]?.color ?? '#808080';
            const bColor = t => D.bTypes[t]?.color ?? '#808080';
            const ofType = t => D.buildings.filter(b => b.building_type === t);
            const isDispatch = t => !!D.bTypes[t]?.isDispatchCenter;
            let bCats = {}, vCats = {};
            let onStatus = null;                                         // Reiter, der bei neuen Status neu zeichnet
            let onBack = null;                                           // Esc geht zuerst hierhin zurück, statt das Fenster zu schließen
            let startStatus = 0;                                         // vom Statuszähler: gleich die Liste dieses Status zeigen

            async function load() {
                const [buildings, bTypes, vTypes] = await Promise.all([ctx.api.buildings(), ctx.api.buildingTypes(), ctx.api.vehicleTypes(), Fleet.load()]);
                Object.assign(D, { buildings, bTypes, vTypes, byId: new Map(buildings.map(b => [b.id, b])) });
                // Neue Typen, die noch in keiner Kategorie stehen, sollen nicht einfach fehlen
                bCats = structuredClone(BUILDING_CATEGORIES);
                vCats = structuredClone(VEHICLE_CATEGORIES);
                const knownB = new Set(Object.values(bCats).flatMap(c => c.buildings));
                const knownV = new Set(Object.values(vCats).flatMap(c => Object.values(c.vehicles).flat()));
                bCats.Sonstiges.buildings.push(...new Set(buildings.map(b => b.building_type).filter(t => !knownB.has(t))));
                const newV = [...new Set([...D.vehicles.values()].map(v => v.vehicle_type).filter(t => !knownV.has(t)))];
                if (newV.length) vCats.Sonstige = { vehicles: { Sonstige: newV }, color: '#808080' };
            }
            // Der Bestand hat sich geändert (Funk oder neu geladen): sichtbare Status sofort anpassen, den Reiter gebündelt
            function onFleet() {
                document.querySelectorAll('.lssdb [data-fms]').forEach(el => {
                    const v = D.vehicles.get(Number(el.dataset.fms));
                    if (!v) return;
                    el.className = `building_list_fms building_list_fms_${v.fms_real}`;
                    el.textContent = v.fms_show;
                    el.title = fmsTitle(v);
                });
                onStatus?.();
            }
            async function command(url) {
                const res = await ctx.http.request(url);
                if (!res.ok) throw new Error('HTTP ' + res.status);
            }

            // ---------- DIAGRAMME: eigene SVG-Zeichnungen, ohne fremde Bibliothek ----------
            const charts = new Set();
            // Diagramme in einem Bereich abbauen, bevor er neu gefüllt wird
            function dropCharts(root) {
                charts.forEach(c => { if (root.contains(c.renderTo)) { charts.delete(c); c.destroy(); } });
            }
            const svg = (tag, attrs = {}, ...kids) => {
                const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
                Object.entries(attrs).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== false) el.setAttribute(k, v); });
                el.append(...kids.flat().filter(k => k !== undefined && k !== null && k !== false));
                return el;
            };
            const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';
            const pen = document.createElement('canvas').getContext('2d');
            const textWidth = (text, size) => { pen.font = `${size}px ${FONT}`; return pen.measureText(text).width; };
            // Kürzt einen Text auf die Breite, '' = passt gar nicht
            const fit = (text, width, size) => {
                if (textWidth(text, size) <= width) return text;
                let n = text.length;
                while (n > 1 && textWidth(text.slice(0, n) + '…', size) > width) n--;
                return n > 1 ? text.slice(0, n).trimEnd() + '…' : '';
            };
            // Schwarz oder Weiß, je nachdem, was auf der Farbe besser lesbar ist
            const inkOn = color => {
                const [r, g, b] = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16) || 0);
                return r * 0.299 + g * 0.587 + b * 0.114 > 140 ? '#000' : '#fff';
            };
            const percentOf = (n, all) => (all ? n / all * 100 : 0).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' %';

            function save(name, blob) {
                const a = h('a', { href: URL.createObjectURL(blob), download: name });
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 10000);
            }
            function saveImage(name, node) {
                const { width, height } = node.viewBox.baseVal, img = new Image(), copy = node.cloneNode(true);
                // Feste Maße statt "100%": ohne sie hat das Bild keine eigene Größe, und Firefox zeichnet es zu klein
                copy.setAttribute('width', width * 2);
                copy.setAttribute('height', height * 2);
                const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' }));
                const fail = e => { ctx.error('PNG speichern fehlgeschlagen', e); alert('Das Diagramm ließ sich nicht als Bild speichern.'); };
                img.onload = () => {
                    try {
                        const c = h('canvas', { width: width * 2, height: height * 2 }), g = c.getContext('2d');
                        g.fillStyle = node.dataset.back;
                        g.fillRect(0, 0, c.width, c.height);
                        g.drawImage(img, 0, 0, c.width, c.height);
                        c.toBlob(blob => (blob ? save(name + '.png', blob) : fail('leeres Bild')));
                    } catch (e) { fail(e); }
                    URL.revokeObjectURL(url);
                };
                img.onerror = e => { URL.revokeObjectURL(url); fail(e); };
                img.src = url;
            }

            // Rahmen für jedes Diagramm: Zurück, Speichern, Hinweis an der Maus, neu zeichnen bei geänderter Breite.
            // paint(ink) liefert { node, rows: [[Name, Anzahl]], up }. up = eine Ebene zurück, fehlt auf der obersten Ebene.
            // Elemente mit data-tip zeigen den Hinweis, act(Element, fn) macht sie anklickbar (auch mit der Tastatur).
            function chartFrame(el, file, paint) {
                const tip = h('div', { class: 'lssdb-tip', hidden: true });
                const tools = h('div', { class: 'lssdb-tools' }), stage = h('div');
                el.classList.add('lssdb-chart');
                el.replaceChildren(tools, stage, tip);
                let now = null, width = el.clientWidth;
                const button = (text, title, onclick, cls = '') => h('button', { type: 'button', class: 'btn btn-default btn-xs ' + cls, title, onclick }, text);
                function redraw() {
                    const dark = document.body.classList.contains('dark');
                    now = paint(dark ? { text: '#ddd', line: '#707073', gap: '#333' } : { text: '#333', line: '#d8d8d8', gap: '#fff' });
                    now.node.dataset.back = dark ? '#323232' : '#fff';
                    now.node.setAttribute('font-family', FONT);
                    tip.hidden = true;
                    tools.replaceChildren(...[
                        now.up && button('← Zurück', 'Eine Ebene zurück', now.up, 'lssdb-back'),
                        button('PNG', 'Als Bild speichern', () => saveImage(file, now.node)),
                        button('CSV', 'Als Tabelle speichern', () => save(file + '.csv', new Blob(['\ufeff', [['Name', 'Anzahl'], ...now.rows]
                            .map(r => r.map(x => `"${String(x).replaceAll('"', '""')}"`).join(';')).join('\r\n')], { type: 'text/csv' }))),
                    ].filter(Boolean));
                    stage.replaceChildren(now.node);
                }
                el.onmousemove = e => {
                    const text = e.target.closest?.('[data-tip]')?.dataset.tip;
                    tip.hidden = !text;
                    if (!text) return;
                    tip.textContent = text;
                    const box = el.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
                    tip.style.left = Math.max(0, Math.min(x + 14, box.width - tip.offsetWidth)) + 'px';
                    tip.style.top = Math.max(0, y - tip.offsetHeight - 10) + 'px';
                };
                el.onmouseleave = () => { tip.hidden = true; };
                const resize = new ResizeObserver(() => { if (el.clientWidth && Math.abs(el.clientWidth - width) > 4) { width = el.clientWidth; redraw(); } });
                resize.observe(el);
                redraw();
                const chart = { renderTo: el, redraw, destroy: () => resize.disconnect() };
                charts.add(chart);
                return chart;
            }
            const act = (node, fn) => {
                node.setAttribute('tabindex', '0');
                node.setAttribute('role', 'button');
                node.setAttribute('aria-label', node.dataset.tip);
                node.style.cursor = 'pointer';
                node.addEventListener('click', fn);
                node.addEventListener('keydown', e => { if (e.key === 'Enter') fn(); });
                return node;
            };

            // Balken. levels: { Kennung: { name, bars: [{ name, y, from, color, to }] } }, 'start' ist die oberste Ebene.
            // from = Unterkante (schwebende Balken), to = Kennung der Ebene, die ein Klick öffnet.
            function barChart(el, file, levels) {
                const path = ['start'];
                const chart = chartFrame(el, file, ink => {
                    const { name, bars } = levels[path.at(-1)];
                    const width = Math.max(el.clientWidth, 320), size = 13, left = 60, top = name ? 44 : 22;
                    const slot = (width - left - 10) / Math.max(bars.length, 1);
                    const longest = Math.max(0, ...bars.map(b => textWidth(b.name, size)));
                    const slanted = longest > slot - 8, labelRoom = Math.min(longest, 210);
                    const every = Math.ceil(size * 1.1 / slot);              // sehr viele Balken: nicht jeden beschriften
                    const plot = 300, height = top + plot + (slanted ? labelRoom * 0.71 + 24 : 30), bottom = top + plot;
                    const max = Math.max(1, ...bars.map(b => (b.from || 0) + b.y));
                    const raw = max / 5, pow = 10 ** Math.floor(Math.log10(raw)), step = Math.max(1, [1, 2, 5, 10].find(f => f * pow >= raw) * pow);
                    const end = Math.ceil(max / step) * step, y = v => bottom - v / end * plot;
                    const node = svg('svg', { viewBox: `0 0 ${width} ${height}`, width, height, 'font-size': size, fill: ink.text });
                    if (name) node.append(svg('text', { x: left, y: 18, 'font-size': 16 }, name));
                    for (let v = 0; v <= end; v += step) {
                        node.append(svg('line', { x1: left, x2: width - 10, y1: y(v), y2: y(v), stroke: ink.line }), svg('text', { x: left - 8, y: y(v) + 4, 'text-anchor': 'end' }, num(v)));
                    }
                    node.append(svg('text', { transform: `translate(14 ${top + plot / 2}) rotate(-90)`, 'text-anchor': 'middle' }, 'Anzahl'));
                    bars.forEach((b, i) => {
                        const x = left + i * slot, from = b.from || 0, gap = Math.min(slot * 0.1, 6), mid = x + slot / 2;
                        const g = svg('g', { 'data-tip': `${b.name}: ${num(b.y)}` });
                        // unsichtbare Fläche über die ganze Höhe: auch kleine Balken lassen sich treffen
                        g.append(svg('rect', { x, y: top, width: slot, height: plot, fill: 'transparent' }),
                            svg('rect', { x: x + gap, y: y(from + b.y), width: slot - 2 * gap, height: y(from) - y(from + b.y), fill: b.color, stroke: ink.line, 'stroke-width': 0.5 }));
                        const value = num(b.y);
                        if (b.y && textWidth(value, 11) < slot) g.append(svg('text', { x: mid, y: y(from + b.y) - 4, 'text-anchor': 'middle', 'font-size': 11 }, value));
                        if (i % every === 0) {
                            const bold = b.to && { 'font-weight': 'bold' };
                            g.append(slanted ? svg('text', { transform: `translate(${mid + 4} ${bottom + 14}) rotate(-45)`, 'text-anchor': 'end', ...bold }, fit(b.name, Math.min(labelRoom, mid / 0.71), size))
                                : svg('text', { x: mid, y: bottom + 18, 'text-anchor': 'middle', ...bold }, b.name));
                        }
                        node.append(b.to ? act(g, () => { path.push(b.to); chart.redraw(); }) : g);
                    });
                    return { node, rows: bars.map(b => [b.name, b.y]), up: path.length > 1 && (() => { path.pop(); chart.redraw(); }) };
                });
                return chart;
            }

            const point = (r, a) => `${(r * Math.sin(a)).toFixed(2)} ${(-r * Math.cos(a)).toFixed(2)}`;
            // Ringstück zwischen zwei Radien und zwei Winkeln (0 = oben, im Uhrzeigersinn)
            function slice(r0, r1, a0, a1) {
                a1 = Math.min(a1, a0 + 2 * Math.PI - 1e-4);                  // ein voller Kreis lässt sich nicht als ein Bogen zeichnen
                const big = a1 - a0 > Math.PI ? 1 : 0;
                return `M${point(r1, a0)}A${r1} ${r1} 0 ${big} 1 ${point(r1, a1)}L${point(r0, a1)}${r0 ? `A${r0} ${r0} 0 ${big} 0 ${point(r0, a0)}` : ''}Z`;
            }
            // Ringe: root = { name, color, kids: [{ name, color, value | kids }] }. Klick auf eine Gruppe vergrößert sie, Klick in die Mitte geht zurück.
            function ringChart(el, file, root) {
                const sum = n => (n.kids ? n.kids.reduce((s, k) => s + sum(k), 0) : n.value);
                const depth = n => (n.kids ? 1 + Math.max(...n.kids.map(depth)) : 0);
                let top = root;
                const go = n => { top = n; chart.redraw(); };
                const chart = chartFrame(el, file, ink => {
                    // Das Bild wird auf die Breite verkleinert, die Schrift soll dabei lesbar bleiben
                    const zoom = Math.max(1, 500 / (el.clientWidth || 500)), size = 11 * zoom;
                    const node = svg('svg', { viewBox: '-250 -280 500 535', width: '100%', 'font-size': size, fill: ink.text });
                    const all = sum(root), inner = 70, wide = (245 - inner) / depth(top), rows = [];
                    node.append(svg('text', { y: -258, 'text-anchor': 'middle', 'font-size': 15 * zoom, 'font-weight': 'bold' }, `${root.name}: ${num(all)}`));
                    const ring = (n, level, a0, angle) => {
                        let a = a0;
                        n.kids.forEach(k => {
                            const value = sum(k), part = angle * value / sum(n), r0 = inner + level * wide, r1 = r0 + wide, mid = a + part / 2;
                            if (!value) return;
                            const g = svg('g', { 'data-tip': `${k.name}: ${num(value)} (${percentOf(value, all)})` },
                                svg('path', { d: slice(r0, r1, a, a + part), fill: k.color, stroke: ink.gap, 'stroke-width': 1 }));
                            // Text quer zum Ring, wenn dort mehr Platz ist, sonst von innen nach außen. Er steht nie auf dem Kopf.
                            const r = (r0 + r1) / 2, across = Math.min(part * r, 2 * r * Math.sin(Math.min(part, Math.PI) / 2)) > wide;
                            const text = part * r > size + 1 && fit(k.name, across ? Math.min(part, 1.6) * r0 - 4 : wide - 8, size);
                            const turn = mid * 180 / Math.PI, flip = across ? turn > 90 && turn < 270 : turn > 180;
                            if (text) g.append(svg('text', { transform: `rotate(${turn}) translate(0 ${-r}) rotate(${(across ? 0 : -90) + (flip ? 180 : 0)})`, 'text-anchor': 'middle', dy: 4, fill: inkOn(k.color), 'pointer-events': 'none' }, text));
                            node.append(k.kids ? act(g, () => go(k)) : g);
                            if (k.kids) ring(k, level + 1, a, part); else rows.push([k.name, value]);
                            a += part;
                        });
                    };
                    ring(top, 0, 0, 2 * Math.PI);
                    const up = top !== root && (() => go(root));
                    const center = svg('g', { 'data-tip': up ? `Zurück zu ${root.name}` : `${top.name}: ${num(sum(top))}` },
                        svg('circle', { r: inner - 2, fill: 'transparent' }),
                        svg('text', { 'text-anchor': 'middle', dy: size * 0.35, 'pointer-events': 'none' }, fit(top.name, inner * 2 - 10, size)),
                        up && svg('text', { 'text-anchor': 'middle', dy: size * 1.7, 'pointer-events': 'none' }, '←'));
                    node.append(up ? act(center, up) : center);
                    return { node, rows, up };
                });
                return chart;
            }
            // Kreis. points() liefert [{ name, y, color }], redraw() übernimmt neue Werte.
            function pieChart(el, file, title, points) {
                return chartFrame(el, file, ink => {
                    const list = points().filter(p => p.y), all = list.reduce((s, p) => s + p.y, 0), R = 170;
                    const node = svg('svg', { viewBox: '-400 -235 800 440', width: '100%', height: 500, 'font-size': 14, fill: ink.text });
                    node.append(svg('text', { x: -390, y: -212, 'font-size': 17 }, title));
                    let a = 0;
                    const labels = list.map(p => {
                        const part = 2 * Math.PI * p.y / all, mid = a + part / 2, text = `${p.name}: ${num(p.y)} (${percentOf(p.y, all)})`;
                        node.append(svg('path', { 'data-tip': text, d: slice(0, R, a, a + part), fill: p.color, stroke: ink.gap, 'stroke-width': 1 }));
                        a += part;
                        return { text, mid, right: mid <= Math.PI, y: -(R + 22) * Math.cos(mid) };
                    });
                    // Beschriftung außen, je Seite von oben nach unten mit Mindestabstand; reicht der Platz unten nicht, rückt alles hoch
                    for (const side of [true, false]) {
                        const own = labels.filter(l => l.right === side).sort((x, y) => x.y - y.y);
                        own.forEach((l, i) => { if (i) l.y = Math.max(l.y, own[i - 1].y + 18); });
                        for (let i = own.length - 1, limit = 195; i >= 0; i--, limit -= 18) own[i].y = Math.min(own[i].y, limit);
                        own.forEach(l => {
                            const x = Math.max(Math.abs((R + 22) * Math.sin(l.mid)), 60) * (side ? 1 : -1);
                            node.append(svg('path', { d: `M${point(R, l.mid)}L${x} ${l.y}`, stroke: ink.text, fill: 'none', 'stroke-opacity': 0.6 }),
                                svg('text', { x: x + (side ? 5 : -5), y: l.y + 5, 'text-anchor': side ? 'start' : 'end' }, l.text));
                        });
                    }
                    return { node, rows: points().map(p => [p.name, p.y]) };
                });
            }

            // ---------- BAUSTEINE ----------
            // h('button', { class: 'btn', onclick: … }, 'Text'): Texte werden immer als reiner Text eingesetzt, nie als HTML
            function h(tag, props, ...children) {
                const el = document.createElement(tag);
                Object.entries(props || {}).forEach(([k, v]) => {
                    if (v === false || v === null || v === undefined) return;
                    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
                    else if (k === 'value' || k === 'checked' || k === 'disabled') el[k] = v;
                    else el.setAttribute(k, v === true ? '' : v);
                });
                el.append(...children.flat().filter(c => c !== null && c !== undefined && c !== false));
                return el;
            }
            function icon(name, cls = '') {
                const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path');
                svg.setAttribute('viewBox', `0 0 ${ICONS[name][0]} 512`);
                svg.setAttribute('class', 'lssdb-icon ' + cls);
                path.setAttribute('d', ICONS[name][1]);
                path.setAttribute('fill', 'currentColor');
                svg.append(path);
                return svg;
            }
            const link = (href, cls, ...children) => h('a', { href, class: 'lightbox-open ' + cls }, ...children);

            // ---------- Fenster ----------
            const modals = [];
            function modal({ width, height, big, onclose }, ...content) {
                const box = h('div', { class: 'lssdb-modal', role: 'dialog', style: `width:${width};${height ? `height:${height};` : ''}` });
                const root = h('div', { class: 'lssdb' }, box);
                const btn = (name, title, fn) => h('span', { title, onclick: fn }, icon(name));
                const full = btn('expand', 'Vollbildmodus aktivieren', () => {
                    const on = root.classList.toggle('lssdb-full');
                    full.title = on ? 'Vollbildmodus deaktivieren' : 'Vollbildmodus aktivieren';
                    full.replaceChildren(icon(on ? 'compress' : 'expand'));
                    // die ganze Seite in den Vollbildmodus: sonst wären Listen und Spiel-Fenster darüber unsichtbar
                    if (on) document.documentElement.requestFullscreen?.().catch(() => {});
                    else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
                });
                const title = btn('chevron-up', 'Überschrift verstecken', () => {
                    title.title = root.classList.toggle('lssdb-notitle') ? 'Überschrift anzeigen' : 'Überschrift verstecken';
                });
                const me = {
                    box,
                    close() {
                        const i = modals.indexOf(me);
                        if (i < 0) return;
                        modals.splice(i, 1);
                        dropCharts(root);
                        if (root.classList.contains('lssdb-full') && document.fullscreenElement) document.exitFullscreen().catch(() => {});
                        root.remove();
                        onclose?.();
                    },
                };
                box.append(h('div', { class: 'lssdb-controls' }, big && title, big && full, btn('xmark', 'Schließen', () => me.close())), ...content);
                // Klick daneben schließt, aber nicht, wenn die Maus im Fenster gedrückt und erst draußen losgelassen wurde
                let downOutside = false;
                root.addEventListener('pointerdown', e => { downOutside = e.target === root; });
                root.addEventListener('click', e => {
                    if (e.target === root) { if (downOutside) me.close(); return; }
                    const a = e.target.closest('.lightbox-open');
                    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || typeof window.lightboxOpen !== 'function') return;
                    e.preventDefault();
                    e.stopPropagation();                                 // sonst öffnet das Spiel das Fenster ein zweites Mal
                    window.lightboxOpen(a.getAttribute('href'));
                });
                // Tastenkürzel des Spiels sollen beim Tippen im Fenster nicht auslösen
                ['keydown', 'keyup', 'keypress'].forEach(t => root.addEventListener(t, e => { if (e.key !== 'Escape') e.stopPropagation(); }));
                document.body.append(root);
                modals.push(me);
                return me;
            }
            // capture: liegt das Toolbox-Fenster darüber, schließt Esc nur dieses
            ctx.on(window, 'keydown', e => {
                if (e.key !== 'Escape' || !modals.length || document.querySelector('#lsstb-overlay.open')) return;
                const lb = document.getElementById('lightbox_box');
                if (lb && getComputedStyle(lb).display !== 'none') return;   // erst das Spiel-Fenster darüber
                if (onBack && modals.length === 1) onBack(); else modals.at(-1).close();
            }, true);

            // ---------- Reiter ----------
            // list: [{ title, render(body) }]
            function tabs(list, start = 0, onselect) {
                const body = h('div', { class: 'vue-tabpanel' });
                const heads = list.map((t, i) => h('li', { class: 'vue-tab', role: 'tab', tabindex: '0', onclick: () => select(i), onkeydown: e => { if (e.key === 'Enter') select(i); } }, t.title));
                function select(i) {
                    onselect?.(i);
                    heads.forEach((x, k) => x.setAttribute('aria-selected', String(k === i)));
                    dropCharts(body);
                    body.replaceChildren();
                    list[i].render(body);
                }
                return { el: h('div', { class: 'vue-tabs' }, h('ul', { class: 'vue-tablist', role: 'tablist' }, heads), body), select, start: () => select(start) };
            }

            // ---------- Tabelle mit Sortierung und Suche ----------
            // cols: { key: { title, titleAttr, noSort, first: -1 = beim ersten Klick absteigend } }, rows(search, sort, dir) -> Einträge, row(Eintrag) -> <tr>, foot(Einträge, Suche) -> <tr>
            function table({ cols, cls, sort, rows, row, foot }) {
                const st = { sort, dir: 1, search: '' };
                const tbody = h('tbody'), tfoot = h('tfoot');
                const more = h('div', { class: 'lssdb-more' });
                let rest = [];
                // Lange Listen stückweise aufbauen: weitere Zeilen kommen beim Herunterscrollen
                const add = () => { tbody.append(...rest.splice(0, 200).map(row)); };
                const seen = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting) && rest.length) { add(); seen.unobserve(more); seen.observe(more); } }, { rootMargin: '600px' });
                seen.observe(more);
                const heads = Object.entries(cols).map(([key, c]) => {
                    const th = h('th', { title: c.titleAttr ?? c.title, class: c.noSort ? 'noSort' : '', onclick: () => {
                        if (c.noSort) return;
                        if (st.sort === key) st.dir *= -1; else Object.assign(st, { sort: key, dir: c.first ?? 1 });
                        update();
                    } }, c.title);
                    return [key, c, th];
                });
                function update() {
                    heads.forEach(([key, c, th]) => {
                        if (c.noSort) return;
                        th.querySelector('svg')?.remove();
                        th.append(icon(key !== st.sort ? 'sort' : st.dir > 0 ? 'sort-down' : 'sort-up', 'pull-right'));
                    });
                    const count = tbody.children.length;
                    const list = rows(st.search.toLowerCase(), st.sort, st.dir);
                    rest = [...list];
                    tbody.replaceChildren();
                    do add(); while (rest.length && tbody.children.length < count);
                    if (foot) tfoot.replaceChildren(foot(list, st.search));
                }
                const el = h('div', null,
                    h('div', { class: 'lssdb-head' }, h('input', { type: 'search', class: 'search_input_field', placeholder: 'Suche', title: 'Suche', oninput: e => { st.search = e.target.value.trim(); update(); } })),
                    h('table', { class: 'table ' + cls }, h('thead', null, h('tr', null, heads.map(x => x[2]))), tbody, tfoot), more);
                update();
                return { el, update };
            }
            const sorter = (value, dir) => (a, b) => {
                const f = value(a) || '', s = value(b) || '';
                return (typeof f === 'string' && typeof s === 'string' ? f.localeCompare(s, 'de', { numeric: true }) : f < s ? -1 : f > s ? 1 : 0) * dir;
            };

            // ---------- ZUSAMMENFASSUNG ----------
            function summary(body) {
                const count = {};
                D.vehicles.forEach(v => { count[v.vehicle_type] = (count[v.vehicle_type] || 0) + 1; });
                const sum = key => Object.entries(count).reduce((s, [t, n]) => s + n * (Number(D.vTypes[t]?.[key]) || 0), 0);
                const water = sum('waterTank'), foam = sum('foamTank');
                const withBonus = (amount, key) => amount * (100 + sum(key)) / 100;
                const tip = text => [h('span', { class: 'glyphicon glyphicon-info-sign tip-btn' }), h('div', { class: 'alert alert-info' }, text)];
                const facts = list => list.filter(([, v]) => v !== undefined && v !== null).flatMap(([label, v]) => [' | ', h('b', null, `${label}: ${v}`)]);
                const buildingChart = h('div', { class: 'lssdb-bchart' });
                const asColumn = h('input', { type: 'checkbox', checked: ctx.get('columnChart', false), onchange: () => { ctx.set('columnChart', asColumn.checked); drawBuildings(); } });
                const n = Object.keys(vCats).length;
                const rings = Object.keys(vCats).map(cat => [cat, h('div', { class: 'sunburst-chart', style: `flex:1 0 min(100%, max(250px, calc(100% / ${n})))` })]);
                const missions = x => (Number.isFinite(x) ? num(x) : null);
                body.append(
                    h('div', { class: 'panel panel-default' },
                        h('div', { class: 'panel-heading' }, h('b', null, `Gebäude: ${num(D.buildings.length)} `),
                            tip('Klicke auf eine der Kategorien (z. B. Feuerwehr oder Polizei), um die dieser Kategorie zugeordneten Gebäudetypen vergrößert darzustellen. Klickst du anschließend auf einen Gebäudetyp, kannst du sehen, wie viele Fahrzeuge der einzelnen Fahrzeugtypen an den Gebäuden dieses Typs stehen. Somit kannst du z. B. schnell herausfinden, wie viele FuStW an Polizeiwachen und wie viele an Polizei-Kleinwachen stehen.'),
                            facts([['Personal', num(D.buildings.reduce((s, b) => s + (Number(b.personal_count) || 0), 0))],
                                ['Maximale Einsätze', missions(window.mission_count_max)], ['Maximale Sicherheitswachen', missions(window.timed_mission_count_max)]]),
                            h('label', { class: 'pull-right' }, asColumn, ' Balkendiagramm verwenden')),
                        h('div', { class: 'panel-body' }, buildingChart)),
                    h('div', { class: 'panel panel-default' },
                        h('div', { class: 'panel-heading' }, h('b', null, `Fahrzeuge: ${num(D.vehicles.size)} `), tip('Klicke auf eine Gruppe von Fahrzeugtypen, um nur diese Gruppe anzuzeigen.'),
                            facts([['Wassermenge', `${num(water)} Liter (inkl. Bonus: ${num(withBonus(water, 'waterBonus'))} Liter)`],
                                ['Schaummenge', `${num(foam)} Liter (inkl. Bonus: ${num(withBonus(foam, 'foamBonus'))} Liter)`]])),
                        h('div', { class: 'panel-body sunburst-grid' }, rings.map(r => r[1]))));

                function drawBuildings() {
                    const column = asColumn.checked, at = {};      // at: Gebäudetyp -> { Fahrzeugtyp: Anzahl }
                    D.vehicles.forEach(v => { const k = at[D.byId.get(v.building_id)?.building_type] ??= {}; k[v.vehicle_type] = (k[v.vehicle_type] || 0) + 1; });
                    dropCharts(buildingChart);
                    // Heißt ein Gebäude wie seine Kategorie (THW), ist sonst nicht klar, welcher Balken die Summe ist
                    const label = t => (bName(t) in bCats ? `${bName(t)} (Wache)` : bName(t));
                    const levels = { start: { bars: [] } };
                    Object.entries(bCats).forEach(([cat, { buildings: types, color }]) => {
                        let sum = 0;
                        levels[cat] = { name: cat, bars: [] };
                        types.forEach(t => {
                            const y = ofType(t).length, id = `${cat}_${t}`, kinds = Object.entries(at[t] || {});
                            levels.start.bars.push({ name: label(t), y, from: column ? 0 : sum, color: bColor(t) });
                            sum += y;
                            if (kinds.length) levels[id] = { name: bName(t), bars: kinds.map(([v, n]) => ({ name: vName(v), y: n, color: vColor(v) })) };
                            levels[cat].bars.push({ name: label(t), y, color: bColor(t), to: kinds.length ? id : undefined });
                        });
                        levels.start.bars.push({ name: cat, y: sum, color, to: cat });
                    });
                    barChart(buildingChart, 'lss_gebaeude', levels);
                }
                function drawRing(cat, el) {
                    const groups = Object.entries(vCats[cat].vehicles).map(([name, types]) => ({
                        name,
                        // Die Gruppenfarbe ist wie im Original der Durchschnitt der Farbnummern
                        color: '#' + Math.floor(types.reduce((s, t) => s + (parseInt(vColor(t).slice(1), 16) || 0), 0) / types.length).toString(16).padStart(6, '0'),
                        kids: types.filter(t => count[t]).map(t => ({ name: vName(t), color: vColor(t), value: count[t] })),
                    })).filter(g => g.kids.length);
                    if (!groups.length) { el.append(h('div', { class: 'alert alert-danger' }, `Du hast in der Kategorie ${cat} noch keine Fahrzeuge!`)); return; }
                    ringChart(el, `lss_fahrzeuge_${cat}`, { name: cat, color: vCats[cat].color, kids: Object.keys(vCats[cat].vehicles).length > 1 ? groups : groups[0].kids });
                }
                drawBuildings();
                rings.forEach(([cat, el]) => drawRing(cat, el));
            }

            // ---------- STATUSÜBERSICHT (mit Fahrzeugliste, früher Modul 15) ----------
            const canToggle = v => v.fms_real === 2 || v.fms_real === 6;
            const fmsTitle = v => (canToggle(v) ? `Klick: auf Status ${v.fms_real === 2 ? 6 : 2} setzen` : STATUS_TEXT[v.fms_show] ?? '');
            function missionName(id) {
                const all = document.getElementById('mission_caption_' + id)?.textContent ?? '';
                return all.replace(document.getElementById('mission_old_caption_' + id)?.textContent ?? '', '').trim();
            }
            // Setzt ein Fahrzeug auf Status 2 oder 6. Wirft bei einem Fehler.
            const setFms = (id, to) => command(`/vehicles/${id}/set_fms/${to}`).then(() => Fleet.setLocal(id, to));

            function statusOverview(body) {
                const overview = h('div'), listBox = h('div');
                let list = null;                                         // offene Fahrzeugliste: { update }
                body.append(overview, listBox);

                // ---------- Tabelle Fahrzeugtyp × Status ----------
                let sums = {}, total = 0, chart = null, showChart = false;
                const share = s => (total ? sums[s] / total * 100 : 0);
                const percent = s => share(s).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' %';
                const count = (n, type, s) => (n ? h('button', { type: 'button', class: 'lssdb-n', title: 'Fahrzeuge anzeigen', onclick: () => openList(type, s) }, num(n)) : h('span', { class: 'lssdb-zero' }, '0'));
                const dist = h('div', { class: 'lssdb-dist' }), legend = h('div', { class: 'lssdb-legend' });
                function group() {
                    const types = new Map();
                    D.vehicles.forEach(v => {
                        let g = types.get(v.vehicle_type);
                        if (!g) types.set(v.vehicle_type, g = { type: v.vehicle_type, title: vName(v.vehicle_type), fms: Object.fromEntries(STATUSES.map(s => [s, 0])), all: 0 });
                        g.all++;
                        if (v.fms_show in g.fms) g.fms[v.fms_show]++;
                    });
                    return [...types.values()];
                }
                const t = table({
                    cols: {
                        title: { title: 'Fahrzeugtyp' },
                        ...Object.fromEntries(STATUSES.map(s => ['s' + s, { title: h('span', { class: `building_list_fms building_list_fms_${s}` }, String(s)), titleAttr: `Status ${s}: ${STATUS_TEXT[s]}`, first: -1 }])),
                        sum: { title: 'Summe', first: -1 },
                    },
                    cls: 'table-striped lssdb-status', sort: 'title',
                    rows: (search, sort, dir) => {
                        const value = g => (sort === 'title' ? g.title : sort === 'sum' ? g.all : g.fms[sort.slice(1)]);
                        const byTitle = sorter(g => g.title, 1), by = sorter(value, dir);
                        return group().filter(g => !search || g.title.toLowerCase().includes(search)).sort((a, b) => by(a, b) || byTitle(a, b));
                    },
                    row: g => h('tr', null, h('td', null, h('button', { type: 'button', class: 'lssdb-n', title: 'Alle Fahrzeuge dieses Typs', onclick: () => openList(g.type, 0) }, g.title)),
                        STATUSES.map(s => h('td', null, count(g.fms[s], g.type, s))), h('td', null, count(g.all, g.type, 0))),
                    foot: (rows, search) => {
                        sums = Object.fromEntries(STATUSES.map(s => [s, rows.reduce((n, g) => n + g.fms[s], 0)]));
                        total = rows.reduce((n, g) => n + g.all, 0);
                        const used = STATUSES.filter(s => sums[s]);
                        // Die Summen gelten für die gefilterten Typen, die Liste dahinter ebenso
                        const types = search ? new Set(rows.map(g => g.type)) : null;
                        dist.replaceChildren(...used.map(s => h('i', { style: `width:${share(s)}%;background:${STATUS_COLORS[s]}`, title: `Status ${s}: ${num(sums[s])} (${percent(s)})`, onclick: () => openList(types, s) })));
                        legend.replaceChildren(...used.map(s => h('button', { type: 'button', class: 'lssdb-n', title: STATUS_TEXT[s], onclick: () => openList(types, s) }, h('b', { style: `background:${STATUS_COLORS[s]}` }), ` S${s} ${percent(s)}`)));
                        chart?.redraw();
                        return h('tr', null, h('th', null, search ? 'Summe (gefiltert)' : 'Summe'), STATUSES.map(s => h('th', null, count(sums[s], types, s))), h('th', null, count(total, types, 0)));
                    },
                });
                function points() { return STATUSES.map(s => ({ name: 'S' + s, y: sums[s], color: STATUS_COLORS[s] })); }
                const chartBox = h('div');
                overview.append(dist, legend, t.el, h('span', { class: 'lssdb-pie', title: 'Status-Zusammenfassung', onclick: () => {
                    showChart = !showChart;
                    dropCharts(chartBox);
                    chart = null;
                    chartBox.replaceChildren();
                    if (!showChart) return;
                    chart = pieChart(chartBox, 'lss_status', 'Status-Zusammenfassung', points);
                } }, icon('chart-pie')), chartBox);

                // ---------- Wechsel zwischen Tabelle und Fahrzeugliste ----------
                // type: Typ-Nummer, Menge von Typ-Nummern oder null (alle), status: 0 = alle
                function openList(type, status) {
                    overview.style.display = 'none';
                    list = vehicleList(listBox, type, status, closeList);
                    onBack = closeList;
                    body.closest('.lssdb-modal').scrollTop = 0;
                }
                function closeList() {
                    onBack = list = null;
                    listBox.replaceChildren();
                    overview.style.display = '';
                    t.update();
                }

                // Funkmeldungen gebündelt übernehmen, nicht mitten in einem Klick
                let timer = null;
                const live = () => {
                    timer = null;
                    if (!body.isConnected || !body.contains(overview)) return;
                    if (body.querySelector('button:active, input:active, a:active')) { timer = setTimeout(live, 300); return; }
                    (list || t).update();
                };
                onStatus = () => { if (!timer) timer = setTimeout(live, list ? 3000 : 1000); };
                if (startStatus) openList(null, startStatus);
                startStatus = 0;
            }

            // ---------- Fahrzeugliste mit Auswahl ----------
            function vehicleList(box, type, status, back) {
                const home = v => D.byId.get(v.building_id)?.caption ?? '';
                const target = v => (!v.target_id ? '' : v.target_type === 'mission' ? missionName(v.target_id) || `Einsatz ${v.target_id}` : D.byId.get(v.target_id)?.caption ?? `Gebäude ${v.target_id}`);
                const values = { caption: v => v.caption, vehicle_type: v => vName(v.vehicle_type), fms_show: v => v.fms_show, building: home, target };
                const selected = new Set();                              // Fahrzeug-Nummern
                let shown = [], busy = false;
                const what = type instanceof Set ? 'Gefilterte Fahrzeuge' : type === null ? 'Alle Fahrzeuge' : vName(type);
                const info = h('span'), progress = h('span'), actions = h('span');
                const all = h('input', { type: 'checkbox', title: 'Alle in Status 2 und 6 auswählen', onchange: () => {
                    shown.filter(canToggle).forEach(v => (all.checked ? selected.add(v.id) : selected.delete(v.id)));
                    box.querySelectorAll('input[data-id]').forEach(x => { x.checked = selected.has(Number(x.dataset.id)); });
                    refresh();
                } });
                function refresh() {
                    const free = shown.filter(canToggle), of = s => [...selected].filter(id => D.vehicles.get(id)?.fms_real === s);
                    all.disabled = busy || !free.length;
                    all.checked = free.length > 0 && free.every(v => selected.has(v.id));
                    all.indeterminate = !all.checked && selected.size > 0;
                    info.textContent = `${num(shown.length)} Fahrzeuge${selected.size ? ` · ${num(selected.size)} ausgewählt` : ''}`;
                    const change = (from, to, title) => { const ids = of(from); return h('button', { class: 'btn btn-default btn-xs', title, disabled: busy || !ids.length, onclick: () => setMany(ids, from, to) }, `${num(ids.length)} → Status ${to}`); };
                    actions.replaceChildren(...(selected.size ? [change(2, 6, 'Ausgewählte Fahrzeuge aus Status 2 außer Dienst stellen'), ' ', change(6, 2, 'Ausgewählte Fahrzeuge aus Status 6 wieder in Dienst stellen'), ' ',
                        h('button', { class: 'btn btn-default btn-xs', disabled: busy, onclick: () => { selected.clear(); t.update(); } }, 'Auswahl aufheben')] : []));
                }
                // Nacheinander mit kleiner Pause. Wer die Liste verlässt, bricht den Rest ab.
                async function setMany(ids, from, to) {
                    busy = true;
                    refresh();
                    let ok = 0, failed = 0;
                    for (const id of ids) {
                        if (!t.el.isConnected) return;
                        progress.textContent = `Setze Status ${to}: ${num(ok + failed + 1)} / ${num(ids.length)} …`;
                        if (D.vehicles.get(id)?.fms_real !== from) continue;               // inzwischen alarmiert
                        try { await setFms(id, to); ok++; selected.delete(id); } catch (e) { failed++; ctx.error(e); }
                        await sleep(150);
                    }
                    busy = false;
                    progress.textContent = `${num(ok)} auf Status ${to} gesetzt${failed ? `, ${num(failed)} fehlgeschlagen` : ''}.`;
                    t.update();
                }
                async function toggle(v) {
                    if (busy || !canToggle(v)) return;
                    try { await setFms(v.id, v.fms_real === 2 ? 6 : 2); refresh(); } catch (e) {
                        ctx.error(e);
                        progress.textContent = `Der Status von „${v.caption}“ ließ sich nicht ändern (${e.message}).`;
                    }
                }
                const t = table({
                    cols: { select: { title: all, titleAttr: '', noSort: true }, caption: { title: 'Name' }, vehicle_type: { title: 'Typ' }, actions: { title: '', noSort: true }, fms_show: { title: 'FMS' }, building: { title: 'Gebäude' }, target: { title: 'Anfahrt' } },
                    cls: 'table-striped lssdb-list', sort: 'caption',
                    rows: (search, sort, dir) => {
                        shown = [...D.vehicles.values()].filter(v => (type === null || (type instanceof Set ? type.has(v.vehicle_type) : v.vehicle_type === type)) && (!status || v.fms_show === status)
                            && (!search || [vName(v.vehicle_type), v.vehicle_type_caption, v.caption, home(v), target(v), v.id].join('\n').toLowerCase().includes(search))).sort(sorter(values[sort], dir));
                        // Ausgewählt bleibt nur, was noch zu sehen und umschaltbar ist
                        const visible = new Set(shown.filter(canToggle).map(v => v.id));
                        if (!busy) selected.forEach(id => { if (!visible.has(id)) selected.delete(id); });
                        return shown;
                    },
                    row: v => h('tr', null,
                        h('td', null, h('input', { type: 'checkbox', 'data-id': v.id, checked: selected.has(v.id), disabled: !canToggle(v), title: canToggle(v) ? null : 'Nur Fahrzeuge in Status 2 oder 6', onchange: e => { if (e.target.checked) selected.add(v.id); else selected.delete(v.id); refresh(); } })),
                        h('td', null, link(`/vehicles/${v.id}`, '', v.caption)),
                        h('td', null, h('a', { class: 'btn btn-default btn-xs disabled' }, vName(v.vehicle_type)), v.vehicle_type_caption && h('a', { class: 'btn btn-default btn-xs disabled' }, v.vehicle_type_caption)),
                        h('td', null, h('div', { class: 'btn-group' }, h('a', { href: `/vehicles/${v.id}/edit`, class: 'lightbox-open btn btn-default btn-xs', title: 'Bearbeiten' }, icon('pencil')), h('a', { href: `/vehicles/${v.id}/zuweisung`, class: 'lightbox-open btn btn-default btn-xs', title: 'Personal zuweisen' }, icon('users')))),
                        h('td', null, h('span', { class: `building_list_fms building_list_fms_${v.fms_real}`, 'data-fms': v.id, title: fmsTitle(v), onclick: () => toggle(v) }, String(v.fms_show))),
                        h('td', null, link(`/buildings/${v.building_id}`, '', home(v) || `Gebäude ${v.building_id}`)),
                        h('td', null, v.target_id && link(`/${v.target_type}s/${v.target_id}`, '', target(v)))),
                    foot: list => (list.length ? '' : h('tr', null, h('td', { colspan: 7, class: 'text-center' }, 'Keine Fahrzeuge.'))),
                });
                box.replaceChildren(
                    h('h4', null, `${what}${status ? ` · Status ${status} (${STATUS_TEXT[status]})` : ''}`),
                    h('div', { class: 'lssdb-bar' }, h('button', { class: 'btn btn-default btn-xs', onclick: back }, '← Zur Übersicht'), info, actions, progress), t.el);
                refresh();
                return { update() { t.update(); refresh(); } };
            }

            // ---------- GEBÄUDEÜBERSICHT ----------
            function buildingOverview(body) {
                const amount = type => ofType(type).length;
                const btn = (listType, title, list) => h('button', { class: 'btn btn-default btn-xs building-btn', title: 'Gebäudeliste', onclick: () => buildingList(listType, title, list) }, icon('building'));
                const cells = (total, enabled, unavailable, max) => [h('td', null, `${num(total)} (${num(enabled)})`), h('td', null, num(unavailable)), h('td', null, typeof max === 'number' ? num(max) : max)];
                const sections = Object.entries(bCats).map(([cat, { buildings: types, color }]) => {
                    const rows = [];
                    types.forEach((type, ti) => {
                        const shade = ti % 2 ? 'dark' : 'bright', own = ofType(type);
                        // Gleichnamige Ausbauten (z. B. Zellen) bilden eine Zeile
                        const names = new Map();
                        (D.bTypes[type]?.extensions || []).forEach((e, i) => { if (!e) return; if (!names.has(e.caption)) names.set(e.caption, []); names.get(e.caption).push(i); });
                        rows.push([`building-${shade}`, h('td', { rowspan: names.size + 1 }, bName(type), ' ', btn('building', bName(type), own)), h('td'),
                            ...cells(own.length, own.filter(b => b.enabled).length, 0, MAX_BUILDINGS[type]?.(D.buildings.length) ?? '–')]);
                        [...names].forEach(([caption, ids], ei) => {
                            const list = own.map(b => {
                                const ext = (b.extensions || []).filter(e => ids.includes(e.type_id)), built = ext.filter(e => e.available);
                                return { b, any: ext.length, built: built.length, enabled: built.filter(e => e.enabled).length, pending: ext.length - built.length };
                            }).filter(x => x.any);
                            const total = key => list.reduce((s, x) => s + x[key], 0);
                            const rule = ids.map(i => MAX_EXTENSIONS[`${type}_${i}`]).find(Boolean);
                            rows.push([`extension-${shade}-${ei % 2 ? 'dark' : 'bright'}`, h('td', null, h('span', null, caption), ' ', btn('extension', caption, list)),
                                ...cells(total('built'), total('enabled'), total('pending'), rule ? rule(amount) : ids.length * own.length)]);
                        });
                    });
                    return h('tbody', null, rows.map(([cls, ...tds], i) => h('tr', { class: cls }, !i && h('td', { rowspan: rows.length }, h('b', { style: `color:${color}` }, cat)), tds)));
                });
                body.append(h('table', { class: 'table lssdb-buildings' }, h('thead', null, h('tr', null, ['', 'Gebäude', 'Ausbau', 'Anzahl (aktiv)', 'Im Bau', 'Maximal möglich'].map(x => h('th', { class: 'noSort' }, x)))), sections));
            }

            // ---------- Gebäudeliste ----------
            // list: Gebäude oder, bei Ausbauten, { b, built, enabled, pending }
            function buildingList(listType, title, list) {
                const ext = listType === 'extension', rows = ext ? list : list.map(b => ({ b }));
                const hasBeds = !ext && 'startBeds' in (D.bTypes[rows[0]?.b.building_type] || {});
                const beds = b => (D.bTypes[b.building_type].startBeds || 0) + (b.level || 0)
                    + (b.extensions || []).reduce((s, e) => s + (e.available ? D.bTypes[b.building_type].extensions[e.type_id]?.newBeds || 0 : 0), 0);
                const free = b => beds(b) - (b.patient_count || 0);
                const centers = [...D.buildings.filter(b => isDispatch(b.building_type)).sort(byCaption), { id: 0, caption: 'Keine Leitstelle' }];
                const values = { building_type: x => bName(x.b.building_type), caption: x => x.b.caption, beds: x => beds(x.b), bedsFree: x => free(x.b) };

                function dispatchChooser(b) {
                    const now = () => centers.find(c => c.id === (b.leitstelle_building_id ?? 0));
                    const main = h('button', { class: 'btn btn-default btn-xs' });
                    const show = () => {
                        main.textContent = now()?.caption ?? '';
                        const id = b.leitstelle_building_id;
                        main.classList.toggle('lightbox-open', !!id);
                        main.setAttribute('href', id ? `/buildings/${id}` : '#');
                    };
                    show();
                    const menu = h('ul', { class: 'dropdown-menu lssdb-drop' });
                    const group = h('div', { class: 'btn-group' }, link(`/buildings/${b.id}/edit`, 'btn btn-default btn-xs', icon('pencil')), main,
                        h('button', { class: 'btn btn-default btn-xs dropdown-toggle', title: 'Leitstelle ändern', onclick: e => {
                            e.stopPropagation();
                            const was = group.classList.contains('open');
                            closeDrops();
                            if (was) return;
                            menu.replaceChildren(...centers.map(c => h('li', null, h('a', null, c.caption, h('button', { class: 'btn btn-xs btn-success pull-right', style: 'margin-left:1ch', title: 'Zuweisen', onclick: async () => {
                                try {
                                    await command(`/buildings/${b.id}/leitstelle-set/${c.id}`);
                                    b.leitstelle_building_id = c.id || null;
                                    show();
                                } catch (err) { ctx.error(err); alert(`Die Leitstelle von „${b.caption}“ ließ sich nicht ändern (${err.message}).`); }
                            } }, icon('check'))))));
                            group.classList.add('open');
                        } }, h('span', { class: 'caret' })), menu);
                    return group;
                }
                const t = table({
                    cols: { building_type: { title: 'Typ' }, caption: { title: 'Name' }, actions: { title: '', noSort: true },
                        ...(ext && { current: { title: 'Anzahl (aktiv)', noSort: true }, unavailable: { title: 'Im Bau', noSort: true } }), ...(hasBeds && { beds: { title: 'Betten' }, bedsFree: { title: 'Freie Betten' } }) },
                    cls: 'table-striped', sort: 'caption',
                    rows: (search, sort, dir) => rows.filter(x => !search || `${bName(x.b.building_type)}\n${x.b.caption}`.toLowerCase().includes(search)).sort(sorter(values[sort], dir)),
                    row: x => h('tr', null,
                        h('td', null, h('a', { class: 'btn btn-default btn-xs disabled' }, bName(x.b.building_type))),
                        h('td', null, link(`/buildings/${x.b.id}`, '', x.b.caption)),
                        h('td', null, ext || isDispatch(x.b.building_type) ? link(`/buildings/${x.b.id}/edit`, 'btn btn-default btn-xs', icon('pencil')) : dispatchChooser(x.b)),
                        ext && [h('td', null, `${num(x.built)} (${num(x.enabled)})`), h('td', null, num(x.pending))],
                        hasBeds && [h('td', null, num(beds(x.b))), h('td', null, num(free(x.b)))]),
                });
                modal({ width: 'min(600px, 100%)' }, h('h4', null, `Alle ${title}: ${num(rows.length)}`), t.el);
            }
            const closeDrops = () => document.querySelectorAll('.lssdb .btn-group.open').forEach(g => g.classList.remove('open'));

            // ---------- Aussehen ----------
            ctx.addStyle(`
        .lssdb { position:fixed; inset:0; z-index:5001; display:flex; background:rgba(0,0,0,.2); overflow:hidden; }
        .lssdb-modal { position:relative; margin:auto; max-width:100%; max-height:100vh; padding:1rem; overflow:auto; background:#fff; border-radius:3px; box-shadow:0 20px 60px -2px rgba(27,33,58,.4); box-sizing:border-box; }
        body.dark .lssdb-modal { background-color:#505050; color:#fff; }
        .lssdb-full .lssdb-modal { width:100% !important; height:100% !important; border-radius:0; }
        .lssdb h1 { margin-top:20px; transition:font-size 1s, margin 1s, opacity 1s; }
        .lssdb-notitle h1 { font-size:0; margin:0; opacity:0; }
        .lssdb-controls { display:flex; position:absolute; right:1rem; top:1rem; }
        .lssdb-controls > span { cursor:pointer; width:32px; height:32px; display:flex; align-items:center; justify-content:center; }
        .lssdb-controls svg { transition:transform 1s; }
        .lssdb-notitle .lssdb-controls > span:first-child svg { transform:rotate(180deg); }
        .lssdb-icon { height:1em; vertical-align:-.125em; overflow:visible; }
        .lssdb-icon.pull-right { margin-top:.2em; }
        .lssdb-wait { padding:4rem; text-align:center; font-size:120%; }

        .lssdb .vue-tablist { list-style:none; display:flex; flex-flow:wrap; padding-left:0; border-bottom:1px solid #e2e2e2; }
        .lssdb .vue-tab { padding:5px 10px; cursor:pointer; user-select:none; border:1px solid transparent; border-bottom-color:#e2e2e2; border-radius:3px 3px 0 0; position:relative; bottom:-1px; font-weight:bold; font-size:120%; }
        .lssdb .vue-tab[aria-selected='true'] { border-color:#e2e2e2; border-bottom-color:transparent; }

        .lssdb-head { display:flex; justify-content:end; align-items:end; margin-bottom:5px; min-height:24px; }
        .lssdb-more { height:1px; }
        .lssdb .table > thead { position:sticky; top:-1rem; z-index:1; }
        .lssdb .table > thead th { background-color:#fff; }
        body.dark .lssdb .table > thead th { background-color:#323232; }
        .lssdb thead th:not(.noSort) { cursor:pointer; }
        .lssdb [data-fms].building_list_fms_2, .lssdb [data-fms].building_list_fms_6 { cursor:pointer; }

        .lssdb .tip-btn { cursor:pointer; }
        .lssdb .tip-btn + .alert { display:none; position:absolute; z-index:2; max-width:90%; }
        .lssdb .tip-btn:hover + .alert { display:block; }
        .lssdb-bchart { min-height:400px; }
        .lssdb .sunburst-grid { display:flex; flex-flow:row wrap; justify-content:space-evenly; align-items:center; }
        .lssdb .sunburst-grid::before, .lssdb .sunburst-grid::after { display:none; }
        .lssdb .sunburst-chart { max-width:500px; }
        .lssdb .sunburst-chart .alert { margin:4rem; }
        .lssdb-chart { position:relative; }
        .lssdb-chart svg { display:block; max-width:100%; }
        .lssdb-chart [role=button]:hover > :not(text), .lssdb-chart path[data-tip]:hover { opacity:.8; }
        .lssdb-tools { display:flex; justify-content:flex-end; gap:4px; padding:3px; opacity:.5; }
        .lssdb-back { margin-right:auto; }
        .lssdb-chart:hover .lssdb-tools, .lssdb-tools:focus-within { opacity:1; }
        .lssdb-tip { position:absolute; z-index:2; padding:4px 8px; border-radius:4px; background:rgba(0,0,0,.85); color:#fff; font-size:13px; white-space:nowrap; pointer-events:none; }

        .lssdb-status td:first-child, .lssdb-status td:last-child { font-weight:bold; }
        .lssdb-status tbody tr { transition:opacity .5s; }
        .lssdb-status tbody:hover tr:hover { border:2px solid black !important; }
        .lssdb-status tbody:hover tr:not(:hover) { opacity:.5; }
        .lssdb-status th .building_list_fms { margin:0; }
        .lssdb-status > tfoot { position:sticky; bottom:-1rem; }
        .lssdb-status > tfoot th { background-color:#fff; }
        body.dark .lssdb-status > tfoot th { background-color:#323232; }
        .lssdb-n { padding:0; border:0; background:none; color:inherit; font:inherit; text-align:left; cursor:pointer; }
        .lssdb-n:hover { text-decoration:underline; }
        .lssdb-zero { opacity:.35; }
        .lssdb-dist { display:flex; height:10px; margin:0 0 6px; border-radius:5px; overflow:hidden; background:rgba(128,128,128,.3); }
        .lssdb-dist i { cursor:pointer; }
        .lssdb-legend { display:flex; flex-wrap:wrap; gap:4px 14px; }
        .lssdb-legend b { display:inline-block; width:10px; height:10px; border:1px solid rgba(128,128,128,.6); border-radius:2px; }
        .lssdb-bar { display:flex; flex-wrap:wrap; align-items:center; gap:10px; }
        .lssdb-pie { cursor:pointer; }

        body:not(.dark) .lssdb .building-dark { background-color:#cccccc !important; }
        body:not(.dark) .lssdb .extension-dark-bright { background-color:#dddddd !important; }
        body:not(.dark) .lssdb .extension-dark-dark { background-color:#bbbbbb !important; }
        body:not(.dark) .lssdb .building-bright { background-color:#eeeeee !important; }
        body:not(.dark) .lssdb .extension-bright-bright { background-color:#ffffff !important; }
        body:not(.dark) .lssdb .extension-bright-dark { background-color:#dddddd !important; }
        body.dark .lssdb .building-dark { background-color:#323232 !important; }
        body.dark .lssdb .extension-dark-bright { background-color:#424242 !important; }
        body.dark .lssdb .extension-dark-dark { background-color:#222222 !important; }
        body.dark .lssdb .building-bright { background-color:#505050 !important; }
        body.dark .lssdb .extension-bright-bright { background-color:#606060 !important; }
        body.dark .lssdb .extension-bright-dark { background-color:#404040 !important; }
        .lssdb-drop { right:0; left:auto; max-height:50vh; overflow:auto; }
        .lssdb-drop > li > a { display:flex; justify-content:space-between; align-items:center; cursor:default; }
        body.dark .lssdb .lssdb-drop { background-image:linear-gradient(to bottom, #505050 0, #000 100%); border-color:#000; }
        body.dark .lssdb .lssdb-drop > li > a { color:#fff; }
        body.dark .lssdb .lssdb-drop > li > a:hover { background-image:linear-gradient(to bottom, #5a5a5a 0, #353535 100%); }
        .lssdb td > .btn-group { display:flex; }

        `);

            // ---------- Öffnen ----------
            async function open(status = 0) {
                if (modals.length) return;
                startStatus = status;
                const content = h('div', { class: 'lssdb-wait' }, 'Gebäude und Fahrzeuge werden geladen…');
                const off = Fleet.subscribe(onFleet);                    // hält die Status über den Funk aktuell
                const reset = () => { onStatus = onBack = null; };
                const win = modal({ width: '96%', height: '96%', big: true, onclose: () => { off(); reset(); } }, h('h1', null, 'Dashboard'), content);
                try { await load(); } catch (e) {
                    ctx.error('Laden fehlgeschlagen', e);
                    content.replaceChildren(h('div', { class: 'alert alert-danger' }, `Die Daten ließen sich nicht laden (${e.message}). Bitte schließen und später noch einmal öffnen.`));
                    return;
                }
                if (!modals.includes(win)) return;
                const t = tabs([
                    { title: 'Zusammenfassung', render: summary },
                    { title: 'Statusübersicht', render: statusOverview },
                    { title: 'Gebäudeübersicht', render: buildingOverview },
                ], status ? 1 : 0, reset);
                content.replaceWith(t.el);
                t.start();
            }
            ctx.on(document, 'click', closeDrops);
            ctx.on(window, 'lsstb:status-overview', e => open(Number(e.detail) || 0));

            // ---------- Menüeintrag (unter dem Toolbox-Eintrag) ----------
            const MENU = 'lsstb-dashboard-menu';
            function ensureMenu() {
                const after = document.getElementById('lsstb-menu-item');
                if (!after || document.getElementById(MENU)) return;
                const li = after.cloneNode(false);
                li.id = MENU;
                li.append(h('a', { href: '#', class: document.getElementById('lsstb-menu-link')?.className, onclick: e => { e.preventDefault(); open(); } }, '📈 Dashboard'));
                after.after(li);
            }
            ensureMenu();
            ctx.interval(ensureMenu, 2000);
            ctx.onCleanup(() => {
                while (modals.length) modals.at(-1).close();
                document.getElementById(MENU)?.remove();
            });
        },
    });

    // ======================================================================
    // MODUL 27: Protokoll: Personal zuweisen (beendete Lehrgänge in der Leitstelle)
    // Grundregeln wie beim Wachen-Ausstatter: ein echter Klick = ein Fahrzeug, kein "Alle zuweisen", Klicks während einer
    // laufenden Zuweisung verfallen. Wer genommen wird und wann Status 6 gesetzt wird, steht bei STAFF.
    // ======================================================================
    // KURZ ERKLÄRT
    //   Was es tut:   Knopf an jedem Eintrag "Lehrgang erfolgreich": zeigt je Wache die Fahrzeuge, denen diese Ausbildung fehlt.
    //   Wann es lädt: Erst beim Klick, und nur die Wachen aus dem Eintrag.
    //   Braucht:      Gebäudeliste, Typdaten, Ausbildungs-Zuordnung (EDU), Zuweisung (STAFF).
    //   Anpassbar:    CFG (Suche nach "★ ANPASSBAR")
    register({
        id: 'protokoll-zuweisen',
        name: 'Protokoll: Personal zuweisen',
        description: 'Knopf an beendeten Lehrgängen im Protokoll: zeigt die Fahrzeuge der Wachen, denen diese Ausbildung fehlt, und besetzt sie mit einem Klick pro Fahrzeug.',
        where: 'Leitstelle > Protokoll',
        match: loc => /^\/buildings\/\d+(\/protocol\w*)?\/?$/.test(loc.pathname),

        init(ctx) {
            // ★ ANPASSBAR: Pausen dürfen größer werden, nicht kleiner.
            const CFG = {
                readPauseMs: 400, // Abstand zwischen reinen Abfragen
                blockedMs: 60000, // Pause, wenn der Server "429 zu viele Anfragen" meldet
                assignPauseMs: 1000, // Mindestabstand zwischen zwei Zuweisungen
                buyJitterMs: 300, // zufälliger Aufschlag
            };
            const { h } = ctx.dom;
            const S = { busy: false, pauseUntil: 0, blocked: false };
            const request = STAFF.createRequest(S, CFG);
            const clean = el => el.textContent.replace(/\s+/g, ' ').trim();
            const cells = tr => [...tr.children].filter(x => x.tagName === 'TD');
            const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;
            const lock = on => { S.busy = on; document.body.classList.toggle('lsstb-pz-busy', on); };
            ctx.onCleanup(() => document.body.classList.remove('lsstb-pz-busy'));
            const added = new Set();                 // alles, was dieses Modul in die Seite gesetzt hat
            const seen = new WeakSet();              // schon geprüfte Zeilen
            ctx.onCleanup(() => added.forEach(el => el.remove()));
            ctx.addStyle(`
                .lsstb-pz-btn { margin-left:8px; }
                .lsstb-pz { padding:8px; border:1px solid rgba(128,128,128,.5); border-radius:4px; }
                .lsstb-pz h5 { margin:10px 0 4px; font-weight:bold; }
                .lsstb-pz h5:first-child { margin-top:0; }
                .lsstb-pz .lsstb-pz-row { display:flex; flex-wrap:wrap; gap:6px; align-items:center; padding:4px 0; border-top:1px solid rgba(128,128,128,.3); }
                .lsstb-pz .lsstb-pz-row > span:first-child { flex:1 1 200px; }
                .lsstb-pz-busy .lsstb-pz-row button { opacity:.5; cursor:not-allowed; }
                .lsstb-pz .lsstb-pz-msg { flex-basis:100%; }
                .lsstb-pz .lsstb-pz-msg:empty { display:none; }`);

            // Eintrag lesen: { course, stations: Map(Wachen-ID -> { name, people }), last }. Die Leute stehen in derselben Zeile
            // oder in Zeilen ohne eigenes Datum darunter. Der erste Gebäude-Link ist die Schule, der zählt nicht mit.
            function readEntry(tr) {
                const tds = cells(tr);
                const at = tds.findIndex(td => clean(td) === 'Lehrgang erfolgreich');
                const course = at >= 0 && tds[at + 1] ? clean(tds[at + 1]) : '';
                if (!course) return null;
                const rows = [tr];
                for (let next = tr.nextElementSibling; next && !/\d{1,2}:\d{2} Uhr/.test(next.cells?.[0]?.textContent ?? ''); next = next.nextElementSibling) rows.push(next);
                const links = rows.flatMap(r => [...r.querySelectorAll('a[href*="/buildings/"]')]);
                const stations = new Map();
                for (const a of links.slice(1)) {
                    const id = a.getAttribute('href').match(/\/buildings\/(\d+)/)?.[1];
                    if (!id) continue;
                    const s = stations.get(id) ?? { name: clean(a), people: 0 };
                    s.people++;
                    stations.set(id, s);
                }
                return stations.size ? { course, cell: tds[at + 1], stations, last: rows.at(-1) } : null;
            }

            function addButtons() {
                const root = document.getElementById('tab_protocol') ?? document.getElementById('protocol_table') ?? document;
                for (const tr of root.querySelectorAll('tr')) {
                    if (seen.has(tr)) continue;
                    seen.add(tr);
                    const entry = readEntry(tr);
                    if (!entry) continue;
                    let panel = null;
                    const button = h('button', { type: 'button', className: 'btn btn-xs btn-default lsstb-pz-btn', textContent: 'Personal zuweisen' });
                    button.setAttribute('aria-expanded', 'false');
                    button.addEventListener('click', e => {
                        e.preventDefault();
                        if (!panel) {
                            const box = h('div', { className: 'lsstb-pz' });
                            panel = h('tr', {}, h('td', { colSpan: 20 }, box));
                            seen.add(panel);
                            added.add(panel);
                            entry.last.after(panel);
                            fillPanel(box, entry);
                        } else panel.hidden = !panel.hidden;
                        button.setAttribute('aria-expanded', String(!panel.hidden));
                    });
                    added.add(button);
                    entry.cell.append(button);
                }
            }

            async function fillPanel(box, { course, stations }) {
                box.textContent = 'Lade Wachen …';
                let buildings, types;
                try {
                    [buildings, types] = await Promise.all([ctx.api.buildings(), ctx.api.vehicleTypes()]);
                } catch (e) {
                    box.replaceChildren(`Gebäudeliste nicht ladbar: ${e.message} `, retry(() => fillPanel(box, { course, stations })));
                    return;
                }
                box.replaceChildren();
                const parts = [...stations].map(([id, s]) => {
                    const list = h('div', { textContent: 'wartet …' });
                    box.append(h('h5', {}, `${s.name} `, h('small', {}, `${many(s.people, 'Person', 'Personen')} ausgebildet`)), list);
                    return { list, building: buildings.find(b => String(b.id) === id), id };
                });
                for (const p of parts) {
                    if (!box.isConnected) return;    // Seite oder Modul inzwischen geschlossen
                    await fillStation(p, course, types);
                }
            }
            const retry = fn => h('button', { type: 'button', className: 'btn btn-xs btn-default', textContent: 'Noch einmal', onclick: fn });

            async function fillStation(part, course, types) {
                const { list, building, id } = part;
                if (!building) { list.textContent = 'Diese Wache gehört nicht (mehr) dir.'; return; }
                list.textContent = 'Lade Fahrzeuge …';
                try {
                    const res = await request(`/api/v2/buildings/${id}/vehicles`, { cache: 'no-store', headers: { Accept: 'application/json' } });
                    if (!res.ok) throw new Error(`Fahrzeuge nicht ladbar (${res.status}).`);
                    const data = await res.json();
                    const fitting = Object.values(data?.result ?? data ?? {}).map(v => {
                        const typ = types[v.vehicle_type];
                        const crew = v.max_personnel_override || STAFF.seatsOf(typ);   // im Spiel weniger Plätze eingestellt: das gilt
                        return { v, typ, crew, courses: STAFF.coursesFor(v.vehicle_type, typ, building, crew) };
                    }).filter(x => x.courses.some(c => EDU.matchEduName(c.name, course)));
                    const open = fitting.filter(x => (x.v.assigned_personnel_count ?? 0) < x.crew);
                    open.sort((a, b) => String(a.v.caption).localeCompare(String(b.v.caption), 'de', { numeric: true }));
                    list.replaceChildren(...(open.length ? open.map(vehicleRow)
                        : [fitting.length ? `Alle passenden Fahrzeuge sind schon besetzt (${fitting.length}).` : 'Hier steht kein Fahrzeug, das diese Ausbildung braucht.']));
                } catch (e) {
                    list.replaceChildren(`${e.message} `, retry(() => fillStation(part, course, types)));
                }
            }

            function vehicleRow({ v, typ, crew, courses }) {
                const type = typ?.caption ?? `Fahrzeugtyp ${v.vehicle_type}`;
                const name = v.caption && v.caption !== type ? `${v.caption} (${type})` : type;
                const count = h('small', { textContent: ` ${v.assigned_personnel_count ?? 0} von ${crew} besetzt${Number(v.fms_real) === 6 ? ', Status 6' : ''}` });
                const msg = h('div', { className: 'lsstb-pz-msg' });
                msg.setAttribute('role', 'status');
                const say = (kind, text) => { msg.className = `lsstb-pz-msg ${{ ok: 'text-success', err: 'text-danger' }[kind] ?? ''}`; msg.textContent = text; };
                // Ein Klick, eine Aktion: während eine läuft und in der Pause danach ist jeder weitere Klick wirkungslos
                const once = async (event, fn) => {
                    if (!event.isTrusted || S.busy || Date.now() < S.pauseUntil) return;
                    lock(true);
                    try { await fn(); } catch (e) { say('err', e.message); }
                    await new Promise(r => setTimeout(r, CFG.assignPauseMs));
                    lock(false);
                };
                const go = h('button', { type: 'button', className: 'btn btn-xs btn-success', textContent: 'Zuweisen' });
                go.addEventListener('click', event => once(event, async () => {
                    go.disabled = true;
                    try {
                        say('', 'Personal wird geprüft …');
                        const r = await STAFF.assign({ id: v.id, courses, crew, fms: Number(v.fms_real), request, CFG, say: text => say('', text) });
                        say(r.kind, r.text);
                        if (r.set6) v.fms_real = 6;
                        if (r.complete) { go.remove(); count.textContent = ' fertig besetzt'; }
                        if (r.s2) {
                            const back = h('button', { type: 'button', className: 'btn btn-xs btn-default', textContent: 'Auf Status 2 setzen' });
                            back.addEventListener('click', ev => once(ev, async () => {
                                back.disabled = true;
                                try { await STAFF.setStatus(request, v.id, 2); say('ok', 'Fahrzeug steht wieder auf Status 2.'); } finally { back.disabled = false; }
                            }));
                            msg.append(' ', back);
                        }
                    } finally { go.disabled = false; }
                }));
                const hand = h('a', { className: 'btn btn-xs btn-default', href: `/vehicles/${v.id}/zuweisung`, target: '_blank', rel: 'noopener', textContent: 'Von Hand' });
                return h('div', { className: 'lsstb-pz-row' }, h('span', {}, name, count), go, hand, msg);
            }

            // Das Spiel lädt den Protokoll-Tab erst beim Anklicken nach
            let timer = null;
            const observer = new MutationObserver(() => { timer ??= setTimeout(() => { timer = null; addButtons(); }, 300); });
            observer.observe(document.body, { childList: true, subtree: true });
            ctx.onCleanup(() => { observer.disconnect(); clearTimeout(timer); });
            addButtons();
        },
    });

    // ======================================================================
    // NEUES MODUL HINZUFÜGEN – Vorlage (einfach kopieren und ausfüllen):
    //
    // register({
    //     id: 'mein-modul',                      // eindeutig, keine Leerzeichen
    //     name: 'Mein Modul',
    //     description: 'Was es macht.',
    //     where: 'Einsatzfenster',               // nur Anzeige im Panel; die Spalte dort steht oben bei GROUPS
    //     defaultEnabled: true,
    //     match: loc => loc.pathname.startsWith('/missions/'),
    //     init(ctx) {
    //         ctx.addStyle('.foo { color: red; }');        // wird beim Ausschalten entfernt
    //         ctx.on(document, 'click', e => { ... });     // dito
    //         ctx.interval(() => { ... }, 1000);           // dito
    //         ctx.onCleanup(() => { /* eigenes Aufräumen */ });
    //         // ctx.get('key', default) / ctx.set('key', wert) für Einstellungen
    //     },
    // });
    // ======================================================================

    // ======================================================================
    // TYPDATEN: Fahrzeug- und Gebäudetypen
    // Quelle: LSS-Manager V4 (LSS-Manager-Team), CC BY-NC-SA 4.0, siehe LIZENZEN am Dateianfang.
    //   Gekürzt auf die Felder, die die Toolbox braucht.
    // Erzeugt mit werkzeuge/typdaten.mjs, dort steht auch, wie du sie erneuerst. Nicht von Hand umbauen.
    // ======================================================================
    // <typdaten>
    const TYPE_DATA = {
        "stand": "2026-12-31",
        "vehicles": {
            "0": {"caption":"LF 20","color":"#cc0000","credits":5000,"staff":{"min":1,"max":9},"maxPersonnel":9,"possibleBuildings":[0,18],"waterTank":2000,"foamTank":150},
            "1": {"caption":"LF 10","color":"#bb0000","credits":5000,"staff":{"min":1,"max":9},"maxPersonnel":9,"possibleBuildings":[0,18],"waterTank":1200,"foamTank":150},
            "2": {"caption":"DLK 23","color":"#d92626","credits":10000,"staff":{"min":1,"max":3},"maxPersonnel":3,"possibleBuildings":[0,18]},
            "3": {"caption":"ELW 1","color":"#d02525","credits":10000,"staff":{"min":1,"max":3},"maxPersonnel":3,"possibleBuildings":[0,18]},
            "4": {"caption":"RW","color":"#ad1f1f","credits":12180,"staff":{"min":1,"max":3},"maxPersonnel":3,"possibleBuildings":[0,18]},
            "5": {"caption":"GW-A","color":"#9c1c1c","credits":11680,"staff":{"min":1,"max":3},"maxPersonnel":3,"possibleBuildings":[0,18]},
            "6": {"caption":"LF 8/6","color":"#aa0000","credits":5000,"staff":{"min":1,"max":9},"maxPersonnel":9,"possibleBuildings":[0,18],"waterTank":600,"foamTank":150},
            "7": {"caption":"LF 20/16","color":"#990000","credits":5000,"staff":{"min":1,"max":9},"maxPersonnel":9,"possibleBuildings":[0,18],"waterTank":1600,"foamTank":150},
            "8": {"caption":"LF 10/6","color":"#880000","credits":5000,"staff":{"min":1,"max":9},"maxPersonnel":9,"possibleBuildings":[0,18],"waterTank":600,"foamTank":150},
            "9": {"caption":"LF 16-TS","color":"#770000","credits":5000,"staff":{"min":1,"max":9},"maxPersonnel":9,"possibleBuildings":[0,18],"waterTank":0,"foamTank":150},
            "10": {"caption":"GW-Öl","color":"#8b1818","credits":12000,"staff":{"min":1,"max":3},"maxPersonnel":3,"possibleBuildings":[0,18]},
            "11": {"caption":"GW-L2-Wasser","color":"#e61919","credits":17300,"staff":{"min":1,"max":3},"maxPersonnel":3,"possibleBuildings":[0,18],"waterBonus":25},
            "12": {"caption":"GW-Messtechnik","color":"#791515","credits":18300,"staff":{"min":1,"max":3,"training":{"Feuerwehr":{"gw_messtechnik":{"all":true}}}},"schooling":{"Feuerwehr":{"GW-Messtechnik Lehrgang":{"all":true}}},"maxPersonnel":3,"possibleBuildings":[0,18]},
            "13": {"caption":"SW 1000","color":"#dc1818","credits":17300,"staff":{"min":1,"max":3},"maxPersonnel":3,"possibleBuildings":[0,18],"waterBonus":25},
            "14": {"caption":"SW 2000","color":"#ca1616","credits":17300,"staff":{"min":1,"max":6},"maxPersonnel":6,"possibleBuildings":[0,18],"waterBonus":25},
            "15": {"caption":"SW 2000-Tr","color":"#b81414","credits":17300,"staff":{"min":1,"max":3},"maxPersonnel":3,"possibleBuildings":[0,18],"waterBonus":25},
            "16": {"caption":"SW-Kats","color":"#a51212","credits":17300,"staff":{"min":1,"max":3},"maxPersonnel":3,"possibleBuildings":[0,18],"waterBonus":25},
            "17": {"caption":"TLF 2000","color":"#cc2222","credits":5000,"staff":{"min":1,"max":3},"maxPersonnel":3,"possibleBuildings":[0,18],"waterTank":2000,"foamTank":150},
            "18": {"caption":"TLF 3000","color":"#bb2222","credits":5000,"staff":{"min":1,"max":3},"maxPersonnel":3,"possibleBuildings":[0,18],"waterTank":3000,"foamTank":150},
            "19": {"caption":"TLF 8/8","color":"#aa2222","credits":5000,"staff":{"min":1,"max":3},"maxPersonnel":3,"possibleBuildings":[0,18],"waterTank":800,"foamTank":150},
            "20": {"caption":"TLF 8/18","color":"#992222","credits":5000,"staff":{"min":1,"max":3},"maxPersonnel":3,"possibleBuildings":[0,18],"waterTank":1800,"foamTank":150},
            "21": {"caption":"TLF 16/24-Tr","color":"#882222","credits":5000,"staff":{"min":1,"max":3},"maxPersonnel":3,"possibleBuildings":[0,18],"waterTank":2400,"foamTank":150},
            "22": {"caption":"TLF 16/25","color":"#772222","credits":5000,"staff":{"min":1,"max":6},"maxPersonnel":6,"possibleBuildings":[0,18],"waterTank":2400,"foamTank":750},
            "23": {"caption":"TLF 16/45","color":"#662222","credits":5000,"staff":{"min":1,"max":3},"maxPersonnel":3,"possibleBuildings":[0,18],"waterTank":4500,"foamTank":750},
            "24": {"caption":"TLF 20/40","color":"#552222","credits":5000,"staff":{"min":1,"max":3},"maxPersonnel":3,"possibleBuildings":[0,18],"waterTank":4000,"foamTank":150},
            "25": {"caption":"TLF 20/40-SL","color":"#442222","credits":5000,"staff":{"min":1,"max":3},"maxPersonnel":3,"possibleBuildings":[0,18],"waterTank":4000,"foamTank":750},
            "26": {"caption":"TLF 16","color":"#332222","credits":5000,"staff":{"min":1,"max":3},"maxPersonnel":3,"possibleBuildings":[0,18],"waterTank":1800,"foamTank":150},
            "27": {"caption":"GW-Gefahrgut","color":"#681212","credits":19200,"staff":{"min":1,"max":3,"training":{"Feuerwehr":{"gw_gefahrgut":{"all":true}}}},"schooling":{"Feuerwehr":{"GW-Gefahrgut Lehrgang":{"all":true}}},"maxPersonnel":3,"possibleBuildings":[0,18]},
            "28": {"caption":"RTW","color":"#f59f00","credits":5000,"staff":{"min":1,"max":2},"maxPersonnel":2,"possibleBuildings":[0,18,2,12,20,25]},
            "29": {"caption":"NEF","color":"#e09200","credits":20000,"staff":{"min":1,"max":2,"training":{"Feuerwehr":{"notarzt":{"all":true}},"Rettungsdienst":{"notarzt":{"all":true}}}},"schooling":{"Feuerwehr":{"Notarzt-Ausbildung":{"all":true}},"Rettungsdienst":{"Notarzt-Ausbildung":{"all":true}}},"maxPersonnel":2,"possibleBuildings":[0,18,2,20,25]},
            "30": {"caption":"HLF 20","color":"#440000","credits":20000,"staff":{"min":1,"max":9},"maxPersonnel":9,"possibleBuildings":[0,18],"waterTank":1600,"foamTank":150},
            "31": {"caption":"RTH","color":"#ddaa3c","credits":300000,"staff":{"min":1,"max":2,"training":{"Rettungsdienst":{"notarzt":{"all":true}}}},"schooling":{"Rettungsdienst":{"Notarzt-Ausbildung":{"all":true}}},"maxPersonnel":2,"possibleBuildings":[5]},
            "32": {"caption":"FuStW","color":"#005500","credits":5000,"staff":{"min":1,"max":2},"maxPersonnel":2,"possibleBuildings":[6,19]},
            "33": {"caption":"GW-Höhenrettung","color":"#570f0f","credits":19500,"staff":{"min":1,"max":9,"training":{"Feuerwehr":{"gw_hoehenrettung":{"all":true}}}},"schooling":{"Feuerwehr":{"Höhenrettung Lehrgang":{"all":true}}},"maxPersonnel":9,"possibleBuildings":[0,18]},
            "34": {"caption":"ELW 2","color":"#bf2222","credits":25500,"staff":{"min":1,"max":6,"training":{"Feuerwehr":{"elw2":{"all":true}}}},"schooling":{"Feuerwehr":{"ELW 2 Lehrgang":{"all":true}}},"maxPersonnel":6,"possibleBuildings":[0,18]},
            "35": {"caption":"leBefKw","color":"#288f28","credits":10000,"staff":{"min":1,"max":3,"training":{"Polizei":{"police_einsatzleiter":{"all":true}}}},"schooling":{"Polizei":{"Zugführer (leBefKw)":{"all":true}}},"maxPersonnel":3,"possibleBuildings":[11]},
            "36": {"caption":"MTW","color":"#450c0c","credits":2500,"staff":{"min":1,"max":9},"maxPersonnel":9,"possibleBuildings":[0,18]},
            "37": {"caption":"TSF-W","color":"#4a0303","credits":5000,"staff":{"min":1,"max":6},"maxPersonnel":6,"possibleBuildings":[0,18],"waterTank":500,"foamTank":150},
            "38": {"caption":"KTW","color":"#ffb61a","credits":5000,"staff":{"min":1,"max":2},"maxPersonnel":2,"possibleBuildings":[0,2,18,20,25]},
            "39": {"caption":"GKW","color":"#00138f","credits":13000,"staff":{"min":1,"max":9},"maxPersonnel":9,"possibleBuildings":[9]},
            "40": {"caption":"MTW-TZ","color":"#0016a3","credits":2500,"staff":{"min":1,"max":4,"training":{"THW":{"thw_zugtrupp":{"all":true}}}},"schooling":{"THW":{"Zugtrupp":{"all":true}}},"maxPersonnel":4,"possibleBuildings":[9]},
            "41": {"caption":"MzGW (FGr N)","color":"#0018b8","credits":15000,"staff":{"min":1,"max":9},"maxPersonnel":9,"possibleBuildings":[9]},
            "42": {"caption":"LKW K 9","color":"#001bcc","credits":15000,"staff":{"min":1,"max":3,"training":{"THW":{"thw_raumen":{"all":true}}}},"schooling":{"THW":{"Fachgruppe Räumen":{"all":true}}},"maxPersonnel":3,"possibleBuildings":[9]},
            "43": {"caption":"BRmG R","color":"#001ee0","credits":15000,"staff":{"min":0,"max":0},"maxPersonnel":0,"possibleBuildings":[9],"isTrailer":true,"tractiveVehicles":[42]},
            "44": {"caption":"Anh DLE","color":"#0021f5","credits":10000,"staff":{"min":0,"max":0},"maxPersonnel":0,"possibleBuildings":[9],"isTrailer":true,"tractiveVehicles":[39,40,41,45]},
            "45": {"caption":"MLW 5","color":"#0a2bff","credits":2500,"staff":{"min":1,"max":6,"training":{"THW":{"thw_raumen":{"all":true}}}},"schooling":{"THW":{"Fachgruppe Räumen":{"all":true}}},"maxPersonnel":6,"possibleBuildings":[9]},
            "46": {"caption":"WLF","color":"#f04242","credits":5000,"staff":{"min":1,"max":3,"training":{"Feuerwehr":{"wechsellader":{"all":true}}}},"schooling":{"Feuerwehr":{"Wechsellader Lehrgang":{"all":true}}},"maxPersonnel":3,"possibleBuildings":[0,18]},
            "47": {"caption":"AB-Rüst","color":"#ad0e0e","credits":6000,"staff":{"min":0,"max":0},"maxPersonnel":0,"possibleBuildings":[0,18],"isTrailer":true,"tractiveVehicles":[46]},
            "48": {"caption":"AB-Atemschutz","color":"#9c0b0b","credits":6000,"staff":{"min":0,"max":0},"maxPersonnel":0,"possibleBuildings":[0,18],"isTrailer":true,"tractiveVehicles":[46]},
            "49": {"caption":"AB-Öl","color":"#8b0707","credits":6000,"staff":{"min":0,"max":0},"maxPersonnel":0,"possibleBuildings":[0,18],"isTrailer":true,"tractiveVehicles":[46]},
            "50": {"caption":"GruKw","color":"#2d9f29","credits":10000,"staff":{"min":1,"max":9},"maxPersonnel":9,"possibleBuildings":[11]},
            "51": {"caption":"FüKW (Polizei)","color":"#31af31","credits":17500,"staff":{"min":1,"max":3,"training":{"Polizei":{"police_fukw":{"all":true}}}},"schooling":{"Polizei":{"Hundertschaftsführer (FüKw)":{"all":true}}},"maxPersonnel":3,"possibleBuildings":[11,17]},
            "52": {"caption":"GefKw","color":"#36bf36","credits":13000,"staff":{"min":1,"max":2},"maxPersonnel":2,"possibleBuildings":[6,11]},
            "53": {"caption":"Dekon-P","color":"#450909","credits":23100,"staff":{"min":1,"max":6,"trainingAtScene":6,"training":{"Feuerwehr":{"dekon_p":{"min":0}}}},"schooling":{"Feuerwehr":{"Dekon-P Lehrgang":{"min":0}}},"maxPersonnel":6,"possibleBuildings":[0,18]},
            "54": {"caption":"AB-Dekon-P","color":"#450707","credits":6000,"staff":{"min":0,"max":0,"trainingAtScene":6,"training":{"Feuerwehr":{"dekon_p":{"all":true}}}},"schooling":{"Feuerwehr":{"Dekon-P Lehrgang":{"all":true}}},"maxPersonnel":0,"possibleBuildings":[0,18],"isTrailer":true,"tractiveVehicles":[46]},
            "55": {"caption":"KdoW-LNA","color":"#805c0f","credits":20000,"staff":{"min":1,"max":1,"training":{"Rettungsdienst":{"lna":{"all":true}}}},"schooling":{"Rettungsdienst":{"LNA-Ausbildung":{"all":true}}},"maxPersonnel":1,"possibleBuildings":[2,20]},
            "56": {"caption":"KdoW-OrgL","color":"#926911","credits":20000,"staff":{"min":1,"max":1,"training":{"Rettungsdienst":{"orgl":{"all":true}}}},"schooling":{"Rettungsdienst":{"OrgL-Ausbildung":{"all":true}}},"maxPersonnel":1,"possibleBuildings":[2,20]},
            "57": {"caption":"FwK","color":"#230606","credits":30000,"staff":{"min":1,"max":2,"training":{"Feuerwehr":{"fwk":{"all":true}}}},"schooling":{"Feuerwehr":{"Feuerwehrkran Lehrgang":{"all":true}}},"maxPersonnel":2,"possibleBuildings":[0,18]},
            "58": {"caption":"KTW Typ B","color":"#cc5200","credits":5000,"staff":{"min":1,"max":2},"maxPersonnel":2,"possibleBuildings":[12]},
            "59": {"caption":"ELW 1 (SEG)","color":"#a34100","credits":5000,"staff":{"min":1,"max":2,"training":{"Rettungsdienst":{"seg_elw":{"all":true}}}},"schooling":{"Rettungsdienst":{"SEG - Einsatzleitung":{"all":true}}},"maxPersonnel":2,"possibleBuildings":[12]},
            "60": {"caption":"GW-San","color":"#8f3900","credits":10000,"staff":{"min":6,"max":6,"training":{"Rettungsdienst":{"seg_gw_san":{"all":true}}}},"schooling":{"Rettungsdienst":{"SEG - GW-San":{"all":true}}},"maxPersonnel":6,"possibleBuildings":[12]},
            "61": {"caption":"Polizeihubschrauber","color":"#14743f","credits":300000,"staff":{"min":1,"max":3,"training":{"Polizei":{"polizeihubschrauber":{"all":true}}}},"schooling":{"Polizei":{"Polizeihubschrauber":{"all":true}}},"maxPersonnel":3,"possibleBuildings":[13]},
            "62": {"caption":"AB-Schlauch","color":"#e60808","credits":6000,"staff":{"min":0,"max":0},"maxPersonnel":0,"possibleBuildings":[0,18],"isTrailer":true,"tractiveVehicles":[46],"waterBonus":25},
            "63": {"caption":"GW-Taucher","color":"#88ecc4","credits":10000,"staff":{"min":2,"max":2,"training":{"Feuerwehr":{"gw_taucher":{"all":true}},"Rettungsdienst":{"gw_taucher":{"all":true}}}},"schooling":{"Feuerwehr":{"GW-Taucher Lehrgang":{"all":true}},"Rettungsdienst":{"GW-Taucher Lehrgang":{"all":true}}},"maxPersonnel":2,"possibleBuildings":[0,12,15,18]},
            "64": {"caption":"GW-Wasserrettung","color":"#91dab5","credits":10000,"staff":{"min":1,"max":6,"training":{"Feuerwehr":{"gw_wasserrettung":{"all":true}},"Rettungsdienst":{"gw_wasserrettung":{"all":true}}}},"schooling":{"Feuerwehr":{"GW-Wasserrettung Lehrgang":{"all":true}},"Rettungsdienst":{"GW-Wasserrettung Lehrgang":{"all":true}}},"maxPersonnel":6,"possibleBuildings":[0,12,15,18]},
            "65": {"caption":"LKW 7 Lkr 19 tm","color":"#123183","credits":15000,"staff":{"min":1,"max":2},"maxPersonnel":2,"possibleBuildings":[9]},
            "66": {"caption":"Anh MzB","color":"#1b428a","credits":6000,"staff":{"min":0,"max":0,"trainingAtScene":4,"training":{"THW":{"gw_wasserrettung":{"all":true}}}},"schooling":{"THW":{"Fachgruppe Wassergefahren":{"all":true}}},"maxPersonnel":0,"possibleBuildings":[9],"isTrailer":true,"tractiveVehicles":[65]},
            "67": {"caption":"Anh SchlB","color":"#245390","credits":6000,"staff":{"min":0,"max":0,"trainingAtScene":4,"training":{"THW":{"gw_wasserrettung":{"all":true}}}},"schooling":{"THW":{"Fachgruppe Wassergefahren":{"all":true}}},"maxPersonnel":0,"possibleBuildings":[9],"isTrailer":true,"tractiveVehicles":[65]},
            "68": {"caption":"Anh MzAB","color":"#296497","credits":6000,"staff":{"min":0,"max":0,"trainingAtScene":4,"training":{"THW":{"gw_wasserrettung":{"all":true}}}},"schooling":{"THW":{"Fachgruppe Wassergefahren":{"all":true}}},"maxPersonnel":0,"possibleBuildings":[9],"isTrailer":true,"tractiveVehicles":[65]},
            "69": {"caption":"Tauchkraftwagen","color":"#36759e","credits":10000,"staff":{"min":1,"max":2,"training":{"THW":{"gw_taucher":{"all":true}}}},"schooling":{"THW":{"Fachgruppe Bergungstaucher":{"all":true}}},"maxPersonnel":2,"possibleBuildings":[9]},
            "70": {"caption":"MZB","color":"#9ac8a6","credits":6000,"staff":{"min":0,"max":0,"trainingAtScene":4,"training":{"Feuerwehr":{"gw_wasserrettung":{"all":true}},"Rettungsdienst":{"gw_wasserrettung":{"all":true}}}},"schooling":{"Feuerwehr":{"GW-Wasserrettung Lehrgang":{"all":true}},"Rettungsdienst":{"GW-Wasserrettung Lehrgang":{"all":true}}},"maxPersonnel":0,"possibleBuildings":[0,12,15,18],"isTrailer":true,"tractiveVehicles":[63,64]},
            "71": {"caption":"AB-MZB","color":"#bf7f6a","credits":6000,"staff":{"min":0,"max":0,"trainingAtScene":4,"training":{"Feuerwehr":{"gw_wasserrettung":{"all":true}},"Rettungsdienst":{"gw_wasserrettung":{"all":true}}}},"schooling":{"Feuerwehr":{"GW-Wasserrettung Lehrgang":{"all":true}},"Rettungsdienst":{"GW-Wasserrettung Lehrgang":{"all":true}}},"maxPersonnel":0,"possibleBuildings":[0,18],"isTrailer":true,"tractiveVehicles":[46]},
            "72": {"caption":"WaWe 10","color":"#36b15d","credits":32000,"staff":{"min":5,"max":5,"training":{"Polizei":{"police_wasserwerfer":{"all":true}}}},"schooling":{"Polizei":{"Wasserwerfer":{"all":true}}},"maxPersonnel":5,"possibleBuildings":[11]},
            "73": {"caption":"GRTW","color":"#cc8500","credits":25000,"staff":{"min":6,"max":6,"training":{"Feuerwehr":{"notarzt":{"min":1}},"Rettungsdienst":{"notarzt":{"min":1}}}},"schooling":{"Feuerwehr":{"Notarzt-Ausbildung":{"min":1}},"Rettungsdienst":{"Notarzt-Ausbildung":{"min":1}}},"maxPersonnel":6,"possibleBuildings":[0,2,18,20,25]},
            "74": {"caption":"NAW","color":"#b87700","credits":25000,"staff":{"min":3,"max":3,"training":{"Feuerwehr":{"notarzt":{"min":1}},"Rettungsdienst":{"notarzt":{"min":1}}}},"schooling":{"Feuerwehr":{"Notarzt-Ausbildung":{"min":1}},"Rettungsdienst":{"Notarzt-Ausbildung":{"min":1}}},"maxPersonnel":3,"possibleBuildings":[0,2,18,20,25]},
            "75": {"caption":"FLF","color":"#7a534a","credits":80000,"staff":{"min":2,"max":3,"training":{"Feuerwehr":{"arff":{"all":true}}}},"schooling":{"Feuerwehr":{"Flugfeldlöschfahrzeug-Ausbildung":{"all":true}}},"maxPersonnel":3,"possibleBuildings":[0,18],"waterTank":12000,"foamTank":1500},
            "76": {"caption":"Rettungstreppe","color":"#6f6157","credits":20000,"staff":{"min":2,"max":2,"training":{"Feuerwehr":{"rettungstreppe":{"all":true}}}},"schooling":{"Feuerwehr":{"Rettungstreppen-Ausbildung":{"all":true}}},"maxPersonnel":2,"possibleBuildings":[0,18]},
            "77": {"caption":"AB-Gefahrgut","color":"#680101","credits":6000,"staff":{"min":0,"max":0,"trainingAtScene":1,"training":{"Feuerwehr":{"gw_gefahrgut":{"all":true}}}},"schooling":{"Feuerwehr":{"GW-Gefahrgut Lehrgang":{"all":true}}},"maxPersonnel":0,"possibleBuildings":[0,18],"isTrailer":true,"tractiveVehicles":[46]},
            "78": {"caption":"AB-Einsatzleitung","color":"#bf1111","credits":6000,"staff":{"min":0,"max":0,"trainingAtScene":1,"training":{"Feuerwehr":{"elw2":{"all":true}}}},"schooling":{"Feuerwehr":{"ELW 2 Lehrgang":{"all":true}}},"maxPersonnel":0,"possibleBuildings":[0,18],"isTrailer":true,"tractiveVehicles":[46]},
            "79": {"caption":"SEK - ZF","color":"#217d1a","credits":10000,"staff":{"min":3,"max":4,"training":{"Polizei":{"police_sek":{"all":true}}}},"schooling":{"Polizei":{"SEK":{"all":true}}},"maxPersonnel":4,"possibleBuildings":[11,17]},
            "80": {"caption":"SEK - MTF","color":"#1a7d1b","credits":10000,"staff":{"min":9,"max":9,"training":{"Polizei":{"police_sek":{"all":true}}}},"schooling":{"Polizei":{"SEK":{"all":true}}},"maxPersonnel":9,"possibleBuildings":[11,17]},
            "81": {"caption":"MEK - ZF","color":"#1a7d22","credits":10000,"staff":{"min":3,"max":4,"training":{"Polizei":{"police_mek":{"all":true}}}},"schooling":{"Polizei":{"MEK":{"all":true}}},"maxPersonnel":4,"possibleBuildings":[11,17]},
            "82": {"caption":"MEK - MTF","color":"#1a7d2a","credits":10000,"staff":{"min":9,"max":9,"training":{"Polizei":{"police_mek":{"all":true}}}},"schooling":{"Polizei":{"MEK":{"all":true}}},"maxPersonnel":9,"possibleBuildings":[11,17]},
            "83": {"caption":"GW-Werkfeuerwehr","color":"#99222b","credits":15000,"staff":{"min":1,"max":9,"training":{"Feuerwehr":{"werkfeuerwehr":{"all":true}}}},"schooling":{"Feuerwehr":{"Werkfeuerwehr-Ausbildung":{"all":true}}},"maxPersonnel":9,"possibleBuildings":[0,18]},
            "84": {"caption":"ULF mit Löscharm","color":"#992234","credits":20000,"staff":{"min":1,"max":3,"training":{"Feuerwehr":{"werkfeuerwehr":{"all":true}}}},"schooling":{"Feuerwehr":{"Werkfeuerwehr-Ausbildung":{"all":true}}},"maxPersonnel":3,"possibleBuildings":[0,18],"waterTank":5000,"foamTank":3000},
            "85": {"caption":"TM 50","color":"#992b22","credits":20000,"staff":{"min":1,"max":3,"training":{"Feuerwehr":{"werkfeuerwehr":{"all":true}}}},"schooling":{"Feuerwehr":{"Werkfeuerwehr-Ausbildung":{"all":true}}},"maxPersonnel":3,"possibleBuildings":[0,18]},
            "86": {"caption":"Turbolöscher","color":"#993422","credits":12500,"staff":{"min":1,"max":3,"training":{"Feuerwehr":{"werkfeuerwehr":{"all":true}}}},"schooling":{"Feuerwehr":{"Werkfeuerwehr-Ausbildung":{"all":true}}},"maxPersonnel":3,"possibleBuildings":[0,18]},
            "87": {"caption":"TLF 4000","color":"#dd2222","credits":5000,"staff":{"min":1,"max":3},"maxPersonnel":3,"possibleBuildings":[0,18],"waterTank":4000,"foamTank":500},
            "88": {"caption":"KLF","color":"#660000","credits":5000,"staff":{"min":1,"max":6},"maxPersonnel":6,"possibleBuildings":[0,18],"waterTank":500,"foamTank":150},
            "89": {"caption":"MLF","color":"#550000","credits":5000,"staff":{"min":1,"max":6},"maxPersonnel":6,"possibleBuildings":[0,18],"waterTank":1000,"foamTank":150},
            "90": {"caption":"HLF 10","color":"#330000","credits":20000,"staff":{"min":1,"max":9},"maxPersonnel":9,"possibleBuildings":[0,18],"waterTank":1000,"foamTank":150},
            "91": {"caption":"Rettungshundefahrzeug","color":"#864708","credits":25000,"staff":{"min":4,"max":5,"training":{"Rettungsdienst":{"seg_rescue_dogs":{"all":true}}}},"schooling":{"Rettungsdienst":{"Rettungshundeführer":{"all":true}}},"maxPersonnel":5,"possibleBuildings":[12,21]},
            "92": {"caption":"Anh Hund","color":"#131f6e","credits":6000,"staff":{"min":0,"max":0,"training":{"THW":{"thw_rescue_dogs":{"all":true}}}},"schooling":{"THW":{"Fachgruppe Rettungshundeführer":{"all":true}}},"maxPersonnel":0,"possibleBuildings":[9],"isTrailer":true,"tractiveVehicles":[93]},
            "93": {"caption":"MTW-O","color":"#14165e","credits":19000,"staff":{"min":4,"max":5},"maxPersonnel":5,"possibleBuildings":[9]},
            "94": {"caption":"DHuFüKW","color":"#339900","credits":15000,"staff":{"min":1,"max":2,"training":{"Polizei":{"k9":{"all":true}}}},"schooling":{"Polizei":{"Hundeführer (Schutzhund)":{"all":true}}},"maxPersonnel":2,"possibleBuildings":[6,11,17,19]},
            "95": {"caption":"Polizeimotorrad","color":"#004400","credits":3000,"staff":{"min":1,"max":1,"training":{"Polizei":{"police_motorcycle":{"all":true}}}},"schooling":{"Polizei":{"Motorradstaffel":{"all":true}}},"maxPersonnel":1,"possibleBuildings":[6,19]},
            "96": {"caption":"Außenlastbehälter (allgemein)","color":"#0a580c","credits":50000,"staff":{"min":0,"max":0,"training":{"Polizei":{"police_firefighting":{"all":true}}}},"schooling":{"Polizei":{"Brandbekämpfung":{"all":true}}},"maxPersonnel":0,"possibleBuildings":[13],"isTrailer":true,"tractiveVehicles":[61,156],"waterTank":1000},
            "97": {"caption":"ITW","color":"#b87700","credits":30000,"staff":{"min":3,"max":3,"training":{"Feuerwehr":{"intensive_care":{"min":2},"notarzt":{"min":1}},"Rettungsdienst":{"intensive_care":{"min":2},"notarzt":{"min":1}}}},"schooling":{"Feuerwehr":{"Intensivpflege":{"min":2},"Notarzt-Ausbildung":{"min":1}},"Rettungsdienst":{"Intensivpflege":{"min":2},"Notarzt-Ausbildung":{"min":1}}},"maxPersonnel":3,"possibleBuildings":[0,2,18,20,25]},
            "98": {"caption":"Zivilstreifenwagen","color":"#005500","credits":5000,"staff":{"min":1,"max":2,"training":{"Polizei":{"criminal_investigation":{"all":true}}}},"schooling":{"Polizei":{"Kriminalpolizei":{"all":true}}},"maxPersonnel":2,"possibleBuildings":[6,19]},
            "100": {"caption":"MLW 4","color":"#36759e","credits":15000,"staff":{"min":1,"max":7,"training":{"THW":{"water_damage_pump":{"all":true}}}},"schooling":{"THW":{"Fachgruppe Wasserschaden/Pumpen":{"all":true}}},"maxPersonnel":7,"possibleBuildings":[9]},
            "101": {"caption":"Anh SwPu","color":"#36759e","credits":15000,"staff":{"min":0,"max":0,"training":{"THW":{"water_damage_pump":{"min":1}}}},"schooling":{"THW":{"Fachgruppe Wasserschaden/Pumpen":{"min":1}}},"maxPersonnel":0,"possibleBuildings":[9],"isTrailer":true,"tractiveVehicles":[100,123],"waterBonus":25},
            "102": {"caption":"Anh 7","color":"#36759e","credits":15000,"staff":{"min":0,"max":0,"training":{"THW":{"water_damage_pump":{"min":1}}}},"schooling":{"THW":{"Fachgruppe Wasserschaden/Pumpen":{"min":1}}},"maxPersonnel":0,"possibleBuildings":[9],"isTrailer":true,"tractiveVehicles":[100,123],"waterBonus":25},
            "103": {"caption":"FuStW (DGL)","color":"#339900","credits":25000,"staff":{"min":1,"max":2,"training":{"Polizei":{"police_service_group_leader":{"min":1}}}},"schooling":{"Polizei":{"Dienstgruppenleitung":{"min":1}}},"maxPersonnel":2,"possibleBuildings":[6,19]},
            "104": {"caption":"GW-L1","color":"#330000","credits":8000,"staff":{"min":1,"max":6},"maxPersonnel":6,"possibleBuildings":[0,18]},
            "105": {"caption":"GW-L2","color":"#330000","credits":12000,"staff":{"min":1,"max":6},"maxPersonnel":6,"possibleBuildings":[0,18]},
            "106": {"caption":"MTF-L","color":"#330000","credits":4000,"staff":{"min":1,"max":6},"maxPersonnel":6,"possibleBuildings":[0,18]},
            "107": {"caption":"LF-L","color":"#330000","credits":9000,"staff":{"min":1,"max":9},"maxPersonnel":9,"possibleBuildings":[0,18],"waterTank":2000,"foamTank":150},
            "108": {"caption":"AB-L","color":"#330000","credits":7000,"staff":{"min":0,"max":0},"maxPersonnel":0,"possibleBuildings":[0,18],"isTrailer":true,"tractiveVehicles":[46]},
            "109": {"caption":"MzGW SB","color":"#001bcc","credits":15000,"staff":{"min":1,"max":9,"training":{"THW":{"heavy_rescue":{"all":true}}}},"schooling":{"THW":{"Fachgruppe Schwere Bergung":{"all":true}}},"maxPersonnel":9,"possibleBuildings":[9]},
            "110": {"caption":"NEA50","color":"#36759e","credits":10000,"staff":{"min":0,"max":0},"maxPersonnel":0,"possibleBuildings":[9],"isTrailer":true,"tractiveVehicles":[41]},
            "111": {"caption":"NEA50","color":"#f60303","credits":10000,"staff":{"min":0,"max":0},"maxPersonnel":0,"possibleBuildings":[0,18],"isTrailer":true,"tractiveVehicles":[90,4,27,53,104,105,6,8,9,15,16,18,21,22]},
            "112": {"caption":"NEA200","color":"#36759e","credits":50000,"staff":{"min":0,"max":0,"training":{"THW":{"thw_energy_supply":{"min":1}}}},"schooling":{"THW":{"Fachgruppe Elektroversorgung":{"min":1}}},"maxPersonnel":0,"possibleBuildings":[9],"isTrailer":true,"tractiveVehicles":[122]},
            "113": {"caption":"NEA200","color":"#fd090f","credits":50000,"staff":{"min":0,"max":0,"training":{"Feuerwehr":{"energy_supply":{"min":1}}}},"schooling":{"Feuerwehr":{"NEA200 Fortbildung":{"min":1}}},"maxPersonnel":0,"possibleBuildings":[0],"isTrailer":true,"tractiveVehicles":[90,4,27,53,104,105,6,8,9,15,16,18,21,22]},
            "114": {"caption":"GW-Lüfter","color":"#b40f0f","credits":25000,"staff":{"min":1,"max":2},"maxPersonnel":2,"possibleBuildings":[0,18]},
            "115": {"caption":"Anh Lüfter","color":"#b62e2e","credits":10000,"staff":{"min":0,"max":0},"maxPersonnel":0,"possibleBuildings":[0,18],"isTrailer":true,"tractiveVehicles":[90,4,27,53,104,105,6,8,9,15,16,18,21,22,83,5]},
            "116": {"caption":"AB-Lüfter","color":"#9d2424","credits":7000,"staff":{"min":0,"max":0},"maxPersonnel":0,"possibleBuildings":[0,18],"isTrailer":true,"tractiveVehicles":[46]},
            "117": {"caption":"AB-Tank","color":"#9d2424","credits":4000,"staff":{"min":0,"max":0},"maxPersonnel":0,"possibleBuildings":[0,18],"isTrailer":true,"tractiveVehicles":[46],"waterTank":10000},
            "118": {"caption":"Kleintankwagen","color":"#dd2222","credits":10000,"staff":{"min":1,"max":3},"maxPersonnel":3,"possibleBuildings":[0,18],"waterTank":10000},
            "119": {"caption":"AB-Lösch","color":"#9d2424","credits":8000,"staff":{"min":0,"max":0},"maxPersonnel":0,"possibleBuildings":[0,18],"isTrailer":true,"tractiveVehicles":[46],"waterTank":8000},
            "120": {"caption":"Tankwagen","color":"#dd2222","credits":15000,"staff":{"min":1,"max":3},"maxPersonnel":3,"possibleBuildings":[0,18],"waterTank":20000},
            "121": {"caption":"GTLF","color":"#dd2222","credits":10000,"staff":{"min":1,"max":3},"maxPersonnel":3,"possibleBuildings":[0,18],"waterTank":10000,"foamTank":1500},
            "122": {"caption":"LKW 7 Lbw (FGr E)","color":"#36759e","credits":15000,"staff":{"min":1,"max":3},"maxPersonnel":3,"possibleBuildings":[9]},
            "123": {"caption":"LKW 7 Lbw (FGr WP)","color":"#36759e","credits":15000,"staff":{"min":1,"max":3},"maxPersonnel":3,"possibleBuildings":[9]},
            "124": {"caption":"MTW-OV","color":"#36759e","credits":15000,"staff":{"min":1,"max":7},"maxPersonnel":7,"possibleBuildings":[9]},
            "125": {"caption":"MTW-Tr UL","color":"#36759e","credits":10000,"staff":{"min":4,"max":4,"training":{"THW":{"thw_drone":{"all":true}}}},"schooling":{"THW":{"Trupp Unbemannte Luftfahrtsysteme":{"all":true}}},"maxPersonnel":4,"possibleBuildings":[9]},
            "126": {"caption":"MTF Drohne","color":"#fd090f","credits":10000,"staff":{"min":4,"max":5,"training":{"Feuerwehr":{"fire_drone":{"min":4}}}},"schooling":{"Feuerwehr":{"Drohnen-Schulung":{"min":4}}},"maxPersonnel":5,"possibleBuildings":[0,18]},
            "127": {"caption":"GW-UAS","color":"#bb5811","credits":10000,"staff":{"min":4,"max":4,"training":{"Rettungsdienst":{"seg_drone":{"all":true}}}},"schooling":{"Rettungsdienst":{"Drohnenoperator":{"all":true}}},"maxPersonnel":4,"possibleBuildings":[12]},
            "128": {"caption":"ELW Drohne","color":"#fd090f","credits":20000,"staff":{"min":4,"max":5,"training":{"Feuerwehr":{"fire_drone":{"all":true}}}},"schooling":{"Feuerwehr":{"Drohnen-Schulung":{"all":true}}},"maxPersonnel":5,"possibleBuildings":[0,18]},
            "129": {"caption":"ELW 2 Drohne","color":"#fd090f","credits":35000,"staff":{"min":4,"max":6,"training":{"Feuerwehr":{"fire_drone":{"all":true},"elw2":{"all":true}}}},"schooling":{"Feuerwehr":{"Drohnen-Schulung":{"all":true},"ELW 2 Lehrgang":{"all":true}}},"maxPersonnel":6,"possibleBuildings":[0,18]},
            "130": {"caption":"GW-Bt","color":"#a34100","credits":35000,"staff":{"min":3,"max":3,"training":{"Rettungsdienst":{"care_service":{"min":1},"care_service_equipment":{"min":2}}}},"schooling":{"Rettungsdienst":{"Betreuungsdienst":{"min":1},"Verpflegungshelfer":{"min":2}}},"maxPersonnel":3,"possibleBuildings":[12]},
            "131": {"caption":"Bt-Kombi","color":"#a34100","credits":25000,"staff":{"min":1,"max":9,"training":{"Rettungsdienst":{"care_service":{"all":true}}}},"schooling":{"Rettungsdienst":{"Betreuungsdienst":{"all":true}}},"maxPersonnel":9,"possibleBuildings":[12]},
            "132": {"caption":"FKH","color":"#a34100","credits":20000,"staff":{"min":0,"max":0},"maxPersonnel":0,"possibleBuildings":[12],"isTrailer":true,"tractiveVehicles":[133]},
            "133": {"caption":"Bt LKW","color":"#a34100","credits":15000,"staff":{"min":3,"max":3,"training":{"Rettungsdienst":{"care_service":{"min":1},"care_service_equipment":{"min":2}}}},"schooling":{"Rettungsdienst":{"Betreuungsdienst":{"min":1},"Verpflegungshelfer":{"min":2}}},"maxPersonnel":3,"possibleBuildings":[12]},
            "134": {"caption":"Pferdetransporter klein","color":"#438350","credits":20000,"staff":{"min":2,"max":4,"training":{"Polizei":{"police_horse":{"min":2}}}},"schooling":{"Polizei":{"Reiterstaffel":{"min":2}}},"maxPersonnel":4,"possibleBuildings":[11,24]},
            "135": {"caption":"Pferdetransporter groß","color":"#438350","credits":120000,"staff":{"min":2,"max":2,"trainingAtScene":4,"training":{"Polizei":{"police_horse":{"min":0}}}},"schooling":{"Polizei":{"Reiterstaffel":{"min":0}}},"maxPersonnel":2,"possibleBuildings":[11,24]},
            "136": {"caption":"Anh Pferdetransport","color":"#438350","credits":15000,"staff":{"min":0,"max":0,"trainingAtScene":2,"training":{"Polizei":{"police_horse":{"min":0}}}},"schooling":{"Polizei":{"Reiterstaffel":{"min":0}}},"maxPersonnel":0,"possibleBuildings":[11,24],"isTrailer":true,"tractiveVehicles":[134,135,137]},
            "137": {"caption":"Zugfahrzeug Pferdetransport","color":"#438350","credits":5000,"staff":{"min":1,"max":6},"maxPersonnel":6,"possibleBuildings":[11,24]},
            "138": {"caption":"GW-Verpflegung","color":"#a34100","credits":20000,"staff":{"min":3,"max":6,"training":{"Feuerwehr":{"fire_care_service":{"min":1},"care_service_equipment":{"min":2}}}},"schooling":{"Feuerwehr":{"Feuerwehr-Verpflegungseinheit":{"min":1},"Verpflegungshelfer":{"min":2}}},"maxPersonnel":6,"possibleBuildings":[0,18]},
            "139": {"caption":"GW-Küche","color":"#a34100","credits":35000,"staff":{"min":3,"max":3,"training":{"Feuerwehr":{"fire_care_service":{"min":1},"care_service_equipment":{"min":2}}}},"schooling":{"Feuerwehr":{"Feuerwehr-Verpflegungseinheit":{"min":1},"Verpflegungshelfer":{"min":2}}},"maxPersonnel":3,"possibleBuildings":[0,18]},
            "140": {"caption":"MTW-Verpflegung","color":"#a34100","credits":15000,"staff":{"min":6,"max":6,"training":{"Feuerwehr":{"fire_care_service":{"all":true}}}},"schooling":{"Feuerwehr":{"Feuerwehr-Verpflegungseinheit":{"all":true}}},"maxPersonnel":6,"possibleBuildings":[0,18]},
            "141": {"caption":"FKH","color":"#a34100","credits":10000,"staff":{"min":0,"max":0},"maxPersonnel":0,"possibleBuildings":[0,18],"isTrailer":true,"tractiveVehicles":[138]},
            "142": {"caption":"AB-Küche","color":"#9d2424","credits":7000,"staff":{"min":0,"max":0},"maxPersonnel":0,"possibleBuildings":[0,18],"isTrailer":true,"tractiveVehicles":[46]},
            "143": {"caption":"Anh Schlauch","color":"#b62e2e","credits":5000,"staff":{"min":0,"max":0},"maxPersonnel":0,"possibleBuildings":[0,18],"isTrailer":true,"tractiveVehicles":[90,4,27,53,104,105,6,8,9,15,16,18,21,22,36],"waterBonus":10},
            "144": {"caption":"FüKW (THW)","color":"#36759e","credits":15000,"staff":{"min":1,"max":4,"training":{"THW":{"thw_command":{"all":true}}}},"schooling":{"THW":{"Fachzug Führung und Kommunikation":{"all":true}}},"maxPersonnel":4,"possibleBuildings":[9]},
            "145": {"caption":"FüKomKW","color":"#36759e","credits":25000,"staff":{"min":1,"max":7,"training":{"THW":{"thw_command":{"all":true}}}},"schooling":{"THW":{"Fachzug Führung und Kommunikation":{"all":true}}},"maxPersonnel":7,"possibleBuildings":[9]},
            "146": {"caption":"Anh FüLa","color":"#36759e","credits":10000,"staff":{"min":0,"max":0},"maxPersonnel":0,"possibleBuildings":[9],"isTrailer":true,"tractiveVehicles":[145]},
            "147": {"caption":"FmKW","color":"#36759e","credits":20000,"staff":{"min":1,"max":7,"training":{"THW":{"thw_command":{"all":true}}}},"schooling":{"THW":{"Fachzug Führung und Kommunikation":{"all":true}}},"maxPersonnel":7,"possibleBuildings":[9]},
            "148": {"caption":"MTW-FGr K","color":"#36759e","credits":20000,"staff":{"min":4,"max":4,"training":{"THW":{"thw_command":{"all":true}}}},"schooling":{"THW":{"Fachzug Führung und Kommunikation":{"all":true}}},"maxPersonnel":4,"possibleBuildings":[9]},
            "149": {"caption":"GW-Bergrettung (NEF)","color":"#bc7f52","credits":25000,"staff":{"min":3,"max":6,"training":{"Rettungsdienst":{"notarzt":{"min":1}}}},"schooling":{"Rettungsdienst":{"Notarzt-Ausbildung":{"min":1}}},"maxPersonnel":6,"possibleBuildings":[25]},
            "150": {"caption":"GW-Bergrettung","color":"#bc7f52","credits":15000,"staff":{"min":3,"max":6},"maxPersonnel":6,"possibleBuildings":[25]},
            "151": {"caption":"ELW Bergrettung","color":"#bc7f52","credits":25000,"staff":{"min":1,"max":3,"training":{"Rettungsdienst":{"mountain_command":{"all":true}}}},"schooling":{"Rettungsdienst":{"Einsatzleiter Bergrettung":{"all":true}}},"maxPersonnel":3,"possibleBuildings":[25]},
            "152": {"caption":"ATV","color":"#bc7f52","credits":5000,"staff":{"min":1,"max":1},"maxPersonnel":1,"possibleBuildings":[25]},
            "153": {"caption":"Hundestaffel (Bergrettung)","color":"#bc7f52","credits":25000,"staff":{"min":4,"max":5,"training":{"Rettungsdienst":{"seg_rescue_dogs":{"all":true}}}},"schooling":{"Rettungsdienst":{"Rettungshundeführer":{"all":true}}},"maxPersonnel":5,"possibleBuildings":[25]},
            "154": {"caption":"Schneefahrzeug","color":"#bc7f52","credits":10000,"staff":{"min":1,"max":1},"maxPersonnel":1,"possibleBuildings":[25]},
            "155": {"caption":"Anh Höhenrettung (Bergrettung)","color":"#bc7f52","credits":10000,"staff":{"min":0,"max":0,"training":{"Rettungsdienst":{"mountain_height_rescue":{"min":4}}}},"schooling":{"Rettungsdienst":{"Höhenretter":{"min":4}}},"maxPersonnel":0,"possibleBuildings":[25],"isTrailer":true,"tractiveVehicles":[149,150]},
            "156": {"caption":"Polizeihubschrauber mit verbauter Winde","color":"#bc7f52","credits":400000,"staff":{"min":1,"max":3,"training":{"Polizei":{"polizeihubschrauber":{"min":1},"police_helicopter_lift":{"min":1}}}},"schooling":{"Polizei":{"Polizeihubschrauber":{"min":1},"Windenoperator":{"min":1}}},"maxPersonnel":3,"possibleBuildings":[13]},
            "157": {"caption":"RTH Winde","color":"#bc7f52","credits":400000,"staff":{"min":1,"max":2,"training":{"Rettungsdienst":{"rescue_helicopter_lift":{"min":1},"notarzt":{"min":1}}}},"schooling":{"Rettungsdienst":{"Windenoperator":{"min":1},"Notarzt-Ausbildung":{"min":1}}},"maxPersonnel":2,"possibleBuildings":[5]},
            "158": {"caption":"GW-Höhenrettung (Bergrettung)","color":"#bc7f52","credits":25000,"staff":{"min":4,"max":4,"training":{"Rettungsdienst":{"mountain_height_rescue":{"all":true}}}},"schooling":{"Rettungsdienst":{"Höhenretter":{"all":true}}},"maxPersonnel":4,"possibleBuildings":[25]},
            "159": {"caption":"Seenotrettungskreuzer","color":"#cf871a","credits":75000,"staff":{"min":4,"max":9,"training":{"Wasserrettung":{"coastal_rescue":{"all":true}}}},"schooling":{"Wasserrettung":{"Seenotretter":{"all":true}}},"maxPersonnel":9,"possibleBuildings":[26]},
            "160": {"caption":"Seenotrettungsboot","color":"#cf871a","credits":50000,"staff":{"min":1,"max":2},"maxPersonnel":2,"possibleBuildings":[26]},
            "161": {"caption":"Hubschrauber (Seenotrettung)","color":"#cf871a","credits":400000,"staff":{"min":3,"max":4,"training":{"Wasserrettung":{"coastal_helicopter":{"min":1},"coastal_helicopter_lift":{"min":1},"emergency_paramedic_water_rescue":{"min":1}}}},"schooling":{"Wasserrettung":{"Hubschrauberpilot (Seenotrettung)":{"min":1},"Windenoperator":{"min":1},"Wasserrettungsausbildung für Notfallsanitäter":{"min":1}}},"maxPersonnel":4,"possibleBuildings":[28]},
            "162": {"caption":"RW-Schiene","color":"#992b22","credits":18500,"staff":{"min":1,"max":3,"training":{"Feuerwehr":{"railway_fire":{"all":true}}}},"schooling":{"Feuerwehr":{"Bahnrettung":{"all":true}}},"maxPersonnel":3,"possibleBuildings":[0,18]},
            "163": {"caption":"HLF Schiene","color":"#992b22","credits":30000,"staff":{"min":1,"max":9,"training":{"Feuerwehr":{"railway_fire":{"all":true}}}},"schooling":{"Feuerwehr":{"Bahnrettung":{"all":true}}},"maxPersonnel":9,"possibleBuildings":[0,18],"waterTank":1460,"foamTank":150},
            "164": {"caption":"AB-Schiene","color":"#992b22","credits":7000,"staff":{"min":0,"max":0},"maxPersonnel":0,"possibleBuildings":[0,18],"isTrailer":true,"tractiveVehicles":[46]},
            "165": {"caption":"LauKw","color":"#1a7d2a","credits":32000,"staff":{"min":5,"max":5,"training":{"Polizei":{"police_speaker_operator":{"all":true}}}},"schooling":{"Polizei":{"Lautsprecheroperator":{"all":true}}},"maxPersonnel":5,"possibleBuildings":[11]},
            "166": {"caption":"PTLF 4000","color":"#992b22","credits":10000,"staff":{"min":1,"max":2},"maxPersonnel":2,"possibleBuildings":[0,18],"waterTank":4000,"foamTank":1000},
            "167": {"caption":"SLF","color":"#992b22","credits":10000,"staff":{"min":1,"max":2},"maxPersonnel":2,"possibleBuildings":[0,18],"waterTank":3500,"foamTank":5000},
            "168": {"caption":"Anh Sonderlöschmittel","color":"#b62e2e","credits":5000,"staff":{"min":0,"max":0},"maxPersonnel":0,"possibleBuildings":[0,18],"isTrailer":true,"tractiveVehicles":[90,4,27,53,104,105,6,8,9,15,16,18,21,22,36],"foamTank":250},
            "169": {"caption":"AB-Sonderlöschmittel","color":"#992b22","credits":6000,"staff":{"min":0,"max":0},"maxPersonnel":0,"possibleBuildings":[0,18],"isTrailer":true,"tractiveVehicles":[46],"foamTank":10000},
            "170": {"caption":"AB-Wasser/Schaum","color":"#992b22","credits":6000,"staff":{"min":0,"max":0},"maxPersonnel":0,"possibleBuildings":[0,18],"isTrailer":true,"tractiveVehicles":[46],"waterTank":3000,"foamTank":5000},
            "171": {"caption":"GW-TeSi","color":"#a34100","credits":35000,"staff":{"min":1,"max":5,"training":{"Rettungsdienst":{"disaster_response_technology":{"all":true}}}},"schooling":{"Rettungsdienst":{"Technik und Sicherheit":{"all":true}}},"maxPersonnel":5,"possibleBuildings":[12]},
            "172": {"caption":"LKW Technik (Notstrom)","color":"#a34100","credits":30000,"staff":{"min":2,"max":6,"training":{"Rettungsdienst":{"disaster_response_technology":{"min":1}}}},"schooling":{"Rettungsdienst":{"Technik und Sicherheit":{"min":1}}},"maxPersonnel":6,"possibleBuildings":[12]},
            "173": {"caption":"MTW-TeSi","color":"#a34100","credits":20000,"staff":{"min":1,"max":7,"training":{"Rettungsdienst":{"disaster_response_technology":{"min":1}}}},"schooling":{"Rettungsdienst":{"Technik und Sicherheit":{"min":1}}},"maxPersonnel":7,"possibleBuildings":[12]},
            "174": {"caption":"Anh TeSi","color":"#a34100","credits":10000,"staff":{"min":0,"max":0,"training":{"Rettungsdienst":{"disaster_response_technology":{"min":2}}}},"schooling":{"Rettungsdienst":{"Technik und Sicherheit":{"min":2}}},"maxPersonnel":0,"possibleBuildings":[12],"isTrailer":true,"tractiveVehicles":[171,173]},
            "175": {"caption":"Anh NEA 50","color":"#a34100","credits":10000,"staff":{"min":0,"max":0,"training":{"Rettungsdienst":{"disaster_response_technology":{"min":2}}}},"schooling":{"Rettungsdienst":{"Technik und Sicherheit":{"min":2}}},"maxPersonnel":0,"possibleBuildings":[12],"isTrailer":true,"tractiveVehicles":[172]},
            "176": {"caption":"LKW 7 Lbw (FGr Log-V)","color":"#36759e","credits":15000,"staff":{"min":3,"max":3,"training":{"THW":{"thw_care_service":{"min":1},"care_service_equipment":{"min":2}}}},"schooling":{"THW":{"Logistik-Verpflegung":{"min":1},"Verpflegungshelfer":{"min":2}}},"maxPersonnel":3,"possibleBuildings":[9]},
            "177": {"caption":"MTW-FGr Log-V","color":"#36759e","credits":2500,"staff":{"min":5,"max":5,"training":{"THW":{"thw_care_service":{"all":true}}}},"schooling":{"THW":{"Logistik-Verpflegung":{"all":true}}},"maxPersonnel":5,"possibleBuildings":[9]},
            "178": {"caption":"Anh 12 Lbw (FGr Log-V)","color":"#36759e","credits":5000,"staff":{"min":0,"max":0},"maxPersonnel":0,"possibleBuildings":[9],"isTrailer":true,"tractiveVehicles":[176]},
            "179": {"caption":"AB-NEA50","color":"#f60303","credits":5000,"staff":{"min":0,"max":0},"maxPersonnel":0,"possibleBuildings":[0,18],"isTrailer":true,"tractiveVehicles":[46]},
            "180": {"caption":"AB-NEA200","color":"#fd090f","credits":8000,"staff":{"min":0,"max":0,"training":{"Feuerwehr":{"energy_supply":{"min":1}}}},"schooling":{"Feuerwehr":{"NEA200 Fortbildung":{"min":1}}},"maxPersonnel":0,"possibleBuildings":[0],"isTrailer":true,"tractiveVehicles":[46]},
            "181": {"caption":"MzGW (FGr BrB)","color":"#001bcc","credits":15000,"staff":{"min":6,"max":9,"training":{"THW":{"thw_bridge_construction":{"all":true}}}},"schooling":{"THW":{"Fachgruppe Brückenbau":{"all":true}}},"maxPersonnel":9,"possibleBuildings":[9]},
            "182": {"caption":"Mobilkran","color":"#001bcc","credits":30000,"staff":{"min":1,"max":1,"training":{"THW":{"thw_bridge_construction_crane":{"all":true}}}},"schooling":{"THW":{"Kranführer":{"all":true}}},"maxPersonnel":1,"possibleBuildings":[9]},
            "183": {"caption":"Anh Plattform (FGr BrB)","color":"#001bcc","credits":6000,"staff":{"min":0,"max":0,"training":{"THW":{"thw_bridge_construction":{"min":6}}}},"schooling":{"THW":{"Fachgruppe Brückenbau":{"min":6}}},"maxPersonnel":0,"possibleBuildings":[9],"isTrailer":true,"tractiveVehicles":[181]},
            "184": {"caption":"FuStW (AP)","color":"#005500","credits":12500,"staff":{"min":2,"max":2,"training":{"Polizei":{"highway_police":{"all":true}}}},"schooling":{"Polizei":{"Autobahnpolizei":{"all":true}}},"maxPersonnel":2,"possibleBuildings":[6,19,29]},
            "185": {"caption":"GW-Tierrettung","color":"#b12f26","credits":15000,"staff":{"min":2,"max":6},"maxPersonnel":6,"possibleBuildings":[0,18]},
            "186": {"caption":"Anh Tierrettung","color":"#d63c3c","credits":6500,"staff":{"min":0,"max":0},"maxPersonnel":0,"possibleBuildings":[0,18],"isTrailer":true,"tractiveVehicles":[90,4,27,53,104,105,1,5,6,8,9,15,16,18,21,22,36,37,88,89,185]},
            "187": {"caption":"TLF 3000 W","color":"#b12f26","credits":5000,"staff":{"min":0,"max":3,"training":{"Feuerwehr":{"wildfire":{"all":true}}}},"schooling":{"Feuerwehr":{"Wald- und Vegetationsbrandbekämpfung":{"all":true}}},"maxPersonnel":3,"possibleBuildings":[0,18],"waterTank":3000,"foamTank":150},
            "188": {"caption":"TLF 5000 W","color":"#b12f26","credits":5000,"staff":{"min":0,"max":3,"training":{"Feuerwehr":{"wildfire":{"all":true}}}},"schooling":{"Feuerwehr":{"Wald- und Vegetationsbrandbekämpfung":{"all":true}}},"maxPersonnel":3,"possibleBuildings":[0,18],"waterTank":5000,"foamTank":500},
            "189": {"caption":"GTLF 10000 W","color":"#b12f26","credits":10000,"staff":{"min":0,"max":3,"training":{"Feuerwehr":{"wildfire":{"all":true}}}},"schooling":{"Feuerwehr":{"Wald- und Vegetationsbrandbekämpfung":{"all":true}}},"maxPersonnel":3,"possibleBuildings":[0,18],"waterTank":10000,"foamTank":1000},
            "190": {"caption":"GW-Waldbrand","color":"#b12f26","credits":20000,"staff":{"min":0,"max":3,"training":{"Feuerwehr":{"wildfire":{"all":true}}}},"schooling":{"Feuerwehr":{"Wald- und Vegetationsbrandbekämpfung":{"all":true}}},"maxPersonnel":3,"possibleBuildings":[0,18],"waterTank":500,"foamTank":50,"waterBonus":10},
            "191": {"caption":"Anh Waldbrand","color":"#d63c3c","credits":15000,"staff":{"min":0,"max":0,"training":{"Feuerwehr":{"wildfire":{"min":1}}}},"schooling":{"Feuerwehr":{"Wald- und Vegetationsbrandbekämpfung":{"min":1}}},"maxPersonnel":0,"possibleBuildings":[0,18],"isTrailer":true,"tractiveVehicles":[190,11,104,105,106,107],"waterTank":500,"foamTank":50,"waterBonus":10},
            "192": {"caption":"AB-Waldbrand","color":"#fd090f","credits":6000,"staff":{"min":0,"max":0,"training":{"Feuerwehr":{"wildfire":{"min":1}}}},"schooling":{"Feuerwehr":{"Wald- und Vegetationsbrandbekämpfung":{"min":1}}},"maxPersonnel":0,"possibleBuildings":[0,18],"isTrailer":true,"tractiveVehicles":[46],"waterBonus":10},
            "193": {"caption":"ITH","color":"#bc7f52","credits":400000,"staff":{"min":3,"max":4,"training":{"Rettungsdienst":{"intensive_care":{"min":2},"notarzt":{"min":1}}}},"schooling":{"Rettungsdienst":{"Intensivpflege":{"min":2},"Notarzt-Ausbildung":{"min":1}}},"maxPersonnel":4,"possibleBuildings":[5]}
        },
        "buildings": {
            "0": {"caption":"Feuerwache","color":"#bb0000","schools":[1],"extensions":[{"caption":"Rettungsdienst"},{"caption":"Abrollbehälter-Stellplatz"},{"caption":"Abrollbehälter-Stellplatz"},{"caption":"Abrollbehälter-Stellplatz"},{"caption":"Abrollbehälter-Stellplatz"},{"caption":"Abrollbehälter-Stellplatz"},{"caption":"Wasserrettung"},{"caption":"Abrollbehälter-Stellplatz"},{"caption":"Flughafenfeuerwehr"},{"caption":"Großwache"},{"caption":"Abrollbehälter-Stellplatz"},{"caption":"Abrollbehälter-Stellplatz"},{"caption":"Abrollbehälter-Stellplatz"},{"caption":"Werkfeuerwehr"},{"caption":"Netzersatzanlage 50"},{"caption":"Netzersatzanlage 200"},{"caption":"Großlüfter"},{"caption":"Abrollbehälter-Stellplatz"},{"caption":"Drohneneinheit"},{"caption":"Verpflegungsdienst"},{"caption":"Anhänger-Stellplatz"},{"caption":"Anhänger-Stellplatz"},{"caption":"Anhänger-Stellplatz"},{"caption":"Anhänger-Stellplatz"},{"caption":"Anhänger-Stellplatz"},{"caption":"Bahnrettung"},{"caption":"Abrollbehälter-Stellplatz"},{"caption":"Abrollbehälter-Stellplatz"},{"caption":"Abrollbehälter-Stellplatz"},{"caption":"Tierrettung"},{"caption":"Wald- und Vegetationsbrandbekämpfung"}]},
            "1": {"caption":"Feuerwehrschule","color":"#992222","extensions":[{"caption":"Weiterer Klassenraum"},{"caption":"Weiterer Klassenraum"},{"caption":"Weiterer Klassenraum"}]},
            "2": {"caption":"Rettungswache","color":"#ffa500","schools":[3],"extensions":[{"caption":"Großwache"}]},
            "3": {"caption":"Rettungsschule","color":"#ddc722","extensions":[{"caption":"Weiterer Klassenraum"},{"caption":"Weiterer Klassenraum"},{"caption":"Weiterer Klassenraum"}]},
            "4": {"caption":"Krankenhaus","color":"#bbe944","startBeds":10,"extensions":[{"caption":"Allgemeine Innere"},{"caption":"Allgemeine Chirurgie"},{"caption":"Gynäkologie"},{"caption":"Urologie"},{"caption":"Unfallchirurgie"},{"caption":"Neurologie"},{"caption":"Neurochirurgie"},{"caption":"Kardiologie"},{"caption":"Kardiochirurgie"},{"caption":"Großkrankenhaus","newBeds":10}]},
            "5": {"caption":"Rettungshubschrauber-Station","color":"#e7ad2f","schools":[3],"extensions":[{"caption":"Windenrettung"}]},
            "6": {"caption":"Polizeiwache","color":"#007700","schools":[8],"extensions":[{"caption":"Zelle"},{"caption":"Zelle"},{"caption":"Zelle"},{"caption":"Zelle"},{"caption":"Zelle"},{"caption":"Zelle"},{"caption":"Zelle"},{"caption":"Zelle"},{"caption":"Zelle"},{"caption":"Zelle"},{"caption":"Diensthundestaffel"},{"caption":"Kriminalpolizei"},{"caption":"Dienstgruppenleitung"},{"caption":"Motorradstaffel"},{"caption":"Großwache"},{"caption":"Großgewahrsam"},{"caption":"Autobahnpolizei"}]},
            "7": {"caption":"Leitstelle","color":"#24c3ae","isDispatchCenter":true,"extensions":[]},
            "8": {"caption":"Polizeischule","color":"#225522","extensions":[{"caption":"Weiterer Klassenraum"},{"caption":"Weiterer Klassenraum"},{"caption":"Weiterer Klassenraum"}]},
            "9": {"caption":"THW","color":"#000f76","schools":[10],"extensions":[{"caption":"1. Technischer Zug: Fachgruppe Notversorgung/Notinstandsetzung"},{"caption":"1. Technischer Zug: Zugtrupp"},{"caption":"Fachgruppe Räumen"},{"caption":"Fachgruppe Wassergefahren"},{"caption":"2. Technischer Zug - Bergungsgruppe"},{"caption":"2. Technischer Zug: Fachgruppe Notversorgung/Notinstandsetzung"},{"caption":"2. Technischer Zug: Zugtrupp"},{"caption":"Fachgruppe Ortung"},{"caption":"Fachgruppe Wasserschaden/Pumpen"},{"caption":"Fachgruppe Schwere Bergung"},{"caption":"Fachgruppe Elektroversorgung"},{"caption":"Ortsverbands-Mannschaftstransportwagen"},{"caption":"Trupp Unbemannte Luftfahrtsysteme"},{"caption":"Fachzug Führung und Kommunikation"},{"caption":"Fachgruppe Logistik-Verpflegung"},{"caption":"Fachgruppe Brückenbau"}]},
            "10": {"caption":"THW Bundesschule","color":"#222d54","extensions":[{"caption":"Weiterer Klassenraum"},{"caption":"Weiterer Klassenraum"},{"caption":"Weiterer Klassenraum"}]},
            "11": {"caption":"Bereitschaftspolizei","color":"#227722","schools":[8],"extensions":[{"caption":"2. Zug der 1. Hundertschaft"},{"caption":"3. Zug der 1. Hundertschaft"},{"caption":"Sonderfahrzeug: Gefangenenkraftwagen"},{"caption":"Technischer Zug: Wasserwerfer"},{"caption":"SEK: 1. Zug"},{"caption":"SEK: 2. Zug"},{"caption":"MEK: 1. Zug"},{"caption":"MEK: 2. Zug"},{"caption":"Diensthundestaffel"},{"caption":"Reiterstaffel"},{"caption":"Sonderfahrzeug: Lautsprecherkraftwagen"}]},
            "12": {"caption":"Schnelleinsatzgruppe (SEG)","color":"#e05b00","schools":[3],"extensions":[{"caption":"Führung"},{"caption":"Sanitätsdienst"},{"caption":"Wasserrettung"},{"caption":"Rettungshundestaffel"},{"caption":"SEG Drohne"},{"caption":"Betreuungs- und Verpflegungsdienst"},{"caption":"Technik und Sicherheit"}]},
            "13": {"caption":"Polizeihubschrauberstation","color":"#148423","schools":[8],"extensions":[{"caption":"Außenlastbehälter"},{"caption":"Windenrettung"}]},
            "14": {"caption":"Bereitstellungsraum","color":"#c259b5","extensions":[]},
            "15": {"caption":"Wasserrettung","color":"#7fffd4","schools":[3],"extensions":[]},
            "16": {"caption":"Verbandszellen","color":"#00ff00","extensions":[{"caption":"Zelle"},{"caption":"Zelle"},{"caption":"Zelle"},{"caption":"Zelle"},{"caption":"Zelle"},{"caption":"Zelle"},{"caption":"Zelle"},{"caption":"Zelle"},{"caption":"Zelle"},{"caption":"Zelle"},{"caption":"Großgewahrsam"}]},
            "17": {"caption":"Polizei-Sondereinheiten","color":"#1a7e23","schools":[8],"extensions":[{"caption":"SEK: 1. Zug"},{"caption":"SEK: 2. Zug"},{"caption":"MEK: 1. Zug"},{"caption":"MEK: 2. Zug"},{"caption":"Diensthundestaffel"}]},
            "18": {"caption":"Feuerwache (Kleinwache)","color":"#aa1111","schools":[1],"extensions":[{"caption":"Rettungsdienst"},{"caption":"Abrollbehälter-Stellplatz"},{"caption":"Abrollbehälter-Stellplatz"},null,null,null,{"caption":"Wasserrettung"},null,{"caption":"Flughafenfeuerwehr"},null,null,null,null,{"caption":"Werkfeuerwehr"},{"caption":"Netzersatzanlage 50"},null,{"caption":"Großlüfter"},null,{"caption":"Drohneneinheit"},{"caption":"Verpflegungsdienst"},{"caption":"Anhänger-Stellplatz"},{"caption":"Anhänger-Stellplatz"},null,null,null,{"caption":"Bahnrettung"},null,null,null,{"caption":"Tierrettung"},{"caption":"Wald- und Vegetationsbrandbekämpfung"}]},
            "19": {"caption":"Polizeiwache (Kleinwache)","color":"#116611","schools":[8],"extensions":[{"caption":"Zelle"},{"caption":"Zelle"},null,null,null,null,null,null,null,null,{"caption":"Diensthundestaffel"},{"caption":"Kriminalpolizei"},{"caption":"Dienstgruppenleitung"},{"caption":"Motorradstaffel"},{"caption":"Autobahnpolizei"}]},
            "20": {"caption":"Rettungswache (Kleinwache)","color":"#eeb611","schools":[3],"extensions":[]},
            "21": {"caption":"Rettungshundestaffel","color":"#663300","schools":[3],"extensions":[]},
            "22": {"caption":"Großer Komplex","color":"#8B4513","schools":[],"extensions":[]},
            "23": {"caption":"Kleiner Komplex","color":"#8B4513","schools":[],"extensions":[]},
            "24": {"caption":"Reiterstaffel","color":"#227722","schools":[8],"extensions":[{"caption":"Reiterstaffel"},{"caption":"Reiterstaffel"},{"caption":"Reiterstaffel"},{"caption":"Reiterstaffel"},{"caption":"Reiterstaffel"},{"caption":"Reiterstaffel"}]},
            "25": {"caption":"Bergrettungswache","color":"#e05b00","schools":[3],"extensions":[{"caption":"Höhenrettung"},{"caption":"Drohneneinheit"},{"caption":"Rettungshundestaffel"},{"caption":"Rettungsdienst"}]},
            "26": {"caption":"Seenotrettungswache","color":"#ba8030","schools":[27],"extensions":[]},
            "27": {"caption":"Schule für Seefahrt und Seenotrettung","color":"#ba8030","extensions":[{"caption":"Weiterer Klassenraum"},{"caption":"Weiterer Klassenraum"},{"caption":"Weiterer Klassenraum"}]},
            "28": {"caption":"Hubschrauberstation (Seenotrettung)","color":"#ba8030","schools":[27],"extensions":[]},
            "29": {"caption":"Autobahnpolizei","color":"#12a312","schools":[8],"extensions":[{"caption":"Zelle"},{"caption":"Zelle"},{"caption":"Zelle"},{"caption":"Zelle"},{"caption":"Zelle"},{"caption":"Zelle"},{"caption":"Zelle"},{"caption":"Zelle"},{"caption":"Zelle"},{"caption":"Zelle"}]}
        }
    };
    // </typdaten>

    // ======================================================================
    // START
    // ======================================================================
    // --- Update-Hinweis ----------------------------------------------------
    // Ein Userscript kann sich nicht selbst ersetzen, das macht nur Tampermonkey.
    // Die Toolbox erkennt eine neuere Version und verlinkt die Installation.
    function isNewer(a, b) {
        const pa = String(a).split('.').map(n => parseInt(n, 10) || 0);
        const pb = String(b).split('.').map(n => parseInt(n, 10) || 0);
        for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
            const d = (pa[i] || 0) - (pb[i] || 0);
            if (d) return d > 0;
        }
        return false;
    }

    function showUpdate(remote) {
        const el = document.getElementById('lsstb-ver');
        if (el) {
            el.textContent = '';
            const a = document.createElement('a');
            a.href = CONFIG.updateUrl;
            a.target = '_blank';
            a.rel = 'noopener';
            a.textContent = `⬆ Update auf v${remote} installieren`;
            a.style.color = '#f0ad4e';
            el.append(`v${VERSION} · `, a);
        }
        updateRemote = remote;
        const ml = document.getElementById('lsstb-menu-link');
        if (ml) {
            ml.textContent = menuLabel();
            ml.title = `Update v${remote} verfügbar`;
        }
    }

    async function checkForUpdate() {
        if (!CONFIG.updateUrl) return;
        let info = store.get(DEV ? 'update-dev' : 'update', null);                  // { t, remote }
        if (!info || Date.now() - info.t > 3 * 36e5) {         // höchstens alle 3 h nachsehen
            try {
                // Die Versionsnummer steht ganz oben: nur den Anfang der Datei holen. Klappt das nicht, die ganze Datei.
                const r = await fetch(CONFIG.updateUrl, { cache: 'no-store', headers: { Range: 'bytes=0-3999' } })
                    .catch(() => fetch(CONFIG.updateUrl, { cache: 'no-store' }));
                if (!r.ok) throw new Error('HTTP ' + r.status);
                const head = (await r.text()).slice(0, 4000);
                const m = head.match(/@version\s+(\S+)/);
                info = { t: Date.now(), remote: m ? m[1] : null };
                store.set(DEV ? 'update-dev' : 'update', info);
            } catch (e) {
                console.warn('[LSS-Toolbox] Update-Prüfung fehlgeschlagen:', e);
                return;
            }
        }
        if (info.remote && isNewer(info.remote, VERSION)) showUpdate(info.remote);
    }

    modules.forEach(mod => { if (isEnabled(mod)) startModule(mod); });
    if (IS_TOP) {
        buildUI();
        checkForUpdate();
    }

    // Für Debugging in der Konsole erreichbar
    const self = window.LSSToolbox = { modules, running, store, startModule, stopModule, open: () => panelApi.open && panelApi.open() };
    // Ältere Fassungen prüfen nicht, ob schon eine läuft, und überschreiben den Eintrag
    if (IS_TOP) setTimeout(() => { if (window.LSSToolbox !== self) warnTwice(); }, 4000);
})();
