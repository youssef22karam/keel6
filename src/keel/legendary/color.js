// Small sRGB colour toolkit for the legendary atelier. Everything works on "#rrggbb" strings in display space, so a
// lightness of 0.15 really is a deep jewel tone on screen.
const cl = (v, a, b) => Math.min(b, Math.max(a, v));
export const hex2rgb = (hex) => {
  const n = parseInt(String(hex).slice(1, 7), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
export const rgb2hex = (r, g, b) => "#" + [r, g, b].map((v) => cl(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("");
export function hsl(h, s, l) {
  h = ((h % 1) + 1) % 1;
  s = cl(s, 0, 1);
  l = cl(l, 0, 1);
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s,
    p = 2 * l - q,
    f = (t) => {
      t = ((t % 1) + 1) % 1;
      return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p;
    };
  return rgb2hex(f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255);
}
export function toHsl(hex) {
  const [r, g, b] = hex2rgb(hex).map((v) => v / 255),
    mx = Math.max(r, g, b),
    mn = Math.min(r, g, b),
    l = (mx + mn) / 2,
    d = mx - mn;
  if (d < 1e-6) return [0, 0, l];
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) / 6 : mx === g ? ((b - r) / d + 2) / 6 : ((r - g) / d + 4) / 6;
  return [h, s, l];
}
export const shift = (hex, dh = 0, ds = 0, dl = 0) => {
  const [h, s, l] = toHsl(hex);
  return hsl(h + dh, s + ds, l + dl);
};
export const mix = (a, b, k) => {
  const A = hex2rgb(a),
    B = hex2rgb(b);
  return rgb2hex(A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k);
};
export const css = (hex, a = 1) => {
  const [r, g, b] = hex2rgb(hex);
  return `rgba(${r},${g},${b},${a})`;
};
export const lum = (hex) => {
  const [r, g, b] = hex2rgb(hex);
  return (r * 0.3 + g * 0.59 + b * 0.11) / 255;
};
