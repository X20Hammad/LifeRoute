// js/records.js
// Phase 3: Self-Balancing AVL Tree, O(1) Delta Inverse-Command Undo Stack, & patients.txt I/O
// Mirrors records.h (Patient, Node, Action, UndoStack, PatientTree)

/**
 * Inverse-command Action node for the Linked-List Undo Stack
 * Types match records.h:
 *  - 'I': Inserted patient -> Undo removes by ID
 *  - 'D': Deleted patient -> Undo re-inserts previous Patient
 *  - 'U': Updated name/age -> Undo restores previous name & age
 *  - 'H': Added history note -> Undo removes that exact semicolon-delimited note
 */
class ActionNode {
  constructor(type, data, text = "") {
    this.type = type;
    this.data = data ? { ...data } : null;
    this.text = text;
    this.next = null;
  }
}

/**
 * Hand-written Linked-List Stack storing O(1) delta undo operations (capped at maxDepth)
 */
export class UndoStack {
  constructor(maxDepth = 50) {
    this.top = null;
    this.size = 0;
    this.maxDepth = maxDepth;
  }

  clear() {
    this.top = null;
    this.size = 0;
  }

  isEmpty() {
    return this.top === null;
  }

  push(type, data, text = "") {
    const node = new ActionNode(type, data, text);
    node.next = this.top;
    this.top = node;
    this.size++;

    // Enforce bounded stack depth so memory stays O(1) per op and bounded overall
    if (this.size > this.maxDepth) {
      let curr = this.top;
      for (let i = 1; i < this.maxDepth && curr.next !== null; i++) {
        curr = curr.next;
      }
      curr.next = null;
      this.size = this.maxDepth;
    }
  }

  pop() {
    if (this.top === null) return null;
    const node = this.top;
    this.top = node.next;
    this.size--;
    return { type: node.type, data: node.data, text: node.text };
  }

  peek() {
    return this.top ? { type: this.top.type, data: this.top.data, text: this.top.text } : null;
  }
}

/**
 * AVL Tree Node (mirrors Node in records.h)
 */
class AVLNode {
  constructor(patient) {
    this.data = {
      id: Number(patient.id),
      name: String(patient.name).trim(),
      age: Number(patient.age),
      history: patient.history ? String(patient.history).trim() : ""
    };
    this.left = null;
    this.right = null;
    this.height = 1;
  }
}

/**
 * Self-Balancing AVL Tree matching PatientTree in records.h
 */
export class PatientTree {
  constructor(storageKey = "liferoute_patients_v2") {
    this.root = null;
    this.undoStack = new UndoStack(50);
    this.storageKey = storageKey;
    this.loadFromStorage();
  }

  _height(n) {
    return n === null ? 0 : n.height;
  }

  _balanceFactor(n) {
    return n === null ? 0 : this._height(n.left) - this._height(n.right);
  }

  _updateHeight(n) {
    const l = this._height(n.left);
    const r = this._height(n.right);
    n.height = (l > r ? l : r) + 1;
  }

  _rotateRight(y) {
    const x = y.left;
    y.left = x.right;
    x.right = y;
    this._updateHeight(y);
    this._updateHeight(x);
    return x;
  }

  _rotateLeft(x) {
    const y = x.right;
    x.right = y.left;
    y.left = x;
    this._updateHeight(x);
    this._updateHeight(y);
    return y;
  }

  _balanceNode(n) {
    this._updateHeight(n);
    const balance = this._balanceFactor(n);

    if (balance > 1) {
      if (this._height(n.left.left) < this._height(n.left.right)) {
        n.left = this._rotateLeft(n.left);
      }
      return this._rotateRight(n);
    }
    if (balance < -1) {
      if (this._height(n.right.right) < this._height(n.right.left)) {
        n.right = this._rotateRight(n.right);
      }
      return this._rotateLeft(n);
    }
    return n;
  }

  _insertNode(n, patient) {
    if (n === null) return new AVLNode(patient);

    if (patient.id < n.data.id) {
      n.left = this._insertNode(n.left, patient);
    } else if (patient.id > n.data.id) {
      n.right = this._insertNode(n.right, patient);
    } else {
      return n; // Duplicate IDs are strictly ignored by insertNode (mirrors records.h)
    }

    return this._balanceNode(n);
  }

  _removeNode(n, id) {
    if (n === null) return null;

    if (id < n.data.id) {
      n.left = this._removeNode(n.left, id);
    } else if (id > n.data.id) {
      n.right = this._removeNode(n.right, id);
    } else {
      if (n.left === null || n.right === null) {
        return n.left !== null ? n.left : n.right;
      }
      let successor = n.right;
      while (successor.left !== null) {
        successor = successor.left;
      }
      n.data = { ...successor.data };
      n.right = this._removeNode(n.right, successor.data.id);
    }

    return this._balanceNode(n);
  }

  _cleanText(text) {
    return String(text)
      .replace(/\|/g, "/")
      .replace(/[\r\n]+/g, " ")
      .trim();
  }

  _appendNote(patientObj, note) {
    const cleaned = this._cleanText(note);
    if (!cleaned) return;
    if (patientObj.history !== "") {
      patientObj.history += "; ";
    }
    patientObj.history += cleaned;
  }

  /**
   * Exact port of PatientTree::removeNote from records.h
   */
  _removeNote(patientObj, note) {
    const cleaned = this._cleanText(note);
    let h = patientObj.history;
    let pos = h.lastIndexOf(cleaned);

    while (pos !== -1) {
      const startOk = pos === 0 || (pos >= 2 && h.slice(pos - 2, pos) === "; ");
      const endOk =
        pos + cleaned.length === h.length ||
        h.slice(pos + cleaned.length, pos + cleaned.length + 2) === "; ";
      if (startOk && endOk) break;
      pos = pos === 0 ? -1 : h.lastIndexOf(cleaned, pos - 1);
    }

    if (pos === -1) return;

    if (pos >= 2) {
      h = h.slice(0, pos - 2) + h.slice(pos + cleaned.length);
    } else {
      h = h.slice(0, pos) + h.slice(pos + cleaned.length);
      if (h.startsWith("; ")) {
        h = h.slice(2);
      }
    }
    patientObj.history = h;
  }

  /**
   * Search by ID in O(log n)
   */
  search(id) {
    const target = Number(id);
    let current = this.root;
    while (current !== null) {
      if (target === current.data.id) return current.data;
      current = target < current.data.id ? current.left : current.right;
    }
    return null;
  }

  /**
   * Insert a NEW patient; rejects duplicate IDs instead of silently overwriting
   */
  insert(patient) {
    const id = Number(patient.id);
    const age = Number(patient.age);
    const name = this._cleanText(patient.name);
    const history = patient.history ? this._cleanText(patient.history) : "";

    if (!Number.isInteger(id) || id <= 0) {
      return { success: false, message: "Patient ID must be a positive integer." };
    }
    if (!name) {
      return { success: false, message: "Patient name cannot be empty." };
    }
    if (!Number.isInteger(age) || age < 0 || age > 150) {
      return { success: false, message: "Age must be between 0 and 150." };
    }
    if (this.search(id) !== null) {
      return {
        success: false,
        message: `Patient ID #${id} already exists. Switch to "Log Visit / Update" to modify.`
      };
    }

    const newPatient = { id, name, age, history };
    this.root = this._insertNode(this.root, newPatient);
    this.undoStack.push("I", newPatient);
    this.saveToStorage();

    return {
      success: true,
      patient: newPatient,
      message: `Inserted patient #${id} (${name}) into AVL Tree.`
    };
  }

  /**
   * Update existing patient name/age and/or append a visit history note
   */
  updateAndAddVisit(id, { name, age, note } = {}) {
    const targetId = Number(id);
    const existing = this.search(targetId);
    if (!existing) {
      return { success: false, message: `Patient ID #${targetId} not found in AVL Tree.` };
    }

    let changed = false;

    const cleanName = name !== undefined ? this._cleanText(name) : "";
    const parsedAge = age !== undefined && age !== "" ? Number(age) : existing.age;

    if ((cleanName && cleanName !== existing.name) || parsedAge !== existing.age) {
      if (!Number.isInteger(parsedAge) || parsedAge < 0 || parsedAge > 150) {
        return { success: false, message: "Age must be between 0 and 150." };
      }
      this.undoStack.push("U", { ...existing });
      if (cleanName) existing.name = cleanName;
      existing.age = parsedAge;
      changed = true;
    }

    const cleanNote = note !== undefined ? this._cleanText(note) : "";
    if (cleanNote) {
      this.undoStack.push("H", { ...existing }, cleanNote);
      this._appendNote(existing, cleanNote);
      changed = true;
    }

    if (!changed) {
      return { success: false, message: "No changes provided to update." };
    }

    this.saveToStorage();
    return {
      success: true,
      patient: existing,
      message: `Updated patient #${targetId} (${existing.name}).`
    };
  }

  /**
   * System-logged history note (mirrors PatientTree::logHistory during ambulance dispatch)
   */
  logHistory(id, note) {
    const p = this.search(id);
    if (p !== null) {
      this._appendNote(p, note);
      this.saveToStorage();
    }
  }

  /**
   * Delete patient by ID and push 'D' snapshot onto UndoStack
   */
  remove(id) {
    const targetId = Number(id);
    const existing = this.search(targetId);
    if (!existing) {
      return { success: false, message: `Patient ID #${targetId} not found.` };
    }
    this.undoStack.push("D", { ...existing });
    this.root = this._removeNode(this.root, targetId);
    this.saveToStorage();
    return { success: true, message: `Deleted patient #${targetId} (${existing.name}).` };
  }

  /**
   * Pop inverse delta command from UndoStack and revert AVL Tree in O(log n)
   */
  undo() {
    if (this.undoStack.isEmpty()) {
      return { success: false, message: "Nothing to undo (Undo Stack is empty)." };
    }

    const action = this.undoStack.pop();
    let msg = "";

    if (action.type === "I") {
      this.root = this._removeNode(this.root, action.data.id);
      msg = `Undid inserting patient #${action.data.id} (${action.data.name}).`;
    } else if (action.type === "D") {
      this.root = this._insertNode(this.root, action.data);
      msg = `Restored deleted patient #${action.data.id} (${action.data.name}).`;
    } else if (action.type === "H") {
      const p = this.search(action.data.id);
      if (p !== null) {
        this._removeNote(p, action.text);
      }
      msg = `Undid history note "${action.text}" for patient #${action.data.id}.`;
    } else if (action.type === "U") {
      const p = this.search(action.data.id);
      if (p !== null) {
        p.name = action.data.name;
        p.age = action.data.age;
      }
      msg = `Reverted profile edit for patient #${action.data.id}.`;
    }

    this.saveToStorage();
    return { success: true, message: msg };
  }

  isEmpty() {
    return this.root === null;
  }

  /**
   * In-order traversal returning sorted patient objects with AVL metadata
   */
  getAllPatients() {
    const list = [];
    const traverse = (n) => {
      if (n === null) return;
      traverse(n.left);
      list.push({
        ...n.data,
        height: n.height,
        balanceFactor: this._balanceFactor(n)
      });
      traverse(n.right);
    };
    traverse(this.root);
    return list;
  }

  /**
   * Pre-order traversal matching PatientTree::saveNode in records.h
   */
  exportPatientsTxt() {
    const lines = [];
    const saveNode = (n) => {
      if (n === null) return;
      lines.push(
        `${n.data.id}|${this._cleanText(n.data.name)}|${n.data.age}|${this._cleanText(n.data.history)}`
      );
      saveNode(n.left);
      saveNode(n.right);
    };
    saveNode(this.root);
    return lines.join("\n");
  }

  /**
   * Parse C++ pipe-delimited patients.txt (mirrors PatientTree::load in records.h)
   */
  importPatientsTxt(rawText) {
    const lines = String(rawText).split(/\r?\n/);
    const parsedPatients = [];
    const seenIds = new Set();
    let skipped = 0;

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;

      const p1 = line.indexOf("|");
      const p2 = p1 !== -1 ? line.indexOf("|", p1 + 1) : -1;
      const p3 = p2 !== -1 ? line.indexOf("|", p2 + 1) : -1;

      if (p3 === -1) {
        skipped++;
        continue;
      }

      const idStr = line.slice(0, p1).trim();
      const name = line.slice(p1 + 1, p2).trim();
      const ageStr = line.slice(p2 + 1, p3).trim();
      const history = line.slice(p3 + 1).trim();

      if (!/^\d{1,9}$/.test(idStr) || !/^\d{1,3}$/.test(ageStr)) {
        skipped++;
        continue;
      }

      const id = Number(idStr);
      const age = Number(ageStr);

      if (id <= 0 || age > 150 || !name || seenIds.has(id)) {
        skipped++;
        continue;
      }

      seenIds.add(id);
      parsedPatients.push({ id, name, age, history });
    }

    this.root = null;
    this.undoStack.clear();
    for (const p of parsedPatients) {
      this.root = this._insertNode(this.root, p);
    }
    this.saveToStorage();

    return {
      loaded: parsedPatients.length,
      skipped,
      message: `Loaded ${parsedPatients.length} patients from patients.txt${skipped > 0 ? ` (skipped ${skipped} invalid lines)` : ""}.`
    };
  }

  saveToStorage() {
    try {
      const nodes = this.getAllPatients().map(({ id, name, age, history }) => ({
        id,
        name,
        age,
        history
      }));
      localStorage.setItem(this.storageKey, JSON.stringify(nodes));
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
        this.root = null;
        for (const p of parsed) {
          this.root = this._insertNode(this.root, p);
        }
      }
    } catch (err) {
      console.warn("Unable to load patients from localStorage:", err);
    }
  }

  clearAll() {
    this.root = null;
    this.undoStack.clear();
    this.saveToStorage();
  }

  getDebugString() {
    const nodes = this.getAllPatients();
    if (nodes.length === 0) return "Empty AVL Tree (0 nodes)";
    return nodes
      .map((n) => {
        const bf = n.balanceFactor >= 0 ? `+${n.balanceFactor}` : `${n.balanceFactor}`;
        return `[ID: ${n.id}] ${n.name} (${n.age}y) | H:${n.height} BF:${bf} | Stack:${this.undoStack.size}`;
      })
      .join("\n");
  }
}

export const patientTree = new PatientTree();
