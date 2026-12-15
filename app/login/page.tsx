"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Cloud, LogOut, ShieldCheck } from "lucide-react";
import { createSupabaseBrowserClient } from "@/app/lib/supabase/client";
import { isSupabaseConfigured } from "@/app/lib/supabase/config";
import {
  pullStateFromSupabase,
  pushStateToSupabase,
} from "@/app/lib/supabase/sync";
import { useOsStore } from "@/app/lib/os-store";

export default function LoginPage() {
  const configured = isSupabaseConfigured();
  const { state, replaceAllData } = useOsStore();

  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      setUserEmail(data.user?.email ?? null);
    });
  }, []);

  async function handleGoogleLogin() {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    setLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      setStatusMsg(error.message);
      setLoading(false);
    }
  }

  async function handleSignOut() {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    setUserEmail(null);
    setStatusMsg("Signed out.");
  }

  async function handlePush() {
    setLoading(true);
    const res = await pushStateToSupabase(state);
    setStatusMsg(
      res.ok ? "Local data pushed to Supabase cloud." : res.error ?? "Failed."
    );
    setLoading(false);
  }

  async function handlePull() {
    setLoading(true);
    const res = await pullStateFromSupabase();
    if (res.ok && res.state) {
      replaceAllData(res.state);
      setStatusMsg("Pulled cloud snapshot into AKSHAT OS.");
    } else {
      setStatusMsg(res.error ?? "Failed.");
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
                Supabase Authentication & Cloud Sync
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
          {userEmail ? "Account Connected" : "Private Account Access"}
        </h1>
        <p className="mt-2 text-xs leading-6 text-[#C2C5DB]">
          Your AKSHAT OS data is protected by Row Level Security (
          <code className="font-mono text-[#DDD4FF]">auth.uid() = user_id</code>
          ). Only your authenticated Google account can read or modify your records.
        </p>

        {statusMsg && (
          <div className="mt-4 rounded-xl border border-[#DDD4FF]/40 bg-[#003D5E]/45 px-4 py-2.5 text-xs text-[#CCE5FF]">
            {statusMsg}
          </div>
        )}

        {!configured ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-2xl border border-[#E6C58D]/40 bg-[#4A360A]/40 p-4 text-xs leading-6 text-[#FFDEA7]">
              <p className="mb-1.5 flex items-center gap-2 font-semibold text-[#DEE1F8]">
                <Cloud size={15} className="text-[#DDD4FF]" />
                Supabase Credentials Not Configured Yet
              </p>
              <p>
                AKSHAT OS is currently running safely in local-first mode. To
                enable Google Sign-In and Postgres persistence:
              </p>
              <ol className="mt-2 list-decimal space-y-1 pl-4">
                <li>
                  Copy <code className="font-mono">.env.local.example</code> to{" "}
                  <code className="font-mono">.env.local</code> and add{" "}
                  <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                  <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>.
                </li>
                <li>
                  Run <code className="font-mono">supabase/schema.sql</code> in
                  your Supabase SQL Editor.
                </li>
                <li>
                  Enable the Google provider in Supabase Authentication and add{" "}
                  <code className="font-mono">/auth/callback</code> as a redirect URL.
                </li>
              </ol>
            </div>

            <Link
              href="/"
              className="inline-flex w-full items-center justify-center rounded-full bg-[#C6B8FF] px-5 py-2.5 text-xs font-bold text-[#1D0E4D] hover:bg-[#DDD4FF]"
            >
              Continue in Local Mode
            </Link>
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
                className="rounded-full border border-[#424658]/70 bg-[#25293A] px-4 py-2.5 text-xs font-semibold text-[#DEE1F8]"
              >
                Pull Cloud → Local
              </button>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#FFB4AB]/40 bg-[#93000A]/25 px-4 py-2 text-xs font-semibold text-[#FFDAD6]"
            >
              <LogOut size={14} /> Sign Out
            </button>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleLogin}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#C6B8FF] px-5 py-3 text-sm font-bold text-[#1D0E4D] transition hover:bg-[#DDD4FF]"
            >
              Continue with Google / Gmail
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
