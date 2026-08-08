import { useEffect, useState } from "react";
import { beginSocialAuth, type SocialProvider } from "../utils/socialAuth";
import { CorrosionButton, CorrosionInput } from "./ui";

type SocialSignInPanelProps = {
  email?: string;
  redirectTo?: string;
  onSuccess?: (provider: SocialProvider) => void;
};

export default function SocialSignInPanel({ email, redirectTo, onSuccess }: SocialSignInPanelProps) {
  const [socialEmail, setSocialEmail] = useState(email ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSocialEmail(email ?? "");
  }, [email]);

  async function signInWith(provider: SocialProvider): Promise<void> {
    setLoading(true);
    setError(null);
    onSuccess?.(provider);

    try {
      await beginSocialAuth(provider, {
        nextPath: redirectTo ?? "/",
        emailHint: socialEmail,
      });
    } catch (socialStartError) {
      if (process.env.NODE_ENV === "development") console.error("Unable to start social sign-in", socialStartError);
      const socialMessage =
        socialStartError instanceof Error && socialStartError.message
          ? socialStartError.message
          : "Social sign-in is unavailable right now. Please use OTP sign-in or try again later.";
      setError(socialMessage);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-4 rounded-lg border border-neoviolet/25 bg-slatewash/35 p-4">
      <p className="hud-label type-label">Social Sign In</p>
      <p className="mt-1 text-xs text-softwhite/72">Use hosted Google or Apple sign-in, then return with an authenticated session.</p>

      <label className="mt-3 grid gap-1 text-sm text-softwhite/85">
        Email hint (optional)
        <CorrosionInput
          type="email"
          value={socialEmail}
          onChange={(val) => setSocialEmail(val)}
          placeholder="name@company.com"
          label="Email hint (optional)"
        />
      </label>

      <div className="mt-3 flex flex-wrap gap-2">
        <CorrosionButton
          variant="anode"
          size="sm"
          glow={false}
          disabled={loading}
          onClick={() => void signInWith("google")}
        >
          Continue with Google
        </CorrosionButton>
        <CorrosionButton
          variant="cathode"
          size="sm"
          glow={false}
          disabled={loading}
          onClick={() => void signInWith("apple")}
        >
          Continue with Apple ID
        </CorrosionButton>
      </div>

      {error ? <p className="mt-2 text-xs text-red-300">{error}</p> : null}
    </div>
  );
}
