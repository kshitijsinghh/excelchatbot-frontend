import { useState, useRef, useEffect } from "react";

const API_URL = process.env.REACT_APP_CHATBOT_API_URL || "http://localhost:8000";

const KEYFRAMES = `
  @keyframes kbounce {
    0%,60%,100%{ transform:translateY(0); opacity:0.5 }
    30%{ transform:translateY(-7px); opacity:1 }
  }
  @keyframes kspin { to{ transform:rotate(360deg) } }
  @keyframes kfadeup {
    from{ opacity:0; transform:translateY(10px) }
    to{ opacity:1; transform:translateY(0) }
  }
  @keyframes kpulse {
    0%,100%{ box-shadow:0 0 0 0 rgba(52,211,153,0.5) }
    50%{ box-shadow:0 0 0 5px rgba(52,211,153,0) }
  }
`;

const BotIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/>
    <path d="M12 7v4"/><line x1="8" y1="16" x2="8" y2="16"/><line x1="16" y1="16" x2="16" y2="16"/>
  </svg>
);
const UserIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
  </svg>
);
const SendIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
  </svg>
);
const ClipIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>
  </svg>
);
const TrashIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
  </svg>
);
const XIcon = () => (
  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);
const ChevronIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="6 9 12 15 18 9"/>
  </svg>
);

function TypingDots() {
  return (
    <span style={{ display: "inline-flex", gap: 5, alignItems: "center", padding: "4px 2px" }}>
      {[0, 1, 2].map(i => (
        <span key={i} style={{
          width: 7, height: 7, borderRadius: "50%", background: "#fbbf24", display: "inline-block",
          animation: `kbounce 0.9s ease ${i * 0.15}s infinite`
        }} />
      ))}
    </span>
  );
}

const QUICK = [
  { label: "✨ Key Insights",  text: "What are the key insights from this data?" },
  { label: "📊 Summary Stats", text: "Give me a full statistical summary" },
  { label: "🔍 Data Quality",  text: "Check for missing values and anomalies" },
  { label: "📖 Data Story",    text: "What story does this data tell?" },
  { label: "🏆 Top 10",        text: "Show me the top 10 rows" },
  { label: "❓ Help",          text: "help" },
];

function ts() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function KshitijChatbot() {
  const [messages, setMessages] = useState([{
    id: 1, role: "bot", time: ts(),
    content: "👋 Hey! I'm Kshitij, your personal data analyst!\n\nI'm here to help you analyze your data, understand what it means, and extract meaningful insights from it.\n\nUpload a CSV or Excel file to get started, or ask me anything! 🚀",
  }]);
  const [input, setInput]           = useState("");
  const [staged, setStaged]         = useState([]);
  const [busy, setBusy]             = useState(false);
  const [filesLoaded, setFilesLoaded] = useState([]);
  const [showScroll, setShowScroll] = useState(false);
  const [sessionId]                 = useState(() => Math.random().toString(36).slice(2));

  const bottomRef = useRef(null);
  const fileRef   = useRef(null);
  const taRef     = useRef(null);
  const bodyRef   = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    const fn = () => setShowScroll(el.scrollHeight - el.scrollTop - el.clientHeight > 100);
    el.addEventListener("scroll", fn);
    return () => el.removeEventListener("scroll", fn);
  }, []);

  const addMsg = (msg) => setMessages(p => [...p, { id: Date.now() + Math.random(), ...msg }]);

  function onFileSelect(e) {
    const files = Array.from(e.target.files || []);
    const ok  = files.filter(f => /\.(csv|xlsx|xls)$/i.test(f.name));
    const bad = files.filter(f => !/\.(csv|xlsx|xls)$/i.test(f.name));
    if (bad.length) addMsg({ role: "system", content: `⚠️ Skipped unsupported: ${bad.map(f => f.name).join(", ")}`, time: ts() });
    setStaged(p => { const n = new Set(p.map(f => f.name)); return [...p, ...ok.filter(f => !n.has(f.name))]; });
    e.target.value = "";
  }

  async function uploadFiles(files) {
    addMsg({ role: "system", content: `📤 Uploading ${files.length} file(s)…`, time: ts() });
    const fd = new FormData();
    files.forEach(f => fd.append("files", f));
    fd.append("session_id", sessionId);
    try {
      const res = await fetch(`${API_URL}/upload`, { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setFilesLoaded(p => [...p, ...files.map(f => f.name)]);
      addMsg({ role: "system", content: `✅ Loaded: ${files.map(f => f.name).join(", ")}`, time: ts() });
      return data.bot_response || null;
    } catch (err) {
      addMsg({ role: "system", content: `❌ Upload error: ${err.message}`, time: ts() });
      return null;
    }
  }

  async function send(textOverride) {
    const text  = (textOverride ?? input).trim();
    const files = staged;
    if (!text && !files.length) return;
    if (busy) return;

    setInput(""); setStaged([]);
    if (taRef.current) taRef.current.style.height = "auto";

    addMsg({ role: "user", content: text || "📎 Uploaded files", files: files.map(f => f.name), time: ts() });
    setBusy(true);

    let initResp = null;
    if (files.length) initResp = await uploadFiles(files);

    if (!text) {
      if (initResp) addMsg({ role: "bot", content: initResp, time: ts() });
      setBusy(false);
      return;
    }

    const typingId = Date.now();
    setMessages(p => [...p, { id: typingId, role: "bot", typing: true, time: ts() }]);

    try {
      const res  = await fetch(`${API_URL}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, session_id: sessionId }),
      });
      const data = await res.json();
      setMessages(p => p.filter(m => m.id !== typingId));
      addMsg({ role: "bot", content: data.response || "Sorry, I couldn't process that.", time: ts() });
    } catch {
      setMessages(p => p.filter(m => m.id !== typingId));
      addMsg({
        role: "bot",
        content: `⚠️ Could not reach the backend.\n\nMake sure chatbot_api.py is running:\n\n  python chatbot_api.py\n\nIt should be at: ${API_URL}`,
        time: ts(),
      });
    } finally {
      setBusy(false);
    }
  }

  function onKey(e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }
  function onTaChange(e) {
    setInput(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 140) + "px";
  }

  const canSend = (input.trim() || staged.length > 0) && !busy;

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div style={{
      display: "flex", flexDirection: "column",
      height: "100dvh", width: "100%", maxWidth: 860, margin: "0 auto",
      background: "#0a0e1a", color: "#f1f5f9",
      fontFamily: "'Segoe UI', system-ui, sans-serif",
      position: "relative", overflow: "hidden",
    }}>
      <style>{KEYFRAMES}</style>

      {/* ambient glow */}
      <div style={{
        position: "fixed", top: -180, left: "50%", transform: "translateX(-50%)",
        width: 700, height: 350,
        background: "radial-gradient(ellipse, rgba(251,191,36,0.07) 0%, transparent 70%)",
        pointerEvents: "none", zIndex: 0,
      }} />

      {/* ── HEADER ── */}
      <header style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "12px 18px", background: "#111827",
        borderBottom: "1px solid rgba(255,255,255,0.07)",
        flexShrink: 0, position: "relative", zIndex: 10,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {/* avatar */}
          <div style={{
            width: 42, height: 42, borderRadius: 12,
            background: "linear-gradient(135deg,#fbbf24,#f97316)",
            display: "flex", alignItems: "center", justifyContent: "center",
            color: "#0a0e1a", position: "relative",
            boxShadow: "0 0 20px rgba(251,191,36,0.3)",
          }}>
            <BotIcon />
            <span style={{
              position: "absolute", bottom: -2, right: -2,
              width: 11, height: 11, borderRadius: "50%",
              background: "#34d399", border: "2px solid #111827",
              animation: "kpulse 2s ease infinite",
            }} />
          </div>
          <div>
            <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#f1f5f9", letterSpacing: -0.3 }}>
              Kshitij
            </p>
            <p style={{ margin: 0, fontSize: 11, color: "#64748b", marginTop: 2 }}>
              AI Data Analyst · Powered by AgentFlow
            </p>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {filesLoaded.length > 0 && (
            <div style={{
              display: "flex", alignItems: "center", gap: 5, padding: "4px 10px",
              background: "rgba(251,191,36,0.1)", border: "1px solid rgba(251,191,36,0.3)",
              borderRadius: 20, fontSize: 11, color: "#fbbf24", fontWeight: 500,
            }}>
              📁 {filesLoaded.length} file{filesLoaded.length > 1 ? "s" : ""} loaded
            </div>
          )}
          <button
            onClick={() => {
              setMessages([{ id: Date.now(), role: "bot", content: "Chat cleared! Upload new files or ask a fresh question.", time: ts() }]);
              setFilesLoaded([]);
            }}
            title="Clear chat"
            style={{
              background: "#1a2236", border: "1px solid rgba(255,255,255,0.07)",
              color: "#64748b", width: 34, height: 34, borderRadius: 8,
              cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
            }}
          >
            <TrashIcon />
          </button>
        </div>
      </header>

      {/* ── QUICK ACTIONS ── */}
      <div style={{
        display: "flex", gap: 7, padding: "9px 14px",
        overflowX: "auto", flexShrink: 0,
        background: "#111827", borderBottom: "1px solid rgba(255,255,255,0.06)",
        scrollbarWidth: "none",
      }}>
        {QUICK.map(q => (
          <button
            key={q.label} disabled={busy}
            onClick={() => send(q.text)}
            style={{
              padding: "5px 12px", background: "#1a2236",
              border: "1px solid rgba(255,255,255,0.07)",
              borderRadius: 20, color: "#94a3b8",
              fontSize: 11.5, fontWeight: 500,
              cursor: busy ? "not-allowed" : "pointer",
              whiteSpace: "nowrap", fontFamily: "inherit",
            }}
            onMouseEnter={e => { if (!busy) { e.currentTarget.style.background = "rgba(251,191,36,0.12)"; e.currentTarget.style.borderColor = "rgba(251,191,36,0.35)"; e.currentTarget.style.color = "#fbbf24"; } }}
            onMouseLeave={e => { e.currentTarget.style.background = "#1a2236"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.07)"; e.currentTarget.style.color = "#94a3b8"; }}
          >
            {q.label}
          </button>
        ))}
      </div>

      {/* ── CHAT BODY ── */}
      <div ref={bodyRef} style={{
        flex: 1, overflowY: "auto", padding: "18px 14px 10px",
        display: "flex", flexDirection: "column", gap: 12,
        scrollbarWidth: "thin", scrollbarColor: "#1a2236 transparent",
        position: "relative", zIndex: 1,
      }}>
        {messages.map(msg => {
          if (msg.role === "system") return (
            <div key={msg.id} style={{
              display: "flex", alignItems: "center", gap: 7,
              fontSize: 12, color: "#94a3b8", padding: "6px 12px",
              background: "#1a2236", border: "1px solid rgba(255,255,255,0.06)",
              borderRadius: 8, alignSelf: "center",
              animation: "kfadeup .2s ease both",
            }}>
              <span style={{ color: "#fbbf24" }}>⚡</span>
              <span>{msg.content}</span>
            </div>
          );

          const isBot = msg.role === "bot";
          return (
            <div key={msg.id} style={{
              display: "flex", gap: 9, alignItems: "flex-end",
              flexDirection: isBot ? "row" : "row-reverse",
              animation: "kfadeup .25s ease both",
            }}>
              {/* avatar */}
              <div style={{
                width: 30, height: 30, borderRadius: 8, flexShrink: 0,
                display: "flex", alignItems: "center", justifyContent: "center",
                background: isBot ? "#1a2236" : "linear-gradient(135deg,#fbbf24,#f97316)",
                color: isBot ? "#fbbf24" : "#0a0e1a",
                border: isBot ? "1px solid rgba(255,255,255,0.07)" : "none",
              }}>
                {isBot ? <BotIcon /> : <UserIcon />}
              </div>
              {/* bubble */}
              <div style={{
                maxWidth: "78%", padding: "10px 13px",
                borderRadius: isBot ? "14px 14px 14px 4px" : "14px 14px 4px 14px",
                fontSize: 13.5, lineHeight: 1.7,
                background: isBot ? "#1a2236" : "linear-gradient(135deg,#b45309,#92400e)",
                border: isBot ? "1px solid rgba(255,255,255,0.07)" : "1px solid rgba(251,191,36,0.35)",
                color: isBot ? "#f1f5f9" : "#ffffff",
              }}>
                {msg.typing ? <TypingDots /> : (
                  <>
                    <pre style={{
                      fontFamily: "inherit", fontSize: 13.5,
                      whiteSpace: "pre-wrap", wordBreak: "break-word",
                      lineHeight: 1.7, margin: 0,
                    }}>{msg.content}</pre>
                    {msg.files?.map(f => (
                      <span key={f} style={{
                        display: "inline-flex", alignItems: "center", gap: 4,
                        fontSize: 11, padding: "2px 8px", marginTop: 6, marginRight: 4,
                        background: "rgba(251,191,36,0.15)", border: "1px solid rgba(251,191,36,0.3)",
                        borderRadius: 10, color: "#fde68a",
                      }}>📎 {f}</span>
                    ))}
                  </>
                )}
                <span style={{ display: "block", fontSize: 10, color: isBot ? "#64748b" : "#fcd34d", marginTop: 5, textAlign: "right" }}>{msg.time}</span>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* scroll-to-bottom btn */}
      {showScroll && (
        <button
          onClick={() => bottomRef.current?.scrollIntoView({ behavior: "smooth" })}
          style={{
            position: "absolute", bottom: 148, right: 18,
            width: 34, height: 34, borderRadius: "50%",
            background: "#1a2236", border: "1px solid rgba(255,255,255,0.1)",
            color: "#fbbf24", display: "flex", alignItems: "center", justifyContent: "center",
            cursor: "pointer", zIndex: 20, boxShadow: "0 4px 14px rgba(0,0,0,0.5)",
          }}
        >
          <ChevronIcon />
        </button>
      )}

      {/* ── STAGED FILES ── */}
      {staged.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 7, padding: "8px 16px 0", flexShrink: 0 }}>
          {staged.map(f => (
            <div key={f.name} style={{
              display: "flex", alignItems: "center", gap: 5, padding: "4px 10px",
              background: "rgba(251,191,36,0.1)", border: "1px solid rgba(251,191,36,0.3)",
              borderRadius: 20, fontSize: 12, color: "#fbbf24",
            }}>
              <span>{/xls/i.test(f.name) ? "📊" : "📄"}</span>
              <span style={{ maxWidth: 130, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name}</span>
              <button onClick={() => setStaged(p => p.filter(x => x.name !== f.name))}
                style={{ background: "none", border: "none", color: "#d97706", cursor: "pointer", display: "flex", padding: 0 }}>
                <XIcon />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* ── INPUT AREA ── */}
      <div style={{
        display: "flex", alignItems: "flex-end", gap: 9, padding: "10px 14px 8px",
        background: "#111827", borderTop: "1px solid rgba(255,255,255,0.07)", flexShrink: 0,
      }}>
        <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" multiple style={{ display: "none" }} onChange={onFileSelect} />

        <button onClick={() => fileRef.current?.click()} disabled={busy}
          title="Upload CSV / Excel"
          style={{
            background: "#1a2236", border: "1px solid rgba(255,255,255,0.07)",
            color: "#64748b", width: 40, height: 40, borderRadius: 10,
            cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
          }}
          onMouseEnter={e => { e.currentTarget.style.color = "#fbbf24"; e.currentTarget.style.borderColor = "rgba(251,191,36,0.3)"; }}
          onMouseLeave={e => { e.currentTarget.style.color = "#64748b"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.07)"; }}
        >
          <ClipIcon />
        </button>

        <textarea
          ref={taRef} rows={1} value={input}
          onChange={onTaChange} onKeyDown={onKey} disabled={busy}
          placeholder="Ask Kshitij anything about your data…"
          style={{
            flex: 1, resize: "none", background: "#1a2236",
            border: "1px solid rgba(255,255,255,0.08)", borderRadius: 10,
            color: "#f1f5f9", fontFamily: "inherit", fontSize: 13.5,
            padding: "10px 13px", lineHeight: 1.55, outline: "none",
            maxHeight: 140, scrollbarWidth: "thin",
          }}
          onFocus={e => { e.target.style.borderColor = "rgba(251,191,36,0.4)"; e.target.style.boxShadow = "0 0 0 3px rgba(251,191,36,0.07)"; }}
          onBlur={e => { e.target.style.borderColor = "rgba(255,255,255,0.08)"; e.target.style.boxShadow = "none"; }}
        />

        <button onClick={() => send()} disabled={!canSend}
          style={{
            background: canSend ? "linear-gradient(135deg,#fbbf24,#f97316)" : "#1a2236",
            border: canSend ? "none" : "1px solid rgba(255,255,255,0.07)",
            color: canSend ? "#0a0e1a" : "#64748b",
            width: 40, height: 40, borderRadius: 10,
            cursor: canSend ? "pointer" : "not-allowed",
            display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
            boxShadow: canSend ? "0 0 14px rgba(251,191,36,0.35)" : "none",
            opacity: canSend ? 1 : 0.5,
          }}
        >
          {busy
            ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"
                style={{ animation: "kspin 0.7s linear infinite" }}>
                <line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/>
                <line x1="4.93" y1="4.93" x2="7.76" y2="7.76"/><line x1="16.24" y1="16.24" x2="19.07" y2="19.07"/>
                <line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/>
                <line x1="4.93" y1="19.07" x2="7.76" y2="16.24"/><line x1="16.24" y1="7.76" x2="19.07" y2="4.93"/>
              </svg>
            : <SendIcon />
          }
        </button>
      </div>

      <p style={{ fontSize: 10.5, color: "#334155", textAlign: "center", padding: "4px 0 8px", flexShrink: 0, background: "#111827", margin: 0 }}>
        Supports CSV · XLSX · Shift+Enter for new line · Powered by Groq + LLaMA 3.3
      </p>
    </div>
  );
}
