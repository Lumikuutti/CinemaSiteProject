const rows = document.getElementById('movie-rows');
const message = document.getElementById('message');

// Dialogit ja napit
const loginDialog = document.getElementById('login');
const registerDialog = document.getElementById('register');

const loginOpenBtn = document.getElementById('login-open-btn');
const registerOpenBtn = document.getElementById('register-open-btn');
const closeLoginBtn = document.getElementById('close-login');
const closeRegisterBtn = document.getElementById('close-register');
const logoutBtn = document.getElementById('logout-btn');

const navUsername = document.getElementById('nav-username');
const profileLink = document.getElementById('profile-link');

const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const loginMessage = document.getElementById('login-message');
const registerMessage = document.getElementById('register-message');

// --- Elokuvien haku (alkuperäinen koodi) ---

function cell(text) {
  const td = document.createElement('td');
  td.textContent = text ?? '';
  return td;
}

function renderRow(m) {
  const tr = document.createElement('tr');

  const posterTd = document.createElement('td');
  const img = document.createElement('img');
  img.src = m.movie_poster;
  img.alt = m.movie_name;
  img.width = 40;
  posterTd.appendChild(img);

  tr.append(
    posterTd,
    cell(m.movie_name),
    cell(m.movie_length + ' min'),
    cell(m.movie_age_rating),
    cell(m.movie_director),
    cell(m.movie_genres)
  );
  return tr;
}

async function loadMovies() {
  try {
    const res = await fetch('/api/movies');
    if (!res.ok) throw new Error();
    const movies = await res.json();
    rows.replaceChildren(...movies.map(renderRow));
    message.textContent = movies.length ? '' : 'No movies yet.';
  } catch {
    message.textContent = 'Could not load movies.';
  }
}

// --- Kirjautuminen ja rekisteröityminen ---

function updateAuthUI() {
  const saved = localStorage.getItem('user');
  const user = saved ? JSON.parse(saved) : null;

  if (user) {
    loginOpenBtn.hidden = true;
    registerOpenBtn.hidden = true;
    profileLink.hidden = false;
    logoutBtn.hidden = false;
    navUsername.hidden = false;
    navUsername.textContent = `Logged in as ${user.username}`;
  } else {
    loginOpenBtn.hidden = false;
    registerOpenBtn.hidden = false;
    profileLink.hidden = true;
    logoutBtn.hidden = true;
    navUsername.hidden = true;
    navUsername.textContent = '';
  }
}

// Dialogien avaus ja sulkeminen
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

// Taustan klikkaus sulkee dialogin
[loginDialog, registerDialog].forEach((dialog) => {
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });
});

// Kirjautumislomake
loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  loginMessage.textContent = 'Logging in...';

  const username = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value;

  try {
    const res = await fetch('/api/users/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      loginMessage.textContent = data.error || 'Login failed.';
      return;
    }

    localStorage.setItem('user', JSON.stringify(data));
    loginForm.reset();
    loginMessage.textContent = '';
    updateAuthUI();
    loginDialog.close();
  } catch {
    loginMessage.textContent = 'Network error. Please try again.';
  }
});

// Rekisteröitymislomake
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
    const res = await fetch('/api/users', {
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
      registerMessage.textContent = data.error || 'Registration failed.';
      return;
    }

    // Kirjataan uusi käyttäjä suoraan sisään (tai voit avata loginDialogin)
    localStorage.setItem('user', JSON.stringify(data));
    registerForm.reset();
    registerMessage.textContent = '';
    updateAuthUI();
    registerDialog.close();
  } catch {
    registerMessage.textContent = 'Network error. Please try again.';
  }
});

// Uloskirjautuminen
logoutBtn.addEventListener('click', () => {
  localStorage.removeItem('user');
  updateAuthUI();
});

// Alustus sivun latautuessa
updateAuthUI();
loadMovies();