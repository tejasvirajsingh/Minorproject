const express = require('express');
const router = express.Router();

// Mock medicine data — in production, this would come from Firestore
const medicines = [
  { id: 'm1', name: 'Paracetamol 500mg', brand: 'Crocin', category: 'Pain Relief', price: 30, mrp: 35, image: '💊', description: 'For fever and mild pain relief', vendor: 'MedPlus Pharmacy', vendorRating: 4.5, inStock: true, prescriptionRequired: false, unit: 'Strip of 15' },
  { id: 'm2', name: 'Azithromycin 500mg', brand: 'Azee', category: 'Antibiotics', price: 95, mrp: 110, image: '💊', description: 'Antibiotic for bacterial infections', vendor: 'Apollo Pharmacy', vendorRating: 4.7, inStock: true, prescriptionRequired: true, unit: 'Strip of 3' },
  { id: 'm3', name: 'Cetirizine 10mg', brand: 'Alerid', category: 'Allergy', price: 25, mrp: 30, image: '💊', description: 'Antihistamine for allergy relief', vendor: 'MedPlus Pharmacy', vendorRating: 4.5, inStock: true, prescriptionRequired: false, unit: 'Strip of 10' },
  { id: 'm4', name: 'Omeprazole 20mg', brand: 'Omez', category: 'Digestive', price: 65, mrp: 80, image: '💊', description: 'For acidity and acid reflux', vendor: 'Netmeds Store', vendorRating: 4.3, inStock: true, prescriptionRequired: false, unit: 'Strip of 15' },
  { id: 'm5', name: 'Amoxicillin 500mg', brand: 'Mox', category: 'Antibiotics', price: 85, mrp: 100, image: '💊', description: 'Broad-spectrum antibiotic', vendor: 'Apollo Pharmacy', vendorRating: 4.7, inStock: true, prescriptionRequired: true, unit: 'Strip of 10' },
  { id: 'm6', name: 'Metformin 500mg', brand: 'Glycomet', category: 'Diabetes', price: 45, mrp: 55, image: '💊', description: 'For type 2 diabetes management', vendor: 'MedPlus Pharmacy', vendorRating: 4.5, inStock: true, prescriptionRequired: true, unit: 'Strip of 20' },
  { id: 'm7', name: 'Ibuprofen 400mg', brand: 'Brufen', category: 'Pain Relief', price: 35, mrp: 42, image: '💊', description: 'Anti-inflammatory pain reliever', vendor: 'Netmeds Store', vendorRating: 4.3, inStock: true, prescriptionRequired: false, unit: 'Strip of 15' },
  { id: 'm8', name: 'Vitamin D3 60K IU', brand: 'D-Rise', category: 'Vitamins', price: 120, mrp: 150, image: '💊', description: 'Weekly vitamin D supplement', vendor: 'Apollo Pharmacy', vendorRating: 4.7, inStock: true, prescriptionRequired: false, unit: 'Pack of 8' },
  { id: 'm9', name: 'Pantoprazole 40mg', brand: 'Pan-D', category: 'Digestive', price: 110, mrp: 130, image: '💊', description: 'For GERD and peptic ulcers', vendor: 'MedPlus Pharmacy', vendorRating: 4.5, inStock: true, prescriptionRequired: true, unit: 'Strip of 15' },
  { id: 'm10', name: 'ORS Sachets', brand: 'Electral', category: 'Hydration', price: 22, mrp: 25, image: '💊', description: 'Oral rehydration salts', vendor: 'Netmeds Store', vendorRating: 4.3, inStock: true, prescriptionRequired: false, unit: 'Pack of 4' },
  { id: 'm11', name: 'Cough Syrup 100ml', brand: 'Benadryl', category: 'Cold & Cough', price: 95, mrp: 110, image: '🧴', description: 'For dry and tickly cough', vendor: 'Apollo Pharmacy', vendorRating: 4.7, inStock: true, prescriptionRequired: false, unit: 'Bottle' },
  { id: 'm12', name: 'Multivitamin Tablets', brand: 'Supradyn', category: 'Vitamins', price: 180, mrp: 210, image: '💊', description: 'Daily multivitamin supplement', vendor: 'MedPlus Pharmacy', vendorRating: 4.5, inStock: true, prescriptionRequired: false, unit: 'Strip of 15' },
  { id: 'm13', name: 'Diclofenac Gel 30g', brand: 'Voveran', category: 'Pain Relief', price: 80, mrp: 95, image: '🧴', description: 'Topical pain relief gel', vendor: 'Netmeds Store', vendorRating: 4.3, inStock: true, prescriptionRequired: false, unit: 'Tube' },
  { id: 'm14', name: 'Dolo 650mg', brand: 'Dolo', category: 'Pain Relief', price: 32, mrp: 38, image: '💊', description: 'Paracetamol for fever and body pain', vendor: 'Apollo Pharmacy', vendorRating: 4.7, inStock: true, prescriptionRequired: false, unit: 'Strip of 15' },
  { id: 'm15', name: 'Limcee Vitamin C', brand: 'Limcee', category: 'Vitamins', price: 25, mrp: 30, image: '💊', description: 'Chewable Vitamin C tablets', vendor: 'MedPlus Pharmacy', vendorRating: 4.5, inStock: true, prescriptionRequired: false, unit: 'Strip of 15' }
];

const categories = ['All', 'Pain Relief', 'Antibiotics', 'Allergy', 'Digestive', 'Diabetes', 'Vitamins', 'Cold & Cough', 'Hydration'];

// GET /api/medicines — search and browse
router.get('/', (req, res) => {
  const { search, category } = req.query;
  let results = [...medicines];
  if (search) {
    const q = search.toLowerCase();
    results = results.filter(m => m.name.toLowerCase().includes(q) || m.brand.toLowerCase().includes(q) || m.category.toLowerCase().includes(q) || m.description.toLowerCase().includes(q));
  }
  if (category && category !== 'All') {
    results = results.filter(m => m.category === category);
  }
  res.json({ medicines: results, categories });
});

// GET /api/medicines/:id
router.get('/:id', (req, res) => {
  const med = medicines.find(m => m.id === req.params.id);
  if (!med) return res.status(404).json({ error: 'Medicine not found' });
  res.json(med);
});

module.exports = router;
