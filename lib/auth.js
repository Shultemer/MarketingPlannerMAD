import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  console.error('FATAL: JWT_SECRET env variable is not set');
}

/**
 * Verifies the Bearer token from the Authorization header.
 * Returns the decoded payload or throws an error.
 */
export function verifyToken(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    const err = new Error('No autorizado — token requerido');
    err.status = 401;
    throw err;
  }
  const token = authHeader.split(' ')[1];
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (e) {
    const err = new Error('Token inválido o expirado');
    err.status = 401;
    throw err;
  }
}

/**
 * Higher-order wrapper that enforces authentication on any API route.
 * Usage: export default withAuth(async (req, res, user) => { ... })
 * Optional: withAuth(handler, 'admin') to require a specific role.
 */
export function withAuth(handler, requiredRole = null) {
  return async function (req, res) {
    try {
      const user = verifyToken(req);
      if (requiredRole && user.role !== requiredRole) {
        return res.status(403).json({ error: 'Acceso denegado — permisos insuficientes' });
      }
      return handler(req, res, user);
    } catch (err) {
      return res.status(err.status || 401).json({ error: err.message });
    }
  };
}

/**
 * Require admin role specifically.
 */
export function withAdmin(handler) {
  return withAuth(handler, 'admin');
}
