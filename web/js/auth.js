const API_BASE = ""; // Same-origin Go API.

function showMessage(message, isError = false) {
    const messageElement = document.getElementById("message");
    if (!messageElement) return;

    messageElement.textContent = message;
    messageElement.classList.toggle("error", isError);
    messageElement.classList.toggle("success", !isError);
}

async function readResponse(response) {
    const text = await response.text();
    let data = null;

    try {
        data = text ? JSON.parse(text) : null;
    } catch {
        data = text;
    }

    if (!response.ok) {
        const message = typeof data === "string"
            ? data
            : data?.error || "The request could not be completed.";
        throw new Error(message);
    }

    return data;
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

        if (!name) {
            showMessage("Please enter your name.", true);
            return;
        }

        if (password.length < 8) {
            showMessage("Password must contain at least 8 characters.", true);
            return;
        }

        button.disabled = true;
        button.textContent = "Creating account...";

        try {
            const response = await fetch(`${API_BASE}/api/auth/register`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ name, email, password })
            });

            await readResponse(response);

            showMessage("Account created successfully. Redirecting to sign in...");

            window.setTimeout(() => {
                window.location.href = "login.html";
            }, 1000);

        } catch (error) {
            showMessage(
                error.message || "Registration failed. Please try again.",
                true
            );
        } finally {
            button.disabled = false;
            button.textContent = "Create account";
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
        button.textContent = "Signing in...";

        try {
            const response = await fetch(`${API_BASE}/api/auth/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            });

            const data = await readResponse(response);

            if (!data?.token) {
                throw new Error(
                    "The server did not return an authentication token."
                );
            }

            // Store JWT token for authenticated requests.
            sessionStorage.setItem("token", data.token);

            window.location.href = "dashboard.html";

        } catch (error) {
            showMessage(
                error.message || "Login failed. Please try again.",
                true
            );
        } finally {
            button.disabled = false;
            button.textContent = "Sign in";
        }
    });
}