// Instellingen van het hele spel Piratenruzie. Instellingen van één ronde (tijden, aantal vragen) staan in het menu van die ronde en onthoudt je browser.
window.PIRAAT = {
  // Camera van een speler naar Nabil: [kbps, hoogte]. gewoon, en als die speler groot in beeld is.
  beeld: [420, 400], groot: [1300, 720],
  // Wat een speler terugkrijgt: alle camera's in één beeld, en het beeld van het spel zelf (alleen als dat mag, zie scherm() in elke ronde).
  terug: [560, 736], spel: [1300, 540],
  door: 8,                     // zoveel tellen staat de uitslag van een ronde in beeld, daarna gaat het spel vanzelf door naar de volgende ronde
  broker: {}                   // leeg = gratis PeerJS-server (alleen om elkaar te vinden)
};
