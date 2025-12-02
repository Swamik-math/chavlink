const { User, Request, Match } = require('../models');
const { getDistance } = require('geolib');

/**
 * Calculate distance between two coordinates in kilometers
 */
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  return getDistance(
    { latitude: parseFloat(lat1), longitude: parseFloat(lon1) },
    { latitude: parseFloat(lat2), longitude: parseFloat(lon2) }
  ) / 1000; // Convert meters to kilometers
};

/**
 * Check if volunteer is available at the requested time
 */
const isAvailable = (volunteer, preferredDate, preferredTimeStart, preferredTimeEnd) => {
  if (!volunteer.availability || !preferredDate) {
    return true; // If no availability data, assume available
  }

  const requestDay = new Date(preferredDate).toLocaleDateString('en-US', { weekday: 'lowercase' });
  const dayAvailability = volunteer.availability[requestDay];

  if (!dayAvailability || !dayAvailability.start || !dayAvailability.end) {
    return true; // No specific availability for that day
  }

  if (!preferredTimeStart || !preferredTimeEnd) {
    return true; // No specific time requested
  }

  // Check if requested time overlaps with volunteer availability
  const volunteerStart = dayAvailability.start;
  const volunteerEnd = dayAvailability.end;
  
  return preferredTimeStart >= volunteerStart && preferredTimeEnd <= volunteerEnd;
};

/**
 * Match volunteers to a request based on location, skills, and availability
 */
const findMatchingVolunteers = async (request, limit = 10) => {
  try {
    const { latitude, longitude, requiredSkills, preferredDate, preferredTimeStart, preferredTimeEnd } = request;

    // Find all active volunteers
    const volunteers = await User.findAll({
      where: {
        role: 'volunteer',
        isActive: true,
        isVerified: true // Only verified volunteers
      }
    });

    const matches = [];

    for (const volunteer of volunteers) {
      // Check if volunteer has location
      if (!volunteer.latitude || !volunteer.longitude) {
        continue;
      }

      // Calculate distance
      const distance = calculateDistance(
        latitude,
        longitude,
        volunteer.latitude,
        volunteer.longitude
      );

      // Check max distance
      const maxDistance = volunteer.maxDistance || 10;
      if (distance > maxDistance) {
        continue;
      }

      // Check availability
      if (!isAvailable(volunteer, preferredDate, preferredTimeStart, preferredTimeEnd)) {
        continue;
      }

      // Check skills match
      let skillMatch = true;
      if (requiredSkills && requiredSkills.length > 0) {
        if (!volunteer.skills || volunteer.skills.length === 0) {
          continue; // Volunteer has no skills but request requires skills
        }
        skillMatch = requiredSkills.some(skill => 
          volunteer.skills.includes(skill) || 
          volunteer.preferredTasks?.includes(skill)
        );
      }

      if (!skillMatch) {
        continue;
      }

      // Calculate match score (lower is better)
      let score = distance; // Base score is distance
      
      // Prefer volunteers with higher reputation
      if (volunteer.reputationScore) {
        score -= volunteer.reputationScore * 2; // Subtract reputation bonus
      }

      // Prefer volunteers with matching preferred tasks
      if (volunteer.preferredTasks && requiredSkills) {
        const preferredMatch = requiredSkills.filter(skill => 
          volunteer.preferredTasks.includes(skill)
        ).length;
        score -= preferredMatch * 0.5;
      }

      matches.push({
        volunteer,
        distance,
        score
      });
    }

    // Sort by score (best matches first)
    matches.sort((a, b) => a.score - b.score);

    // Return top matches
    return matches.slice(0, limit).map(match => ({
      volunteerId: match.volunteer.id,
      distance: match.distance,
      volunteer: match.volunteer
    }));
  } catch (error) {
    console.error('Error in findMatchingVolunteers:', error);
    throw error;
  }
};

/**
 * Create match records for a request
 */
const createMatches = async (requestId) => {
  try {
    const request = await Request.findByPk(requestId);
    if (!request) {
      throw new Error('Request not found');
    }

    // Find matching volunteers
    const matches = await findMatchingVolunteers(request, 20);

    // Create match records
    const matchRecords = await Promise.all(
      matches.map(match =>
        Match.create({
          requestId: request.id,
          volunteerId: match.volunteerId,
          distance: match.distance,
          status: 'pending'
        })
      )
    );

    return matchRecords;
  } catch (error) {
    console.error('Error in createMatches:', error);
    throw error;
  }
};

module.exports = {
  findMatchingVolunteers,
  createMatches,
  calculateDistance,
  isAvailable
};

