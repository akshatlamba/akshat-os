"use client";

import { useState, type ReactNode } from "react";
import Sidebar from "./sidebar";
import Header from "./header";
import { OsUiProvider, useOsStore, useOsUi } from "@/app/lib/os-store";
import OnboardingAndTour from "../onboarding/onboarding-and-tour";
import TaskModal from "../tasks/task-modal";

function ShellInner({ children }: { children: ReactNode }) {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const { isLoaded } = useOsStore();
  const { quickAddOpen, closeQuickAdd } = useOsUi();

  return (
    <div className="relative min-h-screen">
      <Sidebar
        mobileDrawerOpen={mobileDrawerOpen}
        onOpenMobileDrawer={() => setMobileDrawerOpen(true)}
        onCloseMobileDrawer={() => setMobileDrawerOpen(false)}
      />

      {/* Constant left clearance for collapsed floating dock; expanded sidebar floats OVER content */}
      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1440px] flex-col pb-24 md:pb-10 md:pl-24">
        <Header onOpenMobileDrawer={() => setMobileDrawerOpen(true)} />
        <main
          key={isLoaded ? "hydrated" : "hydrating"}
          className="w-full flex-1 px-4 pt-4 md:px-6"
        >
          {children}
        </main>
      </div>

      {quickAddOpen && (
        <TaskModal open={quickAddOpen} onClose={closeQuickAdd} />
      )}
      <OnboardingAndTour />
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <OsUiProvider>
      <ShellInner>{children}</ShellInner>
    </OsUiProvider>
  );
}
