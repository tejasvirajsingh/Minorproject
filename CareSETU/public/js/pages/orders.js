/* ============================================
   CareSetu — Orders Page
   ============================================ */

const OrdersPage = {
  async init() {
    const container = document.getElementById('page-orders');
    container.innerHTML = `
      <div class="section-header">
        <div>
          <h1 class="section-title">📦 My Orders</h1>
          <p class="section-subtitle">Track your medicine, equipment, and ambulance orders</p>
        </div>
      </div>
      <div id="orders-list">Loading...</div>
    `;

    // Try Firestore first
    let orders = [];
    try {
      const snap = await db.collection('orders').where('userId', '==', App.user?.uid).orderBy('createdAt', 'desc').limit(20).get();
      snap.forEach(doc => orders.push({ id: doc.id, ...doc.data() }));
    } catch(e) {
      console.log('Firestore orders:', e);
      // Fallback to API
      const data = await App.api(`/orders?userId=${App.user?.uid}`);
      if (data) orders = data.orders;
    }

    this.renderOrders(orders);
  },

  renderOrders(orders) {
    const container = document.getElementById('orders-list');
    if (!orders || orders.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📦</div>
          <p class="empty-state-text">No orders yet</p>
          <p class="text-muted mt-md" style="font-size:14px;">Order medicines, rent equipment, or book an ambulance</p>
          <div class="flex gap-sm mt-lg" style="justify-content:center;">
            <button class="btn btn-primary btn-sm" onclick="App.navigateTo('medicine')">💊 Medicine</button>
            <button class="btn btn-secondary btn-sm" onclick="App.navigateTo('equipment')">🛏️ Equipment</button>
          </div>
        </div>
      `;
      return;
    }

    const typeIcons = { medicine: '💊', equipment: '🛏️', ambulance: '🚑' };
    const statusColors = { confirmed: 'badge-accent', packed: 'badge-warning', dispatched: 'badge-warning', delivered: 'badge-success', completed: 'badge-success', cancelled: 'badge-danger' };

    container.innerHTML = orders.map(o => `
      <div class="card mb-md" onclick="OrdersPage.showDetail('${o.id}')" style="cursor:pointer">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-md">
            <span style="font-size:28px">${typeIcons[o.type] || '📦'}</span>
            <div>
              <h3 style="font-size:15px; font-weight:600;">${o.id}</h3>
              <p class="text-muted" style="font-size:12px;">${o.type?.toUpperCase()} · ${o.createdAt ? App.formatDate(o.createdAt.toDate ? o.createdAt.toDate() : o.createdAt) : 'Recent'}</p>
            </div>
          </div>
          <div style="text-align:right;">
            <span class="badge ${statusColors[o.status] || 'badge-accent'}">${o.status}</span>
            ${o.totalAmount ? `<div class="price mt-md" style="font-size:16px;">${App.formatPrice(o.totalAmount)}</div>` : ''}
          </div>
        </div>
        ${o.items && o.items.length > 0 ? `
          <div class="mt-md" style="font-size:13px; color:var(--text-secondary);">
            ${o.items.slice(0, 3).map(i => i.name).join(', ')}${o.items.length > 3 ? ` +${o.items.length - 3} more` : ''}
          </div>
        ` : ''}
      </div>
    `).join('');
  },

  showDetail(orderId) {
    App.openModal(`
      <h2 style="font-family:var(--font-display); margin-bottom:16px;">Order ${orderId}</h2>
      <div class="timeline">
        <div class="timeline-item completed">
          <div class="timeline-title">Order Confirmed</div>
          <div class="timeline-time">Order received</div>
        </div>
        <div class="timeline-item active">
          <div class="timeline-title">Processing</div>
          <div class="timeline-time">Being prepared</div>
        </div>
        <div class="timeline-item">
          <div class="timeline-title">Out for Delivery</div>
          <div class="timeline-time">Pending</div>
        </div>
        <div class="timeline-item">
          <div class="timeline-title">Delivered</div>
          <div class="timeline-time">Pending</div>
        </div>
      </div>
      <button class="btn btn-secondary btn-full mt-lg" onclick="App.closeModal()">Close</button>
    `);
  }
};
