# DSA To-Do List Web App

A small, single-page To-Do List web application that demonstrates core **Data Structures and Algorithms** concepts using plain **HTML, CSS, and JavaScript** (no build tools, no backend).

## Features

- **Add new task**: Type a task and click **Add Task** or press Enter.
- **Edit task**: Click the ✎ icon to rename an existing task.
- **Delete task**: Click the ✕ icon to remove a task.
- **Mark task as completed**: Click the circular checkbox on the left of a task.
- **Filter tasks**: Switch between **All / Completed / Pending**.
- **Undo last operation**: Click **Undo Last Action** to revert the latest change.
- **Scheduled task queue (optional)**:
  - Click the ⏱ icon to enqueue a task.
  - Click **Process Next Scheduled Task** to complete the next queued task (FIFO).
- **LocalStorage persistence**: Tasks remain across page refreshes (stored in the browser).

## Data Structures Used

Implementation is in `app.js`:

- **Array** (`tasksArray`)
  - Stores tasks in the order you create them.
  - Each task is an object: `{ id, title, completed, createdAt }`.

- **Hash Map (Object)** (`taskIndexById`)
  - Maps `taskId -> index in tasksArray`.
  - Enables **O(1)** average-time lookup by task ID for updates and toggles.

- **Stack** (`undoStack`)
  - An array that stores the last operations (add, delete, edit, toggle, clear-all).
  - On **Undo**, we `pop()` the top operation and apply the inverse change.

- **Queue** (`scheduledQueue`)
  - A simple FIFO queue implemented as an array of task IDs.
  - Clicking ⏱ enqueues a task; clicking **Process Next Scheduled Task** completes the next item.

## Time Complexity Analysis

Let \( n \) be the number of tasks.

- **Add task**
  - Push to `tasksArray`: \( O(1) \)
  - Insert into `taskIndexById`: \( O(1) \) on average
  - **Total:** \( O(1) \) average

- **Lookup / Search by ID**
  - Direct hash map lookup: `taskIndexById[id]`
  - **Complexity:** \( O(1) \) average

- **Edit task**
  - Find task index via hash map: \( O(1) \)
  - Update the task object in `tasksArray`: \( O(1) \)
  - **Total:** \( O(1) \) average

- **Mark task as completed / toggle**
  - Lookup via `taskIndexById`: \( O(1) \)
  - Flip the `completed` flag: \( O(1) \)
  - **Total:** \( O(1) \) average

- **Delete task**
  - Lookup index via `taskIndexById`: \( O(1) \)
  - Remove element from `tasksArray` at arbitrary position: \( O(n) \) in worst case
  - Rebuild `taskIndexById` (linear scan): \( O(n) \)
  - **Total:** \( O(n) \)

- **Undo last operation**
  - Pop from `undoStack`: \( O(1) \)
  - Apply inverse:
    - Add back deleted task or remove added task: at most \( O(n) \) when splicing array, but usually \( O(1) \) for toggles/edits.
  - In the context of a single last change, we treat this as **\( O(1) \) for stack operations** plus the cost of the specific inverse (typically small).

- **Enqueue / Process next scheduled task**
  - Enqueue (push to `scheduledQueue`): \( O(1) \)
  - Dequeue (shift from `scheduledQueue`): \( O(n) \) worst case for array shift, but acceptable for small demo queues.

## Files

- `index.html` – Main HTML structure and layout.
- `styles.css` – Styling for a clean, modern, responsive UI.
- `app.js` – All logic, including data structures, operations, rendering, undo, queue, and persistence.

## How to Run

1. Open the project folder `d:\DSAPROJECT` (or wherever you placed these files).
2. Open `index.html` in any modern browser (Chrome, Edge, Firefox, etc.).
3. Start adding tasks and try:
   - Completing them
   - Editing and deleting
   - Using **Undo**
   - Scheduling tasks with the ⏱ icon and processing them in order.

