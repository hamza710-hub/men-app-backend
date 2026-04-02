const express = require('express');
const router = express.Router();
const Listing = require('../models/Listing');
const User = require('../models/User');

// Helper: verify user exists and get their role
async function getUser(userId) {
  return await User.findById(userId);
}

// GET all approved listings (public)
router.get('/approved', async (req, res) => {
  try {
    const listings = await Listing.find({ status: 'approved' })
      .populate('owner', 'name')
      .sort({ createdAt: -1 });
    res.json(listings);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// GET all listings (admin sees all, member sees their own)
router.get('/', async (req, res) => {
  try {
    const { userId } = req.query;
    if (!userId) return res.status(400).json({ message: 'userId is required.' });

    const user = await getUser(userId);
    if (!user) return res.status(404).json({ message: 'User not found.' });

    let listings;
    if (user.role === 'admin') {
      listings = await Listing.find().populate('owner', 'name email').sort({ createdAt: -1 });
    } else {
      listings = await Listing.find({ owner: userId }).sort({ createdAt: -1 });
    }

    res.json(listings);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// CREATE listing
router.post('/', async (req, res) => {
  try {
    const { userId, businessName, bio, industry, address, city, zip, services } = req.body;

    if (!userId) return res.status(400).json({ message: 'userId is required.' });

    const user = await getUser(userId);
    if (!user) return res.status(404).json({ message: 'User not found.' });
    if (user.role !== 'member') return res.status(403).json({ message: 'Only members can create listings.' });

    // Enforce 2-listing cap
    const count = await Listing.countDocuments({ owner: userId });
    if (count >= 2) {
      return res.status(400).json({ message: 'You have reached the maximum of 2 listings.' });
    }

    // Validate required fields
    if (!businessName || !bio || !industry || !address || !city || !zip || !services) {
      return res.status(400).json({ message: 'All fields are required.' });
    }
    if (!/^\d{5}$/.test(zip)) {
      return res.status(400).json({ message: 'ZIP code must be exactly 5 digits.' });
    }

    const listing = await Listing.create({
      owner: userId,
      businessName,
      bio,
      industry,
      address,
      city,
      zip,
      services,
      status: 'pending',
    });

    res.status(201).json({ message: 'Listing created! Pending admin approval.', listing });
  } catch (err) {
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(e => e.message);
      return res.status(400).json({ message: messages[0] });
    }
    res.status(500).json({ message: 'Server error.' });
  }
});

// EDIT listing (member only, resets to pending)
router.put('/:id', async (req, res) => {
  try {
    const { userId, businessName, bio, industry, address, city, zip, services, image } = req.body;

    if (!userId) return res.status(400).json({ message: 'userId is required.' });

    const user = await getUser(userId);
    if (!user) return res.status(404).json({ message: 'User not found.' });
    if (user.role !== 'member') return res.status(403).json({ message: 'Only members can edit listings.' });

    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: 'Listing not found.' });
    if (listing.owner.toString() !== userId) return res.status(403).json({ message: 'You can only edit your own listings.' });

    // Validate fields
    if (!businessName || !bio || !industry || !address || !city || !zip || !services) {
      return res.status(400).json({ message: 'All fields are required.' });
    }
    if (!/^\d{5}$/.test(zip.trim())) {
      return res.status(400).json({ message: 'ZIP code must be exactly 5 digits.' });
    }

    const updated = await Listing.findByIdAndUpdate(
      req.params.id,
      {
        businessName,
        bio,
        industry,
        address,
        city,
        zip,
        services,
        image: image || '',
        status: 'pending', // reset to pending on edit
        rejectionReason: '',
      },
      { new: true, runValidators: true }
    );

    res.json({ message: 'Listing updated! Back to pending review.', listing: updated });
  } catch (err) {
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(e => e.message);
      return res.status(400).json({ message: messages[0] });
    }
    res.status(500).json({ message: 'Server error.' });
  }
});

// APPROVE listing (admin only)
router.patch('/:id/approve', async (req, res) => {
  try {
    const { userId } = req.body;
    const user = await getUser(userId);
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required.' });
    }

    const listing = await Listing.findByIdAndUpdate(
      req.params.id,
      { status: 'approved' },
      { new: true }
    );
    if (!listing) return res.status(404).json({ message: 'Listing not found.' });

    res.json({ message: 'Listing approved!', listing });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// REJECT listing (admin only)
router.patch('/:id/reject', async (req, res) => {
  try {
    const { userId, reason } = req.body;
    const user = await getUser(userId);
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required.' });
    }
    if (!reason || reason.trim().length < 3) {
      return res.status(400).json({ message: 'Please provide a rejection reason.' });
    }

    const listing = await Listing.findByIdAndUpdate(
      req.params.id,
      { status: 'rejected', rejectionReason: reason.trim() },
      { new: true }
    );
    if (!listing) return res.status(404).json({ message: 'Listing not found.' });

    res.json({ message: 'Listing rejected.', listing });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// DELETE listing (admin only)
router.delete('/:id', async (req, res) => {
  try {
    const { userId } = req.body;
    const user = await getUser(userId);
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required.' });
    }

    const listing = await Listing.findByIdAndDelete(req.params.id);
    if (!listing) return res.status(404).json({ message: 'Listing not found.' });

    res.json({ message: 'Listing deleted.' });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;