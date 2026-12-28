/* Nepverhalen om het spel te bekijken met ?demo. Alles is verzonnen en er wordt niets opgeslagen. */
const L = [
  ['ruzie', 'De laatste kapsalon', 'Yassin', 'Mijn huisgenoot en ik hadden samen één kapsalon besteld, omdat we allebei bijna blut waren. We hadden heel duidelijk afgesproken: ieder de helft.\n\nIk ga twee minuten naar de wc. Twee minuten! Ik kom terug en er liggen nog drie frietjes en een blaadje sla in dat bakje. Hij kijkt me aan en zegt: "Ja, jij was te lang weg."\n\nSindsdien praat ik niet meer met hem. We wonen nog wel samen, dus we sturen elkaar appjes vanaf de bank. Hij vindt dat ik overdrijf. Ik vind dat hij me vijf euro en zijn excuses schuldig is. Wie heeft er gelijk?'],
  ['ruzie', 'Mijn zus draagt mijn jas', '', 'Mijn zus heeft mijn nieuwe winterjas aangedaan naar een feestje, zonder het te vragen. Ik zag het pas op haar story.\n\nNu zit er een vlek op en zij zegt dat die er al zat. Ik heb de jas vier dagen. Er zat geen vlek op.'],
  ['ruzie', 'De groepsapp zonder mij', 'Sanne', 'Mijn vrienden hebben een tweede groepsapp gemaakt zonder mij. Ik kwam erachter omdat iemand per ongeluk in de verkeerde app schreef: "Zeg het niet tegen Sanne."\n\nIk ben dus Sanne.\n\nZe zeggen dat het voor mijn verjaardag was. Maar mijn verjaardag is pas over acht maanden.'],
  ['geheim', 'De plant van oma', '', 'Drie jaar geleden ging mijn oma op vakantie en moest ik op haar plant passen. Die plant had ze al sinds haar trouwdag. Ik ben hem gewoon vergeten.\n\nToen ze terugkwam stond er een nieuwe. Precies dezelfde soort, van het tuincentrum, voor twaalf euro. Ze zei nog: "Wat is hij mooi gegroeid bij jou."\n\nZe geeft hem nu elke ochtend water en praat ertegen over opa. Ik heb het nog nooit aan iemand verteld.'],
  ['geheim', 'Ik kan helemaal niet autorijden', 'Moes', 'Mijn hele familie denkt dat ik mijn rijbewijs heb. We hebben er zelfs taart voor gegeten. Ik ben gewoon gezakt en durfde het niet te zeggen.\n\nElke keer als iemand vraagt of ik wil rijden, heb ik zogenaamd last van mijn knie. Dat is nu al twee jaar zo. Mijn moeder heeft een afspraak gemaakt bij de fysio.'],
  ['storytime', 'De verkeerde bruiloft', 'Karim', 'Vorig jaar was ik uitgenodigd voor de bruiloft van een collega. Grote zaal, veel mensen, alles erop en eraan. Ik kom binnen, ik geef mijn envelop af, ik pak een bord eten. Heerlijk.\n\nNa een uur sta ik te dansen met een oom die me de hele tijd "neef" noemt. Ik denk: gezellige familie. Dan komt het bruidspaar binnen. Ik kijk naar de bruidegom. Ik ken die hele man niet.\n\nBlijkt dat er twee zalen waren. Mijn collega zat aan de overkant. Ik wilde weglopen, maar die oom hield me vast voor de familiefoto. Ik sta dus nu ingelijst bij mensen thuis die ik nog nooit heb gesproken.\n\nHet ergste is mijn envelop. Daar zat vijftig euro in. Die ben ik niet gaan terugvragen.'],
  ['storytime', 'Opgesloten bij de kapper', '', 'Ik viel in slaap in de wachtruimte van de kapper, achterin op de bank. Toen ik wakker werd was alles donker en zat de deur op slot.\n\nIk heb een uur op het raam staan kloppen. Mensen zwaaiden terug.']
];
const eigen = () => { try { return JSON.parse(localStorage.getItem('verhalen.demo')) || []; } catch { return []; } };
let n = 0; const lijst = L.map(([cat, titel, naam, verhaal]) => ({ id: 'd' + n++, cat, titel, naam, verhaal, tekst: verhaal, status: 'klaar', at: n }));
lijst.push({ id: 'dx', cat: 'ruzie', titel: 'Voorbeeld: eerst zelf lezen', naam: '', status: 'check', reden: 'Herkenbare persoon wordt beschuldigd', verhaal: 'Zo ziet een verhaal eruit dat de AI liever eerst aan jou laat zien. Jij beslist of het op stream mag.', tekst: '', at: 99 });
export default function () {
  let cb; const door = () => cb?.(lijst.filter(x => x.status !== 'gehad').map(x => ({ ...x })));
  return {
    ingelogd: true, bevestigd: true, isAdmin: async () => true,
    stuur: async d => { await new Promise(r => setTimeout(r, 500)); try { localStorage.setItem('verhalen.demo', JSON.stringify([...eigen(), { id: 'e' + Date.now(), status: 'klaar', titel: 'Net ingestuurd', verhaal: d.tekst, at: Date.now(), ...d }].slice(-10))); } catch { } },
    volg: f => { cb = f; const haal = () => { for (const v of eigen()) if (!lijst.some(x => x.id === v.id)) lijst.push(v); door(); }; setTimeout(haal); addEventListener('storage', e => { if (e.key === 'verhalen.demo') haal(); }); return () => { cb = null; }; },
    gehad: async () => lijst.filter(x => x.status === 'gehad'),
    zet: async (id, d) => { Object.assign(lijst.find(x => x.id === id), d); door(); }, 
    weg: async ids => { for (const id of ids) lijst.splice(lijst.findIndex(x => x.id === id), 1); door(); },
    leesInst: async () => ({}), zetInst: async () => { }, leesTurn: async () => null
  };
}
