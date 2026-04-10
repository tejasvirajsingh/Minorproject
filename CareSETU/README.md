# 🏥 CareSETU — Making Bridge Between People & Healthcare

CareSetu is an online medical platform that bridges the gap between people and healthcare services. It provides medicine ordering, ambulance booking, hospital discovery, health camps, an AI symptom checker chatbot, and more.

## 🚀 Features

## Visit The Link

 (https://caresetu-omega.vercel.app)

- **Dashboard** — Quick overview of health services
- **Medicine Store** — Browse and order medicines online
- **Equipment Rental** — Rent medical equipment
- **Ambulance Booking** — Book ambulance with live tracking via Socket.io
- **Hospital Finder** — Find nearby hospitals based on location
- **AI Chatbot** — Symptom checker with specialist recommendations
- **Health Feed** — Blood donation camps, vaccination drives, health events
- **Order Tracking** — Track medicine and equipment orders
- **User Profile** — Manage emergency contacts and addresses

## 🛠️ Tech Stack

- **Frontend**: HTML, CSS, JavaScript (SPA architecture)
- **Backend**: Node.js, Express.js
- **Database**: Firebase Firestore
- **Authentication**: Firebase Auth (Email/Password + Google Sign-In)
- **Real-time**: Socket.io (ambulance tracking)

## 📦 Setup & Installation

### Prerequisites
- Node.js (v16+)
- A Firebase project with Firestore and Auth enabled

### 1. Clone the repository
```bash
git clone https://github.com/vaibhaw1015/CareSETU-Making-Bridge.git
cd CareSETU-Making-Bridge
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables
Copy the example env file and fill in your Firebase credentials:
```bash
cp .env.example .env
```

Edit `.env` with your Firebase project credentials:
```
FIREBASE_API_KEY=your_firebase_api_key
FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
FIREBASE_MESSAGING_SENDER_ID=your_sender_id
FIREBASE_APP_ID=your_app_id
FIREBASE_MEASUREMENT_ID=your_measurement_id
PORT=3000
```

### 4. Run the app
```bash
npm start
```
The app will be available at `http://localhost:3000`

## 🌐 Deployment

### Deploy on Render / Railway / Heroku
1. Push code to GitHub
2. Connect your repo to [Render](https://render.com) / [Railway](https://railway.app)
3. Set the environment variables listed in `.env.example` in your deployment platform's dashboard
4. Set the start command to `npm start`

## 📁 Project Structure
```
├── server.js              # Express server + Socket.io
├── package.json
├── .env.example           # Environment variable template
├── chatbot/
│   ├── engine.js          # AI chatbot logic
│   └── symptoms.json      # Symptom database
├── middleware/
│   └── firebaseAuth.js    # Auth middleware
├── routes/
│   ├── ambulance.js       # Ambulance API
│   ├── chatbot.js         # Chatbot API
│   ├── equipment.js       # Equipment API
│   ├── feed.js            # Health feed API
│   ├── hospitals.js       # Hospital finder API
│   ├── medicines.js       # Medicine API
│   ├── orders.js          # Orders API
│   └── vendors.js         # Vendors API
└── public/
    ├── index.html          # Main SPA page
    ├── css/styles.css      # Styling
    └── js/
        ├── app.js          # SPA router & core
        ├── firebase-config.js  # Firebase initialization
        └── pages/          # Page modules
```

## 📄 License

MIT License — CareSetu Team
