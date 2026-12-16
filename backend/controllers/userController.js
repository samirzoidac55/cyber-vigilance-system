import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getAnalysts = asyncHandler(async (req, res) => {
  const analysts = await User.find({ role: 'SOC_ANALYST', isActive: true }).select('name email department');
  res.json({ success: true, data: analysts });
});

export const getUsers = asyncHandler(async (req, res) => {
  const { page = 1, limit = 15, role, isActive, search } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (isActive !== undefined && isActive !== '') filter.isActive = isActive === 'true';
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }
  const skip = (Number(page) - 1) * Number(limit);
  const [users, total] = await Promise.all([
    User.find(filter).select('-password -refreshToken').sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
    User.countDocuments(filter),
  ]);
  res.json({
    success: true,
    data: users,
    meta: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / Number(limit)) },
  });
});

export const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role = 'VIEWER', department } = req.body;
  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) {
    res.status(400);
    throw new Error('Cet email est déjà utilisé');
  }
  const user = await User.create({ name, email, password, role, department });
  res.status(201).json({ success: true, data: { _id: user._id, name: user.name, email: user.email, role: user.role } });
});

export const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-password -refreshToken');
  if (!user) {
    res.status(404);
    throw new Error('Utilisateur non trouvé');
  }
  res.json({ success: true, data: user });
});

export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error('Utilisateur non trouvé');
  }
  await user.deleteOne();
  res.json({ success: true, message: 'Utilisateur supprimé' });
});

export const updateUser = asyncHandler(async (req, res) => {
  const { name, email, role, department, isActive } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error('Utilisateur non trouvé');
  }
  if (name !== undefined) user.name = name;
  if (email !== undefined) user.email = email;
  if (role !== undefined) user.role = role;
  if (department !== undefined) user.department = department;
  if (isActive !== undefined) user.isActive = isActive;
  await user.save({ validateBeforeSave: false });
  res.json({ success: true, data: { _id: user._id, name: user.name, email: user.email, role: user.role, department: user.department, isActive: user.isActive } });
});
