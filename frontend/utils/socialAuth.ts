import type { AuthTokenResponse } from "../types/domain";
import { saveUserProfile } from "./userProfile";
import { storageSet } from "@/lib/storageKeys";

/**
 * Exchange an ID token for PCM JWT tokens via the backend.
 * Stores tokens in localStorage on success.
 */
async function exchangeIdToken(idToken: string, provider: string): Promise<AuthTokenResponse> {
  const apiBase = resolveApiBase();
  const res = await fetch(`${apiBase}/auth/firebase/exchange`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id_token: idToken, provider }),
  });

  if (!res.ok) {
    const text = await res.text();
    if (text.includes("not configured")) {
      throw new Error(`${provider} sign-in is not configured on the server. Use email OTP instead.`);
    }
    throw new Error(`${provider} sign-in failed. Please try email OTP instead.`);
  }

  const token: AuthTokenResponse = await res.json();
  storageSet("token", token.access_token);
  if (token.refresh_token) {
    storageSet("refreshToken", token.refresh_token);
  }
  storageSet("authProvider", provider);
  return token;
}

export type SocialProvider = "google" | "apple";

export type LocalSocialPending = {
  provider: SocialProvider;
  email: string;
  externalSubject: string;
  nextPath: string;
  attempts: number;
};

type SocialAuthOptions = {
  nextPath?: string;
  emailHint?: string;
};

const PROVIDER_LABELS: Record<SocialProvider, string> = {
  google: "Google",
  apple: "Apple",
};

const LOCAL_SOCIAL_PENDING_KEY = "pcm_social_pending_v1";
export { LOCAL_SOCIAL_PENDING_KEY };

function providerLabel(provider: SocialProvider): string {
  return PROVIDER_LABELS[provider] ?? provider;
}

function resolveApiBase(): string {
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";
  return configured.replace(/\/+$/, "");
}

/**
 * Initiate server-side hosted OAuth flow (redirect-based, no popup).
 * This is the PRIMARY auth method — redirects to the backend's OAuth authorize endpoint
 * which handles Google, Apple, and Microsoft sign-in.
 */
async function hostedOAuthSignIn(provider: SocialProvider, nextPath: string): Promise<void> {
  const apiBase = resolveApiBase();
  const callbackUrl = `${window.location.origin}/auth/oauth/callback`;
  const authorizeUrl = `${apiBase}/auth/oauth/${provider}/start?return_to=${encodeURIComponent(callbackUrl)}&state_next=${encodeURIComponent(nextPath)}`;
  window.location.href = authorizeUrl;
}

/**
 * Start Phone Authentication via Firebase.
 * Sends an SMS code to the given phone number.
 * Returns a confirmationResult that can be used to verify the code.
 */
export async function beginPhoneAuth(phoneNumber: string): Promise<{ verificationId: string; confirm: (code: string) => Promise<void> }> {
  try {
    const { auth, RecaptchaVerifier, signInWithPhoneNumber } = await import(
      "../components/outsource/local-simulated/firebase"
    );

    if (!auth) {
      throw new Error("Firebase Auth is not initialized. Use email OTP sign-in instead.");
    }

    const recaptchaVerifier = new RecaptchaVerifier(auth, "phone-sign-in-btn", {
      size: "invisible",
    });

    await recaptchaVerifier.render();
    const confirmationResult = await signInWithPhoneNumber(auth, phoneNumber, recaptchaVerifier);
    const verificationId = confirmationResult.verificationId;

    return {
      verificationId,
      confirm: async (code: string) => {
        try {
          const result = await confirmationResult.confirm(code);
          const idToken = await result.user.getIdToken();
          // Exchange Firebase token for PCM JWT via backend
          await exchangeIdToken(idToken, "phone");

          // Save profile
          if (result.user.email) {
            try {
              await saveUserProfile({
                uid: result.user.uid,
                email: result.user.email,
                firstName: result.user.displayName?.split(" ")[0] || result.user.email.split("@")[0],
                lastName: result.user.displayName?.split(" ").slice(1).join(" ") || "",
                role: "professional",
                jobTitle: "",
                company: "",
                phone: result.user.phoneNumber || phoneNumber,
                authProvider: "phone",
              });
            } catch { /* profile save is best-effort */ }
          }
        } finally {
          recaptchaVerifier.clear();
        }
      },
    };
  } catch (error) {
    if (error && typeof error === "object") {
      const fbError = error as { code?: string; message?: string };

      if (fbError.code === "auth/operation-not-allowed" || fbError.message?.includes("operation-not-allowed")) {
        throw new Error(
          "Phone (SMS) sign-in is not enabled in your Firebase Console. " +
          "Go to Firebase Console > Authentication > Sign-in method > Phone, enable it. " +
          "Alternatively, use Google sign-in or email OTP."
        );
      }

      if (fbError.code === "auth/invalid-phone-number") {
        throw new Error("Invalid phone number format. Please include your country code (e.g. +1 for US, +91 for India).");
      }

      if (fbError.code === "auth/quota-exceeded") {
        throw new Error("SMS quota exceeded for this Firebase project. Try again later or use Google sign-in.");
      }

      if (fbError.code === "auth/too-many-requests") {
        throw new Error("Too many requests. Please wait a minute and try again.");
      }

      if (fbError.message?.includes("not initialized") || fbError.message?.includes("Firebase")) {
        throw new Error("Firebase Auth is not available. Use email OTP sign-in instead.");
      }
    }

    throw error;
  }
}

/**
 * Start social authentication (Google).
 * Uses the hosted OAuth flow which redirects to the backend, making it
 * work without any Firebase configuration. The backend handles the
 * OAuth exchange with Google and issues JWT tokens.
 */
export async function beginSocialAuth(provider: SocialProvider, options: SocialAuthOptions = {}): Promise<void> {
  if (typeof window === "undefined") {
    return;
  }

  if (provider === "apple") {
    throw new Error("Apple sign-in is not yet configured. Please use Google sign-in instead.");
  }

  const nextPath = options.nextPath ?? "/dashboard";

  try {
    // Hosted OAuth is the PRIMARY method - works without Firebase configuration
    await hostedOAuthSignIn(provider, nextPath);
  } catch (error) {
    const message = error instanceof Error ? error.message : providerLabel(provider) + " sign-in failed";
    throw new Error(message);
  }
}
