// De camera: je zegt wat erop moet (punt, breedte, hoogte) en in welk stuk van het scherm, de rest rekent hij uit.
// Zo klopt hetzelfde shot op pc en telefoon, en blijft er plek vrij voor de borden en knoppen.
import { V3, lerp } from '../../basis/wereld.js?v=39';
const TAN = Math.tan(16 * Math.PI / 180);

export class Camera {
  constructor(w) { this.w = w; this.p = V3(0, 6, 30); this.l = V3(0, 3, 0); this.x = this.y = .5; this.k = 3; this.shot = null; }
  // shot: functie die { op:[x,y,z], uit:[x,y,z], b, h, vak:[links,rechts,boven,onder] } geeft
  zet(shot, k = 3, direct = false) { this.shot = shot; this.k = k; if (direct) this.direct = true; }
  update(dt) {
    const w = this.w, s = this.shot(), [x0, x1, y0, y1] = s.vak || [0, 1, 0, 1], uit = V3(...s.uit).normalize(), op = V3(...s.op);
    const d = Math.max(s.h / ((y1 - y0) * 2 * TAN), s.b / ((x1 - x0) * 2 * TAN * w.cam.aspect)), p = op.clone().addScaledVector(uit, d), f = this.direct ? 1 : 1 - Math.exp(-this.k * dt); this.direct = false;
    p.y = Math.max(p.y, 1.3); this.p.lerp(p, f); this.l.lerp(op, f); this.x = lerp(this.x, (x0 + x1) / 2, f); this.y = lerp(this.y, (y0 + y1) / 2, f);
    w.cam.position.copy(this.p); w.cam.lookAt(this.l); w.cam.setViewOffset(w.w, w.h, (.5 - this.x) * w.w, (.5 - this.y) * w.h, w.w, w.h); w.cam.updateMatrixWorld();
  }
}
