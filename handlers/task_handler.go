package handlers

import (
	"database/sql"
	"encoding/json"
	"errors"
	"net/http"
	"strconv"
	"strings"

	"cloud-task-service/models"
	"cloud-task-service/storage"
)

func TaskHandler(w http.ResponseWriter, r *http.Request) {

	// Get the authenticated user's ID from JWT middleware.
	userID, ok := getUserID(r)
	if !ok {
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}

	switch r.Method {

	case http.MethodPost:

		var task models.Task

		if err := json.NewDecoder(r.Body).Decode(&task); err != nil {
			http.Error(w, "Invalid JSON", http.StatusBadRequest)
			return
		}

		task.Title = strings.TrimSpace(task.Title)
		if task.Title == "" {
			http.Error(w, "Task title is required", http.StatusBadRequest)
			return
		}

		createdTask, err := storage.CreateTask(task.Title, task.Done, userID)
		if err != nil {
			http.Error(w, "DB error", http.StatusInternalServerError)
			return
		}

		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusCreated)
		json.NewEncoder(w).Encode(createdTask)

	case http.MethodGet:

		idStr := r.URL.Query().Get("id")

		if idStr != "" {
			id, err := strconv.Atoi(idStr)
			if err != nil || id <= 0 {
				http.Error(w, "Invalid ID", http.StatusBadRequest)
				return
			}

			task, err := storage.GetTaskByID(id, userID)
			if errors.Is(err, sql.ErrNoRows) {
				http.Error(w, "Task not found", http.StatusNotFound)
				return
			}
			if err != nil {
				http.Error(w, "DB error", http.StatusInternalServerError)
				return
			}

			w.Header().Set("Content-Type", "application/json")
			json.NewEncoder(w).Encode(task)
			return
		}

		tasks, err := storage.GetAllTasks(userID)
		if err != nil {
			http.Error(w, "DB error", http.StatusInternalServerError)
			return
		}

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(tasks)

	case http.MethodPut:

		id, err := strconv.Atoi(r.URL.Query().Get("id"))
		if err != nil || id <= 0 {
			http.Error(w, "Valid task ID required", http.StatusBadRequest)
			return
		}

		var task models.Task
		if err := json.NewDecoder(r.Body).Decode(&task); err != nil {
			http.Error(w, "Invalid JSON", http.StatusBadRequest)
			return
		}

		task.Title = strings.TrimSpace(task.Title)
		if task.Title == "" {
			http.Error(w, "Task title is required", http.StatusBadRequest)
			return
		}

		err = storage.UpdateTask(id, task.Title, task.Done, userID)

		if errors.Is(err, sql.ErrNoRows) {
			http.Error(w, "Task not found", http.StatusNotFound)
			return
		}
		if err != nil {
			http.Error(w, "DB error", http.StatusInternalServerError)
			return
		}

		w.Write([]byte("Task updated"))

	case http.MethodDelete:

		id, err := strconv.Atoi(r.URL.Query().Get("id"))
		if err != nil || id <= 0 {
			http.Error(w, "Valid task ID required", http.StatusBadRequest)
			return
		}

		err = storage.DeleteTask(id, userID)

		if errors.Is(err, sql.ErrNoRows) {
			http.Error(w, "Task not found", http.StatusNotFound)
			return
		}
		if err != nil {
			http.Error(w, "DB error", http.StatusInternalServerError)
			return
		}

		w.Write([]byte("Task deleted"))

	default:
		w.Header().Set("Allow", "GET, POST, PUT, DELETE")
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
	}
}
