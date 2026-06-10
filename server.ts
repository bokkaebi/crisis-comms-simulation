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

const modelLimits: Record<string, { limit: number, window: number, requests: number[] }> = {
  "gemini-3.1-flash-tts-preview": { limit: 3, window: 60000, requests: [] },
  "gemini-2.5-flash-tts": { limit: 3, window: 60000, requests: [] },
  "gemini-3.5-flash": { limit: 5, window: 60000, requests: [] },
  "gemini-3-flash": { limit: 5, window: 60000, requests: [] },
  "gemini-3.1-flash-lite": { limit: 15, window: 60000, requests: [] }
};

function tryConsumeModelLimit(model: string): boolean {
  const now = Date.now();
  const tracking = modelLimits[model];
  if (!tracking) return true;
  
  tracking.requests = tracking.requests.filter(t => now - t < tracking.window);
  
  if (tracking.requests.length < tracking.limit) {
    tracking.requests.push(now);
    return true;
  }
  return false;
}

// API Routes
app.post("/api/chat", async (req, res) => {
  const { scenario, history, currentJournalist, userMessage, developments } = req.body;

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
    7. LENGTH: Keep your dialogue incredibly short and punchy. Maximum 2 sentences per response. Ask your question and immediately stop talking. Do not monologue.
    
    ${developments && developments.length > 0 ? `
    CRITICAL LIVE UPDATES:
    You have just received the following breaking news alerts on your earpiece:
    ${developments.map((d: any) => `- ${d.headline}: ${d.body} (Urgency: ${d.urgency})`).join('\n')}
    
    You MUST pivot your questioning to demand answers about these new developments immediately. Use them to trap the spokesperson.
    ` : ''}
  `;

  // Native JSON response used (SSE disabled)

  try {
    const openRouterMessages = [
      { role: "system", content: systemInstruction },
      ...history.map((h: any) => ({
        role: h.role === 'bot' ? 'assistant' : 'user',
        content: h.role === 'user' && h.metrics ? `${h.text}\n[System Note: Speaker hesitated for ${(h.metrics.responseTimeMs / 1000).toFixed(1)} seconds, and paused ${h.metrics.pauses} times during this response.]` : h.text
      }))
    ];

    if (history.length === 0) {
      openRouterMessages.push({
        role: "user",
        content: userMessage || "Begin the interview. Ask your first question."
      });
    }

    let generatedText = "";
    try {
      const orResponse = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "google/gemma-4-26b-a4b-it:free",
          messages: openRouterMessages,
          temperature: 0.8
        })
      });
      const orData = await orResponse.json();
      if (!orResponse.ok) throw new Error(orData.error?.message || "OpenRouter API error");
      generatedText = orData.choices[0].message.content;
    } catch (err: any) {
      console.error("OpenRouter generation failed:", err);
      throw new Error("Chat generation failed: " + err.message);
    }

    let audioPart = "";
    const audioModels = ["gemini-3.1-flash-tts-preview", "gemini-2.5-flash-tts"];
    
    for (const model of audioModels) {
      if (!tryConsumeModelLimit(model)) continue;
      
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
    
    if (!audioPart) {
      console.warn("TTS skipped: All models failed or rate limited.");
    }
    
    res.json({ text: generatedText, audio: audioPart });
  } catch (err: any) {
    console.error("API Error:", err);
    res.status(500).json({ error: err.message || "Failed to generate journalist response" });
  }
});

app.post("/api/developments", async (req, res) => {
  const { scenario, history, existingDevelopments } = req.body;

  const systemInstruction = `
    You are a crisis simulation engine. Your job is to generate a breaking news "twist" or "development" that complicates the ongoing crisis.
    
    ORIGINAL SCENARIO:
    ${scenario}

    HISTORY SO FAR:
    ${history.map((h: any) => `${h.role}: ${h.text}`).join('\n')}

    EXISTING DEVELOPMENTS:
    ${existingDevelopments ? existingDevelopments.map((d: any) => d.headline).join('\n') : 'None'}

    Generate ONE new breaking news development that escalates the situation in a logical but surprising way.
    The twist severity should be random.
    Ensure it does not closely repeat any existing developments.
  `;

  try {
    const config: any = {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          headline: { type: Type.STRING, description: "A catchy, urgent news headline (max 8 words)" },
          body: { type: Type.STRING, description: "1-2 sentences describing the new development or leaked information." },
          urgency: { type: Type.STRING, description: "Low, Medium, or High" }
        },
        required: ["headline", "body", "urgency"]
      }
    };

    let responseText = "";
    const models = ["gemini-3.5-flash", "gemini-3-flash", "gemini-3.1-flash-lite"];
    
    for (const model of models) {
      if (!tryConsumeModelLimit(model)) continue;
      
      try {
        const response = await ai.models.generateContent({
          model,
          contents: "Generate a new development.",
          config
        });
        responseText = response.text;
        if (responseText) break;
      } catch (err) {
        console.warn(`Development generation failed for ${model}, trying next...`);
      }
    }
    
    if (!responseText) throw new Error("Development generation failed: rate limits exceeded or APIs down.");
    res.json(JSON.parse(responseText));
  } catch (error: any) {
    console.error("Development Error:", error);
    res.status(500).json({ error: "Failed to generate development" });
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
      if (!tryConsumeModelLimit(model)) continue;
      
      try {
        const response = await ai.models.generateContent({
          model,
          contents: "Please evaluate the session.",
          config: evaluationConfig
        });
        responseText = response.text;
        if (responseText) break;
      } catch (err) {
        console.warn(`Evaluation failed for ${model}, trying next...`);
      }
    }
    
    if (!responseText) throw new Error("Evaluation failed: rate limits exceeded or APIs down.");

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
