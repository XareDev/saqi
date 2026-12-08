"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatMessage } from "@/lib/types";
import { SectionHead, SparkIcon } from "./ui";

const INITIAL: ChatMessage = {
  role: "assistant",
  content:
    "Salam. I can explain this plot's verdict, the irrigation call, salinity risk, or how to calibrate the probe. Ask in English, French, or Arabic.",
};

const DEFAULT_SUGGESTIONS = [
  "Why this score?",
  "When should I irrigate?",
  "Is my sensor calibrated?",
];

export default function ChatPanel({ plotId }: { plotId: string }) {
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL]);
  const [suggestions, setSuggestions] = useState<string[]>(DEFAULT_SUGGESTIONS);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;

    const history = messages.slice(-6);
    const next: ChatMessage[] = [...messages, { role: "user", content: trimmed }];
    setMessages(next);
    setInput("");
    setBusy(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plotId, message: trimmed, history }),
      });
      if (!res.ok) throw new Error("chat failed");
      const data = (await res.json()) as {
        reply?: string;
        suggestions?: string[];
      };
      if (!data.reply) throw new Error("empty reply");
      setMessages([...next, { role: "assistant", content: data.reply }]);
      if (Array.isArray(data.suggestions) && data.suggestions.length) {
        setSuggestions(data.suggestions.slice(0, 3));
      }
    } catch {
      setMessages([
        ...next,
        {
          role: "assistant",
          content:
            "I lost the API for a second. Try again — the plot data and the last decision are still loaded.",
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card chat" id="chat">
      <SectionHead
        eyebrow="Assistant"
        title="Ask Saqi"
        right={
          <span className="pill subtle">
            <SparkIcon /> context-aware
          </span>
        }
      />

      <div className="chat-log" ref={scroller}>
        {messages.map((message, i) => (
          <div key={`${message.role}-${i}`} className={`msg ${message.role}`}>
            <span className="msg-avatar">{message.role === "assistant" ? "S" : "You"}</span>
            <p>{message.content}</p>
          </div>
        ))}
        {busy ? (
          <div className="msg assistant">
            <span className="msg-avatar">S</span>
            <p className="typing" aria-label="Thinking">
              <i />
              <i />
              <i />
            </p>
          </div>
        ) : null}
      </div>

      <div className="chips">
        {suggestions.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => send(suggestion)}
            disabled={busy}
          >
            {suggestion}
          </button>
        ))}
      </div>

      <form
        className="chat-form"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about this plot…"
          aria-label="Message Saqi"
        />
        <button className="btn primary" type="submit" disabled={busy || !input.trim()}>
          Send
        </button>
      </form>

      <p className="source">
        English · Français · العربية · grounded in this plot's verdict, forecast and probe
      </p>
    </section>
  );
}
