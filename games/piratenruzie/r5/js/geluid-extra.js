// De eigen momenten van Aura farm. De klanken komen uit basis/, zodat Anas ze op de pagina "Piratenruzie basis" kan kiezen.
import { speel } from '../../basis/geluid.js?v=42';
let laatst = 0;
export const startExtra = () => { }, pauzeExtra = () => { };
export function extra(naam) {
  if (naam === 'aura') { const nu = performance.now(); if (nu - laatst < 2200) return; laatst = nu; speel('aura'); }
  if (naam === 'prrt') for (let i = 0; i < 3; i++) speel('fluit', i * .5);
}
