// ==UserScript==
// @name         LSS Dashboard (Nachbau LSSM V4)
// @namespace    lss-dashboard
// @version      1.0.0
// @author       Gr1su
// @license      CC-BY-NC-SA-4.0
// @homepageURL  https://github.com/christiand1975/scripts
// @description  Eigenständiger Nachbau des Dashboards aus dem LSS-Manager V4: Zusammenfassung mit Diagrammen, Statusübersicht, Gebäudeübersicht und Leitstellenansicht. Der LSS-Manager wird dafür nicht gebraucht.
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
 *  Übernommen: Aufbau, Aussehen, Texte, Kategorien, Formeln und Diagramm-Einstellungen. Geändert: neu geschrieben ohne Vue
 *  und ohne LSS-Manager, einige Fehlerbehandlungen ergänzt. Dieses Script steht deshalb unter derselben Lizenz:
 *  Namensnennung, nicht kommerziell, Weitergabe unter gleichen Bedingungen.
 *  Diagramme: Highcharts 11.4.9 (Highsoft AS, eigene Lizenz: https://www.highcharts.com/license), wird erst beim Öffnen von
 *  cdn.jsdelivr.net geladen. Symbole: Font Awesome Free 6 (CC BY 4.0). Typlisten: api.lss-manager.de.
 *  Mit KI-Unterstützung erstellt (Claude von Anthropic). Kann Fehler enthalten.
 *
 * INHALT
 *  TEIL 1: FESTE DATEN         Kategorien, Formeln, Symbole
 *  TEIL 2: DATEN LADEN         Gebäude, Fahrzeuge, Typlisten, Funkmeldungen, Highcharts
 *  TEIL 3: BAUSTEINE           Fenster, Reiter, Tabelle, Auswahlfeld
 *  TEIL 4: ZUSAMMENFASSUNG
 *  TEIL 5: STATUSÜBERSICHT     mit Fahrzeugliste
 *  TEIL 6: GEBÄUDEÜBERSICHT    mit Gebäudeliste
 *  TEIL 7: LEITSTELLENANSICHT  Boards mit verschiebbaren Wachen
 *  TEIL 8: START               Aussehen, Menüeintrag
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
        'arrow-down-long': [384, 'M169.4 502.6c12.5 12.5 32.8 12.5 45.3 0l128-128c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L224 402.7 224 32c0-17.7-14.3-32-32-32s-32 14.3-32 32l0 370.7L86.6 329.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3l128 128z'],
        'arrow-up-long': [384, 'M214.6 9.4c-12.5-12.5-32.8-12.5-45.3 0l-128 128c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L160 109.3 160 480c0 17.7 14.3 32 32 32s32-14.3 32-32l0-370.7 73.4 73.4c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3l-128-128z'],
        'building': [384, 'M48 0C21.5 0 0 21.5 0 48L0 464c0 26.5 21.5 48 48 48l96 0 0-80c0-26.5 21.5-48 48-48s48 21.5 48 48l0 80 96 0c26.5 0 48-21.5 48-48l0-416c0-26.5-21.5-48-48-48L48 0zM64 240c0-8.8 7.2-16 16-16l32 0c8.8 0 16 7.2 16 16l0 32c0 8.8-7.2 16-16 16l-32 0c-8.8 0-16-7.2-16-16l0-32zm112-16l32 0c8.8 0 16 7.2 16 16l0 32c0 8.8-7.2 16-16 16l-32 0c-8.8 0-16-7.2-16-16l0-32c0-8.8 7.2-16 16-16zm80 16c0-8.8 7.2-16 16-16l32 0c8.8 0 16 7.2 16 16l0 32c0 8.8-7.2 16-16 16l-32 0c-8.8 0-16-7.2-16-16l0-32zM80 96l32 0c8.8 0 16 7.2 16 16l0 32c0 8.8-7.2 16-16 16l-32 0c-8.8 0-16-7.2-16-16l0-32c0-8.8 7.2-16 16-16zm80 16c0-8.8 7.2-16 16-16l32 0c8.8 0 16 7.2 16 16l0 32c0 8.8-7.2 16-16 16l-32 0c-8.8 0-16-7.2-16-16l0-32zM272 96l32 0c8.8 0 16 7.2 16 16l0 32c0 8.8-7.2 16-16 16l-32 0c-8.8 0-16-7.2-16-16l0-32c0-8.8 7.2-16 16-16z'],
        'car-side': [640, 'M171.3 96L224 96l0 96-112.7 0 30.4-75.9C146.5 104 158.2 96 171.3 96zM272 192l0-96 81.2 0c9.7 0 18.9 4.4 25 12l67.2 84L272 192zm256.2 1L428.2 68c-18.2-22.8-45.8-36-75-36L171.3 32c-39.3 0-74.6 23.9-89.1 60.3L40.6 196.4C16.8 205.8 0 228.9 0 256L0 368c0 17.7 14.3 32 32 32l33.3 0c7.6 45.4 47.1 80 94.7 80s87.1-34.6 94.7-80l130.7 0c7.6 45.4 47.1 80 94.7 80s87.1-34.6 94.7-80l33.3 0c17.7 0 32-14.3 32-32l0-48c0-65.2-48.8-119-111.8-127zM434.7 368a48 48 0 1 1 90.5 32 48 48 0 1 1 -90.5-32zM160 336a48 48 0 1 1 0 96 48 48 0 1 1 0-96z'],
        'chart-pie': [576, 'M304 240l0-223.4c0-9 7-16.6 16-16.6C443.7 0 544 100.3 544 224c0 9-7.6 16-16.6 16L304 240zM32 272C32 150.7 122.1 50.3 239 34.3c9.2-1.3 17 6.1 17 15.4L256 288 412.5 444.5c6.7 6.7 6.2 17.7-1.5 23.1C371.8 495.6 323.8 512 272 512C139.5 512 32 404.6 32 272zm526.4 16c9.3 0 16.6 7.8 15.4 17c-7.7 55.9-34.6 105.6-73.9 142.3c-6 5.6-15.4 5.2-21.2-.7L320 288l238.4 0z'],
        'check': [448, 'M438.6 105.4c12.5 12.5 12.5 32.8 0 45.3l-256 256c-12.5 12.5-32.8 12.5-45.3 0l-128-128c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0L160 338.7 393.4 105.4c12.5-12.5 32.8-12.5 45.3 0z'],
        'chevron-up': [512, 'M233.4 105.4c12.5-12.5 32.8-12.5 45.3 0l192 192c12.5 12.5 12.5 32.8 0 45.3s-32.8 12.5-45.3 0L256 173.3 86.6 342.6c-12.5 12.5-32.8 12.5-45.3 0s-12.5-32.8 0-45.3l192-192z'],
        'compress': [448, 'M160 64c0-17.7-14.3-32-32-32s-32 14.3-32 32l0 64-64 0c-17.7 0-32 14.3-32 32s14.3 32 32 32l96 0c17.7 0 32-14.3 32-32l0-96zM32 320c-17.7 0-32 14.3-32 32s14.3 32 32 32l64 0 0 64c0 17.7 14.3 32 32 32s32-14.3 32-32l0-96c0-17.7-14.3-32-32-32l-96 0zM352 64c0-17.7-14.3-32-32-32s-32 14.3-32 32l0 96c0 17.7 14.3 32 32 32l96 0c17.7 0 32-14.3 32-32s-14.3-32-32-32l-64 0 0-64zM320 320c-17.7 0-32 14.3-32 32l0 96c0 17.7 14.3 32 32 32s32-14.3 32-32l0-64 64 0c17.7 0 32-14.3 32-32s-14.3-32-32-32l-96 0z'],
        'expand': [448, 'M32 32C14.3 32 0 46.3 0 64l0 96c0 17.7 14.3 32 32 32s32-14.3 32-32l0-64 64 0c17.7 0 32-14.3 32-32s-14.3-32-32-32L32 32zM64 352c0-17.7-14.3-32-32-32s-32 14.3-32 32l0 96c0 17.7 14.3 32 32 32l96 0c17.7 0 32-14.3 32-32s-14.3-32-32-32l-64 0 0-64zM320 32c-17.7 0-32 14.3-32 32s14.3 32 32 32l64 0 0 64c0 17.7 14.3 32 32 32s32-14.3 32-32l0-96c0-17.7-14.3-32-32-32l-96 0zM448 352c0-17.7-14.3-32-32-32s-32 14.3-32 32l0 64-64 0c-17.7 0-32 14.3-32 32s14.3 32 32 32l96 0c17.7 0 32-14.3 32-32l0-96z'],
        'folder-plus': [512, 'M512 416c0 35.3-28.7 64-64 64L64 480c-35.3 0-64-28.7-64-64L0 96C0 60.7 28.7 32 64 32l128 0c20.1 0 39.1 9.5 51.2 25.6l19.2 25.6c6 8.1 15.5 12.8 25.6 12.8l160 0c35.3 0 64 28.7 64 64l0 256zM232 376c0 13.3 10.7 24 24 24s24-10.7 24-24l0-64 64 0c13.3 0 24-10.7 24-24s-10.7-24-24-24l-64 0 0-64c0-13.3-10.7-24-24-24s-24 10.7-24 24l0 64-64 0c-13.3 0-24 10.7-24 24s10.7 24 24 24l64 0 0 64z'],
        'minus': [448, 'M432 256c0 17.7-14.3 32-32 32L48 288c-17.7 0-32-14.3-32-32s14.3-32 32-32l352 0c17.7 0 32 14.3 32 32z'],
        'pencil': [512, 'M410.3 231l11.3-11.3-33.9-33.9-62.1-62.1L291.7 89.8l-11.3 11.3-22.6 22.6L58.6 322.9c-10.4 10.4-18 23.3-22.2 37.4L1 480.7c-2.5 8.4-.2 17.5 6.1 23.7s15.3 8.5 23.7 6.1l120.3-35.4c14.1-4.2 27-11.8 37.4-22.2L387.7 253.7 410.3 231zM160 399.4l-9.1 22.7c-4 3.1-8.5 5.4-13.3 6.9L59.4 452l23-78.1c1.4-4.9 3.8-9.4 6.9-13.3l22.7-9.1 0 32c0 8.8 7.2 16 16 16l32 0zM362.7 18.7L348.3 33.2 325.7 55.8 314.3 67.1l33.9 33.9 62.1 62.1 33.9 33.9 11.3-11.3 22.6-22.6 14.5-14.5c25-25 25-65.5 0-90.5L453.3 18.7c-25-25-65.5-25-90.5 0zm-47.4 168l-144 144c-6.2 6.2-16.4 6.2-22.6 0s-6.2-16.4 0-22.6l144-144c6.2-6.2 16.4-6.2 22.6 0s6.2 16.4 0 22.6z'],
        'plus': [448, 'M256 80c0-17.7-14.3-32-32-32s-32 14.3-32 32l0 144L48 224c-17.7 0-32 14.3-32 32s14.3 32 32 32l144 0 0 144c0 17.7 14.3 32 32 32s32-14.3 32-32l0-144 144 0c17.7 0 32-14.3 32-32s-14.3-32-32-32l-144 0 0-144z'],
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

    async function getJSON(url) {
        for (let i = 0; ; i++) {
            const res = await fetch(url, { credentials: 'same-origin' });
            if (res.ok) return res.json();
            if (![429, 503].includes(res.status) || i >= 3) throw new Error(`HTTP ${res.status} bei ${url}`);
            await sleep((Number(res.headers.get('Retry-After')) || 1.5 * (i + 1)) * 1000);
        }
    }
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
    let hooked = null, onStatus = null;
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
        modals.at(-1).close();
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
    // cols: { key: { title, titleAttr, noSort } }, rows(search, sort, dir) -> Einträge, row(Eintrag) -> <tr>, foot(Einträge) -> <tr>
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
                if (st.sort === key) st.dir *= -1; else Object.assign(st, { sort: key, dir: 1 });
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
            if (foot) tfoot.replaceChildren(foot(list));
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

    // ---------- Auswahlfeld (wie vue-select) ----------
    // options(search) -> [{ id, caption }], value: Nummer, null oder (multiple) Liste
    function picker({ options, value, multiple, onchange, onsearch, empty = 'Keine Auswahlmöglichkeiten passen zu deiner Suche.', pageSize = 0 }) {
        let offset = 0, open = false;
        const input = h('input', { type: 'search', class: 'vs__search', autocomplete: 'off' });
        const chosen = h('div', { class: 'vs__selected-options' });
        const menu = h('ul', { class: 'vs__dropdown-menu' });
        const el = h('div', { class: 'v-select' + (multiple ? ' vs--multiple' : ' vs--single') }, h('div', { class: 'vs__dropdown-toggle' }, chosen, h('span', { class: 'vs__open' }, '⌄')), menu);
        const captions = new Map();
        const nameOf = id => captions.get(id) ?? options('').find(o => o.id === id)?.caption ?? D.byId.get(id)?.caption ?? String(id);
        function show() {
            chosen.replaceChildren(...(multiple ? value : value === null || input.value ? [] : [value]).map(id => h('span', { class: 'vs__selected' }, nameOf(id),
                multiple && h('button', { type: 'button', class: 'vs__deselect', title: 'Entfernen', onclick: e => { e.stopPropagation(); value = value.filter(x => x !== id); onchange(value); show(); } }, '×'))), input);
            menu.style.display = open ? 'block' : 'none';
            if (!open) return;
            const all = options(input.value).filter(o => !multiple || !value.includes(o.id));
            const list = pageSize ? all.slice(offset, offset + pageSize) : all;
            const pages = () => h('li', { class: 'vs-pagination' },
                h('button', { type: 'button', class: 'btn btn-default', disabled: offset <= 0, onclick: () => { offset -= pageSize; show(); } }, '←'),
                h('button', { type: 'button', class: 'btn btn-default', disabled: offset + pageSize >= all.length, onclick: () => { offset += pageSize; show(); } }, '→'));
            menu.replaceChildren(...[pageSize && pages(), ...list.map(o => h('li', { class: 'vs__dropdown-option', onclick: () => pick(o) }, o.caption)),
                !list.length && h('li', { class: 'vs__no-options' }, empty), pageSize && pages()].filter(Boolean));
        }
        function pick(o) {
            captions.set(o.id, o.caption);
            value = multiple ? [...value, o.id] : o.id;
            input.value = '';
            onsearch?.('');
            open = multiple;
            offset = 0;
            onchange(value);
            show();
            if (multiple) input.focus();
        }
        // mousedown im Menü darf dem Suchfeld den Fokus nicht nehmen, sonst schließt sich die Liste vor dem Klick
        menu.addEventListener('mousedown', e => e.preventDefault());
        el.firstChild.addEventListener('click', () => { input.focus(); if (!open) { open = true; show(); input.focus(); } });
        input.addEventListener('input', () => { offset = 0; open = true; if (!multiple) { value = null; onchange(null); } onsearch?.(input.value); show(); input.focus(); });
        input.addEventListener('focus', () => { if (!open) { open = true; show(); input.focus(); } });
        input.addEventListener('blur', () => setTimeout(() => { if (open && el.isConnected && document.activeElement !== input) { open = false; show(); } }, 100));
        show();
        return { el, reset() { value = multiple ? [] : null; input.value = ''; offset = 0; open = false; onsearch?.(''); show(); } };
    }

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
    // TEIL 5: STATUSÜBERSICHT
    // ======================================================================
    function statusOverview(body) {
        const carBtn = (title, list) => h('button', { class: 'btn btn-default btn-xs vehicle-btn', title: 'Fahrzeugliste', onclick: () => vehicleList(title, list) }, icon('car-side'));
        const inStatus = (type, s) => (s ? `Alle ${type} im Status ${s}` : `Alle ${type}`);
        let sums = {}, chart = null, showChart = false;
        function group() {
            const types = new Map();
            D.vehicles.forEach(v => {
                let g = types.get(v.vehicle_type);
                if (!g) types.set(v.vehicle_type, g = { title: vName(v.vehicle_type), fms: Object.fromEntries(STATUSES.map(s => [s, []])), all: [] });
                g.all.push(v);
                g.fms[v.fms_show]?.push(v);
            });
            return [...types.values()];
        }
        const t = table({
            cols: { title: { title: 'Fahrzeugtyp' }, ...Object.fromEntries(STATUSES.map(s => ['s' + s, { title: `Status ${s}`, titleAttr: `Status ${s}: ${FMS_TEXTS[s]}` }])), sum: { title: 'Summe' } },
            cls: 'table-striped lssdb-status', sort: 'title',
            rows: (search, sort, dir) => group()
                .filter(g => !search || g.title.toLowerCase().includes(search) || g.all.some(v => v.caption.toLowerCase().includes(search)))
                .sort(sorter(g => (sort === 'title' ? g.title : sort === 'sum' ? g.all.length : g.fms[sort.slice(1)].length), dir)),
            row: g => h('tr', null, h('td', null, g.title, ' ', carBtn(inStatus(g.title), g.all)),
                STATUSES.map(s => h('td', null, num(g.fms[s].length), ' ', carBtn(inStatus(g.title, s), g.fms[s]))), h('td', null, num(g.all.length))),
            foot: list => {
                sums = Object.fromEntries(STATUSES.map(s => [s, list.flatMap(g => g.fms[s])]));
                refreshChart();
                return h('tr', null, h('th', null, 'Summe'), STATUSES.map(s => h('th', null, num(sums[s].length), ' ', carBtn(inStatus('Fahrzeuge', s), sums[s]))),
                    h('th', null, num(list.reduce((n, g) => n + g.all.length, 0))));
            },
        });
        const points = () => STATUSES.map(s => ({ name: 'S' + s, y: sums[s].length, value: num(sums[s].length), color: STATUS_COLORS[s] }));
        function refreshChart() { chart?.series?.[0]?.setData(points()); }
        const chartBox = h('div');
        body.append(t.el, h('span', { class: 'lssdb-pie', title: 'Status-Zusammenfassung', onclick: () => {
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

        // Funkmeldungen gebündelt übernehmen, nicht mitten in einem Klick
        let timer = null;
        const live = () => {
            timer = null;
            if (!body.contains(t.el)) return;
            if (t.el.querySelector('button:active')) { timer = setTimeout(live, 300); return; }
            t.update();
        };
        onStatus = () => { if (!timer) timer = setTimeout(live, 1000); };
    }

    // ---------- Fahrzeugliste ----------
    function missionName(id) {
        const all = document.getElementById('mission_caption_' + id)?.textContent ?? '';
        return all.replace(document.getElementById('mission_old_caption_' + id)?.textContent ?? '', '').trim();
    }
    async function toggleFms(v) {
        if (![2, 6].includes(v.fms_real) || v.busy) return;
        const target = v.fms_real === 2 ? 6 : 2;
        v.busy = true;
        try {
            const res = await fetch(`/vehicles/${v.id}/set_fms/${target}`, { credentials: 'same-origin' });
            if (!res.ok) throw new Error('HTTP ' + res.status);
            v.fms_real = v.fms_show = target;
            showFms(v);
            onStatus?.();
        } catch (e) {
            console.error('[LSS-Dashboard]', e);
            alert(`Der Status von „${v.caption}“ ließ sich nicht ändern (${e.message}).`);
        } finally { delete v.busy; }
    }
    function vehicleList(title, vehicles) {
        const home = v => D.byId.get(v.building_id)?.caption ?? '';
        const target = v => (v.target_type === 'building' ? D.byId.get(v.target_id)?.caption : v.target_type === 'mission' ? missionName(v.target_id) : '') || (v.target_id ? `${v.target_id} ${v.target_type}` : '');
        const values = { vehicle_type: v => vName(v.vehicle_type), caption: v => v.caption, fms_show: v => v.fms_show, building: home, target };
        const t = table({
            cols: { vehicle_type: { title: 'Typ' }, caption: { title: 'Name' }, actions: { title: '', noSort: true }, fms_show: { title: 'FMS' }, building: { title: 'Gebäude' }, target: { title: 'Anfahrt' } },
            cls: 'table-striped', sort: 'caption',
            rows: (search, sort, dir) => vehicles.filter(v => !search || [vName(v.vehicle_type), v.vehicle_type_caption, v.caption, home(v), target(v)].join('\n').toLowerCase().includes(search)).sort(sorter(values[sort], dir)),
            row: v => h('tr', null,
                h('td', null, h('a', { class: 'btn btn-default btn-xs disabled' }, vName(v.vehicle_type)), v.vehicle_type_caption && h('a', { class: 'btn btn-default btn-xs disabled' }, v.vehicle_type_caption)),
                h('td', null, link(`/vehicles/${v.id}`, '', v.caption)),
                h('td', null, h('div', { class: 'btn-group' }, link(`/vehicles/${v.id}/edit`, 'btn btn-default btn-xs', icon('pencil')), link(`/vehicles/${v.id}/zuweisung`, 'btn btn-default btn-xs', icon('users')))),
                h('td', null, h('span', { class: `building_list_fms building_list_fms_${v.fms_real}`, 'data-fms': v.id, onclick: () => toggleFms(v) }, String(v.fms_show))),
                h('td', null, link(`/buildings/${v.building_id}`, '', home(v))),
                h('td', null, v.target_id && link(`/${v.target_type}s/${v.target_id}`, '', target(v)))),
        });
        modal({ width: '45%' }, h('h4', null, `${title}: ${num(vehicles.length)}`), t.el);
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
    // TEIL 7: LEITSTELLENANSICHT
    // ======================================================================
    // Raster wie im Original: 100 Spalten, Zeilen zu 5 px, Abstand 9,5 px
    const COLS = 100, ROW = 5, GAP = 9.5;
    // ★ ANPASSBAR: ab so vielen Wachen fragt "alle hinzufügen" vorher nach
    const ASK_FROM = 200;

    function dispatchView(body) {
        const boards = store.get('boards', []);
        let saveFailed = false;
        const save = () => {
            if (store.set('boards', boards) || saveFailed) return;
            saveFailed = true;
            alert('Die Boards ließen sich nicht speichern: Der Speicher des Browsers ist voll oder gesperrt.');
        };
        const hasVehicles = t => 'startVehicles' in (D.bTypes[t] || {});
        const vehicleBuildings = Object.keys(D.bTypes).map(Number).filter(hasVehicles).map(t => ({ id: t, caption: bName(t) })).sort(byCaption);
        const centers = D.buildings.filter(b => isDispatch(b.building_type)).sort(byCaption);

        const show = index => {
            const t = tabs([...boards.map(b => ({ title: b.title, render: el => renderBoard(el, b) })), { title: 'Boards verwalten', render: manage }], index);
            body.replaceChildren(t.el);
            t.start();
        };

        // ---------- Boards verwalten ----------
        function manage(el) {
            const swap = (i, k) => { [boards[i], boards[k]] = [boards[k], boards[i]]; save(); show(boards.length); };
            const filtered = list => search => list.filter(o => o.caption.toLowerCase().includes(search.toLowerCase()));
            el.append(h('table', { class: 'table table-striped lssdb-manage' },
                h('thead', null, h('tr', null, h('th', { class: 'noSort' }, 'Board-Name'), h('th', { class: 'noSort', title: 'zeige nur Gebäude dieser Gebäudetypen zur Auswahl' }, 'Gebäudetyp-Auswahl'),
                    h('th', { class: 'noSort', title: 'zeige nur Gebäude dieser Leitstellen zur Auswahl' }, 'Leitstellen-Auswahl'), h('th', { class: 'noSort' }))),
                h('tbody', null,
                    boards.map((b, i) => h('tr', null,
                        h('td', null, h('input', { type: 'text', value: b.title, placeholder: b.title, onchange: e => { b.title = e.target.value.trim() || b.title; save(); show(boards.length); } })),
                        h('td', null, picker({ multiple: true, value: b.buildingTypes, options: filtered(vehicleBuildings), onchange: v => { b.buildingTypes = v; save(); } }).el),
                        h('td', null, picker({ multiple: true, value: b.dispatchBuildings, options: filtered(centers), onchange: v => { b.dispatchBuildings = v; save(); } }).el),
                        h('td', null, h('button', { class: 'btn btn-xs btn-danger', title: 'Board löschen', onclick: () => {
                            if ((b.columns.length || b.titles.length) && !confirm(`Board „${b.title}“ löschen?`)) return;
                            boards.splice(i, 1); save(); show(boards.length);
                        } }, icon('minus')), ' ', h('div', { class: 'btn-group' },
                            i > 0 && h('button', { class: 'btn btn-xs btn-success', title: 'Nach vorne', onclick: () => swap(i, i - 1) }, icon('arrow-up-long')),
                            i < boards.length - 1 && h('button', { class: 'btn btn-xs btn-success', title: 'Nach hinten', onclick: () => swap(i, i + 1) }, icon('arrow-down-long')))))),
                    h('tr', null, h('td', { colspan: 4 }, h('input', { type: 'text', placeholder: 'Neues Board', onchange: e => {
                        const title = e.target.value.trim();
                        if (!title) return;
                        boards.push({ title, columns: [], buildingTypes: [], dispatchBuildings: [], titles: [], buildingSelection: { x: 0, y: 0, width: 25, height: 3 } });
                        save(); show(boards.length);
                    } }))))));
        }

        // ---------- Ein Board ----------
        function renderBoard(el, board) {
            const grid = h('div', { class: 'lssdb-grid' });
            const items = [];                                    // { pos: { x, y, width, height }, el, fixedHeight }
            el.append(grid);
            const colWidth = () => (grid.clientWidth - GAP * (COLS + 1)) / COLS;
            const stepX = () => colWidth() + GAP, stepY = ROW + GAP;

            function layout() {
                const w = colWidth();
                let bottom = 40;
                items.forEach(({ pos, el: x }) => {
                    Object.assign(x.style, { left: `${pos.x * (w + GAP) + GAP}px`, top: `${pos.y * stepY + GAP}px`, width: `${pos.width * (w + GAP) - GAP}px`, height: `${pos.height * stepY - GAP}px` });
                    bottom = Math.max(bottom, pos.y + pos.height);
                });
                grid.style.height = `${bottom * stepY + GAP}px`;
            }
            const overlap = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
            // Was im Weg ist, rutscht nach unten
            function pushAway(moved) {
                const queue = [moved];
                while (queue.length) {
                    const cur = queue.shift();
                    items.forEach(({ pos }) => { if (pos !== cur && pos !== moved && overlap(pos, cur)) { pos.y = cur.y + cur.height; queue.push(pos); } });
                }
            }
            function freeSpot(width, height) {
                for (let y = 0; ; y++) for (let x = 0; x + width <= COLS; x += 16) {
                    const p = { x, y, width, height };
                    if (!items.some(i => overlap(i.pos, p))) return p;
                }
            }
            function drag(item, e, mode) {
                if (e.button) return;
                e.preventDefault();
                const { pos } = item, from = { ...pos }, x0 = e.clientX, y0 = e.clientY, scroller = grid.closest('.lssdb-modal'), s0 = scroller.scrollTop;
                item.el.classList.add('lssdb-drag');
                const move = ev => {
                    const dx = Math.round((ev.clientX - x0) / stepX()), dy = Math.round((ev.clientY - y0 + scroller.scrollTop - s0) / stepY);
                    if (mode === 'move') { pos.x = Math.min(COLS - pos.width, Math.max(0, from.x + dx)); pos.y = Math.max(0, from.y + dy); }
                    if (mode.includes('r')) pos.width = Math.min(COLS - pos.x, Math.max(5, from.width + dx));
                    if (mode.includes('b')) pos.height = Math.max(3, from.height + dy);
                    layout();
                };
                const end = () => {
                    window.removeEventListener('pointermove', move);
                    window.removeEventListener('pointerup', end);
                    window.removeEventListener('pointercancel', end);
                    item.el.classList.remove('lssdb-drag');
                    pushAway(pos);
                    layout();
                    save();
                };
                window.addEventListener('pointermove', move);
                window.addEventListener('pointerup', end);
                window.addEventListener('pointercancel', end);
            }
            function addItem(pos, x, handle, fixedHeight) {
                const item = { pos, el: x };
                x.classList.add('lssdb-item');
                (handle || x).addEventListener('pointerdown', e => { if (!e.target.closest('a, button, input, .v-select, .lssdb-size')) drag(item, e, 'move'); });
                (fixedHeight ? ['r'] : ['r', 'b', 'rb']).forEach(m => x.append(h('span', { class: `lssdb-size lssdb-size-${m}`, onpointerdown: e => { e.stopPropagation(); drag(item, e, m); } }, m === 'rb' ? '⤡' : '')));
                items.push(item);
                grid.append(x);
                return item;
            }
            const drop = (list, entry) => {
                list.splice(list.indexOf(entry), 1);
                const i = items.findIndex(x => x.pos === entry);
                items[i].el.remove();
                items.splice(i, 1);
                layout();
                save();
                selection?.refresh();
            };
            const minus = fn => h('button', { class: 'btn btn-xs btn-danger', title: 'Entfernen', onclick: fn }, icon('minus'));
            function addTitle(t) {
                addItem(t, h('div', { class: 'board-title-item' }, minus(() => drop(board.titles, t)), h('b', null, t.title)));
            }
            const startHeight = id => Math.ceil(14 + vehiclesAt(id).length * 1.5);
            function addBuilding(c) {
                const b = D.byId.get(c.building);
                const head = h('div', { class: 'panel-heading' }, link(`/buildings/${c.building}`, '', h('b', null, b ? b.caption : `Gebäude ${c.building} gibt es nicht mehr`)), minus(() => drop(board.columns, c)));
                addItem(c, h('div', { class: 'panel panel-default' }, head, h('div', { class: 'panel-body' }, [...vehiclesAt(c.building)].sort((x, y) => -byCaption(x, y)).map(v => h('div', { class: 'building-vehicle' },
                    h('span', { class: `building_list_fms building_list_fms_${v.fms_real}`, 'data-fms': v.id }, String(v.fms_show)), link(`/vehicles/${v.id}`, 'building_list_fms', v.caption))))), head);
            }

            // Auswahlfeld "Gebäude hinzufügen"
            let picked = null, search = '', selection = null;
            const candidates = text => {
                const used = new Set(board.columns.map(c => c.building)), q = text.toLowerCase();
                return D.buildings.filter(b => (!board.buildingTypes.length || board.buildingTypes.includes(b.building_type))
                    && (!board.dispatchBuildings.length || board.dispatchBuildings.includes(b.leitstelle_building_id))
                    && hasVehicles(b.building_type) && !used.has(b.id) && b.caption.toLowerCase().includes(q)).sort(byCaption);
            };
            const plus = h('button', { class: 'btn btn-success', title: 'Gebäude hinzufügen. Ohne Auswahl wird der eingetippte Text eine Überschrift.', disabled: true, onclick: () => {
                if (picked !== null) {
                    const c = { building: picked, ...freeSpot(15, startHeight(picked)) };
                    board.columns.push(c);
                    addBuilding(c);
                } else {
                    const t = { title: search.trim(), ...freeSpot(15, 3) };
                    board.titles.push(t);
                    addTitle(t);
                }
                selection.refresh();
                layout();
                save();
            } }, icon('plus'));
            const update = () => { plus.disabled = picked === null && !search.trim(); };
            const pick = picker({ value: null, pageSize: 50, options: candidates, onchange: v => { picked = v; update(); }, onsearch: s => { search = s; update(); },
                empty: 'Keine Gebäude gefunden. Passe ggf. die Filter für dieses Board im "Boards verwalten"-Tab an.' });
            const all = h('button', { class: 'btn btn-warning', title: 'Alle passenden Gebäude hinzufügen', onclick: () => {
                const list = candidates(search);
                if (!list.length || (list.length >= ASK_FROM && !confirm(`Wirklich ${num(list.length)} Gebäude hinzufügen? Das Board kann dadurch langsam werden.`))) return;
                let y = Math.max(8, ...items.map(i => i.pos.y + i.pos.height + 1)), row = 0;
                list.forEach((b, i) => {
                    if (i && i % 6 === 0) { y += row + 1; row = 0; }
                    const height = startHeight(b.id), c = { building: b.id, x: (i % 6) * 16, y, width: 15, height };
                    row = Math.max(row, height);
                    board.columns.push(c);
                    addBuilding(c);
                });
                selection.refresh();
                layout();
                save();
            } }, icon('folder-plus'));
            const selHead = h('div', { class: 'panel-heading' }, h('b', null, 'Gebäude hinzufügen:'));
            selection = { refresh() { picked = null; pick.reset(); update(); } };
            addItem(board.buildingSelection, h('div', { class: 'building-selection panel-default' }, selHead, pick.el, plus, all), selHead, true);
            board.titles.forEach(addTitle);
            board.columns.forEach(addBuilding);
            layout();
            const watch = new ResizeObserver(() => { if (grid.isConnected) layout(); else watch.disconnect(); });
            watch.observe(el);
        }
        show(0);
    }

    // ======================================================================
    // TEIL 8: START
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
.lssdb .building-vehicle [data-fms] { cursor:default !important; }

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
.lssdb-status td .vehicle-btn { visibility:hidden; }
.lssdb-status td:hover .vehicle-btn, .lssdb-status td .vehicle-btn:focus-visible { visibility:visible; }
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

.lssdb .v-select { position:relative; }
.lssdb .vs__dropdown-toggle { display:flex; align-items:center; padding:0 0 4px; min-height:34px; border:1px solid rgba(60,60,60,.26); border-radius:4px; cursor:text; background:none; }
.lssdb .vs__selected-options { display:flex; flex:1; flex-wrap:wrap; min-width:0; padding:0 2px; }
.lssdb .vs__selected { display:flex; align-items:center; margin:4px 2px 0; padding:0 .25em; border-radius:4px; border:1px solid transparent; }
.lssdb .vs--multiple .vs__selected { background:#f0f0f0; border-color:rgba(60,60,60,.26); }
.lssdb .vs__deselect { background:none; border:0; margin-left:4px; padding:0; color:inherit; cursor:pointer; }
.lssdb .vs__search { flex:1; width:0; min-width:40px; margin:4px 0 0; padding:0 7px; border:0; outline:0; background:none; box-shadow:none; color:inherit; line-height:1.4; }
.lssdb .vs__open { padding:0 8px; opacity:.6; pointer-events:none; }
.lssdb .vs__dropdown-menu { display:none; position:absolute; top:calc(100% - 1px); left:0; z-index:1000; width:100%; min-width:160px; max-height:350px; margin:0; padding:5px 0; overflow-y:auto; list-style:none; background:#fff; border:1px solid rgba(60,60,60,.26); border-radius:0 0 4px 4px; box-shadow:0 3px 6px rgba(0,0,0,.15); }
.lssdb .vs__dropdown-option { padding:3px 20px; cursor:pointer; }
.lssdb .vs__dropdown-option:hover { background:#5897fb; color:#fff; }
.lssdb .vs__no-options { padding:3px 20px; text-align:center; }
.lssdb .vs-pagination { display:flex; }
.lssdb .vs-pagination .btn { width:50%; }
body.dark .lssdb .vs__dropdown-toggle { border-color:dimgrey; }
body.dark .lssdb .vs--multiple .vs__selected, body.dark .lssdb .vs__dropdown-menu { color:#fff; background-color:#505050; border-color:dimgrey; }
.lssdb-manage input[type=text] { color:#333; }
.lssdb-manage td:nth-child(2), .lssdb-manage td:nth-child(3) { width:35%; }

.lssdb-grid { position:relative; }
.lssdb-item { position:absolute; margin:0; box-sizing:border-box; }
.lssdb-drag { opacity:.75; z-index:5; user-select:none; }
.lssdb-size { position:absolute; touch-action:none; }
.lssdb-size-r { top:0; bottom:0; right:-5px; width:8px; cursor:ew-resize; }
.lssdb-size-b { left:0; right:0; bottom:-5px; height:8px; cursor:ns-resize; }
.lssdb-size-rb { right:-1em; bottom:-1em; width:1em; line-height:1; cursor:nwse-resize; }
.lssdb-item.panel { display:flex; flex-direction:column; }
.lssdb-item > .panel-heading, .board-title-item { cursor:move; touch-action:none; }
.lssdb-item.panel > .panel-heading { padding-right:4rem; position:relative; }
.lssdb-item.panel > .panel-heading .btn { position:absolute; right:1rem; top:10px; }
.lssdb-item.panel > .panel-body { flex:1; min-height:0; padding:10px; overflow:hidden auto; background:transparent; }
.lssdb .building-vehicle { display:flex; height:20px; margin-bottom:10px; }
.lssdb .building-vehicle > * { display:flex; align-items:center; justify-content:center; height:20px; margin:0; padding:.4em .6em .3em; border:1px solid; }
.lssdb .building-vehicle > span { border-radius:.25em 0 0 .25em; }
.lssdb .building-vehicle > a { flex:1; min-width:0; overflow:hidden; border-left:0; border-radius:0 .25em .25em 0; color:#4a4a4a; }
body.dark .lssdb .building-vehicle > span { border-color:#ddd; }
body.dark .lssdb .building-vehicle > a { color:inherit; }
.board-title-item { display:flex; align-items:center; justify-content:center; border:1px solid transparent; }
.board-title-item:hover { border-color:gray; }
.board-title-item .btn { position:absolute; right:1rem; }
.building-selection { display:flex; align-items:center; z-index:4; }
.building-selection .panel-heading { white-space:nowrap; padding:7px 10px; }
.building-selection .v-select { flex:1; min-width:0; margin-right:1rem; }
`;

    async function open() {
        if (modals.length) return;
        const content = h('div', { class: 'lssdb-wait' }, 'Gebäude und Fahrzeuge werden geladen…');
        const win = modal({ width: '96%', height: '96%', big: true, onclose: () => { onStatus = null; } }, h('h1', null, 'Dashboard'), content);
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
            { title: 'Leitstellenansicht', render: dispatchView },
        ], 0, () => { onStatus = null; });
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
