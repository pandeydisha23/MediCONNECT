const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const User = require(path.resolve(__dirname, '../models/User'));

const demoUsers = [
  {
    firstName: 'Admin',
    lastName: 'User',
    email: 'admin@mediconnect.com',
    password: 'admin123',
    role: 'admin',
    phone: '+1234567890',
    dateOfBirth: new Date('1990-01-01'),
    gender: 'male',
    address: {
      street: '123 Admin St',
      city: 'Admin City',
      state: 'AC',
      zipCode: '12345',
      country: 'USA'
    },
    isActive: true,
    isEmailVerified: true
  },
  {
    firstName: 'Dr. John',
    lastName: 'Smith',
    email: 'doctor@mediconnect.com',
    password: 'doctor123',
    role: 'doctor',
    phone: '+1234567891',
    dateOfBirth: new Date('1985-05-15'),
    gender: 'male',
    address: {
      street: '456 Doctor Ave',
      city: 'Medical City',
      state: 'MC',
      zipCode: '54321',
      country: 'USA'
    },
    isActive: true,
    isEmailVerified: true
  },
  {
    firstName: 'Jane',
    lastName: 'Doe',
    email: 'patient@mediconnect.com',
    password: 'patient123',
    role: 'patient',
    phone: '+1234567892',
    dateOfBirth: new Date('1995-08-20'),
    gender: 'female',
    address: {
      street: '789 Patient Blvd',
      city: 'Patient Town',
      state: 'PT',
      zipCode: '67890',
      country: 'USA'
    },
    isActive: true,
    isEmailVerified: true
  }
];

const seedDemoUsers = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/mediconnect');
    console.log('Connected to MongoDB');

    // Clear existing demo users
    await User.deleteMany({
      email: { $in: demoUsers.map(user => user.email) }
    });
    console.log('Cleared existing demo users');

    // Create users (passwords will be hashed by the pre-save hook)
    for (const userData of demoUsers) {
      const user = new User(userData);
      await user.save();
      console.log(`Created ${userData.role} user: ${userData.email}`);
    }

    console.log('Demo users seeded successfully!');
    console.log('\nDemo Login Credentials:');
    console.log('Admin: admin@mediconnect.com / admin123');
    console.log('Doctor: doctor@mediconnect.com / doctor123');
    console.log('Patient: patient@mediconnect.com / patient123');
    
  } catch (error) {
    console.error('Error seeding demo users:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
};

// Run the seeding function
seedDemoUsers();
