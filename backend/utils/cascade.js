const Appointment = require('../models/Appointment');
const MedicalRecord = require('../models/MedicalRecord');

async function cascadeSoftDeleteForPatient(patientId) {
  const now = new Date();
  await Appointment.updateMany({ patientId, isDeleted: false }, { $set: { isActive: false, isDeleted: true, archivedAt: now } });
  await MedicalRecord.updateMany({ patientId, isDeleted: false }, { $set: { isActive: false, isDeleted: true, archivedAt: now } });
}

async function cascadeSoftDeleteForDoctor(doctorId) {
  const now = new Date();
  await Appointment.updateMany({ doctorId, isDeleted: false }, { $set: { isActive: false, isDeleted: true, archivedAt: now } });
  await MedicalRecord.updateMany({ doctorId, isDeleted: false }, { $set: { isActive: false, isDeleted: true, archivedAt: now } });
}

module.exports = {
  cascadeSoftDeleteForPatient,
  cascadeSoftDeleteForDoctor
};


