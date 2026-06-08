import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY, httpOptions: { headers: { 'User-Agent': 'aistudio-build' } } });

async function check() {
  try {
    const response = await ai.models.list();
    for await (const m of response) {
      if (m.name.includes("3.1") || m.name.includes("tts") || m.name.includes("audio") || m.name.includes("flash")) {
        console.log(m.name);
      }
    }
  } catch (e) {
    console.error(e);
  }
}
check();
