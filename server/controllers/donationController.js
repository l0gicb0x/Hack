import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import Donation from '../models/Donation.js';
import Donor from '../models/Donor.js';
import Campaign from '../models/Campaign.js';
import { generateReceiptPDF } from '../services/pdfService.js';
import { notify } from '../services/notify.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// GET /api/public/donations - UNAUTHENTICATED Public Transparency Feed
export const getPublicDonations = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({
        donations: [
          {
            _id: 'don-1',
            type: 'money',
            amount: 5000,
            donorId: { name: 'Anonymous Donor', anonymous: true },
            campaignId: { name: 'Northern Flood Relief 2026' },
            dispatchId: {
              dispatchCode: 'DISP-8901',
              status: 'in_transit',
              campId: { name: 'Northern Hope Relief Camp #1' },
            },
            impactSummary: 'In Transit to Northern Hope Relief Camp #1',
            createdAt: '2026-08-05T12:00:00Z',
          },
        ],
      });
    }

    const donations = await Donation.find()
      .populate('campaignId', 'name location status')
      .populate('donorId', 'name anonymous')
      .populate({
        path: 'dispatchId',
        select: 'dispatchCode status stageTimestamps',
        populate: { path: 'campId', select: 'name location' },
      })
      .sort({ createdAt: -1 });

    const publicFeed = donations.map((don) => {
      const donObj = don.toObject();

      if (donObj.donorId) {
        if (donObj.donorId.anonymous) {
          donObj.donorId = { name: 'Anonymous Donor', anonymous: true };
        }
      } else {
        donObj.donorId = { name: 'Anonymous Donor', anonymous: true };
      }

      let impactSummary = 'Allocated to Campaign';
      if (donObj.dispatchId && donObj.dispatchId.campId) {
        const campName = donObj.dispatchId.campId.name;
        const status = donObj.dispatchId.status;
        if (status === 'delivered') {
          impactSummary = `Delivered to ${campName}`;
        } else if (status === 'in_transit') {
          impactSummary = `In Transit to ${campName}`;
        } else if (status === 'packed' || status === 'reserved') {
          impactSummary = `Assigned for Dispatch to ${campName}`;
        }
      }

      return {
        ...donObj,
        impactSummary,
      };
    });

    return res.status(200).json({ donations: publicFeed });
  } catch (error) {
    console.error('[Public Donations Feed Error]:', error);
    return res.status(500).json({ error: 'Failed to fetch public donation transparency feed' });
  }
};

// GET /api/donations - Authenticated full donation list
export const getDonations = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({
        donations: [
          {
            _id: 'don-1',
            type: 'money',
            amount: 5000,
            donorId: { name: 'David Donor', email: 'donor@ngo.org', anonymous: false },
            campaignId: { name: 'Northern Flood Relief 2026' },
            createdAt: '2026-08-05T12:00:00Z',
          },
        ],
      });
    }

    const donations = await Donation.find()
      .populate('campaignId', 'name location')
      .populate('donorId', 'name email phone anonymous')
      .populate({
        path: 'dispatchId',
        select: 'dispatchCode status',
        populate: { path: 'campId', select: 'name' },
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({ donations });
  } catch (error) {
    console.error('[Get Donations Error]:', error);
    return res.status(500).json({ error: 'Failed to fetch donation records' });
  }
};

// POST /api/donations - Create donation + generate PDF receipt + Impact Tracing
export const createDonation = async (req, res) => {
  try {
    const { donorName, anonymous, email, phone, type, amount, items, campaignId, dispatchId } = req.body;

    if (!campaignId) {
      return res.status(400).json({ error: 'Campaign reference is required' });
    }

    if (mongoose.connection.readyState !== 1) {
      const mockDonation = {
        _id: 'don-' + Date.now(),
        donorId: { name: anonymous ? 'Anonymous Donor' : (donorName || 'Supporter'), anonymous: Boolean(anonymous) },
        type: type || 'money',
        amount: type === 'money' ? parseFloat(amount || 0) : 0,
        items: type === 'goods' ? items : [],
        campaignId: typeof campaignId === 'object' ? campaignId : { name: 'Northern Flood Relief 2026' },
        createdAt: new Date().toISOString(),
      };

      return res.status(201).json({
        message: 'Donation recorded successfully (mock mode)',
        donation: mockDonation,
        receiptUrl: '#',
      });
    }

    const campaign = await Campaign.findById(campaignId);
    if (!campaign) {
      return res.status(404).json({ error: 'Campaign not found' });
    }

    // Create donor profile
    const donor = await Donor.create({
      name: donorName || 'Supporter',
      anonymous: Boolean(anonymous),
      email: email || '',
      phone: phone || '',
    });

    // Create donation record
    const donation = new Donation({
      donorId: donor._id,
      type: type || 'money',
      amount: type === 'money' ? parseFloat(amount || 0) : 0,
      items: type === 'goods' ? items : [],
      campaignId,
      dispatchId: dispatchId || null,
    });

    await donation.save();

    // Generate server-side PDF receipt
    try {
      const receiptFileName = await generateReceiptPDF(donation, donor, campaign);
      donation.receiptFileName = receiptFileName;
      await donation.save();
    } catch (pdfErr) {
      console.warn('[PDF Receipt Generation Warning]:', pdfErr.message);
    }

    await donation.populate('campaignId', 'name');
    await donation.populate('donorId', 'name anonymous');

    // Centralized notification trigger
    const donorDisplay = donor.anonymous ? 'An Anonymous Donor' : donor.name;
    const desc = type === 'money' ? `₹${donation.amount}` : 'Material Goods';
    await notify({
      type: 'donation_received',
      message: `NEW CONTRIBUTION: ${donorDisplay} donated ${desc} to ${campaign.name}.`,
      recipientRole: 'coordinator',
      relatedId: donation._id,
    });

    return res.status(201).json({
      message: 'Donation recorded successfully',
      donation,
      receiptUrl: `/api/public/donations/${donation._id}/receipt`,
    });
  } catch (error) {
    console.error('[Create Donation Error]:', error);
    return res.status(500).json({ error: 'Failed to record donation' });
  }
};

// GET /api/public/donations/:id/receipt - Download PDF receipt
export const downloadReceipt = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(404).json({ error: 'PDF receipts require MongoDB storage connection' });
    }

    const donation = await Donation.findById(req.params.id);
    if (!donation || !donation.receiptFileName) {
      return res.status(404).json({ error: 'Receipt file not found' });
    }

    const filePath = path.join(__dirname, '../uploads/receipts', donation.receiptFileName);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Receipt PDF file missing on server disk' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${donation.receiptFileName}"`);
    return res.sendFile(filePath);
  } catch (error) {
    console.error('[Download Receipt Error]:', error);
    return res.status(500).json({ error: 'Failed to download receipt PDF' });
  }
};
