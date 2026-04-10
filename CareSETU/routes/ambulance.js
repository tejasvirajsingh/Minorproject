const express = require('express');
const router = express.Router();

// GET /api/ambulance/types
router.get('/types', (req, res) => {
  res.json({
    types: [
      { id: 'basic', name: 'Basic', icon: '🚑', description: 'Patient transport with basic first aid', eta: '8-12 min' },
      { id: 'advanced', name: 'Advanced Life Support', icon: '🏥', description: 'Equipped with defibrillator, ventilator & medications', eta: '10-15 min' },
      { id: 'icu', name: 'ICU on Wheels', icon: '⚕️', description: 'Full ICU setup with doctor onboard', eta: '12-18 min' },
      { id: 'any', name: 'Any Available', icon: '🚨', description: 'Fastest available ambulance nearby', eta: '5-10 min' }
    ]
  });
});

// Stats are now generally handled frontend-side with firestore aggregations if needed
router.get('/stats', (req, res) => {
  res.json({ ready: 'Dynamic' });
});

module.exports = router;
