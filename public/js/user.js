const message = document.getElementById('message');
const profile = document.getElementById('profile');
const rows = document.getElementById('order-rows');
const ordersEmpty = document.getElementById('orders-empty');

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

async function loadProfile() {
  const user = getLoggedInUser();
  if (!user || !user.token) {
    show('Please log in to see your profile and orders.');
    return;
  }

  document.getElementById('profile-username').textContent = user.username;
  document.getElementById('profile-email').textContent = user.email;
  profile.hidden = false;

  try {
    const res = await fetch(`/api/orders/user/${user.user_id}`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    if (res.status === 401) {
      show('Your login has expired. Please log in again.');
      return;
    }
    if (!res.ok) throw new Error();
    const orders = await res.json();

    rows.replaceChildren(...orders.map(renderOrder));
    ordersEmpty.hidden = orders.length > 0;
  } catch {
    show('Could not load your orders. Check that the server is running.');
  }
}

loadProfile();