const API = '/api/users';
const rows = document.getElementById('user-rows');
const form = document.getElementById('add-form');
const message = document.getElementById('message');
const formTitle = document.getElementById('form-title');
const submitBtn = document.getElementById('submit-btn');
const cancelBtn = document.getElementById('cancel-btn');
const passwordInput = document.getElementById('form-password');
const passwordHint = document.getElementById('password-hint');

let editingId = null;

function tr(key, fallback) {
  return window.i18n ? window.i18n.t(key, fallback) : fallback;
}

function show(text) {
  message.textContent = text;
}

function cell(text) {
  const td = document.createElement('td');
  td.textContent = text ?? '';
  return td;
}

function renderRow(u) {
  const trEl = document.createElement('tr');
  const actionTd = document.createElement('td');

  const edit = document.createElement('button');
  edit.type = 'button';
  edit.textContent = tr('common.edit', 'Edit');
  edit.addEventListener('click', () => startEdit(u));

  const del = document.createElement('button');
  del.type = 'button';
  del.textContent = tr('common.delete', 'Delete');
  del.addEventListener('click', () => deleteUser(u));

  actionTd.append(edit, ' ', del);

  const createdDate = u.created_at
    ? new Date(u.created_at).toLocaleDateString('fi-FI')
    : '';

  trEl.append(
    cell(u.user_id),
    cell(u.username),
    cell(u.email),
    cell(u.user_role),
    cell(createdDate),
    actionTd
  );
  return trEl;
}

async function loadUsers() {
  if (!isAdmin()) {
    rows.replaceChildren();
    return;
  }

  try {
    const res = await fetch(API, { headers: authHeaders() });
    if (!res.ok) throw new Error();
    const users = await res.json();
    rows.replaceChildren(...users.map(renderRow));
    if (users.length === 0) show(tr('adminUsers.empty', 'No users yet. Add the first one below.'));
  } catch {
    show(tr('adminUsers.loadError', 'Could not load users.'));
  }
}

async function deleteUser(u) {
  if (!confirm(`${tr('adminUsers.confirmDelete', 'Delete user')} "${u.username}"?`)) return;

  const res = await fetch(`${API}/${u.user_id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  if (res.ok) {
    if (editingId === u.user_id) resetForm();

    const current = getLoggedInUser();
    if (current && current.user_id === u.user_id) {
      localStorage.removeItem('user');
      updateAuthUI();
    }

    show(`${tr('adminUsers.deleted', 'Deleted')} "${u.username}".`);
    loadUsers();
  } else {
    const err = await res.json().catch(() => ({}));
    show(err.error || tr('adminUsers.deleteError', 'Could not delete the user.'));
  }
}

function startEdit(u) {
  editingId = u.user_id;
  form.elements['username'].value = u.username ?? '';
  form.elements['email'].value = u.email ?? '';
  form.elements['user_role'].value = u.user_role ?? 'user';
  form.elements['password'].value = '';

  passwordInput.required = false;
  passwordHint.hidden = false;

  formTitle.textContent = `${tr('adminUsers.editTitle', 'Edit user')}: ${u.username}`;
  submitBtn.textContent = tr('common.saveChanges', 'Save changes');
  cancelBtn.hidden = false;
  show('');
  form.scrollIntoView({ behavior: 'smooth' });
}

function resetForm() {
  editingId = null;
  form.reset();
  passwordInput.required = true;
  passwordHint.hidden = true;
  formTitle.textContent = tr('adminUsers.addTitle', 'Add a user');
  submitBtn.textContent = tr('adminUsers.addBtn', 'Add user');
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

  const res = await fetch(editing ? `${API}/${editingId}` : API, {
    method: editing ? 'PUT' : 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(data),
  });

  if (res.ok) {
    const savedUser = await res.json();

    const current = getLoggedInUser();
    if (editing && current && current.user_id === savedUser.user_id) {
      localStorage.setItem('user', JSON.stringify({ ...current, ...savedUser }));
      updateAuthUI();
    }

    resetForm();
    show(editing ? tr('adminUsers.updated', 'User updated.') : tr('adminUsers.added', 'User added.'));
    loadUsers();
  } else {
    const err = await res.json().catch(() => ({}));
    show(
      err.error ||
        (editing
          ? tr('adminUsers.updateError', 'Could not update the user.')
          : tr('adminUsers.addError', 'Could not add the user.'))
    );
  }
});

window.addEventListener('auth-changed', loadUsers);
window.addEventListener('language-changed', loadUsers);

loadUsers();