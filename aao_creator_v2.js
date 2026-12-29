// ==UserScript==
// @name         LSS AAO-Generator (Standalone)
// @namespace    https://www.leitstellenspiel.de/
// @version      0.10.2
// @description  Eigenständiger AAO-Generator: Fahrzeugspalten nach Gebäudetyp, Einsätze nach Tag, Varianten gruppiert.
// @author       LSS Toolbox Erweiterung
// @match        https://www.leitstellenspiel.de/*
// @match        https://polizei.leitstellenspiel.de/*
// @match        https://leitstellenspiel.de/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(() => {
  'use strict';
  if (window.top !== window) return;
  const STORAGE_KEY = 'lsstb_aao_generator_standalone_v021';
  const cleanups = [];
  const ctx = {
    get(key, fallback) {
      try { const all = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); return all[key] ?? fallback; }
      catch (_) { return fallback; }
    },
    set(key, value) {
      try { const all = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); all[key] = value; localStorage.setItem(STORAGE_KEY, JSON.stringify(all)); }
      catch (e) { console.warn('[AAO-Generator] Einstellungen konnten nicht gespeichert werden.', e); }
    },
    addStyle(css) { const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style); cleanups.push(() => style.remove()); },
    onCleanup(fn) { cleanups.push(fn); },
    log(...args) { console.info('[LSS AAO-Generator]', ...args); }
  };
  function register(definition) {
    if (!definition || definition.id !== 'aao-generator') return;
    try { definition.init(ctx); }
    catch (error) { console.error('[LSS AAO-Generator] Initialisierung fehlgeschlagen:', error); alert('AAO-Generator konnte nicht gestartet werden. Details stehen in der Browser-Konsole.'); }
  }

  // ======================================================================
  // MODUL 13: AAO-Generator
  // ======================================================================
  register({
    id: 'aao-generator',
    name: 'AAO-Generator',
    description: 'Liest Einsatzkatalog und eigene Wachen/Erweiterungen aus und erstellt einen geprüften AAO-Entwurf.',
    where: 'Fester Startknopf rechts',
    defaultEnabled: true,
    match: () => window.top === window,
    init(ctx) {
      const LINK_ID = 'lsstb-aao-generator-link';
      const MODAL_ID = 'lsstb-aao-generator-modal';

      // Konfiguration laden; alte Struktur (substitutions.fire = []) wird verworfen.
      const defaults = {
        disabledBuildingTypes: [],
        disabledExtensions: [],
        disabledVehicleTypes: [],
        substitutions: { hlf: true, elw2: true, rw: true }
      };
      const stored = ctx.get('config', {}) || {};
      const oldSubs = stored.substitutions && !Array.isArray(stored.substitutions.fire) ? stored.substitutions : {};
      let config = {
        ...defaults,
        ...stored,
        substitutions: { ...defaults.substitutions, ...oldSubs }
      };
      ['disabledBuildingTypes', 'disabledExtensions', 'disabledVehicleTypes'].forEach(k => {
        if (!Array.isArray(config[k])) config[k] = [];
      });

      let data = { missions: [], buildings: [], vehicles: [], vehicleTypes: {}, aaos: [] };
      let busy = false;
      let lastPlan = null, lastReqMap = null; // Ergebnis der letzten Entwurfs-Berechnung

      ctx.addStyle(`
        #${MODAL_ID}{position:fixed;inset:0;z-index:100001;background:rgba(0,0,0,.72);display:none;align-items:center;justify-content:center;padding:2vh 2vw}
        #${MODAL_ID}.open{display:flex}
        #${MODAL_ID} .aao-window{background:#20252b;color:#eee;border:1px solid #59616b;border-radius:8px;width:min(1120px,96vw);max-height:94vh;display:flex;flex-direction:column;box-shadow:0 10px 40px #0009;font:13px Arial,sans-serif}
        #${MODAL_ID} .aao-head{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px solid #48505a}
        #${MODAL_ID} .aao-head h2{font-size:18px;margin:0;color:#fff}
        #${MODAL_ID} .aao-body{padding:14px;overflow:auto}
        #${MODAL_ID} .aao-actions{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 12px}
        #${MODAL_ID} button{background:#3c566e;color:#fff;border:1px solid #607d98;border-radius:4px;padding:7px 11px;cursor:pointer}
        #${MODAL_ID} button.secondary{background:#343a40;border-color:#626a72}
        #${MODAL_ID} button:disabled{opacity:.5;cursor:wait}
        #${MODAL_ID} .aao-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}
        #${MODAL_ID} .vehicle-grid{display:grid;grid-template-columns:repeat(6,minmax(145px,1fr));gap:5px;align-items:start}
        #${MODAL_ID} .vehicle-column{min-width:0;background:#4b4b4b;border:1px solid #666;padding:4px;border-radius:3px}
        #${MODAL_ID} .vehicle-item{display:flex;align-items:center;gap:6px;min-height:29px;padding:2px 5px;margin:2px 0;background:#f7f7f7;color:#17212b;border:1px solid #bbb;border-radius:3px;font:14px Arial,sans-serif}
        #${MODAL_ID} .vehicle-item input{margin:0;flex:0 0 auto}
        #${MODAL_ID} .vehicle-item .vname{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}
        #${MODAL_ID} .vehicle-item .vcount{font-size:11px;color:#444;background:#ddd;border-radius:9px;padding:2px 5px}
        @media(max-width:1100px){#${MODAL_ID} .vehicle-grid{grid-template-columns:repeat(4,minmax(145px,1fr))}}
        @media(max-width:760px){#${MODAL_ID} .vehicle-grid{grid-template-columns:repeat(2,minmax(135px,1fr))}}
        #${MODAL_ID} .aao-card{background:#2b3138;border:1px solid #46505a;border-radius:6px;padding:12px;min-width:0}
        #${MODAL_ID} .aao-card h3{margin:0 0 9px;font-size:14px;color:#fff}
        #${MODAL_ID} .aao-list{max-height:300px;overflow:auto;border:1px solid #454d56;border-radius:4px;padding:5px}
        #${MODAL_ID} label{display:flex;gap:7px;align-items:flex-start;padding:4px 2px;font-weight:normal;margin:0;cursor:pointer}
        #${MODAL_ID} .muted{color:#aeb7c1}
        #${MODAL_ID} .stat{font-size:22px;font-weight:bold;color:#9ed0ff}
        #${MODAL_ID} table{width:100%;border-collapse:collapse;margin-top:8px}
        #${MODAL_ID} th,#${MODAL_ID} td{border-bottom:1px solid #46505a;padding:6px;text-align:left;vertical-align:top}
        #${MODAL_ID} pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#171b20;color:#ffffff;padding:10px;border-radius:4px;max-height:360px;overflow:auto;}
        #${MODAL_ID} .good{color:#8ed49b}
        #${MODAL_ID} .warn{color:#ffd27a}
        #${MODAL_ID} .bad{color:#ff9292}
        #${MODAL_ID} .aao-tabs{display:flex;gap:6px;border-bottom:1px solid #48505a;padding:8px 14px}
        #${MODAL_ID} .aao-tabs button.active{background:#1769aa;border-color:#65a9df}
        #${LINK_ID}{position:fixed!important;right:16px!important;top:45%!important;z-index:2147483000!important;display:block!important;visibility:visible!important;opacity:1!important;background:#1769aa;color:#fff;border:1px solid #65a9df;border-radius:7px;padding:11px 14px;font:600 14px Arial,sans-serif;box-shadow:0 3px 12px #0008;cursor:pointer}
        #${LINK_ID}:hover{background:#2184cf!important}
        #${LINK_ID}:focus{outline:3px solid #fff;outline-offset:2px}
        @media(max-width:760px){#${LINK_ID}{top:auto;right:12px;bottom:18px}}
      `);

      const modal = document.createElement('div');
      modal.id = MODAL_ID;
      modal.innerHTML = `<section class="aao-window"><header class="aao-head"><h2>🧩 LSS Toolbox – AAO-Generator</h2><button class="secondary" data-close>Schließen ×</button></header><nav class="aao-tabs"><button data-tab="setup" class="active">1. Konfiguration</button><button data-tab="preview">2. Einsatzprüfung</button><button data-tab="export">3. Entwurf / Export</button><button data-tab="ingame">4. Ins Spiel übernehmen</button></nav><main class="aao-body"><div data-page="setup"><div class="aao-actions"><button data-load>Spieldaten laden / aktualisieren</button><span class="muted" data-status>Noch nicht geladen.</span></div><section class="aao-card" style="margin-bottom:12px"><h3>Dein Fahrzeugbestand – sortiert nach Fahrzeugtyp</h3><p class="muted">Alle Fahrzeuge aus deinem Account, nach Fahrzeugtyp alphabetisch sortiert. Haken entfernen, wenn ein Fahrzeugtyp bei der AAO-Erstellung nicht berücksichtigt werden soll. Die Zahl zeigt deinen tatsächlichen Bestand.</p><div data-vehicle-inventory class="muted">Bitte zuerst Spieldaten laden.</div></section><div class="aao-grid"><section class="aao-card"><h3>Eigene Wachentypen</h3><div class="muted">Erkannte Wachentypen aus deinem Account. Abgewählte Typen werden bei der Prüfung ignoriert.</div><div class="aao-list" data-buildings>Bitte zuerst Spieldaten laden.</div></section><section class="aao-card"><h3>Erweiterungen / Spezialisierungen</h3><div class="muted">Nur aktive Erweiterungen werden standardmäßig berücksichtigt.</div><div class="aao-list" data-extensions>Bitte zuerst Spieldaten laden.</div></section><section class="aao-card"><h3>Fahrzeug-Ersatzlogik</h3><label><input type="checkbox" data-sub="hlf" ${config.substitutions.hlf!==false?'checked':''}> HLF zählt als LF / Löschfahrzeug</label><label><input type="checkbox" data-sub="elw2" ${config.substitutions.elw2!==false?'checked':''}> ELW 2 zählt als ELW 1</label><label><input type="checkbox" data-sub="rw" ${config.substitutions.rw!==false?'checked':''}> HLF zählt als RW (wenn passend)</label><p class="muted">Diese Regeln beeinflussen die Prüfung und den AAO-Entwurf. Sie ändern keine Fahrzeuge im Spiel.</p></section></div></div><div data-page="preview" hidden><div class="aao-actions"><button data-analyze>Aktuelle Einsatzdaten prüfen</button><span class="muted" data-preview-status>Bitte zuerst Spieldaten laden.</span></div><div class="aao-grid" data-stats></div><section class="aao-card"><h3>Einsätze mit fehlenden Voraussetzungen</h3><div data-missing class="muted">Noch keine Prüfung durchgeführt.</div></section><section class="aao-card" style="margin-top:12px"><h3>Fahrzeuganforderungen (aus Einsatzkatalog)</h3><div data-vehicle-summary class="muted">Noch keine Prüfung durchgeführt.</div></section></div><div data-page="export" hidden><div class="aao-card"><h3>AAO-Entwurf</h3><p class="muted">Der Entwurf enthält die aus den Einsatzdaten ermittelten Anforderungen und deine Konfiguration. Er ist noch kein Import-Link. Der offizielle Import-Link referenziert bereits im Spiel gespeicherte AAO-Einträge; die Spiel-API dokumentiert derzeit nur das Auslesen der AAOs.</p><div class="aao-actions"><button data-build-draft>Entwurf erzeugen</button><button class="secondary" data-download disabled>JSON-Entwurf herunterladen</button><button class="secondary" data-copy disabled>JSON kopieren</button></div><div data-draft-info class="muted">Noch kein Entwurf erzeugt.</div><pre data-json> </pre></div></div><div data-page="ingame" hidden><div class="aao-card"><h3>AAOs ins Spiel übernehmen</h3><p class="muted">Ablauf: 1. Formular analysieren, 2. Liste berechnen, 3. Test mit einer AAO (wird im Spiel angelegt und gegengeprüft), 4. alle anlegen. Gleichnamige AAOs werden übersprungen, außer du setzt den Haken bei „vorhandene überarbeiten“. Dann werden ihre Fahrzeuge komplett durch die berechneten ersetzt; Farbe, Hotkey, Kategorie und Spalte bleiben. Vorher wird eine Sicherung heruntergeladen.</p><div class="aao-actions"><button data-form-analyze>1. AAO-Formular analysieren</button><button class="secondary" data-form-copy disabled>Analyse kopieren</button></div><div data-form-info class="muted">Noch nicht analysiert.</div><div class="aao-actions" style="margin-top:12px"><label><input type="checkbox" data-opt-incomplete> auch unvollständige AAOs anlegen</label><label><input type="checkbox" data-opt-update> vorhandene AAOs mit gleichem Namen überarbeiten</label><label>max. Anzahl <input type="number" min="1" data-opt-limit style="width:80px"></label><button data-aao-plan disabled>2. AAO-Liste berechnen</button></div><div data-aao-summary class="muted"></div><div class="aao-actions"><button data-aao-test disabled>3. Test: 1 AAO speichern und prüfen</button><button data-aao-all disabled>4. Alle speichern</button><button class="secondary" data-aao-stop disabled>Stopp</button></div><pre data-ingame-log> </pre></div></div></main></section>`;
      document.body.appendChild(modal);

      const $ = sel => modal.querySelector(sel);
      const setText = (sel, text, cls = 'muted') => {
        const el = $(sel);
        if (!el) return;
        el.className = cls;
        el.textContent = text;
      };
      const status = (s, cls = 'muted') => setText('[data-status]', s, cls);
      const clean = v => String(v ?? '').replace(/\s+/g, ' ').trim();
      const arr = v => Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.values(v) : []);
      const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
      const getName = b => clean(b.caption || b.name || b.building_type_caption || b.building_type || b.type || 'Unbekannter Wachentyp');
      const getType = b => clean(b.building_type ?? b.building_type_id ?? b.type ?? b.caption ?? b.name ?? 'unknown');
      const getExts = b => [...arr(b.extensions), ...arr(b.specializations)].filter(x => x && typeof x === 'object');
      const enabled = (list, key) => !(Array.isArray(list) ? list : []).includes(key);
      const persist = () => ctx.set('config', config);
      const vehicleTypeId = v => String(v.vehicle_type ?? v.vehicle_type_id ?? v.type_id ?? 'unknown');

      // ------------------------------------------------------------------
      // Fahrzeugbestand anzeigen
      // ------------------------------------------------------------------
      function renderVehicleInventory() {
        const grouped = new Map();
        data.vehicles.forEach(v => {
          const id = vehicleTypeId(v);
          const meta = data.vehicleTypes[id] || data.vehicleTypes[Number(id)] || {};
          const name = clean(meta.caption || meta.name || v.vehicle_type_caption || v.vehicle_type_name || `Fahrzeugtyp ${id}`);
          const entry = grouped.get(id) || { id, name, count: 0 };
          entry.count++;
          grouped.set(id, entry);
        });

        const items = [...grouped.values()].sort((a, b) => a.name.localeCompare(b.name, 'de', { sensitivity: 'base' }));
        if (!items.length) {
          $('[data-vehicle-inventory]').innerHTML = '<span class="muted">Es konnten keine eigenen Fahrzeuge ermittelt werden. Bitte erneut laden; die Fahrzeugliste wird ersatzweise wachenweise abgefragt.</span>';
          return;
        }

        const columns = Array.from({ length: Math.min(6, items.length) }, () => []);
        items.forEach((item, index) => columns[index % columns.length].push(item));

        $('[data-vehicle-inventory]').innerHTML = `<div class="vehicle-grid">${columns.map(col => `<div class="vehicle-column">${col.map(x => `<label class="vehicle-item"><input type="checkbox" data-vehicle-type="${encodeURIComponent(x.id)}" ${!config.disabledVehicleTypes.includes(x.id) ? 'checked' : ''}><span class="vname" title="${esc(x.name)}">${esc(x.name)}</span><span class="vcount">${x.count}</span></label>`).join('')}</div>`).join('')}</div><p class="muted" style="margin:7px 0 0">Fahrzeugtypen: ${items.length} · Fahrzeuge gesamt: ${data.vehicles.length}</p>`;

        modal.querySelectorAll('[data-vehicle-type]').forEach(el => el.addEventListener('change', () => {
          const id = decodeURIComponent(el.dataset.vehicleType);
          config.disabledVehicleTypes = config.disabledVehicleTypes.filter(x => x !== id);
          if (!el.checked) config.disabledVehicleTypes.push(id);
          persist();
        }));
      }

      function renderChoices() {
        const buildings = new Map(), extensions = new Map();

        data.buildings.forEach(b => {
          const type = getType(b), name = getName(b);
          buildings.set(type, { type, name, count: (buildings.get(type)?.count || 0) + 1 });

          getExts(b).forEach(e => {
            const key = clean(e.type || e.caption || e.name);
            if (!key) return;
            const old = extensions.get(key) || { key, name: clean(e.caption || e.name || key), count: 0, active: 0 };
            old.count++;
            if (e.enabled === true || e.active === true || e.available === true) old.active++;
            extensions.set(key, old);
          });
        });

        $('[data-buildings]').innerHTML = [...buildings.values()].sort((a, b) => a.name.localeCompare(b.name, 'de')).map(x => `<label><input type="checkbox" data-building="${encodeURIComponent(x.type)}" ${enabled(config.disabledBuildingTypes, x.type) ? 'checked' : ''}><span>${esc(x.name)} <span class="muted">(${x.count})</span></span></label>`).join('') || '<span class="muted">Keine Wachen erkannt.</span>';

        $('[data-extensions]').innerHTML = [...extensions.values()].sort((a, b) => a.name.localeCompare(b.name, 'de')).map(x => `<label><input type="checkbox" data-extension="${encodeURIComponent(x.key)}" ${enabled(config.disabledExtensions, x.key) ? 'checked' : ''}><span>${esc(x.name)} <span class="muted">(${x.active}/${x.count} aktiv)</span></span></label>`).join('') || '<span class="muted">Keine Erweiterungen erkannt.</span>';

        modal.querySelectorAll('[data-building]').forEach(el => el.addEventListener('change', () => {
          const k = decodeURIComponent(el.dataset.building);
          config.disabledBuildingTypes = config.disabledBuildingTypes.filter(x => x !== k);
          if (!el.checked) config.disabledBuildingTypes.push(k);
          persist();
        }));

        modal.querySelectorAll('[data-extension]').forEach(el => el.addEventListener('change', () => {
          const k = decodeURIComponent(el.dataset.extension);
          config.disabledExtensions = config.disabledExtensions.filter(x => x !== k);
          if (!el.checked) config.disabledExtensions.push(k);
          persist();
        }));
      }

      // ------------------------------------------------------------------
      // Daten laden
      // ------------------------------------------------------------------
      async function getJson(url) {
        const r = await fetch(url, { credentials: 'same-origin', headers: { 'Accept': 'application/json' } });
        if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
        return r.json();
      }

      // Fahrzeuge werden ausschließlich wachenweise geladen (kein Gesamtabruf).
      // Pro Wache: /api/buildings/<id>/vehicles, bei Fehler einmal /api/v2/buildings/<id>/vehicles.
      let vehicleLoadInfo = {};

      async function fetchBuildingVehicles(id) {
        const urls = [`/api/buildings/${id}/vehicles`, `/api/v2/buildings/${id}/vehicles`];
        let lastError = null;
        for (const url of urls) {
          try {
            const response = await getJson(url);
            return { ok: true, list: arr(response?.result ?? response?.vehicles ?? response) };
          } catch (e) { lastError = e.message; }
        }
        return { ok: false, error: lastError, list: [] };
      }

      async function loadVehicles() {
        const buildingIds = data.buildings.map(b => b.id).filter(Boolean);
        const all = [];
        const failed = [];
        const BATCH = 8;
        for (let i = 0; i < buildingIds.length; i += BATCH) {
          status(`Lade Fahrzeuge wachenweise … ${Math.min(i + BATCH, buildingIds.length)}/${buildingIds.length} Wachen, ${all.length} Fahrzeuge`);
          const results = await Promise.all(buildingIds.slice(i, i + BATCH).map(async id => ({ id, ...(await fetchBuildingVehicles(id)) })));
          results.forEach(r => { if (r.ok) all.push(...r.list); else failed.push({ id: r.id, error: r.error }); });
        }

        // Fehlgeschlagene Wachen einmal erneut versuchen (langsamer, einzeln).
        const stillFailed = [];
        for (const f of failed) {
          const r = await fetchBuildingVehicles(f.id);
          if (r.ok) all.push(...r.list); else stillFailed.push({ id: f.id, error: r.error });
        }

        // Doppelte Fahrzeug-IDs entfernen.
        const seen = new Set();
        const unique = all.filter(v => {
          if (v?.id == null) return true;
          if (seen.has(v.id)) return false;
          seen.add(v.id);
          return true;
        });

        vehicleLoadInfo = {
          method: 'pro Wache',
          buildings: buildingIds.length,
          loaded: unique.length,
          failed_buildings: stillFailed.length,
          failed_sample: stillFailed.slice(0, 10)
        };
        if (stillFailed.length) ctx.log('Wachen ohne Fahrzeugliste:', stillFailed.length);
        return unique;
      }

      async function loadData() {
        if (busy) return;
        busy = true;
        $('[data-load]').disabled = true;
        status('Lade Einsatzkatalog, Wachen und Fahrzeugbestand …');

        try {
          const results = await Promise.allSettled([
            getJson('/einsaetze.json'),
            getJson('/api/v2/buildings')
          ]);

          if (results[0].status !== 'fulfilled') throw results[0].reason;
          data.missions = arr(results[0].value);

          if (results[1].status === 'fulfilled') {
            data.buildings = arr(results[1].value?.result ?? results[1].value?.buildings ?? results[1].value);
          } else {
            data.buildings = arr(await getJson('/api/buildings'));
          }

          // Fahrzeugtypen-Namen kommen aus der LSS-Manager-Datenbank.
          try {
            const locale = (window.I18n && I18n.locale) || 'de_DE';
            const types = await fetch(`https://api.lss-manager.de/${locale}/vehicles`).then(r => r.ok ? r.json() : {});
            data.vehicleTypes = types || {};
          } catch (e) {
            data.vehicleTypes = {};
          }

          data.vehicles = await loadVehicles();

          try {
            const a = await getJson('/api/v1/aaos');
            data.aaos = arr(a?.result ?? a);
          } catch (e) {
            data.aaos = [];
          }

          renderChoices();
          renderVehicleInventory();

          const incomplete = (vehicleLoadInfo.failed_buildings || 0) > 0;
          status(`${data.missions.length} Einsätze · ${data.buildings.length} Wachen · ${data.vehicles.length} Fahrzeuge · ${data.aaos.length} vorhandene AAO-Einträge geladen.${incomplete ? ` ACHTUNG: ${vehicleLoadInfo.failed_buildings} Wachen ohne Fahrzeugliste!` : ''}`, incomplete ? 'warn' : 'good');
          $('[data-preview-status]').textContent = 'Daten geladen. Prüfung kann gestartet werden.';
        } catch (e) {
          const msg = 'Fehler beim Laden: ' + e.message;
          status(msg, 'bad');
          setText('[data-draft-info]', msg, 'bad');
          console.error('[LSS-Toolbox:aao-generator]', e);
        } finally {
          busy = false;
          $('[data-load]').disabled = false;
        }
      }

      // ------------------------------------------------------------------
      // Einsatzprüfung
      // ------------------------------------------------------------------
      // Nur echte Fahrzeug-/Personalanforderungen aus "requirements".
      function collectRequirements(m) {
        const req = {};
        const src = m.requirements;
        if (!src || typeof src !== 'object' || Array.isArray(src)) return req;
        Object.entries(src).forEach(([k, v]) => {
          if (typeof v === 'number' && v > 0) req[k] = (req[k] || 0) + v;
        });
        return req;
      }

      function flattenText(obj, out = []) {
        if (obj == null) return out;
        if (typeof obj === 'string' || typeof obj === 'number') out.push(String(obj));
        else if (Array.isArray(obj)) obj.forEach(v => flattenText(v, out));
        else if (typeof obj === 'object') Object.values(obj).forEach(v => flattenText(v, out));
        return out;
      }

      function analyze() {
        if (!data.missions.length) {
          $('[data-preview-status]').textContent = 'Bitte zuerst Daten laden.';
          return;
        }

        const activeBuildings = data.buildings.filter(b => enabled(config.disabledBuildingTypes, getType(b)));
        const missing = [];
        const vehicleTotals = {};
        let relevant = 0;

        data.missions.forEach(m => {
          const req = collectRequirements(m);
          Object.entries(req).forEach(([k, v]) => vehicleTotals[k] = (vehicleTotals[k] || 0) + v);

          const prereq = flattenText(m.prerequisites).join(' ').toLowerCase();
          const categories = arr(m.mission_categories).map(clean);
          const hasBuildingInfo = !!(m.generated_by || categories.length || prereq);

          const matching = activeBuildings.length > 0 && (!hasBuildingInfo || activeBuildings.some(b => {
            const t = (getName(b) + ' ' + getType(b)).toLowerCase();
            return t && (
              prereq.includes(t) ||
              String(m.generated_by || '').toLowerCase().includes(getType(b).toLowerCase()) ||
              categories.some(c => t.includes(c.toLowerCase()) || c.toLowerCase().includes(t))
            );
          }));

          if (matching || !hasBuildingInfo) relevant++;

          const text = flattenText(m.prerequisites).join(' | ');
          const extMentions = [...text.matchAll(/([^|]*?(?:Erweiterung|Spezialisierung)[^|]*)/gi)].map(x => clean(x[1]));
          const disabledMention = extMentions.filter(t => config.disabledExtensions.some(x => t.toLowerCase().includes(x.toLowerCase())));

          if (disabledMention.length) {
            missing.push({
              name: clean(m.name || m.caption || 'Unbekannter Einsatz'),
              reason: 'Deaktivierte Erweiterung: ' + disabledMention.join(', ')
            });
          }
        });

        $('[data-stats]').innerHTML = [
          ['Einsätze gesamt', data.missions.length],
          ['Wachen erkannt', data.buildings.length],
          ['Aktiv berücksichtigt', activeBuildings.length],
          ['Einsätze im Prüfumfang', relevant]
        ].map(([k, v]) => `<section class="aao-card"><div class="muted">${k}</div><div class="stat">${v}</div></section>`).join('');

        $('[data-missing]').innerHTML = missing.length
          ? `<p class="warn">${missing.length} Einsätze haben Anforderungen an deaktivierte Erweiterungen. Das ist ein Hinweis zur Konfiguration, keine vollständige Spiel-Abdeckungsprüfung.</p><table><thead><tr><th>Einsatz</th><th>Hinweis</th></tr></thead><tbody>${missing.slice(0, 200).map(x => `<tr><td>${esc(x.name)}</td><td>${esc(x.reason)}</td></tr>`).join('')}</tbody></table>`
          : '<p class="good">Keine deaktivierten Erweiterungen in den erkannten Voraussetzungen gefunden.</p>';

        const rows = Object.entries(vehicleTotals)
          .sort((a, b) => a[0].localeCompare(b[0]))
          .map(([k, v]) => `<tr><td>${esc(k)}</td><td>${v}</td></tr>`).join('');

        $('[data-vehicle-summary]').innerHTML = rows
          ? `<table><thead><tr><th>Fahrzeug-/Anforderungsschlüssel</th><th>Summe über alle Einsätze*</th></tr></thead><tbody>${rows}</tbody></table><p class="muted">*Summen sind eine Katalogübersicht, keine gleichzeitig benötigte Fahrzeugmenge.</p>`
          : '<span class="muted">Keine Anforderungen gefunden.</span>';

        $('[data-preview-status]').textContent = 'Prüfung abgeschlossen. Unbekannte oder nicht eindeutig zuordenbare Voraussetzungen bleiben als Hinweise erhalten.';
      }

      // ------------------------------------------------------------------
      // Fahrzeugvorlage (Gruppe "Allgemein", Spalten 0-5)
      // ------------------------------------------------------------------
      const generalTemplate = [
        ['01 ELW','02 DLK','03 HLF','04 Schlauch','05 GW-A','06 GW-ÖL','07 Messtechnik','08 Dekon','09 Gefahrgut','10 GW-Höhe','11 FWK','12 Drohne','13 Lüfter','14 NEA50 FW LA'],
        ['01 FLF','02 RetTrep','03 GW-Werk','04 TM50','05 TrubLö','06 ULF','07 Sonderlösch','08 Taucher','09 WassRett+Boot'],
        ['01 KTW','02 KTW-B','03 RTW','04 NAW','05 LNA','06 OrgL','07 GRTW','08a ITH','08 RTH','09 SEG-ELW','10 RettHund','11 GW-SAN','12 Drohne','13 GW-Betreu','14 GW-Verpfleg','15 GW-TeSi + Anh-TeSi','16 LKW Technik + NEA-50','17 MTW TeSi'],
        ['01 FuStW','02 Zivil_Streife','03 K9','04 Moped','05 DGL','06 PolHeli','07 PolHeli ALB','08 FüKw','09 LeBefKW','10 GruKW','11 GefKW','12 WaWe','13 LauKW','14 SEK-Zug','15 MEK-Zug','16 ReitStaff Groß','17 ZugFahr-Pferd'],
        ['01 GKW','02 MTW-TZ','03 MzGW (FGr N)','04 BRmG R','05 DLE','06 SchwPu','07 Anh-7','08 RettHund','09 NEA50','10 NEA200','11 Taucher','12 THW-Wasserrettung','13 WaRett-Ergänzung','14 Anh FüLa + FüKomKw','15 FüKW','16 FmKW','17 MTW-FGr K','18 THW-Drohne','19 MzGW SB'],
        ['01 Brand 1','02 Kleinalarm Pol','03 Person hinter Tür','04 SEG+NAW','05 SEG+RTH','06 ManV 20 (seg/org/lna/naw)','07 NAW 20','08 RTW 20','09 Kleinalarm','10 Kleinalarm+RD']
      ];

      const generalColumnNames = [
        'Feuerwehr',
        'FW-Sondereinheiten',
        'Rettungsdienst / SEG',
        'Polizei / BePol',
        'THW',
        'Grundzüge'
      ];

      const norm = v => clean(v).toLocaleLowerCase('de').replace(/[^a-z0-9äöüß]+/g, '');

      // Grundspalte nach numerischem Gebäudetyp (building_type aus der API).
      // Nicht aufgeführte Typen landen in Spalte 5 und werden in diagnostics gemeldet.
      const COLUMN_BY_BUILDING_TYPE = {
        0: 0, 1: 0, 18: 0,                                   // Feuerwache, Feuerwehrschule, Kleinwache
        2: 2, 3: 2, 4: 2, 5: 2, 12: 2, 20: 2, 21: 2,         // Rettungswache, Schule, Krankenhaus, RTH, SEG, Klein, Hunde
        6: 3, 8: 3, 11: 3, 13: 3, 17: 3, 19: 3, 24: 3,       // Polizei-Typen
        9: 4, 10: 4,                                         // THW
        15: 1                                                // Wasserrettung
      };

      function getBuildingTypeId(b) {
        const t = Number(b?.building_type ?? b?.building_type_id);
        return Number.isFinite(t) ? t : null;
      }

      function getVehicleBuildingId(vehicle) {
        const value = vehicle.building_id ?? vehicle.buildingId ?? vehicle.building?.id ??
          vehicle.building?.building_id ?? vehicle.station_id ?? vehicle.stationId ??
          vehicle.school_building_id ?? vehicle.buildingID ?? vehicle.building;
        if (value && typeof value === 'object') return String(value.id ?? value.building_id ?? value.uuid ?? '');
        return String(value ?? '');
      }

      function buildingDescription(building) {
        if (!building) return '';
        return [building.caption, building.name, building.building_type_caption,
          building.building_type_name, building.building_type_title, building.type_name,
          building.building_type, building.type_caption, building.type].filter(x => x !== undefined && x !== null)
          .map(x => typeof x === 'object' ? (x.caption || x.name || x.title || x.id || '') : String(x))
          .join(' ').toLocaleLowerCase('de');
      }

      function baseColumnForBuilding(building) {
        const t = getBuildingTypeId(building);
        if (t === null) return 5;
        return COLUMN_BY_BUILDING_TYPE[t] ?? 5;
      }

      function vehicleExceptionColumn(name) {
        const n = norm(name);
        // Rettungsdienst-Ausnahmen gelten unabhängig vom Standort.
        if (/^(nef|rtw|naw|ktw|ktwtypb|rth|ith)$/.test(n) ||
            /notarzteinsatzfahrzeug|rettungswagen|krankentransportwagen|intensivtransporthubschrauber/.test(n)) return 2;
        // Feuerwehr-Sondereinheiten (Spalte 1 der Vorlage), unabhängig vom Standort.
        if (/^(flf|rettungstreppe|gwwerkfeuerwehr|tm50|turbolöscher|ulfmitlöscharm|slf)$/.test(n)) return 1;
        // Wasserrettung/Taucher einschließlich MTW-OV immer in Spalte 1.
        if (/mtwov|taucher|wasserrett|rettungsboot|mehrzweckboot|\bmzb\b|\brtb\b/.test(n)) return 1;
        return null;
      }

      function fallbackColumnForVehicleName(name) {
        const n = norm(name);
        if (/^(nef|rtw|naw|ktw|ktwtypb|rth|ith)$/.test(n) ||
            /notarzteinsatzfahrzeug|rettungswagen|krankentransportwagen|intensivtransporthubschrauber/.test(n)) return 2;
        if (/^(fustw|dhufkw|dgl|grukw|gekw|lebe?fwkw|wawe|laukw|sek|mek|pol|zivilstreife|k9)/.test(n) ||
            /polizei|hundertschaft|wasserwerfer|beweissicherungs/.test(n)) return 3;
        if (/^(gkw|mtwtz|mzgw|brmgr|dle|schwpu|anhaenger7|anh7|nea50|nea200|fuekom|fukwthw|fmkw|mtwfgr|thwdrohne|anhaengerfue)/.test(n) ||
            /technisches hilfswerk|thw|fachgruppe/.test(n)) return 4;
        if (/mtwov|taucher|wasserrett|rettungsboot|mehrzweckboot|mzb|rtb/.test(n)) return 1;
        if (/flf|rettungstreppe|werkfeuer|sonderloesch|tmb|tm50/.test(n)) return 1;
        if (/^lf|^hlf|^elw|^dlk|^gw|^fwk|^dek|^drehleiter|loesch/.test(n)) return 0;
        return 5;
      }

      function vehicleColumnForRecord(vehicle, building) {
        const name = clean(vehicle.vehicle_type_caption || vehicle.vehicle_type_name ||
          vehicle.name || vehicle.caption || '');
        // 1. Gebäudetyp bestimmt die Grundspalte. Fehlt die Verknüpfung, wird
        //    ersatzweise anhand des Fahrzeugnamens zugeordnet.
        const base = building ? baseColumnForBuilding(building) : fallbackColumnForVehicleName(name);
        // 2. Explizite Fahrzeugausnahmen überschreiben die Grundspalte.
        const exception = vehicleExceptionColumn(name);
        return exception !== null ? exception : base;
      }

      // Grundzüge (Spalte 5): feste Einsatz-Kombinationen aus der Vorlage.
      // [Baustein, Anzahl]; "rd" = NAW oder ITW oder (NEF + RTW); "rthith" = RTH oder ITH.
      const GRUNDZUEGE = {
        '01 Brand 1': [['elw',1],['dlk',1],['hlf',5],['fustw',5],['dgl',1],['segelw',1],['rd',5],['lna',1]],
        '02 Kleinalarm Pol': [['fustw',4],['dhufükw',2],['zivil',2],['dgl',1]],
        '03 Person hinter Tür': [['hlf',1],['segelw',1],['rd',1],['fustw',2],['polmoped',1],['dgl',1]],
        '04 SEG+NAW': [['segelw',1],['rd',1]],
        '05 SEG+RTH': [['segelw',1],['rthith',1]],
        '06 ManV 20 (seg/org/lna/naw)': [['segelw',1],['lna',1],['orgl',1],['rd',20]],
        '07 NAW 20': [['rd',20]],
        '08 RTW 20': [['rtw',20]],
        '09 Kleinalarm': [['hlf',1],['segelw',1],['rd',1],['fustw',1]],
        '10 Kleinalarm+RD': [['hlf',1],['segelw',2],['rd',2],['fustw',1]]
      };

      const ATOM_LABELS = {
        elw:'ELW', dlk:'DLK', hlf:'HLF', fustw:'FuStW', dgl:'DGL', segelw:'SEG-ELW', lna:'LNA',
        orgl:'OrgL', dhufükw:'DHuFüKW', zivil:'Zivilstreife', polmoped:'Polizeimotorrad',
        rtw:'RTW', naw:'NAW', itw:'ITW', nef:'NEF', rth:'RTH', ith:'ITH'
      };

      // Normalisierte Fahrzeugtyp-Namen je Baustein (erster vorhandener Treffer gewinnt).
      function atomNames(key) {
        const m = {
          elw: ['elw1', ...(config.substitutions.elw2 !== false ? ['elw2'] : [])],
          dlk: ['dlk23'], hlf: ['hlf20'], fustw: ['fustw'], dgl: ['fustwdgl'],
          segelw: ['elw1seg'], lna: ['kdowlna'], orgl: ['kdoworgl'], dhufükw: ['dhufükw'],
          zivil: ['zivilstreifenwagen'], polmoped: ['polizeimotorrad'],
          rtw: ['rtw'], naw: ['naw'], itw: ['itw'], nef: ['nef'], rth: ['rth'], ith: ['ith']
        };
        return m[key] || [];
      }

      function resolveAtom(key, typeIndex) {
        for (const n of atomNames(key)) {
          const hit = typeIndex.get(n);
          if (hit) return { role: ATOM_LABELS[key], vehicle_type_id: hit.id, vehicle_type: hit.name, owned: hit.count, available: true };
        }
        return { role: ATOM_LABELS[key] || key, available: false };
      }

      function resolveGrundzug(label, def, typeIndex) {
        if (!def) {
          return { label, kind: 'combination', template: true, definition_missing: true, composition: [] };
        }
        const missing = new Set();
        const composition = def.map(([key, count]) => {
          if (key === 'rd') {
            const options = [['naw'], ['itw'], ['nef', 'rtw']].map(parts => {
              const resolved = parts.map(k => resolveAtom(k, typeIndex));
              return { parts: resolved, available: resolved.every(r => r.available) };
            });
            const available = options.some(o => o.available);
            if (!available) missing.add('RD-Block');
            return { role: 'NAW oder ITW oder NEF+RTW', count, options, available };
          }
          if (key === 'rthith') {
            const options = [['rth'], ['ith']].map(parts => {
              const resolved = parts.map(k => resolveAtom(k, typeIndex));
              return { parts: resolved, available: resolved.every(r => r.available) };
            });
            const available = options.some(o => o.available);
            if (!available) missing.add('RTH/ITH');
            return { role: 'RTH oder ITH', count, options, available };
          }
          const r = resolveAtom(key, typeIndex);
          if (!r.available) missing.add(r.role);
          return { ...r, count };
        });
        return { label, kind: 'combination', template: true, composition, missing_vehicle_types: [...missing] };
      }

      // Vorlagen-Label (normalisiert, ohne Nummer) -> bevorzugte Fahrzeugtyp-Namen (normalisiert), je Spalte.
      // Das sind Vermutungen aus den Namen; bei Fehlzuordnung hier anpassen.
      const LABEL_ALIASES = {
        0: { schlauch: ['sw1000'] },
        1: { rettrep: ['rettungstreppe'], gwwerk: ['gwwerkfeuerwehr'], trublö: ['turbolöscher'],
             sonderlösch: ['slf'], wassrettboot: ['gwwasserrettung'] },
        2: { ktwb: ['ktwtypb'], segelw: ['elw1seg'], retthund: ['rettungshundefahrzeug'],
             lkwtechniknea50: ['lkwtechniknotstrom'] },
        3: { fükw: ['fükwpolizei'], polheli: ['polizeihubschrauber'], sekzug: ['sekzf'], mekzug: ['mekzf'],
             moped: ['polizeimotorrad'], reitstaffgroß: ['pferdetransportergroß'],
             zugfahrpferd: ['zugfahrzeugpferdetransport'] },
        4: { taucher: ['tauchkraftwagen'], retthund: ['anhhund'], schwpu: ['anhswpu'] }
      };

      function buildGeneralGroup() {
        const buildingsById = new Map(data.buildings.map(b => [String(b.id), b]));
        const grouped = new Map();

        data.vehicles.forEach(vehicle => {
          const id = vehicleTypeId(vehicle);
          if (config.disabledVehicleTypes.includes(id)) return;
          const meta = data.vehicleTypes[id] || data.vehicleTypes[Number(id)] || {};
          const name = clean(meta.caption || meta.name || vehicle.vehicle_type_caption ||
            vehicle.vehicle_type_name || `Fahrzeugtyp ${id}`);
          const building = buildingsById.get(getVehicleBuildingId(vehicle)) || null;
          const column = vehicleColumnForRecord({ ...vehicle, vehicle_type_caption: name }, building);
          const entry = grouped.get(id) || { id, name, count: 0, columnCounts: {} };
          entry.count++;
          entry.columnCounts[column] = (entry.columnCounts[column] || 0) + 1;
          grouped.set(id, entry);
        });

        const values = [...grouped.values()].map(v => {
          const choices = Object.entries(v.columnCounts).sort((a, b) => Number(b[1]) - Number(a[1]));
          // Bei gemischten Standorten gewinnt die häufigste Zuordnung; Gleichstand landet sichtbar in Grundzüge.
          const tied = choices.length > 1 && Number(choices[0][1]) === Number(choices[1][1]);
          return { ...v, column: tied ? 5 : Number(choices[0]?.[0] ?? 5), mixed: choices.length > 1 };
        });

        return generalTemplate.map((labels, column) => {
          const selected = values.filter(v => v.column === column);
          const used = new Set();
          const entries = labels.map(label => {
            if (column === 5) return null; // Grundzüge werden unten als Kombinationen eingesetzt
            const key = norm(label.replace(/^\d+a?\s*/, ''));
            if (!key) return null;
            // Erst exakter Treffer, dann großzügiger (Teilstring) – so wird "KTW" nicht von "KTW Typ B" belegt.
            const free = selected.filter(v => !used.has(v.id));
            const aliasNames = (LABEL_ALIASES[column] || {})[key] || [];
            let aliasHit = null;
            for (const a of aliasNames) { aliasHit = free.find(v => norm(v.name) === a); if (aliasHit) break; }
            const hit = aliasHit || free.find(v => norm(v.name) === key) ||
              free.find(v => {
                const nv = norm(v.name);
                return nv.length >= 3 && (nv.includes(key) || key.includes(nv));
              });
            if (!hit) return null;
            used.add(hit.id);
            return { label, vehicle_type_id: hit.id, vehicle_type: hit.name,
              count: hit.count, template: true, mixed_stations: hit.mixed };
          }).filter(Boolean);

          const extras = selected.filter(v => !used.has(v.id))
            .sort((a, b) => a.name.localeCompare(b.name, 'de', { sensitivity: 'base' }));
          extras.forEach(v => entries.push({
            label: v.name,
            vehicle_type_id: v.id, vehicle_type: v.name, count: v.count,
            template: false, mixed_stations: v.mixed
          }));
          if (column === 5) {
            const typeIndex = new Map(values.map(v => [norm(v.name), v]));
            const combos = labels.map(label => resolveGrundzug(label, GRUNDZUEGE[label] ?? null, typeIndex));
            return { column, category: generalColumnNames[column], entries: [...combos, ...entries] };
          }
          return { column, category: generalColumnNames[column], entries };
        });
      }

      // ------------------------------------------------------------------
      // Einsätze: Kategorie nach erstem Tag, Varianten gruppiert
      // ------------------------------------------------------------------
      const TAG_MAP = {
        fire: 'Feuerwehr',
        airport: 'Flughafenfeuerwehr',
        airport_specialization: 'Flughafenfeuerwehr',
        factory_fire_brigade: 'Werkfeuerwehr',
        ambulance: 'Rettungsdienst',
        seg: 'Rettungsdienst',
        seg_medical_service: 'Rettungsdienst',
        police: 'Polizei',
        riot_police: 'Polizei',
        highway_police: 'Polizei',
        criminal_investigation: 'Polizei',
        thw: 'THW',
        water_rescue: 'Wasserrettung',
        coastal: 'Wasserrettung',
        mountain: 'Bergrettung',
        animal_rescue: 'Tierrettung',
        energy_supply: 'Energieversorgung',
        energy_supply_2: 'Energieversorgung'
      };

      // Der Haupt-Tag steht im Katalog an erster Stelle; der Einsatzname wird nie ausgewertet.
      function missionCategory(m) {
        const tags = arr(m.mission_categories).map(x => clean(typeof x === 'object' ? (x.slug || x.name || '') : x));
        return TAG_MAP[tags[0]] || 'Unzugeordnet';
      }

      // Stufen nach durchschnittlichen Credits (average_credits aus /einsaetze.json):
      //   Mittlere Einsätze: Feuerwehr-Einsätze ab 5.000, Große Einsätze: Feuerwehr ab 7.000,
      //   Großschadenslagen: alle Einsätze ab 10.000 (höchste Stufe gewinnt).
      const TIER_MEDIUM = 5000, TIER_LARGE = 7000, TIER_DISASTER = 10000;
      const FIRE_CATEGORIES = new Set(['Feuerwehr', 'Flughafenfeuerwehr', 'Werkfeuerwehr']);

      const creditsOf = m => Number(m.average_credits ?? m.credits ?? m.additional?.average_credits) || 0;

      function tierCategory(category, credits) {
        if (credits >= TIER_DISASTER) return 'Großschadenslagen';
        if (FIRE_CATEGORIES.has(category)) {
          if (credits >= TIER_LARGE) return 'Große Einsätze';
          if (credits >= TIER_MEDIUM) return 'Mittlere Einsätze';
        }
        return category;
      }

      function isSpecialMission(m) {
        const a = m.additional || {};
        if (a.guard_mission === true || a.date_start || a.date_end) return true;
        const name = clean(m.name || m.caption || m.title).toLowerCase();
        return /sicherheitswache|entschärfung|weltkriegsbombe|bombenentschärfung/.test(name)
          || m.scheduled === true || m.is_scheduled === true
          || m.is_security_watch === true || m.is_planned === true;
      }

      const BULKY_ADDITIONAL_KEYS = ['patient_specialization_ids', 'patient_specialization_captions',
        'patient_specializations', 'filter_id'];

      function slimVariant(m) {
        const additional = {};
        Object.entries(m.additional || {}).forEach(([k, v]) => {
          if (!BULKY_ADDITIONAL_KEYS.includes(k)) additional[k] = v;
        });
        return {
          mission_id: String(m.id ?? m.mission_id ?? ''),
          average_credits: creditsOf(m),
          requirements: collectRequirements(m),
          additional,
          prerequisites: m.prerequisites || {}
        };
      }

      function buildMissionGroups() {
        const categories = [
          'Feuerwehr',
          'Flughafenfeuerwehr',
          'Werkfeuerwehr',
          'Rettungsdienst',
          'Polizei',
          'THW',
          'Wasserrettung',
          'Bergrettung',
          'Tierrettung',
          'Energieversorgung',
          // Stufen nach Credits (siehe tierCategory)
          'Mittlere Einsätze',
          'Große Einsätze',
          'Großschadenslagen'
        ];

        const groups = {};
        categories.forEach(c => groups[c] = { category: c, regular: [], special_right: [], columns: [] });

        // Varianten (225, 225/a, 225/b …) zu einem Basis-Einsatz zusammenfassen.
        const byBase = new Map();
        data.missions.forEach(m => {
          const id = String(m.id ?? m.mission_id ?? '');
          const base = id.split('/')[0] || id;
          const entry = byBase.get(base) || { base, variants: [] };
          entry.variants.push(m);
          byBase.set(base, entry);
        });

        const mapped = [...byBase.values()].map(e => {
          e.variants.sort((a, b) => String(a.id ?? a.mission_id).localeCompare(String(b.id ?? b.mission_id), 'de', { numeric: true }));
          const first = e.variants[0];
          const credits = e.variants.map(creditsOf);
          const creditsMax = Math.max(...credits);
          const sourceCategory = missionCategory(first);
          return {
            name: clean(first.name || first.caption || first.title || 'Unbenannter Einsatz'),
            mission_id: e.base,
            category: tierCategory(sourceCategory, creditsMax),
            source_category: sourceCategory,
            credits_min: Math.min(...credits),
            credits_max: creditsMax,
            special: e.variants.some(isSpecialMission),
            tags: arr(first.mission_categories).map(clean),
            variant_count: e.variants.length,
            variants: e.variants.map(slimVariant)
          };
        });

        mapped.forEach(m => {
          const c = m.category;
          if (c === 'Unzugeordnet') return;
          (m.special ? groups[c].special_right : groups[c].regular).push(m);
        });

        Object.values(groups).forEach(g => {
          g.regular.sort((a, b) => a.name.localeCompare(b.name, 'de', { sensitivity: 'base' }));
          g.special_right.sort((a, b) => a.name.localeCompare(b.name, 'de', { sensitivity: 'base' }));
          for (let i = 0; i < g.regular.length; i += 15) {
            g.columns.push({ column: g.columns.length, missions: g.regular.slice(i, i + 15) });
          }
        });

        return {
          groups,
          unassigned: mapped.filter(m => m.category === 'Unzugeordnet'),
          baseCount: mapped.length
        };
      }

      // ------------------------------------------------------------------
      // Anforderungsschlüssel (einsaetze.json -> requirements) -> Fahrzeugtypen
      // Strikt nach Organisation getrennt: THW-Fahrzeuge (z. B. GKW) zählen nie als LF/HLF.
      // Ersatzregeln gelten nur über die Schalter der Ersatzlogik (hlf, elw2, rw).
      // status: ok = sicher, review = Vermutung (bitte prüfen), unmapped = Bedeutung unklar
      // ------------------------------------------------------------------
      const REQUIREMENT_MAP = {
        // Feuerwehr
        firetrucks: { org:'fire', status:'ok', types:['LF 20'], subs:{ hlf:['HLF 20'] } },
        battalion_chief_vehicles: { org:'fire', status:'ok', types:['ELW 1'], subs:{ elw2:['ELW 2'] } },
        platform_trucks: { org:'fire', status:'ok', types:['DLK 23'] },
        heavy_rescue_vehicles: { org:'fire', status:'review', types:['RW'], subs:{ rw:['HLF 20'] } },
        heavy_rescue: { org:'fire', status:'review', types:['RW'], note:'Unterschied zu heavy_rescue_vehicles unklar' },
        mobile_command_vehicles: { org:'fire', status:'ok', types:['ELW 2'] },
        water_tankers: { org:'fire', status:'review', types:['GW-L2-Wasser','SW 1000'] },
        mobile_air_vehicles: { org:'fire', status:'ok', types:['GW-A'] },
        gwmess: { org:'fire', status:'ok', types:['GW-Messtechnik'] },
        hazmat_vehicles: { org:'fire', status:'ok', types:['GW-Gefahrgut'] },
        hazmat_dekon: { org:'fire', status:'ok', types:['Dekon-P'] },
        gwoil: { org:'fire', status:'ok', types:['GW-Öl'] },
        fwk: { org:'fire', status:'ok', types:['FwK'] },
        ventilation: { org:'fire', status:'ok', types:['GW-Lüfter'] },
        height_rescue_units: { org:'fire', status:'ok', types:['GW-Höhenrettung'] },
        drone: { org:'fire', status:'review', types:['MTF Drohne'], note:'GW-UAS (RD) zählt hier nicht mit' },
        ulf: { org:'fire', status:'ok', types:['ULF mit Löscharm'] },
        turboloescher: { org:'fire', status:'ok', types:['Turbolöscher'] },
        teleskopmast: { org:'fire', status:'ok', types:['TM 50'] },
        gw_werkfeuerwehr: { org:'fire', status:'ok', types:['GW-Werkfeuerwehr'] },
        rettungstreppe: { org:'fire', status:'ok', types:['Rettungstreppe'] },
        arff: { org:'fire', status:'review', types:['FLF'] },
        helicopter_bucket: { org:'fire', status:'review', types:['Außenlastbehälter (allgemein)'] },
        oneof_fire_engine_or_rescue: { org:'fire', status:'review', types:['LF 20','RW'], subs:{ hlf:['HLF 20'] } },
        oneof_fire_engine_or_rescue_or_oil_equipment: { org:'fire', status:'review', types:['LF 20','RW','GW-Öl'], subs:{ hlf:['HLF 20'] } },
        lift: { org:'fire', status:'unmapped', types:[], note:'Bedeutung unklar' },
        brush_truck: { org:'fire', status:'unmapped', types:[], note:'Vegetationsbrand-Fahrzeug, Typ unklar' },
        wildfire_equipment: { org:'fire', status:'unmapped', types:[], note:'Waldbrand-Ausstattung, Typ unklar' },
        pump: { org:'fire', status:'unmapped', types:[], note:'Hochleistungspumpe, Typ unklar' },
        railway_fire: { org:'fire', status:'unmapped', types:[], note:'Schienen-Löschfahrzeug, Typ unklar' },
        animal_rescue: { org:'fire', status:'unmapped', types:[], note:'Tierrettung, Typ unklar' },
        // THW
        thw_gkw: { org:'thw', status:'ok', types:['GKW'] },
        thw_mtwtz: { org:'thw', status:'ok', types:['MTW-TZ'] },
        thw_mzkw: { org:'thw', status:'review', types:['MzGW (FGr N)'], note:'MzGW SB zählt hier nicht mit' },
        thw_brmg_r: { org:'thw', status:'ok', types:['BRmG R'] },
        thw_lkw: { org:'thw', status:'review', types:['LKW K 9','LKW 7 Lkr 19 tm'] },
        thw_dle: { org:'thw', status:'ok', types:['Anh DLE'] },
        thw_command: { org:'thw', status:'review', types:['FüKW (THW)'] },
        thw_command_2: { org:'thw', status:'review', types:['FüKomKW'] },
        thw_command_3: { org:'thw', status:'review', types:['FmKW'] },
        thw_command_4: { org:'thw', status:'review', types:['MTW-FGr K'] },
        thw_command_trailer: { org:'thw', status:'review', types:['Anh FüLa'] },
        disaster_response_technology_equipment: { org:'thw', status:'review', types:['GW-TeSi'] },
        disaster_response_technology_crew: { org:'thw', status:'review', types:['MTW-TeSi'] },
        disaster_response_technology_trailer: { org:'thw', status:'review', types:['Anh TeSi'] },
        water_damage_pump: { org:'thw', status:'review', types:['Anh SwPu'] },
        energy_supply: { org:'thw', status:'review', types:['NEA50','Anh NEA 50','LKW Technik (Notstrom)'] },
        energy_supply_2: { org:'thw', status:'review', types:['NEA200'] },
        thw_bridge_construction_equipment: { org:'thw', status:'unmapped', types:[], note:'Brückenbau, Typ unklar' },
        thw_bridge_construction_crane: { org:'thw', status:'unmapped', types:[], note:'Brückenbau, Typ unklar' },
        thw_bridge_construction_trailer: { org:'thw', status:'unmapped', types:[], note:'Brückenbau, Typ unklar' },
        // Polizei
        police_cars: { org:'police', status:'ok', types:['FuStW'] },
        oneof_police_patrol_or_motorcycle: { org:'police', status:'ok', types:['FuStW','Polizeimotorrad'] },
        oneof_police_patrol_or_civil_patrol: { org:'police', status:'ok', types:['FuStW','Zivilstreifenwagen'] },
        oneof_police_patrol_or_civil_patrol_or_motorcycle: { org:'police', status:'ok', types:['FuStW','Zivilstreifenwagen','Polizeimotorrad'] },
        civil_patrolcar: { org:'police', status:'ok', types:['Zivilstreifenwagen'] },
        police_motorcycle: { org:'police', status:'ok', types:['Polizeimotorrad'] },
        police_service_group_leader: { org:'police', status:'ok', types:['FuStW (DGL)'] },
        grukw: { org:'police', status:'ok', types:['GruKw'] },
        lebefkw: { org:'police', status:'ok', types:['leBefKw'] },
        fukw: { org:'police', status:'review', types:['FüKW (Polizei)'] },
        gefkw: { org:'police', status:'ok', types:['GefKw'] },
        wasserwerfer: { org:'police', status:'ok', types:['WaWe 10'] },
        k9: { org:'police', status:'review', types:['DHuFüKW'] },
        police_helicopters: { org:'police', status:'ok', types:['Polizeihubschrauber'] },
        police_horse: { org:'police', status:'review', types:['Pferdetransporter groß'], note:'braucht evtl. zusätzlich Zugfahrzeug Pferdetransport' },
        police_speaker: { org:'police', status:'review', types:['LauKw'] },
        mek: { org:'police', status:'review', types:['MEK - ZF','MEK - MTF'] },
        sek: { org:'police', status:'review', types:['SEK - ZF','SEK - MTF'] },
        highway_police: { org:'police', status:'unmapped', types:[], note:'Autobahnpolizei, Typ unklar' },
        // Rettungsdienst / SEG
        ambulances: { org:'rd', status:'review', types:['RTW'], note:'KTW/KTW Typ B nur bei allow_ktw_*-Flags im Einsatz' },
        gw_san: { org:'rd', status:'ok', types:['GW-San'] },
        seg_elw: { org:'rd', status:'ok', types:['ELW 1 (SEG)'] },
        rescue_dog_units: { org:'rd', status:'review', types:['Rettungshundefahrzeug','Anh Hund'] },
        // Wasserrettung
        boats: { org:'water', status:'review', types:['MZB'] },
        diver_units: { org:'water', status:'review', types:['GW-Taucher','Tauchkraftwagen'] },
        oneof_coastal_rescue_boat_or_boat_large: { org:'water', status:'unmapped', types:[], note:'Seenotrettung, Typ unklar' },
        coastal_boat_large: { org:'water', status:'unmapped', types:[], note:'Seenotrettung, Typ unklar' },
        coastal_helicopter: { org:'water', status:'unmapped', types:[], note:'Seenotrettung, Typ unklar' },
        // Bergrettung
        mountain: { org:'mountain', status:'unmapped', types:[], note:'Bergrettung, Typ unklar' },
        mountain_equipment: { org:'mountain', status:'unmapped', types:[], note:'Bergrettung, Typ unklar' },
        mountain_command: { org:'mountain', status:'unmapped', types:[], note:'Bergrettung, Typ unklar' },
        mountain_atv: { org:'mountain', status:'unmapped', types:[], note:'Bergrettung, Typ unklar' },
        mountain_snow: { org:'mountain', status:'unmapped', types:[], note:'Bergrettung, Typ unklar' },
        mountain_height_rescue: { org:'mountain', status:'unmapped', types:[], note:'Bergrettung, Typ unklar' }
      };

      // Keine Fahrzeuganforderungen, sondern Mengen/Bedingungen.
      const META_KEYS = new Set(['foam_needed', 'water_needed', 'min_pump_speed', 'possible_patient',
        'possible_patient_min', 'care_affected_people_min', 'care_affected_people_max', 'duration']);

      function ownedVehicleTypes() {
        const grouped = new Map();
        data.vehicles.forEach(v => {
          const id = vehicleTypeId(v);
          if (config.disabledVehicleTypes.includes(id)) return;
          const meta = data.vehicleTypes[id] || data.vehicleTypes[Number(id)] || {};
          const name = clean(meta.caption || meta.name || v.vehicle_type_caption ||
            v.vehicle_type_name || `Fahrzeugtyp ${id}`);
          const entry = grouped.get(id) || { id, name, count: 0 };
          entry.count++;
          grouped.set(id, entry);
        });
        return [...grouped.values()];
      }

      function buildRequirementMap() {
        const byNorm = new Map();
        ownedVehicleTypes().forEach(t => {
          const k = norm(t.name);
          if (!byNorm.has(k)) byNorm.set(k, []);
          byNorm.get(k).push(t);
        });

        const usage = {};
        data.missions.forEach(m => Object.keys(collectRequirements(m)).forEach(k => usage[k] = (usage[k] || 0) + 1));

        const map = {};
        Object.keys(usage).sort().forEach(key => {
          if (META_KEYS.has(key)) {
            map[key] = { org: 'meta', status: 'meta', uses: usage[key], options: [] };
            return;
          }
          const def = REQUIREMENT_MAP[key];
          if (!def) {
            map[key] = { org: 'unknown', status: 'unmapped', uses: usage[key], note: 'Schlüssel nicht in der Tabelle', options: [] };
            return;
          }
          const names = [...def.types];
          Object.entries(def.subs || {}).forEach(([flag, list]) => {
            if (config.substitutions[flag] !== false) names.push(...list);
          });
          const options = [];
          names.forEach(n => (byNorm.get(norm(n)) || []).forEach(t =>
            options.push({ vehicle_type_id: t.id, vehicle_type: t.name, owned: t.count })));
          let status = def.status;
          if (!def.types.length) status = 'unmapped';
          else if (!options.length) status = 'not_owned';
          map[key] = { org: def.org, status, uses: usage[key], ...(def.note ? { note: def.note } : {}), options };
        });
        return map;
      }

      function annotateCoverage(plan, reqMap) {
        const bad = new Set(['unmapped', 'not_owned']);
        let variants = 0, withUnresolved = 0;
        const visit = m => m.variants.forEach(v => {
          variants++;
          const un = Object.keys(v.requirements).filter(k => bad.has(reqMap[k]?.status ?? 'unmapped'));
          if (un.length) { v.unresolved_keys = un; withUnresolved++; }
        });
        Object.values(plan.groups).forEach(g => [...g.regular, ...g.special_right].forEach(visit));
        plan.unassigned.forEach(visit);
        return { variants, variants_fully_mapped: variants - withUnresolved, variants_with_unresolved_keys: withUnresolved };
      }

      // ------------------------------------------------------------------
      // Entwurf
      // ------------------------------------------------------------------
      async function buildDraft() {
        const info = $('[data-draft-info]');

        // Einsätze sind vor den Fahrzeugen da: ein Entwurf mittendrin hielte alles für "nicht vorhanden"
        if (busy) {
          setText('[data-draft-info]', 'Spieldaten werden noch geladen – bitte warten.', 'warn');
          aaoLog('Spieldaten werden noch geladen – bitte warten.');
          return null;
        }
        if (!data.missions.length) {
          setText('[data-draft-info]', 'Lade zuerst Spieldaten …');
          await loadData();
        }
        if (!data.missions.length) {
          setText('[data-draft-info]', 'Keine Einsatzdaten geladen. Details siehe Browser-Konsole (F12).', 'bad');
          return null;
        }

        const missionPlan = buildMissionGroups();
        const requirementMap = buildRequirementMap();
        const coverage = annotateCoverage(missionPlan, requirementMap);
        lastPlan = missionPlan;
        lastReqMap = requirementMap;
        const statusCounts = Object.values(requirementMap).reduce((o, r) => { o[r.status] = (o[r.status] || 0) + 1; return o; }, {});

        const buildingTypeCounts = data.buildings.reduce((o, b) => {
          const k = String(b.building_type ?? b.building_type_id ?? 'unbekannt');
          o[k] = (o[k] || 0) + 1;
          return o;
        }, {});
        const unmappedBuildingTypes = Object.keys(buildingTypeCounts)
          .filter(k => !(Number(k) in COLUMN_BY_BUILDING_TYPE));

        const draft = {
          format: 'lsstb-aao-draft-v4',
          generator_version: '0.9.0',
          created_at: new Date().toISOString(),
          source: {
            missions: '/einsaetze.json',
            buildings: '/api/v2/buildings',
            aaos: '/api/v1/aaos'
          },
          note: 'Strukturierter AAO-Entwurf. Noch kein echter Spiel-Import-Link; vorhandene AAOs werden nicht verändert. Fahrzeugspalten: Gebäudetyp zuerst, danach RD-/Wasserrettungs-Ausnahmen. Einsätze: Haupt-Tag, Varianten gruppiert. Spalte 5 (Grundzüge): feste Kombinationen mit aufgelösten Fahrzeugtypen.',
          configuration: config,
          general_group: {
            name: 'Allgemein',
            vehicle_columns: buildGeneralGroup(),
            reserved_columns: [6, 7]
          },
          requirement_map: requirementMap,
          mission_categories: missionPlan.groups,
          unassigned_missions: missionPlan.unassigned,
          existing_aao_count: data.aaos.length,
          mission_count: data.missions.length,
          mission_base_count: missionPlan.baseCount,
          diagnostics: {
            vehicles_without_building_link: data.vehicles.filter(v => !getVehicleBuildingId(v)).length,
            buildings_without_recognized_name: data.buildings.filter(b => !buildingDescription(b)).length,
            credit_tiers: {
              variants_with_credits: data.missions.filter(m => creditsOf(m) > 0).length,
              mittlere_einsaetze: missionPlan.groups['Mittlere Einsätze'].regular.length + missionPlan.groups['Mittlere Einsätze'].special_right.length,
              grosse_einsaetze: missionPlan.groups['Große Einsätze'].regular.length + missionPlan.groups['Große Einsätze'].special_right.length,
              grossschadenslagen: missionPlan.groups['Großschadenslagen'].regular.length + missionPlan.groups['Großschadenslagen'].special_right.length
            },
            requirement_keys: statusCounts,
            requirement_coverage: coverage,
            requirement_keys_unresolved: Object.entries(requirementMap)
              .filter(([, r]) => r.status === 'unmapped' || r.status === 'not_owned')
              .map(([k, r]) => ({ key: k, status: r.status, uses: r.uses }))
              .sort((a, b) => b.uses - a.uses),
            vehicle_load: vehicleLoadInfo,
            vehicles_loaded: data.vehicles.length,
            building_types: buildingTypeCounts,
            building_types_unmapped: unmappedBuildingTypes,
            mission_category_tags: [...new Set(data.missions.flatMap(m => arr(m.mission_categories).map(x => clean(x))))].sort()
          }
        };

        if (!draft.diagnostics.credit_tiers.variants_with_credits) {
          ctx.log('Warnung: im Einsatzkatalog wurden keine Credits (average_credits) gefunden – Stufen bleiben leer.');
        }
        const json = JSON.stringify(draft, null, 2);
        $('[data-json]').textContent = json;
        setText('[data-draft-info]',
          `Entwurf erstellt: ${missionPlan.baseCount} Einsätze (${data.missions.length} Varianten), ${missionPlan.unassigned.length} unzugeordnet, ${unmappedBuildingTypes.length} nicht zugeordnete Gebäudetypen. Bitte nicht als direkten Import verstehen.`,
          'good');

        $('[data-download]').disabled = false;
        $('[data-copy]').disabled = false;
        return json;
      }

      // ------------------------------------------------------------------
      // Übernahme ins Spiel: AAOs berechnen und über das Spiel-Formular anlegen
      // ------------------------------------------------------------------
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      let formInfo = null;       // Ergebnis der Formular-Analyse
      let aaoPlan = null;        // berechnete AAO-Liste
      let patternVerified = false;
      let stopRequested = false;
      let running = false;
      const logLines = [];
      const aaoLog = line => {
        logLines.push(line);
        const el = $('[data-ingame-log]');
        el.textContent = logLines.slice(-300).join('\n');
        el.scrollTop = el.scrollHeight;
      };

      // BEGIN-AAO-PLAN
      const patientsOf = v => Number(v.additional?.possible_patient ?? v.requirements?.possible_patient) || 0;

      function fitCaption(base, suffix, max) {
        base = clean(base);
        suffix = suffix || '';
        if (max > 0 && base.length + suffix.length > max) {
          base = base.slice(0, Math.max(1, max - suffix.length - 1)).trim() + '…';
        }
        return base + suffix;
      }

      // Pro Einsatz die Variante mit den meisten Fahrzeugen (danach den meisten Erweiterungen).
      // Einsätze mit mehr als 50 Patienten bekommen den festen Rettungsdienst-Satz.
      function aaoFromMission(m, categoryName, column, ownedFind) {
        const reqMap = lastReqMap;

        const evaluate = v => {
          const counts = {}, extra = {}, unresolved = [];
          const mci = patientsOf(v) > 50;
          const add = (id, n) => { counts[id] = (counts[id] || 0) + n; };

          Object.entries(v.requirements || {}).forEach(([key, count]) => {
            const r = reqMap[key];
            if (!r) { unresolved.push(key); return; }
            if (r.status === 'meta') return;
            if (mci && r.org === 'rd') return;
            if (r.status === 'unmapped' || r.status === 'not_owned' || !r.options.length) { unresolved.push(key); return; }
            // Das Formular zeigt nur einen Teil der Fahrzeugtypen, das Spiel speichert aber jeden Typ
            const best = r.options.slice().sort((a, b) => b.owned - a.owned)[0];
            add(best.vehicle_type_id, count);
          });

          if (mci) {
            const needs = [['ELW 1 (SEG)', 1], ['KdoW-OrgL', 1], ['KdoW-LNA', 1], ['RTW', 20], ['RTH', 2]];
            if (!formInfo?.rdField) needs.push(['NEF', 20], ['RTW', 20]);
            needs.forEach(([name, n]) => {
              const t = ownedFind(name);
              if (!t) unresolved.push('RD-Satz: ' + name);
              else add(t.id, n);
            });
            if (formInfo?.rdField) extra[formInfo.rdField] = 20;
          }

          const total = Object.values(counts).reduce((s, n) => s + n, 0);
          return { variant: v.mission_id, counts, extra, unresolved, total, ext: flattenText(v.prerequisites).length, mci };
        };

        const best = m.variants.map(evaluate)
          .sort((a, b) => b.total - a.total || b.ext - a.ext)[0];

        return {
          caption: m.name, mission_id: m.mission_id, category: categoryName, column,
          variant: best.variant, counts: best.counts, extra: best.extra,
          unresolved: best.unresolved, incomplete: best.unresolved.length > 0 || best.total === 0,
          mci: best.mci
        };
      }

      // Unterschiede zwischen berechneter und gespeicherter AAO, leer = gleich
      function aaoDiffs(item, saved) {
        const diffs = sameCounts(item.counts, saved.vehicle_types);
        const extra = {};
        Object.entries(item.extra || {}).forEach(([name, n]) => { extra[name.replace(/^aao\[(.+)\]$/, '$1')] = n; });
        return diffs.concat(sameCounts(extra, saved.vehicle_classes), sameCounts({}, saved.vehicle_type_captions));
      }

      function buildAaoPlan(opts) {
        const ownedMap = new Map(ownedVehicleTypes().map(t => [norm(t.name), t]));
        const ownedFind = n => ownedMap.get(norm(n));
        const existing = new Map();
        data.aaos.forEach(a => {
          const key = clean(a.caption).toLowerCase();
          existing.set(key, [...(existing.get(key) || []), a]);
        });
        const max = formInfo?.captionMax || 0;
        const items = [], skipped = { incomplete: [], existing: [], ambiguous: [] };
        const used = new Set();
        let renamed = 0;

        Object.values(lastPlan.groups).forEach(g => {
          const list = [];
          g.columns.forEach(c => c.missions.forEach(m => list.push([m, c.column])));
          g.special_right.forEach((m, i) => list.push([m, g.columns.length + Math.floor(i / 15)]));

          list.forEach(([m, col]) => {
            const item = aaoFromMission(m, g.category, col, ownedFind);
            if (item.incomplete && !opts.incomplete) { skipped.incomplete.push(item); return; }
            if (!Object.keys(item.counts).length && !Object.keys(item.extra).length) { skipped.incomplete.push(item); return; }
            let cap = fitCaption(item.caption, '', max);
            if (used.has(cap.toLowerCase())) { cap = fitCaption(item.caption, ` (${item.mission_id})`, max); renamed++; }
            used.add(cap.toLowerCase());
            item.caption = cap;
            const same = existing.get(cap.toLowerCase());
            if (same) {
              if (same.length > 1) { skipped.ambiguous.push(item); return; }
              // Unvollständig berechnete Fahrzeuge dürfen nie eine vorhandene AAO ersetzen
              if (!opts.update || item.incomplete || !aaoDiffs(item, same[0]).length) { skipped.existing.push(item); return; }
              item.old = same[0];
            }
            items.push(item);
          });
        });

        const limit = Number(opts.limit) || 0;
        if (limit > 0 && items.length > limit) items.length = limit;
        return { items, skipped, renamed };
      }
      // END-AAO-PLAN

      // --- Formular-Analyse ------------------------------------------------
      async function loadFormDocument(url) {
        const frame = document.createElement('iframe');
        frame.style.cssText = 'position:fixed;left:-99999px;top:0;width:1280px;height:900px;border:0;';
        document.body.appendChild(frame);
        try {
          await new Promise((resolve, reject) => {
            const t = setTimeout(() => reject(new Error('Timeout beim Laden von ' + url)), 25000);
            frame.addEventListener('load', () => { clearTimeout(t); resolve(); }, { once: true });
            frame.src = url;
          });
          await sleep(1500);
          if (!frame.contentDocument) throw new Error('Kein Zugriff auf das Formular');
          return { doc: frame.contentDocument, cleanup: () => frame.remove() };
        } catch (e) { frame.remove(); throw e; }
      }

      function formDefaults(form) {
        const out = [];
        form.querySelectorAll('input,select,textarea').forEach(el => {
          const name = el.getAttribute('name');
          if (!name || el.disabled) return;
          const type = (el.getAttribute('type') || '').toLowerCase();
          if (['submit', 'button', 'file', 'image', 'reset'].includes(type)) return;
          if (el.tagName === 'SELECT') {
            [...el.selectedOptions].forEach(o => out.push([name, o.value]));
            return;
          }
          if (type === 'checkbox' || type === 'radio') { if (el.checked) out.push([name, el.value || 'on']); return; }
          out.push([name, el.value ?? '']);
        });
        return out;
      }

      const TYPE_FIELD = 'vehicle_type_ids[{id}]';
      // Findet das Namensmuster der Fahrzeugtyp-Felder, z. B. aao[vehicle_type_ids][{id}]
      function learnTypeTemplate(names, knownIds) {
        const tally = new Map();
        names.forEach(name => {
          for (const m of name.matchAll(/\d+/g)) {
            if (!knownIds.has(m[0])) continue;
            const tpl = name.slice(0, m.index) + '{id}' + name.slice(m.index + m[0].length);
            if (!tally.has(tpl)) tally.set(tpl, new Set());
            tally.get(tpl).add(m[0]);
          }
        });
        let best = null;
        tally.forEach((ids, tpl) => { if (!best || ids.size > best.ids.size) best = { tpl, ids }; });
        return best;
      }

      const fieldLabel = el => {
        const l = el.labels && el.labels[0] ? el.labels[0].textContent : '';
        if (clean(l)) return clean(l);
        const box = el.closest('td,li,div,tr');
        return clean(box ? box.textContent : '').slice(0, 70);
      };

      async function analyzeAaoForm() {
        if (!data.vehicles.length) await loadData();
        if (!data.vehicles.length) throw new Error('Fahrzeugdaten fehlen – bitte zuerst Spieldaten laden.');

        const { doc, cleanup } = await loadFormDocument('/aaos/new');
        try {
          const form = [...doc.forms].find(f => f.querySelector('[name$="[caption]"],[name="caption"]'));
          if (!form) throw new Error('Kein AAO-Formular unter /aaos/new gefunden.');

          const els = [...form.querySelectorAll('[name]')];
          const names = [...new Set(els.map(e => e.getAttribute('name')))];
          const pick = key => names.find(n => n === key || n.endsWith('[' + key + ']')) || null;
          const elOf = name => els.find(e => e.getAttribute('name') === name);

          const known = new Set([...Object.keys(data.vehicleTypes), ...ownedVehicleTypes().map(t => String(t.id))]);
          // Bekanntes Feldmuster zuerst, sonst aus den Feldnamen lernen
          const typeIds = names.map(x => (x.match(/^vehicle_type_ids\[(\d+)\]$/) || [])[1]).filter(Boolean);
          const learned = typeIds.length ? { tpl: TYPE_FIELD, ids: new Set(typeIds) } : learnTypeTemplate(names, known);
          const owned = ownedVehicleTypes();
          const ownedFound = learned ? owned.filter(t => learned.ids.has(String(t.id))).length : 0;

          const n = { caption: pick('caption'), category: pick('aao_category_id'), column: pick('column_number') || pick('column') };
          const catEl = n.category ? elOf(n.category) : null;
          const colEl = n.column ? elOf(n.column) : null;

          const categoryMap = {};
          if (catEl && catEl.tagName === 'SELECT') [...catEl.options].forEach(o => { if (o.value) categoryMap[norm(o.textContent)] = o.value; });
          const columnValues = colEl && colEl.tagName === 'SELECT' ? [...colEl.options].map(o => o.value) : null;

          const skip = new Set(Object.values(n).filter(Boolean).concat(['authenticity_token', 'utf8', '_method', 'commit']));
          const others = els.filter(e => {
            const nm = e.getAttribute('name');
            const t = (e.getAttribute('type') || '').toLowerCase();
            if (!nm || skip.has(nm) || ['hidden', 'submit', 'button'].includes(t)) return false;
            if (learned && nm.replace(/\d+/, '{id}') === learned.tpl) return false;
            return true;
          }).map(e => ({ name: e.getAttribute('name'), label: fieldLabel(e) }));
          const seenNames = new Set();
          const otherFields = others.filter(o => !seenNames.has(o.name) && seenNames.add(o.name));
          const rd = otherFields.find(o => /naw/i.test(o.label) && /(nef|itw)/i.test(o.label));

          const csrf = (form.querySelector('[name="authenticity_token"]')?.value) ||
            doc.querySelector('meta[name="csrf-token"]')?.content || '';

          formInfo = {
            action: form.action, method: (form.method || 'post').toUpperCase(),
            defaults: formDefaults(form), names: n, template: learned?.tpl || TYPE_FIELD,
            typeIds: learned ? new Set(learned.ids) : new Set(),
            ownedCovered: ownedFound, ownedTotal: owned.length,
            captionMax: elOf(n.caption)?.maxLength > 0 ? elOf(n.caption).maxLength : 60,
            categoryMap, columnValues,
            columnNumeric: colEl && colEl.tagName !== 'SELECT' ? { min: Number(colEl.min) || 0 } : null,
            otherFields, rdField: rd ? rd.name : null, csrf
          };
        } finally { cleanup(); }

        patternVerified = false;
        renderFormInfo();
        return formInfo;
      }

      // Wie viele Fahrzeugtypen das Formular selbst anbietet, ist egal. Ob es klappt, zeigt der Test mit einer AAO.
      function formReady() {
        return !!(formInfo && formInfo.names.caption && formInfo.template && formInfo.csrf);
      }

      function renderFormInfo() {
        const f = formInfo;
        const el = $('[data-form-info]');
        if (!f) { el.textContent = 'Noch nicht analysiert.'; return; }
        const groups = Object.keys(lastPlan?.groups || {});
        const noCat = f.names.category ? groups.filter(g => !(norm(g) in f.categoryMap)) : groups;
        const ready = formReady();
        el.className = ready ? 'good' : 'warn';
        el.innerHTML = [
          `<b>${ready ? 'Formular erkannt – bereit für den Test.' : 'Formular nur teilweise erkannt – bitte Analyse kopieren und mir schicken.'}</b>`,
          `Ziel: ${esc(f.method)} ${esc(f.action)}`,
          `Titel-Feld: <code>${esc(f.names.caption || '—')}</code>${f.captionMax ? ' (max. ' + f.captionMax + ' Zeichen)' : ''}`,
          `Fahrzeugtyp-Felder: <code>${esc(f.template || '—')}</code> – ${f.ownedCovered} von ${f.ownedTotal} deiner Fahrzeugtypen stehen im Formular, die übrigen werden trotzdem gespeichert`,
          `Kategorie-Feld: <code>${esc(f.names.category || '—')}</code>${f.names.category ? ' – im Formular: ' + Object.keys(f.categoryMap).length + ' Kategorien' : ''}`,
          noCat.length ? `<span class="warn">Keine passende AAO-Kategorie für: ${esc(noCat.join(', '))} (diese AAOs landen ohne Kategorie; vorher im Spiel anlegen).</span>` : '',
          `Spalten-Feld: <code>${esc(f.names.column || '—')}</code>${f.columnValues ? ' (' + f.columnValues.length + ' Werte)' : ''}`,
          `Weitere Felder: ${f.otherFields.length}${f.rdField ? ' · Notarzt-Feld erkannt: <code>' + esc(f.rdField) + '</code>' : ' · kein kombiniertes NAW/NEF-Feld erkannt (es werden NEF + RTW einzeln gesetzt)'}`
        ].filter(Boolean).join('<br>');
        $('[data-form-copy]').disabled = false;
        $('[data-aao-plan]').disabled = false;
      }

      // --- Liste berechnen -------------------------------------------------
      async function planAaos() {
        if (!await buildDraft()) return;       // immer neu, sonst gelten geänderte Optionen nicht
        data.aaos = await fetchAaoList();      // immer der aktuelle Stand, sonst entstehen doppelte AAOs
        const opts = { update: $('[data-opt-update]').checked, incomplete: $('[data-opt-incomplete]').checked, limit: $('[data-opt-limit]').value };
        aaoPlan = buildAaoPlan(opts);
        const names = new Map(ownedVehicleTypes().map(t => [String(t.id), t.name]));
        const byCat = {};
        aaoPlan.items.forEach(i => byCat[i.category] = (byCat[i.category] || 0) + 1);
        const rows = aaoPlan.items.slice(0, 25).map(i => `<tr><td>${esc(i.caption)}${i.old ? ' <span class="warn">(überarbeiten)</span>' : ''}</td><td>${esc(i.category)}</td><td>${i.column}</td><td>${esc(Object.entries(i.counts).map(([id, n]) => n + '× ' + (names.get(id) || id)).join(', '))}${i.incomplete ? ' <span class="warn">(unvollständig)</span>' : ''}</td></tr>`).join('');
        $('[data-aao-summary]').className = 'muted';
        $('[data-aao-summary]').innerHTML =
          `<p><b>${aaoPlan.items.length}</b> AAOs bereit · ${aaoPlan.skipped.incomplete.length} wegen fehlender Fahrzeug-Zuordnung ausgelassen · davon ${aaoPlan.items.filter(i => i.old).length} vorhandene werden überarbeitet · ${aaoPlan.skipped.existing.length} vorhandene bleiben unverändert · ${aaoPlan.skipped.ambiguous.length} ausgelassen, weil der Name mehrfach vorkommt · ${aaoPlan.renamed} wegen doppelter Namen mit Einsatz-ID ergänzt</p>` +
          `<p>${Object.entries(byCat).map(([k, v]) => esc(k) + ': ' + v).join(' · ')}</p>` +
          `<table><thead><tr><th>Name</th><th>Kategorie</th><th>Spalte</th><th>Fahrzeuge</th></tr></thead><tbody>${rows}</tbody></table><p class="muted">Vorschau: die ersten 25.</p>`;
        $('[data-aao-test]').disabled = !(formReady() && aaoPlan.items.length);
        $('[data-aao-all]').disabled = !(patternVerified && aaoPlan.items.length);
      }

      // --- Anlegen ---------------------------------------------------------
      function columnValueFor(col) {
        if (formInfo.columnValues && formInfo.columnValues.length) {
          return formInfo.columnValues[Math.min(col, formInfo.columnValues.length - 1)];
        }
        if (formInfo.columnNumeric) return String(formInfo.columnNumeric.min + col);
        return null;
      }

      async function postAao(item) {
        const fd = new FormData();
        formInfo.defaults.forEach(([k, v]) => fd.append(k, v));
        fd.set(formInfo.names.caption, item.caption);
        Object.entries(item.counts).forEach(([id, count]) => fd.set(formInfo.template.replace('{id}', id), String(count)));
        Object.entries(item.extra || {}).forEach(([name, v]) => fd.set(name, String(v)));
        const catValue = formInfo.categoryMap[norm(item.category)];
        if (formInfo.names.category && catValue) fd.set(formInfo.names.category, catValue);
        const colValue = formInfo.names.column ? columnValueFor(item.column) : null;
        if (colValue !== null) fd.set(formInfo.names.column, colValue);
        return sendForm(formInfo.action, fd, formInfo.csrf);
      }

      // Nach dem Speichern leitet das Spiel weiter. Kommt stattdessen wieder das Formular, wurde nichts gespeichert.
      async function sendForm(url, fd, csrf) {
        const r = await fetch(url, { method: 'POST', body: fd, credentials: 'same-origin', headers: csrf ? { 'X-CSRF-Token': csrf } : {}, redirect: 'follow' });
        if (r.ok && r.redirected && !/\/users\/sign_in/.test(r.url)) return r;
        const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
        const reason = [...doc.querySelectorAll('.alert-danger, .has-error, .error, .help-inline')].map(x => clean(x.textContent)).filter(Boolean).slice(0, 3).join(' | ');
        if (!r.ok || reason || doc.querySelector('[name="aao[caption]"]') || r.redirected) {
          throw new Error(`Spiel hat nicht gespeichert (HTTP ${r.status})${reason ? ': ' + reason.slice(0, 300) : ''}`);
        }
        return r;
      }

      // Vorhandene AAO überarbeiten: alles aus ihrem Bearbeiten-Formular übernehmen, nur die Fahrzeuge ersetzen
      async function updateAao(item) {
        const id = item.old.id;
        const page = await fetch(`/aaos/${id}/edit`, { credentials: 'same-origin' });
        if (!page.ok) throw new Error(`Bearbeiten-Seite: HTTP ${page.status}`);
        const doc = new DOMParser().parseFromString(await page.text(), 'text/html');
        const form = [...doc.forms].find(f => f.querySelector('[name="aao[caption]"]'));
        if (!form) throw new Error('Bearbeiten-Formular nicht gefunden');
        const fd = new FormData();
        formDefaults(form).forEach(([k, v]) => fd.append(k, v));
        form.querySelectorAll('input[type="number"][name]').forEach(el => {
          if (el.name !== formInfo.names.column) fd.set(el.name, '0');
        });
        Object.keys(item.old.vehicle_classes || {}).forEach(k => fd.set(`aao[${k}]`, '0'));
        Object.keys(item.old.vehicle_types || {}).forEach(k => fd.set(formInfo.template.replace('{id}', k), '0'));
        Object.keys(item.old.vehicle_type_captions || {}).forEach(k => fd.set(`vehicle_type_caption[${k}]`, '0'));
        Object.entries(item.counts).forEach(([k, n]) => fd.set(formInfo.template.replace('{id}', k), String(n)));
        Object.entries(item.extra || {}).forEach(([name, v]) => fd.set(name, String(v)));
        if (!fd.get('_method')) fd.set('_method', 'patch');
        const csrf = form.querySelector('[name="authenticity_token"]')?.value || doc.querySelector('meta[name="csrf-token"]')?.content || formInfo.csrf;
        await sendForm('/aaos/' + id, fd, csrf);
        const now = await getJson('/api/v1/aaos/' + id);
        const saved = now?.result ?? now;
        const diffs = aaoDiffs(item, saved);
        ['caption', 'color', 'text_color', 'hotkey', 'aao_category_id', 'column'].forEach(k => {
          if (String(saved[k] ?? '') !== String(item.old[k] ?? '')) diffs.push(`${k}: vorher ${item.old[k]}, jetzt ${saved[k]}`);
        });
        if (diffs.length) {
          const e = new Error(`AAO #${id} weicht nach dem Speichern ab: ${diffs.slice(0, 5).join('; ')}`);
          e.stop = true;                      // nicht noch weitere vorhandene AAOs verändern
          throw e;
        }
      }

      // Vor der ersten Änderung vorhandener AAOs: bisherigen Stand als Datei sichern
      let backupDone = null;
      function confirmUpdates() {
        const old = aaoPlan.items.filter(i => i.old && !i.created).map(i => i.old);
        if (!old.length || backupDone === aaoPlan) return true;
        if (!confirm(`${old.length} vorhandene AAOs werden überarbeitet. Ihre bisherigen Fahrzeuge werden komplett ersetzt.\n\nEine Sicherung wird jetzt heruntergeladen. Fortfahren?`)) return false;
        const url = URL.createObjectURL(new Blob([JSON.stringify(old, null, 2)], { type: 'application/json' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = `LSS-AAO-Sicherung-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        backupDone = aaoPlan;
        return true;
      }

      async function fetchAaoList() {
        const res = await getJson('/api/v1/aaos');
        return arr(res?.result ?? res);
      }

      function sameCounts(expected, actualObj) {
        const act = {};
        Object.entries(actualObj || {}).forEach(([k, v]) => { if (Number(v) > 0) act[k] = Number(v); });
        const keys = new Set([...Object.keys(expected), ...Object.keys(act)]);
        const diffs = [];
        keys.forEach(k => { if ((expected[k] || 0) !== (act[k] || 0)) diffs.push(`${k}: erwartet ${expected[k] || 0}, im Spiel ${act[k] || 0}`); });
        return diffs;
      }

      async function deleteAao(id) {
        const fd = new FormData();
        fd.set('_method', 'delete');
        if (formInfo.csrf) fd.set('authenticity_token', formInfo.csrf);
        const r = await fetch('/aaos/' + id, { method: 'POST', body: fd, credentials: 'same-origin', headers: formInfo.csrf ? { 'X-CSRF-Token': formInfo.csrf } : {} });
        return r.ok;
      }

      function setRunning(on) {
        running = on;
        $('[data-aao-test]').disabled = on || !formReady() || !aaoPlan?.items.length;
        $('[data-aao-all]').disabled = on || !patternVerified;
        $('[data-aao-stop]').disabled = !on;
        $('[data-form-analyze]').disabled = on;
        $('[data-aao-plan]').disabled = on || !formInfo;
      }

      async function runTest() {
        if (running || !aaoPlan?.items.length) return;
        // Lieber mit einer neuen AAO testen, die lässt sich bei einem Fehler einfach wieder löschen
        const open = aaoPlan.items.filter(i => !i.created);
        const fresh = open.filter(i => !i.old);
        if (!fresh.length && !confirmUpdates()) return;
        setRunning(true);
        try {
          const item = (fresh.length ? fresh : open).sort((a, b) => Object.keys(b.counts).length - Object.keys(a.counts).length)[0];
          if (!item) { aaoLog('Keine offene AAO für den Test.'); return; }
          if (item.old) {
            aaoLog(`Test: überarbeite "${item.caption}" …`);
            await updateAao(item);
            item.created = true;
            patternVerified = true;
            aaoLog(`OK: AAO #${item.old.id} wurde überarbeitet, die Fahrzeuge stimmen. Jetzt kannst du alle speichern.`);
            return;
          }
          aaoLog(`Test: lege "${item.caption}" an …`);
          const r = await postAao(item);
          aaoLog(`Antwort des Spiels: HTTP ${r.status}`);
          await sleep(1000);
          const list = await fetchAaoList();
          const found = list.filter(a => clean(a.caption).toLowerCase() === item.caption.toLowerCase()).sort((a, b) => b.id - a.id)[0];
          if (!found) { aaoLog('FEHLER: Die AAO wurde nicht angelegt. Bitte Analyse kopieren und mir schicken.'); return; }
          const diffs = sameCounts(item.counts, found.vehicle_types);
          if (!diffs.length) {
            item.created = true;
            patternVerified = true;
            aaoLog(`OK: AAO #${found.id} wurde angelegt, die Fahrzeuge stimmen. Jetzt kannst du alle speichern.`);
          } else {
            aaoLog('FEHLER: Fahrzeuge weichen ab:\n  ' + diffs.slice(0, 8).join('\n  '));
            const deleted = await deleteAao(found.id).catch(() => false);
            aaoLog(deleted ? 'Test-AAO wurde wieder gelöscht.' : `Test-AAO #${found.id} konnte nicht gelöscht werden – bitte im Spiel von Hand löschen.`);
          }
        } catch (e) {
          aaoLog('FEHLER: ' + e.message);
          console.error('[AAO-Generator]', e);
        } finally { setRunning(false); }
      }

      async function runAll() {
        if (running || !patternVerified || !confirmUpdates()) return;
        setRunning(true);
        stopRequested = false;
        const todo = aaoPlan.items.filter(i => !i.created);
        let ok = 0, failed = 0, consecutive = 0;
        try {
          for (let i = 0; i < todo.length; i++) {
            if (stopRequested) { aaoLog('Gestoppt.'); break; }
            try {
              await (todo[i].old ? updateAao(todo[i]) : postAao(todo[i]));
              todo[i].created = true; ok++; consecutive = 0;
            } catch (e) {
              failed++; consecutive++;
              aaoLog(`Fehler bei "${todo[i].caption}": ${e.message}`);
              if (e.stop) { aaoLog('Abbruch, damit keine weiteren vorhandenen AAOs verändert werden. Der alte Stand steht in der Sicherungsdatei.'); break; }
              if (consecutive >= 5) { aaoLog('5 Fehler in Folge – Abbruch.'); break; }
              await sleep(2000);
            }
            if ((i + 1) % 20 === 0 || i === todo.length - 1) aaoLog(`${i + 1}/${todo.length} verarbeitet (${ok} ok, ${failed} Fehler)`);
            await sleep(350);
          }
          aaoLog('Prüfe angelegte AAOs …');
          const list = await fetchAaoList();
          data.aaos = list;
          const byCaption = new Map(list.map(a => [clean(a.caption).toLowerCase(), a]));
          let bad = 0;
          aaoPlan.items.filter(i => i.created).forEach(i => {
            const a = byCaption.get(i.caption.toLowerCase());
            if (!a) { bad++; if (bad <= 10) aaoLog(`Nicht gefunden: ${i.caption}`); return; }
            const d = sameCounts(i.counts, a.vehicle_types);
            if (d.length) { bad++; if (bad <= 10) aaoLog(`Abweichung bei ${i.caption}: ${d[0]}`); }
          });
          aaoLog(bad ? `Fertig mit ${bad} Auffälligkeiten (siehe oben).` : `Fertig: ${ok} AAOs gespeichert und geprüft. Im Spiel jetzt ${list.length} AAOs.`);
        } catch (e) {
          aaoLog('FEHLER: ' + e.message);
          console.error('[AAO-Generator]', e);
        } finally { setRunning(false); }
      }

      // ------------------------------------------------------------------
      // UI-Verdrahtung
      // ------------------------------------------------------------------
      function setPage(name) {
        modal.querySelectorAll('[data-page]').forEach(p => p.hidden = p.dataset.page !== name);
        modal.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
      }

      modal.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => setPage(b.dataset.tab)));

      modal.querySelectorAll('[data-sub]').forEach(el => el.addEventListener('change', () => {
        config.substitutions = config.substitutions || {};
        config.substitutions[el.dataset.sub] = el.checked;
        persist();
      }));

      $('[data-load]').addEventListener('click', loadData);
      $('[data-form-analyze]').addEventListener('click', async () => {
        try {
          setText('[data-form-info]', 'Analysiere AAO-Formular …');
          await analyzeAaoForm();
        } catch (e) {
          setText('[data-form-info]', 'Fehler: ' + e.message, 'bad');
          console.error('[AAO-Generator]', e);
        }
      });
      $('[data-form-copy]').addEventListener('click', async () => {
        if (!formInfo) return;
        const dump = JSON.stringify({ ...formInfo, defaults: formInfo.defaults.map(([k]) => k), typeIds: [...formInfo.typeIds] }, null, 2);
        try { await navigator.clipboard.writeText(dump); aaoLog('Analyse in die Zwischenablage kopiert.'); }
        catch (e) { aaoLog('Kopieren nicht möglich.'); }
      });
      $('[data-aao-plan]').addEventListener('click', () => planAaos().catch(e => aaoLog('FEHLER: ' + e.message)));
      $('[data-aao-test]').addEventListener('click', runTest);
      $('[data-aao-all]').addEventListener('click', runAll);
      $('[data-aao-stop]').addEventListener('click', () => { stopRequested = true; });
      $('[data-analyze]').addEventListener('click', analyze);
      $('[data-build-draft]').addEventListener('click', buildDraft);

      $('[data-download]').addEventListener('click', () => {
        const blob = new Blob([$('[data-json]').textContent], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'LSS-AAO-Generator-Entwurf.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      });

      $('[data-copy]').addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText($('[data-json]').textContent);
          setText('[data-draft-info]', 'JSON in die Zwischenablage kopiert.', 'good');
        } catch (e) {
          setText('[data-draft-info]', 'Kopieren nicht möglich – bitte den Entwurf markieren.', 'warn');
        }
      });

      const close = () => modal.classList.remove('open');
      $('[data-close]').addEventListener('click', close);
      modal.addEventListener('click', e => {
        if (e.target === modal) close();
      });

      // Fester Startknopf: unabhängig von der jeweils verwendeten LSS-Navigation.
      document.getElementById(LINK_ID)?.remove();
      const launcher = document.createElement('button');
      launcher.id = LINK_ID;
      launcher.type = 'button';
      launcher.textContent = '🧩 AAO-Generator';
      launcher.title = 'LSS AAO-Generator öffnen';

      launcher.addEventListener('click', () => {
        modal.classList.add('open');
        if (!data.missions.length) loadData();
      });

      (document.body || document.documentElement).appendChild(launcher);
      ctx.onCleanup(() => {
        launcher.remove();
        modal.remove();
      });

      ctx.log('AAO-Generator 0.10.2 bereit. Daten werden erst nach Öffnen geladen.');
    }
  });

  window.addEventListener('beforeunload', () => {
    for (const cleanup of cleanups.reverse()) {
      try { cleanup(); } catch (_) {}
    }
  }, { once: true });
})();
