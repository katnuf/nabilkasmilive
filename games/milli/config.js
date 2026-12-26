// Instellingen van "Wie wil een millie". Alles wat je wilt aanpassen staat hier.
window.MILLI = {
  channel: 'nabilkasmilive',   // Twitch-kanaal voor "Vraag de chat"
  ladder: [1000, 2000, 4000, 8000, 16000, 32000, 64000, 125000, 250000, 500000, 1000000],  // één vraag per bedrag
  safe: [3, 7],                // veilige punten: na deze vragen zak je niet meer onder dat bedrag
  seconds: 60,                 // bedenktijd per vraag
  extraSeconds: 30,            // extra tijd die Nabil kan geven
  voteSeconds: 45,             // hoe lang de chat kan stemmen
  // Tussenserver die Nabils IP-adres verbergt. Gebruikersnaam en wachtwoord vul je in op het startscherm, NOOIT hier.
  // Je mag er meer invullen: het spel pakt de eerste die werkt. krap = weinig gratis data, dus zuinig beeld.
  turn: [
    { naam: 'ExpressTURN', urls: 'turn:relay1.expressturn.com:3478?transport=udp turn:relay1.expressturn.com:3478?transport=tcp turns:relay1.expressturn.com:443?transport=tcp' },
    { naam: 'Metered', krap: true, urls: 'turn:global.relay.metered.ca:80 turn:global.relay.metered.ca:80?transport=tcp turn:global.relay.metered.ca:443 turns:global.relay.metered.ca:443?transport=tcp' }
  ],
  broker: {}                   // leeg = gratis PeerJS-server (alleen om elkaar te vinden)
};
