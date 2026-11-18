const API = '/api/movies';
const rows = document.getElementById('movie-rows');
const form = document.getElementById('add-form');
const message = document.getElementById('message');
const formTitle = document.getElementById('form-title');
const submitBtn = document.getElementById('submit-btn');
const cancelBtn = document.getElementById('cancel-btn');

let editingId = null;

function show(text) {
  message.textContent = text;
}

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
  img.alt = '';
  img.width = 40;
  posterTd.appendChild(img);

  const actionTd = document.createElement('td');

  const edit = document.createElement('button');
  edit.type = 'button';
  edit.textContent = 'Edit';
  edit.addEventListener('click', () => startEdit(m));

  const del = document.createElement('button');
  del.type = 'button';
  del.textContent = 'Delete';
  del.addEventListener('click', () => deleteMovie(m));

  actionTd.append(edit, ' ', del);

  tr.append(
    posterTd,
    cell(m.movie_name),
    cell(m.movie_length + ' min'),
    cell(m.movie_age_rating),
    cell(m.movie_director),
    cell(m.movie_genres),
    actionTd
  );
  return tr;
}

async function loadMovies() {
  try {
    const res = await fetch(API);
    if (!res.ok) throw new Error();
    const movies = await res.json();
    rows.replaceChildren(...movies.map(renderRow));
    if (movies.length === 0) show('No movies yet. Add the first one below.');
  } catch {
    show('Could not load movies. Check that the server is running.');
  }
}

async function deleteMovie(m) {
  if (!confirm('Delete "' + m.movie_name + '"?')) return;
  const res = await fetch(API + '/' + m.movie_id, { method: 'DELETE' });
  if (res.ok) {
    if (editingId === m.movie_id) resetForm();
    show('Deleted "' + m.movie_name + '".');
    loadMovies();
  } else {
    show('Could not delete the movie.');
  }
}

function startEdit(m) {
  editingId = m.movie_id;
  for (const name of ['movie_name', 'movie_length', 'movie_director', 'movie_genres', 'movie_age_rating', 'movie_poster', 'movie_desc']) {
    form.elements[name].value = m[name] ?? '';
  }
  formTitle.textContent = 'Edit movie';
  submitBtn.textContent = 'Save changes';
  cancelBtn.hidden = false;
  show('');
  form.scrollIntoView({ behavior: 'smooth' });
}

function resetForm() {
  editingId = null;
  form.reset();
  formTitle.textContent = 'Add a movie';
  submitBtn.textContent = 'Add movie';
  cancelBtn.hidden = true;
}

cancelBtn.addEventListener('click', () => {
  resetForm();
  show('');
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  const editing = editingId !== null;

  if (!editing) {
    if (data.movie_age_rating === '') delete data.movie_age_rating;
    if (data.movie_desc === '') delete data.movie_desc;
  }

  const res = await fetch(editing ? API + '/' + editingId : API, {
    method: editing ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });

  if (res.ok) {
    resetForm();
    show(editing ? 'Movie updated.' : 'Movie added.');
    loadMovies();
  } else {
    const err = await res.json().catch(() => ({}));
    show(err.error || (editing ? 'Could not update the movie.' : 'Could not add the movie.'));
  }
});

loadMovies();