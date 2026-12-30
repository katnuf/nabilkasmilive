// Woorden om uit te beelden bij Tong Verloren.
// Aanpassen is makkelijk: zet woorden erbij of haal ze weg, met een komma ertussen.
// De kopjes zijn alleen om het overzichtelijk te houden. Dubbele woorden worden vanzelf overgeslagen.

export const GROEPEN = {
  dieren: `
    aap, olifant, kikker, slang, kip, pinguïn, krab, haai, paard, konijn, spin, giraffe, hond, kat, leeuw, koe, vlinder,
    schildpad, eend, beer, kangoeroe, octopus, krokodil, papegaai, mug, egel, flamingo, dinosaurus, slak, varken, uil, muis, kameel`,

  'piraten en zee': `
    piraat, schatkist, verrekijker, kanon, anker, roeien, vuurtoren, zeemeermin, ooglapje, houten been, schatkaart, zeeziek,
    surfen, snorkelen, duiker, vissen, hangmat, touwtrekken, palmboom, kokosnoot, kapitein, schatgraven, storm, zwemmen`,

  sport: `
    voetbal, tennis, basketbal, boksen, schaatsen, skiën, paardrijden, boogschieten, gewichtheffen, bowlen, golfen,
    touwtjespringen, skateboarden, wielrennen, judo, hockey, volleybal, hardlopen, klimmen, trampoline, ballet, darten,
    karate, hinkelen, limbodansen, armpje drukken, handstand, keeper, scheidsrechter, tafeltennis`,

  mensen: `
    dokter, kapper, politieagent, brandweerman, kok, ober, goochelaar, clown, robot, koning, prinses, cowboy, ridder,
    astronaut, schilder, dirigent, boer, tandarts, piloot, juf, bouwvakker, fotograaf, dj, zanger, buschauffeur, baby, oma,
    opa, superheld, sumoworstelaar, standbeeld, kabouter, detective, acrobaat, postbode, bakker`,

  doen: `
    tandenpoetsen, afwassen, stofzuigen, slapen, koken, autorijden, fietsen, niezen, lachen, huilen, gapen, snurken,
    strijken, douchen, scheren, haren wassen, ramen lappen, bellen, gamen, selfie maken, klappen, kushandje, knuffelen,
    zwaaien, sluipen, struikelen, toveren, jongleren, kietelen, was ophangen, cadeau uitpakken, koffer inpakken,
    gitaar spelen, piano spelen, drummen, viool spelen, trompet spelen, bellen blazen, ballon opblazen, veters strikken,
    make-up opdoen, in de rij staan, gras maaien, sneeuwpop maken, vliegeren, schaken, pannenkoek bakken, ei pellen,
    soep eten, hout hakken, breien, koe melken, sleutels kwijt, moonwalk`,

  dingen: `
    paraplu, lift, wc, föhn, wekker, ventilator, helikopter, vliegtuig, trein, motor, stoplicht, glijbaan, schommel,
    draaimolen, achtbaan, zaklamp, bril, hoed, schaar, magneet, jojo, kruiwagen, spiegel, wasmachine, boormachine, ladder,
    microfoon, popcorn, lolly, spaghetti, ijsje, banaan, citroen, hamburger, kauwgom, watermeloen, hete peper, taart, snor,
    tong, sneeuwballen, vuurwerk, wind, raket, laars, handschoen`,

  gevoel: `
    verliefd, boos, blij, moe, trots, verlegen, duizelig, koud, warm, jeuk, de hik, buikpijn, kiespijn, honger, dorst,
    spierballen, geheim, stoer, verrast, jarig`,
};

export const WOORDEN = [...new Set(Object.values(GROEPEN).join(',').split(',').map(w => w.replace(/\s+/g, ' ').trim()).filter(Boolean))];
