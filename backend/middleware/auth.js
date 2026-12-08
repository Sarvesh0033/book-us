import jwt from 'jsonwebtoken';

const getJwtSecret = () => {
  if (process.env.JWT_SECRET) {
    return process.env.JWT_SECRET;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be set in production');
  }
  return 'bookme-dev-secret-change-in-prod';
};

export const signUserToken = (user) => {
  return jwt.sign(
    { id: String(user._id), email: user.email, role: 'user' },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
};

export const signAdminToken = (email) => {
  return jwt.sign(
    { email, role: 'admin' },
    getJwtSecret(),
    { expiresIn: '1d' }
  );
};

export const auth = (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';

  if (!token) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (!decoded?.id) {
      return res.status(401).json({ message: 'Invalid authentication token' });
    }
    req.user = { id: decoded.id, email: decoded.email };
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};

export const adminAuth = (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';

  if (!token) {
    return res.status(401).json({ message: 'Admin authentication required' });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (decoded?.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }
    req.admin = { email: decoded.email };
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired admin token' });
  }
};

export default auth;
