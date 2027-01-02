// Normale und DEV-Fassung gleichzeitig: Die zweite startet nicht und sagt Bescheid.
T.lauf(async () => {
    const hinweis = () => document.getElementById('lsstb-doppelt');
    await T.bis('Hinweis ist da', () => T.text(hinweis()).startsWith('LSS Toolbox und LSS Toolbox DEV sind beide eingeschaltet'), true);
    await T.warte(1500);
    T.gleich('zweite Fassung macht nichts', [!!document.getElementById('lsstb-menu-link'), !!document.getElementById('lsstb-overlay'), window.LSSToolbox.erste].join(), 'false,false,true');
    hinweis().click();
    T.gleich('Hinweis lässt sich ausblenden', hinweis(), null);
});
