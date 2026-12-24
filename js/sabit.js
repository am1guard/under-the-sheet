// tools/kilavuz.py ve tools/isle.py ile aynı olmalıdır: bütün görseller bu kameraya göre çizildi.
export const FOV = 42, EGIM = 40, UZAK = 1.86, HEDEF = [0, .10, -.08];
export const GX = 1.0, GZ = .37, ZEMIN = -.86, DUVAR = -1.35;
// Beden görsellerinin 1920x1080 sahne içindeki kutusu
export const KUTU = [180, 150, 1800, 1061];
const p = EGIM * Math.PI / 180, T = Math.tan(FOV * Math.PI / 360), ORAN = 1920 / 1080;
export const KAM = [HEDEF[0], HEDEF[1] + UZAK * Math.sin(p), HEDEF[2] + UZAK * Math.cos(p)];
export const ILERI = [0, -Math.sin(p), -Math.cos(p)], YUKARI = [0, Math.cos(p), -Math.sin(p)];
// Dünya noktası -> temel kameradaki 0..1 sahne konumu (y aşağı)
export function izdus(x, y, z) {
  const dx = x - KAM[0], dy = y - KAM[1], dz = z - KAM[2], d = dy * ILERI[1] + dz * ILERI[2];
  return [(dx / d / (T * ORAN) + 1) / 2, (1 - (dy * YUKARI[1] + dz * YUKARI[2]) / d / T) / 2];
}
// 0..1 sahne konumu ve yükseklik -> dünya noktası
export function kaldir(u, v, y) {
  const a = (u * 2 - 1) * T * ORAN, b = (1 - v * 2) * T, dx = a, dy = ILERI[1] + b * YUKARI[1], dz = ILERI[2] + b * YUKARI[2], t = (y - KAM[1]) / dy;
  return [KAM[0] + dx * t, y, KAM[2] + dz * t];
}
export const sikistir = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const yumusak = (a, b, x) => { const t = sikistir((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const karis = (a, b, t) => a + (b - a) * t;
