// Core DSA-driven to-do list logic.
// Data structures used:
// - tasksArray: Array of task objects (ordered list of tasks)
// - taskIndexById: Hash Map (object) mapping taskId -> index in tasksArray
// - undoStack: Stack (array) to support undoing the last operation
// - queue: Simple FIFO queue for scheduled tasks
//
// Time complexity (average cases):
// - addTask: O(1)      - push to array + hash insert
// - getTaskById: O(1)  - hash map lookup
// - updateTask: O(1)   - hash lookup + direct mutation
// - deleteTask: O(n)   - remove from array and reindex hash map
// - undo: O(1)         - stack pop + O(1) update

const STORAGE_KEY = "dsa_todo_tasks_v1";

// Array to store tasks in order
let tasksArray = [];

// Hash map for fast task lookup by ID -> index in tasksArray
let taskIndexById = {};

// Stack of operations for undo functionality
const undoStack = [];

// Simple FIFO queue for scheduled tasks (stores task IDs)
const scheduledQueue = [];

// UI state
let currentFilter = "all"; // "all" | "pending" | "completed"

// Task factory
function createTask(title) {
  return {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random(),
    title: title.trim(),
    completed: false,
    createdAt: new Date().toISOString(),
  };
}

// ---------- Persistence helpers (localStorage) ----------

function saveToStorage() {
  const payload = {
    tasksArray,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

function loadFromStorage() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.tasksArray)) {
      tasksArray = parsed.tasksArray;
      rebuildIndexMap();
    }
  } catch (e) {
    console.error("Failed to load from storage", e);
  }
}

function rebuildIndexMap() {
  taskIndexById = {};
  tasksArray.forEach((task, index) => {
    taskIndexById[task.id] = index;
  });
}

// ---------- Core operations ----------

function addTask(title) {
  const task = createTask(title);
  tasksArray.push(task);
  taskIndexById[task.id] = tasksArray.length - 1;

  undoStack.push({ type: "add", taskId: task.id });
  updateUndoButtonState();
  saveToStorage();
  render();
}

function getTaskById(taskId) {
  const index = taskIndexById[taskId];
  if (index === undefined) return null;
  return tasksArray[index] || null;
}

function editTask(taskId, newTitle) {
  const task = getTaskById(taskId);
  if (!task) return;
  const previousTitle = task.title;
  task.title = newTitle.trim();

  undoStack.push({
    type: "edit",
    taskId,
    previousTitle,
    newTitle: task.title,
  });
  updateUndoButtonState();
  saveToStorage();
  render();
}

function toggleTaskCompleted(taskId) {
  const task = getTaskById(taskId);
  if (!task) return;
  const previousCompleted = task.completed;
  task.completed = !task.completed;

  undoStack.push({
    type: "toggle",
    taskId,
    previousCompleted,
  });
  updateUndoButtonState();
  saveToStorage();
  render();
}

function deleteTask(taskId) {
  const index = taskIndexById[taskId];
  if (index === undefined) return;
  const [removedTask] = tasksArray.splice(index, 1);
  rebuildIndexMap();

  undoStack.push({
    type: "delete",
    task: removedTask,
    index,
  });
  updateUndoButtonState();
  saveToStorage();
  render();
}

function clearAllTasks() {
  if (!tasksArray.length) return;
  const snapshot = tasksArray.slice();
  undoStack.push({
    type: "clear_all",
    previousTasks: snapshot,
  });
  updateUndoButtonState();

  tasksArray = [];
  taskIndexById = {};
  saveToStorage();
  render();
}

// ---------- Queue operations (FIFO scheduling) ----------

function enqueueTask(taskId) {
  // Only enqueue if the task still exists and is not already at front
  if (!getTaskById(taskId)) return;
  scheduledQueue.push(taskId);
  renderQueue();
  updateProcessNextState();
}

function processNextScheduledTask() {
  if (!scheduledQueue.length) return;
  const nextTaskId = scheduledQueue.shift();
  const task = getTaskById(nextTaskId);
  if (task) {
    // Mark as completed when processed
    const previousCompleted = task.completed;
    task.completed = true;
    undoStack.push({
      type: "toggle",
      taskId: nextTaskId,
      previousCompleted,
    });
    saveToStorage();
    render();
  }
  renderQueue();
  updateProcessNextState();
  updateUndoButtonState();
}

// ---------- Undo stack ----------

function undoLastAction() {
  const op = undoStack.pop();
  updateUndoButtonState();
  if (!op) return;

  switch (op.type) {
    case "add": {
      const idx = taskIndexById[op.taskId];
      if (idx !== undefined) {
        tasksArray.splice(idx, 1);
        rebuildIndexMap();
        saveToStorage();
        render();
      }
      break;
    }
    case "delete": {
      tasksArray.splice(op.index, 0, op.task);
      rebuildIndexMap();
      saveToStorage();
      render();
      break;
    }
    case "edit": {
      const task = getTaskById(op.taskId);
      if (task) {
        task.title = op.previousTitle;
        saveToStorage();
        render();
      }
      break;
    }
    case "toggle": {
      const task = getTaskById(op.taskId);
      if (task) {
        task.completed = op.previousCompleted;
        saveToStorage();
        render();
      }
      break;
    }
    case "clear_all": {
      tasksArray = op.previousTasks.slice();
      rebuildIndexMap();
      saveToStorage();
      render();
      break;
    }
    default:
      break;
  }
}

// ---------- Rendering ----------

function render() {
  const listEl = document.getElementById("task-list");
  const emptyStateEl = document.getElementById("empty-state");
  listEl.innerHTML = "";

  const filtered = tasksArray.filter((task) => {
    if (currentFilter === "completed") return task.completed;
    if (currentFilter === "pending") return !task.completed;
    return true;
  });

  if (!filtered.length) {
    emptyStateEl.style.display = "block";
  } else {
    emptyStateEl.style.display = "none";
  }

  filtered.forEach((task) => {
    const li = document.createElement("li");
    li.className = "task-item" + (task.completed ? " completed" : "");
    li.dataset.id = task.id;

    const checkbox = document.createElement("button");
    checkbox.className = "task-checkbox" + (task.completed ? " completed" : "");
    checkbox.textContent = "✓";
    checkbox.title = "Mark as completed";
    checkbox.addEventListener("click", () => toggleTaskCompleted(task.id));

    const main = document.createElement("div");
    main.className = "task-main";

    const titleEl = document.createElement("p");
    titleEl.className = "task-title";
    titleEl.textContent = task.title;

    const metaEl = document.createElement("span");
    metaEl.className = "task-meta";
    const d = new Date(task.createdAt);
    metaEl.textContent = `Created: ${d.toLocaleString()}`;

    main.appendChild(titleEl);
    main.appendChild(metaEl);

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editBtn = document.createElement("button");
    editBtn.className = "icon-btn edit";
    editBtn.title = "Edit task";
    editBtn.textContent = "✎";
    editBtn.addEventListener("click", () => {
      const newTitle = prompt("Edit task:", task.title);
      if (newTitle && newTitle.trim() && newTitle.trim() !== task.title) {
        editTask(task.id, newTitle);
      }
    });

    const scheduleBtn = document.createElement("button");
    scheduleBtn.className = "icon-btn schedule";
    scheduleBtn.title = "Schedule (enqueue) this task";
    scheduleBtn.textContent = "⏱";
    scheduleBtn.addEventListener("click", () => enqueueTask(task.id));

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "icon-btn delete";
    deleteBtn.title = "Delete task";
    deleteBtn.textContent = "✕";
    deleteBtn.addEventListener("click", () => deleteTask(task.id));

    actions.appendChild(editBtn);
    actions.appendChild(scheduleBtn);
    actions.appendChild(deleteBtn);

    li.appendChild(checkbox);
    li.appendChild(main);
    li.appendChild(actions);

    listEl.appendChild(li);
  });
}

function renderQueue() {
  const queueList = document.getElementById("queue-list");
  queueList.innerHTML = "";
  scheduledQueue.forEach((taskId, index) => {
    const task = getTaskById(taskId);
    if (!task) return;
    const li = document.createElement("li");
    li.className = "queue-item";
    li.textContent = `${index + 1}. ${task.title}`;
    queueList.appendChild(li);
  });
}

function updateUndoButtonState() {
  const undoBtn = document.getElementById("undo-btn");
  undoBtn.disabled = undoStack.length === 0;
}

function updateProcessNextState() {
  const processBtn = document.getElementById("process-next-btn");
  processBtn.disabled = scheduledQueue.length === 0;
}

// ---------- Event bindings ----------

function setupEventListeners() {
  const input = document.getElementById("task-input");
  const addBtn = document.getElementById("add-task-btn");
  const undoBtn = document.getElementById("undo-btn");
  const clearBtn = document.getElementById("clear-all-btn");
  const filterButtons = document.querySelectorAll(".filter-btn");
  const processNextBtn = document.getElementById("process-next-btn");

  addBtn.addEventListener("click", () => {
    const value = input.value.trim();
    if (!value) return;
    addTask(value);
    input.value = "";
    input.focus();
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const value = input.value.trim();
      if (!value) return;
      addTask(value);
      input.value = "";
    }
  });

  undoBtn.addEventListener("click", () => {
    undoLastAction();
  });

  clearBtn.addEventListener("click", () => {
    if (confirm("Clear all tasks? This can be undone once.")) {
      clearAllTasks();
    }
  });

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentFilter = btn.dataset.filter;
      render();
    });
  });

  processNextBtn.addEventListener("click", () => {
    processNextScheduledTask();
  });
}

// ---------- Bootstrap ----------

document.addEventListener("DOMContentLoaded", () => {
  loadFromStorage();
  setupEventListeners();
  render();
  renderQueue();
  updateUndoButtonState();
  updateProcessNextState();
});

