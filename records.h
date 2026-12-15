#pragma once
#include <iostream>
#include <string>
using namespace std;

class Patient {
public:
    int id;
    string name;
    int age;
    string history;

    Patient() {
        this->id = 0;
        this->age = 0;
    }

    Patient(int id, string name, int age) {
        this->id = id;
        this->name = name;
        this->age = age;
    }
};

class PatientTree {
public:
    void insert(Patient p);
    Patient* search(int id);
    void remove(int id);
    void display();
    void undo();
    void save(string file);
    void load(string file);
};
