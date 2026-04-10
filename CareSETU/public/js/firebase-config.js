// Firebase Configuration for CareSetu
// Config is loaded from the server to keep credentials out of source code

let auth, db;

async function initFirebase() {
  try {
    const response = await fetch('/api/config');
    const firebaseConfig = await response.json();

    // Initialize Firebase
    firebase.initializeApp(firebaseConfig);
    auth = firebase.auth();
    db = firebase.firestore();

    // Enable offline persistence
    db.enablePersistence().catch(err => console.log('Firestore persistence:', err.code));

    console.log('🔥 Firebase initialized for CareSetu');
    
    // Dispatch event so other scripts know Firebase is ready
    window.dispatchEvent(new Event('firebase-ready'));
  } catch (error) {
    console.error('Failed to load Firebase config:', error);
    // Dispatch error event so the app can fall back to demo mode
    window.dispatchEvent(new CustomEvent('firebase-error', { detail: error }));
  }
}

// Start initialization
initFirebase();
