// data/map-data.js
// Phase 2: Exact 1:1 parity with C++ map.txt, main.cpp, routing.h, and dispatch.h

export const MAP_DATA = {
  // C++ ETA formula from routing.h: Math.floor((distance * 3 + 1) / 2) ~ 40 km/h
  AVG_SPEED_KMH: 40,

  // Hash Table prime bucket count matching PlaceTable::SIZE = 53 in routing.h
  HASH_TABLE_SIZE: 53,

  // Exact 22 Islamabad locations from map.txt (indices 0..21)
  // Coordinates arranged geographically (North=E/F, Central=G, South=H/I, East=Blue Area/Faizabad)
  locations: [
    { id: 0,  name: "F-6",            x: 620, y: 120, type: "sector" },
    { id: 1,  name: "F-7",            x: 490, y: 120, type: "sector" },
    { id: 2,  name: "F-8",            x: 360, y: 120, type: "sector" },
    { id: 3,  name: "F-10",           x: 210, y: 120, type: "sector" },
    { id: 4,  name: "F-11",           x: 80,  y: 120, type: "sector" },
    { id: 5,  name: "G-6",            x: 620, y: 230, type: "sector" },
    { id: 6,  name: "G-7",            x: 490, y: 230, type: "sector" },
    { id: 7,  name: "G-8",            x: 360, y: 230, type: "sector" },
    { id: 8,  name: "G-9",            x: 260, y: 230, type: "sector" },
    { id: 9,  name: "G-10",           x: 170, y: 230, type: "sector" },
    { id: 10, name: "G-11",           x: 80,  y: 230, type: "sector" },
    { id: 11, name: "H-8",            x: 360, y: 360, type: "sector" },
    { id: 12, name: "H-9",            x: 260, y: 360, type: "sector" },
    { id: 13, name: "I-8",            x: 360, y: 465, type: "sector" },
    { id: 14, name: "I-9",            x: 260, y: 465, type: "sector" },
    { id: 15, name: "I-10",           x: 150, y: 465, type: "sector" },
    { id: 16, name: "E-7",            x: 560, y: 45,  type: "landmark" },
    { id: 17, name: "E-11",           x: 80,  y: 45,  type: "landmark" },
    { id: 18, name: "Blue Area",      x: 555, y: 175, type: "landmark" },
    { id: 19, name: "Faizabad",       x: 530, y: 415, type: "landmark" },
    { id: 20, name: "PIMS Hospital",  x: 425, y: 175, type: "hospital", totalBeds: 5, freeBeds: 5 },
    { id: 21, name: "Shifa Hospital", x: 460, y: 335, type: "hospital", totalBeds: 4, freeBeds: 4 }
  ],

  // Exact 30 undirected weighted edges from map.txt
  roads: [
    { from: 0,  to: 1,  distance: 3, isBlocked: false },
    { from: 1,  to: 2,  distance: 3, isBlocked: false },
    { from: 2,  to: 3,  distance: 3, isBlocked: false },
    { from: 3,  to: 4,  distance: 3, isBlocked: false },
    { from: 5,  to: 6,  distance: 2, isBlocked: false },
    { from: 6,  to: 7,  distance: 3, isBlocked: false },
    { from: 7,  to: 8,  distance: 3, isBlocked: false },
    { from: 8,  to: 9,  distance: 3, isBlocked: false },
    { from: 9,  to: 10, distance: 3, isBlocked: false },
    { from: 0,  to: 5,  distance: 2, isBlocked: false },
    { from: 1,  to: 6,  distance: 2, isBlocked: false },
    { from: 2,  to: 7,  distance: 2, isBlocked: false },
    { from: 3,  to: 9,  distance: 2, isBlocked: false },
    { from: 4,  to: 10, distance: 2, isBlocked: false },
    { from: 0,  to: 16, distance: 3, isBlocked: false },
    { from: 4,  to: 17, distance: 3, isBlocked: false },
    { from: 0,  to: 18, distance: 2, isBlocked: false },
    { from: 6,  to: 18, distance: 2, isBlocked: false },
    { from: 7,  to: 20, distance: 1, isBlocked: false },
    { from: 2,  to: 20, distance: 2, isBlocked: false },
    { from: 7,  to: 11, distance: 2, isBlocked: false },
    { from: 8,  to: 12, distance: 2, isBlocked: false },
    { from: 11, to: 12, distance: 3, isBlocked: false },
    { from: 11, to: 21, distance: 2, isBlocked: false },
    { from: 11, to: 13, distance: 2, isBlocked: false },
    { from: 12, to: 14, distance: 2, isBlocked: false },
    { from: 13, to: 14, distance: 3, isBlocked: false },
    { from: 14, to: 15, distance: 3, isBlocked: false },
    { from: 13, to: 19, distance: 3, isBlocked: false },
    { from: 11, to: 19, distance: 4, isBlocked: false }
  ],

  // Exact initial ambulance fleet from main.cpp:
  // Ambulance 1 at F-6 (0), Ambulance 2 at G-9 (8), Ambulance 3 at I-8 (13)
  initialAmbulances: [
    { id: 1, label: "AMB-1", locationId: 0,  available: true },
    { id: 2, label: "AMB-2", locationId: 8,  available: true },
    { id: 3, label: "AMB-3", locationId: 13, available: true }
  ]
};
