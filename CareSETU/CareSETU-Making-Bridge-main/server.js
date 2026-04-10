require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Firebase config endpoint — serves config from environment variables
app.get('/api/config', (req, res) => {
  res.json({
    apiKey: process.env.FIREBASE_API_KEY,
    authDomain: process.env.FIREBASE_AUTH_DOMAIN,
    projectId: process.env.FIREBASE_PROJECT_ID,
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.FIREBASE_APP_ID,
    measurementId: process.env.FIREBASE_MEASUREMENT_ID
  });
});

// API Routes
app.use('/api/medicines', require('./routes/medicines'));
app.use('/api/equipment', require('./routes/equipment'));
app.use('/api/ambulance', require('./routes/ambulance'));
app.use('/api/hospitals', require('./routes/hospitals'));
app.use('/api/chatbot', require('./routes/chatbot'));
app.use('/api/feed', require('./routes/feed'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/vendors', require('./routes/vendors'));

// Socket.io — Ambulance Live Tracking
io.on('connection', (socket) => {
  console.log('🚑 Client connected:', socket.id);

  socket.on('track-ambulance', (data) => {
    // Simulate ambulance movement
    let lat = data.lat || 28.6139;
    let lng = data.lng || 77.2090;
    const destLat = data.destLat || lat + 0.01;
    const destLng = data.destLng || lng + 0.01;
    let step = 0;
    const totalSteps = 30;

    const interval = setInterval(() => {
      step++;
      const progress = step / totalSteps;
      const currentLat = lat + (destLat - lat) * progress;
      const currentLng = lng + (destLng - lng) * progress;
      const eta = Math.max(1, Math.round((totalSteps - step) * 0.5));

      socket.emit('ambulance-location', {
        lat: currentLat,
        lng: currentLng,
        eta: eta,
        progress: Math.round(progress * 100)
      });

      if (step >= totalSteps) {
        clearInterval(interval);
        socket.emit('ambulance-arrived', { message: 'Ambulance has arrived!' });
      }
    }, 2000);

    socket.on('disconnect', () => {
      clearInterval(interval);
      console.log('Client disconnected:', socket.id);
    });
  });
});

// SPA — serve index.html for all non-API routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Export for Vercel serverless
module.exports = app;

// Only start the server if running locally (not on Vercel)
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 3000;
  server.listen(PORT, () => {
    console.log(`\n🏥 CareSetu Server running on http://localhost:${PORT}\n`);
  });
}
