// Doku yükleme, önbellek ve boşaltma
import { THREE } from './sahne.js';
import { yukseklikCoz } from './govde.js';
const KOK = 'assets/'; let veri = null; const doku = new Map(), yuk = new Map(), bekleyen = new Map();
export async function veriYukle() { veri = await (await fetch(KOK + 'varliklar.json', { cache: 'no-cache' })).json(); return veri; }
export const varMi = ad => !!veri?.[ad];
export const bilgi = ad => veri?.[ad];
const resim = async ad => { const r = await fetch(`${KOK}${ad}.webp`); if (!r.ok) throw new Error('yüklenemedi: ' + ad); return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); };
export function dokuYukle(ad, { tekrar = false } = {}) {
  if (doku.has(ad)) return Promise.resolve(doku.get(ad)); if (bekleyen.has(ad)) return bekleyen.get(ad);
  const p = resim(ad).then(b => { const c = document.createElement('canvas'); let t; // ImageBitmap yönü tarayıcıya göre değişmesin diye tuvale çizilir
    c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); b.close(); t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; if (tekrar) t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.addEventListener('dispose', () => { c.width = c.height = 0; }); doku.set(ad, t); bekleyen.delete(ad); return t; }).catch(e => { bekleyen.delete(ad); throw e; });
  bekleyen.set(ad, p); return p;
}
export const dokuAl = ad => doku.get(ad);
export async function yukseklikYukle(ad, alan, NU, NV) {
  if (yuk.has(ad)) return yuk.get(ad); const b = await resim(ad), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); const px = x.getImageData(0, 0, c.width, c.height).data;
  const y = yukseklikCoz(px, c.width, c.height, alan, NU, NV); y.doku = new THREE.CanvasTexture(c); y.doku.generateMipmaps = false; y.doku.minFilter = THREE.LinearFilter; yuk.set(ad, y); return y;
}
export const yukseklikAl = ad => yuk.get(ad);
export function bosalt(tut) { for (const [a, t] of doku) if (/^[bc]\d/.test(a) && !tut.has(a)) { t.dispose(); doku.delete(a); } for (const [a, y] of yuk) if (!tut.has(a)) { y.doku.dispose(); yuk.delete(a); } }
