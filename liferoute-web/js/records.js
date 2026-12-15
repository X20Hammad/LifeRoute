// js/records.js
// Module 3: Patient Records (AVL Tree), Undo Stack (Linked List), & Persistence

/**
 * Node for the Linked-List Undo Stack
 */
class StackNode {
  constructor(actionSnapshot) {
    this.data = actionSnapshot;
    this.next = null;
  }
}

/**
 * Hand-written Linked-List Stack for Undo operations
 */
class UndoStack {
  constructor() {
    this.top = null;
    this.size = 0;
  }

  push(snapshot) {
    const newNode = new StackNode(snapshot);
    newNode.next = this.top;
    this.top = newNode;
    this.size++;
  }

  pop() {
    if (!this.top) return null;
    const popped = this.top.data;
    this.top = this.top.next;
    this.size--;
    return popped;
  }

  peek() {
    return this.top ? this.top.data : null;
  }

  isEmpty() {
    return this.top === null;
  }

  clear() {
    this.top = null;
    this.size = 0;
  }
}

/**
 * Node for the Self-Balancing AVL Tree
 */
class AVLNode {
  constructor(patient) {
    this.id = Number(patient.id);
    this.name = patient.name;
    this.age = Number(patient.age);
    this.condition = patient.condition;
    // Maintain visit history array matching C++ project specs
    this.visitHistory = Array.isArray(patient.visitHistory)
      ? [...patient.visitHistory]
      : [{ condition: patient.condition, timestamp: new Date().toLocaleTimeString() }];
    this.left = null;
    this.right = null;
    this.height = 1;
  }
}

/**
 * Self-Balancing AVL Tree for O(log n) Patient Management
 */
class PatientAVLTree {
  constructor() {
    this.root = null;
  }

  getHeight(node) {
    return node ? node.height : 0;
  }

  getBalanceFactor(node) {
    return node ? this.getHeight(node.left) - this.getHeight(node.right) : 0;
  }

  updateHeight(node) {
    if (node) {
      node.height = 1 + Math.max(this.getHeight(node.left), this.getHeight(node.right));
    }
  }

  rightRotate(y) {
    const x = y.left;
    const T2 = x.right;

    // Perform rotation
    x.right = y;
    y.left = T2;

    // Update heights
    this.updateHeight(y);
    this.updateHeight(x);

    return x;
  }

  leftRotate(x) {
    const y = x.right;
    const T2 = y.left;

    // Perform rotation
    y.left = x;
    x.right = T2;

    // Update heights
    this.updateHeight(x);
    this.updateHeight(y);

    return y;
  }

  insert(patient) {
    this.root = this._insertNode(this.root, patient);
  }

  _insertNode(node, patient) {
    const id = Number(patient.id);

    // 1. Standard BST insertion
    if (!node) {
      return new AVLNode(patient);
    }

    if (id < node.id) {
      node.left = this._insertNode(node.left, patient);
    } else if (id > node.id) {
      node.right = this._insertNode(node.right, patient);
    } else {
      // Duplicate ID -> Update existing patient & append to visit history
      node.name = patient.name;
      node.age = Number(patient.age);
      node.condition = patient.condition;
      if (Array.isArray(patient.visitHistory)) {
        node.visitHistory = [...patient.visitHistory];
      } else {
        node.visitHistory.push({
          condition: patient.condition,
          timestamp: new Date().toLocaleTimeString()
        });
      }
      return node;
    }

    // 2. Update height of ancestor node
    this.updateHeight(node);

    // 3. Get balance factor to check if unbalanced
    const balance = this.getBalanceFactor(node);

    // Left Left Case
    if (balance > 1 && id < node.left.id) {
      return this.rightRotate(node);
    }

    // Right Right Case
    if (balance < -1 && id > node.right.id) {
      return this.leftRotate(node);
    }

    // Left Right Case
    if (balance > 1 && id > node.left.id) {
      node.left = this.leftRotate(node.left);
      return this.rightRotate(node);
    }

    // Right Left Case
    if (balance < -1 && id < node.right.id) {
      node.right = this.rightRotate(node.right);
      return this.leftRotate(node);
    }

    return node;
  }

  _minValueNode(node) {
    let current = node;
    while (current.left !== null) {
      current = current.left;
    }
    return current;
  }

  delete(id) {
    this.root = this._deleteNode(this.root, Number(id));
  }

  _deleteNode(node, id) {
    if (!node) return node;

    if (id < node.id) {
      node.left = this._deleteNode(node.left, id);
    } else if (id > node.id) {
      node.right = this._deleteNode(node.right, id);
    } else {
      // Node with only one child or no child
      if (!node.left || !node.right) {
        const temp = node.left ? node.left : node.right;
        if (!temp) {
          node = null;
        } else {
          node = temp;
        }
      } else {
        // Node with two children: get in-order successor
        const temp = this._minValueNode(node.right);
        node.id = temp.id;
        node.name = temp.name;
        node.age = temp.age;
        node.condition = temp.condition;
        node.visitHistory = [...temp.visitHistory];
        node.right = this._deleteNode(node.right, temp.id);
      }
    }

    if (!node) return node;

    this.updateHeight(node);
    const balance = this.getBalanceFactor(node);

    // Left Left
    if (balance > 1 && this.getBalanceFactor(node.left) >= 0) {
      return this.rightRotate(node);
    }

    // Left Right
    if (balance > 1 && this.getBalanceFactor(node.left) < 0) {
      node.left = this.leftRotate(node.left);
      return this.rightRotate(node);
    }

    // Right Right
    if (balance < -1 && this.getBalanceFactor(node.right) <= 0) {
      return this.leftRotate(node);
    }

    // Right Left
    if (balance < -1 && this.getBalanceFactor(node.right) > 0) {
      node.right = this.rightRotate(node.right);
      return this.leftRotate(node);
    }

    return node;
  }

  search(id) {
    let current = this.root;
    const targetId = Number(id);
    while (current !== null) {
      if (targetId === current.id) {
        return {
          id: current.id,
          name: current.name,
          age: current.age,
          condition: current.condition,
          visitHistory: [...current.visitHistory],
          height: current.height,
          balanceFactor: this.getBalanceFactor(current)
        };
      }
      current = targetId < current.id ? current.left : current.right;
    }
    return null;
  }

  /**
   * Returns sorted array of all patient records via In-Order Traversal
   */
  inOrderTraversal() {
    const result = [];
    this._inOrder(this.root, result);
    return result;
  }

  _inOrder(node, result) {
    if (!node) return;
    this._inOrder(node.left, result);
    result.push({
      id: node.id,
      name: node.name,
      age: node.age,
      condition: node.condition,
      visitHistory: [...node.visitHistory],
      height: node.height,
      balanceFactor: this.getBalanceFactor(node)
    });
    this._inOrder(node.right, result);
  }

  /**
   * Formats tree structure for the live DSA Inspector Drawer
   */
  getDebugString() {
    const nodes = this.inOrderTraversal();
    if (nodes.length === 0) return "Empty AVL Tree (0 nodes)";
    return nodes
      .map(
        (n) =>
          `[ID: ${n.id}] ${n.name} (Age: ${n.age}) | H:${n.height} BF:${n.balanceFactor >= 0 ? "+" + n.balanceFactor : n.balanceFactor}`
      )
      .join("\n");
  }
}

/**
 * Controller wrapping AVL Tree, Undo Stack, and localStorage / patients.txt helpers
 */
class PatientRecordsManager {
  constructor(storageKey = "liferoute_patients_v1") {
    this.storageKey = storageKey;
    this.tree = new PatientAVLTree();
    this.undoStack = new UndoStack();
    this.loadFromStorage();
  }

  _saveSnapshotForUndo(actionLabel) {
    const currentRecords = this.tree.inOrderTraversal();
    this.undoStack.push({
      action: actionLabel,
      records: JSON.parse(JSON.stringify(currentRecords))
    });
  }

  addOrUpdatePatient(patient) {
    const existing = this.tree.search(patient.id);
    this._saveSnapshotForUndo(existing ? `Update ID ${patient.id}` : `Add ID ${patient.id}`);
    this.tree.insert(patient);
    this.saveToStorage();
    return {
      status: existing ? "updated" : "added",
      patient: this.tree.search(patient.id)
    };
  }

  deletePatient(id) {
    const existing = this.tree.search(id);
    if (!existing) return false;
    this._saveSnapshotForUndo(`Delete ID ${id}`);
    this.tree.delete(id);
    this.saveToStorage();
    return true;
  }

  searchPatient(id) {
    return this.tree.search(id);
  }

  undoLastAction() {
    if (this.undoStack.isEmpty()) {
      return { success: false, message: "Nothing to undo (Stack is empty)." };
    }
    const snapshot = this.undoStack.pop();
    this.tree = new PatientAVLTree();
    snapshot.records.forEach((rec) => this.tree.insert(rec));
    this.saveToStorage();
    return {
      success: true,
      message: `Reverted: ${snapshot.action}`
    };
  }

  getAllPatients() {
    return this.tree.inOrderTraversal();
  }

  saveToStorage() {
    try {
      const data = this.tree.inOrderTraversal();
      localStorage.setItem(this.storageKey, JSON.stringify(data));
    } catch (err) {
      console.warn("Unable to save patients to localStorage:", err);
    }
  }

  loadFromStorage() {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        this.tree = new PatientAVLTree();
        parsed.forEach((p) => this.tree.insert(p));
      }
    } catch (err) {
      console.warn("Unable to load patients from localStorage:", err);
    }
  }

  /**
   * Exports records in pipe-delimited format compatible with C++ patients.txt
   */
  exportAsPatientsTxt() {
    const records = this.tree.inOrderTraversal();
    return records
      .map((p) => `${p.id}|${p.name}|${p.age}|${p.condition}`)
      .join("\n");
  }

  clearAll(recordUndo = true) {
    if (recordUndo && this.tree.root !== null) {
      this._saveSnapshotForUndo("Clear All Patients");
    }
    this.tree = new PatientAVLTree();
    this.saveToStorage();
  }
}

// Expose global instance for Module 6 (app.js)
window.recordsManager = new PatientRecordsManager();
