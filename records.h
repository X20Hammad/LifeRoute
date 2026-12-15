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

// one saved action on the undo stack
// type: 'I' = inserted, 'D' = deleted, 'U' = updated
class Action {
public:
    char type;
    Patient data;   // inserted/deleted patient, or the old copy for an update
    Action* next;

    Action(char type, Patient data) {
        this->type = type;
        this->data = data;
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

    bool isEmpty() {
        return this->top == NULL;
    }

    void push(char type, Patient data) {
        Action* a = new Action(type, data);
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

    // fixes the height and rotates if the node is unbalanced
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
            // two children: take the smallest patient from the right side
            Node* successor = n->right;
            while (successor->left != NULL) successor = successor->left;
            n->data = successor->data;
            n->right = removeNode(n->right, successor->data.id);
        }

        return balanceNode(n);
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
        this->undoStack.push('U', *p);
        if (p->history != "") p->history = p->history + "; ";
        p->history = p->history + note;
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
        else {
            Patient* p = search(a.data.id);
            if (p != NULL) *p = a.data;
            cout << "Undid change to patient " << a.data.id << endl;
        }
    }

    void save(string file);
    void load(string file);
};