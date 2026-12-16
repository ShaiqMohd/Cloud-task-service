const API_BASE = "";
const token = sessionStorage.getItem("token");

const taskList = document.getElementById("taskList");
const taskForm = document.getElementById("taskForm");
const taskTitle = document.getElementById("taskTitle");
const toastRegion = document.getElementById("toastRegion");

let tasks = [];
let activeFilter = "all";
let editingTaskId = null;
let deletingTaskId = null;
let toastTimer = null;

// Check authentication.
if (!token) {
    window.location.replace("login.html");
}

// Display toast notifications.
function showToast(message, isError = false) {
    if (!toastRegion) return;

    toastRegion.replaceChildren();

    const toast = document.createElement("div");
    toast.className = `toast ${isError ? "toast-error" : "toast-success"}`;

    const icon = document.createElement("span");
    icon.className = "toast-icon";
    icon.textContent = isError ? "!" : "✓";

    const text = document.createElement("span");
    text.textContent = message;

    toast.append(icon, text);
    toastRegion.appendChild(toast);

    window.clearTimeout(toastTimer);

    toastTimer = window.setTimeout(() => {
        toast.classList.add("toast-leaving");

        window.setTimeout(() => toast.remove(), 220);
    }, 3000);
}

// Common API request function.
async function apiRequest(url, options = {}) {
    const response = await fetch(`${API_BASE}${url}`, {
        ...options,
        headers: {
            ...(options.body ? {
                "Content-Type": "application/json"
            } : {}),
            "Authorization": `Bearer ${token}`,
            ...options.headers
        }
    });

    const responseText = await response.text();

    let data = null;

    try {
        data = responseText ? JSON.parse(responseText) : null;
    } catch {
        data = responseText;
    }

    if (response.status === 401) {
        sessionStorage.removeItem("token");
        window.location.replace("login.html");

        throw new Error(
            "Your session has expired. Please sign in again."
        );
    }

    if (!response.ok) {
        throw new Error(
            typeof data === "string"
                ? data
                : data?.error || "Something went wrong."
        );
    }

    return data;
}

// Fetch the logged-in user's profile.
async function loadProfile() {
    try {
        const user = await apiRequest("/api/auth/me");

        document.getElementById("welcomeMessage").textContent =
            `Welcome back, ${user.name}!`;

        document.getElementById("profileName").textContent =
            user.name;

        document.getElementById("profileEmail").textContent =
            user.email;

        document.getElementById("profileAvatar").textContent =
            (user.name || "U").trim().charAt(0).toUpperCase();

    } catch (error) {
        if (
            error.message &&
            !error.message.includes("session has expired")
        ) {
            showToast(
                `Couldn't load profile: ${error.message}`,
                true
            );
        }
    }
}

// Fetch all tasks belonging to the logged-in user.
async function loadTasks() {
    taskList.innerHTML = `
        <div class="loading-state">
            <span class="spinner"></span>
            <span>Loading your tasks...</span>
        </div>
    `;

    try {
        const result = await apiRequest("/tasks");

        tasks = Array.isArray(result) ? result : [];

        updateStatistics();
        renderTasks();

    } catch (error) {
        taskList.innerHTML = "";

        const message = document.createElement("p");
        message.className = "empty-state error-state";
        message.textContent =
            `Unable to load tasks: ${error.message}`;

        taskList.appendChild(message);
    }
}

// Update dashboard statistics.
function updateStatistics() {
    const completed = tasks.filter(task => task.done).length;
    const pending = tasks.length - completed;

    document.getElementById("totalTasks").textContent =
        tasks.length;

    document.getElementById("completedTasks").textContent =
        completed;

    document.getElementById("pendingTasks").textContent =
        pending;

    document.getElementById("taskCount").textContent =
        `${tasks.length} ${tasks.length === 1 ? "task" : "tasks"}`;
}

// Return tasks according to the selected filter.
function getFilteredTasks() {
    if (activeFilter === "pending") {
        return tasks.filter(task => !task.done);
    }

    if (activeFilter === "completed") {
        return tasks.filter(task => task.done);
    }

    return tasks;
}

// Render tasks on the dashboard.
function renderTasks() {
    taskList.replaceChildren();

    const filteredTasks = getFilteredTasks();

    // Display an appropriate empty state.
    if (filteredTasks.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-state";

        const icon = document.createElement("span");
        icon.className = "empty-state-icon";

        icon.textContent =
            activeFilter === "completed"
                ? "✓"
                : activeFilter === "pending"
                    ? "◷"
                    : "＋";

        const heading = document.createElement("strong");
        const description = document.createElement("span");

        if (tasks.length === 0) {
            heading.textContent = "Your task list is clear";
            description.textContent =
                "Add your first task above and start making progress.";

        } else if (activeFilter === "pending") {
            heading.textContent = "Nothing pending";
            description.textContent =
                "Nice work — all your tasks are completed.";

        } else if (activeFilter === "completed") {
            heading.textContent = "No completed tasks yet";
            description.textContent =
                "Complete a task and it will appear here.";

        } else {
            heading.textContent = "No tasks found";
            description.textContent =
                "Try another filter.";
        }

        empty.append(icon, heading, description);
        taskList.appendChild(empty);

        return;
    }

    // Render each task.
    filteredTasks.forEach(task => {
        const item = document.createElement("article");

        item.className =
            `task-item${task.done ? " is-completed" : ""}`;

        // Checkbox.
        const checkbox = document.createElement("input");

        checkbox.type = "checkbox";
        checkbox.className = "task-checkbox";
        checkbox.checked = Boolean(task.done);

        checkbox.setAttribute(
            "aria-label",
            `Mark ${task.title} as ${task.done ? "pending" : "completed"}`
        );

        checkbox.addEventListener("change", () => {
            updateTask(task.id, task.title, checkbox.checked);
        });

        // Task title and status.
        const titleWrap = document.createElement("div");
        titleWrap.className = "task-main";

        const title = document.createElement("span");
        title.className = "task-title";
        title.textContent = task.title;

        const status = document.createElement("span");

        status.className =
            `task-status ${task.done ? "status-completed" : "status-pending"}`;

        status.textContent =
            task.done ? "Completed" : "Pending";

        titleWrap.append(title, status);

        // Action buttons.
        const actions = document.createElement("div");
        actions.className = "task-actions";

        const editButton = document.createElement("button");

        editButton.type = "button";
        editButton.className = "task-action edit-button";
        editButton.textContent = "Edit";

        editButton.addEventListener("click", () => {
            openEditModal(task);
        });

        const deleteButton = document.createElement("button");

        deleteButton.type = "button";
        deleteButton.className = "task-action delete-button";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", () => {
            openDeleteModal(task.id);
        });

        actions.append(editButton, deleteButton);

        item.append(checkbox, titleWrap, actions);

        taskList.appendChild(item);
    });
}

// Handle task filters.
document.querySelectorAll(".filter-button").forEach(button => {
    button.addEventListener("click", () => {
        activeFilter = button.dataset.filter;

        document.querySelectorAll(".filter-button").forEach(filterButton => {
            const isActive = filterButton === button;

            filterButton.classList.toggle("active", isActive);

            filterButton.setAttribute(
                "aria-pressed",
                String(isActive)
            );
        });

        renderTasks();
    });
});

// Create a new task.
taskForm.addEventListener("submit", async event => {
    event.preventDefault();

    const title = taskTitle.value.trim();

    if (!title) {
        showToast("Please enter a task title.", true);
        taskTitle.focus();
        return;
    }

    const button = document.getElementById("addTaskButton");

    button.disabled = true;
    button.textContent = "Adding...";

    try {
        await apiRequest("/tasks", {
            method: "POST",
            body: JSON.stringify({
                title: title,
                done: false
            })
        });

        taskTitle.value = "";

        await loadTasks();

        // Show the newly created task even if another filter was active.
        activeFilter = "all";
        setActiveFilterButton("all");
        renderTasks();

        showToast("Task added successfully.");

        taskTitle.focus();

    } catch (error) {
        showToast(error.message, true);

    } finally {
        button.disabled = false;
        button.innerHTML =
            'Add task <span aria-hidden="true">→</span>';
    }
});

// Update the selected filter button.
function setActiveFilterButton(filter) {
    document.querySelectorAll(".filter-button").forEach(button => {
        const isActive = button.dataset.filter === filter;

        button.classList.toggle("active", isActive);

        button.setAttribute(
            "aria-pressed",
            String(isActive)
        );
    });
}

// Update an existing task.
async function updateTask(id, title, done) {
    try {
        await apiRequest(
            `/tasks?id=${encodeURIComponent(id)}`,
            {
                method: "PUT",
                body: JSON.stringify({
                    title: title,
                    done: done
                })
            }
        );

        await loadTasks();

        showToast(
            done
                ? "Task marked as completed."
                : "Task moved back to pending."
        );

    } catch (error) {
        showToast(error.message, true);
        await loadTasks();
    }
}

// Edit task modal.
const editModal = document.getElementById("editModal");
const editTaskForm = document.getElementById("editTaskForm");
const editTaskTitle = document.getElementById("editTaskTitle");

function openEditModal(task) {
    editingTaskId = task.id;

    editTaskTitle.value = task.title;

    editModal.hidden = false;

    document.body.classList.add("modal-open");

    editTaskTitle.focus();
    editTaskTitle.select();
}

function closeEditModal() {
    editModal.hidden = true;

    editingTaskId = null;

    document.body.classList.remove("modal-open");
}

// Save edited task.
editTaskForm.addEventListener("submit", async event => {
    event.preventDefault();

    const title = editTaskTitle.value.trim();

    if (!title) {
        showToast("Task title cannot be empty.", true);
        editTaskTitle.focus();
        return;
    }

    const task = tasks.find(
        item => item.id === editingTaskId
    );

    if (!task) {
        closeEditModal();
        return;
    }

    const saveButton = document.getElementById("saveTaskButton");

    saveButton.disabled = true;
    saveButton.textContent = "Saving...";

    try {
        await apiRequest(
            `/tasks?id=${encodeURIComponent(editingTaskId)}`,
            {
                method: "PUT",
                body: JSON.stringify({
                    title: title,
                    done: task.done
                })
            }
        );

        closeEditModal();

        await loadTasks();

        showToast("Task updated successfully.");

    } catch (error) {
        showToast(error.message, true);

    } finally {
        saveButton.disabled = false;
        saveButton.textContent = "Save changes";
    }
});

// Delete task modal.
const deleteModal = document.getElementById("deleteModal");

function openDeleteModal(id) {
    deletingTaskId = id;

    deleteModal.hidden = false;

    document.body.classList.add("modal-open");
}

function closeDeleteModal() {
    deleteModal.hidden = true;

    deletingTaskId = null;

    document.body.classList.remove("modal-open");
}

// Confirm task deletion.
document.getElementById("confirmDeleteButton").addEventListener("click", async () => {
    if (deletingTaskId === null) return;

    const button = document.getElementById("confirmDeleteButton");

    button.disabled = true;
    button.textContent = "Deleting...";

    try {
        await apiRequest(
            `/tasks?id=${encodeURIComponent(deletingTaskId)}`,
            {
                method: "DELETE"
            }
        );

        closeDeleteModal();

        await loadTasks();

        showToast("Task deleted successfully.");

    } catch (error) {
        showToast(error.message, true);

    } finally {
        button.disabled = false;
        button.textContent = "Delete task";
    }
});

// Close modals using their close and cancel buttons.
document.querySelectorAll("[data-close-modal]").forEach(button => {
    button.addEventListener("click", () => {
        closeEditModal();
        closeDeleteModal();
    });
});

// Close modal when clicking outside its content.
[editModal, deleteModal].forEach(modal => {
    modal.addEventListener("click", event => {
        if (event.target === modal) {
            closeEditModal();
            closeDeleteModal();
        }
    });
});

// Close modal using Escape key.
document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeEditModal();
        closeDeleteModal();
    }
});

// Logout.
document.getElementById("logoutButton").addEventListener("click", () => {
    sessionStorage.removeItem("token");
    window.location.replace("login.html");
});

// Load profile and tasks when dashboard opens.
loadProfile();
loadTasks();