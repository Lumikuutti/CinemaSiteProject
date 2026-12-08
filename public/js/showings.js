// Endpoint and DOM references for showing filters, grid, and details modal
const API = '/api/showings';

const movieFilter = document.getElementById('movie-filter');
const monthFilter = document.getElementById('month-filter');
const dateFilter = document.getElementById('date-filter');
const allDatesBtn = document.getElementById('all-dates');
const todayBtn = document.getElementById('today-btn');
const weekBtn = document.getElementById('week-btn');
const venueFilters = document.getElementById('venue-filters');
const showingsContainer = document.getElementById('showings');

const showingDialog = document.getElementById('showing-dialog');
const showingDialogTitle = document.getElementById('showing-dialog-title');
const showingDialogInfo = document.getElementById('showing-dialog-info');
const showingBuyLink = document.getElementById('showing-buy-link');
const showingDialogClose = document.getElementById('showing-dialog-close');

// Cached showings, active date filter mode and poster lookup map
let allShowings = [];
let dateMode = 'all';
let posterByMovieId = new Map();

// Helper for i18n translations with a fallback string
function tr(key, fallback) {
  return window.i18n ? window.i18n.t(key, fallback) : fallback;
}

// Format ISO timestamp according to the active UI language
function formatTime(dateStr) {
  const d = new Date(dateStr);
  const locale = window.i18n?.getCurrentLang() === 'fi' ? 'fi-FI' : 'en-GB';
  return d.toLocaleString(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Format a Date into local YYYY-MM-DD for calendar day comparisons
function toLocalDateString(dateObj) {
  const d = dateObj instanceof Date ? dateObj : new Date(dateObj);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Sync aria-pressed state across quick date filter buttons
function updateQuickButtons() {
  allDatesBtn.setAttribute('aria-pressed', String(dateMode === 'all'));
  todayBtn.setAttribute('aria-pressed', String(dateMode === 'today'));
  weekBtn.setAttribute('aria-pressed', String(dateMode === 'week'));
}

// Append a label-value pair to the modal's definition list (<dl>)
function addInfo(label, value) {
  const dt = document.createElement('dt');
  dt.textContent = label;
  const dd = document.createElement('dd');
  dd.textContent = value;
  showingDialogInfo.append(dt, dd);
}

// Open showing details modal and fetch real-time seat availability before showing the booking link
async function openShowingDialog(s) {
  showingDialogTitle.textContent = s.movie_name;
  showingDialogInfo.replaceChildren();

  addInfo(tr('showings.time', 'Time'), formatTime(s.showing_date));
  addInfo(tr('showings.venue', 'Venue'), `${s.venue_name} (${s.city})`);
  addInfo(tr('showings.screen', 'Screen'), s.screen_name);
  addInfo(tr('showings.price', 'Price'), `${s.movie_ticket_price} €`);

  let remaining = Number(s.showing_available_tickets ?? s.showing_max_tickets);
  let maxTickets = Number(s.showing_max_tickets);

  // Refresh live ticket availability so sold-out status is accurate
  try {
    const res = await fetch(`/api/orders/availability/${s.showings_id}`);
    if (res.ok) {
      const avail = await res.json();
      remaining = Number(avail.remaining);
      maxTickets = Number(avail.max_tickets);
    }
  } catch {}

  addInfo(tr('showings.ticketsLeft', 'Tickets Left'), `${remaining} / ${maxTickets}`);

  if (remaining > 0) {
    showingBuyLink.hidden = false;
    showingBuyLink.href = `orders.html?showing_id=${encodeURIComponent(s.showings_id)}`;
  } else {
    showingBuyLink.hidden = true;
  }

  showingDialog.showModal();
}

showingDialogClose.addEventListener('click', () => showingDialog.close());

// Populate movie dropdown (pre-selecting ?movie_id= if there) and venue checkboxes from loaded showings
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

  const prevSelectedMovie = movieFilter.value;
  const movieOptions = [
    Object.assign(document.createElement('option'), {
      value: '',
      textContent: tr('showings.allMovies', 'All Movies'),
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
  if (prevSelectedMovie) {
    movieFilter.value = prevSelectedMovie;
  } else if (initialMovieId && movies.has(Number(initialMovieId))) {
    movieFilter.value = initialMovieId;
  }

  if (venueFilters.children.length === 0) {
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
}

// Collect IDs of all currently checked venue filters
function getSelectedVenues() {
  const checked = venueFilters.querySelectorAll('input[type="checkbox"]:checked');
  return new Set([...checked].map((cb) => String(cb.value)));
}

// Exclude past showings and match against the active date, week, or month filter
function matchesDateFilter(dateStr) {
  const now = new Date();
  const showingDate = new Date(dateStr);

  if (showingDate < now) return false;

  if (dateMode === 'today') {
    return toLocalDateString(showingDate) === toLocalDateString(now);
  }

  // Calculate remaining days through Sunday of the current Monday-based week
  if (dateMode === 'week') {
    const dayOfWeek = (now.getDay() + 6) % 7;
    const endOfWeek = new Date(now);
    endOfWeek.setDate(now.getDate() + (6 - dayOfWeek));
    endOfWeek.setHours(23, 59, 59, 999);
    return showingDate <= endOfWeek;
  }

  if (dateMode === 'date' && dateFilter.value) {
    return toLocalDateString(showingDate) === dateFilter.value;
  }

  if (dateMode === 'month' && monthFilter.value !== '') {
    return showingDate.getMonth() === Number(monthFilter.value);
  }

  return true;
}

// Build a clickable showing card with poster, schedule, venue, and ticket summary
function renderShowingCard(s) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'card showing-card';

  const posterSrc = s.movie_poster || posterByMovieId.get(Number(s.movie_id));
  if (posterSrc) {
    const img = document.createElement('img');
    img.src = posterSrc;
    img.alt = s.movie_name;
    card.appendChild(img);
  }

  const title = document.createElement('h3');
  title.className = 'card-title';
  title.textContent = s.movie_name;

  const details = document.createElement('div');
  details.className = 'card-details';

  const time = document.createElement('p');
  time.textContent = formatTime(s.showing_date);

  const place = document.createElement('p');
  place.textContent = `${s.venue_name} - ${s.screen_name}`;

  const ticketsLeft = s.showing_available_tickets ?? s.showing_max_tickets;
  const priceAndTickets = document.createElement('p');
  priceAndTickets.className = 'card-meta';
  priceAndTickets.textContent = `${s.movie_ticket_price} € • ${tr('showings.tickets', 'Tickets')}: ${ticketsLeft} / ${s.showing_max_tickets}`;

  details.append(time, place, priceAndTickets);
  card.append(title, details);
  card.addEventListener('click', () => openShowingDialog(s));
  return card;
}

// Filter cached showings by movie, venue, and date, then render matching cards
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
    p.textContent = tr('showings.noMatching', 'No showings match the selected filters.');
    showingsContainer.replaceChildren(p);
    return;
  }

  showingsContainer.replaceChildren(...filtered.map(renderShowingCard));
}

// Filter change and quick date preset handlers
movieFilter.addEventListener('change', renderShowings);

dateFilter.addEventListener('change', () => {
  monthFilter.value = '';
  dateMode = dateFilter.value ? 'date' : 'all';
  updateQuickButtons();
  renderShowings();
});

monthFilter.addEventListener('change', () => {
  dateFilter.value = '';
  dateMode = monthFilter.value !== '' ? 'month' : 'all';
  updateQuickButtons();
  renderShowings();
});

allDatesBtn.addEventListener('click', () => {
  dateFilter.value = '';
  monthFilter.value = '';
  dateMode = 'all';
  updateQuickButtons();
  renderShowings();
});

todayBtn.addEventListener('click', () => {
  dateFilter.value = '';
  monthFilter.value = '';
  dateMode = 'today';
  updateQuickButtons();
  renderShowings();
});

weekBtn.addEventListener('click', () => {
  dateFilter.value = '';
  monthFilter.value = '';
  dateMode = 'week';
  updateQuickButtons();
  renderShowings();
});

// Fetch showings and movie posters in parallel on page load
async function init() {
  try {
    const [showingsRes, moviesRes] = await Promise.all([
      fetch(API),
      fetch('/api/movies'),
    ]);
    if (!showingsRes.ok) throw new Error();

    if (moviesRes.ok) {
      const movies = await moviesRes.json();
      posterByMovieId = new Map(movies.map((m) => [Number(m.movie_id), m.movie_poster]));
    }

    allShowings = await showingsRes.json();
    buildFilters(allShowings);
    renderShowings();
  } catch {
    showingsContainer.textContent = tr('showings.loadError', 'Could not load showings.');
  }
}

// Re-translate filter option and re-render localized dates when language changes
window.addEventListener('language-changed', () => {
  if (movieFilter.options.length > 0) {
    movieFilter.options[0].textContent = tr('showings.allMovies', 'All Movies');
  }
  renderShowings();
});

// Initial load
init();