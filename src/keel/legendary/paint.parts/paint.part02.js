      f.moveTo(-0.34, -0.2);
      f.lineTo(-0.4, 0.2);
      f.lineTo(-0.2, 0.02);
      f.lineTo(0, 0.34);
      f.lineTo(0.2, 0.02);
      f.lineTo(0.4, 0.2);
      f.lineTo(0.34, -0.2);
      f.closePath();
      f.rect(-0.34, -0.32, 0.68, 0.08);
      for (const [x, y] of [[-0.4, 0.25], [0, 0.4], [0.4, 0.25]]) circle(f, x, y, 0.045);
      break;
    default: {
      const n = r.pick([4, 8, 8, 6]),
        k = r.range(0.22, 0.4);
      for (let q = 0; q < 2 * n; q++) {
        const rr = q % 2 ? 0.42 * k : 0.42,
          a = Math.PI / 2 + (q * Math.PI) / n;
        q ? f.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : f.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      f.closePath();
      circle(s, 0, 0, 0.3);
      lw = 0.025;
    }
  }
  o.fill(ink.leaf, f);
  o.stroke(ink.leaf, s, lw);
  return o;
}
function emblemOps(kind, r, ink, backing = true) {
  const o = new Ops(),
    R = (a, b) => r.range(a, b),
    n = r.int(6, 18),
    style = r.int(0, 3),
    k = R(0.5, 0.8),
    r0 = R(0.62, 0.7),
    pet = mk(),
    P = (a, q) => [Math.cos(a) * q, Math.sin(a) * q],
    b = TAU / n;
  if (backing) {
    const back = mk();
    circle(back, 0, 0, 1.12);
    o.fill(ink.deep, back);
  }
  for (let i = 0; i < n; i++) {
    const a = i * b;
    if (style === 0) {
      pet.moveTo(...P(a - b * 0.3, r0));
      pet.lineTo(...P(a, 1));
      pet.lineTo(...P(a + b * 0.3, r0));
      pet.closePath();
    } else if (style === 1) {
      pet.moveTo(...P(a - b * 0.46, r0));
      pet.quadraticCurveTo(...P(a - b * k * 0.5, 1.04), ...P(a, 1));
      pet.quadraticCurveTo(...P(a + b * k * 0.5, 1.04), ...P(a + b * 0.46, r0));
      pet.closePath();
    } else if (style === 2) {
      const [x, y] = P(a, (r0 + 1) * 0.5);
      circle(pet, x, y, Math.min(0.13, ((Math.PI * 0.84) / n) * 0.62));
    } else {
      const [x, y] = P(a, r0 + 0.02),
        q = Math.min(0.3, b * r0 * 0.5);
      pet.moveTo(x + Math.cos(a - Math.PI / 2) * q, y + Math.sin(a - Math.PI / 2) * q);
      pet.arc(x, y, q, a - Math.PI / 2, a + Math.PI / 2);
    }
  }
  if (style === 3) o.stroke(ink.leaf, pet, 0.035);
  else o.fill(ink.leaf, pet);
  const rings = mk(),
    disc = mk();
  circle(rings, 0, 0, r0 - 0.035);
  circle(rings, 0, 0, 1.07);
  if (r.next() < 0.5) circle(rings, 0, 0, r0 - 0.1);
  circle(disc, 0, 0, r0 - 0.035);
  o.fill(r.next() < 0.5 ? ink.accent : ink.tone2, disc);
  o.stroke(ink.leaf, rings, 0.032);
  for (const op of motifOps(kind, r, ink).placed(M6(1.2, 0, 0, 1.2, 0, 0), 1.2).list) o.list.push(op);
  return o;
}

const makeCanvas = (w, h) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")];
};
const fieldEnv = (r, U, L, y0, y1, ink, minLw, top = () => y1, base = y0) => ({
  r,
  R: (a, b) => r.range(a, b),
  U,
  L,
  y0,
  y1,
  top,
  base,
  ink,
  lw: (k) => Math.max(k * U, minLw),
});
const fieldInk = (I, mode) => ({ ...INK_MODES[mode](I), deep: I.deep, pearl: I.pearl, white: { c: "#ffffff", o: null } });

/** The hull: 4096 x 1024 colour and 2048 x 512 packed roughness/metalness, composed from the legend genes. */
export function paintLegendaryHull(M, d, h) {
  const { W, H, side: SW, transom: TW, pad } = PAINT;
  const [cv, x] = makeCanvas(W * SS, H * SS),
    [ocv, ox] = makeCanvas(W, H);
  const P = d.palette,
    G = d.legend,
    lv = d.livery,
    r = d.stream("leg-paint"),
    R = (a, b) => r.range(a, b);
  const L = h.L,
    kyP = H / (h.yMax - h.yMin),
    kxP = (SW - 2 * pad) / L,
    Yp = (y) => (h.yMax - y) * kyP,
    Xp = (a, s) => (s < 0 ? pad + a * kxP : SW + pad + (L - a) * kxP),
    wl = h.waterBand,
    sheer = (a) => h.sheerAt(clamp(a / L, 0, 1));
  let sheerMax = -1e9,
    sheerMin = 1e9;
  for (let i = 0; i <= 40; i++) {
    const s = h.sheerAt(i / 40);
    sheerMax = Math.max(sheerMax, s);
    sheerMin = Math.min(sheerMin, s);
  }
  const Ht = Math.max(0.05, sheerMin - wl);
  const I = makeInks(P);
  const minLw = 1.5 / (kxP * SS);

  // Paint-space helpers (pixels of the 2048 x 512 layout) for flat bands and lettering.
  const flat = (fn) => {
    for (const [c, k, isO] of [[x, SS, false], [ox, 1, true]]) {
      c.save();
      c.setTransform(k, 0, 0, k, 0, 0);
      fn(c, isO);
      c.restore();
    }
  };
  const sideT = (s) => {
    const sx = s < 0 ? kxP : -kxP,
      x0 = s < 0 ? pad : SW + pad + L * kxP;
    return [
      { ctx: x, orm: false, tf: [SS * sx, 0, 0, -SS * kyP, SS * x0, SS * h.yMax * kyP] },
      { ctx: ox, orm: true, tf: [sx, 0, 0, -kyP, x0, h.yMax * kyP] },
    ];
  };
  const sides = [...sideT(-1), ...sideT(1)];
  const curve = (fn, n = 72) => {
    const p = mk();
    for (let i = 0; i <= n; i++) {
      const a = lerp(-0.012, 1.012, i / n) * L;
      i ? p.lineTo(a, fn(a)) : p.moveTo(a, fn(a));
    }
    return p;
  };
  const band = (topFn, botFn, n = 72) => {
    const p = mk();
    for (let i = 0; i <= n; i++) {
      const a = lerp(-0.012, 1.012, i / n) * L;
      p.lineTo(a, topFn(a));
    }
    for (let i = n; i >= 0; i--) {
      const a = lerp(-0.012, 1.012, i / n) * L;
      p.lineTo(a, botFn(a));
    }
    p.closePath();
    return p;
  };

  // 1. GROUND: how the lacquer is laid.
  const groundTop = Yp(sheerMax),
    groundBot = Yp(wl);
  flat((c, isO) => {
    if (isO) {
      c.fillStyle = I.baseO;
      c.fillRect(0, 0, W, H);
      return;
    }
    c.fillStyle = P.hull;
    c.fillRect(0, 0, W, H);
    if (["fade", "dusk", "burl"].includes(G.ground)) {
      const g = c.createLinearGradient(0, groundTop, 0, groundBot),
        flip = r.next() < 0.5;
      g.addColorStop(0, flip ? P.hull2 : P.hull);
      g.addColorStop(R(0.35, 0.65), mix(P.hull, P.hull2, 0.45));
      g.addColorStop(1, flip ? P.hull : P.hull2);
      c.fillStyle = g;
      c.fillRect(0, groundTop - 40, W, groundBot - groundTop + 40);
    }
    if (G.ground === "dusk")
      for (const s of [-1, 1]) {
        const g = c.createLinearGradient(Xp(0, s), 0, Xp(L, s), 0);
        g.addColorStop(0, css(P.hull2, 0.75));
        g.addColorStop(R(0.4, 0.7), css(P.hull2, 0));
        c.fillStyle = g;
        c.fillRect(Math.min(Xp(0, s), Xp(L, s)), 0, SW - 2 * pad, H);
      }
  });
  {
    const o = new Ops();
    if (G.ground === "strata" || G.ground === "burl") {
      const n = r.int(9, 22),
        f1 = R(2, 7) / L,
        f2 = R(5, 16) / L;
      for (let k = 0; k < n; k++) {
        const y0 = lerp(wl, sheerMax, (k + R(0, 0.8)) / n),
          th = (Ht / n) * R(0.3, 1.1),
          p1 = R(0, TAU),
          am = Ht * R(0.03, 0.11),
          fn = (a) => y0 + am * (Math.sin(a * TAU * f1 + p1) + 0.4 * Math.sin(a * TAU * f2 + p1 * 2.1));
        o.fill(k % 2 ? I.tone2 : I.tone, band((a) => fn(a) + th, fn), R(0.25, 0.6));
      }
    } else if (G.ground === "split") {
      const k0 = R(0.25, 0.5),
        k1 = R(-0.1, 0.35),
        pw = R(1, 2.4),
        fn = (a) => wl + (sheer(a) - wl) * clamp(k0 + k1 * Math.pow(a / L, pw), 0.12, 0.8);
      o.fill(I.tone2, band(fn, () => wl - 1));
      o.stroke(I.leaf, curve(fn), Math.max(Ht * 0.018, minLw));
    } else if (G.ground === "sweep") {
      const pw = R(1.2, 2.4),
        wd = R(0.1, 0.24),
        c = (a) => lerp(wl + Ht * 0.16, sheer(a) - Ht * 0.3, Math.pow(clamp(a / L, 0, 1), pw)),
        w = (a) => Ht * wd * (0.35 + 0.65 * (a / L));
      o.fill(I.tone2, band((a) => c(a) + w(a), (a) => c(a) - w(a)));
      o.stroke(I.leaf, curve((a) => c(a) + w(a)), Math.max(Ht * 0.014, minLw));
      o.stroke(I.leaf, curve((a) => c(a) - w(a)), Math.max(Ht * 0.014, minLw));
    }
    play(o, sides, band((a) => sheer(a) + Ht, () => wl));
  }

  // 2. Frieze geometry under the sheer; it also bounds the field.
  const fr = d.stream("leg-frieze"),
    bh = Math.max(Ht * fr.range(0.1, 0.17), 7 / kyP),
    gap = h.guardH * 1.15 + bh * 0.12,
    bandH = bh * fr.range(1.35, 1.7),
    fTop = (a) => sheer(a) - gap,
    fBot = (a) => sheer(a) - gap - bandH,
    lowH = G.lower === "none" || G.lower === "pin" ? Ht * 0.03 : Math.max(Ht * 0.075, 5 / kyP),
    fieldBase = wl + lowH * 1.25;

  // 3. FIELD: the all-over pattern, optionally over a second, tonal grammar.
  const U = Math.max(Ht * R(0.17, 0.4) * (d.tier === 0 ? 1.15 : 1), 24 / (kxP * SS)),
    mode = r.pick(["leaf", "leaf", "tonal", "accent", "pearl", "duo"]),
    fieldClip = band(fBot, () => fieldBase);
  if (G.second) {
    const o = new Ops(),
      r2 = d.stream("leg-field-2"),
      sub = { ...fieldInk(I, "tonal"), line: I.tone2, dot: I.tone2, line2: I.tone, pearl: I.tone2 };
    FIELDS[G.second](fieldEnv(r2, U * r2.range(1.3, 2.2), L, fieldBase, sheerMax, sub, minLw, fBot, fieldBase), o);
    for (const op of o.list) op.a *= 0.55;
    play(o, sides, fieldClip);
  }
  const field = new Ops();
  FIELDS[G.field](fieldEnv(d.stream("leg-field"), U, L, fieldBase, sheerMax, fieldInk(I, mode), minLw, fBot, fieldBase), field);
  play(field, sides, fieldClip);

  // Clinker strakes of the open boats stay readable under the pattern.
  if (lv.planked) {
    const o = new Ops();
    for (let k = 1; k < lv.planked; k++) o.stroke(I.deep, curve((a) => lerp(h.bottomAt(clamp(a / L, 0, 1)), sheer(a), k / lv.planked)), Math.max(Ht * 0.012, minLw), 0.5);
    play(o, sides);
  }

  // 4. FRIEZE and lower border.
  {
    const o = new Ops(),
      bandInk = fr.pick([I.deep, I.deep, I.accent, I.tone2, I.ground]),
      cell = friezeCell(G.frieze, fr),
      cInk = fr.next() < 0.85 ? I.leaf : I.pearl,
      rail = Math.max(bh * 0.07, minLw),
      mid = (a) => (fTop(a) + fBot(a)) * 0.5;
    o.fill(bandInk, band(fTop, fBot));
    runFrieze(cell, bh, mid, 0, L, o, cInk, cInk, 14 / (kxP * SS));
    o.stroke(I.leaf, curve(fTop), rail);
    o.stroke(I.leaf, curve(fBot), rail);
    if (fr.next() < 0.5) o.stroke(I.leaf, curve((a) => fBot(a) - bh * 0.22), rail * 0.6);
    if (G.lower !== "none") {
      const y0 = wl + lowH * 0.62;
      if (G.lower === "pin") {
        o.stroke(I.leaf, curve(() => wl + Ht * 0.035), rail * 0.8);
      } else {
        const lc = friezeCell(G.lower, d.stream("leg-lower"));
        runFrieze(lc, lowH * 0.9, () => y0, 0, L, o, I.leaf, I.leaf, 12 / (kxP * SS));
        o.stroke(I.leaf, curve(() => y0 + lowH * 0.62), rail * 0.6);
      }
    }
    // Gilded sheer strake and guard.
    o.fill(I.leaf, band((a) => sheer(a) + Ht * 2, (a) => sheer(a) - h.guardH * 1.05));
    play(o, sides);
  }

  // 5. EMBLEM at the bow quarter.
  const er = d.stream("leg-emblem"),
    // Clear of the name cartouche aft of it and of the bower anchors and hawse pipes forward of it.
    eT = d.tier >= 3 ? er.range(0.79, 0.812) : d.tier >= 1 ? er.range(0.735, 0.79) : er.range(0.78, 0.86),
    eA = eT * L,
    free = fBot(eA) - fieldBase,
    eR = clamp(free * er.range(0.32, 0.42), 0, L * 0.05),
    eY = fieldBase + free * er.range(0.46, 0.54);
  if (eR * kxP * SS > 9) play(emblemOps(G.emblem, er, I).placed(M6(eR, 0, 0, eR, eA, eY), eR), sides);

  // 6. Painted fittings: freeing ports, portholes, hawse pipes. All rimmed in leaf.
  flat((c, isO) => {
    const rim = isO ? orm(0.17, 0.97) : P.metal,
      hole = isO ? orm(0.5, 0.2) : "#0c1418";
    if (lv.scuppers) {
      const t1 = (h.focsle || 0.82) - 0.04;
      for (const s of [-1, 1])
        for (let k = 0; k < lv.scuppers; k++) {
          const t = lerp(0.1, t1, (k + 0.5) / lv.scuppers),
            w = Math.max(3, lv.scupperW * kxP),
            hh = Math.max(2, lv.scupperH * kyP),
            X = Xp(t * L, s) - w * 0.5,
            Y = Yp(h.mainDeckY + lv.scupperH * 1.3);
          c.fillStyle = rim;
          c.fillRect(X - 1, Y - 1, w + 2, hh + 2);
          c.fillStyle = hole;
          c.fillRect(X, Y, w, hh);
        }
    }
    if (lv.ports && h.focsle) {
      const rr = lv.portR;
      for (const s of [-1, 1])
        for (let k = 0; k < lv.ports; k++) {
          const t = lerp(h.focsle + 0.03, 0.92, (k + 0.5) / lv.ports);
          if (Math.abs(t - eT) * L < eR * 1.5) continue;
          const y = clamp((h.mainDeckY + h.foreDeckY) * 0.5 + rr, wl + rr * 2, fBot(t * L) - rr * 1.6),
            X = Xp(t * L, s),
            Y = Yp(y),
            rx = Math.max(1.6, rr * kxP),
            ry = rr * kyP;
          if (!isO) {
            const g = c.createRadialGradient(X, Y - ry * 0.2, ry * 0.1, X, Y, Math.max(rx, ry));
            g.addColorStop(0, css(P.glow || "#ffd990", 0.85));
            g.addColorStop(0.6, "#1d2c3a");
            g.addColorStop(1, "#0b131a");
            c.fillStyle = g;
          } else c.fillStyle = orm(0.08, 0.6);
          c.beginPath();
          c.ellipse(X, Y, rx, ry, 0, 0, TAU);
          c.fill();
          c.lineWidth = Math.max(1, ry * 0.3);
          c.strokeStyle = rim;
          c.stroke();
        }
    }
    if (lv.hawse)
      for (const s of [-1, 1]) {
        const t = 0.9,
          y = sheer(t * L) - (sheer(t * L) - wl) * 0.42,
          rr = lv.hawse;
        c.fillStyle = hole;
        c.beginPath();
        c.ellipse(Xp(t * L, s), Yp(y), Math.max(2, rr * kxP * 1.3), rr * kyP, 0, 0, TAU);
        c.fill();
        c.lineWidth = Math.max(1, rr * kyP * 0.3);
        c.strokeStyle = rim;
        c.stroke();
      }
  });

  // 7. Lettering on a lacquered cartouche.
  const serif = (c, isO, str, X, Y, hm, k, maxW, plaque) => {
    if (!str) return;
    let fs = Math.max(6, hm * kyP);
    const font = () => `600 ${fs}px "Cormorant Garamond",Georgia,serif`,
      sq = k / kyP;
    c.save();
    c.font = font();
    let wd = c.measureText(str).width * sq;
    if (wd > maxW) {
      fs *= maxW / wd;
      c.font = font();
      wd = maxW;
    }
    if (plaque) {
      const pw = wd + fs * 1.5 * sq + 8,
        ph = fs * 1.55;
      c.fillStyle = isO ? orm(0.26, 0.1) : I.deep.c;
      c.strokeStyle = isO ? orm(0.17, 0.97) : P.metal;
      c.lineWidth = Math.max(1, fs * 0.07);
      c.beginPath();
      c.roundRect ? c.roundRect(X - pw / 2, Y - ph / 2, pw, ph, ph * 0.5) : c.rect(X - pw / 2, Y - ph / 2, pw, ph);
      c.fill();
      c.stroke();
    }
    c.translate(X, Y);
    c.scale(sq, 1);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = isO ? orm(0.17, 0.97) : P.metal;
    c.fillText(str, 0, fs * 0.04);
    c.restore();
  };
  flat((c, isO) => {
    const nt = d.tier >= 3 ? 0.66 : d.tier === 0 ? clamp(lv.nameT, 0.42, 0.56) : lv.nameT,
      a = nt * L,
      free2 = fBot(a) - fieldBase,
      label = d.name.toUpperCase();
    for (const s of [-1, 1]) serif(c, isO, label, Xp(a, s), Yp(fieldBase + free2 * 0.5), Math.min(free2 * 0.3, L * 0.02), kxP, SW * 0.2, true);
  });

  // 8. Transom: its own framed panel carrying the field, the name and the port of registry.
  if (h.hasTransom) {
    const kT = (TW - 2 * pad) / (2 * h.transomHalf),
      Xc = W - TW * 0.5,
      top = sheer(0),
      aMid = L * R(0.2, 0.6),
      tt = [
        { ctx: x, orm: false, tf: [SS * kT, 0, 0, -SS * kyP, SS * (Xc - aMid * kT), SS * h.yMax * kyP] },
        { ctx: ox, orm: true, tf: [kT, 0, 0, -kyP, Xc - aMid * kT, h.yMax * kyP] },
      ],
      clip = mk();
    clip.rect(aMid - h.transomHalf * 1.2, fieldBase, h.transomHalf * 2.4, top - h.guardH - fieldBase);
    play(field, tt, clip);
    const fo = new Ops(),
      box = mk();
    box.rect(aMid - h.transomHalf * 1.2, top - h.guardH * 1.05, h.transomHalf * 2.4, Ht * 2);
    fo.fill(I.leaf, box);
    play(fo, tt);
    flat((c, isO) => {
      const free2 = top - h.guardH - fieldBase;
      serif(c, isO, d.name.toUpperCase(), Xc, Yp(fieldBase + free2 * 0.6), free2 * 0.22, kT, TW * 0.74, true);
      serif(c, isO, lv.port, Xc, Yp(fieldBase + free2 * 0.26), free2 * 0.11, kT, TW * 0.56, false);
    });
  }

  // 9. Boot-top in leaf, antifouling below, and a soft studio shade.
  flat((c, isO) => {
    const boot = r.pick(["leaf", "leaf", "accent", "pearl"]),
      bi = boot === "leaf" ? I.leaf : boot === "accent" ? I.accent : I.pearl;
    c.fillStyle = isO ? orm(0.42, 0.12) : P.bottom;
    c.fillRect(0, Yp(0), W, H - Yp(0));
    c.fillStyle = isO ? bi.o : bi.c;
    c.fillRect(0, Yp(wl), W, Yp(0) - Yp(wl));
    c.fillStyle = isO ? orm(0.17, 0.97) : P.metal;
    c.fillRect(0, Yp(wl) - 0.6, W, 1.2);
    if (!isO) {
      const g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "rgba(255,252,242,0.07)");
      g.addColorStop(0.6, "rgba(0,0,0,0)");
      g.addColorStop(1, "rgba(0,0,0,0.14)");
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
    }
  });

  const map = M.texture(cv);
  map.anisotropy = 8;
  const ormMap = M.dataTexture(ocv);
  ormMap.anisotropy = 4;
  return { map, ormMap };
}

// Square helpers for decks, sails and cargo: unit space, y up.
const squareTargets = (x, ox, S, So, qx = 0, qy = 0, q = 1) => [
  { ctx: x, orm: false, tf: [S * q, 0, 0, -S * q, S * qx, S * (qy + q)] },
  ...(ox ? [{ ctx: ox, orm: true, tf: [So * q, 0, 0, -So * q, So * qx, So * (qy + q)] }] : []),
];
const unitClip = () => {
  const p = mk();
  p.rect(0, 0, 1, 1);
  return p;
};

/** A tiling inlaid deck (512 px), tinted by the deck colour: six laying grammars with seeded proportions. */
export function paintLegendaryDeck(M, d) {
  const S = 512,
    [cv, x] = M.canvas(S, S),
    r = d.stream("leg-deck"),
    R = (a, b) => r.range(a, b),
    style = d.palette.deckStyle || "holly";
  x.fillStyle = "#ece3d2";
  x.fillRect(0, 0, S, S);
  const tone = () => (r.next() < 0.5 ? `rgba(104,70,36,${R(0.03, 0.17)})` : `rgba(255,246,224,${R(0.04, 0.2)})`),
    caulk = style === "ebony" ? "rgba(16,12,10,.9)" : "rgba(52,36,22,.62)",
    leafLine = "rgba(255,244,214,.75)";
  const grain = (x0, y0, w, hh, vertical) => {
    for (let k = 0; k < 3; k++) {
      x.strokeStyle = `rgba(84,56,28,${R(0.04, 0.12)})`;
      x.lineWidth = 1;
      x.beginPath();
      if (vertical) {
        const a = x0 + R(0.15, 0.85) * w;
        x.moveTo(a, y0);
        x.bezierCurveTo(a + 3, y0 + hh * 0.3, a - 3, y0 + hh * 0.7, a + 1, y0 + hh);
      } else {
        const a = y0 + R(0.15, 0.85) * hh;
        x.moveTo(x0, a);
        x.bezierCurveTo(x0 + w * 0.3, a + 3, x0 + w * 0.7, a - 3, x0 + w, a + 1);
      }
      x.stroke();
    }
  };
  if (style === "herringbone" || style === "chevron") {
    const n = style === "chevron" ? r.pick([4, 6]) : r.pick([8, 10, 12]),
      cw = S / n,
      m = style === "chevron" ? r.pick([8, 12, 16]) : r.pick([8, 12]),
      hh = S / m,
      slant = cw * (style === "chevron" ? R(0.7, 1.2) : R(0.4, 0.7));
    for (let i = 0; i < n; i++) {
      const dir = i % 2 ? 1 : -1;
      for (let j = -3; j < m + 3; j++) {
        const y = j * hh;
        x.fillStyle = tone();
        x.beginPath();
        x.moveTo(i * cw, y);
        x.lineTo((i + 1) * cw, y + dir * slant);
        x.lineTo((i + 1) * cw, y + hh + dir * slant);
        x.lineTo(i * cw, y + hh);
        x.closePath();
        x.fill();
        x.strokeStyle = caulk;
        x.lineWidth = 1.6;
        x.stroke();
      }
      x.fillStyle = i % 2 ? leafLine : caulk;
      x.fillRect(i * cw - 1, 0, 2, S);
    }
  } else if (style === "basket") {
    const n = r.pick([4, 4, 8]),
      c = S / n,
      k = r.pick([3, 4]);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        for (let q = 0; q < k; q++) {
          const v = (i + j) % 2 === 0,
            px = i * c + (v ? (q * c) / k : 0),
            py = j * c + (v ? 0 : (q * c) / k),
            w = v ? c / k : c,
            hh = v ? c : c / k;
          x.fillStyle = tone();
          x.fillRect(px, py, w, hh);
          grain(px, py, w, hh, v);
          x.strokeStyle = caulk;
          x.lineWidth = 1.5;
          x.strokeRect(px + 0.5, py + 0.5, w - 1, hh - 1);
        }
  } else if (style === "porcelain") {
    const n = r.pick([4, 4, 8]),
      c = S / n,
      inset = R(0.04, 0.1) * c;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        x.fillStyle = (i + j) % 2 ? `rgba(40,52,70,${R(0.05, 0.14)})` : `rgba(255,255,255,${R(0.1, 0.3)})`;
        x.fillRect(i * c, j * c, c, c);
        x.strokeStyle = "rgba(120,96,52,.55)";
        x.lineWidth = 1.5;
        x.strokeRect(i * c + inset, j * c + inset, c - 2 * inset, c - 2 * inset);
        x.fillStyle = "rgba(60,44,24,.7)";
        x.beginPath();
        x.arc(i * c, j * c, c * 0.05, 0, TAU);
        x.fill();
      }
    for (let i = 0; i <= n; i++) {
      x.fillStyle = "rgba(70,54,30,.6)";
      x.fillRect(i * c - 1, 0, 2, S);
      x.fillRect(0, i * c - 1, S, 2);
    }
  } else {
    const n = r.pick([8, 10, 12, 16]),
      w = S / n,
      king = r.next() < 0.5;
    for (let i = 0; i < n; i++) {
      x.fillStyle = tone();
      x.fillRect(i * w, 0, w, S);
      grain(i * w, 0, w, S, true);
      x.fillStyle = caulk;
      x.fillRect(i * w - (style === "ebony" ? 1.6 : 1), 0, style === "ebony" ? 3.2 : 2, S);
      if (style === "holly" || (style === "ebony" && i % 2 === 0)) {
        x.fillStyle = leafLine;
        x.fillRect(i * w + (style === "holly" ? 2.5 : 2), 0, style === "holly" ? 2 : 1.2, S);
      }
      x.fillStyle = caulk;
      x.fillRect(i * w, R(0, S), w, 1.5);
    }
    if (king) {
      x.fillStyle = "rgba(70,46,22,.18)";
      x.fillRect(0, 0, w, S);
    }
  }
  const tex = M.texture(cv, [1, 1]);
  tex.anisotropy = 4;
  return tex;
}

/** The dory tier's single working sail: seamed cloth with a border, a tonal field and a grown heraldic medallion. */
export function paintLegendarySail(M, d) {
  const S = 512,
    So = 256,
    [cv, x] = M.canvas(S, S),
    [ocv, ox] = M.canvas(So, So),
    P = d.palette,
    G = d.legend,
    r = d.stream("leg-sail"),
    R = (a, b) => r.range(a, b),
    cloth = r.next() < 0.7 ? P.sailA : P.sailB,
    second = cloth === P.sailA ? P.sailB : P.sailA,
    I = makeInks(P, cloth, mix(cloth, second, 0.55)),
    T = squareTargets(x, ox, S, So);
  I.ground.o = I.baseO = orm(0.82, 0.02);
  I.tone.o = I.tone2.o = I.deep.o = orm(0.8, 0.02);
  I.accent.o = orm(0.7, 0.04);
  I.leaf = { c: P.metal, o: orm(0.3, 0.9) };
  x.fillStyle = cloth;
  x.fillRect(0, 0, S, S);
  ox.fillStyle = I.baseO;
  ox.fillRect(0, 0, So, So);
  const o = new Ops(),
    clip = unitClip();
  // A tonal field woven into the cloth.
  const fo = new Ops(),
    sub = { ...fieldInk(I, "tonal"), line: I.tone2, dot: I.tone2, line2: I.tone };
  FIELDS[r.next() < 0.6 ? G.field : G.second || "wave"](fieldEnv(d.stream("leg-sail-field"), R(0.1, 0.18), 1, 0, 1, sub, 0.004), fo);
  for (const op of fo.list) op.a *= 0.5;
  play(fo, T, clip);
  // Panels, bands and borders.
  const panels = r.int(5, 9),
    seams = mk();
  for (let i = 1; i < panels; i++) {
    seams.moveTo(i / panels, 0);
    seams.lineTo(i / panels, 1);
  }
  o.stroke(I.deep, seams, 0.004, 0.35);
  const bandsN = r.int(0, 2),
    bw = R(0.06, 0.13);
  for (let k = 0; k < bandsN; k++) {
    const y = k ? R(0.72, 0.84) : R(0.1, 0.2),
      b = mk();
    b.rect(0, y, 1, bw);
    o.fill(I.tone2, b);
    runFrieze(friezeCell(k ? G.frieze : r.pick(["tooth", "lozenge", "scallop", "bead"]), r), bw * 0.7, () => y + bw * 0.5, 0, 1, o, I.leaf, I.leaf);
  }
  const edge = mk();
  edge.rect(0.012, 0.012, 0.976, 0.976);
  o.stroke(I.accent, edge, R(0.02, 0.045));
  o.stroke(I.leaf, edge, 0.008);
  play(o, T, clip);
  const eR = R(0.2, 0.28);
  play(emblemOps(G.emblem, d.stream("leg-sail-emblem"), { ...I, deep: I.tone2 }).placed(M6(eR, 0, 0, eR, R(0.42, 0.58), R(0.46, 0.56)), eR), T, clip);
  const map = M.texture(cv);
  map.anisotropy = 4;
  return { map, ormMap: M.dataTexture(ocv) };
}

/**
 * Cargo and deck furniture dress (512 px atlas, four panels): a lacquer fish chest, a gilt-wire pot, an inlaid tote
 * and a hatch cover. Each panel is composed from the same grammars as the hull, so the cargo matches the commission.
 */
export const PROP_RECTS = { chest: [0, 0, 256, 256], pot: [256, 0, 256, 256], tote: [0, 256, 256, 256], hatch: [256, 256, 256, 256] };
export function paintLegendaryProps(M, d) {
  const S = 512,
    So = 256,
    [cv, x] = M.canvas(S, S),
    [ocv, ox] = M.canvas(So, So),
    P = d.palette,
    G = d.legend,
    r = d.stream("leg-props"),
    R = (a, b) => r.range(a, b),
    clip = unitClip();
  const panel = (qx, qy, ground, ground2, build) => {
    const I = makeInks(P, ground, ground2),
      T = squareTargets(x, ox, S, So, qx, qy, 0.5),
      o = new Ops(),
      bg = mk();
    bg.rect(-0.05, -0.05, 1.1, 1.1);
    o.fill(I.ground, bg);
    build(o, I, T);
    play(o, T, clip);
  };
  const frame = (o, I, inset, lw, ink = I.leaf) => {
    const p = mk();
    p.rect(inset, inset, 1 - 2 * inset, 1 - 2 * inset);
    o.stroke(ink, p, lw);
  };
  const corners = (o, I, q) => {
    const p = mk();
    for (const [cx, cy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) circle(p, cx, cy, q);
    o.fill(I.leaf, p);
  };
  // Fish chest: lacquer, a tonal field, leaf brackets and the commission's medallion.
  const chestGround = r.pick([P.accent, P.hull, P.hull2, shift(P.accent, 0, 0, -0.12)]);
  panel(0, 0, chestGround, shift(chestGround, 0, 0, lum(chestGround) < 0.5 ? 0.1 : -0.1), (o, I) => {
    const sub = { ...fieldInk(I, "tonal"), line: I.tone2, dot: I.tone2, line2: I.tone };
    FIELDS[G.field === "strake" || G.field === "wave" ? "scale" : G.field](fieldEnv(d.stream("leg-chest-field"), R(0.14, 0.22), 1, 0, 1, sub, 0.006), o);
    frame(o, I, 0.035, 0.05);
    frame(o, I, 0.1, 0.012);
    corners(o, I, R(0.13, 0.2));
    const eR = R(0.2, 0.27);
    for (const op of emblemOps(G.emblem, d.stream("leg-chest-emblem"), I).placed(M6(eR, 0, 0, eR, 0.5, 0.5), eR).list) o.list.push(op);
  });
  // Pot: gilt wire over a dark well, lacquered frame, a ringed entrance.
  panel(0.5, 0, shift(P.trim, 0, 0, -0.02), P.hull2, (o, I) => {
    const wire = { ...fieldInk(I, "leaf"), fillA: I.ground };
    FIELDS.net(fieldEnv(d.stream("leg-pot-net"), R(0.16, 0.24), 1, 0, 1, wire, 0.012), o);
    frame(o, I, 0.045, 0.09, r.next() < 0.6 ? I.accent : I.tone2);
    frame(o, I, 0.012, 0.024);
    frame(o, I, 0.095, 0.014);
    const ring = mk(),
      hole = mk();
    circle(ring, 0.5, 0.5, R(0.15, 0.2));
    circle(hole, 0.5, 0.5, 0.13);
    o.fill(I.deep, hole);
    o.stroke(I.leaf, ring, 0.035);
  });
  // Tote: pale body, a frieze belt in the hull colour, leaf rims.
  panel(0, 0.5, r.pick([P.body, P.body, mix(P.body, P.metal, 0.25), P.hull2]), P.hull, (o, I) => {
    const bw = R(0.2, 0.3),
      belt = mk(),
      y = R(0.36, 0.5);
    belt.rect(0, y, 1, bw);
    const beltInk = { c: P.hull, o: orm(0.18, 0.3) };
    o.fill(beltInk, belt);
    runFrieze(friezeCell(G.frieze, d.stream("leg-tote-frieze")), bw * 0.68, () => y + bw * 0.5, 0, 1, o, I.leaf, I.leaf);
    const rails = mk();
    for (const yy of [y, y + bw]) {
      rails.moveTo(0, yy);
      rails.lineTo(1, yy);
    }
    o.stroke(I.leaf, rails, 0.018);
    frame(o, I, 0.02, 0.04);
  });
  // Hatch: a rosette inlay with leaf studs.
  panel(0.5, 0.5, P.hull2, P.hull, (o, I) => {
    FIELDS[r.pick(["star", "knot", "scale", "ray"])](fieldEnv(d.stream("leg-hatch-field"), R(0.2, 0.3), 1, 0, 1, fieldInk(I, "leaf"), 0.01), o);
    frame(o, I, 0.04, 0.07);
    const studs = mk(),
      n = r.int(5, 9);
    for (let i = 0; i <= n; i++)
      for (const [a, b] of [[i / n, 0.04], [i / n, 0.96], [0.04, i / n], [0.96, i / n]]) circle(studs, clamp(a, 0.04, 0.96), clamp(b, 0.04, 0.96), 0.016);
    o.fill(I.deep, studs);
  });
  const map = M.texture(cv);
  map.anisotropy = 4;
  return { map, ormMap: M.dataTexture(ocv) };
}
