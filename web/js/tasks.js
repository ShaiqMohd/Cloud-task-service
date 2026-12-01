
const API_BASE = "";
const token = sessionStorage.getItem("token");

const taskList = document.getElementById("taskList");
const taskForm = document.getElementById("taskForm");
const taskTitle = document.getElementById("taskTitle");
const taskMessage = document.getElementById("taskMessage");

let tasks = [];

// Check whether the user is logged in.
if (!token) {
    window.location.href = "login.html";
}

// Display messages.
function showTaskMessage(message, isError = false) {
    taskMessage.textContent = message;
    taskMessage.style.color = isError ? "#dc2626" : "#16a34a";
}

// Fetch and display the logged-in user's profile.
async function loadProfile() {
    try {
        const user = await apiRequest("/api/auth/me");

        document.getElementById("welcomeMessage").textContent =
            `Welcome back, ${user.name}!`;

        document.getElementById("profileName").textContent = user.name;

        document.getElementById("profileEmail").textContent = user.email;

        document.getElementById("profileAvatar").textContent =
            user.name.charAt(0).toUpperCase();

    } catch (error) {
        console.error("Profile loading failed:", error);
    }
}

// Common API request function.
async function apiRequest(url, options = {}) {
    const response = await fetch(`${API_BASE}${url}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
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
        window.location.href = "login.html";
        throw new Error("Session expired. Please login again.");
    }

    if (!response.ok) {
        throw new Error(
            typeof data === "string"
                ? data
                : data?.error || "Something went wrong"
        );
    }

    return data;
}

// Fetch all tasks belonging to the logged-in user.
async function loadTasks() {
    try {
        tasks = await apiRequest("/tasks") || [];
        renderTasks();
        updateStatistics();
    } catch (error) {
        showTaskMessage(error.message, true);
    }
}

// Update dashboard statistics.
function updateStatistics() {
    const total = tasks.length;
    const completed = tasks.filter(task => task.done).length;
    const pending = total - completed;

    document.getElementById("totalTasks").textContent = total;
    document.getElementById("completedTasks").textContent = completed;
    document.getElementById("pendingTasks").textContent = pending;

    document.getElementById("taskCount").textContent =
        `${total} ${total === 1 ? "task" : "tasks"}`;
}

// Render tasks on the dashboard.
function renderTasks() {
    taskList.replaceChildren();

    if (tasks.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.className = "empty-state";
        emptyMessage.textContent = "No tasks yet. Add your first task!";
        taskList.appendChild(emptyMessage);
        return;
    }

    tasks.forEach(task => {
        const item = document.createElement("div");
        item.className = "task-item";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = task.done;
        checkbox.setAttribute("aria-label", "Mark task completed");

        checkbox.addEventListener("change", () => {
            updateTask(task.id, task.title, checkbox.checked);
        });

        const title = document.createElement("span");
        title.className = task.done
            ? "task-title completed"
            : "task-title";
        title.textContent = task.title;

        const actions = document.createElement("div");
        actions.className = "task-actions";

        const editButton = document.createElement("button");
        editButton.className = "task-action edit-button";
        editButton.textContent = "Edit";

        editButton.addEventListener("click", () => {
            editTask(task);
        });

        const deleteButton = document.createElement("button");
        deleteButton.className = "task-action delete-button";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", () => {
            deleteTask(task.id);
        });

        actions.append(editButton, deleteButton);
        item.append(checkbox, title, actions);
        taskList.appendChild(item);
    });
}

// Create a new task.
taskForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const title = taskTitle.value.trim();

    if (!title) {
        showTaskMessage("Please enter a task title.", true);
        return;
    }

    try {
        await apiRequest("/tasks", {
            method: "POST",
            body: JSON.stringify({
                title: title,
                done: false
            })
        });

        taskTitle.value = "";
        showTaskMessage("Task added successfully!");
        await loadTasks();

    } catch (error) {
        showTaskMessage(error.message, true);
    }
});

// Update an existing task.
async function updateTask(id, title, done) {
    try {
        await apiRequest(`/tasks?id=${id}`, {
            method: "PUT",
            body: JSON.stringify({
                title: title,
                done: done
            })
        });

        showTaskMessage("Task updated successfully!");
        await loadTasks();

    } catch (error) {
        showTaskMessage(error.message, true);
        await loadTasks();
    }
}

// Edit a task title.
async function editTask(task) {
    const newTitle = prompt("Enter the updated task title:", task.title);

    if (newTitle === null) return;

    const trimmedTitle = newTitle.trim();

    if (!trimmedTitle) {
        showTaskMessage("Task title cannot be empty.", true);
        return;
    }

    await updateTask(task.id, trimmedTitle, task.done);
}

// Delete a task.
async function deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) {
        return;
    }

    try {
        await apiRequest(`/tasks?id=${id}`, {
            method: "DELETE"
        });

        showTaskMessage("Task deleted successfully!");
        await loadTasks();

    } catch (error) {
        showTaskMessage(error.message, true);
    }
}

// Logout.
document.getElementById("logoutButton").addEventListener("click", () => {
    sessionStorage.removeItem("token");
    window.location.href = "login.html";
});

// Load tasks when the dashboard opens.
loadProfile();
loadTasks();
