import User from '../models/User.js';
import { generateAccessToken, generateRefreshToken } from '../utils/generateToken.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { logAudit } from '../utils/auditLogger.js';
import jwt from 'jsonwebtoken';
import config from '../config/config.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    res.status(400);
    throw new Error('Un compte avec cet email existe déjà');
  }

  const allowedRole = ['ADMIN', 'SOC_ANALYST', 'VIEWER'].includes(role) ? role : 'VIEWER';
  const user = await User.create({ name, email, password, role: allowedRole });

  const token = generateAccessToken(user._id, user.role);
  const refreshToken = generateRefreshToken(user._id);
  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });

  await logAudit({ userId: user._id, userName: user.name, action: 'USER_CREATED', target: user.email, ipAddress: req.ip });

  res.status(201).json({
    success: true,
    data: {
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
      token,
      refreshToken,
    },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400);
    throw new Error('Email et mot de passe requis');
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    res.status(401);
    throw new Error('Identifiants invalides');
  }
  if (!user.isActive) {
    res.status(401);
    throw new Error("Compte désactivé. Contactez l'administrateur");
  }

  user.lastLogin = new Date();
  const refreshToken = generateRefreshToken(user._id);
  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });

  const token = generateAccessToken(user._id, user.role);
  await logAudit({ userId: user._id, userName: user.name, action: 'LOGIN', ipAddress: req.ip, userAgent: req.get('User-Agent') });

  res.json({
    success: true,
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        avatar: user.avatar,
      },
      token,
      refreshToken,
    },
  });
});

export const logout = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user.id, { refreshToken: '' });
  await logAudit({ userId: req.user.id, userName: req.user.name, action: 'LOGOUT', ipAddress: req.ip });
  res.json({ success: true, data: {} });
});

export const refreshToken = asyncHandler(async (req, res) => {
  const { refreshToken: token } = req.body;
  if (!token) {
    res.status(401);
    throw new Error('Refresh token requis');
  }

  const decoded = jwt.verify(token, config.jwtRefreshSecret);
  const user = await User.findById(decoded.id).select('+refreshToken');
  if (!user || user.refreshToken !== token) {
    res.status(401);
    throw new Error('Refresh token invalide');
  }

  const newAccessToken = generateAccessToken(user._id, user.role);
  res.json({ success: true, data: { token: newAccessToken } });
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  res.json({ success: true, data: user });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, department, avatar } = req.body;
  const user = await User.findByIdAndUpdate(
    req.user.id,
    { name, department, avatar },
    { new: true, runValidators: true }
  );
  res.json({ success: true, data: user });
});

export const updatePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user.id).select('+password');
  if (!(await user.matchPassword(currentPassword))) {
    res.status(401);
    throw new Error('Mot de passe actuel incorrect');
  }
  user.password = newPassword;
  await user.save();
  const token = generateAccessToken(user._id, user.role);
  res.json({ success: true, data: { token, message: 'Mot de passe modifié avec succès' } });
});

export const getUsers = asyncHandler(async (req, res) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const skip = (page - 1) * limit;
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';
  const [users, total] = await Promise.all([
    User.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }),
    User.countDocuments(filter),
  ]);
  res.json({
    success: true,
    data: users,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
});

export const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error('Utilisateur non trouvé');
  }
  res.json({ success: true, data: user });
});

export const updateUser = asyncHandler(async (req, res) => {
  const { role, isActive, department } = req.body;
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { role, isActive, department },
    { new: true }
  );
  if (!user) {
    res.status(404);
    throw new Error('Utilisateur non trouvé');
  }
  await logAudit({
    userId: req.user.id,
    userName: req.user.name,
    action: 'USER_UPDATED',
    target: user.email,
    details: `Role: ${role}, Active: ${isActive}`,
    ipAddress: req.ip,
  });
  res.json({ success: true, data: user });
});

export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
  if (!user) {
    res.status(404);
    throw new Error('Utilisateur non trouvé');
  }
  await logAudit({
    userId: req.user.id,
    userName: req.user.name,
    action: 'USER_DELETED',
    target: user.email,
    ipAddress: req.ip,
  });
  res.json({ success: true, data: {} });
});
