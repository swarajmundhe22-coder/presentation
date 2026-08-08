import Head from "next/head";
import Link from "next/link";
import { motion } from "framer-motion";
import { LayoutShell } from "../components/LayoutShell";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.06, delayChildren: 0.1 } }
};

const itemVariants = {
  hidden: { opacity: 0, y: 16, filter: "blur(3px)" },
  visible: {
    opacity: 1, y: 0, filter: "blur(0px)",
    transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] }
  }
};

const sections = [
  {
    title: "Information We Collect",
    content: [
      "Account Information: When you register, we collect your name, email address, phone number, professional role, job title, and organization name.",
      "Authentication Data: We collect authentication tokens, OTP verification status, and social login provider identifiers (Google, Apple) when you sign in.",
      "Usage Data: We collect information about how you interact with the platform, including simulation parameters, corrosion predictions, report generations, and page navigation.",
      "Device Information: We may collect browser type, device type, operating system, and IP address for security and performance monitoring.",
      "Infrastructure Data: Any infrastructure asset data, environment profiles, material specifications, and corrosion predictions you input or generate on the platform.",
    ],
  },
  {
    title: "How We Use Your Information",
    content: [
      "To provide, maintain, and improve the corrosion prediction and infrastructure intelligence platform.",
      "To authenticate your identity and authorize access to platform features based on your role.",
      "To generate engineering reports, corrosion predictions, and risk assessments as requested.",
      "To send critical service updates, security alerts, and platform maintenance notices.",
      "To monitor platform performance, diagnose technical issues, and prevent abuse or unauthorized access.",
      "To comply with legal obligations and enforce our Terms of Service.",
    ],
  },
  {
    title: "Data Storage and Security",
    content: [
      "Encryption: All data in transit is encrypted using TLS 1.2+. Data at rest is encrypted using AES-256.",
      "Authentication: We use OTP-based verification and JWT tokens with automatic session expiration.",
      "Access Control: Role-based access control (RBAC) ensures users can only access data appropriate to their role.",
      "Audit Logging: All authentication events and data modifications are logged for security review.",
      "Backups: Platform data is backed up regularly with encrypted storage.",
      "Incident Response: We maintain a security incident response process to address any data breaches promptly.",
    ],
  },
  {
    title: "Data Sharing and Disclosure",
    content: [
      "We do not sell your personal data to third parties.",
      "We may share data with service providers (e.g., cloud hosting, email delivery) who are contractually obligated to protect your data.",
      "We may disclose information if required by law, court order, or to protect our legal rights.",
      "Aggregated, anonymized data may be used for research and platform improvement without identifying individual users.",
      "Infrastructure asset data and corrosion predictions are your intellectual property and are not shared with other users without your consent.",
    ],
  },
  {
    title: "Data Retention",
    content: [
      "Account data is retained for as long as your account is active.",
      "Simulation results and reports are retained for the duration of your subscription or until you delete them.",
      "Authentication logs are retained for 90 days for security auditing.",
      "You may request deletion of your account and associated data by contacting support. Deletion will be processed within 30 days.",
      "Some data may be retained longer if required by applicable law or for legitimate business purposes (e.g., fraud prevention).",
    ],
  },
  {
    title: "Your Rights and Choices",
    content: [
      "Access: You can view your profile data at any time through the profile page.",
      "Correction: You can update your profile information, including name, email, and organization details.",
      "Deletion: You can request deletion of your account and associated data.",
      "Export: You can request a copy of your data in a portable format.",
      "Opt-out: You can opt out of non-essential communications through your account settings.",
      "Withdraw Consent: Where processing is based on consent, you may withdraw it at any time.",
    ],
  },
  {
    title: "Cookies and Tracking",
    content: [
      "Essential Cookies: Required for platform functionality, including authentication and session management.",
      "Analytics Cookies: Used to understand platform usage patterns and improve the user experience.",
      "Preference Cookies: Store your display preferences and settings.",
      "You can control cookie preferences through your browser settings. Disabling essential cookies may affect platform functionality.",
      "We do not use third-party tracking cookies for advertising purposes.",
    ],
  },
  {
    title: "Third-Party Services",
    content: [
      "Firebase (Google): Used for authentication, real-time database, and analytics. See Google's Privacy Policy for details.",
      "Cloudflare: Used for content delivery and DDoS protection. See Cloudflare's Privacy Policy for details.",
      "Mapbox: Used for geographic visualization of corrosion data. See Mapbox's Privacy Policy for details.",
      "Google Maps API: Used for location-based features. See Google's Privacy Policy for details.",
      "These third parties have their own privacy policies governing data handling.",
    ],
  },
  {
    title: "Children's Privacy",
    content: [
      "The platform is intended for professional use by engineers, researchers, and industry professionals.",
      "We do not knowingly collect personal information from individuals under the age of 18.",
      "If we become aware that a child under 18 has provided us with personal data, we will take steps to delete it.",
    ],
  },
  {
    title: "Changes to This Policy",
    content: [
      "We may update this Privacy Policy from time to time to reflect changes in our practices or legal requirements.",
      "Material changes will be communicated via email or through a notice on the platform.",
      "The 'Last Updated' date at the top of this policy indicates when it was last revised.",
      "Continued use of the platform after changes constitutes acceptance of the updated policy.",
    ],
  },
  {
    title: "Contact Us",
    content: [
      "For questions about this Privacy Policy or data handling practices, please contact:",
      "Email: privacy@predictivecorrosionmodeling.com",
      "Data Protection Officer: dpo@predictivecorrosionmodeling.com",
      "Physical Address: PCCOE Pune, Pune, Maharashtra, India",
      "We will respond to privacy-related inquiries within 30 days.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LayoutShell
      title="Privacy Policy"
      subtitle="How we collect, use, and protect your data on the Predictive Corrosion Modeling platform."
    >
      <Head>
        <title>Privacy Policy — Predictive Corrosion Modeling</title>
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href="https://predictive-corrosion-modeling.vercel.app/privacy-policy" />
        <meta name="description" content="How we collect, use, and protect your data on the Predictive Corrosion Modeling infrastructure intelligence platform." />
        <meta property="og:title" content="Privacy Policy — Predictive Corrosion Modeling" />
        <meta property="og:description" content="Our commitment to data protection, security, and transparency in infrastructure intelligence." />
        </Head>
      <div className="glass-illuminated rounded-xl p-6 mb-6">
        <p className="type-label text-accent/60">Last Updated: July 12, 2026</p>
        <h2 className="mission-header text-lg mt-2 mb-3">Your Privacy Matters</h2>
        <p className="type-body-sm text-white/50 leading-relaxed">
          This Privacy Policy explains how Predictive Corrosion Modeling ("we," "our," or "us") collects, 
          uses, discloses, and protects your personal information when you use our infrastructure intelligence 
          platform. By using the platform, you consent to the practices described in this policy.
        </p>
      </div>

      {/* Policy sections */}
      <motion.div variants={containerVariants} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.1 }} className="space-y-4">
        {sections.map((section, index) => (
          <motion.div
            key={section.title}
            variants={itemVariants}
            className="glass-md rounded-xl border border-white/[0.06] p-6 card-lift transition-all duration-300 hover:border-accent/15"
          >
            <h3 className="mission-header text-lg mb-3 flex items-center gap-2">
              <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-accent/10 border border-accent/20 text-accent text-xs font-mono font-bold">
                {String(index + 1).padStart(2, "0")}
              </span>
              {section.title}
            </h3>
            <ul className="space-y-2">
              {section.content.map((item, i) => (
                <li key={i} className="type-body-sm text-white/50 pl-4 border-l border-white/[0.06] leading-relaxed">
                  {item}
                </li>
              ))}
            </ul>
          </motion.div>
        ))}
      </motion.div>

      {/* Footer CTA */}
      <div className="glass-telemetry rounded-xl p-6 mt-6">
        <h2 className="mission-header mb-2">Questions About Your Data?</h2>
        <p className="type-body-sm text-white/40 mb-4">
          If you have any questions or concerns about how we handle your personal information, 
          please contact our Data Protection Officer.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href="/auth/login" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent/20 border border-accent/30 text-xs font-mono font-bold text-accent hover:bg-accent/30 transition-all">
            Return to Platform
          </Link>
          <Link href="/terms-of-service" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">Terms of Service</Link>
          <Link href="/ip-policy" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">IP Policy</Link>
          <Link href="/credibility" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/0.06 backdrop-blur-xl border border-white/0.08 text-xs font-mono font-bold text-white/80 hover:bg-white/0.1 hover:border-white/0.15 transition-all">
            View Credibility
          </Link>
        </div>
      </div>
    </LayoutShell>
  );
}
