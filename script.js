const taskList = document.getElementById("taskList");
const taskModal = document.getElementById("taskModal");
const taskForm = document.getElementById("taskForm");

const taskTitle = document.getElementById("taskTitle");
const taskDescription = document.getElementById("taskDescription");
const taskDate = document.getElementById("taskDate");
const taskPriority = document.getElementById("taskPriority");

const searchInput = document.getElementById("searchInput");
const priorityFilter = document.getElementById("priorityFilter");

let tasks = JSON.parse(localStorage.getItem("taskflow-tasks")) || [];
let currentFilter = "all";
let editingTaskId = null;

function saveTasks() {
    localStorage.setItem("taskflow-tasks", JSON.stringify(tasks));
}

function updateStats() {
    const completed = tasks.filter(task => task.completed).length;
    const pending = tasks.length - completed;

    document.getElementById("totalTasks").textContent = tasks.length;
    document.getElementById("completedTasks").textContent = completed;
    document.getElementById("pendingTasks").textContent = pending;

    document.getElementById("taskSummary").textContent =
        `${pending} task${pending !== 1 ? "s" : ""} remaining`;
}

function renderTasks() {
    taskList.innerHTML = "";

    const searchTerm = searchInput.value.toLowerCase();
    const selectedPriority = priorityFilter.value;
    const today = new Date().toISOString().split("T")[0];

    let filteredTasks = tasks.filter(task => {
        const matchesSearch =
            task.title.toLowerCase().includes(searchTerm) ||
            task.description.toLowerCase().includes(searchTerm);

        const matchesPriority =
            selectedPriority === "all" || task.priority === selectedPriority;

        let matchesCategory = true;

        if (currentFilter === "today") {
            matchesCategory = task.date === today && !task.completed;
        }

        if (currentFilter === "upcoming") {
            matchesCategory = task.date > today && !task.completed;
        }

        if (currentFilter === "completed") {
            matchesCategory = task.completed;
        }

        return matchesSearch && matchesPriority && matchesCategory;
    });

    filteredTasks.sort((a, b) => {
        const priorityOrder = { high: 1, medium: 2, low: 3 };

        if (a.completed !== b.completed) {
            return Number(a.completed) - Number(b.completed);
        }

        return priorityOrder[a.priority] - priorityOrder[b.priority];
    });

    if (filteredTasks.length === 0) {
        taskList.innerHTML = `
            <div class="empty-state">
                <h3>No tasks found</h3>
                <p>Create a task or change your filters.</p>
            </div>
        `;
        updateStats();
        return;
    }

    filteredTasks.forEach(task => {
        const card = document.createElement("div");
        card.className = `task-card ${task.completed ? "completed" : ""}`;

        const details = document.createElement("div");
        details.className = "task-details";

        const title = document.createElement("div");
        title.className = "task-title";
        title.textContent = task.title;

        const description = document.createElement("div");
        description.className = "task-description";
        description.textContent = task.description;

        const meta = document.createElement("div");
        meta.className = "task-meta";

        const priority = document.createElement("span");
        priority.className = `priority ${task.priority}`;
        priority.textContent = task.priority.charAt(0).toUpperCase() + task.priority.slice(1);

        const dueDate = document.createElement("span");
        dueDate.textContent = task.date ? `Due: ${task.date}` : "No due date";

        meta.append(priority, dueDate);
        details.append(title, description, meta);

        const actions = document.createElement("div");
        actions.className = "task-actions";

        const completeButton = document.createElement("button");
        completeButton.textContent = task.completed ? "Undo" : "Complete";
        completeButton.addEventListener("click", () => toggleTask(task.id));

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.addEventListener("click", () => editTask(task.id));

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", () => deleteTask(task.id));

        actions.append(completeButton, editButton, deleteButton);
        card.append(details, actions);
        taskList.appendChild(card);
    });

    updateStats();
}

function openTaskModal() {
    editingTaskId = null;
    taskForm.reset();
    document.getElementById("modalTitle").textContent = "Create New Task";
    taskModal.classList.add("show");
}

function closeTaskModal() {
    taskModal.classList.remove("show");
    editingTaskId = null;
}

document.getElementById("openModal").addEventListener("click", openTaskModal);
document.getElementById("closeModal").addEventListener("click", closeTaskModal);

taskModal.addEventListener("click", event => {
    if (event.target === taskModal) closeTaskModal();
});

taskForm.addEventListener("submit", event => {
    event.preventDefault();

    const title = taskTitle.value.trim();
    if (!title) return;

    const taskData = {
        title,
        description: taskDescription.value.trim(),
        date: taskDate.value,
        priority: taskPriority.value
    };

    if (editingTaskId !== null) {
        tasks = tasks.map(task =>
            task.id === editingTaskId ? { ...task, ...taskData } : task
        );
    } else {
        tasks.push({
            id: Date.now(),
            ...taskData,
            completed: false,
            createdAt: new Date().toISOString()
        });
    }

    saveTasks();
    renderTasks();
    closeTaskModal();
});

function toggleTask(id) {
    tasks = tasks.map(task =>
        task.id === id ? { ...task, completed: !task.completed } : task
    );

    saveTasks();
    renderTasks();
}

function editTask(id) {
    const task = tasks.find(task => task.id === id);
    if (!task) return;

    editingTaskId = id;
    taskTitle.value = task.title;
    taskDescription.value = task.description;
    taskDate.value = task.date;
    taskPriority.value = task.priority;

    document.getElementById("modalTitle").textContent = "Edit Task";
    taskModal.classList.add("show");
}

function deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) return;

    tasks = tasks.filter(task => task.id !== id);
    saveTasks();
    renderTasks();
}

document.querySelectorAll(".nav-btn").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelector(".nav-btn.active")?.classList.remove("active");
        button.classList.add("active");
        currentFilter = button.dataset.filter;
        renderTasks();
    });
});

searchInput.addEventListener("input", renderTasks);
priorityFilter.addEventListener("change", renderTasks);

document.getElementById("themeToggle").addEventListener("click", () => {
    document.body.classList.toggle("dark");

    const darkMode = document.body.classList.contains("dark");
    document.getElementById("themeToggle").textContent =
        darkMode ? "☀️ Light Mode" : "🌙 Dark Mode";
});

renderTasks();
