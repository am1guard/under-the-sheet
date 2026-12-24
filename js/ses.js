// Ortam, tıkırtı ve uğultu WebAudio ile üretilir; insan, kumaş ve metal sesleri tools/sesler.py çıktısı örneklerdir.
// [ses düzeyi, yankı payı]: örnek yüklenemezse aşağıdaki gerçek zamanlı sentez çalar.
const ORNEK = { nefesal: [.2, .3], nefesver: [.17, .3], bogukal: [.34, .4], hickirik: [.3, .45], fisilti: [.24, .6], hirilti: [.42, .5], gaz: [.3, .4], ciglik: [.5, 1.1], saldiri: [.95, .55], kumas: [.17, .2], kapat: [.4, .3], yumruk: [.5, .9], uzakmetal: [.2, 1.1], metal: [.45, .8], kalp: [.6, .1] };
export class Ses {
  constructor() { this.a = null; this.duzey = .8; }
  baslat() {
    if (this.a) { this.a.resume?.(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const a = this.a = new A();
    this.ana = a.createGain(); this.ana.gain.value = this.duzey; const k = a.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; this.ana.connect(k); k.connect(a.destination);
    const n = a.sampleRate * 2, b = this.gur = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const kb = this.kahve = a.createBuffer(1, n, a.sampleRate), e = kb.getChannelData(0); let s = 0; for (let i = 0; i < n; i++) { s = (s + .02 * d[i]) / 1.02; e[i] = s * 3.5; }
    const ir = a.createBuffer(2, a.sampleRate * 2.4, a.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let l = 0; for (let i = 0; i < q.length; i++) { const t = i / a.sampleRate, w = Math.random() * 2 - 1; l += (w - l) * Math.max(.08, .6 - t * .4); q[i] = l * Math.exp(-t * 2.6) * (i < 600 ? i / 600 : 1); } }
    this.yanki = a.createConvolver(); this.yanki.buffer = ir; const yg = a.createGain(); yg.gain.value = .5; this.yanki.connect(yg); yg.connect(this.ana); this._ortam(); this.orn = {}; for (const k in ORNEK) fetch(`sesler/${k}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(k))).then(b => a.decodeAudioData(b)).then(b => { this.orn[k] = b; }).catch(() => {});
  }
  ayarla(v) { this.duzey = v; if (this.ana) this.ana.gain.setTargetAtTime(v, this.a.currentTime, .05); }
  sus(e) { if (!this.a) return; e ? this.a.suspend() : this.a.resume(); }
  _kat(v = 1, kuru = 1, islak = .5, pan = 0) { const g = this.a.createGain(); g.gain.value = v; const p = this.a.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); const k = this.a.createGain(), i = this.a.createGain(); k.gain.value = kuru; i.gain.value = islak; p.connect(k); p.connect(i); k.connect(this.ana); i.connect(this.yanki); return g; }
  _gurultu(c, t, sure, { tip = 'bandpass', f = 1000, f2 = f, q = 1, v = .3, atak = .01, kahve = false, bic } = {}) { const a = this.a, s = a.createBufferSource(); s.buffer = kahve ? this.kahve : this.gur; s.loop = true; const z = a.createBiquadFilter(); z.type = tip; z.Q.value = q; z.frequency.setValueAtTime(f, t); z.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + sure); const g = a.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + atak); if (bic === 'duz') { g.gain.setValueAtTime(v, t + sure * .7); g.gain.linearRampToValueAtTime(0.0001, t + sure); } else g.gain.exponentialRampToValueAtTime(0.0008, t + sure); s.connect(z); z.connect(g); g.connect(c); s.start(t, Math.random() * 1.5); s.stop(t + sure + .05); return g; }
  _ton(c, t, sure, { f = 200, f2 = f, tip = 'sine', v = .2, atak = .01 } = {}) { const a = this.a, o = a.createOscillator(), g = a.createGain(); o.type = tip; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(10, f2), t + sure); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + atak); g.gain.exponentialRampToValueAtTime(0.0008, t + sure); o.connect(g); g.connect(c); o.start(t); o.stop(t + sure + .05); return o; }
  // İnsan sesi: testere dalgası ile iki biçimlendirici
  _insan(c, t, sure, { f = 130, f2 = f, a1 = 700, a2 = 1150, v = .3, titrek = 0, hav = .25 } = {}) { const a = this.a, o = a.createOscillator(), g = a.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f2, t + sure); if (titrek) { const l = a.createOscillator(), lg = a.createGain(); l.frequency.value = 6.5; lg.gain.value = titrek; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + sure); } g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.08, sure * .2)); g.gain.setValueAtTime(v, t + sure * .6); g.gain.exponentialRampToValueAtTime(0.0008, t + sure); for (const [fr, q, w] of [[a1, 7, 1], [a2, 9, .6], [2600, 8, .2]]) { const z = a.createBiquadFilter(); z.type = 'bandpass'; z.frequency.value = fr; z.Q.value = q; const zg = a.createGain(); zg.gain.value = w * 2; o.connect(z); z.connect(zg); zg.connect(g); } g.connect(c); o.start(t); o.stop(t + sure + .05); this._gurultu(c, t, sure, { f: a2, q: 1.5, v: v * hav, bic: 'duz' }); }
  _ortam() {
    const a = this.a, t = a.currentTime, o = this.ort = a.createGain(); o.gain.value = 1; o.connect(this.ana);
    const kl = (f, v, tip = 'sine') => { const s = a.createOscillator(), g = a.createGain(); s.type = tip; s.frequency.value = f; g.gain.value = v; s.connect(g); g.connect(o); s.start(t); return g; }; kl(50, .03); kl(100.3, .012); this.viz = kl(200, .003, 'sawtooth');
    const sal = (hedef, hz, der) => { const s = a.createOscillator(), g = a.createGain(); s.frequency.value = hz; g.gain.value = der; s.connect(g); g.connect(hedef); s.start(t); }; // yavaş dalgalanma: oda nefes alır gibi
    const h = a.createBufferSource(); h.buffer = this.kahve; h.loop = true; const hz = a.createBiquadFilter(); hz.type = 'lowpass'; hz.frequency.value = 320; const hg = this.havaG = a.createGain(); hg.gain.value = .11; sal(hg.gain, .071, .035); sal(hg.gain, .19, .02); sal(hz.frequency, .053, 110); sal(this.viz.gain, .11, .002); h.connect(hz); hz.connect(hg); hg.connect(o); h.start();
    const m = this.menfezG = a.createGain(); m.gain.value = 0; const ms = a.createBufferSource(); ms.buffer = this.gur; ms.loop = true; const mz = a.createBiquadFilter(); mz.type = 'bandpass'; mz.frequency.value = 520; mz.Q.value = .7; ms.connect(mz); mz.connect(m); m.connect(o); ms.start();
    // tehdit uğultusu
    const u = this.ugG = a.createGain(); u.gain.value = 0; for (const [f, d] of [[41, 0], [43.5, 0], [61.7, 0], [466, .1], [494, .1]]) { const s = a.createOscillator(), g = a.createGain(); s.type = f > 100 ? 'sine' : 'sawtooth'; s.frequency.value = f; g.gain.value = d || .16; s.connect(g); g.connect(u); s.start(); } const uz = a.createBiquadFilter(); uz.type = 'lowpass'; uz.frequency.value = 900; u.connect(uz); uz.connect(this.ana); uz.connect(this.yanki);
    const kg = this.kumG = a.createGain(); kg.gain.value = 0; const ks = a.createBufferSource(); ks.buffer = this.gur; ks.loop = true; const kz = this.kumZ = a.createBiquadFilter(); kz.type = 'bandpass'; kz.frequency.value = 2600; kz.Q.value = .5; ks.connect(kz); kz.connect(kg); kg.connect(this.ana); ks.start();
    const tg = this.tekG = a.createGain(); tg.gain.value = 0; const ts = a.createBufferSource(); ts.buffer = this.kahve; ts.loop = true; const tz = a.createBiquadFilter(); tz.type = 'bandpass'; tz.frequency.value = 170; tz.Q.value = .8; ts.connect(tz); tz.connect(tg); tg.connect(this.ana); tg.connect(this.yanki); ts.start();
  }
  tehdit(k) { this.ugG?.gain.setTargetAtTime(k * k * .3, this.a.currentTime, .15); }
  kumasHiz(h) { if (!this.kumG) return; this.kumG.gain.setTargetAtTime(Math.min(.075, h * .045), this.a.currentTime, .05); this.kumZ.frequency.setTargetAtTime(1500 + Math.min(1, h) * 2600, this.a.currentTime, .06); }
  teker(h) { this.tekG?.gain.setTargetAtTime(Math.min(.55, h * .4), this.a.currentTime, .06); }
  menfez(k) { this.menfezG?.gain.setTargetAtTime(k * .07, this.a.currentTime, .4); }
  cal(ad, v = 1, pan = 0) {
    const a = this.a; if (!a || a.state !== 'running') return; const t = a.currentTime + .005, r = Math.random, c = (g = 1, k = 1, i = .4) => this._kat(g * v, k, i, pan);
    if (ad === 'konus') { ad = 'nefesver'; v *= 1.5; } else if (ad === 'kikirti') { ad = 'yumruk'; v *= .5; } // konuşma altyazıyla gelir, soluk eşlik eder; yapay kahkaha yerine içeriden vuruş
    const orn = this.orn?.[ad]; if (orn) { const [g, i] = ORNEK[ad], s = a.createBufferSource(); s.buffer = orn; s.playbackRate.value = .95 + r() * .1; s.connect(this._kat(g * v, 1, i, pan)); s.start(t); return; }
    switch (ad) {
      case 'nefesal': this._gurultu(c(1, 1, .3), t, .75, { f: 900, f2: 2100, q: 1.1, v: .16, atak: .45 }); break;
      case 'nefesver': this._gurultu(c(1, 1, .3), t, 1.0, { f: 1300, f2: 520, q: .9, v: .11, atak: .12 }); break;
      case 'sus': this._gurultu(c(1, 1, .5), t, .95, { f: 4200, f2: 3400, q: .9, v: .2, atak: .1, bic: 'duz' }); break;
      case 'fisilti': { const g = c(1, 1, .6); for (let i = 0; i < 5; i++) this._gurultu(g, t + i * .15 + r() * .04, .13, { f: 1400 + r() * 2200, q: 3, v: .22, atak: .03 }); break; }
      case 'hickirik': { const g = c(.7); this._insan(g, t, .16, { f: 190, f2: 240, a1: 600, a2: 1300, v: .16, hav: .8 }); this._insan(g, t + .28, .5, { f: 215, f2: 150, a1: 650, a2: 1100, v: .14, titrek: 12, hav: .6 }); break; }
      case 'bogukal': this._gurultu(c(1, .7, .4), t, .9, { f: 260, f2: 620, q: 3, v: .4, atak: .5 }); break;
      case 'hirilti': this._insan(c(.8), t, 1.5, { f: 52, f2: 44, a1: 420, a2: 980, v: .32, titrek: 7, hav: .5 }); break;
      case 'gaz': this._insan(c(.6), t, 1.8, { f: 78, f2: 56, a1: 380, a2: 700, v: .14, titrek: 4, hav: 1.4 }); break;
      case 'yutkun': { const g = c(.9); this._ton(g, t, .16, { f: 240, f2: 90, v: .25 }); this._gurultu(g, t + .1, .14, { f: 700, f2: 300, q: 4, v: .3 }); this._ton(g, t + .3, .22, { f: 130, f2: 60, v: .2 }); break; }
      case 'kemik': { const g = c(.8); for (let i = 0; i < 6; i++) this._gurultu(g, t + i * .035 + r() * .03, .035, { f: 1800 + r() * 2400, q: 5, v: .7, atak: .001 }); break; }
      case 'dis': { const g = c(.5); for (let i = 0; i < 9; i++) this._gurultu(g, t + i * .06, .025, { f: 3300 + r() * 900, q: 12, v: .8, atak: .001 }); break; }
      case 'tik': this._gurultu(c(.7), t, .05, { f: 900, q: 6, v: .7, atak: .001 }); break;
      case 'kalp': { const g = c(1, 1, .1); this._ton(g, t, .14, { f: 62, f2: 40, v: .5 }); this._ton(g, t + .2, .16, { f: 52, f2: 34, v: .35 }); break; }
      case 'bip': this._ton(c(.3), t, .07, { f: 1960, v: .1 }); break;
      case 'damla': { const f = 900 + r() * 900; this._ton(c(.5, 1, 1), t, .09, { f, f2: f * 1.7, v: .16, atak: .002 }); break; }
      case 'buz': { const g = c(.6, 1, .7); for (let i = 0; i < 3; i++) this._gurultu(g, t + r() * .2, .05, { f: 4500 + r() * 3000, q: 9, v: .6, atak: .001 }); break; }
      case 'kor': { const g = c(.6); for (let i = 0; i < 8; i++) this._gurultu(g, t + r() * .9, .02, { f: 2600 + r() * 3000, q: 3, v: .4, atak: .001 }); break; }
      case 'tirmala': { const g = c(.8, .8, .7); for (let i = 0; i < 4; i++) this._gurultu(g, t + i * .17 + r() * .05, .14, { f: 2400, f2: 3600 + r() * 900, q: 7, v: .32, atak: .04 }); break; }
      case 'titreme': { const g = c(.7); for (let i = 0; i < 26; i++) this._gurultu(g, t + i * .11 + r() * .03, .05, { f: 420 + r() * 300, q: 3, v: .4, atak: .002 }); break; }
      case 'kumas': this._gurultu(c(1), t, .28, { f: 1700, f2: 3200, q: .7, v: .16, atak: .06 }); break;
      case 'kapat': this._gurultu(c(1), t, .5, { f: 900, f2: 3400, q: .6, v: .3, atak: .16 }); this._gurultu(c(1), t + .4, .3, { f: 500, f2: 200, q: .7, v: .3, atak: .01 }); break;
      case 'kagit': { const g = c(.8); for (let i = 0; i < 5; i++) this._gurultu(g, t + r() * .22, .06, { f: 3000 + r() * 3000, q: 1.2, v: .22, atak: .004 }); break; }
      case 'gicirti': { const f = 1500 + r() * 500, g = c(.16, 1, .8); this._ton(g, t, .22, { f, f2: f * 1.12, tip: 'triangle', v: .2, atak: .05 }); this._ton(g, t, .2, { f: f * 1.51, f2: f * 1.6, v: .1, atak: .06 }); break; }
      case 'gumleme': this._ton(c(1, 1, .6), t, .28, { f: 110, f2: 45, v: .6, atak: .002 }); this._gurultu(c(1), t, .09, { f: 600, q: 1, v: .5, atak: .001 }); break;
      case 'damga': this._ton(c(1), t, .16, { f: 160, f2: 60, v: .5, atak: .001 }); this._gurultu(c(1, 1, .7), t, .22, { f: 2300, f2: 900, q: 2, v: .35, atak: .001 }); break;
      case 'metal': { const g = c(.8, .7, 1.2); for (const f of [212, 347, 561, 889, 1423]) this._ton(g, t, 1.3 * 300 / f + .35, { f: f * (1 + r() * .02), v: .13, atak: .002 }); this._gurultu(g, t, .12, { f: 800, q: .7, v: .5, atak: .001 }); break; }
      case 'uzakmetal': { const g = this._kat(.25 * v, .1, 1.5, r() * 2 - 1); for (const f of [140, 233, 390, 655]) this._ton(g, t, 1.2, { f, v: .2, atak: .004 }); break; }
      case 'cizirti': { const g = c(.4); for (let i = 0; i < 7; i++) this._gurultu(g, t + r() * .35, .03, { f: 5200, q: 2, v: .4, atak: .001 }); this._ton(g, t, .3, { f: 100, tip: 'sawtooth', v: .09 }); break; }
      case 'karanlik': this._ton(c(1), t, .5, { f: 90, f2: 28, v: .5, atak: .004 }); this.ort.gain.setTargetAtTime(.15, t, .03); this.ort.gain.setTargetAtTime(1, t + .7, .3); break;
      case 'dogru': this._ton(c(.35, 1, .8), t, .7, { f: 392, v: .12, atak: .02 }); break;
      case 'yanlis': this._ton(c(.6, 1, .8), t, 1.2, { f: 98, f2: 87, tip: 'sawtooth', v: .12, atak: .03 }); this._ton(c(.6, 1, .8), t, 1.2, { f: 104, f2: 92, tip: 'sawtooth', v: .12, atak: .03 }); break;
      case 'firin': this._gurultu(c(1, 1, .5), t, 2.8, { tip: 'lowpass', f: 240, f2: 900, q: .7, v: .8, atak: .5, kahve: true, bic: 'duz' }); this.cal('kor', .8); break;
      case 'ciglik': { const g = c(.55, .35, 1.1); this._insan(g, t, 1.5, { f: 410, f2: 520, a1: 1000, a2: 1500, v: .35, titrek: 38, hav: .6 }); this._insan(g, t + 1.35, .9, { f: 480, f2: 260, a1: 900, a2: 1350, v: .28, titrek: 50, hav: .8 }); break; }
      case 'yumruk': { const g = c(1, .7, .8); for (let i = 0; i < 6; i++) { this._ton(g, t + i * .22 + r() * .05, .2, { f: 95, f2: 50, v: .7, atak: .002 }); this._gurultu(g, t + i * .22, .08, { f: 380, q: 1, v: .4, atak: .001 }); } break; }
      case 'saldiri': { const g = c(1.1, 1, .7); this._gurultu(g, t, 1.1, { f: 700, f2: 2600, q: .8, v: .95, atak: .02 }); for (const f of [311, 329, 466, 497, 740]) this._ton(g, t, 1.4, { f: f * .7, f2: f * 1.25, tip: 'sawtooth', v: .17, atak: .02 }); this._insan(g, t + .05, 1.2, { f: 240, f2: 660, a1: 900, a2: 1500, v: .7, titrek: 70, hav: 1 }); this._ton(g, t, .6, { f: 70, f2: 30, v: .9, atak: .004 }); break; }
      case 'gerilim': { const g = c(.35, .5, 1); for (const f of [587, 622, 880]) this._ton(g, t, 2.2, { f, f2: f * 1.02, v: .08, atak: 1.2 }); break; }
    }
  }
}
