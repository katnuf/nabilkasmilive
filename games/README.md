# Een spel toevoegen

1. Zet het spel in `games/<id>/index.html`.
2. Voeg een regel toe in `games/games.js` met `url: 'games/<id>/'`.

Zodra de admin op "Start spel" klikt, opent het spel met `?sid=...`: bij de admin in een eigen venster (met daarnaast de lobby los in `account.html?lobby`, zodat Nabil die buiten de stream kan zetten), bij elke geaccepteerde speler in een iframe.
Login is al geregeld. Het spel gebruikt alleen dit:

```html
<script type="module">
import { openSpel } from '../../js/kasmi.js';
const spel = await openSpel();
if (spel.host) {
  spel.spelers(lijst => {});                 // [{uid, username, photo}]
  spel.zetten(lijst => {});                  // [{uid, type, value, n, at}]
  await spel.zetGeheim({ antwoord: 'B' });   // alleen de host kan dit lezen
  await spel.zetStand({ vraag: 1, tekst: '...', opties: ['..'] });
} else {
  spel.stand(s => {});                       // live stand van de host, null als er nog niets is
  await spel.stuurZet('antwoord', 'B', 1);   // (type, waarde, vraagnummer)
}
</script>
```

- `value` is tekst (max. 500 tekens) of een getal. Een speler heeft 1 zet tegelijk; een nieuwe overschrijft de vorige.
- Zet het goede antwoord nooit in `zetStand` of in de code van de pagina voordat de vraag voorbij is: spelers kunnen dat lezen.
- Toon gebruikersnamen met `textContent`, nooit met `innerHTML`.

## Wie is de Snor? (`games/snor/`)

- `inhoud.js`: woorden, thema's en vragen. Vrij aan te vullen, één per regel.
- `config.js`: tijden, volume en camerakwaliteit.
- Dertien spellen, in `SPELLEN` in `regels.js`. De host vinkt ze aan of uit onder Spellen. Een nieuw spel staat vanzelf aan.
- `regels.js`: alle spelregels, zonder beeld. Draait in het venster van Nabil. `S` weet wie de snor is: stuur die nooit naar een speler.
- `mozaiek.js`: iedereen ziet iedereen. Nabil plakt alle camera's in vakjes op één videobeeld en stuurt dat naar de spelers, zij knippen het weer uit. Uit te zetten onder Camera.
- `schik.js`: waar iedereen staat. De reacties na het scheren, en het staande scherm van een speler.
- De speler krijgt hetzelfde beeld als de kijkers (`voor(id)` = `beeld()` plus zijn eigen geheime info) en draait dezelfde `studio()` en films. Wat alleen voor de kijkers is (meekijken, wie er riep), gaat bewust niet mee.
- `beeld.js`: tekent de studio en het telefoonscherm. `host.js`, `speler.js` en `telefoon.js` (TikTok) regelen de verbinding.
- `decor.js` en map `decor`: zes ruimtes, elk met licht aan en licht uit, liggend en staand. Begin en einde in `design` uit `config.js`, daartussen elke ronde een andere.
- `anim.js` en de mappen `clip` en `film` (beeldvullende foto's van elke plek, liggend en staand apart): intro (16,6 s), nieuwe ronde (2,4 s), stemming (1,4 s), geschoren (1,3 s) en onthulling (6,6 s). `ONTHUL` moet gelijk zijn aan `ONTHULT` in `regels.js`. De geluiden lopen gelijk met deze tijden.
- `kijk.js`: meekijken met één speler tijdens een spel. Het beeld komt uit `meekijk()` in `regels.js`: nieuwe geheime info voor de snor hoort daar niet in te staan.
- De uitslag: de host kiest wie aan de beurt is (`bekijk()` in `regels.js`).
- `klank.js` en map `geluid`: alle geluiden, eigen werk. Welke versie (A, B of C) staat in `geluid` in `config.js`.
- `bots.js`: testspelers, om het spel alleen te proberen of aan te vullen tot 5.

### Telefoons van spelers: houd het licht
Een iPhone sluit een pagina af die te veel geheugen gebruikt ("Er heeft zich herhaaldelijk een probleem voorgedaan"). In de intro kwam de oude versie op ruim 3 GB uit, nu blijft een heel potje rond of onder 1,2 GB (gemeten in WebKit, lege pagina is 270 MB). Daarom geldt voor spelers (`.spl`, `speler`):
- Het beeld wordt geschaald met `zoom`, niet met `transform: scale`. Zo krijgt elke laag de echte grootte in plaats van 1920 breed.
- De intro is een kant-en-klaar filmpje: `film/intro-staand.mp4` en `film/intro-liggend.mp4`. Alleen de camera's van de spelers liggen er los overheen. Verandert de intro in `anim.js`, neem dan ook deze twee opnieuw op.
- `LICHT` in `anim.js` heeft lichte versies van de films. Geen `filter`, geen `blur`, zo min mogelijk grote lagen. `stopFilm` laat video's, doeken en foto's meteen los.
- Geen weer, nevel of andere lussen op de achtergrond.

### Verbinding
- `host.js` meet elke 3 seconden per speler het verlies (`meetNet`) en kiest een trap (`r.niv`, 0 is goed, 3 is heel slecht). Beeld gaat omlaag, geluid heeft altijd voorrang.
- Valt beeld of data weg, dan belt de host vanzelf opnieuw. Een speler die ververst, komt vanzelf terug op zijn eigen plek (`sessionStorage snor.mee`).
- Camera > "Verbindingsrapport kopieren" geeft een logboek om problemen op te zoeken.

### Pauze en samenvatting
- "Camera's" (toets C) zet het spel stil: `pauze()` in `regels.js` schuift alle tijden op. "Demp mij" is toets J.
- `samenvatting()` telt per test wie op 1 stond. Hij gaat pas naar spelers na de onthulling, want er staat in wie de snor is.
