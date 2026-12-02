const message = document.getElementById('message');
const profile = document.getElementById('profile');
const rows = document.getElementById('order-rows');
const ordersEmpty = document.getElementById('orders-empty');

const profileAvatar = document.getElementById('profile-avatar');
const noAvatar = document.getElementById('no-avatar');
const profileUsername = document.getElementById('profile-username');
const profileEmail = document.getElementById('profile-email');

const profileForm = document.getElementById('profile-form');
const editUsername = document.getElementById('edit-username');
const editEmail = document.getElementById('edit-email');
const editPassword = document.getElementById('edit-password');
const editPasswordConfirm = document.getElementById('edit-password-confirm');
const avatarInput = document.getElementById('avatar-input');
const avatarBtn = document.getElementById('avatar-btn');
const avatarName = document.getElementById('avatar-name');
const editMessage = document.getElementById('edit-message');

function show(text) {
  message.textContent = text;
}

function cell(text) {
  const td = document.createElement('td');
  td.textContent = text ?? '';
  return td;
}

function renderAvatar(avatarPath) {
  if (avatarPath) {
    profileAvatar.src = avatarPath;
    profileAvatar.hidden = false;
    noAvatar.hidden = true;
  } else {
    profileAvatar.removeAttribute('src');
    profileAvatar.hidden = true;
    noAvatar.hidden = false;
  }
}

function fillProfileData(user) {
  profileUsername.textContent = user.username;
  profileEmail.textContent = user.email;
  editUsername.value = user.username;
  editEmail.value = user.email;
  renderAvatar(user.user_avatar);
}

function renderOrder(o) {
  const tr = document.createElement('tr');
  tr.append(
    cell(o.order_id),
    cell(o.movie_name),
    cell(new Date(o.showing_date).toLocaleString('fi-FI')),
    cell(`${o.venue_name}, ${o.city} (${o.screen_name})`),
    cell(`${Number(o.movie_ticket_price).toFixed(2)} €`),
    cell(new Date(o.created_at).toLocaleDateString('fi-FI'))
  );
  return tr;
}

avatarBtn.addEventListener('click', () => avatarInput.click());

avatarInput.addEventListener('change', () => {
  const file = avatarInput.files[0];
  avatarName.textContent = file ? file.name : 'No file chosen';
  if (file) {
    profileAvatar.src = URL.createObjectURL(file);
    profileAvatar.hidden = false;
    noAvatar.hidden = true;
  }
});

async function loadProfile() {
  const user = getLoggedInUser();
  if (!user || !user.token) {
    profile.hidden = true;
    show('Please log in to see your profile and orders.');
    return;
  }

  show('');
  fillProfileData(user);
  profile.hidden = false;

  try {
    const userRes = await fetch(`/api/users/${user.user_id}`, {
      headers: authHeaders(),
    });

    if (userRes.status === 401) {
      profile.hidden = true;
      show('Your login has expired. Please log in again.');
      return;
    }

    if (userRes.ok) {
      const freshUser = await userRes.json();
      const merged = { ...user, ...freshUser };
      localStorage.setItem('user', JSON.stringify(merged));
      fillProfileData(merged);
      updateAuthUI();
    }

    const ordersRes = await fetch(`/api/orders/user/${user.user_id}`, {
      headers: authHeaders(),
    });
    if (!ordersRes.ok) throw new Error();
    const orders = await ordersRes.json();

    rows.replaceChildren(...orders.map(renderOrder));
    ordersEmpty.hidden = orders.length > 0;
  } catch {
    show('Could not load your profile data. Check that the server is running.');
  }
}

profileForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  editMessage.textContent = '';

  const user = getLoggedInUser();
  if (!user || !user.token) {
    editMessage.textContent = 'Please log in first.';
    return;
  }

  const username = editUsername.value.trim();
  const email = editEmail.value.trim();
  const password = editPassword.value;
  const confirmPassword = editPasswordConfirm.value;

  if (!username || !email) {
    editMessage.textContent = 'Username and email are required.';
    return;
  }

  if (username.length < 3 || username.length > 50) {
    editMessage.textContent = 'Username must be 3–50 characters long.';
    return;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.(fi|com)$/i;
  if (!emailRegex.test(email)) {
    editMessage.textContent = 'Email must contain @ and end with .fi or .com.';
    return;
  }

  if (password || confirmPassword) {
    const hasNumber = /\d/.test(password);
    const hasSpecialChar = /[^A-Za-z0-9]/.test(password);

    if (password.length < 8 || !hasNumber || !hasSpecialChar) {
      editMessage.textContent =
        'Password must be at least 8 characters and include a number and a special character.';
      return;
    }

    if (password !== confirmPassword) {
      editMessage.textContent = 'Passwords do not match.';
      return;
    }
  }

  const formData = new FormData();
  formData.append('username', username);
  formData.append('email', email);
  if (password) {
    formData.append('password', password);
  }
  if (avatarInput.files[0]) {
    formData.append('user_avatar', avatarInput.files[0]);
  }

  editMessage.textContent = 'Saving changes...';

  try {
    const res = await fetch(`/api/users/${user.user_id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: formData,
    });

    const data = await res.json();

    if (!res.ok) {
      editMessage.textContent = data.error || 'Could not update profile.';
      return;
    }

    const updatedLocalUser = { ...user, ...data };
    localStorage.setItem('user', JSON.stringify(updatedLocalUser));

    editPassword.value = '';
    editPasswordConfirm.value = '';
    avatarInput.value = '';
    avatarName.textContent = 'No file chosen';

    fillProfileData(updatedLocalUser);
    updateAuthUI();
    editMessage.textContent = 'Profile updated.';
  } catch {
    editMessage.textContent = 'Network error. Please try again.';
  }
});

window.addEventListener('auth-changed', loadProfile);

loadProfile();