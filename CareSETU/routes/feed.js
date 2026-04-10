const express = require('express');
const router = express.Router();

const feedItems = [
  { id: 'f1', title: 'Free Eye Check-up Camp', type: 'camp', category: 'Camps', organizer: 'Lions Club Delhi', date: '2026-03-22', time: '9:00 AM - 4:00 PM', location: 'Community Hall, Lajpat Nagar', city: 'New Delhi', description: 'Free eye screening, cataract detection, and spectacle distribution for senior citizens.', image: '👁️', spots: 200, registered: 145 },
  { id: 'f2', title: 'COVID Booster Vaccination Drive', type: 'vaccination', category: 'Vaccinations', organizer: 'Delhi Health Department', date: '2026-03-25', time: '10:00 AM - 3:00 PM', location: 'PHC Saket, Near PVR', city: 'New Delhi', description: 'Free COVID-19 booster doses for all adults. Bring Aadhaar card.', image: '💉', spots: 500, registered: 320 },
  { id: 'f3', title: 'Blood Donation Camp', type: 'blood_donation', category: 'Blood Donation', organizer: 'Red Cross Society', date: '2026-03-20', time: '8:00 AM - 2:00 PM', location: 'Red Cross Bhawan, Golf Links', city: 'New Delhi', description: 'Urgent need for O+ and B+ blood groups. Every donation saves 3 lives.', image: '🩸', spots: 100, registered: 67 },
  { id: 'f4', title: 'Diabetes Awareness Workshop', type: 'awareness', category: 'Awareness', organizer: 'Apollo Hospitals', date: '2026-03-28', time: '11:00 AM - 1:00 PM', location: 'Apollo Hospital, Sarita Vihar', city: 'New Delhi', description: 'Learn about diabetes prevention, diet management, and free sugar testing.', image: '📊', spots: 80, registered: 52 },
  { id: 'f5', title: 'Free Dental Check-up', type: 'camp', category: 'Camps', organizer: 'Dental Council of India', date: '2026-04-02', time: '10:00 AM - 5:00 PM', location: 'Govt. Dental College, ITO', city: 'New Delhi', description: 'Free dental examination, cleaning, and consultation for all ages.', image: '🦷', spots: 150, registered: 89 },
  { id: 'f6', title: 'Mental Health Awareness Session', type: 'awareness', category: 'Awareness', organizer: 'NIMHANS & Delhi Govt', date: '2026-04-05', time: '3:00 PM - 5:00 PM', location: 'Virtual (Zoom)', city: 'Online', description: 'Expert panel discussion on stress management, anxiety, and when to seek professional help.', image: '🧠', spots: 300, registered: 178 },
  { id: 'f7', title: 'Polio Vaccination Drive', type: 'vaccination', category: 'Vaccinations', organizer: 'WHO & UNICEF India', date: '2026-04-10', time: '8:00 AM - 5:00 PM', location: 'All Anganwadi Centers', city: 'Pan India', description: 'National Pulse Polio Immunization for children under 5 years.', image: '💉', spots: 1000, registered: 0 },
  { id: 'f8', title: 'Yoga & Heart Health Camp', type: 'camp', category: 'Camps', organizer: 'Patanjali & AIIMS', date: '2026-04-08', time: '6:00 AM - 9:00 AM', location: 'Nehru Park, Chanakyapuri', city: 'New Delhi', description: 'Free yoga session with cardiologists. BP and cholesterol screening included.', image: '🧘', spots: 200, registered: 134 }
];

const categories = ['All', 'Camps', 'Vaccinations', 'Blood Donation', 'Awareness'];

// GET /api/feed
router.get('/', (req, res) => {
  const { category } = req.query;
  let results = [...feedItems];
  if (category && category !== 'All') {
    results = results.filter(f => f.category === category);
  }
  // Sort by date (nearest first)
  results.sort((a, b) => new Date(a.date) - new Date(b.date));
  res.json({ feed: results, categories });
});

// POST /api/feed/:id/register
router.post('/:id/register', (req, res) => {
  const item = feedItems.find(f => f.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Event not found' });
  if (item.registered >= item.spots) return res.status(400).json({ error: 'Event is full' });
  item.registered++;
  res.json({ success: true, message: `Registered for ${item.title}`, spotsLeft: item.spots - item.registered });
});

module.exports = router;
