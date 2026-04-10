/* ============================================
   CareSetu — Profile Page
   ============================================ */

const ProfilePage = {
  async init() {
    const container = document.getElementById('page-profile');
    const user = App.user;
    if (!user) return;

    // Fetch user data from Firestore
    let userData = { name: user.displayName || '', email: user.email || '', phone: '', emergencyContacts: [], addresses: [] };
    try {
      const doc = await db.collection('users').doc(user.uid).get();
      if (doc.exists) userData = { ...userData, ...doc.data() };
    } catch(e) { console.log('Profile fetch:', e); }

    const initial = (userData.name || userData.email || 'U').charAt(0).toUpperCase();

    container.innerHTML = `
      <div class="profile-header">
        <div class="profile-avatar">${initial}</div>
        <div>
          <h1 class="profile-name">${userData.name || 'User'}</h1>
          <p class="profile-email">${userData.email}</p>
          ${userData.phone ? `<p class="text-muted" style="font-size:13px;">📞 ${userData.phone}</p>` : ''}
        </div>
      </div>

      <!-- Profile Menu -->
      <div class="card-grid" style="grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));">

        <!-- Emergency Contacts -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">🚨 Emergency Contacts</h3>
            <button class="btn btn-sm btn-outline" onclick="ProfilePage.addEmergencyContact()">+ Add</button>
          </div>
          <div id="profile-emergency-contacts">
            ${userData.emergencyContacts.length === 0
              ? '<p class="text-muted" style="font-size:13px;">No emergency contacts added</p>'
              : userData.emergencyContacts.map((c, i) => `
                <div class="flex items-center justify-between mb-md" style="padding:8px; background:var(--bg-glass); border-radius:8px;">
                  <div>
                    <div style="font-size:14px; font-weight:500;">${c.name}</div>
                    <div class="text-muted" style="font-size:12px;">${c.phone} · ${c.relation || ''}</div>
                  </div>
                  <button class="btn btn-sm" style="color:var(--sos); background:none; border:none;" onclick="ProfilePage.removeEmergencyContact(${i})">✕</button>
                </div>
              `).join('')
            }
          </div>
        </div>

        <!-- Saved Addresses -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">📍 Saved Addresses</h3>
            <button class="btn btn-sm btn-outline" onclick="ProfilePage.addAddress()">+ Add</button>
          </div>
          <div id="profile-addresses">
            ${userData.addresses.length === 0
              ? '<p class="text-muted" style="font-size:13px;">No addresses saved</p>'
              : userData.addresses.map((a, i) => `
                <div class="flex items-center justify-between mb-md" style="padding:8px; background:var(--bg-glass); border-radius:8px;">
                  <div>
                    <div style="font-size:14px; font-weight:500;">${a.label || 'Home'}</div>
                    <div class="text-muted" style="font-size:12px;">${a.address}</div>
                  </div>
                  <button class="btn btn-sm" style="color:var(--sos); background:none; border:none;" onclick="ProfilePage.removeAddress(${i})">✕</button>
                </div>
              `).join('')
            }
          </div>
        </div>

        <!-- Quick Links -->
        <div class="card">
          <h3 class="card-title mb-md">⚡ Quick Links</h3>
          <div style="display:flex; flex-direction:column; gap:8px;">
            <a href="#" class="sidebar-link" onclick="App.navigateTo('orders')"><span class="sidebar-icon">📦</span> My Orders</a>
            <a href="#" class="sidebar-link" onclick="App.navigateTo('chatbot')"><span class="sidebar-icon">🤖</span> AI Health Guide</a>
            <a href="#" class="sidebar-link" onclick="App.navigateTo('feed')"><span class="sidebar-icon">📢</span> Health Events</a>
          </div>
        </div>

        <!-- Account -->
        <div class="card">
          <h3 class="card-title mb-md">⚙️ Account</h3>
          <div style="display:flex; flex-direction:column; gap:8px;">
            <button class="btn btn-secondary btn-sm btn-full" onclick="ProfilePage.editProfile()">Edit Profile</button>
            <button class="btn btn-danger btn-sm btn-full" onclick="auth.signOut(); App.toast('Signed out', 'success');">Sign Out</button>
          </div>
          <p class="text-muted text-center mt-md" style="font-size:11px;">CareSetu v1.0 · Made with ❤️</p>
        </div>
      </div>
    `;
  },

  addEmergencyContact() {
    App.openModal(`
      <h2 style="font-family:var(--font-display); margin-bottom:16px;">Add Emergency Contact</h2>
      <form id="add-contact-form" class="auth-form">
        <div class="form-group">
          <label>Name</label>
          <input type="text" id="contact-name" placeholder="Contact name" required>
        </div>
        <div class="form-group">
          <label>Phone Number</label>
          <input type="tel" id="contact-phone" placeholder="+91-XXXXX-XXXXX" required>
        </div>
        <div class="form-group">
          <label>Relation</label>
          <input type="text" id="contact-relation" placeholder="e.g. Father, Mother, Spouse">
        </div>
        <button type="submit" class="btn btn-primary btn-full">Save Contact</button>
      </form>
    `);

    document.getElementById('add-contact-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const contact = {
        name: document.getElementById('contact-name').value,
        phone: document.getElementById('contact-phone').value,
        relation: document.getElementById('contact-relation').value
      };
      try {
        await db.collection('users').doc(App.user.uid).update({
          emergencyContacts: firebase.firestore.FieldValue.arrayUnion(contact)
        });
        App.closeModal();
        App.toast('Emergency contact added', 'success');
        this.init();
      } catch(e) {
        App.toast('Failed to save contact', 'error');
      }
    });
  },

  async removeEmergencyContact(index) {
    try {
      const doc = await db.collection('users').doc(App.user.uid).get();
      if (!doc.exists) return;
      const contacts = doc.data().emergencyContacts || [];
      contacts.splice(index, 1);
      await db.collection('users').doc(App.user.uid).update({ emergencyContacts: contacts });
      App.toast('Contact removed', 'success');
      this.init();
    } catch(e) {
      App.toast('Failed to remove contact', 'error');
    }
  },

  addAddress() {
    App.openModal(`
      <h2 style="font-family:var(--font-display); margin-bottom:16px;">Add Address</h2>
      <form id="add-address-form" class="auth-form">
        <div class="form-group">
          <label>Label</label>
          <input type="text" id="address-label" placeholder="e.g. Home, Office" required>
        </div>
        <div class="form-group">
          <label>Full Address</label>
          <textarea id="address-text" placeholder="Enter your full address" rows="3" required style="padding:12px;background:var(--bg-glass);border:1px solid var(--border);color:var(--text-primary);border-radius:8px;resize:none;outline:none;"></textarea>
        </div>
        <button type="submit" class="btn btn-primary btn-full">Save Address</button>
      </form>
    `);

    document.getElementById('add-address-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const addr = {
        label: document.getElementById('address-label').value,
        address: document.getElementById('address-text').value
      };
      try {
        await db.collection('users').doc(App.user.uid).update({
          addresses: firebase.firestore.FieldValue.arrayUnion(addr)
        });
        App.closeModal();
        App.toast('Address saved', 'success');
        this.init();
      } catch(e) {
        App.toast('Failed to save address', 'error');
      }
    });
  },

  async removeAddress(index) {
    try {
      const doc = await db.collection('users').doc(App.user.uid).get();
      if (!doc.exists) return;
      const addresses = doc.data().addresses || [];
      addresses.splice(index, 1);
      await db.collection('users').doc(App.user.uid).update({ addresses });
      App.toast('Address removed', 'success');
      this.init();
    } catch(e) {
      App.toast('Failed to remove address', 'error');
    }
  },

  editProfile() {
    App.openModal(`
      <h2 style="font-family:var(--font-display); margin-bottom:16px;">Edit Profile</h2>
      <form id="edit-profile-form" class="auth-form">
        <div class="form-group">
          <label>Full Name</label>
          <input type="text" id="edit-name" value="${App.user?.displayName || ''}" required>
        </div>
        <div class="form-group">
          <label>Phone Number</label>
          <input type="tel" id="edit-phone" placeholder="+91-XXXXX-XXXXX">
        </div>
        <button type="submit" class="btn btn-primary btn-full">Save Changes</button>
      </form>
    `);

    document.getElementById('edit-profile-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('edit-name').value;
      const phone = document.getElementById('edit-phone').value;
      try {
        await App.user.updateProfile({ displayName: name });
        await db.collection('users').doc(App.user.uid).update({ name, phone });
        App.closeModal();
        App.toast('Profile updated', 'success');
        App.updateUserUI();
        this.init();
      } catch(e) {
        App.toast('Failed to update profile', 'error');
      }
    });
  }
};
