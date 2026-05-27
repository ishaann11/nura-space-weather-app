# Nura Space Weather App

## Project Overview
A full-stack weather application with real-time messaging using WebSockets.

## Features
✅ User authentication (login with username/password)
✅ Real-time weather display (city selector, temperature, humidity, conditions)
✅ WebSocket real-time messaging (broadcast to all connected users)
✅ REST API endpoint to push messages to all users
✅ Beautiful, responsive UI

## Tech Stack
- **Frontend:** React, JavaScript, CSS3
- **Backend:** Node.js, Express, WebSockets
- **Weather API:** Open-Meteo (free, no authentication)

## Getting Started

### Prerequisites
- Node.js installed
- npm installed

### Installation

```bash
# Clone the repository
git clone https://github.com/YOUR-USERNAME/nura-space-weather-app.git
cd nura-space-weather-app

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### Running the App

**Terminal 1 - Start Backend:**
```bash
cd backend
PORT=5001 npm run dev
```

**Terminal 2 - Start Frontend:**
```bash
cd frontend
npm start
```

The app will open at `http://localhost:3000`

### Testing

1. **Login:** Use any username and password (e.g., test / test123)
2. **Weather:** Select a city to see current weather
3. **Messages:** Type and send messages to see real-time broadcasting

### Architecture

- **Backend (server.js):** 
  - Express server on port 5001
  - WebSocket server for real-time messaging
  - REST API endpoints:
    - POST /api/login
    - GET /api/weather/:city
    - POST /api/messages
    - GET /api/health

- **Frontend (App.js):**
  - React component with state management
  - WebSocket connection for real-time messaging
  - Beautiful UI with weather display and messaging

## Challenge Requirements Met
✅ Login screen with username/password authentication
✅ Home page with city selector
✅ Current weather display (using Open-Meteo API)
✅ Live messages with real-time popups (WebSockets)
✅ REST endpoint to push messages (POST /api/messages)

## Deployment Notes
Fully deployable to Heroku, AWS, or any Node.js hosting.