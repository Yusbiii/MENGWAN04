import React, { useState, useEffect, useRef } from "react";
import { 
  Lightbulb, 
  Power, 
  Thermometer, 
  Droplets, 
  Send, 
  Cpu, 
  Wifi, 
  Database,
  Volume2, 
  MessageSquare,
  Smartphone,
  Sparkles,
  RefreshCw,
  Bell,
  CheckCircle,
  Clock,
  Zap,
  PowerOff
} from "lucide-react";
import { SmartHomeState, LogEntry } from "./types";

export default function App() {
  // Main Smart Home State
  const [state, setState] = useState<SmartHomeState>({
    relays: [false, false, false, false],
    temperature: 26.5,
    humidity: 55.0,
    variasiMode: 0,
    notificationLogs: [],
    lastUpdated: "--:--:--"
  });

  // Client Simulation States
  const [isLoading, setIsLoading] = useState(false);
  const [telegramInput, setTelegramInput] = useState("");
  const [telegramChats, setTelegramChats] = useState<Array<{
    id: string;
    sender: "user" | "bot";
    text: string;
    time: string;
  }>>([
    {
      id: "welcome-1",
      sender: "bot",
      text: "🤖 Halo! Saya adalah Bot Telegram Kontrol Smart Home Anda.\n\nKetik /start untuk membuka menu utama, atau masukkan perintah suara/teks seperti:\n💡 '*Nyalakan lampu 1*'\n🛑 '*Matikan semua lampu*'\n🌡️ '*Suhu berapa*'\n🎵 '*Nyalakan Variasi 1*'",
      time: new Date().toLocaleTimeString("id-ID", { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [currentTime, setCurrentTime] = useState("");
  const [voiceRecording, setVoiceRecording] = useState(false);
  
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const logBottomRef = useRef<HTMLDivElement>(null);

  // Fetch state on mount and set up polling to see live animations for Variasi Mode 1 and 2
  useEffect(() => {
    fetchState();
    const stateInterval = setInterval(fetchState, 1000);
    
    // Live Clock
    const clockInterval = setInterval(() => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString("id-ID"));
    }, 1000);

    return () => {
      clearInterval(stateInterval);
      clearInterval(clockInterval);
    };
  }, []);

  // Auto-scroll chat and logs
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [telegramChats]);

  useEffect(() => {
    logBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [state.notificationLogs]);

  const fetchState = async () => {
    try {
      const res = await fetch("/api/device/state");
      if (res.ok) {
        const data = await res.json();
        setState(data);
      }
    } catch (err) {
      console.error("Error fetching state:", err);
    }
  };

  // Turn single relay on/off
  const toggleRelay = async (index: number) => {
    try {
      const res = await fetch("/api/device/control", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle_relay", value: index })
      });
      if (res.ok) {
        const data = await res.json();
        setState(data.state);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Master Control All On / Off
  const setMasterAll = async (value: "on" | "off") => {
    try {
      const res = await fetch("/api/device/control", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "all", value })
      });
      if (res.ok) {
        const data = await res.json();
        setState(data.state);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Run or stop variation patterns
  const setVariasi = async (mode: number) => {
    try {
      const res = await fetch("/api/device/control", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "set_variasi", value: mode })
      });
      if (res.ok) {
        const data = await res.json();
        setState(data.state);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Update dht sensor sliders dynamically
  const updateSensors = async (temperature: number, humidity: number) => {
    try {
      const res = await fetch("/api/device/control", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "set_sensor",
          value: { temperature, humidity }
        })
      });
      if (res.ok) {
        const data = await res.json();
        setState(data.state);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Simulate sliding / changes locally instantly, then throttle to server
  const handleTempSlider = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setState(prev => ({ ...prev, temperature: val }));
    updateSensors(val, state.humidity);
  };

  const handleHumiditySlider = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setState(prev => ({ ...prev, humidity: val }));
    updateSensors(state.temperature, val);
  };

  // Send message simulation to Bot
  const sendTelegramMessage = async (messageText: string) => {
    if (!messageText.trim() || isLoading) return;
    
    const userMessageTime = new Date().toLocaleTimeString("id-ID", { hour: '2-digit', minute: '2-digit' });
    const textMsg = messageText.trim();

    // Append user bubble
    setTelegramChats(prev => [
      ...prev,
      {
        id: `user-${Date.now()}`,
        sender: "user",
        text: textMsg,
        time: userMessageTime
      }
    ]);

    setTelegramInput("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/device/telegram", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: textMsg })
      });

      if (response.ok) {
        const resData = await response.json();
        
        // Append bot bubble back
        const botMessageTime = new Date().toLocaleTimeString("id-ID", { hour: '2-digit', minute: '2-digit' });
        setTelegramChats(prev => [
          ...prev,
          {
            id: `bot-${Date.now()}`,
            sender: "bot",
            text: resData.reply,
            time: botMessageTime
          }
        ]);

        // Keep local state in immediate sync
        if (resData.state) {
          setState(resData.state);
        }
      }
    } catch (err) {
      console.error("Telegram endpoint error:", err);
      // Append fail message
      setTelegramChats(prev => [
        ...prev,
        {
          id: `bot-failed-${Date.now()}`,
          sender: "bot",
          text: "⚠️ Koneksi ke hub pintar ESP8266 gagal. Silakan coba kembali.",
          time: new Date().toLocaleTimeString("id-ID", { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  // Predefined quick chips for chat interaction
  const quickChips = [
    { text: "/start", label: "📋 Menu Utama" },
    { text: "DHT", label: "🌡️ Baca Sensor" },
    { text: "r1 on", label: "💡 Lampu 1 ON" },
    { text: "r1 off", label: "💡 Lampu 1 OFF" },
    { text: "Variasi 1", label: "💫 Variasi 1" },
    { text: "Variasi 2", label: "🎭 Variasi 2" },
    { text: "Stop Variasi", label: "🛑 Stop Lampu" },
    { text: "All Off", label: "🔌 Matikan Semua" },
  ];

  // Natural Language Indonesian Voice/Text shortcut commands
  const naturalVoiceProps = [
    "Nyalakan lampu utama",
    "Matikan semua lampu cepat",
    "Berapa suhu ruangan saat ini?",
    "Nyalakan variasi kedip 1",
    "Bagaimana kelembapan kamar?"
  ];

  // Randomize sensors quickly
  const randomizeSensors = () => {
    const t = +(20 + Math.random() * 15).toFixed(1);
    const h = +(40 + Math.random() * 45).toFixed(1);
    updateSensors(t, h);
  };

  // Simulate a realistic Voice Command trigger that converts voice to text and sends to Gemini NLP parser
  const testVoiceCommand = (command: string) => {
    setVoiceRecording(true);
    // Simulate speech-to-text delay
    setTimeout(() => {
      setVoiceRecording(false);
      sendTelegramMessage(command);
    }, 1200);
  };

  return (
    <div className="min-h-screen w-full bg-[#05060a] text-slate-200 antialiased flex flex-col font-sans selection:bg-[#00f2ff]/30 selection:text-white p-4 md:p-8 relative overflow-x-hidden">
      
      {/* Immersive cyber glow mesh in background */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_50%_0%,rgba(0,242,255,0.06)_0%,transparent_50%)]"></div>
      
      <div className="w-full max-w-7xl mx-auto flex-grow flex flex-col relative z-20">
        
        {/* HEADER AREA */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 border-b border-slate-800/80 pb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] tracking-widest text-[#00f2ff] font-bold font-mono px-2 py-0.5 rounded-full bg-[#00f2ff]/10 border border-[#00f2ff]/20">
                ESP8266 ACTIVE
              </span>
              <span className="text-xs text-slate-500 font-mono">ID: SECURE_CORE_DHT11</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-black tracking-tighter text-white mt-1.5 flex items-center gap-2">
              SMART_HOME <span className="text-[#00f2ff] font-light font-mono opacity-90 drop-shadow-[0_0_8px_#00f2ff55]">CONTROL_CENTER</span>
            </h1>
            
            {/* Technical telemetries */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-3 text-xs text-slate-400 font-mono">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#00f2ff] animate-pulse"></span>
                <span>SSID: <strong className="text-slate-200">Wanspt04</strong></span>
              </div>
              <span className="text-slate-700 font-bold hidden md:inline">|</span>
              <div>GPIO IP: <strong className="text-slate-200">192.168.1.45</strong></div>
              <span className="text-slate-700 font-bold hidden md:inline">|</span>
              <div>Relay Pinout: <strong className="text-slate-200">D0, D1, D2, D3</strong></div>
              <span className="text-slate-700 font-bold hidden md:inline">|</span>
              <div>Sensor: <strong className="text-slate-200">DHT11 (Pin D4)</strong></div>
            </div>
          </div>

          <div className="text-left md:text-right mt-4 md:mt-0 font-mono border-t border-slate-800 md:border-none pt-4 md:pt-0 w-full md:w-auto">
            <div className="text-2xl font-bold text-white tracking-widest flex items-center md:justify-end gap-2">
              <Clock className="w-5 h-5 text-[#00f2ff]" />
              {currentTime || "15:24:00"}
            </div>
            <div className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">
              Live updates: 1s ticks • Jakarta UTC+7
            </div>
          </div>
        </header>

        {/* MAIN BODY: 12-COLUMN DASHBOARD */}
        <div className="grid grid-cols-12 gap-6 md:gap-8 flex-grow">
          
          {/* LEFT SIDE: HARDWARE HARD STATUS AND SIMULATOR DRIFT (Col Span 12 to 8) */}
          <div className="col-span-12 lg:col-span-8 flex flex-col gap-6 md:gap-8">
            
            {/* 4 RELAYS STATUS & BLUEPRINT CARD */}
            <div className="bg-[#0f111a] border border-slate-800/80 rounded-2xl p-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 font-mono text-[9px] text-[#00f2ff]/40">ESP8266_RELAY_BOARD_V1</div>
              
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-md font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <span className="p-1 rounded-md bg-indigo-500/10 text-indigo-400">
                      <Zap className="w-4 h-4" />
                    </span>
                    Status Web Interface & Relay Kontrol
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">Klik tombol saklar untuk mengubah output pin fisik relay ESP8266.</p>
                </div>
                {state.variasiMode > 0 && (
                  <span className="px-3 py-1 text-[10px] font-mono font-bold rounded-md bg-[#00f2ff]/10 text-[#00f2ff] border border-[#00f2ff]/20 animate-pulse">
                    VARIASI {state.variasiMode} SEQUENCE RUNNING
                  </span>
                )}
              </div>

              {/* 4 Relays Interactive Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                {[
                  { id: "R1", label: "Lampu 1 (Ruang Tamu)", pin: "GPIO pin 16 (D0)", dbId: 0, color: "from-amber-500/10 to-transparent", colorActive: "border-amber-500/40 bg-slate-900 shadow-[0_0_15px_rgba(245,158,11,0.06)]", textActive: "text-amber-400" },
                  { id: "R2", label: "Lampu 2 (Kamar Tidur)", pin: "GPIO pin 5 (D1)", dbId: 1, color: "from-sky-500/10 to-transparent", colorActive: "border-sky-500/40 bg-slate-900 shadow-[0_0_15px_rgba(14,165,233,0.06)]", textActive: "text-sky-400" },
                  { id: "R3", label: "Lampu 3 (Area Dapur)", pin: "GPIO pin 4 (D2)", dbId: 2, color: "from-emerald-500/10 to-transparent", colorActive: "border-emerald-500/40 bg-slate-900 shadow-[0_0_15px_rgba(16,185,129,0.06)]", textActive: "text-emerald-400" },
                  { id: "R4", label: "Lampu 4 (Kamar Mandi)", pin: "GPIO pin 0 (D3)", dbId: 3, color: "from-purple-500/10 to-transparent", colorActive: "border-purple-500/40 bg-slate-900 shadow-[0_0_15px_rgba(168,85,247,0.06)]", textActive: "text-purple-400" },
                ].map((relay) => {
                  const isActive = state.relays[relay.dbId];
                  return (
                    <div
                      key={relay.id}
                      className={`relative rounded-xl border p-4 transition-all duration-300 flex items-center justify-between ${
                        isActive
                          ? `${relay.colorActive} border-indigo-500/30`
                          : "bg-slate-950/40 border-slate-800/60 hover:border-slate-700/60"
                      }`}
                    >
                      {/* Active glow gradient */}
                      {isActive && (
                        <div className="absolute inset-0 bg-radial from-indigo-500/5 via-transparent to-transparent pointer-events-none" />
                      )}

                      <div className="flex items-center gap-3">
                        <div className={`p-2.5 rounded-lg border transition-all ${
                          isActive 
                            ? "bg-[#00f2ff]/10 text-[#00f2ff] border-[#00f2ff]/30 shadow-[0_0_10px_rgba(0,242,255,0.2)]" 
                            : "bg-slate-900 text-slate-500 border-slate-800"
                        }`}>
                          <Lightbulb className={`w-5 h-5 ${isActive ? "animate-pulse" : ""}`} />
                        </div>
                        <div>
                          <p className="text-[10px] uppercase font-bold tracking-widest text-[#00f2ff] opacity-80">{relay.id} STATUS</p>
                          <h4 className="text-sm font-bold text-white leading-tight mt-0.5">{relay.label}</h4>
                          <span className="text-[10px] font-mono text-slate-500">{relay.pin}</span>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-2">
                        <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full ${
                          isActive 
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" 
                            : "bg-slate-900 text-slate-500 border border-slate-800"
                        }`}>
                          {isActive ? "ACTIVE" : "STANDBY"}
                        </span>

                        {/* Slide Switch */}
                        <button
                          id={`toggle-${relay.id.toLowerCase()}`}
                          onClick={() => toggleRelay(relay.dbId)}
                          className={`w-11 h-6 rounded-full p-1 transition-colors duration-300 focus:outline-none ${
                            isActive ? "bg-[#00f2ff]" : "bg-slate-800"
                          }`}
                        >
                          <div className={`w-4 h-4 rounded-full bg-slate-950 shadow-md transform transition-transform duration-300 ${
                            isActive ? "translate-x-5" : "translate-x-0"
                          }`} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Master Actions Banner */}
              <div className="p-3.5 bg-slate-950/80 border border-slate-850 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00f2ff]"></span>
                  <span className="text-xs font-mono text-slate-400">Master Control Board:</span>
                </div>
                <div className="flex gap-2 w-full sm:w-auto">
                  <button
                    id="master-all-on"
                    onClick={() => setMasterAll("on")}
                    className="flex-1 sm:flex-none px-4 py-1.5 text-xs font-bold rounded-lg bg-[#00f2ff] hover:bg-cyan-400 text-slate-950 shadow-[0_0_12px_rgba(0,242,255,0.3)] transition-all flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    Semua ON
                  </button>
                  <button
                    id="master-all-off"
                    onClick={() => setMasterAll("off")}
                    className="flex-1 sm:flex-none px-4 py-1.5 text-xs font-bold rounded-lg bg-slate-900 hover:bg-slate-850 text-slate-300 border border-slate-800 transition-all flex items-center justify-center gap-1.5"
                  >
                    <PowerOff className="w-3.5 h-3.5" />
                    Semua OFF
                  </button>
                </div>
              </div>
            </div>

            {/* VARIATIONS & PROFILES */}
            <div className="bg-[#0f111a] border border-slate-800/80 rounded-2xl p-6 relative">
              <h3 className="text-md font-bold text-white uppercase tracking-wider mb-2 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#00f2ff]" />
                Simulasi Otomasi & Variasi Lampu (GPIO Loop)
              </h3>
              <p className="text-xs text-slate-400 mb-5">Modelkan fungsi kodingan variasi otomatis LED yang dipanggil dari script Arduino ESP8266.</p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Variasi 1 */}
                <div 
                  onClick={() => setVariasi(1)}
                  className={`group cursor-pointer rounded-xl border p-4 transition-all duration-300 flex flex-col justify-between h-36 ${
                    state.variasiMode === 1
                      ? "bg-[#141621] border-[#00f2ff] shadow-[0_0_15px_rgba(0,242,255,0.08)]"
                      : "bg-slate-950/50 border-slate-850 hover:bg-slate-900/40 hover:border-slate-750"
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <span className="text-xs font-mono font-extrabold text-[#00f2ff]">VARIASI_01</span>
                    <span className="text-[9px] font-mono text-slate-500">DELAY: 1000ms</span>
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white mb-0.5 group-hover:text-[#00f2ff] transition-colors">Kedip Bergantian</h4>
                    <p className="text-[10px] text-slate-500">Menyalakan dan mematikan relay satu-persatu berurutan (1 ke 4).</p>
                  </div>
                  <div className={`text-[10px] font-mono mt-2 self-start px-2 py-0.5 rounded-full ${state.variasiMode === 1 ? "bg-[#00f2ff]/20 text-[#00f2ff]" : "bg-slate-900 text-slate-400"}`}>
                    {state.variasiMode === 1 ? "ACTIVE RUNNING" : "TAP TO RUN"}
                  </div>
                </div>

                {/* Variasi 2 */}
                <div 
                  onClick={() => setVariasi(2)}
                  className={`group cursor-pointer rounded-xl border p-4 transition-all duration-300 flex flex-col justify-between h-36 ${
                    state.variasiMode === 2
                      ? "bg-[#141621] border-[#00f2ff] shadow-[0_0_15px_rgba(0,242,255,0.08)]"
                      : "bg-slate-950/50 border-slate-850 hover:bg-slate-900/40 hover:border-slate-750"
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <span className="text-xs font-mono font-extrabold text-[#00f2ff]">VARIASI_02</span>
                    <span className="text-[9px] font-mono text-slate-500">DELAY: 1000ms</span>
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white mb-0.5 group-hover:text-[#00f2ff] transition-colors">Kedip Silang Seling</h4>
                    <p className="text-[10px] text-slate-500">Menyalakan relai 2-4 kemudian relai 1-3 berlawanan fasa bergantian.</p>
                  </div>
                  <div className={`text-[10px] font-mono mt-2 self-start px-2 py-0.5 rounded-full ${state.variasiMode === 2 ? "bg-[#00f2ff]/20 text-[#00f2ff]" : "bg-slate-900 text-slate-400"}`}>
                    {state.variasiMode === 2 ? "ACTIVE RUNNING" : "TAP TO RUN"}
                  </div>
                </div>

                {/* STOP VARIASI / ALL OFF */}
                <div 
                  onClick={() => setVariasi(0)}
                  className={`group cursor-pointer rounded-xl border p-4 transition-all duration-300 flex flex-col justify-between h-36 ${
                    state.variasiMode === 0
                      ? "bg-[#1f0d0d] border-red-900/80"
                      : "bg-slate-950/50 border-slate-850 hover:bg-red-950/10 hover:border-red-900/30"
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <span className="text-xs font-mono font-extrabold text-red-400">STOP_MODE</span>
                    <span className="text-lg">🛑</span>
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white mb-0.5 text-red-200">Matikan Variasi</h4>
                    <p className="text-[10px] text-slate-500">Hentikan loop variasi otomasi lampu, mematikan sisa relai.</p>
                  </div>
                  <div className="text-[10px] font-mono mt-2 self-start px-2 py-0.5 rounded-full bg-red-950 text-red-400 border border-red-900/30">
                    STOP SEQUENCE
                  </div>
                </div>
              </div>
            </div>

            {/* SENSORS & HARDWARE KNOBS */}
            <div className="bg-[#0f111a] border border-slate-800/80 rounded-2xl p-6 relative">
              <div className="absolute top-0 right-0 p-4 font-mono text-[9px] text-[#00f2ff]/30">DHT11_CORES</div>
              
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="text-md font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <Thermometer className="w-4 h-4 text-indigo-400" />
                    Pemberian Nilai Sensor DHT11 / DHT22 (Simulator)
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">Ubah slider di bawah untuk mentriger pembacaan nilai sensor suhu dan kelembaban.</p>
                </div>
                <button
                  id="randomize-button"
                  onClick={randomizeSensors}
                  className="px-2.5 py-1 rounded bg-slate-950 border border-slate-800 text-[10px] font-mono text-slate-400 hover:text-white hover:border-slate-700 transition-all flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3 h-3 text-indigo-400 animate-spin" />
                  Randomize DHT
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Temperature Slide Card */}
                <div className="bg-slate-950/80 border border-slate-850 rounded-xl p-4 flex flex-col justify-between">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-semibold tracking-wider text-slate-400 uppercase">Suhu Ruang</span>
                    <span className="text-xs font-mono text-[#00f2ff]">{state.temperature.toFixed(1)}°C</span>
                  </div>
                  <div className="flex items-baseline gap-1 mt-1 mb-4">
                    <span className="text-5xl font-extralight tracking-tight text-white">{state.temperature.toFixed(1)}</span>
                    <span className="text-2xl text-slate-500 font-light">°C</span>
                  </div>
                  <input
                    id="temp-slider-input"
                    type="range"
                    min="10"
                    max="50"
                    step="0.5"
                    value={state.temperature}
                    onChange={handleTempSlider}
                    className="w-full accent-[#00f2ff] bg-slate-800 cursor-pointer h-1.5 rounded-lg"
                  />
                  <div className="flex justify-between text-[9px] text-slate-500 font-mono mt-2">
                    <span>MIN: 10°C</span>
                    <span>SLI: {state.temperature}°C</span>
                    <span>MAX: 50°C</span>
                  </div>
                </div>

                {/* Humidity Slide Card */}
                <div className="bg-slate-950/80 border border-slate-850 rounded-xl p-4 flex flex-col justify-between">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-semibold tracking-wider text-slate-400 uppercase">Kelembapan Udara</span>
                    <span className="text-xs font-mono text-[#00f2ff]">{state.humidity.toFixed(0)}%</span>
                  </div>
                  <div className="flex items-baseline gap-1 mt-1 mb-4">
                    <span className="text-5xl font-extralight tracking-tight text-white">{state.humidity.toFixed(0)}</span>
                    <span className="text-2xl text-slate-500 font-light">%</span>
                  </div>
                  <input
                    id="humidity-slider-input"
                    type="range"
                    min="20"
                    max="100"
                    step="1"
                    value={state.humidity}
                    onChange={handleHumiditySlider}
                    className="w-full accent-[#00f2ff] bg-slate-800 cursor-pointer h-1.5 rounded-lg"
                  />
                  <div className="flex justify-between text-[9px] text-slate-500 font-mono mt-2">
                    <span>MIN: 20%</span>
                    <span>SLI: {state.humidity}%</span>
                    <span>MAX: 100%</span>
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* RIGHT SIDE: TELEGRAM CHAT SIMULATOR & LOG FEED (Col Span 12 to 4) */}
          <div className="col-span-12 lg:col-span-4 flex flex-col gap-6 md:gap-8">
            
            {/* IP SMARTPHONE EMULATOR - TELEGRAM CLIENT CHAT BOT */}
            <div className="bg-[#0f111a] border border-[#00f2ff33]/50 rounded-3xl overflow-hidden flex flex-col h-[520px] shadow-[0_0_30px_rgba(0,242,255,0.04)] relative">
              <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-cyan-500 to-indigo-500" />
              
              {/* Telegram Phone Header */}
              <div className="bg-slate-950/90 p-4 border-b border-slate-850 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-cyan-600 to-indigo-600 flex items-center justify-center font-bold text-white text-sm">
                      SH
                    </div>
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-slate-950 animate-ping"></span>
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-slate-950"></span>
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white flex items-center gap-1">
                      Smart Home Bot
                      <span className="text-[9px] bg-indigo-500/25 text-indigo-300 px-1 py-0.2 rounded-sm font-mono text-[9px]">BOT</span>
                    </h4>
                    <p className="text-[10px] text-[#00f2ff] font-mono leading-none mt-1">@SmartHomeESPBot • Online</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-[10px] font-mono text-slate-500 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded-md flex items-center gap-1">
                    <Smartphone className="w-3 h-3 text-slate-400" />
                    SIMULATOR
                  </div>
                </div>
              </div>

              {/* Telegram Chat Box Messages History */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-slate-950/35 scrollbar-thin">
                {telegramChats.map((chat) => {
                  const isBot = chat.sender === "bot";
                  return (
                    <div
                      key={chat.id}
                      className={`flex flex-col max-w-[85%] ${isBot ? "self-start mr-auto" : "self-end ml-auto"}`}
                    >
                      <span className="text-[9px] text-slate-500 font-mono mb-0.5 px-1">
                        {isBot ? "🤖 Smart Home Hub" : "👤 Owner (Kamu)"}
                      </span>
                      <div className={`p-3 rounded-2xl text-xs leading-relaxed whitespace-pre-line border font-sans ${
                        isBot 
                          ? "bg-slate-900/90 border-slate-800 text-slate-100 rounded-tl-sm shadow-sm"
                          : "bg-indigo-600 text-white border-indigo-500 rounded-tr-sm shadow-md shadow-indigo-600/10"
                      }`}>
                        {chat.text}
                        <div className={`text-[8px] mt-1.5 text-right font-mono font-medium ${isBot ? "text-slate-500" : "text-indigo-200"}`}>
                          {chat.time}
                        </div>
                      </div>
                    </div>
                  );
                })}
                {isLoading && (
                  <div className="flex flex-col self-start mr-auto max-w-[70%]">
                    <span className="text-[9px] text-slate-550 font-mono mb-0.5 font-semibold">🤖 Smart Home Hub</span>
                    <div className="bg-slate-900 p-3.5 rounded-2xl rounded-tl-sm border border-slate-800 text-xs text-slate-400 flex items-center gap-2">
                      <div className="flex gap-1">
                        <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></span>
                        <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }}></span>
                        <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }}></span>
                      </div>
                      <span className="font-mono text-[10px]">ESP8266 sedang memproses...</span>
                    </div>
                  </div>
                )}
                {voiceRecording && (
                  <div className="flex flex-col self-end ml-auto max-w-[80%]">
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex items-center gap-2 text-xs text-cyan-400 animate-pulse">
                      <Volume2 className="w-4 h-4 text-cyan-400 animate-bounce" />
                      <span className="font-mono">🎙️ Merekam perintah suara...</span>
                    </div>
                  </div>
                )}
                <div ref={chatBottomRef} />
              </div>

              {/* Quick Suggestion Commands Blocks */}
              <div className="p-2.5 bg-slate-950 border-t border-slate-850 flex gap-1.5 overflow-x-auto select-none no-scrollbar">
                {quickChips.map((chip) => (
                  <button
                    key={chip.text}
                    onClick={() => sendTelegramMessage(chip.text)}
                    className="flex-shrink-0 px-2.5 py-1 text-[10px] font-bold rounded-md bg-slate-900 text-indigo-300 hover:text-white border border-slate-800 hover:border-[#00f2ff]/30 hover:bg-slate-850 transition-all cursor-pointer font-sans"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              {/* Predefined voice prompt mockups */}
              <div className="px-2.5 pb-2 bg-slate-950 flex gap-1.5 overflow-x-auto select-none no-scrollbar border-b border-slate-850">
                <span className="text-[10px] text-slate-500 flex items-center gap-1 font-mono flex-shrink-0">
                  <Volume2 className="w-3 h-3 text-cyan-400" /> Suara AI:
                </span>
                {naturalVoiceProps.map((voiceText) => (
                  <button
                    key={voiceText}
                    onClick={() => testVoiceCommand(voiceText)}
                    className="flex-shrink-0 px-2 py-0.5 text-[9px] rounded-full bg-slate-900/60 text-slate-400 border border-slate-850 hover:bg-[#00f2ff]/5 hover:border-[#00f2ff]/30 hover:text-cyan-400 transition-all font-sans cursor-pointer"
                    title="Klik untuk mensimulasi rekaman perintah asisten suara"
                  >
                    "{voiceText}"
                  </button>
                ))}
              </div>

              {/* Chat Send Input Box */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (telegramInput.trim()) {
                    sendTelegramMessage(telegramInput);
                  }
                }}
                className="p-3 bg-slate-950 flex gap-2 border-t border-slate-850"
              >
                <input
                  id="telegram-text-input"
                  type="text"
                  value={telegramInput}
                  onChange={(e) => setTelegramInput(e.target.value)}
                  placeholder="Kirim perintah ke ESP8266..."
                  className="flex-1 bg-slate-900 border border-slate-800 focus:outline-none focus:border-[#00f2ff]/50 rounded-xl px-3.5 py-1.5 text-xs text-white placeholder-slate-500 font-sans"
                />
                <button
                  id="btn-send-message"
                  type="submit"
                  disabled={!telegramInput.trim() || isLoading}
                  className="p-2 rounded-xl bg-[#00f2ff] hover:bg-cyan-400 text-slate-950 disabled:bg-slate-800 disabled:text-slate-600 disabled:pointer-events-none transition-all flex items-center justify-center font-bold"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>

            {/* PHYSICAL SERIAL LOGS & BOT AUDIT NOTIFICATIONS */}
            <div className="bg-[#0f111a] border border-slate-800/80 rounded-2xl p-5 flex-grow flex flex-col justify-between overflow-hidden sm:h-[260px] lg:h-auto">
              <div>
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Database className="w-3.5 h-3.5 text-indigo-400" />
                    ESP8266 Serial Debug & Telegram Audit logs
                  </span>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                </h3>

                <div className="bg-slate-950/90 border border-slate-850 rounded-xl p-4 font-mono text-[10.5px] space-y-2 h-[220px] overflow-y-auto scrollbar-thin">
                  {state.notificationLogs && state.notificationLogs.length > 0 ? (
                    state.notificationLogs.map((log: LogEntry) => {
                      let colorClass = "text-slate-400";
                      if (log.source === "system") colorClass = "text-indigo-400";
                      if (log.source === "telegram") colorClass = "text-[#00f2ff]";
                      if (log.source === "device") colorClass = "text-emerald-400";
                      
                      return (
                        <div key={log.id} className="flex gap-2.5 items-start">
                          <span className="text-slate-600 opacity-80 flex-shrink-0">[{log.time}]</span>
                          <span className={`${colorClass} whitespace-pre-wrap leading-relaxed`}>{log.text}</span>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-slate-600 italic">Belum ada aktivitas debugging log...</div>
                  )}
                  <div ref={logBottomRef} />
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between text-[10px] font-mono text-slate-500 pt-1.5 border-t border-slate-850/30">
                <span>Buffer: Live Streaming Logs</span>
                <span>Active Core [Free RTOS]</span>
              </div>
            </div>

          </div>

        </div>

        {/* BOTTOM DECORATIVE FOOTER */}
        <footer className="mt-8 flex flex-col sm:flex-row justify-between items-center border-t border-slate-800/80 pt-6 gap-4">
          <div className="flex gap-6 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">CPU LOAD TYPE</span>
              <div className="w-24 h-1.5 bg-slate-900 rounded-full overflow-hidden">
                <div className="bg-emerald-500 h-full w-[9%]" />
              </div>
              <span className="text-[10px] font-mono text-slate-400">9.4%</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">WIFI SIGNAL dBm</span>
              <div className="flex items-end gap-0.5 h-3">
                <div className="w-1.5 h-[20%] bg-[#00f2ff]" />
                <div className="w-1.5 h-[45%] bg-[#00f2ff]" />
                <div className="w-1.5 h-[70%] bg-[#00f2ff]" />
                <div className="w-1.5 h-[95%] bg-[#00f2ff]" />
              </div>
              <span className="text-[10px] font-mono text-slate-400">-46 dBm</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono text-indigo-400">
                TLS SECURE POLLING [ON]
              </span>
            </div>
          </div>
          <div className="text-[9px] font-mono text-slate-500 uppercase tracking-widest text-center sm:text-right">
            Sistem Simulator Smart Home Telegram ESP8266 • Google AI Studio
          </div>
        </footer>

      </div>
    </div>
  );
}
