// Instellingen van De Letterkapper voor de verbinding. De spelregels, tijden en laatjes staan bovenaan in regels.js.
window.KAPPER = {
  // Camera van een speler naar Nabil: [kbps, hoogte]. gewoon, en als die speler groot in beeld is.
  beeld: [520, 420], groot: [1300, 720],
  // Wat een speler terugkrijgt: alle camera's in één beeld. Het spel zelf tekent elke telefoon zelf.
  terug: [700, 736],
  broker: {}                   // leeg = gratis PeerJS-server (alleen om elkaar te vinden)
};
