// Instellingen van het hele spel Piratenruzie. Instellingen van één ronde (tijden, aantal vragen) staan in het menu van die ronde en onthoudt je browser.
window.PIRAAT = {
  // Camera van een speler naar Nabil: [kbps, hoogte]. gewoon, en als die speler groot in beeld is.
  beeld: [420, 400], groot: [1300, 720],
  // Wat een speler terugkrijgt: alle camera's in één beeld. Het spel zelf tekent de telefoon zelf (scherm.js), dat kost dus geen verbinding.
  terug: [900, 736],
  door: 8,                     // zoveel tellen staat de uitslag van een ronde in beeld, daarna gaat het spel vanzelf door naar de volgende ronde
  broker: {}                   // leeg = gratis PeerJS-server (alleen om elkaar te vinden)
};
