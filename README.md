<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Crisis-Comm Simulator 🎙️

Welcome to the **Crisis-Comm Simulator**! This is a web-based training prototype designed to help media personnel practice responding to high-pressure press conferences and hostile journalism. You will step into the role of a National Day Parade (NDP) committee spokesperson and face AI-generated journalists who will pressure you with difficult questions.

---

## 🚀 Getting Started Guide

If you are new to web development or Node.js, follow this simple step-by-step guide to get the simulator running on your computer.

### Step 1: Prerequisites
You will need to install **Node.js** (which comes with `npm`, the Node Package Manager).
- Download and install the "LTS" (Long Term Support) version of Node.js from [nodejs.org](https://nodejs.org/).

### Step 2: Get a Gemini API Key
This simulator relies on Google's Gemini AI to generate the journalists' questions and evaluate your final performance.
1. Go to [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Sign in with your Google account.
3. Click **"Get API key"** and create a new key. Copy this text somewhere safe.

### Step 3: Setup the Project
1. Open your computer's terminal (or command prompt) and navigate to this project folder.
2. Install the necessary project dependencies by running:
   ```bash
   npm install
   ```
3. Look for a file named `.env.example` in this folder. Rename it to `.env` (or simply create a new file named `.env` in the same directory).
4. Open the `.env` file in any text editor and paste your API key like this (replace the placeholder text with your actual key):
   ```env
   GEMINI_API_KEY=your_copied_api_key_here
   ```

### Step 4: Run the Application
1. In your terminal, start the local server by running:
   ```bash
   npm run dev
   ```
2. The terminal will display a local link (usually `http://localhost:3000`). 
3. Hold `Ctrl` (or `Cmd` on Mac) and click that link, or copy and paste it into your web browser.
4. **You're all set!** Follow the on-screen instructions to select a role and start your first crisis simulation. 

> **Note:** Ensure your web browser has microphone permissions enabled when prompted, so you can use the real-time voice recording features!
