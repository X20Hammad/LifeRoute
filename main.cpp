#include <cstdlib>
#include "records.h"
#include "routing.h"
#include "dispatch.h"

string readLine(string prompt) {
    string line;
    cout << prompt;
    if (!getline(cin, line)) {
        cout << endl;
        exit(0);
    }
    if (line.length() > 0 && line[line.length() - 1] == '\r') line.erase(line.length() - 1);
    return line;
}

int readNumber(string prompt) {
    while (true) {
        string line = readLine(prompt);
        int value = 0;
        bool valid = line.length() > 0 && line.length() <= 9;
        for (int i = 0; i < (int)line.length() && valid; i++) {
            if (line[i] < '0' || line[i] > '9') valid = false;
            else value = value * 10 + (line[i] - '0');
        }
        if (valid) return value;
        cout << "Please enter a valid number" << endl;
    }
}

int readPlace(string prompt, CityMap& city) {
    string name = readLine(prompt);
    int place = city.findPlace(name);
    if (place == -1) cout << "Place not found, option 1 in the map menu lists the names" << endl;
    return place;
}

void addPatient(PatientTree& patients) {
    int id = readNumber("Patient ID: ");
    if (patients.search(id) != NULL) {
        cout << "Patient ID already exists" << endl;
        return;
    }
    string name = readLine("Name: ");
    if (name == "") {
        cout << "Name cannot be empty" << endl;
        return;
    }
    int age = readNumber("Age: ");
    if (age > 150) {
        cout << "Age is not valid" << endl;
        return;
    }
    patients.insert(Patient(id, name, age));
    cout << "Patient added" << endl;
}

void updatePatient(PatientTree& patients) {
    int id = readNumber("Patient ID: ");
    if (patients.search(id) == NULL) {
        cout << "Patient not found" << endl;
        return;
    }
    string name = readLine("New name: ");
    if (name == "") {
        cout << "Name cannot be empty" << endl;
        return;
    }
    int age = readNumber("New age: ");
    if (age > 150) {
        cout << "Age is not valid" << endl;
        return;
    }
    patients.update(id, name, age);
    cout << "Patient updated" << endl;
}

void addNote(PatientTree& patients) {
    int id = readNumber("Patient ID: ");
    if (patients.search(id) == NULL) {
        cout << "Patient not found" << endl;
        return;
    }
    string note = readLine("History note: ");
    if (note == "") {
        cout << "Note cannot be empty" << endl;
        return;
    }
    patients.addHistory(id, note);
    cout << "Note added" << endl;
}

void deletePatient(PatientTree& patients) {
    int id = readNumber("Patient ID: ");
    if (patients.search(id) == NULL) {
        cout << "Patient not found" << endl;
        return;
    }
    patients.remove(id);
    cout << "Patient deleted" << endl;
}

void patientMenu(PatientTree& patients) {
    while (true) {
        cout << endl;
        cout << "PATIENT RECORDS" << endl;
        cout << "1. Add patient" << endl;
        cout << "2. Show patient" << endl;
        cout << "3. Update patient" << endl;
        cout << "4. Add history note" << endl;
        cout << "5. Delete patient" << endl;
        cout << "6. Undo last change" << endl;
        cout << "7. Show all patients" << endl;
        cout << "0. Back" << endl;
        int choice = readNumber("Choice: ");

        if (choice == 0) return;
        else if (choice == 1) addPatient(patients);
        else if (choice == 2) patients.show(readNumber("Patient ID: "));
        else if (choice == 3) updatePatient(patients);
        else if (choice == 4) addNote(patients);
        else if (choice == 5) deletePatient(patients);
        else if (choice == 6) patients.undo();
        else if (choice == 7) patients.display();
        else cout << "Invalid choice" << endl;
    }
}

void addRequest(Dispatcher& dispatcher, CityMap& city, PatientTree& patients) {
    int id = readNumber("Patient ID: ");
    if (patients.search(id) == NULL) {
        cout << "Patient not found, add the patient first" << endl;
        return;
    }
    int severity = readNumber("Severity (1 = most critical, 5 = least critical): ");
    int place = readPlace("Patient location: ", city);
    if (place == -1) return;

    Request r;
    r.patientId = id;
    r.severity = severity;
    r.place = place;
    if (dispatcher.addRequest(r)) cout << "Request added" << endl;
}

void dischargePatient(Dispatcher& dispatcher) {
    int id = readNumber("Patient ID: ");
    dispatcher.discharge(id);
}

void loadPatients(PatientTree& patients) {
    if (!patients.isEmpty()) {
        string answer = readLine("This replaces the current patients and unsaved changes are lost. Continue? (y/n): ");
        if (answer != "y" && answer != "Y") {
            cout << "Load cancelled" << endl;
            return;
        }
    }
    patients.load("patients.txt");
}

void emergencyMenu(Dispatcher& dispatcher, CityMap& city, PatientTree& patients) {
    while (true) {
        cout << endl;
        cout << "EMERGENCY DISPATCH" << endl;
        cout << "1. New emergency request" << endl;
        cout << "2. Dispatch next request" << endl;
        cout << "3. Ambulance returned" << endl;
        cout << "4. Discharge patient" << endl;
        cout << "5. Show status" << endl;
        cout << "0. Back" << endl;
        int choice = readNumber("Choice: ");

        if (choice == 0) return;
        else if (choice == 1) addRequest(dispatcher, city, patients);
        else if (choice == 2) dispatcher.dispatchNext(city, patients);
        else if (choice == 3) {
            int id = readNumber("Ambulance ID: ");
            if (dispatcher.freeAmbulance(id)) cout << "Ambulance " << id << " is available again" << endl;
        }
        else if (choice == 4) dischargePatient(dispatcher);
        else if (choice == 5) dispatcher.showStatus(city);
        else cout << "Invalid choice" << endl;
    }
}

void findRoute(CityMap& city) {
    int from = readPlace("From: ", city);
    if (from == -1) return;
    int to = readPlace("To: ", city);
    if (to == -1) return;
    city.printRoute(city.findRoute(from, to));
}

void changeRoad(CityMap& city, bool block) {
    int from = readPlace("First place: ", city);
    if (from == -1) return;
    int to = readPlace("Second place: ", city);
    if (to == -1) return;

    if (block) {
        if (city.blockRoad(from, to)) cout << "Road blocked" << endl;
    }
    else {
        if (city.unblockRoad(from, to)) cout << "Road unblocked" << endl;
    }
}

void mapMenu(CityMap& city) {
    while (true) {
        cout << endl;
        cout << "MAP AND ROADS" << endl;
        cout << "1. Show map" << endl;
        cout << "2. Find shortest route" << endl;
        cout << "3. Block road" << endl;
        cout << "4. Unblock road" << endl;
        cout << "5. Show blocked roads" << endl;
        cout << "0. Back" << endl;
        int choice = readNumber("Choice: ");

        if (choice == 0) return;
        else if (choice == 1) city.showMap();
        else if (choice == 2) findRoute(city);
        else if (choice == 3) changeRoad(city, true);
        else if (choice == 4) changeRoad(city, false);
        else if (choice == 5) city.showBlockedRoads();
        else cout << "Invalid choice" << endl;
    }
}

int main() {
    CityMap city;
    city.load("map.txt");

    int pims = city.findPlace("PIMS Hospital");
    int shifa = city.findPlace("Shifa Hospital");
    if (pims == -1 || shifa == -1) {
        cout << "Could not load map.txt, keep it in the same folder as the program" << endl;
        return 1;
    }

    Dispatcher dispatcher;
    dispatcher.addHospital("PIMS Hospital", pims, 5);
    dispatcher.addHospital("Shifa Hospital", shifa, 4);
    dispatcher.addAmbulance(1, city.findPlace("F-6"));
    dispatcher.addAmbulance(2, city.findPlace("G-9"));
    dispatcher.addAmbulance(3, city.findPlace("I-8"));

    PatientTree patients;
    patients.load("patients.txt");

    cout << endl;
    cout << "LIFEROUTE" << endl;
    cout << "Hospital Management and Ambulance Routing System" << endl;

    while (true) {
        cout << endl;
        cout << "MAIN MENU" << endl;
        cout << "1. Patient records" << endl;
        cout << "2. Emergency dispatch" << endl;
        cout << "3. Map and roads" << endl;
        cout << "4. Save patients" << endl;
        cout << "5. Load patients" << endl;
        cout << "0. Exit" << endl;
        int choice = readNumber("Choice: ");

        if (choice == 0) break;
        else if (choice == 1) patientMenu(patients);
        else if (choice == 2) emergencyMenu(dispatcher, city, patients);
        else if (choice == 3) mapMenu(city);
        else if (choice == 4) patients.save("patients.txt");
        else if (choice == 5) loadPatients(patients);
        else cout << "Invalid choice" << endl;
    }

    string answer = readLine("Save patients before exit? (Y/n): ");
    if (answer != "n" && answer != "N") patients.save("patients.txt");
    cout << "Goodbye" << endl;
    return 0;
}
