// Instellingen van Truth or Bluf voor de camera's en de verbinding. De spelregels en tijden staan bovenaan in regels.js.
window.TOB = {
  // Camera van een speler naar Nabil: [kbps, hoogte]. groot = wie er in het duel zit, klein = de rest tijdens een duel.
  groot: [1300, 720], beeld: [320, 300], klein: [140, 200],
  // Wat een speler terugkrijgt: alle camera's in één beeld. Het spel zelf tekent elke telefoon zelf.
  terug: [800, 736],
  // Zonder host: camera van een speler rechtstreeks naar de anderen: [kbps, hoogte]. tegen = naar de tegenstander, kijk = naar wie meekijkt.
  tegen: [900, 540], kijk: [380, 360], direct: 4,      // direct = aan zoveel meekijkers stuurt een speler zelf. Zij geven het beeld door aan de rest.
  broker: {}                                           // leeg = gratis PeerJS-server (alleen om elkaar te vinden)
};
