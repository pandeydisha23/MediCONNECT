const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const Appointment = require('../models/Appointment');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');

let mongod;

describe('Appointment integrity', () => {
  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();
    await mongoose.connect(uri);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongod.stop();
  });

  test('prevents overlap for same doctor/time window', async () => {
    const doctor = await Doctor.create({
      name: 'Dr A', specialization: 'General',
      contactInfo: { phone: '+100000000', email: 'a@a.com' },
      licenseNumber: 'LIC001', experience: 5, consultationFee: 100
    });
    const patient = await Patient.create({
      name: 'P', age: 30, gender: 'male',
      contactInfo: { phone: '+100', email: 'p@p.com' },
      assignedDoctorId: doctor._id
    });
    await Appointment.create({
      patientId: patient._id,
      doctorId: doctor._id,
      appointmentDate: new Date('2025-01-01'),
      appointmentTime: '10:00',
      duration: 30,
      reason: 'Check'
    });
    await expect(Appointment.create({
      patientId: patient._id,
      doctorId: doctor._id,
      appointmentDate: new Date('2025-01-01'),
      appointmentTime: '10:15',
      duration: 30,
      reason: 'Overlap'
    })).rejects.toThrow();
  });

  test('allows back-to-back slots and rejects exact duplicate', async () => {
    const doctor = await Doctor.create({
      name: 'Dr C', specialization: 'General',
      contactInfo: { phone: '+101', email: 'c@c.com' },
      licenseNumber: 'LIC003', experience: 3, consultationFee: 90
    });
    const p1 = await Patient.create({ name: 'P1', age: 20, gender: 'male', contactInfo: { phone: '+1', email: 'p1@p.com' }, assignedDoctorId: doctor._id });
    const p2 = await Patient.create({ name: 'P2', age: 21, gender: 'female', contactInfo: { phone: '+2', email: 'p2@p.com' }, assignedDoctorId: doctor._id });

    await Appointment.create({ patientId: p1._id, doctorId: doctor._id, appointmentDate: new Date('2025-03-03'), appointmentTime: '11:00', duration: 30, reason: 'a' });
    // back-to-back (11:30 start) allowed
    await expect(Appointment.create({ patientId: p2._id, doctorId: doctor._id, appointmentDate: new Date('2025-03-03'), appointmentTime: '11:30', duration: 30, reason: 'b' })).resolves.toBeTruthy();
    // exact duplicate rejected
    await expect(Appointment.create({ patientId: p2._id, doctorId: doctor._id, appointmentDate: new Date('2025-03-03'), appointmentTime: '11:00', duration: 30, reason: 'dup' })).rejects.toThrow();
  });

  test('prevents overlap for same patient with different doctor', async () => {
    const d1 = await Doctor.create({ name: 'D1', specialization: 'Gen', contactInfo: { phone: '+201', email: 'd1@d.com' }, licenseNumber: 'LIC004', experience: 4, consultationFee: 80 });
    const d2 = await Doctor.create({ name: 'D2', specialization: 'Gen', contactInfo: { phone: '+202', email: 'd2@d.com' }, licenseNumber: 'LIC005', experience: 6, consultationFee: 110 });
    const p = await Patient.create({ name: 'PX', age: 22, gender: 'male', contactInfo: { phone: '+9', email: 'px@p.com' }, assignedDoctorId: d1._id });

    await Appointment.create({ patientId: p._id, doctorId: d1._id, appointmentDate: new Date('2025-04-04'), appointmentTime: '14:00', duration: 30, reason: 'x' });
    await expect(Appointment.create({ patientId: p._id, doctorId: d2._id, appointmentDate: new Date('2025-04-04'), appointmentTime: '14:15', duration: 30, reason: 'y' })).rejects.toThrow();
  });
});


