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

class CityMap {
private:
    string names[MAX_PLACES];
    Road* roads[MAX_PLACES];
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
        for (int i = 0; i < this->total; i++) {
            if (this->names[i] == name) return i;
        }
        return -1;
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

    Route findRoute(int from, int to);
    void printRoute(Route r);
    void blockRoad(int from, int to);
    void unblockRoad(int from, int to);
};