"use client";

import type { AkshatOsState } from "@/app/types/os";
import { createSupabaseBrowserClient } from "./client";

export async function pushStateToSupabase(
  state: AkshatOsState
): Promise<{ ok: boolean; error?: string }> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) {
    return { ok: false, error: "Supabase is not configured." };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, error: "Sign in first to sync with Supabase." };
  }

  const { error } = await supabase.from("os_state_snapshots").upsert(
    {
      user_id: user.id,
      state,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function pullStateFromSupabase(): Promise<{
  ok: boolean;
  state?: AkshatOsState;
  error?: string;
}> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) {
    return { ok: false, error: "Supabase is not configured." };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, error: "Sign in first to pull cloud data." };
  }

  const { data, error } = await supabase
    .from("os_state_snapshots")
    .select("state")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    return { ok: false, error: error.message };
  }

  if (!data?.state) {
    return { ok: false, error: "No cloud snapshot saved yet." };
  }

  return { ok: true, state: data.state as AkshatOsState };
}
