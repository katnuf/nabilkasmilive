/* Proefversie: het spel bekijken met ?demo, zonder inloggen. Er is geen camera en er wordt niets opgeslagen.
   ?demo&speler is het scherm van speler 1, dat staat in een kader op de proefpagina. De vragen hieronder zijn alleen voor de proefversie. */
const BANK = {
  versie: 99,
  r1: `Welke kleur heeft de snor van professor Drerrie? | Oranje
Met hoeveel seconden begin je dit spel? | 60
Hoeveel spelers doen er mee aan De Slimste Drerrie? | 3
Wat draagt professor Drerrie op zijn neus? | Bril
Hoeveel rondes heeft dit spel? | 3
Wat hangt er in het groot aan de muur van de denkzaal? | Lamp/Gloeilamp/Peertje
Welke kleur heeft de trui van speler 2? | Blauw
Wat klapt er open als je eruit ligt? | Luik/Een luik
Wat krijgt de winnaar op zijn hoofd? | Pet/Hoed/Afstudeerpet
Hoeveel seconden krijg je erbij voor een goed antwoord in ronde 1? | 10
Wat staat er op elke lessenaar geschilderd? | Snor/Een snor
Waar staat de denkzaal vol mee? | Boeken/Boek
Welke kleur heeft de trui van speler 3? | Geel
Wat zegt professor Drerrie nooit? | Pas/Ik pas`,
  r2: `Professor: Krijtje, Vlinderdas, Pet, Schoolbord | Truien: Oranje, Blauw, Geel, Streepjes | Snorsoorten: Krulsnor, Walrussnor, Potloodsnor, Borstelsnor
In de denkzaal: Ladder, Wereldbol, Boekenkast, Luik | ...lamp: Bureau, Zak, Hang, Lava | Letters met een kap: Ê, Â, Ô, Û
Aan tafel: Vork, Servet, Bord, Peper | Winkelen: Mandje, Bonnetje, Kassa, Korting | Slapen: Dromen, Snurken, Pyjama, Laken`,
  r3: `Professor Drerrie | Snor | Bril | Pet/Hoed/Afstudeerpet | Slim/Slimste | Strik/Vlinderdas
De denkzaal | Boeken/Boek | Lamp/Gloeilamp | Luik | Lessenaar/Tafel | Ladder
Een snor | Haar/Haren | Krul/Krullen | Scheren/Scheermes | Bovenlip/Lip | Kam/Kammen
Dit spel | Vragen/Vraag | Puzzel/Puzzels | Finale | Seconden/Tijd | Nabil
Een livestream | Chat | Camera | Microfoon | Kijkers/Kijker | Emotes/Emote
Een schoolbord | Krijt/Krijtje | Leraar/Juf/Meester | Groen/Zwart | Wissen/Bordenwisser | Klas/School`
};
export default speler => ({
  sid: 'demo', uid: 'demo', host: !speler, demo: true, bank: BANK,
  spelers: cb => cb([]), zetten: cb => cb([]), stand: () => { }, zetStand: async () => { }, stuurZet: async () => { },
  leesInstelling: async naam => naam === 'drerrie' ? BANK : null, zetInstelling: async () => { }, geefCadeau: async () => { }
});
