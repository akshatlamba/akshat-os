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
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#111111] text-[#FFFFFF]">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M12 3L20 19H16.2L12 10.4L7.8 19H4L12 3Z" fill="currentColor" />
                <circle cx="12" cy="17.5" r="2" fill="currentColor" />
              </svg>
            </span>
            <div>
              <p className="text-sm font-semibold text-[#111111]">AKSHAT OS</p>
              <p className="text-xs text-[#5F5F5F]">
                Email Authentication & Cloud Sync
              </p>
            </div>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1 rounded-full bg-[#F1F1EE] px-3 py-1.5 text-xs text-[#111111] hover:bg-[#E5E5E0]"
          >
            <ArrowLeft size={14} /> Command Center
          </Link>
        </div>

        <h1 className="font-display text-3xl font-semibold text-[#111111]">
          {userEmail ? "Account Connected" : "Sign In with Email"}
        </h1>
        <p className="mt-2 text-xs leading-6 text-[#5F5F5F]">
          Your AKSHAT OS records are isolated with Row Level Security (
          <code className="font-mono text-[#111111]">auth.uid() = user_id</code>
          ). Only your signed-in account can read or update your data.
        </p>

        {statusMsg && (
          <div className="mt-4 rounded-xl border border-[#111111]/40 bg-[#E8EFF7]/45 px-4 py-2.5 text-xs text-[#1E3A5F]">
            {statusMsg}
          </div>
        )}

        {errorMsg && (
          <div className="mt-4 rounded-xl border border-[#DC2626]/40 bg-[#FEE2E2]/35 px-4 py-2.5 text-xs text-[#991B1B]">
            {errorMsg}
          </div>
        )}

        {!configured ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-2xl border border-[#DC2626]/40 bg-[#FEE2E2]/30 p-4 text-xs leading-6 text-[#991B1B]">
              <p className="mb-1.5 flex items-center gap-2 font-semibold text-[#111111]">
                <Cloud size={15} className="text-[#111111]" />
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
                <p className="text-xs text-[#7B7B7B]">Signed in as</p>
                <p className="font-mono text-sm text-[#111111]">{userEmail}</p>
              </div>
              <ShieldCheck size={20} className="text-[#111111]" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={loading}
                onClick={handlePush}
                className="rounded-full bg-[#111111] px-4 py-2.5 text-xs font-bold text-[#FFFFFF] hover:bg-[#2A2A2A]"
              >
                Push Local → Cloud
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={handlePull}
                className="rounded-full border border-[#D4D4CE]/70 bg-[#F1F1EE] px-4 py-2.5 text-xs font-semibold text-[#111111] hover:bg-[#E5E5E0]"
              >
                Pull Cloud → Local
              </button>
            </div>

            <Link
              href="/"
              className="inline-flex w-full items-center justify-center rounded-full bg-[#E8EFF7] px-4 py-2.5 text-xs font-semibold text-[#1E3A5F] hover:bg-[#DCE7F3]"
            >
              Open Dashboard
            </Link>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#DC2626]/40 bg-[#FEE2E2]/25 px-4 py-2 text-xs font-semibold text-[#991B1B]"
            >
              <LogOut size={14} /> Sign Out
            </button>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <div className="grid grid-cols-3 gap-1.5 rounded-full border border-[#D4D4CE]/60 bg-[#F5F5F2]/80 p-1">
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
                      ? "bg-[#111111] text-[#FFFFFF]"
                      : "text-[#5F5F5F] hover:text-[#111111]"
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
                  className="mb-1.5 block text-xs font-semibold text-[#5F5F5F]"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail
                    size={15}
                    className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#7B7B7B]"
                  />
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] py-2.5 pr-4 pl-10 text-sm text-[#111111] outline-none focus:border-[#111111]"
                  />
                </div>
              </div>

              {mode !== "magic" && (
                <div>
                  <label
                    htmlFor="login-password"
                    className="mb-1.5 block text-xs font-semibold text-[#5F5F5F]"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <KeyRound
                      size={15}
                      className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#7B7B7B]"
                    />
                    <input
                      id="login-password"
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full rounded-xl border border-[#D4D4CE]/70 bg-[#F1F1EE] py-2.5 pr-4 pl-10 text-sm text-[#111111] outline-none focus:border-[#111111]"
                    />
                  </div>
                </div>
              )}

              <div className="rainbow-cta w-full">
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center rounded-full bg-[#111111] px-5 py-2.5 text-sm font-bold text-[#FFFFFF] transition hover:-translate-y-px hover:bg-[#2A2A2A] disabled:opacity-60"
                >
                  {loading
                    ? "Please wait..."
                    : mode === "signin"
                      ? "Sign In"
                      : mode === "signup"
                        ? "Create Account"
                        : "Send Magic Link"}
                </button>
              </div>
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
