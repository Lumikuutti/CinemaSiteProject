const API = '/api/orders';
const rows = document.getElementById('order-rows');
const form = document.getElementById('edit-form');
const formTitle = document.getElementById('form-title');
const cancelBtn = document.getElementById('cancel-btn');
const userSelect = document.getElementById('user-select');
const showingSelect = document.getElementById('showing-select');
const message = document.getElementById('message');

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

function formatDate(value) {
  if (!value) return '';
  return new Date(value).toLocaleString('fi-FI', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

function renderRow(o) {
  const trEl = document.createElement('tr');
  const actionTd = document.createElement('td');

  const edit = document.createElement('button');
  edit.type = 'button';
  edit.textContent = tr('common.edit', 'Edit');
  edit.addEventListener('click', () => startEdit(o));

  const del = document.createElement('button');
  del.type = 'button';
  del.textContent = tr('common.delete', 'Delete');
  del.addEventListener('click', () => deleteOrder(o));

  actionTd.append(edit, ' ', del);

  trEl.append(
    cell(o.order_id),
    cell(o.username),
    cell(o.movie_name),
    cell(formatDate(o.showing_date)),
    cell(`${o.venue_name}, ${o.city} (${o.screen_name})`),
    cell(formatDate(o.created_at)),
    actionTd
  );
  return trEl;
}

async function loadOrders() {
  if (!isAdmin()) {
    rows.replaceChildren();
    return;
  }

  try {
    const res = await fetch(API, { headers: authHeaders() });
    if (res.status === 401 || res.status === 403) {
      show(tr('adminOrders.adminExpired', 'Admin login required, or your login has expired. Please log in again.'));
      return;
    }
    if (!res.ok) throw new Error();
    const orders = await res.json();
    rows.replaceChildren(...orders.map(renderRow));
    if (orders.length === 0) show(tr('adminOrders.empty', 'No orders yet.'));
  } catch {
    show(tr('adminOrders.loadError', 'Could not load orders. Check that the server is running.'));
  }
}

async function loadChoices() {
  if (!isAdmin()) return;

  try {
    const [usersRes, showingsRes] = await Promise.all([
      fetch('/api/users', { headers: authHeaders() }),
      fetch('/api/showings', { headers: authHeaders() }),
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
    show(tr('adminOrders.loadChoicesError', 'Could not load users or showings for the edit form.'));
  }
}

async function deleteOrder(o) {
  if (!confirm(`${tr('adminOrders.confirmDelete', 'Delete order')} #${o.order_id} (${o.username}, ${o.movie_name})?`)) return;

  const res = await fetch(`${API}/${o.order_id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  if (res.ok) {
    if (editingId === o.order_id) resetForm();
    show(tr('adminOrders.deleted', 'Order deleted. That seat is available again.'));
    loadOrders();
  } else {
    const err = await res.json().catch(() => ({}));
    show(err.error || tr('adminOrders.deleteError', 'Could not delete the order.'));
  }
}

function startEdit(o) {
  editingId = o.order_id;
  userSelect.value = o.user_id;
  showingSelect.value = o.showings_id;
  formTitle.textContent = `${tr('adminOrders.editTitle', 'Edit order')} #${o.order_id}`;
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

  const res = await fetch(`${API}/${editingId}`, {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      user_id: Number(userSelect.value),
      showings_id: Number(showingSelect.value),
    }),
  });

  if (res.ok) {
    resetForm();
    show(tr('adminOrders.updated', 'Order updated.'));
    loadOrders();
  } else {
    const err = await res.json().catch(() => ({}));
    show(err.error || tr('adminOrders.updateError', 'Could not update the order.'));
  }
});

function initOrdersAdmin() {
  if (isAdmin()) {
    loadChoices();
    loadOrders();
  } else {
    rows.replaceChildren();
    resetForm();
  }
}

window.addEventListener('auth-changed', initOrdersAdmin);
window.addEventListener('language-changed', loadOrders);

initOrdersAdmin();