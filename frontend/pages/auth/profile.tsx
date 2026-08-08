import { useState, useEffect, FormEvent } from "react";
import { SkeletonCard } from "../../components/ui-states";
import Link from "next/link";
import { useRouter } from "next/router";
import { motion } from "framer-motion";
import {
  User, Mail, Briefcase, Building2, GraduationCap, Globe, Phone,
  CheckCircle2, Loader2, Hexagon, ArrowLeft, Save, LogOut,
} from "lucide-react";
import { getUserProfile, saveUserProfile, type UserProfile, type UserRole, type UserProfileInput } from "../../utils/userProfile";
import { storageGet, storageSet, storageRemove } from "@/lib/storageKeys";

const ROLES: { value: UserRole; label: string }[] = [
  { value: "student", label: "Student" },
  { value: "professional", label: "Professional" },
  { value: "other", label: "Other" },
];

export default function ProfilePage() {
  const router = useRouter();

  // Profile fields
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("professional");
  const [jobTitle, setJobTitle] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");

  // Auth state
  const [uid, setUid] = useState<string>("");
  const [authProvider, setAuthProvider] = useState<"email" | "google" | "phone">("email");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Load profile on mount
  useEffect(() => {
    loadProfile();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function loadProfile() {
    setLoading(true);
    try {
      // Determine current user from localStorage
      const token = storageGet("token");
      if (!token) {
        router.replace("/auth/login");
        return;
      }

      // Try to get profile from decoded email (stored at login)
      const storedEmail = storageGet("email");
      const provider = storageGet("authProvider") || "email";
      setAuthProvider(provider as "email" | "google" | "phone");

      if (storedEmail) {
        setEmail(storedEmail);
        const profile = await getUserProfile(storedEmail);
        if (profile) {
          applyProfile(profile);
          return;
        }
      }

      // Fallback: try to decode JWT to get email
      try {
        const payload = JSON.parse(atob(token.split(".")[1]));
        const jwtEmail = (payload.sub || payload.email || "").toLowerCase();
        if (jwtEmail) {
          setEmail(jwtEmail);
          const profile = await getUserProfile(jwtEmail);
          if (profile) {
            applyProfile(profile);
            return;
          }
        }
      } catch {
        // silent
      }

      // Still no profile — let user fill one out
      setEmail(storedEmail || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load profile");
    } finally {
      setLoading(false);
    }
  }

  function applyProfile(profile: UserProfile) {
    setFirstName(profile.firstName);
    setLastName(profile.lastName);
    setEmail(profile.email);
    setRole(profile.role);
    setJobTitle(profile.jobTitle);
    setCompany(profile.company);
    setPhone(profile.phone);
    setUid(profile.uid);
    setAuthProvider(profile.authProvider);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(false);

    try {
      const token = storageGet("token");
      if (!token) {
        router.replace("/auth/login");
        return;
      }

      const documentId = uid || email;
      if (!documentId) {
        setError("No user identifier found. Please re-login.");
        return;
      }

      const input: UserProfileInput = {
        uid: documentId,
        email: email.trim().toLowerCase(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        role,
        jobTitle: jobTitle.trim(),
        company: company.trim(),
        phone: phone.trim(),
        authProvider,
      };

      await saveUserProfile(input);
      setSuccess(true);
      storageSet("email", email.trim().toLowerCase());
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setSaving(false);
    }
  }

  function handleLogout() {
    storageRemove("token");
    storageRemove("refreshToken");
    storageRemove("authProvider");
    storageRemove("email");
    router.replace("/auth/login");
  }

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-8">
        <div className="space-y-3 w-full max-w-md">
          <SkeletonCard lines={4} />
          <SkeletonCard lines={3} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[#07080d] text-white flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background */}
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
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <Link href="/dashboard" className="flex items-center gap-2 text-xs text-white/40 hover:text-white/60 transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Dashboard
          </Link>
          <Link href="/" className="inline-flex items-center gap-2 group">
            <div className="relative w-8 h-8">
              <div className="absolute inset-0 rounded-lg bg-accent/15 border border-accent/30 group-hover:bg-accent/25 transition-all" />
              <Hexagon className="absolute inset-1 w-6 h-6 text-accent/80 group-hover:text-accent transition-all" />
            </div>
            <span className="type-label font-display font-bold tracking-[0.12em] uppercase text-white/50">
              Predictive Corrosion Modeling
            </span>
          </Link>
        </div>

        <div className="rounded-2xl border border-white/[0.06] bg-gradient-to-br from-white/[0.03] to-transparent p-6 md:p-8 backdrop-blur-sm">
          <motion.form onSubmit={handleSave} className="space-y-4">
            <div className="text-center mb-4">
              <div className="w-16 h-16 rounded-2xl bg-accent/10 border border-accent/20 flex items-center justify-center mx-auto mb-3">
                <User className="w-8 h-8 text-accent" />
              </div>
              <h1 className="text-2xl font-display font-bold tracking-tight">Profile Settings</h1>
              <p className="text-sm text-white/40 mt-1">Manage your personal information</p>
            </div>

            {/* Email (read-only) */}
            <div>
              <label className="flex items-center gap-2 mb-2 text-xs font-display uppercase tracking-[0.18em] text-white/40">
                <Mail className="w-3.5 h-3.5 text-accent" />
                Email Address
              </label>
              <input
                type="email"
                value={email}
                readOnly
                className="w-full px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.07] text-white/50 text-sm cursor-not-allowed"
              />
            </div>

            {/* First Name + Last Name */}
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="flex items-center gap-2 mb-2 text-xs font-display uppercase tracking-[0.18em] text-white/40">
                  <User className="w-3.5 h-3.5 text-accent" />
                  First Name
                </label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.07] text-white/85 text-sm placeholder:text-white/20 focus:outline-none focus:border-accent/40 focus:bg-white/[0.04] transition-all"
                />
              </div>
              <div>
                <label className="flex items-center gap-2 mb-2 text-xs font-display uppercase tracking-[0.18em] text-white/40">
                  <User className="w-3.5 h-3.5 text-accent" />
                  Last Name
                </label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.07] text-white/85 text-sm placeholder:text-white/20 focus:outline-none focus:border-accent/40 focus:bg-white/[0.04] transition-all"
                />
              </div>
            </div>

            {/* Role */}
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
                    className={`py-3 rounded-xl border text-xs font-medium transition-all ${
                      role === r.value
                        ? "border-accent/50 bg-accent/10 text-accent"
                        : "border-white/[0.07] bg-white/[0.02] text-white/50 hover:border-white/20 hover:text-white/70"
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Conditional fields */}
            {role === "professional" && (
              <>
                <div>
                  <label className="flex items-center gap-2 mb-2 text-xs font-display uppercase tracking-[0.18em] text-white/40">
                    <Briefcase className="w-3.5 h-3.5 text-accent" />
                    Job Title
                  </label>
                  <input
                    type="text"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Corrosion Engineer"
                    className="w-full px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.07] text-white/85 text-sm placeholder:text-white/20 focus:outline-none focus:border-accent/40 focus:bg-white/[0.04] transition-all"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-2 mb-2 text-xs font-display uppercase tracking-[0.18em] text-white/40">
                    <Building2 className="w-3.5 h-3.5 text-accent" />
                    Company / Organization
                  </label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="e.g. Shell, ExxonMobil"
                    className="w-full px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.07] text-white/85 text-sm placeholder:text-white/20 focus:outline-none focus:border-accent/40 focus:bg-white/[0.04] transition-all"
                  />
                </div>
              </>
            )}

            {role === "student" && (
              <>
                <div>
                  <label className="flex items-center gap-2 mb-2 text-xs font-display uppercase tracking-[0.18em] text-white/40">
                    <GraduationCap className="w-3.5 h-3.5 text-accent" />
                    Field of Study
                  </label>
                  <input
                    type="text"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Materials Science"
                    className="w-full px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.07] text-white/85 text-sm placeholder:text-white/20 focus:outline-none focus:border-accent/40 focus:bg-white/[0.04] transition-all"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-2 mb-2 text-xs font-display uppercase tracking-[0.18em] text-white/40">
                    <Building2 className="w-3.5 h-3.5 text-accent" />
                    University / Institution
                  </label>
                  <input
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
                <label className="flex items-center gap-2 mb-2 text-xs font-display uppercase tracking-[0.18em] text-white/40">
                  <Globe className="w-3.5 h-3.5 text-accent" />
                  Description
                </label>
                <input
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="Tell us a bit about yourself"
                  className="w-full px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.07] text-white/85 text-sm placeholder:text-white/20 focus:outline-none focus:border-accent/40 focus:bg-white/[0.04] transition-all"
                />
              </div>
            )}

            {/* Phone */}
            <div>
              <label className="flex items-center gap-2 mb-2 text-xs font-display uppercase tracking-[0.18em] text-white/40">
                <Phone className="w-3.5 h-3.5 text-accent" />
                Phone Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (555) 123-4567"
                className="w-full px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.07] text-white/85 text-sm placeholder:text-white/20 focus:outline-none focus:border-accent/40 focus:bg-white/[0.04] transition-all"
              />
            </div>

            {error && (
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-red-300/80 text-center">
                {error}
              </motion.p>
            )}

            {success && (
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-green-400/80 text-center flex items-center justify-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Profile saved successfully
              </motion.p>
            )}

            <button
              type="submit"
              disabled={saving || !firstName.trim() || !lastName.trim()}
              className="w-full py-3.5 rounded-xl bg-accent text-white font-display font-bold text-xs uppercase tracking-[0.22em] hover:brightness-110 transition-all disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  Save Changes <Save className="w-3.5 h-3.5" />
                </>
              )}
            </button>

            {/* Logout */}
            <div className="pt-4 border-t border-white/[0.06]">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-3 rounded-xl border border-red-500/20 bg-red-500/5 text-red-300/70 text-xs font-medium hover:bg-red-500/10 hover:text-red-300 transition-all flex items-center justify-center gap-2"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </motion.form>
        </div>
      </motion.div>
    </div>
  );
}
