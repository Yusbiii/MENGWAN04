import React from "react";
import { Lightbulb, Power } from "lucide-react";
import { motion } from "motion/react";

interface HouseMapProps {
  relays: boolean[];
  onToggleRelay: (index: number) => void;
  variasiMode: number;
}

export default function HouseMap({ relays, onToggleRelay, variasiMode }: HouseMapProps) {
  // Rooms properties
  const rooms = [
    {
      name: "Living Room (Relay 1)",
      label: "Lampu 1",
      desc: "Ruang Tamu",
      index: 0,
      color: "from-amber-500/10 to-transparent",
      activeColor: "bg-amber-400 text-slate-900 border-amber-400 shadow-lg shadow-amber-400/50",
      glowColor: "shadow-amber-400/30 ring-amber-400/20",
    },
    {
      name: "Bedroom (Relay 2)",
      label: "Lampu 2",
      desc: "Kamar Tidur",
      index: 1,
      color: "from-blue-500/10 to-transparent",
      activeColor: "bg-blue-400 text-slate-900 border-blue-400 shadow-lg shadow-blue-400/50",
      glowColor: "shadow-blue-400/30 ring-blue-400/20",
    },
    {
      name: "Kitchen (Relay 3)",
      label: "Lampu 3",
      desc: "Dapur",
      index: 2,
      color: "from-emerald-500/10 to-transparent",
      activeColor: "bg-emerald-400 text-slate-900 border-emerald-400 shadow-lg shadow-emerald-400/50",
      glowColor: "shadow-emerald-400/30 ring-emerald-400/20",
    },
    {
      name: "Bathroom (Relay 4)",
      label: "Lampu 4",
      desc: "Kamar Mandi",
      index: 3,
      color: "from-purple-500/10 to-transparent",
      activeColor: "bg-purple-400 text-slate-900 border-purple-400 shadow-lg shadow-purple-400/50",
      glowColor: "shadow-purple-400/30 ring-purple-400/20",
    },
  ];

  return (
    <div id="house-map-panel" className="relative bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-medium tracking-tight text-white flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse"></span>
            Denah Rumah & Status Relay
          </h3>
          <p className="text-xs text-slate-400">Klik ruangan atau ikon tombol untuk mengubah status relay secara instan.</p>
        </div>
        {variasiMode > 0 && (
          <span className="px-2.5 py-1 text-[10px] font-mono font-medium rounded-full bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 animate-pulse">
            VARIASI {variasiMode} AKTIF
          </span>
        )}
      </div>

      {/* Modern Grid Blueprint */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        {rooms.map((room) => {
          const isActive = relays[room.index];
          return (
            <div
              key={room.index}
              id={`room-card-${room.index}`}
              onClick={() => onToggleRelay(room.index)}
              className={`relative cursor-pointer select-none group h-40 rounded-xl border p-4 transition-all duration-300 flex flex-col justify-between overflow-hidden ${
                isActive
                  ? "bg-slate-800/80 border-slate-700/80 shadow-md"
                  : "bg-slate-950/40 border-slate-850 hover:bg-slate-850/40 hover:border-slate-800"
              }`}
            >
              {/* Glow Overlay when light is active */}
              {isActive && (
                <div className="absolute inset-0 bg-radial from-amber-500/15 via-transparent to-transparent opacity-80 pointer-events-none" />
              )}

              {/* Header inside room card */}
              <div className="flex items-center justify-between z-10">
                <div>
                  <h4 className="text-xs font-semibold tracking-wider uppercase text-slate-400 group-hover:text-white transition-colors">
                    {room.desc}
                  </h4>
                  <p className="text-[10px] font-mono text-slate-500">{room.name}</p>
                </div>

                {/* Status Badge */}
                <span
                  className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full transition-all flex items-center gap-1 ${
                    isActive
                      ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                      : "bg-slate-800 text-slate-500 border border-slate-705"
                  }`}
                >
                  <span className={`w-1 h-1 rounded-full ${isActive ? "bg-emerald-400 animate-ping" : "bg-slate-500"}`} />
                  {isActive ? "ON" : "OFF"}
                </span>
              </div>

              {/* Decorative Schematic Floorplan Lines */}
              <svg className="absolute inset-0 w-full h-full opacity-10 pointer-events-none stroke-current text-indigo-400" xmlns="http://www.w3.org/2000/svg">
                <line x1="10%" y1="10%" x2="90%" y2="10%" strokeDasharray="3,3" />
                <line x1="90%" y1="10%" x2="90%" y2="90%" strokeDasharray="3,3" />
                <line x1="10%" y1="90%" x2="90%" y2="90%" strokeDasharray="3,3" />
                <circle cx="50%" cy="50%" r="20" fill="none" strokeDasharray="1,2" />
              </svg>

              {/* Visual Bulb / Indicator */}
              <div className="flex items-end justify-between z-10 w-full">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all duration-300 ${
                      isActive
                        ? room.activeColor
                        : "bg-slate-900 text-slate-600 border-slate-800 group-hover:border-slate-700 group-hover:text-slate-400"
                    }`}
                  >
                    <Lightbulb className={`w-5 h-5 ${isActive ? "animate-pulse" : ""}`} />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white leading-none">{room.label}</div>
                    <div className="text-[10px] text-slate-500 font-mono mt-0.5">GPIO PIN: D{room.index}</div>
                  </div>
                </div>

                {/* Simple manual switch overlay trigger */}
                <button
                  id={`btn-toggle-relay-${room.index}`}
                  className={`p-1.5 rounded-lg border transition-all ${
                    isActive
                      ? "bg-slate-700/80 border-slate-600 text-white hover:bg-slate-600"
                      : "bg-slate-900 border-slate-800 text-slate-500 hover:text-white hover:border-slate-700"
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleRelay(room.index);
                  }}
                  title="Toggle Light"
                >
                  <Power className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick General Presets */}
      <div className="p-3 bg-slate-950/60 border border-slate-850 rounded-xl flex items-center justify-between">
        <span className="text-xs font-mono text-slate-400">Master Control:</span>
        <div className="flex gap-2">
          {/* We'll handle these in the App component, sending payloads to server */}
          <button
            id="btn-all-on"
            className="px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo-650 hover:bg-indigo-600 text-white shadow-sm border border-indigo-500/30 transition-all flex items-center gap-1.5"
            onClick={() => onToggleRelay(-1)} // Toggle negative to turn all on
          >
            Nyalakan Semua
          </button>
          <button
            id="btn-all-off"
            className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-all"
            onClick={() => onToggleRelay(-2)} // Toggle -2 to turn all off
          >
            Matikan Semua
          </button>
        </div>
      </div>
    </div>
  );
}
