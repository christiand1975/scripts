// ==UserScript==
// @name         LSS Schnellanfahrt DEV
// @namespace    lss-schnellanfahrt
// @version      1.34.1.15
// @author       Gr1su
// @homepageURL  https://github.com/christiand1975/scripts
// @description  DEV-TESTVERSION. Stellt im Einsatzfenster die benötigten Fahrzeuge zusammen (nach Einsatzanforderung oder AAO) und führt dich mit einer Taste durch deine eigenen freigegebenen Einsätze, bei denen du noch nicht dabei bist. Jede Auswahl und jede Alarmierung löst du selbst aus.
// @match        https://www.leitstellenspiel.de/*
// @match        https://polizei.leitstellenspiel.de/*
// @run-at       document-idle
// @updateURL    https://raw.githubusercontent.com/christiand1975/scripts/dev-install/lss-schnellanfahrt.js
// @downloadURL  https://raw.githubusercontent.com/christiand1975/scripts/dev-install/lss-schnellanfahrt.js
// @grant        none
// ==/UserScript==

/*
 * HINWEIS ZUR ENTSTEHUNG
 *  Mit KI-Unterstützung erstellt (Claude von Anthropic). Kann Fehler enthalten.
 *
 * INHALTSVERZEICHNIS (im Editor mit Strg+F suchen)
 *  TEIL 1: EINSTELLUNGEN       Tasten und Pause, zum Selbst-Anpassen
 *  TEIL 2: HILFSFUNKTIONEN     Speichern, Texte vergleichen
 *  TEIL 2b: BEDARF             Welche Fahrzeuge erfüllen welche Anforderung, Auswahl berechnen
 *  TEIL 3: HAUPTFENSTER        Knopf "Schnellanfahrt" über der Einsatzliste
 *  TEIL 4: EINSATZFENSTER      Leiste unten: AAO finden, wählen, alarmieren, weiter
 *  TEIL 5: START               Startet das Modul (fällt beim Einbau in die Toolbox weg)
 *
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
 *  Taste G überspringt einen Einsatz.
 *  Am Handy gibt es statt der Tasten große Knöpfe, und der Startknopf schwebt über der Fußleiste.
 *
 * WAS DAS SCRIPT ABSICHTLICH NICHT TUT
 *  - Nichts läuft von allein. Ohne deinen Tastendruck oder Klick passiert nichts.
 *  - Eine gedrückt gehaltene Taste zählt nur einmal.
 *  - Keine Dauerabfragen. Eigene Abfragen: einmal am Tag die Liste der Einsatzanforderungen und der eigene Fahrzeugbestand,
 *    die Personallisten der eigenen Wachen mit Pferdetransportern (Reiter zählen), einmalig der Typ von Zugfahrzeugen, die das Spiel nicht auflistet (danach gemerkt).
 *    Alles andere läuft über die Knöpfe des Spiels.
 */

(function () {
    'use strict';

    // Kleiner Ersatz für den Toolbox-Kern. In der Toolbox gibt es register() und ctx schon.
    const store = {
        get(key, def) {
            try { const raw = localStorage.getItem('lsstb.' + key); return raw === null ? def : JSON.parse(raw); }
            catch (e) { return def; }
        },
        set(key, val) {
            try { localStorage.setItem('lsstb.' + key, JSON.stringify(val)); return true; }
            catch (e) { return false; }
        },
    };
    let theModule = null;
    const register = mod => { theModule = mod; };

    // ======================================================================
    // MODUL: Schnellanfahrt
    // ======================================================================
    register({
        id: 'schnellanfahrt',
        name: 'Schnellanfahrt',
        description: 'Findet die passende AAO und führt mit einer Taste durch deine eigenen freigegebenen Einsätze.',
        where: 'Einsatzliste und Einsatzfenster',
        match: loc => loc.pathname === '/' || /^\/missions\/\d+(\/|$)/.test(loc.pathname),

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
            const $ = (sel, root = document) => root.querySelector(sel);
            const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

            // Baut ein Element, z. B. h('button', { className: 'btn' }, 'Text')
            function h(tag, props = {}, ...children) {
                const el = Object.assign(document.createElement(tag), props);
                el.append(...children);
                return el;
            }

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
                return !!doc.getElementById('mission_' + id)?.matches(':not(.mission_deleted)') &&
                    !$('#mission_participant_' + id + ':not(.hidden)', doc);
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
                ambulances: ['RTW', [28], [58, 74, 97]],   // 58 = KTW Typ B als Ersatz;   // bei Notarzt-Einheiten zählen NAW und ITW mit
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
                return { need, unknown, water: m.r.water_needed || 0, foam: m.r.foam_needed || 0,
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
                const { need, unknown, water, foam, speed, extra } = needList(m, patientsNow);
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
                    const canLoad = worthLoading('reiter') && (!owned || owned.has('134') || owned.has('137') || known);
                    if (guessed() < riders && canLoad && (!owned || owned.has('137'))) wantMore = true;     // vielleicht steht ein Zugfahrzeug weiter hinten in der Liste
                    const sure = () => trained() + all().reduce((t, v) => t + ridersSpare(v), 0);
                    if (guessed() < riders) for (const v of [...pool]) { if (sure() >= riders) break; if (ridersSpare(v)) take(v); }
                    if (sure() < riders) {
                        // Zugfahrzeuge fahren mit, nur ihre Reiter sind nicht eingelesen: anzeigen, aber nicht aufhalten
                        const likely = guessed() >= riders;
                        missing.push({ text: `${riders - sure()} Reiter${likely ? ' nicht sicher' : ''}${known && !likely ? '' : ' (Tipp: Knopf „Reiter einlesen“)'}`,
                            optional: likely, load: canLoad && !likely, key: likely ? '' : 'reiter' });
                    }
                }
                const replaced = [];                                     // Anforderungen, für die nur ein Ersatz gefunden wurde
                keys.forEach(k => {
                    for (const level of [1, 2]) {
                        for (const v of pool) {
                            if (fits(v, k) !== level) continue;          // billige Prüfung zuerst, have() rechnet über alle Fahrzeuge
                            if (have(k) >= need[k]) break;
                            // NAW und ITW nur als Notarzt-Einheit losschicken, nicht als Ersatz-RTW über das Limit hinaus
                            if (k === 'ambulances' && need.rd_arzt && (v.type === 74 || v.type === 97)) continue;
                            const forNef = k === 'rd_nef' && isRth(v);
                            if (forNef && rthCount() >= rthLimit) continue;
                            take(v);
                            if (forNef && (!owned || owned.has('29'))) {              // lieber erst weiter nach einem NEF suchen
                                replaced.push(k);
                                if (worthLoading(k)) wantMore = true;
                            }
                            if (level === 2 && k === 'firetrucks') wantMore = true;   // lieber echte LF suchen
                        }
                    }
                    const open = need[k] - have(k);
                    if (open > 0) missing.push({ text: `${open}× ${NEED[k][0]}`, optional: OPTIONAL.has(k) || have(k) >= (core.need[k] || 0) || (k === 'seg_elw' && !m.r.seg_elw)
                        || ([...PATROL, 'police_service_group_leader'].includes(k) && have(k) >= ((m.base || m).r[k] || 0)), load: !k.endsWith('_only_if_needed') && worthLoading(k), key: k });
                });
                const sum = of => all().reduce((t, v) => t + of(v), 0);
                // Je Pferdetransporter ein Zugfahrzeug mit Reitern
                if (need.police_horse && (!owned || owned.has('137'))) {
                    const open = () => sum(v => Number(HORSE_ESCORT.includes(v.type))) - sum(v => Number(v.type === 137));
                    for (const v of [...pool]) { if (open() <= 0) break; if (v.type === 137) take(v); }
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
                        for (const v of pool) { if (sum(x => Number(isHose(x))) >= target) break; if (isHose(v)) take(v); }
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
                    for (const v of pool) { if (count(helpers) >= count(thwBoats)) break; if (helpers.includes(v.type)) take(v); }
                    // Reicht das Personal noch nicht: auffüllen
                    for (const types of [[64], own, thwBoats]) {
                        for (const v of pool) { if (trained() >= rescuers) break; if (types.includes(v.type)) take(v); }
                    }
                    if (trained() < rescuers) {
                        missing.push({ text: `${rescuers - trained()} Wasserretter${own.length ? '' : ' (Tipp: Knopf „Wasserretter“)'}`, optional: trained() >= waterRescuers(m.base || m, core.need.boats),
                            load: worthLoading('wasserretter') && (!owned || Object.keys(WATER_RESCUE.crew).some(t => owned.has(t))), key: 'wasserretter' });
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
                    const grab = (types, open) => { for (const v of pool) { if (open() <= 0) break; if (types.includes(v.type)) take(v); } };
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

            // Eintrag aus der Einsatzliste auf das Nötige kürzen
            function compact(m) {
                const r = {};
                Object.entries(m.requirements || {}).forEach(([k, v]) => { if (typeof v === 'number' && v > 0) r[k] = v; });
                const a = m.additional || {};
                return {
                    r, name: m.name || '', e: (a.expansion_missions_ids || []).map(Number),
                    staff: Object.fromEntries(['fire', 'police', 'thw'].map(w => [w, Number(a[`average_min_${w}_personnel`]) || 0]).filter(x => x[1])),
                    edu: a.personnel_educations || {}, pump: Number(a.pump_water_amount) || 0,
                    care: Number(a.care_affected_people_max || a.care_affected_people_min) || 0, careStaff: !!a.care_includes_staff_members, p: Number(a.possible_patient) || 0, nef: Number(m.chances?.nef) || 0,
                    g: Number(a.max_possible_prisoners) || 0,
                    ch: m.chances && !Array.isArray(m.chances) ? m.chances : {},      // nur für den Fahrzeug-Abgleich der Toolbox
                    f: [a.allow_rw_instead_of_lf && 'rw', a.allow_arff_instead_of_lf && 'arff', a.allow_ktw_instead_of_rtw && 'ktw'].filter(Boolean),
                };
            }
            // </bedarf>

            // Einsatzliste des Spiels, höchstens einmal am Tag geladen. Sie liegt im großen Zwischenspeicher des Browsers (Cache),
            // weil der normale Speicher (localStorage) dafür zu klein ist und dann voll läuft.
            // Die LSS Toolbox (Fahrzeug-Abgleich) benutzt dieselbe Liste. Wer sie zuerst braucht, lädt sie, der andere liest nur mit.
            // Wird compact() oder LIST_URL geändert, muss die Toolbox genauso geändert werden.
            const DAY = 864e5;
            const LIST_CACHE = 'lsstb-schnellanfahrt', LIST_URL = '/lsstb-einsatzliste-v8';
            async function readList() {
                try { const r = await (await caches.open(LIST_CACHE)).match(LIST_URL); return r ? await r.json() : null; } catch (e) { return null; }
            }
            async function writeList(data) {
                try { const c = await caches.open(LIST_CACHE); await c.put(LIST_URL, new Response(JSON.stringify(data))); await c.delete('/lsstb-einsatzliste-v7'); }
                catch (e) { ctx.log('Einsatzliste ließ sich nicht speichern:', e); }
            }
            // Immer nur einer lädt, auch wenn Toolbox und mehrere Tabs gleichzeitig fragen. Die anderen warten und lesen dann mit.
            // base = Nummer der Einsatzart, die gerade gebraucht wird. Fehlt sie in der gespeicherten Liste (z. B. ein Event, das heute
            // begonnen hat), wird die Liste vorzeitig neu geladen: je Einsatzart höchstens einmal am Tag, frühestens nach einer Stunde.
            const hasBase = (list, base) => Object.keys(list).some(k => k === base || k.startsWith(base + '-') || k.startsWith(base + '/'));
            const loadMissions = (force = false, base = '') => navigator.locks
                ? navigator.locks.request('lsstb-einsatzliste', () => loadMissionsNow(force, base)) : loadMissionsNow(force, base);
            async function loadMissionsNow(force, base) {
                ['missions', 'missions2', 'missions3', 'missionsTry', 'missionsTry2', 'missionsTry3'].forEach(k => {     // alte Ablagen aufräumen
                    try { localStorage.removeItem('lsstb.schnellanfahrt.' + k); } catch (e) { /* egal */ }
                });
                const old = await readList();
                const miss = Object.fromEntries(Object.entries(old?.miss || {}).filter(([, t]) => Date.now() - t < DAY));       // vergeblich gesucht
                const reload = old && base && !hasBase(old.list, base) && !miss[base] && Date.now() - old.t > 36e5;
                if (old && Date.now() - old.t < DAY && !reload) return old.list;
                // Pause nur nach einem echten Fehler, nicht wenn die Seite während des Ladens gewechselt wurde
                if (!force && Date.now() - ctx.get('listError', 0) < 6e4) return old?.list || null;
                let left = false;
                window.addEventListener('pagehide', () => { left = true; });
                try {
                    const res = await fetch('/einsaetze.json');
                    if (!res.ok) throw new Error('HTTP ' + res.status);
                    const list = {};
                    Object.values(await res.json()).forEach(m => { list[m.id] = compact(m); });
                    if (base && !hasBase(list, base)) miss[base] = Date.now();
                    await writeList({ t: Date.now(), list, miss });
                    return list;
                } catch (e) {
                    if (!left) ctx.set('listError', Date.now());
                    ctx.log('Einsatzliste konnte nicht geladen werden:', e);
                    return old?.list || null;
                }
            }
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
                    const res = await fetch(href);
                    if (!res.ok) throw new Error('HTTP ' + res.status);
                    pages[key] = { t: Date.now(), m: parsePage(await res.text()) };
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
            // Bestand einmal am Tag im Spiel-Tab laden, seitenweise. Gemerkt werden nur die Typ-Nummern.
            async function loadOwned(force = false) {
                const mine = ctx.get('typen', null);
                if (!force && mine?.full && Date.now() - mine.t < DAY && ctx.get('pferde', null)) return;
                const horses = [];                                       // Fahrzeuge der Reiterstaffel: [Nummer, Wache]
                const types = new Set((mine?.list || []).filter(x => x.startsWith('g:')));
                let url = '/api/v2/vehicles?limit=10000';
                try {
                    for (let page = 0; url && page < 20; page++) {
                        const res = await fetch(url);
                        if (!res.ok) throw new Error('HTTP ' + res.status);
                        const d = await res.json();
                        Object.values(d.result || {}).forEach(v => {
                            const type = v.vehicle_type ?? v.vehicle_type_id;
                            types.add(String(type));
                            if (HORSE_TYPES.includes(Number(type)) && v.building_id) horses.push([v.id, v.building_id]);
                        });
                        const next = d.paging?.next_page;
                        const u = next ? new URL(next, location.origin) : null;
                        url = u ? u.pathname + u.search : null;
                        if (url) await new Promise(done => setTimeout(done, 500));
                    }
                    if (types.size) {
                        ctx.set('typen', { t: Date.now(), full: true, list: [...types] });
                        ctx.set('pferde', horses);
                        ctx.set('typenFehler', '');
                    }
                } catch (e) { ctx.log('Fahrzeugbestand nicht geladen:', e); ctx.set('typenFehler', String(e?.message || e).slice(0, 80)); }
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
                        const res = await fetch('/buildings/' + b + '/personals');
                        if (!res.ok) throw new Error('HTTP ' + res.status);
                        data[b] = { t: Date.now(), ...parseRiders(await res.text()) };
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
                        .map(el => (el.id.match(/^mission_(\d+)$/) || [])[1])
                        .filter(id => id && isOpen(id, document) &&
                            document.getElementById('mission_panel_' + id)?.classList.contains('panel-success'));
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
                setTimeout(() => loadOwned().then(() => loadRiders()), 4000);                             // in Ruhe, wenn das Spiel fertig geladen ist
                ctx.interval(() => { if (!document.hidden) refresh(); }, 10000);
                ctx.on(window, 'resize', place);

                ctx.on(btn, 'click', e => {
                    e.preventDefault();
                    if (!e.isTrusted) return;                            // nur echte Klicks
                    const ids = refresh();
                    if (!ids.length) { alert('Keine eigenen freigegebenen Einsätze gefunden, bei denen du noch nicht dabei bist.'); return; }
                    ctx.set('queue', { ids, done: [], skipped: [], t: Date.now() });
                    const url = '/missions/' + ids[0];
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
                    return q && Array.isArray(q.done) && q.ids.includes(id) && Date.now() - q.t < QUEUE_HOURS * 36e5 ? q : null;
                })();
                const nextId = () => queue.ids.slice(queue.ids.indexOf(id) + 1)
                    .find(x => !queue.done.includes(x) && isOpen(x)) || null;
                function tick(list) {
                    if (!queue || queue[list].includes(id)) return;
                    queue[list].push(id);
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
                let busy = false;           // Alarmierung oder Seitenwechsel läuft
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
                ctx.onCleanup(() => { bar.remove(); document.body.style.paddingBottom = oldPad; });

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
                    const n = checked();
                    const ready = isReady(n);
                    const last = !!queue && !nextId();
                    const tows = byNeed() && !finished ? autoTows().length : 0;
                    const info2 = finished ? [] : [`${n} Fahrzeuge gewählt${tows ? ` + ${tows} Zugfahrzeuge automatisch` : ''}`, loadBtn() ? 'Fahrzeuganzeige begrenzt' : 'alle Fahrzeuge geladen'];
                    if (queue) info2.push(`Einsatz ${queue.ids.indexOf(id) + 1} von ${queue.ids.length}`,
                        `${queue.done.length} alarmiert, ${queue.skipped.length} übersprungen`);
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
                    label(skip, finished ? 'Weiter' : 'Überspringen', KEY_SKIP.toUpperCase());
                    skip.hidden = last;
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
                    home.hidden = !(last && finished && window.top === window);   // nur wenn der Einsatz als ganze Seite offen ist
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
                const TYPES_KEY = 'lsstb.vehicleTypes';
                const readJson = key => { try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (e) { return {}; } };
                let towTypes = { ...(readJson('lsstb.fahrzeug-abgleich.ownTypes').map || {}), ...readJson(TYPES_KEY) };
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
                        towTypes = { ...towTypes, ...readJson(TYPES_KEY) };
                        if (towType(x) !== undefined || towAsked.has(x) || towAsked.size >= 20) continue;
                        towAsked.add(x);
                        try {
                            const res = await fetch('/api/v2/vehicles/' + x);
                            const v = res.ok ? (await res.json()).result : null;
                            const t = v?.vehicle_type ?? v?.vehicle_type_id;
                            if (t !== undefined && t !== null) {
                                towTypes[x] = String(t);
                                try { localStorage.setItem(TYPES_KEY, JSON.stringify({ ...readJson(TYPES_KEY), [x]: String(t) })); } catch (e) { /* voll: gilt nur für diese Seite */ }
                            }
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
                        return missing.some(x => x.load && !x.optional) || (round < SOFT_LOADS && (wantMore || missing.some(x => x.load)));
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
                    note = [hard.length && `Fehlt noch: ${hard.join(', ')}.`, soft.length && `Fährt ohne: ${soft.join(', ')} (nicht frei).`, unknown.length && `Unbekannte Anforderung, bitte selbst prüfen: ${unknown.join(', ')}.`,
                        !checked() && 'Keine passenden Fahrzeuge gefunden.'].filter(Boolean).join(' ');
                }

                // Ein Fehler darf die Alarm-Knöpfe nicht dauerhaft gesperrt lassen
                async function choose(round = 0) {
                    try { await chooseNow(round); }
                    catch (e) {
                        console.error('[LSS Schnellanfahrt] Auswahl abgebrochen:', e);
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
                    note = '';
                    const wanted = () => incomplete || LOAD_MODE === 'alles' || (LOAD_MODE === 'einmal' && round === 0 && !byNeed());
                    while (wanted() && round < MAX_LOADS && loadBtn()) {
                        loading = true;
                        note = `Lade Fahrzeuge nach, Runde ${round + 1}. Bisher ${uniqueBoxes($$('.vehicle_checkbox')).length} in der Liste.`;
                        draw();
                        if (round > 0) await sleep(LOAD_PAUSE);
                        if (busy) return;                                // inzwischen übersprungen
                        let more = await loadMore(++round);
                        if (!more && loadBtn()) more = await loadMore(++round);          // einmal wiederholen, falls der Server hakte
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
                    setTimeout(() => { busy = false; note = problem; draw(); }, 8000);
                }

                function alarm() {
                    const wait = ctx.get('last', 0) + MIN_PAUSE - Date.now();
                    if (wait > 0 && wait <= MIN_PAUSE) { note = 'Kurz warten, dann noch einmal drücken.'; return; }
                    ctx.set('last', Date.now());
                    learn();
                    const next = queue && nextId();
                    tick('done');
                    leave('Die Seite hat nicht gewechselt. Bitte prüfen, ob alarmiert wurde.');
                    const field = document.getElementById('next_mission_id');
                    const nativeNext = document.getElementById('alert_next_btn');
                    if (next && field) { field.value = next; alarmBtn.click(); }     // weiter in deiner Liste
                    else if (!queue && nativeNext) nativeNext.click();               // ohne Liste: Reihenfolge des Spiels
                    else alarmBtn.click();                                           // letzter Einsatz
                }

                function press(byKey) {
                    if (busy || loading || finished) return;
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
                    const next = queue && nextId();
                    const nativeNext = document.getElementById('mission_next_mission_btn');
                    ctx.set('resume', null);
                    if (next) { if (!finished) tick('skipped'); leave('Der nächste Einsatz ließ sich nicht öffnen.'); location.href = '/missions/' + next; }
                    else if (!queue && nativeNext) { leave('Der nächste Einsatz ließ sich nicht öffnen.'); nativeNext.click(); }
                    else note = 'Das war der letzte Einsatz deiner Liste.';
                    draw();
                }

                function forget() {
                    const map = ctx.get('map', {});
                    delete map[typeKey];
                    ctx.set('map', map);
                    found = { list: [], how: '', options: rank(allAaos(), title).top };   // jetzt gilt, was du wählst oder selbst anklickst
                    chosenAt = 0; incomplete = false; own = [];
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
                    chosenAt = 0; incomplete = false; own = [];
                    if (typeof window.vehicleSelectionReset === 'function') window.vehicleSelectionReset();
                    note = '';
                    draw();
                }
                // Prüfbericht: alles, was man zum Suchen eines Fehlers braucht, als Text in die Zwischenablage. Er wird nirgendwohin gesendet.
                async function copyReport() {
                    const listInfo = await readList();
                    const perType = list => {
                        const n = {};
                        list.forEach(v => { n[v.type] = (n[v.type] || 0) + 1; });
                        return Object.entries(n).map(([t, c]) => `${t}:${c}`).join(' ');
                    };
                    const all = uniqueBoxes($$('.vehicle_checkbox')).map(readBox);
                    const game = $('#missing_text');
                    const lines = [
                        `Schnellanfahrt-Prüfbericht 1.34.0`,
                        `Einsatz: ${title} | Art ${helpId ? helpId[1] : '?'} | Variante "${overlay}" "${extraOverlays}"${near ? ' (ähnliche genommen)' : ''}`,
                        `Bedarf aus: ${source}, Liste geladen: ${listInfo?.t ? new Date(listInfo.t).toLocaleString('de-DE') : 'nie'}, ${Object.keys(listInfo?.list || {}).length} Einträge`,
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
                    chosenAt = 0; incomplete = false; own = []; note = '';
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
                    chosenAt = 0; incomplete = false; own = [];          // bisherige Auswahl leeren, F wählt neu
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
                    chosenAt = 0; incomplete = false; own = [];          // bisherige Auswahl leeren, F wählt neu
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
                    return loadMissions(force, helpId ? helpId[1] : '').then(async list => {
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
                    if (!e.isTrusted || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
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
                    if (e.target.closest?.('#mission_alarm_btn, .alert_next, #alert_next_btn, .alert_next_alliance') && checked()) { learn(); tick('done'); }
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
    // TEIL 5: START
    // ======================================================================
    if (theModule.match(location)) {
        // Gibt es auch als Modul der LSS Toolbox. Ist es dort an, bleibt dieses einzelne Script aus.
        const claims = window.__lssAktiv = window.__lssAktiv || {};
        if (claims['schnellanfahrt']) return;
        claims['schnellanfahrt'] = 'einzeln';
        const tag = '[' + theModule.name + ']';
        theModule.init({
            log: (...a) => console.log(tag, ...a),
            get: (k, d) => store.get(theModule.id + '.' + k, d),
            set: (k, v) => store.set(theModule.id + '.' + k, v),
            on: (t, type, fn, o) => t.addEventListener(type, fn, o),
            interval: (fn, ms) => setInterval(fn, ms),
            addStyle(css) { const s = document.createElement('style'); s.textContent = css; document.head.append(s); },
            onCleanup() { /* nur in der Toolbox nötig */ },
        });
    }
})();
