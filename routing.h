#pragma once
#include <iostream>
#include <string>
#include <fstream>
using namespace std;

const int MAX_PLACES = 50;

class Route {
public:
    int places[MAX_PLACES];
    int count;
    int distance;

    Route() {
        this->count = 0;
        this->distance = -1;
    }
};

class Road {
public:
    int to;
    int distance;
    bool blocked;
    Road* next;

    Road(int to, int distance) {
        this->to = to;
        this->distance = distance;
        this->blocked = false;
        this->next = NULL;
    }
};

class HashNode {
public:
    string key;
    int value;
    HashNode* next;

    HashNode(string key, int value) {
        this->key = key;
        this->value = value;
        this->next = NULL;
    }
};

// hash table with chaining, used to look up a place by name
class PlaceTable {
private:
    static const int SIZE = 53;
    HashNode* buckets[SIZE];

    int hash(string key) {
        int h = 0;
        for (int i = 0; i < (int)key.length(); i++) {
            h = (h * 31 + key[i]) % SIZE;
        }
        return h;
    }

public:
    PlaceTable() {
        for (int i = 0; i < SIZE; i++) this->buckets[i] = NULL;
    }

    void insert(string key, int value) {
        int h = hash(key);
        HashNode* n = new HashNode(key, value);
        n->next = this->buckets[h];
        this->buckets[h] = n;
    }

    int find(string key) {
        for (HashNode* n = this->buckets[hash(key)]; n != NULL; n = n->next) {
            if (n->key == key) return n->value;
        }
        return -1;
    }
};

class CityMap {
private:
    string names[MAX_PLACES];
    Road* roads[MAX_PLACES];
    PlaceTable table;
    int total;

    void addRoad(int from, int to, int distance) {
        Road* r = new Road(to, distance);
        r->next = this->roads[from];
        this->roads[from] = r;
    }

public:
    CityMap() {
        this->total = 0;
        for (int i = 0; i < MAX_PLACES; i++) this->roads[i] = NULL;
    }

    // call only once
    void load(string file) {
        ifstream in(file.c_str());
        if (!in) {
            cout << "Could not open " << file << endl;
            return;
        }

        int count;
        in >> count;
        if (!in || count < 1 || count > MAX_PLACES) {
            cout << "Invalid number of places" << endl;
            return;
        }
        in.ignore(1000, '\n');

        for (int i = 0; i < count; i++) getline(in >> ws, this->names[i]);
        this->total = count;
        for (int i = 0; i < count; i++) this->table.insert(this->names[i], i);

        int from, to, distance;
        while (in >> from >> to >> distance) {
            if (from < 0 || from >= count || to < 0 || to >= count || distance <= 0) {
                cout << "Skipped invalid road" << endl;
                continue;
            }
            addRoad(from, to, distance);
            addRoad(to, from, distance);
        }
    }

    int findPlace(string name) {
        return this->table.find(name);
    }

    string placeName(int index) {
        if (index < 0 || index >= this->total) return "Unknown";
        return this->names[index];
    }

    void showMap() {
        for (int i = 0; i < this->total; i++) {
            cout << i << ". " << this->names[i] << ": ";
            for (Road* r = this->roads[i]; r != NULL; r = r->next) {
                cout << this->names[r->to] << " (" << r->distance << " km)  ";
            }
            cout << endl;
        }
    }

    // Dijkstra's algorithm, blocked roads are skipped
    // distance is -1 if there is no route
    Route findRoute(int from, int to) {
        Route result;
        if (from < 0 || from >= this->total || to < 0 || to >= this->total) return result;

        const int INF = 1000000;
        int dist[MAX_PLACES];
        int previous[MAX_PLACES];
        bool done[MAX_PLACES];

        for (int i = 0; i < this->total; i++) {
            dist[i] = INF;
            previous[i] = -1;
            done[i] = false;
        }
        dist[from] = 0;

        for (int step = 0; step < this->total; step++) {
            int u = -1;
            for (int i = 0; i < this->total; i++) {
                if (!done[i] && dist[i] < INF && (u == -1 || dist[i] < dist[u])) u = i;
            }
            if (u == -1) break;
            done[u] = true;
            if (u == to) break;

            for (Road* r = this->roads[u]; r != NULL; r = r->next) {
                if (r->blocked) continue;
                if (dist[u] + r->distance < dist[r->to]) {
                    dist[r->to] = dist[u] + r->distance;
                    previous[r->to] = u;
                }
            }
        }

        if (dist[to] == INF) return result;

        // walk back from the destination, then reverse
        int path[MAX_PLACES];
        int length = 0;
        for (int at = to; at != -1; at = previous[at]) {
            path[length] = at;
            length++;
        }
        for (int i = 0; i < length; i++) {
            result.places[i] = path[length - 1 - i];
        }
        result.count = length;
        result.distance = dist[to];
        return result;
    }

    void printRoute(Route r) {
        if (r.distance < 0) {
            cout << "No route found" << endl;
            return;
        }
        for (int i = 0; i < r.count; i++) {
            cout << placeName(r.places[i]);
            if (i < r.count - 1) cout << " -> ";
        }
        cout << endl;
        // time is estimated at an average speed of 40 km/h
        cout << "Distance: " << r.distance << " km, about " << (r.distance * 3 + 1) / 2 << " min" << endl;
    }

    // sets the blocked flag on the road in both directions
    // returns false if the two places are not connected
    bool setBlocked(int from, int to, bool value) {
        if (from < 0 || from >= this->total || to < 0 || to >= this->total) return false;

        bool found = false;
        for (Road* r = this->roads[from]; r != NULL; r = r->next) {
            if (r->to == to) {
                r->blocked = value;
                found = true;
            }
        }
        for (Road* r = this->roads[to]; r != NULL; r = r->next) {
            if (r->to == from) r->blocked = value;
        }
        return found;
    }

    bool blockRoad(int from, int to) {
        if (!setBlocked(from, to, true)) {
            cout << "No road between these places" << endl;
            return false;
        }
        return true;
    }

    bool unblockRoad(int from, int to) {
        if (!setBlocked(from, to, false)) {
            cout << "No road between these places" << endl;
            return false;
        }
        return true;
    }

    void showBlockedRoads() {
        bool any = false;
        for (int i = 0; i < this->total; i++) {
            for (Road* r = this->roads[i]; r != NULL; r = r->next) {
                // each two-way road is printed once
                if (r->blocked && i < r->to) {
                    cout << this->names[i] << " <-> " << this->names[r->to] << endl;
                    any = true;
                }
            }
        }
        if (!any) cout << "No blocked roads" << endl;
    }
};