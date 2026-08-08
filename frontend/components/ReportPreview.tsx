import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Printer, Download, ExternalLink, FileText, FileDown } from "lucide-react";
import { GeneratedReport } from "../types/domain";
import { generateEngineeringReport, getRiskColor } from "../utils/generateEngineeringReport";
import { downloadPdfReport } from "../utils/clientPdfGenerator";
import { CorrosionButton } from "./ui";

type ReportPreviewProps = {
  report: GeneratedReport;
  open: boolean;
  onClose: () => void;
};

export function ReportPreview({ report, open, onClose }: ReportPreviewProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [htmlContent, setHtmlContent] = useState<string>("");

  const risk = String(report.metrics.risk_classification || "Unknown");
  const riskColor = getRiskColor(risk);

  useEffect(() => {
    if (open && report) {
      setHtmlContent(generateEngineeringReport(report));
      // Store for standalone preview page
      localStorage.setItem("report_preview_data", JSON.stringify(report));
    }
  }, [open, report]);

  useEffect(() => {
    if (open) {
      const handleEsc = (e: KeyboardEvent) => {
        if (e.key === "Escape") onClose();
      };
      window.addEventListener("keydown", handleEsc);
      return () => window.removeEventListener("keydown", handleEsc);
    }
  }, [open, onClose]);

  const handlePrint = useCallback(() => {
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.print();
    }
  }, []);

  const handleOpenInNewTab = useCallback(() => {
    if (!htmlContent) return;
    const blob = new Blob([htmlContent], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank");
  }, [htmlContent]);

  const handleDownloadHtml = useCallback(() => {
    if (!htmlContent) return;
    const blob = new Blob([htmlContent], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `report-${report.simulation_id}.html`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }, [htmlContent, report.simulation_id]);

  const [pdfLoading, setPdfLoading] = useState(false);
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);
  const handleDownloadPdf = useCallback(async () => {
    setPdfLoading(true);
    try {
      await downloadPdfReport(report, report.simulation_id);
    } catch (err) {
      if (process.env.NODE_ENV === "development") console.error("PDF generation failed:", err);
    } finally {
      if (mountedRef.current) setPdfLoading(false);
    }
  }, [report]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[200] flex flex-col bg-[#0c0d14]"
          role="dialog"
          aria-modal="true"
          aria-label="Report Preview"
        >
          {/* Toolbar */}
          <motion.div
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.25, delay: 0.05 }}
            className="flex items-center justify-between px-5 py-3 border-b border-white/[0.06] bg-gradient-to-r from-[#0c0d14] via-[#111320] to-[#0c0d14]"
          >
            <div className="flex items-center gap-4">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-accent/10 border border-accent/20">
                <FileText className="w-4 h-4 text-accent" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-softwhite tracking-tight">Engineering Assessment Report</span>
                  <span
                    className="px-2 py-0.5 rounded-full type-label font-bold uppercase tracking-wider border"
                    style={{
                      color: riskColor,
                      borderColor: `${riskColor}40`,
                      backgroundColor: `${riskColor}10`,
                    }}
                  >
                    {report.metrics.risk_classification}
                  </span>
                </div>
                <p className="type-caption text-softwhite/40 font-mono mt-0.5">
                  sim: {report.simulation_id} &middot; {Number(report.metrics.corrosion_rate_mm_per_year).toFixed(4)} mm/yr &middot; {Number(report.metrics.estimated_lifespan_years).toFixed(1)} yr
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <CorrosionButton
                variant="pitting"
                size="sm"
                glow
                onClick={handleDownloadPdf}
                disabled={pdfLoading}
                icon={pdfLoading ? undefined : <FileDown className="w-3.5 h-3.5" />}
              >
                {pdfLoading ? "Generating..." : "Download PDF"}
              </CorrosionButton>
              <CorrosionButton
                variant="neutral"
                size="sm"
                glow={false}
                onClick={handlePrint}
                icon={<Printer className="w-3.5 h-3.5" />}
              >
                Print
              </CorrosionButton>
              <CorrosionButton
                variant="neutral"
                size="sm"
                glow={false}
                onClick={handleOpenInNewTab}
                icon={<ExternalLink className="w-3.5 h-3.5" />}
              >
                Open Tab
              </CorrosionButton>
              <CorrosionButton
                variant="neutral"
                size="sm"
                glow={false}
                onClick={handleDownloadHtml}
                icon={<Download className="w-3.5 h-3.5" />}
              >
                HTML
              </CorrosionButton>
              <CorrosionButton
                variant="neutral"
                size="sm"
                glow={false}
                onClick={() => window.open("/reports/preview", "_blank")}
                icon={<ExternalLink className="w-3.5 h-3.5" />}
              >
                Full Page
              </CorrosionButton>
              <div className="w-px h-6 bg-white/[0.06] mx-1" />
              <button
                type="button"
                onClick={onClose}
                className="flex items-center justify-center w-9 h-9 rounded-lg text-softwhite/40 hover:text-softwhite hover:bg-white/[0.06] transition-all duration-200"
                aria-label="Close preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>

          {/* Preview iframe */}
          <div className="flex-1 relative bg-[#f1f5f9]">
            {htmlContent ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3, delay: 0.1 }}
                className="w-full h-full"
              >
                <iframe
                  ref={iframeRef}
                  srcDoc={htmlContent}
                  className="w-full h-full border-none"
                  title="Report Preview"
                />
              </motion.div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full gap-4">
                <div className="w-12 h-12 border-2 border-accent border-t-transparent rounded-full animate-spin" />
                <div className="text-softwhite/40 text-sm font-medium">Generating report preview...</div>
              </div>
            )}
          </div>

          {/* Bottom status bar */}
          <motion.div
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.2, delay: 0.15 }}
            className="px-5 py-2 border-t border-white/[0.06] bg-[#0c0d14] flex items-center justify-between"
          >
            <div className="flex items-center gap-4">
              <p className="type-caption text-softwhite/30">
                <kbd className="px-1.5 py-0.5 rounded bg-white/[0.06] text-softwhite/40 font-mono type-small">Ctrl+P</kbd>
                {" "}or click &quot;Print to PDF&quot; &rarr; choose &quot;Save as PDF&quot; as destination
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="type-caption text-softwhite/20 font-mono">
                GIFIP Engine v3.2
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
