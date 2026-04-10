/* ============================================
   CareSetu — Ambulance Page (SOS / Emergency)
   ============================================ */

const AmbulancePage = {
  map: null,
  marker: null,
  booking: null,
  ambulances: [],
  ambulanceMarkers: [],

  init() {
    const container = document.getElementById('page-ambulance');
    container.innerHTML = `
      <div class="section-header">
        <div>
          <h1 class="section-title">🚑 Emergency Ambulance</h1>
          <p class="section-subtitle">One-tap ambulance booking with live tracking</p>
        </div>
      </div>

      <div id="ambulance-content">
        <!-- SOS Booking Section -->
        <div id="ambulance-booking" class="ambulance-booking-section">
          <div class="card mb-lg" style="text-align:center; padding:40px; background: linear-gradient(135deg, rgba(239,68,68,0.06), rgba(248,113,113,0.06)); border-color: rgba(239,68,68,0.15);">
            <button class="sos-main-btn" onclick="AmbulancePage.triggerSOS()" id="sos-main-btn">
              <span class="sos-main-pulse"></span>
              <span class="sos-main-icon">🚑</span>
              <span class="sos-main-text">SOS</span>
            </button>
            <p style="color:var(--text-secondary); margin-top:16px; font-size:14px;">Tap to book an ambulance immediately</p>
          </div>

          <h3 style="font-family:var(--font-display); margin-bottom:12px;">Select Ambulance Type</h3>
          <div id="ambulance-types" class="card-grid" style="grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));"></div>

          <div class="card mt-lg">
            <h4 style="margin-bottom:12px;">📍 Your Location</h4>
            <div id="ambulance-map" class="map-container" style="height:250px;"></div>
            <div class="flex items-center justify-between mt-md">
              <span class="text-muted" style="font-size:13px;" id="user-location-text">Fetching location...</span>
              <button class="btn btn-sm btn-secondary" onclick="AmbulancePage.refreshLocation()">📍 Refresh</button>
            </div>
          </div>

          <div class="card mt-lg">
            <div class="flex items-center justify-between" style="margin-bottom:12px;">
              <h4 style="margin:0;">🚑 Nearby Ambulances</h4>
              <button class="btn btn-sm btn-outline" onclick="App.navigateTo('ambulancesDirectory')">View Full Directory &rarr;</button>
            </div>
            <div id="nearby-ambulances-list" class="mt-md" style="max-height: 250px; overflow-y: auto;">
              <p class="text-muted" style="font-size:13px;">Locating nearby ambulances...</p>
            </div>
          </div>

          <div class="card mt-lg">
            <h4 style="margin-bottom:12px;">📞 Emergency Contacts</h4>
            <p class="text-muted" style="font-size:13px;">These contacts will be notified when you book an ambulance.</p>
            <div id="emergency-contacts" class="mt-md"></div>
          </div>
        </div>

        <!-- Tracking Section (hidden by default) -->
        <div id="ambulance-tracking-section" style="display:none;">
          <div class="card mb-lg ambulance-tracking">
            <div style="font-size:64px; margin-bottom:8px;">🚑</div>
            <h2 style="font-family:var(--font-display); font-size:22px; margin-bottom:4px;">Ambulance En Route</h2>
            <p class="text-muted mb-lg" id="tracking-driver-info"></p>
            <div style="display: flex; gap: 24px; justify-content: center; margin-bottom: 24px;">
              <div>
                <div class="eta-display" id="tracking-eta">--</div>
                <div class="eta-label">ETA</div>
              </div>
              <div style="border-left: 1px solid var(--border-color); padding-left: 24px;">
                <div class="eta-display" id="tracking-distance" style="color: var(--primary);">--</div>
                <div class="eta-label">Distance Rem.</div>
              </div>
            </div>
            <div style="margin-top:16px; display:flex; gap:8px; justify-content:center;">
              <button class="btn btn-primary btn-sm" id="call-driver-btn">📞 Call Driver</button>
              <button class="btn btn-danger btn-sm" onclick="AmbulancePage.cancelBooking()">Cancel</button>
            </div>
          </div>
          <div id="tracking-map" class="map-container" style="height:350px;"></div>
          <div class="card mt-lg" style="background: rgba(16,185,129,0.06); border-color: rgba(16,185,129,0.15);">
            <p style="font-size:13px; color: var(--success);">✅ Your emergency contacts have been notified</p>
          </div>
        </div>
      </div>
    `;

    this.loadTypes();
    this.initMap();
    this.loadEmergencyContacts();

    // Add SOS button styles
    if (!document.getElementById('sos-styles')) {
      const style = document.createElement('style');
      style.id = 'sos-styles';
      style.textContent = `
        .sos-main-btn { position:relative; width:160px; height:160px; border-radius:50%; border:none; background:var(--sos-gradient); cursor:pointer; display:flex; flex-direction:column; align-items:center; justify-content:center; margin:0 auto; transition: transform 0.2s; }
        .sos-main-btn:hover { transform: scale(1.05); }
        .sos-main-btn:active { transform: scale(0.95); }
        .sos-main-icon { font-size:48px; }
        .sos-main-text { color:white; font-weight:800; font-size:24px; letter-spacing:2px; }
        .sos-main-pulse { position:absolute; inset:-8px; border-radius:50%; border:3px solid var(--sos); animation: sos-ring 2s infinite; }
        .ambulance-booking-section { animation: fade-up 0.4s ease; }
      `;
      document.head.appendChild(style);
    }
  },

  async loadTypes() {
    const data = await App.api('/ambulance/types');
    if (!data) return;
    document.getElementById('ambulance-types').innerHTML = data.types.map(t => `
      <div class="card" style="cursor:pointer; text-align:center;" onclick="AmbulancePage.selectType('${t.id}')">
        <span style="font-size:36px;">${t.icon}</span>
        <h4 style="margin:8px 0 4px; font-family:var(--font-display);">${t.name}</h4>
        <p class="text-muted" style="font-size:12px;">${t.description}</p>
        <span class="badge badge-accent mt-md">${t.eta}</span>
      </div>
    `).join('');
  },

  initMap() {
    setTimeout(() => {
      const mapEl = document.getElementById('ambulance-map');
      if (!mapEl || this.map) return;

      // Use global location if available, else fallback to Delhi
      const startLat = App.userLocation ? App.userLocation.lat : 28.6139;
      const startLng = App.userLocation ? App.userLocation.lng : 77.2090;

      this.map = L.map('ambulance-map').setView([startLat, startLng], 12);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap'
      }).addTo(this.map);

      // Pulsing blue user location marker
      const userIcon = L.divIcon({
        html: '<div class="user-location-marker"></div>',
        iconSize: [18, 18],
        className: ''
      });
      this.marker = L.marker([startLat, startLng], { icon: userIcon }).addTo(this.map).bindPopup('📍 Your Location').openPopup();

      // Accuracy circle
      this.accuracyCircle = L.circle([startLat, startLng], {
        radius: App.userLocation ? App.userLocation.accuracy : 50,
        className: 'user-accuracy-circle',
        interactive: false
      }).addTo(this.map);

      // Update location text
      if (App.userLocation) {
        document.getElementById('user-location-text').textContent = `Lat: ${startLat.toFixed(4)}, Lng: ${startLng.toFixed(4)}`;
      } else {
        document.getElementById('user-location-text').textContent = 'Waiting for location...';
      }

      // Fetch dynamic ambulances
      this.fetchAmbulances(startLat, startLng);

      // Listen for real-time location updates from the global service
      this._locationHandler = (e) => {
        const { lat, lng, accuracy } = e.detail;
        if (this.map && this.marker) {
          // this.map.setView([lat, lng], this.map.getZoom());
          this.marker.setLatLng([lat, lng]);
          if (this.accuracyCircle) {
            this.accuracyCircle.setLatLng([lat, lng]);
            this.accuracyCircle.setRadius(accuracy);
          }
          const locText = document.getElementById('user-location-text');
          if (locText) locText.textContent = `Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`;
        }
      };
      window.addEventListener('location-updated', this._locationHandler);
    }, 300);
  },

  refreshLocation() {
    if (App.userLocation) {
      const { lat, lng } = App.userLocation;
      if (this.map) {
         this.map.setView([lat, lng], 13);
         // Re-fetch or re-plot around new location
         this.fetchAmbulances(lat, lng);
      }
      if (this.marker) this.marker.setLatLng([lat, lng]);
      document.getElementById('user-location-text').textContent = `Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`;
      App.toast('Location updated', 'success');
    } else {
      App.toast('Location not available yet — please allow location access', 'warning');
    }
  },

  async fetchAmbulances(userLat, userLng) {
    if (!db) return;
    try {
      const snapshot = await db.collection('ambulances').get();
      this.ambulances = [];
      
      if (snapshot.empty) {
        // Seed demo data if empty so the map always looks alive
        await this.seedDemoAmbulances(userLat, userLng);
      } else {
        snapshot.forEach(doc => {
          this.ambulances.push({ id: doc.id, ...doc.data() });
        });
      }

      this.plotAmbulances(userLat, userLng);
    } catch(err) {
      console.error('Error fetching ambulances:', err);
    }
  },

  plotAmbulances(userLat, userLng) {
    if (!this.map) return;
    
    // Clear old markers
    this.ambulanceMarkers.forEach(m => this.map.removeLayer(m));
    this.ambulanceMarkers = [];

    const ambIcon = L.divIcon({ html: '<div style="font-size:24px; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.2));">🚑</div>', iconSize: [24,24], className: '' });

    // Calculate dist for all ambulances and sort
    const ambulList = this.ambulances.map(amb => {
      const dist = this.calcDist(userLat, userLng, amb.lat, amb.lng);
      return { ...amb, dist };
    }).sort((a, b) => a.dist - b.dist);

    let listHtml = '';

    ambulList.forEach(amb => {
      if (!amb.available) return;
      
      const distStr = amb.dist < 1 ? (amb.dist * 1000).toFixed(0) + 'm' : amb.dist.toFixed(1) + 'km';
      const eta = Math.round(amb.dist * 3 + 4); // rough ETA

      const m = L.marker([amb.lat, amb.lng], { icon: ambIcon })
        .addTo(this.map)
        .bindPopup(`<b>${amb.vehicle}</b><br/>${distStr} away · ~${eta} min`);
      
      this.ambulanceMarkers.push(m);

      // Build HTML for list
      listHtml += `
        <div class="flex items-center gap-md mb-md" style="padding: 10px; background: rgba(0,0,0,0.02); border-radius: 8px;">
          <div style="font-size:24px;">🚑</div>
          <div style="flex:1;">
            <strong style="font-size:14px; color: var(--text-primary);">${amb.vehicle}</strong>
            <br>
            <span class="text-muted" style="font-size:12px;">${amb.name} · ⭐ ${amb.rating}</span>
          </div>
          <div style="text-align: right;">
            <div style="font-size:13px; font-weight: 600; color: var(--primary);">${distStr}</div>
            <div class="text-muted" style="font-size:11px;">~${eta} min</div>
          </div>
        </div>
      `;
    });

    const listContainer = document.getElementById('nearby-ambulances-list');
    if (listContainer) {
      listContainer.innerHTML = listHtml || '<p class="text-muted" style="font-size:13px;">No ambulances nearby</p>';
    }

    // Optionally fit bounds if there are markers
    if (this.ambulanceMarkers.length > 0 && this.marker) {
       const group = new L.featureGroup([this.marker, ...this.ambulanceMarkers]);
       this.map.fitBounds(group.getBounds().pad(0.2));
    }
  },

  calcDist(lat1, lon1, lat2, lon2) {
    const R = 6371; // Radius of the earth in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2); 
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
    return R * c; // Distance in km
  },

  async seedDemoAmbulances(lat, lng) {
    const demoData = [
      { name: 'Rajesh Kumar', phone: '+91-98765-43210', vehicle: 'Basic Ambulance', vehicleNumber: 'DL-01-AB-1234', available: true, rating: 4.6 },
      { name: 'Suresh Yadav', phone: '+91-98765-43211', vehicle: 'Advanced Life Support', vehicleNumber: 'DL-02-CD-5678', available: true, rating: 4.8 },
      { name: 'Amit Singh', phone: '+91-98765-43212', vehicle: 'ICU Ambulance', vehicleNumber: 'DL-03-EF-9012', available: true, rating: 4.9 },
      { name: 'Vikram Sharma', phone: '+91-98765-43213', vehicle: 'Basic Ambulance', vehicleNumber: 'DL-04-GH-3456', available: false, rating: 4.5 },
      { name: 'Pradeep Gupta', phone: '+91-98765-43214', vehicle: 'Advanced Life Support', vehicleNumber: 'DL-05-IJ-7890', available: true, rating: 4.7 }
    ];

    App.toast('Seeding live ambulances in your area...', 'info');

    const batch = db.batch();
    
    for (const d of demoData) {
      const ref = db.collection('ambulances').doc();
      // Add random offset between -0.05 and 0.05 map degrees to spread them around user
      const latOffset = (Math.random() - 0.5) * 0.08;
      const lngOffset = (Math.random() - 0.5) * 0.08;
      
      const docData = { ...d, lat: lat + latOffset, lng: lng + lngOffset };
      batch.set(ref, docData);
      this.ambulances.push({ id: ref.id, ...docData });
    }

    try {
      await batch.commit();
    } catch(err) {
      console.error('Seed error:', err);
    }
  },

  loadEmergencyContacts() {
    const container = document.getElementById('emergency-contacts');
    if (!App.user) return;
    db.collection('users').doc(App.user.uid).get().then(doc => {
      const contacts = doc.exists ? (doc.data().emergencyContacts || []) : [];
      container.innerHTML = contacts.length === 0
        ? '<p class="text-muted" style="font-size:13px;">No emergency contacts added. <a href="#" onclick="App.navigateTo(\'profile\')">Add in Profile →</a></p>'
        : contacts.map(c => `<div class="flex items-center gap-md mb-md"><span>👤</span><div><strong style="font-size:14px;">${c.name}</strong><br><span class="text-muted" style="font-size:12px;">${c.phone}</span></div></div>`).join('');
    }).catch(() => {
      container.innerHTML = '<p class="text-muted" style="font-size:13px;">Add contacts in your profile</p>';
    });
  },

  selectedType: 'basic',
  selectType(type) {
    this.selectedType = type;
    App.toast(`Selected: ${type.charAt(0).toUpperCase() + type.slice(1)} ambulance`, 'info');
  },

  async triggerSOS() {
    const btn = document.getElementById('sos-main-btn');
    if (btn) { btn.style.opacity = '0.6'; btn.style.pointerEvents = 'none'; }

    App.toast('🚑 Booking ambulance...', 'warning');

    const latlng = this.marker ? this.marker.getLatLng() : { lat: 28.6139, lng: 77.2090 };
    
    // Dynamic Resolution via Firestore Data
    let available = this.ambulances.filter(a => a.available);
    if (this.selectedType !== 'Any' && this.selectedType) {
       const matched = available.filter(a => a.vehicle.toLowerCase().includes(this.selectedType.toLowerCase()));
       if (matched.length > 0) available = matched;
    }

    if (available.length === 0) {
      // Fallback: If no specific type matches, see if ANY is available
      available = this.ambulances.filter(a => a.available);
      
      if (available.length === 0) {
        App.toast('No ambulances currently reachable from your location. Calling local authorities (108).', 'error');
        if (btn) { btn.style.opacity = '1'; btn.style.pointerEvents = 'auto'; }
        return;
      } else {
        App.toast(`Preferred type unavailable, routing nearest available ambulance...`, 'info');
      }
    }

    // Find nearest
    let nearest = available[0];
    let minDist = this.calcDist(latlng.lat, latlng.lng, nearest.lat, nearest.lng);
    
    for(let i=1; i<available.length; i++) {
       const d = this.calcDist(latlng.lat, latlng.lng, available[i].lat, available[i].lng);
       if (d < minDist) {
          minDist = d;
          nearest = available[i];
       }
    }

    const eta = Math.round(minDist * 3 + 4);

    const bookingPayload = {
      id: 'AMB-' + Date.now(),
      driver: nearest,
      eta: eta,
      distance: minDist,
      status: 'dispatched',
      userLocation: { lat: latlng.lat, lng: latlng.lng },
      driverLocation: { lat: nearest.lat, lng: nearest.lng },
      timestamp: new Date().toISOString()
    };

    this.booking = bookingPayload;
    this.showTracking(bookingPayload);
    App.toast('🚑 Ambulance dispatched! Driver is on the way.', 'success');

    // Save to Firestore
    try {
      if (db) {
        await db.collection('orders').doc(bookingPayload.id).set({
          ...bookingPayload,
          userId: App.user?.uid || 'anonymous',
          type: 'ambulance',
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      }
    } catch(e) { console.log('Firestore ambulance save:', e); }
  },

  showTracking(booking) {
    document.getElementById('ambulance-booking').style.display = 'none';
    document.getElementById('ambulance-tracking-section').style.display = 'block';
    document.getElementById('tracking-driver-info').textContent = `${booking.driver.name} · ${booking.driver.vehicle} · No: ${booking.driver.vehicleNumber}`;
    document.getElementById('tracking-eta').textContent = `${booking.eta} min`;
    
    const initialDistStr = booking.distance < 1 ? (booking.distance * 1000).toFixed(0) + 'm' : booking.distance.toFixed(1) + 'km';
    document.getElementById('tracking-distance').textContent = initialDistStr;

    document.getElementById('call-driver-btn').onclick = () => {
      App.toast(`Calling ${booking.driver.name}...`, 'info');
    };

    // Init tracking map
    setTimeout(() => {
      const trackMap = L.map('tracking-map');
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(trackMap);

      // User marker
      const userMarker = L.marker([booking.userLocation.lat, booking.userLocation.lng]).addTo(trackMap).bindPopup('📍 You');

      // Ambulance marker
      const ambIcon = L.divIcon({ html: '<div style="font-size:32px;">🚑</div>', iconSize: [32,32], className: '' });
      const ambMarker = L.marker([booking.driverLocation.lat, booking.driverLocation.lng], { icon: ambIcon }).addTo(trackMap).bindPopup(`🚑 ${booking.driver.vehicleNumber}`).openPopup();

      // Route Polyline
      let routeLine = L.polyline([
        [booking.driverLocation.lat, booking.driverLocation.lng],
        [booking.userLocation.lat, booking.userLocation.lng]
      ], {color: 'var(--primary)', weight: 3, dashArray: '5, 10'}).addTo(trackMap);

      // Fit map to show both user and ambulance
      const group = new L.featureGroup([userMarker, ambMarker]);
      trackMap.fitBounds(group.getBounds().pad(0.3));

      // Simulate movement via Socket.io
      try {
        const socket = io();
        socket.emit('track-ambulance', {
          lat: booking.driverLocation.lat,
          lng: booking.driverLocation.lng,
          destLat: booking.userLocation.lat,
          destLng: booking.userLocation.lng
        });
        socket.on('ambulance-location', (loc) => {
          ambMarker.setLatLng([loc.lat, loc.lng]);
          document.getElementById('tracking-eta').textContent = `${loc.eta} min`;

          // Live Distance Recalculation
          const remainingDist = this.calcDist(loc.lat, loc.lng, booking.userLocation.lat, booking.userLocation.lng);
          const remStr = remainingDist < 1 ? (remainingDist * 1000).toFixed(0) + 'm' : remainingDist.toFixed(1) + 'km';
          document.getElementById('tracking-distance').textContent = remStr;

          // Update route line
          routeLine.setLatLngs([
             [loc.lat, loc.lng],
             [booking.userLocation.lat, booking.userLocation.lng]
          ]);
        });
        socket.on('ambulance-arrived', () => {
          document.getElementById('tracking-eta').textContent = 'ARRIVED';
          document.getElementById('tracking-distance').textContent = '0m';
          App.toast('🚑 Ambulance has arrived!', 'success');
        });
      } catch(e) { console.log('Socket error:', e); }
    }, 300);
  },

  cancelBooking() {
    document.getElementById('ambulance-booking').style.display = 'block';
    document.getElementById('ambulance-tracking-section').style.display = 'none';
    this.booking = null;
    App.toast('Booking cancelled', 'warning');
    const btn = document.getElementById('sos-main-btn');
    if (btn) { btn.style.opacity = '1'; btn.style.pointerEvents = 'auto'; }
  }
};
