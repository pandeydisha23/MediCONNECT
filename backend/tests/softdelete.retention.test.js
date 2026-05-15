const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const MedicalRecord = require('../models/MedicalRecord');
const { cascadeSoftDeleteForPatient } = require('../utils/cascade');

let mongod;

describe('Soft delete and retention', () => {
  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
  });
  afterAll(async () => {
    await mongoose.disconnect();
    await mongod.stop();
  });

  test('soft delete flags set and excluded from queries; restore works', async () => {
    const d = await Doctor.create({ name: 'Dr A', specialization: 'Gen', contactInfo: { phone: '1' } });
    const p = await Patient.create({ name: 'Patient A', contactInfo: { email: 'p@a.com' }, assignedDoctorId: d._id });
    const a = await Appointment.create({ patientId: p._id, doctorId: d._id, appointmentDate: new Date(), startTime: '10:00', endTime: '10:30', status: 'scheduled' });
    const m = await MedicalRecord.create({ patientId: p._id, doctorId: d._id, description: 'x' });

    // Soft delete patient (and cascade)
    await Patient.findByIdAndUpdate(p._id, { isActive: false, isDeleted: true, archivedAt: new Date() });
    await cascadeSoftDeleteForPatient(p._id);

    const activePatients = await Patient.find({ isDeleted: false });
    expect(activePatients.find(x => x._id.equals(p._id))).toBeUndefined();

    const archivedPatient = await Patient.findById(p._id);
    expect(archivedPatient.isDeleted).toBe(true);
    expect(archivedPatient.archivedAt).toBeTruthy();

    const appt = await Appointment.findById(a._id);
    expect(appt.isDeleted).toBe(true);
    const mr = await MedicalRecord.findById(m._id);
    expect(mr.isDeleted).toBe(true);

    // Restore patient
    const restored = await Patient.findByIdAndUpdate(p._id, { isDeleted: false, isActive: true, archivedAt: null }, { new: true });
    expect(restored.isDeleted).toBe(false);
  });
});




