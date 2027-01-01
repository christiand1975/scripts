// FR-Helfer: schnelles Drücken auf S. Die Pause steht im Nachbau auf 3 Sekunden.
T.lauf(async () => {
    const leiste = () => T.text(document.querySelector('#frh-bar .frh-text'));
    await T.bis('First Responder ist gewählt', () => leiste().startsWith('Gewählt: KdoW'), true);

    // So tun, als wäre gerade eben alarmiert worden
    const last = Date.now(), s = JSON.parse(sessionStorage['lss-fr-helfer']);
    sessionStorage['lss-fr-helfer'] = JSON.stringify({ ...s, last });
    for (let i = 0; i < 10; i++) { await T.taste('s'); await T.warte(50); }
    T.gleich('in der Pause wird nicht alarmiert', Date.now() - last < 2900 ? alarme.length : 'Test zu langsam', 0);
    T.gleich('S ist vorgemerkt', leiste().startsWith('S vorgemerkt'), true);
    await T.bis('nach der Pause kommt der Alarm von selbst', () => alarme.length, 1);
    T.gleich('die 3 Sekunden sind eingehalten', alarme[0] - last >= 2990, true);

    for (let i = 0; i < 10; i++) { await T.taste('s'); await T.warte(50); }
    await T.warte(3500);
    T.gleich('zwanzigmal S ergibt genau einen Alarm', alarme.length, 1);
});
