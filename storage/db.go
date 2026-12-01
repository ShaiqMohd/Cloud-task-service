package storage

import (
	"database/sql"
	"fmt"
	"log"
	"os"
	"time"

	"cloud-task-service/models"

	"github.com/joho/godotenv"
	_ "github.com/lib/pq"
)

var DB *sql.DB

// Initialize PostgreSQL connection and create tables.
func InitDB() {

	err1 := godotenv.Load()
	if err1 != nil {
		log.Println("No .env file found")
	}

	connStr := fmt.Sprintf(
		"postgres://%s:%s@%s:%s/%s?sslmode=disable",
		os.Getenv("DB_USER"),
		os.Getenv("DB_PASSWORD"),
		os.Getenv("DB_HOST"),
		os.Getenv("DB_PORT"),
		os.Getenv("DB_NAME"),
	)

	var err error

	DB, err = sql.Open("postgres", connStr)
	if err != nil {
		log.Fatal(err)
	}

	// Wait for PostgreSQL to become available.
	for i := 0; i < 10; i++ {

		err = DB.Ping()

		if err == nil {
			break
		}

		log.Println("Waiting for database...")
		time.Sleep(2 * time.Second)
	}

	if err != nil {
		log.Fatal(err)
	}

	log.Println("Connected to PostgreSQL")

	// Create users and tasks tables.
	query := `
	CREATE TABLE IF NOT EXISTS users (
		id SERIAL PRIMARY KEY,
		name TEXT NOT NULL,
		email TEXT NOT NULL UNIQUE,
		password_hash TEXT NOT NULL
	);

	CREATE TABLE IF NOT EXISTS tasks (
		id SERIAL PRIMARY KEY,
		title TEXT NOT NULL,
		done BOOLEAN NOT NULL DEFAULT FALSE,
		user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE
	);
	`

	_, err = DB.Exec(query)
	if err != nil {
		log.Fatal(err)
	}

	log.Println("Database tables initialized")
}

// Create a task for a specific user.
func CreateTask(title string, done bool, userID int) (models.Task, error) {

	query := `
		INSERT INTO tasks (title, done, user_id)
		VALUES ($1, $2, $3)
		RETURNING id
	`

	var id int

	err := DB.QueryRow(query, title, done, userID).Scan(&id)
	if err != nil {
		return models.Task{}, err
	}

	return models.Task{
		ID:     id,
		Title:  title,
		Done:   done,
		UserID: userID,
	}, nil
}

// Retrieve all tasks belonging to a specific user.
func GetAllTasks(userID int) ([]models.Task, error) {

	query := `
		SELECT id, title, done
		FROM tasks
		WHERE user_id = $1
		ORDER BY id
	`

	rows, err := DB.Query(query, userID)
	if err != nil {
		return nil, err
	}

	defer rows.Close()

	var tasks []models.Task

	for rows.Next() {

		var t models.Task

		if err := rows.Scan(&t.ID, &t.Title, &t.Done); err != nil {
			return nil, err
		}

		tasks = append(tasks, t)
	}

	if err := rows.Err(); err != nil {
		return nil, err
	}

	return tasks, nil
}

// Retrieve a specific task belonging to a user.
func GetTaskByID(id int, userID int) (models.Task, error) {

	var task models.Task

	query := `
		SELECT id, title, done
		FROM tasks
		WHERE id = $1 AND user_id = $2
	`

	err := DB.QueryRow(query, id, userID).Scan(
		&task.ID,
		&task.Title,
		&task.Done,
	)

	return task, err
}

// Delete a task only if it belongs to the requesting user.
func DeleteTask(id int, userID int) error {

	query := `
		DELETE FROM tasks
		WHERE id = $1 AND user_id = $2
	`

	result, err := DB.Exec(query, id, userID)
	if err != nil {
		return err
	}

	affected, err := result.RowsAffected()
	if err != nil {
		return err
	}

	if affected == 0 {
		return sql.ErrNoRows
	}

	return nil
}

// Update a task only if it belongs to the requesting user.
func UpdateTask(id int, title string, done bool, userID int) error {

	query := `
		UPDATE tasks
		SET title = $1, done = $2
		WHERE id = $3 AND user_id = $4
	`

	result, err := DB.Exec(query, title, done, id, userID)
	if err != nil {
		return err
	}

	affected, err := result.RowsAffected()
	if err != nil {
		return err
	}

	if affected == 0 {
		return sql.ErrNoRows
	}

	return nil
}

// Create a new user in the database.
func CreateUser(user models.User) (models.User, error) {
	query := `
		INSERT INTO users (name, email, password_hash)
		VALUES ($1, $2, $3)
		RETURNING id
	`

	err := DB.QueryRow(
		query,
		user.Name,
		user.Email,
		user.PasswordHash,
	).Scan(&user.ID)

	if err != nil {
		return models.User{}, err
	}

	return user, nil
}

// Retrieve a user using their email address.
func GetUserByEmail(email string) (models.User, error) {
	var user models.User

	query := `
		SELECT id, name, email, password_hash
		FROM users
		WHERE email = $1
	`

	err := DB.QueryRow(query, email).Scan(
		&user.ID,
		&user.Name,
		&user.Email,
		&user.PasswordHash,
	)

	return user, err
}

// Retrieve a user using their ID.
func GetUserByID(userID int) (models.User, error) {
	var user models.User

	query := `
		SELECT id, name, email
		FROM users
		WHERE id = $1
	`

	err := DB.QueryRow(query, userID).Scan(
		&user.ID,
		&user.Name,
		&user.Email,
	)

	return user, err
}
