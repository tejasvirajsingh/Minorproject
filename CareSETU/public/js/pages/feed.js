/* ============================================
   CareSetu — Health Feed Page
   ============================================ */

const FeedPage = {
  feed: [],
  categories: [],
  activeCategory: 'All',

  async init() {
    const container = document.getElementById('page-feed');
    container.innerHTML = '<div class="skeleton skeleton-card" style="height:100px;"></div>'.repeat(4);

    try {
      if (typeof db !== 'undefined') {
        const snapshot = await db.collection('feed').get();
        if (!snapshot.empty) {
          this.feed = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          this.feed.sort((a, b) => new Date(a.date) - new Date(b.date)); // Sort by date
          const cats = new Set(this.feed.map(f => f.category).filter(Boolean));
          this.categories = ['All', ...Array.from(cats)];
          this.render(container);
          return;
        }
      }
    } catch (e) {
      console.warn('Firestore fetch failed/empty for feed, falling back to API', e);
    }

    const data = await App.api('/feed');
    if (data) {
      this.feed = data.feed;
      this.categories = data.categories;
      this.render(container);
    }
  },

  render(container) {
    container.innerHTML = `
      <div class="section-header">
        <div>
          <h1 class="section-title">📢 Health Feed</h1>
          <p class="section-subtitle">Community health events, camps, and drives near you</p>
        </div>
      </div>

      <div class="chip-group" id="feed-categories">
        ${this.categories.map(c => `<button class="chip ${c === this.activeCategory ? 'active' : ''}" onclick="FeedPage.filterCategory('${c}')">${c}</button>`).join('')}
      </div>

      <div id="feed-grid" style="display:flex; flex-direction:column; gap:16px;"></div>
    `;
    this.renderFeed(this.feed);
  },

  renderFeed(items) {
    const typeIcons = { camp: '🏕️', vaccination: '💉', blood_donation: '🩸', awareness: '📊' };
    document.getElementById('feed-grid').innerHTML = items.length === 0
      ? '<div class="empty-state"><div class="empty-state-icon">📢</div><p class="empty-state-text">No events found</p></div>'
      : items.map(f => {
        const spotsLeft = f.spots - f.registered;
        const fillPct = Math.round((f.registered / f.spots) * 100);
        return `
          <div class="feed-card">
            <div class="feed-card-header">
              <div class="feed-card-type">
                <span>${f.image}</span>
                <span class="badge badge-accent">${f.category}</span>
              </div>
              <span class="feed-card-date">${App.formatDate(f.date)}</span>
            </div>
            <h3 class="feed-card-title">${f.title}</h3>
            <p class="feed-card-desc">${f.description}</p>
            <div class="feed-card-meta">
              <span>📍 ${f.location}</span>
              <span>🕐 ${f.time}</span>
              <span>🏢 ${f.organizer}</span>
            </div>
            <div class="flex items-center justify-between mt-md">
              <div style="flex:1; margin-right:16px;">
                <div class="feed-card-spots">${spotsLeft} spots left of ${f.spots}</div>
                <div class="spots-bar"><div class="spots-bar-fill" style="width:${fillPct}%"></div></div>
              </div>
              <button class="btn btn-primary btn-sm" onclick="FeedPage.register('${f.id}')">Register</button>
            </div>
          </div>
        `;
      }).join('');
  },

  filterCategory(cat) {
    this.activeCategory = cat;
    const filtered = cat === 'All' ? this.feed : this.feed.filter(f => f.category === cat);
    document.querySelectorAll('#feed-categories .chip').forEach(c => c.classList.toggle('active', c.textContent === cat));
    this.renderFeed(filtered);
  },

  async register(id) {
    const data = await App.api(`/feed/${id}/register`, { method: 'POST' });
    if (data?.success) {
      App.toast(data.message + ` (${data.spotsLeft} spots left)`, 'success');
      // Update local data
      const item = this.feed.find(f => f.id === id);
      if (item) item.registered++;
      this.renderFeed(this.activeCategory === 'All' ? this.feed : this.feed.filter(f => f.category === this.activeCategory));

      // Save to Firestore
      try {
        await db.collection('registrations').add({
          eventId: id,
          userId: App.user?.uid,
          registeredAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      } catch(e) { console.log('Firestore reg:', e); }
    } else {
      App.toast(data?.error || 'Registration failed', 'error');
    }
  }
};
