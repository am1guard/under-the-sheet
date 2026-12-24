// Gerçek zamanlı kumaş: XPBD, küçük alt adımlar, yükseklik alanı çarpışması, Coulomb sürtünmesi, öz çarpışma.
// Koordinatlar sedyenin yerel uzayındadır (metre). y = 0 sedyenin üst yüzeyi, x baştan (-) ayağa (+), z oyuncuya doğru (+).
import { GX, GZ, ZEMIN } from './sabit.js';

const KALINLIK = .011;            // gövdeyle kumaş arasındaki pay
const YUVAR = .022;               // sedye kenarının yuvarlatılması
const YERCEKIMI = -9.81;
// Karma ızgarasında yarım komşuluk: her çift bir kez denenir
const YON = Int8Array.from([0, 0, 0, 1, 0, 0, -1, 1, 0, 0, 1, 0, 1, 1, 0, -1, -1, 1, 0, -1, 1, 1, -1, 1, -1, 0, 1, 0, 0, 1, 1, 0, 1, -1, 1, 1, 0, 1, 1, 1, 1, 1]);

// Bedenin yükseklik alanı. h[] her karede (nefes, kıpırtı) değişebilir; hız, sürtünmenin bedenle taşınması için tutulur.
export class YukseklikAlani {
  constructor(nx = 176, nz = 72, x0 = -1.12, x1 = 1.12, z0 = -.46, z1 = .46) {
    Object.assign(this, { nx, nz, x0, x1, z0, z1 });
    this.dx = (x1 - x0) / (nx - 1); this.dz = (z1 - z0) / (nz - 1);
    this.h = new Float32Array(nx * nz); this.onceki = new Float32Array(nx * nz);
  }
  temizle() { this.h.fill(0); this.onceki.fill(0); }
  ornek(x, z) {
    let u = (x - this.x0) / this.dx, v = (z - this.z0) / this.dz;
    if (u < 0 || v < 0 || u >= this.nx - 1 || v >= this.nz - 1) return 0;
    const i = u | 0, j = v | 0; u -= i; v -= j; const k = j * this.nx + i, h = this.h;
    return (h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + this.nx] * (1 - u) + h[k + this.nx + 1] * u) * v;
  }
}

export class Kumas {
  constructor(alan, { nx = 80, nz = 46, en = 2.28, boy = 1.24 } = {}) {
    this.alan = alan; this.nx = nx; this.nz = nz; this.en = en; this.boy = boy;
    const n = this.n = nx * nz; this.sx = en / (nx - 1); this.sz = boy / (nz - 1);
    this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 3); this.v = new Float32Array(n * 3);
    this.ev = new Float32Array(n * 3); this.w = new Float32Array(n).fill(1);
    this.nr = new Float32Array(n * 3); this.temas = new Float32Array(n);       // gövdeye değme miktarı, gölgelendirmede kullanılır
    this.ruzgar = null;                     // (x, z, t) => [ax, ay, az]
    this.cekenler = [];                     // {i, x, y, z, k}: el ya da varlık tutuşları
    this.ivme = [0, 0, 0]; this.t = 0; this.adimSayisi = 0; this.kinetik = [1.25, .3, 3.5]; this.statik = [3, .3, 2.4]; this.gecis = .05; // [gövde sürtünmesi, katman sürtünmesi, üst hız]
    this.durus = 0; this.surtunme = 1.25; this.pay = .5; this.katSurtunme = .3; this.durgun = 1.1e-4; this.ustHiz = 5.5; this.serbest = false; this.ozKez = 3; this.coz = .016;
    this._kisitlar(); this._ozHazirla(); this.ser();
  }
  k(i, j) { return j * this.nx + i; }
  _kisitlar() {
    const { nx, nz, sx, sz } = this, A = []; // [a, b, uzunluk, esneklik]
    const ekle = (i, j, di, dj, c) => { for (let b = j; b < nz - dj; b++) for (let a = i; a < nx; a++) { const c2 = a + di; if (c2 < 0 || c2 >= nx) continue; A.push([this.k(a, b), this.k(c2, b + dj), Math.hypot(di * sx, dj * sz), c]); } };
    ekle(0, 0, 1, 0, 0); ekle(0, 0, 0, 1, 0);                       // atkı ve çözgü: neredeyse uzamaz
    ekle(0, 0, 1, 1, 2e-5); ekle(0, 0, -1, 1, 2e-5);                // makaslama: dokuma biraz kayar
    ekle(0, 0, 2, 0, 9e-4); ekle(0, 0, 0, 2, 9e-4);                 // bükülme: ince pamuklu
    this.c = A.length; this.ca = new Uint16Array(this.c); this.cb = new Uint16Array(this.c); this.cl = new Float32Array(this.c); this.cc = new Float32Array(this.c);
    A.forEach((e, i) => { this.ca[i] = e[0]; this.cb[i] = e[1]; this.cl[i] = e[2]; this.cc[i] = e[3]; });
  }
  _ozHazirla() { this.hb = 4096; this.hs = new Int32Array(this.hb + 1); this.he = new Int32Array(this.n); this.hk = new Int32Array(this.n);
    const { n, nx, nz } = this; this.yakin = new Uint8Array(n); this.dugum = new Uint8Array(n); this.uc = new Uint16Array((nx - 1) * (nz - 1) * 6); this.uh = new Int32Array(this.hb + 1); this.ue = new Int32Array(this.uc.length / 3); this.uk = new Int32Array(this.uc.length / 3);
    let m = 0; for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; this.uc.set([a, a + 1, a + nx, a + 1, a + nx + 1, a + nx], m); m += 6; } }
  // Örtünün düzgün serildiği dinlenme konumu
  evHesapla() {
    const { nx, nz, ev, alan } = this;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = this.k(i, j) * 3; let x = -this.en / 2 + i * this.sx, z = -this.boy / 2 + j * this.sz + .035, y = 0;
      const ex = Math.abs(x) - GX, ez = Math.abs(z) - GZ;
      if (ex > 0) { x = Math.sign(x) * (GX + .02 + .1 * ex); y -= ex; } if (ez > 0) { z = Math.sign(z) * (GZ + .02 + .12 * ez); y -= ez; }
      if (y === 0) y = alan.ornek(x, z) + KALINLIK * 1.5;
      ev[k] = x; ev[k + 1] = y; ev[k + 2] = z;
    }
  }
  ser() { this.serbest = false; this.durus = 0; this.evHesapla(); this.p.set(this.ev); this.q.set(this.ev); this.v.fill(0); this.cekenler.length = 0; this.yerles(50); }
  yerles(kare) { for (let i = 0; i < kare; i++) this.adim(1 / 60, 6); this.v.fill(0); }

  tut(i, yaricap = 2, guc = 1) { // parmakların kavradığı küçük bölge
    const a0 = i % this.nx, b0 = (i / this.nx) | 0, L = [], p = this.p, o = i * 3;
    for (let b = b0 - yaricap; b <= b0 + yaricap; b++) for (let a = a0 - yaricap; a <= a0 + yaricap; a++) {
      if (a < 0 || b < 0 || a >= this.nx || b >= this.nz) continue; const r = Math.hypot(a - a0, b - b0) / (yaricap + .5); if (r > 1) continue;
      const k = this.k(a, b), m = k * 3; const ofx = p[m] - p[o], ofy = p[m + 1] - p[o + 1], ofz = p[m + 2] - p[o + 2];
      L.push({ i: k, ox: ofx * .75, oy: ofy * .75 - r * .012, oz: ofz * .75, g: guc * (1 - r * r * .75) });
    }
    const t = { L, x: p[o], y: p[o + 1], z: p[o + 2], kuvvet: 0 }; this.cekenler.push(t); return t;
  }
  birak(t) { const i = this.cekenler.indexOf(t); if (i >= 0) this.cekenler.splice(i, 1); }

  adim(dt, alt = 9) {
    // Çekilen örtü kayar (kinetik), bırakılan örtü tutunur (statik)
    if (this.cekenler.length) { this.durus = 0; this.serbest = true; } else if (this.serbest) this.durus = Math.min(1, this.durus + dt / this.gecis);
    { const a = this.kinetik, b = this.statik, d = this.durus; this.surtunme = a[0] + (b[0] - a[0]) * d; this.katSurtunme = a[1] + (b[1] - a[1]) * d; this.ustHiz = a[2] + (b[2] - a[2]) * d; }
    const h = dt / alt, { n, p, q, v, ca, cb, cl, cc, c, alan } = this, sur = Math.exp(-1.6 * h), [ax, ay, az] = this.ivme;
    const ih2 = 1 / (h * h), vmax = this.ustHiz, ozAra = Math.max(1, Math.round(alt / this.ozKez));
    for (let i = 0; i < n; i++) this.temas[i] *= .6; // önceki karenin teması katman sırası için kısmen korunur
    for (let s = 0; s < alt; s++) {
      this.t += h; const rz = this.ruzgar;
      for (let i = 0, k = 0; i < n; i++, k += 3) {
        let gx = ax, gy = YERCEKIMI + ay, gz = az;
        if (rz) { const r = rz(p[k], p[k + 1], p[k + 2], this.t); if (r) { gx += r[0]; gy += r[1]; gz += r[2]; } }
        let x = (v[k] + gx * h) * sur, y = (v[k + 1] + gy * h) * sur, z = (v[k + 2] + gz * h) * sur; const l = Math.hypot(x, y, z); if (l > vmax) { const f = vmax / l; x *= f; y *= f; z *= f; }
        q[k] = p[k]; q[k + 1] = p[k + 1]; q[k + 2] = p[k + 2]; p[k] += x * h; p[k + 1] += y * h; p[k + 2] += z * h;
      }
      for (const t of this.cekenler) for (const e of t.L) { const k = e.i * 3, g = e.g * (t.g ?? 1); const dx = t.x + e.ox - p[k], dy = t.y + e.oy - p[k + 1], dz = t.z + e.oz - p[k + 2]; const f = g * .5; p[k] += dx * f; p[k + 1] += dy * f; p[k + 2] += dz * f; }
      for (let it = 0; it < 2; it++) {
        const ters = (s + it) & 1;
        for (let m = 0; m < c; m++) {
          const e = ters ? c - 1 - m : m, a = ca[e] * 3, b = cb[e] * 3; const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2]; const d2 = dx * dx + dy * dy + dz * dz; if (d2 < 1e-12) continue;
          const l = Math.sqrt(d2), al = cc[e]; const f = (l - cl[e]) / l / (2 + al * ih2 * .01); if (al > 5e-4 && l > cl[e]) continue; // bükülme yalnız katlanmaya direnir
          p[a] += dx * f; p[a + 1] += dy * f; p[a + 2] += dz * f; p[b] -= dx * f; p[b + 1] -= dy * f; p[b + 2] -= dz * f;
        }
      }
      if ((alt - 1 - s) % ozAra === 0) this._ozCarpisma(); if (s === alt - 1 && this.coz) this._dugumCoz();
      this._carpisma(h);
      const ih = 1 / h, nr = this.nr;
      for (let k = 0; k < n * 3; k += 3) {
        let x = (p[k] - q[k]) * ih, y = (p[k + 1] - q[k + 1]) * ih, z = (p[k + 2] - q[k + 2]) * ih; const a = nr[k], b = nr[k + 1], c2 = nr[k + 2];
        if (a || b || c2) { const vn = x * a + y * b + z * c2; if (vn > .12) { const f = vn - .12; x -= a * f; y -= b * f; z -= c2 * f; } } // değen nokta yüzeyden fırlamaz
        const hz = x * x + y * y + z * z; if (hz < .004) { const f = .8 + hz * 50; x *= f; y *= f; z *= f; }                                    // iç sürtünme: küçük titreşimi söndürür
        v[k] = x; v[k + 1] = y; v[k + 2] = z;
      }
    }
    this.adimSayisi++;
  }
  // Gövde yükseklik alanı + yuvarlatılmış sedye kutusu + zemin
  _carpisma() {
    const { n, p, q, alan, temas, surtunme, durgun, nr } = this, h = alan.h, nx = alan.nx, nzA = alan.nz, idx = 1 / alan.dx, idz = 1 / alan.dz, R = YUVAR; nr.fill(0);
    for (let i = 0, k = 0; i < n; i++, k += 3) {
      const x = p[k], y = p[k + 1], z = p[k + 2]; let nxn = 0, nyn = 1, nzn = 0, d = 0;
      const qx = Math.abs(x) - GX + R, qz = Math.abs(z) - GZ + R;
      if (qx < R + KALINLIK && qz < R + KALINLIK) {
        // sedye: köşeleri yuvarlak kutu mesafesi
        const qy = y + R; let sd;
        if (y < R * 2) {
          const mx = qx > 0 ? qx : 0, my = qy > 0 ? qy : 0, mz = qz > 0 ? qz : 0, l = Math.sqrt(mx * mx + my * my + mz * mz);
          if (l > 1e-6) { sd = l - R; nxn = mx / l * (x < 0 ? -1 : 1); nyn = my / l; nzn = mz / l * (z < 0 ? -1 : 1); }
          else if (qy >= qx && qy >= qz || y > -.05) sd = qy - R; else if (qx > qz) { sd = qx - R; nyn = 0; nxn = x < 0 ? -1 : 1; } else { sd = qz - R; nyn = 0; nzn = z < 0 ? -1 : 1; }
          d = KALINLIK - sd; if (d > -.012) temas[i] = 1; if (d < 0) d = 0;
        }
        const u = (x - alan.x0) * idx, w = (z - alan.z0) * idz, a = u | 0, b = w | 0;
        if (y > -.05 && a >= 0 && b >= 0 && a < nx - 1 && b < nzA - 1) {
          const f = u - a, g = w - b, m = b * nx + a, h00 = h[m], h10 = h[m + 1], h01 = h[m + nx], h11 = h[m + nx + 1], y0 = (h00 * (1 - f) + h10 * f) * (1 - g) + (h01 * (1 - f) + h11 * f) * g;
          if (y0 > .004) {
            const pen = y0 + KALINLIK - y; if (pen > -.02) temas[i] = Math.max(temas[i], Math.min(1, 1 + pen * 50));
            if (pen > 0) {
              const dhx = ((h10 - h00) * (1 - g) + (h11 - h01) * g) * idx, dhz = ((h01 - h00) * (1 - f) + (h11 - h10) * f) * idz, il = 1 / Math.sqrt(1 + dhx * dhx + dhz * dhz), e = pen * il;
              if (e > d) { if (il < .3 || e > .05) { nxn = nzn = 0; nyn = 1; d = pen; } else { nxn = -dhx * il; nyn = il; nzn = -dhz * il; d = e; } }
            }
          }
        }
      }
      if (y < ZEMIN + KALINLIK) { d = ZEMIN + KALINLIK - y; nxn = nzn = 0; nyn = 1; }
      if (d > 0) {
        p[k] += nxn * d; p[k + 1] += nyn * d; p[k + 2] += nzn * d; nr[k] = nxn; nr[k + 1] = nyn; nr[k + 2] = nzn;
        // Coulomb sürtünmesi: teğetsel kayma, itmeyle orantılı biçimde geri alınır
        let tx = p[k] - q[k], ty = p[k + 1] - q[k + 1], tz = p[k + 2] - q[k + 2]; const dn = tx * nxn + ty * nyn + tz * nzn; tx -= dn * nxn; ty -= dn * nyn; tz -= dn * nzn;
        const tl = Math.sqrt(tx * tx + ty * ty + tz * tz); if (tl > 1e-9) { const f = Math.min(1, (surtunme * d + (nyn > .3 ? durgun : 3e-5)) / tl); p[k] -= tx * f; p[k + 1] -= ty * f; p[k + 2] -= tz * f; }
      }
    }
  }
  _ozCarpisma() { // parçacık karması ile kumaşın kendi içinden geçmesini önler
    const { n, p, q, hs, he, hk, hb, nx, temas, pay, katSurtunme, yakin, dugum } = this, r = Math.min(this.sx, this.sz) * .95, ic = 1 / (r * 1.02), r2 = r * r; hs.fill(0); yakin.fill(0);
    for (let i = 0, k = 0; i < n; i++, k += 3) { const c = ((Math.floor(p[k] * ic) * 92837111) ^ (Math.floor(p[k + 1] * ic) * 689287499) ^ (Math.floor(p[k + 2] * ic) * 283923481)) & (hb - 1); hk[i] = c; hs[c]++; }
    let t = 0; for (let i = 0; i < hb; i++) { t += hs[i]; hs[i] = t; } hs[hb] = t; for (let i = 0; i < n; i++) he[--hs[hk[i]]] = i;
    for (let i = 0, k = 0; i < n; i++, k += 3) {
      const x = p[k], y = p[k + 1], z = p[k + 2], a = i % nx, b = (i / nx) | 0, cx = Math.floor(x * ic), cy = Math.floor(y * ic), cz = Math.floor(z * ic);
      for (let o = 0; o < 14; o++) {
        const u = cx + YON[o * 3], v = cy + YON[o * 3 + 1], w = cz + YON[o * 3 + 2], c = ((u * 92837111) ^ (v * 689287499) ^ (w * 283923481)) & (hb - 1);
        for (let m = hs[c], son = hs[c + 1]; m < son; m++) {
          const j = he[m]; if (j === i || (o === 0 && j < i)) continue; const l = j * 3, dx = p[l] - x, dy = p[l + 1] - y, dz = p[l + 2] - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= r2 || d2 < 1e-10) continue;
          const da = Math.abs(j % nx - a), db = Math.abs(((j / nx) | 0) - b); if (da <= 1 && db <= 1) continue;
          yakin[i] = yakin[j] = 1; if (dugum[i] && dugum[j]) continue; // kesişmiş katmanlar itilirse o hâlde kilitlenir
          const d = Math.sqrt(d2), f = (r - d) / d * .84; const ex = dx * f, ey = dy * f, ez = dz * f;
          // yüzeye yaslanan katman yerinde kalır, üstteki kalkar: katlar sırasını korur
          const ti = temas[i], tj = temas[j], wi = ti > tj + .05 ? pay : tj > ti + .05 ? 1 - pay : .5, wj = 1 - wi; p[k] -= ex * wi; p[k + 1] -= ey * wi; p[k + 2] -= ez * wi; p[l] += ex * wj; p[l + 1] += ey * wj; p[l + 2] += ez * wj;
          // katmanlar arası sürtünme
          for (let s = 0; s < 3; s++) { const va = p[k + s] - q[k + s], vb = p[l + s] - q[l + s], o = (vb - va) * katSurtunme; p[k + s] += o; p[l + s] -= o; }
        }
      }
    }
  }
  // Kesişen katmanları ayırır: kenar ile üçgen, kesişim çizgisini kısaltan yönde birbirinden kaydırılır (Volino ve Magnenat-Thalmann, 2006)
  _dugumCoz() {
    const { p, nx, nz, uc, uh, ue, uk, hb, yakin, dugum, ca, cb, cc, c, coz } = this, ic = 1 / .036, U = uk.length; dugum.fill(0); uh.fill(0); this.kesisen = 0; let var_ = 0;
    for (let t = 0, m = 0; t < U; t++, m += 3) {
      const a = uc[m], b = uc[m + 1], d = uc[m + 2]; if (!(yakin[a] | yakin[b] | yakin[d])) { uk[t] = -1; continue; } var_++;
      const x = (p[a * 3] + p[b * 3] + p[d * 3]) / 3, y = (p[a * 3 + 1] + p[b * 3 + 1] + p[d * 3 + 1]) / 3, z = (p[a * 3 + 2] + p[b * 3 + 2] + p[d * 3 + 2]) / 3;
      const q = ((Math.floor(x * ic) * 92837111) ^ (Math.floor(y * ic) * 689287499) ^ (Math.floor(z * ic) * 283923481)) & (hb - 1); uk[t] = q; uh[q]++;
    }
    if (!var_) return;
    let t0 = 0; for (let i = 0; i < hb; i++) { t0 += uh[i]; uh[i] = t0; } uh[hb] = t0; for (let t = 0; t < U; t++) if (uk[t] >= 0) ue[--uh[uk[t]]] = t;
    for (let e = 0; e < c && cc[e] === 0; e++) {
      const a = ca[e], b = cb[e]; if (!(yakin[a] | yakin[b])) continue; const A = a * 3, B = b * 3, ax = p[A], ay = p[A + 1], az = p[A + 2], ex = p[B] - ax, ey = p[B + 1] - ay, ez = p[B + 2] - az;
      const cx = Math.floor((ax + ex / 2) * ic), cy = Math.floor((ay + ey / 2) * ic), cz = Math.floor((az + ez / 2) * ic);
      for (let o = 0; o < 27; o++) {
        const h = (((cx + o % 3 - 1) * 92837111) ^ ((cy + (o / 3 | 0) % 3 - 1) * 689287499) ^ ((cz + (o / 9 | 0) - 1) * 283923481)) & (hb - 1);
        for (let m = uh[h], son = uh[h + 1]; m < son; m++) {
          const t = ue[m] * 3, i0 = uc[t], i1 = uc[t + 1], i2 = uc[t + 2]; if (a === i0 || a === i1 || a === i2 || b === i0 || b === i1 || b === i2) continue;
          const P = i0 * 3, Q = i1 * 3, R = i2 * 3, ux = p[Q] - p[P], uy = p[Q + 1] - p[P + 1], uz = p[Q + 2] - p[P + 2], vx = p[R] - p[P], vy = p[R + 1] - p[P + 1], vz = p[R + 2] - p[P + 2];
          let Nx = uy * vz - uz * vy, Ny = uz * vx - ux * vz, Nz = ux * vy - uy * vx; const pay = Nx * (p[P] - ax) + Ny * (p[P + 1] - ay) + Nz * (p[P + 2] - az), pd = Nx * ex + Ny * ey + Nz * ez; if (Math.abs(pd) < 1e-12) continue;
          const s = pay / pd; if (s < 0 || s > 1) continue; const wx = ax + ex * s - p[P], wy = ay + ey * s - p[P + 1], wz = az + ez * s - p[P + 2];
          const uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz, wu = wx * ux + wy * uy + wz * uz, wv = wx * vx + wy * vy + wz * vz, D = uu * vv - uv * uv; if (D < 1e-16) continue;
          const f = (wu * vv - wv * uv) / D, g = (wv * uu - wu * uv) / D; if (f < 0 || g < 0 || f + g > 1) continue;
          this.kesisen++; dugum[a] = dugum[b] = dugum[i0] = dugum[i1] = dugum[i2] = 1; const Nl = Math.hypot(Nx, Ny, Nz); Nx /= Nl; Ny /= Nl; Nz /= Nl;
          // kenara komşu yüzlerin üçüncü köşeleri: kesişim çizgisi bu yüzlerin içine doğru ilerler
          let gx = 0, gy = 0, gz = 0; const i = a % nx, j = (a / nx) | 0, yatay = b === a + 1, E2 = ex * ex + ey * ey + ez * ez, EN = ex * Nx + ey * Ny + ez * Nz;
          for (let y = 0; y < 2; y++) {
            const k3 = yatay ? (y ? (j < nz - 1 ? a + nx : -1) : (j > 0 ? b - nx : -1)) : (y ? (i < nx - 1 ? a + 1 : -1) : (i > 0 ? b - 1 : -1)); if (k3 < 0) continue; const K = k3 * 3;
            let ix = p[K] - ax, iy = p[K + 1] - ay, iz = p[K + 2] - az; const fx = ey * iz - ez * iy, fy = ez * ix - ex * iz, fz = ex * iy - ey * ix, io = (ix * ex + iy * ey + iz * ez) / E2; ix -= ex * io; iy -= ey * io; iz -= ez * io;
            let rx = Ny * fz - Nz * fy, ry = Nz * fx - Nx * fz, rz = Nx * fy - Ny * fx; const l = Math.hypot(rx, ry, rz); if (l < 1e-12) continue; const w = (rx * ix + ry * iy + rz * iz < 0 ? -1 : 1) / l; rx *= w; ry *= w; rz *= w;
            const kt = 2 * (ex * rx + ey * ry + ez * rz) / (Math.abs(EN) < 2e-3 ? (EN < 0 ? -2e-3 : 2e-3) : EN); gx += rx - kt * Nx; gy += ry - kt * Ny; gz += rz - kt * Nz;
          }
          const gl = Math.hypot(gx, gy, gz); if (gl < 1e-6) continue; const n = coz / Math.sqrt(gl * gl + .04) * .5; gx *= n; gy *= n; gz *= n;
          p[A] += gx; p[A + 1] += gy; p[A + 2] += gz; p[B] += gx; p[B + 1] += gy; p[B + 2] += gz;
          p[P] -= gx; p[P + 1] -= gy; p[P + 2] -= gz; p[Q] -= gx; p[Q + 1] -= gy; p[Q + 2] -= gz; p[R] -= gx; p[R + 1] -= gy; p[R + 2] -= gz;
        }
      }
    }
  }
  // Denetim için: gövdenin içinde kalan en derin nokta (metre)
  enDerin() { let m = 0; const { p, n, alan } = this; for (let i = 0, k = 0; i < n; i++, k += 3) if (Math.abs(p[k]) < GX - .03 && Math.abs(p[k + 2]) < GZ - .03 && p[k + 1] > -.05) m = Math.max(m, alan.ornek(p[k], p[k + 2]) - p[k + 1]); return m; }
}
