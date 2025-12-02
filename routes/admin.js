const express = require('express');
const { User, Request, Match, Rating } = require('../models');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// All admin routes require admin role
router.use(authenticate);
router.use(authorize('admin'));

// Get platform statistics
router.get('/stats', async (req, res) => {
  try {
    const [
      totalUsers,
      totalRequesters,
      totalVolunteers,
      totalRequests,
      openRequests,
      completedRequests,
      totalMatches,
      totalRatings
    ] = await Promise.all([
      User.count(),
      User.count({ where: { role: 'requester' } }),
      User.count({ where: { role: 'volunteer' } }),
      Request.count(),
      Request.count({ where: { status: 'open' } }),
      Request.count({ where: { status: 'completed' } }),
      Match.count(),
      Rating.count()
    ]);

    res.json({
      stats: {
        totalUsers,
        totalRequesters,
        totalVolunteers,
        totalRequests,
        openRequests,
        completedRequests,
        totalMatches,
        totalRatings
      }
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Verify a user
router.post('/users/:id/verify', async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    await user.update({ isVerified: true });

    res.json({ message: 'User verified successfully', user: user.toJSON() });
  } catch (error) {
    console.error('Error verifying user:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Deactivate a user
router.post('/users/:id/deactivate', async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    await user.update({ isActive: false });

    res.json({ message: 'User deactivated successfully' });
  } catch (error) {
    console.error('Error deactivating user:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all requests (admin view)
router.get('/requests', async (req, res) => {
  try {
    const { status, limit = 100 } = req.query;
    
    const where = {};
    if (status) where.status = status;

    const requests = await Request.findAll({
      where,
      include: [
        { model: User, as: 'requester', attributes: ['id', 'firstName', 'lastName', 'email'] },
        { model: User, as: 'matchedVolunteer', attributes: ['id', 'firstName', 'lastName', 'email'] }
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit)
    });

    res.json({ requests });
  } catch (error) {
    console.error('Error fetching requests:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

