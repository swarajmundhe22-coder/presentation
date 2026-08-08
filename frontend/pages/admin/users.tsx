import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { motion } from "framer-motion";
import { LayoutShell } from "../../components/LayoutShell";
import { SkeletonCard, EmptyState } from "../../components/ui-states";
import { getAllUserProfiles, type UserProfile } from "../../utils/userProfile";
import { Timestamp } from "../../components/outsource/local-simulated/firebase";
import { User, Mail, Briefcase, Building2, Phone, Calendar, Shield } from "lucide-react";
import { storageGet } from "@/lib/storageKeys";

function formatTimestamp(ts: Timestamp | undefined): string {
  if (!ts) return "-";
  return ts.toDate().toLocaleDateString("en-US", {
    year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export default function AdminUsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { loadUsers(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function loadUsers() {
    setLoading(true);
    setError(null);
    try {
      const token = storageGet("token");
      if (!token) { router.replace("/auth/login"); return; }
      const profiles = await getAllUserProfiles();
      setUsers(profiles);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users");
    } finally { setLoading(false); }
  }

  return (
    <LayoutShell title="User Administration" subtitle="View all registered users and their profiles stored in Firestore">
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <p className="type-body-sm text-white/60">{users.length} registered user{users.length !== 1 ? "s" : ""}</p>
          <button type="button" onClick={loadUsers} disabled={loading}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all disabled:opacity-50">
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-red-500/20 bg-red-500/[0.04] p-4 type-body-sm text-red-300/80">{error}</div>
        )}

        {loading ? (
          <div className="space-y-3 py-8">
            {[1, 2, 3].map((i) => <SkeletonCard key={i} lines={2} />)}
          </div>
        ) : users.length === 0 ? (
          <div className="glass-telemetry rounded-xl p-12 text-center">
            <User className="mx-auto h-12 w-12 text-white/20" />
            <p className="mt-4 type-body font-semibold text-white/70">No users found</p>
            <p className="mt-1 type-body-sm text-white/50">Users will appear here after they register through the sign-up page.</p>
          </div>
        ) : (
          <div className="grid gap-3">
            {users.map((profile, idx) => (
              <motion.div key={profile.uid} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03, duration: 0.3 }}
                className="glass-md group rounded-xl border border-white/[0.06] p-5 transition-all hover:border-accent/30">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent/10 border border-accent/20">
                      <User className="h-6 w-6 text-accent" />
                    </div>
                    <div>
                      <h3 className="type-body-sm font-semibold text-white">{profile.firstName} {profile.lastName}</h3>
                      <div className="mt-1 flex flex-wrap items-center gap-3 type-small text-white/60">
                        <span className="flex items-center gap-1"><Mail className="h-3 w-3" /> {profile.email}</span>
                        <span className="flex items-center gap-1"><Briefcase className="h-3 w-3" /> {capitalize(profile.role)}</span>
                        {profile.jobTitle && <span>{profile.jobTitle}</span>}
                        {profile.company && <span className="flex items-center gap-1"><Building2 className="h-3 w-3" /> {profile.company}</span>}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5 type-small text-white/50">
                    <span className="flex items-center gap-1"><Shield className="h-3 w-3" /> {capitalize(profile.authProvider)}</span>
                    {profile.phone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" /> {profile.phone}</span>}
                    <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> Joined {formatTimestamp(profile.createdAt)}</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        <div className="glass-sm rounded-xl border border-white/[0.04] p-4 type-small text-white/50">
          <p className="font-semibold text-white/70">About this page</p>
          <p className="mt-1">User data is stored in <strong className="text-white/80">Firestore → users</strong> collection.</p>
        </div>
      </div>
    </LayoutShell>
  );
}
