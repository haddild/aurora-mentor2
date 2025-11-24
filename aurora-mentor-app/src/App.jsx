import React, { useState, useEffect } from "react";

const MODES = [
  { id: "chat", label: "Chat" },
  { id: "study", label: "Study" },
  { id: "learn", label: "Learn" },
  { id: "motivation", label: "Motivation" },
  { id: "notes", label: "Notes" },
];

const initialMessages = [
  {
    id: 1,
    role: "assistant",
    text: "Assalamu alaikum — I’m Aurora, your calm mentor and low-key servant. I’ve got you for studies, money, psychology, and tiny daily dramas. What do you want to work on first?",
    mode: "chat",
  },
];

function App() {
  const [mode, setMode] = useState("chat");
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [notes, setNotes] = useState("");
  const [lastSavedAt, setLastSavedAt] = useState(null);

  // Load notes from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("aurora-notes");
    if (saved) {
      setNotes(saved);
    }
  }, []);

  // Save notes to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem("aurora-notes", notes);
    if (notes) {
      setLastSavedAt(new Date());
    }
  }, [notes]);

  const handleSend = async (presetText) => {
    const content = (presetText ?? input).trim();
    if (!content || isLoading) return;

    const userMessage = {
      id: Date.now(),
      role: "user",
      text: content,
      mode,
    };

    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          mode,
          messages: nextMessages.map((m) => ({
            role: m.role,
            content: m.text,
          })),
        }),
      });

      if (!res.ok) {
        throw new Error("Aurora is thinking too hard. Try again in a moment.");
      }

      const data = await res.json();
      const assistantText = data.text ?? data.message ?? "I’m here.";

      const assistantMessage = {
        id: Date.now() + 1,
        role: "assistant",
        text: assistantText,
        mode,
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      console.error(err);
      const errorMessage = {
        id: Date.now() + 2,
        role: "assistant",
        text:
          err.message ||
          "Something went wrong talking to my brain (the AI). Let’s try again.",
        mode,
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickMotivation = () => {
    setMode("motivation");
    handleSend(
      "I need a short, powerful motivational boost specifically for a first-year Pakistani student. One paragraph, then 3 tiny action steps."
    );
  };

  const handleQuickStudy = () => {
    setMode("study");
    handleSend(
      "Help me study something step-by-step. Break it into sections, explain simply, then give 3-5 practice questions."
    );
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const modeDescription = {
    chat: "Normal conversation. Ask anything — life, ideas, random thoughts.",
    study:
      "Deep focus. Aurora explains concepts with structure, examples, and practice.",
    learn:
      "Short lessons about psychology, money, and the world. Think mini-lectures.",
    motivation:
      "Gentle hype. Encouragement, reframing, and realistic reminders.",
    notes:
      "Your private space. Aurora doesn’t read these; they stay in this browser.",
  };

  return (
    <div className="aurora-root">
      <div className="aurora-background" />

      <div className="aurora-shell">
        <header className="aurora-header">
          <div>
            <h1 className="aurora-title">Aurora</h1>
            <p className="aurora-subtitle">
              Personal Mentor &nbsp;·&nbsp; Calm, caring, slightly sarcastic.
            </p>
          </div>
          <div className="aurora-badge">PWA · Installable</div>
        </header>

        <main className="aurora-main">
          <nav className="aurora-nav">
            {MODES.map((m) => (
              <button
                key={m.id}
                className={
                  "aurora-nav-item" + (mode === m.id ? " aurora-nav-item-active" : "")
                }
                onClick={() => setMode(m.id)}
              >
                {m.label}
              </button>
            ))}
          </nav>

          <section className="aurora-content">
            <div className="aurora-mode-header">
              <div>
                <h2 className="aurora-mode-title">
                  {MODES.find((m) => m.id === mode)?.label}
                </h2>
                <p className="aurora-mode-description">
                  {modeDescription[mode]}
                </p>
              </div>

              {mode === "motivation" && (
                <button
                  className="aurora-pill-button"
                  type="button"
                  onClick={handleQuickMotivation}
                >
                  Need a boost
                </button>
              )}
              {mode === "study" && (
                <button
                  className="aurora-pill-button"
                  type="button"
                  onClick={handleQuickStudy}
                >
                  Study flow
                </button>
              )}
            </div>

            {mode === "notes" ? (
              <div className="aurora-notes-wrapper">
                <textarea
                  className="aurora-notes-textarea"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Brain dump. Plans. Feelings. No judgment here."
                />
                <div className="aurora-notes-footer">
                  <span>Saved locally in this browser.</span>
                  {lastSavedAt && (
                    <span>
                      Last saved:{" "}
                      {lastSavedAt.toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <>
                <div className="aurora-chat-window">
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={
                        "aurora-message " +
                        (m.role === "assistant"
                          ? "aurora-message-assistant"
                          : "aurora-message-user")
                      }
                    >
                      <div className="aurora-message-meta">
                        <span className="aurora-message-role">
                          {m.role === "assistant" ? "Aurora" : "You"}
                        </span>
                        {m.mode && (
                          <span className="aurora-message-mode">
                            {m.mode.toUpperCase()}
                          </span>
                        )}
                      </div>
                      <p className="aurora-message-text">{m.text}</p>
                    </div>
                  ))}
                  {isLoading && (
                    <div className="aurora-message aurora-message-assistant">
                      <div className="aurora-message-meta">
                        <span className="aurora-message-role">Aurora</span>
                        <span className="aurora-message-mode">...</span>
                      </div>
                      <p className="aurora-message-text">
                        Thinking for you — give me a second.
                      </p>
                    </div>
                  )}
                </div>

                <form
                  className="aurora-input-bar"
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSend();
                  }}
                >
                  <textarea
                    className="aurora-input"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={
                      mode === "study"
                        ? "Paste a concept, topic, or problem to study..."
                        : mode === "learn"
                        ? "Ask about psychology, money, or how the world works..."
                        : mode === "motivation"
                        ? "Tell Aurora what you’re struggling with today..."
                        : "Talk to Aurora about anything."
                    }
                    rows={2}
                  />
                  <button
                    className="aurora-send-button"
                    type="submit"
                    disabled={isLoading || !input.trim()}
                  >
                    {isLoading ? "Sending..." : "Send"}
                  </button>
                </form>
              </>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}

export default App;
