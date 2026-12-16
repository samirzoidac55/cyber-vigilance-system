import User from '../models/User.js';
import { generateAccessToken, generateRefreshToken } from '../utils/generateToken.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import jwt from 'jsonwebtoken';
import config from '../config/config.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    res.status(400);
    throw new Error('Un compte avec cet email existe déjà');
  }

  // ADMIN ne peut pas être défini à l'inscription — uniquement via la console admin
  const allowedRole = ['SOC_ANALYST', 'VIEWER'].includes(role) ? role : 'VIEWER';
  const user = await User.create({ name, email, password, role: allowedRole });

  const token = generateAccessToken(user._id, user.role);
  const refreshToken = generateRefreshToken(user._id);
  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });

  res.status(201).json({
    success: true,
    data: { user: { id: user._id, name: user.name, email: user.email, role: user.role }, token, refreshToken },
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
    throw new Error('Compte désactivé');
  }

  user.lastLogin = new Date();
  const refreshToken = generateRefreshToken(user._id);
  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });

  const token = generateAccessToken(user._id, user.role);

  res.json({
    success: true,
    data: {
      user: { id: user._id, name: user.name, email: user.email, role: user.role, department: user.department, avatar: user.avatar },
      token,
      refreshToken,
    },
  });
});

export const logout = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user.id, { refreshToken: '' });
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
    throw new Error('Token invalide');
  }

  const newToken = generateAccessToken(user._id, user.role);
  res.json({ success: true, data: { token: newToken } });
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  res.json({ success: true, data: user });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, department, avatar } = req.body;
  const user = await User.findByIdAndUpdate(req.user.id, { name, department, avatar }, { new: true, runValidators: true });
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
  res.json({ success: true, data: { token } });
});
