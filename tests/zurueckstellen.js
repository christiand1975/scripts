// Schnellanfahrt durch fünf eigene Einsätze, nur mit Taste F. Ablauf und Fahrzeuge stehen in browser.mjs (reihe).
// Die Datei läuft auf jeder Seite neu: Startseite, jeder Einsatz und am Ende die leere Seite nach dem letzten Alarm.
(async () => {
    const leiste = () => T.text(document.getElementById('lsstb-sa'));
    const merke = (k, v) => { sessionStorage['test.' + k] = v; };
    if (location.pathname === '/') {
        window.open = () => null;                // im selben Tab weiter, damit die Fernsteuerung dranbleibt
        await T.warte(1500);
        T.klick(document.getElementById('lsstb-sa-start'));
        setTimeout(() => { if (location.pathname === '/') T.lauf(() => T.gleich('Schnellanfahrt startet', 'nein', 'ja')); }, 5000);
        return;
    }
    if (location.pathname.startsWith('/missions/')) {
        const uhr = Date.now();
        while (Date.now() - uhr < 30000) {
            await T.warte(700);
            if (/Zurückstellen/.test(leiste())) merke('fehlt', leiste());
            if (/zurückgestellt, dazu/.test(leiste())) merke('meldung', leiste());
            if (/Durchgang 2/.test(leiste())) merke('durchgang', leiste());
            if (!/Lädt|Moment/.test(leiste())) await T.taste('f');
        }
        T.lauf(() => T.gleich('Einsatz wird verlassen', location.pathname + ' ' + leiste(), 'ja'));
        return;
    }
    T.lauf(async () => {
        const { besuche, alarme, geladen } = await (await fetch('/reihe')).json();
        T.gleich('höchste Credits zuerst, Zurückgestelltes am Ende', besuche.join(), '2,3,5,1,3,4');
        T.gleich('am Ende ist alles genau einmal alarmiert', alarme.join(), '2,5,1,3,4');
        T.gleich('höchstens 10-mal nachgeladen', geladen[3], 10);
        const s = k => sessionStorage['test.' + k] ?? '';
        T.gleich('fehlendes Fahrzeug steht in der Leiste', /Fehlt noch: 1× Zivilstreife/.test(s('fehlt')) || s('fehlt'), true);
        T.gleich('Meldung nennt die weiteren Einsätze', /„Art 1“ zurückgestellt, dazu 1 weitere dieser Art. Es fehlte: 1× Zivilstreife/.test(s('meldung')) || s('meldung'), true);
        T.gleich('zweiter Durchgang wird angezeigt', /Durchgang 2: Einsatz [12] von 2/.test(s('durchgang')) || s('durchgang'), true);
    });
})();
