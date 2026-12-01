# Cloud Task Service

A full-stack, cloud-ready Task Management application built using **Go (Golang), PostgreSQL, JWT Authentication, HTML, CSS, JavaScript, Docker, AWS EC2, and Jenkins**.

Cloud Task Service allows users to register, securely log in, and manage their personal tasks through a web-based dashboard. The backend exposes RESTful APIs, while PostgreSQL provides persistent storage.

The project demonstrates backend development, authentication and authorization, database integration, frontend development, containerization, cloud infrastructure, and CI/CD concepts.

---

## Features

### Authentication & Authorization
- User registration and login
- Password hashing using bcrypt
- JWT-based authentication
- Protected API endpoints
- Token expiration and validation
- User-specific task ownership and isolation

### Task Management
- Create tasks
- Retrieve all tasks belonging to the authenticated user
- Retrieve an individual task by ID
- Update task details
- Mark tasks as completed or pending
- Delete tasks
- Persistent PostgreSQL storage

### Web Dashboard
- User-friendly login and registration pages
- Personalized dashboard
- User profile displaying name and email
- Dynamic task statistics
- Task management interface
- Logout functionality

### Infrastructure & DevOps
- Dockerized application
- Docker Compose multi-container setup
- Environment-based configuration
- Health check endpoint
- AWS EC2 deployment workflow
- Jenkins CI/CD pipeline integration

---

## Tech Stack

| Category | Technologies |
|---|---|
| Backend | Go (Golang), net/http |
| Frontend | HTML, CSS, JavaScript |
| Database | PostgreSQL |
| Authentication | JWT, bcrypt |
| API | REST, JSON |
| Containers | Docker, Docker Compose |
| Cloud | AWS EC2 |
| CI/CD | Jenkins |
| Version Control | Git, GitHub |

---

## Project Structure

```text
cloud-task-service/
│
├── handlers/
│   ├── auth_handler.go
│   └── task_handler.go
│
├── models/
│   ├── user.go
│   └── task.go
│
├── storage/
│   └── db.go
│
├── web/
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   ├── auth.js
│   │   └── tasks.js
│   ├── login.html
│   ├── register.html
│   └── dashboard.html
│
├── screenshots/
│
├── Dockerfile
├── docker-compose.yml
├── Jenkinsfile
├── .gitignore
├── .env.example
├── go.mod
├── go.sum
├── main.go
└── README.md
```

---

## Application Architecture

```text
             User / Browser
                   |
                   v
             Web Dashboard
             HTML / CSS / JS
                   |
                   v
              Go REST API
                   |
          +--------+--------+
          |                 |
          v                 v
    Authentication     Task Handlers
      JWT / bcrypt       CRUD Logic
          |                 |
          +--------+--------+
                   |
                   v
              Storage Layer
                   |
                   v
               PostgreSQL
```

### Authentication Flow

1. A user registers using their name, email, and password.
2. The backend hashes the password using bcrypt.
3. The hashed password is stored in PostgreSQL.
4. During login, the entered password is compared with the stored hash.
5. After successful authentication, the backend generates a signed JWT.
6. The frontend uses the token when accessing protected endpoints.
7. Middleware validates the token and identifies the authenticated user.

### Task Authorization

Every task operation uses the authenticated user's ID extracted from the validated JWT.

Database queries filter tasks by both task ID and user ID where applicable. This prevents one user from accessing or modifying another user's tasks.

---

## API Endpoints

### Health Check

```http
GET /health
```

Returns the application health status.

### Authentication

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/api/auth/register` | Register a new user | Public |
| POST | `/api/auth/login` | Authenticate a user | Public |
| GET | `/api/auth/me` | Retrieve current user profile | Protected |

### Task Management

All task endpoints require a valid JWT in the Authorization header.

```http
Authorization: Bearer <JWT_TOKEN>
```

| Method | Endpoint | Description |
|---|---|---|
| POST | `/tasks` | Create a task |
| GET | `/tasks` | Retrieve all personal tasks |
| GET | `/tasks?id=1` | Retrieve a specific personal task |
| PUT | `/tasks?id=1` | Update a personal task |
| DELETE | `/tasks?id=1` | Delete a personal task |

### Example: Create Task

Request:

```http
POST /tasks
Content-Type: application/json
Authorization: Bearer <JWT_TOKEN>
```

```json
{
  "title": "Study Go",
  "done": false
}
```

### Example: Update Task

```http
PUT /tasks?id=1
```

```json
{
  "title": "Study Docker",
  "done": true
}
```

---

## Database Design

The application uses PostgreSQL with two primary tables.

### Users

| Column | Description |
|---|---|
| id | Unique user identifier |
| name | User's name |
| email | Unique email address |
| password_hash | Bcrypt password hash |

### Tasks

| Column | Description |
|---|---|
| id | Unique