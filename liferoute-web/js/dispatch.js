import { MAP_DATA } from "../data/map-data.js";
import { cityMap } from "./routing.js";
import { patientTree } from "./records.js";

const MAX_REQUESTS = 100;
const MAX_AMBULANCES = 20;
const MAX_HOSPITALS = 10;
const MAX_ACTIVE = 100;

export class RequestHeap {
  constructor() {
    this.items = [];
  }

  _before(a, b) {
    if (a.severity !== b.severity) return a.severity < b.severity;
    return a.order < b.order;
  }

  _swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }

  _moveUp(i) {
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (this._before(this.items[i], this.items[parent])) {
        this._swap(i, parent);
        i = parent;
      } else {
        break;
      }
    }
  }

  _moveDown(i) {
    while (true) {
      const left = 2 * i + 1;
      const right = 2 * i + 2;
      let smallest = i;

      if (left < this.items.length && this._before(this.items[left], this.items[smallest])) {
        smallest = left;
      }
      if (right < this.items.length && this._before(this.items[right], this.items[smallest])) {
        smallest = right;
      }
      if (smallest === i) break;

      this._swap(i, smallest);
      i = smallest;
    }
  }

  isEmpty() {
    return this.items.length === 0;
  }

  isFull() {
    return this.items.length >= MAX_REQUESTS;
  }

  size() {
    return this.items.length;
  }

  push(request) {
    if (this.isFull()) return false;
    this.items.push(request);
    this._moveUp(this.items.length - 1);
    return true;
  }

  contains(patientId) {
    const target = Number(patientId);
    return this.items.some((item) => item.patientId === target);
  }

  peek() {
    return this.items.length > 0 ? this.items[0] : null;
  }

  pop() {
    if (this.items.length === 0) return null;
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length > 0) {
      this.items[0] = last;
      this._moveDown(0);
    }
    return top;
  }

  getSortedSnapshot() {
    return [...this.items].sort((a, b) =>
      a.severity !== b.severity ? a.severity - b.severity : a.order - b.order
    );
  }

  getDebugString() {
    if (this.items.length === 0) return "[] (Empty Min-Heap)";
    return this.items
      .map(
        (r, idx) =>
          `[${idx}] Sev:${r.severity} | Patient #${r.patientId} (${r.patientName}) @ ${r.placeName} | Order:${r.order}`
      )
      .join("\n");
  }
}

class QueueNode {
  constructor(entry) {
    this.entry = entry;
    this.next = null;
  }
}

export class BedQueue {
  constructor() {
    this.front = null;
    this.back = null;
    this.count = 0;
  }

  isEmpty() {
    return this.count === 0;
  }

  size() {
    return this.count;
  }

  enqueue(entry) {
    const node = new QueueNode(entry);
    if (this.back === null) {
      this.front = node;
    } else {
      this.back.next = node;
    }
    this.back = node;
    this.count++;
  }

  dequeue() {
    if (this.front === null) return null;
    const node = this.front;
    this.front = node.next;
    if (this.front === null) {
      this.back = null;
    }
    this.count--;
    return node.entry;
  }

  toArray() {
    const list = [];
    for (let curr = this.front; curr !== null; curr = curr.next) {
      list.push(curr.entry);
    }
    return list;
  }

  getDebugString() {
    if (this.count === 0) return "front -> NULL (Empty Queue)";
    const chain = this.toArray().map(
      (item) => `[#${item.patientId} ${item.patientName} | Sev:${item.severity} @ ${item.placeName}]`
    );
    return `front -> ${chain.join(" -> ")} -> NULL (rear)`;
  }
}

export class Dispatcher {
  constructor(map = cityMap, patients = patientTree) {
    this.map = map;
    this.patients = patients;
    this.requests = new RequestHeap();
    this.bedQueue = new BedQueue();
    this.ambulances = [];
    this.hospitals = [];
    this.activeRecords = []; // { patientId, patientName, hospitalIndex, ambulanceId, placeId, severity }
    this.nextOrder = 1;

    this._initFromMapData();
  }

  _initFromMapData() {
    for (const amb of MAP_DATA.initialAmbulances) {
      this.addAmbulance(amb.id, amb.locationId, amb.label);
    }
    for (const loc of this.map.locations) {
      if (loc.type === "hospital") {
        this.addHospital(loc.name, loc.id, loc.totalBeds);
      }
    }
  }

  _findActiveIndex(patientId) {
    const target = Number(patientId);
    return this.activeRecords.findIndex((rec) => rec.patientId === target);
  }

  addAmbulance(id, place, label = null) {
    if (this.ambulances.length >= MAX_AMBULANCES) return false;
    const numId = Number(id);
    if (this.ambulances.some((a) => a.id === numId)) return false;

    this.ambulances.push({
      id: numId,
      label: label || `AMB-${numId}`,
      place: Number(place),
      available: true,
      assignedPatientId: null
    });
    return true;
  }

  addHospital(name, place, beds) {
    if (this.hospitals.length >= MAX_HOSPITALS || beds < 0) return false;
    this.hospitals.push({
      name,
      place: Number(place),
      freeBeds: Number(beds),
      totalBeds: Number(beds)
    });
    return true;
  }

  addRequest({ patientId, severity, place }) {
    const pid = Number(patientId);
    const sev = Number(severity);
    const locId = Number(place);

    const patient = this.patients.search(pid);
    if (!patient) {
      return { success: false, message: `Patient #${pid} not found in AVL Tree.` };
    }
    if (sev < 1 || sev > 5) {
      return { success: false, message: "Severity must be between 1 and 5." };
    }
    if (this.map.placeName(locId) === "Unknown") {
      return { success: false, message: "Invalid emergency location." };
    }
    if (this._findActiveIndex(pid) !== -1) {
      return { success: false, message: `Patient #${pid} is already admitted or waiting for a bed.` };
    }
    if (this.requests.contains(pid)) {
      return { success: false, message: `Patient #${pid} already has a pending request.` };
    }
    if (this.activeRecords.length + this.requests.size() >= MAX_ACTIVE) {
      return { success: false, message: "Maximum active patient capacity reached." };
    }

    const req = {
      patientId: pid,
      patientName: patient.name,
      severity: sev,
      place: locId,
      placeName: this.map.placeName(locId),
      order: this.nextOrder++,
      timestamp: new Date().toLocaleTimeString()
    };

    if (!this.requests.push(req)) {
      return { success: false, message: "Request queue is full." };
    }

    return {
      success: true,
      request: req,
      message: `Queued emergency for #${pid} ${patient.name} (Severity ${sev}) at ${req.placeName}.`
    };
  }

  freeAmbulance(id) {
    const numId = Number(id);
    const amb = this.ambulances.find((a) => a.id === numId);
    if (!amb) {
      return { success: false, message: `Ambulance #${numId} not found.` };
    }
    amb.available = true;
    amb.assignedPatientId = null;
    return {
      success: true,
      ambulance: amb,
      message: `${amb.label} at ${this.map.placeName(amb.place)} is available again.`
    };
  }

  _syncMapHospitalBeds(hospital) {
    const loc = this.map.getLocationById(hospital.place);
    if (loc && loc.type === "hospital") {
      loc.freeBeds = hospital.freeBeds;
    }
  }

  admit(hospitalIndex, patientId, context = {}) {
    if (hospitalIndex < 0 || hospitalIndex >= this.hospitals.length) {
      return { admitted: false, message: "Hospital not found." };
    }
    const pid = Number(patientId);
    if (this._findActiveIndex(pid) !== -1 || this.activeRecords.length >= MAX_ACTIVE) {
      return { admitted: false, message: `Patient #${pid} cannot be admitted again.` };
    }

    const hosp = this.hospitals[hospitalIndex];
    const patient = this.patients.search(pid);
    const patientName = patient ? patient.name : context.patientName || `Patient #${pid}`;

    if (hosp.freeBeds > 0) {
      hosp.freeBeds--;
      this._syncMapHospitalBeds(hosp);
      this.activeRecords.push({
        patientId: pid,
        patientName,
        hospitalIndex,
        ambulanceId: context.ambulanceId || null,
        placeId: hosp.place,
        severity: context.severity || 3
      });
      return { admitted: true, hospital: hosp };
    }

    this.activeRecords.push({
      patientId: pid,
      patientName,
      hospitalIndex: -1,
      ambulanceId: context.ambulanceId || null,
      placeId: context.placeId ?? hosp.place,
      severity: context.severity || 3
    });

    this.bedQueue.enqueue({
      patientId: pid,
      patientName,
      severity: context.severity || 3,
      placeId: context.placeId ?? hosp.place,
      placeName: this.map.placeName(context.placeId ?? hosp.place),
      ambulanceId: context.ambulanceId || null,
      enqueuedAt: new Date().toLocaleTimeString()
    });

    return { admitted: false, hospital: hosp };
  }

  dischargeByHospital(hospitalIndex) {
    const idx = this.activeRecords.findIndex((rec) => rec.hospitalIndex === hospitalIndex);
    if (idx === -1) {
      const hosp = this.hospitals[hospitalIndex];
      if (hosp && hosp.freeBeds < hosp.totalBeds) {
        hosp.freeBeds++;
        this._syncMapHospitalBeds(hosp);
      }
      return { success: false, message: "No active admitted patient to discharge at this hospital." };
    }
    return this.discharge(this.activeRecords[idx].patientId);
  }

  discharge(patientId) {
    const pid = Number(patientId);
    const index = this._findActiveIndex(pid);
    if (index === -1) {
      return { success: false, message: `Patient #${pid} is not admitted to any hospital.` };
    }

    const record = this.activeRecords[index];
    const hospitalIndex = record.hospitalIndex;
    if (hospitalIndex === -1) {
      return { success: false, message: `Patient #${pid} is still waiting for a bed.` };
    }

    this.activeRecords.splice(index, 1);
    const hosp = this.hospitals[hospitalIndex];

    if (!this.bedQueue.isEmpty()) {
      const waiting = this.bedQueue.dequeue();
      const waitingIdx = this._findActiveIndex(waiting.patientId);
      if (waitingIdx !== -1) {
        this.activeRecords[waitingIdx].hospitalIndex = hospitalIndex;
        this.activeRecords[waitingIdx].placeId = hosp.place;
      }

      const transferRoute = this.map.findRoute(waiting.placeId, hosp.place);
      this.patients.logHistory(waiting.patientId, `Admitted from waitlist to ${hosp.name}`);

      return {
        success: true,
        admittedFromQueue: true,
        dischargedPatientId: pid,
        admittedPatient: waiting,
        hospital: hosp,
        transferRoute,
        message: `Discharged #${pid}; admitted #${waiting.patientId} (${waiting.patientName}) from waitlist to ${hosp.name}.`
      };
    }

    if (hosp.freeBeds < hosp.totalBeds) {
      hosp.freeBeds++;
      this._syncMapHospitalBeds(hosp);
    }

    return {
      success: true,
      admittedFromQueue: false,
      dischargedPatientId: pid,
      hospital: hosp,
      message: `Discharged #${pid}; 1 bed freed at ${hosp.name} (${hosp.freeBeds}/${hosp.totalBeds}).`
    };
  }

  dispatchNext() {
    if (this.requests.isEmpty()) {
      return { success: false, message: "No pending requests in Min-Heap." };
    }

    const req = this.requests.peek();
    if (this.map.placeName(req.place) === "Unknown") {
      this.requests.pop();
      return { success: false, message: `Request for #${req.patientId} discarded: invalid location.` };
    }

    const patient = this.patients.search(req.patientId);
    if (!patient) {
      this.requests.pop();
      return { success: false, message: `Request for #${req.patientId} discarded: patient not found.` };
    }

    // 1. Nearest available ambulance (mirrors dispatch.h)
    let bestAmbIndex = -1;
    let toPatient = null;
    for (let i = 0; i < this.ambulances.length; i++) {
      if (!this.ambulances[i].available) continue;
      const rt = this.map.findRoute(this.ambulances[i].place, req.place);
      if (!rt.found) continue;
      if (bestAmbIndex === -1 || rt.distanceKm < toPatient.distanceKm) {
        bestAmbIndex = i;
        toPatient = rt;
      }
    }

    if (bestAmbIndex === -1) {
      return {
        success: false,
        message: `No available ambulance can reach #${req.patientId} at ${this.map.placeName(req.place)}.`
      };
    }

    // 2. Nearest hospital, prioritizing hospitals with free beds (mirrors dispatch.h)
    let bestHospitalIndex = -1;
    let bestHasBed = false;
    let toHospital = null;
    for (let i = 0; i < this.hospitals.length; i++) {
      const rt = this.map.findRoute(req.place, this.hospitals[i].place);
      if (!rt.found) continue;
      const hasBed = this.hospitals[i].freeBeds > 0;

      let better = false;
      if (bestHospitalIndex === -1) better = true;
      else if (hasBed && !bestHasBed) better = true;
      else if (hasBed === bestHasBed && rt.distanceKm < toHospital.distanceKm) better = true;

      if (better) {
        bestHospitalIndex = i;
        bestHasBed = hasBed;
        toHospital = rt;
      }
    }

    if (bestHospitalIndex === -1) {
      return {
        success: false,
        message: `No hospital reachable from ${this.map.placeName(req.place)}.`
      };
    }

    this.requests.pop();
    const amb = this.ambulances[bestAmbIndex];
    const hosp = this.hospitals[bestHospitalIndex];

    amb.available = false;
    amb.assignedPatientId = req.patientId;
    amb.place = hosp.place;

    const admission = this.admit(bestHospitalIndex, req.patientId, {
      patientName: patient.name,
      ambulanceId: amb.id,
      placeId: req.place,
      severity: req.severity
    });

    this.patients.logHistory(req.patientId, `Ambulance dispatched to ${hosp.name}`);

    const combinedPath = [...toPatient.path, ...toHospital.path.slice(1)];
    const totalDistance = toPatient.distanceKm + toHospital.distanceKm;
    const totalEta = toPatient.etaMinutes + toHospital.etaMinutes;

    return {
      success: true,
      gotBed: admission.admitted,
      request: req,
      patient,
      ambulance: amb,
      hospital: hosp,
      toPatient,
      toHospital,
      combinedPath,
      totalDistance,
      totalEta,
      message: admission.admitted
        ? `${amb.label} dispatched for #${patient.id} ${patient.name} -> ${hosp.name} (${totalDistance} km, ~${totalEta} min). Bed reserved.`
        : `${amb.label} transported #${patient.id} ${patient.name} (${totalDistance} km), but all beds are full — added to Bed Waitlist Queue.`
    };
  }

  resetAll() {
    this.requests = new RequestHeap();
    this.bedQueue = new BedQueue();
    this.ambulances = [];
    this.hospitals = [];
    this.activeRecords = [];
    this.nextOrder = 1;
    this._initFromMapData();
    this.hospitals.forEach((h) => this._syncMapHospitalBeds(h));
  }
}

export const dispatcher = new Dispatcher(cityMap, patientTree);
