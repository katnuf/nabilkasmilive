// ALLE WOORDEN VAN "HET VERBODEN WOORD"
// Elke kaart krijgt 5 woorden uit 5 verschillende bakjes hieronder, door elkaar geschud.
// Aanpassen, weghalen of toevoegen mag gewoon: zet een komma tussen de woorden.
// Het woord zelf, of een stuk ervan, mag de omschrijver niet zeggen.

const BAKJES = {
mensen: `Enzo Knol, Kalvijn, Dylan Haegens, Monica Geuze, NikkieTutorials, StukTV, Gio Latooy, MrBeast, IShowSpeed, Kai Cenat, PewDiePie, Khaby Lame, KSI,
Max Verstappen, Virgil van Dijk, Memphis Depay, Frenkie de Jong, Johan Cruijff, Arjen Robben, Wesley Sneijder, Louis van Gaal, Lieke Martens, Sifan Hassan, Femke Bol, Epke Zonderland, Sven Kramer, Ireen Wüst, Rico Verhoeven,
Cristiano Ronaldo, Lionel Messi, Kylian Mbappé, Mohamed Salah, Hakim Ziyech, Achraf Hakimi, LeBron James, Michael Jordan, Usain Bolt, Mike Tyson, Muhammad Ali,
Snelle, Ronnie Flex, Frenna, Suzan & Freek, André Hazes, Guus Meeuwis, Davina Michelle, Roxy Dekker, Tiësto, Martin Garrix, Jan Smit, Gerard Joling,
Linda de Mol, Chantal Janzen, Arjen Lubach, Jandino Asporaat, Najib Amhali, Humberto Tan, Paul de Leeuw, Willem-Alexander, Koningin Máxima,
Beyoncé, Rihanna, Drake, Eminem, Taylor Swift, Billie Eilish, Justin Bieber, Michael Jackson, Ed Sheeran, Shakira, The Rock, Kevin Hart, Tom Cruise, Will Smith, Jackie Chan, Elon Musk,
Albert Einstein, Vincent van Gogh, Rembrandt, Napoleon, Cleopatra, Barack Obama, Nelson Mandela, Mozart, Neil Armstrong, Picasso, Columbus`,

figuren: `SpongeBob, Nijntje, Donald Duck, Pikachu, Super Mario, Harry Potter, Shrek, Batman, Spider-Man, Elsa, Buzz Lightyear, De Hulk, Darth Vader, James Bond, Assepoester, Roodkapje, Pinokkio, Sneeuwwitje, Peter Pan, Kapitein Haak, Jack Sparrow,
Sinterklaas, De Kerstman, De Paashaas, De Tandenfee, Homer Simpson, Scooby-Doo, Tom en Jerry, Mickey Mouse, Winnie de Poeh, Bassie en Adriaan, Buurman en Buurman, Jip en Janneke, Dikkie Dik, Kabouter Plop, Samson, Mega Mindy, Piet Piraat, Kuifje, Garfield, Sherlock Holmes, Tarzan, King Kong, Robin Hood,
Titanic, Frozen, De Leeuwenkoning, Jurassic Park, Star Wars, Home Alone, Squid Game, Stranger Things, Expeditie Robinson, Wie is de Mol, Heel Holland Bakt, Boer zoekt Vrouw, The Voice, Het Jeugdjournaal,
Minecraft, Fortnite, Roblox, GTA, Pac-Man, Tetris, Among Us, Pokémon`,

plekken: `De Efteling, Walibi, Madurodam, De Erasmusbrug, De Euromast, Het Rijksmuseum, De Kuip, Schiphol, De Keukenhof, Kinderdijk, De Domtoren, Scheveningen, Texel, Zandvoort, Volendam, Giethoorn, Maastricht, Amsterdam, Rotterdam, Groningen, De Afsluitdijk,
De Eiffeltoren, De Big Ben, Het Colosseum, De Toren van Pisa, Het Vrijheidsbeeld, Hollywood, Las Vegas, New York, Disneyland, Parijs, Londen, Barcelona, Rome, Istanbul, Marrakech, Dubai, De Chinese Muur, De Mount Everest, De Noordpool, De Sahara, De Amazone, De Bermudadriehoek, Ibiza, Curaçao, Suriname, Marokko, Turkije, Spanje, Japan, Australië, IJsland, Brazilië, Hawaï, De maan, Mars,
De camping, Het zwembad, De snackbar, De dierentuin, De bibliotheek, Het politiebureau, De kapper, De woestijn, De kermis, Het vliegveld, De gevangenis, De zolder`,

dingen: `Paraplu, Trampoline, Fatbike, Skateboard, Stofzuiger, Afstandsbediening, Tandenborstel, Kerstboom, Wekker, Badeend, Magnetron, Bril, Spiegel, Drumstel, Gitaar, Springtouw, Knuffelbeer, Luchtballon, Onderzeeër, Kruiwagen, Vergrootglas, Verrekijker, Kompas, Anker, Schatkist, Kokosnoot, Ooglapje, Papegaai, Octopus, Dolfijn, Kangoeroe, Giraffe, Pinguïn, Krokodil, Vleermuis, Egel, Kameel, Dinosaurus,
Rolstoel, Brandblusser, Zaklamp, Hangmat, Slaapzak, Vuurwerk, Confetti, Spijkerbroek, Onderbroek, Zwembroek, Stropdas, Helm, Snor, Pruik, Oorbel, Tatoeage, Rollator, Tractor, Helikopter, Raket, Scooter, Step, Bakfiets, Stoplicht, Drempel, Flitspaal, Roltrap, Lift, Koelkast, Waslijn, Vliegenmepper, Toiletborstel`,

'eten en merken': `Frikandel, Kapsalon, Bitterbal, Stroopwafel, Hagelslag, Drop, Oliebol, Poffertjes, Pannenkoek, Kroket, Rookworst, Stamppot, Haring, Sushi, Shoarma, Pizza, Tosti, Popcorn, Suikerspin, Appelmoes, Knoflook, Ananas, Couscous, Pindakaas, Tompouce, Kaasfondue,
Nutella, Chocomel, Red Bull, Coca-Cola, McDonald's, Big Mac, KFC, Burger King, Domino's, Albert Heijn, Jumbo, HEMA, Action, IKEA, Marktplaats, Kruidvat, Nike, Adidas, Gucci, Rolex, Ferrari, Tesla, Volkswagen, Lego, Playmobil, PlayStation, Nintendo, iPhone, Netflix, YouTube, TikTok, Twitch, Snapchat, WhatsApp, Spotify, Google, Tikkie, OV-chipkaart, KLM, Ajax, Feyenoord, PSV, Pringles, Haribo, Crocs`,

begrippen: `Heimwee, Jetlag, Hoogtevrees, Kippenvel, Smoes, Nachtmerrie, Slappe lach, Verliefd, Jaloers, Zenuwachtig, Zeeziek, Muiterij, Schipbreuk, Flessenpost, Verstoppertje, Tikkertje, Polonaise, Moonwalk, Handstand, Snurken, Kietelen, Niezen, Fluisteren, Watertrappelen, Sollicitatie, Stage, Pensioen, Belasting, Hypotheek, Statiegeld, Zakgeld, Vakantiegeld, Korting, Verkiezingen, Rijexamen, Spijbelen, Nablijven, Tussenuur, Schoolreisje, Brugklas,
Koningsdag, Carnaval, Suikerfeest, Oudjaarsavond, Valentijnsdag, Elfstedentocht, Buitenspel, Penalty, Hattrick, Marathon, Wereldrecord, Olympische Spelen, Tweeling, Schoonmoeder, Buurman, Huisbaas, Scheidsrechter, Tandarts, Goochelaar, Buikspreker, Influencer, Livestream, Wachtwoord, Groepsapp, Algoritme, Emoji, Selfie, Karaoke, Cliffhanger, Refrein, Ondertiteling, Regenboog, Bliksem, Vulkaan, Zonsverduistering, Zwaartekracht, File, Rotonde, Inbreker, Detective`,
};

export const WOORDEN = Object.entries(BAKJES).flatMap(([bak, t]) => t.split(',').map(w => w.trim()).filter(Boolean).map(woord => ({ woord, bak })));
export const PER_KAART = 5;

const schud = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* n kaarten van 5 woorden, zonder herhaling; wat eerder al gebruikt is komt pas als de rest op is */
export function kaarten(n, gebruikt = []) {
  const oud = new Set(gebruikt), bak = {}; for (const b of Object.keys(BAKJES)) { const a = WOORDEN.filter(w => w.bak === b).map(w => w.woord); bak[b] = [...schud(a.filter(w => !oud.has(w))), ...schud(a.filter(w => oud.has(w)))]; }
  return Array.from({ length: n }, () => schud(schud(Object.keys(bak)).slice(0, PER_KAART).map(b => bak[b].shift())));
}
