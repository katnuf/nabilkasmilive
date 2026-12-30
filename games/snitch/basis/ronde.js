// Elke ronde is een klasse die hiervan erft. Zo passen alle rondes straks vanzelf in het spel.
//   maak()       bouwt de scène één keer op (plek, figuren, beeldscherm-onderdelen)
//   start(b)     de ronde komt in beeld. b is spel.beeld() uit regels.js, of niets in de proefversie
//   update(dt)   elke tel van het beeld. this.t = seconden sinds start
//   stop()       de ronde gaat uit beeld
import { V3, tijd, lerp, zacht, klem, matVerf, verf } from './kern.js?v=41';
import * as T from './three.js?v=41';
import { Figuur, CREW } from './figuur.js?v=41';
export class Ronde {
  constructor(podium, hud) { this.p = podium; this.hud = document.createElement('div'); this.hud.className = 'hud'; this.hud.hidden = true; hud.append(this.hud); this.f = []; this.g = new T.Group(); this.g.visible = false; podium.scene.add(this.g); this.t = 0; this.van = V3(); this.naar = V3(); this.maak(); }
  maak() { } bijStart() { } loop() { } bijStop() { }
  figuur(o, x = 0, y = 0, z = 0, r = 0, h = 'rust') { const f = new Figuur(o); if (this.p.licht) f.g.add(vlek()); this.g.add(f.g); f.zet(x, y, z, r).doe(h); this.f.push(f); return f; }
  start(b) { this.b = b; this.t = 0; this.hud.hidden = false; this.g.visible = true; this.plek && this.plek.aan(true); this.f.forEach(f => f.vers = 1); this.p.vlieg.stop(); this.p.schok = 0; this.p.eind.uniforms.iris.value.set(.5, .5, 3); this.p.eind.uniforms.dicht.value = 1; this.bijStart(); }
  stop() { this.hud.hidden = true; this.g.visible = false; this.plek && this.plek.aan(false); this.bijStop(); }
  update(dt) { this.t += dt; this.loop(dt, this.t); this.plek && this.plek.update(dt); for (const f of this.f) if (f.g.visible) f.update(dt); }
  /* camera langs punten: [seconde, [x,y,z] vanaf, [x,y,z] kijk naar, beeldhoek]. Twee punten op dezelfde seconde = een harde overgang */
  camera(t, K) {
    let i = 0; while (i < K.length - 1 && K[i + 1][0] <= t) i++; const a = K[i], b = K[Math.min(i + 1, K.length - 1)], q = b[0] > a[0] ? zacht((t - a[0]) / (b[0] - a[0])) : 0, m = (p, r) => p.map((v, j) => lerp(v, r[j], q));
    this.van.set(...m(a[1], b[1])); this.naar.set(...m(a[2], b[2])); let f = lerp(a[3] || 32, b[3] || 32, q); const as = this.p.cam.aspect, br = this.p.licht && this.breed || 1.6; /* smal scherm: wijder kijken, en zo nodig verder weg. breed = zoveel van de breedte moet er op een telefoon in blijven */ if (as < br) { const w = Math.tan(f * Math.PI / 360) * br / as; f = 2 * Math.atan(Math.min(w, .81)) * 180 / Math.PI; if (w > .81) this.van.sub(this.naar).multiplyScalar(w / .81).add(this.naar); } this.p.kijk(this.van, this.naar, f);
  }
  /* alleen bij een speler: kijk zo dat een vlak van b bij h (rond naar) precies in beeld past, bij elke vorm van het scherm */
  kader(van, naar, b, h) { this.van.set(...van); this.naar.set(...naar); const d = this.van.distanceTo(this.naar), as = this.p.cam.aspect; this.p.kijk(this.van, this.naar, 2 * Math.atan(Math.max(h, b / as) / 2 / d) * 180 / Math.PI); }
  iris(open, waar) { const s = this.p.naarScherm(waar); this.p.eind.uniforms.iris.value.set(s.x / this.p.w, 1 - s.y / this.p.h, open); }
}
/* zachte donkere vlek onder een figuur, in plaats van echte schaduw */
let vlekM, vlekG; function vlek() { vlekG ||= new T.PlaneGeometry(2.1, 1.7); vlekM ||= new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; void main(){ float d=max(0.,1.-length(u)*2.); gl_FragColor=vec4(.01,.02,.06,.62*smoothstep(0.,.75,d)); }' }); const m = new T.Mesh(vlekG, vlekM); m.rotation.x = -Math.PI / 2; m.position.y = .035; m.renderOrder = 3; return m; }
export const klok = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
export const el = (soort, klas, tekst) => { const e = document.createElement(soort); if (klas) e.className = klas; if (tekst !== undefined) e.textContent = tekst; return e; };
/* camera-tegel. bron = <video> of het adres van een plaatje */
export function cam(naam, kleur, bron) { const d = el('div', 'cam'); d.style.setProperty('--k', kleur); let m = bron; if (typeof bron === 'string') { m = el('img'); m.src = bron; m.alt = ''; } d.append(m, el('b', '', naam), el('i', 'merk')); return d; }
/* portretten van figuren, voor zolang er geen echte camera is */
export function portretten(p, lijst = CREW, b = 480, h = 270) {
  const s = new T.Scene(), c = new T.PerspectiveCamera(22, b / h, .1, 50), z = new T.DirectionalLight('#fff0dc', 2.4); z.position.set(3, 5, 7); s.add(z, new T.HemisphereLight('#b9ceff', '#ff9a5a', 1.2)); s.environment = p.scene.environment; c.position.set(0, 2.05, 5.6); c.lookAt(0, 1.98, 0); p.r.setPixelRatio(1); p.r.setSize(b, h, false);
  return lijst.map((o, i) => { const f = new Figuur(o); s.add(f.g); f.g.rotation.y = i % 2 ? .22 : -.22; f.doe(['kijkom', 'rust', 'juich', 'denk'][i % 4]); f.fase = i; f.vers = 1; tijd.nu += .4; f.update(.05); f.update(.4); s.background = new T.Color(o.kleur).lerp(new T.Color('#16285c'), .62); p.r.setRenderTarget(null); p.r.render(s, c); const u = p.r.domElement.toDataURL('image/webp', .92); s.remove(f.g); return u; });
}
