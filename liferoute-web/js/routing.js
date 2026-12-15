// js/routing.js
// Phase 2: Separate-Chaining Hash Table (SIZE = 53), Adjacency List Graph, & Min-Heap Dijkstra

import { MAP_DATA } from "../data/map-data.js";

/**
 * Reusable Binary Min-Heap Priority Queue for O((V + E) log V) Dijkstra
 */
export class DijkstraMinHeap {
  constructor() {
    this.heap = [];
  }

  isEmpty() {
    return this.heap.length === 0;
  }

  push(nodeId, dist) {
    this.heap.push({ nodeId, dist });
    this._bubbleUp(this.heap.length - 1);
  }

  pop() {
    if (this.heap.length === 0) return null;
    const min = this.heap[0];
    const last = this.heap.pop();
    if (this.heap.length > 0) {
      this.heap[0] = last;
      this._bubbleDown(0);
    }
    return min;
  }

  _bubbleUp(idx) {
    while (idx > 0) {
      const parent = Math.floor((idx - 1) / 2);
      if (this.heap[idx].dist < this.heap[parent].dist) {
        [this.heap[idx], this.heap[parent]] = [this.heap[parent], this.heap[idx]];
        idx = parent;
      } else {
        break;
      }
    }
  }

  _bubbleDown(idx) {
    const len = this.heap.length;
    while (true) {
      let smallest = idx;
      const left = 2 * idx + 1;
      const right = 2 * idx + 2;

      if (left < len && this.heap[left].dist < this.heap[smallest].dist) {
        smallest = left;
      }
      if (right < len && this.heap[right].dist < this.heap[smallest].dist) {
        smallest = right;
      }
      if (smallest === idx) break;

      [this.heap[idx], this.heap[smallest]] = [this.heap[smallest], this.heap[idx]];
      idx = smallest;
    }
  }
}

/**
 * Node for Hash Table Separate Chaining (mirrors HashNode in routing.h)
 */
class HashNode {
  constructor(key, displayName, value) {
    this.key = key;                 // Normalized lowercase lookup key
    this.displayName = displayName; // Original place name (e.g., "PIMS Hospital")
    this.value = value;             // Location ID
    this.next = null;
  }
}

/**
 * Hand-written Hash Table with Separate Chaining (SIZE = 53 matching PlaceTable in routing.h)
 */
export class PlaceTable {
  constructor(size = MAP_DATA.HASH_TABLE_SIZE || 53) {
    this.size = size;
    this.buckets = new Array(this.size).fill(null);
  }

  _hash(key) {
    const normalized = String(key).trim().toLowerCase();
    let h = 0;
    for (let i = 0; i < normalized.length; i++) {
      h = (h * 31 + normalized.charCodeAt(i)) % this.size;
    }
    return h;
  }

  insert(name, value) {
    const normalized = String(name).trim().toLowerCase();
    const h = this._hash(normalized);

    let curr = this.buckets[h];
    while (curr !== null) {
      if (curr.key === normalized) {
        curr.value = value;
        curr.displayName = name;
        return;
      }
      curr = curr.next;
    }

    const node = new HashNode(normalized, name, value);
    node.next = this.buckets[h];
    this.buckets[h] = node;
  }

  find(name) {
    const normalized = String(name).trim().toLowerCase();
    const h = this._hash(normalized);
    for (let n = this.buckets[h]; n !== null; n = n.next) {
      if (n.key === normalized) return n.value;
    }
    return -1;
  }

  /**
   * Formats active (non-null) buckets plus collision summary for the live DSA drawer
   */
  getDebugString() {
    const lines = [];
    let occupied = 0;
    let collisions = 0;

    for (let i = 0; i < this.size; i++) {
      if (this.buckets[i] !== null) {
        occupied++;
        const chain = [];
        let curr = this.buckets[i];
        while (curr !== null) {
          chain.push(`"${curr.displayName}" -> #${curr.value}`);
          curr = curr.next;
        }
        if (chain.length > 1) collisions += chain.length - 1;
        lines.push(`Bucket[${String(i).padStart(2, "0")}]: ${chain.join(" -> ")}`);
      }
    }

    const header = `Table Size: ${this.size} | Occupied: ${occupied} | Collisions: ${collisions}`;
    return [header, "-----------------------------------------", ...lines].join("\n");
  }
}

/**
 * Adjacency List CityMap & Min-Heap Dijkstra Shortest Path Engine
 */
export class CityMap {
  constructor(mapData = MAP_DATA) {
    this.locations = JSON.parse(JSON.stringify(mapData.locations));
    this.roads = JSON.parse(JSON.stringify(mapData.roads));
    this.locationById = new Map();
    this.adjList = new Map();
    this.table = new PlaceTable(mapData.HASH_TABLE_SIZE || 53);

    this._buildGraph();
  }

  _buildGraph() {
    this.locationById.clear();
    this.adjList.clear();

    for (const loc of this.locations) {
      this.locationById.set(loc.id, loc);
      this.adjList.set(loc.id, []);
      this.table.insert(loc.name, loc.id);
    }

    this.roads.forEach((road, roadIndex) => {
      this.adjList.get(road.from).push({ to: road.to, distance: road.distance, roadIndex });
      this.adjList.get(road.to).push({ to: road.from, distance: road.distance, roadIndex });
    });
  }

  /**
   * O(1) lookup by location ID
   */
  getLocationById(id) {
    return this.locationById.get(Number(id)) || null;
  }

  /**
   * O(1) average hash-table lookup by place name (mirrors CityMap::findPlace)
   */
  findPlace(name) {
    return this.table.find(name);
  }

  placeName(id) {
    const loc = this.getLocationById(id);
    return loc ? loc.name : "Unknown";
  }

  toggleRoadBlock(fromId, toId) {
    const u = Number(fromId);
    const v = Number(toId);
    const road = this.roads.find(
      (r) => (r.from === u && r.to === v) || (r.from === v && r.to === u)
    );
    if (!road) return null;
    road.isBlocked = !road.isBlocked;
    return road;
  }

  setBlocked(fromId, toId, blocked) {
    const u = Number(fromId);
    const v = Number(toId);
    const road = this.roads.find(
      (r) => (r.from === u && r.to === v) || (r.from === v && r.to === u)
    );
    if (!road) return false;
    road.isBlocked = Boolean(blocked);
    return true;
  }

  resetAllRoadblocks() {
    for (const road of this.roads) {
      road.isBlocked = false;
    }
  }

  /**
   * Dijkstra's Algorithm backed by binary Min-Heap: O((V + E) log V)
   * Uses exact C++ ETA formula from routing.h: Math.floor((distance * 3 + 1) / 2)
   */
  findRoute(fromId, toId) {
    const src = Number(fromId);
    const dest = Number(toId);

    if (!this.locationById.has(src) || !this.locationById.has(dest)) {
      return { found: false, path: [], pathNames: [], distanceKm: -1, etaMinutes: -1 };
    }

    if (src === dest) {
      return {
        found: true,
        path: [src],
        pathNames: [this.placeName(src)],
        distanceKm: 0,
        etaMinutes: 0
      };
    }

    const dist = new Map();
    const previous = new Map();
    const visited = new Set();

    for (const loc of this.locations) {
      dist.set(loc.id, Infinity);
      previous.set(loc.id, null);
    }
    dist.set(src, 0);

    const pq = new DijkstraMinHeap();
    pq.push(src, 0);

    while (!pq.isEmpty()) {
      const { nodeId: u, dist: currentDist } = pq.pop();

      if (visited.has(u)) continue;
      visited.add(u);

      if (u === dest) break;

      const neighbors = this.adjList.get(u) || [];
      for (const edge of neighbors) {
        const road = this.roads[edge.roadIndex];
        if (road && road.isBlocked) continue;

        if (!visited.has(edge.to)) {
          const candidate = currentDist + edge.distance;
          if (candidate < dist.get(edge.to)) {
            dist.set(edge.to, candidate);
            previous.set(edge.to, u);
            pq.push(edge.to, candidate);
          }
        }
      }
    }

    const totalDistance = dist.get(dest);
    if (totalDistance === undefined || totalDistance === Infinity) {
      return { found: false, path: [], pathNames: [], distanceKm: -1, etaMinutes: -1 };
    }

    const path = [];
    let crawl = dest;
    while (crawl !== null) {
      path.unshift(crawl);
      crawl = previous.get(crawl);
    }

    const pathNames = path.map((id) => this.placeName(id));
    // Exact C++ integer ETA formula from routing.h: (r.distance * 3 + 1) / 2
    const etaMinutes = Math.floor((totalDistance * 3 + 1) / 2);

    return {
      found: true,
      path,
      pathNames,
      distanceKm: totalDistance,
      etaMinutes
    };
  }
}

export const cityMap = new CityMap(MAP_DATA);
