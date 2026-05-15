const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const express = require('express');
const jwt = require('jsonwebtoken');
const AuditLog = require('../models/AuditLog');
const auditLogger = require('../middleware/audit');

let mongod;

describe('Audit logging middleware', () => {
  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
  });
  afterAll(async () => {
    await mongoose.disconnect();
    await mongod.stop();
  });

  test('creates audit log on request', async () => {
    const app = express();
    app.use((req, res, next) => { req.user = { id: new mongoose.Types.ObjectId(), role: 'admin' }; next(); });
    app.use((req, res, next) => { req.path = '/patients/123'; next(); });
    app.use(auditLogger);
    app.get('/patients/:id', (req, res) => res.status(200).json({ ok: true }));

    await new Promise((resolve) => {
      const srv = app.listen(0, async () => {
        const port = srv.address().port;
        await fetch(`http://127.0.0.1:${port}/patients/123`);
        setTimeout(async () => {
          const count = await AuditLog.countDocuments({ resource: 'patients', action: 'read' });
          expect(count).toBe(1);
          srv.close();
          resolve();
        }, 50);
      });
    });
  });
});




