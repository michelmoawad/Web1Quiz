PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin'))
);

CREATE TABLE IF NOT EXISTS workshops (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  room TEXT NOT NULL,
  capacity INTEGER NOT NULL CHECK (capacity >= 0)
);

CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reference TEXT NOT NULL UNIQUE,
  workshop_id INTEGER NOT NULL,
  student_name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (workshop_id) REFERENCES workshops(id) ON DELETE RESTRICT
);

INSERT OR IGNORE INTO users (id, username, password, full_name, role) VALUES
  (1, 'maya', '1234', 'Maya', 'student'),
  (2, 'sam', '1234', 'Sam', 'student'),
  (3, 'student', 'pass123', 'Campus Student', 'student'),
  (4, 'admin', 'admin123', 'Media Lab Admin', 'admin');

INSERT OR IGNORE INTO workshops (id, title, room, capacity) VALUES
  (1, 'Podcast Recording', 'Studio A', 2),
  (2, 'Portrait Photography', 'Lab 2', 1),
  (3, 'Digital Illustration', 'Lab 4', 0);
