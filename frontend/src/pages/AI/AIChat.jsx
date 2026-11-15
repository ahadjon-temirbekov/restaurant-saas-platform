
import { useState, useRef, useEffect } from "react";
import API from "../../api";
import {
  Bot, Send, User, Sparkles, Plus,
  MessageSquare, Loader2, Trash2
} from "lucide-react";

export default function AIChat() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Salom! 👋 Men sizning Restaurant AI yordamchingizman. Restaurantlaringiz, buyurtmalaringiz, omboringiz va boshqa ma'lumotlar bo'yicha savollaringizga javob beraman."
    }
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async (e) => {
    e?.preventDefault();

    const question = input.trim();

    if (!question || loading) return;

    setMessages(prev => [
      ...prev,
      { role: "user", content: question }
    ]);

    setInput("");
    setLoading(true);

    try {
      const response = await API.post("ai/chat/", {
        message: question
      });

      setMessages(prev => [
        ...prev,
        {
          role: "assistant",
          content: response.data.answer
        }
      ]);
    } catch (error) {
      console.error("AI Chat Error:", error);

      setMessages(prev => [
        ...prev,
        {
          role: "assistant",
          content: error.response?.data?.error ||
            "Kechirasiz, server bilan bog'lanishda xatolik yuz berdi."
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([
      {
        role: "assistant",
        content: "Yangi suhbat boshlandi! Sizga qanday yordam bera olaman?"
      }
    ]);
  };

  const suggestions = [
    "Mening restaurantlarimni chiqar",
    "Menda nechta restaurant bor?",
    "Restaurantlarim haqida ma'lumot ber"
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-white flex">

      {/* Sidebar */}
      <aside className="hidden md:flex w-72 bg-slate-900/70 border-r border-white/5 p-5 flex-col">
        <div className="flex items-center gap-3 mb-10">
          <div className="w-11 h-11 rounded-2xl bg-purple-600 flex items-center justify-center shadow-lg shadow-purple-600/30">
            <Bot size={25} />
          </div>
          <div>
            <h2 className="font-bold text-lg">Restaurant AI</h2>
            <p className="text-xs text-slate-500">Smart Assistant</p>
          </div>
        </div>

        <button
          onClick={clearChat}
          className="flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-500 transition rounded-xl py-3 font-semibold shadow-lg shadow-purple-600/20"
        >
          <Plus size={19} />
          New Chat
        </button>

        <div className="mt-10">
          <p className="text-xs uppercase tracking-widest text-slate-500 mb-4">
            Assistant
          </p>

          <div className="flex items-center gap-3 p-3 rounded-xl bg-purple-500/10 text-purple-400">
            <MessageSquare size={19} />
            <span className="text-sm font-medium">AI Chat</span>
          </div>
        </div>

        <div className="mt-auto border-t border-white/5 pt-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center">
              <User size={20} />
            </div>
            <div>
              <p className="text-sm font-semibold">Restaurant Owner</p>
              <p className="text-xs text-slate-500">AI Assistant</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Chat */}
      <main className="flex-1 flex flex-col min-w-0 h-screen">

        {/* Header */}
        <header className="h-20 border-b border-white/5 flex items-center justify-between px-5 md:px-8 bg-slate-900/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-600/15 text-purple-400 flex items-center justify-center">
              <Sparkles size={22} />
            </div>
            <div>
              <h1 className="font-bold text-lg">AI Assistant</h1>
              <p className="text-xs text-green-400 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-green-400"></span>
                Ready to help
              </p>
            </div>
          </div>

          <button
            onClick={clearChat}
            className="p-3 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-red-400 transition"
            title="Clear chat"
          >
            <Trash2 size={20} />
          </button>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 md:px-10 py-8">
          <div className="max-w-4xl mx-auto space-y-7">

            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex gap-3 md:gap-4 ${
                  message.role === "user" ? "flex-row-reverse" : ""
                }`}
              >
                <div className={`w-10 h-10 shrink-0 rounded-xl flex items-center justify-center ${
                  message.role === "assistant"
                    ? "bg-purple-600 shadow-lg shadow-purple-600/20"
                    : "bg-slate-800"
                }`}>
                  {message.role === "assistant"
                    ? <Bot size={21} />
                    : <User size={21} />
                  }
                </div>

                <div className={`max-w-[85%] rounded-2xl p-4 md:p-5 ${
                  message.role === "assistant"
                    ? "bg-slate-900 border border-white/5 rounded-tl-sm"
                    : "bg-purple-600 rounded-tr-sm"
                }`}>
                  <p className="text-sm md:text-[15px] leading-7 whitespace-pre-wrap break-words">
                    {message.content}
                  </p>
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-600 flex items-center justify-center">
                  <Bot size={21} />
                </div>
                <div className="bg-slate-900 border border-white/5 rounded-2xl rounded-tl-sm px-5 py-4 flex items-center gap-3">
                  <Loader2 size={18} className="animate-spin text-purple-400" />
                  <span className="text-sm text-slate-400">AI javob tayyorlamoqda...</span>
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        </div>

        {/* Suggestions */}
        {messages.length === 1 && (
          <div className="max-w-4xl w-full mx-auto px-4 mb-4">
            <p className="text-xs text-slate-500 mb-3">Sinab ko'ring:</p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((item, index) => (
                <button
                  key={index}
                  onClick={() => setInput(item)}
                  className="text-xs md:text-sm text-slate-300 border border-slate-700 hover:border-purple-500 hover:text-purple-400 bg-slate-900 px-4 py-3 rounded-xl transition"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <div className="border-t border-white/5 bg-slate-900/50 p-4 md:p-6">
          <form
            onSubmit={sendMessage}
            className="max-w-4xl mx-auto flex items-end gap-3 bg-slate-900 border border-slate-700 focus-within:border-purple-500 rounded-2xl p-2 transition shadow-xl"
          >
            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="AI yordamchingizga savol bering..."
              rows={1}
              className="flex-1 bg-transparent outline-none resize-none text-white placeholder:text-slate-500 px-3 py-3 text-sm max-h-32"
            />

            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="w-11 h-11 shrink-0 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition shadow-lg shadow-purple-600/20"
            >
              <Send size={19} />
            </button>
          </form>

          <p className="text-center text-[11px] text-slate-600 mt-3">
            Restaurant AI ma'lumotlaringiz asosida javob beradi.
          </p>
        </div>

      </main>
    </div>
  );
}
