import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getAnalysts = asyncHandler(async (req, res) => {
  const analysts = await User.find({ role: 'SOC_ANALYST', isActive: true }).select(
    'name email department'
  );
  res.json({ success: true, data: analysts });
});
