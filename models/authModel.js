const db = require('../db');

// Check username and password against the users table in SQLite
function verifyCredentials(username, password) {
  const user = db
    .prepare('SELECT id, username, full_name, role FROM users WHERE username = ? AND password = ?')
    .get(username, password);

  return user || null;
}

module.exports = {
  verifyCredentials
};
