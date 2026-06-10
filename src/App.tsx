import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import Papa from "papaparse";
import { 
  Mic2, 
  Users, 
  AlertCircle, 
  ChevronRight, 
  Send, 
  BarChart3, 
  RotateCcw, 
  User, 
  History, 
  Newspaper, 
  Globe, 
  Baby, 
  Scale, 
  Tv, 
  ShieldAlert,
  Loader2,
  Download
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type Phase = "roleSelection" | "setup" | "interview" | "evaluating" | "result";

interface UserProfile {
  name: string;
  role: string | null;
}

const ROLES = [
  { id: "chairman", label: "Chairman EXCO", categories: ["all"] },
  { id: "dep_chairman", label: "Deputy Chairman EXCO", categories: ["all"] },
  { id: "strat_comm", label: "Strategic Communications Committee", categories: ["all"] },
  { id: "media_relations", label: "Media Relations Committee", categories: ["all"] },
  { id: "safety", label: "Safety Committee", categories: ["Safety"] },
  { id: "medical", label: "Medical Committee", categories: ["Medical"] },
  { id: "logistics", label: "Logistics Committee", categories: ["Logistics"] },
  { id: "ndppack", label: "NDP Pack Committee", categories: ["NDP Pack"] },
  { id: "multimedia", label: "Multimedia Committee", categories: ["Multimedia"] },
  { id: "show", label: "Show Committee", categories: ["Show"] },
  { id: "showsupport", label: "Show Support Committee", categories: ["Show Support"] },
  { id: "security", label: "Security Committee", categories: ["Security"] },
  { id: "fireworks", label: "Fireworks Committee", categories: ["Fireworks"] },
  { id: "heartlands", label: "Heartlands Committee", categories: ["Heartlands"] },
  { id: "publications", label: "Publications Committee", categories: ["Publications"] },
  { id: "org_sec", label: "Organising Secretary Committee", categories: ["Organising Secretary"] },
];

interface Message {
  role: "user" | "bot";
  text: string;
  journalist?: JournalistKey;
  metrics?: {
    responseTimeMs: number;
    durationMs: number;
    pauses: number;
  };
}

type JournalistKey = "Sarah" | "Jack" | "Liam" | "Anya" | "MrsHiggins" | "Marcus";

interface Journalist {
  name: string;
  org: string;
  icon: any;
  description: string;
}

const JOURNALISTS: Record<JournalistKey, Journalist> = {
  Sarah: { name: "Sarah Miller", org: "National Broadcaster", icon: Tv, description: "Professional, stern, neutral but pressing." },
  Jack: { name: "Jack Thorne", org: "Daily Investigative", icon: Newspaper, description: "Skeptical, cynical, focused on contradictions." },
  Liam: { name: "Liam Voss", org: "NewsFlash Digital", icon: Mic2, description: "Aggressive, fast-paced, seeking soundbites." },
  Anya: { name: "Anya Petrova", org: "Global Network", icon: Globe, description: "Detached, focuses on international reputation." },
  MrsHiggins: { name: "Mrs. Higgins", org: "Community Voice", icon: Baby, description: "Empathetic but demanding on human impact." },
  Marcus: { name: "Marcus Reed", org: "Public Audit Office", icon: Scale, description: "Methodical, focused on accountability and ethics." },
};

const FALLBACK_SCENARIOS = [
  // Safety
  { title: "Seating Gallery Cracks", description: "Whistleblowers shared photos of cracks in the temporary seating galleries. Reassure the 25,000 attendees it is safe.", category: "Safety" },
  { title: "Barrier Collapse", description: "A crowd barrier collapsed during a rehearsal, causing a minor crush. Safety protocols are being questioned.", category: "Safety" },
  { title: "Stage Rigging Fault", description: "A heavy lighting rig partially detached during a practice run. No injuries, but the roof is now off-limits.", category: "Safety" },
  { title: "Electrical Fire", description: "A small electrical fire broke out in the hospitality tent. Evacuation was chaotic and slow.", category: "Safety" },
  // Medical
  { title: "Heat Stroke Crisis", description: "Record heat led to 50+ spectators and 10 participants collapsing. Medical preparedness is under scrutiny.", category: "Medical" },
  { title: "Food Poisoning Outbreak", description: "Dozens of performers have fallen ill with food poisoning after eating provided bento meals.", category: "Medical" },
  { title: "AED Failure", description: "An attendee suffered a cardiac event, but the nearest AED was found to be out of battery. The family is suing.", category: "Medical" },
  { title: "Ambulance Delay", description: "Gridlock around the stadium delayed an ambulance by 20 minutes during a critical emergency.", category: "Medical" },
  // Logistics
  { title: "Logistics Gridlock", description: "A shipping delay has left the stage crew without essential safety components just weeks before the show.", category: "Logistics" },
  { title: "Fuel Leak", description: "A logistics truck leaked fuel across the VIP entrance route, creating a hazard and a PR mess.", category: "Logistics" },
  { title: "Missing Uniforms", description: "3,000 participant uniforms were lost in transit from a factory. They might have to perform in civilian clothes.", category: "Logistics" },
  { title: "Contractor Strike", description: "The primary crane operator company has gone on strike over a pay dispute with the NDP sub-contractor.", category: "Logistics" },
  // NDP Pack
  { title: "NDP Pack Contamination", description: "Reports of expired food items or overheating power banks in distributed packs. Public is calling it a waste.", category: "NDP Pack" },
  { title: "Offensive Slogan", description: "A printing error on the NDP Pack bag looks like a derogatory slur in a certain light. Social media is exploded.", category: "NDP Pack" },
  { title: "Pack Shortage", description: "10,000 people were told to go to Heartland sites for packs, only to find they had run out 10 minutes in.", category: "NDP Pack" },
  { title: "Child Safety Concern", description: "A small whistle in the NDP pack has been flagged as a choking hazard. A recall is being demanded.", category: "NDP Pack" },
  // Multimedia
  { title: "Multimedia Blackout", description: "Live broadcast experienced a 10-minute blackout during the PM's arrival. Speculation of cyber-attack.", category: "Multimedia" },
  { title: "Copyright Lawsuit", description: "A major song used in the show didn't have cleared international broadcast rights. Global stream is blocked.", category: "Multimedia" },
  { title: "Deepfake Hack", description: "The big screens at the stadium were briefly hacked to show a deepfake video of a politician. Security is breached.", category: "Multimedia" },
  { title: "Audio Feedback Loop", description: "A massive screeching audio loop ruined the National Anthem rendition. 5 million viewers heard the mistake.", category: "Multimedia" },
  // Show
  { title: "Stage Lift Failure", description: "Stage lift jammed, leaving 20 performers stranded 3 meters in the air for over an hour.", category: "Show" },
  { title: "Performer Injury", description: "A lead performer fell from a moving float during the finale. It was seen live on national television.", category: "Show" },
  { title: "Script Controversy", description: "A segment of the historical show is being criticized by historians as being highly inaccurate and biased.", category: "Show" },
  { title: "Animal Escapade", description: "An animal used in a segment got spooked and ran into the seating gallery. Mass panic ensued.", category: "Show" },
  // Show Support
  { title: "Show Support Allegation", description: "Leaked emails suggest volunteer staff were denied hydration and breaks during 8-hour shifts.", category: "Show Support" },
  { title: "Volunteer Resignation", description: "A whole team of 50 volunteers resigned in protest over the 'toxic' attitude of a senior IC.", category: "Show Support" },
  { title: "Inadequate Training", description: "A Show Support member provided wrong directions, leading a disabled spectator into a dangerous area.", category: "Show Support" },
  { title: "Uniform Shortage", description: "Support staff were forced to work in the rain without ponchos while VIPs were shielded.", category: "Show Support" },
  // Security
  { title: "VIP Path Security", description: "An investigative reporter found unmonitored access points on a primary VIP transit route.", category: "Security" },
  { title: "Bag Check Bypass", description: "It was discovered that the metal detectors at Gate 4 were actually turned off for the first two hours to 'clear the queue'.", category: "Security" },
  { title: "Credential Theft", description: "A box of 'Access All Areas' passes was stolen. Unauthorized people could be anywhere in the stadium.", category: "Security" },
  { title: "Drone Incursion", description: "A private drone flew within meters of the Red Lions during their descent. No one was caught.", category: "Security" },
  // Fireworks
  { title: "Fireworks Malfunction", description: "A shell detonated at ground level near the platform. Crew are critical. Shrapnel reached public areas.", category: "Fireworks" },
  { title: "Fire Hazard", description: "Late-night firework trials sparked a small blaze on a nearby construction site roof. Residents are scared.", category: "Fireworks" },
  { title: "Dud Shells", description: "Over 30% of the fireworks failed to launch during the climax, leading to a 'failed' show narrative.", category: "Fireworks" },
  { title: "Environmental Complaint", description: "The smoke from the fireworks caused a massive air quality drop in a nearby residential estate.", category: "Fireworks" },
  // Heartlands
  { title: "Heartland Crowd Surge", description: "A Heartland celebration was vastly over-capacity. A stampede led to 15 minor injuries.", category: "Heartlands" },
  { title: "Traffic Chaos", description: "Heartland road closures trapped residents in their homes for 6 hours, leading to angry confrontations with police.", category: "Heartlands" },
  { title: "Noise Pollution", description: "A Heartland site used high-decibel speakers near a hospital. Patients' families are demanding an apology.", category: "Heartlands" },
  { title: "Vandalism of Assets", description: "NDP banners and Heartland installations were vandalized with anti-government slogans overnight.", category: "Heartlands" },
  // Publications
  { title: "Souvenir Printing Error", description: "The Souvenir magazines misidentify a religious symbol. 300,000 copies are already out.", category: "Publications" },
  { title: "Plagiarism Scandal", description: "The main theme song lyrics were found to be heavily plagiarized from a 1980s pop song.", category: "Publications" },
  { title: "Unauthorized Leak", description: "The entire commemorative book was leaked PDF style on a gossip site before the official launch.", category: "Publications" },
  { title: "Ad Controversy", description: "A full-page ad in the program is for a company currently under investigation for money laundering.", category: "Publications" },
  // Organising Secretary
  { title: "Leaked EXCO Minutes", description: "Confidential minutes regarding vendor selection were found in a trash bin. Suggests bias in contractor choice.", category: "Organising Secretary" },
  { title: "Conflict of Interest", description: "An Organising Secretary is found to be a silent director in the tech company that won the ticketing tender.", category: "Organising Secretary" },
  { title: "HR Grievance", description: "A mass grievance has been filed against a senior EXCO member for workplace bullying.", category: "Organising Secretary" },
  { title: "Budget Mismanagement", description: "An internal audit found that $500,000 of contingency funds were spent on 'luxury retreats' for staff.", category: "Organising Secretary" }
];

export default function App() {
  const [phase, setPhase] = useState<Phase>("roleSelection");
  const [userProfile, setUserProfile] = useState<UserProfile>({ name: "", role: null });
  const [scenario, setScenario] = useState("");
  const [history, setHistory] = useState<Message[]>([]);
  const [currentJournalist, setCurrentJournalist] = useState<JournalistKey>("Sarah");
  const [userInput, setUserInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<any>(null);
  const [presetScenarios, setPresetScenarios] = useState<{title: string, description: string, category: string}[]>(FALLBACK_SCENARIOS);
  const [isLoadingScenarios, setIsLoadingScenarios] = useState(true);
  
  const [activeDevelopments, setActiveDevelopments] = useState<{headline: string, body: string, urgency: string}[]>([]);
  const [userTurns, setUserTurns] = useState(0);
  const [isFetchingDevelopment, setIsFetchingDevelopment] = useState(false);


  useEffect(() => {
    const csvUrl = import.meta.env.VITE_GOOGLE_SHEETS_CSV_URL;
    if (!csvUrl) {
      console.log("No CSV URL found, using fallback scenarios");
      setIsLoadingScenarios(false);
      return;
    }

    Papa.parse<{Category: string, Title: string, Description: string}>(csvUrl, {
      download: true,
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const parsed = results.data
          .filter(row => row.Title && row.Description) // Filter empty rows
          .map(row => ({
            title: row.Title,
            description: row.Description,
            category: row.Category || 'Other'
          }));
        
        if (parsed.length > 0) {
          setPresetScenarios(parsed);
        } else {
          console.warn("CSV was empty or invalid, using fallbacks");
        }
        setIsLoadingScenarios(false);
      },
      error: (error) => {
        console.error("Error parsing CSV:", error);
        setIsLoadingScenarios(false);
      }
    });
  }, []);

  const [userScenarios, setUserScenarios] = useState<{title: string, description: string}[]>(() => {
    try {
      const saved = localStorage.getItem('crisis_user_scenarios');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error("Failed to parse saved scenarios", e);
      return [];
    }
  });
  
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [isTimerActive, setIsTimerActive] = useState(false);
  const [showScenarioBrief, setShowScenarioBrief] = useState(true);
  
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let interval: any;
    if (isTimerActive && timeLeft !== null && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prev => (prev !== null ? prev - 1 : null));
      }, 1000);
    } else if (timeLeft === 0 && isTimerActive) {
      setIsTimerActive(false);
      if (phase === "interview") {
        sendMessage(true);
      }
    }
    return () => clearInterval(interval);
  }, [isTimerActive, timeLeft, phase]);

  // Visual Timer Circular Component
  const TimerDisplay = () => {
    if (timeLeft === null) return null;
    const progress = (timeLeft / 60) * 100;
    const isUrgent = timeLeft < 15;
    
    return (
      <div className="flex flex-col items-center justify-center p-4 bg-zinc-900/80 border border-white/5 rounded-2xl backdrop-blur-sm shadow-xl">
        <div className="relative w-16 h-16">
          <svg className="w-full h-full" viewBox="0 0 100 100">
            <circle 
              cx="50" cy="50" r="45" 
              fill="transparent" 
              stroke="currentColor" 
              strokeWidth="8"
              className="text-white/5"
            />
            <motion.circle 
              cx="50" cy="50" r="45" 
              fill="transparent" 
              stroke="currentColor" 
              strokeWidth="8"
              strokeDasharray="282.7"
              animate={{ strokeDashoffset: 282.7 - (282.7 * progress) / 100 }}
              transition={{ duration: 1, ease: "linear" }}
              className={cn(isUrgent ? "text-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]" : "text-orange-500")}
              strokeLinecap="round"
              transform="rotate(-90 50 50)"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className={cn("text-lg font-black font-mono", isUrgent ? "text-red-500 animate-pulse" : "text-white")}>
              {timeLeft}
            </span>
          </div>
        </div>
        <span className="text-[10px] font-bold uppercase tracking-widest mt-2 text-zinc-500">Response Window</span>
      </div>
    );
  };

  const filteredScenarios = presetScenarios.filter(s => {
    if (!userProfile.role) return true;
    const roleConfig = ROLES.find(r => r.id === userProfile.role);
    if (!roleConfig) return true;
    if (roleConfig.categories.includes("all")) return true;
    return roleConfig.categories.includes(s.category);
  });

  const saveCustomScenario = () => {
    if (!scenario.trim()) return;
    const newScenario = {
      title: `Custom Ops: ${new Date().toLocaleDateString()}`,
      description: scenario
    };
    const updated = [newScenario, ...userScenarios];
    setUserScenarios(updated);
    localStorage.setItem('crisis_user_scenarios', JSON.stringify(updated));
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history, isTyping]);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingStartTime, setRecordingStartTime] = useState<number | null>(null);
  const [botFinishedTime, setBotFinishedTime] = useState<number>(Date.now());
  const recognitionRef = useRef<any>(null);
  const speechVolumeRef = useRef<number[]>([]);
  const baseTranscriptRef = useRef("");

  const [isMuted, setIsMuted] = useState(() => localStorage.getItem('crisis_muted') === 'true');
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const nextPlayTimeRef = useRef<number>(0);
  const isMutedRef = useRef(isMuted);

  useEffect(() => {
    isMutedRef.current = isMuted;
    if (isMuted && audioContextRef.current) {
      audioContextRef.current.suspend();
      setIsPlayingAudio(false);
    } else if (!isMuted && audioContextRef.current) {
      audioContextRef.current.resume();
    }
  }, [isMuted]);

  const toggleMute = () => {
    setIsMuted(m => {
      localStorage.setItem('crisis_muted', String(!m));
      return !m;
    });
  };

  const playPCMChunk = (base64: string) => {
    if (isMutedRef.current) return;
    
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }
    const ctx = audioContextRef.current;
    if (ctx.state === 'suspended') ctx.resume();

    const binaryString = window.atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
    
    const float32Data = new Float32Array(bytes.length / 2);
    const dataView = new DataView(bytes.buffer);
    for (let i = 0; i < float32Data.length; i++) {
      float32Data[i] = dataView.getInt16(i * 2, true) / 32768.0;
    }

    const audioBuffer = ctx.createBuffer(1, float32Data.length, 24000);
    audioBuffer.getChannelData(0).set(float32Data);

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);

    if (nextPlayTimeRef.current < ctx.currentTime) {
      nextPlayTimeRef.current = ctx.currentTime;
    }
    source.start(nextPlayTimeRef.current);
    nextPlayTimeRef.current += audioBuffer.duration;
    
    setIsPlayingAudio(true);
    
    source.onended = () => {
      if (ctx.currentTime >= nextPlayTimeRef.current - 0.1) {
        setIsPlayingAudio(false);
        setBotFinishedTime(Date.now());
        setTimeLeft(60);
        setIsTimerActive(true);
      }
    };
  };

  const Waveform = () => (
    <div className="flex items-center gap-[2px] h-3 ml-2">
      <motion.div animate={{ height: [4, 10, 4] }} transition={{ repeat: Infinity, duration: 0.8, ease: "easeInOut" }} className="w-1 bg-orange-500 rounded-full" />
      <motion.div animate={{ height: [8, 14, 8] }} transition={{ repeat: Infinity, duration: 0.8, ease: "easeInOut", delay: 0.2 }} className="w-1 bg-orange-500 rounded-full" />
      <motion.div animate={{ height: [6, 12, 6] }} transition={{ repeat: Infinity, duration: 0.8, ease: "easeInOut", delay: 0.4 }} className="w-1 bg-orange-500 rounded-full" />
    </div>
  );

  useEffect(() => {
    // Initialize Web Speech API
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;

      recognitionRef.current.onresult = (event: any) => {
        let currentTranscript = "";
        for (let i = 0; i < event.results.length; ++i) {
          currentTranscript += event.results[i][0].transcript;
        }
        setUserInput(baseTranscriptRef.current + currentTranscript);
        // Track pauses: if result is final, record a timestamp
        if (event.results[event.results.length - 1].isFinal) {
           speechVolumeRef.current.push(Date.now());
        }
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error("Speech Recognition Error", event.error);
        setErrorMsg(`Microphone error: ${event.error}`);
        setIsRecording(false);
      };

      recognitionRef.current.onend = () => {
        setIsRecording(false);
      };
    }
  }, []);

  // Native Web Speech API removed in favor of Gemini SSE Audio Streaming

  const toggleRecording = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
    } else {
      baseTranscriptRef.current = userInput ? userInput + " " : ""; 
      if (!recordingStartTime) setRecordingStartTime(Date.now());
      speechVolumeRef.current = [];
      try {
        recognitionRef.current?.start();
        setIsRecording(true);
      } catch (e) {
        console.error("Failed to start speech recognition", e);
      }
    }
  };

  const fetchResponse = async (chatHistory: Message[], journalist: JournalistKey, messageText: string, scenarioText: string, currentDevelopments: any[] = activeDevelopments) => {
    try {
      setIsTyping(true);
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenario: scenarioText,
          history: chatHistory,
          currentJournalist: journalist,
          userMessage: messageText,
          developments: currentDevelopments
        }),
      });

      if (!response.ok) throw new Error("Failed to fetch journalist response");
      
      const data = await response.json();
      
      if (data.error) throw new Error(data.error);

      setHistory([...chatHistory, { role: "bot", text: data.text, journalist }]);
      setIsTyping(false);

      if (data.audio) {
        playPCMChunk(data.audio);
      } else {
        setBotFinishedTime(Date.now());
        setTimeLeft(60);
        setIsTimerActive(true);
      }
    } catch (error: any) {
      console.error(error);
      setErrorMsg(error.message || "Connection error.");
      setIsTyping(false);
    }
  };

  const startSimulation = async (selectedScenario?: string) => {
    const finalScenario = selectedScenario || scenario;
    if (!finalScenario) return;
    setScenario(finalScenario);
    setPhase("interview");
    
    setHistory([]);
    setActiveDevelopments([]);
    setUserTurns(0);
    await fetchResponse([], "Sarah", "Begin the interview.", finalScenario, []);
  };

  const sendMessage = async (isTimeout = false) => {
    if ((!userInput.trim() && !isTimeout) || isTyping) return;

    setIsTimerActive(false);
    setTimeLeft(null);

    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
    }

    const currentMessage = isTimeout ? (userInput.trim() || "[No response / Timeout]") : userInput;
    const now = Date.now();
    const metrics = {
      responseTimeMs: recordingStartTime ? recordingStartTime - botFinishedTime : now - botFinishedTime,
      durationMs: recordingStartTime ? now - recordingStartTime : 0,
      pauses: speechVolumeRef.current.length > 1 ? speechVolumeRef.current.length - 1 : 0
    };

    const newHistory = [...history, { role: "user", text: currentMessage, metrics } as Message];
    setHistory(newHistory);
    
    const nextTurn = userTurns + 1;
    setUserTurns(nextTurn);
    
    let currentDevelopments = activeDevelopments;
    const shouldFetchFirst = nextTurn >= 3 && currentDevelopments.length === 0;
    const shouldFetchSecond = nextTurn >= 6 && currentDevelopments.length === 1;
    
    if (shouldFetchFirst || shouldFetchSecond) {
      setIsFetchingDevelopment(true);
      try {
        const res = await fetch("/api/developments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            scenario,
            history: newHistory,
            existingDevelopments: currentDevelopments
          }),
        });
        if (res.ok) {
          const newDev = await res.json();
          if (newDev.headline) {
            currentDevelopments = [...currentDevelopments, newDev];
            setActiveDevelopments(currentDevelopments);
          }
        }
      } catch (e) {
        console.error("Failed to fetch development", e);
      } finally {
        setIsFetchingDevelopment(false);
      }
    }

    setUserInput("");
    setIsTyping(true);
    setErrorMsg(null);
    setRecordingStartTime(null);
    
    // Stop any existing playing audio from the bot
    if (audioContextRef.current && isPlayingAudio) {
      audioContextRef.current.suspend();
      setIsPlayingAudio(false);
      audioContextRef.current = null; // Fresh context
      nextPlayTimeRef.current = 0;
    }

    const keys = Object.keys(JOURNALISTS) as JournalistKey[];
    const nextJournalist = keys[Math.floor(Math.random() * keys.length)];
    setCurrentJournalist(nextJournalist);

    await fetchResponse(newHistory, nextJournalist, currentMessage, scenario, currentDevelopments);
  };

  const startEvaluation = async () => {
    setPhase("evaluating");
    setErrorMsg(null);
    try {
      const response = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenario, history }),
      });
      if (!response.ok) throw new Error("Evaluation failed to generate");
      const data = await response.json();
      setEvaluation(data);
      setPhase("result");
    } catch (error: any) {
      console.error(error);
      setErrorMsg(error.message || "Failed to complete evaluation.");
      setPhase("interview");
    }
  };

  const downloadTranscript = () => {
    if (!evaluation) return;
    
    let content = `# Crisis-Comm Simulation Transcript\n\n`;
    content += `**Scenario:** ${scenario}\n\n`;
    content += `**Overall Score:** ${evaluation.overallScore}/10\n\n`;
    
    content += `## Competency Scores\n`;
    Object.entries(evaluation.scores).forEach(([key, val]) => {
      content += `- **${key.replace(/([A-Z])/g, ' $1').trim()}**: ${val}%\n`;
    });
    
    content += `\n## Detailed Feedback\n`;
    content += `**Strongest Moment:** ${evaluation.strongestAnswer}\n\n`;
    content += `**Weakest Moment:** ${evaluation.weakestAnswer}\n\n`;
    content += `**Recommended Strategy:** ${evaluation.modelAnswer}\n\n`;
    content += `${evaluation.detailedFeedback}\n\n`;

    content += `## Chat Transcript\n`;
    history.forEach(msg => {
      const role = msg.role === 'user' ? 'You (Spokesperson)' : `${JOURNALISTS[msg.journalist!].name} (${JOURNALISTS[msg.journalist!].org})`;
      content += `**${role}**:\n${msg.text}\n\n`;
    });

    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Crisis_Comm_Simulation_${new Date().toISOString().split('T')[0]}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const reset = () => {
    setPhase("roleSelection");
    setScenario("");
    setHistory([]);
    setEvaluation(null);
    setTimeLeft(null);
    setIsTimerActive(false);
  };

  return (
    <div className="min-h-screen bg-[#0a0a0b] text-[#e4e4e7] font-sans selection:bg-orange-500/30">
      {/* Background Decor */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none opacity-20">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-orange-950/30 rounded-full blur-[120px]" />
        <div className="absolute -bottom-[10%] -right-[10%] w-[40%] h-[40%] bg-blue-950/30 rounded-full blur-[120px]" />
      </div>

      <header className="relative z-10 border-b border-white/5 bg-black/40 backdrop-blur-md px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-orange-600 rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(234,88,12,0.4)]">
            <ShieldAlert className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight uppercase italic font-mono">Crisis-Comm <span className="text-orange-500">v1.0</span></h1>
            <p className="text-[10px] text-zinc-500 uppercase tracking-[0.2em] font-mono">Secure Media Training Simulation</p>
          </div>
          {userProfile.role && (
            <div className="hidden md:flex items-center gap-2 ml-4 pl-4 border-l border-white/10">
              <div className="w-6 h-6 rounded-full bg-zinc-800 flex items-center justify-center">
                <User className="w-3 h-3 text-orange-500" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-zinc-300 leading-none truncate max-w-[120px] sm:max-w-[200px]">{userProfile.name}</p>
                <p className="text-[8px] text-orange-500 uppercase tracking-tighter">{ROLES.find(r => r.id === userProfile.role)?.label}</p>
              </div>
            </div>
          )}
        </div>
        <div className="flex items-center gap-4">
          <button onClick={toggleMute} className="text-xs font-bold uppercase tracking-wider text-zinc-400 hover:text-white transition-colors flex items-center gap-2">
            {isMuted ? "🔇 Muted" : "🔊 Audio On"}
          </button>
          {phase === "interview" && (
            <button 
              onClick={startEvaluation}
              className="flex items-center gap-2 px-4 py-2 bg-red-600/10 hover:bg-red-600/20 border border-red-500/30 text-red-400 text-xs font-bold uppercase tracking-wider rounded-md transition-all"
            >
              <AlertCircle className="w-4 h-4" />
              End Session & Evaluate
            </button>
          )}
        </div>
      </header>

      <main className="relative z-10 max-w-7xl mx-auto p-6 md:p-10 min-h-[calc(100vh-80px)] flex flex-col">
        <AnimatePresence mode="wait">
          {phase === "roleSelection" && (
            <motion.div 
              key="roleSelection"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="max-w-2xl mx-auto w-full space-y-8 py-10"
            >
              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-orange-600 rounded-2xl flex items-center justify-center mx-auto shadow-[0_0_30px_rgba(234,88,12,0.3)] mb-6">
                  <User className="w-10 h-10 text-white" />
                </div>
                <h2 className="text-3xl font-black tracking-tight">Identity Authentication</h2>
                <p className="text-zinc-500">Please establish your credentials and role in the NDP Committee.</p>
              </div>

              <div className="bg-zinc-900/50 border border-white/5 rounded-3xl p-8 space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Official Name</label>
                  <input 
                    value={userProfile.name}
                    onChange={(e) => setUserProfile(p => ({ ...p, name: e.target.value }))}
                    placeholder="Enter your full name..."
                    maxLength={50}
                    className="w-full bg-zinc-950 border border-white/10 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-orange-500 outline-none transition-all"
                  />
                </div>

                <div className="space-y-3">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">NDP Committee Role</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {ROLES.map(role => (
                      <button
                        key={role.id}
                        onClick={() => setUserProfile(p => ({ ...p, role: role.id }))}
                        className={cn(
                          "px-4 py-3 rounded-xl border text-left text-xs font-bold transition-all",
                          userProfile.role === role.id 
                            ? "bg-orange-600 border-orange-500 text-white shadow-[0_0_15px_rgba(234,88,12,0.2)]" 
                            : "bg-zinc-950 border-white/10 text-zinc-400 hover:border-white/20"
                        )}
                      >
                        {role.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => setPhase("setup")}
                  disabled={!userProfile.name.trim() || !userProfile.role}
                  className="w-full py-4 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white font-black uppercase tracking-[0.1em] rounded-xl transition-all shadow-[0_0_20px_rgba(234,88,12,0.2)]"
                >
                  Authorized Entry
                </button>
              </div>
            </motion.div>
          )}

          {phase === "setup" && (
            <motion.div 
              key="setup"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-3xl mx-auto w-full space-y-10 py-10"
            >
              <div className="space-y-4">
                <h2 className="text-4xl md:text-5xl font-extrabold tracking-tighter">Prepare for the <span className="text-orange-500 underline decoration-2 underline-offset-8">Crisis.</span></h2>
                <p className="text-zinc-400 text-lg">Select a simulation scenario or define your own. The press is waiting in the briefing room.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {isLoadingScenarios ? (
                  <div className="col-span-full py-10 flex flex-col items-center justify-center text-zinc-500">
                    <Loader2 className="w-8 h-8 animate-spin mb-4 text-orange-500" />
                    <p>Loading latest scenarios from Google Sheets...</p>
                  </div>
                ) : filteredScenarios.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => startSimulation(s.description)}
                    className="group relative p-6 bg-zinc-900/50 hover:bg-zinc-800/50 border border-white/5 hover:border-orange-500/50 text-left rounded-xl transition-all h-full flex flex-col justify-between overflow-hidden"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="w-8 h-8 bg-zinc-800 rounded flex items-center justify-center group-hover:bg-orange-600 transition-colors">
                          <Users className="w-4 h-4" />
                        </div>
                        <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-600 px-2 py-0.5 border border-white/5 rounded-full">{s.category}</span>
                      </div>
                      <h3 className="font-bold text-lg">{s.title}</h3>
                      <p className="text-zinc-500 text-sm line-clamp-3">{s.description}</p>
                    </div>
                    <div className="mt-6 flex items-center text-xs font-bold uppercase tracking-widest text-orange-500">
                      Dispatch <ChevronRight className="w-4 h-4 ml-1" />
                    </div>
                  </button>
                ))}
              </div>

              {userScenarios.length > 0 && (
                <div className="space-y-4 pt-4">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-500 flex items-center gap-2">
                    <History className="w-3 h-3" /> Your Private Library
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {userScenarios.map((s, i) => (
                      <button
                        key={i}
                        onClick={() => startSimulation(s.description)}
                        className="group p-6 bg-orange-950/5 hover:bg-orange-950/10 border border-orange-500/10 hover:border-orange-500/30 text-left rounded-xl transition-all"
                      >
                        <div className="space-y-3">
                          <h3 className="font-bold text-sm text-orange-400">{s.title}</h3>
                          <p className="text-zinc-500 text-xs line-clamp-2 italic">"{s.description}"</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-4 pt-6 mt-6 border-t border-white/5">
                <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-500">Custom Workshop</h3>
                <div className="relative">
                  <textarea
                    value={scenario}
                    onChange={(e) => setScenario(e.target.value)}
                    placeholder="Describe a specific NDP crisis scenario (e.g. A whistleblower has exposed policy documents...)"
                    maxLength={1000}
                    className="w-full h-32 bg-zinc-950 border border-white/10 rounded-xl p-4 focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500 outline-none transition-all placeholder:text-zinc-700 resize-none"
                  />
                  <div className="absolute bottom-4 right-4 flex gap-2">
                    <button
                      onClick={saveCustomScenario}
                      disabled={!scenario.trim()}
                      className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider rounded-lg transition-all flex items-center gap-2"
                    >
                      Save to Library
                    </button>
                    <button
                      onClick={() => startSimulation()}
                      disabled={!scenario.trim()}
                      className="px-6 py-2 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 disabled:hover:bg-orange-600 text-white font-bold rounded-lg transition-all flex items-center gap-2 shadow-[0_0_15px_rgba(234,88,12,0.2)]"
                    >
                      Initialize Mission <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {phase === "interview" && (
            <motion.div 
              key="interview"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full flex flex-col lg:flex-row gap-8"
            >
              {/* Main Press Room */}
              <div className="w-full lg:flex-1 flex flex-col h-[65vh] min-h-[500px] lg:h-[75vh] bg-zinc-950/50 border border-white/5 rounded-2xl overflow-hidden shadow-2xl relative">
                {/* Status Bar */}
                <div className="bg-black/60 px-4 py-2 border-b border-white/5 flex items-center justify-between text-[10px] font-mono font-medium tracking-[0.2em] text-zinc-500">
                  <div className="flex items-center gap-4">
                    <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" /> LIVE STREAM</span>
                    <span className="text-zinc-600">|</span>
                    <button 
                      onClick={() => setShowScenarioBrief(!showScenarioBrief)}
                      className={cn("px-2 py-0.5 rounded transition-all", showScenarioBrief ? "bg-orange-600/20 text-orange-400" : "hover:text-zinc-300")}
                    >
                      {showScenarioBrief ? "Hide Briefing" : "Show Briefing"}
                    </button>
                  </div>
                  <div className="flex items-center gap-4">
                    <span>RECORDING ACTIVE</span>
                    <span>{new Date().toLocaleTimeString()}</span>
                  </div>
                </div>

                {errorMsg && (
                  <div className="bg-red-600/20 border-b border-red-500/30 px-4 py-2 text-xs font-bold text-red-400 flex items-center justify-between">
                    <span className="flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {errorMsg}</span>
                    <button onClick={() => setErrorMsg(null)} className="hover:text-red-300 transition-colors uppercase tracking-widest text-[9px]">Dismiss</button>
                  </div>
                )}

                <div className="flex-1 flex overflow-hidden min-h-0">
                  {/* Scenario Brief Panel (Collapsible) */}
                  <AnimatePresence>
                    {showScenarioBrief && (
                      <motion.div
                        initial={{ width: 0, opacity: 0 }}
                        animate={{ width: 280, opacity: 1 }}
                        exit={{ width: 0, opacity: 0 }}
                        className="border-r border-white/5 bg-black/20 overflow-y-auto hidden md:block"
                      >
                        <div className="p-6 space-y-4">
                          <h3 className="text-xs font-bold uppercase tracking-widest text-orange-500">Crisis Scenario Brief</h3>
                          <div className="p-4 bg-zinc-900/50 border border-white/5 rounded-xl">
                            <p className="text-xs leading-relaxed text-zinc-400 font-serif whitespace-pre-wrap break-words">
                              {scenario}
                            </p>
                          </div>
                          <div className="space-y-2">
                             <h4 className="text-[10px] font-bold uppercase tracking-widest text-zinc-600">Your Objective</h4>
                             <ul className="text-[10px] text-zinc-500 space-y-1 list-disc pl-3">
                               <li>Deny generic language</li>
                               <li>Identify human impact</li>
                               <li>Establish clear timelines</li>
                               <li>Own the decision-making</li>
                             </ul>
                          </div>

                          <AnimatePresence>
                            {activeDevelopments.length > 0 && (
                              <motion.div 
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="space-y-3 pt-4 border-t border-white/10"
                              >
                                <h3 className="text-xs font-bold uppercase tracking-widest text-red-500 flex items-center gap-2">
                                  <AlertCircle className="w-3 h-3 animate-pulse" /> Live Updates
                                </h3>
                                {activeDevelopments.map((dev, i) => (
                                  <motion.div 
                                    key={i}
                                    initial={{ x: -20, opacity: 0 }}
                                    animate={{ x: 0, opacity: 1 }}
                                    transition={{ delay: 0.1 * i }}
                                    className="p-3 bg-red-950/30 border border-red-500/20 rounded-lg space-y-2"
                                  >
                                    <h4 className="text-[11px] font-bold text-red-400 leading-tight">{dev.headline}</h4>
                                    <p className="text-[10px] text-zinc-400 leading-relaxed">{dev.body}</p>
                                    <span className="inline-block text-[8px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded bg-red-900/50 text-red-300">
                                      {dev.urgency} Priority
                                    </span>
                                  </motion.div>
                                ))}
                              </motion.div>
                            )}
                          </AnimatePresence>

                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Question Feed */}
                  <div className="flex-1 flex flex-col relative h-full min-h-0">
                    <div 
                      ref={scrollRef}
                      className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin scrollbar-thumb-zinc-800"
                    >
                      {history.map((msg, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: msg.role === 'user' ? 10 : -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={cn(
                        "flex gap-4 max-w-[85%]",
                        msg.role === 'user' ? "ml-auto flex-row-reverse" : ""
                      )}
                    >
                      <div className={cn(
                        "w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center",
                        msg.role === 'bot' 
                          ? "bg-zinc-800 border border-white/10" 
                          : "bg-orange-600 shadow-[0_0_10px_rgba(234,88,12,0.3)]"
                      )}>
                        {msg.role === 'bot' && msg.journalist ? (() => {
                          const Icon = JOURNALISTS[msg.journalist].icon;
                          return <Icon className="w-5 h-5" />;
                        })() : <User className="w-5 h-5 text-white" />}
                      </div>
                      <div className="space-y-1">
                        {msg.role === 'bot' && msg.journalist && (
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-orange-500">{JOURNALISTS[msg.journalist].name}</span>
                            <span className="text-[10px] uppercase text-zinc-600 tracking-tighter">({JOURNALISTS[msg.journalist].org})</span>
                            {isPlayingAudio && i === history.length - 1 && <Waveform />}
                          </div>
                        )}
                        <div className={cn(
                          "px-4 py-3 rounded-2xl text-sm leading-relaxed break-words",
                          msg.role === 'user' 
                            ? "bg-orange-600 text-white rounded-tr-none" 
                            : "bg-zinc-900 border border-white/5 rounded-tl-none"
                        )}>
                          {msg.text}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                  {isTyping && (
                    <div className="flex gap-4 max-w-[85%]">
                      <div className="w-10 h-10 rounded-full bg-zinc-800 animate-pulse border border-white/10 flex items-center justify-center">
                        <Loader2 className="w-5 h-5 animate-spin text-zinc-600" />
                      </div>
                      <div className="px-5 py-3 bg-zinc-900 border border-white/5 rounded-2xl rounded-tl-none italic text-zinc-500 text-xs">
                        Journalist is typing follow-up...
                      </div>
                    </div>
                  )}
                </div>

                {/* Input Area */}
                <div className="p-4 border-t border-white/5 bg-black/40">
                  <div className="flex gap-4">
                    <button
                      onClick={toggleRecording}
                      className={cn(
                        "p-4 rounded-xl flex items-center justify-center transition-all",
                        isRecording 
                          ? "bg-red-600 animate-pulse text-white shadow-[0_0_20px_rgba(220,38,38,0.5)]" 
                          : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white"
                      )}
                      title={isRecording ? "Stop Recording" : "Start Voice Input"}
                    >
                      <Mic2 className={cn("w-6 h-6", isRecording && "fill-current")} />
                    </button>
                    <div className="relative flex-1 group">
                      <textarea
                        value={userInput}
                        onChange={(e) => setUserInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            sendMessage();
                          }
                        }}
                        placeholder={isRecording ? "Listening... Speak clearly now." : "Type your response... (Shift+Enter for new line)"}
                        disabled={isTyping}
                        className="w-full bg-zinc-900 border border-white/10 rounded-xl py-4 pl-4 pr-16 text-sm focus:ring-2 focus:ring-orange-500/50 outline-none transition-all placeholder:text-zinc-600 disabled:opacity-50 resize-none h-24 scrollbar-thin scrollbar-thumb-zinc-700"
                      />
                      <button
                        onClick={() => sendMessage()}
                        disabled={!userInput.trim() || isTyping}
                        className="absolute right-2 top-2 p-2 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white rounded-lg transition-all"
                      >
                        <Send className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between px-1">
                    <p className="text-[10px] text-zinc-500 flex items-center gap-2">
                      <History className="w-3 h-3" /> Voice mode captures pause metrics and response time.
                    </p>
                    {isRecording && (
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-red-600 rounded-full animate-ping" />
                        <span className="text-[10px] font-bold text-red-500 uppercase tracking-widest">Recording Response...</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar: Press Pool & Metrics */}
              <div className="w-full lg:w-[350px] shrink-0 space-y-6 flex flex-col lg:h-[75vh] lg:overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-zinc-800">
                {/* Timer Section */}
                <TimerDisplay />
                
                <div className="space-y-1 mt-4">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-500">Live Press Pool</h3>
                  <p className="text-[10px] text-zinc-600">Simulated diversity of outlet types</p>
                </div>

                <div className="space-y-3">
                  {(Object.keys(JOURNALISTS) as JournalistKey[]).map((key) => {
                    const j = JOURNALISTS[key];
                    const isActive = currentJournalist === key && isTyping;
                    return (
                      <div 
                        key={key} 
                        className={cn(
                          "p-3 rounded-xl border transition-all",
                          isActive 
                            ? "bg-orange-600/10 border-orange-500 shadow-[0_0_15px_rgba(234,88,12,0.1)]" 
                            : "bg-zinc-900/40 border-white/5"
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <div className={cn(
                            "w-8 h-8 rounded flex items-center justify-center",
                            isActive ? "bg-orange-600 text-white" : "bg-zinc-800 text-zinc-400"
                          )}>
                            <j.icon className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className={cn("text-xs font-bold truncate", isActive ? "text-orange-500" : "")}>{j.name}</p>
                            <p className="text-[9px] text-zinc-500 uppercase tracking-tighter truncate">{j.org}</p>
                          </div>
                        </div>
                        {isActive && (
                          <div className="mt-2 flex items-center gap-1.5">
                            <div className="flex gap-0.5">
                              {[0, 1, 2].map(i => (
                                <motion.div 
                                  key={i}
                                  animate={{ opacity: [0.3, 1, 0.3] }}
                                  transition={{ repeat: Infinity, duration: 1, delay: i * 0.2 }}
                                  className="w-1 h-1 bg-orange-500 rounded-full" 
                                />
                              ))}
                            </div>
                            <span className="text-[9px] font-bold text-orange-400/80 uppercase">Asking Question...</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}

          {phase === "evaluating" && (
            <motion.div 
              key="evaluating"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex-1 flex flex-col items-center justify-center space-y-8"
            >
              <div className="relative">
                <div className="w-24 h-24 border-4 border-orange-600/20 border-t-orange-600 rounded-full animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <BarChart3 className="w-8 h-8 text-orange-500" />
                </div>
              </div>
              <div className="text-center space-y-2">
                <h2 className="text-2xl font-bold tracking-tight">Analyzing Performance...</h2>
                <p className="text-zinc-500 max-w-sm">
                  Our AI engine is reviewing your fact discipline, empathy levels, and overall message control.
                </p>
              </div>
            </motion.div>
          )}

          {phase === "result" && evaluation && (
            <motion.div 
              key="result"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-4xl mx-auto w-full space-y-10 pb-20"
            >
              <div className="text-center space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-orange-600/10 border border-orange-500/30 text-orange-500 text-[10px] font-bold uppercase tracking-widest rounded-full">
                  Post-Crisis Analysis
                </div>
                <h2 className="text-5xl font-black tracking-tighter">Final <span className="text-orange-500">Verdict.</span></h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-[1fr_2fr] gap-8">
                {/* Score Summary */}
                <div className="space-y-8">
                  <div className="bg-zinc-900 border border-white/5 rounded-3xl p-8 flex flex-col items-center text-center space-y-4">
                    <span className="text-xs font-bold uppercase tracking-widest text-zinc-500">Overall Score</span>
                    <div className="text-8xl font-black text-orange-500 leading-none">
                      {evaluation.overallScore}<span className="text-2xl text-zinc-700">/10</span>
                    </div>
                    <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${evaluation.overallScore * 10}%` }}
                        className="h-full bg-orange-600"
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-500">Competency Breakdown</h3>
                    <div className="space-y-3">
                      {Object.entries(evaluation.scores).map(([key, val]: [string, any]) => (
                        <div key={key} className="space-y-1.5">
                          <div className="flex justify-between text-[10px] uppercase font-bold tracking-wider">
                            <span className="text-zinc-400">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                            <span className="text-orange-500">{val}%</span>
                          </div>
                          <div className="h-1 bg-zinc-900 rounded-full overflow-hidden">
                            <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${val}%` }}
                              className="h-full bg-orange-600/60"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Detailed Feedback */}
                <div className="space-y-6">
                  <div className="bg-zinc-900/50 border border-white/5 rounded-3xl p-8 space-y-6">
                    <div className="space-y-2">
                       <h3 className="text-lg font-bold flex items-center gap-2">
                        <AlertCircle className="w-5 h-5 text-green-500" /> Strongest Moment
                       </h3>
                       <p className="text-sm text-zinc-400 italic">"{evaluation.strongestAnswer}"</p>
                    </div>

                    <div className="space-y-2">
                       <h3 className="text-lg font-bold flex items-center gap-2">
                        <AlertCircle className="w-5 h-5 text-red-500" /> Weakest Moment
                       </h3>
                       <p className="text-sm text-zinc-400 italic">"{evaluation.weakestAnswer}"</p>
                    </div>

                    <div className="pt-6 border-t border-white/10 space-y-4">
                      <h3 className="font-bold flex items-center gap-2">Recommended Strategy</h3>
                      <div className="p-4 bg-orange-600/5 border border-orange-500/20 rounded-xl">
                        <p className="text-sm text-zinc-300 leading-relaxed font-serif italic text-center">"{evaluation.modelAnswer}"</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-zinc-900/50 border border-white/5 rounded-3xl p-8">
                    <h3 className="font-bold mb-4 flex items-center gap-2 text-orange-500">Detailed Feedback</h3>
                    <div className="markdown-body text-zinc-400 text-sm leading-relaxed prose prose-invert prose-orange max-w-none">
                      <ReactMarkdown>{evaluation.detailedFeedback}</ReactMarkdown>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-4">
                    <button 
                      onClick={downloadTranscript}
                      className="flex-1 py-4 bg-orange-600/10 hover:bg-orange-600/20 border border-orange-500/30 text-orange-500 font-bold rounded-2xl transition-all flex items-center justify-center gap-2"
                    >
                      <Download className="w-4 h-4" /> Download Report
                    </button>
                    <button 
                      onClick={reset}
                      className="flex-1 py-4 bg-zinc-800 hover:bg-zinc-700 text-white font-bold rounded-2xl transition-all flex items-center justify-center gap-2"
                    >
                      <RotateCcw className="w-4 h-4" /> Start New Simulation
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

