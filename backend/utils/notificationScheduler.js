const Notification = require('../models/Notification');
const Appointment = require('../models/Appointment');

function timeToMinutes(t) {
  const [h, m] = String(t || '00:00').split(':').map(Number);
  return (h * 60) + (m || 0);
}

async function generateAppointmentReminders() {
  const now = new Date();
  const inOneHour = new Date(now.getTime() + 60 * 60 * 1000);
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const minutesNow = now.getHours() * 60 + now.getMinutes();
  const minutesInOneHour = minutesNow + 60;

  const appts = await Appointment.find({
    isDeleted: false,
    status: { $in: ['scheduled', 'confirmed'] },
    appointmentDate: { $gte: startOfDay, $lte: inOneHour },
  }).select('_id patientId doctorId appointmentDate startTime');

  for (const appt of appts) {
    const startMinutes = timeToMinutes(appt.startTime);
    if (startMinutes >= minutesNow && startMinutes <= minutesInOneHour) {
      const when = `${String(Math.floor(startMinutes / 60)).padStart(2, '0')}:${String(startMinutes % 60).padStart(2, '0')}`;
      const key = `appt_reminder:${appt._id}`;
      // Use meta key to avoid duplicate reminders
      const existing = await Notification.findOne({ 'meta.key': key });
      if (!existing) {
        const payloads = [
          { userId: appt.patientId, type: 'appointment_reminder', message: `You have an appointment at ${when}.`, meta: { appointmentId: String(appt._id), key } },
          { userId: appt.doctorId, type: 'appointment_reminder', message: `You have an appointment at ${when}.`, meta: { appointmentId: String(appt._id), key } },
        ];
        await Notification.insertMany(payloads);
      }
    }
  }
}

function startNotificationScheduler() {
  // Simple interval-based scheduler. For production, use a proper cron / queue.
  setInterval(() => {
    generateAppointmentReminders().catch(() => {});
  }, 60 * 1000);
}

module.exports = { startNotificationScheduler };




