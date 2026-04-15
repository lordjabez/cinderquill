import Link from "next/link";
import styles from "./page.module.css";

export default function Home() {
  return (
    <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem" }}>
      <div className="glass-panel" style={{ maxWidth: "600px", width: "100%", padding: "4rem 2rem", textAlign: "center", position: "relative", overflow: "hidden" }}>
        {/* Soft candlelight ambient glow effect */}
        <div style={{ position: "absolute", top: "-10%", left: "50%", transform: "translateX(-50%)", width: "200px", height: "100px", background: "radial-gradient(ellipse at center, var(--candle-glow) 0%, transparent 70%)", filter: "blur(20px)", opacity: 0.6 }} />
        
        <h1 className="font-game" style={{ fontSize: "4rem", margin: "0 0 1rem 0", background: "linear-gradient(to bottom, #fff, var(--foreground))", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", textShadow: "0 4px 20px rgba(226, 177, 76, 0.1)" }}>
          CinderQuill
        </h1>
        <p className="font-ui" style={{ fontSize: "1.1rem", color: "var(--foreground)", opacity: 0.8, lineHeight: 1.6, marginBottom: "3rem" }}>
          Walk the cloisters. Take a seat at an ink-stained desk within an echoing stone cell. The Order of Quillkeepers awaits to document your great deeds.
        </p>
        
        <Link 
          href="/login" 
          className="font-game candle-glow" 
          style={{ 
            display: "inline-block", 
            padding: "1rem 2.5rem", 
            fontSize: "1.2rem", 
            background: "rgba(226, 177, 76, 0.05)", 
            border: "1px solid rgba(226, 177, 76, 0.4)", 
            color: "var(--candle-secondary)", 
            borderRadius: "4px", 
            textTransform: "uppercase", 
            letterSpacing: "0.1em",
            transition: "all 0.3s ease"
          }}
        >
          Enter the Monastery
        </Link>
      </div>
    </main>
  );
}
