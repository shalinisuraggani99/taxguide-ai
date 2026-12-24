import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, Bot, Send, Trash2, User } from "lucide-react";
import DashboardLayout from "../components/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { apiRequest } from "../utils/api";

const QUICK_PROMPTS = {
  en: [
    "Which tax regime is better for me and why?",
    "How can I save more tax under the New Regime?",
    "Explain Section 80C and 80CCD(1B) limits.",
  ],
  te: [
    "నాకు పాత లేదా కొత్త పన్ను విధానంలో ఏది మంచిది?",
    "కొత్త పన్ను విధానంలో పన్ను ఎలా ఆదా చేయవచ్చు?",
    "సెక్షన్ 80C మరియు 80D పరిమితులను వివరించండి.",
  ],
  hi: [
    "मेरे लिए पुरानी या नई कर व्यवस्था में कौन बेहतर है?",
    "नई कर व्यवस्था में मैं टैक्स कैसे बचा सकता हूँ?",
    "धारा 80C और 80CCD(1B) की सीमाएं समझाएं।",
  ],
};

export default function AssistantPage() {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    apiRequest("/chat/history").then((res) => setMessages(res.history || []));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const sendMessage = async (text) => {
    const msg = (text || input).trim();
    if (!msg || sending) return;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", message: msg, language }]);
    setSending(true);
    try {
      const res = await apiRequest("/chat", {
        method: "POST",
        body: JSON.stringify({
          message: msg,
          language,
          financial_year: user?.financial_year || "2025-26",
        }),
      });
      if (res.notice) setNotice(res.notice);
      setMessages((prev) => [...prev, { role: "assistant", message: res.reply, language }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", message: err.message || "Error contacting assistant.", language },
      ]);
    } finally {
      setSending(false);
    }
  };

  const clearHistory = async () => {
    await apiRequest("/chat/history", { method: "DELETE" });
    setMessages([]);
  };

  return (
    <DashboardLayout>
      <div className="space-y-4 h-[calc(100vh-8.5rem)] flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">{t.assistant.title}</h1>
            <p className="text-sm text-slate-500">{t.assistant.subtitle}</p>
          </div>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={clearHistory}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {t.assistant.clear}
            </button>
          )}
        </div>

        {notice && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 text-amber-800 px-4 py-2.5 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        <div className="flex-1 fintrix-card rounded-2xl flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.length === 0 && (
              <div className="py-10 text-center space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 mx-auto">
                  <Bot className="w-6 h-6" />
                </div>
                <div className="flex flex-wrap justify-center gap-2 max-w-2xl mx-auto">
                  {(QUICK_PROMPTS[language] || QUICK_PROMPTS.en).map((qp, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => sendMessage(qp)}
                      className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 border border-slate-200 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
                    >
                      {qp}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex items-start gap-3 ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {m.role === "assistant" && (
                  <div className="w-8 h-8 rounded-xl bg-slate-900 text-emerald-400 flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4" />
                  </div>
                )}
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    m.role === "user"
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-100 text-slate-800 border border-slate-200"
                  }`}
                >
                  {m.message}
                </div>
                {m.role === "user" && (
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))}

            {sending && (
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-slate-900 text-emerald-400 flex items-center justify-center">
                  <Bot className="w-4 h-4 animate-pulse" />
                </div>
                <div className="rounded-2xl px-4 py-2.5 bg-slate-100 text-xs text-slate-500 animate-pulse">
                  {t.assistant.thinking}
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-4 border-t border-slate-200 bg-white flex gap-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.assistant.placeholder}
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">{t.assistant.send}</span>
            </button>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
