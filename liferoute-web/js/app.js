// js/app.js
// Module 6: UI Integration, SVG Map Rendering, & Interactive State Binding

document.addEventListener("DOMContentLoaded", () => {
  const records = window.recordsManager;
  const graph = window.routingGraph;
  const dispatch = window.dispatchController;

  // DOM References
  const patientForm = document.getElementById("patient-form");
  const pIdInput = document.getElementById("p-id");
  const pAgeInput = document.getElementById("p-age");
  const pNameInput = document.getElementById("p-name");
  const pCondInput = document.getElementById("p-condition");
  const btnUndo = document.getElementById("btn-undo");
  const pSearchInput = document.getElementById("p-search");
  const btnSearch = document.getElementById("btn-search");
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
  const ePatientInput = document.getElementById("e-patient");
  const eLocationSelect = document.getElementById("e-location");
  const eSeveritySelect = document.getElementById("e-severity");
  const btnDispatchNext = document.getElementById("btn-dispatch-next");
  const heapList = document.getElementById("heap-list");
  const resourceStatus = document.getElementById("resource-status");
  const bedQueueList = document.getElementById("bed-queue-list");

  const btnDemo = document.getElementById("btn-demo");
  const btnToggleDsa = document.getElementById("btn-toggle-dsa");
  const btnCloseDsa = document.getElementById("btn-close-drawer");
  const dsaDrawer = document.getElementById("dsa-drawer");
  const debugAvl = document.getElementById("debug-avl");
  const debugHeap = document.getElementById("debug-heap");
  const debugHash = document.getElementById("debug-hash");

  // Track active highlighted path on the SVG map
  let highlightedPath = [];
  let lastManualQuery = null; // { fromId, toId } if user ran Shortest Path manually
  let highlightedPatientId = null;

  // ---------------------------------------------------------
  // 1. INITIALIZATION & DROPDOWN POPULATION
  // ---------------------------------------------------------
  function populateLocationDropdowns() {
    const selects = [routeFromSelect, routeToSelect, eLocationSelect];
    selects.forEach((sel) => {
      sel.innerHTML = "";
      graph.locations.forEach((loc) => {
        const opt = document.createElement("option");
        opt.value = loc.id;
        opt.textContent = loc.name;
        sel.appendChild(opt);
      });
    });

    // Sensible defaults: Air University (0) -> PIMS Hospital (4)
    routeFromSelect.value = "0";
    routeToSelect.value = "4";
    eLocationSelect.value = "0";
  }

  // ---------------------------------------------------------
  // 2. PATIENT RECORDS (AVL TREE + UNDO STACK) RENDERING
  // ---------------------------------------------------------
  function renderPatients() {
    const allPatients = records.getAllPatients();
    patientTableBody.innerHTML = "";

    if (allPatients.length === 0) {
      patientTableBody.innerHTML = `<tr><td colspan="4" style="color: #94a3b8; text-align: center; padding: 1rem;">No patient records in AVL tree.</td></tr>`;
      return;
    }

    allPatients.forEach((p) => {
      const tr = document.createElement("tr");
      if (highlightedPatientId === p.id) {
        tr.style.backgroundColor = "rgba(59, 130, 246, 0.25)";
      }

      const historyTooltip = p.visitHistory
        .map((v, i) => `${i + 1}. ${v.condition} (${v.timestamp})`)
        .join(" | ");

      tr.innerHTML = `
        <td><strong>#${p.id}</strong></td>
        <td title="Age: ${p.age} | Balance Factor: ${p.balanceFactor}">${escapeHtml(p.name)} <small style="color:#94a3b8;">(${p.age}y)</small></td>
        <td title="Visit History: ${escapeHtml(historyTooltip)}">${escapeHtml(p.condition)}</td>
        <td style="text-align:right;">
          <button class="btn btn-danger" data-delete-id="${p.id}" style="padding: 0.2rem 0.45rem; font-size: 0.72rem;" title="Delete from AVL Tree">✕</button>
        </td>
      `;
      patientTableBody.appendChild(tr);
    });

    // Bind row delete buttons
    patientTableBody.querySelectorAll("[data-delete-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.getAttribute("data-delete-id"));
        records.deletePatient(id);
        if (highlightedPatientId === id) highlightedPatientId = null;
        refreshAllUI();
      });
    });
  }

  // ---------------------------------------------------------
  // 3. ISLAMABAD ROUTING MAP (SVG GRAPH RENDERING)
  // ---------------------------------------------------------
  function isEdgeInHighlightedPath(u, v) {
    if (!highlightedPath || highlightedPath.length < 2) return false;
    for (let i = 0; i < highlightedPath.length - 1; i++) {
      const a = highlightedPath[i];
      const b = highlightedPath[i + 1];
      if ((a === u && b === v) || (a === v && b === u)) {
        return true;
      }
    }
    return false;
  }

  function renderMap() {
    svgEdgesGroup.innerHTML = "";
    svgNodesGroup.innerHTML = "";
    svgAmbulancesGroup.innerHTML = "";

    const svgNS = "http://www.w3.org/2000/svg";

    // Draw Road Edges
    graph.roads.forEach((road) => {
      const fromLoc = graph.getLocationById(road.from);
      const toLoc = graph.getLocationById(road.to);
      if (!fromLoc || !toLoc) return;

      const line = document.createElementNS(svgNS, "line");
      line.setAttribute("x1", fromLoc.x);
      line.setAttribute("y1", fromLoc.y);
      line.setAttribute("x2", toLoc.x);
      line.setAttribute("y2", toLoc.y);

      let cls = "road-edge";
      if (road.isBlocked) {
        cls += " blocked";
      } else if (isEdgeInHighlightedPath(road.from, road.to)) {
        cls += " active-route";
      }
      line.setAttribute("class", cls);

      // Click edge to block/unblock road dynamically
      line.addEventListener("click", () => {
        const updatedRoad = graph.toggleRoadBlock(road.from, road.to);
        handleRoadblockChange(updatedRoad, fromLoc, toLoc);
      });

      const title = document.createElementNS(svgNS, "title");
      title.textContent = `${fromLoc.name} ↔ ${toLoc.name} (${road.distance} km) — Click to ${road.isBlocked ? "Unblock" : "Block"} road`;
      line.appendChild(title);

      svgEdgesGroup.appendChild(line);

      // Distance Label at Midpoint
      const midX = (fromLoc.x + toLoc.x) / 2;
      const midY = (fromLoc.y + toLoc.y) / 2 - 5;
      const label = document.createElementNS(svgNS, "text");
      label.setAttribute("x", midX);
      label.setAttribute("y", midY);
      label.setAttribute("text-anchor", "middle");
      label.setAttribute("class", "road-label");
      label.textContent = road.isBlocked ? "BLOCKED" : `${road.distance}k`;
      if (road.isBlocked) {
        label.setAttribute("fill", "#ef4444");
        label.setAttribute("font-weight", "bold");
      }
      svgEdgesGroup.appendChild(label);
    });

    // Draw Location Nodes
    graph.locations.forEach((loc) => {
      const g = document.createElementNS(svgNS, "g");

      const circle = document.createElementNS(svgNS, "circle");
      circle.setAttribute("cx", loc.x);
      circle.setAttribute("cy", loc.y);
      circle.setAttribute("r", loc.type === "hospital" ? "11" : "8");
      circle.setAttribute(
        "class",
        `node-circle ${loc.type === "hospital" ? "hospital" : "sector"}`
      );

      // Highlight start/end nodes if active path exists
      if (highlightedPath.length > 0 && (highlightedPath[0] === loc.id || highlightedPath[highlightedPath.length - 1] === loc.id)) {
        circle.setAttribute("stroke", "#10b981");
        circle.setAttribute("stroke-width", "3.5");
      }

      circle.addEventListener("click", () => {
        routeToSelect.value = String(loc.id);
        eLocationSelect.value = String(loc.id);
      });

      const title = document.createElementNS(svgNS, "title");
      title.textContent =
        loc.type === "hospital"
          ? `${loc.name} — Free Beds: ${loc.freeBeds}/${loc.totalBeds} (Click to select destination)`
          : `${loc.name} (Click to select destination)`;
      circle.appendChild(title);

      const text = document.createElementNS(svgNS, "text");
      text.setAttribute("x", loc.x);
      text.setAttribute("y", loc.y + (loc.type === "hospital" ? 23 : 20));
      text.setAttribute("text-anchor", "middle");
      text.setAttribute("class", "node-label");
      text.textContent =
        loc.type === "hospital"
          ? `${loc.name.split(" (")[0]} [${loc.freeBeds}/${loc.totalBeds}]`
          : loc.name.split(" (")[0];

      g.appendChild(circle);
      g.appendChild(text);
      svgNodesGroup.appendChild(g);
    });

    // Draw Ambulance Markers
    dispatch.ambulances.forEach((amb, idx) => {
      const loc = graph.getLocationById(amb.locationId);
      if (!loc) return;

      // Slight offset if multiple ambulances share a location
      const offsetX = (idx % 2 === 0 ? -1 : 1) * 14;
      const offsetY = -14;

      const badge = document.createElementNS(svgNS, "rect");
      badge.setAttribute("x", loc.x + offsetX - 20);
      badge.setAttribute("y", loc.y + offsetY - 9);
      badge.setAttribute("width", "40");
      badge.setAttribute("height", "15");
      badge.setAttribute("rx", "4");
      badge.setAttribute("fill", amb.status === "Available" ? "#10b981" : "#f59e0b");
      badge.setAttribute("stroke", "#0b1120");
      badge.setAttribute("stroke-width", "1");

      const label = document.createElementNS(svgNS, "text");
      label.setAttribute("x", loc.x + offsetX);
      label.setAttribute("y", loc.y + offsetY + 2);
      label.setAttribute("text-anchor", "middle");
      label.setAttribute("font-size", "8.5");
      label.setAttribute("font-weight", "bold");
      label.setAttribute("fill", "#061018");
      label.textContent = amb.id;

      svgAmbulancesGroup.appendChild(badge);
      svgAmbulancesGroup.appendChild(label);
    });
  }

  function handleRoadblockChange(road, fromLoc, toLoc) {
    const statusText = road.isBlocked ? "BLOCKED" : "UNBLOCKED";

    // Automatically recalculate active manual route if one was queried
    if (lastManualQuery) {
      const result = graph.findShortestPath(lastManualQuery.fromId, lastManualQuery.toId);
      if (result.found) {
        highlightedPath = result.path;
        routeSummaryBanner.innerHTML = `Road <strong>${fromLoc.name} ↔ ${toLoc.name}</strong> ${statusText}. Recalculated Path: <strong>${result.pathNames.join(" → ")}</strong> (${result.distanceKm} km, ~${result.etaMinutes} mins).`;
      } else {
        highlightedPath = [];
        routeSummaryBanner.innerHTML = `Road <strong>${fromLoc.name} ↔ ${toLoc.name}</strong> ${statusText}. <span style="color:#fca5a5;">No valid route exists between selected locations!</span>`;
      }
    } else {
      routeSummaryBanner.innerHTML = `Road <strong>${fromLoc.name} ↔ ${toLoc.name}</strong> is now <strong>${statusText}</strong>. Dijkstra will automatically route around blocked roads.`;
    }

    refreshAllUI();
  }

  // ---------------------------------------------------------
  // 4. EMERGENCY DISPATCH (MIN-HEAP + RESOURCES + BED QUEUE)
  // ---------------------------------------------------------
  function renderDispatchPanel() {
    // A. Render Min-Heap Priority Queue
    const sortedEmergencies = dispatch.emergencyHeap.getSortedSnapshot();
    heapList.innerHTML = "";

    if (sortedEmergencies.length === 0) {
      heapList.innerHTML = `<div class="pill-item" style="color:#94a3b8; border-left-color:#334155;">No pending emergencies</div>`;
    } else {
      sortedEmergencies.forEach((emg, idx) => {
        const loc = graph.getLocationById(emg.locationId);
        const div = document.createElement("div");
        div.className = `pill-item sev-${emg.severity}`;
        div.innerHTML = `
          <span><strong>#${idx + 1} [Sev ${emg.severity}]</strong> ${escapeHtml(emg.patientName)} <small style="color:#94a3b8;">@ ${loc ? loc.name.split(" (")[0] : emg.locationId}</small></span>
          <span style="color:#94a3b8; font-size:0.72rem;">${emg.timestamp}</span>
        `;
        heapList.appendChild(div);
      });
    }

    // B. Render Ambulances & Hospital Bed Cards
    resourceStatus.innerHTML = "";

    dispatch.ambulances.forEach((amb) => {
      const loc = graph.getLocationById(amb.locationId);
      const card = document.createElement("div");
      card.className = "resource-card";
      const isAvail = amb.status === "Available";
      card.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong>${amb.id}</strong>
          <span style="color:${isAvail ? "#10b981" : "#f59e0b"}; font-size:0.7rem;">● ${amb.status}</span>
        </div>
        <div style="color:#94a3b8; font-size:0.72rem; margin-top:2px;">@ ${loc ? loc.name.split(" (")[0] : "Unknown"}</div>
      `;
      resourceStatus.appendChild(card);
    });

    dispatch.getHospitals().forEach((hosp) => {
      const card = document.createElement("div");
      card.className = "resource-card";
      card.style.borderColor = "#0e7490";
      card.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong style="color:#22d3ee;">${hosp.name.split(" (")[0]}</strong>
          <span>Beds: <strong>${hosp.freeBeds}/${hosp.totalBeds}</strong></span>
        </div>
        <div style="margin-top:4px; display:flex; justify-content:space-between; align-items:center;">
          <small style="color:#94a3b8;">${hosp.freeBeds === 0 ? "FULL" : "Open"}</small>
          <button class="btn btn-secondary" data-free-bed="${hosp.id}" style="padding:0.15rem 0.4rem; font-size:0.68rem;" title="Discharge patient & free 1 bed">+ Free Bed</button>
        </div>
      `;
      resourceStatus.appendChild(card);
    });

    // Bind "+ Free Bed" buttons
    resourceStatus.querySelectorAll("[data-free-bed]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const hospId = Number(btn.getAttribute("data-free-bed"));
        const res = dispatch.freeHospitalBed(hospId);
        if (res && res.admittedFromQueue) {
          routeSummaryBanner.innerHTML = `Bed freed at <strong>${res.hospital.name}</strong> → Automatically admitted <strong>${res.patient.patientName}</strong> from FIFO Waitlist Queue!`;
        } else if (res) {
          routeSummaryBanner.innerHTML = `1 bed discharged at <strong>${res.hospital.name}</strong> (${res.hospital.freeBeds}/${res.hospital.totalBeds} available).`;
        }
        refreshAllUI();
      });
    });

    // C. Render Hospital Bed FIFO Waitlist Queue
    const waitingPatients = dispatch.bedQueue.toArray();
    bedQueueList.innerHTML = "";

    if (waitingPatients.length === 0) {
      bedQueueList.innerHTML = `<div class="pill-item" style="color:#94a3b8; border-left-color:#334155;">Waitlist queue empty</div>`;
    } else {
      waitingPatients.forEach((wp, idx) => {
        const div = document.createElement("div");
        div.className = `pill-item sev-${wp.severity}`;
        div.innerHTML = `
          <span><strong>Queue #${idx + 1}:</strong> ${escapeHtml(wp.patientName)} (Sev ${wp.severity})</span>
          <span style="color:#94a3b8; font-size:0.72rem;">${wp.enqueuedAt}</span>
        `;
        bedQueueList.appendChild(div);
      });
    }
  }

  // ---------------------------------------------------------
  // 5. LIVE DSA INTERNAL STATE INSPECTOR DRAWER
  // ---------------------------------------------------------
  function renderDsaInternals() {
    debugAvl.textContent = records.tree.getDebugString();
    debugHeap.textContent = dispatch.emergencyHeap.getDebugString();
    debugHash.textContent = graph.placeLookup.getDebugString();
  }

  function refreshAllUI() {
    renderPatients();
    renderMap();
    renderDispatchPanel();
    renderDsaInternals();
  }

  // ---------------------------------------------------------
  // 6. EVENT LISTENERS
  // ---------------------------------------------------------
  patientForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const id = Number(pIdInput.value);
    const age = Number(pAgeInput.value);
    const name = pNameInput.value.trim();
    const condition = pCondInput.value.trim();

    if (!id || !name || !condition) return;

    records.addOrUpdatePatient({ id, age, name, condition });
    highlightedPatientId = id;
    patientForm.reset();
    refreshAllUI();
  });

  btnUndo.addEventListener("click", () => {
    const res = records.undoLastAction();
    highlightedPatientId = null;
    routeSummaryBanner.textContent = res.message;
    refreshAllUI();
  });

  btnSearch.addEventListener("click", () => {
    const queryId = Number(pSearchInput.value);
    if (!queryId) {
      highlightedPatientId = null;
      renderPatients();
      return;
    }
    const found = records.searchPatient(queryId);
    if (found) {
      highlightedPatientId = found.id;
      routeSummaryBanner.innerHTML = `AVL Search O(log n): Found <strong>#${found.id} ${escapeHtml(found.name)}</strong> (${found.age}y) — Condition: <em>${escapeHtml(found.condition)}</em> (Node Height: ${found.height}, Balance Factor: ${found.balanceFactor}).`;
    } else {
      highlightedPatientId = null;
      routeSummaryBanner.textContent = `AVL Search O(log n): Patient ID #${queryId} not found.`;
    }
    renderPatients();
  });

  btnFindRoute.addEventListener("click", () => {
    const fromId = Number(routeFromSelect.value);
    const toId = Number(routeToSelect.value);
    lastManualQuery = { fromId, toId };

    const result = graph.findShortestPath(fromId, toId);
    if (result.found) {
      highlightedPath = result.path;
      routeSummaryBanner.innerHTML = `Shortest Path: <strong>${result.pathNames.join(" → ")}</strong> | Distance: <strong>${result.distanceKm} km</strong> | ETA (40 km/h): <strong>~${result.etaMinutes} mins</strong>.`;
    } else {
      highlightedPath = [];
      routeSummaryBanner.innerHTML = `<span style="color:#fca5a5;">No route available — all connecting roads are currently blocked!</span>`;
    }
    renderMap();
  });

  btnResetRoads.addEventListener("click", () => {
    graph.resetAllRoadblocks();
    dispatch.resetAmbulances();
    if (lastManualQuery) {
      const res = graph.findShortestPath(lastManualQuery.fromId, lastManualQuery.toId);
      highlightedPath = res.found ? res.path : [];
    }
    routeSummaryBanner.textContent = "All roadblocks cleared and ambulance fleet reset to Available.";
    refreshAllUI();
  });

  emergencyForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const patientName = ePatientInput.value.trim();
    const locationId = Number(eLocationSelect.value);
    const severity = Number(eSeveritySelect.value);

    if (!patientName) return;

    const entry = dispatch.logEmergency(patientName, locationId, severity);
    const loc = graph.getLocationById(locationId);
    routeSummaryBanner.innerHTML = `Logged Emergency in Min-Heap: <strong>${escapeHtml(entry.patientName)}</strong> (Severity ${entry.severity}) at <strong>${loc ? loc.name : locationId}</strong>.`;
    emergencyForm.reset();
    eLocationSelect.value = String(locationId);
    refreshAllUI();
  });

  btnDispatchNext.addEventListener("click", () => {
    lastManualQuery = null;
    const outcome = dispatch.dispatchNext();
    if (outcome.success) {
      highlightedPath = outcome.combinedPath || [];
      routeSummaryBanner.innerHTML = `<strong>DISPATCHED:</strong> ${escapeHtml(outcome.message)}`;
    } else {
      routeSummaryBanner.innerHTML = `<span style="color:#fca5a5;">${escapeHtml(outcome.message)}</span>`;
    }
    refreshAllUI();
  });

  btnToggleDsa.addEventListener("click", () => {
    dsaDrawer.classList.toggle("hidden");
    renderDsaInternals();
  });

  btnCloseDsa.addEventListener("click", () => {
    dsaDrawer.classList.add("hidden");
  });

  // One-click Demo Scenario loader for presentations / evaluators
  btnDemo.addEventListener("click", () => {
    // 1. Populate sample patients into AVL Tree
    records.clearAll(false);
    records.undoStack.clear();
    records.addOrUpdatePatient({ id: 104, age: 45, name: "Tariq Mehmood", condition: "Chest Pain / ECG" });
    records.addOrUpdatePatient({ id: 102, age: 29, name: "Ayesha Khan", condition: "Fractured Radius" });
    records.addOrUpdatePatient({ id: 108, age: 62, name: "Dr. Zafar Iqbal", condition: "Hypertension Follow-up" });
    records.addOrUpdatePatient({ id: 101, age: 19, name: "Bilal Ahmed", condition: "Acute Asthma" });
    records.addOrUpdatePatient({ id: 106, age: 34, name: "Sanaullah", condition: "Migraine" });

    // 2. Reset map & block one road to showcase rerouting
    graph.resetAllRoadblocks();
    graph.setRoadBlocked(1, 4, true); // Block F-8 Markaz <-> PIMS direct road
    dispatch.resetAmbulances();

    // 3. Log sample emergencies of varying severities
    dispatch.logEmergency("Hamza Ali", 0, 3);      // Severity 3 at E-9 (Air University)
    dispatch.logEmergency("Zainab Bibi", 6, 1);    // Severity 1 (Critical) at G-10 Markaz
    dispatch.logEmergency("Usman Ghani", 3, 2);    // Severity 2 at Blue Area

    lastManualQuery = { fromId: 0, toId: 4 };
    const reroute = graph.findShortestPath(0, 4);
    highlightedPath = reroute.found ? reroute.path : [];

    dsaDrawer.classList.remove("hidden");
    routeSummaryBanner.innerHTML = `<strong>Demo Loaded:</strong> 5 patients inserted into AVL Tree, 3 emergencies queued in Min-Heap, and F-8 ↔ PIMS road blocked (rerouted via <strong>${reroute.pathNames.join(" → ")}</strong>).`;
    refreshAllUI();
  });

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Initial Boot Render
  populateLocationDropdowns();
  refreshAllUI();
});
