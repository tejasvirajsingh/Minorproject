const express = require('express');
const router = express.Router();

const equipment = [
  { id: 'e1', name: 'Wheelchair — Standard', category: 'Mobility', buyPrice: 8500, rentDaily: 150, rentWeekly: 800, rentMonthly: 2500, image: '🦽', description: 'Foldable manual wheelchair with footrests', vendor: 'CareEquip India', vendorRating: 4.6, available: true, specs: { weight: '14 kg', capacity: '120 kg', material: 'Steel frame', foldable: 'Yes' } },
  { id: 'e2', name: 'Oxygen Concentrator 5L', category: 'Respiratory', buyPrice: 45000, rentDaily: 500, rentWeekly: 2800, rentMonthly: 9000, image: '💨', description: 'Portable 5-liter oxygen concentrator', vendor: 'MedEquip Solutions', vendorRating: 4.8, available: true, specs: { flow: '1-5 LPM', weight: '6.8 kg', noise: '40 dB', warranty: '2 years' } },
  { id: 'e3', name: 'Pulse Oximeter', category: 'Monitoring', buyPrice: 1200, rentDaily: 50, rentWeekly: 250, rentMonthly: 800, image: '❤️', description: 'Fingertip SpO2 and heart rate monitor', vendor: 'CareEquip India', vendorRating: 4.6, available: true, specs: { display: 'OLED', battery: '2x AAA', accuracy: '±2%', weight: '50g' } },
  { id: 'e4', name: 'Hospital Bed — Manual', category: 'Home Care', buyPrice: 25000, rentDaily: 350, rentWeekly: 2000, rentMonthly: 6500, image: '🛏️', description: '2-crank manual hospital bed with mattress', vendor: 'MedEquip Solutions', vendorRating: 4.8, available: true, specs: { size: '200x90 cm', adjustable: 'Height & back', side_rails: 'Yes', mattress: 'Included' } },
  { id: 'e5', name: 'Nebulizer Machine', category: 'Respiratory', buyPrice: 2200, rentDaily: 80, rentWeekly: 400, rentMonthly: 1200, image: '💨', description: 'Compressor nebulizer for respiratory therapy', vendor: 'CareEquip India', vendorRating: 4.6, available: true, specs: { type: 'Compressor', capacity: '6ml', rate: '0.2ml/min', masks: 'Adult + Child' } },
  { id: 'e6', name: 'BP Monitor — Digital', category: 'Monitoring', buyPrice: 1800, rentDaily: 60, rentWeekly: 300, rentMonthly: 900, image: '🩺', description: 'Automatic digital blood pressure monitor', vendor: 'MedEquip Solutions', vendorRating: 4.8, available: true, specs: { type: 'Upper arm', memory: '60 readings', cuff: 'Universal', display: 'Large LCD' } },
  { id: 'e7', name: 'Walker — Foldable', category: 'Mobility', buyPrice: 2500, rentDaily: 80, rentWeekly: 400, rentMonthly: 1200, image: '🦯', description: 'Lightweight aluminum foldable walker', vendor: 'CareEquip India', vendorRating: 4.6, available: true, specs: { material: 'Aluminium', weight: '2.5 kg', adjustable: 'Yes', foldable: 'Yes' } },
  { id: 'e8', name: 'CPAP Machine', category: 'Respiratory', buyPrice: 55000, rentDaily: 600, rentWeekly: 3500, rentMonthly: 12000, image: '💨', description: 'Continuous positive airway pressure device for sleep apnea', vendor: 'MedEquip Solutions', vendorRating: 4.8, available: true, specs: { pressure: '4-20 cmH2O', humidifier: 'Heated', data: 'SD card', noise: '28 dB' } },
  { id: 'e9', name: 'Glucometer Kit', category: 'Monitoring', buyPrice: 900, rentDaily: 40, rentWeekly: 200, rentMonthly: 600, image: '🩸', description: 'Blood glucose monitoring system with 25 strips', vendor: 'CareEquip India', vendorRating: 4.6, available: true, specs: { sample: '0.5µL', time: '5 seconds', memory: '500 results', strips: '25 included' } },
  { id: 'e10', name: 'Air Mattress — Anti-Bedsore', category: 'Home Care', buyPrice: 4500, rentDaily: 120, rentWeekly: 650, rentMonthly: 2000, image: '🛏️', description: 'Alternating pressure air mattress to prevent bedsores', vendor: 'MedEquip Solutions', vendorRating: 4.8, available: true, specs: { cells: '130 bubble', pump: 'Included', material: 'PVC', size: 'Standard' } },
  { id: 'e11', name: 'Suction Machine', category: 'Home Care', buyPrice: 8000, rentDaily: 200, rentWeekly: 1100, rentMonthly: 3500, image: '🏥', description: 'Portable suction apparatus for airway clearance', vendor: 'CareEquip India', vendorRating: 4.6, available: true, specs: { vacuum: '80 kPa', jar: '1000ml', weight: '3.5 kg', power: 'AC/DC' } },
  { id: 'e12', name: 'Knee Brace — Hinged', category: 'Mobility', buyPrice: 3200, rentDaily: 90, rentWeekly: 450, rentMonthly: 1400, image: '🦿', description: 'Adjustable hinged knee support brace', vendor: 'MedEquip Solutions', vendorRating: 4.8, available: true, specs: { size: 'Adjustable', hinges: 'Polycentric', material: 'Neoprene', support: 'Medium-High' } }
];

const categories = ['All', 'Mobility', 'Respiratory', 'Monitoring', 'Home Care'];

// GET /api/equipment
router.get('/', (req, res) => {
  const { search, category } = req.query;
  let results = [...equipment];
  if (search) {
    const q = search.toLowerCase();
    results = results.filter(e => e.name.toLowerCase().includes(q) || e.description.toLowerCase().includes(q) || e.category.toLowerCase().includes(q));
  }
  if (category && category !== 'All') {
    results = results.filter(e => e.category === category);
  }
  res.json({ equipment: results, categories });
});

// GET /api/equipment/:id
router.get('/:id', (req, res) => {
  const item = equipment.find(e => e.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Equipment not found' });
  res.json(item);
});

module.exports = router;
