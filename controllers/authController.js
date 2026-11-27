const authModel = require('../models/authModel');

// POST /api/login (no extra middlewares; checks body against users table)
function login(req, res) {
  const { username, password } = req.body || {};

  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({
      success: false,
      error: 'Username and password are required'
    });
  }

  const cleanUsername = username.trim();
  if (!cleanUsername || !password) {
    return res.status(400).json({
      success: false,
      error: 'Username and password cannot be blank'
    });
  }

  try {
    const user = authModel.verifyCredentials(cleanUsername, password);
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid username or password'
      });
    }

    return res.status(200).json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        fullName: user.full_name,
        role: user.role
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({
      success: false,
      error: 'Server error while checking login'
    });
  }
}

module.exports = {
  login
};
