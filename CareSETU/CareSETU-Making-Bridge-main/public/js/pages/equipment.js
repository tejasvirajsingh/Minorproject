/* ============================================
   CareSetu — Equipment Page (Buy & Rent)
   ============================================ */

const EquipmentPage = {
  equipment: [],
  categories: [],
  activeCategory: 'All',
  mode: 'rent', // 'buy' or 'rent'

  async init() {
    const container = document.getElementById('page-equipment');
    container.innerHTML = '<div class="card-grid">' + Array(6).fill('<div class="skeleton skeleton-card"></div>').join('') + '</div>';
    const data = await App.api('/equipment');
    if (data) {
      this.equipment = data.equipment;
      this.categories = data.categories;
      this.render(container);
    }
  },

  render(container) {
    container.innerHTML = `
      <div class="section-header">
        <div>
          <h1 class="section-title">🛏️ Medical Equipment</h1>
          <p class="section-subtitle">Buy or rent medical equipment from local suppliers</p>
        </div>
        <div class="toggle-group">
          <button class="toggle-option ${this.mode === 'buy' ? 'active' : ''}" onclick="EquipmentPage.setMode('buy')">Buy</button>
          <button class="toggle-option ${this.mode === 'rent' ? 'active' : ''}" onclick="EquipmentPage.setMode('rent')">Rent</button>
        </div>
      </div>

      <div class="chip-group" id="equipment-categories">
        ${this.categories.map(c => `<button class="chip ${c === this.activeCategory ? 'active' : ''}" onclick="EquipmentPage.filterCategory('${c}')">${c}</button>`).join('')}
      </div>

      <div class="card-grid" id="equipment-grid"></div>
    `;
    this.renderGrid(this.equipment);
  },

  renderGrid(items) {
    const grid = document.getElementById('equipment-grid');
    grid.innerHTML = items.length === 0
      ? '<div class="empty-state"><div class="empty-state-icon">🛏️</div><p class="empty-state-text">No equipment found</p></div>'
      : items.map(e => `
        <div class="card" onclick="EquipmentPage.showDetail('${e.id}')" style="cursor:pointer">
          <div class="card-header">
            <span style="font-size:36px">${e.image}</span>
            <span class="badge ${e.available ? 'badge-success' : 'badge-danger'}">${e.available ? 'Available' : 'Unavailable'}</span>
          </div>
          <h3 class="card-title">${e.name}</h3>
          <p class="card-subtitle">${e.category}</p>
          <p class="card-body mt-md">${e.description}</p>
          <div class="card-footer">
            ${this.mode === 'buy'
              ? `<span class="price">${App.formatPrice(e.buyPrice)}</span>`
              : `<div>
                  <span class="price">${App.formatPrice(e.rentDaily)}</span><span class="text-muted">/day</span>
                </div>`
            }
            <button class="btn btn-primary btn-sm" onclick="event.stopPropagation(); EquipmentPage.addEquipment('${e.id}')">
              ${this.mode === 'buy' ? 'Buy Now' : 'Rent Now'}
            </button>
          </div>
          <div class="flex items-center gap-sm mt-md" style="font-size:12px; color: var(--text-muted);">
            <span class="stars">${App.generateStars(e.vendorRating)}</span>
            <span>${e.vendor}</span>
          </div>
        </div>
      `).join('');
  },

  setMode(mode) {
    this.mode = mode;
    this.render(document.getElementById('page-equipment'));
  },

  filterCategory(cat) {
    this.activeCategory = cat;
    const filtered = cat === 'All' ? this.equipment : this.equipment.filter(e => e.category === cat);
    document.querySelectorAll('#equipment-categories .chip').forEach(c => c.classList.toggle('active', c.textContent === cat));
    this.renderGrid(filtered);
  },

  showDetail(id) {
    const e = this.equipment.find(eq => eq.id === id);
    if (!e) return;
    App.openModal(`
      <div style="text-align:center; margin-bottom:16px;">
        <span style="font-size:64px">${e.image}</span>
      </div>
      <h2 style="font-family: var(--font-display); font-size:22px; margin-bottom:8px;">${e.name}</h2>
      <span class="badge badge-accent mb-md" style="display:inline-block">${e.category}</span>
      <p class="text-muted mb-lg" style="font-size:14px;">${e.description}</p>

      <h4 style="margin-bottom:8px;">Specifications</h4>
      <div style="display:grid; grid-template-columns: 1fr 1fr; gap:8px; margin-bottom:20px;">
        ${Object.entries(e.specs).map(([k,v]) => `
          <div style="padding:8px 12px; background:var(--bg-glass); border-radius:var(--radius-sm); font-size:13px;">
            <span class="text-muted" style="text-transform:capitalize">${k.replace(/_/g,' ')}</span><br>
            <strong>${v}</strong>
          </div>
        `).join('')}
      </div>

      <h4 style="margin-bottom:8px;">Pricing</h4>
      <div style="display:grid; grid-template-columns: 1fr 1fr; gap:8px; margin-bottom:20px;">
        <div class="card" style="text-align:center">
          <div class="text-muted" style="font-size:12px;">Buy</div>
          <div class="price" style="font-size:20px;">${App.formatPrice(e.buyPrice)}</div>
        </div>
        <div class="card" style="text-align:center">
          <div class="text-muted" style="font-size:12px;">Rent</div>
          <div class="price" style="font-size:20px;">${App.formatPrice(e.rentDaily)}/day</div>
          <div class="text-muted" style="font-size:11px;">${App.formatPrice(e.rentWeekly)}/wk · ${App.formatPrice(e.rentMonthly)}/mo</div>
        </div>
      </div>

      <div class="flex gap-sm">
        <button class="btn btn-primary" style="flex:1" onclick="EquipmentPage.addEquipment('${e.id}'); App.closeModal();">
          ${this.mode === 'buy' ? '🛒 Buy Now' : '📦 Rent Now'}
        </button>
      </div>
      <p class="text-muted text-center mt-md" style="font-size:12px;">Supplied by ${e.vendor} · ⭐ ${e.vendorRating}</p>
    `);
  },

  addEquipment(id) {
    const e = this.equipment.find(eq => eq.id === id);
    if (!e) return;
    const price = this.mode === 'buy' ? e.buyPrice : e.rentDaily;
    App.addToCart({ ...e, price, purchaseMode: this.mode });
  }
};
