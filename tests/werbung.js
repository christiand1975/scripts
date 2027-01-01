// Einstellungsphase-Automat: wirbt überall außer in Krankenhaus (4) und Leitstelle (7), auch bei Hubschrauberstationen (5, 13, 28).
// Ausgangslage wie bei langjährigen Nutzern: Bis 2.3.10.0 wurde eine Auslass-Liste mit 5 und 13 im Browser gespeichert.
// Der Test drückt den Knopf gleich nach dem Laden, der automatische Durchlauf käme erst nach 8 s.
T.lauf(async () => {
    localStorage.setItem('lsstb.hire.cfg', JSON.stringify({ days: 2, requestGapMs: 300, runEveryH: 6, dryRun: false, skipTypes: [4, 5, 7, 13, 14, 16] }));
    const status = () => T.text(document.getElementById('tb-hire-status'));
    await T.bis('Automat ist bereit', status, 'bereit');
    document.getElementById('tb-hire-run').click();
    await T.bis('alle sechs Wachen neu gestartet', status, 'Fertig: 6 neu gestartet, 0 laufen, 0 sonstige');
    T.gleich('geworben bei den richtigen Typen', (await (await fetch('/geworben')).json()).join(), '0,2,5,6,13,28');
    T.gleich('eingestellte Tage bleiben erhalten', document.querySelector('#tb-hire-panel [data-k="days"]') && JSON.parse(localStorage['lsstb.hire.cfg']).days, 2);
});
