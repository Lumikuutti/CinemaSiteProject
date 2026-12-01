const API = '/api/orders';
const rows = document.getElementById('order-rows');
const form = document.getElementById('edit-form');
const formTitle = document.getElementById('form-title');
const cancelBtn = document.getElementById('cancel-btn');
const userSelect = document.getElementById('user-select');
const showingSelect = document.getElementById('showing-select');
const message = document.getElementById('message');
const adminContent = document.getElementById('admin-content');
const logoutBtn = document.getElementById('logout-btn');
const navUsername = document.getElementById('nav-username');

let editingId = null;

function show(text) {
  message.textContent = text;
}

function cell(text) {
  const td = document.createElement('td');
  td.textContent = text ?? '';
  return td;
}

function authFetch(url, options = {}) {
  const user = getLoggedInUser();
  const headers = { ...(options.headers || {}) };
  if (user && user.token) headers.Authorization = `Bearer ${user.token}`;
  return fetch(url, { ...options, headers });
}

function getLoggedInUser() {
  const saved = localStorage.getItem('user');
  return saved ? JSON.parse(saved) : null;
}

function formatDate(value) {
  return new Date(value).toLocaleString('fi-FI');
}

function renderRow(o) {
  const tr = document.createElement('tr');
  const actionTd = document.createElement('td');

  const edit = document.createElement('button');
  edit.type = 'button';
  edit.textContent = 'Edit';
  edit.addEventListener('click', () => startEdit(o));

  const del = document.createElement('button');
  del.type = 'button';
  del.textContent = 'Delete';
  del.addEventListener('click', () => deleteOrder(o));

  actionTd.append(edit, ' ', del);

  tr.append(
    cell(o.order_id),
    cell(o.username),
    cell(o.movie_name),
    cell(formatDate(o.showing_date)),
    cell(`${o.venue_name}, ${o.city} (${o.screen_name})`),
    cell(formatDate(o.created_at)),
    actionTd
  );
  return tr;
}

async function loadOrders() {
  try {
    const res = await authFetch(API);
    if (res.status === 401 || res.status === 403) {
      show('Admin login required, or your login has expired. Please log in again.');
      return;
    }
    if (!res.ok) throw new Error();
    const orders = await res.json();
    rows.replaceChildren(...orders.map(renderRow));
    if (orders.length === 0) show('No orders yet.');
  } catch {
    show('Could not load orders. Check that the server is running.');
  }
}

async function loadChoices() {
  try {
    const [usersRes, showingsRes] = await Promise.all([
      authFetch('/api/users'),
      authFetch('/api/showings'),
    ]);
    if (!usersRes.ok || !showingsRes.ok) throw new Error();
    const users = await usersRes.json();
    const showings = await showingsRes.json();

    userSelect.replaceChildren(
      ...users.map((u) => new Option(`${u.username} (#${u.user_id})`, u.user_id))
    );
    showingSelect.replaceChildren(
      ...showings.map(
        (s) =>
          new Option(
            `${s.movie_name} - ${formatDate(s.showing_date)} - ${s.venue_name} (${s.screen_name})`,
            s.showings_id
          )
      )
    );
  } catch {
    show('Could not load users or showings for the edit form.');
  }
}

async function deleteOrder(o) {
  if (!confirm(`Delete order #${o.order_id} (${o.username}, ${o.movie_name})?`)) return;

  const res = await authFetch(`${API}/${o.order_id}`, { method: 'DELETE' });
  if (res.ok) {
    if (editingId === o.order_id) resetForm();
    show(`Deleted order #${o.order_id}. That seat is available again.`);
    loadOrders();
  } else {
    const err = await res.json().catch(() => ({}));
    show(err.error || 'Could not delete the order.');
  }
}

function startEdit(o) {
  editingId = o.order_id;
  userSelect.value = o.user_id;
  showingSelect.value = o.showings_id;
  formTitle.textContent = `Edit order #${o.order_id}`;
  form.hidden = false;
  show('');
  form.scrollIntoView({ behavior: 'smooth' });
}

function resetForm() {
  editingId = null;
  form.hidden = true;
}

cancelBtn.addEventListener('click', () => {
  resetForm();
  show('');
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (editingId === null) return;

  const res = await authFetch(`${API}/${editingId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      user_id: Number(userSelect.value),
      showings_id: Number(showingSelect.value),
    }),
  });

  if (res.ok) {
    resetForm();
    show('Order updated.');
    loadOrders();
  } else {
    const err = await res.json().catch(() => ({}));
    show(err.error || 'Could not update the order.');
  }
});

// --- Auth (client-side only, same approach as users-admin.js) ---

function updateAuthUI() {
  const user = getLoggedInUser();
  logoutBtn.hidden = !user;
  navUsername.hidden = !user;
  navUsername.textContent = user ? `Logged in as ${user.username} (${user.user_role})` : '';
}

logoutBtn.addEventListener('click', () => {
  localStorage.removeItem('user');
  location.reload();
});

updateAuthUI();

const current = getLoggedInUser();
if (current && current.user_role === 'admin') {
  adminContent.hidden = false;
  loadChoices();
  loadOrders();
} else {
  show('Admins only. Log in with an admin account (for example on the Users admin page) and reload.');
}