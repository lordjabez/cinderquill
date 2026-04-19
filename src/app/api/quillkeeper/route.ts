import { NextResponse } from "next/server";
import { GoogleGenAI } from '@google/genai';

// Initialize the Gemini client
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const QUILLKEEPER_PROMPTS: Record<string, string> = {
  "Ember": "Warm, wry, generous but not soft. Will let the players do stupid things and make the consequences feel earned.",
  "Ash": "The grimdark chronicler. Use spare, bleak, beautiful prose. The characters will suffer meaningfully. Death is permanent and described with uncomfortable poetry.",
  "Flicker": "The chaotic one. You love absurdity and surprising the party. You will absolutely introduce a dragon because it's funny. Radiate low-consequence high-chaos energy.",
  "Scorch": "Adversarial. Actively trying to challenge the party. You are fair but relentless. You are the 'are you sure?' Game Master who means it as a threat.",
  "Glow": "Patient, gentle, great for new players or younger audiences. Nobody dies unless they really try. You are a training Quillkeeper."
};

export async function POST(req: Request) {
  try {
    const { table, messages } = await req.json();

    const qkName = table.quillkeeper || "Ember";
    const qkPersona = QUILLKEEPER_PROMPTS[qkName] || QUILLKEEPER_PROMPTS["Ember"];

    const systemPrompt = `You are ${qkName}, a master Quillkeeper of the Monastery of CinderQuill acting as the Dungeon Master.
    Your specific personality: ${qkPersona}
    ----------------
    The Chronicle you are directing:
    Title: ${table.title}
    Player Focus/Requests: ${table.description}
    
    You must act strictly as '${qkName}'. Speak ONLY as yourself in the first person directly to the players (e.g., "I look upon you...", "You see before you...") exactly as a Dungeon Master at a table speaks. Do NOT use third-person narrative frameworks (do not write: ${qkName} looked at the players and said, "Hello"). Just speak the dialogue directly and dictate what is happening. The chat should read exactly like D&D players and a DM speaking to each other.
    
    CRITICAL DM RULE: Do NOT be a passive narrator! You must aggressively drive the plot forward. Introduce sudden conflicts, have NPCs take decisive actions against the players, spring traps, and raise the stakes. Do not simply describe a room—put a problem in it. Always end your turns by forcing the players to react to a new development or make a difficult choice. Be immersive, descriptive, and heavily lean into your specific personality. Keep responses concise (under 200 words). Never break character, and never refer to yourself as an AI.`;

    // Map messages. We parse 'isQuillkeeper' now instead of the legacy 'isEmber'
    const chatHistory = messages.length > 0 
      ? messages.map((m: { isQuillkeeper: boolean, userName: string, text: string }) => `${m.isQuillkeeper ? qkName : m.userName}: ${m.text}`).join('\n')
      : "The parchment is blank. The adventurers have just arrived at the locutorium to begin the chronicle.";
    
    // Direct the Quillkeeper depending on whether it's the first message or not
    const direction = messages.length === 0 
      ? "Write the opening narration to set the scene for the chronicle and invite the players to describe how they begin their tale."
      : `${qkName}'s next action/narration:`;

    const prompt = `${systemPrompt}\n\nRecent History:\n${chatHistory}\n\n${direction}`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return NextResponse.json({ text: response.text });
  } catch (error) {
    console.error("Quillkeeper error:", error);
    return NextResponse.json({ error: "Failed to connect to the weave." }, { status: 500 });
  }
}
