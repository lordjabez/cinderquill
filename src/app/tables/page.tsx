"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, query, onSnapshot, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";

export default function TablesHub() {
  const [tables, setTables] = useState<{ id: string; title?: string; description?: string; status?: string; quillkeeper?: string; [key: string]: unknown }[]>([]);

  useEffect(() => {
    const q = query(collection(db, "tables"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setTables(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubscribe();
  }, []);

  return (
    <main style={{ minHeight: "100vh", padding: "4rem 2rem", maxWidth: "1000px", margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "3rem" }}>
        <h1 className="font-game" style={{ fontSize: "3rem", margin: 0, color: "var(--candle-secondary)", textShadow: "0 2px 10px rgba(226,177,76,0.2)" }}>
          CinderQuill Cloisters
        </h1>
        <Link href="/tables/new" className="font-game candle-glow" style={{ padding: "0.8rem 2rem", background: "var(--stone-base)", border: "1px solid var(--candle-primary)", color: "var(--candle-secondary)", borderRadius: "4px", textTransform: "uppercase" }}>
          Request a Locutorium
        </Link>
      </div>

      <div style={{ display: "grid", gap: "1.5rem" }}>
        {tables.length === 0 ? (
          <div className="glass-panel" style={{ padding: "3rem", textAlign: "center" }}>
             <p className="font-ui" style={{ opacity: 0.6, fontSize: "1.2rem", fontStyle: "italic", margin: 0 }}>
               The cloisters are empty. No locutoria have been requested today.
             </p>
          </div>
        ) : (
          tables.map((table) => (
            <Link key={table.id} href={`/tables/${table.id}`} className="glass-panel" style={{ padding: "2rem", display: "block", transition: "all 0.2s ease", textDecoration: "none" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "1rem" }}>
                <h2 className="font-game" style={{ fontSize: "1.8rem", margin: 0, color: "var(--foreground)" }}>{table.title}</h2>
                <span className="font-ui" style={{ fontSize: "0.9rem", color: "var(--candle-secondary)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  {table.status === 'playing' ? "In Progress" : "Recruiting"}
                </span>
              </div>
              <p className="font-ui" style={{ opacity: 0.8, lineHeight: 1.6, margin: 0 }}>
                {table.description?.slice(0, 150)}{(table.description?.length || 0) > 150 ? "..." : ""}
              </p>
              <p className="font-game" style={{ fontSize: "0.85rem", opacity: 0.5, marginTop: "1rem" }}>
                Chronicler: {table.quillkeeper || 'Ember'}
              </p>
            </Link>
          ))
        )}
      </div>
    </main>
  );
}
