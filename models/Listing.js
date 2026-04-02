const mongoose = require('mongoose');

const listingSchema = new mongoose.Schema({
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  businessName: {
    type: String,
    required: [true, 'Business name is required'],
    trim: true,
    minlength: [3, 'Business name must be at least 3 characters'],
    maxlength: [100, 'Business name cannot exceed 100 characters'],
  },
  bio: {
    type: String,
    required: [true, 'Bio is required'],
    trim: true,
    minlength: [20, 'Bio must be at least 20 characters'],
    maxlength: [500, 'Bio cannot exceed 500 characters'],
  },
  industry: {
    type: String,
    required: [true, 'Industry is required'],
    enum: [
      'Technology',
      'Healthcare',
      'Finance',
      'Education',
      'Retail',
      'Food & Beverage',
      'Construction',
      'Real Estate',
      'Marketing & Advertising',
      'Legal Services',
      'Consulting',
      'Non-Profit',
      'Transportation',
      'Entertainment',
      'Other',
    ],
  },
  address: {
    type: String,
    required: [true, 'Address is required'],
    trim: true,
  },
  city: {
    type: String,
    required: [true, 'City is required'],
    trim: true,
  },
  zip: {
    type: String,
    required: [true, 'ZIP code is required'],
    match: [/^\d{5}$/, 'ZIP code must be exactly 5 digits'],
  },
  services: {
    type: String,
    required: [true, 'Services are required'],
    trim: true,
    minlength: [10, 'Services must be at least 10 characters'],
    maxlength: [300, 'Services cannot exceed 300 characters'],
  },
   image: {
    type: String, // base64 string
    default: '',
  },
status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
  },
  rejectionReason: {
    type: String,
    default: '',
    maxlength: [300, 'Rejection reason cannot exceed 300 characters'],
  },
}, { timestamps: true });

module.exports = mongoose.model('Listing', listingSchema);