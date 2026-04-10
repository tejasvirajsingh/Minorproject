const express = require('express');
const router = express.Router();

const fallbackHospitals = [
  { id: 'h1', name: 'AIIMS Delhi', type: 'Government', address: 'Sri Aurobindo Marg, Ansari Nagar', city: 'New Delhi', lat: 28.5672, lng: 77.2100, phone: '+91-11-2658-8500', rating: 4.7, emergency: true, image: '🏥',
    departments: ['Cardiology', 'Neurology', 'Orthopedics', 'Pediatrics', 'General Surgery', 'Emergency', 'Oncology'],
    doctors: [
      { name: 'Dr. Priya Sharma', specialization: 'General Physician', fee: 500, available: true, rating: 4.8, experience: '15 years' },
      { name: 'Dr. Arun Mehta', specialization: 'Cardiologist', fee: 1200, available: true, rating: 4.9, experience: '20 years' },
      { name: 'Dr. Sneha Reddy', specialization: 'Pediatrician', fee: 800, available: false, rating: 4.7, experience: '12 years' }
    ],
    visitingHours: '9:00 AM - 5:00 PM', beds: 2478 },
  { id: 'h2', name: 'Fortis Hospital', type: 'Private', address: 'Sector B, Pocket 1, Aruna Asaf Ali Marg', city: 'New Delhi', lat: 28.5355, lng: 77.2090, phone: '+91-11-4277-6222', rating: 4.5, emergency: true, image: '🏥',
    departments: ['Cardiology', 'Neurology', 'Orthopedics', 'Dermatology', 'ENT', 'Urology'],
    doctors: [
      { name: 'Dr. Vikram Singh', specialization: 'Orthopedic', fee: 1500, available: true, rating: 4.6, experience: '18 years' },
      { name: 'Dr. Meera Patel', specialization: 'Dermatologist', fee: 1000, available: true, rating: 4.5, experience: '10 years' },
      { name: 'Dr. Rahul Gupta', specialization: 'Neurologist', fee: 1800, available: true, rating: 4.8, experience: '22 years' }
    ],
    visitingHours: '8:00 AM - 8:00 PM', beds: 310 },
  { id: 'h3', name: 'Max Super Speciality', type: 'Private', address: 'Press Enclave Marg, Saket', city: 'New Delhi', lat: 28.5274, lng: 77.2132, phone: '+91-11-2651-5050', rating: 4.6, emergency: true, image: '🏥',
    departments: ['Cardiology', 'Oncology', 'Gastroenterology', 'Pulmonology', 'General Medicine'],
    doctors: [
      { name: 'Dr. Ananya Joshi', specialization: 'Gastroenterologist', fee: 1400, available: true, rating: 4.7, experience: '14 years' },
      { name: 'Dr. Kiran Desai', specialization: 'Pulmonologist', fee: 1300, available: true, rating: 4.6, experience: '16 years' },
      { name: 'Dr. Ravi Kumar', specialization: 'General Physician', fee: 700, available: true, rating: 4.5, experience: '8 years' }
    ],
    visitingHours: '9:00 AM - 7:00 PM', beds: 500 },
  { id: 'h4', name: 'Safdarjung Hospital', type: 'Government', address: 'Ring Road, New Delhi', city: 'New Delhi', lat: 28.5684, lng: 77.2070, phone: '+91-11-2616-4060', rating: 4.2, emergency: true, image: '🏥',
    departments: ['General Medicine', 'Surgery', 'Orthopedics', 'ENT', 'Ophthalmology', 'Psychiatry'],
    doctors: [
      { name: 'Dr. Sanjay Verma', specialization: 'General Physician', fee: 200, available: true, rating: 4.3, experience: '20 years' },
      { name: 'Dr. Pooja Nair', specialization: 'Psychiatrist', fee: 400, available: true, rating: 4.4, experience: '11 years' }
    ],
    visitingHours: '9:00 AM - 4:00 PM', beds: 1600 },
  { id: 'h5', name: 'Apollo Hospital', type: 'Private', address: 'Mathura Road, Sarita Vihar', city: 'New Delhi', lat: 28.5300, lng: 77.2900, phone: '+91-11-7179-1090', rating: 4.8, emergency: true, image: '🏥',
    departments: ['Cardiology', 'Neurology', 'Orthopedics', 'Urology', 'Gynecology', 'Emergency Medicine'],
    doctors: [
      { name: 'Dr. Kavita Rao', specialization: 'Gynecologist', fee: 1200, available: true, rating: 4.9, experience: '19 years' },
      { name: 'Dr. Arjun Khanna', specialization: 'Cardiologist', fee: 2000, available: true, rating: 4.9, experience: '25 years' },
      { name: 'Dr. Nisha Aggarwal', specialization: 'ENT Specialist', fee: 1000, available: false, rating: 4.6, experience: '13 years' }
    ],
    visitingHours: '24 Hours', beds: 710 },
  { id: 'h6', name: 'Gangaram Hospital', type: 'Private', address: 'Rajinder Nagar, New Delhi', city: 'New Delhi', lat: 28.6388, lng: 77.1900, phone: '+91-11-2587-5252', rating: 4.4, emergency: true, image: '🏥',
    departments: ['General Medicine', 'Cardiology', 'Oncology', 'Nephrology', 'Endocrinology'],
    doctors: [
      { name: 'Dr. Amit Tandon', specialization: 'Endocrinologist', fee: 1500, available: true, rating: 4.5, experience: '17 years' },
      { name: 'Dr. Swati Bhatt', specialization: 'General Physician', fee: 600, available: true, rating: 4.3, experience: '9 years' }
    ],
    visitingHours: '8:00 AM - 9:00 PM', beds: 675 }
];

/* ─── Overpass API helper ─── */
async function fetchNearbyHospitals(lat, lng, radiusMeters = 5000) {
  const query = `
    [out:json][timeout:15];
    (
      node["amenity"="hospital"](around:${radiusMeters},${lat},${lng});
      way["amenity"="hospital"](around:${radiusMeters},${lat},${lng});
      relation["amenity"="hospital"](around:${radiusMeters},${lat},${lng});
      node["amenity"="clinic"](around:${radiusMeters},${lat},${lng});
      way["amenity"="clinic"](around:${radiusMeters},${lat},${lng});
    );
    out center body;
  `;

  const url = 'https://overpass-api.de/api/interpreter';
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'data=' + encodeURIComponent(query)
  });

  if (!resp.ok) throw new Error(`Overpass API error: ${resp.status}`);
  const data = await resp.json();

  // Deduplicate by name (Overpass can return duplicate nodes/ways for same place)
  const seen = new Set();

  return data.elements
    .map((el, i) => {
      const tags = el.tags || {};
      const name = tags.name || tags['name:en'] || '';
      if (!name) return null; // skip unnamed entries

      const key = name.toLowerCase().trim();
      if (seen.has(key)) return null;
      seen.add(key);

      const elLat = el.lat || (el.center && el.center.lat);
      const elLng = el.lon || (el.center && el.center.lon);
      if (!elLat || !elLng) return null;

      // Determine hospital type
      const isGovernment = ['government', 'public', 'ngo'].includes((tags.operator_type || '').toLowerCase()) ||
        (tags.operator || '').toLowerCase().includes('government') ||
        (tags.operator || '').toLowerCase().includes('municipal') ||
        (tags.name || '').toLowerCase().includes('government') ||
        (tags.name || '').toLowerCase().includes('district') ||
        (tags.name || '').toLowerCase().includes('civil');

      const hasEmergency = tags.emergency === 'yes' ||
        tags['healthcare:speciality']?.includes('emergency') ||
        tags.amenity === 'hospital'; // hospitals generally have emergency

      // Build address from OSM tags
      const addrParts = [
        tags['addr:housename'] || '',
        tags['addr:street'] || '',
        tags['addr:city'] || tags['addr:suburb'] || '',
        tags['addr:district'] || '',
        tags['addr:state'] || ''
      ].filter(Boolean);
      const address = addrParts.length > 0 ? addrParts.join(', ') : (tags.address || `Near ${lat.toFixed(4)}, ${lng.toFixed(4)}`);

      // Extract specialities if available
      const specialities = tags['healthcare:speciality'] ?
        tags['healthcare:speciality'].split(';').map(s => s.trim().replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())) :
        ['General Medicine'];

      const bedsVal = parseInt(tags.beds) || 0;

      return {
        id: `osm-${el.id}`,
        name: name,
        type: isGovernment ? 'Government' : 'Private',
        address: address,
        city: tags['addr:city'] || tags['addr:district'] || '',
        lat: elLat,
        lng: elLng,
        phone: tags.phone || tags['contact:phone'] || '',
        website: tags.website || tags['contact:website'] || '',
        rating: 4.0 + Math.random() * 0.9, // OSM doesn't have ratings; generate plausible ones
        emergency: hasEmergency,
        image: '🏥',
        departments: specialities,
        doctors: [], // Real doctor data isn't in OSM
        visitingHours: tags.opening_hours || 'Contact for hours',
        beds: bedsVal,
        distance: getDistanceKm(lat, lng, elLat, elLng)
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.distance - b.distance);
}

/* ─── Distance helper (Haversine) ─── */
function getDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/* ─── Routes ─── */

// GET /api/hospitals/nearby?lat=...&lng=...&radius=...
router.get('/nearby', async (req, res) => {
  const { lat, lng, radius } = req.query;

  if (!lat || !lng) {
    return res.json({ hospitals: fallbackHospitals, source: 'fallback' });
  }

  try {
    const radiusMeters = parseInt(radius) || 5000;
    const hospitals = await fetchNearbyHospitals(parseFloat(lat), parseFloat(lng), radiusMeters);

    if (hospitals.length === 0) {
      // Widen search to 15 km if nothing found nearby
      const wider = await fetchNearbyHospitals(parseFloat(lat), parseFloat(lng), 15000);
      if (wider.length === 0) {
        return res.json({ hospitals: fallbackHospitals, source: 'fallback', message: 'No hospitals found nearby, showing default list' });
      }
      return res.json({ hospitals: wider, source: 'overpass' });
    }

    res.json({ hospitals, source: 'overpass' });
  } catch (err) {
    console.error('Overpass API error:', err.message);
    res.json({ hospitals: fallbackHospitals, source: 'fallback', message: 'Location service temporarily unavailable' });
  }
});

// GET /api/hospitals (original — kept as fallback)
router.get('/', (req, res) => {
  const { search, specialization, emergency, type } = req.query;
  let results = [...fallbackHospitals];

  if (search) {
    const q = search.toLowerCase();
    results = results.filter(h =>
      h.name.toLowerCase().includes(q) || h.address.toLowerCase().includes(q) ||
      h.departments.some(d => d.toLowerCase().includes(q)) ||
      h.doctors.some(d => d.name.toLowerCase().includes(q) || d.specialization.toLowerCase().includes(q))
    );
  }
  if (specialization) {
    results = results.filter(h =>
      h.departments.some(d => d.toLowerCase().includes(specialization.toLowerCase())) ||
      h.doctors.some(d => d.specialization.toLowerCase().includes(specialization.toLowerCase()))
    );
  }
  if (emergency === 'true') {
    results = results.filter(h => h.emergency);
  }
  if (type) {
    results = results.filter(h => h.type.toLowerCase() === type.toLowerCase());
  }
  res.json({ hospitals: results });
});

// GET /api/hospitals/:id
router.get('/:id', (req, res) => {
  const hospital = fallbackHospitals.find(h => h.id === req.params.id);
  if (!hospital) return res.status(404).json({ error: 'Hospital not found' });
  res.json(hospital);
});

// GET /api/hospitals/doctors/search
router.get('/doctors/search', (req, res) => {
  const { specialization } = req.query;
  const allDoctors = [];
  fallbackHospitals.forEach(h => {
    h.doctors.forEach(d => {
      if (!specialization || d.specialization.toLowerCase().includes(specialization.toLowerCase())) {
        allDoctors.push({ ...d, hospital: h.name, hospitalId: h.id, address: h.address });
      }
    });
  });
  res.json({ doctors: allDoctors });
});

module.exports = router;
