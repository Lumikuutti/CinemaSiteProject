const rows = document.getElementById('movie-rows');
const message = document.getElementById('message');

function cell(text) {
  const td = document.createElement('td');
  td.textContent = text ?? '';
  return td;
}

function renderRow(m) {
  const tr = document.createElement('tr');

  const posterTd = document.createElement('td');
  const img = document.createElement('img');
  img.src = m.movie_poster;
  img.alt = m.movie_name;
  img.width = 40;
  posterTd.appendChild(img);

  tr.append(
    posterTd,
    cell(m.movie_name),
    cell(m.movie_length + ' min'),
    cell(m.movie_age_rating),
    cell(m.movie_director),
    cell(m.movie_genres)
  );
  return tr;
}

async function loadMovies() {
  try {
    const res = await fetch('/api/movies');
    if (!res.ok) throw new Error();
    const movies = await res.json();
    rows.replaceChildren(...movies.map(renderRow));
    message.textContent = movies.length ? '' : 'No movies yet.';
  } catch {
    message.textContent = 'Could not load movies.';
  }
}

loadMovies();