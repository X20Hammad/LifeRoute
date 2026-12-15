#pragma once
#include "records.h"
#include "routing.h"

class Request {
public:
    int patientId;
    int severity;
    int place;
    int order;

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

    bool contains(int patientId) {
        for (int i = 0; i < this->count; i++) {
            if (this->items[i].patientId == patientId) return true;
        }
        return false;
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
    int totalBeds;

    Hospital() {
        this->place = 0;
        this->freeBeds = 0;
        this->totalBeds = 0;
    }
};

class QueueNode {
public:
    int patientId;
    QueueNode* next;

    QueueNode(int patientId) {
        this->patientId = patientId;
        this->next = NULL;
    }
};

class BedQueue {
private:
    QueueNode* front;
    QueueNode* back;
    int count;

public:
    BedQueue() {
        this->front = NULL;
        this->back = NULL;
        this->count = 0;
    }

    bool isEmpty() {
        return this->count == 0;
    }

    int size() {
        return this->count;
    }

    void enqueue(int patientId) {
        QueueNode* n = new QueueNode(patientId);
        if (this->back == NULL) this->front = n;
        else this->back->next = n;
        this->back = n;
        this->count++;
    }

    int dequeue() {
        QueueNode* n = this->front;
        int patientId = n->patientId;
        this->front = n->next;
        if (this->front == NULL) this->back = NULL;
        delete n;
        this->count--;
        return patientId;
    }
};

const int MAX_AMBULANCES = 20;
const int MAX_HOSPITALS = 10;
const int MAX_ACTIVE = 100;

class Dispatcher {
private:
    RequestHeap requests;
    BedQueue bedQueue;
    Ambulance ambulances[MAX_AMBULANCES];
    Hospital hospitals[MAX_HOSPITALS];
    int activeId[MAX_ACTIVE];
    int activeHospital[MAX_ACTIVE];
    int activeCount;
    int ambulanceCount;
    int hospitalCount;
    int nextOrder;

    int findActive(int patientId) {
        for (int i = 0; i < this->activeCount; i++) {
            if (this->activeId[i] == patientId) return i;
        }
        return -1;
    }

public:
    Dispatcher() {
        this->activeCount = 0;
        this->ambulanceCount = 0;
        this->hospitalCount = 0;
        this->nextOrder = 1;
    }

    bool addAmbulance(int id, int place) {
        if (this->ambulanceCount == MAX_AMBULANCES) {
            cout << "Ambulance list is full" << endl;
            return false;
        }
        for (int i = 0; i < this->ambulanceCount; i++) {
            if (this->ambulances[i].id == id) {
                cout << "Ambulance ID already exists" << endl;
                return false;
            }
        }
        this->ambulances[this->ambulanceCount].id = id;
        this->ambulances[this->ambulanceCount].place = place;
        this->ambulances[this->ambulanceCount].available = true;
        this->ambulanceCount++;
        return true;
    }

    bool addHospital(string name, int place, int beds) {
        if (this->hospitalCount == MAX_HOSPITALS) {
            cout << "Hospital list is full" << endl;
            return false;
        }
        if (beds < 0) {
            cout << "Beds cannot be negative" << endl;
            return false;
        }
        this->hospitals[this->hospitalCount].name = name;
        this->hospitals[this->hospitalCount].place = place;
        this->hospitals[this->hospitalCount].freeBeds = beds;
        this->hospitals[this->hospitalCount].totalBeds = beds;
        this->hospitalCount++;
        return true;
    }

    bool addRequest(Request r) {
        if (r.severity < 1 || r.severity > 5) {
            cout << "Severity must be between 1 and 5" << endl;
            return false;
        }
        if (findActive(r.patientId) != -1) {
            cout << "Patient " << r.patientId << " is already admitted or waiting for a bed" << endl;
            return false;
        }
        if (this->requests.contains(r.patientId)) {
            cout << "Patient " << r.patientId << " already has a pending request" << endl;
            return false;
        }
        if (this->activeCount + this->requests.size() >= MAX_ACTIVE) {
            cout << "Too many active patients" << endl;
            return false;
        }
        r.order = this->nextOrder;
        if (!this->requests.push(r)) return false;
        this->nextOrder++;
        return true;
    }

    bool freeAmbulance(int id) {
        for (int i = 0; i < this->ambulanceCount; i++) {
            if (this->ambulances[i].id == id) {
                this->ambulances[i].available = true;
                return true;
            }
        }
        cout << "Ambulance not found" << endl;
        return false;
    }

    int getHospitalCount() {
        return this->hospitalCount;
    }

    string getHospitalName(int hospital) {
        if (hospital < 0 || hospital >= this->hospitalCount) return "Unknown";
        return this->hospitals[hospital].name;
    }

    bool hasFreeBed(int hospital) {
        if (hospital < 0 || hospital >= this->hospitalCount) return false;
        return this->hospitals[hospital].freeBeds > 0;
    }

    bool admit(int hospital, int patientId) {
        if (hospital < 0 || hospital >= this->hospitalCount) {
            cout << "Hospital not found" << endl;
            return false;
        }
        if (findActive(patientId) != -1 || this->activeCount == MAX_ACTIVE) {
            cout << "Patient " << patientId << " cannot be admitted again" << endl;
            return false;
        }

        this->activeId[this->activeCount] = patientId;
        if (this->hospitals[hospital].freeBeds > 0) {
            this->hospitals[hospital].freeBeds--;
            this->activeHospital[this->activeCount] = hospital;
            this->activeCount++;
            return true;
        }
        this->bedQueue.enqueue(patientId);
        this->activeHospital[this->activeCount] = -1;
        this->activeCount++;
        cout << "No free beds, patient " << patientId << " is waiting" << endl;
        return false;
    }

    void discharge(int patientId) {
        int index = findActive(patientId);
        if (index == -1) {
            cout << "Patient " << patientId << " is not admitted to any hospital" << endl;
            return;
        }
        int hospital = this->activeHospital[index];
        if (hospital == -1) {
            cout << "Patient " << patientId << " is still waiting for a bed" << endl;
            return;
        }

        this->activeCount--;
        this->activeId[index] = this->activeId[this->activeCount];
        this->activeHospital[index] = this->activeHospital[this->activeCount];

        if (!this->bedQueue.isEmpty()) {
            int waiting = this->bedQueue.dequeue();
            this->activeHospital[findActive(waiting)] = hospital;
            cout << "Patient " << patientId << " discharged, patient " << waiting << " admitted to "
                 << this->hospitals[hospital].name << endl;
            return;
        }
        this->hospitals[hospital].freeBeds++;
        cout << "Patient " << patientId << " discharged, a bed was freed at " << this->hospitals[hospital].name << endl;
    }

    void showStatus(CityMap& map) {
        cout << "Pending requests: " << this->requests.size() << endl;
        if (!this->requests.isEmpty()) {
            Request top = this->requests.peek();
            cout << "Most urgent: patient " << top.patientId << ", severity " << top.severity << endl;
        }

        cout << "Ambulances:" << endl;
        for (int i = 0; i < this->ambulanceCount; i++) {
            cout << "  " << this->ambulances[i].id << " at " << map.placeName(this->ambulances[i].place);
            if (this->ambulances[i].available) cout << " - available" << endl;
            else cout << " - busy" << endl;
        }

        cout << "Hospitals:" << endl;
        for (int i = 0; i < this->hospitalCount; i++) {
            cout << "  " << this->hospitals[i].name << " - " << this->hospitals[i].freeBeds
                 << " of " << this->hospitals[i].totalBeds << " beds free" << endl;
        }
        cout << "Patients waiting for a bed: " << this->bedQueue.size() << endl;
    }

    void dispatchNext(CityMap& map, PatientTree& patients) {
        if (this->requests.isEmpty()) {
            cout << "No pending requests" << endl;
            return;
        }

        Request r = this->requests.peek();

        if (map.placeName(r.place) == "Unknown") {
            this->requests.pop();
            cout << "Request for patient " << r.patientId << " discarded: invalid location" << endl;
            return;
        }

        Patient* p = patients.search(r.patientId);
        if (p == NULL) {
            this->requests.pop();
            cout << "Request for patient " << r.patientId << " discarded: patient not found" << endl;
            return;
        }

        int bestAmbulance = -1;
        Route toPatient;
        for (int i = 0; i < this->ambulanceCount; i++) {
            if (!this->ambulances[i].available) continue;
            Route rt = map.findRoute(this->ambulances[i].place, r.place);
            if (rt.distance < 0) continue;
            if (bestAmbulance == -1 || rt.distance < toPatient.distance) {
                bestAmbulance = i;
                toPatient = rt;
            }
        }
        if (bestAmbulance == -1) {
            cout << "No ambulance can reach patient " << r.patientId << " right now, the request is still waiting" << endl;
            return;
        }

        int bestHospital = -1;
        bool bestHasBed = false;
        Route toHospital;
        for (int i = 0; i < this->hospitalCount; i++) {
            Route rt = map.findRoute(r.place, this->hospitals[i].place);
            if (rt.distance < 0) continue;
            bool hasBed = this->hospitals[i].freeBeds > 0;

            bool better = false;
            if (bestHospital == -1) better = true;
            else if (hasBed && !bestHasBed) better = true;
            else if (hasBed == bestHasBed && rt.distance < toHospital.distance) better = true;

            if (better) {
                bestHospital = i;
                bestHasBed = hasBed;
                toHospital = rt;
            }
        }
        if (bestHospital == -1) {
            cout << "No hospital can be reached from patient " << r.patientId << "'s location, the request is still waiting" << endl;
            return;
        }

        this->requests.pop();
        this->ambulances[bestAmbulance].available = false;

        cout << "Dispatching ambulance " << this->ambulances[bestAmbulance].id << " for " << p->name
             << " (patient " << p->id << ", severity " << r.severity << ")" << endl;
        cout << "Ambulance to patient:" << endl;
        map.printRoute(toPatient);
        cout << "Patient to " << this->hospitals[bestHospital].name << ":" << endl;
        map.printRoute(toHospital);

        bool gotBed = admit(bestHospital, r.patientId);
        patients.logHistory(r.patientId, "Ambulance dispatched to " + this->hospitals[bestHospital].name);

        if (gotBed) cout << "Bed reserved at " << this->hospitals[bestHospital].name << endl;

        this->ambulances[bestAmbulance].place = this->hospitals[bestHospital].place;
    }
};
