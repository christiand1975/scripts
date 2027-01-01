// Einsatzplan: 10 GruKw frei. Einsatz 1 (30.000) braucht alle, die Einsätze 2 bis 6 (je 10.000) je zwei. 7 braucht ein SEK, das es nicht gibt.
// 8 braucht nichts, bei 9 bist du schon dabei. 10 kann ein SEK brauchen, muss aber nicht.
T.lauf(async () => {
    const kopf = i => document.querySelector(`#mission_${i} .panel-heading`);
    const plan = i => kopf(i).getAttribute('data-lsstb-plan-text') ?? '-';
    const stufe = i => kopf(i).getAttribute('data-lsstb-plan') ?? '-';
    const knopf = () => document.querySelector('#lsstb-einsatzplan button');
    const stufen = () => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(stufe).join();
    const oben = () => [...document.querySelectorAll('.missionSideBarEntry')].sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top).map(e => e.id.slice(8)).join();
    const funk = (id, fms) => window.radioMessage({ type: 'vehicle_fms', id, fms, fms_real: fms });

    await T.bis('fünf kleine statt eines großen', stufen, 'knapp,fahren,fahren,fahren,fahren,fahren,warten,fahren,-,fahren');
    T.gleich('Grund bei knapp', plan(1), 'Knapp: danach fehlt 10 GruKw');
    T.gleich('Grund bei warten', plan(7), 'Warten: es fehlt 1 SEK');
    T.gleich('Ungewisses hält nicht auf', /^Nr\. \d+, evtl\. fehlt: 1 SEK$/.test(plan(10)) ? 'ja' : plan(10), 'ja');
    T.gleich('Summe auf dem Knopf', T.text(knopf()), 'Einsatzplan: 7 von 9 jetzt ≈ 53.000 Credits');
    T.gleich('Reihenfolge des Spiels bleibt zuerst', oben(), '1,2,3,4,5,6,7,8,9,10');

    knopf().click();
    await T.bis('Klick sortiert nach Plan', oben, '2,3,4,5,6,8,10,1,7,9');
    knopf().click();
    await T.bis('zweiter Klick stellt die Reihenfolge zurück', oben, '1,2,3,4,5,6,7,8,9,10');

    // Eintrag im Sortiermenü des Spiels
    const menu = document.getElementById('missions-sortable-select');
    const waehle = text => { [...menu.options].find(o => o.text === text).selected = true; menu.dispatchEvent(new Event('change', { bubbles: true })); };
    const gewaehlt = () => menu.selectedOptions[0].text;
    T.gleich('Einsatzplan steht einmal im Sortiermenü', [...menu.options].map(o => o.text).join(), 'Neueste,Max. Credits,Einsatzplan');
    waehle('Einsatzplan');
    await T.bis('Auswahl im Menü sortiert nach Plan', oben, '2,3,4,5,6,8,10,1,7,9');
    T.gleich('das Spiel speichert unseren Eintrag nicht', gespeichert.join(), '');
    T.gleich('der Eintrag trägt die letzte Sortierung des Spiels', gewaehlt() + ' ' + menu.selectedOptions[0].dataset.sortKey, 'Einsatzplan average_credits');
    waehle('Neueste');
    await T.bis('andere Auswahl beendet den Plan', oben, '1,2,3,4,5,6,7,8,9,10');
    T.gleich('und geht normal ans Spiel', gespeichert.join(), 'age');
    knopf().click();
    await T.bis('der Knopf stellt das Menü mit um', gewaehlt, 'Einsatzplan');
    knopf().click();
    await T.bis('und wieder zurück', gewaehlt, 'Neueste');

    funk(1, 3);
    await T.bis('Alarm über Funk: ein GruKw weniger, ein Einsatz weniger', () => stufen().split('fahren').length - 1, 6);
    T.gleich('der große geht jetzt auch allein nicht mehr', plan(1), 'Warten: es fehlt 1 GruKw');
    funk(1, 1);
    await T.bis('Fahrzeug wieder frei', stufen, 'knapp,fahren,fahren,fahren,fahren,fahren,warten,fahren,-,fahren');

    let gezaehlt = 0;
    const waechter = new MutationObserver(l => { gezaehlt += l.length; });
    waechter.observe(document.getElementById('missions-panel-body'), { childList: true, subtree: true, attributes: true });
    await T.warte(4000);
    waechter.disconnect();
    T.gleich('in Ruhe ändert sich die Liste nicht', gezaehlt, 0);

    LSSToolbox.stopModule(LSSToolbox.modules.find(m => m.id === 'einsatzplan'));
    await T.bis('abgeschaltet ist alles weg', () => document.querySelectorAll('#lsstb-einsatzplan, option[value="lsstb-plan"], [data-lsstb-plan], [data-lsstb-plan-text]').length, 0);
});
