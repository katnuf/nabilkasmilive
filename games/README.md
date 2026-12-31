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

## Wie wil een Millie (`games/milli/`)

1 speler tegen de klok, met de camera van Nabil erbij. Sinds 31 december 2026 in dezelfde 3D-kleistijl als de andere spellen: een tv-studio met publiek en een toren van munten. Bekijken zonder inloggen: `games/milli/proef.html`, met voorbeeldvragen.

- `host.js` is de kant van Nabil (spelregels, klok, vragen trekken, verbindingen), `speler.js` die van de speler, `telefoon.js` het staande venster voor TikTok. `shared.js` tekent alles aan de hand van `S`, het beeld dat de host stuurt. Het goede antwoord gaat pas mee na de onthulling.
- Het hostpaneel (`regie.html`) gaat altijd vanzelf open in een eigen venster. Het is zelf leeg: `host.js` zet `#regie` en het cadeaukaartje erin, en haalt ze terug als het venster dichtgaat. `$` in `shared.js` zoekt in allebei de vensters. Knoppen en vragen aan de host horen daar, nooit in het streambeeld.
- `drie/`: het 3D-beeld (three.js). `wereld.js` bevat het decor en elke animatie. `three.js` en `modellen.js` (5 MB) nooit helemaal lezen. Lukt 3D niet, dan blijft de foto `studio.webp` staan.
- Geen poppetjes voor de speler of de host: de camera's zijn de poppetjes. Het 3D-publiek blijft wel. Zo wil Anas het.
- Bovenaan, boven de camera van Nabil, blijft een strook vrij voor de dono goal.
- Vragen: `vragen.js` en `extra.js` zijn versleuteld, want deze repo is openbaar. Zet nooit leesbare vragen of de regiecode in de repo.
- De versie zonder host, voor op de telefoon, staat in de repo `snorgames`. Die gebruikt eigen vragen, niet deze.
- Er staat `?v=` achter elk bestand dat een ander bestand laadt, ook in `drie/`. Hoog dat overal tegelijk op.

## De Slimste Drerrie (`games/drerrie/`)

3 spelers, 3 rondes, met de camera van Nabil erbij. Sinds 31 december 2026 in dezelfde 3D-kleistijl als de andere spellen: een bibliotheek (de denkzaal) met professor Drerrie. Bekijken zonder inloggen: `games/drerrie/?demo`, met testspelers en de telefoon van speler 1 ernaast.

- `host.js` is de kant van Nabil (spelregels, klok, verbindingen), `speler.js` die van de speler, `telefoon.js` het staande venster voor TikTok. `shared.js` tekent alles aan de hand van `S`, het beeld dat de host stuurt. Het goede antwoord gaat pas mee als de vraag voorbij is.
- `regie.html` is het losse venster met de bediening. Het is zelf leeg: `host.js` zet het blok `#regie` erin en haalt het terug als het venster dichtgaat. Gebruik in `host.js` de eigen `$`, die zoekt in allebei de vensters. Meldingen voor Nabil gaan naar de regie, nooit in beeld.
- `wereld/`: het 3D-beeld (three.js en `kern.js` van De Snitch, modellen uit Blender). `zaal.js` bevat het decor en elk filmpje als functie van de tijd. `three.js` en `modellen.js` (6 MB) nooit helemaal lezen. Alleen het beeldvenster van Nabil draait dit live. Lukt 3D niet, dan blijft een vaste achtergrond over en spelen de opgenomen filmpjes.
- `film/`: dezelfde filmpjes, opgenomen voor spelers en TikTok, liggend (`-l`) en staand (`-s`). De teksten (ronde, naam, logo) komen er los overheen, tijden in `FILM` in `shared.js`. Iets veranderd in `wereld/`? Neem ze opnieuw op met `scripts/drerrie/neem.py`. De losse poppetjes komen uit `plaatjes.py`.
- Modellen opnieuw maken: `pip install bpy`, dan `python3 scripts/drerrie/drerrie.py games/drerrie/wereld/modellen.js 32`.
- De klappen in de filmpjes vallen gelijk met de geluiden in `geluid/`. De geluiden en muziek zijn door Anas gekozen: niet vervangen.
- Plekken op de stream staan in `drerrie.css` als `--x --y --w --h` in procenten van de breedte, per moment (`data-f`) en per beeldkeuze (`data-m`). Bovenaan blijft tussen 48.7 en 77.2 een strook van 6.6 hoog vrij voor de dono goal.
- Namen staan los op de onderrand van de camera, zonder balk erachter. Zo wil Anas het.
- De proefversie heeft een blok Zelf testen om meteen naar een moment te springen. Anas test graag in de chat: `scripts/drerrie/proefpagina.py` maakt er een losse pagina van, het artefact "De Slimste Drerrie testen".
- Op een telefoon of tablet draait het beeldvenster zonder live 3D, met de opgenomen filmpjes.
- Vragen: `vragen.js` is versleuteld, want deze repo is openbaar. Zet nooit leesbare vragen of de regiecode in de repo. Een nieuwe lijst maak je met `scripts/drerrie-vragen.mjs`, en daarna gaat `VERSIE` in `host.js` omhoog. De vragen in `demo.js` zijn alleen voor de proefversie.
- Er staat `?v=` achter elk bestand dat een ander bestand laadt, ook in `wereld/`. Hoog dat overal tegelijk op.

## De Snitch (`games/snitch/`)

6 tot 12 spelers. Opgezet zoals Wie is de Snor: `host.js` is de kant van Nabil, `speler.js` die van de speler, `mozaiek.js` stuurt alle camera's in één beeld. Bekijken zonder inloggen: `games/snitch/?demo`, met testspelers en het scherm van één speler ernaast.

- `regels.js`: alle spelregels en tijden, zonder beeld. `S` weet alle rollen: stuur die nooit naar een speler. `voor(id)` is wat één speler mag weten, `beeld()` wat de stream ziet.
- `regie.html` is het losse venster met de bediening. Het is zelf leeg: `host.js` zet het blok `#regie` erin en haalt het terug als het venster dichtgaat.
- `toneel.js` legt camera's, titels en panelen over het beeld. `studioPlan` is de stream, `driePlan` het scherm van een speler met animaties, `spelerPlan` zijn scherm als 3D niet kan. Op de stream en in het regiepaneel staat bij een speler alleen de naam. De rol zie je 's nachts bij wie naar voren komt, en na afloop.
- `basis/` en `scenes/`: het 3D-beeld (three.js, modellen uit Blender). `basis/modellen.js` (11 MB) en `basis/modellen_licht.js` (4,8 MB, voor spelers) nooit helemaal lezen. `basis/studio.js` kiest per moment de scène uit `scenes/spel.js`.
- Een speler ziet dezelfde animaties, in een lichte stand op zijn eigen toestel (`laadLicht` in `toneel.js`). Er gaat dus geen extra beeld over de verbinding van Nabil. `sceneV` bepaalt wat zijn scène te zien krijgt: alleen wat in `voor(id)` staat. Loopt het niet soepel, dan zakt eerst de scherpte (`meet` in `basis/studio.js`) en gaan de animaties daarna vanzelf uit. Valt een pagina om, dan start hij de volgende keer zonder animaties (`sessionStorage snitch.3d`).
- Wie slaapt, speelt het droomspel: geld vangen met een mand (`droomspel.js`, scène `Droom` in `scenes/speler.js`). Zo is iedereen 's nachts met zijn telefoon bezig en valt niet op wie er aan de beurt is. Ook wie al uit het spel is speelt mee, en zonder 3D is er een platte versie. De score blijft op het eigen toestel: wie wakker was heeft minder gevangen, dus delen zou rollen verklappen.
- Houd het licht voor telefoons. Gemeten in WebKit blijft het spelersscherm rond 640 tot 740 MB. Scènes die niet meer nodig zijn ruimt `vergeet` op. Gebruik op het scherm van een speler geen `cqw` of `cqh`: Safari rekent die verkeerd uit binnen `zoom`.
- `politie.js` tekent het laptopscherm van de rechercheur, met de camera van de gezochte speler. Het bureau van de advocaat staat in `toneel.js`. De tijden (`ZOEK` en `AKTE`) staan in `regels.js`.
- `klank.js` en map `geluid`: eigen werk, gemaakt met vrije opnames (VSCO 2 CE en VCSL, CC0). Alles laadt voordat er geklikt is. De intro is versie C (gekozen door Anas), van andere momenten kiest de host zelf A of B in de regie.
- Er staat `?v=` achter elk bestand dat een ander bestand laadt, ook in `basis/` en `scenes/`. Hoog dat overal tegelijk op, anders worden bestanden dubbel geladen.
- De gedeelde stijl, de Blender-bron en de werkwijze staan in het artefact "De Snitch basis" van Anas (LEESMIJ.md).

## Piratenruzie (`games/piratenruzie/`)

4 spelers in 2 teams: De Krulsnorren (rood, plek 1 en 2) tegen De Borstelsnorren (geel, plek 3 en 4). Vijf rondes, en de verdiende kokosnoten zijn de schoten in de finale. Vrolijk, nooit eng, alleen snorren, korte animaties. Bekijken zonder inloggen: `games/piratenruzie/?demo`.

**Vanaf 30 december 2026 is deze map de bron.** De losse pagina's van de rondes op claude.ai zijn alleen nog om te proberen.

- **Het spel loopt vanzelf door**: intro (`intro/`), ronde 1 t/m 5, finale. Nabil klikt één keer op Start het spel. Na een uitslag wacht het `door` tellen (`config.js`) en gaat dan met een korte golf (`#golf`, met de tussenstand erop) naar het filmpje van de volgende ronde. Er komt nooit een hoofdpagina tussen. Het bord is alleen de wachtkamer vooraf. De volgende ronde staat al geladen klaar (`klaarzetten` en `naar` in `host.js`), dus lees namen en stand pas in `RONDE.begin`.
- **De telefoon heeft een eigen ontwerp, voor een scherm dat rechtop staat** (`scherm.js` + `telefoon.css`). Er gaat géén video van het spel over de lijn: dat liep vast en was een klein breedbeeld-plaatje. In plaats daarvan:
  - **Animaties** zijn staande filmpjes in `staand/` (720 bij 1480, H.264, samen 20 MB). De telefoon haalt ze meteen op en speelt ze zelf af (`film.js`), gelijk met de stream. Verander je een animatie, neem dan ook het staande filmpje opnieuw op: `python3 scripts/piratenruzie/film.py r3` (namen staan bovenin `film.js`). De camera's voor rechtop staan in de `film.js` van elke ronde, bij `aspect < .75`.
  - **De finale** tekent de telefoon zelf van opzij (`zee.js`) en **Ooglapjes** als kaart van boven (`kaart.js`), met losse plaatjes uit de 3D in `staand/los/` (`scripts/piratenruzie/sprites.py`). Nabil stuurt alleen waar alles is.
  - Uitslag, wachtkamer, golf en de papegaaien van Telepathie zijn gewone html in `scherm.js`.
  - Alle schermen los bekijken kan zonder spel: geef `maakScherm(...).toon({ ik, s, v })` een beschrijving, zie bovenaan `scherm.js`.
- `index.html` is het spel om de rondes heen. `host.js` is de kant van Nabil (plekken, stand, camera's, verbinding), `speler.js` die van een speler, `scherm.js` tekent het telefoonscherm.
- Ligt er een ander venster over het spelscherm, dan zet de browser het tekenen stil. `host.js` laat het spel dan toch doorlopen met een klokje (`lussen`) en waarschuwt Nabil in het hostvenster.
- Elke ronde is een eigen pagina die in een iframe draait: `r1` (Telepathie en de finale), `r2` (Tong Verloren), `r3` (Ooglapjes), `r4` (Het verboden woord), `r5` (Aura farm). De volgorde staat in `RONDES` in `gedeeld.js`.
- `basis/` is van alle rondes samen: stijl, piraten, boten, zee, geluid, camera's, hostvenster. Een wijziging daar geldt meteen overal. `modellen.js` (6,5 MB), `muziek.js` en `klanken.js` nooit helemaal lezen.
- Alle knoppen van Nabil staan in een eigen venster, zodat de stream er geen last van heeft. In de html zet je `data-host="Titel"` op wat van de host is, zie bovenaan `basis/hostvenster.js`. Het hostvenster laat de knoppen van de ronde en van het spel eromheen samen zien. Dit geldt voor elk nieuw spel.

### Een ronde en de rest van het spel
- De ronde leest `window.PIRATENRUZIE`: `namen`, `stand`, `host`, `ronde` en `telefoon` (wie er op zijn eigen telefoon speelt). Zonder dat object werkt een ronde ook los, met zijn eigen testinstellingen.
- Klaar? De ronde stuurt `piratenruzie:einde` (`einde()` in `basis/ploeg.js`). Winnaar 3 kokosnoten, verliezer 1, gelijkspel allebei 2.
- `RONDE.begin(film)` start de ronde, `RONDE.klaar` is waar zodra de uitslag in beeld staat. `RONDE.vast` (alleen Ooglapjes) is iets groots dat één keer naar de telefoons gaat, zoals het parcours. `RONDE.lagen` en `RONDE.heel` gebruikt niemand meer.
- `window.RONDE.scherm(plek)` zegt wat speler 0 t/m 3 op zijn telefoon ziet. Zet daar nooit in wat die speler niet mag weten. Wat er allemaal in kan staat bovenaan `scherm.js`. `RONDE.doe(plek, wat, waarde, geleden)` is wat hij terug doet; `geleden` is hoeveel tellen geleden, zodat tegelijk loslaten eerlijk is.
- `film: 'r3'` in een scherm laat dat staande filmpje schermvullend zien, `uit: {...}` de uitslag, `rol` en `aan` maken het lintje op de kaart (Jij raadt, Kijk mee). De blinde stuurman krijgt nooit `vaart` of `zee`.
- Microfoons: `cameras.mic([...])` in een ronde bepaalt wie er te horen is, op de stream en bij de andere spelers.

### Piraten gaan nergens doorheen
Gebruik in een ronde nooit de kale `Boot`, maar `Dek` (met katapult, alleen de finale en Telepathie) of `VrijDek` (alle andere rondes) uit `basis/dek.js`. Die zetten de piraten zo neer dat hoeden, snorren en armen vrij blijven van mast, zeil en elkaar. Verplaats je iets op een boot, kijk dan ook de animatie en het eindscherm na.

### Testen in je eentje
Vul in het hostvenster de plekken aan met testspelers en klik op "Speel zelf mee". Dan opent het telefoonscherm van die speler in een los venster (`test.js`). Lege plekken en testspelers zonder venster speel je op het spelscherm zelf, of de computer doet het (instellingen van de ronde).

## De Letterkapper (`games/letterkapper/`)

4 spelers in 2 teams: De Kammen (blauw, plek 1 en 2) tegen De Scharen (rood, plek 3 en 4). Een eigen woordduel in een kapperszaak: raad het woord, open een laatje, en de besten spelen de finale. Een potje duurt ongeveer 6 minuten, een kort potje 4.

Drie manieren om te openen:
- `?sid=...`: een stream met Nabil, zoals de andere spellen. Wie geaccepteerd is, komt vanzelf op een vrije plek (blauw, rood, blauw, rood). Nabil klikt één keer op Start het spel.
- zonder iets erachter: **zonder host**. Iemand opent een kamer en deelt de link (`?kamer=CODE`). Geen account en geen camera's, wel dezelfde animaties. Op de telefoon van wie de kamer opent draaien de regels (`kamer.js`). Er is nog nergens op de site een link naartoe.
- `?demo`: de proefversie (`proef.html`), met telefoon, stream en regie op één pagina.

Goed om te weten:
- `regels.js`: alle regels en getallen, zonder beeld. `S` weet het woord en wat er in de laatjes zit: stuur naar spelers alleen `beeld()`. Een zet van een telefoon gaat altijd door `zet(i, a)`, die kijkt of hij aan de beurt is.
- `toneel.js`: al het beeld en alle animaties, liggend voor de stream (`PLAN`) en rechtop voor een telefoon (`PLAN_STAAND`). Een telefoon krijgt alleen de stand en tekent het spel zelf. Nieuwe animaties werken dus vanzelf op allebei, maar kijk ze ook rechtop na.
- `telefoon.js`: het scherm van een speler. Onderin staat alleen wat hij nu nodig heeft: toetsenbord, laatje openen of één zin. De camera van Nabil staat altijd bovenin tussen de twee scores (klasse `methost`), behalve tijdens de intro en het afvallen, net als op de stream. Zonder host valt die plek weg.
- Lege plekken speelt de computer. Valt een speler weg, dan neemt de computer het na 9 tellen over tot hij terug is. Ververst Nabil, dan staat het potje op pauze.
- Zwakke telefoons: `soepel` in `toneel.js` verlaagt de scherpte, en viel de pagina twee keer om (`sessionStorage letterkapper.3d`), dan komt er een platte ladekast.
- `drie/modellen.js` (2,3 MB), `drie/three.js` en `woorden.js` nooit helemaal lezen. `config.js` is voor de camera's en de verbinding.
- Geluid op de telefoon staat tijdens een stream eerst uit, anders komt het via de microfoon dubbel op de stream.
- Woordenlijst: OpenTaal (CC BY 3.0).

## Oma's Koffer (`games/oma/`)

Eén of twee spelers, 26 koffers en oma die belt met een bod. De bedragen zijn speelgeld en er is geen cadeau. Een potje duurt ongeveer 6 minuten.

**Vanaf 30 december 2026 is deze map de bron.** De pagina op claude.ai is alleen nog om te proberen.

Drie manieren om te openen:
- `?sid=...`: een stream met Nabil. Wie geaccepteerd is, komt in de wachtkamer. Nabil kiest in het losse venster wie er aan de beurt is, of laat het lot beslissen. Bovenaan de wachtkamer kiest hij 1 speler of 2 spelers.
- zonder iets erachter: **met de familie op één telefoon**, zonder host, account of camera (`familie.js`). Er is nog nergens op de site een link naartoe.
- `?demo`: de proefversie (`proef.html`), met telefoon, stream en regie op één pagina.

Met 2 spelers (regels van Anas):
- Allebei een eigen koffer, daarna om de beurt een koffer open. Bij elk bod geldt: wie het eerst op Ja, oma drukt, krijgt het. De knoppen gaan pas open als het bedrag er staat (`TIJD.race`).
- De ander kiest dan: zijn eigen koffer houden of die van de vertrekker pakken. De koffer die hij niet kiest gaat open en is weg. Daarna speelt hij alleen verder.
- Drukt niemand, dan blijven hun twee koffers over. Oma wijst één speler aan die ziet wat erin zit. De ander kiest: houden of stelen. Dat bedrag staat alleen op de telefoon van wie mag kijken (`geheim(i)` in `regels.js`): zet het nooit in `beeld()` en nooit op de stream.
- In `S.sp` staan de spelers, `S.beurt` is wie er aan de beurt is. Een zet komt binnen als `doe(a, i)` en `regels.js` kijkt of speler `i` dat mag.

De ranglijst (`ranglijst.js`): iedereen die ooit speelde staat er één keer in, met zijn beste potje. Na elk potje komt de top 10 vanzelf in beeld, op de stream en op de telefoons. Hij staat in `sessions/instellingen/secret/oma` (alleen admins), met een kopie op de computer van Nabil. In het losse venster kan Nabil hem in beeld zetten en iemand eruit halen. De familieversie heeft een eigen lijst op het toestel zelf.

Goed om te weten:
- `regels.js`: alle regels, bedragen, tijden en de zinnen van oma, zonder beeld. `S.inhoud` weet wat er in de koffers zit: stuur naar een speler alleen `beeld()`. Ook Nabil weet het niet. `solo` is spelen zonder host.
- `podium.js` en `kern.js`: het 3D-huis, helemaal met code gemaakt. Liggend voor de stream, staand voor de telefoon (`KAST`). Alles staat links en rechts gelijk, dat is een wens van Anas. `katten.js` en `omas.js` zijn de katten en oma.
- `toneel.js` legt camera's, borden en het briefje over de stream, `telefoon.js` over de telefoon. Een telefoon krijgt alleen de stand en tekent het spel zelf. Nieuwe animaties kijk je dus op allebei na.
- `host.js` belt alleen wie er spelen: hun camera's komen op de stream. Elke speler krijgt de camera van Nabil (video 1) en die van de andere speler (video 2), en hoort ze allebei. Instellingen staan in `verbinding.js`.
- Hapert de telefoon van een speler, of zit iemand naast Nabil? In het losse venster kan Nabil zelf koffers aantikken, opnemen en ja of nee zeggen. Ververst Nabil, dan staat het potje op pauze.
- `momenten.js` zegt welk geluid bij welk moment hoort, `klank.js` speelt het af. De geluiden zijn gekozen door Anas. `geluid/LICENTIE.txt` moet erbij blijven staan.
- Geluid op de telefoon staat tijdens een stream eerst uit, anders komt het via de microfoon dubbel op de stream.
- De stijl: een rustig, cute oud oma-huis. Weinig spullen, effen vlakken, geen drukke patronen.
- `three.js` nooit helemaal lezen.

## Truth or Bluf (`games/truthorbluf/`)

Een afvaltoernooi met 2, 4, 8 of 16 spelers. Elk duel is 1 tegen 1 en 1 potje, ook de finale: twee koffers, in één zit het geld. Het lot kiest wie stiekem in zijn eigen koffer kijkt. Die bluft, de ander kiest houden of ruilen. Een toernooi met 16 spelers duurt ongeveer 20 minuten.

Drie manieren om te openen:
- `?sid=...`: een stream met Nabil. Iedereen die geaccepteerd is komt in de wachtkamer. In het losse venster kiest Nabil wie er meedoen, vult hij aan met de computer of loot hij.
- zonder iets erachter: **zonder host**, in een kamer met een code (`kamer.js`). Op afstand met camera's, of samen in één kamer zonder camera. Er is nog nergens op de site een link naartoe.
- `?demo`: de proefversie (`proef.html`), met telefoon, stream en knoppen op één pagina.

Goed om te weten:
- `regels.js`: alle regels en tijden, zonder beeld. `S.geld` weet waar het geld zit: dat gaat nooit mee in `beeld()` voordat de koffers open zijn. `geheim(i)` vertelt het alleen aan de speler die mag kijken, `spiek()` alleen aan het losse venster van de host (en alleen als hij dat aanvinkt).
- Elke ronde heeft een eigen plek (`WERELDEN`): saloon, spelshow, maffia, en de finale altijd in de kluis. Met 8 spelers valt de spelshow weg, met 4 ook de maffia.
- `toneel.js`: al het beeld, liggend voor de stream (`lig`) en rechtop voor een telefoon (`sta`). Een telefoon krijgt alleen de stand en tekent het spel zelf. Kijk wijzigingen dus op allebei na.
- De decors, koffers en lijsten zijn foto's uit Blender (`plaatjes`), de kluisdeur is een filmpje (`film`). Een koffer is een vel met 23 beelden: dicht, 11 keer open met goud, 11 keer open en leeg. `-s` is de kleine versie voor telefoons.
- Wie bluft kan op zijn telefoon officieel zeggen wat erin zit. Bij het openen zie je dan TRUTH of BLUF.
- Tijdens een duel zijn alleen de twee spelers en Nabil te horen. Nabil kan dat uitzetten bij Beeld en stem.
- `host.js` en `speler.js` werken zoals bij De Letterkapper: alles loopt via de computer van Nabil, spelers krijgen nooit elkaars IP-adres. Tijdens een duel gaan alleen de twee spelers en Nabil in het mozaïek, dan zijn ze scherp.
- `kamer.js`: hier maken telefoons wel rechtstreeks verbinding. De twee spelers sturen hun beeld naar elkaar en naar `direct` meekijkers (`config.js`), en die geven het door. Wie niet speelt is een foto die elke 3,5 seconden ververst.
- Geluid: eigen werk, met vrije opnames (VSCO 2 CE en VCSL, CC0). Op de telefoon staat het tijdens een stream eerst uit, anders komt het via de microfoon dubbel op de stream.

## Verhalen van kijkers (`verhalen/`)

Geen gewoon spel: het loopt altijd. Kijkers sturen in op `verhalen/`. Launch op de accountpagina opent twee vensters:

- `studio.html` is het beeldvenster voor de stream. Daar draait alles: camera's, licht, tekst, muziek en geluid.
- `regie.html` is het losse mixervenster voor een ander scherm: muziek, volumes, spel, plek, gast en verhalen. Het is zelf leeg. Het beeldvenster zet het blok `#regie` erin en haalt het terug als het venster dichtgaat.

Bekijken zonder inloggen: `verhalen/studio.html?demo`, en dan Open de mixer.

- Het logo (`logo-oranje.webp`, `logo-blauw.webp`) staat alleen op de knop: op de voorpagina en in `account.html`. Niet in het spel zelf.
- `scenes.js` en `plek.js`: de 18 plekken (r = rechtbank, d = detective, v = verteller). Achtervoegsel z = vrolijk, g = met gast. `plek.js` zegt waar camera en tekst zitten in 1920x1080.
- `toneel.js`: licht, tekst op het papier, beweging en geluidseffecten. Een verhaal wordt per plek over bladzijden verdeeld.
- `muziek.js`: de liedjes en de mixer. De mp3's zijn zelf gemaakt met vrije opnames (VSCO 2 CE en VCSL, CC0). Elk bestand heeft vooraan en achteraan 0,25 seconde extra, zodat de lus naadloos is.
- `config.js`: teksten, maximale lengte en AI-modellen.
- `studio.js` laat de AI elk nieuw verhaal netjes maken zolang het beeldvenster open staat. De sleutel staat in `sessions/instellingen/secret/verhalen`, nooit in de code.
- Een verhaal is `nieuw`, `klaar` (mag op stream), `check` (eerst zelf lezen) of `gehad`.

Dit staat in de Firestore-regels (sinds 28 december 2026). `admin()` is de bestaande functie die kijkt of iemand admin is.

```
match /verhalen/{id} {
  allow read, update, delete: if admin();
  allow create: if request.auth != null && request.auth.token.email_verified == true
    && request.resource.data.keys().hasOnly(['cat', 'tekst', 'naam', 'status', 'at'])
    && request.resource.data.cat in ['geheim', 'ruzie', 'storytime']
    && request.resource.data.tekst is string && request.resource.data.tekst.size() >= 1 && request.resource.data.tekst.size() <= 3000
    && request.resource.data.naam is string && request.resource.data.naam.size() <= 30
    && request.resource.data.status == 'nieuw' && request.resource.data.at == request.time
    && getAfter(/databases/$(db)/documents/verhaalLimiet/$(request.auth.uid)).data.id == id
    && getAfter(/databases/$(db)/documents/verhaalLimiet/$(request.auth.uid)).data.at == request.time;
}
match /verhaalLimiet/{uid} {
  allow create, update: if request.auth != null && request.auth.uid == uid
    && request.resource.data.keys().hasOnly(['at', 'id']) && request.resource.data.at == request.time
    && (resource == null || request.time > resource.data.at + duration.value(60, 's'));
  allow delete: if request.auth != null && request.auth.uid == uid && request.time > resource.data.at + duration.value(60, 's');
}
```
