// Profile display, edit form, and account deletion DOM elements
const message = document.getElementById('message');
const profile = document.getElementById('profile');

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

const deleteAccountBtn = document.getElementById('delete-account-btn');
const deleteMessage = document.getElementById('delete-message');

// Helper for i18n translations with a fallback string
function tr(key, fallback) {
  return window.i18n ? window.i18n.t(key, fallback) : fallback;
}

// Display top-level page status or login prompt
function show(text) {
  message.textContent = text;
}

// Toggle between the user's avatar image and the placeholder icon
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

// Populate both the summary card and the edit form inputs with user data
function fillProfileData(user) {
  profileUsername.textContent = user.username;
  profileEmail.textContent = user.email;
  editUsername.value = user.username;
  editEmail.value = user.email;
  renderAvatar(user.user_avatar);
}

// Trigger hidden file input when custom avatar button is clicked
avatarBtn.addEventListener('click', () => avatarInput.click());

// Show filename and local preview immediately when an avatar file is selected
avatarInput.addEventListener('change', () => {
  const file = avatarInput.files[0];
  avatarName.textContent = file ? file.name : tr('common.noFileChosen', 'No file chosen');
  if (file) {
    profileAvatar.src = URL.createObjectURL(file);
    profileAvatar.hidden = false;
    noAvatar.hidden = true;
  }
});

// Load cached profile immediately, then sync latest user details from the API
async function loadProfile() {
  const user = getLoggedInUser();
  if (!user || !user.token) {
    profile.hidden = true;
    show(tr('profile.loginRequired', 'Please log in to see your profile and orders.'));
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
      show(tr('orders.loginExpired', 'Your login has expired. Please log in again.'));
      return;
    }

    if (!userRes.ok) throw new Error();

    // Merge fresh server fields while preserving the stored JWT token
    const freshUser = await userRes.json();
    const merged = { ...user, ...freshUser };
    localStorage.setItem('user', JSON.stringify(merged));
    fillProfileData(merged);
    updateAuthUI();
  } catch {
    show(tr('profile.loadError', 'Could not load your profile data. Check that the server is running.'));
  }
}

// Validate inputs and submit profile updates (including optional password/avatar) via FormData
profileForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  editMessage.textContent = '';

  const user = getLoggedInUser();
  if (!user || !user.token) {
    editMessage.textContent = tr('profile.loginFirst', 'Please log in first.');
    return;
  }

  const username = editUsername.value.trim();
  const email = editEmail.value.trim();
  const password = editPassword.value;
  const confirmPassword = editPasswordConfirm.value;

  if (!username || !email) {
    editMessage.textContent = tr('profile.usernameEmailReq', 'Username and email are required.');
    return;
  }

  if (username.length < 3 || username.length > 50) {
    editMessage.textContent = tr('auth.usernameLength', 'Username must be 3–50 characters long.');
    return;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.(fi|com)$/i;
  if (!emailRegex.test(email)) {
    editMessage.textContent = tr('auth.emailFormat', 'Email must contain @ and end with .fi or .com.');
    return;
  }

  // Validate new password only if the user entered one
  if (password || confirmPassword) {
    const hasNumber = /\d/.test(password);
    const hasSpecialChar = /[^A-Za-z0-9]/.test(password);

    if (password.length < 8 || !hasNumber || !hasSpecialChar) {
      editMessage.textContent = tr(
        'auth.passwordFormat',
        'Password must be at least 8 characters and include a number and a special character.'
      );
      return;
    }

    if (password !== confirmPassword) {
      editMessage.textContent = tr('auth.passwordMismatch', 'Passwords do not match.');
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

  editMessage.textContent = tr('profile.saving', 'Saving changes...');

  try {
    const res = await fetch(`/api/users/${user.user_id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: formData,
    });

    const data = await res.json();

    if (!res.ok) {
      editMessage.textContent = data.error || tr('profile.updateError', 'Could not update profile.');
      return;
    }

    // Persist updated user fields and refresh navbar
    const updatedLocalUser = { ...user, ...data };
    localStorage.setItem('user', JSON.stringify(updatedLocalUser));

    editPassword.value = '';
    editPasswordConfirm.value = '';
    avatarInput.value = '';
    avatarName.textContent = tr('common.noFileChosen', 'No file chosen');

    fillProfileData(updatedLocalUser);
    updateAuthUI();
    editMessage.textContent = tr('profile.updated', 'Profile updated.');
  } catch {
    editMessage.textContent = tr('auth.networkError', 'Network error. Please try again.');
  }
});

// Permanently delete the user's account after confirmation and redirect to home
if (deleteAccountBtn) {
  deleteAccountBtn.addEventListener('click', async () => {
    const user = getLoggedInUser();
    if (!user || !user.token) {
      deleteMessage.textContent = tr('profile.loginFirst', 'Please log in first.');
      return;
    }

    if (
      !confirm(
        tr(
          'profile.confirmDelete',
          'Are you sure you want to permanently delete your account? All your orders will be cancelled.'
        )
      )
    ) {
      return;
    }

    deleteAccountBtn.disabled = true;
    deleteMessage.textContent = tr('profile.deleting', 'Deleting account...');

    try {
      const res = await fetch(`/api/users/${user.user_id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });

      if (res.ok) {
        localStorage.removeItem('user');
        updateAuthUI();
        window.location.href = 'index.html';
        return;
      }

      if (res.status === 401) {
        deleteMessage.textContent = tr('orders.loginExpired', 'Your login has expired. Please log in again.');
      } else {
        const err = await res.json().catch(() => ({}));
        deleteMessage.textContent = err.error || tr('profile.deleteError', 'Could not delete account.');
      }
    } catch {
      deleteMessage.textContent = tr('auth.networkError', 'Network error. Please try again.');
    }

    deleteAccountBtn.disabled = false;
  });
}

// Re-sync profile view on auth or language changes
window.addEventListener('auth-changed', loadProfile);
window.addEventListener('language-changed', loadProfile);

// Initial load
loadProfile();