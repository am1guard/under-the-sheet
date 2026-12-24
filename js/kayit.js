// Ayarlar, istatistik ve karşılaşma defteri
const A = 'under-the-sheet-1', V = { ayar: { dil: (navigator.language || 'tr').startsWith('tr') ? 'tr' : 'en', ses: .8, kalite: 1, sakin: matchMedia('(prefers-reduced-motion: reduce)').matches }, gorulen: {}, dogru: {}, vardiya: 0, enIyi: 0, sonlar: {}, toplamDogru: 0, toplamYanlis: 0, ogretildi: false };
export const kayit = structuredClone(V);
try { const o = JSON.parse(localStorage.getItem(A)); if (o) { Object.assign(kayit, o); kayit.ayar = { ...V.ayar, ...o.ayar }; } } catch { /* bozuk kayıt: varsayılanla sürer */ }
export const yaz = () => { try { localStorage.setItem(A, JSON.stringify(kayit)); } catch { /* gizli sekme */ } };
export const sifirla = () => { const a = kayit.ayar; Object.assign(kayit, structuredClone(V)); kayit.ayar = a; yaz(); };
export const L = c => Array.isArray(c) ? c[kayit.ayar.dil === 'tr' ? 0 : 1] : c;
