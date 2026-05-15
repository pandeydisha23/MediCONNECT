const mongoose = require('mongoose');
const User = require('../models/User');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
require('dotenv').config();

// Connect to database
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/mediconnect', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('MongoDB connected\n');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

// Verify data
const verifyData = async () => {
  try {
    await connectDB();

    console.log('=== Data Verification Report ===\n');

    // Check Users
    const totalUsers = await User.countDocuments();
    const adminUsers = await User.countDocuments({ role: 'admin' });
    const doctorUsers = await User.countDocuments({ role: 'doctor' });
    const patientUsers = await User.countDocuments({ role: 'patient' });

    console.log('Users:');
    console.log(`  Total Users: ${totalUsers}`);
    console.log(`  - Admins: ${adminUsers}`);
    console.log(`  - Doctors: ${doctorUsers}`);
    console.log(`  - Patients: ${patientUsers}\n`);

    // Check Doctors
    const totalDoctors = await Doctor.countDocuments({ isDeleted: false });
    const activeDoctors = await Doctor.countDocuments({ isDeleted: false, isActive: true });
    console.log('Doctors:');
    console.log(`  Total Doctors: ${totalDoctors}`);
    console.log(`  Active Doctors: ${activeDoctors}`);

    if (totalDoctors > 0) {
      const sampleDoctors = await Doctor.find({ isDeleted: false }).limit(3).select('name email contactInfo.email');
      console.log('  Sample Doctors:');
      sampleDoctors.forEach(doc => {
        console.log(`    - ${doc.name} (${doc.contactInfo?.email || 'N/A'})`);
      });
    }
    console.log('');

    // Check Patients
    const totalPatients = await Patient.countDocuments({ isDeleted: false });
    const activePatients = await Patient.countDocuments({ isDeleted: false, isActive: true });
    console.log('Patients:');
    console.log(`  Total Patients: ${totalPatients}`);
    console.log(`  Active Patients: ${activePatients}`);

    if (totalPatients > 0) {
      const samplePatients = await Patient.find({ isDeleted: false }).limit(3).select('name medicalRecordNumber contactInfo.email');
      console.log('  Sample Patients:');
      samplePatients.forEach(pat => {
        console.log(`    - ${pat.name} (MRN: ${pat.medicalRecordNumber || 'N/A'}, Email: ${pat.contactInfo?.email || 'N/A'})`);
      });
    }
    console.log('');

    // Recommendations
    console.log('=== Recommendations ===');
    if (doctorUsers > 0 && totalDoctors === 0) {
      console.log('⚠️  Found doctor users but no Doctor records. Run: npm run sync:doctors');
    }
    if (patientUsers > 0 && totalPatients === 0) {
      console.log('⚠️  Found patient users but no Patient records. Run: npm run sync:patients');
    }
    if (totalDoctors > 0 && totalPatients > 0) {
      console.log('✅ Data looks good! Patients and Doctors are synced.');
    }
    if (totalUsers === 0) {
      console.log('⚠️  No users found. You may need to seed demo users first.');
    }

    await mongoose.connection.close();
    console.log('\nVerification completed!');
  } catch (error) {
    console.error('Error in verification:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
};

// Run verification
verifyData();



