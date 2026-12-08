import * as Order from '../models/order-model.js';

// Validate that a parameter or payload value is a positive integer ID
function isId(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0;
}

// Authorize access if the requester is an admin or the owner of the target resource
function isSelfOrAdmin(req, userId) {
  return req.user.user_role === 'admin' || String(req.user.user_id) === String(userId);
}

// Map domain-specific OrderError instances and SQL foreign key errors to HTTP status codes
function handleError(res, err) {
  if (err instanceof Order.OrderError) {
    return res.status(err.status).json({ error: err.message });
  }
  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({ error: 'User or showing does not exist' });
  }
  console.error(err);
  res.status(500).json({ error: 'Database error' });
}

// GET /api/orders - Return all orders (admin route)
export async function getOrders(req, res) {
  try {
    res.json(await Order.getAllOrders());
  } catch (err) {
    handleError(res, err);
  }
}

// GET /api/orders/user/:userId - Return orders belonging to the authenticated user or requested by an admin
export async function getUserOrders(req, res) {
  if (!isId(req.params.userId)) return res.status(400).json({ error: 'Invalid user id' });
  if (!isSelfOrAdmin(req, req.params.userId)) return res.status(403).json({ error: 'Not allowed' });
  try {
    res.json(await Order.getOrdersByUser(req.params.userId));
  } catch (err) {
    handleError(res, err);
  }
}

// GET /api/orders/:id - Return a single order if owned by the requester or requested by an admin
export async function getOrder(req, res) {
  try {
    const order = await Order.getOrderById(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    if (!isSelfOrAdmin(req, order.user_id)) return res.status(403).json({ error: 'Not allowed' });
    res.json(order);
  } catch (err) {
    handleError(res, err);
  }
}

// GET /api/orders/availability/:showingId - Return remaining and maximum ticket counts for a showing
export async function getAvailability(req, res) {
  try {
    const availability = await Order.getAvailability(req.params.showingId);
    if (!availability) return res.status(404).json({ error: 'Showing not found' });
    res.json(availability);
  } catch (err) {
    handleError(res, err);
  }
}

// POST /api/orders - Create a ticket order bound to the authenticated user's JWT ID
export async function addOrder(req, res) {
  // The buyer is always the logged-in user (from the token), never taken from the request body
  const { showings_id } = req.body;
  if (!isId(showings_id)) {
    return res.status(400).json({ error: 'Missing or invalid field: showings_id' });
  }

  try {
    const id = await Order.createOrder(Number(req.user.user_id), Number(showings_id));
    res.status(201).json(await Order.getOrderById(id));
  } catch (err) {
    handleError(res, err);
  }
}

// PUT /api/orders/:id - Reassign an order's user or showing (admin route)
export async function updateOrder(req, res) {
  try {
    const existing = await Order.getOrderById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Order not found' });

    const data = {
      user_id: existing.user_id,
      showings_id: existing.showings_id,
      ...req.body,
    };
    if (!isId(data.user_id) || !isId(data.showings_id)) {
      return res.status(400).json({ error: 'Invalid user_id or showings_id' });
    }

    await Order.updateOrder(req.params.id, {
      user_id: Number(data.user_id),
      showings_id: Number(data.showings_id),
    });
    res.json(await Order.getOrderById(req.params.id));
  } catch (err) {
    handleError(res, err);
  }
}

// DELETE /api/orders/:id - Cancel/delete an order if owned by the requester or requested by an admin
export async function deleteOrder(req, res) {
  try {
    const existing = await Order.getOrderById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Order not found' });
    if (!isSelfOrAdmin(req, existing.user_id)) {
      return res.status(403).json({ error: 'Not allowed' });
    }

    await Order.deleteOrder(req.params.id);
    res.status(204).end();
  } catch (err) {
    handleError(res, err);
  }
}