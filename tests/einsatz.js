// Einsatzfenster: es fehlen 2 Löschfahrzeuge und 1 Drehleiter.
T.lauf(async () => {
    const titel = () => /^Fahrzeug-Abgleich (.*?) ▾/.exec(document.getElementById('lss-abgleich')?.innerText.replace(/\s+/g, ' ') ?? '')?.[1];

    await T.bis('Abgleich zeigt die Anforderung', titel, '3 fehlen Rest 3');

    document.querySelector('[value="11"]').click();
    await T.bis('angehaktes LF wird abgezogen', titel, '3 fehlen 1 gewählt Rest 2');

    await T.warte(1000);
    let neuGezeichnet = 0;
    const box = document.getElementById('lss-abgleich');
    const wache = new MutationObserver(l => { neuGezeichnet += l.length; });
    wache.observe(box, { childList: true, subtree: true });
    for (let i = 0; i < 3; i++) { document.getElementById('leer').click(); await T.warte(600); }
    wache.disconnect();
    T.gleich('leere Klicks zeichnen nichts neu', neuGezeichnet, 0);

    document.querySelector('[data-requirement-type]').textContent = 'Fehlende Fahrzeuge: 1 Drehleiter (DLK 23)';
    await T.bis('geänderter Spieltext wird übernommen', titel, '1 fehlen 1 gewählt Rest 1');
});
