import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// ================= SIMULATED IOT DEVICE STATE =================
interface LogEntry {
  id: string;
  time: string;
  text: string;
  source: "device" | "telegram" | "system";
}

interface SmartHomeState {
  relays: boolean[]; // index 0-3 correspond to Lamp 1 to 4
  temperature: number;
  humidity: number;
  variasiMode: number; // 0, 1, 2
  notificationLogs: LogEntry[];
  lastUpdated: string;
}

const state: SmartHomeState = {
  relays: [false, false, false, false],
  temperature: 26.5,
  humidity: 55.0,
  variasiMode: 0,
  lastUpdated: new Date().toLocaleTimeString("id-ID"),
  notificationLogs: [
    {
      id: "init",
      time: new Date().toLocaleTimeString("id-ID"),
      text: "Simulator IoT ESP8266 diaktifkan. Menghubungkan ke Wi-Fi...",
      source: "system",
    },
    {
      id: "online",
      time: new Date().toLocaleTimeString("id-ID"),
      text: "ESP8266 ONLINE\nIP : 192.168.1.45\nSinyal: Bagus",
      source: "device",
    },
  ],
};

// Variable status for active light variation cycles
let variasi1Step = 0;
let variasi2Toggle = false;

// Simulate the ESP8266 void loop interval (every 1000ms) for light variations
setInterval(() => {
  if (state.variasiMode === 1) {
    variasi1Step = (variasi1Step + 1) % 4;
    state.relays = [false, false, false, false];
    state.relays[variasi1Step] = true;
    state.lastUpdated = new Date().toLocaleTimeString("id-ID");
  } else if (state.variasiMode === 2) {
    variasi2Toggle = !variasi2Toggle;
    state.relays = variasi2Toggle 
      ? [false, true, false, true] 
      : [true, false, true, false];
    state.lastUpdated = new Date().toLocaleTimeString("id-ID");
  }
}, 1000);

function addLog(text: string, source: "device" | "telegram" | "system") {
  const log: LogEntry = {
    id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    time: new Date().toLocaleTimeString("id-ID"),
    text,
    source,
  };
  state.notificationLogs.unshift(log);
  if (state.notificationLogs.length > 100) {
    state.notificationLogs.pop();
  }
  state.lastUpdated = log.time;
}

// ================= GEMINI LAZY INITIALIZATION =================
let aiClient: GoogleGenAI | null = null;
function getGemini(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY environment variable is required for NLP parsing.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Helper to convert natural language text input to standard smart home intent
async function parseNaturalCommand(userInput: string) {
  try {
    const ai = getGemini();
    const systemInstruction = `You are a natural language understanding module for an Indonesian Smart Home voice and text control system.
The system controls 4 relays (Lamp 1, Lamp 2, Lamp 3, Lamp 4), a DHT11 sensor (suhu/temperatur, kelembapan), and light variation modes.
Map the user's Indonesian spoken or written command to one of the following exact ACTION objects.

Actions list:
- "relay1_on": turn on Lamp 1
- "relay1_off": turn off Lamp 1
- "relay2_on": turn on Lamp 2
- "relay2_off": turn off Lamp 2
- "relay3_on": turn on Lamp 3
- "relay3_off": turn off Lamp 3
- "relay4_on": turn on Lamp 4
- "relay4_off": turn off Lamp 4
- "all_on": turn on all relays
- "all_off": turn off all relays or turn off everything
- "variasi_1": activate lights variation mode 1 (flashing one by one)
- "variasi_2": activate lights variation mode 2 (alternating flashing)
- "stop_variasi": turn off variations and resets relays
- "sensor_status": read temperature and/or humidity from DHT sensor
- "device_status": read current ON/OFF status of all relays
- "unknown": command could not be parsed or recognized

Examples:
- "nyalakan lampu satu dong" -> "relay1_on"
- "matikan semua lampu" -> "all_off"
- "berapa suhunya?" -> "sensor_status"
- "bagaimana kelembapan?" -> "sensor_status"
- "nyalakan variasi 1" -> "variasi_1"
- "matiin variasi" -> "stop_variasi"
- "boleh tolong nyalain lampu 2?" -> "relay2_on"

Return the mapping structured in the requested JSON format. Keep the explanation friendly, in natural Indonesian.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: userInput,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["action", "explanation"],
          properties: {
            action: {
              type: Type.STRING,
              description: "The identified target smart home action code.",
            },
            explanation: {
              type: Type.STRING,
              description: "A short friendly response in Indonesian confirmative of the action taken.",
            },
          },
        },
      },
    });

    if (response && response.text) {
      const parsed = JSON.parse(response.text.trim());
      return parsed;
    }
    return { action: "unknown", explanation: "Mohon maaf, perintah tidak dimengerti." };
  } catch (error: any) {
    console.error("Gemini NLP parsing error:", error);
    return {
      action: "unknown",
      explanation: "Layanan asisten pintar sedang sibuk. Silakan gunakan perintah langsung di menu.",
    };
  }
}

// ================= API ENDPOINTS =================

// Get smart home state
app.get("/api/device/state", (req, res) => {
  res.json(state);
});

// Direct dashboard controls
app.post("/api/device/control", (req, res) => {
  const { action, value } = req.body;

  if (action === "toggle_relay") {
    const index = parseInt(value, 10);
    if (index >= 0 && index < 4) {
      state.relays[index] = !state.relays[index];
      state.variasiMode = 0; // stop variation when custom toggling
      addLog(`Relay ${index + 1} ${state.relays[index] ? "ON" : "OFF"} dari kontrol web`, "device");
    }
  } else if (action === "set_sensor") {
    const { temperature, humidity } = value;
    if (typeof temperature === "number") state.temperature = temperature;
    if (typeof humidity === "number") state.humidity = humidity;
    addLog(`Sensor dperbarui dari panel simulator (Suhu: ${state.temperature}°C, Kelembaban: ${state.humidity}%)`, "system");
  } else if (action === "set_variasi") {
    const mode = parseInt(value, 10);
    state.variasiMode = mode;
    if (mode === 0) {
      state.relays = [false, false, false, false];
      addLog("Variasi dihentikan dari kontrol web", "device");
    } else {
      addLog(`Variasi ${mode} diaktifkan dari kontrol web`, "device");
    }
  } else if (action === "all") {
    state.variasiMode = 0;
    if (value === "on") {
      state.relays = [true, true, true, true];
      addLog("Semua relay ON dari kontrol web", "device");
    } else {
      state.relays = [false, false, false, false];
      addLog("Semua relay OFF dari kontrol web", "device");
    }
  }

  state.lastUpdated = new Date().toLocaleTimeString("id-ID");
  res.json({ success: true, state });
});

// Process Telegram Bot Inputs (interactive simulated bot backend)
app.post("/api/device/telegram", async (req, res) => {
  const { message } = req.body;
  if (!message || typeof message !== "string") {
    return res.status(400).json({ error: "Missing message parameter" });
  }

  const cleanMessage = message.trim();
  const lowerMessage = cleanMessage.toLowerCase();
  
  // Create user request log
  addLog(`User mengirim pesan: "${cleanMessage}"`, "telegram");

  let reply = "";
  let actionCode = "";

  // 1. Direct command mapping from Arduino code logic
  if (lowerMessage === "/start") {
    reply = "Selamat datang di menu utama Kontrol Smart Home!\n\nGunakan tombol menu di bawah untuk mengontrol relay, membaca sensor, atau menjalankan variasi lampu.";
    actionCode = "start";
  } else if (lowerMessage === "/lampu1_on" || lowerMessage === "r1 on") {
    state.variasiMode = 0;
    state.relays[0] = true;
    reply = "Relay 1 ON";
    actionCode = "relay1_on";
    addLog("Relay 1 ON via Telegram", "device");
  } else if (lowerMessage === "/lampu1_off" || lowerMessage === "r1 off") {
    state.variasiMode = 0;
    state.relays[0] = false;
    reply = "Relay 1 OFF";
    actionCode = "relay1_off";
    addLog("Relay 1 OFF via Telegram", "device");
  } else if (lowerMessage === "r2 on") {
    state.variasiMode = 0;
    state.relays[1] = true;
    reply = "Relay 2 ON";
    actionCode = "relay2_on";
    addLog("Relay 2 ON via Telegram", "device");
  } else if (lowerMessage === "r2 off") {
    state.variasiMode = 0;
    state.relays[1] = false;
    reply = "Relay 2 OFF";
    actionCode = "relay2_off";
    addLog("Relay 2 OFF via Telegram", "device");
  } else if (lowerMessage === "r3 on") {
    state.variasiMode = 0;
    state.relays[2] = true;
    reply = "Relay 3 ON";
    actionCode = "relay3_on";
    addLog("Relay 3 ON via Telegram", "device");
  } else if (lowerMessage === "r3 off") {
    state.variasiMode = 0;
    state.relays[2] = false;
    reply = "Relay 3 OFF";
    actionCode = "relay3_off";
    addLog("Relay 3 OFF via Telegram", "device");
  } else if (lowerMessage === "r4 on") {
    state.variasiMode = 0;
    state.relays[3] = true;
    reply = "Relay 4 ON";
    actionCode = "relay4_on";
    addLog("Relay 4 ON via Telegram", "device");
  } else if (lowerMessage === "r4 off") {
    state.variasiMode = 0;
    state.relays[3] = false;
    reply = "Relay 4 OFF";
    actionCode = "relay4_off";
    addLog("Relay 4 OFF via Telegram", "device");
  } else if (lowerMessage === "all on") {
    state.variasiMode = 0;
    state.relays = [true, true, true, true];
    reply = "Semua relay ON";
    actionCode = "all_on";
    addLog("Semua relay ON via Telegram", "device");
  } else if (lowerMessage === "/all_off" || lowerMessage === "all off") {
    state.variasiMode = 0;
    state.relays = [false, false, false, false];
    reply = "Semua relay OFF";
    actionCode = "all_off";
    addLog("Semua relay OFF via Telegram", "device");
  } else if (lowerMessage === "variasi 1") {
    state.variasiMode = 1;
    reply = "Variasi 1 aktif";
    actionCode = "variasi_1";
    addLog("Variasi 1 diaktifkan via Telegram", "device");
  } else if (lowerMessage === "variasi 2") {
    state.variasiMode = 2;
    reply = "Variasi 2 aktif";
    actionCode = "variasi_2";
    addLog("Variasi 2 diaktifkan via Telegram", "device");
  } else if (lowerMessage === "stop variasi") {
    state.variasiMode = 0;
    state.relays = [false, false, false, false];
    reply = "Variasi dimatikan";
    actionCode = "stop_variasi";
    addLog("Variasi dinonaktifkan via Telegram", "device");
  } else if (lowerMessage === "/sensor" || lowerMessage === "dht") {
    reply = `Suhu : ${state.temperature.toFixed(1)} C\nKelembapan : ${state.humidity.toFixed(1)} %`;
    actionCode = "sensor_status";
  } else if (lowerMessage === "status") {
    reply = "";
    for (let i = 0; i < 4; i++) {
      reply += `Relay ${i + 1} : ${state.relays[i] ? "ON\n" : "OFF\n"}`;
    }
    actionCode = "device_status";
  } else {
    // 2. Fall back to Gemini API AI reasoning to understand natural or voice-simulated commands!
    const result = await parseNaturalCommand(cleanMessage);
    actionCode = result.action;
    const explanation = result.explanation;

    switch (actionCode) {
      case "relay1_on":
        state.variasiMode = 0;
        state.relays[0] = true;
        reply = "Relay 1 ON\n\n" + explanation;
        addLog("Relay 1 ON via Asisten AI Telegram", "device");
        break;
      case "relay1_off":
        state.variasiMode = 0;
        state.relays[0] = false;
        reply = "Relay 1 OFF\n\n" + explanation;
        addLog("Relay 1 OFF via Asisten AI Telegram", "device");
        break;
      case "relay2_on":
        state.variasiMode = 0;
        state.relays[1] = true;
        reply = "Relay 2 ON\n\n" + explanation;
        addLog("Relay 2 ON via Asisten AI Telegram", "device");
        break;
      case "relay2_off":
        state.variasiMode = 0;
        state.relays[1] = false;
        reply = "Relay 2 OFF\n\n" + explanation;
        addLog("Relay 2 OFF via Asisten AI Telegram", "device");
        break;
      case "relay3_on":
        state.variasiMode = 0;
        state.relays[2] = true;
        reply = "Relay 3 ON\n\n" + explanation;
        addLog("Relay 3 ON via Asisten AI Telegram", "device");
        break;
      case "relay3_off":
        state.variasiMode = 0;
        state.relays[2] = false;
        reply = "Relay 3 OFF\n\n" + explanation;
        addLog("Relay 3 OFF via Asisten AI Telegram", "device");
        break;
      case "relay4_on":
        state.variasiMode = 0;
        state.relays[3] = true;
        reply = "Relay 4 ON\n\n" + explanation;
        addLog("Relay 4 ON via Asisten AI Telegram", "device");
        break;
      case "relay4_off":
        state.variasiMode = 0;
        state.relays[3] = false;
        reply = "Relay 4 OFF\n\n" + explanation;
        addLog("Relay 4 OFF via Asisten AI Telegram", "device");
        break;
      case "all_on":
        state.variasiMode = 0;
        state.relays = [true, true, true, true];
        reply = "Semua relay ON\n\n" + explanation;
        addLog("Semua relay ON via Asisten AI Telegram", "device");
        break;
      case "all_off":
        state.variasiMode = 0;
        state.relays = [false, false, false, false];
        reply = "Semua relay OFF\n\n" + explanation;
        addLog("Semua relay OFF via Asisten AI Telegram", "device");
        break;
      case "variasi_1":
        state.variasiMode = 1;
        reply = "Variasi 1 aktif\n\n" + explanation;
        addLog("Variasi 1 diaktifkan via Asisten AI Telegram", "device");
        break;
      case "variasi_2":
        state.variasiMode = 2;
        reply = "Variasi 2 aktif\n\n" + explanation;
        addLog("Variasi 2 diaktifkan via Asisten AI Telegram", "device");
        break;
      case "stop_variasi":
        state.variasiMode = 0;
        state.relays = [false, false, false, false];
        reply = "Variasi dimatikan\n\n" + explanation;
        addLog("Variasi dimatikan via Asisten AI Telegram", "device");
        break;
      case "sensor_status":
        reply = `Suhu : ${state.temperature.toFixed(1)} C\nKelembapan : ${state.humidity.toFixed(1)} %\n\n(${explanation})`;
        break;
      case "device_status":
        reply = "Status Relay Saat Ini:\n";
        for (let i = 0; i < 4; i++) {
          reply += `Relay ${i + 1} : ${state.relays[i] ? "ON\n" : "OFF\n"}`;
        }
        reply += `\n(${explanation})`;
        break;
      default:
        reply = explanation || "Maaf, perintah tidak dikenali. Silakan ketik /start untuk melihat menu.";
        break;
    }
  }

  state.lastUpdated = new Date().toLocaleTimeString("id-ID");
  res.json({ reply, actionCode, state });
});

// ================= VITE OR STATIC SERVING =================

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
    console.log(`Smart Home Express backend running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
