require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

async function seed() {
  await mongoose.connect('process.env.MONGO_URI');

  const existing = await User.findOne({ email: 'admin@listings.com' });
  if (existing) {
    console.log('✅ Admin already exists. No changes made.');
    process.exit();
  }

  const hashed = await bcrypt.hash('admin123', 10);
  await User.create({
    name: 'Admin',
    email: 'admin@listings.com',
    password: hashed,
    role: 'admin',
  });

  console.log('✅ Admin seeded! Email: admin@listings.com | Password: admin123');
  process.exit();
}

seed().catch(console.error);