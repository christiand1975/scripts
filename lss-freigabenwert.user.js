// ==UserScript==
// @name         LSS Freigabenwert DEV
// @namespace    lss-freigabenwert
// @version      1.2.1.15
// @author       Gr1su
// @homepageURL  https://github.com/christiand1975/scripts
// @description  DEV-TESTVERSION. Zeigt neben der Sortierung der Einsatzliste, wie viel deine im Verband freigegebenen Einsätze, alle Einsätze mit deinen Fahrzeugen und alle eigenen Einsätze ungefähr wert sind (Durchschnitt laut „Mögliche Einsätze“).
// @match        https://www.leitstellenspiel.de/
// @match        https://leitstellenspiel.de/
// @match        https://polizei.leitstellenspiel.de/
// @run-at       document-idle
// @updateURL    https://raw.githubusercontent.com/christiand1975/scripts/dev-install/lss-freigabenwert.user.js
// @downloadURL  https://raw.githubusercontent.com/christiand1975/scripts/dev-install/lss-freigabenwert.user.js
// @grant        none
// ==/UserScript==

/*
 * HINWEIS ZUR ENTSTEHUNG
 *  Mit KI-Unterstützung erstellt (Claude von Anthropic). Kann Fehler enthalten.
 *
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
 *  - Abfragen ans Spiel: höchstens einmal in 24 Stunden die Liste der möglichen Einsätze (/einsaetze.json).
 */

(function () {
    'use strict';
    if (window.top !== window || location.pathname !== '/') return;
    // Gibt es auch als Modul der LSS Toolbox. Ist es dort an, bleibt dieses einzelne Script aus.
    const claims = window.__lssAktiv = window.__lssAktiv || {};
    if (claims['freigabenwert']) return;
    claims['freigabenwert'] = 'einzeln';

    // ★ ANPASSBAR: Texte vor den Werten.
    const LABEL = 'Freigegeben';
    const LABEL_MINE = 'Beteiligt';
    const LABEL_OWN = 'Eigene';
    const MAX_AGE = 24 * 36e5;           // so lange gelten die Durchschnittswerte, in Millisekunden
    const RETRY_MS = 10 * 60000;         // Pause nach einem Ladefehler
    const STORE = 'lss-freigabenwert.credits';
    const ENTRIES = '[id^="mission_list"] .missionSideBarEntry[id^="mission_"]';

    let credits = null;                  // Einsatzart -> durchschnittliche Credits (null = das Spiel nennt keinen Wert)
    let nextTry = 0, loading = false;

    async function load() {
        if (loading || Date.now() < nextTry) return;
        let saved = null;
        try { saved = JSON.parse(localStorage.getItem(STORE)); } catch (e) { /* Speicher gesperrt oder defekt */ }
        if (saved?.map) credits = saved.map;
        if (saved?.map && Date.now() - saved.t < MAX_AGE) { nextTry = saved.t + MAX_AGE; return; }
        loading = true;
        try {
            const res = await fetch('/einsaetze.json', { credentials: 'same-origin' });
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const map = {};
            Object.values(await res.json()).forEach(m => { map[m.id] = m.average_credits ?? null; });
            if (!Object.keys(map).length) throw new Error('Liste ist leer');
            credits = map;
            nextTry = Date.now() + MAX_AGE;
            try { localStorage.setItem(STORE, JSON.stringify({ t: Date.now(), map })); } catch (e) { /* voll: gilt bis zum Neuladen */ }
        } catch (e) {
            nextTry = Date.now() + RETRY_MS;
            console.warn('[Freigabenwert] Mögliche Einsätze nicht ladbar:', e);
        } finally { loading = false; }
    }

    // Durchschnittlicher Verdienst eines Eintrags. null = unbekannt
    const real = v => (v && v !== 'null' && v !== 'undefined' ? v : '');
    function valueOf(el) {
        const overlay = real(el.getAttribute('data-overlay-index')), extra = real(el.getAttribute('data-additive-overlays'));
        const key = real(el.getAttribute('mission_type_id')) + (overlay ? '-' + overlay : '') + (extra ? '/' + extra : '');
        if (credits && key in credits) return credits[key];
        // Nicht in der Liste (oder noch nicht geladen): Wert, den das Spiel zum Sortieren am Eintrag ablegt
        try {
            const c = JSON.parse(el.getAttribute('data-sortable-by')).average_credits;
            return c === null || c === undefined || !Number.isFinite(Number(c)) ? null : Number(c);
        } catch (e) { return null; }
    }

    function count() {
        const seen = new Set();
        const shared = { n: 0, sum: 0, unknown: 0 }, mine = { n: 0, sum: 0, unknown: 0 }, all = { n: 0, sum: 0, unknown: 0 };
        document.querySelectorAll(ENTRIES).forEach(el => {
            const id = (el.id.match(/^mission_(\d+)$/) || [])[1];
            if (!id || seen.has(id) || el.classList.contains('mission_deleted')) return;
            seen.add(id);
            const own = !el.closest('[id^="mission_list"]').id.includes('alliance');
            const isShared = own && document.getElementById('mission_panel_' + id)?.classList.contains('panel-success');
            const user = document.getElementById('mission_participant_' + id);
            const isMine = user && !user.classList.contains('hidden');
            if (!own && !isMine) return;
            const v = valueOf(el);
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
    function place() {
        const body = document.getElementById('missions-panel-body');
        const area = document.getElementById('missions_outer') || document.getElementById('missions') || body?.parentElement;
        if (!area) return false;
        const menus = [...area.querySelectorAll('select, .dropdown, .btn-group')]
            .filter(x => !body?.contains(x) && (x.matches('select') || x.querySelector('.dropdown-toggle, [data-toggle="dropdown"], .dropdown-menu')));
        const about = x => [x.id, x.className, x.title, x.getAttribute('aria-label'), x.textContent, x.innerHTML.match(/(?:id|class|title)="[^"]*sort[^"]*"/i)?.[0]].join(' ');
        const sort = menus.find(x => /sort/i.test(about(x))) || menus.find(x => /credits|verdienst|alter\b|älteste|neueste/i.test(about(x)));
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

    // Bei Änderungen der Liste neu rechnen, gebündelt und nur, solange der Tab sichtbar ist
    let timer = null, watched = null;
    const later = () => { if (!timer && !document.hidden) timer = setTimeout(() => { timer = null; draw(); }, 500); };
    const observer = new MutationObserver(later);
    function tick() {
        if (document.hidden) return;
        const body = document.getElementById('missions-panel-body') || document.getElementById('missions');
        if (body && body !== watched) {
            watched = body;
            observer.disconnect();
            observer.observe(body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'mission_type_id', 'data-overlay-index', 'data-additive-overlays'] });
        }
        place();                         // das Dropdown kann später dazukommen
        draw();
        load().then(draw);
    }
    tick();
    setInterval(tick, 5000);
    document.addEventListener('visibilitychange', tick);
})();
