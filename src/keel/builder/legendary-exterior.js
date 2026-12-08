import * as THREE from "three";
import { TAU, V, clamp, lerp } from "../util.js";
import { VesselBuilder } from "../vessel-builder.js";
import { PROP_RECTS, paintLegendaryProps, paintLegendarySail } from "../legendary/paint.js";

/**
 * LEGENDARY DRESS
 *
 * A legendary vessel is assembled by the very same shipwright as the studio fleet (hull, house, gear and layout engine),
 * so it is always a sound fishing boat or ship. This module only adds what makes it legendary, and every piece is
 * measured from the hull that is actually there:
 *   - a rope-bead of leaf along the sheer,
 *   - a figurehead grown from one of ten grammars with seeded proportions,
 *   - lanterns on the quarters,
 *   - lacquer cargo: fish chests, gilt-wire pots and inlaid hatch covers painted by the livery engine.
 */
Object.assign(VesselBuilder.prototype, {
  // Textured lacquer for cargo: one material, four panels, tinted per item through vertex colour.
  legendProps() {
    const m = this.m;
    if (!m.legProp) {
      const { map, ormMap } = paintLegendaryProps(m, this.dna);
      m.matLegProp = m.std("Legendary lacquer cargo", "#ffffff", {
        map,
        roughnessMap: ormMap,
        metalnessMap: ormMap,
        roughness: 1,
        metalness: 1,
        vertexColors: true,
        envMapIntensity: 1.35,
      });
      m.legProp = {};
      for (const [k, rect] of Object.entries(PROP_RECTS)) m.legProp[k] = { material: m.matLegProp, color: "#ffffff", rect };
      m.legTints = ["#ffffff", "#fff1e0", "#eaf2ff", "#f4ffe9", "#ffe9ee"];
    }
    return m.legProp;
  },
  legendTint(kind, r) {
    const LP = this.legendProps();
    return { ...LP[kind], color: r ? r.pick(this.m.legTints) : "#ffffff" };
  },
  legendSail() {
    const { map, ormMap } = paintLegendarySail(this.m, this.dna);
    return this.m.ensureLegendarySail(map, ormMap);
  },
  // A lacquer fish chest standing on y: painted body, leaf lid with an inlaid top, four feet.
  legendChest(x, y, z, w, hgt, l, parent = this.root, kind = "chest", yaw = 0, tint = null) {
    const p = this.p,
      m = this.m,
      LP = this.legendProps(),
      g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = yaw;
    parent.add(g);
    p.box(w, hgt * 0.78, l, 0, hgt * 0.45, 0, tint ? { ...LP[kind], color: tint } : LP[kind], g);
    p.box(w * 1.04, hgt * 0.1, l * 1.04, 0, hgt * 0.89, 0, m.goldLeaf, g);
    p.box(w * 0.9, hgt * 0.06, l * 0.9, 0, hgt * 0.965, 0, LP.hatch, g);
    for (const a of [-1, 1]) for (const b of [-1, 1]) p.box(w * 0.14, hgt * 0.07, l * 0.14, a * w * 0.42, hgt * 0.035, b * l * 0.42, m.goldLeaf, g);
    return g;
  },
  // Four lantern builds; the commission wears one of them everywhere.
  legendLantern(x, y, z, s, parent = this.root) {
    const p = this.p,
      m = this.m,
      k = this.dna.legend.lantern,
      gold = m.goldLeaf,
      glow = m.accentGlow;
    p.cylinder(s * 0.3, s * 0.2, s * 0.12, x, y + s * 0.06, z, gold, parent, null, 8);
    if (k === 0) {
      p.cylinder(s * 0.34, s * 0.27, s * 0.5, x, y + s * 0.37, z, glow, parent, null, 6);
      p.cylinder(s * 0.06, s * 0.44, s * 0.26, x, y + s * 0.75, z, gold, parent, null, 6);
    } else if (k === 1) {
      p.sphere(s * 0.32, s * 0.34, s * 0.32, x, y + s * 0.44, z, glow, parent);
      for (const a of [0, Math.PI / 2]) p.torus(s * 0.33, s * 0.022, x, y + s * 0.44, z, gold, parent, [0, a, 0], TAU, 4, 12);
      p.cylinder(s * 0.05, s * 0.2, s * 0.16, x, y + s * 0.84, z, gold, parent, null, 8);
    } else if (k === 2) {
      p.cylinder(s * 0.2, s * 0.3, s * 0.62, x, y + s * 0.43, z, glow, parent, null, 4);
      p.cylinder(s * 0.36, s * 0.22, s * 0.08, x, y + s * 0.78, z, gold, parent, null, 4);
      p.cylinder(0.001, s * 0.3, s * 0.2, x, y + s * 0.92, z, gold, parent, null, 4);
    } else {
      p.cylinder(s * 0.26, s * 0.26, s * 0.42, x, y + s * 0.33, z, glow, parent, null, 8);
      p.sphere(s * 0.31, s * 0.2, s * 0.31, x, y + s * 0.62, z, gold, parent);
      p.torus(s * 0.27, s * 0.02, x, y + s * 0.33, z, gold, parent, [Math.PI / 2, 0, 0], TAU, 4, 12);
    }
    p.sphere(s * 0.07, s * 0.09, s * 0.07, x, y + s * 1.03, z, gold, parent);
  },
  // A continuous bead of leaf along the outside of the cap rail, both sides, stem to stern.
  legendSheerBead() {
    const p = this.p,
      h = this.hull,
      beadR = clamp(h.th * 0.2, 0.012, 0.13),
      steps = this.dna.tier === 0 ? 18 : 28;
    for (const side of [-1, 1]) {
      const pts = [];
      for (let i = 0; i <= steps; i++) pts.push(h.railPoint(i / steps, side, -h.guard * 0.42, beadR * 0.55));
      p.pipe(pts, beadR, this.m.goldLeaf, this.root, false, steps, 4);
    }
  },
  // Lanterns on short posts at the quarters (or on the sternpost of a double-ender), and at the bow shoulders of ships.
  legendLanterns() {
    const d = this.dna,
      p = this.p,
      h = this.hull,
      s = clamp(d.L * 0.024, 0.15, 2.3),
      post = (P, ht) => {
        p.rod(P, V(P.x, P.y + ht, P.z), s * 0.065, this.m.goldLeaf, this.root, 6);
        this.legendLantern(P.x, P.y + ht, P.z, s);
      };
    if (h.hasTransom) for (const side of [-1, 1]) post(h.railPoint(0.012, side, h.th * 0.5), s * (d.tier === 0 ? 1.1 : 1.5));
    else post(h.railPoint(0.004, 1, 1e3), s * 1.6);
    if (d.tier >= 2) for (const side of [-1, 1]) post(h.railPoint(0.93, side, h.th * 0.5), s * 1.1);
    this.equipment.add(["Hexagonal", "Globe-and-cage", "Tapered pagoda", "Domed"][d.legend.lantern] + " leaf lanterns on the quarters");
  },
  // The figurehead: one of ten grammars, every proportion drawn from the seed, socketed on the stem head.
  legendFigurehead() {
    const d = this.dna,
      p = this.p,
      m = this.m,
      h = this.hull,
      r = d.stream("leg-figure"),
      R = (a, b) => r.range(a, b),
      tip = h.railPoint(1, 1, 1e3),
      s = clamp(d.L * 0.03, 0.15, 4.2) * R(0.85, 1.2),
      g = new THREE.Group(),
      gold = m.goldLeaf,
      jewel = m.accentGlow,
      lac = m.accent,
      kind = d.legend.figure;
    g.name = "Gilded figurehead";
    g.position.set(0, tip.y - s * 0.04, tip.z);
    g.rotation.x = R(0.18, 0.5);
    this.root.add(g);
    const spine = (pts, r0, r1, mat = gold) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const ra = lerp(r0, r1, i / Math.max(1, pts.length - 2));
        p.rod(pts[i], pts[i + 1], ra, mat, g, 6);
        p.sphere(ra, ra, ra, ...pts[i + 1], mat, g);
      }
    };
    const cone = (x, y, z, rad, len, rot = null, mat = gold) => p.cylinder(0.001, rad, len, x, y, z, mat, g, rot, 6);
    p.cylinder(s * 0.15, s * 0.2, s * 0.14, 0, s * 0.03, 0, gold, g, null, 8);
    p.torus(s * 0.17, s * 0.03, 0, s * 0.11, 0, lac, g, [Math.PI / 2, 0, 0], TAU, 5, 10);
    let label = "";
    if (kind === "marlin") {
      const bl = s * R(0.9, 1.35),
        y0 = s * R(0.45, 0.65);
      p.rod([0, 0, 0], [0, y0, 0], s * 0.05, gold, g, 6);
      p.sphere(s * R(0.11, 0.16), bl * 0.5, s * R(0.17, 0.24), 0, y0 + bl * 0.45, 0, gold, g);
      p.rod([0, y0 + bl * 0.88, 0], [0, y0 + bl * R(1.4, 1.7), 0], s * 0.024, gold, g, 6);
      for (const e of [-1, 1]) p.rod([0, y0 + bl * 0.06, 0], [0, y0 - s * 0.12, e * s * R(0.2, 0.32)], s * 0.035, gold, g, 6);
      p.box(s * 0.025, bl * R(0.4, 0.6), s * R(0.2, 0.34), 0, y0 + bl * 0.55, -s * 0.24, lac, g);
      for (const e of [-1, 1]) p.sphere(s * 0.03, s * 0.03, s * 0.03, e * s * 0.1, y0 + bl * 0.74, s * 0.08, jewel, g);
      label = "leaping marlin";
    } else if (kind === "serpent" || kind === "seahorse") {
      const n = 8,
        ht = s * R(1.4, 1.9),
        sw = s * R(0.22, 0.4),
        fq = kind === "serpent" ? R(1.2, 1.7) : R(0.8, 1.05),
        pts = [];
      for (let i = 0; i <= n; i++) pts.push([0, (ht * i) / n, sw * Math.sin((i / n) * Math.PI * fq)]);
      spine(pts, s * 0.15, s * 0.085);
      const top = pts[n];
      p.sphere(s * 0.13, s * 0.13, s * R(0.22, 0.3), top[0], top[1] + s * 0.05, top[2] + s * 0.14, gold, g);
      if (kind === "serpent") {
        for (const e of [-1, 1]) {
          p.rod([e * s * 0.07, top[1] + s * 0.12, top[2]], [e * s * R(0.12, 0.22), top[1] + s * R(0.32, 0.5), top[2] - s * 0.22], s * 0.025, gold, g, 5);
          p.sphere(s * 0.035, s * 0.035, s * 0.035, e * s * 0.1, top[1] + s * 0.09, top[2] + s * 0.26, jewel, g);
        }
        p.rod([0, top[1] - s * 0.02, top[2] + s * 0.2], [0, top[1] - s * 0.1, top[2] + s * 0.46], s * 0.04, lac, g, 5);
        label = "sea-serpent";
      } else {
        p.rod([0, top[1] + s * 0.02, top[2] + s * 0.3], [0, top[1] - s * 0.12, top[2] + s * R(0.5, 0.65)], s * 0.045, gold, g, 6);
        for (let i = 2; i < n; i += 2) cone(0, pts[i][1], pts[i][2] - s * 0.2, s * 0.06, s * 0.2, [-Math.PI / 2, 0, 0], lac);
        p.torus(s * 0.16, s * 0.05, 0, s * 0.2, -s * 0.2, gold, g, [0, Math.PI / 2, 0], Math.PI * 1.5, 5, 10);
        for (const e of [-1, 1]) p.sphere(s * 0.03, s * 0.03, s * 0.03, e * s * 0.11, top[1] + s * 0.09, top[2] + s * 0.2, jewel, g);
        label = "sea-horse";
      }
    } else if (kind === "trident") {
      const ht = s * R(1.3, 1.7),
        w = s * R(0.24, 0.36),
        c = R(0.45, 0.75);
      p.rod([0, 0, 0], [0, ht, 0], s * 0.045, gold, g, 6);
      p.rod([-w, ht, 0], [w, ht, 0], s * 0.04, gold, g, 6);
      for (const e of [-1, 0, 1]) {
        const top = ht + s * (e ? c * 0.72 : c);
        p.rod([e * w, ht, 0], [e * w, top, 0], s * 0.035, gold, g, 6);
        cone(e * w, top + s * 0.1, 0, s * 0.075, s * 0.22);
      }
      p.sphere(s * 0.08, s * 0.08, s * 0.08, 0, ht, 0, jewel, g);
      label = "trident";
    } else if (kind === "sun") {
      const n = r.int(8, 16),
        cy = s * R(0.95, 1.2),
        rad = s * R(0.3, 0.42);
      p.rod([0, 0, 0], [0, cy - rad, 0], s * 0.05, gold, g, 6);
      p.cylinder(rad, rad, s * 0.07, 0, cy, 0, gold, g, [Math.PI / 2, 0, 0], 12);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU,
          len = rad * (i % 2 ? R(1.35, 1.6) : R(1.7, 2.1));
        p.rod([Math.cos(a) * rad, cy + Math.sin(a) * rad, 0], [Math.cos(a) * len, cy + Math.sin(a) * len, 0], s * (i % 2 ? 0.022 : 0.032), gold, g, 5);
      }
      p.sphere(rad * 0.45, rad * 0.45, s * 0.09, 0, cy, 0, jewel, g);
      label = "radiant sun-disc";
    } else if (kind === "hook") {
      const ht = s * R(1.3, 1.6),
        w = s * R(0.38, 0.56);
      p.pipe(
        [
          [0, 0, 0],
          [0, ht, 0],
          [0, ht + w * 0.45, w * 0.3],
          [0, ht + w * 0.4, w * 0.82],
          [0, ht - w * 0.1, w],
          [0, ht - w * 0.7, w * 0.92],
        ],
        s * 0.06,
        gold,
        g,
        false,
        18,
        6,
      );
      p.rod([0, ht - w * 0.7, w * 0.92], [0, ht - w * 0.35, w * 0.68], s * 0.04, gold, g, 5);
      p.torus(s * 0.12, s * 0.035, 0, ht * 0.5, -s * 0.1, lac, g, [0, Math.PI / 2, 0], TAU, 5, 10);
      p.sphere(s * 0.07, s * 0.07, s * 0.07, 0, ht + w * 0.45, w * 0.3, jewel, g);
      label = "great hook";
    } else if (kind === "tentacle") {
      const n = 13,
        R0 = s * R(0.6, 0.85),
        turn = R(1.2, 1.6),
        pts = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n,
          th = lerp(-Math.PI / 2, Math.PI * turn, t),
          rr = lerp(R0, R0 * 0.14, t);
        pts.push([0, R0 + Math.sin(th) * rr, Math.cos(th) * rr]);
      }
      spine(pts, s * 0.16, s * 0.04);
      for (let i = 2; i < n; i += 2) p.sphere(s * 0.04, s * 0.04, s * 0.04, 0, pts[i][1] - s * 0.02, pts[i][2] + s * 0.11 * (1 - i / n), jewel, g);
      label = "kraken arm";
    } else if (kind === "crown") {
      const n = r.int(5, 9),
        y0 = s * R(0.45, 0.65),
        rad = s * R(0.28, 0.38),
        sp = s * R(0.3, 0.5);
      p.rod([0, 0, 0], [0, y0, 0], s * 0.06, gold, g, 6);
      p.torus(rad, s * 0.05, 0, y0, 0, gold, g, [Math.PI / 2, 0, 0], TAU, 6, 14);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU,
          x = Math.cos(a),
          z = Math.sin(a);
        p.rod([x * rad, y0, z * rad], [x * rad * 1.2, y0 + sp, z * rad * 1.2], s * 0.03, gold, g, 5);
        p.sphere(s * 0.05, s * 0.05, s * 0.05, x * rad * 1.2, y0 + sp, z * rad * 1.2, i % 2 ? jewel : lac, g);
        p.rod([x * rad, y0, z * rad], [0, y0, 0], s * 0.018, gold, g, 4);
      }
      p.sphere(s * 0.13, s * 0.13, s * 0.13, 0, y0 + sp * 0.5, 0, jewel, g);
      label = "sea-king's crown";
    } else if (kind === "gull") {
      const y0 = s * R(0.6, 0.8),
        span = s * R(0.8, 1.15),
        lift = s * R(0.2, 0.42);
      p.rod([0, 0, 0], [0, y0, 0], s * 0.045, gold, g, 6);
      p.sphere(s * 0.1, s * 0.1, s * 0.3, 0, y0 + s * 0.06, 0, gold, g);
      p.sphere(s * 0.075, s * 0.075, s * 0.09, 0, y0 + s * 0.13, s * 0.3, gold, g);
      cone(0, y0 + s * 0.12, s * 0.44, s * 0.03, s * 0.14, [Math.PI / 2, 0, 0], lac);
      for (const e of [-1, 1]) {
        spine(
          [
            [0, y0 + s * 0.08, 0],
            [e * span * 0.5, y0 + lift, -s * 0.05],
            [e * span, y0 + lift * 0.5, -s * 0.22],
          ],
          s * 0.05,
          s * 0.022,
        );
        p.box(span * 0.5, s * 0.015, s * 0.2, e * span * 0.3, y0 + lift * 0.52, -s * 0.12, gold, g, [0, 0, (e * Math.atan2(lift, span * 0.5)) / 1]);
      }
      label = "soaring gull";
    } else {
      const n = r.int(7, 12),
        rad = s * R(0.65, 0.9),
        y0 = s * 0.32,
        arc = [];
      for (let i = 0; i <= n; i++) {
        const a = lerp(0.35, Math.PI - 0.35, i / n),
          q = [Math.cos(a) * rad, y0 + Math.sin(a) * rad, 0];
        arc.push(q);
        p.rod([0, y0, 0], q, s * 0.028, gold, g, 5);
      }
      p.pipe(arc, s * 0.04, gold, g, false, n * 2, 5);
      p.rod([0, 0, 0], [0, y0, 0], s * 0.06, gold, g, 6);
      p.sphere(s * 0.11, s * 0.11, s * 0.11, 0, y0 + rad * 0.3, s * 0.06, jewel, g);
      label = "pearl-bearing scallop";
    }
    this.equipment.add("Leaf-gilt " + label + " figurehead");
  },
  // The dory tier: a lacquer fish chest set on the sole in the widest clear bay between the thwarts.
  legendDoryDress() {
    const d = this.dna,
      h = this.hull,
      sole = h.mainDeckY,
      half = (z, y) => h.innerHalf(h.stationAt(z, y), y),
      seats = this.skiffSeats(),
      bl = d.L * 0.06,
      occ = seats.zs.map((z) => [z - bl * 0.5 - 0.03, z + bl * 0.5 + 0.03]);
    occ.push([-d.L, -d.L * 0.415 + d.L * 0.0425 + 0.03], [d.L * 0.39 - d.L * 0.035 - 0.03, d.L]);
    // Twin leaf stringing lines let into every thwart.
    for (const z of seats.zs) {
      const ty = this.seatTop(z),
        w = 2 * Math.max(0, Math.min(half(z, ty), half(z - bl * 0.5, ty), half(z + bl * 0.5, ty), half(z, ty - 0.03)) - 0.004);
      if (w < 0.2) continue;
      for (const e of [-1, 1]) this.p.box(w * 0.94, 0.005, bl * 0.07, 0, ty + 0.0185, z + e * bl * 0.36, this.m.goldLeaf, this.root);
    }
    occ.push([seats.eyeZ - bl * 0.5 - 0.03, seats.eyeZ + bl * 0.5 + 0.03]);
    if (d.sail) {
      const mz = (d.sail.mastT - 0.5) * d.L;
      occ.push([mz - 0.14, mz + 0.14]);
    }
    occ.push([d.L * 0.3 - 0.24, d.L * 0.3 + 0.24]);
    occ.sort((a, b) => a[0] - b[0]);
    let best = null,
      end = occ[0][1];
    for (const [a, b] of occ) {
      if (a - end > (best ? best[1] - best[0] : 0)) best = [end, a];
      end = Math.max(end, b);
    }
    if (!best) return;
    const l = Math.min(best[1] - best[0] - 0.06, d.L * 0.11, 0.72);
    if (l < 0.2) return;
    const z = (best[0] + best[1]) * 0.5,
      hgt = Math.min(0.3, l * 0.7, Math.max(0.12, this.seatTop(z) - sole - 0.03)),
      w = Math.min(2 * Math.min(half(z, sole + 0.02), half(z - l * 0.5, sole + 0.02), half(z + l * 0.5, sole + 0.02), half(z, sole + hgt)) - 0.07, l * 1.5, 0.78);
    if (w < 0.2) return;
    this.legendChest(0, sole, z, w, hgt, l);
    this.equipment.add("Lacquer fish chest with a leaf lid");
  },
  legendaryAdorn() {
    const d = this.dna;
    this.legendSheerBead();
    if (!d.gear.has("pulpit")) this.legendFigurehead();
    this.legendLanterns();
    if (d.tier === 0) this.legendDoryDress();
    this.equipment.add(`${d.legendPatternInfo.name} livery in ${d.palette.name}`);
    this.equipment.add("Leaf rope-bead along the sheer");
  },
});
