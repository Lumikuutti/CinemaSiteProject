const API = '/api/showings';

const movieFilter = document.getElementById('movie-filter');
const dateFilter = document.getElementById('date-filter');
const allDatesBtn = document.getElementById('all-dates');
const venueFilters = document.getElementById('venue-filters');
const showingsContainer = document.getElementById('showings');

const showingDialog = document.getElementById('showing-dialog');
const showingDialogTitle = document.getElementById('showing-dialog-title');
const showingDialogInfo = document.getElementById('showing-dialog-info');
const showingBuyLink = document.getElementById('showing-buy-link');
const showingDialogClose = document.getElementById('showing-dialog-close');

let allShowings = [];

function formatTime(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleString([], {
    weekday: 'short',
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function toLocalDateString(dateStr) {
  const d = new Date(dateStr);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function addInfo(label, value) {
  const dt = document.createElement('dt');
  dt.textContent = label;
  const dd = document.createElement('dd');
  dd.textContent = value;
  showingDialogInfo.append(dt, dd);
}

async function openShowingDialog(s) {
  showingDialogTitle.textContent = s.movie_name;
  showingDialogInfo.replaceChildren();

  addInfo('Time', formatTime(s.showing_date));
  addInfo('Venue', `${s.venue_name} (${s.city})`);
  addInfo('Screen', s.screen_name);
  addInfo('Price', `${s.movie_ticket_price} €`);

  let remainingText = String(s.showing_available_tickets ?? s.showing_max_tickets);
  try {
    const res = await fetch(`/api/orders/availability/${s.showings_id}`);
    if (res.ok) {
      const avail = await res.json();
      remainingText = `${avail.remaining} / ${avail.max_tickets}`;
    }
  } catch {}
  addInfo('Tickets Left', remainingText);

  showingBuyLink.href = `orders.html?showing_id=${encodeURIComponent(s.showings_id)}`;
  showingDialog.showModal();
}

showingDialogClose.addEventListener('click', () => showingDialog.close());

function buildFilters(showings) {
  const movies = new Map();
  const venues = new Map();

  for (const s of showings) {
    if (!movies.has(s.movie_id)) {
      movies.set(s.movie_id, s.movie_name);
    }
    if (!venues.has(s.venue_id)) {
      venues.set(s.venue_id, `${s.venue_name} (${s.city})`);
    }
  }

  const movieOptions = [
    Object.assign(document.createElement('option'), {
      value: '',
      textContent: 'All Movies',
    }),
    ...[...movies.entries()].map(([id, name]) => {
      const opt = document.createElement('option');
      opt.value = id;
      opt.textContent = name;
      return opt;
    }),
  ];
  movieFilter.replaceChildren(...movieOptions);

  const initialMovieId = new URLSearchParams(window.location.search).get('movie_id');
  if (initialMovieId && movies.has(Number(initialMovieId))) {
    movieFilter.value = initialMovieId;
  }

  const venueCheckboxes = [...venues.entries()].map(([id, labelText]) => {
    const label = document.createElement('label');
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.value = id;
    cb.checked = true;
    cb.addEventListener('change', renderShowings);
    label.append(cb, ' ' + labelText + ' ');
    return label;
  });
  venueFilters.replaceChildren(...venueCheckboxes);
}

function getSelectedVenues() {
  const checked = venueFilters.querySelectorAll('input[type="checkbox"]:checked');
  return new Set([...checked].map((cb) => String(cb.value)));
}

function matchesDateFilter(dateStr) {
  const now = new Date();
  const showingDate = new Date(dateStr);

  if (showingDate < now) return false;

  if (dateFilter.value) {
    return toLocalDateString(dateStr) === dateFilter.value;
  }

  return true;
}

function renderShowingCard(s) {
  const card = document.createElement('button');
  card.type = 'button';

  const title = document.createElement('strong');
  title.textContent = s.movie_name;

  const time = document.createElement('span');
  time.textContent = formatTime(s.showing_date);

  const place = document.createElement('span');
  place.textContent = `${s.venue_name} - ${s.screen_name} (${s.movie_ticket_price} €)`;

  card.append(
    title,
    document.createElement('br'),
    time,
    document.createElement('br'),
    place
  );
  card.addEventListener('click', () => openShowingDialog(s));
  return card;
}

function renderShowings() {
  const selectedMovie = movieFilter.value;
  const selectedVenues = getSelectedVenues();

  const filtered = allShowings.filter((s) => {
    if (selectedMovie && String(s.movie_id) !== selectedMovie) return false;
    if (!selectedVenues.has(String(s.venue_id))) return false;
    if (!matchesDateFilter(s.showing_date)) return false;
    return true;
  });

  if (filtered.length === 0) {
    const p = document.createElement('p');
    p.textContent = 'No showings match the selected filters.';
    showingsContainer.replaceChildren(p);
    return;
  }

  showingsContainer.replaceChildren(...filtered.map(renderShowingCard));
}

movieFilter.addEventListener('change', renderShowings);
dateFilter.addEventListener('change', renderShowings);

allDatesBtn.addEventListener('click', () => {
  dateFilter.value = '';
  renderShowings();
});

async function init() {
  try {
    const res = await fetch(API);
    if (!res.ok) throw new Error();
    allShowings = await res.json();
    buildFilters(allShowings);
    renderShowings();
  } catch {
    showingsContainer.textContent = 'Could not load showings.';
  }
}

init();