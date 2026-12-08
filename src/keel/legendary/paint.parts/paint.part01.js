import { TAU, clamp, lerp } from "../util.js";
import { PAINT } from "../hull-sculptor.js";
import { css, lum, mix, shift } from "./color.js";

/**
 * THE LEGENDARY LIVERY ENGINE
 *
 * Nothing in here is a stored picture. A livery is composed from generative grammars:
 *   ground  (how the lacquer itself is laid: solid, fade, strata, split, sweep, burl, dusk)
 *   field   (one of twelve all-over pattern grammars, optionally over a second, tonal one)
 *   frieze  (one of eleven border grammars that runs along the sheer, sheared to follow its curve)
 *   emblem  (an n-fold medallion with a grown petal ring and one of eight maritime motifs)
 * Every proportion of every grammar is drawn from the vessel's seed. The geometry is recorded once as Path2D display
 * lists in metres on the hull and replayed onto a colour canvas and a packed roughness/metalness canvas, so leaf really
 * is metal, lacquer really is gloss and satin grounds really are satin.
 */

const SS = 2; // colour supersampling over the hull's paint space
const orm = (rough, metal) => `rgb(255,${clamp(Math.round(rough * 255), 8, 250)},${clamp(Math.round(metal * 255), 0, 255)})`;
const mk = () => new Path2D();
const circle = (p, x, y, r) => {
  p.moveTo(x + r, y);
  p.arc(x, y, r, 0, TAU);
};
const M6 = (a, b, c, d, e, f) => new DOMMatrix([a, b, c, d, e, f]);

class Ops {
  constructor() {
    this.list = [];
  }
  fill(ink, path, a = 1) {
    this.list.push({ ink, path, a });
  }
  stroke(ink, path, lw, a = 1) {
    this.list.push({ ink, path, lw, a });
  }
  // The same drawing, moved and scaled (k is the isotropic scale used for line widths).
  placed(m, k = 1) {
    const o = new Ops();
    for (const op of this.list) {
      const path = mk();
      path.addPath(op.path, m);
      o.list.push({ ...op, path, lw: op.lw === undefined ? undefined : op.lw * k });
    }
    return o;
  }
}
// targets: [{ ctx, orm, tf:[a,b,c,d,e,f] }]
function play(ops, targets, clip = null) {
  for (const t of targets) {
    const c = t.ctx;
    c.save();
    c.setTransform(...t.tf);
    if (clip) c.clip(clip);
    c.lineJoin = c.lineCap = "round";
    for (const op of ops.list) {
      const st = t.orm ? op.ink.o : op.ink.c;
      if (!st) continue;
      c.globalAlpha = op.a * (op.ink.a ?? 1);
      if (op.lw === undefined) {
        c.fillStyle = st;
        c.fill(op.path);
      } else {
        c.strokeStyle = st;
        c.lineWidth = op.lw;
        c.stroke(op.path);
      }
    }
    c.restore();
  }
}

function makeInks(P, ground = P.hull, ground2 = P.hull2) {
  const dark = lum(ground) < 0.5;
  const baseO = orm(P.rough ?? 0.16, (P.metallic ?? 0.3) * 0.75);
  const I = {
    dark,
    leaf: { c: P.metal, o: orm(0.17, 0.97) },
    tone: { c: shift(ground, 0, 0, dark ? 0.075 : -0.085), o: orm(0.48, 0.05) },
    tone2: { c: ground2, o: orm(0.2, 0.34) },
    accent: { c: P.accent, o: orm(0.15, 0.24) },
    pearl: { c: dark ? "#f3ecdd" : shift(ground, 0, 0.1, -0.5), o: orm(0.13, 0.55) },
    deep: { c: shift(ground, 0, 0.04, dark ? -0.05 : -0.2), o: orm(0.3, 0.12) },
    ground: { c: ground, o: baseO },
    baseO,
  };
  return I;
}
const INK_MODES = {
  leaf: (I) => ({ line: I.leaf, line2: I.tone2, fillA: I.tone, fillB: I.ground, dot: I.leaf }),
  tonal: (I) => ({ line: I.tone2, line2: I.tone, fillA: I.tone, fillB: I.ground, dot: I.leaf }),
  accent: (I) => ({ line: I.leaf, line2: I.pearl, fillA: I.accent, fillB: I.tone, dot: I.pearl }),
  pearl: (I) => ({ line: I.pearl, line2: I.leaf, fillA: I.tone, fillB: I.tone2, dot: I.leaf }),
  duo: (I) => ({ line: I.leaf, line2: I.accent, fillA: I.tone2, fillB: I.tone, dot: I.accent }),
};

// A fish in unit space: nose at +0.5, tail at -0.5. Its build is a species drawn from the seed.
function fishUnit(hb = 0.2, tf = 0.2, fin = 0.5) {
  const u = mk();
  u.moveTo(0.5, 0);
  u.bezierCurveTo(0.3, hb, -0.08, hb, -0.3, 0.035);
  u.lineTo(-0.5, tf);
  u.lineTo(-0.41, 0);
  u.lineTo(-0.5, -tf);
  u.lineTo(-0.3, -0.035);
  u.bezierCurveTo(-0.08, -hb, 0.3, -hb, 0.5, 0);
  u.closePath();
  if (fin > 0.35) {
    u.moveTo(0.12, hb * 0.86);
    u.lineTo(-0.02, hb * (1.2 + fin));
    u.lineTo(-0.16, hb * 0.8);
    u.closePath();
  }
  return u;
}

/* ------------------------------------------------------------------------------------------------------------------
 * FIELD GRAMMARS. e = { r, R, U, L, y0, y1, top(a), base, ink, lw(k) }; o = Ops. Units are metres on the hull.
 * ---------------------------------------------------------------------------------------------------------------- */
const FIELDS = {
  scale(e, o) {
    const { r, R, U } = e;
    const w = U * R(0.9, 1.5),
      rh = w * R(0.25, 0.4),
      rad = w * R(0.5, 0.6),
      asp = R(0.85, 1.25),
      rings = r.int(1, 3),
      up = r.next() < 0.55,
      dot = r.next() < 0.4,
      rows = Math.ceil((e.y1 - e.y0) / rh) + 4,
      cols = Math.ceil(e.L / w) + 2;
    for (let j = 0; j < rows; j++) {
      const jj = up ? rows - 1 - j : j,
        cy = e.y0 - rh * 1.5 + jj * rh,
        disc = mk(),
        arcs = mk(),
        dots = mk();
      for (let i = -1; i < cols; i++) {
        const cx = (i + (jj % 2) * 0.5) * w;
        disc.moveTo(cx + rad, cy);
        disc.ellipse(cx, cy, rad, rad * asp, 0, 0, TAU);
        for (let k = 0; k < rings; k++) {
          const rr = rad * (1 - k / (rings + 0.7));
          arcs.moveTo(cx + rr, cy);
          arcs.ellipse(cx, cy, rr, rr * asp, 0, 0, TAU);
        }
        if (dot) circle(dots, cx, cy + (up ? 1 : -1) * rad * asp * 0.3, rad * 0.1);
      }
      o.fill(jj % 2 ? e.ink.fillA : e.ink.fillB, disc);
      o.stroke(e.ink.line, arcs, e.lw(0.032));
      if (dot) o.fill(e.ink.dot, dots);
    }
  },
  wave(e, o) {
    const { r, R, U } = e;
    const n = r.int(4, 8),
      lam = U * R(2.6, 6),
      amp0 = ((e.y1 - e.y0) / n) * R(0.4, 0.85),
      skew = R(0.15, 0.7),
      foam = r.next() < 0.5,
      twin = r.next() < 0.6,
      fills = [e.ink.fillA, e.ink.fillB, e.ink.line2];
    for (let j = 0; j < n; j++) {
      const base = lerp(e.y1, e.y0, (j + 0.55) / n),
        ph = R(0, TAU),
        l2 = lam * R(0.8, 1.25),
        a2 = amp0 * R(0.7, 1.2),
        fn = (a) => {
          const q = (a / l2) * TAU + ph;
          return base + a2 * (0.75 * Math.sin(q + skew * Math.sin(q)) + 0.25 * Math.sin(q * 2.3 + ph));
        },
        steps = clamp(Math.round((e.L / l2) * 16), 48, 520),
        band = mk(),
        line = mk(),
        under = mk(),
        dots = mk();
      band.moveTo(-e.L * 0.02, e.y0 - U * 9);
      let p0 = 0,
        p1 = fn(-e.L * 0.02);
      for (let i = 0; i <= steps; i++) {
        const a = lerp(-e.L * 0.02, e.L * 1.02, i / steps),
          y = fn(a);
        band.lineTo(a, y);
        i ? line.lineTo(a, y) : line.moveTo(a, y);
        i ? under.lineTo(a, y - a2 * 0.3) : under.moveTo(a, y - a2 * 0.3);
        const nx = fn(a + (e.L * 1.04) / steps);
        if (foam && i > 0 && y > p1 && y >= nx && p1 > p0 - 1e9) {
          circle(dots, a, y + U * 0.09, U * 0.05);
          circle(dots, a + U * 0.14, y + U * 0.17, U * 0.035);
        }
        p0 = p1;
        p1 = y;
      }
      band.lineTo(e.L * 1.02, e.y0 - U * 9);
      band.closePath();
      o.fill(fills[j % 3], band, j % 3 === 2 ? 0.55 : 1);
      if (twin) o.stroke(e.ink.line2, under, e.lw(0.022), 0.8);
      o.stroke(e.ink.line, line, e.lw(0.038));
      if (foam) o.fill(e.ink.dot, dots);
    }
  },
  net(e, o) {
    const { r, R, U } = e;
    const w = U * R(0.7, 1.3),
      hg = w * R(0.75, 1.5),
      sag = R(0, 0.2) * hg,
      droop = R(0, 0.12) * hg,
      tri = r.next() < 0.28,
      dbl = r.next() < 0.4,
      cols = Math.ceil(e.L / w) + 3,
      rows = Math.ceil(((e.y1 - e.y0) / hg) * 2) + 4,
      lines = mk(),
      knots = mk(),
      f1 = R(0.5, 1.3),
      f2 = R(0.2, 0.6),
      node = (i, j) => [(i + (j & 1) * 0.5) * w, e.y0 - hg + j * hg * 0.5 + sag * Math.sin(i * f1 + j * f2)];
    for (let j = 0; j < rows; j++)
      for (let i = -1; i < cols; i++) {
        const [ax, ay] = node(i, j);
        circle(knots, ax, ay, w * 0.055);
        for (const ni of j & 1 ? [i, i + 1] : [i - 1, i]) {
          const [bx, by] = node(ni, j + 1);
          lines.moveTo(ax, ay);
          lines.quadraticCurveTo((ax + bx) * 0.5, (ay + by) * 0.5 - droop, bx, by);
        }
        if (tri) {
          const [bx, by] = node(i + 1, j);
          lines.moveTo(ax, ay);
          lines.lineTo(bx, by);
        }
      }
    if (dbl) o.stroke(e.ink.fillA, lines, e.lw(0.085));
    o.stroke(e.ink.line, lines, e.lw(0.028));
    o.fill(e.ink.dot, knots);
  },
  current(e, o) {
    const { r, R, U } = e;
    const f1 = R(0.35, 1.1) / U,
      f2 = R(0.5, 1.6) / U,
      amp = R(0.35, 0.95),
      p1 = R(0, TAU),
      p2 = R(0, TAU),
      p3 = R(0, TAU),
      n = clamp(Math.round((e.L / U) * R(2.2, 4.2)), 36, 300),
      ang = (a, y) => amp * (Math.sin(a * f1 + p1 + 1.7 * Math.sin(y * f2 + p2)) + 0.5 * Math.sin(a * f1 * 2.3 + y * f2 * 1.3 + p3)),
      thick = mk(),
      thin = mk(),
      faint = mk(),
      pools = mk(),
      step = U * 0.2;
    for (let k = 0; k < n; k++) {
      let a = R(-0.05, 1.02) * e.L,
        y = R(e.y0, e.y1);
      const len = r.int(14, 44),
        q = r.next(),
        path = q < 0.16 ? thick : q < 0.62 ? thin : faint;
      path.moveTo(a, y);
      for (let s = 0; s < len; s++) {
        const th = ang(a, y);
        a += Math.cos(th) * step;
        y += Math.sin(th) * step * 0.62;
        path.lineTo(a, y);
      }
      if (q < 0.16) circle(pools, a, y, U * R(0.05, 0.11));
    }
    o.stroke(e.ink.fillA, faint, e.lw(0.1), 0.85);
    o.stroke(e.ink.line2, thin, e.lw(0.034));
    o.stroke(e.ink.line, thin, e.lw(0.016));
    o.stroke(e.ink.line, thick, e.lw(0.06));
    o.fill(e.ink.dot, pools);
  },
  knot(e, o) {
    const { r, R, U } = e;
    const c = U * R(0.62, 1.1),
      mode = r.int(0, 2),
      band = R(0.12, 0.22),
      core = R(0.4, 0.62),
      cols = Math.ceil(e.L / c) + 2,
      rows = Math.ceil((e.y1 - e.y0) / c) + 2,
      path = mk(),
      h2 = c * 0.5;
    for (let j = -1; j < rows; j++)
      for (let i = -1; i < cols; i++) {
        const x0 = i * c,
          y0 = e.y0 + j * c,
          k = r.next();
        if (mode === 1 && k < 0.2) {
          path.moveTo(x0 + h2, y0);
          path.lineTo(x0 + h2, y0 + c);
          path.moveTo(x0, y0 + h2);
          path.lineTo(x0 + c, y0 + h2);
        } else if (mode === 2) {
          if (k < 0.5) {
            path.moveTo(x0 + h2, y0);
            path.lineTo(x0 + c, y0 + h2);
            path.moveTo(x0, y0 + h2);
            path.lineTo(x0 + h2, y0 + c);
          } else {
            path.moveTo(x0 + h2, y0);
            path.lineTo(x0, y0 + h2);
            path.moveTo(x0 + c, y0 + h2);
            path.lineTo(x0 + h2, y0 + c);
          }
        } else if (k < 0.5 + (mode === 1 ? 0.1 : 0)) {
          path.moveTo(x0 + h2, y0);
          path.arc(x0, y0, h2, 0, Math.PI / 2);
          path.moveTo(x0 + h2, y0 + c);
          path.arc(x0 + c, y0 + c, h2, Math.PI, Math.PI * 1.5);
        } else {
          path.moveTo(x0 + c, y0 + h2);
          path.arc(x0 + c, y0, h2, Math.PI / 2, Math.PI);
          path.moveTo(x0, y0 + h2);
          path.arc(x0, y0 + c, h2, Math.PI * 1.5, TAU);
        }
      }
    o.stroke(e.ink.line, path, Math.max(c * band, e.lw(0.05)));
    o.stroke(e.ink.fillA, path, Math.max(c * band * core, e.lw(0.025)));
    if (r.next() < 0.4) o.stroke(e.ink.line2, path, e.lw(0.012), 0.9);
  },
  star(e, o) {
    const { r, R, U } = e;
    const c = U * R(1.0, 1.75),
      n = r.int(5, 12),
      k = R(0.36, 0.64),
      rot = R(0, TAU),
      ring = r.next() < 0.6,
      stag = r.next() < 0.65,
      sp = stag ? c * 0.87 : c,
      cols = Math.ceil(e.L / c) + 2,
      rows = Math.ceil((e.y1 - e.y0) / sp) + 2,
      stars = mk(),
      rings = mk(),
      gems = mk(),
      R0 = c * R(0.36, 0.45);
    for (let j = -1; j < rows; j++)
      for (let i = -1; i < cols; i++) {
        const cx = (i + (stag && j & 1 ? 0.5 : 0)) * c,
          cy = e.y0 + j * sp;
        for (let q = 0; q < 2 * n; q++) {
          const rr = q % 2 ? R0 * k : R0,
            a = rot + (q * Math.PI) / n,
            X = cx + Math.cos(a) * rr,
            Y = cy + Math.sin(a) * rr;
          q ? stars.lineTo(X, Y) : stars.moveTo(X, Y);
        }
        stars.closePath();
        if (ring) circle(rings, cx, cy, c * 0.475);
        const gx = cx + c * 0.5,
          gy = cy + (stag ? sp / 3 : sp * 0.5),
          g = c * 0.07;
        gems.moveTo(gx - g, gy);
        gems.lineTo(gx, gy + g);
        gems.lineTo(gx + g, gy);
        gems.lineTo(gx, gy - g);
        gems.closePath();
      }
    o.fill(e.ink.fillA, stars);
    o.stroke(e.ink.line, stars, e.lw(0.03));
    if (ring) o.stroke(e.ink.line2, rings, e.lw(0.02));
    o.fill(e.ink.dot, gems);
  },
  shoal(e, o) {
    const { r, R, U } = e;
    const unit = fishUnit(R(0.13, 0.3), R(0.12, 0.3), r.next()),
      cw = U * R(0.85, 1.4),
      ch = cw * R(0.4, 0.62),
      len = cw * R(0.62, 0.9),
      f1 = R(0.3, 0.9) / U,
      f2 = R(0.6, 1.5) / U,
      p1 = R(0, TAU),
      dens = R(0.5, 0.82),
      cols = Math.ceil(e.L / cw) + 2,
      rows = Math.ceil((e.y1 - e.y0) / ch) + 2,
      A = mk(),
      B = mk(),
      C = mk();
    for (let j = -1; j < rows; j++)
      for (let i = -1; i < cols; i++) {
        const a = (i + (j & 1) * 0.5 + R(-0.2, 0.2)) * cw,
          y = e.y0 + (j + R(-0.25, 0.25)) * ch,
          swirl = Math.sin(a * f1 + p1 + 1.4 * Math.sin(y * f2));
        if (r.next() > dens + swirl * 0.3) continue;
        const th = 0.45 * swirl + R(-0.12, 0.12),
          s = len * R(0.6, 1.15),
          q = r.next(),
          m = M6(Math.cos(th) * s, Math.sin(th) * s, -Math.sin(th) * s, Math.cos(th) * s, a, y);
        (q < 0.5 ? A : q < 0.82 ? B : C).addPath(unit, m);
      }
    o.fill(e.ink.fillA, B);
    o.stroke(e.ink.line, B, e.lw(0.014));
    o.fill(e.ink.line2, C, 0.9);
    o.fill(e.ink.line, A);
  },
  ray(e, o) {
    const { r, R, U } = e;
    const sp = U * R(2.2, 4.4),
      rad = sp * R(0.56, 0.9),
      n = r.int(7, 16),
      steps = r.int(2, 4),
      alt = r.next() < 0.65,
      rowsN = r.next() < 0.5 ? 2 : 1,
      cols = Math.ceil(e.L / sp) + 2;
    for (let row = rowsN - 1; row >= 0; row--)
      for (let i = -1; i < cols; i++) {
        const cx = (i + (row ? 0.5 : 0)) * sp,
          cy = e.y0 + row * rad * 0.62,
          rr = rad * (row ? 1.05 : 1),
          disc = mk(),
          wed = mk(),
          lines = mk();
        disc.moveTo(cx + rr, cy);
        disc.arc(cx, cy, rr, 0, Math.PI);
        disc.closePath();
        for (let q = 0; q <= n; q++) {
          const a = (Math.PI * q) / n;
          lines.moveTo(cx, cy);
          lines.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
          if (alt && q < n && q % 2 === 0) {
            wed.moveTo(cx, cy);
            wed.arc(cx, cy, rr, a, a + Math.PI / n);
            wed.closePath();
          }
        }
        for (let s = 1; s <= steps; s++) {
          const q = (rr * s) / steps;
          lines.moveTo(cx + q, cy);
          lines.arc(cx, cy, q, 0, Math.PI);
        }
        o.fill(row ? e.ink.fillB : e.ink.fillA, disc);
        if (alt) o.fill(row ? e.ink.fillA : e.ink.line2, wed, 0.9);
        o.stroke(e.ink.line, lines, e.lw(0.026));
      }
  },
  kelp(e, o) {
    const { r, R, U } = e;
    const sp = U * R(0.9, 1.8),
      n = Math.ceil(e.L / sp) + 2,
      stems = mk(),
      leaves = mk(),
      curls = mk(),
      buds = mk(),
      leafL = U * R(0.35, 0.7),
      leafW = R(0.2, 0.42);
    for (let i = -1; i < n; i++) {
      const a0 = (i + R(-0.3, 0.3)) * sp,
        ht = (e.y1 - e.y0) * R(0.5, 1.08),
        sway = U * R(0.15, 0.55),
        fr = R(2.5, 6),
        ph = R(0, TAU),
        segs = 16;
      let px = a0,
        py = e.y0 - U * 0.2;
      stems.moveTo(px, py);
      for (let s = 1; s <= segs; s++) {
        const t = s / segs,
          x = a0 + sway * Math.sin(t * fr + ph) * t,
          y = e.y0 - U * 0.2 + t * ht;
        stems.lineTo(x, y);
        if (s % 2 === 0 && s < segs) {
          const side = (s / 2) % 2 ? 1 : -1,
            dx = x - px,
            dy = y - py,
            l = Math.hypot(dx, dy) || 1,
            nx = (-dy / l) * side,
            ny = (dx / l) * side,
            L1 = leafL * (1 - t * 0.5),
            tx = x + (nx * 0.8 + dx / l * 0.6) * L1,
            ty = y + (ny * 0.8 + dy / l * 0.6) * L1;
          leaves.moveTo(x, y);
          leaves.quadraticCurveTo(x + nx * L1 * (0.5 + leafW) + (dx / l) * L1 * 0.1, y + ny * L1 * (0.5 + leafW) + (dy / l) * L1 * 0.1, tx, ty);
          leaves.quadraticCurveTo(x + nx * L1 * (0.5 - leafW) + (dx / l) * L1 * 0.5, y + ny * L1 * (0.5 - leafW) + (dy / l) * L1 * 0.5, x, y);
        }
        px = x;
        py = y;
      }
      const cr = U * R(0.1, 0.2),
        dir = r.next() < 0.5 ? 1 : -1;
      curls.moveTo(px, py);
      for (let q = 1; q <= 14; q++) {
        const a = (q / 14) * TAU * 1.2,
          rr = cr * (1 - q / 18);
        curls.lineTo(px + dir * (cr - Math.cos(a) * rr), py + Math.sin(a) * rr);
      }
      circle(buds, px + dir * cr, py, cr * 0.2);
    }
    o.fill(e.ink.fillA, leaves);
    o.stroke(e.ink.line, leaves, e.lw(0.016));
    o.stroke(e.ink.line, stems, e.lw(0.036));
    o.stroke(e.ink.line, curls, e.lw(0.026));
    o.fill(e.ink.dot, buds);
  },
  facet(e, o) {
    const { r, R, U } = e;
    const c = U * R(1.0, 2.0),
      ch = c * R(0.55, 1.0),
      jit = R(0.15, 0.42),
      cols = Math.ceil(e.L / c) + 3,
      rows = Math.ceil((e.y1 - e.y0) / ch) + 3,
      P = [],
      buckets = [mk(), mk(), mk(), mk()],
      edges = mk();
    for (let j = 0; j < rows; j++) {
      P[j] = [];
      for (let i = 0; i < cols; i++) P[j][i] = [(i - 1 + R(-jit, jit)) * c, e.y0 + (j - 1 + R(-jit, jit)) * ch];
    }
    const tri = (a, b, d) => {
      const p = buckets[r.int(0, 3)];
      p.moveTo(a[0], a[1]);
      p.lineTo(b[0], b[1]);
      p.lineTo(d[0], d[1]);
      p.closePath();
      edges.moveTo(a[0], a[1]);
      edges.lineTo(b[0], b[1]);
      edges.lineTo(d[0], d[1]);
      edges.closePath();
    };
    for (let j = 0; j < rows - 1; j++)
      for (let i = 0; i < cols - 1; i++) {
        const a = P[j][i],
          b = P[j][i + 1],
          d = P[j + 1][i + 1],
          f = P[j + 1][i];
        if (r.next() < 0.5) {
          tri(a, b, d);
          tri(a, d, f);
        } else {
          tri(a, b, f);
          tri(b, d, f);
        }
      }
    o.fill(e.ink.fillA, buckets[0]);
    o.fill(e.ink.line2, buckets[1], 0.7);
    o.fill(e.ink.fillB, buckets[2]);
    o.fill(e.ink.deep, buckets[3], 0.8);
    o.stroke(e.ink.line, edges, e.lw(0.016));
  },
  pearl(e, o) {
    const { r, R, U } = e;
    const n = clamp(Math.round(((e.L * (e.y1 - e.y0)) / (U * U)) * R(0.9, 1.9)), 24, 520),
      pts = [],
      pearls = mk(),
      shine = mk(),
      stars = mk(),
      strings = mk();
    for (let k = 0; k < n; k++) pts.push([R(-0.02, 1.02) * e.L, R(e.y0, e.y1), U * (r.next() < 0.12 ? R(0.13, 0.2) : R(0.04, 0.1)), r.next()]);
    pts.sort((a, b) => a[0] - b[0]);
    const reach = U * R(1.2, 2.2);
    for (let k = 0; k < n; k++) {
      const [a, y, s, q] = pts[k];
      if (q < 0.22) {
        const s2 = s * 1.9;
        stars.moveTo(a, y + s2);
        for (let w = 1; w < 8; w++) {
          const rr = w % 2 ? s2 * 0.24 : s2,
            an = Math.PI / 2 + (w * Math.PI) / 4;
          stars.lineTo(a + Math.cos(an) * rr, y + Math.sin(an) * rr);
        }
        stars.closePath();
      } else {
        circle(pearls, a, y, s);
        circle(shine, a - s * 0.3, y + s * 0.32, s * 0.28);
      }
      for (let w = k + 1; w < Math.min(n, k + 5); w++) {
        const b = pts[w];
        if (Math.hypot(b[0] - a, b[1] - y) < reach && r.next() < 0.6) {
          strings.moveTo(a, y);
          strings.lineTo(b[0], b[1]);
          break;
        }
      }
    }
    o.stroke(e.ink.line, strings, e.lw(0.014), 0.85);
    o.fill(e.ink.pearl, pearls);
    o.fill(e.ink.white, shine, 0.75);
    o.fill(e.ink.line, stars);
  },
  strake(e, o) {
    const { r, R, U } = e;
    const n = r.int(5, 11),
      steps = 64,
      every = r.pick([1, 1, 2, 3]),
      dart = mk(),
      butts = mk(),
      yk = (a, k) => lerp(e.base, e.top(a), k / n),
      tones = [e.ink.fillA, e.ink.fillB, e.ink.line2];
    for (let k = 0; k < n; k++) {
      const band = mk();
      for (let i = 0; i <= steps; i++) band.lineTo(lerp(-0.02, 1.02, i / steps) * e.L, yk(lerp(-0.02, 1.02, i / steps) * e.L, k + 1));
      for (let i = steps; i >= 0; i--) band.lineTo(lerp(-0.02, 1.02, i / steps) * e.L, yk(lerp(-0.02, 1.02, i / steps) * e.L, k));
      band.closePath();
      o.fill(tones[r.int(0, 2)], band, R(0.45, 0.95));
      const joints = r.int(1, 4);
      for (let q = 0; q < joints; q++) {
        const a = R(0.03, 0.97) * e.L;
        butts.moveTo(a, yk(a, k));
        butts.lineTo(a, yk(a, k + 1));
      }
      if (r.next() < 0.5) {
        const a = R(0.1, 0.9) * e.L,
          len = U * R(1.5, 4),
          ym = (yk(a, k) + yk(a, k + 1)) * 0.5,
          hh = (yk(a, k + 1) - yk(a, k)) * 0.22;
        dart.moveTo(a - len, ym);
        dart.lineTo(a, ym + hh);
        dart.lineTo(a + len, ym);
        dart.lineTo(a, ym - hh);
        dart.closePath();
      }
    }
    for (let k = 1; k < n; k++) {
      const seam = mk();
      for (let i = 0; i <= steps; i++) {
        const a = lerp(-0.02, 1.02, i / steps) * e.L;
        i ? seam.lineTo(a, yk(a, k)) : seam.moveTo(a, yk(a, k));
      }
      if (k % every === 0) o.stroke(e.ink.line, seam, e.lw(0.03));
      else o.stroke(e.ink.deep, seam, e.lw(0.02), 0.7);
    }
    o.stroke(e.ink.deep, butts, e.lw(0.014), 0.6);
    o.fill(e.ink.line, dart);
  },
};

/* ------------------------------------------------------------------------------------------------------------------
 * FRIEZE GRAMMARS. A unit cell in [0,1] x [-0.5,0.5]; w is its width in band heights.
 * ---------------------------------------------------------------------------------------------------------------- */
function friezeCell(id, r) {
  const R = (a, b) => r.range(a, b),
    f = mk(),
    s = mk();
  let w = 1,
    lw = 0.075;
  const circ = (p, x, y, q) => {
    p.moveTo(x + q / w, y);
    p.ellipse(x, y, q / w, q, 0, 0, TAU);
  };
  switch (id) {
    case "meander": {
      w = R(1.1, 1.55);
      const m = 0.36,
        k = R(0.1, 0.3);
      s.moveTo(0, -m);
      s.lineTo(1, -m);
      s.moveTo(0.86, -m);
      s.lineTo(0.86, m);
      s.lineTo(0.14, m);
      s.lineTo(0.14, -m * k);
      s.lineTo(0.6, -m * k);
      s.lineTo(0.6, m * 0.45);
      lw = 0.085;
      break;
    }
    case "cable":
      w = R(0.42, 0.7);
      s.moveTo(0, -0.38);
      s.bezierCurveTo(0.55, -0.38, 0.45, 0.38, 1, 0.38);
      lw = 0.1;
      break;
    case "braid": {
      w = R(1.6, 2.5);
      const am = R(0.26, 0.36),
        three = r.next() < 0.4;
      for (const ph of three ? [0, TAU / 3, (2 * TAU) / 3] : [0, Math.PI])
        for (let q = 0; q <= 18; q++) {
          const x = q / 18,
            y = am * Math.sin(TAU * x + ph);
          q ? s.lineTo(x, y) : s.moveTo(x, y);
        }
      if (!three) {
        circ(f, 0.25, 0, 0.07);
        circ(f, 0.75, 0, 0.07);
      }
      break;
    }
    case "bead":
      w = R(1.15, 1.6);
      circ(f, 0.34, 0, R(0.24, 0.32));
      f.moveTo(0.8, 0);
      f.ellipse(0.74, 0, 0.045, 0.3, 0, 0, TAU);
      f.moveTo(0.96, 0);
      f.ellipse(0.9, 0, 0.045, 0.3, 0, 0, TAU);
      break;
    case "scroll":
      w = R(1.2, 1.65);
      s.moveTo(0, -0.36);
      s.lineTo(1, -0.36);
      s.moveTo(0.02, -0.36);
      s.bezierCurveTo(0.45, -0.36, 0.96, -0.2, 0.9, 0.12);
      s.bezierCurveTo(0.86, 0.4, 0.45, 0.42, 0.42, 0.12);
      s.bezierCurveTo(0.4, -0.08, 0.66, -0.12, 0.68, 0.06);
      break;
    case "tooth": {
      w = R(0.7, 1.15);
      const k = R(0.3, 0.5);
      f.moveTo(0, -0.4);
      f.lineTo(0.5, 0.4);
      f.lineTo(1, -0.4);
      f.closePath();
      if (r.next() < 0.5) circ(f, 0, 0.18, k * 0.3);
      break;
    }
    case "scallop":
      w = R(0.9, 1.35);
      s.moveTo(0, 0.38);
      s.bezierCurveTo(0.04, -0.52, 0.96, -0.52, 1, 0.38);
      circ(f, 0.5, 0.06, 0.11);
      break;
    case "chain":
      w = R(1.5, 2.0);
      s.moveTo(0.62, 0);
      s.ellipse(0.34, 0, 0.28, 0.27, 0, 0, TAU);
      s.moveTo(0.56, 0);
      s.lineTo(1.12, 0);
      lw = 0.1;
      break;
    case "fishrun":
      w = R(1.8, 2.4);
      f.addPath(fishUnit(R(0.2, 0.36), R(0.22, 0.38), r.next()), M6(0.84, 0, 0, 0.84, 0.5, 0));
      break;
    case "lozenge": {
      w = R(0.9, 1.45);
      const k = R(0.3, 0.55);
      s.moveTo(0, 0);
      s.lineTo(0.5, 0.4);
      s.lineTo(1, 0);
      s.lineTo(0.5, -0.4);
      s.closePath();
      f.moveTo(0.5 - 0.5 * k, 0);
      f.lineTo(0.5, 0.4 * k);
      f.lineTo(0.5 + 0.5 * k, 0);
      f.lineTo(0.5, -0.4 * k);
      f.closePath();
      lw = 0.06;
      break;
    }
    default: {
      w = R(0.8, 1.15);
      for (const sg of [1, -1]) {
        f.moveTo(0.08, 0.03 * sg);
        f.quadraticCurveTo(0.32, 0.52 * sg, 0.94, 0.42 * sg);
        f.quadraticCurveTo(0.62, 0.06 * sg, 0.08, 0.03 * sg);
      }
      s.moveTo(0, 0);
      s.lineTo(1, 0);
      lw = 0.05;
    }
  }
  return { w, f, s, lw };
}
// Lays cells along y = yFn(a). Each cell is sheared (not rotated) so the run hugs a curved sheer without gaps.
function runFrieze(cell, bh, yFn, a0, a1, o, inkF, inkS, minW = 0) {
  const cw = Math.max(cell.w * bh, minW),
    n = Math.max(1, Math.round((a1 - a0) / cw)),
    w = (a1 - a0) / n,
    F = mk(),
    S = mk();
  for (let i = 0; i < n; i++) {
    const a = a0 + i * w,
      y = yFn(a),
      m = M6(w, yFn(a + w) - y, 0, bh, a, y);
    F.addPath(cell.f, m);
    S.addPath(cell.s, m);
  }
  o.fill(inkF, F);
  o.stroke(inkS, S, cell.lw * bh);
}

/* ------------------------------------------------------------------------------------------------------------------
 * EMBLEM GRAMMAR. A medallion of unit radius: backing, an n-fold petal ring, rings and a maritime motif.
 * ---------------------------------------------------------------------------------------------------------------- */
function motifOps(kind, r, ink) {
  const o = new Ops(),
    f = mk(),
    s = mk();
  let lw = 0.07;
  switch (kind) {
    case "fish":
      f.addPath(fishUnit(r.range(0.16, 0.3), r.range(0.16, 0.3), 1), M6(0.8, 0.12, -0.12, 0.8, 0, 0));
      break;
    case "anchor":
      s.moveTo(0, 0.3);
      s.lineTo(0, -0.34);
      circle(s, 0, 0.36, 0.065);
      s.moveTo(-0.17, 0.2);
      s.lineTo(0.17, 0.2);
      s.moveTo(-0.3, -0.08);
      s.quadraticCurveTo(-0.26, -0.38, 0, -0.36);
      s.quadraticCurveTo(0.26, -0.38, 0.3, -0.08);
      for (const g of [-1, 1]) {
        f.moveTo(g * 0.39, -0.13);
        f.lineTo(g * 0.28, 0.02);
        f.lineTo(g * 0.21, -0.16);
        f.closePath();
      }
      break;
    case "trident":
      s.moveTo(0, -0.4);
      s.lineTo(0, 0.34);
      s.moveTo(-0.24, 0.28);
      s.quadraticCurveTo(-0.24, 0.0, 0, 0.0);
      s.quadraticCurveTo(0.24, 0.0, 0.24, 0.28);
      for (const g of [-0.24, 0, 0.24]) {
        const y = g ? 0.28 : 0.34;
        f.moveTo(g - 0.07, y);
        f.lineTo(g, y + 0.13);
        f.lineTo(g + 0.07, y);
        f.closePath();
      }
      break;
    case "wheel": {
      const n = r.pick([6, 8, 8, 10]);
      circle(s, 0, 0, 0.27);
      circle(s, 0, 0, 0.09);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        s.moveTo(Math.cos(a) * 0.09, Math.sin(a) * 0.09);
        s.lineTo(Math.cos(a) * 0.41, Math.sin(a) * 0.41);
      }
      lw = 0.05;
      break;
    }
    case "hook":
      s.moveTo(0.1, 0.34);
      s.lineTo(0.1, -0.1);
      s.bezierCurveTo(0.1, -0.44, -0.3, -0.44, -0.3, -0.1);
      s.lineTo(-0.3, 0.04);
      s.moveTo(-0.3, 0.04);
      s.lineTo(-0.19, -0.08);
      circle(s, 0.1, 0.39, 0.05);
      lw = 0.075;
      break;
    case "shell": {
      const n = r.int(5, 9);
      for (let i = 0; i <= n; i++) {
        const a = lerp(0.5, Math.PI - 0.5, i / n);
        s.moveTo(0, -0.3);
        s.lineTo(Math.cos(a) * 0.4, -0.3 + Math.sin(a) * 0.66);
      }
      s.moveTo(Math.cos(0.5) * 0.4, -0.3 + Math.sin(0.5) * 0.66);
      s.arc(0, -0.3, 0.66, 0.5, Math.PI - 0.5);
      f.rect(-0.12, -0.38, 0.24, 0.08);
      lw = 0.04;
      break;
    }
    case "crown":
