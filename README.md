# New Year Fortune - React.js Web App

A festive New Year web application built with React.js and Firebase that allows users to draw lucky red envelopes (lì xì) and spin a fortune wheel with currency values.

## Features

- 🔐 **Firebase Authentication** - Secure user login with role-based access
- ✉️ **Red Envelope Drawing (Lì Xì)** - Interactive red envelope selection with Vietnamese currency values
- 🎰 **Currency Spin Wheel** - Fortune wheel with VND currency amounts
- 👑 **Admin Panel** - Complete admin system for managing users and game settings
- 💾 **Data Storage** - User results and settings saved to Firebase Firestore
- 📱 **Responsive Design** - Works on desktop and mobile devices
- 🎊 **New Year Theme** - Authentic Vietnamese New Year styling and animations

## Tech Stack

- **Frontend**: React.js 18 with Hooks
- **Routing**: React Router DOM 6
- **State Management**: React Context API
- **Authentication**: Firebase Auth
- **Database**: Firebase Firestore
- **Build Tool**: Vite
- **Styling**: CSS3 with animations

## Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Firebase Configuration
1. Create a new Firebase project at [Firebase Console](https://console.firebase.google.com/)
2. Enable Authentication (Email/Password)
3. Create a Firestore database
4. Get your Firebase config from Project Settings
5. Replace the config in `src/firebase.js`:

```javascript
const firebaseConfig = {
  apiKey: "your-api-key",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "your-app-id"
}
```

### 3. Create Admin User (First Time Setup)
```bash
node create-admin.js
```
This creates an admin account:
- Email: `admin@newyear.com`
- Password: `admin123456`

### 4. Run Development Server
```bash
npm run dev
```

### 5. Build for Production
```bash
npm run build
```

## Project Structure

```
src/
├── components/
│   ├── Login.jsx          # Authentication component
│   ├── Dashboard.jsx      # Main dashboard with options
│   ├── EnvelopeDraw.jsx   # Red envelope drawing feature
│   ├── SpinWheel.jsx      # Currency spinning wheel feature
│   └── Admin.jsx          # Admin panel for system management
├── contexts/
│   └── AuthContext.jsx   # React Context for authentication
├── firebase.js           # Firebase configuration
├── main.jsx              # App entry point
├── App.jsx               # Root component
└── style.css             # Global styles
```

## Features Overview

### Authentication
- User registration with email and password
- Secure login system
- User session management
- Logout functionality

### Red Envelope Drawing (Lì Xì)
- Traditional Vietnamese red envelope design with golden circle
- Interactive envelope selection with hover animations
- Currency-based rewards (VND values from 10K to 2M)
- Beautiful currency card reveal animation
- Results saved to user profile

### Currency Spinning Wheel
- 8-segment wheel with VND currency amounts
- Smooth spinning animations with realistic physics
- Currency values: 5K, 10K, 20K, 50K, 100K, 200K, 500K, 1M VND
- Colorful segments with currency symbols
- Results tracking and storage

### Admin Panel
- **User Management**: Create new users with role assignment (User/Admin)
- **Envelope Settings**: Configure quantity, min/max values, and step increments
- **Spin Wheel Settings**: Two modes available:
  - **Value Mode**: Auto-generate currency values based on min/max/step
  - **Custom Mode**: Manually set names and values for each segment
- **Role-based Access**: Only admins can access the admin panel
- **Settings Persistence**: All configurations saved to Firestore

### Data Storage
- User profiles stored in Firestore
- Envelope draw history
- Spin results tracking
- Statistics display

## Firebase Security Rules

Add these rules to your Firestore:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

## Deployment

The app can be deployed to any static hosting service:
- Netlify
- Vercel
- Firebase Hosting
- GitHub Pages

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - feel free to use this project for learning or personal use.

---

🎊 **Happy New Year!** 🎊
# New-year
