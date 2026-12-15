"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  ArrowLeft,
  Cloud,
  KeyRound,
  LogOut,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/app/lib/supabase/client";
import { isSupabaseConfigured } from "@/app/lib/supabase/config";
import {
  pullStateFromSupabase,
  pushStateToSupabase,
} from "@/app/lib/supabase/sync";
import {
  ensureHydratedFromCloud,
  signOutFromAkshatOs,
  useOsStore,
} from "@/app/lib/os-store";
import { sanitizeSafeRelativePath } from "@/app/lib/security";

type AuthMode = "signin" | "signup" | "magic";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const configured = isSupabaseConfigured();
  const { state, replaceAllData } = useOsStore();

  const initialMode: AuthMode =
    searchParams.get("mode") === "signup"
      ? "signup"
      : searchParams.get("mode") === "magic"
        ? "magic"
        : "signin";

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState(state.settings.email || "");
  const [password, setPassword] = useState("");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      setUserEmail(data.user?.email ?? null);
    });
  }, []);

  async function handleEmailAuth(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMsg("Please enter your email address.");
      return;
    }

    setLoading(true);
    setErrorMsg("");
    setStatusMsg("");

    try {
      const nextParam = new URLSearchParams(window.location.search).get("next");
      const nextPath = sanitizeSafeRelativePath(nextParam);
      const callbackUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;

      if (mode === "magic") {
        const { error } = await supabase.auth.signInWithOtp({
          email: cleanEmail,
          options: {
            emailRedirectTo: callbackUrl,
          },
        });
        if (error) {
          setErrorMsg(error.message);
        } else {
          setStatusMsg(
            `Magic sign-in link sent to ${cleanEmail}. Check your inbox to finish signing in.`
          );
        }
        return;
      }

      if (password.length < 6) {
        setErrorMsg("Password must be at least 6 characters.");
        return;
      }

      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: callbackUrl,
          },
        });
        if (error) {
          setErrorMsg(error.message);
          return;
        }
        if (data.session && data.user) {
          await ensureHydratedFromCloud();
          router.replace(nextPath);
          router.refresh();
        } else {
          setStatusMsg(
            `Account created for ${cleanEmail}. If email confirmation is enabled in Supabase, check your inbox, otherwise sign in now.`
          );
        }
        return;
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      if (data.session) {
        await ensureHydratedFromCloud();
      }
      router.replace(nextPath);
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Network request failed. Check your connection and Supabase URL."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleSignOut() {
    await signOutFromAkshatOs();
    setUserEmail(null);
    setPassword("");
    setStatusMsg("Signed out and cleared local session cache.");
    setErrorMsg("");
    router.refresh();
  }

  async function handlePush() {
    setLoading(true);
    setErrorMsg("");
    const res = await pushStateToSupabase(state);
    if (res.ok) {
      setStatusMsg("Local data pushed to Supabase cloud.");
    } else {
      setErrorMsg(res.error ?? "Failed to push data.");
    }
    setLoading(false);
  }

  async function handlePull() {
    setLoading(true);
    setErrorMsg("");
    const res = await pullStateFromSupabase();
    if (res.ok && res.state) {
      replaceAllData(res.state);
      setStatusMsg("Pulled cloud snapshot into AKSHAT OS.");
    } else {
      setErrorMsg(res.error ?? "Failed to pull data.");
    }
    setLoading(false);
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-4 py-12">
      <div className="glass-card p-7 md:p-8">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#C6B8FF] font-display text-lg font-bold text-[#1D0E4D]">
              A
            </span>
            <div>
              <p className="text-sm font-semibold text-[#DEE1F8]">AKSHAT OS</p>
              <p className="text-xs text-[#C2C5DB]">
                Email Authentication & Cloud Sync
              </p>
            </div>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1 rounded-full bg-[#25293A] px-3 py-1.5 text-xs text-[#DEE1F8] hover:bg-[#303445]"
          >
            <ArrowLeft size={14} /> Command Center
          </Link>
        </div>

        <h1 className="font-display text-3xl font-semibold text-[#DEE1F8]">
          {userEmail ? "Account Connected" : "Sign In with Email"}
        </h1>
        <p className="mt-2 text-xs leading-6 text-[#C2C5DB]">
          Your AKSHAT OS records are isolated with Row Level Security (
          <code className="font-mono text-[#DDD4FF]">auth.uid() = user_id</code>
          ). Only your signed-in account can read or update your data.
        </p>

        {statusMsg && (
          <div className="mt-4 rounded-xl border border-[#DDD4FF]/40 bg-[#003D5E]/45 px-4 py-2.5 text-xs text-[#CCE5FF]">
            {statusMsg}
          </div>
        )}

        {errorMsg && (
          <div className="mt-4 rounded-xl border border-[#FFB4AB]/40 bg-[#93000A]/35 px-4 py-2.5 text-xs text-[#FFDAD6]">
            {errorMsg}
          </div>
        )}

        {!configured ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-2xl border border-[#FFB4AB]/40 bg-[#93000A]/30 p-4 text-xs leading-6 text-[#FFDAD6]">
              <p className="mb-1.5 flex items-center gap-2 font-semibold text-[#DEE1F8]">
                <Cloud size={15} className="text-[#DDD4FF]" />
                Authentication Service Not Configured
              </p>
              <p>
                Access is locked until{" "}
                <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
                are configured in{" "}
                <code className="font-mono">.env.local</code> (or your hosting
                environment) and the server is restarted.
              </p>
            </div>
          </div>
        ) : userEmail ? (
          <div className="mt-6 space-y-4">
            <div className="glass-subcard flex items-center justify-between p-4">
              <div>
                <p className="text-xs text-[#8C90A4]">Signed in as</p>
                <p className="font-mono text-sm text-[#DDD4FF]">{userEmail}</p>
              </div>
              <ShieldCheck size={20} className="text-[#DDD4FF]" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={loading}
                onClick={handlePush}
                className="rounded-full bg-[#C6B8FF] px-4 py-2.5 text-xs font-bold text-[#1D0E4D] hover:bg-[#DDD4FF]"
              >
                Push Local → Cloud
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={handlePull}
                className="rounded-full border border-[#424658]/70 bg-[#25293A] px-4 py-2.5 text-xs font-semibold text-[#DEE1F8] hover:bg-[#303445]"
              >
                Pull Cloud → Local
              </button>
            </div>

            <Link
              href="/"
              className="inline-flex w-full items-center justify-center rounded-full bg-[#003D5E] px-4 py-2.5 text-xs font-semibold text-[#CCE5FF] hover:bg-[#004e78]"
            >
              Open Dashboard
            </Link>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#FFB4AB]/40 bg-[#93000A]/25 px-4 py-2 text-xs font-semibold text-[#FFDAD6]"
            >
              <LogOut size={14} /> Sign Out
            </button>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <div className="grid grid-cols-3 gap-1.5 rounded-full border border-[#424658]/60 bg-[#171B2B]/80 p-1">
              {(
                [
                  { id: "signin", label: "Sign In" },
                  { id: "signup", label: "Create Account" },
                  { id: "magic", label: "Magic Link" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setMode(tab.id);
                    setErrorMsg("");
                    setStatusMsg("");
                  }}
                  className={`rounded-full py-1.5 text-xs font-semibold transition ${
                    mode === tab.id
                      ? "bg-[#C6B8FF] text-[#1D0E4D]"
                      : "text-[#C2C5DB] hover:text-[#DEE1F8]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleEmailAuth} className="space-y-3.5">
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1.5 block text-xs font-semibold text-[#C2C5DB]"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail
                    size={15}
                    className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#8C90A4]"
                  />
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] py-2.5 pr-4 pl-10 text-sm text-[#DEE1F8] outline-none focus:border-[#C6B8FF]"
                  />
                </div>
              </div>

              {mode !== "magic" && (
                <div>
                  <label
                    htmlFor="login-password"
                    className="mb-1.5 block text-xs font-semibold text-[#C2C5DB]"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <KeyRound
                      size={15}
                      className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#8C90A4]"
                    />
                    <input
                      id="login-password"
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full rounded-xl border border-[#424658]/70 bg-[#25293A] py-2.5 pr-4 pl-10 text-sm text-[#DEE1F8] outline-none focus:border-[#C6B8FF]"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center rounded-full bg-[#C6B8FF] px-5 py-2.5 text-sm font-bold text-[#1D0E4D] transition hover:bg-[#DDD4FF] disabled:opacity-60"
              >
                {loading
                  ? "Please wait..."
                  : mode === "signin"
                    ? "Sign In"
                    : mode === "signup"
                      ? "Create Account"
                      : "Send Magic Link"}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <LoginContent />
    </Suspense>
  );
}
