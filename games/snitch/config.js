// Instellingen van "De Snitch". Alles wat je wilt aanpassen staat hier. De spelregels staan in regels.js.
window.SNITCH = {
  min: 6, max: 12,             // aantal spelers. Alle camera's lopen via de computer van Nabil: meer dan 12 kan (tot 16), maar vraagt een sterke computer.
  snitches: [[6, 1], [9, 2], [13, 3], [99, 4]],   // [tot en met zoveel spelers, zoveel snitches]. Er is altijd 1 advocaat en 1 undercover rechercheur.
  // De tijden in seconden. Nabil kan ze tijdens de stream aanpassen in de bediening.
  verhoor: 120,                // praten en stemmen in één
  erbij: 30,                   // zoveel komt erbij met de knop "30 seconden erbij"
  herstem: 30,                 // herstemmen bij gelijkspel
  sps: 15,                     // steen, papier, schaar
  snitch: 45, recherche: 30, advocaat: 30,   // de drie beurten in de nacht
  buit: 1000000,               // de buit van de bankoverval, in euro's. Alleen wie overblijft deelt mee.
  open: true,                  // true = bij de uitslag zie je wie op wie stemde. false = alleen het aantal stemmen.
  // Van deze momenten zijn er twee versies: A of B. De rest heeft er een. De lijst met alle momenten staat in klank.js.
  geluid: { wacht: 'A', nacht: 'A', sluip: 'A', verhoor: 'A', haast: 'A', duel: 'A', einde: 'A', flits: 'A', typ: 'A', enter: 'A', zoek: 'A', groen: 'A', rood: 'A', cel: 'A', hamer: 'A', gum: 'A', raak: 'A', onschuldig: 'A', winBoeven: 'A', winSnitch: 'A' },
  muziek: 28,                  // hoe hard de muziek staat, van 0 tot 100
  volume: 45,                  // beginvolume (0-100) van de geluidjes
  // Camera van een speler naar Nabil [kbps, hoogte]: tot 7 spelers, tot 10, daarboven, en op een klein gratis plan
  beeld: [[340, 360], [230, 270], [150, 216], [90, 180]],
  broker: {}                   // leeg = gratis PeerJS-server (alleen om elkaar te vinden)
};
