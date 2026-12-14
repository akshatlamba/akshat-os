
import type { ReactNode } from "react";
import Sidebar from "./sidebar";
import Header from "./header";

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen">
      <Sidebar />

      <main className="min-h-screen pb-20 md:ml-[76px] md:pb-0">
        <Header />
        {children}
      </main>
    </div>
  );
}
