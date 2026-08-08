import { FormEvent, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { Variants } from "framer-motion";
import {
  FlaskConical, BarChart3, FileText, Wrench, Scale,
  Ruler, Building2
} from "lucide-react";

import { LayoutShell } from "../components/LayoutShell";
import { CorrosionButton, CorrosionInput } from "../components/ui";
import { useApi } from "../hooks/useApi";

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1, delayChildren: 0.15 } }
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 16, filter: "blur(3px)" },
  visible: {
    opacity: 1, y: 0, filter: "blur(0px)",
    transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] }
  }
};

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
};

export default function IntelligenceHubPage() {
  const { run, loading } = useApi();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "Welcome to the PCM Intelligence Hub. I can help you with corrosion analysis, simulation guidance, report interpretation, and infrastructure risk assessment. How can I assist your engineering workflow today?",
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: input.trim(),
      timestamp: new Date()
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");

    try {
      const response = await run<{ response: string }>("/copilot/chat", {
        method: "POST",
        body: JSON.stringify({ user_input: input.trim() })
      });

      const assistantMsg: Message = {
        id: `ai-${Date.now()}`,
        role: "assistant",
        content: response.response,
        timestamp: new Date()
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      const errorMsg: Message = {
        id: `err-${Date.now()}`,
        role: "assistant",
        content: "I encountered an error processing your request. Please try rephrasing or check your connection.",
        timestamp: new Date()
      };
      setMessages((prev) => [...prev, errorMsg]);
    }
  }

  const quickActions = [
    { label: "Analyze corrosion for Mumbai coastal bridge", prompt: "Run a corrosion analysis for a coastal bridge in Mumbai with 25C, 75% RH, 250ppm chloride" },
    { label: "Compare two simulation scenarios", prompt: "Help me compare two simulation scenarios for carbon steel in marine vs inland environments" },
    { label: "Generate maintenance recommendation", prompt: "Generate a maintenance recommendation for a structure with 0.15 mm/yr corrosion rate and 12 years remaining life" },
    { label: "Explain ISO 9223 classification", prompt: "Explain what ISO 9223 corrosivity category would apply to a coastal industrial zone" }
  ];

  return (
    <LayoutShell
      title="PCM Intelligence Hub"
      subtitle="AI-assisted engineering intelligence — query corrosion models, interpret results, and guide decision-making."
    >
      <motion.div variants={containerVariants} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.1 }}>
        {/* Hero Header */}
        <motion.div variants={itemVariants} className="glass-illuminated mb-6 rounded-xl p-6">
          <p className="type-label mb-1">Engineering Assistant</p>
          <h2 className="mission-header mb-2">Ask anything about your infrastructure assets.</h2>
          <p className="type-body-sm text-white/40 max-w-2xl">
            The Intelligence Hub understands corrosion science, ISO standards, material properties, and your project's simulation history.
          </p>
        </motion.div>

        <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
          {/* Chat Panel */}
          <motion.div variants={itemVariants} className="glass-md rounded-xl border border-white/[0.06] flex flex-col" style={{ minHeight: "480px", maxHeight: "600px" }}>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              <AnimatePresence initial={false}>
                {messages.map((msg) => (
                  <motion.div key={msg.id}
                    initial={{ opacity: 0, y: 12, filter: "blur(4px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[85%] rounded-xl p-3 text-sm ${
                      msg.role === "user"
                        ? "bg-accent/15 border border-accent/30 text-white"
                        : "bg-white/[0.03] border border-white/[0.06] text-white/90"
                    }`}>
                      <p className="type-small font-semibold mb-1 opacity-50">{msg.role === "user" ? "You" : "PCM"}</p>
                      <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              {loading && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
                  <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-3 text-sm text-white/60">
                    <span className="inline-flex gap-1">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
                      <span className="h-2 w-2 animate-pulse rounded-full bg-purple-400" style={{ animationDelay: "0.2s" }} />
                      <span className="h-2 w-2 animate-pulse rounded-full bg-blue-400" style={{ animationDelay: "0.4s" }} />
                    </span>
                  </div>
                </motion.div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSend} className="flex items-end gap-2 border-t border-white/[0.06] p-3">
              <CorrosionInput value={input} onChange={(val) => setInput(val)} placeholder="Ask about corrosion, materials, or simulations..." disabled={loading} />
              <CorrosionButton variant="cathode" size="md" glow type="submit" disabled={loading || !input.trim()}>Send</CorrosionButton>
            </form>
          </motion.div>

          {/* Sidebar */}
          <motion.div variants={itemVariants} className="space-y-3">
            <div className="glass-sm rounded-xl border border-white/[0.04] p-4">
              <p className="type-label text-white/50">Quick Actions</p>
              <div className="mt-2 space-y-2">
                {quickActions.map((action) => (
                  <button key={action.label} type="button" onClick={() => setInput(action.prompt)}
                    className="w-full rounded-lg border border-white/[0.06] bg-white/[0.02] p-2 text-left type-small text-white/70 transition hover:border-accent/30 hover:text-white btn-press">
                    {action.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="glass-sm rounded-xl border border-white/[0.04] p-4">
              <p className="type-label text-white/50">Capabilities</p>
              <div className="mt-2 space-y-1 type-small text-white/60">
                <p className="flex items-center gap-2"><FlaskConical className="w-3 h-3 text-blue-400" /> Corrosion rate analysis</p>
                <p className="flex items-center gap-2"><Building2 className="w-3 h-3 text-accent" /> Material recommendations</p>
                <p className="flex items-center gap-2"><BarChart3 className="w-3 h-3 text-emerald-400" /> Simulation interpretation</p>
                <p className="flex items-center gap-2"><FileText className="w-3 h-3 text-orange-400" /> Report summarization</p>
                <p className="flex items-center gap-2"><Scale className="w-3 h-3 text-magenta" /> Risk classification guidance</p>
                <p className="flex items-center gap-2"><Wrench className="w-3 h-3 text-yellow-400" /> Maintenance planning</p>
                <p className="flex items-center gap-2"><Ruler className="w-3 h-3 text-cyan-400" /> Code compliance queries</p>
              </div>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </LayoutShell>
  );
}
