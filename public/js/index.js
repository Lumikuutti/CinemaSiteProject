const list = document.getElementById('movie-list');
const message = document.getElementById('message');

// Movie dialog
const movieDialog = document.getElementById('movie-dialog');
const dialogTitle = document.getElementById('dialog-title');
const dialogPoster = document.getElementById('dialog-poster');
const dialogInfo = document.getElementById('dialog-info');
const dialogDesc = document.getElementById('dialog-desc');
const dialogClose = document.getElementById('dialog-close');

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

// --- Elokuvien haku ---

function renderCard(m) {
  const card = document.createElement('button');
  card.type = 'button';

  const img = document.createElement('img');
  img.src = m.movie_poster;
  img.alt = '';
  img.width = 150;

  const name = document.createElement('span');
  name.textContent = m.movie_name;

  card.append(img, document.createElement('br'), name);
  card.addEventListener('click', () => openDialog(m));
  return card;
}

function addInfo(label, value) {
  const dt = document.createElement('dt');
  dt.textContent = label;
  const dd = document.createElement('dd');
  dd.textContent = value;
  dialogInfo.append(dt, dd);
}

function openDialog(m) {
  dialogTitle.textContent = m.movie_name;
  dialogPoster.src = m.movie_poster;
  dialogPoster.alt = 'Poster of ' + m.movie_name;

  dialogInfo.replaceChildren();
  addInfo('Director', m.movie_director);
  addInfo('Genres', m.movie_genres);
  addInfo('Length', m.movie_length + ' min');
  addInfo('Age rating', m.movie_age_rating != null ? m.movie_age_rating + '+' : 'Not rated');

  dialogDesc.textContent = m.movie_desc || 'No description available.';

  movieDialog.showModal();
}

dialogClose.addEventListener('click', () => movieDialog.close());

async function loadMovies() {
  try {
    const res = await fetch('/api/movies');
    if (!res.ok) throw new Error();
    const movies = await res.json();
    list.replaceChildren(...movies.map(renderCard));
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