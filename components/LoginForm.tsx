"use client";

import { FirebaseError } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  updateProfile,
} from "firebase/auth";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { firebaseAuth } from "@/lib/firebase";
import { useAuth } from "./AuthProvider";

type Mode = "signin" | "signup" | "reset";

/** Where to go after signing in: ?next=/some/page on this site, else the profile. */
function nextPath() {
  const next = new URLSearchParams(window.location.search).get("next") ?? "";
  // Only same-site paths: "/x" yes, "//evil.com" or "https://…" no.
  return next.startsWith("/") && !next.startsWith("//") ? next : "/profile";
}

/** Firebase error codes → plain words. */
function message(e: unknown) {
  const code = e instanceof FirebaseError ? e.code : "";
  const map: Record<string, string> = {
    "auth/invalid-credential": "Wrong email or password.",
    "auth/wrong-password": "Wrong email or password.",
    "auth/user-not-found": "No account with that email. Create one instead?",
    "auth/email-already-in-use": "There’s already an account with that email. Sign in instead.",
    "auth/invalid-email": "That email address doesn’t look right.",
    "auth/weak-password": "Use a password of at least 6 characters.",
    "auth/too-many-requests": "Too many tries. Wait a few minutes and try again.",
    "auth/network-request-failed": "Can’t reach the sign-in service. Check your connection.",
    "auth/popup-closed-by-user": "The Google window was closed before signing in.",
    "auth/cancelled-popup-request": "The Google window was closed before signing in.",
    "auth/unauthorized-domain": "Google sign-in isn’t enabled for this website address yet.",
    "auth/operation-not-allowed": "This sign-in method isn’t turned on yet.",
  };
  return map[code] ?? "Something went wrong. Please try again.";
}

export function LoginForm() {
  const { user, loading, configured } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  // Already signed in (or just finished signing in): move on.
  useEffect(() => {
    if (!loading && user) router.replace(nextPath());
  }, [user, loading, router]);

  if (!configured) {
    return (
      <div className="notice">
        <p className="t-h3" style={{ marginBottom: 6 }}>
          Sign-in isn’t set up yet
        </p>
        <p className="t-small mu">
          Add the <code>NEXT_PUBLIC_FIREBASE_*</code> values from your Firebase project to <code>.env.local</code> (see{" "}
          <code>.env.example</code>), then restart <code>npm run dev</code>.
        </p>
      </div>
    );
  }

  function switchTo(m: Mode) {
    setMode(m);
    setError("");
    setInfo("");
  }

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    setInfo("");
    try {
      await action();
    } catch (e) {
      console.error(e);
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }

  const google = () =>
    run(async () => {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      try {
        await signInWithPopup(firebaseAuth(), provider);
      } catch (e) {
        // Popups blocked (common on phones): go to Google in this tab instead.
        if (e instanceof FirebaseError && e.code === "auth/popup-blocked") await signInWithRedirect(firebaseAuth(), provider);
        else throw e;
      }
    });

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    const auth = firebaseAuth();
    if (mode === "reset") {
      return run(async () => {
        await sendPasswordResetEmail(auth, email.trim());
        setInfo(`If there’s an account for ${email.trim()}, a reset link is on its way. Check your inbox (and spam).`);
      });
    }
    if (mode === "signup") {
      return run(async () => {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (name.trim()) await updateProfile(cred.user, { displayName: name.trim() });
      });
    }
    return run(() => signInWithEmailAndPassword(auth, email.trim(), password));
  };

  const title = mode === "signup" ? "Create your account" : mode === "reset" ? "Reset your password" : "Log in to KahanDekhe";

  return (
    <div className="panel auth-card stack" style={{ gap: 18 }}>
      <div className="stack" style={{ gap: 6 }}>
        <h1 className="t-h2">{title}</h1>
        <p className="t-small mu">Save movies and shows to your watchlist, on any device.</p>
      </div>

      {mode !== "reset" && (
        <>
          <button type="button" className="btn btn-sec btn-full" onClick={google} disabled={busy}>
            <GoogleMark />
            Continue with Google
          </button>
          <div className="auth-or">
            <span>or with email</span>
          </div>
        </>
      )}

      <form className="stack" style={{ gap: 12 }} onSubmit={submit}>
        {mode === "signup" && (
          <label className="field">
            <span>Name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={60} />
          </label>
        )}
        <label className="field">
          <span>Email</span>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </label>
        {mode !== "reset" && (
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
            />
          </label>
        )}

        {error && (
          <p className="auth-msg err" role="alert">
            {error}
          </p>
        )}
        {info && (
          <p className="auth-msg ok" role="status">
            {info}
          </p>
        )}

        <button type="submit" className="btn btn-pri btn-full" disabled={busy}>
          {busy ? "Please wait…" : mode === "signup" ? "Create account" : mode === "reset" ? "Send reset link" : "Log in"}
        </button>
      </form>

      <div className="t-small mu stack" style={{ gap: 6, textAlign: "center" }}>
        {mode === "signin" && (
          <>
            <button type="button" className="linkish" onClick={() => switchTo("reset")}>
              Forgot password?
            </button>
            <span>
              New here?{" "}
              <button type="button" className="linkish" onClick={() => switchTo("signup")}>
                Create an account
              </button>
            </span>
          </>
        )}
        {mode !== "signin" && (
          <span>
            {mode === "signup" ? "Already have an account? " : ""}
            <button type="button" className="linkish" onClick={() => switchTo("signin")}>
              {mode === "signup" ? "Log in" : "Back to log in"}
            </button>
          </span>
        )}
      </div>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
