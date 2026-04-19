"use client";

import { useEffect, useState, useRef, use } from "react";
import Link from "next/link";
import { collection, query, onSnapshot, orderBy, addDoc, serverTimestamp, doc, setDoc, updateDoc } from "firebase/firestore";
import { onAuthStateChanged, User } from "firebase/auth";
import { auth, db } from "@/lib/firebase";

export default function TableRoom({ params }: { params: Promise<{ tableId: string }> }) {
  const { tableId } = use(params);
  const [messages, setMessages] = useState<{ id: string; text: string; userId: string; userName: string; isQuillkeeper: boolean; [key: string]: unknown }[]>([]);
  const [participants, setParticipants] = useState<{ id: string; displayName?: string; lastSeen?: { toMillis: () => number }; [key: string]: unknown }[]>([]);
  const [messagesLoaded, setMessagesLoaded] = useState(false);
  const [input, setInput] = useState("");
  const [table, setTable] = useState<{ title?: string; description?: string; quillkeeper?: string; createdBy?: string; status?: string; isThinking?: boolean; [key: string]: unknown } | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const hasTriggeredRef = useRef(false);
  
  // Track forced re-renders for the timestamp checks
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    return onAuthStateChanged(auth, setUser);
  }, []);

  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(i);
  }, []);

  useEffect(() => {
    // Fetch table metadata dynamically so we catch the isThinking lock across all clients
    const unsubTable = onSnapshot(doc(db, "tables", tableId), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setTable(data);
        document.title = `${data.title} | CinderQuill Cloisters`;
      }
    });

    // Listen to messages
    const q = query(
      collection(db, "tables", tableId, "messages"),
      orderBy("createdAt", "asc")
    );
    const unsub = onSnapshot(q, (snapshot) => {
      setMessages(snapshot.docs.map(d => ({ id: d.id, ...d.data() }) as { id: string; text: string; userId: string; userName: string; isQuillkeeper: boolean; [key: string]: unknown }));
      setMessagesLoaded(true);
      setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    });

    // Listen to participants
    const pq = query(collection(db, "tables", tableId, "participants"));
    const punsub = onSnapshot(pq, (snapshot) => {
      setParticipants(snapshot.docs.map(d => ({ id: d.id, ...d.data() }) as { id: string; displayName?: string; lastSeen?: { toMillis: () => number }; [key: string]: unknown }));
    });

    return () => {
      unsubTable();
      unsub();
      punsub();
    }
  }, [tableId]);

  // Heartbeat mechanism for presence
  useEffect(() => {
    if (!user) return;
    const pRef = doc(db, "tables", tableId, "participants", user.uid);

    const ping = () => {
      setDoc(pRef, { 
        displayName: user.displayName || "Unknown Wanderer", 
        lastSeen: serverTimestamp() 
      }, { merge: true });
    };

    ping(); // Send initial heartbeat
    const intervalId = setInterval(ping, 30000); // Ping every 30s

    return () => {
      clearInterval(intervalId);
    };
  }, [tableId, user]);

  // Auto-trigger the opening narration for the creator if empty
  useEffect(() => {
    if (!table || !user || !messagesLoaded) return;
    
    if (messages.length === 0 && table.createdBy === user.uid && !hasTriggeredRef.current) {
      hasTriggeredRef.current = true;
      triggerQuillkeeper([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table, messages.length, messagesLoaded, user]);

  const triggerQuillkeeper = async (contextMessages: { text: string; [key: string]: unknown }[]) => {
    if (!table) return;
    // Lock the room for all users
    await updateDoc(doc(db, "tables", tableId), { isThinking: true });

    try {
      const res = await fetch("/api/quillkeeper", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ table, messages: contextMessages.slice(-10) }) // send last 10 messages for context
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
      alert("The Quillkeeper connection was lost.");
    } finally {
      // Release the room lock
      await updateDoc(doc(db, "tables", tableId), { isThinking: false });
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !user || table?.isThinking) return;
    
    const msg = input.trim();
    setInput("");

    // 1. Add user message
    const userMsgData = {
      text: msg,
      userId: user.uid,
      userName: user.displayName || "Unknown Wanderer",
      createdAt: serverTimestamp(),
      isQuillkeeper: false
    };

    await addDoc(collection(db, "tables", tableId, "messages"), userMsgData);
    
    // We construct the new array locally since React state 'messages' hasn't re-rendered yet
    // Strip the un-serializable serverTimestamp() from the payload before hitting the JSON API
    const apiMsgData = {
      text: msg,
      userName: user.displayName || "Unknown Wanderer",
      isQuillkeeper: false
    };
    const newContext = [...messages, apiMsgData];
    
    // 2. Automate the Quillkeeper response
    triggerQuillkeeper(newContext);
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

        <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", alignItems: "center", justifyContent: "flex-end", maxWidth: "50%" }}>
          <span className="font-game" style={{ color: "var(--candle-secondary)", fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Present:</span>
          {participants.filter(p => p.displayName).map(p => {
            // A participant is online if their last log is within 60 seconds of `now`.
            const isOnline = p.lastSeen && (now - p.lastSeen.toMillis() < 60000);
            return (
              <div key={p.id} style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                <div 
                  className={isOnline ? "candle-glow" : ""}
                  style={{ 
                    width: "8px", 
                    height: "8px", 
                    borderRadius: "50%", 
                    background: isOnline ? "var(--candle-primary)" : "var(--stone-highlight)",
                    boxShadow: isOnline ? "0 0 8px var(--candle-glow)" : "none",
                    transition: "all 0.3s ease"
                  }} 
                />
                <span className="font-ui" style={{ fontSize: "0.85rem", color: isOnline ? "var(--foreground)" : "var(--stone-highlight)", opacity: isOnline ? 1 : 0.6, fontWeight: p.id === user?.uid ? "bold" : "normal" }}>
                  {p.displayName} {p.id === user?.uid && "(You)"}
                </span>
              </div>
            );
          })}
        </div>
      </header>

      <div style={{ flex: 1, overflowY: "auto", padding: "1rem 2rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
        <p className="font-ui" style={{ textAlign: "center", opacity: 0.5, fontStyle: "italic", marginBottom: "2rem" }}>
          You sit at the cold stone desk. The story begins to unfold.
        </p>

        {messages.map((msg) => {
          const isMe = msg.userId === user?.uid;
          const isQK = msg.isQuillkeeper;
          
          return (
            <div key={msg.id} style={{ 
              alignSelf: isQK ? "flex-start" : "flex-end",
              background: isQK ? "rgba(226, 177, 76, 0.05)" : isMe ? "rgba(255, 255, 255, 0.05)" : "rgba(0, 0, 0, 0.3)",
              border: isQK ? "1px solid rgba(226, 177, 76, 0.2)" : isMe ? "1px solid rgba(255, 255, 255, 0.15)" : "1px solid var(--stone-highlight)",
              padding: "1rem 1.5rem",
              borderRadius: "8px",
              maxWidth: "75%",
            }}>
              <strong className="font-game" style={{ display: "block", marginBottom: "0.5rem", color: isQK ? "var(--candle-primary)" : "var(--foreground)", letterSpacing: "0.05em" }}>
                {msg.userName} {isMe && !isQK && <span style={{ opacity: 0.5, fontSize: "0.8em" }}>(You)</span>}
              </strong>
              <p className="font-ui" style={{ margin: 0, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{msg.text}</p>
            </div>
          );
        })}
        {table?.isThinking && (
          <div style={{ alignSelf: "flex-start", padding: "1rem 1.5rem", borderRadius: "8px", maxWidth: "75%", opacity: 0.8 }}>
             <p className="font-ui" style={{ margin: 0, fontStyle: "italic", color: "var(--candle-secondary)" }}>
               The Quillkeeper is documenting...
             </p>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      <div className="glass-panel" style={{ margin: "1rem", padding: "1rem", opacity: table?.isThinking ? 0.5 : 1, transition: "opacity 0.3s ease" }}>
        <form onSubmit={sendMessage} style={{ display: "flex", gap: "1rem" }}>
          <input 
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={table?.isThinking}
            placeholder={table?.isThinking ? "Quiet. The Quillkeeper is writing..." : "Describe your action or dialogue..."}
            className="font-ui"
            style={{ flex: 1, padding: "1rem", background: "var(--ink-bg)", border: "1px solid var(--stone-highlight)", borderRadius: "4px", color: "var(--foreground)", outline: "none", cursor: table?.isThinking ? "not-allowed" : "text" }}
          />
          <button type="submit" disabled={table?.isThinking} className="font-ui" style={{ padding: "0 2rem", background: table?.isThinking ? "var(--stone-highlight)" : "var(--stone-highlight)", border: "1px solid var(--stone-base)", borderRadius: "4px", color: "var(--foreground)", fontWeight: "bold", cursor: table?.isThinking ? "not-allowed" : "pointer" }}>
            Speak
          </button>
        </form>
      </div>
    </main>
  );
}
