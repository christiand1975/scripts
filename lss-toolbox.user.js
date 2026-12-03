// ==UserScript==
// @name         LSS Toolbox
// @namespace    lss-toolbox
// @version      2.3.9.0
// @description  Bündelt mehrere Leitstellenspiel-Helfer als einzeln schaltbare Module (Fahrzeug-Abgleich, Ausbildungscheck, Personal-Übersicht, MissionShare, Massenausbau, Lehrgangszuweiser, Anwerbungen nicht Premium, Personalzuweiser, Personalbeschaffer, Ausbildungs-Mausschoner, Zentrale Einstellungen)
// @match        https://www.leitstellenspiel.de/*
// @run-at       document-idle
// @updateURL    https://raw.githubusercontent.com/christiand1975/scripts/main/lss-toolbox.user.js
// @downloadURL  https://raw.githubusercontent.com/christiand1975/scripts/main/lss-toolbox.user.js
// @require      https://update.greasyfork.org/scripts/516844/API-Speicher.user.js
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // ======================================================================
    // KONFIGURATION – hier deine Werte eintragen
    // ======================================================================
    const VERSION = '2.3.9.0';      // muss zur @version im Header passen
    const CONFIG = {
        // Adresse der veröffentlichten .user.js, z. B.
        // 'https://raw.githubusercontent.com/DEINNAME/lss-toolbox/main/lss-toolbox.user.js'
        // Gesetzt: Toolbox meldet im Panel, wenn dort eine neuere @version liegt. '' = aus.
        updateUrl: 'https://raw.githubusercontent.com/christiand1975/scripts/main/lss-toolbox.user.js',
    };

    // ======================================================================
    // KERN: Registry, Einstellungen, Kontext pro Modul, Steuer-UI
    // ======================================================================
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

    function startModule(mod) {
        if (running.has(mod.id)) return;
        try { if (mod.match && !mod.match(location)) return; }
        catch (e) { console.error('[LSS-Toolbox] match-Fehler in', mod.id, e); return; }

        const { ctx, cleanups } = createContext(mod);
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
    const menuLabel = () => (updateRemote ? '🛠 Toolbox ⬆' : '🛠 Toolbox');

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

    function buildUI() {
        const style = document.createElement('style');
        style.textContent = `
            #lsstb-overlay { position:fixed; top:0; right:0; bottom:0; left:0; z-index:99999;
                background:rgba(0,0,0,.5); display:none; align-items:center; justify-content:center; }
            #lsstb-overlay.open { display:flex; }
            #lsstb-panel { background:#222; color:#eee; border:1px solid #555; border-radius:6px;
                padding:12px 16px; width:360px; max-width:92vw; max-height:80vh; overflow:auto;
                font:13px sans-serif; }
            #lsstb-panel .lsstb-head { display:flex; align-items:center; justify-content:space-between; margin-bottom:8px; }
            #lsstb-panel h4 { margin:0; font-size:14px; color:#eee; }
            #lsstb-panel .lsstb-x { background:none; border:none; color:#aaa; font-size:20px; line-height:1; cursor:pointer; padding:0 4px; }
            #lsstb-panel .lsstb-x:hover { color:#fff; }
            #lsstb-panel label { display:block; padding:5px 0; cursor:pointer; font-weight:normal; margin:0; }
            #lsstb-panel small { color:#999; display:block; margin-left:22px; line-height:1.3; }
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
        title.textContent = 'LSS Toolbox – Module';
        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'lsstb-x';
        closeBtn.textContent = '×';
        closeBtn.title = 'Schließen';
        head.append(title, closeBtn);
        panel.append(head);

        modules.forEach(mod => {
            const label = document.createElement('label');
            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.checked = isEnabled(mod);
            cb.addEventListener('change', () => {
                store.set('enabled.' + mod.id, cb.checked);
                cb.checked ? startModule(mod) : stopModule(mod);
            });
            label.append(cb, ' ', mod.name || mod.id);
            const info = [mod.description, mod.where ? 'Aktiv auf: ' + mod.where : ''].filter(Boolean).join(' · ');
            if (info) {
                const s = document.createElement('small');
                s.textContent = info;
                label.append(s);
            }
            panel.append(label);
        });

        const foot = document.createElement('div');
        foot.className = 'lsstb-foot';
        foot.textContent = 'Änderungen wirken sofort, auch in offenen Einsatzfenstern.';
        const ver = document.createElement('div');
        ver.id = 'lsstb-ver';
        ver.className = 'lsstb-foot';
        ver.style.cssText = 'border-top:none;margin-top:0;padding-top:0;';
        ver.textContent = 'v' + VERSION;
        panel.append(foot, ver);

        overlay.append(panel);
        document.body.append(overlay);

        const open = () => overlay.classList.add('open');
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
    register({
        id: 'fahrzeug-abgleich',
        name: 'Fahrzeug-Abgleich',
        description: 'Zeigt pro Anforderung: fehlt / Anfahrt / vor Ort / gewählt.',
        where: 'Einsatzfenster',
        match: loc => loc.pathname.startsWith('/missions/'),

        init(ctx) {
    let alive = true;

    // ---------- Einstellungen ----------
    const SOURCE_ID = 'missing_text';
    const BOX_ID = 'lss-abgleich';
    const LANG = 'de_DE';          // Sprache der Typnamen (LSSM-API)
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
        { req: /wasserwerfer/i,      veh: /^(WaWe|Wasserwerfer)/i },
        { req: /löschfahrzeug|loeschfahrzeug|\blf\b|hlf/i, veh: /^(LF|HLF|TLF|TSF|KLF|MLF|StLF)/i },
    ];

    // <pure>
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
    const splitItems = t => t.split(/,(?![^(]*\))/).map(s => s.trim()).filter(Boolean);
    const fold = s => s.toLowerCase().replace(/ä/g,'a').replace(/ö/g,'o').replace(/ü/g,'u').replace(/ß/g,'ss')
        .replace(/[^a-z0-9]+/g, ' ').trim();

    function parseRequired(text) {
        text = text.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
        text = text.split(/Fehlendes Personal/i)[0];               // Personal-Teil abschneiden
        const colon = text.indexOf(':');
        const list = (colon > -1 ? text.slice(colon + 1) : text).replace(/\.\s*$/, '');
        return splitItems(list).map(item => {
            const m = item.match(/^(\d+)\s*x?\s+(.+)$/i);
            return m ? { missing: +m[1], name: m[2].trim() } : { missing: 1, name: item };
        });
    }

    // Wie gut passt ein Fahrzeugtyp zu einer Anforderung? 3 = exakt, 2 = Regel, 1 = Namensähnlichkeit, 0 = nein
    function scoreAlt(req, veh) {
        const a = fold(req), b = fold(veh);
        if (!a || !b) return 0;
        if (a === b) return 3;
        for (const r of RULES) if (r.req.test(req)) return r.veh.test(veh) ? 2 : 0;
        if (b.startsWith(a + ' ')) return 1;                                              // "wasserwerfer" ~ "wasserwerfer 10000"
        if (a.startsWith(b) && /^(e|er|en|n|s)$/.test(a.slice(b.length))) return 1;       // Plural: Polizeipferde ~ Polizeipferd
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

    // Jedes Fahrzeug genau einer Anforderung zuordnen (beste Übereinstimmung), danach Ersatz-Regeln anwenden
    function assign(rows, vehicles) {
        const extra = [];
        rows.forEach(r => { r.list = []; });
        vehicles.forEach(v => {
            const multi = MULTI.find(m => m.veh.test(v.name));
            if (multi) {                                   // zählt in allen passenden Zeilen
                let any = false;
                rows.forEach(r => {
                    if (multi.covers.some(rx => rx.test(r.name)) || score(r.name, v.name) > 0) { r.list.push(v); any = true; }
                });
                if (!any) extra.push(v);
                return;
            }
            let best = -1, bs = 0;
            rows.forEach((r, i) => { const sc = score(r.name, v.name); if (sc > bs) { bs = sc; best = i; } });
            if (best > -1) rows[best].list.push(v); else extra.push(v);
        });

        // Bereits eingetroffene Fahrzeuge zieht das Spiel selbst ab, nur Anfahrt/Auswahl zählt hier
        const counted = r => r.list.filter(v => v.state !== 'atSite').length;
        SUBSTITUTES.forEach(sub => {
            rows.forEach(target => {
                if (!sub.covers.test(target.name)) return;
                let need = Math.max(0, target.missing - counted(target));
                const move = (from, v) => { from.splice(from.indexOf(v), 1); target.list.push(v); need--; };

                // 1) Fahrzeuge ohne eigene Anforderung
                extra.filter(v => v.state !== 'atSite' && sub.veh.test(v.name)).forEach(v => { if (need > 0) move(extra, v); });

                // 2) Überschuss aus anderen Zeilen (über deren eigenen Bedarf hinaus)
                rows.forEach(o => {
                    if (o === target || need <= 0) return;
                    let spare = counted(o) - o.missing;
                    o.list.filter(v => v.state !== 'atSite' && sub.veh.test(v.name)).forEach(v => {
                        if (spare > 0 && need > 0) { move(o.list, v); spare--; }
                    });
                });
            });
        });

        // Zähler aus den zugeordneten Fahrzeugen bilden
        rows.forEach(r => {
            r.driving = r.list.filter(v => v.state === 'driving').length;
            r.atSite  = r.list.filter(v => v.state === 'atSite').length;
            r.sel     = r.list.filter(v => v.state === 'sel').length;
        });
        return extra;
    }
    // </pure>

    // ---------- Daten (alles aus dem HTML, keine API nötig) ----------
    const missionId = (location.pathname.match(/\/missions\/(\d+)/) || [])[1];

    const looksLikeType = t => !!t && !/^[\d.,:\s]+\s*(km|m|min|h)?$/i.test(t);

    // Das Spiel zeigt den Typ in Klammern hinter dem Namen: "LAPD 107 - FuStW/8 (FuStW)"
    function typeFromRow(tr) {
        if (!tr) return null;
        const smalls = [...tr.querySelectorAll('small')]
            .filter(s => !s.querySelector('a, button') && /^\(.+\)$/.test(s.textContent.trim()));
        if (smalls.length) return smalls[0].textContent.trim().replace(/^\(|\)$/g, '').trim();
        const td = tr.querySelector('td');
        if (!td) return null;
        const c = td.cloneNode(true);
        c.querySelectorAll('.btn-group, .visible-xs, .hidden-xs, a.btn, button').forEach(e => e.remove());
        const m = c.textContent.replace(/\s+/g, ' ').trim().match(/\(([^()]+)\)\s*$/);
        return m ? m[1].trim() : null;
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

    function domSent() {
        const state = new Map();   // id -> {state, name}
        document.querySelectorAll('a[href^="/vehicles/"]').forEach(a => {
            if (a.closest('#' + BOX_ID)) return;
            const m = a.getAttribute('href').match(/^\/vehicles\/(\d+)$/);
            if (!m || state.has(m[1])) return;
            const st = classify(a);
            if (st) state.set(m[1], { state: st, name: typeFromRow(a.closest('tr')) || '?' });
        });
        return state;
    }

    // Typ-Nummer -> Name (LSSM-API, 24 h im localStorage gecacht)
    const typeNames = new Map();
    let typeNamesTry = 0;
    async function loadTypeNames() {
        if (typeNames.size || Date.now() - typeNamesTry < 60000) return;
        typeNamesTry = Date.now();
        const KEY = 'lssAbgleichTypes';
        try {
            const c = JSON.parse(localStorage.getItem(KEY) || 'null');
            if (c && c.data && Date.now() - c.t < 864e5) {
                Object.entries(c.data).forEach(([id, n]) => typeNames.set(id, n));
                if (typeNames.size) return;
            }
        } catch (e) { /* ignorieren */ }
        try {
            const res = await Promise.race([
                fetch('https://api.lss-manager.de/' + LANG + '/vehicles'),
                new Promise((_, rej) => setTimeout(() => rej(new Error('Timeout')), 6000)),
            ]);
            const data = await res.json();
            const flat = {};
            Object.entries(data).forEach(([id, v]) => { if (v && v.caption) flat[id] = v.caption; });
            Object.entries(flat).forEach(([id, n]) => typeNames.set(id, n));
            try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), data: flat })); } catch (e) { /* ignorieren */ }
        } catch (e) {
            console.warn('[LSS-Abgleich] Typnamen nicht ladbar:', e);
        }
    }

    // Angehakte, noch nicht alarmierte Fahrzeuge
    function selectedVehicles() {
        return [...document.querySelectorAll('input.vehicle_checkbox:checked, input[type="checkbox"][name="vehicle_ids[]"]:checked')]
            .map(cb => {
                const tid = cb.getAttribute('vehicle_type_id');
                const t = (tid && typeNames.get(tid)) || cb.getAttribute('vehicle_type') ||
                    cb.getAttribute('vehicle_type_caption') || typeFromRow(cb.closest('tr'));
                return { id: String(cb.value || ''), state: 'sel', name: looksLikeType(t) ? t : '?' };
            });
    }

    function readRequired(source) {
        const block = source.querySelector('[data-requirement-type="vehicles"]');
        return parseRequired((block || source).textContent);
    }

    function collectVehicles() {
        const out = [];
        domSent().forEach((v, id) => out.push({ id, state: v.state, name: v.name }));
        return out.concat(selectedVehicles());
    }

    // ---------- Rendering ----------
    let rendering = false, again = false;   // (früher "running" – überdeckte die Toolbox-Map)
    let timer = null;

    async function render() {
        if (!alive) return;
        if (rendering) { again = true; return; }
        rendering = true;
        try {
            const source = document.getElementById(SOURCE_ID);
            if (!source) return;
            let box = document.getElementById(BOX_ID);
            if (!box) {
                box = document.createElement('div');
                box.id = BOX_ID;
                source.insertAdjacentElement('afterend', box);
            }

            const required = readRequired(source);
            const hadNames = typeNames.size;
            loadTypeNames().then(() => { if (!hadNames && typeNames.size) schedule(); });   // nicht darauf warten
            const vehicles = collectVehicles();

            // Anforderungen merken: erfüllte verschwinden aus dem Spieltext, sollen hier aber stehen bleiben (Fehlt 0)
            const KEY = 'lssAbgleichReq_' + missionId;
            let seen = [];
            try { seen = JSON.parse(sessionStorage.getItem(KEY) || '[]'); } catch (e) { /* ignorieren */ }
            required.forEach(r => { if (!seen.includes(r.name)) seen.push(r.name); });
            try { sessionStorage.setItem(KEY, JSON.stringify(seen)); } catch (e) { /* ignorieren */ }
            const rows = seen.map(n => {
                const r = required.find(x => x.name === n);
                return { name: n, missing: r ? r.missing : 0, driving: 0, atSite: 0, sel: 0 };
            });
            assign(rows, vehicles);
            const count = st => vehicles.filter(v => v.state === st).length;
            const totalMissing = rows.reduce((s, r) => s + r.missing, 0);

            // Zwei Spalten nebeneinander (bei wenigen Zeilen oder schmalem Fenster eine)
            const split = rows.length >= 4 ? Math.ceil(rows.length / 2) : rows.length;
            const unnamed = vehicles.filter(v => v.state === 'sel' && v.name === '?').length;
            const ticked = document.querySelectorAll('input[type="checkbox"]:checked').length;
            const warn = unnamed
                ? `⚠ ${unnamed} angehakte Fahrzeuge ohne Typnamen (Namensliste von api.lss-manager.de nicht geladen)`
                : (ticked && !count('sel') ? `⚠ ${ticked} Haken gesetzt, aber keine Fahrzeug-Checkbox erkannt` : '');
            // Wie im LSSM: "Fehlt" = Spieltext (Eingetroffene sind dort schon abgezogen, Anfahrende nicht).
            // Rest = Fehlt - Anfahrt - Gewählt
            const restOf = r => Math.max(0, r.missing - r.driving - r.sel);
            const uniq = new Set();
            rows.forEach(r => r.list.forEach(v => uniq.add(v)));          // ein HLF in LF- und RW-Zeile zählt in der Summe einmal
            const sum = st => [...uniq].filter(v => v.state === st).length;
            const restTotal = rows.reduce((t, r) => t + restOf(r), 0);
            const tableHtml = list => `
                <table>
                    <thead><tr><th>Fahrzeug</th><th class="n">Fehlt</th><th class="n">Anfahrt</th><th class="n">Vor Ort</th><th class="n">Gewählt</th><th class="n">Rest</th></tr></thead>
                    <tbody>
                        ${list.map(r => `<tr>
                            <td>${esc(r.name)}</td>
                            <td class="n miss">${r.missing}</td>
                            <td class="n">${r.driving}</td>
                            <td class="n">${r.atSite}</td>
                            <td class="n ${r.sel ? 'selmark' : ''}">${r.sel}</td>
                            <td class="n ${restOf(r) ? 'miss' : 'ok'}">${restOf(r)}</td>
                        </tr>`).join('')}
                    </tbody>
                </table>`;

            box.innerHTML = `
                <style>
                    #${BOX_ID} .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 0 16px; align-items: start; }
                    @media (max-width: 900px) { #${BOX_ID} .cols { grid-template-columns: 1fr; } }
                    #${BOX_ID} table { width: 100%; margin: 8px 0 0; }
                    #${BOX_ID} th, #${BOX_ID} td { padding: 3px 8px; }
                    #${BOX_ID} th { border-bottom: 2px solid #888; text-align: left; }
                    #${BOX_ID} td.n, #${BOX_ID} th.n { text-align: center; width: 58px; white-space: nowrap; }
                    #${BOX_ID} tbody tr:nth-child(odd) { background: rgba(128,128,128,.15); }
                    #${BOX_ID} .miss { color: #d9534f; font-weight: bold; }
                    #${BOX_ID} .ok { color: #5cb85c; font-weight: bold; }
                    #${BOX_ID} .selmark { color: #f0ad4e; font-weight: bold; }
                    #${BOX_ID} .warn { color: #f0ad4e; font-size: 12px; margin: 2px 0 6px; }
                    #${BOX_ID} .ver { color: #888; font-size: 10px; text-align: right; }
                    #${BOX_ID} .sum { margin: 6px 0 8px; padding: 4px 8px; border-top: 2px solid #888; font-weight: bold; }
                </style>
                ${rows.length && !required.length ? '<div class="ok">Nichts fehlt mehr.</div>' : ''}
                ${rows.length ? `
                <div class="cols">
                    <div>${tableHtml(rows.slice(0, split))}</div>
                    ${split < rows.length ? `<div>${tableHtml(rows.slice(split))}</div>` : ''}
                </div>
                <div class="sum">Summe: <span class="miss">${totalMissing} fehlen</span> · ${sum('driving')} Anfahrt · ${sum('atSite')} vor Ort · ${sum('sel')} gewählt · <span class="${restTotal ? 'miss' : 'ok'}">Rest ${restTotal}</span></div>`
                : `<div class="ok">Nichts fehlt mehr.</div>`}
                ${warn ? `<div class="warn">${esc(warn)}</div>` : ''}
            `;
            if (HIDE_ORIGINAL) source.style.display = 'none';
        } catch (e) {
            console.error('[LSS-Abgleich] Fehler beim Aufbau', e);
        } finally {
            rendering = false;
            if (again) { again = false; schedule(); }
        }
    }

    // ---------- Auslöser ----------
    // Kein MutationObserver: Spiel und LSSM ändern das DOM ständig, ein verzögerter Neuaufbau käme nie dran.
    // Stattdessen alle 500 ms eine Kennung (Haken + Anforderungstext + Fahrzeuglinks) vergleichen.
    function signature() {
        const src = document.getElementById(SOURCE_ID);
        return [
            document.querySelectorAll('input[type="checkbox"]:checked').length,
            src ? src.textContent : '',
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

    let lastSig = signature();
    ctx.interval(() => {
        const sig = signature();
        if (sig !== lastSig) { lastSig = sig; render(); }
    }, 500);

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

    // ── Fehlende LSSM-Schooling-Einträge ──────────────────────────────
    // Manche FZG haben in LSSM schooling:null obwohl sie Ausbildung brauchen
    // Format: vehicle_type → { eduName (LSS-Personalname), min }
    const MISSING_SCHOOLING = {
        41:  { eduName: 'FGr E',                          min: 1 }, // MzGW (FGr N) = Fachgruppe Notversorgung/Elektroversorgung
        122: { eduName: 'FGr E',                          min: 1 }, // LKW 7 Lbw (FGr E)
        123: { eduName: 'Fachgruppe Wasserschaden/Pumpen',min: 1 }, // LKW 7 Lbw (FGr WP)
        65:  { eduName: 'Fachgruppe Wassergefahren',      min: 1 }, // LKW 7 Lkr 19 tm
        93:  { eduName: 'Rettungshundeführer (THW)',       min: 1 }, // MTW-O (Fachgruppe Ortung)
        124: { eduName: 'GW-Wasserrettung',                 min: 1 }, // MTW-OV (individuelle Belegung Grisu)
    };

    // ── Ausbildungsname-Mapping ───────────────────────────────────────
    // LSSM-Name → LSS-Personalname (aus schooling_personal_select)
    const EDU_MAP = {
        // Feuerwehr
        'GW-Messtechnik Lehrgang':          'GW-Messtechnik',
        'Höhenrettung Lehrgang':            'GW-Höhenrettung',
        'Wechsellader Lehrgang':            'Wechsellader',
        'GW-Taucher Lehrgang':              'GW-Taucher',
        'GW-Wasserrettung Lehrgang':        'GW-Wasserrettung',
        'Flugfeldlöschfahrzeug-Ausbildung': 'Flugfeldlöschfahrzeug',
        'Rettungstreppen-Ausbildung':       'Rettungstreppen',
        'Werkfeuerwehr-Ausbildung':         'Werkfeuerwehr',
        'Feuerwehr-Verpflegungseinheit':    'Feuerwehr-Verpflegungseinheit',
        'NEA200 Fortbildung':               'NEA200',
        'Bahnrettung':                      'Bahnrettung',
        // Rettungsdienst
        'Notarzt-Ausbildung':               'Notarzt',
        'LNA-Ausbildung':                   'LNA (Leitender Notarzt)',
        'OrgL-Ausbildung':                  'OrgL',
        'SEG - Einsatzleitung':             'Einsatzleitung (SEG)',
        'SEG - GW-San':                     'GW-San',
        'Betreuungsdienst':                 'Betreuungshelfer',
        // (doppelter Key im Original – der spätere Eintrag gewinnt, daher nur dieser)
        'Rettungshundeführer':              'Rettungshundeführer (SEG)',
        'Höhenretter':                      'Höhenretter',
        'Einsatzleiter Bergrettung':        'Einsatzleiter Bergrettung',
        'Drohnenoperator':                  'Drohnenoperator',
        'Verpflegungshelfer':               'Verpflegungshelfer',
        'Windenoperator':                   'Windenoperator (RD)',
        'Intensivpflege':                   'Intensivpflege',
        // Polizei
        'Zugführer (leBefKw)':              'Zugführer (Pol)',
        'Hundertschaftsführer (FüKw)':      'Hundertschaftsführer',
        'Polizeihubschrauber':              'Polizeihubschrauber',
        'Hundeführer (Schutzhund)':         'Hundeführer',
        'Motorradstaffel':                  'Motorradstaffel',
        'Brandbekämpfung':                  'Brandbekämpfung (Pol)',
        'Kriminalpolizei':                  'Kriminalpolizei',
        'Dienstgruppenleitung':             'Dienstgruppenleitung',
        'Reiterstaffel':                    'Reiterstaffel',
        'SEK':                              'SEK',
        'MEK':                              'MEK',
        'Wasserwerfer':                     'Wasserwerfer',
        'Lautsprecheroperator':             'Lautsprecheroperator',
        // THW (LSS nutzt Abkürzungen!)
        'Zugtrupp':                                 'Zugtrupp',
        'Fachgruppe Räumen':                        'Fachgruppe Räumen',
        'Fachgruppe Wassergefahren':                'Fachgruppe Wassergefahren',
        'Fachgruppe Bergungstaucher':               'Fachgruppe Bergungstaucher',
        'Fachgruppe Rettungshundeführer':           'Rettungshundeführer (THW)',
        'Fachgruppe Wasserschaden/Pumpen':          'Fachgruppe Wasserschaden/Pumpen',
        'Fachgruppe Schwere Bergung':               'FGr SB',
        'Fachgruppe Elektroversorgung':             'FGr E',
        'Trupp Unbemannte Luftfahrtsysteme':        'Tr UL',
        'Fachzug Führung und Kommunikation':        'Fachzug Führung und Kommunikation',
        // Seenotrettung
        'Seenotretter':                             'Seenotretter',
        'Hubschrauberpilot (Seenotrettung)':        'Hubschrauberpilot (Seenotrettung)',
        'Wasserrettungsausbildung für Notfallsanitäter': 'Wasserrettungsausbildung Notfallsanitäter',
        // Neu/Sonstige
        'Technik und Sicherheit':                   'Technik und Sicherheit',
        'Logistik-Verpflegung':                     'Logistik-Verpflegung',
    };

    function bereinige(name) {
        return name.toLowerCase()
            .replace(/lehrgang/g, '').replace(/ausbildung/g, '')
            .replace(/fortbildung/g, '').replace(/^gw-/, '')
            .replace(/[-_]/g, ' ').replace(/  +/g, ' ').trim();
    }

    function matchEduName(lssmName, personalName) {
        // 1. Statisches Mapping
        const mapped = EDU_MAP[lssmName];
        if (mapped && mapped.toLowerCase() === personalName.toLowerCase()) return true;
        // 2. Exakter Match
        const a = lssmName.toLowerCase().trim();
        const b = personalName.toLowerCase().trim();
        if (a === b) return true;
        // 3. Einer enthält den anderen
        if (a.includes(b) || b.includes(a)) return true;
        // 4. Bereinigter Match
        const ac = bereinige(lssmName);
        const bc = bereinige(personalName);
        if (ac === bc || ac.includes(bc) || bc.includes(ac)) return true;
        return false;
    }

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
        fetch(`/api/buildings/${buildingId}`)
            .then(r => r.ok ? r.json() : {})
            .catch(() => ({})),

        // 2. Personal + Ausbildungen (via schooling_personal_select HTML)
        fetch(`/buildings/${buildingId}/schooling_personal_select`)
            .then(r => r.ok ? r.text() : '')
            .catch(() => ''),

        // 3. Vorhandene Fahrzeuge der Wache
        fetch(`/api/buildings/${buildingId}/vehicles`)
            .then(r => r.ok ? r.json() : [])
            .catch(() => []),

        // 4. LSSM Fahrzeugtypen (Ausbildungs-Mapping)
        fetch('https://api.lss-manager.de/de_DE/vehicles')
            .then(r => r.ok ? r.json() : {})
            .catch(() => ({})),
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
        const gebunden = {}; // eduName → Anzahl gebunden
        const nurEigene = vorhandeneFzg.filter(v => v.building_id === parseInt(buildingId));

        nurEigene.forEach(fzg => {
            const typ = lssmVehicles[fzg.vehicle_type];
            const zugewiesen = (fzg.assigned_personnel_count != null && fzg.assigned_personnel_count > 0)
                ? fzg.assigned_personnel_count
                : 0;
            if (zugewiesen === 0) return;

            // LSSM hat schooling-Daten
            if (typ && typ.schooling) {
                Object.values(typ.schooling).forEach(lehrgaenge => {
                    Object.keys(lehrgaenge).forEach(lssmEduName => {
                        const personalName = findePersonalName(lssmEduName, ausgebildetGesamt);
                        const key = personalName || lssmEduName;
                        const verfuegbareFuerKey = ausgebildetGesamt[key] || 0;
                        const abzug = Math.min(zugewiesen, verfuegbareFuerKey);
                        gebunden[key] = (gebunden[key] || 0) + abzug;
                    });
                });
            }

            // Fehlende LSSM-Einträge aus eigener Map ergänzen
            const missing = MISSING_SCHOOLING[fzg.vehicle_type];
            if (missing) {
                const key = missing.eduName;
                const verfuegbareFuerKey = ausgebildetGesamt[key] || 0;
                const abzug = Math.min(zugewiesen, verfuegbareFuerKey);
                gebunden[key] = (gebunden[key] || 0) + abzug;
            }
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
                return `<div class="lss-edu-badge" title="${tooltip}">
                    <span class="lss-edu-count">${frei}</span>
                    <span>${name}</span>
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

        // Tab-Wechsel beobachten (alten Observer ersetzen, damit sich keine ansammeln)
        if (observer) observer.disconnect();
        observer = new MutationObserver(() => markiereFahrzeuge(lssmVehicles, verfuegbar));
        const tabContent = document.querySelector('.tab-content') || document.querySelector('#vehicle-buy-tabs');
        if (tabContent) observer.observe(tabContent, { childList: true, subtree: true });
    })
    .catch(err => {
        if (!alive) return;
        document.getElementById('lss-edu-grid').innerHTML =
            `<span class="lss-error">❌ Fehler: ${err.message || err}</span>`;
        console.error('[LSS Ausbildungscheck]', err);
    });
    } // end ladeDaten

    ladeDaten();

    // ── Fahrzeuge auf der Kaufseite markieren ──────────────────────────
    function markiereFahrzeuge(lssmVehicles, verfuegbar) {
        // FZG-Kauflinks: <a href="...?type=XX"> oder data-vehicle-type
        document.querySelectorAll('a[href*="vehicle_type="], a[href*="type="]').forEach(link => {
            if (link.dataset.lssChecked) return; // nicht doppelt markieren
            link.dataset.lssChecked = '1';

            const urlMatch = link.href.match(/[?&](?:vehicle_)?type=(\d+)/);
            if (!urlMatch) return;
            const typeId = urlMatch[1];
            const typ = lssmVehicles[typeId];
            if (!typ) return;

            const badge = document.createElement('span');
            badge.className = 'lss-fzg-badge';

            if (!typ.schooling) {
                // Kein Lehrgang nötig – gar kein Badge
                return;
            } else {
                const minPersonal = typ.staff?.min || 1;
                const teile = [];
                let zuWenig = false;

                Object.values(typ.schooling).forEach(lehrgaenge => {
                    Object.keys(lehrgaenge).forEach(lssmEduName => {
                        // Fuzzy-Match für Anzeige
                        const personalName = Object.keys(verfuegbar).find(k => matchEduName(lssmEduName, k));
                        const anzeigeNamen = personalName || lssmEduName;
                        const frei = verfuegbar[anzeigeNamen] ?? 0;
                        teile.push(`${anzeigeNamen}: ${frei}/${minPersonal}`);
                        if (frei < minPersonal) zuWenig = true;
                    });
                });

                badge.textContent = teile.join(' · ');
                badge.title = teile.join('\n') + '\n(verfügbar/benötigt)';
                if (zuWenig) badge.classList.add('lss-fzg-warn');
            }

            link.appendChild(badge);
        });
    }
        },
    });

    // ======================================================================
    // MODUL 3: Personal-Übersicht (Tab in der Leitstelle)
    // ======================================================================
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

  function fetchJSON(url) {
    return fetch(url, { credentials: 'same-origin' }).then(r => {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }

  function fetchDoc(url) {
    return fetch(url, { credentials: 'same-origin' })
      .then(r => {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.text();
      })
      .then(t => new DOMParser().parseFromString(t, 'text/html'));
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
      if (!loaded) { loaded = true; loadData(panel); }
    });
    return true;
  }

  // ─── Personal-Seite parsen ────────────────────────────────────────────

  function parsePersonalsDoc(doc) {
    const rows = [...doc.querySelectorAll('#personal_table tbody tr')];
    return rows.map(tr => {
      const tds = tr.querySelectorAll('td');
      const name      = tds[1] ? tds[1].textContent.trim() : '';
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

      const edu = p.education || '';
      if (edu) {
        stats.byEducation[edu] = (stats.byEducation[edu] || 0) + 1;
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
      const allBuildings = await fetchJSON('/api/buildings');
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
      panel.innerHTML = `<p class="grisu-error">Fehler: ${e.message || e}</p>`;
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
        tr.addEventListener('click', () => {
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
    // ======================================================================
    register({
        id: 'missionshare',
        name: 'MissionShare',
        description: 'Einsätze mit Credit-/Zeit-Filter und Nachricht in der Allianz teilen.',
        where: 'Hauptseite (Einsatzliste)',
        match: loc => loc.pathname === '/' && window.top === window,

        init(ctx) {
    const $ = window.jQuery;
    if (!$) { ctx.error('jQuery nicht gefunden – Modul nicht gestartet.'); return; }

    const NS = '.lsstbMissionShare';   // Namensraum, damit alle Handler beim Ausschalten sauber entfernt werden

    // Einsatznamen filtern – nur Einsätze mit diesen Namen teilen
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
                    <tr title="Eins&auml;tze nach Uhrzeit filtern (Haken setzen, um den Filter zu aktivieren)">
                        <td>
                            <strong>
                                Uhrzeit:
                            </strong>
                        </td>
                        <td style="text-align: center;">
                            <input type="checkbox" id="shMiTimeEnabled" title="Zeitfilter aktiv">
                        </td>
                        <td>
                            <select id="shMiTimeDirection" class="form-control" style="width:100px; height:30px; text-align:center; display:inline-block;">
                                <option value="before">Vor</option>
                                <option value="after">Nach</option>
                            </select>
                            <input type="time" id="shMiTime" class="form-control" value="04:00" style="width:auto; display:inline-block;">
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
    `);

    $(".mission-participation-filters").prepend(`<a href="#"
        class="btn btn-xs btn-default"
        id="shMiOpenModal"
        data-toggle="modal"
        data-target="#shMiModal">
        <span class="glyphicon glyphicon-forward"></span>&nbsp;
    </a>`);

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

    (async function () {
        // migrate old settings
        if (localStorage.shMiSettings && !localStorage.shMiSettingsV2) {
            localStorage.setItem("shMiSettingsV2", JSON.stringify({ credits: JSON.parse(localStorage.shMiSettings).credits, messages: [{ c: true, m: JSON.parse(localStorage.shMiSettings).message}]}));
            localStorage.removeItem('shMiSettings');
        }
        // initialize local storage
        if (!localStorage.shMiSettingsV2) localStorage.setItem("shMiSettingsV2", JSON.stringify({ credits: 0, messages: [{ c: true, m: '' }], time: "04:00", timeDirection: "before", timeEnabled: false }));

        const data = JSON.parse(localStorage.shMiSettingsV2);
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
        $("#shMiTimeEnabled").prop('checked', !!data.timeEnabled);   // alte Einstellungen: Zeitfilter aus
        $("#shMiTime").val(data.time || "04:00");
        $("#shMiTimeDirection").val(data.timeDirection || "before");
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

    $("body").on("change" + NS, "#shMiTime, #shMiTimeDirection, #shMiTimeEnabled", function () {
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
        this.setAttribute('disabled', 'disabled');
        missions = await updateShareableMissions();
        $("#shMiPrgsInitialize").attr("aria-valuemax", missions.length).css({ "width": 0 + "%" }).text(0 + " / " + missions.length.toLocaleString());
        $("#shMiPrgsShare").attr("aria-valuemax", missions.length).css({ "width": 0 + "%" }).text(0 + " / " + missions.length.toLocaleString());
        $("#shMiPrgsMessage").attr("aria-valuemax", missions.length).css({ "width": 0 + "%" }).text(0 + " / " + missions.length.toLocaleString());
        await shareMissions(missions);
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

        localStorage.setItem("shMiSettingsV2", JSON.stringify({
            lowEnabled: $("#shMiLowEnabled").prop('checked'),
            low: $("#shMiLow").val(),
            highEnabled: $("#shMiHighEnabled").prop('checked'),
            high: $("#shMiHigh").val(),
            messages: dataArray,
            timeEnabled: $("#shMiTimeEnabled").prop('checked'),
            time: $("#shMiTime").val(),
            timeDirection: $("#shMiTimeDirection").val()
        }));
    }

    // Mission selection
    async function updateShareableMissions() {
        // Zeitfilter wird über die Checkbox im Dialog gesteuert
        const filterByTime = $('#shMiTimeEnabled').prop('checked');

        return Array.from($('#mission_list div.panel-default:not(.panel-success,.mission_panel_green)').parent()).filter(el => {
            const raw = $(el).attr("data-sortable-by");
            if (!raw) return false;
            let parsed;
            try {
                parsed = JSON.parse(raw);
            } catch (e) {
                try {
                    parsed = JSON.parse(raw.replace(/&quot;/g, '"'));
                } catch {
                    return false;
                }
            }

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

            // Zeit-Filter
            let timeOk = true;
            if (filterByTime) {
                const createdAt = new Date(parsed.created_at * 1000);

                const [h, m] = ($("#shMiTime").val() || "04:00").split(":");
                const todayLimit = new Date();
                todayLimit.setHours(Number(h), Number(m), 0, 0);

                const direction = $("#shMiTimeDirection").val() || "before";
                timeOk = direction === "before"
                    ? createdAt <= todayLimit
                    : createdAt >= todayLimit;
            }

            return creditsOk && missionOk && timeOk;
        });
    }

    // Mission Share
    // Pause zwischen den einzelnen Freigaben (in Millisekunden)
    const SHARE_DELAY_MS = 150;
    const sleep = ms => new Promise(r => setTimeout(r, ms));

    // Mission Share – nacheinander, mit Pause
    async function shareMissions(missions) {
        const total = missions.length;
        const msgText = $('.shMiMessageRow:has(.shMiMessageSelect:checked) .shMiMessage')[0].value;

        form.set('utf8', '\u2713');
        form.set('authenticity_token', $('meta[name="csrf-token"]').attr('content'));
        form.set('mission_reply[alliance_chat]', '0');
        form.set('mission_reply[content]', msgText);
        form.set('button', '');

        const setPrg = (sel, n) => $(sel)
            .attr('aria-valuenow', n)
            .css({ width: Math.round(n / total * 100) + '%' })
            .text(n + ' / ' + total.toLocaleString());

        let nInit = 0, nShare = 0, nMsg = 0;

        try {
            for (let i = 0; i < total; i++) {
                // Modul wurde zwischendurch ausgeschaltet oder Dialog entfernt -> abbrechen
                if (!document.getElementById('shMiModal')) break;

                const m = missions[i];
                setPrg('#shMiPrgsInitialize', ++nInit);

                try {
                    await $.get('https://www.leitstellenspiel.de/' + m.id.replace('_', 's/') + '/alliance');
                    setPrg('#shMiPrgsShare', ++nShare);

                    if (msgText !== '') {
                        form.set('mission_reply[mission_id]', m.id.replace('mission_', ''));
                        await fetch('https://www.leitstellenspiel.de/mission_replies', {
                            method: 'POST',
                            body: new URLSearchParams(form),
                        });
                    }
                    setPrg('#shMiPrgsMessage', ++nMsg);
                } catch (e) {
                    ctx.warn('Freigabe fehlgeschlagen für', m.id, e);
                }

                // Pause vor dem nächsten Einsatz (nach dem letzten nicht nötig)
                if (i < total - 1) await sleep(SHARE_DELAY_MS);
            }
        } finally {
            $('#shMiShare').removeAttr('disabled');
        }
    }
        },
    });

    // ======================================================================
    // MODUL 5: Massenausbau (Erweiterungen bauen / einsatzbereit setzen)
    // ======================================================================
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

    function findNotesLinks() {
        const res = [];
        const links = document.querySelectorAll('a');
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

    function addMenuEntry() {
        if (!alive) return false;
        findNotesLinks().forEach(function (notes) {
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
        const CONCURRENCY = 4;                 // gleichzeitige Requests (bei HTTP 429 im Log auf 2-3 senken)
        const CACHE_TTL = 15 * 60 * 1000;      // Scan-Ergebnisse 15 Minuten wiederverwenden
        const CACHE_KEY = 'mx-scan-cache-v2';

        let buildings = [];
        let scanned = [];                      // [{b, links, acts}]
        let scannedLs = {};
        let lsList = [];
        let credits = null;
        let mode = 'build';                    // 'build' | 'activate'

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

        // ---------- Request mit Wiederholung bei Überlastung ----------
        async function fetchRetry(url, opts, retry5xx) {
            let lastStatus = 0;
            for (let i = 0; i < 4; i++) {
                const res = await fetch(url, opts);
                lastStatus = res.status;
                if (res.status === 429 || (retry5xx && res.status >= 500)) {
                    const ra = parseInt(res.headers.get('Retry-After') || '', 10);
                    await sleep((isNaN(ra) ? 1000 * (i + 1) : ra * 1000) + Math.random() * 300);
                    continue;
                }
                return res;
            }
            throw new Error('HTTP ' + lastStatus + ' (zu viele Versuche)');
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
            '<label style="font-weight:normal;margin-left:8px"><input type="checkbox" id="mx-fresh"> Cache ignorieren</label></div>' +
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
                    const j = await (await fetch(url, { credentials: 'same-origin' })).json();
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
            buildings = await (await fetch('/api/buildings', { credentials: 'same-origin' })).json();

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
            const targets = buildings.filter(b => b.building_type === type && keys.indexOf(lsKey(b)) !== -1);
            if (!targets.length) { alert('Keine Gebäude für diese Auswahl.'); return; }
            const fresh = $('mx-fresh').checked;

            scanning = true;
            scanAbort = false;
            scanned = [];
            scannedLs = {};
            $('mx-list').innerHTML = '';
            $('mx-hint').textContent = '';
            $('mx-actions').style.display = 'none';
            $('mx-scan').textContent = 'Abbrechen';
            $('mx-type').disabled = true;

            const results = {};
            let done = 0, cached = 0, errors = 0;
            const t0 = Date.now();

            await runPool(targets, CONCURRENCY, async function (b) {
                const entry = cache[b.id];
                if (!fresh && entry && Date.now() - entry.t < CACHE_TTL) {
                    results[b.id] = { links: entry.links.map(normLink), acts: entry.acts };
                    cached++;
                } else {
                    try {
                        const res = await fetchRetry('/buildings/' + b.id, { credentials: 'same-origin' }, true);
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
            scanAbort = false;
            $('mx-scan').textContent = 'Erweiterungen suchen';
            rebuildTypeOptions();

            const secs = Math.round((Date.now() - t0) / 1000);
            if (aborted && !scanned.length) {
                $('mx-status').textContent = 'Scan abgebrochen.';
                return;
            }
            $('mx-status').textContent = (aborted ? 'Scan abgebrochen: ' : 'Scan fertig: ') + scanned.length +
                ' Gebäude in ' + secs + ' s (' + cached + ' aus Cache' + (errors ? ', ' + errors + ' Fehler' : '') + ').';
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
                $('mx-act').disabled = !jobs.length;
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
            $('mx-build').disabled = !canBuild;
        }

        $('mx-refresh').onclick = refreshCredits;

        // ---------- Bauen ----------
        $('mx-build').onclick = async () => {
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
                    const res = await fetchRetry(l.href, {
                        method: 'POST',
                        credentials: 'same-origin',
                        headers: { 'X-CSRF-Token': csrf(), 'X-Requested-With': 'XMLHttpRequest' }
                    }, false);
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
            saveCache();

            $('mx-status').textContent = 'Fertig: ' + ok + ' gestartet, ' + fail + ' fehlgeschlagen/übersprungen.';
            renderList();
            await refreshCredits();
        };

        // ---------- Einsatzbereit setzen ----------
        $('mx-act').onclick = async () => {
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
                    const res = await fetchRetry(a.href, opts, false);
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
            saveCache();

            $('mx-status').textContent = 'Fertig: ' + ok + ' einsatzbereit gesetzt, ' + fail + ' fehlgeschlagen.';
            renderList();
        };
    }
        },
    });

// ======================================================================
    // MODUL 6: Lehrgangszuweiser (Zusatzausbildung) – Neuaufbau
    // - Auswahl per echtem click(), damit die Spiel-Handler (Kosten, freie
    //   Plätze) mitlaufen und das Formular die Personen sicher übernimmt.
    // - Freie Plätze kommen aus dem Spiel, nicht aus eigener Zählung.
    // - Diagnose-Log pro Wache (warum wurde wer übersprungen).
    // - Eigener Cleanup, keine fremden Spiel-Handler werden entfernt.
    // ======================================================================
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
                try {
                    const res = await fetch('/api/buildings', { credentials: 'same-origin' });
                    if (!res.ok) return null;
                    const list = await res.json();
                    return Array.isArray(list) ? list.some(b => String(b.id) === String(id)) : null;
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
    //   - Kaufseite: Klickst du bei einem Fahrzeug mit Ausbildungsbedarf auf Kaufen, öffnet sich ein neuer Tab.
    //     Der Tab wartet auf das neue Fahrzeug und springt dann in dessen Zuweisungsmenü (/vehicles/ID/zuweisung).
    //   - Zuweisungsseite: zeigt nur Personal mit der passenden Ausbildung (Knopf "Alle anzeigen" hebt den Filter auf).
    // Einfügen direkt VOR dem Block "NEUES MODUL HINZUFÜGEN" (alte Version des Moduls "kaufcheck" ersetzen).
    // ======================================================================
    register({
        id: 'kaufcheck',
        name: 'Kauf → Zuweisungs-Tab',
        description: 'Öffnet nach dem Kauf eines Fahrzeugs mit Ausbildungsbedarf dessen Zuweisungsmenü in einem neuen Tab und zeigt dort nur passendes Personal.',
        where: 'Kaufseite und /vehicles/…/zuweisung',
        match: loc => /^\/buildings\/\d+\/vehicles\/new/.test(loc.pathname)
            || /^\/vehicles\/\d+\/zuweisung/.test(loc.pathname)
            || (/^\/buildings\/\d+\/?$/.test(loc.pathname) && loc.hash.indexOf('#lsskc-wait=') === 0),

        init(ctx) {
            const path = location.pathname;
            let alive = true;
            ctx.onCleanup(() => { alive = false; });
            const sleep = ms => new Promise(r => setTimeout(r, ms));

            // ── Ausbildungs-Zuordnung (Kopie aus dem Ausbildungscheck, damit das Modul eigenständig läuft) ──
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


            // ── gemeinsame Helfer ───────────────────────────────────────────────
            let typesCache = null;
            let typesFailedAt = 0;
            async function loadTypes() {
                if (typesCache) return typesCache;
                if (Date.now() - typesFailedAt < 30000) throw new Error('Typliste kürzlich nicht ladbar');
                try {
                    const r = await fetch('https://api.lss-manager.de/de_DE/vehicles');
                    if (!r.ok) throw new Error('HTTP ' + r.status);
                    typesCache = await r.json();
                    return typesCache;
                } catch (e) { typesFailedAt = Date.now(); throw e; }
            }

            async function fetchText(url) {
                const r = await fetch(url, { credentials: 'same-origin' });
                if (!r.ok) throw new Error('HTTP ' + r.status + ' bei ' + url);
                return r.text();
            }

            async function loadVehicles(bid) {
                const r = await fetch('/api/buildings/' + bid + '/vehicles', { credentials: 'same-origin', cache: 'no-store' });
                if (!r.ok) throw new Error('HTTP ' + r.status + ' (Fahrzeugliste)');
                const list = await r.json();
                if (!Array.isArray(list)) throw new Error('Unerwartetes API-Format: Fahrzeugliste ist kein Array');
                return list.filter(v => v && String(v.building_id) === String(bid));
            }

            const typeOf = v => [v.vehicle_type, v.vehicle_type_id, v.type_id].find(x => x !== undefined && x !== null);

            function hashJson(prefix) {
                try {
                    if (location.hash.indexOf(prefix) !== 0) return null;
                    return JSON.parse(decodeURIComponent(location.hash.slice(prefix.length)));
                } catch (e) { return null; }
            }

            function numbersIn(row) {
                const out = new Set();
                [row, ...row.querySelectorAll('*')].forEach(el => {
                    for (const at of el.attributes) (at.value.match(/\d+/g) || []).forEach(n => out.add(n));
                });
                return [...out];
            }

            const barStyle = `
                .lsskc-bar { background:#1a1a2e; border:1px solid #2d2d5e; border-radius:10px; padding:8px 14px; margin:0 0 12px;
                    font:13px 'Segoe UI',sans-serif; color:#e8eaf6; }
                .lsskc-bar label { font-weight:normal; margin:0 14px 0 0; cursor:pointer; }
                .lsskc-bar .lsskc-info { font-size:11px; color:#90a4ae; margin-top:4px; }
                .lsskc-bar pre { display:none; max-height:200px; overflow:auto; margin:8px 0 0; font-size:11px; background:#12122a; color:#cfd8dc; border:1px solid #2d2d5e; }
            `;
            const mountTarget = () => document.querySelector('.container') || document.body;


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
                    <b>🎓 Zuweisungs-Tab nach dem Kauf</b> <small>v0.4</small>
                    <label style="margin-left:12px"><input type="checkbox" id="lss-kc-open"> beim Kauf eines Fahrzeugs mit Ausbildungsbedarf neuen Tab öffnen</label>
                    <div class="lsskc-info" id="lss-kc-info">Lade …</div>`;
                const anchor = document.getElementById('lss-ausbildungscheck');
                if (anchor) anchor.insertAdjacentElement('afterend', box);
                else mountTarget().prepend(box);
                const open = box.querySelector('#lss-kc-open');
                open.checked = ctx.get('open', true);
                open.addEventListener('change', e => ctx.set('open', e.target.checked));
                const info = t => { const el = box.querySelector('#lss-kc-info'); if (el) el.textContent = t; };
                let lastEvent = '';
                function updateInfo(ev) {
                    if (ev) lastEvent = ev;
                    const links = [...document.querySelectorAll('a[href]')].filter(isBuyLink).length;
                    info('Typliste: ' + (typesCache ? Object.keys(typesCache).length + ' Typen' : 'nicht geladen') +
                        ' · Fahrzeuge der Wache: ' + (maxId === null ? 'nicht geladen' : idCount + ' (höchste ID ' + maxId + ')') +
                        ' · Kauf-Links erkannt: ' + links + (lastEvent ? ' · ' + lastEvent : ''));
                }

                loadTypes().then(updateInfo).catch(e => info('Typliste (api.lss-manager.de) nicht ladbar: ' + e.message));
                refreshMax();
                ctx.interval(refreshMax, 3000);
                ctx.interval(() => { if (alive) updateInfo(); }, 2000);

                // Klick auf einen Kauf-Link beobachten (der Kauf selbst läuft über das Spiel, nichts wird abgefangen)
                ctx.on(document, 'click', e => {
                    if (!open.checked) return;
                    const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
                    if (!a || !isBuyLink(a)) return;
                    const tid = typeIdOf(a);
                    if (!tid || !typesCache) return;
                    const reqs = requirements(tid, typesCache[tid]);
                    if (!reqs.length) return;
                    if (maxId === null) { updateInfo('Fahrzeugliste noch nicht geladen – kein Tab geöffnet'); return; }
                    const payload = { t: tid, after: maxId, req: reqs, ts: Date.now() };
                    const url = '/buildings/' + buildingId + '#lsskc-wait=' + encodeURIComponent(JSON.stringify(payload));
                    const w = window.open(url, '_blank');       // synchron im Klick, damit der Popup-Blocker nicht eingreift
                    updateInfo(w ? 'Tab geöffnet (Typ ' + tid + ': ' + reqs.map(r => r.need + '× ' + r.name).join(', ') + ')'
                                 : 'Popup blockiert – bitte Popups für leitstellenspiel.de erlauben');
                }, true);

                ctx.onCleanup(() => box.remove());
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
                        const list = await loadVehicles(bid);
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
                ctx.interval(poll, 1500);
                setTimeout(poll, 800);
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
                if (!Array.isArray(reqs)) {
                    // Seite direkt geöffnet (ohne Wartetab): Anforderung über Fahrzeugtyp ermitteln
                    try {
                        const r = await fetch('/api/vehicles/' + vid, { credentials: 'same-origin' });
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
                }
                toggle.addEventListener('click', () => { filterOn = !filterOn; apply(); });
                bar.querySelector('#lss-kz-diag').addEventListener('click', () => {
                    const rows = tableRows();
                    log('--- Diagnose --- Fahrzeug ' + vid + ', Anforderung: ' + need);
                    log('Zeilen: ' + rows.length + ', Spalte "Ausbildung": ' + eduCol() + ', passende Lehrgangsschlüssel: ' + JSON.stringify([...wantedKeys()]));
                    log('Lehrgangsfilter des Spiels: ' + JSON.stringify([...document.querySelectorAll('select.education-filter option')].map(o => o.value + '=' + o.textContent.trim())));
                    rows.slice(0, 3).forEach((r, i) => log('Zeile ' + (i + 1) + ': keys=' + JSON.stringify(rowKeys(r)) + ' Ausbildung=' + JSON.stringify(cellTokens(r.querySelectorAll('td')[eduCol()]))));
                });
                ctx.interval(apply, 1000);      // die Liste wird nach jeder Zuweisung per Ajax zeilenweise neu aufgebaut
                apply();
                ctx.onCleanup(() => tableRows().forEach(r => { r.style.display = ''; r.style.boxShadow = ''; }));
            }

            if (/^\/buildings\/\d+\/vehicles\/new/.test(path)) initBuyPage();
            else if (/^\/vehicles\/\d+\/zuweisung/.test(path)) initAssignPage();
            else initWaitPage();
        },
    });


    // ======================================================================
    // MODUL 8: Einstellungsphase-Automat
    // Erneuert im Hintergrund die Einstellungsphase (Personal werben) aller Gebäude.
    // Läuft nur auf der Startseite (/), damit nicht jeder Tab/iframe mitarbeitet.
    // ======================================================================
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
                days: 3,                 // 1, 2 oder 3 Tage werben
                requestGapMs: 700,       // Pause zwischen Requests
                runEveryH: 6,            // automatischer Durchlauf höchstens alle X Stunden
                dryRun: false,           // true = nur prüfen, nichts auslösen
                skipTypes: [4, 5, 7, 13, 14, 16], // Krankenhaus, Landeplätze, Leitstelle, Bereitstellungsraum, Zelle
            };
            const HOUR = 3600 * 1000;
            const sleep = ms => new Promise(r => setTimeout(r, ms));
            const log = (...a) => console.log('[Toolbox/Einstellungsphase]', ...a);

            const getCfg = () => Object.assign({}, DEFAULTS, ctx.get('cfg', {}));
            const setCfg = c => ctx.set('cfg', c);

            async function getText(url) {
                const res = await fetch(url, { credentials: 'same-origin' });
                return { ok: res.ok, status: res.status, text: await res.text() };
            }

            async function processBuilding(b, force, state, cfg) {
                if (!force && state[b.id] && state[b.id] > Date.now()) return 'übersprungen (noch nicht fällig)';

                const page = await getText('/buildings/' + b.id + '/hire');
                if (!page.ok) { state[b.id] = Date.now() + 7 * 24 * HOUR; return 'keine Werbe-Seite (' + page.status + ')'; }

                const run = page.text.match(/läuft noch\s+(\d+)\s+Tag/);
                if (run) {
                    const days = parseInt(run[1], 10);
                    state[b.id] = Date.now() + Math.max(12 * HOUR, (days - 1) * 24 * HOUR);
                    return 'läuft noch ' + days + ' Tag(e)';
                }

                const startUrl = '/buildings/' + b.id + '/hire_do/' + cfg.days;
                if (!page.text.includes(startUrl)) { state[b.id] = Date.now() + 24 * HOUR; return 'kein Start-Link gefunden'; }
                if (cfg.dryRun) return 'würde ' + startUrl + ' auslösen';

                await getText(startUrl);
                await sleep(300);

                const check = await getText('/buildings/' + b.id + '/hire');
                if (/läuft noch/.test(check.text)) {
                    state[b.id] = Date.now() + Math.max(12 * HOUR, (cfg.days - 1) * 24 * HOUR);
                    return 'NEU GESTARTET (' + cfg.days + ' Tage)';
                }
                return 'Start ausgelöst, aber nicht bestätigt!';
            }

            let running = false;
            let onStatus = () => {};

            async function runAll(force) {
                if (running || !alive) return;
                if (Date.now() - ctx.get('lock', 0) < 15 * 60 * 1000) return;   // anderer Tab arbeitet gerade
                running = true;
                ctx.set('lock', Date.now());
                const cfg = getCfg();
                try {
                    onStatus('Lade Gebäudeliste …');
                    const res = await fetch('/api/buildings', { credentials: 'same-origin' });
                    const buildings = (await res.json()).filter(b => !cfg.skipTypes.includes(b.building_type));
                    const state = ctx.get('state', {});
                    let started = 0, active = 0, other = 0;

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
                            await sleep(cfg.requestGapMs);
                        }
                    }
                    ctx.set('state', state);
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
                const c = getCfg();
                c[k] = e.target.type === 'checkbox' ? e.target.checked : Number(e.target.value);
                setCfg(c);
            });
            box.querySelector('#tb-hire-run').addEventListener('click', () => runAll(true));

            // ── automatischer Durchlauf ──
            setTimeout(() => { if (alive && isDue()) runAll(false); }, 8000);
            ctx.interval(() => { if (isDue()) runAll(false); }, 30 * 60 * 1000);
        },
    });
    // ======================================================================
    // MODUL 9: Personalzuweiser (BOS-Ernie / leeSalami, v2.6.8)
    // Benötigt API-Speicher.user.js (wird über @require geladen).
    // ======================================================================
    register({
        id: 'personalzuweiser',
        name: 'Personalzuweiser',
        description: 'Weist Personal passend zu Fahrzeugtyp und Ausbildung zu (Tastenkürzel K/L, Pfeiltasten).',
        where: 'Fahrzeug-Zuweisung und Wachenansicht',
        match: loc => /^\/vehicles\/\d+\/zuweisung$/.test(loc.pathname) || /^\/buildings\/\d+$/.test(loc.pathname),
        init(ctx) {
            const unsafeWindow = window;
            const previousPersonnelInit = unsafeWindow.personnelInit;
            let active = true;
            ctx.onCleanup(() => {
                active = false;
                document.getElementById('vehicle-assigner-button-group')?.remove();
                if (previousPersonnelInit === undefined) delete unsafeWindow.personnelInit;
                else unsafeWindow.personnelInit = previousPersonnelInit;
            });
            (async function () {
              'use strict';

              // You can customize the hotkeys according to your needs. Helpful tool to find the codes: https://www.toptal.com/developers/keycode
              const ASSIGN_PERSONNEL_HOTKEY = 'KeyK';
              const RESET_PERSONNEL_HOTKEY = 'KeyL';
              const PREVIOUS_HOTKEY = 'ArrowLeft';
              const NEXT_HOTKEY = 'ArrowRight';

              const CUSTOM_VEHICLE_TRAINING = {
                150: { 'no_training': true },
              };

              let running = false;

              if (document.getElementById('personal_table')) {
                ctx.on(document, 'keydown', (e) => {
                  if (e.code === ASSIGN_PERSONNEL_HOTKEY) {
                    assign();
                  } else if (e.code === RESET_PERSONNEL_HOTKEY) {
                    reset();
                  }
                });

                if (document.querySelector('.btn-group.pull-right:has(a[href^="/vehicles/"][href$="/zuweisung"])') !== null) {
                  ctx.on(document, 'keydown', (e) => {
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

              let db;
              const loadingText = I18n.t('common.loading');
              addButtonGroup();

              async function assign() {
                if (running) {
                  return;
                }

                running = true;
                const assignedPersonsElement = getAssignedPersonsElement();
                const numberOfAssignedPersonnel = parseInt(assignedPersonsElement.innerText, 10);
                const vehicleCapacity = parseInt(assignedPersonsElement.parentElement.firstElementChild.innerText, 10);

                let numberOfPersonnelToAssign = vehicleCapacity - numberOfAssignedPersonnel;
                const vehicleTypeId = await getVehicleTypeId();

                if (numberOfPersonnelToAssign > 0 && vehicleTypeId !== null) {
                  db = await openDb();
                  await updateVehicleTypes(db);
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

              async function personnelAssigned() {
                const counterElement = document.getElementById('count_personal');
                const vehicleCapacity = parseInt(counterElement.parentElement.firstElementChild.innerText, 10);

                if (parseInt(counterElement.innerText, 10) !== vehicleCapacity) {
                  if (unsafeWindow.resetIncompleteVehicles) {
                    await reset();
                  }
                  document.dispatchEvent(new CustomEvent('personnel-assignment-incomplete'));
                } else {
                  document.dispatchEvent(new CustomEvent('personnel-assignment-complete'));
                }

                document.dispatchEvent(new CustomEvent('personnel-assigned'));
                running = false;
              }

              function personnelReset() {
                document.dispatchEvent(new CustomEvent('personnel-reset'));
                running = false;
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
                      return false;
                    }

                    personalElement.innerHTML = await response.text();
                    updatePersonalCount();

                    return true;
                  } catch (e) {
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
                const selectButtons = document.getElementsByClassName('btn btn-default btn-assigned');

                // Since the click event removes the button from the DOM, only every second item would be clicked.
                // To prevent this, the loop is executed backwards.
                for (let i = selectButtons.length - 1; i >= 0; i--) {
                  await changeAssignment(selectButtons[i]);
                  await new Promise(r => setTimeout(r, 5));
                }

                personnelReset();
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
                document.getElementsByClassName("vehicles-education-filter-box")[0].appendChild(buttonGroup);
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

                const vehicle = await getData(db, 'vehicleTypes', vehicleTypeId);

                if (!vehicle || (allowTrailer === false && vehicle['isTrailer'] === true)) {
                  return null;
                }

                if (maxPersonnel === null) {
                  maxPersonnel = vehicle['maxPersonnel'];
                }

                if (!('training' in vehicle['staff'])) {
                  const vehicles = await getAllData(db, 'vehicleTypes');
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

                if (personnelToTrain !== maxPersonnel) {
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
    // MODUL 10: Personalbeschaffer / Personal-Übersicht (BOS-Ernie / Grisu, v3.1.0)
    // ======================================================================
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
                  hrefHtmlCache.set(href, $.get(href));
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

                const nav = document.querySelector('.navbar.navbar-default.navbar-fixed-bottom');
                nav.children[0].children[0].insertAdjacentElement('afterend', wrapper);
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
                await selectPersonnel(buildingId);

                const panelBody = getPanelBody(buildingId);
                const count = panelBody.querySelectorAll('input:checked').length;
                button.innerHTML += ` (${count})`;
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
                    if (!el) return false;
                    return el.parentElement.parentElement.children[3].innerHTML.replace(/\s/g, '').length === 0;
                  });

                  let j = inputElements.length - 1;
                  while (setting.numberOfSelectedPersonnel < required && j >= 0) {
                    inputElements[j].click();
                    j--;

                    if (
                      setting.key === null &&
                      inputElements.length - setting.numberOfSelectedPersonnel <= minimalRemainingPersonnelInPoliceStation
                    ) {
                      break;
                    }
                  }
                }
              }

              function resetPersonnel(buildingId) {
                getPanelBody(buildingId).querySelectorAll('input:checked')
                  .forEach(el => el.click());
              }

              // ─── Panel-Logik (generisch) ───────────────────────────────────────────────

              function addClickEventHandlerToCheckboxes() {
                Array.from(document.getElementsByClassName('schooling_checkbox'))
                  .forEach(el => el.addEventListener('change', updateNumberOfSelectedPersonnel));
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
                const href         = panelHeading.outerHTML.match(/href="([^"]+)"/)[1];

                if (loadedBuildings.indexOf(href) > -1) {
                  if (toggle) togglePanelBody(panelBody);
                  return;
                }

                loadedBuildings.push(href);
                const data = await fetchHrefCached(href);
                panelBody.innerHTML = data;

                Array.from(panelBody.getElementsByClassName('schooling_select_available'))
                  .forEach(el => el.parentElement.remove());

                addClickEventHandlerToCheckboxes();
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

                await initEffectiveNeeds(buildingId);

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
    // ======================================================================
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
            let active = true;
            ctx.onCleanup(() => {
                active = false;
                moduleObservers.forEach(observer => observer.disconnect());
                document.getElementById('lsstb-training-allow-empty-label')?.remove();
                document.getElementById('lsstb-training-specific-schools-label')?.remove();
                document.getElementById('lsstb-training-specific-school-selection')?.remove();
                document.getElementById('lsstb-training-specific-schools-help')?.remove();
                document.getElementById('lsstb-training-spinner')?.remove();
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
            const SETTING_SHOW_CONFIRM_DIALOG = true; // true: Bestätigungsdialog vor dem Ausbilden anzeigen.
            //                                           false: Keinen Bestätigungsdialog anzeigen, sondern direkt ausbilden.
            // ENDE DER EINSTELLUNGEN! DA DRUNTER LIEBER NICHTS ÄNDERN!

            const isAllianceSchool =
                document.querySelector('dl > dd > a[href^="/alliances/"]') !== null;
            const buildingType = parseInt(
                document.querySelector('h1').getAttribute('building_type') ?? '-1'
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
                ctx.on(roomsSelection, 'change', unsafeWindow.update_personnel_counter_navbar);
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
                    parseInt(roomsSelection.lastElementChild.value) -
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

            const checkMultipleSchools = ctx.interval(() => {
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
                        // fetch building types from LSSM API
                        fetch(`https://api.lss-manager.de/de_DE/buildings`).then(res =>
                            res.json()
                        ),
                        // fetch buildings from Game API
                        ...(isAllianceSchool ?
                            [
                                fetch('/api/alliance_buildings').then(res => res.json()),
                                fetch('/api/buildings').then(res => res.json()),
                            ]
                        :   [fetch('/api/buildings').then(res => res.json())]),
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
                        schools: ownOrAllianceBuildings
                            .filter(b => b.building_type === buildingType)
                            .toSorted((a, b) => a.id - b.id),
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
                        setTimeout(() => setRoomSelection(schools), 500);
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
                        const educationKey = getSelectedEducation();
                        if (educationKey.length !== 2) {
                            return undefined;
                        }
                        return educationKey[0];
                    };

                    unsafeWindow.getSelectedEducationValue ??= () => {
                        const educationKey = getSelectedEducation();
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
                            const firstNonEmpty = Array.from(schoolingRoomSelections).find(
                                ({ select }) => select.value !== '0'
                            );
                            if (allowEmptyCheckbox.checked && firstNonEmpty) {
                                for (
                                    let i = 0;
                                    i < parseInt(firstNonEmpty.select.value);
                                    i++
                                ) {
                                    allRooms.push([]);
                                }
                                firstNonEmpty.input.click();
                                eduField.value = firstNonEmpty.input.value;
                                return allRooms;
                            }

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

                        const roomPlan = assignRoomsToSchools(getRooms());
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

                        document
                            .querySelector(
                                '.navbar.navbar-fixed-bottom div:has(> input[type=submit])'
                            )
                            .after(currentStateSpan, progressWrapper);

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
                                        await reqOr100ms(
                                            fillRoom(schoolingIds.shift(), room)
                                        );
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
                                await reqOr100ms(
                                    openSchool(
                                        schoolId,
                                        staffForSchool,
                                        staff.length,
                                        education,
                                        duration,
                                        cost
                                    )
                                );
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
                                doTheDurchschloedeln();
                            } else {
                                window.location.reload();
                            }
                        }, 2000);
                    };

                    ctx.on(form, 'submit', async e => {
                        e.preventDefault();

                        await doTheDurchschloedeln();
                    });
                })
                .finally(() => {
                    spinner.remove();
                    updateSelectStyle();
                });
        },
    });

    // ======================================================================
    // MODUL 12: Zentrale Einstellungen (Jan / jxn_30, v2026.08.18)
    // GM-Speicher und Icon-Ressource werden durch Toolbox-Funktionen ersetzt.
    // ======================================================================
    register({
        id: 'zentrale-einstellungen',
        name: 'Zentrale Einstellungen',
        description: 'Zentrale Verwaltung von Zellen-/Bettenfreigaben, Transporten, Zugfahrzeugen und Ausstattung.',
        where: 'Spielstartseite (Profilmenü)',
        match: loc => loc.pathname === '/' || loc.pathname === '',
        init(ctx) {
            const GM_getValue = (key, def) => ctx.get(key, def);
            const GM_setValue = (key, value) => ctx.set(key, value);
            const GM_addStyle = css => ctx.addStyle(css);
            const GM_getResourceURL = () => 'https://www.leitstellenspiel.de/favicon.ico';
            ctx.onCleanup(() => {
                document.getElementById('jxn-centralSettings-modal')?.remove();
                document.querySelector('#menu_profile + .dropdown-menu > li.lsstb-central-settings')?.remove();
                triggerLi?.remove();
            });
            /* global I18n, user_id, $ */

            const modalId = 'jxn-centralSettings-modal';

            /**
             * @typedef {Object} VehicleType
             * @property {string} caption
             * @property {true} [isTrailer]
             * @property {number[]} [tractiveVehicles]
             * @property {number} [equipmentCapacity]
             */

            /** @type {Record<number, VehicleType> | undefined} */
            let vehicleTypes;
            let vehicleTypesFallbackUsed = false;

            const getVehicleTypesCacheKey = () =>
                `vehicleTypesCache_${I18n?.locale ?? 'de'}`;

            const getVehicleTypes = async () => {
                if (vehicleTypes) return vehicleTypes;

                const cacheKey = getVehicleTypesCacheKey();
                const cachedRaw = GM_getValue(cacheKey, null);

                try {
                    const res = await fetch(
                        `https://api.lss-manager.de/${I18n.locale}/vehicles`
                    );
                    if (!res.ok) {
                        throw new Error(`HTTP ${res.status}`);
                    }
                    const vehicles = await res.json();
                    vehicleTypes = vehicles;
                    vehicleTypesFallbackUsed = false;
                    GM_setValue(cacheKey, JSON.stringify(vehicles));
                    return vehicleTypes;
                } catch (err) {
                    console.warn(
                        '[Central Settings] LSSM vehicle types API unavailable, trying local cache:',
                        err
                    );
                    vehicleTypesFallbackUsed = true;
                    if (cachedRaw) {
                        try {
                            vehicleTypes =
                                typeof cachedRaw === 'string' ?
                                    JSON.parse(cachedRaw)
                                :   cachedRaw;
                            return vehicleTypes;
                        } catch (parseErr) {
                            console.warn(
                                '[Central Settings] Cached vehicle types invalid:',
                                parseErr
                            );
                        }
                    }
                    vehicleTypes = {};
                    return vehicleTypes;
                }
            };

            /**
             * @typedef {Object} Vehicle
             * @property {number} id
             * @property {number} vehicle_type
             * @property {number} building_id
             * @property {string} caption
             * @property {boolean} tractive_random
             * @property {number} tractive_vehicle_id
             */

            /**
             * @typedef {Object} Building
             * @property {number} id
             * @property {number} building_type
             * @property {boolean} [is_alliance_shared]
             * @property {number} [alliance_share_credits_percentage]
             */

            /**
             * @typedef {Object} APICache
             * @property {Vehicle[]} [vehicles]
             * @property {Building[]} [buildings]
             * @property {Building[]} [allianceBuildings]
             * @property {any[]} [equipment]
             */

            /** @type {APICache} */
            const cache = {};

            const getVehicles = () =>
                cache.vehicles ??
                fetch('/api/vehicles')
                    .then(res => {
                        if (!res.ok) throw new Error(`HTTP ${res.status}`);
                        return res.json();
                    })
                    .then(
                        v =>
                            (cache.vehicles = v.toSorted((a, b) =>
                                a.caption.localeCompare(b.caption)
                            ))
                    );
            const reGetVehicles = () => {
                delete cache.vehicles;
                return getVehicles();
            };

            const getBuildings = () =>
                cache.buildings ??
                fetch('/api/buildings')
                    .then(res => {
                        if (!res.ok) throw new Error(`HTTP ${res.status}`);
                        return res.json();
                    })
                    .then(
                        b =>
                            (cache.buildings = b.toSorted((a, b) =>
                                a.caption.localeCompare(b.caption)
                            ))
                    );
            const reGetBuildings = () => {
                delete cache.buildings;
                return getBuildings();
            };

            const getAllianceBuildings = () =>
                cache.allianceBuildings ??
                fetch('/api/alliance_buildings')
                    .then(res => {
                        if (!res.ok) throw new Error(`HTTP ${res.status}`);
                        return res.json();
                    })
                    .then(
                        b =>
                            (cache.allianceBuildings = b.toSorted((a, b) =>
                                a.caption.localeCompare(b.caption)
                            ))
                    );
            const reGetAllianceBuildings = () => {
                delete cache.allianceBuildings;
                return getAllianceBuildings();
            };

            const getEquipment = () =>
                cache.equipment ??
                fetch('/api/equipments')
                    .then(res => {
                        if (!res.ok) throw new Error(`HTTP ${res.status}`);
                        return res.json();
                    })
                    .then(
                        v =>
                            (cache.equipment = v.toSorted((a, b) =>
                                a.caption.localeCompare(b.caption)
                            ))
                    );
            const reGetEquipment = () => {
                delete cache.equipment;
                return getEquipment();
            };

            let roleFlags;
            const getRoleFlags = () =>
                roleFlags ??
                fetch('/api/allianceinfo')
                    .then(res => (res.ok ? res.json() : Promise.reject()))
                    .then(
                        allianceInfo =>
                            (roleFlags =
                                allianceInfo?.users?.find(({ id }) => id === user_id)
                                    ?.role_flags ?? {})
                    )
                    .catch(() => (roleFlags = {}));

            const hasFinanceRights = () =>
                roleFlags?.owner ||
                roleFlags?.admin ||
                roleFlags?.coadmin ||
                roleFlags?.finance;

            GM_addStyle(`
            #${modalId} {
                z-index: 3000;
            }

            #${modalId} .modal-dialog {
                min-width: min(1250px, 90%);
                max-width: min(1250px, 90%);
            }

            #${modalId} .modal-body {
                overflow: auto;
                box-sizing: content-box;
                max-height: calc(100vh - 2 * 30px - 2 * 15px);
            }

            #${modalId} .close {
                position: sticky;
                top: 0;
                right: 0;
                z-index: 2;
            }

            #${modalId}:has(.list-group-item .progress-bar.active) .close {
                display: none;
            }

            body.dark #${modalId} .list-group-item {
                background-image: linear-gradient(to bottom, #505050 0, #000 100%);
                border-color: black;
                color: white;
            }

            body.dark #${modalId} .list-group-item.list-group-item-danger {
                background-image: unset;
                background-color: rgb(67, 26, 26);
            }
            `);

            const createListGroupWrapper = () => {
                const listWrapper = document.createElement('div');
                listWrapper.classList.add('flex-row');
                listWrapper.style.setProperty('column-gap', '1em');
                return listWrapper;
            };

            const currentWrongList = new Map();

            const createListGroup = () => {
                const listGroup = document.createElement('ul');
                listGroup.classList.add('list-group', 'flex-grow-1');
                return listGroup;
            };

            const addListGroupItem = (listGroup, ...content) => {
                const item = document.createElement('li');
                item.classList.add('list-group-item');
                const badge = document.createElement('span');
                badge.classList.add('badge', 'hidden');
                item.append(badge);
                item.append(...content);
                listGroup.append(item);

                return { item, badge };
            };

            const createListGroupSummary = (listGroup, title) => {
                const summary = document.createElement('li');
                summary.classList.add('list-group-item');
                summary.textContent = title.replace(
                    '%s',
                    listGroup.children.length.toLocaleString()
                );
                listGroup.prepend(summary);
                return summary;
            };

            const usedTowingVehicles = new Set();

            const getTowingVehicle = (trailer, towingType) => {
                const romanNum = trailer.caption.match(/[^IVXLCDM][IVXLCDM]+$/)?.[0] ?? '';
                const arabicNum = trailer.caption.match(/\D\d+$/)?.[0] ?? '';
                const fitsFormal = v =>
                    !usedTowingVehicles.has(v.id) &&
                    v.vehicle_type === towingType &&
                    v.building_id === trailer.building_id;
                const vehicle =
                    (cache.vehicles ?? []).find(
                        v =>
                            fitsFormal(v) &&
                            (romanNum ? v.caption.endsWith(romanNum) : true) &&
                            (arabicNum ? v.caption.endsWith(arabicNum) : true)
                    ) ?? (cache.vehicles ?? []).find(fitsFormal);
                if (vehicle) usedTowingVehicles.add(vehicle.id);
                return vehicle;
            };

            const createLink = (href, text) => {
                const link = document.createElement('a');
                link.classList.add('lightbox-open');
                link.href = href;
                link.textContent = text;
                return link;
            };

            const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

            const doTimedRequest = (request, delay = 350) =>
                Promise.all([
                    ...(Array.isArray(request) ? request : [request]),
                    sleep(delay),
                ]).then(([res]) => res);

            const fetchWithRetry = async (url, options = {}, retries = 3) => {
                for (let attempt = 0; attempt <= retries; attempt++) {
                    const res = await doTimedRequest(fetch(url, options));
                    if (res.status === 429 && attempt < retries) {
                        await sleep(1500 * (attempt + 1));
                        continue;
                    }
                    if (!res.ok) {
                        throw new Error(`HTTP ${res.status} bei ${url}`);
                    }
                    return res;
                }
            };

            const modifyForm = async (url, modifier) => {
                const html = await fetchWithRetry(url).then(res => res.text());
                const doc = new DOMParser().parseFromString(html, 'text/html');
                const form = doc.querySelector('form');
                if (!form) {
                    throw new Error(`Kein Formular gefunden unter ${url}`);
                }
                const formData = new FormData(form);
                modifier(formData);
                return fetchWithRetry(form.action, {
                    method: form.method || 'POST',
                    body: formData,
                });
            };

            const editVehicle = async (id, data) =>
                modifyForm(`/vehicles/${id}/edit`, formData => {
                    Object.entries(data).forEach(([key, value]) =>
                        formData.set(key, value.toString())
                    );
                });

            const assignEquipment = (equipment, vehicleId) =>
                fetch(`/equipment_assign_to/${equipment.building_id}/${equipment.id}`, {
                    credentials: 'include',
                    method: 'POST',
                    mode: 'cors',
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                    },
                    body: new URLSearchParams({
                        utf8: '✓',
                        authenticity_token: document.querySelector(
                            'meta[name="csrf-token"]'
                        ).content,
                        assigned_vehicle_id: vehicleId.toString(),
                    }).toString(),
                });

            const editBuilding = async (id, { toggleShare, tax }) => {
                const requests = [];
                if (toggleShare) {
                    requests.push(
                        fetch(`/buildings/${id}/alliance`, {
                            credentials: 'include',
                            method: 'GET',
                            mode: 'cors',
                        })
                    );
                }

                requests.push(
                    fetch(`/buildings/${id}/alliance_costs/${tax / 10}`, {
                        credentials: 'include',
                        method: 'GET',
                        mode: 'cors',
                    })
                );

                return doTimedRequest(requests);
            };

            /**
             * @param {string} title
             * @param {string|number} id
             */
            const createTab = (title, id) => {
                const tab = document.createElement('li');
                tab.setAttribute('role', 'presentation');
                const tabA = document.createElement('a');
                tabA.setAttribute('role', 'tab');
                tabA.setAttribute('data-toggle', 'tab');
                tabA.textContent = title;
                tab.appendChild(tabA);

                const tabPane = document.createElement('div');
                tabPane.classList.add('tab-pane');
                tabPane.setAttribute('role', 'tabpanel');
                tabPane.id = `${modalId}-tab-${id}`;
                tabA.href = `#${tabPane.id}`;
                tabA.setAttribute('aria-controls', tabPane.id);

                $(tabA).on('shown.bs.tab', () =>
                    tabPane
                        .querySelector('.form-control-static')
                        ?.dispatchEvent(new Event('change'))
                );

                return { tab, tabPane };
            };

            const createModal = () => {
                const modal = document.createElement('div');
                modal.classList.add('modal', 'fade');
                modal.id = modalId;

                const dialog = document.createElement('div');
                dialog.classList.add('modal-dialog');

                const content = document.createElement('div');
                content.classList.add('modal-content');

                const body = document.createElement('div');
                body.classList.add('modal-body');

                const close = document.createElement('span');
                close.classList.add('close');
                close.textContent = '×';

                const closeModal = () => {
                    modal.classList.remove('in');
                    modal.style.setProperty('display', 'none');
                    modal.remove();
                };

                close.addEventListener('click', event => {
                    event.preventDefault();
                    closeModal();
                });
                content.append(body);
                dialog.append(content);
                modal.append(dialog);
                document.body.append(modal);

                body.append(close);

                modal.classList.add('in');
                modal.style.setProperty('display', 'block');

                const loadingSpan = document.createElement('span');
                loadingSpan.textContent = 'Loading...';
                body.append(loadingSpan);

                return { body, finish: () => loadingSpan.remove() };
            };

            const percent = value => value.toLocaleString('de', { style: 'percent' });

            const createCheckbox = (text, id) => {
                const label = document.createElement('label');
                label.classList.add('flex-grow-1', 'form-check-label', 'text-right');
                label.style.setProperty('flex-basis', '0');
                label.textContent = `\xa0${text}`;
                const checkbox = document.createElement('input');
                checkbox.type = 'checkbox';
                checkbox.checked = GM_getValue(id, false);
                checkbox.addEventListener('change', () =>
                    GM_setValue(id, checkbox.checked)
                );
                checkbox.classList.add('form-check-input');
                label.prepend(checkbox);
                return { label, checkbox };
            };

            const createSelect = (id, title, options = []) => {
                const select = document.createElement('select');
                select.classList.add('flex-grow-1', 'form-control');
                select.style.setProperty('flex-basis', '0');
                const savedValue = id ? GM_getValue(id, '-1') : '-1';
                const firstTime = savedValue === '-1';
                const titleOption = new Option(title, '-1', firstTime, firstTime);
                titleOption.disabled = true;
                select.append(titleOption);
                options.forEach(option =>
                    select.append(
                        typeof option === 'object' ?
                            new Option(
                                option.text,
                                option.value,
                                savedValue === option.value,
                                savedValue === option.value
                            )
                        :   new Option(
                                option,
                                option,
                                savedValue === option.toString(),
                                savedValue === option.toString()
                            )
                    )
                );
                select.addEventListener('change', () => GM_setValue(id, select.value));
                return [select, titleOption];
            };

            const createTaxGroup = id => {
                const taxGroup = document.createElement('div');
                taxGroup.classList.add('btn-group');
                const stored = GM_getValue(id, 0);
                taxGroup.dataset.value = stored.toString();
                for (let i = 0; i <= 50; i += 10) {
                    const btn = document.createElement('button');
                    btn.classList.add('btn', 'btn-xs');
                    btn.dataset.tax = i.toString();
                    if (i === stored) btn.classList.add('btn-success');
                    else btn.classList.add('btn-default');
                    btn.textContent = i ? percent(i / 100) : 'Kostenlos';
                    taxGroup.append(btn);
                }

                taxGroup.addEventListener('click', event => {
                    event.preventDefault();
                    const newBtn = event.target.closest('.btn');
                    if (event.target.closest('.btn.btn-success') || !newBtn) return;
                    taxGroup
                        .querySelector('.btn-success')
                        ?.classList.replace('btn-success', 'btn-default');
                    newBtn?.classList.replace('btn-default', 'btn-success');
                    taxGroup.dataset.value = newBtn?.dataset?.tax ?? '0';
                    GM_setValue(id, parseInt(taxGroup.dataset.value));
                    taxGroup
                        .closest('.form-control-static')
                        ?.dispatchEvent(new Event('change'));
                });

                return taxGroup;
            };

            const createTabPaneContent = (
                correctSummaryText,
                wrongSummaryText,
                formElements,
                updateCallback,
                updatesAfterFix = []
            ) => {
                const form = document.createElement('div');
                form.classList.add(
                    'flex-row',
                    'justify-between',
                    'align-items-center',
                    'form-control-static',
                    'flex-wrap'
                );
                form.style.setProperty('column-gap', '1em');
                form.append(...formElements);

                const listWrapper = createListGroupWrapper();

                const update = () => {
                    const correctList = createListGroup();
                    const wrongList = createListGroup();
                    listWrapper.replaceChildren(correctList, wrongList);

                    currentWrongList.clear();
                    updateCallback(correctList, wrongList);

                    const correctSummary = createListGroupSummary(
                        correctList,
                        correctSummaryText
                    );
                    const wrongSummary = createListGroupSummary(
                        wrongList,
                        wrongSummaryText
                    );
                    const processBtn = document.createElement('button');
                    processBtn.classList.add('btn', 'btn-success', 'btn-xs', 'pull-right');
                    processBtn.disabled = !currentWrongList.size;
                    processBtn.textContent = 'Einstellungen übernehmen';

                    const progressWrapper = document.createElement('div');
                    progressWrapper.classList.add('progress');
                    progressWrapper.style.setProperty('margin-bottom', '0');
                    const progressBar = document.createElement('div');
                    progressBar.classList.add(
                        'progress-bar',
                        'progress-bar-striped',
                        'active'
                    );
                    progressBar.style.setProperty('width', '0%');
                    progressWrapper.append(progressBar);

                    processBtn.addEventListener('click', async e => {
                        e.preventDefault();
                        let aborted = false;
                        const abortBtn = document.createElement('button');
                        abortBtn.classList.add('btn', 'btn-danger', 'btn-xs', 'pull-right');
                        abortBtn.textContent = 'Abbrechen';
                        abortBtn.addEventListener('click', e => {
                            e.preventDefault();
                            abortBtn.disabled = true;
                            aborted = true;
                        });
                        correctSummary.append(abortBtn);

                        const tablistPlaceholders = [];
                        const tablists = Array.from(
                            form
                                .closest('.modal-body')
                                ?.querySelectorAll('ul[role=tablist]') ?? []
                        );
                        tablists.forEach(list => {
                            const placeholder = document.createElement('div');
                            list.replaceWith(placeholder);
                            tablistPlaceholders.push(placeholder);
                        });
                        const formPlaceholder = document.createElement('div');
                        form.replaceWith(formPlaceholder);

                        wrongSummary.textContent = '';
                        wrongSummary.replaceChildren(progressWrapper);
                        const startTime = Date.now();
                        let width = 0;
                        const step = 100 / currentWrongList.size;
                        for (const [_, { item, badge, updateFn }] of currentWrongList) {
                            if (aborted) break;
                            badge.textContent = '⏳️';
                            badge.classList.remove('hidden');
                            try {
                                await updateFn();
                                badge.textContent = '✅';
                                correctSummary.after(item);
                            } catch {
                                badge.textContent = '❌';
                            }
                            width += step;
                            progressBar.style.setProperty('width', `${width}%`);
                            const elapsedTime = Date.now() - startTime;
                            const totalTime = (elapsedTime / width) * 100;
                            const remainingTime = totalTime - elapsedTime;
                            const endDate = new Date(Date.now() + remainingTime);
                            progressBar.textContent = [
                                percent(width / 100),
                                `${Math.ceil(remainingTime / 1000).toLocaleString('de')}\xa0s`,
                                `ETA:\xa0${endDate.toLocaleTimeString('de')}`,
                            ].join(' / ');
                        }
                        setTimeout(
                            () =>
                                Promise.all(updatesAfterFix.map(fn => fn())).then(() => {
                                    formPlaceholder.replaceWith(form);
                                    tablistPlaceholders.forEach((placeholder, i) =>
                                        placeholder.replaceWith(tablists[i])
                                    );
                                    update();
                                }),
                            1000
                        );
                    });

                    wrongSummary.append(processBtn);
                };

                form.addEventListener('change', update);

                return [form, listWrapper];
            };

            const fillModal = async body => {
                const buildings = cache.buildings ?? [];
                const allianceBuildings = cache.allianceBuildings ?? [];
                const vehicles = cache.vehicles ?? [];
                const equipmentList = cache.equipment ?? [];
                const types = vehicleTypes ?? {};

                const tabList = document.createElement('ul');
                tabList.classList.add('nav', 'nav-tabs');
                tabList.setAttribute('role', 'tablist');

                const tabContent = document.createElement('div');
                tabContent.classList.add('tab-content');

                const selectionHint = document.createElement('div');
                selectionHint.classList.add('w-100');
                selectionHint.textContent =
                    'Bitte wähle in allen Auswahlfeldern eine Option aus.';

                // region Beds
                const { tab: bedsTab, tabPane: bedsTabPane } = createTab(
                    'Krankenhäuser',
                    'beds'
                );
                bedsTab.classList.add('active');
                bedsTabPane.classList.add('active');
                tabList.append(bedsTab);
                const { tab: ownBedsTab, tabPane: ownBedsPane } = createTab(
                    'Eigene Krankenhäuser',
                    'beds_own'
                );
                const { label: shareBedsLabel, checkbox: shareBedsCheckbox } =
                    createCheckbox('Betten freigeben?', 'shareBeds');
                shareBedsCheckbox.checked = true;
                const ownBedsTaxGroup = createTaxGroup('ownBedsTax');
                ownBedsTaxGroup.classList.add('flex-grow-1');
                shareBedsCheckbox.addEventListener('change', () =>
                    ownBedsTaxGroup
                        .querySelectorAll('button')
                        .forEach(btn => (btn.disabled = !shareBedsCheckbox.checked))
                );

                const createHospitalsLists = (bList, tax, correctList, wrongList) => {
                    const hospitals = bList.filter(b => b.building_type === 4);
                    hospitals.forEach(hospital => {
                        const link = createLink(
                            `/buildings/${hospital.id}`,
                            hospital.caption
                        );
                        const isCorrect =
                            shareBedsCheckbox.checked ?
                                hospital.is_alliance_shared &&
                                hospital.alliance_share_credits_percentage === tax
                            :   !hospital.is_alliance_shared;
                        const targetContent =
                            shareBedsCheckbox.checked ?
                                tax ? percent(tax / 100)
                                :   'Kostenlos'
                            :   'nicht geteilt';
                        const currentContent =
                            hospital.is_alliance_shared ?
                                hospital.alliance_share_credits_percentage ?
                                    percent(
                                        hospital.alliance_share_credits_percentage / 100
                                    )
                                :   'Kostenlos'
                            :   'nicht geteilt';
                        const item = addListGroupItem(
                            isCorrect ? correctList : wrongList,
                            link,
                            ': ',
                            ...(isCorrect ? [] : [currentContent, ' ➡️ ']),
                            targetContent
                        );
                        if (!isCorrect) {
                            currentWrongList.set(hospital.id, {
                                ...item,
                                updateFn: () =>
                                    editBuilding(hospital.id, {
                                        toggleShare:
                                            hospital.is_alliance_shared !==
                                            shareBedsCheckbox.checked,
                                        tax,
                                    }),
                            });
                        }
                    });
                };

                const [ownBedsForm, ownBedsListWrapper] = createTabPaneContent(
                    'Passend eingestellte Krankenhäuser: %s',
                    'Falsch eingestellte Krankenhäuser: %s',
                    [shareBedsLabel, ownBedsTaxGroup],
                    (correctList, wrongList) =>
                        createHospitalsLists(
                            buildings,
                            parseInt(ownBedsTaxGroup.dataset.value),
                            correctList,
                            wrongList
                        ),
                    [reGetBuildings]
                );

                ownBedsPane.append(ownBedsForm, ownBedsListWrapper);
                ownBedsForm.dispatchEvent(new Event('change'));

                if (hasFinanceRights()) {
                    ownBedsTab.classList.add('active');
                    ownBedsPane.classList.add('active');
                    const bedsTabList = document.createElement('ul');
                    bedsTabList.classList.add('nav', 'nav-tabs');
                    bedsTabList.setAttribute('role', 'tablist');
                    const bedsContent = document.createElement('div');
                    bedsContent.classList.add('tab-content');
                    bedsTabPane.append(bedsTabList, bedsContent);

                    const { tab: allianceBedsTab, tabPane: allianceBedsPane } = createTab(
                        'Verbands-Krankenhäuser',
                        'beds_alliance'
                    );

                    const allianceBedsTaxGroup = createTaxGroup('allianceBedsTax');
                    const [allianceBedsForm, allianceBedsListWrapper] =
                        createTabPaneContent(
                            'Passend eingestellte Krankenhäuser: %s',
                            'Falsch eingestellte Krankenhäuser: %s',
                            [allianceBedsTaxGroup],
                            (correctList, wrongList) =>
                                createHospitalsLists(
                                    allianceBuildings,
                                    parseInt(allianceBedsTaxGroup.dataset.value),
                                    correctList,
                                    wrongList
                                ),
                            [reGetAllianceBuildings]
                        );

                    allianceBedsPane.append(allianceBedsForm, allianceBedsListWrapper);

                    bedsTabList.append(ownBedsTab, allianceBedsTab);
                    bedsContent.append(ownBedsPane, allianceBedsPane);
                } else {
                    bedsTabPane.append(ownBedsPane);
                }
                tabContent.append(bedsTabPane);
                // endregion

                // region Cells
                const { tab: cellsTab, tabPane: cellsTabPane } = createTab(
                    'Zellen',
                    'cells'
                );
                tabList.append(cellsTab);
                const { tab: ownCellsTab, tabPane: ownCellsPane } = createTab(
                    'Eigene Zellen',
                    'cells_own'
                );
                const { label: shareCellsLabel, checkbox: shareCellsCheckbox } =
                    createCheckbox('Zellen freigeben?', 'shareCells');
                shareCellsCheckbox.checked = true;
                const ownCellsTaxGroup = createTaxGroup('ownCellsTax');
                ownCellsTaxGroup.classList.add('flex-grow-1');
                shareCellsCheckbox.addEventListener('change', () =>
                    ownCellsTaxGroup
                        .querySelectorAll('button')
                        .forEach(btn => (btn.disabled = !shareCellsCheckbox.checked))
                );

                const createCellsLists = (bList, tax, correctList, wrongList) => {
                    const cellBuildings = bList.filter(b =>
                        [6, 16, 19, 29].includes(b.building_type)
                    );
                    cellBuildings.forEach(cellBuilding => {
                        const link = createLink(
                            `/buildings/${cellBuilding.id}`,
                            cellBuilding.caption
                        );
                        const isCorrect =
                            shareCellsCheckbox.checked ?
                                cellBuilding.is_alliance_shared &&
                                cellBuilding.alliance_share_credits_percentage === tax
                            :   !cellBuilding.is_alliance_shared;
                        const targetContent =
                            shareCellsCheckbox.checked ?
                                tax ? percent(tax / 100)
                                :   'Kostenlos'
                            :   'nicht geteilt';
                        const currentContent =
                            cellBuilding.is_alliance_shared ?
                                cellBuilding.alliance_share_credits_percentage ?
                                    percent(
                                        cellBuilding.alliance_share_credits_percentage / 100
                                    )
                                :   'Kostenlos'
                            :   'nicht geteilt';
                        const item = addListGroupItem(
                            isCorrect ? correctList : wrongList,
                            link,
                            ': ',
                            ...(isCorrect ? [] : [currentContent, ' ➡️ ']),
                            targetContent
                        );
                        if (!isCorrect) {
                            currentWrongList.set(cellBuilding.id, {
                                ...item,
                                updateFn: () =>
                                    editBuilding(cellBuilding.id, {
                                        toggleShare:
                                            cellBuilding.is_alliance_shared !==
                                            shareCellsCheckbox.checked,
                                        tax,
                                    }),
                            });
                        }
                    });
                };

                const [ownCellsForm, ownCellsListWrapper] = createTabPaneContent(
                    'Passend eingestellte Gebäude: %s',
                    'Falsch eingestellte Gebäude: %s',
                    [shareCellsLabel, ownCellsTaxGroup],
                    (correctList, wrongList) =>
                        createCellsLists(
                            buildings,
                            parseInt(ownCellsTaxGroup.dataset.value),
                            correctList,
                            wrongList
                        ),
                    [reGetBuildings]
                );

                ownCellsPane.append(ownCellsForm, ownCellsListWrapper);

                if (hasFinanceRights()) {
                    ownCellsTab.classList.add('active');
                    ownCellsPane.classList.add('active');
                    const cellsTabList = document.createElement('ul');
                    cellsTabList.classList.add('nav', 'nav-tabs');
                    cellsTabList.setAttribute('role', 'tablist');
                    const cellsContent = document.createElement('div');
                    cellsContent.classList.add('tab-content');
                    cellsTabPane.append(cellsTabList, cellsContent);

                    const { tab: allianceCellsTab, tabPane: allianceCellsPane } = createTab(
                        'Verbands-Zellen',
                        'cells_alliance'
                    );

                    const allianceCellsTaxGroup = createTaxGroup('allianceCellsTax');
                    const [allianceCellsForm, allianceCellsListWrapper] =
                        createTabPaneContent(
                            'Passend eingestellte Gebäude: %s',
                            'Falsch eingestellte Gebäude: %s',
                            [allianceCellsTaxGroup],
                            (correctList, wrongList) =>
                                createCellsLists(
                                    allianceBuildings,
                                    parseInt(allianceCellsTaxGroup.dataset.value),
                                    correctList,
                                    wrongList
                                ),
                            [reGetAllianceBuildings]
                        );

                    allianceCellsPane.append(allianceCellsForm, allianceCellsListWrapper);

                    cellsTabList.append(ownCellsTab, allianceCellsTab);
                    cellsContent.append(ownCellsPane, allianceCellsPane);
                } else {
                    cellsTabPane.append(ownCellsPane);
                }
                tabContent.append(cellsTabPane);
                // endregion

                // region ELW 1 (SEG)
                const { tab: elw1Tab, tabPane: elw1TabPane } = createTab(
                    'ELW 1 (SEG)',
                    'elw1'
                );
                tabList.append(elw1Tab);

                const { label: elw1EnabledLabel, checkbox: elw1EnabledCheckbox } =
                    createCheckbox('Sprechwünsche automatisch bearbeiten?', 'elw1Enabled');
                elw1EnabledCheckbox.checked = true;
                const { label: elw1OwnLabel, checkbox: elw1OwnCheckbox } = createCheckbox(
                    'Nur eigene Krankenhäuser?',
                    'elw1Own'
                );
                const { label: elw1ExtensionLabel, checkbox: elw1ExtensionCheckbox } =
                    createCheckbox(
                        'Nur Krankenhäuser mit passender Erweiterung?',
                        'elw1Extension'
                    );
                const { label: elw1AutomaticLabel, checkbox: elw1AutomaticCheckbox } =
                    createCheckbox('Pendelverkehr aktivieren?', 'elw1Automatic');
                const { label: elw1OwnSettingsLabel, checkbox: elw1OwnSettingsCheckbox } =
                    createCheckbox('Allgemeine Einstellung?', 'elw1OwnSettings');
                const [elw1TaxSelect] = createSelect(
                    'elw1Tax',
                    'Maximale Verbandsabgabe',
                    new Array(6).fill(1).map((_, i) => ({
                        value: (i * 10).toString(),
                        text: i ? percent(i / 10) : 'Kostenlos',
                    }))
                );
                const [elw1DistanceSelect] = createSelect(
                    'elw1Distance',
                    'Maximale Entfernung',
                    [1, 5, 20, 50, 100, 200].map(i => ({
                        value: i.toString(),
                        text: `${i}\xa0km`,
                    }))
                );
                const [elw1FreeSelect] = createSelect(
                    'elw1Free',
                    'Plätze freilassen',
                    [0, 1, 2, 3, 4, 5]
                );

                elw1EnabledCheckbox.addEventListener('change', () => {
                    [
                        elw1OwnCheckbox,
                        elw1ExtensionCheckbox,
                        elw1AutomaticCheckbox,
                        elw1OwnSettingsCheckbox,
                        elw1TaxSelect,
                        elw1DistanceSelect,
                        elw1FreeSelect,
                    ].forEach(el => (el.disabled = !elw1EnabledCheckbox.checked));
                });

                const [elw1Form, elw1ListWrapper] = createTabPaneContent(
                    'Korrekt konfigurierte ELW 1 (SEG): %s Fahrzeuge',
                    'Falsch konfigurierte ELW 1 (SEG): %s Fahrzeuge',
                    [
                        elw1EnabledLabel,
                        elw1OwnLabel,
                        elw1ExtensionLabel,
                        elw1AutomaticLabel,
                        elw1OwnSettingsLabel,
                        elw1TaxSelect,
                        elw1DistanceSelect,
                        elw1FreeSelect,
                    ],
                    (correctList, wrongList) => {
                        if (
                            elw1EnabledCheckbox.checked &&
                            (elw1TaxSelect.value === '-1' ||
                                elw1DistanceSelect.value === '-1' ||
                                elw1FreeSelect.value === '-1')
                        ) {
                            return elw1ListWrapper.after(selectionHint);
                        }
                        selectionHint.remove();

                        const elw1Vehicles = vehicles.filter(
                            ({ vehicle_type }) => vehicle_type === 59
                        );

                        elw1Vehicles.forEach(vehicle => {
                            const link = createLink(
                                `/vehicles/${vehicle.id}`,
                                vehicle.caption
                            );

                            const item = addListGroupItem(
                                wrongList,
                                link,
                                ': ➡️ ',
                                [
                                    elw1EnabledCheckbox,
                                    elw1OwnCheckbox,
                                    elw1ExtensionCheckbox,
                                    elw1AutomaticCheckbox,
                                    elw1OwnSettingsCheckbox,
                                ]
                                    .map(c => (c.checked ? '✅' : '❌'))
                                    .join(''),
                                ` ${elw1TaxSelect.value}\xa0%; ${elw1DistanceSelect.value}\xa0km; ${elw1FreeSelect.value}\xa0Plätze`
                            );

                            currentWrongList.set(vehicle.id, {
                                ...item,
                                updateFn: () =>
                                    editVehicle(vehicle.id, {
                                        'vehicle[use_general_transport_settings]': Number(
                                            elw1OwnSettingsCheckbox.checked
                                        ),
                                        'vehicle[hospital_automatic]': Number(
                                            elw1EnabledCheckbox.checked
                                        ),
                                        'vehicle[hospital_own]': Number(
                                            elw1OwnCheckbox.checked
                                        ),
                                        'vehicle[hospital_right_building_extension]':
                                            Number(elw1ExtensionCheckbox.checked),
                                        'vehicle[hospital_automatic_return]': Number(
                                            elw1AutomaticCheckbox.checked
                                        ),
                                        'vehicle[hospital_max_price]': Number(
                                            elw1TaxSelect.value
                                        ),
                                        'vehicle[hospital_max_distance]': Number(
                                            elw1DistanceSelect.value
                                        ),
                                        'vehicle[hospital_free_space]': Number(
                                            elw1FreeSelect.value
                                        ),
                                    }),
                            });
                        });
                    },
                    [reGetVehicles]
                );

                elw1TabPane.append(
                    elw1Form,
                    'Leider ist aktuell nicht feststellbar, welche Fahrzeuge neu konfiguriert werden müssen, daher werden alle Fahrzeuge konfiguriert und unter falsch gelistet.',
                    elw1ListWrapper
                );
                tabContent.append(elw1TabPane);
                // endregion

                // region FuStW (DGL)
                const { tab: fustwTab, tabPane: fustwTabPane } = createTab(
                    'FuStW (DGL)',
                    'fustw'
                );
                tabList.append(fustwTab);

                const { label: fustwDglEnabledLabel, checkbox: fustwDglEnabledCheckbox } =
                    createCheckbox(
                        'Sprechwünsche automatisch bearbeiten?',
                        'fustwDglEnabled'
                    );
                fustwDglEnabledCheckbox.checked = true;
                const { label: fustwDglOwnLabel, checkbox: fustwDglOwnCheckbox } =
                    createCheckbox('Nur eigene Zellen?', 'fustwDglOwn');
                const {
                    label: fustwDglOwnSettingsLabel,
                    checkbox: fustwDglOwnSettingsCheckbox,
                } = createCheckbox('Allgemeine Einstellung?', 'fustwDglOwnSettings');
                const [fustwDglTaxSelect] = createSelect(
                    'fustwDglTax',
                    'Maximale Verbandsabgabe',
                    new Array(6).fill(1).map((_, i) => ({
                        value: (i * 10).toString(),
                        text: i ? percent(i / 10) : 'Kostenlos',
                    }))
                );
                const [fustwDglDistanceSelect] = createSelect(
                    'fustwDglDistance',
                    'Maximale Entfernung',
                    [1, 5, 20, 50, 100, 200].map(i => ({
                        value: i.toString(),
                        text: `${i}\xa0km`,
                    }))
                );
                const [fustwDglFreeSelect] = createSelect(
                    'fustwDglFree',
                    'Plätze freilassen',
                    [0, 1, 2, 3, 4, 5]
                );
                const fustwDglDelay = document.createElement('input');
                fustwDglDelay.type = 'number';
                fustwDglDelay.classList.add('flex-grow-1', 'form-control', 'w-100');
                fustwDglDelay.min = '0';
                fustwDglDelay.max = '240';
                fustwDglDelay.placeholder = fustwDglDelay.title =
                    'Verzögerung in Minuten (leer = globaler Standardwert)';

                fustwDglEnabledCheckbox.addEventListener('change', () => {
                    [
                        fustwDglOwnCheckbox,
                        fustwDglOwnSettingsCheckbox,
                        fustwDglTaxSelect,
                        fustwDglDistanceSelect,
                        fustwDglFreeSelect,
                        fustwDglDelay,
                    ].forEach(el => (el.disabled = !fustwDglEnabledCheckbox.checked));
                });

                const [fustwDglForm, fustwDglListWrapper] = createTabPaneContent(
                    'Korrekt konfigurierte FuStW (DGL): %s Fahrzeuge',
                    'Falsch konfigurierte FuStW (DGL): %s Fahrzeuge',
                    [
                        fustwDglEnabledLabel,
                        fustwDglOwnLabel,
                        fustwDglOwnSettingsLabel,
                        fustwDglTaxSelect,
                        fustwDglDistanceSelect,
                        fustwDglFreeSelect,
                        fustwDglDelay,
                    ],
                    (correctList, wrongList) => {
                        if (
                            fustwDglEnabledCheckbox.checked &&
                            (fustwDglTaxSelect.value === '-1' ||
                                fustwDglDistanceSelect.value === '-1' ||
                                fustwDglFreeSelect.value === '-1')
                        ) {
                            return fustwDglListWrapper.after(selectionHint);
                        }
                        selectionHint.remove();

                        const fustwDglVehicles = vehicles.filter(
                            ({ vehicle_type }) => vehicle_type === 103
                        );

                        fustwDglVehicles.forEach(vehicle => {
                            const link = createLink(
                                `/vehicles/${vehicle.id}`,
                                vehicle.caption
                            );

                            const item = addListGroupItem(
                                wrongList,
                                link,
                                ': ➡️ ',
                                [
                                    fustwDglEnabledCheckbox,
                                    fustwDglOwnCheckbox,
                                    fustwDglOwnSettingsCheckbox,
                                ]
                                    .map(c => (c.checked ? '✅' : '❌'))
                                    .join(''),
                                ` ${fustwDglTaxSelect.value}\xa0%; ${fustwDglDistanceSelect.value}\xa0km; ${fustwDglFreeSelect.value}\xa0Plätze; `,
                                fustwDglDelay.value === '' ?
                                    'Standard-Verzögerung'
                                :   `${fustwDglDelay.value}\xa0min`
                            );

                            currentWrongList.set(vehicle.id, {
                                ...item,
                                updateFn: () =>
                                    editVehicle(vehicle.id, {
                                        'vehicle[use_general_transport_settings]': Number(
                                            fustwDglOwnSettingsCheckbox.checked
                                        ),
                                        'vehicle[vehicle_extra_information_attributes][police_cell_automatic]':
                                            Number(fustwDglEnabledCheckbox.checked),
                                        'vehicle[vehicle_extra_information_attributes][police_cell_own]':
                                            Number(fustwDglOwnCheckbox.checked),
                                        'vehicle[vehicle_extra_information_attributes][police_cell_max_price]':
                                            Number(fustwDglTaxSelect.value),
                                        'vehicle[vehicle_extra_information_attributes][police_cell_max_distance]':
                                            Number(fustwDglDistanceSelect.value),
                                        'vehicle[vehicle_extra_information_attributes][police_cell_free_space]':
                                            Number(fustwDglFreeSelect.value),
                                        'vehicle[prisoner_transportation_delay]': Number(
                                            fustwDglDelay.value
                                        ),
                                    }),
                            });
                        });
                    },
                    [reGetVehicles]
                );

                fustwTabPane.append(
                    fustwDglForm,
                    'Leider ist aktuell nicht feststellbar, welche Fahrzeuge neu konfiguriert werden müssen, daher werden alle Fahrzeuge konfiguriert und unter falsch gelistet.',
                    fustwDglListWrapper
                );
                tabContent.append(fustwTabPane);
                // endregion

                // region GRTW
                const { tab: grtwTab, tabPane: grtwTabPane } = createTab('GRTW', 'grtw');
                tabList.append(grtwTab);

                const grtwModes = {
                    0: 'Max. 7 leichtverletzte Patienten',
                    1: 'Max. 3 Patienten (auch Schwerverletzte), Notarzt als Besatzung nötig',
                };

                const [grtwModeSelect] = createSelect('grtwMode', 'Modus auswählen', [
                    {
                        value: 0,
                        text: grtwModes[0],
                    },
                    {
                        value: 1,
                        text: grtwModes[1],
                    },
                ]);

                const [grtwForm, grtwListWrapper] = createTabPaneContent(
                    'Korrekt konfigurierte GRTW: %s Fahrzeuge',
                    'Falsch konfigurierte GRTW: %s Fahrzeuge',
                    [grtwModeSelect],
                    (correctList, wrongList) => {
                        if (grtwModeSelect.value === '-1') {
                            return grtwModeSelect.after(selectionHint);
                        }
                        selectionHint.remove();

                        const grtwVehicles = vehicles.filter(
                            ({ vehicle_type }) => vehicle_type === 73
                        );

                        grtwVehicles.forEach(vehicle => {
                            const link = createLink(
                                `/vehicles/${vehicle.id}`,
                                vehicle.caption
                            );

                            const item = addListGroupItem(
                                wrongList,
                                link,
                                ': ➡️ ',
                                grtwModes[grtwModeSelect.value]
                            );

                            currentWrongList.set(vehicle.id, {
                                ...item,
                                updateFn: () =>
                                    editVehicle(vehicle.id, {
                                        'vehicle[vehicle_mode]': Number(
                                            grtwModeSelect.value
                                        ),
                                    }),
                            });
                        });
                    },
                    [reGetVehicles]
                );

                grtwTabPane.append(
                    grtwForm,
                    'Leider ist aktuell nicht feststellbar, welche Fahrzeuge neu konfiguriert werden müssen, daher werden alle Fahrzeuge konfiguriert und unter falsch gelistet.',
                    grtwListWrapper
                );
                tabContent.append(grtwTabPane);
                // endregion

                // region Zugfahrzeuge
                const { tab: towingTab, tabPane: towingTabPane } = createTab(
                    'Zugfahrzeuge',
                    'towing'
                );
                tabList.append(towingTab);
                tabContent.append(towingTabPane);

                const trailers = Object.keys(types).filter(v => types[v]?.isTrailer);

                const [trailerSelect] = createSelect(
                    '',
                    'Anhänger auswählen',
                    trailers.map(v => ({
                        value: v,
                        text: types[v].caption,
                    }))
                );

                const { label: randomTowingLabel, checkbox: randomTowingCheckbox } =
                    createCheckbox('Zufälliges Zugfahrzeug?', 'randomTowing');
                randomTowingCheckbox.addEventListener('change', () => {
                    towingSelect.disabled = randomTowingCheckbox.checked;
                });

             const [towingSelect, towingOption] = createSelect(
                    '',
                    'Zugfahrzeug auswählen'
                );
                trailerSelect.addEventListener('change', () => {
                    towingSelect.replaceChildren(towingOption);
                    towingOption.selected = true;
                    if (trailerSelect.value === '-1') return;
                    const trailer = types[trailerSelect.value];
                    trailer?.tractiveVehicles?.forEach(v => {
                        if (types[v]) {
                            towingSelect.append(new Option(types[v].caption, v.toString()));
                        }
                    });
                });

                const [towingForm, towingListWrapper] = createTabPaneContent(
                    'Korrektes Zugfahrzeug: %s Fahrzeuge',
                    'Falsches Zugfahrzeug: %s Fahrzeuge',
                    [trailerSelect, randomTowingLabel, towingSelect],
                    (correctList, wrongList) => {
                        if (
                            trailerSelect.value === '-1' ||
                            (!randomTowingCheckbox.checked && towingSelect.value === '-1')
                        ) {
                            return towingListWrapper.after(selectionHint);
                        }
                        selectionHint.remove();

                        const selectedTrailers = vehicles.filter(
                            ({ vehicle_type }) =>
                                vehicle_type === Number(trailerSelect.value)
                        );
                        usedTowingVehicles.clear();
                        selectedTrailers.forEach(vehicle => {
                            const link = createLink(
                                `/vehicles/${vehicle.id}`,
                                vehicle.caption
                            );
                            const towingVehicle = getTowingVehicle(
                                vehicle,
                                Number(towingSelect.value)
                            );
                            const isCorrect =
                                randomTowingCheckbox.checked ?
                                    vehicle.tractive_random
                                :   !vehicle.tractive_random &&
                                    vehicle.tractive_vehicle_id === towingVehicle?.id;
                            const targetContent =
                                randomTowingCheckbox.checked ? '🎲' : (
                                    createLink(
                                        `/vehicles/${towingVehicle?.id}`,
                                        towingVehicle?.caption
                                    )
                                );
                            const currentContent =
                                vehicle.tractive_random ? '🎲' : (
                                    createLink(
                                        `/vehicles/${vehicle.tractive_vehicle_id}`,
                                        vehicles.find(
                                            ({ id }) => id === vehicle.tractive_vehicle_id
                                        )?.caption
                                    )
                                );

                            const incorrectButNoTowing =
                                !randomTowingCheckbox.checked &&
                                !isCorrect &&
                                !towingVehicle;

                            const item = addListGroupItem(
                                isCorrect ? correctList : wrongList,
                                link,
                                ': ',
                                ...(isCorrect ? [] : [currentContent, ' ➡️ ']),
                                incorrectButNoTowing ?
                                    '⚠️ Kein passendes Zugfahrzeug gefunden!'
                                :   targetContent
                            );

                            if (!isCorrect && !incorrectButNoTowing) {
                                const data = {
                                    'vehicle[tractive_random]': Number(
                                        randomTowingCheckbox.checked
                                    ),
                                };
                                if (towingVehicle) {
                                    data['vehicle[tractive_vehicle_id]'] = towingVehicle.id;
                                }
                                currentWrongList.set(vehicle.id, {
                                    ...item,
                                    updateFn: () => editVehicle(vehicle.id, data),
                                });
                            } else if (!isCorrect && incorrectButNoTowing) {
                                item.badge.textContent = '❌';
                                item.badge.classList.remove('hidden');
                                item.item.classList.add('list-group-item-danger');
                            }
                        });
                    },
                    [reGetVehicles]
                );

                const towingNotice = document.createElement('p');
                towingNotice.textContent =
                    'Die Zugfahrzeugerkennung arbeitet aktuell sehr primitiv und arbeitet größtenteils mit den Namen und vergleicht, ob Anhänger & Zugfahrzeug auf die gleiche (römische oder arabische) Zahl enden. Wenn nein, wird stattdessen das erste Fahrzeug des Types, welches noch nicht verwendet wurde, auf dieser Wache gewählt.';
                if (vehicleTypesFallbackUsed && !trailers.length) {
                    towingNotice.textContent +=
                        ' Hinweis: api.lss-manager.de ist aktuell nicht erreichbar und es liegt noch kein lokaler Cache vor.';
                } else if (vehicleTypesFallbackUsed) {
                    towingNotice.textContent +=
                        ' Hinweis: api.lss-manager.de ist aktuell nicht erreichbar – es wird der zwischengespeicherte Stand verwendet.';
                }

                towingTabPane.append(towingForm, towingNotice, towingListWrapper);
                // endregion

                // region Ausrüstung
                const { tab: equipmentTab, tabPane: equipmentTabPane } = createTab(
                    'Ausrüstung',
                    'equipment'
                );
                tabList.append(equipmentTab);
                tabContent.append(equipmentTabPane);

                const equipmentTypes = new Map();
                equipmentList.forEach(e => {
                    equipmentTypes.set(e.equipment_type, {
                        caption: e.caption,
                        size: e.size,
                    });
                });

                const [equipmentSelect] = createSelect(
                    '',
                    'Ausrüstung auswählen',
                    Array.from(equipmentTypes, ([value, { caption }]) => ({
                        value,
                        text: caption,
                    }))
                );

                const [logisticSelect, logisticOption] = createSelect(
                    '',
                    'Logistik-Fahrzeug auswählen'
                );

                equipmentSelect.addEventListener('change', () => {
                    logisticSelect.replaceChildren(logisticOption);
                    if (equipmentSelect.value === '-1') return;
                    const size = equipmentTypes.get(equipmentSelect.value)?.size ?? 0;
                    const possibleLogistics = Object.entries(types).filter(
                        ([_, v]) => (v?.equipmentCapacity ?? 0) >= size
                    );
                    possibleLogistics.forEach(([id, vType]) =>
                        logisticSelect.append(new Option(vType.caption, id.toString()))
                    );
                });

                const [equipmentForm, equipmentListWrapper] = createTabPaneContent(
                    'Korrektes Logistikfahrzeug: %s Ausrüstungen',
                    'Falsches Logistikfahrzeug: %s Ausrüstungen',
                    [equipmentSelect, logisticSelect],
                    (correctList, wrongList) => {
                        if (
                            equipmentSelect.value === '-1' ||
                            logisticSelect.value === '-1'
                        ) {
                            return equipmentListWrapper.after(selectionHint);
                        }
                        selectionHint.remove();

                        const filteredEquipment = equipmentList.filter(
                            e => e.equipment_type === equipmentSelect.value
                        );

                        filteredEquipment.forEach(e => {
                            const logisticVehicle = vehicles.find(
                                v =>
                                    v.building_id === e.building_id &&
                                    v.vehicle_type === Number(logisticSelect.value)
                            );

                            const isCorrect =
                                logisticVehicle &&
                                logisticVehicle.id === e.assigned_vehicle_id;

                            const currentVehicle = vehicles.find(
                                v => v.id === e.assigned_vehicle_id
                            );
                            const equipmentBuilding = buildings.find(
                                b => b.id === e.building_id
                            );

                            const item = addListGroupItem(
                                isCorrect ? correctList : wrongList,
                                e.caption,
                                ': ',
                                ...(isCorrect ?
                                    []
                                :   [currentVehicle?.caption ?? '', ' ➡️ ']),
                                ...(logisticVehicle ?
                                    [logisticVehicle.caption]
                                :   [
                                        '⚠️  Kein passendes Logistik-Fahrzeug gefunden!',
                                        ...(equipmentBuilding ?
                                            [
                                                createLink(
                                                    `/buildings/${e.building_id}`,
                                                    `(${equipmentBuilding.caption})`
                                                ),
                                            ]
                                        :   []),
                                    ])
                            );

                            if (!isCorrect && logisticVehicle) {
                                currentWrongList.set(e.id, {
                                    ...item,
                                    updateFn: () => assignEquipment(e, logisticVehicle.id),
                                });
                            } else if (!isCorrect && !logisticVehicle) {
                                item.badge.textContent = '❌';
                                item.badge.classList.remove('hidden');
                                item.item.classList.add('list-group-item-danger');
                            }
                        });
                    },
                    [reGetEquipment]
                );

                equipmentTabPane.append(
                    equipmentForm,
                    'Diese Funktion ist zum halbwegs funktionieren gedacht, nicht zum gut aussehen. Bitte verzeihe, wenn Dinge hässlich oder unlogisch wirken oder nicht so richtig sinnvoll funktionieren :)',
                    equipmentListWrapper
                );
                // endregion

                const reloadHint = document.createElement('li');
                reloadHint.style.setProperty('padding', '10px');
                reloadHint.textContent =
                    'Wenn Werte offensichtlich falsch sind, kann es helfen, das Spiel einmal neu zu laden.';
                tabList.append(reloadHint);
                body.append(tabList, tabContent);
            };

            // create a trigger-element
            const triggerLi = document.createElement('li');
            const triggerA = document.createElement('a');
            const triggerImg = document.createElement('img');
            triggerImg.src = GM_getResourceURL('icon');
            triggerImg.width = 24;
            triggerImg.height = 24;
            triggerA.href = '#';
            triggerA.append(triggerImg, '\xa0Zentrale Einstellungen');
            triggerLi.append(triggerA);

            triggerLi.addEventListener('click', async event => {
                event.preventDefault();
                const { body, finish } = createModal();

                await Promise.allSettled([
                    getVehicleTypes(),
                    getVehicles(),
                    getBuildings(),
                    getAllianceBuildings(),
                    getEquipment(),
                    getRoleFlags(),
                ]);

                await fillModal(body);
                finish();
            });

            // insert the trigger-element to the DOM
            /** @type {HTMLLIElement | undefined} */
            document
                .querySelector('#menu_profile + .dropdown-menu > li.divider')
                ?.before(triggerLi);
            triggerLi.classList.add('lsstb-central-settings');
        },
    });

    // ======================================================================
    // NEUES MODUL HINZUFÜGEN – Vorlage (einfach kopieren und ausfüllen):
    //
    // register({
    //     id: 'mein-modul',                      // eindeutig, keine Leerzeichen
    //     name: 'Mein Modul',
    //     description: 'Was es macht.',
    //     where: 'Einsatzfenster',               // nur Anzeige im Panel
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
        let info = store.get('update', null);                  // { t, remote }
        if (!info || Date.now() - info.t > 3 * 36e5) {         // höchstens alle 3 h nachsehen
            try {
                const r = await fetch(CONFIG.updateUrl, { cache: 'no-store' });
                if (!r.ok) throw new Error('HTTP ' + r.status);
                const head = (await r.text()).slice(0, 4000);
                const m = head.match(/@version\s+(\S+)/);
                info = { t: Date.now(), remote: m ? m[1] : null };
                store.set('update', info);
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
    window.LSSToolbox = { modules, running, store, startModule, stopModule, open: () => panelApi.open && panelApi.open() };
})();


