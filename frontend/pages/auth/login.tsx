import { useState, useRef, useEffect, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { motion, AnimatePresence } from "framer-motion";
import { Mail, Lock, Shield, Smartphone, ArrowRight, ArrowLeft, CheckCircle2, Loader2, Hexagon, Eye, EyeOff, UserPlus } from "lucide-react";
import { beginSocialAuth, type SocialProvider } from "../../utils/socialAuth";
import { beginPhoneAuth } from "../../utils/socialAuth";
import type { AuthTokenResponse, RegistrationOtpChallengeResponse } from "../../types/domain";
import { storageGet, storageSet } from "@/lib/storageKeys";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

type LoginStep = "credentials" | "otp" | "phone-input" | "phone-otp";

export default function LoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<LoginStep>("credentials");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [phoneCode, setPhoneCode] = useState(["", "", "", "", "", ""]);
  const [phoneConfirm, setPhoneConfirm] = useState<((code: string) => Promise<void>) | null>(null);
  const phoneCodeRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [otpExpiry, setOtpExpiry] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [socialLoading, setSocialLoading] = useState<SocialProvider | null>(null);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [tokenChecked, setTokenChecked] = useState(false);

  // Check for existing token and redirect if logged in
  useEffect(() => {
    if (typeof window !== "undefined" && storageGet("token")) {
      const next = router.query.next as string || "/dashboard";
      router.replace(next);
    } else {
      setTokenChecked(true);
    }
  }, [router]);

  // OTP countdown
  useEffect(() => {
    if (otpExpiry <= 0 || step !== "otp") return;
    const timer = setInterval(() => {
      setOtpExpiry((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [otpExpiry, step]);

  // Auto-focus first OTP input
  useEffect(() => {
    if (step === "otp") {
      setTimeout(() => otpRefs.current[0]?.focus(), 100);
    }
  }, [step]);

  async function handleSendOtp(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/auth/login/request-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });

      if (!res.ok) {
        const text = await res.text();
        if (text.includes("Invalid credentials")) {
          throw new Error("Invalid email or password. If you don't have an account, please create one first.");
        }
        if (res.status === 404 || text.includes("not found") || text.includes("does not exist")) {
          throw new Error("No account found with this email. Please create an account first.");
        }
        throw new Error(text || `Login failed (${res.status})`);
      }

      const data: RegistrationOtpChallengeResponse = await res.json();
      setOtpExpiry(data.expires_in_seconds);
      setStep("otp");

      // Auto-fill OTP in dev mode
      if (data.dev_otp) {
        const digits = data.dev_otp.split("");
        setOtp(digits);
        setTimeout(() => {
          digits.forEach((d, i) => {
            if (otpRefs.current[i]) otpRefs.current[i]!.value = d;
          });
        }, 200);
      }
    } catch (err) {
      if (err instanceof TypeError && err.message === "Failed to fetch") {
        setError("Cannot reach the server. Make sure the backend is running on port 8000 (docker-compose up).");
      } else {
        setError(err instanceof Error ? err.message : "Failed to send verification code");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: FormEvent) {
    e.preventDefault();
    const otpCode = otp.join("");
    if (otpCode.length !== 6) {
      setError("Please enter the complete 6-digit code");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/auth/login/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), otp: otpCode }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text.includes("Invalid OTP") ? "Invalid code. Please try again." : text);
      }

      const data: AuthTokenResponse = await res.json();
      storageSet("token", data.access_token);
      if (data.refresh_token) {
        storageSet("refreshToken", data.refresh_token);
      }
      storageSet("email", email.trim().toLowerCase());

      router.replace(router.query.next as string || "/dashboard");
    } catch (err) {
      if (err instanceof TypeError && err.message === "Failed to fetch") {
        setError("Cannot reach the server. Make sure the backend is running on port 8000 (docker-compose up).");
      } else {
        setError(err instanceof Error ? err.message : "Verification failed");
      }
    } finally {
      setLoading(false);
    }
  }

  function handleOtpChange(index: number, value: string) {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);

    // Auto-advance to next input
    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  }

  function handleOtpKeyDown(index: number, e: React.KeyboardEvent) {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  }

  function handleOtpPaste(e: React.ClipboardEvent) {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    const newOtp = [...otp];
    pasted.split("").forEach((d, i) => {
      if (i < 6) newOtp[i] = d;
    });
    setOtp(newOtp);
  }

  async function handleSocialSignIn(provider: SocialProvider) {
    setSocialLoading(provider);
    setError(null);
    try {
      await beginSocialAuth(provider, {
        nextPath: router.query.next as string || "/dashboard",
        emailHint: email,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Social sign-in unavailable");
    } finally {
      setSocialLoading(null);
    }
  }

  async function handlePhoneAuth() {
    if (!phoneNumber || phoneNumber.replace(/\D/g, "").length < 10) {
      setError("Please enter a valid phone number");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await beginPhoneAuth(phoneNumber);
      setPhoneConfirm(() => result.confirm);
      setStep("phone-otp");
      setTimeout(() => phoneCodeRefs.current[0]?.focus(), 200);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send SMS code");
    } finally {
      setLoading(false);
    }
  }

  async function handlePhoneVerify() {
    const code = phoneCode.join("");
    if (code.length !== 6) {
      setError("Please enter the complete 6-digit code");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (phoneConfirm) {
        await phoneConfirm(code);
        storageSet("email", email.trim().toLowerCase());
        router.replace(router.query.next as string || "/dashboard");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid code. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handlePhoneCodeChange(index: number, value: string) {
    if (!/^\d*$/.test(value)) return;
    const newCode = [...phoneCode];
    newCode[index] = value.slice(-1);
    setPhoneCode(newCode);
    if (value && index < 5) {
      phoneCodeRefs.current[index + 1]?.focus();
    }
  }

  function handlePhoneCodeKeyDown(index: number, e: React.KeyboardEvent) {
    if (e.key === "Backspace" && !phoneCode[index] && index > 0) {
      phoneCodeRefs.current[index - 1]?.focus();
    }
  }

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  // Early return if token exists (redirect in progress); called after all hooks
  if (!tokenChecked && typeof window !== "undefined" && storageGet("token")) {
    return null;
  }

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
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-md"
      >
        {/* Logo */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-3 group">
            <div className="relative w-10 h-10">
              <div className="absolute inset-0 rounded-xl bg-accent/15 border border-accent/30 group-hover:bg-accent/25 transition-all" />
              <Hexagon className="absolute inset-1 w-8 h-8 text-accent/80 group-hover:text-accent transition-all" />
            </div>
            <span className="text-sm font-display font-bold tracking-[0.12em] uppercase text-white/70">
              Predictive Corrosion Modeling
            </span>
          </Link>
        </div>

        <div className="rounded-2xl border border-white/[0.06] bg-gradient-to-br from-white/[0.03] to-transparent p-6 md:p-8 backdrop-blur-sm">
          <AnimatePresence mode="wait">
            {step === "credentials" ? (
              <motion.form
                key="credentials"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                onSubmit={handleSendOtp}
                className="space-y-5"
              >
                <div className="text-center mb-2">
                  <h1 className="text-2xl font-display font-bold tracking-tight">Sign In</h1>
                  <p className="text-sm text-white/40 mt-1">Enter your credentials to receive a verification code</p>
                </div>

                {/* Email */}
                <div>
                  <label htmlFor="login-email" className="flex items-center gap-2 mb-2 text-xs font-display uppercase tracking-[0.18em] text-white/40">
                    <Mail className="w-3.5 h-3.5 text-accent" />
                    Email Address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    required
                    autoComplete="email"
                    className="w-full px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.07] text-white/85 text-sm placeholder:text-white/20 focus:outline-none focus:border-accent/40 focus:bg-white/[0.04] transition-all"
                  />
                </div>

                {/* Password */}
                <div>
                  <label htmlFor="login-password" className="flex items-center gap-2 mb-2 text-xs font-display uppercase tracking-[0.18em] text-white/40">
                    <Lock className="w-3.5 h-3.5 text-accent" />
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      required
                      minLength={8}
                      autoComplete="current-password"
                      className="w-full px-4 py-3 pr-12 rounded-xl bg-white/[0.02] border border-white/[0.07] text-white/85 text-sm placeholder:text-white/20 focus:outline-none focus:border-accent/40 focus:bg-white/[0.04] transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-white/25 hover:text-white/50 transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {error && (
                  <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-red-300/80 text-center">
                    {error}
                  </motion.p>
                )}

                <button
                  type="submit"
                  disabled={loading || !email || !password}
                  className="w-full py-3.5 rounded-xl bg-accent text-white font-display font-bold text-xs uppercase tracking-[0.22em] hover:brightness-110 transition-all disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      Send Verification Code <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>

                {/* Divider */}
                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-white/[0.06]" />
                  </div>
                  <div className="relative flex justify-center">
                    <span className="px-3 text-xs text-white/25 bg-[#0c0d14]">or continue with</span>
                  </div>
                </div>

                {/* Social buttons */}
                {/* Google sign-in button */}
                <button
                  type="button"
                  onClick={() => handleSocialSignIn("google")}
                  disabled={socialLoading !== null}
                  className="w-full py-3 rounded-xl border border-white/[0.08] bg-white/[0.02] hover:border-accent/30 hover:bg-white/[0.04] transition-all disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center gap-3"
                >
                  {socialLoading === "google" ? (
                    <Loader2 className="w-4 h-4 animate-spin text-accent" />
                  ) : (
                    <>
                      <svg className="w-5 h-5" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
                        <path fill="#FBBC05" d="M5.84 14.09a6.6 6.6 0 0 1-.35-2.09c0-.72.13-1.42.35-2.09V7.07H2.18A11 11 0 0 0 0 12c0 1.77.46 3.43 1.18 4.93l3.66-2.84z" />
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                      </svg>
                      <span className="text-xs font-medium text-white/50">Continue with Google</span>
                    </>
                  )}
                </button>

                {/* Phone sign-in button */}
                <button
                  type="button"                    onClick={() => { setStep("phone-input"); setError(null); setPhoneNumber(""); }}
                  disabled={loading}
                  aria-label="Sign in with phone number"
                  className="w-full py-3 rounded-xl border border-white/[0.08] bg-white/[0.02] hover:border-accent/30 hover:bg-white/[0.04] transition-all disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center gap-3"
                >
                  <Smartphone className="w-5 h-5 text-white/60" aria-hidden="true" />
                  <span className="text-xs font-medium text-white/50">Sign in with Phone</span>
                </button>

                <p className="text-center text-xs text-white/25">
                  Don&apos;t have an account?{" "}
                  <Link href="/auth/register" className="text-accent hover:text-accent/80 transition-colors inline-flex items-center gap-1">
                    <UserPlus className="w-3 h-3" /> Create one
                  </Link>
                </p>
              </motion.form>
            ) : step === "otp" ? (
              <motion.form
                key="otp"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                onSubmit={handleVerifyOtp}
                className="space-y-6"
              >
                <div className="text-center">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 200, damping: 15 }}
                    className="w-12 h-12 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center mx-auto mb-4"
                  >
                    <Shield className="w-6 h-6 text-accent" />
                  </motion.div>
                  <h1 className="text-2xl font-display font-bold tracking-tight">Check Your Email</h1>
                  <p className="text-sm text-white/40 mt-1">
                    We sent a verification code to{" "}
                    <span className="text-white/70 font-medium">{email}</span>
                  </p>
                </div>

                {/* OTP Input */}
                <div className="flex justify-center gap-2" onPaste={handleOtpPaste}>
                  {otp.map((digit, i) => (
                    <input
                      key={i}
                      ref={(el) => { otpRefs.current[i] = el; }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(i, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(i, e)}
                      className="w-11 h-14 text-center text-xl font-display font-bold bg-white/[0.02] border border-white/[0.1] rounded-xl text-white focus:outline-none focus:border-accent/40 focus:bg-white/[0.04] transition-all"
                    />
                  ))}
                </div>

                {error && (
                  <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-red-300/80 text-center">
                    {error}
                  </motion.p>
                )}

                <div className="flex items-center justify-between text-xs text-white/30">
                  <button
                    type="button"
                    onClick={() => { setStep("credentials"); setOtp(["", "", "", "", "", ""]); setError(null); }}
                    className="flex items-center gap-1 hover:text-white/50 transition-colors"
                  >
                    <ArrowLeft className="w-3 h-3" /> Back
                  </button>
                  <span className={otpExpiry <= 60 ? "text-orange-300/50" : ""}>
                    {otpExpiry > 0 ? formatTime(otpExpiry) : "Expired"}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={loading || otp.join("").length !== 6}
                  className="w-full py-3.5 rounded-xl bg-accent text-white font-display font-bold text-xs uppercase tracking-[0.22em] hover:brightness-110 transition-all disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      Verify & Sign In <CheckCircle2 className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </motion.form>
            ) : step === "phone-input" ? (
              <motion.form
                key="phone-input"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                onSubmit={(e) => { e.preventDefault(); handlePhoneAuth(); }}
                className="space-y-5"
              >
                <div className="text-center mb-2">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 200, damping: 15 }}
                    className="w-12 h-12 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center mx-auto mb-4"
                  >
                    <Smartphone className="w-6 h-6 text-accent" />
                  </motion.div>
                  <h1 className="text-2xl font-display font-bold tracking-tight">Phone Sign-In</h1>
                  <p className="text-sm text-white/40 mt-1">Enter your phone number to receive an SMS code</p>
                </div>

                <div>
                  <label htmlFor="phone-number" className="flex items-center gap-2 mb-2 text-xs font-display uppercase tracking-[0.18em] text-white/40">
                    <Smartphone className="w-3.5 h-3.5 text-accent" />
                    Phone Number
                  </label>
                  <input
                    id="phone-number"
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="+1 (555) 123-4567"
                    required
                    className="w-full px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.07] text-white/85 text-sm placeholder:text-white/20 focus:outline-none focus:border-accent/40 focus:bg-white/[0.04] transition-all"
                  />
                </div>

                {error && (
                  <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-red-300/80 text-center">
                    {error}
                  </motion.p>
                )}

                {/* Hidden button for reCAPTCHA binding */}
                <button id="phone-sign-in-btn" type="button" style={{ display: "none" }} />

                <button
                  type="submit"
                  disabled={loading || !phoneNumber || phoneNumber.replace(/\D/g, "").length < 10}
                  className="w-full py-3.5 rounded-xl bg-accent text-white font-display font-bold text-xs uppercase tracking-[0.22em] hover:brightness-110 transition-all disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      Send SMS Code <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>

                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => { setStep("credentials"); setError(null); }}
                    className="text-xs text-white/30 hover:text-white/50 transition-colors flex items-center justify-center gap-1 mx-auto"
                  >
                    <ArrowLeft className="w-3 h-3" /> Back to email sign-in
                  </button>
                </div>
              </motion.form>
            ) : step === "phone-otp" ? (
              <motion.form
                key="phone-otp"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                onSubmit={(e) => { e.preventDefault(); handlePhoneVerify(); }}
                className="space-y-6"
              >
                <div className="text-center">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 200, damping: 15 }}
                    className="w-12 h-12 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center mx-auto mb-4"
                  >
                    <Shield className="w-6 h-6 text-accent" />
                  </motion.div>
                  <h1 className="text-2xl font-display font-bold tracking-tight">Enter SMS Code</h1>
                  <p className="text-sm text-white/40 mt-1">
                    We sent a 6-digit code to{" "}
                    <span className="text-white/70 font-medium">{phoneNumber}</span>
                  </p>
                </div>

                <div className="flex justify-center gap-2" onPaste={(e) => {
                  e.preventDefault();
                  const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
                  const newCode = [...phoneCode];
                  pasted.split("").forEach((d, i) => {
                    if (i < 6) newCode[i] = d;
                  });
                  setPhoneCode(newCode);
                }}>
                  {phoneCode.map((digit, i) => (
                    <input
                      key={i}
                      ref={(el) => { phoneCodeRefs.current[i] = el; }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handlePhoneCodeChange(i, e.target.value)}
                      onKeyDown={(e) => handlePhoneCodeKeyDown(i, e)}
                      className="w-11 h-14 text-center text-xl font-display font-bold bg-white/[0.02] border border-white/[0.1] rounded-xl text-white focus:outline-none focus:border-accent/40 focus:bg-white/[0.04] transition-all"
                    />
                  ))}
                </div>

                {error && (
                  <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-red-300/80 text-center">
                    {error}
                  </motion.p>
                )}

                <div className="flex items-center justify-between text-xs text-white/30">
                  <button
                    type="button"
                    onClick={() => { setStep("phone-input"); setPhoneCode(["", "", "", "", "", ""]); setError(null); }}
                    className="flex items-center gap-1 hover:text-white/50 transition-colors"
                  >
                    <ArrowLeft className="w-3 h-3" /> Back
                  </button>
                  <button
                    type="button"
                    onClick={() => { setStep("phone-input"); setPhoneCode(["", "", "", "", "", ""]); setError(null); }}
                    className="hover:text-white/50 transition-colors"
                  >
                    Wrong number?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading || phoneCode.join("").length !== 6}
                  className="w-full py-3.5 rounded-xl bg-accent text-white font-display font-bold text-xs uppercase tracking-[0.22em] hover:brightness-110 transition-all disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      Verify & Sign In <CheckCircle2 className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </motion.form>
            ) : null}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
