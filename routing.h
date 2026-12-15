#pragma once
#include <iostream>
#include <string>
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

class CityMap {
public:
    void load(string file);
    int findPlace(string name);
    string placeName(int index);
    Route findRoute(int from, int to);
    void printRoute(Route r);
    void blockRoad(int from, int to);
    void unblockRoad(int from, int to);
};
