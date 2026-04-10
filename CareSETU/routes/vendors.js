const express = require('express');
const router = express.Router();

const vendors = [
  { id: 'v1', name: 'Apollo Pharmacy', type: 'pharmacy', rating: 4.7, reviews: 234, address: 'Sarita Vihar, New Delhi', phone: '+91-98765-00001', verified: true, image: '💊' },
  { id: 'v2', name: 'MedPlus Pharmacy', type: 'pharmacy', rating: 4.5, reviews: 189, address: 'Lajpat Nagar, New Delhi', phone: '+91-98765-00002', verified: true, image: '💊' },
  { id: 'v3', name: 'Netmeds Store', type: 'pharmacy', rating: 4.3, reviews: 145, address: 'Karol Bagh, New Delhi', phone: '+91-98765-00003', verified: true, image: '💊' },
  { id: 'v4', name: 'CareEquip India', type: 'equipment', rating: 4.6, reviews: 98, address: 'Nehru Place, New Delhi', phone: '+91-98765-00004', verified: true, image: '🛏️' },
  { id: 'v5', name: 'MedEquip Solutions', type: 'equipment', rating: 4.8, reviews: 156, address: 'Saket, New Delhi', phone: '+91-98765-00005', verified: true, image: '🛏️' }
];

// GET /api/vendors
router.get('/', (req, res) => {
  const { type } = req.query;
  let results = [...vendors];
  if (type) results = results.filter(v => v.type === type);
  res.json({ vendors: results });
});

// GET /api/vendors/:id
router.get('/:id', (req, res) => {
  const vendor = vendors.find(v => v.id === req.params.id);
  if (!vendor) return res.status(404).json({ error: 'Vendor not found' });
  res.json(vendor);
});

// POST /api/vendors/:id/rate
router.post('/:id/rate', (req, res) => {
  const vendor = vendors.find(v => v.id === req.params.id);
  if (!vendor) return res.status(404).json({ error: 'Vendor not found' });
  const { rating, review } = req.body;
  // Simulated rating update
  vendor.rating = Math.round(((vendor.rating * vendor.reviews + rating) / (vendor.reviews + 1)) * 10) / 10;
  vendor.reviews++;
  res.json({ success: true, newRating: vendor.rating, totalReviews: vendor.reviews });
});

module.exports = router;
