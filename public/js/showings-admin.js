const API = '/api/showings';
const MOVIES_API = '/api/movies';
const SCREENS_API = '/api/showings/screens';

const rows = document.getElementById('showing-rows');
const form = document.getElementById('add-form');
const movieSelect = document.getElementById('movie-select');
const venueSelect = document.getElementById('venue-select');
const screenSelect = document.getElementById('screen-select');
const message = document.getElementById('message');
const formTitle = document.getElementById('form-title');
const submitBtn = document.getElementById('submit-btn');
const cancelBtn = document.getElementById('cancel-btn');
const maxTicketsLabel = document.getElementById('max-tickets-label');

let editingId = null;
let allScreens = [];

function show(text) {
  message.textContent = text;
}

function cell(text) {
  const td = document.createElement('td');
  td.textContent = text ?? '';
  return td;
}

function formatDateForInput(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatDateForDisplay(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleString('fi-FI', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

function renderRow(s) {
  const tr = document.createElement('tr');
  const actionTd = document.createElement('td');

  const edit = document.createElement('button');
  edit.type = 'button';
  edit.textContent = 'Edit';
  edit.addEventListener('click', () => startEdit(s));

  const del = document.createElement('button');
  del.type = 'button';
  del.textContent = 'Delete';
  del.addEventListener('click', () => deleteShowing(s));

  actionTd.append(edit, ' ', del);

  const ticketsLeft = s.showing_available_tickets ?? s.showing_max_tickets;

  tr.append(
    cell(s.showings_id),
    cell(s.movie_name),
    cell(s.venue_name),
    cell(s.screen_name),
    cell(formatDateForDisplay(s.showing_date)),
    cell(`${ticketsLeft} / ${s.showing_max_tickets}`),
    cell(s.movie_ticket_price),
    actionTd
  );
  return tr;
}

function updateScreenOptions(venueId, selectedScreenId = null) {
  const matching = allScreens.filter((sc) => String(sc.venue_id) === String(venueId));
  screenSelect.replaceChildren(
    ...matching.map((sc) => {
      const opt = document.createElement('option');
      opt.value = sc.showing_screen_id;
      opt.textContent = `${sc.screen_name} (${sc.seats_max} seats)`;
      return opt;
    })
  );
  if (selectedScreenId) {
    screenSelect.value = selectedScreenId;
  }
}

venueSelect.addEventListener('change', () => {
  updateScreenOptions(venueSelect.value);
});

async function loadMovies() {
  try {
    const res = await fetch(MOVIES_API);
    if (!res.ok) throw new Error();
    const movies = await res.json();
    movieSelect.replaceChildren(
      ...movies.map((m) => {
        const opt = document.createElement('option');
        opt.value = m.movie_id;
        opt.textContent = m.movie_name;
        return opt;
      })
    );
  } catch {
    show('Could not load movies for dropdown.');
  }
}

async function loadScreens() {
  try {
    const res = await fetch(SCREENS_API);
    if (!res.ok) throw new Error();
    allScreens = await res.json();

    const venuesMap = new Map();
    for (const sc of allScreens) {
      if (!venuesMap.has(sc.venue_id)) {
        venuesMap.set(sc.venue_id, `${sc.venue_name} (${sc.city})`);
      }
    }

    venueSelect.replaceChildren(
      ...[...venuesMap.entries()].map(([id, label]) => {
        const opt = document.createElement('option');
        opt.value = id;
        opt.textContent = label;
        return opt;
      })
    );

    if (venueSelect.value) {
      updateScreenOptions(venueSelect.value);
    }
  } catch {
    show('Could not load venues and screens.');
  }
}

async function loadShowings() {
  try {
    const res = await fetch(API);
    if (!res.ok) throw new Error();
    const showings = await res.json();
    rows.replaceChildren(...showings.map(renderRow));
    if (showings.length === 0) show('No showings yet. Add the first one below.');
  } catch {
    show('Could not load showings. Check that the server is running.');
  }
}

async function deleteShowing(s) {
  if (!confirm(`Delete showing for "${s.movie_name}"?`)) return;
  const res = await fetch(API + '/' + s.showings_id, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  if (res.ok) {
    if (editingId === s.showings_id) resetForm();
    show('Showing deleted.');
    loadShowings();
  } else {
    const err = await res.json().catch(() => ({}));
    show(err.error || 'Could not delete the showing.');
  }
}

function startEdit(s) {
  editingId = s.showings_id;
  form.elements.movie_id.value = s.movie_id ?? '';
  venueSelect.value = s.venue_id ?? '';
  updateScreenOptions(s.venue_id, s.showing_screen_id);
  form.elements.showing_date.value = formatDateForInput(s.showing_date);
  form.elements.movie_ticket_price.value = s.movie_ticket_price ?? '';
  form.elements.showing_max_tickets.value = s.showing_max_tickets ?? '';

  maxTicketsLabel.hidden = false;
  formTitle.textContent = 'Edit showing';
  submitBtn.textContent = 'Save changes';
  cancelBtn.hidden = false;
  show('');
  form.scrollIntoView({ behavior: 'smooth' });
}

function resetForm() {
  editingId = null;
  form.reset();
  if (venueSelect.options.length > 0) {
    venueSelect.selectedIndex = 0;
    updateScreenOptions(venueSelect.value);
  }
  maxTicketsLabel.hidden = true;
  formTitle.textContent = 'Add a showing';
  submitBtn.textContent = 'Add showing';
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

  if (data.showing_date) {
    data.showing_date = data.showing_date.replace('T', ' ') + ':00';
  }
  if (!editing) {
    delete data.showing_max_tickets;
  }

  const res = await fetch(editing ? API + '/' + editingId : API, {
    method: editing ? 'PUT' : 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(data),
  });

  if (res.ok) {
    resetForm();
    show(editing ? 'Showing updated.' : 'Showing added.');
    loadShowings();
  } else {
    const err = await res.json().catch(() => ({}));
    show(err.error || (editing ? 'Could not update the showing.' : 'Could not add the showing.'));
  }
});

loadMovies();
loadScreens();
loadShowings();