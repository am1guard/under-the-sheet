// Vardiya akışı: sedye gelir, incelenir, karar verilir, sonuçları olur.
import { KUTU, kaldir, sikistir, karis, yumusak, GZ, GX } from './sabit.js';
import { KID, kareler } from './karsilasmalar.js';
import { siraKur, rastgele } from './siralayici.js';
import { KIMLIK } from './kimlikler.js';
import { M } from './dil.js';
import { kayit, yaz, L } from './kayit.js';
import * as Y from './yukleyici.js';

const tv = (u, v) => [karis(KUTU[0] / 1920, KUTU[2] / 1920, u), karis(KUTU[1] / 1080, KUTU[3] / 1080, v)];
const BOLGE = { yuz: [.035, .155, .37, .55], gogus: [.23, .5, .37, .62], el: [.425, .525, .64, .74], ayak: [.885, .965, .34, .61] }; // tuval kutuları
const AGIZ = kaldir(...tv(.128, .385), .2);
const GW = 96, GH = 54;

export class Oyun {
  constructor(sahne, kumas, govde, ses, arayuz) { Object.assign(this, { s: sahne, k: kumas, g: govde, ses, a: arayuz }); this.asama = 'menu'; this.i = -1; this.yara = 0; this.izgara = new Uint8Array(GW * GH); this.el = { x: 0, y: 0, z: 0, hiz: 0, u: .5, v: .5, tut: null, bosta: 9, gorunur: 0, uzerinde: false }; this.cizgi = []; this.acik = { yuz: 0, gogus: 0, el: 0, ayak: 0 }; this.t = 0; this.alt = 9; this.olcu = 0; this.titrek = 0; this.titrekZ = 6; this.karanlik = 0; this.kumas0 = 0; this.k.ruzgar = (x, y, z, t) => this._ruzgar(x, y, z, t); this.sarsinti = 0; }
  // ---- vardiya ---------------------------------------------------------------
  yeni(tohum = Math.random() * 1e9 | 0, sira = null) {
    this.tohum = tohum; this.r = rastgele(tohum ^ 0x5bd1); this.sira = sira || siraKur(tohum, { gorulen: kayit.gorulen }); this.i = -1; this.puan = 0; this.dogru = 0; this.yara = 0; this.serbest = 0; this.yakilanCan = 0; this.yakilan = []; this.hatalar = []; this.sure = 0; this.odaZ = 40 + this.r() * 40; this.karanlikBorc = 0; this.a.vardiya(this); this.k.birak(this.el.tut); this.el.tut = null; this.siradaki();
  }
  coz(i) { // sıradaki sedyenin somut karşılaşması (önceki kararlara bağlı olanlar dahil)
    const s = this.sira[i]; if (!s) return null; if (s.cozuldu) return s.cozuldu; let k = KID[s.id], b = s.b, f = null, ad;
    if (k.ozel === 'geri') { const a = this.yakilan; if (!a.length) { k = KID.sakin; const kul = new Set(this.sira.map(x => x.b)); b = k.b.find(x => !kul.has(x)) || 'b27'; } else { const y = a[(this.r() * a.length) | 0]; b = y.b; ad = y.ad; } }
    if (k.ozel === 'kopya') f = { kopya: true };
    if (s.donus) { k = { ...KID.sakin, id: 'donus', neden: M.donus, not: M.donusNot, ac: M.donusAc }; b = s.b; }
    if (s.dirilen) { const o = KID[s.dirilen]; k = { ...KID.geri, tehdit: o.tehdit ? { ...o.tehdit, sure: o.tehdit.sure * .75 } : undefined, bos: o.bos }; b = s.b; }
    return (s.cozuldu = { k, b, f, ad, tohum: s.tohum });
  }
  async hazirla(i) { const c = this.coz(i); if (!c || c.k.bos) return; const { k, b } = c, S = this.s, ad = [b + '_ana', ...kareler(k, b).map(x => `${b}_${x}`)].filter(Y.varMi); if (k.tehdit) for (const n of [1, 2, 3, 4]) if (Y.varMi(`${b}_s${n}`)) ad.push(`${b}_s${n}`); const yk = [...new Set([b + '_yuk', ...kareler(k, b).map(x => `${b}_${x}_yuk`), ...(k.morf || [])])].filter(Y.varMi); await Promise.all([...ad.map(x => Y.dokuYukle(x)), ...yk.map(x => Y.yukseklikYukle(x, this.g.alan, S.NU, S.NV))]); c.adlar = [...ad, ...yk]; }
  async siradaki() {
    this.i++; if (this.i >= this.sira.length || this.yara >= 3) return this.bitir(); this.asama = 'yukleniyor'; const no = this.i, tur = this.tohum; this.s.arac.position.x = -3.4;
    try { await this.hazirla(no); } catch (e) { console.error(e); this.a.hata(); return; } if (this.i !== no || this.tohum !== tur || this.asama !== 'yukleniyor') return;
    const c = this.coz(no); this.o = new Oturum(this, c, no); this.g.bosalt(); if (!c.k.bos) this.g.koy(Y.dokuAl(c.b + '_ana'), Y.yukseklikAl(c.b + '_yuk')); else this.g.alan.temizle(); const B = this.s.bedU; B.is.value = c.k.is || 0; B.solgun.value = c.k.tur === 'Y' ? .34 : c.k.tur === 'K' ? .04 : .2; B.don.value = c.k.id === 'buz' || c.k.id === 'donmus' ? .5 : 0; this.s.kumU.islak.value = c.k.islak || 0;
    this.k.ivme = [0, 0, 0]; this.k.evHesapla(); this.k.p.set(this.k.ev); this.k.q.set(this.k.ev); this.k.v.fill(0); this.k.cekenler.length = 0; this.el.tut = null; this.oturma = 14; this.asama = 'gel'; this.gt = 0; this.x0 = -3.4; this.v0 = 0; this.a.yeniSedye(this); this.s.yakinH = 0;
    kayit.gorulen[c.k.id] = (kayit.gorulen[c.k.id] || 0) + 1; yaz(); const tut = new Set(c.adlar || []); this.hazirla(no + 1).then(() => { const d = this.sira[no + 1]?.cozuldu; if (this.i === no) Y.bosalt(new Set([...tut, ...(d?.adlar || [])])); }).catch(() => {});
    if (this.karanlikBorc > 0) { this.karanlikBorc--; this.o.sonra(6 + this.r() * 6, () => { this.isikKes(1.6); this.s.o.kizil.value = 0; this.odaGoster('oda_b3', 9); this.a.yazi(L(M.yukari)); }); }
  }
  karar(c) { // 'K' | 'Y' | 'Q'
    if (this.asama !== 'incele') return; const o = this.o, k = o.c.k, dg = c === k.tur; this.asama = 'git'; this.gt = 0; this.yon = c === 'K' ? 1 : -1; this.birak(); this.formKapa(); this.kalk(); this.s.yakinH = 0; this.ses.cal('damga'); this.ses.tehdit(0); o.tehdit = 0; this.sonKarar = c;
    if (dg) { this.dogru++; const b = Math.max(0, Math.round(30 * (1 - o.t / 45))); this.puan += 100 + b; kayit.dogru[k.id] = (kayit.dogru[k.id] || 0) + 1; kayit.toplamDogru++; } else { this.puan -= 60; kayit.toplamYanlis++; this.hatalar.push({ ad: k.ad || KID.geri.ad, ac: k.ac, c, tur: k.tur }); }
    if (c === 'Y' && !k.bos) this.yakilan.push({ b: o.c.b, ad: o.ad }); const kod = c + k.tur;
    if (!dg) { // kararın ileriye dönük sonuçları
      if (kod === 'QK') this.degistir(3, 'Y', { b: o.c.b, donus: true }); if (kod === 'YQ' && !k.bos) this.degistir(2, 'Q', { b: o.c.b, dirilen: k.id, id: 'geri' }); if (kod === 'KQ') { this.serbest++; this.karanlikBorc += 2; } if (kod === 'YK') this.yakilanCan++;
    }
    this.sonuc = { dg, kod, ac: k.ac }; this.a.karar(c); yaz();
  }
  degistir(ara, tur, ek) { for (let j = this.i + ara; j < this.sira.length; j++) { const s = this.sira[j]; if (s.cozuldu || s.donus || s.dirilen || KID[s.id].ozel || this.sira[j + 1]?.id === 'kopya') continue; if (s.tur === tur || j > this.i + ara + 5) { this.sira[j] = { ...s, tur, id: ek.id || s.id, ...ek }; return; } } }
  async sonucGoster() { const { dg, kod, ac } = this.sonuc; this.asama = 'sonuc'; this.a.sonuc(dg, L(ac)); const no = this.i, th = this.tohum, bek = ms => new Promise(r => { this.bekle = { t: ms / 1000, r }; });
    if (dg) { this.ses.cal('dogru'); await bek(1500); } else { this.ses.cal('yanlis'); const g = { YK: 'hata_firin', YQ: 'hata_firin', QK: 'hata_karantina', KQ: 'hata_asansor' }[kod]; if (g) { this.kesit = { d: await Y.dokuYukle(g), t: 0, s: 3.6 }; } this.a.yazi(L(M.hatalarM[kod]), 3.4); if (kod[0] === 'Y') this.ses.cal('firin'); if (kod === 'YK') { this.ses.cal('ciglik', .9); this.ses.cal('yumruk', .8); } if (kod === 'YQ') this.ses.cal('kikirti'); if (kod === 'QK') this.ses.cal('yumruk'); if (kod === 'KQ') { this.ses.cal('metal', .7); this.ses.cal('kikirti', .6); } await bek(g ? 3600 : 2600); this.kesit = null; }
    if (this.i === no && this.tohum === th && this.asama === 'sonuc') this.siradaki(); }
  saldir(adlar, metin = L(M.sa)) { if (this.asama !== 'incele') return; this.asama = 'saldiri'; this.birak(); this.formKapa(); this.a.tehdit(0); this.a.hud.classList.add('saldiri'); this.ses.tehdit(0); this.ses.cal('saldiri'); this.s.yakinH = 0; const o = this.o; this.yara++; this.puan -= 80; this.hatalar.push({ ad: o.c.k.ad, ac: o.c.k.ac, c: 'S', tur: o.c.k.tur }); kayit.toplamYanlis++; this.sal = { t: 0, f: adlar.map(Y.dokuAl).filter(Boolean), metin, alt: this.egik }; this.k.ruzgar2 = 1; }
  async bitir() { this.asama = 'bitti'; this.k.birak(this.el.tut); this.ses.tehdit(0); const h = this.hatalar.length, son = this.yara >= 3 ? 'olum' : this.serbest >= 3 ? 'kacis' : this.yakilanCan >= 2 ? 'firin' : h <= 2 ? 'temiz' : 'siradan'; kayit.vardiya++; kayit.sonlar[son] = (kayit.sonlar[son] || 0) + 1; const rekor = this.puan > kayit.enIyi; if (rekor) kayit.enIyi = this.puan; yaz(); this.tamEkran = await Y.dokuYukle('son_' + son); this.a.son(this, son, rekor); }
  menu() { this.asama = 'menu'; this.o = null; this.yara = 0; this.kesit = this.sal = null; this.tohum = -1; this.egik = false; this.s.egil = 0; this.ses.tehdit(0); this.ses.menfez(0); this.g.bosalt(); this.tamEkran = null; }
  // ---- eylemler --------------------------------------------------------------
  formAc() { if (this.asama !== 'incele' || this.egik) return; this.birak(); this.formAcik = true; this.ses.cal('kagit'); this.a.form(this.o); this.o.bakmiyor(); }
  formKapa() { if (!this.formAcik) return; this.formAcik = false; this.ses.cal('kagit', .6); this.a.form(null); }
  egilDegis() { if (this.egik) return this.kalk(); if (this.asama !== 'incele') return; this.formKapa(); this.birak(); this.egik = true; this.egT = 0; this.ses.cal('kumas', .5); this.a.egil(true); this.o.bakmiyor(); for (const x of ['alt_bos', 'alt_y1', 'alt_y2', 'alt_y3']) Y.dokuYukle(x); }
  kalk() { if (!this.egik) return; this.egik = false; this.a.egil(false); this.ses.cal('kumas', .5); }
  ort() { if (this.asama !== 'incele' || this.egik || this.ortT > 0) return; this.birak(); this.k.evHesapla(); this.ortT = .62; this.ses.cal('kapat'); this.o.elSure = 0; this.a.ipucuTamam('ort'); }
  tut(u, v) { if (this.asama !== 'incele' || this.formAcik || this.egik || this.ortT > 0) return false; const i = this.s.kumasBul(u, v); if (i < 0) return false; const t = this.k.tut(i, 2); t.y0 = t.y; t.bas = [t.x, t.z]; t.kay = 0; t.g = .9; this.el.tut = t; this.ses.cal('kumas', .5); this.surukle(u, v); return true; }
  surukle(u, v) { const e = this.el, onc = [e.x, e.z]; e.u = u; e.v = v; const p = this.s.duzlem(u, v, .12); e.hx = p[0]; e.hz = p[2]; e.mes = (e.mes || 0) + Math.hypot(p[0] - onc[0], p[2] - onc[1]); e.x = p[0]; e.z = p[2]; e.bosta = 0; }
  birak() { const t = this.el.tut; if (!t) return; this.k.birak(t); this.el.tut = null; }
  isikKes(s, orta) { this.karanlik = Math.max(this.karanlik, s); this.karanlikOrta = orta; this.karanlik0 = s; this.ses.cal(s > .8 ? 'karanlik' : 'cizirti'); }
  odaGoster(ad, sure) { Y.dokuYukle(ad).then(d => { this.s.odaU.b.value = d; this.odaH = 1; this.odaS = sure; }).catch(() => {}); }
  _ruzgar(x, y, z, t) {
    if (this.k.ruzgar2) { const d = Math.hypot(x + .3, z); return d < .9 ? [x * 9, 42 * (1 - d / .9), 16 * (1 - d / .9)] : null; } const o = this.o; if (!o) return null; let X = 0, V = 0, W = 0, var_ = false;
    if (o.c.k.ruzgar === 'menfez' && this.asama === 'incele') { const g = Math.max(0, Math.sin(t * .8) + .35) * (1 + .5 * Math.sin(t * 7 + x * 5)); const m = yumusak(-.35, .45, z) * yumusak(-.6, .9, x); X = -2.2 * g * m; V = 9.5 * g * m * (.6 + .4 * Math.sin(t * 11 + x * 9 + z * 14)); W = 3 * g * m; var_ = true; }
    if (o.ag) { const d = (x - AGIZ[0]) ** 2 + (z - AGIZ[2]) ** 2; if (d < .0064) { V += o.ag * (1 - d / .0064); var_ = true; } }
    if (o.et > 0 && z > GZ - .02 && y < -.02) { const m = Math.exp(-((x - o.ex) ** 2) / .03); V += Math.sin(o.et * 26) * 26 * m; W += 12 * m * Math.sin(o.et * 17); var_ = true; }
    return var_ ? [X, V, W] : null;
  }
  // ---- kare -------------------------------------------------------------------
  acikOlc() { // örtünün ekranda kapattığı hücreler; bölgelerin açıkta kalan oranı
    const z = this.izgara, kp = this.s.kp; z.fill(0); const q = this.s.izd; for (let i = 0; i < kp.length; i += 3) { const [u, v] = q(kp[i], kp[i + 1], kp[i + 2]); const a = u * GW | 0, b = v * GH | 0; if (a >= 0 && b >= 0 && a < GW && b < GH) z[b * GW + a] = 1; }
    for (const ad in BOLGE) { const [u0, u1, v0, v1] = BOLGE[ad], [a0, b0] = tv(u0, v0), [a1, b1] = tv(u1, v1); let n = 0, k = 0; for (let b = b0 * GH | 0; b <= b1 * GH; b++) for (let a = a0 * GW | 0; a <= a1 * GW; a++) { n++; k += z[b * GW + a]; } this.acik[ad] = 1 - k / n; }
  }
  adim(dt) {
    this.t += dt; const S = this.s, K = this.k, e = this.el, o = this.o, inc = this.asama === 'incele'; if (this.bekle && (this.bekle.t -= dt) <= 0) { const r = this.bekle.r; this.bekle = null; r(); }
    if (['menu', 'bitti', 'yukleniyor'].includes(this.asama)) return this._isik(dt);
    this.sure += dt; e.hiz += ((e.mes || 0) / dt - e.hiz) * Math.min(1, dt * 10); e.mes = 0; e.bosta += dt;
    // sedyenin gelişi ve gidişi; ivme örtüyü savurur
    if (this.asama === 'gel') { if (this.oturma > 0) { this.oturma--; K.adim(1 / 60, 9); return this._isik(dt); } this.gt += dt; const s = sikistir(this.gt / 2.5), y = 1 - (1 - s) ** 2.6; this._arac(karis(-3.4, 0, y), dt); if (s >= 1) { this.asama = 'incele'; this.ses.cal('gumleme', .35); this.sarsinti = .25; K.ivme[0] = 0; this.a.hazir(this); if (o.c.k.ruzgar) this.ses.menfez(1); } }
    if (this.asama === 'git') { this.gt += dt; const s = sikistir(this.gt / 1.55); this._arac(this.yon * 3.5 * s * s * (1.4 - .4 * s), dt); if (s >= 1) { this.ses.teker(0); this.ses.menfez(0); if (this.sonKarar === 'Q') this.ses.cal('metal'); this.sonucGoster(); } }
    // el
    const t = e.tut; if (t) { const d = Math.hypot(e.hx - t.bas[0], e.hz - t.bas[1]); let L_ = Math.min(.25, d * .62); const yz = K.alan.ornek(t.x, t.z); let y = Math.max(t.y0, yz + .03) + L_; if (e.hz > GZ) y = karis(y, -.12, sikistir((e.hz - GZ) / .4)); const p = S.duzlem(e.u, e.v, y), mx = 3.6 * dt, dx = p[0] - t.x, dy = y - t.y, dz = p[2] - t.z, l = Math.hypot(dx, dy, dz), f = l > mx ? mx / l : 1; t.x += dx * f; t.y += dy * f; t.z += dz * f; const m = t.L[0] && this._merkez(t), ger = Math.hypot(t.x - m[0], t.y - m[1], t.z - m[2]); t.kay = ger > .2 ? t.kay + dt : 0; if (t.kay > .3 || ger > .5) { this.ses.cal('kumas', 1.2); this.birak(); e.kaydi = .5; } }
    if (this.ortT > 0) { this.ortT -= dt; const a = this.ortT / .62, k = 1 - Math.exp(-dt * (4 + 16 * (1 - a))), P = K.p, E = K.ev; for (let i = 0; i < K.n * 3; i += 3) { const dx = E[i] - P[i], dy = E[i + 1] - P[i + 1], dz = E[i + 2] - P[i + 2], l = Math.hypot(dx, dy, dz); if (l < .012) continue; P[i] += dx * k; P[i + 1] += dy * k + Math.min(.4, l) * a * dt * 2.6; P[i + 2] += dz * k; } }
    o?.adim(dt, inc); this.g.adim(dt); const t0 = performance.now(); K.adim(dt, this.alt); this.olcu += (performance.now() - t0 - this.olcu) * .04; if (this.olcu > 11 && this.alt > 6) { this.alt--; this.olcu = 8; } if (this.k.ruzgar2 && (this.k.ruzgar2 -= dt * 2) < 0) this.k.ruzgar2 = 0;
    // sesler ve oda
    let hiz = 0; if (e.tut || this.ortT > 0) for (let i = 0; i < K.n * 3; i += 33) hiz += Math.abs(K.v[i]) + Math.abs(K.v[i + 2]); this.ses.kumasHiz(hiz / (K.n / 11) * 1.6); if (inc && (this.odaZ -= dt) < 0) { this.odaZ = 55 + this.r() * 70; const h = this.i < 6 ? ['oda_b1'] : ['oda_b1', 'oda_b2', 'oda_b3']; this.odaGoster(h[this.r() * h.length | 0], 8); this.ses.cal('uzakmetal'); }
    if (this.odaS > 0 && (this.odaS -= dt) <= 0) this.odaH = 0; const ok = S.odaU.k; ok.value += sikistir((this.odaH || 0) - ok.value, -dt * .7, dt * .5);
    if (this.sal) this._saldiri(dt); this._isik(dt);
  }
  _merkez(t) { const i = t.L[t.L.length >> 1].i * 3, p = this.k.p; return [p[i], p[i + 1], p[i + 2]]; }
  _arac(x, dt) { const a = this.s.arac.position, v = (x - a.x) / dt; const iv = sikistir((v - (this.v0 || 0)) / dt, -7, 7); this.v0 = v; a.x = x; this.k.ivme[0] = -iv * .22; this.ses.teker(Math.abs(v)); this.tk = (this.tk || 0) + Math.abs(v) * dt; if (this.tk > .85) { this.tk = 0; this.ses.cal('gicirti', .7); } this.sarsinti = Math.max(this.sarsinti, Math.abs(v) * .03); }
  _isik(dt) {
    const S = this.s, o = S.o, sakin = kayit.ayar.sakin, th = this.o && this.asama === 'incele' ? this.o.tehdit : 0; if ((this.titrekZ -= dt) < 0) { this.titrekZ = 7 + Math.random() * 16; this.titrek = .3 + Math.random() * .5; if (this.asama !== 'menu') this.ses.cal('cizirti', .5); }
    let h = .97 + .03 * Math.sin(this.t * 9.7); if (this.titrek > 0) { this.titrek -= dt; h *= sakin ? .88 : (Math.sin(this.t * 71) + Math.sin(this.t * 43) > .3 ? 1 : .5); } if (th > .35) { const k = (th - .35) / .65; h *= 1 - k * .35 - (sakin ? 0 : (Math.sin(this.t * 53) * Math.sin(this.t * 31) > .25 ? k * .4 : 0)); }
    if (this.karanlik > 0) { this.karanlik -= dt; h *= .02; if (this.karanlikOrta && this.karanlik < this.karanlik0 * .5) { this.karanlikOrta(); this.karanlikOrta = null; } } o.isik.value += (h - o.isik.value) * Math.min(1, dt * 34);
    o.korku.value += (th * th * .85 - o.korku.value) * Math.min(1, dt * 5); this.sarsinti *= Math.exp(-dt * 5); o.sallanti.value = this.sarsinti + (this.sal && this.sal.t < 1.1 ? 1.2 : 0) + th * th * .1; o.kizil.value += ((this.sal ? .9 : this.yara * .12) - o.kizil.value) * Math.min(1, dt * 4); o.bulanik.value += ((this.formAcik ? 1 : 0) - o.bulanik.value) * Math.min(1, dt * 8);
  }
  _saldiri(dt) {
    const s = this.sal; s.t += dt; if (s.t > .1 && !s.b) { s.b = 1; if (!s.alt) { this.s.bedU.sil.value = 1; this.s.sedU.mv.value = 0; this.s.kumU.bv.value = 0; this.g.yeni.fill(0); this.g.eski.fill(0); } }
    if (s.t > 2.4 && !s.m) { s.m = 1; this.egik = false; this.a.egil(false); this.a.yara(this.yara); if (this.yara < 3) this.a.yazi(s.metin, 3); this.ses.cal('kalp'); setTimeout(() => this.ses.cal('kalp'), 900); } if (s.t > (this.yara >= 3 ? 3.4 : 4.8)) { this.sal = null; this.s.o.karart.value = 1; this.ses.menfez(0); this.siradaki(); }
  }
  cizUst(dt) { // el, eğilme görüntüsü, saldırı kareleri, kesitler
    const S = this.s, e = this.el, { tamA, tamB, canavar, canavar2, el } = S, isik = S.o.isik.value; tamA.visible = tamB.visible = canavar.visible = canavar2.visible = false; S.sahneGizli = false; const bx = -S.bak[0] * 26, by = -S.bak[1] * 14; let kar = 1;
    if (this.asama === 'menu') { S.sahneGizli = true; S.tam(tamA, Y.dokuAl('menu'), { olcek: 1.06 + .015 * Math.sin(this.t * .11), dx: bx, dy: by, ton: .55 + .5 * isik }); }
    else if (this.asama === 'bitti') { S.sahneGizli = true; if (this.tamEkran) S.tam(tamA, this.tamEkran, { olcek: 1.05 + .01 * Math.sin(this.t * .1), dx: bx, dy: by, ton: .6 + .5 * isik }); }
    else if (this.asama === 'yukleniyor' && this.i === 0) kar = .0;
    this.egilK = (this.egilK || 0) + ((this.egik ? 1 : 0) - (this.egilK || 0)) * Math.min(1, dt * 9); S.egil = this.egilK * .6;
    if (this.egilK > .02 && this.asama !== 'menu' && !this.sal) { const k = this.egilK; if (this.egik) this.egT += dt; const al = this.o?.c.k.altta, d = al ? (this.egT > 1.9 ? 'alt_y2' : 'alt_y1') : 'alt_bos'; if (al && this.egT > 1.9 && !this.o.d.gv) { this.o.d.gv = 1; this.ses.cal('kemik'); this.ses.cal('gerilim'); } if (al && this.egT > 4.6 && this.egik) { this.saldir(['alt_y3']); return; } S.tam(tamA, Y.dokuAl(d) || Y.dokuAl('alt_bos'), { op: yumusak(.35, .8, k), olcek: 1.07 - .03 * k, dx: bx, dy: by + (1 - k) * 260, ton: isik * (.6 + .45 * k) }); if (d === 'alt_y2') { S.tam(tamB, Y.dokuAl('alt_y1'), { op: 1 - yumusak(1.9, 2.25, this.egT), olcek: 1.04, dx: bx, dy: by, ton: isik }); } }
    if (this.kesit) { const c = this.kesit; c.t += dt; S.sahneGizli = true; const a = Math.min(yumusak(0, .25, c.t), 1 - yumusak(c.s - .4, c.s, c.t)); S.tam(tamA, c.d, { olcek: 1.04 + c.t * .018, dx: Math.sin(this.t * 43) * 3, dy: 0, ton: a * (.8 + .25 * isik) }); }
    if (this.sal) { const s = this.sal, F = s.f, n = F.length, Z = n > 1 ? [.07, .3, .46, .62, 1.35] : [.05, 1.1], j = Z.findIndex((z, i) => i < n && s.t >= z && s.t < Z[i + 1]); if (j >= 0) { const a = (s.t - Z[j]) / (Z[j + 1] - Z[j]), son = j === n - 1, sars = son ? 26 * (1 - a * .5) : 7; if (F.length === 1) S.sahneGizli = true;
        S.tam(canavar, F[j], { olcek: (son ? 1.02 + a * .16 : 1 + a * (j ? .12 : .03)), dx: Math.sin(s.t * 91) * sars, dy: Math.cos(s.t * 77) * sars - (j === 0 ? 0 : a * 12), don: Math.sin(s.t * 60) * (son ? .025 : .006), ton: .8 + .35 * Math.random() * !kayit.ayar.sakin }); if (!son && a > .55) S.tam(canavar2, F[j + 1], { op: (a - .55) / .45, olcek: .93 + .07 * a, ton: .9 }); } if (s.t > Z[n]) kar = s.t > 2.6 && this.yara < 3 ? yumusak(4.4, 4.8, s.t) * .0 + .0 : 0; }
    S.o.karart.value += (kar - S.o.karart.value) * (this.sal ? 1 : Math.min(1, dt * 5));
    // oyuncunun eli
    const go = this.asama === 'incele' && !this.formAcik && !this.egik && !this.dokunmatikBosta && (e.tut || (e.uzerinde && e.bosta < 1.4)) ? 1 : 0; e.gorunur += (go - e.gorunur) * Math.min(1, dt * (go ? 12 : 4)); el.visible = e.gorunur > .02; e.kaydi = Math.max(0, (e.kaydi || 0) - dt);
    if (el.visible) { const kp = !!e.tut, d = Y.dokuAl(kp ? 'el_kapali' : 'el_acik'); if (el.material.map !== d) { el.material.map = d; el.material.needsUpdate = true; } let u = e.u, v = e.v; if (kp) { const m = this._merkez(e.tut);[u, v] = S.ekran(m[0], m[1], m[2]); } const [x, y] = S.ustNokta(u, v), b = karis(400, 560, sikistir(v)) * (1 + S.yakin * .25), an = kp ? [.075, .075] : [.13, .2]; e.dx = karis(e.dx ?? x, x, .45); e.dy = karis(e.dy ?? y, y, .45); const uz = (1 - e.gorunur) * 240; // kol her zaman ekranın altından girer: el yukarıdaysa kol bileğin çevresinde dikleşir, yetmezse biraz uzar
      const kol = Math.atan2(1 - an[1], 1 - an[0]), gerek = 1080 - e.dy + b * .3, uzunluk = b * .98, buyu = Math.max(1, Math.min(1.35, gerek / uzunluk / .97)), B = b * buyu, don = Math.max(0, Math.asin(Math.min(.97, gerek / (uzunluk * buyu))) - kol) + (e.dx - 960) * -.00006, c = Math.cos(don), n = Math.sin(don), ox = B * (.5 - an[0]), oy = B * (.5 - an[1]);
      el.scale.set(B, B, 1); el.rotation.z = don; el.position.set(e.dx + ox * c - oy * n + uz, e.dy + ox * n + oy * c + uz + e.kaydi * 40, 0); el.material.opacity = Math.min(1, e.gorunur * 1.4); el.material.color.setScalar(.25 + .75 * isik); } else e.dx = undefined;
  }
}

// Tek sedyenin durumu ve karşılaşmaların kullandığı arayüz
class Oturum {
  constructor(oy, c, no) { this.oy = oy; this.c = c; this.no = no; this.t = 0; this.d = {}; this.r = rastgele(c.tohum); this.suan = 'ana'; this.gor = { yuz: 0, gogus: 0, el: 0, ayak: 0 }; this.acik = oy.acik; this.govde = oy.g; this.el = oy.el; this.isler = []; this.vurlar = []; this.tehdit = 0; this.nefes = { gen: 0, sure: 4, ...c.k.nefes, buhar: c.k.buhar || 0 }; this.nt = this.r() * 2; this.et = 0; this.ex = 0; this.ag = 0; const [ad, yas, en] = KIMLIK[c.b]; this.ad = [ad, en || ad]; this.yas = yas; this.dosya = String(4100 + (c.tohum % 5800)); this.mz = 0; this.cek = null;
    if (c.f?.kopya && oy.oOnceki) { const p = oy.oOnceki; Object.assign(this, { dosya: p.dosya, ad: p.ad, yas: p.yas }); } oy.oOnceki = this; }
  get yakin() { return this.oy.s.yakin; }
  ses(ad, v = 1) { if (this.oy.asama !== 'incele') return; this.oy.ses.cal(ad, v * .8, -.35); }
  yazi(tr, en) { if (this.oy.asama === 'incele') this.oy.a.yazi(L([tr, en]), 3.2, true); }
  sonra(s, f) { this.isler.push([this.t + s, f]); }
  buhar(x, y, z, g) { this.oy.s.buharCikar(x, y, z, g); }
  irkil(g) { this.oy.sarsinti = Math.max(this.oy.sarsinti, g); }
  oda(ad, s) { this.oy.odaGoster(ad, s); }
  isikKes(s, f) { this.oy.isikKes(s, f); }
  etek(s) { this.et = s; this.ex = -.5 + this.r(); }
  vur(v) { this.vurlar.push({ dy: 0, dz: 0, dx: 0, rx: .1, rz: .1, sure: .3, ...v, t: 0 }); }
  kare(ad, sure = .22) { if (ad === this.suan || this.c.k.bos) return; const b = this.c.b, d = Y.dokuAl(`${b}_${ad}`); if (!d) return; const yk = n => Y.yukseklikAl(n === 'ana' ? b + '_yuk' : `${b}_${n}_yuk`) || (n === 'b2' ? Y.yukseklikAl(b + '_b1_yuk') : null), y1 = yk(this.suan) || Y.yukseklikAl(b + '_yuk'), y2 = yk(ad) || Y.yukseklikAl(b + '_yuk'); this.suan = ad; this.govde.gec(d, y1 === y2 ? null : y2, sure); }
  bakmiyor() { this.c.k.bakmayinca?.call(this.c.k, this); }
  adim(dt, inc) {
    this.t += dt; const oy = this.oy, k = this.c.k, g = this.govde; if (this.et > 0) this.et -= dt; if ((this.sayac = (this.sayac || 0) + 1) % 5 === 0) oy.acikOlc(); for (const b in this.gor) if (this.acik[b] > .5 && inc && !oy.formAcik && !oy.egik) this.gor[b] += dt;
    this.isler = this.isler.filter(i => { if (i[0] > this.t) return true; if (inc) i[1](); return false; });
    // nefes: göğüs ve karın, ağızdaki örtü kıpırtısı, buhar
    const n = this.nefes, GN = 1.3, f0 = this.nt % n.sure / n.sure; this.nt += dt; const f = this.nt % n.sure / n.sure, e = n.gen * GN * (f < .38 ? yumusak(0, .38, f) : 1 - yumusak(.42, .85, f)), y0 = g.yuva[0], y1 = g.yuva[1]; Object.assign(y0, { x: -.33, z: -.02, rx: .2, rz: .17, dy: e }); Object.assign(y1, { x: -.08, z: 0, rx: .17, rz: .16, dy: e * .75 });
    this.ag = 0; if (n.buhar && n.gen > .001) { const ver = f > .42 && f < .7; this.ag = (ver ? 7 : f < .3 ? -3 : 0) * n.buhar; const an = n.ters ? .04 : .44; if (f0 < an && f >= an && inc) { if (this.acik.yuz > .35) { oy.s.buharCikar(AGIZ[0], AGIZ[1] + .01, AGIZ[2], n.buhar, n.ters); if (!n.ters) this.sonra(.16, () => oy.s.buharCikar(AGIZ[0] + .01, AGIZ[1] + .03, AGIZ[2], n.buhar * .7)); } if (this.yakin > .25 || n.sure < 3) this.ses(n.ters ? 'nefesal' : 'nefesver', .25 + this.yakin * .6); } }
    // kısa kıpırtılar
    for (let i = 2; i < 8; i++) { const y = g.yuva[i], v = this.vurlar[i - 2]; if (!v) { y.dx = y.dy = y.dz = 0; continue; } v.t += dt; const s = Math.sin(Math.PI * Math.min(1, v.t / v.sure)); Object.assign(y, { x: v.x, z: v.z, rx: v.rx, rz: v.rz, dx: v.dx * s, dy: v.dy * s, dz: v.dz * s }); } this.vurlar = this.vurlar.filter(v => v.t < v.sure);
    if (!inc) { this._birak(); return; } k.kare?.call(k, this, dt);
    if (k.morf && this.suan === 'ana' && this.acik.gogus < .35) { if ((this.mz -= dt) < 0) { const m = k.morf, y = Y.yukseklikAl(m[(this.mi = ((this.mi ?? 0) + 1) % m.length)]); if (y) { g.yalnizYukseklik(y, 1.5); this.mz = 2.6; this.ses('kumas', .5); } } } else if (k.morf && this.suan === 'ana' && this.mi) { g.yalnizYukseklik(Y.yukseklikAl(this.c.b + '_yuk'), .35); this.mi = 0; this.ses('kemik'); }
    if (k.ceken) this._cek(dt); if (k.tehdit) this._tehdit(dt);
  }
  _birak() { if (this.cek) { this.oy.k.birak(this.cek); this.cek = null; } }
  _cek(dt) { // örtünün öbür ucuna asılan el
    const K = this.oy.k, c = this.c.k.ceken, t = this.oy.el.tut; if (!this.cek) { if (!t) { this.cekZ = 0; return; } const a = c.yer === 'bas' ? 16 : 64, b = c.yer === 'bas' ? 20 : 26, i = K.k(a, b), h = K.tut(i, 3); this.cek = h; h.g = 0; this.evi = [K.ev[i * 3], K.ev[i * 3 + 1] + .02, K.ev[i * 3 + 2]]; h.x0 = h.x; h.y0 = h.y; h.z0 = h.z; return; }
    const h = this.cek; this.cekZ = (this.cekZ || 0) + dt; if (t) { const d = Math.hypot(t.x - t.bas[0], t.z - t.bas[1]); h.g = Math.min(c.guc, h.g + (d > .16 ? dt * .9 : 0)); if (h.g > .2) { t.g = .42; h.x += (this.evi[0] - h.x) * dt * 2.4; h.y += (Math.max(this.evi[1], .1) - h.y) * dt * 2; h.z += (this.evi[2] - h.z) * dt * 2.4; if (!this.cekS) { this.cekS = 1; this.ses('kumas', 1.4); this.irkil(.3); this.sonra(2.5, () => { this.cekS = 0; }); } } } else { h.g -= dt * .35; if (h.g <= 0) this._birak(); }
  }
  _tehdit(dt) {
    const T = this.c.k.tehdit, oy = this.oy, ac = this.acik[T.b], hz = 1 + oy.i / 45; const once = this.tehdit; if (ac > T.esik && !oy.egik) this.tehdit += dt / T.sure * hz * (oy.formAcik ? .7 : 1); else this.tehdit -= dt * (ac < .2 ? .4 : .1); this.tehdit = sikistir(this.tehdit); oy.ses.tehdit(this.tehdit); oy.a.tehdit(this.tehdit);
    const e = T.kare0 ?? .45; if (once < e && this.tehdit >= e && this.suan !== T.kare) { this.kare(T.kare, .35); this.ses('hirilti', .7); this.ses('kemik', .8); } if (once < .25 && this.tehdit >= .25) this.ses('gerilim'); if (this.tehdit > .55) { this.kt = (this.kt || 0) - dt; if (this.kt < 0) { this.kt = .13; this.vur({ x: -.6 + this.r() * 1.3, z: (this.r() - .5) * .4, rx: .1, rz: .08, dy: .02 * this.tehdit, sure: .12 }); } this.kk = (this.kk || 0) - dt; if (this.kk < 0) { this.kk = .75 - this.tehdit * .3; oy.ses.cal('kalp', this.tehdit); } }
    if (this.tehdit <= 0 && once > 0 && this.suan === T.kare && ac < .2) { this.kare('ana', .4); } if (this.tehdit >= 1) oy.saldir([1, 2, 3, 4].map(n => `${this.c.b}_s${n}`));
  }
}
