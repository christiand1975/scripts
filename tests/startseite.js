// Startseite mit 30 Einsätzen: zehn je Art, 15 davon alt, 10 freigegeben.
T.lauf(async () => {
    const feld = id => T.text(document.getElementById(id));
    const zahl = (re, text) => re.exec(text)?.[1] ?? text;
    const stand = () => [
        feld('lsstb-einsatzfilter'),
        'frei ' + zahl(/Freigegeben:[^(]*\((\d+)\)/, feld('lss-freigabenwert')),
        'beteiligt ' + zahl(/Beteiligt:[^(]*\((\d+)\)/, feld('lss-freigabenwert')),
        'knick ' + zahl(/(\d+ von \d+)/, T.text(document.querySelector('#lsstb-credits-knick button'))),
        'verfall ' + document.querySelectorAll('[data-lsstb-verfall]').length,
        'org ' + document.querySelectorAll('[data-lsstb-org]').length,
    ].join(', ');
    const ANFANG = 'FW 10POL 10RD 10Auto, frei 10, beteiligt 0, knick 20 von 30, verfall 15, org 30';

    await T.bis('Anzeigen nach dem Laden', stand, ANFANG);

    const liste = document.getElementById('mission_list');
    const neu = liste.lastElementChild.cloneNode(true);
    neu.id = 'mission_99';
    neu.setAttribute('data-sortable-by', '{"average_credits":1000,"created_at":1000}');
    neu.querySelector('.panel').id = 'mission_panel_99';
    neu.querySelector('span').id = 'mission_participant_99';
    liste.append(neu);
    await T.bis('neuer Einsatz wird mitgezählt', stand, 'FW 10POL 10RD 11Auto, frei 11, beteiligt 0, knick 11 von 31, verfall 16, org 31');

    document.getElementById('mission_participant_99').classList.remove('hidden');
    await T.bis('Beteiligung wird erkannt', stand, 'FW 10POL 10RD 11Auto, frei 11, beteiligt 1, knick 11 von 31, verfall 16, org 31');

    const body = document.getElementById('missions-panel-body'), ersatz = body.cloneNode(true);
    ersatz.querySelector('#mission_99').remove();
    body.replaceWith(ersatz);
    await T.bis('ausgetauschte Liste wird neu gezählt', stand, ANFANG);

    // In Ruhe darf die Toolbox die Einsatzliste nicht ständig neu durchsuchen. Gewollt sind zwei Suchen alle 10 s:
    // Schnellanfahrt und FR-Helfer frischen damit die Zahl auf ihrem Knopf auf. Mehr als 2 in 6 s heißt: Da sucht noch etwas.
    await T.warte(2000);
    const original = Document.prototype.querySelectorAll;
    let suchen = 0;
    Document.prototype.querySelectorAll = function (s) { if (/missionSideBarEntry/.test(s)) suchen++; return original.call(this, s); };
    await T.warte(6000);
    Document.prototype.querySelectorAll = original;
    T.gleich('höchstens 2 Listensuchen in 6 s Ruhe', suchen <= 2 ? 'ja' : `nein, ${suchen}`, 'ja');

    for (const id of ['einsatzfilter', 'freigabenwert', 'credits-knick', 'verfallswarnung']) LSSToolbox.stopModule(LSSToolbox.modules.find(m => m.id === id));
    await T.bis('abgeschaltete Module räumen auf', () => [
        !!document.getElementById('lsstb-einsatzfilter'), !!document.getElementById('lss-freigabenwert'),
        !!document.querySelector('#lsstb-credits-knick button'), document.querySelectorAll('[data-lsstb-verfall]').length,
    ].join(), 'false,false,false,0');
});
