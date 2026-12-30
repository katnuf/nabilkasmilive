/* Proefversie: het spel bekijken met ?demo, zonder inloggen. Alle spelers zijn testspelers, er is geen camera en er wordt niets opgeslagen. */
export default function () {
  return {
    sid: 'demo', uid: 'demo', host: true, demo: true,
    spelers: cb => cb([]), zetten: cb => cb([]), stand: () => { }, zetStand: async () => { },
    leesInstelling: async () => null, zetInstelling: async () => { }, geefCadeau: async () => { }
  };
}
