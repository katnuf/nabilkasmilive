// Instellingen van "Wie is de Snor?". Alles wat je wilt aanpassen staat hier. De woorden, thema's en vragen staan in inhoud.js.
window.SNOR = {
  min: 5, max: 10,             // aantal spelers
  overleg: 75,                 // seconden om te praten na elk spel
  test: 60,                    // seconden voor de test
  volume: 45,                  // beginvolume (0-100) van de geluidjes. Nabil past het aan met de schuif in de regie.
  beeld: [[340, 360], [230, 270], [90, 180]],   // camera van een speler [kbps, hoogte]: tot 7 spelers, vanaf 8, en op een klein gratis plan
  broker: {}                   // leeg = gratis PeerJS-server (alleen om elkaar te vinden)
};
