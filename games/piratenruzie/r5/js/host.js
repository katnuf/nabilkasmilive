// De hostbediening. Staat los van het spel: hij luistert naar 'piratenruzie:staat' en geeft opdrachten via doe(naam, waarde).
// Later in een eigen venster: laat daar dezelfde staat binnenkomen en stuur dezelfde opdrachten terug, de rest blijft gelijk.
export function maakHost(el, doe, onderwerpen) {
  const $ = s => el.querySelector(s);
  el.innerHTML = `<header><h2>Host</h2><button type="button" class="klein" data-doe="verberg">Verbergen</button></header>
    <p id="hOnderwerp"><b></b><span></span></p>
    <div class="oordeel" data-bij="bewijzen"><button type="button" class="goed" data-doe="goed">Goed<kbd>G</kbd></button><button type="button" class="fout" data-doe="fout">Fout<kbd>F</kbd></button><button type="button" class="dubbel" data-doe="dubbel">Dubbel<kbd>D</kbd></button></div>
    <div class="rij stap"><span>Bod</span><button type="button" data-doe="bod" data-w="-1" aria-label="Bod eentje lager">−</button><output id="hBod">0</output><button type="button" data-doe="bod" data-w="1" aria-label="Bod eentje hoger">+</button></div>
    <div class="rij knoppen"><button type="button" data-doe="beurt" data-bij="bieden">Andere team</button><button type="button" data-doe="speler" data-bij="klaarstaan bewijzen">Andere speler</button><button type="button" data-doe="terug" data-bij="bewijzen">Eén terug<kbd>⌫</kbd></button><button type="button" data-doe="omdraaien" data-bij="resultaat">Uitslag omdraaien</button><button type="button" data-doe="pauze"><span id="hPauze">Pauze</span><kbd>P</kbd></button><button type="button" data-doe="ander" data-bij="onderwerp bieden klaarstaan bewijzen">Ander onderwerp</button></div>
    <label class="kies" data-bij="onderwerp bieden klaarstaan">Zelf kiezen<select id="hKies"><option value="">Kies een onderwerp</option></select></label>`;
  onderwerpen.slice().sort((a, b) => a.naam.localeCompare(b.naam, 'nl')).forEach(o => { const x = document.createElement('option'); x.value = o.i; x.textContent = o.naam; $('#hKies').append(x); });
  el.addEventListener('click', e => { const b = e.target.closest('[data-doe]'); if (b) doe(b.dataset.doe, Number(b.dataset.w) || 0); });
  $('#hKies').addEventListener('change', e => { if (e.target.value !== '') doe('kies', Number(e.target.value)); e.target.value = ''; e.target.blur(); });
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.target.closest?.('input,select,textarea')) return;
    const k = { g: 'goed', f: 'fout', d: 'dubbel', p: 'pauze', Backspace: 'terug' }[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (k && doe(k)) e.preventDefault();
  });
  addEventListener('piratenruzie:staat', ({ detail: s }) => {
    const soort = { aftellen: 'klaarstaan', natijd: 'bewijzen' }[s.fase] || s.fase;
    el.querySelectorAll('[data-bij]').forEach(x => { x.hidden = !x.dataset.bij.split(' ').includes(soort); });
    $('#hOnderwerp b').textContent = s.onderwerp ? s.onderwerp.naam : ''; $('#hOnderwerp span').textContent = s.onderwerp ? s.onderwerp.let : '';
    $('.stap').hidden = !s.bod || !['bieden', 'klaarstaan', 'bewijzen'].includes(soort); $('#hBod').textContent = s.bod; $('#hPauze').textContent = s.pauze ? 'Verder' : 'Pauze';
    onderwerpen.forEach(o => { const x = $(`#hKies option[value="${o.i}"]`); x.hidden = x.disabled = s.gebruikt.includes(o.i); });
  });
}
