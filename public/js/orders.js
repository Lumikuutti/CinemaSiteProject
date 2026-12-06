const params = new URLSearchParams(location.search);
const showingId = params.get('showing_id') || params.get('showing');

const info = document.getElementById('showing-info');
const movieName = document.getElementById('movie-name');
const moviePoster = document.getElementById('movie-poster');
const showingDate = document.getElementById('showing-date');
const showingVenue = document.getElementById('showing-venue');
const showingPrice = document.getElementById('showing-price');
const seatsLeft = document.getElementById('seats-left');
const orderBtn = document.getElementById('order-btn');
const message = document.getElementById('message');

const ordersMessage = document.getElementById('orders-message');
const ordersList = document.getElementById('orders-list');

function tr(key, fallback) {
  return window.i18n ? window.i18n.t(key, fallback) : fallback;
}

function show(text) {
  message.textContent = text;
}

async function loadAvailability() {
  if (!showingId) return;
  const res = await fetch(`/api/orders/availability/${showingId}`);
  if (!res.ok) throw new Error();
  const a = await res.json();

  if (a.remaining > 0) {
    seatsLeft.textContent = `${tr('orders.seatsLeft', 'Seats left')}: ${a.remaining} / ${a.max_tickets}`;
    orderBtn.disabled = false;
  } else {
    seatsLeft.textContent = tr('orders.soldOut', 'Sold out');
    orderBtn.disabled = true;
  }
}

async function loadShowing() {
  if (!showingId) {
    show(tr('orders.noneSelected', 'No showing selected. Pick one from the showings page.'));
    return;
  }

  try {
    const res = await fetch(`/api/showings/${showingId}`);
    if (!res.ok) {
      show(tr('orders.notFound', 'Showing not found.'));
      return;
    }
    const s = await res.json();

    movieName.textContent = s.movie_name;

    let posterUrl = s.movie_poster;
    if (!posterUrl && s.movie_id) {
      try {
        const movieRes = await fetch(`/api/movies/${s.movie_id}`);
        if (movieRes.ok) {
          const movie = await movieRes.json();
          posterUrl = movie.movie_poster;
        }
      } catch {}
    }

    if (posterUrl) {
      moviePoster.src = posterUrl;
      moviePoster.alt = `${tr('home.posterOf', 'Poster of')} ${s.movie_name}`;
      moviePoster.hidden = false;
    } else {
      moviePoster.hidden = true;
    }

    showingDate.textContent = `${tr('orders.when', 'When')}: ${new Date(s.showing_date).toLocaleString('fi-FI')}`;
    showingVenue.textContent = `${tr('orders.where', 'Where')}: ${s.venue_name}, ${s.city} (${s.screen_name})`;
    showingPrice.textContent = `${tr('orders.price', 'Price')}: ${Number(s.movie_ticket_price).toFixed(2)} €`;

    await loadAvailability();
    info.hidden = false;
  } catch {
    show(tr('orders.loadShowingError', 'Could not load the showing. Check that the server is running.'));
  }
}

async function cancelOrder(o) {
  const user = getLoggedInUser();
  if (!user || !user.token) {
    show(tr('orders.loginBeforeOrder', 'Please log in before ordering.'));
    return;
  }

  if (!confirm(`${tr('orders.confirmCancel', 'Are you sure you want to cancel this order?')} (#${o.order_id} - ${o.movie_name})`)) {
    return;
  }

  try {
    const res = await fetch(`/api/orders/${o.order_id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });

    if (res.ok) {
      show(tr('orders.cancelled', 'Order cancelled. The ticket is now available again.'));
      await loadMyOrders();
      if (showingId && Number(showingId) === Number(o.showings_id)) {
        await loadAvailability();
      }
    } else if (res.status === 401) {
      show(tr('orders.loginExpired', 'Your login has expired. Please log in again.'));
    } else {
      const err = await res.json().catch(() => ({}));
      show(err.error || tr('orders.cancelError', 'Could not cancel the order.'));
    }
  } catch {
    show(tr('auth.networkError', 'Network error. Please try again.'));
  }
}

async function loadMyOrders() {
  const user = getLoggedInUser();
  if (!user) {
    ordersList.replaceChildren();
    ordersMessage.textContent = tr('orders.loginToView', 'Log in to view your orders.');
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
      ordersMessage.textContent = tr('orders.noOrders', 'You have no orders yet.');
      return;
    }

    ordersMessage.textContent = '';

    const table = document.createElement('table');
    table.border = '1';

    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    const headers = [
      tr('orders.colOrder', 'Order #'),
      tr('orders.colMovie', 'Movie'),
      tr('orders.colTime', 'Time'),
      tr('orders.colVenue', 'Venue'),
      tr('orders.colScreen', 'Screen'),
      tr('orders.colPrice', 'Price (€)'),
      '',
    ];
    for (const title of headers) {
      const th = document.createElement('th');
      th.textContent = title;
      headRow.append(th);
    }
    thead.append(headRow);

    const tbody = document.createElement('tbody');
    for (const o of orders) {
      const trEl = document.createElement('tr');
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
        trEl.append(td);
      }

      const actionTd = document.createElement('td');
      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.textContent = tr('orders.cancelBtn', 'Cancel order');
      cancelBtn.addEventListener('click', () => cancelOrder(o));
      actionTd.append(cancelBtn);
      trEl.append(actionTd);

      tbody.append(trEl);
    }

    table.append(thead, tbody);
    ordersList.replaceChildren(table);
  } catch {
    ordersList.replaceChildren();
    ordersMessage.textContent = tr('orders.loadOrdersError', 'Could not load orders.');
  }
}

orderBtn.addEventListener('click', async () => {
  const user = getLoggedInUser();
  if (!user || !user.token) {
    show(tr('orders.loginBeforeOrder', 'Please log in before ordering.'));
    return;
  }

  orderBtn.disabled = true;
  show(tr('orders.placing', 'Placing order...'));

  try {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ showings_id: Number(showingId) }),
    });

    if (res.ok) {
      show(tr('orders.placed', 'Order placed!'));
      await loadMyOrders();
    } else if (res.status === 401) {
      show(tr('orders.loginExpired', 'Your login has expired. Please log in again.'));
    } else {
      const err = await res.json().catch(() => ({}));
      show(err.error || tr('orders.placeError', 'Could not place the order.'));
    }
  } catch {
    show(tr('auth.networkError', 'Network error. Please try again.'));
  }

  try {
    await loadAvailability();
  } catch {}
});

window.addEventListener('auth-changed', loadMyOrders);
window.addEventListener('language-changed', () => {
  loadShowing();
  loadMyOrders();
});

loadShowing();
loadMyOrders();