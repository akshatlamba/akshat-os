"use client";

import { useState, type ReactNode } from "react";
import Sidebar from "./sidebar";
import Header from "./header";
import { OsUiProvider, useOsUi } from "@/app/lib/os-store";
import TaskModal from "../tasks/task-modal";

function ShellInner({ children }: { children: ReactNode }) {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const { quickAddOpen, closeQuickAdd } = useOsUi();

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <Sidebar
        mobileDrawerOpen={mobileDrawerOpen}
        onOpenMobileDrawer={() => setMobileDrawerOpen(true)}
        onCloseMobileDrawer={() => setMobileDrawerOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col pb-24 lg:pb-10">
        <Header onOpenMobileDrawer={() => setMobileDrawerOpen(true)} />
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 pt-4 md:px-6">
          {children}
        </main>
      </div>

      {quickAddOpen && (
        <TaskModal open={quickAddOpen} onClose={closeQuickAdd} />
      )}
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
