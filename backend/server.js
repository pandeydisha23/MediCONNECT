const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');
const https = require('https');
const http = require('http');

// Load environment variables
dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// In production, trust proxy headers (for Heroku/NGINX) and redirect HTTP to HTTPS
if (process.env.NODE_ENV === 'production') {
  app.enable('trust proxy');
  app.use((req, res, next) => {
    const xfp = req.headers['x-forwarded-proto'];
    if (req.secure || xfp === 'https') {
      return next();
    }
    const host = req.headers.host;
    return res.redirect(301, `https://${host}${req.originalUrl}`);
  });
}

// Static files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/patients', require('./routes/patients'));
app.use('/api/doctors', require('./routes/doctors'));
app.use('/api/appointments', require('./routes/appointments'));
app.use('/api/medical-records', require('./routes/medicalRecords'));
app.use('/api/activities', require('./routes/activities'));
app.use('/api/audit-logs', require('./routes/auditLogs'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/symptom-checker', require('./routes/symptomChecker'));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    message: 'MediConnect API is running',
    timestamp: new Date().toISOString()
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : {}
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Database connection
const connectDB = require('./config/database');
connectDB();

const PORT = process.env.PORT || 5000;
const SSL_KEY_PATH = process.env.SSL_KEY_PATH;
const SSL_CERT_PATH = process.env.SSL_CERT_PATH;
const HTTP_PORT = process.env.HTTP_PORT || 8080; // optional separate HTTP redirect port

// If SSL cert paths are provided, start an HTTPS server
if (process.env.NODE_ENV === 'production' && SSL_KEY_PATH && SSL_CERT_PATH) {
  try {
    const sslOptions = {
      key: fs.readFileSync(SSL_KEY_PATH),
      cert: fs.readFileSync(SSL_CERT_PATH)
    };

    https.createServer(sslOptions, app).listen(PORT, () => {
      console.log(`HTTPS server running on port ${PORT}`);
    });

    // Optional: start a lightweight HTTP server to force redirect to HTTPS
    http
      .createServer((req, res) => {
        const host = req.headers.host?.replace(/:\d+$/, `:${PORT}`);
        res.writeHead(301, { Location: `https://${host}${req.url}` });
        res.end();
      })
      .listen(HTTP_PORT, () => {
        console.log(`HTTP redirect server running on port ${HTTP_PORT}`);
      });
  } catch (e) {
    console.error('Failed to start HTTPS server, falling back to HTTP:', e.message);
    app.listen(PORT, () => {
      console.log(`HTTP server running on port ${PORT}`);
    });
  }
} else {
  const server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

// Start simple notification scheduler
try {
  const { startNotificationScheduler } = require('./utils/notificationScheduler');
  startNotificationScheduler();
} catch (e) {}

module.exports = app;
