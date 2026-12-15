import jwt from 'jsonwebtoken';
import config from '../config/config.js';

export const generateAccessToken = (userId, role) =>
  jwt.sign({ id: userId, role }, config.jwtSecret, { expiresIn: config.jwtExpire });

export const generateRefreshToken = (userId) =>
  jwt.sign({ id: userId }, config.jwtRefreshSecret, { expiresIn: config.jwtRefreshExpire });
