const express = require('express');
const { Sequelize } = require('sequelize');
const { Match, Request, User } = require('../models');
const { authenticate } = require('../middleware/auth');
const { notifyRequestAccepted } = require('../utils/notifications');

const router = express.Router();

// Get matches for a request
router.get('/request/:requestId', authenticate, async (req, res) => {
  try {
    const matches = await Match.findAll({
      where: { requestId: req.params.requestId },
      include: [
        { model: User, as: 'volunteer', attributes: { exclude: ['password'] } },
        { model: Request, as: 'request' }
      ],
      order: [['distance', 'ASC']]
    });

    res.json({ matches });
  } catch (error) {
    console.error('Error fetching matches:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get matches for a volunteer
router.get('/volunteer/:volunteerId', authenticate, async (req, res) => {
  try {
    // Volunteers can only see their own matches (unless admin)
    if (req.user.id !== req.params.volunteerId && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const matches = await Match.findAll({
      where: { volunteerId: req.params.volunteerId },
      include: [
        { model: Request, as: 'request', include: [{ model: User, as: 'requester', attributes: ['id', 'firstName', 'lastName', 'phone'] }] }
      ],
      order: [['createdAt', 'DESC']]
    });

    res.json({ matches });
  } catch (error) {
    console.error('Error fetching matches:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Accept a match (volunteer accepts a request)
router.post('/:matchId/accept', authenticate, async (req, res) => {
  try {
    const match = await Match.findByPk(req.params.matchId, {
      include: [{ model: Request, as: 'request' }]
    });

    if (!match) {
      return res.status(404).json({ message: 'Match not found' });
    }

    // Only the matched volunteer can accept
    if (match.volunteerId !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (match.status !== 'pending') {
      return res.status(400).json({ message: 'Match is not in pending status' });
    }

    // Check if request is still open
    if (match.request.status !== 'open') {
      return res.status(400).json({ message: 'Request is no longer available' });
    }

    // Update match status
    await match.update({
      status: 'accepted',
      acceptedAt: new Date()
    });

    // Update request status
    await match.request.update({
      status: 'matched',
      matchedVolunteerId: match.volunteerId,
      matchedAt: new Date()
    });

    // Reject all other matches for this request
    await Match.update(
      { status: 'rejected' },
      {
        where: {
          requestId: match.requestId,
          id: { [Sequelize.Op.ne]: match.id }
        }
      }
    );

    // Notify requester
    await notifyRequestAccepted(
      match.request.requesterId,
      match.volunteerId,
      match.requestId,
      match.request.title
    );

    res.json({ message: 'Request accepted successfully', match });
  } catch (error) {
    console.error('Error accepting match:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Reject a match
router.post('/:matchId/reject', authenticate, async (req, res) => {
  try {
    const match = await Match.findByPk(req.params.matchId);

    if (!match) {
      return res.status(404).json({ message: 'Match not found' });
    }

    if (match.volunteerId !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await match.update({ status: 'rejected' });

    res.json({ message: 'Match rejected successfully' });
  } catch (error) {
    console.error('Error rejecting match:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Start task (volunteer marks task as in progress)
router.post('/:matchId/start', authenticate, async (req, res) => {
  try {
    const match = await Match.findByPk(req.params.matchId, {
      include: [{ model: Request, as: 'request' }]
    });

    if (!match) {
      return res.status(404).json({ message: 'Match not found' });
    }

    if (match.volunteerId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (match.status !== 'accepted') {
      return res.status(400).json({ message: 'Match must be accepted first' });
    }

    await match.update({ status: 'in_progress' });
    await match.request.update({ status: 'in_progress' });

    res.json({ message: 'Task started', match });
  } catch (error) {
    console.error('Error starting task:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Complete task
router.post('/:matchId/complete', authenticate, async (req, res) => {
  try {
    const match = await Match.findByPk(req.params.matchId, {
      include: [{ model: Request, as: 'request' }]
    });

    if (!match) {
      return res.status(404).json({ message: 'Match not found' });
    }

    // Either volunteer or requester can mark as complete
    const canComplete = match.volunteerId === req.user.id || 
                       match.request.requesterId === req.user.id || 
                       req.user.role === 'admin';

    if (!canComplete) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await match.update({
      status: 'completed',
      completedAt: new Date()
    });

    await match.request.update({
      status: 'completed',
      completedAt: new Date()
    });

    res.json({ message: 'Task completed successfully', match });
  } catch (error) {
    console.error('Error completing task:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

