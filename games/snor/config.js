// Instellingen van "Wie is de Snor?". Alles wat je wilt aanpassen staat hier. De woorden, thema's en vragen staan in inhoud.js.
window.SNOR = {
  min: 5, max: 10,             // aantal spelers
  overleg: 75,                 // seconden om te praten na elk spel
  test: 60,                    // seconden voor de test
  design: 'kapsalon',          // hier begint en eindigt het spel: kapsalon, verhoor, steeg, theater, landhuis of bewaking. De andere wisselen per ronde.
  // De geluiden: per moment versie A (Fluitje), B (Film) of C (Strak), zie de map geluid. Gekozen door Nabil. Voor de winnaar bewust geen geluid.
  geluid: { intro: 'A', naam: 'B', ronde: 'A', stem: 'A', span: 'B', blijft: 'A', weg: 'A', finale: 'A', onthul: 'B', goed: 'A', fout: 'C', stapel: 'B', tik: 'A', tijd: 'B', geld: 'B', licht: 'A', knip: 'B', wacht: 'B', spel: 'A', overleg: 'A' },
  muziek: 30,                  // hoe hard de achtergrondmuziek staat, van 0 tot 100
  volume: 45,                  // beginvolume (0-100) van de geluidjes. Nabil past het aan met de schuif in de regie.
  beeld: [[340, 360], [230, 270], [90, 180]],   // camera van een speler [kbps, hoogte]: tot 7 spelers, vanaf 8, en op een klein gratis plan
  broker: {}                   // leeg = gratis PeerJS-server (alleen om elkaar te vinden)
};
