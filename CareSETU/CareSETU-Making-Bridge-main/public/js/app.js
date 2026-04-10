/* ============================================
   CareSetu — App Core (SPA Router & Utilities)
   ============================================ */

const App = {
  currentPage: 'dashboard',
  user: null,
  cart: [],
  socket: null,
  userLocation: null,
  locationWatchId: null,
  locationStatus: 'pending', // pending, granted, denied, unavailable

  // ---------- Initialize ----------
  init() {
    this.setupNavigation();
    this.setupSOS();
    this.setupModal();
    this.setupSearch();

    // Firebase loads async from server — wait for it before setting up auth
    if (typeof auth !== 'undefined' && auth) {
      this.setupAuthListener();
      this.hideLoadingScreen();
    } else {
      window.addEventListener('firebase-ready', () => {
        this.setupAuthListener();
        this.hideLoadingScreen();
      });
      window.addEventListener('firebase-error', () => {
        console.warn('Firebase failed to load, showing auth page. Use Demo Mode to explore.');
        this.showAuth();
        this.hideLoadingScreen();
      });
      // Fallback timeout in case events don't fire
      setTimeout(() => {
        if (!this.user) {
          this.showAuth();
          this.hideLoadingScreen();
        }
      }, 5000);
    }
  },

  // ---------- Loading Screen ----------
  hideLoadingScreen() {
    setTimeout(() => {
      const screen = document.getElementById('loading-screen');
      if (screen) screen.classList.add('hidden');
    }, 1500);
  },

  // ---------- Global Location Service ----------
  initLocation() {
    if (!navigator.geolocation) {
      this.locationStatus = 'unavailable';
      this.updateLocationUI('Location not supported', 'unavailable');
      return;
    }

    this.updateLocationUI('Detecting location...', 'pending');

    // Use watchPosition for real-time continuous tracking
    this.locationWatchId = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        this.userLocation = {
          lat: latitude,
          lng: longitude,
          accuracy: accuracy,
          timestamp: position.timestamp
        };
        this.locationStatus = 'granted';

        // Reverse geocode for display name
        this.reverseGeocode(latitude, longitude);

        // Dispatch event so all pages can react
        window.dispatchEvent(new CustomEvent('location-updated', {
          detail: this.userLocation
        }));
      },
      (error) => {
        console.warn('Location error:', error.message);
        if (error.code === 1) {
          this.locationStatus = 'denied';
          this.updateLocationUI('Location access denied — tap to enable', 'denied');
        } else {
          this.locationStatus = 'unavailable';
          this.updateLocationUI('Location unavailable', 'unavailable');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 5000
      }
    );
  },

  async reverseGeocode(lat, lng) {
    try {
      const resp = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=16&addressdetails=1`, {
        headers: { 'Accept-Language': 'en' }
      });
      const data = await resp.json();
      if (data && data.address) {
        const addr = data.address;
        const parts = [addr.neighbourhood || addr.suburb || addr.village || '', addr.city || addr.town || addr.state_district || '', addr.state || ''].filter(Boolean);
        const locationName = parts.slice(0, 2).join(', ') || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
        this.updateLocationUI(locationName, 'granted');
      } else {
        this.updateLocationUI(`${lat.toFixed(4)}, ${lng.toFixed(4)}`, 'granted');
      }
    } catch {
      this.updateLocationUI(`${lat.toFixed(4)}, ${lng.toFixed(4)}`, 'granted');
    }
  },

  updateLocationUI(text, status) {
    const el = document.getElementById('location-bar');
    if (!el) return;
    const icons = { granted: '📍', pending: '🔄', denied: '⚠️', unavailable: '❌' };
    const icon = icons[status] || '📍';
    el.innerHTML = `<span class="location-bar-icon ${status === 'pending' ? 'location-spin' : ''}">${icon}</span><span class="location-bar-text">${text}</span>`;
    el.className = `location-bar location-${status}`;
    el.onclick = status === 'denied' ? () => {
      this.toast('Please enable location in your browser settings and reload the page', 'warning');
    } : null;
  },

  // ---------- Auth State Listener ----------
  setupAuthListener() {
    try {
      auth.onAuthStateChanged(user => {
        if (user) {
          this.user = user;
          this.showApp();
          this.updateUserUI();
          this.navigateTo(this.currentPage);
        } else {
          this.user = null;
          this.showAuth();
        }
      }, (error) => {
        console.warn('Firebase Auth error:', error.code, error.message);
        this.showAuth();
      });
    } catch(e) {
      console.warn('Firebase Auth not configured, showing auth page. Use Demo Mode to explore.');
      this.showAuth();
    }
  },

  showAuth() {
    document.getElementById('page-auth').style.display = 'flex';
    document.getElementById('main-app').style.display = 'none';
  },

  showApp() {
    document.getElementById('page-auth').style.display = 'none';
    document.getElementById('main-app').style.display = 'block';
    // Request location only after user is logged in
    if (!this.locationWatchId) this.initLocation();
  },

  updateUserUI() {
    if (!this.user) return;
    const name = this.user.displayName || this.user.email?.split('@')[0] || 'User';
    const initial = name.charAt(0).toUpperCase();
    document.getElementById('user-avatar').textContent = initial;
    document.getElementById('sidebar-avatar').textContent = initial;
    document.getElementById('sidebar-name').textContent = name;
    document.getElementById('sidebar-email').textContent = this.user.email || '';
  },

  // ---------- Navigation ----------
  setupNavigation() {
    // Sidebar links
    document.querySelectorAll('.sidebar-link[data-page]').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        this.navigateTo(link.dataset.page);
        this.closeSidebar();
      });
    });

    // Bottom nav links
    document.querySelectorAll('.bottom-nav-item[data-page]').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        this.navigateTo(link.dataset.page);
      });
    });

    // Sidebar toggle
    document.getElementById('menu-toggle-btn').addEventListener('click', () => this.toggleSidebar());
    document.getElementById('sidebar-overlay').addEventListener('click', () => this.closeSidebar());

    // Profile button
    document.getElementById('nav-profile-btn').addEventListener('click', () => this.navigateTo('profile'));

    // Logout
    document.getElementById('logout-link').addEventListener('click', (e) => {
      e.preventDefault();
      auth.signOut();
      App.toast('Signed out successfully', 'success');
    });
  },

  navigateTo(page) {
    this.currentPage = page;

    // Update page visibility
    document.querySelectorAll('#main-content .page').forEach(p => p.classList.remove('active'));
    const target = document.getElementById('page-' + page);
    if (target) target.classList.add('active');

    // Update sidebar
    document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));
    const activeLink = document.querySelector(`.sidebar-link[data-page="${page}"]`);
    if (activeLink) activeLink.classList.add('active');

    // Update bottom nav
    document.querySelectorAll('.bottom-nav-item').forEach(l => l.classList.remove('active'));
    const activeBottom = document.querySelector(`.bottom-nav-item[data-page="${page}"]`);
    if (activeBottom) activeBottom.classList.add('active');

    // Initialize page
    this.initPage(page);
  },

  initPage(page) {
    switch(page) {
      case 'dashboard': if (typeof DashboardPage !== 'undefined') DashboardPage.init(); break;
      case 'medicine': if (typeof MedicinePage !== 'undefined') MedicinePage.init(); break;
      case 'equipment': if (typeof EquipmentPage !== 'undefined') EquipmentPage.init(); break;
      case 'ambulance': if (typeof AmbulancePage !== 'undefined') AmbulancePage.init(); break;
      case 'ambulancesDirectory': if (typeof AmbulancesDirectoryPage !== 'undefined') AmbulancesDirectoryPage.init(); break;
      case 'hospitals': if (typeof HospitalsPage !== 'undefined') HospitalsPage.init(); break;
      case 'chatbot': if (typeof ChatbotPage !== 'undefined') ChatbotPage.init(); break;
      case 'feed': if (typeof FeedPage !== 'undefined') FeedPage.init(); break;
      case 'orders': if (typeof OrdersPage !== 'undefined') OrdersPage.init(); break;
      case 'profile': if (typeof ProfilePage !== 'undefined') ProfilePage.init(); break;
    }
  },

  toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
    document.getElementById('sidebar-overlay').classList.toggle('active');
  },

  closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebar-overlay').classList.remove('active');
  },

  // ---------- SOS Button ----------
  setupSOS() {
    document.getElementById('sos-btn').addEventListener('click', () => {
      this.navigateTo('ambulance');
      if (typeof AmbulancePage !== 'undefined') AmbulancePage.triggerSOS();
    });
  },

  // ---------- Modal ----------
  setupModal() {
    document.getElementById('modal-close').addEventListener('click', () => this.closeModal());
    document.getElementById('modal-overlay').addEventListener('click', (e) => {
      if (e.target === document.getElementById('modal-overlay')) this.closeModal();
    });
  },

  openModal(html) {
    document.getElementById('modal-body').innerHTML = html;
    document.getElementById('modal-overlay').classList.add('active');
  },

  closeModal() {
    document.getElementById('modal-overlay').classList.remove('active');
  },

  // ---------- Search ----------
  setupSearch() {
    const input = document.getElementById('global-search');
    if (!input) return;
    let timeout;
    input.addEventListener('input', () => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        const q = input.value.trim();
        if (q.length >= 2) this.performSearch(q);
      }, 300);
    });
  },

  async performSearch(query) {
    // Simple redirect to relevant page based on keywords
    const q = query.toLowerCase();
    if (q.includes('medicine') || q.includes('tablet') || q.includes('syrup')) this.navigateTo('medicine');
    else if (q.includes('hospital') || q.includes('doctor') || q.includes('clinic')) this.navigateTo('hospitals');
    else if (q.includes('ambulance') || q.includes('emergency') || q.includes('sos')) this.navigateTo('ambulance');
    else if (q.includes('equipment') || q.includes('wheelchair') || q.includes('oxygen')) this.navigateTo('equipment');
    else if (q.includes('camp') || q.includes('vaccination') || q.includes('blood')) this.navigateTo('feed');
    else this.navigateTo('chatbot'); // Fallback to AI chatbot
  },

  // ---------- Toast ----------
  toast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
    toast.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('toast-out');
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  },

  // ---------- Cart ----------
  addToCart(item) {
    const existing = this.cart.find(c => c.id === item.id);
    if (existing) {
      existing.quantity++;
    } else {
      this.cart.push({ ...item, quantity: 1 });
    }
    this.toast(`${item.name} added to cart`, 'success');
    this.updateCartBadge();
  },

  removeFromCart(itemId) {
    this.cart = this.cart.filter(c => c.id !== itemId);
    this.updateCartBadge();
  },

  updateCartQuantity(itemId, delta) {
    const item = this.cart.find(c => c.id === itemId);
    if (item) {
      item.quantity += delta;
      if (item.quantity <= 0) this.removeFromCart(itemId);
    }
    this.updateCartBadge();
  },

  getCartTotal() {
    return this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  },

  updateCartBadge() {
    // Update any cart badge indicators
  },

  clearCart() {
    this.cart = [];
    this.updateCartBadge();
  },

  // ---------- API Helper ----------
  async api(endpoint, options = {}) {
    try {
      const resp = await fetch('/api' + endpoint, {
        headers: { 'Content-Type': 'application/json', ...options.headers },
        ...options
      });
      return await resp.json();
    } catch (err) {
      console.error('API Error:', err);
      this.toast('Network error. Please try again.', 'error');
      return null;
    }
  },

  // ---------- Format helpers ----------
  formatPrice(price) {
    return '₹' + price.toLocaleString('en-IN');
  },

  formatDate(dateStr) {
    return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  },

  formatTime(dateStr) {
    return new Date(dateStr).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  },

  generateStars(rating) {
    const full = Math.floor(rating);
    const half = rating % 1 >= 0.5 ? 1 : 0;
    const empty = 5 - full - half;
    return '★'.repeat(full) + (half ? '⯨' : '') + '☆'.repeat(empty);
  }
};

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => App.init());
