"use client";

// ──────────────────────────────────────────────
// Benedicta AI Chat Assistant — Client Component
// Lazy-loaded on demand from ConciergeDock.
// ──────────────────────────────────────────────

import { useState, useRef, useEffect } from "react";
import { X, Send, RotateCcw, Sparkles } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Button } from "@/components/ui/button";

interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

const STORAGE_KEY = "school-chat-history";

const WELCOME_MESSAGE = (): Message => ({
  role: "assistant",
  content:
    "Hello! I'm **Benedicta**, The Benedictine Academy's AI assistant. Ask me about admissions, school fees, checking results, subjects, or campus hours.",
  timestamp: new Date().toISOString(),
});

const SUGGESTED_QUESTIONS = [
  "How do I apply for admission?",
  "What are the school fees?",
  "How do I check my result?",
  "What subjects do you offer?",
];

interface ChatAssistantProps {
  open?: boolean;
  onClose?: () => void;
}

export default function ChatAssistant({
  open = true,
  onClose,
}: ChatAssistantProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed);
          setHydrated(true);
          return;
        }
      }
    } catch {
      // Ignore corrupt localStorage entries
    }
    setMessages([WELCOME_MESSAGE()]);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {
      // Ignore quota errors
    }
  }, [messages, hydrated]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleReset = () => {
    const fresh = [WELCOME_MESSAGE()];
    setMessages(fresh);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const handleSend = async (customMessage?: string) => {
    const messageText = (customMessage ?? input).trim();
    if (!messageText || loading) return;

    const userMessage: Message = {
      role: "user",
      content: messageText,
      timestamp: new Date().toISOString(),
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: updatedMessages }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            data.reply ||
            "Sorry, I couldn't answer that. Please contact the school office directly.",
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "Network error. Please check your connection and try again.",
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (dateString: string) =>
    new Date(dateString).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-label="Benedicta AI School Assistant"
      className="fixed inset-x-0 bottom-0 z-50 flex h-[82dvh] flex-col overflow-hidden rounded-t-2xl border border-border bg-card shadow-premium sm:inset-x-auto sm:bottom-20 sm:right-6 sm:h-[min(600px,calc(100dvh-7rem))] sm:w-96 sm:rounded-2xl"
    >
      {/* Header */}
      <div className="flex items-center justify-between bg-hero px-4 py-3.5 text-hero-foreground">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-full bg-brand-gold text-xs font-bold text-brand-gold-foreground shadow-xs">
            <Sparkles className="size-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold leading-tight">Ask Benedicta</p>
            <p className="text-[11px] text-hero-foreground/75">
              School AI Concierge · Online
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleReset}
            title="Start new conversation"
            aria-label="Start new conversation"
            className="size-8 text-hero-foreground/80 hover:bg-white/10 hover:text-hero-foreground"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
          </Button>
          {onClose && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label="Close assistant"
              className="size-8 text-hero-foreground/80 hover:bg-white/10 hover:text-hero-foreground"
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-3.5 overflow-y-auto bg-muted/60 p-4">
        {messages.map((msg, index) => (
          <div
            key={`${msg.timestamp}-${index}`}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[86%] rounded-2xl px-4 py-3 text-sm shadow-xs ${
                msg.role === "user"
                  ? "rounded-br-sm bg-primary text-primary-foreground"
                  : "rounded-bl-sm border border-border bg-card text-card-foreground"
              }`}
            >
              <div className="prose prose-sm max-w-none dark:prose-invert prose-p:my-1 prose-a:text-primary">
                <ReactMarkdown>{msg.content}</ReactMarkdown>
              </div>
              <p
                className={`mt-1.5 text-[10px] ${
                  msg.role === "user"
                    ? "text-primary-foreground/75"
                    : "text-muted-foreground"
                }`}
              >
                {formatTime(msg.timestamp)}
              </p>
            </div>
          </div>
        ))}

        {messages.length <= 1 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {SUGGESTED_QUESTIONS.map((question) => (
              <button
                key={question}
                type="button"
                onClick={() => handleSend(question)}
                className="rounded-full border border-border bg-card px-3 py-1.5 text-left text-xs font-medium text-foreground shadow-xs transition-colors hover:border-primary/40 hover:bg-accent"
              >
                {question}
              </button>
            ))}
          </div>
        )}

        {loading && (
          <div className="flex justify-start" aria-live="polite" aria-label="Benedicta is typing">
            <div className="rounded-2xl rounded-bl-sm border border-border bg-card px-4 py-3">
              <div className="flex gap-1.5 text-muted-foreground">
                <span className="size-1.5 animate-bounce rounded-full bg-current" />
                <span
                  className="size-1.5 animate-bounce rounded-full bg-current"
                  style={{ animationDelay: "0.12s" }}
                />
                <span
                  className="size-1.5 animate-bounce rounded-full bg-current"
                  style={{ animationDelay: "0.24s" }}
                />
              </div>
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="flex gap-2 border-t border-border bg-card p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about admissions, fees, results..."
          disabled={loading}
          className="h-10 flex-1 rounded-xl border border-input bg-muted/60 px-3.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/25"
        />
        <Button
          type="submit"
          size="icon"
          disabled={!input.trim() || loading}
          aria-label="Send message"
          className="size-10 shrink-0 rounded-xl"
        >
          <Send className="size-4" aria-hidden="true" />
        </Button>
      </form>
    </div>
  );
}
