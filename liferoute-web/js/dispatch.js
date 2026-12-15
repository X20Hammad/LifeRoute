// js/dispatch.js
// Module 5: Emergency Min-Heap, Hospital Bed FIFO Queue (Linked List), & Dispatch Engine

/**
 * Min-Heap Priority Queue for Emergency Triage
 * Orders by lowest severity number first (1 = Critical), breaking ties by earliest timestamp/sequence
 */
class EmergencyMinHeap {
  constructor() {
    this.heap = [];
    this.sequenceCounter = 0;
  }

  _compare(a, b) {
    if (a.severity !== b.severity) {
      return a.severity < b.severity;
    }
    return a.sequence < b.sequence;
  }

  _swap(i, j) {
    const temp = this.heap[i];
    this.heap[i] = this.heap[j];
    this.heap[j] = temp;
  }

  insert(request) {
    const entry = {
      id: request.id || `EMG-${Date.now().toString().slice(-4)}-${this.sequenceCounter + 1}`,
      patientName: request.patientName,
      locationId: Number(request.locationId),
      severity: Number(request.severity),
      timestamp: request.timestamp || new Date().toLocaleTimeString(),
      sequence: ++this.sequenceCounter
    };

    this.heap.push(entry);
    this._heapifyUp(this.heap.length - 1);
    return entry;
  }

  _heapifyUp(index) {
    let curr = index;
    while (curr > 0) {
      const parent = Math.floor((curr - 1) / 2);
      if (this._compare(this.heap[curr], this.heap[parent])) {
        this._swap(curr, parent);
        curr = parent;
      } else {
        break;
      }
    }
  }

  extractMin() {
    if (this.heap.length === 0) return null;
    if (this.heap.length === 1) return this.heap.pop();

    const min = this.heap[0];
    this.heap[0] = this.heap.pop();
    this._heapifyDown(0);
    return min;
  }

  _heapifyDown(index) {
    let curr = index;
    const len = this.heap.length;

    while (true) {
      let smallest = curr;
      const left = 2 * curr + 1;
      const right = 2 * curr + 2;

      if (left < len && this._compare(this.heap[left], this.heap[smallest])) {
        smallest = left;
      }
      if (right < len && this._compare(this.heap[right], this.heap[smallest])) {
        smallest = right;
      }

      if (smallest !== curr) {
        this._swap(curr, smallest);
        curr = smallest;
      } else {
        break;
      }
    }
  }

  peek() {
    return this.heap.length > 0 ? this.heap[0] : null;
  }

  size() {
    return this.heap.length;
  }

  /**
   * Returns sorted view without mutating heap array
   */
  getSortedSnapshot() {
    return [...this.heap].sort((a, b) =>
      a.severity !== b.severity ? a.severity - b.severity : a.sequence - b.sequence
    );
  }

  getDebugString() {
    if (this.heap.length === 0) return "[] (Empty Min-Heap)";
    return this.heap
      .map(
        (item, idx) =>
          `[${idx}] Sev:${item.severity} | ${item.patientName} @ Node #${item.locationId} (Seq #${item.sequence})`
      )
      .join("\n");
  }
}

/**
 * Node for Linked-List FIFO Bed Waitlist Queue
 */
class QueueNode {
  constructor(patientEntry) {
    this.data = patientEntry;
    this.next = null;
  }
}

/**
 * Hand-written Linked-List FIFO Queue for patients waiting for a hospital bed
 */
class HospitalBedQueue {
  constructor() {
    this.front = null;
    this.rear = null;
    this.length = 0;
  }

  enqueue(entry) {
    const newNode = new QueueNode(entry);
    if (!this.rear) {
      this.front = newNode;
      this.rear = newNode;
    } else {
      this.rear.next = newNode;
      this.rear = newNode;
    }
    this.length++;
  }

  dequeue() {
    if (!this.front) return null;
    const removed = this.front.data;
    this.front = this.front.next;
    if (!this.front) {
      this.rear = null;
    }
    this.length--;
    return removed;
  }

  isEmpty() {
    return this.front === null;
  }

  toArray() {
    const items = [];
    let curr = this.front;
    while (curr) {
      items.push(curr.data);
      curr = curr.next;
    }
    return items;
  }
}

/**
 * Dispatch Controller coordinating Min-Heap, Ambulances, Hospitals, & Routing Graph
 */
class EmergencyDispatchController {
  constructor(routingGraph, initialAmbulances) {
    this.graph = routingGraph;
    this.emergencyHeap = new EmergencyMinHeap();
    this.bedQueue = new HospitalBedQueue();
    this.ambulances = JSON.parse(JSON.stringify(initialAmbulances));
    this.lastDispatchResult = null;
  }

  logEmergency(patientName, locationId, severity) {
    return this.emergencyHeap.insert({
      patientName,
      locationId: Number(locationId),
      severity: Number(severity)
    });
  }

  getHospitals() {
    return this.graph.locations.filter((loc) => loc.type === "hospital");
  }

  /**
   * Release 1 bed at a hospital and immediately assign it to the next patient in the FIFO Bed Queue
   */
  freeHospitalBed(hospitalId) {
    const hospital = this.graph.getLocationById(hospitalId);
    if (!hospital || hospital.type !== "hospital") return null;

    if (hospital.freeBeds < hospital.totalBeds) {
      hospital.freeBeds++;
    }

    // If someone is waiting in the FIFO queue, allocate this freed bed immediately
    if (!this.bedQueue.isEmpty() && hospital.freeBeds > 0) {
      const nextWaiting = this.bedQueue.dequeue();
      hospital.freeBeds--;
      return {
        admittedFromQueue: true,
        patient: nextWaiting,
        hospital
      };
    }

    return {
      admittedFromQueue: false,
      hospital
    };
  }

  /**
   * Set all ambulances back to Available at their current locations
   */
  resetAmbulances() {
    this.ambulances.forEach((amb) => {
      amb.status = "Available";
    });
  }

  /**
   * Pops highest-priority emergency, finds nearest available ambulance & nearest hospital with free bed
   */
  dispatchNext() {
    if (this.emergencyHeap.size() === 0) {
      return {
        success: false,
        message: "No pending emergencies in the Min-Heap."
      };
    }

    const emergency = this.emergencyHeap.extractMin();
    const emergencyLoc = this.graph.getLocationById(emergency.locationId);

    // 1. Find nearest Available ambulance using Dijkstra
    let bestAmbulance = null;
    let bestAmbRoute = null;

    for (const amb of this.ambulances) {
      if (amb.status !== "Available") continue;
      const route = this.graph.findShortestPath(amb.locationId, emergency.locationId);
      if (route.found && (!bestAmbRoute || route.distanceKm < bestAmbRoute.distanceKm)) {
        bestAmbulance = amb;
        bestAmbRoute = route;
      }
    }

    if (!bestAmbulance) {
      // Put emergency back into heap if no ambulance is reachable/available
      this.emergencyHeap.insert(emergency);
      return {
        success: false,
        message: `Cannot dispatch for ${emergency.patientName}: No available ambulance can reach ${emergencyLoc ? emergencyLoc.name : "location"}.`
      };
    }

    // 2. Find nearest hospital with at least 1 free bed
    const hospitals = this.getHospitals();
    let bestHospital = null;
    let bestHospRoute = null;

    for (const hosp of hospitals) {
      if (hosp.freeBeds <= 0) continue;
      const route = this.graph.findShortestPath(emergency.locationId, hosp.id);
      if (route.found && (!bestHospRoute || route.distanceKm < bestHospRoute.distanceKm)) {
        bestHospital = hosp;
        bestHospRoute = route;
      }
    }

    // Update ambulance status & position
    bestAmbulance.status = "En Route";

    // Case A: Hospital with free bed found
    if (bestHospital) {
      bestHospital.freeBeds--;
      bestAmbulance.locationId = bestHospital.id;

      const totalDistance = Number((bestAmbRoute.distanceKm + bestHospRoute.distanceKm).toFixed(2));
      const totalEta = bestAmbRoute.etaMinutes + bestHospRoute.etaMinutes;

      this.lastDispatchResult = {
        success: true,
        queuedForBed: false,
        emergency,
        ambulance: bestAmbulance,
        hospital: bestHospital,
        pickupRoute: bestAmbRoute,
        hospitalRoute: bestHospRoute,
        combinedPath: [
          ...bestAmbRoute.path,
          ...bestHospRoute.path.slice(1)
        ],
        totalDistance,
        totalEta,
        message: `Dispatched ${bestAmbulance.id} to ${emergencyLoc.name} -> ${bestHospital.name} (${totalDistance} km, ~${totalEta} mins).`
      };

      return this.lastDispatchResult;
    }

    // Case B: All hospital beds full -> Enqueue patient into FIFO Bed Queue
    bestAmbulance.locationId = emergency.locationId;
    this.bedQueue.enqueue({
      patientName: emergency.patientName,
      severity: emergency.severity,
      locationName: emergencyLoc ? emergencyLoc.name : `Node ${emergency.locationId}`,
      enqueuedAt: new Date().toLocaleTimeString()
    });

    this.lastDispatchResult = {
      success: true,
      queuedForBed: true,
      emergency,
      ambulance: bestAmbulance,
      hospital: null,
      pickupRoute: bestAmbRoute,
      hospitalRoute: null,
      combinedPath: bestAmbRoute.path,
      totalDistance: bestAmbRoute.distanceKm,
      totalEta: bestAmbRoute.etaMinutes,
      message: `${bestAmbulance.id} reached ${emergencyLoc.name} (${bestAmbRoute.distanceKm} km), but all hospital beds are full. Patient added to Bed Waitlist Queue.`
    };

    return this.lastDispatchResult;
  }
}

// Expose global instance for Module 6 (app.js)
window.dispatchController = new EmergencyDispatchController(
  window.routingGraph,
  MAP_DATA.initialAmbulances
);
