import React, { useState, useEffect } from "react";
import { Thermometer, Droplets, RefreshCw } from "lucide-react";

interface SensorPanelProps {
  temperature: number;
  humidity: number;
  lastUpdated: string;
  onUpdateSensor: (temp: number, hum: number) => void;
}

export default function SensorPanel({
  temperature,
  humidity,
  lastUpdated,
  onUpdateSensor,
}: SensorPanelProps) {
  const [localTemp, setLocalTemp] = useState(temperature);
  const [localHum, setLocalHum] = useState(humidity);

  // Keep local sliders in sync if the parent changes them
  useEffect(() => {
    setLocalTemp(temperature);
  }, [temperature]);

  useEffect(() => {
    setLocalHum(humidity);
  }, [humidity]);

  // Handle live sliding with parent update
  const handleTempChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setLocalTemp(val);
    onUpdateSensor(val, localHum);
  };

  const handleHumChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setLocalHum(val);
    onUpdateSensor(localTemp, val);
  };

  const randomizeValues = () => {
    const temp = +(15 + Math.random() * 25).toFixed(1); // 15C to 40C
    const hum = +(30 + Math.random() * 60).toFixed(1);  // 30% to 90%
    setLocalTemp(temp);
    setLocalHum(hum);
    onUpdateSensor(temp, hum);
  };

  return (
    <div id="sensor-panel" className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-medium tracking-tight text-white flex items-center gap-2">
              <Thermometer className="w-5 h-5 text-indigo-400" />
              Sensor DHT11 / DHT22
            </h3>
            <p className="text-xs text-slate-400">Sesuaikan temperatur dan kelembaban lingkungan simulasi.</p>
          </div>
          <button
            id="btn-randomize-sensor"
            onClick={randomizeValues}
            className="p-1.5 rounded-lg bg-slate-850 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700 hover:bg-slate-800 transition-all flex items-center gap-1 text-[10px] font-mono"
            title="Acak Nilai Sensor"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Randomize
          </button>
        </div>

        {/* Big Visual Gauges Grid */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          {/* Temperature card */}
          <div className="bg-slate-950/60 border border-slate-850 rounded-xl p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-400">Temperatur</span>
              <Thermometer className="w-4 h-4 text-orange-400" />
            </div>
            <div className="flex items-baseline gap-1 my-2">
              <span className="text-3xl font-extrabold tracking-tight text-white">
                {temperature.toFixed(1)}
              </span>
              <span className="text-sm font-semibold text-slate-400">°C</span>
            </div>
            {/* Visual Arc Level Meter */}
            <div className="w-full bg-slate-850 h-2 rounded-full overflow-hidden mb-4">
              <div
                className="bg-gradient-to-r from-orange-400 to-red-500 h-full rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(0, ((temperature - 10) / 40) * 100))}%` }}
              />
            </div>
            {/* Interactive Slider Input */}
            <div className="mt-1">
              <div className="flex justify-between text-[10px] text-slate-500 font-mono mb-1">
                <span>10°C</span>
                <span>{localTemp.toFixed(1)}°C</span>
                <span>50°C</span>
              </div>
              <input
                id="input-range-temperature"
                type="range"
                min="10"
                max="50"
                step="0.5"
                value={localTemp}
                onChange={handleTempChange}
                className="w-full accent-orange-400 cursor-pointer"
              />
            </div>
          </div>

          {/* Humidity card */}
          <div className="bg-slate-950/60 border border-slate-850 rounded-xl p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-400">Kelembapan</span>
              <Droplets className="w-4 h-4 text-sky-450" />
            </div>
            <div className="flex items-baseline gap-1 my-2">
              <span className="text-3xl font-extrabold tracking-tight text-white">
                {humidity.toFixed(1)}
              </span>
              <span className="text-sm font-semibold text-slate-400">%</span>
            </div>
            {/* Visual Level Meter */}
            <div className="w-full bg-slate-850 h-2 rounded-full overflow-hidden mb-4">
              <div
                className="bg-gradient-to-r from-sky-400 to-blue-500 h-full rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(0, humidity))}%` }}
              />
            </div>
            {/* Interactive Slider Input */}
            <div className="mt-1">
              <div className="flex justify-between text-[10px] text-slate-500 font-mono mb-1">
                <span>20%</span>
                <span>{localHum.toFixed(1)}%</span>
                <span>100%</span>
              </div>
              <input
                id="input-range-humidity"
                type="range"
                min="20"
                max="100"
                step="1"
                value={localHum}
                onChange={handleHumChange}
                className="w-full accent-blue-400 cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Sensor Info Summary */}
      <div className="text-[11px] font-mono text-slate-500 flex justify-between items-center bg-slate-950/40 p-2.5 rounded-lg border border-slate-850/60">
        <span>Suhu Minimum: 10°C - Max: 50°C</span>
        <span className="text-slate-400">Pembaruan: {lastUpdated}</span>
      </div>
    </div>
  );
}
