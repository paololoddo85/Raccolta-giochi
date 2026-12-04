// Pellicola: i film già giocati non devono tornare alla partita dopo.
// Caso reale: un film iTunes ha un anno diverso da quello verificato su Wikidata (dopo l'arricchimento).
// Il catalogo iTunes e l'arricchimento sono finti: il resto (mazzo, storico, salvataggio) è quello vero.
const { apri, ok, BASE } = require('./comune');

(async () => {
  const { browser, page, errori } = await apri({ offline: true, finti: null });
  try {
    await page.goto(BASE + 'giochi/pellicola/');
    await page.evaluate(() => {
      localStorage.clear();
      // 12 film "da iTunes" con anno di catalogo; l'arricchimento dà loro un anno diverso (+1)
      window.fetchLiveMoviesCatalog = async () => ({ reachable: true, movies: Array.from({ length: 12 }, (_, i) => ({
        id: 'live_' + i, _live: true, _trackId: 1000 + i, _country: 'us', _annoCatalogo: 2010 + i,
        itTitle: 'Film ' + i, originalTitle: 'Film ' + i, year: 2010 + i, category: 'intl', director: '', genre: 'Cinema',
        cast: '', plot: 'Una trama abbastanza lunga per la prova del gioco.', _preloadedPosterUrl: ''
      })) });
      window.enrichLiveMovie = async (m) => { m.year = m.year + 1; m._enrichFailed = false; return true; };
      window.fetchOfficialMoviePoster = async () => null;
    });

    // Tutti i film iTunes vengono "giocati" (con l'arricchimento che cambia l'anno), poi si ricostruisce il mazzo:
    // devono risultare tra i visti, altrimenti tornerebbero come film mai giocati
    const giocati = await page.evaluate(async () => {
      gameState.eraFilter = 'recent';
      await buildPoolAndDeck('recent');
      const live = gameState.pool.filter(m => m._live);
      for (const m of live) {
        await enrichLiveMovie(m);
        markMovieAsPlayed(m);
      }
      await buildPoolAndDeck('recent');
      const { visti } = dividiPerVisti(gameState.pool);
      return { titoli: live.map(m => m.originalTitle), vistiLive: visti.filter(m => m._live).map(m => m.originalTitle) };
    });
    ok(giocati.titoli.length === 12 && giocati.titoli.every(t => giocati.vistiLive.includes(t)),
      'film già giocati riconosciuti nel mazzo nuovo anche se l\'anno verificato è cambiato (' + giocati.vistiLive.length + '/12)');

    // Una partita vera dopo: nessun film iTunes già giocato deve uscire come nuovo
    const usciti = await page.evaluate(async () => {
      gameState.players = [{ name: 'A', stars: 10, timeline: [] }];
      const out = [];
      for (let t = 0; t < 4; t++) {
        const m = await drawNextMovie();
        markMovieAsPlayed(m);
        gameState.players[0].timeline.push(m);
        out.push(m.originalTitle);
      }
      return out;
    });
    const ripetuti = usciti.filter(t => giocati.titoli.includes(t));
    ok(ripetuti.length === 0, 'partita successiva senza film già giocati' + (ripetuti.length ? ' (ripetuti: ' + ripetuti.join(', ') + ')' : ''));

    // Il salvataggio non deve perdere la chiave del catalogo (serve alla ripresa)
    const salvato = await page.evaluate(() => {
      const m = gameState.pool.find(x => x._live);
      return { prima: movieKey(m), dopo: movieKey(cleanMovie(m)) };
    });
    ok(salvato.prima === salvato.dopo, 'il salvataggio della partita conserva la chiave del film live');

    ok(errori.length === 0, 'nessun errore in console' + (errori.length ? ':\n' + errori.join('\n') : ''));
  } finally {
    await browser.close();
  }
  if (errori.length) process.exitCode = 1;
})().catch(e => { console.error('FALLITO: ' + e.message); process.exitCode = 1; });
