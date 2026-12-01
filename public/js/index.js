const list = document.getElementById('movie-list');
const message = document.getElementById('message');

const movieDialog = document.getElementById('movie-dialog');
const dialogTitle = document.getElementById('dialog-title');
const dialogPoster = document.getElementById('dialog-poster');
const dialogInfo = document.getElementById('dialog-info');
const dialogDesc = document.getElementById('dialog-desc');
const dialogClose = document.getElementById('dialog-close');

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

  movieDialog.showModal();
}

dialogClose.addEventListener('click', () => movieDialog.close());

async function loadMovies() {
  try {
    const res = await fetch('/api/movies');
    if (!res.ok) throw new Error();
    const movies = await res.json();
    list.replaceChildren(...movies.map(renderCard));
    message.textContent = movies.length ? '' : 'No movies yet.';
  } catch {
    message.textContent = 'Could not load movies.';
  }
}

loadMovies();