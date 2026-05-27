// ============================================
// IMPORTS & SETUP
// ============================================

// Express: Web framework for creating REST API
const express = require('express');

// CORS: Allows frontend (port 3000) to talk to backend (port 5001)
// Without this, browser blocks cross-origin requests
const cors = require('cors');

// Axios: Makes HTTP requests to external APIs (like weather API)
const axios = require('axios');

// WebSocket: Real-time two-way communication
const WebSocket = require('ws');

// HTTP module: Needed to attach WebSocket server to Express server
const http = require('http');

// Dotenv: Loads environment variables from .env file
// Keeps sensitive data safe (API keys, ports, etc.)
require('dotenv').config();

// ============================================
// CREATE SERVERS
// ============================================

// Create Express app instance
const app = express();

// Create HTTP server (needed for WebSocket)
// WebSocket works by upgrading HTTP connection
const server = http.createServer(app);

// Create WebSocket server on top of HTTP server
// This handles real-time messaging
const wss = new WebSocket.Server({ server });

// ============================================
// MIDDLEWARE (Process requests before routes)
// ============================================

// Enable CORS: Allow requests from frontend
// Without this, browser blocks requests from http://localhost:3000
app.use(cors());

// Parse incoming JSON: Convert JSON strings to JavaScript objects
// This lets us access req.body in POST requests
app.use(express.json());

// ============================================
// ENVIRONMENT VARIABLES
// ============================================

// Get PORT from .env
const PORT = process.env.PORT || 5001;

// Store active WebSocket connections
// When new user connects, add them to this Set
// When user sends message, broadcast to all in this Set
const clients = new Set();

// ============================================
// WEBSOCKET HANDLER
// This handles real-time messaging between users
// Challenge Requirement: "Use WebSockets to deliver messages"
// ============================================

// When someone connects to WebSocket
wss.on('connection', (ws) => {
  console.log('Client connected to WebSocket');
  
  // Add this client to our Set of connected clients
  clients.add(ws);

  // When client sends a message
  ws.on('message', (data) => {
    try {
      // Parse the JSON message from client
      const message = JSON.parse(data);
      console.log('Message received via WebSocket:', message);
      
      // Broadcast this message to ALL connected clients
      // This is how multiple users see each other's messages in real-time
      clients.forEach((client) => {
        // Check if client connection is still open
        if (client.readyState === WebSocket.OPEN) {
          // Send the message to this client
          client.send(JSON.stringify({
            type: 'message',
            user: message.user,
            text: message.text,
            timestamp: new Date().toISOString(),
            source: 'WebSocket'
          }));
        }
      });
    } catch (error) {
      console.error('❌ WebSocket message error:', error);
    }
  });

  // When client disconnects
  ws.on('close', () => {
    console.log('❌ Client disconnected');
    // Remove this client from our Set
    clients.delete(ws);
  });

  // If error occurs on WebSocket
  ws.on('error', (error) => {
    console.error('❌ WebSocket error:', error);
  });
});

// ============================================
// REST API ENDPOINTS
// ============================================

// ENDPOINT 1: LOGIN
// POST request to authenticate user
// Challenge requirement: "Implement a login screen where users can authenticate using a username and password"
app.post('/api/login', (req, res) => {
  try {
    // Get username and password from request body
    const { username, password } = req.body;

    // Simple validation: both fields must be provided
    // In production, you'd check against a database and hash passwords
    if (username && password && username.length > 0 && password.length > 0) {
      // Authentication successful
      console.log(`✅ Login successful: ${username}`);
      res.json({
        success: true,
        user: username,
        token: 'dummy-token-' + Date.now()  // 
      });
    } else {
      // Authentication failed
      console.log('❌ Login failed: Missing credentials');
      res.status(401).json({
        success: false,
        message: 'Username and password required'
      });
    }
  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({
      success: false,
      error: 'Login failed'
    });
  }
});

// ENDPOINT 2: WEATHER
// GET request to fetch weather for a city
// Challenge requirement: "display the current weather for that location (using any free weather API)"
app.get('/api/weather/:city', async (req, res) => {
  try {
    // Get city name from URL parameter
    // Example: /api/weather/London → city = "London"
    const city = req.params.city.trim();

    // Validate city name
    if (!city) {
      return res.status(400).json({ error: 'City name required' });
    }

    console.log(`🌍 Fetching weather for: ${city}`);

    // STEP 1: Get city coordinates (latitude, longitude)
    // We need coordinates to get weather data
    // Open-Meteo Geocoding API
    const geoResponse = await axios.get(
      `https://geocoding-api.open-meteo.com/v1/search?name=${city}&count=1&language=en&format=json`
    );

    // Check if city was found
    if (!geoResponse.data.results || geoResponse.data.results.length === 0) {
      return res.status(404).json({ 
        error: `City "${city}" not found. Try: London, New York, Tokyo, Sydney, Paris, Mumbai, Berlin, Dubai` 
      });
    }

    // Extract city data (latitude, longitude, name, country)
    const { latitude, longitude, name, country } = geoResponse.data.results[0];

    // STEP 2: Get weather data using coordinates
    // Open-Meteo Weather API: Gives current temperature, humidity, conditions
    // No authentication needed - completely free
    const weatherResponse = await axios.get(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,weather_code&timezone=auto`
    );

    // Extract weather data from response
    const weatherData = weatherResponse.data.current;

    // Convert weather code to human-readable text
    // Weather codes: 0=clear, 1=cloudy, 61=rain, 71=snow, etc.
    
    const weatherDescriptions = {
      0: 'Clear sky',
      1: 'Partly cloudy',
      2: 'Cloudy',
      3: 'Overcast',
      45: 'Foggy',
      48: 'Foggy',
      51: 'Light drizzle',
      61: 'Rain',
      71: 'Snow',
      80: 'Rain showers',
      95: 'Thunderstorm'
    };

    // Send weather data back to frontend
    console.log(`✅ Weather fetched for ${name}: ${weatherData.temperature_2m}°C`);
    res.json({
      city: `${name}, ${country}`,
      temperature: weatherData.temperature_2m,
      humidity: weatherData.relative_humidity_2m,
      condition: weatherDescriptions[weatherData.weather_code] || 'Unknown',
      latitude,
      longitude,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Weather API error:', error.message);
    res.status(500).json({ 
      error: 'Failed to fetch weather data. Please try another city.' 
    });
  }
});

// ENDPOINT 3: PUSH MESSAGE (REST API)
// POST request to push messages into the system
// Challenge requirement: "Provide a mechanism to push messages into the system (e.g., an endpoint that accepts a message and a target city)"
// This allows external applications, bots, or microservices to send messages to all connected WebSocket clients
app.post('/api/messages', (req, res) => {
  try {
    // Get message data from request body
    // Required: message, user
    
    const { message, user, city } = req.body;

    // Validate required fields
    if (!message || !user) {
      return res.status(400).json({
        success: false,
        error: 'Message and user are required'
      });
    }

    console.log(`📤 Message received via REST API - User: ${user}, City: ${city || 'general'}, Message: "${message}"`);

    // Create message object that will be broadcast to all clients
    const messageData = {
      type: 'message',
      user: user,
      text: message,
      city: city || 'general',
      timestamp: new Date().toISOString(),
      source: 'REST API'  // Mark as coming from REST API endpoint
    };

    // Broadcast to all connected WebSocket clients
    // This ensures real-time delivery to all users
    let broadcastCount = 0;
    clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(messageData));
        broadcastCount++;
      }
    });

    console.log(`📢 Message broadcast to ${broadcastCount} connected clients`);

    // Return success response with broadcast count
    res.json({
      success: true,
      message: `Message pushed to ${broadcastCount} connected client(s)`,
      data: messageData,
      broadcastCount: broadcastCount
    });

  } catch (error) {
    console.error('❌ Message push error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to push message'
    });
  }
});

// ENDPOINT 4: HEALTH CHECK
// GET request to verify server is running
// Useful for monitoring and load balancers
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'Server is running',
    timestamp: new Date().toISOString(),
    port: PORT,
    clients: clients.size
  });
});

// ============================================
// ROOT ENDPOINT
// Shows API documentation
// ============================================
app.get('/', (req, res) => {
  res.json({
    name: 'Nura Space Weather App API',
    version: '1.0.0',
    endpoints: {
      login: {
        method: 'POST',
        path: '/api/login',
        description: 'User authentication',
        body: { username: 'string', password: 'string' }
      },
      weather: {
        method: 'GET',
        path: '/api/weather/:city',
        description: 'Get current weather for a city',
        example: '/api/weather/London'
      },
      messages: {
        method: 'POST',
        path: '/api/messages',
        description: 'Push message to all connected WebSocket clients',
        body: { message: 'string', user: 'string', city: 'string (optional)' }
      },
      health: {
        method: 'GET',
        path: '/api/health',
        description: 'Server health check'
      },
      websocket: {
        method: 'WebSocket',
        url: 'ws://localhost:5001',
        description: 'Real-time messaging between connected clients'
      }
    }
  });
});

// ============================================
// START SERVER
// ============================================

// Start both HTTP and WebSocket server
server.listen(PORT, () => {
  console.log('\n========================================');
  console.log(`✅ Server running on http://localhost:${PORT}`);
  console.log(`📡 WebSocket running on ws://localhost:${PORT}`);
  console.log('========================================');
  console.log('\n📚 API Documentation:');
  console.log(`   http://localhost:${PORT}/`);
  console.log('\n🧪 Test Endpoints:');
  console.log(`   Login: POST http://localhost:${PORT}/api/login`);
  console.log(`   Weather: GET http://localhost:${PORT}/api/weather/London`);
  console.log(`   Messages: POST http://localhost:${PORT}/api/messages`);
  console.log(`   Health: GET http://localhost:${PORT}/api/health`);
  console.log('========================================\n');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('\n📌 SIGTERM received, shutting down gracefully...');
  server.close(() => {
    console.log('✅ Server closed');
    process.exit(0);
  });
});