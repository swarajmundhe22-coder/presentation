import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { AlertTriangle, Home, RefreshCw, Hexagon } from "lucide-react";

export default function Custom500() {
  const router = useRouter();
  const [retrying, setRetrying] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleRetry = () => {
    setRetrying(true);
    router.reload();
  };

  return (
    <div className="min-h-dvh bg-[#07080d] flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full opacity-[0.04] blur-3xl"
          style={{ background: "radial-gradient(circle, #ff6b6b, transparent)" }}
        />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full opacity-[0.04] blur-3xl"
          style={{ background: "radial-gradient(circle, #ffd071, transparent)" }}
        />
        <div
          className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)',
            backgroundSize: '60px 60px',
          }}
        />
      </div>

      <div className="relative z-10 max-w-lg w-full text-center">
        {/* Icon */}
        <div className="flex items-center justify-center w-20 h-20 mx-auto mb-8 rounded-[2rem] bg-signal/10 border border-signal/20">
          <AlertTriangle className="w-10 h-10 text-signal" />
        </div>

        {/* Title */}
        <h1 className="text-6xl md:text-7xl font-black tracking-tight text-white mb-3">
          500
        </h1>
        <p className="text-xl font-semibold text-white/70 mb-2">
          Internal Server Error
        </p>
        <p className="text-base text-tertiary mb-8 max-w-sm mx-auto leading-relaxed">
          Something went wrong on our end. Our engineering team has been notified.
          Please try again or return to the homepage.
        </p>

        {/* Error details - rendered only on client to avoid hydration mismatch */}
        {mounted && (
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] mb-8 text-left">
            <p className="text-xs text-white/30 font-mono mb-2">Technical Details</p>
            <p className="text-xs text-white/40 font-mono leading-relaxed">
              Error: Internal Server Error (500)<br />
              Timestamp: {new Date().toISOString()}<br />
              Path: {window.location.pathname}
            </p>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={handleRetry}
            disabled={retrying}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-accent text-white text-sm font-bold hover:brightness-110 transition-all border border-accent/50"
          >
            {retrying ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Retrying...
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4" />
                Try Again
              </>
            )}
          </button>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white/[0.04] border border-white/[0.1] text-white/70 text-sm font-bold hover:bg-white/[0.08] hover:border-white/20 transition-all"
          >
            <Home className="w-4 h-4" />
            Go Home
          </Link>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-center gap-3 mt-12">
          <Hexagon className="w-4 h-4 text-accent/50" />
          <span className="text-xs text-white/20 font-mono">Predictive Corrosion Modeling</span>
        </div>
      </div>
    </div>
  );
}
