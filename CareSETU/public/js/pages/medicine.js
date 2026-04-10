/* ============================================
   CareSetu — Medicine Page
   ============================================ */

const MedicinePage = {
  medicines: [],
  categories: [],
  activeCategory: 'All',

  async init() {
    const container = document.getElementById('page-medicine');
    container.innerHTML = this.renderSkeleton();

    try {
      if (typeof db !== 'undefined') {
        const snapshot = await db.collection('medicines').get();
        if (!snapshot.empty) {
          this.medicines = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          const cats = new Set(this.medicines.map(m => m.category).filter(Boolean));
          this.categories = ['All', ...Array.from(cats)];
          this.render(container);
          return;
        }
      }
    } catch (e) {
      console.warn('Firestore fetch failed/empty for medicines, falling back to API', e);
    }

    const data = await App.api('/medicines');
    if (data) {
      this.medicines = data.medicines;
      this.categories = data.categories;
      this.render(container);
    }
  },

  renderSkeleton() {
    return '<div class="chip-group">' + Array(5).fill('<div class="skeleton" style="width:80px;height:36px;border-radius:99px;"></div>').join('') + '</div><div class="card-grid">' + Array(6).fill('<div class="skeleton skeleton-card"></div>').join('') + '</div>';
  },

  render(container) {
    container.innerHTML = `
      <div class="section-header">
        <div>
          <h1 class="section-title">💊 Medicine Delivery</h1>
          <p class="section-subtitle">Get medicines delivered from nearby pharmacies</p>
        </div>
        <button class="btn btn-primary btn-sm" onclick="MedicinePage.openCart()">🛒 Cart (${App.cart.length})</button>
      </div>

      <div class="nav-search mb-lg" style="max-width:100%;">
        <span class="search-icon">🔍</span>
        <input type="text" id="medicine-search" placeholder="Search medicines by name, brand, or category..." oninput="MedicinePage.search(this.value)">
      </div>

      <div class="chip-group" id="medicine-categories">
        ${this.categories.map(c => `<button class="chip ${c === this.activeCategory ? 'active' : ''}" onclick="MedicinePage.filterCategory('${c}')">${c}</button>`).join('')}
      </div>

      <div class="card-grid" id="medicine-grid"></div>
    `;
    this.renderGrid(this.medicines);
  },

  renderGrid(items) {
    document.getElementById('medicine-grid').innerHTML = items.length === 0
      ? '<div class="empty-state"><div class="empty-state-icon">💊</div><p class="empty-state-text">No medicines found</p></div>'
      : items.map(m => `
        <div class="card">
          <div class="card-header">
            <span style="font-size:36px;">${m.image}</span>
            ${m.prescriptionRequired ? '<span class="badge badge-warning">Rx Required</span>' : '<span class="badge badge-success">OTC</span>'}
          </div>
          <h3 class="card-title">${m.name}</h3>
          <p class="card-subtitle">${m.brand} · ${m.unit}</p>
          <p class="card-body mt-md">${m.description}</p>
          <div class="card-footer">
            <div>
              <span class="price">${App.formatPrice(m.price)}</span>
              <span class="price-old">${App.formatPrice(m.mrp)}</span>
            </div>
            <button class="btn btn-primary btn-sm" onclick="MedicinePage.addToCart('${m.id}')">Add to Cart</button>
          </div>
          <div class="flex items-center gap-sm mt-md" style="font-size:12px; color: var(--text-muted);">
            <span class="stars">${App.generateStars(m.vendorRating)}</span>
            <span>${m.vendor}</span>
          </div>
        </div>
      `).join('');
  },

  search(query) {
    const q = query.toLowerCase();
    const filtered = this.medicines.filter(m =>
      m.name.toLowerCase().includes(q) || m.brand.toLowerCase().includes(q) ||
      m.category.toLowerCase().includes(q) || m.description.toLowerCase().includes(q)
    );
    this.renderGrid(filtered);
  },

  filterCategory(cat) {
    this.activeCategory = cat;
    const filtered = cat === 'All' ? this.medicines : this.medicines.filter(m => m.category === cat);
    document.querySelectorAll('#medicine-categories .chip').forEach(c => c.classList.toggle('active', c.textContent === cat));
    this.renderGrid(filtered);
  },

  addToCart(id) {
    const med = this.medicines.find(m => m.id === id);
    if (med) App.addToCart(med);
    this.render(document.getElementById('page-medicine'));
  },

  openCart() {
    const cartHTML = App.cart.length === 0
      ? '<div class="empty-state"><div class="empty-state-icon">🛒</div><p class="empty-state-text">Your cart is empty</p></div>'
      : `
        <h2 style="font-family: var(--font-display); margin-bottom: 16px;">Your Cart</h2>
        ${App.cart.map(item => `
          <div class="cart-item">
            <span style="font-size:24px">${item.image}</span>
            <div class="cart-item-info">
              <div class="cart-item-name">${item.name}</div>
              <div class="cart-item-price">${App.formatPrice(item.price)}</div>
            </div>
            <div class="cart-qty">
              <button onclick="App.updateCartQuantity('${item.id}', -1); MedicinePage.openCart();">−</button>
              <span>${item.quantity}</span>
              <button onclick="App.updateCartQuantity('${item.id}', 1); MedicinePage.openCart();">+</button>
            </div>
          </div>
        `).join('')}
        <div class="cart-total mt-lg">
          <span>Total</span>
          <span class="price">${App.formatPrice(App.getCartTotal())}</span>
        </div>
        <button class="btn btn-primary btn-full mt-md" onclick="MedicinePage.checkout()">Proceed to Checkout</button>
      `;
    App.openModal(cartHTML);
  },

  async checkout() {
    if (App.cart.length === 0) return App.toast('Cart is empty', 'warning');
    const order = await App.api('/orders', {
      method: 'POST',
      body: JSON.stringify({
        userId: App.user?.uid,
        items: App.cart,
        type: 'medicine',
        totalAmount: App.getCartTotal(),
        paymentMethod: 'COD'
      })
    });
    if (order?.success) {
      // Save to Firestore
      try {
        await db.collection('orders').doc(order.order.id).set({
          ...order.order,
          userId: App.user?.uid,
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      } catch(e) { console.log('Firestore order save:', e); }
      App.clearCart();
      App.closeModal();
      App.toast('Order placed successfully! 🎉', 'success');
      App.navigateTo('orders');
    }
  }
};
