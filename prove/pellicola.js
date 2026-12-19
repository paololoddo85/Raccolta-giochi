const { apri, ok, BASE, SHOTS } = require('./comune');
const { finti, conteggio, jsonp } = require('./finti-pellicola');
const MODO = process.argv[2] || 'offline'; // offline | online
(async () => {
  const { browser, page, errori } = await apri({ finti: MODO === 'online' ? finti : null });
  const stato = () => page.evaluate(() => ({ p: gameState.players.map(p => ({ n: p.name, s: p.stars, t: p.timeline.length })), cur: gameState.currentPlayerIndex, film: gameState.currentMovie && gameState.currentMovie.itTitle, risolto: gameState.isTurnResolved, indizi: { ...gameState.unlockedClues }, nitidezza: gameState.extraSharp }));
  const filmPronto = () => page.waitForFunction(() => gameState.currentMovie && !gameState.isTurnResolved, null, { timeout: 30000 });
  const togliToast = () => page.evaluate(() => document.querySelectorAll('.rg-toast').forEach(t => t.remove()));
  const pronto = async () => { if (await page.isVisible('#handoff-modal')) await page.click('#handoff-ready-btn'); };
  // slot giusto (o sbagliato) per il film attuale
  const slot = (giusto) => page.evaluate((giusto) => {
    const tl = gameState.players[gameState.currentPlayerIndex].timeline, y = gameState.currentMovie.year;
    const buoni = [];
    for (let i = 0; i <= tl.length; i++) if ((i === 0 || y >= tl[i - 1].year) && (i === tl.length || y <= tl[i].year)) buoni.push(i);
    if (giusto) return buoni[0];
    for (let i = 0; i <= tl.length; i++) if (!buoni.includes(i)) return i;
    return null;
  }, giusto);
  const piazza = async (giusto) => {
    const i = await slot(giusto);
    if (i === null) return false;
    await page.locator('#timeline-track button.slot').nth(i).click();
    await page.waitForSelector('#reveal-result-panel:not(.hidden)');
    return true;
  };
  try {
    await page.goto(BASE + 'menu.css');
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem('cinestar_played_movies_v1', JSON.stringify(['psycho__1960'])); localStorage.setItem('rg-comune-squadre', JSON.stringify({ nomi: ['Paolo', 'Giulia', '', '', '', ''] })); });
    await page.goto(BASE + 'cinestar_il_gioco_dei_film.html');
    await page.waitForURL('**/giochi/pellicola/');
    ok(true, 'il vecchio indirizzo cinestar_il_gioco_dei_film.html rimanda a Pellicola');
    await page.goto(BASE + 'giochi/cinestar/');
    await page.waitForURL('**/giochi/pellicola/');
    ok(true, 'la vecchia cartella giochi/cinestar/ rimanda a Pellicola');
    ok(await page.evaluate(() => JSON.stringify(RG.archivio.spazio('cinestar').leggi('film-giocati'))) === '["psycho__1960"]', 'film già giocati migrati dalla vecchia pagina');
    const nomi = await page.locator('.player-name-input').evaluateAll(els => els.map(e => e.value));
    ok(nomi.join() === 'Paolo,Giulia', 'due giocatori proposti con i nomi di "Chi gioca stasera"');
    await page.selectOption('#target-cards-select', '5');
    await page.screenshot({ path: SHOTS + `pellicola-${MODO}-1-setup.png`, fullPage: true });

    if (MODO === 'offline') {
      // Pellicola non si gioca senza connessione: avviso e si resta nella preparazione
      await page.click('#start-game-btn');
      await page.waitForSelector('.rg-toast-errore', { timeout: 30000 });
      ok((await page.textContent('.rg-toast-errore')).includes('internet'), 'offline: avviso "Pellicola ha bisogno di internet"');
      ok(await page.isVisible('#setup-screen') && await page.isHidden('#game-screen') && !(await page.isDisabled('#start-game-btn')), 'offline: si resta nella preparazione, il pulsante torna attivo');
      ok(await page.evaluate(() => localStorage.getItem('rg-cinestar-partita')) === null, 'offline: nessuna partita salvata');
      await page.screenshot({ path: SHOTS + 'pellicola-offline-2-avviso.png', fullPage: true });
      // una partita salvata non riprende offline e resta salvata
      await page.evaluate(() => SAVED_GAME.salva({ targetCards: 5, eraFilter: 'all', currentPlayerIndex: 0, roundNumber: 2,
        players: [{ name: 'Paolo', stars: 10, timeline: [MOVIES_DATABASE[0]] }, { name: 'Giulia', stars: 8, timeline: [MOVIES_DATABASE[1]] }], turn: null, lastTurnUndo: null }));
      await page.reload();
      await page.waitForSelector('#resume-box:not([hidden])');
      await togliToast();
      await page.click('#resume-box [data-azione="riprendi"]');
      await page.waitForSelector('.rg-toast-errore', { timeout: 30000 });
      ok(await page.isVisible('#setup-screen') && await page.isHidden('#game-screen'), 'offline: la partita salvata non riprende');
      ok(await page.evaluate(() => !!localStorage.getItem('rg-cinestar-partita')) && await page.isVisible('#resume-box [data-azione="riprendi"]:not([disabled])'), 'offline: la partita resta salvata e "Riprendi" torna attivo');
      // mentre si prepara il mazzo Riprendi e Scarta sono bloccati (niente due preparazioni insieme)
      await togliToast();
      ok(await page.evaluate(() => { document.getElementById('start-game-btn').click(); return [...document.querySelectorAll('#resume-box button')].every(b => b.disabled); }), 'durante la preparazione del mazzo Riprendi e Scarta sono bloccati');
      await page.waitForSelector('.rg-toast-errore', { timeout: 30000 });
      ok(await page.isVisible('#resume-box [data-azione="scarta"]:not([disabled])'), 'dopo l\'avviso Riprendi e Scarta tornano attivi');
      // iTunes risponde ma senza film utili: la connessione c'è, si gioca con i film inclusi
      await page.context().route(/itunes\.apple\.com\/search/, route => jsonp(route, { resultCount: 0, results: [] }));
      await page.click('#start-game-btn');
      await page.waitForSelector('#game-screen:not(.hidden)', { timeout: 30000 });
      ok(await page.evaluate(() => gameState.pool.length > 0 && !gameState.pool.some(m => m._live)), 'iTunes risponde senza film utili: la partita parte con i film inclusi (non è "offline")');
      ok(errori.length === 0, 'nessun errore in console' + (errori.length ? ':\n' + errori.join('\n') : ''));
      return;
    }

    await page.click('#start-game-btn');
    await page.waitForSelector('#game-screen:not(.hidden)', { timeout: 30000 });
    ok(await page.evaluate(() => gameState.pool.some(m => m._live)), 'online: catalogo live aggiunto al mazzo (iTunes finto)');
    ok(conteggio.sparql > 0 && await page.evaluate(() => gameState.pool.some(m => m._wikidataId === 'Q13412')), 'online: film per anno da Wikidata (query finta) entrano nel mazzo');
    // il mazzo ricostruito (quando si svuota) preferisce i film mai giocati
    const rimpiazzo = await page.evaluate(() => {
      const chiavi = gameState.pool.map(movieKey);
      const visti = chiavi.slice(0, Math.floor(chiavi.length / 2));
      const storicoPrima = ARCHIVIO.leggi('film-giocati', []);
      const mazzoPrima = gameState.deck;
      try {
        ARCHIVIO.scrivi('film-giocati', visti);
        gameState.deck = [];
        refillDeck();
        const nuovi = gameState.deck.filter(m => !visti.includes(movieKey(m))).length;
        const codaNuovi = gameState.deck.slice(-nuovi).every(m => !visti.includes(movieKey(m)));
        return { nuovi, codaNuovi };
      } finally {
        // si ripristina lo stato reale anche se il controllo fallisce
        ARCHIVIO.scrivi('film-giocati', storicoPrima);
        gameState.deck = mazzoPrima;
      }
    });
    ok(rimpiazzo.nuovi > 0 && rimpiazzo.codaNuovi, 'mazzo ricostruito: prima i film mai giocati, i visti in fondo');
    await pronto(); await filmPronto();
    await page.waitForSelector('#mystery-poster-canvas:not(.hidden), #mystery-poster-css-wrapper:not(.hidden)', { timeout: 20000 });
    ok(true, 'locandina pixelata mostrata');
    await page.screenshot({ path: SHOTS + `pellicola-${MODO}-2-turno.png`, fullPage: true });

    // indizio + ricarica a metà turno
    await page.click('#clue-director-btn');
    await page.fill('#guess-title-input', 'prova titolo');
    const prima = await stato();
    ok(prima.p[0].s === 9 && prima.indizi.director, 'indizio regista comprato (−1 ★)');
    await page.goto(BASE + 'giochi/pellicola/');
    await page.waitForSelector('#resume-box:not([hidden])');
    ok(await page.isVisible('#setup-screen'), 'aperto dal menù: schermata iniziale con "Partita in corso"');
    await page.screenshot({ path: SHOTS + `pellicola-${MODO}-3-ripresa.png`, fullPage: true });
    await page.click('#resume-box [data-azione="riprendi"]');
    await filmPronto();
    await page.reload();
    await filmPronto();
    ok(await page.isVisible('#game-screen') && await page.isHidden('#setup-screen'), 'ricaricando si torna subito in partita (senza toccare Riprendi)');
    const dopo = await stato();
    ok(dopo.film === prima.film && dopo.p[0].s === 9 && dopo.indizi.director && await page.isVisible('#revealed-director-card'), 'ripresa dopo il ricaricamento: stesso film, stesso indizio, stesse stelle');
    ok(await page.inputValue('#guess-title-input') === 'prova titolo', 'ripresa: anche il titolo scritto resta');

    // nitidezza massima: solo dopo i tre indizi, 3 ★ in più, poi resta anche dopo il ricaricamento
    ok(await page.isDisabled('#sharp-btn'), 'nitidezza massima non si compra prima dei tre indizi');
    await page.click('#clue-cast-btn');
    await page.click('#clue-plot-btn');
    ok(!(await page.isDisabled('#sharp-btn')) && (await stato()).p[0].s === 5, 'con i tre indizi la nitidezza massima si compra (stelle 5)');
    await page.click('#sharp-btn');
    const conSharp = await stato();
    ok(conSharp.nitidezza && conSharp.p[0].s === 2, 'nitidezza massima comprata: −3 ★ (stelle 2)');
    ok(await page.textContent('#poster-caption-text') === 'Nitidezza 5 di 5', 'didascalia: "Nitidezza 5 di 5"');
    ok(await page.isDisabled('#sharp-btn') && (await page.textContent('#sharp-btn')) === 'Attiva', 'il pulsante resta "Attiva" e non si compra due volte');
    await page.screenshot({ path: SHOTS + `pellicola-${MODO}-2b-nitidezza-massima.png`, fullPage: true });
    await page.reload();
    await filmPronto();
    await page.waitForFunction(() => document.getElementById('poster-caption-text').textContent === 'Nitidezza 5 di 5', null, { timeout: 20000 });
    ok((await stato()).nitidezza && (await stato()).p[0].s === 2, 'ricaricando la nitidezza massima resta comprata, stelle invariate');

    // piazzamento sbagliato → annulla dal risultato (la nitidezza massima torna com'era)
    await page.fill('#guess-title-input', '');
    const sbagliato = await piazza(false);
    if (sbagliato) {
      const s1 = await stato();
      ok(s1.p[0].s === 0 && s1.p[0].t === 1, 'posizione sbagliata: −2 ★ (fino a zero), carta scartata');
      await page.click('.result-actions .undo-turn-btn');
      await page.click('#rg-conferma [data-risposta="si"]');
      await filmPronto();
      const s2 = await stato();
      ok(s2.film === prima.film && s2.p[0].s === 2 && s2.indizi.director && s2.nitidezza, 'annulla dal risultato: stesso film da ripiazzare, stelle e nitidezza massima come prima');
    }
    await piazza(true);
    ok((await stato()).p[0].t === 2 && (await stato()).p[0].s === 4, 'posizione giusta: +2 ★ e film nella pellicola');
    await page.screenshot({ path: SHOTS + `pellicola-${MODO}-4-risultato.png`, fullPage: true });

    // turno dopo → annulla all'inizio del turno successivo
    await page.click('#next-turn-btn');
    await pronto(); await filmPronto();
    const giulia = await stato();
    ok(giulia.cur === 1 && await page.isVisible('.undo-inline'), 'turno di Giulia: si può ancora annullare il turno di Paolo');
    await page.click('.undo-inline');
    await page.click('#rg-conferma [data-risposta="si"]');
    await filmPronto();
    const back = await stato();
    ok(back.cur === 0 && back.film === prima.film && back.p[0].t === 1, 'annulla dal turno dopo: si torna al film di Paolo');
    await piazza(true);
    await page.click('#next-turn-btn'); await pronto(); await filmPronto();
    ok((await stato()).film === giulia.film, 'il film già uscito per Giulia torna in cima al mazzo');

    // partita fino alla vittoria: Paolo indovina sempre, Giulia sbaglia
    for (let giro = 0; giro < 20; giro++) {
      const s = await stato();
      if (!(await piazza(s.cur === 0))) await piazza(true);
      if ((await page.textContent('#next-turn-btn')) === 'Vai alla premiazione') { await page.click('#next-turn-btn'); break; }
      await page.click('#next-turn-btn'); await pronto(); await filmPronto();
    }
    await page.waitForSelector('#victory-modal:not(.hidden)');
    ok((await page.textContent('#winner-title')) === 'Vince Paolo', 'vittoria di Paolo con 5 film');
    ok(await page.evaluate(() => localStorage.getItem('rg-cinestar-partita')) === null, 'a fine partita il salvataggio viene cancellato');
    ok(await page.isVisible('#victory-modal .undo-turn-btn'), 'nella premiazione si può annullare l\'ultimo turno');
    await page.screenshot({ path: SHOTS + `pellicola-${MODO}-5-vittoria.png` });
    await page.click('#victory-modal .undo-turn-btn');
    await page.click('#rg-conferma [data-risposta="si"]');
    await filmPronto();
    ok((await stato()).p[0].t === 4, 'annulla dalla premiazione: Paolo torna a 4 film');
    ok(await page.evaluate(() => !!localStorage.getItem('rg-cinestar-partita')), 'dopo l\'annullamento la partita è di nuovo salvata');

    // ← Menu: la partita resta salvata
    await page.click('#quit-game-btn');
    ok(await page.isVisible('#resume-box'), '"← Menu" torna alla preparazione con la partita salvata');
    await page.click('#resume-box [data-azione="scarta"]');
    await page.click('#rg-conferma [data-risposta="si"]');
    ok(await page.isHidden('#resume-box'), 'scarta partita (con conferma in app)');
    ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 360, 'nessuno scorrimento orizzontale');
    await page.click('.rg-indietro');
    await page.waitForURL(BASE);
    ok(true, 'il tasto ← torna a Combriccola');
    console.log('  richieste finte servite:', JSON.stringify(conteggio));
    ok(errori.length === 0, 'nessun errore in console' + (errori.length ? ':\n' + errori.join('\n') : ''));
  } catch (e) {
    console.log(e.message); console.log('errori:', errori); await page.screenshot({ path: SHOTS + `pellicola-${MODO}-errore.png`, fullPage: true }); process.exitCode = 1;
  } finally { await browser.close(); }
})();
