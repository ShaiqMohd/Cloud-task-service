package main

import (
	"log"
	"net/http"

	"cloud-task-service/handlers"
	"cloud-task-service/storage"
)

func main() {
	storage.InitDB()

	// Health check.
	http.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte("OK"))
	})

	// Authentication routes.
	http.HandleFunc("/api/auth/register", handlers.RegisterHandler)
	http.HandleFunc("/api/auth/login", handlers.LoginHandler)

	http.HandleFunc(
		"/api/auth/me",
		handlers.AuthMiddleware(handlers.MeHandler),
	)

	// Protected task routes.
	http.HandleFunc("/tasks", handlers.AuthMiddleware(handlers.TaskHandler))

	// Serve frontend files.
	http.Handle("/", http.FileServer(http.Dir("./web")))

	log.Println("Server running on http://localhost:8082")

	if err := http.ListenAndServe(":8082", nil); err != nil {
		log.Fatal(err)
	}
}
