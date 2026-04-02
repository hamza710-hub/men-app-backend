const express = require('express');
const router = express.Router();
const Star = require('../models/Star');
const Listing = require('../models/Listing');
const User = require('../models/User');

// Helper
async function getUser(userId) {
  return await User.findById(userId);
}

// GET all current & upcoming stars (public)
router.get('/', async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const stars = await Star.find({ endDate: { $gte: today } })
    
   .populate({
     path: 'listing',
     select: 'businessName bio industry city zip services image owner',
     populate: { path: 'owner', select: 'name' },
     })
      .sort({ startDate: 1 });

    res.json(stars);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// GET booked date ranges per slot (for calendar blocking)
router.get('/booked-dates', async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const bookings = await Star.find({ endDate: { $gte: today } })
      .select('slot startDate endDate');

    res.json(bookings);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// GET user's own star bookings
router.get('/my', async (req, res) => {
  try {
    const { userId } = req.query;
    if (!userId) return res.status(400).json({ message: 'userId is required.' });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const stars = await Star.find({
      owner: userId,
      endDate: { $gte: today },
    }).populate('listing', 'businessName industry');

    res.json(stars);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// BOOK a star slot
router.post('/', async (req, res) => {
  try {
    const { userId, listingId, slot, startDate, endDate } = req.body;

    if (!userId || !listingId || !slot || !startDate || !endDate) {
      return res.status(400).json({ message: 'All fields are required.' });
    }

    const user = await getUser(userId);
    if (!user) return res.status(404).json({ message: 'User not found.' });
    if (user.role !== 'member') return res.status(403).json({ message: 'Only members can book stars.' });

    // Check listing exists, is approved and owned by user
    const listing = await Listing.findById(listingId);
    if (!listing) return res.status(404).json({ message: 'Listing not found.' });
    if (listing.status !== 'approved') return res.status(400).json({ message: 'Only approved listings can be featured.' });
    if (listing.owner.toString() !== userId) return res.status(403).json({ message: 'You can only feature your own listings.' });

    const start = new Date(startDate);
    const end = new Date(endDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Validate dates
    if (isNaN(start) || isNaN(end)) return res.status(400).json({ message: 'Invalid dates.' });
    if (start < today) return res.status(400).json({ message: 'Start date cannot be in the past.' });
    if (end < start) return res.status(400).json({ message: 'End date must be after start date.' });
    if (slot !== 1 && slot !== 2) return res.status(400).json({ message: 'Slot must be 1 or 2.' });

    // Check listing doesn't already have an active booking
    const existingBooking = await Star.findOne({
      listing: listingId,
      endDate: { $gte: today },
    });
    if (existingBooking) {
      return res.status(400).json({ message: 'This listing already has an active Stars of the Day booking.' });
    }

    // Check slot availability for the requested dates
    const conflict = await Star.findOne({
      slot,
      endDate: { $gte: start },
      startDate: { $lte: end },
    });
    if (conflict) {
      return res.status(400).json({ message: `Slot ${slot} is already booked for some of those dates. Please choose different dates.` });
    }

    const star = await Star.create({
      listing: listingId,
      owner: userId,
      slot,
      startDate: start,
      endDate: end,
    });

    res.status(201).json({ message: 'Listing featured as Star of the Day!', star });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// CANCEL a star booking
router.delete('/:id', async (req, res) => {
  try {
    const { userId } = req.body;
    const user = await getUser(userId);
    if (!user) return res.status(404).json({ message: 'User not found.' });

    const star = await Star.findById(req.params.id);
    if (!star) return res.status(404).json({ message: 'Booking not found.' });

    // Only owner or admin can cancel
    if (star.owner.toString() !== userId && user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized.' });
    }

    await Star.findByIdAndDelete(req.params.id);
    res.json({ message: 'Booking cancelled.' });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;