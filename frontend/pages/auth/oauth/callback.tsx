import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { motion } from "framer-motion";
import { Loader2, CheckCircle2, XCircle, Hexagon } from "lucide-react";
import { storageSet } from "@/lib/storageKeys";

export default function OAuthCallbackPage() {
  const router = useRouter();
  const [status, setStatus] = useState<"processing" | "success" | "error">("processing");
  const [errorMessage, setErrorMessage] = useState<string>("");

  useEffect(() => {
    if (!router.isReady) return;

    const { access_token, refresh_token, error, error_description, provider } = router.query;

    if (error) {
      setStatus("error");
      setErrorMessage(
        error_description
          ? decodeURIComponent(error_description as string).replace(/\+/g, " ")
          : "Authentication was declined or failed."
      );
      return;
    }

    if (access_token) {
      storageSet("token", access_token as string);
      if (refresh_token) {
        storageSet("refreshToken", refresh_token as string);
      }

      // Store the provider for display
      if (provider) {
        storageSet("authProvider", provider as string);
      }

      setStatus("success");

      const next = router.query.next as string || "/dashboard";
      setTimeout(() => {
        router.replace(next);
      }, 1500);
    } else {
      setStatus("error");
      setErrorMessage("No authentication response received. Please try signing in again.");
    }
  }, [router.isReady, router.query, router]);

  return (
    <div className="min-h-dvh bg-[#07080d] text-white flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background effects */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
          maskImage: 'radial-gradient(circle at 50% 30%, black 30%, transparent 80%)',
        }} />
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-sm"
      >
        <div className="rounded-2xl border border-white/[0.06] bg-gradient-to-br from-white/[0.03] to-transparent p-8 backdrop-blur-sm text-center">
          {/* Logo */}
          <Link href="/" className="inline-flex items-center gap-3 group mb-6">
            <div className="relative w-10 h-10">
              <div className="absolute inset-0 rounded-xl bg-accent/15 border border-accent/30 group-hover:bg-accent/25 transition-all" />
              <Hexagon className="absolute inset-1 w-8 h-8 text-accent/80 group-hover:text-accent transition-all" />
            </div>
            <span className="text-sm font-display font-bold tracking-[0.12em] uppercase text-white/70">
              Predictive Corrosion Modeling
            </span>
          </Link>

          {status === "processing" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-4"
            >
              <Loader2 className="w-10 h-10 animate-spin text-accent mx-auto" />
              <h1 className="text-xl font-display font-bold tracking-tight">Completing Sign In</h1>
              <p className="text-sm text-white/40">Please wait while we finalize your authentication...</p>
            </motion.div>
          )}

          {status === "success" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 200, damping: 15 }}
              >
                <CheckCircle2 className="w-12 h-12 text-green-400 mx-auto" />
              </motion.div>
              <h1 className="text-xl font-display font-bold tracking-tight">Signed In</h1>
              <p className="text-sm text-white/40">Redirecting you to the platform...</p>
            </motion.div>
          )}

          {status === "error" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <XCircle className="w-12 h-12 text-red-400 mx-auto" />
              <h1 className="text-xl font-display font-bold tracking-tight">Sign In Failed</h1>
              <p className="text-sm text-white/50">{errorMessage}</p>
              <div className="flex flex-col gap-3 mt-4">
                <Link
                  href="/auth/login"
                  className="w-full py-3 rounded-xl bg-accent text-white font-display font-bold text-xs uppercase tracking-[0.22em] hover:brightness-110 transition-all inline-block"
                >
                  Try Again
                </Link>
                <Link
                  href="/"
                  className="w-full py-3 rounded-xl border border-white/[0.1] text-white/60 font-display type-label uppercase tracking-[0.22em] hover:border-accent/30 hover:text-accent transition-all inline-block"
                >
                  Back to Home
                </Link>
              </div>
            </motion.div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
