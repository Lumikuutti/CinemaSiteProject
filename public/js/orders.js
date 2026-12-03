const params = new URLSearchParams(location.search);
const showingId = params.get('showing_id') || params.get('showing');

const info = document.getElementById('showing-info');
const movieName = document.getElementById('movie-name');
const showingDate = document.getElementById('showing-date');
const showingVenue = document.getElementById('showing-venue');
const showingPrice = document.getElementById('showing-price');
const seatsLeft = document.getElementById('seats-left');
const orderBtn = document.getElementById('order-btn');
const message = document.getElementById('message');

const ordersMessage = document.getElementById('orders-message');
const ordersList = document.getElementById('orders-list');

function show(text) {
  message.textContent = text;
}

async function loadAvailability() {
  const res = await fetch(`/api/orders/availability/${showingId}`);
  if (!res.ok) throw new Error();
  const a = await res.json();

  if (a.remaining > 0) {
    seatsLeft.textContent = `Seats left: ${a.remaining} / ${a.max_tickets}`;
    orderBtn.disabled = false;
  } else {
    seatsLeft.textContent = 'Sold out';
    orderBtn.disabled = true;
  }
}

async function loadShowing() {
  if (!showingId) {
    show('No showing selected. Pick one from the showings page.');
    return;
  }

  try {
    const res = await fetch(`/api/showings/${showingId}`);
    if (!res.ok) {
      show('Showing not found.');
      return;
    }
    const s = await res.json();

    movieName.textContent = s.movie_name;
    showingDate.textContent = `When: ${new Date(s.showing_date).toLocaleString('fi-FI')}`;
    showingVenue.textContent = `Where: ${s.venue_name}, ${s.city} (${s.screen_name})`;
    showingPrice.textContent = `Price: ${Number(s.movie_ticket_price).toFixed(2)} €`;

    await loadAvailability();
    info.hidden = false;
  } catch {
    show('Could not load the showing. Check that the server is running.');
  }
}

async function loadMyOrders() {
  const user = getLoggedInUser();
  if (!user) {
    ordersList.replaceChildren();
    ordersMessage.textContent = 'Log in to view your orders.';
    return;
  }

  try {
    const res = await fetch(`/api/orders/user/${user.user_id}`, {
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error();
    const orders = await res.json();

    if (orders.length === 0) {
      ordersList.replaceChildren();
      ordersMessage.textContent = 'You have no orders yet.';
      return;
    }

    ordersMessage.textContent = '';

    const table = document.createElement('table');
    table.border = '1';

    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    for (const title of ['Order #', 'Movie', 'Time', 'Venue', 'Screen', 'Price (€)']) {
      const th = document.createElement('th');
      th.textContent = title;
      headRow.append(th);
    }
    thead.append(headRow);

    const tbody = document.createElement('tbody');
    for (const o of orders) {
      const tr = document.createElement('tr');
      for (const val of [
        o.order_id,
        o.movie_name,
        new Date(o.showing_date).toLocaleString('fi-FI'),
        `${o.venue_name}, ${o.city}`,
        o.screen_name,
        Number(o.movie_ticket_price).toFixed(2),
      ]) {
        const td = document.createElement('td');
        td.textContent = val;
        tr.append(td);
      }
      tbody.append(tr);
    }

    table.append(thead, tbody);
    ordersList.replaceChildren(table);
  } catch {
    ordersList.replaceChildren();
    ordersMessage.textContent = 'Could not load orders.';
  }
}

orderBtn.addEventListener('click', async () => {
  const user = getLoggedInUser();
  if (!user || !user.token) {
    show('Please log in before ordering.');
    return;
  }

  orderBtn.disabled = true;
  show('Placing order...');

  try {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ showings_id: Number(showingId) }),
    });

    if (res.ok) {
      show('Order placed!');
      await loadMyOrders();
    } else if (res.status === 401) {
      show('Your login has expired. Please log in again.');
    } else {
      const err = await res.json().catch(() => ({}));
      show(err.error || 'Could not place the order.');
    }
  } catch {
    show('Network error. Please try again.');
  }

  try {
    await loadAvailability();
  } catch {}
});

window.addEventListener('auth-changed', loadMyOrders);

loadShowing();
loadMyOrders();