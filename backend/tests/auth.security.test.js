const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const User = require('../models/User');
const { generateToken, verifyToken } = require('../utils/jwt');

let mongod;

describe('Auth security', () => {
  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    process.env.JWT_SECRET = 'test-secret';
    process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';
  });
  afterAll(async () => {
    await mongoose.disconnect();
    await mongod.stop();
    delete process.env.JWT_SECRET;
    delete process.env.JWT_REFRESH_SECRET;
  });

  test('password is hashed and compare works', async () => {
    const u = await User.create({
      firstName: 'A', lastName: 'B', email: 'a@b.com', password: 'secret123',
      role: 'patient', phone: '+1', dateOfBirth: new Date('2000-01-01'), gender: 'male'
    });
    expect(u.password).not.toBe('secret123');
    const ok = await u.comparePassword('secret123');
    expect(ok).toBe(true);
  });

  test('JWT token generated and verifiable', () => {
    const token = generateToken({ id: '123' });
    const decoded = verifyToken(token);
    expect(decoded.id).toBe('123');
  });
});




