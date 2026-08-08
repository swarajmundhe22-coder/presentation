import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { motion } from "framer-motion";
import { Moon, Sun, Printer, Download, ArrowLeft, FileText } from "lucide-react";
import { generateEngineeringReport, type ReportData } from "../../utils/generateEngineeringReport";

export default function ReportPreviewPage() {
  const router = useRouter();
  const [htmlContent, setHtmlContent] = useState("");
  const [darkMode, setDarkMode] = useState(false);
  const [reportData, setReportData] = useState<ReportData | null>(null);

  useEffect(() => {
    // Try to load report from localStorage (set by ReportPreview component)
    try {
      const stored = localStorage.getItem("report_preview_data");
      if (stored) {
        const data = JSON.parse(stored) as ReportData;
        if (data && data.simulation_id && data.metrics) {
          setReportData(data);
          setHtmlContent(generateEngineeringReport(data, darkMode));
        }
      }
    } catch {
      // localStorage unavailable or corrupted data — show empty state
    }
  }, []);

  useEffect(() => {
    if (reportData) {
      setHtmlContent(generateEngineeringReport(reportData, darkMode));
    }
  }, [darkMode, reportData]);

  function handlePrint() {
    const iframe = document.getElementById("report-frame") as HTMLIFrameElement;
    iframe?.contentWindow?.print();
  }

  function handleDownload() {
    if (!htmlContent) return;
    const blob = new Blob([htmlContent], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `report-${reportData?.simulation_id || "preview"}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-dvh bg-[#0f172a]">
      {/* Toolbar */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="sticky top-0 z-50 flex items-center justify-between px-6 py-3 border-b border-white/[0.06] bg-[#0c0d14]/95 backdrop-blur-xl"
      >
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold text-softwhite/60 hover:text-softwhite hover:bg-white/[0.06] transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>
          <div className="w-px h-6 bg-white/[0.06]" />
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-accent" />
            <span className="text-sm font-bold text-softwhite">Report Preview</span>
            {reportData && (
              <span className="type-caption text-softwhite/40 font-mono">
                {reportData.simulation_id}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold text-softwhite/60 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] hover:border-white/[0.12] transition-all"
            title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
          >
            {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            {darkMode ? "Light" : "Dark"}
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold bg-accent/15 text-accent border border-accent/25 hover:bg-accent/25 transition-all"
          >
            <Printer className="w-3.5 h-3.5" />
            Print to PDF
          </button>
          <button
            onClick={handleDownload}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold text-softwhite/60 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            HTML
          </button>
        </div>
      </motion.div>

      {/* Report iframe */}
      <div className="bg-[#f1f5f9] min-h-[calc(100vh-52px)]">
        {htmlContent ? (
          <iframe
            id="report-frame"
            srcDoc={htmlContent}
            className="w-full border-none bg-white"
            style={{ height: "calc(100vh - 52px)" }}
            title="Report Preview"
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-[calc(100vh-52px)] gap-4">
            <div className="w-12 h-12 border-2 border-accent border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-softwhite/40">No report data found. Generate a report first.</p>
          </div>
        )}
      </div>
    </div>
  );
}
