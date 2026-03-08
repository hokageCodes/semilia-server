import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User';
import { MONGODB_URI } from '../config/environment';

async function seedAdmin() {
  await mongoose.connect(MONGODB_URI);
  const email = 'admin@semilia.com';
  const password = 'Admin123!';
  const name = 'SEMILIA Admin';
  const role = 'admin';

  const existing = await User.findOne({ email });
  if (existing) {
    console.log('Admin user already exists.');
    process.exit(0);
  }
  const hashedPassword = await bcrypt.hash(password, 10);
  await User.create({ name, email, password: hashedPassword, role });
  console.log('Admin user created:', email);
  process.exit(0);
}

seedAdmin().catch((err) => {
  console.error(err);
  process.exit(1);
});
