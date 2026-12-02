import jwt from 'jsonwebtoken';

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Login required' });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { user_id: payload.user_id, user_role: payload.user_role };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function requireAdmin(req, res, next) {
    requireAuth(req, res, () => {
        if(req.user.user_role !== 'admin') {
            return res.status(403).json({ error: 'Admins only'});
        } 
        next();
    });
}

export function requireSelfOrAdmin(req, res, next) {
  const isSelf = String(req.user.user_id) === req.params.id;
  if (req.user.user_role === 'admin' || isSelf) return next();
  res.status(403).json({ error: 'Not allowed' });
}