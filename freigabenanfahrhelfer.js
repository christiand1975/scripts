// ==UserScript==
// @name         LSS FR-Helfer (Verbandsfreigaben) DEV
// @namespace    lss-fr-helfer
// @version      0.5.2.15
// @author       Gr1su
// @homepageURL  https://github.com/christiand1975/scripts
// @description  DEV-TESTVERSION. Führt dich durch die Verbandseinsätze, bei denen du noch nicht dabei bist, und wählt den First Responder vor. Alarmiert wird nur, wenn du S drückst.
// @match        https://www.leitstellenspiel.de/*
// @match        https://polizei.leitstellenspiel.de/*
// @run-at       document-idle
// @updateURL    https://raw.githubusercontent.com/christiand1975/scripts/dev-install/freigabenanfahrhelfer.js
// @downloadURL  https://raw.githubusercontent.com/christiand1975/scripts/dev-install/freigabenanfahrhelfer.js
// @grant        none
// ==/UserScript==

/*
 * HINWEIS ZUR ENTSTEHUNG
 *  Mit KI-Unterstützung erstellt (Claude von Anthropic). Kann Fehler enthalten.
 *
 * INHALTSVERZEICHNIS (im Editor mit Strg+F suchen)
 *  TEIL 1: EINSTELLUNGEN     Tasten und Listen, zum Selbst-Anpassen
 *  TEIL 2: HILFSFUNKTIONEN   Speichern, Elemente bauen, passende Einsätze suchen
 *  TEIL 3: HAUPTFENSTER      Knopf "FR-Helfer" und die Liste der Einsätze
 *  TEIL 4: EINSATZ-TAB       First Responder vorwählen, Leiste unten, Tasten
 *  TEIL 5: START             Entscheidet, welcher Teil läuft
 *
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
 *  - Es fragt beim Spiel nur eines ab: einmal je Seitenaufruf deine Gebäude (/api/buildings), um Entfernungen zu berechnen.
 *    Alles andere liest es von der Seite.
 */

(function () {
    'use strict';
    // Gibt es auch als Modul der LSS Toolbox. Ist es dort an, bleibt dieses einzelne Script aus.
    const claims = window.__lssAktiv = window.__lssAktiv || {};
    if (claims['fr-helfer']) return;
    claims['fr-helfer'] = 'einzeln';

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
    const $ = (sel, root = document) => root.querySelector(sel);
    const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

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

    // Baut ein Element. Texte werden als reiner Text eingesetzt, nie als HTML.
    function h(tag, props = {}, ...children) {
        const el = Object.assign(document.createElement(tag), props);
        el.append(...children);
        return el;
    }
    function addStyle(css) { document.head.append(h('style', { textContent: css })); }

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

    // Durchschnittliche Credits aus der Einsatzliste, null = das Spiel nennt keinen Wert
    function creditsOf(el) {
        try {
            const c = JSON.parse(el.getAttribute('data-sortable-by')).average_credits;
            return c === null || c === undefined || !Number.isFinite(Number(c)) ? null : Number(c);
        } catch (e) { return null; }
    }

    // ---------- Entfernung: Luftlinie vom Einsatz zu deiner nächsten Wache ----------
    // Die Wachen liegen im Tab mit der Startseite, der Einsatz-Tab liest sie dort mit: { points: [[Breite, Länge]], km: Zwischenspeicher }
    const HOME_DATA = '__lssFrHelferWachen';
    let loading = null;
    function loadStations() {
        if (window[HOME_DATA]) return Promise.resolve(true);
        return loading ??= (async () => {
            try {
                const res = await fetch('/api/buildings', { credentials: 'same-origin' });
                if (!res.ok) throw new Error('HTTP ' + res.status);
                const points = (await res.json())
                    .filter(b => !NO_VEHICLES.includes(Number(b.building_type)))
                    .map(b => [Number(b.latitude), Number(b.longitude)])
                    .filter(([lat, lon]) => lat && lon);
                if (!points.length) throw new Error('keine Wachen gefunden');
                window[HOME_DATA] = { points, km: new Map() };
                return true;
            } catch (e) {
                console.warn('[FR-Helfer] Wachen nicht ladbar:', e);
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
            const id = (el.id.match(/^mission_(\d+)$/) || [])[1];
            if (!id || none[id] || handled.has(id) || found.has(id)) return;
            if ($('#mission_participant_' + id + ':not(.hidden)', doc)) return;            // du bist schon dabei
            const text = (doc.getElementById('mission_caption_' + id) || el).textContent.replace(/\s+/g, ' ').trim();
            const credits = creditsOf(el), low = text.toLowerCase();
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

        addStyle(`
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
        if (getFilter().km) loadStations().then(refresh);   // damit Knopf und ein laufender Einsatz-Tab gleich richtig zählen
        setInterval(() => { if (!document.hidden) refresh(); }, 10000);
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
        addStyle(`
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
            const done = finished(), n = next().length;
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
        // Knopf von FirstResponderReloaded: eigener Knopf oder, falls dort eine AAO eingestellt ist, diese AAO
        function frButton() {
            const direct = document.getElementById('frrAlertButton');
            if (direct) return direct;
            const prev = document.getElementById('frrOpenModal')?.previousElementSibling;
            const avail = prev && (prev.matches('[id^="available_aao_"]') ? prev : $('[id^="available_aao_"]', prev));
            return avail ? document.getElementById('aao_' + avail.id.replace('available_aao_', '')) : null;
        }
        let frUsed = false;                              // FirstResponderReloaded wählt nur einmal je Seitenaufruf
        async function choose() {
            if (choosing || busy || finished() || checked().length) return;
            choosing = true; note = ''; let none = false; draw();
            const btn = await until(frButton, 15000);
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
        window.addEventListener('click', e => {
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
        ['keydown', 'keypress', 'keyup'].forEach(type => window.addEventListener(type, e => {
            if (!active || !e.isTrusted || !e.key || e.ctrlKey || e.altKey || e.metaKey || typing(e.target)) return;
            const k = e.key.toLowerCase();
            if (k !== KEY_ALARM && k !== KEY_SKIP) return;
            e.preventDefault();
            e.stopImmediatePropagation();
            if (type !== 'keydown' || e.repeat) return;  // gehaltene Taste zählt nur einmal
            if (k === KEY_ALARM) alarm(); else doSkip();
        }, true));

        setInterval(draw, 1000);                         // Auswahl und Zähler auffrischen
        draw();
        if (overloaded) retry(); else { const s = session.get(); if (s?.tries) { s.tries = 0; session.set(s); } choose(); }
        window.focus();                                  // damit die Tasten sofort hier ankommen
    }

    // ======================================================================
    // TEIL 5: START
    // ======================================================================
    const mission = location.pathname.match(/^\/missions\/(\d+)\/?$/);
    if (location.pathname === '/' && window.top === window) mainWindow();
    else if (mission && window.top === window) {
        // Neustart mit dem Einsatz, der hier schon offen ist: Der Browser ändert dann nur die Adresse und lädt nicht neu
        window.addEventListener('hashchange', () => { if (location.hash === START_HASH) location.reload(); });
        missionWindow(mission[1]);
    }
})();
