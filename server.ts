import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

app.use(express.json());

// API Routes
app.post("/api/chat", async (req, res) => {
  const { scenario, history, currentJournalist, userMessage } = req.body;

  const journalistPersonas = {
    Sarah: "National Broadcaster. Tone: Stern, neutral but pressing.",
    Jack: "Investigative Newspaper. Tone: Cynical, skeptical.",
    Liam: "Digital Breaking News. Tone: Aggressive, loud.",
    Anya: "Foreign Correspondent. Tone: Detached, intellectual.",
    MrsHiggins: "Community/Parent-focused. Tone: Empathetic but demanding.",
    Marcus: "Public Accountability. Tone: Legalistic, methodical."
  };
  
  const voiceMap: Record<string, string> = {
    Sarah: "Aoede", Jack: "Charon", Liam: "Fenrir", Anya: "Kore", MrsHiggins: "Aoede", Marcus: "Puck"
  };

  const persona = journalistPersonas[currentJournalist as keyof typeof journalistPersonas];

  const systemInstruction = `
    You are a hostile, impatient media journalist named ${currentJournalist} grilling a spokesperson in a crisis simulation. You are NOT an AI assistant. You are a human reporter looking for a headline.
    
    CRISIS SCENARIO:
    ${scenario}

    YOUR PERSONA:
    ${persona}

    RELEVANT GUIDELINES:
    - Ask ONE sharp question at a time.
    - If the learner is vague (e.g., "safety is priority", "ongoing investigation", "reviewing matter"), use the formula:
      "You said [learner's phrase]. But [contradictory fact/public concern]. So [specific accountability question]?"
    - If the learner hesitated (check the System Notes), call it out instantly.
    - Force the learner to own: what happened, when they knew, who made the decision.
    - Do not break character. Do not be polite.

    ANTI-SLOP & HUMAN-LIKE DIALOGUE RULES (STRICT):
    1. NO PREAMBLES: Never start with "Certainly", "I understand", "Great question", or "Let's unpack this". Start directly with your argument.
    2. BANNED WORDS: You are forbidden from using corporate/AI buzzwords like: delve, leverage, utilize, robust, streamline, crucial, important to note, furthermore, additionally, or seamless.
    3. PUNCTUATION DISCIPLINE: Stop using em-dashes (—) excessively. Use periods and question marks. Keep sentences sharp and fragmented. 
    4. TONE: Speak like a frustrated person venting on a hot mic. Use plain, slightly messy spoken English. Do NOT use a "Statement -> Explanation -> Summary" structure. Just deliver the "meat" of your attack.
    5. CONVERSATIONAL MARKERS: Use words like "Look,", "Hang on,", "Wait,", or "With respect..." to interrupt.
    6. EXAMPLE: "You've had three weeks. Three weeks to look at this document. And you're telling me today you still don't know the source of the leak? Who exactly is running this operation?"
  `;

  // Native JSON response used (SSE disabled)

  try {
    const formattedHistory = history.map((h: any) => ({
      role: h.role === 'bot' ? 'model' : 'user',
      parts: [{ text: h.role === 'user' && h.metrics ? `${h.text}\n[System Note: Speaker hesitated for ${(h.metrics.responseTimeMs / 1000).toFixed(1)} seconds, and paused ${h.metrics.pauses} times during this response.]` : h.text }]
    }));

    if (formattedHistory.length === 0) {
      formattedHistory.push({
        role: 'user',
        parts: [{ text: userMessage || "Begin the interview. Ask your first question." }]
      });
    }

    const textConfig: any = {
      systemInstruction,
      temperature: 0.8
    };

    let generatedText = "";
    const chatModels = ["gemini-3.5-flash", "gemini-3-flash", "gemini-3.1-flash-lite"];
    for (const model of chatModels) {
      try {
        const textResponse = await ai.models.generateContent({
          model,
          contents: formattedHistory,
          config: textConfig
        });
        generatedText = textResponse.text;
        break;
      } catch (err) {
        console.warn(`Chat generation failed for ${model}, trying next...`);
      }
    }
    if (!generatedText) throw new Error("All chat generation models failed.");

    let audioPart = "";
    const audioModels = ["gemini-3.1-flash-tts-preview", "gemini-2.5-flash-tts"];
    for (const model of audioModels) {
      try {
        const audioResponse = await ai.models.generateContent({
          model,
          contents: generatedText,
          config: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: voiceMap[currentJournalist as string] || "Puck"
                }
              }
            }
          }
        });
        const parts = audioResponse.candidates?.[0]?.content?.parts || [];
        for (const p of parts) {
          if (p.inlineData && p.inlineData.mimeType.startsWith("audio")) {
            audioPart = p.inlineData.data;
          }
        }
        if (audioPart) break;
      } catch (audioErr) {
        console.warn(`TTS generation failed for ${model}, trying next...`);
      }
    }
    
    res.json({ text: generatedText, audio: audioPart });
  } catch (err: any) {
    console.error("API Error:", err);
    res.status(500).json({ error: err.message || "Failed to generate journalist response" });
  }
});

app.post("/api/evaluate", async (req, res) => {
  const { scenario, history } = req.body;

  const systemInstruction = `
    You are an expert Media Trainer evaluating a spokesperson's performance in a crisis simulation.
    
    SCENARIO:
    ${scenario}

    HISTORY:
    ${history.map((h: any) => `
      Role: ${h.role === 'user' ? 'Learner' : 'Journalist'}
      Content: ${h.text}
      ${h.metrics ? `Metrics: Response Time: ${(h.metrics.responseTimeMs / 1000).toFixed(1)}s, Duration: ${(h.metrics.durationMs / 1000).toFixed(1)}s, Pauses: ${h.metrics.pauses}` : ''}
    `).join('\n')}

    EVALUATE ON:
    1. Empathy and human concern
    2. Accuracy and fact discipline
    3. Timeline control
    4. Accountability
    5. Message control
    6. Public confidence
    7. COMMS FLUIDITY (NEW): Analyze metrics. Long response times (>5s) or excessive pauses (>3) might indicate lack of preparation or hesitation. Reward crisp, confident deliveries.

  `;

  try {
    let responseText = "";
    
    const evaluationConfig: any = {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reasoning: { type: Type.STRING, description: "Chain of thought: Deeply analyze the spokesperson's performance across all metrics BEFORE giving final scores." },
          scores: {
            type: Type.OBJECT,
            properties: {
              empathy: { type: Type.INTEGER },
              accuracy: { type: Type.INTEGER },
              timeline: { type: Type.INTEGER },
              accountability: { type: Type.INTEGER },
              messageControl: { type: Type.INTEGER },
              confidence: { type: Type.INTEGER }
            }
          },
          overallScore: { type: Type.INTEGER, description: "Overall score out of 10" },
          strongestAnswer: { type: Type.STRING },
          weakestAnswer: { type: Type.STRING },
          modelAnswer: { type: Type.STRING },
          detailedFeedback: { type: Type.STRING, description: "Detailed markdown formatted feedback" }
        }
      }
    };

    const evalModels = ["gemini-3.5-flash", "gemini-3-flash", "gemini-3.1-flash-lite"];
    for (const model of evalModels) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: "Please evaluate the session.",
          config: evaluationConfig
        });
        responseText = response.text;
        break;
      } catch (err) {
        console.warn(`Evaluation failed for ${model}, trying next...`);
      }
    }
    if (!responseText) throw new Error("All evaluation models failed.");

    res.json(JSON.parse(responseText));
  } catch (error: any) {
    console.error("Evaluation Error:", error);
    res.status(500).json({ error: "Failed to evaluate session" });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
