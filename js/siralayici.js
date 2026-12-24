// Vardiya sırasını kurar: 25 sedye, dengeli türler, artan zorluk, tekrarlanmayan bedenler.
import { KARSILASMALAR, KID } from './karsilasmalar.js';
export function rastgele(tohum) { let s = tohum >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function siraKur(tohum, { adet = 25, gorulen = {} } = {}) {
  const r = rastgele(tohum), kar = d => { for (let i = d.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [d[i], d[j]] = [d[j], d[i]]; } return d; };
  for (let deneme = 0; deneme < 200; deneme++) {
    // Tür dağılımı: her tür en az 7, ilk sedye asla karantina değil, aynı tür en çok iki kez üst üste
    const say = { K: 8, Y: 8, Q: 9 }; if (r() < .5) { say.K++; say.Q--; } if (r() < .3) { say.Y++; say.K--; } const tur = []; let olmadi = false;
    for (let i = 0; i < adet; i++) { const s = Object.keys(say).filter(t => say[t] > 0 && !(tur[i - 1] === t && tur[i - 2] === t) && !(i < 2 && t === 'Q')); if (!s.length) { olmadi = true; break; } let w = s.map(t => say[t] ** 1.5), c = r() * w.reduce((a, b) => a + b, 0), k = 0; while ((c -= w[k]) > 0) k++; tur.push(s[k]); say[s[k]]--; }
    if (olmadi) continue;
    const beden = new Set(), id = new Set(), sira = []; let sonSaldiri = -9, sessiz = 0;
    for (let i = 0; i < adet && !olmadi; i++) {
      const hedef = i < 3 ? 1 : i < 10 ? 2 : 3;
      const A = KARSILASMALAR.filter(k => { if (k.tur !== tur[i]) return false; if (k.id === 'sakin' ? sessiz >= 2 : id.has(k.id)) return false; if (k.ozel === 'geri' && i < 9) return false; if (k.ozel === 'kopya' && (i < 4 || tur[i - 1] === 'Q')) return false; if (k.tehdit && i - sonSaldiri < 2) return false; if (k.zor > hedef) return false; return k.ozel || k.b.some(b => !beden.has(b)); });
      if (!A.length) { olmadi = true; break; }
      const w = A.map(k => (1 / (1 + (gorulen[k.id] || 0) * 1.5)) * (k.zor === hedef ? 1.5 : 1) * (k.ozel ? 1.6 : 1) * (k.id === 'sakin' ? 1.6 : 1)); let c = r() * w.reduce((a, b) => a + b, 0), n = 0; while ((c -= w[n]) > 0) n++; const k = A[n]; let b;
      if (k.ozel === 'kopya') b = sira[i - 1].b; else if (k.ozel === 'geri') b = null; else { b = kar(k.b.filter(x => !beden.has(x)))[0]; beden.add(b); }
      id.add(k.id); if (k.id === 'sakin') sessiz++; if (k.tehdit) sonSaldiri = i; sira.push({ id: k.id, tur: k.tur, b, tohum: r() * 1e9 | 0 });
    }
    if (!olmadi && sira.length === adet && (adet < 20 || sira.filter(x => KID[x.id].tehdit || KID[x.id].altta).length >= 3)) return sira; // her vardiyada en az üç saldırgan
  }
  throw new Error('sıra kurulamadı');
}
