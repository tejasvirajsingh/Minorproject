/* ============================================
   CareSetu — Ambulances Directory Page
   ============================================ */

const AmbulancesDirectoryPage = {
  ambulances: [],
  map: null,
  markersLayer: null,
  lastFetchedLat: null,
  lastFetchedLng: null,
  searchRadiusKm: 10,
  isLoading: false,

  async init() {
    const container = document.getElementById('page-ambulancesDirectory');
    container.innerHTML = '<div class="skeleton skeleton-card" style="height:300px;"></div><div class="card-grid mt-lg">' + Array(4).fill('<div class="skeleton skeleton-card"></div>').join('') + '</div>';

    if (App.userLocation) {
      await this.fetchNearby(App.userLocation.lat, App.userLocation.lng, container);
    } else {
      this.showLocationPending(container);
      this._initLocationHandler = async (e) => {
        const { lat, lng } = e.detail;
        window.removeEventListener('location-updated', this._initLocationHandler);
        await this.fetchNearby(lat, lng, container);
      };
      window.addEventListener('location-updated', this._initLocationHandler);

      this._fallbackTimer = setTimeout(async () => {
        if (this.ambulances.length === 0) {
          window.removeEventListener('location-updated', this._initLocationHandler);
          await this.fetchNearby(28.6139, 77.2090, container); // Default Delhi
        }
      }, 8000);
    }
  },

  showLocationPending(container) {
    container.innerHTML = `
      <div class="section-header">
        <div>
          <h1 class="section-title">🚐 Ambulance Directory</h1>
          <p class="section-subtitle">Find & Contact Private Ambulances Near You</p>
        </div>
      </div>
      <div class="card" style="text-align:center; padding:48px 24px;">
        <div style="font-size:48px; margin-bottom:16px;" class="location-spin">📍</div>
        <h3 style="margin-bottom:8px;">Detecting your location…</h3>
        <p class="text-muted" style="font-size:14px;">We need your location to show nearby ambulances.</p>
      </div>
    `;
  },

  async fetchNearby(lat, lng, container) {
    if (this.isLoading) return;
    this.isLoading = true;
    if (this._fallbackTimer) clearTimeout(this._fallbackTimer);

    this.lastFetchedLat = lat;
    this.lastFetchedLng = lng;

    if (document.getElementById('ambulance-dir-grid')) {
      document.getElementById('ambulance-dir-grid').innerHTML = '<div class="skeleton skeleton-card" style="height:200px; grid-column:1/-1;"></div>';
    }

    try {
      if (!db) throw new Error("Firestore not initialized");
      const snapshot = await db.collection('ambulances').get();
      let allAmbulances = [];
      
      if (!snapshot.empty) {
        snapshot.forEach(doc => allAmbulances.push({ id: doc.id, ...doc.data() }));
      }
      
      // Filter by radius and calculate distance
      this.ambulances = allAmbulances.map(amb => {
        return {
           ...amb,
           distance: this.getDistanceKm(lat, lng, amb.lat, amb.lng)
        };
      }).filter(amb => amb.distance <= this.searchRadiusKm)
        .sort((a, b) => a.distance - b.distance);

    } catch (err) {
      console.error('Failed to fetch nearby ambulances:', err);
    }

    this.isLoading = false;
    
    if (!container && document.getElementById('radius-label')) {
      const lbl = document.getElementById('radius-label');
      if (lbl) lbl.textContent = `${this.searchRadiusKm} km`;
      this.applyFilters();
    } else {
      container = container || document.getElementById('page-ambulancesDirectory');
      this.render(container);
    }
  },

  render(container) {
    container.innerHTML = `
      <div class="section-header" style="flex-wrap:wrap; gap:16px;">
        <div style="flex:1; min-width:250px;">
          <h1 class="section-title">🚐 Ambulance Directory</h1>
          <p class="section-subtitle">Browse all available ambulances in your selected radius</p>
        </div>
        <div style="display:flex; gap:12px; align-items:center;">
          <div class="radius-slider-container" style="display:flex; flex-direction:column; align-items:flex-end; gap:4px;">
            <label for="amb-radius-slider" style="font-size:13px; font-weight:600; color:var(--text-secondary);">
              📍 Search Radius: <span id="radius-label" style="color:var(--accent);">${this.searchRadiusKm} km</span>
            </label>
            <div style="display:flex; align-items:center; gap:12px;">
              <span style="font-size:11px; color:var(--text-muted);">1km</span>
              <input type="range" id="amb-radius-slider" min="1" max="50" step="1" value="${this.searchRadiusKm}" 
                     style="width:150px; accent-color:var(--accent); cursor:pointer;"
                     oninput="document.getElementById('radius-label').textContent = this.value + ' km'"
                     onchange="AmbulancesDirectoryPage.changeRadius(this.value)">
              <span style="font-size:11px; color:var(--text-muted);">50km</span>
            </div>
          </div>
          <button class="btn btn-icon btn-outline" onclick="AmbulancesDirectoryPage.refresh()" title="Refresh Results">🔄</button>
        </div>
      </div>

      <div id="ambulance-dir-map" class="map-container mb-lg"></div>

      <p class="text-muted" id="amb-result-count" style="font-size:13px; margin-bottom:8px;">
        ${this.ambulances.length} ambulance${this.ambulances.length !== 1 ? 's' : ''} found within ${this.searchRadiusKm} km
      </p>

      <div class="card-grid" id="ambulance-dir-grid"></div>
    `;
    this.renderGrid(this.ambulances);
    this.initMap();
  },

  renderGrid(items) {
    const grid = document.getElementById('ambulance-dir-grid');
    if (!grid) return;
    
    grid.innerHTML = items.length === 0
      ? `<div class="card" style="grid-column:1/-1; text-align:center; padding:48px 24px;">
           <span style="font-size:48px; margin-bottom:16px; display:inline-block; opacity:0.8;">🔍</span>
           <h3 style="margin-bottom:8px;">No ambulances found</h3>
           <p class="text-muted">Try widening your search radius.</p>
           <button class="btn btn-primary mt-lg" onclick="AmbulancesDirectoryPage.changeRadius(20); document.getElementById('amb-radius-slider').value=20;">Expand to 20 km</button>
         </div>`
      : items.map(a => `
      <div class="card">
        <div class="card-header" style="margin-bottom:8px;">
          <div>
            <h3 class="card-title">${a.vehicle}</h3>
            <p class="card-subtitle" style="font-size:12px;">${a.vehicleNumber} · Driver: ${a.name}</p>
          </div>
          <span style="font-size:32px;">🚑</span>
        </div>
        <div class="flex items-center gap-sm mb-md">
          <span class="badge badge-accent" style="font-size:11px;">📍 ${a.distance.toFixed(1)} km</span>
          <span class="stars">${App.generateStars(a.rating)}</span>
          <span class="rating-num">${a.rating.toFixed(1)}</span>
          <span class="badge ${a.available ? 'badge-success' : 'badge-warning'}" style="margin-left:auto">${a.available ? 'Available' : 'Busy'}</span>
        </div>
        <div class="card-footer">
          <button class="btn btn-sm btn-primary" onclick="event.stopPropagation(); window.open('tel:${a.phone}')" style="flex:1;">📞 Call ${a.phone}</button>
        </div>
      </div>
    `).join('');
  },

  initMap() {
    setTimeout(() => {
      const mapEl = document.getElementById('ambulance-dir-map');
      if (!mapEl) return;
      if (this.map) { this.map.remove(); this.map = null; }

      const userLat = this.lastFetchedLat || 28.6139;
      const userLng = this.lastFetchedLng || 77.2090;

      this.map = L.map('ambulance-dir-map').setView([userLat, userLng], 12);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(this.map);

      if (App.userLocation) {
        const userIcon = L.divIcon({ html: '<div class="user-location-marker"></div>', iconSize: [18, 18], className: '' });
        this.userMarker = L.marker([userLat, userLng], { icon: userIcon, zIndexOffset: 1000 }).addTo(this.map).bindPopup('📍 You are here');
      }

      this.markersLayer = L.layerGroup().addTo(this.map);
      this.updateMapMarkers(this.ambulances);
    }, 300);
  },

  updateMapMarkers(items) {
    if (!this.map || !this.markersLayer) return;
    this.markersLayer.clearLayers();
    const bounds = [];

    if (App.userLocation) {
      bounds.push([App.userLocation.lat, App.userLocation.lng]);
    }

    const ambIcon = L.divIcon({ html: '<div style="font-size:24px; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.2));">🚑</div>', iconSize: [24,24], className: '' });

    items.forEach(a => {
      const marker = L.marker([a.lat, a.lng], { icon: ambIcon })
        .bindPopup(`<strong>${a.vehicle}</strong><br>${a.distance.toFixed(1)} km away<br><a href="tel:${a.phone}">Call: ${a.phone}</a>`);
      this.markersLayer.addLayer(marker);
      bounds.push([a.lat, a.lng]);
    });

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
      App.toast('Refreshing ambulances…', 'info');
      await this.fetchNearby(App.userLocation.lat, App.userLocation.lng);
    } else {
      App.toast('Location not available yet', 'warning');
    }
  },

  changeRadius(km) {
    this.searchRadiusKm = parseInt(km, 10);
    if (this.lastFetchedLat && this.lastFetchedLng) {
      this.fetchNearby(this.lastFetchedLat, this.lastFetchedLng);
    }
  },

  applyFilters() {
    const countEl = document.getElementById('amb-result-count');
    if (countEl) countEl.textContent = `${this.ambulances.length} ambulance${this.ambulances.length !== 1 ? 's' : ''} found within ${this.searchRadiusKm} km`;
    this.renderGrid(this.ambulances);
    this.updateMapMarkers(this.ambulances);
  }
};
