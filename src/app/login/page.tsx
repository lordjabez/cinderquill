"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signInAnonymously, updateProfile } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

export default function LoginPage() {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setLoading(true);
    try {
      // 1. Sign in anonymously
      const userCredential = await signInAnonymously(auth);
      const user = userCredential.user;

      // Update the Auth profile directly
      await updateProfile(user, { displayName: name.trim() });

      // 2. Save profile to explicitly named 'users' collection
      await setDoc(doc(db, "users", user.uid), {
        displayName: name.trim(),
        createdAt: new Date().toISOString(),
      });

      // 3. Navigate to cloisters
      router.push("/tables");
    } catch (error) {
      console.error("Login failed:", error);
      alert("The heavy oak doors remain barred. (Ensure Firebase config is set in .env.local)");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem" }}>
      <div className="glass-panel" style={{ maxWidth: "400px", width: "100%", padding: "3rem 2rem", textAlign: "center" }}>
        <h1 className="font-game" style={{ fontSize: "2.5rem", margin: "0 0 1.5rem 0", color: "var(--foreground)", textShadow: "0 2px 10px rgba(0,0,0,0.5)" }}>
          Inscribe Your Name
        </h1>
        <p className="font-ui" style={{ marginBottom: "2rem", opacity: 0.8, lineHeight: 1.5 }}>
          The Ledger waits. What is your chosen title, adventurer?
        </p>
        
        <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          <input 
            type="text" 
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your Alias"
            className="font-ui"
            required
            style={{
              padding: "1rem",
              background: "var(--ink-bg)",
              border: "1px solid var(--stone-highlight)",
              borderRadius: "4px",
              color: "var(--foreground)",
              outline: "none",
              fontSize: "1rem"
            }}
          />
          <button 
            type="submit" 
            className="font-game candle-glow"
            disabled={loading}
            style={{
              padding: "1rem",
              background: "var(--stone-base)",
              border: "1px solid var(--candle-primary)",
              color: "var(--candle-secondary)",
              borderRadius: "4px",
              textTransform: "uppercase",
              letterSpacing: "0.1em",
              opacity: loading ? 0.5 : 1
            }}
          >
            {loading ? "Inscribing..." : "Sign the Ledger"}
          </button>
        </form>
      </div>
    </main>
  );
}
