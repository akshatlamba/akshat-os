import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { createSupabaseServerClient } from "@/app/lib/supabase/server";
import DashboardLayout from "./components/layout/dashboard-layout";
import Overview from "./components/dashboard/overview";
import LandingHero from "./components/landing/landing-hero";

export const metadata: Metadata = {
  title: {
    absolute: "Akshat OS | Personal Command Center",
  },
};

async function HomeGate() {
  await io();
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return <LandingHero />;
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return <LandingHero />;
  }

  return (
    <DashboardLayout>
      <Overview />
    </DashboardLayout>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <HomeGate />
    </Suspense>
  );
}
