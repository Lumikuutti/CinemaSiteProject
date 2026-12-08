// Movie grid, status message, and filter controls
const list = document.getElementById('movie-list');
const message = document.getElementById('message');
const searchInput = document.getElementById('movie-search');
const ageRadios = document.querySelectorAll('input[name="age-filter"]');

// Movie details modal elements
const movieDialog = document.getElementById('movie-dialog');
const dialogTitle = document.getElementById('dialog-title');
const dialogPoster = document.getElementById('dialog-poster');
const dialogInfo = document.getElementById('dialog-info');
const dialogDesc = document.getElementById('dialog-desc');
const dialogShowingsLink = document.getElementById('dialog-showings-link');
const dialogClose = document.getElementById('dialog-close');

// Cached movie list and active age filter state
let allMovies = [];
let selectedAge = 'all';

// Helper for i18n translations with a fallback string
function tr(key, fallback) {
  return window.i18n ? window.i18n.t(key, fallback) : fallback;
}

// Create a clickable movie card element with poster, metadata, and description
function renderCard(m) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'card movie-card';

  const img = document.createElement('img');
  img.src = m.movie_poster;
  img.alt = m.movie_name;

  const title = document.createElement('h3');
  title.className = 'card-title';
  title.textContent = m.movie_name;

  const meta = document.createElement('p');
  meta.className = 'card-meta';
  const ageText =
    m.movie_age_rating != null
      ? `${tr('home.agePrefix', 'Age')} ${m.movie_age_rating}`
      : tr('home.notRated', 'Not rated');
  meta.textContent = `${m.movie_genres || ''} • ${m.movie_length} min • ${ageText}`;

  const desc = document.createElement('p');
  desc.className = 'card-desc';
  desc.textContent = m.movie_desc || tr('home.noDesc', 'No description available.');

  const details = document.createElement('div');
  details.className = 'card-details';
  details.append(meta, desc);

  card.append(img, title, details);
  card.addEventListener('click', () => openDialog(m));
  return card;
}

// Append a label-value pair to the modal's definition list (<dl>)
function addInfo(label, value) {
  const dt = document.createElement('dt');
  dt.textContent = label;
  const dd = document.createElement('dd');
  dd.textContent = value;
  dialogInfo.append(dt, dd);
}

// Populate and open the modal dialog for the selected movie
function openDialog(m) {
  dialogTitle.textContent = m.movie_name;
  dialogPoster.src = m.movie_poster;
  dialogPoster.alt = `${tr('home.posterOf', 'Poster of')} ${m.movie_name}`;

  dialogInfo.replaceChildren();
  addInfo(tr('home.director', 'Director'), m.movie_director);
  addInfo(tr('home.genres', 'Genres'), m.movie_genres);
  addInfo(tr('home.length', 'Length'), `${m.movie_length} min`);
  addInfo(
    tr('home.ageRating', 'Age rating'),
    m.movie_age_rating != null ? m.movie_age_rating : tr('home.notRated', 'Not rated')
  );

  dialogDesc.textContent = m.movie_desc || tr('home.noDesc', 'No description available.');
  // Link directly to showings filtered by this movie's ID
  dialogShowingsLink.href = `showings.html?movie_id=${encodeURIComponent(m.movie_id)}`;

  movieDialog.showModal();
}

// Check if a movie fits the selected age rating bracket
function matchesAgeFilter(m) {
  if (selectedAge === 'all') return true;
  if (m.movie_age_rating == null) return false;

  const age = Number(m.movie_age_rating);

  if (selectedAge === '0-6') return age >= 0 && age <= 6;
  if (selectedAge === '7-13') return age >= 7 && age <= 13;
  if (selectedAge === '14-17') return age >= 14 && age <= 17;
  if (selectedAge === '18+') return age >= 18;

  return true;
}

// Match search query against movie title, including basic Finnish word-stem matching
function matchesTitleSearch(movieName, query) {
  if (!query) return true;

  const title = movieName.toLowerCase();
  if (title.includes(query)) return true;

  const titleWords = title.split(/[^a-zåäö0-9]+/).filter(Boolean);
  const queryWords = query.split(/[^a-zåäö0-9]+/).filter(Boolean);

  if (queryWords.length === 0) return true;

  return queryWords.every((qWord) => {
    if (title.includes(qWord)) return true;

    // Match shared word stems (4+ chars) to handle Finnish inflections (e.g. "talvi" -> "talven")
    if (qWord.length >= 4) {
      const stem = qWord.slice(0, -1);
      return titleWords.some((tWord) => tWord.startsWith(stem));
    }

    return false;
  });
}

// Update active age filter and re-render movie cards
ageRadios.forEach((radio) => {
  radio.addEventListener('change', () => {
    selectedAge = radio.value;
    renderMovies();
  });
});

// Filter cached movies by title and age rating, then update the DOM and status message
function renderMovies() {
  const query = searchInput.value.trim().toLowerCase();

  const filtered = allMovies.filter((m) => {
    const matchesTitle = matchesTitleSearch(m.movie_name, query);
    const matchesAge = matchesAgeFilter(m);
    return matchesTitle && matchesAge;
  });

  list.replaceChildren(...filtered.map(renderCard));

  if (allMovies.length === 0) {
    message.textContent = tr('home.noMovies', 'No movies yet.');
  } else if (filtered.length === 0) {
    message.textContent = tr('home.noMatchingMovies', 'No matching movies.');
  } else {
    message.textContent = '';
  }
}

dialogClose.addEventListener('click', () => movieDialog.close());
searchInput.addEventListener('input', renderMovies);

// Fetch all movies from the API and render the initial list
async function loadMovies() {
  try {
    const res = await fetch('/api/movies');
    if (!res.ok) throw new Error();
    allMovies = await res.json();
    renderMovies();
  } catch {
    message.textContent = tr('home.loadError', 'Could not load movies.');
  }
}

// Re-render cards and labels when the active language changes
window.addEventListener('language-changed', renderMovies);

// Initial load
loadMovies();