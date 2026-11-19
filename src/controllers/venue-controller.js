import * as Venue from '../models/venue-model.js';

const REQUIRED = ['city', 'address', 'area_code', 'name'];

function validate(body) {
  const missing = REQUIRED.filter((f) => body[f] === undefined || body[f] === '');
  return missing.length ? `Missing fields: ${missing.join(', ')}` : null;
}

export async function getVenues(req, res) {
  res.json(await Venue.getAllVenues());
}

export async function getVenue(req, res) {
  const venue = await Venue.getVenueById(req.params.id);
  if (!venue) return res.status(404).json({ error: 'Venue not found' });
  res.json(venue);
}

export async function addVenue(req, res) {
  const error = validate(req.body);
  if (error) return res.status(400).json({ error });

  try {
    const id = await Venue.createVenue(req.body);
    const createdVenue = await Venue.getVenueById(id);
    res.status(201).json(createdVenue);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'A venue with this address already exists' });
    }
    res.status(500).json({ error: 'Database error' });
  }
}

export async function updateVenue(req, res) {
  const existing = await Venue.getVenueById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Venue not found' });

  const data = { ...existing, ...req.body };
  const error = validate(data);
  if (error) return res.status(400).json({ error });

  try {
    await Venue.updateVenue(req.params.id, data);
    const updatedVenue = await Venue.getVenueById(req.params.id);
    res.json(updatedVenue);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'A venue with this address already exists' });
    }
    res.status(500).json({ error: 'Database error' });
  }
}

export async function deleteVenue(req, res) {
  const ok = await Venue.deleteVenue(req.params.id);
  if (!ok) return res.status(404).json({ error: 'Venue not found' });
  res.status(204).end();
}