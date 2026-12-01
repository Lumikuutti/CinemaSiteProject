const API = '/api/users';
const rows = document.getElementById('user-rows');
const form = document.getElementById('add-form');
const message = document.getElementById('message');
const formTitle = document.getElementById('form-title');
const submitBtn = document.getElementById('submit-btn');
const cancelBtn = document.getElementById('cancel-btn');
const passwordInput = document.getElementById('form-password');
const passwordHint = document.getElementById('password-hint');

// Kirjautumis- ja rekisteröitymisdialogien elementit
const loginDialog = document.getElementById('login');
const registerDialog = document.getElementById('register');
const loginOpenBtn = document.getElementById('login-open-btn');
const registerOpenBtn = document.getElementById('register-open-btn');
const closeLoginBtn = document.getElementById('close-login');
const closeRegisterBtn = document.getElementById('close-register');
const logoutBtn = document.getElementById('logout-btn');
const navUsername = document.getElementById('nav-username');

const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const loginMessage = document.getElementById('login-message');
const registerMessage = document.getElementById('register-message');

let editingId = null;

function show(text) {
  message.textContent = text;
}

function cell(text) {
  const td = document.createElement('td');
  td.textContent = text ?? '';
  return td;
}

function getLoggedInUser() {
  const saved = localStorage.getItem('user');
  return saved ? JSON.parse(saved) : null;
}

// fetch() that adds the login token (the server requires "Authorization: Bearer <token>")
function authFetch(url, options = {}) {
  const user = getLoggedInUser();
  const headers = { ...(options.headers || {}) };
  if (user && user.token) headers.Authorization = `Bearer ${user.token}`;
  return fetch(url, { ...options, headers });
}

// --- Käyttäjätaulukko ja CRUD-toiminnot ---

function renderRow(u) {
  const tr = document.createElement('tr');
  const actionTd = document.createElement('td');

  const edit = document.createElement('button');
  edit.type = 'button';
  edit.textContent = 'Edit';
  edit.addEventListener('click', () => startEdit(u));

  const del = document.createElement('button');
  del.type = 'button';
  del.textContent = 'Delete';
  del.addEventListener('click', () => deleteUser(u));

  actionTd.append(edit, ' ', del);

  const createdDate = u.created_at
    ? new Date(u.created_at).toLocaleDateString('fi-FI')
    : '';

  tr.append(
    cell(u.user_id),
    cell(u.username),
    cell(u.email),
    cell(u.user_role),
    cell(createdDate),
    actionTd
  );
  return tr;
}

async function loadUsers() {
  try {
    const res = await authFetch(API);
    if (res.status === 401 || res.status === 403) {
      rows.replaceChildren();
      show('Admins only. Log in with an admin account to manage users.');
      return;
    }
    if (!res.ok) throw new Error();
    const users = await res.json();
    rows.replaceChildren(...users.map(renderRow));
    show(users.length === 0 ? 'No users yet. Add the first one below.' : '');
  } catch {
    show('Could not load users. Check that the server is running.');
  }
}

async function deleteUser(u) {
  if (!confirm(`Delete user "${u.username}"?`)) return;

  const res = await authFetch(`${API}/${u.user_id}`, { method: 'DELETE' });
  if (res.ok) {
    if (editingId === u.user_id) resetForm();

    // Jos poistettu tili oli se tili, jolla on sillä hetkellä kirjauduttu sisään, kirjataan ulos
    const current = getLoggedInUser();
    if (current && current.user_id === u.user_id) {
      localStorage.removeItem('user');
      updateAuthUI();
    }

    show(`Deleted "${u.username}".`);
    loadUsers();
  } else {
    const err = await res.json().catch(() => ({}));
    show(err.error || 'Could not delete the user.');
  }
}

function startEdit(u) {
  editingId = u.user_id;
  form.elements['username'].value = u.username ?? '';
  form.elements['email'].value = u.email ?? '';
  form.elements['user_role'].value = u.user_role ?? 'user';
  form.elements['password'].value = '';

  // Salasana ei ole pakollinen muokatessa
  passwordInput.required = false;
  passwordHint.hidden = false;

  formTitle.textContent = `Edit user: ${u.username}`;
  submitBtn.textContent = 'Save changes';
  cancelBtn.hidden = false;
  show('');
  form.scrollIntoView({ behavior: 'smooth' });
}

function resetForm() {
  editingId = null;
  form.reset();
  passwordInput.required = true;
  passwordHint.hidden = true;
  formTitle.textContent = 'Add a user';
  submitBtn.textContent = 'Add user';
  cancelBtn.hidden = true;
}

cancelBtn.addEventListener('click', () => {
  resetForm();
  show('');
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  const editing = editingId !== null;

  if (editing && data.password === '') {
    delete data.password;
  }

  const res = await authFetch(editing ? `${API}/${editingId}` : API, {
    method: editing ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });

  if (res.ok) {
    const savedUser = await res.json();

    // Päivitetään myös localStorage, jos muokattiin kirjautunutta käyttäjää.
    // Säilytetään token, koska palvelin ei palauta sitä muokkauksen yhteydessä.
    const current = getLoggedInUser();
    if (editing && current && current.user_id === savedUser.user_id) {
      localStorage.setItem('user', JSON.stringify({ ...current, ...savedUser }));
      updateAuthUI();
    }

    resetForm();
    show(editing ? 'User updated.' : 'User added.');
    loadUsers();
  } else {
    const err = await res.json().catch(() => ({}));
    show(err.error || (editing ? 'Could not update the user.' : 'Could not add the user.'));
  }
});

// Kirjautuminen ja rekisteröityminen 

function updateAuthUI() {
  const user = getLoggedInUser();

  if (user) {
    loginOpenBtn.hidden = true;
    registerOpenBtn.hidden = true;
    logoutBtn.hidden = false;
    navUsername.hidden = false;
    navUsername.textContent = `Logged in as ${user.username} (${user.user_role})`;
  } else {
    loginOpenBtn.hidden = false;
    registerOpenBtn.hidden = false;
    logoutBtn.hidden = true;
    navUsername.hidden = true;
    navUsername.textContent = '';
  }
}

loginOpenBtn.addEventListener('click', () => {
  loginMessage.textContent = '';
  loginDialog.showModal();
});

registerOpenBtn.addEventListener('click', () => {
  registerMessage.textContent = '';
  registerDialog.showModal();
});

closeLoginBtn.addEventListener('click', () => loginDialog.close());
closeRegisterBtn.addEventListener('click', () => registerDialog.close());

[loginDialog, registerDialog].forEach((dialog) => {
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });
});

// Kirjautuu palvelimelle ja tallentaa käyttäjän + tokenin. Palauttaa virheviestin tai null.
async function loginRequest(username, password) {
  const res = await fetch(`${API}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return data.error || 'Login failed.';

  localStorage.setItem('user', JSON.stringify(data));
  return null;
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  loginMessage.textContent = 'Logging in...';

  const username = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value;

  try {
    const error = await loginRequest(username, password);
    if (error) {
      loginMessage.textContent = error;
      return;
    }

    loginForm.reset();
    loginMessage.textContent = '';
    updateAuthUI();
    loginDialog.close();
    loadUsers();
  } catch {
    loginMessage.textContent = 'Network error. Please try again.';
  }
});

registerForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const username = document.getElementById('register-username').value.trim();
  const email = document.getElementById('register-email').value.trim();
  const password = document.getElementById('register-password').value;
  const confirmPassword = document.getElementById('register-password-confirm').value;

  if (password !== confirmPassword) {
    registerMessage.textContent = 'Passwords do not match.';
    return;
  }

  registerMessage.textContent = 'Creating account...';

  try {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username,
        email,
        password,
        user_role: 'user',
      }),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      registerMessage.textContent = data.error || 'Registration failed.';
      return;
    }

    // Rekisteröinti ei palauta tokenia, joten kirjaudutaan heti sisään samoilla tunnuksilla
    const loginError = await loginRequest(username, password);
    if (loginError) {
      registerMessage.textContent = `Account created, but automatic login failed: ${loginError}`;
      return;
    }

    registerForm.reset();
    registerMessage.textContent = '';
    updateAuthUI();
    registerDialog.close();
    loadUsers();
  } catch {
    registerMessage.textContent = 'Network error. Please try again.';
  }
});

logoutBtn.addEventListener('click', () => {
  localStorage.removeItem('user');
  updateAuthUI();
  loadUsers();
});

updateAuthUI();
loadUsers();