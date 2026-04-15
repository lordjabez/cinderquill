"use client";

import { useEffect, useState, useRef, use } from "react";
import Link from "next/link";
import { collection, query, onSnapshot, orderBy, addDoc, serverTimestamp, doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

export default function TableRoom({ params }: { params: Promise<{ tableId: string }> }) {
  const { tableId } = use(params);
  const [messages, setMessages] = useState<any[]>([]);
  const [messagesLoaded, setMessagesLoaded] = useState(false);
  const [input, setInput] = useState("");
  const [table, setTable] = useState<any>(null);
  const [loadingQuillkeeper, setLoadingQuillkeeper] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const hasTriggeredRef = useRef(false);

  useEffect(() => {
    // Fetch table metadata
    getDoc(doc(db, "tables", tableId)).then(docSnap => {
      if (docSnap.exists()) {
        setTable(docSnap.data());
        document.title = `${docSnap.data().title} | CinderQuill Cloisters`;
      }
    });

    // Listen to messages
    const q = query(
      collection(db, "tables", tableId, "messages"),
      orderBy("createdAt", "asc")
    );
    const unsub = onSnapshot(q, (snapshot) => {
      setMessages(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
      setMessagesLoaded(true);
      setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    });

    return () => unsub();
  }, [tableId]);

  // Auto-trigger the opening narration for the creator if empty
  useEffect(() => {
    if (!table || !auth.currentUser || !messagesLoaded) return;
    
    if (messages.length === 0 && table.createdBy === auth.currentUser.uid && !hasTriggeredRef.current) {
      hasTriggeredRef.current = true;
      triggerQuillkeeper();
    }
  }, [table, messages.length, messagesLoaded]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !auth.currentUser) return;
    const msg = input.trim();
    setInput("");

    await addDoc(collection(db, "tables", tableId, "messages"), {
      text: msg,
      userId: auth.currentUser.uid,
      userName: auth.currentUser.displayName || "Unknown Wanderer",
      createdAt: serverTimestamp(),
      isQuillkeeper: false
    });
  };

  const triggerQuillkeeper = async () => {
    if (loadingQuillkeeper) return;
    setLoadingQuillkeeper(true);
    try {
      const res = await fetch("/api/quillkeeper", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ table, messages: messages.slice(-10) }) // send last 10 messages for context
      });
      
      if (!res.ok) throw new Error(`${table.quillkeeper || "The Quillkeeper"} is silent.`);
      
      const data = await res.json();
      
      // Save Quillkeeper's response to Firestore
      await addDoc(collection(db, "tables", tableId, "messages"), {
        text: data.text,
        userId: "quillkeeper",
        userName: `${table.quillkeeper || "Ember"} (Quillkeeper)`,
        createdAt: serverTimestamp(),
        isQuillkeeper: true
      });
    } catch (err) {
      console.error(err);
      alert("The Quillkeeper fails to respond.");
    } finally {
      setLoadingQuillkeeper(false);
    }
  };

  if (!table) return <div style={{ padding: "4rem", textAlign: "center", color: "var(--foreground)", opacity: 0.5 }}>Lighting the candle...</div>;

  return (
    <main style={{ minHeight: "100vh", display: "flex", flexDirection: "column", height: "100vh", overflow: "hidden" }}>
      <header className="glass-panel" style={{ padding: "1.5rem 2rem", margin: "1rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1.5rem" }}>
          <Link href="/tables" className="font-ui candle-glow" style={{ color: "var(--candle-secondary)", textDecoration: "none", fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.05em", padding: "0.5rem 1rem", border: "1px solid var(--stone-highlight)", borderRadius: "4px" }}>
            ← Cloisters
          </Link>
          <div>
            <h1 className="font-game" style={{ fontSize: "1.8rem", margin: 0, color: "var(--foreground)" }}>{table.title}</h1>
            <p className="font-ui" style={{ fontSize: "0.9rem", opacity: 0.7, margin: 0 }}>Seated at the desk with {table.quillkeeper || "Ember"}</p>
          </div>
        </div>
        <button 
          onClick={triggerQuillkeeper}
          disabled={loadingQuillkeeper}
          className="font-game candle-glow"
          style={{ padding: "0.8rem 1.5rem", background: "var(--stone-base)", border: "1px solid var(--candle-primary)", color: "var(--candle-secondary)", borderRadius: "4px", opacity: loadingQuillkeeper ? 0.5 : 1 }}
        >
          {loadingQuillkeeper ? `${table.quillkeeper || "Ember"} is writing...` : `Wait for ${table.quillkeeper || "Ember"}`}
        </button>
      </header>

      <div style={{ flex: 1, overflowY: "auto", padding: "1rem 2rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
        <p className="font-ui" style={{ textAlign: "center", opacity: 0.5, fontStyle: "italic", marginBottom: "2rem" }}>
          You sit at the cold stone desk. The story begins to unfold.
        </p>

        {messages.map((msg) => (
          <div key={msg.id} style={{ 
            alignSelf: msg.isQuillkeeper ? "flex-start" : "flex-end",
            background: msg.isQuillkeeper ? "rgba(226, 177, 76, 0.05)" : "rgba(0, 0, 0, 0.3)",
            border: msg.isQuillkeeper ? "1px solid rgba(226, 177, 76, 0.2)" : "1px solid var(--stone-highlight)",
            padding: "1rem 1.5rem",
            borderRadius: "8px",
            maxWidth: "75%",
          }}>
            <strong className="font-game" style={{ display: "block", marginBottom: "0.5rem", color: msg.isQuillkeeper ? "var(--candle-primary)" : "var(--foreground)", letterSpacing: "0.05em" }}>
              {msg.userName}
            </strong>
            <p className="font-ui" style={{ margin: 0, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{msg.text}</p>
          </div>
        ))}
        <div ref={chatEndRef} />
      </div>

      <div className="glass-panel" style={{ margin: "1rem", padding: "1rem" }}>
        <form onSubmit={sendMessage} style={{ display: "flex", gap: "1rem" }}>
          <input 
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe your action or dialogue..."
            className="font-ui"
            style={{ flex: 1, padding: "1rem", background: "var(--ink-bg)", border: "1px solid var(--stone-highlight)", borderRadius: "4px", color: "var(--foreground)", outline: "none" }}
          />
          <button type="submit" className="font-ui" style={{ padding: "0 2rem", background: "var(--stone-highlight)", border: "1px solid var(--stone-base)", borderRadius: "4px", color: "var(--foreground)", fontWeight: "bold" }}>
            Speak
          </button>
        </form>
      </div>
    </main>
  );
}
