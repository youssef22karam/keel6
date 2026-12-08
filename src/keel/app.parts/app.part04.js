    const tierCosts = [6500, 240000, 8500000, 145000000, 680000000];
    LEGENDARY_ARCHETYPES.forEach((list, tier) => {
      const cost = tierCosts[tier];
      for (const arch of list)
       for (const seed of seeds) {
        let model = null;
        try {
          const dna = new VesselDNA(cost, seed === "random" ? Math.floor(Math.random() * 4294967296) : seed, { legendary: true, archetype: arch.id });
          model = new VesselBuilder(dna);
          model.build();
          const rep = validateGeometry(model);
          const a = auditVessel(model);
          out.models++;
          out.maxTris = Math.max(out.maxTris, rep.triangles);
          out.maxMeshes = Math.max(out.maxMeshes, rep.meshes);
          if (a.penetrations > 0) out.dirty.push({ tier, arch: arch.id, seed: dna.seed, pen: a.penetrations, worst: a.worst });
          if (!a.sightClear) out.blind.push({ tier, arch: arch.id, seed: dna.seed, eye: a.eye, bowRise: a.bowRise });
        } catch (e) {
          out.fails.push({ tier, arch: arch.id, seed: dna.seed, err: String(e?.stack || e).slice(0, 300) });
        } finally {
          if (model) disposeVessel(model);
        }
      }
    });
    return out;
  },
  export: exportVessel,
  _type: () => (vessel ? `${vessel.dna.type} | ${vessel.dna.legendPatternInfo?.name || ""} | ${vessel.dna.palette?.name || ""}` : ""),
  _view: (name = "default") => {
    if (!vessel) return;
    if (name === "bridge") return setView("bridge");
    if (state.mode !== "exterior") setView("exterior");
    const poses = {
      side: [[46, 5, 2], [0, 2.2, 0]],
      bow: [[20, 7, 30], [0, 2, 3]],
      stern: [[17, 8, -29], [0, 2, -4]],
      top: [[9, 44, 0.5], [0, 0, 0]],
      close: [[13, 5.5, 12], [0, 2.2, 3]],
      aft: [[11, 6, -15], [0, 2, -6]],
      mid: [[17, 6, 3], [0, 2.4, 0]],
      port: [[-24, 7, 16], [0, 2, 1]],
      over: [[4, 20, -2], [0, 0, -1]],
    };
    const pose = poses[name];
    if (!pose) return;
    state.tween = null;
    controls.autoRotate = false;
    camera.position.set(...pose[0]);
    controls.target.set(...pose[1]);
    controls.update();
  },
  lastError: () => lastError,
  find: (cost, text) => {
    for (let seed = 1; seed < 4000; seed++) if (new VesselDNA(cost, seed).type.toLowerCase().includes(text.toLowerCase())) return seed;
    return 1;
  },
  _build: (cost, seed) => {
    const m = new VesselBuilder(new VesselDNA(cost, seed));
    m.build();
    return m;
  },
  audit: (n, costs, seedList = null, tag = false) => {
    if (seedList && tag) seedList.tag = true;
    const out = { models: 0, dirty: [], blind: [], fails: [] };
    for (const cost of costs)
      for (let i = 0; i < (seedList ? seedList.length : n); i++) {
        const seed = seedList ? seedList[i] : Math.floor(Math.random() * 4294967296);
        let model = null;
        try {
          if (seedList && seedList.tag) installTags();
          model = new VesselBuilder(new VesselDNA(cost, seed));
          if (seedList && seedList.tag) model.noBatch = true;
          model.build();
          const a = auditVessel(model);
          out.models++;
          if (a.penetrations > 0) out.dirty.push({ cost, seed, type: model.dna.type, pen: a.penetrations, worst: a.worst });
          if (!a.sightClear) out.blind.push({ cost, seed, type: model.dna.type, eye: a.eye, bowRise: a.bowRise });
        } catch (e) {
          out.fails.push({ cost, seed, err: String((e && e.stack) || e).slice(0, 300) });
        } finally {
          if (model) disposeVessel(model);
        }
      }
    return out;
  },
  fuzz: (n, costs) => {
    const fails = [];
    let worst = 0,
      tris = 0;
    const t0 = performance.now();
    for (const cost of costs)
      for (let i = 0; i < n; i++) {
        const seed = Math.floor(Math.random() * 4294967296);
        let model = null;
        const t = performance.now();
        try {
          model = new VesselBuilder(new VesselDNA(cost, seed));
          model.build();
          tris = Math.max(tris, validateGeometry(model).triangles);
        } catch (e) {
          fails.push({ cost, seed, err: String((e && e.stack) || e).slice(0, 260) });
        } finally {
          if (model) disposeVessel(model);
        }
        worst = Math.max(worst, performance.now() - t);
      }
    return {
      fails: fails.slice(0, 3),
      failCount: fails.length,
      worst: Math.round(worst),
      avg: Math.round((performance.now() - t0) / (n * costs.length)),
      tris,
    };
  },
};
async function start() {
  try {
    const params = new URLSearchParams(location.search);
    if (params.has("cost")) {
      try {
        $("vessel-cost").value = money.format(parseBudget(params.get("cost")));
      } catch {}
    }
    if (params.has("seed") && /^\d+$/.test(params.get("seed")) && Number(params.get("seed")) <= 4294967295)
      $("vessel-seed").value = params.get("seed");
    const isLegParam = params.get("mode") === "legendary" || document.documentElement.dataset.keelMode === "legendary";
    if (isLegParam) {
      state.workspace = "legendary";
      state.legPattern = params.get("pattern") || "auto";
      state.legHouse = params.get("house") || "auto";
      state.legArch = params.get("arch") || "auto";
      state.scene = "golden";
    }
    const finish = params.get("finish") || document.documentElement.dataset.keelFinish || "auto",
      revision = Number(params.get("refit") || document.documentElement.dataset.keelRefit || 0);
    const validFin = isLegParam ? ["imperial", "alabaster", "emerald", "walnut", "ivory", "graphite"] : ["walnut", "ivory", "graphite"];
    $("finish-select").value = validFin.includes(finish) ? finish : "auto";
    state.revision = Number.isFinite(revision) ? clamp(Math.floor(revision), 0, 99999) : 0;
    state.finish = $("finish-select").value;
    validateDNA();
    initStage();
    initLegendaryUI();
    syncWorkspaceChrome();
    bindUI();
    syncFleetState();
    const ready = await generate({
      silent: true,
      restore: {
        finish: state.finish,
        revision: state.revision,
        pattern: state.legPattern,
        house: state.legHouse,
        archetype: state.legArch,
      },
    });
    if (ready) {
      lastMetrics = performance.now();
      animationId = requestAnimationFrame(animate);
    }
  } catch (error) {
    fatal(error);
  }
}
export function boot() {
  viewport = $("viewport");
  start();
}
