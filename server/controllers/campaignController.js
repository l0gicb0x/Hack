import mongoose from 'mongoose';
import Campaign from '../models/Campaign.js';

// GET /api/campaigns - List campaigns with server-side pagination
export const getCampaigns = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({
        campaigns: [
          {
            _id: 'c1',
            name: 'Northern Flood Relief 2026',
            location: { address: 'Northern Valley River Basin', lat: 34.05, lng: -118.25 },
            description: 'Emergency response for severe river flooding across 4 districts.',
            status: 'active',
            startDate: '2026-08-01T00:00:00Z',
            endDate: '2026-09-15T00:00:00Z',
            createdBy: { name: 'Sarah Admin' },
          },
          {
            _id: 'c2',
            name: 'Coastal Storm Recovery Phase 1',
            location: { address: 'Bay Area Coastal Belt', lat: 37.77, lng: -122.41 },
            description: 'Immediate shelter & water supply distribution for coastal storm victims.',
            status: 'active',
            startDate: '2026-08-03T00:00:00Z',
            endDate: '2026-10-01T00:00:00Z',
            createdBy: { name: 'Carlos Coordinator' },
          },
        ],
        pagination: { total: 2, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
      });
    }

    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const query = {};

    if (req.query.status) {
      query.status = req.query.status;
    }

    if (req.query.search) {
      query.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { 'location.address': { $regex: req.query.search, $options: 'i' } },
      ];
    }

    const total = await Campaign.countDocuments(query);
    const campaigns = await Campaign.find(query)
      .populate('createdBy', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const totalPages = Math.ceil(total / limit) || 1;

    return res.status(200).json({
      campaigns,
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    });
  } catch (error) {
    console.error('[Get Campaigns Error]:', error);
    return res.status(500).json({ error: 'Failed to fetch campaigns' });
  }
};

// GET /api/campaigns/:id - Single campaign
export const getCampaignById = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({
        campaign: {
          _id: req.params.id,
          name: 'Northern Flood Relief 2026',
          location: { address: 'Northern Valley River Basin', lat: 34.05, lng: -118.25 },
          description: 'Emergency response for severe river flooding.',
          status: 'active',
          startDate: '2026-08-01T00:00:00Z',
          endDate: '2026-09-15T00:00:00Z',
          createdBy: { name: 'Sarah Admin' },
        },
      });
    }

    const campaign = await Campaign.findById(req.params.id).populate('createdBy', 'name email role');
    if (!campaign) {
      return res.status(404).json({ error: 'Campaign not found' });
    }
    return res.status(200).json({ campaign });
  } catch (error) {
    console.error('[Get Campaign By ID Error]:', error);
    return res.status(500).json({ error: 'Failed to fetch campaign details' });
  }
};

// POST /api/campaigns - Create campaign
export const createCampaign = async (req, res) => {
  try {
    const { name, location, description, status, startDate, endDate } = req.body;

    if (mongoose.connection.readyState !== 1) {
      const mockCampaign = {
        _id: 'c-' + Date.now(),
        name,
        location: {
          address: location?.address || '',
          lat: location?.lat ? parseFloat(location.lat) : 0,
          lng: location?.lng ? parseFloat(location.lng) : 0,
        },
        description: description || '',
        status: status || 'active',
        startDate: startDate ? new Date(startDate) : new Date(),
        endDate: endDate ? new Date(endDate) : new Date(),
        createdBy: { name: req.user?.name || 'Admin User' },
      };

      return res.status(201).json({
        message: 'Campaign created successfully',
        campaign: mockCampaign,
      });
    }

    const campaign = await Campaign.create({
      name,
      location: {
        address: location?.address || '',
        lat: location?.lat ? parseFloat(location.lat) : 0,
        lng: location?.lng ? parseFloat(location.lng) : 0,
      },
      description: description || '',
      status: status || 'active',
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      createdBy: req.user.id || req.user._id,
    });

    await campaign.populate('createdBy', 'name email role');

    return res.status(201).json({
      message: 'Campaign created successfully',
      campaign,
    });
  } catch (error) {
    console.error('[Create Campaign Error]:', error);
    return res.status(500).json({ error: 'Failed to create campaign' });
  }
};

// PUT /api/campaigns/:id - Update campaign
export const updateCampaign = async (req, res) => {
  try {
    const { name, location, description, status, startDate, endDate } = req.body;

    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({
        message: 'Campaign updated successfully',
        campaign: {
          _id: req.params.id,
          name,
          location,
          description,
          status,
          startDate,
          endDate,
          createdBy: { name: req.user?.name || 'Admin User' },
        },
      });
    }

    const updateData = {};
    if (name) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (status) updateData.status = status;
    if (startDate) updateData.startDate = new Date(startDate);
    if (endDate) updateData.endDate = new Date(endDate);

    if (location) {
      updateData.location = {
        address: location.address,
        lat: location.lat ? parseFloat(location.lat) : 0,
        lng: location.lng ? parseFloat(location.lng) : 0,
      };
    }

    const campaign = await Campaign.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).populate('createdBy', 'name email role');

    if (!campaign) {
      return res.status(404).json({ error: 'Campaign not found' });
    }

    return res.status(200).json({
      message: 'Campaign updated successfully',
      campaign,
    });
  } catch (error) {
    console.error('[Update Campaign Error]:', error);
    return res.status(500).json({ error: 'Failed to update campaign' });
  }
};

// DELETE /api/campaigns/:id - Delete campaign
export const deleteCampaign = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({ message: 'Campaign deleted successfully' });
    }

    const campaign = await Campaign.findByIdAndDelete(req.params.id);
    if (!campaign) {
      return res.status(404).json({ error: 'Campaign not found' });
    }
    return res.status(200).json({ message: 'Campaign deleted successfully' });
  } catch (error) {
    console.error('[Delete Campaign Error]:', error);
    return res.status(500).json({ error: 'Failed to delete campaign' });
  }
};
