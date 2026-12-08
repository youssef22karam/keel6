    return `L:${d.cost}:${d.seed}:${d.finish}:${d.revision || 0}:${d.pinnedArch || "auto"}:${d.pinnedHouse || "auto"}:${d.pinnedPattern || "auto"}`;
  }
  return `${d.cost}:${d.seed}:${d.finish}:${d.revision || 0}`;
}
function persistFleet() {
  try {
    localStorage.setItem("keel-fleet-v2", JSON.stringify(fleet));
    return true;
  } catch {
    toast("Browser storage is unavailable or full. Export a blueprint to keep this design.");
    return false;
  }
}
function syncFleetState() {
  const saved = vessel && fleet.some((f) => f.key === fleetKey(vessel.dna));
  $("fleet-count").textContent = String(fleet.length).padStart(2, "0");
  $("save-button").classList.toggle("saved", Boolean(saved));
  $("save-button").setAttribute("aria-pressed", String(Boolean(saved)));
  $("save-button").setAttribute("aria-label", saved ? "Remove vessel from your fleet" : "Save vessel to your fleet");
}
function captureCanvas(width = null, height = null) {
  renderFrame();
  const source = renderer.domElement,
    canvas = document.createElement("canvas");
  canvas.width = width || source.width;
  canvas.height = height || source.height;
  const c = canvas.getContext("2d");
  c.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}
function saveVessel() {
  if (!vessel) return;
  const d = vessel.dna,
    key = fleetKey(d),
    index = fleet.findIndex((f) => f.key === key),
    previous = fleet.slice();
  if (index >= 0) {
    fleet.splice(index, 1);
    if (!persistFleet()) fleet = previous;
    else toast(d.name + " has left your fleet.");
    syncFleetState();
    return;
  }
  if (fleet.length >= 12) {
    toast("Your fleet has 12 vessels. Remove one before saving another.");
    return;
  }
  const image = captureCanvas(400, 240).toDataURL("image/jpeg", 0.77);
  fleet.unshift({
    key,
    legendary: Boolean(d.legendary),
    pattern: d.legendary ? d.pinnedPattern : undefined,
    patternName: d.legendary ? d.legendPatternInfo?.name : undefined,
    house: d.legendary ? d.pinnedHouse : undefined,
    archetype: d.legendary ? d.pinnedArch : undefined,
    name: d.name,
    type: d.type,
    cost: d.cost,
    seed: d.seed,
    finish: d.finish,
    revision: d.revision,
    image,
    date: Date.now(),
  });
  if (!persistFleet()) fleet = previous;
  else toast(d.name + " is safely in your fleet.");
  syncFleetState();
}
function renderFleet() {
  const list = $("fleet-grid");
  list.replaceChildren();
  $("empty-fleet").hidden = fleet.length > 0;
  for (const item of fleet) {
    const article = document.createElement("article");
    article.className = "fleet-item" + (item.legendary ? " is-legendary" : "");
    if (/^data:image\/(?:png|jpeg);base64,/.test(item.image || "")) {
      const img = document.createElement("img");
      img.src = item.image;
      img.alt = item.name + " vessel preview";
      img.className = "fleet-image";
      article.append(img);
    }
    const name = document.createElement("h3");
    name.textContent = item.name || "Saved vessel";
    if (item.legendary) {
      const badge = document.createElement("span");
      badge.className = "fleet-leg-tag";
      badge.textContent = "LEGENDARY";
      name.append(badge);
    }
    const meta = document.createElement("p");
    meta.textContent =
      `$${money.format(item.cost)} / SEED ${item.seed}` +
      (item.legendary && item.patternName ? ` / ${item.patternName.toUpperCase()}` : ` / ${String(item.finish || "original").toUpperCase()}`);
    const actions = document.createElement("div");
    actions.className = "fleet-item-actions";
    const open = document.createElement("button");
    open.textContent = "Return to this vessel";
    open.addEventListener("click", async () => {
      if (exporting) return;
      closeDialog("fleet-dialog");
      const targetWs = item.legendary ? "legendary" : "studio";
      if (state.workspace !== targetWs) {
        await setWorkspace(targetWs, { customRestore: item });
      } else {
        $("vessel-cost").value = String(item.cost);
        $("vessel-seed").value = String(item.seed);
        await generate({ restore: item });
      }
    });
    const remove = document.createElement("button");
    remove.textContent = "Remove";
    remove.addEventListener("click", () => {
      const previous = fleet.slice();
      fleet = fleet.filter((f) => f.key !== item.key);
      if (!persistFleet()) fleet = previous;
      syncFleetState();
      renderFleet();
    });
    actions.append(open, remove);
    article.append(name, meta, actions);
    list.append(article);
  }
}
function getBlueprint() {
  if (!vessel) return null;
  const d = vessel.dna;
  return {
    application: "KEEL",
    version: "3.0",
    source: "https://github.com/youssef22karam/keel",
    legendary: Boolean(d.legendary),
    pattern: d.legendary ? d.pinnedPattern : undefined,
    patternResolved: d.legendary ? d.legendPattern : undefined,
    house: d.legendary ? d.pinnedHouse : undefined,
    houseResolved: d.legendary ? d.palette?.id : undefined,
    archetype: d.legendary ? d.pinnedArch : undefined,
    archetypeResolved: d.legendary ? d.arch?.id : undefined,
    name: d.name,
    cost: d.cost,
    seed: d.seed,
    finish: d.finish,
    revision: d.revision,
    dna: d.id,
    units: "meters",
    specifications: {
      length: d.L,
      beam: d.B,
      draft: d.D,
      freeboard: d.F,
      displacement: d.displacement,
      cruisingSpeedKnots: d.speed,
      material: d.material,
      type: d.type,
    },
    parts: vessel.parts,
    equipment: [...vessel.equipment],
    geometry: vessel.report,
    conceptOnly: true,
  };
}
function download(data, name, type) {
  const blob = data instanceof Blob ? data : new Blob([data], { type }),
    url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
async function exportVessel(kind) {
  if (!vessel || exporting) return;
  exporting = true;
  closeMenus();
  const buttons = [...document.querySelectorAll("[data-export]")];
  buttons.forEach((b) => (b.disabled = true));
  $("generate-button").disabled = true;
  const slug = vessel.dna.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    name = `keel-${slug}-${vessel.dna.seed}`;
  try {
    if (kind === "png") {
      const image = captureCanvas(),
        c = image.getContext("2d"),
        s = image.width / 1200;
      c.save();
      c.scale(s, s);
      const darkBg = state.scene === "night" || state.scene === "twilight" || state.mode === "bridge";
      c.fillStyle = vessel.dna.legendary ? (darkBg ? "#f0d27a" : "#6b5016") : darkBg ? "#e3ead5" : "#516546";
      c.font = "600 25px Arial";
      c.fillText("KEEL", 25, image.height / s - 29);
      c.font = "10px monospace";
      const tag = vessel.dna.legendary
        ? `${vessel.dna.name.toUpperCase()} / L-${vessel.dna.seed} / LEGENDARY ATELIER`
        : `${vessel.dna.name.toUpperCase()} / K-${vessel.dna.seed}`;
      c.fillText(tag, 110, image.height / s - 32);
      c.restore();
      await new Promise((resolve, reject) =>
        image.toBlob((blob) => {
          if (!blob) {
            reject(new Error("PNG encoding failed."));
            return;
          }
          download(blob, name + ".png", "image/png");
          resolve();
        }, "image/png"),
      );
    } else if (kind === "json") download(JSON.stringify(getBlueprint(), null, 2), name + ".json", "application/json");
    else if (kind === "html") {
      const copy = document.documentElement.cloneNode(true);
      copy.querySelectorAll("#viewport > canvas").forEach((c) => c.remove());
      copy.querySelector("#vessel-cost").setAttribute("value", String(vessel.dna.cost));
      copy.querySelector("#vessel-seed").setAttribute("value", String(vessel.dna.seed));
      copy.setAttribute("data-keel-finish", vessel.dna.finish);
      copy.setAttribute("data-keel-refit", String(vessel.dna.revision));
      if (vessel.dna.legendary) copy.setAttribute("data-keel-mode", "legendary");
      else copy.removeAttribute("data-keel-mode");
      copy.querySelectorAll("dialog").forEach((d) => d.removeAttribute("open"));
      copy.querySelector("#loading").classList.remove("ready");
      copy.querySelector("#loading-title").textContent = "LAYING THE KEEL";
      copy.querySelector("#loading-detail").textContent = "A little mathematics. A lot of character.";
      copy.querySelector("#fleet-grid").replaceChildren();
      copy.querySelector("#toast").classList.remove("show");
      copy.querySelector("#generate-button").removeAttribute("disabled");
      copy.querySelectorAll("[data-export]").forEach((b) => b.removeAttribute("disabled"));
      copy.querySelector("#busy-indicator").setAttribute("hidden", "");
      download("<!DOCTYPE html>\n" + copy.outerHTML, "index.html", "text/html");
    } else if (kind === "glb") {
      toast("Preparing the complete 3D vessel...");
      const { GLTFExporter } = await import("three/addons/exporters/GLTFExporter.js");
      const clone = vessel.root.clone(true);
      clone.scale.setScalar(1);
      clone.traverse((o) => {
        if (o.name === "Removable fitted headliner and bridge roof") o.visible = true;
        if (o.isPointLight) {
          o.intensity /= vessel.dna.scale * vessel.dna.scale;
          o.distance /= vessel.dna.scale;
        }
      });
      clone.updateMatrixWorld(true);
      const data = await new GLTFExporter().parseAsync(clone, { binary: true, maxTextureSize: 1024, onlyVisible: true });
      download(data, name + ".glb", "model/gltf-binary");
    }
    toast(kind === "html" ? "One file. An entire shipyard." : "Your " + kind.toUpperCase() + " is ready.");
  } catch (error) {
    console.error("KEEL export:", error);
    toast("The export could not finish. Please try again; your vessel is unchanged.");
  } finally {
    exporting = false;
    buttons.forEach((b) => (b.disabled = false));
    $("generate-button").disabled = false;
  }
}
function closeMenus(except = null) {
  for (const id of ["export", "scene"])
    if (id !== except) {
      $(id + "-menu").hidden = true;
      $(id + "-button").setAttribute("aria-expanded", "false");
    }
}
function toggleMenu(id) {
  const open = $(id + "-menu").hidden;
  closeMenus(id);
  $(id + "-menu").hidden = !open;
  $(id + "-button").setAttribute("aria-expanded", String(open));
  if (open)
    $(id + "-menu")
      .querySelector("button")
      ?.focus();
}
function openDialog(id) {
  closeMenus();
  $(id).showModal();
  state.keys.clear();
  state.drag = null;
}
function closeDialog(id) {
  $(id).close();
}
function setMobileBrief(open) {
  document.body.classList.toggle("brief-open", open);
  $("mobile-brief").setAttribute("aria-expanded", String(open));
  if (open) $("vessel-cost").focus({ preventScroll: true });
}
function describeReport(report) {
  const lines = [
    `${report.meshes} render meshes / ${number.format(report.vertices)} vertices`,
    `${number.format(report.triangles)} triangles / finite transforms: PASS`,
    "",
  ];
  report.hulls.forEach((h, i) => {
    lines.push(`Hull ${i + 1}: ${h.vertices} vertices / ${h.faces} faces`, `        analytic normals / outward winding: PASS`);
  });
  lines.push(
    "",
    "One continuous deck floor: PASS",
    vessel?.dna?.legendary
      ? `Legendary PBR livery (${vessel.dna.legendPatternInfo.name} + packed ORM leaf map): PASS`
      : "Painted livery, no floating strakes: PASS",
    "Bridge footprint and camera bounds: PASS",
  );
  return lines.join("\n");
}
const raycaster = new THREE.Raycaster(),
  pointer = new THREE.Vector2(),
  hitInv = new THREE.Matrix4(),
  hitRay = new THREE.Ray(),
  hitPt = V();
function pickAction(e) {
  if (!vessel || state.mode !== "bridge") return null;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, (-(e.clientY - rect.top) / rect.height) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(vessel.hitTargets, true);
  let bestDist = hits.length ? hits[0].distance : Infinity,
    bestAction = null;
  if (hits.length) {
    let o = hits[0].object;
    while (o && !o.userData.action) o = o.parent;
    bestAction = o?.userData.action || null;
  }
  for (const hb of vessel.hitBoxes || []) {
    hitInv.copy(hb.parent.matrixWorld).invert();
    hitRay.copy(raycaster.ray).applyMatrix4(hitInv);
    if (hitRay.intersectBox(hb.box, hitPt)) {
      hitPt.applyMatrix4(hb.parent.matrixWorld);
      const d = hitPt.distanceTo(raycaster.ray.origin);
      if (d < bestDist) {
        bestDist = d;
        bestAction = hb.action;
      }
    }
  }
  return bestAction;
}
function activateAction(action) {
  if (!vessel) return;
  if (action === "radar") {
    const ranges = [1.5, 3, 6, 12, 24];
    vessel.radarRange = ranges[(ranges.indexOf(vessel.radarRange) + 1) % ranges.length];
    toast("Radar range / " + vessel.radarRange.toFixed(1) + " nautical miles.");
  } else if (action === "wheel") {
    vessel.steering += 0.24;
    if (vessel.steering > 0.9) vessel.steering = -0.72;
    toast("Helm / " + Math.abs(Math.round(vessel.steering * 30)) + " degrees " + (vessel.steering > 0 ? "starboard." : "port."));
  } else if (action === "throttle") {
    const powers = [0.2, 0.42, 0.7, 0.94],
      i = powers.findIndex((p) => Math.abs(p - vessel.throttle) < 0.03);
    vessel.throttle = powers[(i + 1) % powers.length];
    toast("Simulated engine power / " + Math.round(vessel.throttle * 100) + "%.");
  } else if (action === "door") {
    state.doorForced = !state.doorForced;
    toast(state.doorForced ? "Aft door held open." : "Aft door back in automatic mode.");
  } else if (action === "chart") {
    state.yaw = 0;
    state.pitch = -0.1;
    toast("Navigation view centered.");
  }
  vessel.drawDisplays(performance.now() * 0.001);
}
function bindUI() {
  $("brief-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (exporting) return;
    const ok = await generate({ random: true });
    if (ok) setMobileBrief(false);
  });
  $("randomize-button").addEventListener("click", () => {
    if (exporting) return;
    if (state.workspace === "legendary") {
      state.legPattern = "auto";
      state.legHouse = "auto";
      state.legArch = "auto";
      $("leg-pattern-select").value = "auto";
      $("leg-arch-select").value = "auto";
    }
    generate({ random: true });
  });
  $("seed-button").addEventListener("click", () => {
    if (!exporting) generate({ random: true });
  });
  document.querySelectorAll("[data-cost]").forEach((b) =>
    b.addEventListener("click", () => {
      if (exporting) return;
      $("vessel-cost").value = money.format(Number(b.dataset.cost));
      generate();
    }),
  );
  $("vessel-cost").addEventListener("input", () => {
    inputError();
    const n = $("vessel-cost").value.length;
    $("vessel-cost").style.fontSize = n > 16 ? "15px" : n > 12 ? "18px" : "21px";
  });
  $("vessel-seed").addEventListener("input", () => inputError());
  $("vessel-cost").addEventListener("blur", () => {
    try {
      $("vessel-cost").value = money.format(parseBudget($("vessel-cost").value));
    } catch {}
  });
  $("finish-select").addEventListener("change", () => {
    if (!exporting) generate({ preservePose: true });
  });
  $("refit-button").addEventListener("click", () => {
    if (!exporting) generate({ refit: true, preservePose: true });
  });
  $("rig-toggle").addEventListener("change", (e) => {
    state.rig = e.target.checked;
    if (vessel?.rigGroup) {
      vessel.rigGroup.visible = state.rig;
      vessel.bounds = visibleBounds(vessel.root);
      vessel.fitPoints = collectFitPoints(vessel.root, vessel.bounds);
      if (state.mode === "exterior") resetCamera();
    }
    if (renderer) renderer.shadowMap.needsUpdate = true;
  });
  $("rotate-toggle").addEventListener("change", (e) => {
    state.rotate = e.target.checked;
    if (controls) controls.autoRotate = state.rotate && state.mode === "exterior" && !reducedMotion;
    if (reducedMotion && state.rotate) toast("Slow orbit respects your reduced-motion preference.");
  });
  $("quality-toggle").addEventListener("change", (e) => {
    state.quality = e.target.checked;
    applyEnvironment();
  });
  $("exterior-button").addEventListener("click", () => setView("exterior"));
  $("bridge-button").addEventListener("click", () => setView("bridge"));
  $("bridge-tour-button").addEventListener("click", cycleBridgeView);
  $("reset-button").addEventListener("click", () => resetCamera());
  $("wireframe-button").addEventListener("click", () => setWireframe(!state.wireframe));
  $("dimension-button").addEventListener("click", () => setDimensions(!state.dimensions));
  $("roof-button").addEventListener("click", () => setRoof(!state.roof));
  $("cabin-light-button").addEventListener("click", () => {
    state.lights = !state.lights;
    $("cabin-light-button").setAttribute("aria-pressed", String(state.lights));
    applyEnvironment();
  });
  $("fullscreen-button").addEventListener("click", async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (viewport.requestFullscreen) await viewport.requestFullscreen();
      else toast("Fullscreen is not available in this browser.");
    } catch {
      toast("Fullscreen is blocked by this browser.");
    }
  });
  $("scene-button").addEventListener("click", () => toggleMenu("scene"));
  $("export-button").addEventListener("click", () => toggleMenu("export"));
  document.querySelectorAll("[data-scene]").forEach((b) =>
    b.addEventListener("click", () => {
      state.scene = b.dataset.scene;
      closeMenus();
      applyEnvironment();
    }),
  );
  document.querySelectorAll("[data-export]").forEach((b) => b.addEventListener("click", () => exportVessel(b.dataset.export)));
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".export-wrap") && !e.target.closest(".scene-wrap")) closeMenus();
  });
  $("help-button").addEventListener("click", () => openDialog("help-dialog"));
  $("fleet-button").addEventListener("click", () => {
    renderFleet();
    openDialog("fleet-dialog");
  });
  $("studio-tab").addEventListener("click", () => {
    $("fleet-dialog").close();
    setMobileBrief(false);
    if (!exporting) setWorkspace("studio");
  });
  $("legendary-tab").addEventListener("click", () => {
    $("fleet-dialog").close();
    setMobileBrief(false);
    if (!exporting) setWorkspace("legendary");
  });
  $("save-button").addEventListener("click", saveVessel);
  document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => b.closest("dialog").close()));
  document.querySelectorAll("dialog").forEach((d) => {
    d.addEventListener("click", (e) => {
      if (e.target !== d) return;
      const r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
    });
    d.addEventListener("close", () => state.keys.clear());
  });
  $("mobile-brief").addEventListener("click", () => setMobileBrief(!document.body.classList.contains("brief-open")));
  $("mobile-scrim").addEventListener("click", () => setMobileBrief(false));
  $("validate-button").addEventListener("click", () => {
    if (!vessel) return;
    try {
      $("validation-output").textContent = describeReport(validateGeometry(vessel));
    } catch (e) {
      $("validation-output").textContent = "CHECK FAILED\n" + e.message;
    }
    openDialog("validation-dialog");
  });
  $("run-tests-button").addEventListener("click", async () => {
    const b = $("run-tests-button");
    b.disabled = true;
    $("validation-output").textContent = "Checking deterministic DNA and building every price-tier boundary...";
    try {
      const result = await runSelfTests({
        onProgress: (p) =>
          ($("validation-output").textContent =
            `BUILD ${p.done + 1} / ${p.total}\n$${money.format(p.cost)} / SEED ${p.seed}\n\nChecking hull topology, tube seams, and the furnished bridge...`),
      });
      $("validation-output").textContent =
        `${result.parameters.parameterCases} deterministic DNA cases: PASS\n${result.geometry.length} complete cross-tier builds: PASS\n\n` +
        result.geometry.map((x) => "$" + money.format(x.cost) + " / seed " + x.seed + " / closed: PASS").join("\n") +
        "\n\n" +
        describeReport(validateGeometry(vessel));
    } catch (e) {
      console.error("KEEL self-test:", e);
      $("validation-output").textContent = "CHECK FAILED\n" + e.message;
    } finally {
      b.disabled = false;
    }
  });
  let press = null;
  renderer.domElement.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    press = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: 0 };
    if (state.mode === "bridge") {
      state.drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
      renderer.domElement.setPointerCapture(e.pointerId);
      $("model-annotation").classList.remove("show");
    }
  });
  renderer.domElement.addEventListener("pointermove", (e) => {
    if (press && e.pointerId === press.id) press.moved = Math.max(press.moved, Math.hypot(e.clientX - press.x, e.clientY - press.y));
    if (state.drag && e.pointerId === state.drag.id && state.mode === "bridge") {
      const dx = e.clientX - state.drag.x,
        dy = e.clientY - state.drag.y;
      state.yaw -= dx * 0.0038;
      state.pitch = clamp(state.pitch - dy * 0.0035, -1.18, 1.05);
      state.drag.x = e.clientX;
      state.drag.y = e.clientY;
      return;
    }
    const action = pickAction(e),
      annotation = $("model-annotation");
    renderer.domElement.style.cursor = action ? "pointer" : "grab";
    if (action) {
      const labels = {
          radar: "Radar / click to change range",
          wheel: "Helm / click to steer",
          throttle: "Twin engines / adjust simulated power",
          chart: "Chartplotter / center your view",
          door: "Aft door / hold open",
        },
        rect = viewport.getBoundingClientRect();
      annotation.textContent = labels[action] || "";
      annotation.style.left = clamp(e.clientX - rect.left, 110, rect.width - 110) + "px";
      annotation.style.top = Math.max(150, e.clientY - rect.top - 31) + "px";
      annotation.classList.add("show");
    } else annotation.classList.remove("show");
  });
  renderer.domElement.addEventListener("pointerup", (e) => {
    if (press && e.pointerId === press.id && press.moved < 6) activateAction(pickAction(e));
    press = null;
    state.drag = null;
    if (renderer.domElement.hasPointerCapture(e.pointerId)) renderer.domElement.releasePointerCapture(e.pointerId);
  });
  renderer.domElement.addEventListener("pointercancel", () => {
    press = null;
    state.drag = null;
  });
  renderer.domElement.addEventListener("pointerleave", () => {
    $("model-annotation").classList.remove("show");
  });
  renderer.domElement.addEventListener(
    "wheel",
    (e) => {
      if (state.mode !== "bridge") return;
      e.preventDefault();
      camera.fov = clamp(camera.fov + e.deltaY * 0.016, 49, 82);
      camera.updateProjectionMatrix();
    },
    { passive: false },
  );
  document.querySelectorAll("[data-walk]").forEach((b) => {
    b.style.touchAction = "none";
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      state.keys.add(b.dataset.walk);
      b.setPointerCapture(e.pointerId);
    });
    const release = () => state.keys.delete(b.dataset.walk);
    b.addEventListener("pointerup", release);
    b.addEventListener("pointercancel", release);
    b.addEventListener("lostpointercapture", release);
  });
  window.addEventListener("keydown", (e) => {
    const tag = document.activeElement?.tagName;
    if (
      ["INPUT", "SELECT", "TEXTAREA"].includes(tag) ||
      document.activeElement?.isContentEditable ||
      document.querySelector("dialog[open]")
    )
      return;
    const k = e.key.toLowerCase();
    if (state.mode === "bridge" && ["w", "a", "s", "d", "shift", "arrowleft", "arrowright", "arrowup", "arrowdown"].includes(k)) {
      state.keys.add(k);
      e.preventDefault();
      return;
    }
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (k === "b") {
      e.preventDefault();
      setView(state.mode === "bridge" ? "exterior" : "bridge");
    } else if (k === "r") resetCamera();
    else if (k === "v") cycleBridgeView();
    else if (k === "n" && !exporting) generate({ random: true });
    else if (k === "d") setDimensions(!state.dimensions);
    else if (k === "w") setWireframe(!state.wireframe);
    else if (k === "o") setRoof(!state.roof);
    else if (k === "l") {
      state.lights = !state.lights;
      $("cabin-light-button").setAttribute("aria-pressed", String(state.lights));
      applyEnvironment();
    } else if (k === "e") activateAction("door");
    else if (k === "escape") {
      setMobileBrief(false);
      closeMenus();
    }
  });
  window.addEventListener("keyup", (e) => state.keys.delete(e.key.toLowerCase()));
  window.addEventListener("blur", () => {
    state.keys.clear();
    state.drag = null;
    press = null;
  });
  document.addEventListener("visibilitychange", () => {
    state.keys.clear();
    lastTime = 0;
  });
  viewport.addEventListener("dragover", (e) => {
    if (e.dataTransfer.types.includes("Files")) e.preventDefault();
  });
  viewport.addEventListener("drop", async (e) => {
    e.preventDefault();
    if (exporting) return;
    const file = e.dataTransfer.files[0];
    if (!file || !file.name.toLowerCase().endsWith(".json")) {
      toast("Drop a KEEL .json blueprint to restore a vessel.");
      return;
    }
    if (file.size > 2000000) {
      toast("That blueprint is too large.");
      return;
    }
    try {
      const data = JSON.parse(await file.text());
      if (data.application !== "KEEL") throw new Error("Not a KEEL blueprint.");
      const cost = parseBudget(data.cost),
        seed = Number(data.seed);
      if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295) throw new Error("Invalid seed.");
      if (Boolean(data.legendary) !== (state.workspace === "legendary")) {
        await setWorkspace(data.legendary ? "legendary" : "studio", { customRestore: { ...data, cost, seed } });
      } else {
        $("vessel-cost").value = String(cost);
        $("vessel-seed").value = String(seed);
        await generate({ restore: data });
      }
    } catch {
      toast("That file is not a valid KEEL design blueprint.");
    }
  });
}
function cleanup() {
  if (disposed) return;
  disposed = true;
  cancelAnimationFrame(animationId);
  clearTimeout(toastTimer);
  clearTimeout(window.keelWatchdog);
  resizeObserver?.disconnect();
  controls?.dispose();
  disposeVessel(vessel);
  disposeDimensions();
  if (scene) {
    const geos = new Set(),
      mats = new Set(),
      tex = new Set();
    scene.traverse((o) => {
      if (o.geometry) geos.add(o.geometry);
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => mats.add(m));
      o.shadow?.map?.dispose();
    });
    for (const m of mats) {
      for (const v of Object.values(m)) if (v?.isTexture) tex.add(v);
      m.dispose();
    }
    geos.forEach((g) => g.dispose());
    tex.forEach((t) => t.dispose());
  }
  environmentTarget?.dispose();
  if (composer) {
    composer.passes.forEach((p) => p.dispose?.());
    composer.dispose();
  }
  renderer?.dispose();
}
window.addEventListener("pagehide", (e) => {
  if (!e.persisted) cleanup();
});
window.keel = {
  validateDNA,
  runSelfTests,
  validateGeometry: () => (vessel ? validateGeometry(vessel) : null),
  inspect: () =>
    vessel
      ? {
          name: vessel.dna.name,
          dna: vessel.dna.id,
          brief: { cost: vessel.dna.cost, seed: vessel.dna.seed, finish: vessel.dna.finish, revision: vessel.dna.revision },
          geometry: vessel.report,
        }
      : null,
  getBlueprint,
  generate: async (cost, seed, options = {}) => {
    if (exporting) return false;
    $("vessel-cost").value = String(cost);
    $("vessel-seed").value = String(seed);
    return generate({ restore: options });
  },
  setView,
  setWorkspace,
  auditLegendary: (seeds = [88421]) => {
    const out = { models: 0, maxTris: 0, maxMeshes: 0, dirty: [], blind: [], fails: [] };
