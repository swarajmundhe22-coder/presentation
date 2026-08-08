import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FlaskConical, Save, RotateCcw, X, ChevronDown,
  CheckCircle, AlertCircle, Thermometer, Droplets, Beaker, Gauge
} from "lucide-react";
import DataConfidenceBadge from "./DataConfidenceBadge";

/* ─── Override type ─── */
export interface CityCalibrationOverride {
  severityFactor: number;
  humidity: number;
  temperature: number;
  chloride: number;
  timestamp: string;
  engineer?: string;
  notes?: string;
}

/* ─── Props ─── */
interface CalibrationOverridePanelProps {
  cityName: string;
  defaultValues: {
    severityFactor: number;
    humidity: number;
    temperature: number;
    chloride: number;
  };
  currentDataSource: "PUBLISHED_STUDY" | "ISO_STANDARD" | "INFERRED" | "USER_CALIBRATED";
  currentCitation: string;
  onSave: (overrides: CityCalibrationOverride) => void;
  onReset: () => void;
  isOverridden: boolean;
}

export default function CalibrationOverridePanel({
  cityName,
  defaultValues,
  currentDataSource,
  currentCitation,
  onSave,
  onReset,
  isOverridden,
}: CalibrationOverridePanelProps) {
  const [open, setOpen] = useState(false);
  const [sev, setSev] = useState(defaultValues.severityFactor);
  const [hum, setHum] = useState(defaultValues.humidity);
  const [temp, setTemp] = useState(defaultValues.temperature);
  const [chlor, setChlor] = useState(defaultValues.chloride);
  const [engineer, setEngineer] = useState("");
  const [notes, setNotes] = useState("");
  const [saved, setSaved] = useState(false);

  function handleSave() {
    onSave({
      severityFactor: sev,
      humidity: hum,
      temperature: temp,
      chloride: chlor,
      timestamp: new Date().toISOString(),
      engineer: engineer || undefined,
      notes: notes || undefined,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  function handleReset() {
    setSev(defaultValues.severityFactor);
    setHum(defaultValues.humidity);
    setTemp(defaultValues.temperature);
    setChlor(defaultValues.chloride);
    setEngineer("");
    setNotes("");
    onReset();
  }

  return (
    <div className="border-t border-white/[0.06] pt-2 mt-1">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 w-full py-1.5 px-2 rounded-lg hover:bg-white/[0.03] transition-colors type-label font-mono text-white/40 hover:text-white/70"
      >
        <FlaskConical className="w-3 h-3" />
        <span className="flex-1 text-left">
          {isOverridden ? "Calibration active — click to edit" : "Calibrate with field data"}
        </span>
        <ChevronDown className={`w-3 h-3 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-3 mt-1">
              <div className="flex items-center justify-between">
                <div>
                  <p className="type-caption font-semibold text-white/80">Calibration: {cityName}</p>
                  <p className="type-small font-mono text-white/30 mt-0.5">Override ISO/study data with site-specific measurements</p>
                </div>
                <DataConfidenceBadge
                  dataSource={isOverridden ? "USER_CALIBRATED" : currentDataSource}
                  citation={currentCitation}
                  compact
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="grid gap-0.5">
                  <span className="type-small font-mono text-white/50 flex items-center gap-1">
                    <Gauge className="w-2.5 h-2.5" /> Severity Factor
                  </span>
                  <input
                    type="number"
                    step={0.01}
                    min={0.5}
                    max={2.0}
                    value={sev}
                    onChange={(e) => setSev(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08] type-caption font-mono text-white/80 focus:outline-none focus:border-accent/50 transition-all"
                  />
                </label>
                <label className="grid gap-0.5">
                  <span className="type-small font-mono text-white/50 flex items-center gap-1">
                    <Droplets className="w-2.5 h-2.5" /> Humidity (%)
                  </span>
                  <input
                    type="number"
                    step={1}
                    min={0}
                    max={100}
                    value={hum}
                    onChange={(e) => setHum(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08] type-caption font-mono text-white/80 focus:outline-none focus:border-accent/50 transition-all"
                  />
                </label>
                <label className="grid gap-0.5">
                  <span className="type-small font-mono text-white/50 flex items-center gap-1">
                    <Thermometer className="w-2.5 h-2.5" /> Temp (°C)
                  </span>
                  <input
                    type="number"
                    step={0.5}
                    min={-10}
                    max={60}
                    value={temp}
                    onChange={(e) => setTemp(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08] type-caption font-mono text-white/80 focus:outline-none focus:border-accent/50 transition-all"
                  />
                </label>
                <label className="grid gap-0.5">
                  <span className="type-small font-mono text-white/50 flex items-center gap-1">
                    <Beaker className="w-2.5 h-2.5" /> Chloride (ppm)
                  </span>
                  <input
                    type="number"
                    step={1}
                    min={0}
                    max={1000}
                    value={chlor}
                    onChange={(e) => setChlor(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08] type-caption font-mono text-white/80 focus:outline-none focus:border-accent/50 transition-all"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="grid gap-0.5">
                  <span className="type-small font-mono text-white/50">Engineer Name (optional)</span>
                  <input
                    type="text"
                    value={engineer}
                    onChange={(e) => setEngineer(e.target.value)}
                    placeholder="e.g. S. Sharma"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08] type-body-sm font-mono text-white/80 placeholder:text-white/20 focus:outline-none focus:border-accent/50 transition-all"
                  />
                </label>
                <label className="grid gap-0.5">
                  <span className="type-small font-mono text-white/50">Notes (optional)</span>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. On-site measurement"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08] type-body-sm font-mono text-white/80 placeholder:text-white/20 focus:outline-none focus:border-accent/50 transition-all"
                  />
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                {isOverridden && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/[0.08] type-small font-mono text-white/50 hover:text-white/80 hover:border-white/20 transition-all"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                    Reset to ISO
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSave}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent/20 border border-accent/30 type-small font-mono text-accent font-bold hover:bg-accent/30 transition-all"
                >
                  {saved ? (
                    <>
                      <CheckCircle className="w-2.5 h-2.5" />
                      Saved
                    </>
                  ) : (
                    <>
                      <Save className="w-2.5 h-2.5" />
                      Apply Calibration
                    </>
                  )}
                </button>
              </div>

              {isOverridden && (
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-violet-500/10 border border-violet-500/20">
                  <CheckCircle className="w-2.5 h-2.5 text-violet-400 shrink-0" />
                  <span className="type-small font-mono text-violet-300/80">
                    User-calibrated values active for this city. Reset to revert to ISO-standard data.
                  </span>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
