// Instellingen van "Verhalen van kijkers". Alles wat je wilt aanpassen staat hier.
export const V = '?v=2';                       // ophogen bij elke wijziging, ook in de html-bestanden
export const LOGO = '';                        // zet het logo in deze map en vul hier de naam in, bijvoorbeeld 'logo.webp'
export const LINK = 'nabilkasmilive.nl/verhalen';
export const MAX_TEKENS = 3000, MIN_TEKENS = 30;
export const SPELLEN = {
  ruzie: { knop: 'Ruzie', vraag: 'Met wie heb je ruzie, en waarom?', uitleg: 'Jij vertelt het, Nabil is de rechter.', tip: 'Wat gebeurde er? Wat deed jij, en wat deed de ander?', blad: 'Aanklacht', stuur: 'Dien mijn zaak in', binnen: 'Je zaak is ingediend',
    naam: 'Rechtbank', kort: 'Alle ruzies', open: 'De rechtbank is open', stuk: 'Zaak', eerste: 'Eerste zaak', leeg: 'Alle zaken zijn behandeld', wat: ['ruzie', 'ruzies'], roep: 'Heb jij ruzie?' },
  geheim: { knop: 'Geheim', vraag: 'Wat weet nog niemand?', uitleg: 'Biecht het op. Nabil opent je dossier.', tip: 'Wat is het geheim, en voor wie verberg je het?', blad: 'Vertrouwelijk', stuur: 'Verzegel mijn geheim', binnen: 'Je geheim is verzegeld',
    naam: 'Detective', kort: 'Alle geheimen', open: 'Het onderzoek begint', stuk: 'Dossier', eerste: 'Eerste dossier', leeg: 'Alle dossiers zijn gesloten', wat: ['geheim', 'geheimen'], roep: 'Heb jij een geheim?' },
  storytime: { knop: 'Storytime', vraag: 'Wat heb je meegemaakt?', uitleg: 'Iets geks, grappigs of engs. Nabil leest het voor.', tip: 'Begin bij het begin en bewaar het beste voor het laatst.', blad: 'Mijn storytime', stuur: 'Stuur mijn verhaal in', binnen: 'Je verhaal is binnen',
    naam: 'Verhalenverteller', kort: 'Alle storytimes', open: 'Er was eens…', stuk: 'Verhaal', eerste: 'Eerste verhaal', leeg: 'Alle verhalen zijn verteld', wat: ['storytime', 'storytimes'], roep: 'Heb jij een storytime?' }
};
// Gratis AI van Groq. Is een model op of gestopt, dan pakt hij het volgende. De sleutel vul je in de studio in, NOOIT hier.
export const AI = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'];
