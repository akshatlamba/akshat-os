
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { navigationItems, settingsItem } from "@/app/lib/navigation";

function NavItem({
  item,
  active,
}: {
  item: (typeof navigationItems)[number] | typeof settingsItem;
  active: boolean;
}) {
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      title={item.label}
      aria-label={item.label}
      aria-current={active ? "page" : undefined}
      className={`group flex h-11 w-11 items-center justify-center rounded-2xl transition-all duration-200 ${
        active
          ? "bg-[#CCFF80] text-[#213600] shadow-[0_0_20px_rgba(204,255,128,0.15)]"
          : "text-[#9DA58D] hover:bg-white/10 hover:text-[#CCFF80]"
      }`}
    >
      <Icon size={19} strokeWidth={1.8} />
    </Link>
  );
}

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-50 hidden w-[76px] flex-col items-center border-r border-white/[0.07] bg-[#0B1006]/80 py-5 backdrop-blur-2xl md:flex">
        {/* Logo */}
        <Link
          href="/"
          aria-label="AKSHAT OS Home"
          className="mb-8 flex h-11 w-11 items-center justify-center rounded-full bg-[#CCFF80] font-display text-xl font-bold text-[#213600] shadow-[0_0_24px_rgba(204,255,128,0.15)]"
        >
          A
        </Link>

        {/* Navigation */}
        <nav className="flex flex-1 flex-col items-center gap-3">
          {navigationItems.map((item) => (
            <NavItem
              key={item.href}
              item={item}
              active={
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href ||
                    pathname.startsWith(`${item.href}/`)
              }
            />
          ))}
        </nav>

        {/* Settings */}
        <div className="mt-auto">
          <NavItem
            item={settingsItem}
            active={pathname === "/settings"}
          />
        </div>
      </aside>

      {/* Mobile bottom navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-50 flex items-center justify-around border-t border-white/10 bg-[#0B1006]/95 px-2 py-3 backdrop-blur-2xl md:hidden">
        {navigationItems.slice(0, 5).map((item) => (
          <NavItem
            key={item.href}
            item={item}
            active={pathname === item.href}
          />
        ))}

        <NavItem
          item={settingsItem}
          active={pathname === "/settings"}
        />
      </nav>
    </>
  );
}
