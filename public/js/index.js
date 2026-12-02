const list = document.getElementById('movie-list');
const message = document.getElementById('message');
const searchInput = document.getElementById('movie-search');

const movieDialog = document.getElementById('movie-dialog');
const dialogTitle = document.getElementById('dialog-title');
const dialogPoster = document.getElementById('dialog-poster');
const dialogInfo = document.getElementById('dialog-info');
const dialogDesc = document.getElementById('dialog-desc');
const dialogShowingsLink = document.getElementById('dialog-showings-link');
const dialogClose = document.getElementById('dialog-close');

let allMovies = [];

function renderCard(m) {
  const card = document.createElement('button');
  card.type = 'button';

  const img = document.createElement('img');
  img.src = m.movie_poster;
  img.alt = '';
  img.width = 150;

  const name = document.createElement('span');
  name.textContent = m.movie_name;

  card.append(img, document.createElement('br'), name);
  card.addEventListener('click', () => openDialog(m));
  return card;
}

function addInfo(label, value) {
  const dt = document.createElement('dt');
  dt.textContent = label;
  const dd = document.createElement('dd');
  dd.textContent = value;
  dialogInfo.append(dt, dd);
}

function openDialog(m) {
  dialogTitle.textContent = m.movie_name;
  dialogPoster.src = m.movie_poster;
  dialogPoster.alt = 'Poster of ' + m.movie_name;

  dialogInfo.replaceChildren();
  addInfo('Director', m.movie_director);
  addInfo('Genres', m.movie_genres);
  addInfo('Length', m.movie_length + ' min');
  addInfo('Age rating', m.movie_age_rating != null ? m.movie_age_rating + '+' : 'Not rated');

  dialogDesc.textContent = m.movie_desc || 'No description available.';
  dialogShowingsLink.href = `showings.html?movie_id=${encodeURIComponent(m.movie_id)}`;

  movieDialog.showModal();
}

function renderMovies() {
  const query = searchInput.value.trim().toLowerCase();
  const filtered = query
    ? allMovies.filter((m) => m.movie_name.toLowerCase().startsWith(query))
    : allMovies;

  list.replaceChildren(...filtered.map(renderCard));

  if (allMovies.length === 0) {
    message.textContent = 'No movies yet.';
  } else if (filtered.length === 0) {
    message.textContent = 'No matching movies.';
  } else {
    message.textContent = '';
  }
}

dialogClose.addEventListener('click', () => movieDialog.close());
searchInput.addEventListener('input', renderMovies);

async function loadMovies() {
  try {
    const res = await fetch('/api/movies');
    if (!res.ok) throw new Error();
    allMovies = await res.json();
    renderMovies();
  } catch {
    message.textContent = 'Could not load movies.';
  }
}

loadMovies();