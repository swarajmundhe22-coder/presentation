import { NextPage, NextPageContext } from "next";
import Link from "next/link";
import { motion } from "framer-motion";
import { AlertTriangle, Home, RefreshCw, Hexagon, FileQuestion } from "lucide-react";

interface ErrorProps {
  statusCode: number;
  message?: string;
}

const ErrorPage: NextPage<ErrorProps> = ({ statusCode, message }) => {
  const is404 = statusCode === 404;
  const title = is404 ? "404" : `${statusCode || "Error"}`;
  const subtitle = is404 ? "Page Not Found" : "Something Went Wrong";
  const description = is404
    ? "The page you're looking for doesn't exist or has been moved."
    : "An unexpected error occurred. Please try again or contact support if the problem persists.";
  const Icon = is404 ? FileQuestion : AlertTriangle;

  return (
    <div className="min-h-dvh bg-[#07080d] flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 pointer-events-none">
        <div
          className={`absolute -top-40 -right-40 w-96 h-96 rounded-full opacity-[0.04] blur-3xl`}
          style={{
            background: `radial-gradient(circle, ${is404 ? "#6b9eff" : "#ff6b6b"}, transparent)`,
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)',
            backgroundSize: "60px 60px",
          }}
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 max-w-lg w-full text-center"
      >
        <div
          className={`flex items-center justify-center w-20 h-20 mx-auto mb-8 rounded-[2rem] border ${
            is404 ? "bg-blue/10 border-blue/20" : "bg-signal/10 border-signal/20"
          }`}
        >
          <Icon className={`w-10 h-10 ${is404 ? "text-blue" : "text-signal"}`} />
        </div>

        <h1 className="text-6xl md:text-7xl font-black tracking-tight text-white mb-3">
          {title}
        </h1>
        <p className="text-xl font-semibold text-white/70 mb-2">{subtitle}</p>
        <p className="text-base text-tertiary mb-8 max-w-sm mx-auto leading-relaxed">
          {description}
        </p>

        {message && (
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] mb-8 text-left">
            <p className="text-xs text-white/30 font-mono mb-1">Details</p>
            <p className="text-xs text-white/40 font-mono">{message}</p>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          {!is404 && (
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-accent text-white text-sm font-bold hover:brightness-110 transition-all border border-accent/50"
            >
              <RefreshCw className="w-4 h-4" />
              Try Again
            </button>
          )}
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white/[0.04] border border-white/[0.1] text-white/70 text-sm font-bold hover:bg-white/[0.08] hover:border-white/20 transition-all"
          >
            <Home className="w-4 h-4" />
            Go Home
          </Link>
        </div>

        <div className="flex items-center justify-center gap-3 mt-12">
          <Hexagon className="w-4 h-4 text-accent/50" />
          <span className="text-xs text-white/20 font-mono">Predictive Corrosion Modeling</span>
        </div>
      </motion.div>
    </div>
  );
};

ErrorPage.getInitialProps = ({ res, err }: NextPageContext): ErrorProps => {
  const statusCode = res ? res.statusCode : err ? err.statusCode ?? 500 : 404;
  const message = err ? err.message : undefined;
  return { statusCode, message };
};

export default ErrorPage;
