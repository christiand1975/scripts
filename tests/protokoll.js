// Protokoll der Leitstelle: Personal eines beendeten Lehrgangs zuweisen. Der Tab wird wie im Spiel erst später geladen.
T.lauf(async () => {
    const knoepfe = () => [...document.querySelectorAll('.lsstb-pz-btn')];
    const zustand = async () => (await fetch('/zustand')).json();
    const zeile = name => [...document.querySelectorAll('.lsstb-pz-row')].find(r => r.textContent.includes(name));
    const knopf = (r, text) => [...(r?.querySelectorAll('button, a') ?? [])].find(b => b.textContent === text);
    const meldung = name => T.text(zeile(name)?.querySelector('.lsstb-pz-msg'));
    T.gleich('ohne Protokoll kein Knopf', knoepfe().length, 0);
    document.getElementById('tab_protocol').append(document.getElementById('nachgeladen').content.cloneNode(true));
    await T.bis('Knopf nur an beendeten Lehrgängen', () => knoepfe().map(b => b.closest('tr').id).join(), 'e1,e2');

    knoepfe()[0].click();
    await T.bis('je Wache nur offene, passende Fahrzeuge', () => [...document.querySelectorAll('.lsstb-pz-row')].map(r => r.textContent.match(/Hund \d+/)[0]).join(), 'Hund 21,Hund 22,Hund 25');
    await T.bis('Wachen zusammengefasst', () => [...document.querySelectorAll('.lsstb-pz h5')].map(T.text).join('; '), 'SEG A 2 Personen ausgebildet; SEG B 1 Person ausgebildet; SEG C 1 Person ausgebildet');
    await T.bis('Wache ohne passendes Fahrzeug', () => T.text(document.querySelector('.lsstb-pz').lastElementChild), 'Hier steht kein Fahrzeug, das diese Ausbildung braucht.');
    T.gleich('Öffnen allein weist nichts zu', (await zustand()).posts.filter(p => p.startsWith('2')).length, 0);

    knopf(zeile('Hund 21'), 'Zuweisen').click();
    await T.warte(300);
    T.gleich('Klick durch ein Script wirkt nicht', meldung('Hund 21'), '');

    await T.klick(knopf(zeile('Hund 21'), 'Zuweisen'));
    await T.warte(300);                                      // erst den einen Klick zu Ende bringen
    T.gleich('andere Knöpfe sichtbar gesperrt', getComputedStyle(knopf(zeile('Hund 22'), 'Zuweisen')).opacity, '0.5');
    await T.klick(knopf(zeile('Hund 22'), 'Zuweisen'));      // währenddessen: muss verfallen
    await T.bis('alle fünf Plätze besetzt', () => meldung('Hund 21'), '5 Personen zugewiesen.');
    await T.warte(1500);
    T.gleich('nur freie Ausgebildete, nur dieses Fahrzeug', (await zustand()).posts.filter(p => p.startsWith('2')).join(), '21:35,21:31,21:32,21:36,21:37');

    await T.klick(knopf(zeile('Hund 25'), 'Zuweisen'));
    await T.bis('zu wenig Leute: Status 6', () => meldung('Hund 25'), '1 Person zugewiesen. Nicht genügend ausgebildetes Personal. Rettungshundeführer: 1 von 5 besetzt (1 an andere Fahrzeuge gebunden). Auf Status 6 gesetzt.');
    T.gleich('Status 6 im Spiel', (await zustand()).fms[25], 6);

    await T.warte(1500);
    await T.klick(knopf(zeile('Hund 22'), 'Zuweisen'));
    await T.bis('Fahrzeug auf Status 6 wird gemeldet', () => meldung('Hund 22'), '5 Personen zugewiesen. Das Fahrzeug steht noch auf Status 6. Auf Status 2 setzen');
    await T.warte(1500);
    await T.klick(knopf(zeile('Hund 22'), 'Auf Status 2 setzen'));
    await T.bis('zurück auf Status 2', () => meldung('Hund 22'), 'Fahrzeug steht wieder auf Status 2.');
    T.gleich('Status 2 im Spiel', (await zustand()).fms[22], 2);

    knoepfe()[1].click();
    await T.bis('Leute in eigener Zeile darunter', () => T.text(document.querySelectorAll('.lsstb-pz')[1]?.querySelector('h5')), 'SEG A 1 Person ausgebildet');
});
