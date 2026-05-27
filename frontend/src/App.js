import React, { useState, useEffect, useRef } from 'react';
import './App.css';

function App() {
  // ==================== STATE MANAGEMENT ====================
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [selectedCity, setSelectedCity] = useState('London');
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState('');
  const ws = useRef(null);

  // List of cities user can select
  const cities = ['London', 'New York', 'Tokyo', 'Sydney', 'Paris', 'Mumbai', 'Berlin', 'Dubai'];

  // ==================== LOGIN HANDLER ====================
  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');

    if (!username.trim() || !password.trim()) {
      setError('Please enter username and password');
      return;
    }

    try {
      const response = await fetch('http://localhost:5001/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });

      const data = await response.json();

      if (data.success) {
        setIsLoggedIn(true);
        setUsername(data.user);
        setPassword('');
        connectWebSocket();
      } else {
        setError(data.message || 'Login failed');
      }
    } catch (error) {
      console.error('Login error:', error);
      setError('❌ Cannot connect to backend. Make sure server is running on http://localhost:5001');
    }
  };

  // ==================== WEBSOCKET CONNECTION ====================
  const connectWebSocket = () => {
    try {
      ws.current = new WebSocket('ws://localhost:5001');

      ws.current.onopen = () => {
        console.log('✅ WebSocket connected');
      };

      ws.current.onmessage = (event) => {
        const message = JSON.parse(event.data);
        setMessages((prev) => [...prev, message]);
        // Auto-scroll to latest message
        setTimeout(() => {
          const messagesList = document.querySelector('.messages-list');
          if (messagesList) {
            messagesList.scrollTop = messagesList.scrollHeight;
          }
        }, 0);
      };

      ws.current.onerror = (error) => {
        console.error('❌ WebSocket error:', error);
        setError('WebSocket connection failed');
      };

      ws.current.onclose = () => {
        console.log('❌ WebSocket disconnected');
      };
    } catch (error) {
      console.error('WebSocket connection error:', error);
      setError('Failed to connect to WebSocket');
    }
  };

  // ==================== FETCH WEATHER ====================
  const fetchWeather = async (city) => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`http://localhost:5001/api/weather/${city}`);
      const data = await response.json();

      if (response.ok) {
        setWeather(data);
      } else {
        setError(data.error || 'Failed to fetch weather');
        setWeather(null);
      }
    } catch (error) {
      console.error('Weather fetch error:', error);
      setError('❌ Cannot fetch weather. Make sure backend is running.');
      setWeather(null);
    } finally {
      setLoading(false);
    }
  };

  // ==================== EFFECTS ====================
  // Fetch weather when city changes
  useEffect(() => {
    if (isLoggedIn && selectedCity) {
      fetchWeather(selectedCity);
    }
  }, [selectedCity, isLoggedIn]);

  // ==================== SEND MESSAGE ====================
  const handleSendMessage = (e) => {
    e.preventDefault();

    if (!messageInput.trim()) {
      return;
    }

    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(
        JSON.stringify({
          user: username,
          text: messageInput
        })
      );
      setMessageInput('');
    } else {
      setError('WebSocket not connected. Please refresh the page.');
    }
  };

  // ==================== LOGOUT ====================
  const handleLogout = () => {
    if (ws.current) {
      ws.current.close();
    }
    setIsLoggedIn(false);
    setUsername('');
    setPassword('');
    setMessages([]);
    setError('');
  };

  // ==================== LOGIN SCREEN ====================
  if (!isLoggedIn) {
    return (
      <div className="login-container">
        <div className="login-box">
          <h1>🌤️ Weather App</h1>
          <form onSubmit={handleLogin}>
            <input
              type="text"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoFocus
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {error && <p className="error-message">{error}</p>}
            <button type="submit">Login</button>
          </form>
          <p className="hint">💡 Try any username and password (e.g., test/test123)</p>
        </div>
      </div>
    );
  }

  // ==================== MAIN APP SCREEN ====================
  return (
    <div className="app-container">
      {/* HEADER */}
      <header className="header">
        <h1>🌤️ Weather App</h1>
        <div className="user-info">
          <span>👤 {username}</span>
          <button onClick={handleLogout} className="logout-btn">Logout</button>
        </div>
      </header>

      {/* ERROR DISPLAY */}
      {error && <div className="error-banner">{error}</div>}

      {/* MAIN CONTENT */}
      <div className="main-content">
        {/* WEATHER SECTION */}
        <div className="weather-section">
          <h2>🌍 Select a City</h2>
          <select value={selectedCity} onChange={(e) => setSelectedCity(e.target.value)}>
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>

          {loading && <p className="loading">Loading weather...</p>}

          {error && !loading && <p className="error-text">Failed to load weather</p>}

          {weather && !loading && (
            <div className="weather-info">
              <h3>{weather.city}</h3>
              <div className="temperature">{Math.round(weather.temperature)}°C</div>
              <div className="weather-details">
                <p>🌡️ {weather.condition}</p>
                <p>💧 Humidity: {weather.humidity}%</p>
              </div>
            </div>
          )}
        </div>

        {/* MESSAGES SECTION */}
        <div className="messages-section">
          <h2>💬 Live Messages</h2>
          <div className="messages-list">
            {messages.length === 0 ? (
              <p className="no-messages">No messages yet. Start typing!</p>
            ) : (
              messages.map((msg, index) => (
                <div key={index} className={`message ${msg.user === username ? 'own' : ''}`}>
                  <div className="message-header">
                    <strong>{msg.user}</strong>
                    <span className="timestamp">
                      {new Date(msg.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="message-text">{msg.text}</p>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleSendMessage} className="message-form">
            <input
              type="text"
              placeholder="Type a message..."
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
            />
            <button type="submit" disabled={!messageInput.trim()}>Send</button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default App;