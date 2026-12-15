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

class PatientTree {
private:
    Node* root;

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

    Node* insertNode(Node* n, Patient p) {
        if (n == NULL) return new Node(p);

        if (p.id < n->data.id) n->left = insertNode(n->left, p);
        else if (p.id > n->data.id) n->right = insertNode(n->right, p);
        else {
            cout << "Patient ID already exists" << endl;
            return n;
        }

        updateHeight(n);
        int balance = height(n->left) - height(n->right);

        if (balance > 1) {
            if (p.id > n->left->data.id) n->left = rotateLeft(n->left);
            return rotateRight(n);
        }
        if (balance < -1) {
            if (p.id < n->right->data.id) n->right = rotateRight(n->right);
            return rotateLeft(n);
        }
        return n;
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
        this->root = insertNode(this->root, p);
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

    void remove(int id);
    void undo();
    void save(string file);
    void load(string file);
};
