import { useState, useRef, useEffect, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mail, Lock, Shield, Smartphone, ArrowRight, ArrowLeft,
  CheckCircle2, Loader2, Hexagon, Eye, EyeOff, User, Briefcase,
  GraduationCap, Building2, Globe, Phone,
} from "lucide-react";
import { beginSocialAuth, type SocialProvider } from "../../utils/socialAuth";
import { beginPhoneAuth } from "../../utils/socialAuth";
import { saveUserProfile, type UserRole, type UserProfileInput } from "../../utils/userProfile";
import type { AuthTokenResponse } from "../../types/domain";
import { storageGet, storageSet } from "@/lib/storageKeys";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

type RegisterStep = "form" | "otp" | "phone-input" | "phone-otp";

const ROLES: { value: UserRole; label: string; icon: React.ReactNode }[] = [
  { value: "student", label: "Student", icon: <GraduationCap className="w-4 h-4" /> },
  { value: "professional", label: "Professional", icon: <Briefcase className="w-4 h-4" /> },
  { value: "other", label: "Other", icon: <Globe className="w-4 h-4" /> },
];

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<RegisterStep>("form");

  // Profile fields
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<UserRole | null>(null);
  const [jobTitle, setJobTitle] = useState("");
  const [company, setCompany] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");

  // Auth state
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [phoneCode, setPhoneCode] = useState(["", "", "", "", "", ""]);
  const [phoneConfirm, setPhoneConfirm] = useState<((code: string) => Promise<void>) | null>(null);
  const [otpExpiry, setOtpExpiry] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [socialLoading, setSocialLoading] = useState<SocialProvider | null>(null);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const phoneCodeRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Redirect if already logged in
  useEffect(() => {
    if (typeof window !== "undefined" && storageGet("token")) {
      router.replace("/dashboard");
    }
  }, [router]);

  // OTP countdown
  useEffect(() => {
    if (otpExpiry <= 0 || (step !== "otp")) return;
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

  const passwordErrors: string[] = [];
  if (password && password.length < 8) passwordErrors.push("At least 8 characters");
  if (password && !/[A-Z]/.test(password)) passwordErrors.push("One uppercase letter");
  if (password && !/[0-9]/.test(password)) passwordErrors.push("One number");
  const passwordStrength = passwordErrors.length === 0 && password.length >= 8 ? "strong" : password.length > 0 ? "weak" : "none";

  const isFormValid =
    firstName.trim().length > 0 &&
    lastName.trim().length > 0 &&
    email.trim().length > 0 &&
    password.length >= 8 &&
    password === confirmPassword &&
    role !== null;

  async function saveProfileToFirestore(uid: string, authProvider: "email" | "google" | "phone") {
    const profileInput: UserProfileInput = {
      uid,
      email: email.trim().toLowerCase(),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      role: role || "other",
      jobTitle: jobTitle.trim(),
      company: company.trim(),
      phone: phoneNumber.trim(),
      authProvider,
    };
    await saveUserProfile(profileInput);
  }

  /** Map our frontend role to what the backend UserRole enum accepts */
  function mapRoleForBackend(ourRole: UserRole): string {
    if (ourRole === "professional") return "engineer";
    return "viewer"; // student & other both map to viewer
  }

  async function handleSendOtp(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      setLoading(false);
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/auth/register/request-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Only send fields the backend schema accepts
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
          role: mapRoleForBackend(role || "other"),
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        if (res.status === 409) throw new Error("An account with this email already exists");
        throw new Error(text.includes("already exists") ? "An account with this email already exists" : text);
      }

      const data: { expires_in_seconds: number; dev_otp?: string | null } = await res.json();
      setOtpExpiry(data.expires_in_seconds);
      setStep("otp");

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
      const res = await fetch(`${API_BASE}/auth/register/verify-otp`, {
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

      // Save profile to Firestore using email as the document key
      await saveProfileToFirestore(email.trim().toLowerCase(), "email");

      router.replace("/dashboard");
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
        nextPath: "/dashboard",
        emailHint: email,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Social sign-in unavailable");
    } finally {
      setSocialLoading(null);
    }
  }

  // --- Phone Auth ---

  async function handlePhoneAuthRegister() {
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
        // phoneConfirm handles token exchange, then we save profile
        storageSet("email", email.trim().toLowerCase());
        await saveProfileToFirestore(email.trim().toLowerCase(), "phone");
        router.replace("/dashboard");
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
        className="relative z-10 w-full max-w-lg"
      >
        {/* Logo */}
        <div className="text-center mb-6">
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
            {step === "form" ? (
              <motion.form
                key="form"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                onSubmit={handleSendOtp}
                className="space-y-4"
              >
                <div className="text-center mb-2">
                  <h1 className="text-2xl font-display font-bold tracking-tight">Create Account</h1>
                  <p className="text-sm text-white/40 mt-1">Join the platform with your professional profile</p>
                </div>

                {/* First Name + Last Name row */}
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="register-firstname" className="flex items-center gap-2 mb-2 text-xs font-display uppercase tracking-[0.18em] text-white/40">
                      <User className="w-3.5 h-3.5 text-accent" />
                      First Name
                    </label>
                    <input
                      id="register-firstname"
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="John"
                      required
                      className="w-full px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.07] text-white/85 text-sm placeholder:text-white/20 focus:outline-none focus:border-accent/40 focus:bg-white/[0.04] transition-all"
                    />
                  </div>
                  <div>
                    <label htmlFor="register-lastname" className="flex items-center gap-2 mb-2 text-xs font-display uppercase tracking-[0.18em] text-white/40">
                      <User className="w-3.5 h-3.5 text-accent" />
                      Last Name
                    </label>
                    <input
                      id="register-lastname"
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Doe"
                      required
                      className="w-full px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.07] text-white/85 text-sm placeholder:text-white/20 focus:outline-none focus:border-accent/40 focus:bg-white/[0.04] transition-all"
                    />
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label htmlFor="register-email" className="flex items-center gap-2 mb-2 text-xs font-display uppercase tracking-[0.18em] text-white/40">
                    <Mail className="w-3.5 h-3.5 text-accent" />
                    Email Address
                  </label>
                  <input
                    id="register-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    required
                    className="w-full px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.07] text-white/85 text-sm placeholder:text-white/20 focus:outline-none focus:border-accent/40 focus:bg-white/[0.04] transition-all"
                  />
                </div>

                {/* Role Selection */}
                <div>
                  <label className="flex items-center gap-2 mb-2 text-xs font-display uppercase tracking-[0.18em] text-white/40">
                    <Briefcase className="w-3.5 h-3.5 text-accent" />
                    I am a
                  </label>
                  <div className="grid sm:grid-cols-3 gap-2">
                    {ROLES.map((r) => (
                      <button
                        key={r.value}
                        type="button"
                        onClick={() => {
                          setRole(r.value);
                          if (r.value !== "professional") {
                            setJobTitle("");
                            setCompany("");
                          }
                        }}
                        className={`flex items-center justify-center gap-2 py-3 rounded-xl border text-xs font-medium transition-all ${
                          role === r.value
                            ? "border-accent/50 bg-accent/10 text-accent"
                            : "border-white/[0.07] bg-white/[0.02] text-white/50 hover:border-white/20 hover:text-white/70"
                        }`}
                      >
                        {r.icon}
                        {r.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Conditional fields based on role */}
                {role === "professional" && (
                  <>
                    <div>
                  <label htmlFor="register-jobtitle" className="flex items-center gap-2 mb-2 text-xs font-display uppercase tracking-[0.18em] text-white/40">
                    <Briefcase className="w-3.5 h-3.5 text-accent" />
                    Job Title
                  </label>
                  <input
                    id="register-jobtitle"
                    type="text"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Corrosion Engineer"
                    required
                    className="w-full px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.07] text-white/85 text-sm placeholder:text-white/20 focus:outline-none focus:border-accent/40 focus:bg-white/[0.04] transition-all"
                  />
                    </div>
                    <div>
                  <label htmlFor="register-company" className="flex items-center gap-2 mb-2 text-xs font-display uppercase tracking-[0.18em] text-white/40">
                    <Building2 className="w-3.5 h-3.5 text-accent" />
                    Company / Organization
                  </label>
                  <input
                    id="register-company"
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="e.g. Shell, ExxonMobil"
                    required
                    className="w-full px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.07] text-white/85 text-sm placeholder:text-white/20 focus:outline-none focus:border-accent/40 focus:bg-white/[0.04] transition-all"
                  />
                    </div>
                  </>
                )}

                {role === "student" && (
                  <>
                    <div>
                  <label htmlFor="register-field" className="flex items-center gap-2 mb-2 text-xs font-display uppercase tracking-[0.18em] text-white/40">
                    <GraduationCap className="w-3.5 h-3.5 text-accent" />
                    Field of Study
                  </label>
                  <input
                    id="register-field"
                    type="text"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Materials Science"
                    className="w-full px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.07] text-white/85 text-sm placeholder:text-white/20 focus:outline-none focus:border-accent/40 focus:bg-white/[0.04] transition-all"
                  />
                    </div>
                    <div>
                  <label htmlFor="register-university" className="flex items-center gap-2 mb-2 text-xs font-display uppercase tracking-[0.18em] text-white/40">
                    <Building2 className="w-3.5 h-3.5 text-accent" />
                    University / Institution
                  </label>
                  <input
                    id="register-university"
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="e.g. MIT, Stanford"
                    className="w-full px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.07] text-white/85 text-sm placeholder:text-white/20 focus:outline-none focus:border-accent/40 focus:bg-white/[0.04] transition-all"
                  />
                    </div>
                  </>
                )}

                {role === "other" && (
                  <div>
                  <label htmlFor="register-description" className="flex items-center gap-2 mb-2 text-xs font-display uppercase tracking-[0.18em] text-white/40">
                    <Globe className="w-3.5 h-3.5 text-accent" />
                    Description (optional)
                  </label>
                  <input
                    id="register-description"
                    type="text"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="Tell us a bit about yourself"
                    className="w-full px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.07] text-white/85 text-sm placeholder:text-white/20 focus:outline-none focus:border-accent/40 focus:bg-white/[0.04] transition-all"
                  />
                  </div>
                )}

                {/* Phone (optional, for phone auth) */}
                <div>
                  <label htmlFor="register-phone" className="flex items-center gap-2 mb-2 text-xs font-display uppercase tracking-[0.18em] text-white/40">
                    <Phone className="w-3.5 h-3.5 text-accent" />
                    Phone Number <span className="text-white/20 normal-case tracking-normal">(optional)</span>
                  </label>
                  <input
                    id="register-phone"
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="+1 (555) 123-4567"
                    className="w-full px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.07] text-white/85 text-sm placeholder:text-white/20 focus:outline-none focus:border-accent/40 focus:bg-white/[0.04] transition-all"
                  />
                </div>

                {/* Password */}
                <div>
                  <label htmlFor="register-password" className="flex items-center gap-2 mb-2 text-xs font-display uppercase tracking-[0.18em] text-white/40">
                    <Lock className="w-3.5 h-3.5 text-accent" />
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="register-password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a strong password"
                      required
                      minLength={8}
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
                  {password && passwordErrors.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {passwordErrors.map((err) => (
                        <p key={err} className="type-label text-orange-300/60 flex items-center gap-1">
                          <span className="w-1 h-1 rounded-full bg-orange-300/60" /> {err}
                        </p>
                      ))}
                    </div>
                  )}
                  {passwordStrength === "strong" && (
                    <p className="mt-1 type-label text-green-400/60 flex items-center gap-1">
                      <CheckCircle2 className="w-2.5 h-2.5" /> Strong password
                    </p>
                  )}
                </div>

                {/* Confirm Password */}
                <div>
                  <label htmlFor="register-confirm-password" className="flex items-center gap-2 mb-2 text-xs font-display uppercase tracking-[0.18em] text-white/40">
                    <Lock className="w-3.5 h-3.5 text-accent" />
                    Confirm Password
                  </label>
                  <input
                    id="register-confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    required
                    className="w-full px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.07] text-white/85 text-sm placeholder:text-white/20 focus:outline-none focus:border-accent/40 focus:bg-white/[0.04] transition-all"
                  />
                </div>

                {error && (
                  <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-red-300/80 text-center">
                    {error}
                  </motion.p>
                )}

                <button
                  type="submit"
                  disabled={loading || !isFormValid}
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

                {/* Phone sign-up button */}
                <button
                  type="button"
                  onClick={() => { setStep("phone-input"); setError(null); }}
                  disabled={loading}
                  className="w-full py-3 rounded-xl border border-white/[0.08] bg-white/[0.02] hover:border-accent/30 hover:bg-white/[0.04] transition-all disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center gap-3"
                >
                  <Smartphone className="w-5 h-5 text-white/60" />
                  <span className="text-xs font-medium text-white/50">Sign up with Phone</span>
                </button>

                <p className="text-center text-xs text-white/25">
                  Already have an account?{" "}
                  <Link href="/auth/login" className="text-accent hover:text-accent/80 transition-colors">
                    Sign in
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
                  <h1 className="text-2xl font-display font-bold tracking-tight">Verify Your Email</h1>
                  <p className="text-sm text-white/40 mt-1">
                    We sent a verification code to{" "}
                    <span className="text-white/70 font-medium">{email}</span>
                  </p>
                </div>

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
                    onClick={() => { setStep("form"); setOtp(["", "", "", "", "", ""]); setError(null); }}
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
                      Verify & Create Account <CheckCircle2 className="w-3.5 h-3.5" />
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
                onSubmit={(e) => { e.preventDefault(); handlePhoneAuthRegister(); }}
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
                  <h1 className="text-2xl font-display font-bold tracking-tight">Verify Your Phone</h1>
                  <p className="text-sm text-white/40 mt-1">Enter your phone number to receive an SMS code</p>
                </div>

                <div>
                  <label htmlFor="register-phone-input" className="flex items-center gap-2 mb-2 text-xs font-display uppercase tracking-[0.18em] text-white/40">
                    <Phone className="w-3.5 h-3.5 text-accent" />
                    Phone Number
                  </label>
                  <input
                    id="register-phone-input"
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
                    onClick={() => { setStep("form"); setError(null); }}
                    className="text-xs text-white/30 hover:text-white/50 transition-colors flex items-center justify-center gap-1 mx-auto"
                  >
                    <ArrowLeft className="w-3 h-3" /> Back to registration form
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
                      Verify & Create Account <CheckCircle2 className="w-3.5 h-3.5" />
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
