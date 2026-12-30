// Instellingen van Oma's Koffer voor de camera's en de verbinding. De spelregels staan in regels.js, de teksten en het volume in config.js.
export const VERBINDING = {
  speler: [900, 540], spelerGroot: [1500, 720],      // camera van de speler naar Nabil: [kbps, hoogte], gewoon en als hij groot in beeld is
  host: [500, 360],                                  // camera van Nabil naar de telefoon van de speler
  broker: {}                                         // leeg = gratis PeerJS-server (alleen om elkaar te vinden)
};
