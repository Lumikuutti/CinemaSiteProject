export async function updateShowing(id, s) {
  const [screens] = await pool.query(
    'SELECT seats_max FROM Showing_Screens WHERE showing_screen_id = ?',
    [s.showing_screen_id]
  );
  if (!screens[0]) return null;

  const [currentRows] = await pool.query(
    'SELECT showing_max_tickets, showing_available_tickets FROM Showings WHERE showings_id = ?',
    [id]
  );
  if (!currentRows[0]) return false;

  const current = currentRows[0];
  const available = current.showing_available_tickets ?? current.showing_max_tickets;
  const soldTickets = Math.max(0, current.showing_max_tickets - available);
  const newMaxTickets = screens[0].seats_max;

  if (newMaxTickets < soldTickets) {
    const err = new Error(`Cannot switch to a screen with ${newMaxTickets} seats because ${soldTickets} tickets are already sold.`);
    err.code = 'SCREEN_TOO_SMALL';
    throw err;
  }

  const newAvailableTickets = newMaxTickets - soldTickets;

  const [result] = await pool.query(
    `UPDATE Showings
     SET showing_screen_id = ?, showing_date = ?, showing_max_tickets = ?, showing_available_tickets = ?, movie_id = ?, movie_ticket_price = ?
     WHERE showings_id = ?`,
    [s.showing_screen_id, s.showing_date, newMaxTickets, newAvailableTickets, s.movie_id, s.movie_ticket_price, id]
  );
  return result.affectedRows > 0;
}