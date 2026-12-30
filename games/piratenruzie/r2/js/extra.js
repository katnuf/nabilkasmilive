// De eigen momenten van Tong Verloren. De klanken komen uit basis/, zodat Anas ze op de pagina "Piratenruzie basis" kan kiezen.
import { speel, start } from '../../basis/geluid.js?v=40';
const F = {
  rek: () => { for (let i = 0; i < 4; i++) speel('rek', i * .19 - i * i * .0035); }, plop: () => speel('bonk'), boing: () => speel('twang'), blah: () => speel('kraai'), slurp: () => speel('fluit'),
  mmf: () => speel('jammer'), lach: () => speel('meeuw'), zing: () => { }, af: () => speel('stil'),
};
export const wek = () => start(), extra = n => F[n]?.(), extraPauze = () => { };
