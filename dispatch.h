#pragma once
#include "records.h"
#include "routing.h"

class Request {
public:
    int patientId;
    int severity;   // 1 is most critical
    int place;
    int order;      // arrival number, breaks ties

    Request() {
        this->patientId = 0;
        this->severity = 0;
        this->place = 0;
        this->order = 0;
    }
};

const int MAX_REQUESTS = 100;

class RequestHeap {
private:
    Request items[MAX_REQUESTS];
    int count;

    // true if a should be served before b
    bool before(Request a, Request b) {
        if (a.severity != b.severity) return a.severity < b.severity;
        return a.order < b.order;
    }

    void swapItems(int i, int j) {
        Request temp = this->items[i];
        this->items[i] = this->items[j];
        this->items[j] = temp;
    }

    void moveUp(int i) {
        while (i > 0) {
            int parent = (i - 1) / 2;
            if (before(this->items[i], this->items[parent])) {
                swapItems(i, parent);
                i = parent;
            }
            else break;
        }
    }

    void moveDown(int i) {
        while (true) {
            int left = 2 * i + 1;
            int right = 2 * i + 2;
            int smallest = i;

            if (left < this->count && before(this->items[left], this->items[smallest])) smallest = left;
            if (right < this->count && before(this->items[right], this->items[smallest])) smallest = right;

            if (smallest == i) break;
            swapItems(i, smallest);
            i = smallest;
        }
    }

public:
    RequestHeap() {
        this->count = 0;
    }

    bool isEmpty() {
        return this->count == 0;
    }

    bool isFull() {
        return this->count == MAX_REQUESTS;
    }

    int size() {
        return this->count;
    }

    bool push(Request r) {
        if (isFull()) {
            cout << "Request list is full" << endl;
            return false;
        }
        this->items[this->count] = r;
        moveUp(this->count);
        this->count++;
        return true;
    }

    Request peek() {
        return this->items[0];
    }

    Request pop() {
        Request top = this->items[0];
        this->count--;
        this->items[0] = this->items[this->count];
        moveDown(0);
        return top;
    }
};

class Ambulance {
public:
    int id;
    int place;
    bool available;

    Ambulance() {
        this->id = 0;
        this->place = 0;
        this->available = true;
    }
};

class Hospital {
public:
    string name;
    int place;
    int freeBeds;

    Hospital() {
        this->place = 0;
        this->freeBeds = 0;
    }
};

class Dispatcher {
public:
    void addRequest(Request r);
    void dispatchNext(CityMap& map, PatientTree& patients);
    void freeAmbulance(int id);
    void showStatus();
};