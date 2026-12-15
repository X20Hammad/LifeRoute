# LifeRoute

A console-based Hospital Management and Ambulance Routing System written in C++ for a Data Structures and Algorithms course. Patients, emergencies, hospital beds and ambulances are managed with hand-written data structures, and ambulances are routed over a map of Islamabad locations.

## Data structures

| Structure / algorithm | Used for |
|---|---|
| AVL tree | Patient records |
| Stack (linked list) | Undo |
| Min-heap | Emergency requests by severity |
| Queue (linked list) | Patients waiting for a hospital bed |
| Graph (adjacency list) | City map |
| Dijkstra's algorithm | Shortest route |
| Hash table (chaining) | Place name lookup |

## Features

- Add, search, update and delete patients, with visit history and undo
- Emergency requests served by severity, earliest first on ties
- Nearest free ambulance and nearest hospital with a free bed
- Shortest route with distance and estimated time (40 km/h average)
- Block and unblock roads, routes are recalculated around them
- Save and load patients from `patients.txt`

## Files

- `main.cpp` menus and program start
- `records.h` patients, AVL tree, undo, saving and loading
- `routing.h` map, hash table, Dijkstra, road blocking
- `dispatch.h` requests, heap, ambulances, hospitals, bed queue, dispatch
- `map.txt` places and roads (distances are approximate)

## Build and run

```
g++ main.cpp -o app
./app
```

Keep `map.txt` in the same folder as the program.

## Scope

The map and distances are entered by hand. There is no live GPS or traffic data.

## Team

- Muhammad Hammad Ali (2501737), group leader
- Sufyan Kamran (2501725)
- Abdul Moiz Usman (2501701)

Air University, Islamabad, BSCS Evening, 3rd semester.
