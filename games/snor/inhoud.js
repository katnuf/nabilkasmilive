/* ===================== INHOUD: woorden, thema's en vragen (vrij aan te passen) ===================== */
const INHOUD={
/* Doorgetekend: per regel zes dingen die op elkaar lijken */
woorden:`bij, vlieg, wesp, mug, lieveheersbeestje, vlinder
gitaar, viool, ukelele, cello, banjo, harp
appel, tomaat, perzik, kers, sinaasappel, pruim
kat, vos, wolf, hond, konijn, muis
auto, bus, taxi, vrachtwagen, camper, tractor
zon, bloem, wiel, ster, spin, zonnebloem
slang, worm, touw, rivier, aal, sjaal
huis, schuur, kerk, moskee, kasteel, tent
hamer, bijl, schep, hark, bezem, golfclub
vliegtuig, vogel, raket, helikopter, drone, zweefvliegtuig
ijsje, microfoon, fakkel, lolly, wortel, trechter
boot, zeilboot, kano, piratenschip, surfplank, onderzeeër
koe, paard, ezel, geit, giraf, kameel
pizza, taart, klok, wiel, knoop, cd
fles, vaas, bowlingpin, parfum, thermoskan, ketchup
berg, vulkaan, piramide, tent, iglo, ijsberg
pet, hoed, helm, muts, kroon, tulband
schaar, bril, fiets, verrekijker, handboeien, halter
boom, broccoli, paddenstoel, paraplu, bloemkool, wolk
sleutel, zwaard, pijl, vork, mes, schroevendraaier
telefoon, tablet, tv, laptop, spiegel, schilderij
vis, haai, walvis, dolfijn, onderzeeër, kikkervisje
spook, kwal, octopus, lamp, tand, gordijn
bank, bed, stoel, bad, troon, hangmat
banaan, maan, croissant, boemerang, hoorn, glimlach
kaars, vuurwerk, vuurtoren, raket, potlood, sigaar
robot, astronaut, koelkast, sneeuwpop, wasmachine, ridder
eend, zwaan, kip, pauw, pinguïn, duif
voetbal, basketbal, aardbol, tennisbal, kerstbal, meloen
trein, tram, metro, rups, achtbaan, brug
hand, handschoen, cactus, kam, vork, boom
snor, baard, wenkbrauw, vleermuis, vlinderdas, meeuw
schoen, laars, sok, skeeler, slipper, voetbalschoen
oog, vis, ei, citroen, rugbybal, blad
hamburger, broodje, ufo, macaron, hoed, schildpad
ladder, spoorlijn, hek, trap, xylofoon, brug
pistool, föhn, boormachine, kraan, stofzuiger, waterpistool
theepot, gieter, olifant, koffiepot, wonderlamp, kan
hart, aardbei, peer, ballon, schild, druppel
draak, dinosaurus, krokodil, hagedis, kameleon, zeepaardje
egel, borstel, stekelvarken, kastanje, cactus, speldenkussen
rugzak, koffer, handtas, boodschappentas, cadeau, broodtrommel
kikker, pad, beer, aap, koala, panda
tafel, kruk, brug, bureau, pingpongtafel, piano
sneeuwvlok, ster, spinnenweb, ventilator, bloem, kompas
frietjes, popcorn, potloden, bloempot, prullenbak, emmer
rolstoel, kinderwagen, winkelwagen, kruiwagen, skelter, fiets
kwast, tandenborstel, lippenstift, pen, wasknijper, scheermes
regen, douche, waterval, fontein, tuinslang, tranen
radio, magnetron, oven, versterker, kluis, printer
slak, schelp, donut, kaneelbroodje, lolly, draaikolk
bom, kerstbal, granaatappel, bowlingbal, ananas, komeet
krab, kreeft, schorpioen, garnaal, spin, octopus
kraan, douchekop, tankstation, brandkraan, gieter, wastafel
circustent, draaimolen, reuzenrad, parasol, molen, vuurtoren
eiland, palmboom, strand, vakantie, schildpad, taart
snowboard, ski, skateboard, step, surfplank, strijkplank
heks, tovenaar, spook, vampier, vogelverschrikker, kabouter
zak geld, kerstman, aardappel, boksbal, ui, bokshandschoen
sushi, tapijt, hooibaal, wc-rol, slaapzak, tamboerijn`.split('\n').map(r=>r.split(',').map(w=>w.trim())),

/* Op Volgorde: thema | betekenis van 1 | betekenis van 100 */
themas:`Dieren | knuffelbaar | levensgevaarlijk
Eten | echt smerig | het lekkerste ooit
Dingen in huis | kan zo weg | kan ik niet zonder
Klusjes | doe ik met plezier | liever niet, nooit
Smoezen om te laat te komen | gelooft niemand | gelooft iedereen
Cadeaus | dank je, echt | huilen van geluk
Superkrachten | waardeloos | onverslaanbaar
Plekken voor een eerste date | vlucht nu | meteen verliefd
Geluiden | rustgevend | gek van worden
Beroepen | saai | elke dag avontuur
Vakantielanden | blijf thuis | morgen boeken
Dingen die je kwijtraakt | boeit niet | paniek
Snacks na middernacht | slecht idee | redding van de nacht
Geuren | heerlijk | ramen open
Sporten | kan ik slapend | breek ik iets
Dingen op school | leukste moment | nachtmerrie
Vervoer | sneller lopend | racetempo
Dingen die je op straat vindt | laten liggen | geluksdag
Films kijken met | alleen | de hele familie
Dingen in een horrorfilm | gezellig | ik slaap nooit meer
Wat je tegen je baas zegt | promotie | ontslag op staande voet
Uitvindingen | overbodig | veranderde de wereld
Kledingstukken | alleen thuis | rode loper
Kapsels | altijd goed | nooit meer
Snorren | amper te zien | een kunstwerk
Dingen in de koelkast | bijna op | reserve voor een maand
Dingen die koud zijn | lauw | vrieskou
Dingen die hard zijn | zacht als een wolk | diamant
Dingen die lang duren | een seconde | een eeuwigheid
Dingen die duur zijn | gratis | miljoenen
Dingen die groot zijn | een kruimel | een planeet
Redenen om wakker te liggen | niks aan de hand | geen oog dicht
Appjes van je moeder | lief | ik zit in de problemen
Dingen om te verzamelen | rommel | goudmijn
Manieren om wakker te worden | zalig | verschrikkelijk
Wat je zegt bij de kapper | tevreden klant | rechtszaak
Drankjes | nee bedankt | nog eentje
Buren | beste vrienden | ik ga verhuizen
Dingen in een vliegtuig | relaxed | gillen
Verjaardagen | vergeten | feest van het jaar
Hobby's | in slaap vallen | adrenaline
Stopwoordjes | charmant | hou op
Dingen die je op internet leest | klopt altijd | grote onzin
Zomerdingen | mag weg | kan niet zonder
Winterdingen | mag weg | kan niet zonder
Boodschappen | nooit nodig | elke dag nodig
Dingen in je broekzak | normaal | hoe komt dat daar
Slechte gewoontes | bijna schattig | direct stoppen
Dingen die plakken | glad | krijg je nooit meer los
Straffen van vroeger | viel mee | trauma
Pretparken | voor baby's | testament maken
Talenten | nutteloos | wereldberoemd
Dingen die glimmen | dof | zonnebril op
Verhalen van je opa | gehoord | vertel verder
Beloftes | meteen gebroken | voor altijd
Danspasjes | muurbloem | hele zaal kijkt
Spullen voor een onbewoond eiland | nutteloos | redt je leven
Dingen die je fluistert | mag iedereen weten | neem mee in je graf
Dingen bij de grenscontrole | loop maar door | mee naar het kamertje
Redenen om te bellen | had een appje kunnen zijn | bel direct`.split('\n').map(r=>r.split('|').map(w=>w.trim())),

/* Eén Gedachte: vraag | zes antwoorden. Het team moet zoveel mogelijk hetzelfde kiezen */
gedachten:`Het beste op brood | pindakaas, hagelslag, kaas, jam, smeerkaas, chocopasta
Dit neem je mee naar een onbewoond eiland | mes, telefoon, tent, zonnebrand, hengel, beste vriend
De lekkerste pizza | margherita, salami, tonijn, shoarma, vier kazen, hawaï
Hier ga je heen op vakantie | Marokko, Spanje, Turkije, Italië, Griekenland, Japan
De engste plek | kelder, kerkhof, bos, lift, zolder, tunnel
Het beste dier als maatje | hond, kat, papegaai, paard, konijn, slang
Dit doe je als eerste met een miljoen | huis kopen, auto kopen, op reis, sparen, weggeven, feest geven
De beste superkracht | vliegen, onzichtbaar, gedachten lezen, tijdreizen, supersterk, teleporteren
Het mooiste kapsel | fade, krullen, kaal, knot, matje, vlechten
De lekkerste snack | frikandel, kroket, bitterbal, kaassoufflé, nuggets, loempia
Dit vergeet je altijd | sleutels, oplader, portemonnee, afspraak, paraplu, wachtwoord
De fijnste dag | maandag, woensdag, donderdag, vrijdag, zaterdag, zondag
Zo wil je wakker worden | door de zon, door koffie, door een wekker, door een kind, door regen, vanzelf
De beste sport om te kijken | voetbal, boksen, tennis, darts, basketbal, kickboksen
Dit eet je bij de film | popcorn, chips, nacho's, snoep, ijs, niks
De mooiste kleur | blauw, rood, groen, zwart, oranje, paars
Het beste vervoer | auto, trein, fiets, vliegtuig, scooter, lopen
Een goede smoes | trein te laat, ziek, wekker stuk, file, hond ziek, vergeten
Dit koop je op de markt | vis, stroopwafel, fruit, sokken, olijven, bloemen
De beste snor | krulsnor, borstelsnor, potloodsnor, hangsnor, walrussnor, geen snor
Wat zegt een kapper altijd | hoe wil je het, kort of lang, druk vandaag, wat doe je, zo goed, gel erin
Het beste drankje | muntthee, cola, koffie, water, sinaasappelsap, ijsthee
Zo ziet een dief eruit | bivakmuts, capuchon, net pak, pet, zonnebril, heel gewoon
Het beste seizoen | lente, zomer, herfst, winter, carnaval, ramadan
De beste plek in de bus | achterin, voorin, bij het raam, gangpad, staan, bij de deur
Dit hoor je 's nachts | wind, kat, buren, regen, krakende trap, brommer
Het beste kamertje in huis | keuken, woonkamer, slaapkamer, badkamer, zolder, wc
De beste saus | mayonaise, ketchup, knoflooksaus, sambal, andalouse, curry
Dit zeg je als je de weg kwijt bent | bijna daar, even bellen, linksaf, sorry, kijk op maps, waar is dit
Het beste gereedschap | hamer, schroevendraaier, boormachine, ducttape, zaag, tang
De leukste baan | piloot, artiest, kok, dokter, streamer, brandweer
Het lekkerste toetje | ijs, tiramisu, brownie, baklava, fruit, appeltaart
Dit zit in een detectivetas | loep, notitieblok, zaklamp, handschoenen, camera, broodje
De beste bijnaam | baas, chef, koning, maestro, professor, kapitein
Dit breek je per ongeluk | telefoon, glas, bord, stoel, bril, belofte
Het beste feest | verjaardag, bruiloft, oud en nieuw, suikerfeest, Koningsdag, housewarming
Hier verstop je geld | matras, sok, vriezer, boek, plafond, bank
Het beste moment van de dag | ochtend, lunch, middag, avond, nacht, avondeten
Dit neem je mee naar oma | bloemen, taart, chocola, foto's, was, honger
De beste films gaan over | misdaad, liefde, oorlog, ruimte, superhelden, muziek
De beste geur | brood, koffie, regen, benzine, parfum, gras
Dit doe je in de file | bellen, zingen, mopperen, eten, podcast luisteren, staren
Een goede schuilplek | kast, onder het bed, achter het gordijn, kelder, boom, douche
De beste groente | tomaat, komkommer, paprika, aubergine, broccoli, wortel
Dit doe je als niemand kijkt | dansen, snoepen, zingen, neuspeuteren, spiegelen, niks
Het beste cijfer | 1, 3, 7, 10, 13, 100
De beste manier om te winnen | slim zijn, geluk, bluffen, samenwerken, snel zijn, valsspelen
Dit mis je na een week weg | bed, moeder, eten, wifi, huisdier, douche
De beste stad | Amsterdam, Rotterdam, Parijs, Istanbul, Marrakesh, New York
Zo maak je iemand blij | complimentje, eten, cadeau, knuffel, geld, grap
Dit ligt altijd in de auto | bonnetjes, water, zonnebril, oplader, kauwgom, muntgeld
De raarste gewoonte | nagelbijten, in jezelf praten, alles ruiken, tellen, fluiten, knokkels kraken
Het beste ontbijt | eieren, yoghurt, brood, pannenkoek, niks, cornflakes
Dit pakt een dief eerst | geld, telefoon, sieraden, tv, laptop, koekjes
De beste muziek voor onderweg | rap, pop, chaabi, house, R&B, radio
Dit doe je op zondag | slapen, voetbal, familie, schoonmaken, wandelen, streamen
Een teken dat iemand liegt | zweten, wegkijken, lachen, stotteren, te snel praten, heel stil zijn
De beste stoel | bureaustoel, bank, hangmat, kappersstoel, strandstoel, wc
Het beste cadeau | geld, parfum, sneakers, boek, reis, spelcomputer
Het lekkerste op de barbecue | kip, worst, vis, maïs, burger, lamskotelet`.split('\n').map(r=>{const[a,b]=r.split('|').map(w=>w.trim());return[a,b.split(',').map(w=>w.trim())]}),

/* De Inbraak: wat je hardop moet zeggen als je een opdracht krijgt */
zinnen:`Ik heb jeuk aan mijn neus
Wie heeft er gepoept?
Hatsjoe!
Mijn sok zakt af
Is er nog koffie?
Oeps, dat was mijn knie
Mama, ik ben op tv
Ik hoor een geit
Mijn snor kriebelt
Wat een mooie lamp
Ik moet eigenlijk plassen
Au, mijn teen
Hoe laat is het?
Heeft iemand een kauwgom?
Ik ruik pannenkoeken
Lekker weertje, hè?
Ik ben mijn sleutels kwijt
Boe!
Wie heeft het licht uitgedaan?
Mijn buik rommelt
Ik zag een spook
Doe jij de was vandaag?
Ik kan niet meer
Miauw
Mag het raam dicht?
Ik ben niet bang
Dat is niet mijn hand
Proost!
Wat stinkt hier zo?
Eén twee drie, test
Ik wil naar huis
Hebben we iets vergeten?
Mijn scheet, sorry
Sst, niet zo hard
Ik ben allergisch voor stof
Lekker gewerkt vandaag
Is dit een kluis of een koelkast?
Goedemorgen allemaal
Ik zweer het, ik was het niet
Wie wil er een snoepje?`.split('\n'),

/* De Schatting: vraag | antwoord | eenheid (jaartallen: eenheid 'jaar') */
feiten:`Hoe hoog is de Eiffeltoren? | 330 | meter
Hoe hoog is de Burj Khalifa? | 828 | meter
Hoe hoog is de Domtoren in Utrecht? | 112 | meter
Hoe hoog is de Euromast in Rotterdam? | 185 | meter
Hoe hoog is de Mount Everest? | 8849 | meter
Hoe hoog is de Kilimanjaro? | 5895 | meter
Hoe hoog is de Toubkal, de hoogste berg van Marokko? | 4167 | meter
Hoe hoog is de Vaalserberg? | 322 | meter
Hoeveel treden heeft de trap van de Domtoren? | 465 | treden
Hoeveel botten heeft een volwassen mens? | 206 | botten
Hoeveel landen zijn lid van de Verenigde Naties? | 193 | landen
Hoeveel toetsen heeft een gewone piano? | 88 | toetsen
Hoeveel seconden zitten er in een dag? | 86400 | seconden
Hoeveel minuten zitten er in een week? | 10080 | minuten
Hoeveel uur zit er in een gewoon jaar? | 8760 | uur
Hoeveel meter is een marathon? | 42195 | meter
Hoeveel stippen staan er samen op een dobbelsteen? | 21 | stippen
Hoeveel vakjes heeft een schaakbord? | 64 | vakjes
Hoeveel gekleurde vlakjes heeft een Rubiks kubus? | 54 | vlakjes
Hoeveel maanden is een olifant ongeveer zwanger? | 22 | maanden
Hoe hard gaat geluid door de lucht? | 343 | meter per seconde
Hoeveel kilometer is het van de aarde naar de maan? | 384400 | kilometer
Hoeveel kilometer is het rond de aarde? | 40075 | kilometer
Hoe diep is de Marianentrog ongeveer? | 10900 | meter
Hoe lang is de Nijl ongeveer? | 6650 | kilometer
Hoe lang is de Rijn ongeveer? | 1230 | kilometer
Hoe lang kan een blauwe vinvis ongeveer worden? | 30 | meter
Hoe breed is een voetbaldoel? | 732 | centimeter
Hoe hoog is een voetbaldoel? | 244 | centimeter
Op welke hoogte hangt een basketbalring? | 305 | centimeter
Op welke hoogte hangt de bullseye van een dartbord? | 173 | centimeter
Hoe ver sta je van het dartbord? | 237 | centimeter
Hoe hoog is een A4'tje? | 297 | millimeter
Hoe warm is de buitenkant van de zon ongeveer? | 5500 | graden
Hoeveel milliliter zit er in een gewoon blikje fris? | 330 | milliliter
Hoeveel letters telt het woord hottentottententententoonstelling? | 34 | letters
In welk jaar liep de eerste mens op de maan? | 1969 | jaar
In welk jaar viel de Berlijnse Muur? | 1989 | jaar
In welk jaar zonk de Titanic? | 1912 | jaar
In welk jaar werd Nintendo opgericht? | 1889 | jaar
In welk jaar begon YouTube? | 2005 | jaar
In welk jaar kwam de eerste iPhone uit? | 2007 | jaar
In welk jaar begon Coca-Cola? | 1886 | jaar
In welk jaar kregen we euromunten en eurobiljetten? | 2002 | jaar
In welk jaar werd Ajax opgericht? | 1900 | jaar
In welk jaar werd Feyenoord opgericht? | 1908 | jaar
In welk jaar werd PSV opgericht? | 1913 | jaar
In welk jaar werd FC Barcelona opgericht? | 1899 | jaar
In welk jaar begon Twitch? | 2011 | jaar
In welk jaar begon WhatsApp? | 2009 | jaar
In welk jaar begon Facebook? | 2004 | jaar
In welk jaar begon Instagram? | 2010 | jaar
In welk jaar werd Google opgericht? | 1998 | jaar
In welk jaar werd Netflix opgericht? | 1997 | jaar
In welk jaar werd LEGO opgericht? | 1932 | jaar
In welk jaar ging de Erasmusbrug open? | 1996 | jaar
In welk jaar was de watersnoodramp in Zeeland? | 1953 | jaar
In welk jaar werd de Eiffeltoren geopend? | 1889 | jaar
In welk jaar werd Marokko onafhankelijk? | 1956 | jaar
In welk jaar werd Suriname onafhankelijk? | 1975 | jaar
In welk jaar won Nederland het EK voetbal? | 1988 | jaar
In welk jaar begon de Tweede Wereldoorlog? | 1939 | jaar
In welk jaar kwam de eerste PlayStation uit in Japan? | 1994 | jaar`.split('\n').map(r=>{const[a,b,c]=r.split('|').map(w=>w.trim());return[a,+b,c]}),

/* voor "Hoeveel kilometer is het van ... naar ...?" (hemelsbreed, wordt uitgerekend) */
steden:[['Amsterdam',52.37,4.9],['Marrakesh',31.63,-8],['Parijs',48.86,2.35],['Istanbul',41.01,28.98],['Rome',41.9,12.5],['Madrid',40.42,-3.7],['Londen',51.51,-.13],['New York',40.71,-74.01],['Dubai',25.2,55.27],['Tokio',35.68,139.69],['Paramaribo',5.85,-55.2],['Caïro',30.04,31.24],['Stockholm',59.33,18.07],['Athene',37.98,23.73],['Berlijn',52.52,13.4],['Lissabon',38.72,-9.14],['Sydney',-33.87,151.21],['Kaapstad',-33.92,18.42],['Willemstad op Curaçao',12.11,-68.93],['Jakarta',-6.2,106.85],['Rio de Janeiro',-22.91,-43.17],['Tanger',35.76,-5.83]]
};
