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
