import { cityMap } from "./routing.js";
import { patientTree } from "./records.js";
import { dispatcher } from "./dispatch.js";

document.addEventListener("DOMContentLoaded", () => {
  const tabAddPatient = document.getElementById("tab-add-patient");
  const tabAddVisit = document.getElementById("tab-add-visit");
  const patientForm = document.getElementById("patient-form");
  const pIdInput = document.getElementById("p-id");
  const pAgeInput = document.getElementById("p-age");
  const pNameInput = document.getElementById("p-name");
  const pCondInput = document.getElementById("p-condition");
  const btnPatientSubmit = document.getElementById("btn-patient-submit");
  const btnUndo = document.getElementById("btn-undo");
  const pSearchInput = document.getElementById("p-search");
  const btnSearch = document.getElementById("btn-search");
  const btnClearSearch = document.getElementById("btn-clear-search");
  const patientTableBody = document.getElementById("patient-table-body");

  const routeFromSelect = document.getElementById("route-from");
  const routeToSelect = document.getElementById("route-to");
  const btnFindRoute = document.getElementById("btn-find-route");
  const btnResetRoads = document.getElementById("btn-reset-roads");
  const routeSummaryBanner = document.getElementById("route-summary");

  const svgEdgesGroup = document.getElementById("map-edges");
  const svgNodesGroup = document.getElementById("map-nodes");
  const svgAmbulancesGroup = document.getElementById("map-ambulances");

  const emergencyForm = document.getElementById("emergency-form");
  const ePatientSelect = document.getElementById("e-patient-select");
  const eLocationSelect = document.getElementById("e-location");
  const eSeveritySelect = document.getElementById("e-severity");
  const btnDispatchNext = document.getElementById("btn-dispatch-next");
  const heapList = document.getElementById("heap-list");
  const resourceStatus = document.getElementById("resource-status");
  const bedQueueList = document.getElementById("bed-queue-list");

  const btnExportTxt = document.getElementById("btn-export-txt");
  const fileImportTxt = document.getElementById("file-import-txt");
  const btnDemo = document.getElementById("btn-demo");
  const btnToggleDsa = document.getElementById("btn-toggle-dsa");
  const btnCloseDsa = document.getElementById("btn-close-drawer");
  const dsaDrawer = document.getElementById("dsa-drawer");

  const debugAvl = document.getElementById("debug-avl");
  const debugHeap = document.getElementById("debug-heap");
  const debugQueue = document.getElementById("debug-queue");
  const debugHash = document.getElementById("debug-hash");

  let patientMode = "add"; // "add" | "update"
  let highlightedPath = [];
  let lastManualQuery = null;
  let highlightedPatientId = null;
  let activeAnimationTimer = null;
  let animatedAmbulancePos = null; // { ambId, x, y }

  function setBanner(html, tone = "info") {
    routeSummaryBanner.className = "route-banner";
    if (tone === "error") routeSummaryBanner.classList.add("banner-error");
    else if (tone === "success") routeSummaryBanner.classList.add("banner-success");
    routeSummaryBanner.innerHTML = html;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function setPatientMode(mode) {
    patientMode = mode;
    if (mode === "add") {
      tabAddPatient.classList.add("active");
      tabAddVisit.classList.remove("active");
      pAgeInput.required = true;
      pNameInput.required = true;
      pNameInput.placeholder = "Full Name";
      pAgeInput.placeholder = "Age";
      pCondInput.placeholder = "Initial Medical History / Note";
      btnPatientSubmit.textContent = "Insert Patient";
    } else {
      tabAddVisit.classList.add("active");
      tabAddPatient.classList.remove("active");
      pAgeInput.required = false;
      pNameInput.required = false;
      pNameInput.placeholder = "New Name (optional)";
      pAgeInput.placeholder = "New Age (optional)";
      pCondInput.placeholder = "Visit / Follow-up History Note";
      btnPatientSubmit.textContent = "Save Update / Note";
    }
  }

  function populateLocationDropdowns() {
    const selects = [routeFromSelect, routeToSelect, eLocationSelect];
    selects.forEach((sel) => {
      sel.innerHTML = "";
      cityMap.locations.forEach((loc) => {
        const opt = document.createElement("option");
        opt.value = loc.id;
        opt.textContent = `${loc.id}. ${loc.name}`;
        sel.appendChild(opt);
      });
    });

    // Defaults: F-6 (0) -> PIMS Hospital (20)
    routeFromSelect.value = "0";
    routeToSelect.value = "20";
    eLocationSelect.value = "8";
  }

  function syncEmergencyPatientDropdown() {
    const previousSelection = ePatientSelect.value;
    const allPatients = patientTree.getAllPatients();
    ePatientSelect.innerHTML = `<option value="">-- Select Registered Patient --</option>`;

    allPatients.forEach((p) => {
      const opt = document.createElement("option");
      opt.value = p.id;
      opt.textContent = `#${p.id} — ${p.name} (${p.age}y)`;
      ePatientSelect.appendChild(opt);
    });

    if (previousSelection && allPatients.some((p) => String(p.id) === previousSelection)) {
      ePatientSelect.value = previousSelection;
    }
  }

  function renderPatients() {
    const allPatients = patientTree.getAllPatients();
    patientTableBody.innerHTML = "";

    if (allPatients.length === 0) {
      patientTableBody.innerHTML = `<tr><td colspan="4" class="empty-cell">No patients in AVL Tree.</td></tr>`;
      syncEmergencyPatientDropdown();
      return;
    }

    allPatients.forEach((p) => {
      const tr = document.createElement("tr");
      if (highlightedPatientId === p.id) {
        tr.className = "row-highlight";
      }

      const historyText = p.history || "none";
      tr.innerHTML = `
        <td><strong>#${p.id}</strong></td>
        <td title="Height: ${p.height} | Balance: ${p.balanceFactor}">${escapeHtml(p.name)} <span class="text-muted text-xs">(${p.age}y)</span></td>
        <td class="text-xs" title="${escapeHtml(historyText)}">${escapeHtml(historyText)}</td>
        <td class="text-right">
          <button type="button" class="btn btn-danger btn-xs" data-delete-id="${p.id}" title="Delete from AVL Tree">✕</button>
        </td>
      `;
      patientTableBody.appendChild(tr);
    });

    patientTableBody.querySelectorAll("[data-delete-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.getAttribute("data-delete-id"));
        const res = patientTree.remove(id);
        if (highlightedPatientId === id) highlightedPatientId = null;
        setBanner(escapeHtml(res.message), res.success ? "info" : "error");
        refreshAllUI();
      });
    });

    syncEmergencyPatientDropdown();
  }

  function isEdgeInHighlightedPath(u, v) {
    if (!highlightedPath || highlightedPath.length < 2) return false;
    for (let i = 0; i < highlightedPath.length - 1; i++) {
      const a = highlightedPath[i];
      const b = highlightedPath[i + 1];
      if ((a === u && b === v) || (a === v && b === u)) return true;
    }
    return false;
  }

  function renderMap() {
    svgEdgesGroup.innerHTML = "";
    svgNodesGroup.innerHTML = "";
    svgAmbulancesGroup.innerHTML = "";

    const svgNS = "http://www.w3.org/2000/svg";
    const fromId = Number(routeFromSelect.value);
    const toId = Number(routeToSelect.value);

    // 1. Render Edges
    cityMap.roads.forEach((road) => {
      const fromLoc = cityMap.getLocationById(road.from);
      const toLoc = cityMap.getLocationById(road.to);
      if (!fromLoc || !toLoc) return;

      const line = document.createElementNS(svgNS, "line");
      line.setAttribute("x1", fromLoc.x);
      line.setAttribute("y1", fromLoc.y);
      line.setAttribute("x2", toLoc.x);
      line.setAttribute("y2", toLoc.y);

      let cls = "road-edge";
      if (road.isBlocked) cls += " blocked";
      else if (isEdgeInHighlightedPath(road.from, road.to)) cls += " active-route";
      line.setAttribute("class", cls);

      line.addEventListener("click", () => {
        const updated = cityMap.toggleRoadBlock(road.from, road.to);
        handleRoadblockChange(updated, fromLoc, toLoc);
      });

      const title = document.createElementNS(svgNS, "title");
      title.textContent = `${fromLoc.name} ↔ ${toLoc.name} (${road.distance} km) — Click to ${road.isBlocked ? "Unblock" : "Block"}`;
      line.appendChild(title);
      svgEdgesGroup.appendChild(line);

      const midX = (fromLoc.x + toLoc.x) / 2;
      const midY = (fromLoc.y + toLoc.y) / 2 - 4;
      const label = document.createElementNS(svgNS, "text");
      label.setAttribute("x", midX);
      label.setAttribute("y", midY);
      label.setAttribute("text-anchor", "middle");
      label.setAttribute("class", road.isBlocked ? "road-label blocked-text" : "road-label");
      label.textContent = road.isBlocked ? "BLOCKED" : `${road.distance}k`;
      svgEdgesGroup.appendChild(label);
    });

    // 2. Render Nodes
    cityMap.locations.forEach((loc) => {
      const g = document.createElementNS(svgNS, "g");
      g.setAttribute("class", "node-group");

      const circle = document.createElementNS(svgNS, "circle");
      circle.setAttribute("cx", loc.x);
      circle.setAttribute("cy", loc.y);
      circle.setAttribute("r", loc.type === "hospital" ? "10" : "7.5");

      let circleClass = `node-circle ${loc.type === "hospital" ? "hospital" : "sector"}`;
      if (loc.id === fromId) circleClass += " endpoint-from";
      if (loc.id === toId) circleClass += " endpoint-to";
      circle.setAttribute("class", circleClass);

      // Click = Set Destination (To) & Emergency Place | Shift+Click = Set Origin (From)
      g.addEventListener("click", (e) => {
        if (e.shiftKey) {
          routeFromSelect.value = String(loc.id);
          setBanner(`Origin set to <strong>${escapeHtml(loc.name)}</strong>.`);
        } else {
          routeToSelect.value = String(loc.id);
          eLocationSelect.value = String(loc.id);
          setBanner(`Destination &amp; Emergency location set to <strong>${escapeHtml(loc.name)}</strong>.`);
        }
        renderMap();
      });

      const title = document.createElementNS(svgNS, "title");
      title.textContent =
        loc.type === "hospital"
          ? `${loc.name} (Beds: ${loc.freeBeds}/${loc.totalBeds}) — Click: To | Shift+Click: From`
          : `${loc.name} — Click: To | Shift+Click: From`;
      g.appendChild(title);

      const text = document.createElementNS(svgNS, "text");
      text.setAttribute("x", loc.x);
      text.setAttribute("y", loc.y + (loc.type === "hospital" ? 21 : 18));
      text.setAttribute("text-anchor", "middle");
      text.setAttribute("class", "node-label");
      text.textContent =
        loc.type === "hospital"
          ? `${loc.name.replace(" Hospital", "")} [${loc.freeBeds}/${loc.totalBeds}]`
          : loc.name;

      g.appendChild(circle);
      g.appendChild(text);
      svgNodesGroup.appendChild(g);
    });

    // 3. Render Ambulances (supports step-by-step path animation)
    dispatcher.ambulances.forEach((amb, idx) => {
      const loc = cityMap.getLocationById(amb.place);
      if (!loc) return;

      let drawX = loc.x + (idx % 2 === 0 ? -16 : 16);
      let drawY = loc.y - 14;

      if (animatedAmbulancePos && animatedAmbulancePos.ambId === amb.id) {
        drawX = animatedAmbulancePos.x;
        drawY = animatedAmbulancePos.y - 14;
      }

      const badge = document.createElementNS(svgNS, "rect");
      badge.setAttribute("x", drawX - 21);
      badge.setAttribute("y", drawY - 9);
      badge.setAttribute("width", "42");
      badge.setAttribute("height", "14");
      badge.setAttribute("rx", "4");
      badge.setAttribute("class", `amb-badge ${amb.available ? "avail" : "busy"}`);

      const label = document.createElementNS(svgNS, "text");
      label.setAttribute("x", drawX);
      label.setAttribute("y", drawY + 1.5);
      label.setAttribute("text-anchor", "middle");
      label.setAttribute("class", "amb-text");
      label.textContent = amb.label;

      svgAmbulancesGroup.appendChild(badge);
      svgAmbulancesGroup.appendChild(label);
    });
  }

  function animateAmbulanceAlongPath(ambId, nodePath, onComplete) {
    if (activeAnimationTimer) {
      clearInterval(activeAnimationTimer);
      activeAnimationTimer = null;
    }

    if (!nodePath || nodePath.length < 2) {
      animatedAmbulancePos = null;
      if (onComplete) onComplete();
      return;
    }

    let stepIndex = 0;
    const startLoc = cityMap.getLocationById(nodePath[0]);
    if (startLoc) {
      animatedAmbulancePos = { ambId, x: startLoc.x, y: startLoc.y };
      renderMap();
    }

    activeAnimationTimer = setInterval(() => {
      stepIndex++;
      if (stepIndex >= nodePath.length) {
        clearInterval(activeAnimationTimer);
        activeAnimationTimer = null;
        animatedAmbulancePos = null;
        if (onComplete) onComplete();
        return;
      }

      const nextLoc = cityMap.getLocationById(nodePath[stepIndex]);
      if (nextLoc) {
        animatedAmbulancePos = { ambId, x: nextLoc.x, y: nextLoc.y };
        renderMap();
      }
    }, 350);
  }

  function handleRoadblockChange(road, fromLoc, toLoc) {
    const statusText = road.isBlocked ? "BLOCKED" : "UNBLOCKED";

    if (lastManualQuery) {
      const result = cityMap.findRoute(lastManualQuery.fromId, lastManualQuery.toId);
      if (result.found) {
        highlightedPath = result.path;
        setBanner(
          `Road <strong>${escapeHtml(fromLoc.name)} ↔ ${escapeHtml(toLoc.name)}</strong> ${statusText}. Recalculated: <strong>${result.pathNames.join(" → ")}</strong> (${result.distanceKm} km, ~${result.etaMinutes} min).`
        );
      } else {
        highlightedPath = [];
        setBanner(
          `Road <strong>${escapeHtml(fromLoc.name)} ↔ ${escapeHtml(toLoc.name)}</strong> ${statusText}. No valid path remains between selected nodes!`,
          "error"
        );
      }
    } else {
      setBanner(
        `Road <strong>${escapeHtml(fromLoc.name)} ↔ ${escapeHtml(toLoc.name)}</strong> is now <strong>${statusText}</strong>.`
      );
    }

    refreshAllUI();
  }

  function renderDispatchPanel() {
    // 1. Min-Heap Requests
    const sorted = dispatcher.requests.getSortedSnapshot();
    heapList.innerHTML = "";

    if (sorted.length === 0) {
      heapList.innerHTML = `<div class="pill-item empty-pill">No pending emergency requests</div>`;
    } else {
      sorted.forEach((req, idx) => {
        const div = document.createElement("div");
        div.className = `pill-item sev-${req.severity}`;
        div.innerHTML = `
          <span><strong>#${idx + 1} [Sev ${req.severity}]</strong> #${req.patientId} ${escapeHtml(req.patientName)} <span class="text-muted text-xs">@ ${escapeHtml(req.placeName)}</span></span>
          <span class="text-muted text-xs">${req.timestamp}</span>
        `;
        heapList.appendChild(div);
      });
    }

    // 2. Ambulances & Hospitals
    resourceStatus.innerHTML = "";

    dispatcher.ambulances.forEach((amb) => {
      const card = document.createElement("div");
      card.className = "resource-card";
      card.innerHTML = `
        <div class="card-row">
          <strong>${escapeHtml(amb.label)}</strong>
          <span class="${amb.available ? "text-success" : "text-warning"} text-xs">● ${amb.available ? "Available" : "Busy"}</span>
        </div>
        <div class="card-row">
          <span class="text-muted text-xs">@ ${escapeHtml(cityMap.placeName(amb.place))}</span>
          ${
            !amb.available
              ? `<button type="button" class="btn btn-secondary btn-xs" data-free-amb="${amb.id}" title="Mark ambulance returned">Return</button>`
              : ""
          }
        </div>
      `;
      resourceStatus.appendChild(card);
    });

    dispatcher.hospitals.forEach((hosp, hospIdx) => {
      const card = document.createElement("div");
      card.className = "resource-card hospital-card";
      card.innerHTML = `
        <div class="card-row">
          <strong class="text-hospital">${escapeHtml(hosp.name.replace(" Hospital", ""))}</strong>
          <span>Beds: <strong>${hosp.freeBeds}/${hosp.totalBeds}</strong></span>
        </div>
        <div class="card-row">
          <span class="text-muted text-xs">${hosp.freeBeds === 0 ? "FULL" : "Open"}</span>
          <button type="button" class="btn btn-secondary btn-xs" data-discharge-hosp="${hospIdx}" title="Discharge 1 patient &amp; free bed">Discharge</button>
        </div>
      `;
      resourceStatus.appendChild(card);
    });

    resourceStatus.querySelectorAll("[data-free-amb]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ambId = Number(btn.getAttribute("data-free-amb"));
        const res = dispatcher.freeAmbulance(ambId);
        setBanner(escapeHtml(res.message), res.success ? "success" : "error");
        refreshAllUI();
      });
    });

    resourceStatus.querySelectorAll("[data-discharge-hosp]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const hospIdx = Number(btn.getAttribute("data-discharge-hosp"));
        const res = dispatcher.dischargeByHospital(hospIdx);
        if (res.admittedFromQueue && res.transferRoute && res.transferRoute.found) {
          highlightedPath = res.transferRoute.path;
        }
        setBanner(escapeHtml(res.message), res.success ? "success" : "info");
        refreshAllUI();
      });
    });

    // 3. Bed FIFO Queue
    const waiting = dispatcher.bedQueue.toArray();
    bedQueueList.innerHTML = "";

    if (waiting.length === 0) {
      bedQueueList.innerHTML = `<div class="pill-item empty-pill">Waitlist queue empty</div>`;
    } else {
      waiting.forEach((item, idx) => {
        const div = document.createElement("div");
        div.className = `pill-item sev-${item.severity}`;
        div.innerHTML = `
          <span><strong>Queue #${idx + 1}:</strong> #${item.patientId} ${escapeHtml(item.patientName)} <span class="text-muted text-xs">(Sev ${item.severity} @ ${escapeHtml(item.placeName)})</span></span>
          <span class="text-muted text-xs">${item.enqueuedAt}</span>
        `;
        bedQueueList.appendChild(div);
      });
    }
  }

  function renderDsaInternals() {
    debugAvl.textContent = patientTree.getDebugString();
    debugHeap.textContent = dispatcher.requests.getDebugString();
    debugQueue.textContent = dispatcher.bedQueue.getDebugString();
    debugHash.textContent = cityMap.table.getDebugString();
  }

  function refreshAllUI() {
    renderPatients();
    renderMap();
    renderDispatchPanel();
    renderDsaInternals();
  }

  // Event Listeners
  tabAddPatient.addEventListener("click", () => setPatientMode("add"));
  tabAddVisit.addEventListener("click", () => setPatientMode("update"));

  patientForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const id = Number(pIdInput.value);
    const age = pAgeInput.value !== "" ? Number(pAgeInput.value) : "";
    const name = pNameInput.value.trim();
    const note = pCondInput.value.trim();

    let res;
    if (patientMode === "add") {
      res = patientTree.insert({ id, name, age, history: note });
    } else {
      res = patientTree.updateAndAddVisit(id, { name, age, note });
    }

    setBanner(escapeHtml(res.message), res.success ? "success" : "error");
    if (res.success) {
      highlightedPatientId = id;
      patientForm.reset();
      refreshAllUI();
    }
  });

  btnUndo.addEventListener("click", () => {
    const res = patientTree.undo();
    highlightedPatientId = null;
    setBanner(escapeHtml(res.message), res.success ? "info" : "error");
    refreshAllUI();
  });

  btnSearch.addEventListener("click", () => {
    const queryId = Number(pSearchInput.value);
    if (!queryId) {
      highlightedPatientId = null;
      renderPatients();
      return;
    }

    const found = patientTree.search(queryId);
    if (found) {
      highlightedPatientId = found.id;
      setBanner(
        `AVL Search O(log n): Found <strong>#${found.id} ${escapeHtml(found.name)}</strong> (${found.age}y) — History: <em>${escapeHtml(found.history || "none")}</em>.`,
        "success"
      );
    } else {
      highlightedPatientId = null;
      setBanner(`AVL Search O(log n): Patient ID #${queryId} not found.`, "error");
    }
    renderPatients();
  });

  btnClearSearch.addEventListener("click", () => {
    pSearchInput.value = "";
    highlightedPatientId = null;
    renderPatients();
  });

  btnFindRoute.addEventListener("click", () => {
    const fromId = Number(routeFromSelect.value);
    const toId = Number(routeToSelect.value);
    lastManualQuery = { fromId, toId };

    const result = cityMap.findRoute(fromId, toId);
    if (result.found) {
      highlightedPath = result.path;
      setBanner(
        `Shortest Path: <strong>${result.pathNames.join(" → ")}</strong> | Distance: <strong>${result.distanceKm} km</strong> | ETA: <strong>~${result.etaMinutes} min</strong>.`,
        "success"
      );
    } else {
      highlightedPath = [];
      setBanner("No route found — all connecting roads are currently blocked.", "error");
    }
    renderMap();
  });

  btnResetRoads.addEventListener("click", () => {
    cityMap.resetAllRoadblocks();
    if (lastManualQuery) {
      const res = cityMap.findRoute(lastManualQuery.fromId, lastManualQuery.toId);
      highlightedPath = res.found ? res.path : [];
    }
    setBanner("All roadblocks cleared on Islamabad map.");
    refreshAllUI();
  });

  emergencyForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const patientId = Number(ePatientSelect.value);
    const place = Number(eLocationSelect.value);
    const severity = Number(eSeveritySelect.value);

    if (!patientId) {
      setBanner("Select a registered patient from the AVL Tree first.", "error");
      return;
    }

    const res = dispatcher.addRequest({ patientId, severity, place });
    setBanner(escapeHtml(res.message), res.success ? "info" : "error");
    if (res.success) {
      refreshAllUI();
    }
  });

  btnDispatchNext.addEventListener("click", () => {
    lastManualQuery = null;
    const outcome = dispatcher.dispatchNext();
    if (!outcome.success) {
      setBanner(escapeHtml(outcome.message), "error");
      return;
    }

    highlightedPath = outcome.combinedPath || [];
    setBanner(`<strong>DISPATCHED:</strong> ${escapeHtml(outcome.message)}`, "success");
    refreshAllUI();

    animateAmbulanceAlongPath(outcome.ambulance.id, outcome.combinedPath, () => {
      renderMap();
    });
  });

  btnExportTxt.addEventListener("click", () => {
    const content = patientTree.exportPatientsTxt();
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "patients.txt";
    a.click();
    URL.revokeObjectURL(url);
    setBanner("Exported AVL Tree records to <strong>patients.txt</strong>.");
  });

  fileImportTxt.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const res = patientTree.importPatientsTxt(evt.target.result);
      highlightedPatientId = null;
      setBanner(escapeHtml(res.message), "success");
      refreshAllUI();
      fileImportTxt.value = "";
    };
    reader.readAsText(file);
  });

  btnToggleDsa.addEventListener("click", () => {
    const isHidden = dsaDrawer.classList.toggle("hidden");
    btnToggleDsa.textContent = isHidden ? "Inspect DSA Internals" : "Hide DSA Internals";
    renderDsaInternals();
  });

  btnCloseDsa.addEventListener("click", () => {
    dsaDrawer.classList.add("hidden");
    btnToggleDsa.textContent = "Inspect DSA Internals";
  });

  btnDemo.addEventListener("click", () => {
    if (!patientTree.isEmpty()) {
      const confirmed = window.confirm(
        "Loading the demo scenario will replace current patients, requests, and roadblocks. Continue?"
      );
      if (!confirmed) return;
    }

    patientTree.clearAll();
    cityMap.resetAllRoadblocks();
    dispatcher.resetAll();

    // Populate patients matching C++ schema
    patientTree.insert({ id: 104, name: "Tariq Mehmood", age: 45, history: "Chest pain" });
    patientTree.insert({ id: 102, name: "Ayesha Khan", age: 29, history: "Fractured radius" });
    patientTree.insert({ id: 108, name: "Zafar Iqbal", age: 62, history: "Hypertension" });
    patientTree.insert({ id: 101, name: "Bilal Ahmed", age: 19, history: "Acute asthma" });
    patientTree.insert({ id: 106, name: "Sanaullah", age: 34, history: "Migraine" });

    // Block G-8 (7) <-> PIMS Hospital (20) direct 1 km road to force reroute via F-8 (2)
    cityMap.setBlocked(7, 20, true);

    // Log requests of varying severities (1 = Critical, 5 = Least)
    dispatcher.addRequest({ patientId: 104, severity: 3, place: 8 });  // Tariq @ G-9 (Sev 3)
    dispatcher.addRequest({ patientId: 101, severity: 1, place: 10 }); // Bilal @ G-11 (Sev 1 Critical)
    dispatcher.addRequest({ patientId: 102, severity: 2, place: 18 }); // Ayesha @ Blue Area (Sev 2)

    lastManualQuery = { fromId: 7, toId: 20 };
    const reroute = cityMap.findRoute(7, 20);
    highlightedPath = reroute.found ? reroute.path : [];

    dsaDrawer.classList.remove("hidden");
    btnToggleDsa.textContent = "Hide DSA Internals";
    setBanner(
      `<strong>Demo Loaded:</strong> 5 patients in AVL Tree, 3 requests in Min-Heap, and G-8 ↔ PIMS road blocked (rerouted via <strong>${reroute.pathNames.join(" → ")}</strong>).`,
      "success"
    );
    refreshAllUI();
  });

  setPatientMode("add");
  populateLocationDropdowns();
  refreshAllUI();
});
