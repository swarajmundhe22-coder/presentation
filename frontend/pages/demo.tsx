import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Toaster } from "sonner";

import Navigation from "../components/outsource/Navigation";
import SocialSignInPanel from "../components/SocialSignInPanel";
import { CorrosionButton, CorrosionInput } from "../components/ui";
import { useApi } from "../hooks/useApi";
import { DemoRequestResponse } from "../types/domain";
import { normalizeDemoBookingUrl } from "../utils/demoBookingUrl";

const FALLBACK_BOOKING_URL = "https://calendly.com";

export default function DemoPage() {
  const { run, loading, error } = useApi();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [useCase, setUseCase] = useState("");
  const [preferredAuthProvider, setPreferredAuthProvider] = useState<"email" | "google" | "apple">("email");
  const [submitted, setSubmitted] = useState<DemoRequestResponse | null>(null);

  const bookingUrl = useMemo(
    () => normalizeDemoBookingUrl(submitted?.booking_url ?? process.env.NEXT_PUBLIC_DEMO_BOOKING_URL ?? FALLBACK_BOOKING_URL),
    [submitted]
  );

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const response = await run<DemoRequestResponse>("/demo/request", {
      method: "POST",
      body: JSON.stringify({ full_name: fullName, email, company, role, use_case: useCase, preferred_auth_provider: preferredAuthProvider })
    });
    setSubmitted(response);
  }

  return (
    <div className="outsource-home min-h-dvh" style={{ background: "#050508", color: "#f0f0f5" }}>
      <Toaster richColors position="top-right" />
      <div className="noise-overlay" />
      <div className="scan-line" />
      <Navigation />

      <motion.main initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }} className="container mx-auto px-6 pb-16 pt-28">
        <p className="section-number">Demo Center</p>
        <h1 className="mt-2 text-4xl font-semibold text-white md:text-5xl">Book your guided product demo</h1>
        <p className="mt-3 max-w-3xl text-sm text-white/70 md:text-base">
          Choose email registration, Google sign-in, or Apple ID sign-in, submit your demo brief to backend,
          and then lock your meeting slot through calendar booking.
        </p>

        <section className="mt-8 grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
          <article className="rounded-xl border border-white/15 bg-white/5 p-5 md:p-6">
            <form className="grid gap-3" onSubmit={(event) => void submit(event)}>
              <div className="grid gap-3 md:grid-cols-2">
                <label className="grid gap-1 text-sm text-white/85">
                  Full name
                  <CorrosionInput value={fullName} onChange={setFullName} placeholder="Full name" required />
                </label>
                <label className="grid gap-1 text-sm text-white/85">
                  Work email
                  <CorrosionInput type="email" value={email} onChange={setEmail} placeholder="Work email" required />
                </label>
                <label className="grid gap-1 text-sm text-white/85">
                  Company
                  <CorrosionInput value={company} onChange={setCompany} placeholder="Company" required />
                </label>
                <label className="grid gap-1 text-sm text-white/85">
                  Role
                  <CorrosionInput value={role} onChange={setRole} placeholder="Role" required />
                </label>
              </div>

              <label className="grid gap-1 text-sm text-white/85">
                What do you want us to cover in the demo?
                <textarea className="glass-input min-h-28 rounded-md p-2" value={useCase} onChange={(event) => setUseCase(event.target.value)} minLength={10} required />
              </label>

              <div className="rounded-md border border-white/15 bg-white/5 p-3">
                <p className="section-number">Preferred Sign-in Path</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <CorrosionButton variant={preferredAuthProvider === "email" ? "cathode" : "neutral"} size="sm" glow={false} type="button" onClick={() => setPreferredAuthProvider("email")}>Register via Email</CorrosionButton>
                  <CorrosionButton variant={preferredAuthProvider === "google" ? "cathode" : "neutral"} size="sm" glow={false} type="button" onClick={() => setPreferredAuthProvider("google")}>Google Sign In</CorrosionButton>
                  <CorrosionButton variant={preferredAuthProvider === "apple" ? "cathode" : "neutral"} size="sm" glow={false} type="button" onClick={() => setPreferredAuthProvider("apple")}>Apple ID Sign In</CorrosionButton>
                </div>
              </div>

              <CorrosionButton type="submit" loading={loading} disabled={loading}>{loading ? "Submitting..." : "Submit to backend"}</CorrosionButton>
              {error ? <p className="text-sm text-red-300">{error}</p> : null}
            </form>

            {submitted ? (
              <div className="mt-4 rounded-md border border-teal-300/35 bg-teal-200/10 p-4 text-sm text-white/90">
                <p>{submitted.message}</p>
                <p className="mt-1 text-xs text-white/70">Reference: {submitted.request_id}</p>
              </div>
            ) : null}
          </article>

          <article className="rounded-xl border border-white/15 bg-white/5 p-5 md:p-6">
            <p className="section-number">Quick Actions</p>
            <div className="mt-3 grid gap-3">
              <a href={bookingUrl} target="_blank" rel="noreferrer"><CorrosionButton>Book with Calendly / Calendar</CorrosionButton></a>
              <Link href="/"><CorrosionButton variant="neutral" glow={false}>Back to landing page</CorrosionButton></Link>
            </div>

            <SocialSignInPanel email={email} onSuccess={(provider) => setPreferredAuthProvider(provider)} />

            <p className="mt-3 text-xs text-white/65">
              If your account is already provisioned with Google or Apple, use social sign-in above and then continue booking.
            </p>
          </article>
        </section>
      </motion.main>
    </div>
  );
}
