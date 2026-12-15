import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import config from '../config/config.js';

// Protect routes — verify JWT and attach user to request
export const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, error: 'Accès non autorisé. Token manquant.' });
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(401).json({ success: false, error: 'Utilisateur introuvable.' });
    }

    if (!user.isActive) {
      return res.status(401).json({ success: false, error: 'Compte désactivé.' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, error: 'Token invalide ou expiré.' });
  }
};

// Authorize by role — must be used after protect
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: `Rôle '${req.user.role}' non autorisé à accéder à cette ressource.`,
      });
    }
    next();
  };
};

// Wrap async route handlers to catch errors
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
