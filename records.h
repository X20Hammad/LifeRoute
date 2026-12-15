#pragma once
#include <iostream>
#include <string>
#include <fstream>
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

class Node {
public:
    Patient data;
    Node* left;
    Node* right;
    int height;

    Node(Patient p) {
        this->data = p;
        this->left = NULL;
        this->right = NULL;
        this->height = 1;
    }
};

class Action {
public:
    char type;
    Patient data;
    string text;
    Action* next;

    Action(char type, Patient data, string text) {
        this->type = type;
        this->data = data;
        this->text = text;
        this->next = NULL;
    }
};

class UndoStack {
private:
    Action* top;

public:
    UndoStack() {
        this->top = NULL;
    }

    ~UndoStack() {
        clear();
    }

    void clear() {
        while (this->top != NULL) {
            Action* a = this->top;
            this->top = a->next;
            delete a;
        }
    }

    bool isEmpty() {
        return this->top == NULL;
    }

    void push(char type, Patient data, string text = "") {
        Action* a = new Action(type, data, text);
        a->next = this->top;
        this->top = a;
    }

    Action pop() {
        Action* a = this->top;
        Action result = *a;
        this->top = a->next;
        delete a;
        return result;
    }
};

class PatientTree {
private:
    Node* root;
    UndoStack undoStack;

    int height(Node* n) {
        if (n == NULL) return 0;
        return n->height;
    }

    void updateHeight(Node* n) {
        int l = height(n->left);
        int r = height(n->right);
        if (l > r) n->height = l + 1;
        else n->height = r + 1;
    }

    Node* rotateRight(Node* y) {
        Node* x = y->left;
        y->left = x->right;
        x->right = y;
        updateHeight(y);
        updateHeight(x);
        return x;
    }

    Node* rotateLeft(Node* x) {
        Node* y = x->right;
        x->right = y->left;
        y->left = x;
        updateHeight(x);
        updateHeight(y);
        return y;
    }

    Node* balanceNode(Node* n) {
        updateHeight(n);
        int balance = height(n->left) - height(n->right);

        if (balance > 1) {
            if (height(n->left->left) < height(n->left->right)) n->left = rotateLeft(n->left);
            return rotateRight(n);
        }
        if (balance < -1) {
            if (height(n->right->right) < height(n->right->left)) n->right = rotateRight(n->right);
            return rotateLeft(n);
        }
        return n;
    }

    Node* insertNode(Node* n, Patient p) {
        if (n == NULL) return new Node(p);

        if (p.id < n->data.id) n->left = insertNode(n->left, p);
        else if (p.id > n->data.id) n->right = insertNode(n->right, p);
        else return n;

        return balanceNode(n);
    }

    Node* removeNode(Node* n, int id) {
        if (n == NULL) return NULL;

        if (id < n->data.id) n->left = removeNode(n->left, id);
        else if (id > n->data.id) n->right = removeNode(n->right, id);
        else {
            if (n->left == NULL || n->right == NULL) {
                Node* child = n->left;
                if (child == NULL) child = n->right;
                delete n;
                return child;
            }
            Node* successor = n->right;
            while (successor->left != NULL) successor = successor->left;
            n->data = successor->data;
            n->right = removeNode(n->right, successor->data.id);
        }

        return balanceNode(n);
    }

    void destroy(Node* n) {
        if (n == NULL) return;
        destroy(n->left);
        destroy(n->right);
        delete n;
    }

    string clean(string text) {
        for (int i = 0; i < (int)text.length(); i++) {
            if (text[i] == '|') text[i] = '/';
            if (text[i] == '\n' || text[i] == '\r') text[i] = ' ';
        }
        return text;
    }

    void saveNode(Node* n, ofstream& out) {
        if (n == NULL) return;
        out << n->data.id << "|" << clean(n->data.name) << "|" << n->data.age << "|" << clean(n->data.history) << "\n";
        saveNode(n->left, out);
        saveNode(n->right, out);
    }

    int countNodes(Node* n) {
        if (n == NULL) return 0;
        return 1 + countNodes(n->left) + countNodes(n->right);
    }

    bool toNumber(string text, int& result) {
        if (text.length() == 0 || text.length() > 9) return false;
        result = 0;
        for (int i = 0; i < (int)text.length(); i++) {
            if (text[i] < '0' || text[i] > '9') return false;
            result = result * 10 + (text[i] - '0');
        }
        return true;
    }

    void appendNote(Patient* p, string note) {
        if (p->history != "") p->history = p->history + "; ";
        p->history = p->history + note;
    }

    void removeNote(Patient* p, string note) {
        string h = p->history;
        string::size_type pos = h.rfind(note);
        while (pos != string::npos) {
            bool startOk = pos == 0 || (pos >= 2 && h.substr(pos - 2, 2) == "; ");
            bool endOk = pos + note.length() == h.length() || h.substr(pos + note.length(), 2) == "; ";
            if (startOk && endOk) break;
            if (pos == 0) pos = string::npos;
            else pos = h.rfind(note, pos - 1);
        }
        if (pos == string::npos) return;

        if (pos >= 2) h.erase(pos - 2, note.length() + 2);
        else {
            h.erase(pos, note.length());
            if (h.substr(0, 2) == "; ") h.erase(0, 2);
        }
        p->history = h;
    }

    void inorder(Node* n) {
        if (n == NULL) return;
        inorder(n->left);
        cout << n->data.id << "  " << n->data.name << "  " << n->data.age << endl;
        inorder(n->right);
    }

public:
    PatientTree() {
        this->root = NULL;
    }

    ~PatientTree() {
        destroy(this->root);
    }

    void insert(Patient p) {
        if (search(p.id) != NULL) {
            cout << "Patient ID already exists" << endl;
            return;
        }
        this->root = insertNode(this->root, p);
        this->undoStack.push('I', p);
    }

    Patient* search(int id) {
        Node* current = this->root;
        while (current != NULL) {
            if (id == current->data.id) return &current->data;
            if (id < current->data.id) current = current->left;
            else current = current->right;
        }
        return NULL;
    }

    void display() {
        if (this->root == NULL) cout << "No patients" << endl;
        else inorder(this->root);
    }

    void show(int id) {
        Patient* p = search(id);
        if (p == NULL) {
            cout << "Patient not found" << endl;
            return;
        }
        cout << "ID: " << p->id << endl;
        cout << "Name: " << p->name << endl;
        cout << "Age: " << p->age << endl;
        if (p->history == "") cout << "History: none" << endl;
        else cout << "History: " << p->history << endl;
    }

    void remove(int id) {
        Patient* p = search(id);
        if (p == NULL) {
            cout << "Patient not found" << endl;
            return;
        }
        this->undoStack.push('D', *p);
        this->root = removeNode(this->root, id);
    }

    void update(int id, string name, int age) {
        Patient* p = search(id);
        if (p == NULL) {
            cout << "Patient not found" << endl;
            return;
        }
        this->undoStack.push('U', *p);
        p->name = name;
        p->age = age;
    }

    void addHistory(int id, string note) {
        Patient* p = search(id);
        if (p == NULL) {
            cout << "Patient not found" << endl;
            return;
        }
        this->undoStack.push('H', *p, note);
        appendNote(p, note);
    }

    void logHistory(int id, string note) {
        Patient* p = search(id);
        if (p != NULL) appendNote(p, note);
    }

    bool isEmpty() {
        return this->root == NULL;
    }

    void undo() {
        if (this->undoStack.isEmpty()) {
            cout << "Nothing to undo" << endl;
            return;
        }
        Action a = this->undoStack.pop();

        if (a.type == 'I') {
            this->root = removeNode(this->root, a.data.id);
            cout << "Undid adding patient " << a.data.id << endl;
        }
        else if (a.type == 'D') {
            this->root = insertNode(this->root, a.data);
            cout << "Restored patient " << a.data.id << endl;
        }
        else if (a.type == 'H') {
            Patient* p = search(a.data.id);
            if (p != NULL) removeNote(p, a.text);
            cout << "Undid note for patient " << a.data.id << endl;
        }
        else {
            Patient* p = search(a.data.id);
            if (p != NULL) {
                p->name = a.data.name;
                p->age = a.data.age;
            }
            cout << "Undid change to patient " << a.data.id << endl;
        }
    }

    void save(string file) {
        ofstream out(file.c_str());
        if (!out) {
            cout << "Could not write to " << file << endl;
            return;
        }
        saveNode(this->root, out);
        cout << "Saved " << countNodes(this->root) << " patients to " << file << endl;
    }

    void load(string file) {
        ifstream in(file.c_str());
        if (!in) {
            cout << "Could not open " << file << endl;
            return;
        }

        destroy(this->root);
        this->root = NULL;
        this->undoStack.clear();

        int loaded = 0;
        int skipped = 0;
        string line;
        while (getline(in, line)) {
            if (line.length() > 0 && line[line.length() - 1] == '\r') line.erase(line.length() - 1);
            if (line == "") continue;

            string::size_type p1 = line.find('|');
            string::size_type p2 = string::npos;
            string::size_type p3 = string::npos;
            if (p1 != string::npos) p2 = line.find('|', p1 + 1);
            if (p2 != string::npos) p3 = line.find('|', p2 + 1);
            if (p3 == string::npos) {
                skipped++;
                continue;
            }

            int id, age;
            if (!toNumber(line.substr(0, p1), id) || !toNumber(line.substr(p2 + 1, p3 - p2 - 1), age)) {
                skipped++;
                continue;
            }
            if (search(id) != NULL) {
                skipped++;
                continue;
            }

            Patient p(id, line.substr(p1 + 1, p2 - p1 - 1), age);
            p.history = line.substr(p3 + 1);
            this->root = insertNode(this->root, p);
            loaded++;
        }

        cout << "Loaded " << loaded << " patients from " << file << endl;
        if (skipped > 0) cout << "Skipped " << skipped << " invalid lines" << endl;
    }
};
