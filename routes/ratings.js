const express = require('express');
const { body, validationResult } = require('express-validator');
const { Rating, Request, User } = require('../models');
const { authenticate } = require('../middleware/auth');
const { notifyRatingReceived } = require('../utils/notifications');
const { Sequelize } = require('sequelize');

const router = express.Router();

// Create a rating
router.post('/', authenticate, [
  body('requestId').notEmpty(),
  body('ratedUserId').notEmpty(),
  body('rating').isInt({ min: 1, max: 5 }),
  body('comment').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { requestId, ratedUserId, rating, comment } = req.body;

    // Verify request exists and is completed
    const request = await Request.findByPk(requestId);
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    if (request.status !== 'completed') {
      return res.status(400).json({ message: 'Can only rate completed requests' });
    }

    // Verify user has access to this request
    const hasAccess = request.requesterId === req.user.id || 
                     request.matchedVolunteerId === req.user.id;

    if (!hasAccess) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Verify rated user is part of this request
    if (ratedUserId !== request.requesterId && ratedUserId !== request.matchedVolunteerId) {
      return res.status(400).json({ message: 'Invalid user to rate' });
    }

    // Can't rate yourself
    if (ratedUserId === req.user.id) {
      return res.status(400).json({ message: 'Cannot rate yourself' });
    }

    // Check if already rated
    const existingRating = await Rating.findOne({
      where: { requestId, raterId: req.user.id }
    });

    if (existingRating) {
      return res.status(400).json({ message: 'You have already rated this request' });
    }

    const ratingRecord = await Rating.create({
      requestId,
      raterId: req.user.id,
      ratedUserId,
      rating,
      comment
    });

    // Update user's reputation score
    const allRatings = await Rating.findAll({
      where: { ratedUserId },
      attributes: [
        [Sequelize.fn('AVG', Sequelize.col('rating')), 'avgRating'],
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'totalRatings']
      ],
      raw: true
    });

    const avgRating = parseFloat(allRatings[0]?.avgRating || 0);
    const totalRatings = parseInt(allRatings[0]?.totalRatings || 0);

    await User.update(
      { reputationScore: avgRating, totalRatings },
      { where: { id: ratedUserId } }
    );

    // Notify rated user
    await notifyRatingReceived(ratedUserId, requestId, rating);

    res.status(201).json({
      message: 'Rating submitted successfully',
      rating: ratingRecord
    });
  } catch (error) {
    console.error('Error creating rating:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get ratings for a user
router.get('/user/:userId', authenticate, async (req, res) => {
  try {
    const ratings = await Rating.findAll({
      where: { ratedUserId: req.params.userId },
      include: [
        { model: User, as: 'rater', attributes: ['id', 'firstName', 'lastName'] },
        { model: Request, as: 'request', attributes: ['id', 'title'] }
      ],
      order: [['createdAt', 'DESC']],
      limit: 50
    });

    res.json({ ratings });
  } catch (error) {
    console.error('Error fetching ratings:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

