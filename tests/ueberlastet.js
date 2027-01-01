// FR-Helfer: Das Spiel antwortet erst mit 503, beim zweiten Mal normal. Dazwischen lädt der Helfer die Seite nach 10 Sekunden neu.
if (!document.getElementById('mission_alarm_btn')) {
    sessionStorage.ersteSeite = T.text(document.querySelector('#frh-bar .frh-text'));
} else T.lauf(async () => {
    T.gleich('Fehlerseite wird gemeldet', /überlastet.*Neuer Versuch in 10 Sekunden \(1 von 3\)/.test(sessionStorage.ersteSeite), true);
    await T.bis('danach geht es normal weiter', () => T.text(document.querySelector('#frh-bar .frh-text')).startsWith('Gewählt: KdoW'), true);
    const s = JSON.parse(sessionStorage['lss-fr-helfer']);
    T.gleich('der Durchgang ist erhalten', s.done.join(), '7');
    T.gleich('der Zähler ist zurückgesetzt', s.tries, 0);
    T.gleich('von selbst wurde nichts alarmiert', alarme.length, 0);
});
