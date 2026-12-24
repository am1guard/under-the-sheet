// Bedenin çizimleri, yükseklik alanı ve küçük hareketleri. Kumaşın çarptığı yüzey ile ekrandaki çizim aynı veriden türetilir.
import { KUTU, kaldir, sikistir, karis } from './sabit.js';
import { YUVA } from './sahne.js';
export const YUKSEK = .232; // yükseklik haritasında tam beyazın metre karşılığı
const [K0, K1, K2, K3] = [KUTU[0] / 1920, KUTU[1] / 1080, KUTU[2] / 1920, KUTU[3] / 1080];
// Yükseklik görselinden (418x235; R yükseklik, G maske) kumaş alanı ve ağ yükseklikleri
export function yukseklikCoz(px, w, h, alan, NU, NV) {
  const g = new Float32Array(alan.nx * alan.nz), say = new Uint8Array(g.length), H = (u, v) => { const x = sikistir(u * (w - 1), 0, w - 1.001), y = sikistir(v * (h - 1), 0, h - 1.001), a = x | 0, b = y | 0, f = x - a, e = y - b, k = (b * w + a) * 4; return ((px[k] * (1 - f) + px[k + 4] * f) * (1 - e) + (px[k + w * 4] * (1 - f) + px[k + w * 4 + 4] * f) * e) / 255 * YUKSEK; };
  for (let j = 0; j < h * 2; j++) for (let i = 0; i < w * 2; i++) { const u = (i + .5) / (w * 2), v = (j + .5) / (h * 2), m = px[((v * h | 0) * w + (u * w | 0)) * 4 + 1]; if (m < 128) continue; const y = H(u, v), p = kaldir(karis(K0, K2, u), karis(K1, K3, v), y), a = Math.round((p[0] - alan.x0) / alan.dx), b = Math.round((p[2] - alan.z0) / alan.dz); if (a < 0 || b < 0 || a >= alan.nx || b >= alan.nz) continue; const k = b * alan.nx + a; if (y > g[k]) g[k] = y; say[k] = 1; }
  // görünmeyen küçük boşlukları doldur, sonra yumuşat
  for (let t = 0; t < 3; t++) { const e = g.slice(); for (let b = 1; b < alan.nz - 1; b++) for (let a = 1; a < alan.nx - 1; a++) { const k = b * alan.nx + a; if (e[k] > 0) continue; let s = 0, n = 0; for (const o of [1, -1, alan.nx, -alan.nx, alan.nx + 1, alan.nx - 1, -alan.nx + 1, -alan.nx - 1]) if (e[k + o] > 0) { s += e[k + o]; n++; } if (n >= 4) g[k] = s / n; } }
  // ince çıkıntılar (parmak, burun) kumaş ızgarasından dar: tepeleri genişlet ki aradan sızmasın
  for (let t = 0; t < 2; t++) { const e = g.slice(); for (let b = 1; b < alan.nz - 1; b++) for (let a = 1; a < alan.nx - 1; a++) { if (t && alan.x0 + a * alan.dx < .72) continue; const k = b * alan.nx + a; let m = e[k]; for (const o of [1, -1, alan.nx, -alan.nx]) if (e[k + o] - .006 > m) m = e[k + o] - .006; g[k] = m; } }
  for (let t = 0; t < 2; t++) { const e = g.slice(); for (let b = 1; b < alan.nz - 1; b++) for (let a = 1; a < alan.nx - 1; a++) { const k = b * alan.nx + a; g[k] = (e[k] * 4 + (e[k + 1] + e[k - 1] + e[k + alan.nx] + e[k - alan.nx]) * 2 + e[k + alan.nx + 1] + e[k + alan.nx - 1] + e[k - alan.nx + 1] + e[k - alan.nx - 1]) / 16; } }
  let ag = null; if (NU) { ag = new Float32Array(NU * NV); for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) ag[j * NU + i] = H(i / (NU - 1), j / (NV - 1)); }
  return { g, ag };
}
export class Govde {
  constructor(sahne, alan) { Object.assign(this, { s: sahne, alan }); this.taban = new Float32Array(alan.nx * alan.nz); this.eski = this.taban.slice(); this.yeni = this.taban.slice(); this.gecis = 1; this.gecisSure = .25; this.yuva = Array.from({ length: YUVA }, () => ({ x: 0, z: 0, rx: 1, rz: 1, dx: 0, dy: 0, dz: 0 })); this.ek = null; this.yuvarla = 0; this.yuvarlaH = 0; this.bosluk = true; }
  bosalt() { this.eski.fill(0); this.yeni.fill(0); this.gecis = 1; this.ek = null; this.yuvarla = this.yuvarlaH = 0; this.yuva.forEach(y => { y.dx = y.dy = y.dz = 0; }); this.s.beden.visible = false; this.s.sedU.mv.value = 0; this.s.kumU.bv.value = 0; this.s.o.korku.value = 0; const u = this.s.bedU; u.is.value = u.don.value = u.solgun.value = u.sil.value = 0; this.s.kumU.islak.value = 0; this.bosluk = true; }
  koy(doku, y) { this.yeni.set(y.g); this.eski.set(y.g); this.gecis = 1; const s = this.s, u = s.bedU; u.a.value = u.b.value = doku; u.k.value = 0; s.hA.set(y.ag); s.hB.set(y.ag); this._ag(); s.beden.visible = true; s.sedU.m.value = y.doku; s.sedU.mv.value = 1; s.kumU.bv.value = 1; this.bosluk = false; this.alanYaz(); }
  // Yeni kare: çizim çapraz geçer, duruş değiştiyse yükseklik alanı da geçer
  gec(doku, y, sure = .22) { const s = this.s, u = s.bedU; if (this.gecis < 1) this._bitir(); u.b.value = doku; u.k.value = 0; if (y) { this.eski.set(this.yeni); this.yeni.set(y.g); s.hB.set(y.ag); this._yGolge = y.doku; } else { this.eski.set(this.yeni); s.hB.set(s.hA); } this._ag(); this.gecis = 0; this.gecisSure = Math.max(.001, sure); }
  yalnizYukseklik(y, sure) { if (this.gecis < 1) this._bitir(); this.eski.set(this.yeni); this.yeni.set(y.g); this.s.hB.set(y.ag); this._ag(); this.s.bedU.b.value = this.s.bedU.a.value; this.gecis = 0; this.gecisSure = sure; }
  _bitir() { const s = this.s, u = s.bedU; this.gecis = 1; u.a.value = u.b.value; u.k.value = 0; s.hA.set(s.hB); if (this._yGolge) { s.sedU.m.value = this._yGolge; this._yGolge = null; } this._ag(); }
  _ag() { const a = this.s.beden.geometry.attributes; a.h.needsUpdate = a.h2.needsUpdate = true; }
  adim(dt) {
    if (this.gecis < 1) { this.gecis += dt / this.gecisSure; if (this.gecis >= 1) this._bitir(); else this.s.bedU.k.value = this.gecis; }
    this.yuvarla += (this.yuvarlaH - this.yuvarla) * (1 - Math.exp(-dt * 2.2)); const u = this.s.bedU; u.yuvarla.value = this.yuvarla;
    this.yuva.forEach((y, i) => { u.yer.value[i].set(y.x, y.z, y.rx, y.rz); u.it.value[i].set(y.dx, y.dy, y.dz); }); this.alanYaz();
  }
  alanYaz() {
    const { alan, eski, yeni } = this, h = alan.h, k = this.gecis >= 1 ? 1 : this.gecis, n = h.length, nx = alan.nx; if (k >= 1) h.set(yeni); else for (let i = 0; i < n; i++) h[i] = eski[i] + (yeni[i] - eski[i]) * k;
    for (const y of this.yuva) { if (Math.abs(y.dy) < 1e-5) continue; const a0 = Math.max(0, ((y.x - 2.4 * y.rx - alan.x0) / alan.dx) | 0), a1 = Math.min(nx - 1, ((y.x + 2.4 * y.rx - alan.x0) / alan.dx) | 0), b0 = Math.max(0, ((y.z - 2.4 * y.rz - alan.z0) / alan.dz) | 0), b1 = Math.min(alan.nz - 1, ((y.z + 2.4 * y.rz - alan.z0) / alan.dz) | 0); for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) { const m = b * nx + a; if (h[m] < .004) continue; const p = (alan.x0 + a * alan.dx - y.x) / y.rx, q = (alan.z0 + b * alan.dz - y.z) / y.rz; h[m] = Math.max(0, h[m] + y.dy * Math.exp(-p * p - q * q) * Math.min(1, h[m] * 40)); } }
    if (this.ek) for (const e of this.ek) { const a0 = Math.max(0, ((e.x - 2.4 * e.rx - alan.x0) / alan.dx) | 0), a1 = Math.min(nx - 1, ((e.x + 2.4 * e.rx - alan.x0) / alan.dx) | 0), b0 = Math.max(0, ((e.z - 2.4 * e.rz - alan.z0) / alan.dz) | 0), b1 = Math.min(alan.nz - 1, ((e.z + 2.4 * e.rz - alan.z0) / alan.dz) | 0); for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) { const m = b * nx + a, p = (alan.x0 + a * alan.dx - e.x) / e.rx, q = (alan.z0 + b * alan.dz - e.z) / e.rz; h[m] = Math.max(h[m], 0) + e.y * Math.exp(-p * p - q * q); } }
  }
}
