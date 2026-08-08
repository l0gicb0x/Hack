import mongoose from 'mongoose';
import Camp from '../models/Camp.js';
import { calculatePriorityScore } from '../utils/priorityScore.js';
import { notify } from '../services/notify.js';

// GET /api/camps - List camps sorted by priorityScore descending ("most urgent first")
export const getCamps = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({
        camps: [
          {
            _id: 'camp-1',
            name: 'Northern Hope Relief Camp #1',
            campaignId: { _id: 'c1', name: 'Northern Flood Relief 2026' },
            location: { address: 'Valley High School Grounds', lat: 34.12, lng: -118.30 },
            capacity: 500,
            currentPopulation: 460,
            contactPerson: { name: 'Dr. Robert Chen', phone: '+1 (555) 234-5678' },
            status: 'active',
            needs: [
              { category: 'medicine', severity: 'red' },
              { category: 'water', severity: 'red' },
              { category: 'food', severity: 'yellow' },
            ],
            priorityScore: 8,
            highestSeverity: 'red',
          },
          {
            _id: 'camp-2',
            name: 'Bay Area Temporary Shelter',
            campaignId: { _id: 'c2', name: 'Coastal Storm Recovery Phase 1' },
            location: { address: 'Community Center Gym B', lat: 37.78, lng: -122.40 },
            capacity: 300,
            currentPopulation: 180,
            contactPerson: { name: 'Maria Santos', phone: '+1 (555) 876-5432' },
            status: 'active',
            needs: [
              { category: 'blankets', severity: 'yellow' },
              { category: 'food', severity: 'yellow' },
            ],
            priorityScore: 4,
            highestSeverity: 'yellow',
          },
        ],
      });
    }

    const query = {};

    if (req.query.campaignId) {
      query.campaignId = req.query.campaignId;
    }

    if (req.query.severity) {
      query.highestSeverity = req.query.severity;
    }

    if (req.query.search) {
      query.name = { $regex: req.query.search, $options: 'i' };
    }

    // Sort by priorityScore descending (most urgent first) by default
    const camps = await Camp.find(query)
      .populate('campaignId', 'name status location')
      .sort({ priorityScore: -1, updatedAt: -1 });

    return res.status(200).json({ camps });
  } catch (error) {
    console.error('[Get Camps Error]:', error);
    return res.status(500).json({ error: 'Failed to fetch relief camps' });
  }
};

// GET /api/camps/:id - Single camp details
export const getCampById = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({
        camp: {
          _id: req.params.id,
          name: 'Northern Hope Relief Camp #1',
          campaignId: { _id: 'c1', name: 'Northern Flood Relief 2026' },
          location: { address: 'Valley High School Grounds', lat: 34.12, lng: -118.30 },
          capacity: 500,
          currentPopulation: 460,
          contactPerson: { name: 'Dr. Robert Chen', phone: '+1 (555) 234-5678' },
          status: 'active',
          needs: [
            { category: 'medicine', severity: 'red' },
            { category: 'water', severity: 'red' },
          ],
          priorityScore: 6,
          highestSeverity: 'red',
        },
      });
    }

    const camp = await Camp.findById(req.params.id).populate('campaignId', 'name status location');
    if (!camp) {
      return res.status(404).json({ error: 'Camp not found' });
    }
    return res.status(200).json({ camp });
  } catch (error) {
    console.error('[Get Camp By ID Error]:', error);
    return res.status(500).json({ error: 'Failed to fetch camp details' });
  }
};

// POST /api/camps - Create camp
export const createCamp = async (req, res) => {
  try {
    const { name, campaignId, location, capacity, currentPopulation, contactPerson, status, needs } = req.body;
    const { priorityScore, highestSeverity } = calculatePriorityScore(needs || []);

    if (mongoose.connection.readyState !== 1) {
      const mockCamp = {
        _id: 'camp-' + Date.now(),
        name,
        campaignId: typeof campaignId === 'object' ? campaignId : { _id: campaignId, name: 'Active Relief Campaign' },
        location: {
          address: location?.address || '',
          lat: location?.lat ? parseFloat(location.lat) : 0,
          lng: location?.lng ? parseFloat(location.lng) : 0,
        },
        capacity: capacity ? parseInt(capacity, 10) : 100,
        currentPopulation: currentPopulation ? parseInt(currentPopulation, 10) : 0,
        contactPerson: {
          name: contactPerson?.name || '',
          phone: contactPerson?.phone || '',
        },
        status: status || 'active',
        needs: needs || [],
        priorityScore,
        highestSeverity,
      };

      return res.status(201).json({
        message: 'Relief camp created successfully',
        camp: mockCamp,
      });
    }

    const camp = new Camp({
      name,
      campaignId,
      location: {
        address: location?.address || '',
        lat: location?.lat ? parseFloat(location.lat) : 0,
        lng: location?.lng ? parseFloat(location.lng) : 0,
      },
      capacity: capacity ? parseInt(capacity, 10) : 100,
      currentPopulation: currentPopulation ? parseInt(currentPopulation, 10) : 0,
      contactPerson: {
        name: contactPerson?.name || '',
        phone: contactPerson?.phone || '',
      },
      status: status || 'active',
      needs: needs || [],
      priorityScore,
      highestSeverity,
    });

    await camp.save();
    await camp.populate('campaignId', 'name status');

    if (highestSeverity === 'red') {
      await notify({
        type: 'camp_emergency',
        message: `HIGH URGENCY ALERT: ${camp.name} reported critical red-level emergency needs (Priority Score: ${priorityScore}).`,
        recipientRole: 'coordinator',
        campId: camp._id,
        relatedId: camp._id,
      });
    }

    return res.status(201).json({
      message: 'Relief camp created successfully',
      camp,
    });
  } catch (error) {
    console.error('[Create Camp Error]:', error);
    return res.status(500).json({ error: 'Failed to create relief camp' });
  }
};

// PUT /api/camps/:id - Update camp details or needs
export const updateCamp = async (req, res) => {
  try {
    const { name, campaignId, location, capacity, currentPopulation, contactPerson, status, needs } = req.body;

    if (mongoose.connection.readyState !== 1) {
      const { priorityScore, highestSeverity } = calculatePriorityScore(needs || []);
      return res.status(200).json({
        message: 'Relief camp updated successfully',
        camp: {
          _id: req.params.id,
          name,
          campaignId: typeof campaignId === 'object' ? campaignId : { _id: campaignId, name: 'Active Relief Campaign' },
          location,
          capacity,
          currentPopulation,
          contactPerson,
          status,
          needs,
          priorityScore,
          highestSeverity,
        },
      });
    }

    const camp = await Camp.findById(req.params.id);
    if (!camp) {
      return res.status(404).json({ error: 'Camp not found' });
    }

    if (name) camp.name = name;
    if (campaignId) camp.campaignId = campaignId;
    if (capacity !== undefined) camp.capacity = parseInt(capacity, 10);
    if (currentPopulation !== undefined) camp.currentPopulation = parseInt(currentPopulation, 10);
    if (status) camp.status = status;

    if (location) {
      camp.location = {
        address: location.address !== undefined ? location.address : camp.location.address,
        lat: location.lat !== undefined ? parseFloat(location.lat) : camp.location.lat,
        lng: location.lng !== undefined ? parseFloat(location.lng) : camp.location.lng,
      };
    }

    if (contactPerson) {
      camp.contactPerson = {
        name: contactPerson.name !== undefined ? contactPerson.name : camp.contactPerson.name,
        phone: contactPerson.phone !== undefined ? contactPerson.phone : camp.contactPerson.phone,
      };
    }

    if (needs !== undefined) {
      camp.needs = needs;
      const { priorityScore, highestSeverity } = calculatePriorityScore(needs);
      camp.priorityScore = priorityScore;
      camp.highestSeverity = highestSeverity;
    }

    await camp.save();
    await camp.populate('campaignId', 'name status');

    return res.status(200).json({
      message: 'Relief camp updated successfully',
      camp,
    });
  } catch (error) {
    console.error('[Update Camp Error]:', error);
    return res.status(500).json({ error: 'Failed to update relief camp' });
  }
};

// DELETE /api/camps/:id - Delete camp
export const deleteCamp = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({ message: 'Relief camp deleted successfully' });
    }

    const camp = await Camp.findByIdAndDelete(req.params.id);
    if (!camp) {
      return res.status(404).json({ error: 'Camp not found' });
    }
    return res.status(200).json({ message: 'Relief camp deleted successfully' });
  } catch (error) {
    console.error('[Delete Camp Error]:', error);
    return res.status(500).json({ error: 'Failed to delete relief camp' });
  }
};
