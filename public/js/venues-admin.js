const API = '/api/venues';
const rows = document.getElementById('venue-rows');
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

function renderRow(v) {
  const tr = document.createElement('tr');

  const actionTd = document.createElement('td');

  const edit = document.createElement('button');
  edit.type = 'button';
  edit.textContent = 'Edit';
  edit.addEventListener('click', () => startEdit(v));

  const del = document.createElement('button');
  del.type = 'button';
  del.textContent = 'Delete';
  del.addEventListener('click', () => deleteVenue(v));

  actionTd.append(edit, ' ', del);

  tr.append(
    cell(v.venue_id),
    cell(v.name),
    cell(v.city),
    cell(v.address),
    cell(v.area_code),
    actionTd
  );
  return tr;
}

async function loadVenues() {
  try {
    const res = await fetch(API);
    if (!res.ok) throw new Error();
    const venues = await res.json();
    rows.replaceChildren(...venues.map(renderRow));
    if (venues.length === 0) show('No venues yet. Add the first one below.');
  } catch {
    show('Could not load venues. Check that the server is running.');
  }
}

async function deleteVenue(v) {
  if (!confirm('Delete "' + v.name + '"?')) return;
  const res = await fetch(API + '/' + v.venue_id, { method: 'DELETE' });
  if (res.ok) {
    if (editingId === v.venue_id) resetForm();
    show('Deleted "' + v.name + '".');
    loadVenues();
  } else {
    show('Could not delete the venue.');
  }
}

function startEdit(v) {
  editingId = v.venue_id;
  for (const name of ['name', 'city', 'address', 'area_code']) {
    form.elements[name].value = v[name] ?? '';
  }
  formTitle.textContent = 'Edit venue';
  submitBtn.textContent = 'Save changes';
  cancelBtn.hidden = false;
  show('');
  form.scrollIntoView({ behavior: 'smooth' });
}

function resetForm() {
  editingId = null;
  form.reset();
  formTitle.textContent = 'Add a venue';
  submitBtn.textContent = 'Add venue';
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

  const res = await fetch(editing ? API + '/' + editingId : API, {
    method: editing ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });

  if (res.ok) {
    resetForm();
    show(editing ? 'Venue updated.' : 'Venue added.');
    loadVenues();
  } else {
    const err = await res.json().catch(() => ({}));
    show(err.error || (editing ? 'Could not update the venue.' : 'Could not add the venue.'));
  }
});

loadVenues();