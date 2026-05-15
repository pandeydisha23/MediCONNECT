const mongoose = require('mongoose');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
require('dotenv').config();

// Connect to database
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/mediconnect', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('MongoDB connected');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

// Generate a license number if not provided
const generateLicenseNumber = (email, index) => {
  const prefix = email.substring(0, 3).toUpperCase();
  return `LIC${prefix}${String(index + 1).padStart(4, '0')}`;
};

// Sync doctors from users
const syncDoctorsFromUsers = async () => {
  try {
    await connectDB();

    // Find all users with role 'doctor'
    const doctorUsers = await User.find({ role: 'doctor', isActive: true });
    console.log(`Found ${doctorUsers.length} users with role 'doctor'`);

    if (doctorUsers.length === 0) {
      console.log('No doctor users found. Exiting.');
      await mongoose.connection.close();
      return;
    }

    let created = 0;
    let skipped = 0;
    let errors = 0;

    for (let i = 0; i < doctorUsers.length; i++) {
      const user = doctorUsers[i];
      try {
        // Check if doctor already exists by email
        const existingDoctor = await Doctor.findOne({ 
          'contactInfo.email': user.email.toLowerCase() 
        });

        if (existingDoctor) {
          console.log(`Doctor already exists for user ${user.email}. Skipping.`);
          skipped++;
          continue;
        }

        // Check if license number already exists
        let licenseNumber = generateLicenseNumber(user.email, i);
        let existingLicense = await Doctor.findOne({ licenseNumber });
        
        // Keep generating until we find a unique license number
        let attempts = 0;
        while (existingLicense && attempts < 100) {
          licenseNumber = generateLicenseNumber(user.email, i + attempts);
          existingLicense = await Doctor.findOne({ licenseNumber });
          attempts++;
        }

        if (attempts >= 100) {
          console.log(`Could not generate unique license number for ${user.email}. Skipping.`);
          errors++;
          continue;
        }

        // Calculate years of experience (default to 5 if dateOfBirth not available)
        let experience = 5;
        if (user.dateOfBirth) {
          const today = new Date();
          const birthDate = new Date(user.dateOfBirth);
          const age = today.getFullYear() - birthDate.getFullYear();
          // Assuming doctors start practicing around age 28
          experience = Math.max(1, age - 28);
        }

        // Extract address from user if available
        const address = user.address || {};
        const contactInfo = {
          phone: user.phone,
          email: user.email.toLowerCase(),
          address: {
            street: address.street || '',
            city: address.city || '',
            state: address.state || '',
            zipCode: address.zipCode || '',
            country: address.country || ''
          }
        };

        // Create doctor record
        const doctor = new Doctor({
          name: `${user.firstName} ${user.lastName}`,
          specialization: 'General Medicine', // Default specialization
          contactInfo: contactInfo,
          assignedPatients: [],
          licenseNumber: licenseNumber,
          experience: experience,
          consultationFee: 100, // Default consultation fee
          qualifications: [],
          bio: `Dr. ${user.firstName} ${user.lastName} - General Medicine`,
          isActive: user.isActive,
          isVerified: true // Auto-verify synced doctors
        });

        await doctor.save();
        console.log(`Created doctor record for ${user.email} with license ${licenseNumber}`);
        created++;
      } catch (error) {
        console.error(`Error creating doctor for user ${user.email}:`, error.message);
        errors++;
      }
    }

    console.log('\n=== Sync Summary ===');
    console.log(`Total users processed: ${doctorUsers.length}`);
    console.log(`Doctors created: ${created}`);
    console.log(`Doctors skipped (already exist): ${skipped}`);
    console.log(`Errors: ${errors}`);

    await mongoose.connection.close();
    console.log('\nSync completed!');
  } catch (error) {
    console.error('Error in sync:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
};

// Run the sync
syncDoctorsFromUsers();


