// ============================================================
// CORROSION Design System — CorrosionChart
// Multi-type chart component for electrochemical data visualization
// Supports: degradation, tafel, polarization, risk-heatmap, bar, line, pie
// ============================================================

"use client";

import React, { useMemo } from "react";
import { motion } from "framer-motion";
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Area, AreaChart, ScatterChart, Scatter, ZAxis, Legend,
} from "recharts";
import { cn } from "../../lib/utils";
import { fadeUpVariants } from "./animations";
import type { CorrosionChartProps, ChartDataPoint } from "./types";

/* ─── State Colors ─── */

const STATE_COLORS: Record<string, string> = {
  passive: "#2D8A7B",
  active: "#C94444",
  transient: "#D49B3D",
  pitting: "#B85533",
  crevice: "#4A8C6E",
  neutral: "#979189",
};

const PIE_PALETTE = [
  "#2D8A7B", "#C49B3D", "#C94444", "#B85533",
  "#4A8C6E", "#6B9EFF", "#9B59B6", "#F39C12",
];

/* ─── Custom Tooltip ─── */

function ChartTooltip({ active, payload, label }: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl bg-[rgba(18,18,18,0.92)] backdrop-blur-xl border border-white/[0.08] px-4 py-3 shadow-2xl">
      {label && (
        <p className="text-[11px] font-mono text-white/40 mb-1.5">{label}</p>
      )}
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center gap-2 text-xs">
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: entry.color }}
          />
          <span className="text-white/60">{entry.name}:</span>
          <span className="font-bold font-mono text-white/90">
            {typeof entry.value === "number" ? entry.value.toFixed(4) : entry.value}
          </span>
        </div>
      ))}
    </div>
  );
}

/* ─── Degradation Chart (area chart with threshold line) ─── */

function DegradationChart({ data, labels, threshold, uncertainty, animated }: {
  data: ChartDataPoint[];
  labels?: string[];
  threshold?: number;
  uncertainty?: boolean;
  animated?: boolean;
}) {
  const chartData = useMemo(() =>
    data.map((d, i) => ({
      name: labels?.[i] || d.label,
      rate: d.value,
      uncertainty: d.uncertainty,
      color: d.color,
    })),
  [data, labels]);

  const maxVal = Math.max(...chartData.map(d => d.rate), threshold || 0);

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="degradationGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C49B3D" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#C49B3D" stopOpacity={0.02} />
          </linearGradient>
          {uncertainty && (
            <linearGradient id="uncertaintyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6B9EFF" stopOpacity={0.15} />
              <stop offset="100%" stopColor="#6B9EFF" stopOpacity={0.02} />
            </linearGradient>
          )}
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
        <XAxis
          dataKey="name"
          tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 10, fontFamily: "monospace" }}
          axisLine={{ stroke: "rgba(255,255,255,0.06)" }}
          tickLine={false}
        />
        <YAxis
          tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 10, fontFamily: "monospace" }}
          axisLine={{ stroke: "rgba(255,255,255,0.06)" }}
          tickLine={false}
          domain={[0, maxVal * 1.15]}
        />
        <Tooltip content={<ChartTooltip />} />
        {threshold && (
          <Line
            type="monotone"
            dataKey={() => threshold}
            stroke="#C94444"
            strokeWidth={1.5}
            strokeDasharray="6 4"
            dot={false}
            name="Threshold"
          />
        )}
        <Area
          type="monotone"
          dataKey="rate"
          stroke="#C49B3D"
          strokeWidth={2}
          fill="url(#degradationGrad)"
          name="Corrosion Rate"
          animationDuration={animated ? 1200 : 0}
        />
        {uncertainty && (
          <Area
            type="monotone"
            dataKey="uncertainty"
            stroke="transparent"
            fill="url(#uncertaintyGrad)"
            name="Uncertainty"
            animationDuration={animated ? 1200 : 0}
          />
        )}
      </AreaChart>
    </ResponsiveContainer>
  );
}

/* ─── Tafel Plot (line chart with cathodic/anodic branches) ─── */

function TafelChart({ data, animated }: { data: ChartDataPoint[]; animated?: boolean }) {
  const chartData = useMemo(() =>
    data.map((d, i) => ({
      name: d.label,
      potential: d.value,
      index: i,
    })),
  [data]);

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
        <XAxis
          dataKey="name"
          tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 10, fontFamily: "monospace" }}
          axisLine={{ stroke: "rgba(255,255,255,0.06)" }}
          tickLine={false}
          label={{ value: "Log(i) / A·cm⁻²", position: "insideBottom", offset: -5, fill: "rgba(255,255,255,0.25)", fontSize: 10 }}
        />
        <YAxis
          tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 10, fontFamily: "monospace" }}
          axisLine={{ stroke: "rgba(255,255,255,0.06)" }}
          tickLine={false}
          label={{ value: "E / V vs SCE", angle: -90, position: "insideLeft", offset: 10, fill: "rgba(255,255,255,0.25)", fontSize: 10 }}
        />
        <Tooltip content={<ChartTooltip />} />
        <Line
          type="monotone"
          dataKey="potential"
          stroke="#6B9EFF"
          strokeWidth={2}
          dot={{ r: 3, fill: "#6B9EFF", stroke: "rgba(255,255,255,0.2)", strokeWidth: 1 }}
          activeDot={{ r: 5, stroke: "#6B9EFF", strokeWidth: 2 }}
          name="Potential"
          animationDuration={animated ? 1200 : 0}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

/* ─── Polarization Chart (scatter with connected lines) ─── */

function PolarizationChart({ data, animated }: { data: ChartDataPoint[]; animated?: boolean }) {
  const chartData = useMemo(() =>
    data.map(d => ({
      name: d.label,
      current: d.value,
      potential: d.uncertainty || d.value * 0.5,
    })),
  [data]);

  return (
    <ResponsiveContainer width="100%" height="100%">
      <ScatterChart margin={{ top: 10, right: 20, left: 10, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
        <XAxis
          type="category"
          dataKey="name"
          tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 10, fontFamily: "monospace" }}
          axisLine={{ stroke: "rgba(255,255,255,0.06)" }}
          tickLine={false}
        />
        <YAxis
          type="number"
          dataKey="current"
          tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 10, fontFamily: "monospace" }}
          axisLine={{ stroke: "rgba(255,255,255,0.06)" }}
          tickLine={false}
        />
        <ZAxis range={[60, 60]} />
        <Tooltip content={<ChartTooltip />} />
        <Scatter
          data={chartData}
          fill="#B85533"
          name="Polarization"
          animationDuration={animated ? 1200 : 0}
        />
      </ScatterChart>
    </ResponsiveContainer>
  );
}

/* ─── Risk Heatmap (scatter with size encoding) ─── */

function RiskHeatmapChart({ data, labels, animated }: {
  data: ChartDataPoint[];
  labels?: string[];
  animated?: boolean;
}) {
  const chartData = useMemo(() =>
    data.map((d, i) => ({
      name: labels?.[i] || d.label,
      risk: d.value,
      severity: d.uncertainty || d.value,
    })),
  [data, labels]);

  return (
    <ResponsiveContainer width="100%" height="100%">
      <ScatterChart margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
        <XAxis
          type="category"
          dataKey="name"
          tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 10, fontFamily: "monospace" }}
          axisLine={{ stroke: "rgba(255,255,255,0.06)" }}
          tickLine={false}
        />
        <YAxis
          type="number"
          dataKey="risk"
          tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 10, fontFamily: "monospace" }}
          axisLine={{ stroke: "rgba(255,255,255,0.06)" }}
          tickLine={false}
          label={{ value: "Risk Score", angle: -90, position: "insideLeft", offset: 10, fill: "rgba(255,255,255,0.25)", fontSize: 10 }}
        />
        <ZAxis type="number" dataKey="severity" range={[80, 400]} />
        <Tooltip
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            const d = payload[0].payload;
            return (
              <div className="rounded-xl bg-[rgba(18,18,18,0.92)] backdrop-blur-xl border border-white/[0.08] px-4 py-3 shadow-2xl">
                <p className="text-[11px] font-mono text-white/40 mb-1">{d.name}</p>
                <p className="text-xs text-white/90 font-bold">Risk: {d.risk?.toFixed(1)}</p>
              </div>
            );
          }}
        />
        <Scatter
          data={chartData}
          animationDuration={animated ? 1200 : 0}
        >
          {chartData.map((entry, i) => (
            <Cell
              key={i}
              fill={
                entry.risk > 0.7 ? "#C94444" :
                entry.risk > 0.4 ? "#D49B3D" :
                "#2D8A7B"
              }
              fillOpacity={0.7}
            />
          ))}
        </Scatter>
      </ScatterChart>
    </ResponsiveContainer>
  );
}

/* ─── Bar Chart ─── */

function BarChartViz({ data, labels, animated }: {
  data: ChartDataPoint[];
  labels?: string[];
  animated?: boolean;
}) {
  const chartData = useMemo(() =>
    data.map((d, i) => ({
      name: labels?.[i] || d.label,
      value: d.value,
      color: d.color || PIE_PALETTE[i % PIE_PALETTE.length],
    })),
  [data, labels]);

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
        <XAxis
          dataKey="name"
          tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 10, fontFamily: "monospace" }}
          axisLine={{ stroke: "rgba(255,255,255,0.06)" }}
          tickLine={false}
        />
        <YAxis
          tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 10, fontFamily: "monospace" }}
          axisLine={{ stroke: "rgba(255,255,255,0.06)" }}
          tickLine={false}
        />
        <Tooltip content={<ChartTooltip />} />
        <Bar dataKey="value" name="Value" radius={[6, 6, 0, 0]} animationDuration={animated ? 1200 : 0}>
          {chartData.map((entry, i) => (
            <Cell key={i} fill={entry.color} fillOpacity={0.75} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/* ─── Line Chart ─── */

function LineChartViz({ data, labels, animated }: {
  data: ChartDataPoint[];
  labels?: string[];
  animated?: boolean;
}) {
  const chartData = useMemo(() =>
    data.map((d, i) => ({
      name: labels?.[i] || d.label,
      value: d.value,
    })),
  [data, labels]);

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
        <XAxis
          dataKey="name"
          tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 10, fontFamily: "monospace" }}
          axisLine={{ stroke: "rgba(255,255,255,0.06)" }}
          tickLine={false}
        />
        <YAxis
          tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 10, fontFamily: "monospace" }}
          axisLine={{ stroke: "rgba(255,255,255,0.06)" }}
          tickLine={false}
        />
        <Tooltip content={<ChartTooltip />} />
        <Line
          type="monotone"
          dataKey="value"
          stroke="#6B9EFF"
          strokeWidth={2}
          dot={{ r: 3, fill: "#6B9EFF", stroke: "rgba(255,255,255,0.2)", strokeWidth: 1 }}
          activeDot={{ r: 5, stroke: "#6B9EFF", strokeWidth: 2 }}
          name="Value"
          animationDuration={animated ? 1200 : 0}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

/* ─── Pie Chart ─── */

function PieChartViz({ data, animated }: { data: ChartDataPoint[]; animated?: boolean }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius="45%"
          outerRadius="75%"
          paddingAngle={3}
          dataKey="value"
          nameKey="label"
          animationDuration={animated ? 1200 : 0}
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={1}
        >
          {data.map((entry, i) => (
            <Cell
              key={i}
              fill={entry.color || PIE_PALETTE[i % PIE_PALETTE.length]}
              fillOpacity={0.8}
            />
          ))}
        </Pie>
        <Tooltip
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            const d = payload[0].payload as ChartDataPoint;
            return (
              <div className="rounded-xl bg-[rgba(18,18,18,0.92)] backdrop-blur-xl border border-white/[0.08] px-4 py-3 shadow-2xl">
                <p className="text-[11px] font-mono text-white/40 mb-1">{d.label}</p>
                <p className="text-xs text-white/90 font-bold">{d.value.toFixed(2)}</p>
              </div>
            );
          }}
        />
        <Legend
          wrapperStyle={{ fontSize: 11, fontFamily: "monospace", color: "rgba(255,255,255,0.5)" }}
          formatter={(value) => <span className="text-white/50">{value}</span>}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

/* ─── Main Component ─── */

export const CorrosionChart: React.FC<CorrosionChartProps> = ({
  type,
  data,
  labels,
  height = 300,
  animated = true,
  interactive = true,
  className,
  title,
  subtitle,
  threshold,
  uncertainty,
}) => {
  const renderChart = () => {
    switch (type) {
      case "degradation":
        return <DegradationChart data={data} labels={labels} threshold={threshold} uncertainty={uncertainty} animated={animated} />;
      case "tafel":
        return <TafelChart data={data} animated={animated} />;
      case "polarization":
        return <PolarizationChart data={data} animated={animated} />;
      case "risk-heatmap":
        return <RiskHeatmapChart data={data} labels={labels} animated={animated} />;
      case "bar":
        return <BarChartViz data={data} labels={labels} animated={animated} />;
      case "line":
        return <LineChartViz data={data} labels={labels} animated={animated} />;
      case "pie":
        return <PieChartViz data={data} animated={animated} />;
      default:
        return <LineChartViz data={data} labels={labels} animated={animated} />;
    }
  };

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={fadeUpVariants}
      className={cn(
        "relative rounded-2xl overflow-hidden",
        "bg-white/[0.02] backdrop-blur-xl",
        "border border-white/[0.06]",
        interactive && "hover:border-white/[0.1] transition-colors",
        className
      )}
    >
      {/* Header */}
      {(title || subtitle) && (
        <div className="px-5 pt-4 pb-2">
          {title && (
            <h3 className="text-sm font-bold font-display text-white/80">{title}</h3>
          )}
          {subtitle && (
            <p className="text-[11px] font-mono text-white/30 mt-0.5">{subtitle}</p>
          )}
        </div>
      )}

      {/* Chart */}
      <div className="px-2 pb-2" style={{ height }}>
        {renderChart()}
      </div>
    </motion.div>
  );
};

export default CorrosionChart;
