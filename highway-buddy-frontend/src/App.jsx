import { useState } from "react";
import "./App.css";

export default function App() {
  const [showPopup, setShowPopup] = useState(false);
  const [pincode, setPincode] = useState("");
  const [mechanicResult, setMechanicResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [chatMessages, setChatMessages] = useState([
    {
      role: "assistant",
      content: "Hello! I'm your AI mechanic assistant. I can help you diagnose vehicle problems, answer questions about car maintenance, and provide troubleshooting tips. What seems to be the issue with your vehicle?",
    },
  ]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [apiKey, setApiKey] = useState(() => {
    // Try to get from localStorage first, then env
    return localStorage.getItem("gemini_api_key") || import.meta.env.VITE_GEMINI_API_KEY || "";
  });
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);

  const handleSOSClick = () => setShowPopup(true);

  const handleSendSOS = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const { latitude, longitude } = pos.coords;
        alert(`🚨 SOS message sent!\nLocation: ${latitude}, ${longitude}`);
        setShowPopup(false);
      });
    } else {
      alert("Geolocation not supported by this browser.");
    }
  };

  const handleApiKeySave = () => {
    if (apiKey.trim()) {
      localStorage.setItem("gemini_api_key", apiKey.trim());
      setShowApiKeyInput(false);
      setChatMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "API key saved! You can now ask me questions about your vehicle.",
        },
      ]);
    }
  };

  const handleChatSend = async () => {
    if (!chatInput.trim() || chatLoading) return;

    // Check if API key is available
    const currentApiKey = apiKey || localStorage.getItem("gemini_api_key") || import.meta.env.VITE_GEMINI_API_KEY;
    if (!currentApiKey) {
      setShowApiKeyInput(true);
      setChatMessages((prev) => [
        ...prev,
        { role: "user", content: chatInput.trim() },
        {
          role: "assistant",
          content: "Please enter your Google Gemini API key to use the chat feature. You can get your API key from https://makersuite.google.com/app/apikey",
        },
      ]);
      setChatInput("");
      return;
    }

    const userMessage = chatInput.trim();
    setChatInput("");
    setChatMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setChatLoading(true);

    try {
      const prompt = `You are a helpful AI mechanic assistant. The user is asking about vehicle problems. Provide clear, practical advice about car maintenance, troubleshooting, and repairs. Be concise and helpful. User question: ${userMessage}`;

      // Updated model list with currently available Gemini models
      // Prioritized by reliability and availability
      const modelCandidates = [
        "gemini-1.5-flash",        // Most reliable and widely available
        "gemini-1.5-pro",          // High capability model
        "gemini-2.0-flash-exp",    // Latest experimental
        "gemini-1.5-flash-latest", // Latest flash version
        "gemini-1.5-pro-latest",   // Latest pro version
      ];

      // Try v1beta first (more stable), then v1
      const apiBases = [
        "https://generativelanguage.googleapis.com/v1beta",
        "https://generativelanguage.googleapis.com/v1"
      ];

      let responseText = null;
      let lastError = null;
      let triedModels = [];

      // Try each API version and model combination
      for (const base of apiBases) {
        for (const modelName of modelCandidates) {
          // Use header-based API key (recommended method)
          const url = `${base}/models/${modelName}:generateContent`;
          triedModels.push(`${base}/${modelName}`);
          
          const body = {
            contents: [
              {
                role: "user",
                parts: [{ text: prompt }],
              },
            ],
          };

          try {
            const res = await fetch(url, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": currentApiKey,
              },
              body: JSON.stringify(body),
            });

            let responseData;
            try {
              responseData = await res.json();
            } catch (e) {
              responseData = { error: { message: res.statusText } };
            }

            if (!res.ok) {
              const errorMessage = responseData?.error?.message || responseData?.error?.message || res.statusText;
              const fullError = `${res.status}: ${errorMessage}`;
              lastError = new Error(fullError);
              
              console.error(`API Error for ${modelName}:`, {
                status: res.status,
                statusText: res.statusText,
                error: responseData?.error,
                url: url
              });
              
              // If it's a 404 or 400 (model not found/invalid), try next model
              if (res.status === 404 || (res.status === 400 && (errorMessage.includes("not found") || errorMessage.includes("not supported")))) {
                console.log(`Model ${modelName} not available (${res.status}), trying next...`);
                continue; // Try next model
              }

              // For authentication errors, don't try other models
              if (res.status === 401 || res.status === 403 || errorMessage.includes("API key") || errorMessage.includes("permission")) {
                throw new Error(`Authentication failed: ${errorMessage}. Please check your API key.`);
              }

              // For quota errors, don't try other models
              if (res.status === 429 || errorMessage.includes("quota") || errorMessage.includes("rate limit")) {
                throw new Error(`Quota exceeded: ${errorMessage}. Please check your API usage limits.`);
              }

              // For other errors, try next model but log it
              console.warn(`Unexpected error for ${modelName}:`, fullError);
              continue;
            }

            // Success - extract text from response
            const candidates = responseData?.candidates;
            if (candidates && candidates.length > 0) {
              const text =
                candidates[0]?.content?.parts
                  ?.map((part) => part.text || "")
                  .join("")
                  .trim() || null;

              if (text) {
                responseText = text;
                console.log(`Successfully used model: ${modelName} on ${base}`);
                break; // Exit inner loop
              }
            }

            lastError = new Error("Empty response from the model.");
          } catch (fetchError) {
            console.error(`Fetch error for ${modelName}:`, fetchError);
            
            // Network errors - try next model
            if (fetchError.name === "TypeError" || fetchError.message.includes("Failed to fetch") || fetchError.message.includes("NetworkError")) {
              lastError = new Error(`Network error: ${fetchError.message}`);
              continue; // Try next model
            }
            
            // Critical errors (API key, quota, auth) - don't try other models
            if (fetchError.message.includes("API key") || fetchError.message.includes("quota") || fetchError.message.includes("Authentication")) {
              throw fetchError;
            }
            
            // Other errors - try next model
            lastError = fetchError;
            continue;
          }
        }

        // If we got a response, exit outer loop too
        if (responseText) {
          break;
        }
      }

      if (!responseText) {
        const errorMsg = lastError 
          ? `All models failed. Last error: ${lastError.message}. Tried: ${triedModels.join(", ")}`
          : "Unable to generate a response. Please check your API key and try again.";
        throw new Error(errorMsg);
      }

      setChatMessages((prev) => [...prev, { role: "assistant", content: responseText }]);
    } catch (err) {
      let errorMessage = "Sorry, I encountered an error. ";
      if (err.message?.includes("API_KEY")) {
        errorMessage += "The API key appears to be invalid. Please check and update your API key.";
        setShowApiKeyInput(true);
      } else if (err.message?.includes("quota") || err.message?.includes("limit")) {
        errorMessage += "API quota exceeded. Please check your Google Cloud billing or try again later.";
      } else if (err.message) {
        errorMessage += `Error: ${err.message}`;
      } else {
        errorMessage += "Please make sure your Gemini API key is set correctly.";
      }

      setChatMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: errorMessage,
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleFindMechanic = async () => {
    if (pincode.length !== 6) {
      setError("Please enter a valid 6-digit pincode.");
      return;
    }
    setLoading(true);
    setMechanicResult(null);
    setError("");
    try {
      const res = await fetch(`/api/predict?pincode=${pincode}`);
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.detail || "Failed to fetch prediction");
      }
      const data = await res.json();
      setMechanicResult(data);
    } catch (e) {
      setError(e.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app dark">
      <nav className="navbar glass">
        <div className="nav-inner">
          <div className="brand">
            <div className="brand-icon">🚗</div>
            <span className="brand-text">Highway Buddy</span>
          </div>
        <ul className="nav-links">
          <li><a href="#features">Features</a></li>
          <li><a href="#mechanics">Mechanics</a></li>
          <li><a href="#restaurants">Restaurants</a></li>
          <li><a href="#about">About</a></li>
          <li><a href="#contact">Contact</a></li>
          <li>
              <button className="sos-button" onClick={handleSOSClick}>
                <span role="img" aria-label="SOS">🚨</span>
                <span>SOS</span>
              </button>
          </li>
        </ul>
        </div>
      </nav>

      <section className="hero dark-hero">
        <div className="hero-overlay"></div>
        <div className="hero-inner">
          <span className="hero-badge">Your Ultimate Highway Companion</span>
          <h1 className="hero-title">
            Travel Safe,
            <br />
            <span className="hero-highlight">Stay Connected</span>
          </h1>
          <p className="hero-subtitle">
            Find mechanics, restaurants, and emergency help — all in one place. Your journey, our priority.
          </p>
          <div className="hero-actions">
            <button className="btn btn-primary">Get Started</button>
            <button className="btn btn-secondary">Learn More</button>
          </div>
        </div>
      </section>

      {showPopup && (
        <div className="popup-overlay">
          <div className="popup-card dark-card">
            <div className="popup-icon">🚨</div>
            <h3 className="popup-title">Send SOS Alert</h3>
            <p className="popup-text">
              Allow location access to send your current position for emergency help.
            </p>
            <div className="popup-actions">
              <button className="btn btn-danger" onClick={handleSendSOS}>
                Send SOS
              </button>
              <button className="btn btn-muted" onClick={() => setShowPopup(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <section className="section section-features dark-section" id="features">
        <div className="section-header">
          <h2>Powerful Features</h2>
          <p>Everything you need for a safe and comfortable highway journey.</p>
            </div>
        <div className="card-grid">
          <div className="feature-card dark-card purple-border">
            <div className="feature-icon purple">🧰</div>
            <h3>Mechanics Locator</h3>
            <p>
              Find nearby mechanics instantly when you face vehicle trouble. Quick, reliable, and always available.
            </p>
            </div>
          <div className="feature-card dark-card pink-border">
            <div className="feature-icon pink">🍴</div>
            <h3>Restaurant Finder</h3>
            <p>
              Discover the best restaurants on your route for a relaxing break. Great food, every mile.
            </p>
            </div>
          <div className="feature-card dark-card purple-border">
            <div className="feature-icon purple">📍</div>
            <h3>Live Tracking</h3>
            <p>
              Track your journey and receive alerts for safe and smooth travel. Stay informed, stay safe.
            </p>
          </div>
        </div>
      </section>

      <section className="section section-mechanics dark-section" id="mechanics">
        <div className="section-header">
          <h2>Find Mechanics Near You</h2>
          <p>Get access to reliable mechanics along your route to resume your journey safely.</p>
        </div>
        <div className="finder">
          <input
            className="finder-input dark-input"
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="Enter 6-digit pincode"
            value={pincode}
            onChange={(e) => {
              setPincode(e.target.value.replace(/\D/g, "").slice(0, 6));
              setError("");
            }}
          />
          <button
            className="btn btn-primary"
            disabled={loading}
            onClick={handleFindMechanic}
          >
            {loading ? "Finding..." : "Find a Mechanic"}
          </button>
        </div>
        {error && <div className="finder-error">{error}</div>}
        {mechanicResult && (
          <div className="finder-result dark-card">
            <div className="finder-result-title">Nearest Mechanic</div>
            <div className="finder-result-text">
              {mechanicResult.message}
            </div>
            <div className="finder-meta">
              <span>Pincode: {mechanicResult.pincode}</span>
              <span>•</span>
              <span>Distance: {mechanicResult.distance} km</span>
              <span>•</span>
              <span>{mechanicResult.cached ? "From memory" : "Fresh prediction"}</span>
            </div>
          </div>
        )}

        <div className="ai-chat-container">
          <div className="ai-chat-header">
            <div className="ai-chat-icon">🤖</div>
            <div>
              <h3 className="ai-chat-title">Talk to AI Mechanic</h3>
              <p className="ai-chat-subtitle">Meanwhile, ask AI to figure out what's the problem</p>
            </div>
            {!apiKey && !localStorage.getItem("gemini_api_key") && !import.meta.env.VITE_GEMINI_API_KEY && (
              <button
                className="ai-chat-api-key-btn"
                onClick={() => setShowApiKeyInput(!showApiKeyInput)}
              >
                {showApiKeyInput ? "Hide" : "Set API Key"}
              </button>
            )}
          </div>
          {showApiKeyInput && (
            <div className="ai-chat-api-key-section">
              <p className="ai-chat-api-key-label">
                Enter your Google Gemini API Key
                <a
                  href="https://makersuite.google.com/app/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ai-chat-api-key-link"
                >
                  (Get it here)
                </a>
              </p>
              <div className="ai-chat-api-key-input-container">
                <input
                  type="password"
                  className="ai-chat-api-key-input"
                  placeholder="Enter your API key..."
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === "Enter") {
                      handleApiKeySave();
                    }
                  }}
                />
                <button
                  className="ai-chat-api-key-save-btn"
                  onClick={handleApiKeySave}
                  disabled={!apiKey.trim()}
                >
                  Save
                </button>
              </div>
            </div>
          )}
          <div className="ai-chat-messages">
            {chatMessages.map((msg, idx) => (
              <div key={idx} className={`ai-chat-message ${msg.role === "user" ? "user-message" : "assistant-message"}`}>
                <div className="ai-chat-message-content">{msg.content}</div>
              </div>
            ))}
            {chatLoading && (
              <div className="ai-chat-message assistant-message">
                <div className="ai-chat-message-content">
                  <span className="typing-indicator">Thinking...</span>
                </div>
              </div>
            )}
          </div>
          <div className="ai-chat-input-container">
            <input
              type="text"
              className="ai-chat-input"
              placeholder="Ask about your vehicle problem..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleChatSend();
                }
              }}
              disabled={chatLoading}
            />
            <button
              className="ai-chat-send-btn"
              onClick={handleChatSend}
              disabled={chatLoading || !chatInput.trim()}
            >
              {chatLoading ? "..." : "Send"}
            </button>
          </div>
        </div>

        <div className="card-grid">
          <div className="info-card glass-card purple-border">
            <div>
              <h4>AutoFix Garage</h4>
              <p className="info-distance purple-text">2.5 km away</p>
            </div>
            <div className="info-meta">
              <span>⭐ 4.8</span>
              <span>•</span>
              <span className="green-text">Open now</span>
            </div>
          </div>
          <div className="info-card glass-card purple-border">
            <div>
              <h4>Rapid Repair</h4>
              <p className="info-distance purple-text">3 km away</p>
            </div>
            <div className="info-meta">
              <span>⭐ 4.6</span>
              <span>•</span>
              <span className="green-text">Open now</span>
            </div>
          </div>
          <div className="info-card glass-card purple-border">
            <div>
              <h4>Quick Mechanics</h4>
              <p className="info-distance purple-text">4 km away</p>
            </div>
            <div className="info-meta">
              <span>⭐ 4.7</span>
              <span>•</span>
              <span className="green-text">Open now</span>
            </div>
          </div>
        </div>
        <div className="section-cta">
          <button className="btn btn-outline dark-outline">View More Mechanics</button>
        </div>
      </section>

      <section className="section section-restaurants dark-section" id="restaurants">
        <div className="section-header">
          <h2>Nearby Restaurants</h2>
          <p>Find the best places to eat along your route without missing your journey.</p>
        </div>
        <div className="card-grid">
          <div className="info-card glass-card pink-border">
            <div>
              <h4>Highway Diner</h4>
              <p className="info-distance pink-text">1.5 km away</p>
            </div>
            <div className="info-meta">
              <span>⭐ 4.9</span>
              <span>•</span>
              <span>American</span>
            </div>
          </div>
          <div className="info-card glass-card pink-border">
            <div>
              <h4>Roadside Cafe</h4>
              <p className="info-distance pink-text">2 km away</p>
            </div>
            <div className="info-meta">
              <span>⭐ 4.7</span>
              <span>•</span>
              <span>Cafe</span>
            </div>
          </div>
          <div className="info-card glass-card pink-border">
            <div>
              <h4>Fuel Stop Eats</h4>
              <p className="info-distance pink-text">3 km away</p>
            </div>
            <div className="info-meta">
              <span>⭐ 4.8</span>
              <span>•</span>
              <span>Fast Food</span>
            </div>
          </div>
        </div>
        <div className="section-cta">
          <button className="btn btn-outline pink-outline">View More Restaurants</button>
        </div>
      </section>

      <section className="section section-about dark-section" id="about">
        <div className="section-header narrow">
          <h2>About Highway Buddy</h2>
          <div className="about-card dark-card">
            <p>
              At <span className="text-highlight">Highway Buddy</span>, we make highway travel safe, smooth, and stress-free.
              From finding trusted mechanics to locating the best eateries, our platform ensures you're never stranded.
              Whether it's a flat tire, a hungry stomach, or an emergency — we've got your back on every journey.
          </p>
          <p>
              Highway Buddy combines technology and safety to build a reliable ecosystem for every traveler. Wherever the road
              takes you, we're right there with you.
          </p>
          </div>
        </div>
      </section>

      <section className="section section-contact contact-gradient" id="contact">
        <div className="section-header narrow">
          <h2>Get In Touch</h2>
          <p>Have questions? We're here to help 24/7.</p>
          <div className="contact-links">
            <a href="mailto:support@highwaybuddy.com">📧 support@highwaybuddy.com</a>
            <a href="tel:+919876543210">📱 +91 98765 43210</a>
          </div>
        </div>
      </section>

      <footer className="footer dark-footer">
        <p>© 2024 Highway Buddy. All rights reserved. Made with ❤️ for travelers.</p>
      </footer>
    </div>
  );
}
