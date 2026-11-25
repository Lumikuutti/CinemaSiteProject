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
    if (err.code === 'SCREEN_TOO_SMALL') {
      return res.status(400).json({ error: err.message });
    }
    if (err.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({ error: 'Screen or movie is not available' });
    }
    res.status(500).json({ error: 'Database error' });
  }
}