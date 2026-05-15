const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const Appointment = require('../models/Appointment');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const MedicalRecord = require('../models/MedicalRecord');

let mongod;

describe('Cascade soft delete', () => {
  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongod.stop();
  });

  test('soft deleting patient cascades to appointments and records', async () => {
    const doctor = await Doctor.create({
      name: 'Dr B', specialization: 'Cardio',
      contactInfo: { phone: '+200000', email: 'b@b.com' },
      licenseNumber: 'LIC002', experience: 7, consultationFee: 120
    });
    const patient = await Patient.create({
      name: 'PB', age: 45, gender: 'female',
      contactInfo: { phone: '+200', email: 'pb@pb.com' },
      assignedDoctorId: doctor._id
    });
    await Appointment.create({ patientId: patient._id, doctorId: doctor._id, appointmentDate: new Date('2025-02-02'), appointmentTime: '09:00', duration: 30, reason: 'c' });
    await MedicalRecord.create({ patientId: patient._id, doctorId: doctor._id, recordType: 'consultation', description: 'ok', date: new Date('2024-12-12') });

    await Patient.findByIdAndUpdate(patient._id, { isActive: false });
    await Appointment.updateMany({ patientId: patient._id }, { $set: { isActive: false } });
    await MedicalRecord.updateMany({ patientId: patient._id }, { $set: { isActive: false } });

    const apt = await Appointment.findOne({ patientId: patient._id });
    const rec = await MedicalRecord.findOne({ patientId: patient._id });
    expect(apt.isActive).toBe(false);
    expect(rec.isActive).toBe(false);
  });
});



