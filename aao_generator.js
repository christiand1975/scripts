
// ==UserScript==
// @name         LSS AAO-Generator (Standalone-Test)
// @namespace    https://www.leitstellenspiel.de/
// @version      0.2.1
// @description  Eigenständiger Test des AAO-Generators mit Fahrzeugbestand, Wachen und Erweiterungen.
// @author       LSS Toolbox Erweiterung
// @match        https://www.leitstellenspiel.de/*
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
    // MODUL 13: AAO-Generator (Datenanalyse + Konfiguration + Exportentwurf)
    // ======================================================================
    register({
        id: 'aao-generator',
        name: 'AAO-Generator',
        description: 'Liest Einsatzkatalog und eigene Wachen/Erweiterungen aus und erstellt einen geprüften AAO-Entwurf.',
        where: 'Spielmenü neben Notizen',
        defaultEnabled: true,
        match: () => window.top === window,
        init(ctx) {
            const LINK_ID = 'lsstb-aao-generator-link';
            const MODAL_ID = 'lsstb-aao-generator-modal';
            const saved = ctx.get('config', { disabledBuildingTypes: [], disabledExtensions: [], disabledVehicleTypes: [], substitutions: { fire: ['hlf'], ladder: [], rescue: [], police: [] } });
            let data = { missions: [], buildings: [], vehicles: [], vehicleTypes: {}, aaos: [] };
            let config = saved;
            let busy = false;

            ctx.addStyle(`
              #${MODAL_ID}{position:fixed;inset:0;z-index:100001;background:rgba(0,0,0,.72);display:none;align-items:center;justify-content:center;padding:2vh 2vw}
              #${MODAL_ID}.open{display:flex} #${MODAL_ID} .aao-window{background:#20252b;color:#eee;border:1px solid #59616b;border-radius:8px;width:min(1120px,96vw);max-height:94vh;display:flex;flex-direction:column;box-shadow:0 10px 40px #0009;font:13px Arial,sans-serif}
              #${MODAL_ID} .aao-head{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px solid #48505a}
              #${MODAL_ID} .aao-head h2{font-size:18px;margin:0;color:#fff} #${MODAL_ID} .aao-body{padding:14px;overflow:auto}
              #${MODAL_ID} .aao-actions{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 12px}
              #${MODAL_ID} button{background:#3c566e;color:#fff;border:1px solid #607d98;border-radius:4px;padding:7px 11px;cursor:pointer}
              #${MODAL_ID} button.secondary{background:#343a40;border-color:#626a72} #${MODAL_ID} button:disabled{opacity:.5;cursor:wait}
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
              #${MODAL_ID} .muted{color:#aeb7c1} #${MODAL_ID} .stat{font-size:22px;font-weight:bold;color:#9ed0ff}
              #${MODAL_ID} table{width:100%;border-collapse:collapse;margin-top:8px} #${MODAL_ID} th,#${MODAL_ID} td{border-bottom:1px solid #46505a;padding:6px;text-align:left;vertical-align:top}
              #${MODAL_ID} pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#171b20;padding:10px;border-radius:4px;max-height:360px;overflow:auto}
              #${MODAL_ID} .good{color:#8ed49b} #${MODAL_ID} .warn{color:#ffd27a} #${MODAL_ID} .bad{color:#ff9292}
              #${MODAL_ID} .aao-tabs{display:flex;gap:6px;border-bottom:1px solid #48505a;padding:8px 14px}
              #${MODAL_ID} .aao-tabs button.active{background:#1769aa;border-color:#65a9df}
            `);

            const modal = document.createElement('div'); modal.id = MODAL_ID;
            modal.innerHTML = `<section class="aao-window"><header class="aao-head"><h2>🧩 LSS Toolbox – AAO-Generator</h2><button class="secondary" data-close>Schließen ×</button></header><nav class="aao-tabs"><button data-tab="setup" class="active">1. Konfiguration</button><button data-tab="preview">2. Einsatzprüfung</button><button data-tab="export">3. Entwurf / Export</button></nav><main class="aao-body"><div data-page="setup"><div class="aao-actions"><button data-load>Spieldaten laden / aktualisieren</button><span class="muted" data-status>Noch nicht geladen.</span></div><section class="aao-card" style="margin-bottom:12px"><h3>Dein Fahrzeugbestand – sortiert nach Fahrzeugtyp</h3><p class="muted">Alle Fahrzeuge aus deinem Account, nach Fahrzeugtyp alphabetisch sortiert. Haken entfernen, wenn ein Fahrzeugtyp bei der AAO-Erstellung nicht berücksichtigt werden soll. Die Zahl zeigt deinen tatsächlichen Bestand.</p><div data-vehicle-inventory class="muted">Bitte zuerst Spieldaten laden.</div></section><div class="aao-grid"><section class="aao-card"><h3>Eigene Wachentypen</h3><div class="muted">Erkannte Wachentypen aus deinem Account. Abgewählte Typen werden bei der Prüfung ignoriert.</div><div class="aao-list" data-buildings>Bitte zuerst Spieldaten laden.</div></section><section class="aao-card"><h3>Erweiterungen / Spezialisierungen</h3><div class="muted">Nur aktive Erweiterungen werden standardmäßig berücksichtigt.</div><div class="aao-list" data-extensions>Bitte zuerst Spieldaten laden.</div></section><section class="aao-card"><h3>Fahrzeug-Ersatzlogik</h3><label><input type="checkbox" data-sub="hlf" ${config.substitutions?.hlf!==false?'checked':''}> HLF zählt als LF / Löschfahrzeug</label><label><input type="checkbox" data-sub="elw2" ${config.substitutions?.elw2!==false?'checked':''}> ELW 2 zählt als ELW 1</label><label><input type="checkbox" data-sub="rw" ${config.substitutions?.rw!==false?'checked':''}> HLF zählt als RW (wenn passend)</label><p class="muted">Diese Regeln beeinflussen die Prüfung und den AAO-Entwurf. Sie ändern keine Fahrzeuge im Spiel.</p></section></div></div><div data-page="preview" hidden><div class="aao-actions"><button data-analyze>Aktuelle Einsatzdaten prüfen</button><span class="muted" data-preview-status>Bitte zuerst Spieldaten laden.</span></div><div class="aao-grid" data-stats></div><section class="aao-card"><h3>Einsätze mit fehlenden Voraussetzungen</h3><div data-missing class="muted">Noch keine Prüfung durchgeführt.</div></section><section class="aao-card" style="margin-top:12px"><h3>Fahrzeuganforderungen (aus Einsatzkatalog)</h3><div data-vehicle-summary class="muted">Noch keine Prüfung durchgeführt.</div></section></div><div data-page="export" hidden><div class="aao-card"><h3>AAO-Entwurf</h3><p class="muted">Der Entwurf enthält die aus den Einsatzdaten ermittelten Anforderungen und deine Konfiguration. Er ist noch kein Import-Link. Der offizielle Import-Link referenziert bereits im Spiel gespeicherte AAO-Einträge; die Spiel-API dokumentiert derzeit nur das Auslesen der AAOs.</p><div class="aao-actions"><button data-build-draft>Entwurf erzeugen</button><button class="secondary" data-download disabled>JSON-Entwurf herunterladen</button><button class="secondary" data-copy disabled>JSON kopieren</button></div><div data-draft-info class="muted">Noch kein Entwurf erzeugt.</div><pre data-json> </pre></div></div></main></section>`;
            document.body.appendChild(modal);
            const $ = sel => modal.querySelector(sel);
            const status = (s, cls='muted') => { const el=$('[data-status]'); el.className=cls; el.textContent=s; };
            const clean = v => String(v ?? '').replace(/\s+/g,' ').trim();
            const arr = v => Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.values(v) : []);
            const getName = b => clean(b.caption || b.name || b.building_type_caption || b.building_type || b.type || 'Unbekannter Wachentyp');
            const getType = b => clean(b.building_type || b.building_type_id || b.type || b.caption || b.name || 'unknown');
            const getExts = b => [...arr(b.extensions), ...arr(b.specializations)].filter(x => x && typeof x === 'object');
            const enabled = (list, key) => !list.includes(key);

            const persist = () => ctx.set('config', config);

            const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
            const vehicleTypeId = v => String(v.vehicle_type ?? v.vehicle_type_id ?? v.type_id ?? 'unknown');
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
                const items = [...grouped.values()].sort((a,b) => a.name.localeCompare(b.name, 'de', {sensitivity:'base'}));
                if (!items.length) {
                    $('[data-vehicle-inventory]').innerHTML = '<span class="muted">Es konnten keine eigenen Fahrzeuge ermittelt werden. Bitte erneut laden; die Fahrzeugliste wird ersatzweise wachenweise abgefragt.</span>';
                    return;
                }
                const columns = Array.from({length: Math.min(6, items.length)}, () => []);
                items.forEach((item, index) => columns[index % columns.length].push(item));
                $('[data-vehicle-inventory]').innerHTML = `<div class="vehicle-grid">${columns.map(col => `<div class="vehicle-column">${col.map(x => `<label class="vehicle-item"><input type="checkbox" data-vehicle-type="${encodeURIComponent(x.id)}" ${!(config.disabledVehicleTypes || []).includes(x.id) ? 'checked' : ''}><span class="vname" title="${esc(x.name)}">${esc(x.name)}</span><span class="vcount">${x.count}</span></label>`).join('')}</div>`).join('')}</div><p class="muted" style="margin:7px 0 0">Fahrzeugtypen: ${items.length} · Fahrzeuge gesamt: ${data.vehicles.length}</p>`;
                modal.querySelectorAll('[data-vehicle-type]').forEach(el => el.addEventListener('change', () => {
                    const id = decodeURIComponent(el.dataset.vehicleType);
                    config.disabledVehicleTypes = config.disabledVehicleTypes || [];
                    config.disabledVehicleTypes = config.disabledVehicleTypes.filter(x => x !== id);
                    if (!el.checked) config.disabledVehicleTypes.push(id);
                    persist();
                }));
            }

            function renderChoices() {
                const buildings = new Map(), extensions = new Map();
                data.buildings.forEach(b => {
                    const type=getType(b), name=getName(b); buildings.set(type,{type,name,count:(buildings.get(type)?.count||0)+1});
                    getExts(b).forEach(e => { const key=clean(e.type || e.caption || e.name); if (!key) return; const old=extensions.get(key)||{key,name:clean(e.caption||e.name||key),count:0,active:0}; old.count++; if (e.enabled === true || e.active === true || e.available === true) old.active++; extensions.set(key,old); });
                });
                $('[data-buildings]').innerHTML = [...buildings.values()].sort((a,b)=>a.name.localeCompare(b.name,'de')).map(x=>`<label><input type="checkbox" data-building="${encodeURIComponent(x.type)}" ${enabled(config.disabledBuildingTypes,x.type)?'checked':''}><span>${x.name} <span class="muted">(${x.count})</span></span></label>`).join('') || '<span class="muted">Keine Wachen erkannt.</span>';
                $('[data-extensions]').innerHTML = [...extensions.values()].sort((a,b)=>a.name.localeCompare(b.name,'de')).map(x=>`<label><input type="checkbox" data-extension="${encodeURIComponent(x.key)}" ${enabled(config.disabledExtensions,x.key)?'checked':''}><span>${x.name} <span class="muted">(${x.active}/${x.count} aktiv)</span></span></label>`).join('') || '<span class="muted">Keine Erweiterungen erkannt.</span>';
                modal.querySelectorAll('[data-building]').forEach(el=>el.addEventListener('change',()=>{const k=decodeURIComponent(el.dataset.building);config.disabledBuildingTypes=config.disabledBuildingTypes.filter(x=>x!==k);if(!el.checked)config.disabledBuildingTypes.push(k);persist();}));
                modal.querySelectorAll('[data-extension]').forEach(el=>el.addEventListener('change',()=>{const k=decodeURIComponent(el.dataset.extension);config.disabledExtensions=config.disabledExtensions.filter(x=>x!==k);if(!el.checked)config.disabledExtensions.push(k);persist();}));
            }
            async function getJson(url) { const r=await fetch(url,{credentials:'same-origin',headers:{'Accept':'application/json'}}); if(!r.ok) throw new Error(`${url}: HTTP ${r.status}`); return r.json(); }
            async function loadData() {
                if(busy)return; busy=true; $('[data-load]').disabled=true; status('Lade Einsatzkatalog, Wachen und Fahrzeugbestand …');
                try {
                    const results=await Promise.allSettled([getJson('/einsaetze.json'),getJson('/api/v2/buildings')]);
                    if(results[0].status!=='fulfilled') throw results[0].reason;

                    data.missions=arr(results[0].value);
                    if(results[1].status==='fulfilled') data.buildings=arr(results[1].value?.result ?? results[1].value?.buildings ?? results[1].value);
                    else data.buildings=arr(await getJson('/api/buildings'));

                    // Fahrzeugtypen-Namen kommen aus der LSS-Manager-Datenbank; Bestandsdaten möglichst direkt aus dem Spiel.
                    try {
                        const locale = (window.I18n && I18n.locale) || 'de_DE';
                        const types = await fetch(`https://api.lss-manager.de/${locale}/vehicles`).then(r => r.ok ? r.json() : {});
                        data.vehicleTypes = types || {};
                    } catch(e) { data.vehicleTypes = {}; }

                    try {
                        const own = await getJson('/api/vehicles');
                        data.vehicles = arr(own?.result ?? own?.vehicles ?? own);
                    } catch(e) {
                        // Fallback: Fahrzeugliste jeder eigenen Wache abrufen (funktioniert auch dann, wenn /api/vehicles 503 liefert).
                        const buildingIds = data.buildings.map(b => b.id).filter(Boolean);
                        const batches = [];
                        for (let i=0; i<buildingIds.length; i+=8) {
                            const batch = await Promise.all(buildingIds.slice(i,i+8).map(async id => {
                                try {
                                    const response = await getJson(`/api/buildings/${id}/vehicles`);
                                    return arr(response?.result ?? response?.vehicles ?? response);
                                } catch(err) { return []; }
                            }));
                            batches.push(...batch);
                        }
                        data.vehicles = batches.flat();
                    }
                    try { const a=await getJson('/api/v1/aaos'); data.aaos=arr(a?.result ?? a); } catch(e) { data.aaos=[]; }
                    renderChoices();
                    renderVehicleInventory();
                    status(`${data.missions.length} Einsätze · ${data.buildings.length} Wachen · ${data.vehicles.length} Fahrzeuge · ${data.aaos.length} vorhandene AAO-Einträge geladen.`, 'good');
                    $('[data-preview-status]').textContent='Daten geladen. Prüfung kann gestartet werden.';
                } catch(e) { status('Fehler beim Laden: '+e.message,'bad'); console.error('[LSS-Toolbox:aao-generator]',e); }
                finally { busy=false; $('[data-load]').disabled=false; }
            }
            function collectRequirements(m) {
                const req={};
                const merge=(obj)=>{ if(!obj||typeof obj!=='object'||Array.isArray(obj))return; Object.entries(obj).forEach(([k,v])=>{ if(typeof v==='number' && v>0) req[k]=(req[k]||0)+v; }); };
                merge(m.requirements); merge(m.additional);
                return req;
            }
            function flattenText(obj, out=[]) { if(obj==null)return out; if(typeof obj==='string'||typeof obj==='number')out.push(String(obj)); else if(Array.isArray(obj))obj.forEach(v=>flattenText(v,out)); else if(typeof obj==='object')Object.values(obj).forEach(v=>flattenText(v,out)); return out; }
            function analyze() {
                if(!data.missions.length) { $('[data-preview-status]').textContent='Bitte zuerst Daten laden.'; return; }
                const activeBuildings=data.buildings.filter(b=>enabled(config.disabledBuildingTypes,getType(b)));
                const activeExts=new Set(); activeBuildings.forEach(b=>getExts(b).forEach(e=>{if(e.active===true||e.enabled===true||e.available===true)activeExts.add(clean(e.type||e.caption||e.name));}));
                const missing=[]; const vehicleTotals={}; let relevant=0;
                data.missions.forEach(m=>{
                    const req=collectRequirements(m); Object.entries(req).forEach(([k,v])=>vehicleTotals[k]=(vehicleTotals[k]||0)+v);
                    const prereq=flattenText(m.prerequisites).join(' ').toLowerCase();
                    const categories=arr(m.mission_categories).map(clean);
                    const hasBuildingInfo=!!(m.generated_by || categories.length || prereq);
                    const matching=activeBuildings.length>0 && (!hasBuildingInfo || activeBuildings.some(b=>{const t=(getName(b)+' '+getType(b)).toLowerCase();return t && (prereq.includes(t)||String(m.generated_by||'').toLowerCase().includes(getType(b).toLowerCase())||categories.some(c=>t.includes(c.toLowerCase())||c.toLowerCase().includes(t)));}));
                    if(matching || !hasBuildingInfo) relevant++;
                    const text=flattenText(m.prerequisites).join(' | ');
                    const extMentions=[...text.matchAll(/([^|]*?(?:Erweiterung|Spezialisierung)[^|]*)/gi)].map(x=>clean(x[1]));
                    const disabledMention=extMentions.filter(t=>[...config.disabledExtensions].some(x=>t.toLowerCase().includes(x.toLowerCase())));
                    if(disabledMention.length) missing.push({name:clean(m.name||m.caption||'Unbekannter Einsatz'),reason:'Deaktivierte Erweiterung: '+disabledMention.join(', ')});
                });
                const total=data.missions.length;

                $('[data-stats]').innerHTML=[['Einsätze gesamt',total],['Wachen erkannt',data.buildings.length],['Aktiv berücksichtigt',activeBuildings.length],['Einsätze im Prüfumfang',relevant]].map(([k,v])=>`<section class="aao-card"><div class="muted">${k}</div><div class="stat">${v}</div></section>`).join('');
                $('[data-missing]').innerHTML=missing.length?`<p class="warn">${missing.length} Einsätze haben Anforderungen an deaktivierte Erweiterungen. Das ist ein Hinweis zur Konfiguration, keine vollständige Spiel-Abdeckungsprüfung.</p><table><thead><tr><th>Einsatz</th><th>Hinweis</th></tr></thead><tbody>${missing.slice(0,200).map(x=>`<tr><td>${x.name}</td><td>${x.reason}</td></tr>`).join('')}</tbody></table>`:'<p class="good">Keine deaktivierten Erweiterungen in den erkannten Voraussetzungen gefunden.</p>';
                $('[data-vehicle-summary]').innerHTML=Object.entries(vehicleTotals).sort((a,b)=>a[0].localeCompare(b[0])).map(([k,v])=>`<tr><td>${k}</td><td>${v}</td></tr>`).join('');
                if(Object.keys(vehicleTotals).length) $('[data-vehicle-summary]').innerHTML='<table><thead><tr><th>Fahrzeug-/Anforderungsschlüssel</th><th>Summe über alle Einsätze*</th></tr></thead><tbody>'+ $('[data-vehicle-summary]').innerHTML+'</tbody></table><p class="muted">*Summen sind eine Katalogübersicht, keine gleichzeitig benötigte Fahrzeugmenge.</p>';
                $('[data-preview-status]').textContent='Prüfung abgeschlossen. Unbekannte oder nicht eindeutig zuordenbare Voraussetzungen bleiben als Hinweise erhalten.';
            }
            function buildDraft() {
                const draft={format:'lsstb-aao-draft-v1',created_at:new Date().toISOString(),source:{missions:'/einsaetze.json',buildings:'/api/v2/buildings',aaos:'/api/v1/aaos'},note:'Entwurf zur weiteren Zuordnung. Kein direkt importierbares Spiel-Format und kein Import-Link.',configuration:config,vehicle_inventory:data.vehicles.reduce((acc,v)=>{const id=vehicleTypeId(v);acc[id]=(acc[id]||0)+1;return acc;},{}),existing_aao_count:data.aaos.length,missions:data.missions.map(m=>({name:clean(m.name||m.caption),mission_id:m.id??m.mission_id??null,requirements:collectRequirements(m),additional:m.additional||{},prerequisites:m.prerequisites||{},mission_categories:m.mission_categories||[]}))};
                const json=JSON.stringify(draft,null,2); $('[data-json]').textContent=json; $('[data-draft-info]').textContent=`Entwurf mit ${draft.missions.length} Einsätzen erstellt. Vorhandene AAO-Einträge wurden nur gelesen und nicht verändert.`;
                $('[data-download]').disabled=false; $('[data-copy]').disabled=false; return json;
            }
            function setPage(name) { modal.querySelectorAll('[data-page]').forEach(p=>p.hidden=p.dataset.page!==name); modal.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===name)); }
            modal.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>setPage(b.dataset.tab)));
            modal.querySelectorAll('[data-sub]').forEach(el=>el.addEventListener('change',()=>{config.substitutions=config.substitutions||{};config.substitutions[el.dataset.sub]=el.checked;persist();}));
            $('[data-load]').addEventListener('click',loadData); $('[data-analyze]').addEventListener('click',analyze); $('[data-build-draft]').addEventListener('click',buildDraft);
            $('[data-download]').addEventListener('click',()=>{const blob=new Blob([$('[data-json]').textContent],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='LSS-AAO-Generator-Entwurf.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
            $('[data-copy]').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('[data-json]').textContent);$('[data-draft-info]').textContent='JSON in die Zwischenablage kopiert.';}catch(e){$('[data-draft-info]').textContent='Kopieren nicht möglich – bitte den Entwurf markieren.';}});
            const close=()=>modal.classList.remove('open'); $('[data-close]').addEventListener('click',close); modal.addEventListener('click',e=>{if(e.target===modal)close();});
            function ensureLink(){ if(document.getElementById(LINK_ID))return; const notes=document.querySelector('a[href="/note"],a[href="/notes"],nav a'); if(!notes)return; const link=document.createElement('a');link.id=LINK_ID;link.href='#';link.textContent='🧩 AAO-Generator';link.className=notes.className;link.style.marginLeft='8px';link.addEventListener('click',e=>{e.preventDefault();modal.classList.add('open');if(!data.missions.length)loadData();});notes.after(link); }
            ensureLink(); const observer=new MutationObserver(ensureLink);observer.observe(document.body,{childList:true,subtree:true});
            ctx.onCleanup(()=>{observer.disconnect();modal.remove();document.getElementById(LINK_ID)?.remove();});
            ctx.log('AAO-Generator bereit. Daten werden erst nach Öffnen geladen.');
        }
    });


  window.addEventListener('beforeunload', () => {
    for (const cleanup of cleanups.reverse()) { try { cleanup(); } catch (_) {} }
  }, { once: true });
})();
