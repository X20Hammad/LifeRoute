// data/map-data.js

const MAP_DATA = {
  // Average speed used for ETA calculation (matches C++ README spec: 40 km/h)
  AVG_SPEED_KMH: 40,

  // Islamabad Nodes with SVG canvas coordinates (800x480 viewport)
  locations: [
    { id: 0, name: "E-9 (Air University)", x: 140, y: 110, type: "landmark" },
    { id: 1, name: "F-8 Markaz", x: 290, y: 140, type: "sector" },
    { id: 2, name: "F-7 Jinnah Super", x: 430, y: 120, type: "sector" },
    { id: 3, name: "Blue Area", x: 520, y: 200, type: "sector" },
    { id: 4, name: "PIMS Hospital (G-8)", x: 370, y: 240, type: "hospital", totalBeds: 12, freeBeds: 3 },
    { id: 5, name: "G-9 Markaz", x: 210, y: 260, type: "sector" },
    { id: 6, name: "G-10 Markaz", x: 110, y: 310, type: "sector" },
    { id: 7, name: "Shifa Int. Hospital (H-8)", x: 380, y: 360, type: "hospital", totalBeds: 10, freeBeds: 2 },
    { id: 8, name: "Zero Point", x: 500, y: 310, type: "landmark" },
    { id: 9, name: "Polyclinic Hospital (G-6)", x: 640, y: 160, type: "hospital", totalBeds: 8, freeBeds: 1 },
    { id: 10, name: "I-8 Markaz", x: 580, y: 400, type: "sector" },
    { id: 11, name: "Faizabad Interchange", x: 690, y: 340, type: "landmark" }
  ],

  // Undirected weighted edges (distances in km)
  roads: [
    { from: 0, to: 1, distance: 3.2, isBlocked: false },
    { from: 0, to: 5, distance: 4.1, isBlocked: false },
    { from: 1, to: 2, distance: 2.5, isBlocked: false },
    { from: 1, to: 4, distance: 2.1, isBlocked: false },
    { from: 1, to: 5, distance: 2.8, isBlocked: false },
    { from: 2, to: 3, distance: 2.4, isBlocked: false },
    { from: 2, to: 9, distance: 3.5, isBlocked: false },
    { from: 3, to: 4, distance: 2.7, isBlocked: false },
    { from: 3, to: 8, distance: 2.3, isBlocked: false },
    { from: 3, to: 9, distance: 2.2, isBlocked: false },
    { from: 4, to: 5, distance: 2.6, isBlocked: false },
    { from: 4, to: 7, distance: 3.0, isBlocked: false },
    { from: 4, to: 8, distance: 2.4, isBlocked: false },
    { from: 5, to: 6, distance: 2.3, isBlocked: false },
    { from: 5, to: 7, distance: 3.8, isBlocked: false },
    { from: 6, to: 7, distance: 4.5, isBlocked: false },
    { from: 7, to: 8, distance: 2.5, isBlocked: false },
    { from: 7, to: 10, distance: 3.1, isBlocked: false },
    { from: 8, to: 10, distance: 3.4, isBlocked: false },
    { from: 8, to: 11, distance: 3.9, isBlocked: false },
    { from: 9, to: 11, distance: 4.8, isBlocked: false },
    { from: 10, to: 11, distance: 2.7, isBlocked: false }
  ],

  // Initial Ambulance Fleet
  initialAmbulances: [
    { id: "AMB-01", locationId: 4, status: "Available" },
    { id: "AMB-02", locationId: 9, status: "Available" },
    { id: "AMB-03", locationId: 5, status: "Available" },
    { id: "AMB-04", locationId: 11, status: "Available" }
  ]
};
