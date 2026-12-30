// ==UserScript==
// @name         LSS Dashboard (Nachbau LSSM V4)
// @namespace    lss-dashboard
// @version      1.2.0
// @author       Gr1su
// @license      CC-BY-NC-SA-4.0
// @homepageURL  https://github.com/christiand1975/scripts
// @description  Eigenständiger Nachbau des Dashboards aus dem LSS-Manager V4: Zusammenfassung mit Diagrammen, Statusübersicht und Gebäudeübersicht. Der LSS-Manager wird dafür nicht gebraucht.
// @match        https://www.leitstellenspiel.de/*
// @match        https://leitstellenspiel.de/*
// @match        https://polizei.leitstellenspiel.de/*
// @run-at       document-idle
// @noframes
// @updateURL    https://raw.githubusercontent.com/christiand1975/scripts/main/lss-dashboard.user.js
// @downloadURL  https://raw.githubusercontent.com/christiand1975/scripts/main/lss-dashboard.user.js
// @grant        none
// ==/UserScript==

/*
 * HERKUNFT UND LIZENZ
 *  Nachbau des Moduls "Dashboard" aus dem LSS-Manager V4 vom LSS-Manager-Team, https://github.com/LSS-Manager/LSSM-V.4
 *  Lizenz des Originals: CC BY-NC-SA 4.0 (https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de). Danke!
 *  Übernommen: Aufbau, Aussehen, Texte, Kategorien, Formeln und Diagramm-Einstellungen. Geändert: neu geschrieben ohne Vue, ohne Leitstellenansicht
 *  und ohne LSS-Manager, einige Fehlerbehandlungen ergänzt. Dieses Script steht deshalb unter derselben Lizenz:
 *  Namensnennung, nicht kommerziell, Weitergabe unter gleichen Bedingungen.
 *  Diagramme: Highcharts 11.4.9 (Highsoft AS, eigene Lizenz: https://www.highcharts.com/license), wird erst beim Öffnen von
 *  cdn.jsdelivr.net geladen. Symbole: Font Awesome Free 6 (CC BY 4.0). Typlisten: api.lss-manager.de.
 *  Mit KI-Unterstützung erstellt (Claude von Anthropic). Kann Fehler enthalten.
 *
 * INHALT
 *  TEIL 1: FESTE DATEN         Kategorien, Formeln, Symbole
 *  TEIL 2: DATEN LADEN         Gebäude, Fahrzeuge, Typlisten, Funkmeldungen, Highcharts
 *  TEIL 3: BAUSTEINE           Fenster, Reiter, Tabelle
 *  TEIL 4: ZUSAMMENFASSUNG
 *  TEIL 5: STATUSÜBERSICHT     mit Fahrzeugliste
 *  TEIL 6: GEBÄUDEÜBERSICHT    mit Gebäudeliste
 *  TEIL 7: START               Aussehen, Menüeintrag
 */

(function () {
    'use strict';
    if (window.top !== window || location.pathname !== '/') return;

    // ======================================================================
    // TEIL 1: FESTE DATEN (aus dem LSS-Manager V4, src/i18n/de_DE)
    // ======================================================================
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
    const STATUSES = [1, 2, 3, 4, 5, 6, 7, 9];
    const STATUS_COLORS = { 1: '#5a97f3', 2: '#77dc81', 3: '#f3d470', 4: '#f58558', 5: '#ff0000', 6: '#000000', 7: '#ff8600', 9: '#f3d470' };
    const FMS_TEXTS = { 1: 'Einsatzbereit über Funk', 2: 'Einsatzbereit auf Wache', 3: 'Auf Anfahrt', 4: 'Am Einsatzort', 5: 'Sprechwunsch', 6: 'Nicht einsatzbereit', 7: 'Transportfahrt', 9: 'Wartet auf Abholung' };
    // Font Awesome Free 6: [Breite, Pfad]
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

    // ======================================================================
    // TEIL 2: DATEN LADEN
    // ======================================================================
    const LS = 'lssDashboard.';
    const store = {
        get(key, fallback) { try { return JSON.parse(localStorage.getItem(LS + key)) ?? fallback; } catch (e) { return fallback; } },
        set(key, value) { try { localStorage.setItem(LS + key, JSON.stringify(value)); return true; } catch (e) { console.warn('[LSS-Dashboard] Speichern nicht möglich', e); return false; } },
    };
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const byCaption = (a, b) => (a.caption < b.caption ? -1 : a.caption > b.caption ? 1 : 0);
    const num = n => Number(n).toLocaleString('de-DE');

    // Abfrage ans Spiel, bei Überlastung (429/503) mit Wartezeit noch einmal
    async function request(url) {
        for (let i = 0; ; i++) {
            const res = await fetch(url, { credentials: 'same-origin' });
            if (res.ok) return res;
            if (![429, 503].includes(res.status) || i >= 3) throw new Error(`HTTP ${res.status} bei ${url}`);
            await sleep((Number(res.headers.get('Retry-After')) || 1.5 * (i + 1)) * 1000);
        }
    }
    const getJSON = async url => (await request(url)).json();
    // Typlisten: 24 Stunden merken, bei Ausfall den alten Stand nehmen
    async function typeList(name) {
        const old = store.get('types.' + name, null);
        if (old && Date.now() - old.t < 864e5) return old.data;
        try {
            const res = await fetch('https://api.lss-manager.de/de_DE/' + name, { signal: AbortSignal.timeout(15000) });
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const data = await res.json();
            store.set('types.' + name, { t: Date.now(), data });
            return data;
        } catch (e) {
            if (old) return old.data;
            throw e;
        }
    }

    const D = { buildings: [], byId: new Map(), vehicles: new Map(), bTypes: {}, vTypes: {}, atBuilding: new Map(), loadedAt: 0 };
    const vName = t => D.vTypes[t]?.caption ?? `Fahrzeugtyp ${t}`;
    const bName = t => D.bTypes[t]?.caption ?? `Gebäudetyp ${t}`;
    const vColor = t => D.vTypes[t]?.color ?? '#808080';
    const bColor = t => D.bTypes[t]?.color ?? '#808080';
    const ofType = t => D.buildings.filter(b => b.building_type === t);
    const vehiclesAt = id => D.atBuilding.get(id) || [];
    const isDispatch = t => !!D.bTypes[t]?.isDispatchCenter;
    let bCats = {}, vCats = {};

    async function loadVehicles() {
        const all = new Map(), seen = new Set();
        let url = '/api/v2/vehicles?limit=10000';
        while (url && !seen.has(url)) {
            if (seen.size) await sleep(400);
            seen.add(url);
            const d = await getJSON(url);
            if (!d?.result || typeof d.result !== 'object') throw new Error('Unerwartetes Format bei ' + url);
            Object.values(d.result).forEach(v => all.set(v.id, {
                id: v.id, caption: v.caption, vehicle_type: v.vehicle_type ?? v.vehicle_type_id, vehicle_type_caption: v.vehicle_type_caption || '',
                fms_real: Number(v.fms_real), fms_show: Number(v.fms_show ?? v.fms_real), building_id: v.building_id,
                target_type: v.target_type || null, target_id: v.target_id || null,
            }));
            const next = d.paging?.next_page && new URL(d.paging.next_page, location.origin);
            url = next ? next.pathname + next.search : '';
        }
        return all;
    }
    let loading = null, missed = [];
    function load() {
        if (loading) return loading;
        if (Date.now() - D.loadedAt < 3e5) return Promise.resolve();
        missed = [];
        loading = Promise.all([getJSON('/api/buildings'), loadVehicles(), typeList('buildings'), typeList('vehicles')]).then(([buildings, vehicles, bTypes, vTypes]) => {
            Object.assign(D, { buildings, vehicles, bTypes, vTypes, byId: new Map(buildings.map(b => [b.id, b])), atBuilding: new Map(), loadedAt: Date.now() });
            vehicles.forEach(v => { if (!D.atBuilding.has(v.building_id)) D.atBuilding.set(v.building_id, []); D.atBuilding.get(v.building_id).push(v); });
            // Neue Typen, die noch in keiner Kategorie stehen, sollen nicht einfach fehlen
            bCats = structuredClone(BUILDING_CATEGORIES);
            vCats = structuredClone(VEHICLE_CATEGORIES);
            const knownB = new Set(Object.values(bCats).flatMap(c => c.buildings));
            const knownV = new Set(Object.values(vCats).flatMap(c => Object.values(c.vehicles).flat()));
            bCats.Sonstiges.buildings.push(...new Set(buildings.map(b => b.building_type).filter(t => !knownB.has(t))));
            const newV = [...new Set([...vehicles.values()].map(v => v.vehicle_type).filter(t => !knownV.has(t)))];
            if (newV.length) vCats.Sonstige = { vehicles: { Sonstige: newV }, color: '#808080' };
            missed.forEach(onRadio);
        }).finally(() => { loading = null; missed = []; });
        return loading;
    }

    // Funkmeldungen halten die Status aktuell, ohne das Spiel zusätzlich abzufragen
    let hooked = null, onStatus = null;                          // onStatus: Reiter, der bei neuen Status neu zeichnet
    let onBack = null;                                           // Esc geht zuerst hierhin zurück, statt das Fenster zu schließen
    function onRadio(m) {
        if (m?.type !== 'vehicle_fms' || (window.user_id && m.user_id !== window.user_id)) return;
        if (loading && !missed.includes(m)) missed.push(m);
        const v = D.vehicles.get(m.id);
        if (!v) return;
        v.fms_real = Number(m.fms_real);
        v.fms_show = Number(m.fms ?? m.fms_real);
        if (m.caption) v.caption = m.caption;
        v.target_type = m.target_building_id ? 'building' : m.mission_id ? 'mission' : null;
        v.target_id = m.target_building_id || m.mission_id || null;
        showFms(v);
        onStatus?.();
    }
    function hookRadio() {
        if (hooked || typeof window.radioMessage !== 'function') return;
        const orig = window.radioMessage;
        hooked = window.radioMessage = function (m) {
            try { onRadio(m); } catch (e) { console.error('[LSS-Dashboard] Funk', e); }
            return orig.apply(this, arguments);
        };
    }
    function showFms(v) {
        document.querySelectorAll(`.lssdb [data-fms="${v.id}"]`).forEach(el => {
            el.className = `building_list_fms building_list_fms_${v.fms_real}`;
            el.textContent = v.fms_show;
            el.title = fmsTitle(v);
        });
    }

    // Highcharts erst bei Bedarf laden. Die Prüfsummen stellen sicher, dass genau diese Dateien ausgeführt werden.
    const HC_FILES = [
        ['highcharts', 'sha384-jJK7kyTRzM0l/VxRiMUhTwDbneAW95K+ZtWiHu9/MBy5Ou/3zfllx8tKhDZrpgQl'],
        ['highcharts-more', 'sha384-lFHKhpGfkNHzLQrV8PiFQz4W8YQwYRjzZeQXPsP479susnu4JttPMwxovggemCK3'],
        ['modules/drilldown', 'sha384-nlw4vhx4JPhr4t6+aoY6L6DV88Ln0cLjSZUvDO4be8naRtr4r1QhBJziG3WlWx4S'],
        ['modules/sunburst', 'sha384-wQvh4Gn2pVpJNmMkjmm+lz488BluJ4eT3SgfYPshJ3XE42Qdj2nQnOjKJBuMFFob'],
        ['modules/exporting', 'sha384-SuM4KBKHP02OCl64OV7HllTDwHHf/D17pS6GN+WSmoo6TuIr6T6jcllg1xq6UsR3'],
        ['modules/export-data', 'sha384-sgIbYDFQplzwU/yGb2tyg1PadlM46w+Ii8IY/E/+C4tqNPUeZigV7++0SWBG4jhB'],
        ['modules/offline-exporting', 'sha384-TH6Z7oCfWAXBipKDt6Z6UatbIz3Znu3qWFK1rRm1uztloFU+mrUUwyVkP/26VqG3'],
    ];
    let hcLoading = null;
    function loadHighcharts() {
        return hcLoading ||= (async () => {
            const before = window.Highcharts;                    // ein Highcharts des Spiels oder anderer Scripte bleibt unberührt
            window.Highcharts = undefined;
            let own;
            try {
                for (const [file, integrity] of HC_FILES) {
                    await new Promise((ok, fail) => {
                        const s = Object.assign(document.createElement('script'), { src: `https://cdn.jsdelivr.net/npm/highcharts@11.4.9/${file}.js`, integrity, crossOrigin: 'anonymous' });
                        s.onload = () => { s.remove(); ok(); };
                        s.onerror = () => { s.remove(); fail(new Error('Highcharts nicht ladbar: ' + file)); };
                        document.head.append(s);
                    });
                }
                own = window.Highcharts;
                if (!own) throw new Error('Highcharts nicht verfügbar');
            } finally {
                if (before) window.Highcharts = before; else delete window.Highcharts;
            }
            own.setOptions({
                accessibility: { enabled: false },
                chart: { style: { fontSize: '14px' } },          // Das Spiel setzt die Grundschrift auf 10 px, damit wäre alles winzig
                lang: {
                    contextButtonTitle: 'Vollbild, Export, …', decimalPoint: ',', thousandsSep: '.', downloadCSV: 'Als CSV herunterladen', downloadJPEG: 'Als JPEG Bild herunterladen',
                    downloadPDF: 'Als PDF Dokument herunterladen', downloadPNG: 'Als PNG Bild herunterladen', downloadSVG: 'Als SVG Vektorgrafik herunterladen',
                    downloadXLS: 'Als XLS Dokument herunterladen', drillUpText: 'Zurück', exitFullscreen: 'Vollbildmodus verlassen', exportData: { categoryHeader: 'Kategorie' },
                    loading: 'Laden…', printChart: 'Drucken', viewData: 'Tabelle anzeigen', viewFullscreen: 'Im Vollbildmodus anzeigen',
                },
            });
            own.getOptions().colors?.unshift('transparent');
            return own;
        })().catch(e => { hcLoading = null; throw e; });
    }
    const axisDark = { gridLineColor: '#707073', labels: { style: { color: '#E0E0E3' } }, lineColor: '#707073', minorGridLineColor: '#505053', tickColor: '#707073', title: { style: { color: '#A0A0A3' } } };
    const DARK = {
        chart: { backgroundColor: 'transparent', plotBorderColor: '#606063' },
        title: { style: { color: '#ddd' } },
        xAxis: axisDark, yAxis: { ...axisDark, tickWidth: 1 },
        tooltip: { backgroundColor: 'rgba(0, 0, 0, 0.85)', style: { color: '#F0F0F0' } },
        plotOptions: { series: { dataLabels: { color: '#B0B0B3' }, marker: { lineColor: '#333' } } },
        credits: { style: { color: '#666' } },
        drilldown: { activeAxisLabelStyle: { color: '#F0F0F3' }, activeDataLabelStyle: { color: '#F0F0F3' } },
    };
    // Zeichnet ein Diagramm. Der Dunkelmodus gilt je Diagramm, damit ein Wechsel im Spiel beim nächsten Öffnen greift.
    function draw(HC, el, options) {
        if (!el.isConnected) return null;
        const chart = HC.chart(el, document.body.classList.contains('dark') ? HC.merge(DARK, options) : options);
        charts.add(chart);
        return chart;
    }
    const charts = new Set();
    // Diagramme in einem Bereich abbauen, bevor er neu gefüllt wird
    function dropCharts(root) {
        charts.forEach(c => { if (!c.renderTo || root.contains(c.renderTo)) { charts.delete(c); try { c.destroy(); } catch (e) { /* schon weg */ } } });
    }
    const breadcrumbs = { buttonTheme: { fill: '#f7f7f7', padding: 8, stroke: '#cccccc', 'stroke-width': 1 }, floating: true, position: { align: 'right' }, showFullPath: false };

    // ======================================================================
    // TEIL 3: BAUSTEINE
    // ======================================================================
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
    window.addEventListener('keydown', e => {
        if (e.key !== 'Escape' || !modals.length) return;
        const lb = document.getElementById('lightbox_box');
        if (lb && getComputedStyle(lb).display !== 'none') return;   // erst das Spiel-Fenster darüber
        if (onBack && modals.length === 1) onBack(); else modals.at(-1).close();
    });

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

    // ======================================================================
    // TEIL 4: ZUSAMMENFASSUNG
    // ======================================================================
    function summary(body) {
        const count = {};
        D.vehicles.forEach(v => { count[v.vehicle_type] = (count[v.vehicle_type] || 0) + 1; });
        const sum = key => Object.entries(count).reduce((s, [t, n]) => s + n * (Number(D.vTypes[t]?.[key]) || 0), 0);
        const water = sum('waterTank'), foam = sum('foamTank');
        const withBonus = (amount, key) => amount * (100 + sum(key)) / 100;
        const tip = text => [h('span', { class: 'glyphicon glyphicon-info-sign tip-btn' }), h('div', { class: 'alert alert-info' }, text)];
        const facts = list => list.filter(([, v]) => v !== undefined && v !== null).flatMap(([label, v]) => [' | ', h('b', null, `${label}: ${v}`)]);
        const buildingChart = h('div', { class: 'lssdb-bchart' }, 'Laden…');
        const asColumn = h('input', { type: 'checkbox', checked: store.get('columnChart', false), onchange: () => { store.set('columnChart', asColumn.checked); drawBuildings(); } });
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

        let HC = null;
        loadHighcharts().then(lib => {
            if (!body.contains(buildingChart)) return;            // inzwischen anderer Reiter
            HC = lib;
            drawBuildings();
            rings.forEach(([cat, el]) => drawRing(cat, el));
        }).catch(e => {
            console.error('[LSS-Dashboard]', e);
            buildingChart.replaceChildren(h('div', { class: 'alert alert-danger' }, 'Die Diagramme ließen sich nicht laden (Highcharts von cdn.jsdelivr.net). Die übrigen Reiter funktionieren trotzdem.'));
        });

        function drawBuildings() {
            if (!HC) return;
            const column = asColumn.checked, drills = [];
            dropCharts(buildingChart);
            buildingChart.replaceChildren();
            // Heißt ein Gebäude wie seine Kategorie (THW), würde das Diagramm beide Balken übereinanderlegen
            const label = t => (bName(t) in bCats ? `${bName(t)} (Wache)` : bName(t));
            const total = types => types.reduce((s, t) => s + ofType(t).length, 0);
            const categories = Object.entries(bCats).map(([cat, { buildings: types }]) => ({
                name: cat, id: cat, type: 'column',
                data: types.map(type => {
                    const at = ofType(type), kinds = {};
                    at.forEach(b => vehiclesAt(b.id).forEach(v => { kinds[v.vehicle_type] = (kinds[v.vehicle_type] || 0) + 1; }));
                    const id = `${cat}_${type}`, any = Object.keys(kinds).length > 0;
                    if (any) drills.push({ id, name: bName(type), type: 'column', data: Object.entries(kinds).map(([t, y]) => ({ id: `${id}_${t}`, name: vName(t), y, color: vColor(t) })) });
                    return { name: label(type), y: at.length, color: bColor(type), drilldown: any ? id : undefined };
                }),
            }));
            draw(HC, buildingChart, {
                chart: { type: column ? 'column' : 'waterfall' },
                title: { text: null },
                legend: { enabled: false },
                xAxis: { type: 'category' },
                yAxis: { title: { text: 'Anzahl' } },
                tooltip: { headerFormat: '<span style="font-size:11px">{series.name}</span><br>', pointFormat: '<span style="color:{point.color}">{point.name}</span>: <b>{point.y}</b>' },
                exporting: { fallbackToExportServer: false, filename: 'lss_gebaeude' },
                plotOptions: { waterfall: { pointPadding: 0, groupPadding: 0 } },
                series: Object.entries(bCats).map(([cat, { buildings: types, color }]) => ({
                    name: cat,
                    data: [...types.map(t => ({ name: label(t), y: ofType(t).length, color: bColor(t) })), { name: cat, isSum: !column, color, drilldown: cat, y: total(types) }],
                })),
                drilldown: { breadcrumbs, series: [...categories, ...drills] },
            });
        }
        function drawRing(cat, el) {
            const groups = Object.entries(vCats[cat].vehicles), data = [{ id: cat }];
            let all = 0;
            groups.forEach(([group, types]) => {
                const parent = groups.length > 1 ? `${cat}_${group}` : cat;
                let mix = 0;
                const points = types.map(t => {
                    const value = count[t] || 0;
                    all += value;
                    mix += parseInt(vColor(t).slice(1), 16) || 0;
                    return { id: `${parent}_${t}`, name: vName(t), parent, value, color: vColor(t) };
                }).filter(p => p.value);
                // Die Gruppenfarbe ist wie im Original der Durchschnitt der Farbnummern
                if (groups.length > 1) data.push({ id: parent, name: group, parent: cat, color: '#' + Math.floor(mix / types.length).toString(16).padStart(6, '0') });
                data.push(...points);
            });
            if (!all) { el.append(h('div', { class: 'alert alert-danger' }, `Du hast in der Kategorie ${cat} noch keine Fahrzeuge!`)); return; }
            draw(HC, el, {
                chart: { height: '100%', type: 'sunburst' },
                exporting: { fallbackToExportServer: false, filename: `lss_fahrzeuge_${cat}` },
                title: { text: `${cat}: ${num(all)}` },
                series: [{ type: 'sunburst', name: cat, data, allowDrillToNode: true, cursor: 'pointer', levelIsConstant: false, breadcrumbs }],
            });
        }
    }

    // ======================================================================
    // TEIL 5: STATUSÜBERSICHT (vereint den Reiter des LSSM V4 mit der Statusübersicht der LSS Toolbox)
    // ======================================================================
    const canToggle = v => v.fms_real === 2 || v.fms_real === 6;
    const fmsTitle = v => (canToggle(v) ? `Klick: auf Status ${v.fms_real === 2 ? 6 : 2} setzen` : FMS_TEXTS[v.fms_show] ?? '');
    function missionName(id) {
        const all = document.getElementById('mission_caption_' + id)?.textContent ?? '';
        return all.replace(document.getElementById('mission_old_caption_' + id)?.textContent ?? '', '').trim();
    }
    // Setzt ein Fahrzeug auf Status 2 oder 6. Wirft bei einem Fehler.
    async function setFms(v, to) {
        if (v.busy) return;
        v.busy = true;
        try {
            await request(`/vehicles/${v.id}/set_fms/${to}`);
            v.fms_real = v.fms_show = to;
            showFms(v);
            onStatus?.();
        } finally { delete v.busy; }
    }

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
                ...Object.fromEntries(STATUSES.map(s => ['s' + s, { title: h('span', { class: `building_list_fms building_list_fms_${s}` }, String(s)), titleAttr: `Status ${s}: ${FMS_TEXTS[s]}`, first: -1 }])),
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
                legend.replaceChildren(...used.map(s => h('button', { type: 'button', class: 'lssdb-n', title: FMS_TEXTS[s], onclick: () => openList(types, s) }, h('b', { style: `background:${STATUS_COLORS[s]}` }), ` S${s} ${percent(s)}`)));
                chart?.series?.[0]?.setData(points());
                return h('tr', null, h('th', null, search ? 'Summe (gefiltert)' : 'Summe'), STATUSES.map(s => h('th', null, count(sums[s], types, s))), h('th', null, count(total, types, 0)));
            },
        });
        function points() { return STATUSES.map(s => ({ name: 'S' + s, y: sums[s], value: num(sums[s]), color: STATUS_COLORS[s] })); }
        const chartBox = h('div');
        overview.append(dist, legend, t.el, h('span', { class: 'lssdb-pie', title: 'Status-Zusammenfassung', onclick: () => {
            showChart = !showChart;
            dropCharts(chartBox);
            chart = null;
            chartBox.replaceChildren();
            if (!showChart) return;
            loadHighcharts().then(HC => {
                if (!showChart || chart) return;
                chart = draw(HC, chartBox, {
                    chart: { type: 'pie', backgroundColor: 'rgba(0, 0, 0, 0.05)', margin: 0, spacing: [5, 10, 0, 10], height: '500px', borderRadius: '4px' },
                    tooltip: { pointFormat: '<b>{point.value}</b> ({point.percentage:.1f}%)' },
                    plotOptions: { pie: { cursor: 'pointer', dataLabels: { enabled: true, format: '<b>{point.name}</b>: {point.value} ({point.percentage:.1f}%)' } } },
                    title: { text: 'Status-Zusammenfassung', align: 'left' },
                    exporting: { fallbackToExportServer: false, filename: 'lss_status' },
                    series: [{ name: '', data: points() }],
                });
            }).catch(e => { console.error('[LSS-Dashboard]', e); chartBox.append(h('div', { class: 'alert alert-danger' }, 'Das Diagramm ließ sich nicht laden.')); });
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
    }

    // ---------- Fahrzeugliste mit Auswahl ----------
    function vehicleList(box, type, status, back) {
        const home = v => D.byId.get(v.building_id)?.caption ?? '';
        const target = v => (!v.target_id ? '' : v.target_type === 'mission' ? missionName(v.target_id) || `Einsatz ${v.target_id}` : D.byId.get(v.target_id)?.caption ?? `Gebäude ${v.target_id}`);
        const values = { caption: v => v.caption, vehicle_type: v => vName(v.vehicle_type), fms_show: v => v.fms_show, building: home, target };
        const selected = new Set();
        let shown = [], busy = false;
        const what = type instanceof Set ? 'Gefilterte Fahrzeuge' : type === null ? 'Alle Fahrzeuge' : vName(type);
        const info = h('span'), progress = h('span'), actions = h('span');
        const all = h('input', { type: 'checkbox', title: 'Alle in Status 2 und 6 auswählen', onchange: () => {
            shown.filter(canToggle).forEach(v => (all.checked ? selected.add(v) : selected.delete(v)));
            box.querySelectorAll('input[data-id]').forEach(x => { x.checked = selected.has(D.vehicles.get(Number(x.dataset.id))); });
            refresh();
        } });
        function refresh() {
            const free = shown.filter(canToggle), of = s => [...selected].filter(v => v.fms_real === s);
            all.disabled = busy || !free.length;
            all.checked = free.length > 0 && free.every(v => selected.has(v));
            all.indeterminate = !all.checked && selected.size > 0;
            info.textContent = `${num(shown.length)} Fahrzeuge${selected.size ? ` · ${num(selected.size)} ausgewählt` : ''}`;
            const change = (from, to, title) => { const vs = of(from); return h('button', { class: 'btn btn-default btn-xs', title, disabled: busy || !vs.length, onclick: () => setMany(vs, from, to) }, `${num(vs.length)} → Status ${to}`); };
            actions.replaceChildren(...(selected.size ? [change(2, 6, 'Ausgewählte Fahrzeuge aus Status 2 außer Dienst stellen'), ' ', change(6, 2, 'Ausgewählte Fahrzeuge aus Status 6 wieder in Dienst stellen'), ' ',
                h('button', { class: 'btn btn-default btn-xs', disabled: busy, onclick: () => { selected.clear(); t.update(); } }, 'Auswahl aufheben')] : []));
        }
        // Nacheinander mit kleiner Pause. Wer die Liste verlässt, bricht den Rest ab.
        async function setMany(vs, from, to) {
            busy = true;
            refresh();
            let ok = 0, failed = 0;
            for (const v of vs) {
                if (!t.el.isConnected) return;
                progress.textContent = `Setze Status ${to}: ${num(ok + failed + 1)} / ${num(vs.length)} …`;
                if (v.fms_real !== from) continue;               // inzwischen alarmiert
                try { await setFms(v, to); ok++; selected.delete(v); } catch (e) { failed++; console.error('[LSS-Dashboard]', e); }
                await sleep(150);
            }
            busy = false;
            progress.textContent = `${num(ok)} auf Status ${to} gesetzt${failed ? `, ${num(failed)} fehlgeschlagen` : ''}.`;
            t.update();
        }
        async function toggle(v) {
            if (busy || !canToggle(v)) return;
            try { await setFms(v, v.fms_real === 2 ? 6 : 2); refresh(); } catch (e) {
                console.error('[LSS-Dashboard]', e);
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
                const visible = new Set(shown);
                if (!busy) selected.forEach(v => { if (!visible.has(v) || !canToggle(v)) selected.delete(v); });
                return shown;
            },
            row: v => h('tr', null,
                h('td', null, h('input', { type: 'checkbox', 'data-id': v.id, checked: selected.has(v), disabled: !canToggle(v), title: canToggle(v) ? null : 'Nur Fahrzeuge in Status 2 oder 6', onchange: e => { if (e.target.checked) selected.add(v); else selected.delete(v); refresh(); } })),
                h('td', null, link(`/vehicles/${v.id}`, '', v.caption)),
                h('td', null, h('a', { class: 'btn btn-default btn-xs disabled' }, vName(v.vehicle_type)), v.vehicle_type_caption && h('a', { class: 'btn btn-default btn-xs disabled' }, v.vehicle_type_caption)),
                h('td', null, h('div', { class: 'btn-group' }, h('a', { href: `/vehicles/${v.id}/edit`, class: 'lightbox-open btn btn-default btn-xs', title: 'Bearbeiten' }, icon('pencil')), h('a', { href: `/vehicles/${v.id}/zuweisung`, class: 'lightbox-open btn btn-default btn-xs', title: 'Personal zuweisen' }, icon('users')))),
                h('td', null, h('span', { class: `building_list_fms building_list_fms_${v.fms_real}`, 'data-fms': v.id, title: fmsTitle(v), onclick: () => toggle(v) }, String(v.fms_show))),
                h('td', null, link(`/buildings/${v.building_id}`, '', home(v) || `Gebäude ${v.building_id}`)),
                h('td', null, v.target_id && link(`/${v.target_type}s/${v.target_id}`, '', target(v)))),
            foot: list => (list.length ? '' : h('tr', null, h('td', { colspan: 7, class: 'text-center' }, 'Keine Fahrzeuge.'))),
        });
        box.replaceChildren(
            h('h4', null, `${what}${status ? ` · Status ${status} (${FMS_TEXTS[status]})` : ''}`),
            h('div', { class: 'lssdb-bar' }, h('button', { class: 'btn btn-default btn-xs', onclick: back }, '← Zur Übersicht'), info, actions, progress), t.el);
        refresh();
        return { update() { t.update(); refresh(); } };
    }

    // ======================================================================
    // TEIL 6: GEBÄUDEÜBERSICHT
    // ======================================================================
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
                            const res = await fetch(`/buildings/${b.id}/leitstelle-set/${c.id}`, { credentials: 'same-origin' });
                            if (!res.ok) throw new Error('HTTP ' + res.status);
                            b.leitstelle_building_id = c.id || null;
                            show();
                        } catch (err) { console.error('[LSS-Dashboard]', err); alert(`Die Leitstelle von „${b.caption}“ ließ sich nicht ändern (${err.message}).`); }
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

    // ======================================================================
    // TEIL 7: START
    // ======================================================================
    const CSS = `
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
body.dark .lssdb .highcharts-axis-labels text, body.dark .lssdb .highcharts-axis-title { color:#fff !important; fill:#fff !important; }
.lssdb .highcharts-data-table { max-height:300px; overflow:auto; }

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

`;

    async function open() {
        if (modals.length) return;
        const content = h('div', { class: 'lssdb-wait' }, 'Gebäude und Fahrzeuge werden geladen…');
        const win = modal({ width: '96%', height: '96%', big: true, onclose: () => { onStatus = onBack = null; } }, h('h1', null, 'Dashboard'), content);
        hookRadio();
        try { await load(); } catch (e) {
            console.error('[LSS-Dashboard]', e);
            content.replaceChildren(h('div', { class: 'alert alert-danger' }, `Die Daten ließen sich nicht laden (${e.message}). Bitte schließen und später noch einmal öffnen.`));
            return;
        }
        if (!modals.includes(win)) return;
        const t = tabs([
            { title: 'Zusammenfassung', render: summary },
            { title: 'Statusübersicht', render: statusOverview },
            { title: 'Gebäudeübersicht', render: buildingOverview },
        ], 0, () => { onStatus = onBack = null; });
        content.replaceWith(t.el);
        t.start();
    }

    document.head.append(h('style', null, CSS));
    document.addEventListener('click', closeDrops);
    // Menüeintrag im Profilmenü unter "Notizen". Das Spiel baut das Menü teils später auf, deshalb regelmäßig nachsehen.
    function ensureMenu() {
        if (document.getElementById('lssdb-menu')) return;
        const notes = document.querySelector('a[href="/note"], a[href="/notes"], a[href^="/note?"]')?.closest('li');
        const menu = document.querySelector('#menu_profile + .dropdown-menu');
        if (!notes && !menu) return;
        const li = h('li', { id: 'lssdb-menu', role: 'presentation' }, h('a', { href: '#', onclick: e => { e.preventDefault(); open(); } }, '📊 LSSM-Dashboard'));
        if (notes) notes.after(li); else menu.append(li);
    }
    ensureMenu();
    setInterval(ensureMenu, 3000);
})();
