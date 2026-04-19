"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

const QUILLKEEPERS = [
  { id: "Ember", desc: "Warm, wry, generous but not soft. Consequences feel earned." },
  { id: "Ash", desc: "The grimdark chronicler. Bleak prose. Death is permanent." },
  { id: "Flicker", desc: "The chaotic one. Loves absurdity and surprising the party." },
  { id: "Scorch", desc: "Adversarial. The 'are you sure?' GM who means it." },
  { id: "Glow", desc: "Patient and gentle. Great for new players." }
];

export default function NewTable() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [quillkeeper, setQuillkeeper] = useState("Ember");
  const [loading, setLoading] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return alert("You must inscribe your name first!");
    
    setLoading(true);
    try {
      const docRef = await addDoc(collection(db, "tables"), {
        title,
        description,
        quillkeeper,
        createdBy: auth.currentUser.uid,
        status: "lobby", // lobby | playing | completed
        isThinking: false,
        createdAt: serverTimestamp(),
      });

      router.push(`/tables/${docRef.id}`);
    } catch (error) {
      console.error(error);
      alert("Failed to request a locutorium.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem" }}>
      <div className="glass-panel" style={{ maxWidth: "600px", width: "100%", padding: "3rem 2rem" }}>
        <h1 className="font-game" style={{ fontSize: "2.5rem", margin: "0 0 2rem 0", color: "var(--foreground)", textAlign: "center" }}>
          Request a Locutorium
        </h1>
        
        <form onSubmit={handleCreate} style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          <div>
            <label className="font-ui" style={{ display: "block", marginBottom: "0.5rem", opacity: 0.8 }}>Chronicle Title</label>
            <input 
              type="text" 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. The Ruins of Oakhaven"
              className="font-ui"
              required
              style={{ width: "100%", padding: "1rem", background: "var(--ink-bg)", border: "1px solid var(--stone-highlight)", borderRadius: "4px", color: "var(--foreground)", outline: "none", fontSize: "1rem" }}
            />
          </div>

          <div>
            <label className="font-ui" style={{ display: "block", marginBottom: "0.5rem", opacity: 0.8 }}>Assign a Quillkeeper</label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
              {QUILLKEEPERS.map(qk => (
                <div 
                  key={qk.id} 
                  onClick={() => setQuillkeeper(qk.id)}
                  style={{ 
                    padding: "0.8rem", 
                    cursor: "pointer", 
                    border: quillkeeper === qk.id ? "1px solid var(--candle-primary)" : "1px solid var(--stone-highlight)", 
                    background: quillkeeper === qk.id ? "rgba(226, 177, 76, 0.1)" : "var(--ink-bg)", 
                    borderRadius: "4px" 
                  }}
                >
                  <strong className="font-game" style={{ display: "block", color: quillkeeper === qk.id ? "var(--candle-primary)" : "var(--foreground)" }}>{qk.id}</strong>
                  <span className="font-ui" style={{ fontSize: "0.75rem", opacity: 0.7 }}>{qk.desc}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="font-ui" style={{ display: "block", marginBottom: "0.5rem", opacity: 0.8 }}>
              Chronicle Motif
            </label>
            <p className="font-ui" style={{ fontSize: "0.85rem", opacity: 0.6, marginBottom: "0.5rem", marginTop: 0 }}>
              Tell {quillkeeper} the nature of this tale (e.g., &quot;A grimdark investigation into an abandoned town focusing on claustrophobia.&quot;)
            </p>
            <textarea 
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="font-ui"
              required
              rows={4}
              style={{ width: "100%", padding: "1rem", background: "var(--ink-bg)", border: "1px solid var(--stone-highlight)", borderRadius: "4px", color: "var(--foreground)", outline: "none", resize: "vertical", fontSize: "1rem" }}
            />
          </div>

          <button 
            type="submit" 
            className="font-game candle-glow"
            disabled={loading}
            style={{ padding: "1rem", background: "var(--stone-base)", border: "1px solid var(--candle-primary)", color: "var(--candle-secondary)", borderRadius: "4px", textTransform: "uppercase", letterSpacing: "0.1em", marginTop: "1rem", opacity: loading ? 0.5 : 1 }}
          >
            {loading ? `Waking ${quillkeeper}...` : "Prepare the Desk"}
          </button>
        </form>
      </div>
    </main>
  );
}
