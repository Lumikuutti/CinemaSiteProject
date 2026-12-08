import * as Showing from '../models/showing-model.js';

// Required fields for creating or updating a showing schedule entry
const REQUIRED = ['showing_screen_id', 'showing_date', 'movie_id', 'movie_ticket_price'];

// Verify that all required fields are present and non-empty
function validate(body) {
  const missing = REQUIRED.filter((f) => body[f] === undefined || body[f] === '');
  return missing.length ? `Missing fields: ${missing.join(', ')}` : null;
}

// GET /api/showings/screens - Return all theater screens with venue and capacity details
export async function getScreens(req, res) {
  res.json(await Showing.getAllScreens());
}

// GET /api/showings - Return all scheduled showings
export async function getShowings(req, res) {
  res.json(await Showing.getAllShowings());
}

// GET /api/showings/:id - Return a single showing or 404 if not found
export async function getShowing(req, res) {
  const showing = await Showing.getShowingById(req.params.id);
  if (!showing) return res.status(404).json({ error: 'Showing not found' });
  res.json(showing);
}

// POST /api/showings - Validate payload, create a showing, and return the joined record
export async function addShowing(req, res) {
  const error = validate(req.body);
  if (error) return res.status(400).json({ error });

  try {
    const id = await Showing.createShowing(req.body);
    if (!id) return res.status(400).json({ error: 'Screen is not available' });

    const createdShowing = await Showing.getShowingById(id);
    res.status(201).json(createdShowing);
  } catch (err) {
    // Handle invalid foreign key references for screen or movie IDs
    if (err.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({ error: 'Screen or movie is not available' });
    }
    res.status(500).json({ error: 'Database error' });
  }
}

// PUT /api/showings/:id - Merge updates with existing showing and enforce screen capacity constraints
export async function updateShowing(req, res) {
  const existing = await Showing.getShowingById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Showing not found' });

  const data = { ...existing, ...req.body };
  const error = validate(data);
  if (error) return res.status(400).json({ error });

  try {
    const ok = await Showing.updateShowing(req.params.id, data);
    if (ok === null) return res.status(400).json({ error: 'Screen is not available' });

    const updatedShowing = await Showing.getShowingById(req.params.id);
    res.json(updatedShowing);
  } catch (err) {
    // Reject screen reassignment if already sold tickets exceed the new screen's max seats
    if (err.code === 'CAPACITY_TOO_SMALL') {
      return res.status(400).json({ error: err.message });
    }
    if (err.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({ error: 'Screen or movie is not available' });
    }
    res.status(500).json({ error: 'Database error' });
  }
}

// DELETE /api/showings/:id - Delete a showing unless existing ticket orders reference it
export async function deleteShowing(req, res) {
  try {
    const ok = await Showing.deleteShowing(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Showing not found' });
    res.status(204).end();
  } catch (err) {
    // Orders reference the showing, so the foreign key blocks the delete
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ error: 'Cannot delete a showing that has orders' });
    }
    res.status(500).json({ error: 'Database error' });
  }
}