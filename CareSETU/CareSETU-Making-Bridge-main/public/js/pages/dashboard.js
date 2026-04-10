/* ============================================
   CareSetu — Dashboard Page
   ============================================ */

const DashboardPage = {
  initialized: false,

  init() {
    const container = document.getElementById('page-dashboard');
    if (!container.innerHTML.trim()) this.render(container);
    this.loadFeedPreview();
    this.loadStats();
  },

  render(container) {
    const name = App.user?.displayName || App.user?.email?.split('@')[0] || 'User';
    container.innerHTML = `
      <div class="dashboard">
        <!-- Welcome -->
        <div class="section-header">
          <div>
            <h1 class="section-title">Hello, ${name} 👋</h1>
            <p class="section-subtitle">How can we help you today?</p>
          </div>
        </div>

        <!-- Quick Actions -->
        <div class="quick-actions">
          <div class="quick-action" onclick="App.navigateTo('medicine')">
            <span class="quick-action-icon">💊</span>
            <span class="quick-action-label">Medicine</span>
          </div>
          <div class="quick-action" onclick="App.navigateTo('equipment')">
            <span class="quick-action-icon">🛏️</span>
            <span class="quick-action-label">Equipment</span>
          </div>
          <div class="quick-action" onclick="App.navigateTo('ambulance')" style="border-color: rgba(239,68,68,0.2);">
            <span class="quick-action-icon">🚑</span>
            <span class="quick-action-label">Ambulance</span>
          </div>
          <div class="quick-action" onclick="App.navigateTo('hospitals')">
            <span class="quick-action-icon">🏥</span>
            <span class="quick-action-label">Hospitals</span>
          </div>
          <div class="quick-action" onclick="App.navigateTo('chatbot')" style="border-color: rgba(37,99,235,0.2);">
            <span class="quick-action-icon">🤖</span>
            <span class="quick-action-label">AI Health Guide</span>
          </div>
          <div class="quick-action" onclick="App.navigateTo('feed')">
            <span class="quick-action-icon">📢</span>
            <span class="quick-action-label">Health Feed</span>
          </div>
        </div>

        <!-- Stats -->
        <div class="card-grid mb-lg" style="grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));">
          <div class="stat-card">
            <div class="stat-icon">🏥</div>
            <div>
              <div class="stat-value" id="dashboard-stat-hospitals">...</div>
              <div class="stat-label">Nearby Hospitals</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">💊</div>
            <div>
              <div class="stat-value" id="dashboard-stat-medicines">...</div>
              <div class="stat-label">Medicines Available</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">🚑</div>
            <div>
              <div class="stat-value" id="dashboard-stat-ambulances">...</div>
              <div class="stat-label">Ambulances Ready</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">📢</div>
            <div>
              <div class="stat-value" id="dashboard-stat-events">...</div>
              <div class="stat-label">Health Events</div>
            </div>
          </div>
        </div>

        <!-- AI Chat CTA -->
        <div class="card mb-lg" style="background: linear-gradient(135deg, rgba(37,99,235,0.06), rgba(8,145,178,0.06)); border-color: var(--border-accent); cursor:pointer;" onclick="App.navigateTo('chatbot')">
          <div class="flex items-center gap-lg">
            <span style="font-size:48px">🤖</span>
            <div>
              <h3 style="font-family: var(--font-display); font-size: 18px; font-weight: 700;">Not sure what you need?</h3>
              <p class="text-muted" style="font-size:14px; margin-top:4px;">Tell our AI assistant your symptoms and get guided to the right care instantly.</p>
              <span class="btn btn-outline btn-sm mt-md">Start Chat →</span>
            </div>
          </div>
        </div>

        <!-- Health Feed Preview -->
        <div class="section-header">
          <div>
            <h2 class="section-title" style="font-size:20px;">Health Feed</h2>
            <p class="section-subtitle">Upcoming events near you</p>
          </div>
          <button class="btn btn-sm btn-secondary" onclick="App.navigateTo('feed')">View All</button>
        </div>
        <div id="dashboard-feed" class="card-grid"></div>
      </div>
    `;
    this.initialized = true;
  },

  async loadFeedPreview() {
    let feedItems = [];
    try {
      if (typeof db !== 'undefined') {
        const snapshot = await db.collection('feed').limit(3).get();
        if (!snapshot.empty) {
          feedItems = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          feedItems.sort((a, b) => new Date(a.date) - new Date(b.date));
        }
      }
    } catch (e) {
      console.warn('Firestore feed preview fetch failed', e);
    }

    if (feedItems.length === 0) {
      const data = await App.api('/feed?category=All');
      if (data && data.feed) feedItems = data.feed.slice(0, 3);
    }

    if (feedItems.length === 0) return;

    const container = document.getElementById('dashboard-feed');
    container.innerHTML = feedItems.slice(0, 3).map(item => `
      <div class="feed-card">
        <div class="feed-card-header">
          <div class="feed-card-type">
            <span>${item.image}</span>
            <span class="badge badge-accent">${item.category}</span>
          </div>
          <span class="feed-card-date">${App.formatDate(item.date)}</span>
        </div>
        <h3 class="feed-card-title">${item.title}</h3>
        <p class="feed-card-desc">${item.description}</p>
        <div class="feed-card-meta">
          <span>📍 ${item.location}</span>
          <span>🕐 ${item.time}</span>
        </div>
      </div>
    `).join('');
  },

  async loadStats() {
    try {
      // Medicines
      if (typeof db !== 'undefined') {
        db.collection('medicines').get().then(snap => {
          if (!snap.empty) {
            const el = document.getElementById('dashboard-stat-medicines');
            if (el) el.innerText = snap.size;
          } else {
            App.api('/medicines').then(data => {
              const el = document.getElementById('dashboard-stat-medicines');
              if (el && data && data.medicines) el.innerText = data.medicines.length;
            });
          }
        }).catch(() => {
          document.getElementById('dashboard-stat-medicines').innerText = '-';
        });
      }

      // Health Events
      if (typeof db !== 'undefined') {
        db.collection('feed').get().then(snap => {
          if (!snap.empty) {
            const el = document.getElementById('dashboard-stat-events');
            if (el) el.innerText = snap.size;
          } else {
            App.api('/feed').then(data => {
              const el = document.getElementById('dashboard-stat-events');
              if (el && data && data.feed) el.innerText = data.feed.length;
            });
          }
        }).catch(() => {
          document.getElementById('dashboard-stat-events').innerText = '-';
        });
      }

      // Ambulances
      if (typeof db !== 'undefined') {
        db.collection('ambulances').get().then(snap => {
          if (!snap.empty) {
            const el = document.getElementById('dashboard-stat-ambulances');
            if (el) el.innerText = snap.size;
          } else {
            App.api('/ambulance/stats').then(data => {
              const el = document.getElementById('dashboard-stat-ambulances');
              if (el && data && data.ready !== undefined) el.innerText = data.ready;
            });
          }
        }).catch(() => {
          document.getElementById('dashboard-stat-ambulances').innerText = '-';
        });
      }

      // Hospitals
      const lat = App.location?.lat || '';
      const lng = App.location?.lng || '';
      App.api(`/hospitals/nearby?lat=${lat}&lng=${lng}&radius=5000`).then(data => {
        if (data && data.hospitals) {
          const el = document.getElementById('dashboard-stat-hospitals');
          if (el) el.innerText = data.hospitals.length;
        }
      }).catch(() => {
        const el = document.getElementById('dashboard-stat-hospitals');
        if (el) el.innerText = '-';
      });
    } catch (err) {
      console.error('Error loading dashboard stats:', err);
    }
  }
};
