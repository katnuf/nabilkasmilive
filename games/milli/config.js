// Instellingen van "Wie wil een millie". Alles wat je wilt aanpassen staat hier.
window.MILLI = {
  channel: 'nabilkasmilive',   // Twitch-kanaal voor "Vraag de chat"
  ladder: [1000, 2000, 4000, 8000, 16000, 32000, 64000, 125000, 250000, 500000, 1000000],  // één vraag per bedrag
  // Geen veilige bedragen: fout of te laat is terug naar 0. Je houdt je snorren alleen als je op tijd stopt.
  seconds: 60,                 // bedenktijd per vraag
  extraSeconds: 30,            // extra tijd die Nabil kan geven
  voteSeconds: 45,             // hoe lang de chat kan stemmen
  showSeconds: 6.4,            // openingsshow bij de start en animatie bij de laatste vraag. 0 = uit. De klok start pas daarna.
  flitsSeconds: 3.6,           // hoe lang de film van een hulplijn duurt (hoort bij drie/wereld.js)
  // Geluiden uit de map geluid/. Weggelaten = nog niet gekozen, dan klinkt een kort piepje. Muziek = [bestand, lengte van de lus in seconden].
  // hulp_ff, hulp_chat, hulp_nabil en hulp_pas: bij elke hulplijn een eigen jingle (jingle1 tot en met jingle5).
  // riser = spanning tussen "Laat antwoord zien" en goed of fout; het antwoord verschijnt na dat aantal seconden.
  // intro en laatste horen bij de twee animaties (start klinkt alleen als showSeconds op 0 staat). start en goed: zo lang wacht de muziek tot dat geluid is uitgeklonken.
  geluid: { vraag: ['vraag2', 36.9231], klik: 'klik1', riser: ['riser3', 3.4], goed: ['goed2', 1.6], fout: 'fout1', hulp: 'hulp4', hulp_ff: 'jingle2', hulp_chat: 'jingle1', hulp_nabil: 'jingle5', hulp_pas: 'jingle3', start: ['start3', 4.6], intro: 'intro1', laatste: 'laatste1', gewonnen: 'gewonnen3', tijd: 'tijd2' },
  volume: { m: 15, e: 29 },    // beginvolume (0-100) van muziek en geluidjes. Nabil past het aan met de schuiven boven in beeld.
  // Tussenserver die Nabils IP-adres verbergt. Gebruikersnaam en wachtwoord vul je in op het startscherm, NOOIT hier.
  // Je mag er meer invullen: het spel pakt de eerste die werkt. krap = weinig gratis data, dus zuinig beeld.
  turn: [
    { naam: 'ExpressTURN', urls: 'turn:free.expressturn.com:3478?transport=udp turn:free.expressturn.com:3478?transport=tcp' },
    { naam: 'Metered', krap: true, urls: 'turn:global.relay.metered.ca:80 turn:global.relay.metered.ca:80?transport=tcp turn:global.relay.metered.ca:443 turns:global.relay.metered.ca:443?transport=tcp' }
  ],
  broker: {}                   // leeg = gratis PeerJS-server (alleen om elkaar te vinden)
};
