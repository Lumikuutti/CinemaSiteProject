const API = '/api/showings';

const movieFilter = document.getElementById('movie-filter');
const dateFilter = document.getElementById('date-filter');
const allDatesBtn = document.getElementById('all-dates');
const venueFilters = document.getElementById('venue-filters');
const showingsContainer = document.getElementById('showings');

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

  const table = document.createElement('table');
  table.border = '1';

  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  for (const title of ['Time', 'Movie', 'Venue', 'Screen', 'Tickets Left', 'Price (€)', '']) {
    const th = document.createElement('th');
    th.textContent = title;
    headRow.append(th);
  }
  thead.append(headRow);

  const tbody = document.createElement('tbody');
  for (const s of filtered) {
    const tr = document.createElement('tr');
    const ticketsLeft = Math.max(0, s.showing_max_tickets - (s.tickets_sold ?? 0));

    const cells = [
      formatTime(s.showing_date),
      s.movie_name,
      s.venue_name,
      s.screen_name,
      ticketsLeft,
      s.movie_ticket_price,
    ];

    for (const val of cells) {
      const td = document.createElement('td');
      td.textContent = val;
      tr.append(td);
    }

    const orderTd = document.createElement('td');
    if (ticketsLeft > 0) {
      const link = document.createElement('a');
      link.href = `order.html?showing=${s.showings_id}`;
      link.textContent = 'Order';
      orderTd.append(link);
    } else {
      orderTd.textContent = 'Sold out';
    }
    tr.append(orderTd);

    tbody.append(tr);
  }

  table.append(thead, tbody);
  showingsContainer.replaceChildren(table);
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