
import { useState } from "react";
import "./App.css";

function App() {
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId] = useState(() => crypto.randomUUID());

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hey! 👋 I'm your Breakfast Advisor. Tell me your health goals, ingredients, or calorie limit, and I'll help you find the perfect breakfast.",
    },
  ]);

  const suggestions = [
    "Suggest a breakfast under 400 calories",
    "High-protein vegetarian breakfast",
    "What can I make with oats and bananas?",
  ];

  const sendMessage = async (text = message) => {
    const userMessage = text.trim();

    if (!userMessage || isLoading) return;

    setMessages((prev) => [
      ...prev,
      { role: "user", content: userMessage },
    ]);

    setMessage("");
    setIsLoading(true);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: userMessage,
          session_id: sessionId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Something went wrong.");
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.response,
        },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Sorry, I couldn't connect to the server. ${error.message}`,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="app">
      <header className="header">
        <div className="brand">
          <div className="logo">🌿</div>
          <div>
            <h2>Breakfast Advisor</h2>
            <span>Your personal nutrition assistant</span>
          </div>
        </div>
        <div className="status">
          <span className="status-dot"></span>
          Online
        </div>
      </header>

      <main className="chat-container">
        <div className="welcome">
          <div className="welcome-icon">🥑</div>
          <h1>Good morning!</h1>
          <p>Let's make your breakfast healthier and better.</p>
        </div>

        <div className="messages">
          {messages.map((msg, index) => (
            <div
              key={index}
              className={`message-row ${msg.role}`}
            >
              {msg.role === "assistant" && (
                <div className="bot-avatar">🌿</div>
              )}
              <div className="message-bubble">
                {msg.content}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="message-row assistant">
              <div className="bot-avatar">🌿</div>
              <div className="message-bubble">
                Thinking... 🥗
              </div>
            </div>
          )}
        </div>

        {messages.length === 1 && (
          <div className="suggestions">
            <p>Try asking</p>
            {suggestions.map((item) => (
              <button
                key={item}
                onClick={() => sendMessage(item)}
                className="suggestion"
                disabled={isLoading}
              >
                {item}
                <span>↗</span>
              </button>
            ))}
          </div>
        )}

        <form
          className="input-area"
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
        >
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Ask anything about breakfast..."
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!message.trim() || isLoading}
          >
            ↑
          </button>
        </form>

        <p className="disclaimer">
          Your personal AI-powered breakfast companion.
        </p>
      </main>
    </div>
  );
}

export default App;
