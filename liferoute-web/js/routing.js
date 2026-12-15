// js/routing.js
// Module 4: Location Hash Table (Chaining), Adjacency List Graph, & Dijkstra's Algorithm

/**
 * Node for Hash Table Separate Chaining
 */
class HashNode {
  constructor(key, value) {
    this.key = key;     // Normalized place name
    this.value = value; // Location node ID
    this.next = null;
  }
}

/**
 * Hand-written Hash Table with Separate Chaining for O(1) average place-name lookup
 */
class LocationHashTable {
  constructor(bucketCount = 7) {
    this.bucketCount = bucketCount;
    this.buckets = new Array(bucketCount).fill(null);
  }

  _hash(key) {
    const normalized = String(key).trim().toLowerCase();
    let hash = 0;
    const prime = 31;
    for (let i = 0; i < normalized.length; i++) {
      hash = (hash * prime + normalized.charCodeAt(i)) % this.bucketCount;
    }
    return hash;
  }

  insert(name, locationId) {
    const normalized = String(name).trim().toLowerCase();
    const index = this._hash(normalized);
    let head = this.buckets[index];

    // Update if key already exists
    let curr = head;
    while (curr) {
      if (curr.key === normalized) {
        curr.value = locationId;
        return;
      }
      curr = curr.next;
    }

    // Insert at head of chain
    const newNode = new HashNode(normalized, locationId);
    newNode.next = head;
    this.buckets[index] = newNode;
  }

  get(name) {
    const normalized = String(name).trim().toLowerCase();
    const index = this._hash(normalized);
    let curr = this.buckets[index];
    while (curr) {
      if (curr.key === normalized) {
        return curr.value;
      }
      curr = curr.next;
    }
    return null;
  }

  /**
   * Formats chaining buckets for the live DSA Inspector Drawer
   */
  getDebugString() {
    return this.buckets
      .map((head, idx) => {
        const chain = [];
        let curr = head;
        while (curr) {
          chain.push(`"${curr.key}" -> #${curr.value}`);
          curr = curr.next;
        }
        return `Bucket[${idx}]: ${chain.length > 0 ? chain.join(" -> ") : "NULL"}`;
      })
      .join("\n");
  }
}

/**
 * Adjacency List Graph & Dijkstra Shortest Path Router
 */
class CityRoutingGraph {
  constructor(mapData) {
    this.avgSpeedKmh = mapData.AVG_SPEED_KMH || 40;
    this.locations = JSON.parse(JSON.stringify(mapData.locations));
    this.roads = JSON.parse(JSON.stringify(mapData.roads));
    this.adjList = new Map();
    this.placeLookup = new LocationHashTable(7);

    this._buildGraph();
  }

  _buildGraph() {
    this.adjList.clear();

    // Register vertices and populate Hash Table
    this.locations.forEach((loc) => {
      this.adjList.set(loc.id, []);
      this.placeLookup.insert(loc.name, loc.id);
    });

    // Populate undirected weighted edges
    this.roads.forEach((road, roadIndex) => {
      this.adjList.get(road.from).push({
        to: road.to,
        distance: road.distance,
        roadIndex
      });
      this.adjList.get(road.to).push({
        to: road.from,
        distance: road.distance,
        roadIndex
      });
    });
  }

  getLocationById(id) {
    return this.locations.find((loc) => loc.id === Number(id)) || null;
  }

  getLocationIdByName(name) {
    return this.placeLookup.get(name);
  }

  /**
   * Toggle block/unblock status on a road edge
   */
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

  setRoadBlocked(fromId, toId, blockedState) {
    const u = Number(fromId);
    const v = Number(toId);
    const road = this.roads.find(
      (r) => (r.from === u && r.to === v) || (r.from === v && r.to === u)
    );
    if (road) {
      road.isBlocked = Boolean(blockedState);
    }
    return road;
  }

  resetAllRoadblocks() {
    this.roads.forEach((r) => {
      r.isBlocked = false;
    });
  }

  /**
   * Dijkstra's Algorithm avoiding blocked roads
   * Returns { found, path, pathNames, distanceKm, etaMinutes }
   */
  findShortestPath(startId, endId) {
    const src = Number(startId);
    const dest = Number(endId);

    if (src === dest) {
      const loc = this.getLocationById(src);
      return {
        found: true,
        path: [src],
        pathNames: loc ? [loc.name] : [],
        distanceKm: 0,
        etaMinutes: 0
      };
    }

    const distances = new Map();
    const previous = new Map();
    const visited = new Set();

    this.locations.forEach((loc) => {
      distances.set(loc.id, Infinity);
      previous.set(loc.id, null);
    });
    distances.set(src, 0);

    // Simple priority selection over vertices (V = 12)
    while (visited.size < this.locations.length) {
      let currentId = null;
      let smallestDist = Infinity;

      for (const [nodeId, dist] of distances.entries()) {
        if (!visited.has(nodeId) && dist < smallestDist) {
          smallestDist = dist;
          currentId = nodeId;
        }
      }

      if (currentId === null || currentId === dest) {
        break;
      }

      visited.add(currentId);

      const neighbors = this.adjList.get(currentId) || [];
      for (const edge of neighbors) {
        const roadObj = this.roads[edge.roadIndex];
        // Skip blocked roads so Dijkstra dynamically reroutes around them
        if (roadObj && roadObj.isBlocked) continue;

        if (!visited.has(edge.to)) {
          const candidateDist = distances.get(currentId) + edge.distance;
          if (candidateDist < distances.get(edge.to)) {
            distances.set(edge.to, candidateDist);
            previous.set(edge.to, currentId);
          }
        }
      }
    }

    const totalDistance = distances.get(dest);
    if (totalDistance === undefined || totalDistance === Infinity) {
      return {
        found: false,
        path: [],
        pathNames: [],
        distanceKm: Infinity,
        etaMinutes: Infinity
      };
    }

    // Reconstruct shortest path
    const path = [];
    let crawl = dest;
    while (crawl !== null) {
      path.unshift(crawl);
      crawl = previous.get(crawl);
    }

    const pathNames = path.map((id) => {
      const loc = this.getLocationById(id);
      return loc ? loc.name : `Node ${id}`;
    });

    const distanceKm = Number(totalDistance.toFixed(2));
    // ETA at 40 km/h average speed
    const etaMinutes = Math.max(1, Math.round((distanceKm / this.avgSpeedKmh) * 60));

    return {
      found: true,
      path,
      pathNames,
      distanceKm,
      etaMinutes
    };
  }
}

// Expose global instance for Module 5 (dispatch.js) & Module 6 (app.js)
window.routingGraph = new CityRoutingGraph(MAP_DATA);
