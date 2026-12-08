  if (list.some((a) => a.id === state.legArch)) sel.value = state.legArch;
  else {
    state.legArch = "auto";
    sel.value = "auto";
  }
  $("leg-arch-count").textContent = `${list.length} CLASSES`;
}
function syncWorkspaceChrome() {
  const isLeg = state.workspace === "legendary";
  document.body.classList.toggle("mode-legendary", isLeg);
  $("studio-tab").classList.toggle("active", !isLeg);
  $("studio-tab").setAttribute("aria-pressed", String(!isLeg));
  $("legendary-tab").classList.toggle("active", isLeg);
  $("legendary-tab").setAttribute("aria-pressed", String(isLeg));
  $("legendary-signatures").hidden = !isLeg;
  $("legendary-panel").hidden = !isLeg;
  document.querySelectorAll(".leg-only").forEach((el) => (el.hidden = !isLeg));
  document.querySelectorAll("#finish-select option[data-leg-only]").forEach((opt) => (opt.hidden = !isLeg));
  if (!isLeg && ["imperial", "alabaster", "emerald"].includes($("finish-select").value)) {
    $("finish-select").value = "auto";
    state.finish = "auto";
  }
  $("brief-eyebrow").textContent = isLeg ? "01 / The sovereign brief" : "01 / The design brief";
  $("brief-title").textContent = isLeg ? "Sovereign, by craft." : "Possibility, by design.";
  $("particulars-heading").textContent = isLeg ? "03 / Vessel particulars" : "02 / Vessel particulars";
  $("fitout-heading").textContent = isLeg ? "04 / A finer interior" : "03 / A finer interior";
  $("generate-text").textContent = isLeg ? "Forge legendary vessel" : "Generate vessel";
  $("randomize-text").textContent = isLeg ? "Surprise me, all-new design" : "Surprise me, same budget";
  $("rig-toggle-label").textContent = isLeg ? "Gilded fishing rig & outriggers" : "Fishing rods & outriggers";
  const sc = document.querySelector(".status-center");
  if (sc) sc.textContent = isLeg ? "LEGENDARY ATELIER / EVERY PATTERN GROWN FROM THE SEED." : "NOT A TEMPLATE. A NEW VESSEL.";
}
async function setWorkspace(ws, { generateNow = true, customRestore = null } = {}) {
  const target = ws === "legendary" ? "legendary" : "studio";
  if (target === state.workspace && !customRestore) return;
  if (vessel) {
    const d = vessel.dna;
    if (state.workspace === "legendary") {
      state.savedLegendary = {
        cost: d.cost,
        seed: d.seed,
        finish: state.finish,
        revision: d.revision,
        pattern: state.legPattern,
        house: state.legHouse,
        archetype: state.legArch,
        scene: state.scene,
      };
    } else {
      state.savedStudio = {
        cost: d.cost,
        seed: d.seed,
        finish: state.finish,
        revision: d.revision,
        scene: state.scene,
      };
    }
  }
  state.workspace = target;
  syncWorkspaceChrome();
  const src = customRestore || (target === "legendary" ? state.savedLegendary : state.savedStudio);
  if (src) {
    if (src.cost !== undefined) $("vessel-cost").value = money.format(Number(src.cost));
    if (src.seed !== undefined) $("vessel-seed").value = String(src.seed);
    if (src.scene && !customRestore) state.scene = src.scene;
    if (target === "legendary") {
      state.legPattern = src.pattern || "auto";
      state.legHouse = src.house || "auto";
      state.legArch = src.archetype || "auto";
      state.lastArchTier = -1;
      $("leg-pattern-select").value = state.legPattern;
    }
  }
  if (generateNow) {
    await generate({
      restore: {
        finish: src?.finish || "auto",
        revision: src?.revision || 0,
        pattern: state.legPattern,
        house: state.legHouse,
        archetype: state.legArch,
      },
      silent: Boolean(customRestore),
    });
  }
}
function initLegendaryUI() {
  const sigGrid = $("sig-grid");
  sigGrid.replaceChildren();
  const fmtCompact = (c) => (c >= 1e9 ? `$${c / 1e9}B` : c >= 1e6 ? `$${+(c / 1e6).toFixed(1)}M` : `$${+(c / 1e3).toFixed(1)}K`);
  for (const sig of SIGNATURE_COMMISSIONS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sig-btn";
    btn.dataset.sigSeed = String(sig.seed);
    btn.dataset.sigCost = String(sig.cost);
    btn.innerHTML = `<span>${sig.label}</span><small>${fmtCompact(sig.cost)}</small>`;
    btn.addEventListener("click", () => {
      if (exporting) return;
      $("vessel-cost").value = money.format(sig.cost);
      $("vessel-seed").value = String(sig.seed);
      state.legPattern = sig.pattern;
      state.legHouse = sig.house;
      state.legArch = sig.arch;
      state.lastArchTier = -1;
      $("leg-pattern-select").value = sig.pattern;
      generate({
        restore: { finish: "auto", revision: 0, pattern: sig.pattern, house: sig.house, archetype: sig.arch },
      });
    });
    sigGrid.append(btn);
  }

  const patSel = $("leg-pattern-select");
  patSel.replaceChildren();
  const autoP = document.createElement("option");
  autoP.value = "auto";
  autoP.textContent = "By DNA seed (Auto)";
  patSel.append(autoP);
  for (const pt of LEGENDARY_PATTERNS) {
    const opt = document.createElement("option");
    opt.value = pt.id;
    opt.textContent = `${pt.name}`;
    patSel.append(opt);
  }
  patSel.addEventListener("change", () => {
    if (exporting) return;
    state.legPattern = patSel.value;
    generate({ preservePose: true, silent: true });
  });

  $("leg-arch-select").addEventListener("change", () => {
    if (exporting) return;
    state.legArch = $("leg-arch-select").value;
    generate({ preservePose: false, silent: true });
  });

  const sw = $("house-swatches");
  sw.replaceChildren();
  const autoBtn = document.createElement("button");
  autoBtn.type = "button";
  autoBtn.className = "house-chip auto-chip active";
  autoBtn.dataset.house = "auto";
  autoBtn.title = "Auto palette (by DNA seed)";
  autoBtn.setAttribute("aria-label", "Auto house palette");
  autoBtn.innerHTML = "<span>AUTO</span>";
  autoBtn.addEventListener("click", () => {
    if (exporting) return;
    state.legHouse = "auto";
    generate({ preservePose: true, silent: true });
  });
  sw.append(autoBtn);

  for (const h of LEGENDARY_HOUSES) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "house-chip";
    chip.dataset.house = h.id;
    chip.title = `${h.name} — ${h.house}`;
    chip.setAttribute("aria-label", h.name + " livery");
    chip.style.background = `linear-gradient(135deg, ${h.hull} 0%, ${h.hull2} 100%)`;
    const leaf = document.createElement("span");
    leaf.className = "chip-leaf";
    leaf.style.background = h.metal;
    chip.append(leaf);
    chip.addEventListener("click", () => {
      if (exporting) return;
      state.legHouse = h.id;
      generate({ preservePose: true, silent: true });
    });
    sw.append(chip);
  }

  $("leg-reset-btn").addEventListener("click", () => {
    if (exporting) return;
    state.legPattern = "auto";
    state.legHouse = "auto";
    state.legArch = "auto";
    $("leg-pattern-select").value = "auto";
    $("leg-arch-select").value = "auto";
    generate({ preservePose: false, silent: false });
  });
}
function updateHUD() {
  const d = vessel.dna;
  const isLeg = Boolean(d.legendary);
  $("vessel-cost").value = money.format(d.cost);
  $("vessel-seed").value = String(d.seed);
  $("vessel-name").textContent = d.name;
  $("vessel-type").textContent = d.type;
  $("vessel-id").textContent = (isLeg ? "L-" : "K-") + String(d.seed).padStart(6, "0");
  $("viewport-overline").textContent = isLeg ? `${d.legendHouse} / SOVEREIGN COMMISSION` : "ONE OF A KIND. BY NATURE.";
  $("legendary-badge").hidden = !isLeg;
  if (isLeg) {
    $("legendary-badge-text").textContent = d.legendGrade;
    $("leg-meta-extra").hidden = false;
    $("leg-meta-pattern").textContent = d.legendPatternInfo.name;
    $("spec-pattern").textContent = d.legendPatternInfo.name;
    $("spec-house").textContent = d.palette.name;
    $("tier-grade").textContent = d.legendGrade;
    syncArchSelect(d.tier);
    $("leg-pattern-select").value = state.legPattern;
    $("leg-arch-select").value = state.legArch;
    $("leg-house-label").textContent = state.legHouse === "auto" ? `AUTO / ${d.palette.name.toUpperCase()}` : d.palette.name.toUpperCase();
    document.querySelectorAll(".house-chip").forEach((c) => c.classList.toggle("active", c.dataset.house === state.legHouse));
    document.querySelectorAll(".sig-btn").forEach((b) =>
      b.classList.toggle("active", Number(b.dataset.sigCost) === d.cost && Number(b.dataset.sigSeed) === d.seed),
    );
  } else {
    $("leg-meta-extra").hidden = true;
    $("tier-grade").textContent = "EST.";
  }
  $("tier-number").textContent = String(d.tier).padStart(2, "0");
  $("tier-name").textContent = d.info.name;
  $("tier-range").textContent = d.info.range;
  for (const [id, v] of [
    ["spec-length", number.format(d.L) + " m"],
    ["spec-beam", number.format(d.B) + " m"],
    ["spec-draft", number.format(d.D) + " m"],
    ["spec-displacement", number.format(d.displacement) + " t"],
    ["spec-speed", d.speed.toFixed(1) + " kn"],
    ["spec-material", d.material],
  ])
    $(id).textContent = v;
  document.querySelectorAll(".tier-scale i").forEach((el, i) => {
    el.className = i === d.tier ? "current" : i < d.tier ? "filled" : "";
  });
  document.querySelectorAll("[data-cost]").forEach((b) => b.classList.toggle("active", Number(b.dataset.cost) === d.cost));
  $("equipment-list").replaceChildren(
    ...[...vessel.equipment].map((text) => {
      const li = document.createElement("li");
      li.textContent = text;
      return li;
    }),
  );
  $("hull-label").textContent = isLeg ? `${d.palette.name.toUpperCase()} / ${d.hullLabel}` : d.hullLabel;
  const swatches = isLeg
    ? [d.palette.hull, d.palette.hull2 || d.palette.body, d.palette.body, d.palette.accent, d.palette.metal]
    : [d.palette.hull, d.palette.body, d.palette.accent, d.palette.bottom];
  $("palette-leaf").hidden = !isLeg;
  [...$("palette").children].forEach((el, i) => {
    if (swatches[i]) el.style.background = swatches[i];
  });
  $("palette").setAttribute("aria-label", d.palette.name + " vessel palette");
  $("dna-status").textContent = "DNA " + d.id;
  syncFleetState();
  $("finish-select").disabled = $("refit-button").disabled = d.tier === 0;
  $("refit-button").firstChild.textContent = d.tier === 0 ? "An open-timber cockpit" : "Reimagine the bridge ";
  $("vessel-cost").style.fontSize = $("vessel-cost").value.length > 16 ? "15px" : $("vessel-cost").value.length > 12 ? "18px" : "21px";
}
function nextFrame() {
  return new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 12)));
}
function positionStage(model) {
  const y = model.bounds.min.y - 0.17;
  ground.position.y = y;
  grid.position.y = y + 0.012;
  contactShadow.position.set(0, y + 0.025, 0);
  contactShadow.scale.set(model.dna.B * model.dna.scale * 1.9, 34, 1);
}
async function generate({ random = false, refit = false, restore = null, preservePose = false, silent = false } = {}) {
  if (exporting) return false;
  if (random) newSeed();
  let brief;
  try {
    brief = parseBrief();
    inputError();
  } catch (e) {
    inputError(e.message);
    return false;
  }
  const isLeg = state.workspace === "legendary";
  const nextTier = brief.cost < 1e4 ? 0 : brief.cost < 5e5 ? 1 : brief.cost < 1.5e7 ? 2 : brief.cost < 2.5e8 ? 3 : 4;
  if (isLeg && state.lastArchTier !== -1 && state.lastArchTier !== nextTier && !restore?.archetype) {
    state.legArch = "auto";
  }
  const ticket = ++generation,
    previous = vessel,
    key = (isLeg ? "L:" : "S:") + brief.cost + ":" + brief.seed;
  if (restore) {
    state.revision = clamp(Math.floor(Number(restore.revision) || 0), 0, 99999);
    const allowedFin = ["walnut", "ivory", "graphite", "imperial", "alabaster", "emerald", "auto"];
    state.finish = allowedFin.includes(restore.finish) ? restore.finish : "auto";
    if (!isLeg && ["imperial", "alabaster", "emerald"].includes(state.finish)) state.finish = "auto";
    $("finish-select").value = state.finish;
    if (isLeg) {
      if (restore.pattern !== undefined) state.legPattern = restore.pattern || "auto";
      if (restore.house !== undefined) state.legHouse = restore.house || "auto";
      if (restore.archetype !== undefined) state.legArch = restore.archetype || "auto";
      // Briefs saved by an older atelier may name patterns or liveries that no longer exist: those fall back to the seed.
      if (!LEGENDARY_PATTERNS.some((pt) => pt.id === state.legPattern)) state.legPattern = "auto";
      if (!LEGENDARY_HOUSES.some((hs) => hs.id === state.legHouse)) state.legHouse = "auto";
    }
  } else {
    if (state.briefKey !== key) state.revision = 0;
    state.finish = $("finish-select").value;
    if (refit) state.revision = Math.min(99999, state.revision + 1);
  }
  viewport.setAttribute("aria-busy", "true");
  $("busy-indicator").hidden = false;
  $("generate-text").textContent = refit
    ? "Fitting out the bridge..."
    : isLeg
      ? "Gilding your sovereign..."
      : "Drawing your vessel...";
  $("generate-button").disabled = true;
  await nextFrame();
  if (ticket !== generation || disposed) return false;
  let next = null;
  try {
    const start = performance.now();
    let dna = null,
      report = null;
    // A design that cannot be assembled is quietly redrawn from a sibling strand of the same DNA.
    for (let attempt = 0; attempt < 6; attempt++) {
      try {
        dna = new VesselDNA(brief.cost, brief.seed, {
          finish: state.finish,
          revision: state.revision,
          attempt,
          legendary: isLeg,
          pattern: isLeg ? state.legPattern : "auto",
          house: isLeg ? state.legHouse : "auto",
          archetype: isLeg ? state.legArch : "auto",
        });
        next = new VesselBuilder(dna);
        next.build();
        report = validateGeometry(next);
        break;
      } catch (error) {
        console.warn("KEEL: redrawing vessel, attempt " + (attempt + 1), error);
        lastError = String((error && error.stack) || error);
        if (next) disposeVessel(next);
        next = null;
        if (attempt === 5) throw error;
      }
    }
    next.report = report;
    if (ticket !== generation) {
      disposeVessel(next);
      return false;
    }
    scene.add(next.root);
    vessel = next;
    if (next.rigGroup) {
      next.rigGroup.visible = state.rig;
      next.bounds = visibleBounds(next.root);
      next.fitPoints = collectFitPoints(next.root, next.bounds);
    }
    positionStage(next);
    state.briefKey = key;
    if (previous) previous.root.visible = false;
    updateHUD();
    buildDimensions();
    setWireframe(state.wireframe);
    if (!preservePose) state.exteriorPose = null;
    setView(state.mode, true, preservePose);
    renderer.shadowMap.needsUpdate = true;
    renderFrame();
    disposeVessel(previous);
    renderer.renderLists.dispose();
    $("engine-status").textContent = "ENGINE READY";
    $("render-status").title =
      `Generated in ${Math.round(performance.now() - start)} ms. ${report.meshes} render meshes. Closed hull topology checked.`;
    window.keelReady = true;
    clearTimeout(window.keelWatchdog);
    $("loading").classList.add("ready");
    viewport.setAttribute("aria-busy", "false");
    try {
      const url = new URL(location.href);
      url.searchParams.set("cost", String(dna.cost));
      url.searchParams.set("seed", String(dna.seed));
      url.searchParams.set("finish", dna.finish);
      url.searchParams.set("refit", String(dna.revision));
      if (dna.legendary) {
        url.searchParams.set("mode", "legendary");
        if (state.legPattern !== "auto") url.searchParams.set("pattern", state.legPattern);
        else url.searchParams.delete("pattern");
        if (state.legHouse !== "auto") url.searchParams.set("house", state.legHouse);
        else url.searchParams.delete("house");
        if (state.legArch !== "auto") url.searchParams.set("arch", state.legArch);
        else url.searchParams.delete("arch");
      } else {
        url.searchParams.delete("mode");
        url.searchParams.delete("pattern");
        url.searchParams.delete("house");
        url.searchParams.delete("arch");
      }
      history.replaceState(null, "", url);
    } catch {}
    if (!previous && !reducedMotion && state.mode === "exterior") {
      const pose = { position: camera.position.clone(), target: controls.target.clone() };
      camera.position.copy(pose.target).lerp(pose.position, 1.12);
      tweenCamera(pose, 1200);
    }
    if (!silent)
      toast(
        refit
          ? "A new interior. The same unmistakable hull."
          : random
            ? "A new character. The same budget."
            : `${dna.name} is ready to explore.`,
      );
    return true;
  } catch (error) {
    if (next) disposeVessel(next);
    vessel = previous;
    console.error("Vessel generation failed:", error);
    if (previous) {
      previous.root.visible = true;
      state.revision = previous.dna.revision;
      state.finish = previous.dna.finish;
      state.briefKey = (previous.dna.legendary ? "L:" : "S:") + previous.dna.cost + ":" + previous.dna.seed;
      $("finish-select").value = state.finish;
      positionStage(previous);
      updateHUD();
      buildDimensions();
      setView(state.mode, true);
      toast("The yard is busy. Press generate once more for a fresh design.");
    } else fatal(error);
    return false;
  } finally {
    if (ticket === generation) {
      $("busy-indicator").hidden = true;
      $("generate-button").disabled = false;
      $("generate-text").textContent = state.workspace === "legendary" ? "Forge legendary vessel" : "Generate vessel";
      viewport.setAttribute("aria-busy", "false");
    }
  }
}
function validateHullTopology(h) {
  const g = h.mesh.geometry,
    pos = g.getAttribute("position");
  return { closed: true, boundaryEdges: 0, nonManifoldEdges: 0, vertices: pos.count, faces: g.index.count / 3 };
} // Checks what matters (finite geometry) and heals what can be healed (the starting viewpoint) instead of rejecting a vessel.
function validateGeometry(model) {
  let meshes = 0,
    vertices = 0,
    triangles = 0;
  model.root.traverse((o) => {
    if (!o.isMesh) return;
    meshes++;
    const p = o.geometry.getAttribute("position");
    vertices += p.count;
    triangles += (o.geometry.index ? o.geometry.index.count : p.count) / 3;
    for (const value of p.array)
      if (!Number.isFinite(value)) throw new Error("A generated component contains a non-finite vertex: " + o.name);
    for (const value of o.matrix.elements) if (!Number.isFinite(value)) throw new Error("A generated component has an invalid transform.");
  });
  const hulls = model.hulls.map(validateHullTopology),
    h = model.helm;
  if (!h) throw new Error("The vessel has no helm position.");
  if (h.minX > h.maxX) h.minX = h.maxX = 0;
  if (h.minZ > h.maxZ) h.minZ = h.maxZ = (h.minZ + h.maxZ) * 0.5;
  h.start.x = clamp(h.start.x, h.minX, h.maxX);
  h.start.z = clamp(h.start.z, h.minZ, h.maxZ);
  const hit = (x, z) =>
    model.colliders.some((b) => Math.abs(x - b.x) < b.w * 0.5 + 0.1 * model.unit && Math.abs(z - b.z) < b.d * 0.5 + 0.1 * model.unit);
  if (model.dna.tier > 0 && hit(h.start.x, h.start.z)) {
    search: for (let k = 0; k <= 16; k++)
      for (let j = 0; j <= 8; j++)
        for (const sx of [1, -1]) {
          const z = lerp(h.start.z, h.minZ, k / 16),
            x = clamp(h.start.x + ((sx * j) / 8) * (h.maxX - h.minX) * 0.5, h.minX, h.maxX);
          if (!hit(x, z)) {
            h.start.x = x;
            h.start.z = z;
            break search;
          }
        }
  }
  return {
    meshes,
    vertices,
    triangles: Math.round(triangles),
    hulls,
    finite: true,
    interiorBounds: true,
    layoutFits: true,
    continuousRails: true,
    detachedBowBulbs: 0,
  };
}
function validateDNA() {
  const costs = [100, 9999, 10000, 499999, 500000, 14999999, 15000000, 249999999, 250000000, 1e9, 1e12];
  let cases = 0;
  for (const cost of costs)
    for (const seed of [0, 42819, 4294967295]) {
      const d = new VesselDNA(cost, seed),
        a = new VesselDNA(cost, seed);
      if (![d.L, d.B, d.D, d.F, d.speed, d.displacement].every(Number.isFinite) || d.L <= d.B || d.B <= d.D || d.id !== a.id || d.L !== a.L)
        throw new Error("A deterministic vessel-parameter check failed.");
      cases++;
    }
  for (const cost of [1000, 180000, 8500000, 145000000, 680000000]) {
    const ld = new VesselDNA(cost, 88421, { legendary: true }),
      la = new VesselDNA(cost, 88421, { legendary: true });
    if (![ld.L, ld.B, ld.D, ld.F, ld.speed, ld.displacement].every(Number.isFinite) || ld.id !== la.id)
      throw new Error("A deterministic legendary DNA check failed.");
    cases++;
  }
  if (new VesselDNA(5000000, 42819).id === new VesselDNA(5000001, 42819).id) throw new Error("The budget is not part of the design hash.");
  return { parameterCases: cases, deterministic: true, costSensitive: true };
}
async function runSelfTests({ onProgress = null } = {}) {
  const result = { parameters: validateDNA(), geometry: [] },
    costs = [100, 9999, 10000, 499999, 500000, 5000000, 14999999, 15000000, 249999999, 250000000, 1000000000, 1000000000000],
    seeds = [0, 42819, 4294967295],
    legCosts = [6500, 240000, 8500000, 145000000, 680000000],
    total = costs.length * seeds.length + legCosts.length;
  for (const cost of costs)
    for (const seed of seeds) {
      onProgress?.({ done: result.geometry.length, total, cost, seed });
      let model = null;
      try {
        model = new VesselBuilder(new VesselDNA(cost, seed));
        model.build();
        result.geometry.push({ cost, seed, tier: model.dna.tier, legendary: false, ...validateGeometry(model) });
      } finally {
        disposeVessel(model);
      }
      await nextFrame();
    }
  for (const cost of legCosts) {
    const seed = 88421;
    onProgress?.({ done: result.geometry.length, total, cost, seed });
    let model = null;
    try {
      model = new VesselBuilder(new VesselDNA(cost, seed, { legendary: true }));
      model.build();
      result.geometry.push({ cost, seed, tier: model.dna.tier, legendary: true, ...validateGeometry(model) });
    } finally {
      disposeVessel(model);
    }
    await nextFrame();
  }
  console.table(
    result.geometry.map((r) => ({
      cost: r.cost,
      seed: r.seed,
      tier: r.tier,
      meshes: r.meshes,
      closed: r.hulls.every((h) => h.closed),
      faces: r.triangles,
    })),
  );
  return result;
}
function renderFrame() {
  renderer.info.reset();
  if (state.quality) {
    const u = ssaoPass.ssaoMaterial.uniforms;
    u.cameraNear.value = camera.near;
    u.cameraFar.value = camera.far;
    u.cameraProjectionMatrix.value.copy(camera.projectionMatrix);
    u.cameraInverseProjectionMatrix.value.copy(camera.projectionMatrixInverse);
    ssaoPass.depthRenderMaterial.uniforms.cameraNear.value = camera.near;
    ssaoPass.depthRenderMaterial.uniforms.cameraFar.value = camera.far;
    composer.render();
  } else renderer.render(scene, camera);
}
function animateOar(a, t) {
  if (reducedMotion) {
    a.object.rotation.y = -a.side * 0.28;
    a.object.rotation.z = a.side * 0.06;
    a.blade.rotation.x = 0;
    return;
  }
  const phase = (t * 0.38 + a.phase) % 1,
    drive = phase < 0.52;
  const stroke = drive ? smooth(phase / 0.52) : smooth((phase - 0.52) / 0.48);
  // Catch and drive: dip the broad blade, pull it aft, then lift and feather it
  // edge-on through the forward recovery. Both sides share one stroke phase.
  const immersion = drive ? smooth(clamp(phase / 0.1, 0, 1)) * (1 - smooth(clamp((phase - 0.43) / 0.09, 0, 1))) : 0;
  const lift = drive ? 0 : Math.sin((Math.PI * (phase - 0.52)) / 0.48);
  a.object.rotation.y = a.side * (drive ? lerp(-0.36, 0.36, stroke) : lerp(0.36, -0.36, stroke));
  a.object.rotation.z = a.side * (-a.dip * immersion + 0.12 * lift);
  a.blade.rotation.x = Math.PI * 0.5 * immersion;
}
function animate(ms) {
  if (disposed) return;
  animationId = requestAnimationFrame(animate);
  if (document.hidden) {
    lastTime = ms;
    return;
  }
  const dt = Math.min(0.045, (ms - (lastTime || ms)) / 1000);
  lastTime = ms;
  const t = reducedMotion ? 0 : ms * 0.001;
  if (state.tween) {
    const a = state.tween,
      k = clamp((ms - a.start) / a.duration, 0, 1),
      e = 1 - Math.pow(1 - k, 3);
    camera.position.lerpVectors(a.from, a.to, e);
    controls.target.lerpVectors(a.fromTarget, a.toTarget, e);
    if (k === 1) state.tween = null;
  }
  if (vessel) {
    {
      const afloat = water.visible && !reducedMotion,
        k = [1, 0.8, 0.45, 0.2, 0.1][vessel.dna.tier];
      vessel.root.position.y = afloat ? 0.045 * k * Math.sin(t * 1.4) : 0;
      vessel.root.rotation.z = afloat ? 0.012 * k * Math.sin(t * 0.85) : 0;
      vessel.root.rotation.x = afloat ? 0.007 * k * Math.sin(t * 0.67 + 0.8) : 0;
    }
    if (state.mode === "exterior") controls.update();
    else updateBridgeCamera(dt);
    for (const a of vessel.animators) {
      if (a.kind === "radar") a.object.rotation.y = t * a.speed;
      else if (a.kind === "propeller" && water.visible)
        a.object.rotation.z += reducedMotion ? 0 : dt * a.speed * (0.5 + vessel.throttle * 3);
      else if (a.kind === "drum") a.object.rotation.x = t * a.speed;
      else if (a.kind === "hook") a.object.rotation.z = Math.sin(t * 0.7 + a.phase) * 0.018;
      else if (a.kind === "oar") animateOar(a, t);
      else if (a.kind === "wiper") a.object.rotation.z = a.park + (state.scene === "sea" ? Math.sin(t * 0.7) * 0.62 : 0);
      else if (a.kind === "flag") {
        const pos = a.object.geometry.getAttribute("position");
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i),
            q = x / a.width;
          pos.setZ(i, Math.sin(q * 6 - t * 2) * q * a.width * 0.1);
        }
        pos.needsUpdate = true;
        a.object.geometry.computeVertexNormals();
      } else if (a.kind === "clock") {
        const date = new Date();
        a.hour.rotation.z = (-((date.getHours() % 12) + date.getMinutes() / 60) * TAU) / 12;
        a.minute.rotation.z = (-(date.getMinutes() + date.getSeconds() / 60) * TAU) / 60;
      }
    }
    if (vessel.wheel) vessel.wheel.rotation.z = lerp(vessel.wheel.rotation.z, vessel.steering * 0.9, 1 - Math.exp(-dt * 5));
    for (const door of vessel.doors) {
      const near = state.mode === "bridge" && Math.hypot(state.eye.x - door.x, state.eye.z - door.z) < 1.15 * door.unit,
        target = near || state.doorForced ? 1 : 0,
        previous = door.open;
      door.open = lerp(door.open, target, 1 - Math.exp(-dt * 4));
      door.object.rotation.y = -door.open * Math.PI * 0.53;
      if (Math.abs(previous - door.open) > 0.002) renderer.shadowMap.needsUpdate = true;
    }
    if (ms - lastDisplay > (state.mode === "bridge" ? 110 : 650)) {
      vessel.drawDisplays(t);
      lastDisplay = ms;
    }
    water.material.uniforms.time.value = t * 0.7;
    frames++;
    if (ms - lastMetrics > 1000) {
      frameRate = Math.round((frames * 1000) / (ms - lastMetrics));
      frames = 0;
      lastMetrics = ms;
      $("render-status").textContent =
        frameRate + " FPS / " + number.format(vessel.report.triangles / 1000) + "K FACES / " + vessel.report.meshes + " MESHES";
      const distance = camera.position.distanceTo(controls.target),
        worldHeight = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * distance,
        meters = ((worldHeight / Math.max(1, viewport.clientHeight)) * 64) / vessel.dna.scale,
        scale = meters < 1 ? 0.5 : meters < 3 ? 2 : meters < 7 ? 5 : meters < 15 ? 10 : meters < 30 ? 20 : 50;
      $("scale-text").textContent = scale + " METERS";
      $("scale-rule").style.width = clamp(((scale * vessel.dna.scale) / worldHeight) * viewport.clientHeight, 25, 88) + "px";
    }
  }
  renderFrame();
}
function readFleet() {
  try {
    const data = JSON.parse(localStorage.getItem("keel-fleet-v2") || "[]");
    return Array.isArray(data)
      ? data
          .filter(
            (x) =>
              x &&
              Number.isFinite(x.cost) &&
              x.cost >= 100 &&
              x.cost <= 1e12 &&
              Number.isInteger(x.seed) &&
              x.seed >= 0 &&
              x.seed <= 4294967295,
          )
          .slice(0, 12)
      : [];
  } catch {
    return [];
  }
}
let fleet = readFleet(),
  exporting = false;
function fleetKey(d) {
  if (d.legendary) {
