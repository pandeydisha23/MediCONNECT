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
    console.log('MongoDB connected');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

// Calculate age from date of birth
const calculateAge = (dateOfBirth) => {
  if (!dateOfBirth) return null;
  const today = new Date();
  const birthDate = new Date(dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
};

// Sync patients from users
const syncPatientsFromUsers = async () => {
  try {
    await connectDB();

    // Find all users with role 'patient'
    const patientUsers = await User.find({ role: 'patient', isActive: true });
    console.log(`Found ${patientUsers.length} users with role 'patient'`);

    if (patientUsers.length === 0) {
      console.log('No patient users found. Exiting.');
      await mongoose.connection.close();
      return;
    }

    // Get a default doctor (first active doctor)
    let defaultDoctor = await Doctor.findOne({ isActive: true });
    
    if (!defaultDoctor) {
      console.log('Warning: No active doctors found. Creating a placeholder doctor...');
      // Create a placeholder doctor if none exists
      defaultDoctor = new Doctor({
        name: 'System Doctor',
        specialization: 'General Medicine',
        contactInfo: {
          phone: '+1234567890',
          email: 'system@mediconnect.com'
        },
        licenseNumber: 'SYS001',
        experience: 0,
        consultationFee: 0,
        isActive: true,
        isVerified: true
      });
      await defaultDoctor.save();
      console.log('Created placeholder doctor:', defaultDoctor._id);
    }

    let created = 0;
    let skipped = 0;
    let errors = 0;

    for (const user of patientUsers) {
      try {
        // Check if patient already exists by email
        const existingPatient = await Patient.findOne({ 
          'contactInfo.email': user.email.toLowerCase() 
        });

        if (existingPatient) {
          console.log(`Patient already exists for user ${user.email}. Skipping.`);
          skipped++;
          continue;
        }

        // Calculate age from date of birth
        let age = calculateAge(user.dateOfBirth);
        
        // If age calculation fails or is invalid, use a default age
        if (!age || age < 0 || age > 150) {
          console.log(`Invalid or missing dateOfBirth for user ${user.email}. Using default age of 30.`);
          age = 30; // Default age if dateOfBirth is missing or invalid
        }

        // Create patient record
        const patient = new Patient({
          name: `${user.firstName} ${user.lastName}`,
          age: age,
          gender: user.gender,
          contactInfo: {
            phone: user.phone,
            email: user.email.toLowerCase()
          },
          assignedDoctorId: defaultDoctor._id,
          medicalHistory: [],
          allergies: [],
          medications: [],
          isActive: user.isActive
        });

        await patient.save();
        console.log(`Created patient record for ${user.email}`);
        created++;
      } catch (error) {
        console.error(`Error creating patient for user ${user.email}:`, error.message);
        errors++;
      }
    }

    console.log('\n=== Sync Summary ===');
    console.log(`Total users processed: ${patientUsers.length}`);
    console.log(`Patients created: ${created}`);
    console.log(`Patients skipped (already exist): ${skipped}`);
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
syncPatientsFromUsers();


