// Wachen-Ausstatter, Schritt "Ausbildung": benutzt dieselbe Zuweisung wie das Protokoll (STAFF).
T.lauf(async () => {
    const root = () => [...document.querySelectorAll('*')].find(e => e.shadowRoot)?.shadowRoot;
    const knopf = text => [...(root()?.querySelectorAll('button') ?? [])].find(b => b.textContent.startsWith(text));
    const zeile = name => [...(root()?.querySelectorAll('li.row') ?? [])].find(r => r.textContent.includes(name));
    const meldung = () => T.text(root()?.querySelector('.msg'));
    const zustand = async () => (await fetch('/zustand')).json();
    await T.bis('Menüeintrag ist da', () => !!document.querySelector('#lsstb-wa-menu a'), true);
    document.querySelector('#lsstb-wa-menu a').click();
    await T.bis('Ausbildungs-Tab ist da', () => !!knopf('4. Ausbildung') && !knopf('4. Ausbildung').disabled, true);
    knopf('4. Ausbildung').click();
    await T.bis('beide Fahrzeuge offen', () => root().querySelectorAll('li.row').length, 2);

    await T.klick(zeile('Hund 41').querySelector('.pri'));
    await T.bis('voll besetzt, Status 6 gemeldet', meldung, 'Hund 41, G3001: 5 Personen zugewiesen. Das Fahrzeug steht noch auf Status 6.Auf Status 2 setzen');
    await T.warte(2500);
    await T.klick(knopf('Auf Status 2 setzen'));
    await T.bis('zurück auf Status 2', meldung, 'Fahrzeug steht wieder auf Status 2.');

    await T.klick(zeile('Hund 45').querySelector('.pri'));
    await T.bis('zu wenig Leute: Status 6', meldung, 'Hund 45, G3002: 1 Person zugewiesen. Nicht genügend ausgebildetes Personal. Rettungshundeführer: 1 von 5 besetzt (1 an andere Fahrzeuge gebunden). Auf Status 6 gesetzt.');
    const z = await zustand();
    T.gleich('zugewiesen und Status im Spiel', [z.posts.filter(p => p.startsWith('4')).join(), z.fms[41], z.fms[45]].join(' '), '41:35,41:31,41:32,41:36,41:37,45:35 2 6');
});
