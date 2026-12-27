// Instellingen van "De Slimste Drerrie". Alles wat je wilt aanpassen staat hier.
window.DRERRIE = {
  channel: 'nabilkasmilive',   // Twitch-kanaal voor de chat in beeld
  start: 60,                   // seconden waarmee iedereen begint
  vragen: 12,                  // ronde 1: aantal vragen (kies een getal dat je door 3 kunt delen, dan begint iedereen even vaak)
  goed: 10,                    // ronde 1: seconden erbij per goed antwoord
  hartjes: 2,                  // ronde 2: zoveel fouten mag je maken per beurt, daarna gaat de puzzel vanzelf naar de volgende
  puzzels: 3,                  // ronde 2: aantal puzzels
  verband: 30,                 // ronde 2: seconden erbij per verband
  aftrek: 20,                  // finale: seconden eraf bij de tegenstander per goed antwoord
  minBeurt: 5,                 // ronde 1 en 2: wie bijna op 0 staat, krijgt per beurt nog zoveel seconden
  minFinale: 20,               // een finalist begint nooit met minder
  lezen: { r1: 2.5, r2: 2, r3: 1.5 },   // zoveel seconden om te lezen voordat de klok gaat lopen
  wissel: 1,                   // zoveel seconden na een pas voordat de klok van de volgende speler loopt
  volume: { m: 22, e: 45 },    // beginvolume (0-100) van muziek en geluidjes. Nabil past het aan met de schuiven in de regie.
  // Muziek per ronde: [bestand in geluid/, lengte van de lus in seconden]. Losse geluidjes staan daar ook in, met dezelfde naam als hieronder.
  muziek: { r1: ['ronde1', 17.142857], r2: ['ronde2', 20.869565], r3: ['finale', 15.238095] },
  geluid: ['intro', 'tik', 'tiksnel', 'vraag', 'goed', 'verband', 'raak', 'fout', 'pas', 'hart', 'spanning', 'eruit', 'zwaai', 'win'],
  broker: {}                   // leeg = gratis PeerJS-server (alleen om elkaar te vinden)
};
