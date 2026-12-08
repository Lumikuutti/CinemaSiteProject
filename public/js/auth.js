const AUTH_API = '/api/users';

const loginDialog = document.getElementById('login');
const registerDialog = document.getElementById('register');

const loginOpenBtn = document.getElementById('login-open-btn');
const registerOpenBtn = document.getElementById('register-open-btn');
const closeLoginBtn = document.getElementById('close-login');
const closeRegisterBtn = document.getElementById('close-register');
const logoutBtn = document.getElementById('logout-btn');

const nav = document.getElementById('nav');
const navUsername = document.getElementById('nav-username');
const profileLinks = document.querySelectorAll('#profile-link, .profile-link');

const adminGuard = document.getElementById('admin-guard');
const mainContent = document.querySelector('.main');

const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const loginMessage = document.getElementById('login-message');
const registerMessage = document.getElementById('register-message');

const dropdown = document.getElementsByClassName('dropdown');
// const dropContent = document.getElementsByClassName('dropdown-content')

if(dropdown) {
  Array.from(dropdown).forEach(drop => {
    const dropBtn = drop.querySelector('.dropbtn');
    const dropContent = drop.querySelector('.dropdown-content')

    if (dropBtn && dropContent) {
      dropBtn.addEventListener('click', (evt) => {
      evt.preventDefault();
      evt.stopPropagation();
      dropContent.classList.toggle('open');
      })

      document.addEventListener('click', () => {
      dropContent.classList.remove('open');
      })
    } 
  });
}

function tr(key, fallback) {
  return window.i18n ? window.i18n.t(key, fallback) : fallback;
}

function getLoggedInUser() {
  const saved = localStorage.getItem('user');
  if (!saved) return null;
  try {
    return JSON.parse(saved);
  } catch {
    localStorage.removeItem('user');
    return null;
  }
}

function getAuthToken() {
  const user = getLoggedInUser();
  return user?.token || null;
}

function authHeaders(extra = {}) {
  const token = getAuthToken();
  return token ? { ...extra, Authorization: `Bearer ${token}` } : { ...extra };
}

function isAdmin() {
  const user = getLoggedInUser();
  return Boolean(user && user.user_role === 'admin' && user.token);
}

function isAdminPageCheck() {
  return (
    window.location.pathname.includes('-admin') ||
    window.location.pathname.includes('admin-tools')
  );
}

function renderAdminMenu() {
  if (!nav) return;

  const existing = document.getElementById('admin-tools-btn');

  if (!isAdmin() || isAdminPageCheck()) {
    if (existing) existing.remove();
    return;
  }

  if (existing) {
    existing.textContent = tr('nav.adminTools', 'Admin Tools');
    return;
  }

  const link = document.createElement('a');
  link.id = 'admin-tools-btn';
  link.href = 'admin-tools.html';
  link.textContent = tr('nav.adminTools', 'Admin Tools');

  if (navUsername && navUsername.parentNode) {
    navUsername.parentNode.insertBefore(link, navUsername);
  } else if (loginOpenBtn && loginOpenBtn.parentNode) {
    loginOpenBtn.parentNode.insertBefore(link, loginOpenBtn);
  } else {
    const linksContainer = nav.querySelector('.links') || nav;
    linksContainer.appendChild(link);
  }
}

function renderNavUser(user, isAdminPage) {
  if (!navUsername) return;

  navUsername.replaceChildren();
  navUsername.hidden = false;

  if (user.user_avatar) {
    const avatar = document.createElement('img');
    avatar.src = user.user_avatar;
    avatar.alt = `${user.username} avatar`;
    avatar.className = 'nav-avatar';
    navUsername.appendChild(avatar);
  }

  const nameSpan = document.createElement('span');
  nameSpan.textContent = isAdminPage
    ? `${user.username} (${user.user_role})`
    : user.username;
  navUsername.appendChild(nameSpan);
}

function updateAuthUI() {
  const user = getLoggedInUser();
  const isAdminPage = isAdminPageCheck();

  if (user) {
    if (loginOpenBtn) loginOpenBtn.hidden = true;
    if (registerOpenBtn) registerOpenBtn.hidden = true;
    profileLinks.forEach((link) => {
      link.hidden = false;
    });
    if (logoutBtn) logoutBtn.hidden = false;
    renderNavUser(user, isAdminPage);
  } else {
    if (loginOpenBtn) loginOpenBtn.hidden = false;
    if (registerOpenBtn) registerOpenBtn.hidden = false;
    profileLinks.forEach((link) => {
      link.hidden = true;
    });
    if (logoutBtn) logoutBtn.hidden = true;
    if (navUsername) {
      navUsername.hidden = true;
      navUsername.replaceChildren();
    }
  }

  renderAdminMenu();

  if (isAdminPage) {
    const allowed = isAdmin();
    if (mainContent) mainContent.hidden = !allowed;
    if (adminGuard) adminGuard.hidden = allowed;
  }
}

if (loginOpenBtn && loginDialog) {
  loginOpenBtn.addEventListener('click', () => {
    if (loginMessage) loginMessage.textContent = '';
    loginDialog.showModal();
  });
}

if (registerOpenBtn && registerDialog) {
  registerOpenBtn.addEventListener('click', () => {
    if (registerMessage) registerMessage.textContent = '';
    registerDialog.showModal();
  });
}

if (closeLoginBtn && loginDialog) {
  closeLoginBtn.addEventListener('click', () => loginDialog.close());
}

if (closeRegisterBtn && registerDialog) {
  closeRegisterBtn.addEventListener('click', () => registerDialog.close());
}

[loginDialog, registerDialog].forEach((dialog) => {
  if (!dialog) return;
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });
});

if (loginForm) {
  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    loginMessage.textContent = tr('auth.loggingIn', 'Logging in...');

    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;

    try {
      const res = await fetch(`${AUTH_API}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        loginMessage.textContent = data.error || tr('auth.loginFailed', 'Login failed.');
        return;
      }

      if (isAdminPageCheck() && data.user_role !== 'admin') {
        loginMessage.textContent = tr('auth.adminRequired', 'Admin privileges required.');
        return;
      }

      localStorage.setItem('user', JSON.stringify(data));
      loginForm.reset();
      loginMessage.textContent = '';
      updateAuthUI();
      loginDialog.close();
      window.dispatchEvent(new Event('auth-changed'));
    } catch {
      loginMessage.textContent = tr('auth.networkError', 'Network error. Please try again.');
    }
  });
}

if (registerForm) {
  registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const username = document.getElementById('register-username').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const password = document.getElementById('register-password').value;
    const confirmPassword = document.getElementById('register-password-confirm').value;

    if (!username || !email || !password || !confirmPassword) {
      registerMessage.textContent = tr('auth.fillRequired', 'Please fill in all required fields.');
      return;
    }

    if (username.length < 3 || username.length > 50) {
      registerMessage.textContent = tr('auth.usernameLength', 'Username must be 3–50 characters long.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.(fi|com)$/i;
    if (!emailRegex.test(email)) {
      registerMessage.textContent = tr('auth.emailFormat', 'Email must contain @ and end with .fi or .com.');
      return;
    }

    const hasNumber = /\d/.test(password);
    const hasSpecialChar = /[^A-Za-z0-9]/.test(password);

    if (password.length < 8 || !hasNumber || !hasSpecialChar) {
      registerMessage.textContent = tr(
        'auth.passwordFormat',
        'Password must be at least 8 characters and include a number and a special character.'
      );
      return;
    }

    if (password !== confirmPassword) {
      registerMessage.textContent = tr('auth.passwordMismatch', 'Passwords do not match.');
      return;
    }

    registerMessage.textContent = tr('auth.creatingAccount', 'Creating account...');

    try {
      const res = await fetch(AUTH_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          email,
          password,
          user_role: 'user',
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        registerMessage.textContent = data.error || tr('auth.registerFailed', 'Registration failed.');
        return;
      }

      localStorage.setItem('user', JSON.stringify(data));
      registerForm.reset();
      registerMessage.textContent = '';
      updateAuthUI();
      registerDialog.close();
      window.dispatchEvent(new Event('auth-changed'));
    } catch {
      registerMessage.textContent = tr('auth.networkError', 'Network error. Please try again.');
    }
  });
}

if (logoutBtn) {
  logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('user');
    updateAuthUI();
    window.dispatchEvent(new Event('auth-changed'));
  });
}

window.addEventListener('language-changed', updateAuthUI);

updateAuthUI();