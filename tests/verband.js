// Verbandsübersicht: erster Messwert vom Nachbau (1 Mio. verdient), danach ein nachgestellter Verlauf über 40 Tage.
T.lauf(async () => {
    const KEY = 'lsstb.verbandsuebersicht.verlauf.5';
    const stand = () => JSON.parse(localStorage[KEY] ?? 'null');
    await T.bis('erster Messwert ist gespeichert', () => stand()?.fine.map(v => v.slice(1)).join('|'), '1000000,5000,12,40,10');
    T.gleich('keine Namen gespeichert', JSON.stringify({ ...localStorage }).includes('Geheimname'), false);
    await T.warte(6000);
    T.gleich('vor Ablauf der 30 Minuten keine weitere Abfrage', stand().fine.length, 1);

    const jetzt = Date.now(), tag = 864e5, heute = new Date().setHours(0, 0, 0, 0);
    const wert = t => [t, Math.round(1e9 + (t - heute) / tag * 2e6), 5000, 12 + Math.round((heute - t) / tag), 40, 10];
    const s = { fine: [], days: {}, hours: Array.from({ length: 24 }, (_, i) => [i >= 18 && i < 21 ? 2.5 : 1, 5]) };
    for (let i = 40; i > 0; i--) { const d = new Date(heute); d.setDate(d.getDate() - i); const a = d.getTime(); s.days[`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`] = [wert(a), wert(a + tag - 6e4)]; }
    for (let t = jetzt - 40 * 36e5; t < jetzt - 6e4; t += 18e5) s.fine.push(wert(t));
    s.fine.push(wert(jetzt - 6e4));
    localStorage[KEY] = JSON.stringify(s);

    const link = document.querySelector('#menu_alliance ~ ul #lsstb-verband-menu a');
    link.click();
    const fenster = () => document.getElementById('lsstb-verband');
    const kachel = name => T.text([...fenster().querySelectorAll('.vb-tile')].find(k => k.textContent.startsWith(name)));
    T.gleich('Ø pro Tag', /Ø 2 Mio\. pro Tag/.test(kachel('Verdienst 7 Tage')) ? 'ja' : kachel('Verdienst 7 Tage'), 'ja');
    T.gleich('Plätze gewonnen', /[678] Plätze gewonnen/.test(kachel('Platz')) ? 'ja' : kachel('Platz'), 'ja');
    T.gleich('beste Online-Zeit', kachel('Beste'), 'Beste Online-Zeit18 bis 21 UhrØ 50 % online');
    T.gleich('30 Balken im Monat', fenster().querySelectorAll('svg path').length, 30);
    const [ansicht, zeit] = fenster().querySelectorAll('select');
    const stelle = (feld, wert) => { feld.value = wert; feld.dispatchEvent(new Event('change')); };
    for (const a of ['kasse', 'platz', 'mitglieder']) for (const z of ['tage2', 'monat', 'jahr']) {
        stelle(ansicht, a); stelle(zeit, z);
        T.gleich(`${a}, ${z}: eine Linie ohne Fehler`, [...fenster().querySelectorAll('svg path')].map(p => /NaN|Infinity/.test(p.getAttribute('d'))).join(), 'false');
    }
    stelle(ansicht, 'uhrzeit');
    T.gleich('24 Stunden nach Uhrzeit', fenster().querySelectorAll('svg path').length, 24);
    fenster().querySelector('header button').click();
    await T.bis('Fenster ist zu', () => !fenster(), true);
    LSSToolbox.stopModule(LSSToolbox.modules.find(m => m.id === 'verbandsuebersicht'));
    T.gleich('Menüeintrag ist weg', !document.getElementById('lsstb-verband-menu'), true);
});
