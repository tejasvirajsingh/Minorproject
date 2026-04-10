/* ============================================
   CareSetu — Auth Page
   ============================================ */

const AuthPage = {
  init() {
    this.setupForms();
    this.setupToggle();
  },

  setupForms() {
    // Login
    document.getElementById('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('login-email').value;
      const password = document.getElementById('login-password').value;
      const btn = document.getElementById('login-btn');
      btn.disabled = true; btn.textContent = 'Signing in...';
      try {
        await auth.signInWithEmailAndPassword(email, password);
        App.toast('Welcome back!', 'success');
      } catch (err) {
        console.error('Login error:', err);
        App.toast(this.getErrorMessage(err.code, err.message), 'error');
      }
      btn.disabled = false; btn.textContent = 'Sign In';
    });

    // Register
    document.getElementById('register-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('register-name').value;
      const email = document.getElementById('register-email').value;
      const phone = document.getElementById('register-phone').value;
      const password = document.getElementById('register-password').value;
      const btn = document.getElementById('register-btn');
      btn.disabled = true; btn.textContent = 'Creating account...';
      try {
        const cred = await auth.createUserWithEmailAndPassword(email, password);
        await cred.user.updateProfile({ displayName: name });
        // Save extra data to Firestore safely
        try {
          await db.collection('users').doc(cred.user.uid).set({
            name, email, phone,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            emergencyContacts: [],
            addresses: []
          });
        } catch (dbErr) {
          console.warn('Could not save user data to Firestore (might be permission rules):', dbErr);
        }
        App.toast('Account created! Welcome to CareSetu 🎉', 'success');
      } catch (err) {
        console.error('Registration error:', err);
        App.toast(this.getErrorMessage(err.code, err.message), 'error');
      }
      btn.disabled = false; btn.textContent = 'Create Account';
    });

    // Google Sign-In
    const googleHandler = async () => {
      try {
        const provider = new firebase.auth.GoogleAuthProvider();
        const result = await auth.signInWithPopup(provider);
        // Save user data if new, safely catching Firestore errors
        try {
          const userDoc = await db.collection('users').doc(result.user.uid).get();
          if (!userDoc.exists) {
            await db.collection('users').doc(result.user.uid).set({
              name: result.user.displayName || '',
              email: result.user.email || '',
              phone: result.user.phoneNumber || '',
              createdAt: firebase.firestore.FieldValue.serverTimestamp(),
              emergencyContacts: [],
              addresses: []
            });
          }
        } catch (dbErr) {
          console.warn('Could not read/write user data to Firestore (might be permission rules):', dbErr);
        }
        App.toast('Welcome to CareSetu! 🎉', 'success');
      } catch (err) {
        console.error('Google Sign-In error:', err);
        if (err.code !== 'auth/popup-closed-by-user') {
          App.toast(this.getErrorMessage(err.code, err.message), 'error');
        }
      }
    };
    document.getElementById('google-login-btn').addEventListener('click', googleHandler);
    document.getElementById('google-register-btn').addEventListener('click', googleHandler);
  },

  setupToggle() {
    document.getElementById('show-register').addEventListener('click', (e) => {
      e.preventDefault();
      document.getElementById('auth-login').style.display = 'none';
      document.getElementById('auth-register').style.display = 'block';
    });
    document.getElementById('show-login').addEventListener('click', (e) => {
      e.preventDefault();
      document.getElementById('auth-register').style.display = 'none';
      document.getElementById('auth-login').style.display = 'block';
    });
  },

  getErrorMessage(code, defaultMessage = null) {
    const messages = {
      'auth/user-not-found': 'No account found with this email',
      'auth/wrong-password': 'Incorrect password',
      'auth/email-already-in-use': 'This email is already registered',
      'auth/weak-password': 'Password should be at least 6 characters',
      'auth/invalid-email': 'Please enter a valid email address',
      'auth/too-many-requests': 'Too many attempts. Please try again later',
      'auth/network-request-failed': 'Network error. Check your connection',
      'auth/configuration-not-found': 'Sign-in is temporarily unavailable. Please try again later or use Demo Mode.',
      'auth/internal-error': 'Something went wrong. Please try again later or use Demo Mode.',
      'auth/invalid-api-key': 'Service configuration error. Please contact support.',
      'auth/invalid-credential': 'Invalid email or password. Please try again.',
      'auth/popup-blocked': 'Sign-in popup was blocked. Please allow popups and try again.',
      'auth/cancelled-popup-request': 'Sign-in was cancelled. Please try again.',
      'auth/account-exists-with-different-credential': 'An account already exists with this email using a different sign-in method.',
    };
    return messages[code] || defaultMessage || 'Something went wrong. Please try again or use Demo Mode.';
  },

  enterDemoMode() {
    // Create a mock user object for demo purposes
    App.user = {
      uid: 'demo-user-001',
      email: 'demo@caresetu.com',
      displayName: 'Demo User',
      phoneNumber: '+91-98765-43210',
      photoURL: null,
      isDemo: true
    };
    App.showApp();
    App.updateUserUI();
    App.navigateTo('dashboard');
    App.toast('Welcome to CareSetu! (Demo Mode)', 'success');
  }
};

// Auto-init auth page
document.addEventListener('DOMContentLoaded', () => AuthPage.init());

