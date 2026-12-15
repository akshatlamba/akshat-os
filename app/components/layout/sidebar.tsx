"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AppsIcon } from "./sidebar-icons";
import {
  navigationItems,
  settingsItem,
  type NavItemConfig,
} from "@/app/lib/navigation";
import { X } from "lucide-react";

function isActiveRoute(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function RailLink({
  item,
  active,
}: {
  item: NavItemConfig;
  active: boolean;
}) {
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      title={item.label}
      aria-label={item.label}
      aria-current={active ? "page" : undefined}
      className={`group relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors duration-150 ${
        active
          ? "bg-[#E0E4D2] text-[#11150A] shadow-sm"
          : "text-[#C2CAB0] hover:bg-[#272C1F] hover:text-[#E0E4D2]"
      }`}
    >
      <Icon size={18} strokeWidth={1.85} />
    </Link>
  );
}

export default function Sidebar({
  mobileDrawerOpen,
  onOpenMobileDrawer,
  onCloseMobileDrawer,
}: {
  mobileDrawerOpen: boolean;
  onOpenMobileDrawer: () => void;
  onCloseMobileDrawer: () => void;
}) {
  const pathname = usePathname();

  const mobileBottomItems = [
    navigationItems[0], // Overview
    navigationItems[1], // Daily Tasks
    navigationItems[3], // Projects
    navigationItems[12], // Habits
  ];

  const coreItems = navigationItems.filter((i) => i.group === "core");
  const engItems = navigationItems.filter((i) => i.group === "engineering");
  const prepItems = navigationItems.filter((i) => i.group === "prep");
  const lifeItems = navigationItems.filter((i) => i.group === "life");

  return (
    <>
      {/* Desktop Slim Vertical Left Sidebar (Stitch 80px rail) */}
      <aside
        aria-label="Primary Navigation"
        className="hidden lg:sticky lg:top-0 lg:z-30 lg:flex lg:h-screen lg:w-[80px] lg:shrink-0 lg:flex-col lg:items-center lg:justify-between lg:border-r lg:border-[#424936]/30 lg:bg-[#0B1006]/75 lg:px-2 lg:py-5 lg:backdrop-blur-xl"
      >
        <Link
          href="/"
          title="AKSHAT OS"
          aria-label="AKSHAT OS Home"
          className="mb-3 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#A3E635] text-[#213600] shadow-sm transition hover:bg-[#CCFF80]"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 3L20 19H16.2L12 10.4L7.8 19H4L12 3Z" fill="currentColor" />
            <circle cx="12" cy="17.5" r="2" fill="currentColor" />
          </svg>
        </Link>

        <nav className="no-scrollbar flex flex-1 flex-col items-center gap-1.5 overflow-y-auto py-1">
          {coreItems.map((item) => (
            <RailLink
              key={item.href}
              item={item}
              active={isActiveRoute(pathname, item.href)}
            />
          ))}
          <div className="my-1 h-px w-6 bg-[#424936]/50" />
          {engItems.map((item) => (
            <RailLink
              key={item.href}
              item={item}
              active={isActiveRoute(pathname, item.href)}
            />
          ))}
          <div className="my-1 h-px w-6 bg-[#424936]/50" />
          {prepItems.map((item) => (
            <RailLink
              key={item.href}
              item={item}
              active={isActiveRoute(pathname, item.href)}
            />
          ))}
          <div className="my-1 h-px w-6 bg-[#424936]/50" />
          {lifeItems.map((item) => (
            <RailLink
              key={item.href}
              item={item}
              active={isActiveRoute(pathname, item.href)}
            />
          ))}
        </nav>

        <div className="mt-3 pt-2 border-t border-[#424936]/30">
          <RailLink
            item={settingsItem}
            active={isActiveRoute(pathname, settingsItem.href)}
          />
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-[#424936]/40 bg-[#0B1006]/95 px-2 py-2 backdrop-blur-xl lg:hidden"
      >
        {mobileBottomItems.map((item) => {
          const Icon = item.icon;
          const active = isActiveRoute(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-semibold transition ${
                active ? "text-[#CCFF80]" : "text-[#C2CAB0]"
              }`}
            >
              <Icon size={19} />
              <span>{item.shortLabel}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={onOpenMobileDrawer}
          className="flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-semibold text-[#C2CAB0] hover:text-[#CCFF80]"
        >
          <AppsIcon />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile Full Navigation Drawer */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0B1006]/80 p-4 backdrop-blur-md lg:hidden"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              onCloseMobileDrawer();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="All Sections"
            className="max-h-[85vh] w-full max-w-xs overflow-y-auto rounded-2xl border border-[#424936]/60 bg-[#191D12]/95 p-5 text-[#E0E4D2] shadow-2xl backdrop-blur-xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold tracking-wide text-[#E0E4D2]">
                AKSHAT OS
              </h2>
              <button
                type="button"
                onClick={onCloseMobileDrawer}
                aria-label="Close navigation menu"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#272C1F] text-[#C2CAB0]"
              >
                <X size={16} />
              </button>
            </div>

            <nav className="flex flex-col gap-1">
              {[...navigationItems, settingsItem].map((item) => {
                const Icon = item.icon;
                const active = isActiveRoute(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onCloseMobileDrawer}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition ${
                      active
                        ? "bg-[#A3E635] font-semibold text-[#213600]"
                        : "text-[#E0E4D2] hover:bg-[#272C1F]"
                    }`}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
