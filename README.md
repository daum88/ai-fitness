# 🏋️ AI Fitness - Intelligent Personal Training Platform

> **Next-generation fitness application powered by AI, featuring real-time form analysis, personalized coaching, comprehensive nutrition tracking, and seamless offline capabilities.**

[![React](https://img.shields.io/badge/React-19.1.0-61DAFB?style=flat&logo=react)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8.3-3178C6?style=flat&logo=typescript)](https://www.typescriptlang.org/)
[![Firebase](https://img.shields.io/badge/Firebase-12.0.0-FFCA28?style=flat&logo=firebase)](https://firebase.google.com/)
[![Vite](https://img.shields.io/badge/Vite-7.0.4-646CFF?style=flat&logo=vite)](https://vitejs.dev/)

## ✨ Features

### 🤖 **AI-Powered Coaching**
- **Real-time Form Analysis** - MediaPipe and TensorFlow.js powered pose detection
- **Intelligent Exercise Recognition** - Automatic workout tracking and rep counting
- **Personalized Recommendations** - AI-driven training suggestions based on your progress
- **Voice Coaching** - Real-time audio feedback during workouts

### 🍎 **Smart Nutrition Tracking**
- **AI Meal Planning** - Custom meal plans generated with OpenAI integration
- **Food Recognition** - Scan foods with your camera for instant nutrition data
- **Macro Tracking** - Comprehensive calorie and macronutrient monitoring
- **Workout Nutrition** - Pre/post workout meal recommendations

### 📱 **Comprehensive Fitness Platform**
- **Workout Library** - 1000+ exercises with video demonstrations
- **Custom Workout Plans** - Create and share personalized training routines
- **Progress Tracking** - Detailed analytics and performance insights
- **Calendar Integration** - Schedule and track workouts with calendar sync

### 🌐 **Cross-Platform & Offline Support**
- **PWA Ready** - Install as a native app on any device
- **Offline Mode** - Full functionality without internet connection
- **Cloud Sync** - Seamless data synchronization across devices
- **Apple Watch Integration** - Heart rate and activity tracking

### 🎯 **Wellness Integration**
- **Sleep Tracking** - Monitor sleep quality and recovery
- **Mindfulness** - Meditation and mental health features
- **Goal Setting** - SMART fitness goal tracking and achievement

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm
- Firebase account (for authentication and data storage)
- OpenAI API key (for AI features)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-username/ai-fitness.git
   cd ai-fitness
   ```

2. **Install dependencies**
   ```bash
   npm install
   cd server && npm install && cd ..
   ```

3. **Environment Setup**
   ```bash
   # Copy environment template
   cp .env.firebase.example .env.local
   
   # Edit .env.local with your credentials
   VITE_FIREBASE_API_KEY=your_firebase_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_OPENAI_API_KEY=your_openai_api_key
   ```

4. **Firebase Configuration**
   ```bash
   # Initialize Firebase (if not already done)
   firebase init
   
   # Deploy Firestore rules and indexes
   firebase deploy --only firestore
   ```

5. **Start Development Servers**
   ```bash
   # Terminal 1: Frontend (Vite)
   npm run dev
   
   # Terminal 2: Backend (Express)
   cd server && npm start
   ```

6. **Open Application**
   - Frontend: http://localhost:3002
   - Backend API: http://localhost:3001

## 🏗️ Architecture

### Frontend Stack
- **React 19** - Modern UI library with concurrent features
- **TypeScript** - Type-safe development
- **Vite** - Lightning-fast build tool and dev server
- **React Router** - Client-side routing
- **Firebase SDK** - Authentication and real-time database

### Backend Stack
- **Node.js + Express** - RESTful API server
- **SQLite** - Local database with cloud sync capabilities
- **Firebase Admin** - Server-side Firebase integration
- **OpenAI API** - AI-powered features and chat
- **MediaPipe** - Computer vision for form analysis

### AI & ML Technologies
- **TensorFlow.js** - Client-side machine learning
- **MediaPipe** - Real-time pose detection and tracking
- **OpenAI GPT-4** - Natural language processing and coaching
- **Computer Vision** - Exercise form analysis and feedback

## 📂 Project Structure

```
ai-fitness/
├── 📁 src/                    # Frontend source code
│   ├── 📁 components/         # Reusable UI components
│   ├── 📁 pages/             # Application pages/routes
│   ├── 📁 contexts/          # React context providers
│   ├── 📁 services/          # API and data services
│   ├── 📁 hooks/             # Custom React hooks
│   └── 📁 config/            # Configuration files
├── 📁 server/                # Backend API server
│   ├── 📄 fresh-server.js    # Main server file
│   ├── 📄 database.js        # Database operations
│   ├── 📄 auth.js            # Authentication middleware
│   └── 📄 exercisedb_data.js # Exercise database
├── 📁 public/               # Static assets
├── 📁 ios/                  # iOS Shortcuts integration
├── 📄 firebase.json         # Firebase configuration
├── 📄 firestore.rules       # Database security rules
└── 📄 package.json          # Dependencies and scripts
```

## 🔧 Configuration

### Firebase Setup
1. Create a Firebase project at https://console.firebase.google.com
2. Enable Authentication (Google Sign-in)
3. Create Firestore database
4. Add your domain to authorized domains
5. Download service account key (for server)

### OpenAI Integration
1. Get API key from https://platform.openai.com
2. Add to environment variables
3. Configure usage limits and monitoring

### Apple Watch Integration
1. Install iOS Shortcuts app
2. Import provided shortcuts from `/ios` folder
3. Configure webhook endpoints

## 🚀 Deployment

### Frontend (Vercel/Netlify)
```bash
# Build for production
npm run build

# Deploy to Vercel
npm i -g vercel
vercel --prod

# Or deploy to Netlify
npm i -g netlify-cli
netlify deploy --prod --dir=dist
```

### Backend (Railway/Heroku)
```bash
# Deploy to Railway
railway login
railway link
railway up

# Or deploy to Heroku
heroku create your-app-name
git push heroku main
```

### Firebase Hosting
```bash
# Deploy to Firebase Hosting
firebase deploy --only hosting
```

## 🧪 Testing

```bash
# Run all tests
npm test

# Run tests with UI
npm run test:ui

# Run specific test suite
npm run test:firebase

# Lint code
npm run lint
```

## 📱 Mobile Features

### Progressive Web App (PWA)
- Install as native app on mobile devices
- Offline functionality with service workers
- Push notifications for workout reminders
- Background sync for data updates

### Apple Watch Integration
- Heart rate monitoring during workouts
- Quick workout logging via Shortcuts
- Real-time fitness metrics display
- Haptic feedback for form corrections

## 🔐 Security & Privacy

- **End-to-end encryption** for sensitive health data
- **HIPAA-compliant** data handling practices
- **Firebase Security Rules** for data access control
- **JWT authentication** with token refresh
- **Input validation** and SQL injection prevention

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guidelines](CONTRIBUTING.md) for details.

### Development Workflow
1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

### Code Standards
- Use TypeScript for type safety
- Follow ESLint configuration
- Write tests for new features
- Update documentation as needed

## 📊 Performance

- **Lighthouse Score**: 95+ (Performance, Accessibility, Best Practices, SEO)
- **Bundle Size**: Optimized with code splitting and lazy loading
- **API Response Time**: < 200ms average
- **Offline Support**: Full functionality without internet

## 🐛 Troubleshooting

### Common Issues

**Firebase Authentication Errors**
```bash
# Clear Firebase cache
firebase use --clear
firebase login --reauth
```

**MediaPipe Loading Issues**
```bash
# Ensure HTTPS in production
# Check browser compatibility (Chrome/Edge recommended)
```

**Build Errors**
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
```

## 📈 Roadmap

### v2.0 (Coming Soon)
- [ ] Advanced AI personal trainer with voice interaction
- [ ] Social features and community challenges
- [ ] Wearable device integrations (Fitbit, Garmin)
- [ ] Advanced nutrition analysis with blood work integration

### v2.1
- [ ] AR workout instructions
- [ ] AI-powered injury prevention
- [ ] Integration with electronic health records
- [ ] Professional trainer marketplace

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **MediaPipe Team** - Real-time pose detection technology
- **OpenAI** - AI-powered coaching and recommendations
- **Firebase Team** - Backend infrastructure and authentication
- **ExerciseDB** - Comprehensive exercise database
- **React Community** - Amazing ecosystem and support

## 📞 Support

- **Documentation**: [Wiki](https://github.com/your-username/ai-fitness/wiki)
- **Issues**: [GitHub Issues](https://github.com/your-username/ai-fitness/issues)
- **Discussions**: [GitHub Discussions](https://github.com/your-username/ai-fitness/discussions)
- **Email**: support@ai-fitness.app

---

<div align="center">

**Built with ❤️ by the AI Fitness Team**

[⭐ Star this project](https://github.com/your-username/ai-fitness) | [🐛 Report Bug](https://github.com/your-username/ai-fitness/issues) | [✨ Request Feature](https://github.com/your-username/ai-fitness/issues)

</div>