import express from 'express';
import {
  getAllUsers,
  getUserById,
  updateUserRole,
  getSystemStatistics,
  searchUsers,
  bulkAddTeams,
} from '../controllers/adminController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = express.Router();

// All admin routes require authentication
router.use(requireAuth);

// User Management
router.get('/users', getAllUsers);
router.get('/users/search', searchUsers);
router.get('/users/:id', getUserById);
router.put('/users/:id/role', updateUserRole);

// Statistics
router.get('/statistics', getSystemStatistics);

// Tournament Management
router.get('/tournaments', async (req, res) => {
  try {
    const Tournament = (await import('../models/tournament.js')).default;
    const { status, search, page = 1, limit = 20 } = req.query;
    const query = {};
    if (status && status !== 'all') query.status = status;
    if (search) query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { game: { $regex: search, $options: 'i' } },
    ];
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [tournaments, total] = await Promise.all([
      Tournament.find(query)
        .populate('organizer', 'fullName email collegeId department')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Tournament.countDocuments(query),
    ]);
    res.json({ success: true, data: { tournaments, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) } });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch tournaments' });
  }
});

router.post('/tournaments/:id/bulk-teams', bulkAddTeams);

export default router;
