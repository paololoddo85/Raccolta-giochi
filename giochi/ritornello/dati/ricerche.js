/*
 * Ritornello - ricerche usate per pescare i brani dal catalogo online di iTunes.
 * Con la connessione si aggiungono ai brani inclusi (dati/brani.js) e allo svelamento
 * si ascolta l'anteprima vera. Senza connessione si gioca con i soli brani inclusi.
 *
 * ricerche: ricerche iTunes per categoria (le stesse chiavi del menù "Brani" del gioco).
 *           Solo successi famosi, facili da riconoscere canticchiati.
 *           "@nome" = ricerca per ARTISTA: si tengono solo i brani in cui uno degli artisti si chiama
 *           esattamente così (cercando "gaia" iTunes trova anche "Gaia Noise", cercando "salmo" i salmi).
 *           "@nome1|nome2": si cerca nome1, valgono tutti i nomi (es. "@guè|guè pequeno").
 *           "Titolo / Artista": una CANZONE precisa (es. "Wannabe / Spice Girls"): si tiene solo quel brano.
 *           Le categorie "Nati negli anni" usano solo queste e le ricerche generiche, niente "@artista".
 * ricercheConAnno: ricerche con "{anno}", ripetute dal gioco per gli ultimi 3 anni (a gennaio e febbraio
 *           si parte dall'anno prima)
 *           (le categorie "ultimi 10 anni" restano aggiornate da sole, anno dopo anno).
 * paroleAlbumVietate: parole intere che, nel titolo dell'ALBUM, indicano raccolte,
 *           compilation o versioni non originali.
 * paroleVersioneVietate: parole che, tra parentesi o dopo " - " nel titolo del BRANO,
 *           indicano versioni live, remix, cover…
 */
window.RITORNELLO_RICERCHE = {
    ricerche: {
        tutto: [
            "top hits 1970s", "top hits 1980s", "80s number one hits", "top hits 1990s",
            "top hits 2000s", "top hits 2010s", "top hits 2020s", "grandi successi italiani",
            "vincitori sanremo", "tormentoni estivi", "canzoni da cantare", "@queen", "@abba", "@vasco rossi"
        ],
        italiane: [
            "grandi successi italiani", "vincitori sanremo", "tormentoni estivi italiani",
            "pop italiano anni 80", "pop italiano anni 90", "hit italiane 2010", "hit italiane 2020",
            "@lucio battisti", "@vasco rossi", "@883|max pezzali", "@jovanotti", "@laura pausini", "@eros ramazzotti",
            "@adriano celentano", "@mina", "@lucio dalla", "@ligabue", "@maneskin", "@mahmood"
        ],
        'italiane-moderne': [
            "@annalisa", "@elodie", "@marco mengoni", "@mahmood", "@maneskin", "@tananai", "@the kolors",
            "@ultimo", "@angelina mango", "@olly", "@boomdabash", "@blanco", "@gaia", "@elisa", "@giorgia"
        ],
        // rap: dal catalogo entrano solo i brani di genere hip-hop/rap (vedi scaricaCatalogo)
        rap: [
            "rap italiano", "trap italiana", "hit rap italiano", "@sfera ebbasta", "@lazza", "@geolier",
            "@salmo", "@marracash", "@guè|guè pequeno", "@ghali", "@tony effe", "@capo plaza", "@anna pepe|anna", "@ernia",
            "@shiva", "@tedua", "@kid yugi", "@artie 5ive"
        ],
        internazionali: [
            "top hits 1970s", "80s number one hits", "90s pop hits", "2000s pop hits",
            "2010s pop hits", "2020s pop hits", "@queen", "@abba", "@michael jackson", "@madonna",
            "@the beatles", "@bee gees", "@dua lipa", "@ed sheeran", "@adele", "@shakira"
        ],
        anni80: [
            "top hits 1980s", "80s number one hits", "80s pop hits", "pop italiano anni 80",
            "hit italiane anni 80", "@duran duran", "@eurythmics", "@a-ha", "@wham!", "@vasco rossi"
        ],
        '9000': [
            "90s number one hits", "90s eurodance hits", "90s pop hits", "2000s number one hits",
            "2000s pop hits", "@883|max pezzali", "@laura pausini", "@spice girls", "@britney spears", "@backstreet boys"
        ],
        // "Titolo / Artista" = canzone precisa: si tiene solo quel brano (vedi corrisponde in gioco.js)
        nati70: [
            "top hits 1980s", "top hits 1990s", "80s pop hits", "90s pop hits", "pop italiano anni 80",
            "pop italiano anni 90",
            "Like a Prayer / Madonna", "Vogue / Madonna", "Ordinary World / Duran Duran",
            "Here Comes the Rain Again / Eurythmics", "Sally / Vasco Rossi", "Siamo soli / Vasco Rossi",
            "Più bella cosa / Eros Ramazzotti", "Se bastasse una canzone / Eros Ramazzotti",
            "Strani amori / Laura Pausini", "La solitudine / Laura Pausini",
            "Hanno ucciso l'uomo ragno / 883", "Gli anni / 883", "Wonderwall / Oasis",
            "Smells Like Teen Spirit / Nirvana", "I Will Always Love You / Whitney Houston", "Hero / Mariah Carey"
        ],
        nati80: [
            "top hits 1990s", "90s pop hits", "2000s pop hits", "pop italiano anni 90", "hit italiane 2000",
            "Wannabe / Spice Girls", "Say You'll Be There / Spice Girls", "...Baby One More Time / Britney Spears",
            "Oops!... I Did It Again / Britney Spears", "I Want It That Way / Backstreet Boys",
            "Everybody (Backstreet's Back) / Backstreet Boys", "Urlando contro il cielo / Ligabue",
            "Happy hour / Ligabue", "Penso positivo / Jovanotti", "Ragazzo fortunato / Jovanotti",
            "Strani amori / Laura Pausini", "Più bella cosa / Eros Ramazzotti", "Gli anni / 883",
            "Sere nere / Tiziano Ferro", "Xdono / Tiziano Ferro", "Mentre tutto scorre / Negramaro",
            "Luce (tramonti a nord est) / Elisa"
        ],
        nati90: [
            "top hits 2000s", "2000s pop hits", "hit italiane 2000", "top hits 2010s", "2010s pop hits",
            "tormentoni estivi",
            "Alla mia età / Tiziano Ferro", "Ti scatterò una foto / Tiziano Ferro", "Potremmo ritornare / Tiziano Ferro",
            "Mentre tutto scorre / Negramaro", "Luce (tramonti a nord est) / Elisa",
            "Vieni a ballare in Puglia / Caparezza", "Applausi per Fibra / Fabri Fibra", "L'essenziale / Marco Mengoni",
            "Poker Face / Lady Gaga", "Bad Romance / Lady Gaga", "Umbrella / Rihanna", "We Found Love / Rihanna",
            "Rolling in the Deep / Adele", "Someone Like You / Adele", "Hips Don't Lie / Shakira",
            "Viva la Vida / Coldplay", "Firework / Katy Perry", "Happy / Pharrell Williams", "Wake Me Up / Avicii"
        ],
        recenti: [
            "2010s top hits", "2015 top hits", "2018 top hits", "2020 top hits", "2022 top hits",
            "2024 top hits", "2025 top hits", "tormentoni estivi", "@dua lipa", "@the weeknd", "@mahmood"
        ],
        bambini: [
            "sigle cartoni animati", "@cristina d'avena", "zecchino d'oro", "canzoni disney italiano",
            "@giorgio vanni", "canzoni per bambini"
        ]
    },

    ricercheConAnno: {
        'italiane-moderne': ["sanremo {anno}", "tormentoni estate {anno}", "successi italiani {anno}"],
        rap: ["rap italiano {anno}", "trap italiana {anno}"]
    },

    paroleAlbumVietate: [
        "greatest hits", "best of", "the best", "collection", "anthology", "compilation",
        "remaster", "remastered", "deluxe", "anniversary", "expanded", "live", "in concert",
        "unplugged", "acoustic", "karaoke", "tribute", "covers", "instrumental", "dj mix",
        "essential", "essentials", "raccolta", "antologia", "megamix", "box set",
        "various artists", "now that's what i call", "festivalbar", "remixes", "playlist",
        "lullaby", "ninna nanna", "piano"
    ],

    paroleVersioneVietate: [
        "live", "remaster", "remastered", "acoustic", "unplugged", "karaoke", "instrumental",
        "remix", "mix", "radio edit", "edit", "extended", "demo", "version", "versione", "cover",
        "re-recorded", "mono", "stereo", "taylor's version", "orchestral", "sped up", "slowed",
        "lullaby", "piano"
    ]
};
