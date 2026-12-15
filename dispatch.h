#pragma once
#include "records.h"
#include "routing.h"

class Request {
public:
    int patientId;
    int severity;   // 1 is most critical
    int place;

    Request() {
        this->patientId = 0;
        this->severity = 0;
        this->place = 0;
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
