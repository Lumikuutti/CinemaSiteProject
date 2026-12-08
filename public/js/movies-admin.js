// Endpoint and DOM references for movie management table and form
const API = '/api/movies';
const rows = document.getElementById('movie-rows');
const form = document.getElementById('add-form');
const message = document.getElementById('message');
const formTitle = document.getElementById('form-title');
const submitBtn = document.getElementById('submit-btn');
const cancelBtn = document.getElementById('cancel-btn');
const posterInput = document.getElementById('poster-input');
const posterBtn = document.getElementById('poster-btn');
const posterName = document.getElementById('poster-name');

// Tracks the ID of the movie currently being edited (null when creating a new one)
let editingId = null;

// Helper for i18n translations with a fallback string
function tr(key, fallback) {
  return window.i18n ? window.i18n.t(key, fallback) : fallback;
}

// Display status or error feedback to the admin
function show(text) {
  message.textContent = text;
}

// Create a table cell with safe text content
function cell(text) {
  const td = document.createElement('td');
  td.textContent = text ?? '';
  return td;
}

// Build a table row for a movie with poster thumbnail and Edit/Delete actions
function renderRow(m) {
  const trEl = document.createElement('tr');

  const posterTd = document.createElement('td');
  const img = document.createElement('img');
  img.src = m.movie_poster;
  img.alt = '';
  img.width = 40;
  posterTd.appendChild(img);

  const actionTd = document.createElement('td');

  const edit = document.createElement('button');
  edit.type = 'button';
  edit.textContent = tr('common.edit', 'Edit');
  edit.addEventListener('click', () => startEdit(m));

  const del = document.createElement('button');
  del.type = 'button';
  del.textContent = tr('common.delete', 'Delete');
  del.addEventListener('click', () => deleteMovie(m));

  actionTd.append(edit, ' ', del);

  trEl.append(
    posterTd,
    cell(m.movie_name),
    cell(`${m.movie_length} min`),
    cell(m.movie_age_rating),
    cell(m.movie_director),
    cell(m.movie_genres),
    actionTd
  );
  return trEl;
}

// Fetch all movies from the API and populate the admin table
async function loadMovies() {
  try {
    const res = await fetch(API);
    if (!res.ok) throw new Error();
    const movies = await res.json();
    rows.replaceChildren(...movies.map(renderRow));
    if (movies.length === 0) show(tr('adminMovies.empty', 'No movies yet. Add the first one below.'));
  } catch {
    show(tr('adminMovies.loadError', 'Could not load movies. Check that the server is running.'));
  }
}

// Delete a movie after confirmation; blocks deletion if showings still reference it
async function deleteMovie(m) {
  if (!confirm(`${tr('adminMovies.confirmDelete', 'Delete')} "${m.movie_name}"?`)) return;
  const res = await fetch(`${API}/${m.movie_id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  if (res.ok) {
    // Reset form if the deleted movie was open for editing
    if (editingId === m.movie_id) resetForm();
    show(`${tr('adminMovies.deleted', 'Deleted')} "${m.movie_name}".`);
    loadMovies();
  } else {
    const err = await res.json().catch(() => ({}));
    // Handle foreign-key conflict when movie has linked showings
    if (res.status === 409 || err.code === 'MOVIE_HAS_SHOWINGS') {
      show(
        tr(
          'adminMovies.hasShowingsError',
          'A movie that already has showings cannot be deleted.'
        )
      );
    } else {
      show(err.error || tr('adminMovies.deleteError', 'Could not delete the movie.'));
    }
  }
}

// Trigger hidden file input when custom poster button is clicked
posterBtn.addEventListener('click', () => posterInput.click());

// Update displayed filename or fallback status when poster selection changes
posterInput.addEventListener('change', () => {
  const file = posterInput.files[0];
  posterName.textContent = file
    ? file.name
    : editingId !== null
      ? tr('adminMovies.keepingPoster', 'Keeping current poster')
      : tr('common.noFileChosen', 'No file chosen');
});

// Switch form into edit mode and pre-fill fields with the selected movie's data
function startEdit(m) {
  editingId = m.movie_id;
  for (const name of ['movie_name', 'movie_length', 'movie_director', 'movie_genres', 'movie_age_rating', 'movie_desc']) {
    form.elements[name].value = m[name] ?? '';
  }
  posterInput.value = '';
  posterName.textContent = tr('adminMovies.keepingPoster', 'Keeping current poster');
  formTitle.textContent = tr('adminMovies.editTitle', 'Edit movie');
  submitBtn.textContent = tr('common.saveChanges', 'Save changes');
  cancelBtn.hidden = false;
  show(tr('adminMovies.replacePosterHint', 'Choose a new poster only if you want to replace the current one.'));
  form.scrollIntoView({ behavior: 'smooth' });
}

// Restore form back to create-new-movie mode
function resetForm() {
  editingId = null;
  form.reset();
  posterName.textContent = tr('common.noFileChosen', 'No file chosen');
  formTitle.textContent = tr('adminMovies.addTitle', 'Add a movie');
  submitBtn.textContent = tr('adminMovies.addBtn', 'Add movie');
  cancelBtn.hidden = true;
}

cancelBtn.addEventListener('click', () => {
  resetForm();
  show('');
});

// Submit FormData (including file upload) via POST when adding or PUT when editing
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const editing = editingId !== null;

  // Poster file is required only when creating a new movie
  if (!editing && posterInput.files.length === 0) {
    show(tr('adminMovies.choosePosterError', 'Please choose a poster image.'));
    return;
  }

  const res = await fetch(editing ? `${API}/${editingId}` : API, {
    method: editing ? 'PUT' : 'POST',
    headers: authHeaders(),
    body: new FormData(form),
  });

  if (res.ok) {
    resetForm();
    show(editing ? tr('adminMovies.updated', 'Movie updated.') : tr('adminMovies.added', 'Movie added.'));
    loadMovies();
  } else {
    const err = await res.json().catch(() => ({}));
    show(
      err.error ||
        (editing
          ? tr('adminMovies.updateError', 'Could not update the movie.')
          : tr('adminMovies.addError', 'Could not add the movie.'))
    );
  }
});

// Re-render table labels when language changes
window.addEventListener('language-changed', loadMovies);

// Initial load
loadMovies();