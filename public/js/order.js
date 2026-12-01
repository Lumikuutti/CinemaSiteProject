const params = new URLSearchParams(location.search);
const showingId = params.get('showing');

const info = document.getElementById('showing-info');
const movieName = document.getElementById('movie-name');
const showingDate = document.getElementById('showing-date');
const showingVenue = document.getElementById('showing-venue');
const showingPrice = document.getElementById('showing-price');
const seatsLeft = document.getElementById('seats-left');
const orderBtn = document.getElementById('order-btn');
const message = document.getElementById('message');

function show(text) {
  message.textContent = text;
}

function getLoggedInUser() {
  const saved = localStorage.getItem('user');
  return saved ? JSON.parse(saved) : null;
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
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${user.token}`,
      },
      body: JSON.stringify({ showings_id: Number(showingId) }),
    });

    if (res.ok) {
      show('Order placed! You can see it in your profile.');
    } else if (res.status === 401) {
      show('Your login has expired. Please log in again.');
    } else {
      const err = await res.json().catch(() => ({}));
      show(err.error || 'Could not place the order.');
    }
  } catch {
    show('Network error. Please try again.');
  }

  // Refresh the seat count (also re-enables or disables the button)
  try {
    await loadAvailability();
  } catch {
    /* keep the previous state */
  }
});

loadShowing();