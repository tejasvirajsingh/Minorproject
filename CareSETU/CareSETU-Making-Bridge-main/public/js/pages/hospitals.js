/* ============================================
   CareSetu — Hospitals Page (Real-Time Nearby)
   ============================================ */

const HospitalsPage = {
  hospitals: [],
  map: null,
  hospitalMarkersLayer: null,
  lastFetchedLat: null,
  lastFetchedLng: null,
  searchRadiusKm: 5, // Default search radius
  isLoading: false,
  activeTypeFilter: 'all',
  activeSearchQuery: '',

  async init() {
    const container = document.getElementById('page-hospitals');
    container.innerHTML = '<div class="skeleton skeleton-card" style="height:300px;"></div><div class="card-grid mt-lg">' + Array(4).fill('<div class="skeleton skeleton-card"></div>').join('') + '</div>';

    // Check if we have the user's location already
    if (App.userLocation) {
      await this.fetchNearby(App.userLocation.lat, App.userLocation.lng, container);
    } else {
      // Show a detecting state, listen for location
      this.showLocationPending(container);
      this._initLocationHandler = async (e) => {
        const { lat, lng } = e.detail;
        window.removeEventListener('location-updated', this._initLocationHandler);
        await this.fetchNearby(lat, lng, container);
      };
      window.addEventListener('location-updated', this._initLocationHandler);

      // Also set a timeout to fall back if location takes too long
      this._fallbackTimer = setTimeout(async () => {
        if (this.hospitals.length === 0) {
          window.removeEventListener('location-updated', this._initLocationHandler);
          await this.fetchFallback(container);
        }
      }, 8000);
    }
  },

  showLocationPending(container) {
    container.innerHTML = `
      <div class="section-header">
        <div>
          <h1 class="section-title">🏥 Hospitals & Doctors</h1>
          <p class="section-subtitle">Find hospitals, clinics, and specialists near you</p>
        </div>
      </div>
      <div class="card" style="text-align:center; padding:48px 24px;">
        <div style="font-size:48px; margin-bottom:16px;" class="location-spin">📍</div>
        <h3 style="margin-bottom:8px;">Detecting your location…</h3>
        <p class="text-muted" style="font-size:14px;">We need your location to show nearby hospitals.<br>Please allow location access when prompted.</p>
      </div>
    `;
  },

  async fetchNearby(lat, lng, container) {
    if (this.isLoading) return;
    this.isLoading = true;
    if (this._fallbackTimer) clearTimeout(this._fallbackTimer);

    this.lastFetchedLat = lat;
    this.lastFetchedLng = lng;

    try {
      // Show loading state while fetching map data
      if (document.getElementById('hospital-grid')) {
        document.getElementById('hospital-grid').innerHTML = '<div class="skeleton skeleton-card" style="height:200px; grid-column:1/-1;"></div>';
      }

      const radiusMeters = this.searchRadiusKm * 1000;
      const data = await App.api(`/hospitals/nearby?lat=${lat}&lng=${lng}&radius=${radiusMeters}`);
      
      if (data && data.hospitals) {
        this.hospitals = data.hospitals;
        if (data.source === 'fallback' && data.message) {
          App.toast(data.message, 'info');
        }
      }
    } catch (err) {
      console.error('Failed to fetch nearby hospitals:', err);
      // Fallback
      const data = await App.api('/hospitals');
      if (data) this.hospitals = data.hospitals;
    }

    this.isLoading = false;
    
    // If the container doesn't exist (e.g., initial load), render the whole page.
    // If it DOES exist, we just want to apply filters to update the grid and map without redrawing the container.
    if (!container && document.getElementById('hospital-filters')) {
      this.applyFilters();
      
      // Update the button text to reflect new radius (if replacing dropdown)
      // Since it's a slider now, the slider label is already updated by the oninput handler,
      // but let's ensure it's correct anyway
      const lbl = document.getElementById('radius-label');
      if (lbl) lbl.textContent = `${this.searchRadiusKm} km`;
    } else {
      container = container || document.getElementById('page-hospitals');
      this.render(container);
    }
  },

  async fetchFallback(container) {
    App.toast('Location unavailable — showing default hospitals', 'warning');
    const data = await App.api('/hospitals');
    if (data) {
      this.hospitals = data.hospitals;
      this.render(container || document.getElementById('page-hospitals'));
    }
  },

  render(container) {
    const source = this.lastFetchedLat ? 'nearby' : 'default';
    const subtitle = source === 'nearby'
      ? `Showing real hospitals near your location`
      : 'Find hospitals, clinics, and specialists near you';

    container.innerHTML = `
      <div class="section-header" style="flex-wrap:wrap; gap:16px;">
        <div style="flex:1; min-width:250px;">
          <h1 class="section-title">🏥 Hospitals & Doctors</h1>
          <p class="section-subtitle">${subtitle}</p>
        </div>
        <div style="display:flex; gap:12px; align-items:center;">
          <div class="radius-slider-container" style="display:flex; flex-direction:column; align-items:flex-end; gap:4px;">
            <label for="radius-slider" style="font-size:13px; font-weight:600; color:var(--text-secondary);">
              📍 Search Radius: <span id="radius-label" style="color:var(--accent);">${this.searchRadiusKm} km</span>
            </label>
            <div style="display:flex; align-items:center; gap:12px;">
              <span style="font-size:11px; color:var(--text-muted);">1km</span>
              <input type="range" id="radius-slider" min="1" max="50" step="1" value="${this.searchRadiusKm}" 
                     style="width:150px; accent-color:var(--accent); cursor:pointer;"
                     oninput="document.getElementById('radius-label').textContent = this.value + ' km'"
                     onchange="HospitalsPage.changeRadius(this.value)">
              <span style="font-size:11px; color:var(--text-muted);">50km</span>
            </div>
          </div>
          ${source === 'nearby' ? `<button class="btn btn-icon btn-outline" onclick="HospitalsPage.refresh()" title="Refresh Results">🔄</button>` : ''}
        </div>
      </div>

      <div class="nav-search mb-lg" style="max-width:100%;">
        <span class="search-icon">🔍</span>
        <input type="text" id="hospital-search" placeholder="Search by hospital, doctor, or specialization..." oninput="HospitalsPage.search(this.value)">
      </div>

      <div class="chip-group" id="hospital-filters">
        <button class="chip active" onclick="HospitalsPage.filter('all')">All</button>
        <button class="chip" onclick="HospitalsPage.filter('emergency')">🚨 Emergency</button>
        <button class="chip" onclick="HospitalsPage.filter('government')">🏛️ Government</button>
        <button class="chip" onclick="HospitalsPage.filter('private')">🏥 Private</button>
      </div>

      <div id="hospital-map" class="map-container mb-lg"></div>

      <p class="text-muted" id="hospital-result-count" style="font-size:13px; margin-bottom:8px;">
        ${this.hospitals.length} hospital${this.hospitals.length !== 1 ? 's' : ''} found
        ${source === 'nearby' ? ' near you' : ''}
      </p>

      <div class="card-grid" id="hospital-grid"></div>
    `;
    this.renderGrid(this.hospitals);
    this.initMap();
  },

  renderGrid(items) {
    document.getElementById('hospital-grid').innerHTML = items.length === 0
      ? `<div class="card" style="grid-column:1/-1; text-align:center; padding:48px 24px;">
           <span style="font-size:48px; margin-bottom:16px; display:inline-block; opacity:0.8;">🔍</span>
           <h3 style="margin-bottom:8px;">No hospitals found</h3>
           <p class="text-muted">Try widening your search radius or clearing active filters.</p>
           <button class="btn btn-primary mt-lg" onclick="HospitalsPage.changeRadius(15)">Expand to 15 km</button>
         </div>`
      : items.map(h => `
      <div class="card hospital-card" onclick="HospitalsPage.showDetail('${h.id}')">
        <div class="card-header">
          <div>
            <h3 class="card-title">${h.name}</h3>
            <p class="card-subtitle">${h.address}</p>
          </div>
          <span class="badge ${h.emergency ? 'badge-success' : 'badge-warning'}">${h.emergency ? '24/7 ER' : 'No ER'}</span>
        </div>
        <div class="flex items-center gap-sm mb-md">
          ${h.distance != null ? `<span class="badge badge-accent" style="font-size:11px;">📍 ${h.distance.toFixed(1)} km</span>` : ''}
          <span class="stars">${App.generateStars(h.rating)}</span>
          <span class="rating-num">${h.rating.toFixed(1)}</span>
          <span class="badge ${h.type === 'Government' ? 'badge-accent' : 'badge-warning'}" style="margin-left:auto">${h.type}</span>
        </div>
        <div class="hospital-depts">
          ${h.departments.slice(0, 4).map(d => `<span class="dept-tag">${d}</span>`).join('')}
          ${h.departments.length > 4 ? `<span class="dept-tag">+${h.departments.length - 4} more</span>` : ''}
        </div>
        <div class="card-footer">
          <span class="text-muted" style="font-size:12px;">${h.beds ? `🛏️ ${h.beds} beds · ` : ''}${h.visitingHours ? `🕐 ${h.visitingHours}` : ''}</span>
          <button class="btn btn-sm btn-outline" onclick="event.stopPropagation(); window.open('https://www.google.com/maps?q=${h.lat},${h.lng}')">📍 Directions</button>
        </div>
      </div>
    `).join('');
  },

  initMap() {
    setTimeout(() => {
      const mapEl = document.getElementById('hospital-map');
      if (!mapEl) return;
      if (this.map) { this.map.remove(); this.map = null; }

      // Center on user's location
      const userLat = App.userLocation ? App.userLocation.lat : (this.hospitals[0]?.lat || 28.58);
      const userLng = App.userLocation ? App.userLocation.lng : (this.hospitals[0]?.lng || 77.22);

      this.map = L.map('hospital-map').setView([userLat, userLng], 13);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(this.map);

      // Show user location with pulsing marker
      if (App.userLocation) {
        const userIcon = L.divIcon({
          html: '<div class="user-location-marker"></div>',
          iconSize: [18, 18],
          className: ''
        });
        this.userMarker = L.marker([userLat, userLng], { icon: userIcon, zIndexOffset: 1000 })
          .addTo(this.map)
          .bindPopup('📍 You are here');
      }

      // Hospital markers layer group (so we can clear & re-add on search/filter)
      this.hospitalMarkersLayer = L.layerGroup().addTo(this.map);
      this.updateMapMarkers(this.hospitals);

      // Listen for real-time location updates
      this._locationHandler = (e) => {
        const { lat, lng } = e.detail;
        if (this.userMarker) {
          this.userMarker.setLatLng([lat, lng]);
        }
        // Re-fetch if user moved significantly (>500m)
        if (this.lastFetchedLat && this.getDistanceKm(lat, lng, this.lastFetchedLat, this.lastFetchedLng) > 0.5) {
          this.fetchNearby(lat, lng);
        }
      };
      window.addEventListener('location-updated', this._locationHandler);
    }, 300);
  },

  // Dynamically update map markers when search/filter changes
  updateMapMarkers(items) {
    if (!this.map || !this.hospitalMarkersLayer) return;

    // Clear existing hospital markers
    this.hospitalMarkersLayer.clearLayers();

    const bounds = [];

    // Keep user location in bounds
    if (App.userLocation) {
      bounds.push([App.userLocation.lat, App.userLocation.lng]);
    }

    // Add markers for filtered items
    items.forEach(h => {
      const marker = L.marker([h.lat, h.lng])
        .bindPopup(`<strong>${h.name}</strong><br>${h.type}${h.distance != null ? ` · ${h.distance.toFixed(1)} km` : ''}<br><a href="https://www.google.com/maps?q=${h.lat},${h.lng}" target="_blank">Directions →</a>`);
      this.hospitalMarkersLayer.addLayer(marker);
      bounds.push([h.lat, h.lng]);

      // If only one result, auto-open its popup
      if (items.length === 1) {
        marker.openPopup();
      }
    });

    // Fit map view to show all visible markers
    if (bounds.length > 1) {
      this.map.fitBounds(bounds, { padding: [30, 30], maxZoom: 15 });
    } else if (bounds.length === 1) {
      this.map.setView(bounds[0], 15);
    }
  },

  getDistanceKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  },

  async refresh() {
    if (App.userLocation) {
      App.toast('Refreshing nearby hospitals…', 'info');
      await this.fetchNearby(App.userLocation.lat, App.userLocation.lng);
    } else {
      App.toast('Location not available yet', 'warning');
    }
  },

  search(query) {
    this.activeSearchQuery = query.toLowerCase();
    this.applyFilters();
  },

  filter(type) {
    this.activeTypeFilter = type;
    document.querySelectorAll('#hospital-filters .chip').forEach(c => c.classList.remove('active'));
    event.target.classList.add('active');
    this.applyFilters();
  },

  changeRadius(km) {
    this.searchRadiusKm = parseInt(km, 10);
    
    // Explicitly re-fetch from the API with the fresh radius
    if (this.lastFetchedLat && this.lastFetchedLng) {
      this.fetchNearby(this.lastFetchedLat, this.lastFetchedLng);
    }
  },

  applyFilters() {
    let filtered = [...this.hospitals];

    // Type filter
    if (this.activeTypeFilter === 'emergency') {
      filtered = filtered.filter(h => h.emergency);
    } else if (this.activeTypeFilter && this.activeTypeFilter !== 'all') {
      filtered = filtered.filter(h => h.type.toLowerCase() === this.activeTypeFilter);
    }

    // Note: The distance filter logic is removed here because we now hit 
    // the Overpass API directly with the specific radius. The server returns 
    // ONLY hospitals within that exact radius.

    // Search query filter
    if (this.activeSearchQuery) {
      const q = this.activeSearchQuery;
      filtered = filtered.filter(h =>
        h.name.toLowerCase().includes(q) || h.address.toLowerCase().includes(q) ||
        h.departments.some(d => d.toLowerCase().includes(q)) ||
        (h.doctors && h.doctors.some(d => d.name.toLowerCase().includes(q) || d.specialization.toLowerCase().includes(q)))
      );
    }

    // Update the result count
    const countEl = document.getElementById('hospital-result-count');
    if (countEl) countEl.textContent = `${filtered.length} hospital${filtered.length !== 1 ? 's' : ''} found within ${this.searchRadiusKm} km`;

    this.renderGrid(filtered);
    this.updateMapMarkers(filtered);
  },

  showDetail(id) {
    const h = this.hospitals.find(ho => ho.id === id);
    if (!h) return;

    const hasDoctors = h.doctors && h.doctors.length > 0;

    App.openModal(`
      <div style="text-align:center; margin-bottom:16px;">
        <span style="font-size:56px">${h.image}</span>
      </div>
      <h2 style="font-family:var(--font-display); font-size:22px;">${h.name}</h2>
      <p class="text-muted" style="font-size:14px;">${h.address}</p>
      ${h.distance != null ? `<p style="font-size:13px; color:var(--primary); margin-top:4px;">📍 ${h.distance.toFixed(1)} km away</p>` : ''}
      <div class="flex items-center gap-sm mt-md mb-lg">
        <span class="stars">${App.generateStars(h.rating)}</span>
        <span class="rating-num">${h.rating.toFixed(1)}</span>
        <span class="badge ${h.type === 'Government' ? 'badge-accent' : 'badge-warning'}">${h.type}</span>
        ${h.emergency ? '<span class="badge badge-success">24/7 Emergency</span>' : ''}
      </div>

      <div class="flex gap-sm mb-lg" style="font-size:13px; flex-wrap:wrap;">
        ${h.phone ? `<span>📞 ${h.phone}</span>` : ''}
        ${h.beds ? `<span>🛏️ ${h.beds} beds</span>` : ''}
        ${h.visitingHours ? `<span>🕐 ${h.visitingHours}</span>` : ''}
      </div>

      <h4 style="margin-bottom:8px;">Departments</h4>
      <div class="chip-group mb-lg">
        ${h.departments.map(d => `<span class="chip" style="cursor:default">${d}</span>`).join('')}
      </div>

      ${hasDoctors ? `
        <h4 style="margin-bottom:12px;">Doctors</h4>
        <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:16px;">
          ${h.doctors.map(d => `
            <div class="doctor-card">
              <div class="doctor-avatar">${d.name.charAt(4)}</div>
              <div class="doctor-info">
                <div class="doctor-name">${d.name}</div>
                <div class="doctor-spec">${d.specialization}</div>
                <div class="doctor-meta">${d.experience} · ${d.available ? '🟢 Available' : '🔴 Unavailable'}</div>
              </div>
              <div class="doctor-fee">${App.formatPrice(d.fee)}</div>
            </div>
          `).join('')}
        </div>
      ` : ''}

      <div class="flex gap-sm">
        <button class="btn btn-primary" style="flex:1" onclick="window.open('https://www.google.com/maps?q=${h.lat},${h.lng}')">📍 Get Directions</button>
        ${h.phone ? `<button class="btn btn-secondary" onclick="window.open('tel:${h.phone}')">📞 Call</button>` : ''}
        ${h.website ? `<button class="btn btn-outline" onclick="window.open('${h.website}')">🌐 Website</button>` : ''}
      </div>
    `);
  },

  findBySpecialization(spec) {
    const filtered = this.hospitals.filter(h =>
      h.departments.some(d => d.toLowerCase().includes(spec.toLowerCase())) ||
      (h.doctors && h.doctors.some(d => d.specialization.toLowerCase().includes(spec.toLowerCase())))
    );
    if (filtered.length > 0) {
      this.renderGrid(filtered);
    }
  }
};
