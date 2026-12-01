
const API_BASE = ""; // Same-origin Go API

// Display messages to the user
function showMessage(message, isError = false) {
    const messageElement = document.getElementById("message");

    messageElement.textContent = message;
    messageElement.style.color = isError ? "#dc2626" : "#16a34a";
}

// Handle registration
const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const name = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        const button = document.getElementById("registerButton");

        button.disabled = true;
        button.textContent = "Registering...";

        try {
            const response = await fetch(`${API_BASE}/api/auth/register`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ name, email, password })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Registration failed");
            }

            showMessage("Registration successful! Redirecting to login...");

            setTimeout(() => {
                window.location.href = "login.html";
            }, 1200);

        } catch (error) {
            showMessage(error.message, true);
        } finally {
            button.disabled = false;
            button.textContent = "Register";
        }
    });
}

// Handle login
const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        const button = document.getElementById("loginButton");

        button.disabled = true;
        button.textContent = "Logging in...";

        try {
            const response = await fetch(`${API_BASE}/api/auth/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Login failed");
            }

            // Temporary storage for our JWT implementation.
            sessionStorage.setItem("token", data.token);

            window.location.href = "dashboard.html";

        } catch (error) {
            showMessage(error.message, true);
        } finally {
            button.disabled = false;
            button.textContent = "Login";
        }
    });
}
