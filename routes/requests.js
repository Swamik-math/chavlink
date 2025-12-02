const express = require('express');
const { body, validationResult } = require('express-validator');
const { Request, User, Match } = require('../models');
const { authenticate, authorize } = require('../middleware/auth');
const { createMatches } = require('../utils/matching');
const { notifyNewMatch } = require('../utils/notifications');

const router = express.Router();

// Create a help request
router.post('/', authenticate, [
  body('title').trim().notEmpty(),
  body('description').trim().notEmpty(),
  body('category').isIn(['errands', 'home_help', 'tutoring', 'companionship', 'transport', 'emergency', 'other']),
  body('address').trim().notEmpty(),
  body('latitude').isFloat(),
  body('longitude').isFloat()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Only requesters can create requests
    if (req.user.role !== 'requester' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only requesters can create help requests' });
    }

    const requestData = {
      ...req.body,
      requesterId: req.user.id
    };

    const request = await Request.create(requestData);

    // Find and create matches
    const matches = await createMatches(request.id);

    // Notify matched volunteers
    for (const match of matches) {
      await notifyNewMatch(match.volunteerId, request.id, request.title);
    }

    res.status(201).json({
      message: 'Request created successfully',
      request,
      matchesCount: matches.length
    });
  } catch (error) {
    console.error('Error creating request:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all requests (with filters)
router.get('/', authenticate, async (req, res) => {
  try {
    const { status, category, requesterId, volunteerId } = req.query;
    
    const where = {};
    if (status) where.status = status;
    if (category) where.category = category;
    if (requesterId) where.requesterId = requesterId;

    let include = [
      { model: User, as: 'requester', attributes: ['id', 'firstName', 'lastName', 'email', 'phone'] }
    ];

    // If volunteer is viewing, include match info
    if (req.user.role === 'volunteer' || volunteerId) {
      include.push({
        model: Match,
        as: 'matches',
        where: volunteerId ? { volunteerId } : { volunteerId: req.user.id },
        required: false,
        include: [{ model: User, as: 'volunteer', attributes: ['id', 'firstName', 'lastName'] }]
      });
    }

    const requests = await Request.findAll({
      where,
      include,
      order: [['createdAt', 'DESC']],
      limit: 50
    });

    res.json({ requests });
  } catch (error) {
    console.error('Error fetching requests:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get single request
router.get('/:id', authenticate, async (req, res) => {
  try {
    const request = await Request.findByPk(req.params.id, {
      include: [
        { model: User, as: 'requester', attributes: { exclude: ['password'] } },
        { model: User, as: 'matchedVolunteer', attributes: { exclude: ['password'] } },
        { model: Match, as: 'matches', include: [{ model: User, as: 'volunteer', attributes: ['id', 'firstName', 'lastName', 'reputationScore'] }] }
      ]
    });

    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    res.json({ request });
  } catch (error) {
    console.error('Error fetching request:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update request
router.put('/:id', authenticate, async (req, res) => {
  try {
    const request = await Request.findByPk(req.params.id);
    
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    // Only requester or admin can update
    if (request.requesterId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Don't allow updating if already matched or completed
    if (['matched', 'in_progress', 'completed'].includes(request.status)) {
      return res.status(400).json({ message: 'Cannot update request in current status' });
    }

    const allowedFields = ['title', 'description', 'category', 'urgency', 'address', 'latitude', 'longitude', 
                          'preferredDate', 'preferredTimeStart', 'preferredTimeEnd', 'requiredSkills', 'specialInstructions'];
    
    const updates = {};
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    await request.update(updates);

    res.json({ message: 'Request updated successfully', request });
  } catch (error) {
    console.error('Error updating request:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Cancel request
router.post('/:id/cancel', authenticate, async (req, res) => {
  try {
    const request = await Request.findByPk(req.params.id);
    
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    if (request.requesterId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    await request.update({ status: 'cancelled' });
    await Match.update({ status: 'cancelled' }, { where: { requestId: request.id } });

    res.json({ message: 'Request cancelled successfully' });
  } catch (error) {
    console.error('Error cancelling request:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

