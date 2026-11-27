const loginForm = document.getElementById('login-form');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const loginBtn = document.getElementById('login-btn');
const loginError = document.getElementById('login-error');

function showLoginError(message) {
  loginError.textContent = message;
  loginError.hidden = false;
}

function clearLoginError() {
  loginError.textContent = '';
  loginError.hidden = true;
}

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearLoginError();

  const username = usernameInput.value;
  const password = passwordInput.value;

  loginBtn.disabled = true;
  loginBtn.textContent = 'Signing in...';

  try {
    const response = await fetch('/api/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ username, password })
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      showLoginError(data.error || 'Invalid username or password.');
      return;
    }

    sessionStorage.setItem('loggedInUser', JSON.stringify(data.user));

    // Redirect based on user role: admin -> admin.html, student -> workshops.html
    if (data.user && data.user.role === 'admin') {
      window.location.href = '/admin.html';
    } else {
      window.location.href = '/workshops.html';
    }
  } catch (err) {
    showLoginError('Could not reach the server. Please try again.');
  } finally {
    loginBtn.disabled = false;
    loginBtn.textContent = 'Login';
  }
});
